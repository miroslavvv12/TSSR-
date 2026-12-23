/* ---------- Menu, pages et volets ---------- */
/* Sur PC le menu reste à gauche (on peut le réduire aux icônes) ; sur téléphone c'est un tiroir qui glisse depuis la gauche. */
const wide=matchMedia('(min-width:1000px)');
const sideOpen=()=>wide.matches?!document.body.classList.contains('rail'):document.body.classList.contains('side-open');
function sideSet(open){const B=document.body;
  if(wide.matches){B.classList.remove('side-open');B.classList.toggle('rail',!open);S.pref.sideOff=!open;save()}
  else{B.classList.toggle('side-open',open);$('#scrim').hidden=!open;if(open){const c=$('#sideNav .gb[aria-current="page"]')||$('#sideNav .gb');c&&c.focus({preventScroll:true})}}
  sideEtat()}
function sideEtat(){const o=sideOpen(),b=$('#railBtn');$('#menuBtn').setAttribute('aria-expanded',o);b.title=o?'':'Agrandir le menu';b.setAttribute('aria-label',o?'Réduire le menu':'Agrandir le menu');
  $$('#side .gb').forEach(g=>{if(g!==b)g.title=o?'':g.querySelector('.lb').textContent})}
$('#menuBtn').onclick=()=>sideSet(!sideOpen());$('#railBtn').onclick=()=>sideSet(!sideOpen());$('#sideClose').onclick=()=>{sideSet(false);$('#menuBtn').focus()};$('#scrim').onclick=()=>sideSet(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!wide.matches&&sideOpen()){sideSet(false);$('#menuBtn').focus()}});
const sideInit=()=>{document.body.classList.remove('side-open');$('#scrim').hidden=true;document.body.classList.toggle('rail',wide.matches&&(!!S.pref.sideOff||document.body.classList.contains('second')));sideEtat()};
wide.addEventListener?wide.addEventListener('change',sideInit):wide.addListener(sideInit);sideInit();
// Glisser vers la gauche ferme le tiroir.
{let x0=null;$('#side').addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});$('#side').addEventListener('touchend',e=>{if(x0!=null&&x0-e.changedTouches[0].clientX>60&&!wide.matches)sideSet(false);x0=null},{passive:true})}
/* Apparence */
function lookApply(){const R=document.documentElement,L=S.pref.look||'warm',T=S.pref.theme||'auto';R.dataset.look=L;if(T==='auto')delete R.dataset.theme;else R.dataset.theme=T;
  $$('#lookSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===L));$$('#themeSeg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===T))}
$$('#lookSeg button').forEach(b=>b.onclick=()=>{S.pref.look=b.dataset.v;save();lookApply()});
$$('#themeSeg button').forEach(b=>b.onclick=()=>{S.pref.theme=b.dataset.v;save();lookApply()});
lookApply();
{const b=$('#lookBtn'),p=$('#lookPop'),ferme=()=>{p.hidden=true;b.setAttribute('aria-expanded','false')};
  b.onclick=()=>{if(!p.hidden){ferme();return}p.hidden=false;b.setAttribute('aria-expanded','true');const r=b.getBoundingClientRect();p.style.left=Math.max(8,Math.min(r.left,innerWidth-p.offsetWidth-8))+'px';p.style.top=Math.max(8,r.top-p.offsetHeight-8)+'px';p.querySelector('[aria-pressed="true"]').focus()};
  document.addEventListener('pointerdown',e=>{if(!p.hidden&&!e.target.closest('#lookPop,#lookBtn'))ferme()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!p.hidden){ferme();b.focus();e.preventDefault()}})}

/* Rubriques du menu ; les pages d'une rubrique sont des onglets en haut du volet.
   Une page = un bouton caché de #navPages. Sa clé : « cisco », ou « quiz:qcm » pour les modes de questions.
   Ces boutons restent la seule façon d'ouvrir une page : recherche, liens et séance du jour cliquent dessus. */
const NAVG=[
 {g:'home',s:'titre',p:['home']},
 {g:'plan',s:'titre',p:['parc','plan']},
 {g:'exo',s:'prat',p:['cas','soirs','atelier']},
 {g:'quest',s:'cours',p:['quiz:qcm','quiz:cartes','quiz:ouv','quiz:rev','carnet']},
 {g:'res',s:'prat',p:['netlab','reseau','cisco','dep','sr','ports','ordre']},
 {g:'sys',s:'prat',p:['winsrv','linux','vm','cmd']},
 {g:'memo',s:'memo',p:['quiz:fiche','verif','glo','clib','dec']},
 {g:'exam',s:'cours',p:['quiz:exam','quiz:oral','titre','dp']},
 {g:'bilan',s:'titre',p:['quiz:bilan']},
 {g:'search',s:'titre',p:['search']}];
const navBtn=k=>{const [t,qm]=k.split(':');return $(`#navPages button[data-tab="${t}"]`+(qm?`[data-qm="${qm}"]`:''))};
const navKey=()=>S.pref.tab==='quiz'?'quiz:'+(S.pref.qMode||'qcm'):S.pref.tab;
const navGrp=k=>NAVG.find(x=>x.p.includes(k));
const navNom=k=>navBtn(k).querySelector('.lb').textContent.trim();
const navIco=k=>navBtn(k).dataset.ic;
/* Section qui affiche une page : QCM, cartes, questions ouvertes et révisions partagent la même. */
const QSEC={fiche:'qzFiche',exam:'qzExam',oral:'qzOral',bilan:'qzBilan'};
const SEC=k=>{const [t,m]=k.split(':');return m?QSEC[m]||'quiz':t};
const secOf=k=>(navGrp(k)||{}).s||'titre';

/* ---------- Volets : une page, ou deux côte à côte ----------
   Chaque volet montre une page ; l'un des deux est actif, S.pref.tab et qMode suivent le volet actif.
   Où s'ouvre une page quand deux volets sont affichés : si elle est déjà visible, on y va ; si on l'ouvre depuis le contenu
   d'une page (leçon → lab, séance → exercice), dans l'autre volet, pour garder la première sous les yeux ; sinon dans le volet actif. */
const Volet=(()=>{
  const B=document.body,panes=$('#panes'),sp=$('#split'),P={};
  for(const p of ['a','b']){const el=$(p==='a'?'#paneA':'#paneB');P[p]={el,corps:el.querySelector('.pbody'),wrap:el.querySelector('.wrap'),tete:el.querySelector('.phead'),tabs:el.querySelector('.subtabs'),outils:el.querySelector('.ptools'),k:null,s:null}}
  const d0=S.pref.duo?JSON.parse(JSON.stringify(S.pref.duo)):null;   /* les deux pages de la dernière fois */
  let on=false,act='a',cote=null,force=false,src=null,plein_=false,grand=null,r=.5,natif=false;const hist=[];
  const autre=p=>p==='a'?'b':'a',sec=s=>document.getElementById(s);
  /* Déplacer une page sans perdre le défilement de ses terminaux et de ses listes */
  function porte(n,w){if(n.parentNode===w)return;
    if(w.moveBefore&&n.isConnected){try{w.moveBefore(n,null);return}catch(e){}}
    const T=[...n.querySelectorAll('*')].filter(x=>x.scrollTop||x.scrollLeft).map(x=>[x,x.scrollTop,x.scrollLeft]);w.appendChild(n);T.forEach(([x,t,l])=>{x.scrollTop=t;x.scrollLeft=l})}
  function pose(k,p){const V=P[p],s=SEC(k),n=sec(s);porte(n,V.wrap);for(const x of V.wrap.children)if(x.tagName==='SECTION')x.hidden=x!==n;V.k=k;V.s=s;V.el.dataset.sec=secOf(k);V.el.dataset.pg=k}
  function vide(p){P[p].k=P[p].s=null}
  /* Affiche la page k ; appelé par tab(), qui remplit ensuite la page. */
  function montre(k){const s=SEC(k);let p='a';
    if(on){
      if(cote&&!P[cote].k&&P[autre(cote)].s===s){p=autre(cote);on=false;if(p==='b'){vide('b');pose(k,'a');p='a'}}   /* même écran que la page d'à côté : une seule reste */
      else if(cote&&force){p=cote;if(P[autre(p)].s===s)echange()}
      else if(P.a.s===s)p='a';else if(P.b.s===s)p='b';
      else p=cote||(src?autre(src):act)}
    if(P[p].k&&P[p].k!==k)note(P[p].k);
    pose(k,p);active(p)}
  function note(k){const i=hist.indexOf(k);if(i>=0)hist.splice(i,1);hist.unshift(k);hist.length=Math.min(hist.length,8)}
  function active(p){act=p;const k=P[p].k;if(!k)return;const [t,m]=k.split(':');S.pref.tab=t;if(m&&m!==qMode)qMode=S.pref.qMode=m;maj()}
  function echange(){const a=P.a.k,b=P.b.k,ya=P.a.corps.scrollTop,yb=P.b.corps.scrollTop;if(!a||!b)return;
    vide('a');vide('b');pose(b,'a');pose(a,'b');P.a.corps.scrollTop=yb;P.b.corps.scrollTop=ya;act=autre(act);if(grand)grand=autre(grand);maj()}
  /* Ferme un volet : l'autre page reste, avec son défilement. */
  function ferme(p){if(!on)return;const o=autre(p),k=P[o].k,y=P[o].corps.scrollTop;if(P[p].k)note(P[p].k);on=false;grand=null;
    if(P[p].s)sec(P[p].s).hidden=true;
    if(o==='b'){vide('b');pose(k,'a');P.a.corps.scrollTop=y}
    vide('b');active('a');navMark();save()}
  /* Ouvre la page k d'un côté ('a' gauche, 'b' droite). Avec une seule page à l'écran, elle garde l'autre côté. */
  function ouvre(k,c){
    if(!c||!wide.matches){navBtn(k).click();return}
    if(on){if(P[c].k===k){active(c);navMark();return}if(P[autre(c)].k===k){echange();active(c);navMark();save();return}}
    else{const cur=P.a.k,y=P.a.corps.scrollTop,o=autre(c);on=true;
      if(cur===k){const v=hist.find(x=>SEC(x)!==SEC(k)&&x!=='search')||(SEC(k)==='parc'?'home':'parc');   /* on a déposé la page affichée : sa voisine est la page précédente */
        if(c==='b'){vide('a');pose(k,'b');P.b.corps.scrollTop=y}else vide('b');
        cote=o;force=true;try{navBtn(v).click()}finally{cote=null;force=false}active(c);navMark();save();return}
      if(SEC(cur)===SEC(k)){on=false;navBtn(k).click();toast('Ces deux pages utilisent le même écran : une seule à la fois.');return}
      if(c==='a'){vide('a');pose(cur,'b');P.b.corps.scrollTop=y;act='b'}else vide('b')}
    cote=c;force=true;try{navBtn(k).click()}finally{cote=null;force=false}}
  /* Exécute f, qui ouvre une page, en la mettant à côté de la page active. */
  function aCote(f){if(!wide.matches)return f();
    if(!on){on=true;vide('b');act='a';cote='b'}else cote=autre(act);
    try{f()}finally{cote=null;if(on&&!P.b.k){on=false;maj()}}}

  /* En-tête d'un volet : onglets de la rubrique, puis les outils (échanger, plein écran, fermer) */
  function entete(p){const V=P[p],k=V.k;if(!k)return;const G=navGrp(k),multi=G&&G.p.length>1;
    if(multi){S.pref.navp=S.pref.navp||{};S.pref.navp[G.g]=k}
    const h=multi?G.p.map(x=>{const b=navBtn(x),c=b.querySelector('.cnt');return `<button data-p="${x}" class="${b.classList.contains('pconly')?'pconly':''}"${x===k?' aria-current="page"':''}>${esc(navNom(x))}${c&&c.textContent?`<span class="cnt">${esc(c.textContent)}</span>`:''}</button>`}).join(''):`<span class="seul" data-p="${k}">${svgI(navIco(k))}${esc(navNom(k))}</span>`;
    if(V.h!==h){const f=V.tabs.contains(document.activeElement);V.h=h;V.tabs.innerHTML=h;const c=V.tabs.querySelector('[aria-current]');
      if(c&&V.tabs.scrollWidth>V.tabs.clientWidth)V.tabs.scrollLeft=c.offsetLeft-20;if(f&&c)c.focus({preventScroll:true})}
    const O=[];
    if(on&&!grand){if(p==='a')O.push(['swap','swap','Échanger les deux pages']);O.push(['grand','full','Cette page seule, en plein écran']);O.push(['x','x','Fermer cette page'])}
    if(plein_&&(!on||grand===p||(!grand&&p==='b')))O.push(['sortir','unfull','Quitter le plein écran (Échap)']);
    const oh=O.map(([o,i,t])=>`<button class="tb" data-o="${o}" title="${t}" aria-label="${t}"${o==='sortir'?' id="fullOut"':''}>${svgI(i)}</button>`).join('');
    if(V.oh!==oh){V.oh=oh;V.outils.innerHTML=oh;V.el.style.setProperty('--pt',O.length)}
    V.tete.hidden=!on&&!multi}
  function maj(){
    B.classList.toggle('duo',on);B.classList.toggle('seulA',grand==='a');B.classList.toggle('seulB',grand==='b');B.classList.toggle('full',plein_);
    P.b.el.hidden=!on;for(const p of ['a','b'])P[p].el.classList.toggle('act',act===p);
    B.dataset.sec=secOf(P[act].k||'home');B.dataset.pg=P[act].k||'';
    entete('a');if(on)entete('b');
    const d=$('#duoBtn'),t=on?'Revenir à une seule page':'Afficher deux pages côte à côte';d.setAttribute('aria-pressed',on);d.title=t;
    S.pref.duo={on,a:P.a.k,b:on?P.b.k:null,act,r}}

  /* Plein écran : le menu et l'en-tête disparaissent, pour une page ou pour les deux. */
  function plein(v,p){plein_=v;grand=v&&on&&p||null;if(grand)act=grand;const d=document,e=d.documentElement;
    try{if(v&&!d.fullscreenElement&&e.requestFullscreen&&wide.matches)e.requestFullscreen().then(()=>{natif=true},()=>{});
      else if(!v&&d.fullscreenElement&&d.exitFullscreen)d.exitFullscreen().catch(()=>{})}catch(x){}
    if(!v)natif=false;maj();navMark();
    $$('.labtools .lfull').forEach(b=>{b.setAttribute('aria-pressed',v);b.innerHTML=svgI(v?'unfull':'full')+(v?'Quitter':'Plein écran')});
    dispatchEvent(new Event('resize'))}
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&natif&&plein_)plein(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&plein_&&!e.defaultPrevented)plein(false)});

  /* Onglets et outils */
  panes.addEventListener('click',e=>{const V=e.target.closest('.pane');if(!V)return;const p=V.dataset.p,t=e.target.closest('.subtabs [data-p]'),o=e.target.closest('.ptools [data-o]');
    if(t&&t.tagName==='BUTTON'){active(p);cote=on?p:null;force=on;try{navBtn(t.dataset.p).click()}finally{cote=null;force=false}}
    else if(o)({swap:()=>{echange();navMark();save()},grand:()=>plein(true,p),x:()=>ferme(p),sortir:()=>plein(false)})[o.dataset.o]()});
  /* Le volet où l'on clique (ou dans lequel on entre au clavier) devient l'actif ; un lien de son contenu s'ouvre dans l'autre. */
  const vers=e=>{if(!on)return;const V=e.target.closest&&e.target.closest('.pane');if(V&&V.dataset.p!==act&&P[V.dataset.p].k){active(V.dataset.p);navMark()}};
  panes.addEventListener('pointerdown',vers,true);panes.addEventListener('focusin',vers);
  panes.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('.pbody');src=c?c.parentNode.dataset.p:null;setTimeout(()=>{src=null},0)},true);

  /* Séparation : à la souris, aux flèches, double-clic pour moitié-moitié */
  const borne=x=>{const w=panes.clientWidth||1400,m=Math.min(.45,Math.max(.22,400/w));return Math.min(1-m,Math.max(m,x))};
  function taille(x){r=borne(x);panes.style.setProperty('--wa',(r*100).toFixed(2)+'fr');panes.style.setProperty('--wb',((1-r)*100).toFixed(2)+'fr');sp.setAttribute('aria-valuenow',Math.round(r*100))}
  sp.onpointerdown=e=>{if(e.button)return;sp.setPointerCapture(e.pointerId);sp.classList.add('on');B.classList.add('resize');e.preventDefault();sp.focus()};
  sp.onpointermove=e=>{if(!sp.classList.contains('on'))return;const q=panes.getBoundingClientRect();taille((e.clientX-q.left)/q.width)};
  sp.onpointerup=sp.onpointercancel=()=>{if(!sp.classList.contains('on'))return;sp.classList.remove('on');B.classList.remove('resize');maj();save();dispatchEvent(new Event('resize'))};
  sp.ondblclick=()=>{taille(.5);maj();save()};
  sp.onkeydown=e=>{const d={ArrowLeft:-.03,ArrowRight:.03}[e.key];if(d){e.preventDefault();taille(r+d);maj();save()}};

  /* Glisser une page (menu, onglet, titre) et la déposer à gauche ou à droite */
  let g=null;const zones=$$('#dropz>div');
  const quoi=t=>{const x=t.closest('.subtabs [data-p]');if(x)return x.dataset.p;const b=t.closest('#sideNav .gb[data-grp]');if(!b||b.dataset.grp==='search')return null;const G=NAVG.find(y=>y.g===b.dataset.grp),l=(S.pref.navp||{})[G.g];return l&&G.p.includes(l)?l:G.p[0]};
  document.addEventListener('pointerdown',e=>{if(!wide.matches||e.button||e.pointerType==='touch'||!e.target.closest)return;const k=quoi(e.target);if(k)g={k,x:e.clientX,y:e.clientY,id:e.pointerId,t:e.target}});
  document.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;
    if(!g.f){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return;
      g.f=document.createElement('div');g.f.className='fantome';g.f.innerHTML=svgI(navIco(g.k))+esc(navNom(g.k));B.appendChild(g.f);B.classList.add('drag');try{getSelection().removeAllRanges();g.t.setPointerCapture(e.pointerId)}catch(x){}}
    g.f.style.transform=`translate(${Math.min(e.clientX+14,innerWidth-g.f.offsetWidth-6)}px,${e.clientY+12}px)`;
    const q=panes.getBoundingClientRect(),dans=e.clientX>=q.left&&e.clientX<=q.right&&e.clientY>=q.top&&e.clientY<=q.bottom;g.c=dans?(e.clientX<q.left+q.width/2?'a':'b'):null;zones.forEach(z=>z.classList.toggle('on',z.dataset.c===g.c))});
  function fin(depose){if(!g)return;const h=g;g=null;if(!h.f)return;h.f.remove();B.classList.remove('drag');zones.forEach(z=>z.classList.remove('on'));
    const stop=e=>{e.stopPropagation();e.preventDefault()};addEventListener('click',stop,true);setTimeout(()=>removeEventListener('click',stop,true),0);
    if(depose&&h.c)setTimeout(()=>ouvre(h.k,h.c),1)}
  document.addEventListener('pointerup',()=>fin(true));document.addEventListener('pointercancel',()=>fin(false));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&g&&g.f){fin(false);e.preventDefault();e.stopPropagation()}},true);

  wide.addEventListener&&wide.addEventListener('change',()=>{if(!wide.matches&&on)ferme(autre(act))});
  addEventListener('resize',()=>{if(on)taille(r)});
  return{montre,active:p=>{active(p);navMark()},echange,ferme,ouvre,aCote,plein,maj,
    /* Au démarrage, on retrouve ses deux pages si on avait laissé l'appli ainsi. */
    reprise(){const d=d0;if(!d||!d.on||!d.a||!d.b||!wide.matches||SEC(d.a)===SEC(d.b)||!navBtn(d.a)||!navBtn(d.b))return false;taille(d.r||.5);navBtn(d.a).click();ouvre(d.b,'b');if(d.act==='a')this.active('a');return true},
    vu:k=>P.a.k===k||(on&&P.b.k===k),ou:G=>on&&G.p.includes(P[autre(act)].k)?autre(act):G.p.includes(P[act].k)?act:null,
    corps:()=>P[act].corps,cle:p=>P[p].k,get on(){return on},get act(){return act},get full(){return plein_},hist}})();
