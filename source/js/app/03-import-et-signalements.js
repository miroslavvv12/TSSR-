/* ---------- Import d'une sauvegarde (code collé ou fichier choisi) ---------- */
let syncArm='';
$('#syncImp').onclick=async()=>{const M=$('#syncMsg'),t=$('#syncIn').value,b=$('#syncImp');let d;
  try{d=await PROG.decode(t)}catch(e){M.textContent=e.message;return}
  if(syncArm!==t){syncArm=t;b.textContent='Confirmer : remplacer ma progression';M.textContent=`Sauvegarde du ${new Date(d.date).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}. Clique encore pour remplacer ta progression. Une copie de l'actuelle est faite avant.`;return}
  try{save();await PROG.remplace(d,'avant un import')}catch(e){M.textContent=e.message}};

/* Signaler une erreur : enregistré sur l'appareil (S.reports), à copier pour Claude */
S.reports=S.reports||[];
const repBtn=x=>{const k=x.t+'|'+x.q,done=S.reports.some(r=>r.k===k);return `<div class="repzone" data-k="${esc(k)}"><button class="link repbtn">${done?'✓ Erreur signalée (modifier)':'Signaler une erreur dans cette question'}</button></div>`};
document.addEventListener('click',e=>{
  const b=e.target.closest('.repbtn');if(b){const z=b.closest('.repzone'),k=z.dataset.k,old=S.reports.find(r=>r.k===k);
    z.innerHTML=`<div class="repform"><label for="repTxt">Qu'est-ce qui ne va pas ? (réponse fausse, explication confuse, différent de ton cours…)</label><textarea class="oqin" id="repTxt">${esc(old?old.note:'')}</textarea><div class="actions"><button class="btn primary repsave">Enregistrer le signalement</button><button class="btn repcancel">Annuler</button></div></div>`;
    z.querySelector('textarea').focus();return}
  const sv=e.target.closest('.repsave,.repcancel');if(sv){const z=sv.closest('.repzone'),k=z.dataset.k;
    if(sv.classList.contains('repsave')){const note=z.querySelector('textarea').value.trim();S.reports=S.reports.filter(r=>r.k!==k);const [t,...q]=k.split('|');S.reports.push({k,t,q:q.join('|'),note,d:new Date().toISOString().slice(0,10)});save();repRender()}
    const done=S.reports.some(r=>r.k===k);z.innerHTML=`<button class="link repbtn">${done?'✓ Erreur signalée (modifier)':'Signaler une erreur dans cette question'}</button>`}});
function repRender(){$('#repOpen').textContent=`Mes signalements${S.reports.length?' ('+S.reports.length+')':''}`;
  $('#repList').innerHTML=S.reports.length?`<ol>${S.reports.map((r,i)=>`<li><strong>${typo(esc(r.t))}</strong> — ${esc(r.q)}<br><span class="empty">${esc(r.note||'(sans commentaire)')} · ${esc(r.d)}</span> <button class="link" data-del="${i}">Retirer</button></li>`).join('')}</ol>`:'<p class="empty">Aucun signalement pour l\'instant. Sous chaque correction, un lien « Signaler une erreur » permet d\'en ajouter.</p>';
  $$('#repList [data-del]').forEach(b=>b.onclick=()=>{S.reports.splice(+b.dataset.del,1);save();repRender()})}
const repText=()=>'Erreurs signalées dans mon outil de révision TSSR :\n\n'+S.reports.map((r,i)=>`${i+1}. [${r.t}] ${r.q}\n   Problème : ${r.note||'(non précisé)'}`).join('\n\n');
$('#repOpen').onclick=()=>{const b=$('#repBox');b.hidden=!b.hidden;repRender();if(!b.hidden)b.scrollIntoView({block:'nearest'})};
$('#repCopy').onclick=async()=>{if(!S.reports.length)return;let ok=false;try{await navigator.clipboard.writeText(repText());ok=true}catch(e){}
  $('#repMsg').textContent=ok?'Liste copiée : colle-la dans ta conversation avec Claude.':'Copie impossible ici : sélectionne le texte ci-dessous.';if(!ok){$('#repList').insertAdjacentHTML('beforeend',`<textarea class="oqin" readonly>${esc(repText())}</textarea>`)}};
let repArm=false;$('#repClear').onclick=()=>{if(!repArm){repArm=true;$('#repClear').textContent='Confirmer : tout effacer';return}repArm=false;$('#repClear').textContent='Tout effacer';S.reports=[];save();repRender()};
setTimeout(repRender,0);

function chips(box,val,on){const B=$$(`#${box} [data-v]`);B.forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===String(val));b.onclick=()=>{B.forEach(x=>x.setAttribute('aria-pressed',x===b));on(b.dataset.v)}})}

