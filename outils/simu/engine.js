/* Simulateur réseau — moteur (code original, aucun élément de Packet Tracer).
   Les trames circulent vraiment : chaque envoi est un événement daté sur une horloge virtuelle (ms),
   livré à l'autre bout du câble ; les switchs apprennent les adresses MAC par VLAN, étiquettent en 802.1Q sur les trunks,
   les postes et les interfaces VLAN des switchs font ARP puis ICMP.
   Découpage : ip (adresses) · Sched (horloge) · Net (topologie, câbles, livraison, messages console) · VL (listes de VLAN)
   · L3 (pile IP commune : ARP, ICMP, choix de l'interface) · ROLES.switch (niveau 2 + interfaces VLAN) · ROLES.host · Cmd (invite des PC).
   Ouvert pour la suite : routeurs (étape 3), DHCP/OSPF (4), STP/HSRP (5) s'ajoutent comme rôles ou modules. */
(function(G){
const S=G.SIMU=G.SIMU||{};

/* ---------- adresses IPv4 ---------- */
const ip={
 n(s){if(typeof s==='number')return s;const m=/^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*$/.exec(String(s||''));if(!m)return null;const b=m.slice(1).map(Number);if(b.some(x=>x>255))return null;return((b[0]*256+b[1])*256+b[2])*256+b[3]},
 s(n){return[n>>>24&255,n>>>16&255,n>>>8&255,n&255].join('.')},
 maskP(m){const v=ip.n(m);if(v==null)return null;for(let p=0;p<=32;p++)if(ip.pMask(p)===v)return p;return null},
 pMask(p){return p===0?0:(0xFFFFFFFF<<(32-p))>>>0},
 net(a,p){return(a&ip.pMask(p))>>>0},
 bcast(a,p){return(ip.net(a,p)|(~ip.pMask(p)>>>0))>>>0},
 same(a,b,p){return ip.net(a,p)===ip.net(b,p)}
};
S.ip=ip;

/* ---------- listes de VLAN (« 1-5,10 ») ---------- */
const VL={
 parse(s){if(s==null||s==='all')return null;if(s==='none')return new Set();const out=new Set();for(const part of String(s).split(',')){if(part.trim()==='')continue;const m=/^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);if(!m)return undefined;
   const a=+m[1],b=m[2]?+m[2]:a;if(a<1||b>4094||a>b)return undefined;for(let i=a;i<=b;i++)out.add(i)}return out},
 fmt(set){if(set==null)return'1-4094';const L=[...set].sort((a,b)=>a-b),r=[];for(let i=0;i<L.length;){let j=i;while(j+1<L.length&&L[j+1]===L[j]+1)j++;r.push(i===j?''+L[i]:L[i]+'-'+L[j]);i=j+1}return r.join(',')||'none'},
 has(s,v){if(s==null||s==='all')return true;if(s==='none')return false;const P=VL.parse(s);return!!(P&&P.has(v))}
};
S.VL=VL;

/* ---------- horloge virtuelle et file d'événements ---------- */
class Sched{
 constructor(){this.t=0;this.q=[];this.seq=0;this.count=0}
 at(dt,fn){const e={t:this.t+Math.max(0,dt),s:this.seq++,fn};let lo=0,hi=this.q.length;while(lo<hi){const m=(lo+hi)>>1;const x=this.q[m];if(x.t<e.t||(x.t===e.t&&x.s<e.s))lo=m+1;else hi=m}this.q.splice(lo,0,e);return e}
 cancel(e){const i=this.q.indexOf(e);if(i>=0)this.q.splice(i,1)}
 step(){if(!this.q.length)return false;const e=this.q.shift();this.t=e.t;e.fn();this.count++;return true}
 run(ms,cap=200000){const end=ms==null?Infinity:this.t+ms;let n=0;while(this.q.length&&this.q[0].t<=end){const e=this.q.shift();this.t=e.t;e.fn();if(++n>cap){this.q.length=0;return false}}if(end!==Infinity)this.t=end;this.count+=n;return true}
}

/* ---------- appareils : types et ports ---------- */
const range=(pre,a,b)=>{const r=[];for(let i=a;i<=b;i++)r.push(pre+i);return r};
const TYPES={
 pc:{nom:'PC',ports:['Fa0'],role:'host',pre:'PC',rs232:1},
 laptop:{nom:'Portable',ports:['Fa0'],role:'host',pre:'Portable',rs232:1},
 server:{nom:'Serveur',ports:['Fa0'],role:'host',pre:'Serveur'},
 switch:{nom:'Switch',ports:[...range('Fa0/',1,24),'Gi0/1','Gi0/2'],role:'switch',pre:'Switch',ios:1},
 mls:{nom:'Switch N3',ports:[...range('Fa0/',1,24),'Gi0/1','Gi0/2'],role:'switch',pre:'MLS',ios:1},
 router:{nom:'Routeur',ports:['Gi0/0','Gi0/1','Gi0/2','Se0/0/0','Se0/0/1'],role:'router',pre:'Router',ios:1}
};
S.TYPES=TYPES;
/* ---------- modèles et cartes (doc Cisco : ISR 2911 = 3 ports Gigabit intégrés + 4 emplacements EHWIC, ports d'une carte = 0/emplacement/port ;
   pas d'insertion à chaud sur les 2900 : on éteint le routeur ; Catalyst 2960/3560 = ports fixes, on choisit le modèle) ---------- */
const MODS={'HWIC-2T':{nom:'2 ports série (WAN)',desc:'2-Port Serial WAN Interface card',ports:s=>['Se0/'+s+'/0','Se0/'+s+'/1']},
 'HWIC-1GE-SFP':{nom:'1 port GigabitEthernet (SFP)',desc:'1-Port GE SFP HWIC',ports:s=>['Gi0/'+s+'/0']}};
const MODELS={switch:{'2960-24TT':{nom:'Catalyst 2960-24TT',pid:'WS-C2960-24TT-L',ports:[...range('Fa0/',1,24),'Gi0/1','Gi0/2']},'2960-48TT':{nom:'Catalyst 2960-48TT',pid:'WS-C2960-48TT-L',ports:[...range('Fa0/',1,48),'Gi0/1','Gi0/2']}},
 mls:{'3560-24PS':{nom:'Catalyst 3560-24PS',pid:'WS-C3560-24PS-S',ports:[...range('Fa0/',1,24),'Gi0/1','Gi0/2']},'3560-48PS':{nom:'Catalyst 3560-48PS',pid:'WS-C3560-48PS-S',ports:[...range('Fa0/',1,48),...range('Gi0/',1,4)]}}};
const DEFMODEL={switch:'2960-24TT',mls:'3560-24PS'};
const pmac=(type,id,p)=>{const i=TYPES[type].ports.indexOf(p);return macOf(id,i>=0?i:p)};
const mods=c=>c&&c.mods||{0:'HWIC-2T'};
function portsOf(type,c){if(type==='router'){const L=['Gi0/0','Gi0/1','Gi0/2'],M=mods(c);for(let s=0;s<4;s++)if(M[s]&&MODS[M[s]])L.push(...MODS[M[s]].ports(s));return L}
 if(MODELS[type]){const m=MODELS[type][c&&c.model]||MODELS[type][DEFMODEL[type]];return m.ports.slice()}return TYPES[type].ports.slice()}
S.MODS=MODS;S.MODELS=MODELS;S.DEFMODEL=DEFMODEL;S.portsOf=portsOf;S.modsOf=mods;
/* ---------- câbles (cours « Le câblage réseau », p. 11) ----------
   droit = entre équipements DIFFÉRENTS (PC–switch, routeur–switch) ; croisé = entre équipements SEMBLABLES (switch–switch, PC–PC, routeur–routeur) et routeur–PC ;
   série = entre deux ports Se de routeurs (DCE au 1er bout) ; console (bleu) = port RS232 d'un PC → port Console d'un switch ou d'un routeur.
   Un mauvais câble Ethernet laisse le lien éteint (le simulateur ne fait pas d'Auto-MDIX, comme le cours). */
const CABLES={straight:'droit',cross:'croisé',serial:'série',console:'console'};
const grp=d=>TYPES[d.type].role==='switch'?'sw':'end';
S.CABLES=CABLES;
S.cableFor=(A,B,pa)=>pa&&pa.startsWith('Se')?'serial':grp(A)===grp(B)?'cross':'straight';
const LONG={Fa:'FastEthernet',Gi:'GigabitEthernet',Se:'Serial',Lo:'Loopback'};
S.portLong=p=>p.replace(/^(Fa|Gi|Se|Lo)/,m=>LONG[m]);

function macOf(id,i){let h=2166136261;const s=id+':'+i;for(let k=0;k<s.length;k++){h^=s.charCodeAt(k);h=Math.imul(h,16777619)>>>0}
 const hex=('00e0'+h.toString(16).padStart(8,'0')).slice(0,12);return hex.slice(0,4)+'.'+hex.slice(4,8)+'.'+hex.slice(8,12)}
S.macOf=macOf;
S.macWin=m=>m.replace(/\./g,'').toUpperCase().match(/../g).join('-');
const BC='ffff.ffff.ffff',BC32=0xFFFFFFFF;
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- le réseau ---------- */
class Net{
 constructor(){this.sch=new Sched();this.zones=[];this.devs={};this.links=[];this.cons=[];this.trace=[];this.ev=[];this.lid=0;this.tn=0}
 get t(){return this.sch.t}
 log(proto,dev,msg){this.ev.push({t:this.t,proto,dev,msg});if(this.ev.length>3000)this.ev.splice(0,1000)}
 /* message affiché sur la console d'un équipement (comme les %LINK-5-CHANGED d'IOS) */
 con(id,msg){const d=this.devs[id];if(d&&d.con){d.con.push(msg);if(d.con.length>200)d.con.splice(0,100)}}
 add(type,o={}){const T=TYPES[type];if(!T)throw new Error('type inconnu '+type);const id=o.id||(type+'-'+Math.random().toString(36).slice(2,8));
  const d={id,type,name:o.name||id,note:o.note||'',x:o.x||0,y:o.y||0,cfg:o.cfg?clone(o.cfg):{},ports:{},con:[]};
  portsOf(type,d.cfg).forEach(p=>{d.ports[p]={name:p,mac:pmac(type,id,p),link:null,st:false,rx:0,tx:0}});
  this.devs[id]=d;d.role=ROLES[T.role];d.role.init(this,d);return d}
 remove(id){this.links.filter(l=>l.a.d===id||l.b.d===id).forEach(l=>this.unlink(l.id,true));this.cons=this.cons.filter(c=>c.pc!==id&&c.dev!==id);delete this.devs[id];this.refresh()}
 link(a,pa,b,pb,o={}){const A=this.devs[a],B=this.devs[b];if(!A||!B||a===b)return null;if(!A.ports[pa]||!B.ports[pb])return null;if(A.ports[pa].link||B.ports[pb].link)return null;
  if(pa.startsWith('Se')!==pb.startsWith('Se'))return null;
  const good=S.cableFor(A,B,pa),k=!o.kind||o.kind==='auto'?good:o.kind;if((k==='serial')!==(good==='serial'))return null;
  const l={id:o.id||'L'+(++this.lid),a:{d:a,p:pa},b:{d:b,p:pb},kind:k};this.links.push(l);A.ports[pa].link=l.id;B.ports[pb].link=l.id;
  this.log('lien',a,`Câble ${CABLES[k]} ${A.name} ${pa} ↔ ${B.name} ${pb}`+(k!==good?` : MAUVAIS câble (il faut un câble ${CABLES[good]})`:''));if(!o.quiet)this.refresh();return l}
 unlink(lid,quiet){const i=this.links.findIndex(l=>l.id===lid);if(i<0)return;const l=this.links[i];this.links.splice(i,1);
  const A=this.devs[l.a.d],B=this.devs[l.b.d];if(A)A.ports[l.a.p].link=null;if(B)B.ports[l.b.p].link=null;
  [A,B].forEach(d=>d&&d.role.down&&d.role.down(this,d));if(!quiet)this.refresh()}
 linkOf(d,p){const id=this.devs[d]&&this.devs[d].ports[p]&&this.devs[d].ports[p].link;return id?this.links.find(l=>l.id===id):null}
 peer(d,p){const l=this.linkOf(d,p);if(!l)return null;return l.a.d===d&&l.a.p===p?l.b:l.a}
 /* port allumé côté administration (shutdown / no shutdown) */
 adminUp(d,p){const D=this.devs[d];return!!D&&(!D.role.adminUp||D.role.adminUp(D,p))}
 cableOk(l){const A=this.devs[l.a.d],B=this.devs[l.b.d];return!!A&&!!B&&l.kind===S.cableFor(A,B,l.a.p)}
 linkUp(l){return this.cableOk(l)&&this.adminUp(l.a.d,l.a.p)&&this.adminUp(l.b.d,l.b.p)}
 /* change les cartes d'un routeur (o.mods) ou le modèle d'un switch (o.model) ; refuse si un port retiré est câblé */
 setHw(id,o){const d=this.devs[id];if(!d)return{err:'?'};const c=Object.assign({},d.cfg);if(o.mods)c.mods=o.mods;if(o.model)c.model=o.model;const L=portsOf(d.type,c),gone=Object.keys(d.ports).filter(p=>!L.includes(p));
  const busy=gone.filter(p=>d.ports[p].link||this.cons.some(x=>x.dev===id&&false));if(busy.length)return{err:'cable',ports:busy};
  if(o.mods)d.cfg.mods=o.mods;if(o.model)d.cfg.model=o.model;const P={};L.forEach(p=>{P[p]=d.ports[p]||{name:p,mac:pmac(d.type,id,p),link:null,st:false,rx:0,tx:0}});d.ports=P;
  const rm=x=>{if(!x||!x.ifs)return;for(const k in x.ifs)if(gone.includes(k.split('.')[0]))delete x.ifs[k]};rm(d.cfg.run);rm(d.cfg.start);
  if(d.type==='router'){d.role.reload(this,d)}this.refresh();return{ok:1,gone}}
 setKind(lid,k){const l=this.links.find(x=>x.id===lid);if(!l)return false;l.kind=k;this.refresh();return true}
 /* câble console : un PC (port RS232) → le port Console d'un switch ou d'un routeur ; ne transporte pas de trames, seulement le terminal */
 conLink(pc,dev,o={}){const P=this.devs[pc],D=this.devs[dev];if(!P||!D)return null;if(TYPES[D.type].rs232&&TYPES[P.type].ios){[pc,dev]=[dev,pc];return this.conLink(pc,dev,o)}
  if(!TYPES[P.type].rs232||!TYPES[D.type].ios)return null;if(this.cons.some(c=>c.pc===pc||c.dev===dev))return null;
  const c={id:o.id||'C'+(++this.lid),pc,dev};this.cons.push(c);this.log('lien',pc,`Câble console ${P.name} RS232 ↔ ${D.name} Console`);return c}
 conUnlink(id){this.cons=this.cons.filter(c=>c.id!==id)}
 conOf(id){return this.cons.find(c=>c.pc===id||c.dev===id)||null}
 portUp(d,p){const l=this.linkOf(d,p);return!!l&&this.linkUp(l)}
 /* protocole de ligne : en plus du câble, une liaison série a besoin de l'horloge (clock rate) côté DCE */
 lineUp(d,p){if(!this.portUp(d,p))return false;const l=this.linkOf(d,p);return[l.a,l.b].every(e=>{const D=this.devs[e.d];return!D.role.proto||D.role.proto(this,D,e.p)})}
 cableUp(l){return this.linkUp(l)&&this.lineUp(l.a.d,l.a.p)}
 /* recalcule l'état de chaque port et prévient les équipements des changements (messages console) */
 refresh(){for(const id in this.devs){const d=this.devs[id];for(const p in d.ports){const P=d.ports[p],up=this.portUp(id,p);if(up!==P.st){P.st=up;d.role.linkChange&&d.role.linkChange(this,d,p,up)}}}
  STP.run(this);
  for(const id in this.devs){const d=this.devs[id];d.role.after&&d.role.after(this,d)}}
 send(d,p,f){const l=this.linkOf(d,p);if(!l||!this.linkUp(l))return false;const o=l.a.d===d&&l.a.p===p?l.b:l.a;
  f=Object.assign({},f,{hops:(f.hops||0)+1});if(f.hops>64){this.log('boucle',d,'Trame abandonnée : elle a traversé plus de 64 équipements (boucle entre switchs ?)');this.loop=true;return false}
  this.devs[d].ports[p].tx++;
  this.trace.push({n:++this.tn,t:this.t,from:{d,p},to:o,f});if(this.trace.length>4000)this.trace.splice(0,2000);
  this.sch.at(0.05,()=>{const D=this.devs[o.d];if(D&&this.adminUp(o.d,o.p)&&D.ports[o.p].link===l.id){D.ports[o.p].rx++;D.role.rx(this,D,o.p,f)}});return true}
 run(ms){return this.sch.run(ms)}
 toJSON(){return{v:1,...(this.zones&&this.zones.length?{zones:this.zones.map(z=>({...z}))}:{}),devs:Object.values(this.devs).map(d=>({id:d.id,type:d.type,name:d.name,...(d.note?{note:d.note}:{}),x:Math.round(d.x),y:Math.round(d.y),cfg:d.cfg})),links:this.links.map(l=>({id:l.id,a:[l.a.d,l.a.p],b:[l.b.d,l.b.p],k:l.kind})),cons:this.cons.map(c=>({id:c.id,pc:c.pc,dev:c.dev}))}}
 static from(j){const n=new Net();n.zones=(j&&j.zones||[]).map(z=>({...z}));(j&&j.devs||[]).forEach(d=>{if(TYPES[d.type])n.add(d.type,d)});(j&&j.links||[]).forEach(l=>{const r=n.link(l.a[0],l.a[1],l.b[0],l.b[1],{id:l.id,quiet:1,kind:l.k});if(r){const k=+String(l.id).replace(/\D/g,'');if(k>n.lid)n.lid=k}});
  STP.settle(n);
  (j&&j.cons||[]).forEach(c=>{const r=n.conLink(c.pc,c.dev,{id:c.id});if(r){const k=+String(c.id).replace(/\D/g,'');if(k>n.lid)n.lid=k}});
  for(const id in n.devs)for(const p in n.devs[id].ports)n.devs[id].ports[p].st=n.portUp(id,p);
  for(const id in n.devs){const d=n.devs[id];if(d.role.after){d.role.after(n,d);d.con=[]}}return n}
}
S.Net=Net;

/* ---------- pile IP commune (postes, interfaces VLAN des switchs, routeurs plus tard) ----------
   Chaque rôle fournit l3(net,d) = liste d'interfaces {n, a, p, mac, up, send(trame)} et gw(d) = passerelle par défaut.
   d.ios = équipement Cisco : un paquet qui attend une réponse ARP est perdu (le premier « . » d'un ping IOS),
   alors qu'un PC le garde en attente. */
const L3={
 ifs(net,d){return d.role.l3(net,d)},
 route(net,d,dst){if(d.role.routing&&d.role.routing(d))return RT.lookup(net,d,dst);const I=this.ifs(net,d);let i=I.find(x=>x.a!=null&&ip.same(dst,x.a,x.p));if(i)return{i,nh:dst};
  const gw=d.role.gw&&d.role.gw(d);if(gw==null)return{err:I.length?'nogw':'noip'};i=I.find(x=>ip.same(gw,x.a,x.p));if(!i)return{err:'gwfar'};return{i,nh:gw}},
 mine(net,d,a){return this.ifs(net,d).find(x=>x.a===a)||(d.role.vip?d.role.vip(net,d,a):null)},
 rx(net,d,i,f){const rt=d.role.routing&&d.role.routing(d);
  if(f.type==='rip'){if(rt)RIP.rx(net,d,i,f);return}
  if(f.type==='ospf'){if(rt)OSPF.rx(net,d,i,f);return}
  if(f.dst!==i.mac&&f.dst!==BC&&!i.p2p)return;
  if(f.type==='arp'){const a=f.arp;
   if(a.tip===i.a||(a.op===2&&a.tmac===i.mac))this.learn(net,d,a.sip,a.smac,i);
   if(a.op===1&&a.tip===i.a){net.log('arp',d.id,`${d.name} répond : ${ip.s(i.a)} est à ${i.mac}`);i.send({src:i.mac,dst:a.smac,type:'arp',arp:{op:2,sip:i.a,smac:i.mac,tip:a.sip,tmac:a.smac}})}
   /* proxy ARP (actif par défaut sur un routeur Cisco) : il répond pour une adresse qu'il sait joindre par une AUTRE interface */
   else if(a.op===1&&rt&&!ip.same(a.tip,i.a,i.p)){const r=RT.lookup(net,d,a.tip);if(!r.err&&r.i.n!==i.n){this.learn(net,d,a.sip,a.smac,i);net.log('arp',d.id,`${d.name} répond à la place de ${ip.s(a.tip)} (proxy ARP)`);i.send({src:i.mac,dst:a.smac,type:'arp',arp:{op:2,sip:a.tip,smac:i.mac,tip:a.sip,tmac:a.smac}})}}
   return}
  if(f.type==='ip'){const P=f.ip;if(P.dst!==i.a&&P.dst!==ip.bcast(i.a,i.p)&&P.dst!==0xFFFFFFFF&&!this.mine(net,d,P.dst)){if(rt)RT.forward(net,d,i,P);return}
   if(P.proto==='udp'){if(d.role.udp)d.role.udp(net,d,i,P);return}
   if(P.proto==='tcp'){if(S.TCP)S.TCP.rx(net,d,i,P);return}
   if(P.proto==='icmp'){const c=P.icmp;
    if(c.type===8){net.log('icmp',d.id,`${d.name} répond au ping de ${ip.s(P.src)}`);this.sendIp(net,d,{dst:P.src,src:d.role.vip&&d.role.vip(net,d,P.dst)?P.dst:null,proto:'icmp',ttl:d.ios?255:128,icmp:{type:0,id:c.id,seq:c.seq}})}
    else if(c.orig&&c.orig.tsp!=null){if(S.TCP)S.TCP.err(net,d,P)}
    else{const o=c.orig||c,k=o.id+':'+o.seq,w=d.icmpWait[k];if(w){delete d.icmpWait[k];net.sch.cancel(w.to);w.cb({type:c.type,code:c.code,from:P.src,ttl:P.ttl,rtt:net.t-w.t0})}}}}},
 learn(net,d,ipn,mac,i){const known=d.arp[ipn];if(!known||known.mac!==mac)net.log('arp',d.id,`${d.name} note dans sa table ARP : ${ip.s(ipn)} → ${mac}`);d.arp[ipn]={mac,t:net.t,i:i.n};
  const go=d.wait.filter(w=>w.nh===ipn);d.wait=d.wait.filter(w=>w.nh!==ipn);go.forEach(w=>{net.sch.cancel(w.to);this.emit(i,mac,w.pkt)})},
 emit(i,mac,pkt){i.send({src:i.mac,dst:mac,type:'ip',ip:pkt})},
 arpAge(d){return d.ios?14400000:120000},
 /* envoi d'un paquet IP. Retourne null, ou un motif d'échec : noip, nogw, gwfar, nolink */
 sendIp(net,d,o){const r=this.route(net,d,o.dst);if(r.err)return r.err;const i=r.i;if(!i.up)return'nolink';
  const pkt={src:o.src||i.a,dst:o.dst,ttl:o.ttl||(d.ios?255:128),proto:o.proto,icmp:o.icmp,udp:o.udp,tcp:o.tcp};
  return this.xmit(net,d,i,r.nh,pkt)},
 /* remet un paquet sur l'interface i vers le prochain saut nh (ARP si besoin ; une liaison série n'a pas d'ARP) */
 xmit(net,d,i,nh,pkt){const o={dst:pkt.dst},r={nh};
  if(i.p2p){this.emit(i,'p2p',pkt);return null}
  if(o.dst===ip.bcast(i.a,i.p)||o.dst===BC32){this.emit(i,BC,pkt);return null}
  for(const k in d.arp)if(net.t-d.arp[k].t>this.arpAge(d))delete d.arp[k];
  const e=d.arp[r.nh];if(e){this.emit(i,e.mac,pkt);return null}
  const pend=d.wait.some(w=>w.nh===r.nh)||(d.ios&&d.arpAsk&&d.arpAsk[r.nh]>net.t-1000);
  if(!d.ios){const w={nh:r.nh,pkt};w.to=net.sch.at(1000,()=>{d.wait=d.wait.filter(x=>x!==w);net.log('arp',d.id,`${d.name} : pas de réponse ARP pour ${ip.s(r.nh)}`)});d.wait.push(w)}
  if(!pend){net.log('arp',d.id,`${d.name} demande à tout le réseau : qui a ${ip.s(r.nh)} ?`);if(d.ios)(d.arpAsk=d.arpAsk||{})[r.nh]=net.t;
   i.send({src:i.mac,dst:BC,type:'arp',arp:{op:1,sip:i.a,smac:i.mac,tip:r.nh,tmac:'0000.0000.0000'}})}
  return null},
 /* un écho ICMP ; cb({type, from, ttl, rtt}) ou cb({fail}) ou cb(null) si rien au bout de timeout ms */
 echo(net,d,dst,ttl,cb,timeout=1000){const id=(d._id=(d._id||0)+1),k=id+':1';const t0=net.t;
  if(this.mine(net,d,dst)){net.sch.at(0,()=>cb({type:0,from:dst,ttl:d.ios?255:128,rtt:0}));return null}
  const r=this.sendIp(net,d,{dst,proto:'icmp',ttl,icmp:{type:8,id,seq:1}});if(r){net.sch.at(0,()=>cb({fail:r}));return r}
  d.icmpWait[k]={t0,cb,to:net.sch.at(timeout,()=>{delete d.icmpWait[k];cb(null)})};return null}
};
S.L3=L3;
const l3init=d=>{d.arp={};d.wait=[];d.icmpWait={};d.arpAsk={}};

/* ---------- rôles ---------- */
const ROLES={};

/* ---------- DHCP : client (DORA), serveur (routeur, switch N3, serveur), APIPA ---------- */
const DHCPC={
 start(net,d,cb){if(d.dhc){if(cb)d.dhc.cbs.push(cb);return}const xid=1+Math.floor(Math.random()*1e9);const c=d.dhc={xid,st:'disc',cbs:cb?[cb]:[],tries:0};d.dhcpTried=true;
  const disc=()=>{if(d.dhc!==c||c.st!=='disc')return;if(c.tries++>=(net.stpDelay?5:3)){this.fail(net,d);return}
   net.log('dhcp',d.id,`${d.name} cherche un serveur DHCP : DHCP DISCOVER envoyé à tout le réseau (diffusion)`);this.send(net,d,{op:'DISCOVER',xid,chaddr:d.ports.Fa0.mac});c.to=net.sch.at(net.stpDelay?[4000,8000,16000,32000,32000][c.tries-1]:1500,disc)};disc()},
 send(net,d,msg){net.send(d.id,'Fa0',{src:d.ports.Fa0.mac,dst:BC,type:'ip',ip:{src:0,dst:BC32,ttl:128,proto:'udp',udp:{sp:68,dp:67,dhcp:msg}}})},
 rx(net,d,P){const m=P.udp.dhcp,c=d.dhc;if(!c||m.xid!==c.xid||m.chaddr!==d.ports.Fa0.mac)return;
  if(m.op==='OFFER'&&c.st==='disc'){c.st='req';net.sch.cancel(c.to);net.log('dhcp',d.id,`${d.name} reçoit l’offre ${m.yi} et la demande : DHCP REQUEST (diffusion)`);
   this.send(net,d,{op:'REQUEST',xid:c.xid,chaddr:m.chaddr,req:m.yi,sid:m.sid});c.to=net.sch.at(2000,()=>this.fail(net,d))}
  else if(m.op==='ACK'&&c.st==='req'){net.sch.cancel(c.to);d.dh={a:ip.n(m.yi),p:ip.maskP(m.mask),gw:ip.n(m.gw),dns:m.dns||'',srv:m.sid,dom:m.dom||'',t:net.t};d.arp={};
   net.log('dhcp',d.id,`${d.name} a son adresse : ${m.yi} (DHCP ACK)`);this.done(net,d,true)}
  else if(m.op==='NAK'){net.sch.cancel(c.to);net.log('dhcp',d.id,`${d.name} : le serveur refuse (DHCP NAK)`);this.fail(net,d)}},
 fail(net,d){const c=d.dhc;if(c&&c.to)net.sch.cancel(c.to);let h=0;for(const ch of d.ports.Fa0.mac)h=(h*31+ch.charCodeAt(0))>>>0;
  d.dh={a:(ip.n('169.254.0.0')+((h%254+1)<<8)+((h>>>8)%254+1))>>>0,p:16,gw:null,dns:'',apipa:true,t:net.t};
  net.log('dhcp',d.id,`${d.name} : aucun serveur DHCP n’a répondu → adresse automatique APIPA ${ip.s(d.dh.a)}`);this.done(net,d,false);
  /* comme Windows : nouvel essai toutes les 5 minutes */
  const me=d.dh;net.sch.at(300000,()=>{if(net.devs[d.id]===d&&d.dh===me&&d.cfg.dhcp&&!d.dhc)this.start(net,d)})},
 done(net,d,ok){const c=d.dhc;d.dhc=null;(c&&c.cbs||[]).forEach(f=>f(ok))},
 release(net,d){if(d.dh&&!d.dh.apipa&&d.dh.srv!=null){net.log('dhcp',d.id,`${d.name} rend son adresse (DHCP RELEASE)`);L3.sendIp(net,d,{dst:d.dh.srv,proto:'udp',udp:{sp:68,dp:67,dhcp:{op:'RELEASE',chaddr:d.ports.Fa0.mac}}})}d.dh=null;d.arp={}}
};
const DHCPS={
 pools(net,d){if(d.type==='server'){const c=d.cfg.svc.dhcp;return(c.pools||[]).map(p=>{const a=ip.n(p.start),pr=ip.maskP(p.mask);if(a==null||pr==null)return null;
   return{name:p.name,net:ip.net(a,pr),p:pr,gw:p.gw||'',dns:p.dns||'',first:a,last:Math.min(a+Math.max(0,(+p.max||0))-1,ip.bcast(a,pr)-1)}}).filter(Boolean)}
  const c=d.cfg.run.dhcp;if(!c)return[];return Object.entries(c.pools||{}).filter(([,p])=>p.net!=null).map(([name,p])=>({name,net:p.net,p:p.p,gw:p.gw||'',dns:p.dns||'',dom:p.dom||'',first:p.net+1,last:ip.bcast(p.net,p.p)-1,ex:c.ex||[]}))},
 used(net,a){for(const id in net.devs)if(L3.ifs(net,net.devs[id]).some(i=>i.a===a))return true;return false},
 alloc(net,d,P,mac){const L=d.leases;for(const k in L)if(L[k].mac===mac&&L[k].pool===P.name)return+k;
  /* adresse déjà proposée à un autre client il y a moins de 60 s : réservée (sinon deux postes reçoivent la même offre) */
  const O=d.dhOff=d.dhOff||{};for(const k in O)if(net.t-O[k].t>60000)delete O[k];for(const k in O)if(O[k].mac===mac&&!L[k]&&ip.net(+k,P.p)===P.net)return+k;
  for(let a=P.first;a<=P.last;a++){if(L[a]||O[a])continue;if((P.ex||[]).some(([x,y])=>a>=x&&a<=y))continue;if(this.used(net,a))continue;return a}return null},
 release(d,mac){const L=d.leases||{};for(const k in L)if(L[k].mac===mac)delete L[k]},
 serve(net,d,i,m){d.leases=d.leases||{};const ref=m.gi||i.a;const P=this.pools(net,d).find(p=>ip.net(ref,p.p)===p.net);
  if(!P){if(m.op==='DISCOVER')net.log('dhcp',d.id,`${d.name} reçoit une demande DHCP mais n’a aucun pool pour le réseau de ${ip.s(ref)}`);return}
  const L=d.leases,base={xid:m.xid,chaddr:m.chaddr,sid:i.a,mask:ip.s(ip.pMask(P.p)),gw:P.gw,dns:P.dns,dom:P.dom||'',gi:m.gi};
  if(m.op==='DISCOVER'){const a=this.alloc(net,d,P,m.chaddr);if(a==null){net.log('dhcp',d.id,`${d.name} : plus aucune adresse libre dans le pool ${P.name}`);return}
   (d.dhOff=d.dhOff||{})[a]={mac:m.chaddr,t:net.t};net.log('dhcp',d.id,`${d.name} propose ${ip.s(a)} : DHCP OFFER (pool ${P.name})`);this.reply(net,d,i,m,Object.assign({op:'OFFER',yi:ip.s(a)},base))}
  else if(m.op==='REQUEST'){if(m.sid!==i.a)return;const a=ip.n(m.req),cur=L[a];
   if(a==null||ip.net(a,P.p)!==P.net||(cur&&cur.mac!==m.chaddr)){this.reply(net,d,i,m,Object.assign({op:'NAK'},base));return}
   this.release(d,m.chaddr);if(d.dhOff)delete d.dhOff[a];L[a]={mac:m.chaddr,pool:P.name,t:net.t};net.log('dhcp',d.id,`${d.name} confirme ${ip.s(a)} : DHCP ACK`);this.reply(net,d,i,m,Object.assign({op:'ACK',yi:ip.s(a)},base))}},
 reply(net,d,i,m,msg){if(m.gi){L3.sendIp(net,d,{dst:m.gi,proto:'udp',udp:{sp:67,dp:67,dhcp:msg}});return}
  i.send({src:i.mac,dst:BC,type:'ip',ip:{src:i.a,dst:BC32,ttl:d.ios?255:128,proto:'udp',udp:{sp:67,dp:68,dhcp:msg}}})}
};
S.DHCPC=DHCPC;S.DHCPS=DHCPS;
/* client DNS des postes */
const DNSC={resolve(net,d,name,cb){const srv=ROLES.host.dns(d);if(srv==null){net.sch.at(0,()=>cb(null,'nodns'));return}const id=(d._dns=(d._dns||0)+1);
 d.dnsWait[id]={cb,to:net.sch.at(2000,()=>{delete d.dnsWait[id];cb(null,'timeout')})};net.log('dns',d.id,`${d.name} demande au DNS ${ip.s(srv)} l’adresse de « ${name} »`);
 const r=L3.sendIp(net,d,{dst:srv,proto:'udp',udp:{sp:49152+id%1000,dp:53,dns:{id,q:name}}});if(r){net.sch.cancel(d.dnsWait[id].to);delete d.dnsWait[id];net.sch.at(0,()=>cb(null,r))}}};
S.DNSC=DNSC;

/* poste (PC, portable, serveur) */
ROLES.host={
 init(net,d){l3init(d);const c=d.cfg;c.ip=c.ip||'';c.mask=c.mask||'';c.gw=c.gw||'';c.dns=c.dns||'';c.dhcp=!!c.dhcp;d.dh=null;d.dhc=null;d.leases={};d.dnsWait={};
  if(d.type==='server'){c.svc=c.svc||{};c.svc.dhcp=Object.assign({on:false,pools:[]},c.svc.dhcp||{});c.svc.dns=Object.assign({on:false,recs:[]},c.svc.dns||{});c.svc.http=Object.assign({on:true},c.svc.http||{})}},
 addr(d){if(d.cfg.dhcp)return d.dh&&d.dh.a!=null?{a:d.dh.a,p:d.dh.p,gw:d.dh.gw,dhcp:1}:null;const a=ip.n(d.cfg.ip),p=ip.maskP(d.cfg.mask);return a!=null&&p!=null?{a,p,gw:ip.n(d.cfg.gw)}:null},
 port(d){return'Fa0'},
 l3(net,d){const A=this.addr(d);if(!A)return[];return[{n:'Fa0',a:A.a,p:A.p,mac:d.ports.Fa0.mac,up:net.portUp(d.id,'Fa0'),send:f=>net.send(d.id,'Fa0',f)}]},
 gw(d){const A=this.addr(d);return A?A.gw:null},
 dns(d){return ip.n(d.cfg.dhcp?(d.dh&&d.dh.dns):d.cfg.dns)},
 rx(net,d,inp,f){if(f.tag!=null)return;/* une carte réseau de PC ignore les trames étiquetées 802.1Q */
  if(f.type==='ip'&&f.ip.proto==='udp'&&f.ip.udp.dp===68){if(f.dst===d.ports.Fa0.mac||f.dst===BC)DHCPC.rx(net,d,f.ip);return}
  const I=this.l3(net,d);if(I[0])L3.rx(net,d,I[0],f)},
 udp(net,d,i,P){const u=P.udp;
  if(d.type==='server'&&u.dp===67&&u.dhcp){if(u.dhcp.op==='RELEASE'){DHCPS.release(d,u.dhcp.chaddr);return}if(d.cfg.svc.dhcp.on)DHCPS.serve(net,d,i,u.dhcp);return}
  if(d.type==='server'&&u.dp===53&&u.dns&&!u.dns.resp){const c=d.cfg.svc.dns;if(!c.on)return;const r=(c.recs||[]).find(x=>x.n.toLowerCase()===String(u.dns.q).toLowerCase());
   net.log('dns',d.id,`${d.name} (DNS) : « ${u.dns.q} » → ${r?r.a:'inconnu'}`);L3.sendIp(net,d,{dst:P.src,proto:'udp',udp:{sp:53,dp:u.sp,dns:{id:u.dns.id,q:u.dns.q,a:r?r.a:null,resp:1}}});return}
  if(u.sp===53&&u.dns&&u.dns.resp){const w=d.dnsWait[u.dns.id];if(w){delete d.dnsWait[u.dns.id];net.sch.cancel(w.to);w.cb(u.dns.a?ip.n(u.dns.a):null,u.dns.a?'':'nx')}}},
 linkChange(net,d,p,up){if(up){d.dhcpTried=false}},
 after(net,d){if(d.cfg.dhcp&&!d.dh&&!d.dhc&&!d.dhcpTried&&net.portUp(d.id,'Fa0')){d.dhcpTried=true;net.sch.at(10,()=>{if(net.devs[d.id]===d&&!d.dh&&!d.dhc)DHCPC.start(net,d)})}}
};

/* switch de niveau 2 (Catalyst 2960) : VLAN, ports access / trunk 802.1Q, DTP simplifié, table MAC par VLAN, interfaces VLAN (SVI) de gestion */
const IFDEF={shut:false,desc:'',mode:'auto',av:1,nv:1,al:'all',pf:false,nonego:false};
const SW={
 AGE:300000,
 defRun(name){return{host:name,secret:'',enpw:'',spe:false,dl:true,motd:'',dgw:'',iprt:false,routes:[],rip:null,ospf:null,dhcp:null,ifs:{},svi:{'1':{ip:'',mask:'',shut:true,desc:''}},con:{pw:'',login:false,ls:false},vty:{pw:'',login:true,ls:false}}},
 init(net,d){l3init(d);d.ios=1;d.mac={};d.leases={};const c=d.cfg;c.run=Object.assign(this.defRun(d.name),c.run||{});if(!c.vlans)c.vlans={'1':{n:'default'}};if(c.start===undefined)c.start=null;
  c.run.host=d.name;d.cpu=macOf(d.id,99);d.cli=null;d.sviSt={}},
 ifc(d,p){return Object.assign({},IFDEF,d.cfg.run.ifs[p]||{})},
 setIf(d,p,k,v){if(k==='shut'&&d.errd)delete d.errd[p];const r=d.cfg.run.ifs,o=r[p]||(r[p]={});if(v===IFDEF[k]||v==null)delete o[k];else o[k]=v;if(!Object.keys(o).length)delete r[p]},
 adminUp(d,p){return!this.ifc(d,p).shut&&!(d.errd&&d.errd[p])},
 errd(d,p){return!!(d.errd&&d.errd[p])},
 vlanOk(d,v){return!!d.cfg.vlans[String(v)]},
 /* mode effectif d'un port : trunk ou access (DTP : auto + auto = access ; auto + trunk/desirable = trunk) */
 eff(net,d,p){const c=this.ifc(d,p);if(c.mode==='trunk')return'trunk';if(c.mode==='access')return'access';
  const o=net.peer(d.id,p),D=o&&net.devs[o.d];if(!D||D.role!==SW||!net.portUp(d.id,p))return'access';const pc=SW.ifc(D,o.p);if(pc.nonego)return'access';
  if(c.mode==='desirable')return['trunk','auto','desirable'].includes(pc.mode)?'trunk':'access';return['trunk','desirable'].includes(pc.mode)?'trunk':'access'},
 inVlan(net,d,p,v){if(!this.vlanOk(d,v))return false;const c=this.ifc(d,p);return this.eff(net,d,p)==='trunk'?VL.has(c.al,v):c.av===v},
 rx(net,d,inp,f){if(f.type==='stp')return;const c=this.ifc(d,inp),tr=this.eff(net,d,inp)==='trunk';let v;
  if(tr){v=f.tag!=null?f.tag:c.nv;if(!VL.has(c.al,v)||!this.vlanOk(d,v))return}
  else{if(f.tag!=null&&f.tag!==c.av)return;v=c.av;if(!this.vlanOk(d,v))return}
  this.fwd(net,d,inp,f,v)},
 fwd(net,d,inp,f,v){const now=net.t,ps=STP.st(d,inp,v);if(ps==='BLK'||ps==='LIS')return;
  if(inp!=='CPU'&&f.src!==BC){const k=v+'|'+f.src,old=d.mac[k];if(!old||old.port!==inp)net.log('mac',d.id,`${d.name} apprend ${f.src} sur ${inp} (VLAN ${v})`);d.mac[k]={port:inp,t:now,v,m:f.src}}
  for(const k in d.mac)if(now-d.mac[k].t>this.AGE)delete d.mac[k];
  if(ps==='LRN')return;/* learning : le port apprend les adresses mais ne transmet pas encore */
  /* trame pour le switch lui-même (son interface VLAN) */
  const svi=inp!=='CPU'&&this.sviIf(net,d,v);if(svi&&svi.up&&(f.dst===d.cpu||f.dst===BC||f.dst===RIP_MC||f.dst===OSPF_MC)){const g=Object.assign({},f);delete g.tag;L3.rx(net,d,svi,g);if(f.dst===d.cpu)return}
  const e=f.dst!==BC&&d.mac[v+'|'+f.dst];
  if(e){if(e.port!==inp&&this.inVlan(net,d,e.port,v))this.out(net,d,e.port,f,v);return}
  if(f.dst!==BC)net.log('flood',d.id,`${d.name} ne connaît pas ${f.dst} dans le VLAN ${v} : il inonde la trame sur les ports de ce VLAN`);
  for(const p in d.ports)if(p!==inp&&d.ports[p].link&&this.inVlan(net,d,p,v))this.out(net,d,p,f,v)},
 out(net,d,p,f,v){if(STP.st(d,p,v)!=='FWD')return;const g=Object.assign({},f);delete g.tag;if(this.eff(net,d,p)==='trunk'&&v!==this.ifc(d,p).nv)g.tag=v;net.send(d.id,p,g)},
 down(net,d){for(const k in d.mac){const p=d.mac[k].port;if(!d.ports[p]||!d.ports[p].link||!net.portUp(d.id,p))delete d.mac[k]}},
 sviUp(net,d,v){const s=d.cfg.run.svi[String(v)];if(!s||s.shut||!this.vlanOk(d,v))return false;for(const p in d.ports)if(net.portUp(d.id,p)&&this.inVlan(net,d,p,+v)&&STP.st(d,p,+v)==='FWD')return true;return false},
 sviIf(net,d,v){const s=d.cfg.run.svi[String(v)];if(!s)return null;const a=ip.n(s.ip),pr=ip.maskP(s.mask);if(a==null||pr==null)return null;
  return{n:'Vlan'+v,a,p:pr,mac:d.cpu,up:this.sviUp(net,d,v),send:f=>this.fwd(net,d,'CPU',f,+v)}},
 l3(net,d){return Object.keys(d.cfg.run.svi).map(v=>this.sviIf(net,d,v)).filter(Boolean)},
 gw(d){return ip.n(d.cfg.run.dgw)},
 /* switch multicouche (3560) : il route entre ses interfaces VLAN après « ip routing » */
 routing(d){return d.type==='mls'&&!!d.cfg.run.iprt},
 linkChange(net,d,p,up){const L=S.portLong(p);if(up){net.con(d.id,`%LINK-5-CHANGED: Interface ${L}, changed state to up`);net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${L}, changed state to up`)}
  else{net.con(d.id,`%LINK-5-CHANGED: Interface ${L}, changed state to ${this.ifc(d,p).shut?'administratively down':'down'}`);net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${L}, changed state to down`)}
  if(!up)this.down(net,d)},
 /* état des interfaces VLAN : messages quand elles montent / descendent */
 after(net,d){for(const v in d.cfg.run.svi){const u=this.sviUp(net,d,v);if(d.sviSt[v]===undefined){d.sviSt[v]=u;continue}if(u!==d.sviSt[v]){d.sviSt[v]=u;net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface Vlan${v}, changed state to ${u?'up':'down'}`)}}RIP.after(net,d);OSPF.after(net,d)},
 udp(net,d,i,P){if(d.type==='mls')iosUdp(net,d,i,P)},
 table(d,now){return Object.values(d.mac).filter(e=>now-e.t<=this.AGE).map(e=>({mac:e.m,port:e.port,vlan:e.v})).sort((a,b)=>a.vlan-b.vlan||a.port.localeCompare(b.port,undefined,{numeric:true}))},
 /* redémarrage : la configuration de démarrage remplace celle en cours ; les VLAN (fichier vlan.dat) restent */
 reload(net,d){const c=d.cfg;c.run=Object.assign(this.defRun('Switch'),c.start?clone(c.start):{});d.name=c.run.host;d.mac={};d.errd={};l3init(d);d.sviSt={};d.cli=null;RIP.reset(net,d);OSPF.reset(net,d);d.leases={};for(const p in d.ports)d.ports[p].st=false;net.refresh()}
};
ROLES.switch=SW;
/* ---------- STP : Spanning Tree par VLAN (PVST+, ou rapid-pvst) — hors cours, d'après la documentation Cisco ----------
   Rôles calculés sur la vue d'ensemble du réseau (les BPDU affichées en mode pas à pas portent ce résultat), avec les vraies règles :
   pont racine = plus petit identifiant (priorité + numéro de VLAN, puis adresse MAC) ; port racine = coût le plus bas vers la racine
   (19 pour 100 Mbit/s, 4 pour 1 Gbit/s), puis identifiant du voisin, puis priorité.numéro de port ; un seul port désigné par segment,
   les autres « Alternate » (bloqués). États : blocking → listening (15 s) → learning (15 s) → forwarding ; portfast ou rapid-pvst = tout de suite.
   net.stpDelay = attendre ces 30 s (le simulateur l'active ; les tests du moteur seulement quand ils le demandent). */
const STP_MC='0180.c200.0000',PVST_MC='0100.0ccc.cccd';
const cmpK=(a,b)=>{for(let i=0;i<a.length;i++){const x=a[i],y=b[i];const c=typeof x==='object'?STP.cmpB(x,y):x-y;if(c)return c}return 0};
const STP={
 isSw:d=>!!d&&d.role===ROLES.switch,
 cfg(d){const r=d.cfg.run;if(!r.stp)r.stp={mode:'pvst',prio:{},off:{}};return r.stp},
 prio(d,v){const p=this.cfg(d).prio[v];return p!=null?p:32768},
 bid(d,v){return{p:this.prio(d,v)+v,m:d.cpu}},
 cmpB(a,b){return a.p-b.p||(a.m<b.m?-1:a.m>b.m?1:0)},
 on(d,v){return!this.cfg(d).off[v]},
 pnum(d,p){return Object.keys(d.ports).indexOf(p)+1},
 ppri(d,p){const c=SW.ifc(d,p);return c.spp!=null?c.spp:128},
 pcost(net,d,p){const c=SW.ifc(d,p);if(c.stc)return c.stc;const o=net.peer(d.id,p);return p.startsWith('Gi')&&o&&o.p.startsWith('Gi')?4:19},
 vlans(d){return Object.keys(d.cfg.vlans).map(Number).filter(v=>v<1002)},
 ports(net,d,v){return Object.keys(d.ports).filter(p=>d.ports[p].link&&net.portUp(d.id,p)&&SW.inVlan(net,d,p,v))},
 calc(net){const sws=Object.values(net.devs).filter(d=>this.isSw(d)),res={},allV=new Set();sws.forEach(d=>this.vlans(d).forEach(v=>allV.add(v)));
  for(const v of allV){const mem=sws.filter(d=>SW.vlanOk(d,v)&&this.on(d,v)),adj={};
   for(const d of mem){adj[d.id]=[];for(const p of this.ports(net,d,v)){const o=net.peer(d.id,p),D=net.devs[o.d];const sw=mem.includes(D)&&this.ports(net,D,v).includes(o.p);adj[d.id].push({p,sw,q:sw?D:null,op:o.p})}}
   const seen=new Set();
   for(const d0 of mem){if(seen.has(d0.id))continue;const comp=[],stk=[d0];seen.add(d0.id);
    while(stk.length){const d=stk.pop();comp.push(d);for(const a of adj[d.id])if(a.sw&&!seen.has(a.q.id)){seen.add(a.q.id);stk.push(a.q)}}
    const root=comp.reduce((b,d)=>!b||this.cmpB(this.bid(d,v),this.bid(b,v))<0?d:b,null);
    const rc={[root.id]:0},done=new Set();
    for(;;){let u=null;for(const d of comp)if(!done.has(d.id)&&rc[d.id]!=null&&(!u||rc[d.id]<rc[u.id]))u=d;if(!u)break;done.add(u.id);
     for(const a of adj[u.id])if(a.sw&&a.q!==u){const c=rc[u.id]+this.pcost(net,a.q,a.op);if(rc[a.q.id]==null||c<rc[a.q.id])rc[a.q.id]=c}}
    const rp={};
    for(const d of comp){if(d===root)continue;let best=null;
     for(const a of adj[d.id]){if(!a.sw||a.q===d)continue;const k=[rc[a.q.id]+this.pcost(net,d,a.p),this.bid(a.q,v),this.ppri(a.q,a.op),this.pnum(a.q,a.op),this.ppri(d,a.p),this.pnum(d,a.p)];
      if(!best||cmpK(k,best.k)<0)best={k,p:a.p}}rp[d.id]=best?best.p:null}
    for(const d of comp){const R={root:this.bid(root,v),rootDev:root.id,cost:rc[d.id],rp:rp[d.id]||null,ports:{}};
     for(const a of adj[d.id]){const pid=[this.ppri(d,a.p),this.pnum(d,a.p)];let role;
      if(!a.sw)role='Desg';else if(a.p===rp[d.id])role='Root';
      else{const me=[rc[d.id],this.bid(d,v),pid[0],pid[1]],him=[rc[a.q.id],this.bid(a.q,v),this.ppri(a.q,a.op),this.pnum(a.q,a.op)];role=cmpK(me,him)<0?'Desg':a.q===d?'Back':'Altn'}
      R.ports[a.p]={role,cost:this.pcost(net,d,a.p),pid,edge:!!SW.ifc(d,a.p).pf,peerSw:a.sw}}
     (res[d.id]=res[d.id]||{})[v]=R}}}
  return res},
 /* appelé par net.refresh() : recalcule les rôles et lance les minuteries d'état */
 run(net){const res=this.calc(net),guard=[];
  for(const d of Object.values(net.devs)){if(!this.isSw(d))continue;const R=res[d.id]||{};d.stp=R;const SS=d.stpS||(d.stpS={}),rapid=this.cfg(d).mode==='rapid-pvst';
   for(const v in SS){for(const p in SS[v])if(!R[v]||!R[v].ports[p]){this.cancel(net,SS[v][p]);delete SS[v][p]}if(!R[v])delete SS[v]}
   for(const v in R){const sv=SS[v]||(SS[v]={});
    for(const p in R[v].ports){const P=R[v].ports[p];let s=sv[p];if(!s)s=sv[p]={st:'BLK'};
     if(P.peerSw&&SW.ifc(d,p).bg&&P.edge)guard.push([d,p]);
     if(P.role!=='Desg'&&P.role!=='Root'){this.cancel(net,s);s.st='BLK';continue}
     if(s.st==='FWD'||s.tm)continue;
     if(!net.stpDelay||P.edge||rapid){s.st='FWD';continue}
     this.go(net,d,s,'LIS',+v,p)}}
   if(net.bpdu&&!d.bpT&&Object.keys(R).length)this.tick(net,d)}
  /* BPDU Guard : un port portfast qui reçoit une BPDU (un switch y est branché) est coupé (err-disable) */
  for(const[d,p]of guard){if(d.errd&&d.errd[p])continue;(d.errd=d.errd||{})[p]=true;const L=S.portLong(p);
   net.con(d.id,`%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port ${L} with BPDU Guard enabled. Disabling port.`);net.con(d.id,`%PM-4-ERR_DISABLE: bpduguard error detected on ${p}, putting ${p} in err-disable state`);
   net.log('stp',d.id,`${d.name} coupe ${p} : BPDU Guard a vu un switch branché sur un port portfast`);net.sch.at(1,()=>net.refresh())}},
 go(net,d,s,st,v,p){s.st=st;net.log('stp',d.id,`${d.name} ${p} (VLAN ${v}) passe en ${st==='LIS'?'listening':'learning'} : 15 s d’attente`);
  s.tm=net.sch.at(15000,()=>{s.tm=null;if(net.devs[d.id]!==d||s.st!==st)return;if(st==='LIS')this.go(net,d,s,'LRN',v,p);else{s.st='FWD';net.log('stp',d.id,`${d.name} ${p} (VLAN ${v}) passe en forwarding : il transmet les trames`);net.refresh()}})},
 cancel(net,s){if(s&&s.tm){net.sch.cancel(s.tm);s.tm=null}},
 /* projet ouvert : le réseau « tournait déjà », tout est convergé */
 settle(net){this.run(net);for(const d of Object.values(net.devs))if(d.stpS)for(const v in d.stpS)for(const p in d.stpS[v]){const s=d.stpS[v][p];if(s.tm){this.cancel(net,s);s.st='FWD'}}net.refresh()},
 st(d,p,v){if(!this.isSw(d)||p==='CPU')return'FWD';if(!this.on(d,v))return'FWD';const s=d.stpS&&d.stpS[v]&&d.stpS[v][p];return s?s.st:'FWD'},
 /* BPDU (seulement quand le mode pas à pas les affiche) : toutes les 2 s, sur chaque port désigné */
 tick(net,d){d.bpT=net.sch.at(2000,()=>{d.bpT=null;if(net.devs[d.id]!==d||!net.bpdu)return;this.tick(net,d)});
  for(const v in d.stp){const R=d.stp[v];for(const p in R.ports){const P=R.ports[p];if(P.role!=='Desg'||!P.peerSw||this.st(d,p,+v)==='BLK')continue;
   const c=SW.ifc(d,p),tr=SW.eff(net,d,p)==='trunk',f={src:d.ports[p].mac,dst:+v===1||!tr?STP_MC:PVST_MC,type:'stp',stp:{v:+v,root:R.root,cost:R.cost,br:this.bid(d,+v),pid:P.pid}};
   if(tr&&+v!==c.nv)f.tag=+v;net.send(d.id,p,f)}}}
};
S.STP=STP;

/* ---------- HSRP version 1 (hors cours ; documentation Cisco : « Use HSRP Preempt and Track », guide HSRP IOS 15) ----------
   Hello multicast 224.0.0.2 (MAC 0100.5e00.0002), UDP 1985, toutes les 3 s ; temps d'attente (hold) 10 s.
   Priorité 100 par défaut ; la plus haute gagne, à égalité la plus haute adresse IP. Sans preempt, un routeur actif le reste.
   Adresse MAC virtuelle 0000.0c07.acXX (XX = groupe en hexadécimal). États : Init, Listen, Speak, Standby, Active. */
const HSRP_MC='0100.5e00.0002';
const HSRP={
 vmac(g){return'0000.0c07.ac'+(+g).toString(16).padStart(2,'0')},
 c(d,s){const c=RTR.ifc(d,s.n).sb;return c&&c[s.g]},
 pri(d,s){const c=this.c(d,s);return c&&c.pri!=null?c.pri:100},
 vip(d,s){const c=this.c(d,s);return c&&c.ip?ip.n(c.ip):s.learn!=null?s.learn:null},
 iface(net,d,s){return L3.ifs(net,d).find(i=>i.n===s.n)},
 after(net,d){const H=d.hsrp||(d.hsrp={}),live=new Set();
  for(const i of L3.ifs(net,d)){if(i.lo)continue;const C=RTR.ifc(d,i.n).sb;if(!C)continue;
   for(const g in C){const k=i.n+'|'+g;live.add(k);let s=H[k];if(!s)s=H[k]={n:i.n,g:+g,st:'Init',nb:{},ch:0,since:net.t,learn:null,tm:null};
    if(!i.up||i.a==null){if(s.st!=='Init'){this.set(net,d,s,'Init');s.nb={}}continue}
    if(s.st==='Init')this.set(net,d,s,'Listen');if(!s.tm)this.tick(net,d,s)}}
  for(const k in H)if(!live.has(k)){if(H[k].tm)net.sch.cancel(H[k].tm);delete H[k]}},
 tick(net,d,s){s.tm=net.sch.at(3000,()=>{s.tm=null;if(net.devs[d.id]!==d||!d.hsrp||d.hsrp[s.n+'|'+s.g]!==s||s.st==='Init')return;this.tick(net,d,s);
   for(const k in s.nb)if(net.t-s.nb[k].t>10000)delete s.nb[k];this.eval(net,d,s);this.hello(net,d,s)});
  this.hello(net,d,s)},
 hello(net,d,s){if(!['Speak','Standby','Active'].includes(s.st))return;const i=this.iface(net,d,s);if(!i||!i.up)return;
  i.send({src:s.st==='Active'?this.vmac(s.g):i.mac,dst:HSRP_MC,type:'hsrp',hsrp:{g:s.g,st:s.st,pri:this.pri(d,s),ip:i.a,vip:this.vip(d,s),pre:!!(this.c(d,s)||{}).pre}})},
 better(a,b){return a.pri-b.pri||a.ip-b.ip},
 eval(net,d,s){const i=this.iface(net,d,s);if(!i||!i.up||this.vip(d,s)==null)return;const me={pri:this.pri(d,s),ip:i.a},pre=!!(this.c(d,s)||{}).pre;
  const nb=Object.values(s.nb),act=nb.find(x=>x.st==='Active'),sbs=nb.filter(x=>x.st==='Standby'||x.st==='Speak'),sb=nb.find(x=>x.st==='Standby'),age=net.t-s.since;
  if(s.st!=='Active'&&act&&pre&&this.better(me,act)>0){this.set(net,d,s,'Active');return}
  switch(s.st){
   case'Listen':if((!act||!sb)&&age>=10000)this.set(net,d,s,'Speak');break;
   case'Speak':if(sb&&act&&this.better(sb,me)>0){this.set(net,d,s,'Listen');break}
    if(age>=10000&&!sbs.some(x=>this.better(x,me)>0))this.set(net,d,s,'Standby');break;
   case'Standby':if(!act){this.set(net,d,s,'Active');break}if(sb&&this.better(sb,me)>0)this.set(net,d,s,'Listen');break;
   case'Active':if(act&&this.better(act,me)>0)this.set(net,d,s,'Speak');break}},
 rx(net,d,i,f){const H=f.hsrp;const s=d.hsrp&&d.hsrp[i.n+'|'+H.g];if(!s||s.st==='Init'||H.ip===i.a)return;
  s.nb[H.ip]={st:H.st,pri:H.pri,ip:H.ip,pre:H.pre,t:net.t};const c=this.c(d,s);if(c&&!c.ip&&H.vip!=null)s.learn=H.vip;
  if(H.st==='Active'||s.st==='Active')this.eval(net,d,s)},
 set(net,d,s,st){const old=s.st;s.st=st;s.since=net.t;s.ch++;s.last=net.t;
  if(old!=='Init')net.con(d.id,`%HSRP-6-STATECHANGE: ${S.portLong(s.n)} Grp ${s.g} state ${old} -> ${st}`);
  net.log('hsrp',d.id,`${d.name} ${s.n} groupe ${s.g} : ${old} → ${st}`);
  if(st==='Active'){const i=this.iface(net,d,s),v=this.vip(d,s);if(i&&v!=null){const m=this.vmac(s.g);i.send({src:m,dst:BC,type:'arp',arp:{op:2,sip:v,smac:m,tip:v,tmac:BC}});this.hello(net,d,s)}}},
 /* groupes où ce routeur est actif sur l'interface n : [{vip, mac}] */
 active(d,n){const L=[];if(!d.hsrp)return L;for(const k in d.hsrp){const s=d.hsrp[k];if(s.n===n&&s.st==='Active'){const v=this.vip(d,s);if(v!=null)L.push({vip:v,mac:this.vmac(s.g),s})}}return L},
 reset(net,d){if(d.hsrp)for(const k in d.hsrp)if(d.hsrp[k].tm)net.sch.cancel(d.hsrp[k].tm);d.hsrp={}}
};
S.HSRP=HSRP;


/* ---------- routage IP (routeurs, switchs multicouches) ----------
   table = routes connectées (C) et locales (L) des interfaces actives, statiques (S, distance 1 par défaut), RIP (R, 120).
   La meilleure route = le plus long préfixe ; à préfixe égal, la plus petite distance administrative. */
const RIP_MC='0100.5e00.0009';
const RT={
 major(a){const f=a>>>24,p=f<128?8:f<192?16:24;return{n:ip.net(a,p),p}},
 table(net,d){const I=L3.ifs(net,d).filter(i=>i.up&&i.a!=null),R=[];
  for(const i of I){R.push({c:'C',n:ip.net(i.a,i.p),p:i.p,ad:0,m:0,i});R.push({c:'L',n:i.a,p:32,ad:0,m:0,i})}
  if(d.rip)for(const k in d.rip.db){const e=d.rip.db[k];if(e.m>=16)continue;const i=I.find(x=>x.n===e.i);if(i)R.push({c:'R',n:e.n,p:e.p,ad:120,m:e.m,nh:e.nh,i,t:e.t})}
  if(OSPF.on(d))for(const r of OSPF.routes(net,d)){const i=I.find(x=>x.n===r.i.n);if(i)R.push(Object.assign({},r,{i}))}
  const best=L=>{const B={};for(const r of L){const k=r.n+'/'+r.p;if(!B[k]||r.ad<B[k].ad)B[k]=r}return Object.values(B)};
  const st=(d.cfg.run.routes||[]);let res=[];
  /* routes statiques : interface de sortie active, ou prochain saut joignable (récursif, 3 passes) */
  for(let pass=0;pass<3;pass++){const base=best(R.concat(res));res=[];
   for(const s of st){const r={c:'S',n:s.n,p:s.p,ad:s.ad||1,m:0,nh:s.nh,ifn:s.ifn,s};
    if(s.ifn){const i=I.find(x=>x.n===s.ifn);if(!i)continue;r.i=i;r.fnh=s.nh;res.push(r);continue}
    let b=null;for(const x of base)if(x.s!==s&&ip.net(s.nh,x.p)===x.n&&(!b||x.p>b.p||(x.p===b.p&&x.ad<b.ad)))b=x;
    if(!b||(b.c!=='C'&&b.c!=='L'&&b.n===s.n&&b.p===s.p))continue;r.i=b.i;r.fnh=b.c==='C'||b.c==='L'?s.nh:(b.fnh!=null?b.fnh:b.nh);res.push(r)}}
  return best(R.concat(res))},
 lookup(net,d,dst){let b=null;for(const r of this.table(net,d))if(ip.net(dst,r.p)===r.n&&(!b||r.p>b.p))b=r;
  if(!b)return{err:'noroute'};const nh=b.c==='S'?(b.fnh!=null?b.fnh:dst):b.nh!=null?b.nh:dst;return{i:b.i,nh,r:b}},
 forward(net,d,inI,P){
  if(P.ttl<=1){net.log('icmp',d.id,`${d.name} : TTL épuisé pour un paquet vers ${ip.s(P.dst)} → message « TTL expired » à ${ip.s(P.src)}`);this.err(net,d,P,11,0);return}
  const r=this.lookup(net,d,P.dst);
  if(r.err){net.log('route',d.id,`${d.name} n’a aucune route vers ${ip.s(P.dst)} : paquet détruit, message « réseau injoignable » renvoyé`);this.err(net,d,P,3,0);return}
  if(S.PF&&d.type==='router'){P=S.PF.fout(net,d,inI,r.i,P);if(!P)return}
  net.log('route',d.id,`${d.name} route le paquet vers ${ip.s(P.dst)} par ${r.i.n}${r.nh!==P.dst?' (prochain saut '+ip.s(r.nh)+')':''}`);
  L3.xmit(net,d,r.i,r.nh,Object.assign({},P,{ttl:P.ttl-1}))},
 err(net,d,P,type,code){if(P.proto==='icmp'&&P.icmp.type!==8)return;L3.sendIp(net,d,{dst:P.src,proto:'icmp',icmp:{type,code,orig:{id:P.icmp&&P.icmp.id,seq:P.icmp&&P.icmp.seq,tsp:P.tcp?P.tcp.sp:undefined}}})}
};
S.RT=RT;

/* ---------- RIP (versions 1 et 2) : vraies mises à jour (UDP 520) envoyées toutes les 30 s et dès qu'un changement arrive ----------
   split horizon, route empoisonnée (métrique 16) quand une interface tombe, oubli après 180 s sans nouvelle, résumé automatique par classe. */
const RIP={
 on(d){return!!(d.role.routing&&d.role.routing(d)&&d.cfg.run.rip)},
 st(d){return d.rip||(d.rip={db:{},tm:null,trg:null,sig:''})},
 reset(net,d){if(d.rip){if(d.rip.tm)net.sch.cancel(d.rip.tm);if(d.rip.trg)net.sch.cancel(d.rip.trg)}d.rip=null},
 enabled(d,i){const c=d.cfg.run.rip;return!!(c&&i.a!=null&&c.nets.includes(RT.major(i.a).n))},
 ver(d){return d.cfg.run.rip.v===2?2:1},
 ifs(net,d){return L3.ifs(net,d).filter(i=>i.up&&i.a!=null&&this.enabled(d,i))},
 after(net,d){if(!this.on(d)){if(d.rip)this.reset(net,d);return}const s=this.st(d),I=L3.ifs(net,d);let ch=false;
  for(const k in s.db){const e=s.db[k];if(e.m>=16)continue;const i=I.find(x=>x.n===e.i);if(!i||!i.up||!this.enabled(d,i)){e.m=16;e.gc=net.t;ch=true}}
  /* un réseau branché qui disparaît est annoncé une fois avec la métrique 16 (route empoisonnée) */
  const cn={};for(const i of this.ifs(net,d))cn[ip.net(i.a,i.p)+'/'+i.p]=[ip.net(i.a,i.p),i.p];
  for(const k in s.conn||{})if(!cn[k]&&!s.db[k]){s.db[k]={n:s.conn[k][0],p:s.conn[k][1],m:16,gc:net.t,nh:0,i:''};ch=true}
  for(const k in cn)if(s.db[k]&&s.db[k].i==='')delete s.db[k];s.conn=cn;
  const sig=JSON.stringify([d.cfg.run.rip,I.map(i=>[i.n,i.a,i.p,i.up])]);if(sig!==s.sig){s.sig=sig;ch=true}
  if(ch)this.trigger(net,d);if(!s.tm)s.tm=net.sch.at(30000,()=>this.tick(net,d))},
 trigger(net,d){const s=this.st(d);if(s.trg)return;s.trg=net.sch.at(20,()=>{s.trg=null;if(net.devs[d.id]===d)this.send(net,d)})},
 tick(net,d){const s=this.st(d);s.tm=null;if(net.devs[d.id]!==d||!this.on(d))return;let ch=false;
  for(const k in s.db){const e=s.db[k];if(e.m<16&&net.t-e.t>180000){e.m=16;e.gc=net.t;ch=true;net.log('rip',d.id,`${d.name} : plus de nouvelles de ${ip.s(e.n)}/${e.p} depuis 180 s, route abandonnée`)}else if(e.m>=16&&net.t-e.gc>60000)delete s.db[k]}
  this.send(net,d);s.tm=net.sch.at(30000,()=>this.tick(net,d))},
 adv(net,d,out){const c=d.cfg.run.rip,v=this.ver(d);let L=[];
  for(const i of this.ifs(net,d))if(i.n!==out.n)L.push({n:ip.net(i.a,i.p),p:i.p,m:1});
  for(const k in this.st(d).db){const e=this.st(d).db[k];if(e.i!==out.n)L.push({n:e.n,p:e.p,m:Math.min(16,e.m+1)})}
  if(c.dio)L.push({n:0,p:0,m:1});
  if(c.auto!==false||v===1){const om=RT.major(out.a).n,M={},K=[];
   for(const r of L){if(r.p===0){K.push(r);continue}const mj=RT.major(r.n);
    if(mj.n!==om&&r.p>mj.p){const x=M[mj.n];if(!x)M[mj.n]={n:mj.n,p:mj.p,m:r.m};else x.m=Math.min(x.m,r.m)}else K.push(r)}
   L=K.concat(Object.values(M))}
  if(v===1){const om=RT.major(out.a).n;L=L.filter(r=>r.p===0||RT.major(r.n).n!==om||r.p===out.p)}
  return L},
 send(net,d){if(!this.on(d))return;const c=d.cfg.run.rip,v=this.ver(d);
  for(const i of this.ifs(net,d)){if((c.pas||[]).includes(i.n))continue;const L=this.adv(net,d,i);
   net.log('rip',d.id,`${d.name} envoie sa mise à jour RIPv${v} sur ${i.n} : ${L.length} réseau(x)`);
   i.send({src:i.mac,dst:i.p2p?'p2p':RIP_MC,type:'rip',rip:{v,src:i.a,r:L.map(r=>v===2?r:{n:r.n,m:r.m})}})}},
 rx(net,d,i,f){if(!this.on(d)||!this.enabled(d,i))return;const c=d.cfg.run.rip,P=f.rip;
  if((c.v===2&&P.v===1)||(c.v===1&&P.v===2)){net.log('rip',d.id,`${d.name} ignore une mise à jour RIPv${P.v} reçue sur ${i.n} : il est réglé en version ${c.v}`);return}
  if(P.src===i.a||!ip.same(P.src,i.a,i.p))return;
  const s=this.st(d),I=L3.ifs(net,d),me=RT.major(i.a).n;let ch=false;
  for(const x of P.r){let p=x.p;if(p==null)p=x.n===0?0:RT.major(x.n).n===me?i.p:RT.major(x.n).p;
   const n=ip.net(x.n,p),k=n+'/'+p,m=Math.min(16,x.m),e=s.db[k];
   if(I.some(y=>y.up&&y.a!=null&&y.p===p&&ip.net(y.a,y.p)===n))continue;
   if(m>=16){if(e&&e.nh===P.src&&e.m<16){e.m=16;e.gc=net.t;ch=true}continue}
   if(!e||e.m>=16||m<e.m||e.nh===P.src){if(!e||e.m!==m||e.nh!==P.src){ch=true;net.log('rip',d.id,`${d.name} apprend ${ip.s(n)}/${p} par ${ip.s(P.src)} (${m} saut${m>1?'s':''})`)}s.db[k]={n,p,m,nh:P.src,i:i.n,t:net.t}}}
  if(ch)this.trigger(net,d)}
};
S.RIP=RIP;

/* ---------- OSPF : Hello toutes les 10 s (mort après 40 s), élection DR/BDR sur Ethernet (attente de 40 s), voisins FULL,
   calcul du plus court chemin (SPF, Dijkstra) avec coût = 10^8 / bande passante (série 1544 kbit/s → 64, Fast/Gigabit → 1).
   Le router-id est choisi au démarrage du processus et ne change qu'après « clear ip ospf process » ou un redémarrage. */
const OSPF_MC='0100.5e00.0005';
const OSPF={
 ver:0,
 on(d){return!!(d.role.routing&&d.role.routing(d)&&d.cfg.run.ospf)},
 st(d){return d.ospf||(d.ospf={nb:{},ifs:{},tm:null,trg:null,rid:null,sig:''})},
 reset(net,d){if(d.ospf){if(d.ospf.tm)net.sch.cancel(d.ospf.tm);if(d.ospf.trg)net.sch.cancel(d.ospf.trg)}d.ospf=null;this.ver++},
 icfg(d,n){if(d.role===RTR)return RTR.ifc(d,n);const s=d.cfg.run.svi&&d.cfg.run.svi[n.replace(/^Vlan/,'')];return s||{}},
 area(d,i){const c=d.cfg.run.ospf;if(!c||i.a==null)return null;for(const s of c.nets)if(((i.a&~s.w)>>>0)===((s.n&~s.w)>>>0))return s.area;return null},
 cost(d,i){const x=this.icfg(d,i.n);if(x.cost)return x.cost;if(i.lo||/^Vlan/.test(i.n))return 1;
  const bw=x.bw||(i.n.startsWith('Se')?1544:i.n.startsWith('Fa')?100000:1000000);return Math.max(1,Math.floor(1e8/(bw*1000)))},
 pri(d,i){const x=this.icfg(d,i.n);return x.pri==null?1:x.pri},
 ifs(net,d){return L3.ifs(net,d).filter(i=>i.up&&i.a!=null&&this.area(d,i)!=null)},
 passive(d,i){return!!(i.lo||(d.cfg.run.ospf.pas||[]).includes(i.n))},
 calcRid(net,d){const c=d.cfg.run.ospf;if(c.rid)return ip.n(c.rid);const I=L3.ifs(net,d).filter(i=>i.up&&i.a!=null),lo=I.filter(i=>i.lo),L=lo.length?lo:I;
  return L.length?Math.max(...L.map(i=>i.a)):null},
 pid(d){return d.cfg.run.ospf.pid},
 after(net,d){if(!this.on(d)){if(d.ospf)this.reset(net,d);return}const s=this.st(d);this.ver++;
  if(s.rid==null){s.rid=this.calcRid(net,d);if(s.rid==null){if(!s.norid){s.norid=1;net.con(d.id,`%OSPF-4-NORTRID: OSPF process ${this.pid(d)} failed to allocate unique router-id and cannot start`)}return}s.norid=0}
  const I=this.ifs(net,d),names=I.map(i=>i.n);
  for(const k in s.nb){const i=I.find(x=>x.n===s.nb[k].i);if(!i||this.passive(d,i))this.drop(net,d,k,'Interface down or detached')}
  for(const i of I)if(!s.ifs[i.n])s.ifs[i.n]={up:net.t,wait:i.p2p||this.passive(d,i)?0:net.t+40000,dr:0,bdr:0};
  for(const n in s.ifs)if(!names.includes(n))delete s.ifs[n];
  const sig=JSON.stringify([d.cfg.run.ospf,I.map(i=>[i.n,i.a,i.p,this.cost(d,i),this.pri(d,i)])]);if(sig!==s.sig){s.sig=sig;this.trig(net,d)}
  if(!s.tm)s.tm=net.sch.at(10000,()=>this.tick(net,d))},
 trig(net,d){const s=this.st(d);if(s.trg)return;s.trg=net.sch.at(20,()=>{s.trg=null;if(net.devs[d.id]===d&&this.on(d))this.hello(net,d)})},
 tick(net,d){const s=d.ospf;if(!s)return;s.tm=null;if(net.devs[d.id]!==d||!this.on(d))return;
  for(const k in s.nb)if(net.t-s.nb[k].t>40000)this.drop(net,d,k,'Dead timer expired');
  for(const n in s.ifs){const x=s.ifs[n];if(x.wait&&net.t>=x.wait){x.wait=0;this.elect(net,d,n)}}
  this.hello(net,d);s.tm=net.sch.at(10000,()=>this.tick(net,d))},
 drop(net,d,k,why){const s=d.ospf,nb=s.nb[k];if(!nb)return;delete s.nb[k];this.ver++;
  if(nb.st==='FULL')net.con(d.id,`%OSPF-5-ADJCHG: Process ${this.pid(d)}, Nbr ${ip.s(nb.rid)} on ${S.portLong(nb.i)} from FULL to DOWN, Neighbor Down: ${why}`);
  net.log('ospf',d.id,`${d.name} perd son voisin OSPF ${ip.s(nb.rid)} (${why==='Dead timer expired'?'plus aucun Hello depuis 40 s':'interface coupée ou retirée d’OSPF'})`);
  const x=s.ifs[nb.i];if(x&&(x.dr===nb.rid||x.bdr===nb.rid)){if(x.dr===nb.rid)x.dr=0;if(x.bdr===nb.rid)x.bdr=0;if(!x.wait)this.elect(net,d,nb.i)}},
 hello(net,d){const s=d.ospf;if(!s||s.rid==null)return;
  for(const i of this.ifs(net,d)){if(this.passive(d,i))continue;const x=s.ifs[i.n]||{};
   const seen=Object.values(s.nb).filter(n=>n.i===i.n).map(n=>n.rid);
   i.send({src:i.mac,dst:i.p2p?'p2p':OSPF_MC,type:'ospf',ospf:{rid:s.rid,area:this.area(d,i),src:i.a,p:i.p,pri:this.pri(d,i),dr:x.dr||0,bdr:x.bdr||0,seen,p2p:!!i.p2p}})}},
 rx(net,d,i,f){if(!this.on(d))return;const s=this.st(d),H=f.ospf;if(s.rid==null)return;
  const ar=this.area(d,i);if(ar==null||this.passive(d,i))return;
  if(H.rid===s.rid){net.log('ospf',d.id,`${d.name} reçoit un Hello OSPF avec SON router-id ${ip.s(H.rid)} : deux routeurs ont le même router-id, pas de voisinage`);return}
  if(!i.p2p&&(H.p!==i.p||!ip.same(H.src,i.a,i.p))){net.log('ospf',d.id,`${d.name} ignore le Hello OSPF de ${ip.s(H.src)} sur ${i.n} : masque ou réseau différent du sien`);return}
  if(H.area!==ar){net.log('ospf',d.id,`${d.name} ignore le Hello OSPF de ${ip.s(H.src)} sur ${i.n} : zone (area) ${H.area} au lieu de ${ar}`);return}
  const k=H.rid+'@'+i.n;let nb=s.nb[k];const x=s.ifs[i.n]||(s.ifs[i.n]={up:net.t,wait:i.p2p?0:net.t+40000,dr:0,bdr:0});
  if(!nb){nb=s.nb[k]={rid:H.rid,a:H.src,i:i.n,pri:H.pri,st:'INIT',t:net.t,up:net.t};net.log('ospf',d.id,`${d.name} reçoit un Hello OSPF de ${ip.s(H.rid)} sur ${i.n} : nouveau voisin`);this.trig(net,d);this.ver++}
  nb.t=net.t;nb.a=H.src;nb.pri=H.pri;nb.dr=H.dr;nb.bdr=H.bdr;
  if(!H.seen.includes(s.rid)){if(nb.st!=='INIT'){nb.st='INIT';this.ver++}return}
  if(nb.st==='INIT'){nb.st='2WAY';this.ver++;this.trig(net,d)}
  if(x.wait&&(H.dr||H.bdr)){x.wait=0;x.dr=H.dr;x.bdr=H.bdr}
  if(x.wait)return;this.elect(net,d,i.n)},
 elect(net,d,n){const s=d.ospf,x=s.ifs[n];if(!x)return;const i=L3.ifs(net,d).find(y=>y.n===n);if(!i)return;
  if(i.p2p){x.dr=x.bdr=0;this.adj(net,d,n);return}
  const C=[{rid:s.rid,pri:this.pri(d,i)},...Object.values(s.nb).filter(b=>b.i===n&&b.st!=='INIT').map(b=>({rid:b.rid,pri:b.pri}))].filter(c=>c.pri>0);
  const best=L=>L.sort((a,b)=>b.pri-a.pri||b.rid-a.rid)[0],has=r=>!!r&&C.some(c=>c.rid===r);
  if(!has(x.dr)){x.dr=has(x.bdr)?x.bdr:0;if(x.dr&&x.dr===x.bdr)x.bdr=0}
  if(!x.dr){const b=best(C.slice());x.dr=b?b.rid:0}
  if(!has(x.bdr)||x.bdr===x.dr){const b=best(C.filter(c=>c.rid!==x.dr));x.bdr=b?b.rid:0}
  this.adj(net,d,n)},
 adj(net,d,n){const s=d.ospf,x=s.ifs[n];const i=L3.ifs(net,d).find(y=>y.n===n);
  for(const nb of Object.values(s.nb)){if(nb.i!==n||nb.st==='INIT')continue;
   const want=!!(i&&i.p2p)||x.dr===s.rid||x.bdr===s.rid||x.dr===nb.rid||x.bdr===nb.rid;
   if(want&&nb.st!=='FULL'){nb.st='FULL';nb.full=net.t;this.ver++;net.con(d.id,`%OSPF-5-ADJCHG: Process ${this.pid(d)}, Nbr ${ip.s(nb.rid)} on ${S.portLong(n)} from LOADING to FULL, Loading Done`);
    net.log('ospf',d.id,`${d.name} et ${ip.s(nb.rid)} sont voisins OSPF (FULL) : ils ont échangé leurs bases de données`)}
   else if(!want&&nb.st==='FULL'){nb.st='2WAY';this.ver++}}},
 role(d,n,rid){const x=d.ospf&&d.ospf.ifs[n];if(!x||(!x.dr&&!x.bdr))return'-';return x.dr===rid?'DR':x.bdr===rid?'BDR':'DROTHER'},
 /* calcul SPF : graphe des routeurs voisins (FULL, ou 2WAY entre deux DROTHER d'un réseau qui a un DR) */
 routes(net,d){const s=d.ospf;if(!s||s.rid==null||!this.on(d))return[];if(s.cv===this.ver&&s.cache)return s.cache;
  const R={},IF={};for(const id in net.devs){const D=net.devs[id];if(D.ospf&&D.ospf.rid!=null&&this.on(D)){R[id]=D;IF[id]=L3.ifs(net,D)}}
  const full=(D,b)=>b.st==='FULL'||Object.values(D.ospf.nb).some(o=>o.i===b.i&&o.st==='FULL');
  const edges=U=>{const L=[];for(const b of Object.values(U.ospf.nb)){if(b.st==='INIT'||!full(U,b))continue;
    const X=Object.values(R).find(X=>X.ospf.rid===b.rid&&Object.values(X.ospf.nb).some(o=>o.rid===U.ospf.rid&&o.st!=='INIT'&&full(X,o)));if(!X)continue;
    const i=IF[U.id].find(y=>y.n===b.i);if(!i)continue;L.push({to:X.id,c:this.cost(U,i),a:b.a,i:b.i,t:b.full||b.up})}return L};
  const dist={[d.id]:0},hop={},done={};
  for(;;){let u=null;for(const id in dist)if(!done[id]&&(u==null||dist[id]<dist[u]))u=id;if(u==null)break;done[u]=1;
   for(const e of edges(R[u])){const nd=dist[u]+e.c;if(dist[e.to]==null||nd<dist[e.to]){dist[e.to]=nd;hop[e.to]=u===d.id?{nh:e.a,i:e.i,t:e.t}:hop[u]}}}
  const mine=L3.ifs(net,d).filter(i=>i.up&&i.a!=null),myAreas=new Set(this.ifs(net,d).map(i=>this.area(d,i)));const B={};
  for(const id in dist){if(id===d.id||!hop[id])continue;const D=R[id];
   for(const i of this.ifs(net,D)){const p=i.lo?32:i.p,n=i.lo?i.a:ip.net(i.a,i.p);if(mine.some(y=>y.p===p&&ip.net(y.a,y.p)===n))continue;
    const m=dist[id]+this.cost(D,i),k=n+'/'+p;if(!B[k]||m<B[k].m)B[k]={c:'O',sub:myAreas.has(this.area(D,i))?'':'IA',n,p,ad:110,m,nh:hop[id].nh,i:{n:hop[id].i},t:hop[id].t}}
   const dio=D.cfg.run.ospf.dio;if(dio&&(dio==='always'||(D.cfg.run.routes||[]).some(r=>r.n===0&&r.p===0))){const k='0/0';if(!B[k]||dist[id]<B[k].dd)B[k]={c:'O',sub:'E2',n:0,p:0,ad:110,m:1,dd:dist[id],nh:hop[id].nh,i:{n:hop[id].i},t:hop[id].t}}}
  s.cv=this.ver;s.cache=Object.values(B);return s.cache},
 clear(net,d){if(!d.ospf)return;const s=d.ospf;for(const k in s.nb)this.drop(net,d,k,'Interface down or detached');this.reset(net,d);this.after(net,d)}
};
S.OSPF=OSPF;
/* DHCP sur un équipement Cisco : serveur (ip dhcp pool) ou agent de relais (ip helper-address) */
function iosUdp(net,d,i,P){const u=P.udp;if(!u||!u.dhcp)return;const m=u.dhcp,mine=a=>L3.ifs(net,d).find(x=>x.a===a);
 if(u.dp===67&&['OFFER','ACK','NAK'].includes(m.op)){const g=m.gi!=null&&mine(m.gi);if(!g)return;
  net.log('dhcp',d.id,`${d.name} (agent de relais) renvoie la réponse DHCP ${m.op} vers le client sur ${g.n}`);
  g.send({src:g.mac,dst:BC,type:'ip',ip:{src:g.a,dst:BC32,ttl:255,proto:'udp',udp:{sp:67,dp:68,dhcp:m}}});return}
 if(u.dp!==67)return;
 if(m.op==='RELEASE'){DHCPS.release(d,m.chaddr);return}
 const ref=m.gi||i.a;if(d.cfg.run.dhcp&&DHCPS.pools(net,d).some(p=>ip.net(ref,p.p)===p.net)){DHCPS.serve(net,d,i,m);return}
 const hl=m.gi?[]:(OSPF.icfg(d,i.n).helper||[]);
 for(const h of hl){net.log('dhcp',d.id,`${d.name} (agent de relais : ip helper-address) transmet le DHCP ${m.op} au serveur ${h}`);
  L3.sendIp(net,d,{dst:ip.n(h),proto:'udp',udp:{sp:67,dp:67,dhcp:Object.assign({},m,{gi:i.a})}})}
 if(!hl.length&&!m.gi&&m.op==='DISCOVER'&&d.cfg.run.dhcp)net.log('dhcp',d.id,`${d.name} reçoit un DHCP DISCOVER sur ${i.n} mais n’a aucun pool pour ce réseau`)}

/* routeur (style Cisco 2911) : interfaces éteintes au départ, sous-interfaces 802.1Q, liaisons série (DCE = 1er appareil du câble) */
const RIFDEF={shut:true,ip:'',mask:'',desc:'',clock:0,enc:null,bw:0,cost:0,pri:null,helper:null,sb:null};
const CLOCKS=[1200,2400,4800,9600,14400,19200,28800,32000,38400,48000,56000,57600,64000,72000,115200,125000,128000,148000,250000,500000,800000,1000000,1300000,2000000,4000000,8000000];
const RTR={
 CLOCKS,
 defRun(name){return{host:name,secret:'',enpw:'',spe:false,dl:true,motd:'',noRt:false,ifs:{},routes:[],rip:null,ospf:null,dhcp:null,con:{pw:'',login:false,ls:false},vty:{pw:'',login:true,ls:false}}},
 init(net,d){l3init(d);d.ios=1;const c=d.cfg;c.run=Object.assign(this.defRun(d.name),c.run||{});if(c.start===undefined)c.start=null;c.run.host=d.name;d.cli=null;d.ifSt={};d.leases={}},
 base(p){return p.includes('.')||p.startsWith('Lo')?Object.assign({},RIFDEF,{shut:false}):RIFDEF},
 ifc(d,p){return Object.assign({},this.base(p),d.cfg.run.ifs[p]||{})},
 setIf(d,p,k,v){const r=d.cfg.run.ifs,o=r[p]||(r[p]={});const b=this.base(p);if(v===b[k]||v==null)delete o[k];else o[k]=v;if(!Object.keys(o).length&&!p.includes('.')&&!p.startsWith('Lo'))delete r[p]},
 adminUp(d,p){return!this.ifc(d,p).shut},
 proto(net,d,p){if(!p.startsWith('Se'))return true;const l=net.linkOf(d.id,p);if(!l)return false;const D=net.devs[l.a.d];return!!(D&&D.role.ifc&&D.role.ifc(D,l.a.p).clock)},
 isDCE(net,d,p){const l=net.linkOf(d.id,p);return!l||(l.a.d===d.id&&l.a.p===p)},
 subs(d,p){return Object.keys(d.cfg.run.ifs).filter(k=>k.startsWith(p+'.')).sort((a,b)=>+a.split('.')[1]-+b.split('.')[1])},
 names(d){const L=[];for(const p in d.ports){L.push(p);L.push(...this.subs(d,p))}L.push(...Object.keys(d.cfg.run.ifs).filter(k=>k.startsWith('Lo')).sort((a,b)=>+a.slice(2)-+b.slice(2)));return L},
 up(net,d,n){if(n.startsWith('Lo'))return!this.ifc(d,n).shut;return net.lineUp(d.id,n.split('.')[0])&&!this.ifc(d,n).shut},
 l3(net,d){const L=[];for(const n of this.names(d)){const c=this.ifc(d,n),a=ip.n(c.ip),p=ip.maskP(c.mask);if(a==null||p==null)continue;const ph=n.split('.')[0],sub=n.includes('.');
   if(sub&&!c.enc)continue;
   if(n.startsWith('Lo')){L.push({n,a,p,mac:'0000.0000.0000',up:this.up(net,d,n),lo:1,send:()=>{}});continue}
   L.push({n,a,p,mac:d.ports[ph].mac,up:this.up(net,d,n),p2p:ph.startsWith('Se'),vlan:sub?c.enc.v:null,nat:sub&&!!c.enc.nat,
    send:f=>{const g=Object.assign({},f);delete g.tag;if(sub&&!c.enc.nat)g.tag=c.enc.v;net.send(d.id,ph,g)}})}return L},
 routing(d){return!d.cfg.run.noRt},
 gw(){return null},
 rx(net,d,port,f){const I=this.l3(net,d).filter(i=>i.n.split('.')[0]===port);
  const i=f.tag!=null?I.find(x=>x.vlan===f.tag&&!x.nat):(I.find(x=>!x.n.includes('.'))||I.find(x=>x.nat));
  if(!i||!i.up)return;
  if(S.PF){f=S.PF.rin(net,d,i,f);if(!f)return}
  if(f.type==='hsrp'){HSRP.rx(net,d,i,f);return}
  const va=HSRP.active(d,i.n);
  if(va.length){if(f.type==='arp'&&f.arp.op===1){const h=va.find(x=>x.vip===f.arp.tip);if(h){L3.learn(net,d,f.arp.sip,f.arp.smac,i);net.log('arp',d.id,`${d.name} (HSRP actif) répond : ${ip.s(h.vip)} est à ${h.mac}`);i.send({src:h.mac,dst:f.arp.smac,type:'arp',arp:{op:2,sip:h.vip,smac:h.mac,tip:f.arp.sip,tmac:f.arp.smac}});return}}
   if(va.some(x=>x.mac===f.dst))f=Object.assign({},f,{dst:i.mac})}
  L3.rx(net,d,i,f)},
 /* adresse virtuelle HSRP dont ce routeur est actif → l'interface qui la porte */
 vip(net,d,a){for(const i of L3.ifs(net,d))if(HSRP.active(d,i.n).some(x=>x.vip===a))return i;return null},
 linkChange(net,d,p,up){const L=S.portLong(p);net.con(d.id,`%LINK-5-CHANGED: Interface ${L}, changed state to ${up?'up':this.ifc(d,p).shut?'administratively down':'down'}`);
  if(!up)for(const k in d.arp)if(d.arp[k].i.split('.')[0]===p)delete d.arp[k]},
 after(net,d){for(const n of this.names(d)){const u=this.up(net,d,n);if(d.ifSt[n]===undefined){d.ifSt[n]=u;continue}
   if(u!==d.ifSt[n]){d.ifSt[n]=u;const L=S.portLong(n);if(n.includes('.')||n.startsWith('Lo'))net.con(d.id,`%LINK-5-CHANGED: Interface ${L}, changed state to ${u?'up':this.ifc(d,n).shut?'administratively down':'down'}`);
    net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${L}, changed state to ${u?'up':'down'}`)}}
  for(const n in d.ifSt)if(!this.names(d).includes(n))delete d.ifSt[n];RIP.after(net,d);OSPF.after(net,d);HSRP.after(net,d)},
 udp(net,d,i,P){iosUdp(net,d,i,P)},
 reload(net,d){const c=d.cfg;c.run=Object.assign(this.defRun('Router'),c.start?clone(c.start):{});d.name=c.run.host;l3init(d);d.ifSt={};d.cli=null;HSRP.reset(net,d);RIP.reset(net,d);OSPF.reset(net,d);d.leases={};for(const p in d.ports)d.ports[p].st=false;net.refresh()}
};
ROLES.router=RTR;

