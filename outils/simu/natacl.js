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
