/* Simulateur réseau — moteur (code original, aucun élément de Packet Tracer).
   Les trames circulent vraiment : chaque envoi est un événement daté sur une horloge virtuelle (ms),
   livré à l'autre bout du câble ; les switchs apprennent les adresses MAC, les postes font ARP puis ICMP.
   Découpage : ip (adresses) · Sched (horloge) · Net (topologie, câbles, livraison) · L2 (switch) · Host (IP, ARP, ICMP) · Cmd (invite des PC).
   Ouvert pour la suite : routeurs, VLAN, STP, DHCP, OSPF… s'ajoutent comme de nouveaux « rôles » d'appareil. */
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

/* ---------- horloge virtuelle et file d'événements ---------- */
class Sched{
 constructor(){this.t=0;this.q=[];this.seq=0;this.count=0}
 at(dt,fn){const e={t:this.t+Math.max(0,dt),s:this.seq++,fn};let lo=0,hi=this.q.length;while(lo<hi){const m=(lo+hi)>>1;const x=this.q[m];if(x.t<e.t||(x.t===e.t&&x.s<e.s))lo=m+1;else hi=m}this.q.splice(lo,0,e);return e}
 cancel(e){const i=this.q.indexOf(e);if(i>=0)this.q.splice(i,1)}
 /* avance l'horloge de ms (ou jusqu'à ce qu'il n'y ait plus rien si ms est omis) ; garde-fou contre les tempêtes */
 run(ms,cap=200000){const end=ms==null?Infinity:this.t+ms;let n=0;while(this.q.length&&this.q[0].t<=end){const e=this.q.shift();this.t=e.t;e.fn();if(++n>cap){this.q.length=0;return false}}if(end!==Infinity)this.t=end;this.count+=n;return true}
}

/* ---------- appareils : types et ports ---------- */
const range=(pre,a,b)=>{const r=[];for(let i=a;i<=b;i++)r.push(pre+i);return r};
const TYPES={
 pc:{nom:'PC',ports:['Fa0'],role:'host',pre:'PC'},
 laptop:{nom:'Portable',ports:['Fa0'],role:'host',pre:'Portable'},
 server:{nom:'Serveur',ports:['Fa0'],role:'host',pre:'Serveur'},
 switch:{nom:'Switch',ports:[...range('Fa0/',1,24),'Gi0/1','Gi0/2'],role:'switch',pre:'Switch'}
};
S.TYPES=TYPES;
const LONG={Fa:'FastEthernet',Gi:'GigabitEthernet'};
S.portLong=p=>p.replace(/^(Fa|Gi)/,m=>LONG[m]);

/* adresse MAC stable, tirée de l'identifiant de l'appareil et du numéro de port (format Cisco xxxx.xxxx.xxxx) */
function macOf(id,i){let h=2166136261;const s=id+':'+i;for(let k=0;k<s.length;k++){h^=s.charCodeAt(k);h=Math.imul(h,16777619)>>>0}
 const hex=('00e0'+h.toString(16).padStart(8,'0')).slice(0,12);return hex.slice(0,4)+'.'+hex.slice(4,8)+'.'+hex.slice(8,12)}
S.macWin=m=>m.replace(/\./g,'').toUpperCase().match(/../g).join('-');
const BC='ffff.ffff.ffff';

