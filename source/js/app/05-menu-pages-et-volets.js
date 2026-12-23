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
 {g:'res',s:'prat',p:['netlab','reseau','cisco','natg','dep','sr','ports','ordre']},
 {g:'sys',s:'prat',p:['winsrv','drt','linux','vm','cmd']},
 {g:'memo',s:'memo',p:['quiz:fiche','verif','glo','clib','dec']},
 {g:'exam',s:'cours',p:['quiz:exam','exb','quiz:oral','titre','dp']},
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