/* ---------- invite de commandes des PC (sorties en anglais, comme sous Windows) ---------- */
const FAILMSG='PING: transmit failed. General failure.';
const Cmd={
 run(net,d,line,out,end,nm){const t=line.trim().split(/\s+/),c=(t[0]||'').toLowerCase(),H=ROLES.host;const fin=()=>end&&end();
  if(d.rs&&S.REMOTE){S.REMOTE.line(net,d,line,out,end);return}
  if(!c){fin();return}
  if((c==='telnet'||c==='ssh')&&S.REMOTE){S.REMOTE.open(net,d,c,t.slice(1),out,end);return}
  if(c==='ipconfig'){const o=(t[1]||'').toLowerCase();
   if((o==='/renew'||o==='/release')&&d.cfg.dhcp){if(o==='/release'){DHCPC.release(net,d);out(this.ipconfig(net,d,''));fin();return}
    DHCPC.start(net,d,ok=>{out(ok?this.ipconfig(net,d,''):'\nAn error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.\n'+this.ipconfig(net,d,''));fin()});return}
   out(this.ipconfig(net,d,o));fin();return}
  if(c==='nslookup'){const q=t[1];if(!q){out('Usage: nslookup <name>');fin();return}const srv=ROLES.host.dns(d);
   if(srv==null){out('*** Default servers are not available\nServer:  UnKnown\nAddress:  127.0.0.1\n\n*** UnKnown can\'t find '+q+': No response from server');fin();return}
   DNSC.resolve(net,d,q,(a,err)=>{out(`Server:  UnKnown\nAddress:  ${ip.s(srv)}\n`);out(a!=null?`Name:    ${q}\nAddress:  ${ip.s(a)}`:err==='nx'?`*** UnKnown can't find ${q}: Non-existent domain`:'DNS request timed out.\n    timeout was 2 seconds.\n*** Request to UnKnown timed-out');fin()});return}
  if(c==='arp'){const o=(t[1]||'').toLowerCase();
   if(o==='-a'||o==='/a'){const A=H.addr(d);const L=Object.entries(d.arp).filter(([,e])=>net.t-e.t<=L3.arpAge(d));
    out(!A||!L.length?'No ARP Entries Found.':`\nInterface: ${ip.s(A.a)} --- 0x2\n  Internet Address      Physical Address      Type\n`+L.map(([k,e])=>`  ${ip.s(+k).padEnd(22)}${S.macWin(e.mac).toLowerCase().padEnd(22)}dynamic`).join('\n'));fin();return}
   if(o==='-d'||o==='/d'){d.arp={};out('');fin();return}
   out('Usage: arp -a  (display the ARP table)  |  arp -d  (delete the ARP table)');fin();return}
  if(c==='ping'){const arg=t[t.length-1];const dst=ip.n(arg);if(t.length<2){out('Usage: ping <IP address>');fin();return}
   if(dst==null){if(/^[a-z][a-z0-9.-]*$/i.test(arg)&&!nm){DNSC.resolve(net,d,arg,a=>{if(a==null){out(`Ping request could not find host ${arg}. Please check the name and try again.`);fin()}else this.run(net,d,'ping '+ip.s(a),out,end,arg)});return}out(`Ping request could not find host ${arg}. Please check the name and try again.`);fin();return}
   out(nm?`\nPinging ${nm} [${ip.s(dst)}] with 32 bytes of data:\n`:`\nPinging ${ip.s(dst)} with 32 bytes of data:\n`);let i=0,ok=0,rt=[];
   const one=()=>{L3.echo(net,d,dst,128,r=>{
     if(r&&r.fail)out(FAILMSG);
     else if(r&&r.type===0){ok++;rt.push(Math.round(r.rtt));(d.pingOk=d.pingOk||{})[ip.s(dst)]=net.t;out(`Reply from ${ip.s(r.from)}: bytes=32 time${r.rtt<1?'<1':'='+Math.round(r.rtt)}ms TTL=${r.ttl}`)}
     else if(r&&r.type===3){ok++;out(`Reply from ${ip.s(r.from)}: Destination ${r.code===0?'net':'host'} unreachable.`)}
     else if(r&&r.type===11){ok++;out(`Reply from ${ip.s(r.from)}: TTL expired in transit.`)}
     else out('Request timed out.');
     if(++i<4)net.sch.at(r&&!r.fail?1000-Math.min(999,r.rtt):(r&&r.fail?1000:0),one);
     else{const lost=4-ok;out(`\nPing statistics for ${ip.s(dst)}:\n    Packets: Sent = 4, Received = ${ok}, Lost = ${lost} (${lost*25}% loss),`+(rt.length?`\nApproximate round trip times in milli-seconds:\n    Minimum = ${Math.min(...rt)}ms, Maximum = ${Math.max(...rt)}ms, Average = ${Math.round(rt.reduce((a,b)=>a+b,0)/ok)}ms`:''));fin()}})};
   one();return}
  if(c==='tracert'){const dst=ip.n(t[t.length-1]);if(t.length<2||dst==null){out('Usage: tracert <IP address>');fin();return}
   out(`\nTracing route to ${ip.s(dst)} over a maximum of 30 hops:\n`);let ttl=1;
   const hop=()=>{const res=[];const probe=k=>{L3.echo(net,d,dst,ttl,r=>{res.push(r);if(k<2)probe(k+1);else{
      const from=(res.find(x=>x&&!x.fail)||{}).from;const col=res.map(x=>x&&!x.fail?((x.rtt<1?'<1':Math.round(x.rtt))+' ms').padStart(6)+'   ':'     *   ').join('');
      const un=res.find(x=>x&&x.type===3);
      out(`  ${String(ttl).padStart(2)}${col.padEnd(27)} ${from!=null?ip.s(from)+(un?` reports: Destination ${un.code===1?'host':'net'} unreachable.`:''):'Request timed out.'}`);
      if(from===dst||un||ttl>=30||res.every(x=>x&&x.fail)){out('\nTrace complete.');fin()}else{ttl++;hop()}}},1000)};probe(0)};hop();return}
  if(c==='curl'){const u=t[1]||'';const m=/^(?:http:\/\/)?([^\/:\s]+)(?::(\d+))?/i.exec(u);if(!u||!m){out('curl: try \'curl --help\' for more information');fin();return}
   const host=m[1],port=m[2]?+m[2]:80,go=a=>{const t0=net.t;S.TCP.connect(net,d,a,port,r=>{const ms=Math.max(1,Math.round(net.t-t0));
     if(r&&r.ok){const D={name:r.who||host};out(`<html><head><title>${D.name}</title></head><body><h1>${D.name}</h1><p>Web server (simulated)</p></body></html>`)}
     else if(r&&r.rst)out(`curl: (7) Failed to connect to ${host} port ${port} after ${ms} ms: Couldn't connect to server`);
     else if(r&&r.fail)out(`curl: (7) Failed to connect to ${host} port ${port} after ${ms} ms: Couldn't connect to server`);
     else if(r&&r.unreach!=null)out(`curl: (7) Failed to connect to ${host} port ${port} after ${ms} ms: Couldn't connect to server`);
     else out(`curl: (28) Failed to connect to ${host} port ${port} after ${ms} ms: Timed out`);fin()})};
   const a=ip.n(host);if(a!=null){go(a);return}DNSC.resolve(net,d,host,x=>{if(x==null){out(`curl: (6) Could not resolve host: ${host}`);fin()}else go(x)});return}
  if(c==='help'||c==='?'){out('Commands: ipconfig [/all | /release | /renew], ping <IP or name>, tracert <IP>, nslookup <name>, curl http://<IP or name>, telnet <IP>, ssh -l <user> <IP>, arp -a, arp -d, cls');fin();return}
  if(c==='cls'){out('\f');fin();return}
  out(`'${t[0]}' is not recognized as an internal or external command,\noperable program or batch file.`);fin()},
 ipconfig(net,d,opt){const c=d.cfg,A=ROLES.host.addr(d),linked=!!d.ports.Fa0.link,dh=c.dhcp?d.dh:null;
  if(opt&&opt!=='/all')return opt==='/release'||opt==='/renew'?'The operation failed as no adapter is in the state permissible for this operation.\n(The adapter has a static IP address: choose DHCP in the IP configuration.)':`Error: unrecognized or incomplete command line.\n\nUSAGE:\n    ipconfig [/all | /release | /renew]`;
  const L=['','Windows IP Configuration',''];
  if(opt==='/all')L.push(`   Host Name . . . . . . . . . . . . : ${d.name}`,'');
  L.push('','Ethernet adapter Ethernet:','');
  if(!linked){L.push('   Media State . . . . . . . . . . . : Media disconnected','   Connection-specific DNS Suffix  . :');if(opt==='/all')L.push(`   Physical Address. . . . . . . . . : ${S.macWin(d.ports.Fa0.mac)}`);return L.join('\n')}
  L.push(`   Connection-specific DNS Suffix  . : ${dh&&dh.dom||''}`);
  if(opt==='/all')L.push(`   Description . . . . . . . . . . . : Ethernet adapter`,`   Physical Address. . . . . . . . . : ${S.macWin(d.ports.Fa0.mac)}`,`   DHCP Enabled. . . . . . . . . . . : ${c.dhcp?'Yes':'No'}`);
  if(dh&&dh.apipa)L.push(`   Autoconfiguration IPv4 Address. . : ${ip.s(dh.a)}`,`   Subnet Mask . . . . . . . . . . . : 255.255.0.0`,`   Default Gateway . . . . . . . . . :`);
  else if(c.dhcp&&!dh)L.push(`   Default Gateway . . . . . . . . . :`);
  else{const gw=c.dhcp?(dh.gw!=null?ip.s(dh.gw):''):(c.gw&&ip.n(c.gw)!=null?c.gw:'');
   L.push(`   IPv4 Address. . . . . . . . . . . : ${A?ip.s(A.a):'0.0.0.0'}`,`   Subnet Mask . . . . . . . . . . . : ${A?ip.s(ip.pMask(A.p)):'0.0.0.0'}`,`   Default Gateway . . . . . . . . . : ${gw}`)}
  if(opt==='/all'){if(dh&&!dh.apipa&&dh.srv!=null)L.push(`   DHCP Server . . . . . . . . . . . : ${ip.s(dh.srv)}`);L.push(`   DNS Servers . . . . . . . . . . . : ${c.dhcp?(dh&&dh.dns||''):(c.dns||'')}`)}
  return L.join('\n')}
};
S.Cmd=Cmd;S.ROLES=ROLES;S.RIFDEF=RIFDEF;S.BC=BC;S.clone=clone;S.IFDEF=IFDEF;
if(typeof module!=='undefined')module.exports=S;
})(typeof window!=='undefined'?window:globalThis);
