/* ---------- Mises en situation type TSSR : liste, exercice, correction, note sur 20 ----------
   S.cas = {m: 'e' (corrigé au fur et à mesure) | 'x' (comme à l'examen), b: bloc filtré, cur: exercice ouvert,
            r: {id: {s: graine d'ordre, x: mode, t0, a: {i: réponse}, d: {i: points 0..1}, c: {i: [critères cochés]}, v: {i: 1 = corrigé vu}, fin, n: [[jour, note]]}}} */
const casS=()=>{const C=S.cas=S.cas||{};C.r=C.r||{};C.m=C.m||'e';C.b=C.b||'all';return C};
const casRow=id=>{const R=casS().r;return R[id]||(R[id]={n:[]})};
const casNorm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").replace(/[–—−]/g,'-').toLowerCase().replace(/\s+/g,' ').trim().replace(/^[a-z0-9_-]+(\([a-z0-9-]+\))?[#>]\s*/,'').replace(/^\$ /,'').replace(/\s*[.;!]$/,'');
const casOrder=(id,i,n)=>{let h=(casRow(id).s||1)*7919+i*104729+17;const L=[...Array(n).keys()];for(let k=n-1;k>0;k--){h=(h*48271)%2147483647;const j=h%(k+1);[L[k],L[j]]=[L[j],L[k]]}return L};
const casW=q=>q.k==='o'?2:1;
function casCheck(q,a){
  if(q.k==='c')return a===0?1:0;
  if(q.k==='m'){const L=a||[],ok=L.filter(x=>x<q.n).length,ko=L.length-ok;return Math.max(0,(ok-ko)/q.n)}
  if(q.k==='t'){const v=casNorm(a);return v&&q.a.some(x=>x.r?x.r.test(v):casNorm(x)===v)?1:0}
  return 0}
