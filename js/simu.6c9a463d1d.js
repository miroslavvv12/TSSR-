
/* Simulateur réseau (outils/simu/ : engine.js, aide.js, ui.js ; tests outils/tests/test_simu.js). Injecté par build_entrainement.py. */
/*SIMU_DEBUT*/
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

/* Simulateur réseau — interface : carte (SVG), appareils, câbles, fenêtres PC/switch, projets, aide.
   Rendu dans <section id="simu"> au premier affichage (tab('simu') → SIMU_RENDER()).
   État : localStorage 'tssr-simu' = {cur: id du projet ouvert, p:{id:{n: nom, t: date, d: topologie (Net.toJSON)}}}. */
(function(){
if(typeof document==='undefined')return;
const S=window.SIMU;if(!S)return;
const {Net,ip,Cmd,ROLES,TYPES}=S;
const KEY='tssr-simu';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.p=ST.p||{};
const saveST=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){toast('Stockage plein : exporte tes projets en .json puis supprimes-en.')}};

/* ---------- icônes originales (centrées sur 0,0) ---------- */
const ICON={
 pc:'<rect class="b" x="-20" y="-20" width="40" height="28" rx="3"/><rect class="s" x="-16" y="-16" width="32" height="20" rx="1"/><path class="b" d="M-5 8h10l3 7h-16z"/><path class="l" d="M-12 15h24"/>',
 laptop:'<rect class="b" x="-17" y="-19" width="34" height="23" rx="2"/><rect class="s" x="-14" y="-16" width="28" height="17" rx="1"/><path class="b" d="M-24 5h48l-5 8h-38z"/>',
 server:'<rect class="b" x="-13" y="-21" width="26" height="40" rx="3"/><path class="l" d="M-8 -13h16M-8 -7h16M-8 -1h16"/><circle class="s" cx="0" cy="11" r="3"/>',
 switch:'<rect class="b" x="-27" y="-12" width="54" height="24" rx="4"/><path class="l" d="M-15 -4h24m-5 -4l5 4l-5 4M15 4h-24m5 -4l-5 4l5 4"/>'
};
const svgIcon=(t,sz=28)=>`<svg viewBox="-28 -24 56 46" width="${sz}" height="${Math.round(sz*46/56)}" class="sm-ico" aria-hidden="true">${ICON[t]}<\/svg>`;

/* ---------- état de l'interface ---------- */
let net=null,root=null,svg=null,vp=null;
const V={tx:0,ty:0,k:1};
let mode='select',cab=null,hist=[],hpos=-1,speed=1,running=false,lastN=0,anims=[];
const TERM={};
const W={id:null,tab:null};

function toast(m){let t=$('#smToast');if(!t)return;t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,3200)}

/* ---------- projets ---------- */
function starter(){const n=new Net();
 const sw=n.add('switch',{id:'sw1',name:'Switch1',x:300,y:120});
 const a=n.add('pc',{id:'pc1',name:'PC1',x:170,y:280,cfg:{ip:'192.168.1.1',mask:'255.255.255.0'}});
 const b=n.add('pc',{id:'pc2',name:'PC2',x:430,y:280,cfg:{ip:'192.168.1.2',mask:'255.255.255.0'}});
 n.link(a.id,'Fa0',sw.id,'Fa0/1');n.link(b.id,'Fa0',sw.id,'Fa0/2');return n.toJSON()}
function newProject(name,data){const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);ST.p[id]={n:name,t:Date.now(),d:data||{v:1,devs:[],links:[]}};ST.cur=id;saveST();return id}
function openProject(id){ST.cur=id;saveST();net=Net.from(ST.p[id].d);hist=[JSON.stringify(net.toJSON())];hpos=0;lastN=0;anims=[];W.id=null;closeWin();for(const k in TERM)delete TERM[k];drawAll();fit()}
function persist(){const P=ST.p[ST.cur];if(!P)return;P.d=net.toJSON();P.t=Date.now();saveST()}

/* ---------- annuler / rétablir ---------- */
function commit(){const s=JSON.stringify(net.toJSON());if(s===hist[hpos]){drawAll();return}
 hist=hist.slice(0,hpos+1);hist.push(s);if(hist.length>51)hist.shift();hpos=hist.length-1;persist();drawAll()}
function restore(s){const keep=net;net=Net.from(JSON.parse(s));
 /* les tables ARP / MAC des appareils inchangés sont gardées */
 for(const id in net.devs){const o=keep.devs[id],d=net.devs[id];if(o&&o.type===d.type){if(o.arp)d.arp=o.arp;if(o.mac)d.mac=o.mac}}
 persist();if(W.id&&!net.devs[W.id])closeWin();drawAll();if(W.id)drawWin()}
function undo(){if(hpos>0){hpos--;restore(hist[hpos]);toast('Action annulée')}}
function redo(){if(hpos<hist.length-1){hpos++;restore(hist[hpos]);toast('Action rétablie')}}

/* ---------- dessin de la carte ---------- */
function linkUpOf(l){return net.linkUp(l)}
function drawLinks(){const L=$('#smL',svg);if(!L)return;
 L.innerHTML=net.links.map(l=>{const A=net.devs[l.a.d],B=net.devs[l.b.d];if(!A||!B)return'';const up=linkUpOf(l);
  const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,f=Math.min(.3,34/len);
  const p1=[A.x+dx*f,A.y+dy*f],p2=[B.x-dx*f,B.y-dy*f];
  const lab=(p,txt,anc)=>V.k>=.75?`<text class="sm-pl" x="${p[0]}" y="${p[1]-8}" text-anchor="middle">${esc(txt)}<\/text>`:'';
  return`<g data-l="${l.id}" class="sm-link ${up?'up':'down'}"><line class="hit" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/><line class="w" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`+
   `<circle class="led" cx="${p1[0]}" cy="${p1[1]}" r="5"/><circle class="led" cx="${p2[0]}" cy="${p2[1]}" r="5"/>${lab(p1,l.a.p)}${lab(p2,l.b.p)}<\/g>`}).join('')}
function devSVG(d){const sel=W.id===d.id||(cab&&cab.a===d.id);
 return`<g data-id="${d.id}" class="sm-dev${sel?' sel':''}" transform="translate(${d.x},${d.y})"><rect class="hit" x="-34" y="-28" width="68" height="70" rx="8"/>${ICON[d.type]}<text class="sm-dl" y="36" text-anchor="middle">${esc(d.name)}<\/text><\/g>`}
function drawDevs(){const D=$('#smD',svg);if(D)D.innerHTML=Object.values(net.devs).map(devSVG).join('')}
function drawVP(){vp.setAttribute('transform',`translate(${V.tx} ${V.ty}) scale(${V.k})`)}
function drawAll(){if(!svg)return;drawLinks();drawDevs();drawVP();drawBar();
 $('#smUndo').disabled=hpos<=0;$('#smRedo').disabled=hpos>=hist.length-1;
 const P=ST.p[ST.cur];$('#smPname').textContent=P?P.n:'Projet';
 $('#smEmpty').hidden=Object.keys(net.devs).length>0}
