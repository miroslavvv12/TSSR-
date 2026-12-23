/* ---------- Synchro automatique PC ↔ iPhone ----------
   Quand l'appli est ouverte dans Claude : chaque clé de progression est un document de l'espace privé
   de l'utilisateur (data/users/<id>/<clé> = {z, v, t, dev} ; z=1 : v est compressé en gzip puis base64).
   tssr-sync (propre à l'appareil, jamais envoyée) : dev, h = empreinte de chaque clé au dernier accord,
   st = date cloud au dernier accord, last = dernière synchro.
   Changé ici seulement → envoi. Changé ailleurs seulement → copie ici puis rechargement de la page
   (l'appli garde sa progression en mémoire). Changé des deux côtés → on demande laquelle garder.
   Avant chaque remplacement, une copie va dans « Mes sauvegardes ». */
(()=>{
const KEYS=['tssr-entrainement','tssr-cisco','tssr-netlab','tssr-linux','tssr-winsrv','tssr-ciscolib-fav','tssr-ciscolib-cartes','tssr-ciscolib-quiz','tssr-ciscolib-erreurs','tssr-ecf','tssr-ecf-drill'];
const MK='tssr-sync';
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},
  set:(k,v)=>{try{Porte.ecrit(k,v);return true}catch(e){return false}}};
let M={};try{M=JSON.parse(ls.get(MK)||'{}')||{}}catch(e){}
M.h=M.h||{};M.st=M.st||{};M.n=M.n||{};if(!M.dev)M.dev=Math.random().toString(36).slice(2,10);
const saveM=()=>ls.set(MK,JSON.stringify(M));
/* Deux fenêtres ouvertes : elles partagent la même mémoire de synchro. */
addEventListener('storage',e=>{if(e.key!==MK||!e.newValue)return;try{const n=JSON.parse(e.newValue);if(n&&n.dev===M.dev){M.h=n.h||{};M.st=n.st||{};M.n=n.n||{};M.last=n.last}}catch(x){}});
const hash=s=>{if(s==null)return '0';let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return (b>>>0).toString(36)+(a>>>0).toString(36)+':'+s.length};
const HC={},hk=(k,v)=>{const c=HC[k];return c&&c[0]===v?c[1]:(HC[k]=[v,hash(v)])[1]};
const base=k=>M.h[k]||'0';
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
const gros=o=>{if(!o||typeof o!=='object'||Array.isArray(o))return o;const g=Object.assign({},o);for(const x of ['miss','qdue','act'])delete g[x];for(const x of ['srs','osiBest'])if(g[x])g[x]=Object.keys(g[x]);return g};
/* note qu'une clé est à jour : v = ce qui est enregistré ici, t = version en ligne */
const ajour=(k,v,t)=>{M.h[k]=hash(v);M.st[k]=t;M.n[k]=empr(k,v)};
const b64e=u8=>{let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s)};
const b64d=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const gz=async(u8,dir)=>new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(dir?new CompressionStream('gzip'):new DecompressionStream('gzip'))).arrayBuffer());
async function pack(v){if(v==null)return{z:0,v:null};
  if(typeof CompressionStream!=='undefined'){try{return{z:1,v:b64e(await gz(new TextEncoder().encode(v),true))}}catch(e){}}return{z:0,v}}
async function unpack(d){if(!d||d.v==null)return null;return d.z?new TextDecoder().decode(await gz(b64d(d.v),false)):String(d.v)}
const fmtH=t=>{const d=new Date(t),td=new Date();const h=d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  return d.toDateString()===td.toDateString()?'à '+h:'le '+d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})+' à '+h};

