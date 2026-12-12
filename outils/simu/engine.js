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
 run(ms,cap=200000){const end=ms==null?Infinity:this.t+ms;let n=0;while(this.q.length&&this.q[0].t<=end){const e=this.q.shift();this.t=e.t;e.fn();if(++n>cap){this.q.length=0;return false}}if(end!==Infinity)this.t=end;this.count+=n;return true}
}

/* ---------- appareils : types et ports ---------- */
const range=(pre,a,b)=>{const r=[];for(let i=a;i<=b;i++)r.push(pre+i);return r};
const TYPES={
 pc:{nom:'PC',ports:['Fa0'],role:'host',pre:'PC'},
 laptop:{nom:'Portable',ports:['Fa0'],role:'host',pre:'Portable'},
 server:{nom:'Serveur',ports:['Fa0'],role:'host',pre:'Serveur'},
 switch:{nom:'Switch',ports:[...range('Fa0/',1,24),'Gi0/1','Gi0/2'],role:'switch',pre:'Switch',ios:1},
 mls:{nom:'Switch N3',ports:[...range('Fa0/',1,24),'Gi0/1','Gi0/2'],role:'switch',pre:'MLS',ios:1},
 router:{nom:'Routeur',ports:['Gi0/0','Gi0/1','Gi0/2','Se0/0/0','Se0/0/1'],role:'router',pre:'Router',ios:1}
};
S.TYPES=TYPES;
const LONG={Fa:'FastEthernet',Gi:'GigabitEthernet',Se:'Serial'};
S.portLong=p=>p.replace(/^(Fa|Gi|Se)/,m=>LONG[m]);

function macOf(id,i){let h=2166136261;const s=id+':'+i;for(let k=0;k<s.length;k++){h^=s.charCodeAt(k);h=Math.imul(h,16777619)>>>0}
 const hex=('00e0'+h.toString(16).padStart(8,'0')).slice(0,12);return hex.slice(0,4)+'.'+hex.slice(4,8)+'.'+hex.slice(8,12)}
