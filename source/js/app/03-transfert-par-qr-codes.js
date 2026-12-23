/* ---------- Transfert par QR codes animés (sans réseau) ----------
   Le contenu est le même que le code TSSR (clés localStorage de SYNC_KEYS). Pour réduire la taille, chaque clé de question (« thème|question »)
   est remplacée par « §hash » (FNV-1a, 7 caractères) et retrouvée à l'arrivée ; puis gzip ; puis découpage en images de 800 octets.
   En-tête de chaque image : 'T','Q', version, gzip?, session (2 octets), n° (2), total (2). */
const fnv=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36).padStart(7,'0').slice(-7)};
function keyMaps(){const k2h={},h2k={},bad=new Set();for(const k of [...QUIZ,...OUV].map(qKey)){const h=fnv(k);if(h2k[h]&&h2k[h]!==k)bad.add(h);h2k[h]=k;k2h[k]=h}
  bad.forEach(h=>{delete k2h[h2k[h]];delete h2k[h]});for(const k in k2h)if(bad.has(k2h[k]))delete k2h[k];return{k2h,h2k}}
const shrink=t=>{const {k2h}=keyMaps();return t.replace(/"(?:[^"\\]|\\.)*"/g,m=>{let k;try{k=JSON.parse(m)}catch(e){return m}return k2h[k]?'"§'+k2h[k]+'"':m})};
const grow=t=>{const {h2k}=keyMaps();return t.replace(/"§([0-9a-z]{7})"/g,(m,h)=>h2k[h]?JSON.stringify(h2k[h]):m)};
let qrT=null,qrRun=false,qrStream=null,qrGot=null;
function qrStop(){clearInterval(qrT);qrRun=false;if(qrStream){qrStream.getTracks().forEach(t=>t.stop());qrStream=null}}
async function qrPayload(){save();const d={v:1,date:new Date().toISOString().slice(0,10),qr:1};
  for(const k of SYNC_KEYS){try{d[k]=localStorage.getItem(k)}catch(e){}}
  if(d['tssr-entrainement'])d['tssr-entrainement']=shrink(d['tssr-entrainement']);
  const raw=new TextEncoder().encode(JSON.stringify(d));
  if(typeof CompressionStream!=='undefined'){try{return{gz:1,bytes:await zip(raw,true)}}catch(e){}}return{gz:0,bytes:raw}}
async function qrShowFn(){qrStop();const z=$('#qrZone');z.hidden=false;z.innerHTML='<p class="empty">Préparation…</p>';
  try{await Mod.charge('qr')}catch(e){z.innerHTML='<p>Les QR codes n\'ont pas pu se charger. Vérifie ta connexion, ou utilise le code ou le fichier.</p>';return}
  const pl=await qrPayload(),CH=800,n=Math.ceil(pl.bytes.length/CH)||1,sid=1+Math.floor(Math.random()*65000),F=[];
  for(let i=0;i<n;i++){const h=[84,81,1,pl.gz,sid>>8,sid&255,i>>8,i&255,n>>8,n&255],part=pl.bytes.subarray(i*CH,(i+1)*CH);let t='';
    for(const b of h)t+=String.fromCharCode(b);for(let j=0;j<part.length;j++)t+=String.fromCharCode(part[j]);
    const q=qrcode(0,'L');q.addData(t,'Byte');q.make();F.push(q.createDataURL(4,0))}
  z.innerHTML=`<img class="qrimg" id="qrImg" alt="QR code de transfert"><p id="qrLbl" class="empty"></p><div class="actions"><button class="btn" id="qrSlow">Plus lent</button><button class="btn" id="qrEnd">Arrêter</button></div>`;
  let i=0,ms=400;const tick=()=>{$('#qrImg').src=F[i];$('#qrLbl').textContent=`Image ${i+1}/${n} · elles défilent en boucle : scanne avec l'autre appareil jusqu'à 100 %.`;i=(i+1)%n};
  tick();qrT=setInterval(tick,ms);z.scrollIntoView({behavior:'smooth',block:'center'});$('#qrSlow').onclick=()=>{ms=Math.min(1500,ms*1.6);clearInterval(qrT);qrT=setInterval(tick,ms)};$('#qrEnd').onclick=()=>{qrStop();z.hidden=true}}
async function qrScanFn(){qrStop();const z=$('#qrZone');z.hidden=false;z.innerHTML='<p class="empty">Préparation…</p>';try{await Mod.charge('qr')}catch(e){}
  if(typeof jsQR==='undefined'||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){z.innerHTML='<p>Cet appareil ne peut pas scanner ici. Utilise le code ou le fichier.</p>';return}
  try{qrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false})}catch(e){z.innerHTML='<p>Impossible d\'ouvrir l\'appareil photo. Autorise l\'accès à la caméra pour cette appli, ou utilise le code ou le fichier.</p>';return}
  z.innerHTML=`<video class="qrvid" id="qrVid" playsinline muted></video><p id="qrPr">Vise les QR codes affichés sur l'autre appareil…</p><div class="qrgrid" id="qrGrid"></div><div class="actions"><button class="btn" id="qrEnd">Arrêter</button></div>`;
  $('#qrEnd').onclick=()=>{qrStop();z.hidden=true};z.scrollIntoView({behavior:'smooth',block:'center'});
  const v=$('#qrVid');v.srcObject=qrStream;try{await v.play()}catch(e){}
  const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});qrGot=null;qrRun=true;let last=0;
  const loop=t=>{if(!qrRun)return;requestAnimationFrame(loop);if(t-last<110||v.readyState<2||!v.videoWidth)return;last=t;
    const sc=Math.min(1,800/Math.max(v.videoWidth,v.videoHeight));cv.width=v.videoWidth*sc|0;cv.height=v.videoHeight*sc|0;cx.drawImage(v,0,0,cv.width,cv.height);
    const r=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height,{inversionAttempts:'dontInvert'});if(r&&r.binaryData)qrFeed(Uint8Array.from(r.binaryData))};
  requestAnimationFrame(loop)}
