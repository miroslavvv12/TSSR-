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
