/* ---------- Examen blanc ----------
   Questions tirées au hasard (réparties entre les thèmes), chronomètre, aucune correction avant la fin.
   QCM = 1 point ; question ouverte = 3 points × part des points attendus cochés. Note ramenée sur 20. */
const KQ=new Map([...QUIZ,...OUV].map(x=>[qKey(x),x]));
const EX_FMT={court:{n:20,o:2,min:30,lab:'20 QCM + 2 questions ouvertes · 30 min'},long:{n:40,o:4,min:60,lab:'40 QCM + 4 questions ouvertes · 60 min'}};
S.exams=S.exams||[];let exPref={fmt:'court',scope:'cours'},exTimer=null,exArm=false;
function exDraw(pool,n){const by={};for(const x of shuffle(pool))(by[x.t]=by[x.t]||[]).push(x);const ts=shuffle(Object.keys(by)),out=[];
  while(out.length<n&&ts.some(t=>by[t].length))for(const t of ts){if(by[t].length&&out.length<n)out.push(by[t].pop())}return shuffle(out)}
function exStart(){const F=EX_FMT[exPref.fmt],L=selThemes(exPref.scope),ok=x=>L?L.includes(x.t):exPref.scope==='all'||!isHC(x);
  const q=exDraw(QUIZ.filter(ok),F.n).map(x=>({k:qKey(x),t:'q',ord:shuffle([0,1,2,3]),a:null,f:false}));
  const o=exDraw(OUV.filter(ok),F.o).map(x=>({k:qKey(x),t:'o',a:'',f:false}));
  S.exam={start:Date.now(),min:F.min,fmt:exPref.fmt,scope:exPref.scope,items:[...q,...o],cur:0,done:false};save();exRender()}
