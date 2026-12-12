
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
 run(ms,cap=200000){const end=ms==null?Infinity:this.t+ms;let n=0;while(this.q.length&&this.q[0].t<=end){const e=this.q.shift();this.t=e.t;e.fn();if(++n>cap){this.q.length=0;return false}}if(end!==Infinity)this.t=end;this.count+=n;return true}
}

/* ---------- appareils : types et ports ---------- */
const range=(pre,a,b)=>{const r=[];for(let i=a;i<=b;i++)r.push(pre+i);return r};
const TYPES={
 pc:{nom:'PC',ports:['Fa0'],role:'host',pre:'PC'},
 laptop:{nom:'Portable',ports:['Fa0'],role:'host',pre:'Portable'},
 server:{nom:'Serveur',ports:['Fa0'],role:'host',pre:'Serveur'},
 switch:{nom:'Switch',ports:[...range('Fa0/',1,24),'Gi0/1','Gi0/2'],role:'switch',pre:'Switch',ios:1}
};
S.TYPES=TYPES;
const LONG={Fa:'FastEthernet',Gi:'GigabitEthernet'};
S.portLong=p=>p.replace(/^(Fa|Gi)/,m=>LONG[m]);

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
 route(net,d,dst){const I=this.ifs(net,d);let i=I.find(x=>x.a!=null&&ip.same(dst,x.a,x.p));if(i)return{i,nh:dst};
  const gw=d.role.gw&&d.role.gw(d);if(gw==null)return{err:I.length?'nogw':'noip'};i=I.find(x=>ip.same(gw,x.a,x.p));if(!i)return{err:'gwfar'};return{i,nh:gw}},
 mine(net,d,a){return this.ifs(net,d).find(x=>x.a===a)},
 rx(net,d,i,f){if(f.dst!==i.mac&&f.dst!==BC)return;
  if(f.type==='arp'){const a=f.arp;
   if(a.tip===i.a||(a.op===2&&a.tmac===i.mac))this.learn(net,d,a.sip,a.smac,i);
   if(a.op===1&&a.tip===i.a){net.log('arp',d.id,`${d.name} répond : ${ip.s(i.a)} est à ${i.mac}`);i.send({src:i.mac,dst:a.smac,type:'arp',arp:{op:2,sip:i.a,smac:i.mac,tip:a.sip,tmac:a.smac}})}
   return}
  if(f.type==='ip'){const P=f.ip;if(P.dst!==i.a&&P.dst!==ip.bcast(i.a,i.p)&&P.dst!==0xFFFFFFFF&&!this.mine(net,d,P.dst))return;
   if(P.proto==='icmp'){const c=P.icmp;
    if(c.type===8){net.log('icmp',d.id,`${d.name} répond au ping de ${ip.s(P.src)}`);this.sendIp(net,d,{dst:P.src,proto:'icmp',ttl:d.ios?255:128,icmp:{type:0,id:c.id,seq:c.seq}})}
    else{const k=c.id+':'+c.seq,w=d.icmpWait[k];if(w){delete d.icmpWait[k];net.sch.cancel(w.to);w.cb({type:c.type,from:P.src,ttl:P.ttl,rtt:net.t-w.t0})}}}}},
 learn(net,d,ipn,mac,i){const known=d.arp[ipn];if(!known||known.mac!==mac)net.log('arp',d.id,`${d.name} note dans sa table ARP : ${ip.s(ipn)} → ${mac}`);d.arp[ipn]={mac,t:net.t,i:i.n};
  const go=d.wait.filter(w=>w.nh===ipn);d.wait=d.wait.filter(w=>w.nh!==ipn);go.forEach(w=>{net.sch.cancel(w.to);this.emit(i,mac,w.pkt)})},
 emit(i,mac,pkt){i.send({src:i.mac,dst:mac,type:'ip',ip:pkt})},
 arpAge(d){return d.ios?14400000:120000},
 /* envoi d'un paquet IP. Retourne null, ou un motif d'échec : noip, nogw, gwfar, nolink */
 sendIp(net,d,o){const r=this.route(net,d,o.dst);if(r.err)return r.err;const i=r.i;if(!i.up)return'nolink';
  const pkt={src:i.a,dst:o.dst,ttl:o.ttl||(d.ios?255:128),proto:o.proto,icmp:o.icmp};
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
 defRun(name){return{host:name,secret:'',enpw:'',spe:false,dl:true,motd:'',dgw:'',ifs:{},svi:{'1':{ip:'',mask:'',shut:true,desc:''}},con:{pw:'',login:false,ls:false},vty:{pw:'',login:true,ls:false}}},
 init(net,d){l3init(d);d.ios=1;d.mac={};const c=d.cfg;if(!c.run)c.run=this.defRun(d.name);if(!c.vlans)c.vlans={'1':{n:'default'}};if(c.start===undefined)c.start=null;
  c.run.host=d.name;d.cpu=macOf(d.id,99);d.cli=null;d.sviSt={}},
 ifc(d,p){return Object.assign({},IFDEF,d.cfg.run.ifs[p]||{})},
 setIf(d,p,k,v){const r=d.cfg.run.ifs,o=r[p]||(r[p]={});if(v===IFDEF[k])delete o[k];else o[k]=v;if(!Object.keys(o).length)delete r[p]},
 adminUp(d,p){return!this.ifc(d,p).shut},
 vlanOk(d,v){return!!d.cfg.vlans[String(v)]},
 /* mode effectif d'un port : trunk ou access (DTP : auto + auto = access ; auto + trunk/desirable = trunk) */
 eff(net,d,p){const c=this.ifc(d,p);if(c.mode==='trunk')return'trunk';if(c.mode==='access')return'access';
  const o=net.peer(d.id,p),D=o&&net.devs[o.d];if(!D||D.type!=='switch'||!net.portUp(d.id,p))return'access';const pc=SW.ifc(D,o.p);if(pc.nonego)return'access';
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
  const svi=inp!=='CPU'&&this.sviIf(net,d,v);if(svi&&svi.up&&(f.dst===d.cpu||f.dst===BC)){const g=Object.assign({},f);delete g.tag;L3.rx(net,d,svi,g);if(f.dst===d.cpu)return}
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
 linkChange(net,d,p,up){const L=S.portLong(p);if(up){net.con(d.id,`%LINK-5-CHANGED: Interface ${L}, changed state to up`);net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${L}, changed state to up`)}
  else{net.con(d.id,`%LINK-5-CHANGED: Interface ${L}, changed state to ${this.ifc(d,p).shut?'administratively down':'down'}`);net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${L}, changed state to down`)}
  if(!up)this.down(net,d)},
 /* état des interfaces VLAN : messages quand elles montent / descendent */
 after(net,d){for(const v in d.cfg.run.svi){const u=this.sviUp(net,d,v);if(d.sviSt[v]===undefined){d.sviSt[v]=u;continue}if(u!==d.sviSt[v]){d.sviSt[v]=u;net.con(d.id,`%LINEPROTO-5-UPDOWN: Line protocol on Interface Vlan${v}, changed state to ${u?'up':'down'}`)}}},
 table(d,now){return Object.values(d.mac).filter(e=>now-e.t<=this.AGE).map(e=>({mac:e.m,port:e.port,vlan:e.v})).sort((a,b)=>a.vlan-b.vlan||a.port.localeCompare(b.port,undefined,{numeric:true}))},
 /* redémarrage : la configuration de démarrage remplace celle en cours ; les VLAN (fichier vlan.dat) restent */
 reload(net,d){const c=d.cfg;c.run=c.start?clone(c.start):this.defRun('Switch');d.name=c.run.host;d.mac={};l3init(d);d.sviSt={};d.cli=null;for(const p in d.ports)d.ports[p].st=false;net.refresh()}
};
ROLES.switch=SW;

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
     else out('Request timed out.');
     if(++i<4)net.sch.at(r&&!r.fail&&r.type===0?1000-Math.min(999,r.rtt):(r&&r.fail?1000:0),one);
     else{const lost=4-ok;out(`\nPing statistics for ${ip.s(dst)}:\n    Packets: Sent = 4, Received = ${ok}, Lost = ${lost} (${lost*25}% loss),`+(ok?`\nApproximate round trip times in milli-seconds:\n    Minimum = ${Math.min(...rt)}ms, Maximum = ${Math.max(...rt)}ms, Average = ${Math.round(rt.reduce((a,b)=>a+b,0)/ok)}ms`:''));fin()}})};
   one();return}
  if(c==='tracert'){const dst=ip.n(t[t.length-1]);if(t.length<2||dst==null){out('Usage: tracert <IP address>');fin();return}
   out(`\nTracing route to ${ip.s(dst)} over a maximum of 30 hops:\n`);let ttl=1;
   const hop=()=>{const res=[];const probe=k=>{L3.echo(net,d,dst,ttl,r=>{res.push(r);if(k<2)probe(k+1);else{
      const from=(res.find(x=>x&&!x.fail)||{}).from;const col=res.map(x=>x&&!x.fail?((x.rtt<1?'<1':Math.round(x.rtt))+' ms').padStart(6)+'   ':'     *   ').join('');
      out(`  ${String(ttl).padStart(2)}${col.padEnd(27)} ${from!=null?ip.s(from):'Request timed out.'}`);
      if(from===dst||ttl>=30||res.every(x=>x&&x.fail)){out('\nTrace complete.');fin()}else{ttl++;hop()}}},1000)};probe(0)};hop();return}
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
S.Cmd=Cmd;S.ROLES=ROLES;S.BC=BC;S.clone=clone;S.IFDEF=IFDEF;
if(typeof module!=='undefined')module.exports=S;
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — terminal style Cisco IOS (moteur original).
   Arbre de commandes par mode ; chaque nœud : {t: type, k: mot-clé, en: aide anglaise (affichée par « ? »), fr: explication en français, ch: suite, run}.
   Types : kw (mot-clé, abréviations acceptées) · num (r=[min,max]) · word · line (reste de la ligne) · ip · slot (n° de port 0/N) · range (liste de ports) · vlist (liste de VLAN).
   API : SIMU.IOS.exec(ctx, ligne) · help(ctx, ligne) · complete(ctx, ligne) · prompt(d) · start(ctx).
   ctx = {net, d, out(texte, surLaMêmeLigne), ask(invite, cb, {pw}), coach(html), changed()}. État de la session : d.cli. */
