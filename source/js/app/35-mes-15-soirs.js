/* ---------- Mes 15 soirs (demande du 08/12/2026 : les soirées de révision dans l'appli, pas en PDF) ----------
   Données : outils/soirs/soirs.js (SOIRS), injectées par build_entrainement.py entre les marqueurs SOIRS (début et fin),
   générées depuis cours_prives/sessions_soir (moteur.py + export_app.py) : même contenu que les PDF.
   Un soir = parties (Échauffement, Blocs 1 à 4) ; éléments : qcm, vf, def, ouv, court, ex (exercice avec corrigé), h (titre), p (consigne).
   État : S.so = {cur: n° du soir ouvert, d: {n: {a: {i: réponse ou auto-évaluation 1/0}, w: {i: texte}, c: {i: corrigé affiché}, t0, done, ok: % de réponses justes}}}. */
S.so=S.so||{d:{}};S.so.d=S.so.d||{};
const soSt=n=>S.so.d[n]||(S.so.d[n]={a:{},w:{},c:{}});
const soQ=it=>['qcm','vf','def','ouv','court','ex'].includes(it.k);
const soTot=s=>s.A.filter(soQ).length;
const soN=s=>{const a=(S.so.d[s.n]||{}).a||{};return s.A.filter((it,i)=>soQ(it)&&a[i]!=null).length};
let soKeys=null;const soInQuiz=k=>{if(!soKeys)soKeys=new Set(QUIZ.map(qKey));return soKeys.has(k)};
const soNext=()=>{const s=typeof SOIRS!=='undefined'&&SOIRS.find(x=>!(S.so.d[x.n]||{}).done);return s?s.n:null};
function soCount(){const e=$('#soCnt');if(!e)return;const k=LABT.so.filter(n=>(S.so.d[n]||{}).done).length;e.textContent=k?k+'/'+LABT.so.length:''}
function soParts(s){const P=[];let cur=null;s.A.forEach((it,i)=>{if(it.k==='part'){cur={t:it.t,m:it.m,L:[]};P.push(cur)}else if(cur)cur.L.push(i)});return P}
const soMin=m=>`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`;
const soOk=(it,i,st)=>st.a[i]===(it.k==='vf'?(it.r==='V'?0:1):it.b);
function soRender(){const B=$('#soBody');if(!B||typeof SOIRS==='undefined')return;soCount();
  const s=S.so.cur&&SOIRS.find(x=>x.n===S.so.cur);if(s)return soSoir(B,s);S.so.cur=null;
  B.innerHTML=LabUI.tete('15 soirées corrigées','Des exercices type ECF tirés de tes cours et de tes TP, environ 1 h 45 par soir : un échauffement sur les soirs précédents, quatre blocs d\'exercices, puis ce qu\'il faut savoir et les mots du soir.','soNb','Soirs terminés')+'<div class="lbox" id="soL"></div>';
  LabUI.prog('soNb',SOIRS.filter(x=>(S.so.d[x.n]||{}).done).length,SOIRS.length);
  LabUI.liste($('#soL'),'soirs',SOIRS.map(x=>{const st=S.so.d[x.n]||{},k=soN(x),T=soTot(x);return{at:`data-so="${x.n}"`,n:x.n,t:x.titre,st:st.done?'ok':k?'run':'',p:k/T,m:soMin(x.total)+(st.done?' · Terminé':k?` · ${k} sur ${T} faits`:'')}}),{fait:'Terminés'});
  $$('#soL [data-so]').forEach(b=>b.onclick=()=>{S.so.cur=+b.dataset.so;save();soRender();vHaut()})}
