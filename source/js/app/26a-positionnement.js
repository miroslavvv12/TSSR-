/* ---------- Test de positionnement (facultatif) : ne pas refaire ce qui est déjà su ----------
   On choisit les étapes qu'on pense connaître. Pour chaque leçon pas encore validée : POJ réponses justes la valident, avant POF fausses (« Je ne sais pas » compte faux). Cinq questions au plus, les plus difficiles d'abord.
   Au hasard, une leçon passe 1 à 2 fois sur 100. Les corrections n'arrivent qu'à la fin.
   Une leçon validée ainsi (r.po = jour) prouve « Notions », comme le test de la leçon, et pas plus : un QCM ne montre pas qu'on sait faire. Ses exercices de mémoire tombent, et une seule pratique sans aide par savoir-faire suffit pour la terminer (poReste).
   Une leçon ratée ne note rien : elle n'a pas encore été apprise. Ni carnet d'erreurs, ni révision, ni blocage. Elle peut être retestée après POT jours, pour ne pas mesurer la mémoire des questions.
   Quand toutes les leçons d'une étape sont validées ainsi, le test de fin d'étape l'est aussi : il pose les mêmes questions. Sa mission reste à faire.
   S.po = {v: page ouverte, L: [leçons], i: leçon en cours, q: [questions], a: [réponses : 0 juste, 1 à 3 fausse, -1 ne sait pas], s: tirage, R: {leçon: {q, a, ok}}, fin, t: {leçon: jour du dernier essai}} */
const POJ=4,POF=2,POT=7;
const poS=()=>S.po=S.po||{t:{}};
const poLibre=E=>parcAll().filter(o=>o.E===E&&!o.proj&&!parcSt(o).ok&&!(poS().t[o.id]>today()-POT));
const poCours=()=>!!(S.po&&S.po.L&&!S.po.fin);
const poPlur=(n,s,p)=>`${n} ${n>1?p:s}`;
/* ---- Ce qu'il reste à pratiquer dans une leçon validée au positionnement ---- */
const poAct=k=>{const [m,a]=k.split(':');return m==='sr'?['jeux','sr']:(REF.activites[m]||{})[a]?[m,a]:null};
const poPreuves=(g,id)=>g==='cisco'||g==='linux'?((parcJson(PROG.nom(g)).labs||{})[id]||{}).pr:g==='ws'?(parcJson(PROG.nom('winsrv')).pr||{})[id]:S.pr[g+':'+id];
const poSeul=a=>(poPreuves(...a)||[]).some(p=>p.h===0&&p.m!==2);
/* Par savoir-faire de la leçon : rien si une de ses pratiques est réussie sans aide, ou si toutes sont faites ; sinon la première qui reste */
function poReste(o){const P=parcPr(o),R=[];(REF.activites.parc[o.id]||[]).forEach(s=>{const C=P.filter(k=>savDe(...poAct(k)).some(x=>x.id===s)),r=C.filter(k=>!pracInfo(o,k).ok);if(r.length&&!C.some(k=>poSeul(poAct(k)))&&!R.includes(r[0]))R.push(r[0])});return R}
/* ---- Le test ---- */
function poLecon(){const P=S.po,o=parcGet(P.L[P.i]),n=x=>{const z=x[0]==='z'&&QUIZ.find(y=>qKey(y)===x.slice(2));return z?z.n:1};
  P.q=[...new Set(parcPool(o))].map(x=>[Math.random()*2-n(x),x]).sort((a,b)=>a[0]-b[0]).slice(0,POJ+POF-1).map(x=>x[1]);P.a=[];P.s=rnd(1,9999)}
function poDebut(E){const P=poS();Object.assign(P,{v:1,L:PARC.filter(x=>E.includes(x.n)).flatMap(poLibre).map(o=>o.id),i:0,R:{},fin:0});if(!P.L.length)return;poLecon();save()}
function poRep(z){const P=S.po,o=parcGet(P.L[P.i]);P.a.push(z);const j=P.a.filter(x=>x===0).length,f=P.a.length-j;
  if(j>=POJ||f>=POF){P.R[o.id]={q:P.q.slice(0,P.a.length),a:P.a,ok:j>=POJ};P.t[o.id]=today();if(j>=POJ){const r=parcRow(o.id);if(!r.ok)r.ok=r.po=today();poEtape(o.E)}
    P.i++;if(P.i<P.L.length)poLecon();else poFin()}
  save()}