/* ---------- Affichage ---------- */
function status(txt){for(const id of ['autoSyncSt','autoSyncFoot']){const e=document.getElementById(id);if(e)e.textContent=txt}}
const okStatus=()=>status(`Synchronisée automatiquement entre tes appareils${M.last?' · dernière synchro '+fmtH(M.last):''}.`);
function banner(html,btns){let e=document.getElementById('syncBan');
  if(!html){if(e)e.remove();return}
  if(!e){e=document.createElement('div');e.id='syncBan';e.setAttribute('role','alert');document.body.appendChild(e)}
  e.innerHTML=html+`<div class="actions">${btns.map((b,i)=>`<button class="btn${i===0?' primary':''}" data-i="${i}">${b[0]}</button>`).join('')}</div>`;
  e.querySelectorAll('button').forEach(b=>b.onclick=()=>btns[+b.dataset.i][1]())}
function flash(txt){banner(`<p>${txt}</p>`,[['OK',()=>banner()]]);setTimeout(()=>{const e=document.getElementById('syncBan');if(e&&e.textContent.startsWith(txt.slice(0,12)))banner()},6000)}

/* ---------- Copie de sécurité (même format que « Mes sauvegardes ») ---------- */
async function backup(note,over){try{
  const d={v:1,date:new Date().toISOString().slice(0,10)};for(const k of KEYS)d[k]=over&&k in over?over[k]:ls.get(k);
  const raw=new TextEncoder().encode(JSON.stringify(d));let c='TSSR1:'+b64e(raw);
  if(typeof CompressionStream!=='undefined'){try{c='TSSRz1:'+b64e(await gz(raw,true))}catch(e){}}
  let L=[];try{L=JSON.parse(ls.get('tssr-sauvegardes')||'[]')||[]}catch(e){}
  const n=new Date(),day=Math.floor((n.getTime()-n.getTimezoneOffset()*60000)/864e5);
  L.unshift({d:day,date:d.date,c,note});
  for(let i=Math.min(L.length,8);i>0;i--){if(ls.set('tssr-sauvegardes',JSON.stringify(L.slice(0,i))))break}}catch(e){}}

/* ---------- Synchro ---------- */
let queue=Promise.resolve(),db=null,root='',cloud={},ready=false,busy={},held=new Set(),pending=null,lastAct=0,vuT=0;
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{lastAct=Date.now()},{capture:true,passive:true}));
const reloadNow=msg=>{try{sessionStorage.setItem('tssr-sync-msg',msg);sessionStorage.setItem('tssr-sync-rl',''+Date.now())}catch(e){}Porte.recharge()};
const recentlyReloaded=()=>{try{return Date.now()-(+sessionStorage.getItem('tssr-sync-rl')||0)<20000}catch(e){return false}};

async function apply(list,msg){await backup('avant synchro');
  let n=0;for(const [k,v,t] of list)if(ls.set(k,v)){ajour(k,v,t);n++}
  if(!n){status('La mémoire de ce navigateur est pleine : la progression de ton autre appareil n’a pas pu être copiée ici.');return}
  M.last=Date.now();saveM();reloadNow(msg);
  setTimeout(()=>banner('<p>Ta progression est à jour. Recharge la page pour la retrouver.</p>',[['Recharger',()=>Porte.recharge()]]),12000)}

async function pushNow(k){
  if(!db||held.has(k))return;
  if(busy[k]){busy[k]=2;return}busy[k]=1;let neuf=false;
  try{
    /* après une pause (veille, coupure), l'autre appareil a peut-être envoyé quelque chose : le demander avant d'écrire par-dessus */
    if(Date.now()-vuT>30000){const s=await db.doc(root+k).get(),d=s.exists?s.data():null;if(s.metadata&&s.metadata.fromCache)throw 0;vuT=Date.now();
      if(d&&d.t!==(M.st[k]||0)&&d.dev!==M.dev){cloud[k]=d;neuf=true}}
    if(!neuf){const v=ls.get(k),t=Date.now(),p=await pack(v);await db.doc(root+k).set({z:p.z,v:p.v,t,dev:M.dev});vuT=Date.now();
      ajour(k,v,t);M.last=t;saveM();if(!pending&&!held.size)okStatus()}}
  catch(e){status('Envoi impossible pour l’instant (connexion ?). Nouvel essai dans un moment ; ta progression reste enregistrée ici.')}
  const again=busy[k]===2;busy[k]=0;if(neuf)queue=queue.then(()=>reconcile(false)).catch(()=>{});else if(again)pushNow(k)}

