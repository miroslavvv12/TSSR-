/* Simulateur réseau — étape 11 : « Casse mon réseau ». On part d'un réseau qui marche (le projet ouvert ou un réseau d'entreprise tout prêt),
   l'appli y cache 1 à 3 pannes choisies au hasard (chacune vérifiée : elle casse au moins un ping qui marchait), et tu dois les retrouver
   avec les outils du dépannage (ping, ipconfig, show …). Les pannes sont des erreurs de configuration ou de câblage courantes. */
(function(G){
const S=G.SIMU;if(!S||!S.pingAll)return;
const {ip,Net,ROLES,TYPES}=S;const SW=ROLES.switch,RTR=ROLES.router;
const rnd=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const host=d=>TYPES[d.type]&&TYPES[d.type].role==='host',isSw=d=>d.type==='switch'||d.type==='mls',isR=d=>d.type==='router';
const C=o=>JSON.parse(JSON.stringify(o));
const lastTo=(a,b)=>a.replace(/\d+$/,String(b));
const wild=(o)=>ip.s(o.n)+' '+ip.s(o.w);

/* Chaque type de panne : liste des endroits possibles dans le JSON, application (sur run ET startup), test « réparée » sur le réseau vivant,
   texte révélé, indice 1 (où chercher / symptôme), indice 2 (la correction). */
const K={
 gw:{find:j=>j.devs.filter(d=>host(d)&&!d.cfg.dhcp&&d.cfg.gw).map(d=>{const g=d.cfg.gw,alt=lastTo(g,+g.split('.')[3]===253?252:253);return{dev:d.id,orig:g,alt}}),
  app:(j,f)=>{dv(j,f.dev).cfg.gw=f.alt},ok:(n,f)=>n.devs[f.dev]&&n.devs[f.dev].cfg.gw===f.orig,
  t:f=>`${f.nm} : mauvaise passerelle (${f.alt} au lieu de ${f.orig}).`,h1:f=>`${f.nm} joint son propre réseau mais rien au-delà. Compare sa configuration IP (ipconfig) avec l’adresse de son routeur.`,h2:f=>`Configuration IP de ${f.nm} : passerelle <code>${f.orig}</code>.`},
 hip:{find:j=>j.devs.filter(d=>host(d)&&!d.cfg.dhcp&&d.cfg.ip).map(d=>{const o=d.cfg.ip.split('.');o[2]=String((+o[2]+1)%256);return{dev:d.id,orig:d.cfg.ip,alt:o.join('.')}}),
  app:(j,f)=>{dv(j,f.dev).cfg.ip=f.alt},ok:(n,f)=>n.devs[f.dev]&&n.devs[f.dev].cfg.ip===f.orig,
  t:f=>`${f.nm} : faute de frappe dans l’adresse IP (${f.alt} au lieu de ${f.orig}).`,h1:f=>`${f.nm} ne joint même pas sa passerelle. Son adresse est-elle dans le même réseau que la passerelle ?`,h2:f=>`Configuration IP de ${f.nm} : adresse <code>${f.orig}</code>.`},
 shut:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>!p.startsWith('Lo')&&c.shut===false&&(c.ip||Object.keys(d.cfg.run.ifs).some(x=>x.startsWith(p+'.')))).map(([p])=>({dev:d.id,p}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].shut=true}),ok:(n,f)=>n.devs[f.dev]&&!RTR.ifc(n.devs[f.dev],f.p).shut,
  t:f=>`${f.nm} : interface ${f.p} éteinte (shutdown).`,h1:f=>`Un routeur a une interface « administratively down ». Regarde <code>show ip interface brief</code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}</code> · <code>no shutdown</code>.`},
 vlan:{find:j=>j.devs.filter(isSw).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>c.mode==='access'&&c.av>1&&lk(j,d.id,p)&&host(dv(j,lk(j,d.id,p)))).flatMap(([p,c])=>{const o=Object.keys(d.cfg.vlans||{}).map(Number).filter(v=>v>1&&v<1002&&v!==c.av);return o.length?[{dev:d.id,p,orig:c.av,alt:o[0]}]:[]})),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].av=f.alt}),ok:(n,f)=>n.devs[f.dev]&&SW.ifc(n.devs[f.dev],f.p).av===f.orig,
  t:f=>`${f.nm} : port ${f.p} dans le VLAN ${f.alt} au lieu du VLAN ${f.orig}.`,h1:f=>`Un poste est branché dans le mauvais VLAN. Regarde <code>show vlan brief</code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}</code> · <code>switchport access vlan ${f.orig}</code>.`},
 trunk:{find:j=>j.devs.filter(isSw).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>c.mode==='trunk'&&lk(j,d.id,p)).map(([p])=>({dev:d.id,p}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].mode='access';r.ifs[f.p].av=1}),ok:(n,f)=>n.devs[f.dev]&&SW.ifc(n.devs[f.dev],f.p).mode==='trunk',
  t:f=>`${f.nm} : le port ${f.p} n’est plus en trunk (repassé en access VLAN 1).`,h1:f=>`Les VLAN ne passent plus entre deux équipements. Regarde <code>show interfaces trunk</code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}</code> · <code>switchport mode trunk</code>.`},
 clock:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>p.startsWith('Se')&&c.clock>0).map(([p,c])=>({dev:d.id,p,orig:c.clock}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].clock=0}),ok:(n,f)=>n.devs[f.dev]&&RTR.ifc(n.devs[f.dev],f.p).clock>0,
  t:f=>`${f.nm} : plus d’horloge (clock rate) sur ${f.p}, côté DCE.`,h1:f=>`La liaison série est « up / down ». Regarde <code>show controllers ${f.p.replace('Se','serial ')}</code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}</code> · <code>clock rate ${f.orig}</code>.`},
 route:{find:j=>j.devs.filter(isR).flatMap(d=>(d.cfg.run.routes||[]).map((r,i)=>({dev:d.id,i,n:r.n,pfx:r.p,nh:r.nh,ifn:r.ifn}))),
  app:(j,f)=>run(j,f.dev,r=>{r.routes=r.routes.filter(x=>!(x.n===f.n&&x.p===f.pfx))}),ok:(n,f)=>{const d=n.devs[f.dev];return!!d&&S.RT.table(n,d).some(r=>r.n===f.n&&r.p===f.pfx)},
  t:f=>`${f.nm} : route ${f.pfx?'statique':'par défaut'} vers ${ip.s(f.n)}/${f.pfx} supprimée.`,h1:f=>`Un routeur ne sait plus où envoyer certains paquets. Compare <code>show ip route</code> de ${f.nm} avec le plan.`,h2:f=>`${f.nm} : <code>ip route ${ip.s(f.n)} ${ip.s(ip.pMask(f.pfx))} ${f.nh!=null?ip.s(f.nh):f.ifn}</code>.`},
 rip:{find:j=>j.devs.filter(d=>isR(d)&&d.cfg.run.rip).flatMap(d=>d.cfg.run.rip.nets.map(x=>({dev:d.id,x}))),
  app:(j,f)=>run(j,f.dev,r=>{r.rip.nets=r.rip.nets.filter(x=>x!==f.x)}),ok:(n,f)=>{const d=n.devs[f.dev];return!!d&&!!d.cfg.run.rip&&d.cfg.run.rip.nets.includes(f.x)},
  t:f=>`${f.nm} : ligne « network ${ip.s(f.x)} » retirée de RIP.`,h1:f=>`Un réseau n’est plus annoncé par RIP. Regarde <code>show ip protocols</code> (Routing for Networks) sur ${f.nm}.`,h2:f=>`${f.nm} : <code>router rip</code> · <code>network ${ip.s(f.x)}</code>.`},
 ospf:{find:j=>j.devs.filter(d=>isR(d)&&d.cfg.run.ospf).flatMap(d=>d.cfg.run.ospf.nets.map(x=>({dev:d.id,x,pid:d.cfg.run.ospf.pid}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ospf.nets=r.ospf.nets.filter(x=>!(x.n===f.x.n&&x.w===f.x.w))}),ok:(n,f)=>{const d=n.devs[f.dev],o=d&&d.cfg.run.ospf;return!!o&&o.nets.some(x=>x.area===f.x.area&&((f.x.n&~x.w)>>>0)===((x.n&~x.w)>>>0))},
  t:f=>`${f.nm} : ligne « network ${wild(f.x)} area ${f.x.area} » retirée d’OSPF.`,h1:f=>`Un réseau n’est plus annoncé par OSPF (ou un voisin a disparu). Regarde <code>show ip protocols</code> et <code>show ip ospf neighbor</code> sur ${f.nm}.`,h2:f=>`${f.nm} : <code>router ospf ${f.pid}</code> · <code>network ${wild(f.x)} area ${f.x.area}</code>.`},
 dhcp:{find:j=>j.devs.filter(d=>d.cfg.run&&d.cfg.run.dhcp).flatMap(d=>Object.entries(d.cfg.run.dhcp.pools||{}).filter(([,p])=>p.gw).map(([k,p])=>({dev:d.id,k,orig:p.gw,alt:lastTo(p.gw,+p.gw.split('.')[3]===253?252:253)}))),
  app:(j,f)=>run(j,f.dev,r=>{r.dhcp.pools[f.k].gw=f.alt}),ok:(n,f)=>{const d=n.devs[f.dev],p=d&&d.cfg.run.dhcp&&d.cfg.run.dhcp.pools[f.k];return!!p&&p.gw===f.orig},
  t:f=>`${f.nm} : le pool DHCP ${f.k} donne la passerelle ${f.alt} au lieu de ${f.orig}.`,h1:f=>`Les postes en DHCP reçoivent une adresse mais ne sortent pas. Regarde la passerelle dans <code>ipconfig /all</code>, puis <code>show running-config</code> (ip dhcp pool) sur ${f.nm}.`,h2:f=>`${f.nm} : <code>ip dhcp pool ${f.k}</code> · <code>default-router ${f.orig}</code>, puis <code>ipconfig /renew</code> sur les postes.`},
 dsrv:{find:j=>j.devs.filter(d=>d.type==='server'&&d.cfg.svc&&d.cfg.svc.dhcp&&d.cfg.svc.dhcp.on).flatMap(d=>(d.cfg.svc.dhcp.pools||[]).map((p,i)=>({p,i})).filter(x=>x.p.gw).map(({p,i})=>({dev:d.id,i,k:p.name,orig:p.gw,alt:lastTo(p.gw,+p.gw.split('.')[3]===253?252:253)}))),
  app:(j,f)=>{dv(j,f.dev).cfg.svc.dhcp.pools[f.i].gw=f.alt},ok:(n,f)=>{const d=n.devs[f.dev],P=d&&d.cfg.svc&&d.cfg.svc.dhcp.pools||[];return P.some(p=>p.name===f.k&&p.gw===f.orig)},
  t:f=>`${f.nm} : le pool DHCP ${f.k} (onglet Services) donne la passerelle ${f.alt} au lieu de ${f.orig}.`,h1:f=>`Les postes en DHCP reçoivent une adresse mais ne sortent pas de leur réseau. Regarde la passerelle reçue (<code>ipconfig /all</code>), puis le pool dans la fenêtre Services de ${f.nm}.`,h2:f=>`${f.nm} → Services → DHCP : supprime le pool ${f.k} (🗑) et recrée-le avec la passerelle ${f.orig} ; puis « Renouveler » sur les postes.`},
 relay:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([,c])=>(c.helper||[]).length).map(([p,c])=>({dev:d.id,p,h:c.helper[0]}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].helper=(r.ifs[f.p].helper||[]).filter(x=>x!==f.h)}),ok:(n,f)=>{const d=n.devs[f.dev];return!!d&&(RTR.ifc(d,f.p).helper||[]).includes(f.h)},
  t:f=>`${f.nm} : le relais DHCP (ip helper-address ${f.h}) a été retiré de ${f.p}.`,h1:f=>`Les postes d’un réseau restent en 169.254.x.x (aucune réponse DHCP), alors que le serveur DHCP est allumé. Regarde l’interface de ${f.nm} côté postes (<code>show running-config</code>).`,h2:f=>`${f.nm} : <code>interface ${f.p}</code> · <code>ip helper-address ${f.h}</code>, puis « Renouveler » sur les postes.`},
 enc:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([p,c])=>p.includes('.')&&c.enc&&c.enc.v).map(([p,c])=>({dev:d.id,p,orig:c.enc.v,alt:c.enc.v+1}))),
  app:(j,f)=>run(j,f.dev,r=>{r.ifs[f.p].enc=Object.assign({},r.ifs[f.p].enc,{v:f.alt})}),ok:(n,f)=>{const d=n.devs[f.dev],c=d&&RTR.ifc(d,f.p);return!!c&&!!c.enc&&c.enc.v===f.orig},
  t:f=>`${f.nm} : la sous-interface ${f.p} est étiquetée VLAN ${f.alt} au lieu de ${f.orig}.`,h1:f=>`Un VLAN n’arrive plus à sa passerelle. Regarde <code>show running-config</code> (encapsulation des sous-interfaces) sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}</code> · <code>encapsulation dot1Q ${f.orig}</code>.`},
 natin:{find:j=>j.devs.filter(isR).flatMap(d=>Object.entries(d.cfg.run.ifs).filter(([,c])=>c.nat==='in').map(([p])=>({dev:d.id,p}))),
  app:(j,f)=>run(j,f.dev,r=>{delete r.ifs[f.p].nat}),ok:(n,f)=>{const d=n.devs[f.dev];return!!d&&RTR.ifc(d,f.p).nat==='in'},
  t:f=>`${f.nm} : « ip nat inside » retiré de ${f.p}.`,h1:f=>`Un réseau interne ne sort plus sur Internet, les autres oui. Regarde <code>show ip nat statistics</code> (Inside interfaces) sur ${f.nm}.`,h2:f=>`${f.nm} : <code>interface ${f.p}</code> · <code>ip nat inside</code>.`},
 cable:{find:j=>j.links.filter(l=>l.k==='straight'||l.k==='cross').map(l=>({lid:l.id,orig:l.k,alt:l.k==='straight'?'cross':'straight',a:l.a,b:l.b})),
  app:(j,f)=>{j.links.find(l=>l.id===f.lid).k=f.alt},ok:(n,f)=>{const l=n.links.find(l=>l.id===f.lid);return!l||n.cableOk(l)},
  t:f=>`Câble ${f.an} ${f.a[1]} – ${f.bn} ${f.b[1]} : câble ${f.alt==='cross'?'croisé':'droit'} au lieu d’un câble ${f.orig==='cross'?'croisé':'droit'}.`,h1:f=>`Un lien est éteint des deux côtés alors que les interfaces sont allumées. Regarde les pastilles des câbles sur la carte.`,h2:f=>`Clique sur le câble ${f.an} – ${f.bn} et choisis « Mettre un câble ${f.orig==='cross'?'croisé':'droit'} » (règle du cours : droit entre un switch et autre chose, croisé entre deux appareils du même genre).`}
};
const dv=(j,id)=>j.devs.find(d=>d.id===id);
const lk=(j,id,p)=>{const l=j.links.find(l=>(l.a[0]===id&&l.a[1]===p)||(l.b[0]===id&&l.b[1]===p));return l?(l.a[0]===id?l.b[0]:l.a[0]):null};
const run=(j,id,fn)=>{const d=dv(j,id);fn(d.cfg.run);if(d.cfg.start)fn(d.cfg.start)};
const name=(j,id)=>{const d=dv(j,id);return d?d.name:id};

