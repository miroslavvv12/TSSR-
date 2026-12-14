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
IOS.MODES.eigrp={p:'(config-router)#',nom:'Configuration EIGRP',fr:'Les réglages d’EIGRP : <code>network</code> (les réseaux à annoncer), <code>passive-interface</code>, <code>no auto-summary</code>, <code>eigrp router-id</code>.'};
if(WAY)WAY.eigrp='Depuis (config)# : <code>router eigrp 100</code> (le numéro d’AS)';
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
   if(PC&&PC.as!==C.as&&d.id<peer.id)F.push({lvl:'ko',id:d.id,dev:d.name,t:`EIGRP : ${d.name} (AS ${C.as}) et ${peer.name} (AS ${PC.as}) n’ont pas le même numéro d’AS`,w:'Deux routeurs EIGRP ne deviennent voisins que s’ils ont le même numéro après « router eigrp ».',f:`Mets le même numéro des deux côtés (<code>no router eigrp ${PC.as}</code> puis <code>router eigrp ${C.as}</code> sur ${peer.name}).`});
   if(PC&&PC.as===C.as&&covers(d,i.a)&&E.passive(d,i))F.push({lvl:'ko',id:d.id,dev:d.name,t:`EIGRP : ${i.n} de ${d.name} est passive alors qu’un routeur (${peer.name}) est en face`,w:'Une interface passive n’envoie plus de Hello : le voisinage ne se forme pas.',f:`${d.name} : <code>router eigrp ${C.as}</code> · <code>no passive-interface ${i.n}</code>`});
   if(PC&&PC.as===C.as&&!covers(d,i.a)&&pi&&covers(peer,pi.a))F.push({lvl:'ko',id:d.id,dev:d.name,t:`EIGRP : ${d.name} n’a pas de ligne network pour ${i.n} (${ip.s(i.a)}), vers ${peer.name}`,w:'Sans ligne network qui couvre l’interface, pas de Hello ni de voisin de ce côté.',f:`${d.name} : <code>router eigrp ${C.as}</code> · <code>network ${ip.s(ip.net(i.a,i.p))} ${ip.s((~ip.pMask(i.p))>>>0)}</code>`})}
  if(!C.nets.length)F.push({lvl:'warn',id:d.id,dev:d.name,t:`EIGRP : ${d.name} n’a aucune ligne network`,w:'EIGRP est activé mais n’annonce rien et ne cherche aucun voisin.',f:`<code>router eigrp ${C.as}</code> · <code>network …</code>`});
  if(C.auto)F.push({lvl:'warn',id:d.id,dev:d.name,t:`EIGRP : auto-summary activé sur ${d.name}`,w:'Les sous-réseaux sont résumés par classe en passant vers un autre réseau principal : avec des réseaux découpés (10.x, 172.16.x), des routes peuvent devenir fausses.',f:`<code>router eigrp ${C.as}</code> · <code>no auto-summary</code>`})}
 return F}}
})(typeof window!=='undefined'?window:globalThis);
