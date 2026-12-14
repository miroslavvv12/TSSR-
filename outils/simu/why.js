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
   if(tr&&!VL.has(c.al,v)){ob(`Le trunk ${Y.name} ${P} ne laisse pas passer le VLAN ${v} (liste « allowed »).`,`${Y.name} : <code>interface ${P}</code> · <code>switchport trunk allowed vlan add ${v}</code>`);continue}
   if(!SW.inVlan(n,Y,P,v))continue;
   if(STP&&STP.st(Y,P,v)!=='FWD')continue;
   leave(Y,P,tr&&v!==c.nv?v:null)}}
 function down(X,p){const l=n.linkOf(X.id,p);if(!n.cableOk(l)){const o=l.a.d===X.id?l.b:l.a;return[`Le câble ${X.name} ${p} – ${n.devs[o.d].name} ${o.p} n’est pas le bon type (droit / croisé) : le lien reste éteint.`,'Clique sur le câble et choisis le type proposé.']}
  const o=l.a.d===X.id?l.b:l.a,Y=n.devs[o.d],bad=!n.adminUp(X.id,p)?[X,p]:[Y,o.p];
  return[`Le port ${bad[0].name} ${bad[1]} est éteint (shutdown) ou bloqué (err-disabled) : le lien ${X.name} – ${Y.name} est coupé.`,`${bad[0].name} : <code>interface ${bad[1]}</code> · <code>no shutdown</code>`]}
 let guard=0;while(Q.length&&guard++<400){const {X,p,tag}=Q.shift();const l=n.linkOf(X.id,p);if(!l)continue;
  if(!n.portUp(X.id,p)){ob(...down(X,p));continue}
  const o=l.a.d===X.id?l.b:l.a,Y=n.devs[o.d],q=o.p;
  if(isSw(Y)){const c=SW.ifc(Y,q),tr=SW.eff(n,Y,q)==='trunk';let v;
   if(tr){v=tag!=null?tag:c.nv;if(!VL.has(c.al,v)){ob(`Le trunk ${Y.name} ${q} refuse le VLAN ${v}.`,`${Y.name} : <code>interface ${q}</code> · <code>switchport trunk allowed vlan add ${v}</code>`);continue}}
   else{if(tag!=null&&tag!==c.av){ob(`${Y.name} ${q} est en mode access (VLAN ${c.av}) mais reçoit des trames étiquetées VLAN ${tag} de ${X.name} : ce port devrait être un trunk.`,`${Y.name} : <code>interface ${q}</code> · <code>switchport mode trunk</code>`);continue}v=c.av}
   if(!SW.vlanOk(Y,v)){ob(`Le VLAN ${v} n’existe pas sur ${Y.name} : ses ports dans ce VLAN restent inactifs.`,`${Y.name} : <code>vlan ${v}</code>`);continue}
   enterSw(Y,q,v);continue}
  if(isR(Y)){const I=L3.ifs(n,Y).filter(x=>x.n.split('.')[0]===q);
   const hit=tag==null?I.find(x=>x.vlan==null||x.nat):I.find(x=>x.vlan===tag&&!x.nat);
   if(!hit){ob(tag!=null?`${Y.name} reçoit sur ${q} des trames du VLAN ${tag}, mais aucune sous-interface n’a « encapsulation dot1Q ${tag} » avec une adresse.`:`${Y.name} reçoit sur ${q} des trames sans étiquette, mais ${q} n’a pas d’adresse IP (seulement des sous-interfaces ?) : le port du switch en face devrait être un trunk.`,tag!=null?`${Y.name} : <code>interface ${q}.${tag}</code> · <code>encapsulation dot1Q ${tag}</code> · <code>ip address …</code>`:'');continue}
   E.push({d:Y,n:hit.n});continue}
  if(isH(Y)){if(tag!=null){ob(`${Y.name} reçoit des trames étiquetées (VLAN ${tag}) : un PC ne les comprend pas. Le port du switch vers ${Y.name} devrait être en access.`,'');continue}E.push({d:Y,n:'Fa0'})}}
 return{E,O}}

