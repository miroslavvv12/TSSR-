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
  `Sur ${r.nm}, en mode configuration (${r.nm}(config)#) : ${r.sol.map(x=>`<code>${x}</code>`).join(' · ')}`,
  n=>rOk(n,r)));
 const ends=lans.length>1?lans:[];
 tasks.push(T(`Recette : chaque PC joint les autres PC (${ends.map(l=>l.nm).join(', ')}).`,'Ouvre un PC → Invite de commandes → ping de l’adresse d’un autre PC. Si ça échoue, « 🔎 Corriger mes routes » dit quel routeur ne sait pas où envoyer le paquet (à l’aller OU au retour).',
  `Par exemple sur ${ends[0].nm} : <code>ping ${ip.s(ends[ends.length-1].pa)}</code>`,n=>rs.every(r=>rOk(n,r))&&ends.every((a,x)=>ends.every((c,y)=>y<=x||S.reach(n,a.id,ip.s(c.pa)))),{stick:1}));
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
    if(e&&dirOk(e)){rows.push({lvl:'ok',t:`<code>${cmd}</code> : juste. ${r.nm} est au bout de la ligne : tout ce qu’il ne connaît pas est forcément du côté de ${e.v}, donc une route par défaut suffit.`,alt:`Autre solution juste : une route par réseau à la place → ${r.solSpec.map(x=>`<code>${x}</code>`).join(' · ')}`});continue}
    if(!r.end&&(nbr||viaIf)){const o=nbr||viaIf,far=r.spec.filter(x=>x.nh!==o.nh);
     rows.push({lvl:'ok',t:`<code>${cmd}</code> : juste. Tout ce que ${r.nm} ne connaît pas part vers ${o.v}. ${r.nm} a deux voisins : ça ne suffit pas seul, les réseaux de l’autre côté (${far.map(x=>NP(x.n,x.p)).join(', ')||'aucun'}) doivent avoir chacun leur route précise.`,alt:`Solution habituelle : une route précise par réseau → ${r.solSpec.map(x=>`<code>${x}</code>`).join(' · ')}`});continue}
    rows.push({lvl:'ko',t:`<code>${cmd}</code> : route par défaut fausse. ${nhTxt()}`,fix:`<code>no ${cmd}</code>${e?` puis <code>ip route 0.0.0.0 0.0.0.0 ${ip.s(e.nh)}</code>`:''}`});continue}
   if(ex){if(dirOk(ex)){rows.push({lvl:'ok',t:`<code>${cmd}</code> : juste. ${NP(ex.n,ex.p)} (réseau de ${ex.lan.nm}) est du côté de ${ex.v}${s.nh==null?' ; route par interface de sortie : elle marche, mais le cours utilise l’adresse du voisin':''}.`,alt:r.dfl?`Autre solution juste : ${r.nm} est au bout de la ligne, une seule route par défaut remplace toutes ses routes → <code>${r.solDef[0]}</code>`:`Pas d’autre solution plus simple : ${r.nm} a deux voisins, une route par défaut seule enverrait tout du même côté.`});continue}
    const other=nbr||viaIf;
    if(other){rows.push({lvl:'ko',t:`<code>${cmd}</code> : mauvais côté. ${NP(ex.n,ex.p)} (réseau de ${ex.lan.nm}) est du côté de ${ex.v}, pas de ${other.v}. Le paquet repart en arrière : ${other.v} le renvoie, et il fait des allers-retours jusqu’à ce que son TTL tombe à 0 (« TTL expired in transit »).`,fix:`<code>no ${cmd}</code> puis <code>ip route ${ip.s(ex.n)} ${M(ex.p)} ${ip.s(ex.nh)}</code>`});continue}
    rows.push({lvl:'ko',t:`<code>${cmd}</code> : ${nhTxt()}`,fix:`<code>no ${cmd}</code> puis <code>ip route ${ip.s(ex.n)} ${M(ex.p)} ${ip.s(ex.nh)}</code>`});continue}
   const sameNet=all.find(a=>a.n!==s.n||a.p!==s.p?(ip.net(a.n,Math.min(a.p,s.p))===ip.net(s.n,Math.min(a.p,s.p))):false);
   const con=own.find(o=>o.n===s.n&&o.p===s.p);
   if(con){rows.push({lvl:'warn',t:`<code>${cmd}</code> : inutile. ${NP(s.n,s.p)} est branché sur ${r.nm} (interface ${con.if}) : il le connaît déjà (code C). Une route statique vers un réseau branché ne sert à rien.`,fix:`<code>no ${cmd}</code>`});continue}
   const lk=L.links.find(l=>l.n===s.n&&s.p===30);
   if(lk){rows.push({lvl:'i',t:`<code>${cmd}</code> : route vers une liaison entre routeurs (${NP(s.n,30)}). Inutile : aucun PC n’est dans ce réseau, et les deux routeurs de cette liaison la connaissent déjà (code C). Retire-la${inTbl?'':' — en plus, elle n’est pas dans la table : '+nhTxt()}.`,fix:`<code>no ${cmd}</code>`});continue}
   if(sameNet){const e=r.spec.find(e=>e.n===sameNet.n&&e.p===sameNet.p),good=e?`<code>ip route ${ip.s(e.n)} ${M(e.p)} ${ip.s(e.nh)}</code>`:'';
    if(sameNet.p!==s.p){rows.push({lvl:'ko',t:`<code>${cmd}</code> : mauvais masque. Le réseau de ${sameNet.nm} est ${NP(sameNet.n,sameNet.p)}, donc masque ${M(sameNet.p)} (/${sameNet.p}), pas ${M(s.p)} (/${s.p}). ${s.p>sameNet.p?'Ta route ne couvre qu’une partie du réseau : certains postes seraient injoignables.':'Ta route couvre plus large que le réseau : ça peut marcher, mais ce n’est pas le plan d’adressage.'}`,fix:e?`<code>no ${cmd}</code> puis ${good}`:`<code>no ${cmd}</code>`});continue}}
   rows.push({lvl:'ko',t:`<code>${cmd}</code> : le réseau ${NP(s.n,s.p)} n’existe pas dans le plan d’adressage (faute de frappe ?). Réseaux des PC : ${all.map(a=>NP(a.n,a.p)).join(', ')}.`,fix:`<code>no ${cmd}</code>`})}
  /* routes qui manquent : le routeur ne sait pas envoyer vers un LAN, ou l'envoie du mauvais côté */
  const orDef=r.dfl?` <i>ou</i>, au choix, une seule route par défaut <code>${r.solDef[0]}</code>`:'';
  for(const e of r.spec){if(st.some(s=>s.n===e.n&&s.p===e.p))continue;
   const X=RT.lookup(n,d,e.lan.pa);
   if(X.err||!X.r)rows.push({lvl:'ko',t:`Il manque une route vers ${NP(e.n,e.p)} (réseau de ${e.lan.nm}, du côté de ${e.v}). Sans elle, ${r.nm} jette les paquets pour ${e.lan.nm} : le ping du PC affiche « Reply from … : Destination net unreachable » (« U » dans un ping lancé depuis un routeur).`,fix:`<code>ip route ${ip.s(e.n)} ${M(e.p)} ${ip.s(e.nh)}</code>${orDef}`});
   else if(X.i&&X.i.n!==e.ifn)rows.push({lvl:'ko',t:`${NP(e.n,e.p)} (réseau de ${e.lan.nm}) part par ${X.i.n} à cause de la route ${X.r.p===0?'par défaut':NP(X.r.n,X.r.p)}, donc du mauvais côté : il faut une route précise vers ${e.v}.`,fix:`<code>ip route ${ip.s(e.n)} ${M(e.p)} ${ip.s(e.nh)}</code>`})}
  /* juste ou faux, rien entre les deux (demande de Dimitri) : une route inutile ou à moitié bonne est fausse ; k = n° de la route tapée */
  rows.forEach((x,i)=>{if(i<st.length)x.k=i;if(x.lvl==='warn'||x.lvl==='i')x.lvl='ko'});
  if(!st.length&&!rows.length)rows.push({lvl:'ko',t:'Aucune route statique.'});
  return{nm:r.nm,rows,sol:r.sol,solSpec:r.solSpec,solDef:r.solDef,ok:rOk(n,r)&&!rows.some(x=>x.lvl==='ko')}})}
const memo={};
S.ROUTES={NIV,gen:(seed,niv)=>memo[seed+':'+niv]||(memo[seed+':'+niv]=gen(seed,niv)),check,rOk,
 /* solution complète (tests) */
 solve(L,N){for(const r of L.rs){const d=N.devs[r.id];d.cfg.run.routes=r.exp.map(e=>({n:e.n,p:e.p,nh:e.nh}))}N.refresh&&N.refresh();N.run(1000)}};
})(typeof window!=='undefined'?window:globalThis);
