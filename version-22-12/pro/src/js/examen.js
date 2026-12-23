function tiRender(){
  const ep=[['Bloc 1 · Support','2 h 15','30 min','30 min','3 h 15'],['Bloc 2 · Infrastructure','2 h 15','30 min','45 min','3 h 30'],['Bloc 3 · Maintien','1 h 45','30 min','45 min','3 h 00']];
  const lig=(ic,t,p,b)=>`<div class="plstep"><span class="mk">${svgI(ic)}</span><span class="tx"><b>${t}</b><span>${p}</span></span>${b||''}</div>`;
  $('#tiBody').innerHTML=LabUI.tete('Technicien supérieur systèmes et réseaux','Titre professionnel de niveau 5 (bac + 2), RNCP 42463. C\'est la nouvelle version du titre (arrêté du 16 juin 2026), pour les formations commencées à partir du 1<sup>er</sup> septembre 2026. Il compte 3 blocs de compétences. Chaque bloc peut être validé à part ; il faut les 3 pour avoir le titre.')
  +`<div class="tib">${TITRE.blocs.map((b,i)=>`<div class="card"><div class="bar"><span class="eyebrow">Bloc ${i+1}</span><span class="src">${b.code}</span></div><h3>${esc(b.n)}</h3>${meter(tStats(b.c.flatMap(c=>c.t)))}
    <div class="actions"><button class="btn mini primary" data-q="bc:${i}" data-m="qcm">QCM</button><button class="btn mini" data-q="bc:${i}" data-m="exam">Examen blanc</button><button class="btn mini" data-cb="${i+1}">Mises en situation</button></div></div>`).join('')}</div>
  <div class="card"><h3>Ce qui t'attend devant le jury</h3><div class="tij">
   ${lig('screen','Mise en situation professionnelle','Des tâches à réaliser sur des machines virtuelles. Tu notes ce que tu fais (traçabilité), puis tu le présentes à l\'oral au jury.','<button class="btn mini" data-tab="vm">Labs sur VM</button>')}
   ${lig('pen','Questionnaire professionnel','Des questions écrites. Dans chaque bloc, au moins une question porte sur une documentation technique en anglais.','<button class="btn mini" data-q="Anglais technique" data-m="qcm">Anglais technique</button>')}
   ${lig('mic','Entretien technique','Le jury te questionne sur ce que tu as fait.','<button class="btn mini" data-tab="quiz" data-qm2="oral">M\'entraîner</button>')}
   ${lig('folder','Entretien final (15 min)','Le jury échange avec toi sur ton parcours et ton dossier professionnel : des exemples réels de ton travail que tu as rédigés.','<button class="btn mini" data-tab="dp">Mon dossier</button>')}</div>
   <div class="tabw"><table class="tabl"><thead><tr><th>Durées annoncées</th><th>Mise en situation</th><th>Entretien technique</th><th>Questionnaire</th><th>Total</th></tr></thead><tbody>${ep.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
   <p class="src">7 h en tout pour le titre complet. Les horaires de ta session sont sur ta convocation : demande confirmation à ton centre de formation.</p></div>
  <h3 class="labh">Les compétences, bloc par bloc</h3>
  ${TITRE.blocs.map((b,i)=>`<details class="card pas"${i?'':' open'}><summary><span class="exn">${i+1}</span><span>${esc(b.n)}<small>${b.c.length} compétences</small></span></summary><div class="pasc tic">
    ${b.c.map(c=>{const k=TCOMP.indexOf(TCOMP.find(x=>x.n===c.n));return `<div class="ti-c"><h4>${esc(c.n)}</h4>
      ${meter(tStats(c.t))}${c.t.length?`<p class="src">Dans l'appli : ${c.t.map(esc).join(', ')}</p>`:''}${c.gap?`<p class="src">${esc(c.gap)}</p>`:''}
      <div class="actions">${c.t.length?`<button class="btn mini" data-q="cp:${k}" data-m="qcm">QCM</button>`:''}${c.go.map(([t,l])=>`<button class="btn mini" data-tab="${t}">${esc(l)}</button>`).join('')}</div></div>`}).join('')}</div></details>`).join('')}
  <p class="src">Sources : fiche <a href="https://www.francecompetences.fr/recherche/rncp/42463" target="_blank" rel="noopener">RNCP 42463 (France compétences)</a> · <a href="https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000054273839" target="_blank" rel="noopener">arrêté du 16 juin 2026 (Légifrance)</a>. La réussite affichée vient de ta dernière réponse à chaque question.</p>`;
  $$('#tiBody [data-cb]').forEach(b=>b.onclick=()=>{const C=casS();C.b=b.dataset.cb;C.cur=null;save();$('#navPages button[data-tab="cas"]').click()});
  $$('#tiBody [data-q]').forEach(b=>b.onclick=()=>goQuiz(b.dataset.q,b.dataset.m));
  $$('#tiBody [data-tab]').forEach(b=>b.onclick=()=>$(`#sideNav button[data-tab="${b.dataset.tab}"]`+(b.dataset.qm2?`[data-qm="${b.dataset.qm2}"]`:'')).click());
}
function dpRender(){const B=$('#dpBody'),plein=e=>DP_R.filter(([k],j)=>j<4&&(e[k]||'').trim()).length;
  if(dpCur){const e=S.dp.find(x=>x.id===dpCur);if(!e){dpCur=null;return dpRender()}
    B.innerHTML=`<div class="exob"><button class="btn mini" id="dpBack">${svgI('left')}Tous mes exemples</button><span class="empty" id="dpSaved">Enregistré automatiquement sur cet appareil.</span></div>
    <div class="card dpform"><span class="eyebrow">Bloc ${e.b+1} · ${esc(TITRE.blocs[e.b].n)}</span>
     <label><b>Titre de l'exemple</b><span>Ex. : « Mise en place d'un switch pour le service Compta »</span><input type="text" data-k="titre" value="${esc(e.titre||'')}"></label>
     <label><b>Bloc du titre</b><select data-k="b">${TITRE.blocs.map((b,i)=>`<option value="${i}" ${i===e.b?'selected':''}>Bloc ${i+1} · ${esc(b.n)}</option>`).join('')}</select></label>
     ${DP_R.map(([k,l,h])=>`<label><b>${esc(l)}</b><span>${esc(h)}</span><textarea class="oqin" data-k="${k}">${esc(e[k]||'')}</textarea></label>`).join('')}
     <div class="actions"><button class="btn primary" id="dpCopy">${svgI('copy')}Copier cet exemple</button><button class="btn" id="dpDel">Supprimer</button></div></div>`;
    $('#dpBack').onclick=()=>{dpCur=null;dpRender();vHaut()};
    $$('#dpBody [data-k]').forEach(f=>f.oninput=f.onchange=()=>{const k=f.dataset.k;e[k]=k==='b'?+f.value:f.value;e.d=new Date().toISOString().slice(0,10);save();if(k==='b')$('#dpBody .eyebrow').textContent=`Bloc ${e.b+1} · ${TITRE.blocs[e.b].n}`});
    $('#dpCopy').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(dpText(e));ok=true}catch(x){}toast(ok?'Copié : colle-le dans le modèle officiel de ton dossier.':'Copie impossible ici : sélectionne le texte à la main.')};
    let arm=false;$('#dpDel').onclick=()=>{if(!arm){arm=true;$('#dpDel').textContent='Confirmer la suppression';return}S.dp=S.dp.filter(x=>x!==e);save();dpCur=null;dpRender()};return}
  const ideas=dpIdeas();
  B.innerHTML=LabUI.tete('Mon dossier professionnel','Le dossier professionnel (DP) fait partie du titre : tu y décris des exemples réels de ton travail pour chaque bloc. Le jury le lit et en parle avec toi à l\'entretien final. Écris au « je » et appuie-toi sur tes propres réalisations (stage, entreprise).')
   +`<div class="tib">${TITRE.blocs.map((b,i)=>{const L=S.dp.filter(e=>e.b===i);return `<div class="card"><div class="bar"><span class="eyebrow">Bloc ${i+1}</span><span class="src">${b.code}</span></div><h3>${esc(b.n)}</h3>
     ${L.length?`<div class="dpl">${L.map(e=>`<button data-open="${e.id}"><b>${esc(e.titre||'(sans titre)')}</b><small>${plein(e)} rubrique${plein(e)>1?'s':''} sur 4${e.d?` · ${e.d.split('-').reverse().join('/')}`:''}</small></button>`).join('')}</div>`:'<p class="empty">Aucun exemple pour l\'instant.</p>'}
     <div class="actions"><button class="btn mini${L.length?'':' primary'}" data-new="${i}">${svgI('plus')}Nouvel exemple</button></div></div>`}).join('')}</div>
   <p class="empty">Chaque exemple suit les 5 rubriques du modèle officiel. Prépare-les ici, puis copie-les dans le modèle remis par ton centre de formation (vérifie avec lui la version à utiliser).</p>
   ${S.dp.length?`<div class="actions"><button class="btn" id="dpAll">${svgI('copy')}Copier tout mon dossier</button><button class="btn" id="dpDl">${svgI('dl')}Télécharger (.txt)</button></div>`:''}
   <div class="card"><h3>Des idées pour démarrer</h3>
    ${ideas.length?`<p>Tirées de ce que tu as réussi dans l'appli. <strong>Attention :</strong> le jury attend ton travail réel. Utilise-les pour t'aider à formuler, puis remplace par ton cas de stage ou d'entreprise.</p>
     <div class="dpi">${ideas.map((x,j)=>`<div><span>${esc(x.t)}<small>Bloc ${x.b+1}</small></span><button class="btn mini" data-idea="${j}">Partir de cette idée</button></div>`).join('')}</div>`
     :'<p class="empty">Réussis des labs Cisco ou Linux, ou des scénarios de dépannage : ils apparaîtront ici comme idées de départ.</p>'}</div>`;
  const mk=(b,o)=>{const e=Object.assign({id:'dp'+Date.now(),b,titre:'',taches:'',moyens:'',avec:'',contexte:'',infos:'',d:new Date().toISOString().slice(0,10)},o||{});S.dp.push(e);save();dpCur=e.id;dpRender();vHaut()};
  $$('#dpBody [data-new]').forEach(b=>b.onclick=()=>mk(+b.dataset.new));
  $$('#dpBody [data-open]').forEach(b=>b.onclick=()=>{dpCur=b.dataset.open;dpRender();vHaut()});
  $$('#dpBody [data-idea]').forEach(b=>b.onclick=()=>{const x=ideas[+b.dataset.idea];mk(x.b,{titre:x.t.replace(/^[^·]+· /,''),taches:'(À reformuler au « je » avec ton cas réel)\n'+x.taches,moyens:x.moyens})});
  const all=()=>S.dp.slice().sort((a,b)=>a.b-b.b).map(dpText).join('\n————————————\n\n');
  if($('#dpAll'))$('#dpAll').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(all());ok=true}catch(x){}toast(ok?'Tout est copié.':'Copie impossible ici : utilise « Télécharger ».')};
  if($('#dpDl'))$('#dpDl').onclick=async()=>{const st=await tssrDownload('dossier-professionnel-tssr.txt',all());if(st!=='saved')toast(tssrDlMsg(st,''))};
}
function exRender(){
  const B=$('#exBody'),E=S.exam,fr=v=>String(v).replace('.',','),quand=d=>{const x=new Date(d);return isNaN(x)?'':x.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})};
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
    <div class="q">${esc(x.q)}</div>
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
      <p class="empty">Pour les questions ouvertes, vérifie les points cochés dans la correction : la note se met à jour.</p>
      <div class="actions"><button class="btn primary" id="exNew">Nouvel examen</button><button class="btn" id="exVoir">Voir la correction${svgI('down')}</button></div></div>
    <div class="card"><h3>Par thème, du plus faible au plus fort</h3><div class="ths">${Object.entries(th).sort((a,b)=>a[1].p/a[1].m-b[1].p/b[1].m).map(([t,v])=>{const p=Math.round(100*v.p/v.m);return `<div class="jg"><span>${esc(t)}</span><span class="jt"><i style="width:${p}%"></i></span><span class="jv">${p} % <small>${fr(Math.round(v.p*10)/10)}/${v.m}</small></span></div>`}).join('')}</div></div>
    <div class="card" id="exCorr"><h3>Correction</h3>
    ${E.items.map((it,j)=>{const x=KQ.get(it.k);if(!x)return'';
      if(it.t==='q'){const ok=it.a===0;return`<article class="res"><div class="verdict ${ok?'ok':'ko'}">Question ${j+1} · ${ok?'juste':it.a==null?'sans réponse':'fausse'}</div><div class="rq">${esc(x.q)}</div>
        ${ok?'':`<p class="empty">Ta réponse : ${it.a==null?'aucune':esc(x.o[it.a])}${it.a?'. '+esc(x.x[it.a-1]||''):''}</p>`}<p>Bonne réponse : <strong>${esc(x.o[0])}</strong></p><p>${esc(x.e)}</p>${vfBox(x)}<p class="src">Source : ${esc(x.s)}</p>${repBtn(x)}</article>`}
      const r=exPoints(it);return`<article class="res" data-j="${j}"><div class="verdict ${r.p/r.max>=.6?'ok':'ko'}">Question ${j+1} (ouverte) · ${fr(Math.round(r.p*10)/10)} sur 3</div><div class="rq">${esc(x.q)}</div>
        <h4>Ta réponse</h4><p class="modele">${esc(it.a||'(aucune réponse)')}</p>
        <h4>Points attendus : coche ceux que tu as vraiment expliqués</h4>
        <ul class="ptl">${x.p.map(([lab],i)=>`<li><label><input type="checkbox" data-j="${j}" data-i="${i}" ${it.chk[i]?'checked':''}>${esc(lab)}</label></li>`).join('')}</ul>
        <h4>Réponse modèle</h4><p class="modele">${esc(x.r)}</p><p class="src">Source : ${esc(x.s)}</p>${repBtn(x)}</article>`}).join('')}</div>`;
  $$('#exBody .ptl input').forEach(c=>c.onchange=()=>{const it=E.items[+c.dataset.j];it.chk[+c.dataset.i]=c.checked;const y=vY();const n=exNote();if(S.exams[0])S.exams[0].note=n;save();exRender();vHaut(y)});
  $('#exVoir').onclick=()=>$('#exCorr').scrollIntoView({block:'start'});
  $('#exNew').onclick=()=>{E.closed=true;save();exRender();$('#exCard').scrollIntoView({block:'start'})};
}
function orRender(){const B=$('#orBody');clearInterval(orTimer);
  if(!OR){const nL=labsFaits().length,last=S.orals[0];
    B.innerHTML=LabUI.tete('Entretien technique','À l\'examen, après la mise en situation et le questionnaire, le jury t\'interroge à l\'oral (30 min par bloc) sur ce que tu as fait et sur tes connaissances.')
    +`<div class="exset"><div class="card"><h3>${OR_N} questions, 2 minutes chacune</h3><p>Réponds à voix haute, comme devant le jury. Ensuite, tu coches ce que tu as vraiment dit.</p>
    <h4>Questions sur</h4><div class="chips" id="orScope"><button class="chip" data-v="cours">Mes cours</button><button class="chip" data-v="all">Tout le TSSR</button>${TITRE.blocs.map((b,i)=>`<button class="chip" data-v="bc:${i}">Bloc ${i+1} · ${esc(b.court)}</button>`).join('')}</div>
    <p class="empty">${nL?`Il y aura aussi jusqu'à 2 questions sur tes labs (${nL} lab${nL>1?'s':''} commencé${nL>1?'s':''} ou réussi${nL>1?'s':''}).`:'Fais quelques labs Cisco ou Linux : le jury te demandera aussi de les raconter.'}</p>
    <div class="actions"><button class="btn primary gros" id="orGo">${svgI('mic')}Commencer l'entretien</button></div>
    ${last?`<p class="empty">Dernier entretien : ${last.p} % des points (${String(last.d).split('-').reverse().join('/')}).</p>`:''}</div>
    <div class="card"><h3>La méthode</h3><ol class="orm"><li>Reformule la question.</li><li>Réponds dans l'ordre : le contexte, ce que tu as fait, comment tu as vérifié.</li><li>Utilise le bon vocabulaire.</li><li>Si tu ne sais pas, dis-le et explique comment tu chercherais (documentation, commande de vérification).</li></ol></div></div>`;
    chips('orScope',orScope,v=>{orScope=S.pref.orScope=v;save()});$('#orGo').onclick=orStart;return}
  if(OR.i>=OR.items.length){const tot=OR.res.reduce((a,r)=>a+r.t,0),got=OR.res.reduce((a,r)=>a+r.n,0),pc=tot?Math.round(100*got/tot):0;
    if(!OR.saved){OR.saved=1;S.orals.unshift({d:new Date().toISOString().slice(0,10),p:pc});S.orals=S.orals.slice(0,10);save()}
    B.innerHTML=`<div class="card"><span class="eyebrow">Entretien terminé</span><p class="casnote">${pc}<small> %</small></p>
     <p>Tu as cité ${got} point${got>1?'s':''} attendu${got>1?'s':''} sur ${tot}.</p>
     <div class="ths">${OR.res.map(r=>`<div class="jg"><span>${esc(r.q)}</span><span class="jt"><i style="width:${r.t?Math.round(100*r.n/r.t):0}%"></i></span><span class="jv">${r.n} sur ${r.t}</span></div>`).join('')}</div>
     <div class="actions"><button class="btn primary" id="orAgain">Nouvel entretien</button><button class="btn" id="orBack">Changer les réglages</button></div></div>`;
    $('#orAgain').onclick=orStart;$('#orBack').onclick=()=>{OR=null;orRender()};return}
  const it=OR.items[OR.i],x=orItem(it);if(!x){OR.i++;orRender();return}
  const head=`<div class="bar"><span class="eyebrow">Question ${OR.i+1} sur ${OR.items.length} · ${esc(x.t)}</span>${OR.phase==='q'?'<span class="time" id="orClock">2:00</span>':''}</div><div class="q">${esc(x.q)}</div>`;
  if(OR.phase==='q'){OR.q0=OR.q0||Date.now();
    B.innerHTML=`<div class="card">${head}<p class="empty">Réponds à voix haute. Tu peux noter tes idées ici (facultatif).</p><textarea class="oqin" id="orNotes" placeholder="Mes notes…" aria-label="Mes notes">${esc(OR.notes)}</textarea>
     <div class="actions"><button class="btn primary" id="orDone">J'ai fini de répondre</button></div></div>`;
    $('#orNotes').oninput=e=>OR.notes=e.target.value;$('#orDone').onclick=()=>{OR.phase='c';orRender()};orTick();return}
  const t=nrm(OR.notes||'');
  B.innerHTML=`<div class="card">${head}<h4>Points attendus : coche ceux que tu as vraiment dits</h4>
   <ul class="ptl">${x.pts.map(([l,ks],i)=>`<li><label><input type="checkbox" ${ks.some(k=>t.includes(nk(k)))?'checked':''}>${esc(l)}</label></li>`).join('')}</ul>
   <h4>${it.k==='lab'?'Ce que le jury attend (tâches du lab et commandes)':'Réponse modèle'}</h4><p class="modele" style="white-space:pre-line">${esc(x.model)}</p>
   <p class="src">Source : ${esc(x.src)}</p>
   <div class="actions"><button class="btn primary" id="orNext">${OR.i+1<OR.items.length?'Question suivante'+svgI('right'):'Voir mon bilan'}</button></div></div>`;
  $('#orNext').onclick=()=>{dayCount();try{planCount('oral')}catch(e){}save();const c=$$('#orBody .ptl input');OR.res.push({q:x.q,n:c.filter(z=>z.checked).length,t:c.length});OR.i++;OR.phase='q';OR.q0=0;OR.notes='';orRender();vHaut()};
}