const exLeft=()=>S.exam.start+S.exam.min*60000-Date.now();
const exMmss=ms=>{ms=Math.max(0,ms);const m=Math.floor(ms/60000),sec=Math.floor(ms/1000)%60;return String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0')};
function exTick(){clearInterval(exTimer);exTimer=setInterval(()=>{if(!Volet.vu('quiz:exam')||!S.exam||S.exam.done){clearInterval(exTimer);return}
  const l=exLeft(),t=$('#exTime');if(t){t.textContent=exMmss(l);t.classList.toggle('low',l<5*60000)}if(l<=0)exFinish(true)},1000)}
function exPoints(it){const x=KQ.get(it.k);if(it.t==='q')return{p:it.a===0?1:0,max:1};
  const t=nrm(it.a||''),got=it.chk||x.p.map(([,ks])=>!!(it.a||'').trim()&&ks.some(k=>t.includes(nk(k))));it.chk=got;return{p:3*got.filter(Boolean).length/x.p.length,max:3}}
function exFinish(auto){const E=S.exam;if(!E||E.done)return;clearInterval(exTimer);E.done=true;E.end=Date.now();E.auto=!!auto;
  for(const it of E.items){const x=KQ.get(it.k);if(!x)continue;const r=exPoints(it),ok=r.p/r.max>=.6,k=it.k;
    S.miss[k]=ok?Math.max(0,(S.miss[k]||0)-1):(S.miss[k]||0)+1;srsMark(k,ok);S.qlast[k]=++S.qn;tally(it.t==='q'?'quiz':'ouv',ok)}
  S.exams.unshift({d:new Date().toISOString().slice(0,10),note:exNote(),fmt:E.fmt,scope:E.scope});S.exams=S.exams.slice(0,10);save();revCount();exRender();$('#exCard').scrollIntoView({block:'start'})}
function exNote(){let p=0,m=0;for(const it of S.exam.items){if(!KQ.get(it.k))continue;const r=exPoints(it);p+=r.p;m+=r.max}return m?Math.round(40*p/m)/2:0}
function exRender(){
  const B=$('#exBody'),E=S.exam,fr=v=>esc(String(v)).replace('.',','),quand=d=>{const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})};
  const answered=i=>i.t==='q'?i.a!=null:!!(i.a||'').trim();
  if(!E||(E.done&&E.closed)){clearInterval(exTimer);
    B.innerHTML=LabUI.tete('Examen blanc','Comme le jour de l\'examen : des questions de tous les thèmes, un chronomètre et aucune correction avant la fin. À la fin : une note sur 20, le détail par thème et la correction complète.')
    +`<div class="exset"><div class="card"><h3>Durée</h3><div class="exchoice" id="exFmt">${Object.entries(EX_FMT).map(([k,v])=>`<button class="chip" data-v="${k}"><strong>${v.min} min</strong><span>${v.n} QCM et ${v.o} questions ouvertes</span></button>`).join('')}</div>
     <h3>Questions</h3><div class="exchoice" id="exScope"><button class="chip" data-v="cours"><strong>Mes cours</strong><span>Seulement les questions tirées de tes cours</span></button><button class="chip" data-v="all"><strong>Tout le TSSR</strong><span>Avec les questions hors cours</span></button>${TITRE.blocs.map((b,i)=>`<button class="chip" data-v="bc:${i}"><strong>Bloc ${i+1}</strong><span>${esc(b.n)}</span></button>`).join('')}</div>
     <div class="actions"><button class="btn primary gros" id="exGo">${svgI('timer')}Commencer l'examen</button></div></div>
    <div class="card"><h3>Mes derniers examens</h3>${S.exams.length?`<ul class="exh">${S.exams.slice(0,6).map(h=>`<li><b>${fr(h.note)}<small>/20</small></b><span>${h.scope==='all'?'Tout le TSSR':h.scope&&h.scope.startsWith('bc:')?'Bloc '+(+h.scope.slice(3)+1):'Mes cours'}<small>${[quand(h.d),EX_FMT[h.fmt]?EX_FMT[h.fmt].min+' min':''].filter(Boolean).join(' · ')}</small></span></li>`).join('')}</ul>`:'<p class="empty">Pas encore d\'examen passé. Ta note s\'affichera ici.</p>'}</div></div>`;
    chips('exFmt',exPref.fmt,v=>exPref.fmt=v);chips('exScope',exPref.scope,v=>exPref.scope=v);$('#exGo').onclick=exStart;return}
  if(!E.done&&exLeft()<=0){exFinish(true);return}
  if(!E.done){const it=E.items[E.cur],x=KQ.get(it.k),n=E.items.length,rep=E.items.filter(answered).length,nf=E.items.filter(i=>i.f).length;
    B.innerHTML=`<div class="exrun"><div class="card exclk"><div class="bar"><span class="time" id="exTime">${exMmss(exLeft())}</span><span class="empty">${rep} sur ${n} répondue${rep>1?'s':''}${nf?` · ${nf} marquée${nf>1?'s':''}`:''}</span></div><span class="track"><i style="width:${Math.round(100*rep/n)}%"></i></span></div>
    <div class="card exqz"><div class="bar"><span class="eyebrow">Question ${E.cur+1} sur ${n} · ${esc(x.t)}${isHC(x)?' · hors cours':''}${it.t==='o'?' · question ouverte':''}</span><span class="lvl">${lvlHTML(x.n)}</span></div>
    <div class="q">${typo(esc(x.q))}</div>${NS.pourQ(x.q)}
    ${it.t==='q'?`<div class="opts" id="exOpts">${it.ord.map((i,j)=>`<button class="opt" data-i="${i}" aria-pressed="${it.a===i}"><kbd class="k">${j+1}</kbd>${esc(x.o[i])}</button>`).join('')}</div>`
      :`<textarea class="oqin" id="exTxt" placeholder="Rédige ta réponse : définis, explique, donne un exemple…" aria-label="Ta réponse">${esc(it.a||'')}</textarea>`}
    <div class="exnav"><button class="btn" id="exPrev" ${E.cur?'':'disabled'}>${svgI('left')}Précédente</button><button class="btn" id="exFlag" aria-pressed="${!!it.f}">${svgI('flag')}${it.f?'Marquée pour revoir':'Marquer pour revoir'}</button><button class="btn ${E.cur<n-1?'primary':''}" id="exNext" ${E.cur<n-1?'':'disabled'}>Suivante${svgI('right')}</button></div></div>
    <div class="card exall"><details ${S.pref.exGrid===false?'':'open'}><summary>Toutes les questions</summary>
      <div class="grid" aria-label="Aller à une question">${E.items.map((i,j)=>`<button data-j="${j}" class="${answered(i)?'rep':''} ${j===E.cur?'cur':''} ${i.f?'flag':''}" aria-label="Question ${j+1}">${j+1}</button>`).join('')}</div>
      <p class="exlegend"><span><i class="rep"></i>répondue</span><span><i></i>sans réponse</span><span><i class="flag"></i>marquée</span></p></details>
      <p class="empty">${n-rep?`${n-rep} question${n-rep>1?'s':''} sans réponse.`:'Toutes les questions ont une réponse.'}${exArm?' Clique encore pour confirmer.':''}</p><button class="btn ${exArm||!(n-rep)?'primary':''}" id="exEnd">${exArm?'Confirmer : rendre ma copie':'Rendre ma copie'}</button></div></div>`;
    $$('#exOpts .opt').forEach(b=>b.onclick=()=>{it.a=+b.dataset.i;save();exRender()});
    const ta=$('#exTxt');if(ta)ta.oninput=()=>{it.a=ta.value;save()};
    const go=j=>{E.cur=Math.max(0,Math.min(n-1,j));exArm=false;save();exRender()};
    $('#exPrev').onclick=()=>go(E.cur-1);$('#exNext').onclick=()=>go(E.cur+1);$('#exFlag').onclick=()=>{it.f=!it.f;save();exRender()};
    $$('#exBody .grid button').forEach(b=>b.onclick=()=>go(+b.dataset.j));
    $('#exBody .exall details').ontoggle=e=>{S.pref.exGrid=e.target.open;save()};
    $('#exEnd').onclick=()=>{if(!exArm){exArm=true;exRender();return}exArm=false;exFinish(false)};
    exTick();return}
  // Résultats
  const th={};let qok=0,qn=0,op=0,om=0;
  for(const it of E.items){const x=KQ.get(it.k);if(!x)continue;const r=exPoints(it);const T=th[x.t]=th[x.t]||{p:0,m:0};T.p+=r.p;T.m+=r.max;if(it.t==='q'){qn++;if(r.p)qok++}else{op+=r.p;om+=r.max}}
  const note=exNote(),used=exMmss(Math.min(E.end-E.start,E.min*60000)),nbad=E.items.filter(i=>i.t==='q'&&i.a!==0).length;
  B.innerHTML=`<div class="card exres"><div class="exnote"><span class="eyebrow">Examen blanc ${E.auto?'· temps écoulé, copie rendue automatiquement':'· rendu en '+used}</span><p class="casnote"><span id="exNote">${fr(note)}</span><small>/20</small></p></div>
      <div class="stats"><div class="stat"><b>${qok}/${qn}</b><span>QCM justes</span></div><div class="stat"><b>${fr(Math.round(op*10)/10)}/${om}</b><span>points en questions ouvertes</span></div><div class="stat"><b>${nbad}</b><span>QCM à revoir</span></div></div>
      <p class="empty">Pour les questions ouvertes, vérifie les points cochés dans la correction : la note se met à jour.</p>
      <div class="actions"><button class="btn primary" id="exNew">Nouvel examen</button><button class="btn" id="exVoir">Voir la correction${svgI('down')}</button></div></div>
    <div class="card"><h3>Par thème, du plus faible au plus fort</h3><div class="ths">${Object.entries(th).sort((a,b)=>a[1].p/a[1].m-b[1].p/b[1].m).map(([t,v])=>{const p=Math.round(100*v.p/v.m);return `<div class="jg"><span>${esc(t)}</span><span class="jt"><i style="width:${p}%"></i></span><span class="jv">${p} % <small>${fr(Math.round(v.p*10)/10)}/${v.m}</small></span></div>`}).join('')}</div></div>
    <div class="card" id="exCorr"><h3>Correction</h3>
    ${E.items.map((it,j)=>{const x=KQ.get(it.k);if(!x)return'';
      if(it.t==='q'){const ok=it.a===0;return`<article class="res"><div class="verdict ${ok?'ok':'ko'}">Question ${j+1} · ${ok?'juste':it.a==null?'sans réponse':'fausse'}</div><div class="rq">${typo(esc(x.q))}</div>
        ${ok?'':`<p class="empty">Ta réponse : ${it.a==null?'aucune':esc(x.o[it.a])}${it.a?'. '+esc(x.x[it.a-1]||''):''}</p>`}<p>Bonne réponse : <strong>${typo(esc(x.o[0]))}</strong></p><p>${typo(esc(x.e))}</p>${vfBox(x)}<p class="src">Source : ${esc(x.s)}</p>${repBtn(x)}</article>`}
      const r=exPoints(it);return`<article class="res" data-j="${j}"><div class="verdict ${r.p/r.max>=.6?'ok':'ko'}">Question ${j+1} (ouverte) · ${fr(Math.round(r.p*10)/10)} sur 3</div><div class="rq">${typo(esc(x.q))}</div>
        <h4>Ta réponse</h4><p class="modele">${typo(esc(it.a||'(aucune réponse)'))}</p>
        <h4>Points attendus : coche ceux que tu as vraiment expliqués</h4>
        <ul class="ptl">${x.p.map(([lab],i)=>`<li><label><input type="checkbox" data-j="${j}" data-i="${i}" ${it.chk[i]?'checked':''}>${esc(lab)}</label></li>`).join('')}</ul>
        <h4>Réponse modèle</h4><p class="modele">${typo(esc(x.r))}</p><p class="src">Source : ${esc(x.s)}</p>${repBtn(x)}</article>`}).join('')}</div>`;
  $$('#exBody .ptl input').forEach(c=>c.onchange=()=>{const it=E.items[+c.dataset.j];it.chk[+c.dataset.i]=c.checked;const y=vY();const n=exNote();if(S.exams[0])S.exams[0].note=n;save();exRender();vHaut(y)});
  $('#exVoir').onclick=()=>$('#exCorr').scrollIntoView({block:'start'});
  $('#exNew').onclick=()=>{E.closed=true;save();exRender();$('#exCard').scrollIntoView({block:'start'})};
}