(function(G){
const S=G.SIMU;if(!S)return;
const {ip,VL,ROLES,L3,clone}=S;const SW=ROLES.switch;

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
 line:{p:'(config-line)#',nom:'Configuration de ligne',fr:'Accès console ou à distance (vty) : mot de passe, login.'}
};

/* ---------- constructeurs de nœuds ---------- */
const K=(k,en,fr,o={})=>Object.assign({t:'kw',k,en,fr},o);
const A=(t,en,fr,o={})=>Object.assign({t,en,fr},o);
const LBL=n=>n.t==='kw'?n.k:n.t==='num'?`<${n.r[0]}-${n.r[1]}>`:n.t==='ip'?'A.B.C.D':n.t==='line'?'LINE':n.t==='slot'?'<0-9>':n.t==='range'?'<0-9>':n.t==='vlist'?'WORD':'WORD';

/* ---------- découpage de la ligne ---------- */
const IFT=[['FastEthernet','Fa'],['GigabitEthernet','Gi']];
function tokens(line){const T=[];const re=/\S+/g;let m;while((m=re.exec(line))){const w=m[0],at=m.index;
  const s=/^([a-zA-Z]+)(\d+\/\d+)$/.exec(w);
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
  case'slot':return/^\d+\/\d+$/.test(t)&&c.d.ports[n.pre+t]?{n:1,v:n.pre+t}:null;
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
function modified(d){const c=d.cfg;return JSON.stringify(c.run)!==JSON.stringify(c.start||SW.defRun('Switch'))}

/* ---------- running-config ---------- */
function buildCfg(d,R){const L=['!','version 15.0','no service timestamps log datetime msec','no service timestamps debug datetime msec',(R.spe?'':'no ')+'service password-encryption','!','hostname '+R.host,'!'];
 if(R.secret)L.push('enable secret 5 '+md5ish(R.secret));if(R.enpw)L.push('enable password '+(R.spe?'7 '+t7(R.enpw):R.enpw));if(R.secret||R.enpw)L.push('!');
 if(!R.dl)L.push('no ip domain-lookup','!');
 L.push('spanning-tree mode pvst','spanning-tree extend system-id','!');
 for(const p in d.ports){const c=Object.assign({},S.IFDEF,R.ifs[p]||{});L.push('interface '+S.portLong(p));
  if(c.desc)L.push(' description '+c.desc);if(c.av!==1)L.push(' switchport access vlan '+c.av);if(c.nv!==1)L.push(' switchport trunk native vlan '+c.nv);
  if(c.al!=='all')L.push(' switchport trunk allowed vlan '+c.al);
  if(c.mode!=='auto')L.push(' switchport mode '+(c.mode==='desirable'?'dynamic desirable':c.mode));if(c.nonego)L.push(' switchport nonegotiate');
  if(c.shut)L.push(' shutdown');if(c.pf)L.push(' spanning-tree portfast');L.push('!')}
 for(const v of Object.keys(R.svi).sort((a,b)=>a-b)){const s=R.svi[v];L.push('interface Vlan'+v);if(s.desc)L.push(' description '+s.desc);L.push(s.ip?` ip address ${s.ip} ${s.mask}`:' no ip address');if(s.shut)L.push(' shutdown');L.push('!')}
 if(R.dgw)L.push('ip default-gateway '+R.dgw,'!');
 if(R.motd)L.push('banner motd ^C'+R.motd+'^C','!');
 const ln=(o)=>{const x=[];if(o.pw)x.push(' password '+(R.spe?'7 '+t7(o.pw):o.pw));if(o.ls)x.push(' logging synchronous');if(o.login)x.push(' login');return x};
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
 for(const p in d.ports){const x=SW.ifc(d,p),st=x.shut?'disabled':c.net.portUp(d.id,p)?'connected':'notconnect',tr=SW.eff(c.net,d,p)==='trunk';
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
function sVersion(c){return`Simulated Catalyst 2960 switch (TSSR simulator)\nIOS-style software, Version 15.0 (simulation)\n\n${c.d.name} uptime is ${Math.floor(c.net.t/60000)} minutes\n\n26 Ethernet interfaces (24 FastEthernet, 2 GigabitEthernet)\nBase ethernet MAC Address       : ${c.d.cpu}\nConfiguration register is 0xF`}

/* ---------- ping et traceroute IOS ---------- */
function iosPing(c,dst){const d=c.d,net=c.net;const D=ip.n(dst);
 c.out('Type escape sequence to abort.');c.out(`Sending 5, 100-byte ICMP Echos to ${ip.s(D)}, timeout is 2 seconds:`);c.out('');let i=0,ok=0;const rt=[];c.busy(true);
 const one=()=>{L3.echo(net,d,D,255,r=>{if(r&&r.type===0){ok++;rt.push(Math.round(r.rtt));c.out('!',1)}else c.out(r&&r.fail==='noip'?'.':'.',1);
   if(++i<5)net.sch.at(r&&r.fail?2000:r&&r.type===0?0:0,one);
   else{c.out(`Success rate is ${ok*20} percent (${ok}/5)`+(ok?`, round-trip min/avg/max = ${Math.min(...rt)}/${Math.round(rt.reduce((a,b)=>a+b,0)/ok)}/${Math.max(...rt)} ms`:''));c.busy(false,{ping:{ok,dst:ip.s(D)}})}},2000)};one()}
function iosTrace(c,dst){const d=c.d,net=c.net,D=ip.n(dst);c.out('Type escape sequence to abort.');c.out(`Tracing the route to ${ip.s(D)}`);c.out('');let ttl=1;c.busy(true);
 const hop=()=>{const res=[];const probe=k=>{L3.echo(net,d,D,ttl,r=>{res.push(r);if(k<2)probe(k+1);else{const f=(res.find(x=>x&&!x.fail)||{}).from;
   c.out(`  ${ttl} `+(f!=null?ip.s(f)+' '+res.map(x=>x&&!x.fail?Math.round(x.rtt)+' msec':'*').join(' '):res.map(()=>'*').join('    ')));
   if(f===D||ttl>=30||res.every(x=>x&&x.fail))c.busy(false);else{ttl++;hop()}}},2000)};probe(0)};hop()}

/* ---------- arbres de commandes ---------- */
const IP_ARG=(fr,run)=>A('ip','Destination address',fr,{run});
const PING=K('ping','Send echo messages','Teste la communication avec une adresse (5 échos ICMP : ! = réponse, . = rien).',{ch:[IP_ARG('Adresse à tester.',(c,a)=>iosPing(c,a[1]))]});
const TRACE=K('traceroute','Trace route to destination','Montre les équipements traversés jusqu’à une adresse.',{ch:[IP_ARG('Adresse à atteindre.',(c,a)=>iosTrace(c,a[1]))]});
const IFSEL=(fr)=>[K('FastEthernet','FastEthernet IEEE 802.3','Port FastEthernet (100 Mbit/s) : Fa0/1 à Fa0/24.',{ch:[A('slot','FastEthernet interface number','Numéro du port, ex. 0/1.',{pre:'Fa',run:fr})]}),
 K('GigabitEthernet','GigabitEthernet IEEE 802.3z','Port GigabitEthernet (1 Gbit/s) : Gi0/1 ou Gi0/2.',{ch:[A('slot','GigabitEthernet interface number','Numéro du port, ex. 0/1.',{pre:'Gi',run:fr})]})];
const out=(c,s)=>{c.out(s);};
function SHOW(priv){const ch=[
 K('arp','ARP table','Table ARP du switch (adresses IP ↔ MAC connues par son interface VLAN).',{run:c=>out(c,sArp(c))}),
 K('history','Display the session command history','Les dernières commandes tapées.',{run:c=>out(c,(c.d.cli.h||[]).slice(-10).map(x=>'  '+x).join('\n'))}),
 K('interfaces','Interface status and configuration','État détaillé des ports (ou d’un seul port).',{run:c=>out(c,Object.keys(c.d.ports).map(p=>sIf1(c,p)).join('\n'))
  ,ch:[...IFSEL((c,a)=>out(c,sIf1(c,a[a.length-1]))).map(n=>Object.assign({},n,{ch:n.ch.map(s=>Object.assign({},s,{run:(c,a)=>out(c,sIf1(c,a[a.length-1]))}))}))
   ,K('Vlan','Catalyst Vlans','Interface VLAN (adresse de gestion).',{ch:[A('num','Vlan interface number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>{const r=sIfVlan(c,String(a[a.length-1]));out(c,r||'% Invalid input detected')}})]})
   ,K('status','Show interface line status','Tableau : chaque port, son état (connected / notconnect / disabled) et son VLAN.',{run:c=>out(c,sStatus(c))})
   ,K('trunk','Show interface trunk information','Les ports en trunk, leur VLAN natif et les VLAN autorisés.',{run:c=>out(c,sTrunk(c))})]}),
 K('ip','IP information','Informations IP.',{ch:[K('arp','IP ARP table','Table ARP.',{run:c=>out(c,sArp(c))}),
   K('interface','IP interface status and configuration','État IP des interfaces.',{ch:[K('brief','Brief summary of IP status and configuration','Tableau résumé : chaque interface, son adresse, son état (up/down).',{run:c=>out(c,sIpBrief(c))})]}),
   K('route','IP routing table','Sur un switch de niveau 2 : la passerelle par défaut du switch.',{run:c=>out(c,sRoute(c))})]}),
 K('mac','MAC configuration','Table d’adresses MAC.',{ch:[K('address-table','MAC forwarding table','Table MAC : quelle adresse est derrière quel port, par VLAN.',{run:(c,a)=>out(c,sMac(c,a)),
   ch:[K('dynamic','dynamic entry type','Seulement les adresses apprises.',{run:(c,a)=>out(c,sMac(c,a))}),K('vlan','VLAN keyword','Seulement un VLAN.',{ch:[A('num','VLAN number','Numéro du VLAN.',{r:[1,4094],run:(c,a)=>out(c,sMac(c,a))})]}),
    K('interface','interface keyword','Seulement un port.',{ch:IFSEL((c,a)=>out(c,sMac(c,a)))})]})]}),
 K('version','System hardware and software status','Modèle, version, adresse MAC du switch.',{run:c=>out(c,sVersion(c))}),
 K('vlan','VTP VLAN status','Les VLAN, leur nom et leurs ports access.',{run:c=>out(c,sVlanBrief(c,1)),ch:[K('brief','VTP all VLAN status in brief','Tableau des VLAN : numéro, nom, ports access de chacun (les trunks n’y figurent pas).',{run:c=>out(c,sVlanBrief(c))})]})];
 if(priv)ch.push(K('running-config','Current operating configuration','Configuration en cours (en mémoire vive) : perdue au redémarrage si elle n’est pas sauvegardée.',{run:c=>out(c,showRun(c.d))}),
  K('startup-config','Contents of startup configuration','Configuration de démarrage (sauvegardée), chargée au redémarrage.',{run:c=>{const s=c.d.cfg.start;out(c,s?`Using ${buildCfg(c.d,s).length} bytes\n${buildCfg(c.d,s)}`:'startup-config is not present')}}));
 ch.sort((a,b)=>a.k.localeCompare(b.k));return K('show','Show running system information','Affiche des informations (état, tables, configuration). Ne modifie rien.',{ch})}

function enter(c,mode,o={}){Object.assign(c.d.cli,{mode},o)}
const EXITEND=[K('exit','Exit from configuration mode','Remonte d’un niveau (ici : retour en configuration globale).',{run:c=>enter(c,'config',{ifs:null,vl:null,ln:null})}),
 K('end','Exit to privileged EXEC mode','Revient directement au mode privilégié (#).',{run:c=>{enter(c,'priv',{ifs:null,vl:null,ln:null});c.out('%SYS-5-CONFIG_I: Configured from console by console')}}),
 K('do','To run exec commands in config mode','Lance une commande du mode privilégié sans quitter la configuration (ex. do show vlan brief).',{ch:[A('line','Exec Command','La commande à lancer.',{run:(c,a)=>doCmd(c,a[1])})]})];

const U=[K('enable','Turn on privileged commands','Passe en mode privilégié (#).',{run:c=>{const R=run(c);if(!R.secret&&!R.enpw){enter(c,'priv');return}let n=0;
  const tryPw=()=>c.ask('Password:',v=>{if(v===(R.secret||R.enpw)){enter(c,'priv');c.changed&&c.changed(1)}else if(++n<3)tryPw();else c.out(R.secret?'% Bad secrets':'% Access denied')},{pw:1});tryPw()}}),
 K('exit','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),K('logout','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),
 PING,SHOW(false),TRACE];
const P=[K('clear','Reset functions','Remet à zéro une table.',{ch:[K('mac','MAC configuration','Table MAC.',{ch:[K('address-table','MAC forwarding table','Table MAC.',{ch:[K('dynamic','dynamic entry type','Efface les adresses MAC apprises (le switch les réapprendra).',{run:c=>{c.d.mac={}}})]})]})]}),
 K('configure','Enter configuration mode','Passe en configuration globale. Forme courte : conf t.',{run:c=>c.ask('Configuring from terminal, memory, or network [terminal]? ',v=>{if(!v||'terminal'.startsWith(v.toLowerCase()))confT(c);else c.out('?Must be "terminal", "memory" or "network"')}),
  ch:[K('terminal','Configure from the terminal','Configuration depuis le clavier (le cas normal).',{run:c=>confT(c)})]}),
 K('copy','Copy from one file to another','Copie un fichier de configuration.',{ch:[K('running-config','Copy from current system configuration','La configuration en cours…',{ch:[K('startup-config','Copy to startup configuration','… vers celle de démarrage : c’est la SAUVEGARDE. Sans elle, tout est perdu au redémarrage.',{run:c=>c.ask('Destination filename [startup-config]? ',()=>save(c))})]})]}),
 K('disable','Turn off privileged commands','Revient au mode utilisateur (>).',{run:c=>enter(c,'user')}),
 K('erase','Erase a filesystem','Efface un fichier.',{ch:[K('startup-config','Erase contents of configuration memory','Efface la configuration de démarrage (le switch redémarrera « vide »).',{run:c=>c.ask('Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]',v=>{if(v===''||/^y/i.test(v)){c.d.cfg.start=null;c.out('[OK]');c.out('Erase of nvram: complete');c.out('%SYS-7-NV_BLOCK_INIT: Initialized the geometry of nvram');c.changed&&c.changed()}})})]}),
 K('exit','Exit from the EXEC','Ferme la session console.',{run:c=>logout(c)}),
 PING,K('reload','Halt and perform a cold restart','Redémarre le switch : il recharge la configuration de démarrage.',{run:c=>reload(c)}),
 SHOW(true),TRACE,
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

const TREES={user:U,priv:P,config:C,if:[...IFCMD('if'),IFKW()],range:[...IFCMD('range'),IFKW()],svi:[...SVICMD,IFKW()],vlan:VLANCMD,line:LINECMD};
for(const k in TREES)TREES[k].sort((a,b)=>(a.k||'~').localeCompare(b.k||'~'));

/* ---------- actions ---------- */
function confT(c){enter(c,'config');c.out('Enter configuration commands, one per line.  End with CNTL/Z.')}
function save(c){c.out('Building configuration...');c.d.cfg.start=clone(c.d.cfg.run);c.out('[OK]');c.changed&&c.changed()}
function logout(c){enter(c,'off',{ifs:null});c.out('');c.out(`${c.d.name} con0 is now available`);c.out('');c.out('');c.out('');c.out('');c.out('');c.out('Press RETURN to get started.')}
function reload(c){const go=()=>c.ask('Proceed with reload? [confirm]',v=>{if(v===''||/^y/i.test(v)){c.busy(true);c.net.sch.at(1500,()=>{SW.reload(c.net,c.d);c.d.cli={mode:'off',h:[]};
   ['','C2960 Boot Loader (simulation)','Loading flash:/c2960-simulated.bin...','##########################################','','Simulated IOS starting...','',`${c.d.cfg.start?'Configuration loaded from startup-config.':'No startup configuration found : factory defaults.'}`,'','Press RETURN to get started!'].forEach(x=>c.out(x));c.busy(false,{reload:1});c.changed&&c.changed()})}});
 if(modified(c.d)){const q=()=>c.ask('System configuration has been modified. Save? [yes/no]:',v=>{if(/^y(es?)?$/i.test(v)){save(c);go()}else if(/^no?$/i.test(v))go();else{c.out("% Please answer 'yes' or 'no'.");q()}});q()}else go()}
function doCmd(c,line){const cli=c.d.cli,m=cli.mode;cli.mode='priv';const r=execIn(c,P,line,'do ');if(cli.mode==='priv')cli.mode=m;else if(cli.mode!=='off'&&cli.mode!=='user')cli.mode=m;return r}

/* ---------- explications en français ---------- */
const WAY={user:'Ferme la session (exit) puis rouvre-la',priv:'Tape <code>enable<\/code>',config:'Depuis le mode # : <code>configure terminal<\/code>',if:'Depuis (config)# : <code>interface fa0/1<\/code> (le port voulu)',svi:'Depuis (config)# : <code>interface vlan 1<\/code>',vlan:'Depuis (config)# : <code>vlan 10<\/code>',line:'Depuis (config)# : <code>line console 0<\/code> ou <code>line vty 0 15<\/code>'};
const LATER=[[/^(router|ip routing|ip route|show ip ospf|show ip protocols|ip helper|ip dhcp|show ip dhcp|encapsulation)/i,'Cette commande sert sur un routeur ou un switch multicouche : ils arrivent aux étapes 3 et 4 du simulateur.'],
 [/^(show spanning|spanning-tree mode|spanning-tree vlan|standby|show standby)/i,'STP et HSRP arrivent à l’étape 5 du simulateur.']];
function lev(a,b){const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
function explain(c,line,T,r){const cli=c.d.cli,m=cli.mode,esc=s=>String(s).replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
 for(const[re,msg]of LATER)if(re.test(line.trim()))return msg;
 if(r.err==='ambiguous')return`Plusieurs commandes commencent par « <b>${esc(T[r.i].w)}<\/b> » : ${r.cands.map(x=>'<code>'+x+'<\/code>').join(', ')}. Tape une ou deux lettres de plus.`;
 if(r.err==='incomplete'){const ch=(r.node&&r.node.ch||[]).map(LBL).slice(0,8);return`Il manque la suite de la commande. Ajoute un espace et <code>?<\/code> pour voir ce qui est attendu${ch.length?' : '+ch.map(x=>'<code>'+esc(x)+'<\/code>').join(', '):''}.`}
 /* la commande existe-t-elle dans un autre mode ? */
 const order=['priv','config','if','vlan','line','svi','user'];
 for(const k of order){if(k===m)continue;const t=walk(c,TREES[k],T);if(t.ok){
   if((m==='config'||m==='if'||m==='range'||m==='svi'||m==='vlan'||m==='line')&&k==='priv')return`<code>${esc(line.trim())}<\/code> se tape en mode privilégié (#). En configuration, ajoute <b>do<\/b> devant : <code>do ${esc(line.trim())}<\/code>.`;
   return`Cette commande existe, mais en <b>${MODES[k].nom}<\/b> (invite <code>${MODES[k].p}<\/code>). Tu es en ${MODES[m].nom} (<code>${MODES[m].p}<\/code>). ${WAY[k]}.`}}
 const bad=T[r.i];if(!bad)return'';const lv=r.level||[];
 const num=lv.find(n=>n.t==='num');if(num&&/^\d+$/.test(bad.w))return`Valeur hors limites : ici il faut un nombre entre ${num.r[0]} et ${num.r[1]}.`;
 if(lv.some(n=>n.t==='ip'))return`« ${esc(bad.w)} » n’est pas une adresse IP valide (4 nombres de 0 à 255 séparés par des points).`;
 if(lv.some(n=>n.t==='slot'))return`Le port « ${esc(bad.w)} » n’existe pas sur ce switch : FastEthernet 0/1 à 0/24, GigabitEthernet 0/1 et 0/2.`;
 if(lv.some(n=>n.t==='range'))return'Plage de ports mal écrite. Exemple : <code>interface range fa0/1 - 10<\/code> ou <code>interface range fa0/1 - 5 , fa0/10<\/code>.';
 if(lv.some(n=>n.t==='vlist'))return'Liste de VLAN mal écrite : un numéro de 1 à 4094, ou une liste comme <code>10,20<\/code> ou <code>10-20<\/code>.';
 const kws=lv.filter(n=>n.t==='kw').map(n=>n.k);const best=kws.map(k=>[k,lev(bad.w.toLowerCase(),k.toLowerCase().slice(0,Math.max(bad.w.length,3)))]).sort((a,b)=>a[1]-b[1])[0];
 const before=line.slice(0,bad.at).trim();
 return`Le mot « <b>${esc(bad.w)}<\/b> » n’est pas accepté à cet endroit${r.i===0?` en ${MODES[m].nom}`:''}.${best&&best[1]<=2?` Voulais-tu dire <code>${esc(best[0])}<\/code> ?`:''} Tape <code>${esc(before?before+' ':'')}?<\/code> pour voir les choix possibles.`}

/* ---------- exécution d'une ligne ---------- */
function execIn(c,roots,line,pre=''){const T=tokens(line);c.line=line;if(!T.length)return{ok:1};
 const r=walk(c,roots,T);
 if(r.ok){r.node.run(c,r.args,r);const fr=r.node.fr;return{ok:1,fr,node:r.node}}
 const cli=c.d.cli;
 /* en sous-mode de configuration, IOS essaie aussi la commande en configuration globale */
 if(['if','range','svi','vlan','line'].includes(cli.mode)&&!pre){const r2=walk(c,C,T);if(r2.ok){const keep=cli.mode;enter(c,'config',{ifs:null,vl:null,ln:null});r2.node.run(c,r2.args,r2);return{ok:1,fr:r2.node.fr+` <i>(commande de configuration globale : tu as quitté le mode ${MODES[keep].nom})<\/i>`}}}
 const pl=pre.length+promptOf(c.d).length;
 if(r.err==='ambiguous')c.out(`% Ambiguous command:  "${line.trim()}"`);
 else if(r.err==='incomplete')c.out('% Incomplete command.');
 else if(r.i===0&&T.length===1&&(cli.mode==='user'||cli.mode==='priv')&&!pre){c.out(`Translating "${T[0].w}"`+(run(c).dl?'...domain server (255.255.255.255)':''));c.out('% Unknown command or computer name, or unable to find computer address')}
 else{c.out(' '.repeat(pl+T[r.i].at)+'^');c.out("% Invalid input detected at '^' marker.")}
 c.out('');return{err:r.err,fr:explain(c,line,T,r)}}
function promptOf(d){const m=d.cli?d.cli.mode:'off';return m==='off'?'':d.name+MODES[m].p}
function treeOf(d){return TREES[d.cli.mode]||[]}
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
S.IOS=IOS;
})(typeof window!=='undefined'?window:globalThis);

/* Simulateur réseau — aide : fiches « je veux faire… → commandes, mode, exemple, mots définis », et recherche tolérante.
   Les commandes Cisco sont celles des cours (Routeurs, VLAN, DHCP, NAT/PAT) et de la documentation Cisco ; HSRP est hors cours (hc:1).
   Champ dispo : étape du simulateur où la commande devient utilisable (1 = maintenant). */
(function(G){
const S=G.SIMU=G.SIMU||{};
const DEF={
 'adresse IP':'Numéro qui identifie un appareil dans un réseau, écrit en 4 nombres de 0 à 255 (ex. 192.168.1.10). Deux appareils d’un même réseau ne doivent jamais avoir la même.',
 'masque':'Il indique quelle partie de l’adresse IP désigne le réseau et quelle partie désigne l’appareil. 255.255.255.0 (/24) : les 3 premiers nombres sont le réseau.',
 'passerelle':'L’adresse du routeur de ton réseau. Un PC lui envoie tout ce qui est destiné à un autre réseau ; sans passerelle, il ne sort pas de son réseau.',
 'DNS':'Service qui traduit un nom (www.exemple.fr) en adresse IP. Le PC connaît l’adresse du serveur DNS à interroger.',
 'ping':'Test qui envoie un message ICMP « écho » et attend la réponse. « Reply from » = l’autre répond ; « Request timed out » = pas de réponse dans le temps imparti.',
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
 {id:'ospf',t:'Activer OSPF',m:'ospf activer router ospf network area zone router-id voisins',mode:'(config-router)#',dispo:4,
  c:[['router ospf 1','Processus OSPF n° 1 (numéro local).'],['network 192.168.1.0 0.0.0.255 area 0','Réseau, masque générique, zone.'],['router-id 1.1.1.1','Facultatif : identifiant du routeur.'],['show ip ospf neighbor','Voisins (en mode #).']],ex:'R1(config)# router ospf 1\nR1(config-router)# network 192.168.1.0 0.0.0.255 area 0\nR1(config-router)# network 10.0.0.0 0.0.0.3 area 0',w:['OSPF','masque générique']},
 {id:'dhcp',t:'Créer un serveur DHCP sur un routeur',m:'dhcp serveur pool ip dhcp pool default-router dns-server excluded-address distribuer adresses',mode:'(config)# puis (dhcp-config)#',dispo:4,
  c:[['ip dhcp excluded-address 192.168.1.1 192.168.1.10','Adresses à ne jamais distribuer.'],['ip dhcp pool LAN','Crée le pool.'],['network 192.168.1.0 255.255.255.0','Réseau distribué.'],['default-router 192.168.1.254','Passerelle donnée aux PC.'],['dns-server 192.168.1.10','DNS donné aux PC.']],ex:'R1(config)# ip dhcp excluded-address 192.168.1.1 192.168.1.10\nR1(config)# ip dhcp pool LAN\nR1(dhcp-config)# network 192.168.1.0 255.255.255.0\nR1(dhcp-config)# default-router 192.168.1.254',w:['DHCP']},
 {id:'relay',t:'Relais DHCP (ip helper-address)',m:'relais dhcp helper address ip helper-address serveur dhcp autre reseau',mode:'(config-if)# sur l’interface côté clients',dispo:4,c:[['ip helper-address 10.0.0.10','Fait suivre les demandes DHCP vers ce serveur.']],ex:'R1(config)# interface g0/1\nR1(config-if)# ip helper-address 10.0.0.10',w:['relais DHCP','DHCP']},
 {id:'hsrp',t:'Passerelle de secours HSRP',m:'hsrp standby passerelle secours virtuelle priority preempt redondance',mode:'(config-if)#',dispo:5,hc:1,
  c:[['standby 1 ip 192.168.1.254','Adresse virtuelle du groupe 1 (passerelle des PC).'],['standby 1 priority 150','Priorité (100 par défaut) : la plus haute devient active.'],['standby 1 preempt','Reprend le rôle actif après une panne.'],['show standby brief','État Active / Standby (en mode #).']],ex:'R1(config)# interface g0/0\nR1(config-if)# standby 1 ip 192.168.1.254\nR1(config-if)# standby 1 priority 150\nR1(config-if)# standby 1 preempt',w:['HSRP']},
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

/* Simulateur réseau — interface : carte (SVG), appareils, câbles, fenêtres PC/switch (terminal IOS), projets, aide.
   Rendu dans <section id="simu"> au premier affichage (tab('simu') → SIMU_RENDER()).
   État : localStorage 'tssr-simu' = {cur: id du projet ouvert, p:{id:{n: nom, t: date, d: topologie (Net.toJSON)}}}. */
(function(){
if(typeof document==='undefined')return;
const S=window.SIMU;if(!S)return;
const {Net,ip,Cmd,ROLES,TYPES,IOS}=S;const SW=ROLES.switch;
const KEY='tssr-simu';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.p=ST.p||{};
const saveST=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){toast('Stockage plein : exporte tes projets en .json puis supprimes-en.')}};
const warm=()=>document.documentElement.dataset.look==='warm';
const vlanHue=v=>`hsl(${(v*67)%360} 70% 62%)`;

/* ---------- icônes originales (centrées sur 0,0) ---------- */
const ICON={
 pc:'<rect class="b" x="-17" y="-17" width="34" height="23" rx="3"/><rect class="s" x="-13" y="-13" width="26" height="15" rx="1.5"/><path class="b" d="M-4 6h8l2.5 6h-13z"/><path class="l" d="M-10 12h20"/>',
 laptop:'<rect class="b" x="-15" y="-16" width="30" height="20" rx="2.5"/><rect class="s" x="-12" y="-13" width="24" height="14" rx="1"/><path class="b" d="M-21 5h42l-4 7h-34z"/>',
 server:'<rect class="b" x="-11" y="-18" width="22" height="35" rx="3"/><path class="l" d="M-6 -11h12M-6 -6h12M-6 -1h12"/><circle class="s" cx="0" cy="9" r="2.6"/>',
 switch:'<rect class="b" x="-22" y="-10" width="44" height="20" rx="4"/><path class="l" d="M-12 -3h18m-4 -3.5l4 3.5l-4 3.5M12 3h-18m4 -3.5l-4 3.5l4 3.5"/>'
};
const svgIcon=(t,sz=28)=>`<svg viewBox="-24 -20 48 40" width="${sz}" height="${Math.round(sz*40/48)}" class="sm-ico t-${t}" aria-hidden="true">${ICON[t]}<\/svg>`;

/* ---------- état de l'interface ---------- */
let net=null,root=null,svg=null,vp=null;
const V={tx:0,ty:0,k:1};
let mode='select',cab=null,hist=[],hpos=-1,speed=1,running=false,lastN=0,anims=[];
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
function openProject(id){ST.cur=id;saveST();net=Net.from(ST.p[id].d);hist=[JSON.stringify(net.toJSON())];hpos=0;lastN=0;anims=[];W.id=null;closeWin();for(const k in TERM)delete TERM[k];drawAll();fit()}
function persist(){const P=ST.p[ST.cur];if(!P)return;P.d=net.toJSON();P.t=Date.now();saveST()}

/* ---------- annuler / rétablir ---------- */
function commit(){const s=JSON.stringify(net.toJSON());if(s===hist[hpos]){drawAll();return}
 hist=hist.slice(0,hpos+1);hist.push(s);if(hist.length>51)hist.shift();hpos=hist.length-1;persist();drawAll()}
function restore(s){const keep=net;net=Net.from(JSON.parse(s));
 /* les tables (ARP, MAC) et la session du terminal des appareils inchangés sont gardées */
 for(const id in net.devs){const o=keep.devs[id],d=net.devs[id];if(o&&o.type===d.type){d.arp=o.arp;if(o.mac)d.mac=o.mac;if(o.cli)d.cli=o.cli}}
 persist();if(W.id&&!net.devs[W.id])closeWin();drawAll();if(W.id)drawWin()}
function undo(){if(hpos>0){hpos--;restore(hist[hpos]);toast('Action annulée')}}
function redo(){if(hpos<hist.length-1){hpos++;restore(hist[hpos]);toast('Action rétablie')}}

/* ---------- dessin de la carte ---------- */
function endInfo(d,p){if(d.type!=='switch')return null;if(SW.eff(net,d,p)==='trunk')return{t:'trunk'};const v=SW.ifc(d,p).av;return v!==1?{t:'vlan',v}:null}
function drawLinks(){const L=$('#smL',svg);if(!L)return;const W_=warm();
 L.innerHTML=net.links.map(l=>{const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B)return'';const up=net.linkUp(l);
  const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
  const ea=endInfo(A,l.a.p),eb=endInfo(B,l.b.p),trunk=(ea&&ea.t==='trunk')||(eb&&eb.t==='trunk');
  const vl=[ea,eb].find(e=>e&&e.t==='vlan');const col=W_&&vl&&!trunk?` style="stroke:${vlanHue(vl.v)}"`:'';
  const r=Math.min(40,len*.3),p1=[A.x+ux*r,A.y+uy*r],p2=[B.x-ux*r,B.y-uy*r];
  const lab=(c,s,txt,e)=>{if(V.k<.7)return'';const q=Math.min(70,len*.42),x=c.x+s*ux*q+nx*12,y=c.y+s*uy*q+ny*12;const tag=e?(e.t==='trunk'?' · trunk':' · V'+e.v):'';
   return`<text class="sm-pl" x="${x}" y="${y+4}" text-anchor="middle">${esc(txt)}${tag}<\/text>`};
  return`<g data-l="${l.id}" class="sm-link ${up?'up':'down'}${trunk?' trunk':''}"><line class="hit" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>${trunk?`<line class="tw" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`:''}<line class="w" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"${col}/>`+
   `<circle class="led" cx="${p1[0]}" cy="${p1[1]}" r="4.5"/><circle class="led" cx="${p2[0]}" cy="${p2[1]}" r="4.5"/>${lab(A,1,l.a.p,ea)}${lab(B,-1,l.b.p,eb)}<\/g>`}).join('')}
function subOf(d){if(d.type==='switch'){const s=Object.entries(d.cfg.run.svi).find(([,x])=>x.ip);return s?`Vlan${s[0]} ${s[1].ip}`:''}const A=ROLES.host.addr(d);return A?`${ip.s(A.a)}/${A.p}`:'sans IP'}
function devSVG(d){const sel=W.id===d.id||(cab&&cab.a===d.id),on=Object.values(d.ports).some(p=>p.st),nm=esc(d.name),w=Math.max(46,d.name.length*7.4+18),sub=subOf(d);
 return`<g data-id="${d.id}" class="sm-dev t-${d.type}${sel?' sel':''}" transform="translate(${d.x},${d.y})"><rect class="hit" x="-40" y="-34" width="80" height="${sub?110:94}" rx="14"/>
  <rect class="tile" x="-32" y="-28" width="64" height="56" rx="17"/><g class="ic">${ICON[d.type]}<\/g><circle class="dot${on?' on':''}" cx="25" cy="-21" r="4.5"/>
  <rect class="pill" x="${-w/2}" y="34" width="${w}" height="21" rx="10.5"/><text class="sm-dl" y="48.5" text-anchor="middle">${nm}<\/text>${sub?`<text class="sm-sub${sub==='sans IP'?' no':''}" y="70" text-anchor="middle">${esc(sub)}<\/text>`:''}<\/g>`}
function drawDevs(){const D=$('#smD',svg);if(D)D.innerHTML=Object.values(net.devs).map(devSVG).join('')}
function drawVP(){vp.setAttribute('transform',`translate(${V.tx} ${V.ty}) scale(${V.k})`)}
function drawAll(){if(!svg)return;drawLinks();drawDevs();drawVP();drawBar();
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
function delLink(lid){net.unlink(lid);commit();toast('Câble retiré (↶ pour annuler)')}
function rename(d,v){if(d.type==='switch')d.cfg.run.host=v;d.name=v}

/* ---------- modes ---------- */
function setMode(m){mode=m;cab=null;$$('[data-mode]',root).forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
 const tip=$('#smTip');tip.hidden=m==='select';
 tip.querySelector('span').textContent=m==='cable'?'Câble : touche le 1er appareil.':m==='delete'?'Supprimer : touche un appareil ou un câble.':'';drawDevs()}
function cableTap(id){const d=net.devs[id];
 if(!cab){pickPort(id,p=>{cab={a:id,pa:p};$('#smTip span').textContent=`Câble depuis ${d.name} ${p} : touche le 2e appareil.`;drawDevs()});return}
 if(id===cab.a){toast('Choisis un autre appareil.');return}
 pickPort(id,p=>{const r=net.link(cab.a,cab.pa,id,p);const A=net.devs[cab.a];cab=null;
  if(r){commit();toast(`Câblé : ${A.name} ${r.a.p} ↔ ${d.name} ${p}`)}else toast('Impossible : un des deux ports est déjà utilisé.');
  $('#smTip span').textContent='Câble : touche le 1er appareil (ou ✕ pour arrêter).';drawDevs()})}
function pickPort(id,cb){const d=net.devs[id],ports=Object.values(d.ports),free=ports.filter(p=>!p.link);
 if(!free.length){toast(`${d.name} n'a plus de port libre.`);return}
 if(ports.length===1){cb(free[0].name);return}
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"><\/div><div class="sm-wh">${chip(d.type)}<strong>${esc(d.name)} : quel port ?<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">Fa = FastEthernet (100 Mbit/s), pour les postes. Gi = GigabitEthernet (1 Gbit/s), plutôt pour relier deux switchs.<\/p>
  <div class="sm-ports">${ports.map(p=>{const o=p.link&&net.peer(id,p.name),od=o&&net.devs[o.d];return`<button ${p.link?'disabled':''} data-p="${p.name}">${p.name}${od?`<small>→ ${esc(od.name)}<\/small>`:''}<\/button>`}).join('')}<\/div><\/div>`;
 openOv(box);box.onclick=e=>{const b=e.target.closest('[data-p]');if(b){closeOv(box);cb(b.dataset.p)}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}
const chip=t=>`<span class="sm-chip t-${t}">${svgIcon(t,26)}<\/span>`;
function openOv(o){o.hidden=false;o.classList.remove('in');void o.offsetWidth;o.classList.add('in')}
function closeOv(o){o.hidden=true}

/* ---------- gestes : souris et doigts ---------- */
function wire(){const st=$('.sm-stage',root),P=new Map();let g=null;
 const loc=e=>{const r=st.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 st.addEventListener('pointerdown',e=>{if(e.button>0||e.target.closest('.sm-zoom,.sm-tip'))return;const p=loc(e);P.set(e.pointerId,p);try{st.setPointerCapture(e.pointerId)}catch(_){}
  if(P.size===2){const[a,b]=[...P.values()];g={pinch:1,d:Math.hypot(a.x-b.x,a.y-b.y)||1,k:V.k,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,tx:V.tx,ty:V.ty};return}
  const t=e.target,gd=t.closest&&t.closest('[data-id]'),gl=!gd&&t.closest&&t.closest('[data-l]');
  g={x:p.x,y:p.y,id:gd&&gd.dataset.id,lid:gl&&gl.dataset.l,mv:0,tx:V.tx,ty:V.ty};if(g.id){const d=net.devs[g.id];g.ox=d.x;g.oy=d.y}st.classList.add('grab')});
 st.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;const p=loc(e);P.set(e.pointerId,p);
  if(g.pinch){if(P.size<2)return;const[a,b]=[...P.values()],nd=Math.hypot(a.x-b.x,a.y-b.y),k=Math.max(.3,Math.min(2.5,g.k*nd/g.d));
   const wx=(g.cx-g.tx)/g.k,wy=(g.cy-g.ty)/g.k,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;V.k=k;V.tx=mx-wx*k;V.ty=my-wy*k;drawVP();return}
  const dx=p.x-g.x,dy=p.y-g.y;if(!g.mv&&Math.hypot(dx,dy)>7)g.mv=1;if(!g.mv)return;
  if(g.id&&mode!=='delete'){const d=net.devs[g.id];if(!d)return;d.x=g.ox+dx/V.k;d.y=g.oy+dy/V.k;const n=$(`[data-id="${g.id}"]`,svg);n&&n.setAttribute('transform',`translate(${d.x},${d.y})`);drawLinks()}
  else{V.tx=g.tx+dx;V.ty=g.ty+dy;drawVP()}});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);st.classList.remove('grab');if(!g)return;
  if(g.pinch){if(!P.size){g=null;drawLinks()}return}
  const G=g;g=null;if(G.mv){if(G.id)commit();return}
  if(G.id){if(mode==='cable')cableTap(G.id);else if(mode==='delete')delDev(G.id);else openDev(G.id)}
  else if(G.lid){if(mode==='delete')delLink(G.lid);else linkInfo(G.lid)}};
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',e=>{P.delete(e.pointerId);if(!P.size)g=null});
 st.addEventListener('wheel',e=>{e.preventDefault();const p=loc(e);zoomAt(e.deltaY<0?1.12:1/1.12,p.x,p.y)},{passive:false})}

function linkInfo(lid){const l=net.links.find(x=>x.id===lid);if(!l)return;const A=net.devs[l.a.d],B=net.devs[l.b.d],up=net.linkUp(l);
 const side=(d,p)=>{const e=endInfo(d,p);return`${esc(d.name)} <b>${S.portLong(p)}<\/b>${e?` <span class="sm-tag">${e.t==='trunk'?'trunk 802.1Q':'VLAN '+e.v}<\/span>`:''}`};
 const tr=[endInfo(A,l.a.p),endInfo(B,l.b.p)].some(e=>e&&e.t==='trunk');
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-grab"><\/div><div class="sm-wh"><strong>🔌 Câble<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p>${side(A,l.a.p)}<br>↕<br>${side(B,l.b.p)}<\/p>
  <p>${up?'<span class="sm-ok">✓ Lien actif<\/span> (voyants verts, trait plein) : les trames peuvent passer.':'<span class="sm-ko">✗ Lien coupé<\/span> (voyants rouges, pointillés) : un des deux ports est éteint (shutdown).'}<\/p>
  ${tr?'<p class="sm-mut">Trunk : ce câble transporte plusieurs VLAN ; chaque trame porte l’étiquette de son VLAN (norme 802.1Q), sauf celles du VLAN natif.<\/p>':''}
  <p class="sm-mut">Le simulateur choisit tout seul le bon câble (droit ou croisé).<\/p>
  <div class="sm-row"><button class="sm-btn sm-danger" data-del>🗑 Retirer ce câble<\/button><\/div><\/div>`;
 openOv(box);box.onclick=e=>{if(e.target.closest('[data-del]')){closeOv(box);delLink(lid)}else if(e.target===box||e.target.closest('[data-close]'))closeOv(box)}}

/* ---------- fenêtre d'un appareil ---------- */
function openDev(id,tab){const d=net.devs[id],host=TYPES[d.type].role==='host';if(W.id!==id)W.tab=null;W.id=id;W.tab=tab||W.tab||(host?'ip':'cli');drawWin();drawDevs()}
function closeWin(){W.id=null;const w=$('#smWin');if(w){w.hidden=true;w.innerHTML=''}if(svg)drawDevs()}
function drawWin(){const d=net.devs[W.id],w=$('#smWin');if(!d){closeWin();return}const host=TYPES[d.type].role==='host';const fresh=w.hidden;
 const tabs=host?[['ip','Configuration IP'],['cmd','Invite de commandes']]:[['cli','Terminal'],['ports','Ports'],['vlan','VLAN'],['mac','Table MAC']];
 w.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-grab"><\/div><div class="sm-wh">${chip(d.type)}<input class="sm-name" value="${esc(d.name)}" aria-label="Nom de l'appareil" maxlength="24" spellcheck="false" autocapitalize="off">
  <button class="sm-ib" data-help title="Aide" aria-label="Aide">?<\/button><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <div class="sm-tabs" role="tablist">${tabs.map(([k,t])=>`<button data-tab="${k}" role="tab" class="${W.tab===k?'on':''}">${t}<\/button>`).join('')}<\/div>
  <div class="sm-body">${body(d)}<\/div>
  <div class="sm-foot"><span class="sm-mut">${esc(TYPES[d.type].nom)}${d.type==='switch'?' · niveau 2 (style Catalyst 2960)':''}<\/span><button class="sm-btn sm-danger" data-deldev>🗑 Supprimer<\/button><\/div><\/div>`;
 if(fresh)openOv(w);else w.hidden=false;fitWin();
 const nm=$('.sm-name',w);nm.onchange=()=>{const v=nm.value.trim().slice(0,24);if(!v||(d.type==='switch'&&!/^[A-Za-z][A-Za-z0-9-]*$/.test(v))){toast(d.type==='switch'?'Nom de switch : une lettre au début, puis lettres, chiffres ou tirets.':'Nom vide.');nm.value=d.name;return}
  if(Object.values(net.devs).some(x=>x.id!==d.id&&x.name.toLowerCase()===v.toLowerCase())){toast('Ce nom est déjà pris.');nm.value=d.name;return}rename(d,v);commit();if(W.tab==='cli')drawWin()};
 w.onclick=e=>{const t=e.target;if(t.closest('[data-close]')||t===w)closeWin();else if(t.closest('[data-help]'))openHelp();else if(t.closest('[data-deldev]'))delDev(d.id);
  else if(t.closest('.sm-tabs [data-tab]')){W.tab=t.closest('[data-tab]').dataset.tab;drawWin()}
  else if(t.closest('[data-refresh]'))drawWin();else if(t.closest('[data-aide]'))openHelp(t.closest('[data-aide]').dataset.aide)};
 if(W.tab==='ip')wireIp(d);if(W.tab==='cmd'||W.tab==='cli')wireTerm(d)}
function body(d){
 if(W.tab==='ip'){const c=d.cfg;return`<div class="sm-form">
  <div class="sm-seg"><button class="on" type="button">Statique<\/button><button type="button" disabled title="Étape 4">DHCP <small>· étape 4<\/small><\/button><\/div>
  ${[['ip','Adresse IPv4','192.168.1.10'],['mask','Masque de sous-réseau','255.255.255.0'],['gw','Passerelle par défaut','192.168.1.254'],['dns','Serveur DNS','192.168.1.53']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}<\/span><input data-k="${k}" value="${esc(c[k])}" placeholder="${ph}" inputmode="decimal" autocomplete="off" spellcheck="false"><\/label>`).join('')}
  <div id="smVal" class="sm-val">${valMsgs(d).map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}<\/p>`).join('')}<\/div>
  <p class="sm-mut">Adresse MAC de la carte : <code>${S.macWin(d.ports.Fa0.mac)}<\/code>. Les changements s’appliquent dès que tu quittes la case. Masque : tu peux écrire /24.<\/p><\/div>`}
 if(W.tab==='cmd'||W.tab==='cli'){const ios=W.tab==='cli',T=term(d);
  return`<div class="sm-term${ios?' ios':''}"><div class="sm-th"><span class="sm-dots"><i><\/i><i><\/i><i><\/i><\/span><span class="sm-tt">${ios?esc(d.name)+' · console':esc(d.name)+' · invite de commandes'}<\/span>${ios?`<button class="sm-mode" id="smMode" type="button"><\/button>`:''}<\/div>
   <div class="sm-out" aria-live="polite"><\/div>
   <div class="sm-in"><span id="smPr"><\/span><input id="smCmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Commande"><\/div><\/div>
  ${ios?'<div class="sm-sugg" id="smSugg"><\/div>':''}
  <div class="sm-keys">${ios?'<button data-k="tab">Tab ⇥<\/button><button data-k="q">?<\/button>':''}<button data-k="up" aria-label="Commande précédente">↑<\/button><button data-k="down" aria-label="Commande suivante">↓<\/button><button data-k="stop">${ios?'Ctrl+C':'Arrêter'}<\/button><button data-k="cls">Effacer<\/button><button data-k="go" class="sm-go">⏎<\/button><\/div>
  <div id="smWhy" class="sm-why" hidden><\/div>
  <p class="sm-mut sm-tnote">${ios?'Abréviations acceptées (conf t, int fa0/1, sh vlan br). <b>?<\/b> = commandes possibles ici, <b>Tab<\/b> = compléter le mot. Réponses du switch en anglais, explications en français dessous.':'Commandes : ipconfig, ipconfig /all, ping, tracert, arp -a, arp -d, cls. Réponses en anglais, comme dans Packet Tracer.'}<\/p>`}
 if(W.tab==='ports'){return`<div class="sm-tabwrap"><table class="sm-tab"><tr><th>Port<\/th><th>État<\/th><th>Mode<\/th><th>Relié à<\/th><\/tr>${Object.values(d.ports).map(p=>{const o=p.link&&net.peer(d.id,p.name),od=o&&net.devs[o.d],x=SW.ifc(d,p.name),tr=SW.eff(net,d,p.name)==='trunk';
   const st=x.shut?'<span class="sm-st off">✗ éteint<\/span>':p.st?'<span class="sm-st up">● up<\/span>':'<span class="sm-st">○ libre<\/span>';
   return`<tr><td><code>${p.name}<\/code>${x.desc?`<small class="sm-mut"> ${esc(x.desc)}<\/small>`:''}<\/td><td>${st}<\/td><td>${tr?'<span class="sm-tag">trunk<\/span>':`access · VLAN ${x.av}${SW.vlanOk(d,x.av)?'':' <b>(inexistant)<\/b>'}`}<\/td><td>${od?esc(od.name)+' '+o.p:'—'}<\/td><\/tr>`}).join('')}<\/table><\/div>
  <p class="sm-mut">Par défaut, un port est en « dynamic auto » : il devient trunk seulement si le switch d’en face le demande. Règle les ports dans le Terminal.<\/p>`}
 if(W.tab==='vlan'){const V_=d.cfg.vlans;return`<div class="sm-vlans">${Object.keys(V_).map(Number).sort((a,b)=>a-b).map(v=>{const P=Object.keys(d.ports).filter(p=>SW.eff(net,d,p)!=='trunk'&&SW.ifc(d,p).av===v);
   return`<div class="sm-vl"><span class="sm-vn" style="${warm()&&v!==1?'background:'+vlanHue(v):''}">${v}<\/span><div><b>${esc(V_[v].n)}<\/b><small>${P.length?P.join(', '):'aucun port access'}<\/small><\/div><\/div>`}).join('')}<\/div>
  <p class="sm-mut">Créer un VLAN : dans le Terminal, <code>vlan 10<\/code> puis <code>name COMPTA<\/code> (mode configuration). Les VLAN sont gardés même sans sauvegarde (fichier vlan.dat), comme sur un vrai switch.<\/p>`}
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
function wireIp(d){const w=$('#smWin');$$('.sm-form [data-k]',w).forEach(inp=>{inp.onchange=()=>{const k=inp.dataset.k;let v=inp.value.trim();const c=d.cfg;
  if(k==='mask'){const m=/^\/?(\d{1,2})$/.exec(v);if(m&&+m[1]<=32)v=ip.s(ip.pMask(+m[1]))}
  if(v&&k!=='mask'&&ip.n(v)==null){showVal(d,{k:'ko',m:`« ${esc(v)} » n’est pas une adresse IPv4 valide : il faut 4 nombres de 0 à 255 séparés par des points (ex. 192.168.1.10).`});inp.value=c[k];return}
  if(v&&k==='mask'&&ip.maskP(v)==null){showVal(d,{k:'ko',m:`« ${esc(v)} » n’est pas un masque valide : les bits à 1 doivent être tous à gauche (255.255.255.0, 255.255.255.192… ou /24, /26).`});inp.value=c[k];return}
  c[k]=v;inp.value=v;
  if(k==='ip'&&v&&!c.mask){const p=CLS(ip.n(v));if(p){c.mask=ip.s(ip.pMask(p));$('[data-k="mask"]',w).value=c.mask}}
  d.arp={};commit();showVal(d)}})}
function showVal(d,extra){const v=$('#smVal');if(!v)return;const L=(extra?[extra]:[]).concat(valMsgs(d));v.innerHTML=L.map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}<\/p>`).join('')}

/* --- terminaux (PC et IOS) --- */
function term(d){const id=d.id;if(!TERM[id]){TERM[id]={out:d.type==='switch'?['','Simulated IOS · Catalyst 2960 (simulation)','','Press RETURN to get started!']:['Packet Simulator PC Command Line 1.0'],h:[],hi:0,busy:false,tok:0,why:'',ask:null}}return TERM[id]}
function lineCls(s){if(/^\s*\^$/.test(s)||/^% (Invalid|Incomplete|Ambiguous|Unknown|Unrecognized|Bad|Access|Please|Default|Login)/.test(s)||/^Bad mask/.test(s))return'e';if(/^%(LINK|LINEPROTO|SYS)/.test(s))return's';if(/^[\w-]+(\(config[\w-]*\))?[>#]/.test(s)||/^C:\\>/.test(s))return'c';if(/^[!.]+$/.test(s))return'p';if(/^% /.test(s)||/^%Warning/.test(s))return'w';return''}
function renderOut(T){return T.out.map(s=>{const c=lineCls(s);return c?`<span class="${c}">${esc(s)}<\/span>`:esc(s)}).join('\n')}
const SUGG={off:[],user:['enable','show ?','ping '],priv:['configure terminal','show running-config','show vlan brief','show ip interface brief','show interfaces trunk','show mac address-table','copy running-config startup-config','disable'],
 config:['hostname ','vlan 10','interface fa0/1','interface range fa0/1 - 5','interface vlan 1','ip default-gateway ','no ip domain-lookup','enable secret ','line console 0','end'],
 if:['switchport mode access','switchport access vlan 10','switchport mode trunk','switchport trunk native vlan ','switchport trunk allowed vlan ','description ','shutdown','no shutdown','exit'],
 range:['switchport mode access','switchport access vlan 10','shutdown','no shutdown','exit'],svi:['ip address 192.168.1.250 255.255.255.0','no shutdown','exit'],vlan:['name ','exit'],line:['password ','login','logging synchronous','exit']};
function wireTerm(d){const w=$('#smWin'),T=term(d),ios=d.type==='switch',inp=$('#smCmd',w),out=$('.sm-out',w);
 const ctx={net,d,out:(s,same)=>{if(T.tok!==ctx.tok)return;String(s).split('\n').forEach((x,i)=>{if(same&&i===0&&T.out.length)T.out[T.out.length-1]+=x;else T.out.push(x)});if(T.out.length>600)T.out.splice(0,T.out.length-600);redraw()},
  ask:(p,cb,o)=>{T.ask={p,cb,pw:o&&o.pw}},coach:h=>{T.why=h;redraw()},changed:()=>{commit();const n=$('#smWin .sm-name');if(n&&document.activeElement!==n)n.value=d.name},
  busy:(b,info)=>{T.busy=b;if(!b&&info&&info.ping)T.why=pingWhyIos(d,info.ping);redraw();if(!b)focusIn()},tok:T.tok};
 const focusIn=()=>{const i=$('#smCmd');if(i&&!T.busy)i.focus({preventScroll:true})};
 const redraw=()=>{const o=$('#smWin .sm-out');if(!o||W.id!==d.id)return;o.innerHTML=renderOut(T);o.scrollTop=o.scrollHeight;const i=$('#smCmd'),pr=$('#smPr');
  if(pr)pr.textContent=T.ask?T.ask.p:ios?IOS.prompt(d):'C:\\>';if(i){i.disabled=T.busy;i.type=T.ask&&T.ask.pw?'password':'text'}
  const y=$('#smWhy');if(y){y.hidden=!T.why;y.innerHTML=T.why?`<span class="sm-why-h">💬 En français<\/span>${T.why}`:''}
  if(ios){const st=IOS.state(d),m=$('#smMode');if(m){m.textContent=({off:'⏻ veille',user:'› utilisateur',priv:'# privilégié',config:'⚙ config',if:'⚙ interface',range:'⚙ plage',svi:'⚙ interface VLAN',vlan:'⚙ VLAN',line:'⚙ ligne'})[st.mode];m.title=st.nom+' — touche pour l’explication';m.dataset.m=st.mode}
   const sg=$('#smSugg');if(sg){const L=T.ask?[]:SUGG[st.mode]||[];sg.innerHTML=L.map(x=>`<button data-s="${esc(x)}">${esc(x.trim())}<\/button>`).join('')}}};
 ctx.redraw=redraw;
 const flushCon=()=>{if(d.con&&d.con.length&&!T.busy){T.out.push(...d.con.splice(0));redraw()}};T.flush=flushCon;
 const go=()=>{const line=inp.value;inp.value='';if(T.busy)return;ctx.tok=T.tok;
  if(T.ask){const a=T.ask;T.ask=null;T.out.push(a.p+(a.pw?'':' '+line).replace(/^ /,a.p.endsWith(' ')?'':' ').replace(/^\s$/,''));a.cb(line.trim());redraw();return}
  if(ios){T.out.push(IOS.prompt(d)+line);if(line.trim()){T.h.push(line);if(T.h.length>50)T.h.shift()}T.hi=T.h.length;
   const r=IOS.exec(ctx,line)||{};if(!T.busy)T.why=r.fr?(r.ok?'<span class="sm-ok">✓<\/span> ':'<span class="sm-ko">✗<\/span> ')+r.fr:(r.ok?'':T.why);if(r.ok&&!line.trim())T.why='';flushCon();redraw();return}
  T.out.push('C:\\>'+line);if(line.trim()){T.h.push(line);if(T.h.length>50)T.h.shift()}T.hi=T.h.length;
  if(!line.trim()){redraw();return}T.busy=true;const tok=++T.tok;ctx.tok=tok;T.why='';const buf=[];
  Cmd.run(net,d,line,txt=>{if(T.tok!==tok)return;if(txt==='\f'){T.out=[];return}T.out.push(...String(txt).split('\n'));buf.push(txt);if(T.out.length>600)T.out.splice(0,T.out.length-600);redraw()},
   ()=>{if(T.tok!==tok)return;T.busy=false;T.out.push('');T.why=why(d,line,buf.join('\n'));redraw();focusIn()})};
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
function pingWhyIos(d,p){if(p.ok===5)return'<span class="sm-ok">✓<\/span> 5 réponses sur 5 : le switch joint cette adresse.';
 if(p.ok===4)return'<span class="sm-ok">✓<\/span> 4 sur 5 : c’est normal ! Le premier « . » est le temps de la demande ARP (le switch cherche l’adresse MAC), le paquet attendait. Refais le ping : 5 sur 5.';
 if(p.ok>0)return'<span class="sm-ok">✓<\/span> Une partie des réponses est revenue.';
 const A=S.L3.ifs(net,d);if(!A.length)return'<span class="sm-ko">✗<\/span> Le switch n’a pas d’adresse IP : il en faut une sur une interface VLAN (<code>interface vlan 1<\/code>, <code>ip address …<\/code>, <code>no shutdown<\/code>).';
 if(!A.some(i=>i.up))return'<span class="sm-ko">✗<\/span> L’interface VLAN du switch est « down » : elle doit être allumée (<code>no shutdown<\/code>) et au moins un port actif doit être dans ce VLAN.';
 return'<span class="sm-ko">✗<\/span> Aucune réponse : vérifie que l’appareil visé est dans le même VLAN et le même réseau, ou que <code>ip default-gateway<\/code> est réglée pour un autre réseau.'}
/* explication en français sous le résultat d'une commande de PC */
function why(d,line,out){const t=line.trim().toLowerCase().split(/\s+/),c=t[0],H=ROLES.host,A=H.addr(d);
 const help=k=>` <button class="sm-lnk" data-aide="${k}">Aide<\/button>`;
 if(c==='ping'||c==='tracert'){const dst=ip.n(t[t.length-1]);if(dst==null)return'';
  if(/Reply from/.test(out)&&!/Request timed out/.test(out))return`<span class="sm-ok">✓<\/span> ${c==='ping'?'Les 4 réponses sont revenues':'La destination a répondu'} : les deux appareils communiquent. Avant le 1er écho, le PC a fait une demande <b>ARP<\/b> pour trouver l’adresse MAC de ${ip.s(dst)} (tape <code>arp -a<\/code> pour la voir).`;
  if(/Reply from/.test(out))return`<span class="sm-ok">✓<\/span> Une partie des réponses est revenue : la communication marche, quelques paquets ont été perdus.`;
  if(c==='tracert'&&/Trace complete/.test(out)&&!/timed out/.test(out))return`<span class="sm-ok">✓<\/span> Chemin trouvé.`;
  const p=d.ports.Fa0;if(!p.link)return`<span class="sm-ko">✗<\/span> Le PC n’est relié à rien : ajoute un câble (bouton « Câble »).`+help('cable');
  if(!p.st)return`<span class="sm-ko">✗<\/span> Le câble est branché, mais le port d’en face est éteint (<code>shutdown<\/code> sur le switch) : voyants rouges.`+help('shut');
  if(!A)return`<span class="sm-ko">✗<\/span> Le PC n’a pas d’adresse IP ou de masque valide : onglet « Configuration IP ».`+help('pcip');
  if(!ip.same(dst,A.a,A.p)){if(A.gw==null)return`<span class="sm-ko">✗<\/span> ${ip.s(dst)} n’est pas dans le réseau du PC (${ip.s(ip.net(A.a,A.p))}/${A.p}) et le PC n’a pas de <b>passerelle<\/b> : il ne sait pas à qui confier le paquet. Il faut un routeur (étape 3).`+help('samenet');
   return`<span class="sm-ko">✗<\/span> ${ip.s(dst)} est dans un autre réseau : le PC l’envoie à sa passerelle ${ip.s(A.gw)}. Les routeurs arrivent à l’étape 3 ; vérifie que la passerelle existe et répond.`+help('samenet')}
  const tgt=Object.values(net.devs).find(x=>x.type!=='switch'&&ip.n(x.cfg.ip)===dst)||Object.values(net.devs).find(x=>x.type==='switch'&&Object.values(x.cfg.run.svi).some(s=>ip.n(s.ip)===dst));
  if(!tgt)return`<span class="sm-ko">✗<\/span> Aucun appareil n’a l’adresse ${ip.s(dst)} : la demande ARP « qui a ${ip.s(dst)} ? » est restée sans réponse.`+help('arp');
  if(tgt.type!=='switch'){const TA=H.addr(tgt);if(TA&&!ip.same(A.a,TA.a,TA.p))return`<span class="sm-ko">✗<\/span> ${esc(tgt.name)} a un masque différent (${tgt.cfg.mask}) : pour lui, ${esc(d.name)} est dans un autre réseau, donc il ne lui répond pas directement. Mets le même masque des deux côtés.`+help('mask')}
  const vA=vlanOfHost(d),vB=vlanOfHost(tgt);
  if(vA&&vB&&vA.v!==vB.v)return`<span class="sm-ko">✗<\/span> ${esc(d.name)} est dans le <b>VLAN ${vA.v}<\/b> et ${esc(tgt.name)} dans le <b>VLAN ${vB.v}<\/b> : deux VLAN sont deux réseaux séparés, le switch ne fait pas passer les trames de l’un à l’autre (il faudrait un routeur, étape 3).`+help('access');
  return`<span class="sm-ko">✗<\/span> ${esc(tgt.name)} existe mais ne répond pas. Vérifie : voyants verts, même VLAN des deux côtés, et entre deux switchs un <b>trunk<\/b> qui laisse passer ce VLAN (<code>show interfaces trunk<\/code>).`+help('trunk')}
 if(c==='arp'&&t[1]==='-a')return/No ARP/.test(out)?'La table ARP est vide : fais un ping vers un appareil du réseau, puis recommence.':'Chaque ligne : une adresse IP de ton réseau et l’adresse MAC (physique) qui lui correspond, apprise par ARP.'+help('arp');
 if(c==='ipconfig')return/Media disconnected/.test(out)?'<span class="sm-ko">✗<\/span> « Media disconnected » : aucun câble branché sur la carte réseau.':'';
 return''}
function vlanOfHost(h){if(h.type==='switch')return null;const o=net.peer(h.id,'Fa0');const D=o&&net.devs[o.d];if(!D||D.type!=='switch')return null;if(SW.eff(net,D,o.p)==='trunk')return null;return{v:SW.ifc(D,o.p).av,sw:D,p:o.p}}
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
  <div class="sm-row"><button class="sm-btn sm-go" data-new>＋ Projet vide<\/button><button class="sm-btn" data-ex>＋ Exemple : 2 PC + 1 switch<\/button><button class="sm-btn" data-ex2>＋ Exemple : 2 switchs, 2 VLAN<\/button><label class="sm-btn">⤒ Importer un .json<input type="file" accept=".json,application/json" hidden id="smImp"><\/label><\/div><\/div>`;
 openOv(box);
 $('#smImp').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const d=j.topo||j;if(!Array.isArray(d.devs)||!Array.isArray(d.links))throw 0;
   const bad=d.devs.filter(x=>!TYPES[x.type]).length;const id=newProject((j.nom||f.name.replace(/\.json$/i,'')).slice(0,40),{v:1,devs:d.devs.filter(x=>TYPES[x.type]),links:d.links});closeOv(box);openProject(id);toast('Projet importé'+(bad?` (${bad} appareil(s) inconnu(s) ignoré(s))`:''))}catch(_){toast('Ce fichier n’est pas un projet du simulateur.')}};r.readAsText(f)};
 box.onclick=e=>{const t=e.target,b=k=>t.closest(`[data-${k}]`);
  if(t===box||b('close')){closeOv(box);return}
  if(b('open')){closeOv(box);openProject(b('open').dataset.open)}
  else if(b('new')){closeOv(box);openProject(newProject('Projet '+(Object.keys(ST.p).length+1)))}
  else if(b('ex')){closeOv(box);openProject(newProject('Exemple : 2 PC',starter()))}
  else if(b('ex2')){closeOv(box);openProject(newProject('Exemple : 2 switchs, 2 VLAN',starter2()))}
  else if(b('ren')){const id=b('ren').dataset.ren,P=ST.p[id];const row=b('ren').closest('.sm-prj');row.querySelector('b').outerHTML=`<input class="sm-rn" value="${esc(P.n)}" maxlength="40">`;const i=row.querySelector('.sm-rn');i.focus();i.select();
   const ok=()=>{const v=i.value.trim();if(v){P.n=v;saveST();drawAll()}openProjects()};i.onkeydown=ev=>{if(ev.key==='Enter')ok()};i.onblur=ok}
  else if(b('exp')){const id=b('exp').dataset.exp,P=ST.p[id];const blob=new Blob([JSON.stringify({app:'simulateur-tssr',v:1,nom:P.n,topo:id===ST.cur?net.toJSON():P.d},null,1)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=P.n.replace(/[^\w\- ]+/g,'_')+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  else if(b('rm')){const btn=b('rm'),id=btn.dataset.rm;if(!btn.dataset.sure){btn.dataset.sure=1;btn.textContent='Vraiment ?';return}
   delete ST.p[id];if(ST.cur===id){const k=Object.keys(ST.p)[0]||newProject('Projet 1');openProject(k)}saveST();openProjects()}}}
/* exemple 2 : deux switchs, VLAN 10 et 20 sur chacun, PAS encore de trunk (à faire) */
function starter2(){const n=new Net();const s1=n.add('switch',{id:'sw1',name:'SW1',x:190,y:120}),s2=n.add('switch',{id:'sw2',name:'SW2',x:530,y:120});
 const mk=(id,name,x,y,a)=>n.add('pc',{id,name,x,y,cfg:{ip:a,mask:'255.255.255.0'}});
 mk('pa','PC-A',90,300,'192.168.10.1');mk('pb','PC-B',270,300,'192.168.20.1');mk('pc','PC-C',450,300,'192.168.10.2');mk('pd','PC-D',630,300,'192.168.20.2');
 n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');n.link('pc','Fa0','sw2','Fa0/1');n.link('pd','Fa0','sw2','Fa0/2');n.link('sw1','Gi0/1','sw2','Gi0/1');return n.toJSON()}

/* ---------- aide ---------- */
const GRP=[['Utiliser le simulateur',['cable','pcip']],['Postes : tester et dépanner',['ipconfig','ping','tracert','arp','samenet','mask']],['Switch : les bases',['enable','hostname','shut','save','sipb','mactable']],['VLAN et trunk',['vlan','access','svlan','trunk']],['Routage',['ifip','roas','svi','static','default','sroute','rip','ospf']],['Services',['dhcp','relay']],['Redondance et boucles',['hsrp','stp']]];
function gloDef(term){try{if(typeof gloBuild!=='function')return null;const n=S.aide.norm(term);return gloBuild().find(g=>S.aide.norm(g.t)===n)||null}catch(_){return null}}
function card(e,open){const words=(e.w||[]).map(w=>{const g=gloDef(w);
  return`<li><b>${esc(w)}<\/b> : ${g?esc(g.d)+` <small class="sm-mut">(ton cours${g.s?' · '+esc(String(g.s).slice(0,60)):''})<\/small> <button class="sm-lnk" data-glo="${esc(g.t)}">Glossaire<\/button>`:esc(S.aide.DEF[w]||'')}<\/li>`}).join('');
 return`<details class="sm-card" ${open?'open':''} data-fid="${e.id}"><summary>${esc(e.t)}${e.hc?' <span class="sm-hc">hors cours<\/span>':''}${e.dispo>2?` <span class="sm-soon">simulateur : étape ${e.dispo}<\/span>`:''}<\/summary>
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

/* ---------- horloge : temps réel, animation des trames, messages console ---------- */
function loop(){if(!root||root.closest('[hidden]')||root.hidden){clearInterval(loop.h);running=false;return}
 const ts=performance.now(),dt=Math.min(250,ts-(loop.l||ts));loop.l=ts;net.run(dt*speed);
 const tr=net.trace;for(let i=tr.length-1;i>=0&&tr[i].n>lastN;i--){if(anims.length<60)anims.push({f:tr[i].from.d,t:tr[i].to.d,k:tr[i].f.type,tag:tr[i].f.tag,t0:ts})}
 if(tr.length)lastN=tr[tr.length-1].n;
 const A=$('#smA',svg);if(A&&(anims.length||A.firstChild)){const dur=speed>1?180:450;anims=anims.filter(a=>ts-a.t0<dur);
  A.innerHTML=anims.map(a=>{const F=net.devs[a.f],T=net.devs[a.t];if(!F||!T)return'';const u=(ts-a.t0)/dur,e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,x=F.x+(T.x-F.x)*e,y=F.y+(T.y-F.y)*e;
   const ring=a.tag!=null?`<circle class="sm-pk tag" cx="${x}" cy="${y}" r="10"/>`:'';
   return ring+(a.k==='arp'?`<rect class="sm-pk arp" x="${x-6}" y="${y-6}" width="12" height="12" rx="3"/>`:`<circle class="sm-pk icmp" cx="${x}" cy="${y}" r="6.5"/>`)}).join('')}
 if(W.id&&TERM[W.id]&&TERM[W.id].flush)TERM[W.id].flush();
 if(!loop.b||ts-loop.b>250){loop.b=ts;drawBar();
  /* voyants des nœuds et liens : redessinés si un état a changé (ex. trunk négocié) */
  const sig=net.links.map(l=>net.linkUp(l)?1:0).join('')+Object.values(net.devs).map(d=>d.type==='switch'?Object.keys(d.ports).map(p=>d.ports[p].link?SW.eff(net,d,p)[0]:'').join(''):'').join('');
  if(sig!==loop.sig){loop.sig=sig;drawLinks();drawDevs()}}}
function startLoop(){if(running)return;running=true;loop.l=0;loop.h=setInterval(loop,40)}

/* ---------- styles (préfixe sm-) ---------- */
const css=document.createElement('style');css.textContent=`
#simu{--dv-pc:var(--fg);--dv-laptop:var(--fg);--dv-server:var(--fg);--dv-switch:var(--fg);--sm-r:16px;--sm-ok:#3fb950;--sm-ko:#f85149;--sm-glass:color-mix(in srgb,var(--surface) 82%,transparent);display:flex;flex-direction:column;gap:10px}
:root[data-look="warm"] #simu{--dv-pc:#5b9cf5;--dv-laptop:#8b8ff7;--dv-server:#b48af5;--dv-switch:#2fb6a3}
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
#simu .sm-dock button{flex:1 0 auto;min-width:62px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 6px 6px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--fg);font:500 12px var(--f-ui);cursor:pointer;touch-action:manipulation;transition:transform .12s,border-color .15s,background .15s}
#simu .sm-dock button:hover{border-color:var(--muted)}#simu .sm-dock button:active{transform:scale(.96)}
#simu .sm-dock button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
#simu .sm-dock .sep{flex:0 0 1px;min-width:1px;padding:0;border:0;background:var(--line);margin:6px 2px}
#simu .sm-dock .em{font-size:20px;line-height:24px}
@media (max-width:420px){#simu .sm-dock button{flex:1 1 0;min-width:0;padding:6px 1px;font-size:11px}#simu .sm-top .lbl{display:none}#simu .sm-proj{max-width:34vw}#simu .sm-top{gap:2px}#simu .sm-top button{padding:6px 9px}}
#simu .sm-ico .b{fill:none;stroke:currentColor;stroke-width:2}#simu .sm-ico .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.7}#simu .sm-ico .l{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-ico.t-pc,#simu .sm-chip.t-pc{color:var(--dv-pc)}#simu .sm-ico.t-laptop,#simu .sm-chip.t-laptop{color:var(--dv-laptop)}#simu .sm-ico.t-server,#simu .sm-chip.t-server{color:var(--dv-server)}#simu .sm-ico.t-switch,#simu .sm-chip.t-switch{color:var(--dv-switch)}
#simu .sm-dock button.on .sm-ico{color:inherit}
#simu .sm-stage{position:relative;height:max(380px,calc(100dvh - 250px));border:1px solid var(--line);border-radius:20px;background:radial-gradient(120% 90% at 50% 0%,color-mix(in srgb,var(--surface) 70%,transparent),var(--sunk) 70%);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
#simu .sm-stage.grab{cursor:grabbing}
#simu .sm-stage svg{width:100%;height:100%;display:block}
#simu .sm-gd{fill:var(--muted);opacity:.22}
#simu .sm-dev{cursor:pointer;--dv:var(--fg)}#simu .sm-dev .hit{fill:transparent}
#simu .sm-dev.t-pc{--dv:var(--dv-pc)}#simu .sm-dev.t-laptop{--dv:var(--dv-laptop)}#simu .sm-dev.t-server{--dv:var(--dv-server)}#simu .sm-dev.t-switch{--dv:var(--dv-switch)}
#simu .sm-dev .tile{fill:var(--surface);stroke:var(--dv);stroke-opacity:.45;stroke-width:1.5;filter:drop-shadow(0 4px 10px rgba(0,0,0,.25));transition:stroke-opacity .15s}
#simu .sm-dev:hover .tile{stroke-opacity:.9}
#simu .sm-dev .ic{color:var(--dv)}#simu .sm-dev .b{fill:none;stroke:currentColor;stroke-width:2.2}#simu .sm-dev .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.6}#simu .sm-dev .l{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-dev .dot{fill:var(--line);stroke:var(--surface);stroke-width:2}#simu .sm-dev .dot.on{fill:var(--sm-ok);filter:drop-shadow(0 0 4px var(--sm-ok))}
#simu .sm-dev.sel .tile{stroke-opacity:1;stroke-width:2.5;stroke-dasharray:6 4}
#simu .sm-dev .pill{fill:var(--surface);stroke:var(--line)}
#simu .sm-dl{font:600 12.5px var(--f-ui);fill:var(--fg)}
#simu .sm-sub{font:11px var(--f-mono);fill:var(--muted)}#simu .sm-sub.no{font-style:italic;opacity:.7}
#simu .sm-link .w{stroke:var(--muted);stroke-opacity:.75;stroke-width:2.5;stroke-linecap:round}
#simu .sm-link.down .w{stroke:var(--sm-ko);stroke-opacity:.8;stroke-dasharray:7 6}
#simu .sm-link.trunk .tw{stroke:var(--dv-switch);stroke-opacity:.3;stroke-width:8;stroke-linecap:round}
#simu .sm-link.trunk .w{stroke:var(--dv-switch);stroke-opacity:.95;stroke-width:3}
#simu .sm-link .hit{stroke:transparent;stroke-width:22;cursor:pointer}
#simu .sm-link .led{stroke:var(--sunk);stroke-width:2}#simu .sm-link.up .led{fill:var(--sm-ok);filter:drop-shadow(0 0 3px var(--sm-ok))}#simu .sm-link.down .led{fill:var(--sm-ko);filter:drop-shadow(0 0 3px var(--sm-ko))}
#simu .sm-pl{font:10.5px var(--f-mono);fill:var(--muted);paint-order:stroke;stroke:var(--sunk);stroke-width:4px;stroke-linejoin:round}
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
#simu .sm-in input{flex:1;min-width:0;background:none;border:0;color:#fff;font:16px var(--f-mono);outline:none;caret-color:#7ee787}
@media (max-width:759px){#simu .sm-tnote{display:none}#simu .sm-out{font-size:12.5px}}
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
function render(){root=document.getElementById('simu');if(!root)return;
 if(!root.dataset.ok){root.dataset.ok=1;document.head.appendChild(css);
  root.innerHTML=`<div class="sm-top"><button class="sm-proj" id="smProj" title="Mes projets">📁 <span id="smPname">Projet<\/span> ▾<\/button>
   <button id="smUndo" class="sm-ibtn" title="Annuler" aria-label="Annuler">↶<\/button><button id="smRedo" class="sm-ibtn" title="Rétablir" aria-label="Rétablir">↷<\/button>
   <button id="smSpeed" title="Vitesse du temps simulé">⏩ <span class="lbl">Vitesse<\/span> ×1<\/button><span class="sm-sp"><\/span><button id="smHelpB" class="sm-help">❓ Aide<\/button><\/div>
  <div class="sm-dock">${['pc','laptop','server','switch'].map(t=>`<button data-add="${t}" title="Ajouter : ${TYPES[t].nom}">${svgIcon(t,28)}${TYPES[t].nom}<\/button>`).join('')}<span class="sep"><\/span>
   <button data-mode="cable" title="Relier deux appareils"><span class="em">🔌<\/span>Câble<\/button><button data-mode="delete" title="Supprimer"><span class="em">🗑<\/span>Supprimer<\/button><\/div>
  <div class="sm-stage"><svg id="smSvg" aria-label="Carte du réseau"><defs><pattern id="smGrid" width="28" height="28" patternUnits="userSpaceOnUse"><circle class="sm-gd" cx="1.5" cy="1.5" r="1.5"/><\/pattern><\/defs>
   <g id="smVP"><rect x="-6000" y="-6000" width="12000" height="12000" fill="url(#smGrid)"/><g id="smL"><\/g><g id="smA"><\/g><g id="smD"><\/g><\/g><\/svg>
   <div class="sm-empty" id="smEmpty" hidden>Carte vide.<br>Ajoute un PC et un switch avec la barre du haut,<br>ou ouvre 📁 → un exemple.<\/div>
   <div class="sm-tip" id="smTip" hidden><span><\/span><button class="sm-x" id="smTipX" aria-label="Arrêter">✕<\/button><\/div>
   <div class="sm-legend"><span><i style="background:var(--sm-ok)"><\/i>actif<\/span><span><i style="background:var(--sm-ko)"><\/i>coupé<\/span><span><i style="background:#58a6ff"><\/i>ICMP<\/span><span><i style="background:#f0b429;border-radius:2px"><\/i>ARP<\/span><\/div>
   <div class="sm-zoom"><button id="smZin" aria-label="Zoomer">＋<\/button><button id="smZout" aria-label="Dézoomer">－<\/button><button id="smFit" aria-label="Tout voir">⤢<\/button><\/div><\/div>
  <div class="sm-stat" id="smStat"><\/div>
  <p class="sm-foot-note">Simulateur original (moteur et dessins faits pour cette appli). Étapes faites : 1 postes, câbles, ping · 2 terminal du switch, VLAN, trunks. À venir : routeurs, OSPF/DHCP, HSRP/STP et mode pas à pas, labs corrigés, correction de ton travail Packet Tracer.<\/p>
  <div class="sm-ov" id="smWin" hidden><\/div><div class="sm-ov" id="smPick" hidden><\/div><div class="sm-ov" id="smHelp" hidden><\/div><div class="sm-toast" id="smToast" hidden><\/div>`;
  svg=$('#smSvg',root);vp=$('#smVP',svg);
  root.addEventListener('click',e=>{const t=e.target;
   const a=t.closest('[data-add]');if(a){setMode('select');addDev(a.dataset.add);return}
   const m=t.closest('.sm-dock [data-mode]');if(m){setMode(mode===m.dataset.mode?'select':m.dataset.mode);return}
   if(t.closest('#smTipX'))setMode('select');else if(t.closest('#smUndo'))undo();else if(t.closest('#smRedo'))redo();
   else if(t.closest('#smProj'))openProjects();else if(t.closest('#smHelpB'))openHelp();
   else if(t.closest('#smSpeed')){speed=speed===1?10:1;$('#smSpeed').innerHTML=`⏩ <span class="lbl">Vitesse<\/span> ×${speed}`;toast(speed>1?'Temps simulé 10 fois plus rapide (ping, tracert…).':'Temps simulé à vitesse normale.')}
   else if(t.closest('#smZin')||t.closest('#smZout')){const r=$('.sm-stage',root).getBoundingClientRect();zoomAt(t.closest('#smZin')?1.25:.8,r.width/2,r.height/2)}
   else if(t.closest('#smFit'))fit()});
  document.addEventListener('keydown',e=>{if(root.closest('[hidden]')||root.hidden)return;const tg=e.target;if(tg&&/INPUT|TEXTAREA/.test(tg.tagName))return;
   if(e.key==='Escape'){if(!$('#smHelp').hidden)closeOv($('#smHelp'));else if(!$('#smPick').hidden)closeOv($('#smPick'));else if(W.id)closeWin();else setMode('select')}
   else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}});
  wire();
  if(!ST.cur||!ST.p[ST.cur]){const k=Object.keys(ST.p);ST.cur=k[0]||newProject('Mon premier réseau',starter())}
  openProject(ST.cur)}
 else{drawAll()}
 startLoop()}
window.SIMU_RENDER=render;
window.SIMU_UI={get net(){return net},openProject,newProject,starter2,addDev,commit,undo,redo,openHelp,openDev,setMode,fit,ST:()=>ST,term:id=>TERM[id]};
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
 const t0=Date.now();cmd(N,'a','ping 10.0.0.9',4000);ok('boucle entre switchs : le moteur ne se bloque pas',Date.now()-t0<3000&&N.loop===true);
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
  const lan2=()=>{const N=new Net();N.add('switch',{id:'sw',name:'Switch'});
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
 }
 return R}
G.SIMU_TESTS=()=>{const R=run(G.SIMU);return{pass:R.filter(x=>x.ok).length,fail:R.filter(x=>!x.ok)}};
if(typeof module!=='undefined'&&require.main===module){const p=require('path');require(p.join(__dirname,'..','simu','engine.js'));require(p.join(__dirname,'..','simu','ios.js'));require(p.join(__dirname,'..','simu','aide.js'));
 const R=run(G.SIMU);R.forEach(x=>console.log((x.ok?'✓ ':'✗ ')+x.n+(x.ok?'':' → '+x.info)));const f=R.filter(x=>!x.ok).length;console.log(`${R.length-f}/${R.length} OK`);process.exit(f?1:0)}
})(typeof window!=='undefined'?window:globalThis);

/*SIMU_FIN*/