const soT=t=>typo(esc(t).replace(/ — /,' : '));
function soItem(it,i,st){const a=st.a[i],done=a!=null,src=it.s?`<p class="src">${typo(esc(it.s))}</p>`:'';
  const grade=(l1,l2)=>done?`<p class="sograde ${a?'ok':'ko'}">${a?'✓ '+l1:'✗ '+l2}</p>`:`<div class="actions sogr"><button class="btn mini" data-g="1">${svgI('check')}${l1}</button><button class="btn mini" data-g="0">${svgI('x')}${l2}</button></div>`;
  const ta=(ph,h)=>`<textarea class="oqin" data-w placeholder="${ph}" aria-label="Ta réponse" style="min-height:${h}px">${esc(st.w[i]||'')}</textarea>`,voir=t=>`<div class="actions"><button class="btn mini" data-c>${svgI('eye')}${t}</button></div>`;
  if(it.k==='h')return `<h3 class="soh">${soT(it.t)} <small>${typo(esc(it.m))}</small></h3>`;
  if(it.k==='p')return it.h;
  if(it.k==='qcm'||it.k==='vf'){const O=it.k==='vf'?['Vrai','Faux']:it.o,good=it.k==='vf'?(it.r==='V'?0:1):it.b;
    return `<div class="soit" data-i="${i}"><p class="soq">${typo(esc(it.q))}</p><div class="opts${it.k==='qcm'?' col':''}">${O.map((o,j)=>`<button class="opt${done&&j===good?' ok':done&&j===a?' ko':''}" data-o="${j}" ${done?'disabled':''}>${esc(o)}</button>`).join('')}</div>
      ${done?`<div class="sofb"><p><b>${a===good?'Juste.':'Pas tout à fait.'}</b> Réponse : <b>${typo(esc(O[good]))}</b>. ${esc(it.e)}</p>${it.k==='qcm'&&it.o.some((o,j)=>j!==good&&it.x[j])?`<ul>${it.o.map((o,j)=>j!==good&&it.x[j]?`<li>${typo(esc(o))} : ${esc(it.x[j])}</li>`:'').join('')}</ul>`:''}${vfBox(it)}${src}</div>`:''}</div>`}
  if(it.k==='def')return `<div class="soit" data-i="${i}"><p class="soq">${typo(esc(it.q))}</p>${ta('Ta définition en 2 ou 3 phrases…',84)}
    ${st.c[i]?`<div class="sofb"><p><b>${typo(esc(it.d))}.</b> ${esc(it.e)}</p>${src}</div>${grade('Je savais','À revoir')}`:voir('Voir la définition')}</div>`;
  if(it.k==='ouv')return `<div class="soit" data-i="${i}"><p class="soq">${typo(esc(it.q))}</p>${ta('Ta réponse…',150)}
    ${st.c[i]?`<div class="sofb"><p><b>Réponse modèle :</b> ${it.rh||esc(it.r)}</p>${it.p&&it.p.length?`<p><b>Points attendus :</b></p><ul>${it.p.map(x=>`<li>${typo(esc(x))}</li>`).join('')}</ul>`:''}${src}</div>${grade('J\'avais l\'essentiel','À revoir')}`:voir('Voir la réponse modèle')}</div>`;
  if(it.k==='court')return `<div class="soit" data-i="${i}"><p class="soq">${typo(esc(it.q))}</p>${ta('Ta réponse…',52)}
    ${st.c[i]?`<div class="sofb"><p><b>${typo(esc(it.r))}</b><br>${esc(it.e)}</p>${src}</div>${grade('Juste','Faux')}`:voir('Voir la réponse')}</div>`;
  if(it.k==='ex')return `<div class="soit soex${done?' done':''}" data-i="${i}"><h3 class="soh">${soT(it.t)} <small>${it.m} min · ${esc(it.ty)}</small></h3><div class="sosu">${it.su}</div>
    ${ta('Tes réponses (pour les schémas et les tableaux, travaille sur papier)…',130)}
    ${st.c[i]?`<div class="sofb soco"><h4>Corrigé</h4>${it.co}</div>${grade('J\'ai réussi','À retravailler')}`:voir('Voir le corrigé')}</div>`;
  return ''}