function drawBar(){const n=Object.keys(net.devs).length;$('#smStat').textContent=`${n} appareil${n>1?'s':''} · ${net.links.length} câble${net.links.length>1?'s':''} · temps simulé ${(net.t/1000).toFixed(1).replace('.',',')} s`}
function fit(){const st=$('.sm-stage',root),r=st.getBoundingClientRect(),L=Object.values(net.devs);
 if(!L.length){V.k=1;V.tx=r.width/2-300;V.ty=40;drawAll();return}
 const xs=L.map(d=>d.x),ys=L.map(d=>d.y),x0=Math.min(...xs)-60,x1=Math.max(...xs)+60,y0=Math.min(...ys)-50,y1=Math.max(...ys)+70;
 V.k=Math.max(.3,Math.min(1.6,Math.min(r.width/(x1-x0),r.height/(y1-y0))));V.tx=(r.width-(x1-x0)*V.k)/2-x0*V.k;V.ty=(r.height-(y1-y0)*V.k)/2-y0*V.k;drawAll()}
function zoomAt(f,cx,cy){const k=Math.max(.3,Math.min(2.5,V.k*f));const wx=(cx-V.tx)/V.k,wy=(cy-V.ty)/V.k;V.k=k;V.tx=cx-wx*k;V.ty=cy-wy*k;drawLinks();drawVP()}
function center(){const r=$('.sm-stage',root).getBoundingClientRect();return{x:(r.width/2-V.tx)/V.k,y:(r.height/2-V.ty)/V.k}}

/* ---------- ajout, suppression, renommage ---------- */
function nextName(type){const pre=TYPES[type].pre,used=new Set(Object.values(net.devs).map(d=>d.name));let i=1;while(used.has(pre+i))i++;return pre+i}
/* place libre la plus proche du centre de l'écran (spirale), pour que les appareils ne s'empilent pas */
function freeSpot(c){const L=Object.values(net.devs);for(let r=0;r<2000;r+=45)for(let k=0,n=Math.max(1,Math.round(r/14));k<n;k++){const a=k/n*2*Math.PI,x=c.x+r*Math.cos(a),y=c.y+r*Math.sin(a);if(L.every(d=>Math.abs(d.x-x)>85||Math.abs(d.y-y)>80))return{x:Math.round(x),y:Math.round(y)}}return c}
function addDev(type){const p=freeSpot(center());
 const d=net.add(type,{name:nextName(type),x:p.x,y:p.y});commit();toast(`${d.name} ajouté : fais-le glisser où tu veux, puis relie-le avec « Câble ».`)}
function delDev(id){const d=net.devs[id];if(!d)return;net.remove(id);delete TERM[id];if(W.id===id)closeWin();commit();toast(`${d.name} supprimé (↶ pour annuler)`)}
function delLink(lid){net.unlink(lid);commit();toast('Câble retiré (↶ pour annuler)')}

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
/* choix du port (sauté s'il n'y a qu'un port libre sur un poste) */
function pickPort(id,cb){const d=net.devs[id],ports=Object.values(d.ports),free=ports.filter(p=>!p.link);
 if(!free.length){toast(`${d.name} n'a plus de port libre.`);return}
 if(ports.length===1){cb(free[0].name);return}
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-wh"><strong>${esc(d.name)} : quel port ?<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">Les ports Fa (FastEthernet, 100 Mbit/s) servent aux postes ; les ports Gi (GigabitEthernet, 1 Gbit/s) plutôt aux liens entre switchs.<\/p>
  <div class="sm-ports">${ports.map(p=>{const o=p.link&&net.peer(id,p.name),od=o&&net.devs[o.d];return`<button ${p.link?'disabled':''} data-p="${p.name}">${p.name}${od?`<small>→ ${esc(od.name)}<\/small>`:''}<\/button>`}).join('')}<\/div><\/div>`;
 box.hidden=false;box.onclick=e=>{const b=e.target.closest('[data-p]');if(b){box.hidden=true;cb(b.dataset.p)}else if(e.target===box||e.target.closest('[data-close]'))box.hidden=true}}

/* ---------- gestes : souris et doigts ---------- */
function wire(){const st=$('.sm-stage',root),P=new Map();let g=null;
 const loc=e=>{const r=st.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 st.addEventListener('pointerdown',e=>{if(e.button>0)return;const p=loc(e);P.set(e.pointerId,p);try{st.setPointerCapture(e.pointerId)}catch(_){}
  if(P.size===2){const[a,b]=[...P.values()];g={pinch:1,d:Math.hypot(a.x-b.x,a.y-b.y)||1,k:V.k,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,tx:V.tx,ty:V.ty};return}
  const t=e.target,gd=t.closest&&t.closest('[data-id]'),gl=!gd&&t.closest&&t.closest('[data-l]');
  g={x:p.x,y:p.y,id:gd&&gd.dataset.id,lid:gl&&gl.dataset.l,mv:0,tx:V.tx,ty:V.ty};if(g.id){const d=net.devs[g.id];g.ox=d.x;g.oy=d.y}});
 st.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!g)return;const p=loc(e);P.set(e.pointerId,p);
  if(g.pinch){if(P.size<2)return;const[a,b]=[...P.values()],nd=Math.hypot(a.x-b.x,a.y-b.y),k=Math.max(.3,Math.min(2.5,g.k*nd/g.d));
   const wx=(g.cx-g.tx)/g.k,wy=(g.cy-g.ty)/g.k,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;V.k=k;V.tx=mx-wx*k;V.ty=my-wy*k;drawVP();return}
  const dx=p.x-g.x,dy=p.y-g.y;if(!g.mv&&Math.hypot(dx,dy)>7)g.mv=1;if(!g.mv)return;
  if(g.id&&mode!=='delete'){const d=net.devs[g.id];if(!d)return;d.x=g.ox+dx/V.k;d.y=g.oy+dy/V.k;const n=$(`[data-id="${g.id}"]`,svg);n&&n.setAttribute('transform',`translate(${d.x},${d.y})`);drawLinks()}
  else{V.tx=g.tx+dx;V.ty=g.ty+dy;drawVP()}});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(!g)return;
  if(g.pinch){if(!P.size){g=null;drawLinks()}return}
  const G=g;g=null;if(G.mv){if(G.id)commit();return}
  if(G.id){if(mode==='cable')cableTap(G.id);else if(mode==='delete')delDev(G.id);else openDev(G.id)}
  else if(G.lid){if(mode==='delete')delLink(G.lid);else linkInfo(G.lid)}};
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',e=>{P.delete(e.pointerId);if(!P.size)g=null});
 st.addEventListener('wheel',e=>{e.preventDefault();const p=loc(e);zoomAt(e.deltaY<0?1.12:1/1.12,p.x,p.y)},{passive:false});
 window.addEventListener('resize',()=>{if(!root.hidden&&!root.closest('[hidden]'))drawVP()})}

function linkInfo(lid){const l=net.links.find(x=>x.id===lid);if(!l)return;const A=net.devs[l.a.d],B=net.devs[l.b.d],up=linkUpOf(l);
 const box=$('#smPick');box.innerHTML=`<div class="sm-sheet"><div class="sm-wh"><strong>Câble<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p>${esc(A.name)} <b>${S.portLong(l.a.p)}<\/b> ↔ ${esc(B.name)} <b>${S.portLong(l.b.p)}<\/b><\/p>
  <p>${up?'<span class="sm-ok">✓ Lien actif<\/span> (voyants verts, trait plein) : les trames peuvent passer.':'<span class="sm-ko">✗ Lien coupé<\/span> (voyants rouges, pointillés) : un des deux ports est éteint.'}<\/p>
  <p class="sm-mut">Le simulateur choisit le bon câble tout seul (droit ou croisé). Dans Packet Tracer, l’éclair « Automatically Choose Connection Type » fait pareil.<\/p>
  <div class="sm-row"><button class="sm-btn" data-del>🗑 Retirer ce câble<\/button><\/div><\/div>`;
 box.hidden=false;box.onclick=e=>{if(e.target.closest('[data-del]')){box.hidden=true;delLink(lid)}else if(e.target===box||e.target.closest('[data-close]'))box.hidden=true}}

/* ---------- fenêtre d'un appareil ---------- */
function openDev(id,tab){W.id=id;const d=net.devs[id];W.tab=tab||(TYPES[d.type].role==='host'?(W.tab==='cmd'?'cmd':'ip'):'ports');drawWin();drawDevs()}
function closeWin(){W.id=null;const w=$('#smWin');if(w){w.hidden=true;w.innerHTML=''}if(svg)drawDevs()}
function drawWin(){const d=net.devs[W.id],w=$('#smWin');if(!d){closeWin();return}const host=TYPES[d.type].role==='host';
 const tabs=host?[['ip','Configuration IP'],['cmd','Invite de commandes']]:[['ports','Ports'],['mac','Table MAC'],['cli','Terminal IOS']];
 w.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-wh">${svgIcon(d.type,30)}<input class="sm-name" value="${esc(d.name)}" aria-label="Nom de l'appareil" maxlength="24" spellcheck="false" autocapitalize="off">
  <button class="sm-btn sm-help" data-help title="Aide">❓<\/button><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <div class="sm-tabs">${tabs.map(([k,t])=>`<button data-tab="${k}" class="${W.tab===k?'on':''}">${t}<\/button>`).join('')}<\/div>
  <div class="sm-body">${body(d)}<\/div>
  <div class="sm-foot"><span class="sm-mut">${esc(TYPES[d.type].nom)}<\/span><button class="sm-btn sm-danger" data-deldev>🗑 Supprimer<\/button><\/div><\/div>`;
 w.hidden=false;fitWin();
 const nm=$('.sm-name',w);nm.onchange=()=>{const v=nm.value.trim().slice(0,24);if(!v){nm.value=d.name;return}
  if(Object.values(net.devs).some(x=>x.id!==d.id&&x.name.toLowerCase()===v.toLowerCase())){toast('Ce nom est déjà pris.');nm.value=d.name;return}d.name=v;commit()};
 w.onclick=e=>{const t=e.target;if(t.closest('[data-close]'))closeWin();else if(t.closest('[data-help]'))openHelp();else if(t.closest('[data-deldev]'))delDev(d.id);
  else if(t.closest('.sm-tabs [data-tab]')){W.tab=t.closest('[data-tab]').dataset.tab;drawWin()}
  else if(t.closest('[data-refresh]'))drawWin();else if(t.closest('[data-aide]'))openHelp(t.closest('[data-aide]').dataset.aide)};
 if(W.tab==='ip')wireIp(d);if(W.tab==='cmd')wireCmd(d)}