/* au passage : interfaces configurées mais coupées sur un routeur (cause fréquente d'une route disparue) */
function ifDown(n,d,add){if(!isR(d))return;for(const nm of RTR.names(d)){const c=RTR.ifc(d,nm);if(!c.ip||nm.startsWith('Lo'))continue;if(RTR.up(n,d,nm))continue;const ph=nm.split('.')[0];
 if(c.shut)add('ko',d.name,`Au passage : ${nm} (${c.ip}) est éteinte (shutdown) ; les routes qui passaient par là ont disparu.`,`${d.name} : <code>interface ${nm}</code> · <code>no shutdown</code>`);
 else if(ph.startsWith('Se')&&n.portUp(d.id,ph))add('ko',d.name,`Au passage : la liaison série ${ph} est « up / down » (pas d’horloge côté DCE) : les voisins et les routes de ce côté ont disparu.`,`Côté DCE (<code>show controllers ${ph.replace('Se','serial ')}</code>) : <code>clock rate 64000</code>`);
 else add('ko',d.name,`Au passage : ${nm} est « down » (câble débranché, mauvais type, ou port éteint en face).`,'Vérifie le câble et le port en face (<code>show ip interface brief</code>).')}}
function ifTxt(d,i){return isH(d)?'sa carte réseau':i}
function aclCheck(n,d,ifn,dir,P,add){const c=RTR.ifc(d,ifn),key=dir==='in'?c.acin:c.acout;if(!key||!S.ACL)return true;
 const A=d.cfg.run.acls&&d.cfg.run.acls[key];if(!A||!A.r||!A.r.length){add('i',d.name,`L’ACL ${key} est appliquée en ${dir==='in'?'entrée':'sortie'} sur ${ifn} mais n’existe pas (ou est vide) : tout passe.`);return true}
 const ok=S.ACL.ok(d,key,S.ACL.pk({type:'ip',ip:{src:P.src,dst:P.dst,proto:'icmp',ttl:128,icmp:{type:8,code:0,id:1,seq:1}}}),false);
 if(!ok){add('ko',d.name,`L’ACL ${key} (en ${dir==='in'?'entrée':'sortie'} sur ${ifn}) refuse ce paquet (${ip.s(P.src)} → ${ip.s(P.dst)}, ICMP) : ${d.name} le jette et renvoie « Destination host unreachable ».`,`Regarde <code>show access-lists ${key}</code> sur ${d.name} : ajoute une ligne permit pour ce trafic avant le refus (ou retire l’ACL si elle n’est pas voulue). Rappel : chaque ACL se termine par un refus implicite.`);return false}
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
   if(r.err){add('ko',cur.name,`${cur.name} n’a aucune route vers ${ip.s(P.dst)} : il jette le paquet et renvoie « Destination net unreachable » (U sur un routeur).`,`Regarde <code>show ip route</code> sur ${cur.name}. Il manque une route vers ce réseau : route statique (<code>ip route réseau masque prochain-saut</code>), route par défaut, ou un « network » oublié dans RIP / OSPF (vérifie <code>show ip protocols</code> et les voisins).`);ifDown(n,cur,add);return{ok:false}}
   add('ok',cur.name,`${cur.name} trouve la route ${r.r.c} ${pfx(r.r.n,r.r.p)} dans sa table : sortie par ${r.i.n}${r.nh!==P.dst?', prochain saut '+ip.s(r.nh):' (réseau directement branché)'}.`);
   {const pv=x=>(x>>>24)===10||(x>>>20)===0xAC1||(x>>>16)===0xC0A8;if(r.r.p===0&&isR(cur)&&RTR.ifc(cur,r.i.n).nat==='out'&&pv(P.dst)){add('ko',cur.name,`${cur.name} n’a pas de route précise vers ${ip.s(P.dst)} (adresse privée, donc interne) : il utilise sa route par défaut et envoie le paquet vers Internet, où il sera perdu.`,`Regarde <code>show ip route</code> sur ${cur.name} : la route vers ce réseau interne manque (route statique, ou « network » oublié dans RIP / OSPF, voisin absent).`);ifDown(n,cur,add);return{ok:false}}}
   if(isR(cur)&&!aclCheck(n,cur,r.i.n,'out',P,add))return{ok:false};
   if(dir==='aller'&&isR(cur)&&inI){const ci=RTR.ifc(cur,inI.n).nat,co=RTR.ifc(cur,r.i.n).nat;
    if(ci==='in'&&co==='out'){const g=natOut(n,cur,P.src,r.i.n);if(g){add('i',cur.name,`${cur.name} traduit l’adresse source ${ip.s(P.src)} en ${ip.s(g.g)} (${g.how}) : sur Internet, c’est cette adresse qu’on voit.`);NATS.push({r:cur.id,l:P.src,g:g.g});P=Object.assign({},P,{src:g.g})}
     else add('i',cur.name,`${cur.name} : ${inI.n} est « inside » et ${r.i.n} « outside », mais aucune règle NAT ne correspond à ${ip.s(P.src)} : l’adresse privée sort telle quelle et la réponse ne pourra pas revenir.`)}}}
  else{r=L3.route(n,cur,P.dst);
   if(r.err){const why={noip:`${cur.name} n’a pas d’adresse IP.`,nogw:`${ip.s(P.dst)} n’est pas dans le réseau de ${cur.name} et ${cur.name} n’a pas de passerelle par défaut.`,gwfar:`La passerelle de ${cur.name} n’est pas dans son réseau (adresse ou masque faux).`}[r.err]||r.err;
    add('ko',cur.name,why,isH(cur)?`Configuration IP de ${cur.name} : vérifie l’adresse, le masque et la passerelle (<code>ipconfig</code>).`:`${cur.name} : <code>ip default-gateway …</code>`);return{ok:false}}
   const A=isH(cur)?HOST.addr(cur):null;
   add('ok',cur.name,r.nh===P.dst?`${ip.s(P.dst)} est dans le même réseau que ${cur.name}${A?' ('+pfx(ip.net(A.a,A.p),A.p)+')':''} : envoi direct (ARP pour trouver son adresse MAC).`:`${ip.s(P.dst)} est dans un autre réseau : ${cur.name} envoie le paquet à sa passerelle ${ip.s(r.nh)}.`)}
  if(!r.i.up){const ph=r.i.n.split('.')[0],c=isR(cur)?RTR.ifc(cur,r.i.n):null;
   const t=c&&c.shut?`${r.i.n} est éteinte (shutdown).`:ph.startsWith('Se')&&n.portUp(cur.id,ph)?`La liaison série ${ph} est « up / down » : pas d’horloge (clock rate) côté DCE.`:`${ifTxt(cur,r.i.n)==='sa carte réseau'?'Le câble':'Le lien de '+r.i.n} est débranché, du mauvais type ou éteint en face.`;
   add('ko',cur.name,`${cur.name} ne peut pas envoyer : ${t}`,c&&c.shut?`${cur.name} : <code>interface ${r.i.n}</code> · <code>no shutdown</code>`:ph.startsWith('Se')?`Côté DCE : <code>interface ${ph}</code> · <code>clock rate 64000</code> (vérifie avec <code>show controllers</code>).`:'Vérifie le câble et l’état des deux ports (voyants, <code>show ip interface brief</code>).');return{ok:false}}
  const o=owner(n,r.nh);
  if(!o){add('ko',cur.name,`Personne n’a l’adresse ${ip.s(r.nh)} : la demande ARP de ${cur.name} reste sans réponse (le ping affiche « Request timed out »).`,r.nh===P.dst?`Vérifie l’adresse de destination (faute de frappe ?) et que l’appareil est allumé et configuré.`:isH(cur)&&cur.cfg.dhcp?`${cur.name} a reçu cette passerelle du serveur DHCP : vérifie « default-router » dans le pool (<code>show running-config</code>, section ip dhcp pool), corrige-le, puis <code>ipconfig /renew</code> sur le poste.`:`Vérifie la passerelle de ${cur.name} : elle doit être l’adresse exacte de l’interface du routeur dans ce réseau (et cette interface doit être allumée).`);ifDown(n,cur,add);return{ok:false}}
  if(r.i.p2p){const l=n.linkOf(cur.id,r.i.n.split('.')[0]);const pe=l&&(l.a.d===cur.id?l.b:l.a);if(!pe||pe.d!==o.d.id){add('ko',cur.name,`${ip.s(r.nh)} n’est pas au bout de la liaison série ${r.i.n}.`,'Vérifie les adresses des deux côtés de la liaison.');return{ok:false}}
   add('ok',cur.name,`Liaison série : le paquet arrive à ${o.d.name} (${o.i.n}).`)}
  else{const L=l2(n,cur,r.i),hit=L.E.find(e=>e.d.id===o.d.id&&(e.n===o.i.n||o.i.n==null));
   if(!hit){add('ko',cur.name,`La trame de ${cur.name} n’arrive pas jusqu’à ${o.d.name} (${o.i.n}, ${ip.s(r.nh)}) dans le réseau local.`+(L.O.length?'':' Aucun obstacle évident : vérifie le câblage et le VLAN de chaque port.'),'');
    for(const x of L.O)add('ko','',x.t,x.fix);
    if(!L.O.length&&L.E.length)add('i','',`Ce que ${cur.name} peut joindre dans son réseau local : ${L.E.map(e=>e.d.name+(isH(e.d)?'':' '+e.n)).join(', ')}.`);
    return{ok:false}}
   add('ok',o.d.name,`La trame traverse le réseau local et arrive à ${o.d.name}${isH(o.d)?'':' sur '+o.i.n}.`)}
  cur=o.d;inI=o.i}
 add('ko','',`Le paquet tourne en rond (plus de 20 sauts) : boucle de routage, le TTL finit par s’épuiser.`,'Compare les tables de routage (<code>show ip route</code>) : deux routeurs se renvoient le paquet.');return{ok:false}}

