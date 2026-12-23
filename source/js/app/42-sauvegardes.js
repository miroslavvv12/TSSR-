/* ---------- Sauvegardes ----------
   1) une copie par jour dans l'appli (PROG.copie), et une avant chaque remplacement ou mise à jour ;
   2) rappel hebdomadaire sur l'accueil pour enregistrer un fichier (S.bkFile = jour du dernier fichier) ;
   3) demande au navigateur de ne pas effacer les données (navigator.storage.persist). */
async function bkAuto(){if(!Object.keys(PROG.photo()).length||PROG.copies().some(x=>!x.note&&x.d===today()))return;await PROG.copie()}
async function bkFile(){const c=await syncExport();const st=await tssrDownload('sauvegarde-tssr-'+new Date().toISOString().slice(0,10)+'.txt',c);
  if(st==='saved'){S.bkFile=today();save()}return st}
function bkRender(){const L=PROG.copies(),E=$('#bkList'),V=PROG.avantMaj();if(!E)return;const jr=d=>new Date(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  const l=(d,n,i)=>`<li><strong>${jr(d)}</strong>${n?` <span class="empty">(${esc(n)})</span>`:''} <button class="link" data-bk="${i}">Restaurer</button></li>`;
  E.innerHTML=L.length||V?`<ul class="hist">${V?l(V.date,'avant la mise à jour vers la version '+String(V.vers).split(' ')[0],'maj'):''}${L.map((b,i)=>l(b.date,b.note,i)).join('')}</ul>`:'<p class="empty">La première copie se fera toute seule dès que tu auras commencé.</p>';
  $$('#bkList [data-bk]').forEach(b=>b.onclick=async()=>{if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirmer : remplacer ma progression actuelle';return}
    try{const d=b.dataset.bk==='maj'?V:await PROG.decode(L[+b.dataset.bk].c);save();await PROG.remplace(d,'avant une restauration')}catch(e){$('#bkMsg').textContent=e.message||'Cette sauvegarde est illisible.'}})}
$('#bkDl').onclick=async()=>{const st=await bkFile();$('#bkMsg').textContent=tssrDlMsg(st,'Fichier enregistré. Range-le en lieu sûr, par exemple dans Documents ou sur une clé USB. Pour le remettre : « Choisir un fichier » puis « Importer ».')};
document.addEventListener('DOMContentLoaded',()=>{setTimeout(()=>{bkAuto().then(bkRender).catch(()=>{})},1500);
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persisted().then(p=>p||navigator.storage.persist()).catch(()=>{})}catch(e){}});

