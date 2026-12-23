/* ---------- Menu : 9 rubriques ; les pages d'une rubrique sont des onglets en haut de l'écran ----------
   Les anciens boutons (#navPages, cachés) restent la seule façon d'ouvrir une page : recherche, liens et séance du jour cliquent dessus. */
const NAVG=[
 {g:'home',p:['home']},
 {g:'plan',p:['plan']},
 {g:'exo',p:['cas','soirs','atelier']},
 {g:'quest',p:['quiz:qcm','quiz:cartes','quiz:ouv','quiz:rev','carnet']},
 {g:'res',p:['netlab','cisco','dep','sr','ports','ordre']},
 {g:'sys',p:['linux','vm','cmd']},
 {g:'memo',p:['quiz:fiche','glo','clib','dec']},
 {g:'exam',p:['quiz:exam','quiz:oral','titre','dp']},
 {g:'bilan',p:['quiz:bilan']},
 {g:'search',p:['search']}];
const navBtn=k=>{const [t,qm]=k.split(':');return $(`#navPages button[data-tab="${t}"]`+(qm?`[data-qm="${qm}"]`:''))};
const navKey=()=>S.pref.tab==='quiz'?'quiz:'+(S.pref.qMode||'qcm'):S.pref.tab;
const navGrp=k=>NAVG.find(x=>x.p.includes(k));
function navTabs(){const k=navKey(),G=navGrp(k),T=$('#subTabs');if(!T)return;
  $$('#sideNav .gb').forEach(b=>{G&&b.dataset.grp===G.g?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
  if(!G||G.p.length<2){T.hidden=true;T.innerHTML='';return}
  S.pref.navp=S.pref.navp||{};S.pref.navp[G.g]=k;T.hidden=false;
  T.innerHTML=G.p.map(p=>{const b=navBtn(p),c=b.querySelector('.cnt');return `<button data-p="${p}" class="${b.classList.contains('pconly')?'pconly':''}"${p===k?' aria-current="page"':''}>${esc(b.querySelector('.lb').textContent.trim())}${c&&c.textContent?`<span class="cnt">${esc(c.textContent)}</span>`:''}</button>`}).join('');
  $$('#subTabs button').forEach(b=>b.onclick=()=>navBtn(b.dataset.p).click());
  const c=T.querySelector('[aria-current]');if(c&&T.scrollWidth>T.clientWidth)T.scrollLeft=c.offsetLeft-20}
$$('#sideNav .gb').forEach(b=>b.onclick=()=>{const G=NAVG.find(x=>x.g===b.dataset.grp),l=(S.pref.navp||{})[G.g],k=l&&G.p.includes(l)?l:G.p[0];
  if(G.p.length>1&&navGrp(navKey())===G){navBtn(navKey()).click();return}navBtn(k).click()});
