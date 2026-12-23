# ---------- synchro : ne plus demander quelle progression garder quand il n'y a rien à choisir ----------
# rechargement après un remplacement : la page qui s'en va n'enregistre plus rien
r("""  for(const k of [...SYNC_KEYS,'tssr-lab-vue','tssr-winsrv-run',...(wipe?['tssr-sauvegardes']:[])]){try{localStorage.removeItem(k)}catch(e){}}
  location.reload()};""","""  for(const k of [...SYNC_KEYS,'tssr-lab-vue','tssr-winsrv-run',...(wipe?['tssr-sauvegardes']:[])]){try{localStorage.removeItem(k)}catch(e){}}
  Porte.recharge()};""")
r("else if(k in d)localStorage.removeItem(k)}catch(e){}}location.reload()","else if(k in d)localStorage.removeItem(k)}catch(e){}}Porte.recharge()",2)
r("else if(k in d)localStorage.removeItem(k)}catch(e){}}\n  location.reload()};","else if(k in d)localStorage.removeItem(k)}catch(e){}}\n  Porte.recharge()};")
r("catch(e){}location.reload()};\nconst recentlyReloaded","catch(e){}Porte.recharge()};\nconst recentlyReloaded")
r("set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(e){return false}}};","set:(k,v)=>{try{Porte.ecrit(k,v);return true}catch(e){return false}}};")
# mémoire de la synchro : M.n = empreinte de la vraie progression au dernier passage
r("M.h=M.h||{};M.st=M.st||{};if(!M.dev)","M.h=M.h||{};M.st=M.st||{};M.n=M.n||{};if(!M.dev)")
r("{M.h=n.h||{};M.st=n.st||{};M.last=n.last}}catch(x){}});","{M.h=n.h||{};M.st=n.st||{};M.n=n.n||{};M.last=n.last}}catch(x){}});")
r("const base=k=>M.h[k]||'0';","""const base=k=>M.h[k]||'0';
/* Le noyau : la vraie progression, sans ce que l'appli change toute seule (réglages, page ouverte, séance proposée, question affichée, lab ouvert sans rien taper).
   Deux versions au même noyau se valent : il n'y a rien à demander, ni à recharger. */
const vide=x=>x==null||x===0||x===''||x===false||typeof x==='object'&&!Object.keys(x).length;
const elague=x=>{if(!x||typeof x!=='object')return x;if(Array.isArray(x))return x.map(elague);const o={};for(const k of Object.keys(x).sort()){const v=elague(x[k]);if(!vide(v))o[k]=v}return o};
const lu=t=>{try{return JSON.parse(t)||{}}catch(e){return{}}};
function noyau(k,t){if(t==null)return{};let o;try{o=JSON.parse(t)}catch(e){return t}if(!o||typeof o!=='object')return o;
  if(k==='tssr-entrainement'){for(const x of ['pref','plan','planN','planLog','qn','qlast','ser','serRev','day','streak'])delete o[x];
    if(o.parc)for(const r of Object.values(o.parc=o.parc.r||{})){delete r.base;delete r.s}
    if(o.cas)o.cas=o.cas.r;if(o.so)o.so=o.so.d}
  else if(k==='tssr-cisco'||k==='tssr-linux'){o=o.labs||{};for(const i of Object.keys(o)){const l=o[i],n=lu(l.net||l.st);
    if(!l.n&&!l.done&&!(n.hist||[]).length&&!Object.values(n.devs||{}).some(d=>(d.hist||[]).length))delete o[i]}}
  else if(k==='tssr-ecf'){delete o.cur;for(const s of Object.values(o))if(s)delete s.pv}
  return elague(o)}
const empr=(k,t)=>hash(JSON.stringify(noyau(k,t)));
/* tout ce qui est dans a est aussi dans b, au moins aussi avancé */
const dans=(a,b)=>vide(a)||(typeof a==='number'?typeof b==='number'&&b>=a:typeof a!=='object'?a===b:!!b&&typeof b==='object'&&(Array.isArray(a)?Array.isArray(b)&&a.every(x=>b.some(y=>dans(x,y))):Object.keys(a).every(x=>dans(a[x],b[x]))));
/* note qu'une clé est à jour : v = ce qui est enregistré ici, t = version en ligne */
const ajour=(k,v,t)=>{M.h[k]=hash(v);M.st[k]=t;M.n[k]=empr(k,v)};""")
r("""  for(const [k,v,t] of list){ls.set(k,v);M.h[k]=hash(v);M.st[k]=t}
  M.last=Date.now();saveM();reloadNow(msg)}""","""  let n=0;for(const [k,v,t] of list)if(ls.set(k,v)){ajour(k,v,t);n++}
  if(!n){status('La mémoire de ce navigateur est pleine : la progression de ton autre appareil n’a pas pu être copiée ici.');return}
  M.last=Date.now();saveM();reloadNow(msg);
  setTimeout(()=>banner('<p>Ta progression est à jour. Recharge la page pour la retrouver.</p>',[['Recharger',()=>Porte.recharge()]]),12000)}""")
