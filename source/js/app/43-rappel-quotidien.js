/* ---------- Rappel quotidien : fichier calendrier (.ics) avec répétition et alerte ---------- */
function icsMake(time,days){const [h,m]=time.split(':').map(Number),d=new Date();d.setHours(h||18,m||0,0,0);if(d<new Date())d.setDate(d.getDate()+1);
  const p=n=>String(n).padStart(2,'0'),loc=x=>`${x.getFullYear()}${p(x.getMonth()+1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`,n=new Date();
  const utc=`${n.getUTCFullYear()}${p(n.getUTCMonth()+1)}${p(n.getUTCDate())}T${p(n.getUTCHours())}${p(n.getUTCMinutes())}${p(n.getUTCSeconds())}Z`;
  const url=location.protocol==='https:'?location.origin+location.pathname:'https://miroslavvv12.github.io/TSSR-/entrainement.html';
  const fold=l=>{const o=[];let r=l;while(r.length>60){o.push(r.slice(0,60));r=r.slice(60)}o.push(r);return o.join('\r\n ')};
  return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TSSR//Entrainement//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:tssr-seance-'+Date.now()+'@entrainement-tssr','DTSTAMP:'+utc,'DTSTART:'+loc(d),'DURATION:PT30M',
    'RRULE:'+(days==='sem'?'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR':'FREQ=DAILY'),'SUMMARY:Séance TSSR','DESCRIPTION:Ouvre ton appli Entraînement TSSR : la séance du jour est prête. '+url,'URL:'+url,
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Séance TSSR','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].map(fold).join('\r\n')+'\r\n'}
function remCard(){const t=S.pref.remT||'18:30',dd=S.pref.remD||'tous';
  return `<div class="card"><span class="eyebrow">${svgI('bell')}Rappel dans mon calendrier</span>
   <div class="bar" style="justify-content:flex-start"><label class="lig">Heure <input type="time" id="remT" value="${t}" class="sein"></label><div class="chips" id="remD"><button class="chip" data-v="tous">Tous les jours</button><button class="chip" data-v="sem">Du lundi au vendredi</button></div></div>
   <div class="actions"><button class="btn" id="remGo">Créer le rappel</button></div>
   <p class="empty" id="remMsg">L'appli crée un petit fichier calendrier (.ics) : ouvre-le et accepte l'ajout.</p></div>`}
function remBind(){chips('remD',S.pref.remD||'tous',v=>{S.pref.remD=v;save()});$('#remT').onchange=e=>{S.pref.remT=e.target.value;save()};
  $('#remGo').onclick=async()=>{const t=$('#remT').value||'18:30';S.pref.remT=t;save();const ics=icsMake(t,S.pref.remD||'tous');
    const st=await tssrDownload('rappel-seance-tssr.ics',ics,'text/calendar;charset=utf-8');
    if(st!=='saved'){$('#remMsg').textContent=tssrDlMsg(st,'');return}
    $('#remMsg').textContent=`Fichier créé : séance à ${t}, ${S.pref.remD==='sem'?'du lundi au vendredi':'tous les jours'}. Ouvre-le, puis clique sur « Enregistrer » dans Outlook ou ton agenda.`}}