function body(d){const host=TYPES[d.type].role==='host';
 if(W.tab==='ip'){const c=d.cfg;return`<div class="sm-form">
  <div class="sm-rad"><label><input type="radio" name="smMode" checked> Statique (adresse fixe)<\/label><label class="sm-off"><input type="radio" name="smMode" disabled> DHCP <small>(étape 4)<\/small><\/label><\/div>
  ${[['ip','Adresse IPv4','192.168.1.10'],['mask','Masque de sous-réseau','255.255.255.0'],['gw','Passerelle par défaut','192.168.1.254'],['dns','Serveur DNS','192.168.1.53']].map(([k,l,ph])=>`<label class="sm-f"><span>${l}<\/span><input data-k="${k}" value="${esc(c[k])}" placeholder="${ph}" inputmode="decimal" autocomplete="off" spellcheck="false"><\/label>`).join('')}
  <div id="smVal" class="sm-val">${valMsgs(d).map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}<\/p>`).join('')}<\/div>
  <p class="sm-mut">Adresse MAC de la carte : ${S.macWin(d.ports.Fa0.mac)}. Les changements s’appliquent dès que tu quittes la case. Masque : tu peux aussi écrire /24.<\/p><\/div>`}
 if(W.tab==='cmd'){const T=term(d.id);return`<div class="sm-term"><pre class="sm-out" aria-live="polite">${esc(T.out.join('\n'))}<\/pre>
  <div class="sm-in"><span>C:\\&gt;<\/span><input id="smCmd" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Commande" ${T.busy?'disabled':''}><\/div><\/div>
  <div class="sm-keys"><button data-k="up" aria-label="Commande précédente">↑<\/button><button data-k="down" aria-label="Commande suivante">↓<\/button><button data-k="stop">Arrêter<\/button><button data-k="cls">Effacer<\/button><button data-k="go" class="sm-go">Entrée ⏎<\/button><\/div>
  <div id="smWhy" class="sm-why" ${T.why?'':'hidden'}>${T.why||''}<\/div>
  <p class="sm-mut">Commandes : ipconfig, ipconfig /all, ping, tracert, arp -a, arp -d, cls. Les réponses sont en anglais, comme dans Packet Tracer.<\/p>`}
 if(W.tab==='ports'){return`<table class="sm-tab"><tr><th>Port<\/th><th>Relié à<\/th><th>État<\/th><\/tr>${Object.values(d.ports).map(p=>{const o=p.link&&net.peer(d.id,p.name),od=o&&net.devs[o.d],l=p.link&&net.linkOf(d.id,p.name);
   return`<tr><td>${p.name}<\/td><td>${od?esc(od.name)+' '+o.p:'—'}<\/td><td>${!p.link?'<span class="sm-mut">libre<\/span>':linkUpOf(l)?'<span class="sm-ok">✓ up<\/span>':'<span class="sm-ko">✗ down<\/span>'}<\/td><\/tr>`}).join('')}<\/table>
  <p class="sm-mut">Tous les ports sont dans le VLAN 1 (réglage d’usine). Les VLAN arrivent à l’étape 2.<\/p>`}
 if(W.tab==='mac'){const L=ROLES.switch.table(d,net.t);return`<p>Le switch apprend l’adresse MAC <b>source<\/b> de chaque trame qu’il reçoit, et retient le port d’arrivée. Une adresse oubliée pendant 300 s disparaît.<\/p>
  <pre class="sm-out sm-static">          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n${L.map(e=>`   ${String(e.vlan).padEnd(5)}${e.mac.padEnd(18)}DYNAMIC     ${e.port}`).join('\n')}${L.length?'':''}\nTotal Mac Addresses for this criterion: ${L.length}<\/pre>
  ${L.length?'':'<p class="sm-mut">Table vide : fais un ping entre deux PC, puis reviens ici.<\/p>'}<button class="sm-btn" data-refresh>↻ Actualiser<\/button> <button class="sm-btn" data-aide="mactable">Aide : table MAC<\/button>`}
 return`<p>Le terminal du switch (style Cisco IOS : enable, configure terminal, show…) arrive à l’<b>étape 2<\/b> du simulateur.<\/p><p class="sm-mut">Pour l’instant, le switch fonctionne avec ses réglages d’usine : il relie tous ses ports et apprend les adresses MAC tout seul.<\/p>`}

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
  /* comme sur un vrai poste : le masque se remplit tout seul selon la classe de l'adresse */
  if(k==='ip'&&v&&!c.mask){const p=CLS(ip.n(v));if(p){c.mask=ip.s(ip.pMask(p));$('[data-k="mask"]',w).value=c.mask}}
  d.arp={};commit();showVal(d)}})}
function showVal(d,extra){const v=$('#smVal');if(!v)return;const L=(extra?[extra]:[]).concat(valMsgs(d));v.innerHTML=L.map(m=>`<p class="${m.k}">${m.k==='ko'?'✗':'⚠'} ${m.m}<\/p>`).join('')}

/* --- invite de commandes --- */
function term(id){return TERM[id]||(TERM[id]={out:['Packet Simulator PC Command Line 1.0'],h:[],hi:0,busy:false,tok:0,why:''})}
function wireCmd(d){const w=$('#smWin'),T=term(d.id),inp=$('#smCmd',w),out=$('.sm-out',w);out.scrollTop=out.scrollHeight;
 const go=()=>{const line=inp.value;inp.value='';if(T.busy)return;T.out.push('C:\\>'+line);if(line.trim()){T.h.push(line);if(T.h.length>50)T.h.shift()}T.hi=T.h.length;
  if(!line.trim()){redraw();return}T.busy=true;const tok=++T.tok;T.why='';inp.disabled=true;const buf=[];
  Cmd.run(net,d,line,txt=>{if(T.tok!==tok)return;if(txt==='\f'){T.out=[];return}T.out.push(...String(txt).split('\n'));buf.push(txt);if(T.out.length>400)T.out.splice(0,T.out.length-400);if(W.id===d.id&&W.tab==='cmd')redraw(true)},
   ()=>{if(T.tok!==tok)return;T.busy=false;T.out.push('');T.why=why(d,line,buf.join('\n'));if(W.id===d.id&&W.tab==='cmd'){redraw();const i=$('#smCmd');i&&i.focus({preventScroll:true})}})};
 const redraw=soft=>{const o=$('#smWin .sm-out');if(!o)return;o.textContent=T.out.join('\n');o.scrollTop=o.scrollHeight;const i=$('#smCmd');if(i)i.disabled=T.busy;const y=$('#smWhy');if(y){y.hidden=!T.why;y.innerHTML=T.why}};
 inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}else if(e.key==='ArrowUp'){e.preventDefault();hist1(-1)}else if(e.key==='ArrowDown'){e.preventDefault();hist1(1)}else if(e.key==='c'&&e.ctrlKey&&T.busy){stop()}};
 const hist1=s=>{if(!T.h.length)return;T.hi=Math.max(0,Math.min(T.h.length,T.hi+s));inp.value=T.h[T.hi]||'';setTimeout(()=>inp.setSelectionRange(inp.value.length,inp.value.length),0)};
 const stop=()=>{if(!T.busy)return;T.tok++;T.busy=false;T.out.push('^C','');redraw()};
 $('.sm-keys',w).onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='up')hist1(-1);else if(k==='down')hist1(1);else if(k==='stop')stop();else if(k==='cls'){T.out=[];T.why='';redraw()}else if(k==='go')go();inp.focus({preventScroll:true})};
 $('.sm-term',w).onclick=()=>{if(!getSelection().toString())inp.focus({preventScroll:true})};
if(matchMedia('(pointer:fine)').matches)inp.focus({preventScroll:true})}
/* explication en français sous le résultat */
function why(d,line,out){const t=line.trim().toLowerCase().split(/\s+/),c=t[0],H=ROLES.host,A=H.addr(d);
 const help=k=>` <button class="sm-lnk" data-aide="${k}">Aide<\/button>`;
 if(c==='ping'||c==='tracert'){const dst=ip.n(t[t.length-1]);if(dst==null)return'';
  if(/Reply from/.test(out)&&!/Request timed out/.test(out))return`<span class="sm-ok">✓<\/span> ${c==='ping'?'Les 4 réponses sont revenues':'La destination a répondu'} : les deux appareils communiquent. Avant le 1er écho, le PC a fait une demande <b>ARP<\/b> pour trouver l’adresse MAC de ${ip.s(dst)} (tape <code>arp -a<\/code> pour la voir).`;
  if(/Reply from/.test(out))return`<span class="sm-ok">✓<\/span> Une partie des réponses est revenue : la communication marche, quelques paquets ont été perdus.`;
  if(c==='tracert'&&/Trace complete/.test(out)&&!/timed out/.test(out))return`<span class="sm-ok">✓<\/span> Chemin trouvé.`;
  const p=d.ports.Fa0;if(!p.link)return`<span class="sm-ko">✗<\/span> Le PC n’est relié à rien : ajoute un câble (bouton « Câble »).`+help('cable');
  if(!A)return`<span class="sm-ko">✗<\/span> Le PC n’a pas d’adresse IP ou de masque valide : onglet « Configuration IP ».`+help('pcip');
  if(!ip.same(dst,A.a,A.p)){if(A.gw==null)return`<span class="sm-ko">✗<\/span> ${ip.s(dst)} n’est pas dans le réseau du PC (${ip.s(ip.net(A.a,A.p))}/${A.p}) et le PC n’a pas de <b>passerelle<\/b> : il ne sait pas à qui confier le paquet. Il faut un routeur (étape 3).`+help('samenet');
   return`<span class="sm-ko">✗<\/span> ${ip.s(dst)} est dans un autre réseau : le PC l’envoie à sa passerelle ${ip.s(A.gw)}. Les routeurs arrivent à l’étape 3 ; vérifie que la passerelle existe et répond.`+help('samenet')}
  const tgt=Object.values(net.devs).find(x=>x.cfg&&ip.n(x.cfg.ip)===dst);
  if(!tgt)return`<span class="sm-ko">✗<\/span> Aucun appareil n’a l’adresse ${ip.s(dst)} : la demande ARP « qui a ${ip.s(dst)} ? » est restée sans réponse.`+help('arp');
  const TA=H.addr(tgt);if(TA&&!ip.same(A.a,TA.a,TA.p))return`<span class="sm-ko">✗<\/span> ${esc(tgt.name)} a un masque différent (${tgt.cfg.mask}) : pour lui, ${esc(d.name)} est dans un autre réseau, donc il ne lui répond pas directement. Mets le même masque des deux côtés.`+help('mask');
  return`<span class="sm-ko">✗<\/span> ${esc(tgt.name)} existe mais ne répond pas : vérifie qu’il est bien relié (voyants verts) au même switch ou à un switch relié.`+help('samenet')}
 if(c==='arp'&&t[1]==='-a')return/No ARP/.test(out)?'La table ARP est vide : fais un ping vers un appareil du réseau, puis recommence.':'Chaque ligne : une adresse IP de ton réseau et l’adresse MAC (physique) qui lui correspond, apprise par ARP.'+help('arp');
 if(c==='ipconfig')return/Media disconnected/.test(out)?'<span class="sm-ko">✗<\/span> « Media disconnected » : aucun câble branché sur la carte réseau.':'';
 return''}
/* garde la fenêtre au-dessus du clavier de l'iPhone */
function fitWin(){const w=$('#smWin'),s=w&&$('.sm-sheet',w);if(!s)return;const vv=window.visualViewport;
 if(vv&&innerWidth<760){s.style.top=vv.offsetTop+'px';s.style.height=vv.height+'px'}else{s.style.top='';s.style.height=''}
 const o=$('.sm-out',w);if(o&&W.tab==='cmd')o.scrollTop=o.scrollHeight}
if(window.visualViewport){visualViewport.addEventListener('resize',fitWin);visualViewport.addEventListener('scroll',fitWin)}

/* ---------- projets : fenêtre ---------- */
function openProjects(){const box=$('#smPick'),L=Object.entries(ST.p).sort((a,b)=>b[1].t-a[1].t);
 box.innerHTML=`<div class="sm-sheet"><div class="sm-wh"><strong>📁 Mes projets<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <p class="sm-mut">Enregistrés automatiquement dans cet appareil, même hors ligne. Exporte en .json pour garder une copie ou passer d’un appareil à l’autre.<\/p>
  <div class="sm-plist">${L.map(([id,P])=>`<div class="sm-prj${id===ST.cur?' cur':''}"><div><b>${esc(P.n)}<\/b><small>${(P.d.devs||[]).length} appareils · ${new Date(P.t).toLocaleDateString('fr-FR')}<\/small><\/div>
   <div class="sm-row">${id===ST.cur?'<span class="sm-mut">ouvert<\/span>':`<button class="sm-btn" data-open="${id}">Ouvrir<\/button>`}<button class="sm-btn" data-ren="${id}">Renommer<\/button><button class="sm-btn" data-exp="${id}">Exporter<\/button><button class="sm-btn sm-danger" data-rm="${id}">Supprimer<\/button><\/div><\/div>`).join('')}<\/div>
  <div class="sm-row"><button class="sm-btn sm-go" data-new>＋ Nouveau projet vide<\/button><button class="sm-btn" data-ex>＋ Exemple (2 PC + 1 switch)<\/button><label class="sm-btn">⤒ Importer un .json<input type="file" accept=".json,application/json" hidden id="smImp"><\/label><\/div><\/div>`;
 box.hidden=false;
 $('#smImp').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const d=j.topo||j;if(!Array.isArray(d.devs)||!Array.isArray(d.links))throw 0;
   const bad=d.devs.filter(x=>!TYPES[x.type]).length;const id=newProject((j.nom||f.name.replace(/\.json$/i,'')).slice(0,40),{v:1,devs:d.devs.filter(x=>TYPES[x.type]),links:d.links});box.hidden=true;openProject(id);toast('Projet importé'+(bad?` (${bad} appareil(s) inconnu(s) ignoré(s))`:''))}catch(_){toast('Ce fichier n’est pas un projet du simulateur.')}};r.readAsText(f)};
 box.onclick=e=>{const t=e.target,b=k=>t.closest(`[data-${k}]`);
  if(t===box||b('close')){box.hidden=true;return}
  if(b('open')){box.hidden=true;openProject(b('open').dataset.open)}
  else if(b('new')){box.hidden=true;openProject(newProject('Projet '+(Object.keys(ST.p).length+1)))}
  else if(b('ex')){box.hidden=true;openProject(newProject('Exemple : 2 PC',starter()))}
  else if(b('ren')){const id=b('ren').dataset.ren,P=ST.p[id];const row=b('ren').closest('.sm-prj');row.querySelector('b').outerHTML=`<input class="sm-rn" value="${esc(P.n)}" maxlength="40">`;const i=row.querySelector('.sm-rn');i.focus();i.select();
   const ok=()=>{const v=i.value.trim();if(v){P.n=v;saveST();drawAll()}openProjects()};i.onkeydown=ev=>{if(ev.key==='Enter')ok()};i.onblur=ok}
  else if(b('exp')){const id=b('exp').dataset.exp,P=ST.p[id];const blob=new Blob([JSON.stringify({app:'simulateur-tssr',v:1,nom:P.n,topo:id===ST.cur?net.toJSON():P.d},null,1)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=P.n.replace(/[^\w\- ]+/g,'_')+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  else if(b('rm')){const btn=b('rm'),id=btn.dataset.rm;if(!btn.dataset.sure){btn.dataset.sure=1;btn.textContent='Vraiment ?';return}
   delete ST.p[id];if(ST.cur===id){const k=Object.keys(ST.p)[0]||newProject('Projet 1');openProject(k)}saveST();openProjects()}}}

/* ---------- aide ---------- */
const GRP=[['Utiliser le simulateur',['cable','pcip']],['Postes : tester et dépanner',['ipconfig','ping','tracert','arp','samenet','mask']],['Switch',['mactable','enable','hostname','shut','save','sipb']],['VLAN et trunk',['vlan','access','svlan','trunk']],['Routage',['ifip','roas','svi','static','default','sroute','rip','ospf']],['Services',['dhcp','relay']],['Redondance et boucles',['hsrp','stp']]];
function gloDef(term){try{if(typeof gloBuild!=='function')return null;const n=S.aide.norm(term);return gloBuild().find(g=>S.aide.norm(g.t)===n)||null}catch(_){return null}}
function card(e,open){const words=(e.w||[]).map(w=>{const g=gloDef(w);
  return`<li><b>${esc(w)}<\/b> : ${g?esc(g.d)+` <small class="sm-mut">(ton cours${g.s?' · '+esc(String(g.s).slice(0,60)):''})<\/small> <button class="sm-lnk" data-glo="${esc(g.t)}">Glossaire<\/button>`:esc(S.aide.DEF[w]||'')}<\/li>`}).join('');
 return`<details class="sm-card" ${open?'open':''} data-fid="${e.id}"><summary>${esc(e.t)}${e.hc?' <span class="sm-hc">hors cours<\/span>':''}${e.dispo>1?` <span class="sm-soon">simulateur : étape ${e.dispo}<\/span>`:''}<\/summary>
  <p class="sm-mode">Où : <b>${esc(e.mode)}<\/b><\/p>
  <table class="sm-tab">${e.c.map(([c,x])=>`<tr><td><code>${esc(c)}<\/code><\/td><td>${esc(x)}<\/td><\/tr>`).join('')}<\/table>
  <p class="sm-mut">Exemple :<\/p><pre class="sm-ex">${esc(e.ex)}<\/pre>${words?`<ul class="sm-words">${words}<\/ul>`:''}<\/details>`}
function openHelp(fid){const h=$('#smHelp');h.hidden=false;
 h.innerHTML=`<div class="sm-sheet sm-big"><div class="sm-wh"><strong>❓ Aide<\/strong><button class="sm-x" data-close aria-label="Fermer">✕<\/button><\/div>
  <input id="smQ" class="sm-q" placeholder="Que veux-tu faire ? ex. « mettre une IP », « créer un VLAN »" autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="Rechercher dans l'aide">
  <div id="smRes" class="sm-res"><\/div><\/div>`;
 const q=$('#smQ'),res=$('#smRes');
 const show=()=>{const v=q.value.trim();
  if(v){const L=S.aide.search(v);res.innerHTML=L.length?`<p class="sm-mut">${L.length} résultat${L.length>1?'s':''} :<\/p>`+L.map((e,i)=>card(e,i===0)).join(''):`<p>Rien trouvé pour « ${esc(v)} ». Essaie avec d’autres mots (ex. « ping », « adresse », « vlan », « route »).<\/p>`;return}
  res.innerHTML=`<div class="sm-start"><b>Prise en main<\/b><ol><li>Ajoute des appareils avec la barre du haut (ils apparaissent au milieu de la carte), puis fais-les glisser.<\/li><li>« 🔌 Câble » : touche un appareil, choisis le port, puis l’autre appareil.<\/li><li>Touche un PC : onglet « Configuration IP » (adresse + masque), puis « Invite de commandes » pour <code>ping<\/code>.<\/li><li>Carte : glisse le fond pour te déplacer, pince (ou molette) pour zoomer, ⤢ pour tout voir.<\/li><\/ol><\/div><h3 class="sm-h">Aide-mémoire par thème<\/h3>`+
   GRP.map(([g,ids])=>`<h4 class="sm-h4">${g}<\/h4>`+ids.map(id=>S.aide.A.find(e=>e.id===id)).filter(Boolean).map(e=>card(e,e.id===fid)).join('')).join('')};
 q.oninput=show;show();
 if(fid){const c=$(`[data-fid="${fid}"]`,res);c&&setTimeout(()=>c.scrollIntoView({block:'start'}),30)}else if(matchMedia('(pointer:fine)').matches)q.focus();
 h.onclick=e=>{const t=e.target;if(t===h||t.closest('[data-close]')){h.hidden=true;return}
  const g=t.closest('[data-glo]');if(g){h.hidden=true;const b=document.querySelector('#sideNav button[data-tab="glo"]');if(b)b.click();setTimeout(()=>{const i=document.getElementById('glIn');if(i){i.value=g.dataset.glo;i.dispatchEvent(new Event('input'))}},60)}}}

/* ---------- horloge : temps réel, animation des trames ---------- */
function loop(){if(!root||root.closest('[hidden]')||root.hidden){clearInterval(loop.h);running=false;return}
 const ts=performance.now(),dt=Math.min(250,ts-(loop.l||ts));loop.l=ts;net.run(dt*speed);
 const tr=net.trace;for(let i=tr.length-1;i>=0&&tr[i].n>lastN;i--){if(anims.length<60)anims.push({f:tr[i].from.d,t:tr[i].to.d,k:tr[i].f.type,t0:ts})}
 if(tr.length)lastN=tr[tr.length-1].n;
 const A=$('#smA',svg);if(A&&(anims.length||A.firstChild)){const dur=speed>1?180:420;anims=anims.filter(a=>ts-a.t0<dur);
  A.innerHTML=anims.map(a=>{const F=net.devs[a.f],T=net.devs[a.t];if(!F||!T)return'';const u=(ts-a.t0)/dur,x=F.x+(T.x-F.x)*u,y=F.y+(T.y-F.y)*u;
   return a.k==='arp'?`<rect class="sm-pk arp" x="${x-6}" y="${y-6}" width="12" height="12" rx="2"/>`:`<circle class="sm-pk icmp" cx="${x}" cy="${y}" r="6.5"/>`}).join('')}
 if(!loop.b||ts-loop.b>250){loop.b=ts;drawBar()}}
/* horloge par minuterie (et non requestAnimationFrame) : le temps simulé avance aussi quand l'écran n'est pas redessiné */
function startLoop(){if(running)return;running=true;loop.l=0;loop.h=setInterval(loop,40)}

/* ---------- styles (préfixe sm-) ---------- */
const css=document.createElement('style');css.textContent=`
#simu{display:flex;flex-direction:column;gap:8px}
#simu .sm-top{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#simu .sm-btn,#simu .sm-top button,#simu .sm-pal button{font:500 14px var(--f-ui);min-height:40px;padding:6px 11px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer;display:inline-flex;align-items:center;gap:5px;touch-action:manipulation}
#simu button:disabled{opacity:.4;cursor:default}
#simu .sm-proj{max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#simu .sm-proj span{overflow:hidden;text-overflow:ellipsis}
#simu .sm-sp{flex:1}
#simu .sm-pal{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
#simu .sm-pal button{flex:1 0 auto;flex-direction:column;gap:1px;padding:4px 6px;font-size:12px;min-width:54px}@media (max-width:420px){#simu .sm-pal button{flex:1 1 0;min-width:0;padding:4px 1px;font-size:11px}}
#simu .sm-pal button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
#simu .sm-ico .b{fill:var(--surface);stroke:currentColor;stroke-width:2}#simu .sm-ico .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.7}#simu .sm-ico .l{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-stage{position:relative;height:max(360px,calc(100dvh - 230px));border:1px solid var(--line);border-radius:12px;background:var(--sunk);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
#simu .sm-stage svg{width:100%;height:100%;display:block}
#simu .sm-grid{fill:none;stroke:var(--line);stroke-width:1;opacity:.35}
#simu .sm-dev{cursor:pointer;color:var(--fg)}#simu .sm-dev .hit{fill:transparent}
#simu .sm-dev .b{fill:var(--surface);stroke:currentColor;stroke-width:2}#simu .sm-dev .s{fill:none;stroke:currentColor;stroke-width:1.4;opacity:.65}#simu .sm-dev .l{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#simu .sm-dev.sel .hit{fill:var(--okbg);stroke:var(--accent);stroke-width:2;stroke-dasharray:5 4}
#simu .sm-dl{font:600 13px var(--f-ui);fill:var(--fg);paint-order:stroke;stroke:var(--sunk);stroke-width:4px}
#simu .sm-link .w{stroke:var(--muted);stroke-width:2.5}#simu .sm-link.down .w{stroke-dasharray:7 6}
#simu .sm-link .hit{stroke:transparent;stroke-width:22;cursor:pointer}
#simu .sm-link .led{stroke:var(--sunk);stroke-width:2}#simu .sm-link.up .led{fill:#3fb950}#simu .sm-link.down .led{fill:#f85149}
#simu .sm-pl{font:11px var(--f-mono);fill:var(--muted);paint-order:stroke;stroke:var(--sunk);stroke-width:3px}
#simu .sm-pk{stroke:var(--sunk);stroke-width:1.5;pointer-events:none}#simu .sm-pk.icmp{fill:#58a6ff}#simu .sm-pk.arp{fill:#d29922}
#simu .sm-zoom{position:absolute;right:8px;bottom:8px;display:flex;flex-direction:column;gap:6px}
#simu .sm-zoom button{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--fg);font:600 18px var(--f-ui);cursor:pointer}
#simu .sm-tip{position:absolute;left:8px;right:60px;top:8px;display:flex;gap:8px;align-items:center;background:var(--surface);border:1px solid var(--accent);border-radius:10px;padding:6px 6px 6px 12px;font-size:14px}
#simu .sm-tip span{flex:1}
#simu .sm-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:var(--muted);pointer-events:none;line-height:1.5}
#simu .sm-legend{position:absolute;left:8px;bottom:8px;font-size:12px;color:var(--muted);background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:4px 8px;pointer-events:none}
#simu .sm-stat{font-size:13px;color:var(--muted)}
#simu .sm-x{min-width:40px;min-height:40px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:10px;font-size:16px;cursor:pointer}
#simu .sm-ov{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}
#simu .sm-ov[hidden]{display:none}#simu #smHelp{z-index:85}
#simu .sm-sheet{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:14px 14px 0 0;width:100%;max-width:640px;max-height:85dvh;overflow:auto;padding:12px 14px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;flex-direction:column;gap:8px}
#simu .sm-big{height:85dvh}
@media (min-width:760px){#simu .sm-ov{align-items:center}#simu .sm-sheet{border-radius:14px;max-height:88vh}#simu .sm-big{height:min(720px,88vh)}}
@media (max-width:759px){#simu .sm-big{position:fixed;left:0;right:0;top:0;height:100dvh;max-height:none;border-radius:0;padding-top:calc(10px + env(safe-area-inset-top))}}
#simu .sm-wh{display:flex;align-items:center;gap:8px}#simu .sm-wh strong{flex:1;font-size:17px}
#simu .sm-name{flex:1;min-width:0;font:600 17px var(--f-ui);background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:7px 9px}
#simu .sm-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);overflow-x:auto}
#simu .sm-tabs button{font:500 14px var(--f-ui);padding:9px 12px;border:0;border-bottom:3px solid transparent;background:none;color:var(--muted);cursor:pointer;white-space:nowrap}
#simu .sm-tabs button.on{color:var(--fg);border-bottom-color:var(--accent)}
#simu .sm-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;overflow:auto}
#simu .sm-foot{display:flex;justify-content:space-between;align-items:center;gap:8px}
#simu .sm-danger{border-style:dashed!important}
#simu .sm-form{display:flex;flex-direction:column;gap:9px}
#simu .sm-f{display:flex;flex-direction:column;gap:3px;font-size:14px}
#simu .sm-f input,#simu .sm-q,#simu .sm-rn{font:16px var(--f-mono);background:var(--surface);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:9px 10px}
#simu .sm-rad{display:flex;gap:14px;flex-wrap:wrap;font-size:14px}#simu .sm-off{opacity:.55}
#simu .sm-val p{margin:0 0 4px;padding:7px 10px;border-radius:8px;font-size:14px;line-height:1.45}
#simu .sm-val .ko{border:1px dashed var(--fg)}#simu .sm-val .warn{border:1px dotted var(--muted)}
#simu .sm-mut{color:var(--muted);font-size:13px;margin:0;line-height:1.45}
#simu .sm-ok{font-weight:600}#simu .sm-ko{font-weight:600;text-decoration:underline dotted}
#simu .sm-term{flex:1;min-height:150px;display:flex;flex-direction:column;background:#0b0b0b;border:1px solid var(--line);border-radius:10px;overflow:hidden}
#simu .sm-out{flex:1;margin:0;padding:8px 10px;overflow:auto;font:13px/1.4 var(--f-mono);color:#dcdcdc;white-space:pre-wrap;word-break:break-word;background:#0b0b0b}
#simu .sm-static{flex:none;border-radius:10px;max-height:260px}
#simu .sm-in{display:flex;align-items:center;gap:4px;padding:6px 10px;border-top:1px solid #2a2a2a;font:14px var(--f-mono);color:#dcdcdc}
#simu .sm-in input{flex:1;min-width:0;background:none;border:0;color:#fff;font:16px var(--f-mono);outline:none}
#simu .sm-keys{display:flex;gap:6px}
#simu .sm-keys button{flex:1;min-height:42px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:9px;font:500 14px var(--f-ui);cursor:pointer;touch-action:manipulation}
#simu .sm-go{background:var(--accent)!important;color:var(--accent-ink)!important}
#simu .sm-why{font-size:14px;line-height:1.5;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface)}
#simu .sm-lnk{background:none;border:0;color:var(--fg);text-decoration:underline;font:inherit;cursor:pointer;padding:0 2px}
#simu .sm-tab{border-collapse:collapse;width:100%;font-size:14px}#simu .sm-tab td,#simu .sm-tab th{border-bottom:1px solid var(--line);padding:6px 6px;text-align:left;vertical-align:top}
#simu .sm-tab code{font:13px var(--f-mono);white-space:pre-wrap}
#simu .sm-ports{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px}
#simu .sm-ports button{min-height:44px;border:1px solid var(--line);background:var(--surface);color:var(--fg);border-radius:9px;font:13px var(--f-mono);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center}
#simu .sm-ports small{font:11px var(--f-ui);color:var(--muted)}
#simu .sm-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
#simu .sm-plist{display:flex;flex-direction:column;gap:8px}
#simu .sm-prj{border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}#simu .sm-prj.cur{border-color:var(--accent)}
#simu .sm-prj small{display:block;color:var(--muted)}
#simu .sm-res{display:flex;flex-direction:column;gap:8px;overflow:auto}
#simu .sm-card{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--surface)}
#simu .sm-card summary{cursor:pointer;font-weight:600;font-size:15px;line-height:1.4}
#simu .sm-mode{margin:8px 0 4px;font-size:14px}
#simu .sm-ex{font:13px var(--f-mono);background:var(--sunk);border-radius:8px;padding:8px;white-space:pre-wrap;margin:4px 0}
#simu .sm-words{margin:6px 0 0;padding-left:18px;font-size:14px;line-height:1.5}
#simu .sm-hc,#simu .sm-soon{font:500 11px var(--f-ui);border:1px solid var(--line);border-radius:999px;padding:1px 7px;color:var(--muted);white-space:nowrap}#simu .sm-hc{border-style:dashed}
#simu .sm-start{border:1px solid var(--line);border-radius:10px;padding:8px 12px;font-size:14px;line-height:1.5}#simu .sm-start ol{margin:6px 0 0;padding-left:20px}
#simu .sm-h{margin:6px 0 0;font-size:16px}#simu .sm-h4{margin:6px 0 0;font-size:14px;color:var(--muted)}
#simu .sm-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(70px + env(safe-area-inset-bottom));z-index:90;background:var(--accent);color:var(--accent-ink);padding:9px 14px;border-radius:10px;font-size:14px;max-width:92vw;text-align:center}
@media (max-width:420px){#simu .sm-top .lbl{display:none}#simu .sm-proj{max-width:31vw}#simu .sm-top{gap:4px}}
`;

/* ---------- rendu de la section ---------- */
function render(){root=document.getElementById('simu');if(!root)return;
 if(!root.dataset.ok){root.dataset.ok=1;document.head.appendChild(css);
  root.innerHTML=`<div class="sm-top"><button class="sm-proj" id="smProj" title="Mes projets">📁 <span id="smPname">Projet<\/span><\/button>
   <button id="smUndo" title="Annuler" aria-label="Annuler">↶<\/button><button id="smRedo" title="Rétablir" aria-label="Rétablir">↷<\/button>
   <button id="smSpeed" title="Vitesse du temps simulé">⏩ <span class="lbl">Vitesse<\/span> ×1<\/button><span class="sm-sp"><\/span><button id="smHelpB" class="sm-go">❓ Aide<\/button><\/div>
  <div class="sm-pal">${['pc','laptop','server','switch'].map(t=>`<button data-add="${t}" title="Ajouter : ${TYPES[t].nom}">${svgIcon(t,26)}${TYPES[t].nom}<\/button>`).join('')}
   <button data-mode="cable" title="Relier deux appareils"><span style="font-size:20px">🔌<\/span>Câble<\/button><button data-mode="delete" title="Supprimer"><span style="font-size:20px">🗑<\/span>Supprimer<\/button><\/div>
  <div class="sm-stage"><svg id="smSvg" aria-label="Carte du réseau"><defs><pattern id="smGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path class="sm-grid" d="M40 0H0V40"/><\/pattern><\/defs>
   <g id="smVP"><rect x="-5000" y="-5000" width="10000" height="10000" fill="url(#smGrid)"/><g id="smL"><\/g><g id="smA"><\/g><g id="smD"><\/g><\/g><\/svg>
   <div class="sm-empty" id="smEmpty" hidden>Carte vide.<br>Ajoute un PC et un switch avec les boutons du haut,<br>ou ouvre 📁 → « Exemple ».<\/div>
   <div class="sm-tip" id="smTip" hidden><span><\/span><button class="sm-x" id="smTipX" aria-label="Arrêter">✕<\/button><\/div>
   <div class="sm-legend">● vert = lien actif · ● rouge = coupé<\/div>
   <div class="sm-zoom"><button id="smZin" aria-label="Zoomer">＋<\/button><button id="smZout" aria-label="Dézoomer">－<\/button><button id="smFit" aria-label="Tout voir">⤢<\/button><\/div><\/div>
  <div class="sm-stat" id="smStat"><\/div>
  <p class="sm-mut">Simulateur original (moteur et dessins faits pour cette appli). Étape 1 : PC, portables, serveurs, switch, câbles, IP, ARP, ping. Prochaines étapes : terminal IOS et VLAN, routeurs, OSPF/DHCP, HSRP/STP, labs corrigés, correction Packet Tracer.<\/p>
  <div class="sm-ov" id="smWin" hidden><\/div><div class="sm-ov" id="smPick" hidden><\/div><div class="sm-ov" id="smHelp" hidden><\/div><div class="sm-toast" id="smToast" hidden><\/div>`;
  svg=$('#smSvg',root);vp=$('#smVP',svg);
  root.addEventListener('click',e=>{const t=e.target;
   const a=t.closest('[data-add]');if(a){setMode('select');addDev(a.dataset.add);return}
   const m=t.closest('.sm-pal [data-mode]');if(m){setMode(mode===m.dataset.mode?'select':m.dataset.mode);return}
   if(t.closest('#smTipX'))setMode('select');else if(t.closest('#smUndo'))undo();else if(t.closest('#smRedo'))redo();
   else if(t.closest('#smProj'))openProjects();else if(t.closest('#smHelpB'))openHelp();
   else if(t.closest('#smSpeed')){speed=speed===1?10:1;$('#smSpeed').innerHTML=`⏩ <span class="lbl">Vitesse<\/span> ×${speed}`;toast(speed>1?'Temps simulé 10 fois plus rapide (ping, tracert…).':'Temps simulé à vitesse normale.')}
   else if(t.closest('#smZin')||t.closest('#smZout')){const r=$('.sm-stage',root).getBoundingClientRect();zoomAt(t.closest('#smZin')?1.25:.8,r.width/2,r.height/2)}
   else if(t.closest('#smFit'))fit()});
  document.addEventListener('keydown',e=>{if(root.closest('[hidden]')||root.hidden)return;const tg=e.target;if(tg&&/INPUT|TEXTAREA/.test(tg.tagName))return;
   if(e.key==='Escape'){if(!$('#smHelp').hidden)$('#smHelp').hidden=true;else if(!$('#smPick').hidden)$('#smPick').hidden=true;else if(W.id)closeWin();else setMode('select')}
   else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}});
  wire();
  if(!ST.cur||!ST.p[ST.cur]){const k=Object.keys(ST.p);ST.cur=k[0]||newProject('Mon premier réseau',starter())}
  openProject(ST.cur)}
 else{drawAll()}
 startLoop()}
window.SIMU_RENDER=render;
window.SIMU_UI={get net(){return net},openProject,addDev,commit,undo,redo,openHelp,openDev,setMode,fit,ST:()=>ST};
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
 return R}
G.SIMU_TESTS=()=>{const R=run(G.SIMU);return{pass:R.filter(x=>x.ok).length,fail:R.filter(x=>!x.ok)}};
if(typeof module!=='undefined'&&require.main===module){const p=require('path');require(p.join(__dirname,'..','simu','engine.js'));require(p.join(__dirname,'..','simu','aide.js'));
 const R=run(G.SIMU);R.forEach(x=>console.log((x.ok?'✓ ':'✗ ')+x.n+(x.ok?'':' → '+x.info)));const f=R.filter(x=>!x.ok).length;console.log(`${R.length-f}/${R.length} OK`);process.exit(f?1:0)}
})(typeof window!=='undefined'?window:globalThis);

/*SIMU_FIN*/