function qrFeed(b){if(b.length<11||b[0]!==84||b[1]!==81||b[2]!==1)return;const gz=b[3],sid=b[4]<<8|b[5],i=b[6]<<8|b[7],n=b[8]<<8|b[9];
  if(!qrGot||qrGot.sid!==sid)qrGot={sid,n,gz,parts:new Array(n),c:0};if(i>=n||qrGot.parts[i])return;qrGot.parts[i]=b.subarray(10);qrGot.c++;
  const g=$('#qrGrid');if(g){if(g.children.length!==n)g.innerHTML='<i></i>'.repeat(n);g.children[i].className='ok'}
  const pr=$('#qrPr');if(pr)pr.textContent=`Reçu : ${qrGot.c}/${n} images (${Math.round(100*qrGot.c/n)} %)`;
  if(qrGot.c===n)qrDone()}
async function qrDone(){const G=qrGot;qrStop();const len=G.parts.reduce((a,p)=>a+p.length,0),all=new Uint8Array(len);let o=0;for(const p of G.parts){all.set(p,o);o+=p.length}
  let d;try{const bytes=G.gz?await zip(all,false):all;d=JSON.parse(new TextDecoder().decode(bytes));if(!d||d.v!==1)throw 0;if(d['tssr-entrainement'])d['tssr-entrainement']=grow(d['tssr-entrainement'])}
  catch(e){$('#qrZone').innerHTML='<p>Le transfert a échoué. Recommence le scan.</p>';return}
  $('#qrZone').innerHTML=`<p><strong>✓ Tout est reçu</strong> (progression du ${esc(d.date)}).</p><div class="actions"><button class="btn primary" id="qrApply">Remplacer ma progression par celle-ci</button><button class="btn" id="qrCancel">Annuler</button></div><p class="empty">La progression actuelle de cet appareil sera remplacée.</p>`;
  $('#qrCancel').onclick=()=>{$('#qrZone').hidden=true};
  $('#qrApply').onclick=()=>{for(const k of SYNC_KEYS){try{if(d[k]!=null)localStorage.setItem(k,d[k]);else if(k in d)localStorage.removeItem(k)}catch(e){}}Porte.recharge()}}
$('#qrShow').onclick=qrShowFn;$('#qrScan').onclick=qrScanFn;
window.TSSR_QR={feed:qrFeed};
let syncArm=false;
$('#syncImp').onclick=async()=>{let d;try{d=await syncDecode($('#syncIn').value)}catch(e){$('#syncMsg').textContent='Ce code n\'est pas reconnu. Vérifie qu\'il est complet (il commence par TSSR).';return}
  if(!syncArm){syncArm=true;$('#syncImp').textContent='Confirmer : remplacer ma progression';$('#syncMsg').textContent=`Code valide, créé le ${d.date}. Clique encore pour remplacer la progression de cet appareil.`;return}
  for(const k of SYNC_KEYS){try{if(d[k]!=null)localStorage.setItem(k,d[k]);else if(k in d)localStorage.removeItem(k)}catch(e){}}
  Porte.recharge()};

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
  $('#repList').innerHTML=S.reports.length?`<ol>${S.reports.map((r,i)=>`<li><strong>${typo(esc(r.t))}</strong> — ${esc(r.q)}<br><span class="empty">${esc(r.note||'(sans commentaire)')} · ${r.d}</span> <button class="link" data-del="${i}">Retirer</button></li>`).join('')}</ol>`:'<p class="empty">Aucun signalement pour l\'instant. Sous chaque correction, un lien « Signaler une erreur » permet d\'en ajouter.</p>';
  $$('#repList [data-del]').forEach(b=>b.onclick=()=>{S.reports.splice(+b.dataset.del,1);save();repRender()})}
const repText=()=>'Erreurs signalées dans mon outil de révision TSSR :\n\n'+S.reports.map((r,i)=>`${i+1}. [${r.t}] ${r.q}\n   Problème : ${r.note||'(non précisé)'}`).join('\n\n');
$('#repOpen').onclick=()=>{const b=$('#repBox');b.hidden=!b.hidden;repRender();if(!b.hidden)b.scrollIntoView({block:'nearest'})};
$('#repCopy').onclick=async()=>{if(!S.reports.length)return;let ok=false;try{await navigator.clipboard.writeText(repText());ok=true}catch(e){}
  $('#repMsg').textContent=ok?'Liste copiée : colle-la dans ta conversation avec Claude.':'Copie impossible ici : sélectionne le texte ci-dessous.';if(!ok){$('#repList').insertAdjacentHTML('beforeend',`<textarea class="oqin" readonly>${esc(repText())}</textarea>`)}};
let repArm=false;$('#repClear').onclick=()=>{if(!repArm){repArm=true;$('#repClear').textContent='Confirmer : tout effacer';return}repArm=false;$('#repClear').textContent='Tout effacer';S.reports=[];save();repRender()};
setTimeout(repRender,0);

function chips(box,val,on){const B=$$(`#${box} [data-v]`);B.forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===String(val));b.onclick=()=>{B.forEach(x=>x.setAttribute('aria-pressed',x===b));on(b.dataset.v)}})}

