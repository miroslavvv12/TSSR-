<style>
#syncBan{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:80;width:min(540px,calc(100vw - 24px));background:var(--surface);color:var(--fg);border:2px solid var(--accent);border-radius:14px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:8px;font-size:15px;line-height:1.45}
#syncBan p{margin:0}#syncBan .actions{margin:0}
#autoSyncSt{margin:0 0 8px;font-weight:600}
</style>
<script>
/* ---------- Synchro automatique PC ↔ iPhone ----------
   Quand l'appli est ouverte dans Claude : chaque clé de progression est un document de l'espace privé
   de l'utilisateur (data/users/<id>/<clé> = {z, v, t, dev} ; z=1 : v est compressé en gzip puis base64).
   tssr-sync (propre à l'appareil, jamais envoyée) : dev, h = empreinte de chaque clé au dernier accord,
   st = date cloud au dernier accord, last = dernière synchro.
   Changé ici seulement → envoi. Changé ailleurs seulement → copie ici puis rechargement de la page
   (l'appli garde sa progression en mémoire). Changé des deux côtés → on demande laquelle garder.
   Avant chaque remplacement, une copie va dans « Mes sauvegardes ». */
(()=>{
const KEYS=['tssr-entrainement','tssr-cisco','tssr-linux','tssr-ciscolib-fav','tssr-ciscolib-cartes','tssr-ciscolib-quiz','tssr-ciscolib-erreurs','tssr-ecf','tssr-ecf-drill'];
const MK='tssr-sync';
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},
  set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(e){return false}}};
let M={};try{M=JSON.parse(ls.get(MK)||'{}')||{}}catch(e){}
M.h=M.h||{};M.st=M.st||{};if(!M.dev)M.dev=Math.random().toString(36).slice(2,10);
const saveM=()=>ls.set(MK,JSON.stringify(M));
const hash=s=>{if(s==null)return '0';let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return (b>>>0).toString(36)+(a>>>0).toString(36)+':'+s.length};
const base=k=>M.h[k]||'0';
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
const okStatus=()=>status(`☁️ Synchronisée automatiquement entre tes appareils${M.last?' · dernière synchro '+fmtH(M.last):''}.`);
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
let queue=Promise.resolve(),db=null,root='',cloud={},ready=false,busy={},held=new Set(),pending=null,lastAct=0;
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{lastAct=Date.now()},{capture:true,passive:true}));
const reloadNow=msg=>{try{sessionStorage.setItem('tssr-sync-msg',msg);sessionStorage.setItem('tssr-sync-rl',''+Date.now())}catch(e){}location.reload()};
const recentlyReloaded=()=>{try{return Date.now()-(+sessionStorage.getItem('tssr-sync-rl')||0)<20000}catch(e){return false}};

async function apply(list,msg){await backup('avant synchro');
  for(const [k,v,t] of list){ls.set(k,v);M.h[k]=hash(v);M.st[k]=t}
  M.last=Date.now();saveM();reloadNow(msg)}

async function pushNow(k){
  if(!db||held.has(k))return;
  if(busy[k]){busy[k]=2;return}busy[k]=1;
  const v=ls.get(k),t=Date.now();
  try{const p=await pack(v);await db.doc(root+k).set({z:p.z,v:p.v,t,dev:M.dev});
    M.h[k]=hash(v);M.st[k]=t;M.last=t;saveM();if(!pending&&!held.size)okStatus()}
  catch(e){status('☁️ Envoi impossible pour l’instant (connexion ?). Nouvel essai dans un moment ; ta progression reste enregistrée ici.')}
  const again=busy[k]===2;busy[k]=0;if(again)pushNow(k)}

/* Changements locaux : vérifiés toutes les 4 s, et quand on quitte la page. */
function watch(){if(!ready||pending)return;for(const k of KEYS){if(busy[k]||held.has(k))continue;if(hash(ls.get(k))!==base(k))pushNow(k)}}