function planRender(){const P=plan(),{L,n}=planCheck(),min=L.filter(x=>!x.ok).reduce((a,x)=>a+x.min,0),nx=L.find(x=>!x.ok),D=planDur(),fini=n===L.length,o=P.les&&!L.att&&parcGet(P.les),log=(S.planLog||[]).slice(0,14),A=parcAll();
  const PARTS={1:'Échauffement',2:'Apprendre',3:'Pratiquer',4:'Valider',5:'Entretenir',6:'Reprendre'};
  const step=(x,t)=>`<div class="plstep${x.ok?' ok':x===nx?' nx':''}"><span class="hr">${t}</span><span class="mk" aria-hidden="true">${svgI(x.ok?'check':x.ic)}</span><span class="tx"><b>${typo(esc(x.t))}${x.ok?'<span class="sr-only"> (fait)</span>':''}</b><span>${esc(x.sub)}${x.cnt?` ${x.cnt}.`:''}</span></span><span class="mn">${x.min} min</span>${x.ok?'':`<button class="btn${x===nx?' primary':''}" data-pg="${esc(x.k)}">${x===nx?'Commencer':'Ouvrir'}</button>`}</div>`;
  /* Heures prévues : on part de maintenant pour ce qui reste à faire */
  let t=Date.now(),cum=0,pz=false,oid=P.les,last='',body='';const hm=()=>new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  for(const x of L){if(D===120&&!pz&&cum>=40){pz=true;const fait=L.slice(L.indexOf(x)).every(y=>y.ok);body+=`<div class="plstep pz"><span class="hr">${x.ok||fait?'':hm()}</span><span class="mk" aria-hidden="true">${svgI('cup')}</span><span class="tx"><b>Pause</b><span>Lève-toi, bois de l'eau, regarde au loin.</span></span><span class="mn">5 min</span></div>`;if(!x.ok)t+=3e5}
    if(x.oid&&x.oid!==oid){oid=x.oid;last='';body+=`<h3 class="plnext">Ensuite : ${esc(parcGet(oid).x.t)}</h3>`}if(x.part!==last){body+=`<div class="plpart">${esc(PARTS[x.part])}</div>`;last=x.part}
    body+=step(x,x.ok?'':hm());cum+=x.min;if(!x.ok)t+=x.min*6e4}
  const tmOn=S.tm&&!S.tm.end,nom={120:'2 h',60:'1 h',30:'30 min'}[D],more=fini&&(!P.les||parcNext());
  $('#plBody').innerHTML=`<div class="plgrid"><div class="card plcard"><div class="plt"><div><span class="eyebrow">Séance du jour</span><h2 class="ptitle">${typo(esc(L.ti))}</h2>${o?`<p class="empty">Leçon ${A.findIndex(x=>x.id===o.id)+1} sur ${A.length}, étape ${o.E.n} : ${esc(o.E.t)}</p>`:''}<p class="ac-pq">${typo(esc(L.pq))}</p></div>
      <div class="hodur"><span class="empty" id="plDurL">Aujourd'hui, j'ai</span><div class="seg" id="plDur" role="group" aria-labelledby="plDurL">${[['120','2 h'],['60','1 h'],['30','30 min']].map(([v,t])=>`<button data-v="${v}" aria-pressed="${v===String(D)}">${t}</button>`).join('')}</div></div></div>
     <div class="serbar"><span class="track" aria-hidden="true"><i style="width:${Math.round(100*n/L.length)}%"></i></span><span>${n} sur ${L.length}</span></div>
     <div class="plsteps">${body}</div>
     <p class="empty">${fini?'Séance terminée. La suivante sera prête demain.':`Encore ${minTxt(min)} environ, fin vers ${hm()}. Si tu t'arrêtes avant, tu reprendras ici.`}${L.rest?` ${L.rest} exercice${L.rest>1?'s':''} de cette leçon reste${L.rest>1?'nt':''} pour une prochaine séance.`:''}${L.att?` La leçon « ${typo(esc(L.att))} » attend la prochaine séance : le temps d'aujourd'hui va à ce qui bloque la suite ou se perd.`:''}</p>
     ${more?'<div class="actions"><button class="btn" id="plMore">Continuer avec la suite</button></div>':''}</div>
    <div class="plcol"><div class="card"><span class="eyebrow">${svgI('timer')}Minuteur</span><p>${tmOn?'Il tourne : le temps restant s\'affiche en bas de l\'écran.':`Il compte ${nom} et te prévient pour la pause et la fin.`}</p><div class="actions"><button class="btn" id="plTm"${tmOn?' disabled':''}>${tmOn?'Minuteur en cours':`Lancer (${nom})`}</button></div></div>
     ${log.length?`<div class="card"><span class="eyebrow">${svgI('cal')}Mes dernières séances</span><ul class="plhist">${log.slice(0,8).map(h=>`<li class="${h.done?'ok':''}">${svgI(h.done?'check':'clock')}<span>${esc(h.theme)}</span><small>${new Date(h.d*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})}</small></li>`).join('')}</ul></div>`:''}${remCard()}</div></div>`;
  remBind();
  $$('#plDur button').forEach(b=>b.onclick=()=>{S.pref.planDur=b.dataset.v;save();planRender()});
  $('#plTm').onclick=()=>{if(!(S.tm&&!S.tm.end))tmStart(planDur());planRender()};
  $$('#plBody [data-pg]').forEach(b=>b.onclick=()=>planGo(b.dataset.pg));
  if($('#plMore'))$('#plMore').onclick=()=>{planMore();planRender();vHaut()}}
function qRefresh(){qFiltSum();qMode==='ouv'?oqNew():qMode==='exam'?exRender():qMode==='fiche'?fiRender():qMode==='bilan'?(bilan(),bilanTop()):qMode==='oral'?orRender():qMode==='cartes'?fcNew():qNew()}
function qFiltSum(){const th=qTheme==='all'?'Tout le TSSR':qTheme==='cours'?'Mes cours seulement':selName(qTheme);$('#qFiltSum').textContent=th+' · '+(qNiv==='all'?'tous niveaux':'niveau '+qNiv)}
function setQMode(v){if(v===qMode)return;qMode=S.pref.qMode=v;save();qApply();navMark()}
/* QCM, cartes, questions ouvertes et révisions partagent la section #quiz ; fiches, examen, entretien et bilan ont la leur. */
const QZ=['qcm','cartes','ouv','rev'];
function qApply(){revCount();if(QZ.includes(qMode)||!qApply.fait){qApply.fait=1;const m=QZ.includes(qMode)?qMode:'qcm',fc=m==='cartes',o=m==='ouv',rv=m==='rev';$('#qFiltres').hidden=rv;$('#qEnd').hidden=true;$('#oqEnd').hidden=true;$('#fcEnd').hidden=true;$('#fcCard').hidden=!fc;$('#qcmCard').hidden=o||fc;$('#qCount').hidden=o||fc;$('#quiz>.kb').hidden=o||fc;$('#oqCard').hidden=!o;$('#oqCount').hidden=!o;
  $$('#quiz [data-score="quiz"]').forEach(e=>e.hidden=o);$$('#quiz [data-score="ouv"]').forEach(e=>e.hidden=!o)}qRefresh()}
$('#qGive').onclick=()=>qAnswer(null);
renderScore('quiz');renderScore('ouv');
qApply();

[['qFb','qNext'],['oqFb','oqNext'],['cmdFb','cmdNext'],['pFb','pNext']].forEach(([f,n])=>{const fb=$('#'+f);
  new MutationObserver(()=>{if(fb.hidden)return;
    const smooth=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(()=>$('#'+n).scrollIntoView({block:'nearest',behavior:smooth?'smooth':'auto'}))})
  .observe(fb,{attributes:true,attributeFilter:['hidden']})});

document.addEventListener('keydown',ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
  const t=ev.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&t.type!=='checkbox')return;
  if(t&&t.closest&&t.closest('.serend'))return;
  if(S.pref.tab==='quiz'&&!$('#qEnd').hidden)return;
  if(t&&(t.id==='qNext'||t.id==='pNext'||t.id==='oqNext')&&(ev.key==='Enter'||ev.key===' '))return; // ce bouton réagit déjà tout seul
  const go=b=>{if(b&&!b.hidden&&!b.disabled){ev.preventDefault();b.click()}};
  if(S.pref.tab==='quiz'&&qMode==='exam'){
    if(/^[1-4]$/.test(ev.key))go($$('#exOpts .opt')[+ev.key-1]);
    else if(ev.key==='ArrowRight')go($('#exNext'));else if(ev.key==='ArrowLeft')go($('#exPrev'));
  }else if(S.pref.tab==='quiz'&&qMode==='ouv'){
    if((ev.key==='Enter'||ev.key===' ')&&oqDone)go($('#oqNext'));
  }else if(S.pref.tab==='quiz'&&qMode==='cartes'){
    if(!$('#fcEnd').hidden)return;
    if((ev.key===' '||ev.key==='Enter')&&!fcBack)go($('#fcFlip'));
    else if(ev.key==='1'&&fcBack)go($('#fcNo'));else if(ev.key==='2'&&fcBack)go($('#fcYes'));
  }else if(S.pref.tab==='quiz'&&(qMode==='qcm'||qMode==='rev')){
    if(/^[1-4]$/.test(ev.key)&&!qDone)go($$('#qOpts .opt')[+ev.key-1]);
    else if((ev.key==='Enter'||ev.key===' ')&&qDone)go($('#qNext'));
    else if(ev.key==='0'&&!qDone)go($('#qGive'));
    else if((ev.key==='i'||ev.key==='I')&&!qDone)go($('#qHint'));
  }else if(S.pref.tab==='ports'){
    if(/^[1-4]$/.test(ev.key)&&!pDone&&pCur&&pCur.type==='qcm')go($$('#pBody .opt')[+ev.key-1]);
    else if((ev.key==='Enter'||ev.key===' ')&&pDone)go($('#pNext'));
    else if(ev.key==='0'&&!pDone)go($('#pGive'));
  }
});

