
/* Simulateur réseau (outils/simu/ : engine.js, aide.js, ui.js ; tests outils/tests/test_simu.js). Injecté par build_entrainement.py. */
/*SIMU_DEBUT*/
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
     if(r&&r.ok){const D={name:r.who||host};out(`<html><head><title>${D.name}<\/title><\/head><body><h1>${D.name}<\/h1><p>Web server (simulated)<\/p><\/body><\/html>`)}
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

/* Simulateur réseau — étape 9 : listes de contrôle d'accès (ACL), NAT / PAT et un TCP minimal (code original).
   Ordre des opérations d'après la documentation Cisco « NAT Order of Operation » :
   de l'intérieur vers l'extérieur : ACL en entrée → routage → NAT → ACL en sortie ;
   de l'extérieur vers l'intérieur : ACL en entrée → NAT → routage → ACL en sortie.
   Un paquet créé par le routeur lui-même n'est pas filtré par une ACL de sortie. Une ACL appliquée mais inexistante laisse tout passer. */
(function(G){
const S=G.SIMU;if(!S)return;
const {ip,L3,RT,ROLES}=S;const RTR=ROLES.router;

/* ---------- ports nommés (comme IOS les affiche) ---------- */
const PN={tcp:{www:80,telnet:23,ftp:21,'ftp-data':20,smtp:25,pop3:110,domain:53},udp:{domain:53,bootps:67,bootpc:68,tftp:69,snmp:161,ntp:123,rip:520}};
const pname=(pr,v)=>{const T=PN[pr]||{};for(const k in T)if(T[k]===v)return k;return String(v)};
const ICMPT={echo:8,'echo-reply':0,unreachable:3,'time-exceeded':11};
const icname=v=>{for(const k in ICMPT)if(ICMPT[k]===v)return k;return String(v)};
const ANY={a:0,w:0xFFFFFFFF};

/* ---------- ACL ---------- */
const ACL={
 PN,ICMPT,
 kind(key){const n=/^\d+$/.test(key)?+key:null;if(n==null)return null;return(n>=1&&n<=99)||(n>=1300&&n<=1999)?'std':(n>=100&&n<=199)||(n>=2000&&n<=2699)?'ext':null},
 all(d){return d.cfg.run.acls||(d.cfg.run.acls={})},
 get(d,key){return(d.cfg.run.acls||{})[key]||null},
 /* adresse + masque générique : les bits à 1 du masque générique sont « peu importe » */
 hit(sp,a){return((a^sp.a)&~sp.w)>>>0===0},
 port(op,v){if(!op)return true;const[o,a,b]=op;return o==='eq'?v===a:o==='neq'?v!==a:o==='gt'?v>a:o==='lt'?v<a:v>=a&&v<=b},
 match(r,pk,std){if(r.act==='remark')return false;if(std)return this.hit(r.s,pk.src);
  if(r.pr!=='ip'&&r.pr!==pk.pr)return false;if(!this.hit(r.s,pk.src)||!this.hit(r.d,pk.dst))return false;
  if(r.pr==='tcp'||r.pr==='udp'){if(!this.port(r.sp,pk.sp)||!this.port(r.dp,pk.dp))return false;if(r.est&&!pk.ack)return false}
  if(r.pr==='icmp'&&r.it!=null&&pk.it!==r.it)return false;return true},
 /* true = autorisé ; compte les correspondances (show access-lists) */
 ok(d,key,pk,count=true){const L=this.get(d,key);if(!L)return true;const R=L.r.filter(r=>r.act!=='remark');if(!R.length)return true;
  for(const r of R)if(this.match(r,pk,L.t==='std')){if(count){const h=d.aclHit||(d.aclHit={});h[key+'#'+r.seq]=(h[key+'#'+r.seq]||0)+1}return r.act==='permit'}
  return false},
 /* ce que l'ACL voit d'une trame reçue (null = pas filtré : ARP, CDP…) */
 pk(f){if(f.type==='ip'){const P=f.ip,o={src:P.src,dst:P.dst,pr:P.proto};
   if(P.proto==='udp'){o.sp=P.udp.sp;o.dp=P.udp.dp}else if(P.proto==='tcp'){o.sp=P.tcp.sp;o.dp=P.tcp.dp;o.ack=/A|R/.test(P.tcp.flg)}else if(P.proto==='icmp')o.it=P.icmp.type;return o}
  if(f.type==='rip')return{src:f.rip.src,dst:f.rip.v===2?ip.n('224.0.0.9'):0xFFFFFFFF,pr:'udp',sp:520,dp:520};
  if(f.type==='ospf')return{src:f.ospf.src,dst:ip.n('224.0.0.5'),pr:'ospf'};
  if(f.type==='hsrp')return{src:f.hsrp.ip,dst:ip.n('224.0.0.2'),pr:'udp',sp:1985,dp:1985};
  return null},
 /* texte d'une règle : style « running-config » (cfg) ou « show access-lists » */
 spec(s,std,show){if(s.w===0xFFFFFFFF)return'any';if(s.w===0)return std?ip.s(s.a):'host '+ip.s(s.a);return std&&show?`${ip.s(s.a)}, wildcard bits ${ip.s(s.w)}`:`${ip.s(s.a)} ${ip.s(s.w)}`},
 pop(pr,op){if(!op)return'';return op[0]==='range'?` range ${pname(pr,op[1])} ${pname(pr,op[2])}`:` ${op[0]} ${pname(pr,op[1])}`},
 txt(r,std,show){if(r.act==='remark')return'remark '+r.txt;
  if(std)return(show?r.act.padEnd(6):r.act)+' '+this.spec(r.s,1,show)+(r.log?' log':'');
  return`${r.act} ${r.pr} ${this.spec(r.s,0)}${this.pop(r.pr,r.sp)} ${this.spec(r.d,0)}${this.pop(r.pr,r.dp)}${r.it!=null?' '+icname(r.it):''}${r.est?' established':''}${r.log?' log':''}`},
 /* lit les arguments d'une règle (à partir de permit / deny), tels que l'arbre IOS les a reconnus */
 parse(a,std){let i=0;const r={act:String(a[i++]).toLowerCase()};const nx=()=>a[i++],pk=()=>a[i];
  const addr=()=>{const w=String(nx());if(w==='any')return Object.assign({},ANY);if(w==='host')return{a:ip.n(nx()),w:0};const A_=ip.n(w);
   const W=pk()!=null&&ip.n(pk())!=null&&!(std)?ip.n(nx()):std&&pk()!=null&&ip.n(pk())!=null?ip.n(nx()):0;return{a:(A_&~W)>>>0,w:W,raw:A_}};
  const port=pr=>{const o=pk();if(!['eq','neq','gt','lt','range'].includes(o))return null;nx();const v=x=>typeof x==='number'?x:(PN[pr]||{})[x];
   if(o==='range'){const A_=v(nx()),B=v(nx());return['range',A_,B]}return[o,v(nx())]};
  if(std){r.s=addr();if(pk()==='log')r.log=1;return r}
  r.pr=String(nx());r.s=addr();if(r.pr==='tcp'||r.pr==='udp')r.sp=port(r.pr);r.d=addr();if(r.pr==='tcp'||r.pr==='udp')r.dp=port(r.pr);
  while(i<a.length){const w=String(nx());if(w==='log')r.log=1;else if(w==='established')r.est=1;else if(ICMPT[w]!=null)r.it=ICMPT[w]}return r},
 add(d,key,t,rule,seq){const A_=this.all(d);const L=A_[key]||(A_[key]={t,r:[],named:!/^\d+$/.test(key)});
  if(seq!=null&&L.r.some(x=>x.seq===seq))return'dup';
  /* une règle identique déjà présente n'est pas ajoutée une 2e fois (comme IOS) */
  const same=x=>x.act!=='remark'&&JSON.stringify(Object.assign({},x,{seq:0}))===JSON.stringify(Object.assign({},rule,{seq:0}));if(L.r.some(same))return'same';
  rule.seq=seq!=null?seq:(L.r.length?Math.max(...L.r.map(x=>x.seq))+10:10);L.r.push(rule);L.r.sort((x,y)=>x.seq-y.seq);return null},
 del(d,key){const A_=this.all(d);delete A_[key];if(d.aclHit)for(const k in d.aclHit)if(k.startsWith(key+'#'))delete d.aclHit[k]},
 show(d,only){const A_=d.cfg.run.acls||{},L=[];const keys=Object.keys(A_).sort((x,y)=>{const nx_=/^\d+$/.test(x),ny=/^\d+$/.test(y);return nx_&&ny?x-y:nx_?-1:ny?1:x.localeCompare(y)});
  for(const k of keys){if(only&&k!==only)continue;const X=A_[k];L.push(`${X.t==='std'?'Standard':'Extended'} IP access list ${k}`);
   for(const r of X.r){if(r.act==='remark')continue;const h=(d.aclHit||{})[k+'#'+r.seq];L.push(`    ${r.seq} ${this.txt(r,X.t==='std',1)}${h?` (${h} match${h>1?'es':''})`:''}`)}}
  return L.join('\n')},
 cfg(R){const A_=R.acls||{},L=[];const keys=Object.keys(A_);
  for(const k of keys.filter(k=>A_[k].named)){L.push(`ip access-list ${A_[k].t==='std'?'standard':'extended'} ${k}`);A_[k].r.forEach(r=>L.push(' '+this.txt(r,A_[k].t==='std')))}
  if(keys.some(k=>A_[k].named))L.push('!');
  for(const k of keys.filter(k=>!A_[k].named).sort((x,y)=>x-y))A_[k].r.forEach(r=>L.push(`access-list ${k} ${this.txt(r,A_[k].t==='std')}`));
  if(keys.some(k=>!A_[k].named))L.push('!');return L}
};
S.ACL=ACL;

/* ---------- NAT / PAT ---------- */
const TO={icmp:60000,udp:300000,tcp:86400000};
const NAT={
 TO,
 c(d){return d.cfg.run.nat||null},
 cc(d){return d.cfg.run.nat||(d.cfg.run.nat={pools:{},st:[],dyn:[]})},
 side(d,n){return RTR.ifc(d,n).nat||null},
 T(d,net){const T=d.natT||(d.natT=[]);for(let k=T.length-1;k>=0;k--)if(T[k].exp<net.t){T.splice(k,1);(d.natX=d.natX||{exp:0}).exp++}return T},
 Sm(d,net){const T=d.natS||(d.natS=[]);for(let k=T.length-1;k>=0;k--)if(T[k].exp<net.t)T.splice(k,1);return T},
 st(d){return d.natStat||(d.natStat={hits:0,miss:0})},
 sp(P){return P.proto==='icmp'?P.icmp.id:P.proto==='udp'?P.udp.sp:P.proto==='tcp'?P.tcp.sp:null},
 dp(P){return P.proto==='icmp'?P.icmp.id:P.proto==='udp'?P.udp.dp:P.proto==='tcp'?P.tcp.dp:null},
 setS(P,a,p){const Q=Object.assign({},P,{src:a});if(p!=null){if(P.proto==='icmp')Q.icmp=Object.assign({},P.icmp,{id:p});else if(P.proto==='udp')Q.udp=Object.assign({},P.udp,{sp:p});else if(P.proto==='tcp')Q.tcp=Object.assign({},P.tcp,{sp:p})}return Q},
 setD(P,a,p){const Q=Object.assign({},P,{dst:a});if(p!=null){if(P.proto==='icmp')Q.icmp=Object.assign({},P.icmp,{id:p});else if(P.proto==='udp')Q.udp=Object.assign({},P.udp,{dp:p});else if(P.proto==='tcp')Q.tcp=Object.assign({},P.tcp,{dp:p})}return Q},
 ifIp(net,d,n){const i=L3.ifs(net,d).find(x=>x.n===n);return i?i.a:null},
 poolAddrs(p){const L=[];for(let a=p.a;a<=p.b&&L.length<1024;a++)L.push(a>>>0);return L},
 /* adresse globale + port libres pour une nouvelle traduction avec surcharge (PAT) */
 freePort(d,net,pr,g,want){const T=this.T(d,net),used=p=>T.some(e=>e.pr===pr&&e.ig===g&&e.igp===p);if(!used(want))return want;for(let p=1024;p<65536;p++)if(!used(p))return p;return null},
 /* intérieur → extérieur : traduit la source. Renvoie le paquet traduit, ou null (abandonné) */
 out(net,d,P,outI){const C=this.c(d);if(!C||P.proto==='ospf')return P;const pr=P.proto,sp=this.sp(P),dp=this.dp(P),T=this.T(d,net),S_=this.st(d);
  let e=T.find(x=>x.pr===pr&&x.il===P.src&&x.ilp===sp&&x.ol===P.dst&&x.olp===dp);
  if(e){e.exp=net.t+(e.simple?86400000:TO[pr]||60000);S_.hits++;return this.setS(P,e.ig,e.igp)}
  let g=null,gp=sp,how='';
  const s=C.st.find(x=>ip.n(x.l)===P.src);
  if(s){g=ip.n(s.g);how='statique'}
  else for(const r of C.dyn){if(!ACL.ok(d,r.acl,{src:P.src,dst:P.dst,pr,sp,dp}))continue;
   if(r.ifn){g=this.ifIp(net,d,r.ifn);if(g==null)continue;if(r.ov){gp=this.freePort(d,net,pr,g,sp);how='PAT (surcharge) sur '+r.ifn}else{const u=this.Sm(d,net).find(x=>x.ig===g&&x.il!==P.src);if(u){S_.miss++;net.log('nat',d.id,`${d.name} : NAT impossible pour ${ip.s(P.src)} : l’adresse ${ip.s(g)} est déjà prise (pas de « overload »)`);return null}how='NAT dynamique sur '+r.ifn;this.simple(d,net,P.src,g)}break}
   const p=C.pools[r.pool];if(!p){net.log('nat',d.id,`${d.name} : la règle NAT utilise le pool « ${r.pool} », qui n’existe pas : paquet non traduit`);continue}
   if(r.ov){g=p.a;gp=this.freePort(d,net,pr,g,sp);how='PAT (surcharge) avec le pool '+r.pool}
   else{const Sm=this.Sm(d,net),cur=Sm.find(x=>x.il===P.src);if(cur){g=cur.ig;cur.exp=net.t+86400000}else{const fr=this.poolAddrs(p).find(a=>!Sm.some(x=>x.ig===a));
     if(fr==null){S_.miss++;net.log('nat',d.id,`${d.name} : pool NAT « ${r.pool} » épuisé : ${ip.s(P.src)} ne peut pas sortir (chaque poste prend une adresse du pool ; « overload » permettrait de la partager)`);(d.natX=d.natX||{exp:0}).full=(d.natX.full||0)+1;return null}
     g=fr;this.simple(d,net,P.src,g)}how='NAT dynamique (pool '+r.pool+')'}
   break}
  if(g==null)return P;/* pas concerné par le NAT : part tel quel (adresse privée) */
  if(gp==null){S_.miss++;return null}
  S_.miss++;e={pr,il:P.src,ilp:sp,ig:g,igp:gp,ol:P.dst,olp:dp,exp:net.t+(TO[pr]||60000)};T.push(e);
  net.log('nat',d.id,`${d.name} traduit (${how}) : ${ip.s(P.src)}${sp!=null?':'+sp:''} → ${ip.s(g)}${gp!=null?':'+gp:''}`);
  return this.setS(P,g,gp)},
 simple(d,net,il,ig){const Sm=this.Sm(d,net);if(!Sm.some(x=>x.il===il))Sm.push({il,ig,exp:net.t+86400000})},
 /* extérieur → intérieur : rend la destination d'origine */
 in(net,d,P){const C=this.c(d);if(!C)return P;const T=this.T(d,net),S_=this.st(d);
  if(P.proto==='icmp'&&(P.icmp.type===3||P.icmp.type===11)&&P.icmp.orig){const o=P.icmp.orig,pr=o.tsp!=null?'tcp':'icmp',port=o.tsp!=null?o.tsp:o.id;
   const e=T.find(x=>x.pr===pr&&x.ig===P.dst&&x.igp===port);if(e){S_.hits++;const Q=Object.assign({},P,{dst:e.il,icmp:Object.assign({},P.icmp,{orig:Object.assign({},o,pr==='tcp'?{tsp:e.ilp}:{id:e.ilp})})});return Q}}
  const pr=P.proto,dp=this.dp(P);
  let e=T.find(x=>x.pr===pr&&x.ig===P.dst&&x.igp===dp);
  if(e){e.exp=net.t+(TO[pr]||60000);S_.hits++;net.log('nat',d.id,`${d.name} retraduit la réponse : ${ip.s(P.dst)}${dp!=null?':'+dp:''} → ${ip.s(e.il)}${e.ilp!=null?':'+e.ilp:''}`);return this.setD(P,e.il,e.ilp)}
  const s=C.st.find(x=>ip.n(x.g)===P.dst);
  if(s){const l=ip.n(s.l);S_.miss++;if(dp!=null&&pr!=='ospf')T.push({pr,il:l,ilp:dp,ig:P.dst,igp:dp,ol:P.src,olp:this.sp(P),exp:net.t+(TO[pr]||60000)});
   net.log('nat',d.id,`${d.name} : NAT statique, ${ip.s(P.dst)} (adresse publique) → ${ip.s(l)} (serveur interne)`);return this.setD(P,l,null)}
  const m=this.Sm(d,net).find(x=>x.ig===P.dst);if(m){S_.hits++;return this.setD(P,m.il,null)}
  return P},
 /* adresses publiques pour lesquelles le routeur répond à l'ARP sur une interface « outside » */
 globals(net,d){const C=this.c(d);if(!C)return[];const L=C.st.map(x=>ip.n(x.g));for(const r of C.dyn)if(r.pool&&C.pools[r.pool])L.push(...this.poolAddrs(C.pools[r.pool]));return L},
 clear(d){d.natT=[];d.natS=[]},
 /* show ip nat translations */
 show(net,d){const T=this.T(d,net),C=this.c(d)||{st:[]},L=['Pro  Inside global         Inside local          Outside local         Outside global'];const w=(a,p)=>(ip.s(a)+(p!=null?':'+p:'')).padEnd(22);
  for(const e of T)L.push(e.pr.padEnd(5)+w(e.ig,e.igp)+w(e.il,e.ilp)+w(e.ol,e.olp)+w(e.ol,e.olp).trim());
  for(const s of C.st)L.push('---  '+String(s.g).padEnd(22)+String(s.l).padEnd(22)+'---'.padEnd(22)+'---');
  for(const m of this.Sm(d,net))L.push('---  '+ip.s(m.ig).padEnd(22)+ip.s(m.il).padEnd(22)+'---'.padEnd(22)+'---');
  return L.length>1?L.join('\n'):''},
 stats(net,d){const T=this.T(d,net),C=this.c(d)||{st:[],dyn:[],pools:{}},S_=this.st(d),I=RTR.names(d),Sm=this.Sm(d,net);
  const L=[`Total active translations: ${T.length+C.st.length+Sm.length} (${C.st.length} static, ${T.length+Sm.length} dynamic; ${T.length} extended)`,
   'Outside interfaces:',...I.filter(n=>this.side(d,n)==='out').map(n=>'  '+S.portLong(n)),'Inside interfaces: ',...I.filter(n=>this.side(d,n)==='in').map(n=>'  '+S.portLong(n)),
   `Hits: ${S_.hits}  Misses: ${S_.miss}`,`Expired translations: ${(d.natX||{}).exp||0}`,'Dynamic mappings:'];
  if(C.dyn.length)L.push('-- Inside Source');
  C.dyn.forEach((r,k)=>{if(r.ifn)L.push(`[Id: ${k+1}] access-list ${r.acl} interface ${S.portLong(r.ifn)}${r.ov?' overload':''} refcount ${T.length}`);
   else{const p=C.pools[r.pool];L.push(`[Id: ${k+1}] access-list ${r.acl} pool ${r.pool}${r.ov?' overload':''} refcount ${T.length}`);
    if(p){const n=p.b-p.a+1,u=r.ov?(T.length?1:0):Sm.length;L.push(` pool ${r.pool}: netmask ${ip.s(ip.pMask(p.p))}`,`\tstart ${ip.s(p.a)} end ${ip.s(p.b)}`,`\ttype generic, total addresses ${n}, allocated ${u} (${Math.round(u*100/n)}%), misses ${(d.natX||{}).full||0}`)}}});
  return L.join('\n')},
 cfg(R){const C=R.nat;if(!C)return[];const L=[];
  for(const k in C.pools){const p=C.pools[k];L.push(`ip nat pool ${k} ${ip.s(p.a)} ${ip.s(p.b)} netmask ${ip.s(ip.pMask(p.p))}`)}
  C.dyn.forEach(r=>L.push(`ip nat inside source list ${r.acl} ${r.ifn?'interface '+S.portLong(r.ifn):'pool '+r.pool}${r.ov?' overload':''}`));
  C.st.forEach(s=>L.push(`ip nat inside source static ${s.l} ${s.g}`));return L}
};
S.NAT=NAT;

/* ---------- branchement dans le routeur (appelé par engine.js) ---------- */
const MCAST=/^0100\.5e|^0000\.0c07\.ac/;
S.PF={
 /* trame reçue sur l'interface i : ACL en entrée puis NAT extérieur → intérieur. Renvoie la trame (éventuellement modifiée) ou null */
 rin(net,d,i,f){const x=RTR.ifc(d,i.n);
  if(f.type==='arp'){if(x.nat==='out'&&f.arp.op===1&&f.arp.tip!==i.a&&ip.same(f.arp.tip,i.a,i.p)&&NAT.globals(net,d).includes(f.arp.tip)){
    L3.learn(net,d,f.arp.sip,f.arp.smac,i);net.log('arp',d.id,`${d.name} répond pour l’adresse publique ${ip.s(f.arp.tip)} (NAT)`);
    i.send({src:i.mac,dst:f.arp.smac,type:'arp',arp:{op:2,sip:f.arp.tip,smac:i.mac,tip:f.arp.sip,tmac:f.arp.smac}});return null}return f}
  if(!(f.dst===i.mac||f.dst===S.BC||i.p2p||MCAST.test(f.dst)))return f;
  if(x.acin){const pk=ACL.pk(f);if(pk&&!ACL.ok(d,x.acin,pk)){net.log('acl',d.id,`${d.name} : l’ACL ${x.acin} (en entrée sur ${i.n}) refuse un paquet ${pk.pr} de ${ip.s(pk.src)} vers ${ip.s(pk.dst)}`);
    if(f.type==='ip')RT.err(net,d,f.ip,3,13);return null}}
  if(f.type==='ip'&&x.nat==='out'){const Q=NAT.in(net,d,f.ip);if(Q!==f.ip)return Object.assign({},f,{ip:Q})}
  return f},
 /* paquet routé de inI vers outI : NAT intérieur → extérieur puis ACL en sortie */
 fout(net,d,inI,outI,P){let Q=P;
  if(inI&&RTR.ifc(d,inI.n).nat==='in'&&RTR.ifc(d,outI.n).nat==='out'){Q=NAT.out(net,d,P,outI);if(!Q)return null}
  const k=RTR.ifc(d,outI.n).acout;
  if(k){const pk=ACL.pk({type:'ip',ip:Q});if(!ACL.ok(d,k,pk)){net.log('acl',d.id,`${d.name} : l’ACL ${k} (en sortie sur ${outI.n}) refuse un paquet ${pk.pr} de ${ip.s(pk.src)} vers ${ip.s(pk.dst)}`);RT.err(net,d,P,3,13);return null}}
  return Q}
};

/* ---------- TCP minimal : ouverture de connexion (SYN → SYN-ACK, ou RST si personne n'écoute) ---------- */
const TCP={
 rx(net,d,i,P){const t=P.tcp;
  if(t.flg==='S'){const ok=d.role.listen&&d.role.listen(net,d,t.dp,P);
   net.log('tcp',d.id,ok?`${d.name} accepte la connexion TCP sur le port ${t.dp} (SYN-ACK)`:`${d.name} : rien n’écoute sur le port TCP ${t.dp} → refus (RST)`);
   L3.sendIp(net,d,{dst:P.src,src:P.dst,proto:'tcp',tcp:{sp:t.dp,dp:t.sp,flg:ok?'SA':'R',who:ok?d.name:null}});return}
  const w=(d.tcpWait||{})[t.dp];if(!w||w.peer!==P.src&&w.peerG!==P.src)return;delete d.tcpWait[t.dp];net.sch.cancel(w.to);w.cb({ok:t.flg==='SA',rst:t.flg==='R',from:P.src,who:t.who,rtt:net.t-w.t0})},
 err(net,d,P){const o=P.icmp.orig;const w=(d.tcpWait||{})[o.tsp];if(!w)return;delete d.tcpWait[o.tsp];net.sch.cancel(w.to);w.cb({unreach:P.icmp.code,from:P.src})},
 /* cb({ok}|{rst}|{unreach}|{fail}|null = délai dépassé) */
 connect(net,d,dst,dp,cb,timeout=7000){const W=d.tcpWait||(d.tcpWait={});let sp=49152+((d._tcp=(d._tcp||0)+1)%16000);
  /* le SYN est renvoyé après 1 s puis 2 s sans réponse (le 1er peut se perdre pendant une résolution ARP) */
  const syn=()=>L3.sendIp(net,d,{dst,proto:'tcp',tcp:{sp,dp,flg:'S'}});
  W[sp]={cb,peer:dst,t0:net.t,to:net.sch.at(timeout,()=>{delete W[sp];cb(null)})};
  [1000,3000].forEach(t=>net.sch.at(t,()=>{if(W[sp]&&W[sp].t0<=net.t)syn()}));
  const r=syn();if(r){net.sch.cancel(W[sp].to);delete W[sp];net.sch.at(0,()=>cb({fail:r}))}}
};
S.TCP=TCP;
/* un serveur répond sur le port 80 (service HTTP, actif par défaut) */
ROLES.host.listen=(net,d,p)=>d.type==='server'&&p===80&&!(d.cfg.svc&&d.cfg.svc.http&&d.cfg.svc.http.on===false);
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — terminal style Cisco IOS (moteur original).
   Arbre de commandes par mode ; chaque nœud : {t: type, k: mot-clé, en: aide anglaise (affichée par « ? »), fr: explication en français, ch: suite, run}.
   Types : kw (mot-clé, abréviations acceptées) · num (r=[min,max]) · word · line (reste de la ligne) · ip · slot (n° de port 0/N) · range (liste de ports) · vlist (liste de VLAN).
   API : SIMU.IOS.exec(ctx, ligne) · help(ctx, ligne) · complete(ctx, ligne) · prompt(d) · start(ctx).
   ctx = {net, d, out(texte, surLaMêmeLigne), ask(invite, cb, {pw}), coach(html), changed()}. État de la session : d.cli. */
(function(G){
const S=G.SIMU;if(!S)return;
const {ip,VL,ROLES,L3,clone,RT}=S;const SW=ROLES.switch,RTR=ROLES.router;
const KIND=d=>d.type==='router'?'r':d.type==='mls'?'mls':'sw';
const routingOn=d=>!!(d.role.routing&&d.role.routing(d));

/* ---------- modes ---------- */
const MODES={
 off:{p:'',nom:'Console en veille',fr:'Appuie sur Entrée pour ouvrir la session.'},
 user:{p:'>',nom:'Mode utilisateur',fr:'On peut seulement regarder (quelques show) et tester (ping). Tape <code>enable<\/code> pour passer en mode privilégié.'},
 priv:{p:'#',nom:'Mode privilégié',fr:'Tous les <code>show<\/code>, la sauvegarde (<code>copy running-config startup-config<\/code>), le redémarrage. Tape <code>configure terminal<\/code> pour modifier la configuration.'},
 config:{p:'(config)#',nom:'Configuration globale',fr:'Réglages de tout le switch : nom, mots de passe, VLAN. <code>interface …<\/code> pour régler un port, <code>exit<\/code> ou <code>end<\/code> pour sortir.'},
 if:{p:'(config-if)#',nom:'Configuration d’interface',fr:'Réglages du port choisi : VLAN, mode access/trunk, description, shutdown. <code>exit<\/code> revient en configuration globale.'},
 range:{p:'(config-if-range)#',nom:'Plusieurs interfaces',fr:'Chaque commande s’applique à tous les ports de la plage choisie.'},
 svi:{p:'(config-if)#',nom:'Interface VLAN',fr:'Interface virtuelle du VLAN : sert à donner une adresse IP de gestion au switch.'},
 vlan:{p:'(config-vlan)#',nom:'Configuration de VLAN',fr:'Tu règles le VLAN choisi (son nom avec <code>name<\/code>). <code>exit<\/code> revient en configuration globale.'},
 line:{p:'(config-line)#',nom:'Configuration de ligne',fr:'Accès console ou à distance (vty) : mot de passe, login.'},
 rif:{p:'(config-if)#',nom:'Configuration d’interface',fr:'Réglages de l’interface du routeur : <code>ip address<\/code>, <code>no shutdown<\/code> (les interfaces d’un routeur sont éteintes au départ), <code>clock rate<\/code> côté DCE d’une liaison série.'},
 subif:{p:'(config-subif)#',nom:'Sous-interface',fr:'Une « interface virtuelle » dans un port physique, pour un VLAN : d’abord <code>encapsulation dot1Q N<\/code>, puis <code>ip address<\/code>. C’est le « router-on-a-stick ».'},
 ospf:{p:'(config-router)#',nom:'Configuration du routage OSPF',fr:'Réglages d’OSPF : <code>network<\/code> réseau + masque générique + <code>area<\/code> (la zone, 0 = zone principale), <code>router-id<\/code>, <code>passive-interface<\/code> (vers les PC), <code>default-information originate<\/code>.'},
 dhcp:{p:'(dhcp-config)#',nom:'Pool DHCP',fr:'Ce que le serveur DHCP donnera aux PC : <code>network<\/code> (réseau + masque), <code>default-router<\/code> (la passerelle), <code>dns-server<\/code>, <code>domain-name<\/code>. Les adresses à ne pas donner : <code>ip dhcp excluded-address<\/code> en configuration globale.'},
 nacls:{p:'(config-std-nacl)#',nom:'ACL standard nommée',fr:'Tu tapes les lignes de l’ACL : <code>permit<\/code> ou <code>deny<\/code> + adresse source (et masque générique). Elles sont lues dans l’ordre ; à la fin, tout ce qui n’a pas été autorisé est refusé.'},
 nacle:{p:'(config-ext-nacl)#',nom:'ACL étendue nommée',fr:'Tu tapes les lignes de l’ACL : <code>permit<\/code> ou <code>deny<\/code> + protocole + source + destination (+ port). Lues dans l’ordre ; à la fin, refus implicite de tout le reste.'},
 router:{p:'(config-router)#',nom:'Configuration du routage RIP',fr:'Réglages du protocole RIP : <code>version 2<\/code>, <code>network<\/code> (les réseaux branchés sur ce routeur), <code>no auto-summary<\/code>, <code>passive-interface<\/code>.'}
};

/* ---------- constructeurs de nœuds ---------- */
const H={glob:[],line0:[],line:[],swif:[],rt:[],proto:[],rif:[]};/* points d'accroche pour les modules ajoutés (acces.js) */
const K=(k,en,fr,o={})=>Object.assign({t:'kw',k,en,fr},o);
const A=(t,en,fr,o={})=>Object.assign({t,en,fr},o);
const LBL=n=>n.t==='kw'?n.k:n.t==='num'?`<${n.r[0]}-${n.r[1]}>`:n.t==='ip'?'A.B.C.D':n.t==='line'?'LINE':n.t==='slot'?'<0-9>':n.t==='range'?'<0-9>':n.t==='vlist'?'WORD':'WORD';

/* ---------- découpage de la ligne ---------- */
const IFT=[['FastEthernet','Fa'],['GigabitEthernet','Gi'],['Serial','Se'],['Loopback','Lo']];
function tokens(line){const T=[];const re=/\S+/g;let m;while((m=re.exec(line))){const w=m[0],at=m.index;
  const s=/^([a-zA-Z]+)(\d+\/\d+(?:\/\d+)?(?:\.\d+)?)$/.exec(w)||/^(lo|loo|loop|loopb|loopba|loopbac|loopback)(\d+)$/i.exec(w);
  if(s&&IFT.some(([L])=>L.toLowerCase().startsWith(s[1].toLowerCase()))){T.push({w:s[1],at});T.push({w:s[2],at:at+s[1].length});continue}
  const v=/^(vl|vla|vlan)(\d+)$/i.exec(w);if(v&&T.length&&'interface'.startsWith(T[T.length-1].w.toLowerCase())&&T[T.length-1].w.length>=3){T.push({w:v[1],at});T.push({w:v[2],at:at+v[1].length});continue}
  T.push({w,at})}return T}
function portsOfRange(d,str){const out=[];for(const seg of str.split(',')){if(!seg.trim())continue;const m=/^\s*([a-zA-Z]+)\s*(\d+)\/(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(seg);if(!m)return null;
  const t=IFT.find(([L])=>L.toLowerCase().startsWith(m[1].toLowerCase()));if(!t)return null;const a=+m[3],b=m[4]?+m[4]:a;if(b<a)return null;
  for(let i=a;i<=b;i++){const p=t[1]+m[2]+'/'+i;if(!d.ports[p])return null;if(!out.includes(p))out.push(p)}}return out.length?out:null}

/* ---------- reconnaissance ---------- */
function m1(n,T,i,c){const t=T[i]&&T[i].w;if(t==null)return null;const lw=t.toLowerCase();
 switch(n.t){
  case'kw':return n.k.toLowerCase().startsWith(lw)?{n:1,v:n.k,x:n.k.toLowerCase()===lw}:null;
  case'num':return/^\d+$/.test(t)&&+t>=n.r[0]&&+t<=n.r[1]?{n:1,v:+t}:null;
  case'word':return{n:1,v:t};
  case'line':return{n:T.length-i,v:T.slice(i).map(x=>x.w).join(' ')};
  case'ip':return ip.n(t)!=null?{n:1,v:t}:null;
  case'slot':{const m=(n.sub?/^(\d+\/\d+(?:\/\d+)?)(?:\.(\d+))?$/:/^(\d+\/\d+(?:\/\d+)?)$/).exec(t);if(!m||!c.d.ports[n.pre+m[1]])return null;if(m[2]!=null&&(+m[2]<1||+m[2]>4094))return null;return{n:1,v:n.pre+m[1]+(m[2]!=null?'.'+(+m[2]):'')}}
  case'range':{const r=portsOfRange(c.d,c.line.slice(T[i].at));return r?{n:T.length-i,v:r}:null}
  case'vlist':{const P=VL.parse(t);return P!==undefined&&P!==null&&P.size?{n:1,v:t}:null}
 }return null}
/* parcourt l'arbre ; renvoie {ok, node, args, err, i (n° du mot fautif), level (choix possibles à cet endroit)} */
function walk(c,roots,T){let level=roots,node=null;const args=[];let i=0;
 while(i<T.length){const C=[];for(const n of level){const r=m1(n,T,i,c);if(r)C.push([n,r])}
  if(!C.length)return{err:'invalid',i,level,node,args};
  let pick;const kws=C.filter(([n])=>n.t==='kw');
  if(kws.length){const ex=kws.filter(([,r])=>r.x);if(ex.length)pick=ex[0];else if(kws.length===1)pick=kws[0];else return{err:'ambiguous',i,level,cands:kws.map(([n])=>n.k),node,args}}
  else pick=C[0];
  node=pick[0];args.push(pick[1].v);i+=pick[1].n;level=node.ch||[]}
 if(!node)return{err:'empty',i:0,level:roots,args};
 if(node.run)return{ok:1,node,args,level};
 return{err:'incomplete',i:T.length,level,node,args}}

/* ---------- utilitaires de configuration ---------- */
const run=c=>c.d.cfg.run;
const vname=v=>'VLAN'+String(v).padStart(4,'0');
const DEFV={'1002':'fddi-default','1003':'token-ring-default','1004':'fddinet-default','1005':'trnet-default'};
function t7(pw){const X='dsfd;kfoA,.iyewrkldJKDHSUBsgvca69834ncxv9873254k;fg87';let h=0;for(const ch of pw)h=(h*31+ch.charCodeAt(0))>>>0;const s=h%16;
 return String(s).padStart(2,'0')+[...pw].map((ch,i)=>(ch.charCodeAt(0)^X.charCodeAt((s+i)%X.length)).toString(16).toUpperCase().padStart(2,'0')).join('')}
function md5ish(pw){const A='./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';let h=2166136261,o='';for(let k=0;k<26;k++){for(const ch of pw+k)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;o+=A[h%64]}return'$1$'+o.slice(0,4)+'$'+o.slice(4)}
function eachIf(c,fn){(c.d.cli.ifs||[]).forEach(p=>fn(p))}
function ensureVlan(c,v){const V=c.d.cfg.vlans;if(!V[v]){V[v]={n:vname(v)};return true}return false}
function changed(c){c.net.refresh();c.changed&&c.changed()}
const canon=o=>Array.isArray(o)?'['+o.map(canon).join(',')+']':o&&typeof o==='object'?'{'+Object.keys(o).sort().filter(k=>o[k]!==undefined).map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}':JSON.stringify(o);
function modified(d){const c=d.cfg;return canon(c.run)!==canon(Object.assign(d.role.defRun(d.type==='router'?'Router':'Switch'),c.start||{}))}

/* ---------- running-config ---------- */
function buildCfg(d,R){if(d.type==='router')return buildCfgR(d,R);const L=['!','version 15.0','no service timestamps log datetime msec','no service timestamps debug datetime msec',(R.spe?'':'no ')+'service password-encryption','!','hostname '+R.host,'!'];
 if(R.secret)L.push('enable secret 5 '+md5ish(R.secret));if(R.enpw)L.push('enable password '+(R.spe?'7 '+t7(R.enpw):R.enpw));if(R.secret||R.enpw)L.push('!');
 H.glob.forEach(f=>L.push(...f(R)));if(!R.dl)L.push('no ip domain-lookup','!');
 if(R.iprt)L.push('ip routing','!');
 {const T=R.stp||{mode:'pvst',prio:{},off:{}};L.push('spanning-tree mode '+(T.mode||'pvst'),'spanning-tree extend system-id');Object.keys(T.prio||{}).sort((a,b)=>a-b).forEach(v=>L.push(`spanning-tree vlan ${v} priority ${T.prio[v]}`));Object.keys(T.off||{}).sort((a,b)=>a-b).forEach(v=>L.push('no spanning-tree vlan '+v));L.push('!')}
 if(d.type==='mls')L.push(...dhcpCfg(R));
 for(const p in d.ports){const c=Object.assign({},S.IFDEF,R.ifs[p]||{});L.push('interface '+S.portLong(p));
  if(c.desc)L.push(' description '+c.desc);if(c.av!==1)L.push(' switchport access vlan '+c.av);if(c.nv!==1)L.push(' switchport trunk native vlan '+c.nv);
  if(c.al!=='all')L.push(' switchport trunk allowed vlan '+c.al);
  if(c.mode!=='auto')L.push(' switchport mode '+(c.mode==='desirable'?'dynamic desirable':c.mode));if(c.nonego)L.push(' switchport nonegotiate');H.swif.forEach(f=>L.push(...f(c,p,d)));
  if(c.shut)L.push(' shutdown');if(c.pf)L.push(' spanning-tree portfast');if(c.bg)L.push(' spanning-tree bpduguard enable');if(c.stc)L.push(' spanning-tree cost '+c.stc);if(c.spp!=null)L.push(' spanning-tree port-priority '+c.spp);L.push('!')}
 for(const v of Object.keys(R.svi).sort((a,b)=>a-b)){const s=R.svi[v];L.push('interface Vlan'+v);if(s.desc)L.push(' description '+s.desc);L.push(s.ip?` ip address ${s.ip} ${s.mask}`:' no ip address');(s.helper||[]).forEach(h=>L.push(' ip helper-address '+h));if(s.cost)L.push(' ip ospf cost '+s.cost);if(s.pri!=null)L.push(' ip ospf priority '+s.pri);if(s.shut)L.push(' shutdown');L.push('!')}
 if(R.iprt)L.push(...rtCfg(R));
 if(R.dgw)L.push('ip default-gateway '+R.dgw,'!');
 if(R.motd)L.push('banner motd ^C'+R.motd+'^C','!');
 const ln=(o)=>{const x=[];H.line0.forEach(f=>x.push(...f(o,R)));if(o.pw)x.push(' password '+(R.spe?'7 '+t7(o.pw):o.pw));if(o.ls)x.push(' logging synchronous');if(o.login)x.push(o.login==='local'?' login local':' login');H.line.forEach(f=>x.push(...f(o,R)));return x};
 L.push('line con 0',...ln(R.con),'!','line vty 0 4',...ln(R.vty),'line vty 5 15',...ln(R.vty),'!','!','end');return L.join('\n')}
function showRun(d){const b=buildCfg(d,d.cfg.run);return`Building configuration...\n\nCurrent configuration : ${b.length+30} bytes\n${b}`}

/* ---------- show ---------- */
function stIf(c,p){const d=c.d;if(SW.ifc(d,p).shut)return['administratively down','down'];return c.net.portUp(d.id,p)?['up','up']:['down','down']}
const pad=(s,n)=>String(s).padEnd(n);
function sIpBrief(c){const d=c.d,L=['Interface              IP-Address      OK? Method Status                Protocol '];
 for(const p in d.ports){const[s,pr]=stIf(c,p);L.push(pad(S.portLong(p),23)+pad('unassigned',16)+'YES manual '+pad(s,22)+pr)}
 for(const v of Object.keys(run(c).svi).sort((a,b)=>a-b)){const sv=run(c).svi[v];const up=SW.sviUp(c.net,d,v);L.push(pad('Vlan'+v,23)+pad(sv.ip||'unassigned',16)+'YES manual '+pad(sv.shut?'administratively down':'up',22)+(up?'up':'down'))}
 return L.join('\n')}
function portsInVlan(c,v){const d=c.d;return Object.keys(d.ports).filter(p=>{const x=SW.ifc(d,p);return SW.eff(c.net,d,p)!=='trunk'&&x.av===+v})}
function sVlanBrief(c,full){const d=c.d,V=d.cfg.vlans,L=['','VLAN Name                             Status    Ports','---- -------------------------------- --------- -------------------------------'];
 const ids=Object.keys(V).map(Number).sort((a,b)=>a-b);
 for(const v of ids){const P=portsInVlan(c,v);const rows=[];for(let i=0;i<P.length;i+=4)rows.push(P.slice(i,i+4).join(', '));
  L.push(pad(v,5)+pad(V[v].n,33)+pad('active',10)+(rows[0]||''));for(let i=1;i<rows.length;i++)L.push(' '.repeat(48)+rows[i])}
 for(const v in DEFV)L.push(pad(v,5)+pad(DEFV[v],33)+'act/unsup');
 if(full){L.push('','VLAN Type  SAID       MTU   Parent RingNo BridgeNo Stp  BrdgMode Trans1 Trans2','---- ----- ---------- ----- ------ ------ -------- ---- -------- ------ ------');
  for(const v of ids)L.push(`${pad(v,5)}enet  ${pad(100000+v,11)}1500  -      -      -        -    -        0      0`)}
 return L.join('\n')}
function sTrunk(c){const d=c.d,T=Object.keys(d.ports).filter(p=>SW.eff(c.net,d,p)==='trunk'&&c.net.portUp(d.id,p));if(!T.length)return'';
 const md=p=>{const m=SW.ifc(d,p).mode;return m==='trunk'?'on':m};
 const act=p=>{const x=SW.ifc(d,p);const s=VL.parse(x.al);return VL.fmt(new Set(Object.keys(d.cfg.vlans).map(Number).filter(v=>s==null||s.has(v))))};
 const alw=p=>{const x=SW.ifc(d,p);return x.al==='all'?'1-1005':x.al};
 const L=['Port        Mode         Encapsulation  Status        Native vlan'];T.forEach(p=>L.push(pad(p,12)+pad(md(p),13)+pad('802.1q',15)+pad('trunking',14)+SW.ifc(d,p).nv));
 L.push('','Port        Vlans allowed on trunk');T.forEach(p=>L.push(pad(p,12)+alw(p)));
 L.push('','Port        Vlans allowed and active in management domain');T.forEach(p=>L.push(pad(p,12)+act(p)));
 L.push('','Port        Vlans in spanning tree forwarding state and not pruned');T.forEach(p=>L.push(pad(p,12)+act(p)));return L.join('\n')}
function sMac(c,A){const d=c.d;let L=SW.table(d,c.net.t);const vi=A.indexOf('vlan');if(vi>=0)L=L.filter(e=>e.vlan===A[vi+1]);const ii=A.indexOf('interface');if(ii>=0)L=L.filter(e=>e.port===A[ii+2]);
 return`          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n\n`+L.map(e=>`${String(e.vlan).padStart(4)}    ${pad(e.mac,18)}DYNAMIC     ${e.port}`).join('\n')+(L.length?'\n':'')}
function sStatus(c){const d=c.d,L=['','Port      Name               Status       Vlan       Duplex  Speed Type'];
 for(const p in d.ports){const x=SW.ifc(d,p),st=x.shut?'disabled':SW.errd(d,p)?'err-disabled':c.net.portUp(d.id,p)?'connected':'notconnect',tr=SW.eff(c.net,d,p)==='trunk';
  L.push(pad(p,10)+pad(x.desc.slice(0,18),19)+pad(st,13)+pad(tr?'trunk':x.av,11)+pad('auto',8)+pad('auto',6)+(p.startsWith('Gi')?'10/100/1000BaseTX':'10/100BaseTX'))}return L.join('\n')}
function sIf1(c,p){const d=c.d,x=SW.ifc(d,p),P=d.ports[p],[s,pr]=stIf(c,p),gi=p.startsWith('Gi');
 return[`${S.portLong(p)} is ${s}, line protocol is ${pr} (${s==='up'?'connected':x.shut?'disabled':'notconnect'})`,`  Hardware is Lance, address is ${P.mac} (bia ${P.mac})`,...(x.desc?[`  Description: ${x.desc}`]:[]),
  ` MTU 1500 bytes, BW ${gi?1000000:100000} Kbit, DLY ${gi?10:100} usec,`,'     reliability 255/255, txload 1/255, rxload 1/255','  Encapsulation ARPA, loopback not set','  Keepalive set (10 sec)',
  s==='up'?`  Full-duplex, ${gi?'1000Mb/s':'100Mb/s'}`:'  Auto-duplex, Auto-speed','  input flow-control is off, output flow-control is off','  ARP type: ARPA, ARP Timeout 04:00:00','  Last input 00:00:08, output 00:00:05, output hang never',
  '  Queueing strategy: fifo','  Output queue :0/40 (size/max)',`     ${P.rx} packets input, ${P.rx*64} bytes, 0 no buffer`,'     Received 0 broadcasts, 0 runts, 0 giants, 0 throttles','     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored, 0 abort',
  `     ${P.tx} packets output, ${P.tx*64} bytes, 0 underruns`,'     0 output errors, 0 collisions, 1 interface resets'].join('\n')}
function sIfVlan(c,v){const s=run(c).svi[v];if(!s)return null;const up=SW.sviUp(c.net,c.d,v);
 return[`Vlan${v} is ${s.shut?'administratively down':'up'}, line protocol is ${up?'up':'down'}`,`  Hardware is CPU Interface, address is ${c.d.cpu} (bia ${c.d.cpu})`,...(s.desc?[`  Description: ${s.desc}`]:[]),...(s.ip?[`  Internet address is ${s.ip}/${ip.maskP(s.mask)}`]:[]),
  '  MTU 1500 bytes, BW 100000 Kbit, DLY 1000000 usec,','     reliability 255/255, txload 1/255, rxload 1/255','  Encapsulation ARPA, loopback not set','  ARP type: ARPA, ARP Timeout 04:00:00'].join('\n')}
function sArp(c){const d=c.d,L=['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'];
 for(const i of L3.ifs(c.net,d))L.push(`Internet  ${pad(ip.s(i.a),17)}${pad('-',11)}${pad(i.mac,16)}ARPA   ${i.n}`);
 for(const k in d.arp){const e=d.arp[k];L.push(`Internet  ${pad(ip.s(+k),17)}${pad(String(Math.floor((c.net.t-e.t)/60000)),11)}${pad(e.mac,16)}ARPA   ${e.i}`)}return L.join('\n')}
function sRoute(c){const g=run(c).dgw;return`Default gateway is ${g||'not set'}\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty`}
const cnt=(d,t)=>Object.keys(d.ports).filter(p=>p.startsWith(t)).length,hwm=d=>S.MODELS[d.type][d.cfg.model]||S.MODELS[d.type][S.DEFMODEL[d.type]];
const sn=(d,k)=>{let h=7;for(const ch of d.id+k)h=(h*31+ch.charCodeAt(0))>>>0;return'FTX'+(1500+h%400)+h.toString(36).toUpperCase().slice(0,4).padEnd(4,'X')};
/* show inventory (forme de la sortie IOS ; numéros de série inventés) */
function sInventory(c){const d=c.d,L=[],e=(n,ds,pid,vid,k)=>L.push(`NAME: "${n}", DESCR: "${ds}"`,`PID: ${pad(pid,18)}, VID: ${vid}, SN: ${sn(d,k)}`,'');
 if(d.type==='router'){e('CISCO2911/K9 chassis','CISCO2911/K9 chassis','CISCO2911/K9','V07 ','ch');const M=S.modsOf(d.cfg);for(let s=0;s<4;s++)if(M[s])e(`${S.MODS[M[s]].desc} on Slot 0 SubSlot ${s}`,S.MODS[M[s]].desc,M[s],'V01 ','s'+s)}
 else{const m=hwm(d);e('1',m.pid,m.pid,'V02 ','ch')}
 return L.join('\n')}
/* show cdp neighbors (CDP : annonces toutes les 60 s entre équipements Cisco ; ici, voisins dont le câble est branché) */
function sCdp(c){const d=c.d,net=c.net,ab=p=>p.replace(/^Fa/,'Fas ').replace(/^Gi/,'Gig ').replace(/^Se/,'Ser '),cap={router:'R B S I',switch:'S I',mls:'R S I'},plat={router:'C2900',switch:'2960',mls:'3560'};
 const L=['Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge','                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone','Device ID        Local Intrfce     Holdtme    Capability  Platform  Port ID'];
 for(const p in d.ports){const l=net.linkOf(d.id,p);if(!l||!net.cableUp(l)||!net.adminUp(d.id,p))continue;const o=net.peer(d.id,p),D=net.devs[o.d];if(!D||!D.ios||!net.adminUp(o.d,o.p))continue;
  L.push(pad(D.name,17)+pad(ab(p),18)+pad(String(120+(D.id.length*7)%50),11)+pad(cap[D.type],12)+pad(plat[D.type],10)+ab(o.p))}
 return L.join('\n')}
function sVersion(c){if(KIND(c.d)==='r')return`Cisco IOS Software, C2900 Software (simulation), Version 15.1\n\n${c.d.name} uptime is ${Math.floor(c.net.t/60000)} minutes\n\nCisco CISCO2911/K9 (simulated) processor\n${cnt(c.d,'Gi')} Gigabit Ethernet interfaces\n${cnt(c.d,'Se')?cnt(c.d,'Se')+' Low-speed serial(sync/async) network interface(s)\n':''}Configuration register is 0x2102`;if(KIND(c.d)==='mls')return`Simulated ${hwm(c.d).nom} multilayer switch (TSSR simulator)\nIOS-style software, Version 12.2 (simulation)\n\n${c.d.name} uptime is ${Math.floor(c.net.t/60000)} minutes\n\n${Object.keys(c.d.ports).length} Ethernet interfaces\nBase ethernet MAC Address       : ${c.d.cpu}\nConfiguration register is 0xF`;return`Simulated ${hwm(c.d).nom} switch (TSSR simulator)\nIOS-style software, Version 15.0 (simulation)\n\n${c.d.name} uptime is ${Math.floor(c.net.t/60000)} minutes\n\n${Object.keys(c.d.ports).length} Ethernet interfaces (${cnt(c.d,'Fa')} FastEthernet, ${cnt(c.d,'Gi')} GigabitEthernet)\nBase ethernet MAC Address       : ${c.d.cpu}\nConfiguration register is 0xF`}

/* ---------- ping et traceroute IOS ---------- */
function iosPing(c,dst){const d=c.d,net=c.net;const D=ip.n(dst);
 c.out('Type escape sequence to abort.');c.out(`Sending 5, 100-byte ICMP Echos to ${ip.s(D)}, timeout is 2 seconds:`);c.out('');let i=0,ok=0,u=0;const rt=[];c.busy(true);
 const one=()=>{L3.echo(net,d,D,255,r=>{if(r&&r.type===0){ok++;rt.push(Math.round(r.rtt));c.out('!',1)}else{if(r&&r.type===3)u++;c.out(r&&r.type===3?'U':'.',1)}
   if(++i<5)net.sch.at(r&&r.fail?2000:r&&r.type===0?0:0,one);
   else{c.out(`Success rate is ${ok*20} percent (${ok}/5)`+(ok?`, round-trip min/avg/max = ${Math.min(...rt)}/${Math.round(rt.reduce((a,b)=>a+b,0)/ok)}/${Math.max(...rt)} ms`:''));c.busy(false,{ping:{ok,dst:ip.s(D),u}})}},2000)};one()}
function iosTrace(c,dst){const d=c.d,net=c.net,D=ip.n(dst);c.out('Type escape sequence to abort.');c.out(`Tracing the route to ${ip.s(D)}`);c.out('');let ttl=1;c.busy(true);
 const hop=()=>{const res=[];const probe=k=>{L3.echo(net,d,D,ttl,r=>{res.push(r);if(k<2)probe(k+1);else{const f=(res.find(x=>x&&!x.fail)||{}).from;
   const un=res.some(x=>x&&x.type===3);
   c.out(`  ${ttl} `+(f!=null?ip.s(f)+' '+res.map(x=>x&&!x.fail?(x.type===3?'!N':Math.round(x.rtt)+' msec'):'*').join(' '):res.map(()=>'*').join('    ')));
   if(f===D||un||ttl>=30||res.every(x=>x&&x.fail))c.busy(false);else{ttl++;hop()}}},2000)};probe(0)};hop()}

/* ---------- arbres de commandes ---------- */
const IP_ARG=(fr,run)=>A('ip','Destination address',fr,{run});
const PING=K('ping','Send echo messages','Teste la communication avec une adresse (5 échos ICMP : ! = réponse, . = rien).',{ch:[IP_ARG('Adresse à tester.',(c,a)=>iosPing(c,a[1]))]});
const TRACE=K('traceroute','Trace route to destination','Montre les équipements traversés jusqu’à une adresse.',{ch:[IP_ARG('Adresse à atteindre.',(c,a)=>iosTrace(c,a[1]))]});
const IFSEL=(fr)=>[K('FastEthernet','FastEthernet IEEE 802.3','Port FastEthernet (100 Mbit/s) : Fa0/1 à Fa0/24.',{ch:[A('slot','FastEthernet interface number','Numéro du port, ex. 0/1.',{pre:'Fa',run:fr})]}),
 K('GigabitEthernet','GigabitEthernet IEEE 802.3z','Port GigabitEthernet (1 Gbit/s) : Gi0/1 ou Gi0/2.',{ch:[A('slot','GigabitEthernet interface number','Numéro du port, ex. 0/1.',{pre:'Gi',run:fr})]})];
const out=(c,s)=>{c.out(s);};
function SHOW(priv,kind){const ch=[
 K('arp','ARP table','Table ARP du switch (adresses IP ↔ MAC connues par son interface VLAN).',{run:c=>out(c,sArp(c))}),
 K('history','Display the session command history','Les dernières commandes tapées.',{run:c=>out(c,(c.d.cli.h||[]).slice(-10).map(x=>'  '+x).join('\n'))}),
 K('interfaces','Interface status and configuration','État détaillé des ports (ou d’un seul port).',{run:c=>out(c,Object.keys(c.d.ports).map(p=>sIf1(c,p)).join('\n'))
  ,ch:[...IFSEL((c,a)=>out(c,sIf1(c,a[a.length-1]))).map(n=>Object.assign({},n,{ch:n.ch.map(s=>Object.assign({},s,{run:(c,a)=>out(c,sIf1(c,a[a.length-1]))}))}))
   ,K('Vlan','Catalyst Vlans','Interface VLAN (adresse de gestion).',{ch:[A('num','Vlan interface number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>{const r=sIfVlan(c,String(a[a.length-1]));out(c,r||'% Invalid input detected')}})]})
   ,K('status','Show interface line status','Tableau : chaque port, son état (connected / notconnect / disabled) et son VLAN.',{run:c=>out(c,sStatus(c))})
   ,K('trunk','Show interface trunk information','Les ports en trunk, leur VLAN natif et les VLAN autorisés.',{run:c=>out(c,sTrunk(c))})]}),
 K('ip','IP information','Informations IP.',{ch:[K('arp','IP ARP table','Table ARP.',{run:c=>out(c,sArp(c))}),
   K('interface','IP interface status and configuration','État IP des interfaces.',{ch:[K('brief','Brief summary of IP status and configuration','Tableau résumé : chaque interface, son adresse, son état (up/down).',{run:c=>out(c,sIpBrief(c))})]}),
   K('protocols','IP routing protocol process parameters and statistics','Les protocoles de routage actifs (RIP : version, réseaux annoncés, voisins).',{run:c=>out(c,sProt(c))}),
   ROUTEKW('Sur un switch de niveau 2 : la passerelle par défaut du switch. Sur un switch multicouche avec ip routing : la table de routage.')]}),
 K('mac','MAC configuration','Table d’adresses MAC.',{ch:[K('address-table','MAC forwarding table','Table MAC : quelle adresse est derrière quel port, par VLAN.',{run:(c,a)=>out(c,sMac(c,a)),
   ch:[K('dynamic','dynamic entry type','Seulement les adresses apprises.',{run:(c,a)=>out(c,sMac(c,a))}),K('vlan','VLAN keyword','Seulement un VLAN.',{ch:[A('num','VLAN number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>out(c,sMac(c,a))})]}),
    K('interface','interface keyword','Seulement un port.',{ch:IFSEL((c,a)=>out(c,sMac(c,a)))})]})]}),
 K('version','System hardware and software status','Modèle, version, adresse MAC du switch.',{run:c=>out(c,sVersion(c))}),K('inventory','Show the physical inventory','Matériel : modèle exact et numéro de série.',{run:c=>out(c,sInventory(c))}),K('cdp','CDP information','Voisins Cisco directement reliés (CDP) : nom, port local, port d’en face.',{ch:[K('neighbors','CDP neighbor entries','Tableau des voisins : Device ID, Local Intrfce, Port ID.',{run:c=>out(c,sCdp(c))})]}),
 K('vlan','VTP VLAN status','Les VLAN, leur nom et leurs ports access.',{run:c=>out(c,sVlanBrief(c,1)),ch:[K('brief','VTP all VLAN status in brief','Tableau des VLAN : numéro, nom, ports access de chacun (les trunks n’y figurent pas).',{run:c=>out(c,sVlanBrief(c))})]})];
 if(priv)ch.push(K('running-config','Current operating configuration','Configuration en cours (en mémoire vive) : perdue au redémarrage si elle n’est pas sauvegardée.',{run:c=>out(c,showRun(c.d))}),
  K('startup-config','Contents of startup configuration','Configuration de démarrage (sauvegardée), chargée au redémarrage.',{run:c=>{const s=c.d.cfg.start;out(c,s?`Using ${buildCfg(c.d,s).length} bytes\n${buildCfg(c.d,s)}`:'startup-config is not present')}}));
 ch.sort((a,b)=>a.k.localeCompare(b.k));return K('show','Show running system information','Affiche des informations (état, tables, configuration). Ne modifie rien.',{ch})}

function enter(c,mode,o={}){Object.assign(c.d.cli,{mode},o)}
const EXITEND=[K('exit','Exit from configuration mode','Remonte d’un niveau (ici : retour en configuration globale).',{run:c=>enter(c,'config',{ifs:null,vl:null,ln:null})}),
 K('end','Exit to privileged EXEC mode','Revient directement au mode privilégié (#).',{run:c=>{enter(c,'priv',{ifs:null,vl:null,ln:null});c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration (ex. do show vlan brief).',{ch:[A('line','Exec Command','La commande à lancer.',{run:(c,a)=>doCmd(c,a[1])})]})];

const mkU=k=>[K('enable','Turn on privileged commands','Passe en mode privilégié (#).',{run:c=>{const R=run(c);if(!R.secret&&!R.enpw){if(c.vty){c.out('% No password set');c.err='À distance (Telnet / SSH), IOS refuse <code>enable<\/code> tant qu’aucun <code>enable secret<\/code> n’est configuré : c’est une protection.';return}enter(c,'priv');return}let n=0;
  const tryPw=()=>c.ask('Password:',v=>{if(v===(R.secret||R.enpw)){enter(c,'priv');c.changed&&c.changed(1)}else if(++n<3)tryPw();else c.out(R.secret?'% Bad secrets':'% Access denied')},{pw:1});tryPw()}}),
 K('exit','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),K('logout','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),
 PING,k==='r'?SHOWR(false):SHOW(false,k),TRACE];
const mkP=k=>[...(k==='r'?[]:[K('clear','Reset functions','Remet à zéro une table.',{ch:[K('mac','MAC configuration','Table MAC.',{ch:[K('address-table','MAC forwarding table','Table MAC.',{ch:[K('dynamic','dynamic entry type','Efface les adresses MAC apprises (le switch les réapprendra).',{run:c=>{c.d.mac={}}})]})]})]})]),
 K('configure','Enter configuration mode','Passe en configuration globale. Forme courte : conf t.',{run:c=>c.ask('Configuring from terminal, memory, or network [terminal]? ',v=>{if(!v||'terminal'.startsWith(v.toLowerCase()))confT(c);else c.out('?Must be "terminal", "memory" or "network"')}),
  ch:[K('terminal','Configure from the terminal','Configuration depuis le clavier (le cas normal).',{run:c=>confT(c)})]}),
 K('copy','Copy from one file to another','Copie un fichier de configuration.',{ch:[K('running-config','Copy from current system configuration','La configuration en cours…',{ch:[K('startup-config','Copy to startup configuration','… vers celle de démarrage : c’est la SAUVEGARDE. Sans elle, tout est perdu au redémarrage.',{run:c=>c.ask('Destination filename [startup-config]? ',()=>save(c))})]})]}),
 K('disable','Turn off privileged commands','Revient au mode utilisateur (>).',{run:c=>enter(c,'user')}),
 K('erase','Erase a filesystem','Efface un fichier.',{ch:[K('startup-config','Erase contents of configuration memory','Efface la configuration de démarrage (le switch redémarrera « vide »).',{run:c=>c.ask('Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]',v=>{if(v===''||/^y/i.test(v)){c.d.cfg.start=null;c.out('[OK]');c.out('Erase of nvram: complete');c.out('%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram');c.changed&&c.changed()}})})]}),
 K('exit','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),
 PING,K('reload','Halt and perform a cold restart','Redémarre le switch : il recharge la configuration de démarrage.',{run:c=>reload(c)}),
 k==='r'?SHOWR(true):SHOW(true,k),TRACE,
 K('write','Write running configuration to memory, network, or terminal','Sauvegarde la configuration (ancienne forme de copy running-config startup-config).',{run:c=>save(c),ch:[K('memory','Write to NV memory','Sauvegarde dans la mémoire de démarrage.',{run:c=>save(c)})]})];

const IFCMD=(target)=>[
 K('description','Interface specific description','Ajoute une description au port (ex. « Vers PC compta »). Bonne pratique.',{ch:[A('line','Up to 240 characters describing this interface','Le texte.',{run:(c,a)=>eachIf(c,p=>SW.setIf(c.d,p,'desc',a[1].slice(0,240)))})]}),
 K('exit','Exit from interface configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config',{ifs:null})}),
 ...EXITEND.slice(1),
 K('no','Negate a command or set its defaults','Annule une commande (remet la valeur par défaut).',{ch:[
  K('description','Interface specific description','Retire la description.',{run:c=>eachIf(c,p=>SW.setIf(c.d,p,'desc',''))}),
  K('shutdown','Shutdown the selected interface','Allume le port (no shutdown).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'shut',false));changed(c)}}),
  K('spanning-tree','Spanning Tree Subsystem','STP.',{ch:[K('portfast','Portfast','Retire portfast.',{run:c=>eachIf(c,p=>SW.setIf(c.d,p,'pf',false))})]}),
  K('switchport','Set switching mode characteristics','Réglages de commutation.',{ch:[
   K('access','Set access mode characteristics of the interface','Mode access.',{ch:[K('vlan','Set VLAN when interface is in access mode','Remet le port dans le VLAN 1.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'av',1));changed(c)}})]}),
   K('mode','Set trunking mode of the interface','Remet le mode par défaut (dynamic auto).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','auto'));changed(c)}}),
   K('nonegotiate','Device will not engage in negotiation protocol on this interface','Réactive la négociation DTP.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'nonego',false));changed(c)}}),
   K('trunk','Set trunking characteristics of the interface','Trunk.',{ch:[K('allowed','Set allowed VLAN characteristics when interface is in trunking mode','Autorise de nouveau tous les VLAN.',{ch:[K('vlan','Set allowed VLANs when interface is in trunking mode','Tous les VLAN.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'al','all'));changed(c)}})]}),
    K('native','Set trunking native characteristics when interface is in trunking mode','VLAN natif.',{ch:[K('vlan','Set native VLAN when interface is in trunking mode','Remet le VLAN natif à 1.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'nv',1));changed(c)}})]})]})]})]}),
 K('shutdown','Shutdown the selected interface','Éteint le port (administratively down).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'shut',true));changed(c)}}),
 K('spanning-tree','Spanning Tree Subsystem','Réglages STP du port (STP complet : étape 5).',{ch:[K('portfast','Portfast','Le port passe tout de suite en transmission (pour un PC, jamais vers un switch).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'pf',true));c.out('%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION\n');(c.d.cli.ifs||[]).forEach(p=>c.out(`%Portfast has been configured on ${S.portLong(p)} but will only\n have effect when the interface is in a non-trunking mode.`))}})]}),
 K('switchport','Set switching mode characteristics','Réglages de commutation du port (VLAN, access, trunk).',{ch:[
  K('access','Set access mode characteristics of the interface','Réglages du mode access.',{ch:[K('vlan','Set VLAN when interface is in access mode','Choisit le VLAN du port access.',{ch:[A('num','VLAN ID of the VLAN when this port is in access mode','Numéro du VLAN (1 à 4094).',{r:[1,4094],run:(c,a)=>{const v=a[3];if(v>=1002&&v<=1005){c.out(`% Default VLAN ${v} may not be used as access VLAN`);return}if(ensureVlan(c,v))c.out(`% Access VLAN does not exist. Creating vlan ${v}`);eachIf(c,p=>SW.setIf(c.d,p,'av',v));changed(c)}})]})]}),
  K('mode','Set trunking mode of the interface','Choisit le mode du port.',{ch:[K('access','Set trunking mode to ACCESS unconditionally','Port pour un seul VLAN (on y branche un PC).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','access'));changed(c)}}),
   K('dynamic','Set trunking mode to dynamically negotiate access or trunk mode','Négocie (DTP) avec le switch d’en face.',{ch:[K('auto','Set trunking mode dynamic negotiation parameter to AUTO','Devient trunk seulement si l’autre côté le demande (réglage d’usine).',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','auto'));changed(c)}}),
    K('desirable','Set trunking mode dynamic negotiation parameter to DESIRABLE','Demande à devenir trunk.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','desirable'));changed(c)}})]}),
   K('trunk','Set trunking mode to TRUNK unconditionally','Port trunk : transporte plusieurs VLAN (étiquettes 802.1Q). Pour relier deux switchs.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'mode','trunk'));changed(c)}})]}),
  K('nonegotiate','Device will not engage in negotiation protocol on this interface','Coupe la négociation DTP sur ce port.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'nonego',true));changed(c)}}),
  K('trunk','Set trunking characteristics of the interface','Réglages du trunk.',{ch:[
   K('allowed','Set allowed VLAN characteristics when interface is in trunking mode','VLAN autorisés sur le trunk.',{ch:[K('vlan','Set allowed VLANs when interface is in trunking mode','Liste des VLAN autorisés.',{ch:[
    K('add','add VLANs to the current list','Ajoute des VLAN à la liste.',{ch:[A('vlist','VLAN IDs of the allowed VLANs when this port is in trunking mode','Ex. 30 ou 30,40.',{run:(c,a)=>allowed(c,'add',a[a.length-1])})]}),
    K('all','all VLANs','Tous les VLAN (réglage d’usine).',{run:c=>allowed(c,'all')}),
    K('except','all VLANs except the following','Tous sauf ceux-là.',{ch:[A('vlist','VLAN IDs of disallowed VLANS when this port is in trunking mode','VLAN refusés.',{run:(c,a)=>allowed(c,'except',a[a.length-1])})]}),
    K('none','no VLANs','Aucun VLAN.',{run:c=>allowed(c,'none')}),
    K('remove','remove VLANs from the current list','Retire des VLAN de la liste.',{ch:[A('vlist','VLAN IDs of disallowed VLANS when this port is in trunking mode','VLAN à retirer.',{run:(c,a)=>allowed(c,'remove',a[a.length-1])})]}),
    A('vlist','VLAN IDs of the allowed VLANs when this port is in trunking mode','Remplace la liste (ex. 10,20 ou 10-30).',{run:(c,a)=>allowed(c,'set',a[a.length-1])})]})]}),
   K('native','Set trunking native characteristics when interface is in trunking mode','VLAN natif (trames sans étiquette).',{ch:[K('vlan','Set native VLAN when interface is in trunking mode','Choisit le VLAN natif : il doit être le même des deux côtés du trunk.',{ch:[A('num','VLAN ID of the native VLAN when this port is in trunking mode','Numéro du VLAN natif.',{r:[1,4094],run:(c,a)=>{eachIf(c,p=>SW.setIf(c.d,p,'nv',a[a.length-1]));changed(c)}})]})]})]})]}),
 ...(target==='range'?[]:[])];
function allowed(c,op,v){eachIf(c,p=>{const cur=VL.parse(SW.ifc(c.d,p).al);const s=VL.parse(v)||new Set();let n;
  if(op==='all')n=null;else if(op==='none')n=new Set();else if(op==='set')n=s;else if(op==='except'){n=new Set();for(let i=1;i<=4094;i++)if(!s.has(i))n.add(i)}
  else{n=cur==null?new Set(Array.from({length:4094},(_,i)=>i+1)):new Set(cur);s.forEach(x=>op==='add'?n.add(x):n.delete(x))}
  SW.setIf(c.d,p,'al',n==null||n.size===4094?'all':VL.fmt(n))});changed(c)}
const SVICMD=[K('description','Interface specific description','Description de l’interface VLAN.',{ch:[A('line','Up to 240 characters describing this interface','Le texte.',{run:(c,a)=>{svi(c).desc=a[1].slice(0,240)}})]}),
 K('exit','Exit from interface configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config',{vl:null})}),...EXITEND.slice(1),
 K('ip','Interface Internet Protocol config commands','Réglages IP de l’interface.',{ch:[K('address','Set the IP address of an interface','Donne une adresse IP (de gestion) au switch dans ce VLAN.',{ch:[A('ip','IP address','Adresse IP.',{ch:[A('ip','IP subnet mask','Masque en notation complète (255.255.255.0).',{run:(c,a)=>sviAddr(c,a[2],a[3])})]})]})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('description','Interface specific description','Retire la description.',{run:c=>{svi(c).desc=''}}),
  K('ip','Interface Internet Protocol config commands','IP.',{ch:[K('address','Set the IP address of an interface','Retire l’adresse IP.',{run:c=>{const s=svi(c);s.ip='';s.mask='';changed(c)}})]}),
  K('shutdown','Shutdown the selected interface','Allume l’interface VLAN.',{run:c=>{const s=svi(c);if(s.shut){s.shut=false;c.out(`%LINK-5-CHANGED: Interface Vlan${c.d.cli.vl}, changed state to up`)}changed(c)}})]}),
 K('shutdown','Shutdown the selected interface','Éteint l’interface VLAN.',{run:c=>{const s=svi(c);if(!s.shut){s.shut=true;c.out(`%LINK-5-CHANGED: Interface Vlan${c.d.cli.vl}, changed state to administratively down`)}changed(c)}})];
const svi=c=>run(c).svi[c.d.cli.vl];
function sviAddr(c,a,m){const p=ip.maskP(m);const A_=ip.n(a);if(p==null||p===0||(p<31&&(A_===ip.net(A_,p)||A_===ip.bcast(A_,p)))){c.out(`Bad mask ${p==null?'0x'+(ip.n(m)>>>0).toString(16).toUpperCase():'/'+p} for address ${a}`);return}const s=svi(c);s.ip=a;s.mask=m;changed(c)}
const VLANCMD=[K('exit','Apply changes, bump revision number, and exit mode','Retour en configuration globale.',{run:c=>enter(c,'config',{vl:null})}),...EXITEND.slice(1),
 K('name','Ascii name of the VLAN','Donne un nom au VLAN (ex. COMPTA).',{ch:[A('word','The ascii name for the VLAN','Le nom (32 caractères max, sans espace).',{run:(c,a)=>{(c.d.cli.vls||[]).forEach(v=>c.d.cfg.vlans[v].n=String(a[1]).slice(0,32));c.changed&&c.changed()}})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('name','Ascii name of the VLAN','Remet le nom par défaut (VLAN00xx).',{run:c=>{(c.d.cli.vls||[]).forEach(v=>c.d.cfg.vlans[v].n=vname(v))}})]})];
const lineCfg=c=>run(c)[c.d.cli.ln];
const LINECMD=[...EXITEND.slice(0,1).map(n=>Object.assign({},n,{en:'Exit from line configuration mode',run:c=>enter(c,'config',{ln:null})})),...EXITEND.slice(1),
 K('exec-timeout','Set the EXEC timeout','Déconnecte la session après N minutes sans activité.',{ch:[A('num','Timeout in minutes','Minutes.',{r:[0,35791],run:()=>{},ch:[A('num','Timeout in seconds','Secondes.',{r:[0,2147483],run:()=>{}})]})]}),
 K('logging','Modify message logging facilities','Messages console.',{ch:[K('synchronous','Synchronized message output','Les messages du switch ne coupent plus ce que tu tapes.',{run:c=>{lineCfg(c).ls=true}})]}),
 K('login','Enable password checking','Demande le mot de passe de la ligne à la connexion.',{run:c=>{const L=lineCfg(c);L.login=true;if(!L.pw&&c.d.cli.ln==='vty')c.out('% Login disabled on line 1, until \'password\' is set')}}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('login','Enable password checking','Plus de mot de passe demandé.',{run:c=>{lineCfg(c).login=false}}),K('password','Set a password','Retire le mot de passe.',{run:c=>{lineCfg(c).pw=''}}),
  K('logging','Modify message logging facilities','Messages.',{ch:[K('synchronous','Synchronized message output','Retire logging synchronous.',{run:c=>{lineCfg(c).ls=false}})]})]}),
 K('password','Set a password','Mot de passe de la ligne (console ou accès à distance).',{ch:[A('line','The UNENCRYPTED (cleartext) line password','Le mot de passe.',{run:(c,a)=>{lineCfg(c).pw=a[1]}})]})];

const IFGO=()=>[...IFSEL((c,a)=>{enter(c,'if',{ifs:[a[a.length-1]],vl:null})}),
 K('Vlan','Catalyst Vlans','Interface VLAN (SVI) : adresse IP de gestion du switch.',{ch:[A('num','Vlan interface number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>{const v=String(a[a.length-1]);const R=run(c);if(!R.svi[v]){R.svi[v]={ip:'',mask:'',shut:false,desc:''};c.d.sviSt[v]=false;c.out(`%LINK-5-CHANGED: Interface Vlan${v}, changed state to up`)}enter(c,'svi',{vl:v,ifs:null});changed(c)}})]}),
 K('range','interface range command','Plusieurs ports d’un coup, ex. interface range fa0/1 - 10.',{ch:[A('range','FastEthernet / GigabitEthernet  ex. fa0/1 - 5, fa0/10','Plage de ports : fa0/1 - 5 (ou fa0/1-5, plusieurs plages séparées par des virgules).',{run:(c,a)=>enter(c,'range',{ifs:a[a.length-1],vl:null})})]})];
const IFKW=()=>K('interface','Select an interface to configure','Choisit le port (ou l’interface VLAN) à configurer.',{ch:IFGO()});
const C=[
 K('banner','Define a login banner','Message affiché à la connexion.',{ch:[K('motd','Set Message of the Day banner','Message du jour. Ex. banner motd #Accès réservé#',{ch:[A('line','c  banner-text c, where \'c\' is a delimiting character','Le texte entre deux caractères identiques (# ici).',{run:(c,a)=>{const s=a[2],ch=s[0],e=s.indexOf(ch,1);run(c).motd=e>0?s.slice(1,e):s.slice(1)}})]})]}),
 K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration (ex. do show vlan brief).',{ch:[A('line','Exec Command','La commande.',{run:(c,a)=>doCmd(c,a[1])})]}),
 K('enable','Modify enable password parameters','Mot de passe du mode privilégié.',{ch:[K('password','Assign the privileged level password','Mot de passe en clair (moins sûr que secret).',{ch:[A('line','The UNENCRYPTED (cleartext) \'enable\' password','Le mot de passe.',{run:(c,a)=>{run(c).enpw=a[2];if(a[2]===run(c).secret)c.out('The enable password you have chosen is the same as your enable secret.\nThis is not recommended.  Re-enter the enable password.')}})]}),
  K('secret','Assign the privileged level secret','Mot de passe chiffré (recommandé) : demandé après enable.',{ch:[A('line','The UNENCRYPTED (cleartext) \'enable\' secret','Le mot de passe.',{run:(c,a)=>{run(c).secret=a[2]}})]})]}),
 K('end','Exit from configure mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv');c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('exit','Exit from configure mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv');c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('hostname','Set system\'s network name','Donne un nom au switch (il apparaît dans l’invite).',{ch:[A('word','This system\'s network name','Le nom (commence par une lettre, sans espace).',{run:(c,a)=>{const h=a[1];if(!/^[A-Za-z][A-Za-z0-9-]{0,62}$/.test(h)){c.out('% Hostname contains one or more illegal characters.');return}run(c).host=h;c.d.name=h;c.changed&&c.changed()}})]}),
 IFKW(),
 K('ip','Global IP configuration subcommands','Réglages IP du switch.',{ch:[K('default-gateway','Specify default gateway (if not routing IP)','Passerelle du switch : pour qu’on puisse le joindre depuis un autre réseau.',{ch:[A('ip','IP address of default gateway','Adresse du routeur.',{run:(c,a)=>{run(c).dgw=a[2]}})]}),
  K('domain-lookup','Enable IP Domain Name System hostname translation','Réactive la recherche DNS des mots inconnus.',{run:c=>{run(c).dl=true}})]}),
 K('line','Configure a terminal line','Accès console (con 0) ou à distance (vty 0 15).',{ch:[K('console','Primary terminal line','Port console.',{ch:[A('num','First Line number','0',{r:[0,0],run:c=>enter(c,'line',{ln:'con'})})]}),
  K('vty','Virtual terminal','Accès à distance (Telnet/SSH).',{ch:[A('num','First Line number','Première ligne (0).',{r:[0,15],run:c=>enter(c,'line',{ln:'vty'}),ch:[A('num','Last Line number','Dernière ligne (15).',{r:[0,15],run:c=>enter(c,'line',{ln:'vty'})})]})]})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[
  K('banner','Define a login banner','Bannière.',{ch:[K('motd','Set Message of the Day banner','Retire le message du jour.',{run:c=>{run(c).motd=''}})]}),
  K('enable','Modify enable password parameters','Mot de passe enable.',{ch:[K('password','Assign the privileged level password','Retire le mot de passe enable.',{run:c=>{run(c).enpw=''}}),K('secret','Assign the privileged level secret','Retire le secret.',{run:c=>{run(c).secret=''}})]}),
  K('hostname','Set system\'s network name','Remet le nom Switch.',{run:c=>{run(c).host='Switch';c.d.name='Switch';c.changed&&c.changed()}}),
  K('ip','Global IP configuration subcommands','IP.',{ch:[K('default-gateway','Specify default gateway (if not routing IP)','Retire la passerelle.',{run:c=>{run(c).dgw=''}}),
   K('domain-lookup','Enable IP Domain Name System hostname translation','Coupe la recherche DNS : une faute de frappe ne bloque plus la console quelques secondes.',{run:c=>{run(c).dl=false}})]}),
  K('service','Modify use of network based services','Services.',{ch:[K('password-encryption','Encrypt system passwords','Les mots de passe ne sont plus chiffrés dans la configuration.',{run:c=>{run(c).spe=false}})]}),
  K('vlan','Vlan commands','Supprime un VLAN (ses ports deviennent inactifs !).',{ch:[A('vlist','ISL VLAN IDs 1-1005','Numéro(s) du VLAN.',{run:(c,a)=>{for(const v of VL.parse(a[2])){if(v===1||(v>=1002&&v<=1005)){c.out(`%Default VLAN ${v} may not be deleted.`);continue}delete c.d.cfg.vlans[v]}changed(c)}})]})]}),
 K('service','Modify use of network based services','Services du switch.',{ch:[K('password-encryption','Encrypt system passwords','Chiffre (faiblement, type 7) les mots de passe affichés dans la configuration.',{run:c=>{run(c).spe=true}})]}),
 K('vlan','Vlan commands','Crée un VLAN (ou le modifie) et entre dans son mode.',{ch:[A('vlist','ISL VLAN IDs 1-1005','Numéro du VLAN (ex. 10) ; plusieurs : 10,20.',{run:(c,a)=>{const L=[...VL.parse(a[1])];for(const v of L)if(!(v>=1002&&v<=1005))ensureVlan(c,v);enter(c,'vlan',{vls:L.filter(v=>c.d.cfg.vlans[v]),ifs:null});c.changed&&c.changed()}})]})];

/* ---------- routeur et switch multicouche : routage ---------- */
const LG=n=>S.portLong(n);
const hms=ms=>{const s=Math.floor(ms/1000);return[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
function ROUTEKW(fr){const go=f=>c=>out(c,routingOn(c.d)?sRouteFull(c,f):sRoute(c));
 return K('route','IP routing table',fr,{run:go(null),ch:[K('connected','Connected','Seulement les réseaux branchés directement (C) et les adresses du routeur (L).',{run:go('C')}),
  K('rip','Routing Information Protocol (RIP)','Seulement les routes apprises par RIP (R).',{run:go('R')}),K('static','Static routes','Seulement les routes statiques (S).',{run:go('S')}),K('ospf','Open Shortest Path First (OSPF)','Seulement les routes apprises par OSPF (O).',{run:go('O')}),K('eigrp','Enhanced Interior Gateway Routing Protocol (EIGRP)','Seulement les routes apprises par EIGRP (D, D EX).',{run:go('D')})]})}
function sRouteFull(c,f){const T=RT.table(c.net,c.d),df=T.find(r=>r.p===0);
 const L=['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP','       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area','       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2','       E1 - OSPF external type 1, E2 - OSPF external type 2, E - EGP','       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area','       * - candidate default, U - per-user static route, o - ODR','       P - periodic downloaded static route','',
  df?`Gateway of last resort is ${df.nh!=null?ip.s(df.nh):'0.0.0.0'} to network 0.0.0.0`:'Gateway of last resort is not set',''];
 const rows=T.filter(r=>!f||r.c===f);
 const line=(r,w)=>{const code=(r.c+(r.p===0?'*':'')+(r.sub==='E2'?'E2':r.sub==='IA'?' IA':r.sub==='EX'?(r.p===0?'EX':' EX'):'')).padEnd(w),dst=`${ip.s(r.n)}/${r.p}`;
  if(r.c==='C'||r.c==='L')return`${code}${dst} is directly connected, ${LG(r.i.n)}`;
  if(r.c==='S')return r.nh==null?`${code}${dst} is directly connected, ${LG(r.ifn)}`:`${code}${dst} [${r.ad}/0] via ${ip.s(r.nh)}${r.ifn?', '+LG(r.ifn):''}`;
  return`${code}${dst} [${r.ad}/${r.m}] via ${ip.s(r.nh)}, ${hms(c.net.t-r.t)}, ${LG(r.i.n)}`};
 const G={};for(const r of rows.filter(r=>r.p>0)){const mj=RT.major(r.n);(G[mj.n]=G[mj.n]||{mj,L:[]}).L.push(r)}
 for(const g of Object.values(G).sort((a,b)=>a.mj.n-b.mj.n)){g.L.sort((a,b)=>a.n-b.n||a.p-b.p);
  if(g.L.length===1&&g.L[0].p===g.mj.p){L.push(line(g.L[0],6));continue}
  const M=new Set(g.L.map(r=>r.p));L.push(M.size===1?`      ${ip.s(g.mj.n)}/${[...M][0]} is subnetted, ${g.L.length} subnets`:`      ${ip.s(g.mj.n)}/${g.mj.p} is variably subnetted, ${g.L.length} subnets, ${M.size} masks`);
  g.L.forEach(r=>L.push(line(r,9)))}
 rows.filter(r=>r.p===0).forEach(r=>L.push(line(r,6)));return L.join('\n')}
function sProt(c){return[...H.proto.map(f=>f(c)),sOspfProt(c),sRipProt(c)].filter(Boolean).join('\n\n')}
function sRipProt(c){const R=run(c).rip;if(!R||!routingOn(c.d))return'';const net=c.net,d=c.d,v=R.v,I=S.RIP.ifs(net,d),db=d.rip?Object.values(d.rip.db):[];
 const L=['Routing Protocol is "rip"','Outgoing update filter list for all interfaces is not set','Incoming update filter list for all interfaces is not set',
  `Sending updates every 30 seconds, next due in ${d.rip&&d.rip.tm?Math.max(0,Math.ceil((d.rip.tm.t-net.t)/1000)):30} seconds`,'Invalid after 180 seconds, hold down 180, flushed after 240','Redistributing: rip',
  `Default version control: send version ${v===2?2:1}, receive ${v===2?'2':v===1?'1':'any version'}`,'  Interface             Send  Recv  Triggered RIP  Key-chain'];
 I.filter(i=>!(R.pas||[]).includes(i.n)).forEach(i=>L.push(`  ${pad(LG(i.n),22)}${pad(v===2?2:1,6)}${v===2?'2':v===1?'1':'2 1'}`));
 L.push(R.auto===false?'Automatic network summarization is not in effect':'Automatic network summarization is in effect','Maximum path: 4','Routing for Networks:',...R.nets.slice().sort((a,b)=>a-b).map(n=>'\t'+ip.s(n)));
 if((R.pas||[]).length)L.push('Passive Interface(s):',...R.pas.map(p=>'\t'+LG(p)));
 const src={};db.forEach(e=>{if(!src[e.nh]||src[e.nh]<e.t)src[e.nh]=e.t});
 L.push('Routing Information Sources:','\tGateway         Distance      Last Update',...Object.entries(src).map(([g,t])=>`\t${pad(ip.s(+g),16)}${String(120).padStart(8)}      ${hms(net.t-t)}`),'Distance: (default is 120)');return L.join('\n')}
function rtCfg(R){const L=[];H.rt.forEach(f=>L.push(...f(R)));if(R.ospf){const o=R.ospf;L.push('router ospf '+o.pid);if(o.rid)L.push(' router-id '+o.rid);L.push(' log-adjacency-changes');(o.pas||[]).forEach(p=>L.push(' passive-interface '+LG(p)));o.nets.forEach(x=>L.push(` network ${ip.s(x.n)} ${ip.s(x.w)} area ${x.area}`));if(o.dio)L.push(' default-information originate'+(o.dio==='always'?' always':''));L.push('!')}if(R.rip){L.push('router rip');if(R.rip.v)L.push(' version '+R.rip.v);(R.rip.pas||[]).forEach(p=>L.push(' passive-interface '+LG(p)));
  R.rip.nets.slice().sort((a,b)=>a-b).forEach(n=>L.push(' network '+ip.s(n)));if(R.rip.dio)L.push(' default-information originate');if(R.rip.auto===false)L.push(' no auto-summary');L.push('!')}
 L.push('ip classless',...(S.NAT?S.NAT.cfg(R):[]));(R.routes||[]).forEach(r=>L.push(`ip route ${ip.s(r.n)} ${ip.s(ip.pMask(r.p))}${r.ifn?' '+LG(r.ifn):''}${r.nh!=null?' '+ip.s(r.nh):''}${r.ad&&r.ad!==1?' '+r.ad:''}`));L.push('!');if(S.ACL)L.push(...S.ACL.cfg(R));return L}
function buildCfgR(d,R){const L=['!','version 15.1','no service timestamps log datetime msec','no service timestamps debug datetime msec',(R.spe?'':'no ')+'service password-encryption','!','hostname '+R.host,'!'];
 if(R.secret)L.push('enable secret 5 '+md5ish(R.secret));if(R.enpw)L.push('enable password '+(R.spe?'7 '+t7(R.enpw):R.enpw));if(R.secret||R.enpw)L.push('!');
 L.push(...dhcpCfg(R));H.glob.forEach(f=>L.push(...f(R)));if(!R.dl)L.push('no ip domain-lookup','!');if(R.noRt)L.push('no ip routing','!');
 for(const n of RTR.names(d)){const c=RTR.ifc(d,n),sub=n.includes('.');L.push('interface '+LG(n));if(c.desc)L.push(' description '+c.desc);
  if(sub&&c.enc)L.push(` encapsulation dot1Q ${c.enc.v}${c.enc.nat?' native':''}`);L.push(c.ip?` ip address ${c.ip} ${c.mask}`:' no ip address');
  if(c.acin)L.push(' ip access-group '+c.acin+' in');if(c.acout)L.push(' ip access-group '+c.acout+' out');
  (c.helper||[]).forEach(h=>L.push(' ip helper-address '+h));if(c.nat)L.push(' ip nat '+(c.nat==='in'?'inside':'outside'));if(c.cost)L.push(' ip ospf cost '+c.cost);if(c.pri!=null)L.push(' ip ospf priority '+c.pri);
  if(c.sb)Object.keys(c.sb).sort((a,b)=>a-b).forEach(g=>{const x=c.sb[g];L.push(' standby '+g+' ip'+(x.ip?' '+x.ip:''));if(x.pri!=null&&x.pri!==100)L.push(` standby ${g} priority ${x.pri}`);if(x.pre)L.push(` standby ${g} preempt`)});
  if(c.bw)L.push(' bandwidth '+c.bw);if(!sub&&n.startsWith('Gi'))L.push(' duplex auto',' speed auto');if(c.clock)L.push(' clock rate '+c.clock);if(c.shut)L.push(' shutdown');L.push('!')}
 L.push(...rtCfg(R),'ip flow-export version 9','!');
 if(R.motd)L.push('banner motd ^C'+R.motd+'^C','!');
 const ln=o=>{const x=[];H.line0.forEach(f=>x.push(...f(o,R)));if(o.pw)x.push(' password '+(R.spe?'7 '+t7(o.pw):o.pw));if(o.ls)x.push(' logging synchronous');if(o.login)x.push(o.login==='local'?' login local':' login');H.line.forEach(f=>x.push(...f(o,R)));return x};
 L.push('line con 0',...ln(R.con),'!','line aux 0','!','line vty 0 4',...ln(R.vty),'!','!','end');return L.join('\n')}
function stR(c,n){const d=c.d,x=RTR.ifc(d,n),ph=n.split('.')[0];if(x.shut||RTR.ifc(d,ph).shut)return['administratively down','down'];if(n.startsWith('Lo'))return['up','up'];
 const l1=c.net.portUp(d.id,ph);return[l1?'up':'down',RTR.up(c.net,d,n)?'up':'down']}
function sIpBriefR(c){const L=['Interface              IP-Address      OK? Method Status                Protocol '];
 for(const n of RTR.names(c.d)){const x=RTR.ifc(c.d,n),[s,p]=stR(c,n);L.push(pad(LG(n),23)+pad(x.ip||'unassigned',16)+'YES '+pad(x.ip?'manual':'unset',7)+pad(s,22)+p)}return L.join('\n')}
function sIfR(c,n){if(n.startsWith('Lo')){const x=RTR.ifc(c.d,n),[s,p]=stR(c,n);return[`${LG(n)} is ${s}, line protocol is ${p}`,'  Hardware is Loopback',...(x.desc?['  Description: '+x.desc]:[]),...(x.ip?[`  Internet address is ${x.ip}/${ip.maskP(x.mask)}`]:[]),'  MTU 1514 bytes, BW 8000000 Kbit/sec, DLY 5000 usec,','  Encapsulation LOOPBACK, loopback not set'].join('\n')}const d=c.d,x=RTR.ifc(d,n),ph=n.split('.')[0],[s,p]=stR(c,n),P=d.ports[ph],se=ph.startsWith('Se'),sub=n.includes('.');
 const L=[`${LG(n)} is ${s}, line protocol is ${p}`,se?'  Hardware is HD64570':`  Hardware is ${sub?'PQUICC_FEC':'CN Gigabit Ethernet'}, address is ${P.mac} (bia ${P.mac})`];
 if(x.desc)L.push('  Description: '+x.desc);if(x.ip)L.push(`  Internet address is ${x.ip}/${ip.maskP(x.mask)}`);
 L.push(se?`  MTU 1500 bytes, BW ${x.bw||1544} Kbit/sec, DLY 20000 usec,`:`  MTU 1500 bytes, BW ${x.bw||1000000} Kbit/sec, DLY 10 usec,`,'     reliability 255/255, txload 1/255, rxload 1/255');
 if(sub)L.push(`  Encapsulation 802.1Q Virtual LAN, Vlan ID  ${x.enc?x.enc.v:1}`,'  ARP type: ARPA, ARP Timeout 04:00:00');
 else{L.push(se?'  Encapsulation HDLC, loopback not set, keepalive set (10 sec)':'  Encapsulation ARPA, loopback not set');if(!se)L.push('  Keepalive set (10 sec)',s==='up'?'  Full-duplex, 1Gb/s, media type is RJ45':'  Auto Duplex, Auto Speed, media type is RJ45');
  L.push('  ARP type: ARPA, ARP Timeout 04:00:00','  Last input 00:00:08, output 00:00:05, output hang never','  Queueing strategy: fifo',`     ${P.rx} packets input, ${P.rx*64} bytes, 0 no buffer`,'     0 input errors, 0 CRC, 0 frame, 0 overrun, 0 ignored, 0 abort',`     ${P.tx} packets output, ${P.tx*64} bytes, 0 underruns`,'     0 output errors, 0 collisions, 1 interface resets')}
 return L.join('\n')}
function sCtrl(c,n){const d=c.d,l=c.net.linkOf(d.id,n),x=RTR.ifc(d,n);const L=[`Interface ${LG(n)}`,'Hardware is PowerQUICC MPC860'];
 if(!l)L.push('No serial cable attached');else if(RTR.isDCE(c.net,d,n))L.push(x.clock?`DCE V.35, clock rate ${x.clock}`:'DCE V.35, no clock');else{const o=c.net.peer(d.id,n),D=c.net.devs[o.d];L.push(D.role.ifc(D,o.p).clock?'DTE V.35 TX and RX clocks detected.':'DTE V.35 clocks stopped.')}
 return L.join('\n')}
function SHOWR(priv){const ch=[
 K('arp','ARP table','Table ARP du routeur : adresses IP ↔ MAC de ses voisins sur chaque réseau.',{run:c=>out(c,sArp(c))}),
 K('controllers','Interface controllers status','État matériel d’un port série : côté DCE (qui donne l’horloge) ou DTE, et la valeur de clock rate.',{ch:[K('Serial','Serial','Port série.',{ch:[A('slot','Serial interface number','Numéro, ex. 0/0/0.',{pre:'Se',run:(c,a)=>out(c,sCtrl(c,a[a.length-1]))})]})]}),
 K('history','Display the session command history','Les dernières commandes tapées.',{run:c=>out(c,(c.d.cli.h||[]).slice(-10).map(x=>'  '+x).join('\n'))}),
 K('interfaces','Interface status and configuration','État détaillé des interfaces (ou d’une seule).',{run:c=>out(c,RTR.names(c.d).map(n=>sIfR(c,n)).join('\n')),ch:RIFSEL((c,a)=>{const n=a[a.length-1];if(!RTR.names(c.d).includes(n)){c.out('% Invalid input detected');return}out(c,sIfR(c,n))},true)}),
 K('ip','IP information','Informations IP.',{ch:[K('arp','IP ARP table','Table ARP.',{run:c=>out(c,sArp(c))}),
  K('interface','IP interface status and configuration','État IP des interfaces.',{ch:[K('brief','Brief summary of IP status and configuration','Tableau résumé : chaque interface, son adresse, son état (up/down). La 1re commande à taper pour vérifier un routeur.',{run:c=>out(c,sIpBriefR(c))})]}),
  K('protocols','IP routing protocol process parameters and statistics','Les protocoles de routage actifs (RIP : version, réseaux annoncés, voisins).',{run:c=>out(c,sProt(c))}),
  ROUTEKW('Table de routage : tous les réseaux que le routeur sait joindre, et par où (C connecté, S statique, R RIP).')]}),
 K('version','System hardware and software status','Modèle, version, interfaces du routeur.',{run:c=>out(c,sVersion(c))}),K('inventory','Show the physical inventory','Matériel : châssis et cartes branchées dans chaque emplacement (HWIC-2T…).',{run:c=>out(c,sInventory(c))}),K('cdp','CDP information','Voisins Cisco directement reliés (CDP) : nom, port local, port d’en face.',{ch:[K('neighbors','CDP neighbor entries','Tableau des voisins : Device ID, Local Intrfce, Port ID.',{run:c=>out(c,sCdp(c))})]})];
 if(priv)ch.push(K('running-config','Current operating configuration','Configuration en cours (en mémoire vive) : perdue au redémarrage si elle n’est pas sauvegardée.',{run:c=>out(c,showRun(c.d))}),
  K('startup-config','Contents of startup configuration','Configuration de démarrage (sauvegardée), chargée au redémarrage.',{run:c=>{const s=c.d.cfg.start;out(c,s?`Using ${buildCfg(c.d,s).length} bytes\n${buildCfg(c.d,s)}`:'startup-config is not present')}}));
 ch.sort((a,b)=>a.k.localeCompare(b.k));return K('show','Show running system information','Affiche des informations (état, tables, configuration). Ne modifie rien.',{ch})}

/* sélection d'une interface de routeur */
function RIFSEL(run_,sub,extra,lo){return[K('GigabitEthernet','GigabitEthernet IEEE 802.3z','Port GigabitEthernet du routeur : Gi0/0, Gi0/1 ou Gi0/2.',{ch:[A('slot','GigabitEthernet interface number','Numéro, ex. 0/0'+(sub?' (sous-interface : 0/0.10)':'')+'.',{pre:'Gi',sub,run:run_,ch:extra})]}),
 K('Serial','Serial','Port série (liaison WAN entre deux routeurs) : Se0/0/0, Se0/0/1 (carte HWIC-2T de l’emplacement 0), Se0/1/0… selon les cartes.',{ch:[A('slot','Serial interface number','Numéro, ex. 0/0/0.',{pre:'Se',sub,run:run_,ch:extra})]}),
 ...(lo?[K('Loopback','Loopback interface','Interface virtuelle, toujours active (sauf shutdown) : sert d’identifiant stable au routeur (router-id OSPF) ou à simuler un réseau.',{ch:[A('num','Loopback interface number','Numéro (ex. 0).',{r:[0,2147483647],run:(c,a)=>run_(c,a.slice(0,-1).concat('Lo'+a[a.length-1]))})]})]:[])]}
const ri=c=>RTR.ifc(c.d,c.d.cli.rif),rset=(c,k,v)=>RTR.setIf(c.d,c.d.cli.rif,k,v);
function IFKW_R(){return K('interface','Select an interface to configure','Choisit l’interface à configurer (g0/0, s0/0/0, ou g0/0.10 pour une sous-interface).',{ch:RIFSEL((c,a)=>{const n=a[a.length-1];
  if(n.startsWith('Lo')){if(!run(c).ifs[n]){run(c).ifs[n]={};c.d.ifSt[n]=false}enter(c,'rif',{rif:n,ifs:null});changed(c);return}
  if(n.includes('.')){if(!run(c).ifs[n]){if(n.startsWith('Se')){c.out('% Invalid input detected at \'^\' marker.');c.err='Une sous-interface .N se crée sur un port Ethernet (g0/0.10), pas sur un port série.';return}RTR.setIf(c.d,n,'sub',1);c.d.ifSt[n]=false}enter(c,'subif',{rif:n,ifs:null});changed(c)}
  else enter(c,'rif',{rif:n,ifs:null})},true,null,true)})}
const NOIF_R=K('interface','Select an interface to configure','Supprime une sous-interface (ex. no interface g0/0.10).',{ch:RIFSEL((c,a)=>{const n=a[a.length-1];if(!n.includes('.')&&!n.startsWith('Lo')){c.out('% Invalid input detected at \'^\' marker.');c.err='On ne peut supprimer que des sous-interfaces (avec un point, ex. g0/0.10) ou des loopbacks.';return}delete run(c).ifs[n];delete c.d.ifSt[n];changed(c)},true,null,true)});
function rShut(c,v){const n=c.d.cli.rif,was=ri(c).shut;rset(c,'shut',v);
 if(!n.includes('.')&&was!==v){const o=c.net.peer(c.d.id,n);if(!o||!c.net.adminUp(o.d,o.p))c.out(`%LINK-5-CHANGED: Interface ${LG(n)}, changed state to ${v?'administratively down':'down'}`)}changed(c)}
function rAddr(c,a,m){const n=c.d.cli.rif,p=ip.maskP(m),A_=ip.n(a);
 if(n.includes('.')&&!ri(c).enc){c.out('% Configuring IP routing on a LAN subinterface is only allowed if that\nsubinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q,\nor ISL vLAN.');c.err='Sur une sous-interface, il faut d’abord dire quel VLAN elle traite : <code>encapsulation dot1Q 10<\/code>, puis l’adresse IP.';return}
 if(p==null||p===0||(p<31&&(A_===ip.net(A_,p)||A_===ip.bcast(A_,p)))){c.out(`Bad mask ${p==null?'0x'+(ip.n(m)>>>0).toString(16).toUpperCase():'/'+p} for address ${a}`);c.err=p==null?'Le masque n’est pas valide (les bits à 1 doivent être à gauche : 255.255.255.0…).':`${a} est l’adresse du réseau ou de diffusion pour ce masque : choisis une adresse d’hôte.`;return}
 for(const x of RTR.names(c.d)){if(x===n)continue;const o=RTR.ifc(c.d,x),oa=ip.n(o.ip),op=ip.maskP(o.mask);if(oa==null||op==null)continue;const q=Math.min(p,op);
  if(ip.net(oa,q)===ip.net(A_,q)){c.out(`% ${ip.s(ip.net(A_,p))} overlaps with ${LG(x)}`);c.err=`Ce réseau est déjà utilisé par l’interface ${LG(x)} : chaque interface d’un routeur doit être dans un réseau différent.`;return}}
 rset(c,'ip',a);rset(c,'mask',m);changed(c)}
function rEnc(c,v,nat){const n=c.d.cli.rif,ph=n.split('.')[0];const o=RTR.subs(c.d,ph).find(x=>x!==n&&RTR.ifc(c.d,x).enc&&RTR.ifc(c.d,x).enc.v===v);
 if(o){c.out(`%Configuration of multiple subinterfaces of the same main interface\n with the same VID (${v}) is not permitted.\n This VID is already configured on ${LG(o)}.`);c.err=`Le VLAN ${v} est déjà traité par ${LG(o)} : une seule sous-interface par VLAN.`;return}
 rset(c,'enc',nat?{v,nat:true}:{v});changed(c)}
const SUBDESC=K('description','Interface specific description','Ajoute une description (ex. « VLAN 10 COMPTA »).',{ch:[A('line','Up to 240 characters describing this interface','Le texte.',{run:(c,a)=>rset(c,'desc',a[1].slice(0,240))})]});
const RIPADDR=K('ip','Interface Internet Protocol config commands','Réglages IP de l’interface.',{ch:[K('address','Set the IP address of an interface','Donne une adresse IP à l’interface (elle sert de passerelle aux PC de ce réseau).',{ch:[A('ip','IP address','Adresse IP.',{ch:[A('ip','IP subnet mask','Masque en notation complète (255.255.255.0).',{run:(c,a)=>rAddr(c,a[2],a[3])})]})]})]});
const REXIT=[K('exit','Exit from interface configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config',{rif:null})}),...EXITEND.slice(1)];
const RNO=extra=>K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('description','Interface specific description','Retire la description.',{run:c=>rset(c,'desc','')}),
 K('ip','Interface Internet Protocol config commands','IP.',{ch:[K('address','Set the IP address of an interface','Retire l’adresse IP.',{run:c=>{rset(c,'ip','');rset(c,'mask','');changed(c)}})]}),
 K('shutdown','Shutdown the selected interface','Allume l’interface (indispensable sur un routeur : ses interfaces sont éteintes au départ).',{run:c=>rShut(c,false)}),...extra]});
const RIFCMD=[SUBDESC,RIPADDR,...REXIT,
 K('bandwidth','Set bandwidth informational parameter','Débit indiqué (en kbit/s) : ne change pas la vitesse réelle, sert aux protocoles de routage.',{ch:[A('num','Bandwidth in kilobits','kbit/s.',{r:[1,10000000],run:(c,a)=>rset(c,'bw',a[1])})]}),
 K('clock','Configure serial interface clock','Horloge de la liaison série.',{ch:[K('rate','Configure serial interface clock speed','Vitesse de l’horloge, seulement côté DCE (ex. clock rate 64000).',{ch:[A('num','Choose clockrate from list above','Valeur en bit/s : 64000, 128000…',{r:[300,8000000],run:(c,a)=>{const n=c.d.cli.rif,v=a[2];
  if(!n.startsWith('Se')){c.out(' '.repeat(promptOf(c.d).length)+'^');c.out("% Invalid input detected at '^' marker.");c.err='clock rate ne se règle que sur un port série (s0/0/0), côté DCE.';return}
  if(!RTR.CLOCKS.includes(v)){c.out(' '.repeat(promptOf(c.d).length+11)+'^');c.out("% Invalid input detected at '^' marker.");c.err='Valeur non proposée par IOS. Valeurs courantes : 64000, 128000, 2000000.';return}
  if(!RTR.isDCE(c.net,c.d,n)){c.out('This command applies only to DCE interfaces');c.err='Ce côté du câble série est DTE : l’horloge se règle sur l’autre routeur (côté DCE). <code>show controllers serial 0/0/0<\/code> dit de quel côté tu es.';return}
  rset(c,'clock',v);changed(c)}})]})]}),
 RNO([K('bandwidth','Set bandwidth informational parameter','Retire le débit indiqué.',{run:c=>rset(c,'bw',0)}),K('clock','Configure serial interface clock','Horloge.',{ch:[K('rate','Configure serial interface clock speed','Retire l’horloge (la liaison tombe).',{run:c=>{rset(c,'clock',0);changed(c)}})]})]),
 K('shutdown','Shutdown the selected interface','Éteint l’interface (administratively down).',{run:c=>rShut(c,true)})];
const SUBCMD=[SUBDESC,RIPADDR,...REXIT,
 K('encapsulation','Set encapsulation type for an interface','Choisit l’étiquetage des trames de la sous-interface.',{ch:[K('dot1Q','IEEE 802.1Q Virtual LAN','Norme 802.1Q : la sous-interface traite les trames étiquetées avec ce numéro de VLAN.',{ch:[A('num','IEEE 802.1Q VLAN ID','Numéro du VLAN (1 à 4094).',{r:[1,4094],run:(c,a)=>rEnc(c,a[2]),ch:[K('native','Make this as native vlan','VLAN natif : la sous-interface traite les trames SANS étiquette.',{run:(c,a)=>rEnc(c,a[2],true)})]})]})]}),
 RNO([K('encapsulation','Set encapsulation type for an interface','Retire l’encapsulation (et donc l’adresse IP ne sert plus).',{run:c=>{rset(c,'enc',null);rset(c,'ip','');rset(c,'mask','');changed(c)}})]),
 K('shutdown','Shutdown the selected interface','Éteint la sous-interface.',{run:c=>rShut(c,true)})];

/* routes statiques */
function addRoute(c,a,del){if(a.length&&/^no$/i.test(String(a[0])))a=a.slice(1);const n=ip.n(a[2]),m=a[3],p=ip.maskP(m);let nh,ifn,ad,last;
 for(const x of a.slice(4)){if(typeof x==='number'){if(last==='Vlan')ifn='Vlan'+x;else ad=x}else if(ip.n(x)!=null)nh=ip.n(x);else if(/^(Gi|Se|Fa)\d/.test(x))ifn=x;last=x}
 if(p==null||ip.net(n,p)!==n){c.out('%Inconsistent address and mask');c.err=p==null?'Le masque n’est pas valide.':`${a[2]} n’est pas une adresse de réseau pour le masque ${m} (les bits d’hôte doivent être à 0). Réseau correct : ${ip.s(ip.net(n,p))}.`;return}
 const R=run(c);R.routes=R.routes||[];
 if(del){const k=R.routes.length;R.routes=R.routes.filter(r=>!(r.n===n&&r.p===p&&(nh==null||r.nh===nh)&&(ifn==null||r.ifn===ifn)));if(R.routes.length===k){c.out('%No matching route to delete');c.err='Aucune route statique ne correspond : regarde la liste avec <code>do show running-config<\/code>.'}changed(c);return}
 if(nh!=null&&L3.ifs(c.net,c.d).some(i=>i.a===nh)){c.out("%Invalid next hop address (it's this router)");c.err='Le prochain saut est une adresse de CE routeur : il faut l’adresse du routeur VOISIN, dans le réseau qui vous relie.';return}
 if(nh==null&&ifn==null)return;
 const o=R.routes.find(r=>r.n===n&&r.p===p&&r.nh===nh&&r.ifn===ifn);if(o){if(ad)o.ad=ad;else delete o.ad}else R.routes.push(Object.assign({n,p},nh!=null?{nh}:{},ifn?{ifn}:{},ad?{ad}:{}));changed(c)}
function routeTree(k,del){const go=(c,a)=>addRoute(c,a,del);const AD=A('num','Distance metric for this route','Distance administrative (1 à 255) : une valeur plus grande fait une route « de secours ».',{r:[1,255],run:go});
 const NH=A('ip','Forwarding router\'s address','Adresse du routeur voisin (prochain saut), dans le réseau qui vous relie.',{run:go,ch:[AD]});
 const X=k==='r'?RIFSEL(go,true,[NH,AD]):[K('Vlan','Vlan interface','Interface VLAN de sortie.',{ch:[A('num','Vlan interface number','Numéro.',{r:[1,4094],run:go,ch:[NH,AD]})]})];
 return K('route','Establish static routes',del?'Retire une route statique.':'Ajoute une route statique : réseau, masque, puis prochain saut (ou interface de sortie). 0.0.0.0 0.0.0.0 = route par défaut.',{ch:[A('ip','Destination prefix','Réseau à joindre (ex. 192.168.2.0 ; 0.0.0.0 pour la route par défaut).',{ch:[A('ip','Destination prefix mask','Masque du réseau (0.0.0.0 pour la route par défaut).',del?{run:go,ch:[NH,...X]}:{ch:[NH,...X]})]})]})}
const IPROUTING=K('routing','Enable IP routing','Active le routage entre les interfaces (déjà actif sur un routeur ; à taper sur un switch multicouche).',{run:c=>{if(KIND(c.d)==='r')run(c).noRt=false;else run(c).iprt=true;changed(c)}});
const NOIPROUTING=K('routing','Enable IP routing','Désactive le routage : l’appareil ne fait plus passer les paquets d’un réseau à l’autre.',{run:c=>{if(KIND(c.d)==='r')run(c).noRt=true;else run(c).iprt=false;changed(c)}});
/* RIP */
const ripc=c=>run(c).rip;
const ROUTERKW=K('router','Enable a routing process','Active un protocole de routage dynamique (ici : router rip).',{ch:[K('rip','Routing Information Protocol (RIP)','RIP : les routeurs s’échangent leurs réseaux toutes les 30 s ; la meilleure route = le moins de sauts (15 au plus).',{run:c=>{const R=run(c);if(!R.rip)R.rip={v:0,nets:[],pas:[],auto:true,dio:false};enter(c,'router',{ifs:null});changed(c)}})]});
const NOROUTER=K('router','Enable a routing process','Supprime un protocole de routage.',{ch:[K('rip','Routing Information Protocol (RIP)','Supprime toute la configuration RIP.',{run:c=>{run(c).rip=null;changed(c)}})]});
function mkROUTER(k){const PIF=go=>k==='r'?RIFSEL(go,true):[K('Vlan','Vlan interface','Interface VLAN.',{ch:[A('num','Vlan interface number','Numéro.',{r:[1,4094],run:(c,a)=>go(c,['','','Vlan'+a[a.length-1]])})]})];
 const pas=(on)=>(c,a)=>{const n=a[a.length-1],R=ripc(c);R.pas=(R.pas||[]).filter(x=>x!==n);if(on)R.pas.push(n);changed(c)};
 return[K('auto-summary','Enable automatic network number summarization','Résumé automatique par classe (réglage d’usine) : à couper avec no auto-summary quand un réseau est découpé en sous-réseaux.',{run:c=>{ripc(c).auto=true;changed(c)}}),
  K('default-information','Control distribution of default information','Route par défaut.',{ch:[K('originate','Distribute a default route','Annonce une route par défaut (0.0.0.0/0) aux autres routeurs RIP : à faire sur le routeur qui mène à Internet.',{run:c=>{ripc(c).dio=true;changed(c)}})]}),
  K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration.',{ch:[A('line','Exec Command','La commande.',{run:(c,a)=>doCmd(c,a[1])})]}),
  K('end','Exit to privileged EXEC mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv');c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
  K('exit','Exit from routing protocol configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config')}),
  K('network','Enable routing on an IP network','Annonce un réseau BRANCHÉ sur ce routeur (son adresse de réseau ; RIP la ramène à sa classe A, B ou C).',{ch:[A('ip','Network number','Adresse du réseau (ex. 192.168.1.0).',{run:(c,a)=>{const n=RT.major(ip.n(a[1])).n,R=ripc(c);if(!R.nets.includes(n))R.nets.push(n);changed(c)}})]}),
  K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('auto-summary','Enable automatic network number summarization','Coupe le résumé automatique : les sous-réseaux sont annoncés avec leur vrai masque (RIP version 2).',{run:c=>{ripc(c).auto=false;changed(c)}}),
   K('default-information','Control distribution of default information','Route par défaut.',{ch:[K('originate','Distribute a default route','N’annonce plus la route par défaut.',{run:c=>{ripc(c).dio=false;changed(c)}})]}),
   K('network','Enable routing on an IP network','N’annonce plus ce réseau.',{ch:[A('ip','Network number','Adresse du réseau.',{run:(c,a)=>{const n=RT.major(ip.n(a[2])).n,R=ripc(c);R.nets=R.nets.filter(x=>x!==n);changed(c)}})]}),
   K('passive-interface','Suppress routing updates on an interface','Renvoie les mises à jour sur cette interface.',{ch:PIF(pas(false))}),
   K('version','Set routing protocol version','Revient au réglage d’usine (envoie v1, accepte v1 et v2).',{run:c=>{ripc(c).v=0;changed(c)}})]}),
  K('passive-interface','Suppress routing updates on an interface','N’envoie plus de mises à jour RIP sur cette interface (vers des PC : inutile et moins sûr). Ne jamais le mettre vers un autre routeur.',{ch:PIF(pas(true))}),
  K('version','Set routing protocol version','Version de RIP : 2 envoie aussi les masques (indispensable avec des sous-réseaux).',{ch:[A('num','version','1 ou 2.',{r:[1,2],run:(c,a)=>{ripc(c).v=a[1];changed(c)}})]})]}
/* ---------- étape 4 : OSPF, serveur DHCP, agent de relais ---------- */
const OS=S.OSPF,DS=S.DHCPS;
function graft(L,path,add){let hit=false;const R_=L.map(n=>{if(n.k!==path[0])return n;hit=true;if(path.length===1)return Object.assign({},n,{ch:(n.ch||[]).concat(add)});return Object.assign({},n,{ch:graft(n.ch||[],path.slice(1),add)})});return R_}
const srt=L=>L.sort((a,b)=>(a.k||'~').localeCompare(b.k||'~'));
/* réglages IP d'interface : agent de relais, coût et priorité OSPF */
const IPXK=(g,st)=>[K('helper-address','Specify a destination address for UDP broadcasts','Agent de relais DHCP : les demandes DHCP (envoyées à tout le réseau) reçues sur cette interface sont transmises à ce serveur, qui est dans un AUTRE réseau.',{ch:[A('ip','IP destination address','Adresse IP du serveur DHCP.',{run:(c,a)=>{const h=(g(c).helper||[]).slice(),v=a[a.length-1];if(!h.includes(v))h.push(v);st(c,'helper',h)}})]}),
 K('ospf','OSPF interface commands','Réglages OSPF de cette interface.',{ch:[K('cost','Interface cost','Coût OSPF imposé à cette interface (sinon : 10^8 ÷ bande passante en bit/s). Plus petit = chemin préféré.',{ch:[A('num','Cost','1 à 65535.',{r:[1,65535],run:(c,a)=>{st(c,'cost',a[a.length-1]);changed(c)}})]}),
  K('priority','Router priority','Priorité pour l’élection du DR sur ce réseau : la plus grande gagne ; 0 = ne sera jamais DR ni BDR. Défaut : 1.',{ch:[A('num','Priority','0 à 255.',{r:[0,255],run:(c,a)=>{st(c,'pri',a[a.length-1]);changed(c)}})]})]})];
const NOIPXK=(g,st)=>[K('helper-address','Specify a destination address for UDP broadcasts','Retire l’agent de relais (toutes les adresses, ou une seule).',{run:c=>st(c,'helper',null),ch:[A('ip','IP destination address','Adresse à retirer.',{run:(c,a)=>{const h=(g(c).helper||[]).filter(x=>x!==a[a.length-1]);st(c,'helper',h.length?h:null)}})]}),
 K('ospf','OSPF interface commands','OSPF.',{ch:[K('cost','Interface cost','Revient au coût calculé.',{run:c=>{st(c,'cost',0);changed(c)}}),K('priority','Router priority','Revient à la priorité 1.',{run:c=>{st(c,'pri',null);changed(c)}})]})];
const svSet=(c,k,v)=>{const x=svi(c);if(v==null||v===0)delete x[k];else x[k]=v};
const ext4if=L=>srt(graft(graft(L,['ip'],IPXK(ri,rset)),['no','ip'],NOIPXK(ri,rset)));
const ext4svi=L=>srt(graft(graft(L,['ip'],IPXK(svi,svSet)),['no','ip'],NOIPXK(svi,svSet)));
/* DHCP : configuration globale */
const dhc=c=>run(c).dhcp||(run(c).dhcp={pools:{},ex:[]});
function exSet(c,a,b,del){const x=ip.n(a),y=ip.n(b);if(y<x){c.out('% Invalid input detected');c.err='La 2e adresse doit être plus grande que la 1re (plage de la plus petite à la plus grande).';return}const D=dhc(c);
 D.ex=D.ex.filter(e=>!(e[0]===x&&e[1]===y));if(!del)D.ex.push([x,y]);changed(c)}
const EXA=del=>K('excluded-address','Prevent DHCP from assigning certain addresses',del?'Ne réserve plus ces adresses.':'Adresses que le serveur DHCP ne donnera JAMAIS (passerelle, serveurs, imprimantes…). Une adresse, ou une plage : la 1re puis la dernière.',{ch:[A('ip','Low IP address','Première (ou seule) adresse exclue.',{run:(c,a)=>exSet(c,a[a.length-1],a[a.length-1],del),ch:[A('ip','High IP address','Dernière adresse exclue.',{run:(c,a)=>exSet(c,a[a.length-2],a[a.length-1],del)})]})]});
const DHCPKW=K('dhcp','Configure DHCP server and relay parameters','Serveur DHCP de cet équipement.',{ch:[EXA(false),
 K('pool','Configure DHCP address pools','Crée une réserve d’adresses (pool) et entre dans son mode (dhcp-config).',{ch:[A('word','Pool name','Nom du pool (ex. LAN10).',{run:(c,a)=>{const P=dhc(c).pools,n=a[a.length-1];if(!P[n])P[n]={};enter(c,'dhcp',{pool:n,ifs:null});changed(c)}})]})]});
const NODHCPKW=K('dhcp','Configure DHCP server and relay parameters','DHCP.',{ch:[EXA(true),
 K('pool','Configure DHCP address pools','Supprime un pool.',{ch:[A('word','Pool name','Nom du pool.',{run:(c,a)=>{const D=dhc(c),n=a[a.length-1];if(!D.pools[n]){c.out(`%DHCP pool ${n} not found`);c.err='Ce pool n’existe pas : regarde son nom exact avec <code>do show running-config<\/code>.';return}delete D.pools[n];changed(c)}})]})]});
/* DHCP : mode dhcp-config */
const pool=c=>dhc(c).pools[c.d.cli.pool];
const DHCPCMD=srt([
 K('default-router','Default routers','Passerelle donnée aux PC : l’adresse de l’interface du routeur dans CE réseau.',{ch:[A('ip','Router\'s IP address','Adresse de la passerelle.',{run:(c,a)=>{pool(c).gw=a[a.length-1];changed(c)}})]}),
 K('dns-server','DNS servers','Serveur DNS donné aux PC (il traduit les noms en adresses IP).',{ch:[A('ip','Server\'s IP address','Adresse du serveur DNS.',{run:(c,a)=>{pool(c).dns=a[a.length-1];changed(c)}})]}),
 K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration.',{ch:[A('line','Exec Command','La commande.',{run:(c,a)=>doCmd(c,a[1])})]}),
 K('domain-name','Domain name','Nom de domaine donné aux PC (ex. tssr.lan).',{ch:[A('word','Domain name','Le nom.',{run:(c,a)=>{pool(c).dom=a[a.length-1];changed(c)}})]}),
 K('end','Exit to privileged EXEC mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv',{pool:null});c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('exit','Exit from DHCP pool configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config',{pool:null})}),
 K('lease','Address lease time','Durée du bail (par défaut 1 jour).',{ch:[A('num','Days','Nombre de jours.',{r:[0,365],run:(c,a)=>{pool(c).lease=a[a.length-1]}}),K('infinite','Infinite lease','Bail sans fin.',{run:c=>{pool(c).lease='infinite'}})]}),
 K('network','Network number and mask','Le réseau que ce pool sert : adresse du réseau puis masque (ex. 192.168.10.0 255.255.255.0).',{ch:[A('ip','Network number in dotted-decimal notation','Adresse du réseau.',{ch:[A('ip','Network mask','Masque complet.',{run:(c,a)=>{const n=ip.n(a[1]),p=ip.maskP(a[2]);if(p==null){c.out('% Invalid input detected');c.err='Masque invalide (ex. 255.255.255.0).';return}
   for(const [k,o] of Object.entries(dhc(c).pools))if(k!==c.d.cli.pool&&o.net===ip.net(n,p)&&o.p===p){c.out(`% ${ip.s(ip.net(n,p))}/${p} is already in use by pool ${k}`);c.err=`Ce réseau est déjà servi par le pool ${k}.`;return}
   const P=pool(c);P.net=ip.net(n,p);P.p=p;changed(c)}})]})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('default-router','Default routers','Retire la passerelle.',{run:c=>{delete pool(c).gw;changed(c)}}),K('dns-server','DNS servers','Retire le DNS.',{run:c=>{delete pool(c).dns;changed(c)}}),
  K('domain-name','Domain name','Retire le nom de domaine.',{run:c=>{delete pool(c).dom}}),K('network','Network number and mask','Retire le réseau du pool.',{run:c=>{const P=pool(c);delete P.net;delete P.p;changed(c)}})]})]);
function dhcpCfg(R){const D=R.dhcp;if(!D)return[];const L=[];D.ex.forEach(([x,y])=>L.push('ip dhcp excluded-address '+ip.s(x)+(y!==x?' '+ip.s(y):'')));if(D.ex.length)L.push('!');
 for(const [n,p] of Object.entries(D.pools)){L.push('ip dhcp pool '+n);if(p.net!=null)L.push(` network ${ip.s(p.net)} ${ip.s(ip.pMask(p.p))}`);if(p.gw)L.push(' default-router '+p.gw);if(p.dns)L.push(' dns-server '+p.dns);if(p.dom)L.push(' domain-name '+p.dom);if(p.lease!=null)L.push(' lease '+p.lease);L.push('!')}return L}
/* OSPF : configuration */
const osc=c=>run(c).ospf;
const OSPFKW=K('ospf','Open Shortest Path First (OSPF)','OSPF : chaque routeur connaît toute la carte de la zone et calcule le chemin le moins coûteux (coût = selon le débit). Le numéro (ex. 1) est local au routeur.',{ch:[A('num','Process ID','Numéro de processus (1 à 65535) ; il peut être différent d’un routeur à l’autre.',{r:[1,65535],run:(c,a)=>{const R=run(c),p=a[a.length-1];if(!R.ospf)R.ospf={pid:p,rid:'',nets:[],pas:[],dio:false};else if(R.ospf.pid!==p){R.ospf.pid=p}enter(c,'ospf',{ifs:null});changed(c)}})]});
const NOOSPFKW=K('ospf','Open Shortest Path First (OSPF)','Supprime OSPF.',{ch:[A('num','Process ID','Numéro du processus.',{r:[1,65535],run:(c,a)=>{const R=run(c);if(!R.ospf||R.ospf.pid!==a[a.length-1]){c.out('%OSPF: Process not found');return}R.ospf=null;changed(c)}})]});
function onet(c,a,del){const n=ip.n(a[a.length-4]),w=ip.n(a[a.length-3]),ar=a[a.length-1],O=osc(c);
 const k=O.nets.findIndex(x=>x.n===n&&x.w===w);if(del){if(k<0){c.out('% OSPF: No matching network statement');return}O.nets.splice(k,1);changed(c);return}
 if(k>=0){if(O.nets[k].area!==ar){c.out(`% OSPF: "network ${ip.s(n)} ${ip.s(w)} area ${O.nets[k].area}" is already configured`);c.err='Ce réseau est déjà dans une autre zone : retire d’abord l’ancienne ligne avec <code>no network …<\/code>.';return}return}
 O.nets.push({n,w,area:ar});changed(c)}
function mkOSPF(k){const PIF=go=>k==='r'?RIFSEL(go,true,null,true):[K('Vlan','Vlan interface','Interface VLAN.',{ch:[A('num','Vlan interface number','Numéro.',{r:[1,4094],run:(c,a)=>go(c,['','','Vlan'+a[a.length-1]])})]})];
 const pas=on=>(c,a)=>{const n=a[a.length-1],O=osc(c);O.pas=(O.pas||[]).filter(x=>x!==n);if(on)O.pas.push(n);changed(c)};
 const NET=del=>K('network','Enable routing on an IP network',del?'Retire une ligne network.':'Active OSPF sur les interfaces dont l’adresse correspond : adresse + masque GÉNÉRIQUE (l’inverse du masque : 0.0.0.255 pour un /24) + area (la zone, 0 = principale).',{ch:[A('ip','Network number','Adresse du réseau (ex. 192.168.1.0).',{ch:[A('ip','OSPF wild card bits','Masque générique : 0.0.0.255 pour un /24, 0.0.0.3 pour un /30.',{ch:[K('area','Set the OSPF area ID','La zone OSPF.',{ch:[A('num','OSPF area ID as a decimal value','Numéro de zone (0 = zone principale, le « backbone »).',{r:[0,4294967295],run:(c,a)=>onet(c,a,del)})]})]})]})]});
 return srt([K('default-information','Control distribution of default information','Route par défaut.',{ch:[K('originate','Distribute a default route','Annonce aux autres routeurs OSPF la route par défaut de CE routeur (il doit en avoir une : ip route 0.0.0.0 0.0.0.0 …).',{run:c=>{osc(c).dio=true;changed(c)},ch:[K('always','Always advertise default route','Annonce la route par défaut même si ce routeur n’en a pas.',{run:c=>{osc(c).dio='always';changed(c)}})]})]}),
  K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration.',{ch:[A('line','Exec Command','La commande.',{run:(c,a)=>doCmd(c,a[1])})]}),
  K('end','Exit to privileged EXEC mode','Revient au mode privilégié (#).',{run:c=>{enter(c,'priv');c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
  K('exit','Exit from routing protocol configuration mode','Retour en configuration globale.',{run:c=>enter(c,'config')}),NET(false),
  K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('default-information','Control distribution of default information','Route par défaut.',{ch:[K('originate','Distribute a default route','N’annonce plus la route par défaut.',{run:c=>{osc(c).dio=false;changed(c)}})]}),NET(true),
   K('passive-interface','Suppress routing updates on an interface','Renvoie les Hello OSPF sur cette interface.',{ch:PIF(pas(false))}),
   K('router-id','router-id for this OSPF process','Retire le router-id imposé.',{run:c=>{osc(c).rid='';c.out('% OSPF: Reload or use "clear ip ospf process" command, for this to take effect');c.changed&&c.changed()}})]}),
  K('passive-interface','Suppress routing updates on an interface','N’envoie plus de Hello OSPF sur cette interface (vers des PC) : son réseau reste annoncé. Jamais vers un autre routeur : le voisinage tomberait.',{ch:PIF(pas(true))}),
  K('router-id','router-id for this OSPF process','Identifiant du routeur dans OSPF (écrit comme une adresse IP, ex. 1.1.1.1). À choisir AVANT les network ; sinon : clear ip ospf process.',{ch:[A('ip','OSPF router-id in IP address format','L’identifiant (ex. 1.1.1.1).',{run:(c,a)=>{const O=osc(c),v=a[a.length-1];O.rid=v;const st=c.d.ospf;if(st&&st.rid!=null&&st.rid!==ip.n(v)){c.out('% OSPF: Reload or use "clear ip ospf process" command, for this to take effect');c.err='Normal : un routeur OSPF garde son router-id tant qu’on ne relance pas OSPF. En mode privilégié : <code>clear ip ospf process<\/code> puis <code>yes<\/code>.'}changed(c)}})]})])}
const ext4c=L=>srt(graft(L.map(n=>n.k==='router'?ROUTERKW4:n.k==='no'?Object.assign({},n,{ch:n.ch.map(x=>x.k==='router'?NOROUTER4:x)}):n),[],[]));
/* OSPF et DHCP : affichages */
function sOspfNb(c){const d=c.d,s=d.ospf;if(!s||!OS.on(d))return'';const L=['','Neighbor ID     Pri   State           Dead Time   Address         Interface'];
 for(const nb of Object.values(s.nb).sort((a,b)=>b.rid-a.rid)){const i=L3.ifs(c.net,d).find(x=>x.n===nb.i),p2p=i&&i.p2p,ro=p2p?'  -':OS.role(d,nb.i,nb.rid);
  L.push(`${pad(ip.s(nb.rid),16)}${String(p2p?0:nb.pri).padStart(3)}   ${pad((nb.st==='2WAY'?'2WAY':nb.st)+'/'+ro,16)}${hms(Math.max(0,40000-(c.net.t-nb.t)))}    ${pad(ip.s(nb.a),16)}${LG(nb.i)}`)}return L.join('\n')}
function ifState(c,i){const d=c.d,s=d.ospf,x=s&&s.ifs[i.n];if(i.lo)return'LOOP';if(i.p2p)return'P2P';if(!x)return'DOWN';if(x.wait)return'WAIT';return OS.role(d,i.n,s.rid)}
function sOspfIfBrief(c){const d=c.d;if(!OS.on(d)||!d.ospf)return'';const L=['Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C'];
 for(const i of OS.ifs(c.net,d)){const nb=Object.values(d.ospf.nb).filter(n=>n.i===i.n);L.push(`${pad(i.n,13)}${pad(OS.pid(d),6)}${pad(OS.area(d,i),16)}${pad(ip.s(i.a)+'/'+i.p,19)}${pad(OS.cost(d,i),6)}${pad(ifState(c,i),6)}${nb.filter(n=>n.st==='FULL').length}/${nb.length}`)}return L.join('\n')}
function sOspfIf(c){const d=c.d,s=d.ospf;if(!OS.on(d)||!s)return'';const L=[];
 for(const i of OS.ifs(c.net,d)){const x=s.ifs[i.n]||{},nb=Object.values(s.nb).filter(n=>n.i===i.n),st=ifState(c,i);
  L.push(`${LG(i.n)} is up, line protocol is up`,`  Internet address is ${ip.s(i.a)}/${i.p}, Area ${OS.area(d,i)}`);
  if(i.lo){L.push(`  Process ID ${OS.pid(d)}, Router ID ${ip.s(s.rid)}, Network Type LOOPBACK, Cost: 1`,'  Loopback interface is treated as a stub Host');continue}
  L.push(`  Process ID ${OS.pid(d)}, Router ID ${ip.s(s.rid)}, Network Type ${i.p2p?'POINT_TO_POINT':'BROADCAST'}, Cost: ${OS.cost(d,i)}`,`  Transmit Delay is 1 sec, State ${i.p2p?'POINT_TO_POINT':st},${i.p2p?'':' Priority '+OS.pri(d,i)}`);
  const who=r=>{if(r===s.rid)return ip.s(i.a);const n=nb.find(b=>b.rid===r);return n?ip.s(n.a):'0.0.0.0'};
  if(!i.p2p){if(x.dr)L.push(`  Designated Router (ID) ${ip.s(x.dr)}, Interface address ${who(x.dr)}`);else L.push('  No designated router on this network');
   if(x.bdr)L.push(`  Backup Designated Router (ID) ${ip.s(x.bdr)}, Interface address ${who(x.bdr)}`);else L.push('  No backup designated router on this network')}
  L.push('  Timer intervals configured, Hello 10, Dead 40, Wait 40, Retransmit 5',OS.passive(d,i)?'    No Hellos (Passive interface)':`    Hello due in 00:00:${String(Math.max(0,Math.ceil(((s.tm&&s.tm.t)||c.net.t)-c.net.t)/1000)).padStart(2,'0')}`);
  const adj=nb.filter(n=>n.st==='FULL');L.push(`  Neighbor Count is ${nb.length}, Adjacent neighbor count is ${adj.length}`);
  adj.forEach(n=>L.push(`    Adjacent with neighbor ${ip.s(n.rid)}${x.dr===n.rid?'  (Designated Router)':x.bdr===n.rid?'  (Backup Designated Router)':''}`));L.push('  Suppress hello for 0 neighbor(s)')}return L.join('\n')}
function sOspf(c){const d=c.d,s=d.ospf;if(!OS.on(d)||!s||s.rid==null)return'';const I=OS.ifs(c.net,d),A_=[...new Set(I.map(i=>OS.area(d,i)))].sort((a,b)=>a-b);
 const L=[` Routing Process "ospf ${OS.pid(d)}" with ID ${ip.s(s.rid)}`,' Supports only single TOS(TOS0) routes',' Supports opaque LSA',' SPF schedule delay 5 secs, Hold time between two SPFs 10 secs',' Minimum LSA interval 5 secs. Minimum LSA arrival 1 secs',' Number of external LSA 0. Checksum Sum 0x000000',` Number of areas in this router is ${A_.length}. ${A_.length} normal 0 stub 0 nssa`,' External flood list length 0'];
 A_.forEach(a=>L.push(`    Area ${a===0?'BACKBONE(0)':a}`,`        Number of interfaces in this area is ${I.filter(i=>OS.area(d,i)===a).length}`,'        Area has no authentication','        SPF algorithm executed 1 times'));return L.join('\n')}
function sOspfProt(c){const d=c.d,O=run(c).ospf;if(!O||!routingOn(d))return'';const s=d.ospf,A_=[...new Set(O.nets.map(x=>x.area))];
 const L=[`Routing Protocol is "ospf ${O.pid}"`,'  Outgoing update filter list for all interfaces is not set','  Incoming update filter list for all interfaces is not set',`  Router ID ${s&&s.rid!=null?ip.s(s.rid):'0.0.0.0'}`,`  Number of areas in this router is ${A_.length}. ${A_.length} normal 0 stub 0 nssa`,'  Maximum path: 4','  Routing for Networks:',...O.nets.map(x=>`    ${ip.s(x.n)} ${ip.s(x.w)} area ${x.area}`)];
 if((O.pas||[]).length)L.push('  Passive Interface(s):',...O.pas.map(p=>'    '+LG(p)));
 L.push('  Routing Information Sources:','    Gateway         Distance      Last Update',...(s?Object.values(s.nb).filter(n=>n.st==='FULL').map(n=>`    ${pad(ip.s(n.rid),16)}${String(110).padStart(8)}      ${hms(c.net.t-(n.full||n.up))}`):[]),'  Distance: (default is 110)');return L.join('\n')}
function sDhcpBind(c){const L=['IP address       Client-ID/              Lease expiration        Type','                 Hardware address'];
 for(const [a,l] of Object.entries(c.d.leases||{}).sort((x,y)=>x[0]-y[0]))L.push(`${pad(ip.s(+a),17)}${pad(l.mac.toUpperCase(),24)}${pad('--',24)}Automatic`);return L.join('\n')}
function sDhcpPool(c){const P=DS.pools(c.net,c.d),L=[];for(const p of P){const tot=p.last-p.first+1,ls=Object.values(c.d.leases||{}).filter(l=>l.pool===p.name).length,ex=(p.ex||[]).reduce((n,[x,y])=>n+Math.max(0,Math.min(y,p.last)-Math.max(x,p.first)+1),0);
 L.push('',`Pool ${p.name} :`,' Utilization mark (high/low)    : 100 / 0',' Subnet size (first/next)       : 0 / 0',` Total addresses                : ${tot}`,` Leased addresses               : ${ls}`,` Excluded addresses             : ${ex}`,' Pending event                  : none',' 1 subnet is currently in the pool',' Current index        IP address range                    Leased/Excluded/Total',` ${pad(ip.s(p.first),21)}${pad(ip.s(p.first),17)}- ${pad(ip.s(p.last),18)}${pad(ls,5)}/ ${pad(ex,6)}/ ${tot}`)}return L.join('\n')}
const SHOWIP4=[K('ospf','OSPF information','Résumé d’OSPF sur cet appareil (router-id, zones).',{run:c=>out(c,sOspf(c)),ch:[
  K('interface','Interface information','Détail OSPF de chaque interface : zone, coût, état (DR, BDR…), voisins.',{run:c=>out(c,sOspfIf(c)),ch:[K('brief','Brief summary of OSPF interfaces','Tableau : chaque interface OSPF, sa zone, son coût, son état et ses voisins.',{run:c=>out(c,sOspfIfBrief(c))})]}),
  K('neighbor','Neighbor list','Les voisins OSPF : router-id, état (FULL = base de données échangée ; DR/BDR sur Ethernet), adresse, interface. La commande clé pour vérifier OSPF.',{run:c=>out(c,sOspfNb(c))})]}),
 K('dhcp','Show items in the DHCP database','Serveur DHCP.',{ch:[K('binding','DHCP address bindings','Les adresses déjà données par le serveur DHCP (bail) et à quelle adresse MAC.',{run:c=>out(c,sDhcpBind(c))}),
  K('pool','DHCP pools information','Les pools : nombre d’adresses, louées, exclues.',{run:c=>out(c,sDhcpPool(c))})]})];
const CLEARIP4=K('ip','IP','IP.',{ch:[K('dhcp','Delete items from the DHCP database','Base DHCP.',{ch:[K('binding','DHCP address bindings','Baux DHCP.',{ch:[K('*','Clear all automatic bindings','Efface tous les baux : les PC devront redemander une adresse.',{run:c=>{c.d.leases={}}})]})]}),
 K('ospf','OSPF clear commands','OSPF.',{ch:[K('process','Reset OSPF process','Relance OSPF : voisins perdus puis retrouvés ; le nouveau router-id est pris en compte.',{run:c=>c.ask('Reset ALL OSPF processes? [no]: ',v=>{if(/^y/i.test(v)){OS.clear(c.net,c.d);c.changed&&c.changed()}})})]})]});
const ext4u=L=>graft(L,['show','ip'],SHOWIP4);
const ext4p=L=>{let T=graft(L,['show','ip'],SHOWIP4);if(T.some(n=>n.k==='clear'))T=graft(T,['clear'],[CLEARIP4]);else T=T.concat([K('clear','Reset functions','Remet à zéro une table ou un processus.',{ch:[CLEARIP4]})]);return srt(T)};

/* configuration globale du routeur et du switch multicouche : celle du switch, adaptée */
function mapC(k){const isR=k==='r';
 return C.filter(n=>!(isR&&n.k==='vlan')).map(n=>{
  if(n.k==='interface')return isR?IFKW_R():n;
  if(n.k==='ip')return Object.assign({},n,{ch:[...n.ch.filter(x=>!(isR&&x.k==='default-gateway')),routeTree(k),IPROUTING,DHCPKW]});
  if(n.k==='no')return Object.assign({},n,{ch:[...n.ch.filter(x=>!(isR&&x.k==='vlan')).map(x=>x.k==='ip'?Object.assign({},x,{ch:[...x.ch.filter(y=>!(isR&&y.k==='default-gateway')),routeTree(k,true),NOIPROUTING,NODHCPKW]}):x),NOROUTER,...(isR?[NOIF_R]:[])]});
  return n}).concat([ROUTERKW])}
const ROUTERKW4=Object.assign({},ROUTERKW,{fr:'Active un protocole de routage dynamique : router rip, ou router ospf 1.',ch:[...ROUTERKW.ch,OSPFKW]});
const NOROUTER4=Object.assign({},NOROUTER,{ch:[...NOROUTER.ch,NOOSPFKW]});

/* ---------- étape 5 : STP (switchs) et HSRP (routeurs) — hors cours, d'après la documentation Cisco ---------- */
const STPm=S.STP,HS=S.HSRP;
const bidS=b=>b.m.replace(/\./g,'').toUpperCase().match(/..../g).join('.');
const ST_ROLE={Root:'Root',Desg:'Desg',Altn:'Altn',Back:'Back'};
function sStp(c,only){const d=c.d,T=STPm.cfg(d),Rs=d.stp||{},L=[];const vl=only!=null?[only]:Object.keys(Rs).map(Number).sort((a,b)=>a-b);
 if(only!=null&&!SW.vlanOk(d,only))return'Spanning tree instance(s) for vlan '+only+' does not exist.';
 if(only!=null&&!STPm.on(d,only))return'Spanning tree instance(s) for vlan '+only+' does not exist.';
 if(!vl.length)return'No spanning tree instance exists.';
 for(const v of vl){const R=Rs[v];if(!R){L.push('Spanning tree instance(s) for vlan '+v+' does not exist.');continue}const me=STPm.bid(d,v),isRoot=R.rootDev===d.id;
  L.push(vname(v),'  Spanning tree enabled protocol '+(T.mode==='rapid-pvst'?'rstp':'ieee'),'  Root ID    Priority    '+R.root.p,'             Address     '+bidS(R.root));
  if(isRoot)L.push('             This bridge is the root');else L.push('             Cost        '+R.cost,'             Port        '+STPm.pnum(d,R.rp)+'('+S.portLong(R.rp)+')');
  L.push('             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec','','  Bridge ID  Priority    '+me.p+'  (priority '+(me.p-v)+' sys-id-ext '+v+')','             Address     '+bidS(me),
   '             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec','             Aging Time  300 sec','','Interface        Role Sts Cost      Prio.Nbr Type','---------------- ---- --- --------- -------- --------------------------------');
  for(const p of Object.keys(R.ports)){const P=R.ports[p];L.push(pad(p,17)+pad(ST_ROLE[P.role],5)+pad(STPm.st(d,p,v),4)+pad(P.cost,10)+pad(P.pid[0]+'.'+P.pid[1],9)+'P2p'+(P.edge?' Edge':''))}
  L.push('')}
 return L.join('\n')}
const STPSHOW=K('spanning-tree','Spanning tree topology','Spanning Tree (hors cours) : qui est le pont racine, et pour chaque port son rôle (Root, Desg, Altn) et son état (FWD = transmet, BLK = bloqué, LIS/LRN = en attente).',{run:c=>out(c,sStp(c)),
 ch:[K('vlan','VLAN Switch Spanning Trees','Seulement un VLAN.',{ch:[A('num','VLAN number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>out(c,sStp(c,a[a.length-1]))})]})]});
const x5s=L=>srt(graft(L,['show'],[STPSHOW]));
const PRIOS='% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440';
function stpRoot(c,v,sec){const T=STPm.cfg(c.d);if(sec){T.prio[v]=28672;return}const R=c.d.stp&&c.d.stp[v];let p=24576;
 if(R&&R.rootDev!==c.d.id){const rp=R.root.p-v;if(rp<=24576)p=Math.max(0,rp-4096)}T.prio[v]=p}
const STPCFG=K('spanning-tree','Spanning Tree Subsystem','Réglages du Spanning Tree (hors cours) : il coupe les boucles entre switchs en bloquant des ports.',{ch:[
 K('mode','Spanning tree operating mode','Version de STP.',{ch:[K('pvst','Per-Vlan spanning tree mode','PVST+ (réglage d’usine) : un arbre par VLAN, 30 s d’attente avant qu’un port transmette.',{run:c=>{STPm.cfg(c.d).mode='pvst';changed(c)}}),
  K('rapid-pvst','Per-Vlan rapid spanning tree mode','Rapid PVST+ (802.1w) : même principe, mais les ports passent en transmission en 1 à 2 secondes.',{run:c=>{STPm.cfg(c.d).mode='rapid-pvst';changed(c)}})]}),
 K('vlan','VLAN Switch Spanning Tree','Réglages pour un VLAN.',{ch:[A('num','Spanning tree VLAN id','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>{delete STPm.cfg(c.d).off[a[2]];changed(c)},ch:[
  K('priority','Set the bridge priority for the spanning tree','Priorité du switch (32768 par défaut, multiple de 4096) : la plus BASSE devient pont racine.',{ch:[A('num','bridge priority in increments of 4096','0 à 61440, par pas de 4096.',{r:[0,61440],run:(c,a)=>{const v=a[2],p=a[4];if(p%4096){c.out(PRIOS);c.err='La priorité STP doit être un multiple de 4096 (0, 4096, 8192… 24576, 28672, 32768).';return}STPm.cfg(c.d).prio[v]=p;changed(c)}})]}),
  K('root','Configure switch as root','Fait de ce switch le pont racine (primary) ou son remplaçant (secondary).',{ch:[K('primary','Configure this switch as primary root for this spanning tree','Priorité 24576 (ou 4096 de moins que la racine actuelle si elle est déjà plus basse).',{run:(c,a)=>{stpRoot(c,a[2]);changed(c)}}),
   K('secondary','Configure switch as secondary root','Priorité 28672 : prend le relais si la racine tombe.',{run:(c,a)=>{stpRoot(c,a[2],1);changed(c)}})]})]})]})]});
const NOSTPCFG=K('spanning-tree','Spanning Tree Subsystem','Annule un réglage STP.',{ch:[K('mode','Spanning tree operating mode','Remet PVST+.',{run:c=>{STPm.cfg(c.d).mode='pvst';changed(c)}}),
 K('vlan','VLAN Switch Spanning Tree','Pour un VLAN.',{ch:[A('num','Spanning tree VLAN id','Sans rien après : COUPE le Spanning Tree dans ce VLAN (danger : boucles possibles).',{r:[1,4094],run:(c,a)=>{STPm.cfg(c.d).off[a[3]]=true;changed(c)},ch:[
  K('priority','Set the bridge priority for the spanning tree','Remet la priorité à 32768.',{run:(c,a)=>{delete STPm.cfg(c.d).prio[a[3]];changed(c)}}),
  K('root','Configure switch as root','Remet la priorité à 32768.',{run:(c,a)=>{delete STPm.cfg(c.d).prio[a[3]];changed(c)}})]})]})]});
const x5c=L=>srt(graft(L.concat([STPCFG]),['no'],[NOSTPCFG]));
const IFSTP=[K('bpduguard','Don\'t accept BPDUs on this interface','BPDU Guard : si un switch est branché sur ce port portfast, le port se coupe (err-disabled).',{ch:[K('enable','Enable BPDU guard for this interface','Active la protection.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'bg',true));changed(c)}}),K('disable','Disable BPDU guard for this interface','Désactive la protection.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'bg',false));changed(c)}})]}),
 K('cost','Change an interface\'s spanning tree port path cost','Coût STP du port (19 pour 100 Mbit/s, 4 pour 1 Gbit/s par défaut) : plus petit = chemin préféré vers la racine.',{ch:[A('num','port path cost','1 à 200000000.',{r:[1,200000000],run:(c,a)=>{eachIf(c,p=>SW.setIf(c.d,p,'stc',a[a.length-1]));changed(c)}})]}),
 K('port-priority','Change an interface\'s spanning tree port priority','Priorité du port (128 par défaut, multiple de 16) : départage deux liens de même coût.',{ch:[A('num','port priority in increments of 16','0 à 240.',{r:[0,240],run:(c,a)=>{const v=a[a.length-1];if(v%16){c.out('% Port Priority in increments of 16 is required');c.err='La priorité de port doit être un multiple de 16 (0, 16, 32… 128… 240).';return}eachIf(c,p=>SW.setIf(c.d,p,'spp',v));changed(c)}})]})];
const NOIFSTP=[K('bpduguard','Don\'t accept BPDUs on this interface','Retire BPDU Guard.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'bg',false));changed(c)}}),
 K('cost','Change an interface\'s spanning tree port path cost','Coût par défaut.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'stc',null));changed(c)}}),
 K('port-priority','Change an interface\'s spanning tree port priority','Priorité 128.',{run:c=>{eachIf(c,p=>SW.setIf(c.d,p,'spp',null));changed(c)}})];
const x5i=L=>srt(graft(graft(L,['spanning-tree'],IFSTP),['no','spanning-tree'],NOIFSTP));
/* HSRP */
const hsGet=c=>Object.assign({},ri(c).sb||{}),hsSet=(c,o)=>{rset(c,'sb',Object.keys(o).length?o:null);changed(c)};
function hsUpd(c,g,fn){const o=hsGet(c),x=Object.assign({ip:'',pri:null,pre:false},o[g]||{});fn(x);o[g]=x;hsSet(c,o)}
const STANDBY=K('standby','HSRP interface configuration commands','HSRP (hors cours) : plusieurs routeurs partagent une adresse de passerelle virtuelle ; si le routeur actif tombe, un autre prend le relais.',{ch:[
 A('num','group number','Numéro du groupe HSRP (le même sur tous les routeurs du groupe).',{r:[0,255],ch:[
  K('ip','Enable HSRP and set the virtual IP address','L’adresse IP virtuelle : c’est la passerelle à donner aux PC. Sans adresse : le routeur l’apprend d’un autre membre du groupe.',{run:(c,a)=>hsUpd(c,a[1],x=>{}),ch:[A('ip','Virtual IP address','Adresse virtuelle, dans le réseau de l’interface, libre (ni un PC ni un routeur).',{run:(c,a)=>{const v=ip.n(a[3]),x=ri(c),me=ip.n(x.ip),p=ip.maskP(x.mask);
    if(me!=null&&p!=null&&!ip.same(v,me,p)){c.out(`% Address ${a[3]} in group ${a[1]} not within a subnet on this interface`);c.err='L’adresse virtuelle doit être dans le réseau de l’interface ('+ip.s(ip.net(me,p))+'/'+p+').';return}
    if(v===me){c.out(`% address ${a[3]} in group ${a[1]} is the same as the interface address`);c.err='L’adresse virtuelle doit être différente de l’adresse de l’interface : elle est partagée par les routeurs du groupe.';return}
    hsUpd(c,a[1],x=>{x.ip=a[3]})}})]}),
  K('preempt','Overthrow lower priority Active routers','Preempt : ce routeur reprend le rôle actif dès qu’il a la plus haute priorité (sinon l’actif en place le garde).',{run:(c,a)=>hsUpd(c,a[1],x=>{x.pre=true})}),
  K('priority','Priority level','Priorité (100 par défaut) : la plus HAUTE devient active ; à égalité, la plus haute adresse IP.',{ch:[A('num','Priority value','0 à 255.',{r:[0,255],run:(c,a)=>hsUpd(c,a[1],x=>{x.pri=a[3]})})]})]})]});
const NOSTANDBY=K('standby','HSRP interface configuration commands','Retire HSRP.',{ch:[A('num','group number','Sans rien après : supprime le groupe.',{r:[0,255],run:(c,a)=>{const o=hsGet(c);delete o[a[2]];hsSet(c,o)},ch:[
 K('ip','Enable HSRP and set the virtual IP address','Supprime le groupe.',{run:(c,a)=>{const o=hsGet(c);delete o[a[2]];hsSet(c,o)}}),
 K('preempt','Overthrow lower priority Active routers','Retire preempt.',{run:(c,a)=>hsUpd(c,a[2],x=>{x.pre=false})}),
 K('priority','Priority level','Priorité 100.',{run:(c,a)=>hsUpd(c,a[2],x=>{x.pri=null})})]})]});
const x5r=L=>srt(graft(L.concat([STANDBY]),['no'],[NOSTANDBY]));
function hsMine(c){const d=c.d,L=[];if(!d.hsrp)return L;for(const k in d.hsrp){const s=d.hsrp[k];const i=L3i(c,s.n);L.push({s,i})}return L.sort((a,b)=>RTR.names(d).indexOf(a.s.n)-RTR.names(d).indexOf(b.s.n)||a.s.g-b.s.g)}
const L3i=(c,n)=>S.L3.ifs(c.net,c.d).find(i=>i.n===n);
function hsWho(c,s,st){const i=L3i(c,s.n);if(s.st===st)return'local';const nb=Object.values(s.nb).find(x=>x.st===st);return nb?ip.s(nb.ip):'unknown'}
function sStandby(c){return hsMine(c).map(({s,i})=>{const d=c.d,v=HS.vip(d,s),pre=!!(HS.c(d,s)||{}).pre,pri=HS.pri(d,s),act=Object.values(s.nb).find(x=>x.st==='Active'),sb=Object.values(s.nb).find(x=>x.st==='Standby'),age=Math.floor((c.net.t-(s.last||0))/1000);
  const hm=s=>String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  return[`${S.portLong(s.n)} - Group ${s.g}`,`  State is ${s.st}`,`    ${s.ch} state change${s.ch>1?'s':''}, last state change ${hm(age)}`,`  Virtual IP address is ${v!=null?ip.s(v):'unknown'}`,
   `  Active virtual MAC address is ${s.st==='Active'||act?HS.vmac(s.g):'unknown'}`,`    Local virtual MAC address is ${HS.vmac(s.g)} (v1 default)`,'  Hello time 3 sec, hold time 10 sec',
   `  Preemption ${pre?'enabled':'disabled'}`,`  Active router is ${s.st==='Active'?'local':act?ip.s(act.ip)+', priority '+act.pri:'unknown'}`,`  Standby router is ${s.st==='Standby'?'local':sb?ip.s(sb.ip)+', priority '+sb.pri:'unknown'}`,
   `  Priority ${pri} (${pri===100?'default 100':'configured '+pri})`,`  Group name is "hsrp-${s.n}-${s.g}" (default)`].join('\n')}).join('\n')}
function sStandbyB(c){const L=['                     P indicates configured to preempt.','                     |','Interface   Grp  Pri P State   Active          Standby         Virtual IP'];
 for(const{s}of hsMine(c)){const d=c.d,v=HS.vip(d,s);L.push(pad(s.n,12)+pad(s.g,5)+pad(HS.pri(d,s),4)+((HS.c(d,s)||{}).pre?'P ':'  ')+pad(s.st,8)+pad(hsWho(c,s,'Active'),16)+pad(hsWho(c,s,'Standby'),16)+(v!=null?ip.s(v):'unknown'))}
 return L.join('\n')}
const STANDBYSHOW=K('standby','Hot Standby Router Protocol (HSRP)','HSRP (hors cours) : état du groupe (Active, Standby, Listen…), adresse virtuelle, priorité, preempt.',{run:c=>out(c,sStandby(c)),ch:[K('brief','Brief output','Tableau résumé : groupe, priorité, P = preempt, état, routeur actif et de secours, adresse virtuelle.',{run:c=>out(c,sStandbyB(c))})]});
const x5h=L=>srt(graft(L,['show'],[STANDBYSHOW]));

/* ---------- étape 9 : ACL et NAT / PAT (routeur) ---------- */
const AC=S.ACL,NT=S.NAT;
const LOG=go=>K('log','Log matches against this entry','Note dans le journal chaque paquet qui correspond à cette ligne.',{run:go});
const SRC_STD=go=>[K('any','Any source host','N’importe quelle adresse source.',{run:go,ch:[LOG(go)]}),
 K('host','A single host address','Une seule adresse (un poste précis).',{ch:[A('ip','Host address','L’adresse du poste.',{run:go,ch:[LOG(go)]})]}),
 A('ip','Address to match','Adresse du réseau à reconnaître (ex. 192.168.10.0), suivie de son masque GÉNÉRIQUE.',{run:go,ch:[A('ip','Wildcard bits','Masque générique : 0 = bit vérifié, 1 = peu importe (ex. 0.0.0.255 pour un /24). Ce n’est PAS le masque de sous-réseau.',{run:go,ch:[LOG(go)]}),LOG(go)]})];
const ICFR={echo:['Echo (ping)','La demande de ping.'],'echo-reply':['Echo reply','La réponse au ping.'],unreachable:['All unreachables','Les messages « injoignable ».'],'time-exceeded':['All time exceededs','Les messages « TTL épuisé » (tracert).']};
const PORTS=(pr,run_,ch)=>[A('num','Port number','Numéro de port (80 = web, 23 = telnet, 22 = SSH, 53 = DNS, 67/68 = DHCP).',{r:[0,65535],run:run_,ch}),...Object.keys(AC.PN[pr]).map(k=>K(k,`${k} (${AC.PN[pr][k]})`,`Port ${AC.PN[pr][k]}.`,{run:run_,ch}))];
const PORTOP=(pr,ch,run_)=>[['eq','Match only packets on a given port number','Port égal à…'],['neq','Match only packets not on a given port number','Port différent de…'],['gt','Match only packets with a greater port number','Port plus grand que…'],['lt','Match only packets with a lower port number','Port plus petit que…']].map(([k,en,fr])=>K(k,en,fr,{ch:PORTS(pr,run_,ch)}))
 .concat([K('range','Match only packets in the range of port numbers','Plage de ports (de… à…).',{ch:PORTS(pr,null,PORTS(pr,run_,ch))})]);
const TAIL=(pr,go)=>[LOG(go),...(pr==='tcp'?[K('established','Match established connections','Seulement les paquets d’une connexion TCP déjà ouverte (les réponses).',{run:go,ch:[LOG(go)]})]:[]),...(pr==='icmp'?Object.keys(ICFR).map(k=>K(k,ICFR[k][0],ICFR[k][1],{run:go,ch:[LOG(go)]})):[])];
const DSTX=(pr,go)=>{const tl=TAIL(pr,go),af=(pr==='tcp'||pr==='udp')?[...PORTOP(pr,tl,go),...tl]:tl;
 return[K('any','Any destination host','N’importe quelle destination.',{run:go,ch:af}),K('host','A single destination host','Une seule adresse de destination.',{ch:[A('ip','Destination address','Adresse.',{run:go,ch:af})]}),
  A('ip','Destination address','Réseau de destination, suivi de son masque générique.',{ch:[A('ip','Destination wildcard bits','Masque générique de la destination.',{run:go,ch:af})]})]};
const SRCX=(pr,go)=>{const D=DSTX(pr,go),af=(pr==='tcp'||pr==='udp')?[...PORTOP(pr,D,null),...D]:D;
 return[K('any','Any source host','N’importe quelle source.',{ch:af}),K('host','A single source host','Une seule adresse source.',{ch:[A('ip','Source address','Adresse.',{ch:af})]}),
  A('ip','Source address','Réseau source, suivi de son masque générique.',{ch:[A('ip','Source wildcard bits','Masque générique de la source (0.0.0.255 pour un /24).',{ch:af})]})]};
const PROTOS=go=>[['icmp','Internet Control Message Protocol','ICMP : ping et messages d’erreur.'],['ip','Any Internet Protocol','Tous les paquets IP (ping, web, DNS…).'],['ospf','OSPF routing protocol','Les messages du protocole OSPF.'],['tcp','Transmission Control Protocol','TCP : web (80), telnet (23), SSH (22)…'],['udp','User Datagram Protocol','UDP : DNS (53), DHCP (67/68)…']].map(([k,en,fr])=>K(k,en,fr,{ch:SRCX(k,go)}));
const RULES=(std,go)=>[K('deny','Specify packets to reject','Refuse les paquets qui correspondent.',{ch:std?SRC_STD(go):PROTOS(go)}),K('permit','Specify packets to forward','Autorise les paquets qui correspondent.',{ch:std?SRC_STD(go):PROTOS(go)}),
 K('remark','Access list entry comment','Commentaire pour expliquer l’ACL (ne filtre rien).',{ch:[A('line','Comment up to 100 characters','Le texte.',{run:go})]})];
function aclGo(c,a){a=a.slice();let no=false;if(String(a[0]).toLowerCase()==='no'){no=true;a.shift()}let key,t,seq=null,k=0;
 if(String(a[0]).toLowerCase()==='access-list'){key=String(a[1]);t=AC.kind(key);k=2}else{key=c.d.cli.acl;t=c.d.cli.aclt;if(typeof a[0]==='number'){seq=a[0];k=1}}
 const act=String(a[k]).toLowerCase();
 if(act==='remark'){if(!no)AC.add(c.d,key,t,{act:'remark',txt:String(a.slice(k+1).join(' ')).slice(0,100)},seq);changed(c);return}
 const r=AC.parse(a.slice(k),t==='std');
 if(no){const L=AC.get(c.d,key);if(L){const sig=x=>JSON.stringify(Object.assign({},x,{seq:0,raw:0}));L.r=L.r.filter(x=>sig(x)!==sig(r))}changed(c);return}
 delete r.s.raw;if(r.d)delete r.d.raw;
 const e=AC.add(c.d,key,t,r,seq);
 if(e==='dup'){c.out('% Duplicate sequence number');c.err='Ce numéro de ligne existe déjà dans l’ACL : choisis-en un autre, ou supprime l’ancienne ligne avec <code>no '+seq+'<\/code>.';return}
 changed(c)}
function naclGo(c,name,t){const kd=AC.kind(name);if(kd&&kd!==t){c.out(`% Access-list type conflicts with prior definition`);c.err=`Le numéro ${name} est réservé aux ACL ${kd==='std'?'standard (1-99)':'étendues (100-199)'}.`;return}
 const X=AC.get(c.d,name);if(X&&X.t!==t){c.out(`% Access-list type conflicts with prior definition`);c.err='Une ACL de l’autre type porte déjà ce nom : choisis un autre nom, ou supprime-la d’abord.';return}
 const A_=AC.all(c.d);if(!A_[name])A_[name]={t,r:[],named:!/^\d+$/.test(name)};enter(c,t==='std'?'nacls':'nacle',{acl:name,aclt:t});changed(c)}
const ACLNUM=go=>[A('num','IP standard access list','1 à 99 : ACL standard (filtre seulement sur l’adresse SOURCE).',{r:[1,99],ch:RULES(true,go)}),A('num','IP extended access list','100 à 199 : ACL étendue (source, destination, protocole et port).',{r:[100,199],ch:RULES(false,go)}),
 A('num','IP standard access list (expanded range)','1300 à 1999 : ACL standard.',{r:[1300,1999],ch:RULES(true,go)}),A('num','IP extended access list (expanded range)','2000 à 2699 : ACL étendue.',{r:[2000,2699],ch:RULES(false,go)})];
const ACCESSLIST=K('access-list','Add an access list entry','Ajoute une ligne à une ACL numérotée. Les lignes sont lues dans l’ordre ; la 1re qui correspond décide ; à la fin, tout le reste est REFUSÉ (refus implicite).',{ch:ACLNUM(aclGo)});
const NOACCESSLIST=K('access-list','Add an access list entry','Supprime TOUTE l’ACL de ce numéro (même si tu tapes une ligne précise après : piège classique).',{ch:[A('num','Access list number','Numéro de l’ACL.',{r:[1,2699],run:(c,a)=>{AC.del(c.d,String(a[2]));changed(c)},ch:[A('line','','La suite est ignorée : toute l’ACL est supprimée.',{run:(c,a)=>{AC.del(c.d,String(a[2]));changed(c)}})]})]});
const IPACL=K('access-list','Named access list','ACL nommée : on lui donne un nom (ex. WEB), puis on tape ses lignes une par une.',{ch:[K('extended','Extended Access List','ACL étendue nommée.',{ch:[A('word','name','Nom de l’ACL (ex. FILTRE-WEB) ou numéro 100-199.',{run:(c,a)=>naclGo(c,String(a[a.length-1]),'ext')})]}),
 K('standard','Standard Access List','ACL standard nommée.',{ch:[A('word','name','Nom de l’ACL (ex. GESTION) ou numéro 1-99.',{run:(c,a)=>naclGo(c,String(a[a.length-1]),'std')})]})]});
const NOIPACL=K('access-list','Named access list','Supprime une ACL nommée.',{ch:['extended','standard'].map(k=>K(k,k==='extended'?'Extended Access List':'Standard Access List','Supprime cette ACL.',{ch:[A('word','name','Nom.',{run:(c,a)=>{AC.del(c.d,String(a[a.length-1]));changed(c)}})]}))});
const NACLT=t=>{const R=RULES(t==='std',aclGo);return[...R,A('num','Sequence Number','Numéro de ligne (ex. 15 pour l’insérer entre la 10 et la 20).',{r:[1,2147483647],ch:R.filter(n=>n.k!=='remark')}),
 K('no','Negate a command or set its defaults','Supprime une ligne de l’ACL (par son numéro, ou en la retapant).',{ch:[A('num','Sequence Number','Numéro de la ligne à supprimer (show access-lists les montre).',{r:[1,2147483647],run:(c,a)=>{const L=AC.get(c.d,c.d.cli.acl);if(L)L.r=L.r.filter(x=>x.seq!==a[1]);changed(c)}}),...R]}),
 Object.assign({},EXITEND[0],{en:'Exit from access-list configuration mode',fr:'Retour en configuration globale.',run:c=>enter(c,'config',{acl:null})}),...EXITEND.slice(1)]};
/* interface : ACL et côté NAT */
const agSet=(k,v)=>c=>{rset(c,k,v);changed(c)};
const IPX9=[K('access-group','Specify access control for packets','Applique une ACL à cette interface. in = paquets qui ENTRENT dans le routeur par ici ; out = paquets qui en SORTENT. Une seule ACL par sens.',{ch:[A('word','IP access list (standard or extended) number or name','Numéro ou nom de l’ACL.',{ch:[K('in','inbound packets','Filtre les paquets qui arrivent sur cette interface.',{run:(c,a)=>agSet('acin',String(a[2]))(c)}),K('out','outbound packets','Filtre les paquets qui sortent par cette interface.',{run:(c,a)=>agSet('acout',String(a[2]))(c)})]})]}),
 K('nat','NAT interface commands','NAT : de quel côté est cette interface.',{ch:[K('inside','Inside interface for address translation','Côté réseau privé (le LAN).',{run:agSet('nat','in')}),K('outside','Outside interface for address translation','Côté Internet (adresse publique).',{run:agSet('nat','out')})]})];
const NOIPX9=[K('access-group','Specify access control for packets','Retire l’ACL de cette interface.',{ch:[A('word','IP access list number or name','Numéro ou nom.',{ch:[K('in','inbound packets','Sens entrant.',{run:agSet('acin',null)}),K('out','outbound packets','Sens sortant.',{run:agSet('acout',null)})]}),K('in','inbound packets','Sens entrant.',{run:agSet('acin',null)}),K('out','outbound packets','Sens sortant.',{run:agSet('acout',null)})]}),
 K('nat','NAT interface commands','Retire le côté NAT.',{ch:[K('inside','Inside interface for address translation','Plus côté intérieur.',{run:agSet('nat',null)}),K('outside','Outside interface for address translation','Plus côté extérieur.',{run:agSet('nat',null)})]})];
/* NAT : configuration globale */
function poolGo(c,a){const name=String(a[3]),s=ip.n(a[4]),e=ip.n(a[5]),kw=String(a[6]);const p=kw==='netmask'?ip.maskP(a[7]):a[7];
 if(p==null){c.out('%Invalid netmask');c.err='Masque invalide (les bits à 1 doivent être à gauche : 255.255.255.248…).';return}
 if(e<s){c.out('%End address less than starting address');c.err='La dernière adresse du pool doit être plus grande que la première.';return}
 if(ip.net(s,p)!==ip.net(e,p)){c.out('%Start and end addresses on different subnets');c.err='Les deux adresses du pool doivent être dans le même réseau, d’après le masque donné.';return}
 NT.cc(c.d).pools[name]={a:s,b:e,p};changed(c)}
function dynGo(c,a){const acl=String(a[5]),C=NT.cc(c.d),ov=a.includes('overload');let r;
 if(a[6]==='interface')r={acl,ifn:a[8],ov};else r={acl,pool:String(a[7]),ov};
 C.dyn=C.dyn.filter(x=>x.acl!==acl);C.dyn.push(r);changed(c)}
function stGo(c,a){const C=NT.cc(c.d),l=String(a[5]),g=String(a[6]);const o=C.st.find(x=>x.l===l||x.g===g);
 if(o){c.out(`% similar static entry (${o.l} -> ${o.g}) already exists`);c.err='Une traduction statique utilise déjà cette adresse : supprime-la d’abord (no ip nat inside source static …).';return}C.st.push({l,g});changed(c)}
function noDyn(c,a){const C=NT.c(c.d);if(!C)return;const acl=String(a[6]);const go=()=>{C.dyn=C.dyn.filter(x=>x.acl!==acl);NT.clear(c.d);changed(c)};
 if((c.d.natT||[]).length||(c.d.natS||[]).length)c.ask('%Dynamic mapping in use, do you want to delete all entries? [no]: ',v=>{if(/^y/i.test(v))go()});else go()}
function noPool(c,a){const C=NT.c(c.d);if(!C)return;const name=String(a[4]);if(C.dyn.some(x=>x.pool===name)&&((c.d.natT||[]).length||(c.d.natS||[]).length)){c.out(`%Pool ${name} in use, cannot destroy`);c.err='Des traductions utilisent encore ce pool : <code>clear ip nat translation *<\/code> d’abord.';return}delete C.pools[name];changed(c)}
const OVL=go=>K('overload','Overload an address translation','Surcharge = PAT : tous les postes partagent la même adresse publique ; le routeur les distingue par le numéro de port.',{run:go});
const NATKW=K('nat','NAT configuration commands','Traduction d’adresses (NAT) : remplace les adresses privées par une adresse publique pour sortir sur Internet.',{ch:[
 K('inside','Inside address translation','Traduction des adresses du réseau intérieur (privé).',{ch:[K('source','Source address translation','On traduit l’adresse SOURCE des paquets qui sortent.',{ch:[
  K('list','Specify access list describing local addresses','ACL qui dit QUELLES adresses privées peuvent être traduites (souvent une ACL standard, ex. 1).',{ch:[A('word','Access list number or name','Numéro ou nom de l’ACL.',{ch:[
   K('interface','Specify interface for global address','Utilise l’adresse de cette interface (côté Internet).',{ch:RIFSEL(dynGo,false,[OVL(dynGo)])}),
   K('pool','Name pool of global addresses','Prend les adresses publiques dans un pool.',{ch:[A('word','Pool name for global addresses','Nom du pool.',{run:dynGo,ch:[OVL(dynGo)]})]})]})]}),
  K('static','Specify static local->global mapping','NAT statique : une adresse privée ↔ une adresse publique, fixe (pour publier un serveur).',{ch:[A('ip','Inside local IP address','Adresse privée (ex. celle du serveur).',{ch:[A('ip','Inside global IP address','Adresse publique qui la représente.',{run:stGo})]})]})]})]}),
 K('pool','Define pool of addresses','Pool = plage d’adresses publiques que le NAT peut donner.',{ch:[A('word','Pool name','Nom du pool (ex. PUBLIC).',{ch:[A('ip','Start IP address','Première adresse du pool.',{ch:[A('ip','End IP address','Dernière adresse du pool.',{ch:[
  K('netmask','Specify the network mask','Masque du réseau des adresses publiques.',{ch:[A('ip','Network mask','Ex. 255.255.255.248.',{run:poolGo})]}),K('prefix-length','Specify the prefix length','Longueur du préfixe (ex. 29).',{ch:[A('num','Prefix length','1 à 32.',{r:[1,32],run:poolGo})]})]})]})]})]})]});
const NONATKW=K('nat','NAT configuration commands','Retire une règle NAT.',{ch:[
 K('inside','Inside address translation','Intérieur.',{ch:[K('source','Source address translation','Source.',{ch:[
  K('list','Specify access list describing local addresses','Supprime la règle de NAT dynamique / PAT.',{ch:[A('word','Access list number or name','Numéro ou nom.',{run:noDyn,ch:[A('line','','La suite de la règle.',{run:noDyn})]})]}),
  K('static','Specify static local->global mapping','Supprime une traduction statique.',{ch:[A('ip','Inside local IP address','Adresse privée.',{ch:[A('ip','Inside global IP address','Adresse publique.',{run:(c,a)=>{const C=NT.c(c.d);if(C)C.st=C.st.filter(x=>!(x.l===String(a[6])&&x.g===String(a[7])));changed(c)}})]})]})]})]}),
 K('pool','Define pool of addresses','Supprime un pool.',{ch:[A('word','Pool name','Nom.',{run:noPool,ch:[A('line','','La suite.',{run:noPool})]})]})]});
/* affichage et remise à zéro */
const SHACL=fr=>K('access-lists','List access lists',fr,{run:c=>out(c,AC.show(c.d)),ch:[A('word','ACL number or name','Une seule ACL.',{run:(c,a)=>out(c,AC.show(c.d,String(a[a.length-1])))})]});
const SHOWNAT=K('nat','IP NAT information','NAT : traductions en cours et statistiques.',{ch:[K('statistics','Translation statistics','Interfaces inside / outside, nombre de traductions, règles, pool utilisé.',{run:c=>out(c,NT.stats(c.net,c.d))}),
 K('translations','Translation entries','Table de traduction : adresse privée (Inside local) ↔ adresse publique (Inside global), avec le port en PAT.',{run:c=>out(c,NT.show(c.net,c.d)),ch:[K('verbose','Show extra information','Plus de détails.',{run:c=>out(c,NT.show(c.net,c.d))})]})]});
const CLEARNAT=K('nat','Clear NAT','NAT.',{ch:[K('translation','Clear dynamic translation','Efface les traductions dynamiques.',{ch:[K('*','Delete all dynamic translations','Efface toutes les traductions dynamiques (les statiques restent).',{run:c=>NT.clear(c.d)})]})]});
const CLEARACL=K('access-list','Clear access list statistical information','ACL.',{ch:[K('counters','Clear access list counters','Remet à zéro les compteurs « matches » de show access-lists.',{run:c=>{c.d.aclHit={}}})]});
const x9u=L=>srt(graft(graft(L,['show'],[SHACL('Les ACL et leurs lignes, avec le nombre de paquets qui ont correspondu à chaque ligne (matches).')]),['show','ip'],[SHACL('Les ACL IP (comme show access-lists).'),SHOWNAT]));
const x9p=L=>srt(graft(graft(x9u(L),['clear'],[CLEARACL]),['clear','ip'],[CLEARNAT]));
const x9c=L=>srt(graft(graft(graft(graft(L.concat([ACCESSLIST]),['ip'],[IPACL,NATKW]),['no'],[NOACCESSLIST]),['no','ip'],[NOIPACL,NONATKW]),[],[]));
const x9i=L=>srt(graft(graft(L,['ip'],IPX9),['no','ip'],NOIPX9));
const TREESET={sw:{user:x5s(mkU('sw')),priv:x5s(mkP('sw')),config:x5c(C),if:x5i([...IFCMD('if'),IFKW()]),range:x5i([...IFCMD('range'),IFKW()]),svi:[...SVICMD,IFKW()],vlan:VLANCMD,line:LINECMD},
 mls:{user:x5s(ext4u(mkU('mls'))),priv:x5s(ext4p(mkP('mls'))),config:x5c(ext4c(mapC('mls'))),if:x5i([...IFCMD('if'),IFKW()]),range:x5i([...IFCMD('range'),IFKW()]),svi:ext4svi([...SVICMD,IFKW()]),vlan:VLANCMD,line:LINECMD,router:[...mkROUTER('mls')],ospf:mkOSPF('mls'),dhcp:DHCPCMD},
 r:{user:x9u(x5h(ext4u(mkU('r')))),priv:x9p(x5h(ext4p(mkP('r')))),config:x9c(ext4c(mapC('r'))),rif:x9i(x5r(ext4if([...RIFCMD,IFKW_R()]))),subif:x9i(x5r(ext4if([...SUBCMD,IFKW_R()]))),nacls:NACLT('std'),nacle:NACLT('ext'),line:LINECMD,router:[...mkROUTER('r')],ospf:mkOSPF('r'),dhcp:DHCPCMD}};
for(const s in TREESET)for(const k in TREESET[s])TREESET[s][k].sort((a,b)=>(a.k||'~').localeCompare(b.k||'~'));
const TREES=TREESET.sw;

/* ---------- actions ---------- */
function confT(c){enter(c,'config');c.out('Enter configuration commands, one per line.  End with CNTL/Z.')}
function save(c){c.out('Building configuration...');c.d.cfg.start=clone(c.d.cfg.run);c.out('[OK]');c.changed&&c.changed()}
function logout(c){if(c.vty){enter(c,'off',{ifs:null});return}enter(c,'off',{ifs:null});c.out('');c.out(`${c.d.name} con0 is now available`);c.out('');c.out('');c.out('');c.out('');c.out('');c.out('Press RETURN to get started.')}
function reload(c){const go=()=>c.ask('Proceed with reload? [confirm]',v=>{if(v===''||/^y/i.test(v)){c.busy(true);c.net.sch.at(1500,()=>{c.d.role.reload(c.net,c.d);c.d.cli={mode:'off',h:[]};
   [...(KIND(c.d)==='r'?['','System Bootstrap, Version 15.1 (simulation)','Cisco 2911 (simulated) processor','Loading flash0:c2900-simulated.bin...']:['','C'+(KIND(c.d)==='mls'?'3560':'2960')+' Boot Loader (simulation)','Loading flash:/c'+(KIND(c.d)==='mls'?'3560':'2960')+'-simulated.bin...']),'##########################################','','Simulated IOS starting...','',`${c.d.cfg.start?'Configuration loaded from startup-config.':'No startup configuration found : factory defaults.'}`,'','Press RETURN to get started!'].forEach(x=>c.out(x));c.busy(false,{reload:1});c.changed&&c.changed()})}});
 if(modified(c.d)){const q=()=>c.ask('System configuration has been modified. Save? [yes/no]:',v=>{if(/^y(es?)?$/i.test(v)){save(c);go()}else if(/^no?$/i.test(v))go();else{c.out("% Please answer 'yes' or 'no'.");q()}});q()}else go()}
function doCmd(c,line){const cli=c.d.cli,m=cli.mode;cli.mode='priv';const r=execIn(c,TREESET[KIND(c.d)].priv,line,'do ');if(cli.mode==='priv')cli.mode=m;else if(cli.mode!=='off'&&cli.mode!=='user')cli.mode=m;return r}

/* ---------- explications en français ---------- */
const WAY={user:'Ferme la session (exit) puis rouvre-la',priv:'Tape <code>enable<\/code>',config:'Depuis le mode # : <code>configure terminal<\/code>',if:'Depuis (config)# : <code>interface fa0/1<\/code> (le port voulu)',svi:'Depuis (config)# : <code>interface vlan 1<\/code>',vlan:'Depuis (config)# : <code>vlan 10<\/code>',line:'Depuis (config)# : <code>line console 0<\/code> ou <code>line vty 0 15<\/code>',rif:'Depuis (config)# : <code>interface g0/0<\/code> (ou s0/0/0)',subif:'Depuis (config)# : <code>interface g0/0.10<\/code> (port + point + numéro)',router:'Depuis (config)# : <code>router rip<\/code>',ospf:'Depuis (config)# : <code>router ospf 1<\/code>',dhcp:'Depuis (config)# : <code>ip dhcp pool NOM<\/code>',nacls:'Depuis (config)# : <code>ip access-list standard NOM<\/code>',nacle:'Depuis (config)# : <code>ip access-list extended NOM<\/code>'};
const LATER=[];
function lev(a,b){const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
function explain(c,line,T,r){const cli=c.d.cli,m=cli.mode,TS=TREESET[KIND(c.d)],esc=s=>String(s).replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
 for(const[re,msg]of LATER)if(re.test(line.trim()))return msg;
 if(r.err==='ambiguous')return`Plusieurs commandes commencent par « <b>${esc(T[r.i].w)}<\/b> » : ${r.cands.map(x=>'<code>'+x+'<\/code>').join(', ')}. Tape une ou deux lettres de plus.`;
 if(r.err==='incomplete'){const ch=(r.node&&r.node.ch||[]).map(LBL).slice(0,8);return`Il manque la suite de la commande. Ajoute un espace et <code>?<\/code> pour voir ce qui est attendu${ch.length?' : '+ch.map(x=>'<code>'+esc(x)+'<\/code>').join(', '):''}.`}
 /* la commande existe-t-elle dans un autre mode ? */
 const order=['priv','config','if','rif','subif','router','eigrp','vlan','line','svi','nacls','nacle','user'];
 for(const k of order){if(k===m||!TS[k])continue;const t=walk(c,TS[k],T);if(t.ok){
   if(m!=='user'&&m!=='priv'&&k==='priv')return`<code>${esc(line.trim())}<\/code> se tape en mode privilégié (#). En configuration, ajoute <b>do<\/b> devant : <code>do ${esc(line.trim())}<\/code>.`;
   return`Cette commande existe, mais en <b>${MODES[k].nom}<\/b> (invite <code>${MODES[k].p}<\/code>). Tu es en ${MODES[m].nom} (<code>${MODES[m].p}<\/code>). ${WAY[k]}.`}}
 const other=KIND(c.d)==='r'?[['sw','un switch'],['mls','un switch multicouche']]:[...(KIND(c.d)==='sw'?[['mls','un switch multicouche (Switch N3)']]:[]),['r','un routeur']];
 for(const[o,nom]of other)for(const k of order){const tr=TREESET[o][k];if(!tr||(TS[k]&&walk(c,TS[k],T).ok))continue;if(walk(c,tr,T).ok)return`Cette commande n’existe pas sur cet appareil : elle se tape sur <b>${nom}<\/b> (en ${MODES[k].nom}).`+(o==='mls'&&/routing|route|rip/.test(line)?' Un switch de niveau 2 (2960) ne route pas ; prends un « Switch N3 » ou un routeur.':'')}
 const bad=T[r.i];if(!bad)return'';const lv=r.level||[];
 const num=lv.find(n=>n.t==='num');if(num&&/^\d+$/.test(bad.w))return`Valeur hors limites : ici il faut un nombre entre ${num.r[0]} et ${num.r[1]}.`;
 if(lv.some(n=>n.t==='ip'))return`« ${esc(bad.w)} » n’est pas une adresse IP valide (4 nombres de 0 à 255 séparés par des points).`;
 if(lv.some(n=>n.t==='slot'))return KIND(c.d)==='r'?`L’interface « ${esc(bad.w)} » n’existe pas sur ce routeur : GigabitEthernet 0/0 à 0/2, Serial 0/0/0 et 0/0/1 (sous-interface : g0/0.10).`:`Le port « ${esc(bad.w)} » n’existe pas sur ce switch : FastEthernet 0/1 à 0/24, GigabitEthernet 0/1 et 0/2.`;
 if(lv.some(n=>n.t==='range'))return'Plage de ports mal écrite. Exemple : <code>interface range fa0/1 - 10<\/code> ou <code>interface range fa0/1 - 5 , fa0/10<\/code>.';
 if(lv.some(n=>n.t==='vlist'))return'Liste de VLAN mal écrite : un numéro de 1 à 4094, ou une liste comme <code>10,20<\/code> ou <code>10-20<\/code>.';
 const kws=lv.filter(n=>n.t==='kw').map(n=>n.k);const best=kws.map(k=>[k,lev(bad.w.toLowerCase(),k.toLowerCase().slice(0,Math.max(bad.w.length,3)))]).sort((a,b)=>a[1]-b[1])[0];
 const before=line.slice(0,bad.at).trim();
 return`Le mot « <b>${esc(bad.w)}<\/b> » n’est pas accepté à cet endroit${r.i===0?` en ${MODES[m].nom}`:''}.${best&&best[1]<=2?` Voulais-tu dire <code>${esc(best[0])}<\/code> ?`:''} Tape <code>${esc(before?before+' ':'')}?<\/code> pour voir les choix possibles.`}

/* ---------- exécution d'une ligne ---------- */
function execIn(c,roots,line,pre=''){const T=tokens(line);c.line=line;if(!T.length)return{ok:1};
 const r=walk(c,roots,T);
 if(r.ok){c.err=null;r.node.run(c,r.args,r);if(c.err){const e=c.err;c.err=null;c.out('');return{err:'sem',fr:e}}const fr=r.node.fr;return{ok:1,fr,node:r.node}}
 const cli=c.d.cli;
 /* en sous-mode de configuration, IOS essaie aussi la commande en configuration globale */
 if(['if','range','svi','vlan','line','rif','subif','router','nacls','nacle','ospf','dhcp','eigrp'].includes(cli.mode)&&!pre){const r2=walk(c,TREESET[KIND(c.d)].config,T);if(r2.ok){const keep=cli.mode;enter(c,'config',{ifs:null,vl:null,ln:null});r2.node.run(c,r2.args,r2);return{ok:1,fr:r2.node.fr+` <i>(commande de configuration globale : tu as quitté le mode ${MODES[keep].nom})<\/i>`}}}
 const pl=pre.length+promptOf(c.d).length;
 if(r.err==='ambiguous')c.out(`% Ambiguous command:  "${line.trim()}"`);
 else if(r.err==='incomplete')c.out('% Incomplete command.');
 else if(r.i===0&&T.length===1&&(cli.mode==='user'||cli.mode==='priv')&&!pre){c.out(`Translating "${T[0].w}"`+(run(c).dl?'...domain server (255.255.255.255)':''));c.out('% Unknown command or computer name, or unable to find computer address')}
 else{c.out(' '.repeat(pl+T[r.i].at)+'^');c.out("% Invalid input detected at '^' marker.")}
 c.out('');return{err:r.err,fr:explain(c,line,T,r)}}
function promptOf(d){const m=d.cli?d.cli.mode:'off';return m==='off'?'':d.name+MODES[m].p}
function treeOf(d){return TREESET[KIND(d)][d.cli.mode]||[]}
function ensure(d){if(!d.cli)d.cli={mode:'off',h:[]};return d.cli}

const IOS={MODES,TREES,tokens,walk,
 prompt:promptOf,
 exec(c,line){const d=c.d,cli=ensure(d);
  if(cli.mode==='off'){const R=run(c);const go=()=>{enter(c,'user');if(R.motd)c.out(R.motd)};c.out('');
   if(R.con.login&&R.con.pw){c.out('User Access Verification');c.out('');let n=0;const q=()=>c.ask('Password:',v=>{if(v===R.con.pw)go();else if(++n<3)q();else{c.out('% Bad passwords');}},{pw:1});q()}else go();return{ok:1,fr:'Session ouverte en <b>mode utilisateur<\/b> (<code>&gt;<\/code>). Tape <code>enable<\/code> pour passer en mode privilégié.'}}
  if(line.trim()){cli.h=cli.h||[];cli.h.push(line.trim());if(cli.h.length>50)cli.h.shift()}
  return execIn(c,treeOf(d),line)},
 /* aide « ? » : renvoie {lines (texte IOS), fr:[[mot, explication]]} */
 help(c,line){const d=c.d;ensure(d);if(d.cli.mode==='off')return{lines:[],fr:[]};c.line=line;const T=tokens(line),space=!line.length||/\s$/.test(line);
  let level=treeOf(d),node=null;const done=space?T:T.slice(0,-1);
  if(done.length){const r=walk(c,level,done);if(r.err==='invalid'||r.err==='ambiguous'||r.err==='empty'){return{lines:[' '.repeat(promptOf(d).length+done[r.i].at)+'^',"% Invalid input detected at '^' marker."],fr:[],err:1}}
   node=r.node;level=node.ch||[];if(r.node.t==='line'||r.node.t==='range')level=[]}
  if(!space){const part=T[T.length-1].w.toLowerCase();const L=level.filter(n=>n.t==='kw'&&n.k.toLowerCase().startsWith(part));
   if(!L.length)return{lines:['% Unrecognized command'],fr:[]};return{lines:[L.map(n=>n.k).join('  ')],fr:L.map(n=>[n.k,n.fr])}}
  const L=level.map(n=>[LBL(n),n.en,n.fr]);if(node&&node.run)L.push(['<cr>','','Tu peux valider la commande telle quelle (touche Entrée).']);if(node&&(node.t==='line'))L.unshift([LBL(node),node.en,node.fr]);
  const w=Math.max(10,...L.map(x=>x[0].length))+2;return{lines:L.map(x=>'  '+x[0].padEnd(w)+x[1]),fr:L.map(x=>[x[0],x[2]])}},
 /* Tab : complète le dernier mot s'il n'y a qu'une possibilité */
 complete(c,line){const d=c.d;ensure(d);if(!line||/\s$/.test(line))return line;c.line=line;const T=tokens(line);let level=treeOf(d);
  if(T.length>1){const r=walk(c,level,T.slice(0,-1));if(!r.node||r.err&&r.err!=='incomplete'&&!r.ok)return line;level=r.node.ch||[]}
  const last=T[T.length-1],L=level.filter(n=>n.t==='kw'&&n.k.toLowerCase().startsWith(last.w.toLowerCase()));
  if(L.length!==1)return line;return line.slice(0,last.at)+L[0].k+' '},
 state(d){ensure(d);return{mode:d.cli.mode,...MODES[d.cli.mode]}},
 showRun,buildCfg,t7
};
IOS.H=H;IOS._={showRun,buildCfg,sVlanBrief,K,A,graft,srt,run,enter,changed,lineCfg,eachIf,TREESET,KIND,ensure,execIn,IFSEL,RIFSEL,EXITEND,rset,WAY,routingOn};
S.IOS=IOS;
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 13 : accès à distance (Telnet, SSH) et port-security. Code original.
   Hors cours (sauf Telnet et la ligne vty, vus dans les fiches switch / routeur) : commandes et messages vérifiés sur la documentation Cisco
   (Security Command Reference « crypto key generate rsa », guides Port Security) et recoupés avec des sources reconnues.
   - IOS : ip domain-name, crypto key generate rsa [general-keys] [modulus N], crypto key zeroize rsa, ip ssh version / time-out /
     authentication-retries, username … [privilege N] secret|password, line vty : login local, transport input, access-class N in ;
     show ip ssh, show ssh ; switch : switchport port-security [maximum | mac-address [sticky] | violation], show port-security [interface | address].
   - PC : telnet A.B.C.D, ssh -l utilisateur A.B.C.D (ou ssh utilisateur@A.B.C.D) → vraie session : les commandes tapées partent vers l'appareil distant.
   - Écoute TCP : 23 (Telnet) et 22 (SSH) sur routeurs et switchs, selon transport input, access-class et les clés RSA. */
(function(G){
const S=G.SIMU;if(!S||!S.IOS||!S.IOS._||!S.TCP)return;
const {ip,ROLES,L3,BC}=S;const SW=ROLES.switch,RTR=ROLES.router;const IOS=S.IOS,{K,A,graft,srt,run,enter,changed,lineCfg,eachIf,TREESET,KIND,ensure,IFSEL}=IOS._;
const ACL=S.ACL;

/* ---------- configuration : stockage ---------- */
/* run.dom = nom de domaine ; run.users = {nom:{pw, sec, priv}} ; run.ssh = {key: bits, v, to, rt} ; vty : login 'local', tin (transport input), acl */
const ssh=R=>R.ssh||(R.ssh={key:0});
const dflt=R=>/^(Router|Switch)$/i.test(R.host);
const tin=V=>V.tin||'all';
const allows=(V,p)=>{const t=tin(V);return t==='all'||t.split(' ').includes(p)};
const sshOn=R=>!!(R.ssh&&R.ssh.key>=360);
const sshVer=R=>R.ssh&&R.ssh.v===2?'2.0':R.ssh&&R.ssh.v===1?'1.5':'1.99';

/* ---------- écoute TCP ---------- */
function listen(net,d,dp,P){if(dp!==23&&dp!==22)return false;const R=d.cfg.run,V=R.vty||{};
 if(V.acl&&ACL&&!ACL.ok(d,V.acl,{src:P.src,dst:P.dst,pr:'tcp',sp:P.tcp&&P.tcp.sp,dp}))return false;
 if(dp===23)return allows(V,'telnet');return allows(V,'ssh')&&sshOn(R)}
for(const r of [SW,RTR]){const o=r.listen;r.listen=function(net,d,dp,P){return listen(net,d,dp,P)||(o?o.call(this,net,d,dp,P):false)}}

/* ---------- session distante depuis un PC ---------- */
const owner=(n,a)=>{for(const d of Object.values(n.devs)){if(d.role===ROLES.host)continue;if(L3.mine(n,d,a))return d}return null};
function withCli(D,s,fn){const keep=D.cli;D.cli=s.cli;try{return fn()}finally{s.cli=D.cli;D.cli=keep}}
const REM={
 on:d=>!!d.rs,
 prompt(n,d){const s=d.rs;if(!s)return null;if(s.ask)return s.ask.p;const D=n.devs[s.id];if(!D)return'';return withCli(D,s,()=>IOS.prompt(D))},
 pw:d=>!!(d.rs&&d.rs.ask&&d.rs.ask.pw),
 close(n,d,out,msg){const s=d.rs;d.rs=null;if(out)out(msg||(s&&s.kind==='ssh'?`Connection to ${s.dst} closed.`:'\nConnection to host lost.'))},
 open(n,d,kind,args,out,end){const fin=()=>end&&end();let user=null,host=null;
  if(kind==='ssh'){for(let i=0;i<args.length;i++){if(args[i]==='-l'){user=args[++i];continue}if(/^-/.test(args[i]))continue;host=args[i]}
   if(host&&host.includes('@')){[user,host]=host.split('@')}
   if(!host){out('usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-l login_name] [-p port] destination [command]');fin();return}}
  else{host=args[0];if(!host){out('Usage: telnet [-a][-e escape char][-f log file][-l user][-t term][host [port]]');fin();return}}
  const dst=ip.n(host);if(dst==null){out(kind==='ssh'?`ssh: Could not resolve hostname ${host.toLowerCase()}: No such host is known.`:`Connecting To ${host}...Could not open connection to the host, on port 23: Connect failed`);fin();return}
  const port=kind==='ssh'?22:23;if(kind==='telnet')out(`Connecting To ${host}...`);
  S.TCP.connect(n,d,dst,port,r=>{
   if(!r||!r.ok){out(kind==='ssh'?`ssh: connect to host ${host} port 22: ${r&&r.rst?'Connection refused':'Connection timed out'}`:`Could not open connection to the host, on port 23: Connect failed`);fin();return}
   const D=owner(n,dst);if(!D){out(kind==='ssh'?`ssh: connect to host ${host} port 22: Connection refused`:'Could not open connection to the host, on port 23: Connect failed');fin();return}
   const s=d.rs={id:D.id,kind,dst:host,user:user||'user',cli:{mode:'off',h:[]},ask:null,o:out};
   s.ctx={net:n,d:D,vty:1,out:x=>s.o(String(x)),ask:(p,cb,o)=>{s.ask={p,cb,pw:o&&o.pw}},busy:b=>{s.busy=b;if(!b&&s.end){const e=s.end;s.end=null;e()}},changed:()=>{}};
   this.auth(n,d,D,s,out);fin()})},
 auth(n,d,D,s,out){const R=D.cfg.run,V=R.vty||{},ok=()=>{(d.remOk=d.remOk||{})[s.dst+'|'+s.kind]=n.t;withCli(D,s,()=>{ensure(D);enter(s.ctx,'user')});if(R.motd&&s.kind==='ssh')out(R.motd)};
  if(s.kind==='telnet'){out('');if(R.motd)out(R.motd);
   if(V.login==='local'){out('');out('User Access Verification');out('');let k=0;const q=()=>{s.ask={p:'Username: ',cb:u=>{s.ask={p:'Password: ',pw:1,cb:pw=>{const U=(R.users||{})[u];if(U&&U.pw===pw){ok();return}out('% Login invalid');out('');if(++k<3)q();else this.close(n,d,out)}}}}};q();return}
   if(V.login){if(!V.pw){out('');out('Password required, but none set');this.close(n,d,out);return}
    out('');out('User Access Verification');out('');let k=0;const q=()=>{s.ask={p:'Password: ',pw:1,cb:pw=>{if(pw===V.pw){ok();return}if(++k<3)q();else{out('% Bad passwords');this.close(n,d,out)}}}};q();return}
   ok();return}
  /* SSH : demande de confiance la 1re fois, puis mot de passe du compte local */
  const go=()=>{let k=0;const tries=R.ssh&&R.ssh.rt!=null?R.ssh.rt:3;const q=()=>{s.ask={p:'Password: ',pw:1,cb:pw=>{const U=(R.users||{})[s.user];if(V.login==='local'&&U&&U.pw===pw){ok();return}
    if(++k<Math.max(1,tries))q();else{this.close(n,d,out,`${s.user}@${s.dst}: Permission denied (password).`)}}}};q()};
  d.known=d.known||{};if(d.known[s.dst+'|'+D.id]){go();return}
  out(`The authenticity of host '${s.dst} (${s.dst})' can't be established.`);out(`RSA key fingerprint is SHA256:${fp(D)}.`);
  s.ask={p:'Are you sure you want to continue connecting (yes/no/[fingerprint])? ',cb:v=>{if(/^yes$/i.test(v.trim())){d.known[s.dst+'|'+D.id]=1;out(`Warning: Permanently added '${s.dst}' (RSA) to the list of known hosts.`);go()}else{this.close(n,d,out,'Host key verification failed.')}}}},
 /* une ligne tapée dans la session */
 line(n,d,line,out,end){const s=d.rs,D=n.devs[s.id];s.o=out;const fin=()=>end&&end();
  if(!D){this.close(n,d,out);fin();return}
  if(s.ask){const a=s.ask;s.ask=null;withCli(D,s,()=>a.cb(line));this.after(n,d,s,D,out);fin();return}
  s.busy=false;withCli(D,s,()=>{IOS.exec(s.ctx,line)});
  this.after(n,d,s,D,out);if(s.busy&&d.rs){s.end=fin;return}fin()},
 after(n,d,s,D,out){if(!d.rs)return;if(s.cli.mode==='off'&&!s.ask)this.close(n,d,out)}
};
const fp=D=>{let h=0;for(const ch of D.id+D.name)h=(h*31+ch.charCodeAt(0))>>>0;let x='';for(let i=0;i<43;i++){h=(h*1103515245+12345)>>>0;x+='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'[h>>>26]}return x};
S.REMOTE=REM;

/* ---------- port-security (switchs) ---------- */
/* config : run.ifs[p].ps = {on, max, viol:'shutdown'|'restrict'|'protect', sticky, macs:[{m, v, sk}]} ; mémoire : d.psd[p] (apprises), d.psv[p] (violations), d.psl[p] (dernière adresse) */
const psOf=(d,p,mk)=>{const R=d.cfg.run.ifs;if(!R[p]){if(!mk)return null;R[p]={}}const o=R[p];if(!o.ps){if(!mk)return null;o.ps={on:false,max:1,viol:'shutdown',sticky:false,macs:[]}}return o.ps};
function psCheck(net,d,inp,f,v){const c=psOf(d,inp);if(!c||!c.on||f.src===BC)return true;const m=f.src;d.psd=d.psd||{};const dyn=d.psd[inp]||(d.psd[inp]=[]);
 const all=c.macs.concat(dyn);if(all.some(x=>x.m===m))return true;
 if(all.length<(c.max||1)){if(c.sticky){c.macs.push({m,v,sk:1});if(c.sticky)net.log('mac',d.id,`${d.name} ${inp} : adresse ${m} retenue (sticky) par port-security`)}else dyn.push({m,v});return true}
 d.psv=d.psv||{};d.psv[inp]=(d.psv[inp]||0)+1;d.psl=d.psl||{};d.psl[inp]=m+':'+v;
 if(c.viol==='protect'){net.log('mac',d.id,`${d.name} ${inp} : trame de ${m} jetée (port-security protect)`);return false}
 if(c.viol==='restrict'){net.con(d.id,`%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${m} on port ${S.portLong(inp)}.`);net.log('mac',d.id,`${d.name} ${inp} : trame de ${m} jetée (port-security restrict)`);return false}
 (d.errd=d.errd||{})[inp]='psecure-violation';
 net.con(d.id,`%PM-4-ERR_DISABLE: psecure-violation error detected on ${inp}, putting ${inp} in err-disable state`);
 net.con(d.id,`%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${m} on port ${S.portLong(inp)}.`);
 net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${S.portLong(inp)}, changed state to down`);net.con(d.id,`%LINK-3-UPDOWN: Interface ${S.portLong(inp)}, changed state to down`);
 net.log('mac',d.id,`${d.name} coupe ${inp} : port-security a vu une adresse MAC de trop (${m})`);net.sch.at(1,()=>net.refresh());return false}
{const f0=SW.fwd;SW.fwd=function(net,d,inp,f,v){if(inp!=='CPU'&&!psCheck(net,d,inp,f,v))return;return f0.call(this,net,d,inp,f,v)};
 const l0=SW.linkChange;SW.linkChange=function(net,d,p,up){if(!up&&d.psd)delete d.psd[p];return l0?l0.call(this,net,d,p,up):undefined};
 const r0=SW.reload;SW.reload=function(net,d){d.psd={};d.psv={};d.psl={};return r0.call(this,net,d)}}
S.PSEC={check:psCheck,of:psOf};

/* ---------- running-config ---------- */
IOS.H.glob.push(R=>{const L=[];for(const[u,U]of Object.entries(R.users||{}))L.push(`username ${u}${U.priv!=null?' privilege '+U.priv:''} ${U.sec?'secret 5 $1$mERr$'+hash(U.pw):'password '+(R.spe?'7 '+t7(U.pw):U.pw)}`);if(L.length)L.push('!');
 const X=[];if(R.ssh&&R.ssh.v)X.push('ip ssh version '+R.ssh.v);if(R.ssh&&R.ssh.to)X.push('ip ssh time-out '+R.ssh.to);if(R.ssh&&R.ssh.rt!=null)X.push('ip ssh authentication-retries '+R.ssh.rt);if(R.dom)X.push('ip domain-name '+R.dom);if(X.length)X.push('!');return L.concat(X)});
IOS.H.line0.push(o=>o.acl?[' access-class '+o.acl+' in']:[]);
IOS.H.line.push(o=>o.tin&&o.tin!=='all'?[' transport input '+o.tin]:[]);
IOS.H.swif.push(c=>{const P=c.ps;if(!P)return[];const L=[];if(P.on)L.push(' switchport port-security');if((P.max||1)!==1)L.push(' switchport port-security maximum '+P.max);if(P.viol&&P.viol!=='shutdown')L.push(' switchport port-security violation '+P.viol);
 if(P.sticky)L.push(' switchport port-security mac-address sticky');P.macs.forEach(x=>L.push(' switchport port-security mac-address '+(x.sk?'sticky ':'')+x.m));return L});
const hash=s=>{let h=5381;for(const ch of String(s))h=((h*33)^ch.charCodeAt(0))>>>0;return h.toString(36).padStart(7,'0').slice(0,7)+'/'+(h%97).toString(36)};
const t7=s=>{const k='dsfd;kfoA,.iyewrkldJKD';let o='08';for(let i=0;i<s.length;i++)o+=((s.charCodeAt(i)^k.charCodeAt((8+i)%k.length))&255).toString(16).toUpperCase().padStart(2,'0');return o};

/* ---------- commandes IOS ---------- */
const askYN=(c,p,fn)=>{const q=()=>c.ask(p,v=>{if(/^y(es?)?$/i.test(v.trim()))fn(true);else if(/^no?$/i.test(v.trim()))fn(false);else{c.out("% Please answer 'yes' or 'no'.");q()}});q()};
function genKey(c,bits){const R=run(c);if(dflt(R)){c.out(`% Please define a hostname other than ${R.host}.`);c.err='Il faut d’abord donner un nom à l’appareil (<code>hostname R1<\/code>) : il sert à nommer la clé.';return}
 if(!R.dom){c.out('% Please define a domain-name first.');c.err='Il faut d’abord un nom de domaine : <code>ip domain-name tssr.lan<\/code>. Il sert, avec le hostname, à nommer la clé RSA.';return}
 const name=`${R.host}.${R.dom}`;
 const make=b=>{if(!(b>=360&&b<=4096)){c.out('% Key modulus size must be between 360 and 4096 bits');return}const had=sshOn(R);ssh(R).key=b;
  c.out(`% Generating ${b} bit RSA keys, keys will be non-exportable...`);c.out('[OK] (elapsed time was 1 seconds)');c.out('');if(!had)c.out(`%SSH-5-ENABLED: SSH ${sshVer(R)} has been enabled`);
  if(b<768&&R.ssh.v===2)c.out('% SSH version 2 requires a key of at least 768 bits.');changed(c)};
 const ask=()=>{c.out(`The name for the keys will be: ${name}`);if(bits){make(bits);return}c.out('Choose the size of the key modulus in the range of 360 to 4096 for your');c.out('  General Purpose Keys. Choosing a key modulus greater than 512 may take');c.out('  a few minutes.');c.out('');
  c.ask('How many bits in the modulus [512]: ',v=>{v=v.trim();make(v===''?512:+v)})};
 if(sshOn(R)){c.out(`% You already have RSA keys defined named ${name}.`);askYN(c,'% Do you really want to replace them? [yes/no]: ',y=>{if(y)ask()});return}ask()}
const MOD=g=>[K('modulus','Provide number of modulus bits on the command line','Taille de la clé en bits (1024 ou plus conseillé ; 768 minimum pour SSH version 2).',{ch:[A('num','size of the key modulus [360-4096]','Ex. 1024.',{r:[360,4096],run:(c,a)=>genKey(c,+a[a.length-1])})]})];
const CRYPTO=K('crypto','Encryption module','Chiffrement : génère les clés RSA nécessaires à SSH.',{ch:[K('key','Long term key operations','Clés.',{ch:[
 K('generate','Generate new keys','Crée une paire de clés.',{ch:[K('rsa','Generate RSA keys','Clé RSA : sans elle, pas de serveur SSH.',{run:c=>genKey(c),ch:[...MOD(),K('general-keys','Generate a general purpose RSA key pair for signing and encryption','Clé à usage général (celle par défaut).',{run:c=>genKey(c),ch:MOD()})]})]}),
 K('zeroize','Remove keys','Efface les clés.',{ch:[K('rsa','Remove RSA keys','Efface les clés RSA : SSH s’arrête.',{run:c=>{const R=run(c);if(!sshOn(R)){c.out('% No Signature RSA Keys found in configuration.');return}c.out('% All RSA keys will be removed.');c.out('% All router certs issued using these keys will also be removed.');
  askYN(c,'Do you really want to remove these keys? [yes/no]: ',y=>{if(y){R.ssh.key=0;c.out(`%SSH-5-DISABLED: SSH ${sshVer(R)} has been disabled`);changed(c)}})}})]})]})]});
const IPSSH=K('ssh','Configure ssh options','Réglages du serveur SSH.',{ch:[
 K('version','Specify protocol version supported','Version de SSH acceptée (2 = la sûre).',{ch:[A('num','Protocol version','1 ou 2.',{r:[1,2],run:(c,a)=>{const R=run(c),v=+a[a.length-1];if(!sshOn(R))c.out('Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).');else if(v===2&&R.ssh.key<768){c.out('Please create RSA keys (of atleast 768 bits size) to enable SSH v2.');return}ssh(R).v=v;changed(c)}})]}),
 K('time-out','Specify SSH time-out interval','Temps laissé pour se connecter (secondes).',{ch:[A('num','SSH time-out interval (secs)','1 à 120.',{r:[1,120],run:(c,a)=>{ssh(run(c)).to=+a[a.length-1]}})]}),
 K('authentication-retries','Specify number of authentication retries','Nombre d’essais de mot de passe.',{ch:[A('num','Number of authentication retries','0 à 5.',{r:[0,5],run:(c,a)=>{ssh(run(c)).rt=+a[a.length-1]}})]})]});
const NOIPSSH=K('ssh','Configure ssh options','Réglages SSH.',{ch:[K('version','Specify protocol version supported','Revient aux versions 1 et 2 (1.99).',{run:c=>{const R=run(c);if(R.ssh)delete R.ssh.v}}),K('time-out','Specify SSH time-out interval','Délai par défaut (120 s).',{run:c=>{const R=run(c);if(R.ssh)delete R.ssh.to}}),K('authentication-retries','Specify number of authentication retries','Essais par défaut (3).',{run:c=>{const R=run(c);if(R.ssh)delete R.ssh.rt}})]});
const DOMAIN=K('domain-name','Define the default domain name','Nom de domaine de l’appareil (ex. tssr.lan) : obligatoire pour créer la clé RSA de SSH.',{ch:[A('word','Default domain name','Le nom.',{run:(c,a)=>{run(c).dom=a[a.length-1];changed(c)}})]});
const DOMAIN2=K('domain','IP DNS Resolver','Nom de domaine.',{ch:[K('name','Define the default domain name','Nom de domaine (même chose que ip domain-name).',{ch:[A('word','Default domain name','Le nom.',{run:(c,a)=>{run(c).dom=a[a.length-1];changed(c)}})]})]});
const NODOMAIN=K('domain-name','Define the default domain name','Retire le nom de domaine.',{run:c=>{delete run(c).dom;changed(c)},ch:[A('word','Default domain name','Le nom.',{run:c=>{delete run(c).dom;changed(c)}})]});
const USERPW=(pre)=>[K('secret','Specify the secret for the user','Mot de passe chiffré (recommandé).',{ch:[A('line','The UNENCRYPTED (cleartext) user secret','Le mot de passe.',{run:(c,a)=>setUser(c,a,pre,true)})]}),
 K('password','Specify the password for the user','Mot de passe en clair (moins sûr).',{ch:[A('line','The UNENCRYPTED (cleartext) user password','Le mot de passe.',{run:(c,a)=>setUser(c,a,pre,false)})]})];
function setUser(c,a,pre,sec){const R=run(c),u=a[1],pv=pre?+a[3]:null,pw=a[a.length-1];R.users=R.users||{};R.users[u]={pw,sec};if(pv!=null)R.users[u].priv=pv;changed(c)}
const USERNAME=K('username','Establish User Name Authentication','Crée un compte local (nom + mot de passe) : utilisé par « login local » (Telnet / SSH).',{ch:[A('word','User name','Nom du compte.',{ch:[...USERPW(false),
 K('privilege','Set user privilege level','Niveau de droits (15 = arrive directement en mode privilégié #).',{ch:[A('num','User privilege level','0 à 15.',{r:[0,15],ch:USERPW(true)})]})]})]});
const NOUSER=K('username','Establish User Name Authentication','Supprime un compte local.',{ch:[A('word','User name','Nom.',{run:(c,a)=>{const R=run(c);if(R.users)delete R.users[a[2]];changed(c)}})]});
/* ligne vty */
const TIN=['all','none','ssh','telnet'];
const tinGo=(c,a)=>{const w=a.slice(2).map(x=>String(x).toLowerCase());let v=w.includes('all')?'all':w.includes('none')?'none':[...new Set(w)].sort((x,y)=>x==='telnet'?-1:1).join(' ');lineCfg(c).tin=v==='telnet ssh'||v==='ssh telnet'?'telnet ssh':v;changed(c)};
const tinNode=(k,fr,rest)=>K(k,{all:'All protocols',none:'No protocols',ssh:'TCP/IP SSH protocol',telnet:'TCP/IP Telnet protocol'}[k],fr,{run:tinGo,ch:rest});
const TRANSPORT=K('transport','Define transport protocols for line','Protocoles acceptés pour se connecter à distance.',{ch:[K('input','Define which protocols to use when connecting to the terminal server','Ce qui est accepté en entrée.',{ch:[
 tinNode('all','Telnet et SSH.'),tinNode('none','Aucun accès à distance.'),tinNode('ssh','SSH seulement (chiffré : le bon choix).',[tinNode('telnet','Et Telnet.')]),tinNode('telnet','Telnet seulement (en clair).',[tinNode('ssh','Et SSH.')])]})]});
const LOGINL=K('local','Local password checking','Vérifie avec les comptes « username » de l’appareil (obligatoire pour SSH).',{run:c=>{lineCfg(c).login='local';changed(c)}});
const ACLASS=K('access-class','Filter connections based on an IP access list','Applique une ACL standard aux connexions à distance (qui a le droit de se connecter).',{ch:[A('num','IP access list','Numéro de l’ACL.',{r:[1,2699],ch:[K('in','Filter incoming connections','Connexions entrantes.',{run:(c,a)=>{lineCfg(c).acl=String(a[1]);changed(c)}}),K('out','Filter outgoing connections','Connexions sortantes (depuis l’appareil).',{run:()=>{}})]})]});
const NOLINE=[K('transport','Define transport protocols for line','Revient au défaut (tout accepté).',{ch:[K('input','Define which protocols to use when connecting to the terminal server','Entrée.',{run:c=>{delete lineCfg(c).tin;changed(c)}})]}),
 K('access-class','Filter connections based on an IP access list','Retire le filtre.',{run:c=>{delete lineCfg(c).acl},ch:[A('num','IP access list','Numéro.',{r:[1,2699],run:c=>{delete lineCfg(c).acl},ch:[K('in','Filter incoming connections','Entrée.',{run:c=>{delete lineCfg(c).acl}})]})]})];
/* port-security */
const psDo=(c,fn)=>{let bad=false;eachIf(c,p=>{const md=SW.ifc(c.d,p).mode;if(md!=='access'&&md!=='trunk'){if(!bad)c.out(`Command rejected: ${S.portLong(p)} is a dynamic port.`);bad=true;c.err='Port-security ne marche que sur un port fixé : tape d’abord <code>switchport mode access<\/code>.';return}fn(psOf(c.d,p,true),p)});if(!bad)changed(c)};
const PSEC=K('port-security','Security related command','Port-security : limite les adresses MAC autorisées sur le port.',{run:c=>psDo(c,P=>{P.on=true}),ch:[
 K('maximum','Max secure addresses','Nombre maximum d’adresses MAC sur le port.',{ch:[A('num','Maximum addresses','1 à 132.',{r:[1,132],run:(c,a)=>psDo(c,P=>{P.max=+a[a.length-1]})})]}),
 K('mac-address','Secure mac address','Adresse MAC autorisée, ou apprentissage « sticky ».',{ch:[K('sticky','Configure dynamic secure addresses as sticky','Retient les adresses apprises dans la configuration.',{run:c=>psDo(c,P=>{P.sticky=true}),ch:[A('word','48 bit mac address','Adresse MAC (H.H.H).',{run:(c,a)=>psMac(c,a[a.length-1],1)})]}),
  A('word','48 bit mac address','Adresse MAC autorisée (H.H.H, ex. 0001.6377.1234).',{run:(c,a)=>psMac(c,a[a.length-1],0)})]}),
 K('violation','Security violation mode','Que faire quand une adresse en trop arrive.',{ch:[K('protect','Security violation protect mode','Jette les trames en trop, sans rien signaler.',{run:c=>psDo(c,P=>{P.viol='protect'})}),K('restrict','Security violation restrict mode','Jette, compte et signale (message).',{run:c=>psDo(c,P=>{P.viol='restrict'})}),K('shutdown','Security violation shutdown mode','Coupe le port (err-disabled) : défaut.',{run:c=>psDo(c,P=>{P.viol='shutdown'})})]})]});
function psMac(c,m,sk){if(!/^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(m)){c.out("% Invalid input detected at '^' marker.");c.err='Adresse MAC au format Cisco : trois groupes de 4 chiffres hexadécimaux séparés par des points (ex. 0001.6377.1234).';return}
 psDo(c,(P,p)=>{m=m.toLowerCase();if(!P.macs.some(x=>x.m===m))P.macs.push({m,v:SW.ifc(c.d,p).av,sk:sk?1:0})})}
const NOPSEC=K('port-security','Security related command','Désactive ou annule un réglage de port-security.',{run:c=>psDo(c,P=>{P.on=false}),ch:[
 K('maximum','Max secure addresses','Revient à 1.',{run:c=>psDo(c,P=>{P.max=1}),ch:[A('num','Maximum addresses','Valeur.',{r:[1,132],run:c=>psDo(c,P=>{P.max=1})})]}),
 K('mac-address','Secure mac address','Retire une adresse ou le mode sticky.',{ch:[K('sticky','Configure dynamic secure addresses as sticky','Arrête sticky (les adresses retenues deviennent dynamiques).',{run:c=>psDo(c,P=>{P.sticky=false;P.macs=P.macs.filter(x=>!x.sk)}),ch:[A('word','48 bit mac address','Adresse.',{run:(c,a)=>psDo(c,P=>{P.macs=P.macs.filter(x=>x.m!==String(a[a.length-1]).toLowerCase())})})]}),
  A('word','48 bit mac address','Adresse.',{run:(c,a)=>psDo(c,P=>{P.macs=P.macs.filter(x=>x.m!==String(a[a.length-1]).toLowerCase())})})]}),
 K('violation','Security violation mode','Revient à shutdown.',{run:c=>psDo(c,P=>{P.viol='shutdown'})})]});
/* show */
const portSt=(n,d,p,P)=>!P.on?'Secure-down':d.errd&&d.errd[p]?'Secure-shutdown':n.portUp(d.id,p)?'Secure-up':'Secure-down';
const pad=(s,n)=>String(s).padEnd(n),lp=(s,n)=>String(s).padStart(n);
const VNAME={shutdown:'Shutdown',restrict:'Restrict',protect:'Protect'};
function showPS(c,what,p){const d=c.d,n=c.net,R=d.cfg.run;
 const L=Object.keys(d.ports).map(x=>[x,psOf(d,x)]).filter(([,P])=>P&&P.on);const cnt=(x,P)=>P.macs.length+((d.psd||{})[x]||[]).length;
 if(what==='if'){const P=psOf(d,p)||{on:false,max:1,viol:'shutdown',macs:[]};const dyn=((d.psd||{})[p]||[]);
  ['Port Security              : '+(P.on?'Enabled':'Disabled'),'Port Status                : '+portSt(n,d,p,P),'Violation Mode             : '+VNAME[P.viol||'shutdown'],'Aging Time                 : 0 mins','Aging Type                 : Absolute','SecureStatic Address Aging : Disabled',
   'Maximum MAC Addresses      : '+(P.max||1),'Total MAC Addresses        : '+(P.macs.length+dyn.length),'Configured MAC Addresses   : '+P.macs.filter(x=>!x.sk).length,'Sticky MAC Addresses       : '+P.macs.filter(x=>x.sk).length,
   'Last Source Address:Vlan   : '+((d.psl||{})[p]||(P.macs.concat(dyn).slice(-1).map(x=>x.m+':'+x.v)[0])||'0000.0000.0000:0'),'Security Violation Count   : '+((d.psv||{})[p]||0)].forEach(x=>c.out(x));return}
 const tot=L.reduce((a,[x,P])=>a+Math.max(0,cnt(x,P)-1),0),foot=['Total Addresses in System (excluding one mac per port)     : '+tot,'Max Addresses limit in System (excluding one mac per port) : 8192'];
 if(what==='addr'){c.out('               Secure Mac Address Table');c.out('-----------------------------------------------------------------------------');c.out('Vlan    Mac Address       Type                          Ports   Remaining Age');c.out('                                                                   (mins)');c.out('----    -----------       ----                          -----   -------------');
  for(const[x,P]of L){for(const m of P.macs)c.out(lp(m.v,4)+'    '+pad(m.m,18)+pad(m.sk?'SecureSticky':'SecureConfigured',30)+pad(x,8)+'    -');for(const m of(d.psd||{})[x]||[])c.out(lp(m.v,4)+'    '+pad(m.m,18)+pad('SecureDynamic',30)+pad(x,8)+'    -')}
  c.out('-----------------------------------------------------------------------------');foot.forEach(x=>c.out(x));return}
 c.out('Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action');c.out('                (Count)       (Count)          (Count)');c.out('---------------------------------------------------------------------------');
 for(const[x,P]of L)c.out(lp(x,11)+lp(P.max||1,15)+lp(cnt(x,P),13)+lp((d.psv||{})[x]||0,19)+'         '+VNAME[P.viol||'shutdown']);
 c.out('---------------------------------------------------------------------------');foot.forEach(x=>c.out(x))}
const SHOWPS=K('port-security','Show secure port information','Ports protégés par port-security : maximum, adresses, violations, action.',{run:c=>showPS(c),ch:[K('address','Show secure address','Les adresses MAC autorisées et leur type (sticky, dynamique, configurée).',{run:c=>showPS(c,'addr')}),
 K('interface','Show secure interface','Le détail d’un port (état Secure-up / Secure-shutdown, dernière adresse, nombre de violations).',{ch:IFSEL((c,a)=>showPS(c,'if',a[a.length-1])).filter(n=>/Fast|Gigabit/.test(n.k))})]});
const SHOWSSH=[K('ssh','Status of SSH server connections','Sessions SSH ouvertes sur l’appareil.',{run:c=>{c.out(sshOn(run(c))?'%No SSHv2 server connections running.':'%No SSHv2 server connections running.')}})];
const SHOWIPSSH=K('ssh','Information on SSH','État du serveur SSH (activé ? quelle version ?).',{run:c=>{const R=run(c);if(!sshOn(R)){c.out('SSH Disabled - version 1.99');c.out('%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).');return}
 c.out(`SSH Enabled - version ${sshVer(R)}`);c.out(`Authentication timeout: ${(R.ssh&&R.ssh.to)||120} secs; Authentication retries: ${R.ssh&&R.ssh.rt!=null?R.ssh.rt:3}`)}});
/* greffes sur les arbres */
for(const k of ['sw','mls','r']){const T=TREESET[k];
 T.config=srt(graft(graft(graft(graft(T.config.concat([CRYPTO,USERNAME]),['ip'],[IPSSH,DOMAIN,DOMAIN2]),['no'],[NOUSER]),['no','ip'],[NOIPSSH,NODOMAIN]),[],[]));
 T.line=srt(graft(graft(T.line.concat([TRANSPORT,ACLASS]),['login'],[LOGINL]),['no'],NOLINE));
 for(const m of ['priv','user'])T[m]=srt(graft(graft(T[m],['show'],m==='priv'&&k!=='r'?[...SHOWSSH,SHOWPS]:SHOWSSH),['show','ip'],[SHOWIPSSH]));
 if(k!=='r')for(const m of ['if','range'])T[m]=srt(graft(graft(T[m],['switchport'],[PSEC]),['no','switchport'],[NOPSEC]))}
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — aide : fiches « je veux faire… → commandes, mode, exemple, mots définis », et recherche tolérante.
   Les commandes Cisco sont celles des cours (Routeurs, VLAN, DHCP, NAT/PAT) et de la documentation Cisco ; HSRP est hors cours (hc:1).
   Champ dispo : étape du simulateur où la commande devient utilisable (1 = maintenant). */
(function(G){
const S=G.SIMU=G.SIMU||{};
const DEF={
 'EIGRP':'Protocole de routage dynamique de Cisco : voisins découverts par des Hello toutes les 5 s, métrique calculée avec la bande passante la plus faible et le délai cumulé. Distance administrative 90 (routes D). Hors cours : vu dans le TP 2.4.3.4, vérifié sur la documentation Cisco.',
 'SSH':'Secure Shell : accès à distance en ligne de commande, chiffré (port TCP 22). Remplace Telnet, qui envoie tout en clair. Hors cours : vérifié sur la documentation Cisco.',
 'Telnet':'Accès à distance en ligne de commande (port TCP 23), sans chiffrement : un mot de passe tapé peut être lu par quelqu’un qui écoute le réseau.',
 'err-disabled':'État d’un port de switch coupé automatiquement pour se protéger (port-security, BPDU Guard). Il reste coupé jusqu’à shutdown puis no shutdown.',
 'adresse IP':'Numéro qui identifie un appareil dans un réseau, écrit en 4 nombres de 0 à 255 (ex. 192.168.1.10). Deux appareils d’un même réseau ne doivent jamais avoir la même.',
 'masque':'Il indique quelle partie de l’adresse IP désigne le réseau et quelle partie désigne l’appareil. 255.255.255.0 (/24) : les 3 premiers nombres sont le réseau.',
 'passerelle':'L’adresse du routeur de ton réseau. Un PC lui envoie tout ce qui est destiné à un autre réseau ; sans passerelle, il ne sort pas de son réseau.',
 'DNS':'Service qui traduit un nom (www.exemple.fr) en adresse IP. Le PC connaît l’adresse du serveur DNS à interroger.',
 'ping':'Test qui envoie un message ICMP « écho » et attend la réponse. « Reply from » = l’autre répond ; « Request timed out » = pas de réponse dans le temps imparti.',
 'NAT':'Traduction d’adresses : le routeur remplace l’adresse privée d’un poste par une adresse publique quand il sort sur Internet, et fait l’inverse pour la réponse.',
 'PAT':'NAT avec surcharge (overload) : tous les postes partagent une seule adresse publique ; le routeur les distingue par un numéro de port.',
 'ACL':'Liste de contrôle d’accès : des lignes « permit » (autoriser) ou « deny » (refuser) lues dans l’ordre, appliquées sur une interface du routeur, en entrée (in) ou en sortie (out). Tout ce qui ne correspond à aucune ligne est refusé.',
 'port':'Numéro qui désigne un service sur une machine : 80 = web (HTTP), 23 = telnet, 22 = SSH, 53 = DNS.',
 'ICMP':'Protocole de messages de contrôle d’IP : écho (ping), réponse, « destination injoignable », « durée de vie dépassée » (utilisé par tracert).',
 'ARP':'Protocole qui trouve l’adresse MAC correspondant à une adresse IP du même réseau : le PC demande à tout le monde « qui a 192.168.1.2 ? », le bon appareil répond.',
 'adresse MAC':'Adresse physique gravée dans la carte réseau (ex. 00e0.f712.3a4b). Elle sert à livrer les trames à l’intérieur d’un même réseau local.',
 'table MAC':'Liste tenue par un switch : quelle adresse MAC se trouve derrière quel port. Il l’apprend en lisant l’adresse source de chaque trame reçue.',
 'trame':'Le « colis » qui circule sur un câble Ethernet : adresse MAC destination, adresse MAC source, puis le contenu (un paquet IP, une demande ARP…).',
 'diffusion':'Envoi à tous les appareils du réseau local (adresse MAC ffff.ffff.ffff). Les demandes ARP sont des diffusions.',
 'switch':'Équipement qui relie les appareils d’un réseau local et envoie chaque trame seulement vers le port où se trouve le destinataire (grâce à sa table MAC).',
 'routeur':'Équipement qui relie des réseaux différents et choisit par où envoyer chaque paquet grâce à sa table de routage.',
 'TTL':'Durée de vie d’un paquet : chaque routeur la diminue de 1 ; à 0, le paquet est détruit. Ça évite qu’un paquet tourne en rond pour toujours.',
 'VLAN':'Réseau local virtuel : on découpe un switch en plusieurs réseaux séparés. Deux ports de VLAN différents ne communiquent pas sans routeur.',
 'trunk':'Lien entre deux switchs (ou switch–routeur) qui transporte plusieurs VLAN ; chaque trame porte l’étiquette de son VLAN (norme 802.1Q).',
 'port access':'Port de switch qui appartient à un seul VLAN ; on y branche un PC, une imprimante…',
 'mode privilégié':'Mode d’administration d’un équipement Cisco (invite #), où l’on peut tout afficher et passer en configuration. On y entre avec enable.',
 'configuration globale':'Mode (config)# où l’on modifie la configuration de tout l’équipement. On y entre avec configure terminal depuis le mode privilégié.',
 'route statique':'Route écrite à la main : « pour aller vers tel réseau, passe par tel voisin ». Il en faut une dans chaque sens.',
 'route par défaut':'Route 0.0.0.0 0.0.0.0 : utilisée pour toutes les destinations inconnues, quand il n’y a qu’une sortie.',
 'RIP':'Protocole de routage dynamique : les routeurs s’échangent leurs réseaux toutes les 30 s et choisissent le chemin avec le moins de routeurs (sauts). La version 2 envoie les masques.',
 'OSPF':'Protocole de routage dynamique : chaque routeur connaît la carte complète du réseau et calcule le chemin le moins coûteux (le plus rapide).',
 'masque générique':'L’inverse du masque (255.255.255.255 − masque) : 0.0.0.255 pour un /24. OSPF et les listes d’accès l’utilisent.',
 'DHCP':'Service qui donne automatiquement aux PC leur adresse IP, leur masque, leur passerelle et leur DNS. Étapes : Discover, Offer, Request, Ack (DORA).',
 'relais DHCP':'Un routeur qui fait suivre les demandes DHCP d’un réseau vers un serveur DHCP placé dans un autre réseau (commande ip helper-address).',
 'HSRP':'Protocole Cisco de passerelle de secours : deux routeurs partagent une adresse virtuelle ; si le routeur actif tombe, l’autre prend le relais.',
 'STP':'Protocole qui empêche les boucles entre switchs en bloquant certains ports ; sans lui, une trame diffusée tournerait en rond indéfiniment.',
 'sous-interface':'Interface virtuelle créée sur une interface physique de routeur (g0/0.10), une par VLAN, pour le routage inter-VLAN (router-on-a-stick).',
 'SVI':'Interface virtuelle de VLAN sur un switch (interface vlan 10) : adresse de gestion, ou passerelle du VLAN sur un switch multicouche.'
};
/* m = mots-clés (formulations possibles), mode = où taper, c = [commande, explication], ex = exemple complet, w = mots définis */
const A=[
 {id:'pcip',t:'Donner une adresse IP à un PC',m:'mettre adresse ip pc poste configurer ip fixe statique masque passerelle',mode:'Fenêtre du PC › onglet « Configuration IP »',dispo:1,
  c:[['Adresse IP','L’adresse du PC dans son réseau.'],['Masque','255.255.255.0 pour un /24.'],['Passerelle','L’adresse du routeur du réseau (laisser vide s’il n’y a pas de routeur).']],ex:'PC1 : 192.168.1.1 / 255.255.255.0 / passerelle 192.168.1.254',w:['adresse IP','masque','passerelle']},
 {id:'ipconfig',t:'Voir la configuration IP d’un PC',m:'voir ip pc ipconfig configuration adresse afficher carte reseau',mode:'PC › Invite de commandes (C:\\>)',dispo:1,
  c:[['ipconfig','Adresse IP, masque et passerelle.'],['ipconfig /all','En plus : nom, adresse MAC, DHCP, serveur DNS.']],ex:'C:\\> ipconfig /all',w:['adresse MAC','DNS']},
 {id:'ping',t:'Tester la communication (ping)',m:'ping tester test joindre communication connectivite repond pinguer',mode:'PC › Invite de commandes (C:\\>), ou mode # d’un switch/routeur',dispo:1,
  c:[['ping 192.168.1.2','Envoie 4 échos et affiche les réponses.']],ex:'C:\\> ping 192.168.1.2 → « Reply from 192.168.1.2 » = ça marche ; « Request timed out » = pas de réponse.',w:['ping','ICMP']},
 {id:'tracert',t:'Voir le chemin d’un paquet (tracert)',m:'tracert traceroute chemin route sauts routeurs traverses',mode:'PC › Invite de commandes (tracert) ; switch/routeur › mode # (traceroute)',dispo:1,
  c:[['tracert 192.168.2.1','Liste chaque routeur traversé jusqu’à la destination.']],ex:'C:\\> tracert 192.168.2.1',w:['TTL']},
 {id:'arp',t:'Voir ou vider la table ARP d’un PC',m:'arp table arp adresse mac correspondance ip vider effacer',mode:'PC › Invite de commandes (C:\\>)',dispo:1,
  c:[['arp -a','Affiche les correspondances IP → MAC connues.'],['arp -d','Vide la table ARP.']],ex:'C:\\> arp -a',w:['ARP','adresse MAC']},
 {id:'cable',t:'Relier deux appareils avec un câble',m:'cable cabler relier brancher connecter lien port',mode:'Simulateur › bouton « Câble »',dispo:1,
  c:[['Câble','Touche le 1er appareil, choisis le port, puis le 2e appareil et son port.']],ex:'PC1 Fa0 ↔ Switch1 Fa0/1. Voyant vert = lien actif ; rouge = un côté est éteint.',w:['switch']},
 {id:'mactable',t:'Voir la table MAC d’un switch',m:'table mac adresse mac switch apprentissage show mac address-table',mode:'Switch › mode # (ou fenêtre du switch à l’étape 1)',dispo:1,
  c:[['show mac address-table','Liste les MAC apprises et le port de chacune.']],ex:'Switch# show mac address-table',w:['table MAC','trame','diffusion']},
 {id:'enable',t:'Passer en mode privilégié puis en configuration',m:'enable mode privilegie configure terminal conf t config mode configuration',mode:'Switch/routeur : > puis #',dispo:2,
  c:[['enable','Mode utilisateur (>) → mode privilégié (#).'],['configure terminal','Mode privilégié (#) → configuration globale (config)#.'],['exit / end','Remonte d’un mode / revient directement au mode #.']],ex:'Switch> enable\nSwitch# configure terminal\nSwitch(config)#',w:['mode privilégié','configuration globale']},
 {id:'hostname',t:'Nommer un switch ou un routeur',m:'hostname nom nommer renommer equipement',mode:'(config)#',dispo:2,c:[['hostname SW1','Change le nom (et l’invite).']],ex:'Switch(config)# hostname SW1\nSW1(config)#',w:[]},
 {id:'ifip',t:'Mettre une adresse IP sur un port de routeur',m:'mettre ip port interface routeur adresse ip address no shutdown allumer',mode:'(config-if)#',dispo:3,
  c:[['interface g0/0','Entre dans la configuration du port.'],['ip address 192.168.1.254 255.255.255.0','Adresse et masque (en notation complète).'],['no shutdown','Allume le port (éteint par défaut sur un routeur).']],ex:'R1(config)# interface g0/0\nR1(config-if)# ip address 192.168.1.254 255.255.255.0\nR1(config-if)# no shutdown',w:['routeur','adresse IP','masque']},
 {id:'shut',t:'Éteindre ou rallumer un port',m:'shutdown no shutdown eteindre allumer desactiver activer port interface',mode:'(config-if)#',dispo:2,c:[['shutdown','Éteint le port (administratively down).'],['no shutdown','Le rallume.']],ex:'SW1(config)# interface fa0/5\nSW1(config-if)# shutdown',w:[]},
 {id:'save',t:'Sauvegarder la configuration',m:'sauvegarder enregistrer copy running-config startup-config write memory wr',mode:'#',dispo:2,c:[['copy running-config startup-config','La config en cours devient celle du démarrage.'],['write memory','Même effet (forme courte).']],ex:'SW1# copy running-config startup-config',w:[]},
 {id:'sipb',t:'Voir l’état des ports (show ip interface brief)',m:'etat ports interfaces up down show ip interface brief sh ip int br',mode:'#',dispo:2,c:[['show ip interface brief','Chaque port : adresse, état (up/down/administratively down).']],ex:'R1# show ip interface brief',w:[]},
 {id:'vlan',t:'Créer un VLAN',m:'creer vlan nommer name nouveau vlan',mode:'(config)# puis (config-vlan)#',dispo:2,c:[['vlan 10','Crée le VLAN 10 et entre dans son mode.'],['name COMPTA','Lui donne un nom.']],ex:'SW1(config)# vlan 10\nSW1(config-vlan)# name COMPTA',w:['VLAN']},
 {id:'access',t:'Mettre un port dans un VLAN',m:'port vlan access switchport mode access switchport access vlan affecter mettre',mode:'(config-if)#',dispo:2,
  c:[['interface fa0/1','Le port du PC.'],['switchport mode access','Port pour un seul VLAN.'],['switchport access vlan 10','Le VLAN de ce port.']],ex:'SW1(config)# interface range fa0/1 - 5\nSW1(config-if-range)# switchport mode access\nSW1(config-if-range)# switchport access vlan 10',w:['port access','VLAN']},
 {id:'svlan',t:'Voir les VLAN et leurs ports',m:'voir vlan show vlan brief liste vlan ports',mode:'#',dispo:2,c:[['show vlan brief','Chaque VLAN, son nom et ses ports access.']],ex:'SW1# show vlan brief',w:['VLAN']},
 {id:'trunk',t:'Faire un trunk entre deux switchs',m:'trunk switchport mode trunk lien entre switchs allowed vlan native 802.1q',mode:'(config-if)#',dispo:2,
  c:[['switchport mode trunk','Le port transporte plusieurs VLAN.'],['switchport trunk allowed vlan 10,20','Facultatif : limite les VLAN autorisés.'],['show interfaces trunk','Vérifie les trunks (en mode #).']],ex:'SW1(config)# interface g0/1\nSW1(config-if)# switchport mode trunk',w:['trunk','VLAN']},
 {id:'roas',t:'Routage inter-VLAN (router-on-a-stick)',m:'inter vlan intervlan router on a stick sous interface encapsulation dot1q',mode:'Routeur : (config-subif)#',dispo:3,
  c:[['interface g0/0.10','Sous-interface pour le VLAN 10.'],['encapsulation dot1Q 10','Elle traite les trames étiquetées VLAN 10 (avant l’adresse).'],['ip address 192.168.10.254 255.255.255.0','Passerelle du VLAN 10.']],ex:'R1(config)# interface g0/0\nR1(config-if)# no shutdown\nR1(config-if)# interface g0/0.10\nR1(config-subif)# encapsulation dot1Q 10\nR1(config-subif)# ip address 192.168.10.254 255.255.255.0',w:['sous-interface','trunk']},
 {id:'svi',t:'Routage inter-VLAN sur switch multicouche (SVI)',m:'svi interface vlan ip routing switch multicouche niveau 3',mode:'(config)# et (config-if)#',dispo:3,
  c:[['ip routing','Active le routage sur le switch multicouche.'],['interface vlan 10','Interface virtuelle du VLAN 10.'],['ip address 192.168.10.254 255.255.255.0','Passerelle du VLAN 10.']],ex:'MLS(config)# ip routing\nMLS(config)# interface vlan 10\nMLS(config-if)# ip address 192.168.10.254 255.255.255.0\nMLS(config-if)# no shutdown',w:['SVI']},
 {id:'static',t:'Ajouter une route statique',m:'route statique ip route ajouter route manuelle routage statique',mode:'(config)#',dispo:3,c:[['ip route 192.168.2.0 255.255.255.0 10.0.0.2','Réseau, masque, adresse du routeur voisin.']],ex:'R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.0.2',w:['route statique']},
 {id:'default',t:'Ajouter une route par défaut',m:'route par defaut 0.0.0.0 sortie internet gateway of last resort',mode:'(config)#',dispo:3,c:[['ip route 0.0.0.0 0.0.0.0 10.0.0.1','Tout ce qui est inconnu part vers ce voisin.']],ex:'R2(config)# ip route 0.0.0.0 0.0.0.0 10.0.0.1',w:['route par défaut']},
 {id:'sroute',t:'Voir la table de routage',m:'voir table routage show ip route routes',mode:'#',dispo:3,c:[['show ip route','C = connecté, S = statique, R = RIP, O = OSPF ; S* = route par défaut.']],ex:'R1# show ip route',w:['routeur']},
 {id:'rip',t:'Activer RIP version 2',m:'rip activer rip v2 router rip version 2 network no auto-summary passive-interface',mode:'(config-router)#',dispo:3,
  c:[['router rip','Mode de configuration RIP.'],['version 2','RIP v2 (envoie les masques).'],['network 192.168.1.0','Annonce un réseau (par classe, sans masque).'],['no auto-summary','Pas de résumé automatique.'],['passive-interface g0/0','N’envoie pas de mises à jour vers le LAN.']],ex:'R1(config)# router rip\nR1(config-router)# version 2\nR1(config-router)# network 192.168.1.0\nR1(config-router)# network 10.0.0.0\nR1(config-router)# no auto-summary',w:['RIP']},
 {id:'eigrp',t:'Activer EIGRP (hors cours, vu dans le TP 2.4.3.4)',m:'eigrp routage dynamique router eigrp as network voisin neighbors dual metrique',mode:'(config)# puis (config-router)#',dispo:14,
  c:[['router eigrp 100','Démarre EIGRP, AS 100 (le même numéro sur tous les routeurs).'],['network 192.168.1.0 0.0.0.255','Annonce ce réseau et cherche des voisins sur les interfaces couvertes.'],['passive-interface g0/0','Pas de Hello vers les PC.'],['no auto-summary','Pas de résumé par classe (réglage par défaut en IOS 15).'],['redistribute static','Annonce aussi les routes statiques (dont la route par défaut).'],['show ip eigrp neighbors','Les voisins.'],['show ip eigrp topology','FD, successeurs.'],['show ip route eigrp','Les routes D.']],
  ex:'R1(config)# router eigrp 100\nR1(config-router)# network 192.168.1.0 0.0.0.255\nR1(config-router)# network 10.0.12.0 0.0.0.3\nR1(config-router)# passive-interface g0/0',w:['EIGRP','masque générique']},
 {id:'ospf',t:'Activer OSPF',m:'ospf activer router ospf network area zone router-id voisins',mode:'(config-router)#',dispo:4,
  c:[['router ospf 1','Processus OSPF n° 1 (numéro local).'],['network 192.168.1.0 0.0.0.255 area 0','Réseau, masque générique, zone.'],['router-id 1.1.1.1','Facultatif : identifiant du routeur.'],['show ip ospf neighbor','Voisins (en mode #).']],ex:'R1(config)# router ospf 1\nR1(config-router)# network 192.168.1.0 0.0.0.255 area 0\nR1(config-router)# network 10.0.0.0 0.0.0.3 area 0',w:['OSPF','masque générique']},
 {id:'dhcp',t:'Créer un serveur DHCP sur un routeur',m:'dhcp serveur pool ip dhcp pool default-router dns-server excluded-address distribuer adresses',mode:'(config)# puis (dhcp-config)#',dispo:4,
  c:[['ip dhcp excluded-address 192.168.1.1 192.168.1.10','Adresses à ne jamais distribuer.'],['ip dhcp pool LAN','Crée le pool.'],['network 192.168.1.0 255.255.255.0','Réseau distribué.'],['default-router 192.168.1.254','Passerelle donnée aux PC.'],['dns-server 192.168.1.10','DNS donné aux PC.']],ex:'R1(config)# ip dhcp excluded-address 192.168.1.1 192.168.1.10\nR1(config)# ip dhcp pool LAN\nR1(dhcp-config)# network 192.168.1.0 255.255.255.0\nR1(dhcp-config)# default-router 192.168.1.254',w:['DHCP']},
 {id:'relay',t:'Relais DHCP (ip helper-address)',m:'relais dhcp helper address ip helper-address serveur dhcp autre reseau',mode:'(config-if)# sur l’interface côté clients',dispo:4,c:[['ip helper-address 10.0.0.10','Fait suivre les demandes DHCP vers ce serveur.']],ex:'R1(config)# interface g0/1\nR1(config-if)# ip helper-address 10.0.0.10',w:['relais DHCP','DHCP']},
 {id:'hsrp',t:'Passerelle de secours HSRP',m:'hsrp standby passerelle secours virtuelle priority preempt redondance',mode:'(config-if)#',dispo:5,hc:1,
  c:[['standby 1 ip 192.168.1.254','Adresse virtuelle du groupe 1 (passerelle des PC).'],['standby 1 priority 150','Priorité (100 par défaut) : la plus haute devient active.'],['standby 1 preempt','Reprend le rôle actif après une panne.'],['show standby brief','État Active / Standby (en mode #).']],ex:'R1(config)# interface g0/0\nR1(config-if)# standby 1 ip 192.168.1.254\nR1(config-if)# standby 1 priority 150\nR1(config-if)# standby 1 preempt',w:['HSRP']},
 {id:'pat',t:'Faire sortir le LAN sur Internet (PAT)',m:'nat pat overload internet sortir adresse publique privee traduction inside outside',mode:'(config)# et (config-if)#',dispo:9,
  c:[['ip nat inside','Sur l’interface côté LAN.'],['ip nat outside','Sur l’interface côté Internet.'],['access-list 1 permit 192.168.10.0 0.0.0.255','Les adresses privées qui ont le droit d’être traduites.'],['ip nat inside source list 1 interface g0/1 overload','PAT : tous les postes sortent avec l’adresse de G0/1.'],['show ip nat translations','Les traductions en cours (en mode #).']],
  ex:'R1(config)# interface g0/0\nR1(config-if)# ip nat inside\nR1(config-if)# interface g0/1\nR1(config-if)# ip nat outside\nR1(config-if)# exit\nR1(config)# access-list 1 permit 192.168.10.0 0.0.0.255\nR1(config)# ip nat inside source list 1 interface g0/1 overload',w:['NAT','PAT']},
 {id:'natst',t:'Publier un serveur interne (NAT statique)',m:'nat statique static serveur publier joindre depuis internet adresse publique fixe',mode:'(config)#',dispo:9,
  c:[['ip nat inside source static 192.168.10.100 203.0.113.5','Le serveur 192.168.10.100 est joignable depuis Internet par 203.0.113.5.']],ex:'R1(config)# ip nat inside source static 192.168.10.100 203.0.113.5',w:['NAT']},
 {id:'natpool',t:'NAT dynamique avec un pool d’adresses',m:'nat dynamique pool plage adresses publiques netmask',mode:'(config)#',dispo:9,
  c:[['ip nat pool PUB 203.0.113.20 203.0.113.22 netmask 255.255.255.248','Les adresses publiques disponibles.'],['ip nat inside source list 1 pool PUB','Chaque poste prend une adresse du pool (ajoute overload pour la partager).']],ex:'R1(config)# ip nat pool PUB 203.0.113.20 203.0.113.22 netmask 255.255.255.248\nR1(config)# ip nat inside source list 1 pool PUB',w:['NAT']},
 {id:'aclstd',t:'Bloquer un poste ou un réseau (ACL standard)',m:'acl access-list standard bloquer interdire refuser autoriser filtrer source deny permit access-group',mode:'(config)# et (config-if)#',dispo:9,hc:1,
  c:[['access-list 10 deny host 192.168.10.11','Refuse ce poste.'],['access-list 10 permit any','Autorise tous les autres (sinon : refus implicite).'],['ip access-group 10 out','Applique l’ACL sur l’interface (près de la destination).'],['show access-lists','Les lignes et leurs compteurs (en mode #).']],
  ex:'R1(config)# access-list 10 deny host 192.168.10.11\nR1(config)# access-list 10 permit any\nR1(config)# interface g0/1\nR1(config-if)# ip access-group 10 out',w:['ACL','masque générique']},
 {id:'aclext',t:'Filtrer un service (ACL étendue : web, ping…)',m:'acl etendue extended tcp udp icmp port 80 www web telnet ping bloquer service eq',mode:'(config)# et (config-if)#',dispo:9,hc:1,
  c:[['access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq www','Le LAN peut ouvrir le site web du serveur.'],['access-list 110 deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10','… mais pas le pinger.'],['access-list 110 permit ip any any','Tout le reste passe.'],['ip access-group 110 in','Sur l’interface côté PC (près de la source).']],
  ex:'R1(config)# access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq www\nR1(config)# access-list 110 deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10\nR1(config)# access-list 110 permit ip any any\nR1(config)# interface g0/0\nR1(config-if)# ip access-group 110 in',w:['ACL']},
 {id:'curl',t:'Tester un site web depuis un PC',m:'web site http curl navigateur page port 80 tester serveur',mode:'PC › Invite de commandes (C:\\>)',dispo:9,
  c:[['curl http://192.168.20.10','Demande la page web : la page s’affiche, ou « Couldn’t connect to server ».']],ex:'C:\\> curl http://192.168.20.10',w:['port']},
 {id:'ssh',t:'Activer SSH sur un routeur ou un switch (hors cours)',m:'ssh distance securise chiffre crypto rsa cle username login local vty transport',mode:'(config)# puis (config-line)#',dispo:13,
  c:[['hostname R1','Un nom autre que Router / Switch.'],['ip domain-name tssr.lan','Le domaine : il nomme la clé avec le hostname.'],['crypto key generate rsa','Crée la clé (réponds 1024) : SSH démarre.'],['ip ssh version 2','Seulement la version sûre.'],['username admin secret MotDePasse','Un compte local.'],['line vty 0 4','Les lignes d’accès à distance.'],['login local','Vérifie avec les comptes locaux.'],['transport input ssh','Refuse Telnet.']],
  ex:'R1(config)# ip domain-name tssr.lan\nR1(config)# crypto key generate rsa\nHow many bits in the modulus [512]: 1024\nR1(config)# username admin secret Adm1n!\nR1(config)# line vty 0 4\nR1(config-line)# login local\nR1(config-line)# transport input ssh',w:['SSH']},
 {id:'telnet',t:'Se connecter à distance depuis un PC (Telnet / SSH)',m:'telnet ssh connexion distance pc administrer session',mode:'PC › Invite de commandes (C:\\>)',dispo:13,
  c:[['telnet 192.168.1.1','Session Telnet (en clair) : mot de passe de la ligne vty.'],['ssh -l admin 192.168.1.1','Session SSH (chiffrée) avec le compte admin.'],['exit','Ferme la session et revient au PC.']],ex:'C:\\> ssh -l admin 192.168.1.1\nPassword:\nR1>',w:['SSH','Telnet']},
 {id:'portsec',t:'Limiter les adresses MAC d’un port (port-security, hors cours)',m:'port security securite mac sticky violation shutdown err-disabled switch',mode:'(config-if)#',dispo:13,
  c:[['switchport mode access','Obligatoire avant port-security.'],['switchport port-security','Active la protection (1 adresse par défaut).'],['switchport port-security maximum 2','Nombre d’adresses autorisées.'],['switchport port-security mac-address sticky','Retient les adresses apprises dans la config.'],['switchport port-security violation restrict','Jette et signale au lieu de couper (shutdown = défaut).'],['show port-security interface fa0/1','État du port, nombre de violations.']],
  ex:'SW1(config)# interface fa0/1\nSW1(config-if)# switchport mode access\nSW1(config-if)# switchport port-security\nSW1(config-if)# switchport port-security mac-address sticky',w:['err-disabled']},
 {id:'stp',t:'Voir le Spanning Tree (STP)',m:'stp spanning tree boucle pont racine port bloque',mode:'#',dispo:5,c:[['show spanning-tree','Pont racine, rôle et état de chaque port.']],ex:'SW1# show spanning-tree',w:['STP']},
 {id:'mask',t:'Comprendre un masque (/24, /26…)',m:'masque sous reseau cidr calcul /24 /26 /30 255.255.255.0',mode:'Notion',dispo:1,
  c:[['/24 = 255.255.255.0','256 adresses, 254 utilisables.'],['/26 = 255.255.255.192','64 adresses, 62 utilisables.'],['/30 = 255.255.255.252','4 adresses, 2 utilisables (liaison entre 2 routeurs).']],ex:'192.168.1.10/24 : réseau 192.168.1.0, diffusion 192.168.1.255. Deux PC communiquent directement seulement s’ils sont dans le même réseau.',w:['masque','adresse IP']},
 {id:'samenet',t:'Pourquoi mes deux PC ne se pinguent pas ?',m:'ping marche pas echec request timed out pc ne communiquent pas depanner panne',mode:'Méthode',dispo:1,
  c:[['1. Câble','Le lien est-il vert ?'],['2. Adresses','Même réseau (même début d’adresse avec le même masque) ?'],['3. Masques','Le même masque des deux côtés ?'],['4. Autre réseau','Il faut une passerelle (routeur) sur chaque PC.'],['5. arp -a','Le PC a-t-il appris l’adresse MAC de l’autre ?']],ex:'PC1 192.168.1.1/24 et PC2 192.168.2.1/24 : réseaux différents → sans routeur, pas de communication.',w:['ping','masque','passerelle','ARP']}
];
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9./ -]/g,' ').replace(/\s+/g,' ').trim();
/* forme « simplifiée » : lettres doublées réduites, e/s finaux retirés (vlane → vlan, stattique → statique) */
const simp=w=>w.replace(/(.)\1+/g,'$1').replace(/(es|e|s)$/,'');
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
const STOP=new Set(['le','la','les','un','une','des','de','du','d','l','sur','dans','a','au','aux','et','en','pour','mon','ma','mes','je','veux','comment','faire','avec','est','ce','que','qui','quoi','il','y','on']);
const idx=A.map(e=>({e,words:[...new Set(norm(e.t+' '+e.m+' '+e.c.map(x=>x[0]).join(' ')).split(' '))].filter(w=>w.length>1)}));
function score(q,it){let s=0,hit=0;const ws=norm(q).split(' ').filter(w=>w&&!STOP.has(w));if(!ws.length)return 0;
 for(const w of ws){let best=0;const sw=simp(w);
  for(const x of it.words){if(x===w)best=Math.max(best,3);else if(x.startsWith(w)&&w.length>=2)best=Math.max(best,2.2);else if(simp(x)===sw&&sw.length>=3)best=Math.max(best,2.6);
   else if(w.length>=4&&x.length>=4){const L=lev(sw,simp(x));if(L<=1||(L<=2&&w.length>=7))best=Math.max(best,L<=1?2:1.4)}}
  if(best)hit++;s+=best}
 return hit?s*(hit/ws.length):0}
S.aide={A,DEF,norm,search(q,n=8){return idx.map(it=>({e:it.e,s:score(q,it)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>x.e)}};
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 6 : « Diagnostiquer » (pannes courantes expliquées), test des pings entre tous les PC, et labs guidés
   corrigés automatiquement sur la carte (code original ; topologies et consignes écrites pour cette appli). */
(function(G){
const S=G.SIMU;if(!S)return;
const {ip,ROLES,L3,RT,Net,VL}=S;const SW=ROLES.switch,RTR=ROLES.router,HOST=ROLES.host;
const isR=d=>d.type==='router',isSw=d=>d.role===SW,isH=d=>d.role===HOST;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pfx=(a,p)=>ip.s(ip.net(a,p))+'/'+p;
const cmd=(mode,...L)=>`<span class="dg-mode">${esc(mode)}<\/span>`+L.map(x=>`<code>${esc(x)}<\/code>`).join(' ');

/* domaine de diffusion (niveau 2) vu depuis un port : ce qu'une trame de diffusion atteindrait (switchs, VLAN, trunks, sous-interfaces) */
function l2dom(net,dev,port,tag){const seen=new Set(),out=[],q=[[dev.id,port,tag]];
 while(q.length){const[did,p,tg]=q.shift();const l=net.linkOf(did,p);if(!l||!net.linkUp(l))continue;const o=net.peer(did,p),D=net.devs[o.d];const k=o.d+'|'+o.p+'|'+tg;if(seen.has(k))continue;seen.add(k);
  if(isSw(D)){const c=SW.ifc(D,o.p),tr=SW.eff(net,D,o.p)==='trunk';let v;if(tr){v=tg!=null?tg:c.nv;if(!VL.has(c.al,v))continue}else{if(tg!=null&&tg!==c.av)continue;v=c.av}if(!SW.vlanOk(D,v))continue;
   const s=SW.sviIf(net,D,v);if(s)out.push({d:D,i:s,v});
   for(const p2 in D.ports)if(p2!==o.p&&D.ports[p2].link&&SW.inVlan(net,D,p2,v)){const t2=SW.eff(net,D,p2)==='trunk'&&v!==SW.ifc(D,p2).nv?v:null;q.push([D.id,p2,t2])}}
  else if(isR(D)){const I=RTR.l3(net,D).filter(i=>i.n.split('.')[0]===o.p);const i=tg!=null?I.find(x=>x.vlan===tg&&!x.nat):(I.find(x=>!x.n.includes('.'))||I.find(x=>x.nat));out.push({d:D,i:i||null,port:o.p,tag:tg})}
  else out.push({d:D,i:HOST.l3(net,D)[0]||null})}
 return out}
S.l2dom=l2dom;

/* toutes les adresses IP du réseau : [{d, n, a, p}] */
function addrs(net){const L=[];for(const d of Object.values(net.devs)){if(isH(d)){const A=HOST.addr(d);if(A&&!(d.dh&&d.dh.apipa))L.push({d,n:'Fa0',a:A.a,p:A.p})}
  else for(const i of L3.ifs(net,d))if(i.a!=null&&!i.lo)L.push({d,n:i.n,a:i.a,p:i.p})}return L}
const hsrpVips=net=>{const V=[];for(const d of Object.values(net.devs))if(isR(d))for(const n of RTR.names(d)){const sb=RTR.ifc(d,n).sb;if(sb)for(const g in sb)if(sb[g].ip)V.push({d,n,g:+g,a:ip.n(sb[g].ip)})}return V};

/* ---------- DIAGNOSTIC ---------- lvl : ko (empêche de communiquer), warn (à vérifier), info */
function diag(net){const F=[],add=(lvl,d,t,w,f)=>F.push({lvl,id:d&&d.id,dev:d&&d.name,t,w,f:f||''});const devs=Object.values(net.devs);
 /* 1. câbles */
 for(const l of net.links){const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B)continue;
  if(!net.cableOk(l)){const g=S.cableFor(A,B,l.a.p);add('ko',A,`Mauvais câble entre ${A.name} et ${B.name}`,`C’est un câble ${S.CABLES[l.kind]} ; entre ${S.TYPES[A.type].nom.toLowerCase()} et ${S.TYPES[B.type].nom.toLowerCase()} il faut un câble <b>${S.CABLES[g]}<\/b> (droit = équipements différents, croisé = semblables ou routeur–PC). Le lien reste éteint.`,'Touche le câble sur la carte → « Mettre un câble '+S.CABLES[g]+' ».');continue}
  for(const[e,o]of[[l.a,l.b],[l.b,l.a]]){const D=net.devs[e.d],O=net.devs[o.d];if(net.adminUp(e.d,e.p))continue;
   if(isSw(D)&&SW.errd(D,e.p)){add('ko',D,`${D.name} ${e.p} est coupé (err-disabled)`,`BPDU Guard a vu un switch (${esc(O.name)}) branché sur ce port portfast et l’a coupé, pour éviter une boucle.`,'Débranche le switch (ou retire bpduguard), puis : '+cmd('(config-if)#','interface '+e.p.toLowerCase(),'shutdown','no shutdown'));continue}
   add('ko',D,`${D.name} ${e.p} est éteint (shutdown)`,`Le câble vers ${esc(O.name)} est branché, mais ce port est éteint${isR(D)?' : les ports d’un routeur sont éteints tant qu’on n’a pas tapé no shutdown':''}.`,cmd('(config)#','interface '+e.p.toLowerCase())+' puis '+cmd('(config-if)#','no shutdown'))}
  if(net.linkUp(l)&&!net.lineUp(l.a.d,l.a.p)&&l.a.p.startsWith('Se'))add('ko',A,`Liaison série ${A.name} ↔ ${B.name} : protocole down`,`Le câble est branché et les ports sont allumés, mais le côté DCE (${esc(A.name)}) ne donne pas l’horloge.`,cmd('(config-if)# sur '+A.name+' '+l.a.p,'clock rate 64000'))}
 /* 2. adresses en double */
 const AL=addrs(net),seen={};for(const x of AL){const k=x.a;if(seen[k]&&seen[k].d!==x.d)add('ko',x.d,`Adresse ${ip.s(x.a)} en double`,`${esc(seen[k].d.name)} (${seen[k].n}) et ${esc(x.d.name)} (${x.n}) ont la même adresse : les réponses partent au hasard vers l’un ou l’autre.`,'Change l’une des deux adresses.');else seen[k]=x}
 /* 3. postes */
 const vips=hsrpVips(net);
 for(const d of devs){if(!isH(d)||!d.ports.Fa0.link)continue;const c=d.cfg;
  if(!net.portUp(d.id,'Fa0'))continue;
  if(c.dhcp){if(d.dh&&d.dh.apipa){add('ko',d,`${d.name} n’a pas reçu d’adresse DHCP (APIPA ${ip.s(d.dh.a)})`,dhcpWhy(net,d),'Corrige, puis sur le PC : Configuration IP → « Renouveler » (ou <code>ipconfig /renew<\/code>).')}continue}
  const a=ip.n(c.ip),p=ip.maskP(c.mask),g=ip.n(c.gw);
  if(a==null){add('warn',d,`${d.name} n’a pas d’adresse IP`,'Sans adresse, il ne peut rien envoyer.','Ouvre le PC → Configuration IP.');continue}
  if(p==null){add('ko',d,`${d.name} : masque invalide`,`« ${esc(c.mask)} » n’est pas un masque.`,'Ex. 255.255.255.0 (/24).');continue}
  if(a===ip.net(a,p)||a===ip.bcast(a,p))add('ko',d,`${d.name} : ${ip.s(a)} n’est pas une adresse de poste`,`C’est l’adresse ${a===ip.net(a,p)?'du réseau':'de diffusion'} de ${pfx(a,p)}.`,'Choisis une adresse entre les deux.');
  const dom=l2dom(net,d,'Fa0',null);
  /* même segment, autre réseau */
  for(const m of dom)if(m.i&&m.i.a!=null&&isH(m.d)&&!ip.same(a,m.i.a,p)&&d.id<m.d.id)add('warn',d,`${d.name} et ${m.d.name} : même VLAN, réseaux différents`,`${esc(d.name)} est en ${pfx(a,p)}, ${esc(m.d.name)} en ${pfx(m.i.a,m.i.p)}. Ils sont reliés au même domaine de diffusion mais ne se parleront pas directement.`,'Vérifie les adresses et les masques (même réseau = même VLAN).');
  if(g==null){if(devs.some(x=>isR(x)||x.type==='mls'))add('warn',d,`${d.name} n’a pas de passerelle`,'Il pourra parler à son réseau, mais pas aux autres réseaux.','Configuration IP → Passerelle = l’adresse du routeur dans ce réseau.');continue}
  if(!ip.same(g,a,p)){add('ko',d,`${d.name} : passerelle hors de son réseau`,`La passerelle ${ip.s(g)} n’est pas dans ${pfx(a,p)} : le PC ne peut pas la joindre.`,'Mets l’adresse du routeur qui est dans le même réseau que le PC.');continue}
  const gwM=dom.find(m=>m.i&&m.i.a===g),vip=vips.find(v=>v.a===g);
  if(!gwM&&!vip){const any=AL.find(x=>x.a===g);
   add('ko',d,`${d.name} : la passerelle ${ip.s(g)} est injoignable`,any?`L’adresse ${ip.s(g)} existe (${esc(any.d.name)} ${any.n}), mais pas dans le même VLAN / segment que ${esc(d.name)}. Causes courantes : port du switch dans un autre VLAN, trunk manquant entre switchs, sous-interface du routeur avec un mauvais numéro de VLAN (encapsulation dot1Q).`:`Aucun appareil n’a l’adresse ${ip.s(g)}. Elle doit être celle de l’interface du routeur (ou de l’interface VLAN du switch N3) dans ce réseau.`,
    any?'Compare : '+cmd('#','show vlan brief','show interfaces trunk')+' sur les switchs, et le VLAN de la sous-interface sur le routeur.':'Donne cette adresse à l’interface du routeur, ou corrige la passerelle du PC.')}
  else if(gwM&&gwM.i.p!==p)add('ko',d,`${d.name} : masque /${p} différent de celui du routeur (/${gwM.i.p})`,`Le PC et sa passerelle ne voient pas le réseau de la même façon : certaines adresses du réseau, ou des autres réseaux, seront mal jointes.`,'Même masque que l’interface du routeur : '+ip.s(ip.pMask(gwM.i.p))+'.');
  else if(gwM&&vips.some(v=>ip.same(v.a,a,p)&&v.a!==g))add('warn',d,`${d.name} n’utilise pas l’adresse virtuelle HSRP`,`Sa passerelle est l’adresse réelle de ${esc(gwM.d.name)} : si ce routeur tombe, le PC perd la sortie. L’adresse virtuelle du groupe est ${ip.s(vips.find(v=>ip.same(v.a,a,p)).a)}.`,'Mets l’adresse virtuelle comme passerelle.')}
 /* 4. liens entre switchs et trunks */
 for(const l of net.links){const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B||!net.linkUp(l))continue;
  if(isSw(A)&&isSw(B)){const ta=SW.eff(net,A,l.a.p)==='trunk',tb=SW.eff(net,B,l.b.p)==='trunk';
   const used=X=>new Set(Object.keys(X.ports).filter(p=>X.ports[p].link&&SW.eff(net,X,p)!=='trunk').map(p=>SW.ifc(X,p).av));
   const ua=used(A),ub=used(B),both=[...ua].filter(v=>ub.has(v));
   if(!ta&&!tb){const multi=new Set([...ua,...ub]);multi.delete(SW.ifc(A,l.a.p).av);if([...multi].some(v=>ua.has(v)&&ub.has(v)))add('warn',A,`Lien ${A.name} ${l.a.p} ↔ ${B.name} ${l.b.p} en mode access`,`Il ne transporte qu’un seul VLAN (le ${SW.ifc(A,l.a.p).av}), alors que d’autres VLAN existent des deux côtés.`,cmd('(config-if)# des deux côtés','switchport mode trunk'))}
   if(ta&&tb){const na=SW.ifc(A,l.a.p).nv,nb=SW.ifc(B,l.b.p).nv;if(na!==nb)add('warn',A,`VLAN natif différent sur le trunk ${A.name} ↔ ${B.name}`,`${esc(A.name)} a le VLAN natif ${na}, ${esc(B.name)} le ${nb} : les trames sans étiquette changent de VLAN en traversant (vrai IOS : message CDP « Native VLAN mismatch »).`,cmd('(config-if)#','switchport trunk native vlan '+Math.min(na,nb))+' des deux côtés.');
    for(const v of both){if(v===1&&na===1)continue;const okA=VL.has(SW.ifc(A,l.a.p).al,v),okB=VL.has(SW.ifc(B,l.b.p).al,v);if(!okA||!okB)add('warn',okA?B:A,`VLAN ${v} refusé sur le trunk ${A.name} ↔ ${B.name}`,`Des postes du VLAN ${v} sont branchés des deux côtés, mais le VLAN ${v} n’est pas dans la liste autorisée de ${esc((okA?B:A).name)}.`,cmd('(config-if)#','switchport trunk allowed vlan add '+v))}}}
  /* routeur relié à un switch : sous-interfaces */
  for(const[e,o]of[[l.a,l.b],[l.b,l.a]]){const D=net.devs[e.d],O=net.devs[o.d];if(!isR(D)||!isSw(O))continue;const subs=RTR.subs(D,e.p);
   for(const n of subs){const x=RTR.ifc(D,n);if(!x.enc)add('ko',D,`${D.name} ${n} : pas d’encapsulation`,'Une sous-interface doit savoir quel VLAN elle sert, sinon elle ne fonctionne pas.',cmd('(config-subif)#','encapsulation dot1Q <numéro du VLAN>'));
    else if(SW.eff(net,O,o.p)!=='trunk')add('ko',O,`${O.name} ${o.p} devrait être en trunk`,`Le routeur ${esc(D.name)} a des sous-interfaces (router-on-a-stick) : le port du switch en face doit transporter tous les VLAN.`,cmd('(config-if)#','switchport mode trunk'));
    else if(!VL.has(SW.ifc(O,o.p).al,x.enc.v))add('warn',O,`VLAN ${x.enc.v} refusé sur le trunk vers ${D.name}`,'',cmd('(config-if)#','switchport trunk allowed vlan add '+x.enc.v))}}}
 /* 5. routage : chaque routeur connaît-il tous les réseaux ? */
 const nets={};for(const x of AL){if(x.p>=31&&!isH(x.d))continue;nets[pfx(x.a,x.p)]={n:ip.net(x.a,x.p),p:x.p}}
 const rts=devs.filter(d=>d.role.routing&&d.role.routing(d)&&L3.ifs(net,d).some(i=>i.up&&i.a!=null));
 if(rts.length>1)for(const d of rts){const T=RT.table(net,d),miss=[];
  for(const k in nets){const N=nets[k];if(!T.some(r=>r.p<=N.p&&ip.net(N.n,r.p)===r.n))miss.push(k)}
  if(miss.length)add('ko',d,`${d.name} ne sait pas joindre ${miss.length>1?miss.length+' réseaux':miss[0]}`,`Réseau${miss.length>1?'x':''} absent${miss.length>1?'s':''} de sa table de routage : ${miss.join(', ')}. Un paquet vers ${miss.length>1?'ces réseaux':'ce réseau'} sera jeté.`,'Route statique '+cmd('(config)#','ip route '+miss[0].replace(/\/(\d+)$/,(m,p)=>' '+ip.s(ip.pMask(+p)))+' <prochain saut>')+' ou protocole de routage (RIP, OSPF) des deux côtés.')}
 /* 6. RIP et OSPF entre voisins */
 for(const l of net.links){const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B||!isR(A)||!isR(B)||!net.cableUp(l))continue;
  const ia=L3.ifs(net,A).find(i=>i.n===l.a.p),ib=L3.ifs(net,B).find(i=>i.n===l.b.p);if(!ia||!ib||ia.a==null||ib.a==null)continue;
  if(!ip.same(ia.a,ib.a,Math.min(ia.p,ib.p))){add('ko',A,`${A.name} ${l.a.p} et ${B.name} ${l.b.p} : réseaux différents`,`${ip.s(ia.a)}/${ia.p} et ${ip.s(ib.a)}/${ib.p} ne sont pas dans le même réseau : les deux routeurs ne se parlent pas.`,'Les deux bouts d’un câble entre routeurs doivent être dans le même réseau (souvent un /30).');continue}
  const R_=S.RIP,O_=S.OSPF;
  if(R_.on(A)&&R_.on(B)){const ea=R_.enabled(A,ia),eb=R_.enabled(B,ib);if(ea!==eb){const X=ea?B:A,ix=ea?ib:ia;add('warn',X,`RIP : ${X.name} n’annonce pas ${pfx(ix.a,ix.p)}`,`Il manque la ligne network pour ce réseau : ${esc(X.name)} n’échange pas de routes sur ce lien.`,cmd('(config-router)#','network '+ip.s(RT.major(ix.a).n)))}
   for(const[X,ix]of[[A,ia],[B,ib]])if((X.cfg.run.rip.pas||[]).includes(ix.n))add('warn',X,`RIP : ${X.name} ${ix.n} est passive`,'Une interface passive n’envoie pas de mises à jour : à mettre vers les PC, jamais vers un autre routeur.',cmd('(config-router)#','no passive-interface '+ix.n.toLowerCase()));
   const va=A.cfg.run.rip.v,vb=B.cfg.run.rip.v;if(va&&vb&&va!==vb)add('warn',A,`RIP : version ${va} sur ${A.name}, ${vb} sur ${B.name}`,'Les deux routeurs ignorent les mises à jour de l’autre version.',cmd('(config-router)# des deux côtés','version 2'))}
  if(O_.on(A)&&O_.on(B)){const aa=O_.area(A,ia),ab=O_.area(B,ib);if(aa!=null&&ab!=null&&aa!==ab)add('ko',A,`OSPF : zones différentes entre ${A.name} et ${B.name}`,`${esc(A.name)} met ce lien dans la zone ${aa}, ${esc(B.name)} dans la zone ${ab} : ils ne deviendront jamais voisins.`,'Même <code>area<\/code> dans la ligne network des deux côtés.');
   else if((aa==null)!==(ab==null)){const X=aa==null?A:B,ix=aa==null?ia:ib;add('warn',X,`OSPF : ${X.name} n’active pas OSPF sur ${ix.n}`,'Aucune ligne network ne couvre cette interface.',cmd('(config-router)#',`network ${pfx(ix.a,ix.p).split('/')[0]} ${ip.s(~ip.pMask(ix.p)>>>0)} area 0`))}
   else if(aa!=null){const k=Object.values(A.ospf&&A.ospf.nb||{}).find(x=>x.ip===ib.a||x.src===ib.a);if(k&&!k.full)add('info',A,`OSPF : ${A.name} et ${B.name} sont en train de devenir voisins`,'Sur un lien Ethernet, OSPF attend 40 s avant d’élire le DR et le BDR. Patiente (×10 accélère le temps).')}}}
 /* 7. HSRP : membres d'un même segment */
 const byNet={};for(const v of vips){const i=L3.ifs(net,v.d).find(x=>x.n===v.n);if(!i||i.a==null)continue;(byNet[pfx(i.a,i.p)]=byNet[pfx(i.a,i.p)]||[]).push(v)}
 for(const k in byNet){const L=byNet[k];if(L.length<2)continue;const gs=new Set(L.map(x=>x.g)),as=new Set(L.map(x=>x.a));
  if(gs.size>1)add('ko',L[0].d,`HSRP : numéros de groupe différents (${[...gs].join(', ')}) dans ${k}`,'Les routeurs d’un même groupe doivent avoir le même numéro : sinon chacun se croit seul et devient actif.','Même numéro partout, ex. '+cmd('(config-if)#','standby 1 ip …'));
  if(as.size>1)add('ko',L[0].d,`HSRP : adresses virtuelles différentes dans ${k}`,`Adresses trouvées : ${[...as].map(ip.s).join(', ')}.`,'La même adresse virtuelle sur tous les routeurs du groupe.')}
 /* 8. switchs : gestion */
 for(const d of devs){if(!isSw(d))continue;for(const v in d.cfg.run.svi){const s=d.cfg.run.svi[v];if(s.ip&&s.shut)add('warn',d,`${d.name} : interface VLAN ${v} éteinte`,'Elle a une adresse, mais elle est éteinte : on ne peut pas joindre le switch (ping, telnet).',cmd('(config)#','interface vlan '+v)+' puis '+cmd('(config-if)#','no shutdown'))}
  if(d.type==='switch'&&Object.values(d.cfg.run.svi).some(s=>s.ip&&!s.shut)&&!d.cfg.run.dgw&&rts.length)add('info',d,`${d.name} n’a pas de passerelle par défaut`,'Il répond à son propre réseau, mais pas aux autres réseaux (gestion à distance).',cmd('(config)#','ip default-gateway <adresse du routeur>'))}
 /* 9. STP (information) */
 for(const d of devs)if(isSw(d)&&d.stpS)for(const v in d.stpS)for(const p in d.stpS[v])if(d.stpS[v][p].st==='BLK'){add('info',d,`STP bloque ${d.name} ${p} (VLAN ${v})`,'C’est normal : ce port coupe une boucle entre switchs. Il servira de secours si un autre lien tombe.');break}
 /* 9 bis. ACL et NAT (étape 9) */
 if(S.ACL)for(const d of devs){if(!isR(d))continue;const R=d.cfg.run,A=R.acls||{},I=RTR.names(d);
  const mlike=w=>w!==0&&w!==0xFFFFFFFF&&(w>>>31)===1;
  for(const k in A){const L=A[k];for(const r of L.r){if(r.act==='remark')continue;for(const sp of [r.s,r.d])if(sp&&mlike(sp.w))add('warn',d,`${d.name} : ACL ${k}, ligne ${r.seq} : « ${ip.s(sp.w)} » ressemble à un masque de sous-réseau`,'Dans une ACL, on met un masque GÉNÉRIQUE (l’inverse du masque) : 0 = bit vérifié, 1 = peu importe. Avec 255.255.255.0, l’ACL ne vérifie presque rien.',`Pour un /24 : ${cmd('','0.0.0.255')}`)}
   const used=I.filter(n=>{const c=RTR.ifc(d,n);return c.acin===k||c.acout===k});
   if(used.length&&!L.r.some(r=>r.act==='permit'))add('ko',d,`${d.name} : l’ACL ${k} n’a aucun « permit »`,`Elle est appliquée sur ${used.join(', ')} : avec le refus implicite à la fin, TOUT est bloqué dans ce sens.`,'Ajoute une ligne qui autorise le reste, ex. '+cmd('(config)#',L.t==='std'?`access-list ${k} permit any`:`access-list ${k} permit ip any any`))}
  for(const n of I){const c=RTR.ifc(d,n);for(const[k,dir]of [[c.acin,'in'],[c.acout,'out']]){if(!k)continue;
    if(!A[k])add('warn',d,`${d.name} ${n} : l’ACL ${k} (${dir}) n’existe pas`,'Une ACL appliquée mais jamais créée laisse tout passer : le filtrage voulu ne se fait pas.','Crée-la, ex. '+cmd('(config)#',`access-list ${k} …`));
    else if(dir==='in'&&R.ospf&&A[k].t==='ext'&&!A[k].r.some(r=>r.act==='permit'&&(r.pr==='ospf'||r.pr==='ip')&&r.s.w===0xFFFFFFFF))add('warn',d,`${d.name} ${n} : l’ACL ${k} (in) peut bloquer OSPF`,'Les messages OSPF qui arrivent sur cette interface passent aussi par l’ACL : sans ligne qui les autorise, le voisin tombe au bout de 40 s.',cmd('(config)#',`access-list ${k} permit ospf any any`)+' (avant le refus implicite)')}}
  const C=R.nat;if(C&&(C.dyn.length||C.st.length)){const ins=I.filter(n=>RTR.ifc(d,n).nat==='in'),outs=I.filter(n=>RTR.ifc(d,n).nat==='out');
   if(!ins.length)add('ko',d,`${d.name} : NAT configuré, mais aucune interface « ip nat inside »`,'Le routeur ne traduit que les paquets qui viennent d’une interface inside et sortent par une interface outside.',cmd('(config-if)#','ip nat inside')+' sur l’interface côté LAN');
   if(!outs.length)add('ko',d,`${d.name} : NAT configuré, mais aucune interface « ip nat outside »`,'Sans interface outside, rien n’est traduit : les adresses privées partent telles quelles et les réponses ne reviennent pas.',cmd('(config-if)#','ip nat outside')+' sur l’interface côté Internet');
   for(const r of C.dyn){if(!A[r.acl])add('ko',d,`${d.name} : la règle NAT utilise l’ACL ${r.acl}, qui n’existe pas`,'C’est l’ACL qui dit quelles adresses privées sont traduites : sans elle, personne ne sort.',cmd('(config)#',`access-list ${r.acl} permit <réseau> <masque générique>`));
    if(r.pool&&!C.pools[r.pool])add('ko',d,`${d.name} : le pool NAT « ${r.pool} » n’existe pas`,'La règle prend ses adresses publiques dans ce pool.',cmd('(config)#',`ip nat pool ${r.pool} <début> <fin> netmask <masque>`));
    if(r.ifn&&RTR.ifc(d,r.ifn).nat!=='out')add('warn',d,`${d.name} : la PAT utilise ${r.ifn}, qui n’est pas « ip nat outside »`,'L’interface dont on prend l’adresse est normalement celle qui va vers Internet.',cmd('(config-if)#','ip nat outside')+' sur '+r.ifn);
    if(r.pool&&C.pools[r.pool]&&!r.ov&&(C.pools[r.pool].b-C.pools[r.pool].a+1)<2)add('info',d,`${d.name} : pool « ${r.pool} » d’une seule adresse, sans overload`,'Un seul poste à la fois pourra sortir ; les autres seront refusés tant que la traduction existe.','Ajoute '+cmd('','overload')+' à la fin de la règle (PAT)')}}}
 /* 10. sauvegarde */
 for(const d of devs)if(d.ios&&cfgChanged(d))add('info',d,`${d.name} : configuration non sauvegardée`,'Au redémarrage (reload), les changements seraient perdus.',cmd('#','copy running-config startup-config'));
 const ord={ko:0,warn:1,info:2};return F.sort((a,b)=>ord[a.lvl]-ord[b.lvl])}
function canon(o){return Array.isArray(o)?'['+o.map(canon).join(',')+']':o&&typeof o==='object'?'{'+Object.keys(o).sort().filter(k=>o[k]!==undefined&&o[k]!==null&&!(k==='stp'&&canon(o[k])==='{"mode":"pvst","off":{},"prio":{}}')).map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}':JSON.stringify(o)}
function cfgChanged(d){const r=d.cfg.run;if(d.cfg.start)return canon(d.cfg.start)!==canon(r);const def=d.role.defRun(r.host);return canon(Object.assign({},def,{host:r.host}))!==canon(r)}
const dpools=(net,d)=>d.type==='server'||d.cfg.run?S.DHCPS.pools(net,d)||[]:[];
function dhcpWhy(net,d){const dom=l2dom(net,d,'Fa0',null);const srv=dom.find(m=>m.i&&(dpools(net,m.d)||[]).some(p=>p&&m.i.a!=null&&ip.net(m.i.a,p.p)===p.net));
 if(srv)return`Un serveur DHCP (${esc(srv.d.name)}) est dans le réseau. Vérifie que le pool n’est pas épuisé et que le service est activé.`;
 const gw=dom.find(m=>isR(m.d)&&m.i&&m.i.a!=null||m.d.type==='mls'&&m.i);
 if(!gw)return'Aucun serveur DHCP ni routeur dans ce VLAN : la demande (envoyée à tout le réseau) ne trouve personne. Vérifie le VLAN du port et les trunks.';
 const pools=[];for(const x of Object.values(net.devs))for(const p of(dpools(net,x)||[]))if(p&&ip.net(gw.i.a,p.p)===p.net)pools.push({x,p});
 const c=gw.d.role===RTR?RTR.ifc(gw.d,gw.i.n):(gw.d.cfg.run.svi[gw.i.n.replace('Vlan','')]||{});
 if(!pools.length)return`Aucun pool DHCP ne correspond au réseau ${pfx(gw.i.a,gw.i.p)} (pas de pool avec ce réseau, ni sur ${esc(gw.d.name)}, ni sur un serveur).`;
 const far=pools.find(q=>q.x!==gw.d);if(far&&!(c.helper||[]).length)return`Le pool est sur ${esc(far.x.name)}, dans un autre réseau. Une demande DHCP (diffusion) ne traverse pas un routeur : il faut un agent de relais sur ${esc(gw.d.name)} ${gw.i.n} : <code>ip helper-address<\/code> + adresse du serveur.`;
 if(far)return`L’agent de relais est en place sur ${esc(gw.d.name)} ; vérifie que le serveur ${esc(far.x.name)} est joignable (routes dans les deux sens) et que son service DHCP est activé.`;
 return'Le pool existe : vérifie le service et l’état de l’interface.'}
S.diag=diag;S.cfgChanged=cfgChanged;

/* ---------- PINGS ENTRE TOUS LES PC ---------- sur une copie du réseau (90 s simulées pour que DHCP, OSPF… se mettent en place) */
function pingAll(net0,warm=90000){const net=Net.from(net0.toJSON());net.run(warm);const H=Object.values(net.devs).filter(d=>isH(d)&&HOST.addr(d)&&!(d.dh&&d.dh.apipa));const R=[];
 for(const a of H){for(const b of H){if(a===b)continue;const dst=HOST.addr(b).a;let res=null;
   for(let k=0;k<2&&!(res&&res.type===0);k++){res=undefined;L3.echo(net,a,dst,128,r=>{res=r},2000);net.run(2500)}
   R.push({a:a.id,b:b.id,ok:!!(res&&res.type===0),why:res&&res.fail?{noip:'pas d’adresse IP',nogw:'pas de passerelle',gwfar:'passerelle hors du réseau',nolink:'câble ou port coupé'}[res.fail]||res.fail:res&&res.type===3?'un routeur ne connaît pas la route':res&&res.type===11?'boucle de routage (TTL dépassé)':res?'':'pas de réponse (délai dépassé)'})}}
 return{hosts:H.map(d=>({id:d.id,name:d.name,a:ip.s(HOST.addr(d).a)})),R}}
S.pingAll=pingAll;

/* ---------- LABS GUIDÉS ---------- vérification sur la carte ; les tâches « ping » restent cochées une fois réussies */
const D=(n,id)=>n.devs[id];
const hip=(n,id,a,p)=>{const d=D(n,id);return!!d&&!d.cfg.dhcp&&d.cfg.ip===a&&ip.maskP(d.cfg.mask)===p};
const hgw=(n,id,g)=>{const d=D(n,id);return!!d&&d.cfg.gw===g};
const rif=(n,id,i,a,p)=>{const d=D(n,id);if(!d)return false;const c=RTR.ifc(d,i);return c.ip===a&&ip.maskP(c.mask)===p&&!c.shut};
const rup=(n,id,i)=>{const d=D(n,id);return!!d&&RTR.up(n,d,i)};
const knows=(n,id,k)=>{const d=D(n,id);if(!d)return false;const[a,p]=k.split('/');const N=ip.n(a);return RT.table(n,d).some(r=>r.p<=+p&&ip.net(N,r.p)===r.n)};
const knowsBy=(n,id,k,c)=>{const d=D(n,id);if(!d)return false;const[a,p]=k.split('/');return RT.table(n,d).some(r=>r.n===ip.n(a)&&r.p===+p&&r.c===c)};
/* en correction Packet Tracer (n.ptMode), le ping est rejoué dans le réseau reconstruit */
const pinged=(n,id,a)=>{const d=D(n,id);if(!d)return false;if(n.ptMode){const k=id+'>'+a;n.ptP=n.ptP||{};if(!(k in n.ptP)){let ok=false;for(let i=0;i<3&&!ok;i++){let r;L3.echo(n,d,ip.n(a),128,x=>{r=x},2000);n.run(2500);ok=!!(r&&r.type===0)}n.ptP[k]=ok}return n.ptP[k]}return!!(d.pingOk&&d.pingOk[a])};
const linked=(n,a,b)=>n.links.some(l=>(l.a.d===a&&l.b.d===b||l.a.d===b&&l.b.d===a)&&n.cableOk(l));
const swv=(n,id,v,nm)=>{const d=D(n,id);const x=d&&d.cfg.vlans[String(v)];return!!x&&(!nm||x.n.toUpperCase()===nm.toUpperCase())};
const acc=(n,id,p,v)=>{const d=D(n,id);if(!d)return false;const c=SW.ifc(d,p);return c.mode==='access'&&c.av===v};
const trk=(n,id,p)=>{const d=D(n,id);return!!d&&SW.ifc(d,p).mode==='trunk'};
const saved=(n,id)=>{const d=D(n,id);if(d&&n.ptMode)return!!d.ptSaved;return!!d&&!!d.cfg.start&&!cfgChanged(d)};
const hsSt=(n,id)=>{const d=D(n,id);const s=d&&d.hsrp&&Object.values(d.hsrp)[0];return s?s.st:''};
const T=(t,h1,h2,ok,o={})=>Object.assign({t,h1,h2,ok},o);
/* petites fabriques de topologies */
function mk(f){const n=new Net();f(n);return n.toJSON()}
const pc=(n,id,name,x,y,c)=>n.add('pc',{id,name,x,y,cfg:c||{}});
const set=(d,p,k,v)=>d.role.setIf(d,p,k,v);
/* trois routeurs en ligne (liaisons série, R1 et R2 côté DCE), un LAN à chaque bout */
const topo3=()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:120,y:120});n.add('router',{id:'r2',name:'R2',x:360,y:120});n.add('router',{id:'r3',name:'R3',x:600,y:120});
 pc(n,'pa','PC-A',120,320,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'});pc(n,'pc','PC-C',600,320,{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.254'});
 n.link('r1','Se0/0/0','r2','Se0/0/0');n.link('r2','Se0/0/1','r3','Se0/0/1');n.link('pa','Fa0','r1','Gi0/0');n.link('pc','Fa0','r3','Gi0/0')});
const IF3=[T('Adresses des 3 routeurs, interfaces allumées : R1 G0/0 192.168.1.254/24 et S0/0/0 10.0.0.1/30 ; R2 S0/0/0 10.0.0.2/30 et S0/0/1 10.0.0.5/30 ; R3 S0/0/1 10.0.0.6/30 et G0/0 192.168.3.254/24.',
  'Sur chaque routeur : mode configuration, puis chaque interface : adresse + masque, puis l’allumer.','<code>interface g0/0<\/code> · <code>ip address 192.168.1.254 255.255.255.0<\/code> · <code>no shutdown<\/code> (même chose pour chaque interface ; /30 = 255.255.255.252)',
  n=>rif(n,'r1','Gi0/0','192.168.1.254',24)&&rif(n,'r1','Se0/0/0','10.0.0.1',30)&&rif(n,'r2','Se0/0/0','10.0.0.2',30)&&rif(n,'r2','Se0/0/1','10.0.0.5',30)&&rif(n,'r3','Se0/0/1','10.0.0.6',30)&&rif(n,'r3','Gi0/0','192.168.3.254',24)),
 T('Sur R1 et R2 : mets l’horloge (clock rate 64000) du côté DCE de chaque câble série. Les deux liaisons série doivent passer « up/up ».','Un câble série a deux bouts : le DCE donne le rythme (l’horloge), l’autre le suit. Pour savoir de quel côté tu es : show controllers serial 0/0/0 sur le routeur.','R1 → Terminal : <code>interface s0/0/0<\/code> · <code>clock rate 64000<\/code> ; R2 → Terminal : <code>interface s0/0/1<\/code> · <code>clock rate 64000<\/code>',
  n=>rup(n,'r1','Se0/0/0')&&rup(n,'r2','Se0/0/1')&&rup(n,'r3','Se0/0/1'))];
const PING3=T('Test final : depuis PC-A, ping vers PC-C (192.168.3.10) réussi.','Clique sur PC-A → Invite de commandes.','PC-A : <code>ping 192.168.3.10<\/code> (le 1er essai peut échouer : le temps que les appareils apprennent les adresses MAC)',n=>pinged(n,'pa','192.168.3.10'),{stick:1});
/* exemple 6 réutilisé */
const topoStp=()=>mk(n=>{n.add('switch',{id:'s1',name:'SW1',x:170,y:120});n.add('switch',{id:'s2',name:'SW2',x:530,y:120});n.add('switch',{id:'s3',name:'SW3',x:350,y:300});
 pc(n,'pa','PC1',230,460,{ip:'192.168.1.10',mask:'255.255.255.0'});pc(n,'pb','PC2',470,460,{ip:'192.168.1.11',mask:'255.255.255.0'});
 n.link('s1','Gi0/1','s2','Gi0/1');n.link('s2','Gi0/2','s3','Gi0/2');n.link('s3','Gi0/1','s1','Gi0/2');n.link('pa','Fa0','s3','Fa0/1');n.link('pb','Fa0','s3','Fa0/2')});
const topoHsrp=()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:170,y:60});n.add('router',{id:'r2',name:'R2',x:530,y:60});n.add('switch',{id:'s1',name:'SW1',x:350,y:230});
 pc(n,'pa','PC1',230,400,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'});pc(n,'pb','PC2',470,400,{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.254'});
 n.link('r1','Gi0/0','s1','Gi0/1');n.link('r2','Gi0/0','s1','Gi0/2');n.link('pa','Fa0','s1','Fa0/1');n.link('pb','Fa0','s1','Fa0/2')});

const LABS=[
 {id:'s1',niv:'Débutant',t:'Mon premier réseau',dur:15,
  notion:{quoi:'Deux PC reliés à un switch, dans le même réseau, se parlent directement.',mots:[['Switch','Boîtier qui relie les appareils d’un même réseau local. Il apprend derrière quel port se trouve chaque adresse MAC et envoie chaque trame au bon port.'],['Adresse IP + masque','L’adresse identifie le PC ; le masque dit quelle partie est le réseau. 192.168.1.1 et 192.168.1.2 avec /24 sont dans le même réseau 192.168.1.0.'],['Ping','Test : « es-tu là ? ». Reply from = réponse reçue.']]},
  topo:()=>mk(n=>{n.add('switch',{id:'sw',name:'SW1',x:350,y:120});pc(n,'p1','PC1',200,320);pc(n,'p2','PC2',500,320)}),
  tasks:[T('Relie PC1 au switch SW1 avec le bon câble.','PC et switch sont deux appareils différents : on prend un câble droit.','Bouton 🔌 Câble → Droit (ou Automatique) : clique sur PC1, puis sur SW1 et choisis un port Fa0/x.',n=>linked(n,'p1','sw')),
   T('Relie PC2 au switch SW1.','Même câble que pour PC1 (câble droit).','Bouton 🔌 Câble → Droit : clique sur PC2, puis sur SW1.',n=>linked(n,'p2','sw')),
   T('Sur PC1 : adresse IP 192.168.1.1, masque 255.255.255.0.','Clique sur PC1 → onglet Configuration IP → Statique.','PC1 → Configuration IP : adresse <code>192.168.1.1<\/code>, masque <code>255.255.255.0<\/code> (ou /24). Pas besoin de passerelle : tout le monde est dans le même réseau.',n=>hip(n,'p1','192.168.1.1',24)),
   T('Sur PC2 : adresse IP 192.168.1.2, même masque que PC1.','Même réseau que PC1 : seul le dernier nombre change.','PC2 → Configuration IP : adresse <code>192.168.1.2<\/code>, masque <code>255.255.255.0<\/code>.',n=>hip(n,'p2','192.168.1.2',24)),
   T('Test final : depuis PC1, ping vers PC2 (192.168.1.2) réussi.','Clique sur PC1 → Invite de commandes.','PC1 : <code>ping 192.168.1.2<\/code> → 4 lignes « Reply from 192.168.1.2 ».',n=>pinged(n,'p1','192.168.1.2'),{stick:1})],
  recap:['Câble droit entre un PC et un switch.','Même réseau = même début d’adresse avec le même masque.','Pas de passerelle nécessaire pour parler à son propre réseau.']},
 {id:'s2',niv:'Débutant',t:'Switch administrable',dur:25,
  notion:{quoi:'On donne une adresse IP au switch (interface VLAN 1) pour pouvoir le gérer à distance, et on protège ses accès.',mots:[['Interface VLAN 1 (SVI)','Interface virtuelle du switch, qui porte son adresse de gestion. Elle est éteinte au départ : no shutdown.'],['enable secret','Mot de passe chiffré pour passer en mode privilégié (#).'],['line vty','Les lignes d’accès à distance (telnet, SSH). Sans mot de passe + login, personne ne peut s’y connecter.']]},
  topo:()=>mk(n=>{n.add('switch',{id:'sw',name:'Switch',x:350,y:120});pc(n,'p1','PC1',350,320,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'});n.link('p1','Fa0','sw','Fa0/1')}),
  tasks:[T('Sur le switch : donne-lui le nom SW-COMPTA.','Clique sur le switch → Terminal. Le nom se règle en configuration globale (invite <code>(config)#<\/code>).','<code>enable<\/code> · <code>configure terminal<\/code> · <code>hostname SW-COMPTA<\/code>',n=>D(n,'sw').cfg.run.host==='SW-COMPTA'),
   T('Sur SW-COMPTA : protège le mode privilégié (#) par un mot de passe chiffré (enable secret, mot de passe au choix).','Utilise « secret » et pas « password » : secret est chiffré dans la configuration.','En <code>(config)#<\/code> : <code>enable secret cisco<\/code>',n=>!!D(n,'sw').cfg.run.secret),
   T('Sur SW-COMPTA : protège la console par un mot de passe, et demande-le à la connexion (login).','On entre dans la ligne console (le câble bleu), on donne le mot de passe, puis login pour qu’il soit demandé.','<code>line console 0<\/code> · <code>password cisco<\/code> · <code>login<\/code> · <code>exit<\/code>',n=>{const c=D(n,'sw').cfg.run.con;return!!c.pw&&c.login}),
   T('Sur SW-COMPTA : donne une adresse de gestion au switch : interface VLAN 1 en 192.168.1.250 / 255.255.255.0, allumée.','Un switch n’a pas d’adresse sur ses ports : on lui en donne une sur l’interface VLAN 1, pour pouvoir le joindre. Elle est éteinte au départ.','<code>interface vlan 1<\/code> · <code>ip address 192.168.1.250 255.255.255.0<\/code> · <code>no shutdown<\/code> · <code>exit<\/code>',n=>{const s=D(n,'sw').cfg.run.svi['1'];return s&&s.ip==='192.168.1.250'&&ip.maskP(s.mask)===24&&!s.shut}),
   T('Sur SW-COMPTA : passerelle par défaut 192.168.1.254.','Le switch ne sait pas router : on lui indique la passerelle, en configuration globale, pour qu’il puisse répondre à d’autres réseaux.','En <code>(config)#<\/code> : <code>ip default-gateway 192.168.1.254<\/code>',n=>D(n,'sw').cfg.run.dgw==='192.168.1.254'),
   T('Sur SW-COMPTA : autorise l’accès à distance (lignes vty 0 à 15) avec un mot de passe et login.','Les lignes vty servent aux connexions à distance (Telnet, SSH). Même principe que la console.','<code>line vty 0 15<\/code> · <code>password cisco<\/code> · <code>login<\/code> · <code>exit<\/code>',n=>{const c=D(n,'sw').cfg.run.vty;return!!c.pw&&c.login}),
   T('Test : depuis PC1, ping vers le switch (192.168.1.250) réussi.','Clique sur PC1 → Invite de commandes.','PC1 : <code>ping 192.168.1.250<\/code>',n=>pinged(n,'p1','192.168.1.250'),{stick:1}),
   T('Sur SW-COMPTA : sauvegarde la configuration.','Sans sauvegarde, tout est perdu au redémarrage. On revient en mode # (end) avant.','<code>end<\/code> · <code>copy running-config startup-config<\/code> (Entrée pour confirmer)',n=>saved(n,'sw'),{ptw:'Pour la vérifier, colle aussi « show startup-config » du switch.'})],
  recap:['hostname, enable secret, line console 0 / line vty 0 15 + password + login.','interface vlan 1 + ip address + no shutdown = adresse de gestion.','ip default-gateway pour un switch de niveau 2.','copy running-config startup-config pour sauvegarder.']},
 {id:'s3',niv:'Facile',t:'VLAN et trunk',dur:30,
  notion:{quoi:'Deux services (Compta en VLAN 10, RH en VLAN 20) répartis sur deux switchs reliés par un trunk.',mots:[['VLAN','Réseau local virtuel : des ports d’un même switch séparés comme s’ils étaient sur deux switchs différents.'],['Port access','Port d’un seul VLAN, pour un PC.'],['Trunk (802.1Q)','Lien qui transporte plusieurs VLAN ; chaque trame porte une étiquette avec son numéro de VLAN.']]},
  topo:()=>mk(n=>{n.add('switch',{id:'s1',name:'SW1',x:190,y:120});n.add('switch',{id:'s2',name:'SW2',x:530,y:120});
   pc(n,'pa','PC-A',90,300,{ip:'192.168.10.1',mask:'255.255.255.0'});pc(n,'pb','PC-B',270,300,{ip:'192.168.20.1',mask:'255.255.255.0'});pc(n,'pc','PC-C',450,300,{ip:'192.168.10.2',mask:'255.255.255.0'});pc(n,'pd','PC-D',630,300,{ip:'192.168.20.2',mask:'255.255.255.0'});
   n.link('pa','Fa0','s1','Fa0/1');n.link('pb','Fa0','s1','Fa0/2');n.link('pc','Fa0','s2','Fa0/1');n.link('pd','Fa0','s2','Fa0/2');n.link('s1','Gi0/1','s2','Gi0/1')}),
  tasks:[T('Sur SW1 puis sur SW2 : crée le VLAN 10 nommé COMPTA et le VLAN 20 nommé RH.','Clique sur chaque switch → Terminal. Les VLAN se créent en configuration globale, sur les deux switchs.','<code>enable<\/code> · <code>configure terminal<\/code> · <code>vlan 10<\/code> · <code>name COMPTA<\/code> · <code>vlan 20<\/code> · <code>name RH<\/code> · <code>exit<\/code>',n=>['s1','s2'].every(s=>swv(n,s,10,'COMPTA')&&swv(n,s,20,'RH'))),
   T('Sur SW1 et SW2 : mets le port Fa0/1 dans le VLAN 10 et le port Fa0/2 dans le VLAN 20 (ports des PC, en mode access).','Un port « access » appartient à un seul VLAN : c’est le cas d’un port de PC. On entre dans le port, on le met en access, puis on choisit le VLAN.','<code>interface fa0/1<\/code> · <code>switchport mode access<\/code> · <code>switchport access vlan 10<\/code> · <code>interface fa0/2<\/code> · <code>switchport mode access<\/code> · <code>switchport access vlan 20<\/code>',n=>['s1','s2'].every(s=>acc(n,s,'Fa0/1',10)&&acc(n,s,'Fa0/2',20))),
   T('Sur SW1 et SW2 : mets le port Gi0/1 (le câble entre les deux switchs) en trunk.','Un trunk transporte plusieurs VLAN sur un seul câble. Il faut le régler des deux côtés.','<code>interface gi0/1<\/code> · <code>switchport mode trunk<\/code>',n=>trk(n,'s1','Gi0/1')&&trk(n,'s2','Gi0/1')),
   T('Test : depuis PC-A, ping vers PC-C (192.168.10.2 : même VLAN, autre switch) réussi.','Clique sur PC-A → Invite de commandes.','PC-A : <code>ping 192.168.10.2<\/code>',n=>pinged(n,'pa','192.168.10.2'),{stick:1}),
   T('Test : depuis PC-B, ping vers PC-D (192.168.20.2) réussi.','Clique sur PC-B → Invite de commandes.','PC-B : <code>ping 192.168.20.2<\/code>',n=>pinged(n,'pb','192.168.20.2'),{stick:1})],
  recap:['vlan + name crée le VLAN ; switchport access vlan y range un port.','switchport mode trunk sur les liens entre switchs.','show vlan brief et show interfaces trunk pour vérifier.']},
 {id:'s4',niv:'Moyen',t:'Router-on-a-stick',dur:35,
  notion:{quoi:'Un seul câble entre le routeur et le switch transporte deux VLAN ; le routeur a une sous-interface par VLAN et route entre eux.',mots:[['Sous-interface','Interface virtuelle (g0/0.10) créée sur un port physique, une par VLAN.'],['encapsulation dot1Q','Dit à la sous-interface quel VLAN elle sert (étiquette 802.1Q).'],['Passerelle','Adresse du routeur dans le réseau du PC : la sortie vers les autres réseaux.']]},
  topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:330,y:20});n.add('switch',{id:'sw1',name:'SW1',x:330,y:220});
   pc(n,'pa','PC-10',170,390,{ip:'192.168.10.1',mask:'255.255.255.0',gw:'192.168.10.254'});pc(n,'pb','PC-20',490,390,{ip:'192.168.20.1',mask:'255.255.255.0',gw:'192.168.20.254'});
   n.link('r1','Gi0/0','sw1','Gi0/1');n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2')}),
  tasks:[T('Sur SW1 : port Fa0/1 dans le VLAN 10, port Fa0/2 dans le VLAN 20 (mode access).','Clique sur SW1 → Terminal. Si le VLAN n’existe pas, switchport access vlan le crée.','<code>enable<\/code> · <code>configure terminal<\/code> · <code>interface fa0/1<\/code> · <code>switchport mode access<\/code> · <code>switchport access vlan 10<\/code> · <code>interface fa0/2<\/code> · <code>switchport mode access<\/code> · <code>switchport access vlan 20<\/code>',n=>acc(n,'sw1','Fa0/1',10)&&acc(n,'sw1','Fa0/2',20)),
   T('Sur SW1 : mets le port Gi0/1 (le câble vers R1) en trunk.','Ce câble doit transporter les deux VLAN jusqu’au routeur.','<code>interface gi0/1<\/code> · <code>switchport mode trunk<\/code>',n=>trk(n,'sw1','Gi0/1')),
   T('Sur R1 : allume le port physique G0/0 (sans lui donner d’adresse).','Clique sur R1 → Terminal. Les sous-interfaces (G0/0.10, G0/0.20) ne marchent que si le port physique est allumé.','<code>enable<\/code> · <code>configure terminal<\/code> · <code>interface g0/0<\/code> · <code>no shutdown<\/code>',n=>!RTR.ifc(D(n,'r1'),'Gi0/0').shut),
   T('Sur R1 : crée la sous-interface G0/0.10 pour le VLAN 10, avec l’adresse 192.168.10.254 / 255.255.255.0 (la passerelle du VLAN 10).','Une sous-interface est un « morceau » du port G0/0, un par VLAN. D’abord on dit quel VLAN elle reçoit (encapsulation), ensuite on lui donne l’adresse.','<code>interface g0/0.10<\/code> · <code>encapsulation dot1Q 10<\/code> · <code>ip address 192.168.10.254 255.255.255.0<\/code>',n=>{const c=RTR.ifc(D(n,'r1'),'Gi0/0.10');return!!c.enc&&c.enc.v===10&&c.ip==='192.168.10.254'&&ip.maskP(c.mask)===24}),
   T('Sur R1 : crée la sous-interface G0/0.20 pour le VLAN 20, avec l’adresse 192.168.20.254 / 255.255.255.0.','Même chose que pour le VLAN 10.','<code>interface g0/0.20<\/code> · <code>encapsulation dot1Q 20<\/code> · <code>ip address 192.168.20.254 255.255.255.0<\/code>',n=>{const c=RTR.ifc(D(n,'r1'),'Gi0/0.20');return!!c.enc&&c.enc.v===20&&c.ip==='192.168.20.254'&&ip.maskP(c.mask)===24}),
   T('Test final : depuis PC-10, ping vers PC-20 (192.168.20.1, autre VLAN) réussi.','Le paquet monte au routeur par le VLAN 10 et redescend par le VLAN 20. Clique sur PC-10 → Invite de commandes.','PC-10 : <code>ping 192.168.20.1<\/code>',n=>pinged(n,'pa','192.168.20.1'),{stick:1})],
  recap:['Port du switch vers le routeur en trunk.','Une sous-interface par VLAN : encapsulation dot1Q N puis ip address.','La passerelle des PC = l’adresse de la sous-interface de leur VLAN.']},
 {id:'s5',niv:'Moyen',t:'Routes statiques',dur:40,
  notion:{quoi:'Trois routeurs en ligne : chacun ne connaît que ses réseaux directement branchés ; on lui indique les autres à la main.',mots:[['Route statique','ip route réseau masque prochain-saut : « pour aller vers ce réseau, passe par ce voisin ».'],['Route par défaut','ip route 0.0.0.0 0.0.0.0 prochain-saut : pour tout réseau inconnu.'],['DCE / DTE','Les deux bouts d’un câble série ; le DCE donne l’horloge (clock rate).']]},
  topo:topo3,tasks:[...IF3,
   T('Sur R1 : ajoute une route pour joindre le réseau 192.168.3.0/24 (le LAN de R3), en passant par R2 (10.0.0.2).','Un routeur ne connaît que les réseaux branchés sur lui. Pour les autres, on lui donne une route : réseau, masque, puis l’adresse du routeur voisin.','R1 → Terminal : <code>ip route 192.168.3.0 255.255.255.0 10.0.0.2<\/code> (ou une route par défaut : <code>ip route 0.0.0.0 0.0.0.0 10.0.0.2<\/code>)',n=>knows(n,'r1','192.168.3.0/24')),
   T('Sur R3 : ajoute une route vers 192.168.1.0/24 (le LAN de R1), en passant par R2 (10.0.0.5).','Il faut aussi le chemin du retour, sinon les réponses se perdent.','R3 → Terminal : <code>ip route 192.168.1.0 255.255.255.0 10.0.0.5<\/code> (ou une route par défaut)',n=>knows(n,'r3','192.168.1.0/24')),
   T('Sur R2 : ajoute les routes vers les deux LAN (192.168.1.0/24 par R1 et 192.168.3.0/24 par R3).','R2 est au milieu : il lui faut une route de chaque côté.','R2 → Terminal : <code>ip route 192.168.1.0 255.255.255.0 10.0.0.1<\/code> · <code>ip route 192.168.3.0 255.255.255.0 10.0.0.6<\/code>',n=>knows(n,'r2','192.168.1.0/24')&&knows(n,'r2','192.168.3.0/24')),
   PING3],
  recap:['Chaque routeur doit connaître l’aller ET le retour.','Le prochain saut est l’adresse du voisin, dans le réseau commun.','show ip route : C = branché, S = statique.']},
 {id:'s6',niv:'Moyen',t:'Routage dynamique RIP v2',dur:35,
  notion:{quoi:'Les mêmes trois routeurs, mais ils s’échangent leurs routes tout seuls avec RIP.',mots:[['RIP','Protocole de routage : chaque routeur envoie sa table à ses voisins toutes les 30 s. Métrique = nombre de sauts (15 max).'],['network','Active RIP sur les interfaces de ce réseau (par classe) et annonce ce réseau.'],['no auto-summary','Empêche RIP v2 de résumer les réseaux par classe.']]},
  topo:topo3,tasks:[...IF3,
   T('Sur R1, R2 et R3 : active RIP version 2, sans résumé automatique (no auto-summary).','Clique sur chaque routeur → Terminal. RIP est un protocole de routage : les routeurs s’échangent leurs réseaux tout seuls.','<code>router rip<\/code> · <code>version 2<\/code> · <code>no auto-summary<\/code>',n=>['r1','r2','r3'].every(r=>{const c=D(n,r).cfg.run.rip;return c&&c.v===2&&!c.auto})),
   T('Sur chaque routeur : annonce ses réseaux branchés dans RIP (commande network).','Toujours dans <code>router rip<\/code>. Une ligne network par réseau branché, écrit par classe (10.0.0.0, 192.168.1.0…).','R1 : <code>network 192.168.1.0<\/code> · <code>network 10.0.0.0<\/code> ; R2 : <code>network 10.0.0.0<\/code> ; R3 : <code>network 10.0.0.0<\/code> · <code>network 192.168.3.0<\/code>',
    n=>knowsBy(n,'r1','192.168.3.0/24','R')&&knowsBy(n,'r3','192.168.1.0/24','R')),
   T('Sur R1 et R3 : n’envoie pas de messages RIP vers les PC (passive-interface sur G0/0).','Les PC n’ont rien à faire des mises à jour RIP : on rend « passive » l’interface qui va vers eux.','Dans <code>router rip<\/code> : <code>passive-interface g0/0<\/code>',n=>(D(n,'r1').cfg.run.rip||{pas:[]}).pas.includes('Gi0/0')&&(D(n,'r3').cfg.run.rip||{pas:[]}).pas.includes('Gi0/0')),
   PING3],
  recap:['router rip · version 2 · no auto-summary · network par réseau branché.','Routes « R » dans show ip route, distance 120.','passive-interface vers les PC.']},
 {id:'s7',niv:'Moyen',t:'OSPF en zone 0',dur:35,
  notion:{quoi:'Les trois routeurs utilisent OSPF : chacun connaît toute la carte et calcule le plus court chemin.',mots:[['OSPF','Protocole à état de liens ; les voisins se découvrent par des Hello (10 s) ; coût = 10^8 / débit.'],['Masque générique','L’inverse du masque : 0.0.0.255 pour un /24, 0.0.0.3 pour un /30.'],['area 0','La zone principale d’OSPF.']]},
  topo:topo3,tasks:[...IF3,
   T('Sur R1, R2 et R3 : active OSPF (processus 1) et annonce chaque réseau branché dans la zone 0.','Dans <code>router ospf 1<\/code>, une ligne network par réseau : adresse du réseau + masque générique (l’inverse du masque : 0.0.0.255 pour un /24, 0.0.0.3 pour un /30) + area 0.','R1 : <code>router ospf 1<\/code> · <code>network 192.168.1.0 0.0.0.255 area 0<\/code> · <code>network 10.0.0.0 0.0.0.3 area 0<\/code> (même principe sur R2 et R3 avec leurs réseaux)',
    n=>knowsBy(n,'r1','192.168.3.0/24','O')&&knowsBy(n,'r3','192.168.1.0/24','O')),
   T('Donne un identifiant OSPF (router-id) à chaque routeur : 1.1.1.1 pour R1, 2.2.2.2 pour R2, 3.3.3.3 pour R3.','Dans <code>router ospf 1<\/code>. Si tu le tapes après les network, il faut relancer OSPF : clear ip ospf process (en mode #).','<code>router-id 1.1.1.1<\/code> (puis, si besoin : <code>end<\/code> · <code>clear ip ospf process<\/code> · <code>yes<\/code>)',n=>['1.1.1.1','2.2.2.2','3.3.3.3'].every((x,i)=>{const d=D(n,'r'+(i+1));return d.ospf&&d.ospf.rid===ip.n(x)})),
   PING3],
  recap:['router ospf 1 · network adresse masque-générique area 0.','show ip ospf neighbor : FULL = voisin complet.','Routes « O » dans show ip route, distance 110.']},
 {id:'s8',niv:'Avancé',t:'Serveur DHCP et DNS',dur:35,
  notion:{quoi:'Le serveur SRV, branché dans le même réseau que les PC, leur donne automatiquement une adresse (DHCP) et traduit les noms en adresses (DNS). Tout se règle dans la fenêtre du serveur.',mots:[['DHCP','Service qui donne automatiquement une adresse IP, un masque, une passerelle et un DNS aux PC.'],['Pool DHCP','La réserve d’adresses que le serveur prête : première adresse, masque, passerelle, DNS et nombre d’adresses.'],['DNS','Service qui traduit un nom (www.tssr.lan) en adresse IP.'],['APIPA','Adresse 169.254.x.x qu’un PC se donne tout seul quand aucun serveur DHCP ne lui répond.']]},
  topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:330,y:60});n.add('switch',{id:'sw1',name:'SW1',x:330,y:220});
   pc(n,'pa','PC1',140,390,{dhcp:true});pc(n,'pb','PC2',330,410,{dhcp:true});n.add('server',{id:'srv',name:'SRV',x:540,y:380,cfg:{}});
   n.link('r1','Gi0/0','sw1','Gi0/1');n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');n.link('srv','Fa0','sw1','Fa0/3')}),
  tasks:[T('Sur R1 : donne l’adresse 192.168.1.1 / 255.255.255.0 au port G0/0 et allume-le (c’est la passerelle des PC).','Clique sur R1 → Terminal. Va dans l’interface, donne l’adresse, puis allume-la.','<code>enable<\/code> · <code>configure terminal<\/code> · <code>interface g0/0<\/code> · <code>ip address 192.168.1.1 255.255.255.0<\/code> · <code>no shutdown<\/code>',n=>rif(n,'r1','Gi0/0','192.168.1.1',24)),
   T('Sur SRV : adresse fixe 192.168.1.10 / 255.255.255.0, passerelle 192.168.1.1.','Un serveur garde toujours la même adresse : clique sur SRV → Configuration IP → Statique.','SRV → Configuration IP : <code>192.168.1.10<\/code> · <code>255.255.255.0<\/code> · passerelle <code>192.168.1.1<\/code>',n=>hip(n,'srv','192.168.1.10',24)&&hgw(n,'srv','192.168.1.1')),
   T('Sur SRV : active le service DHCP et crée le pool LAN pour les PC (passerelle 192.168.1.1, DNS 192.168.1.10).','Clique sur SRV → onglet Services → Service DHCP : coche Activé, remplis les cases, puis « Ajouter le pool ».','Nom <code>LAN<\/code> · Première adresse <code>192.168.1.100<\/code> · Masque <code>255.255.255.0<\/code> · Passerelle <code>192.168.1.1<\/code> · DNS <code>192.168.1.10<\/code> · Nombre d’adresses <code>50<\/code>',
    n=>{const v=D(n,'srv').cfg.svc.dhcp;return v.on&&(v.pools||[]).some(p=>ip.n(p.start)!=null&&ip.maskP(p.mask)===24&&ip.net(ip.n(p.start),24)===ip.n('192.168.1.0')&&p.gw==='192.168.1.1')},{pt:'manual',ptw:'Le service DHCP d’un serveur Packet Tracer ne se voit pas dans le texte : vérifie que PC1 reçoit bien une adresse.'}),
   T('Vérifie que PC1 a reçu une adresse en 192.168.1.x.','Si PC1 a une adresse 169.254.x.x, il a demandé avant que le serveur soit prêt : clique sur PC1 → Configuration IP → Renouveler.','PC1 : <code>ipconfig /renew<\/code> puis <code>ipconfig<\/code>',n=>{const d=D(n,'pa');if(d&&d.cfg.ptdhcp)return ip.net(ip.n(d.cfg.ip),24)===ip.n('192.168.1.0');return!!(d.dh&&!d.dh.apipa&&ip.net(d.dh.a,24)===ip.n('192.168.1.0'))}),
   T('Sur SRV : service DNS, nom www.tssr.lan → 192.168.1.10. Puis depuis PC1 : ping www.tssr.lan réussi.','Clique sur SRV → onglet Services → Service DNS : coche Activé et ajoute le nom.','SRV → Services → DNS : nom <code>www.tssr.lan<\/code>, adresse <code>192.168.1.10<\/code> ; puis PC1 : <code>ping www.tssr.lan<\/code>',n=>pinged(n,'pa','192.168.1.10'),{stick:1,pt:'manual',ptw:'Le service DNS du serveur ne se voit pas dans le texte : fais le ping www.tssr.lan dans Packet Tracer.'})],
  recap:['Un serveur a une adresse fixe ; les PC sont en DHCP.','Fenêtre Services du serveur : coche Activé, puis un pool = première adresse + masque + passerelle + DNS + nombre d’adresses.','Un PC en 169.254.x.x n’a pas eu de réponse DHCP : corrige, puis Renouveler.']},
 {id:'s9',niv:'Avancé',t:'Spanning Tree (STP)',dur:30,hc:1,
  notion:{quoi:'Trois switchs en triangle : STP bloque un port pour éviter la boucle. On choisit qui est le pont racine.',mots:[['Pont racine','Le switch de plus petite priorité (puis de plus petite MAC). Tous les chemins sont calculés vers lui.'],['Port bloqué (Alternate)','Port coupé par STP pour casser la boucle ; il sert de secours.'],['portfast','Le port passe tout de suite en transmission : seulement vers un PC.']]},
  topo:topoStp,tasks:[T('Regarde quel switch est le pont racine (le switch « chef » de Spanning Tree).','Clique sur un switch → onglet STP, ou tape show spanning-tree. Le pont racine affiche « This bridge is the root ».','Sur chaque switch : <code>show spanning-tree<\/code>',n=>true,{info:1}),
   T('Sur SW3 : fais-en le pont racine du VLAN 1.','Le pont racine est celui qui a la priorité la plus basse. Root primary la baisse automatiquement.','SW3 → Terminal : <code>spanning-tree vlan 1 root primary<\/code> (ou <code>spanning-tree vlan 1 priority 4096<\/code>)',n=>['s1','s2','s3'].every(s=>D(n,s).stp&&D(n,s).stp[1]&&D(n,s).stp[1].rootDev==='s3')),
   T('Sur SW3 : active portfast sur Fa0/1 et Fa0/2 (les ports des PC).','Portfast fait passer le port tout de suite en transmission : utile pour un PC, jamais vers un switch.','<code>interface range fa0/1 - 2<\/code> · <code>spanning-tree portfast<\/code>',n=>SW.ifc(D(n,'s3'),'Fa0/1').pf&&SW.ifc(D(n,'s3'),'Fa0/2').pf),
   T('Sur SW3 : active BPDU Guard sur ces deux ports.','Protection : si quelqu’un branche un switch sur ce port, le port se coupe.','Toujours dans <code>interface range fa0/1 - 2<\/code> : <code>spanning-tree bpduguard enable<\/code>',n=>SW.ifc(D(n,'s3'),'Fa0/1').bg&&SW.ifc(D(n,'s3'),'Fa0/2').bg),
   T('Sur les trois switchs : passe en Rapid PVST+ (la version rapide de Spanning Tree).','En configuration globale, sur chaque switch.','<code>spanning-tree mode rapid-pvst<\/code>',n=>['s1','s2','s3'].every(s=>S.STP.cfg(D(n,s)).mode==='rapid-pvst')),
   T('Test final : depuis PC1, ping 192.168.1.11 réussi.','Spanning Tree ne bloque qu’un lien entre switchs : le réseau marche toujours.','PC1 : <code>ping 192.168.1.11<\/code>',n=>pinged(n,'pa','192.168.1.11'),{stick:1})],
  recap:['La plus petite priorité devient racine : spanning-tree vlan N root primary.','Un port Altn bloqué casse la boucle.','portfast + bpduguard sur les ports des PC ; rapid-pvst pour une convergence rapide.']},
 {id:'s10',niv:'Avancé',t:'Passerelle de secours HSRP',dur:35,hc:1,
  notion:{quoi:'Deux routeurs partagent l’adresse 192.168.1.254 : si R1 tombe, R2 prend le relais sans toucher aux PC.',mots:[['Adresse virtuelle','L’adresse de passerelle donnée aux PC ; elle n’appartient à aucun routeur en particulier.'],['Active / Standby','L’actif répond pour l’adresse virtuelle ; le Standby le surveille (Hello toutes les 3 s).'],['preempt','Permet au routeur de plus haute priorité de reprendre le rôle actif quand il revient.']]},
  topo:topoHsrp,tasks:[T('Sur R1 et R2 : adresse du port G0/0, allumé. R1 : 192.168.1.1/24. R2 : 192.168.1.2/24.','Sur chaque routeur : interface, ip address, no shutdown.','R1 : <code>interface g0/0<\/code> · <code>ip address 192.168.1.1 255.255.255.0<\/code> · <code>no shutdown<\/code> (R2 : 192.168.1.2)',n=>rif(n,'r1','Gi0/0','192.168.1.1',24)&&rif(n,'r2','Gi0/0','192.168.1.2',24)),
   T('Sur R1 et R2 : groupe HSRP 1 avec l’adresse virtuelle 192.168.1.254 (la passerelle des PC).','Dans l’interface G0/0 de chaque routeur. L’adresse virtuelle est partagée : c’est elle que les PC utilisent.','<code>interface g0/0<\/code> · <code>standby 1 ip 192.168.1.254<\/code>',n=>['r1','r2'].every(r=>{const s=RTR.ifc(D(n,r),'Gi0/0').sb;return s&&s['1']&&(s['1'].ip==='192.168.1.254')})),
   T('Sur R1 : rends-le prioritaire (priorité 110) et autorise-le à reprendre la main (preempt).','La plus haute priorité devient le routeur actif ; preempt lui permet de reprendre sa place après une panne.','R1, dans <code>interface g0/0<\/code> : <code>standby 1 priority 110<\/code> · <code>standby 1 preempt<\/code>',n=>{const s=(RTR.ifc(D(n,'r1'),'Gi0/0').sb||{})['1'];return!!s&&s.pri===110&&s.pre}),
   T('Vérifie : R1 est « Active » et R2 « Standby ».','L’élection prend environ 20 s : le bouton ×10 accélère le temps.','<code>show standby brief<\/code>',n=>hsSt(n,'r1')==='Active'&&hsSt(n,'r2')==='Standby'),
   T('Test : depuis PC1, ping vers la passerelle virtuelle 192.168.1.254 réussi.','C’est l’adresse partagée qui répond.','PC1 : <code>ping 192.168.1.254<\/code>',n=>pinged(n,'pa','192.168.1.254'),{stick:1}),
   T('Simule une panne : éteins G0/0 sur R1 ; R2 doit devenir « Active ».','Attends environ 10 s : c’est le temps au bout duquel R2 considère que R1 ne répond plus.','R1 : <code>interface g0/0<\/code> · <code>shutdown<\/code>',n=>hsSt(n,'r2')==='Active',{stick:1,pt:'manual',ptw:'Test de panne : fais-le dans Packet Tracer (show standby brief sur R2 après le shutdown).'}),
   T('Rallume G0/0 sur R1 : grâce à preempt, R1 redevient « Active ».','no shutdown, puis patiente quelques secondes.','R1 : <code>interface g0/0<\/code> · <code>no shutdown<\/code>',n=>hsSt(n,'r1')==='Active'&&hsSt(n,'r2')==='Standby'&&!RTR.ifc(D(n,'r1'),'Gi0/0').shut,{after:5,pt:'manual',ptw:'Retour de R1 : vérifie dans Packet Tracer que R1 redevient Active.'})],
  recap:['standby N ip <virtuelle> sur chaque routeur du groupe.','standby N priority + preempt pour choisir l’actif.','Les PC ont l’adresse virtuelle comme passerelle.']},
 {id:'s11',niv:'Dépannage',t:'Dépannage : le petit bureau',dur:25,
  notion:{quoi:'Un réseau déjà monté où 4 choses ne vont pas. Utilise le bouton 🩺 Diagnostiquer et les commandes de vérification.',mots:[['Méthode','Partir du symptôme (le ping échoue), tester couche par couche : câble, adresse, passerelle, routeur.'],['ipconfig','Affiche l’adresse, le masque et la passerelle du PC.'],['show ip interface brief','État et adresse de chaque interface du routeur.']]},
  topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:350,y:40});n.add('switch',{id:'sw',name:'SW1',x:350,y:200});
   pc(n,'p1','PC1',170,380,{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.254'});pc(n,'p2','PC2',350,400,{ip:'192.168.1.12',mask:'255.255.255.0',gw:'192.168.1.1'});pc(n,'p3','PC3',530,380,{ip:'192.168.1.13',mask:'255.255.0.0',gw:'192.168.1.254'});
   n.add('server',{id:'srv',name:'SRV',x:620,y:40,cfg:{ip:'10.10.10.10',mask:'255.255.255.0',gw:'10.10.10.254'}});
   n.link('p1','Fa0','sw','Fa0/1',{kind:'cross'});n.link('p2','Fa0','sw','Fa0/2');n.link('p3','Fa0','sw','Fa0/3');n.link('r1','Gi0/0','sw','Gi0/1');n.link('srv','Fa0','r1','Gi0/1');
   const r=n.devs.r1;set(r,'Gi0/0','ip','192.168.1.254');set(r,'Gi0/0','mask','255.255.255.0');set(r,'Gi0/0','shut',false);set(r,'Gi0/1','ip','10.10.10.254');set(r,'Gi0/1','mask','255.255.255.0')}),
  tasks:[T('Panne 1 : PC1 ne joint personne. Trouve la cause et corrige.','Regarde le câble entre PC1 et le switch : est-ce le bon type ?','Clique sur le câble PC1–SW1 : il faut un câble droit (PC ↔ switch).',n=>n.links.some(l=>(l.a.d==='p1'||l.b.d==='p1')&&n.cableOk(l))),
   T('Panne 2 : le serveur SRV ne répond à personne. Corrige R1.','Sur R1, show ip interface brief : un port est-il éteint (administratively down) ?','R1 → Terminal : <code>interface g0/1<\/code> · <code>no shutdown<\/code>',n=>rup(n,'r1','Gi0/1')),
   T('Panne 3 : PC2 joint son réseau mais pas le serveur. Corrige sa configuration.','Compare la passerelle de PC2 avec l’adresse de R1 dans ce réseau.','PC2 → Configuration IP : passerelle <code>192.168.1.254<\/code>',n=>hgw(n,'p2','192.168.1.254')),
   T('Panne 4 : PC3 a un mauvais masque. Corrige-le.','Les autres PC sont en /24.','PC3 → Configuration IP : masque <code>255.255.255.0<\/code>',n=>ip.maskP(D(n,'p3').cfg.mask)===24),
   T('Test final : PC1, PC2 et PC3 pinguent le serveur 10.10.10.10.','Un ping depuis chaque PC.','Sur chaque PC : <code>ping 10.10.10.10<\/code>',n=>['p1','p2','p3'].every(p=>pinged(n,p,'10.10.10.10')),{stick:1})],
  recap:['Câble : droit entre PC et switch.','Interface de routeur : no shutdown.','Passerelle = adresse du routeur dans le réseau du PC ; même masque pour tout le réseau.']},
 {id:'s12',niv:'Dépannage',t:'Dépannage : VLAN et trunk',dur:30,
  notion:{quoi:'Deux switchs, VLAN 10 et 20 : quatre erreurs empêchent les PC d’un même VLAN de se joindre.',mots:[['show vlan brief','Liste des VLAN et des ports access de chacun.'],['show interfaces trunk','Ports en trunk, VLAN natif et VLAN autorisés.'],['VLAN natif','VLAN des trames sans étiquette sur un trunk : il doit être le même des deux côtés.']]},
  topo:()=>mk(n=>{n.add('switch',{id:'s1',name:'SW1',x:190,y:120});n.add('switch',{id:'s2',name:'SW2',x:530,y:120});
   pc(n,'pa','PC-A',90,300,{ip:'192.168.10.1',mask:'255.255.255.0'});pc(n,'pb','PC-B',270,300,{ip:'192.168.20.1',mask:'255.255.255.0'});pc(n,'pc','PC-C',450,300,{ip:'192.168.10.2',mask:'255.255.255.0'});pc(n,'pd','PC-D',630,300,{ip:'192.168.20.2',mask:'255.255.255.0'});
   n.link('pa','Fa0','s1','Fa0/1');n.link('pb','Fa0','s1','Fa0/2');n.link('pc','Fa0','s2','Fa0/1');n.link('pd','Fa0','s2','Fa0/2');n.link('s1','Gi0/1','s2','Gi0/1');
   for(const k of['s1','s2']){const d=n.devs[k];d.cfg.vlans['10']={n:'COMPTA'};d.cfg.vlans['20']={n:'RH'};set(d,'Fa0/1','mode','access');set(d,'Fa0/2','mode','access');set(d,'Fa0/1','av',10);set(d,'Fa0/2','av',20);set(d,'Gi0/1','mode','trunk')}
   set(n.devs.s2,'Fa0/1','av',20);set(n.devs.s1,'Gi0/1','al','1,10');set(n.devs.s2,'Gi0/1','nv',99);n.devs.s2.cfg.vlans['99']={n:'VLAN0099'};delete n.devs.s2.cfg.vlans['20'];n.devs.s2.cfg.vlans['20']={n:'RH'}}),
  tasks:[T('Panne 1 : PC-C est dans le mauvais VLAN. Corrige SW2.','Sur SW2, show vlan brief : dans quel VLAN est le port de PC-C ?','SW2 → Terminal : <code>interface fa0/1<\/code> · <code>switchport access vlan 10<\/code>',n=>acc(n,'s2','Fa0/1',10)),
   T('Panne 2 : le VLAN 20 ne passe pas le trunk de SW1. Corrige.','Sur SW1, show interfaces trunk : regarde la ligne « Vlans allowed » (les VLAN autorisés).','SW1 : <code>interface gi0/1<\/code> · <code>switchport trunk allowed vlan add 20<\/code> (ou <code>switchport trunk allowed vlan all<\/code>)',n=>VL.has(SW.ifc(D(n,'s1'),'Gi0/1').al,20)),
   T('Panne 3 : le VLAN natif n’est pas le même des deux côtés du trunk. Remets le même.','Le VLAN natif est celui qui passe sans étiquette sur le trunk. show interfaces trunk des deux côtés.','SW2 : <code>interface gi0/1<\/code> · <code>switchport trunk native vlan 1<\/code>',n=>SW.ifc(D(n,'s1'),'Gi0/1').nv===SW.ifc(D(n,'s2'),'Gi0/1').nv),
   T('Test final : PC-A joint 192.168.10.2 et PC-B joint 192.168.20.2.','Un ping depuis chacun.','PC-A : <code>ping 192.168.10.2<\/code> ; PC-B : <code>ping 192.168.20.2<\/code>',n=>pinged(n,'pa','192.168.10.2')&&pinged(n,'pb','192.168.20.2'),{stick:1})],
  recap:['show vlan brief : le bon port dans le bon VLAN.','show interfaces trunk : VLAN autorisés et VLAN natif identiques des deux côtés.']}
];
LABS.forEach((l,i)=>{l.n=i+1;l.lbl='Lab '+(i+1)});
S.LABH={D,hip,hgw,rif,rup,knows,knowsBy,linked,swv,acc,trk,saved,hsSt,T,mk,pc,set};
S.LABS=LABS;
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 7 : correction d'un travail Packet Tracer à partir du TEXTE que Packet Tracer affiche
   (show running-config, show cdp neighbors, show mac address-table, show arp, show vlan brief, ipconfig /all).
   Aucun fichier .pkt n'est lu : l'élève copie-colle ce que montrent les terminaux. Le réseau est reconstruit dans le simulateur
   (la configuration est retapée ligne par ligne dans le terminal IOS simulé), puis corrigé (lab guidé, diagnostic, pings). */
(function(G){
const S=G.SIMU;if(!S||!S.IOS)return;
const {ip,Net,ROLES,IOS}=S;const RTR=ROLES.router;

/* noms d'interfaces : « Fas 0/1 », « FastEthernet0/1 », « Gig0/0 », « Ser 0/0/0 » → Fa0/1, Gi0/0, Se0/0/0 */
function ifShort(s){const m=/^(fa|fas|fastethernet|gi|gig|gigabitethernet|se|ser|serial|eth|ethernet)\s*(\d+(?:\/\d+)*(?:\.\d+)?)$/i.exec(String(s).trim());if(!m)return null;
 const t=m[1].toLowerCase();return(t.startsWith('fa')?'Fa':t.startsWith('gi')?'Gi':t.startsWith('se')?'Se':'Fa')+m[2]}
const macN=s=>{const h=String(s).toLowerCase().replace(/[^0-9a-f]/g,'');return h.length===12?h.slice(0,4)+'.'+h.slice(4,8)+'.'+h.slice(8):null};
const IPRE=/\b(\d{1,3}(?:\.\d{1,3}){3})\b/;

/* découpe le texte collé en blocs : {dev, cmd, kind, lines} ; un PC = une ligne avec son nom, puis « C:\>ipconfig /all » */
function split(text){const L=String(text||'').replace(/\r/g,'').split('\n').map(l=>l.replace(/\s*--More--\s*/g,'').replace(/[\b]/g,''));const B=[];let cur=null,lastWord='';
 const kindOf=c=>{c=c.trim().toLowerCase().replace(/\s+/g,' ');
  if(/^(do )?sh(o(w)?)? run(n(i(n(g(-config)?)?)?)?)?/.test(c))return'run';if(/^(do )?sh(o(w)?)? start/.test(c))return'start';
  if(/^(do )?sh(o(w)?)? cdp n/.test(c))return'cdp';if(/^(do )?sh(o(w)?)? mac/.test(c))return'mac';if(/^(do )?sh(o(w)?)? (ip )?arp/.test(c))return'arp';
  if(/^(do )?sh(o(w)?)? vl(an)? br/.test(c)||/^(do )?sh(o(w)?)? vlan$/.test(c))return'vlan';if(/^ipconfig( \/all)?$/.test(c))return'ipc';return'other'};
 for(const raw of L){const l=raw.replace(/\s+$/,'');
  const pc=/^\s*[A-Z]:\\>\s*(.*)$/i.exec(l);
  if(pc){const k=kindOf(pc[1]);cur={dev:lastWord||'PC',host:1,cmd:pc[1],kind:k,lines:[]};B.push(cur);continue}
  const pr=/^([A-Za-z][\w.-]{0,62})(\([\w-]+\))?[#>]\s*(.*)$/.exec(l);
  if(pr&&!/^\s/.test(l)){if(!pr[3]){cur=null;continue}const k=kindOf(pr[3]);cur={dev:pr[1],cmd:pr[3],kind:k,lines:[]};B.push(cur);continue}
  if(cur)cur.lines.push(l);
  const w=l.trim();lastWord=/^[A-Za-z][\w.-]{0,30}$/.test(w)?w:(w?'':lastWord)}
 return B}

/* ---- lecture des sorties ---- */
function pCdp(lines){const R=[],IF='((?:fas|fa|gig|gi|ser|se|eth)\\s?\\d+(?:\\/\\d+)*)';const re=new RegExp('^(\\S+)\\s+'+IF+'\\s+\\d+\\s+.*?\\s'+IF+'\\s*$','i');
 for(const l of lines){const m=re.exec(l.trim());if(m&&!/^device/i.test(m[1]))R.push({peer:m[1].split('.')[0],lp:ifShort(m[2]),pp:ifShort(m[3])})}return R}
function pMac(lines){const R=[];for(const l of lines){const m=/^\s*(\d+)\s+([0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4})\s+(\S+)\s+(\S+)\s*$/i.exec(l);if(m&&!/^cpu$/i.test(m[4]))R.push({vlan:+m[1],mac:macN(m[2]),port:ifShort(m[4])})}return R}
function pArp(lines){const R=[];for(const l of lines){const m=/^\s*Internet\s+(\d+\.\d+\.\d+\.\d+)\s+(\S+)\s+([0-9a-f.]{14})\s+ARPA\s+(\S+)/i.exec(l);if(m)R.push({ip:m[1],own:m[2]==='-',mac:macN(m[3]),port:ifShort(m[4])})}return R}
function pVlan(lines){const R=[];for(const l of lines){const m=/^(\d{1,4})\s+(\S+)\s+(active|act\/unsup|suspended|act\/lshut)/i.exec(l);if(m&&+m[1]>1&&+m[1]<1002)R.push({v:+m[1],n:m[2]})}return R}
function pIpc(lines){const o={};const get=(re)=>{for(let i=0;i<lines.length;i++){const m=re.exec(lines[i]);if(m){let v=(m[1]||'').trim();if(!IPRE.test(v)){for(let j=i+1;j<lines.length&&/^\s+\S+\s*$/.test(lines[j])&&!/:/.test(lines[j].replace(/::/g,''));j++){const x=IPRE.exec(lines[j]);if(x){v=x[1];break}}}return v}}return''};
 const a=IPRE.exec(get(/^\s*(?:IPv4 Address|IP Address|Autoconfiguration IPv4 Address)[ .]*:\s*(.*)$/i)||'');o.ip=a?a[1]:'';
 const m=IPRE.exec(get(/^\s*Subnet Mask[ .]*:\s*(.*)$/i)||'');o.mask=m?m[1]:'';const g=IPRE.exec(get(/^\s*Default Gateway[ .]*:\s*(.*)$/i)||'');o.gw=g?g[1]:'';
 const d=IPRE.exec(get(/^\s*DNS Servers?[ .]*:\s*(.*)$/i)||'');o.dns=d&&d[1]!=='0.0.0.0'?d[1]:'';const mac=get(/^\s*Physical Address[ .]*:\s*(.*)$/i);o.mac=macN(mac);
 const ds=IPRE.exec(get(/^\s*DHCP Servers?[ .]*:\s*(.*)$/i)||'');o.dhcp=!!(ds&&ds[1]!=='0.0.0.0')||lines.some(l=>/DHCP Enabled[ .]*:\s*Yes/i.test(l));
 o.apipa=/^169\.254\./.test(o.ip);return o}

/* running-config → type, cartes / modèle, liste d'interfaces, lignes */
function pRun(lines){const L=lines.filter(l=>!/^(Building configuration|Current configuration|Last configuration|NVRAM config)/i.test(l.trim()));
 const ifs=L.map(l=>/^interface\s+(\S+)/i.exec(l)).filter(Boolean).map(m=>m[1]);const host=(L.map(l=>/^hostname\s+(\S+)/i.exec(l)).find(Boolean)||[])[1];
 const sw=ifs.some(i=>/^vlan\d+$/i.test(i))||L.some(l=>/^\s*switchport\b/i.test(l)),mls=sw&&L.some(l=>/^ip routing\b/i.test(l));
 const type=sw?(mls?'mls':'switch'):'router';const sh=ifs.map(ifShort).filter(Boolean);const cfg={},notes=[];
 if(type==='router'){const fa=sh.filter(p=>/^Fa0\/\d+$/.test(p));if(fa.length)notes.push('Routeur avec des ports FastEthernet (modèle 1841/2811) : ils sont lus comme les ports GigabitEthernet du 2911 (Fa0/0 → Gi0/0).');
  const mods={};for(const p of sh){const m=/^(Se|Gi)0\/(\d)\/\d+$/.exec(p);if(m)mods[m[2]]=m[1]==='Se'?'HWIC-2T':'HWIC-1GE-SFP'}cfg.mods=mods}
 else{const n48=sh.some(p=>/^Fa0\/(2[5-9]|[34]\d)$/.test(p));cfg.model=type==='mls'?(n48?'3560-48PS':'3560-24PS'):(n48?'2960-48TT':'2960-24TT')}
 return{type,host,cfg,lines:L,notes,fa:type==='router'}}

/* noms courts IOS → ports du simulateur (routeur ancien modèle : Fa0/x → Gi0/x) */
const fixP=(D,p)=>D&&D.fa&&p&&/^Fa0\/\d+(\.\d+)?$/.test(p)?p.replace(/^Fa/,'Gi'):p;
const BENIGN=/^(router-id |log-adjacency-changes|version |service |no service |boot-|license |ip cef|no ip cef|ipv6 |no ipv6|logging |no logging|ntp |spanning-tree extend|duplex |speed |no ip address|control-plane|end$|security |multilink |crypto |voice-card|redundancy|line aux|transport |exec-timeout|privilege |history |stopbits|flowcontrol|no cdp |cdp |mdix |ip classless|ip flow|ip http|no ip http|ip ssh|username |no ip domain|ip domain|archive|log config|hidekeys|vtp |mac-address|no shutdown$|shutdown$|login$|clock rate|ip subnet-zero|no ip source-route|no ip bootp|ntp|banner |dot11|scheduler|memory-size|no aaa|aaa |interface Vlan1$|no switchport$)/i;

/* reconstruit un réseau ; map : nom (minuscules) → id voulu ; renvoie {net, devs, notes, bad, miss} */
function build(text,map){const B=split(text),D={},notes=[],bad=[];const key=n=>n.toLowerCase();
 for(const b of B){const k=key(b.dev);const x=D[k]||(D[k]={name:b.dev,host:!!b.host,blocks:{}});(x.blocks[b.kind]=x.blocks[b.kind]||[]).push(...b.lines)}
 /* un appareil IOS renommé : son prompt a changé ; on regroupe sous le hostname de sa config */
 for(const k of Object.keys(D)){const x=D[k];if(x.host||!x.blocks.run)continue;x.R=pRun(x.blocks.run);if(x.R.host&&key(x.R.host)!==k){const y=D[key(x.R.host)];if(!y){D[key(x.R.host)]=x;x.name=x.R.host;delete D[k]}else if(!y.host&&!y.blocks.run){for(const b in y.blocks)(x.blocks[b]=x.blocks[b]||[]).push(...y.blocks[b]);x.name=x.R.host;D[key(x.R.host)]=x;delete D[k]}}}
 const N=new Net(),idOf={};let n=0;const used=new Set(Object.values(map||{}));
 const mkId=x=>{const m=map&&map[key(x.name)];if(m)return m;let id='i'+(++n);while(used.has(id))id='i'+(++n);return id};
 for(const k in D){const x=D[k];
  if(x.host){const c=x.blocks.ipc?pIpc(x.blocks.ipc):null;if(!c){notes.push(`${x.name} : pas de sortie de ipconfig, appareil ignoré.`);continue}
   const type=/srv|serv/i.test(x.name)?'server':'pc';const id=mkId(x);x.id=id;x.c=c;idOf[k]=id;
   N.add(type,{id,name:x.name,cfg:{ip:c.ip,mask:c.mask,gw:c.gw,dns:c.dns,ptdhcp:c.dhcp}});if(c.apipa)notes.push(`${x.name} a une adresse APIPA (${c.ip}) : il n’a pas reçu de réponse DHCP dans Packet Tracer.`);continue}
  if(!x.R){notes.push(`${x.name} : pas de « show running-config », appareil ignoré.`);continue}
  const id=mkId(x);x.id=id;idOf[k]=id;N.add(x.R.type,{id,name:x.R.host||x.name,cfg:x.R.cfg});notes.push(...x.R.notes.map(s=>x.name+' : '+s))}
 /* câbles entre équipements IOS (CDP) ; série : le côté qui a « clock rate » est le DCE */
 const clockOn=(x,p)=>{let inI=false;for(const l of x.R.lines){const m=/^interface\s+(\S+)/i.exec(l);if(m){inI=fixP(x.R,ifShort(m[1]))===p;continue}if(inI&&/^\s+clock rate/i.test(l))return true;if(!/^\s/.test(l))inI=false}return false};
 const linkTry=(a,pa,b,pb)=>{const A=N.devs[a],B_=N.devs[b];if(!A||!B_||!A.ports[pa]||!B_.ports[pb]){notes.push(`Câble ${A?A.name:a} ${pa} ↔ ${B_?B_.name:b} ${pb} : port inconnu, ignoré.`);return}if(A.ports[pa].link||B_.ports[pb].link)return;N.link(a,pa,b,pb,{quiet:1})};
 const cdpSeen=new Set();
 for(const k in D){const x=D[k];if(x.host||!x.id||!x.blocks.cdp)continue;for(const e of pCdp(x.blocks.cdp)){const y=D[key(e.peer)];if(!y||!y.id){notes.push(`${x.name} voit ${e.peer} (CDP), mais je n’ai pas sa configuration.`);continue}
   const lp=fixP(x.R,e.lp),pp=fixP(y.R,e.pp),sig=[x.id+lp,y.id+pp].sort().join('|');if(cdpSeen.has(sig))continue;cdpSeen.add(sig);
   if(lp.startsWith('Se')&&clockOn(y,pp)&&!clockOn(x,lp))linkTry(y.id,pp,x.id,lp);else linkTry(x.id,lp,y.id,pp)}}
 /* postes : leur MAC (ipconfig /all) dans une table MAC de switch ou une table ARP de routeur */
 const miss=[];
 for(const k in D){const h=D[k];if(!h.host||!h.id)continue;if(!h.c.mac){miss.push(h.name);continue}let done=false;
  const cands=[];for(const j in D){const s=D[j];if(s.host||!s.id)continue;const S_=N.devs[s.id];
   if(s.blocks.mac)for(const e of pMac(s.blocks.mac))if(e.mac===h.c.mac&&S_.ports[e.port]&&!S_.ports[e.port].link)cands.push({s,p:e.port});
   if(s.blocks.arp)for(const e of pArp(s.blocks.arp)){const p=fixP(s.R,e.port);if(e.mac===h.c.mac&&p&&!p.includes('.')&&S_.ports[p]&&!S_.ports[p].link)cands.push({s,p})}}
  /* plusieurs switchs voient la MAC : le bon port est celui qui n'est pas un lien vers un autre équipement (déjà câblé) */
  for(const c of cands){if(done)break;linkTry(h.id,'Fa0',c.s.id,c.p);done=!!N.devs[h.id].ports.Fa0.link}
  if(!done)miss.push(h.name)}
 /* VLAN (show vlan brief) puis configuration retapée dans le terminal simulé */
 for(const k in D){const x=D[k];if(x.host||!x.id)continue;const d=N.devs[x.id];
  const c={net:N,d,out:s=>{c.o+=s+'\n'},o:'',ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};IOS.exec(c,'');IOS.exec(c,'enable');if(c.q){c.q('');c.q=null}IOS.exec(c,'configure terminal');
  const lines=[];if(x.blocks.vlan)for(const v of pVlan(x.blocks.vlan))lines.push('vlan '+v.v,' name '+v.n);
  /* une interface sans « shutdown » est allumée : on ajoute « no shutdown » (les ports d'un routeur sont éteints par défaut) */
  let inIf=false,shut=false;const close=()=>{if(inIf&&!shut)lines.push(' no shutdown');inIf=false;shut=false};
  for(let l of x.R.lines){if(!l.trim()||/^!/.test(l.trim())){continue}if(/^end$/i.test(l.trim()))break;
   l=l.replace(/^(\s*)(enable secret|enable password|password|username \S+ (?:password|secret))\s+[57]\s+\S+.*$/i,'$1$2 imported');
   if(x.R.fa)l=l.replace(/FastEthernet0\/(\d)/gi,'GigabitEthernet0/$1');
   if(!/^\s/.test(l)){close();if(/^interface\s/i.test(l))inIf=true}else if(inIf&&/^\s+shutdown\s*$/i.test(l))shut=true;lines.push(l)}
  close();if(lines.some(l=>/ imported$/.test(l)))notes.push(`${x.name} : mots de passe chiffrés (service password-encryption / secret) remplacés par « imported ».`);
  for(const l of lines){const sub=/^\s/.test(l),st=IOS.state(d).mode;if(!sub&&st!=='config'){c.o='';IOS.exec(c,'exit')}
   c.o='';const r=IOS.exec(c,l.trim());if(c.q){c.q('y');c.q=null}
   if(/% Invalid|% Incomplete|% Ambiguous|% Unknown/i.test(c.o)||(r&&r.err&&r.err!=='info'))if(!BENIGN.test(l.trim()))bad.push(`${x.name} : ${l.trim()}`)}
  IOS.exec(c,'end');d.cli=null;d.cfg.start=JSON.parse(JSON.stringify(d.cfg.run))}
 /* sauvegarde : « show startup-config » collé → on la compare ; sinon on considère la config sauvegardée inconnue */
 const net=Net.from(N.toJSON());net.pt={miss,notes,bad};
 for(const k in D){const x=D[k];if(!x.id||x.host)continue;const d=net.devs[x.id];if(!d)continue;d.ptStart=!!x.blocks.start;
  if(x.blocks.start){const same=x.blocks.start.filter(l=>l.trim()&&!/^!|^(Building|Current|Using|NVRAM|Last)/.test(l.trim())).join('\n')===x.R.lines.filter(l=>l.trim()&&!/^!/.test(l.trim())).join('\n');d.ptSaved=same}}
 return{net,D,notes,bad,miss}}

/* correction : lab (ou rien) ; les tâches marquées pt:'manual' ne se vérifient pas depuis le texte */
function correct(text,lab){let map=null;
 if(lab){const T=Net.from(lab.topo()),B=split(text),seen={};const names=[];for(const b of B){const k=b.dev.toLowerCase();if(!seen[k]){seen[k]=1;names.push({n:b.dev,host:!!b.host,b})}}
  /* hostnames dans la config */
  const R={};for(const b of B)if(b.kind==='run'){const r=pRun(b.lines);R[b.dev.toLowerCase()]=r}
  map={};const free=new Set(Object.keys(T.devs));const typ=x=>x.host?(/srv|serv/i.test(x.n)?'server':'pc'):(R[x.n.toLowerCase()]||{}).type;
  const nm=x=>((R[x.n.toLowerCase()]||{}).host||x.n).toLowerCase();
  for(const x of names){const id=[...free].find(i=>T.devs[i].name.toLowerCase()===nm(x));if(id){map[nm(x)]=id;free.delete(id);x.ok=1}}
  for(const x of names){if(x.ok)continue;const t=typ(x);if(!t)continue;const L=[...free].filter(i=>T.devs[i].type===t),rest=names.filter(y=>!y.ok&&typ(y)===t);if(L.length===1&&rest.length===1){map[nm(x)]=L[0];free.delete(L[0]);x.ok=1}}
  map.__free=[...free].map(i=>T.devs[i].name)}
 const free=map?map.__free:[];if(map)delete map.__free;
 const r=build(text,map);const net=r.net;
 /* positions sur la carte : celles du lab si l'appareil y est, sinon une grille (routeurs, switchs, postes) */
 const T0=lab?Net.from(lab.topo()):null,col={router:0,mls:1,switch:1,pc:2,laptop:2,server:2},cnt=[0,0,0];
 for(const d of Object.values(net.devs)){const t=T0&&T0.devs[d.id];if(t){d.x=t.x;d.y=t.y;continue}const k=col[d.type]||0;d.x=120+cnt[k]++*180;d.y=60+k*170}
 net.run(120000);net.ptMode=true;
 let tasks=null;if(lab)tasks=lab.tasks.map((t,i)=>{if(t.pt==='manual')return{t:t.t,st:'?',why:t.ptw||'À vérifier toi-même dans Packet Tracer (pas visible dans le texte collé).'};if(t.info)return{t:t.t,st:'i'};let ok=false;try{ok=!!t.ok(net)}catch(e){}if(!ok&&t.ptw)return{t:t.t,st:'?',why:t.ptw};return{t:t.t,st:ok?'ok':'ko',h:t.h1,s:t.h2}});
 return{net,tasks,notes:r.notes,bad:r.bad,miss:r.miss,free,count:Object.keys(net.devs).length,links:net.links.length}}
S.PT={split,pCdp,pMac,pArp,pVlan,pIpc,pRun,build,correct,ifShort,macN};
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 8 : missions en entreprise, du stagiaire au professionnel.
   Chaque mission est un ticket ou un cahier des charges (scénarios écrits pour cette appli) ; les critères de recette sont vérifiés
   automatiquement, dont les pings et le test de panne, rejoués sur une COPIE du réseau (le réseau de l'élève n'est pas touché). */
(function(G){
const S=G.SIMU;if(!S||!S.LABS||!S.LABH||!S.IOS)return;
const {ip,Net,ROLES,L3,RT}=S;const SW=ROLES.switch,RTR=ROLES.router;
const {D,hip,hgw,rif,rup,knowsBy,linked,swv,acc,trk,saved,hsSt,T,mk,pc}=S.LABH;

/* ---- recette sur une copie : le réseau tourne 60 s (DHCP, OSPF, HSRP…), puis ping ; « mut » = panne à provoquer avant ---- */
function sig(n){return JSON.stringify(n.toJSON())}
function reach(n,from,dst,mut){if(!n.devs[from])return false;const s=sig(n);if(!n._rc||n._rc.s!==s)n._rc={s,r:{}};const k=from+'>'+dst+'|'+(mut?mut.k:'');if(k in n._rc.r)return n._rc.r[k];
 const c=Net.from(n.toJSON());for(const d of Object.values(c.devs))if(d.cfg.dhcp&&!d.cfg.ptdhcp&&c.portUp(d.id,'Fa0')&&!d.dh)S.DHCPC.start(c,d);c.run(60000);
 if(mut){mut.f(c);c.refresh();c.run(mut.ms||30000)}
 const d=c.devs[from];let ok=false;for(let i=0;i<3&&!ok;i++){let r;L3.echo(c,d,ip.n(dst),128,x=>{r=x},2000);c.run(2500);ok=!!(r&&r.type===0)}
 return n._rc.r[k]=ok}
S.reach=reach;
/* même principe pour une page web (TCP port 80) : true si la connexion s'ouvre */
function web(n,from,dst){if(!n.devs[from]||!S.TCP)return false;const s=sig(n);if(!n._rc||n._rc.s!==s)n._rc={s,r:{}};const k='web:'+from+'>'+dst;if(k in n._rc.r)return n._rc.r[k];
 const c=Net.from(n.toJSON());for(const d of Object.values(c.devs))if(d.cfg.dhcp&&!d.cfg.ptdhcp&&c.portUp(d.id,'Fa0')&&!d.dh)S.DHCPC.start(c,d);c.run(60000);
 let r=null;S.TCP.connect(c,c.devs[from],ip.n(dst),80,x=>{r=x});c.run(8000);return n._rc.r[k]=!!(r&&r.ok)}
S.web=web;
const acl=(n,id)=>{const d=n.devs[id];return d&&d.cfg.run.acls||{}};
const ag=(n,id,i,dir)=>{const d=n.devs[id];return d?RTR.ifc(d,i)[dir==='in'?'acin':'acout']||'':''};
const natSide=(n,id,i)=>{const d=n.devs[id];return d?RTR.ifc(d,i).nat||'':''};
const pcVlan=(n,id)=>{const l=n.links.find(l=>l.a.d===id||l.b.d===id);if(!l||!n.cableOk(l))return null;const o=l.a.d===id?l.b:l.a,X=n.devs[o.d];if(!X||X.role!==SW||SW.eff(n,X,o.p)==='trunk')return null;return SW.ifc(X,o.p).av};
const subOf=(n,id,v)=>{const d=D(n,id);if(!d)return null;const nm=RTR.names(d).find(x=>x.includes('.')&&RTR.ifc(d,x).enc&&RTR.ifc(d,x).enc.v===v);return nm?RTR.ifc(d,nm):null};
const ipOf=(n,id)=>{const d=D(n,id);if(!d)return null;if(d.cfg.dhcp&&!d.cfg.ptdhcp)return d.dh&&!d.dh.apipa?ip.s(d.dh.a):null;return d.cfg.ip||null};
const inNet=(a,net,p)=>{const x=ip.n(a);return x!=null&&ip.net(x,p)===ip.n(net)&&x!==ip.n(net)&&x!==ip.bcast(ip.n(net),p)};
/* pool DHCP réglé dans la fenêtre Services d'un serveur : réseau, passerelle, et plage comprise entre lo et hi (dernier octet) */
const srvPool=(n,id,net,gw,lo,hi)=>{const d=D(n,id);if(!d||d.type!=='server'||!d.cfg.svc||!d.cfg.svc.dhcp.on)return false;
 return S.DHCPS.pools(n,d).some(P=>P.net===ip.n(net)&&P.p===24&&ip.n(String(P.gw))===ip.n(gw)&&(P.first&255)>=(lo==null?1:lo)&&(P.last&255)<=(hi==null?254:hi))};
const srvOn=(n,id)=>{const d=D(n,id);return!!d&&d.type==='server'&&!!d.cfg.svc&&d.cfg.svc.dhcp.on&&(d.cfg.svc.dhcp.pools||[]).length>0};
const gotDhcp=(n,id,net,lo)=>{const d=D(n,id);if(!d)return false;const a=d.cfg.ptdhcp?ip.n(d.cfg.ip):(d.dh&&!d.dh.apipa?d.dh.a:null);return a!=null&&ip.net(a,24)===ip.n(net)&&(a&255)>=lo};
const secure=(n,id)=>{const d=D(n,id);return!!d&&!!(d.cfg.run.secret||d.cfg.run.enpw)&&!!d.cfg.run.con.pw&&d.cfg.run.con.login};
/* configuration d'un équipement « déjà en service » : tapée dans le terminal simulé puis sauvegardée */
function cli(n,id,lines,save=true){const d=n.devs[id];const c={net:n,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');S.IOS.exec(c,'enable');S.IOS.exec(c,'configure terminal');
 for(const l of lines){S.IOS.exec(c,l);if(c.q){c.q('');c.q=null}}S.IOS.exec(c,'end');d.cli=null;if(save)d.cfg.start=JSON.parse(JSON.stringify(d.cfg.run))}
const srv=(n,id,name,x,y,c)=>n.add('server',{id,name,x,y,cfg:c});
/* ticket : {de, objet, prio, ctx, demande:[], contraintes:[], pt} ; fiche : rubriques attendues [libellé, [mots]] + modèle */
const FICHE=[['La demande ou le symptôme',['demande','symptome','probleme','plus','panne','ticket','souhait','besoin']],['Ce que tu as vérifié ou testé',['ping','show','ipconfig','verifi','test','constat']],['La cause (ou le choix technique)',['cause','parce','erreur','mauvais','oubli','choix','vlan','masque','passerelle','route','ospf','hsrp','dhcp']],['Ce que tu as fait',['configur','ajout','corrig','modifi','cre','branch','cabl','active','remis','change']],['Comment tu as vérifié que ça marche',['ping','fonctionne','marche','ok','reussi','joint','repond']],['Information de l’utilisateur ou du responsable',['inform','prevenu','previen','signal','utilisateur','responsable','client','cloture']]];

const M=[];
/* ===================== STAGIAIRE ===================== */
M.push({id:'m1',niv:'Stagiaire',t:'Un nouveau poste à l’accueil',dur:20,after:'s1',
 ticket:{de:'Mme Martin, responsable administrative',objet:'Ticket #1042 · Installer le poste de l’accueil',prio:'Normale',ctx:'Le réseau des bureaux est 192.168.10.0/24, passerelle 192.168.10.254 (R1). Les postes ont des adresses à partir de .11 : PC-COMPTA a .11, PC-DIR a .12. Le serveur de l’entreprise est 172.16.0.10.',
  demande:['Brancher PC-ACCUEIL sur le switch.','Lui donner la prochaine adresse libre du plan, avec la bonne passerelle.','Vérifier qu’il accède au serveur.'],contraintes:['Ne pas modifier les autres postes.'],
  pt:'Routeur 2911 « R1 » : G0/0 vers SW1 G0/1, G0/1 vers le serveur SRV. Switch 2960 « SW1 » : PC-COMPTA sur Fa0/1, PC-DIR sur Fa0/2. Ajoute PC-ACCUEIL.'},
 notion:{quoi:'Ajouter un poste dans un réseau existant : le brancher, choisir une adresse libre du plan d’adressage, et tester.',mots:[['Plan d’adressage','Le tableau qui dit quelle adresse a chaque appareil. On y prend la prochaine adresse libre pour ne pas créer de doublon.'],['Recette','Les tests qui prouvent que la demande est faite (ici : le nouveau poste joint le serveur).']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:350,y:30});n.add('switch',{id:'sw',name:'SW1',x:350,y:200});srv(n,'srv','SRV',620,30,{ip:'172.16.0.10',mask:'255.255.255.0',gw:'172.16.0.254'});
  pc(n,'pa','PC-COMPTA',170,380,{ip:'192.168.10.11',mask:'255.255.255.0',gw:'192.168.10.254'});pc(n,'pb','PC-DIR',350,400,{ip:'192.168.10.12',mask:'255.255.255.0',gw:'192.168.10.254'});pc(n,'pn','PC-ACCUEIL',560,380);
  n.link('r1','Gi0/0','sw','Gi0/1');n.link('srv','Fa0','r1','Gi0/1');n.link('pa','Fa0','sw','Fa0/1');n.link('pb','Fa0','sw','Fa0/2');
  cli(n,'r1',['interface g0/0','ip address 192.168.10.254 255.255.255.0','no shutdown','interface g0/1','ip address 172.16.0.254 255.255.255.0','no shutdown'])}),
 tasks:[T('Branche PC-ACCUEIL sur SW1 avec le bon câble.','PC et switch sont deux appareils différents : câble droit.','Bouton 🔌 Câble → Droit : PC-ACCUEIL → un port libre de SW1 (Fa0/3).',n=>linked(n,'pn','sw')),
  T('Sur PC-ACCUEIL : donne-lui la prochaine adresse libre du plan, avec le bon masque.','Regarde le plan : .11 et .12 sont déjà pris. Clique sur PC-ACCUEIL → Configuration IP.','Adresse <code>192.168.10.13<\/code>, masque <code>255.255.255.0<\/code>.',n=>hip(n,'pn','192.168.10.13',24)),
  T('Sur PC-ACCUEIL : mets la passerelle indiquée dans le plan.','La passerelle, c’est l’adresse de R1 dans le réseau des bureaux.','Passerelle <code>192.168.10.254<\/code>.',n=>hgw(n,'pn','192.168.10.254')),
  T('Test final : PC-ACCUEIL joint le serveur 172.16.0.10.','Si ça échoue : vérifie l’adresse, le masque, la passerelle et le câble.','PC-ACCUEIL : <code>ping 172.16.0.10<\/code>.',n=>reach(n,'pn','172.16.0.10')),
  T('Ne modifie pas les autres postes.','C’est une contrainte du ticket.','PC-COMPTA reste en .11, PC-DIR en .12, passerelle .254.',n=>hip(n,'pn','192.168.10.13',24)&&hip(n,'pa','192.168.10.11',24)&&hip(n,'pb','192.168.10.12',24)&&hgw(n,'pa','192.168.10.254')&&hgw(n,'pb','192.168.10.254'))],
 recap:['Toujours partir du plan d’adressage : prochaine adresse libre, même masque, même passerelle.','Tester avec un ping vers la ressource demandée (ici le serveur).','Noter l’adresse donnée dans le plan et dans la fiche d’intervention.'],
 modele:['Demande : installer le poste de l’accueil (ticket #1042).','Fait : PC-ACCUEIL branché sur SW1 Fa0/3 (câble droit), adresse 192.168.10.13/24, passerelle 192.168.10.254.','Vérifié : ping 172.16.0.10 réussi depuis PC-ACCUEIL.','Plan d’adressage mis à jour (.13 = PC-ACCUEIL). Mme Martin informée, ticket clôturé.']});

M.push({id:'m2',niv:'Stagiaire',t:'Isoler les postes de la comptabilité',dur:25,after:'s3',
 ticket:{de:'M. Bernard, directeur',objet:'Demande #2210 · Les postes de la compta ne doivent plus être visibles',prio:'Normale',ctx:'Tous les postes sont sur SW1, dans le même réseau 192.168.1.0/24 : PC-ACC1 (.11, Fa0/1), PC-ACC2 (.12, Fa0/2), PC-CPT1 (.21, Fa0/3), PC-CPT2 (.22, Fa0/4).',
  demande:['Créer le VLAN 20 nommé COMPTA.','Y mettre les deux postes de la comptabilité.','Les postes de l’accueil ne doivent plus joindre la comptabilité ; la comptabilité doit toujours se joindre.'],contraintes:['Ne pas changer les adresses IP aujourd’hui.','Sauvegarder la configuration du switch.'],
  pt:'Switch 2960 « SW1 », 4 PC branchés de Fa0/1 à Fa0/4 avec les adresses du ticket.'},
 notion:{quoi:'Un VLAN sépare un switch en plusieurs réseaux : deux postes dans des VLAN différents ne se voient plus, même s’ils ont des adresses du même réseau.',mots:[['VLAN','Réseau local virtuel : un groupe de ports du switch qui forme son propre domaine de diffusion.'],['Port access','Port qui appartient à un seul VLAN (pour un PC).']]},
 topo:()=>mk(n=>{n.add('switch',{id:'sw',name:'SW1',x:350,y:120});const P=[['a1','PC-ACC1',.11,1,110],['a2','PC-ACC2',.12,2,270],['c1','PC-CPT1',.21,3,430],['c2','PC-CPT2',.22,4,590]];
  for(const[id,nm,k,f,x]of P){pc(n,id,nm,x,320,{ip:'192.168.1.'+Math.round(k*100),mask:'255.255.255.0'});n.link(id,'Fa0','sw','Fa0/'+f)}}),
 tasks:[T('Sur SW1 : crée le VLAN 20 nommé COMPTA.','Clique sur SW1 → Terminal. Les VLAN se créent en configuration globale.','<code>enable<\/code> · <code>configure terminal<\/code> · <code>vlan 20<\/code> · <code>name COMPTA<\/code> · <code>exit<\/code>',n=>swv(n,'sw',20,'COMPTA')),
  T('Sur SW1 : mets les ports de PC-CPT1 et PC-CPT2 (Fa0/3 et Fa0/4) dans le VLAN 20.','Mode access, puis le VLAN. interface range règle plusieurs ports d’un coup.','<code>interface range fa0/3 - 4<\/code> · <code>switchport mode access<\/code> · <code>switchport access vlan 20<\/code>',n=>acc(n,'sw','Fa0/3',20)&&acc(n,'sw','Fa0/4',20)),
  T('Test : PC-CPT1 joint toujours PC-CPT2.','Ils sont dans le même VLAN : ça doit marcher.','PC-CPT1 : <code>ping 192.168.1.22<\/code>.',n=>acc(n,'sw','Fa0/3',20)&&reach(n,'c1','192.168.1.22')),
  T('Test : PC-ACC1 ne joint plus PC-CPT1.','C’est le but de la demande : il ne doit plus y avoir de réponse.','PC-ACC1 : <code>ping 192.168.1.21<\/code> → « Request timed out ».',n=>!reach(n,'a1','192.168.1.21')&&acc(n,'sw','Fa0/3',20)),
  T('Test : PC-ACC1 joint toujours PC-ACC2.','L’accueil reste dans le VLAN 1.','PC-ACC1 : <code>ping 192.168.1.12<\/code>.',n=>acc(n,'sw','Fa0/3',20)&&reach(n,'a1','192.168.1.12')),
  T('Sur SW1 : sauvegarde la configuration.','Sans sauvegarde, tout est perdu au redémarrage.','<code>end<\/code> · <code>copy running-config startup-config<\/code>',n=>swv(n,'sw',20)&&saved(n,'sw'),{ptw:'Colle aussi « show startup-config » de SW1 pour le vérifier.'})],
 recap:['vlan 20 · name COMPTA, puis switchport access vlan 20 sur les ports concernés.','Un test « ne doit plus joindre » fait partie de la recette autant qu’un test qui réussit.','Sauvegarder après chaque changement validé.'],
 modele:['Demande #2210 : isoler la comptabilité.','Fait : VLAN 20 COMPTA créé sur SW1, Fa0/3 et Fa0/4 en access VLAN 20, configuration sauvegardée.','Vérifié : PC-CPT1 → PC-CPT2 OK ; PC-ACC1 → PC-CPT1 sans réponse (attendu) ; PC-ACC1 → PC-ACC2 OK.','Reste à faire : changer l’adressage de la compta lors d’une prochaine intervention. M. Bernard informé.']});

M.push({id:'m3',niv:'Stagiaire',t:'Plus rien ne marche au 1er étage',dur:25,after:'s11',
 ticket:{de:'Accueil (appel téléphonique)',objet:'Incident #1107 · Plus d’accès au serveur au 1er étage',prio:'Haute',ctx:'Depuis ce matin, au 1er étage (switch SW2), plus rien ne marche : ni le serveur, ni les dossiers partagés. Au rez-de-chaussée (SW1), tout va bien. Un prestataire est passé hier soir. Réseau 192.168.10.0/24, passerelle .254, serveur 172.16.0.10.',
  demande:['Rétablir l’accès au serveur pour PC-ETAGE1 et PC-ETAGE2.'],contraintes:['Ne pas changer le plan d’adressage.','Le rez-de-chaussée doit continuer de fonctionner.'],
  pt:'R1 (G0/0 → SW1 G0/1, G0/1 → SRV) ; SW1 G0/2 → SW2 G0/1 ; PC-RDC sur SW1 Fa0/1 ; PC-ETAGE1 et PC-ETAGE2 sur SW2 Fa0/1 et Fa0/2. Recopie les pannes de la carte du simulateur.'},
 notion:{quoi:'Dépanner avec méthode : partir du symptôme, comparer ce qui marche (rez-de-chaussée) et ce qui ne marche pas (étage), tester couche par couche.',mots:[['Couche par couche','Câble et port allumé, puis VLAN, puis adresse et passerelle, puis routage.'],['show ip interface brief','Sur un switch : état de chaque port (up/down, administratively down).']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:300,y:30});n.add('switch',{id:'s1',name:'SW1',x:200,y:200});n.add('switch',{id:'s2',name:'SW2',x:520,y:200});srv(n,'srv','SRV',600,30,{ip:'172.16.0.10',mask:'255.255.255.0',gw:'172.16.0.254'});
  pc(n,'pr','PC-RDC',120,380,{ip:'192.168.10.11',mask:'255.255.255.0',gw:'192.168.10.254'});pc(n,'pe','PC-ETAGE1',440,380,{ip:'192.168.10.31',mask:'255.255.255.0',gw:'192.168.10.254'});pc(n,'pf','PC-ETAGE2',620,380,{ip:'192.168.10.32',mask:'255.255.255.0',gw:'192.168.10.245'});
  n.link('r1','Gi0/0','s1','Gi0/1');n.link('srv','Fa0','r1','Gi0/1');n.link('s1','Gi0/2','s2','Gi0/1');n.link('pr','Fa0','s1','Fa0/1');n.link('pe','Fa0','s2','Fa0/1');n.link('pf','Fa0','s2','Fa0/2');
  cli(n,'r1',['interface g0/0','ip address 192.168.10.254 255.255.255.0','no shutdown','interface g0/1','ip address 172.16.0.254 255.255.255.0','no shutdown']);
  cli(n,'s2',['vlan 30','name INVITES','interface gi0/1','shutdown','interface fa0/1','switchport mode access','switchport access vlan 30'])}),
 tasks:[T('Panne 1 : remets en marche le lien entre SW1 et SW2.','Regarde l’état des ports de SW2 (show ip interface brief) : un port est-il éteint ?','SW2 : Gi0/1 est « administratively down » → <code>interface gi0/1<\/code> · <code>no shutdown<\/code>',n=>{const s2=D(n,'s2');return!!s2&&n.portUp('s2','Gi0/1')}),
  T('Panne 2 : PC-ETAGE1 doit joindre le serveur.','Son port est-il dans le bon VLAN ? show vlan brief sur SW2.','SW2 : Fa0/1 est dans le VLAN 30 → <code>interface fa0/1<\/code> · <code>switchport access vlan 1<\/code>',n=>reach(n,'pe','172.16.0.10')),
  T('Panne 3 : PC-ETAGE2 doit joindre le serveur.','Compare sa configuration IP (ipconfig) avec celle de PC-ETAGE1.','Sa passerelle est 192.168.10.245 → corrige en <code>192.168.10.254<\/code>.',n=>reach(n,'pf','172.16.0.10')),
  T('Test : PC-RDC joint toujours le serveur.','Contrainte : ne rien casser au rez-de-chaussée.','PC-RDC : <code>ping 172.16.0.10<\/code>.',n=>n.portUp('s2','Gi0/1')&&reach(n,'pr','172.16.0.10')),
  T('Ne change pas le plan d’adressage.','C’est une contrainte du ticket.','Adresses .31 et .32, passerelle .254.',n=>reach(n,'pe','172.16.0.10')&&hip(n,'pe','192.168.10.31',24)&&hip(n,'pf','192.168.10.32',24)&&hgw(n,'pe','192.168.10.254'))],
 recap:['Comparer ce qui marche et ce qui ne marche pas réduit la zone à chercher (ici : SW2 et ce qui est derrière).','3 pannes différentes : port éteint, port dans un mauvais VLAN, passerelle mal tapée.','Toujours refaire les tests de ce qui marchait avant (non-régression).'],
 modele:['Incident #1107 : plus d’accès au serveur au 1er étage depuis ce matin.','Constat : SW2 Gi0/1 (lien vers SW1) administratively down ; SW2 Fa0/1 dans le VLAN 30 au lieu du VLAN 1 ; PC-ETAGE2 avec la passerelle 192.168.10.245.','Corrigé : no shutdown sur SW2 Gi0/1, Fa0/1 remis en VLAN 1, passerelle de PC-ETAGE2 = 192.168.10.254, configuration de SW2 sauvegardée.','Vérifié : PC-ETAGE1, PC-ETAGE2 et PC-RDC joignent 172.16.0.10. Accueil prévenu, ticket clôturé. À signaler au prestataire.']});

/* ===================== TECHNICIEN ===================== */
M.push({id:'m4',niv:'Technicien',t:'Ouverture d’une agence : deux services',dur:45,after:'s4',
 ticket:{de:'Service informatique du siège',objet:'Cahier des charges · Réseau de l’agence de Lyon',prio:'Projet',ctx:'Le matériel est posé mais rien n’est câblé ni configuré : R1 (2911), SW1 (2960), 2 postes VENTE, 2 postes ADMIN. Bloc d’adresses attribué à l’agence : 172.16.10.0/24.',
  demande:['VENTE : jusqu’à 50 postes, VLAN 10 nommé VENTE.','ADMIN : jusqu’à 20 postes, VLAN 20 nommé ADMIN.','Découper 172.16.10.0/24 en sous-réseaux les plus petits possibles : VENTE au début du bloc, ADMIN juste après.','Passerelle = 1re adresse utilisable de chaque sous-réseau ; adresses des PC au choix dans leur sous-réseau.','Routage entre les VLAN par router-on-a-stick (un seul câble R1 – SW1).'],contraintes:['Aucune adresse en dehors de 172.16.10.0/24.'],
  pt:'Place R1 (2911), SW1 (2960), PC-V1, PC-V2, PC-A1, PC-A2. Le câblage est à faire.'},
 notion:{quoi:'Un vrai cahier des charges : c’est toi qui fais le plan d’adressage (VLSM) avant de configurer.',mots:[['VLSM','Découper un bloc d’adresses en sous-réseaux de tailles différentes, chacun juste assez grand.'],['Adresses utilisables','Dans un sous-réseau, toutes sauf la 1re (adresse du réseau) et la dernière (diffusion). /26 = 64 − 2 = 62.']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:350,y:30});n.add('switch',{id:'sw',name:'SW1',x:350,y:210});
  pc(n,'v1','PC-V1',100,390);pc(n,'v2','PC-V2',260,400);pc(n,'a1','PC-A1',440,400);pc(n,'a2','PC-A2',600,390)}),
 tasks:[T('Câblage : relie R1 et les 4 PC à SW1 avec les bons câbles.','Un seul câble entre R1 et SW1 (il transportera les deux VLAN).','Câbles droits : R1 G0/0 → SW1 Gi0/1, chaque PC → un port Fa0/x.',n=>['r1','v1','v2','a1','a2'].every(x=>linked(n,x,'sw'))),
  T('Sur SW1 : crée le VLAN 10 nommé VENTE et le VLAN 20 nommé ADMIN.','Écris les noms exactement comme dans le ticket.','<code>vlan 10<\/code> · <code>name VENTE<\/code> · <code>vlan 20<\/code> · <code>name ADMIN<\/code>',n=>swv(n,'sw',10,'VENTE')&&swv(n,'sw',20,'ADMIN')),
  T('Sur SW1 : mets les ports des postes VENTE dans le VLAN 10 et ceux des postes ADMIN dans le VLAN 20.','Ports de PC = mode access.','Sur chaque port de PC : <code>switchport mode access<\/code> · <code>switchport access vlan 10<\/code> (ou 20)',n=>pcVlan(n,'v1')===10&&pcVlan(n,'v2')===10&&pcVlan(n,'a1')===20&&pcVlan(n,'a2')===20),
  T('Adresses du service VENTE : choisis la bonne taille de réseau, puis règle la passerelle et les 2 PC.','50 postes + la passerelle = 51 adresses. Combien de bits d’hôte faut-il au minimum ? (2^n − 2 ≥ 51)','6 bits d’hôte → /26 (62 adresses) : réseau 172.16.10.0/26, masque 255.255.255.192, passerelle 172.16.10.1, PC entre .2 et .62.',
   n=>['v1','v2'].every(x=>{const d=D(n,x);return!!d&&ip.maskP(d.cfg.mask)===26&&inNet(d.cfg.ip,'172.16.10.0',26)&&d.cfg.ip!=='172.16.10.1'&&d.cfg.gw==='172.16.10.1'})&&D(n,'v1').cfg.ip!==D(n,'v2').cfg.ip),
  T('Adresses du service ADMIN : choisis la taille, place-le juste après VENTE, puis règle la passerelle et les 2 PC.','20 postes + la passerelle = 21 adresses. Le réseau commence juste après la fin de VENTE.','5 bits d’hôte → /27 (30 adresses) : réseau 172.16.10.64/27, masque 255.255.255.224, passerelle 172.16.10.65, PC entre .66 et .94.',
   n=>['a1','a2'].every(x=>{const d=D(n,x);return!!d&&ip.maskP(d.cfg.mask)===27&&inNet(d.cfg.ip,'172.16.10.64',27)&&d.cfg.ip!=='172.16.10.65'&&d.cfg.gw==='172.16.10.65'})&&D(n,'a1').cfg.ip!==D(n,'a2').cfg.ip),
  T('Sur R1 : une sous-interface par VLAN, avec la passerelle de chaque service. Sur SW1 : le port vers R1 en trunk.','Router-on-a-stick : le port G0/0 est découpé en G0/0.10 et G0/0.20 ; d’abord encapsulation, puis adresse.','R1 : <code>interface g0/0<\/code> · <code>no shutdown<\/code> · <code>interface g0/0.10<\/code> · <code>encapsulation dot1Q 10<\/code> · <code>ip address 172.16.10.1 255.255.255.192<\/code> · <code>interface g0/0.20<\/code> · <code>encapsulation dot1Q 20<\/code> · <code>ip address 172.16.10.65 255.255.255.224<\/code> ; SW1 : <code>interface gi0/1<\/code> · <code>switchport mode trunk<\/code>',
   n=>{const a=subOf(n,'r1',10),b=subOf(n,'r1',20);return!!a&&!!b&&a.ip==='172.16.10.1'&&ip.maskP(a.mask)===26&&b.ip==='172.16.10.65'&&ip.maskP(b.mask)===27&&!RTR.ifc(D(n,'r1'),'Gi0/0').shut&&trk(n,'sw','Gi0/1')}),
  T('Test final : PC-V1 joint PC-A1, et PC-A2 joint PC-V2.','Si un ping échoue : bouton 🩺 Diagnostiquer.','Un <code>ping<\/code> d’un VLAN à l’autre.',n=>{const a=ipOf(n,'a1'),v=ipOf(n,'v2');return!!a&&!!v&&reach(n,'v1',a)&&reach(n,'a2',v)})],
 recap:['VLSM : on commence par le plus grand besoin, chaque sous-réseau commence là où le précédent finit.','/26 = 62 postes, /27 = 30 postes : on garde de la marge pour la passerelle.','Router-on-a-stick : une sous-interface par VLAN, port du switch en trunk.'],
 modele:['Cahier des charges agence de Lyon.','Plan : VENTE VLAN 10 = 172.16.10.0/26 (passerelle .1) ; ADMIN VLAN 20 = 172.16.10.64/27 (passerelle .65) ; reste libre : 172.16.10.96 à .255.','Fait : câblage, VLAN, ports access, trunk SW1 Gi0/1, sous-interfaces G0/0.10 et G0/0.20 sur R1, adresses des 4 PC.','Recette : pings VENTE ↔ ADMIN réussis. Plan d’adressage transmis au siège.']});

M.push({id:'m5',niv:'Technicien',t:'Relier le siège et l’agence',dur:40,after:'s7',
 ticket:{de:'Responsable réseau',objet:'Demande #3305 · Mise en service de la liaison siège – agence',prio:'Normale',ctx:'Les deux réseaux locaux sont déjà en service : siège 192.168.1.0/24 (R1 G0/0 = .1), agence 192.168.2.0/24 (R2 G0/0 = .1). La liaison louée arrive sur les ports série S0/0/0 des deux routeurs ; l’opérateur indique que R1 est côté DCE.',
  demande:['Câbler la liaison série (R1 côté DCE, horloge 64000).','Adresses de la liaison : 10.0.0.0/30, R1 = .1, R2 = .2.','Routage dynamique OSPF (processus 1, zone 0), router-id 1.1.1.1 et 2.2.2.2.','Pas d’annonces OSPF vers les réseaux des PC (passive-interface).','Sauvegarder les deux routeurs.'],contraintes:['Aucune route statique.'],
  pt:'R1 et R2 (2911) avec PC-SIEGE (192.168.1.10) et PC-AGENCE (192.168.2.10) déjà branchés et configurés. Câble série DCE côté R1.'},
 notion:{quoi:'Mettre en service une liaison WAN et un protocole de routage dynamique, comme le ferait un technicien réseau.',mots:[['DCE','Le bout du câble série qui donne l’horloge (clock rate) ; l’autre bout est le DTE.'],['passive-interface','L’interface est annoncée dans OSPF mais n’envoie pas de Hello : on l’utilise vers les PC.']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:180,y:80});n.add('router',{id:'r2',name:'R2',x:540,y:80});
  pc(n,'ps','PC-SIEGE',180,320,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'});pc(n,'pg','PC-AGENCE',540,320,{ip:'192.168.2.10',mask:'255.255.255.0',gw:'192.168.2.1'});
  n.link('ps','Fa0','r1','Gi0/0');n.link('pg','Fa0','r2','Gi0/0');
  cli(n,'r1',['interface g0/0','ip address 192.168.1.1 255.255.255.0','no shutdown']);cli(n,'r2',['interface g0/0','ip address 192.168.2.1 255.255.255.0','no shutdown'])}),
 tasks:[T('Relie R1 S0/0/0 à R2 S0/0/0 avec un câble série, R1 du côté DCE.','Bouton 🔌 Câble → Série DCE, et clique sur R1 en premier (le premier appareil touché est le DCE).','Câble « Série DCE » : R1 Se0/0/0 → R2 Se0/0/0.',n=>n.links.some(l=>(l.a.d==='r1'&&l.a.p==='Se0/0/0'&&l.b.d==='r2'&&l.b.p==='Se0/0/0')||(l.b.d==='r1'&&l.b.p==='Se0/0/0'&&l.a.d==='r2'&&l.a.p==='Se0/0/0'))&&RTR.isDCE(n,D(n,'r1'),'Se0/0/0')),
  T('Mets la liaison série en service : R1 10.0.0.1/30, R2 10.0.0.2/30, ligne « up/up ».','Sur chaque routeur : adresse et no shutdown. L’horloge (clock rate) seulement côté DCE (R1).','R1 : <code>interface s0/0/0<\/code> · <code>ip address 10.0.0.1 255.255.255.252<\/code> · <code>clock rate 64000<\/code> · <code>no shutdown<\/code> ; R2 : <code>interface s0/0/0<\/code> · <code>ip address 10.0.0.2 255.255.255.252<\/code> · <code>no shutdown<\/code>',n=>rif(n,'r1','Se0/0/0','10.0.0.1',30)&&rif(n,'r2','Se0/0/0','10.0.0.2',30)&&rup(n,'r1','Se0/0/0')),
  T('OSPF : chaque routeur doit apprendre le réseau de l’autre (routes « O » dans show ip route).','router ospf 1, puis une ligne network par réseau branché, zone 0.','R1 : <code>router ospf 1<\/code> · <code>router-id 1.1.1.1<\/code> · <code>network 192.168.1.0 0.0.0.255 area 0<\/code> · <code>network 10.0.0.0 0.0.0.3 area 0<\/code> (R2 : 2.2.2.2 et 192.168.2.0)',n=>knowsBy(n,'r1','192.168.2.0/24','O')&&knowsBy(n,'r2','192.168.1.0/24','O')),
  T('Identifiants OSPF : router-id 1.1.1.1 sur R1 et 2.2.2.2 sur R2.','Dans router ospf 1, avant les network. Sinon : clear ip ospf process en mode #.','<code>router-id 1.1.1.1<\/code>',n=>{const a=D(n,'r1'),b=D(n,'r2');return!!(a&&b&&a.cfg.run.ospf&&b.cfg.run.ospf&&a.cfg.run.ospf.rid==='1.1.1.1'&&b.cfg.run.ospf.rid==='2.2.2.2')}),
  T('Sur R1 et R2 : pas de messages OSPF vers les PC (G0/0 en passive-interface).','Les PC n’ont pas besoin des messages Hello d’OSPF.','Dans <code>router ospf 1<\/code> : <code>passive-interface g0/0<\/code>',n=>['r1','r2'].every(r=>{const o=D(n,r)&&D(n,r).cfg.run.ospf;return!!o&&(o.pas||[]).includes('Gi0/0')})),
  T('Test final : PC-SIEGE joint PC-AGENCE.','Si ça échoue : show ip route et show ip ospf neighbor sur les routeurs.','PC-SIEGE : <code>ping 192.168.2.10<\/code>.',n=>reach(n,'ps','192.168.2.10')),
  T('Pas de route statique, et sauvegarde les deux routeurs.','C’est une contrainte et un livrable du ticket.','Sur R1 et R2 : <code>end<\/code> · <code>copy running-config startup-config<\/code>',n=>knowsBy(n,'r1','192.168.2.0/24','O')&&['r1','r2'].every(r=>D(n,r)&&!(D(n,r).cfg.run.routes||[]).length&&saved(n,r)),{ptw:'Colle aussi « show startup-config » des deux routeurs pour vérifier la sauvegarde.'})],
 recap:['Liaison série : DCE = horloge, /30 pour 2 adresses.','OSPF : network + masque générique + area ; router-id avant les network.','passive-interface vers les PC, jamais vers un autre routeur.'],
 modele:['Demande #3305 : mise en service liaison siège – agence.','Fait : liaison série R1 S0/0/0 (DCE, 64000) – R2 S0/0/0, 10.0.0.0/30 ; OSPF 1 zone 0, router-id 1.1.1.1 / 2.2.2.2, G0/0 passive ; configurations sauvegardées.','Vérifié : show ip ospf neighbor = FULL ; routes O présentes ; ping PC-SIEGE → PC-AGENCE réussi.','Responsable réseau informé.']});

M.push({id:'m6',niv:'Technicien',t:'Des adresses automatiques pour tous',dur:35,after:'s8',
 ticket:{de:'M. Petit, gérant',objet:'Demande #3412 · Les nouveaux postes doivent avoir leur adresse tout seuls',prio:'Normale',ctx:'Réseau du magasin : 192.168.50.0/24. R1 est la passerelle (192.168.50.1). Les adresses .1 à .20 sont réservées au matériel : routeur, imprimante IMP (192.168.50.5), serveur SRV-DHCP (192.168.50.10). Les 3 postes de caisse sont réglés en DHCP : ils attendent qu’un serveur leur donne une adresse.',
  demande:['Donner l’adresse 192.168.50.1/24 au routeur R1 (port G0/0).','Sur le serveur SRV-DHCP : activer le service DHCP et créer un pool pour le magasin, avec la passerelle 192.168.50.1.','Ne jamais distribuer les adresses réservées : le pool commence à 192.168.50.21.','Vérifier que les 3 postes reçoivent une adresse et accèdent à l’imprimante.'],contraintes:['Le DHCP se règle sur le serveur SRV-DHCP (fenêtre Services), pas dans le routeur.'],
  pt:'R1 (2911) G0/0 → SW1 Gi0/1 ; POS1, POS2, POS3 sur SW1 Fa0/1 à Fa0/3 en DHCP ; IMP 192.168.50.5 sur Fa0/10 ; SRV-DHCP (serveur) 192.168.50.10, passerelle 192.168.50.1, sur Fa0/11 : Services → DHCP.'},
 notion:{quoi:'Un serveur DHCP donne automatiquement une adresse aux postes. On le règle dans la fenêtre du serveur : on active le service et on crée un pool (la réserve d’adresses à prêter).',mots:[['Pool DHCP','La réserve d’adresses que le serveur prête : première adresse, masque, passerelle, DNS et nombre d’adresses.'],['Première adresse','La plus petite adresse que le serveur donne. Tout ce qui est avant (ici .1 à .20) n’est jamais distribué.'],['APIPA','Adresse 169.254.x.x qu’un poste se donne tout seul quand aucun serveur DHCP ne lui répond.']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:350,y:30});n.add('switch',{id:'sw',name:'SW1',x:350,y:200});srv(n,'imp','IMP',600,170,{ip:'192.168.50.5',mask:'255.255.255.0',gw:'192.168.50.1'});
  srv(n,'dh','SRV-DHCP',640,320,{ip:'192.168.50.10',mask:'255.255.255.0',gw:'192.168.50.1'});
  pc(n,'p1','POS1',140,380,{dhcp:true});pc(n,'p2','POS2',350,400,{dhcp:true});pc(n,'p3','POS3',540,420,{dhcp:true});
  n.link('r1','Gi0/0','sw','Gi0/1');n.link('p1','Fa0','sw','Fa0/1');n.link('p2','Fa0','sw','Fa0/2');n.link('p3','Fa0','sw','Fa0/3');n.link('imp','Fa0','sw','Fa0/10');n.link('dh','Fa0','sw','Fa0/11')}),
 tasks:[T('Sur R1 : donne l’adresse 192.168.50.1 / 255.255.255.0 au port G0/0 et allume-le.','Clique sur R1 → Terminal. Va dans l’interface, donne l’adresse, puis allume-la.','<code>enable<\/code> · <code>configure terminal<\/code> · <code>interface g0/0<\/code> · <code>ip address 192.168.50.1 255.255.255.0<\/code> · <code>no shutdown<\/code>',n=>rif(n,'r1','Gi0/0','192.168.50.1',24)),
  T('Sur SRV-DHCP : active le service DHCP et crée le pool MAGASIN (réseau 192.168.50.0, passerelle 192.168.50.1).','Clique sur SRV-DHCP → onglet Services. Dans « Service DHCP » : coche Activé, remplis les cases, puis « Ajouter le pool ».','Nom <code>MAGASIN<\/code> · Première adresse <code>192.168.50.21<\/code> · Masque <code>255.255.255.0<\/code> · Passerelle <code>192.168.50.1<\/code> · DNS : vide · Nombre d’adresses <code>234<\/code> (de .21 à .254)',n=>srvPool(n,'dh','192.168.50.0','192.168.50.1'),{pt:'manual',ptw:'Le service DHCP d’un serveur Packet Tracer ne se voit pas dans le texte : vérifie que les postes reçoivent bien une adresse.'}),
  T('Le pool ne donne aucune adresse réservée : sa première adresse est 192.168.50.21 (ou plus).','Les adresses .1 à .20 sont au matériel. Si la première adresse est trop basse, supprime le pool (🗑) et recrée-le.','Première adresse <code>192.168.50.21<\/code>',n=>srvPool(n,'dh','192.168.50.0','192.168.50.1',21),{pt:'manual'}),
  T('Les 3 postes ont reçu une adresse entre .21 et .254.','Si un poste a une adresse 169.254.x.x, il a demandé avant que le serveur soit prêt : ouvre le poste → Configuration IP → Renouveler.','Sur chaque poste : Configuration IP → Renouveler, ou <code>ipconfig /renew<\/code>.',n=>['p1','p2','p3'].every(x=>gotDhcp(n,x,'192.168.50.0',21))),
  T('Test final : chaque poste joint l’imprimante 192.168.50.5.','Le ping prouve que l’adresse reçue fonctionne.','<code>ping 192.168.50.5<\/code> depuis chaque poste.',n=>['p1','p2','p3'].every(x=>reach(n,x,'192.168.50.5')))],
 recap:['Serveur DHCP : fenêtre Services → coche Activé → un pool = première adresse + masque + passerelle (+ DNS) + nombre d’adresses.','Pour ne pas distribuer les adresses réservées, le pool commence juste après elles.','Un poste en 169.254.x.x n’a pas eu de réponse DHCP : corriger, puis Renouveler.'],
 modele:['Demande #3412 : DHCP pour les postes du magasin.','Fait : R1 G0/0 192.168.50.1/24 ; sur SRV-DHCP, service DHCP activé, pool MAGASIN de 192.168.50.21 (234 adresses), passerelle 192.168.50.1.','Vérifié : POS1, POS2, POS3 en .21 et plus (ipconfig) ; ping 192.168.50.5 réussi depuis chacun.','M. Petit informé.']});

/* ===================== PRO ===================== */
M.push({id:'m7',niv:'Pro',t:'Incident P1 : le site B est coupé',dur:35,after:'s7',hc:0,
 ticket:{de:'Supervision (alerte automatique)',objet:'Incident P1 #5501 · Site B injoignable depuis la maintenance de la nuit',prio:'Critique (P1) · à résoudre en 30 min',ctx:'Trois routeurs en ligne : R1 (site A, LAN 192.168.1.0/24) – R2 (cœur) – R3 (site B, LAN 192.168.3.0/24), liaisons série 10.0.0.0/30 et 10.0.0.4/30, OSPF processus 1 zone 0. Le prestataire a modifié R2 et R3 cette nuit. Passerelles : .254 sur chaque LAN.',
  demande:['Rétablir la communication entre PC-A (site A) et PC-B (site B).'],contraintes:['OSPF doit rester le seul protocole de routage : aucune route statique.','Toute la zone OSPF reste en zone 0.'],
  pt:'R1 S0/0/0 (DCE) – R2 S0/0/0 ; R2 S0/0/1 (DCE) – R3 S0/0/1 ; PC-A sur R1 G0/0, PC-B sur R3 G0/0. Recopie la configuration du simulateur (avec ses pannes).'},
 notion:{quoi:'Un incident critique : peu d’indices, du temps compté, des pannes cachées dans la configuration d’un autre.',mots:[['Voisin OSPF','Deux routeurs qui échangent leurs routes. show ip ospf neighbor les liste (FULL = complet).'],['Zone (area)','Les deux bouts d’un lien OSPF doivent être dans la même zone, sinon ils ne deviennent jamais voisins.']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:120,y:120});n.add('router',{id:'r2',name:'R2',x:360,y:120});n.add('router',{id:'r3',name:'R3',x:600,y:120});
  pc(n,'pa','PC-A',120,320,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'});pc(n,'pb','PC-B',600,320,{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.1'});
  n.link('r1','Se0/0/0','r2','Se0/0/0');n.link('r2','Se0/0/1','r3','Se0/0/1');n.link('pa','Fa0','r1','Gi0/0');n.link('pb','Fa0','r3','Gi0/0');
  cli(n,'r1',['interface g0/0','ip address 192.168.1.254 255.255.255.0','no shutdown','interface s0/0/0','ip address 10.0.0.1 255.255.255.252','clock rate 64000','no shutdown','router ospf 1','router-id 1.1.1.1','passive-interface g0/0','network 192.168.1.0 0.0.0.255 area 0','network 10.0.0.0 0.0.0.3 area 0']);
  cli(n,'r2',['interface s0/0/0','ip address 10.0.0.2 255.255.255.252','no shutdown','interface s0/0/1','ip address 10.0.0.5 255.255.255.252','clock rate 64000','no shutdown','router ospf 1','router-id 2.2.2.2','passive-interface s0/0/1','network 10.0.0.0 0.0.0.3 area 0','network 10.0.0.4 0.0.0.3 area 0']);
  cli(n,'r3',['interface g0/0','ip address 192.168.3.254 255.255.255.0','no shutdown','interface s0/0/1','ip address 10.0.0.6 255.255.255.252','no shutdown','router ospf 1','router-id 3.3.3.3','passive-interface g0/0','network 192.168.3.0 0.0.0.255 area 0','network 10.0.0.4 0.0.0.3 area 1'])}),
 tasks:[T('Panne OSPF : R2 et R3 doivent redevenir voisins, et R3 doit apprendre le site A (route « O »).','Sur R2 et R3 : show ip ospf neighbor, puis show ip protocols (interfaces passives, zones).','Deux erreurs : sur R2 <code>router ospf 1<\/code> · <code>no passive-interface s0/0/1<\/code> ; sur R3 <code>router ospf 1<\/code> · <code>no network 10.0.0.4 0.0.0.3 area 1<\/code> · <code>network 10.0.0.4 0.0.0.3 area 0<\/code>',n=>knowsBy(n,'r3','192.168.1.0/24','O')&&knowsBy(n,'r1','192.168.3.0/24','O')),
  T('Test : PC-B joint PC-A.','Le routage marche, mais PC-B sait-il où envoyer ses paquets ? Regarde sa passerelle.','PC-B → <code>ipconfig<\/code> : passerelle 192.168.3.1 → corrige en <code>192.168.3.254<\/code>.',n=>reach(n,'pb','192.168.1.10')),
  T('Respecte les contraintes : aucune route statique, tout en zone 0.','C’est une contrainte du ticket.','Pas de <code>ip route<\/code> ; toutes les lignes network en <code>area 0<\/code>.',n=>knowsBy(n,'r3','192.168.1.0/24','O')&&['r1','r2','r3'].every(r=>{const d=D(n,r);return!!d&&!(d.cfg.run.routes||[]).length&&!!d.cfg.run.ospf&&d.cfg.run.ospf.nets.every(x=>x.area===0)}))],
 recap:['P1 : d’abord rétablir, ensuite documenter.','show ip ospf neighbor → qui manque ; show ip protocols → interfaces passives et réseaux annoncés ; show running-config → zones.','Une panne réseau + une panne poste : toujours finir par un test de bout en bout.'],
 modele:['Incident P1 #5501 : site B injoignable depuis la maintenance de la nuit.','Constat : R2–R3 pas voisins OSPF : S0/0/1 de R2 en passive-interface, lien 10.0.0.4/30 en area 1 sur R3. PC-B : passerelle 192.168.3.1 au lieu de .254.','Corrigé : no passive-interface s0/0/1 sur R2 ; network 10.0.0.4 0.0.0.3 en area 0 sur R3 ; passerelle de PC-B corrigée ; configurations sauvegardées.','Vérifié : voisins FULL, routes O, ping PC-B → PC-A réussi. Durée : … min. Supervision et prestataire informés.']});

M.push({id:'m8',niv:'Pro',t:'Changement : passerelle redondante sans toucher aux postes',dur:40,after:'s10',hc:1,
 ticket:{de:'Comité des changements',objet:'Changement CHG-2291 · Rendre la passerelle redondante (HSRP)',prio:'Changement planifié',ctx:'Aujourd’hui R1 est la seule passerelle du réseau 192.168.1.0/24, avec l’adresse 192.168.1.1. Les 40 postes ont cette passerelle écrite à la main. R2 vient d’être posé et câblé (G0/0 vers SW1), mais n’est pas configuré.',
  demande:['Mettre en place HSRP (groupe 1) entre R1 et R2.','R1 doit rester le routeur principal, et reprendre la main après une panne.','Si R1 tombe, les postes doivent continuer à joindre leur passerelle.'],contraintes:['Les postes gardent la passerelle 192.168.1.1 : on ne les reconfigure pas.','Adresses réelles libres pour les routeurs : 192.168.1.2 et 192.168.1.3.'],
  pt:'R1 G0/0 (192.168.1.1) et R2 G0/0 vers SW1 Gi0/1 et Gi0/2 ; PC1 (.10) et PC2 (.11), passerelle 192.168.1.1.'},
 notion:{quoi:'Un changement sur un réseau en production, avec une contrainte forte : l’adresse virtuelle HSRP doit être l’ancienne adresse de R1.',mots:[['Adresse virtuelle','Adresse partagée par les routeurs HSRP : c’est elle que les postes utilisent comme passerelle.'],['Changement planifié','Intervention prévue et validée à l’avance, avec un plan de retour arrière si ça se passe mal.']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:170,y:50});n.add('router',{id:'r2',name:'R2',x:530,y:50});n.add('switch',{id:'sw',name:'SW1',x:350,y:220});
  pc(n,'pa','PC1',230,400,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'});pc(n,'pb','PC2',470,400,{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.1'});
  n.link('r1','Gi0/0','sw','Gi0/1');n.link('r2','Gi0/0','sw','Gi0/2');n.link('pa','Fa0','sw','Fa0/1');n.link('pb','Fa0','sw','Fa0/2');
  cli(n,'r1',['interface g0/0','ip address 192.168.1.1 255.255.255.0','no shutdown'])}),
 tasks:[T('Ne modifie pas les postes (leur passerelle reste 192.168.1.1).','Contrainte forte du changement : tout se fait sur les routeurs.','Ne touche pas aux PC.',n=>!!(RTR.ifc(D(n,'r2'),'Gi0/0').sb||{})['1']&&hgw(n,'pa','192.168.1.1')&&hgw(n,'pb','192.168.1.1')&&hip(n,'pa','192.168.1.10',24)),
  T('Sur R1 et R2 : change l’adresse réelle de G0/0 (R1 192.168.1.2, R2 192.168.1.3) et allume les ports.','L’adresse .1 doit être libérée : elle deviendra l’adresse virtuelle partagée.','R1 : <code>interface g0/0<\/code> · <code>ip address 192.168.1.2 255.255.255.0<\/code> ; R2 : <code>interface g0/0<\/code> · <code>ip address 192.168.1.3 255.255.255.0<\/code> · <code>no shutdown<\/code>',n=>rif(n,'r1','Gi0/0','192.168.1.2',24)&&rif(n,'r2','Gi0/0','192.168.1.3',24)),
  T('Sur R1 et R2 : groupe HSRP 1 avec l’adresse virtuelle 192.168.1.1.','Quelle adresse les postes utilisent-ils déjà comme passerelle ? C’est elle qui devient virtuelle.','Dans <code>interface g0/0<\/code> de R1 et R2 : <code>standby 1 ip 192.168.1.1<\/code>',n=>['r1','r2'].every(r=>{const s=(RTR.ifc(D(n,r),'Gi0/0').sb||{})['1'];return!!s&&s.ip==='192.168.1.1'})),
  T('Sur R1 : rends-le principal (priorité plus haute que 100) et autorise-le à reprendre la main (preempt).','La plus haute priorité gagne ; preempt pour reprendre la main après une panne.','R1, dans <code>interface g0/0<\/code> : <code>standby 1 priority 110<\/code> · <code>standby 1 preempt<\/code>',n=>{const s=(RTR.ifc(D(n,'r1'),'Gi0/0').sb||{})['1'];const t=(RTR.ifc(D(n,'r2'),'Gi0/0').sb||{})['1'];return!!s&&s.pre&&(s.pri||100)>((t&&t.pri)||100)}),
  T('Test : PC1 joint sa passerelle 192.168.1.1.','C’est maintenant l’adresse virtuelle.','PC1 : <code>ping 192.168.1.1<\/code>.',n=>rif(n,'r1','Gi0/0','192.168.1.2',24)&&reach(n,'pa','192.168.1.1')),
  T('Test de panne : R1 G0/0 coupé, PC1 joint toujours 192.168.1.1.','Ce test est rejoué automatiquement sur une copie du réseau : ton réseau n’est pas touché.','Pour le voir toi-même : <code>shutdown<\/code> sur R1 G0/0, attendre 10 s, ping ; puis <code>no shutdown<\/code>.',n=>reach(n,'pa','192.168.1.1',{k:'r1down',f:c=>{RTR.setIf(c.devs.r1,'Gi0/0','shut',true)},ms:30000}))],
 recap:['L’adresse virtuelle peut reprendre une adresse existante : on déplace d’abord l’adresse réelle du routeur.','Priorité + preempt = le routeur principal reprend la main.','Un changement se termine par une recette, y compris un test de panne.'],
 modele:['Changement CHG-2291 : passerelle redondante HSRP.','Fait : R1 G0/0 → 192.168.1.2, R2 G0/0 → 192.168.1.3 ; HSRP groupe 1, adresse virtuelle 192.168.1.1, R1 priorité 110 + preempt ; configurations sauvegardées.','Recette : ping 192.168.1.1 OK ; panne simulée sur R1 → R2 Active, ping OK ; R1 rétabli → R1 Active.','Retour arrière prévu : remettre 192.168.1.1 sur R1 et retirer HSRP. Comité informé, changement clôturé.']});

M.push({id:'m9',niv:'Pro',t:'Mise en service complète d’un petit site',dur:70,after:'s12',
 ticket:{de:'Chef de projet',objet:'Projet · Livraison du réseau du site de Nantes (clé en main)',prio:'Projet',ctx:'Matériel posé, rien de câblé : R1 (2911), SW1 et SW2 (2960), PC-U1, PC-U2 (utilisateurs, en DHCP), SRV-DHCP (le serveur qui donne les adresses aux utilisateurs), SRV (serveur de fichiers).',
  demande:['VLAN 10 USERS et VLAN 20 SERVEURS sur les deux switchs ; SW1 Gi0/1 ↔ SW2 Gi0/1 en trunk.','R1 G0/0 ↔ SW1 Gi0/2 : router-on-a-stick, passerelles 192.168.10.254 (USERS) et 192.168.20.254 (SERVEURS).','PC-U1 et SRV-DHCP sur SW1, PC-U2 et SRV sur SW2.','SRV en adresse fixe 192.168.20.10/24 (VLAN 20).','SRV-DHCP dans le VLAN 10, en adresse fixe 192.168.10.250/24 ; il distribue les adresses des utilisateurs (pool de 192.168.10.1 à 192.168.10.249 ; .250 à .254 réservées).','Sécurité : enable secret et mot de passe console (avec login) sur R1, SW1 et SW2.','Tout sauvegarder.'],contraintes:['Recette : les deux utilisateurs accèdent au serveur.'],
  pt:'Place R1 (2911), SW1, SW2 (2960), PC-U1, PC-U2 (DHCP), SRV-DHCP et SRV. Tout le câblage est à faire.'},
 notion:{quoi:'Livrer un site complet comme en entreprise : câblage, VLAN, routage, DHCP, sécurité, sauvegarde, recette.',mots:[['Recette','Les tests faits devant le client à la livraison, qui prouvent que tout le cahier des charges est respecté.'],['Clé en main','Le client reçoit un réseau qui marche, documenté et sauvegardé.']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:200,y:30});n.add('switch',{id:'s1',name:'SW1',x:200,y:200});n.add('switch',{id:'s2',name:'SW2',x:520,y:200});
  pc(n,'u1','PC-U1',100,390,{dhcp:true});srv(n,'dh','SRV-DHCP',290,400,{});pc(n,'u2','PC-U2',440,390,{dhcp:true});srv(n,'srv','SRV',640,390,{})}),
 tasks:[T('Câblage : relie SW1–SW2, R1–SW1, PC-U1 et SRV-DHCP à SW1, PC-U2 et SRV à SW2.','Bons câbles : croisé entre deux switchs, droit partout ailleurs.','SW1 Gi0/1 ↔ SW2 Gi0/1 (croisé), R1 G0/0 ↔ SW1 Gi0/2 (droit), chaque PC et serveur → un port Fa0/x (droit).',n=>linked(n,'s1','s2')&&linked(n,'r1','s1')&&linked(n,'u1','s1')&&linked(n,'dh','s1')&&linked(n,'u2','s2')&&linked(n,'srv','s2')),
  T('Sur SW1 et SW2 : crée le VLAN 10 USERS et le VLAN 20 SERVEURS.','Sur chaque switch, en configuration globale.','<code>vlan 10<\/code> · <code>name USERS<\/code> · <code>vlan 20<\/code> · <code>name SERVEURS<\/code>',n=>['s1','s2'].every(s=>swv(n,s,10,'USERS')&&swv(n,s,20,'SERVEURS'))),
  T('Ports : PC-U1, PC-U2 et SRV-DHCP dans le VLAN 10, SRV dans le VLAN 20. Trunks entre SW1 et SW2, et entre SW1 et R1.','Mode access pour les ports des postes et des serveurs, trunk pour les câbles entre équipements.','Ports des PC et de SRV-DHCP : <code>switchport mode access<\/code> · <code>switchport access vlan 10<\/code> (SRV : 20) ; <code>switchport mode trunk<\/code> sur SW1 Gi0/1, SW1 Gi0/2 et SW2 Gi0/1.',
   n=>pcVlan(n,'u1')===10&&pcVlan(n,'u2')===10&&pcVlan(n,'dh')===10&&pcVlan(n,'srv')===20&&n.links.filter(l=>[l.a.d,l.b.d].includes('s1')&&[l.a.d,l.b.d].some(x=>x==='s2'||x==='r1')).every(l=>{const e=l.a.d==='s1'?l.a:l.b;return trk(n,'s1',e.p)})&&n.links.filter(l=>[l.a.d,l.b.d].includes('s2')&&[l.a.d,l.b.d].includes('s1')).length===1),
  T('Sur R1 : sous-interfaces pour le VLAN 10 (192.168.10.254/24) et le VLAN 20 (192.168.20.254/24).','Router-on-a-stick : on allume G0/0, puis une sous-interface par VLAN (encapsulation, puis adresse).','<code>interface g0/0<\/code> · <code>no shutdown<\/code> · <code>interface g0/0.10<\/code> · <code>encapsulation dot1Q 10<\/code> · <code>ip address 192.168.10.254 255.255.255.0<\/code> (même chose en .20)',n=>{const a=subOf(n,'r1',10),b=subOf(n,'r1',20);return!!a&&!!b&&a.ip==='192.168.10.254'&&ip.maskP(a.mask)===24&&b.ip==='192.168.20.254'&&ip.maskP(b.mask)===24&&!RTR.ifc(D(n,'r1'),'Gi0/0').shut}),
  T('SRV : adresse fixe 192.168.20.10 / 255.255.255.0, passerelle 192.168.20.254.','Clique sur SRV → Configuration IP → Statique.','SRV → Configuration IP : <code>192.168.20.10<\/code> · <code>255.255.255.0<\/code> · <code>192.168.20.254<\/code>',n=>hip(n,'srv','192.168.20.10',24)&&hgw(n,'srv','192.168.20.254')),
  T('SRV-DHCP : adresse fixe 192.168.10.250 / 255.255.255.0, passerelle 192.168.10.254.','Clique sur SRV-DHCP → Configuration IP → Statique. Il est dans le VLAN 10, comme les PC qu’il va servir.','SRV-DHCP → Configuration IP : <code>192.168.10.250<\/code> · <code>255.255.255.0<\/code> · <code>192.168.10.254<\/code>',n=>hip(n,'dh','192.168.10.250',24)&&hgw(n,'dh','192.168.10.254')),
  T('Sur SRV-DHCP : active le service DHCP et crée le pool USERS (passerelle 192.168.10.254, adresses .250 à .254 jamais données).','Clique sur SRV-DHCP → onglet Services → Service DHCP : coche Activé, remplis les cases, puis « Ajouter le pool ».','Nom <code>USERS<\/code> · Première adresse <code>192.168.10.1<\/code> · Masque <code>255.255.255.0<\/code> · Passerelle <code>192.168.10.254<\/code> · Nombre d’adresses <code>249<\/code> (de .1 à .249)',n=>srvPool(n,'dh','192.168.10.0','192.168.10.254',1,249),{pt:'manual',ptw:'Le service DHCP d’un serveur Packet Tracer ne se voit pas dans le texte : vérifie que PC-U1 et PC-U2 reçoivent une adresse.'}),
  T('Test : PC-U1 et PC-U2 reçoivent une adresse DHCP et joignent SRV.','Si un PC a une adresse 169.254.x.x : ouvre-le → Configuration IP → Renouveler.','Sur chaque PC : <code>ipconfig /renew<\/code> puis <code>ping 192.168.20.10<\/code>.',n=>reach(n,'u1','192.168.20.10')&&reach(n,'u2','192.168.20.10')&&gotDhcp(n,'u1','192.168.10.0',1)&&gotDhcp(n,'u2','192.168.10.0',1)),
  T('Sécurité sur R1, SW1 et SW2 : enable secret et mot de passe console avec login.','Sur chaque équipement, en configuration globale.','<code>enable secret cisco<\/code> · <code>line console 0<\/code> · <code>password tssr<\/code> · <code>login<\/code> · <code>exit<\/code>',n=>['r1','s1','s2'].every(x=>secure(n,x))),
  T('Sauvegarde R1, SW1 et SW2.','Dernière étape avant le test final.','Sur chacun : <code>end<\/code> · <code>copy running-config startup-config<\/code>',n=>['r1','s1','s2'].every(x=>saved(n,x)),{ptw:'Colle aussi « show startup-config » de R1, SW1 et SW2.'})],
 recap:['Ordre de travail : câblage → VLAN et ports → trunks → routage → services (DHCP) → sécurité → sauvegarde → recette.','Le cahier des charges sert de liste de contrôle pour la recette.','Livrer = documenter (plan d’adressage, configurations sauvegardées, fiche).'],
 modele:['Projet site de Nantes : livraison du réseau.','Fait : câblage ; VLAN 10 USERS / 20 SERVEURS ; trunks SW1 Gi0/1–SW2 Gi0/1 et SW1 Gi0/2–R1 ; R1 G0/0.10 192.168.10.254, G0/0.20 192.168.20.254 ; SRV 192.168.20.10 ; SRV-DHCP 192.168.10.250, pool USERS 192.168.10.1 à .249 ; enable secret + console sur les 3 équipements ; tout sauvegardé.','Recette : PC-U1 et PC-U2 reçoivent une adresse et joignent SRV.','Livrables : plan d’adressage et configurations remis au chef de projet.']});

/* ===================== labs 13 et 14 : ACL, NAT / PAT ===================== */
const NETAC=()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:350,y:200});n.add('switch',{id:'s1',name:'SW-USERS',x:130,y:360});n.add('switch',{id:'s2',name:'SW-SERV',x:580,y:360});
 pc(n,'p1','PC-1',40,520,{ip:'192.168.10.10',mask:'255.255.255.0',gw:'192.168.10.1'});pc(n,'p2','PC-2',220,520,{ip:'192.168.10.11',mask:'255.255.255.0',gw:'192.168.10.1'});
 srv(n,'sw','SRV-WEB',580,520,{ip:'192.168.20.10',mask:'255.255.255.0',gw:'192.168.20.1'});
 n.link('p1','Fa0','s1','Fa0/1');n.link('p2','Fa0','s1','Fa0/2');n.link('r1','Gi0/0','s1','Gi0/1');n.link('sw','Fa0','s2','Fa0/1');n.link('r1','Gi0/1','s2','Gi0/1');
 cli(n,'r1',['interface g0/0','ip address 192.168.10.1 255.255.255.0','no shutdown','interface g0/1','ip address 192.168.20.1 255.255.255.0','no shutdown'])});
const L13={id:'s13',n:13,niv:'Sécurité et Internet',t:'Filtrer avec des ACL',dur:40,lbl:'Lab 13',hc:1,
 notion:{quoi:'Une ACL est une liste de règles « autoriser / refuser » appliquée sur une interface du routeur. Les lignes sont lues dans l’ordre ; la première qui correspond décide ; à la fin, tout le reste est refusé.',
  mots:[['ACL standard (1-99)','Ne regarde que l’adresse SOURCE du paquet. On la place près de la DESTINATION, sinon elle bloquerait trop de choses.'],
   ['ACL étendue (100-199)','Regarde la source, la destination, le protocole (ip, icmp, tcp, udp) et le port (80 = web). On la place près de la SOURCE.'],
   ['Masque générique','Le « contraire » du masque : 0 = bit vérifié, 1 = peu importe. 0.0.0.255 pour un réseau /24, host = une seule adresse.'],
   ['Refus implicite','Une ligne invisible « deny any » à la fin de chaque ACL : sans au moins un permit, tout est bloqué.'],
   ['in / out','in = paquets qui ENTRENT dans le routeur par cette interface ; out = paquets qui en SORTENT.']]},
 topo:NETAC,
 tasks:[T('Sur R1 : crée l’ACL standard 10, qui refuse PC-2 (192.168.10.11) et autorise tous les autres.','Une ACL est une liste de règles lue dans l’ordre. Une ligne deny pour PC-2, puis une ligne permit pour le reste : sinon tout est refusé à la fin (refus implicite).','R1 → Terminal : <code>access-list 10 deny host 192.168.10.11<\/code> · <code>access-list 10 permit any<\/code>',
   n=>{const L=acl(n,'r1')['10'];return!!L&&L.t==='std'&&L.r.some(r=>r.act==='deny'&&r.s.w===0&&ip.s(r.s.a)==='192.168.10.11')&&L.r.some(r=>r.act==='permit'&&r.s.w===0xFFFFFFFF)}),
  T('Sur R1 : applique l’ACL 10 sur le port côté serveurs (G0/1), en sortie.','Une ACL standard se place près de la destination : sur G0/1, dans le sens où les paquets sortent vers les serveurs (out).','<code>interface g0/1<\/code> · <code>ip access-group 10 out<\/code>',n=>ag(n,'r1','Gi0/1','out')==='10'),
  T('Test : PC-1 joint SRV-WEB, PC-2 ne le joint plus.','Teste depuis les deux PC. PC-2 reçoit « Destination host unreachable » envoyé par R1.','PC-1 : <code>ping 192.168.20.10<\/code> (réussi) ; PC-2 : même ping (refusé).',n=>S.reach(n,'p1','192.168.20.10')&&!S.reach(n,'p2','192.168.20.10')),
  T('Nouvelle consigne : retire l’ACL 10 de G0/1 (PC-2 a de nouveau le droit).','On met « no » devant la commande qui avait appliqué l’ACL.','<code>interface g0/1<\/code> · <code>no ip access-group 10 out<\/code>',n=>ag(n,'r1','Gi0/1','out')===''&&ag(n,'r1','Gi0/1','in')!=='10',{after:2}),
  T('Sur R1 : crée l’ACL étendue 110. Le réseau 192.168.10.0/24 peut ouvrir le site web (TCP 80) de SRV-WEB, mais ne peut plus le pinger. Tout le reste est autorisé.','Trois lignes, dans cet ordre : autoriser le web, refuser le ping (icmp), autoriser tout le reste.','<code>access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq www<\/code> · <code>access-list 110 deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10<\/code> · <code>access-list 110 permit ip any any<\/code>',
   n=>{const L=acl(n,'r1')['110'];return!!L&&L.t==='ext'&&L.r.some(r=>r.act==='permit'&&r.pr==='tcp'&&r.dp&&r.dp[1]===80)&&L.r.some(r=>r.act==='deny'&&r.pr==='icmp')&&L.r.some(r=>r.act==='permit'&&r.pr==='ip'&&r.s.w===0xFFFFFFFF&&r.d.w===0xFFFFFFFF)},{after:3}),
  T('Sur R1 : applique l’ACL 110 près de la source : port G0/0, en entrée.','Une ACL étendue se place près de la source : les paquets des PC ENTRENT dans R1 par G0/0 (in).','<code>interface g0/0<\/code> · <code>ip access-group 110 in<\/code>',n=>ag(n,'r1','Gi0/0','in')==='110',{after:4}),
  T('Test : PC-1 ouvre le site de SRV-WEB, mais son ping est refusé.','Dans l’invite de commandes de PC-1 : curl pour le web, ping pour tester l’ICMP.','PC-1 : <code>curl http://192.168.20.10<\/code> (page reçue) · <code>ping 192.168.20.10<\/code> (Destination host unreachable)',n=>ag(n,'r1','Gi0/0','in')==='110'&&S.web(n,'p1','192.168.20.10')&&!S.reach(n,'p1','192.168.20.10'),{after:5}),
  T('Sur R1 : sauvegarde la configuration.','Une ACL non sauvegardée disparaît au redémarrage.','<code>end<\/code> · <code>copy running-config startup-config<\/code>',n=>saved(n,'r1'),{after:6,ptw:'Colle aussi « show startup-config » de R1.'})],
 recap:['Standard (1-99) = source seulement, près de la destination ; étendue (100-199) = source, destination, protocole, port, près de la source.','Lecture dans l’ordre, la 1re ligne qui correspond décide, refus implicite à la fin : toujours au moins un permit.','Une seule ACL par interface et par sens ; show access-lists montre les compteurs « matches ».','Masque générique : 0.0.0.255 pour un /24 ; host A = A 0.0.0.0 ; any = 0.0.0.0 255.255.255.255.']};
const NETNAT=()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:350,y:200});n.add('switch',{id:'s1',name:'SW-LAN',x:130,y:360});n.add('switch',{id:'sx',name:'INTERNET',x:590,y:360});
 pc(n,'p1','PC-1',30,520,{ip:'192.168.10.10',mask:'255.255.255.0',gw:'192.168.10.1'});pc(n,'p2','PC-2',150,520,{ip:'192.168.10.11',mask:'255.255.255.0',gw:'192.168.10.1'});
 srv(n,'si','SRV-INTRA',270,520,{ip:'192.168.10.100',mask:'255.255.255.0',gw:'192.168.10.1'});
 srv(n,'sw','WEB-PUBLIC',520,520,{ip:'203.0.113.10',mask:'255.255.255.0',gw:'203.0.113.254'});pc(n,'px','PC-INTERNET',680,520,{ip:'203.0.113.50',mask:'255.255.255.0',gw:'203.0.113.254'});
 n.link('p1','Fa0','s1','Fa0/1');n.link('p2','Fa0','s1','Fa0/2');n.link('si','Fa0','s1','Fa0/3');n.link('r1','Gi0/0','s1','Gi0/1');n.link('sw','Fa0','sx','Fa0/1');n.link('px','Fa0','sx','Fa0/2');n.link('r1','Gi0/1','sx','Gi0/1');
 cli(n,'r1',['interface g0/0','ip address 192.168.10.1 255.255.255.0','no shutdown','interface g0/1','ip address 203.0.113.1 255.255.255.0','no shutdown'])});
const L14={id:'s14',n:14,niv:'Sécurité et Internet',t:'Sortir sur Internet : NAT et PAT',dur:40,lbl:'Lab 14',
 notion:{quoi:'Les adresses privées (192.168.x.x) ne circulent pas sur Internet : le routeur les remplace par son adresse publique (NAT). Avec la PAT, tous les postes partagent UNE adresse publique, distingués par un numéro de port.',
  mots:[['NAT','Traduction d’adresse : le routeur remplace l’adresse privée par une adresse publique à la sortie, et fait l’inverse pour la réponse.'],
   ['PAT (overload)','Plusieurs postes, une seule adresse publique : le routeur note un numéro de port différent pour chaque connexion.'],
   ['NAT statique','Une adresse privée ↔ une adresse publique, fixe : sert à rendre un serveur interne joignable depuis Internet.'],
   ['inside / outside','inside = interface côté réseau privé ; outside = interface côté Internet.'],
   ['Inside local / Inside global','Adresse privée du poste / adresse publique qui le représente sur Internet (show ip nat translations).']]},
 topo:NETNAT,
 tasks:[T('Avant le NAT : vérifie que PC-1 ne joint pas WEB-PUBLIC (203.0.113.10).','Le serveur reçoit le ping, mais ne sait pas répondre à une adresse privée (192.168.10.10) : elle n’existe pas sur Internet.','PC-1 : <code>ping 203.0.113.10<\/code> → « Request timed out ».',n=>true,{info:1}),
  T('Sur R1 : G0/0 est le côté intérieur (inside), G0/1 le côté Internet (outside).','Chaque interface doit dire de quel côté du NAT elle se trouve.','<code>interface g0/0<\/code> · <code>ip nat inside<\/code> · <code>interface g0/1<\/code> · <code>ip nat outside<\/code>',n=>natSide(n,'r1','Gi0/0')==='in'&&natSide(n,'r1','Gi0/1')==='out'),
  T('Sur R1 : ACL 1, qui liste les adresses du réseau 192.168.10.0/24 à traduire.','Une ACL standard qui décrit les adresses privées concernées par le NAT.','<code>access-list 1 permit 192.168.10.0 0.0.0.255<\/code>',n=>{const L=acl(n,'r1')['1'];return!!L&&L.r.some(r=>r.act==='permit'&&ip.s(r.s.a)==='192.168.10.0'&&ip.s(r.s.w)==='0.0.0.255')}),
  T('Sur R1 : PAT, tous les postes de l’ACL 1 sortent avec l’adresse de G0/1 (overload).','PAT = tout le monde partage une seule adresse publique ; le routeur les distingue par les ports.','<code>ip nat inside source list 1 interface g0/1 overload<\/code>',n=>{const C=(D(n,'r1').cfg.run.nat||{dyn:[]});return C.dyn.some(r=>r.acl==='1'&&r.ifn==='Gi0/1'&&r.ov)}),
  T('Test : PC-1 et PC-2 joignent WEB-PUBLIC.','Ensuite, sur R1 : show ip nat translations montre une ligne par poste (même adresse publique, ports différents).','PC-1 et PC-2 : <code>ping 203.0.113.10<\/code> · R1 : <code>show ip nat translations<\/code>',n=>S.reach(n,'p1','203.0.113.10')&&S.reach(n,'p2','203.0.113.10')),
  T('Sur R1 : NAT statique, publie SRV-INTRA (192.168.10.100) sur l’adresse publique 203.0.113.5.','Le NAT statique associe une adresse privée à une adresse publique, toujours la même.','<code>ip nat inside source static 192.168.10.100 203.0.113.5<\/code>',n=>{const C=(D(n,'r1').cfg.run.nat||{st:[]});return C.st.some(x=>x.l==='192.168.10.100'&&x.g==='203.0.113.5')}),
  T('Test : PC-INTERNET ouvre le site de SRV-INTRA avec l’adresse publique.','Depuis Internet, on ne connaît que l’adresse publique.','PC-INTERNET : <code>curl http://203.0.113.5<\/code> (page « SRV-INTRA »).',n=>S.web(n,'px','203.0.113.5')),
  T('Sur R1 : sauvegarde la configuration.','Dernière étape.','<code>end<\/code> · <code>copy running-config startup-config<\/code>',n=>saved(n,'r1'),{after:6,ptw:'Colle aussi « show startup-config » de R1.'})],
 recap:['NAT = ip nat inside / outside sur les interfaces + une règle.','PAT : access-list 1 permit <LAN> <masque générique> puis ip nat inside source list 1 interface <sortie> overload.','NAT statique (serveur publié) : ip nat inside source static <privée> <publique>.','Vérifier : show ip nat translations (Inside local ↔ Inside global) et show ip nat statistics.']};
const NETSSH=()=>mk(n=>{n.add('router',{id:'r1',name:'Router',x:350,y:180});n.add('switch',{id:'s1',name:'SW1',x:350,y:340});
 pc(n,'pa','PC-ADMIN',200,500,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'});pc(n,'p2','PC-2',500,500,{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.1'});
 n.link('pa','Fa0','s1','Fa0/1');n.link('p2','Fa0','s1','Fa0/2');n.link('r1','Gi0/0','s1','Gi0/1');
 const r=n.devs.r1;r.cfg.run.ifs['Gi0/0']={shut:false,ip:'192.168.1.1',mask:'255.255.255.0'}});
const PSC=(n,id,p)=>{const d=D(n,id);return d&&S.PSEC?S.PSEC.of(d,p):null};
const L15={id:'s15',n:15,niv:'Sécurité et Internet',t:'Administrer à distance en sécurité : SSH et port-security',dur:45,lbl:'Lab 15',hc:1,
 notion:{quoi:'Pour administrer un routeur sans câble console, on s’y connecte par le réseau. Telnet envoie tout en clair (mots de passe compris) ; SSH chiffre la session. Port-security, sur le switch, limite les adresses MAC autorisées sur un port : un appareil inconnu branché à la place du poste coupe le port.',
  mots:[['Telnet','Protocole d’accès à distance en mode texte (port TCP 23). Tout passe en clair : quelqu’un qui écoute le réseau voit le mot de passe.'],
   ['SSH','Secure Shell : accès à distance chiffré (port TCP 22). Il faut une clé RSA sur l’appareil, donc un hostname et un nom de domaine.'],
   ['Ligne vty','Les « terminaux virtuels » : les entrées par lesquelles arrivent les sessions Telnet / SSH (line vty 0 4 = 5 sessions).'],
   ['login local','La ligne vérifie le nom et le mot de passe dans les comptes « username » de l’appareil.'],
   ['Port-security','Fonction du switch qui n’accepte sur un port que certaines adresses MAC (apprises en « sticky » ou tapées) ; sinon : violation.'],
   ['err-disabled','État d’un port coupé par le switch pour se protéger. On le relance par shutdown puis no shutdown.']]},
 topo:NETSSH,
 tasks:[T('Sur le routeur : nomme-le R1, donne le domaine tssr.lan et crée une clé RSA de 1024 bits.','La clé RSA (qui sert à chiffrer SSH) porte le nom « nom.domaine » : sans le nom et le domaine, le routeur refuse de la créer.','<code>hostname R1<\/code> · <code>ip domain-name tssr.lan<\/code> · <code>crypto key generate rsa<\/code> puis <code>1024<\/code>',n=>{const R=D(n,'r1').cfg.run;return R.host==='R1'&&R.dom==='tssr.lan'&&!!R.ssh&&R.ssh.key>=1024}),
  T('Sur R1 : compte local admin (avec secret), enable secret, et SSH version 2 seulement.','Le compte « username » sert à se connecter ; enable secret est obligatoire pour passer en # à distance.','<code>username admin secret Adm1n!<\/code> · <code>enable secret cisco<\/code> · <code>ip ssh version 2<\/code>',n=>{const R=D(n,'r1').cfg.run;return!!(R.users&&R.users.admin)&&!!R.secret&&!!R.ssh&&R.ssh.v===2}),
  T('Sur R1 : les lignes vty 0 4 vérifient les comptes locaux et n’acceptent que SSH.','login local = utiliser les comptes username ; transport input ssh = refuser Telnet.','<code>line vty 0 4<\/code> · <code>login local<\/code> · <code>transport input ssh<\/code>',n=>{const V=D(n,'r1').cfg.run.vty||{};return V.login==='local'&&V.tin==='ssh'}),
  T('Test : depuis PC-ADMIN, connecte-toi en SSH à R1 (compte admin), puis vérifie que Telnet est refusé.','Dans l’invite de commandes du PC : ssh -l utilisateur adresse. La 1re fois, accepte l’empreinte (yes).','PC-ADMIN : <code>ssh -l admin 192.168.1.1<\/code> · <code>yes<\/code> · mot de passe · <code>exit<\/code> · <code>telnet 192.168.1.1<\/code> (« Connect failed »)',n=>{const d=D(n,'pa');return!!(d&&d.remOk&&d.remOk['192.168.1.1|ssh'])},{stick:1,pt:'manual',ptw:'Une session SSH ne se voit pas dans le texte collé : fais-la dans Packet Tracer (PC-ADMIN → Command Prompt → ssh -l admin 192.168.1.1) et vérifie toi-même.'}),
  T('Sur SW1, port Fa0/1 (PC-ADMIN) : port-security, 1 adresse MAC au plus, apprise automatiquement (sticky), port coupé si un autre appareil se branche.','Le port doit d’abord être en mode access.','<code>interface fa0/1<\/code> · <code>switchport mode access<\/code> · <code>switchport port-security<\/code> · <code>switchport port-security maximum 1<\/code> · <code>switchport port-security mac-address sticky<\/code> · <code>switchport port-security violation shutdown<\/code>',n=>{const P=PSC(n,'s1','Fa0/1');return!!P&&P.on&&P.sticky&&(P.max||1)===1&&(P.viol||'shutdown')==='shutdown'}),
  T('Test : l’adresse MAC de PC-ADMIN est retenue par SW1.','Sticky retient l’adresse dès que le poste envoie quelque chose : fais un ping depuis PC-ADMIN, puis regarde sur SW1.','PC-ADMIN : <code>ping 192.168.1.1<\/code> · SW1 : <code>show port-security address<\/code>',n=>{const P=PSC(n,'s1','Fa0/1'),d=D(n,'pa');return!!P&&!!d&&P.macs.some(x=>x.m===d.ports.Fa0.mac)}),
  T('Sauvegarde R1 et SW1.','La clé RSA et les adresses sticky ne survivent au redémarrage que si la configuration est sauvegardée.','Sur les deux : <code>end<\/code> · <code>copy running-config startup-config<\/code>',n=>saved(n,'r1')&&saved(n,'s1'),{after:5,ptw:'Colle aussi « show startup-config » de R1 et SW1.'})],
 recap:['SSH : hostname + ip domain-name + crypto key generate rsa (≥ 768 bits pour la v2) + username + line vty : login local, transport input ssh.','À distance, enable demande l’enable secret (« % No password set » s’il n’y en a pas).','Port-security : switchport mode access, puis switchport port-security [maximum N] [mac-address sticky] [violation shutdown|restrict|protect].','Port err-disabled : trouver l’appareil fautif, puis shutdown / no shutdown.']};
const NETEG=()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:150,y:180});n.add('router',{id:'r2',name:'R2',x:400,y:120});n.add('router',{id:'r3',name:'R3',x:650,y:180});
 pc(n,'pa','PC-A',150,400,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'});pc(n,'pc','PC-C',650,400,{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.1'});
 n.link('r1','Se0/0/0','r2','Se0/0/0');n.link('r2','Gi0/1','r3','Gi0/1');n.link('pa','Fa0','r1','Gi0/0');n.link('pc','Fa0','r3','Gi0/0');
 const I=(id,o)=>{const r=n.devs[id].cfg.run;for(const k in o)r.ifs[k]=Object.assign({shut:false},o[k])};
 I('r1',{'Gi0/0':{ip:'192.168.1.1',mask:'255.255.255.0'},'Se0/0/0':{ip:'10.0.12.1',mask:'255.255.255.252',clock:64000}});
 I('r2',{'Se0/0/0':{ip:'10.0.12.2',mask:'255.255.255.252'},'Gi0/1':{ip:'10.0.23.1',mask:'255.255.255.252'}});
 I('r3',{'Gi0/1':{ip:'10.0.23.2',mask:'255.255.255.252'},'Gi0/0':{ip:'192.168.3.1',mask:'255.255.255.0'}});
 for(const d of ['r1','r2','r3'])n.devs[d].cfg.start=JSON.parse(JSON.stringify(n.devs[d].cfg.run))});
const egAll=(n,id)=>{const d=D(n,id),E=S.EIGRP;if(!d||!E||!E.on(d)||d.cfg.run.eigrp.as!==100)return false;return L3.ifs(n,d).filter(i=>i.a!=null&&!i.lo).every(i=>E.ifs(n,d).some(x=>x.n===i.n))};
const egNb=(n,id,k)=>{const d=D(n,id);return!!(d&&d.eigrp)&&Object.keys(d.eigrp.nb).length>=k};
const L16={id:'s16',n:16,niv:'Avancé',t:'Routage dynamique EIGRP sur trois routeurs',dur:40,lbl:'Lab 16',hc:1,
 notion:{quoi:'EIGRP est un protocole de routage dynamique de Cisco. Les routeurs voisins se découvrent par des messages Hello, s’échangent leurs réseaux, puis chacun calcule la meilleure route avec une métrique qui tient compte de la bande passante la plus faible du chemin et du délai cumulé.',
  mots:[['EIGRP','Enhanced Interior Gateway Routing Protocol : protocole de routage de Cisco (vu dans le TP 2.4.3.4). Distance administrative 90 pour ses routes internes (D), 170 pour les routes externes (D EX).'],
   ['Numéro d’AS','Le nombre tapé après « router eigrp » (ex. 100). Il doit être le même sur tous les routeurs, sinon ils ne deviennent pas voisins.'],
   ['Masque générique','L’inverse du masque : 0.0.0.3 pour un /30, 0.0.0.255 pour un /24. Il dit quelles interfaces la ligne network couvre.'],
   ['Successeur','Le voisin par lequel passe la meilleure route. Sa distance totale s’appelle la FD (Feasible Distance).'],
   ['passive-interface','L’interface n’envoie plus de Hello (inutile vers des PC), mais son réseau reste annoncé.']]},
 topo:NETEG,
 tasks:[T('Sur R1 : EIGRP numéro 100, qui annonce son LAN 192.168.1.0/24 et la liaison série 10.0.12.0/30.','Une ligne network par réseau, avec le masque générique (0.0.0.255 pour un /24, 0.0.0.3 pour un /30).','<code>router eigrp 100<\/code> · <code>network 192.168.1.0 0.0.0.255<\/code> · <code>network 10.0.12.0 0.0.0.3<\/code>',n=>egAll(n,'r1')),
  T('Sur R2 : EIGRP 100 sur ses deux liaisons (10.0.12.0/30 et 10.0.23.0/30).','Le même numéro (100) que sur R1, sinon ils ne se parlent pas.','<code>router eigrp 100<\/code> · <code>network 10.0.12.0 0.0.0.3<\/code> · <code>network 10.0.23.0 0.0.0.3<\/code>',n=>egAll(n,'r2')),
  T('Sur R3 : EIGRP 100 sur 10.0.23.0/30 et son LAN 192.168.3.0/24.','Même chose de l’autre côté.','<code>router eigrp 100<\/code> · <code>network 10.0.23.0 0.0.0.3<\/code> · <code>network 192.168.3.0 0.0.0.255<\/code>',n=>egAll(n,'r3')),
  T('Vérifie : R2 a deux voisins EIGRP.','Les routeurs se saluent (Hello) toutes les 5 s : attends quelques secondes.','R2 : <code>show ip eigrp neighbors<\/code> → 10.0.12.1 et 10.0.23.2',n=>egNb(n,'r2',2),{after:2}),
  T('Sur R1 et R3 : pas de Hello EIGRP vers les PC (G0/0 en passive-interface).','Dans router eigrp 100.','<code>router eigrp 100<\/code> · <code>passive-interface g0/0<\/code>',n=>{const p=id=>{const d=D(n,id);return!!(d&&d.cfg.run.eigrp&&(d.cfg.run.eigrp.pas||[]).includes('Gi0/0'))};return p('r1')&&p('r3')}),
  T('Vérifie : R1 connaît le LAN de R3 par EIGRP (ligne « D » dans show ip route).','Les routes apprises par EIGRP ont le code D.','R1 : <code>show ip route eigrp<\/code> → D 192.168.3.0/24 [90/…] via 10.0.12.2',n=>{const d=D(n,'r1');return!!d&&RT.table(n,d).some(r=>r.c==='D'&&ip.s(r.n)==='192.168.3.0'&&r.p===24)}),
  T('Test final : PC-A joint PC-C.','Clique sur PC-A → Invite de commandes.','PC-A : <code>ping 192.168.3.10<\/code>',n=>reach(n,'pa','192.168.3.10'),{after:5})],
 recap:['router eigrp <AS> : le même numéro sur tous les routeurs.','network <réseau> <masque générique> : une ligne par réseau à annoncer (le masque générique est l’inverse du masque).','passive-interface vers les PC.','Vérifier : show ip eigrp neighbors, show ip route eigrp (code D, distance 90), show ip protocols, show ip eigrp topology.']};
S.LABS.push(L13,L14,L15,L16);
/* mission 10 : ouvrir Internet à l'agence (NAT + ACL) */
M.push({id:'m10',niv:'Pro',t:'Ouvrir Internet à l’agence, en sécurité',dur:40,after:'s14',hc:1,
 ticket:{de:'M. Leroy, directeur de l’agence',objet:'Demande #2210 · Accès Internet et intranet de l’agence',prio:'Haute',ctx:'R1 relie le LAN des bureaux (192.168.10.0/24, passerelle .1), le LAN serveurs (192.168.20.0/24, SRV-INTRA en .10, passerelle .1) et la ligne Internet (G0/1, adresse publique 203.0.113.1/24 fournie par l’opérateur).',
  demande:['Tous les postes des bureaux doivent aller sur Internet (une seule adresse publique : celle de G0/1).','L’intranet (SRV-INTRA) doit être joignable depuis Internet à l’adresse 203.0.113.5.','Le poste invité (PC-INVITE, 192.168.10.50) ne doit PAS accéder au LAN serveurs ; il garde Internet.'],
  contraintes:['Ne modifier aucun poste.','Configuration de R1 sauvegardée.'],
  pt:'Routeur 2911 « R1 » : G0/0 vers SW-BUREAUX, G0/2 vers SW-SERV, G0/1 vers SW-INTERNET. PC-1 192.168.10.10, PC-INVITE 192.168.10.50, SRV-INTRA 192.168.20.10, WEB-PUBLIC 203.0.113.10, PC-INTERNET 203.0.113.50.'},
 notion:{quoi:'Une vraie demande d’entreprise mélange souvent plusieurs notions : ici NAT (sortie Internet et serveur publié) et ACL (isoler un poste).',mots:[['PAT','Tous les postes partagent l’adresse publique de l’interface Internet.'],['NAT statique','Une adresse publique fixe pour un serveur interne.'],['ACL','Liste de règles autoriser / refuser, appliquée sur une interface, dans un sens.']]},
 topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:350,y:180});n.add('switch',{id:'s1',name:'SW-BUREAUX',x:110,y:350});n.add('switch',{id:'s2',name:'SW-SERV',x:350,y:400});n.add('switch',{id:'sx',name:'SW-INTERNET',x:600,y:350});
  pc(n,'p1','PC-1',30,520,{ip:'192.168.10.10',mask:'255.255.255.0',gw:'192.168.10.1'});pc(n,'pi','PC-INVITE',190,520,{ip:'192.168.10.50',mask:'255.255.255.0',gw:'192.168.10.1'});
  srv(n,'si','SRV-INTRA',350,560,{ip:'192.168.20.10',mask:'255.255.255.0',gw:'192.168.20.1'});srv(n,'sw','WEB-PUBLIC',530,520,{ip:'203.0.113.10',mask:'255.255.255.0',gw:'203.0.113.254'});pc(n,'px','PC-INTERNET',690,520,{ip:'203.0.113.50',mask:'255.255.255.0',gw:'203.0.113.254'});
  n.link('p1','Fa0','s1','Fa0/1');n.link('pi','Fa0','s1','Fa0/2');n.link('r1','Gi0/0','s1','Gi0/1');n.link('si','Fa0','s2','Fa0/1');n.link('r1','Gi0/2','s2','Gi0/1');n.link('sw','Fa0','sx','Fa0/1');n.link('px','Fa0','sx','Fa0/2');n.link('r1','Gi0/1','sx','Gi0/1');
  cli(n,'r1',['interface g0/0','ip address 192.168.10.1 255.255.255.0','no shutdown','interface g0/2','ip address 192.168.20.1 255.255.255.0','no shutdown','interface g0/1','ip address 203.0.113.1 255.255.255.0','no shutdown'])}),
 tasks:[T('Test : PC-1 va sur Internet (WEB-PUBLIC 203.0.113.10).','Il faut la PAT sur R1 : inside / outside sur les interfaces, une ACL des adresses privées, puis la règle overload.','R1 : <code>ip nat inside<\/code> sur G0/0 et G0/2 · <code>ip nat outside<\/code> sur G0/1 · <code>access-list 1 permit 192.168.10.0 0.0.0.255<\/code> · <code>ip nat inside source list 1 interface g0/1 overload<\/code>',n=>S.reach(n,'p1','203.0.113.10')),
  T('Test : PC-INVITE va aussi sur Internet.','Il est dans le même réseau que PC-1.','Rien de plus si la PAT couvre 192.168.10.0/24.',n=>S.reach(n,'pi','203.0.113.10')),
  T('Test : depuis Internet, l’intranet répond sur 203.0.113.5.','NAT statique du serveur. Son port sur R1 (G0/2) doit être « inside ».','R1 : <code>ip nat inside source static 192.168.20.10 203.0.113.5<\/code>',n=>S.web(n,'px','203.0.113.5')),
  T('Test : PC-1 ouvre l’intranet.','Un poste interne utilise l’adresse privée du serveur.','PC-1 : <code>curl http://192.168.20.10<\/code>',n=>S.web(n,'p1','192.168.20.10')&&S.web(n,'px','203.0.113.5')),
  T('Sécurité : PC-INVITE ne doit plus accéder au réseau des serveurs (ni web, ni ping)…','ACL étendue près de la source (G0/0 in) ou standard près de la destination (G0/2 out), avec une ligne permit pour le reste.','R1 : <code>access-list 110 deny ip host 192.168.10.50 192.168.20.0 0.0.0.255<\/code> · <code>access-list 110 permit ip any any<\/code> · <code>interface g0/0<\/code> · <code>ip access-group 110 in<\/code>',
   n=>S.reach(n,'p1','192.168.20.10')!==undefined&&!S.web(n,'pi','192.168.20.10')&&!S.reach(n,'pi','192.168.20.10')&&S.web(n,'p1','192.168.20.10')),
  T('… mais PC-INVITE garde l’accès à Internet.','Ton ACL ne doit bloquer QUE le réseau des serveurs.','PC-INVITE : <code>ping 203.0.113.10<\/code>.',n=>!S.web(n,'pi','192.168.20.10')&&S.reach(n,'pi','203.0.113.10')),
  T('Ne modifie aucun poste.','C’est une contrainte du ticket.','Adresses et passerelles d’origine.',n=>hip(n,'p1','192.168.10.10',24)&&hip(n,'pi','192.168.10.50',24)&&hgw(n,'p1','192.168.10.1')&&hgw(n,'pi','192.168.10.1')&&S.reach(n,'p1','203.0.113.10')),
  T('Sur R1 : sauvegarde la configuration.','C’est une contrainte du ticket.','<code>end<\/code> · <code>copy running-config startup-config<\/code>',n=>saved(n,'r1')&&S.reach(n,'p1','203.0.113.10'),{ptw:'Colle aussi « show startup-config » de R1.'})],
 recap:['PAT pour tous les postes, NAT statique pour le serveur publié.','L’ACL ne bloque que ce qui est demandé : toujours finir par permit ip any any (sinon le refus implicite coupe tout le reste, Internet compris).','Recette complète : ce qui doit marcher ET ce qui ne doit plus marcher.'],
 modele:['Demande #2210 (M. Leroy) : accès Internet de l’agence, intranet publié, poste invité isolé.','Vérifié : R1 G0/0 192.168.10.1, G0/2 192.168.20.1, G0/1 203.0.113.1 ; avant : pas d’accès Internet (adresses privées).','Fait : ip nat inside (G0/0, G0/2) / outside (G0/1) ; access-list 1 permit 192.168.10.0 0.0.0.255 ; ip nat inside source list 1 interface g0/1 overload ; ip nat inside source static 192.168.20.10 203.0.113.5 ; access-list 110 deny ip host 192.168.10.50 192.168.20.0 0.0.0.255 + permit ip any any, appliquée en entrée sur G0/0 ; sauvegarde.','Tests : PC-1 et PC-INVITE pingent 203.0.113.10 ; PC-INTERNET ouvre http://203.0.113.5 ; PC-INVITE refusé vers 192.168.20.10 ; PC-1 ouvre l’intranet.','M. Leroy prévenu ; plan d’adressage et fiche mis à jour.']});

M.forEach((m,i)=>{m.n=i+1;m.lbl='Mission '+(i+1);m.mission=1;m.fiche=FICHE;m.tasks.forEach(t=>{})});
S.LABS.push(...M);S.MISSIONS=M;S.FICHE=FICHE;
S.MSH={acl,ag,natSide,pcVlan,subOf,ipOf,inNet,gotDhcp,srvPool,srvOn,secure,cli,srv,sig};
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 10 : ECF blanc. Un sujet tiré au hasard (entreprise, VLAN, adresses, protocole de routage),
   chronométré, sans indice ni coche pendant l'épreuve ; correction à la fin avec une note sur 20 et la solution de chaque critère raté.
   Scénarios écrits pour l'appli (entreprises fictives). Les commandes sont celles des cours (VLAN, Routeurs, DHCP, NAT/PAT) ;
   l'ACL du sujet complet est hors cours (vérifiée sur la documentation Cisco). */
(function(G){
const S=G.SIMU;if(!S||!S.LABH||!S.MSH)return;
const {ip,Net,ROLES}=S;const SW=ROLES.switch,RTR=ROLES.router;
const {D,swv,acc,trk,saved,knowsBy,T,mk,pc}=S.LABH;const {acl,natSide,subOf,secure,srv,srvPool}=S.MSH;

/* tirage reproductible à partir d'une graine */
const rnd=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const COMP=['Garage Marchand','Cabinet Lefèvre et associés','Boulangerie du Port','Agence immobilière Riviera','Clinique vétérinaire des Tilleuls','Imprimerie Morel','Transports Girard','Librairie des Halles'];
const VA=['ADMIN','BUREAUX','VENTE','ACCUEIL'],VB=['SERVEURS','TECH','PRODUCTION'];
const WAN=['203.0.113','198.51.100'];

/* le réseau tourne 60 s sur une COPIE (DHCP, routage) ; on lit ensuite les adresses obtenues */
function warm(n){const s=S.MSH.sig(n);if(n._ew&&n._ew.s===s)return n._ew.c;const c=Net.from(n.toJSON());
 for(const d of Object.values(c.devs))if(d.cfg.dhcp&&!d.cfg.ptdhcp&&c.portUp(d.id,'Fa0')&&!d.dh)S.DHCPC.start(c,d);c.run(60000);n._ew={s,c};return c}
const dhcpIn=(n,id,net)=>{const d=n.devs[id];if(!d)return false;if(d.cfg.ptdhcp){const a=ip.n(d.cfg.ip);return a!=null&&ip.net(a,24)===ip.n(net)}
 const c=warm(n),x=c.devs[id];return!!(x&&x.cfg.dhcp&&x.dh&&!x.dh.apipa&&ip.net(x.dh.a,24)===ip.n(net))};
const subOk=(n,id,v,a)=>{const c=subOf(n,id,v);return!!c&&c.ip===a&&ip.maskP(c.mask)===24};
const routeTo=(n,id,net,how)=>how==='statique'?knowsBy(n,id,net,'S')||knowsBy(n,id,'0.0.0.0/0','S'):knowsBy(n,id,net,how==='OSPF'?'O':'R');

function gen(seed,size){const R=rnd(seed),pick=L=>L[Math.floor(R()*L.length)],big=size==='complet';
 const comp=pick(COMP),va=pick([10,20,30]),vb=va+pick([10,20,30]),na=pick(VA),nb=pick(VB);
 const A=`192.168.${va}.0`,B=`192.168.${vb}.0`,ga=`192.168.${va}.${pick([1,254])}`,gb=`192.168.${vb}.${pick([1,254])}`;
 const exHi=ga.endsWith('.254'),srvA=`192.168.${vb}.${pick([10,20,50])}`;
 /* serveur DHCP placé dans le VLAN des PC, sur une adresse réservée (pas de relais à configurer) */
 const dhA=A.replace(/0$/,exHi?'250':'10');
 const w=pick(WAN),wr=`${w}.${2+Math.floor(R()*6)}`,web=`${w}.${pick([80,100,200])}`;
 const s2=`172.16.${pick([1,2,3,5])}.0`,g2=s2.replace(/0$/,'1'),pc2=s2.replace(/0$/,'10');
 const wanN=`10.${Math.floor(R()*200)+10}.0.0`,w1=wanN.replace(/0$/,'1'),w2=wanN.replace(/0$/,'2');
 const how=pick(['OSPF','RIPv2','statique']);
 const plan=[['R1','G0/0.'+va,ga,'255.255.255.0','—'],['R1','G0/0.'+vb,gb,'255.255.255.0','—'],['R1','G0/1 (Internet)',wr,'255.255.255.0','—'],
  ...(big?[['R1','S0/0/0 (DCE)',w1,'255.255.255.252','—'],['R2','S0/0/0',w2,'255.255.255.252','—'],['R2','G0/0',g2,'255.255.255.0','—'],['PC-S2','Fa0',pc2,'255.255.255.0',g2]]:[]),
  ['PC-A1, PC-A2','Fa0','DHCP (donné par SRV-DHCP)',`(${A}/24)`,ga],['SRV-DHCP','Fa0',dhA,'255.255.255.0',ga],['SRV','Fa0',srvA,'255.255.255.0',gb],['WEB (Internet)','Fa0',web,'255.255.255.0','déjà configuré']];
 const ex=exHi?`${A.replace(/0$/,'250')} à ${ga}`:`${A.replace(/0$/,'1')} à ${A.replace(/0$/,'10')}`;
 /* pool du serveur : de lo à hi (dernier octet), sans les adresses réservées */
 const lo=exHi?1:11,hi=exHi?249:254,first=A.replace(/0$/,String(lo)),cnt=hi-lo+1;
 const topo=()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:330,y:170});n.add('switch',{id:'s1',name:'SW1',x:150,y:330});n.add('switch',{id:'sx',name:'SW-INTERNET',x:560,y:330});
  pc(n,'a1','PC-A1',40,500,{dhcp:false});pc(n,'a2','PC-A2',160,500,{dhcp:false});srv(n,'sv','SRV',290,500,{});srv(n,'dh','SRV-DHCP',-80,420,{});
  srv(n,'wb','WEB',560,500,{ip:web,mask:'255.255.255.0',gw:`${w}.254`});
  n.link('a1','Fa0','s1','Fa0/1');n.link('a2','Fa0','s1','Fa0/2');n.link('sv','Fa0','s1','Fa0/3');n.link('dh','Fa0','s1','Fa0/4');n.link('r1','Gi0/0','s1','Gi0/1');n.link('wb','Fa0','sx','Fa0/1');n.link('r1','Gi0/1','sx','Gi0/1');
  if(big){n.add('router',{id:'r2',name:'R2',x:330,y:20});n.add('switch',{id:'s2',name:'SW2',x:600,y:60});pc(n,'p2','PC-S2',720,170,{});
   n.link('r1','Se0/0/0','r2','Se0/0/0');n.link('r2','Gi0/0','s2','Gi0/1');n.link('p2','Fa0','s2','Fa0/1')}});
 const ios=big?['r1','r2','s1']:['r1','s1'];
 const rcmd=how==='OSPF'?`<code>router ospf 1<\/code> · <code>network ${wanN} 0.0.0.3 area 0<\/code> · <code>network ${A} 0.0.0.255 area 0<\/code> · <code>network ${B} 0.0.0.255 area 0<\/code> (R1) · <code>network ${s2} 0.0.0.255 area 0<\/code> (R2) · sur R1 : <code>default-information originate<\/code> + <code>ip route 0.0.0.0 0.0.0.0 ${w}.254<\/code> (ou une route par défaut statique sur R2)`
  :how==='RIPv2'?`<code>router rip<\/code> · <code>version 2<\/code> · <code>no auto-summary<\/code> · <code>network<\/code> de chaque réseau branché · sur R2 : <code>ip route 0.0.0.0 0.0.0.0 ${w1}<\/code> (ou default-information originate sur R1)`
  :`R1 : <code>ip route ${s2} 255.255.255.0 ${w2}<\/code> · R2 : <code>ip route 0.0.0.0 0.0.0.0 ${w1}<\/code>`;
 const tasks=[
  T(`SW1 : VLAN ${va} nommé ${na} et VLAN ${vb} nommé ${nb}.`,'','<code>vlan '+va+'<\/code> · <code>name '+na+'<\/code> · <code>vlan '+vb+'<\/code> · <code>name '+nb+'<\/code>',n=>swv(n,'s1',va,na)&&swv(n,'s1',vb,nb),{pts:2}),
  T(`SW1 : Fa0/1, Fa0/2 et Fa0/4 (PC-A1, PC-A2, SRV-DHCP) en access VLAN ${va}, Fa0/3 (SRV) en access VLAN ${vb}.`,'',`<code>interface range fa0/1 - 2<\/code> · <code>switchport mode access<\/code> · <code>switchport access vlan ${va}<\/code> · <code>interface fa0/4<\/code> · <code>switchport mode access<\/code> · <code>switchport access vlan ${va}<\/code> · <code>interface fa0/3<\/code> · <code>switchport mode access<\/code> · <code>switchport access vlan ${vb}<\/code>`,n=>acc(n,'s1','Fa0/1',va)&&acc(n,'s1','Fa0/2',va)&&acc(n,'s1','Fa0/4',va)&&acc(n,'s1','Fa0/3',vb),{pts:2}),
  T('SW1 : Gi0/1 (vers R1) en trunk.','','<code>interface gi0/1<\/code> · <code>switchport mode trunk<\/code>',n=>trk(n,'s1','Gi0/1'),{pts:1}),
  T(`R1 : router-on-a-stick, G0/0.${va} = ${ga}/24 et G0/0.${vb} = ${gb}/24, G0/0 allumée.`,'',`<code>interface g0/0<\/code> · <code>no shutdown<\/code> · <code>interface g0/0.${va}<\/code> · <code>encapsulation dot1Q ${va}<\/code> · <code>ip address ${ga} 255.255.255.0<\/code> (idem .${vb})`,n=>subOk(n,'r1',va,ga)&&subOk(n,'r1',vb,gb)&&!RTR.ifc(D(n,'r1'),'Gi0/0').shut,{pts:3}),
  T(`SRV : adresse fixe ${srvA} / 255.255.255.0, passerelle ${gb}.`,'',`SRV → Configuration IP : ${srvA} · 255.255.255.0 · ${gb}`,n=>{const d=D(n,'sv');return d.cfg.ip===srvA&&ip.maskP(d.cfg.mask)===24&&d.cfg.gw===gb},{pts:1}),
  T(`DHCP pour le VLAN ${va} : SRV-DHCP en adresse fixe ${dhA}/24 (passerelle ${ga}) ; dans sa fenêtre Services, service DHCP activé avec un pool ${na} (passerelle ${ga}, adresses ${ex} jamais données) ; PC-A1 et PC-A2 en DHCP obtiennent une adresse.`,'',`SRV-DHCP → Configuration IP : ${dhA} · 255.255.255.0 · ${ga} ; SRV-DHCP → Services → DHCP : Activé · Nom <code>${na}<\/code> · Première adresse <code>${first}<\/code> · Masque <code>255.255.255.0<\/code> · Passerelle <code>${ga}<\/code> · Nombre <code>${cnt}<\/code> ; PC-A1, PC-A2 : Configuration IP → DHCP`,n=>{const d=D(n,'dh');return!!d&&d.cfg.ip===dhA&&srvPool(n,'dh',A,ga,lo,hi)&&dhcpIn(n,'a1',A)&&dhcpIn(n,'a2',A)},{pts:3,pt:'manual',ptw:'Le service DHCP du serveur ne se voit pas dans le texte Packet Tracer : vérifie que PC-A1 et PC-A2 reçoivent une adresse.'}),
  T(`Recette : PC-A1 joint SRV (${srvA}).`,'','<code>ping '+srvA+'<\/code> depuis PC-A1 (VLAN, trunk, sous-interfaces, passerelles)',n=>S.reach(n,'a1',srvA),{pts:big?1:2}),
  ...(big?[
   T(`Liaison série R1 S0/0/0 (DCE, 64000) – R2 S0/0/0 : ${w1}/30 et ${w2}/30.`,'',`R1 : <code>interface s0/0/0<\/code> · <code>ip address ${w1} 255.255.255.252<\/code> · <code>clock rate 64000<\/code> · <code>no shutdown<\/code> ; R2 : <code>ip address ${w2} 255.255.255.252<\/code> · <code>no shutdown<\/code>`,n=>(RTR.up(n,D(n,'r1'),'Se0/0/0')&&RTR.ifc(D(n,'r1'),'Se0/0/0').ip===w1&&RTR.ifc(D(n,'r2'),'Se0/0/0').ip===w2),{pts:2}),
   T(`R2 G0/0 = ${g2}/24 ; PC-S2 = ${pc2}/24, passerelle ${g2}.`,'',`R2 : <code>interface g0/0<\/code> · <code>ip address ${g2} 255.255.255.0<\/code> · <code>no shutdown<\/code> ; PC-S2 : ${pc2} · 255.255.255.0 · ${g2}`,n=>{const d=D(n,'p2'),c=RTR.ifc(D(n,'r2'),'Gi0/0');return d.cfg.ip===pc2&&d.cfg.gw===g2&&c.ip===g2&&!c.shut},{pts:1}),
   T(`Routage ${how==='statique'?'statique':how} entre R1 et R2 : PC-S2 joint la passerelle du VLAN ${va} (${ga}).`,'',rcmd,n=>routeTo(n,'r1',s2+'/24',how)&&S.reach(n,'p2',ga),{pts:2})]:[]),
  T(`PAT sur R1 : ${big?'tous les réseaux internes sortent':'le VLAN '+va+' sort'} sur Internet avec l’adresse de G0/1 (${wr}) ; PC-A1${big?' et PC-S2':''} ouvrent le site ${web}.`,'',`R1 : <code>interface g0/1<\/code> · <code>ip address ${wr} 255.255.255.0<\/code> · <code>no shutdown<\/code> · <code>ip nat outside<\/code> ; G0/0.${va}, G0/0.${vb}${big?', S0/0/0':''} : <code>ip nat inside<\/code> ; <code>access-list 1 permit ${A} 0.0.0.255<\/code>${big?` · <code>access-list 1 permit ${s2} 0.0.0.255<\/code>`:''} · <code>ip nat inside source list 1 interface g0/1 overload<\/code>`,
   n=>S.web(n,'a1',web)&&(!big||S.web(n,'p2',web)),{pts:3}),
  ...(big?[T(`Sécurité (ACL) : PC-S2 n’a pas accès à SRV (ni ping, ni web) mais garde Internet. Hors cours.`,'',`R1 : <code>access-list 110 deny ip ${s2} 0.0.0.255 host ${srvA}<\/code> · <code>access-list 110 permit ip any any<\/code> · <code>interface s0/0/0<\/code> · <code>ip access-group 110 in<\/code>`,n=>!S.reach(n,'p2',srvA)&&!S.web(n,'p2',srvA)&&S.web(n,'p2',web)&&S.web(n,'a1',srvA),{pts:2})]:[]),
  T(`Sécurité : enable secret et mot de passe console avec login sur ${ios.map(x=>x.toUpperCase()).join(', ')}.`,'','<code>enable secret …<\/code> · <code>line console 0<\/code> · <code>password …<\/code> · <code>login<\/code>',n=>ios.every(x=>secure(n,x)),{pts:2}),
  T(`Configurations sauvegardées (${ios.map(x=>x.toUpperCase()).join(', ')}).`,'','<code>copy running-config startup-config<\/code> sur chaque équipement',n=>ios.every(x=>saved(n,x))&&ios.every(x=>secure(n,x)),{pts:1,ptw:'Colle aussi « show startup-config » de chaque équipement.'})];
 const tot=tasks.reduce((a,t)=>a+t.pts,0);
 return{id:'ecf',exam:1,seed,size,comp,P:{va,vb,na,nb,A,B,ga,gb,exHi,srvA,w,wr,web,s2,g2,pc2,wanN,w1,w2,how},lbl:'ECF blanc',t:`${comp} (${big?'sujet complet':'sujet court'})`,niv:'ECF',dur:big?210:90,tot,plan,how,
  ticket:{de:'Jury (sujet d’entraînement)',objet:`ECF blanc · ${comp}`,prio:big?'3 h 30':'1 h 30',
   ctx:`L’entreprise ${comp} ${big?'a deux sites : le siège (R1, SW1) et une agence (R2, SW2), reliés par une liaison série. ':''}Au siège, le VLAN ${va} ${na} (postes en DHCP, servis par SRV-DHCP) et le VLAN ${vb} ${nb} (le serveur SRV) passent par un seul câble vers R1 (router-on-a-stick). R1 a l’accès Internet sur G0/1.`,
   demande:[`Créer et nommer les VLAN, configurer les ports et le trunk.`,`Router entre les VLAN sur R1 (sous-interfaces).`,`Distribuer les adresses du VLAN ${va} par DHCP depuis le serveur SRV-DHCP, branché dans ce VLAN.`,...(big?[`Relier R1 et R2 en série et router entre les sites (${how==='statique'?'routes statiques':how}).`,'Interdire au poste de l’agence l’accès au serveur (ACL).']:[]),'Donner l’accès Internet (PAT).','Sécuriser l’accès aux équipements et sauvegarder.'],
   contraintes:['Respecter le plan d’adressage ci-dessous.','Pas d’indice pendant l’épreuve : la correction arrive à la fin.'],
   pt:`Reproduis la topologie : R1 (2911${big?' + HWIC-2T':''}), SW1 (2960)${big?', R2 (2911 + HWIC-2T), SW2':''}, PC-A1 Fa0/1, PC-A2 Fa0/2, SRV Fa0/3, SRV-DHCP Fa0/4 de SW1, R1 G0/0 – SW1 Gi0/1, R1 G0/1 – SW-INTERNET – WEB (${web}, passerelle ${w}.254)${big?', R1 S0/0/0 (DCE) – R2 S0/0/0, R2 G0/0 – SW2 – PC-S2':''}.`},
  notion:{quoi:'Épreuve chronométrée comme à l’ECF : lis tout le sujet, fais un plan, avance dans l’ordre (VLAN → routage → services → sécurité → sauvegarde), et teste au fur et à mesure.',mots:[['Barème','Chaque critère rapporte des points ; la note est ramenée sur 20.'],['Recette','Les tests qui prouvent que c’est fait : ping, page web, adresse DHCP reçue.']]},
  topo,tasks,recap:['Ordre de travail : VLAN et ports → trunk → sous-interfaces → serveurs (adresse fixe, puis DHCP) → routage → NAT → sécurité → sauvegarde.','Tester après chaque étape (ping), pas seulement à la fin.','Lire le plan d’adressage deux fois : une faute de frappe coûte plusieurs critères.']}}
const io=(N,id,lines)=>{const d=N.devs[id];const c={net:N,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}S.IOS.exec(c,l);N.run(500)}};
/* solution complète d'un sujet (tests, « Casse mon réseau », comparaison avec la solution) */
function solve(L,N){const P=L.P,big=L.size==='complet',sec=['enable secret cisco','line console 0','password tssr','login','exit'];
   io(N,'s1',['en','conf t','vlan '+P.va,'name '+P.na,'vlan '+P.vb,'name '+P.nb,'interface range fa0/1 - 2','switchport mode access','switchport access vlan '+P.va,'interface fa0/4','switchport mode access','switchport access vlan '+P.va,'interface fa0/3','switchport mode access','switchport access vlan '+P.vb,'interface gi0/1','switchport mode trunk','exit',...sec,'end','copy running-config startup-config','']);
      io(N,'r1',['en','conf t','interface g0/0','no shutdown','interface g0/0.'+P.va,'encapsulation dot1Q '+P.va,'ip address '+P.ga+' 255.255.255.0','ip nat inside','interface g0/0.'+P.vb,'encapsulation dot1Q '+P.vb,'ip address '+P.gb+' 255.255.255.0','ip nat inside',
    'interface g0/1','ip address '+P.wr+' 255.255.255.0','no shutdown','ip nat outside','exit',
    'access-list 1 permit '+P.A+' 0.0.0.255',...(big?['access-list 1 permit '+P.s2+' 0.0.0.255','interface s0/0/0','ip address '+P.w1+' 255.255.255.252','clock rate 64000','no shutdown','ip nat inside','ip access-group 110 in','exit',
     'access-list 110 deny ip '+P.s2+' 0.0.0.255 host '+P.srvA,'access-list 110 permit ip any any',
     ...(P.how==='OSPF'?['ip route 0.0.0.0 0.0.0.0 '+P.w+'.254','router ospf 1','network '+P.wanN+' 0.0.0.3 area 0','network '+P.A+' 0.0.0.255 area 0','network '+P.B+' 0.0.0.255 area 0','default-information originate','exit']:P.how==='RIPv2'?['router rip','version 2','no auto-summary','network '+P.wanN,'network '+P.A,'network '+P.B,'exit']:['ip route '+P.s2+' 255.255.255.0 '+P.w2])]:[]),
    'ip nat inside source list 1 interface g0/1 overload',...sec,'end','copy running-config startup-config','']);
   if(big)io(N,'r2',['en','conf t','interface s0/0/0','ip address '+P.w2+' 255.255.255.252','no shutdown','interface g0/0','ip address '+P.g2+' 255.255.255.0','no shutdown','exit',
    ...(P.how==='OSPF'?['router ospf 1','network '+P.wanN+' 0.0.0.3 area 0','network '+P.s2+' 0.0.0.255 area 0','exit']:P.how==='RIPv2'?['router rip','version 2','no auto-summary','network '+P.wanN,'network '+P.s2,'exit','ip route 0.0.0.0 0.0.0.0 '+P.w1]:['ip route 0.0.0.0 0.0.0.0 '+P.w1]),...sec,'end','copy running-config startup-config','']);
   Object.assign(N.devs.sv.cfg,{ip:P.srvA,mask:'255.255.255.0',gw:P.gb});Object.assign(N.devs.dh.cfg,{ip:P.A.replace(/0$/,P.exHi?'250':'10'),mask:'255.255.255.0',gw:P.ga});N.devs.dh.cfg.svc.dhcp={on:true,pools:[{name:P.na,start:P.A.replace(/0$/,P.exHi?'1':'11'),mask:'255.255.255.0',gw:P.ga,dns:'',max:P.exHi?249:244}]};Object.assign(N.devs.a1.cfg,{dhcp:true});Object.assign(N.devs.a2.cfg,{dhcp:true});if(big)Object.assign(N.devs.p2.cfg,{ip:P.pc2,mask:'255.255.255.0',gw:P.g2});N.refresh();N.run(2000)}
const memo={};
S.ECF={gen:(seed,size)=>memo[seed+size]||(memo[seed+size]=gen(seed,size)),
 /* note sur 20 à partir des résultats (tableau de booléens) */
 solve,
 note(L,res){const g=L.tasks.reduce((a,t,i)=>a+(res[i]?t.pts:0),0);return Math.round(g*20/L.tot*2)/2}};
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 11 : « Casse mon réseau ». On part d'un réseau qui marche (le projet ouvert ou un réseau d'entreprise tout prêt),
   l'appli y cache 1 à 3 pannes choisies au hasard (chacune vérifiée : elle casse au moins un ping qui marchait), et tu dois les retrouver
   avec les outils du dépannage (ping, ipconfig, show …). Les pannes sont des erreurs de configuration ou de câblage courantes. */
(function(G){
const S=G.SIMU;if(!S||!S.pingAll)return;
const {ip,Net,ROLES,TYPES}=S;const SW=ROLES.switch,RTR=ROLES.router;
const rnd=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const host=d=>TYPES[d.type]&&TYPES[d.type].role==='host',isSw=d=>d.type==='switch'||d.type==='mls',isR=d=>d.type==='router';
const C=o=>JSON.parse(JSON.stringify(o));
const lastTo=(a,b)=>a.replace(/\d+$/,String(b));
const wild=(o)=>ip.s(o.n)+' '+ip.s(o.w);

/* Chaque type de panne : liste des endroits possibles dans le JSON, application (sur run ET startup), test « réparée » sur le réseau vivant,
   texte révélé, indice 1 (où chercher / symptôme), indice 2 (la correction). */
const K={
 gw:{find:j=>j.devs.filter(d=>host(d)&&!d.cfg.dhcp&&d.cfg.gw).map(d=>{const g=d.cfg.gw,alt=lastTo(g,+g.split('.')[3]===253?252:253);return{dev:d.id,orig:g,alt}}),
  app:(j,f)=>{dv(j,f.dev).cfg.gw=f.alt},ok:(n,f)=>n.devs[f.dev]&&n.devs[f.dev].cfg.gw===f.orig,
  t:f=>`${f.nm} : mauvaise passerelle (${f.alt} au lieu de ${f.orig}).`,h1:f=>`${f.nm} joint son propre réseau mais rien au-delà. Compare sa configuration IP (ipconfig) avec l’adresse de son routeur.`,h2:f=>`Configuration IP de ${f.nm} : passerelle <code>${f.orig}<\/code>.`},
 hip:{find:j=>j.devs.filter(d=>host(d)&&!d.cfg.dhcp&&d.cfg.ip).map(d=>{const o=d.cfg.ip.split('.');o[2]=String((+o[2]+1)%256);return{dev:d.id,orig:d.cfg.ip,alt:o.join('.')}}),
  app:(j,f)=>{dv(j,f.dev).cfg.ip=f.alt},ok:(n,f)=>n.devs[f.dev]&&n.devs[f.dev].cfg.ip===f.orig,
  t:f=>`${f.nm} : faute de frappe dans l’adresse IP (${f.alt} au lieu de ${f.orig}).`,h1:f=>`${f.nm} ne joint même pas sa passerelle. Son adresse est-elle dans le même réseau que la passerelle ?`,h2:f=>`Configuration IP de ${f.nm} : adresse <code>${f.orig}<\/code>.`},
 shut:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>!p.startsWith('Lo')&&c.shut===false&&(c.ip||Object.keys(d.cfg.run.ifs).some(x=>x.startsWith(p+'.')))).map(([p])=>({dev:d.id,p}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].shut=true}),ok:(n,f)=>n.devs[f.dev]&&!RTR.ifc(n.devs[f.dev],f.p).shut,
  t:f=>`${f.nm} : interface ${f.p} éteinte (shutdown).`,h1:f=>`Un routeur a une interface « administratively down ». Regarde <code>show ip interface brief<\/code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}<\/code> · <code>no shutdown<\/code>.`},
 vlan:{find:j=>j.devs.filter(isSw).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>c.mode==='access'&&c.av>1&&lk(j,d.id,p)&&host(dv(j,lk(j,d.id,p)))).flatMap(([p,c])=>{const o=Object.keys(d.cfg.vlans||{}).map(Number).filter(v=>v>1&&v<1002&&v!==c.av);return o.length?[{dev:d.id,p,orig:c.av,alt:o[0]}]:[]})),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].av=f.alt}),ok:(n,f)=>n.devs[f.dev]&&SW.ifc(n.devs[f.dev],f.p).av===f.orig,
  t:f=>`${f.nm} : port ${f.p} dans le VLAN ${f.alt} au lieu du VLAN ${f.orig}.`,h1:f=>`Un poste est branché dans le mauvais VLAN. Regarde <code>show vlan brief<\/code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}<\/code> · <code>switchport access vlan ${f.orig}<\/code>.`},
 trunk:{find:j=>j.devs.filter(isSw).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>c.mode==='trunk'&&lk(j,d.id,p)).map(([p])=>({dev:d.id,p}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].mode='access';r.ifs[f.p].av=1}),ok:(n,f)=>n.devs[f.dev]&&SW.ifc(n.devs[f.dev],f.p).mode==='trunk',
  t:f=>`${f.nm} : le port ${f.p} n’est plus en trunk (repassé en access VLAN 1).`,h1:f=>`Les VLAN ne passent plus entre deux équipements. Regarde <code>show interfaces trunk<\/code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}<\/code> · <code>switchport mode trunk<\/code>.`},
 clock:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>p.startsWith('Se')&&c.clock>0).map(([p,c])=>({dev:d.id,p,orig:c.clock}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].clock=0}),ok:(n,f)=>n.devs[f.dev]&&RTR.ifc(n.devs[f.dev],f.p).clock>0,
  t:f=>`${f.nm} : plus d’horloge (clock rate) sur ${f.p}, côté DCE.`,h1:f=>`La liaison série est « up / down ». Regarde <code>show controllers ${f.p.replace('Se','serial ')}<\/code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}<\/code> · <code>clock rate ${f.orig}<\/code>.`},
 route:{find:j=>j.devs.filter(isR).flatMap(d=>(d.cfg.run.routes||[]).map((r,i)=>({dev:d.id,i,n:r.n,pfx:r.p,nh:r.nh,ifn:r.ifn}))),
  app:(j,f)=>run(j,f.dev,r=>{r.routes=r.routes.filter(x=>!(x.n===f.n&&x.p===f.pfx))}),ok:(n,f)=>{const d=n.devs[f.dev];return!!d&&S.RT.table(n,d).some(r=>r.n===f.n&&r.p===f.pfx)},
  t:f=>`${f.nm} : route ${f.pfx?'statique':'par défaut'} vers ${ip.s(f.n)}/${f.pfx} supprimée.`,h1:f=>`Un routeur ne sait plus où envoyer certains paquets. Compare <code>show ip route<\/code> de ${f.nm} avec le plan.`,h2:f=>`${f.nm} : <code>ip route ${ip.s(f.n)} ${ip.s(ip.pMask(f.pfx))} ${f.nh!=null?ip.s(f.nh):f.ifn}<\/code>.`},
 rip:{find:j=>j.devs.filter(d=>isR(d)&&d.cfg.run.rip).flatMap(d=>d.cfg.run.rip.nets.map(x=>({dev:d.id,x}))),
  app:(j,f)=>run(j,f.dev,r=>{r.rip.nets=r.rip.nets.filter(x=>x!==f.x)}),ok:(n,f)=>{const d=n.devs[f.dev];return!!d&&!!d.cfg.run.rip&&d.cfg.run.rip.nets.includes(f.x)},
  t:f=>`${f.nm} : ligne « network ${ip.s(f.x)} » retirée de RIP.`,h1:f=>`Un réseau n’est plus annoncé par RIP. Regarde <code>show ip protocols<\/code> (Routing for Networks) sur ${f.nm}.`,h2:f=>`${f.nm} : <code>router rip<\/code> · <code>network ${ip.s(f.x)}<\/code>.`},
 ospf:{find:j=>j.devs.filter(d=>isR(d)&&d.cfg.run.ospf).flatMap(d=>d.cfg.run.ospf.nets.map(x=>({dev:d.id,x,pid:d.cfg.run.ospf.pid}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ospf.nets=r.ospf.nets.filter(x=>!(x.n===f.x.n&&x.w===f.x.w))}),ok:(n,f)=>{const d=n.devs[f.dev],o=d&&d.cfg.run.ospf;return!!o&&o.nets.some(x=>x.area===f.x.area&&((f.x.n&~x.w)>>>0)===((x.n&~x.w)>>>0))},
  t:f=>`${f.nm} : ligne « network ${wild(f.x)} area ${f.x.area} » retirée d’OSPF.`,h1:f=>`Un réseau n’est plus annoncé par OSPF (ou un voisin a disparu). Regarde <code>show ip protocols<\/code> et <code>show ip ospf neighbor<\/code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>router ospf ${f.pid}<\/code> · <code>network ${wild(f.x)} area ${f.x.area}<\/code>.`},
 dhcp:{find:j=>j.devs.filter(d=>d.cfg.run&&d.cfg.run.dhcp).flatMap(d=>Object.entries(d.cfg.run.dhcp.pools||{}).filter(([,p])=>p.gw).map(([k,p])=>({dev:d.id,k,orig:p.gw,alt:lastTo(p.gw,+p.gw.split('.')[3]===253?252:253)}))),
  app:(j,f)=>run(j,f.dev,r=>{r.dhcp.pools[f.k].gw=f.alt}),ok:(n,f)=>{const d=n.devs[f.dev],p=d&&d.cfg.run.dhcp&&d.cfg.run.dhcp.pools[f.k];return!!p&&p.gw===f.orig},
  t:f=>`${f.nm} : le pool DHCP ${f.k} donne la passerelle ${f.alt} au lieu de ${f.orig}.`,h1:f=>`Les postes en DHCP reçoivent une adresse mais ne sortent pas. Regarde la passerelle dans <code>ipconfig /all<\/code>, puis <code>show running-config<\/code> (ip dhcp pool) sur ${f.nm}.`,h2:f=>`${f.nm} : <code>ip dhcp pool ${f.k}<\/code> · <code>default-router ${f.orig}<\/code>, puis <code>ipconfig /renew<\/code> sur les postes.`},
 dsrv:{find:j=>j.devs.filter(d=>d.type==='server'&&d.cfg.svc&&d.cfg.svc.dhcp&&d.cfg.svc.dhcp.on).flatMap(d=>(d.cfg.svc.dhcp.pools||[]).map((p,i)=>({p,i})).filter(x=>x.p.gw).map(({p,i})=>({dev:d.id,i,k:p.name,orig:p.gw,alt:lastTo(p.gw,+p.gw.split('.')[3]===253?252:253)}))),
  app:(j,f)=>{dv(j,f.dev).cfg.svc.dhcp.pools[f.i].gw=f.alt},ok:(n,f)=>{const d=n.devs[f.dev],P=d&&d.cfg.svc&&d.cfg.svc.dhcp.pools||[];return P.some(p=>p.name===f.k&&p.gw===f.orig)},
  t:f=>`${f.nm} : le pool DHCP ${f.k} (onglet Services) donne la passerelle ${f.alt} au lieu de ${f.orig}.`,h1:f=>`Les postes en DHCP reçoivent une adresse mais ne sortent pas de leur réseau. Regarde la passerelle reçue (<code>ipconfig /all<\/code>), puis le pool dans la fenêtre Services de ${f.nm}.`,h2:f=>`${f.nm} → Services → DHCP : supprime le pool ${f.k} (🗑) et recrée-le avec la passerelle ${f.orig} ; puis « Renouveler » sur les postes.`},
 relay:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([,c])=>(c.helper||[]).length).map(([p,c])=>({dev:d.id,p,h:c.helper[0]}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].helper=(r.ifs[f.p].helper||[]).filter(x=>x!==f.h)}),ok:(n,f)=>{const d=n.devs[f.dev];return!!d&&(RTR.ifc(d,f.p).helper||[]).includes(f.h)},
  t:f=>`${f.nm} : le relais DHCP (ip helper-address ${f.h}) a été retiré de ${f.p}.`,h1:f=>`Les postes d’un réseau restent en 169.254.x.x (aucune réponse DHCP), alors que le serveur DHCP est allumé. Regarde l’interface de ${f.nm} côté postes (<code>show running-config<\/code>).`,h2:f=>`${f.nm} : <code>interface ${f.p}<\/code> · <code>ip helper-address ${f.h}<\/code>, puis « Renouveler » sur les postes.`},
 enc:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>p.includes('.')&&c.enc&&c.enc.v).map(([p,c])=>({dev:d.id,p,orig:c.enc.v,alt:c.enc.v+1}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].enc=Object.assign({},r.ifs[f.p].enc,{v:f.alt})}),ok:(n,f)=>{const d=n.devs[f.dev],c=d&&RTR.ifc(d,f.p);return!!c&&!!c.enc&&c.enc.v===f.orig},
  t:f=>`${f.nm} : la sous-interface ${f.p} est étiquetée VLAN ${f.alt} au lieu de ${f.orig}.`,h1:f=>`Un VLAN n’arrive plus à sa passerelle. Regarde <code>show running-config<\/code> (encapsulation des sous-interfaces) sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}<\/code> · <code>encapsulation dot1Q ${f.orig}<\/code>.`},
 natin:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([,c])=>c.nat==='in').map(([p])=>({dev:d.id,p}))),
  app:(j,f)=>run(j,f.dev,r=>{delete r.ifs[f.p].nat}),ok:(n,f)=>{const d=n.devs[f.dev];return!!d&&RTR.ifc(d,f.p).nat==='in'},
  t:f=>`${f.nm} : « ip nat inside » retiré de ${f.p}.`,h1:f=>`Un réseau interne ne sort plus sur Internet, les autres oui. Regarde <code>show ip nat statistics<\/code> (Inside interfaces) sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}<\/code> · <code>ip nat inside<\/code>.`},
 cable:{find:j=>j.links.filter(l=>l.k==='straight'||l.k==='cross').map(l=>({lid:l.id,orig:l.k,alt:l.k==='straight'?'cross':'straight',a:l.a,b:l.b})),
  app:(j,f)=>{j.links.find(l=>l.id===f.lid).k=f.alt},ok:(n,f)=>{const l=n.links.find(l=>l.id===f.lid);return!l||n.cableOk(l)},
  t:f=>`Câble ${f.an} ${f.a[1]} – ${f.bn} ${f.b[1]} : câble ${f.alt==='cross'?'croisé':'droit'} au lieu d’un câble ${f.orig==='cross'?'croisé':'droit'}.`,h1:f=>`Un lien est éteint des deux côtés alors que les interfaces sont allumées. Regarde les pastilles des câbles sur la carte.`,h2:f=>`Clique sur le câble ${f.an} – ${f.bn} et choisis « Mettre un câble ${f.orig==='cross'?'croisé':'droit'} » (règle du cours : droit entre un switch et autre chose, croisé entre deux appareils du même genre).`}
};
const dv=(j,id)=>j.devs.find(d=>d.id===id);
const lk=(j,id,p)=>{const l=j.links.find(l=>(l.a[0]===id&&l.a[1]===p)||(l.b[0]===id&&l.b[1]===p));return l?(l.a[0]===id?l.b[0]:l.a[0]):null};
const run=(j,id,fn)=>{const d=dv(j,id);fn(d.cfg.run);if(d.cfg.start)fn(d.cfg.start)};
const name=(j,id)=>{const d=dv(j,id);return d?d.name:id};

function baseOf(j){const r=S.pingAll(Net.from(j));return r.R.filter(x=>x.ok).map(x=>[x.a,x.b])}
const broken=(j,base)=>{const r=S.pingAll(Net.from(j)),ok=new Set(r.R.filter(x=>x.ok).map(x=>x.a+'>'+x.b));return base.filter(([a,b])=>!ok.has(a+'>'+b))};

/* casse le réseau j (JSON) : k pannes, graine seed ; renvoie null si le réseau de départ ne marche pas */
function make(j0,k,seed,base){const R=rnd(seed);base=base||baseOf(j0);if(!base.length)return null;
 let cand=[];for(const ty in K){try{for(const f of K[ty].find(j0))cand.push(Object.assign({ty},f))}catch(e){}}
 for(let i=cand.length-1;i>0;i--){const x=Math.floor(R()*(i+1));[cand[i],cand[x]]=[cand[x],cand[i]]}
 const F=[],usedT=new Set(),usedD=new Set();let j=C(j0),cur=0,tries=0;
 for(const f of cand){if(F.length>=k||tries++>24)break;if(usedT.has(f.ty)||(f.dev&&usedD.has(f.dev)&&cand.length>k*3))continue;
  const tj=C(j);K[f.ty].app(tj,f);const nb=broken(tj,base).length;if(nb<=cur)continue;
  /* une panne qui casse presque tout ne laisse pas de place aux suivantes : on la garde pour la dernière */
  if(F.length<k-1&&nb>base.length-(k-F.length-1))continue;
  j=tj;cur=nb;F.push(f);usedT.add(f.ty);if(f.dev)usedD.add(f.dev)}
 if(!F.length)return null;
 for(const f of F){f.nm=f.dev?name(j,f.dev):'';if(f.a){f.an=name(j,f.a[0]);f.bn=name(j,f.b[0])}}
 return{j,F,base}}
const fixed=(n,f)=>{try{return!!K[f.ty].ok(n,f)}catch(e){return false}};
const txt=(f,w)=>K[f.ty][w](f);
S.CASSE={make,fixed,txt,baseOf,check:(n,base)=>{const r=S.pingAll(n);const ok=new Set(r.R.filter(x=>x.ok).map(x=>x.a+'>'+x.b));const H=Object.fromEntries(r.hosts.map(h=>[h.id,h]));
 return base.filter(([a,b])=>!ok.has(a+'>'+b)).map(([a,b])=>{const x=r.R.find(y=>y.a===a&&y.b===b);return{a:H[a]?H[a].name:a,b:H[b]?H[b].name+' ('+H[b].a+')':b,why:x?x.why:'adresse absente'}})},K};
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 12 : « Pourquoi mon ping échoue ? ». Suit le paquet saut par saut, à l'aller puis au retour,
   sur une COPIE du réseau (60 s simulées pour DHCP et le routage), en lisant les mêmes règles que le moteur :
   décision de routage (poste : même réseau ou passerelle ; routeur : table de routage), livraison de la trame dans le réseau local
   (câbles, ports, VLAN, trunks, sous-interfaces), ACL, NAT. Chaque étape est expliquée en français, avec la commande pour vérifier. */
(function(G){
const S=G.SIMU;if(!S||!S.L3)return;
const {ip,Net,ROLES,L3,RT,VL,STP}=S;const SW=ROLES.switch,RTR=ROLES.router,HOST=ROLES.host;
const isSw=d=>d.role===SW,isR=d=>d.type==='router',isH=d=>d.role===HOST;
const pfx=(a,p)=>ip.s(a)+'/'+p;

/* qui possède l'adresse a (interface, ou adresse virtuelle HSRP) */
function owner(n,a){for(const d of Object.values(n.devs)){const i=L3.mine(n,d,a);if(i)return{d,i}}return null}

/* parcours de la couche 2 à partir de l'interface i de d : renvoie les interfaces IP atteintes et les obstacles rencontrés */
function l2(n,d,i){const E=[],O=[],seen=new Set(),Q=[];const ob=(t,fix)=>{if(!O.some(o=>o.t===t))O.push({t,fix})};
 const leave=(X,p,tag)=>Q.push({X,p,tag});
 if(isSw(d)){const v=+String(i.n).replace(/\D/g,'');enterSw(d,null,v)}
 else{const ph=i.n.split('.')[0];leave(d,ph,i.vlan!=null&&!i.nat?i.vlan:null)}
 function enterSw(Y,q,v){const k=Y.id+':'+v;if(seen.has(k))return;seen.add(k);
  const sv=Y.cfg.run.svi&&Y.cfg.run.svi[String(v)];if(sv&&SW.sviUp(n,Y,v)){const I=SW.sviIf(n,Y,v);if(I)E.push({d:Y,n:I.n})}
  for(const P of Object.keys(Y.ports)){if(P===q||!n.linkOf(Y.id,P))continue;const c=SW.ifc(Y,P),tr=SW.eff(n,Y,P)==='trunk';
   if(!n.portUp(Y.id,P)){if(tr||c.av===v)ob(...down(Y,P));continue}
   if(tr&&!VL.has(c.al,v)){ob(`Le trunk ${Y.name} ${P} ne laisse pas passer le VLAN ${v} (liste « allowed »).`,`${Y.name} : <code>interface ${P}<\/code> · <code>switchport trunk allowed vlan add ${v}<\/code>`);continue}
   if(!SW.inVlan(n,Y,P,v))continue;
   if(STP&&STP.st(Y,P,v)!=='FWD')continue;
   leave(Y,P,tr&&v!==c.nv?v:null)}}
 function down(X,p){const l=n.linkOf(X.id,p);if(!n.cableOk(l)){const o=l.a.d===X.id?l.b:l.a;return[`Le câble ${X.name} ${p} – ${n.devs[o.d].name} ${o.p} n’est pas le bon type (droit / croisé) : le lien reste éteint.`,'Clique sur le câble et choisis le type proposé.']}
  const o=l.a.d===X.id?l.b:l.a,Y=n.devs[o.d],bad=!n.adminUp(X.id,p)?[X,p]:[Y,o.p];
  return[`Le port ${bad[0].name} ${bad[1]} est éteint (shutdown) ou bloqué (err-disabled) : le lien ${X.name} – ${Y.name} est coupé.`,`${bad[0].name} : <code>interface ${bad[1]}<\/code> · <code>no shutdown<\/code>`]}
 let guard=0;while(Q.length&&guard++<400){const {X,p,tag}=Q.shift();const l=n.linkOf(X.id,p);if(!l)continue;
  if(!n.portUp(X.id,p)){ob(...down(X,p));continue}
  const o=l.a.d===X.id?l.b:l.a,Y=n.devs[o.d],q=o.p;
  if(isSw(Y)){const c=SW.ifc(Y,q),tr=SW.eff(n,Y,q)==='trunk';let v;
   if(tr){v=tag!=null?tag:c.nv;if(!VL.has(c.al,v)){ob(`Le trunk ${Y.name} ${q} refuse le VLAN ${v}.`,`${Y.name} : <code>interface ${q}<\/code> · <code>switchport trunk allowed vlan add ${v}<\/code>`);continue}}
   else{if(tag!=null&&tag!==c.av){ob(`${Y.name} ${q} est en mode access (VLAN ${c.av}) mais reçoit des trames étiquetées VLAN ${tag} de ${X.name} : ce port devrait être un trunk.`,`${Y.name} : <code>interface ${q}<\/code> · <code>switchport mode trunk<\/code>`);continue}v=c.av}
   if(!SW.vlanOk(Y,v)){ob(`Le VLAN ${v} n’existe pas sur ${Y.name} : ses ports dans ce VLAN restent inactifs.`,`${Y.name} : <code>vlan ${v}<\/code>`);continue}
   enterSw(Y,q,v);continue}
  if(isR(Y)){const I=L3.ifs(n,Y).filter(x=>x.n.split('.')[0]===q);
   const hit=tag==null?I.find(x=>x.vlan==null||x.nat):I.find(x=>x.vlan===tag&&!x.nat);
   if(!hit){ob(tag!=null?`${Y.name} reçoit sur ${q} des trames du VLAN ${tag}, mais aucune sous-interface n’a « encapsulation dot1Q ${tag} » avec une adresse.`:`${Y.name} reçoit sur ${q} des trames sans étiquette, mais ${q} n’a pas d’adresse IP (seulement des sous-interfaces ?) : le port du switch en face devrait être un trunk.`,tag!=null?`${Y.name} : <code>interface ${q}.${tag}<\/code> · <code>encapsulation dot1Q ${tag}<\/code> · <code>ip address …<\/code>`:'');continue}
   E.push({d:Y,n:hit.n});continue}
  if(isH(Y)){if(tag!=null){ob(`${Y.name} reçoit des trames étiquetées (VLAN ${tag}) : un PC ne les comprend pas. Le port du switch vers ${Y.name} devrait être en access.`,'');continue}E.push({d:Y,n:'Fa0'})}}
 return{E,O}}

/* au passage : interfaces configurées mais coupées sur un routeur (cause fréquente d'une route disparue) */
function ifDown(n,d,add){if(!isR(d))return;for(const nm of RTR.names(d)){const c=RTR.ifc(d,nm);if(!c.ip||nm.startsWith('Lo'))continue;if(RTR.up(n,d,nm))continue;const ph=nm.split('.')[0];
 if(c.shut)add('ko',d.name,`Au passage : ${nm} (${c.ip}) est éteinte (shutdown) ; les routes qui passaient par là ont disparu.`,`${d.name} : <code>interface ${nm}<\/code> · <code>no shutdown<\/code>`);
 else if(ph.startsWith('Se')&&n.portUp(d.id,ph))add('ko',d.name,`Au passage : la liaison série ${ph} est « up / down » (pas d’horloge côté DCE) : les voisins et les routes de ce côté ont disparu.`,`Côté DCE (<code>show controllers ${ph.replace('Se','serial ')}<\/code>) : <code>clock rate 64000<\/code>`);
 else add('ko',d.name,`Au passage : ${nm} est « down » (câble débranché, mauvais type, ou port éteint en face).`,'Vérifie le câble et le port en face (<code>show ip interface brief<\/code>).')}}
function ifTxt(d,i){return isH(d)?'sa carte réseau':i}
function aclCheck(n,d,ifn,dir,P,add){const c=RTR.ifc(d,ifn),key=dir==='in'?c.acin:c.acout;if(!key||!S.ACL)return true;
 const A=d.cfg.run.acls&&d.cfg.run.acls[key];if(!A||!A.r||!A.r.length){add('i',d.name,`L’ACL ${key} est appliquée en ${dir==='in'?'entrée':'sortie'} sur ${ifn} mais n’existe pas (ou est vide) : tout passe.`);return true}
 const ok=S.ACL.ok(d,key,S.ACL.pk({type:'ip',ip:{src:P.src,dst:P.dst,proto:'icmp',ttl:128,icmp:{type:8,code:0,id:1,seq:1}}}),false);
 if(!ok){add('ko',d.name,`L’ACL ${key} (en ${dir==='in'?'entrée':'sortie'} sur ${ifn}) refuse ce paquet (${ip.s(P.src)} → ${ip.s(P.dst)}, ICMP) : ${d.name} le jette et renvoie « Destination host unreachable ».`,`Regarde <code>show access-lists ${key}<\/code> sur ${d.name} : ajoute une ligne permit pour ce trafic avant le refus (ou retire l’ACL si elle n’est pas voulue). Rappel : chaque ACL se termine par un refus implicite.`);return false}
 add('ok',d.name,`L’ACL ${key} (en ${dir==='in'?'entrée':'sortie'} sur ${ifn}) laisse passer le paquet.`);return true}

/* NAT : adresse globale utilisée pour src en sortie (approximation lisible : statique, sinon PAT sur l'interface, sinon 1re adresse du pool) */
function natOut(n,d,src,out){const N=d.cfg.run.nat;if(!N)return null;const st=(N.st||[]).find(x=>ip.n(x.l)===src);if(st)return{g:ip.n(st.g),how:'NAT statique'};
 for(const r of N.dyn||[]){if(!S.ACL.ok(d,r.acl,{src,dst:0,pr:'icmp'},false))continue;
  if(r.ifn){const I=L3.ifs(n,d).find(x=>x.n===r.ifn||x.n.toLowerCase()===String(r.ifn).toLowerCase());return I?{g:I.a,how:'PAT (overload) sur '+I.n}:null}
  const P=N.pools&&N.pools[r.pool];if(P)return{g:ip.n(P.a),how:(r.ov?'PAT avec le pool ':'NAT dynamique, pool ')+r.pool}}
 return null}

function walk(n,from,srcA,dst,dir,NATS,add){let cur=from,inI=null,P={src:srcA,dst};
 for(let hop=0;hop<20;hop++){
  if(L3.mine(n,cur,P.dst)){add('ok',cur.name,`${cur.name} reçoit le paquet : ${ip.s(P.dst)} est ${hop?'bien':'sa propre'} adresse.`);return{ok:true,d:cur,P}}
  let r;
  if(cur.role.routing&&cur.role.routing(cur)){
   if(inI&&isR(cur)&&!aclCheck(n,cur,inI.n,'in',P,add))return{ok:false};
   if(dir==='retour'){const x=NATS.find(z=>z.r===cur.id&&z.g===P.dst);if(x){add('i',cur.name,`${cur.name} retraduit l’adresse de destination ${ip.s(x.g)} en ${ip.s(x.l)} (table NAT) : la réponse peut entrer dans le réseau interne.`);P=Object.assign({},P,{dst:x.l})}}
   if(L3.mine(n,cur,P.dst)){add('ok',cur.name,`${cur.name} reçoit le paquet.`);return{ok:true,d:cur,P}}
   r=RT.lookup(n,cur,P.dst);
   if(r.err){add('ko',cur.name,`${cur.name} n’a aucune route vers ${ip.s(P.dst)} : il jette le paquet et renvoie « Destination net unreachable » (U sur un routeur).`,`Regarde <code>show ip route<\/code> sur ${cur.name}. Il manque une route vers ce réseau : route statique (<code>ip route réseau masque prochain-saut<\/code>), route par défaut, ou un « network » oublié dans RIP / OSPF (vérifie <code>show ip protocols<\/code> et les voisins).`);ifDown(n,cur,add);return{ok:false}}
   add('ok',cur.name,`${cur.name} trouve la route ${r.r.c} ${pfx(r.r.n,r.r.p)} dans sa table : sortie par ${r.i.n}${r.nh!==P.dst?', prochain saut '+ip.s(r.nh):' (réseau directement branché)'}.`);
   {const pv=x=>(x>>>24)===10||(x>>>20)===0xAC1||(x>>>16)===0xC0A8;if(r.r.p===0&&isR(cur)&&RTR.ifc(cur,r.i.n).nat==='out'&&pv(P.dst)){add('ko',cur.name,`${cur.name} n’a pas de route précise vers ${ip.s(P.dst)} (adresse privée, donc interne) : il utilise sa route par défaut et envoie le paquet vers Internet, où il sera perdu.`,`Regarde <code>show ip route<\/code> sur ${cur.name} : la route vers ce réseau interne manque (route statique, ou « network » oublié dans RIP / OSPF, voisin absent).`);ifDown(n,cur,add);return{ok:false}}}
   if(isR(cur)&&!aclCheck(n,cur,r.i.n,'out',P,add))return{ok:false};
   if(dir==='aller'&&isR(cur)&&inI){const ci=RTR.ifc(cur,inI.n).nat,co=RTR.ifc(cur,r.i.n).nat;
    if(ci==='in'&&co==='out'){const g=natOut(n,cur,P.src,r.i.n);if(g){add('i',cur.name,`${cur.name} traduit l’adresse source ${ip.s(P.src)} en ${ip.s(g.g)} (${g.how}) : sur Internet, c’est cette adresse qu’on voit.`);NATS.push({r:cur.id,l:P.src,g:g.g});P=Object.assign({},P,{src:g.g})}
     else add('i',cur.name,`${cur.name} : ${inI.n} est « inside » et ${r.i.n} « outside », mais aucune règle NAT ne correspond à ${ip.s(P.src)} : l’adresse privée sort telle quelle et la réponse ne pourra pas revenir.`)}}}
  else{r=L3.route(n,cur,P.dst);
   if(r.err){const why={noip:`${cur.name} n’a pas d’adresse IP.`,nogw:`${ip.s(P.dst)} n’est pas dans le réseau de ${cur.name} et ${cur.name} n’a pas de passerelle par défaut.`,gwfar:`La passerelle de ${cur.name} n’est pas dans son réseau (adresse ou masque faux).`}[r.err]||r.err;
    add('ko',cur.name,why,isH(cur)?`Configuration IP de ${cur.name} : vérifie l’adresse, le masque et la passerelle (<code>ipconfig<\/code>).`:`${cur.name} : <code>ip default-gateway …<\/code>`);return{ok:false}}
   const A=isH(cur)?HOST.addr(cur):null;
   add('ok',cur.name,r.nh===P.dst?`${ip.s(P.dst)} est dans le même réseau que ${cur.name}${A?' ('+pfx(ip.net(A.a,A.p),A.p)+')':''} : envoi direct (ARP pour trouver son adresse MAC).`:`${ip.s(P.dst)} est dans un autre réseau : ${cur.name} envoie le paquet à sa passerelle ${ip.s(r.nh)}.`)}
  if(!r.i.up){const ph=r.i.n.split('.')[0],c=isR(cur)?RTR.ifc(cur,r.i.n):null;
   const t=c&&c.shut?`${r.i.n} est éteinte (shutdown).`:ph.startsWith('Se')&&n.portUp(cur.id,ph)?`La liaison série ${ph} est « up / down » : pas d’horloge (clock rate) côté DCE.`:`${ifTxt(cur,r.i.n)==='sa carte réseau'?'Le câble':'Le lien de '+r.i.n} est débranché, du mauvais type ou éteint en face.`;
   add('ko',cur.name,`${cur.name} ne peut pas envoyer : ${t}`,c&&c.shut?`${cur.name} : <code>interface ${r.i.n}<\/code> · <code>no shutdown<\/code>`:ph.startsWith('Se')?`Côté DCE : <code>interface ${ph}<\/code> · <code>clock rate 64000<\/code> (vérifie avec <code>show controllers<\/code>).`:'Vérifie le câble et l’état des deux ports (voyants, <code>show ip interface brief<\/code>).');return{ok:false}}
  const o=owner(n,r.nh);
  if(!o){add('ko',cur.name,`Personne n’a l’adresse ${ip.s(r.nh)} : la demande ARP de ${cur.name} reste sans réponse (le ping affiche « Request timed out »).`,r.nh===P.dst?`Vérifie l’adresse de destination (faute de frappe ?) et que l’appareil est allumé et configuré.`:isH(cur)&&cur.cfg.dhcp?`${cur.name} a reçu cette passerelle du serveur DHCP : vérifie « default-router » dans le pool (<code>show running-config<\/code>, section ip dhcp pool), corrige-le, puis <code>ipconfig /renew<\/code> sur le poste.`:`Vérifie la passerelle de ${cur.name} : elle doit être l’adresse exacte de l’interface du routeur dans ce réseau (et cette interface doit être allumée).`);ifDown(n,cur,add);return{ok:false}}
  if(r.i.p2p){const l=n.linkOf(cur.id,r.i.n.split('.')[0]);const pe=l&&(l.a.d===cur.id?l.b:l.a);if(!pe||pe.d!==o.d.id){add('ko',cur.name,`${ip.s(r.nh)} n’est pas au bout de la liaison série ${r.i.n}.`,'Vérifie les adresses des deux côtés de la liaison.');return{ok:false}}
   add('ok',cur.name,`Liaison série : le paquet arrive à ${o.d.name} (${o.i.n}).`)}
  else{const L=l2(n,cur,r.i),hit=L.E.find(e=>e.d.id===o.d.id&&(e.n===o.i.n||o.i.n==null));
   if(!hit){add('ko',cur.name,`La trame de ${cur.name} n’arrive pas jusqu’à ${o.d.name} (${o.i.n}, ${ip.s(r.nh)}) dans le réseau local.`+(L.O.length?'':' Aucun obstacle évident : vérifie le câblage et le VLAN de chaque port.'),'');
    for(const x of L.O)add('ko','',x.t,x.fix);
    if(!L.O.length&&L.E.length)add('i','',`Ce que ${cur.name} peut joindre dans son réseau local : ${L.E.map(e=>e.d.name+(isH(e.d)?'':' '+e.n)).join(', ')}.`);
    return{ok:false}}
   add('ok',o.d.name,`La trame traverse le réseau local et arrive à ${o.d.name}${isH(o.d)?'':' sur '+o.i.n}.`)}
  cur=o.d;inI=o.i}
 add('ko','',`Le paquet tourne en rond (plus de 20 sauts) : boucle de routage, le TTL finit par s’épuiser.`,'Compare les tables de routage (<code>show ip route<\/code>) : deux routeurs se renvoient le paquet.');return{ok:false}}

function why(net0,fromId,dstStr){const n=Net.from(net0.toJSON());
 for(const d of Object.values(n.devs))if(d.cfg.dhcp&&!d.cfg.ptdhcp&&n.portUp(d.id,'Fa0')&&!d.dh)S.DHCPC.start(n,d);n.run(60000);
 const steps=[],add=(lvl,who,t,fix)=>steps.push({lvl,who,t,fix:fix||''});const src=n.devs[fromId];
 let dst=ip.n(dstStr);if(dst==null){const D=Object.values(n.devs).find(d=>d.name.toLowerCase()===String(dstStr).trim().toLowerCase());const A=D&&(isH(D)?HOST.addr(D):L3.ifs(n,D)[0]);if(A)dst=A.a}
 if(!src||dst==null)return{err:'Destination inconnue : tape une adresse IP (ex. 192.168.1.1) ou le nom d’un appareil.'};
 const real=S.reach?S.reach(net0,fromId,ip.s(dst)):null;
 if(isH(src)){const A=HOST.addr(src);
  if(src.cfg.dhcp&&(!src.dh||src.dh.apipa)){add('ko',src.name,`${src.name} est en DHCP mais n’a reçu aucune adresse${src.dh&&src.dh.apipa?' : il s’est donné une adresse APIPA 169.254.x.x':''}. Sans adresse valide, il ne peut rien joindre hors de son câble.`,'Vérifie le serveur DHCP (pool, network, interface allumée), le VLAN du port et, si le serveur est sur un autre réseau, l’agent de relais (<code>ip helper-address<\/code>). Puis <code>ipconfig /renew<\/code>.');return{steps,real,ok:false,dst:ip.s(dst)}}
  if(!A){add('ko',src.name,`${src.name} n’a pas d’adresse IP.`,'Donne-lui une adresse, un masque et une passerelle (Configuration IP).');return{steps,real,ok:false,dst:ip.s(dst)}}
  add('i',src.name,`${src.name} a l’adresse ${pfx(A.a,A.p)}${src.cfg.dhcp?' (reçue par DHCP)':''}, passerelle ${src.role.gw&&src.role.gw(src)!=null?ip.s(src.role.gw(src)):'aucune'}.`)}
 const sA=isH(src)?HOST.addr(src).a:(L3.ifs(n,src).find(i=>i.up)||{}).a;
 add('h','',`Aller : ${src.name} → ${ip.s(dst)}`);
 const NATS=[],a=walk(n,src,sA,dst,'aller',NATS,add);
 if(!a.ok)return{steps,real,ok:false,dst:ip.s(dst)};
 add('h','',`Retour : ${a.d.name} répond à ${ip.s(a.P.src)}`);
 const b=walk(n,a.d,a.P.dst,a.P.src,'retour',NATS,add);
 if(b.ok)add('ok','',`L’aller et le retour fonctionnent : le ping doit réussir.${real===false?' (Il a pourtant échoué dans la simulation : la cause est peut-être passagère — ARP, convergence du routage — ou hors de ce que je sais analyser ; relance le ping.)':''}`);
 return{steps,real,ok:b.ok,dst:ip.s(dst)}}
S.WHY=why;
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 14 : EIGRP (hors cours, vu dans le TP 2.4.3.4 ; vérifié sur la documentation Cisco). Code original.
   Voisins : Hello multicast 224.0.0.10 toutes les 5 s (liaison série : directement), délai de garde 15 s, même numéro d'AS,
   même sous-réseau, interface couverte par une ligne network et non passive. Messages %DUAL-5-NBRCHANGE.
   Routes : métrique classique 256 × (10^7 / bande passante minimale en kbit/s + somme des délais en dizaines de µs),
   successeur = plus petite distance (FD), successeurs possibles = distance annoncée (RD) < FD ; D (90) et D EX (170, redistribute static) ;
   no auto-summary par défaut (IOS 15) ; auto-summary = résumé par classe vers un autre réseau principal.
   Le calcul des routes est fait d'un coup sur les voisinages établis (équivalent au résultat de DUAL une fois convergé). */
(function(G){
const S=G.SIMU;if(!S||!S.IOS||!S.IOS._)return;
const {ip,ROLES,L3,RT}=S;const RTR=ROLES.router;const IOS=S.IOS,{K,A,graft,srt,run,enter,changed,TREESET,RIFSEL,EXITEND,rset,WAY,routingOn}=IOS._;
const MC='0100.5e00.000a';
const cfgOf=d=>d.cfg.run.eigrp;
const major=a=>RT.major(a);
const wOf=s=>s.w!=null?s.w:(~ip.pMask(major(s.n).p))>>>0;
const covers=(d,a)=>{const c=cfgOf(d);if(!c||a==null)return false;return c.nets.some(s=>{const w=wOf(s);return((a&~w)>>>0)===((s.n&~w)>>>0)})};
const BW=n=>n.startsWith('Se')?1544:n.startsWith('Lo')?8000000:n.startsWith('Fa')?100000:1000000;
const DLY=n=>n.startsWith('Se')?2000:n.startsWith('Lo')?500:n.startsWith('Fa')?10:1;
const ifcfg=(d,n)=>RTR.ifc(d,n);
const bw=(d,i)=>ifcfg(d,i.n).bw||BW(i.n),dly=(d,i)=>ifcfg(d,i.n).dly||DLY(i.n);
const metric=(b,dl)=>256*(Math.floor(1e7/b)+dl);

const E={ver:0,
 on(d){return d.type==='router'&&routingOn(d)&&!!cfgOf(d)},
 st(d){return d.eigrp||(d.eigrp={nb:{},tm:null,sig:'',since:{},rid:null})},
 reset(net,d){if(d.eigrp&&d.eigrp.tm)net.sch.cancel(d.eigrp.tm);if(d.eigrp)for(const k in d.eigrp.nb)this.drop(net,d,k,'interface down');d.eigrp=null;this.ver++},
 ifs(net,d){return L3.ifs(net,d).filter(i=>i.up&&i.a!=null&&covers(d,i.a))},
 passive(d,i){return(cfgOf(d).pas||[]).includes(i.n)},
 rid(net,d){const c=cfgOf(d);if(c.rid)return ip.n(c.rid);const I=L3.ifs(net,d).filter(i=>i.up&&i.a!=null),lo=I.filter(i=>i.lo),L=lo.length?lo:I;return L.length?Math.max(...L.map(i=>i.a)):null},
 after(net,d){if(!this.on(d)){if(d.eigrp)this.reset(net,d);return}const s=this.st(d),I=this.ifs(net,d);
  for(const k in s.nb){const i=I.find(x=>x.n===s.nb[k].i);if(!i||this.passive(d,i))this.drop(net,d,k,'interface down')}
  const sig=JSON.stringify([cfgOf(d),I.map(i=>[i.n,i.a,i.p,bw(d,i),dly(d,i)]),d.cfg.run.routes]);if(sig!==s.sig){s.sig=sig;this.ver++;s.rid=this.rid(net,d);net.sch.at(20,()=>{if(net.devs[d.id]===d&&this.on(d))this.hello(net,d)})}
  if(!s.tm)s.tm=net.sch.at(5000,()=>this.tick(net,d))},
 tick(net,d){const s=d.eigrp;if(!s)return;s.tm=null;if(net.devs[d.id]!==d||!this.on(d))return;
  for(const k in s.nb)if(net.t-s.nb[k].t>15000)this.drop(net,d,k,'holding time expired');
  this.hello(net,d);s.tm=net.sch.at(5000,()=>this.tick(net,d))},
 hello(net,d){const c=cfgOf(d);for(const i of this.ifs(net,d)){if(this.passive(d,i)||i.lo)continue;i.send({src:i.mac,dst:i.p2p?'p2p':MC,type:'eigrp',eigrp:{as:c.as,src:i.a,p:i.p}})}},
 rx(net,d,i,f){if(!this.on(d))return;const H=f.eigrp,c=cfgOf(d);
  if(i.a==null||!covers(d,i.a)||this.passive(d,i))return;
  if(H.as!==c.as){net.log('eigrp',d.id,`${d.name} ignore le Hello EIGRP de ${ip.s(H.src)} sur ${i.n} : AS ${H.as} au lieu de ${c.as}`);return}
  if(!i.p2p&&!ip.same(H.src,i.a,i.p)){net.log('eigrp',d.id,`${d.name} ignore le Hello EIGRP de ${ip.s(H.src)} sur ${i.n} : pas dans le même sous-réseau`);return}
  const s=this.st(d),k=H.src+'@'+i.n;let nb=s.nb[k];
  if(!nb){nb=s.nb[k]={a:H.src,i:i.n,up:net.t,t:net.t,h:Object.keys(s.nb).length};this.ver++;
   net.con(d.id,`%DUAL-5-NBRCHANGE: EIGRP-IPv4 ${c.as}: Neighbor ${ip.s(H.src)} (${S.portLong(i.n)}) is up: new adjacency`);
   net.log('eigrp',d.id,`${d.name} : nouveau voisin EIGRP ${ip.s(H.src)} sur ${i.n}`);net.sch.at(20,()=>{if(net.devs[d.id]===d&&this.on(d))this.hello(net,d)})}
  nb.t=net.t},
 drop(net,d,k,why){const s=d.eigrp,nb=s&&s.nb[k];if(!nb)return;delete s.nb[k];this.ver++;const c=cfgOf(d);
  net.con(d.id,`%DUAL-5-NBRCHANGE: EIGRP-IPv4 ${c?c.as:''}: Neighbor ${ip.s(nb.a)} (${S.portLong(nb.i)}) is down: ${why}`);
  net.log('eigrp',d.id,`${d.name} perd son voisin EIGRP ${ip.s(nb.a)} (${why==='holding time expired'?'plus de Hello depuis 15 s':'interface coupée ou retirée d’EIGRP'})`)},
 /* tables de tous les routeurs EIGRP (mémorisées tant que rien ne change) */
 res(net){if(net._eg&&net._eg.v===this.ver&&net._eg.t===net.links.length)return net._eg.r;const r=this.compute(net);net._eg={v:this.ver,t:net.links.length,r};return r},
 compute(net){const Rs=Object.values(net.devs).filter(d=>this.on(d)&&d.eigrp),own={},edges={};
  const byAddr=a=>Rs.find(x=>L3.ifs(net,x).some(i=>i.a===a));
  for(const R of Rs){const O=own[R.id]=new Map();
   for(const i of this.ifs(net,R)){const n=ip.net(i.a,i.p);O.set(n+'/'+i.p,{n,p:i.p,bw:bw(R,i),dl:dly(R,i),conn:1,ifn:i.n})}
   if(cfgOf(R).rs){for(const r of t0.call(RT,net,R))if(r.c==='S'&&r.i){const k=r.n+'/'+r.p;if(!O.has(k))O.set(k,{n:r.n,p:r.p,bw:bw(R,r.i),dl:dly(R,r.i),ext:1,ifn:r.i.n,st:1})}}
   edges[R.id]=[];for(const nb of Object.values(R.eigrp.nb)){const N=byAddr(nb.a);if(!N)continue;const I=L3.ifs(net,R).find(x=>x.n===nb.i);if(!I)continue;
    const back=Object.values(N.eigrp.nb).find(x=>x.a===I.a);if(!back)continue;edges[R.id].push({N,i:I,nh:nb.a,ni:back.i})}}
  let T={};for(const R of Rs)T[R.id]=new Map(own[R.id]);let C={};
  for(let it=0;it<=Rs.length+1;it++){const NT={},NC={};
   for(const R of Rs){const B=new Map(own[R.id]),cand=new Map();
    for(const e of edges[R.id]){const N=e.N,auto=!!cfgOf(N).auto,niA=(L3.ifs(net,N).find(x=>x.n===e.ni)||{}).a;
     const adv=new Map();for(const x of T[N.id].values()){if(!x.conn&&!x.st&&x.ifn===e.ni)continue;/* split horizon */
      let n=x.n,p=x.p;if(auto&&niA!=null&&!x.ext){const mj=major(x.n);if(major(niA).n!==mj.n&&p>mj.p){n=mj.n;p=mj.p}}
      const k=n+'/'+p,o=adv.get(k),y={n,p,bw:x.bw,dl:x.dl,ext:x.ext};if(!o||metric(y.bw,y.dl)<metric(o.bw,o.dl))adv.set(k,y)}
     for(const[k,x]of adv){if(own[R.id].has(k)&&own[R.id].get(k).conn)continue;const b=Math.min(x.bw,bw(R,e.i)),dl=x.dl+dly(R,e.i),fd=metric(b,dl),rd=metric(x.bw,x.dl);
      const L=cand.get(k)||[];L.push({n:x.n,p:x.p,bw:b,dl,fd,rd,nh:e.nh,ifn:e.i.n,ext:x.ext});cand.set(k,L)}}
    for(const[k,L]of cand){L.sort((a,b)=>a.fd-b.fd);const o=B.get(k);if(o&&(o.conn||o.st))continue;B.set(k,L[0])}
    NT[R.id]=B;NC[R.id]=cand}
   T=NT;C=NC}
  const out={};for(const R of Rs)out[R.id]={best:T[R.id],cand:C[R.id]||new Map(),own:own[R.id]};return out},
 routes(net,d){const X=this.res(net)[d.id];if(!X)return[];const s=d.eigrp,R=[];const I=L3.ifs(net,d);const seen=new Set();
  for(const[k,x]of X.best){if(x.conn||x.st)continue;const i=I.find(y=>y.n===x.ifn);if(!i)continue;seen.add(k);if(s.since[k]==null)s.since[k]=net.t;
   R.push({c:'D',sub:x.ext?'EX':undefined,n:x.n,p:x.p,ad:x.ext?170:90,m:x.fd,nh:x.nh,i,t:s.since[k],eg:1})}
  for(const k in s.since)if(!seen.has(k))delete s.since[k];return R}
};
S.EIGRP=E;
/* branchements dans le moteur */
const t0=RT.table;RT.table=function(net,d){const T=t0.call(this,net,d);if(!E.on(d)||!d.eigrp)return T;
 const out=T.slice();for(const r of E.routes(net,d)){const j=out.findIndex(x=>x.n===r.n&&x.p===r.p);if(j<0)out.push(r);else if(out[j].ad>r.ad)out[j]=r}return out};
{const a0=RTR.after;RTR.after=function(net,d){const r=a0.call(this,net,d);E.after(net,d);return r};
 const r0=RTR.reload;RTR.reload=function(net,d){if(d.eigrp)E.reset(net,d);return r0.call(this,net,d)};
 const x0=L3.rx;L3.rx=function(net,d,i,f){if(f.type==='eigrp'){if(d.type==='router')E.rx(net,d,i,f);return}return x0.call(this,net,d,i,f)}}

/* ---------- IOS ---------- */
IOS.MODES.eigrp={p:'(config-router)#',nom:'Configuration EIGRP',fr:'Les réglages d’EIGRP : <code>network<\/code> (les réseaux à annoncer), <code>passive-interface<\/code>, <code>no auto-summary<\/code>, <code>eigrp router-id<\/code>.'};
if(WAY)WAY.eigrp='Depuis (config)# : <code>router eigrp 100<\/code> (le numéro d’AS)';
const eg=c=>cfgOf(c.d);
const netGo=(no)=>(c,a)=>{const C=eg(c);const n=ip.n(a[1]);if(n==null)return;let w=a[2]!=null?ip.n(a[2]):null;
 if(w!=null&&(ip.maskP(ip.s(w))!=null)&&!(w===0)&&ip.s(w).startsWith('255')){w=(~w)>>>0;c.err='Tu as tapé un masque de sous-réseau : IOS le convertit en masque générique ('+ip.s(w)+'). La bonne habitude est d’écrire le masque générique.'}
 const nn=w!=null?(n&~w)>>>0:major(n).n;const same=s=>s.n===nn&&((s.w==null&&w==null)||s.w===w);
 if(no){const L=C.nets.length;C.nets=C.nets.filter(s=>!same(s));if(C.nets.length===L)c.out('%EIGRP: Network '+ip.s(nn)+' not found');changed(c);return}
 if(!C.nets.some(same))C.nets.push(w!=null?{n:nn,w}:{n:nn,w:null});changed(c)};
const PIF=go=>RIFSEL(go,true);
const pas=on=>(c,a)=>{const n=a[a.length-1],C=eg(c);C.pas=(C.pas||[]).filter(x=>x!==n);if(on)C.pas.push(n);changed(c)};
const EGCMD=[EXITEND[0],EXITEND[1],EXITEND[2],
 K('network','Enable routing on an IP network','Annonce les réseaux des interfaces couvertes et y cherche des voisins. Sans masque : tout le réseau de classe ; avec un masque générique : seulement ce sous-réseau.',{ch:[A('ip','Network number','Adresse du réseau.',{run:netGo(false),ch:[A('ip','EIGRP wild card bits','Masque générique (ex. 0.0.0.3 pour un /30).',{run:netGo(false)})]})]}),
 K('auto-summary','Enable automatic network number summarization','Résumé par classe vers un autre réseau principal (désactivé par défaut en IOS 15 : à éviter avec des sous-réseaux découpés).',{run:c=>{eg(c).auto=true;changed(c)}}),
 K('passive-interface','Suppress routing updates on an interface','Plus de Hello EIGRP sur cette interface (vers des PC) : son réseau reste annoncé. Jamais vers un autre routeur.',{ch:PIF(pas(true))}),
 K('eigrp','EIGRP specific commands','Réglages propres à EIGRP.',{ch:[K('router-id','router-id for this EIGRP process','Identifiant du routeur (une adresse IP choisie).',{ch:[A('ip','EIGRP Router-ID in IP address format','Ex. 1.1.1.1.',{run:(c,a)=>{eg(c).rid=a[2];changed(c)}})]})]}),
 K('redistribute','Redistribute information from another routing protocol','Injecte d’autres routes dans EIGRP.',{ch:[K('static','Static routes','Les routes statiques (dont la route par défaut) deviennent des routes EIGRP externes (D EX, D*EX).',{run:c=>{eg(c).rs=true;changed(c)}})]}),
 K('no','Negate a command or set its defaults','Annule une commande.',{ch:[K('network','Enable routing on an IP network','Retire une ligne network.',{ch:[A('ip','Network number','Adresse.',{run:netGo(true),ch:[A('ip','EIGRP wild card bits','Masque générique.',{run:netGo(true)})]})]}),
  K('auto-summary','Enable automatic network number summarization','Pas de résumé par classe (recommandé).',{run:c=>{eg(c).auto=false;changed(c)}}),
  K('passive-interface','Suppress routing updates on an interface','Renvoie les Hello sur cette interface.',{ch:PIF(pas(false))}),
  K('eigrp','EIGRP specific commands','Réglages.',{ch:[K('router-id','router-id for this EIGRP process','Retire le router-id choisi.',{run:c=>{delete eg(c).rid;changed(c)}})]}),
  K('redistribute','Redistribute information from another routing protocol','Arrête la redistribution.',{ch:[K('static','Static routes','Retire les routes statiques d’EIGRP.',{run:c=>{eg(c).rs=false;changed(c)}})]})]})];
TREESET.r.eigrp=srt(EGCMD.slice());
const ROUTER_EG=K('eigrp','Enhanced Interior Gateway Routing Protocol (EIGRP)','EIGRP (Cisco) : voisins par Hello, métrique calculée avec la bande passante et le délai. Le numéro (AS) doit être le même sur tous les routeurs.',{ch:[A('num','Autonomous System','Numéro d’AS (1 à 65535), identique sur les voisins.',{r:[1,65535],run:(c,a)=>{const R=run(c),as=+a[2];if(R.eigrp&&R.eigrp.as!==as){c.out('% EIGRP: only one EIGRP process is supported in this simulation');c.err='Le simulateur gère un seul processus EIGRP par routeur.';return}if(!R.eigrp)R.eigrp={as,nets:[],pas:[],auto:false,rs:false};enter(c,'eigrp');changed(c)}})]});
const NOROUTER_EG=K('eigrp','Enhanced Interior Gateway Routing Protocol (EIGRP)','Supprime EIGRP.',{ch:[A('num','Autonomous System','Numéro.',{r:[1,65535],run:c=>{run(c).eigrp=null;changed(c)}})]});
const DELAY=K('delay','Specify interface throughput delay','Délai indiqué (en dizaines de microsecondes) : sert au calcul de la métrique EIGRP.',{ch:[A('num','Throughput delay (tens of microseconds)','Ex. 10.',{r:[1,16777215],run:(c,a)=>{rset(c,'dly',+a[1]);changed(c)}})]});
const NODELAY=K('delay','Specify interface throughput delay','Délai par défaut.',{run:c=>{rset(c,'dly',0);changed(c)}});
/* show */
const pad=(s,n)=>String(s).padEnd(n),hms=ms=>{const s=Math.floor(ms/1000);return[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
const need=c=>{if(!E.on(c.d)){return false}return true};
function sNb(c){const d=c.d,C=cfgOf(d);if(!C)return;const s=d.eigrp||{nb:{}};c.out(`EIGRP-IPv4 Neighbors for AS(${C.as})`);
 c.out('H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq');c.out('                                                   (sec)         (ms)       Cnt Num');
 Object.values(s.nb).forEach((n,k)=>c.out(pad(k,4)+pad(ip.s(n.a),24)+pad(n.i,21)+String(Math.max(10,15-Math.floor((c.net.t-n.t)/1000))).padStart(6)+' '+pad(hms(c.net.t-n.up),9)+String(n.i.startsWith('Se')?40:1).padStart(4)+String(n.i.startsWith('Se')?240:100).padStart(7)+'  0  '+(3+k)))}
function sTop(c){const d=c.d,C=cfgOf(d);if(!C)return;const X=E.res(c.net)[d.id];const s=d.eigrp||{};
 c.out(`EIGRP-IPv4 Topology Table for AS(${C.as})/ID(${s.rid!=null?ip.s(s.rid):'0.0.0.0'})`);c.out('Codes: P - Passive, A - Active, U - Update, Q - Query, R - Reply,');c.out('       r - reply Status, s - sia Status ');c.out('');if(!X)return;
 const keys=new Set([...X.own.keys(),...X.cand.keys()]);const L=[...keys].map(k=>{const[n,p]=k.split('/').map(Number);return{k,n,p}}).sort((a,b)=>a.n-b.n||a.p-b.p);
 for(const{k,n,p}of L){const o=X.own.get(k);const cand=(X.cand.get(k)||[]).slice().sort((a,b)=>a.fd-b.fd);
  if(o&&o.conn){c.out(`P ${ip.s(n)}/${p}, 1 successors, FD is ${metric(o.bw,o.dl)}`);c.out(`        via Connected, ${S.portLong(o.ifn)}`);continue}
  if(o&&o.st){c.out(`P ${ip.s(n)}/${p}, 1 successors, FD is ${metric(o.bw,o.dl)}`);c.out(`        via Rstatic (${metric(o.bw,o.dl)}/0)`);continue}
  if(!cand.length)continue;const fd=cand[0].fd,ok=cand.filter(x=>x.fd===fd||x.rd<fd);
  c.out(`P ${ip.s(n)}/${p}, ${cand.filter(x=>x.fd===fd).length} successors, FD is ${fd}`);ok.forEach(x=>c.out(`        via ${ip.s(x.nh)} (${x.fd}/${x.rd}), ${S.portLong(x.ifn)}`))}}
function sIfs(c){const d=c.d,C=cfgOf(d);if(!C)return;const s=d.eigrp||{nb:{}};c.out(`EIGRP-IPv4 Interfaces for AS(${C.as})`);
 c.out('                              Xmit Queue   PeerQ        Mean   Pacing Time   Multicast    Pending');c.out('Interface              Peers  Un/Reliable  Un/Reliable  SRTT   Un/Reliable   Flow Timer   Routes');
 E.ifs(c.net,d).filter(i=>!E.passive(d,i)).forEach(i=>c.out(pad(i.n,23)+String(Object.values(s.nb).filter(n=>n.i===i.n).length).padStart(5)+'        0/0       0/0           0       0/0            0           0'))}
IOS.H.proto.push(c=>{const d=c.d,C=cfgOf(d);if(!C||!routingOn(d))return'';const s=d.eigrp||{nb:{}};
 const L=[`Routing Protocol is "eigrp ${C.as}"`,'  Outgoing update filter list for all interfaces is not set','  Incoming update filter list for all interfaces is not set','  Default networks flagged in outgoing updates','  Default networks accepted from incoming updates',
  `  EIGRP-IPv4 Protocol for AS(${C.as})`,'    Metric weight K1=1, K2=0, K3=1, K4=0, K5=0',`    Router-ID: ${s.rid!=null?ip.s(s.rid):'0.0.0.0'}`,'    Topology : 0 (base)','      Active Timer: 3 min','      Distance: internal 90 external 170','      Maximum path: 4','      Maximum hopcount 100','      Maximum metric variance 1','',
  ...(C.rs?['  Redistributing: static']:[]),`  Automatic Summarization: ${C.auto?'enabled':'disabled'}`,'  Maximum path: 4','  Routing for Networks:',...C.nets.map(x=>'    '+ip.s(x.n)+(x.w!=null?'/'+(32-Math.round(Math.log2(x.w+1))):'')),
  ...((C.pas||[]).length?['  Passive Interface(s):',...C.pas.map(p=>'    '+S.portLong(p))]:[]),'  Routing Information Sources:','    Gateway         Distance      Last Update',...Object.values(s.nb).map(n=>'    '+pad(ip.s(n.a),16)+pad(90,14)+hms(c.net.t-n.up)),'  Distance: internal 90 external 170'];
 return L.join('\n')});
IOS.H.rt.push(R=>{const C=R.eigrp;if(!C)return[];const L=['router eigrp '+C.as];if(C.rid)L.push(' eigrp router-id '+C.rid);
 (C.pas||[]).forEach(p=>L.push(' passive-interface '+S.portLong(p)));C.nets.forEach(x=>L.push(' network '+ip.s(x.n)+(x.w!=null?' '+ip.s(x.w):'')));if(C.rs)L.push(' redistribute static');if(C.auto)L.push(' auto-summary');L.push('!');return L});
const SHEG=K('eigrp','IP-EIGRP show commands','EIGRP : voisins, table de topologie, interfaces.',{ch:[K('neighbors','IP-EIGRP neighbors','Les voisins EIGRP (adresse, interface, temps restant avant de les déclarer morts).',{run:c=>sNb(c)}),
 K('topology','IP-EIGRP Topology Table','Pour chaque réseau : la distance (FD), le successeur et les successeurs possibles (FD/RD).',{run:c=>sTop(c)}),K('interfaces','IP-EIGRP interfaces','Les interfaces où EIGRP envoie des Hello, avec leur nombre de voisins.',{run:c=>sIfs(c)})]});
for(const m of ['priv','user'])TREESET.r[m]=srt(graft(TREESET.r[m],['show','ip'],[SHEG]));
TREESET.r.config=srt(graft(graft(TREESET.r.config,['router'],[ROUTER_EG]),['no','router'],[NOROUTER_EG]));
for(const m of ['rif','subif'])TREESET.r[m]=srt(graft(TREESET.r[m].concat([DELAY]),['no'],[NODELAY]));
IOS.H.rif=IOS.H.rif||[];

/* ---------- diagnostic ---------- */
if(S.diag){const d0=S.diag;S.diag=function(net){const F=d0(net);const Rs=Object.values(net.devs).filter(d=>E.on(d));
 for(const d of Rs){const C=cfgOf(d);
  for(const i of L3.ifs(net,d).filter(i=>i.up&&i.a!=null&&!i.lo)){const peer=Object.values(net.devs).find(x=>x!==d&&x.type==='router'&&L3.ifs(net,x).some(j=>j.a!=null&&ip.same(j.a,i.a,i.p)&&j.p===i.p));if(!peer)continue;
   const PC=cfgOf(peer);const pi=L3.ifs(net,peer).find(j=>j.a!=null&&ip.same(j.a,i.a,i.p));
   if(PC&&PC.as!==C.as&&d.id<peer.id)F.push({lvl:'ko',id:d.id,dev:d.name,t:`EIGRP : ${d.name} (AS ${C.as}) et ${peer.name} (AS ${PC.as}) n’ont pas le même numéro d’AS`,w:'Deux routeurs EIGRP ne deviennent voisins que s’ils ont le même numéro après « router eigrp ».',f:`Mets le même numéro des deux côtés (<code>no router eigrp ${PC.as}<\/code> puis <code>router eigrp ${C.as}<\/code> sur ${peer.name}).`});
   if(PC&&PC.as===C.as&&covers(d,i.a)&&E.passive(d,i))F.push({lvl:'ko',id:d.id,dev:d.name,t:`EIGRP : ${i.n} de ${d.name} est passive alors qu’un routeur (${peer.name}) est en face`,w:'Une interface passive n’envoie plus de Hello : le voisinage ne se forme pas.',f:`${d.name} : <code>router eigrp ${C.as}<\/code> · <code>no passive-interface ${i.n}<\/code>`});
   if(PC&&PC.as===C.as&&!covers(d,i.a)&&pi&&covers(peer,pi.a))F.push({lvl:'ko',id:d.id,dev:d.name,t:`EIGRP : ${d.name} n’a pas de ligne network pour ${i.n} (${ip.s(i.a)}), vers ${peer.name}`,w:'Sans ligne network qui couvre l’interface, pas de Hello ni de voisin de ce côté.',f:`${d.name} : <code>router eigrp ${C.as}<\/code> · <code>network ${ip.s(ip.net(i.a,i.p))} ${ip.s((~ip.pMask(i.p))>>>0)}<\/code>`})}
  if(!C.nets.length)F.push({lvl:'warn',id:d.id,dev:d.name,t:`EIGRP : ${d.name} n’a aucune ligne network`,w:'EIGRP est activé mais n’annonce rien et ne cherche aucun voisin.',f:`<code>router eigrp ${C.as}<\/code> · <code>network …<\/code>`});
  if(C.auto)F.push({lvl:'warn',id:d.id,dev:d.name,t:`EIGRP : auto-summary activé sur ${d.name}`,w:'Les sous-réseaux sont résumés par classe en passant vers un autre réseau principal : avec des réseaux découpés (10.x, 172.16.x), des routes peuvent devenir fausses.',f:`<code>router eigrp ${C.as}<\/code> · <code>no auto-summary<\/code>`})}
 return F}}
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 15 : comparer ma configuration à la solution. Code original.
   Pour chaque équipement Cisco : la running-config de l'élève et celle de la solution sont découpées en blocs
   (ligne de 1er niveau + ses lignes en retrait) ; les lignes en retrait sont comparées sans tenir compte de l'ordre.
   Postes : adresse, masque, passerelle (ou DHCP). Résultat : lignes « = » (pareil), « - » (manque), « + » (en trop). */
(function(G){
const S=G.SIMU;if(!S||!S.IOS||!S.IOS._)return;
const {ip}=S;const {buildCfg}=S.IOS._;
const SKIP=/^(!|end|version |no service timestamps|service timestamps|Building configuration|Current configuration|spanning-tree extend system-id)/;
const isIOS=d=>d.type==='router'||d.type==='switch'||d.type==='mls';
function cfgLines(d){if(isIOS(d))return buildCfg(d,d.cfg.run).split('\n').filter(l=>l.trim()&&!SKIP.test(l.trim()));
 const c=d.cfg;if(c.dhcp)return['Adresse IP : DHCP (automatique)'];return[`Adresse IP : ${c.ip||'—'}`,`Masque : ${c.mask||'—'}`,`Passerelle : ${c.gw||'—'}`].concat(c.dns?[`DNS : ${c.dns}`]:[])}
function blocks(L){const B=[];let cur=null;for(const l of L){if(/^\s/.test(l)&&cur)cur.ch.push(l.trim());else{cur={h:l.trim(),ch:[]};B.push(cur)}}return B}
function diffDev(a,b){/* a = élève, b = solution */
 const A=blocks(a),Bs=blocks(b),rows=[];const used=new Set();
 for(const x of Bs){const i=A.findIndex((y,k)=>!used.has(k)&&y.h===x.h);
  if(i<0){rows.push({t:'-',l:x.h});x.ch.forEach(l=>rows.push({t:'-',l,in:1}));continue}
  used.add(i);const y=A[i],ys=new Set(y.ch),xs=new Set(x.ch);const ch=[];
  x.ch.forEach(l=>ch.push({t:ys.has(l)?'=':'-',l,in:1}));y.ch.forEach(l=>{if(!xs.has(l))ch.push({t:'+',l,in:1})});
  rows.push({t:ch.some(r=>r.t!=='=')?'~':'=',l:x.h},...ch)}
 A.forEach((y,k)=>{if(used.has(k))return;rows.push({t:'+',l:y.h});y.ch.forEach(l=>rows.push({t:'+',l,in:1}))});
 return{rows,miss:rows.filter(r=>r.t==='-').length,extra:rows.filter(r=>r.t==='+').length}}
/* snap = {id:{name,type,lines}} : photo de la configuration d'un réseau */
function snap(net){const o={};for(const d of Object.values(net.devs)){if(d.type==='hub')continue;o[d.id]={name:d.name,type:d.type,lines:cfgLines(d)}}return o}
function compare(net,sol){const me=snap(net),R=[];
 for(const id in sol){const s=sol[id],m=me[id];if(!m){R.push({id,name:s.name,type:s.type,gone:1,rows:s.lines.map(l=>({t:'-',l})),miss:s.lines.length,extra:0});continue}
  R.push(Object.assign({id,name:m.name,type:m.type},diffDev(m.lines,s.lines)))}
 return R.sort((a,b)=>(isIOS(b)?1:0)-(isIOS(a)?1:0)||a.name.localeCompare(b.name))}
/* solution d'un sujet d'ECF blanc : le sujet de départ + la solution complète */
function ecfSol(L){const N=S.Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);return snap(N)}
S.CMP={snap,compare,ecfSol,cfgLines,diffDev};
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — étape 16 : documentation automatique du réseau (pour le dossier professionnel). Code et dessins originaux.
   S.DOC.build(net, {titre, pings}) → {html (document autonome, imprimable), fiche (texte des 5 rubriques du dossier professionnel), info} */
(function(G){
const S=G.SIMU;if(!S||!S.IOS||!S.IOS._)return;
const {ip,L3,RT,TYPES}=S;const {buildCfg,sVlanBrief}=S.IOS._;
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const isIOS=d=>d.type==='router'||d.type==='switch'||d.type==='mls',isH=d=>d.type==='pc'||d.type==='laptop'||d.type==='server';
const NOM={pc:'PC',laptop:'Portable',server:'Serveur',switch:'Switch (couche 2)',mls:'Switch couche 3',router:'Routeur'};
const KIND={straight:'droit',cross:'croisé',serial:'série',console:'console'};
const model=d=>d.type==='router'?'2911'+(d.cfg.mods?' · cartes : '+Object.entries(d.cfg.mods).map(([s,m])=>m+' (empl. '+s+')').join(', '):''):d.type==='switch'?(d.cfg.model||'2960-24TT'):d.type==='mls'?(d.cfg.model||'3560-24PS'):'—';
function schema(net){const D=Object.values(net.devs);if(!D.length)return'';const xs=D.map(d=>d.x),ys=D.map(d=>d.y);
 const x0=Math.min(...xs)-80,y0=Math.min(...ys)-60,W=Math.max(...xs)-x0+80,H=Math.max(...ys)-y0+70;let g='';
 for(const l of net.links){const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B)continue;const k=l.kind||l.k||'straight';
  g+=`<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="${k==='serial'?'#a0522d':'#555'}" stroke-width="2.2"${k==='cross'?' stroke-dasharray="7 4"':k==='serial'?' stroke-dasharray="2 4"':''}/>`;
  const lab=(P,Q,p)=>{const x=P.x+(Q.x-P.x)*.24,y=P.y+(Q.y-P.y)*.24;return`<text x="${x}" y="${y-5}" font-size="10" text-anchor="middle" fill="#333">${E(p)}<\/text>`};g+=lab(A,B,l.a.p)+lab(B,A,l.b.p)}
 for(const d of D){const n=`<text x="${d.x}" y="${d.y+36}" font-size="12" font-weight="700" text-anchor="middle" fill="#111">${E(d.name)}<\/text>`;
  if(d.type==='router')g+=`<circle cx="${d.x}" cy="${d.y}" r="20" fill="#2f5d8a"/><path d="M${d.x-10} ${d.y}h20M${d.x} ${d.y-10}v20" stroke="#fff" stroke-width="2.5"/>`+n;
  else if(d.type==='switch'||d.type==='mls')g+=`<rect x="${d.x-26}" y="${d.y-13}" width="52" height="26" rx="4" fill="${d.type==='mls'?'#5b4a8a':'#2f7d5b'}"/><path d="M${d.x-14} ${d.y-4}h28M${d.x+14} ${d.y+4}h-28" stroke="#fff" stroke-width="2"/>`+n;
  else g+=`<rect x="${d.x-16}" y="${d.y-14}" width="32" height="${d.type==='server'?30:22}" rx="3" fill="${d.type==='server'?'#7a5a2a':'#666'}"/>`+(d.type==='server'?'':`<rect x="${d.x-8}" y="${d.y+9}" width="16" height="4" fill="#666"/>`)+n}
 return`<svg viewBox="${x0} ${y0} ${W} ${H}" style="width:100%;max-height:520px;border:1px solid #ccc;border-radius:8px;background:#fff" role="img" aria-label="Schéma du réseau">${g}<\/svg>
 <p class="lg">Légende : trait plein = câble droit · tirets longs = câble croisé · pointillés = liaison série · rond = routeur · rectangle vert = switch · rectangle violet = switch couche 3 · petit écran = PC.<\/p>`}
function hostAddr(d){const a=d.role&&d.role.addr?d.role.addr(d):null;return a}
function plan(net){const R=[];for(const d of Object.values(net.devs)){
  if(isH(d)){const a=hostAddr(d);R.push([d.name,'Fa0',d.cfg.dhcp?(a?ip.s(a.a)+' (DHCP)':'DHCP (pas encore reçue)'):(d.cfg.ip||'—'),a?ip.s(ip.pMask(a.p))+' (/'+a.p+')':(d.cfg.mask||'—'),a&&a.gw!=null?ip.s(a.gw):(d.cfg.gw||'—')]);continue}
  if(!isIOS(d))continue;let I=[];try{I=L3.ifs(net,d)}catch(e){}
  for(const i of I)if(i.a!=null)R.push([d.name,i.n,ip.s(i.a),ip.s(ip.pMask(i.p))+' (/'+i.p+')',d.type==='switch'&&d.cfg.run.gw?d.cfg.run.gw:'—'])}
 return R}
function vlans(net){const o=[];for(const d of Object.values(net.devs)){if(d.type!=='switch'&&d.type!=='mls')continue;try{const t=sVlanBrief({net,d,out:()=>{}});if(t)o.push([d.name,t.replace(/^\n/,'')])}catch(e){}}return o}
function routes(net){const o=[];for(const d of Object.values(net.devs)){if(d.type!=='router'&&!(d.type==='mls'&&d.role.routing&&d.role.routing(d)))continue;let T=[];try{T=RT.table(net,d)}catch(e){}
  o.push([d.name,T.filter(r=>r.c!=='L').sort((a,b)=>a.n-b.n||a.p-b.p).map(r=>[r.c+(r.sub?' '+r.sub:''),ip.s(r.n)+'/'+r.p,r.c==='C'?'branché directement':r.nh!=null?'via '+ip.s(r.nh):'sortie '+(r.ifn||(r.i&&r.i.n)||''),r.i?r.i.n:(r.ifn||'')])])}return o}
const CODE={C:'réseau branché',S:'route statique',R:'RIP',O:'OSPF',D:'EIGRP'};
function feats(net){const F=[],cfg=Object.values(net.devs).filter(isIOS).map(d=>buildCfg(d,d.cfg.run)).join('\n');const has=r=>r.test(cfg);
 const nv=new Set();Object.values(net.devs).forEach(d=>{if(d.cfg.vlans)Object.keys(d.cfg.vlans).forEach(v=>{if(+v>1&&+v<1002)nv.add(v)})});
 if(nv.size)F.push(`création de ${nv.size} VLAN (${[...nv].sort((a,b)=>a-b).join(', ')}) et affectation des ports`);
 if(has(/switchport mode trunk/))F.push('liaisons trunk 802.1Q entre équipements');
 if(has(/encapsulation dot1Q/))F.push('routage inter-VLAN par sous-interfaces (router-on-a-stick)');
 if(has(/^ip routing/m))F.push('routage inter-VLAN sur un switch de couche 3');
 if(has(/^ip route /m))F.push('routes statiques');
 if(has(/^router rip/m))F.push('routage dynamique RIP');if(has(/^router ospf/m))F.push('routage dynamique OSPF');if(has(/^router eigrp/m))F.push('routage dynamique EIGRP');
 const srvD=Object.values(net.devs).filter(d=>d.type==='server'&&d.cfg.svc&&d.cfg.svc.dhcp&&d.cfg.svc.dhcp.on&&(d.cfg.svc.dhcp.pools||[]).length);
 if(srvD.length)F.push('service DHCP sur '+srvD.map(d=>d.name).join(', ')+' (pools du serveur)');else if(has(/^ip dhcp pool/m))F.push('service DHCP');if(has(/ip helper-address/))F.push('relais DHCP (ip helper-address)');
 if(has(/ip nat inside source/))F.push('NAT / PAT vers Internet');if(has(/^(access-list|ip access-list)/m))F.push('listes d’accès (ACL)');
 if(has(/standby \d+ ip/))F.push('redondance de passerelle HSRP');if(has(/transport input ssh/))F.push('accès d’administration à distance en SSH');
 if(has(/port-security/))F.push('sécurisation des ports (port-security)');if(has(/^enable secret/m))F.push('sécurisation des accès (enable secret, mots de passe des lignes)');
 if(has(/^interface Serial/m)&&has(/clock rate/))F.push('liaison série entre routeurs (horloge côté DCE)');
 return F}
function build(net,o){o=o||{};const titre=o.titre||'Mon réseau',date=new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
 const D=Object.values(net.devs),eq=D.filter(isIOS),H=D.filter(isH);
 const cnt=t=>D.filter(d=>d.type===t).length;const parc=[['router','routeur'],['mls','switch de couche 3'],['switch','switch'],['pc','PC'],['laptop','portable'],['server','serveur']].filter(([t])=>cnt(t)).map(([t,n])=>`${cnt(t)} ${n}${cnt(t)>1&&!/(s|PC)$/.test(n)?'s':''}`).join(', ');
 const F=feats(net);let P=null;if(o.pings&&H.length>=2){try{P=S.pingAll(net)}catch(e){P=null}if(P&&!P.R.length)P=null}
 const P_ok=P?P.R.filter(r=>r.ok).length:0;
 const tb=(head,rows)=>`<table><thead><tr>${head.map(h=>`<th>${E(h)}<\/th>`).join('')}<\/tr><\/thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${E(x)}<\/td>`).join('')}<\/tr>`).join('')}<\/tbody><\/table>`;
 const cab=net.links.map(l=>{const A=net.devs[l.a.d],B=net.devs[l.b.d];return[A?A.name:'?',l.a.p,B?B.name:'?',l.b.p,KIND[l.kind||l.k]||l.kind||l.k||'droit']});
 const fiche=[
  ['1. Décrivez les tâches ou opérations que vous avez effectuées, et dans quelles conditions',`J’ai conçu et configuré le réseau « ${titre} » (${parc}) : ${F.length?F.join(' ; '):'configuration de base des équipements'}. J’ai établi le plan d’adressage, câblé les équipements, puis vérifié le fonctionnement par des tests de connectivité${P?` (${P_ok} pings réussis sur ${P.R.length})`:''}.`],
  ['2. Précisez les moyens utilisés',`Simulateur réseau de mon appli d’entraînement (ou Cisco Packet Tracer) ; équipements de type Cisco (routeur 2911, switchs 2960 / 3560) ; ligne de commande IOS (configure terminal, interface, show running-config, show ip interface brief, show ip route${F.some(x=>/VLAN/.test(x))?', show vlan brief':''}) ; invite de commandes des postes (ipconfig, ping, tracert).`],
  ['3. Avec qui avez-vous travaillé ?','À compléter (seul, en binôme, avec le formateur…).'],
  ['4. Contexte','À compléter : centre de formation, entreprise ou projet, période, objectif du travail.'],
  ['5. Informations complémentaires (facultatif)',`Documentation produite : schéma du réseau, plan d’adressage, câblage, configurations des ${eq.length} équipements${P?', résultats des tests de connectivité':''}.`]];
 const ficheTxt=`${titre} — ${date}\n\n`+fiche.map(([t,x])=>t+'\n'+x).join('\n\n')+'\n\n(À relire et adapter : le jury attend la description de ton travail réel.)';
 const css=`body{font:14px/1.5 system-ui,Segoe UI,Arial,sans-serif;color:#111;max-width:1000px;margin:24px auto;padding:0 18px}h1{font-size:24px;margin:0}h2{font-size:18px;border-bottom:2px solid #2f5d8a;padding-bottom:3px;margin-top:28px}h3{font-size:15px;margin:16px 0 4px}
 table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #bbb;padding:4px 7px;text-align:left;vertical-align:top}th{background:#eef2f6}pre{background:#f6f6f6;border:1px solid #ddd;border-radius:6px;padding:8px 10px;font:12px/1.35 ui-monospace,Consolas,monospace;white-space:pre-wrap}
 .meta{color:#555;margin:4px 0 0}.lg{color:#555;font-size:12px}.ok{font-weight:700}.ko{font-weight:700;text-decoration:underline dotted}.fi p{margin:2px 0 10px}.note{background:#fff8e6;border-left:4px solid #e0a800;padding:6px 10px}
 @media print{h2{break-after:avoid}pre,table,svg{break-inside:avoid}body{margin:0}}`;
 const html=`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${E(titre)} — documentation réseau<\/title><style>${css}<\/style><\/head><body>
<h1>${E(titre)}<\/h1><p class="meta">Documentation technique du réseau · ${E(date)} · ${E(parc)}<\/p>
<h2>1. Schéma du réseau<\/h2>${schema(net)}
<h2>2. Matériel<\/h2>${tb(['Nom','Type','Modèle'],D.map(d=>[d.name,NOM[d.type]||d.type,model(d)]))}
<h2>3. Câblage<\/h2>${cab.length?tb(['Appareil','Port','Appareil','Port','Câble'],cab):'<p>Aucun câble.<\/p>'}
<h2>4. Plan d’adressage<\/h2>${tb(['Appareil','Interface','Adresse IP','Masque','Passerelle'],plan(net))}
${vlans(net).map(([n,t],i)=>`${i?'':'<h2>5. VLAN<\/h2>'}<h3>${E(n)} — show vlan brief<\/h3><pre>${E(t)}<\/pre>`).join('')||'<h2>5. VLAN<\/h2><p>Pas de switch.<\/p>'}
<h2>6. Routage<\/h2>${routes(net).map(([n,T])=>`<h3>${E(n)}<\/h3>${T.length?tb(['Code','Réseau','Chemin','Interface'],T.map(r=>[r[0]+' ('+(CODE[r[0][0]]||'')+')',r[1],r[2],r[3]])):'<p>Table de routage vide.<\/p>'}`).join('')||'<p>Pas de routeur.<\/p>'}
<h2>7. Tests de connectivité<\/h2>${P?`<p class="${P_ok===P.R.length?'ok':'ko'}">${P_ok===P.R.length?'✓':'✗'} ${P_ok} ping${P_ok>1?'s':''} réussi${P_ok>1?'s':''} sur ${P.R.length} (chaque poste vers chaque autre).<\/p>${P.R.some(r=>!r.ok)?tb(['De','Vers','Résultat'],P.R.filter(r=>!r.ok).map(r=>{const h=id=>(P.hosts.find(x=>x.id===id)||{}).name;return[h(r.a),h(r.b),'✗ échec'+(r.why?' : '+r.why:'')]})):''}`:'<p>Tests non inclus : option décochée, ou moins de 2 postes avec une adresse IP.<\/p>'}
<h2>8. Configurations des équipements<\/h2>${eq.map(d=>`<h3>${E(d.name)} — show running-config<\/h3><pre>${E(buildCfg(d,d.cfg.run).replace(/^!\n/,''))}<\/pre>`).join('')||'<p>Aucun équipement Cisco.<\/p>'}
<h2>9. Fiche pour le dossier professionnel<\/h2><p class="note">Texte de départ, généré à partir du réseau : relis-le et complète-le avec ton travail réel (le jury attend tes propres mots).<\/p><div class="fi">${fiche.map(([t,x])=>`<h3>${E(t)}<\/h3><p>${E(x)}<\/p>`).join('')}<\/div>
<p class="lg">Document produit par le simulateur réseau de l’appli d’entraînement TSSR.<\/p><\/body><\/html>`;
 return{html,fiche:ficheTxt,info:{dev:D.length,eq:eq.length,feats:F,pings:P?[P_ok,P.R.length]:null}}}
S.DOC={build,plan,feats};
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — exercices « Routes statiques » (demande de Dimitri du 14/12/2026 : « j'ai du mal avec la mise en place des routes
   d'un routeur à l'autre »). Topologie en ligne tirée au hasard (2 à 4 routeurs), interfaces et postes déjà configurés : il ne reste que
   les commandes ip route. « Corriger mes routes » explique chaque ligne (juste, mauvais masque, mauvais côté, prochain saut injoignable,
   route inutile, route manquante) et donne la solution complète de chaque routeur. Commande ip route : cours « Routeurs ». */
(function(G){
const S=G.SIMU;if(!S||!S.LABH||!S.RT)return;
const {ip,RT}=S;const {T,mk,pc}=S.LABH;
const rnd=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const M=p=>ip.s(ip.pMask(p)),NP=(n,p)=>ip.s(n)+'/'+p;
/* niveaux : k routeurs ; lan = 'bouts' (LAN seulement aux extrémités) ou 'tous' ; ty = type de chaque liaison (g = Ethernet, s = série) ;
   v = masques variés ; def = routes par défaut demandées aux deux bouts */
const NIV=[null,
 {k:2,lan:'tous',ty:['g'],d:'Débutant',t:'2 routeurs'},
 {k:3,lan:'bouts',ty:['s','s'],d:'Facile',t:'3 routeurs en ligne'},
 {k:3,lan:'tous',ty:['s','g'],v:1,d:'Moyen',t:'3 routeurs, un réseau par routeur, masques variés'},
 {k:3,lan:'tous',ty:['g','s'],v:1,def:1,d:'Moyen +',t:'Routes par défaut aux deux bouts'},
 {k:4,lan:'tous',ty:['s','g','s'],v:1,d:'Difficile',t:'4 routeurs en ligne, masques variés'}];

function gen(seed,niv){niv=Math.min(5,Math.max(1,niv|0));const R=rnd(seed),C=NIV[niv],k=C.k,pick=a=>a[Math.floor(R()*a.length)];
 const b=10+Math.floor(R()*200),pre=pick(['192.168','172.16']),used=new Set();
 const third=()=>{let z;do z=1+Math.floor(R()*250);while(used.has(z));used.add(z);return z};
 const rs=[];for(let i=0;i<k;i++)rs.push({i,id:'r'+(i+1),nm:'R'+(i+1),ifs:{}});
 const lans=[],links=[];
 for(let i=0;i<k;i++){if(C.lan==='bouts'&&i>0&&i<k-1)continue;
  const p=C.v?pick([24,25,26,27,28]):24,blk=2**(32-p),z=third(),lo=p===24?0:Math.floor(R()*(256/blk))*blk,n=ip.n(`${pre}.${z}.${lo}`);
  const hi=R()<.5,gw=hi?ip.bcast(n,p)-1:n+1,pa=hi?n+2:n+(p<=26?10:5);
  lans.push({r:i,n,p,gw,pa,id:'p'+(i+1),nm:'PC'+(i+1)});rs[i].ifs['Gi0/0']={ip:ip.s(gw),mask:M(p)}}
 for(let i=0;i<k-1;i++){const s=C.ty[i]==='s',n=ip.n(`10.${b}.${(i+1)*10+i+2}.0`),lp=s?'Se0/0/0':'Gi0/1',rp=s?'Se0/0/1':'Gi0/2';
  links.push({i,s,n,a:n+1,b:n+2,lp,rp});rs[i].ifs[lp]=Object.assign({ip:ip.s(n+1),mask:M(30)},s?{clock:64000}:{});rs[i+1].ifs[rp]={ip:ip.s(n+2),mask:M(30)}}
 /* routes attendues sur chaque routeur : vers chaque LAN qui n'est pas le sien, par le voisin du bon côté */
 const side=(i,left)=>left?{nh:links[i-1].a,ifn:links[i-1].rp,v:rs[i-1].nm}:{nh:links[i].b,ifn:links[i].lp,v:rs[i+1].nm};
 for(const r of rs){const end=r.i===0||r.i===k-1;r.end=end;
  r.def=!!(C.def&&end);
  r.exp=r.def?[Object.assign({n:0,p:0},side(r.i,r.i===k-1))]:lans.filter(l=>l.r!==r.i).map(l=>Object.assign({n:l.n,p:l.p,lan:l},side(r.i,l.r<r.i)));
  const cm=e=>`ip route ${ip.s(e.n)} ${M(e.p)} ${ip.s(e.nh)}`;
  /* deux solutions justes sur un routeur au bout de la ligne : une route par réseau (spec) OU une seule route par défaut (dfl) */
  r.spec=lans.filter(l=>l.r!==r.i).map(l=>Object.assign({n:l.n,p:l.p,lan:l},side(r.i,l.r<r.i)));
  r.dfl=end&&k>1?Object.assign({n:0,p:0},side(r.i,r.i===k-1)):null;
  r.solSpec=r.spec.map(cm);r.solDef=r.dfl?[cm(r.dfl)]:null;
  r.sol=r.exp.map(cm)}
 const W=k===2?[200,520]:k===3?[110,360,610]:[80,280,480,680];
 const topo=()=>mk(n=>{for(const r of rs)n.add('router',{id:r.id,name:r.nm,x:W[r.i],y:150});
  for(const l of lans)pc(n,l.id,l.nm,W[l.r],370,{ip:ip.s(l.pa),mask:M(l.p),gw:ip.s(l.gw)});
  for(const l of links)n.link(rs[l.i].id,l.lp,rs[l.i+1].id,l.rp);for(const l of lans)n.link(l.id,'Fa0',rs[l.r].id,'Gi0/0');
  for(const r of rs){const run=n.devs[r.id].cfg.run;for(const p in r.ifs)run.ifs[p]=Object.assign({shut:false},r.ifs[p]);n.devs[r.id].cfg.start=JSON.parse(JSON.stringify(run))}});
 const plan=[];for(const r of rs){for(const p of Object.keys(r.ifs).sort()){const x=r.ifs[p];plan.push([r.nm,p+(x.clock?' (DCE)':''),x.ip,x.mask,'—'])}}
 for(const l of lans)plan.push([l.nm,'Fa0',ip.s(l.pa),M(l.p),ip.s(l.gw)]);
 const known=r=>{const c=lans.filter(l=>l.r===r.i).map(l=>NP(l.n,l.p)).concat(links.filter(l=>l.i===r.i||l.i+1===r.i).map(l=>NP(l.n,30)));return c.join(', ')};
 const tasks=rs.map(r=>T(r.def?`${r.nm} : une route par défaut vers ${r.exp[0].v} (ou, au choix, une route par réseau).`:`${r.nm} sait joindre ${r.exp.length>1?'les '+r.exp.length+' réseaux de PC qui ne sont pas branchés sur lui':'le réseau de PC qui n’est pas branché sur lui'} (${r.exp.length} route${r.exp.length>1?'s':''}).`,
  r.def?`${r.nm} est au bout de la ligne : tout ce qu’il ne connaît pas est forcément du côté de ${r.exp[0].v}. Une route par défaut s’écrit avec le réseau 0.0.0.0 et le masque 0.0.0.0 ; le prochain saut est l’adresse de ${r.exp[0].v} dans le réseau qui vous relie.`
   :`${r.nm} connaît déjà ses réseaux branchés (${known(r)}). Il lui manque : ${r.exp.map(e=>NP(e.n,e.p)+' (du côté de '+e.v+')').join(' ; ')}. Pour chacun : adresse du réseau, son masque, puis l’adresse du voisin ${'dans le réseau qui vous relie'}.${r.dfl?` ${r.nm} est au bout de la ligne : une seule route par défaut vers ${r.dfl.v} marche aussi.`:''}`,
  `Sur ${r.nm}, en mode configuration (${r.nm}(config)#) : ${r.sol.map(x=>`<code>${x}<\/code>`).join(' · ')}`,
  n=>rOk(n,r)));
 const ends=lans.length>1?lans:[];
 tasks.push(T(`Recette : chaque PC joint les autres PC (${ends.map(l=>l.nm).join(', ')}).`,'Ouvre un PC → Invite de commandes → ping de l’adresse d’un autre PC. Si ça échoue, « 🔎 Corriger mes routes » dit quel routeur ne sait pas où envoyer le paquet (à l’aller OU au retour).',
  `Par exemple sur ${ends[0].nm} : <code>ping ${ip.s(ends[ends.length-1].pa)}<\/code>`,n=>rs.every(r=>rOk(n,r))&&ends.every((a,x)=>ends.every((c,y)=>y<=x||S.reach(n,a.id,ip.s(c.pa)))),{stick:1}));
 const L={id:'rte'+niv,rte:1,seed,niv,lbl:'Routes',t:`${C.d} · ${C.t}`,dur:10+5*niv,rs,lans,links,plan,tasks,topo,
  notion:{quoi:`Un routeur ne connaît au départ que les réseaux branchés sur ses interfaces (code C dans show ip route). Pour les autres, on lui donne le chemin à la main : « pour aller vers ce réseau, passe par ce voisin ». Toutes les interfaces et les PC sont déjà configurés : tu n’ajoutes que les routes. Méthode, routeur par routeur : 1) liste tous les réseaux de PC du plan ; 2) barre ceux qui sont branchés sur ce routeur ; 3) pour chaque réseau restant, regarde de quel côté il est et prends l’adresse du voisin de ce côté. N’oublie pas le retour : le PC d’en face doit aussi pouvoir répondre.${C.def?' Ici, les routeurs des deux bouts n’ont qu’une sortie : une route par défaut leur suffit. Celui du milieu a deux voisins : il lui faut des routes précises.':''}`,
   mots:[['Route statique','ip route RÉSEAU MASQUE PROCHAIN-SAUT, tapée en mode configuration. Elle apparaît avec le code S dans show ip route.'],['Prochain saut','L’adresse IP du routeur voisin, dans le réseau qui relie les deux routeurs. Jamais une adresse du routeur lui-même, ni celle d’un routeur plus loin.'],['Adresse du réseau','La 1re adresse du réseau (bits d’hôte à 0) : avec un /26, 192.168.5.64 et pas 192.168.5.70.'],['Route par défaut','ip route 0.0.0.0 0.0.0.0 PROCHAIN-SAUT : « tout ce que je ne connais pas, envoie-le là ». Code S* dans show ip route.'],...(C.v?[['Masque','/25 = 255.255.255.128, /26 = .192, /27 = .224, /28 = .240, /30 = .252.']]:[])]},
  recap:['Un routeur ne connaît que ses réseaux branchés (C) : il faut une route pour chacun des autres.','ip route RÉSEAU MASQUE PROCHAIN-SAUT : adresse du réseau (pas d’un PC), le bon masque, l’adresse du VOISIN.','Chaque routeur sur le chemin a besoin de la route, à l’aller ET au retour.','Routeur au bout d’une ligne : une route par défaut (0.0.0.0 0.0.0.0) suffit.','Vérifier : show ip route (lignes S), puis ping de PC à PC.']};
 return L}

/* le routeur envoie-t-il chaque LAN par le bon voisin ? (routes par défaut demandées : présentes) */
function rOk(n,r){const d=n.devs[r.id];if(!d)return false;
 for(const e of r.spec){const L=RT.lookup(n,d,e.lan.pa);if(L.err||!L.r||L.r.c==='C'||!L.i||L.i.n!==e.ifn)return false}
 return true}

/* correction ligne par ligne : {nm, rows:[{lvl ok|ko|warn|i, t, fix}], sol} par routeur */
function check(L,n){const all=L.lans.map(l=>({n:l.n,p:l.p,nm:l.nm}));
 return L.rs.map(r=>{const d=n.devs[r.id],rows=[];if(!d)return{nm:r.nm,rows:[{lvl:'ko',t:'Routeur absent du projet.'}],sol:r.sol};
  const own=S.L3.ifs(n,d).filter(i=>i.a!=null).map(i=>({n:ip.net(i.a,i.p),p:i.p,if:i.n,a:i.a}));
  const nb=[];if(r.i>0){const l=L.links[r.i-1];nb.push({nh:l.a,v:L.rs[r.i-1].nm,ifn:l.rp})}if(r.i<L.rs.length-1){const l=L.links[r.i];nb.push({nh:l.b,v:L.rs[r.i+1].nm,ifn:l.lp})}
  const who=a=>{for(const x of L.rs){const o=n.devs[x.id];if(o&&S.L3.ifs(n,o).some(i=>i.a===a))return x.nm}const p=L.lans.find(l=>l.pa===a);return p?p.nm:null};
  const st=(d.cfg.run.routes||[]);const tbl=RT.table(n,d);
  for(const s of st){const cmd=`ip route ${ip.s(s.n)} ${M(s.p)} ${s.nh!=null?ip.s(s.nh):''}${s.ifn?' '+s.ifn:''}`.replace(/\s+/g,' ').trim();
   const ex=r.spec.find(e=>e.n===s.n&&e.p===s.p),inTbl=tbl.some(x=>x.c==='S'&&x.s===s);
   const nbr=s.nh!=null?nb.find(x=>x.nh===s.nh):null,viaIf=s.ifn?nb.find(x=>x.ifn===s.ifn):null;
   const dirOk=e=>(s.nh!=null&&s.nh===e.nh)||(s.nh==null&&s.ifn===e.ifn);
   const nhTxt=()=>{if(s.nh==null)return'';if(own.some(o=>o.a===s.nh))return`${ip.s(s.nh)} est une adresse de ${r.nm} lui-même : il faut l’adresse du voisin.`;
    if(!own.some(o=>ip.net(s.nh,o.p)===o.n)){const w=who(s.nh);return`Le prochain saut ${ip.s(s.nh)}${w?' (une adresse de '+w+')':''} n’est dans aucun réseau branché sur ${r.nm} : ${r.nm} ne peut pas le joindre directement, la route n’entre pas dans sa table (rien dans show ip route). Le prochain saut doit être le voisin direct : ${nb.map(x=>ip.s(x.nh)+' ('+x.v+')').join(' ou ')}.`}
    return`${ip.s(s.nh)} n’appartient à aucun routeur voisin.`};
   if(s.p===0&&s.n===0){const e=r.dfl;
    if(e&&dirOk(e)){rows.push({lvl:'ok',t:`<code>${cmd}<\/code> : juste. ${r.nm} est au bout de la ligne : tout ce qu’il ne connaît pas est forcément du côté de ${e.v}, donc une route par défaut suffit.`,alt:`Autre solution juste : une route par réseau à la place → ${r.solSpec.map(x=>`<code>${x}<\/code>`).join(' · ')}`});continue}
    if(!r.end&&(nbr||viaIf)){const o=nbr||viaIf,far=r.spec.filter(x=>x.nh!==o.nh);
     rows.push({lvl:'ok',t:`<code>${cmd}<\/code> : juste. Tout ce que ${r.nm} ne connaît pas part vers ${o.v}. ${r.nm} a deux voisins : ça ne suffit pas seul, les réseaux de l’autre côté (${far.map(x=>NP(x.n,x.p)).join(', ')||'aucun'}) doivent avoir chacun leur route précise.`,alt:`Solution habituelle : une route précise par réseau → ${r.solSpec.map(x=>`<code>${x}<\/code>`).join(' · ')}`});continue}
    rows.push({lvl:'ko',t:`<code>${cmd}<\/code> : route par défaut fausse. ${nhTxt()}`,fix:`<code>no ${cmd}<\/code>${e?` puis <code>ip route 0.0.0.0 0.0.0.0 ${ip.s(e.nh)}<\/code>`:''}`});continue}
   if(ex){if(dirOk(ex)){rows.push({lvl:'ok',t:`<code>${cmd}<\/code> : juste. ${NP(ex.n,ex.p)} (réseau de ${ex.lan.nm}) est du côté de ${ex.v}${s.nh==null?' ; route par interface de sortie : elle marche, mais le cours utilise l’adresse du voisin':''}.`,alt:r.dfl?`Autre solution juste : ${r.nm} est au bout de la ligne, une seule route par défaut remplace toutes ses routes → <code>${r.solDef[0]}<\/code>`:`Pas d’autre solution plus simple : ${r.nm} a deux voisins, une route par défaut seule enverrait tout du même côté.`});continue}
    const other=nbr||viaIf;
    if(other){rows.push({lvl:'ko',t:`<code>${cmd}<\/code> : mauvais côté. ${NP(ex.n,ex.p)} (réseau de ${ex.lan.nm}) est du côté de ${ex.v}, pas de ${other.v}. Le paquet repart en arrière : ${other.v} le renvoie, et il fait des allers-retours jusqu’à ce que son TTL tombe à 0 (« TTL expired in transit »).`,fix:`<code>no ${cmd}<\/code> puis <code>ip route ${ip.s(ex.n)} ${M(ex.p)} ${ip.s(ex.nh)}<\/code>`});continue}
    rows.push({lvl:'ko',t:`<code>${cmd}<\/code> : ${nhTxt()}`,fix:`<code>no ${cmd}<\/code> puis <code>ip route ${ip.s(ex.n)} ${M(ex.p)} ${ip.s(ex.nh)}<\/code>`});continue}
   const sameNet=all.find(a=>a.n!==s.n||a.p!==s.p?(ip.net(a.n,Math.min(a.p,s.p))===ip.net(s.n,Math.min(a.p,s.p))):false);
   const con=own.find(o=>o.n===s.n&&o.p===s.p);
   if(con){rows.push({lvl:'warn',t:`<code>${cmd}<\/code> : inutile. ${NP(s.n,s.p)} est branché sur ${r.nm} (interface ${con.if}) : il le connaît déjà (code C). Une route statique vers un réseau branché ne sert à rien.`,fix:`<code>no ${cmd}<\/code>`});continue}
   const lk=L.links.find(l=>l.n===s.n&&s.p===30);
   if(lk){rows.push({lvl:'i',t:`<code>${cmd}<\/code> : route vers une liaison entre routeurs (${NP(s.n,30)}). Inutile : aucun PC n’est dans ce réseau, et les deux routeurs de cette liaison la connaissent déjà (code C). Retire-la${inTbl?'':' — en plus, elle n’est pas dans la table : '+nhTxt()}.`,fix:`<code>no ${cmd}<\/code>`});continue}
   if(sameNet){const e=r.spec.find(e=>e.n===sameNet.n&&e.p===sameNet.p),good=e?`<code>ip route ${ip.s(e.n)} ${M(e.p)} ${ip.s(e.nh)}<\/code>`:'';
    if(sameNet.p!==s.p){rows.push({lvl:'ko',t:`<code>${cmd}<\/code> : mauvais masque. Le réseau de ${sameNet.nm} est ${NP(sameNet.n,sameNet.p)}, donc masque ${M(sameNet.p)} (/${sameNet.p}), pas ${M(s.p)} (/${s.p}). ${s.p>sameNet.p?'Ta route ne couvre qu’une partie du réseau : certains postes seraient injoignables.':'Ta route couvre plus large que le réseau : ça peut marcher, mais ce n’est pas le plan d’adressage.'}`,fix:e?`<code>no ${cmd}<\/code> puis ${good}`:`<code>no ${cmd}<\/code>`});continue}}
   rows.push({lvl:'ko',t:`<code>${cmd}<\/code> : le réseau ${NP(s.n,s.p)} n’existe pas dans le plan d’adressage (faute de frappe ?). Réseaux des PC : ${all.map(a=>NP(a.n,a.p)).join(', ')}.`,fix:`<code>no ${cmd}<\/code>`})}
  /* routes qui manquent : le routeur ne sait pas envoyer vers un LAN, ou l'envoie du mauvais côté */
  const orDef=r.dfl?` <i>ou<\/i>, au choix, une seule route par défaut <code>${r.solDef[0]}<\/code>`:'';
  for(const e of r.spec){if(st.some(s=>s.n===e.n&&s.p===e.p))continue;
   const X=RT.lookup(n,d,e.lan.pa);
   if(X.err||!X.r)rows.push({lvl:'ko',t:`Il manque une route vers ${NP(e.n,e.p)} (réseau de ${e.lan.nm}, du côté de ${e.v}). Sans elle, ${r.nm} jette les paquets pour ${e.lan.nm} : le ping du PC affiche « Reply from … : Destination net unreachable » (« U » dans un ping lancé depuis un routeur).`,fix:`<code>ip route ${ip.s(e.n)} ${M(e.p)} ${ip.s(e.nh)}<\/code>${orDef}`});
   else if(X.i&&X.i.n!==e.ifn)rows.push({lvl:'ko',t:`${NP(e.n,e.p)} (réseau de ${e.lan.nm}) part par ${X.i.n} à cause de la route ${X.r.p===0?'par défaut':NP(X.r.n,X.r.p)}, donc du mauvais côté : il faut une route précise vers ${e.v}.`,fix:`<code>ip route ${ip.s(e.n)} ${M(e.p)} ${ip.s(e.nh)}<\/code>`})}
  /* juste ou faux, rien entre les deux (demande de Dimitri) : une route inutile ou à moitié bonne est fausse ; k = n° de la route tapée */
  rows.forEach((x,i)=>{if(i<st.length)x.k=i;if(x.lvl==='warn'||x.lvl==='i')x.lvl='ko'});
  if(!st.length&&!rows.length)rows.push({lvl:'ko',t:'Aucune route statique.'});
  return{nm:r.nm,rows,sol:r.sol,solSpec:r.solSpec,solDef:r.solDef,ok:rOk(n,r)&&!rows.some(x=>x.lvl==='ko')}})}
const memo={};
S.ROUTES={NIV,gen:(seed,niv)=>memo[seed+':'+niv]||(memo[seed+':'+niv]=gen(seed,niv)),check,rOk,
 /* solution complète (tests) */
 solve(L,N){for(const r of L.rs){const d=N.devs[r.id];d.cfg.run.routes=r.exp.map(e=>({n:e.n,p:e.p,nh:e.nh}))}N.refresh&&N.refresh();N.run(1000)}};
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — interface : carte (SVG), appareils, câbles, fenêtres PC/switch (terminal IOS), projets, aide.
   Rendu dans <section id="simu"> au premier affichage (tab('simu') → SIMU_RENDER()).
   État : localStorage 'tssr-simu' = {cur: id du projet ouvert, p:{id:{n: nom, t: date, d: topologie (Net.toJSON)}}}. */
(function(){
if(typeof document==='undefined')return;
const S=window.SIMU;if(!S)return;
const {Net,ip,Cmd,ROLES,TYPES,IOS}=S;const SW=ROLES.switch,RTR=ROLES.router;
const isSw=d=>d.role===SW,isR=d=>d.role===RTR,isIos=d=>!!TYPES[d.type].ios;
const KEY='tssr-simu';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.p=ST.p||{};
/* Deux pages ouvertes (appli + « simulateur dans une autre page ») : quand l'autre page enregistre, on recharge le projet ici avant de continuer, pour ne pas écraser son travail. */
let stale=false;window.addEventListener('storage',e=>{if(e.key!==KEY)return;try{ST=JSON.parse(e.newValue||'{}')||{};ST.p=ST.p||{}}catch(_){}stale=true;if(!document.hidden)refresh()});
function refresh(){if(!stale||!net||!root)return;stale=false;if(ST.cur&&ST.p[ST.cur])openProject(ST.cur)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('focus',refresh);
const saveST=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){toast('Stockage plein : exporte tes projets en .json puis supprimes-en.')}};
const warm=()=>document.documentElement.dataset.look==='warm';
const vlanHue=v=>`hsl(${(v*67)%360} 70% 62%)`;

/* ---------- icônes originales (centrées sur 0,0) ---------- */
const ICON={
 pc:'<rect class="b" x="-17" y="-17" width="34" height="23" rx="3"/><rect class="s" x="-13" y="-13" width="26" height="15" rx="1.5"/><path class="b" d="M-4 6h8l2.5 6h-13z"/><path class="l" d="M-10 12h20"/>',
 laptop:'<rect class="b" x="-15" y="-16" width="30" height="20" rx="2.5"/><rect class="s" x="-12" y="-13" width="24" height="14" rx="1"/><path class="b" d="M-21 5h42l-4 7h-34z"/>',
 server:'<rect class="b" x="-11" y="-18" width="22" height="35" rx="3"/><path class="l" d="M-6 -11h12M-6 -6h12M-6 -1h12"/><circle class="s" cx="0" cy="9" r="2.6"/>',
 switch:'<rect class="b" x="-22" y="-10" width="44" height="20" rx="4"/><path class="l" d="M-12 -3h18m-4 -3.5l4 3.5l-4 3.5M12 3h-18m4 -3.5l-4 3.5l4 3.5"/>',
 mls:'<rect class="s" x="-18" y="-16" width="40" height="18" rx="4"/><rect class="b" x="-22" y="-8" width="44" height="20" rx="4"/><path class="l" d="M-12 -1h18m-4 -3.5l4 3.5l-4 3.5M12 5h-18m4 -3.5l-4 3.5l4 3.5"/>',
 router:'<ellipse class="b" cx="0" cy="0" rx="20" ry="13"/><path class="l" d="M-11 -5l6 4m-6 -4h4m-4 0v4M11 5l-6 -4m6 4h-4m4 0v-4M5 -6l6 -3m0 0h-4m4 0l-1 4M-5 6l-6 3m0 0h4m-4 0l1 -4"/>'
};
const svgIcon=(t,sz=28)=>`<svg viewBox="-24 -20 48 40" width="${sz}" height="${Math.round(sz*40/48)}" class="sm-ico t-${t}" aria-hidden="true">${ICON[t]}<\/svg>`;

/* ---------- état de l'interface ---------- */
let net=null,root=null,svg=null,vp=null;
const V={tx:0,ty:0,k:1};
let cabKind='auto',mode='select',cab=null,hist=[],hpos=-1,speed=1,running=false,lastN=0,anims=[];
const TERM={};
const W={id:null,tab:null};

function toast(m){let t=$('#smToast');if(!t)return;t.textContent=m;t.hidden=false;t.classList.remove('in');void t.offsetWidth;t.classList.add('in');clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,3200)}

/* ---------- projets ---------- */
function starter(){const n=new Net();
 const sw=n.add('switch',{id:'sw1',name:'Switch1',x:300,y:120});
 const a=n.add('pc',{id:'pc1',name:'PC1',x:170,y:290,cfg:{ip:'192.168.1.1',mask:'255.255.255.0'}});
 const b=n.add('pc',{id:'pc2',name:'PC2',x:430,y:290,cfg:{ip:'192.168.1.2',mask:'255.255.255.0'}});
 n.link(a.id,'Fa0',sw.id,'Fa0/1');n.link(b.id,'Fa0',sw.id,'Fa0/2');return n.toJSON()}
function newProject(name,data){const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);ST.p[id]={n:name,t:Date.now(),d:data||{v:1,devs:[],links:[]}};ST.cur=id;saveST();return id}
function openProject(id){ST.cur=id;saveST();net=Net.from(ST.p[id].d);net.stpDelay=true;if(step.on)stepToggle(false);hist=[JSON.stringify(net.toJSON())];hpos=0;lastN=0;anims=[];W.id=null;closeWin();for(const k in TERM)delete TERM[k];drawAll();fit();drawLab()}
function persist(){const P=ST.p[ST.cur];if(!P)return;P.d=net.toJSON();P.t=Date.now();saveST()}

/* ---------- annuler / rétablir ---------- */
function commit(){const s=JSON.stringify(net.toJSON());if(s===hist[hpos]){drawAll();return}
 hist=hist.slice(0,hpos+1);hist.push(s);if(hist.length>51)hist.shift();hpos=hist.length-1;persist();drawAll()}
function restore(s){const keep=net;net=Net.from(JSON.parse(s));net.stpDelay=true;net.bpdu=step.on;
 /* les tables (ARP, MAC) et la session du terminal des appareils inchangés sont gardées */
 for(const id in net.devs){const o=keep.devs[id],d=net.devs[id];if(o&&o.type===d.type){d.arp=o.arp;if(o.mac)d.mac=o.mac;if(o.cli)d.cli=o.cli}}
 persist();if(W.id&&!net.devs[W.id])closeWin();drawAll();if(W.id)drawWin()}
function undo(){if(hpos>0){hpos--;restore(hist[hpos]);toast('Action annulée')}}
function redo(){if(hpos<hist.length-1){hpos++;restore(hist[hpos]);toast('Action rétablie')}}

/* ---------- dessin de la carte ---------- */
function endInfo(d,p){if(isR(d)){if(RTR.subs(d,p).length)return{t:'trunk'};if(p.startsWith('Se')&&RTR.isDCE(net,d,p)&&d.ports[p].link)return{t:'dce'};return null}if(!isSw(d))return null;if(SW.eff(net,d,p)==='trunk')return{t:'trunk'};const v=SW.ifc(d,p).av;return v!==1?{t:'vlan',v}:null}
/* état STP d'un port de switch pour son voyant : '' = transmet, 'wait' = écoute/apprend (30 s), 'blk' = bloqué */
function stpLed(d,p){if(!isSw(d)||!d.stpS)return'';const L=[];for(const v in d.stpS){const x=d.stpS[v][p];if(x)L.push(x.st)}if(!L.length||L.includes('FWD'))return'';return L.every(x=>x==='BLK')?'blk':'wait'}
function drawLinks(){const L=$('#smL',svg);if(!L)return;const W_=warm(),TX=[];
 L.innerHTML=net.links.map(l=>{const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B)return'';const up=net.cableUp(l);
  const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
  const ea=endInfo(A,l.a.p),eb=endInfo(B,l.b.p),trunk=(ea&&ea.t==='trunk')||(eb&&eb.t==='trunk');
  const vl=[ea,eb].find(e=>e&&e.t==='vlan');const col=W_&&vl&&!trunk?` style="stroke:${vlanHue(vl.v)}"`:'';
  const r=Math.min(40,len*.3),p1=[A.x+ux*r,A.y+uy*r],p2=[B.x-ux*r,B.y-uy*r];
  const PL=(ST.p[ST.cur]||{}).pl||{};const lab=(c,s,txt,e)=>{if(V.k<.7)return'';const kk=c.id+':'+txt,o=PL[kk]||[0,0],q=Math.min(70,len*.42),x=c.x+s*ux*q+nx*12+o[0],y=c.y+s*uy*q+ny*12+o[1];const tag=e?(e.t==='trunk'?' · 802.1Q':e.t==='dce'?' · DCE':' · V'+e.v):'';
    TX.push(`<text class="sm-pl" data-l="${l.id}" data-pl="${esc(kk)}" x="${x}" y="${y+4}" text-anchor="middle"><title>Fais-moi glisser pour me déplacer · double-clic : remettre à ma place<\/title>${esc(txt)}${tag}<\/text>`);return''};
  const la=up?stpLed(A,l.a.p):'',lb=up?stpLed(B,l.b.p):'';
  const bad=!net.cableOk(l),mx=(A.x+B.x)/2,my=(A.y+B.y)/2,KL={straight:'D',cross:'X',serial:'S'}[l.kind]||'?';
  return`<g data-l="${l.id}" class="sm-link ${up?'up':'down'}${trunk?' trunk':''} k-${l.kind}${bad?' bad':''}"><line class="hit" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>${trunk?`<line class="tw" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`:''}<line class="w" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"${col}/>`+
   `<circle class="led ${la}" cx="${p1[0]}" cy="${p1[1]}" r="4.5"/><circle class="led ${lb}" cx="${p2[0]}" cy="${p2[1]}" r="4.5"/>${lab(A,1,l.a.p,ea)}${lab(B,-1,l.b.p,eb)}${len>90?`<g class="kb"><circle cx="${mx}" cy="${my}" r="9"/><text x="${mx}" y="${my+3.6}" text-anchor="middle">${bad?'!':KL}<\/text><\/g>`:''}<\/g>`}).join('')
 +net.cons.map(c=>{const A=net.devs[c.pc],B=net.devs[c.dev];if(!A||!B)return'';const mx=(A.x+B.x)/2,my=(A.y+B.y)/2,cx=mx+(B.y-A.y)*.15,cy=my-(B.x-A.x)*.15,d_=`M${A.x} ${A.y} Q${cx} ${cy} ${B.x} ${B.y}`;
  return`<g data-l="${c.id}" class="sm-link con"><path class="hit" d="${d_}" fill="none"/><path class="w" d="${d_}" fill="none"/><g class="kb"><circle cx="${(mx+cx)/2}" cy="${(my+cy)/2}" r="9"/><text x="${(mx+cx)/2}" y="${(my+cy)/2+3.6}" text-anchor="middle">C<\/text><\/g><\/g>`}).join('');const PLg=$('#smPL',svg);if(PLg)PLg.innerHTML=TX.join('')}
function subOf(d){if(isR(d)){const L=RTR.names(d).filter(n=>RTR.ifc(d,n).ip);return L.length?`${L[0]} ${RTR.ifc(d,L[0]).ip}${L.length>1?' +'+(L.length-1):''}`:''}if(isSw(d)){const s=Object.entries(d.cfg.run.svi).filter(([,x])=>x.ip);return s.length?`Vlan${s[0][0]} ${s[0][1].ip}${s.length>1?' +'+(s.length-1):''}`:''}const A=ROLES.host.addr(d);return A?`${ip.s(A.a)}/${A.p}`:'sans IP'}
function devSVG(d){const sel=W.id===d.id||(cab&&cab.a===d.id),on=Object.values(d.ports).some(p=>p.st),nm=esc(d.name),w=Math.max(46,d.name.length*7.4+18),sub=subOf(d);
 return`<g data-id="${d.id}" class="sm-dev t-${d.type}${sel?' sel':''}" transform="translate(${d.x},${d.y})"><rect class="hit" x="-40" y="-34" width="80" height="${sub?110:94}" rx="14"/>
  <rect class="tile" x="-32" y="-28" width="64" height="56" rx="17"/><g class="ic">${ICON[d.type]}<\/g><circle class="dot${on?' on':''}" cx="25" cy="-21" r="4.5"/>
  <rect class="pill" x="${-w/2}" y="34" width="${w}" height="21" rx="10.5"/><text class="sm-dl" y="48.5" text-anchor="middle">${nm}<\/text>${sub?`<text class="sm-sub${sub==='sans IP'?' no':''}" y="70" text-anchor="middle">${esc(sub)}<\/text>`:''}${noteLines(d).map((s,i)=>`<text class="sm-note" y="${(sub?88:72)+i*15}" text-anchor="middle">${esc(s)}<\/text>`).join('')}<\/g>`}
/* Note libre sous l'appareil (16/12/2026, « écrire ce que je veux en dessous pour me retrouver ») : 3 lignes de 26 caractères au plus. */
function noteLines(d){const t=String(d.note||'').trim();if(!t)return[];const L=[];t.split(/\n/).forEach(p=>{let r='';p.split(/\s+/).forEach(w=>{if((r+' '+w).trim().length>26){if(r)L.push(r);r=w.slice(0,26)}else r=(r+' '+w).trim()});if(r)L.push(r)});return L.slice(0,3)}
/* Zones dessinées (16/12/2026, « faire des dessins pour séparer les VLAN, les réseaux ») : rectangle en pointillés + nom, sous les appareils.
   On les déplace par le bord ou le nom, on les agrandit par la poignée ronde (coin bas droit), on les renomme en les touchant. Enregistrées avec le projet (net.zones). */
const ZC=[1,2,3,4,5,6,7,8];
const zoneOf=id=>(net.zones||[]).find(z=>z.id===id);
function drawZones(){const G=$('#smZ',svg);if(!G)return;G.innerHTML=(net.zones||[]).map(z=>{const h=vlanHue(z.c||1),col=`hsl(${(((z.c||1)*67)%360)} 70% 55%)`,tw=Math.max(60,String(z.t||'').length*7.6+22);
  return`<g class="sm-z" data-z="${z.id}"><rect class="zf" x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="16" style="stroke:${col};fill:${col}" /><rect class="zhit" data-zm x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="16"/>
   <g data-zm class="zl"><rect x="${z.x+10}" y="${z.y-13}" width="${tw}" height="26" rx="13" style="stroke:${col}"/><text x="${z.x+10+tw/2}" y="${z.y+5}" text-anchor="middle">${esc(z.t||'')}<\/text><\/g>
   <circle class="zr" data-zr cx="${z.x+z.w}" cy="${z.y+z.h}" r="11" style="stroke:${col}"/><path class="zri" d="M${z.x+z.w-4} ${z.y+z.h+4}l8 -8" style="stroke:${col}"/><\/g>`}).join('')}
function addZone(){net.zones=net.zones||[];const c=center(),n=net.zones.length+1;const z={id:'z'+Date.now().toString(36),x:Math.round(c.x-160),y:Math.round(c.y-110),w:320,h:220,t:'Zone '+n,c:ZC[(n-1)%ZC.length]};
  net.zones.push(z);commit();zoneEdit(z.id);toast('Zone ajoutée : déplace-la par son nom ou son bord, agrandis-la par le rond en bas à droite.')}
function zoneEdit(id){const z=zoneOf(id);if(!z)return;const box=$('#smPick');
  box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"><\/div><div class="sm-wh"><strong>▭ Zone<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
   <label class="sm-notebox">Nom de la zone (ex. : VLAN 10 Compta, LAN Siège 192.168.1.0/24, Internet)<input class="sm-zt" value="${esc(z.t||'')}" maxlength="40" spellcheck="false"><\/label>
   <p class="sm-mut" style="margin:8px 0 4px">Couleur<\/p><div class="sm-zcs">${ZC.map(c=>`<button type="button" data-zc="${c}" class="${z.c===c?'on':''}" style="--zc:hsl(${(c*67)%360} 70% 55%)" aria-label="Couleur ${c}">${z.c===c?'✓':''}<\/button>`).join('')}<\/div>
   <div class="sm-row" style="margin-top:12px"><button class="sm-btn sm-go" data-close>OK<\/button><button class="sm-btn sm-danger" data-zdel>🗑 Supprimer la zone<\/button><\/div><\/div>`;
  openOv(box);const inp=$('.sm-zt',box);inp.oninput=()=>{z.t=inp.value.slice(0,40);drawZones()};
  box.onclick=e=>{const t=e.target,c=t.closest('[data-zc]');if(c){z.c=+c.dataset.zc;drawZones();zoneEdit(id);return}
   if(t.closest('[data-zdel]')){net.zones=net.zones.filter(x=>x!==z);closeOv(box);commit();toast('Zone supprimée');return}
   if(t===box||t.closest('[data-close]')){closeOv(box);commit()}}}
function drawDevs(){const D=$('#smD',svg);if(D)D.innerHTML=Object.values(net.devs).map(devSVG).join('')}
function drawVP(){vp.setAttribute('transform',`translate(${V.tx} ${V.ty}) scale(${V.k})`)}
function drawAll(){if(!svg)return;drawZones();drawLinks();drawDevs();drawVP();drawBar();
 $('#smUndo').disabled=hpos<=0;$('#smRedo').disabled=hpos>=hist.length-1;
 const P=ST.p[ST.cur];$('#smPname').textContent=P?P.n:'Projet';
 $('#smEmpty').hidden=Object.keys(net.devs).length>0}
function drawBar(){const n=Object.keys(net.devs).length;$('#smStat').innerHTML=`<span>${n} appareil${n>1?'s':''}<\/span><span>${net.links.length} câble${net.links.length>1?'s':''}<\/span><span>⏱ ${(net.t/1000).toFixed(1).replace('.',',')} s simulées<\/span>`}
function fit(){const st=$('.sm-stage',root),r=st.getBoundingClientRect(),L=Object.values(net.devs);
 if(!L.length){V.k=1;V.tx=r.width/2-300;V.ty=40;drawAll();return}
 const xs=L.map(d=>d.x),ys=L.map(d=>d.y),x0=Math.min(...xs)-70,x1=Math.max(...xs)+70,y0=Math.min(...ys)-60,y1=Math.max(...ys)+95;
 V.k=Math.max(.3,Math.min(1.5,Math.min(r.width/(x1-x0),r.height/(y1-y0))));V.tx=(r.width-(x1-x0)*V.k)/2-x0*V.k;V.ty=(r.height-(y1-y0)*V.k)/2-y0*V.k;drawAll()}
function zoomAt(f,cx,cy){const k=Math.max(.3,Math.min(2.5,V.k*f));const wx=(cx-V.tx)/V.k,wy=(cy-V.ty)/V.k;V.k=k;V.tx=cx-wx*k;V.ty=cy-wy*k;drawLinks();drawVP()}
function center(){const r=$('.sm-stage',root).getBoundingClientRect();return{x:(r.width/2-V.tx)/V.k,y:(r.height/2-V.ty)/V.k}}

/* ---------- ajout, suppression, renommage ---------- */
function nextName(type){const pre=TYPES[type].pre,used=new Set(Object.values(net.devs).map(d=>d.name));let i=1;while(used.has(pre+i))i++;return pre+i}
function freeSpot(c){const L=Object.values(net.devs);for(let r=0;r<2000;r+=45)for(let k=0,n=Math.max(1,Math.round(r/14));k<n;k++){const a=k/n*2*Math.PI,x=c.x+r*Math.cos(a),y=c.y+r*Math.sin(a);if(L.every(d=>Math.abs(d.x-x)>95||Math.abs(d.y-y)>110))return{x:Math.round(x),y:Math.round(y)}}return c}
function addDev(type){const p=freeSpot(center());const d=net.add(type,{name:nextName(type),x:p.x,y:p.y});commit();toast(`${d.name} ajouté : fais-le glisser, puis relie-le avec « Câble ».`);return d}
function delDev(id){const d=net.devs[id];if(!d)return;net.remove(id);delete TERM[id];if(W.id===id)closeWin();commit();toast(`${d.name} supprimé (↶ pour annuler)`)}
function delLink(lid){if(net.cons.some(c=>c.id===lid))net.conUnlink(lid);else net.unlink(lid);commit();drawLinks();toast('Câble retiré (↶ pour annuler)')}
function rename(d,v){if(isIos(d))d.cfg.run.host=v;d.name=v}

/* ---------- modes ---------- */
const CK=[['auto','⚡','Automatique','Le simulateur met le bon câble tout seul (droit, croisé ou série).'],
 ['straight','D','Droit','Entre équipements DIFFÉRENTS : PC–switch, routeur–switch, serveur–switch.'],
 ['cross','X','Croisé','Entre équipements SEMBLABLES : switch–switch, PC–PC, routeur–routeur ; et routeur–PC.'],
 ['serialDCE','S','Série DCE','Entre deux routeurs (ports Se, liaison WAN). Le 1er routeur touché est le côté DCE : il donne l’horloge (clock rate).'],
 ['serialDTE','S','Série DTE','Même câble série, mais le 1er routeur touché est le côté DTE : il suit l’horloge de l’autre.'],
 ['console','C','Console (bleu)','Du port RS232 d’un PC au port Console d’un switch ou d’un routeur : on le configure ensuite avec le « Terminal » du PC.']];
const ckName=k=>(CK.find(x=>x[0]===k)||CK[0])[2].toLowerCase();
function cablePick(){const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🔌 Quel câble ?<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
 <div class="sm-cks">${CK.map(([k,i,n,t])=>`<button class="sm-ck k-${k}${cabKind===k?' on':''}" data-ck="${k}"><span class="ci">${i}<\/span><span><b>${n}<\/b><small>${t}<\/small><\/span><\/button>`).join('')}<\/div>
 <p class="sm-mut">Mémo du cours (Le câblage réseau, p. 11) : <b>droit<\/b> entre équipements différents, <b>croisé<\/b> entre équipements semblables et entre routeur et PC. Un mauvais câble laisse le lien éteint (voyants rouges). <i>Hors cours : beaucoup d’appareils récents s’adaptent seuls (Auto-MDIX).<\/i><\/p><\/div>`;
 openOv(box);box.onclick=e=>{const b=e.target.closest('[data-ck]');if(b){cabKind=b.dataset.ck;closeOv(box);setMode('cable')}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}
function setMode(m){mode=m;cab=null;$$('[data-mode]',root).forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
 const tip=$('#smTip');tip.hidden=m==='select';
 tip.querySelector('span').textContent=m==='cable'?`Câble ${ckName(cabKind)} : touche le 1er appareil.`:m==='delete'?'Supprimer : touche un appareil ou un câble.':'';drawDevs()}
function cableTap(id){const d=net.devs[id];
 if(cabKind==='console'){const T=TYPES[d.type];if(!T.rs232&&!T.ios){toast('Le câble console relie un PC ou un portable (port RS232) au port Console d’un switch ou d’un routeur.');return}
  if(!cab){if(net.conOf(id)){toast(`${d.name} a déjà un câble console.`);return}cab={a:id};$('#smTip span').textContent=`Câble console depuis ${d.name} : touche ${T.ios?'le PC':'le switch ou le routeur'}.`;drawDevs();return}
  if(id===cab.a){toast('Choisis un autre appareil.');return}const A=net.devs[cab.a],r=net.conLink(cab.a,id);cab=null;
  if(r){commit();toast(`Câble console : ${net.devs[r.pc].name} RS232 ↔ ${net.devs[r.dev].name} Console. Ouvre le PC → onglet « Terminal ».`)}
  else toast(TYPES[A.type].ios===TYPES[d.type].ios?'Un câble console relie un PC à un switch ou un routeur (pas deux appareils du même genre).':'Un des deux appareils a déjà un câble console.');
  $('#smTip span').textContent='Câble console : touche le 1er appareil (ou ✕ pour arrêter).';drawDevs();return}
 if(!cab){pickPort(id,p=>{cab={a:id,pa:p,se:p.startsWith('Se')};$('#smTip span').textContent=`Câble depuis ${d.name} ${p} : touche le 2e appareil.`;drawDevs()});return}
 if(id===cab.a){toast('Choisis un autre appareil.');return}
 pickPort(id,p=>{const k=cabKind.startsWith('serial')?'serial':cabKind,r=cabKind==='serialDTE'?net.link(id,p,cab.a,cab.pa,{kind:k}):net.link(cab.a,cab.pa,id,p,{kind:k});if(!r&&cab.se!==p.startsWith('Se')){toast('Un port série (Se) se relie seulement à un autre port série.');return}const A=net.devs[cab.a];cab=null;
  if(r&&!net.cableOk(r)){const g=S.cableFor(A,d,r.a.p);commit();toast(`✗ Mauvais câble : entre ${TYPES[A.type].nom} et ${TYPES[d.type].nom}, il faut un câble ${S.CABLES[g]}. Le lien reste éteint (touche le câble pour corriger).`)}
  else if(r){commit();toast(`Câble ${S.CABLES[r.kind]} : ${A.name} ${cab===null?'':''}${r.a.d===A.id?r.a.p:r.b.p} ↔ ${d.name} ${p}`)}else toast('Impossible : un des deux ports est déjà utilisé.');
  $('#smTip span').textContent='Câble : touche le 1er appareil (ou ✕ pour arrêter).';drawDevs()})}
function pickPort(id,cb){const d=net.devs[id],ports=Object.values(d.ports),req=cabKind.startsWith('serial')?true:cabKind==='straight'||cabKind==='cross'?false:cab&&cab.a!==id?cab.se:null,ok=p=>!p.link&&(req==null||req===p.name.startsWith('Se')),free=ports.filter(ok);
 if(req===true&&!ports.some(p=>p.name.startsWith('Se'))){toast(`${d.name} n’a pas de port série : le câble série relie deux routeurs.`);return}
 if(req===false&&!ports.some(p=>!p.name.startsWith('Se'))){toast('Pas de port Ethernet ici.');return}
 if(cab&&cab.a!==id&&!free.length){toast(cab.se?`${d.name} n’a pas de port série libre : une liaison série relie deux routeurs.`:`${d.name} n’a plus de port libre de ce type.`);return}
 if(!free.length){toast(`${d.name} n'a plus de port libre.`);return}
 if(ports.length===1){cb(free[0].name);return}
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"><\/div><div class="sm-wh">${chip(d.type)}<strong>${esc(d.name)} : quel port ?<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">Fa = FastEthernet (100 Mbit/s), pour les postes. Gi = GigabitEthernet (1 Gbit/s), pour relier switchs et routeurs. Se = port série : relie deux routeurs (liaison WAN) ; le 1er routeur câblé est le côté <b>DCE<\/b> (celui qui donne l’horloge).<\/p>
  <div class="sm-ports">${ports.map(p=>{const o=p.link&&net.peer(id,p.name),od=o&&net.devs[o.d];return`<button ${ok(p)?'':'disabled'} data-p="${p.name}">${p.name}${od?`<small>→ ${esc(od.name)}<\/small>`:''}<\/button>`}).join('')}<\/div><\/div>`;
 openOv(box);box.onclick=e=>{const b=e.target.closest('[data-p]');if(b){closeOv(box);cb(b.dataset.p)}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}
const chip=t=>`<span class="sm-chip t-${t}">${svgIcon(t,26)}<\/span>`;
function openOv(o){o.hidden=false;o.classList.remove('in');void o.offsetWidth;o.classList.add('in')}
function closeOv(o){o.hidden=true}

/* ---------- gestes : souris et doigts ---------- */
function wire(){const st=$('.sm-stage',root),P=new Map();let g=null;
 const loc=e=>{const r=st.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 st.addEventListener('pointerdown',e=>{if(e.button>0||e.target.closest('.sm-zoom,.sm-tip,.sm-labp,.sm-stepp'))return;const p=loc(e);P.set(e.pointerId,p);try{st.setPointerCapture(e.pointerId)}catch(_){}
  if(P.size===2){const[a,b]=[...P.values()];g={pinch:1,d:Math.hypot(a.x-b.x,a.y-b.y)||1,k:V.k,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,tx:V.tx,ty:V.ty};return}
  const t=e.target,pl=t.closest&&t.closest('[data-pl]'),gd=!pl&&t.closest&&t.closest('[data-id]'),gl=!gd&&t.closest&&t.closest('[data-l]');
  const zr=!gd&&t.closest&&t.closest('[data-zr]'),zm=!gd&&!zr&&t.closest&&t.closest('[data-zm]');
  g={x:p.x,y:p.y,id:gd&&gd.dataset.id,lid:gl&&!zm&&!zr&&gl.dataset.l,mv:0,tx:V.tx,ty:V.ty};
  if(zr||zm){const z=zoneOf((zr||zm).closest('[data-z]').dataset.z);if(z)g.z={z,k:zr?'r':'m',ox:z.x,oy:z.y,ow:z.w,oh:z.h}}if(pl&&mode!=='delete'){const PP=ST.p[ST.cur];if(PP){const o=(PP.pl||{})[pl.dataset.pl]||[0,0];g.pl={k:pl.dataset.pl,el:pl,o,x0:+pl.getAttribute('x'),y0:+pl.getAttribute('y')}}}if(g.id){const d=net.devs[g.id];g.ox=d.x;g.oy=d.y}st.classList.add('grab')});
 st.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;const p=loc(e);P.set(e.pointerId,p);
  if(g.pinch){if(P.size<2)return;const[a,b]=[...P.values()],nd=Math.hypot(a.x-b.x,a.y-b.y),k=Math.max(.3,Math.min(2.5,g.k*nd/g.d));
   const wx=(g.cx-g.tx)/g.k,wy=(g.cy-g.ty)/g.k,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;V.k=k;V.tx=mx-wx*k;V.ty=my-wy*k;drawVP();return}
  const dx=p.x-g.x,dy=p.y-g.y;if(!g.mv&&Math.hypot(dx,dy)>(g.pl?3:7))g.mv=1;if(!g.mv)return;
  if(g.pl){g.pl.n=[g.pl.o[0]+dx/V.k,g.pl.o[1]+dy/V.k];g.pl.el.setAttribute('x',g.pl.x0+dx/V.k);g.pl.el.setAttribute('y',g.pl.y0+dy/V.k);return}
  if(g.z){const Z=g.z,z=Z.z;if(Z.k==='r'){z.w=Math.max(90,Math.round(Z.ow+dx/V.k));z.h=Math.max(60,Math.round(Z.oh+dy/V.k))}else{z.x=Math.round(Z.ox+dx/V.k);z.y=Math.round(Z.oy+dy/V.k)}drawZones();return}
  if(g.id&&mode!=='delete'){const d=net.devs[g.id];if(!d)return;d.x=g.ox+dx/V.k;d.y=g.oy+dy/V.k;const n=$(`[data-id="${g.id}"]`,svg);n&&n.setAttribute('transform',`translate(${d.x},${d.y})`);drawLinks()}
  else{V.tx=g.tx+dx;V.ty=g.ty+dy;drawVP()}});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);st.classList.remove('grab');if(!g)return;
  if(g.pinch){if(!P.size){g=null;drawLinks()}return}
  const G=g;g=null;if(G.z){if(G.mv)commit();else if(mode==='delete'){net.zones=net.zones.filter(x=>x!==G.z.z);commit();toast('Zone supprimée')}else zoneEdit(G.z.z.id);return}
  if(G.mv){if(G.pl&&G.pl.n){const PP=ST.p[ST.cur];PP.pl=PP.pl||{};PP.pl[G.pl.k]=G.pl.n.map(Math.round);saveST()}else if(G.id)commit();return}
  if(G.id){if(mode==='cable')cableTap(G.id);else if(mode==='delete')delDev(G.id);else openDev(G.id)}
  else if(G.lid){if(mode==='delete')delLink(G.lid);else linkInfo(G.lid)}};
 st.addEventListener('pointerup',up);st.addEventListener('dblclick',e=>{const pl=e.target.closest&&e.target.closest('[data-pl]'),PP=ST.p[ST.cur];if(pl&&PP&&PP.pl&&PP.pl[pl.dataset.pl]){delete PP.pl[pl.dataset.pl];saveST();drawLinks();toast('Étiquette remise à sa place.')}});st.addEventListener('pointercancel',e=>{P.delete(e.pointerId);if(!P.size)g=null});
 st.addEventListener('wheel',e=>{if(e.target.closest('.sm-labp,.sm-stepp'))return;e.preventDefault();const p=loc(e);zoomAt(e.deltaY<0?1.12:1/1.12,p.x,p.y)},{passive:false})}

function conInfo(c){const A=net.devs[c.pc],B=net.devs[c.dev],box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🔌 Câble console<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
 <p>${esc(A.name)} <b>RS232<\/b><br>↕<br>${esc(B.name)} <b>Console<\/b><\/p><p>Le câble console (bleu, aussi appelé « rollover ») sert à configurer un switch ou un routeur neuf, qui n’a pas encore d’adresse IP. Il ne transporte pas le trafic du réseau.<\/p>
 <p class="sm-mut">Pour l’utiliser : ouvre ${esc(A.name)} → onglet <b>Terminal<\/b>. Tu es alors sur la console de ${esc(B.name)}.<\/p><div class="sm-row"><button class="sm-btn sm-go" data-open>Ouvrir le Terminal de ${esc(A.name)}<\/button><button class="sm-btn sm-danger" data-del>🗑 Retirer ce câble<\/button><\/div><\/div>`;
 openOv(box);box.onclick=e=>{if(e.target.closest('[data-del]')){closeOv(box);delLink(c.id)}else if(e.target.closest('[data-open]')){closeOv(box);openDev(c.pc,'con')}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}
function linkInfo(lid){const cn=net.cons.find(x=>x.id===lid);if(cn){conInfo(cn);return}const l=net.links.find(x=>x.id===lid);if(!l)return;const good=S.cableFor(net.devs[l.a.d],net.devs[l.b.d],l.a.p),bad=l.kind!==good;const A=net.devs[l.a.d],B=net.devs[l.b.d],up=net.cableUp(l),l1=net.linkUp(l),se=l.a.p.startsWith('Se');
 const side=(d,p)=>{const e=endInfo(d,p);return`${esc(d.name)} <b>${S.portLong(p)}<\/b>${se?` <span class="sm-tag">${l.a.d===d.id?'DCE':'DTE'}<\/span>`:e?` <span class="sm-tag">${e.t==='trunk'?'802.1Q':'VLAN '+e.v}<\/span>`:''}`};
 const tr=[endInfo(A,l.a.p),endInfo(B,l.b.p)].some(e=>e&&e.t==='trunk');
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🔌 Câble<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p>${side(A,l.a.p)}<br>↕<br>${side(B,l.b.p)}<\/p>
  <p>Type : <b>câble ${S.CABLES[l.kind]}<\/b>${se?'':l.kind==='straight'?' (pour relier des équipements différents)':' (pour relier des équipements semblables, ou un routeur et un PC)'}.<\/p>
  ${bad?`<p class="sm-dh ko"><span><span class="sm-ko">✗ Mauvais câble.<\/span> Entre ${TYPES[A.type].nom.toLowerCase()} et ${TYPES[B.type].nom.toLowerCase()}, il faut un câble <b>${S.CABLES[good]}<\/b> : ${good==='straight'?'les deux appareils sont différents':'les deux appareils sont du même genre (ou routeur et PC)'}. Avec ce câble, les paires d’émission et de réception ne se font pas face : rien ne passe.<\/span><\/p><div class="sm-row"><button class="sm-btn sm-go" data-fix>Mettre un câble ${S.CABLES[good]}<\/button><\/div>`:''}
  <p>${up?'<span class="sm-ok">✓ Lien actif<\/span> (voyants verts, trait plein) : les trames peuvent passer.':l1&&se?'<span class="sm-ko">✗ Protocole de ligne « down »<\/span> : le câble série est branché, mais il manque l’horloge. Sur '+esc(A.name)+' (côté DCE) : <code>interface '+l.a.p.toLowerCase()+'<\/code> puis <code>clock rate 64000<\/code>.':bad?'<span class="sm-ko">✗ Lien coupé<\/span> (voyants rouges, pointillés) à cause du mauvais câble.':'<span class="sm-ko">✗ Lien coupé<\/span> (voyants rouges, pointillés) : un des deux ports est éteint (shutdown ; les ports d’un routeur sont éteints tant qu’on n’a pas tapé no shutdown).'}<\/p>
  ${se?'<p class="sm-mut">Liaison série : relie deux routeurs à distance (WAN). Le côté DCE fournit l’horloge (clock rate), le côté DTE la suit.<\/p>':''}
  ${[[A,l.a.p],[B,l.b.p]].filter(([d,p])=>up&&stpLed(d,p)).map(([d,p])=>stpLed(d,p)==='blk'?`<p class="sm-dh"><span>◯ <b>STP<\/b> : le port ${p} de ${esc(d.name)} est <b>bloqué<\/b> (rôle Alternate). C’est voulu : il coupe une boucle entre switchs. Si un autre chemin tombe, il prendra le relais. <span class="sm-hc">hors cours<\/span><\/span><\/p>`:`<p class="sm-dh"><span>◐ <b>STP<\/b> : le port ${p} de ${esc(d.name)} attend avant de transmettre (écoute 15 s puis apprentissage 15 s). Avec <code>spanning-tree portfast<\/code> (port vers un PC) ou <code>spanning-tree mode rapid-pvst<\/code>, c’est immédiat. ×10 accélère le temps.<\/span><\/p>`).join('')}
  ${tr?'<p class="sm-mut">Trunk : ce câble transporte plusieurs VLAN ; chaque trame porte l’étiquette de son VLAN (norme 802.1Q), sauf celles du VLAN natif.<\/p>':''}
  <div class="sm-row"><button class="sm-btn sm-danger" data-del>🗑 Retirer ce câble<\/button><\/div><\/div>`;
 openOv(box);box.onclick=e=>{if(e.target.closest('[data-fix]')){net.setKind(lid,good);commit();drawLinks();closeOv(box);toast(`Câble ${S.CABLES[good]} mis : le lien s’allume.`)}else if(e.target.closest('[data-del]')){closeOv(box);delLink(lid)}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}

/* ---------- fenêtre d'un appareil ---------- */
function openDev(id,tab){const d=net.devs[id],host=TYPES[d.type].role==='host';if(W.id!==id)W.tab=null;W.id=id;W.tab=tab||W.tab||(host?'ip':'cli');drawWin();drawDevs()}
function closeWin(){W.id=null;if(root)root.classList.remove('simwin');const w=$('#smWin');if(w){w.hidden=true;w.innerHTML=''}if(svg)drawDevs()}
function drawWin(){const d=net.devs[W.id],w=$('#smWin');if(!d){closeWin();return}const host=TYPES[d.type].role==='host';const fresh=w.hidden;
 const tabs=host?[['ip','Configuration IP'],['cmd','Invite de commandes'],...(TYPES[d.type].rs232?[['con','Terminal']]:[]),...(d.type==='server'?[['svc','Services']]:[])]:isR(d)?[['cli','Terminal'],['ifs','Interfaces'],['rt','Routage'],...(RTR.names(d).some(n=>RTR.ifc(d,n).sb)?[['hsrp','HSRP']]:[]),['mod','Cartes']]:[['cli','Terminal'],['ports','Ports'],['vlan','VLAN'],['stp','STP'],['mac','Table MAC'],...(d.type==='mls'?[['rt','Routage']]:[]),['mod','Modèle']];
 w.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-grab"><\/div><div class="sm-wh">${chip(d.type)}<input class="sm-name" value="${esc(d.name)}" aria-label="Nom de l'appareil (touche pour le changer)" title="Touche pour changer le nom" maxlength="24" spellcheck="false" autocapitalize="off"><span class="sm-pen" aria-hidden="true">✎<\/span>
  <button class="sm-ib" data-help title="Aide" aria-label="Aide">?<\/button><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <label class="sm-notebox">Note sous l’appareil, pour te repérer (facultatif)<textarea class="sm-note-in" maxlength="80" rows="2" placeholder="ex. : VLAN 10 Compta · passerelle .254" spellcheck="false">${esc(d.note||'')}<\/textarea><\/label>
  <div class="sm-tabs" role="tablist">${tabs.map(([k,t])=>`<button data-tab="${k}" role="tab" class="${W.tab===k?'on':''}">${t}<\/button>`).join('')}<\/div>
  <div class="sm-body">${body(d)}<\/div>
  <div class="sm-foot"><span class="sm-mut">${esc(TYPES[d.type].nom)}${d.type==='switch'||d.type==='mls'?' · '+(S.MODELS[d.type][d.cfg.model]||S.MODELS[d.type][S.DEFMODEL[d.type]]).nom+(d.type==='mls'?' (multicouche)':' (niveau 2)'):isR(d)?' · style Cisco 2911':''}<\/span><button class="sm-btn sm-danger" data-deldev>🗑 Supprimer<\/button><\/div><\/div>`;
 if(fresh)openOv(w);else w.hidden=false;root.classList.add('simwin');fitWin();if(fresh&&document.body.classList.contains('simfull'))setTimeout(fit,60);
 const ni=$('.sm-note-in',w);ni.onchange=()=>{d.note=ni.value.trim().slice(0,80);commit()};
 const nm=$('.sm-name',w);nm.onchange=()=>{const v=nm.value.trim().slice(0,24);if(!v||(isIos(d)&&!/^[A-Za-z][A-Za-z0-9-]*$/.test(v))){toast(isIos(d)?'Nom d’un équipement Cisco : une lettre au début, puis lettres, chiffres ou tirets.':'Nom vide.');nm.value=d.name;return}
  if(Object.values(net.devs).some(x=>x.id!==d.id&&x.name.toLowerCase()===v.toLowerCase())){toast('Ce nom est déjà pris.');nm.value=d.name;return}rename(d,v);commit();if(W.tab==='cli')drawWin()};
 w.onclick=e=>{const t=e.target;if(t.closest('[data-close]')||t===w)closeWin();else if(t.closest('[data-help]'))openHelp();else if(t.closest('[data-deldev]'))delDev(d.id);
  else if(t.closest('.sm-tabs [data-tab]')){W.tab=t.closest('[data-tab]').dataset.tab;drawWin()}
  else if(t.closest('[data-refresh]'))drawWin();else if(t.closest('[data-aide]'))openHelp(t.closest('[data-aide]').dataset.aide)};
 if(W.tab==='ip')wireIp(d);if(W.tab==='svc')wireSvc(d);if(W.tab==='mod')wireMod(d);if(W.tab==='cmd'||W.tab==='cli')wireTerm(d);if(W.tab==='con'){const c=net.conOf(d.id);if(c)wireTerm(net.devs[c.dev],d.id)}}
function body(d){
 if(W.tab==='ip'){const c=d.cfg;return`<div class="sm-form">
  <div class="sm-seg" role="radiogroup" aria-label="Mode d’adressage"><button type="button" data-ipm="static" class="${c.dhcp?'':'on'}" aria-pressed="${!c.dhcp}">Statique<\/button><button type="button" data-ipm="dhcp" class="${c.dhcp?'on':''}" aria-pressed="${!!c.dhcp}">DHCP<\/button><\/div>
  ${c.dhcp?dhcpBox(d):[['ip','Adresse IPv4','192.168.1.10'],['mask','Masque de sous-réseau','255.255.255.0'],['gw','Passerelle par défaut','192.168.1.254'],['dns','Serveur DNS','192.168.1.53']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}<\/span><input data-k="${k}" value="${esc(c[k])}" placeholder="${ph}" inputmode="decimal" autocomplete="off" spellcheck="false"><\/label>`).join('')}
  <div id="smVal" class="sm-val">${c.dhcp?'':valMsgs(d).map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}<\/p>`).join('')}<\/div>
  <p class="sm-mut">Adresse MAC de la carte : <code>${S.macWin(d.ports.Fa0.mac)}<\/code>. Les changements s’appliquent dès que tu quittes la case. Masque : tu peux écrire /24.<\/p><\/div>`}
 if(W.tab==='con'){const c=net.conOf(d.id);if(!c)return`<div class="sm-dh"><p><b>Terminal<\/b> = le logiciel du PC qui affiche la console d’un switch ou d’un routeur, à travers un câble console.<\/p><p>Aucun câble console n’est branché sur ${esc(d.name)}. Choisis 🔌 Câble → <b>Console (bleu)<\/b>, touche ${esc(d.name)} puis le switch ou le routeur.<\/p><p class="sm-mut">Réglages utilisés par un vrai terminal : 9600 bauds, 8 bits de données, pas de parité, 1 bit d’arrêt (9600 8N1).<\/p><\/div>`;d=net.devs[c.dev]}
 if(W.tab==='cmd'||W.tab==='cli'||W.tab==='con'){const ios=W.tab!=='cmd',T=term(d);
  return`<div class="sm-term${ios?' ios':''}"><div class="sm-th"><span class="sm-dots"><i><\/i><i><\/i><i><\/i><\/span><span class="sm-tt">${ios?esc(d.name)+' · console':esc(d.name)+' · invite de commandes'}<\/span>${ios?`<button class="sm-mode" id="smMode" type="button"><\/button>`:''}<\/div>
   <div class="sm-out" aria-live="polite"><\/div>
   <div class="sm-in"><span id="smPr"><\/span><input id="smCmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Commande"><\/div><\/div>
  ${ios?'<div class="sm-sugg" id="smSugg"><\/div>':''}
  <div class="sm-keys">${ios?'<button data-k="tab">Tab ⇥<\/button><button data-k="q">?<\/button>':''}<button data-k="up" aria-label="Commande précédente">↑<\/button><button data-k="down" aria-label="Commande suivante">↓<\/button><button data-k="stop">${ios?'Ctrl+C':'Arrêter'}<\/button><button data-k="cls">Effacer<\/button><button data-k="go" class="sm-go">⏎<\/button><\/div>
  <div id="smWhy" class="sm-why" hidden><\/div>
  <p class="sm-mut sm-tnote">${ios?'Abréviations acceptées (conf t, int fa0/1, sh vlan br). <b>?<\/b> = commandes possibles ici, <b>Tab<\/b> = compléter le mot. Réponses du switch en anglais, explications en français dessous.':'Commandes : ipconfig [/all | /release | /renew], ping (adresse ou nom), tracert, nslookup, arp -a, arp -d, cls. Réponses en anglais, comme dans Packet Tracer.'}<\/p>`}
 if(W.tab==='mod')return body2mod(d);if(W.tab==='stp')return body2stp(d);if(W.tab==='hsrp')return body2hsrp(d);
 if(W.tab==='ports'){return`<div class="sm-tabwrap"><table class="sm-tab"><tr><th>Port<\/th><th>État<\/th><th>Mode<\/th><th>Relié à<\/th><\/tr>${Object.values(d.ports).map(p=>{const o=p.link&&net.peer(d.id,p.name),od=o&&net.devs[o.d],x=SW.ifc(d,p.name),tr=SW.eff(net,d,p.name)==='trunk';
   const lk=p.link&&net.linkOf(d.id,p.name),st=x.shut?'<span class="sm-st off">✗ éteint<\/span>':p.st?'<span class="sm-st up">● up<\/span>':lk&&!net.cableOk(lk)?'<span class="sm-st off">✗ mauvais câble<\/span>':p.link?'<span class="sm-st">○ down<\/span>':'<span class="sm-st">○ libre<\/span>';
   return`<tr><td><code>${p.name}<\/code>${x.desc?`<small class="sm-mut"> ${esc(x.desc)}<\/small>`:''}<\/td><td>${st}<\/td><td>${tr?'<span class="sm-tag">trunk<\/span>':`access · VLAN ${x.av}${SW.vlanOk(d,x.av)?'':' <b>(inexistant)<\/b>'}`}<\/td><td>${od?esc(od.name)+' '+o.p:'—'}<\/td><\/tr>`}).join('')}<\/table><\/div>
  <p class="sm-mut">Par défaut, un port est en « dynamic auto » : il devient trunk seulement si le switch d’en face le demande. Règle les ports dans le Terminal.<\/p>`}
 if(W.tab==='vlan'){const V_=d.cfg.vlans;return`<div class="sm-vlans">${Object.keys(V_).map(Number).sort((a,b)=>a-b).map(v=>{const P=Object.keys(d.ports).filter(p=>SW.eff(net,d,p)!=='trunk'&&SW.ifc(d,p).av===v);
   return`<div class="sm-vl"><span class="sm-vn" style="${warm()&&v!==1?'background:'+vlanHue(v):''}">${v}<\/span><div><b>${esc(V_[v].n)}<\/b><small>${P.length?P.join(', '):'aucun port access'}<\/small><\/div><\/div>`}).join('')}<\/div>
  <p class="sm-mut">Créer un VLAN : dans le Terminal, <code>vlan 10<\/code> puis <code>name COMPTA<\/code> (mode configuration). Les VLAN sont gardés même sans sauvegarde (fichier vlan.dat), comme sur un vrai switch.<\/p>`}
 if(W.tab==='svc')return body2svc(d);
 if(W.tab==='ifs'){return`<div class="sm-tabwrap"><table class="sm-tab"><tr><th>Interface<\/th><th>Adresse<\/th><th>État<\/th><th>Relié à<\/th><\/tr>${RTR.names(d).map(n=>{const x=RTR.ifc(d,n),ph=n.split('.')[0],sub=n.includes('.'),o=!sub&&net.peer(d.id,ph),od=o&&net.devs[o.d],up=RTR.up(net,d,n);
   const lk=!sub&&!n.startsWith('Lo')&&net.linkOf(d.id,ph),st=lk&&!net.cableOk(lk)?'<span class="sm-st off">✗ mauvais câble<\/span>':x.shut?'<span class="sm-st off">✗ éteinte<\/span>':up?'<span class="sm-st up">● up<\/span>':net.portUp(d.id,ph)?'<span class="sm-st">◐ protocole down<\/span>':'<span class="sm-st">○ down<\/span>';
   return`<tr><td><code>${sub?'&nbsp;&nbsp;↳ ':''}${n}<\/code>${sub?`<small class="sm-mut"> VLAN ${x.enc?x.enc.v+(x.enc.nat?' natif':''):'?'}<\/small>`:''}${ph.startsWith('Se')&&!sub&&d.ports[ph].link?`<small class="sm-mut"> ${RTR.isDCE(net,d,ph)?'DCE':'DTE'}${x.clock?' · '+x.clock:''}<\/small>`:''}<\/td><td><code>${x.ip?x.ip+'/'+ip.maskP(x.mask):'—'}<\/code><\/td><td>${st}<\/td><td>${od?esc(od.name)+' '+o.p:sub?'':'—'}<\/td><\/tr>`}).join('')}<\/table><\/div>
  <p class="sm-mut">Les interfaces d’un routeur sont <b>éteintes au départ<\/b> : il faut <code>no shutdown<\/code>. Une sous-interface (g0/0.10) sert un VLAN sur un seul câble (router-on-a-stick). Règle tout dans le Terminal.<\/p>`}
 if(W.tab==='rt'){if(!(d.role.routing&&d.role.routing(d)))return`<p>Le routage est désactivé : ce switch multicouche ne fait pas passer les paquets d’un VLAN à l’autre. Dans le Terminal, en configuration : <code>ip routing<\/code>.<\/p>`;
  const T=S.RT.table(net,d).sort((a,b)=>a.n-b.n||a.p-b.p),NOM={C:'connecté',L:'local',S:'statique',R:'RIP',O:'OSPF'};
  return`<p>La <b>table de routage<\/b> : chaque réseau que ${esc(d.name)} sait joindre, et par où. Pour un paquet, il prend la ligne la plus précise (le plus long masque).<\/p>
  <div class="sm-tabwrap"><table class="sm-tab"><tr><th>Type<\/th><th>Réseau<\/th><th>Par<\/th><th>Sortie<\/th><\/tr>${T.map(r=>`<tr><td><b>${r.c}${r.p===0?'*':''}${r.sub?' '+r.sub:''}<\/b> <small class="sm-mut">${NOM[r.c]}<\/small><\/td><td><code>${ip.s(r.n)}/${r.p}<\/code><\/td><td>${r.c==='C'||r.c==='L'?'directement':r.nh!=null?`<code>${ip.s(r.nh)}<\/code>${r.c==='R'?` <small class="sm-mut">${r.m} saut${r.m>1?'s':''}<\/small>`:r.c==='O'?` <small class="sm-mut">coût ${r.m}<\/small>`:''}`:'—'}<\/td><td><code>${r.i.n}<\/code><\/td><\/tr>`).join('')}<\/table><\/div>
  ${T.length?'':'<p class="sm-mut">Table vide : aucune interface n’est active avec une adresse IP.<\/p>'}
  <p class="sm-mut">C = réseau branché sur une interface active · L = adresse du routeur lui-même · S = route statique (ip route) · R = apprise par RIP (distance 120, nombre de sauts) · O = apprise par OSPF (distance 110, coût ; IA = autre zone, E2 = route externe) · * = route par défaut. Comme <code>show ip route<\/code>.<\/p><div class="sm-row"><button class="sm-btn" data-refresh>↻ Actualiser<\/button><button class="sm-btn" data-aide="sroute">Aide : table de routage<\/button><\/div>`}
 if(W.tab==='mac'){const L=SW.table(d,net.t);return`<p>Le switch apprend l’adresse MAC <b>source<\/b> de chaque trame qu’il reçoit, avec le port d’arrivée et le VLAN. Oubliée au bout de 300 s sans trafic.<\/p>
  <div class="sm-tabwrap"><table class="sm-tab"><tr><th>VLAN<\/th><th>Adresse MAC<\/th><th>Port<\/th><th>Appareil<\/th><\/tr>${L.map(e=>{const who=Object.values(net.devs).find(x=>Object.values(x.ports).some(p=>p.mac===e.mac)||x.cpu===e.mac);return`<tr><td>${e.vlan}<\/td><td><code>${e.mac}<\/code><\/td><td><code>${e.port}<\/code><\/td><td>${who?esc(who.name):''}<\/td><\/tr>`}).join('')}<\/table><\/div>
  ${L.length?'':'<p class="sm-mut">Table vide : fais un ping entre deux PC, puis reviens ici.<\/p>'}<div class="sm-row"><button class="sm-btn" data-refresh>↻ Actualiser<\/button><button class="sm-btn" data-aide="mactable">Aide : table MAC<\/button><\/div>`}
 return''}

/* --- configuration IP --- */
const CLS=a=>{const f=a>>>24;return f<128?8:f<192?16:f<224?24:null};
function valMsgs(d){const c=d.cfg,M=[],a=ip.n(c.ip),p=ip.maskP(c.mask),g=ip.n(c.gw);
 if(!c.ip&&!c.mask)return[{k:'warn',m:'Pas encore d’adresse IP : ce poste ne peut pas communiquer.'}];
 if(a!=null&&p!=null){if(p<31&&a===ip.net(a,p))M.push({k:'ko',m:`${c.ip} est l’adresse du <b>réseau<\/b> lui-même : elle ne peut pas être donnée à un appareil.`});
  if(p<31&&a===ip.bcast(a,p))M.push({k:'ko',m:`${c.ip} est l’adresse de <b>diffusion<\/b> du réseau (dernière adresse) : elle ne peut pas être donnée à un appareil.`});
  if(c.gw&&g!=null){if(g===a)M.push({k:'warn',m:'La passerelle est l’adresse du PC lui-même : elle doit être l’adresse du routeur.'});else if(!ip.same(a,g,p))M.push({k:'warn',m:`La passerelle ${c.gw} n’est pas dans le même réseau que le PC (${ip.s(ip.net(a,p))}/${p}) : le PC ne pourra pas la joindre.`})}
  const dup=Object.values(net.devs).find(x=>x.id!==d.id&&x.cfg&&ip.n(x.cfg.ip)===a);if(dup)M.push({k:'ko',m:`${c.ip} est déjà utilisée par ${esc(dup.name)} : deux appareils ne doivent jamais avoir la même adresse.`})}
 return M}
function dhcpBox(d){const h=d.dh,row=(l,v)=>`<div class="sm-kv"><span>${l}<\/span><code>${v||'—'}<\/code><\/div>`;
 if(d.dhc)return`<div class="sm-dh wait"><p>⏳ Le PC demande une adresse : <b>DHCP DISCOVER<\/b> envoyé à tout le réseau…<\/p><\/div>`;
 if(!h)return`<div class="sm-dh"><p>Le PC n’a pas d’adresse.<\/p><button class="sm-btn sm-go" data-renew>↻ Demander une adresse<\/button><\/div>`;
 if(h.apipa)return`<div class="sm-dh ko"><p><span class="sm-ko">✗<\/span> <b>Aucun serveur DHCP n’a répondu.<\/b> Windows s’est donné une adresse automatique <code>${ip.s(h.a)}<\/code> (APIPA, 169.254.x.x) : elle ne permet de parler qu’aux autres postes en 169.254.<\/p>
  <p class="sm-mut">À vérifier : un serveur DHCP dans ce réseau (routeur : <code>ip dhcp pool<\/code> ; machine serveur : onglet Services), ou un agent de relais sur la passerelle (<code>ip helper-address<\/code>) si le serveur est dans un autre réseau. Le câble et le port du switch doivent être actifs.<\/p><button class="sm-btn sm-go" data-renew>↻ Redemander une adresse<\/button><\/div>`;
 const srv=h.srv!=null&&Object.values(net.devs).find(x=>S.L3.ifs(net,x).some(i=>i.a===h.srv));
 return`<div class="sm-dh ok"><p><span class="sm-ok">✓<\/span> Adresse reçue du serveur DHCP${srv?' '+esc(srv.name):''} (<code>${ip.s(h.srv)}<\/code>).<\/p>
  ${row('Adresse IPv4',ip.s(h.a))}${row('Masque',ip.s(ip.pMask(h.p)))}${row('Passerelle',h.gw!=null?ip.s(h.gw):'')}${row('Serveur DNS',h.dns)}${h.dom?row('Domaine',esc(h.dom)):''}
  ${h.gw==null?'<p class="sm-mut">⚠ Le serveur n’a pas donné de passerelle (<code>default-router<\/code> manquant) : le PC ne pourra pas sortir de son réseau.<\/p>':''}
  <div class="sm-row"><button class="sm-btn" data-renew>↻ Renouveler<\/button><button class="sm-btn" data-release>Rendre l’adresse<\/button><\/div><\/div>`}
function watchDhcp(d){let n=0;const iv=setInterval(()=>{if(W.id!==d.id||W.tab!=='ip'||++n>80){clearInterval(iv);return}if(!d.dhc){clearInterval(iv);drawWin();drawDevs()}},250)}
function wireIp(d){const w=$('#smWin');
 $$('[data-ipm]',w).forEach(b=>b.onclick=()=>{const on=b.dataset.ipm==='dhcp';if(on===!!d.cfg.dhcp)return;d.cfg.dhcp=on;d.dh=null;d.dhcpTried=false;d.arp={};commit();drawWin();if(on)watchDhcp(d)});
 const rn=$('[data-renew]',w);if(rn)rn.onclick=()=>{d.dh=null;d.arp={};S.DHCPC.start(net,d);startLoop();drawWin();watchDhcp(d)};
 const rl=$('[data-release]',w);if(rl)rl.onclick=()=>{S.DHCPC.release(net,d);startLoop();drawWin()};$$('.sm-form [data-k]',w).forEach(inp=>{inp.onchange=()=>{const k=inp.dataset.k;let v=inp.value.trim();const c=d.cfg;
  if(k==='mask'){const m=/^\/?(\d{1,2})$/.exec(v);if(m&&+m[1]<=32)v=ip.s(ip.pMask(+m[1]))}
  if(v&&k!=='mask'&&ip.n(v)==null){showVal(d,{k:'ko',m:`« ${esc(v)} » n’est pas une adresse IPv4 valide : il faut 4 nombres de 0 à 255 séparés par des points (ex. 192.168.1.10).`});inp.value=c[k];return}
  if(v&&k==='mask'&&ip.maskP(v)==null){showVal(d,{k:'ko',m:`« ${esc(v)} » n’est pas un masque valide : les bits à 1 doivent être tous à gauche (255.255.255.0, 255.255.255.192… ou /24, /26).`});inp.value=c[k];return}
  c[k]=v;inp.value=v;
  if(k==='ip'&&v&&!c.mask){const p=CLS(ip.n(v));if(p){c.mask=ip.s(ip.pMask(p));$('[data-k="mask"]',w).value=c.mask}}
  d.arp={};commit();showVal(d)}})}
const ROLEFR={Root:['Racine','le chemin le moins cher vers le pont racine'],Desg:['Désigné','transmet vers ce câble'],Altn:['Alternatif','bloqué : coupe la boucle, secours'],Back:['Secours','bloqué']};
const STFR={FWD:'● transmet',BLK:'◯ bloqué',LIS:'◐ écoute',LRN:'◑ apprend'};
function body2stp(d){const R=d.stp||{},T=S.STP.cfg(d),vs=Object.keys(R).sort((a,b)=>a-b);
 const intro=`<p class="sm-mut"><b>Spanning Tree (STP)<\/b> <span class="sm-hc">hors cours<\/span> : quand plusieurs switchs sont reliés en boucle, une trame de diffusion tournerait sans fin (tempête). STP élit un <b>pont racine<\/b> (le switch de plus petite priorité, puis de plus petite adresse MAC), puis bloque les ports en trop. Mode : <b>${T.mode==='rapid-pvst'?'Rapid PVST+':'PVST+'}<\/b> (un arbre par VLAN).<\/p>`;
 if(!vs.length)return intro+'<p>Aucun port relié pour l’instant.<\/p>';
 return intro+vs.map(v=>{const x=R[v],rd=net.devs[x.rootDev],me=x.rootDev===d.id,pr=S.STP.prio(d,+v);
  return`<div class="sm-card sm-stpc"><p><b>VLAN ${v}<\/b> · pont racine : <b>${esc(rd?rd.name:'?')}<\/b> (priorité ${x.root.p})${me?' <span class="sm-ok">✓ c’est ce switch<\/span>':` · coût jusqu’à lui : <b>${x.cost}<\/b> par <b>${x.rp}<\/b>`}<br><span class="sm-mut">Priorité de ce switch : ${pr} + ${v} (n° de VLAN) = ${pr+ +v}. Pour en faire la racine : <code>spanning-tree vlan ${v} root primary<\/code>.<\/span><\/p>
   <div class="sm-tabwrap"><table class="sm-tab"><tr><th>Port<\/th><th>Rôle<\/th><th>État<\/th><th>Coût<\/th><th>Relié à<\/th><\/tr>${Object.entries(x.ports).map(([p,P])=>{const o=net.peer(d.id,p),od=o&&net.devs[o.d],st=S.STP.st(d,p,+v);
    return`<tr><td><b>${p}<\/b>${P.edge?' <small>portfast<\/small>':''}<\/td><td>${ROLEFR[P.role][0]}<br><small class="sm-mut">${ROLEFR[P.role][1]}<\/small><\/td><td class="${st==='FWD'?'sm-ok':st==='BLK'?'sm-ko':''}">${STFR[st]}<\/td><td>${P.cost}<\/td><td>${od?esc(od.name)+' '+o.p:''}<\/td><\/tr>`}).join('')}<\/table><\/div><\/div>`}).join('')+
 `<p class="sm-mut">Coût d’un port : 19 en FastEthernet (100 Mbit/s), 4 en GigabitEthernet (1 Gbit/s). Un port neuf attend 30 s (écoute 15 s, apprentissage 15 s) avant de transmettre, sauf <code>spanning-tree portfast<\/code> (port vers un PC) ou <code>rapid-pvst<\/code>. Dans le Terminal : <code>show spanning-tree<\/code>.<\/p>`}

/* ---------- cartes d'un routeur, modèle d'un switch ---------- */
const MODP=new Map();
function body2mod(d){const unsaved=S.cfgChanged&&S.cfgChanged(d);
 if(isR(d)){const M=MODP.get(d.id)||Object.assign({},S.modsOf(d.cfg)),cur=S.modsOf(d.cfg),diff=[0,1,2,3].some(s=>(M[s]||'')!==(cur[s]||''));
  return`<p class="sm-mut">Routeur de type Cisco 2911 : 3 ports GigabitEthernet intégrés (Gi0/0, Gi0/1, Gi0/2) et 4 emplacements pour des cartes d’interface (HWIC). Les ports d’une carte s’appellent <b>0/emplacement/port<\/b> : une carte 2 ports série dans l’emplacement 1 donne Se0/1/0 et Se0/1/1.<\/p>
  <div class="md-slots">${[0,1,2,3].map(s=>{const m=M[s]||'';return`<div class="md-slot${m?' on':''}"><b>Emplacement ${s}<\/b><select data-slot="${s}" aria-label="Carte de l’emplacement ${s}"><option value="">— vide —<\/option>${Object.keys(S.MODS).map(k=>`<option value="${k}"${k===m?' selected':''}>${k} · ${S.MODS[k].nom}<\/option>`).join('')}<\/select><small>${m?S.MODS[m].ports(s).join(', '):'aucun port'}<\/small><\/div>`}).join('')}<\/div>
  <div class="md-warn">⏻ Sur un vrai 2911, on ne branche pas une carte routeur allumé : on l’éteint, on change la carte, on le rallume. Le simulateur fait pareil : le routeur redémarre${unsaved?' et <b>ta configuration non sauvegardée sera perdue<\/b> (fais d’abord <code>copy running-config startup-config<\/code>)':' (ta configuration sauvegardée sera rechargée)'}. Débranche d’abord les câbles des ports que tu retires.<\/div>
  <div class="sm-row"><button class="sm-btn sm-go" data-mapply${diff?'':' disabled'}>⏻ Éteindre, changer les cartes, rallumer<\/button>${diff?'<button class="sm-btn" data-mcancel>Annuler<\/button>':''}<\/div>
  <p class="sm-mut">Vérifier dans le terminal : <code>show inventory<\/code> (cartes branchées), <code>show ip interface brief<\/code> (nouveaux ports).<\/p>`}
 const T=S.MODELS[d.type],cm=d.cfg.model||S.DEFMODEL[d.type],sel=MODP.get(d.id)||cm;
 return`<p class="sm-mut">Un switch Catalyst ${d.type==='mls'?'3560':'2960'} a des <b>ports fixes<\/b> : on ne peut pas lui ajouter de ports. Pour en avoir plus, on installe le modèle avec plus de ports. Ici, le simulateur garde ta configuration (comme si tu la recopiais sur le nouveau switch).<\/p>
  <div class="md-slots">${Object.entries(T).map(([k,m])=>{const fa=m.ports.filter(p=>p.startsWith('Fa')).length,gi=m.ports.length-fa;return`<label class="md-slot${k===sel?' on':''}"><input type="radio" name="mdl" value="${k}"${k===sel?' checked':''}><b>${m.nom}<\/b><small>${m.pid} · ${fa} ports FastEthernet (Fa0/1 à Fa0/${fa}) + ${gi} ports GigabitEthernet (Gi0/1 à Gi0/${gi})${k===cm?' · installé':''}<\/small><\/label>`}).join('')}<\/div>
  <div class="sm-row"><button class="sm-btn sm-go" data-mapply${sel!==cm?'':' disabled'}>Installer ce modèle<\/button><\/div>`}
function wireMod(d){const w=$('#smWin');
 w.querySelectorAll('[data-slot]').forEach(x=>x.onchange=()=>{const M=MODP.get(d.id)||Object.assign({},S.modsOf(d.cfg));if(x.value)M[x.dataset.slot]=x.value;else delete M[x.dataset.slot];MODP.set(d.id,M);drawWin()});
 w.querySelectorAll('input[name="mdl"]').forEach(x=>x.onchange=()=>{MODP.set(d.id,x.value);drawWin()});
 const c=$('[data-mcancel]',w);if(c)c.onclick=()=>{MODP.delete(d.id);drawWin()};
 const a=$('[data-mapply]',w);if(a)a.onclick=()=>{const v=MODP.get(d.id);if(v==null)return;const r=net.setHw(d.id,isR(d)?{mods:v}:{model:v});
  if(r.err==='cable'){toast('Débranche d’abord le câble de '+r.ports.join(', ')+'.');return}
  MODP.delete(d.id);if(TERM[d.id])delete TERM[d.id];commit();startLoop();drawWin();toast(isR(d)?'Cartes changées : le routeur redémarre.':'Nouveau modèle installé.')}}
function body2hsrp(d){const H=d.hsrp||{},L=Object.values(H);
 const intro=`<p class="sm-mut"><b>HSRP<\/b> <span class="sm-hc">hors cours<\/span> : deux routeurs (ou plus) se partagent une <b>adresse IP virtuelle<\/b>, donnée comme passerelle aux PC. Un seul routeur est <b>actif<\/b> (il répond pour l’adresse virtuelle, avec la MAC 0000.0c07.acXX) ; le <b>Standby<\/b> prend le relais s’il n’entend plus l’actif pendant 10 s. La priorité la plus haute gagne (100 par défaut) ; <code>preempt<\/code> permet de reprendre la main.<\/p>`;
 if(!L.length)return intro+'<p>Aucun groupe actif pour l’instant (interface éteinte ou sans adresse ?).<\/p>';
 const SF={Active:'● Active (c’est la passerelle)',Standby:'◑ Standby (secours)',Speak:'◐ Speak (élection en cours)',Listen:'○ Listen (écoute)',Init:'✗ Init (interface coupée)'};
 return intro+`<div class="sm-tabwrap"><table class="sm-tab"><tr><th>Interface<\/th><th>Groupe<\/th><th>Adresse virtuelle<\/th><th>Priorité<\/th><th>État<\/th><\/tr>${L.map(x=>{const c=S.HSRP.c(d,x)||{},v=S.HSRP.vip(d,x);
  return`<tr><td><b>${x.n}<\/b><\/td><td>${x.g}<\/td><td>${v!=null?ip.s(v):'?'}<\/td><td>${S.HSRP.pri(d,x)}${c.pre?' · preempt':''}<\/td><td class="${x.st==='Active'?'sm-ok':x.st==='Init'?'sm-ko':''}">${SF[x.st]||x.st}<\/td><\/tr>`}).join('')}<\/table><\/div>
  <p class="sm-mut">Dans le Terminal : <code>show standby brief<\/code>. L’élection prend une vingtaine de secondes (écoute, puis Speak, puis Standby → Active) : ×10 accélère le temps.<\/p>`}
function body2svc(d){const v=d.cfg.svc,D=v.dhcp,N_=v.dns,sw=(k,on)=>`<label class="sm-sw"><input type="checkbox" data-svc="${k}" ${on?'checked':''}><span>${on?'Activé':'Désactivé'}<\/span><\/label>`;
 const L=Object.entries(d.leases||{});
 return`<section class="sm-svc"><h4>🔢 Service DHCP ${sw('dhcp',D.on)}<\/h4><p class="sm-mut">Donne automatiquement une adresse aux PC réglés en DHCP : ceux de son réseau, ou ceux d’autres réseaux grâce à un agent de relais (<code>ip helper-address<\/code> sur leur passerelle).<\/p>
  <div class="sm-tabwrap"><table class="sm-tab"><tr><th>Pool<\/th><th>1re adresse<\/th><th>Masque<\/th><th>Passerelle<\/th><th>DNS<\/th><th>Nombre<\/th><th><\/th><\/tr>${D.pools.map((p,i)=>`<tr><td><b>${esc(p.name)}<\/b><\/td><td><code>${esc(p.start)}<\/code><\/td><td><code>${esc(p.mask)}<\/code><\/td><td><code>${esc(p.gw||'—')}<\/code><\/td><td><code>${esc(p.dns||'—')}<\/code><\/td><td>${p.max}<\/td><td><button class="sm-lnk" data-pdel="${i}" aria-label="Supprimer le pool">🗑<\/button><\/td><\/tr>`).join('')||'<tr><td colspan="7" class="sm-mut">Aucun pool : ajoute-en un ci-dessous.<\/td><\/tr>'}<\/table><\/div>
  <div class="sm-grid">${[['pn','Nom du pool','LAN1'],['ps','Première adresse','192.168.1.100'],['pm','Masque','255.255.255.0'],['pg','Passerelle','192.168.1.1'],['pd','Serveur DNS','192.168.1.50'],['px','Nombre d’adresses','50']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}<\/span><input data-f="${k}" placeholder="${ph}" autocomplete="off" spellcheck="false"><\/label>`).join('')}<\/div>
  <div class="sm-row"><button class="sm-btn sm-go" data-padd>＋ Ajouter le pool<\/button><\/div>
  ${L.length?`<p class="sm-mut">Adresses déjà données (baux) : ${L.map(([a,l])=>`<code>${ip.s(+a)}<\/code> → ${l.mac}`).join(' · ')}<\/p>`:''}<\/section>
 <section class="sm-svc"><h4>📖 Service DNS ${sw('dns',N_.on)}<\/h4><p class="sm-mut">Traduit un nom (ex. www.tssr.lan) en adresse IP. Les PC doivent avoir l’adresse de ce serveur comme « Serveur DNS ».<\/p>
  <div class="sm-tabwrap"><table class="sm-tab"><tr><th>Nom<\/th><th>Adresse IP<\/th><th><\/th><\/tr>${N_.recs.map((r,i)=>`<tr><td><code>${esc(r.n)}<\/code><\/td><td><code>${esc(r.a)}<\/code><\/td><td><button class="sm-lnk" data-rdel="${i}" aria-label="Supprimer">🗑<\/button><\/td><\/tr>`).join('')||'<tr><td colspan="3" class="sm-mut">Aucun nom enregistré.<\/td><\/tr>'}<\/table><\/div>
  <div class="sm-grid">${[['rn','Nom','www.tssr.lan'],['ra','Adresse IP','192.168.1.50']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}<\/span><input data-f="${k}" placeholder="${ph}" autocomplete="off" spellcheck="false"><\/label>`).join('')}<\/div>
  <div class="sm-row"><button class="sm-btn sm-go" data-radd>＋ Ajouter le nom<\/button><\/div><\/section>`}
function wireSvc(d){const w=$('#smWin'),v=d.cfg.svc,g=k=>{const e=$(`[data-f="${k}"]`,w);return e?e.value.trim():''};
 $$('[data-svc]',w).forEach(c=>c.onchange=()=>{v[c.dataset.svc].on=c.checked;commit();drawWin()});
 const pa=$('[data-padd]',w);if(pa)pa.onclick=()=>{const p={name:g('pn')||'serverPool',start:g('ps'),mask:g('pm'),gw:g('pg'),dns:g('pd'),max:+(g('px')||50)};
  if(/^\/?\d{1,2}$/.test(p.mask)&&+p.mask.replace('/','')<=32)p.mask=ip.s(ip.pMask(+p.mask.replace('/','')));
  if(ip.n(p.start)==null){toast('Première adresse : 4 nombres de 0 à 255 (ex. 192.168.1.100).');return}if(ip.maskP(p.mask)==null){toast('Masque invalide (ex. 255.255.255.0 ou /24).');return}
  if(p.gw&&ip.n(p.gw)==null){toast('Passerelle : adresse IPv4 invalide.');return}if(p.dns&&ip.n(p.dns)==null){toast('Serveur DNS : adresse IPv4 invalide.');return}
  if(!(p.max>=1&&p.max<=1000)){toast('Nombre d’adresses : de 1 à 1000.');return}if(v.dhcp.pools.some(x=>x.name.toLowerCase()===p.name.toLowerCase())){toast('Ce nom de pool existe déjà.');return}
  if(p.gw&&!ip.same(ip.n(p.gw),ip.n(p.start),ip.maskP(p.mask)))toast('⚠ La passerelle n’est pas dans le réseau du pool : les PC ne pourront pas la joindre.');
  v.dhcp.pools.push(p);commit();drawWin()};
 $$('[data-pdel]',w).forEach(b=>b.onclick=()=>{v.dhcp.pools.splice(+b.dataset.pdel,1);commit();drawWin()});
 const ra=$('[data-radd]',w);if(ra)ra.onclick=()=>{const n=g('rn'),a=g('ra');if(!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/i.test(n)){toast('Nom invalide : lettres, chiffres, tirets et points (ex. www.tssr.lan).');return}
  if(ip.n(a)==null){toast('Adresse IPv4 invalide.');return}const o=v.dns.recs.find(r=>r.n.toLowerCase()===n.toLowerCase());if(o)o.a=a;else v.dns.recs.push({n,a});commit();drawWin()};
 $$('[data-rdel]',w).forEach(b=>b.onclick=()=>{v.dns.recs.splice(+b.dataset.rdel,1);commit();drawWin()})}
function showVal(d,extra){const v=$('#smVal');if(!v)return;const L=(extra?[extra]:[]).concat(valMsgs(d));v.innerHTML=L.map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}<\/p>`).join('')}

/* --- terminaux (PC et IOS) --- */
function term(d){const id=d.id;if(!TERM[id]){TERM[id]={out:isIos(d)?['',isR(d)?'Simulated IOS · Cisco 2911 router (simulation)':d.type==='mls'?'Simulated IOS · Catalyst 3560 (simulation)':'Simulated IOS · Catalyst 2960 (simulation)','','Press RETURN to get started!']:['Packet Simulator PC Command Line 1.0'],h:[],hi:0,busy:false,tok:0,why:'',ask:null}}return TERM[id]}
function lineCls(s){if(/^\s*\^$/.test(s)||/^% (Invalid|Incomplete|Ambiguous|Unknown|Unrecognized|Bad|Access|Please|Default|Login)/.test(s)||/^Bad mask/.test(s))return'e';if(/^%(LINK|LINEPROTO|SYS)/.test(s))return's';if(/^[\w-]+(\(config[\w-]*\))?[>#]/.test(s)||/^C:\\>/.test(s))return'c';if(/^[!.]+$/.test(s))return'p';if(/^% /.test(s)||/^%Warning/.test(s))return'w';return''}
function renderOut(T){return T.out.map(s=>{const c=lineCls(s);if(c==='c'){const m=/^([\w-]+(?:\([\w-]+\))?[>#]|C:\\>)(.*)$/.exec(s);if(m)return`<span class="c">${esc(m[1])}<\/span><span class="u">${esc(m[2])}<\/span>`}return c?`<span class="${c}">${esc(s)}<\/span>`:esc(s)}).join('\n')}
const sugg=(d,m)=>isR(d)?({priv:['configure terminal','show ip interface brief','show ip route','show running-config','show ip protocols','show controllers serial 0/0/0','show ip ospf neighbor','show ip dhcp binding','show standby brief','copy running-config startup-config'],config:['hostname ','interface g0/0','interface g0/0.10','interface s0/0/0','interface loopback 0','ip route ','router rip','router ospf 1','ip dhcp excluded-address ','ip dhcp pool ','no ip domain-lookup','enable secret ','end']}[m]||SUGG[m]||[]):d.type==='mls'&&m==='config'?['ip routing','vlan 10','interface vlan 10','interface fa0/1','ip route ','router ospf 1','router rip','ip dhcp pool ','hostname ','end']:d.type==='mls'&&m==='priv'?['configure terminal','show ip route','show vlan brief','show ip interface brief','show running-config','copy running-config startup-config']:(SUGG[m]||[]);
const SUGG={off:[],user:['enable','show ?','ping '],priv:['configure terminal','show running-config','show vlan brief','show ip interface brief','show interfaces trunk','show spanning-tree','show mac address-table','copy running-config startup-config','disable'],
 config:['hostname ','vlan 10','interface fa0/1','interface range fa0/1 - 5','interface vlan 1','ip default-gateway ','no ip domain-lookup','enable secret ','line console 0','spanning-tree vlan 1 root primary','end'],
 if:['switchport mode access','switchport access vlan 10','switchport mode trunk','switchport trunk native vlan ','switchport trunk allowed vlan ','spanning-tree portfast','description ','shutdown','no shutdown','exit'],
 rif:['ip address ','no shutdown','clock rate 64000','ip helper-address ','ip ospf cost ','standby 1 ip ','standby 1 priority 110','standby 1 preempt','description ','exit'],subif:['encapsulation dot1Q 10','ip address ','ip helper-address ','standby 1 ip ','exit'],
 ospf:['router-id 1.1.1.1','network ','passive-interface g0/0','default-information originate','exit'],dhcp:['network ','default-router ','dns-server ','domain-name ','exit'],router:['version 2','network ','no auto-summary','passive-interface g0/0','default-information originate','exit'],
 range:['switchport mode access','switchport access vlan 10','shutdown','no shutdown','exit'],svi:['ip address 192.168.1.250 255.255.255.0','no shutdown','exit'],vlan:['name ','exit'],line:['password ','login','logging synchronous','exit']};
function wireTerm(d,own){own=own||d.id;const w=$('#smWin'),T=term(d),ios=isIos(d),inp=$('#smCmd',w),out=$('.sm-out',w);
 const ctx={net,d,out:(s,same)=>{if(T.tok!==ctx.tok)return;String(s).split('\n').forEach((x,i)=>{if(same&&i===0&&T.out.length)T.out[T.out.length-1]+=x;else T.out.push(x)});if(T.out.length>600)T.out.splice(0,T.out.length-600);redraw()},
  ask:(p,cb,o)=>{T.ask={p,cb,pw:o&&o.pw}},coach:h=>{T.why=h;redraw()},changed:()=>{commit();const n=$('#smWin .sm-name');if(n&&document.activeElement!==n)n.value=d.name},
  busy:(b,info)=>{T.busy=b;if(!b&&info&&info.ping)T.why=pingWhyIos(d,info.ping);redraw();if(!b)focusIn()},tok:T.tok};
 const focusIn=()=>{const i=$('#smCmd');if(i&&!T.busy)i.focus({preventScroll:true})};
 const redraw=()=>{const o=$('#smWin .sm-out');if(!o||W.id!==own)return;o.innerHTML=renderOut(T);o.scrollTop=o.scrollHeight;const i=$('#smCmd'),pr=$('#smPr');
  const rp=!ios&&S.REMOTE&&S.REMOTE.on(d)?S.REMOTE.prompt(net,d):null;if(pr)pr.textContent=T.ask?T.ask.p:ios?IOS.prompt(d):rp!=null?rp:'C:\\>';if(i){i.disabled=T.busy;i.type=(T.ask&&T.ask.pw)||(rp!=null&&S.REMOTE.pw(d))?'password':'text'}
  const y=$('#smWhy');if(y){y.hidden=!T.why;y.innerHTML=T.why?`<span class="sm-why-h">💬 En français<\/span>${T.why}`:'';y.onclick=e=>{const b=e.target.closest('[data-whyp]');if(b)openWhy(d.id,b.dataset.whyp)}}
  if(ios){const st=IOS.state(d),m=$('#smMode');if(m){m.textContent=({off:'⏻ veille',user:'› utilisateur',priv:'# privilégié',config:'⚙ config',if:'⚙ interface',range:'⚙ plage',svi:'⚙ interface VLAN',vlan:'⚙ VLAN',line:'⚙ ligne'})[st.mode];m.title=st.nom+' — touche pour l’explication';m.dataset.m=st.mode}
   const sg=$('#smSugg');if(sg){const L=T.ask?[]:sugg(d,st.mode);sg.innerHTML=L.map(x=>`<button data-s="${esc(x)}">${esc(x.trim())}<\/button>`).join('')}}};
 ctx.redraw=redraw;
 const flushCon=()=>{if(d.con&&d.con.length&&!T.busy){T.out.push(...d.con.splice(0));redraw()}};T.flush=flushCon;
 const go=()=>{const line=inp.value;inp.value='';if(T.busy)return;ctx.tok=T.tok;
  if(T.ask){const a=T.ask;T.ask=null;T.out.push(a.p+(a.pw?'':' '+line).replace(/^ /,a.p.endsWith(' ')?'':' ').replace(/^\s$/,''));a.cb(line.trim());redraw();return}
  if(ios){T.out.push(IOS.prompt(d)+line);if(line.trim()){T.h.push(line);if(T.h.length>50)T.h.shift()}T.hi=T.h.length;
   const r=IOS.exec(ctx,line)||{};if(r.err)try{window.TSSRFatLab&&window.TSSRFatLab()}catch(_){}if(!T.busy)T.why=r.fr?(r.ok?'<span class="sm-ok">✓<\/span> ':'<span class="sm-ko">✗<\/span> ')+r.fr:(r.ok?'':T.why);if(r.ok&&!line.trim())T.why='';flushCon();redraw();return}
  const rem=S.REMOTE&&S.REMOTE.on(d),rpw=rem&&S.REMOTE.pw(d);T.out.push((rem?S.REMOTE.prompt(net,d):'C:\\>')+(rpw?'':line));if(line.trim()&&!rpw){T.h.push(line);if(T.h.length>50)T.h.shift()}T.hi=T.h.length;
  if(rem){T.busy=true;const tok=++T.tok;ctx.tok=tok;T.why='';Cmd.run(net,d,line,txt=>{if(T.tok!==tok)return;T.out.push(...String(txt).split('\n'));if(T.out.length>600)T.out.splice(0,T.out.length-600);redraw()},()=>{if(T.tok!==tok)return;T.busy=false;if(!S.REMOTE.on(d))T.why='Session à distance fermée : tu es revenu sur l’invite du PC.';commit();redraw();focusIn()});return}
  if(!line.trim()){redraw();return}T.busy=true;const tok=++T.tok;ctx.tok=tok;T.why='';const buf=[];
  Cmd.run(net,d,line,txt=>{if(T.tok!==tok)return;if(txt==='\f'){T.out=[];return}T.out.push(...String(txt).split('\n'));buf.push(txt);if(T.out.length>600)T.out.splice(0,T.out.length-600);redraw()},
   ()=>{if(T.tok!==tok)return;T.busy=false;T.out.push('');T.why=why(d,line,buf.join('\n'));{const m=/^\s*(ping|tracert)\s+(?:-\S+\s+)*(\S+)/i.exec(line),o=buf.join('\n');if(m&&S.WHY&&!/\(0% loss\)|Trace complete/i.test(o))T.why=(T.why||'')+`<p><button class="sm-btn sm-go" data-whyp="${esc(m[2])}">🤔 Pourquoi ce ping échoue ? (saut par saut)<\/button><\/p>`}redraw();focusIn()})};
 const help=()=>{if(!ios||T.ask)return;const line=inp.value;const r=IOS.help(ctx,line);T.out.push(IOS.prompt(d)+line+'?',...r.lines);
  T.why=r.fr.length?`Ce que tu peux taper ici :<table class="sm-qt">${r.fr.map(([k,f])=>`<tr><td><code>${esc(k)}<\/code><\/td><td>${f||''}<\/td><\/tr>`).join('')}<\/table>`:(r.err?'Le début de la ligne contient déjà une erreur (repère ^).':'Aucune commande ne commence par ces lettres ici.');redraw();focusIn()};
 const tab=()=>{if(!ios||T.ask)return;const v=IOS.complete(ctx,inp.value);if(v!==inp.value)inp.value=v;focusIn()};
 const hist1=s=>{if(!T.h.length)return;T.hi=Math.max(0,Math.min(T.h.length,T.hi+s));inp.value=T.h[T.hi]||'';setTimeout(()=>inp.setSelectionRange(inp.value.length,inp.value.length),0)};
 const stop=()=>{if(T.ask){T.ask=null;T.out.push('^C');redraw();return}if(!T.busy){if(ios&&IOS.state(d).mode!=='off'&&IOS.state(d).mode!=='user'&&IOS.state(d).mode!=='priv'){d.cli.mode='priv';d.cli.ifs=null;T.out.push(IOS.prompt(d).replace('#','')+'#^Z','%SYS-5-CONFIG_I: Configured from console by console');redraw()}return}
  T.tok++;T.busy=false;T.out.push('^C','');redraw()};
 inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}else if(e.key==='ArrowUp'){e.preventDefault();hist1(-1)}else if(e.key==='ArrowDown'){e.preventDefault();hist1(1)}
  else if(e.key==='Tab'){e.preventDefault();tab()}else if(e.key==='?'&&ios&&!T.ask){e.preventDefault();help()}else if((e.key==='c'||e.key==='z')&&e.ctrlKey){e.preventDefault();stop()}};
 inp.oninput=()=>{if(ios&&!T.ask&&inp.value.includes('?')){inp.value=inp.value.replace(/\?/g,'');help()}};
 $('.sm-keys',w).onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='up')hist1(-1);else if(k==='down')hist1(1);else if(k==='stop')stop();else if(k==='cls'){T.out=[];T.why='';redraw()}else if(k==='go')go();else if(k==='tab')tab();else if(k==='q')help();inp.focus({preventScroll:true})};
 const sg=$('#smSugg',w);if(sg)sg.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s;if(s.endsWith('?')){inp.value=s.slice(0,-1);help();return}inp.value=s;inp.focus({preventScroll:true});inp.setSelectionRange(s.length,s.length)};
 const m=$('#smMode',w);if(m)m.onclick=()=>{const st=IOS.state(d);T.why=`<b>${st.nom}<\/b> (invite <code>${esc(IOS.prompt(d)||'—')}<\/code>) : ${st.fr}`;redraw()};
 $('.sm-term',w).onclick=e=>{if(!getSelection().toString()&&!e.target.closest('button'))inp.focus({preventScroll:true})};
 flushCon();redraw();if(matchMedia('(pointer:fine)').matches)inp.focus({preventScroll:true})}
function pingWhyIos(d,p){const nm=isR(d)?'le routeur':'le switch';if(p.ok===5)return`<span class="sm-ok">✓<\/span> 5 réponses sur 5 : ${nm} joint cette adresse.`;
 if(p.u)return`<span class="sm-ko">✗<\/span> « U » = <i>unreachable<\/i> : un routeur sur le chemin a répondu qu’il n’a <b>aucune route<\/b> vers ${p.dst}. Ajoute une route (statique ou RIP) et vérifie avec <code>show ip route<\/code>.`;
 if(isR(d)&&p.ok===0){const r=S.RT.lookup(net,d,ip.n(p.dst));if(r.err)return`<span class="sm-ko">✗<\/span> ${esc(d.name)} n’a pas de route vers ${p.dst} (<code>show ip route<\/code>) : il jette les paquets. Ajoute une route statique ou configure RIP.`;return`<span class="sm-ko">✗<\/span> Le paquet part par ${r.i.n}, mais rien ne revient. Vérifie l’appareil d’en face (allumé, adresse) et le <b>retour<\/b> : l’autre côté doit aussi avoir une route vers ce réseau.`}
 if(p.ok===4||p.ok===3)return`<span class="sm-ok">✓<\/span> ${p.ok} sur 5 : c’est normal ! Chaque premier « . » est le temps d’une demande ARP (${nm} ou un routeur sur le chemin cherche une adresse MAC) : un équipement Cisco jette le paquet pendant ce temps. Refais le ping : 5 sur 5.`;
 if(p.ok>0)return'<span class="sm-ok">✓<\/span> Une partie des réponses est revenue.';
 const A=S.L3.ifs(net,d);if(!A.length)return'<span class="sm-ko">✗<\/span> Le switch n’a pas d’adresse IP : il en faut une sur une interface VLAN (<code>interface vlan 1<\/code>, <code>ip address …<\/code>, <code>no shutdown<\/code>).';
 if(!A.some(i=>i.up))return'<span class="sm-ko">✗<\/span> L’interface VLAN du switch est « down » : elle doit être allumée (<code>no shutdown<\/code>) et au moins un port actif doit être dans ce VLAN.';
 return'<span class="sm-ko">✗<\/span> Aucune réponse : vérifie que l’appareil visé est dans le même VLAN et le même réseau, ou que <code>ip default-gateway<\/code> est réglée pour un autre réseau.'}
/* explication en français sous le résultat d'une commande de PC */
function why(d,line,out){const t=line.trim().toLowerCase().split(/\s+/),c=t[0],H=ROLES.host,A=H.addr(d);
 const help=k=>` <button class="sm-lnk" data-aide="${k}">Aide<\/button>`;
 {const lk=net.linkOf(d.id,'Fa0');if(lk&&!net.cableOk(lk)&&(c==='ping'||c==='tracert'||c==='ipconfig')){const o=net.peer(d.id,'Fa0'),D=net.devs[o.d],g=S.cableFor(d,D,'Fa0');return`<span class="sm-ko">✗<\/span> <b>Mauvais câble<\/b> entre ${esc(d.name)} et ${esc(D.name)} : c’est un câble ${S.CABLES[lk.kind]}, il faut un câble <b>${S.CABLES[g]}<\/b> (${g==='straight'?'équipements différents':'équipements semblables, ou routeur–PC'}). Le lien est éteint. Touche le câble sur la carte pour le changer.`}}
 if(c==='ipconfig'&&/unable to contact your DHCP server/.test(out))return`<span class="sm-ko">✗<\/span> Aucun serveur DHCP n’a répondu : le PC prend une adresse <b>APIPA<\/b> (169.254.x.x). Il faut un serveur DHCP dans ce réseau (routeur : <code>ip dhcp pool<\/code>) ou un agent de relais sur la passerelle (<code>ip helper-address<\/code>).`+help('dhcp');
 if(c==='ipconfig'&&/\/renew/.test(line)&&/IPv4 Address/.test(out))return`<span class="sm-ok">✓<\/span> Le PC a reçu son adresse du serveur DHCP en 4 messages : DISCOVER (je cherche un serveur), OFFER (je te propose), REQUEST (je prends), ACK (c’est noté).`+help('dhcp');
 if(c==='ipconfig'&&/\/release/.test(line))return`Le PC a rendu son adresse au serveur DHCP (DHCP RELEASE). <code>ipconfig /renew<\/code> en redemande une.`;
 if(A&&(A.a>>>16)===0xA9FE&&(c==='ping'||c==='tracert'||c==='ipconfig'))return`<span class="sm-ko">✗<\/span> Le PC a une adresse <b>169.254.x.x (APIPA)<\/b> : il est réglé en DHCP, mais aucun serveur DHCP ne lui a répondu. Vérifie le serveur (pool pour ce réseau) ou l’agent de relais (<code>ip helper-address<\/code>), puis <code>ipconfig /renew<\/code>.`+help('dhcp');
 if(c==='nslookup'){if(/Name:/.test(out))return`<span class="sm-ok">✓<\/span> Le serveur DNS a traduit le nom en adresse IP.`;if(/Non-existent domain/.test(out))return`<span class="sm-ko">✗<\/span> Le serveur DNS répond, mais ne connaît pas ce nom : ajoute-le dans l’onglet Services du serveur (Service DNS), ou vérifie l’orthographe.`;
  if(/Default servers are not available/.test(out))return`<span class="sm-ko">✗<\/span> Le PC n’a pas de serveur DNS : renseigne « Serveur DNS » dans sa Configuration IP (ou <code>dns-server<\/code> dans le pool DHCP).`;return`<span class="sm-ko">✗<\/span> Le serveur DNS ne répond pas : il est éteint, injoignable (ping son adresse) ou son service DNS est désactivé (onglet Services).`}
 if(c==='ping'&&/could not find host/.test(out)&&ip.n(t[t.length-1])==null)return`<span class="sm-ko">✗<\/span> Le PC n’a pas réussi à traduire « ${esc(t[t.length-1])} » en adresse IP. Teste <code>nslookup ${esc(t[t.length-1])}<\/code> : pas de serveur DNS réglé, serveur injoignable, service DNS coupé ou nom inconnu.`;
 if(c==='ping'&&/^Pinging \S+ \[/m.test(out)&&/Reply from [\d.]+: bytes/.test(out))return`<span class="sm-ok">✓<\/span> Le nom a été traduit par le serveur DNS, puis le ping est passé.`;
 if(c==='ping'||c==='tracert'){const dst=ip.n(t[t.length-1]);if(dst==null)return'';
  if(/Destination (net|host) unreachable/.test(out)){const g=(/Reply from ([\d.]+): Destination/.exec(out)||[])[1];const gd=g&&Object.values(net.devs).find(x=>S.L3.ifs(net,x).some(i=>ip.s(i.a)===g));return`<span class="sm-ko">✗<\/span> « Destination net unreachable » : le routeur ${gd?esc(gd.name)+' ('+g+')':g} a reçu le paquet mais n’a <b>aucune route<\/b> vers ${ip.s(dst)}. Sur ce routeur : <code>show ip route<\/code>, puis ajoute une route statique (<code>ip route …<\/code>) ou configure RIP.`+help('static')}
  if(/TTL expired/.test(out))return`<span class="sm-ko">✗<\/span> « TTL expired » : le paquet tourne en rond entre des routeurs (boucle de routage) jusqu’à épuiser son TTL. Deux routeurs se renvoient ce réseau : vérifie leurs routes statiques.`+help('sroute');
  if(/Reply from/.test(out)&&/Request timed out/.test(out)&&/^\s*Request timed out/m.test(out.split('Reply from')[0])&&!ip.same(dst,(A||{a:0}).a,(A||{p:32}).p))return`<span class="sm-ok">✓<\/span> Ça marche ! Le 1er paquet est perdu pendant que le routeur cherche l’adresse MAC du destinataire (ARP) : un routeur Cisco jette ce paquet au lieu d’attendre. Refais le ping : 4 réponses.`;
  if(/Reply from/.test(out)&&!/Request timed out/.test(out)&&!ip.same(dst,(A||{a:0}).a,(A||{p:32}).p))return`<span class="sm-ok">✓<\/span> ${c==='ping'?'Les réponses sont revenues':'Chemin trouvé'} : le paquet est passé par la passerelle (le routeur), qui l’a fait suivre vers l’autre réseau. Le TTL a baissé de 1 par routeur traversé (128 → 127).`+(c==='tracert'?' Chaque ligne = un routeur traversé.':'');
  if(/Reply from/.test(out)&&!/Request timed out/.test(out))return`<span class="sm-ok">✓<\/span> ${c==='ping'?'Les 4 réponses sont revenues':'La destination a répondu'} : les deux appareils communiquent. Avant le 1er écho, le PC a fait une demande <b>ARP<\/b> pour trouver l’adresse MAC de ${ip.s(dst)} (tape <code>arp -a<\/code> pour la voir).`;
  if(/Reply from/.test(out))return`<span class="sm-ok">✓<\/span> Une partie des réponses est revenue : la communication marche, quelques paquets ont été perdus.`;
  if(c==='tracert'&&/Trace complete/.test(out)&&!/timed out/.test(out))return`<span class="sm-ok">✓<\/span> Chemin trouvé.`;
  const p=d.ports.Fa0;if(!p.link)return`<span class="sm-ko">✗<\/span> Le PC n’est relié à rien : ajoute un câble (bouton « Câble »).`+help('cable');
  if(!p.st)return`<span class="sm-ko">✗<\/span> Le câble est branché, mais le port d’en face est éteint (<code>shutdown<\/code> sur le switch) : voyants rouges.`+help('shut');
  if(!A)return`<span class="sm-ko">✗<\/span> Le PC n’a pas d’adresse IP ou de masque valide : onglet « Configuration IP ».`+help('pcip');
  if(!ip.same(dst,A.a,A.p)){if(A.gw==null)return`<span class="sm-ko">✗<\/span> ${ip.s(dst)} n’est pas dans le réseau du PC (${ip.s(ip.net(A.a,A.p))}/${A.p}) et le PC n’a pas de <b>passerelle<\/b> : il ne sait pas à qui confier le paquet. Mets l’adresse du routeur comme passerelle (onglet Configuration IP).`+help('samenet');
   const gd=Object.values(net.devs).find(x=>x!==d&&S.L3.ifs(net,x).some(i=>i.a===A.gw)),gi=gd&&S.L3.ifs(net,gd).find(i=>i.a===A.gw);
   if(!gd)return`<span class="sm-ko">✗<\/span> Le PC envoie le paquet à sa passerelle ${ip.s(A.gw)}, mais aucun appareil n’a cette adresse. Vérifie l’adresse IP de l’interface du routeur (<code>show ip interface brief<\/code>).`+help('ifip');
   if(!gi.up)return`<span class="sm-ko">✗<\/span> La passerelle est l’interface ${gi.n} de ${esc(gd.name)}, mais elle est <b>down<\/b> (éteinte : <code>no shutdown<\/code> ; ou sous-interface sans le bon VLAN ; ou port du switch pas en trunk).`+help('shut');
   if(!(gd.role.routing&&gd.role.routing(gd)))return`<span class="sm-ko">✗<\/span> La passerelle ${esc(gd.name)} ne route pas : sur un switch multicouche, il faut <code>ip routing<\/code>.`+help('svi');
   const vA=vlanOfHost(d);if(vA&&isR(gd)&&gi.vlan!=null&&gi.vlan!==vA.v)return`<span class="sm-ko">✗<\/span> Le PC est dans le VLAN ${vA.v}, mais sa passerelle ${ip.s(A.gw)} est la sous-interface ${gi.n} (VLAN ${gi.vlan}). Le PC, sa passerelle et son VLAN doivent correspondre.`+help('roas');
   return`<span class="sm-ko">✗<\/span> Le PC confie bien le paquet à sa passerelle ${ip.s(A.gw)} (${esc(gd.name)}), mais rien ne revient. Vérifie : 1) ${esc(gd.name)} a une route vers ${ip.s(dst)} (<code>show ip route<\/code>) ; 2) le <b>retour<\/b> : chaque routeur du chemin doit aussi connaître le réseau ${ip.s(ip.net(A.a,A.p))}/${A.p} ; 3) le PC d’en face a la bonne passerelle.`+help('sroute')}
  const tgt=Object.values(net.devs).find(x=>x!==d&&S.L3.ifs(net,x).some(i=>i.a===dst));
  if(!tgt)return`<span class="sm-ko">✗<\/span> Aucun appareil n’a l’adresse ${ip.s(dst)} : la demande ARP « qui a ${ip.s(dst)} ? » est restée sans réponse.`+help('arp');
  if(TYPES[tgt.type].role==='host'){const TA=H.addr(tgt);if(TA&&!ip.same(A.a,TA.a,TA.p))return`<span class="sm-ko">✗<\/span> ${esc(tgt.name)} a un masque différent (${tgt.cfg.mask}) : pour lui, ${esc(d.name)} est dans un autre réseau, donc il ne lui répond pas directement. Mets le même masque des deux côtés.`+help('mask')}
  const vA=vlanOfHost(d),vB=vlanOfHost(tgt);
  if(vA&&vB&&vA.v!==vB.v)return`<span class="sm-ko">✗<\/span> ${esc(d.name)} est dans le <b>VLAN ${vA.v}<\/b> et ${esc(tgt.name)} dans le <b>VLAN ${vB.v}<\/b> : deux VLAN sont deux réseaux séparés, le switch ne fait pas passer les trames de l’un à l’autre (il faut un routeur : router-on-a-stick, ou un switch multicouche).`+help('access');
  return`<span class="sm-ko">✗<\/span> ${esc(tgt.name)} existe mais ne répond pas. Vérifie : voyants verts, même VLAN des deux côtés, et entre deux switchs un <b>trunk<\/b> qui laisse passer ce VLAN (<code>show interfaces trunk<\/code>).`+help('trunk')}
 if(c==='arp'&&t[1]==='-a')return/No ARP/.test(out)?'La table ARP est vide : fais un ping vers un appareil du réseau, puis recommence.':'Chaque ligne : une adresse IP de ton réseau et l’adresse MAC (physique) qui lui correspond, apprise par ARP.'+help('arp');
 if(c==='ipconfig')return/Media disconnected/.test(out)?'<span class="sm-ko">✗<\/span> « Media disconnected » : aucun câble branché sur la carte réseau.':'';
 return''}
function vlanOfHost(h){if(TYPES[h.type].role!=='host')return null;const o=net.peer(h.id,'Fa0');const D=o&&net.devs[o.d];if(!D||!isSw(D))return null;if(SW.eff(net,D,o.p)==='trunk')return null;return{v:SW.ifc(D,o.p).av,sw:D,p:o.p}}
/* garde la fenêtre au-dessus du clavier de l'iPhone */
function fitWin(){const w=$('#smWin'),s=w&&$('.sm-sheet',w);if(!s)return;const vv=window.visualViewport;
 if(vv&&innerWidth<760){s.style.top=vv.offsetTop+'px';s.style.height=vv.height+'px'}else{s.style.top='';s.style.height=''}
 const o=$('.sm-out',w);if(o)o.scrollTop=o.scrollHeight}
if(window.visualViewport){visualViewport.addEventListener('resize',fitWin);visualViewport.addEventListener('scroll',fitWin)}

/* ---------- projets : fenêtre ---------- */
function openProjects(){const box=$('#smPick'),L=Object.entries(ST.p).sort((a,b)=>b[1].t-a[1].t);
 box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"><\/div><div class="sm-wh"><strong>📁 Mes projets<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">Enregistrés automatiquement dans cet appareil, même hors ligne. Exporte en .json pour garder une copie ou passer d’un appareil à l’autre.<\/p>
  <div class="sm-plist">${L.map(([id,P])=>`<div class="sm-prj${id===ST.cur?' cur':''}"><div><b>${esc(P.n)}<\/b><small>${(P.d.devs||[]).length} appareils · ${new Date(P.t).toLocaleDateString('fr-FR')}${id===ST.cur?' · ouvert':''}<\/small><\/div>
   <div class="sm-row">${id===ST.cur?'':`<button class="sm-btn sm-go" data-open="${id}">Ouvrir<\/button>`}<button class="sm-btn" data-ren="${id}">Renommer<\/button><button class="sm-btn" data-exp="${id}">Exporter<\/button><button class="sm-btn sm-danger" data-rm="${id}">Supprimer<\/button><\/div><\/div>`).join('')}<\/div>
  <div class="sm-row"><button class="sm-btn sm-go" data-new>＋ Projet vide<\/button><button class="sm-btn" data-ex>＋ Exemple : 2 PC + 1 switch<\/button><button class="sm-btn" data-ex2>＋ Exemple : 2 switchs, 2 VLAN<\/button><button class="sm-btn" data-ex3>＋ Exemple : router-on-a-stick<\/button><button class="sm-btn" data-ex4>＋ Exemple : 3 routeurs<\/button><button class="sm-btn" data-ex5>＋ Exemple : DHCP + relais + DNS<\/button><button class="sm-btn" data-ex6>＋ Exemple : STP + HSRP<\/button><label class="sm-btn">⤒ Importer un .json<input type="file" accept=".json,application/json" hidden id="smImp"><\/label><\/div><\/div>`;
 openOv(box);
 $('#smImp').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const d=j.topo||j;if(!Array.isArray(d.devs)||!Array.isArray(d.links))throw 0;
   const bad=d.devs.filter(x=>!TYPES[x.type]).length;const id=newProject((j.nom||f.name.replace(/\.json$/i,'')).slice(0,40),{v:1,devs:d.devs.filter(x=>TYPES[x.type]),links:d.links,cons:d.cons||[]});closeOv(box);openProject(id);toast('Projet importé'+(bad?` (${bad} appareil(s) inconnu(s) ignoré(s))`:''))}catch(_){toast('Ce fichier n’est pas un projet du simulateur.')}};r.readAsText(f)};
 box.onclick=e=>{const t=e.target,b=k=>t.closest(`[data-${k}]`);
  if(t===box||b('close')){closeOv(box);return}
  if(b('open')){closeOv(box);openProject(b('open').dataset.open)}
  else if(b('new')){closeOv(box);openProject(newProject('Projet '+(Object.keys(ST.p).length+1)))}
  else if(b('ex')){closeOv(box);openProject(newProject('Exemple : 2 PC',starter()))}
  else if(b('ex2')){closeOv(box);openProject(newProject('Exemple : 2 switchs, 2 VLAN',starter2()))}
  else if(b('ex3')){closeOv(box);openProject(newProject('Exemple : router-on-a-stick',starter3()))}
  else if(b('ex4')){closeOv(box);openProject(newProject('Exemple : 3 routeurs',starter4()))}
  else if(b('ex5')){closeOv(box);openProject(newProject('Exemple : DHCP + relais + DNS',starter5()))}
  else if(b('ex6')){closeOv(box);openProject(newProject('Exemple : STP + HSRP',starter6()))}
  else if(b('ren')){const id=b('ren').dataset.ren,P=ST.p[id];const row=b('ren').closest('.sm-prj');row.querySelector('b').outerHTML=`<input class="sm-rn" value="${esc(P.n)}" maxlength="40">`;const i=row.querySelector('.sm-rn');i.focus();i.select();
   const ok=()=>{const v=i.value.trim();if(v){P.n=v;saveST();drawAll()}openProjects()};i.onkeydown=ev=>{if(ev.key==='Enter')ok()};i.onblur=ok}
  else if(b('exp')){const id=b('exp').dataset.exp,P=ST.p[id];const blob=new Blob([JSON.stringify({app:'simulateur-tssr',v:1,nom:P.n,topo:id===ST.cur?net.toJSON():P.d},null,1)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=P.n.replace(/[^\w\- ]+/g,'_')+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  else if(b('rm')){const btn=b('rm'),id=btn.dataset.rm;if(!btn.dataset.sure){btn.dataset.sure=1;btn.textContent='Vraiment ?';return}
   delete ST.p[id];if(ST.cur===id){const k=Object.keys(ST.p)[0]||newProject('Projet 1');openProject(k)}saveST();openProjects()}}}
/* exemple 2 : deux switchs, VLAN 10 et 20 sur chacun, PAS encore de trunk (à faire) */
/* exemple 3 : 1 routeur + 1 switch + 2 PC dans 2 VLAN : tout est à configurer sur le switch et le routeur */
function starter3(){const n=new Net();n.add('router',{id:'r1',name:'R1',x:330,y:20});n.add('switch',{id:'sw1',name:'SW1',x:330,y:220});
 n.add('pc',{id:'pa',name:'PC-10',x:170,y:390,cfg:{ip:'192.168.10.1',mask:'255.255.255.0',gw:'192.168.10.254'}});n.add('pc',{id:'pb',name:'PC-20',x:490,y:390,cfg:{ip:'192.168.20.1',mask:'255.255.255.0',gw:'192.168.20.254'}});
 n.link('r1','Gi0/0','sw1','Gi0/1');n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');return n.toJSON()}
/* exemple 4 : 3 routeurs en ligne reliés par des liaisons série (R1 et R2 côté DCE), un LAN à chaque bout */
function starter4(){const n=new Net();n.add('router',{id:'r1',name:'R1',x:120,y:120});n.add('router',{id:'r2',name:'R2',x:340,y:120});n.add('router',{id:'r3',name:'R3',x:560,y:120});
 n.add('pc',{id:'pa',name:'PC-A',x:120,y:310,cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'}});n.add('pc',{id:'pc',name:'PC-C',x:560,y:310,cfg:{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.254'}});
 n.link('r1','Se0/0/0','r2','Se0/0/0');n.link('r2','Se0/0/1','r3','Se0/0/1');n.link('pa','Fa0','r1','Gi0/0');n.link('pc','Fa0','r3','Gi0/0');return n.toJSON()}
/* exemple 5 : deux PC en DHCP derrière R1 ; le serveur (DHCP + DNS, services à régler) est derrière R2 : il faut un agent de relais */
function starter5(){const n=new Net();n.add('router',{id:'r1',name:'R1',x:220,y:110});n.add('router',{id:'r2',name:'R2',x:470,y:110});n.add('switch',{id:'sw1',name:'SW1',x:220,y:250});
 n.add('pc',{id:'pa',name:'PC1',x:120,y:390,cfg:{dhcp:true}});n.add('pc',{id:'pb',name:'PC2',x:320,y:390,cfg:{dhcp:true}});
 n.add('server',{id:'srv',name:'SRV',x:470,y:280,cfg:{ip:'172.16.0.10',mask:'255.255.255.0',gw:'172.16.0.1',dns:'172.16.0.10'}});
 n.link('r1','Gi0/0','sw1','Gi0/1');n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');n.link('r1','Gi0/1','r2','Gi0/1');n.link('srv','Fa0','r2','Gi0/0');return n.toJSON()}
/* exemple 6 : 3 switchs en triangle (boucle → STP) et 2 routeurs pour une passerelle HSRP 192.168.1.254 (à configurer) */
function starter6(){const n=new Net();n.add('router',{id:'r1',name:'R1',x:170,y:30});n.add('router',{id:'r2',name:'R2',x:530,y:30});
 n.add('switch',{id:'s1',name:'SW1',x:170,y:200});n.add('switch',{id:'s2',name:'SW2',x:530,y:200});n.add('switch',{id:'s3',name:'SW3',x:350,y:350});
 n.add('pc',{id:'pa',name:'PC1',x:200,y:500,cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'}});n.add('pc',{id:'pb',name:'PC2',x:500,y:500,cfg:{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.254'}});
 n.link('s1','Gi0/1','s2','Gi0/1');n.link('s2','Gi0/2','s3','Gi0/2');n.link('s3','Gi0/1','s1','Gi0/2');n.link('r1','Gi0/0','s1','Fa0/24');n.link('r2','Gi0/0','s2','Fa0/24');
 n.link('pa','Fa0','s3','Fa0/1');n.link('pb','Fa0','s3','Fa0/2');return n.toJSON()}
function starter2(){const n=new Net();const s1=n.add('switch',{id:'sw1',name:'SW1',x:190,y:120}),s2=n.add('switch',{id:'sw2',name:'SW2',x:530,y:120});
 const mk=(id,name,x,y,a)=>n.add('pc',{id,name,x,y,cfg:{ip:a,mask:'255.255.255.0'}});
 mk('pa','PC-A',90,300,'192.168.10.1');mk('pb','PC-B',270,300,'192.168.20.1');mk('pc','PC-C',450,300,'192.168.10.2');mk('pd','PC-D',630,300,'192.168.20.2');
 n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');n.link('pc','Fa0','sw2','Fa0/1');n.link('pd','Fa0','sw2','Fa0/2');n.link('sw1','Gi0/1','sw2','Gi0/1');return n.toJSON()}

/* ---------- aide ---------- */
const GRP=[['Utiliser le simulateur',['cable','pcip']],['Postes : tester et dépanner',['ipconfig','ping','tracert','arp','samenet','mask']],['Switch : les bases',['enable','hostname','shut','save','sipb','mactable']],['VLAN et trunk',['vlan','access','svlan','trunk']],['Routage',['ifip','roas','svi','static','default','sroute','rip','ospf']],['Services',['dhcp','relay']],['Redondance et boucles',['hsrp','stp']]];
function gloDef(term){try{if(typeof gloBuild!=='function')return null;const n=S.aide.norm(term);return gloBuild().find(g=>S.aide.norm(g.t)===n)||null}catch(_){return null}}
function card(e,open){const words=(e.w||[]).map(w=>{const g=gloDef(w);
  return`<li><b>${esc(w)}<\/b> : ${g?esc(g.d)+` <small class="sm-mut">(ton cours${g.s?' · '+esc(String(g.s).slice(0,60)):''})<\/small> <button class="sm-lnk" data-glo="${esc(g.t)}">Glossaire<\/button>`:esc(S.aide.DEF[w]||'')}<\/li>`}).join('');
 return`<details class="sm-card" ${open?'open':''} data-fid="${e.id}"><summary>${esc(e.t)}${e.hc?' <span class="sm-hc">hors cours<\/span>':''}${e.dispo>5?` <span class="sm-soon">simulateur : étape ${e.dispo}<\/span>`:''}<\/summary>
  <p class="sm-mode">Où : <b>${esc(e.mode)}<\/b><\/p>
  <table class="sm-tab">${e.c.map(([c,x])=>`<tr><td><code>${esc(c)}<\/code><\/td><td>${esc(x)}<\/td><\/tr>`).join('')}<\/table>
  <p class="sm-mut">Exemple :<\/p><pre class="sm-ex">${esc(e.ex)}<\/pre>${words?`<ul class="sm-words">${words}<\/ul>`:''}<\/details>`}
function openHelp(fid){const h=$('#smHelp');openOv(h);
 h.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-grab"><\/div><div class="sm-wh"><strong>❓ Aide<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <div class="sm-qw"><input id="smQ" class="sm-q" placeholder="Que veux-tu faire ? « mettre une IP », « créer un VLAN »…" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Rechercher dans l'aide"><\/div>
  <div id="smRes" class="sm-res"><\/div><\/div>`;
 const q=$('#smQ'),res=$('#smRes');
 const show=()=>{const v=q.value.trim();
  if(v){const L=S.aide.search(v);res.innerHTML=L.length?`<p class="sm-mut">${L.length} résultat${L.length>1?'s':''} :<\/p>`+L.map((e,i)=>card(e,i===0)).join(''):`<p>Rien trouvé pour « ${esc(v)} ». Essaie avec d’autres mots (ex. « ping », « adresse », « vlan », « route »).<\/p>`;return}
  res.innerHTML=`<div class="sm-start"><b>Prise en main<\/b><ol><li>Ajoute des appareils avec la barre du haut, puis fais-les glisser.<\/li><li>« Câble » : touche un appareil, choisis le port, puis l’autre appareil.<\/li><li>Touche un PC : « Configuration IP », puis « Invite de commandes » pour <code>ping<\/code>.<\/li><li>Touche un switch : « Terminal » pour le configurer (<code>enable<\/code>, <code>conf t<\/code>…). <b>?<\/b> montre les commandes possibles.<\/li><li>Carte : glisse le fond, pince (ou molette) pour zoomer, ⤢ pour tout voir.<\/li><\/ol><\/div><h3 class="sm-h">Aide-mémoire par thème<\/h3>`+
   GRP.map(([g,ids])=>`<h4 class="sm-h4">${g}<\/h4>`+ids.map(id=>S.aide.A.find(e=>e.id===id)).filter(Boolean).map(e=>card(e,e.id===fid)).join('')).join('')};
 q.oninput=show;show();
 if(fid){const c=$(`[data-fid="${fid}"]`,res);c&&setTimeout(()=>c.scrollIntoView({block:'start'}),30)}else if(matchMedia('(pointer:fine)').matches)q.focus();
 h.onclick=e=>{const t=e.target;if(t===h||t.closest('[data-close]')){closeOv(h);return}
  const g=t.closest('[data-glo]');if(g){closeOv(h);const b=document.querySelector('#sideNav button[data-tab="glo"]');if(b)b.click();setTimeout(()=>{const i=document.getElementById('glIn');if(i){i.value=g.dataset.glo;i.dispatchEvent(new Event('input'))}},60)}}}

/* ---------- mode pas à pas : le temps s'arrête ; « Trame suivante » fait avancer jusqu'à la prochaine trame, montrée et expliquée ---------- */
let step={on:false,f:{icmp:1,arp:1,dhcp:1,dns:1,stp:1,hsrp:1,ospf:1,rip:1,autre:1},cur:null,list:[],pend:[],seen:0,auto:null};
const FK=[['icmp','ICMP'],['arp','ARP'],['dhcp','DHCP'],['dns','DNS'],['stp','STP'],['hsrp','HSRP'],['ospf','OSPF'],['rip','RIP'],['autre','Autres']];
function fkind(f){if(f.type==='arp'||f.type==='stp'||f.type==='hsrp'||f.type==='ospf'||f.type==='rip')return f.type;if(f.type==='ip'){const P=f.ip;if(P.proto==='icmp')return'icmp';if(P.udp&&P.udp.dhcp)return'dhcp';if(P.udp&&P.udp.dns)return'dns'}return'autre'}
const macK=m=>m==='ffff.ffff.ffff'?'diffusion (tout le réseau)':/^0100\.5e/.test(m)?'multicast (un groupe d’appareils)':/^0180\.c2|^0100\.0ccc/.test(m)?'multicast des switchs (STP)':m==='p2p'?'aucune : liaison série':'';
const ipx=a=>a==null?'?':typeof a==='number'?ip.s(a):esc(a);
function fdesc(tr){const f=tr.f,k=fkind(f),A=net.devs[tr.from.d],B=net.devs[tr.to.d],nm=d=>d?esc(d.name):'?',L=[];let t='',why='';
 L.push(['Couche 2 · Ethernet',`MAC source <code>${f.src}<\/code> → MAC destination <code>${f.dst}<\/code>${macK(f.dst)?' = '+macK(f.dst):''}${f.tag!=null?`<br>Étiquette 802.1Q : <b>VLAN ${f.tag}<\/b> (sur un trunk)`:''}`]);
 if(f.type==='arp'){const a=f.arp;
  if(a.op===1){t='ARP · requête';why=`« Qui a l’adresse ${ip.s(a.tip)} ? Réponds à ${ip.s(a.sip)}. » Envoyée à tout le réseau : l’émetteur connaît l’adresse IP mais pas l’adresse MAC.`}
  else if(a.sip===a.tip){t='ARP gratuit';why=`Annonce « ${ip.s(a.sip)} est à ${a.smac} » sans qu’on l’ait demandé. HSRP l’envoie quand un routeur devient actif : les switchs apprennent où se trouve la MAC virtuelle.`}
  else{t='ARP · réponse';why=`« ${ip.s(a.sip)} est à l’adresse MAC ${a.smac}. » Les paquets IP peuvent maintenant partir.`}
  L.push(['ARP',`IP de l’émetteur ${ip.s(a.sip)} · IP cherchée ${ip.s(a.tip)}`])}
 else if(f.type==='ip'){const P=f.ip;L.push(['Couche 3 · IP',`IP source <b>${ip.s(P.src)}<\/b> → IP destination <b>${P.dst===0xFFFFFFFF?'255.255.255.255 (diffusion)':ip.s(P.dst)}<\/b> · TTL ${P.ttl}`]);
  if(P.proto==='icmp'){const c=P.icmp;t=c.type===8?'ICMP · Echo Request (ping)':c.type===0?'ICMP · Echo Reply':c.type===11?'ICMP · TTL dépassé':c.type===3?'ICMP · destination injoignable':'ICMP';
   why=c.type===8?`Un ping vers ${ip.s(P.dst)} : ${nm(A)} le fait suivre vers ${nm(B)}.`:c.type===0?`La réponse au ping repart vers ${ip.s(P.dst)}.`:c.type===11?'Un routeur a reçu un paquet dont le TTL tombait à 0 : il le jette et prévient l’émetteur (c’est ce qu’utilise tracert).':'Un routeur ne connaît pas de route vers la destination : il prévient l’émetteur.';
   L.push(['ICMP',`type ${c.type}${c.code?' · code '+c.code:''}${c.seq!=null?' · n° '+c.seq:''}`])}
  else if(P.udp&&P.udp.dhcp){const m=P.udp.dhcp;t='DHCP · '+m.op;
   why=({DISCOVER:'Le PC cherche un serveur DHCP : il s’adresse à tout le réseau (il n’a pas encore d’adresse : source 0.0.0.0).',OFFER:`Le serveur propose l’adresse ${m.yi||''}.`,REQUEST:`Le PC demande officiellement l’adresse ${m.req||''}.`,ACK:`Le serveur confirme : l’adresse ${m.yi||''} est attribuée pour la durée du bail.`,NAK:'Le serveur refuse la demande.',RELEASE:'Le PC rend son adresse.'})[m.op]||'';
   if(m.gi)why+=` Le message passe par l’agent de relais ${ip.s(m.gi)} (ip helper-address).`;L.push(['UDP',`port ${P.udp.sp} → port ${P.udp.dp} (67 = serveur DHCP, 68 = client)`])}
  else if(P.udp&&P.udp.dns){const q=P.udp.dns;t=q.resp?'DNS · réponse':'DNS · question';why=q.resp?(q.a!=null?`« ${esc(q.q)} a l’adresse ${ipx(q.a)}. »`:`Le serveur ne connaît pas le nom ${esc(q.q)}.`):`« Quelle est l’adresse de ${esc(q.q)} ? »`;L.push(['UDP',`port ${P.udp.sp} → port ${P.udp.dp} (53 = DNS)`])}
  else t='Paquet IP'}
 else if(f.type==='stp'){const b=f.stp;t=`STP · BPDU (VLAN ${b.v})`;why=`Message du Spanning Tree, envoyé toutes les 2 s par chaque port désigné : « le pont racine a la priorité ${b.root.p}, je suis à un coût ${b.cost} de lui ». Chaque switch compare et en déduit le rôle de ses ports.`;L.push(['BPDU',`racine ${b.root.p} / ${b.root.m} · coût ${b.cost} · pont émetteur ${b.br.p} / ${b.br.m} · port ${b.pid.join('.')}`])}
 else if(f.type==='hsrp'){const h=f.hsrp;t=`HSRP · Hello (groupe ${h.g})`;why=`${nm(A)} annonce toutes les 3 s : « je suis ${h.st}, priorité ${h.pri} ». Si l’actif se tait pendant 10 s, le Standby prend sa place.`;L.push(['IP / UDP',`${ip.s(h.ip)} → 224.0.0.2 · UDP 1985 · adresse virtuelle ${ipx(h.vip)}`])}
 else if(f.type==='ospf'){const o=f.ospf;t='OSPF · Hello';why=`${nm(A)} (router-id ${ip.s(o.rid)}) salue ses voisins OSPF de la zone ${o.area}, toutes les 10 s, et liste ceux qu’il entend déjà.`;L.push(['IP',`${ip.s(o.src)} → 224.0.0.5 (tous les routeurs OSPF)`])}
 else if(f.type==='rip'){const r=f.rip;t=`RIP v${r.v} · mise à jour`;why=`${nm(A)} envoie sa table de routage (${r.r.length} route${r.r.length>1?'s':''}) à ses voisins, toutes les 30 s.`;L.push(['IP / UDP',`${ip.s(r.src)} → ${r.v===2?'224.0.0.9':'255.255.255.255'} · UDP 520`])}
 return{k,t,why,L,from:nm(A)+' '+tr.from.p,to:nm(B)+' '+tr.to.p}}
function stepToggle(on){step.on=on==null?!step.on:on;if(step.auto){clearInterval(step.auto);step.auto=null}net.bpdu=step.on;
 const b=$('#smStep');if(b){b.classList.toggle('on',step.on);b.setAttribute('aria-pressed',step.on)}
 if(step.on){step.list=[];step.pend=[];step.cur=null;step.seen=net.trace.length?net.trace[net.trace.length-1].n:0;net.refresh();anims=[];toast('Pas à pas : le temps est arrêté. Lance un ping, puis « Trame suivante ».')}
 else{loop.l=performance.now();lastN=net.trace.length?net.trace[net.trace.length-1].n:0;toast('Retour au temps réel.')}
 drawStep()}
function stepCollect(){const tr=net.trace,nw=[];for(let i=tr.length-1;i>=0&&tr[i].n>step.seen;i--)nw.unshift(tr[i]);if(tr.length)step.seen=Math.max(step.seen,tr[tr.length-1].n);nw.forEach(x=>{if(step.f[fkind(x.f)])step.pend.push(x)})}
function stepNext(){if(!step.on)return;stepCollect();let n=0,msg='';const t0=net.t;
 while(!step.pend.length&&n<60000){const q=net.sch.q;if(!q.length){msg='Rien ne se passe sur le réseau : lance un ping depuis l’Invite de commandes d’un PC, puis « Trame suivante ».';break}
  if(q[0].t-t0>120000){msg='Aucune trame (avec ces filtres) dans les 2 prochaines minutes simulées.';break}net.sch.step();n++;stepCollect()}
 const x=step.pend.shift();if(x){step.cur=x;step.list.push(x);if(step.list.length>40)step.list.shift();anims=[{f:x.from.d,t:x.to.d,k:x.f.type,tag:x.f.tag,t0:performance.now(),slow:1}]}
 else{if(step.auto)stepAuto();toast(msg||'Pas d’autre trame pour l’instant.')}
 drawStep();drawLinks();drawDevs()}
function stepAuto(){if(step.auto){clearInterval(step.auto);step.auto=null}else{step.auto=setInterval(()=>{if(!step.on||!root||root.closest('[hidden]')){clearInterval(step.auto);step.auto=null;return}stepNext()},1300);stepNext()}drawStep()}
function drawStep(){const P=$('#smStepP');if(!P)return;P.hidden=!step.on;root.classList.toggle('stepping',step.on);if(!step.on)return;
 const c=step.cur&&fdesc(step.cur);
 P.innerHTML=`<div class="hd"><b>⏯ Pas à pas<\/b><span class="tm">⏱ ${(net.t/1000).toFixed(3).replace('.',',')} s<\/span><span class="sm-sp"><\/span><button class="sm-btn sm-go" id="smSNext">▶ Trame suivante<\/button><button class="sm-btn" id="smSAuto">${step.auto?'⏸ Pause':'⏵ Lecture'}<\/button><button class="sm-x" id="smSX" aria-label="Quitter le pas à pas">✕<\/button><\/div>
  <div class="fl">${FK.map(([k,n])=>`<button data-fk="${k}" class="${step.f[k]?'on':''}" aria-pressed="${!!step.f[k]}">${step.f[k]?'✓ ':''}${n}<\/button>`).join('')}<\/div>
  ${c?`<div class="cur"><p class="ti"><span class="sm-fk k-${c.k}">${c.k.toUpperCase()}<\/span> <b>${c.t}<\/b><\/p><p class="ft">${c.from} → ${c.to}<\/p><p class="why">${c.why}<\/p>
   <dl>${c.L.map(([a,b])=>`<dt>${a}<\/dt><dd>${b}<\/dd>`).join('')}<\/dl><\/div>`:`<p class="sm-mut">Le temps est arrêté. Lance une commande (ex. ping depuis l’Invite de commandes d’un PC), puis touche <b>Trame suivante<\/b> : chaque trame est montrée sur la carte, avec son contenu couche par couche. Les filtres cachent les protocoles qui ne t’intéressent pas (ils continuent de tourner).<\/p>`}
  ${step.list.length?`<details class="hist"><summary>Trames vues (${step.list.length})<\/summary><ol>${step.list.map((x,i)=>{const d=fdesc(x);return`<li><button data-sh="${i}" class="${x===step.cur?'on':''}">${(x.t/1000).toFixed(3)} s · ${d.t} · ${d.from} → ${d.to}<\/button><\/li>`}).join('')}<\/ol><\/details>`:''}`}


/* ---------- étape 6 : Diagnostiquer, pings entre tous les PC, labs guidés ---------- */
const LV={ko:['✗','Bloquant'],warn:['⚠','À vérifier'],info:['ℹ','Info']};
/* Étape 14 : vue couche 3 = les réseaux IP (bulles) reliés aux routeurs, et les voisins de routage */
function l3Model(N){const ip=S.ip,nets=new Map(),rts=[];
 for(const d of Object.values(N.devs)){let I=[];try{I=d.role&&d.role.l3?S.L3.ifs(N,d):[]}catch(e){I=[]}
  const isR=d.type==='router'||d.type==='mls';
  if(!isR){const a=d.role&&d.role.addr?d.role.addr(d):null;if(!a||a.a==null)continue;const k=ip.net(a.a,a.p)+'/'+a.p;const g=nets.get(k)||{n:ip.net(a.a,a.p),p:a.p,m:[],h:[]};g.h.push({d,a:a.a});nets.set(k,g);continue}
  const R={d,L:[]};rts.push(R);
  for(const i of I){if(i.a==null||i.lo&&false)continue;const k=ip.net(i.a,i.p)+'/'+i.p;const g=nets.get(k)||{n:ip.net(i.a,i.p),p:i.p,m:[],h:[]};g.m.push({d,i});nets.set(k,g);R.L.push({k,i})}}
 const nb=[];const name=a=>{for(const d of Object.values(N.devs)){try{if(d.role&&d.role.l3&&S.L3.ifs(N,d).some(i=>i.a===a))return d.name}catch(e){}}return ip.s(a)};
 for(const R of rts){const d=R.d;
  if(d.ospf)for(const x of Object.values(d.ospf.nb))if(x.st==='FULL')nb.push({p:'OSPF',a:d.name,b:name(x.a),i:x.i});
  if(d.eigrp)for(const x of Object.values(d.eigrp.nb))nb.push({p:'EIGRP',a:d.name,b:name(x.a),i:x.i});
  if(d.rip&&d.rip.db){const src=new Set();for(const r of Object.values(d.rip.db))if(r.nh!=null)src.add(r.nh);src.forEach(a=>nb.push({p:'RIP',a:d.name,b:name(a),i:''}))}}
 return{nets:[...nets.values()],rts,nb}}
function openL3(){const box=$('#smDg'),M=l3Model(net),ip=S.ip;
 const devs=Object.values(net.devs);if(!devs.length){toast('Le réseau est vide.');return}
 const xs=devs.map(d=>d.x),ys=devs.map(d=>d.y),x0=Math.min(...xs)-90,y0=Math.min(...ys)-70,W=Math.max(...xs)-x0+90,H=Math.max(...ys)-y0+70;
 const pos=g=>{const P=[...g.m.map(m=>m.d),...g.h.map(h=>h.d)];const cx=P.reduce((s,d)=>s+d.x,0)/P.length,cy=P.reduce((s,d)=>s+d.y,0)/P.length;
  if(g.m.length===1&&g.h.length){const r=g.m[0].d;return{x:(r.x+cx)/2+(cx-r.x)*.4,y:(r.y+cy)/2+(cy-r.y)*.4}}return{x:cx,y:cy+(g.m.length>=2&&!g.h.length?0:0)}};
 const G=M.nets.map(g=>Object.assign(g,{xy:pos(g)}));
 const col=g=>g.p>=30?'var(--sm-ser,#b07a2a)':g.h.length?'var(--sm-lan,#2f7d5b)':'var(--sm-tr,#4a6fa5)';
 let svg=`<svg class="l3-svg" style="aspect-ratio:${W}/${H};height:auto" viewBox="${x0} ${y0} ${W} ${H}" role="img" aria-label="Vue couche 3 : réseaux IP et routeurs">`;
 for(const g of G)for(const m of g.m)svg+=`<line x1="${m.d.x}" y1="${m.d.y}" x2="${g.xy.x}" y2="${g.xy.y}" class="l3-ln"/><text x="${(m.d.x*2+g.xy.x)/3}" y="${(m.d.y*2+g.xy.y)/3-4}" class="l3-if">${esc(m.i.n)} .${m.i.a&255}${m.i.up?'':' ✗'}<\/text>`;
 for(const g of G){const t=`${ip.s(g.n)}/${g.p}`,w=Math.max(96,t.length*7.4+16);svg+=`<g class="l3-net"><rect x="${g.xy.x-w/2}" y="${g.xy.y-17}" width="${w}" height="${g.h.length?44:34}" rx="17" style="stroke:${col(g)}"/><text x="${g.xy.x}" y="${g.xy.y+3}" class="l3-nt">${t}<\/text>${g.h.length?`<text x="${g.xy.x}" y="${g.xy.y+19}" class="l3-hs">${g.h.length} poste${g.h.length>1?'s':''}<\/text>`:''}<\/g>`}
 for(const R of M.rts)svg+=`<g class="l3-rt"><circle cx="${R.d.x}" cy="${R.d.y}" r="20"/><text x="${R.d.x}" y="${R.d.y+4}">${esc(R.d.name)}<\/text><\/g>`;
 svg+='<\/svg>';
 const rows=G.slice().sort((a,b)=>a.n-b.n).map(g=>`<tr><td><b>${ip.s(g.n)}/${g.p}<\/b><\/td><td>${g.m.map(m=>`${esc(m.d.name)} ${esc(m.i.n)} = ${ip.s(m.i.a)}`).join('<br>')||'—'}<\/td><td>${g.h.map(h=>`${esc(h.d.name)} = ${ip.s(h.a)}`).join('<br>')||'—'}<\/td><\/tr>`).join('');
 const nbs=M.nb.length?`<ul class="l3-nb">${M.nb.map(x=>`<li><b>${x.p}<\/b> : ${esc(x.a)} ↔ ${esc(x.b)}${x.i?` (${esc(x.i)})`:''}<\/li>`).join('')}<\/ul>`:'<p class="sm-mut">Aucun voisin de routage dynamique pour l’instant (pas de RIP, OSPF ou EIGRP, ou pas encore de Hello échangés).<\/p>';
 const lone=G.filter(g=>g.h.length&&!g.m.length);
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🗺 Vue couche 3 (réseaux IP)<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">La carte normale montre les câbles (couche 1-2). Ici, on voit les <b>réseaux IP<\/b> : chaque bulle est un réseau (adresse/préfixe), chaque rond un routeur ; un trait = une interface du routeur dans ce réseau, avec son nom et le dernier nombre de son adresse. Les switchs disparaissent : ils ne font que relier les appareils d’un même réseau.<\/p>
  ${svg}${lone.length?`<p class="dg-warn">⚠ ${lone.map(g=>ip.s(g.n)+'/'+g.p).join(', ')} : des postes, mais aucun routeur dans ce réseau. Ils ne peuvent parler qu’entre eux (passerelle absente ou mal configurée).<\/p>`:''}
  <h4>Plan d’adressage lu sur le réseau<\/h4><table class="l3-tb"><thead><tr><th>Réseau<\/th><th>Routeurs (interface = adresse)<\/th><th>Postes<\/th><\/tr><\/thead><tbody>${rows}<\/tbody><\/table>
  <h4>Voisins de routage dynamique<\/h4>${nbs}<\/div>`;
 openOv(box);box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]'))closeOv(box)}}
/* Étape 15 : comparer ma config à la solution */
function openCmp(D,title,note){const box=$('#smDg');const tot={m:0,x:0};D.forEach(d=>{tot.m+=d.miss;tot.x+=d.extra});
 const ic={'=':['✓','pareil'],'-':['✗','manque'],'+':['➕','en trop'],'~':['≈','bloc à compléter']};
 const dev=d=>{const bad=d.miss+d.extra;const rows=d.rows.map(r=>`<div class="cm-r cm-${r.t==='-'?'m':r.t==='+'?'x':r.t==='~'?'p':'e'}${r.in?' cm-in':''}"><span class="cm-i" aria-label="${ic[r.t][1]}">${ic[r.t][0]}<\/span><code>${esc(r.l)}<\/code>${r.t==='-'?'<small>à ajouter<\/small>':r.t==='+'?'<small>pas dans la solution<\/small>':''}<\/div>`).join('');
  return`<details class="cm-dev"${bad?' open':''}><summary><b>${esc(d.name)}<\/b> ${bad?`<span class="dg-ko">✗ ${d.miss} manque${d.miss>1?'nt':''}<\/span> <span class="dg-warn">➕ ${d.extra} en trop<\/span>`:'<span class="dg-ok">✓ identique<\/span>'}${d.gone?' <span class="dg-ko">(appareil absent)<\/span>':''}<\/summary>
  <label class="cm-all"><input type="checkbox" data-cmall> Voir aussi les lignes identiques<\/label><div class="cm-lines">${rows}<\/div><\/details>`};
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🔍 ${esc(title)}<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="dg-sum">${tot.m+tot.x?`<span class="dg-ko">✗ ${tot.m} ligne${tot.m>1?'s':''} qui manque${tot.m>1?'nt':''}<\/span><span class="dg-warn">➕ ${tot.x} en trop<\/span>`:'<span class="dg-ok">✓ Ta configuration est identique.<\/span>'}<\/p>
  <p class="sm-mut">✓ = pareil · ✗ = manque chez toi (à ajouter) · ➕ = chez toi mais pas dans la solution · ≈ = bloc (interface, routage…) présent mais incomplet. Les lignes en retrait sont comparées sans tenir compte de l’ordre. ${esc(note||'')}<\/p>
  ${D.map(dev).join('')}<\/div>`;
 openOv(box);box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}if(t.matches('[data-cmall]'))t.closest('.cm-dev').classList.toggle('cm-show',t.checked)}}
/* Étape 16 : documentation automatique */
function openDoc(){const box=$('#smDg');if(!Object.keys(net.devs).length){toast('Le réseau est vide.');return}const P=ST.p[ST.cur];const nm=(P&&P.n||'Mon réseau').replace(/^💥 Panne — /,'');
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"><\/div><div class="sm-wh"><strong>📄 Documenter mon réseau<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">L’appli écrit la documentation technique de ton réseau : schéma, matériel, câblage, plan d’adressage, VLAN, routage, tests de ping, configurations, et une fiche de départ pour ton dossier professionnel (les 5 rubriques du modèle). Ton réseau n’est pas modifié.<\/p>
  <div class="sm-row"><label>Titre <input id="dcT" value="${esc(nm)}" style="min-width:220px"><\/label><label><input type="checkbox" id="dcP" checked> Inclure le test des pings (quelques secondes)<\/label><\/div>
  <div class="sm-row"><button class="sm-btn sm-go" data-dcgo>📝 Générer<\/button><\/div><div id="dcOut"><\/div><\/div>`;
 openOv(box);let last=null;
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}
  if(t.closest('[data-dcgo]')){const z=$('#dcOut');z.innerHTML='<p class="sm-mut">⏳ Je prépare le document…<\/p>';setTimeout(()=>{try{last=S.DOC.build(net,{titre:$('#dcT').value.trim()||nm,pings:$('#dcP').checked})}catch(er){z.innerHTML='<p class="dg-ko">✗ Erreur pendant la génération : '+esc(er.message)+'<\/p>';return}
    z.innerHTML=`<p class="dg-ok">✓ Document prêt : ${last.info.dev} appareils${last.info.pings?`, ${last.info.pings[0]}/${last.info.pings[1]} pings réussis`:''}.<\/p>
    <div class="sm-row"><button class="sm-btn sm-go" data-dcdl>⬇️ Télécharger (.html)<\/button><button class="sm-btn" data-dcpr>🖨️ Imprimer / PDF<\/button><button class="sm-btn" data-dccp>📋 Copier la fiche du dossier pro<\/button><\/div>
    <iframe class="dc-fr" title="Aperçu du document" sandbox="allow-same-origin allow-modals"><\/iframe>`;$('.dc-fr').srcdoc=last.html},40);return}
  if(!last)return;const fn=($('#dcT').value.trim()||'reseau').replace(/[^\w\- ]+/g,'_').slice(0,60);
  if(t.closest('[data-dcdl]')){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([last.html],{type:'text/html'}));a.download=fn+' - documentation.html';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);return}
  if(t.closest('[data-dcpr]')){const f=$('.dc-fr');try{f.contentWindow.focus();f.contentWindow.print()}catch(er){toast('Impression impossible ici : télécharge le fichier puis imprime-le.')}return}
  if(t.closest('[data-dccp]')){(navigator.clipboard?navigator.clipboard.writeText(last.fiche):Promise.reject()).then(()=>toast('Fiche copiée : colle-la dans ton dossier professionnel, puis complète-la.'),()=>toast('Copie impossible : télécharge le document, la fiche est à la fin.'));return}}}
function openDiag(pa){const box=$('#smDg'),F=S.diag(net),n={ko:0,warn:0,info:0};F.forEach(f=>n[f.lvl]++);
 const it=f=>`<li class="dg-${f.lvl}"><span class="dg-ic" aria-label="${LV[f.lvl][1]}">${LV[f.lvl][0]}<\/span><div><b>${esc(f.t)}<\/b>${f.w?`<p>${f.w}<\/p>`:''}${f.f?`<p class="dg-fix"><span>Pour corriger :<\/span> ${f.f}<\/p>`:''}${f.id&&net.devs[f.id]?`<button class="sm-btn dg-open" data-dgo="${f.id}">Ouvrir ${esc(f.dev)}<\/button>`:''}<\/div><\/li>`;
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🩺 Diagnostic du réseau<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="dg-sum">${F.length?`<span class="dg-ko">✗ ${n.ko} bloquant${n.ko>1?'s':''}<\/span><span class="dg-warn">⚠ ${n.warn} à vérifier<\/span><span class="dg-info">ℹ ${n.info} info<\/span>`:'<span class="dg-ok">✓ Aucune erreur trouvée dans la configuration.<\/span>'}<\/p>
  ${F.length?`<ul class="dg-list">${F.map(it).join('')}<\/ul>`:''}
  <div class="dg-pa"><div class="sm-row"><button class="sm-btn sm-go" data-pingall>📶 Tester les pings entre tous les PC<\/button>${S.WHY?'<button class="sm-btn" data-whyo>🤔 Pourquoi mon ping échoue ?<\/button>':''}<\/div><div id="smPA">${pa||'<p class="sm-mut">Fait un ping de chaque PC vers chaque autre, sur une copie du réseau (90 s simulées pour laisser DHCP, OSPF, STP… se mettre en place). Ton réseau n’est pas modifié.<\/p>'}<\/div><\/div>
  <p class="sm-mut dg-note">Le diagnostic lit la configuration et cherche les erreurs les plus fréquentes. Il ne voit pas tout : en cas de doute, vérifie avec <code>ping<\/code>, <code>show ip interface brief<\/code>, <code>show vlan brief<\/code>, <code>show ip route<\/code>.<\/p><\/div>`;
 openOv(box);
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}
  const o=t.closest('[data-dgo]');if(o){closeOv(box);openDev(o.dataset.dgo);return}
  if(t.closest('[data-whyo]')){openWhy();return}const wc=t.closest('[data-whyf]');if(wc){openWhy(wc.dataset.whyf,wc.dataset.whyd);return}
  if(t.closest('[data-pingall]')){const z=$('#smPA',box);z.innerHTML='<p class="sm-mut">⏳ Test en cours…<\/p>';setTimeout(()=>{z.innerHTML=pingTable(S.pingAll(net))},30)}}}
/* ---------- Pourquoi mon ping échoue ? (étape 12) ---------- */
function whyHtml(r){if(r.err)return`<p class="dg-sum"><span class="dg-ko">✗ ${esc(r.err)}<\/span><\/p>`;
 const I={ok:'✓',ko:'✗',i:'ℹ'};
 return`<p class="dg-sum">${r.real===true?'<span class="dg-ok">✓ Dans la simulation, ce ping réussit<\/span>':r.real===false?'<span class="dg-ko">✗ Dans la simulation, ce ping échoue<\/span>':''}${r.ok?'<span class="dg-ok">✓ Aller et retour possibles<\/span>':'<span class="dg-ko">✗ Le paquet est bloqué (voir ✗ ci-dessous)<\/span>'}<\/p>
 <ol class="wy-l">${r.steps.map(x=>x.lvl==='h'?`<li class="wy-h">${esc(x.t)}<\/li>`:`<li class="dg-${x.lvl==='i'?'info':x.lvl}"><span class="dg-ic">${I[x.lvl]}<\/span><div>${x.who?`<b>${esc(x.who)}<\/b> · `:''}${esc(x.t)}${x.fix?`<p class="dg-fix"><span>Pour corriger :<\/span> ${x.fix}<\/p>`:''}<\/div><\/li>`).join('')}<\/ol>
 <p class="sm-mut">Analyse faite sur une copie de ton réseau (60 s simulées). Elle suit les mêmes règles que le simulateur ; vérifie toujours dans le terminal avec la commande proposée.<\/p>`}
function openWhy(from,dst,N){N=N||net;const box=$('#smDg'),H=Object.values(N.devs).filter(d=>TYPES[d.type].role==='host');from=from||(H[0]&&H[0].id);
 const opts=Object.values(N.devs).flatMap(d=>{const L=d.role.l3?d.role.l3(N,d):[];return L.filter(i=>i.a!=null&&!i.lo).map(i=>[S.ip.s(i.a),d.name+(TYPES[d.type].role==='host'?'':' '+i.n)])});
 box.innerHTML=`<div class="sm-sheet sm-dgs"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🤔 Pourquoi mon ping échoue ?<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">Choisis le poste de départ et la destination : je suis le paquet saut par saut, à l’aller puis au retour, et je te dis où il est bloqué et pourquoi.<\/p>
  <div class="sm-row"><label class="pt-lab">De <select id="wyF">${H.map(d=>`<option value="${d.id}"${d.id===from?' selected':''}>${esc(d.name)}<\/option>`).join('')}<\/select><\/label>
  <label class="pt-lab">Vers <input id="wyD" list="wyL" value="${esc(dst||'')}" placeholder="adresse IP ou nom" autocapitalize="off" spellcheck="false"><\/label><datalist id="wyL">${opts.map(([a,nm])=>`<option value="${a}">${esc(nm)}<\/option>`).join('')}<\/datalist>
  <button class="sm-btn sm-go" data-wygo>Analyser<\/button><\/div><div id="wyRes"><\/div><\/div>`;
 openOv(box);const go=()=>{const z=$('#wyRes',box),f=$('#wyF',box).value,t=$('#wyD',box).value.trim();if(!t){z.innerHTML='<p class="sm-mut">Indique une destination.<\/p>';return}z.innerHTML='<p class="sm-mut">⏳ Je suis le paquet…<\/p>';setTimeout(()=>{let r;try{r=S.WHY(N,f,t)}catch(e){r={err:'Analyse impossible ('+e.message+')'}}z.innerHTML=whyHtml(r)},30)};
 $('#wyD',box).onkeydown=e=>{if(e.key==='Enter')go()};
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}if(t.closest('[data-wygo]'))go()};if(dst)go()}
function pingTable(P){const H=P.hosts;if(H.length<2)return'<p class="sm-mut">Il faut au moins 2 PC ou serveurs avec une adresse IP.<\/p>';
 const g=(a,b)=>P.R.find(r=>r.a===a&&r.b===b),ko=P.R.filter(r=>!r.ok),nm=id=>esc((H.find(h=>h.id===id)||{}).name);
 return`<p class="dg-sum">${ko.length?`<span class="dg-ko">✗ ${ko.length} ping${ko.length>1?'s':''} sur ${P.R.length} échoue${ko.length>1?'nt':''}<\/span>`:`<span class="dg-ok">✓ Les ${P.R.length} pings réussissent<\/span>`}<\/p>
 <div class="dg-mx"><table><thead><tr><th>de ↓ vers →<\/th>${H.map(h=>`<th>${esc(h.name)}<small>${h.a}<\/small><\/th>`).join('')}<\/tr><\/thead><tbody>${H.map(a=>`<tr><th>${esc(a.name)}<\/th>${H.map(b=>{if(a===b)return'<td class="me">—<\/td>';const r=g(a.id,b.id);return`<td class="${r.ok?'ok':'ko'}" title="${r.ok?'réussi':esc(r.why)+' — touche pour savoir pourquoi'}"${r.ok?'':` data-whyf="${a.id}" data-whyd="${b.a}" role="button" tabindex="0"`}>${r.ok?'✓':'✗'}<\/td>`}).join('')}<\/tr>`).join('')}<\/tbody><\/table><\/div>
 ${ko.length?`<ul class="dg-pko">${ko.slice(0,12).map(r=>`<li>✗ ${nm(r.a)} → ${nm(r.b)} : ${esc(r.why||'échec')}<\/li>`).join('')}${ko.length>12?`<li>… et ${ko.length-12} autres<\/li>`:''}<\/ul><p class="sm-mut">Touche une case ✗ pour suivre le paquet saut par saut (🤔 Pourquoi ?).<\/p>`:''}`}
const LABS=S.LABS||[];
/* ---------- étape 7 : corriger un travail Packet Tracer (texte collé) ---------- */
const PTEX=`R1#show running-config
Building configuration...
hostname R1
!
interface GigabitEthernet0/0
 ip address 10.20.0.254 255.255.255.0
 duplex auto
 speed auto
!
interface GigabitEthernet0/1
 no ip address
 shutdown
!
end

R1#show arp
Protocol  Address          Age (min)  Hardware Addr   Type   Interface
Internet  10.20.0.254             -   0060.5C2B.1A01  ARPA   GigabitEthernet0/0
Internet  10.20.0.10              1   0001.6471.9C3D  ARPA   GigabitEthernet0/0

PC-X
C:\\>ipconfig /all

FastEthernet0 Connection:(default port)
   Physical Address................: 0001.6471.9C3D
   IPv4 Address....................: 10.20.0.10
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: ::
                                     10.20.0.254`;
function openPT(lid){const box=$('#smDg'),C=curLab();lid=lid!=null?lid:(C&&C.L?C.L.id:'');const txt=ST.ptText||'';const XL=C&&C.L&&C.L.exam?[C.L]:[],ALL=XL.concat(LABS);
 box.innerHTML=`<div class="sm-sheet sm-pts"><div class="sm-grab"><\/div><div class="sm-wh"><strong>📋 Corriger mon travail Packet Tracer<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">Tu fais le lab dans Packet Tracer, tu colles ici ce qu’affichent ses terminaux, et l’appli reconstruit ton réseau dans le simulateur pour le corriger. Aucun fichier .pkt n’est lu : seulement le texte.<\/p>
  <label class="pt-lab">Lab à corriger <select id="ptLab"><option value="">Aucun : juste diagnostiquer mon réseau<\/option>${ALL.map(l=>`<option value="${l.id}"${l.id===lid?' selected':''}>${l.lbl} · ${esc(l.t)}<\/option>`).join('')}<\/select><\/label>
  <details class="pt-guide"${txt?'':' open'}><summary>📝 Quoi copier dans Packet Tracer<\/summary><ol>
   <li><b>Noms<\/b> : donne aux équipements les noms du lab (<code>hostname R1<\/code> sur un routeur ; nom affiché pour un PC).<\/li>
   <li><b>Un ping depuis chaque PC<\/b> vers sa passerelle (ou un autre PC) : les switchs et routeurs notent alors où chaque PC est branché.<\/li>
   <li><b>Sur chaque routeur et switch<\/b> (onglet CLI) : <code>enable<\/code>, <code>terminal length 0<\/code> (pas de « --More-- »), puis
    <ul><li><code>show running-config<\/code> et <code>show cdp neighbors<\/code> (les câbles entre équipements Cisco) ;<\/li><li>switch : <code>show vlan brief<\/code> et <code>show mac address-table<\/code> ;<\/li><li>routeur : <code>show arp<\/code> ;<\/li><li>pour vérifier la sauvegarde : <code>show startup-config<\/code>.<\/li><\/ul><\/li>
   <li>Sélectionne le texte du CLI, copie-le et colle-le ci-dessous, appareil après appareil, <b>en gardant les lignes d’invite<\/b> (« R1#show running-config ») : c’est grâce à elles que l’appli sait quel appareil a affiché quoi.<\/li>
   <li><b>Pour chaque PC<\/b> : écris son nom sur une ligne, puis colle dessous ce qu’affiche <code>ipconfig /all<\/code> (Desktop → Command Prompt), avec la ligne <code>C:\\>ipconfig /all<\/code>.<\/li><\/ol>
   <details class="pt-ex"><summary>Voir un exemple de ce qu’il faut coller<\/summary><pre>${esc(PTEX)}<\/pre><\/details><\/details>
  <textarea id="ptTxt" class="pt-txt" spellcheck="false" autocapitalize="off" placeholder="Colle ici le texte de Packet Tracer…">${esc(txt)}<\/textarea>
  <div class="sm-row"><button class="sm-btn sm-go" data-ptgo>📋 Corriger<\/button><button class="sm-btn" data-ptclr>Effacer le texte<\/button><\/div>
  <div id="ptRes"><\/div><\/div>`;
 openOv(box);const ta=$('#ptTxt',box);ta.oninput=()=>{ST.ptText=ta.value;clearTimeout(openPT.h);openPT.h=setTimeout(saveST,600)};
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}
  if(t.closest('[data-ptecf]')&&openPT.res){const C2=curLab();if(C2&&C2.L.exam){closeOv(box);ecfFinish(C2,openPT.res,1)}return}
  if(t.closest('[data-ptclr]')){ta.value='';ST.ptText='';saveST();$('#ptRes',box).innerHTML='';return}
  if(t.closest('[data-ptgo]')){const z=$('#ptRes',box);if(!ta.value.trim()){z.innerHTML='<p class="dg-sum"><span class="dg-ko">✗ Rien à corriger : colle d’abord le texte de Packet Tracer.<\/span><\/p>';return}
   z.innerHTML='<p class="sm-mut">⏳ Je reconstruis ton réseau et je le fais tourner 2 minutes (simulées)…<\/p>';
   setTimeout(()=>{let r;const L=ALL.find(l=>l.id===$('#ptLab',box).value)||null;try{r=S.PT.correct(ta.value,L)}catch(err){z.innerHTML=`<p class="dg-sum"><span class="dg-ko">✗ Je n’arrive pas à lire ce texte (${esc(err.message)}).<\/span><\/p>`;return}openPT.r=r;z.innerHTML=ptReport(r,L);
   if(L&&L.exam&&C&&C.L===L&&!C.P.ecf.done&&r.tasks){const res=r.tasks.map(x=>x.st==='ok');z.insertAdjacentHTML('afterbegin',`<p class="ec-note ${S.ECF.note(L,res)>=10?'ok':'ko'}"><b>${S.ECF.note(L,res)}/20<\/b><span>Note de ton travail Packet Tracer (les critères « ? » comptent 0 : colle le texte qui manque).<\/span><\/p><div class="sm-row"><button class="sm-btn sm-go" data-ptecf>Enregistrer cette note et clore l’épreuve<\/button><\/div>`);openPT.res=res}z.scrollIntoView({behavior:'smooth',block:'start'})},40);return}
  const hb=t.closest('[data-pth]');if(hb){const li=hb.closest('li');li.querySelectorAll('.lb-h').forEach((x,i)=>{if(x.hidden&&!li.dataset.n)x.hidden=false});return}
  {const wc=t.closest('[data-whyf]');if(wc&&openPT.r){openWhy(wc.dataset.whyf,wc.dataset.whyd,openPT.r.net);return}}
  if(t.closest('[data-ptpa]')){const z=$('#ptPA',box);z.innerHTML='<p class="sm-mut">⏳ Test en cours…<\/p>';setTimeout(()=>{z.innerHTML=pingTable(S.pingAll(openPT.r.net))},30);return}
  const o=t.closest('[data-ptopen]');if(o&&openPT.r){const L=LABS.find(l=>l.id===o.dataset.ptopen);const id=newProject((L?'PT · '+L.lbl+' — '+L.t:'Packet Tracer · ')+(L?'':new Date().toLocaleDateString('fr-FR')),openPT.r.net.toJSON());closeOv(box);openProject(id);toast('Ton réseau Packet Tracer est ouvert dans le simulateur.')}}}
function ptReport(r,L){const I={ok:'✓',ko:'✗','?':'?',i:'ℹ'};let h=`<h3 class="pt-h">Résultat<\/h3><p class="dg-sum"><span class="dg-info">${r.count} appareil${r.count>1?'s':''} · ${r.links} câble${r.links>1?'s':''} retrouvé${r.links>1?'s':''}<\/span>`;
 if(r.tasks){const n=r.tasks.filter(t=>t.st==='ok').length,tot=r.tasks.filter(t=>t.st!=='i').length,q=r.tasks.filter(t=>t.st==='?').length;h+=`<span class="${n===tot?'dg-ok':'dg-ko'}">${n===tot?'✓':'✗'} ${n}/${tot} tâches justes<\/span>${q?`<span class="dg-warn">? ${q} à vérifier toi-même<\/span>`:''}`}
 h+='<\/p>';
 if(r.free&&r.free.length)h+=`<p class="pt-w">⚠ Appareils du lab que je n’ai pas trouvés dans le texte : <b>${r.free.map(esc).join(', ')}<\/b>. Vérifie leurs noms (hostname / nom du PC) ou colle leur texte.<\/p>`;
 if(r.miss&&r.miss.length)h+=`<p class="pt-w">⚠ Je ne sais pas où sont branchés : <b>${r.miss.map(esc).join(', ')}<\/b>. Colle <code>ipconfig /all<\/code> (adresse physique) et, après un ping depuis ces PC, la table MAC des switchs (<code>show mac address-table<\/code>) ou <code>show arp<\/code> du routeur.<\/p>`;
 if(r.tasks)h+=`<ol class="lb-tk pt-tk">${r.tasks.map(t=>`<li class="${t.st==='ok'?'ok':t.st==='?'?'q':''}"><span class="lb-ck" aria-label="${t.st}">${I[t.st]}<\/span><div><p>${esc(t.t)}<\/p>${t.st==='ko'?`<p class="lb-h" hidden>💡 ${esc(t.h)}<\/p><p class="lb-h lb-s" hidden>🔑 ${t.s}<\/p><button class="lb-hb" data-pth>Indice et solution<\/button>`:''}${t.st==='?'?`<p class="lb-h">${esc(t.why)}<\/p>`:''}<\/div><\/li>`).join('')}<\/ol>`;
 const F=S.diag(r.net).filter(f=>f.lvl!=='info'||!/non sauvegardée/.test(f.t));
 h+=`<h3 class="pt-h">🩺 Ce que le diagnostic voit dans ton réseau<\/h3>`+(F.length?`<ul class="dg-list">${F.map(f=>`<li class="dg-${f.lvl}"><span class="dg-ic">${LV[f.lvl][0]}<\/span><div><b>${esc(f.t)}<\/b>${f.w?`<p>${f.w}<\/p>`:''}${f.f?`<p class="dg-fix"><span>Pour corriger :<\/span> ${f.f}<\/p>`:''}<\/div><\/li>`).join('')}<\/ul>`:'<p class="dg-sum"><span class="dg-ok">✓ Aucune erreur trouvée.<\/span><\/p>');
 h+=`<div class="dg-pa"><div class="sm-row"><button class="sm-btn" data-ptpa>📶 Tester les pings entre tous les PC<\/button><button class="sm-btn sm-go" data-ptopen="${L?L.id:''}">🖧 Ouvrir mon réseau dans le simulateur<\/button><\/div><div id="ptPA"><\/div><\/div>`;
 if(r.notes.length||r.bad.length)h+=`<details class="pt-notes"><summary>Détails de la lecture (${r.notes.length+r.bad.length})<\/summary><ul>${r.notes.map(x=>`<li>${esc(x)}<\/li>`).join('')}${r.bad.slice(0,30).map(x=>`<li>Ligne non reprise : <code>${esc(x)}<\/code><\/li>`).join('')}<\/ul><p class="sm-mut">Une ligne non reprise est une commande que le simulateur ne connaît pas encore : elle est ignorée.<\/p><\/details>`;
 return h}

function curLab(){const P=ST.p&&ST.p[ST.cur];if(P&&P.rte&&S.ROUTES)return{P,L:S.ROUTES.gen(P.rte.seed,P.rte.niv)};if(P&&P.casse&&S.CASSE)return{P,L:{casse:1,id:'casse',lbl:'Dépannage',t:P.casse.src,tasks:[]}};if(P&&P.ecf&&S.ECF)return{P,L:S.ECF.gen(P.ecf.seed,P.ecf.size)};return P&&P.lab?{P,L:LABS.find(l=>l.id===P.lab)}:null}
/* ---------- Exercices de routes statiques ---------- */
function startRte(niv){if(!S.ROUTES)return;const seed=(Date.now()%1000000007)>>>0,L=S.ROUTES.gen(seed,niv);const id=newProject(`🛣 Routes — ${L.t}`,L.topo());Object.assign(ST.p[id],{rte:{seed,niv,t0:Date.now(),ck:0},ld:{},lsec:0,lmin:false});saveST();openProject(id);toast('Les interfaces sont prêtes : à toi d’ajouter les routes (ip route) sur chaque routeur.')}
function rteSol(r){return r.solDef?`<div class="rt-sol"><b>🔑 Deux solutions justes sur ${esc(r.nm)} (au bout de la ligne) :<\/b><p>Solution 1 — une route par réseau :<\/p>${r.solSpec.map(x=>`<code>${x}<\/code>`).join('')}<p>Solution 2 — une seule route par défaut :<\/p><code>${r.solDef[0]}<\/code><\/div>`:`<div class="rt-sol"><b>🔑 Ce qu’il fallait taper sur ${esc(r.nm)} :<\/b>${r.solSpec.map(x=>`<code>${x}<\/code>`).join('')}<p class="sm-mut">${esc(r.nm)} a deux voisins : une route précise par réseau (une route par défaut seule enverrait tout du même côté).<\/p><\/div>`}
function rteRow(x){const ok=x.lvl==='ok';return`<li class="${ok?'dg-ok':'dg-ko'}"><span class="dg-ic">${ok?'✓':'✗'}<\/span><div><p><b class="rt-b ${ok?'ok':'ko'}">${ok?'JUSTE':'FAUX'}<\/b> ${x.t}<\/p>${x.fix?`<p class="lb-h lb-s">🔧 À taper pour corriger : ${x.fix}<\/p>`:''}${x.alt?`<p class="lb-h">🔀 ${x.alt}<\/p>`:''}<\/div><\/li>`}
function rteHtml(R){const I={ok:'✓',ko:'✗',warn:'⚠',i:'ℹ'},C={ok:'dg-ok',ko:'dg-ko',warn:'dg-warn',i:'dg-info'};const bad=R.filter(r=>!r.ok).length;
 return`<p class="dg-sum">${bad?`<span class="dg-ko">✗ ${bad} routeur${bad>1?'s':''} à corriger<\/span>`:'<span class="dg-ok">✓ Tous les routeurs envoient chaque réseau du bon côté<\/span>'}<\/p>${R.map(r=>`<details class="cm-dev"${r.ok?'':' open'}><summary><b>${esc(r.nm)}<\/b> ${r.ok?'<span class="dg-ok">✓ JUSTE<\/span>':'<span class="dg-ko">✗ FAUX<\/span>'}<\/summary><ul class="dg-list">${r.rows.map(x=>rteRow(x)).join('')}<\/ul>${r.ok?'':rteSol(r)}<\/details>`).join('')}<p class="sm-mut">Pour retirer une route fausse : la même commande précédée de <code>no<\/code>. Vérifie ensuite avec <code>show ip route<\/code> (lignes S).<\/p>`}
function rteHist(){const H=(ST.rteH||[]).slice().reverse();return H.length?`<ul class="ec-hist">${H.slice(0,4).map(h=>`<li>Niveau ${h.n} · ${h.min} min · ${h.ck} correction${h.ck>1?'s':''} demandée${h.ck>1?'s':''} · ${new Date(h.d).toLocaleDateString('fr-FR')}<\/li>`).join('')}<\/ul>`:''}
/* ---------- ECF blanc (étape 10) ---------- */
const hm=ms=>{const s=Math.max(0,Math.round(ms/1000));return`${Math.floor(s/3600)} h ${String(Math.floor(s/60)%60).padStart(2,'0')} min`};
function ecfLeft(C){return C.L.dur*60000-(Date.now()-C.P.ecf.t0)}
function startEcf(size){if(!S.ECF)return;const seed=(Date.now()%1000000007)>>>0,L=S.ECF.gen(seed,size);const id=newProject(`ECF blanc — ${L.comp}`,L.topo());ST.p[id].ecf={seed,size,t0:Date.now()};ST.p[id].lmin=false;saveST();openProject(id);toast('ECF blanc lancé : lis tout le sujet avant de commencer. Bon courage !')}
/* 🛣 saisie des routes depuis le panneau (demande du 14/12/2026 : taper ses routes sans ouvrir chaque terminal) */
/* masques : « 255.255.255.128 » affiché avec son /25 (demande de Dimitri : retenir les /N en les voyant) ; le /N est en CSS (::after) pour ne pas être copié avec la commande */
function rteCidr(h){return String(h).replace(/\b255\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b(?![^<]*>)/g,(m)=>{const o=m.split('.').map(Number);if(o.some(x=>x>255))return m;const n=((o[0]<<24)|(o[1]<<16)|(o[2]<<8)|o[3])>>>0;const inv=(~n)>>>0;if(inv&(inv+1))return m;let b=0;for(let x=n;x;x=(x<<1)>>>0)b++;return`${m}<span class="rt-cidr" data-c="/${b}"><\/span>`})}
function rteNetEx(l){const a=S.ip.s(l.pa).split('.').map(Number),p=l.p,blk=2**(32-p),x=a[3],n=Math.floor(x/blk)*blk,b=n+blk-1,pre=a.slice(0,3).join('.');
 if(p===24)return`<p><b>Exemple avec ton exercice :<\/b> ${l.nm} a l’adresse ${a.join('.')} /24. En /24, les 3 premiers octets sont le réseau et le dernier octet est la machine : on remplace le dernier octet par 0 → réseau <b>${pre}.0<\/b>. Diffusion ${pre}.255, PC possibles de ${pre}.1 à ${pre}.254.<\/p>`;
 return`<p><b>Exemple avec ton exercice :<\/b> ${l.nm} a l’adresse <b>${a.join('.')} /${p}<\/b>.<\/p><ol class="rt-ex"><li>/${p} → masque 255.255.255.${256-blk}.<\/li><li>Taille du bloc : 256 − ${256-blk} = <b>${blk}<\/b>. Les réseaux commencent donc à 0, ${blk}, ${2*blk}, ${3*blk}${256/blk>4?'…':''} (on compte de ${blk} en ${blk}).<\/li><li>Dernier octet de l’adresse : ${x}. Le plus grand multiple de ${blk} qui ne dépasse pas ${x} est <b>${n}<\/b> (${n/blk} × ${blk}).<\/li><li>Réseau : <b>${pre}.${n}<\/b> /${p}. Diffusion : ${pre}.${b} (début du bloc suivant − 1). PC possibles : de ${pre}.${n+1} à ${pre}.${b-1}.<\/li><\/ol><p>C’est ce réseau, <b>${pre}.${n}<\/b>, qu’on écrit dans <code>ip route ${pre}.${n} 255.255.255.${256-blk} …<\/code>, jamais l’adresse du PC.<\/p>`}
function rteMemo(L){const R=[24,25,26,27,28,29,30].map(p=>{const blk=2**(32-p),last=256-blk;return`<tr><td><b>/${p}<\/b><\/td><td>255.255.255.${last}<\/td><td>${blk}<\/td><td>${blk-2}<\/td><\/tr>`}).join('');
 return`<details class="rt-bd"><summary>📏 Mémo des masques (/24 à /30)<\/summary><table class="ec-plan"><thead><tr><th>/N<\/th><th>Masque<\/th><th>Adresses<\/th><th>PC possibles<\/th><\/tr><\/thead><tbody>${R}<\/tbody><\/table>
 <p class="sm-mut">/N = nombre de bits à 1 dans le masque. /24 = 3 octets à 255 (3 × 8 = 24). Chaque bit de plus coupe le réseau en deux : /25 = 128 adresses, /26 = 64, /27 = 32… Taille du bloc = 256 − dernier octet du masque (256 − 192 = 64 pour /26). PC possibles = adresses − 2 (l’adresse du réseau et celle de diffusion). /30 = 2 adresses utiles : juste ce qu’il faut pour relier 2 routeurs.<\/p>
 <p><b>🧭 Trouver le réseau quand on a une adresse et son /N<\/b><\/p><ol class="rt-ex"><li>Le /N donne le masque (tableau ci-dessus).<\/li><li>Taille du bloc = 256 − dernier octet du masque.<\/li><li>Les réseaux commencent aux multiples de cette taille : 0, taille, 2 × taille…<\/li><li>Le réseau est le plus grand multiple qui ne dépasse pas le dernier octet de l’adresse. La diffusion est juste avant le réseau suivant.<\/li><\/ol>${L&&L.lans.length?rteNetEx(L.lans.find(l=>l.p>24)||L.lans[0]):''}<\/details>`}
function rteDv(C){const rs=C.L.rs;let v=C.P.rte.dv;if(!rs.some(r=>r.id===v))v=rs[0].id;return v}
function rteCmd(r){return`ip route ${S.ip.s(r.n)} ${S.ip.s(S.ip.pMask(r.p))}${r.ifn?' '+r.ifn:''}${r.nh!=null?' '+S.ip.s(r.nh):''}${r.ad&&r.ad!==1?' '+r.ad:''}`}
function rteList(C){const d=net.devs[rteDv(C)],R=(d&&d.cfg.run.routes)||[];const CK=R.length?S.ROUTES.check(C.L,net).find(r=>r.nm===d.name):null;return R.length?`<ul class="rt-ls">${R.map((r,i)=>{const x=CK&&CK.rows.find(y=>y.k===i),ok=x&&x.lvl==='ok';return`<li><b class="rt-b ${ok?'ok':'ko'}">${ok?'✓ JUSTE':'✗ FAUX'}<\/b><code>${rteCidr(esc(rteCmd(r)))}<\/code><button class="lb-hb" data-rtdel="${i}">✕ retirer<\/button><\/li>`}).join('')}<\/ul>`:'<p class="sm-mut">Aucune route tapée sur ce routeur pour l’instant.<\/p>'}
function rteTy(C){const L=C.L,dv=rteDv(C),R=L.rs.find(r=>r.id===dv);
 const nets=[['0.0.0.0','0.0.0.0','0.0.0.0 — route par défaut (tout le reste)']].concat(L.lans.map(l=>[S.ip.s(l.n),S.ip.s(S.ip.pMask(l.p)),`${S.ip.s(l.n)} /${l.p} — réseau de ${l.nm}`]),L.links.map(l=>[S.ip.s(l.n),'255.255.255.252',`${S.ip.s(l.n)} /30 — liaison ${L.rs[l.i].nm}–${L.rs[l.i+1].nm}`]));
 const nhs=[];for(const r of L.rs)for(const p of Object.keys(r.ifs).sort())nhs.push([r.ifs[p].ip,`${r.ifs[p].ip} — ${r.nm} ${p}`]);
 return`<div class="rt-ty" id="rtTy"><b>⌨️ Taper mes routes<\/b>
 <div class="rt-tabs" role="tablist">${L.rs.map(r=>`<button class="sm-btn${r.id===dv?' sm-go':''}" data-rtdv="${r.id}" role="tab" aria-selected="${r.id===dv}">${r.nm}<\/button>`).join('')}<\/div>
 <p class="sm-mut">Routes de <b>${R.nm}<\/b> (déjà branché sur : ${Object.keys(R.ifs).sort().map(p=>esc(p+' '+R.ifs[p].ip)).join(', ')}) :<\/p>
 <div id="rtLs">${rteList(C)}<\/div>
 <div class="rt-in"><span class="rt-pr">${R.nm}(config)#<\/span><input id="rtIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ip route réseau masque prochain-saut"><button class="sm-btn sm-go" data-rtadd>Entrée<\/button><\/div>
 <details class="rt-bd"><summary>🧱 M’aider à écrire la commande<\/summary>
  <label>1. Réseau à joindre <select id="rtN">${nets.map(x=>`<option value="${x[0]} ${x[1]}">${esc(x[2])}<\/option>`).join('')}<\/select><\/label>
  <label>2. Prochain saut (adresse du voisin) <select id="rtH">${nhs.map(x=>`<option value="${x[0]}">${esc(x[1])}<\/option>`).join('')}<\/select><\/label>
  <p class="sm-mut">Le masque est mis tout seul (celui du plan d’adressage, regarde son /N dans la liste). Le prochain saut doit être l’adresse du <b>voisin<\/b>, dans un réseau branché sur ${R.nm}.<\/p>
  <button class="sm-btn" data-rtbuild>➡ Écrire la commande dans la ligne<\/button><\/details>
 <div id="rtOut" aria-live="polite"><\/div><\/div>`}
function rteRun(id,line){const d=net.devs[id];if(!d)return null;const old=d.cli,out=[];let r={};d.cli={mode:'off',h:[]};
 const c={net,d,out:s=>out.push(...String(s).split('\n')),ask:(p,cb)=>{c.q=cb},coach:()=>{},busy:()=>{},changed:()=>{}};
 try{IOS.exec(c,'');for(const l of ['enable','configure terminal']){IOS.exec(c,l);if(c.q){c.q('');c.q=null}}out.length=0;r=IOS.exec(c,line)||{};if(c.q){c.q('');c.q=null}IOS.exec(c,'end')}finally{d.cli=old}
 const T=TERM[id];if(T&&T.out){T.out.push(d.name+'(config)#'+line,...out.filter(x=>x.trim()))}
 commit();const o=out.filter(x=>x.trim()&&!/^%SYS|configured from/i.test(x));return{out:o,fr:r.fr||'',ok:!!r.ok&&!o.some(x=>/^\s*%/.test(x))}}
function rteSend(C,line){line=line.trim();if(!line)return;const z=$('#rtOut'),dv=rteDv(C),nm=net.devs[dv].name;
 if(/^(en|enable|conf|configure|end|exit)\b/i.test(line)){z.innerHTML=`<p class="lb-h">ℹ Pas besoin ici : cette ligne est déjà en mode configuration (<code>${esc(nm)}(config)#<\/code>). Tape directement <code>ip route …<\/code>.<\/p>`;return}
 const d=net.devs[dv],before=(d.cfg.run.routes||[]).map(rteCmd);const R=rteRun(dv,line);let h;
 if(!R.ok&&window.TSSRFat)window.TSSRFat(false);if(!R.ok)h=`<div class="rt-v ko"><b class="rt-b ko">✗ FAUX<\/b> <code>${esc(line)}<\/code><\/div><p>${esc(nm)} a refusé la commande (message du routeur ci-dessous).<\/p>${R.out.length?`<pre class="rt-pre">${esc(R.out.join('\n'))}<\/pre>`:''}${R.fr?`<p class="lb-h">💬 ${R.fr}<\/p>`:''}<p class="lb-h">✍ Forme attendue : <code>ip route ADRESSE-DU-RÉSEAU MASQUE ADRESSE-DU-VOISIN<\/code> (3 valeurs après <code>ip route<\/code>).<\/p>`;
 else{const CK=S.ROUTES.check(C.L,net).find(r=>r.nm===nm),now=(d.cfg.run.routes||[]).map(rteCmd);let k=now.findIndex(c=>!before.includes(c));const dup=k<0;if(dup)k=now.findIndex(c=>c.replace(/\s+/g,' ')===line.replace(/\s+/g,' '));
  const x=CK&&CK.rows.find(r=>r.k===k),ok=x&&x.lvl==='ok';if(window.TSSRFat&&!dup)window.TSSRFat(ok);const left=CK?CK.rows.filter(r=>r.k==null&&r.lvl==='ko').length:0,bad=CK?CK.rows.filter(r=>r.k!=null&&r.lvl!=='ok').length:0;
  h=x?`<div class="rt-v ${ok?'ok':'ko'}"><b class="rt-b ${ok?'ok':'ko'}">${ok?'✓ JUSTE':'✗ FAUX'}<\/b><\/div>${dup?'<p class="sm-mut">(Cette route était déjà tapée.)<\/p>':''}<p>${x.t}<\/p>${x.fix?`<p class="lb-h lb-s">🔧 À taper pour corriger : ${x.fix}<\/p>`:''}${x.alt?`<p class="lb-h">🔀 ${x.alt}<\/p>`:''}`:`<p>${esc(line)}<\/p>`;
  h+=CK?(CK.ok?`<p class="rt-v ok">🎉 ${esc(nm)} est terminé : toutes ses routes sont justes.${C.L.rs.length>1?' Passe au routeur suivant.':''}<\/p>`:`<p class="sm-mut">${esc(nm)} : ${bad?`${bad} route${bad>1?'s':''} fausse${bad>1?'s':''} à retirer (✕ retirer), `:''}${left?`encore ${left} route${left>1?'s':''} à taper`:'plus aucune route à taper'}.<\/p>`):''}
 z.innerHTML=rteCidr(h);$('#rtLs').innerHTML=rteList(C);if(R.ok){const i=$('#rtIn');if(i){i.value='';i.focus()}}}
function ecfPlan(L){return`<table class="ec-plan"><thead><tr><th>Appareil<\/th><th>Interface<\/th><th>Adresse<\/th><th>Masque<\/th><th>Passerelle<\/th><\/tr><\/thead><tbody>${L.plan.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}<\/td>`).join('')}<\/tr>`).join('')}<\/tbody><\/table>`}
function ecfPanel(C){const L=C.L,E=C.P.ecf,T=L.ticket,done=E.done,left=ecfLeft(C);
 const head=`<div class="hd"><b>🎓 ECF blanc · ${esc(L.comp)}<\/b><span class="lb-pr ec-tm">${done?done.note+'/20':left>0?'⏱ '+hm(left):'⏰ temps écoulé'}<\/span><button class="sm-x" data-lmin aria-label="${C.P.lmin?'Agrandir':'Réduire'} le panneau">${C.P.lmin?'▴':'▾'}<\/button><\/div>`;
 const sujet=open=>`<details class="ms-tk"${open?' open':''}><summary>📄 Sujet · ${esc(T.prio)}<\/summary><p>${esc(T.ctx)}<\/p><b>Travail demandé<\/b><ul>${T.demande.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul><b>Plan d’adressage<\/b>${ecfPlan(L)}<b>Consignes<\/b><ul>${T.contraintes.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul><p class="ms-pt">🖥️ Dans Packet Tracer : ${esc(T.pt)}<\/p><\/details>`;
 if(!done)return head+`<div class="lb-body">${sujet(true)}<p class="ms-rc">📋 Barème (${L.tasks.length} critères, note sur 20) — rien ne se coche pendant l’épreuve :<\/p><ol class="lb-tk ec-bar">${L.tasks.map(t=>`<li><span class="lb-ck">◯<\/span><div><p>${esc(t.t)} <small class="ec-pt">${t.pts} pt${t.pts>1?'s':''}<\/small><\/p><\/div><\/li>`).join('')}<\/ol>
  <div class="sm-row lb-ft"><button class="sm-btn sm-go" data-ecfgo>✅ Terminer et corriger<\/button><button class="sm-btn" data-lpt>📋 Je l’ai fait dans Packet Tracer<\/button><button class="sm-btn" data-ecfnew="${L.size}">↺ Autre sujet<\/button><\/div><\/div>`;
 const ok=done.res.filter(Boolean).length;
 return head+`<div class="lb-body"><div class="ec-note ${done.note>=10?'ok':'ko'}"><b>${done.note}/20<\/b><span>${done.note>=10?'✓ Au-dessus de la moyenne':'✗ En dessous de la moyenne'} · ${ok}/${L.tasks.length} critères · ${done.min} min${done.pt?' · corrigé depuis Packet Tracer':''}<\/span><\/div>
  <ol class="lb-tk">${L.tasks.map((t,i)=>`<li class="${done.res[i]?'ok':'ec-ko'}"><span class="lb-ck">${done.res[i]?'✓':'✗'}<\/span><div><p>${esc(t.t)} <small class="ec-pt">${done.res[i]?t.pts:0}/${t.pts}<\/small><\/p>${done.res[i]?'':`<p class="lb-h lb-s">🔑 ${t.h2}<\/p>`}<\/div><\/li>`).join('')}<\/ol>
  <p>À retenir :<\/p><ul>${L.recap.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul>${sujet(false)}
  <div class="sm-row lb-ft">${S.CMP?'<button class="sm-btn" data-cmp>🔍 Comparer ma config à la solution<\/button>':''}<button class="sm-btn sm-go" data-ecfnew="court">Nouveau sujet court (1 h 30)<\/button><button class="sm-btn" data-ecfnew="complet">Nouveau sujet complet (3 h 30)<\/button><\/div><\/div>`}
function ecfFinish(C,res,pt){const L=C.L,E=C.P.ecf,note=S.ECF.note(L,res),min=Math.round((Date.now()-E.t0)/60000);E.done={res,note,min,pt:!!pt,at:Date.now()};
 ST.ecfH=(ST.ecfH||[]).concat([{d:Date.now(),c:L.comp,s:L.size,n:note,min}]).slice(-20);saveST();drawLab();toast(`ECF blanc corrigé : ${note}/20`)}
/* ---------- Casse mon réseau (étape 11) ---------- */
function startCasse(src,k){if(!S.CASSE)return;toast('⏳ Je cache les pannes et je vérifie qu’elles cassent bien quelque chose…');
 setTimeout(()=>{let j0,lbl,pw='';if(src==='cur'){const P=ST.p[ST.cur];if(!P){toast('Ouvre d’abord un projet.');return}j0=net.toJSON();lbl=P.n.replace(/^💥 Panne — /,'')}
  else{const L=S.ECF.gen((Date.now()%1000000007)>>>0,src);const N=S.Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);j0=N.toJSON();lbl=L.comp;pw='Mots de passe des équipements : enable secret « cisco », console « tssr ».'}
  const seed=(Date.now()*7%1000000007)>>>0,r=S.CASSE.make(j0,k,seed);
  if(!r){toast('Ton réseau doit d’abord marcher : au moins un ping réussi entre deux appareils, et une panne possible à cacher.');return}
  const id=newProject('💥 Panne — '+lbl,r.j);ST.p[id].casse={src:lbl,F:r.F,base:r.base,t0:Date.now(),h:{},pw,k:r.F.length,sol:S.CMP?S.CMP.snap(S.Net.from(j0)):null};saveST();openProject(id);
  toast(`💥 ${r.F.length} panne${r.F.length>1?'s':''} cachée${r.F.length>1?'s':''}. À toi de les trouver !`)},60)}
function casseSig(C){return C.P.casse.F.map(f=>S.CASSE.fixed(net,f)?1:0).join('')}
function cassePanel(C){const X=C.P.casse,F=X.F,st=F.map(f=>S.CASSE.fixed(net,f)),n=st.filter(Boolean).length,min=Math.round(((X.end||Date.now())-X.t0)/60000);
 return`<div class="hd"><b>💥 Dépannage · ${esc(X.src)}<\/b><span class="lb-pr">${n}/${F.length}<\/span><button class="sm-x" data-lmin aria-label="${C.P.lmin?'Agrandir':'Réduire'} le panneau">${C.P.lmin?'▴':'▾'}<\/button><\/div>
 <div class="lb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${F.length}" aria-valuenow="${n}"><i style="width:${100*n/F.length}%"><\/i><\/div><div class="lb-body">
 ${X.done?`<div class="lb-win"><b>🎉 Réseau réparé !<\/b><p class="sm-mut">${min} min · ${Object.values(X.h).filter(Boolean).length} indice(s)<\/p><ul>${F.map(f=>`<li>${esc(S.CASSE.txt(f,'t'))}<\/li>`).join('')}<\/ul><div class="sm-row"><button class="sm-btn sm-go" data-casnew>💥 Nouvelles pannes<\/button><button class="sm-btn" data-lall>Tous les labs<\/button><\/div><\/div>`:''}
 <details class="lb-no"${X.done?'':' open'}><summary>📘 La méthode<\/summary><p>${F.length} panne${F.length>1?'s':''} ${F.length>1?'ont été cachées':'a été cachée'} dans un réseau qui marchait. Cherche-les comme en entreprise : pars du symptôme (quel ping échoue ?) puis remonte les couches du modèle OSI, du bas vers le haut.<\/p><ol><li>Câbles et voyants (couche 1)<\/li><li>Adresse IP, masque, passerelle des postes (ipconfig)<\/li><li>VLAN et trunks (show vlan brief, show interfaces trunk)<\/li><li>Interfaces et routes des routeurs (show ip interface brief, show ip route)<\/li><li>Services : DHCP, NAT<\/li><\/ol>${X.pw?`<p class="sm-mut">🔑 ${esc(X.pw)}<\/p>`:''}<p class="sm-mut">Le compteur ${n}/${F.length} avance quand une panne est réparée.<\/p><\/details>
 <ol class="lb-tk">${F.map((f,i)=>{const h=X.h[i]||0,ok=st[i];return`<li class="${ok?'ok':''}"><span class="lb-ck">${ok?'✓':'◯'}<\/span><div><p>${ok||h>1||X.done?esc(S.CASSE.txt(f,'t')):'Panne '+(i+1)+' : cachée'}<\/p>${!ok&&!X.done?`${h>0?`<p class="lb-h">💡 ${S.CASSE.txt(f,'h1')}<\/p>`:''}${h>1?`<p class="lb-h lb-s">🔑 ${S.CASSE.txt(f,'h2')}<\/p>`:''}${h<2?`<button class="lb-hb" data-cah="${i}">${h?'Voir la panne et la correction':'Indice'}<\/button>`:''}`:''}<\/div><\/li>`}).join('')}<\/ol>
 <div id="casRes"><\/div>
 <div class="sm-row lb-ft">${X.done?'':'<button class="sm-btn sm-go" data-casv>🔎 Vérifier mon réseau<\/button>'}<button class="sm-btn" data-ldiag>🩺 Diagnostiquer<\/button>${X.sol?`<button class="sm-btn" data-cmp>🔍 Comparer à la config d’origine${X.done?'':' (révèle les pannes)'}<\/button>`:''}${X.done?'':'<button class="sm-btn" data-casnew>💥 Autres pannes<\/button>'}<\/div><\/div>`}
function casseHist(){const H=(ST.casH||[]).slice().reverse();return H.length?`<ul class="ec-hist">${H.slice(0,4).map(h=>`<li>${h.k} panne${h.k>1?'s':''} · ${h.min} min · ${h.h} indice(s) · ${new Date(h.d).toLocaleDateString('fr-FR')}<\/li>`).join('')}<\/ul>`:''}
function ecfHist(){const H=(ST.ecfH||[]).slice().reverse();return H.length?`<ul class="ec-hist">${H.slice(0,6).map(h=>`<li><b>${h.n}/20<\/b> · ${esc(h.c)} · ${h.s==='complet'?'complet':'court'} · ${h.min} min · ${new Date(h.d).toLocaleDateString('fr-FR')}<\/li>`).join('')}<\/ul>`:''}
function openLabs(){const box=$('#smDg'),done=ST.labs||{};let niv='';openLabs.mh=0;
 box.innerHTML=`<div class="sm-sheet sm-labs"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🎯 Labs guidés<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">Chaque lab ouvre un nouveau projet déjà câblé. Tu configures, et chaque tâche se coche toute seule quand elle est juste. Indices et solution si tu bloques.<\/p><div class="sm-row"><button class="sm-btn sm-go" data-ptopenbox>📋 Corriger mon travail Packet Tracer<\/button><\/div>
  ${S.ROUTES?`<div class="ec-box"><b>🛣 Exercices de routes statiques<\/b><p class="sm-mut">Un réseau de routeurs tiré au hasard, déjà adressé : tu ajoutes les <code>ip route<\/code> sur chaque routeur. « Corriger mes routes » explique chaque erreur et donne la solution. Un nouveau réseau à chaque fois.<\/p><div class="sm-row"><label class="pt-lab">Niveau <select id="rteN">${S.ROUTES.NIV.slice(1).map((x,i)=>`<option value="${i+1}"${i+1===(ST.rteN||1)?' selected':''}>${i+1} · ${x.d} — ${x.t}<\/option>`).join('')}<\/select><\/label><button class="sm-btn sm-go" data-rte>Nouvel exercice<\/button><\/div>${rteHist()}<\/div>`:''}
  ${S.CASSE?`<div class="ec-box"><b>💥 Casse mon réseau<\/b><p class="sm-mut">L’appli cache des pannes dans un réseau qui marche ; tu les retrouves avec ping, ipconfig et les commandes show. Indice possible, puis la solution.<\/p><div class="sm-row"><label class="pt-lab">Pannes <select id="casK"><option value="1">1<\/option><option value="2" selected>2<\/option><option value="3">3<\/option><\/select><\/label><button class="sm-btn sm-go" data-casse="court">Réseau d’entreprise simple<\/button><button class="sm-btn" data-casse="complet">Réseau à deux sites<\/button>${ST.p[ST.cur]?'<button class="sm-btn" data-casse="cur">Mon projet ouvert<\/button>':''}<\/div>${casseHist()}<\/div>`:''}
  ${S.ECF?`<div class="ec-box"><b>🎓 ECF blanc<\/b><p class="sm-mut">Un sujet tiré au hasard, chronométré, sans indice : tu configures (ici ou dans Packet Tracer), puis tu obtiens une note sur 20 et la correction de chaque critère.<\/p><div class="sm-row"><button class="sm-btn sm-go" data-ecf="court">Sujet court · 1 h 30<\/button><button class="sm-btn" data-ecf="complet">Sujet complet · 3 h 30<\/button><\/div>${ecfHist()}<\/div>`:''}
  <div class="lb-list">${LABS.map(l=>{let h='';if(l.mission&&!openLabs.mh){openLabs.mh=1;h+=`<h3 class="ms-h">💼 Missions en entreprise<\/h3><p class="sm-mut">Un ticket ou un cahier des charges, comme au travail : de stagiaire à professionnel. Moins de guidage, des contraintes à respecter, une recette (les tests de validation) et ta fiche d'intervention à rédiger. ★★★ = sans indice et dans le temps conseillé.<\/p>`}h+=l.niv!==niv?`<h4>${(niv=l.niv)}<\/h4>`:'';const st=(ST.mst||{})[l.id];return h+`<button class="lb-it${done[l.id]?' done':''}" data-lab="${l.id}"><span class="lb-n">${done[l.id]?'✓':(l.mission?'M'+l.n:l.n)}<\/span><span class="lb-t"><b>${esc(l.t)}<\/b><small>${l.mission?esc(l.ticket.de)+' · ':''}${l.tasks.length} ${l.mission?'critères':'tâches'} · ~${l.dur} min${l.hc?' · hors cours':''}${done[l.id]?' · réussi':''}${st?' · '+'★'.repeat(st)+'☆'.repeat(3-st):''}<\/small><\/span><span class="lb-go">›<\/span><\/button>`}).join('')}<\/div><\/div>`;openLabs.mh=0;
 openOv(box);
 box.onclick=e=>{const t=e.target;if(t===box||t.closest('[data-close]')){closeOv(box);return}if(t.closest('[data-ptopenbox]')){openPT('');return}if(t.closest('[data-rte]')){const k=+($('#rteN',box)||{}).value||1;ST.rteN=k;closeOv(box);startRte(k);return}const cs=t.closest('[data-casse]');if(cs){const k=+($('#casK',box)||{}).value||2;closeOv(box);startCasse(cs.dataset.casse,k);return}const ef=t.closest('[data-ecf]');if(ef){closeOv(box);startEcf(ef.dataset.ecf);return}const b=t.closest('[data-lab]');if(b){closeOv(box);startLab(b.dataset.lab)}}}
function startLab(lid){const L=LABS.find(l=>l.id===lid);if(!L)return;const id=newProject(`${L.lbl} — ${L.t}`,L.topo());ST.p[id].lab=L.id;ST.p[id].ld={};ST.p[id].lsec=0;ST.p[id].lmin=false;saveST();openProject(id);toast(L.mission?'Mission ouverte : lis le ticket dans le panneau.':'Lab ouvert : suis les tâches dans le panneau.')}
function labOk(C,i){const t=C.L.tasks[i];if(C.P.ld[i])return true;if(t.after!=null&&!C.P.ld[t.after])return false;try{return!!t.ok(net)}catch(e){return false}}
function labTick(){const C=curLab();if(!C||!C.L)return;
 if(C.L.casse){const g=casseSig(C);if(g!==labTick.cs){const prev=labTick.cs;labTick.cs=g;if(prev&&prev.length===g.length&&g.split('').some((x,i)=>x==='1'&&prev[i]==='0'))toast('✓ Une panne est réparée !');drawLab()}return}
 if(C.L.exam){if(!C.P.ecf.done){const m=$('#smLabP .ec-tm'),l=ecfLeft(C);if(m)m.textContent=l>0?'⏱ '+hm(l):'⏰ temps écoulé';if(l<=0&&!C.P.ecf.over){C.P.ecf.over=1;saveST();toast('⏰ Temps écoulé : clique sur « Terminer et corriger ».')}}return}
 C.P.ld=C.P.ld||{};let ch=false;
 if(C.L.mission&&!(ST.labs||{})[C.L.id]&&!document.hidden){C.P.lsec=(C.P.lsec||0)+.5;if(C.P.lsec%30===0){ch=true;const m=$('#smLabP .ms-tm');if(m)m.textContent=msTime(C)}}
 const st=C.L.tasks.map((t,i)=>{const ok=labOk(C,i);if(ok&&t.stick&&!C.P.ld[i]){C.P.ld[i]=1;ch=true}return ok});
 const sig=st.join('');if(sig!==labTick.sig){const prev=labTick.sig;labTick.sig=sig;
  if(prev&&prev.length===sig.length){const k=st.findIndex((x,i)=>x&&prev[i]==='f');if(k>=0)toast('✓ Tâche '+(k+1)+' réussie !')}
  if(C.L.rte&&st.every(Boolean)&&!C.P.rte.done){C.P.rte.done=Date.now();ST.rteH=(ST.rteH||[]).concat([{d:Date.now(),n:C.L.niv,min:Math.round((Date.now()-C.P.rte.t0)/60000),ck:C.P.rte.ck||0}]).slice(-20);ch=true;toast('🎉 Routes justes : tous les PC se joignent !')}
  if(!C.L.rte&&st.every(Boolean)&&!(ST.labs||{})[C.L.id]){ST.labs=ST.labs||{};ST.labs[C.L.id]=1;ch=true;if(C.L.mission){const k=msStars(C);C.P.lstar=k;ST.mst=ST.mst||{};ST.mst[C.L.id]=Math.max(ST.mst[C.L.id]||0,k);toast('🎉 Mission réussie ! '+'★'.repeat(k))}else toast('🎉 Lab réussi !')}
  drawLab(st)}
 if(ch)saveST()}
const msTime=C=>{const m=Math.floor((C.P.lsec||0)/60);return`⏱ ${m} / ${C.L.dur} min`};
/* ★★★ sans indice et dans le temps ; une étoile de moins par solution vue (au-delà d'une) ou si le temps conseillé est dépassé de plus de 50 % */
function msStars(C){const H=C.P.lh||{};const sol=Object.values(H).filter(h=>h>=2).length,ind=Object.values(H).filter(h=>h>=1).length;let k=3;if(ind)k--;if(sol>1)k--;if((C.P.lsec||0)/60>C.L.dur*1.5)k--;return Math.max(1,k)}
const nrm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function msFiche(C){const L=C.L,v=C.P.lfi||'',r=C.P.lfr;return`<div class="ms-fi"><b>📝 Ta fiche d'intervention<\/b><p class="sm-mut">Comme en entreprise : on clôture le ticket par écrit (traçabilité, demandée à l'examen). Écris : la demande, ce que tu as vérifié, la cause ou ton choix, ce que tu as fait, comment tu as vérifié, qui tu as informé.<\/p>
  <textarea data-lfi rows="6" placeholder="Demande : … Constat : … Fait : … Vérifié : … Informé : …">${esc(v)}<\/textarea><div class="sm-row"><button class="sm-btn sm-go" data-lfc>Comparer avec la fiche modèle<\/button><\/div>
  ${r?`<ul class="ms-ck">${L.fiche.map(([lb,kw])=>{const ok=kw.some(k=>nrm(v).includes(k));return`<li class="${ok?'ok':'ko'}">${ok?'✓':'✗'} ${esc(lb)}<\/li>`}).join('')}<\/ul><p class="sm-mut">Repérage par mots-clés : c'est une aide, relis la fiche modèle.<\/p><div class="ms-mod"><b>Fiche modèle<\/b>${L.modele.map(x=>`<p>${esc(x)}<\/p>`).join('')}<\/div>`:''}<\/div>`}
function msTicket(C,open){const T=C.L.ticket;return`<details class="ms-tk"${open?' open':''}><summary>🎫 ${esc(T.objet)}<\/summary><p class="ms-meta"><span>De : ${esc(T.de)}<\/span><span>Priorité : ${esc(T.prio)}<\/span><span class="ms-tm">${msTime(C)}<\/span><\/p><p>${esc(T.ctx)}<\/p><b>Demande<\/b><ul>${T.demande.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul>${T.contraintes.length?`<b>Contraintes<\/b><ul>${T.contraintes.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul>`:''}<p class="ms-pt">🖥️ Dans Packet Tracer : ${esc(T.pt)}<\/p><\/details>`}
function drawLab(st){const P=$('#smLabP');if(!P)return;const C=curLab();P.hidden=!(C&&C.L);if(P.hidden)return;
 if(C.L.exam){P.classList.toggle('min',!!C.P.lmin);P.oninput=null;P.innerHTML=ecfPanel(C);return}
 if(C.L.casse){P.classList.toggle('min',!!C.P.lmin);P.oninput=null;labTick.cs=casseSig(C);P.innerHTML=cassePanel(C);return}
 const L=C.L;st=st||L.tasks.map((t,i)=>labOk(C,i));labTick.sig=st.join('');const n=st.filter(Boolean).length,all=n===L.tasks.length,H=C.P.lh||{};
 P.classList.toggle('min',!!C.P.lmin);P.classList.toggle('big',!!C.P.lbig);
 P.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='rtIn'){e.preventDefault();rteSend(C,e.target.value)}};
 P.oninput=e=>{if(e.target.matches('[data-lfi]')){C.P.lfi=e.target.value;clearTimeout(drawLab.sv);drawLab.sv=setTimeout(saveST,600)}};
 P.innerHTML=`<div class="hd"><b>${L.mission?'💼':'🎯'} ${L.lbl} · ${esc(L.t)}<\/b>${L.hc?'<span class="lb-hc">hors cours<\/span>':''}<span class="lb-pr">${n}/${L.tasks.length}<\/span><button class="sm-x" data-lbig aria-label="${C.P.lbig?'Panneau normal':'Agrandir le panneau'}" title="${C.P.lbig?'Panneau normal':'Agrandir le panneau'}">${C.P.lbig?'⇤':'⇔'}<\/button><button class="sm-x" data-lmin aria-label="${C.P.lmin?'Agrandir':'Réduire'} le panneau">${C.P.lmin?'▴':'▾'}<\/button><\/div>
  <div class="lb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${L.tasks.length}" aria-valuenow="${n}"><i style="width:${100*n/L.tasks.length}%"><\/i><\/div>
  <div class="lb-body">
  ${L.mission?msTicket(C,!n):''}
  <details class="lb-no"${n||innerWidth<=640||L.mission?'':' open'}><summary>📘 La notion<\/summary><p>${esc(L.notion.quoi)}<\/p><dl>${L.notion.mots.map(([a,b])=>`<dt>${esc(a)}<\/dt><dd>${esc(b)}<\/dd>`).join('')}<\/dl><\/details>
  ${L.rte?`<details class="ms-tk" open><summary>📄 Plan d’adressage (déjà configuré)<\/summary>${rteCidr(ecfPlan(L))}<p class="sm-mut">Liaisons entre routeurs en /30 ; DCE = côté qui donne l’horloge (déjà réglée).<\/p><\/details>`:''}
  ${L.rte?rteTy(C)+rteMemo(L):''}
  ${L.mission?'<p class="ms-rc">✅ Critères de recette (se cochent tout seuls) :<\/p>':''}<ol class="lb-tk">${L.tasks.map((t,i)=>{const h=H[i]||0;return`<li class="${st[i]?'ok':''}"><span class="lb-ck" aria-label="${st[i]?'fait':'à faire'}">${st[i]?'✓':'◯'}<\/span><div><p>${esc(t.t)}<\/p>
   ${!st[i]?`${h>0?`<p class="lb-h">💡 ${esc(t.h1)}<\/p>`:''}${h>1?`<p class="lb-h lb-s">🔑 ${t.h2}<\/p>`:''}${h<2?`<button class="lb-hb" data-lh="${i}">${h?'Voir la solution':'Indice'}<\/button>`:''}`:''}<\/div><\/li>`}).join('')}<\/ol>
  ${all&&L.mission?`<div class="lb-win"><b>🎉 Mission réussie ! <span class="ms-st" aria-label="${C.P.lstar||msStars(C)} étoiles sur 3">${'★'.repeat(C.P.lstar||msStars(C))}${'☆'.repeat(3-(C.P.lstar||msStars(C)))}<\/span><\/b><p class="sm-mut">${msTime(C)} · ${Object.values(C.P.lh||{}).filter(Boolean).length} indice(s) utilisé(s)<\/p><p>À retenir :<\/p><ul>${L.recap.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul>${msFiche(C)}<div class="sm-row"><button class="sm-btn sm-go" data-lnext>Mission suivante ›<\/button><button class="sm-btn" data-lall>Toutes les missions<\/button><\/div><\/div>`:''}
  ${L.rte?`<div id="rtRes"><\/div>`:''}
  ${all&&L.rte?`<div class="lb-win"><b>🎉 Routes justes : tous les PC se joignent !<\/b><p>À retenir :<\/p><ul>${L.recap.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul><div class="sm-row"><button class="sm-btn sm-go" data-rtnew="${Math.min(5,L.niv+1)}">${L.niv<5?'Niveau suivant ›':'Un autre niveau 5'}<\/button><button class="sm-btn" data-rtnew="${L.niv}">Même niveau, autre réseau<\/button><\/div><\/div>`:''}
  ${all&&!L.mission&&!L.rte?`<div class="lb-win"><b>🎉 Lab réussi !<\/b><p>À retenir :<\/p><ul>${L.recap.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul><div class="sm-row"><button class="sm-btn sm-go" data-lnext>Lab suivant ›<\/button><button class="sm-btn" data-lall>Tous les labs<\/button><\/div><\/div>`:''}
  <div class="sm-row lb-ft">${L.rte?'<button class="sm-btn sm-go" data-rtck>🔎 Corriger mes routes<\/button><button class="sm-btn" data-rtnew="'+L.niv+'">🛣 Autre réseau<\/button>':''}<button class="sm-btn" data-ldiag>🩺 Diagnostiquer<\/button>${L.rte?'':'<button class="sm-btn" data-lpt>📋 Corriger dans Packet Tracer<\/button>'}<button class="sm-btn" data-lreset>↺ Recommencer<\/button><\/div><\/div>`}
function labClick(t){const C=curLab();if(!t.closest('#smLabP')||!C)return false;
 if(t.closest('[data-cmp]')){if(C.P.casse){const X=C.P.casse;if(!X.done&&!confirm('La comparaison montre directement les lignes changées, donc les pannes. Continuer ?'))return true;openCmp(S.CMP.compare(net,X.sol),'Ta config comparée à la config d’origine (avant les pannes)','Les lignes « manque » ou « en trop » sont les pannes, ou des changements que tu as faits en cherchant.')}
  else if(C.P.ecf){toast('⏳ Je construis la solution du sujet…');setTimeout(()=>openCmp(S.CMP.compare(net,S.CMP.ecfSol(C.L)),'Ta config comparée à la solution du sujet','Une ligne différente n’est pas forcément fausse : plusieurs solutions sont possibles (nom du pool DHCP, numéro d’ACL, réseau annoncé plus large…). Ce qui compte, c’est que le réseau marche et respecte le sujet : le barème fait foi.'),40)}return true}
 if(t.closest('[data-lmin]')){C.P.lmin=!C.P.lmin;saveST();drawLab();return true}
 if(t.closest('[data-lbig]')){C.P.lbig=!C.P.lbig;saveST();drawLab();return true}
 if(C.P.rte){const dv=t.closest('[data-rtdv]');if(dv){C.P.rte.dv=dv.dataset.rtdv;saveST();const y=$('#rtTy');if(y){y.outerHTML=rteTy(C);const i=$('#rtIn');i&&i.focus({preventScroll:true})}return true}
  if(t.closest('[data-rtadd]')){rteSend(C,$('#rtIn').value);return true}
  if(t.closest('[data-rtbuild]')){const i=$('#rtIn');i.value='ip route '+$('#rtN').value+' '+$('#rtH').value;i.focus();return true}
  const rd=t.closest('[data-rtdel]');if(rd){const d=net.devs[rteDv(C)],r=(d.cfg.run.routes||[])[+rd.dataset.rtdel];if(r){const R=rteRun(d.id,'no '+rteCmd(r));$('#rtLs').innerHTML=rteList(C);$('#rtOut').innerHTML=`<p class="${R.ok?'rt-ok':'rt-ko'}">${R.ok?'✓ Route retirée':'✗ Pas retirée'} : <code>no ${esc(rteCmd(r))}<\/code><\/p>`}return true}}
 if(t.closest('[data-rtck]')&&C.P.rte){const z=$('#rtRes');C.P.rte.ck=(C.P.rte.ck||0)+1;saveST();z.innerHTML=rteCidr(rteHtml(S.ROUTES.check(C.L,net)));z.scrollIntoView({block:'nearest',behavior:'smooth'});return true}
 const rn=t.closest('[data-rtnew]');if(rn){startRte(+rn.dataset.rtnew);return true}
 const h=t.closest('[data-lh]');if(h){const i=+h.dataset.lh;C.P.lh=C.P.lh||{};C.P.lh[i]=(C.P.lh[i]||0)+1;saveST();drawLab();return true}
 if(t.closest('[data-lfc]')){C.P.lfr=1;saveST();drawLab();return true}
 const ch=t.closest('[data-cah]');if(ch&&C.P.casse){const i=+ch.dataset.cah;C.P.casse.h[i]=(C.P.casse.h[i]||0)+1;saveST();drawLab();return true}
 if(t.closest('[data-casnew]')&&C.P.casse){startCasse('cur',C.P.casse.k||2);return true}
 if(t.closest('[data-casv]')&&C.P.casse){const z=$('#casRes'),X=C.P.casse;z.innerHTML='<p class="sm-mut">⏳ Je rejoue tous les pings qui marchaient avant les pannes…<\/p>';
  setTimeout(()=>{const bad=S.CASSE.check(net,X.base),left=X.F.filter(f=>!S.CASSE.fixed(net,f)).length;
   if(!bad.length&&!left){X.done=1;X.end=Date.now();ST.casH=(ST.casH||[]).concat([{d:Date.now(),k:X.F.length,min:Math.round((X.end-X.t0)/60000),h:Object.values(X.h).filter(Boolean).length}]).slice(-20);saveST();drawLab();toast('🎉 Réseau réparé !');return}
   z.innerHTML=`<p class="dg-sum">${bad.length?`<span class="dg-ko">✗ ${bad.length} ping${bad.length>1?'s':''} qui marchai${bad.length>1?'ent':'t'} avant échoue${bad.length>1?'nt':''} encore<\/span>`:'<span class="dg-ok">✓ Tous les pings marchent<\/span>'}${left?`<span class="dg-warn">? ${left} panne${left>1?'s':''} pas encore réparée${left>1?'s':''} (contournée${left>1?'s':''} peut-être : remets la configuration prévue)<\/span>`:''}<\/p>${bad.length?`<ul class="dg-list">${bad.slice(0,8).map(b=>`<li class="dg-ko"><span class="dg-ic">✗<\/span><div><b>${esc(b.a)} → ${esc(b.b)}<\/b><p>${esc(b.why||'')}<\/p><\/div><\/li>`).join('')}<\/ul>`:''}`},40);return true}
 const en=t.closest('[data-ecfnew]');if(en){if(C.P.ecf&&!C.P.ecf.done&&!confirm('Abandonner ce sujet et en tirer un autre ?'))return true;startEcf(en.dataset.ecfnew);return true}
 if(t.closest('[data-ecfgo]')){if(!confirm('Terminer l’épreuve et voir la correction ? Tu ne pourras plus modifier ce sujet.'))return true;const b=t.closest('[data-ecfgo]');b.disabled=true;b.textContent='⏳ Correction en cours…';
  setTimeout(()=>{const res=C.L.tasks.map(x=>{try{return!!x.ok(net)}catch(e){return false}});ecfFinish(C,res)},40);return true}
 if(t.closest('[data-ldiag]')){openDiag();return true}if(t.closest('[data-lpt]')){openPT(C.L.id);return true}if(t.closest('[data-lall]')){openLabs();return true}
 if(t.closest('[data-lnext]')){const k=LABS.indexOf(C.L);if(LABS[k+1])startLab(LABS[k+1].id);else openLabs();return true}
 if(t.closest('[data-lreset]')){if(confirm('Recommencer ce lab depuis le début ? Ta configuration actuelle de ce projet sera remplacée.')){C.P.d=C.L.topo();C.P.ld={};C.P.lh={};C.P.lsec=0;C.P.lstar=0;C.P.lfr=0;C.P.t=Date.now();saveST();openProject(ST.cur)}return true}
 return false}

/* ---------- horloge : temps réel, animation des trames, messages console ---------- */
function loop(){if(!root||root.closest('[hidden]')||root.hidden){clearInterval(loop.h);running=false;return}
 const ts=performance.now(),dt=Math.min(250,ts-(loop.l||ts));loop.l=ts;if(!step.on)net.run(dt*speed);
 const tr=net.trace;if(!step.on)for(let i=tr.length-1;i>=0&&tr[i].n>lastN;i--){if(anims.length<60)anims.push({f:tr[i].from.d,t:tr[i].to.d,k:tr[i].f.type,tag:tr[i].f.tag,t0:ts})}
 if(tr.length)lastN=tr[tr.length-1].n;
 const A=$('#smA',svg);if(A&&(anims.length||A.firstChild)){const D_=a=>a.slow?1100:speed>1?180:450;anims=anims.filter(a=>ts-a.t0<D_(a));
  A.innerHTML=anims.map(a=>{const F=net.devs[a.f],T=net.devs[a.t];if(!F||!T)return'';const u=(ts-a.t0)/D_(a),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,x=F.x+(T.x-F.x)*e,y=F.y+(T.y-F.y)*e;
   const ring=a.tag!=null?`<circle class="sm-pk tag" cx="${x}" cy="${y}" r="10"/>`:'';
   return ring+(a.k==='arp'?`<rect class="sm-pk arp" x="${x-6}" y="${y-6}" width="12" height="12" rx="3"/>`:`<circle class="sm-pk icmp" cx="${x}" cy="${y}" r="6.5"/>`)}).join('')}
 {let tid=W.id;if(tid&&W.tab==='con'){const c=net.conOf(tid);tid=c&&c.dev}if(tid&&TERM[tid]&&TERM[tid].flush)TERM[tid].flush()}
 if(!loop.b||ts-loop.b>250){loop.b=ts;drawBar();if(!loop.lb||ts-loop.lb>500){loop.lb=ts;labTick()}
  /* voyants des nœuds et liens : redessinés si un état a changé (ex. trunk négocié) */
  const sig=Object.values(net.devs).map(d=>(d.dh?d.dh.a:'')+(d.stpS?Object.values(d.stpS).map(v=>Object.keys(v).map(p=>p+v[p].st).join('')).join(''):'')+(d.hsrp?Object.values(d.hsrp).map(x=>x.st).join(''):'')).join(',')+net.links.map(l=>net.cableUp(l)?1:0).join('')+Object.values(net.devs).map(d=>isR(d)?RTR.names(d).join(','):isSw(d)?Object.keys(d.ports).map(p=>d.ports[p].link?SW.eff(net,d,p)[0]:'').join(''):'').join('');
  if(sig!==loop.sig){loop.sig=sig;drawLinks();drawDevs()}}}
function startLoop(){if(running)return;running=true;loop.l=0;loop.h=setInterval(loop,40)}

/* ---------- styles (préfixe sm-) ---------- */
const css=document.createElement('style');css.textContent=`
#simu{--dv-pc:var(--fg);--dv-laptop:var(--fg);--dv-server:var(--fg);--dv-switch:var(--fg);--dv-mls:var(--fg);--dv-router:var(--fg);--sm-r:16px;--sm-ok:#3fb950;--sm-ko:#f85149;--sm-glass:color-mix(in srgb,var(--surface) 82%,transparent);display:flex;flex-direction:column;gap:10px}
:root[data-look="warm"] #simu{--dv-pc:#5b9cf5;--dv-laptop:#8b8ff7;--dv-server:#b48af5;--dv-switch:#2fb6a3;--dv-mls:#3fa0c8;--dv-router:#f0884a}
#simu .sm-top{display:flex;gap:6px;align-items:center;padding:6px;border:1px solid var(--line);border-radius:var(--sm-r);background:var(--sm-glass);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#simu button{font-family:var(--f-ui)}
#simu .sm-top button{min-height:40px;padding:6px 12px;border-radius:12px;border:1px solid transparent;background:transparent;color:var(--fg);cursor:pointer;display:inline-flex;align-items:center;gap:6px;font:500 14px var(--f-ui);touch-action:manipulation;transition:background .15s}
#simu .sm-top button:hover:not(:disabled){background:var(--sunk)}
#simu .sm-top .sm-ibtn{width:40px;padding:0;justify-content:center;font-size:18px}
#simu .sm-proj{max-width:42vw;overflow:hidden;white-space:nowrap;border-color:var(--line)!important;background:var(--surface)!important}
#simu .sm-proj span{overflow:hidden;text-overflow:ellipsis}
#simu .sm-sp{flex:1}
#simu .sm-top .sm-help{background:var(--accent);color:var(--accent-ink);font-weight:600}
#simu .sm-top .sm-help:hover{background:var(--accent)!important;filter:brightness(1.08)}
#simu button:disabled{opacity:.35;cursor:default}
#simu .sm-dock{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px}
#simu{--smz:1}
#simu .sm-link.up .led.wait{fill:#f0b429;stroke:#f0b429;stroke-dasharray:2 2;filter:none}
#simu .sm-link.up .led.blk{fill:var(--surface);stroke:#f0b429;stroke-width:3;filter:none}
#simu .sm-legend i.blk{background:transparent;border:2.5px solid #f0b429;box-sizing:border-box}
#simu #smStep.on{background:var(--accent);color:var(--bg);border-color:var(--accent)}
#simu .sm-stepp{position:absolute;left:10px;bottom:10px;width:min(560px,calc(100% - 70px));max-height:min(62%,520px);overflow:auto;background:var(--sm-glass);backdrop-filter:blur(10px);border:1.5px solid var(--line);border-radius:16px;padding:10px 12px;z-index:5;box-shadow:0 8px 30px rgba(0,0,0,.25);font-size:calc(14px*var(--smz))}
#simu .sm-stepp .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;position:sticky;top:-10px;background:inherit;padding:2px 0 6px}
#simu .sm-stepp .tm{font-family:var(--f-mono,monospace);color:var(--muted);font-size:.9em}
#simu .sm-stepp .fl{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}
#simu .sm-stepp .fl button{font:inherit;font-size:.82em;padding:3px 9px;border-radius:999px;border:1.5px dashed var(--line);background:transparent;color:var(--muted);cursor:pointer}
#simu .sm-stepp .fl button.on{border-style:solid;color:var(--fg);background:var(--sunk)}
#simu .sm-stepp .ti{margin:2px 0;font-size:1.05em}#simu .sm-stepp .ft{margin:0 0 6px;color:var(--muted);font-size:.9em}#simu .sm-stepp .why{margin:0 0 8px;line-height:1.5}
#simu .sm-stepp dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 10px;margin:0;font-size:.92em}#simu .sm-stepp dt{color:var(--muted);font-weight:600}#simu .sm-stepp dd{margin:0;line-height:1.45;overflow-wrap:anywhere}
#simu .sm-stepp .hist{margin-top:8px}#simu .sm-stepp .hist ol{margin:6px 0 0;padding-left:18px;max-height:160px;overflow:auto}#simu .sm-stepp .hist button{font:inherit;font-size:.85em;background:none;border:0;color:var(--fg);text-align:left;cursor:pointer;padding:2px 0}#simu .sm-stepp .hist button.on{font-weight:700;text-decoration:underline}
#simu .sm-fk{display:inline-block;font:700 .72em var(--f-mono,monospace);padding:2px 6px;border-radius:6px;border:1.5px solid var(--line)}
:root[data-look="warm"] #simu .sm-fk.k-icmp{border-color:#58a6ff;color:#58a6ff}:root[data-look="warm"] #simu .sm-fk.k-arp{border-color:#f0b429;color:#c99410}:root[data-look="warm"] #simu .sm-fk.k-stp{border-color:#2fb6a3;color:#2fb6a3}:root[data-look="warm"] #simu .sm-fk.k-hsrp{border-color:#f0884a;color:#f0884a}:root[data-look="warm"] #simu .sm-fk.k-dhcp,:root[data-look="warm"] #simu .sm-fk.k-dns{border-color:#a371f7;color:#a371f7}
#simu .sm-stpc{padding:10px 12px;margin:10px 0;border:1.5px solid var(--line);border-radius:14px}
@media (min-width:900px){#simu .sm-stepp{left:auto;right:10px;top:10px;bottom:auto;width:min(440px,46%);max-height:calc(100% - 80px)}}
#simu .pt-lab{display:flex;flex-direction:column;gap:4px;margin:8px 0;font-weight:600}#simu .pt-lab select{font:inherit;font-weight:400;min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg);padding:4px 8px}
#simu .pt-guide{border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin:8px 0}#simu .pt-guide summary{cursor:pointer;font-weight:600}#simu .pt-guide li{margin:5px 0;line-height:1.45}
#simu .pt-ex pre{white-space:pre-wrap;font-size:12px;background:var(--sunk);padding:8px;border-radius:9px;max-height:240px;overflow:auto}
#simu .pt-txt{width:100%;box-sizing:border-box;min-height:180px;font:13px/1.4 var(--f-mono,monospace);border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:var(--fg);padding:9px;margin:6px 0;resize:vertical}
#simu .pt-h{margin:14px 0 4px;font-size:16px}#simu .pt-w{padding:8px 11px;border-radius:12px;border:2px dashed #e3a008;line-height:1.45}
#simu .pt-tk li.q{border-style:dotted}#simu .pt-tk li.q .lb-ck{border-style:dotted}#simu .pt-notes{margin-top:10px}#simu .pt-notes summary{cursor:pointer;color:var(--muted)}#simu .pt-notes li{font-size:13px;margin:3px 0}
#simu .md-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin:10px 0}
#simu .md-slot{position:relative;display:flex;flex-direction:column;gap:5px;padding:10px 12px;border-radius:14px;border:1.5px dashed var(--line);background:var(--surface)}
#simu .md-slot.on{border-style:solid;border-color:var(--accent)}#simu label.md-slot{cursor:pointer}#simu .md-slot small{color:var(--muted);font-family:var(--f-mono,monospace);font-size:12px}
#simu .md-slot select{font:inherit;min-height:38px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg);padding:4px 8px}
#simu .md-slot input[type=radio]{position:absolute;opacity:0;width:1px;height:1px}#simu label.md-slot b::before{content:'◯ ';color:var(--muted)}#simu label.md-slot.on b::before{content:'◉ ';color:var(--accent)}
#simu .md-warn{padding:9px 12px;border-radius:12px;border:2px dashed #e3a008;margin:8px 0;line-height:1.45}
#simu .sm-labp{position:absolute;left:10px;top:10px;width:min(400px,calc(100% - 70px));max-height:calc(100% - 70px);overflow:auto;background:var(--sm-glass);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1.5px solid var(--line);border-radius:16px;padding:10px 12px;z-index:4;box-shadow:0 8px 30px rgba(0,0,0,.22);font-size:calc(14px*var(--smz))}
@media (min-width:900px){#simu .sm-labp{width:min(500px,calc(100% - 70px))}#simu .sm-labp.big{width:min(860px,calc(100% - 70px));max-height:calc(100% - 20px)}}
#simu .sm-labp{overscroll-behavior:contain}#simu .sm-labp .ec-plan{display:block;overflow-x:auto;max-width:100%}
#simu .rt-ty{margin:8px 0;padding:8px 10px;border:1.5px solid var(--line);border-radius:12px;background:var(--sunk)}#simu .rt-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
#simu .rt-ls{list-style:none;margin:4px 0;padding:0}#simu .rt-ls li{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:3px 0}#simu .rt-ls code{white-space:normal}
#simu .rt-in{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0}#simu .rt-pr{font-family:ui-monospace,Consolas,monospace;font-size:.9em}#simu .rt-in input{flex:1;min-width:180px;font:inherit;font-family:ui-monospace,Consolas,monospace;font-weight:600;color:#0b5fc4;color:light-dark(#0b5fc4,#ffcf5c);caret-color:currentColor;padding:6px 8px;border-radius:8px;border:1.5px solid var(--line);background:var(--bg)}
#simu .rt-bd label{display:block;margin:4px 0}#simu .rt-bd select{display:block;width:100%;font:inherit;padding:4px;margin-top:2px}
#simu .rt-cidr::after{content:attr(data-c);margin-left:3px;padding:0 4px;border-radius:5px;font-weight:700;font-size:.85em;border:1px solid var(--accent,var(--line));color:var(--accent,var(--fg))}
#simu .rt-ex{margin:4px 0 6px;padding-left:22px}#simu .rt-ex li{margin:2px 0}
#simu .rt-b{display:inline-block;padding:1px 8px;border-radius:6px;font-weight:800;letter-spacing:.03em}#simu .rt-b.ok{border:2px solid var(--sm-ok)}#simu .rt-b.ko{border:2px dashed var(--sm-ko)}#simu .rt-v{margin:6px 0;font-size:1.05em}#simu .rt-sol{margin-top:6px;padding:6px 8px;border-radius:9px;background:var(--sunk)}#simu .rt-sol code{display:block;margin-top:3px}
#simu .rt-ok{border-left:4px solid var(--sm-ok);padding-left:6px}#simu .rt-ko{border-left:4px dashed var(--sm-ko);padding-left:6px}#simu .rt-pre{white-space:pre-wrap;font-size:.85em;margin:4px 0;padding:6px;border-radius:8px;background:var(--bg)}
#simu .sm-labp.min .lb-body{display:none}#simu .sm-labp.min{max-height:none}
#simu .sm-labp .hd{display:flex;align-items:center;gap:6px;flex-wrap:wrap}#simu .sm-labp .hd b{font-size:1em;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#simu .lb-hc,#simu .sm-labs small{color:var(--muted)}#simu .lb-hc{font-size:.78em;border:1px dashed var(--line);border-radius:999px;padding:1px 7px}
#simu .lb-pr{font-family:var(--f-mono,monospace);font-size:.9em;color:var(--muted)}
#simu .lb-bar{height:6px;border-radius:6px;background:var(--sunk);margin:6px 0 8px;overflow:hidden}#simu .lb-bar i{display:block;height:100%;background:var(--sm-ok);transition:width .3s}
#simu .lb-no{margin:0 0 6px;border:1px solid var(--line);border-radius:12px;padding:6px 10px}#simu .lb-no summary{cursor:pointer;font-weight:600}#simu .lb-no p{margin:6px 0}
#simu .lb-no dl{margin:0}#simu .lb-no dt{font-weight:600;margin-top:5px}#simu .lb-no dd{margin:0 0 0 2px;color:var(--muted)}
#simu .lb-tk{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
#simu .lb-tk li{display:flex;gap:8px;align-items:flex-start;padding:7px 9px;border-radius:12px;border:1.5px dashed var(--line)}
#simu .lb-tk li.ok{border-style:solid;border-color:color-mix(in srgb,var(--sm-ok) 55%,var(--line))}#simu .lb-tk li.ok p{color:var(--muted)}
#simu .lb-tk p{margin:0;line-height:1.4}#simu .lb-ck{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-weight:700;border:2px solid var(--muted);color:var(--muted);font-size:13px}
#simu .lb-tk li.ok .lb-ck{background:var(--sm-ok);border-color:var(--sm-ok);color:#fff}
#simu .lb-h{margin-top:5px!important;font-size:.92em;padding:5px 8px;border-radius:9px;background:var(--sunk)}#simu .lb-s code,#simu .dg-fix code,#simu .lb-win code{white-space:normal}
#simu .lb-hb{margin-top:5px;font:inherit;font-size:.85em;padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--fg);cursor:pointer}
#simu .l3-svg{width:100%;max-height:52vh;min-height:180px;display:block;margin:8px 0;background:var(--sm-bg2,rgba(127,127,127,.06));border-radius:10px}#simu .l3-ln{stroke:currentColor;stroke-width:2;opacity:.55}#simu .l3-if{font-size:11px;text-anchor:middle;fill:currentColor;opacity:.85}#simu .l3-net rect{fill:var(--bg,#fff);stroke-width:2.5}#simu .l3-nt{font:600 12px ui-monospace,monospace;text-anchor:middle;fill:currentColor}#simu .l3-hs{font-size:11px;text-anchor:middle;fill:currentColor;opacity:.75}#simu .l3-rt circle{fill:var(--accent,#4a6fa5);stroke:#fff;stroke-width:2}#simu .l3-rt text{font:700 11px system-ui;text-anchor:middle;fill:#fff}#simu .l3-tb{width:100%;border-collapse:collapse;font-size:.92em}#simu .l3-tb td,#simu .l3-tb th{border-bottom:1px solid rgba(127,127,127,.3);padding:4px 6px;text-align:left;vertical-align:top}#simu .l3-nb{margin:6px 0;padding-left:18px}
#simu .dc-fr{width:100%;height:60vh;border:1px solid rgba(127,127,127,.4);border-radius:8px;background:#fff;margin-top:8px}
#simu .cm-dev{border:1px solid rgba(127,127,127,.3);border-radius:10px;padding:6px 10px;margin:8px 0}#simu .cm-dev summary{cursor:pointer;display:flex;gap:8px;flex-wrap:wrap;align-items:center}#simu .cm-all{display:block;font-size:.85em;margin:6px 0;opacity:.85}#simu .cm-r{display:flex;gap:8px;align-items:baseline;padding:1px 4px;border-left:3px solid transparent}#simu .cm-r code{white-space:pre-wrap;word-break:break-word}#simu .cm-r small{opacity:.75;font-size:.8em}#simu .cm-in{padding-left:22px}#simu .cm-e{display:none;opacity:.7}#simu .cm-show .cm-e{display:flex}#simu .cm-m{border-left:3px solid #c0392b;background:rgba(192,57,43,.08)}#simu .cm-x{border-left:3px dashed #b9770e;background:rgba(185,119,14,.08)}#simu .cm-p{font-weight:600}#simu .cm-i{width:1.2em;text-align:center;flex:none}
#simu .wy-l{list-style:none;margin:8px 0;padding:0}#simu .wy-l li{display:flex;gap:8px;padding:6px 0;border-bottom:1px dashed var(--line)}#simu .wy-l li.wy-h{font-weight:700;border-bottom:1.5px solid var(--line);margin-top:6px}#simu .wy-l .dg-ko{border-left:3px dashed var(--line);padding-left:6px}#simu .dg-mx td.ko[data-whyf]{cursor:pointer;text-decoration:underline dotted}
#simu .ec-box{margin:10px 0;padding:10px 12px;border:1.5px solid var(--accent,var(--line));border-radius:12px;background:var(--surface)}#simu .ec-hist{margin:6px 0 0;padding-left:18px;font-size:.85em}#simu .ec-plan{border-collapse:collapse;font-size:.8em;margin:6px 0;width:100%}#simu .ec-plan td,#simu .ec-plan th{border:1px solid var(--line);padding:3px 5px;text-align:left}#simu .ec-pt{color:var(--muted);white-space:nowrap}#simu .ec-note{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;border:2px solid var(--line);margin:6px 0}#simu .ec-note b{font-size:1.8em}#simu .ec-note.ok{border-style:solid}#simu .ec-note.ko{border-style:dashed}#simu .ec-ko .lb-ck{font-weight:700}
#simu .ms-h{margin:16px 0 0;font-size:15px}#simu .ms-tk{margin:6px 0;padding:7px 10px;border:1.5px solid var(--accent,var(--line));border-radius:12px;background:var(--surface)}#simu .ms-tk summary{cursor:pointer;font-weight:700}
#simu .ms-tk p,#simu .ms-tk ul{margin:5px 0}#simu .ms-tk ul{padding-left:18px}#simu .ms-meta{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.85em;color:var(--muted)}#simu .ms-pt{font-size:.85em;color:var(--muted)}
#simu .ms-rc{margin:8px 0 2px;font-weight:600;font-size:.92em}#simu .ms-st{letter-spacing:2px}#simu .ms-fi{margin-top:9px;padding-top:8px;border-top:1px dashed var(--line)}
#simu .ms-fi textarea{width:100%;box-sizing:border-box;margin:6px 0;font:inherit;font-size:16px;padding:7px;border-radius:9px;border:1px solid var(--line);background:var(--surface);color:var(--fg)}
#simu .ms-ck{list-style:none;padding:0;margin:6px 0}#simu .ms-ck li{padding:2px 0}#simu .ms-ck li.ko{color:var(--muted)}#simu .ms-mod{margin-top:6px;padding:7px 9px;border-radius:9px;background:var(--sunk)}#simu .ms-mod p{margin:4px 0}
#simu .lb-win{margin-top:8px;padding:9px 11px;border-radius:12px;border:2px solid var(--sm-ok)}#simu .lb-win p,#simu .lb-win ul{margin:5px 0}
#simu .lb-ft{margin-top:8px}#simu .lb-ft .sm-btn{min-height:34px;font-size:.88em}
#simu .lb-list{display:flex;flex-direction:column;gap:6px;margin-top:6px}#simu .lb-list h4{margin:10px 0 2px;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
#simu .lb-it{display:flex;align-items:center;gap:10px;text-align:left;padding:9px 11px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer;font:inherit}
#simu .lb-it:hover{background:var(--sunk)}#simu .lb-t{flex:1;display:flex;flex-direction:column}#simu .lb-go{font-size:20px;color:var(--muted)}
#simu .lb-n{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:700;border:1.5px dashed var(--line)}#simu .lb-it.done .lb-n{border:2px solid var(--sm-ok);color:var(--sm-ok)}
#simu .dg-sum{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}#simu .dg-sum span{padding:3px 10px;border-radius:999px;font-weight:600;font-size:13px}
#simu .dg-ko{border:2px solid var(--sm-ko)}#simu .dg-warn{border:2px dashed #e3a008}#simu .dg-info{border:1px dotted var(--muted)}#simu .dg-ok{border:2px solid var(--sm-ok)}
#simu .dg-list{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:7px}
#simu .dg-list li{display:flex;gap:10px;padding:9px 11px;border-radius:13px;background:var(--surface)}#simu .dg-list li.dg-ko{border:2px solid var(--sm-ko)}#simu .dg-list li.dg-warn{border:2px dashed #e3a008}#simu .dg-list li.dg-info{border:1px dotted var(--line)}
#simu .dg-list p{margin:4px 0 0;line-height:1.45}#simu .dg-ic{flex:none;font-weight:700;width:22px;text-align:center;font-size:16px}
#simu .dg-fix span{font-weight:600}#simu .dg-mode{font-family:var(--f-mono,monospace);font-size:.85em;color:var(--muted);margin-right:3px}
#simu .dg-open{margin-top:6px;min-height:32px;font-size:13px}#simu .dg-pa{margin-top:14px;padding-top:10px;border-top:1px solid var(--line)}#simu .dg-note{margin-top:12px}
#simu .dg-mx{overflow:auto;margin:6px 0}#simu .dg-mx table{border-collapse:collapse;font-size:13px}#simu .dg-mx th,#simu .dg-mx td{border:1px solid var(--line);padding:4px 7px;text-align:center}
#simu .dg-mx th small{display:block;font-weight:400;color:var(--muted);font-family:var(--f-mono,monospace);font-size:11px}#simu .dg-mx td.ok{color:var(--sm-ok);font-weight:700}#simu .dg-mx td.ko{color:var(--sm-ko);font-weight:700;background:color-mix(in srgb,var(--sm-ko) 10%,transparent)}#simu .dg-mx td.me{color:var(--muted)}
#simu .dg-pko{margin:6px 0;padding-left:18px;font-size:13px}
@media (max-width:640px){#simu .sm-labp{left:6px;right:6px;width:auto;top:auto;bottom:6px;max-height:48%;font-size:13px}#simu.stepping .sm-labp{display:none}}
@media (min-width:900px){#simu.stepping .sm-labp{max-height:calc(100% - 80px)}}
@media (max-width:640px){#simu .sm-stepp{left:6px;right:6px;width:auto;bottom:6px;max-height:46%;font-size:13px}#simu .sm-stepp .hd .sm-btn{padding:7px 10px}}

#simu .sm-link .kb circle{fill:var(--surface);stroke:var(--line);stroke-width:1.5}#simu .sm-link .kb text{font:700 10px var(--f-mono,monospace);fill:var(--fg);pointer-events:none}
#simu .sm-link.bad .kb circle{fill:var(--sm-ko);stroke:var(--sm-ko)}#simu .sm-link.bad .kb text{fill:#fff}
#simu .sm-link.k-serial .w{stroke-width:3}:root[data-look="warm"] #simu .sm-link.k-serial.up .w{stroke:#e5534b}
#simu .sm-link.con .w{stroke:#58a6ff;stroke-width:2.5;stroke-opacity:.85}#simu .sm-link.con .kb circle{stroke:#58a6ff}
:root[data-look="warm"] #simu .sm-link.k-cross .kb circle{stroke:#a371f7}:root[data-look="warm"] #simu .sm-link.k-straight .kb circle{stroke:var(--muted)}
#simu .sm-cks{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
#simu .sm-ck{display:flex;gap:12px;align-items:flex-start;text-align:left;padding:10px 12px;border:1.5px solid var(--line);border-radius:14px;background:var(--surface);color:var(--fg);cursor:pointer;font:inherit}
#simu .sm-ck:hover{background:var(--sunk)}#simu .sm-ck.on{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 35%,transparent)}
#simu .sm-ck .ci{flex:0 0 30px;height:30px;border-radius:50%;display:grid;place-items:center;font:700 14px var(--f-mono,monospace);border:2px solid var(--line);background:var(--bg)}
#simu .sm-ck b{display:block;font-size:15px}#simu .sm-ck small{display:block;color:var(--muted);font-size:12.5px;line-height:1.4;margin-top:2px}
#simu .sm-ck.k-console .ci{border-color:#58a6ff;color:#58a6ff}:root[data-look="warm"] #simu .sm-ck.k-cross .ci{border-color:#a371f7}:root[data-look="warm"] #simu .sm-ck.k-serialDCE .ci,:root[data-look="warm"] #simu .sm-ck.k-serialDTE .ci{border-color:#e5534b}

@media (max-width:420px){#simu .sm-tabs button{padding-left:8px;padding-right:8px;font-size:13px;white-space:nowrap}}
#simu .sm-body{zoom:var(--smz)}
#simu .sm-out{color:#d5dce4;line-height:1.55}
#simu .sm-az{font-weight:700;font-size:14px!important;letter-spacing:-.02em}
#simu .sm-dh{border:1.5px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--surface);display:flex;flex-direction:column;gap:6px}
#simu .sm-dh p{margin:0}#simu .sm-dh.ko{border-style:dashed}#simu .sm-dh.wait{opacity:.85}
#simu .sm-kv{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--line)}#simu .sm-kv span{color:var(--muted)}
#simu .sm-svc{border:1px solid var(--line);border-radius:16px;padding:12px 14px;background:var(--surface);display:flex;flex-direction:column;gap:8px}
#simu .sm-svc h4{margin:0;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:16px}
#simu .sm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#simu .sm-sw{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:500;cursor:pointer}#simu .sm-sw input{width:20px;height:20px;accent-color:var(--accent);margin:0}
@media (min-width:1100px){#simu .sm-out{font-size:14px}}
body.simfull{padding-left:0!important;overflow:hidden}
body.simfull :is(.side,.scrim,header,main > .wrap > .foot,#ecfTimer,#fatBox){display:none!important}
body.simfull #simu{position:fixed;inset:0;z-index:70;background:var(--bg);padding:calc(env(safe-area-inset-top,0px) + 10px) 12px calc(env(safe-area-inset-bottom,0px) + 8px);box-sizing:border-box;gap:8px}
body.simfull #simu .sm-stage{flex:1;height:auto;min-height:0}
body.simfull #simu .sm-foot-note{display:none}
body.simfull #smFull{background:var(--sunk)}
@media (min-width:1100px){
 body.simfull #simu.simwin{padding-right:calc(min(44vw,720px) + 24px)}
 body.simfull #simu #smWin{left:auto;right:12px;top:10px;bottom:10px;width:min(44vw,720px);background:none;backdrop-filter:none;-webkit-backdrop-filter:none;pointer-events:none;align-items:stretch;animation:none}
 body.simfull #simu #smWin .sm-sheet{pointer-events:auto;max-width:none;height:100%;max-height:none;border-radius:20px;box-shadow:0 12px 40px rgba(0,0,0,.22)}
 body.simfull #simu .sm-out{font-size:15px}
}
/* PC (15/12/2026) : la console d'un appareil s'ouvre en panneau à droite, sans flou, avec ou sans plein écran ;
   les consignes du lab (à gauche) restent visibles et la zone de saisie ne bouge plus. */
@media (min-width:1100px){
 #simu.simwin{padding-right:calc(min(42vw,680px) + 20px)}
 body:not(.simfull) #simu #smWin{left:auto;right:12px;top:72px;bottom:12px;width:min(42vw,680px);background:none;backdrop-filter:none;-webkit-backdrop-filter:none;pointer-events:none;align-items:stretch;animation:none;z-index:80}
 body:not(.simfull) #simu #smWin .sm-sheet{pointer-events:auto;max-width:none;height:100%;max-height:none;border-radius:20px;box-shadow:0 12px 40px rgba(0,0,0,.28)}
 body.simfull #simu.simwin{padding-right:calc(min(42vw,680px) + 24px)}
 body.simfull #simu #smWin{width:min(42vw,680px)}
 #simu #smWin .sm-sheet{padding-top:10px;gap:8px}
 #simu #smWin .sm-sheet:has(.sm-term){overflow:hidden}
 #simu #smWin .sm-body:has(>.sm-term){overflow:hidden}
 #simu #smWin .sm-term{flex:1 1 auto;min-height:0}
 #simu #smWin .sm-out{flex:1;min-height:0}
 #simu #smWin .sm-keys,#simu #smWin .sm-tnote{display:none}
 #simu #smWin .sm-why{flex:none;height:96px;max-height:96px;overflow:auto;font-size:13.5px}
 #simu #smWin .sm-why[hidden],#simu #smWin .sm-why:empty{display:block!important;visibility:hidden}
 #simu #smWin .sm-sugg{min-height:31px}
 #simu #smWin .sm-sugg{flex:none;flex-wrap:nowrap;overflow-x:auto}
 #simu.simwin .sm-labp,#simu.simwin .sm-labp.big{width:min(400px,calc(100% - 70px))}
}
#simu .sm-dock{-webkit-mask-image:linear-gradient(90deg,#000 92%,transparent);mask-image:linear-gradient(90deg,#000 92%,transparent)}
#simu .sm-dock button{flex:1 0 auto;min-width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 6px 6px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--fg);font:500 12px var(--f-ui);cursor:pointer;touch-action:manipulation;transition:transform .12s,border-color .15s,background .15s}
#simu .sm-dock button:hover{border-color:var(--muted)}#simu .sm-dock button:active{transform:scale(.96)}
#simu .sm-dock button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
#simu .sm-dock .sep{flex:0 0 1px;min-width:1px;padding:0;border:0;background:var(--line);margin:6px 2px}
#simu .sm-dock .em{font-size:20px;line-height:24px}
@media (max-width:420px){#simu .sm-dock button{flex:0 0 auto;min-width:56px;padding:6px 3px;font-size:11px}#simu .sm-top .lbl{display:none}#simu .sm-proj{max-width:34vw}#simu .sm-top{gap:2px}#simu .sm-top button{padding:6px 9px}}
#simu .sm-ico .b{fill:none;stroke:currentColor;stroke-width:2}#simu .sm-ico .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.7}#simu .sm-ico .l{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-ico.t-pc,#simu .sm-chip.t-pc{color:var(--dv-pc)}#simu .sm-ico.t-laptop,#simu .sm-chip.t-laptop{color:var(--dv-laptop)}#simu .sm-ico.t-server,#simu .sm-chip.t-server{color:var(--dv-server)}#simu .sm-ico.t-switch,#simu .sm-chip.t-switch{color:var(--dv-switch)}#simu .sm-ico.t-mls,#simu .sm-chip.t-mls{color:var(--dv-mls)}#simu .sm-ico.t-router,#simu .sm-chip.t-router{color:var(--dv-router)}
#simu .sm-dock button.on .sm-ico{color:inherit}
#simu .sm-stage{position:relative;height:max(380px,calc(100dvh - 250px));border:1px solid var(--line);border-radius:20px;background:radial-gradient(120% 90% at 50% 0%,color-mix(in srgb,var(--surface) 70%,transparent),var(--sunk) 70%);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
#simu .sm-stage.grab{cursor:grabbing}
#simu .sm-stage svg{width:100%;height:100%;display:block}
#simu .sm-gd{fill:var(--muted);opacity:.22}
#simu .sm-dev{cursor:pointer;--dv:var(--fg)}#simu .sm-dev .hit{fill:transparent}
#simu .sm-dev.t-pc{--dv:var(--dv-pc)}#simu .sm-dev.t-laptop{--dv:var(--dv-laptop)}#simu .sm-dev.t-server{--dv:var(--dv-server)}#simu .sm-dev.t-switch{--dv:var(--dv-switch)}#simu .sm-dev.t-mls{--dv:var(--dv-mls)}#simu .sm-dev.t-router{--dv:var(--dv-router)}
#simu .sm-dev .tile{fill:var(--surface);stroke:var(--dv);stroke-opacity:.45;stroke-width:1.5;filter:drop-shadow(0 4px 10px rgba(0,0,0,.25));transition:stroke-opacity .15s}
#simu .sm-dev:hover .tile{stroke-opacity:.9}
#simu .sm-dev .ic{color:var(--dv)}#simu .sm-dev .b{fill:none;stroke:currentColor;stroke-width:2.2}#simu .sm-dev .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.6}#simu .sm-dev .l{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-dev .dot{fill:var(--line);stroke:var(--surface);stroke-width:2}#simu .sm-dev .dot.on{fill:var(--sm-ok);filter:drop-shadow(0 0 4px var(--sm-ok))}
#simu .sm-dev.sel .tile{stroke-opacity:1;stroke-width:2.5;stroke-dasharray:6 4}
#simu .sm-dev .pill{fill:var(--surface);stroke:var(--line)}
#simu .sm-dl{font:600 12.5px var(--f-ui);fill:var(--fg)}
#simu .sm-sub{font:11px var(--f-mono);fill:var(--muted)}#simu .sm-note{font:italic 600 11.5px var(--f-ui);fill:var(--fg);opacity:.85;paint-order:stroke;stroke:var(--sunk,#111);stroke-width:3px}
#simu .sm-z .zf{fill-opacity:.07;stroke-width:2.5;stroke-dasharray:10 7}#simu .sm-z .zhit{fill:none;stroke:transparent;stroke-width:22;pointer-events:stroke;cursor:move}
#simu .sm-z .zl{cursor:move}#simu .sm-z .zl rect{fill:var(--surface);stroke-width:2}#simu .sm-z .zl text{font:700 13px var(--f-ui);fill:var(--fg)}
#simu .sm-z .zr{fill:var(--surface);stroke-width:2.5;cursor:nwse-resize}#simu .sm-z .zri{stroke-width:2;pointer-events:none}
#simu .sm-notebox{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted);margin:6px 0}#simu .sm-notebox textarea,#simu .sm-notebox input{font:14px var(--f-ui);background:var(--sunk);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:7px 9px;resize:vertical}
#simu .sm-top{overflow-x:auto;scrollbar-width:thin}#simu .sm-top>*{flex:none}#simu .sm-wh .sm-name{border-color:var(--line);border-style:dashed}#simu .sm-pen{color:var(--muted);margin-left:-4px;font-size:15px}
#simu .sm-zcs{display:flex;gap:8px;flex-wrap:wrap}#simu .sm-zcs button{width:40px;height:40px;border-radius:50%;border:3px solid var(--zc);background:color-mix(in srgb,var(--zc) 25%,transparent);color:var(--fg);font-weight:700;font-size:16px;cursor:pointer}#simu .sm-zcs button.on{outline:2px solid var(--fg);outline-offset:2px}#simu .sm-sub.no{font-style:italic;opacity:.7}
#simu .sm-link .w{stroke:var(--muted);stroke-opacity:.75;stroke-width:2.5;stroke-linecap:round}
#simu .sm-link.down .w{stroke:var(--sm-ko);stroke-opacity:.8;stroke-dasharray:7 6}
#simu .sm-link.trunk .tw{stroke:var(--dv-switch);stroke-opacity:.3;stroke-width:8;stroke-linecap:round}
#simu .sm-link.trunk .w{stroke:var(--dv-switch);stroke-opacity:.95;stroke-width:3}
#simu .sm-link .hit{stroke:transparent;stroke-width:22;cursor:pointer}
#simu .sm-link .led{stroke:var(--sunk);stroke-width:2}#simu .sm-link.up .led{fill:var(--sm-ok);filter:drop-shadow(0 0 3px var(--sm-ok))}#simu .sm-link.down .led{fill:var(--sm-ko);filter:drop-shadow(0 0 3px var(--sm-ko))}
#simu .sm-pl{cursor:grab;touch-action:none;font:10.5px var(--f-mono);fill:var(--muted);paint-order:stroke;stroke:var(--sunk);stroke-width:4px;stroke-linejoin:round}
#simu .sm-pk{pointer-events:none}#simu .sm-pk.icmp{fill:#58a6ff;filter:drop-shadow(0 0 5px #58a6ff)}#simu .sm-pk.arp{fill:#f0b429;filter:drop-shadow(0 0 5px #f0b429)}#simu .sm-pk.tag{fill:none;stroke:var(--dv-switch);stroke-width:2;stroke-dasharray:3 3}
#simu .sm-zoom{position:absolute;right:10px;bottom:10px;display:flex;flex-direction:column;gap:2px;padding:3px;border:1px solid var(--line);border-radius:14px;background:var(--sm-glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
#simu .sm-zoom button{width:40px;height:40px;border-radius:11px;border:0;background:transparent;color:var(--fg);font:600 18px var(--f-ui);cursor:pointer}#simu .sm-zoom button:hover{background:var(--sunk)}
#simu .sm-tip{position:absolute;left:10px;right:66px;top:10px;display:flex;gap:8px;align-items:center;background:var(--sm-glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid var(--accent);border-radius:14px;padding:6px 6px 6px 14px;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.25)}
#simu .sm-tip span{flex:1}
#simu .sm-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:var(--muted);pointer-events:none;line-height:1.6}
#simu .sm-legend{position:absolute;left:10px;bottom:10px;display:flex;gap:10px;font-size:11.5px;color:var(--muted);background:var(--sm-glass);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid var(--line);border-radius:10px;padding:5px 9px;pointer-events:none}
#simu .sm-legend i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;vertical-align:0}
#simu .sm-stat{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--muted);padding:0 4px}
#simu .sm-x,#simu .sm-ib{min-width:40px;min-height:40px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:12px;font-size:16px;cursor:pointer}
#simu .sm-ib{font-weight:700}
#simu .sm-ov{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.45);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center}
#simu .sm-ov[hidden]{display:none}#simu #smHelp{z-index:85}
#simu .sm-ov.in{animation:smFade .18s ease-out}#simu .sm-ov.in .sm-sheet{animation:smUp .24s cubic-bezier(.2,.9,.3,1)}
@keyframes smFade{from{background:rgba(0,0,0,0)}}@keyframes smUp{from{transform:translateY(40px);opacity:.4}}
@media (prefers-reduced-motion:reduce){#simu .sm-ov.in,#simu .sm-ov.in .sm-sheet{animation:none}}
#simu .sm-sheet{position:relative;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:22px 22px 0 0;width:100%;max-width:680px;max-height:86dvh;overflow:auto;padding:8px 16px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;gap:10px;box-shadow:0 -10px 40px rgba(0,0,0,.35)}
#simu .sm-grab{width:38px;height:5px;border-radius:3px;background:var(--line);margin:2px auto 0;flex:none}
#simu .sm-big{height:86dvh}
@media (min-width:760px){#simu .sm-ov{align-items:center}#simu .sm-sheet{border-radius:22px;max-height:90vh;padding-top:14px}#simu .sm-grab{display:none}#simu .sm-big{height:min(780px,90vh)}}
@media (max-width:759px){#simu .sm-big{position:fixed;left:0;right:0;top:0;height:100dvh;max-height:none;border-radius:0;padding-top:calc(8px + env(safe-area-inset-top))}#simu .sm-big .sm-grab{display:none}}
#simu .sm-wh{display:flex;align-items:center;gap:8px}#simu .sm-wh strong{flex:1;font-size:17px}
#simu .sm-chip{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:var(--surface);border:1px solid var(--line);flex:none}
#simu .sm-name{flex:1;min-width:0;font:600 17px var(--f-ui);background:transparent;color:var(--fg);border:1px solid transparent;border-radius:10px;padding:7px 9px}
#simu .sm-name:hover,#simu .sm-name:focus{border-color:var(--line);background:var(--surface);outline:none}
#simu .sm-tabs{display:flex;gap:4px;padding:4px;border-radius:14px;background:var(--surface);border:1px solid var(--line);overflow-x:auto;scrollbar-width:none;flex:none}
#simu .sm-tabs button{flex:1;font:500 14px var(--f-ui);padding:8px 12px;border:0;border-radius:10px;background:none;color:var(--muted);cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}
#simu .sm-tabs button.on{color:var(--accent-ink);background:var(--accent)}
#simu .sm-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;overflow:auto}
#simu .sm-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex:none}
#simu .sm-btn{font:500 14px var(--f-ui);min-height:40px;padding:6px 13px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
#simu .sm-btn:hover{border-color:var(--muted)}
#simu .sm-danger{border-style:dashed!important}
#simu .sm-go{background:var(--accent)!important;color:var(--accent-ink)!important;border-color:var(--accent)!important}
#simu .sm-form{display:flex;flex-direction:column;gap:10px}
#simu .sm-seg{display:flex;padding:3px;border:1px solid var(--line);border-radius:12px;background:var(--surface);align-self:flex-start}
#simu .sm-seg button{border:0;background:none;color:var(--muted);padding:7px 14px;border-radius:9px;font:500 14px var(--f-ui)}#simu .sm-seg button.on{background:var(--accent);color:var(--accent-ink)}
#simu .sm-f{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}
#simu .sm-f input,#simu .sm-q,#simu .sm-rn{font:16px var(--f-mono);background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:12px;padding:10px 12px;transition:border-color .15s,box-shadow .15s}
#simu .sm-f input:focus,#simu .sm-q:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent)}
#simu .sm-val p{margin:0 0 5px;padding:8px 11px;border-radius:11px;font-size:14px;line-height:1.45;background:var(--surface)}
#simu .sm-val .ko{border:1px dashed var(--fg)}#simu .sm-val .warn{border:1px dotted var(--muted)}
#simu .sm-mut{color:var(--muted);font-size:13px;margin:0;line-height:1.5}
#simu code{font-family:var(--f-mono);font-size:.92em}
#simu .sm-ok{font-weight:700;color:var(--sm-ok)}#simu .sm-ko{font-weight:700;color:var(--sm-ko);text-decoration:underline dotted}
:root:not([data-look="warm"]) #simu .sm-ok,:root:not([data-look="warm"]) #simu .sm-ko{color:inherit}
#simu .sm-term{flex:1;min-height:170px;display:flex;flex-direction:column;background:#0d1117;border:1px solid #30363d;border-radius:16px;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.04)}
#simu .sm-th{display:flex;align-items:center;gap:10px;padding:7px 10px;background:#161b22;border-bottom:1px solid #30363d;color:#8b949e;font:12px var(--f-ui)}
#simu .sm-dots{display:flex;gap:5px}#simu .sm-dots i{width:9px;height:9px;border-radius:50%;background:#30363d}
#simu .sm-tt{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#simu .sm-mode{border:1px solid #30363d;background:#0d1117;color:#7ee787;border-radius:999px;padding:3px 10px;font:600 11.5px var(--f-ui);cursor:pointer;white-space:nowrap}
#simu .sm-mode[data-m="off"]{color:#8b949e}#simu .sm-mode[data-m="user"]{color:#79c0ff}#simu .sm-mode[data-m="priv"]{color:#7ee787}#simu .sm-mode[data-m="config"],#simu .sm-mode[data-m="if"],#simu .sm-mode[data-m="range"],#simu .sm-mode[data-m="svi"],#simu .sm-mode[data-m="vlan"],#simu .sm-mode[data-m="line"]{color:#f0b429}
#simu .sm-out{flex:1;margin:0;padding:10px 12px;overflow:auto;font:13px/1.45 var(--f-mono);color:#e6edf3;white-space:pre-wrap;word-break:break-word}
#simu .sm-out .c{color:#7ee787}#simu .sm-out .e{color:#ff7b72}#simu .sm-out .s{color:#79c0ff;opacity:.85}#simu .sm-out .w{color:#f0b429}#simu .sm-out .p{color:#7ee787;letter-spacing:2px}
#simu .sm-in{display:flex;align-items:center;gap:6px;padding:8px 12px;border-top:1px solid #30363d;font:14px var(--f-mono);color:#7ee787;background:#0d1117}
#simu .sm-in span{white-space:nowrap;max-width:60%;overflow:hidden;text-overflow:ellipsis}
#simu .sm-in input{flex:1;min-width:0;background:none;border:0;color:#ffcf5c;font:600 16px var(--f-mono);outline:none;caret-color:#ffcf5c}#simu .sm-out .u{color:#ffcf5c;font-weight:600}
@media (max-width:759px){#simu .sm-tnote{display:none}#simu .sm-out{font-size:12.5px}#simu .sm-term.ios .sm-out{white-space:pre;word-break:normal;overflow-x:auto;font-size:11.5px}}
#simu .sm-sugg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;flex:none}
#simu .sm-sugg button{flex:none;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:999px;padding:6px 11px;font:12.5px var(--f-mono);cursor:pointer;white-space:nowrap}
#simu .sm-keys{display:flex;gap:6px;flex:none}
#simu .sm-keys button{flex:1;min-height:44px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:12px;font:600 14px var(--f-ui);cursor:pointer;touch-action:manipulation;padding:0 4px}
#simu .sm-keys button:active{transform:scale(.96)}
#simu .sm-why{font-size:14px;line-height:1.55;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--surface);flex:none;max-height:38dvh;overflow:auto}
#simu .sm-why-h{display:block;font:600 11.5px var(--f-ui);letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}
#simu .sm-qt{border-collapse:collapse;width:100%;margin-top:6px;font-size:13.5px}#simu .sm-qt td{padding:4px 6px;border-top:1px solid var(--line);vertical-align:top}#simu .sm-qt td:first-child{white-space:nowrap}
#simu .sm-lnk{background:none;border:0;color:var(--fg);text-decoration:underline;font:inherit;cursor:pointer;padding:0 2px}
#simu .sm-tabwrap{overflow:auto;border:1px solid var(--line);border-radius:14px}
#simu .sm-tab{border-collapse:collapse;width:100%;font-size:13.5px}#simu .sm-tab td,#simu .sm-tab th{border-bottom:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}
#simu .sm-tab th{font:600 12px var(--f-ui);color:var(--muted);background:var(--surface);position:sticky;top:0}
#simu .sm-tab tr:last-child td{border-bottom:0}
#simu .sm-tab code{font:12.5px var(--f-mono);white-space:pre-wrap}
#simu .sm-st{font-size:12.5px;color:var(--muted);white-space:nowrap}#simu .sm-st.up{color:var(--sm-ok)}#simu .sm-st.off{text-decoration:line-through}
#simu .sm-tag{font:600 11px var(--f-ui);border:1px solid var(--dv-switch);color:var(--dv-switch);border-radius:999px;padding:1px 8px;white-space:nowrap}
#simu .sm-vlans{display:flex;flex-direction:column;gap:6px}
#simu .sm-vl{display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:14px;padding:8px 10px;background:var(--surface)}
#simu .sm-vl small{display:block;color:var(--muted);font:12px var(--f-mono)}
#simu .sm-vn{min-width:42px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center;font:700 13px var(--f-mono);background:var(--sunk);color:var(--fg)}
:root[data-look="warm"] #simu .sm-vn[style*="background"]{color:#111}
#simu .sm-ports{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:6px}
#simu .sm-ports button{min-height:46px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:12px;font:13px var(--f-mono);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center}
#simu .sm-ports button:hover:not(:disabled){border-color:var(--accent)}
#simu .sm-ports small{font:11px var(--f-ui);color:var(--muted)}
#simu .sm-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#simu .sm-plist{display:flex;flex-direction:column;gap:8px}
#simu .sm-prj{border:1px solid var(--line);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;background:var(--surface)}#simu .sm-prj.cur{border-color:var(--accent)}
#simu .sm-prj small{display:block;color:var(--muted)}
#simu .sm-qw{flex:none}#simu .sm-q{width:100%;box-sizing:border-box}
#simu .sm-res{display:flex;flex-direction:column;gap:8px;overflow:auto}
#simu .sm-card{border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:var(--surface)}
#simu .sm-card summary{cursor:pointer;font-weight:600;font-size:15px;line-height:1.4}
#simu .sm-mode{margin:8px 0 4px;font-size:14px}
#simu .sm-ex{font:13px var(--f-mono);background:var(--sunk);border-radius:10px;padding:9px;white-space:pre-wrap;margin:4px 0}
#simu .sm-words{margin:6px 0 0;padding-left:18px;font-size:14px;line-height:1.5}
#simu .sm-hc,#simu .sm-soon{font:500 11px var(--f-ui);border:1px solid var(--line);border-radius:999px;padding:1px 7px;color:var(--muted);white-space:nowrap}#simu .sm-hc{border-style:dashed}
#simu .sm-start{border:1px solid var(--line);border-radius:14px;padding:10px 14px;font-size:14px;line-height:1.55;background:var(--surface)}#simu .sm-start ol{margin:6px 0 0;padding-left:20px}
#simu .sm-h{margin:6px 0 0;font-size:16px}#simu .sm-h4{margin:6px 0 0;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
#simu .sm-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom));z-index:90;background:var(--accent);color:var(--accent-ink);padding:10px 16px;border-radius:14px;font-size:14px;max-width:92vw;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.3)}
#simu .sm-toast.in{animation:smUp .22s ease-out}
#simu .sm-foot-note{font-size:12.5px;color:var(--muted);margin:0 4px;line-height:1.5}
`;

/* ---------- rendu de la section ---------- */
/* affichage : taille du texte (A− / A+) et plein écran, gardés dans tssr-simu-vue */
const VUE=(()=>{try{return Object.assign({z:1},JSON.parse(localStorage.getItem('tssr-simu-vue')||'{}'))}catch(e){return{z:1}}})();
function vueSave(){try{localStorage.setItem('tssr-simu-vue',JSON.stringify(VUE))}catch(e){}}
function vueApply(){if(!root)return;root.style.setProperty('--smz',VUE.z);const a=$('#smZm',root),b=$('#smZp',root);if(a)a.disabled=VUE.z<=.85;if(b)b.disabled=VUE.z>=1.6}
function zoomText(dir){VUE.z=Math.round(Math.min(1.6,Math.max(.85,VUE.z+dir*.15))*100)/100;vueSave();vueApply();toast(`Taille du texte : ${Math.round(VUE.z*100)} %`)}
function fullToggle(on){on=on==null?!document.body.classList.contains('simfull'):on;document.body.classList.toggle('simfull',on);const b=$('#smFull',root);if(b){b.setAttribute('aria-pressed',on);b.innerHTML=on?'✕ <span class="lbl">Quitter le plein écran<\/span>':'⛶ <span class="lbl">Plein écran<\/span>'}
 const fs=document.fullscreenElement;if(on&&!fs&&matchMedia('(min-width:1000px)').matches&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
 if(!on&&fs&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});setTimeout(()=>{fitWin&&fitWin();fit()},120)}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('simfull'))fullToggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('simfull')&&!W.id&&root&&!root.querySelector('.sm-ov:not([hidden])'))fullToggle(false)});
function render(){root=document.getElementById('simu');if(!root)return;
 if(!root.dataset.ok){root.dataset.ok=1;document.head.appendChild(css);
  const solo=document.body.classList.contains('solo');
  root.innerHTML=`${solo?'<div class="solo-ban"><span><b>Simulateur réseau<\/b> · page à part : garde l’appli ouverte dans l’autre page pour suivre le lab. Tes projets sont enregistrés.<\/span><button type="button" class="btn" onclick="window.close()">Fermer cette page<\/button><\/div>':'<div class="solo-ban"><span>Envie de suivre un lab de l’appli en même temps ?<\/span><button type="button" class="btn" onclick="SIMU_POPOUT()">↗ Ouvrir le simulateur dans une autre page<\/button><\/div>'}<div class="sm-top"><button class="sm-proj" id="smProj" title="Mes projets">📁 <span id="smPname">Projet<\/span> ▾<\/button>
   <button id="smUndo" class="sm-ibtn" title="Annuler" aria-label="Annuler">↶<\/button><button id="smRedo" class="sm-ibtn" title="Rétablir" aria-label="Rétablir">↷<\/button>
   <button id="smSpeed" title="Vitesse du temps simulé">⏩ <span class="lbl">Vitesse<\/span> ×1<\/button><button id="smStep" title="Mode pas à pas : le temps s’arrête, une trame à la fois avec son contenu" aria-pressed="false">⏯ <span class="lbl">Pas à pas<\/span><\/button><button id="smDiag" title="Diagnostiquer : trouve les erreurs de configuration et explique comment les corriger">🩺 <span class="lbl">Diagnostiquer<\/span><\/button><button id="smDoc" title="Documenter : schéma, plan d’adressage, configurations et fiche pour le dossier professionnel">📄 <span class="lbl">Documenter<\/span><\/button><button id="smL3" title="Vue couche 3 : les réseaux IP, les routeurs et leurs voisins">🗺 <span class="lbl">Vue IP<\/span><\/button><button id="smLabs" title="Labs guidés, corrigés automatiquement">🎯 <span class="lbl">Labs<\/span><\/button><span class="sm-sp"><\/span><button id="smZm" class="sm-ibtn sm-az" title="Texte plus petit" aria-label="Texte plus petit">A−<\/button><button id="smZp" class="sm-ibtn sm-az" title="Texte plus grand" aria-label="Texte plus grand">A+<\/button><button id="smFull" title="Plein écran (Échap pour sortir)" aria-pressed="false">⛶ <span class="lbl">Plein écran<\/span><\/button><button id="smHelpB" class="sm-help">❓ Aide<\/button><\/div>
  <div class="sm-dock">${['pc','laptop','server','switch','mls','router'].map(t=>`<button data-add="${t}" title="Ajouter : ${TYPES[t].nom}">${svgIcon(t,28)}${TYPES[t].nom}<\/button>`).join('')}<span class="sep"><\/span>
   <button data-zone title="Dessiner une zone autour d’un VLAN, d’un réseau, d’un site…"><span class="em">▭<\/span>Zone<\/button><button data-mode="cable" title="Relier deux appareils"><span class="em">🔌<\/span>Câble<\/button><button data-mode="delete" title="Supprimer"><span class="em">🗑<\/span>Supprimer<\/button><\/div>
  <div class="sm-stage"><svg id="smSvg" aria-label="Carte du réseau"><defs><pattern id="smGrid" width="28" height="28" patternUnits="userSpaceOnUse"><circle class="sm-gd" cx="1.5" cy="1.5" r="1.5"/><\/pattern><\/defs>
   <g id="smVP"><rect x="-6000" y="-6000" width="12000" height="12000" fill="url(#smGrid)"/><g id="smZ"><\/g><g id="smL"><\/g><g id="smA"><\/g><g id="smD"><\/g><g id="smPL"><\/g><\/g><\/svg>
   <div class="sm-empty" id="smEmpty" hidden>Carte vide.<br>Ajoute un PC et un switch avec la barre du haut,<br>ou ouvre 📁 → un exemple.<\/div>
   <div class="sm-tip" id="smTip" hidden><span><\/span><button class="sm-x" id="smTipX" aria-label="Arrêter">✕<\/button><\/div>
   <div class="sm-legend"><span><i style="background:var(--sm-ok)"><\/i>actif<\/span><span><i style="background:var(--sm-ko)"><\/i>coupé<\/span><span><i style="background:#58a6ff"><\/i>ICMP<\/span><span><i style="background:#f0b429;border-radius:2px"><\/i>ARP<\/span><span><i class="blk"><\/i>bloqué (STP)<\/span><\/div>
   <div class="sm-stepp" id="smStepP" hidden><\/div><div class="sm-labp" id="smLabP" hidden><\/div>
   <div class="sm-zoom"><button id="smZin" aria-label="Zoomer">＋<\/button><button id="smZout" aria-label="Dézoomer">－<\/button><button id="smFit" aria-label="Tout voir">⤢<\/button><\/div><\/div>
  <div class="sm-stat" id="smStat"><\/div>
  <p class="sm-foot-note">Simulateur original (moteur et dessins faits pour cette appli). Étapes faites : 1 postes, câbles, ping · 2 terminal du switch, VLAN, trunks · 3 routeurs, inter-VLAN, routes statiques, RIP · 4 OSPF, DHCP, relais, DNS · 5 STP, HSRP, mode pas à pas. 6 bouton Diagnostiquer, test des pings, labs corrigés, cartes et modèles · 7 correction de ton travail Packet Tracer (texte collé).<\/p>
  <div class="sm-ov" id="smWin" hidden><\/div><div class="sm-ov" id="smPick" hidden><\/div><div class="sm-ov" id="smHelp" hidden><\/div><div class="sm-ov" id="smDg" hidden><\/div><div class="sm-toast" id="smToast" hidden><\/div>`;
  svg=$('#smSvg',root);vp=$('#smVP',svg);vueApply();
  root.addEventListener('click',e=>{const t=e.target;
   const a=t.closest('[data-add]');if(a){setMode('select');addDev(a.dataset.add);return}
   if(t.closest('.sm-dock [data-zone]')){setMode('select');addZone();return}
   const m=t.closest('.sm-dock [data-mode]');if(m){if(m.dataset.mode==='cable'&&mode!=='cable'){cablePick();return}setMode(mode===m.dataset.mode?'select':m.dataset.mode);return}
   if(t.closest('#smDiag')){openDiag();return}if(t.closest('#smL3')){openL3();return}if(t.closest('#smDoc')){openDoc();return}if(t.closest('#smLabs')){openLabs();return}if(labClick(t))return;if(t.closest('#smFull')){fullToggle();return}if(t.closest('#smStep')||t.closest('#smSX')){stepToggle();return}if(t.closest('#smSNext')){stepNext();return}if(t.closest('#smSAuto')){stepAuto();return}
   {const fk=t.closest('[data-fk]');if(fk){step.f[fk.dataset.fk]=!step.f[fk.dataset.fk];drawStep();return}const sh=t.closest('[data-sh]');if(sh){step.cur=step.list[+sh.dataset.sh];drawStep();return}}if(t.closest('#smZm')||t.closest('#smZp')){zoomText(t.closest('#smZp')?1:-1);return}
   if(t.closest('#smTipX'))setMode('select');else if(t.closest('#smUndo'))undo();else if(t.closest('#smRedo'))redo();
   else if(t.closest('#smProj'))openProjects();else if(t.closest('#smHelpB'))openHelp();
   else if(t.closest('#smSpeed')){speed=speed===1?10:1;$('#smSpeed').innerHTML=`⏩ <span class="lbl">Vitesse<\/span> ×${speed}`;toast(speed>1?'Temps simulé 10 fois plus rapide (ping, tracert…).':'Temps simulé à vitesse normale.')}
   else if(t.closest('#smZin')||t.closest('#smZout')){const r=$('.sm-stage',root).getBoundingClientRect();zoomAt(t.closest('#smZin')?1.25:.8,r.width/2,r.height/2)}
   else if(t.closest('#smFit'))fit()});
  document.addEventListener('keydown',e=>{if(root.closest('[hidden]')||root.hidden)return;const tg=e.target;if(tg&&/INPUT|TEXTAREA/.test(tg.tagName))return;
   if(e.key==='Escape'){if(!$('#smDg').hidden)closeOv($('#smDg'));else if(!$('#smHelp').hidden)closeOv($('#smHelp'));else if(!$('#smPick').hidden)closeOv($('#smPick'));else if(W.id)closeWin();else setMode('select')}
   else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}});
  wire();
  if(!ST.cur||!ST.p[ST.cur]){const k=Object.keys(ST.p);ST.cur=k[0]||newProject('Mon premier réseau',starter())}
  openProject(ST.cur)}
 else{drawAll()}
 startLoop()}
window.SIMU_RENDER=render;
window.SIMU_UI={get net(){return net},openDoc,openCmp,openL3,l3Model,openDev,openWhy,startCasse,startEcf,openPT,openDiag,openLabs,startLab,labTick,drawLab,curLab,openProject,newProject,starter2,starter3,starter4,starter5,starter6,step:()=>step,stepToggle,stepNext,addDev,commit,undo,redo,openHelp,openDev,setMode,fit,ST:()=>ST,term:id=>TERM[id]};
})();

/* Tests du moteur du simulateur réseau (outils/simu/engine.js + aide.js).
   Node : node outils/tests/test_simu.js · Navigateur : SIMU_TESTS() dans la console de entrainement.html. */
(function(G){
function run(S){const R=[];const ok=(n,c,info)=>R.push({n,ok:!!c,info:c?'':info||''});
 const {Net,Cmd,ip}=S;
 const lan=(n=2,o={})=>{const N=new Net();const sw=N.add('switch',{id:'sw',name:'SW'});
  for(let i=1;i<=n;i++){N.add('pc',{id:'pc'+i,name:'PC'+i,cfg:{ip:'192.168.1.'+i,mask:o.mask&&o.mask[i]||'255.255.255.0'}});N.link('pc'+i,'Fa0','sw','Fa0/'+i)}return N};
 const cmd=(N,id,line,ms=20000)=>{let out='',done=false;Cmd.run(N,N.devs[id],line,t=>{out+=t+'\n'},()=>{done=true});N.run(ms);return{out,done}};

 /* adresses */
 ok('ip : conversion',ip.s(ip.n('192.168.1.10'))==='192.168.1.10'&&ip.n('300.1.1.1')===null);
 ok('ip : masque → préfixe',ip.maskP('255.255.255.192')===26&&ip.maskP('255.0.255.0')===null);

 /* 1. ping entre 2 PC */
 let N=lan();let r=cmd(N,'pc1','ping 192.168.1.2');
 ok('ping entre 2 PC : 4 réponses',(r.out.match(/Reply from 192\.168\.1\.2/g)||[]).length===4&&r.done,r.out);
 ok('ping : TTL 128 et statistiques',/TTL=128/.test(r.out)&&/Received = 4, Lost = 0 \(0% loss\)/.test(r.out),r.out);
 /* 2. ARP */
 ok('ARP : PC1 connaît la MAC de PC2',!!N.devs.pc1.arp[ip.n('192.168.1.2')]&&N.devs.pc1.arp[ip.n('192.168.1.2')].mac===N.devs.pc2.ports.Fa0.mac);
 ok('ARP : PC2 a appris PC1 grâce à la requête',!!N.devs.pc2.arp[ip.n('192.168.1.1')]);
 r=cmd(N,'pc1','arp -a');ok('arp -a affiche la MAC',r.out.includes(S.macWin(N.devs.pc2.ports.Fa0.mac).toLowerCase()),r.out);
 /* 3. table MAC */
 const T=S.ROLES.switch.table(N.devs.sw,N.t);
 ok('table MAC : 2 adresses apprises sur les bons ports',T.length===2&&T.find(e=>e.mac===N.devs.pc1.ports.Fa0.mac).port==='Fa0/1'&&T.find(e=>e.mac===N.devs.pc2.ports.Fa0.mac).port==='Fa0/2',JSON.stringify(T));
 /* 4. inondation puis transfert ciblé : PC3 ne reçoit pas l'écho unicast une fois la table remplie */
 N=lan(3);cmd(N,'pc1','ping 192.168.1.2');const seen=N.trace.filter(t=>t.to.d==='pc3'&&t.f.type==='ip').length;
 ok('switch : les échos unicast ne vont pas à PC3',seen===0,'PC3 a reçu '+seen+' paquets IP');
 ok('switch : la requête ARP (diffusion) atteint PC3',N.trace.some(t=>t.to.d==='pc3'&&t.f.type==='arp'));
 /* 5. masques incohérents */
 N=lan(2,{mask:{2:'255.255.255.252'}});N.devs.pc2.cfg.ip='192.168.1.2';N.devs.pc1.cfg.ip='192.168.1.10';
 r=cmd(N,'pc1','ping 192.168.1.2');ok('masque incohérent : pas de réponse',/Request timed out/.test(r.out)&&!/Reply/.test(r.out),r.out);
 /* 6. autre réseau sans passerelle */
 N=lan();r=cmd(N,'pc1','ping 10.0.0.1');ok('autre réseau sans passerelle : échec',/transmit failed/.test(r.out),r.out);
 /* 7. câble retiré */
 N=lan();cmd(N,'pc1','ping 192.168.1.2');N.unlink(N.links[1].id);N.devs.pc1.arp={};r=cmd(N,'pc1','ping 192.168.1.2');
 ok('câble retiré : plus de réponse',/Request timed out/.test(r.out)&&!/Reply/.test(r.out),r.out);
 ok('câble retiré : la table MAC oublie le port',!S.ROLES.switch.table(N.devs.sw,N.t).some(e=>e.port==='Fa0/2'));
 r=cmd(N,'pc2','ipconfig');ok('ipconfig sans câble : Media disconnected',/Media disconnected/.test(r.out),r.out);
 /* 8. deux switchs en chaîne */
 N=new Net();N.add('switch',{id:'s1'});N.add('switch',{id:'s2'});N.add('pc',{id:'a',cfg:{ip:'10.0.0.1',mask:'255.0.0.0'}});N.add('pc',{id:'b',cfg:{ip:'10.0.0.2',mask:'255.0.0.0'}});
 N.link('a','Fa0','s1','Fa0/1');N.link('s1','Gi0/1','s2','Gi0/1');N.link('b','Fa0','s2','Fa0/1');
 r=cmd(N,'a','ping 10.0.0.2');ok('2 switchs en chaîne : ping OK',(r.out.match(/Reply/g)||[]).length===4,r.out);
 r=cmd(N,'a','tracert 10.0.0.2');ok('tracert même réseau : 1 saut',/ 1 .*10\.0\.0\.2/.test(r.out)&&/Trace complete/.test(r.out),r.out);
 /* 9. ipconfig /all et commande inconnue */
 r=cmd(N,'a','ipconfig /all');ok('ipconfig /all : MAC et nom',/Physical Address/.test(r.out)&&/IPv4 Address[ .]*: 10\.0\.0\.1/.test(r.out),r.out);
 r=cmd(N,'a','toto');ok('commande inconnue : message Windows',/is not recognized/.test(r.out));
 /* 10. boucle sans STP : la tempête est arrêtée par le garde-fou */
 N=new Net();N.add('switch',{id:'s1'});N.add('switch',{id:'s2'});N.add('pc',{id:'a',cfg:{ip:'10.0.0.1',mask:'255.0.0.0'}});
 N.link('s1','Gi0/1','s2','Gi0/1');N.link('s1','Gi0/2','s2','Gi0/2');N.link('a','Fa0','s1','Fa0/1');
 cmd(N,'a','ping 10.0.0.9',4000);ok('boucle entre switchs + STP : pas de tempête',!N.loop);
 for(const k of ['s1','s2'])S.STP.cfg(N.devs[k]).off[1]=true;N.refresh();
 const t0=Date.now();cmd(N,'a','ping 10.0.0.9',4000);ok('boucle sans STP (no spanning-tree vlan 1) : le moteur ne se bloque pas',Date.now()-t0<3000&&N.loop===true);
 /* 11. enregistrement / chargement */
 N=lan();const J=JSON.parse(JSON.stringify(N.toJSON()));const N2=Net.from(J);r=cmd(N2,'pc1','ping 192.168.1.2');
 ok('projet rechargé depuis JSON : ping OK',(r.out.match(/Reply/g)||[]).length===4&&N2.links.length===2);
 /* 12. 30 appareils : rapide */
 N=new Net();for(let s=0;s<5;s++){N.add('switch',{id:'s'+s});if(s)N.link('s'+(s-1),'Gi0/1','s'+s,'Gi0/2')}
 for(let i=0;i<25;i++){N.add('pc',{id:'p'+i,cfg:{ip:'172.16.0.'+(i+1),mask:'255.255.0.0'}});N.link('p'+i,'Fa0','s'+(i%5),'Fa0/'+(1+Math.floor(i/5)))}
 const t1=Date.now();let all=true;for(let i=1;i<25;i+=6){const x=cmd(N,'p0','ping 172.16.0.'+(i+1));if((x.out.match(/Reply/g)||[]).length!==4)all=false}
 ok('30 appareils : pings OK et rapides',all&&Date.now()-t1<2000,(Date.now()-t1)+' ms');
 /* aide : recherche tolérante */
 if(S.aide){const f=(q,id)=>S.aide.search(q).slice(0,3).some(e=>e.id===id);
  [['mettre une IP sur un port','ifip'],['créer un VLAN','vlan'],['vlane','vlan'],['activer OSPF','ospf'],['voir la table de routage','sroute'],['relais DHCP','relay'],['routage stattique','static'],['pinguer','ping'],['adrese ip pc','pcip'],['table mac','mactable']]
   .forEach(([q,id])=>ok(`aide : « ${q} » → ${id}`,f(q,id),S.aide.search(q).slice(0,3).map(e=>e.id).join(',')))}
 /* ===== étape 2 : terminal IOS, VLAN, trunks ===== */
 if(S.IOS){const IOS=S.IOS;
  /* lance des lignes IOS ; les questions (Password:, [confirm]…) reçoivent la réponse suivante de « ans » */
  const ios=(N,id,lines,ans=[])=>{const d=N.devs[id];let out='';const c={net:N,d,out:(s,same)=>{out+=(same?'':'\n')+s},ask:(p,cb)=>{out+='\n'+p;c.q=cb},busy:()=>{},changed:()=>{}};
   if(!d.cli||d.cli.mode==='off'){IOS.exec(c,'');}
   const res=[];for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}out+='\n'+IOS.prompt(d)+l;res.push(IOS.exec(c,l));while(c.q&&ans.length){const q=c.q;c.q=null;q(ans.shift())}N.run(12000)}
   return{out,res,d}};
  let N2;const lan2=()=>{const N=new Net();N.add('switch',{id:'sw',name:'Switch'});
   [['a','10'],['b','10'],['c','20']].forEach(([k],i)=>{N.add('pc',{id:k,cfg:{ip:'192.168.1.'+(i+1),mask:'255.255.255.0'}});N.link(k,'Fa0','sw','Fa0/'+(i+1))});return N};
  let N=lan2();let x=ios(N,'sw',['en','conf t','vlan 10','name COMPTA','int fa0/1','sw mo acc','sw acc vl 10','int fa0/2','switchport mode access','switchport access vlan 10','int fa0/3','sw mo acc','sw acc vl 20','end']);
  ok('IOS : abréviations acceptées, retour en #',x.res.every(r=>r.ok)&&x.d.cli.mode==='priv',x.out);
  ok('IOS : VLAN 20 créé automatiquement',/Access VLAN does not exist. Creating vlan 20/.test(x.out)&&N.devs.sw.cfg.vlans[20],x.out);
  N.refresh();r=cmd(N,'a','ping 192.168.1.2');ok('VLAN : même VLAN 10 → ping OK',(r.out.match(/Reply/g)||[]).length===4,r.out);
  r=cmd(N,'a','ping 192.168.1.3');ok('VLAN : 10 vers 20 → isolé',!/Reply/.test(r.out),r.out);
  ok('table MAC par VLAN',S.ROLES.switch.table(N.devs.sw,N.t).every(e=>e.vlan===10||e.vlan===20)&&S.ROLES.switch.table(N.devs.sw,N.t).some(e=>e.vlan===10));
  x=ios(N,'sw',['show vlan brief']);ok('show vlan brief : COMPTA + ports',/10   COMPTA\s+active    Fa0\/1, Fa0\/2/.test(x.out)&&/1002 fddi-default/.test(x.out),x.out);
  x=ios(N,'sw',['sh ip int br']);ok('show ip interface brief',/FastEthernet0\/1\s+unassigned\s+YES manual up\s+up/.test(x.out)&&/Vlan1\s+unassigned\s+YES manual administratively down down/.test(x.out),x.out);
  x=ios(N,'sw',['sh run']);ok('show running-config : interfaces',/interface FastEthernet0\/1\n switchport access vlan 10\n switchport mode access/.test(x.out)&&/\nend$/.test(x.out.trim()),x.out);
  x=ios(N,'sw',['conf t','swithcport mode trunk']);ok('IOS : erreur ^ + explication',/% Invalid input detected at '\^' marker\./.test(x.out)&&/\n\s+\^\n/.test(x.out)&&/n’est pas accepté/.test(x.res[1].fr),x.out);
  x=ios(N,'sw',['sh vlan']);ok('IOS : show en config → conseil « do »',/do sh vlan/.test(x.res[0].fr)||/do show/.test(x.res[0].fr),x.res[0].fr);
  x=ios(N,'sw',['do sh vlan br','end']);ok('IOS : do show en configuration',/COMPTA/.test(x.out),x.out);
  x=ios(N,'sw',['co']);ok('IOS : commande ambiguë',/% Ambiguous command/.test(x.out),x.out);
  x=ios(N,'sw',['copy run']);ok('IOS : commande incomplète',/% Incomplete command/.test(x.out),x.out);
  x=ios(N,'sw',['toto']);ok('IOS : mot inconnu → Translating',/Translating "toto"/.test(x.out),x.out);
  ok('IOS : aide ? en mode #',IOS.help({net:N,d:N.devs.sw},'').lines.some(l=>/configure/.test(l))&&IOS.help({net:N,d:N.devs.sw},'sh').lines[0].includes('show'));
  ok('IOS : Tab complète',IOS.complete({net:N,d:N.devs.sw},'conf')==='configure '&&IOS.complete({net:N,d:N.devs.sw},'sh run')==='sh running-config ');
  /* sauvegarde + reload */
  x=ios(N,'sw',['conf t','hostname SW1','end','copy run start'],['']);ok('copy run start',/Building configuration...\n\[OK\]/.test(x.out)&&N.devs.sw.cfg.start&&N.devs.sw.cfg.start.host==='SW1',x.out);
  x=ios(N,'sw',['conf t','hostname PERDU','end','reload'],['no','']);N.run(3000);
  ok('reload : config sauvegardée rechargée, non sauvegardée perdue',N.devs.sw.cfg.run.host==='SW1'&&N.devs.sw.name==='SW1'&&N.devs.sw.cfg.vlans[10],x.out);
  N.refresh();r=cmd(N,'a','ping 192.168.1.2');ok('après reload : ports toujours en VLAN 10',(r.out.match(/Reply/g)||[]).length===4,r.out);
  /* enable secret */
  x=ios(N,'sw',['en','conf t','enable secret cisco','end','disable','en','cisco']);ok('enable secret demandé',/Password:/.test(x.out)&&x.d.cli.mode==='priv'&&/enable secret 5 \$1\$/.test(S.IOS.showRun(x.d)),x.out);
  /* trunks */
  const two=()=>{const N=new Net();N.add('switch',{id:'s1',name:'S1'});N.add('switch',{id:'s2',name:'S2'});
   N.add('pc',{id:'a',cfg:{ip:'10.0.10.1',mask:'255.255.255.0'}});N.add('pc',{id:'b',cfg:{ip:'10.0.10.2',mask:'255.255.255.0'}});
   N.link('a','Fa0','s1','Fa0/1');N.link('b','Fa0','s2','Fa0/1');N.link('s1','Gi0/1','s2','Gi0/1');
   ['s1','s2'].forEach(s=>ios(N,s,['en','conf t','vlan 10','int fa0/1','sw mo acc','sw acc vl 10','end']));N.refresh();return N};
  N=two();r=cmd(N,'a','ping 10.0.10.2');ok('DTP auto + auto = access VLAN 1 : VLAN 10 bloqué',!/Reply/.test(r.out),r.out);
  ios(N,'s1',['conf t','int gi0/1','sw mo tr','end']);N.refresh();
  ok('DTP trunk + auto = trunk des deux côtés',S.ROLES.switch.eff(N,N.devs.s2,'Gi0/1')==='trunk');
  r=cmd(N,'a','ping 10.0.10.2');ok('trunk : VLAN 10 passe',(r.out.match(/Reply/g)||[]).length===4,r.out);
  ok('trunk : trames étiquetées 802.1Q',N.trace.some(t=>t.f.tag===10));
  x=ios(N,'s1',['sh int trunk']);ok('show interfaces trunk',/Gi0\/1\s+on\s+802\.1q\s+trunking\s+1/.test(x.out)&&/Gi0\/1\s+1-1005/.test(x.out),x.out);
  ios(N,'s1',['conf t','int gi0/1','sw tr all vl remove 10','end']);N.refresh();N.devs.a.arp={};N.devs.b.arp={};
  r=cmd(N,'a','ping 10.0.10.2');ok('VLAN retiré du trunk : bloqué',!/Reply/.test(r.out),r.out);
  ok('allowed remove → liste 1-9,11-4094',S.ROLES.switch.ifc(N.devs.s1,'Gi0/1').al==='1-9,11-4094',S.ROLES.switch.ifc(N.devs.s1,'Gi0/1').al);
  /* SVI + ping IOS */
  N=lan2();x=ios(N,'sw',['en','conf t','int vlan 1','ip add 192.168.1.250 255.255.255.0','no sh','end']);N.refresh();
  N.devs.a.ports.Fa0&&0;x=ios(N,'sw',['ping 192.168.1.3']);
  ok('SVI + ping IOS : .!!!! (1er perdu pour ARP)',/\.!!!!/.test(x.out)&&/Success rate is 80 percent \(4\/5\)/.test(x.out),x.out);
  x=ios(N,'sw',['ping 192.168.1.3']);ok('ping IOS suivant : !!!!!',/!!!!!/.test(x.out),x.out);
  x=ios(N,'sw',['conf t','int fa0/3','shut','end']);N.refresh();ok('shutdown → message LINK',N.devs.sw.con.join('\n').includes('administratively down')||/administratively down/.test(x.out),x.out+N.devs.sw.con.join('\n'));
  x=ios(N,'sw',['sh ip int br']);ok('port éteint : administratively down',/FastEthernet0\/3\s+unassigned\s+YES manual administratively down down/.test(x.out),x.out);
  x=ios(N,'sw',['conf t','int range fa0/4 - 6','desc libre','end']);ok('interface range',['Fa0/4','Fa0/5','Fa0/6'].every(p=>S.ROLES.switch.ifc(N.devs.sw,p).desc==='libre'),x.out);
  x=ios(N,'sw',['conf t','no vlan 1']);ok('VLAN 1 non supprimable',/Default VLAN 1 may not be deleted/.test(x.out),x.out);
  ok('JSON : config IOS gardée',(()=>{const N2=Net.from(JSON.parse(JSON.stringify(N.toJSON())));return S.ROLES.switch.ifc(N2.devs.sw,'Fa0/4').desc==='libre'&&N2.devs.sw.cfg.run.svi['1'].ip==='192.168.1.250'})());
  /* ===== étape 3 : routeurs, inter-VLAN, routes statiques, RIP ===== */
  const R0=S.ROLES.router,RT=S.RT;
  const reply=o=>(o.match(/Reply from [\d.]+: bytes/g)||[]).length;
  /* router-on-a-stick */
  const roas=()=>{const N=new Net();N.add('router',{id:'r1',name:'Router'});N.add('switch',{id:'sw',name:'Switch'});
   N.add('pc',{id:'a',cfg:{ip:'192.168.10.1',mask:'255.255.255.0',gw:'192.168.10.254'}});N.add('pc',{id:'b',cfg:{ip:'192.168.20.1',mask:'255.255.255.0',gw:'192.168.20.254'}});
   N.link('r1','Gi0/0','sw','Gi0/1');N.link('a','Fa0','sw','Fa0/1');N.link('b','Fa0','sw','Fa0/2');
   ios(N,'sw',['en','conf t','vlan 10','vlan 20','int fa0/1','sw mo acc','sw acc vl 10','int fa0/2','sw mo acc','sw acc vl 20','int gi0/1','sw mo tr','end']);return N};
  N=roas();x=ios(N,'r1',['en','conf t','int g0/0','no sh','int g0/0.10','ip add 192.168.10.254 255.255.255.0']);
  ok('sous-interface sans encapsulation : refus',/only allowed if that/.test(x.out)&&/encapsulation dot1Q/.test(x.res[5].fr),x.out);
  x=ios(N,'r1',['encapsulation dot1Q 10','ip add 192.168.10.254 255.255.255.0','int g0/0.20','enc dot1q 20','ip add 192.168.20.254 255.255.255.0','end']);
  ok('router-on-a-stick : commandes acceptées, mode config-subif',x.res.every(r=>r.ok)&&/\(config-subif\)#enc dot1q 20/.test(x.out),x.out);
  N.refresh();N.run(100);r=cmd(N,'a','ping 192.168.20.1');
  ok('router-on-a-stick : VLAN 10 → VLAN 20 (TTL 127)',reply(r.out)>=3&&/TTL=127/.test(r.out),r.out);
  r=cmd(N,'a','ping 192.168.20.1');ok('router-on-a-stick : 2e ping 4/4',reply(r.out)===4,r.out);
  ok('router-on-a-stick : trames étiquetées vers le routeur',N.trace.some(t=>t.to.d==='r1'&&t.f.tag===20));
  x=ios(N,'r1',['sh ip int br']);ok('show ip int br : sous-interfaces',/GigabitEthernet0\/0\.10\s+192\.168\.10\.254\s+YES manual up\s+up/.test(x.out)&&/GigabitEthernet0\/1\s+unassigned\s+YES unset\s+administratively down down/.test(x.out),x.out);
  x=ios(N,'r1',['sh run']);ok('running-config : encapsulation dot1Q',/interface GigabitEthernet0\/0\.10\n encapsulation dot1Q 10\n ip address 192\.168\.10\.254 255\.255\.255\.0/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','int g0/0.30','enc dot1q 10','end']);ok('même VLAN sur 2 sous-interfaces : refus',/same VID \(10\)/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','int g0/1','ip add 192.168.10.1 255.255.255.0','end']);ok('ip address qui chevauche : refus',/overlaps with GigabitEthernet0\/0\.10/.test(x.out),x.out);
  /* switch multicouche */
  N=new Net();N.add('mls',{id:'m',name:'Switch'});N.add('pc',{id:'a',cfg:{ip:'10.10.0.1',mask:'255.255.255.0',gw:'10.10.0.254'}});N.add('pc',{id:'b',cfg:{ip:'10.20.0.1',mask:'255.255.255.0',gw:'10.20.0.254'}});
  N.link('a','Fa0','m','Fa0/1');N.link('b','Fa0','m','Fa0/2');
  ios(N,'m',['en','conf t','vlan 10','vlan 20','int fa0/1','sw mo acc','sw acc vl 10','int fa0/2','sw mo acc','sw acc vl 20','int vlan 10','ip add 10.10.0.254 255.255.255.0','no sh','int vlan 20','ip add 10.20.0.254 255.255.255.0','no sh','end']);N.refresh();
  r=cmd(N,'a','ping 10.20.0.1');ok('switch N3 sans ip routing : pas de passage',reply(r.out)===0,r.out);
  ios(N,'m',['conf t','ip routing','end']);N.refresh();r=cmd(N,'a','ping 10.20.0.1');r=cmd(N,'a','ping 10.20.0.1');
  ok('switch N3 avec ip routing : SVI inter-VLAN',reply(r.out)===4,r.out);
  x=ios(N,'m',['sh ip route']);ok('switch N3 : show ip route',/C        10\.10\.0\.0\/24 is directly connected, Vlan10/.test(x.out),x.out);
  N2=lan2();x=ios(N2,'sw',['en','conf t','ip routing']);ok('switch 2960 : ip routing refusé + explication',/Invalid input/.test(x.out)&&/multicouche/.test(x.res[2].fr),x.out+x.res[2].fr);
  /* routes statiques sur liaison série */
  const wan=(clock=true)=>{const N=new Net();N.add('router',{id:'r1',name:'R1'});N.add('router',{id:'r2',name:'R2'});
   N.add('pc',{id:'a',cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'}});N.add('pc',{id:'b',cfg:{ip:'192.168.2.10',mask:'255.255.255.0',gw:'192.168.2.254'}});
   N.link('r1','Se0/0/0','r2','Se0/0/0');N.link('a','Fa0','r1','Gi0/0');N.link('b','Fa0','r2','Gi0/0');
   ios(N,'r1',['en','conf t','int g0/0','ip add 192.168.1.254 255.255.255.0','no sh','int s0/0/0','ip add 10.0.0.1 255.255.255.252',...(clock?['clock rate 64000']:[]),'no sh','end']);
   ios(N,'r2',['en','conf t','int g0/0','ip add 192.168.2.254 255.255.255.0','no sh','int s0/0/0','ip add 10.0.0.2 255.255.255.252','no sh','end']);N.refresh();return N};
  N=wan(false);x=ios(N,'r1',['sh ip int br']);ok('série sans clock rate : up / down',/Serial0\/0\/0\s+10\.0\.0\.1\s+YES manual up\s+down/.test(x.out),x.out);
  x=ios(N,'r1',['sh controllers serial 0/0/0']);ok('show controllers : DCE sans horloge',/DCE V\.35, no clock/.test(x.out),x.out);
  x=ios(N,'r2',['conf t','int s0/0/0','clock rate 64000','end']);ok('clock rate côté DTE : refus',/applies only to DCE/.test(x.out),x.out);
  N=wan();r=cmd(N,'a','ping 192.168.2.10');ok('sans route : Destination net unreachable',/Destination net unreachable/.test(r.out),r.out);
  x=ios(N,'r1',['ping 192.168.2.10']);ok('ping IOS sans route : 0 percent',/Success rate is 0 percent/.test(x.out),x.out);
  ios(N,'r1',['conf t','ip route 192.168.2.0 255.255.255.0 10.0.0.2','end']);ios(N,'r2',['conf t','ip route 0.0.0.0 0.0.0.0 s0/0/0','end']);
  r=cmd(N,'a','ping 192.168.2.10');r=cmd(N,'a','ping 192.168.2.10');ok('routes statiques : ping de LAN à LAN',reply(r.out)===4&&/TTL=126/.test(r.out),r.out);
  r=cmd(N,'a','tracert 192.168.2.10');ok('tracert : 3 sauts',/ 1 .*192\.168\.1\.254/.test(r.out)&&/ 2 .*10\.0\.0\.2/.test(r.out)&&/ 3 .*192\.168\.2\.10/.test(r.out),r.out);
  x=ios(N,'r1',['sh ip route']);ok('show ip route : S et C',/S     192\.168\.2\.0\/24 \[1\/0\] via 10\.0\.0\.2/.test(x.out)&&/Gateway of last resort is not set/.test(x.out)&&/      10\.0\.0\.0\/8 is variably subnetted, 2 subnets, 2 masks\nC        10\.0\.0\.0\/30 is directly connected, Serial0\/0\/0\nL        10\.0\.0\.1\/32 is directly connected, Serial0\/0\/0/.test(x.out),x.out);
  x=ios(N,'r2',['sh ip route']);ok('route par défaut : Gateway of last resort',/Gateway of last resort is 0\.0\.0\.0 to network 0\.0\.0\.0/.test(x.out)&&/S\*    0\.0\.0\.0\/0 is directly connected, Serial0\/0\/0/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','ip route 192.168.2.1 255.255.255.0 10.0.0.2','ip route 1.1.1.0 255.255.255.0 10.0.0.1','end']);ok('ip route : erreurs (masque, prochain saut)',/Inconsistent address and mask/.test(x.out)&&/it's this router/.test(x.out),x.out);
  x=ios(N,'r1',['sh run']);ok('running-config : ip route',/ip route 192\.168\.2\.0 255\.255\.255\.0 10\.0\.0\.2/.test(x.out)&&/clock rate 64000/.test(x.out),x.out);
  ios(N,'r1',['conf t','int s0/0/0','shut','end']);N.refresh();x=ios(N,'r1',['sh ip route']);ok('interface éteinte : route statique retirée',!/192\.168\.2\.0/.test(x.out),x.out);
  /* RIP v2 sur 3 routeurs */
  const line3=()=>{const N=new Net();['r1','r2','r3'].forEach(k=>N.add('router',{id:k,name:k.toUpperCase()}));
   N.add('pc',{id:'a',cfg:{ip:'172.16.1.10',mask:'255.255.255.0',gw:'172.16.1.254'}});N.add('pc',{id:'c',cfg:{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.254'}});
   N.link('r1','Gi0/1','r2','Gi0/1');N.link('r2','Gi0/2','r3','Gi0/2');N.link('a','Fa0','r1','Gi0/0');N.link('c','Fa0','r3','Gi0/0');
   ios(N,'r1',['en','conf t','int g0/0','ip add 172.16.1.254 255.255.255.0','no sh','int g0/1','ip add 10.0.12.1 255.255.255.0','no sh','end']);
   ios(N,'r2',['en','conf t','int g0/1','ip add 10.0.12.2 255.255.255.0','no sh','int g0/2','ip add 10.0.23.2 255.255.255.0','no sh','end']);
   ios(N,'r3',['en','conf t','int g0/0','ip add 192.168.3.254 255.255.255.0','no sh','int g0/2','ip add 10.0.23.3 255.255.255.0','no sh','end']);N.refresh();return N};
  const rip=(N,id,nets,extra=[])=>ios(N,id,['conf t','router rip','version 2',...nets.map(n=>'network '+n),...extra,'end']);
  N=line3();rip(N,'r1',['172.16.0.0','10.0.0.0'],['no auto-summary']);rip(N,'r2',['10.0.0.0'],['no auto-summary']);rip(N,'r3',['192.168.3.0','10.0.0.0'],['no auto-summary']);N.run(2000);
  x=ios(N,'r1',['sh ip route']);ok('RIP : R1 apprend 192.168.3.0 à 2 sauts',/R     192\.168\.3\.0\/24 \[120\/2\] via 10\.0\.12\.2, \d\d:\d\d:\d\d, GigabitEthernet0\/1/.test(x.out)&&/R        10\.0\.23\.0\/24 \[120\/1\]/.test(x.out),x.out);
  r=cmd(N,'a','ping 192.168.3.10');r=cmd(N,'a','ping 192.168.3.10');ok('RIP : ping de bout en bout',reply(r.out)===4&&/TTL=125/.test(r.out),r.out);
  x=ios(N,'r1',['sh ip protocols']);ok('show ip protocols',/Routing Protocol is "rip"/.test(x.out)&&/send version 2, receive 2/.test(x.out)&&/Automatic network summarization is not in effect/.test(x.out)&&/\t10\.0\.12\.2\s+120/.test(x.out),x.out);
  x=ios(N,'r1',['sh run']);ok('running-config : router rip',/router rip\n version 2\n network 10\.0\.0\.0\n network 172\.16\.0\.0\n no auto-summary/.test(x.out),x.out);
  ok('RIP : mises à jour envoyées en multicast',N.trace.some(t=>t.f.type==='rip'&&t.f.dst==='0100.5e00.0009'));
  N.run(65000);x=ios(N,'r1',['sh ip route rip']);ok('RIP : routes rafraîchies (30 s)',/192\.168\.3\.0\/24 \[120\/2\] via 10\.0\.12\.2, 00:00:[0-3]\d/.test(x.out),x.out);
  ios(N,'r3',['conf t','int g0/0','shut','end']);N.refresh();N.run(1000);x=ios(N,'r1',['sh ip route']);ok('RIP : réseau éteint → retiré tout de suite (mise à jour déclenchée)',!/R     192\.168\.3\.0/.test(x.out),x.out);
  ios(N,'r3',['conf t','int g0/0','no shut','end']);N.refresh();N.run(1000);x=ios(N,'r1',['sh ip route']);ok('RIP : réseau rallumé → réappris',/R     192\.168\.3\.0/.test(x.out),x.out);
  /* auto-summary, passive-interface, versions, route par défaut */
  N=line3();rip(N,'r1',['172.16.0.0','10.0.0.0']);rip(N,'r2',['10.0.0.0']);N.run(2000);x=ios(N,'r2',['sh ip route']);
  ok('RIP auto-summary : 172.16.1.0/24 annoncé comme 172.16.0.0/16',/R     172\.16\.0\.0\/16 \[120\/1\]/.test(x.out),x.out);
  N=line3();rip(N,'r1',['172.16.0.0','10.0.0.0'],['passive-interface g0/1']);rip(N,'r2',['10.0.0.0']);N.run(2000);x=ios(N,'r2',['sh ip route']);
  ok('passive-interface vers le voisin : rien n’est appris',!/172\.16/.test(x.out),x.out);
  N=line3();ios(N,'r1',['conf t','router rip','network 172.16.0.0','network 10.0.0.0','end']);rip(N,'r2',['10.0.0.0']);N.run(2000);x=ios(N,'r2',['sh ip route']);
  ok('RIP v1 reçu par un routeur v2 : ignoré',!/172\.16/.test(x.out),x.out);
  N=line3();rip(N,'r1',['172.16.0.0','10.0.0.0'],['no auto-summary']);rip(N,'r2',['10.0.0.0']);rip(N,'r3',['10.0.0.0'],['default-information originate']);ios(N,'r3',['conf t','ip route 0.0.0.0 0.0.0.0 g0/0','end']);N.run(2000);
  x=ios(N,'r1',['sh ip route']);ok('default-information originate : R* chez R1',/R\*    0\.0\.0\.0\/0 \[120\/2\] via 10\.0\.12\.2/.test(x.out)&&/Gateway of last resort is 10\.0\.12\.2/.test(x.out),x.out);
  /* sauvegarde et reload d'un routeur */
  N=wan();x=ios(N,'r1',['copy run start','reload'],['','']);N.run(3000);ok('routeur : reload garde la config sauvegardée',S.ROLES.router.ifc(N.devs.r1,'Se0/0/0').ip==='10.0.0.1'&&N.devs.r1.cfg.start,x.out);
  ok('routeur : config gardée dans le JSON',(()=>{const N2=Net.from(JSON.parse(JSON.stringify(N.toJSON())));return S.ROLES.router.ifc(N2.devs.r1,'Gi0/0').ip==='192.168.1.254'&&!S.ROLES.router.ifc(N2.devs.r1,'Gi0/0').shut})());
  x=ios(N,'r1',['conf t','vlan 10']);ok('routeur : vlan refusé + explication',/Invalid input/.test(x.out)&&/switch/.test(x.res[1].fr),x.out+x.res[1].fr);
  x=ios(N,'r1',['end','show vlan brief']);ok('routeur : show vlan refusé',/Invalid input/.test(x.out),x.out);

  /* ===== étape 4 : OSPF, DHCP, relais, DNS ===== */
  const ospf=(N,id,nets,extra=[])=>ios(N,id,['conf t','router ospf 1',...extra,...nets.map(n=>'network '+n),'end']);
  N=line3();ospf(N,'r1',['172.16.1.0 0.0.0.255 area 0','10.0.12.0 0.0.0.255 area 0']);ospf(N,'r2',['10.0.0.0 0.255.255.255 area 0']);ospf(N,'r3',['192.168.3.0 0.0.0.255 area 0','10.0.23.0 0.0.0.255 area 0']);
  N.run(60000);{const nb=Object.values(N.devs.r1.ospf.nb)[0],t0=N.devs.r1.ospf.ifs['Gi0/1'].up;ok('OSPF Ethernet : FULL seulement après l’attente de 40 s (élection DR/BDR)',nb&&nb.full-t0>=35000&&nb.full-t0<=55000,nb&&(nb.full-t0))}
  ok('OSPF : Hello envoyés en multicast 224.0.0.5',N.trace.some(t=>t.f.type==='ospf'&&t.f.dst==='0100.5e00.0005'));
  x=ios(N,'r1',['sh ip ospf neighbor']);ok('OSPF : voisin FULL avec DR/BDR',/10\.0\.23\.2\s+1   FULL\/(DR|BDR)\s+00:00:[0-4]\d    10\.0\.12\.2\s+GigabitEthernet0\/1/.test(x.out),x.out);
  
  x=ios(N,'r1',['sh ip route']);ok('OSPF : route O avec coût 3',/O     192\.168\.3\.0\/24 \[110\/3\] via 10\.0\.12\.2, \d\d:\d\d:\d\d, GigabitEthernet0\/1/.test(x.out),x.out);
  r=cmd(N,'a','ping 192.168.3.10',6000);r=cmd(N,'a','ping 192.168.3.10',6000);ok('OSPF : ping de bout en bout',reply(r.out)===4&&/TTL=125/.test(r.out),r.out);
  x=ios(N,'r1',['sh ip protocols']);ok('show ip protocols : OSPF et router-id = plus grande adresse',/Routing Protocol is "ospf 1"/.test(x.out)&&/Router ID 172\.16\.1\.254/.test(x.out)&&/172\.16\.1\.0 0\.0\.0\.255 area 0/.test(x.out),x.out);
  x=ios(N,'r1',['sh ip ospf interface brief']);ok('show ip ospf interface brief',/Gi0\/1\s+1\s+0\s+10\.0\.12\.1\/24\s+1\s+(DR|BDR)\s+1\/1/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','router ospf 1','router-id 1.1.1.1','end']);ok('router-id changé : message « clear ip ospf process »',/Reload or use "clear ip ospf process"/.test(x.out),x.out);
  x=ios(N,'r1',['clear ip ospf process','sh ip protocols'],['yes']);ok('clear ip ospf process : nouveau router-id',/Router ID 1\.1\.1\.1/.test(x.out),x.out);
  x=ios(N,'r1',['sh run']);ok('running-config : router ospf',/router ospf 1\n router-id 1\.1\.1\.1\n log-adjacency-changes\n network 172\.16\.1\.0 0\.0\.0\.255 area 0\n network 10\.0\.12\.0 0\.0\.0\.255 area 0/.test(x.out),x.out);
  ios(N,'r3',['conf t','int g0/0','shut','end']);N.refresh();N.run(500);x=ios(N,'r1',['sh ip route ospf']);ok('OSPF : réseau éteint → route retirée',!/192\.168\.3\.0/.test(x.out),x.out);
  /* zone différente, loopback, passive, coût série, route par défaut */
  N=line3();ospf(N,'r1',['10.0.12.0 0.0.0.255 area 0']);ospf(N,'r2',['10.0.12.0 0.0.0.255 area 1']);N.run(60000);x=ios(N,'r1',['sh ip ospf neighbor']);
  ok('OSPF : zones différentes → pas de voisin',!/10\.0\.12\.2/.test(x.out),x.out);
  N=line3();ios(N,'r1',['conf t','int lo0','ip add 1.1.1.1 255.255.255.255','end']);x=ios(N,'r1',['sh ip int br']);ok('loopback : up/up sans câble',/Loopback0\s+1\.1\.1\.1\s+YES manual up\s+up/.test(x.out),x.out);
  ospf(N,'r1',['10.0.12.0 0.0.0.255 area 0','1.1.1.1 0.0.0.0 area 0','172.16.1.0 0.0.0.255 area 0'],['passive-interface g0/0']);ospf(N,'r2',['10.0.12.0 0.0.0.255 area 0']);N.run(60000);
  x=ios(N,'r1',['sh ip protocols']);ok('router-id = adresse de la loopback',/Router ID 1\.1\.1\.1/.test(x.out)&&/Passive Interface\(s\):\n    GigabitEthernet0\/0/.test(x.out),x.out);
  x=ios(N,'r2',['sh ip route']);ok('loopback annoncée en /32 + réseau passif annoncé',/O        1\.1\.1\.1\/32 \[110\/2\]/.test(x.out)||/O     1\.1\.1\.1\/32 \[110\/2\]/.test(x.out),x.out);ok('réseau d’une interface passive annoncé',/172\.16\.1\.0\/24 \[110\/2\]/.test(x.out),x.out);
  ok('passive-interface : aucun Hello vers les PC',!N.trace.some(t=>t.f.type==='ospf'&&t.to.d==='a'));
  N=wan();ospf(N,'r1',['192.168.1.0 0.0.0.255 area 0','10.0.0.0 0.0.0.3 area 0']);ospf(N,'r2',['192.168.2.0 0.0.0.255 area 0','10.0.0.0 0.0.0.3 area 0'],['default-information originate']);ios(N,'r2',['conf t','ip route 0.0.0.0 0.0.0.0 g0/0','end']);N.run(1500);
  x=ios(N,'r1',['sh ip ospf neighbor']);ok('OSPF série : FULL tout de suite, sans DR',/FULL\/  -/.test(x.out)&&/Serial0\/0\/0/.test(x.out),x.out);
  x=ios(N,'r1',['sh ip route']);ok('OSPF série : coût 64 + 1 = 65',/O     192\.168\.2\.0\/24 \[110\/65\] via 10\.0\.0\.2/.test(x.out),x.out);
  ok('default-information originate : O*E2',/O\*E2  0\.0\.0\.0\/0 \[110\/1\] via 10\.0\.0\.2/.test(x.out)&&/Gateway of last resort is 10\.0\.0\.2/.test(x.out),x.out);
  ios(N,'r1',['conf t','int s0/0/0','ip ospf cost 10','end']);N.refresh();x=ios(N,'r1',['sh ip route ospf']);ok('ip ospf cost : coût imposé',/\[110\/11\]/.test(x.out),x.out);
  /* DHCP sur le routeur */
  const dlan=()=>{const N=new Net();N.add('router',{id:'r1',name:'R1'});N.add('switch',{id:'sw'});N.add('pc',{id:'a',cfg:{dhcp:true}});N.add('pc',{id:'b',cfg:{dhcp:true}});
   N.link('r1','Gi0/0','sw','Gi0/1');N.link('a','Fa0','sw','Fa0/1');N.link('b','Fa0','sw','Fa0/2');ios(N,'r1',['en','conf t','int g0/0','ip add 192.168.1.1 255.255.255.0','no sh','end']);return N};
  N=dlan();N.refresh();N.run(8000);r=cmd(N,'a','ipconfig');ok('sans serveur DHCP : adresse APIPA 169.254',/Autoconfiguration IPv4 Address\. \. : 169\.254\.\d+\.\d+/.test(r.out)&&/255\.255\.0\.0/.test(r.out),r.out);
  N=dlan();x=ios(N,'r1',['conf t','ip dhcp excluded-address 192.168.1.1 192.168.1.10','ip dhcp pool LAN','network 192.168.1.0 255.255.255.0','default-router 192.168.1.1','dns-server 192.168.1.50','domain-name tssr.lan','end']);
  ok('ip dhcp pool : mode dhcp-config',/\(dhcp-config\)#default-router/.test(x.out),x.out);
  N.refresh();cmd(N,'b','ipconfig /renew');r=cmd(N,'a','ipconfig /renew');r=cmd(N,'a','ipconfig /all');ok('DHCP : le PC reçoit 192.168.1.11 (après les exclues)',/DHCP Enabled\. \. \. \. \. \. \. \. \. \. \. : Yes/.test(r.out)&&/IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.1[12]/.test(r.out)&&/Default Gateway \. \. \. \. \. \. \. \. \. : 192\.168\.1\.1$/m.test(r.out)&&/DHCP Server \. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.1/.test(r.out)&&/DNS Servers \. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.50/.test(r.out),r.out);
  ok('DHCP : échange DISCOVER / OFFER / REQUEST / ACK',['DISCOVER','OFFER','REQUEST','ACK'].every(o=>N.trace.some(t=>t.f.ip&&t.f.ip.udp&&t.f.ip.udp.dhcp&&t.f.ip.udp.dhcp.op===o)));
  x=ios(N,'r1',['sh ip dhcp binding']);ok('show ip dhcp binding : 2 baux',(x.out.match(/192\.168\.1\.1[12]\s/g)||[]).length===2&&/Automatic/.test(x.out),x.out);
  r=cmd(N,'a','ping 192.168.1.1');ok('PC en DHCP : ping de la passerelle',reply(r.out)>=3,r.out);
  r=cmd(N,'a','ipconfig /release');ok('ipconfig /release : plus d’adresse',!/IPv4 Address/.test(r.out),r.out);
  r=cmd(N,'a','ipconfig /renew');ok('ipconfig /renew : adresse retrouvée',/IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.1\d/.test(r.out),r.out);
  r=cmd(N,'b','ipconfig /renew');x=ios(N,'r1',['sh run']);ok('running-config : excluded-address et pool',/ip dhcp excluded-address 192\.168\.1\.1 192\.168\.1\.10\n!\nip dhcp pool LAN\n network 192\.168\.1\.0 255\.255\.255\.0\n default-router 192\.168\.1\.1\n dns-server 192\.168\.1\.50\n domain-name tssr\.lan/.test(x.out),x.out);
  r=cmd(N,'a','ping 10.9.9.9');N2=wan();r=cmd(N2,'a','ipconfig /renew');ok('ipconfig /renew avec une adresse fixe : refus',/no adapter is in the state permissible/.test(r.out),r.out);
  /* agent de relais */
  const relay=helper=>{const N=new Net();N.add('router',{id:'r1',name:'R1'});N.add('router',{id:'r2',name:'R2'});N.add('pc',{id:'a',cfg:{dhcp:true}});
   N.link('r1','Gi0/1','r2','Gi0/1');N.link('a','Fa0','r1','Gi0/0');
   ios(N,'r1',['en','conf t','int g0/0','ip add 192.168.10.1 255.255.255.0',...(helper?['ip helper-address 10.0.0.2']:[]),'no sh','int g0/1','ip add 10.0.0.1 255.255.255.252','no sh','end']);
   ios(N,'r2',['en','conf t','int g0/1','ip add 10.0.0.2 255.255.255.252','no sh','ip route 192.168.10.0 255.255.255.0 10.0.0.1','ip dhcp excluded-address 192.168.10.1','ip dhcp pool L10','network 192.168.10.0 255.255.255.0','default-router 192.168.10.1','end']);N.refresh();cmd(N,'a','ipconfig /renew');return N};
  N=relay(false);r=cmd(N,'a','ipconfig');ok('serveur DHCP dans un autre réseau, sans relais : APIPA',/169\.254\./.test(r.out),r.out);
  N=relay(true);r=cmd(N,'a','ipconfig');ok('ip helper-address : le PC reçoit 192.168.10.2 par le relais',/IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 192\.168\.10\.2/.test(r.out)&&/Default Gateway \. \. \. \. \. \. \. \. \. : 192\.168\.10\.1/.test(r.out),r.out);
  ok('relais : la demande part en unicast vers le serveur',N.trace.some(t=>t.f.ip&&t.f.ip.udp&&t.f.ip.udp.dhcp&&t.f.ip.dst===S.ip.n('10.0.0.2')&&t.f.ip.udp.dhcp.gi===S.ip.n('192.168.10.1')));
  x=ios(N,'r1',['sh run']);ok('running-config : ip helper-address',/interface GigabitEthernet0\/0\n ip address 192\.168\.10\.1 255\.255\.255\.0\n ip helper-address 10\.0\.0\.2/.test(x.out),x.out);
  /* serveur DHCP et DNS (machine serveur) */
  N=new Net();N.add('switch',{id:'sw'});N.add('server',{id:'s',name:'SRV',cfg:{ip:'192.168.1.50',mask:'255.255.255.0',gw:'192.168.1.1',svc:{dhcp:{on:true,pools:[{name:'serverPool',start:'192.168.1.100',mask:'255.255.255.0',gw:'192.168.1.1',dns:'192.168.1.50',max:20}]},dns:{on:true,recs:[{n:'www.tssr.lan',a:'192.168.1.50'}]}}}});
  N.add('pc',{id:'a',cfg:{dhcp:true}});N.link('s','Fa0','sw','Fa0/1');N.link('a','Fa0','sw','Fa0/2');N.refresh();N.run(3000);
  r=cmd(N,'a','ipconfig');ok('serveur DHCP (machine) : le PC reçoit 192.168.1.100',/192\.168\.1\.100/.test(r.out),r.out);
  r=cmd(N,'a','nslookup www.tssr.lan');ok('nslookup : nom → adresse',/Name:    www\.tssr\.lan\nAddress:  192\.168\.1\.50/.test(r.out),r.out);
  r=cmd(N,'a','nslookup inconnu.tssr.lan');ok('nslookup : nom inconnu',/Non-existent domain/.test(r.out),r.out);
  r=cmd(N,'a','ping www.tssr.lan');ok('ping par le nom',/Pinging www\.tssr\.lan \[192\.168\.1\.50\] with 32 bytes/.test(r.out)&&reply(r.out)>=3,r.out);
  N.devs.s.cfg.svc.dns.on=false;r=cmd(N,'a','ping www.tssr.lan');ok('DNS coupé : nom introuvable',/could not find host www\.tssr\.lan/.test(r.out),r.out);
  /* switch N3 : serveur DHCP pour un VLAN */
  N=new Net();N.add('mls',{id:'m',name:'SW3'});N.add('pc',{id:'a',cfg:{dhcp:true}});N.link('a','Fa0','m','Fa0/1');
  ios(N,'m',['en','conf t','ip routing','vlan 10','int fa0/1','sw mo acc','sw acc vl 10','int vlan 10','ip add 10.10.0.254 255.255.255.0','no sh','ip dhcp pool V10','network 10.10.0.0 255.255.255.0','default-router 10.10.0.254','end']);N.refresh();cmd(N,'a','ipconfig /renew');
  r=cmd(N,'a','ipconfig');ok('switch N3 : DHCP pour le VLAN 10',/IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 10\.10\.0\.1$/m.test(r.out),r.out);
  x=ios(N,'m',['conf t','int vlan 10','ip helper-address 10.20.0.5','end','sh run']);ok('switch N3 : ip helper-address sur une interface VLAN',/interface Vlan10\n ip address 10\.10\.0\.254 255\.255\.255\.0\n ip helper-address 10\.20\.0\.5/.test(x.out),x.out);
  x=ios(N2,'r1',['conf t','router ospf 1','network 10.0.0.0 0.0.0.3 area 0','router-id 9.9.9.9','end','show ip ospf']);ok('show ip ospf : processus',/Routing Process "ospf 1" with ID/.test(x.out),x.out);

 /* câbles : droit / croisé / série / console (cours Le câblage réseau, p. 11) */
 {const C=S.cableFor,M=new Net();const p=M.add('pc',{id:'p'}),q=M.add('pc',{id:'q'}),w=M.add('switch',{id:'w'}),w2=M.add('switch',{id:'w2'}),r1=M.add('router',{id:'r1'}),r2=M.add('router',{id:'r2'}),m=M.add('mls',{id:'m'}),sv=M.add('server',{id:'sv'});
  ok('câble : PC–switch droit, switch–switch croisé',C(p,w)==='straight'&&C(w,w2)==='cross'&&C(w,m)==='cross'&&C(sv,w)==='straight');
  ok('câble : routeur–switch droit, routeur–routeur croisé, routeur–PC croisé, PC–PC croisé',C(r1,w)==='straight'&&C(r1,r2)==='cross'&&C(r1,p)==='cross'&&C(p,q)==='cross');
  ok('câble : série entre ports Se',C(r1,r2,'Se0/0/0')==='serial');
  let l=M.link('p','Fa0','w','Fa0/1');ok('câble auto = le bon (droit)',l.kind==='straight'&&M.portUp('p','Fa0'));
  l=M.link('w','Gi0/1','w2','Gi0/1',{kind:'straight'});ok('mauvais câble (droit entre 2 switchs) : lien éteint',l&&l.kind==='straight'&&!M.cableOk(l)&&!M.portUp('w','Gi0/1'));
  M.setKind(l.id,'cross');ok('croisé mis : lien allumé',M.portUp('w','Gi0/1'));
  ok('câble série refusé entre ports Ethernet',!M.link('q','Fa0','w','Fa0/2',{kind:'serial'}));
  const sj=JSON.stringify(M.toJSON());ok('type de câble gardé dans le projet',Net.from(JSON.parse(sj)).links.every((x,i)=>x.kind===M.links[i].kind));
  ok('console : PC → routeur',!!M.conLink('q','r1')&&M.conOf('r1').pc==='q');
  ok('console : refusée entre deux PC ou en double',!M.conLink('p','sv')&&!M.conLink('q','w'));
  ok('console : inversée (routeur puis PC) acceptée',!!M.conLink('w2','p')&&M.conOf('p').dev==='w2');
  ok('console : gardée dans le projet',Net.from(JSON.parse(JSON.stringify(M.toJSON()))).cons.length===2);
  /* ping à travers un mauvais câble : rien ne passe */
  const K=new Net();K.add('pc',{id:'a',cfg:{ip:'10.0.0.1',mask:'255.255.255.0'}});K.add('pc',{id:'b',cfg:{ip:'10.0.0.2',mask:'255.255.255.0'}});K.link('a','Fa0','b','Fa0',{kind:'straight'});
  r=cmd(K,'a','ping 10.0.0.2');ok('PC–PC en câble droit : ping échoue',!/Reply from/.test(r.out),r.out);
  K.setKind(K.links[0].id,'cross');r=cmd(K,'a','ping 10.0.0.2');ok('PC–PC en câble croisé : ping OK',/Reply from 10\.0\.0\.2/.test(r.out),r.out)}

 /* étape 5 : STP */
 {const M=new Net();['a','b','c'].forEach(k=>M.add('switch',{id:k,name:'S'+k.toUpperCase()}));
  M.link('a','Gi0/1','b','Gi0/1');M.link('b','Gi0/2','c','Gi0/2');M.link('c','Gi0/1','a','Gi0/2');
  M.add('pc',{id:'p1',cfg:{ip:'10.0.0.1',mask:'255.255.255.0'}});M.add('pc',{id:'p2',cfg:{ip:'10.0.0.2',mask:'255.255.255.0'}});M.link('p1','Fa0','a','Fa0/1');M.link('p2','Fa0','c','Fa0/1');
  const devs=['a','b','c'].map(k=>M.devs[k]),root=devs.slice().sort((x,y)=>x.cpu<y.cpu?-1:1)[0];
  ok('STP : pont racine = plus petite adresse MAC',devs.every(d=>d.stp[1].rootDev===root.id));
  const roles=devs.flatMap(d=>Object.entries(d.stp[1].ports).filter(([p])=>p.startsWith('Gi')).map(([,P])=>P.role));
  ok('STP : triangle → 1 port Altn bloqué, 2 Root, 3 Desg',roles.filter(r=>r==='Altn').length===1&&roles.filter(r=>r==='Root').length===2&&roles.filter(r=>r==='Desg').length===3,roles.join(','));
  let r=cmd(M,'p1','ping 10.0.0.2');ok('STP : ping à travers le triangle, sans tempête',/Reply from 10\.0\.0\.2/.test(r.out)&&!M.loop,r.out);
  let x=ios(M,'b',['en','sh spanning-tree']);ok('show spanning-tree : format',/VLAN0001\n  Spanning tree enabled protocol ieee\n  Root ID    Priority    32769/.test(x.out)&&/Interface        Role Sts Cost      Prio\.Nbr Type/.test(x.out)&&/Gi0\/1 +(Root|Desg|Altn) (FWD|BLK) 4 +128\.25 +P2p/.test(x.out),x.out);
  x=ios(M,'b',['conf t','spanning-tree vlan 1 priority 4097']);ok('priorité STP non multiple de 4096 refusée',/increments of 4096/.test(x.out),x.out);
  x=ios(M,'b',['spanning-tree vlan 1 root primary','end','sh spanning-tree vlan 1']);ok('root primary : SB devient la racine',/This bridge is the root/.test(x.out)&&/Priority    24577/.test(x.out)&&devs.every(d=>d.stp[1].rootDev==='b'),x.out);
  x=ios(M,'b',['sh run']);ok('running-config : spanning-tree vlan 1 priority',/spanning-tree mode pvst\nspanning-tree extend system-id\nspanning-tree vlan 1 priority 24576/.test(x.out),x.out);
  ok('STP : le port bloqué est maintenant entre SA et SC',['a','c'].some(k=>Object.values(M.devs[k].stp[1].ports).some(P=>P.role==='Altn'))&&!Object.values(M.devs.b.stp[1].ports).some(P=>P.role==='Altn'));
  x=ios(M,'a',['en','conf t','int gi0/1','spanning-tree cost 100','end']);ok('spanning-tree cost : le chemin change',M.devs.a.stp[1].rp==='Gi0/2',M.devs.a.stp[1].rp);
  /* minuteries : 30 s avant forwarding */
  M.stpDelay=true;M.add('pc',{id:'p3',cfg:{ip:'10.0.0.3',mask:'255.255.255.0'}});M.link('p3','Fa0','b','Fa0/5');
  ok('STP : port neuf en listening',S.STP.st(M.devs.b,'Fa0/5',1)==='LIS');M.run(16000);ok('STP : learning après 15 s',S.STP.st(M.devs.b,'Fa0/5',1)==='LRN');M.run(15000);ok('STP : forwarding après 30 s',S.STP.st(M.devs.b,'Fa0/5',1)==='FWD');
  M.add('pc',{id:'p4'});ios(M,'b',['conf t','int fa0/6','spanning-tree portfast','end']);M.link('p4','Fa0','b','Fa0/6');ok('portfast : forwarding tout de suite',S.STP.st(M.devs.b,'Fa0/6',1)==='FWD');
  ios(M,'c',['en','conf t','spanning-tree mode rapid-pvst','end']);M.add('pc',{id:'p5'});M.link('p5','Fa0','c','Fa0/7');ok('rapid-pvst : forwarding tout de suite',S.STP.st(M.devs.c,'Fa0/7',1)==='FWD');
  x=ios(M,'c',['sh spanning-tree']);ok('rapid-pvst : protocole rstp',/enabled protocol rstp/.test(x.out),x.out);
  /* BPDU Guard */
  M.unlink(M.links.find(l=>l.a.d==='p4'||l.b.d==='p4').id);ios(M,'b',['conf t','int fa0/6','spanning-tree bpduguard enable','end']);M.add('switch',{id:'d'});M.link('d','Fa0/1','b','Fa0/6');M.run(100);
  x=ios(M,'b',['sh int status']);ok('BPDU Guard : port err-disabled',/Fa0\/6 +\S* *err-disabled/.test(x.out)&&!M.portUp('b','Fa0/6'),x.out.split('\n').find(l=>l.startsWith('Fa0/6')));
  ok('BPDU Guard : message console',M.devs.b.con.some(m=>/BLOCK_BPDUGUARD/.test(m)));
  x=ios(M,'b',['sh run']);ok('running-config : bpduguard',/ spanning-tree portfast\n spanning-tree bpduguard enable/.test(x.out),x.out)}
 /* étape 5 : HSRP */
 {const M=new Net();M.add('router',{id:'r1',name:'R1'});M.add('router',{id:'r2',name:'R2'});M.add('switch',{id:'s'});M.add('pc',{id:'p',cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'}});
  M.link('r1','Gi0/0','s','Gi0/1');M.link('r2','Gi0/0','s','Gi0/2');M.link('p','Fa0','s','Fa0/1');
  ios(M,'r1',['en','conf t','int g0/0','ip add 192.168.1.1 255.255.255.0','no sh','standby 1 ip 192.168.1.254','standby 1 priority 110','standby 1 preempt','end']);
  let x=ios(M,'r2',['en','conf t','int g0/0','ip add 192.168.1.2 255.255.255.0','no sh','standby 1 ip 192.168.1.254','end']);M.run(60000);
  const st=k=>{const s=Object.values(M.devs[k].hsrp||{})[0];return s&&s.st};
  ok('HSRP : R1 (110) Active, R2 Standby',st('r1')==='Active'&&st('r2')==='Standby',st('r1')+'/'+st('r2'));
  ok('HSRP : messages STATECHANGE',M.devs.r1.con.some(m=>/%HSRP-6-STATECHANGE: GigabitEthernet0\/0 Grp 1 state Standby -> Active/.test(m)),M.devs.r1.con.filter(m=>/HSRP/.test(m)).join(' | '));
  let r=cmd(M,'p','ping 192.168.1.254');ok('HSRP : ping de l\'adresse virtuelle',/Reply from 192\.168\.1\.254/.test(r.out),r.out);
  r=cmd(M,'p','arp -a');ok('HSRP : MAC virtuelle 0000.0c07.ac01 chez le PC',/00-00-0c-07-ac-01/.test(r.out),r.out);
  x=ios(M,'r1',['sh standby brief']);ok('show standby brief',/Gi0\/0 +1 +110 P Active  local +192\.168\.1\.2 +192\.168\.1\.254/.test(x.out),x.out);
  x=ios(M,'r2',['sh standby']);ok('show standby : R2',/State is Standby/.test(x.out)&&/Active router is 192\.168\.1\.1, priority 110/.test(x.out)&&/Virtual IP address is 192\.168\.1\.254/.test(x.out)&&/Hello time 3 sec, hold time 10 sec/.test(x.out),x.out);
  ios(M,'r1',['conf t','int g0/0','shutdown','end']);M.run(15000);ok('HSRP : R1 éteint → R2 Active',st('r2')==='Active',st('r2'));
  M.devs.p.arp={};r=cmd(M,'p','ping 192.168.1.254');ok('HSRP : la passerelle répond toujours (R2)',/Reply from 192\.168\.1\.254/.test(r.out),r.out);
  ios(M,'r1',['conf t','int g0/0','no shutdown','end']);M.run(40000);ok('HSRP : preempt → R1 reprend Active',st('r1')==='Active'&&st('r2')==='Standby',st('r1')+'/'+st('r2'));
  x=ios(M,'r1',['sh run']);ok('running-config : standby',/ standby 1 ip 192\.168\.1\.254\n standby 1 priority 110\n standby 1 preempt/.test(x.out),x.out);
  x=ios(M,'r2',['conf t','int g0/0','standby 2 ip 10.9.9.9']);ok('standby ip hors du réseau refusée',/not within a subnet/.test(x.out),x.out);
  /* sans preempt : R1 ne reprend pas la main */
  ios(M,'r1',['conf t','int g0/0','no standby 1 preempt','shutdown','end']);M.run(15000);ios(M,'r1',['conf t','int g0/0','no shutdown','end']);M.run(40000);
  ok('HSRP sans preempt : R2 reste Active',st('r2')==='Active'&&st('r1')==='Standby',st('r1')+'/'+st('r2'))}

 /* ---------- étape 6 : diagnostic, pings entre tous les PC, labs ---------- */
 if(S.diag&&S.LABS){const LB=id=>S.LABS.find(l=>l.id===id),mkL=id=>Net.from(LB(id).topo()),bad=(id,M)=>LB(id).tasks.map((t,i)=>{try{return t.ok(M)?null:i+1}catch(e){return i+1+'!'+e.message}}).filter(x=>x!=null);
  const HS=(M,id,c)=>Object.assign(M.devs[id].cfg,c);
  ok('labs : 12 labs, topologies valides',S.LABS.filter(l=>!l.mission).length===16&&S.LABS.every(l=>{const M=Net.from(l.topo());return Object.keys(M.devs).length>0}));
  ok('labs : au départ, aucun lab n’est déjà réussi',S.LABS.every(l=>bad(l.id,Net.from(l.topo())).length>0));
  /* diagnostic sur le lab de dépannage 11 */
  let M=mkL('s11');M.run(3000);let F=S.diag(M),has=re=>F.some(f=>re.test(f.t));
  ok('diag : mauvais câble',has(/Mauvais câble entre PC1/),F.map(f=>f.t).join(' | '));
  ok('diag : interface éteinte',has(/R1 Gi0\/1 est éteint/),F.map(f=>f.t).join(' | '));
  ok('diag : passerelle injoignable',has(/PC2 : la passerelle 192\.168\.1\.1 est injoignable/),F.map(f=>f.t).join(' | '));
  ok('diag : masque différent du routeur',has(/PC3 : masque \/16/),F.map(f=>f.t).join(' | '));
  ok('diag : bloquants en premier',F[0].lvl==='ko');
  let P=S.pingAll(M);ok('pings entre tous : PC1 échoue (câble)',P.R.some(r=>r.a==='p1'&&!r.ok)&&P.hosts.length===4);
  /* corrections */
  const l1=M.links.find(l=>l.a.d==='p1'||l.b.d==='p1');M.setKind(l1.id,'straight');ios(M,'r1',['en','conf t','int g0/1','no shut','end']);HS(M,'p2',{gw:'192.168.1.254'});HS(M,'p3',{mask:'255.255.255.0'});M.refresh();M.run(3000);
  for(const p of['p1','p2','p3'])cmd(M,p,'ping 10.10.10.10');
  ok('lab 11 : corrigé → toutes les tâches',bad('s11',M).length===0,bad('s11',M).join(','));
  F=S.diag(M);ok('diag : plus de bloquant après correction',!F.some(f=>f.lvl==='ko'),F.map(f=>f.t).join(' | '));
  P=S.pingAll(M);ok('pings entre tous : tout réussit',P.R.every(r=>r.ok),JSON.stringify(P.R.filter(r=>!r.ok)));
  /* lab 1 */
  M=mkL('s1');M.link('p1','Fa0','sw','Fa0/1');M.link('p2','Fa0','sw','Fa0/2');HS(M,'p1',{ip:'192.168.1.1',mask:'255.255.255.0'});HS(M,'p2',{ip:'192.168.1.2',mask:'255.255.255.0'});M.refresh();cmd(M,'p1','ping 192.168.1.2');
  ok('lab 1 réussi',bad('s1',M).length===0,bad('s1',M).join(','));
  /* lab 2 */
  M=mkL('s2');ios(M,'sw',['en','conf t','hostname SW-COMPTA','enable secret cisco','line console 0','password cisco','login','exit','interface vlan 1','ip address 192.168.1.250 255.255.255.0','no shutdown','exit','ip default-gateway 192.168.1.254','line vty 0 15','password cisco','login','end']);cmd(M,'p1','ping 192.168.1.250');
  ok('lab 2 : non sauvegardé détecté',bad('s2',M).join(',')==='8',bad('s2',M).join(','));
  ok('diag : config non sauvegardée',S.diag(M).some(f=>/non sauvegardée/.test(f.t)));
  ios(M,'sw',['copy run start'],['']);ok('lab 2 réussi',bad('s2',M).length===0,bad('s2',M).join(','));
  /* lab 3 */
  M=mkL('s3');for(const s of['s1','s2'])ios(M,s,['en','conf t','vlan 10','name COMPTA','vlan 20','name RH','int fa0/1','switchport mode access','switchport access vlan 10','int fa0/2','switchport mode access','switchport access vlan 20','int gi0/1','switchport mode trunk','end']);
  M.run(5000);cmd(M,'pa','ping 192.168.10.2');cmd(M,'pb','ping 192.168.20.2');ok('lab 3 réussi',bad('s3',M).length===0,bad('s3',M).join(','));
  /* lab 4 */
  M=mkL('s4');ios(M,'sw1',['en','conf t','int fa0/1','switchport mode access','switchport access vlan 10','int fa0/2','switchport mode access','switchport access vlan 20','int gi0/1','switchport mode trunk','end']);
  ios(M,'r1',['en','conf t','int g0/0','no shut','int g0/0.10','encapsulation dot1Q 10','ip address 192.168.10.254 255.255.255.0','int g0/0.20','encapsulation dot1Q 20','ip address 192.168.20.254 255.255.255.0','end']);M.run(5000);
  cmd(M,'pa','ping 192.168.20.1');ok('lab 4 réussi',bad('s4',M).length===0,bad('s4',M).join(','));
  /* labs 5, 6, 7 : même topologie */
  const base3=M=>{ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.254 255.255.255.0','no shut','int s0/0/0','ip address 10.0.0.1 255.255.255.252','clock rate 64000','no shut','end']);
   ios(M,'r2',['en','conf t','int s0/0/0','ip address 10.0.0.2 255.255.255.252','no shut','int s0/0/1','ip address 10.0.0.5 255.255.255.252','clock rate 64000','no shut','end']);
   ios(M,'r3',['en','conf t','int g0/0','ip address 192.168.3.254 255.255.255.0','no shut','int s0/0/1','ip address 10.0.0.6 255.255.255.252','no shut','end'])};
  M=mkL('s5');base3(M);ok('lab 5 : tâches 1-2 faites, routes manquantes',bad('s5',M).join(',')==='3,4,5,6',bad('s5',M).join(','));
  ok('diag : routes manquantes',S.diag(M).some(f=>/R1 ne sait pas joindre/.test(f.t)),S.diag(M).map(f=>f.t).join(' | '));
  ios(M,'r1',['conf t','ip route 0.0.0.0 0.0.0.0 10.0.0.2','end']);ios(M,'r3',['conf t','ip route 192.168.1.0 255.255.255.0 10.0.0.5','end']);ios(M,'r2',['conf t','ip route 192.168.1.0 255.255.255.0 10.0.0.1','ip route 192.168.3.0 255.255.255.0 10.0.0.6','end']);
  cmd(M,'pa','ping 192.168.3.10');ok('lab 5 réussi',bad('s5',M).length===0,bad('s5',M).join(','));
  M=mkL('s6');base3(M);ios(M,'r1',['conf t','router rip','version 2','no auto-summary','network 192.168.1.0','network 10.0.0.0','passive-interface g0/0','end']);ios(M,'r2',['conf t','router rip','version 2','no auto-summary','network 10.0.0.0','end']);
  ios(M,'r3',['conf t','router rip','version 2','no auto-summary','network 10.0.0.0','network 192.168.3.0','passive-interface g0/0','end']);M.run(60000);cmd(M,'pa','ping 192.168.3.10');ok('lab 6 réussi',bad('s6',M).length===0,bad('s6',M).join(','));
  M=mkL('s7');base3(M);ios(M,'r1',['conf t','router ospf 1','router-id 1.1.1.1','network 192.168.1.0 0.0.0.255 area 0','network 10.0.0.0 0.0.0.3 area 0','end']);ios(M,'r2',['conf t','router ospf 1','router-id 2.2.2.2','network 10.0.0.0 0.0.0.3 area 0','network 10.0.0.4 0.0.0.3 area 0','end']);
  ios(M,'r3',['conf t','router ospf 1','router-id 3.3.3.3','network 10.0.0.4 0.0.0.3 area 0','network 192.168.3.0 0.0.0.255 area 0','end']);for(const r of['r1','r2','r3'])ios(M,r,['clear ip ospf process'],['yes']);M.run(90000);cmd(M,'pa','ping 192.168.3.10');ok('lab 7 réussi',bad('s7',M).length===0,bad('s7',M).join(','));
  /* lab 8 */
  M=mkL('s8');ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','no shut','end']);
  Object.assign(M.devs.srv.cfg,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'});M.devs.srv.cfg.svc.dhcp={on:true,pools:[{name:'LAN',start:'192.168.1.100',mask:'255.255.255.0',gw:'192.168.1.1',dns:'192.168.1.10',max:50}]};M.devs.srv.cfg.svc.dns={on:true,recs:[{n:'www.tssr.lan',a:'192.168.1.10'}]};M.refresh();
  M.devs.pa.dh=null;S.DHCPC.start(M,M.devs.pa);M.run(20000);cmd(M,'pa','ping www.tssr.lan');
  ok('lab 8 réussi',bad('s8',M).length===0,bad('s8',M).join(','));
  /* lab 9 */
  M=mkL('s9');ios(M,'s3',['en','conf t','spanning-tree vlan 1 root primary','spanning-tree mode rapid-pvst','int range fa0/1 - 2','spanning-tree portfast','spanning-tree bpduguard enable','end']);
  for(const s of['s1','s2'])ios(M,s,['en','conf t','spanning-tree mode rapid-pvst','end']);M.run(10000);cmd(M,'pa','ping 192.168.1.11');ok('lab 9 réussi',bad('s9',M).length===0,bad('s9',M).join(','));
  ok('diag : STP signalé en info',S.diag(M).some(f=>f.lvl==='info'&&/STP bloque/.test(f.t)));
  /* lab 10 */
  M=mkL('s10');ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','no shut','standby 1 ip 192.168.1.254','standby 1 priority 110','standby 1 preempt','end']);
  ios(M,'r2',['en','conf t','int g0/0','ip address 192.168.1.2 255.255.255.0','no shut','standby 1 ip 192.168.1.254','end']);M.run(40000);cmd(M,'pa','ping 192.168.1.254');
  ok('lab 10 : tâches 1-5',bad('s10',M).join(',')==='6',bad('s10',M).join(','));
  ios(M,'r1',['conf t','int g0/0','shutdown','end']);M.run(15000);const L10=LB('s10');ok('lab 10 : bascule vers R2',L10.tasks[5].ok(M));
  ios(M,'r1',['conf t','int g0/0','no shutdown','end']);M.run(40000);ok('lab 10 : R1 reprend la main',L10.tasks[6].ok(M));
  /* lab 12 */
  M=mkL('s12');M.run(3000);F=S.diag(M);
  ok('diag : VLAN natif différent',F.some(f=>/VLAN natif différent/.test(f.t)),F.map(f=>f.t).join(' | '));
  ok('diag : VLAN 20 refusé sur le trunk',F.some(f=>/VLAN 20 refusé/.test(f.t)),F.map(f=>f.t).join(' | '));
  ios(M,'s2',['en','conf t','int fa0/1','switchport access vlan 10','int gi0/1','switchport trunk native vlan 1','end']);ios(M,'s1',['en','conf t','int gi0/1','switchport trunk allowed vlan add 20','end']);M.run(5000);
  cmd(M,'pa','ping 192.168.10.2');cmd(M,'pb','ping 192.168.20.2');ok('lab 12 réussi',bad('s12',M).length===0,bad('s12',M).join(','))}

 /* ---------- cartes des routeurs, modèles de switch ---------- */
 if(S.portsOf){let M=new Net();const r1=M.add('router',{id:'r1',name:'R1'}),r2=M.add('router',{id:'r2',name:'R2'});
  ok('routeur : ports par défaut inchangés',Object.keys(r1.ports).join()==='Gi0/0,Gi0/1,Gi0/2,Se0/0/0,Se0/0/1'&&r1.ports['Se0/0/0'].mac===S.macOf('r1',3));
  ios(M,'r1',['en','conf t','hostname R1','int g0/0','ip address 192.168.1.1 255.255.255.0','end','copy run start'],['']);
  ios(M,'r1',['conf t','int g0/1','ip address 192.168.9.1 255.255.255.0','end']);
  let r=M.setHw('r1',{mods:{0:'HWIC-2T',1:'HWIC-2T',2:'HWIC-1GE-SFP'}});M.run(3000);
  ok('carte HWIC-2T en emplacement 1 → Se0/1/0 et Se0/1/1',!!r.ok&&!!r1.ports['Se0/1/0']&&!!r1.ports['Se0/1/1']&&!!r1.ports['Gi0/2/0'],JSON.stringify(r));
  ok('changer de carte = redémarrage : config sauvegardée gardée, non sauvegardée perdue',S.ROLES.router.ifc(r1,'Gi0/0').ip==='192.168.1.1'&&!S.ROLES.router.ifc(r1,'Gi0/1').ip);
  let x=ios(M,'r1',['en','show inventory']);ok('show inventory : cartes',/PID: HWIC-2T/.test(x.out)&&/Slot 0 SubSlot 1/.test(x.out)&&/HWIC-1GE-SFP/.test(x.out)&&/CISCO2911\/K9/.test(x.out),x.out);
  x=ios(M,'r1',['show version']);ok('show version : 4 Gigabit, 4 séries',/4 Gigabit Ethernet interfaces/.test(x.out)&&/4 Low-speed serial/.test(x.out),x.out);
  x=ios(M,'r1',['show ip interface brief']);ok('show ip int brief : Serial0/1/0',/Serial0\/1\/0/.test(x.out)&&/GigabitEthernet0\/2\/0/.test(x.out),x.out);
  M.setHw('r2',{mods:{1:'HWIC-2T'}});M.run(3000);ok('R2 sans carte en emplacement 0',!r2.ports['Se0/0/0']&&!!r2.ports['Se0/1/0']);
  M.link('r1','Se0/1/0','r2','Se0/1/1');
  ios(M,'r1',['conf t','int s0/1/0','ip address 10.1.1.1 255.255.255.252','clock rate 64000','no shut','end']);ios(M,'r2',['en','conf t','int s0/1/1','ip address 10.1.1.2 255.255.255.252','no shut','end']);M.run(5000);
  x=ios(M,'r1',['ping 10.1.1.2']);ok('liaison série sur les nouvelles cartes : ping',/Success rate is (80|100) percent/.test(x.out),x.out);
  r=M.setHw('r1',{mods:{0:'HWIC-2T'}});ok('retirer une carte câblée : refusé',r.err==='cable'&&r.ports.includes('Se0/1/0')&&!!r1.ports['Se0/1/0']);
  const M2=Net.from(M.toJSON());ok('cartes gardées à l’enregistrement',!!M2.devs.r1.ports['Se0/1/0']&&!!M2.devs.r1.ports['Gi0/2/0']&&M2.links.length===1&&M2.devs.r1.ports['Se0/1/0'].mac===r1.ports['Se0/1/0'].mac);
  /* switch 48 ports */
  M=new Net();const sw=M.add('switch',{id:'sw',name:'SW'});M.add('pc',{id:'a',name:'A',cfg:{ip:'192.168.1.1',mask:'255.255.255.0'}});M.add('pc',{id:'b',name:'B',cfg:{ip:'192.168.1.2',mask:'255.255.255.0'}});
  M.link('a','Fa0','sw','Fa0/1');ios(M,'sw',['en','conf t','int fa0/1','switchport access vlan 10','end']);
  r=M.setHw('sw',{model:'2960-48TT'});ok('switch 48 ports : Fa0/48, config gardée',!!r.ok&&Object.keys(sw.ports).length===50&&!!sw.ports['Fa0/48']&&S.ROLES.switch.ifc(sw,'Fa0/1').av===10);
  M.link('b','Fa0','sw','Fa0/48');ios(M,'sw',['conf t','int fa0/48','switchport access vlan 10','end']);M.run(3000);
  x=cmd(M,'a','ping 192.168.1.2');ok('ping via Fa0/48',/Reply from 192\.168\.1\.2/.test(x.out),x.out);
  x=ios(M,'sw',['show version']);ok('show version : 2960-48TT',/Catalyst 2960-48TT/.test(x.out)&&/50 Ethernet interfaces \(48 FastEthernet, 2 GigabitEthernet\)/.test(x.out),x.out);
  r=M.setHw('sw',{model:'2960-24TT'});ok('revenir à 24 ports avec Fa0/48 câblé : refusé',r.err==='cable');
  const m3=M.add('mls',{id:'m',name:'M',cfg:{model:'3560-48PS'}});ok('3560-48PS : Gi0/1 à Gi0/4',!!m3.ports['Gi0/4']&&!!m3.ports['Fa0/48'])}

 /* ---------- étape 7 : correction à partir du texte de Packet Tracer ---------- */
 if(S.PT){const P=S.PT,LB=id=>S.LABS.find(l=>l.id===id);
  /* texte « comme Packet Tracer » produit par le simulateur : prompt + commande + sortie */
  const dump=(M,ids,cmds)=>ids.map(id=>{const d=M.devs[id];if(!d.ios){let o='';Cmd.run(M,d,'ipconfig /all',t=>{o+=t+'\n'},()=>{});M.run(100);return d.name+'\nC:\\>ipconfig /all\n'+o}
   return cmds(d).map(c=>{const x=ios(M,id,[c]);return x.out.replace(/^\n/,'')}).join('\n')}).join('\n');
  ok('PT : noms d’interfaces',P.ifShort('Fas 0/1')==='Fa0/1'&&P.ifShort('GigabitEthernet0/0.10')==='Gi0/0.10'&&P.ifShort('Ser 0/0/0')==='Se0/0/0'&&P.macN('00-01-43-96-A2-B1')==='0001.4396.a2b1');
  ok('PT : lecture CDP',(r=>r.length===1&&r[0].peer==='R2'&&r[0].lp==='Se0/0/0'&&r[0].pp==='Se0/0/1')(P.pCdp(['Device ID    Local Intrfce   Holdtme    Capability   Platform    Port ID','R2           Ser 0/0/0       155            R        C2900       Ser 0/0/1'])));
  ok('PT : lecture ipconfig /all (format Packet Tracer)',(o=>o.ip==='192.168.1.10'&&o.mask==='255.255.255.0'&&o.gw==='192.168.1.1'&&o.mac==='0001.4396.a2b1')(P.pIpc(['FastEthernet0 Connection:(default port)','','   Physical Address................: 0001.4396.A2B1','   IPv4 Address....................: 192.168.1.10','   Subnet Mask.....................: 255.255.255.0','   Default Gateway.................: ::','                                     192.168.1.1'])));
  ok('PT : --More-- retiré, blocs par prompt',(B=>B.length===2&&B[0].dev==='R1'&&B[0].kind==='run'&&B[1].kind==='cdp'&&!B[0].lines.some(l=>/More/.test(l)))(P.split('R1#sh run\nhostname R1\n --More-- \n!\nR1#show cdp neighbors\nx')));
  /* lab 5 fait « dans Packet Tracer » */
  let M=Net.from(LB('s5').topo());const r3=['r1','r2','r3'];
  ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.254 255.255.255.0','no shut','int s0/0/0','ip address 10.0.0.1 255.255.255.252','clock rate 64000','no shut','exit','ip route 0.0.0.0 0.0.0.0 10.0.0.2','end']);
  ios(M,'r2',['en','conf t','int s0/0/0','ip address 10.0.0.2 255.255.255.252','no shut','int s0/0/1','ip address 10.0.0.5 255.255.255.252','clock rate 64000','no shut','exit','ip route 192.168.1.0 255.255.255.0 10.0.0.1','ip route 192.168.3.0 255.255.255.0 10.0.0.6','end']);
  ios(M,'r3',['en','conf t','int g0/0','ip address 192.168.3.254 255.255.255.0','no shut','int s0/0/1','ip address 10.0.0.6 255.255.255.252','no shut','exit','ip route 192.168.1.0 255.255.255.0 10.0.0.5','end']);
  M.run(5000);cmd(M,'pa','ping 192.168.3.10');cmd(M,'pc','ping 192.168.1.10');
  let txt=dump(M,['r1','r2','r3','pa','pc'],d=>['show running-config','show cdp neighbors','show arp']);
  let C=P.correct(txt,LB('s5'));
  ok('PT lab 5 : 5 appareils, 4 câbles reconstruits',C.count===5&&C.links===4,C.count+' / '+C.links+' '+C.notes.join(' | ')+' miss:'+C.miss.join(','));
  ok('PT lab 5 : toutes les tâches justes',C.tasks.every(t=>t.st==='ok'),C.tasks.map(t=>t.st).join(',')+' bad:'+C.bad.join(' | '));
  ok('PT : aucune ligne de config incomprise',C.bad.length===0,C.bad.join(' | '));
  /* même travail avec une route oubliée sur R3 */
  ios(M,'r3',['conf t','no ip route 192.168.1.0 255.255.255.0 10.0.0.5','end']);txt=dump(M,['r1','r2','r3','pa','pc'],d=>['show running-config','show cdp neighbors','show arp']);
  C=P.correct(txt,LB('s5'));ok('PT lab 5 : route oubliée → tâche R3 et ping fausses',C.tasks[3].st==='ko'&&C.tasks[5].st==='ko'&&C.tasks[0].st==='ok',C.tasks.map(t=>t.st).join(','));
  ok('PT : le diagnostic voit la route manquante',S.diag(C.net).some(f=>/R3 ne sait pas joindre/.test(f.t)));
  /* lab 3 : VLAN (noms dans show vlan brief), trunk, PC trouvés par la table MAC */
  M=Net.from(LB('s3').topo());for(const s of['s1','s2'])ios(M,s,['en','conf t','vlan 10','name COMPTA','vlan 20','name RH','int fa0/1','switchport mode access','switchport access vlan 10','int fa0/2','switchport mode access','switchport access vlan 20','int gi0/1','switchport mode trunk','end']);
  M.run(5000);cmd(M,'pa','ping 192.168.10.2');cmd(M,'pb','ping 192.168.20.2');
  txt=dump(M,['s1','s2','pa','pb','pc','pd'],d=>['show running-config','show vlan brief','show cdp neighbors','show mac address-table']);
  C=P.correct(txt,LB('s3'));ok('PT lab 3 : 6 appareils, 5 câbles',C.count===6&&C.links===5,C.count+'/'+C.links+' miss:'+C.miss.join(','));
  ok('PT lab 3 : toutes les tâches justes',C.tasks.every(t=>t.st==='ok'),C.tasks.map(t=>t.st).join(',')+' bad:'+C.bad.join(' | '));
  /* lab 2 : sauvegarde vérifiable seulement avec show startup-config */
  M=Net.from(LB('s2').topo());ios(M,'sw',['en','conf t','hostname SW-COMPTA','enable secret cisco','service password-encryption','line console 0','password cisco','login','exit','interface vlan 1','ip address 192.168.1.250 255.255.255.0','no shutdown','exit','ip default-gateway 192.168.1.254','line vty 0 15','password cisco','login','end','copy run start'],['']);
  M.run(3000);cmd(M,'p1','ping 192.168.1.250');txt=dump(M,['sw','p1'],d=>['show running-config','show mac address-table']);
  C=P.correct(txt,LB('s2'));ok('PT lab 2 : hostname changé → switch reconnu',C.count===2&&C.links===1,C.notes.join(' | '));
  ok('PT lab 2 : sans show startup-config, sauvegarde « ? »',C.tasks[7].st==='?'&&C.tasks.slice(0,7).every(t=>t.st==='ok'),C.tasks.map(t=>t.st).join(',')+' bad:'+C.bad.join(' | '));
  C=P.correct(dump(M,['sw','p1'],d=>['show running-config','show startup-config','show mac address-table']),LB('s2'));ok('PT lab 2 : avec show startup-config, sauvegarde juste',C.tasks[7].st==='ok',C.tasks.map(t=>t.st).join(','));
  /* texte écrit comme Packet Tracer (version, duplex, no ip address, mot de passe chiffré, ancien routeur en FastEthernet) */
  {const t='Router#show running-config\nBuilding configuration...\n\nCurrent configuration : 700 bytes\n!\nversion 12.4\nno service timestamps log datetime msec\nservice password-encryption\n!\nhostname R9\n!\nenable secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0\n!\nip cef\nno ipv6 cef\n!\ninterface FastEthernet0/0\n ip address 10.20.0.254 255.255.255.0\n duplex auto\n speed auto\n!\ninterface FastEthernet0/1\n no ip address\n duplex auto\n speed auto\n shutdown\n!\nip classless\n!\nline con 0\n password 7 0822455D0A16\n login\n!\nline vty 0 4\n login\n!\nend\n\nR9#show arp\nProtocol  Address          Age (min)  Hardware Addr   Type   Interface\nInternet  10.20.0.10              1   0001.6471.9C3D  ARPA   FastEthernet0/0\n\nPC-X\nC:\\>ipconfig /all\n\nFastEthernet0 Connection:(default port)\n   Physical Address................: 0001.6471.9C3D\n   IPv4 Address....................: 10.20.0.10\n   Subnet Mask.....................: 255.255.255.0\n   Default Gateway.................: ::\n                                     10.20.0.254\n';
   const C2=P.correct(t,null),R9=Object.values(C2.net.devs).find(d=>d.type==='router');
   ok('PT : texte Packet Tracer réel (routeur FastEthernet, secret chiffré) lu',C2.count===2&&C2.links===1&&C2.bad.length===0&&R9.name==='R9'&&S.ROLES.router.ifc(R9,'Gi0/0').ip==='10.20.0.254'&&!S.ROLES.router.ifc(R9,'Gi0/0').shut&&S.ROLES.router.ifc(R9,'Gi0/1').shut,C2.bad.join(' | ')+' '+C2.notes.join(' | '));
   ok('PT : le PC répond au ping de sa passerelle',S.diag(C2.net).filter(f=>f.lvl==='ko').length===0)}
  /* sans lab : réseau libre reconstruit */
  C=P.correct(txt,null);ok('PT sans lab : réseau reconstruit, pas de tâches',C.tasks===null&&C.count===2)}

 /* étape 8 : missions en entreprise, chacune résolue comme le ferait l'élève */
 if(S.MISSIONS){const MB=id=>S.MISSIONS.find(m=>m.id===id),mkM=id=>{const n=Net.from(MB(id).topo());n.run(3000);return n},badM=(id,M)=>MB(id).tasks.map((t,i)=>{try{return t.ok(M)?null:i+1}catch(e){return i+1+'!'+e.message}}).filter(x=>x!=null);
  const hc=(M,id,c)=>Object.assign(M.devs[id].cfg,c),renew=(M,L)=>{for(const p of L){M.devs[p].dh=null;S.DHCPC.start(M,M.devs[p])}M.run(30000)},sec=['enable secret Tssr2026','line console 0','password cisco','login','exit'];
  ok('missions : 10, aucune tâche juste au départ',S.MISSIONS.length===10&&S.MISSIONS.every(m=>badM(m.id,mkM(m.id)).length===m.tasks.length),S.MISSIONS.map(m=>m.id+':'+badM(m.id,mkM(m.id)).length+'/'+m.tasks.length).join(' '));
  let M=mkM('m1');M.link('pn','Fa0','sw','Fa0/3');hc(M,'pn',{ip:'192.168.10.13',mask:'255.255.255.0',gw:'192.168.10.254'});ok('mission 1 réussie',badM('m1',M).length===0,badM('m1',M).join(','));
  M=mkM('m2');ios(M,'sw',['en','conf t','vlan 20','name COMPTA','int range fa0/3 - 4','switchport mode access','switchport access vlan 20','end','write']);ok('mission 2 réussie',badM('m2',M).length===0,badM('m2',M).join(','));
  M=mkM('m3');ok('mission 3 : panne de départ (étage coupé)',!S.reach(M,'pe','172.16.0.10'));ios(M,'s2',['en','conf t','int gi0/1','no shutdown','int fa0/1','switchport access vlan 1','end']);M.run(3000);ok('mission 3 : PC-ETAGE2 encore en panne (passerelle)',!S.reach(M,'pf','172.16.0.10'));hc(M,'pf',{gw:'192.168.10.254'});ok('mission 3 réussie',badM('m3',M).length===0,badM('m3',M).join(','));
  M=mkM('m4');M.link('r1','Gi0/0','sw','Gi0/1');[['v1',1],['v2',2],['a1',3],['a2',4]].forEach(([p,f])=>M.link(p,'Fa0','sw','Fa0/'+f));
  ios(M,'sw',['en','conf t','vlan 10','name VENTE','vlan 20','name ADMIN','int range fa0/1 - 2','switchport mode access','switchport access vlan 10','int range fa0/3 - 4','switchport mode access','switchport access vlan 20','int gi0/1','switchport mode trunk','end']);
  ios(M,'r1',['en','conf t','int g0/0','no shut','int g0/0.10','encapsulation dot1Q 10','ip address 172.16.10.1 255.255.255.192','int g0/0.20','encapsulation dot1Q 20','ip address 172.16.10.65 255.255.255.224','end']);
  hc(M,'v1',{ip:'172.16.10.10',mask:'255.255.255.192',gw:'172.16.10.1'});hc(M,'v2',{ip:'172.16.10.11',mask:'255.255.255.192',gw:'172.16.10.1'});hc(M,'a1',{ip:'172.16.10.70',mask:'255.255.255.224',gw:'172.16.10.65'});hc(M,'a2',{ip:'172.16.10.71',mask:'255.255.255.224',gw:'172.16.10.65'});M.run(3000);
  ok('mission 4 réussie',badM('m4',M).length===0,badM('m4',M).join(','));
  hc(M,'a2',{mask:'255.255.255.0'});ok('mission 4 : masque /24 refusé pour ADMIN',badM('m4',M).includes(5));
  M=mkM('m5');M.link('r1','Se0/0/0','r2','Se0/0/0');
  ios(M,'r1',['en','conf t','int s0/0/0','ip address 10.0.0.1 255.255.255.252','clock rate 64000','no shut','router ospf 1','router-id 1.1.1.1','passive-interface g0/0','network 192.168.1.0 0.0.0.255 area 0','network 10.0.0.0 0.0.0.3 area 0','end','write']);
  ios(M,'r2',['en','conf t','int s0/0/0','ip address 10.0.0.2 255.255.255.252','no shut','router ospf 1','router-id 2.2.2.2','passive-interface g0/0','network 192.168.2.0 0.0.0.255 area 0','network 10.0.0.0 0.0.0.3 area 0','end','write']);M.run(60000);
  ok('mission 5 réussie',badM('m5',M).length===0,badM('m5',M).join(','));
  if(S.PT){cmd(M,'ps','ping 192.168.1.1');cmd(M,'pg','ping 192.168.2.1');const tx=['r1','r2'].map(id=>['show running-config','show startup-config','show cdp neighbors','show arp'].map(c=>ios(M,id,[c]).out.replace(/^\n/,'')).join('\n')).join('\n')+'\n'+['ps','pg'].map(id=>{const d=M.devs[id];let o='';Cmd.run(M,d,'ipconfig /all',t=>{o+=t+'\n'},()=>{});M.run(100);return d.name+'\nC:\\>ipconfig /all\n'+o}).join('\n');
   const C5=S.PT.correct(tx,MB('m5'));ok('mission 5 corrigée depuis le texte Packet Tracer',C5.count===4&&C5.links===3&&C5.bad.length===0&&C5.tasks.every(t=>t.st==='ok'),C5.bad.join(' | ')+' '+C5.tasks.map(t=>t.st).join(','))}
  M=mkM('m6');ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.50.1 255.255.255.0','no shut','end']);M.devs.dh.cfg.svc.dhcp={on:true,pools:[{name:'MAGASIN',start:'192.168.50.21',mask:'255.255.255.0',gw:'192.168.50.1',dns:'',max:234}]};M.run(3000);renew(M,['p1','p2','p3']);
  ok('mission 6 réussie',badM('m6',M).length===0,badM('m6',M).join(',')+' '+['p1','p2','p3'].map(p=>JSON.stringify(M.devs[p].dh&&S.ip.s(M.devs[p].dh.a))).join(' '));
  M=mkM('m7');M.run(60000);ok('mission 7 : site B coupé au départ',!S.reach(M,'pa','192.168.3.10'));
  ios(M,'r2',['en','conf t','router ospf 1','no passive-interface s0/0/1','end']);ios(M,'r3',['en','conf t','router ospf 1','no network 10.0.0.4 0.0.0.3 area 1','network 10.0.0.4 0.0.0.3 area 0','end']);M.run(60000);
  ok('mission 7 : routage réparé, passerelle de PC-B encore fausse',badM('m7',M).join(',')==='2',badM('m7',M).join(','));hc(M,'pb',{gw:'192.168.3.254'});ok('mission 7 réussie',badM('m7',M).length===0,badM('m7',M).join(','));
  M=mkM('m8');ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.2 255.255.255.0','standby 1 ip 192.168.1.1','standby 1 priority 110','standby 1 preempt','end']);ios(M,'r2',['en','conf t','int g0/0','ip address 192.168.1.3 255.255.255.0','no shut','standby 1 ip 192.168.1.1','end']);M.run(30000);
  ok('mission 8 réussie (dont test de panne sur copie)',badM('m8',M).length===0,badM('m8',M).join(','));ok('mission 8 : le réseau de l’élève n’est pas touché par le test de panne',!S.ROLES.router.ifc(M.devs.r1,'Gi0/0').shut);
  M=mkM('m8');ios(M,'r1',['en','conf t','int g0/0','standby 1 ip 192.168.1.1','end']);ok('mission 8 : garder .1 sur R1 = refusé',badM('m8',M).includes(2));
  M=mkM('m9');M.link('s1','Gi0/1','s2','Gi0/1');M.link('r1','Gi0/0','s1','Gi0/2');M.link('u1','Fa0','s1','Fa0/1');M.link('u2','Fa0','s2','Fa0/1');M.link('srv','Fa0','s2','Fa0/2');M.link('dh','Fa0','s1','Fa0/3');
  for(const s of['s1','s2'])ios(M,s,['en','conf t','vlan 10','name USERS','vlan 20','name SERVEURS','int fa0/1','switchport mode access','switchport access vlan 10','int gi0/1','switchport mode trunk','exit',...sec,'end','write']);
  ios(M,'s1',['conf t','int gi0/2','switchport mode trunk','int fa0/3','switchport mode access','switchport access vlan 10','end','write']);ios(M,'s2',['conf t','int fa0/2','switchport mode access','switchport access vlan 20','end','write']);
  ios(M,'r1',['en','conf t','int g0/0','no shut','int g0/0.10','encapsulation dot1Q 10','ip address 192.168.10.254 255.255.255.0','int g0/0.20','encapsulation dot1Q 20','ip address 192.168.20.254 255.255.255.0','exit',...sec,'end','write']);hc(M,'dh',{ip:'192.168.10.250',mask:'255.255.255.0',gw:'192.168.10.254'});M.devs.dh.cfg.svc.dhcp={on:true,pools:[{name:'USERS',start:'192.168.10.1',mask:'255.255.255.0',gw:'192.168.10.254',dns:'',max:249}]};
  hc(M,'srv',{ip:'192.168.20.10',mask:'255.255.255.0',gw:'192.168.20.254'});M.run(3000);renew(M,['u1','u2']);
  ok('mission 9 réussie',badM('m9',M).length===0,badM('m9',M).join(','));
  ok('missions : chacune a ticket, notion, fiche modèle, récap',S.MISSIONS.every(m=>m.ticket&&m.ticket.demande.length&&m.notion&&m.modele.length>=3&&m.recap.length&&m.tasks.every(t=>t.h1&&t.h2)));
 }

 /* ===== étape 9 : NAT / PAT, ACL, TCP (curl) ===== */
 if(S.IOS&&S.NAT){const IOS=S.IOS;
  const ios=(N,id,lines,ans=[])=>{const d=N.devs[id];let out='';const c={net:N,d,out:(s,same)=>{out+=(same?'':'\n')+s},ask:(p,cb)=>{out+='\n'+p;c.q=cb},busy:()=>{},changed:()=>{}};
   if(!d.cli||d.cli.mode==='off'){IOS.exec(c,'');}const res=[];for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}out+='\n'+IOS.prompt(d)+l;res.push(IOS.exec(c,l));N.run(3000)}return{out,res,d}};
  const nat=()=>{const N=new Net();N.add('router',{id:'r1',name:'R1'});N.add('switch',{id:'sw',name:'SW'});N.add('switch',{id:'sx',name:'SWX'});
   N.add('pc',{id:'p1',name:'PC1',cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'}});N.add('pc',{id:'p2',name:'PC2',cfg:{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.1'}});
   N.add('server',{id:'in',name:'SRV-IN',cfg:{ip:'192.168.1.100',mask:'255.255.255.0',gw:'192.168.1.1'}});
   N.add('server',{id:'web',name:'WEB',cfg:{ip:'203.0.113.10',mask:'255.255.255.0',gw:'203.0.113.254'}});N.add('pc',{id:'ext',name:'EXT',cfg:{ip:'203.0.113.50',mask:'255.255.255.0',gw:'203.0.113.254'}});
   N.link('p1','Fa0','sw','Fa0/1');N.link('p2','Fa0','sw','Fa0/2');N.link('in','Fa0','sw','Fa0/3');N.link('r1','Gi0/0','sw','Gi0/1');
   N.link('web','Fa0','sx','Fa0/1');N.link('ext','Fa0','sx','Fa0/2');N.link('r1','Gi0/1','sx','Gi0/1');
   ios(N,'r1',['en','conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','no shut','int g0/1','ip address 203.0.113.1 255.255.255.0','no shut','end']);N.run(5000);return N};
  let N=nat(),r=cmd(N,'p1','ping 203.0.113.10');
  ok('NAT : sans NAT, le serveur public ne sait pas répondre',!/Reply from 203/.test(r.out),r.out);
  let x=ios(N,'r1',['conf t','access-list 1 permit 192.168.1.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload','int g0/0','ip nat inside','int g0/1','ip nat outside','end']);
  ok('PAT : commandes acceptées',x.res.every(y=>y.ok),x.out);
  r=cmd(N,'p1','ping 203.0.113.10');let r2=cmd(N,'p2','ping 203.0.113.10');
  ok('PAT : PC1 et PC2 sortent par la même adresse publique',/Received = 4/.test(r.out)&&/Received = 4/.test(r2.out),r.out+r2.out);
  x=ios(N,'r1',['show ip nat translations']);
  ok('show ip nat translations : icmp 203.0.113.1:… ↔ 192.168.1.10:…',/icmp 203\.0\.113\.1:\d+\s+192\.168\.1\.10:\d+\s+203\.0\.113\.10:\d+/.test(x.out)&&/192\.168\.1\.11:/.test(x.out),x.out);
  x=ios(N,'r1',['show ip nat statistics']);ok('show ip nat statistics : interfaces et règle',/Outside interfaces:\n  GigabitEthernet0\/1/.test(x.out)&&/access-list 1 interface GigabitEthernet0\/1 overload/.test(x.out),x.out);
  r=cmd(N,'p1','curl http://203.0.113.10');ok('curl : page web du serveur à travers la PAT',/<h1>WEB<\/h1>/.test(r.out),r.out);
  r=cmd(N,'p1','curl http://203.0.113.50');ok('curl vers un PC : connexion refusée',/Couldn't connect to server/.test(r.out),r.out);
  x=ios(N,'r1',['conf t','ip nat inside source static 192.168.1.100 203.0.113.5','end']);r=cmd(N,'ext','ping 203.0.113.5');
  ok('NAT statique : un poste d’Internet joint le serveur interne par son adresse publique',/Reply from 203\.0\.113\.5/.test(r.out),r.out);
  r=cmd(N,'ext','curl http://203.0.113.5');ok('NAT statique : le site interne est publié',/<h1>SRV-IN<\/h1>/.test(r.out),r.out);
  x=ios(N,'r1',['show running-config']);
  ok('running-config : lignes NAT et ACL',/interface GigabitEthernet0\/0\n ip address 192\.168\.1\.1 255\.255\.255\.0\n ip nat inside/.test(x.out)&&/ip nat inside source list 1 interface GigabitEthernet0\/1 overload/.test(x.out)&&/ip nat inside source static 192\.168\.1\.100 203\.0\.113\.5/.test(x.out)&&/access-list 1 permit 192\.168\.1\.0 0\.0\.0\.255/.test(x.out),x.out);
  /* ACL étendue : PC2 n'a plus le web, mais garde le ping */
  x=ios(N,'r1',['conf t','access-list 101 deny tcp host 192.168.1.11 any eq 80','access-list 101 permit ip any any','int g0/0','ip access-group 101 in','end']);
  ok('ACL étendue : commandes acceptées',x.res.every(y=>y.ok),x.out);
  r=cmd(N,'p2','curl http://203.0.113.10');r2=cmd(N,'p2','ping 203.0.113.10');let r3=cmd(N,'p1','curl http://203.0.113.10');
  ok('ACL étendue : PC2 bloqué pour le web, ping autorisé, PC1 pas touché',/Couldn't connect/.test(r.out)&&/Received = 4/.test(r2.out)&&/<h1>WEB/.test(r3.out),r.out+r2.out+r3.out);
  x=ios(N,'r1',['show access-lists']);
  ok('show access-lists : port affiché « www » et compteur de correspondances',/Extended IP access list 101\n    10 deny tcp host 192\.168\.1\.11 any eq www \(\d+ match/.test(x.out)&&/20 permit ip any any \(\d+ matches\)/.test(x.out)&&/Standard IP access list 1\n    10 permit 192\.168\.1\.0, wildcard bits 0\.0\.0\.255/.test(x.out),x.out);
  /* ACL standard : PC1 refusé → « Destination host unreachable » renvoyé par le routeur */
  x=ios(N,'r1',['conf t','access-list 10 deny host 192.168.1.10','access-list 10 permit any','int g0/0','no ip access-group 101 in','ip access-group 10 in','end']);
  r=cmd(N,'p1','ping 203.0.113.10');r2=cmd(N,'p2','ping 203.0.113.10');
  ok('ACL standard : PC1 refusé (réponse du routeur), PC2 passe',/Reply from 192\.168\.1\.1: Destination host unreachable/.test(r.out)&&/Received = 4/.test(r2.out),r.out+r2.out);
  x=ios(N,'r1',['show access-lists 10']);ok('ACL standard : « host » affiché sans le mot host, deny aligné',/10 deny   192\.168\.1\.10 \(\d+ match/.test(x.out)&&/20 permit any/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','access-list 10 permit tcp any any']);ok('ACL standard : un protocole est refusé (% Invalid input)',/% Invalid input/.test(x.out),x.out);
  x=ios(N,'r1',['ip access-list extended WEB','permit tcp any any eq 80','deny ip any any','15 permit icmp any any echo','do show access-lists WEB','end']);
  ok('ACL nommée : invite (config-ext-nacl)#, numéros 10/15/20',/R1\(config-ext-nacl\)#permit/.test(x.out)&&/Extended IP access list WEB\n    10 permit tcp any any eq www\n    15 permit icmp any any echo\n    20 deny ip any any/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','no access-list 10 permit any','end','show access-lists 10']);ok('no access-list 10 … supprime toute l’ACL 10',!/Standard IP access list 10/.test(x.out),x.out);
  /* pool sans overload : 1 adresse = 1 poste à la fois */
  N=nat();ios(N,'r1',['conf t','access-list 1 permit 192.168.1.0 0.0.0.255','ip nat pool PUB 203.0.113.20 203.0.113.20 netmask 255.255.255.0','ip nat inside source list 1 pool PUB','int g0/0','ip nat inside','int g0/1','ip nat outside','end']);
  r=cmd(N,'p1','ping 203.0.113.10');r2=cmd(N,'p2','ping 203.0.113.10');
  ok('NAT dynamique : pool d’1 adresse épuisé pour le 2e poste',/Received = [34]/.test(r.out)&&!/Reply from 203/.test(r2.out),r.out+r2.out);
  x=ios(N,'r1',['show ip nat translations']);ok('NAT dynamique : ligne --- 203.0.113.20 192.168.1.10',/---  203\.0\.113\.20\s+192\.168\.1\.10/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','no ip nat pool PUB']);ok('pool utilisé : « %Pool PUB in use, cannot destroy »',/%Pool PUB in use, cannot destroy/.test(x.out),x.out);
  x=ios(N,'r1',['ip nat pool X 203.0.113.30 203.0.113.20 netmask 255.255.255.0']);ok('pool à l’envers refusé',/End address less than starting address/.test(x.out),x.out);
  /* ACL entrante qui oublie OSPF : le voisin tombe */
  const o=new Net();o.add('router',{id:'a',name:'RA'});o.add('router',{id:'b',name:'RB'});o.link('a','Gi0/0','b','Gi0/0');
  ios(o,'a',['en','conf t','int g0/0','ip address 10.0.0.1 255.255.255.252','no shut','router ospf 1','network 10.0.0.0 0.0.0.3 area 0','end']);
  ios(o,'b',['en','conf t','int g0/0','ip address 10.0.0.2 255.255.255.252','no shut','router ospf 1','network 10.0.0.0 0.0.0.3 area 0','end']);o.run(90000);
  const up=()=>(o.devs.a.ospf&&Object.values(o.devs.a.ospf.nb||{}).some(n=>n.st==='FULL'));const u0=up();
  ios(o,'a',['conf t','access-list 120 permit tcp any any','int g0/0','ip access-group 120 in','end']);o.run(60000);
  ok('ACL entrante sans « permit ospf » : le voisin OSPF tombe (refus implicite)',u0&&!up(),JSON.stringify(o.devs.a.ospf&&o.devs.a.ospf.nb));
 }

 /* labs 13, 14 et mission 10 : solutions */
 if(S.web&&S.IOS){const IOS=S.IOS;const LB=id=>S.LABS.find(l=>l.id===id);
  const io=(N,id,lines)=>{const d=N.devs[id];const c={net:N,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}IOS.exec(c,l);N.run(1000)}};
  const gate=(L,N,P0)=>{const P=Object.assign({},P0||{});let ch=true;while(ch){ch=false;L.tasks.forEach((t,i)=>{if(P[i])return;if(t.after!=null&&!P[t.after])return;let v=false;try{v=!!t.ok(N)}catch(e){}if(v){P[i]=1;ch=true}})}return P};
  let L=LB('s13'),N=Net.from(L.topo());N.run(3000);let P=gate(L,N);ok('lab 13 : aucune tâche au départ',!Object.keys(P).length,JSON.stringify(P));
  io(N,'r1',['en','conf t','access-list 10 deny host 192.168.10.11','access-list 10 permit any','int g0/1','ip access-group 10 out','end']);P=gate(L,N);ok('lab 13 : ACL standard → tâches 1 à 3',P[0]&&P[1]&&P[2]&&!P[4],JSON.stringify(P));
  io(N,'r1',['conf t','int g0/1','no ip access-group 10 out','exit','access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq www','access-list 110 deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10','access-list 110 permit ip any any','int g0/0','ip access-group 110 in','end','copy running-config startup-config','']);
  const P13=gate(L,N,P);ok('lab 13 : solution complète acceptée',L.tasks.every((t,i)=>P13[i]),JSON.stringify(P13));
  L=LB('s14');N=Net.from(L.topo());N.run(3000);P=gate(L,N);ok('lab 14 : seule l’observation est cochée au départ',Object.keys(P).join()==='0',JSON.stringify(P));
  io(N,'r1',['en','conf t','int g0/0','ip nat inside','int g0/1','ip nat outside','exit','access-list 1 permit 192.168.10.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload','ip nat inside source static 192.168.10.100 203.0.113.5','end','copy running-config startup-config','']);
  P=gate(L,N);ok('lab 14 : solution complète acceptée',L.tasks.every((t,i)=>P[i]),JSON.stringify(P));
  if(S.EIGRP){const L=LB('s16'),N=Net.from(L.topo());N.run(3000);let P=gate(L,N);ok('lab 16 : aucune tâche au départ',!Object.keys(P).length,JSON.stringify(P));
   io(N,'r1',['en','conf t','router eigrp 100','network 192.168.1.0 0.0.0.255','network 10.0.12.0 0.0.0.3','passive-interface g0/0','end']);
   io(N,'r2',['en','conf t','router eigrp 100','network 10.0.12.0 0.0.0.3','network 10.0.23.0 0.0.0.3','end']);
   io(N,'r3',['en','conf t','router eigrp 100','network 10.0.23.0 0.0.0.3','network 192.168.3.0 0.0.0.255','passive-interface g0/0','end']);N.run(20000);
   P=gate(L,N,P);ok('lab 16 : solution complète acceptée',L.tasks.every((t,i)=>P[i]),JSON.stringify(P));
   const U=typeof window!=='undefined'&&window.SIMU_UI&&window.SIMU_UI.l3Model,M=U?U(N):null;ok('vue couche 3 : 4 réseaux, 3 routeurs, voisins EIGRP',!M||(M.nets.length===4&&M.rts.length===3&&M.nb.filter(x=>x.p==='EIGRP').length===4),M&&JSON.stringify({n:M.nets.length,r:M.rts.length,nb:M.nb.length}))}
  L=LB('s15');N=Net.from(L.topo());N.run(3000);P=gate(L,N);ok('lab 15 : aucune tâche au départ',!Object.keys(P).length,JSON.stringify(P));
  io(N,'r1',['en','conf t','hostname R1','ip domain-name tssr.lan','crypto key generate rsa','1024','username admin secret Adm1n!','enable secret cisco','ip ssh version 2','line vty 0 4','login local','transport input ssh','end']);
  {const d=N.devs.pa;for(const l of ['ssh -l admin 192.168.1.1','yes','Adm1n!','exit'])Cmd.run(N,d,l,()=>{},()=>{}),N.run(8000)}
  io(N,'s1',['en','conf t','interface fa0/1','switchport mode access','switchport port-security','switchport port-security maximum 1','switchport port-security mac-address sticky','switchport port-security violation shutdown','end']);
  Cmd.run(N,N.devs.pa,'ping 192.168.1.1',()=>{},()=>{});N.run(8000);P=gate(L,N,P);ok('lab 15 : tâches 1 à 6',[0,1,2,3,4,5].every(i=>P[i])&&!P[6],JSON.stringify(P));
  io(N,'r1',['copy running-config startup-config','']);io(N,'s1',['copy running-config startup-config','']);P=gate(L,N,P);ok('lab 15 : solution complète acceptée',L.tasks.every((t,i)=>P[i]),JSON.stringify(P));
  const m=S.MISSIONS.find(x=>x.id==='m10');N=Net.from(m.topo());N.run(3000);
  io(N,'r1',['en','conf t','int g0/0','ip nat inside','ip access-group 110 in','int g0/2','ip nat inside','int g0/1','ip nat outside','exit','access-list 1 permit 192.168.10.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload','ip nat inside source static 192.168.20.10 203.0.113.5','access-list 110 deny ip host 192.168.10.50 192.168.20.0 0.0.0.255','access-list 110 permit ip any any','end','copy running-config startup-config','']);
  const bad=m.tasks.map((t,i)=>{try{return t.ok(N)?null:i+1}catch(e){return i+1+'!'+e.message}}).filter(x=>x!=null);ok('mission 10 réussie',!bad.length,bad.join(','));
  N=Net.from(m.topo());N.run(3000);io(N,'r1',['en','conf t','int g0/0','ip nat inside','ip access-group 111 in','int g0/1','ip nat outside','exit','access-list 1 permit 192.168.10.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload','access-list 111 deny ip host 192.168.10.50 192.168.20.0 0.0.0.255','end']);
  ok('mission 10 : ACL sans « permit ip any any » → l’invité perd aussi Internet',!m.tasks[5].ok(N)&&!m.tasks[0].ok(N));
 }

 /* ECF blanc (étape 10) : sujets court et complet, rien de juste au départ, solution = 20/20 */
 if(S.ECF){const io=(N,id,lines)=>{const d=N.devs[id];const c={net:N,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}S.IOS.exec(c,l);N.run(500)}};
  const solve=S.ECF.solve;
  const hows=new Set();
  for(const[seed,size]of[[11,'court'],[12,'complet'],[77,'complet'],[123,'complet'],[5,'court']]){const L=S.ECF.gen(seed,size);hows.add(L.P.how);const N=Net.from(L.topo());N.run(2000);
   const r0=L.tasks.map(t=>{try{return!!t.ok(N)}catch(e){return false}});ok(`ECF ${size} (${seed}) : rien de juste au départ`,!r0.some(Boolean),r0.join());
   solve(L,N);const r1=L.tasks.map(t=>{try{return!!t.ok(N)}catch(e){return'!'+e.message}});ok(`ECF ${size} (${seed}, ${L.P.how}) : la solution vaut 20/20`,S.ECF.note(L,r1.map(x=>x===true))===20,r1.map((x,i)=>x===true?'':i+1+':'+x).filter(Boolean).join(' '))}
  ok('ECF : barème court = 20 points',S.ECF.gen(3,'court').tot===20);
 }

 /* Étape 13 : Telnet, SSH, port-security */
 if(S.REMOTE&&S.PSEC){const SW=S.ROLES.switch;const N=new Net();N.add('router',{id:'r1',name:'Router',x:0,y:0});N.add('switch',{id:'s1',name:'Switch',x:0,y:0});N.add('pc',{id:'p1',name:'PC1',x:0,y:0,cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'}});
  N.link('p1','Fa0','s1','Fa0/1');N.link('r1','Gi0/0','s1','Gi0/1');
  const ios=(id,lines)=>{const d=N.devs[id],o=[];const c={net:N,d,out:x=>o.push(String(x)),ask:(p,cb)=>{o.push(p);c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);N.run(200);continue}S.IOS.exec(c,l);N.run(200)}return o.join('\n')};
  const pc=lines=>{const d=N.devs.p1,o=[];for(const l of lines){if(S.REMOTE.on(d))o.push(S.REMOTE.prompt(N,d)+l);Cmd.run(N,d,l,x=>o.push(String(x)),()=>{});N.run(9000)}return o.join('\n')};
  ios('r1',['en','conf t','hostname R1','interface g0/0','ip address 192.168.1.1 255.255.255.0','no shutdown','end']);N.run(3000);
  let o=pc(['telnet 192.168.1.1']);ok('Telnet sans mot de passe vty : refus IOS',/Password required, but none set/.test(o)&&!S.REMOTE.on(N.devs.p1),o);
  ios('r1',['en','conf t','line vty 0 4','password cisco','login','end']);
  o=pc(['telnet 192.168.1.1','faux','cisco']);ok('Telnet : mot de passe vty, session R1>',/User Access Verification/.test(o)&&S.REMOTE.prompt(N,N.devs.p1)==='R1>',o);
  o=pc(['enable']);ok('Telnet : enable sans enable secret → % No password set',/% No password set/.test(o),o);
  o=pc(['show ip interface brief','exit']);ok('Telnet : commande distante puis exit ferme la session',/GigabitEthernet0\/0\s+192\.168\.1\.1/.test(o)&&/Connection to host lost/.test(o)&&!S.REMOTE.on(N.devs.p1),o);
  o=ios('r1',['en','conf t','crypto key generate rsa','end']);ok('crypto key sans domaine : message IOS',/% Please define a domain-name first\./.test(o),o);
  o=ios('r1',['en','conf t','ip domain-name tssr.lan','crypto key generate rsa','1024','ip ssh version 2','username admin secret cisco','line vty 0 4','login local','transport input ssh','end']);
  ok('crypto key generate rsa : nom, question, SSH activé',/The name for the keys will be: R1\.tssr\.lan/.test(o)&&/How many bits in the modulus \[512\]:/.test(o)&&/%SSH-5-ENABLED: SSH 1\.99 has been enabled/.test(o),o);
  const rc=ios('r1',['en','show running-config']);ok('running-config : username, ip ssh version 2, domaine, login local, transport input ssh',/username admin secret 5 /.test(rc)&&/ip ssh version 2/.test(rc)&&/ip domain-name tssr\.lan/.test(rc)&&/ login local/.test(rc)&&/ transport input ssh/.test(rc),rc);
  ok('show ip ssh',/SSH Enabled - version 2\.0/.test(ios('r1',['en','show ip ssh'])));
  o=pc(['telnet 192.168.1.1']);ok('transport input ssh : Telnet refusé',/Could not open connection to the host, on port 23: Connect failed/.test(o),o);
  o=pc(['ssh -l admin 192.168.1.1','yes','mauvais','cisco']);ok('SSH : empreinte, mot de passe du compte local, session R1>',/authenticity of host/.test(o)&&/Permanently added/.test(o)&&S.REMOTE.prompt(N,N.devs.p1)==='R1>',o);pc(['exit']);
  ios('r1',['en','conf t','access-list 10 permit host 192.168.1.20','line vty 0 4','access-class 10 in','end']);
  o=pc(['ssh -l admin 192.168.1.1']);ok('access-class : le PC non autorisé est refusé',/port 22: Connection refused/.test(o),o);
  /* port-security */
  o=ios('s1',['en','conf t','interface fa0/1','switchport port-security','end']);ok('port-security sur un port dynamique : refusé',/Command rejected: FastEthernet0\/1 is a dynamic port\./.test(o),o);
  ios('s1',['en','conf t','interface fa0/1','switchport mode access','switchport port-security','switchport port-security mac-address sticky','end']);
  pc(['ping 192.168.1.1']);const mac=N.devs.p1.ports.Fa0.mac;
  const sc=ios('s1',['en','show running-config']);ok('sticky : l’adresse du PC est retenue dans la configuration',sc.includes(' switchport port-security mac-address sticky '+mac)&&/ switchport port-security\n/.test(sc),sc.split('\n').filter(x=>/port-security/.test(x)).join(' | '));
  const sw=N.devs.s1;SW.rx(N,sw,'Fa0/1',{src:'0000.1111.2222',dst:S.BC,type:'arp',arp:{op:1,sip:ip.n('192.168.1.99'),smac:'0000.1111.2222',tip:ip.n('192.168.1.1'),tmac:'0000.0000.0000'}});N.run(100);
  o=ios('s1',['en','show port-security interface fa0/1']);ok('violation : port err-disabled, Secure-shutdown, 1 violation',sw.errd&&sw.errd['Fa0/1']&&/Port Status\s+: Secure-shutdown/.test(o)&&/Security Violation Count\s+: 1/.test(o),o);
  o=ios('s1',['en','show port-security']);ok('show port-security : ligne du port',/Fa0\/1\s+1\s+1\s+1\s+Shutdown/.test(o),o);
  ios('s1',['en','conf t','interface fa0/1','shutdown','no shutdown','end']);N.run(2000);ok('shutdown puis no shutdown : le port revient',!sw.errd['Fa0/1']&&N.portUp('s1','Fa0/1'));
 }
 /* Étape 15 : comparer ma config à la solution */
 if(S.CMP&&S.ECF){const L=S.ECF.gen(4242,'complet'),sol=S.CMP.ecfSol(L);
  const N0=Net.from(L.topo());const D0=S.CMP.compare(N0,sol);ok('comparaison : sujet de départ = des lignes manquent sur R1, R2 et SW',['R1','R2'].every(n=>{const x=D0.find(d=>d.name===n);return x&&x.miss>3}),JSON.stringify(D0.map(d=>[d.name,d.miss,d.extra])));
  const N1=Net.from(L.topo());N1.run(2000);S.ECF.solve(L,N1);const D1=S.CMP.compare(N1,sol);ok('comparaison : solution complète = tout identique',D1.every(d=>!d.miss&&!d.extra),JSON.stringify(D1.filter(d=>d.miss||d.extra).map(d=>[d.name,d.rows.filter(r=>r.t!=='='&&r.t!=='~')])));
  const r1=Object.values(N1.devs).find(d=>d.name==='R1');const c={net:N1,d:r1,out:()=>{},ask:()=>{},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of ['en','cisco','conf t','interface g0/1','no ip nat outside','exit','ip route 9.9.9.0 255.255.255.0 g0/1','end'])S.IOS.exec(c,l);
  const D2=S.CMP.compare(N1,sol),x=D2.find(d=>d.name==='R1');ok('comparaison : ligne retirée = « manque » dans son bloc, ligne ajoutée = « en trop »',x&&x.miss===1&&x.extra===1&&x.rows.some(r=>r.t==='-'&&r.l==='ip nat outside'&&r.in)&&x.rows.some(r=>r.t==='+'&&/^ip route 9\.9\.9\.0/.test(r.l))&&x.rows.some(r=>r.t==='~'&&r.l==='interface GigabitEthernet0/1'),x&&JSON.stringify(x.rows.filter(r=>r.t!=='=')))}
 /* Étape 16 : documentation automatique */
 if(S.DOC&&S.ECF){const L=S.ECF.gen(777,'complet'),N=Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);N.run(30000);const r=S.DOC.build(N,{titre:'Test doc',pings:true});
  ok('documentation : toutes les parties présentes',['1. Schéma','2. Matériel','3. Câblage','4. Plan d’adressage','5. VLAN','6. Routage','7. Tests','8. Configurations','9. Fiche'].every(x=>r.html.includes(x))&&/<svg /.test(r.html)&&(r.html.match(/<line /g)||[]).length===N.links.length&&N.links.length>0&&r.html.includes('show running-config'),'');
  ok('documentation : plan d’adressage avec les adresses du sujet',r.html.includes(L.P.ga)&&r.html.includes(L.P.srvA),'');
  ok('documentation : fonctions détectées (VLAN, trunk, sous-interfaces, DHCP, NAT, ACL)',['VLAN','trunk','router-on-a-stick','DHCP','NAT','ACL'].every(k=>r.info.feats.some(f=>f.includes(k))),JSON.stringify(r.info.feats));
  {const B=S.pingAll(N);ok('documentation : tests de ping = ceux du diagnostic',r.info.pings&&r.info.pings[1]===B.R.length&&r.info.pings[0]===B.R.filter(x=>x.ok).length&&r.info.pings[0]>0,JSON.stringify([r.info.pings,B.R.filter(x=>x.ok).length]))}
  ok('documentation : fiche du dossier pro en 5 rubriques',[1,2,3,4,5].every(i=>r.fiche.includes(i+'. ')),'')}
 /* Étape 14 : EIGRP */
 if(S.EIGRP){const N=new Net();for(const[id,nm]of[['r1','R1'],['r2','R2'],['r3','R3']])N.add('router',{id,name:nm,x:0,y:0});
  N.add('pc',{id:'pa',name:'PC-A',x:0,y:0,cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'}});N.add('pc',{id:'pc',name:'PC-C',x:0,y:0,cfg:{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.1'}});
  N.link('r1','Se0/0/0','r2','Se0/0/0');N.link('r2','Gi0/1','r3','Gi0/1');N.link('pa','Fa0','r1','Gi0/0');N.link('pc','Fa0','r3','Gi0/0');
  const ios=(id,lines)=>{const d=N.devs[id],o=[];const c={net:N,d,out:x=>o.push(String(x)),ask:(p,cb)=>{o.push(p);c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);N.run(200);continue}S.IOS.exec(c,l);N.run(200)}return o.join('\n')};
  ios('r1',['en','conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','no shut','int s0/0/0','ip address 10.0.12.1 255.255.255.252','clock rate 64000','no shut','router eigrp 100','network 192.168.1.0','network 10.0.12.0 0.0.0.3','passive-interface g0/0','end']);
  ios('r2',['en','conf t','int s0/0/0','ip address 10.0.12.2 255.255.255.252','no shut','int g0/1','ip address 10.0.23.1 255.255.255.252','no shut','router eigrp 100','network 10.0.12.0 0.0.0.3','network 10.0.23.0 0.0.0.3','end']);
  const o3=ios('r3',['en','conf t','int g0/1','ip address 10.0.23.2 255.255.255.252','no shut','int g0/0','ip address 192.168.3.1 255.255.255.0','no shut','router eigrp 100','network 10.0.23.0 0.0.0.3','network 192.168.3.0 255.255.255.0','passive-interface g0/0','end']);
  ok('EIGRP : masque de sous-réseau converti en masque générique',N.devs.r3.cfg.run.eigrp.nets.some(x=>x.w===255&&ip.s(x.n)==='192.168.3.0'));
  N.run(30000);
  const nb=ios('r2',['en','show ip eigrp neighbors']);ok('EIGRP : R2 a 2 voisins',/EIGRP-IPv4 Neighbors for AS\(100\)/.test(nb)&&/10\.0\.12\.1\s+Se0\/0\/0/.test(nb)&&/10\.0\.23\.2\s+Gi0\/1/.test(nb),nb);
  const rt=ios('r1',['en','show ip route eigrp']);ok('EIGRP : R1 apprend le LAN de R3 en D [90/2170368] par la série',/D\s+192\.168\.3\.0\/24 \[90\/2170368\] via 10\.0\.12\.2, .*Serial0\/0\/0/.test(rt),rt);
  ok('EIGRP : PC-A ping PC-C (aller et retour)',S.reach(N,'pa','192.168.3.10')&&S.reach(N,'pc','192.168.1.10'));
  const tp=ios('r1',['en','show ip eigrp topology']);ok('EIGRP : table de topologie (FD, via Connected, via voisin)',/P 192\.168\.1\.0\/24, 1 successors, FD is 2816/.test(tp)&&/via Connected, GigabitEthernet0\/0/.test(tp)&&/P 192\.168\.3\.0\/24, 1 successors, FD is 2170368\n\s+via 10\.0\.12\.2 \(2170368\/3072\), Serial0\/0\/0/.test(tp),tp);
  const rc=ios('r1',['en','show running-config']);ok('EIGRP : running-config',/router eigrp 100\n passive-interface GigabitEthernet0\/0\n network 192\.168\.1\.0\n network 10\.0\.12\.0 0\.0\.0\.3/.test(rc),rc.slice(rc.indexOf('router eigrp'),rc.indexOf('router eigrp')+160));
  ok('EIGRP : show ip protocols',/Routing Protocol is "eigrp 100"/.test(ios('r1',['en','show ip protocols'])));
  ios('r3',['en','conf t','ip route 0.0.0.0 0.0.0.0 Gi0/0','router eigrp 100','redistribute static','end']);N.run(12000);
  const rd=ios('r1',['en','show ip route']);ok('EIGRP : redistribute static → D*EX 0.0.0.0/0 [170/…]',/D\*EX\s+0\.0\.0\.0\/0 \[170\/\d+\] via 10\.0\.12\.2/.test(rd)&&/Gateway of last resort is 10\.0\.12\.2/.test(rd),rd);
  const lg=[];const c0=N.con;N.con=(id,m)=>{lg.push(id+':'+m);return c0.call(N,id,m)};
  ios('r3',['en','conf t','no router eigrp 100','router eigrp 200','network 10.0.0.0','end']);N.run(20000);N.con=c0;
  ok('EIGRP : AS différent → voisin perdu (holding time expired)',lg.some(x=>/^r2:%DUAL-5-NBRCHANGE: EIGRP-IPv4 100: Neighbor 10\.0\.23\.2 \(GigabitEthernet0\/1\) is down: holding time expired/.test(x)),lg.join(' | '));
  ok('EIGRP : diagnostic « pas le même numéro d’AS »',S.diag(N).some(f=>/pas le même numéro d’AS/.test(f.t)));
 }
 /* Casse mon réseau (étape 11) */
 if(S.CASSE&&S.ECF){const seen=new Set();
  for(const[seed,size]of[[12,'complet'],[77,'complet'],[5,'court']]){const L=S.ECF.gen(seed,size);const N=Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);const j0=N.toJSON(),N0=Net.from(j0),base=S.CASSE.baseOf(j0);
   ok(`Casse (${size} ${seed}) : le réseau de départ marche`,base.length>=6,base.length);
   for(const ty in S.CASSE.K){const c=S.CASSE.K[ty].find(j0);if(!c.length)continue;seen.add(ty);const f=Object.assign({ty},c[0]),j=JSON.parse(JSON.stringify(j0));S.CASSE.K[ty].app(j,f);const B=Net.from(j);
    ok(`Casse ${ty} (${size}) : panne vue, réparée sur l'original`,!S.CASSE.fixed(B,f)&&S.CASSE.fixed(N0,f)&&S.CASSE.txt(f,'h2').length>5,ty)}
   const r=S.CASSE.make(j0,3,seed,base);ok(`Casse (${size} ${seed}) : 3 pannes cachées, chacune casse un ping`,r&&r.F.length===3,r&&r.F.map(f=>f.ty).join());
   if(r){const B=Net.from(r.j);ok(`Casse (${size} ${seed}) : aucune réparée au départ, pings cassés`,r.F.every(f=>!S.CASSE.fixed(B,f))&&S.CASSE.check(B,base).length>0);
    ok(`Casse (${size} ${seed}) : réseau d'origine = tout réparé`,r.F.every(f=>S.CASSE.fixed(N0,f))&&S.CASSE.check(N0,base).length===0)}}
  /* Pourquoi mon ping échoue (étape 12) : réseau sain = aller et retour OK ; chaque panne = bloqué, avec la bonne cause */
  if(S.WHY){const KW={gw:/Personne n’a l’adresse/,hip:/passerelle de .* n’est pas dans son réseau|Personne/,shut:/shutdown/,vlan:/VLAN|n’arrive pas/,trunk:/access|trunk|n’arrive pas/,clock:/horloge/,route:/aucune route|route précise|Personne/,rip:/aucune route|route précise/,ospf:/aucune route|route précise/,dhcp:/Personne n’a l’adresse/,dsrv:/Personne n’a l’adresse/,relay:/DHCP|aucune adresse|APIPA|169\.254/,enc:/dot1Q|sous-interface|étiquet/,natin:/aucune règle NAT|Personne|aucune route/,cable:/câble|type/};
   for(const[seed,size]of[[12,'complet'],[77,'complet'],[123,'complet']]){const L=S.ECF.gen(seed,size);const N=Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);const j0=N.toJSON(),base=S.CASSE.baseOf(j0),N0=Net.from(j0);
    const w=S.WHY(N0,'a1',L.P.web);ok(`Pourquoi (${L.P.how}) : réseau sain, PC-A1 → WEB aller et retour OK`,w.ok&&w.real===true,w.steps.filter(x=>x.lvl==='ko').map(x=>x.t).join(' | '));
    const w2=S.WHY(N0,'p2',L.P.srvA);ok(`Pourquoi (${L.P.how}) : l'ACL qui bloque PC-S2 → SRV est trouvée`,!w2.ok&&w2.steps.some(x=>x.lvl==='ko'&&/ACL 110/.test(x.t)),w2.steps.map(x=>x.t).join(' | '));
    for(const ty in S.CASSE.K){const c=S.CASSE.K[ty].find(j0);if(!c.length)continue;const f=Object.assign({ty},c[0]),j=JSON.parse(JSON.stringify(j0));S.CASSE.K[ty].app(j,f);const B=Net.from(j);
     const bad=S.CASSE.check(B,base);if(!bad.length)continue;const fd=f.dev&&B.devs[f.dev]&&B.devs[f.dev].name;bad.sort((x,y)=>(y.a===fd)-(x.a===fd));const bb=bad.find(x=>/\(([\d.]+)\)/.test(x.b)&&Object.values(B.devs).some(d=>d.name===x.a));if(!bb)continue;const id=Object.values(B.devs).find(d=>d.name===bb.a).id,dst=bb.b.match(/\(([\d.]+)\)/)[1];
     const r=S.WHY(B,id,dst);const ko=r.steps.filter(x=>x.lvl==='ko').map(x=>x.t).join(' | ');ok(`Pourquoi : panne ${ty} (${size} ${seed}) trouvée (${bb.a} → ${dst})`,!r.ok&&KW[ty].test(ko),ko||r.steps.map(x=>x.t).join(' | '))}}}
  ok('Casse : 13 types de panne essayés',seen.size>=12,[...seen].join())}

 }
 if(S.ROUTES){const io=(N,id,lines)=>{const d=N.devs[id];const c={net:N,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of ['en','conf t',...lines,'end']){S.IOS.exec(c,l);if(c.q){c.q('');c.q=null}}N.run(300)};
  for(let nv=1;nv<=5;nv++)for(const sd of [11,2026,90817]){const L=S.ROUTES.gen(sd*nv,nv),N0=Net.from(L.topo());N0.run(1000);
   ok(`routes niv ${nv}/${sd} : rien de juste au départ, interfaces up`,L.tasks.every(t=>!t.ok(N0))&&L.rs.every(r=>Object.keys(r.ifs).every(p=>S.ROUTES&&S.L3.ifs(N0,N0.devs[r.id]).some(i=>i.n===p&&i.up))),L.t);
   const N1=Net.from(L.topo());N1.run(1000);for(const r of L.rs)io(N1,r.id,r.sol);N1.run(3000);
   ok(`routes niv ${nv}/${sd} : la solution tapée dans l’IOS valide tout (pings compris) et la correction est sans erreur`,L.tasks.every(t=>t.ok(N1))&&S.ROUTES.check(L,N1).every(r=>r.ok&&r.rows.every(x=>x.lvl==='ok')),JSON.stringify(S.ROUTES.check(L,N1).map(r=>r.rows.filter(x=>x.lvl!=='ok').map(x=>x.t))))}
  const L=S.ROUTES.gen(4242,5),N=Net.from(L.topo());N.run(1000);for(const r of L.rs)io(N,r.id,r.sol);
  const r2=L.rs[1],e=r2.exp.find(x=>x.lan&&x.lan.r>1),w=r2.exp.find(x=>x.lan&&x.lan.r<1),m=s=>s.split(' ');
  io(N,'r2',['no '+r2.sol[r2.exp.indexOf(e)],`ip route ${S.ip.s(e.n)} ${S.ip.s(S.ip.pMask(e.p))} ${S.ip.s(w.nh)}`]);
  let C=S.ROUTES.check(L,N).find(r=>r.nm==='R2');ok('routes : route vers le mauvais voisin = « mauvais côté » + correction',!C.ok&&C.rows.some(x=>x.lvl==='ko'&&/mauvais côté/.test(x.t)&&/ip route/.test(x.fix)),JSON.stringify(C.rows));
  io(N,'r2',['no ip route '+S.ip.s(e.n)+' '+S.ip.s(S.ip.pMask(e.p))+' '+S.ip.s(w.nh)]);C=S.ROUTES.check(L,N).find(r=>r.nm==='R2');ok('routes : route absente = « il manque une route »',C.rows.some(x=>x.lvl==='ko'&&/Il manque une route/.test(x.t)),JSON.stringify(C.rows));
  const big=e.p<30?e.p-1:e.p;io(N,'r2',[`ip route ${S.ip.s(S.ip.net(e.n,big))} ${S.ip.s(S.ip.pMask(big))} ${S.ip.s(e.nh)}`]);C=S.ROUTES.check(L,N).find(r=>r.nm==='R2');ok('routes : mauvais masque expliqué',C.rows.some(x=>x.lvl==='ko'&&/mauvais masque/.test(x.t)),JSON.stringify(C.rows));
  const r1=L.rs[0],far=L.rs[2].ifs['Gi0/0'].ip;const e3=r1.exp.find(x=>x.lan&&x.lan.r===2);io(N,'r1',[`ip route ${S.ip.s(e3.n)} ${S.ip.s(S.ip.pMask(e3.p))} ${far}`]);C=S.ROUTES.check(L,N).find(r=>r.nm==='R1');ok('routes : prochain saut pas voisin = expliqué',C.rows.some(x=>x.lvl==='ko'&&/aucun réseau branché/.test(x.t)),JSON.stringify(C.rows));
  const L4=S.ROUTES.gen(55,4),N4=Net.from(L4.topo());N4.run(1000);for(const r of L4.rs)io(N4,r.id,r.sol);N4.run(2000);ok('routes niv 4 : la solution contient des routes par défaut aux bouts',L4.rs[0].sol[0].startsWith('ip route 0.0.0.0 0.0.0.0')&&L4.rs[2].sol[0].startsWith('ip route 0.0.0.0 0.0.0.0')&&L4.tasks.every(t=>t.ok(N4)));
  const allOk=(L,N)=>L.tasks.every(t=>t.ok(N))&&S.ROUTES.check(L,N).every(r=>r.ok&&r.rows.every(x=>x.lvl==='ok'));
  for(let nv=1;nv<=5;nv++){const L=S.ROUTES.gen(777*nv,nv);
   const Na=Net.from(L.topo());Na.run(1000);for(const r of L.rs)io(Na,r.id,r.solSpec);Na.run(3000);ok(`routes niv ${nv} : une route par réseau partout = juste`,allOk(L,Na),JSON.stringify(S.ROUTES.check(L,Na).map(r=>r.rows.filter(x=>x.lvl!=='ok').map(x=>x.t))));
   const Nb=Net.from(L.topo());Nb.run(1000);for(const r of L.rs)io(Nb,r.id,r.solDef||r.solSpec);Nb.run(3000);ok(`routes niv ${nv} : routes par défaut aux bouts = juste`,allOk(L,Nb),JSON.stringify(S.ROUTES.check(L,Nb).map(r=>r.rows.filter(x=>x.lvl!=='ok').map(x=>x.t))));
   const C=S.ROUTES.check(L,Nb);ok(`routes niv ${nv} : la route par défaut juste propose l’autre solution`,C.filter((r,i)=>L.rs[i].solDef).every(r=>r.rows.some(x=>x.alt&&/route par réseau/.test(x.alt))))}
  {const L=S.ROUTES.gen(31,5),N=Net.from(L.topo());N.run(1000);const m=L.rs[1];const right=L.links[1];
   for(const r of L.rs)if(r!==m)io(N,r.id,r.solSpec);io(N,m.id,['ip route 0.0.0.0 0.0.0.0 '+S.ip.s(right.b),...m.solSpec.filter(c=>!c.endsWith(' '+S.ip.s(right.b)))]);N.run(3000);
   ok('routes : routeur du milieu = défaut d’un côté + routes précises de l’autre = juste',allOk(L,N),JSON.stringify(S.ROUTES.check(L,N).map(r=>r.rows.filter(x=>x.lvl!=='ok').map(x=>x.t))));
   const N2=Net.from(L.topo());N2.run(1000);for(const r of L.rs)if(r!==m)io(N2,r.id,r.solSpec);io(N2,m.id,['ip route 0.0.0.0 0.0.0.0 '+S.ip.s(right.b)]);N2.run(3000);
   ok('routes : routeur du milieu avec seulement une route par défaut = faux (réseaux de l’autre côté)',!S.ROUTES.check(L,N2)[1].ok)}}
 return R}
G.SIMU_TESTS=()=>{const R=run(G.SIMU);return{pass:R.filter(x=>x.ok).length,fail:R.filter(x=>!x.ok)}};
if(typeof module!=='undefined'&&require.main===module){const p=require('path');require(p.join(__dirname,'..','simu','engine.js'));require(p.join(__dirname,'..','simu','natacl.js'));require(p.join(__dirname,'..','simu','ios.js'));require(p.join(__dirname,'..','simu','acces.js'));require(p.join(__dirname,'..','simu','aide.js'));require(p.join(__dirname,'..','simu','labs.js'));require(p.join(__dirname,'..','simu','pt.js'));require(p.join(__dirname,'..','simu','missions.js'));require(p.join(__dirname,'..','simu','ecf.js'));require(p.join(__dirname,'..','simu','casse.js'));require(p.join(__dirname,'..','simu','why.js'));require(p.join(__dirname,'..','simu','eigrp.js'));require(p.join(__dirname,'..','simu','compare.js'));require(p.join(__dirname,'..','simu','doc.js'));require(p.join(__dirname,'..','simu','routes.js'));
 const R=run(G.SIMU);R.forEach(x=>console.log((x.ok?'✓ ':'✗ ')+x.n+(x.ok?'':' → '+x.info)));const f=R.filter(x=>!x.ok).length;console.log(`${R.length-f}/${R.length} OK`);process.exit(f?1:0)}
})(typeof window!=='undefined'?window:globalThis);

/*SIMU_FIN*/
