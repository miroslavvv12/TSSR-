/* ---------- Objectif du jour ----------
   S.day = {d: jour, n: réponses du jour} ; S.goal = objectif (20 par défaut). */
const today=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5)};
function dayN(){return S.day&&S.day.d===today()?S.day.n:0}
const goal=()=>S.goal||20;
function dayCount(){const t=today(),A=S.act=S.act||{};if(!S.day||S.day.d!==t){if(S.day&&S.day.n)A[S.day.d]=Math.max(A[S.day.d]||0,S.day.n);S.day={d:t,n:0};const K=Object.keys(A);if(K.length>420)K.sort((a,b)=>a-b).slice(0,K.length-400).forEach(k=>delete A[k])}S.day.n++;A[t]=S.day.n;
  if(S.day.n===goal())toast(`Objectif du jour atteint : ${goal()} réponses.`)}
function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.className='toast';e.setAttribute('role','status');document.body.appendChild(e)}
  e.textContent=t;e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,3500)}
['quiz','ouv','sr','cmd','ports','ordre','dep','reseau'].forEach(renderScore);
$('#reset').onclick=()=>{$('#resetConfirm').hidden=false};
$('#resetAll').onclick=()=>{const b=$('#resetAllBox');b.hidden=!b.hidden;if(!b.hidden)b.scrollIntoView({block:'nearest'})};
$('#resetAllNo').onclick=()=>{$('#resetAllBox').hidden=true;const g=$('#resetAllGo');g.textContent='Tout effacer';delete g.dataset.arm};
$('#resetAllGo').onclick=async()=>{const g=$('#resetAllGo');if(!g.dataset.arm){g.dataset.arm=1;g.textContent='Confirmer : tout effacer maintenant';return}
  try{save();await PROG.efface($('#resetAllBk').checked)}catch(e){toast(e.message)}};
$('#resetYes').onclick=()=>{S.score={};S.miss={};S.chrono={};S.qlast={};S.qdue={};S.qn=0;S.srs={};save();['quiz','ouv','sr','cmd','ports','ordre','dep','reseau'].forEach(renderScore);$('#resetConfirm').hidden=true;if(srMode==='chrono')crReset();S.depBest={};S.osiBest={};S.su={};for(const k in S.pr)if(/^(dep|jeux|cmd):/.test(k))delete S.pr[k];S.cnBest={};save();depList();osiNew();if(typeof revCount==='function')revCount()};

/* Sauvegarde dans un code ou un fichier (format : progression.js) */
const syncExport=()=>{save();return PROG.code()};
$('#syncOpen').onclick=()=>{const b=$('#syncBox');b.hidden=!b.hidden;bkRender();if(!b.hidden)b.scrollIntoView({block:'nearest'})};
$('#syncCopy').onclick=async()=>{const c=await syncExport();let ok=false;try{await navigator.clipboard.writeText(c);ok=true}catch(e){}
  if(!ok){$('#syncIn').value=c;$('#syncIn').select()}
  $('#syncMsg').textContent=ok?`Code copié (${Math.round(c.length/1024)} Ko). Colle-le dans une note ou un document pour le garder.`:'Copie automatique impossible : le code est affiché ci-dessous, sélectionne-le et copie-le.'};
$('#syncPickBtn').onclick=()=>$('#syncPick').click();
$('#syncPick').onchange=async e=>{const f=e.target.files[0];if(f)$('#syncIn').value=await f.text()};

