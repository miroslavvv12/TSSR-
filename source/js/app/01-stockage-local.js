/* ---------- stockage local (facultatif) ---------- */
const KEY='tssr2-entrainement';
let S={};try{S=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
S.score=S.score||{};S.miss=S.miss||{};S.pref=S.pref||{};S.chrono=S.chrono||{};
const save=()=>{try{let o=S;if(document.body.classList.contains('second')){let p={};try{p=JSON.parse(localStorage.getItem(KEY)).pref||{}}catch(e){}
  o={...S,pref:{...S.pref}};for(const k of ['tab','qMode','duo','navp','lastTab','sideOff'])if(k in p)o.pref[k]=p[k];else delete o.pref[k]}
  localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
/* Deux fenêtres ouvertes : ce que l'autre enregistre est repris ici aussitôt, dans les mêmes objets (les pages ouvertes s'en servent).
   Les réglages d'affichage (S.pref) restent propres à chaque fenêtre. Les labs relisent leurs données avant d'écrire (relit, dans leurs fichiers). */
const fondre=(a,b)=>{if(a===b)return;if(Array.isArray(a))a.length=b.length;else for(const k of Object.keys(a))if(!(k in b))delete a[k];
  for(const k of Object.keys(b)){const x=a[k],y=b[k];if(x&&y&&typeof x==='object'&&typeof y==='object'&&Array.isArray(x)===Array.isArray(y))fondre(x,y);else a[k]=y}};
let fenT=0;addEventListener('storage',e=>{if(e.key!==KEY)return;if(e.newValue==null)return location.reload();let n;try{n=JSON.parse(e.newValue)}catch(x){return}
  if(!n||typeof n!=='object')return;n.pref=S.pref;fondre(S,n);clearTimeout(fenT);
  fenT=setTimeout(()=>{planCheck();errCount();const t=S.pref.tab;if(t==='home')homeRender();else if(t==='plan')planRender();else if(t==='parc'&&!parcS().cur)parcRender()},400)});
function renderScore(m){const s=S.score[m];$$(`[data-score="${m}"]`).forEach(e=>e.textContent=s&&s.n?`${s.ok}/${s.n} justes · ${Math.round(100*s.ok/s.n)} %`:'')}
function tally(m,ok){const s=S.score[m]||(S.score[m]={ok:0,n:0});s.n++;if(ok)s.ok++;dayCount();try{planCount(m)}catch(e){}save();renderScore(m)}
