/* ---------- stockage local (facultatif) ---------- */
const KEY='tssr2-entrainement';
let S={};try{S=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
S.score=S.score||{};S.miss=S.miss||{};S.pref=S.pref||{};S.chrono=S.chrono||{};
/* La seconde fenêtre n'enregistre ni sa page, ni la leçon qu'elle affiche : au démarrage, l'appli retrouve celles de la première. */
const save=()=>{try{let o=S;if(document.body.classList.contains('second')){let d={};try{d=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}const p=d.pref||{},c=d.parc||{};
  o={...S,pref:{...S.pref}};for(const k of ['tab','qMode','duo','navp','lastTab','sideOff'])if(k in p)o.pref[k]=p[k];else delete o.pref[k];
  if(S.parc){o.parc={...S.parc};for(const k of ['cur','back'])if(k in c)o.parc[k]=c[k];else delete o.parc[k]}}
  localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
/* Deux fenêtres ouvertes : ce que l'autre enregistre est repris ici aussitôt. Restent propres à chaque fenêtre : la page, la leçon affichée
   et les réglages d'affichage (S.pref), sauf le thème et le style. Les modules font pareil avec PROG.partage ; les labs relisent
   leurs données avant d'écrire (relit, dans leurs fichiers). */
let fenT=0,fenL=false;addEventListener('storage',e=>{if(!e.key||!e.key.startsWith('tssr2-'))return;
  if(e.key===KEY){if(e.newValue==null)return location.reload();let n;try{n=JSON.parse(e.newValue)}catch(x){return}if(!n||typeof n!=='object')return;
    const p=n.pref||{};if(p.theme!==S.pref.theme||p.look!==S.pref.look){S.pref.theme=p.theme;S.pref.look=p.look;lookApply()}
    n.pref=S.pref;if(n.parc||S.parc){n.parc=n.parc||{};for(const k of ['cur','back'])if(S.parc&&k in S.parc)n.parc[k]=S.parc[k];else delete n.parc[k]}
    PROG.fondre(S,n)}
  else if(!PROG.cles.includes(e.key))return;else fenL=true;
  clearTimeout(fenT);fenT=setTimeout(fenSuit,400)});
/* Remet à jour ce qui est affiché, sans toucher à une question ou à un exercice en cours */
function fenSuit(){SIDX=null;if(Volet.vu('notes'))ntRender();if(Volet.vu('reel'))reelRender();planCheck();errCount();if(Volet.vu('home'))homeRender();if(Volet.vu('plan'))planRender();
  if(Volet.vu('parc')){const B=$('#parcBody'),y=B.closest('.pbody'),h=y.scrollTop,o=parcS().cur&&parcGet(parcS().cur),i=$('#paIn');
    if(!o){const L=[...B.querySelectorAll('.pst[open]')].map(x=>x.dataset.n);parcRender();B.querySelectorAll('.pst').forEach(x=>{x.open=L.includes(x.dataset.n)});y.scrollTop=h}
    else if(parcRow(o.id).s==='p'&&!(i&&i.value)){parcRender();y.scrollTop=h}}
  if(fenL)$$('.labpick').forEach(p=>{if(!p.hidden&&p.getClientRects().length)p.dispatchEvent(new Event('labs'))});fenL=false;navTabs()}
function renderScore(m){const s=S.score[m];$$(`[data-score="${m}"]`).forEach(e=>e.textContent=s&&s.n?`${s.ok}/${s.n} justes · ${Math.round(100*s.ok/s.n)} %`:'')}
function tally(m,ok){const s=S.score[m]||(S.score[m]={ok:0,n:0});s.n++;if(ok)s.ok++;dayCount();try{planCount(m)}catch(e){}save();renderScore(m)}
