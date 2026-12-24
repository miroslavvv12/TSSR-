/* ---------- Ce qui bloque : quand un exercice coince, quel savoir-faire est en cause ----------
   Chaque objectif d'un lab est relié à un savoir-faire (objectifs dans competences.json ; « - » = un résultat, qui dépend des autres objectifs).
   Un blocage, c'est un fait : la commande ou la solution a été ouverte, un test échoue alors qu'un objectif a été sauté, une réponse a été ratée à un examen.
   La cause est le savoir-faire de cet objectif. S'il a lui-même un prérequis déjà raté (blocage encore actif, ou moins de 70 % aux questions), on remonte à ce prérequis. Rien n'est supposé sans un de ces faits.
   Une panne ne nomme jamais sa cause avant d'être réparée : ses blocages attendent dans S.blp.
   Journal : S.bl = [{d: jour, s: savoir-faire, g, id, t: objectif sauté}]. Un objectif sauté puis atteint sans ouvrir la réponse n'est plus un blocage (leve). Un blocage tombe avec une réussite sans aide du même savoir-faire ou du même exercice, ou après 30 jours. */
const BJOURS=30,BMAX=80;
S.bl=S.bl||[];S.blp=S.blp||{};
const objSav=(g,id,i)=>{const t=REF.objectifs[g+':'+id],k=t?t.split(' ')[i]:((REF.activites[g]||{})[id]||[])[0];return k&&k!=='-'?k:null};
const bMin=s=>s.charAt(0).toLowerCase()+s.slice(1);
const bAvant=k=>SAVI[k].pre.reduce((L,p)=>L.includes(p)?L:[...new Set([...L,p,...bAvant(p)])],[]);
function bloqNote(g,id,k,t){const d=PROG.jour(),v=S.bl.find(b=>b.d===d&&b.s===k&&b.g===g&&b.id===id);if(v){if(t==null&&v.t!=null){delete v.t;save()}return}S.bl.push(Object.assign({d,s:k,g,id},t==null?{}:{t}));S.bl=S.bl.filter(b=>b.d>=d-BJOURS).slice(-BMAX);save()}
/* Une panne réparée : ses blocages peuvent enfin être nommés */
function bloqFin(g,id){const c=g+':'+id,L=S.blp[c];if(!L)return;delete S.blp[c];L.forEach(k=>bloqNote(g,id,k));BLOQUE.du={c,L}}
/* Les blocages encore vrais, par savoir-faire : {n: combien, b: le dernier} */
function bloqActifs(){const R={},t=today();if(!S.bl.length)return R;const P=preuves(),leve=b=>[].concat(P[b.s],...savDe(b.g,b.id).map(s=>P[s.id].filter(p=>p.g===b.g&&p.id===b.id))).some(p=>p.h===0&&p.m!==2&&p.d>=b.d);
  S.bl.forEach(b=>{if(SAVI[b.s]&&b.d>=t-BJOURS&&!leve(b)){const r=R[b.s]=R[b.s]||{n:0};r.n++;r.b=b}});return R}