/* Changements locaux : vérifiés toutes les 4 s, et quand on quitte la page. */
function watch(){if(!ready||pending)return;for(const k of KEYS){if(busy[k]||held.has(k))continue;if(hk(k,ls.get(k))!==base(k))pushNow(k)}}

const reprend=v=>{pending=null;banner();queue=queue.then(()=>reconcile(v)).catch(()=>{})};
/* first : true à l'ouverture, 'oui' quand tu as demandé à recharger */
async function reconcile(first){
  const pull=[],conf=[],plus=[];
  for(const k of KEYS){
    if(busy[k]||held.has(k))continue;
    const c=cloud[k],l=ls.get(k),lh=hk(k,l),dirty=lh!==base(k),fresh=!!c&&c.t!==(M.st[k]||0);
    if(!dirty&&!fresh){if(l!=null&&!M.n[k])M.n[k]=empr(k,l);continue}
    /* envoi d'une autre fenêtre de cet appareil : la version d'ici est à jour, il n'y a rien à choisir */
    if(fresh&&c.dev===M.dev){try{ajour(k,await unpack(c),c.t);if(hk(k,ls.get(k))!==M.h[k])pushNow(k)}catch(e){}continue}
    if(!fresh){if(c&&hash(await unpack(c))===lh)ajour(k,l,c.t);else pushNow(k);continue}
    let cv;try{cv=await unpack(c)}catch(e){continue}
    /* qui a vraiment avancé depuis le dernier passage : ici, l'autre appareil, les deux ? (sans repère, on regarde si l'une contient l'autre) */
    const ni=noyau(k,l),na=noyau(k,cv),hi=hash(JSON.stringify(ni)),ha=hash(JSON.stringify(na)),r=M.n[k];
    if(hi===ha){if(!dirty)plus.push([k,cv,c.t]);ajour(k,l,c.t);continue}
    const ici=dirty&&(r?hi!==r:!dans(gros(ni),gros(na))),autre=r?ha!==r:!dans(gros(na),gros(ni));
    if(ici&&!autre){M.st[k]=c.t;pushNow(k);continue}
    (ici?conf:pull).push([k,cv,c.t]);
  }
  saveM();
  if(conf.length){conf.forEach(([k])=>held.add(k));askConflict(conf.concat(pull));return}
  if(pull.length){
    const idle=first||document.hidden||Date.now()-lastAct>60000;
    if(first==='oui'||idle&&!recentlyReloaded()){await apply(pull.concat(plus),'✓ Progression mise à jour avec celle de ton autre appareil.');return}
    pending=pull;
    banner(`<p><strong>Tu as progressé sur ton autre appareil.</strong> Recharge pour retrouver cette progression ici.</p>`,
      [['Recharger maintenant',()=>reprend('oui')]]);
    status('Nouvelle progression reçue de ton autre appareil : recharge la page.');return}
  if(!held.size)okStatus()}

const nbt=(n,s)=>n?[`${n} ${n>1?s.replace(/( |$)/g,'s$1'):s}`]:[];
/* une progression en une ligne ; lit(k) = ce que cette version contient pour la clé k */
function resume(lit){const S=lu(lit(KEYS[0])),som=o=>Object.values(o||{}),fait=o=>som(o).filter(x=>x&&x.done).length,j=S.day&&S.day.d,n=new Date(),auj=Math.floor((n.getTime()-n.getTimezoneOffset()*60000)/864e5);
  const nl=lu(lit('tssr-netlab')),labs=[...som(noyau('tssr-cisco',lit('tssr-cisco'))),...som(noyau('tssr-linux',lit('tssr-linux'))),...som(nl.ex),...(nl.free||[])],ok=fait(labs);
  const N=[som(S.score).reduce((a,x)=>a+(x.n||0),0),som((S.parc||{}).r).filter(x=>x&&x.ok).length,ok+Object.keys(lu(lit('tssr-winsrv')).done||{}).length,labs.length-ok],
    T=[...nbt(N[0],'réponse'),...nbt(N[1],'étape validée'),...nbt(N[2],'lab réussi'),...nbt(N[3],'lab commencé')];
  return{n:N[0]+8*N[1]+8*N[2]+2*N[3],t:(T.join(', ')||'presque rien pour l’instant')+(j?`. Dernière réponse ${j===auj?'aujourd’hui':j===auj-1?'hier':'le '+new Date(j*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'})}`:'')}}