function soSoir(B,s){const st=soSt(s.n),P=soParts(s),T=soTot(s),k=soN(s);
  const Q=p=>p.L.filter(i=>soQ(s.A[i])),D=p=>Q(p).filter(i=>st.a[i]!=null).length,pdone=p=>D(p)===Q(p).length,first=P.findIndex(p=>!pdone(p));
  const qa=s.A.map((it,i)=>[it,i]).filter(([it,i])=>(it.k==='qcm'||it.k==='vf')&&st.a[i]!=null),qok=qa.filter(([it,i])=>soOk(it,i,st)).length;
  const num=(p,j)=>`<span class="exn${pdone(p)?' ok':''}">${pdone(p)?svgI('check'):j+1}</span>`;
  B.innerHTML=`<div class="bar"><button class="btn mini" id="soBack">${svgI('left')}Tous les soirs</button><span class="score">${k} sur ${T} faits${qa.length?` · QCM : ${qok} juste${qok>1?'s':''} sur ${qa.length}`:''}</span></div>
  <div class="exog etroit"><div class="exol"><div class="card"><span class="eyebrow">Soir ${s.n} sur ${SOIRS.length} · ${soMin(s.total)}</span><h2 class="ptitle">${typo(esc(s.titre))}</h2>
     <span class="track" aria-hidden="true"><i style="width:${T?Math.round(100*k/T):0}%"></i></span>
     <nav class="exnv" aria-label="Parties de la soirée">${P.map((p,j)=>`<button data-go="${j}"${j===first?' class="cur"':''}>${num(p,j)}<span>${soT(p.t)}<small>${p.m} min · ${D(p)} sur ${Q(p).length}</small></span></button>`).join('')}<button data-go="sav"><span class="exn">${svgI('pin')}</span><span>Ce qu'il faut savoir<small>${s.savoir.length} points à retenir</small></span></button></nav>
     <button class="btn" id="soTm">${svgI('timer')}Lancer le minuteur</button>
     <details class="sodet"><summary>Sources et rappels</summary><p>${s.sources}</p>${s.rap.length?`<p>Rappels des soirs précédents : ${s.rap.map(([d,c])=>`soir ${d} (${esc(c)})`).join(', ')}.</p>`:''}</details></div></div>
   <div class="exor">${P.map((p,j)=>`<details class="card pas${pdone(p)?' done':''}" data-p="${j}" ${j===first?'open':''}><summary>${num(p,j)}<span>${soT(p.t)}<small>${p.m} min · ${D(p)} sur ${Q(p).length}</small></span></summary><div class="pasc">${p.L.map(i=>soItem(s.A[i],i,st)).join('')}</div></details>`).join('')}
    ${s.attn.length?`<details class="card pas"><summary><span class="exn">${svgI('alert')}</span><span>Erreurs relevées dans tes documents<small>${s.attn.length} point${s.attn.length>1?'s':''} à corriger dans tes notes</small></span></summary><div class="pasc">${s.attn.map(x=>`<div class="sofb">${x}</div>`).join('')}</div></details>`:''}
    <details class="card pas" data-p="sav" ${k===T?'open':''}><summary><span class="exn">${svgI('pin')}</span><span>Ce qu'il faut savoir<small>L'essentiel du soir ${s.n}</small></span></summary><div class="pasc"><ul class="sosav">${s.savoir.map(x=>`<li>${x}</li>`).join('')}</ul></div></details>
    <details class="card pas"><summary><span class="exn">${svgI('abc')}</span><span>Les mots de ce soir<small>${s.lex.length} définitions</small></span></summary><div class="pasc"><dl class="solex">${s.lex.map(([m,d,src])=>`<dt>${typo(esc(m))}</dt><dd>${typo(esc(d))} <span class="src">${esc(src)}</span></dd>`).join('')}</dl></div></details>
    ${st.done?`<div class="card exfin"><h3>Soir ${s.n} terminé</h3><p>${qa.length?`QCM : ${qok} juste${qok>1?'s':''} sur ${qa.length}. `:''}Relis « Ce qu'il faut savoir » avant de dormir : ça aide à retenir.</p>${SOIRS[s.n]?`<div class="actions"><button class="btn primary" id="soNx">Passer au soir ${s.n+1}${svgI('right')}</button></div>`:''}</div>`:''}</div></div>`;
  $('#soBack').onclick=()=>{S.so.cur=null;save();soRender();vHaut()};
  $('#soTm').onclick=()=>{tmStart(s.total);S.tm.go='soirs';save();st.t0=st.t0||Date.now();save()};
  if($('#soNx'))$('#soNx').onclick=()=>{S.so.cur=s.n+1;save();soRender();vHaut()};
  $$('#soBody [data-go]').forEach(b=>b.onclick=()=>{const d=B.querySelector(`.pas[data-p="${b.dataset.go}"]`);d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'})});
  const rer=()=>{const sc=vY(),op=[...$$('#soBody .pas')].map(d=>d.open);soSoir(B,s);const N=[...$$('#soBody .pas')];if(N.length===op.length)N.forEach((d,i)=>d.open=op[i]);vHaut(sc)};
  const fin=()=>{if(!st.done&&soN(s)===T){st.done=today();const Q=s.A.map((it,i)=>[it,i]).filter(([it])=>soQ(it));st.ok=Math.round(100*Q.filter(([it,i])=>it.k==='qcm'||it.k==='vf'?soOk(it,i,st):st.a[i]).length/Q.length);save();soCount();toast('Soir '+s.n+' terminé.')}};
  $$('#soBody .soit').forEach(E=>{const i=+E.dataset.i,it=s.A[i],q=x=>E.querySelector(x);
    const w=q('[data-w]');if(w)w.oninput=()=>{st.w[i]=w.value.slice(0,6000);save()};
    E.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{if(st.a[i]!=null)return;const j=+b.dataset.o;st.a[i]=j;const ok=soOk(it,i,st);
      if(it.k==='qcm'&&soInQuiz(it.key)){srsMark(it.key,ok);if(!ok)try{errAdd({k:'q',id:it.key,r:it.o[j]})}catch(e){}}
      tally('soir',ok);save();fin();rer()});
    const c=q('[data-c]');if(c)c.onclick=()=>{st.c[i]=1;save();rer()};
    E.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{st.a[i]=+b.dataset.g;tally('soir',!!st.a[i]);save();fin();rer()})})}