/* Remonte au prérequis le plus profond dont on sait qu'il n'est pas acquis */
function bloqRacine(k,A){let w=null;for(const vu=[k];;){const f=SAVI[k].pre.filter(p=>!vu.includes(p)).map(p=>({p,b:(A[p]||{}).b,q:savQuest(SAVI[p])})).find(x=>x.b||x.q.v>=MQMIN&&x.q.p<MQP);if(!f)return{k,w};w=f;k=f.p;vu.push(k)}}
/* La pratique à proposer : d'abord un exercice dont c'est le sujet principal, puis, à égalité, un exercice du même genre que celui où l'on bloque */
function bloqPrat(k,g,id){const m=savoirs().find(x=>x.s.id===k),autre=a=>!(a.g===g&&a.id===id),rang=a=>(savDe(a.g,a.id)[0].id===k?0:2)+(a.g===g?0:1);
  let L=savSuite(m).filter(a=>autre(a)&&(k==='diag'||!actPanne(a)));if(!L.length)L=savPrat(m.s).filter(a=>autre(a)&&!actJamais(a)&&!actPanne(a));L=L.map((a,i)=>[rang(a),i,a]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(x=>x[2]);return{m,L,a:L[0]}}
/* Hors de l'exercice : un autre exercice que celui qui a bloqué, ou celui-là s'il n'y en a pas d'autre */
const bloqAutre=(k,b)=>{const x=bloqPrat(k,b.g,b.id);return x.a?x:bloqPrat(k)};
const bloqBt=(x,cl)=>`<div class="actions">${x.a?`<button class="btn${cl||''}" data-bq="${x.a.g}|${esc(x.a.id)}">${typo(esc(actNom(x.a.g,x.a.id)))}</button>`:x.m.st.n?`<button class="btn${cl||''}" data-bqq="${x.m.s.id}">${plur(x.m.st.n,'question')}</button>`:''}<button class="link" data-bqs="${x.m.s.id}">Voir ce savoir-faire</button></div>`;
const bloqQuand=b=>b.d===today()?'aujourd\'hui':'le '+cpJour(b.d);
/* Le message affiché dans l'exercice. Rien si la cause est le sujet même de l'exercice : on y est déjà. */
function bloqHtml(g,id,i,k,test){const D=savDe(g,id).map(s=>s.id).filter(x=>x!=='diag'),A=bloqActifs(),r=bloqRacine(k,A);
  if(D.includes(r.k)&&(D.length<2||!SAVI[r.k].A.some(a=>savDe(a.g,a.id).length<2&&portee(a)>3&&!actJamais(a)&&!(a.g===g&&a.id===id))))return'';
  const x=bloqPrat(r.k,g,id);if(!x.a&&!x.m.st.n)return'';const c=D.find(y=>bAvant(y).includes(k));
  return`<div class="bq"><p><b>Ce qui bloque : ${typo(esc(bMin(SAVI[r.k].n)))}.</b></p><p>${typo(esc((test?`Le test échoue, et l'objectif ${i+1} n'est pas atteint. `:'')+(r.k===k?(c?`Il faut savoir le faire avant de « ${bMin(SAVI[c].n)} ».`:test?'':`L'objectif ${i+1} le demande.`):
    `L'objectif ${i+1} demande de « ${bMin(SAVI[k].n)} ». Mais il faut d'abord savoir « ${bMin(SAVI[r.k].n)} », et ${r.w.b?`ce point t'a déjà bloqué ${bloqQuand(r.w.b)} (${actNom(r.w.b.g,r.w.b.id)})`:`tu n'as que ${r.w.q.p} % de réponses justes aux questions`}.`)))} Travaille ce point, puis reviens : ton travail ici est gardé.</p>${bloqBt(x)}</div>`}
const bloqPose=(el,h)=>{if(!el)return h;const V=el.parentElement;V.querySelectorAll('.bq').forEach(e=>e.remove());if(h){el.insertAdjacentHTML('beforeend',h);const e=el.lastElementChild;e.setAttribute('role','status');requestAnimationFrame(()=>e.scrollIntoView({block:'nearest'}))}return h};
/* ok = la liste des objectifs, atteints ou non ; ou(i) = l'élément de l'objectif i, où poser le message. Renvoie le message. */
window.BLOQUE={
  /* La commande ou la solution de l'objectif i vient d'être ouverte. Un résultat (« PC1 joint PC2 ») renvoie au premier objectif non atteint. */
  aide(g,id,i,ok,ou){if(i<0||ok[i]||REF.sans[g+':'+id])return'';let k=objSav(g,id,i);if(!k){i=ok.findIndex((o,j)=>!o&&objSav(g,id,j));if(i<0)return'';k=objSav(g,id,i)}
    if(actPanne({g,id})){const c=g+':'+id,L=S.blp[c]=S.blp[c]||[];if(k!=='diag'&&!L.includes(k))L.push(k);bloqNote(g,id,'diag');save();return''}
    bloqNote(g,id,k);return bloqPose(ou&&ou(i),bloqHtml(g,id,i,k))},
  /* Un test (ping, page web…) vient d'échouer : on ne dit quelque chose que si un objectif a été sauté, c'est-à-dire si un suivant est déjà atteint */
  teste(g,id,ok,ou){if(REF.sans[g+':'+id]||actPanne({g,id}))return'';const i=ok.findIndex((o,j)=>!o&&objSav(g,id,j));
    if(i<0||!ok.some((o,j)=>o&&j>i&&objSav(g,id,j)))return'';const k=objSav(g,id,i);bloqNote(g,id,k,i);return bloqPose(ou&&ou(i),bloqHtml(g,id,i,k,1))},
  /* À chaque vérification : ce qui avait été sauté est maintenant fait */
  leve(g,id,ok){const L=S.bl.filter(b=>!(b.t!=null&&b.g===g&&b.id===id&&ok[b.t]));if(L.length<S.bl.length){S.bl=L;save()}},
  /* Une panne vient d'être réparée avec la réponse : la cause peut être nommée. el = où poser le message */
  fin(g,id,el){const u=BLOQUE.du;if(!u||u.c!==g+':'+id)return'';BLOQUE.du=null;const L=u.L.filter(k=>k!=='ios'||u.L.length<2);if(!L.length)return'';const x=bloqPrat(L[0],g,id);
    return bloqPose(el,`<div class="bq bqf"><p><b>Tu as eu besoin de la réponse sur : ${typo(esc(L.map(k=>bMin(SAVI[k].n)).join(' ; ')))}.</b></p><p>Travaille ce point avant la prochaine panne.</p>${bloqBt(x)}</div>`)},
  /* Le savoir-faire de l'objectif i, pour un module */
  sav:objSav,
  /* Hors d'un lab : examen, dépannage, mise en situation */
  note(g,id,L){(L||savDe(g,id).map(s=>s.id).filter(k=>k!=='diag').slice(0,1)).forEach(k=>{if(SAVI[k])bloqNote(g,id,k)})}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bq],[data-bqq],[data-bqs]');if(!b)return;const D=b.dataset;
  if(D.bq)actOuvre(...D.bq.split('|'));else if(D.bqq)goQuiz('sv:'+D.bqq,'qcm');else compVoir(D.bqs)});
/* En tête de « Mes compétences » : les blocages actifs, le plus simple à débloquer d'abord (celui qui a le moins de prérequis) */
function bloqListe(){const A=bloqActifs(),K=Object.keys(A).sort((a,b)=>bAvant(a).length-bAvant(b).length||A[b].n-A[a].n);if(!K.length)return'';
  return`<section class="card cp-bq"><h3>Ce qui te bloque</h3><ul>${K.slice(0,3).map((k,i)=>{const {n,b}=A[k],suite=K.filter(x=>x!==k&&bAvant(x).includes(k));
    return`<li><p><b>${typo(esc(SAVI[k].n))}</b><br><span>${n>1?`Bloqué ${n} fois, la dernière `:'Bloqué '}${typo(esc(bloqQuand(b)+' : '+actNom(b.g,b.id)))}.${suite.length?` À débloquer avant « ${typo(esc(bMin(SAVI[suite[0]].n)))} ».`:''}</span></p>${bloqBt(bloqAutre(k,b),i?'':' primary')}</li>`}).join('')}</ul>${K.length>3?`<p class="empty">Et ${K.length-3} autre${K.length>4?'s':''}, à voir après ceux-là.</p>`:''}</section>`}
