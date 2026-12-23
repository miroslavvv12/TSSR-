/* ---------- Cartes mémoire (flashcards) ----------
   Recto : la question d'un QCM ; verso : la bonne réponse, l'explication et la source. « Je savais » / « Je ne savais pas »
   alimente la révision espacée (S.srs, « À revoir »), les erreurs (S.miss), l'objectif du jour et les séries de 10.
   Avec « tous niveaux », seuls les niveaux 0 à 3 sont proposés (les questions d'analyse se prêtent mal aux cartes). */
let fcCur=null,fcBack=false,fcLast=null;
function fcNew(){
  if(serDone('cartes')){serEnd('cartes','#fcCard','#fcEnd',k=>{const x=QUIZ.find(y=>qKey(y)===k);return x&&[x.q,x.o[0]]},fcNew);return}
  $('#fcEnd').hidden=true;$('#fcCard').hidden=false;serBar('cartes','#fcSer',true);
  const all=QUIZ.filter(x=>tOk(x)&&nivOk(x)&&(qNiv!=='all'||x.n<=3)),due=all.filter(isDue),pool0=due.length?due:all,pool=pool0.length>1?pool0.filter(x=>x!==fcLast):pool0;
  if(!pool.length){$('#fcFace').innerHTML='<span class="fq">Aucune carte pour ce choix de thème et de niveau.</span>';$('#fcAct').innerHTML='';return}
  fcCur=serPop('cartes',k=>QUIZ.find(y=>qKey(y)===k))||(due.length?pick(pool):qPick(pool));fcLast=fcCur;fcBack=false;
  if(!due.includes(fcCur)){S.qn++;S.qlast[qKey(fcCur)]=S.qn;save()}
  $('#fcEye').textContent=fcCur.t+(isHC(fcCur)?' · hors cours':'')+(isDue(fcCur)?' · à revoir':'');$('#fcLvl').innerHTML=lvlHTML(fcCur.n);fcDraw()}
function fcDraw(){const x=fcCur,F=$('#fcFace');F.classList.toggle('back',fcBack);F.classList.remove('flip');void F.offsetWidth;F.classList.add('flip');
  F.innerHTML=fcBack?`<span class="fq">${esc(x.q)}</span><span class="fa">${esc(x.o[0])}</span><span class="fe">${esc(x.e)}</span><span class="hintf">Source : ${esc(x.s)}</span>`
    :`<span class="fq">${esc(x.q)}</span><span class="hintf">Réfléchis à la réponse, puis touche la carte pour la retourner.</span>`;
  $('#fcAct').innerHTML=fcBack?`<button class="btn" id="fcNo">✗ Je ne savais pas</button><button class="btn primary" id="fcYes">✓ Je savais</button>`:`<button class="btn primary" id="fcFlip">Retourner la carte</button>`;
  if(fcBack){$('#fcNo').onclick=()=>fcAns(false);$('#fcYes').onclick=()=>fcAns(true)}else $('#fcFlip').onclick=fcFlip}
function fcFlip(){if(!fcCur||fcBack)return;fcBack=true;fcDraw()}
function fcAns(ok){if(!fcCur||!fcBack)return;const k=qKey(fcCur);S.miss[k]=ok?Math.max(0,(S.miss[k]||0)-1):(S.miss[k]||0)+1;srsMark(k,ok);
  if(!ok)S.qdue[k]=S.qn+Q_DELAI;else delete S.qdue[k];if(!ok&&fcCur)errAdd({k:'q',id:qKey(fcCur),r:null});tally('cartes',ok);serRec('cartes',ok,k);revCount();toastLite(ok?'Notée comme sue.':'Notée à revoir.');fcNew()}
function toastLite(t){if(typeof toast==='function')toast(t)}
$('#fcFace').onclick=()=>{fcBack?null:fcFlip()};

