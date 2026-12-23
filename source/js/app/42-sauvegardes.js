/* ---------- Sauvegardes ----------
   1) copie automatique quotidienne dans l'appli (clé tssr-sauvegardes, 7 derniers jours, hors transfert) ;
   2) rappel hebdomadaire sur l'accueil pour télécharger un fichier (S.bkFile = jour du dernier fichier) ;
   3) demande au navigateur de ne pas effacer les données (navigator.storage.persist). */
const BK_KEY='tssr-sauvegardes';
const bkGet=()=>{try{return JSON.parse(localStorage.getItem(BK_KEY)||'[]')||[]}catch(e){return[]}};
async function bkAuto(){const t=today();let L=bkGet();if(L[0]&&L[0].d===t)return;const c=await syncExport();
  L.unshift({d:t,date:new Date().toISOString().slice(0,10),c});L=L.slice(0,7);
  for(let n=L.length;n>0;n--){try{localStorage.setItem(BK_KEY,JSON.stringify(L.slice(0,n)));break}catch(e){}}}
async function bkFile(){const c=await syncExport();const st=await tssrDownload('sauvegarde-tssr-'+new Date().toISOString().slice(0,10)+'.txt',c);
  if(st==='saved'){S.bkFile=today();save()}return st}
function bkRender(){const L=bkGet(),E=$('#bkList');if(!E)return;
  E.innerHTML=L.length?`<ul class="hist">${L.map((b,i)=>`<li><strong>${new Date(b.d*864e5).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</strong>${b.note?` <span class="empty">(${esc(b.note)})</span>`:''} <button class="link" data-bk="${i}">Restaurer</button></li>`).join('')}</ul>`:'<p class="empty">Première copie automatique : dans quelques secondes.</p>';
  $$('#bkList [data-bk]').forEach(b=>b.onclick=async()=>{if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirmer : remplacer ma progression actuelle';return}
    let d;try{d=await syncDecode(L[+b.dataset.bk].c)}catch(e){$('#bkMsg').textContent='Cette sauvegarde est illisible.';return}
    for(const k of SYNC_KEYS){try{if(d[k]!=null)localStorage.setItem(k,d[k]);else if(k in d)localStorage.removeItem(k)}catch(e){}}Porte.recharge()})}
$('#bkDl').onclick=async()=>{const st=await bkFile();$('#bkMsg').textContent=tssrDlMsg(st,'Fichier enregistré. Range-le en lieu sûr (Fichiers sur iPhone, Documents sur PC). Pour le remettre : « Choisir un fichier » puis « Importer ».')};
document.addEventListener('DOMContentLoaded',()=>{setTimeout(()=>{bkAuto().then(bkRender).catch(()=>{})},1500);
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persisted().then(p=>p||navigator.storage.persist()).catch(()=>{})}catch(e){}});

