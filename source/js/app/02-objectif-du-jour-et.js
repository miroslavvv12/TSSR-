/* ---------- Objectif du jour et jours d'affilée ----------
   S.day = {d: jour, n: réponses du jour} ; S.goal = objectif (20 par défaut) ; S.dstreak = {last: dernier jour où l'objectif a été atteint, n: jours d'affilée}. */
const today=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/864e5)};
function dayN(){return S.day&&S.day.d===today()?S.day.n:0}
const goal=()=>S.goal||20;
function dstreak(){const z=S.dstreak;return z&&z.last>=today()-1?z.n:0}
function dayCount(){const t=today(),A=S.act=S.act||{};if(!S.day||S.day.d!==t){if(S.day&&S.day.n)A[S.day.d]=Math.max(A[S.day.d]||0,S.day.n);S.day={d:t,n:0};const K=Object.keys(A);if(K.length>420)K.sort((a,b)=>a-b).slice(0,K.length-400).forEach(k=>delete A[k])}S.day.n++;A[t]=S.day.n;
  if(S.day.n===goal()){const z=S.dstreak||{last:-9,n:0};if(z.last!==t){z.n=z.last===t-1?z.n+1:1;z.last=t;S.dstreak=z}
    toast(`Objectif du jour atteint${S.dstreak.n>1?`, ${S.dstreak.n} jours d'affilée`:''}. Bravo !`)}}
function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.className='toast';e.setAttribute('role','status');document.body.appendChild(e)}
  e.textContent=t;e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,3500)}
['quiz','ouv','sr','cmd','ports','ordre','dep','reseau'].forEach(renderScore);
$('#reset').onclick=()=>{$('#resetConfirm').hidden=false};
$('#resetAll').onclick=()=>{const b=$('#resetAllBox');b.hidden=!b.hidden;if(!b.hidden)b.scrollIntoView({block:'nearest'})};
$('#resetAllNo').onclick=()=>{$('#resetAllBox').hidden=true;const g=$('#resetAllGo');g.textContent='Tout effacer';delete g.dataset.arm};
$('#resetAllGo').onclick=async()=>{const g=$('#resetAllGo');if(!g.dataset.arm){g.dataset.arm=1;g.textContent='Confirmer : tout effacer maintenant';return}
  const wipe=$('#resetAllBk').checked;
  if(!wipe){try{const c=await syncExport();let L=[];try{L=JSON.parse(localStorage.getItem('tssr-sauvegardes')||'[]')||[]}catch(e){}L.unshift({d:today(),date:new Date().toISOString().slice(0,10),c,note:'avant remise à zéro'});
    for(let n=Math.min(L.length,8);n>0;n--){try{localStorage.setItem('tssr-sauvegardes',JSON.stringify(L.slice(0,n)));break}catch(e){}}}catch(e){}}
  for(const k of [...SYNC_KEYS,'tssr-lab-vue','tssr-winsrv-run',...(wipe?['tssr-sauvegardes']:[])]){try{localStorage.removeItem(k)}catch(e){}}
  Porte.recharge()};
$('#resetYes').onclick=()=>{S.score={};S.miss={};S.chrono={};S.qlast={};S.qdue={};S.qn=0;S.srs={};save();['quiz','ouv','sr','cmd','ports','ordre','dep','reseau'].forEach(renderScore);$('#resetConfirm').hidden=true;if(srMode==='chrono')crReset();S.depBest={};S.osiBest={};save();depList();osiNew();if(typeof revCount==='function')revCount()};

/* Transfert de la progression entre appareils, sans réseau : un code texte (compressé si possible) */
const SYNC_KEYS=['tssr-entrainement','tssr-cisco','tssr-netlab','tssr-linux','tssr-winsrv','tssr-ciscolib-fav','tssr-ciscolib-cartes','tssr-ciscolib-quiz','tssr-ciscolib-erreurs','tssr-ecf','tssr-ecf-drill'];
const b64e=u8=>{let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s)};
const b64d=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function zip(u8,dir){const cs=dir?new CompressionStream('gzip'):new DecompressionStream('gzip');return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer())}
async function syncExport(){
  save();const d={v:1,date:new Date().toISOString().slice(0,10)};
  for(const k of SYNC_KEYS){try{d[k]=localStorage.getItem(k)}catch(e){}}
  const raw=new TextEncoder().encode(JSON.stringify(d));
  if(typeof CompressionStream!=='undefined'){try{return 'TSSRz1:'+b64e(await zip(raw,true))}catch(e){}}
  return 'TSSR1:'+b64e(raw);
}
async function syncDecode(t){
  t=String(t).replace(/\s+/g,'');const m=/^TSSR(z?)1:(.+)$/.exec(t);if(!m)throw new Error('format');
  let u8=b64d(m[2]);if(m[1])u8=await zip(u8,false);
  const d=JSON.parse(new TextDecoder().decode(u8));if(!d||d.v!==1)throw new Error('version');return d;
}
$('#syncOpen').onclick=()=>{const b=$('#syncBox');b.hidden=!b.hidden;bkRender();if(!b.hidden)b.scrollIntoView({block:'nearest'})};
$('#syncCopy').onclick=async()=>{const c=await syncExport();let ok=false;try{await navigator.clipboard.writeText(c);ok=true}catch(e){}
  if(!ok){$('#syncIn').value=c;$('#syncIn').select()}
  $('#syncMsg').textContent=ok?`Code copié (${Math.round(c.length/1024)} Ko). Colle-le sur l'autre appareil, par exemple dans un message à toi-même ou une note.`:'Copie automatique impossible : le code est affiché ci-dessous, sélectionne-le et copie-le.'};
$('#syncFile').onclick=async()=>{const c=await syncExport();const st=await tssrDownload('progression-tssr-'+new Date().toISOString().slice(0,10)+'.txt',c);
  $('#syncMsg').textContent=tssrDlMsg(st,'Fichier enregistré. Envoie-le sur l\'autre appareil, puis utilise « Choisir un fichier ».')};
$('#syncPickBtn').onclick=()=>$('#syncPick').click();
$('#syncPick').onchange=async e=>{const f=e.target.files[0];if(f)$('#syncIn').value=await f.text()};