/* ---------- le réseau ---------- */
class Net{
 constructor(){this.sch=new Sched();this.devs={};this.links=[];this.trace=[];this.ev=[];this.lid=0;this.tn=0}
 get t(){return this.sch.t}
 /* journal des événements (pour la ligne de temps et l'aide au diagnostic) */
 log(proto,dev,msg){this.ev.push({t:this.t,proto,dev,msg});if(this.ev.length>3000)this.ev.splice(0,1000)}
 add(type,o={}){const T=TYPES[type];if(!T)throw new Error('type inconnu '+type);const id=o.id||(type+'-'+Math.random().toString(36).slice(2,8));
  const d={id,type,name:o.name||id,x:o.x||0,y:o.y||0,cfg:o.cfg||{},ports:{}};
  T.ports.forEach((p,i)=>{d.ports[p]={name:p,mac:macOf(id,i),link:null,up:true}});
  this.devs[id]=d;roleInit(this,d);return d}
 remove(id){this.links.filter(l=>l.a.d===id||l.b.d===id).forEach(l=>this.unlink(l.id));delete this.devs[id]}
 link(a,pa,b,pb,o={}){const A=this.devs[a],B=this.devs[b];if(!A||!B||a===b)return null;if(!A.ports[pa]||!B.ports[pb])return null;if(A.ports[pa].link||B.ports[pb].link)return null;
  const l={id:o.id||'L'+(++this.lid),a:{d:a,p:pa},b:{d:b,p:pb}};this.links.push(l);A.ports[pa].link=l.id;B.ports[pb].link=l.id;
  this.log('lien',a,`Câble ${A.name} ${pa} ↔ ${B.name} ${pb}`);return l}
 unlink(lid){const i=this.links.findIndex(l=>l.id===lid);if(i<0)return;const l=this.links[i];this.links.splice(i,1);
  const A=this.devs[l.a.d],B=this.devs[l.b.d];if(A)A.ports[l.a.p].link=null;if(B)B.ports[l.b.p].link=null;
  [A,B].forEach(d=>d&&d.role.down&&d.role.down(d))}
 linkOf(d,p){const id=this.devs[d]&&this.devs[d].ports[p].link;return id?this.links.find(l=>l.id===id):null}
 peer(d,p){const l=this.linkOf(d,p);if(!l)return null;return l.a.d===d&&l.a.p===p?l.b:l.a}
 /* un lien est actif si ses deux ports sont allumés (les ports éteints arrivent avec le terminal des switchs) */
 linkUp(l){const A=this.devs[l.a.d],B=this.devs[l.b.d];return!!(A&&B&&A.ports[l.a.p].up&&B.ports[l.b.p].up)}
 /* envoi d'une trame : livrée 0,05 ms plus tard à l'autre bout ; hops = garde-fou contre les boucles (sans STP) */
 send(d,p,f){const l=this.linkOf(d,p);if(!l||!this.linkUp(l))return false;const o=l.a.d===d&&l.a.p===p?l.b:l.a;
  f=Object.assign({},f,{hops:(f.hops||0)+1});if(f.hops>64){this.log('boucle',d,'Trame abandonnée : elle a traversé plus de 64 équipements (boucle entre switchs ?)');this.loop=true;return false}
  this.trace.push({n:++this.tn,t:this.t,from:{d,p},to:o,f});if(this.trace.length>4000)this.trace.splice(0,2000);
  this.sch.at(0.05,()=>{const D=this.devs[o.d];if(D&&D.ports[o.p].up)D.role.rx(this,D,o.p,f)});return true}
 run(ms){return this.sch.run(ms)}
 /* enregistrement / chargement (l'état dynamique — tables ARP, MAC — repart de zéro, comme après un redémarrage) */
 toJSON(){return{v:1,devs:Object.values(this.devs).map(d=>({id:d.id,type:d.type,name:d.name,x:Math.round(d.x),y:Math.round(d.y),cfg:d.cfg})),links:this.links.map(l=>({id:l.id,a:[l.a.d,l.a.p],b:[l.b.d,l.b.p]}))}}
 static from(j){const n=new Net();(j&&j.devs||[]).forEach(d=>{if(TYPES[d.type])n.add(d.type,d)});(j&&j.links||[]).forEach(l=>{const r=n.link(l.a[0],l.a[1],l.b[0],l.b[1],{id:l.id});if(r){const k=+String(l.id).replace(/\D/g,'');if(k>n.lid)n.lid=k}});return n}
}
S.Net=Net;

/* ---------- rôles ---------- */
function roleInit(net,d){d.role=ROLES[TYPES[d.type].role];d.role.init(net,d)}
const ROLES={};