const casShow=q=>q.a.map(x=>x.r?x.show:x)[0];
function casNote(x){const r=casRow(x.id);let p=0,t=0;x.q.forEach((q,i)=>{const w=casW(q);t+=w;p+=w*((r.d||{})[i]||0)});return Math.round(20*p/t*2)/2}
const casFr=n=>esc(String(n)).replace('.',',');
function casStart(id){const r=casRow(id);Object.assign(r,{s:rnd(1,9999),x:casS().m,t0:Date.now(),a:{},d:{},c:{},v:{},fin:0});casS().cur=id;save()}
function casOpen(id){const r=casRow(id);if(!r.t0)casStart(id);casS().cur=id;save();casRender();vHaut()}
function casValid(x,i){const r=casRow(x.id),q=x.q[i];r.v[i]=1;if(q.k!=='o'){r.d[i]=casCheck(q,r.a[i]);tally('cas',r.d[i]===1)}else{r.d[i]=0;tally('cas',true)}}
function casEnd(x){const r=casRow(x.id);if(r.fin)return;r.fin=1;r.t1=Date.now();save()}
function casSaveNote(x){const r=casRow(x.id);r.fin=2;if(casNote(x)<12)BLOQUE.note('cas',x.id);r.n=[[today(),casNote(x)],...(r.n||[])].slice(0,10);if(S.plan&&S.plan.d===today())S.plan.c.cas=1;save();planCheck()}
function casRender(){const B=$('#casBody');if(!B||typeof TssrCas==='undefined')return;const C=casS(),x=C.cur&&TssrCas.find(y=>y.id===C.cur);x?casOne(B,x):casList(B)}
function casNext(){return TssrCas.find(x=>{const r=casS().r[x.id];return r&&r.t0&&!r.fin})||parcAll().flatMap(o=>(o.x.p||[]).filter(k=>k.startsWith('cas:')).map(k=>TssrCas.find(x=>x.id===k.slice(4)))).find(x=>x&&!((casS().r[x.id]||{}).n||[]).length)||TssrCas.find(x=>!(casS().r[x.id]||{}).n?.length)||null}
function casList(B){const C=casS();
  B.innerHTML=LabUI.tete('Mises en situation','Une entreprise, des documents, des questions : tu analyses, tu réponds, tu rédiges, puis tu compares au corrigé. Chaque exercice est noté sur 20.','casNb','Exercices terminés')+`<div class="lbox" id="casL"></div>
   <p class="foot">Entreprises et situations inventées pour l'entraînement : ce ne sont pas des sujets officiels. Certaines notions vont plus loin que tes cours (hors cours).</p>`;
  LabUI.prog('casNb',TssrCas.filter(x=>(C.r[x.id]||{n:[]}).n.length).length,TssrCas.length);
  LabUI.liste($('#casL'),'cas',TssrCas.map((x,i)=>{const r=C.r[x.id]||{n:[]},best=r.n.length?Math.max(...r.n.map(y=>y[1])):null,run=r.t0&&!r.fin,fait=Object.keys(r.v||{}).length||Object.keys(r.a||{}).length;
    return{at:`data-cas="${x.id}"`,n:i+1,t:x.t,g:`Bloc ${x.b} · ${TITRE.blocs[x.b-1].n}`,st:run?'run':best!=null?'ok':'',p:fait/x.q.length,m:`${run?`${fait} question${fait>1?'s':''} sur ${x.q.length} · `:best!=null?`Meilleure note : ${casFr(best)}/20 · `:`${x.q.length} questions · `}${x.min} min`}}),{fait:'Terminés',outils:`<span class="lout">Correction</span><div class="seg" id="casM" role="group" aria-label="Correction"><button data-v="e" aria-pressed="${C.m!=='x'}" title="L'explication s'affiche dès que tu valides une question">Après chaque question</button><button data-v="x" aria-pressed="${C.m==='x'}" title="Comme à l'examen : le temps est affiché et le corrigé arrive à la fin">À la fin, comme à l'examen</button></div>`});
  $$('#casM button').forEach(b=>b.onclick=()=>{C.m=b.dataset.v;save();const y=vY();casRender();vHaut(y)});
  $$('#casL [data-cas]').forEach(b=>b.onclick=()=>casOpen(b.dataset.cas))}
function casQ(x,i){const q=x.q[i],r=casRow(x.id),a=r.a[i],seen=!!r.v[i],d=r.d[i]||0;let h='';
  if(q.k==='c'||q.k==='m'){const multi=q.k==='m',n=multi?q.n:1,on=k=>multi?(a||[]).includes(k):a===k;
    h=`<div class="casops" role="group">${casOrder(x.id,i,q.o.length).map(k=>{const good=k<n,cls=seen?(good?' ok':on(k)?' ko':''):on(k)?' on':'';return `<button class="opt casop${cls}" data-o="${k}" aria-pressed="${on(k)}" ${seen?'disabled':''}>${seen?(good||on(k)?'':'<span class="mk vide"></span>'):`<span class="mk${multi?' c':''}" aria-hidden="true"></span>`}<span>${esc(q.o[k])}</span></button>`}).join('')}</div>`}
  else if(q.k==='t')h=`<input type="text" class="sein casin" value="${esc(a||'')}" ${seen?'readonly':''} placeholder="Ta réponse" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Réponse à la question ${i+1}">`;
  else h=`<textarea class="castx" rows="6" ${seen?'readonly':''} placeholder="Rédige comme dans une vraie intervention…" aria-label="Réponse à la question ${i+1}">${esc(a||'')}</textarea>`;
  let f='';
  if(seen&&q.k!=='o'){const st=d===1?'ok':'ko';f=`<div class="fb ${st}"><p class="verdict ${st}">${d===1?'Juste':d>0?'En partie juste':'À revoir'}</p>${q.k==='t'&&d!==1?`<p style="margin:0">Réponse attendue : <code>${esc(casShow(q))}</code></p>`:''}<p style="margin:0">${typo(esc(q.x))}</p></div>`}
  if(seen&&q.k==='o'){const c=r.c[i]||[];f=`<div class="fb casfb"><b>Exemple de réponse</b><p style="margin:0">${typo(esc(q.r))}</p><b>Coche ce que ta réponse contient</b><div class="cascr">${q.cr.map((t,k)=>`<label><input type="checkbox" data-c="${k}" ${c.includes(k)?'checked':''} ${r.fin===2?'disabled':''}> ${esc(t)}</label>`).join('')}</div><p class="empty" style="margin:0">${c.length} critère${c.length>1?'s':''} sur ${q.cr.length}</p></div>`}
  const val=!seen&&r.x==='e'?`<div class="actions"><button class="btn primary" data-val="${i}">${q.k==='o'?'Voir le corrigé':'Valider'}</button></div>`:'';
  return `<div class="card casq" data-i="${i}"><div class="bar"><span class="eyebrow">Question ${i+1} sur ${x.q.length}</span><span class="empty">${casW(q)} point${casW(q)>1?'s':''}</span></div><p class="casqt">${typo(esc(q.q))}</p>${q.k==='m'?'<p class="empty" style="margin:0">Plusieurs réponses possibles.</p>':''}${h}${val}${f}</div>`}
