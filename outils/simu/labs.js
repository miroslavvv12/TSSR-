/* Simulateur réseau — étape 6 : « Diagnostiquer » (pannes courantes expliquées), test des pings entre tous les PC, et labs guidés
   corrigés automatiquement sur la carte (code original ; topologies et consignes écrites pour cette appli). */
(function(G){
const S=G.SIMU;if(!S)return;
const {ip,ROLES,L3,RT,Net,VL}=S;const SW=ROLES.switch,RTR=ROLES.router,HOST=ROLES.host;
const isR=d=>d.type==='router',isSw=d=>d.role===SW,isH=d=>d.role===HOST;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pfx=(a,p)=>ip.s(ip.net(a,p))+'/'+p;
const cmd=(mode,...L)=>`<span class="dg-mode">${esc(mode)}</span>`+L.map(x=>`<code>${esc(x)}</code>`).join(' ');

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
  if(!net.cableOk(l)){const g=S.cableFor(A,B,l.a.p);add('ko',A,`Mauvais câble entre ${A.name} et ${B.name}`,`C’est un câble ${S.CABLES[l.kind]} ; entre ${S.TYPES[A.type].nom.toLowerCase()} et ${S.TYPES[B.type].nom.toLowerCase()} il faut un câble <b>${S.CABLES[g]}</b> (droit = équipements différents, croisé = semblables ou routeur–PC). Le lien reste éteint.`,'Touche le câble sur la carte → « Mettre un câble '+S.CABLES[g]+' ».');continue}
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
  if(c.dhcp){if(d.dh&&d.dh.apipa){add('ko',d,`${d.name} n’a pas reçu d’adresse DHCP (APIPA ${ip.s(d.dh.a)})`,dhcpWhy(net,d),'Corrige, puis sur le PC : Configuration IP → « Renouveler » (ou <code>ipconfig /renew</code>).')}continue}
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
  if(O_.on(A)&&O_.on(B)){const aa=O_.area(A,ia),ab=O_.area(B,ib);if(aa!=null&&ab!=null&&aa!==ab)add('ko',A,`OSPF : zones différentes entre ${A.name} et ${B.name}`,`${esc(A.name)} met ce lien dans la zone ${aa}, ${esc(B.name)} dans la zone ${ab} : ils ne deviendront jamais voisins.`,'Même <code>area</code> dans la ligne network des deux côtés.');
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
 const far=pools.find(q=>q.x!==gw.d);if(far&&!(c.helper||[]).length)return`Le pool est sur ${esc(far.x.name)}, dans un autre réseau. Une demande DHCP (diffusion) ne traverse pas un routeur : il faut un agent de relais sur ${esc(gw.d.name)} ${gw.i.n} : <code>ip helper-address</code> + adresse du serveur.`;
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
  'Sur chaque routeur : mode configuration, puis chaque interface : adresse + masque, puis l’allumer.','<code>interface g0/0</code> · <code>ip address 192.168.1.254 255.255.255.0</code> · <code>no shutdown</code> (même chose pour chaque interface ; /30 = 255.255.255.252)',
  n=>rif(n,'r1','Gi0/0','192.168.1.254',24)&&rif(n,'r1','Se0/0/0','10.0.0.1',30)&&rif(n,'r2','Se0/0/0','10.0.0.2',30)&&rif(n,'r2','Se0/0/1','10.0.0.5',30)&&rif(n,'r3','Se0/0/1','10.0.0.6',30)&&rif(n,'r3','Gi0/0','192.168.3.254',24)),
 T('Sur R1 et R2 : mets l’horloge (clock rate 64000) du côté DCE de chaque câble série. Les deux liaisons série doivent passer « up/up ».','Un câble série a deux bouts : le DCE donne le rythme (l’horloge), l’autre le suit. Pour savoir de quel côté tu es : show controllers serial 0/0/0 sur le routeur.','R1 → Terminal : <code>interface s0/0/0</code> · <code>clock rate 64000</code> ; R2 → Terminal : <code>interface s0/0/1</code> · <code>clock rate 64000</code>',
  n=>rup(n,'r1','Se0/0/0')&&rup(n,'r2','Se0/0/1')&&rup(n,'r3','Se0/0/1'))];
const PING3=T('Test final : depuis PC-A, ping vers PC-C (192.168.3.10) réussi.','Clique sur PC-A → Invite de commandes.','PC-A : <code>ping 192.168.3.10</code> (le 1er essai peut échouer : le temps que les appareils apprennent les adresses MAC)',n=>pinged(n,'pa','192.168.3.10'),{stick:1});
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
   T('Sur PC1 : adresse IP 192.168.1.1, masque 255.255.255.0.','Clique sur PC1 → onglet Configuration IP → Statique.','PC1 → Configuration IP : adresse <code>192.168.1.1</code>, masque <code>255.255.255.0</code> (ou /24). Pas besoin de passerelle : tout le monde est dans le même réseau.',n=>hip(n,'p1','192.168.1.1',24)),
   T('Sur PC2 : adresse IP 192.168.1.2, même masque que PC1.','Même réseau que PC1 : seul le dernier nombre change.','PC2 → Configuration IP : adresse <code>192.168.1.2</code>, masque <code>255.255.255.0</code>.',n=>hip(n,'p2','192.168.1.2',24)),
   T('Test final : depuis PC1, ping vers PC2 (192.168.1.2) réussi.','Clique sur PC1 → Invite de commandes.','PC1 : <code>ping 192.168.1.2</code> → 4 lignes « Reply from 192.168.1.2 ».',n=>pinged(n,'p1','192.168.1.2'),{stick:1})],
  recap:['Câble droit entre un PC et un switch.','Même réseau = même début d’adresse avec le même masque.','Pas de passerelle nécessaire pour parler à son propre réseau.']},
 {id:'s2',niv:'Débutant',t:'Switch administrable',dur:25,
  notion:{quoi:'On donne une adresse IP au switch (interface VLAN 1) pour pouvoir le gérer à distance, et on protège ses accès.',mots:[['Interface VLAN 1 (SVI)','Interface virtuelle du switch, qui porte son adresse de gestion. Elle est éteinte au départ : no shutdown.'],['enable secret','Mot de passe chiffré pour passer en mode privilégié (#).'],['line vty','Les lignes d’accès à distance (telnet, SSH). Sans mot de passe + login, personne ne peut s’y connecter.']]},
  topo:()=>mk(n=>{n.add('switch',{id:'sw',name:'Switch',x:350,y:120});pc(n,'p1','PC1',350,320,{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'});n.link('p1','Fa0','sw','Fa0/1')}),
  tasks:[T('Sur le switch : donne-lui le nom SW-COMPTA.','Clique sur le switch → Terminal. Le nom se règle en configuration globale (invite <code>(config)#</code>).','<code>enable</code> · <code>configure terminal</code> · <code>hostname SW-COMPTA</code>',n=>D(n,'sw').cfg.run.host==='SW-COMPTA'),
   T('Sur SW-COMPTA : protège le mode privilégié (#) par un mot de passe chiffré (enable secret, mot de passe au choix).','Utilise « secret » et pas « password » : secret est chiffré dans la configuration.','En <code>(config)#</code> : <code>enable secret cisco</code>',n=>!!D(n,'sw').cfg.run.secret),
   T('Sur SW-COMPTA : protège la console par un mot de passe, et demande-le à la connexion (login).','On entre dans la ligne console (le câble bleu), on donne le mot de passe, puis login pour qu’il soit demandé.','<code>line console 0</code> · <code>password cisco</code> · <code>login</code> · <code>exit</code>',n=>{const c=D(n,'sw').cfg.run.con;return!!c.pw&&c.login}),
   T('Sur SW-COMPTA : donne une adresse de gestion au switch : interface VLAN 1 en 192.168.1.250 / 255.255.255.0, allumée.','Un switch n’a pas d’adresse sur ses ports : on lui en donne une sur l’interface VLAN 1, pour pouvoir le joindre. Elle est éteinte au départ.','<code>interface vlan 1</code> · <code>ip address 192.168.1.250 255.255.255.0</code> · <code>no shutdown</code> · <code>exit</code>',n=>{const s=D(n,'sw').cfg.run.svi['1'];return s&&s.ip==='192.168.1.250'&&ip.maskP(s.mask)===24&&!s.shut}),
   T('Sur SW-COMPTA : passerelle par défaut 192.168.1.254.','Le switch ne sait pas router : on lui indique la passerelle, en configuration globale, pour qu’il puisse répondre à d’autres réseaux.','En <code>(config)#</code> : <code>ip default-gateway 192.168.1.254</code>',n=>D(n,'sw').cfg.run.dgw==='192.168.1.254'),
   T('Sur SW-COMPTA : autorise l’accès à distance (lignes vty 0 à 15) avec un mot de passe et login.','Les lignes vty servent aux connexions à distance (Telnet, SSH). Même principe que la console.','<code>line vty 0 15</code> · <code>password cisco</code> · <code>login</code> · <code>exit</code>',n=>{const c=D(n,'sw').cfg.run.vty;return!!c.pw&&c.login}),
   T('Test : depuis PC1, ping vers le switch (192.168.1.250) réussi.','Clique sur PC1 → Invite de commandes.','PC1 : <code>ping 192.168.1.250</code>',n=>pinged(n,'p1','192.168.1.250'),{stick:1}),
   T('Sur SW-COMPTA : sauvegarde la configuration.','Sans sauvegarde, tout est perdu au redémarrage. On revient en mode # (end) avant.','<code>end</code> · <code>copy running-config startup-config</code> (Entrée pour confirmer)',n=>saved(n,'sw'),{ptw:'Pour la vérifier, colle aussi « show startup-config » du switch.'})],
  recap:['hostname, enable secret, line console 0 / line vty 0 15 + password + login.','interface vlan 1 + ip address + no shutdown = adresse de gestion.','ip default-gateway pour un switch de niveau 2.','copy running-config startup-config pour sauvegarder.']},
 {id:'s3',niv:'Facile',t:'VLAN et trunk',dur:30,
  notion:{quoi:'Deux services (Compta en VLAN 10, RH en VLAN 20) répartis sur deux switchs reliés par un trunk.',mots:[['VLAN','Réseau local virtuel : des ports d’un même switch séparés comme s’ils étaient sur deux switchs différents.'],['Port access','Port d’un seul VLAN, pour un PC.'],['Trunk (802.1Q)','Lien qui transporte plusieurs VLAN ; chaque trame porte une étiquette avec son numéro de VLAN.']]},
  topo:()=>mk(n=>{n.add('switch',{id:'s1',name:'SW1',x:190,y:120});n.add('switch',{id:'s2',name:'SW2',x:530,y:120});
   pc(n,'pa','PC-A',90,300,{ip:'192.168.10.1',mask:'255.255.255.0'});pc(n,'pb','PC-B',270,300,{ip:'192.168.20.1',mask:'255.255.255.0'});pc(n,'pc','PC-C',450,300,{ip:'192.168.10.2',mask:'255.255.255.0'});pc(n,'pd','PC-D',630,300,{ip:'192.168.20.2',mask:'255.255.255.0'});
   n.link('pa','Fa0','s1','Fa0/1');n.link('pb','Fa0','s1','Fa0/2');n.link('pc','Fa0','s2','Fa0/1');n.link('pd','Fa0','s2','Fa0/2');n.link('s1','Gi0/1','s2','Gi0/1')}),
  tasks:[T('Sur SW1 puis sur SW2 : crée le VLAN 10 nommé COMPTA et le VLAN 20 nommé RH.','Clique sur chaque switch → Terminal. Les VLAN se créent en configuration globale, sur les deux switchs.','<code>enable</code> · <code>configure terminal</code> · <code>vlan 10</code> · <code>name COMPTA</code> · <code>vlan 20</code> · <code>name RH</code> · <code>exit</code>',n=>['s1','s2'].every(s=>swv(n,s,10,'COMPTA')&&swv(n,s,20,'RH'))),
   T('Sur SW1 et SW2 : mets le port Fa0/1 dans le VLAN 10 et le port Fa0/2 dans le VLAN 20 (ports des PC, en mode access).','Un port « access » appartient à un seul VLAN : c’est le cas d’un port de PC. On entre dans le port, on le met en access, puis on choisit le VLAN.','<code>interface fa0/1</code> · <code>switchport mode access</code> · <code>switchport access vlan 10</code> · <code>interface fa0/2</code> · <code>switchport mode access</code> · <code>switchport access vlan 20</code>',n=>['s1','s2'].every(s=>acc(n,s,'Fa0/1',10)&&acc(n,s,'Fa0/2',20))),
   T('Sur SW1 et SW2 : mets le port Gi0/1 (le câble entre les deux switchs) en trunk.','Un trunk transporte plusieurs VLAN sur un seul câble. Il faut le régler des deux côtés.','<code>interface gi0/1</code> · <code>switchport mode trunk</code>',n=>trk(n,'s1','Gi0/1')&&trk(n,'s2','Gi0/1')),
   T('Test : depuis PC-A, ping vers PC-C (192.168.10.2 : même VLAN, autre switch) réussi.','Clique sur PC-A → Invite de commandes.','PC-A : <code>ping 192.168.10.2</code>',n=>pinged(n,'pa','192.168.10.2'),{stick:1}),
   T('Test : depuis PC-B, ping vers PC-D (192.168.20.2) réussi.','Clique sur PC-B → Invite de commandes.','PC-B : <code>ping 192.168.20.2</code>',n=>pinged(n,'pb','192.168.20.2'),{stick:1})],
  recap:['vlan + name crée le VLAN ; switchport access vlan y range un port.','switchport mode trunk sur les liens entre switchs.','show vlan brief et show interfaces trunk pour vérifier.']},
 {id:'s4',niv:'Moyen',t:'Router-on-a-stick',dur:35,
  notion:{quoi:'Un seul câble entre le routeur et le switch transporte deux VLAN ; le routeur a une sous-interface par VLAN et route entre eux.',mots:[['Sous-interface','Interface virtuelle (g0/0.10) créée sur un port physique, une par VLAN.'],['encapsulation dot1Q','Dit à la sous-interface quel VLAN elle sert (étiquette 802.1Q).'],['Passerelle','Adresse du routeur dans le réseau du PC : la sortie vers les autres réseaux.']]},
  topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:330,y:20});n.add('switch',{id:'sw1',name:'SW1',x:330,y:220});
   pc(n,'pa','PC-10',170,390,{ip:'192.168.10.1',mask:'255.255.255.0',gw:'192.168.10.254'});pc(n,'pb','PC-20',490,390,{ip:'192.168.20.1',mask:'255.255.255.0',gw:'192.168.20.254'});
   n.link('r1','Gi0/0','sw1','Gi0/1');n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2')}),
  tasks:[T('Sur SW1 : port Fa0/1 dans le VLAN 10, port Fa0/2 dans le VLAN 20 (mode access).','Clique sur SW1 → Terminal. Si le VLAN n’existe pas, switchport access vlan le crée.','<code>enable</code> · <code>configure terminal</code> · <code>interface fa0/1</code> · <code>switchport mode access</code> · <code>switchport access vlan 10</code> · <code>interface fa0/2</code> · <code>switchport mode access</code> · <code>switchport access vlan 20</code>',n=>acc(n,'sw1','Fa0/1',10)&&acc(n,'sw1','Fa0/2',20)),
   T('Sur SW1 : mets le port Gi0/1 (le câble vers R1) en trunk.','Ce câble doit transporter les deux VLAN jusqu’au routeur.','<code>interface gi0/1</code> · <code>switchport mode trunk</code>',n=>trk(n,'sw1','Gi0/1')),
   T('Sur R1 : allume le port physique G0/0 (sans lui donner d’adresse).','Clique sur R1 → Terminal. Les sous-interfaces (G0/0.10, G0/0.20) ne marchent que si le port physique est allumé.','<code>enable</code> · <code>configure terminal</code> · <code>interface g0/0</code> · <code>no shutdown</code>',n=>!RTR.ifc(D(n,'r1'),'Gi0/0').shut),
   T('Sur R1 : crée la sous-interface G0/0.10 pour le VLAN 10, avec l’adresse 192.168.10.254 / 255.255.255.0 (la passerelle du VLAN 10).','Une sous-interface est un « morceau » du port G0/0, un par VLAN. D’abord on dit quel VLAN elle reçoit (encapsulation), ensuite on lui donne l’adresse.','<code>interface g0/0.10</code> · <code>encapsulation dot1Q 10</code> · <code>ip address 192.168.10.254 255.255.255.0</code>',n=>{const c=RTR.ifc(D(n,'r1'),'Gi0/0.10');return!!c.enc&&c.enc.v===10&&c.ip==='192.168.10.254'&&ip.maskP(c.mask)===24}),
   T('Sur R1 : crée la sous-interface G0/0.20 pour le VLAN 20, avec l’adresse 192.168.20.254 / 255.255.255.0.','Même chose que pour le VLAN 10.','<code>interface g0/0.20</code> · <code>encapsulation dot1Q 20</code> · <code>ip address 192.168.20.254 255.255.255.0</code>',n=>{const c=RTR.ifc(D(n,'r1'),'Gi0/0.20');return!!c.enc&&c.enc.v===20&&c.ip==='192.168.20.254'&&ip.maskP(c.mask)===24}),
   T('Test final : depuis PC-10, ping vers PC-20 (192.168.20.1, autre VLAN) réussi.','Le paquet monte au routeur par le VLAN 10 et redescend par le VLAN 20. Clique sur PC-10 → Invite de commandes.','PC-10 : <code>ping 192.168.20.1</code>',n=>pinged(n,'pa','192.168.20.1'),{stick:1})],
  recap:['Port du switch vers le routeur en trunk.','Une sous-interface par VLAN : encapsulation dot1Q N puis ip address.','La passerelle des PC = l’adresse de la sous-interface de leur VLAN.']},
 {id:'s5',niv:'Moyen',t:'Routes statiques',dur:40,
  notion:{quoi:'Trois routeurs en ligne : chacun ne connaît que ses réseaux directement branchés ; on lui indique les autres à la main.',mots:[['Route statique','ip route réseau masque prochain-saut : « pour aller vers ce réseau, passe par ce voisin ».'],['Route par défaut','ip route 0.0.0.0 0.0.0.0 prochain-saut : pour tout réseau inconnu.'],['DCE / DTE','Les deux bouts d’un câble série ; le DCE donne l’horloge (clock rate).']]},
  topo:topo3,tasks:[...IF3,
   T('Sur R1 : ajoute une route pour joindre le réseau 192.168.3.0/24 (le LAN de R3), en passant par R2 (10.0.0.2).','Un routeur ne connaît que les réseaux branchés sur lui. Pour les autres, on lui donne une route : réseau, masque, puis l’adresse du routeur voisin.','R1 → Terminal : <code>ip route 192.168.3.0 255.255.255.0 10.0.0.2</code> (ou une route par défaut : <code>ip route 0.0.0.0 0.0.0.0 10.0.0.2</code>)',n=>knows(n,'r1','192.168.3.0/24')),
   T('Sur R3 : ajoute une route vers 192.168.1.0/24 (le LAN de R1), en passant par R2 (10.0.0.5).','Il faut aussi le chemin du retour, sinon les réponses se perdent.','R3 → Terminal : <code>ip route 192.168.1.0 255.255.255.0 10.0.0.5</code> (ou une route par défaut)',n=>knows(n,'r3','192.168.1.0/24')),
   T('Sur R2 : ajoute les routes vers les deux LAN (192.168.1.0/24 par R1 et 192.168.3.0/24 par R3).','R2 est au milieu : il lui faut une route de chaque côté.','R2 → Terminal : <code>ip route 192.168.1.0 255.255.255.0 10.0.0.1</code> · <code>ip route 192.168.3.0 255.255.255.0 10.0.0.6</code>',n=>knows(n,'r2','192.168.1.0/24')&&knows(n,'r2','192.168.3.0/24')),
   PING3],
  recap:['Chaque routeur doit connaître l’aller ET le retour.','Le prochain saut est l’adresse du voisin, dans le réseau commun.','show ip route : C = branché, S = statique.']},
 {id:'s6',niv:'Moyen',t:'Routage dynamique RIP v2',dur:35,
  notion:{quoi:'Les mêmes trois routeurs, mais ils s’échangent leurs routes tout seuls avec RIP.',mots:[['RIP','Protocole de routage : chaque routeur envoie sa table à ses voisins toutes les 30 s. Métrique = nombre de sauts (15 max).'],['network','Active RIP sur les interfaces de ce réseau (par classe) et annonce ce réseau.'],['no auto-summary','Empêche RIP v2 de résumer les réseaux par classe.']]},
  topo:topo3,tasks:[...IF3,
   T('Sur R1, R2 et R3 : active RIP version 2, sans résumé automatique (no auto-summary).','Clique sur chaque routeur → Terminal. RIP est un protocole de routage : les routeurs s’échangent leurs réseaux tout seuls.','<code>router rip</code> · <code>version 2</code> · <code>no auto-summary</code>',n=>['r1','r2','r3'].every(r=>{const c=D(n,r).cfg.run.rip;return c&&c.v===2&&!c.auto})),
   T('Sur chaque routeur : annonce ses réseaux branchés dans RIP (commande network).','Toujours dans <code>router rip</code>. Une ligne network par réseau branché, écrit par classe (10.0.0.0, 192.168.1.0…).','R1 : <code>network 192.168.1.0</code> · <code>network 10.0.0.0</code> ; R2 : <code>network 10.0.0.0</code> ; R3 : <code>network 10.0.0.0</code> · <code>network 192.168.3.0</code>',
    n=>knowsBy(n,'r1','192.168.3.0/24','R')&&knowsBy(n,'r3','192.168.1.0/24','R')),
   T('Sur R1 et R3 : n’envoie pas de messages RIP vers les PC (passive-interface sur G0/0).','Les PC n’ont rien à faire des mises à jour RIP : on rend « passive » l’interface qui va vers eux.','Dans <code>router rip</code> : <code>passive-interface g0/0</code>',n=>(D(n,'r1').cfg.run.rip||{pas:[]}).pas.includes('Gi0/0')&&(D(n,'r3').cfg.run.rip||{pas:[]}).pas.includes('Gi0/0')),
   PING3],
  recap:['router rip · version 2 · no auto-summary · network par réseau branché.','Routes « R » dans show ip route, distance 120.','passive-interface vers les PC.']},
 {id:'s7',niv:'Moyen',t:'OSPF en zone 0',dur:35,
  notion:{quoi:'Les trois routeurs utilisent OSPF : chacun connaît toute la carte et calcule le plus court chemin.',mots:[['OSPF','Protocole à état de liens ; les voisins se découvrent par des Hello (10 s) ; coût = 10^8 / débit.'],['Masque générique','L’inverse du masque : 0.0.0.255 pour un /24, 0.0.0.3 pour un /30.'],['area 0','La zone principale d’OSPF.']]},
  topo:topo3,tasks:[...IF3,
   T('Sur R1, R2 et R3 : active OSPF (processus 1) et annonce chaque réseau branché dans la zone 0.','Dans <code>router ospf 1</code>, une ligne network par réseau : adresse du réseau + masque générique (l’inverse du masque : 0.0.0.255 pour un /24, 0.0.0.3 pour un /30) + area 0.','R1 : <code>router ospf 1</code> · <code>network 192.168.1.0 0.0.0.255 area 0</code> · <code>network 10.0.0.0 0.0.0.3 area 0</code> (même principe sur R2 et R3 avec leurs réseaux)',
    n=>knowsBy(n,'r1','192.168.3.0/24','O')&&knowsBy(n,'r3','192.168.1.0/24','O')),
   T('Donne un identifiant OSPF (router-id) à chaque routeur : 1.1.1.1 pour R1, 2.2.2.2 pour R2, 3.3.3.3 pour R3.','Dans <code>router ospf 1</code>. Si tu le tapes après les network, il faut relancer OSPF : clear ip ospf process (en mode #).','<code>router-id 1.1.1.1</code> (puis, si besoin : <code>end</code> · <code>clear ip ospf process</code> · <code>yes</code>)',n=>['1.1.1.1','2.2.2.2','3.3.3.3'].every((x,i)=>{const d=D(n,'r'+(i+1));return d.ospf&&d.ospf.rid===ip.n(x)})),
   PING3],
  recap:['router ospf 1 · network adresse masque-générique area 0.','show ip ospf neighbor : FULL = voisin complet.','Routes « O » dans show ip route, distance 110.']},
 {id:'s8',niv:'Avancé',t:'DHCP avec agent de relais',dur:40,
  notion:{quoi:'Le serveur DHCP est dans un autre réseau que les PC : le routeur relaie leurs demandes.',mots:[['DHCP','Service qui donne automatiquement une adresse IP, un masque, une passerelle et un DNS aux PC (DISCOVER, OFFER, REQUEST, ACK).'],['Agent de relais','ip helper-address sur l’interface des PC : le routeur transmet leurs demandes (diffusées) au serveur, en unicast.'],['APIPA','Adresse 169.254.x.x que Windows se donne quand aucun serveur DHCP ne répond.']]},
  topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:220,y:110});n.add('router',{id:'r2',name:'R2',x:470,y:110});n.add('switch',{id:'sw1',name:'SW1',x:220,y:250});
   pc(n,'pa','PC1',120,390,{dhcp:true});pc(n,'pb','PC2',320,390,{dhcp:true});n.add('server',{id:'srv',name:'SRV',x:470,y:280,cfg:{ip:'172.16.0.10',mask:'255.255.255.0',gw:'172.16.0.1',dns:'172.16.0.10'}});
   n.link('r1','Gi0/0','sw1','Gi0/1');n.link('pa','Fa0','sw1','Fa0/1');n.link('pb','Fa0','sw1','Fa0/2');n.link('r1','Gi0/1','r2','Gi0/1');n.link('srv','Fa0','r2','Gi0/0')}),
  tasks:[T('Sur R1 et R2 : donne les adresses et allume les ports. R1 : G0/0 192.168.1.1/24 et G0/1 10.0.0.1/30. R2 : G0/1 10.0.0.2/30 et G0/0 172.16.0.1/24.','Sur chaque port : interface, ip address, no shutdown. /24 = 255.255.255.0 ; /30 = 255.255.255.252.','R1 : <code>interface g0/0</code> · <code>ip address 192.168.1.1 255.255.255.0</code> · <code>no shutdown</code> · <code>interface g0/1</code> · <code>ip address 10.0.0.1 255.255.255.252</code> · <code>no shutdown</code> (même principe sur R2)',n=>rif(n,'r1','Gi0/0','192.168.1.1',24)&&rif(n,'r1','Gi0/1','10.0.0.1',30)&&rif(n,'r2','Gi0/1','10.0.0.2',30)&&rif(n,'r2','Gi0/0','172.16.0.1',24)),
   T('Routage : R1 doit connaître 172.16.0.0/24 (le réseau du serveur) et R2 doit connaître 192.168.1.0/24 (le réseau des PC).','Le serveur doit pouvoir répondre aux PC : il faut une route dans chaque sens.','R1 : <code>ip route 172.16.0.0 255.255.255.0 10.0.0.2</code> ; R2 : <code>ip route 192.168.1.0 255.255.255.0 10.0.0.1</code>',n=>knows(n,'r1','172.16.0.0/24')&&knows(n,'r2','192.168.1.0/24')),
   T('Sur le serveur SRV : active le service DHCP et crée un pool pour le réseau des PC (192.168.1.0/24), avec la passerelle 192.168.1.1 et le DNS 172.16.0.10.','Clique sur SRV → onglet Services → Service DHCP : coche Activé, remplis les cases, puis « Ajouter le pool ».','Nom <code>LAN</code> · Première adresse <code>192.168.1.100</code> · Masque <code>255.255.255.0</code> · Passerelle <code>192.168.1.1</code> · DNS <code>172.16.0.10</code> · Nombre <code>50</code>',
    n=>{const v=D(n,'srv').cfg.svc.dhcp;return v.on&&(v.pools||[]).some(p=>ip.n(p.start)!=null&&ip.maskP(p.mask)===24&&ip.net(ip.n(p.start),24)===ip.n('192.168.1.0')&&p.gw==='192.168.1.1')},{pt:'manual',ptw:'Le service DHCP d’un serveur Packet Tracer ne se voit pas dans le texte : vérifie que PC1 reçoit bien une adresse.'}),
   T('Sur R1 : relais DHCP sur G0/0 (le port des PC), vers le serveur 172.16.0.10.','Pourquoi : une demande DHCP est envoyée « à tout le monde » et s’arrête au routeur. Le relais, réglé sur le port où arrivent les PC, la fait suivre au serveur.','R1 → Terminal : <code>interface g0/0</code> · <code>ip helper-address 172.16.0.10</code>',n=>(RTR.ifc(D(n,'r1'),'Gi0/0').helper||[]).includes('172.16.0.10')),
   T('Vérifie que PC1 a reçu une adresse en 192.168.1.x.','Clique sur PC1 → Configuration IP → Renouveler (ou ipconfig /renew dans l’invite de commandes).','PC1 : <code>ipconfig /renew</code> puis <code>ipconfig</code>',n=>{const d=D(n,'pa');if(d&&d.cfg.ptdhcp)return ip.net(ip.n(d.cfg.ip),24)===ip.n('192.168.1.0');return!!(d.dh&&!d.dh.apipa&&ip.net(d.dh.a,24)===ip.n('192.168.1.0'))}),
   T('Sur SRV : service DNS, nom www.tssr.lan → 172.16.0.10. Puis depuis PC1 : ping www.tssr.lan réussi.','Clique sur SRV → onglet Services → Service DNS : coche Activé et ajoute le nom.','SRV → Services → DNS : nom <code>www.tssr.lan</code>, adresse <code>172.16.0.10</code> ; puis PC1 : <code>ping www.tssr.lan</code>',n=>pinged(n,'pa','172.16.0.10'),{stick:1,pt:'manual',ptw:'Le service DNS du serveur ne se voit pas dans le texte : fais le ping www.tssr.lan dans Packet Tracer.'})],
  recap:['Une demande DHCP est une diffusion : elle ne traverse pas un routeur.','ip helper-address sur l’interface côté PC transmet la demande au serveur.','Le serveur a besoin d’une route de retour vers le réseau des PC.']},
 {id:'s9',niv:'Avancé',t:'Spanning Tree (STP)',dur:30,hc:1,
  notion:{quoi:'Trois switchs en triangle : STP bloque un port pour éviter la boucle. On choisit qui est le pont racine.',mots:[['Pont racine','Le switch de plus petite priorité (puis de plus petite MAC). Tous les chemins sont calculés vers lui.'],['Port bloqué (Alternate)','Port coupé par STP pour casser la boucle ; il sert de secours.'],['portfast','Le port passe tout de suite en transmission : seulement vers un PC.']]},
  topo:topoStp,tasks:[T('Regarde quel switch est le pont racine (le switch « chef » de Spanning Tree).','Clique sur un switch → onglet STP, ou tape show spanning-tree. Le pont racine affiche « This bridge is the root ».','Sur chaque switch : <code>show spanning-tree</code>',n=>true,{info:1}),
   T('Sur SW3 : fais-en le pont racine du VLAN 1.','Le pont racine est celui qui a la priorité la plus basse. Root primary la baisse automatiquement.','SW3 → Terminal : <code>spanning-tree vlan 1 root primary</code> (ou <code>spanning-tree vlan 1 priority 4096</code>)',n=>['s1','s2','s3'].every(s=>D(n,s).stp&&D(n,s).stp[1]&&D(n,s).stp[1].rootDev==='s3')),
   T('Sur SW3 : active portfast sur Fa0/1 et Fa0/2 (les ports des PC).','Portfast fait passer le port tout de suite en transmission : utile pour un PC, jamais vers un switch.','<code>interface range fa0/1 - 2</code> · <code>spanning-tree portfast</code>',n=>SW.ifc(D(n,'s3'),'Fa0/1').pf&&SW.ifc(D(n,'s3'),'Fa0/2').pf),
   T('Sur SW3 : active BPDU Guard sur ces deux ports.','Protection : si quelqu’un branche un switch sur ce port, le port se coupe.','Toujours dans <code>interface range fa0/1 - 2</code> : <code>spanning-tree bpduguard enable</code>',n=>SW.ifc(D(n,'s3'),'Fa0/1').bg&&SW.ifc(D(n,'s3'),'Fa0/2').bg),
   T('Sur les trois switchs : passe en Rapid PVST+ (la version rapide de Spanning Tree).','En configuration globale, sur chaque switch.','<code>spanning-tree mode rapid-pvst</code>',n=>['s1','s2','s3'].every(s=>S.STP.cfg(D(n,s)).mode==='rapid-pvst')),
   T('Test final : depuis PC1, ping 192.168.1.11 réussi.','Spanning Tree ne bloque qu’un lien entre switchs : le réseau marche toujours.','PC1 : <code>ping 192.168.1.11</code>',n=>pinged(n,'pa','192.168.1.11'),{stick:1})],
  recap:['La plus petite priorité devient racine : spanning-tree vlan N root primary.','Un port Altn bloqué casse la boucle.','portfast + bpduguard sur les ports des PC ; rapid-pvst pour une convergence rapide.']},
 {id:'s10',niv:'Avancé',t:'Passerelle de secours HSRP',dur:35,hc:1,
  notion:{quoi:'Deux routeurs partagent l’adresse 192.168.1.254 : si R1 tombe, R2 prend le relais sans toucher aux PC.',mots:[['Adresse virtuelle','L’adresse de passerelle donnée aux PC ; elle n’appartient à aucun routeur en particulier.'],['Active / Standby','L’actif répond pour l’adresse virtuelle ; le Standby le surveille (Hello toutes les 3 s).'],['preempt','Permet au routeur de plus haute priorité de reprendre le rôle actif quand il revient.']]},
  topo:topoHsrp,tasks:[T('Sur R1 et R2 : adresse du port G0/0, allumé. R1 : 192.168.1.1/24. R2 : 192.168.1.2/24.','Sur chaque routeur : interface, ip address, no shutdown.','R1 : <code>interface g0/0</code> · <code>ip address 192.168.1.1 255.255.255.0</code> · <code>no shutdown</code> (R2 : 192.168.1.2)',n=>rif(n,'r1','Gi0/0','192.168.1.1',24)&&rif(n,'r2','Gi0/0','192.168.1.2',24)),
   T('Sur R1 et R2 : groupe HSRP 1 avec l’adresse virtuelle 192.168.1.254 (la passerelle des PC).','Dans l’interface G0/0 de chaque routeur. L’adresse virtuelle est partagée : c’est elle que les PC utilisent.','<code>interface g0/0</code> · <code>standby 1 ip 192.168.1.254</code>',n=>['r1','r2'].every(r=>{const s=RTR.ifc(D(n,r),'Gi0/0').sb;return s&&s['1']&&(s['1'].ip==='192.168.1.254')})),
   T('Sur R1 : rends-le prioritaire (priorité 110) et autorise-le à reprendre la main (preempt).','La plus haute priorité devient le routeur actif ; preempt lui permet de reprendre sa place après une panne.','R1, dans <code>interface g0/0</code> : <code>standby 1 priority 110</code> · <code>standby 1 preempt</code>',n=>{const s=(RTR.ifc(D(n,'r1'),'Gi0/0').sb||{})['1'];return!!s&&s.pri===110&&s.pre}),
   T('Vérifie : R1 est « Active » et R2 « Standby ».','L’élection prend environ 20 s : le bouton ×10 accélère le temps.','<code>show standby brief</code>',n=>hsSt(n,'r1')==='Active'&&hsSt(n,'r2')==='Standby'),
   T('Test : depuis PC1, ping vers la passerelle virtuelle 192.168.1.254 réussi.','C’est l’adresse partagée qui répond.','PC1 : <code>ping 192.168.1.254</code>',n=>pinged(n,'pa','192.168.1.254'),{stick:1}),
   T('Simule une panne : éteins G0/0 sur R1 ; R2 doit devenir « Active ».','Attends environ 10 s : c’est le temps au bout duquel R2 considère que R1 ne répond plus.','R1 : <code>interface g0/0</code> · <code>shutdown</code>',n=>hsSt(n,'r2')==='Active',{stick:1,pt:'manual',ptw:'Test de panne : fais-le dans Packet Tracer (show standby brief sur R2 après le shutdown).'}),
   T('Rallume G0/0 sur R1 : grâce à preempt, R1 redevient « Active ».','no shutdown, puis patiente quelques secondes.','R1 : <code>interface g0/0</code> · <code>no shutdown</code>',n=>hsSt(n,'r1')==='Active'&&hsSt(n,'r2')==='Standby'&&!RTR.ifc(D(n,'r1'),'Gi0/0').shut,{after:5,pt:'manual',ptw:'Retour de R1 : vérifie dans Packet Tracer que R1 redevient Active.'})],
  recap:['standby N ip <virtuelle> sur chaque routeur du groupe.','standby N priority + preempt pour choisir l’actif.','Les PC ont l’adresse virtuelle comme passerelle.']},
 {id:'s11',niv:'Dépannage',t:'Dépannage : le petit bureau',dur:25,
  notion:{quoi:'Un réseau déjà monté où 4 choses ne vont pas. Utilise le bouton 🩺 Diagnostiquer et les commandes de vérification.',mots:[['Méthode','Partir du symptôme (le ping échoue), tester couche par couche : câble, adresse, passerelle, routeur.'],['ipconfig','Affiche l’adresse, le masque et la passerelle du PC.'],['show ip interface brief','État et adresse de chaque interface du routeur.']]},
  topo:()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:350,y:40});n.add('switch',{id:'sw',name:'SW1',x:350,y:200});
   pc(n,'p1','PC1',170,380,{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.254'});pc(n,'p2','PC2',350,400,{ip:'192.168.1.12',mask:'255.255.255.0',gw:'192.168.1.1'});pc(n,'p3','PC3',530,380,{ip:'192.168.1.13',mask:'255.255.0.0',gw:'192.168.1.254'});
   n.add('server',{id:'srv',name:'SRV',x:620,y:40,cfg:{ip:'10.10.10.10',mask:'255.255.255.0',gw:'10.10.10.254'}});
   n.link('p1','Fa0','sw','Fa0/1',{kind:'cross'});n.link('p2','Fa0','sw','Fa0/2');n.link('p3','Fa0','sw','Fa0/3');n.link('r1','Gi0/0','sw','Gi0/1');n.link('srv','Fa0','r1','Gi0/1');
   const r=n.devs.r1;set(r,'Gi0/0','ip','192.168.1.254');set(r,'Gi0/0','mask','255.255.255.0');set(r,'Gi0/0','shut',false);set(r,'Gi0/1','ip','10.10.10.254');set(r,'Gi0/1','mask','255.255.255.0')}),
  tasks:[T('Panne 1 : PC1 ne joint personne. Trouve la cause et corrige.','Regarde le câble entre PC1 et le switch : est-ce le bon type ?','Clique sur le câble PC1–SW1 : il faut un câble droit (PC ↔ switch).',n=>n.links.some(l=>(l.a.d==='p1'||l.b.d==='p1')&&n.cableOk(l))),
   T('Panne 2 : le serveur SRV ne répond à personne. Corrige R1.','Sur R1, show ip interface brief : un port est-il éteint (administratively down) ?','R1 → Terminal : <code>interface g0/1</code> · <code>no shutdown</code>',n=>rup(n,'r1','Gi0/1')),
   T('Panne 3 : PC2 joint son réseau mais pas le serveur. Corrige sa configuration.','Compare la passerelle de PC2 avec l’adresse de R1 dans ce réseau.','PC2 → Configuration IP : passerelle <code>192.168.1.254</code>',n=>hgw(n,'p2','192.168.1.254')),
   T('Panne 4 : PC3 a un mauvais masque. Corrige-le.','Les autres PC sont en /24.','PC3 → Configuration IP : masque <code>255.255.255.0</code>',n=>ip.maskP(D(n,'p3').cfg.mask)===24),
   T('Test final : PC1, PC2 et PC3 pinguent le serveur 10.10.10.10.','Un ping depuis chaque PC.','Sur chaque PC : <code>ping 10.10.10.10</code>',n=>['p1','p2','p3'].every(p=>pinged(n,p,'10.10.10.10')),{stick:1})],
  recap:['Câble : droit entre PC et switch.','Interface de routeur : no shutdown.','Passerelle = adresse du routeur dans le réseau du PC ; même masque pour tout le réseau.']},
 {id:'s12',niv:'Dépannage',t:'Dépannage : VLAN et trunk',dur:30,
  notion:{quoi:'Deux switchs, VLAN 10 et 20 : quatre erreurs empêchent les PC d’un même VLAN de se joindre.',mots:[['show vlan brief','Liste des VLAN et des ports access de chacun.'],['show interfaces trunk','Ports en trunk, VLAN natif et VLAN autorisés.'],['VLAN natif','VLAN des trames sans étiquette sur un trunk : il doit être le même des deux côtés.']]},
  topo:()=>mk(n=>{n.add('switch',{id:'s1',name:'SW1',x:190,y:120});n.add('switch',{id:'s2',name:'SW2',x:530,y:120});
   pc(n,'pa','PC-A',90,300,{ip:'192.168.10.1',mask:'255.255.255.0'});pc(n,'pb','PC-B',270,300,{ip:'192.168.20.1',mask:'255.255.255.0'});pc(n,'pc','PC-C',450,300,{ip:'192.168.10.2',mask:'255.255.255.0'});pc(n,'pd','PC-D',630,300,{ip:'192.168.20.2',mask:'255.255.255.0'});
   n.link('pa','Fa0','s1','Fa0/1');n.link('pb','Fa0','s1','Fa0/2');n.link('pc','Fa0','s2','Fa0/1');n.link('pd','Fa0','s2','Fa0/2');n.link('s1','Gi0/1','s2','Gi0/1');
   for(const k of['s1','s2']){const d=n.devs[k];d.cfg.vlans['10']={n:'COMPTA'};d.cfg.vlans['20']={n:'RH'};set(d,'Fa0/1','mode','access');set(d,'Fa0/2','mode','access');set(d,'Fa0/1','av',10);set(d,'Fa0/2','av',20);set(d,'Gi0/1','mode','trunk')}
   set(n.devs.s2,'Fa0/1','av',20);set(n.devs.s1,'Gi0/1','al','1,10');set(n.devs.s2,'Gi0/1','nv',99);n.devs.s2.cfg.vlans['99']={n:'VLAN0099'};delete n.devs.s2.cfg.vlans['20'];n.devs.s2.cfg.vlans['20']={n:'RH'}}),
  tasks:[T('Panne 1 : PC-C est dans le mauvais VLAN. Corrige SW2.','Sur SW2, show vlan brief : dans quel VLAN est le port de PC-C ?','SW2 → Terminal : <code>interface fa0/1</code> · <code>switchport access vlan 10</code>',n=>acc(n,'s2','Fa0/1',10)),
   T('Panne 2 : le VLAN 20 ne passe pas le trunk de SW1. Corrige.','Sur SW1, show interfaces trunk : regarde la ligne « Vlans allowed » (les VLAN autorisés).','SW1 : <code>interface gi0/1</code> · <code>switchport trunk allowed vlan add 20</code> (ou <code>switchport trunk allowed vlan all</code>)',n=>VL.has(SW.ifc(D(n,'s1'),'Gi0/1').al,20)),
   T('Panne 3 : le VLAN natif n’est pas le même des deux côtés du trunk. Remets le même.','Le VLAN natif est celui qui passe sans étiquette sur le trunk. show interfaces trunk des deux côtés.','SW2 : <code>interface gi0/1</code> · <code>switchport trunk native vlan 1</code>',n=>SW.ifc(D(n,'s1'),'Gi0/1').nv===SW.ifc(D(n,'s2'),'Gi0/1').nv),
   T('Test final : PC-A joint 192.168.10.2 et PC-B joint 192.168.20.2.','Un ping depuis chacun.','PC-A : <code>ping 192.168.10.2</code> ; PC-B : <code>ping 192.168.20.2</code>',n=>pinged(n,'pa','192.168.10.2')&&pinged(n,'pb','192.168.20.2'),{stick:1})],
  recap:['show vlan brief : le bon port dans le bon VLAN.','show interfaces trunk : VLAN autorisés et VLAN natif identiques des deux côtés.']}
];
LABS.forEach((l,i)=>{l.n=i+1;l.lbl='Lab '+(i+1)});
S.LABH={D,hip,hgw,rif,rup,knows,knowsBy,linked,swv,acc,trk,saved,hsSt,T,mk,pc,set};
S.LABS=LABS;
})(typeof window!=='undefined'?window:globalThis);