/* switch de niveau 2 : apprentissage des MAC, transfert, inondation (tous les ports dans le VLAN 1 à ce stade) */
ROLES.switch={
 AGE:300000,
 init(net,d){d.mac={}},
 down(d){/* un câble retiré : on oublie les adresses apprises sur ce port */for(const m in d.mac){const p=d.mac[m].port;if(!d.ports[p].link)delete d.mac[m]}},
 rx(net,d,inp,f){const now=net.t;
  if(f.src!==BC){const old=d.mac[f.src];if(!old||old.port!==inp)net.log('mac',d.id,`${d.name} apprend ${f.src} sur ${inp}`);d.mac[f.src]={port:inp,t:now}}
  for(const m in d.mac)if(now-d.mac[m].t>this.AGE)delete d.mac[m];
  const e=f.dst!==BC&&d.mac[f.dst];
  if(e){if(e.port!==inp)net.send(d.id,e.port,f);return}
  if(f.dst!==BC)net.log('flood',d.id,`${d.name} ne connaît pas ${f.dst} : il inonde la trame sur tous ses ports actifs`);
  for(const p in d.ports)if(p!==inp&&d.ports[p].link)net.send(d.id,p,f)},
 table(d,now){return Object.entries(d.mac).filter(([,e])=>now-e.t<=this.AGE).map(([mac,e])=>({mac,port:e.port,vlan:1}))}
};

/* poste (PC, portable, serveur) : IPv4, ARP, ICMP */
ROLES.host={
 ARP_AGE:120000,
 init(net,d){d.arp={};d.wait=[];d.icmpWait={};const c=d.cfg;c.ip=c.ip||'';c.mask=c.mask||'';c.gw=c.gw||'';c.dns=c.dns||''},
 down(d){},
 addr(d){const a=ip.n(d.cfg.ip),p=ip.maskP(d.cfg.mask);return a!=null&&p!=null?{a,p,gw:ip.n(d.cfg.gw)}:null},
 port(d){return Object.keys(d.ports)[0]},
 rx(net,d,inp,f){const me=d.ports[inp].mac;if(f.dst!==me&&f.dst!==BC)return;const A=this.addr(d);
  if(f.type==='arp'){const a=f.arp;if(!A)return;
   if(a.tip===A.a||a.op===2)this.learn(net,d,a.sip,a.smac);
   if(a.op===1&&a.tip===A.a){net.log('arp',d.id,`${d.name} répond : ${ip.s(A.a)} est à ${me}`);
    net.send(d.id,inp,{src:me,dst:a.smac,type:'arp',arp:{op:2,sip:A.a,smac:me,tip:a.sip,tmac:a.smac}})}
   return}
  if(f.type==='ip'&&A){const P=f.ip;if(P.dst!==A.a&&P.dst!==ip.bcast(A.a,A.p))return;
   if(P.proto==='icmp'){const c=P.icmp;
    if(c.type===8){net.log('icmp',d.id,`${d.name} répond au ping de ${ip.s(P.src)}`);this.sendIp(net,d,{dst:P.src,proto:'icmp',ttl:128,icmp:{type:0,id:c.id,seq:c.seq}})}
    else{const k=c.id+':'+c.seq,w=d.icmpWait[k];if(w){delete d.icmpWait[k];net.sch.cancel(w.to);w.cb({type:c.type,from:P.src,ttl:P.ttl,rtt:net.t-w.t0})}}}}},
 learn(net,d,ipn,mac){const known=d.arp[ipn];if(!known||known.mac!==mac)net.log('arp',d.id,`${d.name} note dans sa table ARP : ${ip.s(ipn)} → ${mac}`);d.arp[ipn]={mac,t:net.t};
  const go=d.wait.filter(w=>w.nh===ipn);d.wait=d.wait.filter(w=>w.nh!==ipn);go.forEach(w=>{net.sch.cancel(w.to);this.emit(net,d,mac,w.pkt)})},
 emit(net,d,mac,pkt){const p=this.port(d);net.send(d.id,p,{src:d.ports[p].mac,dst:mac,type:'ip',ip:pkt})},
 /* envoi d'un paquet IP : même réseau → directement ; sinon → la passerelle. Retourne un motif d'échec ou null. */
 sendIp(net,d,o){const A=this.addr(d);if(!A)return'noip';const p=this.port(d);if(!d.ports[p].link)return'nolink';
  const pkt={src:A.a,dst:o.dst,ttl:o.ttl||128,proto:o.proto,icmp:o.icmp};
  let nh=o.dst;if(o.dst===ip.bcast(A.a,A.p)){this.emit(net,d,BC,pkt);return null}
  if(!ip.same(o.dst,A.a,A.p)){if(A.gw==null)return'nogw';nh=A.gw}
  for(const k in d.arp)if(net.t-d.arp[k].t>this.ARP_AGE)delete d.arp[k];
  const e=d.arp[nh];if(e){this.emit(net,d,e.mac,pkt);return null}
  const pend=d.wait.some(w=>w.nh===nh);const w={nh,pkt};w.to=net.sch.at(1000,()=>{d.wait=d.wait.filter(x=>x!==w);net.log('arp',d.id,`${d.name} : pas de réponse ARP pour ${ip.s(nh)}`)});d.wait.push(w);
  if(!pend){net.log('arp',d.id,`${d.name} demande à tout le réseau : qui a ${ip.s(nh)} ?`);
   net.send(d.id,p,{src:d.ports[p].mac,dst:BC,type:'arp',arp:{op:1,sip:A.a,smac:d.ports[p].mac,tip:nh,tmac:'0000.0000.0000'}})}
  return null},
 /* un écho ICMP ; cb({type, from, ttl, rtt}) ou cb(null) si rien au bout de timeout ms */
 echo(net,d,dst,ttl,cb,timeout=1000){const id=(d._id=(d._id||0)+1),k=id+':1';const t0=net.t;
  const A=this.addr(d);if(A&&dst===A.a){net.sch.at(0,()=>cb({type:0,from:dst,ttl:128,rtt:0}));return null}
  const r=this.sendIp(net,d,{dst,proto:'icmp',ttl,icmp:{type:8,id,seq:1}});if(r){net.sch.at(0,()=>cb({fail:r}));return r}
  d.icmpWait[k]={t0,cb,to:net.sch.at(timeout,()=>{delete d.icmpWait[k];cb(null)})};return null}
};