async function reconcile(first){
  const pull=[],conf=[];
  for(const k of KEYS){
    if(busy[k]||held.has(k))continue;
    const c=cloud[k],l=ls.get(k),lh=hash(l),dirty=lh!==base(k),fresh=!!c&&c.t!==(M.st[k]||0);
    if(!dirty&&!fresh)continue;
    if(!fresh){if(c&&hash(await unpack(c))===lh){M.h[k]=lh;M.st[k]=c.t}else pushNow(k);continue}
    let cv;try{cv=await unpack(c)}catch(e){continue}
    if(hash(cv)===lh){M.h[k]=lh;M.st[k]=c.t;continue}
    (dirty?conf:pull).push([k,cv,c.t]);
  }
  saveM();
  if(conf.length){conf.forEach(([k])=>held.add(k));askConflict(conf.concat(pull));return}
  if(pull.length){
    const idle=first||document.hidden||Date.now()-lastAct>60000;
    if(idle&&!recentlyReloaded()){await apply(pull,'✓ Progression mise à jour avec celle de ton autre appareil.');return}
    pending=pull;
    banner(`<p><strong>☁️ Tu as progressé sur ton autre appareil.</strong> Recharge pour retrouver cette progression ici.</p>`,
      [['Recharger maintenant',()=>apply(pending,'✓ Progression mise à jour avec celle de ton autre appareil.')]]);
    status('☁️ Nouvelle progression reçue de ton autre appareil : recharge la page.');return}
  if(!held.size)okStatus()}

function askConflict(list){
  const t=Math.max(...list.map(x=>x[2]));
  status('☁️ Synchro en attente de ton choix.');
  banner(`<p><strong>☁️ Ta progression a changé ici et sur ton autre appareil.</strong> Laquelle garder ? L’autre est mise de côté dans « Mes sauvegardes » (en bas de page → Transférer ma progression), au cas où.</p>`,
    [[`Celle de l’autre appareil (${fmtH(t)})`,()=>{list.forEach(([k])=>held.delete(k));apply(list,'✓ Progression de ton autre appareil récupérée. Celle d’ici est dans « Mes sauvegardes ».')}],
     ['Celle de cet appareil',async()=>{
       /* garde une trace de la version de l'autre appareil avant de l'écraser */
       const over={};for(const [k,v] of list)over[k]=v;await backup('progression de l’autre appareil',over);
       const cf=list.filter(([k])=>held.has(k)),pl=list.filter(([k])=>!held.has(k));
       cf.forEach(([k])=>held.delete(k));banner();
       await Promise.all(cf.map(([k])=>pushNow(k)));
       if(pl.length)apply(pl,'✓ Progression d’ici gardée et envoyée ; le reste vient de ton autre appareil.')}]])}

async function start(){
  try{const m=sessionStorage.getItem('tssr-sync-msg');if(m){sessionStorage.removeItem('tssr-sync-msg');setTimeout(()=>flash(m),600)}}catch(e){}
  if(!window.claude||typeof claude.use!=='function'){status('Ta progression est enregistrée sur cet appareil. Pour la synchro automatique PC ↔ iPhone, ouvre l’appli dans Claude.');return}
  status('☁️ Connexion à la synchro…');
  const slow=setTimeout(()=>{if(!ready)status('☁️ Synchro pas encore disponible (connexion ?). Ta progression reste enregistrée sur cet appareil.')},12000);
  let user=null;try{[db,user]=await Promise.all([claude.use('db'),claude.use('user')])}catch(e){}
  const id=db&&user?await user.id().catch(()=>null):null;
  if(!db||!id){clearTimeout(slow);db=null;status('Ta progression est enregistrée sur cet appareil. La synchro automatique demande d’être connecté à ton compte Claude.');return}
  root='data/users/'+id+'/';
  db.collection('data/users/'+id).onSnapshot(async s=>{
    if(s.metadata&&s.metadata.fromCache)return;
    clearTimeout(slow);const nc={};for(const d of s.docs)if(KEYS.includes(d.id))nc[d.id]=d.data();cloud=nc;
    const first=!ready;ready=true;queue=queue.then(()=>reconcile(first)).catch(()=>{})
  },()=>{clearTimeout(slow);status('☁️ Synchro indisponible pour l’instant. Ta progression reste enregistrée sur cet appareil.')});
  setInterval(watch,4000);
  addEventListener('pagehide',watch);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){watch();if(pending)apply(pending,'✓ Progression mise à jour avec celle de ton autre appareil.')}});
}
start();
})();
</script>