/* Défilement du volet actif (de la fenêtre, sur téléphone) */
const vY=()=>wide.matches?Volet.corps().scrollTop:scrollY;
const vHaut=y=>{(wide.matches?Volet.corps():window).scrollTo({top:y||0})};
const vPar=d=>{(wide.matches?Volet.corps():window).scrollBy({top:d})};

$$('#sideNav .gb').forEach(b=>b.onclick=()=>{if(b.dataset.grp==='search'){if(!wide.matches)sideSet(false);Pal.ouvre();return}
  const G=NAVG.find(x=>x.g===b.dataset.grp),l=(S.pref.navp||{})[G.g],k=l&&G.p.includes(l)?l:G.p[0],p=Volet.ou(G);
  if(p&&p!==Volet.act){Volet.active(p);return}
  navBtn(p?navKey():k).click()});
function navTabs(){Volet.maj()}
function navMark(){const k=navKey(),G=navGrp(k),o=Volet.on&&navGrp(Volet.cle(Volet.act==='a'?'b':'a'));
  $$('#sideNav .gb').forEach(b=>{G&&b.dataset.grp===G.g?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');b.classList.toggle('aussi',!!o&&o!==G&&b.dataset.grp===o.g)});
  const gb=G&&$(`#sideNav .gb[data-grp="${G.g}"] .lb`);$('#curTitle').textContent=gb?gb.textContent:'';Volet.maj();parcBack()}
function tab(t){const k=t==='quiz'?'quiz:'+qMode:t,s=SEC(k);Volet.montre(k);
  const pk=$(`#${s} .labpick`);if(pk){pk.hidden=false;$(`#${s} .labview`).hidden=true;pk.dispatchEvent(new Event('labs'))}
  if(t!=='home')S.pref.lastTab=t;else homeRender();
  if(t==='titre')tiRender();if(t==='plan')planRender();if(t==='carnet')errRender();if(t==='dec')decRender();if(t==='cisco'||t==='linux')setTimeout(planCheck,0);if(t==='dp')dpRender();if(t==='vm')vmRender();if(t==='soirs')soRender();if(t==='cas')casRender();if(t==='parc')parcRender();
  if(t==='quiz'&&(qMode==='bilan'||(qMode==='exam'&&S.exam&&!S.exam.done)))qRefresh();if(t==='atelier'&&window.ECF_RENDER)ECF_RENDER();if(t==='glo')gloRender();if(t==='verif')vfRender();if(t==='reseau')RZ.show();if(t==='dep'&&!dep)depList();if(t==='quiz'&&qMode==='oral'&&OR&&OR.phase==='q')orTick();
  if(t==='search'){const i=$('#seIn');setTimeout(()=>i.focus(),50)}save();navMark();
  const f=$(`#${s} input[type=text]:not([readonly])`);if(f&&f.offsetParent&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true});
  else if(wide.matches){const a=document.activeElement;if(!a||a===document.body||a.closest('.side,.top,.phead'))Volet.corps().focus({preventScroll:true})}}
$$('#navPages button').forEach(b=>b.onclick=()=>{if(b.dataset.qm)setQMode(b.dataset.qm);tab(b.dataset.tab);if(!wide.matches)sideSet(false);vHaut()});
$('#duoBtn').onclick=()=>{if(Volet.on)Volet.ferme(Volet.act==='a'?'b':'a');else Pal.ouvre(true)};
$('#fullBtn').onclick=()=>Volet.plein(true);
