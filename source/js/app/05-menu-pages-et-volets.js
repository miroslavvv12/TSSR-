/* ---------- Menu, pages et volets ---------- */
/* Le menu reste à gauche ; on peut le réduire aux icônes. Dans une fenêtre étroite ou très zoomée, il se réduit tout seul
   et il n'y a qu'une page à la fois : ce choix automatique ne change pas la préférence enregistrée. */
const wide=matchMedia('(min-width:1000px)');
const sideOpen=()=>!document.body.classList.contains('rail');
function sideSet(open){document.body.classList.toggle('rail',!open);if(wide.matches){S.pref.sideOff=!open;save()}sideEtat()}
function sideEtat(){const o=sideOpen(),b=$('#railBtn');b.title=o?'':'Agrandir le menu';b.setAttribute('aria-label',o?'Réduire le menu':'Agrandir le menu');
  $$('#side .gb').forEach(g=>{if(g!==b)g.title=o?'':g.querySelector('.lb').textContent})}
$('#railBtn').onclick=()=>sideSet(!sideOpen());
const sideInit=()=>{document.body.classList.toggle('rail',!wide.matches||!!S.pref.sideOff||document.body.classList.contains('second'));sideEtat()};
wide.addEventListener('change',sideInit);sideInit();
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
 {g:'exo',s:'prat',p:['pme','cas','soirs','atelier']},
 {g:'quest',s:'cours',p:['quiz:qcm','quiz:cartes','quiz:ouv','quiz:rev','carnet']},
 {g:'res',s:'prat',p:['netlab','reseau','cisco','natg','dep','sr','ports','ordre']},
 {g:'sys',s:'prat',p:['winsrv','drt','linux','vm','cmd']},
 {g:'memo',s:'memo',p:['quiz:fiche','notes','verif','glo','clib','dec','simule']},
 {g:'exam',s:'cours',p:['sujets','quiz:exam','exb','quiz:oral','titre','dp']},
 {g:'bilan',s:'titre',p:['quiz:bilan','reel','comp','hors']},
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

