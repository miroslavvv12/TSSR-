function homeRender(){const h=new Date().getHours();$('#homeHi').textContent=h<5||h>=18?'Bonsoir 🌙':h<12?'Bonjour ☀️':'Bon après-midi 🌤️';
  const n=revCount(),nav=(t,qm)=>$(`#navPages button[data-tab="${t}"]`+(qm?`[data-qm="${qm}"]`:'')).click();
  const card=(k,col,eye,body,btn,pri)=>`<div class="card hcard" style="--hc:var(${col})"><span class="eyebrow" style="color:var(${col})">${eye}</span>${body}${btn?`<div class="actions"><button class="btn${pri?' primary':''}" data-h="${k}">${btn}</button></div>`:''}</div>`;
  const bar=(a,b)=>`<div class="serbar"><span class="track" aria-hidden="true"><i style="width:${b?Math.min(100,Math.round(100*a/b)):0}%"></i></span><span>${a}/${b}</span></div>`;
  // 1. Ce soir : la séance du jour (le seul planning de l'appli) et l'objectif
  const P=plan(),{L,n:k}=planCheck(),nx=L.find(x=>!x.ok);
  const A=card('plan','--c-titre','Séance du jour',`<h3>${esc(P.theme)}</h3>${bar(k,L.length)}<p class="empty">${nx?`Prochaine étape : ${esc(nx.t)}`:'Séance terminée, bravo ! La prochaine sera prête demain.'}</p>`,nx?k?'Continuer ma séance':'Commencer ma séance':'Voir ma séance',true);
  const d=dayN(),g=goal(),st=dstreak();
  const B=card('','--c-titre','Objectif du jour',`<h3>${d>=g?'Objectif atteint 🎯':`Encore ${g-d} réponse${g-d>1?'s':''}`}</h3>${bar(Math.min(d,g),g)}<p class="empty">${st?`🔥 ${st} jour${st>1?'s':''} d'affilée. `:''}Tout compte : questions, commandes, exercices.</p><div class="chips" id="goalSet">${[10,20,30,50].map(v=>`<button class="chip" data-v="${v}" aria-label="Objectif : ${v} réponses par jour">${v}</button>`).join('')}</div>`);
  // 2. Reprendre, exercice conseillé, révision
  const lt=S.pref.lastTab,rb=lt&&!['plan','home','search','cas'].includes(lt)&&$(`#navPages button[data-tab="${lt}"]`+(lt==='quiz'?`[data-qm="${qMode}"]`:''));
  const cx=typeof TssrCas!=='undefined'?casNext():null,run=cx&&(casS().r[cx.id]||{}).t0&&!(casS().r[cx.id]||{}).fin;
  const last=x=>{const c=S.srs[qKey(x)];if(c)return c[0]>0;return (S.miss[qKey(x)]||0)>0?false:null};
  const R=QTHEMES.map(t=>{const v=QUIZ.filter(x=>x.t===t).map(last).filter(r=>r!=null);return{t,v:v.length,p:v.length?Math.round(100*v.filter(Boolean).length/v.length):0}}).filter(r=>r.v>=3&&r.p<100).sort((a,b)=>a.p-b.p),w=R[0];
  const C=[];
  C.push(cx?card('cas','--c-prat',run?'Exercice en cours':'Exercice type TSSR',`<h3>${esc(cx.t)}</h3><p class="empty">Bloc ${cx.b} · ${cx.min} min · noté sur 20</p>`,run?'Continuer':'Faire cet exercice'):card('cas','--c-prat','Exercices type TSSR','<h3>Tous faits, bravo !</h3><p class="empty">Refais ceux où ta note est la plus basse.</p>','Voir les exercices'));
  C.push(n?card('rev','--c-cours','À revoir',`<h3>${n} question${n>1?'s':''} aujourd'hui</h3><p class="empty">Les revoir au bon moment évite de les oublier.</p>`,'Réviser'):w?card('weak','--c-cours','Point faible',`<h3>${esc(w.t)}</h3><p class="empty">${w.p} % de réussite sur ${w.v} questions.</p>`,'S\'entraîner'):card('qcm','--c-cours','Questions','<h3>Rien à revoir aujourd\'hui</h3><p class="empty">Découvre de nouvelles questions.</p>','Faire un QCM'));
  C.push(rb?card('go','--c-memo','Reprendre',`<h3>${esc(rb.querySelector('.lb').textContent.trim())}</h3><p class="empty">La dernière page que tu as ouverte.</p>`,'Continuer'):card('net','--c-memo','Pratiquer','<h3>Monter un réseau</h3><p class="empty">Pose les appareils, branche-les, configure-les.</p>','Ouvrir le simulateur'));
  $('#homeCards').innerHTML=`<div class="hnow">${A}${B}</div><div class="hlist">${C.join('')}</div>`;
  chips('goalSet',String(goal()),v=>{S.goal=+v;save();homeRender();goalMark()});
  hoBipRender();
  $$('#homeCards [data-h]').forEach(b=>b.onclick=()=>{const k=b.dataset.h;
    if(k==='go')rb.click();else if(k==='rev')nav('quiz','rev');else if(k==='qcm')nav('quiz','qcm');else if(k==='net')nav('netlab');else if(k==='weak')goQuiz(w.t,'qcm');
    else if(k==='cas'){nav('cas');if(cx)casOpen(cx.id);else{casS().cur=null;save();casRender()}}else nav(k)})}