function why(net0,fromId,dstStr){const n=Net.from(net0.toJSON());
 for(const d of Object.values(n.devs))if(d.cfg.dhcp&&!d.cfg.ptdhcp&&n.portUp(d.id,'Fa0')&&!d.dh)S.DHCPC.start(n,d);n.run(60000);
 const steps=[],add=(lvl,who,t,fix)=>steps.push({lvl,who,t,fix:fix||''});const src=n.devs[fromId];
 let dst=ip.n(dstStr);if(dst==null){const D=Object.values(n.devs).find(d=>d.name.toLowerCase()===String(dstStr).trim().toLowerCase());const A=D&&(isH(D)?HOST.addr(D):L3.ifs(n,D)[0]);if(A)dst=A.a}
 if(!src||dst==null)return{err:'Destination inconnue : tape une adresse IP (ex. 192.168.1.1) ou le nom d’un appareil.'};
 const real=S.reach?S.reach(net0,fromId,ip.s(dst)):null;
 if(isH(src)){const A=HOST.addr(src);
  if(src.cfg.dhcp&&(!src.dh||src.dh.apipa)){add('ko',src.name,`${src.name} est en DHCP mais n’a reçu aucune adresse${src.dh&&src.dh.apipa?' : il s’est donné une adresse APIPA 169.254.x.x':''}. Sans adresse valide, il ne peut rien joindre hors de son câble.`,'Vérifie le serveur DHCP (pool, network, interface allumée), le VLAN du port et, si le serveur est sur un autre réseau, l’agent de relais (<code>ip helper-address</code>). Puis <code>ipconfig /renew</code>.');return{steps,real,ok:false,dst:ip.s(dst)}}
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