function poEtape(E){const A=parcAll().filter(o=>o.E===E),p=A.find(o=>o.proj),r=p&&parcRow(p.id);if(p&&!r.ok&&A.every(o=>o.proj||parcRow(o.id).po))r.ok=r.po=today()}
/* Fini, ou arrêté avant la fin : les leçons terminées comptent, celle en cours non. La séance du jour est refaite tout de suite. */
function poFin(){S.po.fin=1;delete S.po.q;poSeance()}
function poSeance(){const P=S.plan;if(P&&P.d===today()&&P.v===4){P.vu=[];P.done=false;planSet(P,parcNext())}save();planCheck()}
/* « La refaire quand même » : la leçon redevient à faire, et le test de fin d'étape avec elle */
function poAnnule(id){const o=parcGet(id),p=parcAll().find(x=>x.E===o.E&&x.proj);[o,p].forEach(x=>{const r=x&&parcRow(x.id);if(r&&r.po){delete r.ok;delete r.po}});S.po.R[id].non=1;poSeance()}
function poOuvre(){const P=poS();if(P.fin||!P.L){delete P.L;P.fin=0}P.v=1;S.parc.cur=null;save();if(S.pref.tab==='parc')parcRender();else navBtn('parc').click();vHaut()}
const poPeut=()=>PARC.some(E=>poLibre(E).length);
/* La ligne de « Mon parcours » qui y mène */
const poLien=()=>poCours()?`<div class="po-l"><p>Test de positionnement en cours : ${S.po.i} leçon${S.po.i>1?'s':''} sur ${S.po.L.length}.</p><button class="btn" data-po>Reprendre le test</button></div>`
  :poPeut()?`<div class="po-l"><p>Tu connais déjà une partie du programme ? Un test facultatif valide les leçons que tu sais, pour ne pas les refaire.</p><button class="btn" data-po>Test de positionnement</button></div>`:'';