# envoi : après une pause (veille, coupure), regarder d'abord si l'autre appareil a envoyé quelque chose
r("""  if(busy[k]){busy[k]=2;return}busy[k]=1;
  const v=ls.get(k),t=Date.now();
  try{const p=await pack(v);await db.doc(root+k).set({z:p.z,v:p.v,t,dev:M.dev});
    M.h[k]=hash(v);M.st[k]=t;M.last=t;saveM();if(!pending&&!held.size)okStatus()}""","""  if(busy[k]){busy[k]=2;return}busy[k]=1;let neuf=false;
  try{
    /* après une pause (veille, coupure), l'autre appareil a peut-être envoyé quelque chose : le demander avant d'écrire par-dessus */
    if(Date.now()-vuT>30000){const s=await db.doc(root+k).get(),d=s.exists?s.data():null;if(s.metadata&&s.metadata.fromCache)throw 0;vuT=Date.now();
      if(d&&d.t!==(M.st[k]||0)&&d.dev!==M.dev){cloud[k]=d;neuf=true}}
    if(!neuf){const v=ls.get(k),t=Date.now(),p=await pack(v);await db.doc(root+k).set({z:p.z,v:p.v,t,dev:M.dev});vuT=Date.now();
      ajour(k,v,t);M.last=t;saveM();if(!pending&&!held.size)okStatus()}}""")
r("  const again=busy[k]===2;busy[k]=0;if(again)pushNow(k)}","  const again=busy[k]===2;busy[k]=0;if(neuf)queue=queue.then(()=>reconcile(false)).catch(()=>{});else if(again)pushNow(k)}")
r("pending=null,lastAct=0;","pending=null,lastAct=0,vuT=0;")
# comparaison
r("""    const c=cloud[k],l=ls.get(k),lh=hk(k,l),dirty=lh!==base(k),fresh=!!c&&c.t!==(M.st[k]||0);
    if(!dirty&&!fresh)continue;""","""    const c=cloud[k],l=ls.get(k),lh=hk(k,l),dirty=lh!==base(k),fresh=!!c&&c.t!==(M.st[k]||0);
    if(!dirty&&!fresh){if(l!=null&&!M.n[k])M.n[k]=empr(k,l);continue}""")
r("if(fresh&&c.dev===M.dev){try{M.h[k]=hash(await unpack(c));M.st[k]=c.t;if(hk(k,ls.get(k))!==M.h[k])pushNow(k)}catch(e){}continue}","if(fresh&&c.dev===M.dev){try{ajour(k,await unpack(c),c.t);if(hk(k,ls.get(k))!==M.h[k])pushNow(k)}catch(e){}continue}")
r("    if(!fresh){if(c&&hash(await unpack(c))===lh){M.h[k]=lh;M.st[k]=c.t}else pushNow(k);continue}","    if(!fresh){if(c&&hash(await unpack(c))===lh)ajour(k,l,c.t);else pushNow(k);continue}")
r("""    if(hash(cv)===lh){M.h[k]=lh;M.st[k]=c.t;continue}
    (dirty?conf:pull).push([k,cv,c.t]);""","""    /* qui a vraiment avancé depuis le dernier passage : ici, l'autre appareil, les deux ? (sans repère, on regarde si l'une contient l'autre) */
    const ni=noyau(k,l),na=noyau(k,cv),hi=hash(JSON.stringify(ni)),ha=hash(JSON.stringify(na)),r=M.n[k];
    if(hi===ha){ajour(k,l,c.t);continue}
    const ici=dirty&&(r?hi!==r:!dans(ni,na)),autre=r?ha!==r:!dans(na,ni);
    if(ici&&!autre){pushNow(k);continue}
    (ici?conf:pull).push([k,cv,c.t]);""")