S.macOf=macOf;
S.macWin=m=>m.replace(/\./g,'').toUpperCase().match(/../g).join('-');
const BC='ffff.ffff.ffff';
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- le réseau ---------- */
class Net{
 constructor(){this.sch=new Sched();this.devs={};this.links=[];this.trace=[];this.ev=[];this.lid=0;this.tn=0}
 get t(){return this.sch.t}
 log(proto,dev,msg){this.ev.push({t:this.t,proto,dev,msg});if(this.ev.length>3000)this.ev.splice(0,1000)}
 /* message affiché sur la console d'un équipement (comme les %LINK-5-CHANGED d'IOS) */
 con(id,msg){const d=this.devs[id];if(d&&d.con){d.con.push(msg);if(d.con.length>200)d.con.splice(0,100)}}
 add(type,o={}){const T=TYPES[type];if(!T)throw new Error('type inconnu '+type);const id=o.id||(type+'-'+Math.random().toString(36).slice(2,8));
  const d={id,type,name:o.name||id,x:o.x||0,y:o.y||0,cfg:o.cfg?clone(o.cfg):{},ports:{},con:[]};
  T.ports.forEach((p,i)=>{d.ports[p]={name:p,mac:macOf(id,i),link:null,st:false,rx:0,tx:0}});
  this.devs[id]=d;d.role=ROLES[T.role];d.role.init(this,d);return d}
 remove(id){this.links.filter(l=>l.a.d===id||l.b.d===id).forEach(l=>this.unlink(l.id,true));delete this.devs[id];this.refresh()}
 link(a,pa,b,pb,o={}){const A=this.devs[a],B=this.devs[b];if(!A||!B||a===b)return null;if(!A.ports[pa]||!B.ports[pb])return null;if(A.ports[pa].link||B.ports[pb].link)return null;
  if(pa.startsWith('Se')!==pb.startsWith('Se'))return null;
  const l={id:o.id||'L'+(++this.lid),a:{d:a,p:pa},b:{d:b,p:pb}};this.links.push(l);A.ports[pa].link=l.id;B.ports[pb].link=l.id;
  this.log('lien',a,`Câble ${A.name} ${pa} ↔ ${B.name} ${pb}`);if(!o.quiet)this.refresh();return l}
 unlink(lid,quiet){const i=this.links.findIndex(l=>l.id===lid);if(i<0)return;const l=this.links[i];this.links.splice(i,1);
  const A=this.devs[l.a.d],B=this.devs[l.b.d];if(A)A.ports[l.a.p].link=null;if(B)B.ports[l.b.p].link=null;
  [A,B].forEach(d=>d&&d.role.down&&d.role.down(this,d));if(!quiet)this.refresh()}
 linkOf(d,p){const id=this.devs[d]&&this.devs[d].ports[p]&&this.devs[d].ports[p].link;return id?this.links.find(l=>l.id===id):null}
 peer(d,p){const l=this.linkOf(d,p);if(!l)return null;return l.a.d===d&&l.a.p===p?l.b:l.a}
 /* port allumé côté administration (shutdown / no shutdown) */
 adminUp(d,p){const D=this.devs[d];return!!D&&(!D.role.adminUp||D.role.adminUp(D,p))}
 linkUp(l){return this.adminUp(l.a.d,l.a.p)&&this.adminUp(l.b.d,l.b.p)}
 portUp(d,p){const l=this.linkOf(d,p);return!!l&&this.linkUp(l)}
 /* protocole de ligne : en plus du câble, une liaison série a besoin de l'horloge (clock rate) côté DCE */
 lineUp(d,p){if(!this.portUp(d,p))return false;const l=this.linkOf(d,p);return[l.a,l.b].every(e=>{const D=this.devs[e.d];return!D.role.proto||D.role.proto(this,D,e.p)})}
 cableUp(l){return this.linkUp(l)&&this.lineUp(l.a.d,l.a.p)}
 /* recalcule l'état de chaque port et prévient les équipements des changements (messages console) */
 refresh(){for(const id in this.devs){const d=this.devs[id];for(const p in d.ports){const P=d.ports[p],up=this.portUp(id,p);if(up!==P.st){P.st=up;d.role.linkChange&&d.role.linkChange(this,d,p,up)}}}
  for(const id in this.devs){const d=this.devs[id];d.role.after&&d.role.after(this,d)}}
 send(d,p,f){const l=this.linkOf(d,p);if(!l||!this.linkUp(l))return false;const o=l.a.d===d&&l.a.p===p?l.b:l.a;
  f=Object.assign({},f,{hops:(f.hops||0)+1});if(f.hops>64){this.log('boucle',d,'Trame abandonnée : elle a traversé plus de 64 équipements (boucle entre switchs ?)');this.loop=true;return false}
  this.devs[d].ports[p].tx++;
  this.trace.push({n:++this.tn,t:this.t,from:{d,p},to:o,f});if(this.trace.length>4000)this.trace.splice(0,2000);
  this.sch.at(0.05,()=>{const D=this.devs[o.d];if(D&&this.adminUp(o.d,o.p)&&D.ports[o.p].link===l.id){D.ports[o.p].rx++;D.role.rx(this,D,o.p,f)}});return true}
 run(ms){return this.sch.run(ms)}
 toJSON(){return{v:1,devs:Object.values(this.devs).map(d=>({id:d.id,type:d.type,name:d.name,x:Math.round(d.x),y:Math.round(d.y),cfg:d.cfg})),links:this.links.map(l=>({id:l.id,a:[l.a.d,l.a.p],b:[l.b.d,l.b.p]}))}}
 static from(j){const n=new Net();(j&&j.devs||[]).forEach(d=>{if(TYPES[d.type])n.add(d.type,d)});(j&&j.links||[]).forEach(l=>{const r=n.link(l.a[0],l.a[1],l.b[0],l.b[1],{id:l.id,quiet:1});if(r){const k=+String(l.id).replace(/\D/g,'');if(k>n.lid)n.lid=k}});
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
 mine(net,d,a){return this.ifs(net,d).find(x=>x.a===a)},
 rx(net,d,i,f){const rt=d.role.routing&&d.role.routing(d);
  if(f.type==='rip'){if(rt)RIP.rx(net,d,i,f);return}
  if(f.dst!==i.mac&&f.dst!==BC&&!i.p2p)return;
  if(f.type==='arp'){const a=f.arp;
   if(a.tip===i.a||(a.op===2&&a.tmac===i.mac))this.learn(net,d,a.sip,a.smac,i);
   if(a.op===1&&a.tip===i.a){net.log('arp',d.id,`${d.name} répond : ${ip.s(i.a)} est à ${i.mac}`);i.send({src:i.mac,dst:a.smac,type:'arp',arp:{op:2,sip:i.a,smac:i.mac,tip:a.sip,tmac:a.smac}})}
   /* proxy ARP (actif par défaut sur un routeur Cisco) : il répond pour une adresse qu'il sait joindre par une AUTRE interface */
   else if(a.op===1&&rt&&!ip.same(a.tip,i.a,i.p)){const r=RT.lookup(net,d,a.tip);if(!r.err&&r.i.n!==i.n){this.learn(net,d,a.sip,a.smac,i);net.log('arp',d.id,`${d.name} répond à la place de ${ip.s(a.tip)} (proxy ARP)`);i.send({src:i.mac,dst:a.smac,type:'arp',arp:{op:2,sip:a.tip,smac:i.mac,tip:a.sip,tmac:a.smac}})}}
   return}
  if(f.type==='ip'){const P=f.ip;if(P.dst!==i.a&&P.dst!==ip.bcast(i.a,i.p)&&P.dst!==0xFFFFFFFF&&!this.mine(net,d,P.dst)){if(rt)RT.forward(net,d,i,P);return}
   if(P.proto==='icmp'){const c=P.icmp;
    if(c.type===8){net.log('icmp',d.id,`${d.name} répond au ping de ${ip.s(P.src)}`);this.sendIp(net,d,{dst:P.src,proto:'icmp',ttl:d.ios?255:128,icmp:{type:0,id:c.id,seq:c.seq}})}
    else{const o=c.orig||c,k=o.id+':'+o.seq,w=d.icmpWait[k];if(w){delete d.icmpWait[k];net.sch.cancel(w.to);w.cb({type:c.type,code:c.code,from:P.src,ttl:P.ttl,rtt:net.t-w.t0})}}}}},
 learn(net,d,ipn,mac,i){const known=d.arp[ipn];if(!known||known.mac!==mac)net.log('arp',d.id,`${d.name} note dans sa table ARP : ${ip.s(ipn)} → ${mac}`);d.arp[ipn]={mac,t:net.t,i:i.n};
  const go=d.wait.filter(w=>w.nh===ipn);d.wait=d.wait.filter(w=>w.nh!==ipn);go.forEach(w=>{net.sch.cancel(w.to);this.emit(i,mac,w.pkt)})},
 emit(i,mac,pkt){i.send({src:i.mac,dst:mac,type:'ip',ip:pkt})},
 arpAge(d){return d.ios?14400000:120000},
 /* envoi d'un paquet IP. Retourne null, ou un motif d'échec : noip, nogw, gwfar, nolink */
 sendIp(net,d,o){const r=this.route(net,d,o.dst);if(r.err)return r.err;const i=r.i;if(!i.up)return'nolink';
  const pkt={src:i.a,dst:o.dst,ttl:o.ttl||(d.ios?255:128),proto:o.proto,icmp:o.icmp};
  return this.xmit(net,d,i,r.nh,pkt)},
 /* remet un paquet sur l'interface i vers le prochain saut nh (ARP si besoin ; une liaison série n'a pas d'ARP) */
 xmit(net,d,i,nh,pkt){const o={dst:pkt.dst},r={nh};
  if(i.p2p){this.emit(i,'p2p',pkt);return null}
  if(o.dst===ip.bcast(i.a,i.p)){this.emit(i,BC,pkt);return null}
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

/* poste (PC, portable, serveur) */
ROLES.host={
 init(net,d){l3init(d);const c=d.cfg;c.ip=c.ip||'';c.mask=c.mask||'';c.gw=c.gw||'';c.dns=c.dns||''},
 addr(d){const a=ip.n(d.cfg.ip),p=ip.maskP(d.cfg.mask);return a!=null&&p!=null?{a,p,gw:ip.n(d.cfg.gw)}:null},
 port(d){return'Fa0'},
 l3(net,d){const A=this.addr(d);if(!A)return[];return[{n:'Fa0',a:A.a,p:A.p,mac:d.ports.Fa0.mac,up:net.portUp(d.id,'Fa0'),send:f=>net.send(d.id,'Fa0',f)}]},
 gw(d){const A=this.addr(d);return A?A.gw:null},
 rx(net,d,inp,f){if(f.tag!=null)return;/* une carte réseau de PC ignore les trames étiquetées 802.1Q */const I=this.l3(net,d);if(I[0])L3.rx(net,d,I[0],f)}
};

/* switch de niveau 2 (Catalyst 2960) : VLAN, ports access / trunk 802.1Q, DTP simplifié, table MAC par VLAN, interfaces VLAN (SVI) de gestion */
const IFDEF={shut:false,desc:'',mode:'auto',av:1,nv:1,al:'all',pf:false,nonego:false};
const SW={
 AGE:300000,
 defRun(name){return{host:name,secret:'',enpw:'',spe:false,dl:true,motd:'',dgw:'',iprt:false,routes:[],rip:null,ifs:{},svi:{'1':{ip:'',mask:'',shut:true,desc:''}},con:{pw:'',login:false,ls:false},vty:{pw:'',login:true,ls:false}}},
 init(net,d){l3init(d);d.ios=1;d.mac={};const c=d.cfg;c.run=Object.assign(this.defRun(d.name),c.run||{});if(!c.vlans)c.vlans={'1':{n:'default'}};if(c.start===undefined)c.start=null;
  c.run.host=d.name;d.cpu=macOf(d.id,99);d.cli=null;d.sviSt={}},
 ifc(d,p){return Object.assign({},IFDEF,d.cfg.run.ifs[p]||{})},
 setIf(d,p,k,v){const r=d.cfg.run.ifs,o=r[p]||(r[p]={});if(v===IFDEF[k])delete o[k];else o[k]=v;if(!Object.keys(o).length)delete r[p]},
 adminUp(d,p){return!this.ifc(d,p).shut},
 vlanOk(d,v){return!!d.cfg.vlans[String(v)]},
 /* mode effectif d'un port : trunk ou access (DTP : auto + auto = access ; auto + trunk/desirable = trunk) */
 eff(net,d,p){const c=this.ifc(d,p);if(c.mode==='trunk')return'trunk';if(c.mode==='access')return'access';
  const o=net.peer(d.id,p),D=o&&net.devs[o.d];if(!D||D.role!==SW||!net.portUp(d.id,p))return'access';const pc=SW.ifc(D,o.p);if(pc.nonego)return'access';
  if(c.mode==='desirable')return['trunk','auto','desirable'].includes(pc.mode)?'trunk':'access';return['trunk','desirable'].includes(pc.mode)?'trunk':'access'},
 inVlan(net,d,p,v){if(!this.vlanOk(d,v))return false;const c=this.ifc(d,p);return this.eff(net,d,p)==='trunk'?VL.has(c.al,v):c.av===v},
 rx(net,d,inp,f){const c=this.ifc(d,inp),tr=this.eff(net,d,inp)==='trunk';let v;
  if(tr){v=f.tag!=null?f.tag:c.nv;if(!VL.has(c.al,v)||!this.vlanOk(d,v))return}
  else{if(f.tag!=null&&f.tag!==c.av)return;v=c.av;if(!this.vlanOk(d,v))return}
  this.fwd(net,d,inp,f,v)},
 fwd(net,d,inp,f,v){const now=net.t;
  if(inp!=='CPU'&&f.src!==BC){const k=v+'|'+f.src,old=d.mac[k];if(!old||old.port!==inp)net.log('mac',d.id,`${d.name} apprend ${f.src} sur ${inp} (VLAN ${v})`);d.mac[k]={port:inp,t:now,v,m:f.src}}
  for(const k in d.mac)if(now-d.mac[k].t>this.AGE)delete d.mac[k];
  /* trame pour le switch lui-même (son interface VLAN) */
  const svi=inp!=='CPU'&&this.sviIf(net,d,v);if(svi&&svi.up&&(f.dst===d.cpu||f.dst===BC||f.dst===RIP_MC)){const g=Object.assign({},f);delete g.tag;L3.rx(net,d,svi,g);if(f.dst===d.cpu)return}
  const e=f.dst!==BC&&d.mac[v+'|'+f.dst];
  if(e){if(e.port!==inp&&this.inVlan(net,d,e.port,v))this.out(net,d,e.port,f,v);return}
  if(f.dst!==BC)net.log('flood',d.id,`${d.name} ne connaît pas ${f.dst} dans le VLAN ${v} : il inonde la trame sur les ports de ce VLAN`);
  for(const p in d.ports)if(p!==inp&&d.ports[p].link&&this.inVlan(net,d,p,v))this.out(net,d,p,f,v)},
 out(net,d,p,f,v){const g=Object.assign({},f);delete g.tag;if(this.eff(net,d,p)==='trunk'&&v!==this.ifc(d,p).nv)g.tag=v;net.send(d.id,p,g)},
 down(net,d){for(const k in d.mac){const p=d.mac[k].port;if(!d.ports[p]||!d.ports[p].link||!net.portUp(d.id,p))delete d.mac[k]}},
 sviUp(net,d,v){const s=d.cfg.run.svi[String(v)];if(!s||s.shut||!this.vlanOk(d,v))return false;for(const p in d.ports)if(net.portUp(d.id,p)&&this.inVlan(net,d,p,+v))return true;return false},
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
 after(net,d){for(const v in d.cfg.run.svi){const u=this.sviUp(net,d,v);if(d.sviSt[v]===undefined){d.sviSt[v]=u;continue}if(u!==d.sviSt[v]){d.sviSt[v]=u;net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface Vlan${v}, changed state to ${u?'up':'down'}`)}}RIP.after(net,d)},
 table(d,now){return Object.values(d.mac).filter(e=>now-e.t<=this.AGE).map(e=>({mac:e.m,port:e.port,vlan:e.v})).sort((a,b)=>a.vlan-b.vlan||a.port.localeCompare(b.port,undefined,{numeric:true}))},
 /* redémarrage : la configuration de démarrage remplace celle en cours ; les VLAN (fichier vlan.dat) restent */
 reload(net,d){const c=d.cfg;c.run=Object.assign(this.defRun('Switch'),c.start?clone(c.start):{});d.name=c.run.host;d.mac={};l3init(d);d.sviSt={};d.cli=null;RIP.reset(net,d);for(const p in d.ports)d.ports[p].st=false;net.refresh()}
};
ROLES.switch=SW;

/* ---------- routage IP (routeurs, switchs multicouches) ----------
   table = routes connectées (C) et locales (L) des interfaces actives, statiques (S, distance 1 par défaut), RIP (R, 120).
   La meilleure route = le plus long préfixe ; à préfixe égal, la plus petite distance administrative. */
const RIP_MC='0100.5e00.0009';
const RT={
 major(a){const f=a>>>24,p=f<128?8:f<192?16:24;return{n:ip.net(a,p),p}},
 table(net,d){const I=L3.ifs(net,d).filter(i=>i.up&&i.a!=null),R=[];
  for(const i of I){R.push({c:'C',n:ip.net(i.a,i.p),p:i.p,ad:0,m:0,i});R.push({c:'L',n:i.a,p:32,ad:0,m:0,i})}
  if(d.rip)for(const k in d.rip.db){const e=d.rip.db[k];if(e.m>=16)continue;const i=I.find(x=>x.n===e.i);if(i)R.push({c:'R',n:e.n,p:e.p,ad:120,m:e.m,nh:e.nh,i,t:e.t})}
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
  net.log('route',d.id,`${d.name} route le paquet vers ${ip.s(P.dst)} par ${r.i.n}${r.nh!==P.dst?' (prochain saut '+ip.s(r.nh)+')':''}`);
  L3.xmit(net,d,r.i,r.nh,Object.assign({},P,{ttl:P.ttl-1}))},
 err(net,d,P,type,code){if(P.proto==='icmp'&&P.icmp.type!==8)return;L3.sendIp(net,d,{dst:P.src,proto:'icmp',icmp:{type,code,orig:{id:P.icmp&&P.icmp.id,seq:P.icmp&&P.icmp.seq}}})}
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

/* routeur (style Cisco 2911) : interfaces éteintes au départ, sous-interfaces 802.1Q, liaisons série (DCE = 1er appareil du câble) */
const RIFDEF={shut:true,ip:'',mask:'',desc:'',clock:0,enc:null,bw:0};
const CLOCKS=[1200,2400,4800,9600,14400,19200,28800,32000,38400,48000,56000,57600,64000,72000,115200,125000,128000,148000,250000,500000,800000,1000000,1300000,2000000,4000000,8000000];
const RTR={
 CLOCKS,
 defRun(name){return{host:name,secret:'',enpw:'',spe:false,dl:true,motd:'',noRt:false,ifs:{},routes:[],rip:null,con:{pw:'',login:false,ls:false},vty:{pw:'',login:true,ls:false}}},
 init(net,d){l3init(d);d.ios=1;const c=d.cfg;c.run=Object.assign(this.defRun(d.name),c.run||{});if(c.start===undefined)c.start=null;c.run.host=d.name;d.cli=null;d.ifSt={}},
 base(p){return p.includes('.')?Object.assign({},RIFDEF,{shut:false}):RIFDEF},
 ifc(d,p){return Object.assign({},this.base(p),d.cfg.run.ifs[p]||{})},
 setIf(d,p,k,v){const r=d.cfg.run.ifs,o=r[p]||(r[p]={});const b=this.base(p);if(v===b[k]||v==null)delete o[k];else o[k]=v;if(!Object.keys(o).length&&!p.includes('.'))delete r[p]},
 adminUp(d,p){return!this.ifc(d,p).shut},
 proto(net,d,p){if(!p.startsWith('Se'))return true;const l=net.linkOf(d.id,p);if(!l)return false;const D=net.devs[l.a.d];return!!(D&&D.role.ifc&&D.role.ifc(D,l.a.p).clock)},
 isDCE(net,d,p){const l=net.linkOf(d.id,p);return!l||(l.a.d===d.id&&l.a.p===p)},
 subs(d,p){return Object.keys(d.cfg.run.ifs).filter(k=>k.startsWith(p+'.')).sort((a,b)=>+a.split('.')[1]-+b.split('.')[1])},
 names(d){const L=[];for(const p in d.ports){L.push(p);L.push(...this.subs(d,p))}return L},
 up(net,d,n){return net.lineUp(d.id,n.split('.')[0])&&!this.ifc(d,n).shut},
 l3(net,d){const L=[];for(const n of this.names(d)){const c=this.ifc(d,n),a=ip.n(c.ip),p=ip.maskP(c.mask);if(a==null||p==null)continue;const ph=n.split('.')[0],sub=n.includes('.');
   if(sub&&!c.enc)continue;
   L.push({n,a,p,mac:d.ports[ph].mac,up:this.up(net,d,n),p2p:ph.startsWith('Se'),vlan:sub?c.enc.v:null,nat:sub&&!!c.enc.nat,
    send:f=>{const g=Object.assign({},f);delete g.tag;if(sub&&!c.enc.nat)g.tag=c.enc.v;net.send(d.id,ph,g)}})}return L},
 routing(d){return!d.cfg.run.noRt},
 gw(){return null},
 rx(net,d,port,f){const I=this.l3(net,d).filter(i=>i.n.split('.')[0]===port);
  const i=f.tag!=null?I.find(x=>x.vlan===f.tag&&!x.nat):(I.find(x=>!x.n.includes('.'))||I.find(x=>x.nat));
  if(i&&i.up)L3.rx(net,d,i,f)},
 linkChange(net,d,p,up){const L=S.portLong(p);net.con(d.id,`%LINK-5-CHANGED: Interface ${L}, changed state to ${up?'up':this.ifc(d,p).shut?'administratively down':'down'}`);
  if(!up)for(const k in d.arp)if(d.arp[k].i.split('.')[0]===p)delete d.arp[k]},
 after(net,d){for(const n of this.names(d)){const u=this.up(net,d,n);if(d.ifSt[n]===undefined){d.ifSt[n]=u;continue}
   if(u!==d.ifSt[n]){d.ifSt[n]=u;const L=S.portLong(n);if(n.includes('.'))net.con(d.id,`%LINK-5-CHANGED: Interface ${L}, changed state to ${u?'up':this.ifc(d,n).shut?'administratively down':'down'}`);
    net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${L}, changed state to ${u?'up':'down'}`)}}
  for(const n in d.ifSt)if(!this.names(d).includes(n))delete d.ifSt[n];RIP.after(net,d)},
 reload(net,d){const c=d.cfg;c.run=Object.assign(this.defRun('Router'),c.start?clone(c.start):{});d.name=c.run.host;l3init(d);d.ifSt={};d.cli=null;RIP.reset(net,d);for(const p in d.ports)d.ports[p].st=false;net.refresh()}
};
ROLES.router=RTR;

/* ---------- invite de commandes des PC (sorties en anglais, comme sous Windows) ---------- */
const FAILMSG='PING: transmit failed. General failure.';
const Cmd={
 run(net,d,line,out,end){const t=line.trim().split(/\s+/),c=(t[0]||'').toLowerCase(),H=ROLES.host;const fin=()=>end&&end();
  if(!c){fin();return}
  if(c==='ipconfig'){out(this.ipconfig(net,d,(t[1]||'').toLowerCase()));fin();return}
  if(c==='arp'){const o=(t[1]||'').toLowerCase();
   if(o==='-a'||o==='/a'){const A=H.addr(d);const L=Object.entries(d.arp).filter(([,e])=>net.t-e.t<=L3.arpAge(d));
    out(!A||!L.length?'No ARP Entries Found.':`\nInterface: ${ip.s(A.a)} --- 0x2\n  Internet Address      Physical Address      Type\n`+L.map(([k,e])=>`  ${ip.s(+k).padEnd(22)}${S.macWin(e.mac).toLowerCase().padEnd(22)}dynamic`).join('\n'));fin();return}
   if(o==='-d'||o==='/d'){d.arp={};out('');fin();return}
   out('Usage: arp -a  (display the ARP table)  |  arp -d  (delete the ARP table)');fin();return}
  if(c==='ping'){const dst=ip.n(t[t.length-1]);if(t.length<2||dst==null){out(t.length<2?'Usage: ping <IP address>':`Ping request could not find host ${t[t.length-1]}. Please check the name and try again.`);fin();return}
   out(`\nPinging ${ip.s(dst)} with 32 bytes of data:\n`);let i=0,ok=0,rt=[];
   const one=()=>{L3.echo(net,d,dst,128,r=>{
     if(r&&r.fail)out(FAILMSG);
     else if(r&&r.type===0){ok++;rt.push(Math.round(r.rtt));out(`Reply from ${ip.s(r.from)}: bytes=32 time${r.rtt<1?'<1':'='+Math.round(r.rtt)}ms TTL=${r.ttl}`)}
     else if(r&&r.type===3){ok++;out(`Reply from ${ip.s(r.from)}: Destination ${r.code===1?'host':'net'} unreachable.`)}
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
  if(c==='help'||c==='?'){out('Commands: ipconfig, ipconfig /all, ping <IP>, tracert <IP>, arp -a, arp -d, cls');fin();return}
  if(c==='cls'){out('\f');fin();return}
  out(`'${t[0]}' is not recognized as an internal or external command,\noperable program or batch file.`);fin()},
 ipconfig(net,d,opt){const c=d.cfg,A=ROLES.host.addr(d),linked=!!d.ports.Fa0.link;
  if(opt&&opt!=='/all')return opt==='/release'||opt==='/renew'?'The operation failed as no adapter is in the state permissible for this operation.\n(DHCP arrive à l’étape 4 du simulateur.)':`Error: unrecognized or incomplete command line.\n\nUSAGE:\n    ipconfig [/all | /release | /renew]`;
  const L=['','Windows IP Configuration',''];
  if(opt==='/all')L.push(`   Host Name . . . . . . . . . . . . : ${d.name}`,'');
  L.push('','Ethernet adapter Ethernet:','');
  if(!linked){L.push('   Media State . . . . . . . . . . . : Media disconnected','   Connection-specific DNS Suffix  . :');if(opt==='/all')L.push(`   Physical Address. . . . . . . . . : ${S.macWin(d.ports.Fa0.mac)}`);return L.join('\n')}
  L.push('   Connection-specific DNS Suffix  . :');
  if(opt==='/all')L.push(`   Description . . . . . . . . . . . : Ethernet adapter`,`   Physical Address. . . . . . . . . : ${S.macWin(d.ports.Fa0.mac)}`,'   DHCP Enabled. . . . . . . . . . . : No');
  L.push(`   IPv4 Address. . . . . . . . . . . : ${A?ip.s(A.a):'0.0.0.0'}`,`   Subnet Mask . . . . . . . . . . . : ${A?ip.s(ip.pMask(A.p)):'0.0.0.0'}`,`   Default Gateway . . . . . . . . . : ${c.gw&&ip.n(c.gw)!=null?c.gw:''}`);
  if(opt==='/all')L.push(`   DNS Servers . . . . . . . . . . . : ${c.dns||''}`);
  return L.join('\n')}
};
S.Cmd=Cmd;S.ROLES=ROLES;S.RIFDEF=RIFDEF;S.BC=BC;S.clone=clone;S.IFDEF=IFDEF;
if(typeof module!=='undefined')module.exports=S;
})(typeof window!=='undefined'?window:globalThis);