let casTimer=null;
function casOne(B,x){const r=casRow(x.id),ex=r.x==='x',seenN=Object.keys(r.v).length,all=seenN===x.q.length;
  const done=r.fin===2,rep=x.q.filter((q,i)=>{const a=r.a[i];return Array.isArray(a)?a.length:a!=null&&a!==''}).length;
  const open=x.q.some((q,i)=>q.k==='o'),min=Math.max(1,Math.round(((r.t1||Date.now())-r.t0)/60000));
  B.innerHTML=`<div class="bar"><button class="btn mini" id="casBack">${svgI('left')}Tous les exercices</button><span class="score" id="casClock"></span></div>
  <div class="casgrid"><div class="casdoc"><div class="card"><span class="eyebrow">Bloc ${x.b} · ${esc(TITRE.blocs[x.b-1].n)}</span><h2 class="ptitle">${typo(esc(x.t))}</h2><p style="margin:0">${typo(esc(x.ctx))}</p>
    ${x.docs.map(([t,d],k)=>`<div class="casd"><b>Document ${k+1} · ${esc(t)}</b><pre${/release notes/.test(t)?' class="txt" lang="en"':''}>${esc(d)}</pre></div>`).join('')}</div></div>
   <div class="casqs">${x.q.map((q,i)=>casQ(x,i)).join('')}
    <div class="card casend">${done?`<h3>Ta note</h3><p class="casnote">${casFr(casNote(x))}<small>/20</small></p><p style="margin:0">${casNote(x)>=14?'Situation acquise.':casNote(x)>=10?'Acquis dans l\'ensemble. Relis les questions marquées « À revoir ».':'À refaire dans quelques jours : relis d\'abord les explications.'}${ex?` Temps passé : ${min} min (conseillé : ${x.min} min).`:''}</p>
      <div class="actions">${x.net?`<button class="btn" id="casNet">${svgI('net')}${esc(x.net[1])}</button>`:''}<button class="btn" id="casAgain">${svgI('redo')}Refaire l'exercice</button><button class="btn primary" id="casMore">Choisir un autre exercice</button></div>`
     :all?`<p style="margin:0">${open?'Coche les critères de tes réponses rédigées, puis affiche ta note.':'Toutes les questions sont corrigées.'}</p><div class="actions"><button class="btn primary" id="casFin">Voir ma note</button></div>`
     :ex?`<p style="margin:0" id="casRep">${rep} question${rep>1?'s':''} remplie${rep>1?'s':''} sur ${x.q.length}.</p><div class="actions"><button class="btn primary" id="casSend">Terminer et voir le corrigé</button></div><p class="empty" id="casWarn" style="margin:0"></p>`
     :`<p class="empty" style="margin:0">Encore ${x.q.length-seenN} question${x.q.length-seenN>1?'s':''} à valider avant ta note.</p>`}</div></div></div>`;
  const clock=()=>{const e=$('#casClock');if(!e||r.fin||!ex){clearInterval(casTimer);if(e&&!ex)e.textContent=`Temps conseillé : ${x.min} min`;return}const m=Math.floor((Date.now()-r.t0)/60000);e.textContent=`${m} min sur ${x.min} min`};
  clearInterval(casTimer);clock();if(ex&&!r.fin)casTimer=setInterval(clock,10000);
  const redo=i=>{const o=B.querySelector(`.casq[data-i="${i}"]`);casRender();const n=B.querySelector(`.casq[data-i="${i}"]`);return n};
  $('#casBack').onclick=()=>{casS().cur=null;save();casRender();vHaut()};
  B.querySelectorAll('.casq').forEach(el=>{const i=+el.dataset.i,q=x.q[i];
    el.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const k=+b.dataset.o;if(q.k==='c')r.a[i]=k;else{const L=r.a[i]||[];r.a[i]=L.includes(k)?L.filter(y=>y!==k):[...L,k]}save();const n=redo(i);const f=n.querySelector(`[data-o="${k}"]`);f&&f.focus({preventScroll:true})});
    const t=el.querySelector('.casin,.castx');if(t){t.oninput=()=>{r.a[i]=t.value;save();const c=$('#casRep');if(c){const n=x.q.filter((_,j)=>{const a=r.a[j];return Array.isArray(a)?a.length:a!=null&&a!==''}).length;c.dataset.n=n;c.textContent=`${n} question${n>1?'s':''} remplie${n>1?'s':''} sur ${x.q.length}.`}};
      if(q.k==='t')t.onkeydown=e=>{if(e.key==='Enter'&&!r.v[i]){const v=el.querySelector('[data-val]');if(v)v.click()}}}
    el.querySelectorAll('[data-c]').forEach(b=>b.onchange=()=>{const k=+b.dataset.c,L=r.c[i]||[];r.c[i]=b.checked?[...L,k]:L.filter(y=>y!==k);r.d[i]=r.c[i].length/q.cr.length;save();el.querySelector('.casfb .empty').textContent=`${r.c[i].length} critère${r.c[i].length>1?'s':''} sur ${q.cr.length}`});
    const v=el.querySelector('[data-val]');if(v)v.onclick=()=>{const a=r.a[i];if(q.k!=='o'&&(a==null||a===''||Array.isArray(a)&&!a.length)){toast('Réponds d\'abord à la question.');return}casValid(x,i);save();const n=redo(i);const nx=n.querySelector('.fb');nx&&nx.scrollIntoView({block:'nearest',behavior:'smooth'})}});
  const on=(id,f)=>{const e=$('#'+id);if(e)e.onclick=f};
  on('casSend',()=>{const b=$('#casSend');if(rep<x.q.length&&!b.dataset.arm&&+($('#casRep').dataset.n||rep)<x.q.length){b.dataset.arm=1;b.textContent='Confirmer : terminer maintenant';$('#casWarn').textContent='Les questions vides compteront zéro.';return}x.q.forEach((q,i)=>{if(!r.v[i])casValid(x,i)});casEnd(x);if(!open)casSaveNote(x);casRender();vHaut()});
  on('casFin',()=>{casEnd(x);casSaveNote(x);casRender();const e=$('#casBody .casend');e&&e.scrollIntoView({block:'center'})});
  on('casAgain',()=>{casStart(x.id);casRender();vHaut()});
  on('casMore',()=>{casS().cur=null;save();casRender();vHaut()});
  on('casNet',()=>{$('#sideNav button[data-tab="netlab"]').click();Mod.quand('labs',()=>{const b=$(`#nlList .sc[data-id="${x.net[0]}"]`);b&&b.click()})})}

/* Résumé en haut du bilan : une case par activité, qui ouvre la page. */