r("    const first=!ready;ready=true;queue","    vuT=Date.now();const first=!ready;ready=true;queue")
r("    if(ici&&!autre){pushNow(k);continue}","    if(ici&&!autre){M.st[k]=c.t;pushNow(k);continue}")
# progression reçue pendant que tu travailles : au moment de recharger, on compare de nouveau (tu as pu avancer ici depuis)
r("async function reconcile(first){","const reprend=v=>{pending=null;banner();queue=queue.then(()=>reconcile(v)).catch(()=>{})};\n/* first : true à l'ouverture, 'oui' quand tu as demandé à recharger */\nasync function reconcile(first){")
r("    if(idle&&!recentlyReloaded()){await apply","    if(first==='oui'||idle&&!recentlyReloaded()){await apply")
r("      [['Recharger maintenant',()=>apply(pending,'✓ Progression mise à jour avec celle de ton autre appareil.')]]);","      [['Recharger maintenant',()=>reprend('oui')]]);")
r("{watch();if(pending)apply(pending,'✓ Progression mise à jour avec celle de ton autre appareil.')}","{watch();if(pending)reprend(true)}")
r("       cf.forEach(([k])=>held.delete(k));banner();","       cf.forEach(([k,,t])=>{held.delete(k);M.st[k]=t});banner();")
# même noyau : pas de rechargement rien que pour ça, mais si on recharge de toute façon, on prend aussi cette version (réglages, dernier lab ouvert)
r("  const pull=[],conf=[];\n  for(const k of KEYS){","  const pull=[],conf=[],plus=[];\n  for(const k of KEYS){")
r("    if(hi===ha){ajour(k,l,c.t);continue}","    if(hi===ha){if(!dirty)plus.push([k,cv,c.t]);ajour(k,l,c.t);continue}")
r("{await apply(pull,'✓ Progression mise à jour avec celle de ton autre appareil.');return}","{await apply(pull.concat(plus),'✓ Progression mise à jour avec celle de ton autre appareil.');return}")
# sans repère (premier passage de cette version) : ce qui peut baisser en progressant (erreurs, niveaux de révision, records de temps) ne sert pas à comparer
r("/* note qu'une clé est à jour","const gros=o=>{if(!o||typeof o!=='object'||Array.isArray(o))return o;const g=Object.assign({},o);for(const x of ['miss','qdue','act'])delete g[x];for(const x of ['srs','osiBest'])if(g[x])g[x]=Object.keys(g[x]);return g};\n/* note qu'une clé est à jour")
r("const ici=dirty&&(r?hi!==r:!dans(ni,na)),autre=r?ha!==r:!dans(na,ni);","const ici=dirty&&(r?hi!==r:!dans(gros(ni),gros(na))),autre=r?ha!==r:!dans(gros(na),gros(ni));")
# la question dit ce que contient chaque version
r("function askConflict(list){\n  const t=Math.max(...list.map(x=>x[2]));","""const nbt=(n,s)=>n?[`${n} ${n>1?s.replace(/( |$)/g,'s$1'):s}`]:[];
/* une progression en une ligne ; lit(k) = ce que cette version contient pour la clé k */
function resume(lit){const S=lu(lit(KEYS[0])),som=o=>Object.values(o||{}),fait=o=>som(o).filter(x=>x&&x.done).length,j=S.day&&S.day.d,n=new Date(),auj=Math.floor((n.getTime()-n.getTimezoneOffset()*60000)/864e5);
  const nl=lu(lit('tssr-netlab')),labs=[...som(noyau('tssr-cisco',lit('tssr-cisco'))),...som(noyau('tssr-linux',lit('tssr-linux'))),...som(nl.ex),...(nl.free||[])],ok=fait(labs);
  const N=[som(S.score).reduce((a,x)=>a+(x.n||0),0),som((S.parc||{}).r).filter(x=>x&&x.ok).length,ok+Object.keys(lu(lit('tssr-winsrv')).done||{}).length,labs.length-ok],
    T=[...nbt(N[0],'réponse'),...nbt(N[1],'étape validée'),...nbt(N[2],'lab réussi'),...nbt(N[3],'lab commencé')];
  return{n:N[0]+8*N[1]+8*N[2]+2*N[3],t:(T.join(', ')||'presque rien pour l’instant')+(j?`. Dernière réponse ${j===auj?'aujourd’hui':j===auj-1?'hier':'le '+new Date(j*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'})}`:'')}}
function askConflict(list){
  const t=Math.max(...list.map(x=>x[2])),la=Object.fromEntries(list),ra=resume(k=>k in la?la[k]:ls.get(k)),ri=resume(k=>ls.get(k)),ordre=L=>ri.n>ra.n?L.reverse():L;""")
r("""Laquelle garder ? L’autre est mise de côté dans « Sauvegardes et transfert » (en bas de Mon bilan), au cas où.</p>`,
    [[`Celle de l’autre appareil (${fmtH(t)})`,""","""Laquelle garder ?</p><ul>${ordre([`<li><b>Autre appareil</b> (${fmtH(t)}) : ${ra.t}.</li>`,`<li><b>Cet appareil</b> : ${ri.t}.</li>`]).join('')}</ul>
    <p>L’autre est mise de côté dans « Sauvegardes et transfert » (en bas de Mon bilan), au cas où.</p>`,
    ordre([['Celle de l’autre appareil',""")
r("le reste vient de ton autre appareil.')}]])}","le reste vient de ton autre appareil.')}]]))}")