function baseOf(j){const r=S.pingAll(Net.from(j));return r.R.filter(x=>x.ok).map(x=>[x.a,x.b])}
const broken=(j,base)=>{const r=S.pingAll(Net.from(j)),ok=new Set(r.R.filter(x=>x.ok).map(x=>x.a+'>'+x.b));return base.filter(([a,b])=>!ok.has(a+'>'+b))};

/* casse le réseau j (JSON) : k pannes, graine seed ; renvoie null si le réseau de départ ne marche pas */
function make(j0,k,seed,base){const R=rnd(seed);base=base||baseOf(j0);if(!base.length)return null;
 let cand=[];for(const ty in K){try{for(const f of K[ty].find(j0))cand.push(Object.assign({ty},f))}catch(e){}}
 for(let i=cand.length-1;i>0;i--){const x=Math.floor(R()*(i+1));[cand[i],cand[x]]=[cand[x],cand[i]]}
 const F=[],usedT=new Set(),usedD=new Set();let j=C(j0),cur=0,tries=0;
 for(const f of cand){if(F.length>=k||tries++>24)break;if(usedT.has(f.ty)||(f.dev&&usedD.has(f.dev)&&cand.length>k*3))continue;
  const tj=C(j);K[f.ty].app(tj,f);const nb=broken(tj,base).length;if(nb<=cur)continue;
  /* une panne qui casse presque tout ne laisse pas de place aux suivantes : on la garde pour la dernière */
  if(F.length<k-1&&nb>base.length-(k-F.length-1))continue;
  j=tj;cur=nb;F.push(f);usedT.add(f.ty);if(f.dev)usedD.add(f.dev)}
 if(!F.length)return null;
 for(const f of F){f.nm=f.dev?name(j,f.dev):'';if(f.a){f.an=name(j,f.a[0]);f.bn=name(j,f.b[0])}}
 return{j,F,base}}
const fixed=(n,f)=>{try{return!!K[f.ty].ok(n,f)}catch(e){return false}};
const txt=(f,w)=>K[f.ty][w](f);
S.CASSE={make,fixed,txt,baseOf,check:(n,base)=>{const r=S.pingAll(n);const ok=new Set(r.R.filter(x=>x.ok).map(x=>x.a+'>'+x.b));const H=Object.fromEntries(r.hosts.map(h=>[h.id,h]));
 return base.filter(([a,b])=>!ok.has(a+'>'+b)).map(([a,b])=>{const x=r.R.find(y=>y.a===a&&y.b===b);return{a:H[a]?H[a].name:a,b:H[b]?H[b].name+' ('+H[b].a+')':b,why:x?x.why:'adresse absente'}})},K};
})(typeof window!=='undefined'?window:globalThis);