function askConflict(list){
  const t=Math.max(...list.map(x=>x[2])),la=Object.fromEntries(list),ra=resume(k=>k in la?la[k]:ls.get(k)),ri=resume(k=>ls.get(k)),ordre=L=>ri.n>ra.n?L.reverse():L;
  status('Synchro en attente de ton choix.');
  banner(`<p><strong>Ta progression a changé ici et sur ton autre appareil.</strong> Laquelle garder ?</p><ul>${ordre([`<li><b>Autre appareil</b> (${fmtH(t)}) : ${ra.t}.</li>`,`<li><b>Cet appareil</b> : ${ri.t}.</li>`]).join('')}</ul>
    <p>L’autre est mise de côté dans « Sauvegardes et transfert » (en bas de Mon bilan), au cas où.</p>`,
    ordre([['Celle de l’autre appareil',()=>{list.forEach(([k])=>held.delete(k));apply(list,'✓ Progression de ton autre appareil récupérée. Celle d’ici est dans « Mes sauvegardes ».')}],
     ['Celle de cet appareil',async()=>{
       /* garde une trace de la version de l'autre appareil avant de l'écraser */
       const over={};for(const [k,v] of list)over[k]=v;await backup('progression de l’autre appareil',over);
       const cf=list.filter(([k])=>held.has(k)),pl=list.filter(([k])=>!held.has(k));
       cf.forEach(([k,,t])=>{held.delete(k);M.st[k]=t});banner();
       await Promise.all(cf.map(([k])=>pushNow(k)));
       if(pl.length)apply(pl,'✓ Progression d’ici gardée et envoyée ; le reste vient de ton autre appareil.')}]]))}

async function start(){
  try{const m=sessionStorage.getItem('tssr-sync-msg');if(m){sessionStorage.removeItem('tssr-sync-msg');setTimeout(()=>flash(m),600)}}catch(e){}
  if(!window.claude||typeof claude.use!=='function'){status('Ta progression est enregistrée sur cet appareil. Pour la synchro automatique PC ↔ iPhone, ouvre l’appli dans Claude.');return}
  status('Connexion à la synchro…');
  const slow=setTimeout(()=>{if(!ready)status('Synchro pas encore disponible (connexion ?). Ta progression reste enregistrée sur cet appareil.')},12000);
  let user=null;try{[db,user]=await Promise.all([claude.use('db'),claude.use('user')])}catch(e){}
  const id=db&&user?await user.id().catch(()=>null):null;
  if(!db||!id){clearTimeout(slow);db=null;status('Ta progression est enregistrée sur cet appareil. La synchro automatique demande d’être connecté à ton compte Claude.');return}
  root='data/users/'+id+'/';
  db.collection('data/users/'+id).onSnapshot(async s=>{
    if(s.metadata&&s.metadata.fromCache)return;
    clearTimeout(slow);const nc={};for(const d of s.docs)if(KEYS.includes(d.id))nc[d.id]=d.data();cloud=nc;
    vuT=Date.now();const first=!ready;ready=true;queue=queue.then(()=>reconcile(first)).catch(()=>{})
  },()=>{clearTimeout(slow);status('Synchro indisponible pour l’instant. Ta progression reste enregistrée sur cet appareil.')});
  setInterval(watch,4000);
  addEventListener('pagehide',watch);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){watch();if(pending)reprend(true)}});
}
start();
})();
