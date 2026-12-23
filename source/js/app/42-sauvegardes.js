/* ---------- Sauvegardes ----------
   1) une copie par jour dans l'appli (PROG.copie), et une avant chaque remplacement ou mise à jour ;
   2) copie automatique dans un dossier choisi du PC (Dossier, plus bas), et rappel hebdomadaire tant qu'il n'y en a pas (S.bkFile = jour du dernier fichier) ;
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

/* ---------- Copie automatique dans un dossier du PC ----------
   Le navigateur garde le dossier choisi (base « tssr2-dossier »). On y écrit deux fichiers : la dernière copie, et celle du jour de la semaine :
   8 fichiers au plus, rien n'est jamais effacé. Une progression vide n'est jamais écrite par-dessus une copie.
   Si le dossier choisi contient déjà une copie, on demande quoi faire avant d'écrire. */
const Dossier=(()=>{
  const DER='progression-tssr-derniere.txt',possible=typeof showDirectoryPicker==='function'&&window.isSecureContext&&!window.claude&&!!window.indexedDB;
  let h=null,etat='',vu='',quand='',trouve=null,enCours=null;
  const base=(mode,f)=>new Promise((oui,non)=>{const o=indexedDB.open('tssr2-dossier',1);o.onupgradeneeded=()=>o.result.createObjectStore('h');o.onerror=()=>non(o.error);
    o.onsuccess=()=>{const b=o.result,t=b.transaction('h',mode),r=f(t.objectStore('h'));t.oncomplete=()=>{b.close();oui(r&&r.result)};t.onerror=t.onabort=()=>{b.close();non(t.error)}}});
  const permis=async()=>h.queryPermission?h.queryPermission({mode:'readwrite'}):'granted';
  const lit=async n=>{try{return await (await (await h.getFileHandle(n)).getFile()).text()}catch(e){if(e.name==='NotFoundError')return null;throw e}};
  /* createWritable écrit à part puis remplace d'un coup : une coupure laisse l'ancien fichier. On relit pour être sûr. */
  async function pose(n,t){const w=await (await h.getFileHandle(n,{create:true})).createWritable();await w.write(t);await w.close();if(await lit(n)!==t)throw new Error('relecture')}
  async function copie(force){
    if(!h||trouve||enCours)return enCours;
    return enCours=(async()=>{try{
      if(await permis()!=='granted'){etat='accord';return}
      const d=PROG.photo(),k=JSON.stringify(d);if(!Object.keys(d).length||k===vu&&!force)return;
      const c=await PROG.code();await pose(DER,c);await pose('progression-tssr-'+new Date().toLocaleDateString('fr-FR',{weekday:'long'})+'.txt',c);
      vu=k;etat='ok';quand=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}
      catch(e){etat=e.name==='NotFoundError'?'perdu':'rate'}
      finally{enCours=null;rend();barre()}})()}
  async function choisit(){let n;try{n=await showDirectoryPicker({id:'tssr',mode:'readwrite',startIn:'documents'})}catch(e){if(e.name!=='AbortError'){etat='rate';rend()}return}
    h=n;vu='';etat='';trouve=null;
    try{const t=await lit(DER);if(t){try{trouve=await PROG.decode(t)}catch(e){trouve={illisible:true}}}
      await base('readwrite',s=>s.put(h,'dossier'))}catch(e){etat='rate'}
    if(trouve&&!trouve.illisible&&JSON.stringify(trouve.cles)===JSON.stringify(PROG.photo()))trouve=null;
    rend();barre();await copie(true)}
  const FAIT={choisir:choisit,
    async accord(){try{if(await h.requestPermission({mode:'readwrite'})==='granted'){etat='';await copie(true)}}catch(e){etat='rate'}rend();barre()},
    async oter(){await base('readwrite',s=>s.delete('dossier')).catch(()=>{});h=null;etat='';trouve=null;rend();barre()},
    async garder(){try{const t=await lit(DER);if(t)await pose('progression-tssr-avant-remplacement.txt',t)}catch(e){etat='rate';return rend()}trouve=null;await copie(true)},
    async reprendre(){try{save();await PROG.remplace(trouve,'avant la reprise du dossier')}catch(e){toast(e.message)}},
    plus(){S.bkRap=today();save();barre()}};
  const bouton=(a,t,p)=>`<button class="btn mini${p?' primary':''}" data-do="${a}">${t}</button>`;
  const fr=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
  const lie=E=>E.querySelectorAll('[data-do]').forEach(b=>b.onclick=()=>FAIT[b.dataset.do]());
  function rend(){const E=$('#bkDos');if(!E)return;
    if(!possible){E.innerHTML='';return}
    const nom=h?`« ${esc(h.name)} »`:'';let t,b;
    if(!h){t='Choisis un dossier de ton PC, par exemple dans Documents : l\'appli y copie ta progression toute seule. Elle sera protégée même si le navigateur est nettoyé.';b=bouton('choisir','Choisir un dossier',1)}
    else if(trouve&&trouve.illisible){t=`Le dossier ${nom} contient une copie illisible. Je n'ai rien écrit.`;b=bouton('garder','La mettre de côté et continuer',1)+bouton('choisir','Choisir un autre dossier')}
    else if(trouve){t=`Le dossier ${nom} contient déjà une copie du ${fr(trouve.date)}. Laquelle garder ?`;b=bouton('reprendre','Reprendre cette copie',1)+bouton('garder','Garder ma progression actuelle')}
    else if(etat==='accord'){t=`Le navigateur redemande ton accord pour écrire dans ${nom}. Choisis « Autoriser à chaque visite » pour ne plus avoir la question.`;b=bouton('accord','Autoriser',1)+bouton('oter','Arrêter')}
    else if(etat==='perdu'){t=`Le dossier ${nom} est introuvable : déplacé, renommé, ou clé USB débranchée.`;b=bouton('choisir','Choisir un dossier',1)+bouton('oter','Arrêter')}
    else if(etat==='rate'){t=`La copie dans ${nom} n'a pas marché. Ta progression reste enregistrée dans l'appli.`;b=bouton('choisir','Choisir un dossier',1)+bouton('oter','Arrêter')}
    else{t=`Copie automatique dans ${nom}${quand?`, dernière à ${quand}`:''}.`;b=bouton('choisir','Changer de dossier')+bouton('oter','Arrêter')}
    E.innerHTML=`<p>${t}</p><div class="actions">${b}</div>`;lie(E)}
  /* Une seule petite barre, jamais pendant un lab ou un examen : accord à redonner, ou rappel de la semaine */
  function barre(){let e=$('#dosE');const calme=!HL.occupe()&&!$('#majE'),n=Object.keys(S.srs||{}).length;
    const m=!possible||!calme?'':h&&etat==='accord'&&S.bkRap!==today()?'accord':!h&&n>=20&&today()-Math.max(S.bkFile||0,S.bkRap||0)>=7?'choisir':'';
    if(!m||e&&e.dataset.m!==m){if(e)e.remove();e=null}if(!m||e)return;
    e=document.createElement('div');e.id='dosE';e.className='bas';e.dataset.m=m;e.setAttribute('role','status');
    e.innerHTML=`<p>${m==='accord'?'La copie de ta progression dans ton dossier attend ton accord.':'Ta progression n\'est que dans ce navigateur. Garde-la aussi dans un dossier de ton PC.'}</p><div class="actions">${bouton(m,m==='accord'?'Autoriser':'Choisir un dossier',1)}${bouton('plus','Plus tard')}</div>`;
    lie(e);document.body.appendChild(e)}
  async function debut(){if(!possible){rend();return}try{h=await base('readonly',s=>s.get('dossier'))||null}catch(e){}
    if(h){if(await permis().catch(()=>'')!=='granted')etat='accord';else await copie()}
    rend();barre();setInterval(()=>{copie();barre()},60000);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)copie()})}
  return{debut,rend,copie}})();
document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>Dossier.debut(),2500));