/* Une mise à jour de l'appli a pu retirer une leçon ou une question du test en cours */
function poSain(){const P=S.po;if(!P.L)return;if(P.fin){P.L=P.L.filter(parcGet);return}const o=parcGet(P.L[P.i]);if(!o||!P.q||!P.q[P.a.length]||!parcQ(o,P.q[P.a.length])){P.L=P.L.filter((id,i)=>i<P.i||parcGet(id));if(P.i<P.L.length)poLecon();else poFin();save()}}
function poRender(B){poSain();const P=S.po,sort=()=>{P.v=0;save();parcRender();vHaut()},
    tete=(t,s)=>`<header class="le-h"><nav class="le-fil" aria-label="Fil d'Ariane"><button class="link" id="poBack">Parcours</button><span aria-hidden="true">/</span><span>Test de positionnement</span></nav><div class="le-t"><h2 class="ptitle" id="poT" tabindex="-1">${t}</h2>${s?`<span class="le-n">${s}</span>`:''}</div></header>`;
  if(!P.L){const D=PARC.map(E=>({E,L:poLibre(E)})).filter(x=>x.L.length),min=n=>Math.max(1,Math.round(n*1.8));
    B.innerHTML=`${tete('Quelles étapes penses-tu déjà connaître ?')}<div class="card po"><p>Pour chaque leçon, ${POJ} réponses justes suffisent. À la ${POF}<sup>e</sup> erreur, on passe à la leçon suivante. Si tu ne sais pas, dis-le : deviner te ferait sauter une leçon utile.</p>
      <p>Une leçon validée ici ne te sera plus proposée. Ses exercices pratiques restent à faire, car des questions ne prouvent pas que tu sais faire : une réussite sans aide suffira.</p>
      ${D.length?`<fieldset class="po-e"><legend>Étapes à tester</legend>${D.map(({E,L})=>`<label><input type="checkbox" value="${E.n}"><span><b>${E.n}. ${typo(esc(E.t))}</b><small>${poPlur(L.length,'leçon','leçons')}, environ ${minTxt(min(L.length))}</small></span></label>`).join('')}</fieldset>
      <div class="actions"><button class="btn primary" id="poGo" disabled>Commencer</button><span class="empty" id="poN">Choisis au moins une étape.</span></div>`:`<p>Aucune leçon à tester pour l'instant. Une leçon ratée ici peut être retestée ${POT} jours plus tard.</p>`}</div>`;
    const C=()=>[...B.querySelectorAll('.po-e input:checked')].map(e=>+e.value);
    B.querySelectorAll('.po-e input').forEach(e=>e.onchange=()=>{const n=C().reduce((a,x)=>a+D.find(d=>d.E.n===x).L.length,0);$('#poGo').disabled=!n;$('#poN').textContent=n?`${poPlur(n,'leçon','leçons')}, environ ${minTxt(min(n))}. Tu peux t'arrêter et reprendre.`:'Choisis au moins une étape.'});
    if($('#poGo'))$('#poGo').onclick=()=>{poDebut(C());parcRender();vHaut();$('#poT').focus({preventScroll:true})}}
  else if(!P.fin){const o=parcGet(P.L[P.i]),q=parcQ(o,P.q[P.a.length]),j=P.a.filter(x=>x===0).length;
    B.innerHTML=`${tete(typo(esc(o.x.t)),`Leçon ${P.i+1} sur ${P.L.length}`)}<div class="card po"><div class="serbar"><span class="track" aria-hidden="true"><i style="width:${Math.round(100*P.i/P.L.length)}%"></i></span><span>${j} juste${j>1?'s':''} sur ${POJ}</span></div>
      <p class="casqt">${pf(q.q)}</p><div class="casops">${pOrd(P.s+P.a.length*31,q.o.length).map(z=>`<button class="opt casop" data-z="${z}"><span>${pf(q.o[z])}</span></button>`).join('')}</div>
      <div class="actions"><button class="btn" data-z="-1">Je ne sais pas</button><button class="link" id="poStop">Arrêter le test ici</button></div><p class="empty">Les corrections sont à la fin.</p></div>`;
    /* Un double-clic ne doit pas répondre aussi à la question suivante */
    B.querySelectorAll('[data-z]').forEach(b=>b.onclick=e=>{if(e.detail>1)return;poRep(+b.dataset.z);parcRender();vHaut();$('#poT').focus({preventScroll:true})});
    $('#poStop').onclick=()=>{poFin();parcRender();vHaut();$('#poT').focus({preventScroll:true})}}
  else{const F=P.L.filter(id=>P.R[id]),ok=F.filter(id=>P.R[id].ok&&!P.R[id].non),E=[...new Set(F.map(id=>parcGet(id).E))],faux=F.map(id=>[parcGet(id),P.R[id].q.map((x,i)=>[x,P.R[id].a[i]]).filter(x=>x[1]!==0)]).filter(x=>x[1].length),nf=faux.reduce((a,x)=>a+x[1].length,0);
    B.innerHTML=`${tete(F.length?`${poPlur(ok.length,'leçon validée','leçons validées')} sur ${F.length}`:'Aucune leçon testée jusqu\'au bout')}<div class="card po">
      ${ok.length?`<p>${ok.length>1?'Ces leçons ne te seront plus proposées. Leur niveau est':'Cette leçon ne te sera plus proposée. Son niveau est'} « Notions ». Quand ton parcours y arrivera, tu iras droit à l\'exercice pratique.</p>`:F.length?'<p>Rien n\'est noté contre toi : tu apprendras ces leçons dans l\'ordre du parcours.</p>':''}
      ${E.map(e=>`<h3>${e.n}. ${typo(esc(e.t))}</h3><ul class="po-r">${F.filter(id=>parcGet(id).E===e).map(id=>{const R=P.R[id],n=R.a.filter(x=>x===0).length,v=R.ok&&!R.non;return`<li class="${v?'ok':''}">${svgI(v?'check':'book')}<span><b>${typo(esc(parcGet(id).x.t))}</b><small>${v?'Validée':R.non?'À refaire, comme demandé':'À apprendre'}, ${poPlur(n,'juste','justes')} sur ${R.a.length}</small></span>${v?`<button class="link" data-non="${id}">La refaire quand même</button>`:''}</li>`}).join('')}</ul>`).join('')}
      <div class="actions"><button class="btn primary" id="poPlan">Voir ma séance du jour</button><button class="btn" id="poRet">Retour au parcours</button></div></div>
      ${nf?`<details class="card po-c"><summary><b>Corrections</b> <span class="empty">${poPlur(nf,'question','questions')}</span></summary>${faux.map(([o,L])=>`<h3>${typo(esc(o.x.t))}</h3>${L.map(([x,a])=>{const q=parcQ(o,x);return q?`<div class="pq"><p class="casqt">${pf(q.q)}</p><p>${a>0?`Ta réponse : ${pf(q.o[a])}`:'Tu as répondu « Je ne sais pas ».'}${a>0&&q.why&&q.why[a-1]?`<br>${pf(q.why[a-1])}`:''}</p><p><b>Bonne réponse : ${pf(q.o[0])}</b><br>${pf(q.x||'')}</p></div>`:''}).join('')}`).join('')}</details>`:''}`;
    B.querySelectorAll('[data-non]').forEach(b=>b.onclick=()=>{const y=vY();poAnnule(b.dataset.non);parcRender();vHaut(y)});
    $('#poPlan').onclick=()=>{P.v=0;save();navBtn('plan').click()};$('#poRet').onclick=sort}
  $('#poBack').onclick=sort}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-po]'))poOuvre()});