/* ---------- invite de commandes des PC (sorties en anglais, comme sous Windows) ---------- */
const Cmd={
 /* run(net, d, ligne, out) : out(texte) est appelé au fil du temps virtuel ; renvoie une promesse-like {done(fn)} */
 run(net,d,line,out,end){const t=line.trim().split(/\s+/),c=(t[0]||'').toLowerCase(),H=ROLES.host;const fin=()=>end&&end();
  if(!c){fin();return}
  if(c==='ipconfig'){out(this.ipconfig(net,d,(t[1]||'').toLowerCase()));fin();return}
  if(c==='arp'){const o=(t[1]||'').toLowerCase();
   if(o==='-a'||o==='/a'){const A=H.addr(d);const L=Object.entries(d.arp).filter(([,e])=>net.t-e.t<=H.ARP_AGE);
    out(!A||!L.length?'No ARP Entries Found.':`\nInterface: ${ip.s(A.a)} --- 0x2\n  Internet Address      Physical Address      Type\n`+L.map(([k,e])=>`  ${ip.s(+k).padEnd(22)}${S.macWin(e.mac).toLowerCase().padEnd(22)}dynamic`).join('\n'));fin();return}
   if(o==='-d'||o==='/d'){d.arp={};out('');fin();return}
   out('Usage: arp -a  (display the ARP table)  |  arp -d  (delete the ARP table)');fin();return}
  if(c==='ping'){const dst=ip.n(t[t.length-1]);if(t.length<2||dst==null){out(t.length<2?'Usage: ping <IP address>':`Ping request could not find host ${t[t.length-1]}. Please check the name and try again.`);fin();return}
   const A=H.addr(d);out(`\nPinging ${ip.s(dst)} with 32 bytes of data:\n`);let i=0,ok=0,rt=[];
   const one=()=>{H.echo(net,d,dst,128,r=>{
     if(r&&r.fail){out(r.fail==='nolink'?'PING: transmit failed. General failure.':r.fail==='noip'?'PING: transmit failed. General failure.':'PING: transmit failed. General failure.');}
     else if(r&&r.type===0){ok++;rt.push(Math.round(r.rtt));out(`Reply from ${ip.s(r.from)}: bytes=32 time${r.rtt<1?'<1':'='+r.rtt}ms TTL=${r.ttl}`)}
     else out('Request timed out.');
     if(++i<4)net.sch.at(r&&!r.fail&&r.type===0?1000-Math.min(999,r.rtt):(r&&r.fail?1000:0),one);
     else{const lost=4-ok;out(`\nPing statistics for ${ip.s(dst)}:\n    Packets: Sent = 4, Received = ${ok}, Lost = ${lost} (${lost*25}% loss),`+(ok?`\nApproximate round trip times in milli-seconds:\n    Minimum = ${Math.min(...rt)}ms, Maximum = ${Math.max(...rt)}ms, Average = ${Math.round(rt.reduce((a,b)=>a+b,0)/ok)}ms`:''));fin()}})};
   void A;one();return}
  if(c==='tracert'){const dst=ip.n(t[t.length-1]);if(t.length<2||dst==null){out('Usage: tracert <IP address>');fin();return}
   out(`\nTracing route to ${ip.s(dst)} over a maximum of 30 hops:\n`);let ttl=1;
   const hop=()=>{const res=[];const probe=k=>{H.echo(net,d,dst,ttl,r=>{res.push(r);if(k<2)probe(k+1);else{
      const from=(res.find(x=>x&&!x.fail)||{}).from;const col=res.map(x=>x&&!x.fail?((x.rtt<1?'<1':x.rtt)+' ms').padStart(6)+'   ':'     *   ').join('');
      out(`  ${String(ttl).padStart(2)}${col.padEnd(27)} ${from!=null?ip.s(from):'Request timed out.'}`);
      if(from===dst||ttl>=30||res.every(x=>x&&x.fail)){out('\nTrace complete.');fin()}else{ttl++;hop()}}},1000)};probe(0)};hop();return}
  if(c==='help'||c==='?'){out('Commands: ipconfig, ipconfig /all, ping <IP>, tracert <IP>, arp -a, arp -d, cls');fin();return}
  if(c==='cls'){out('\f');fin();return}
  out(`'${t[0]}' is not recognized as an internal or external command,\noperable program or batch file.`);fin()},
 ipconfig(net,d,opt){const c=d.cfg,A=ROLES.host.addr(d),p=ROLES.host.port(d),linked=!!d.ports[p].link;
  if(opt&&opt!=='/all')return opt==='/release'||opt==='/renew'?'The operation failed as no adapter is in the state permissible for this operation.\n(DHCP arrive à l’étape 4 du simulateur.)':`Error: unrecognized or incomplete command line.\n\nUSAGE:\n    ipconfig [/all | /release | /renew]`;
  const L=['','Windows IP Configuration',''];
  if(opt==='/all')L.push(`   Host Name . . . . . . . . . . . . : ${d.name}`,'');
  L.push('','Ethernet adapter Ethernet:','');
  if(!linked){L.push('   Media State . . . . . . . . . . . : Media disconnected','   Connection-specific DNS Suffix  . :');if(opt==='/all')L.push(`   Physical Address. . . . . . . . . : ${S.macWin(d.ports[p].mac)}`);return L.join('\n')}
  L.push('   Connection-specific DNS Suffix  . :');
  if(opt==='/all')L.push(`   Description . . . . . . . . . . . : Ethernet adapter`,`   Physical Address. . . . . . . . . : ${S.macWin(d.ports[p].mac)}`,'   DHCP Enabled. . . . . . . . . . . : No');
  L.push(`   IPv4 Address. . . . . . . . . . . : ${A?ip.s(A.a):'0.0.0.0'}`,`   Subnet Mask . . . . . . . . . . . : ${A?ip.s(ip.pMask(A.p)):'0.0.0.0'}`,`   Default Gateway . . . . . . . . . : ${c.gw&&ip.n(c.gw)!=null?c.gw:''}`);
  if(opt==='/all')L.push(`   DNS Servers . . . . . . . . . . . : ${c.dns||''}`);
  return L.join('\n')}
};
S.Cmd=Cmd;S.ROLES=ROLES;S.BC=BC;
if(typeof module!=='undefined')module.exports=S;
})(typeof window!=='undefined'?window:globalThis);
