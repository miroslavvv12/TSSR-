/* ---------- Mon bilan ----------
   S.act = {jour : réponses de ce jour}, noté par dayCount(). Les séances d'avant cette mesure viennent de S.planLog. */
const labsFaitsK=k=>{const L=parcJson(k).labs||{};return Object.keys(L).filter(i=>L[i]&&L[i].done)};
function pratBilan(){const R=[],nl=parcJson('tssr-netlab').ex||{},ws=parcJson('tssr-winsrv').done||{},cas=casS().r,add=(k,ok,n)=>{if(n)R.push({k,ok,n})};
  if(typeof NetExos!=='undefined')add('netlab',NetExos.E.filter(e=>(nl[e.id]||{}).done).length,NetExos.E.length);
  if(typeof CiscoLabs!=='undefined'){const L=CiscoLabs.LABS.filter(l=>l.tasks.length),d=labsFaitsK('tssr-cisco');add('cisco',L.filter(l=>d.includes(l.id)).length,L.length)}
  if(typeof WsMis!=='undefined'){const L=WsMis.L.filter(m=>m.T.length);add('winsrv',L.filter(m=>ws[m.id]).length,L.length)}
  if(typeof LinuxLabs!=='undefined'){const L=LinuxLabs.LABS.filter(l=>l.tasks.length),d=labsFaitsK('tssr-linux');add('linux',L.filter(l=>d.includes(l.id)).length,L.length)}
  if(typeof VMLABS!=='undefined')add('vm',VMLABS.filter(l=>((S.vm||{})[l.id]||{}).done).length,VMLABS.length);
  add('dep',DEP.filter(s=>S.depBest[s.id]!=null).length,DEP.length);add('cas',TssrCas.filter(x=>((cas[x.id]||{}).n||[]).length).length,TssrCas.length);return R}
/* Une ligne : nom, jauge, valeur. La jauge et son fond sont de la même couleur ; le texte reste à l'encre. */
const jauge=(nom,p,val,o)=>{o=o||{};return `<${o.at?'button':'div'} class="jg" ${o.at||''}><span class="jn">${nom}</span><span class="jt"><i style="width:${p||0}%"></i></span><span class="jv">${val}</span></${o.at?'button':'div'}>`};
function bilanTop(){const sc=S.score.quiz,ex=(S.exams||[])[0],A=parcAll(),done=A.filter(o=>parcSt(o).ok).length,st=dstreak(),nx=parcNext(),fr=n=>n.toLocaleString('fr-FR');
  const seen=QUIZ.filter(x=>S.qlast[qKey(x)]!=null).length,PR=pratBilan(),fait=PR.reduce((a,x)=>a+x.ok,0),tot=PR.reduce((a,x)=>a+x.n,0);
  const T=[['parc','Leçons validées',done,`sur ${A.length} · niveau ${esc(parcLvl())}`],
   ['quiz:qcm','Réponses justes aux QCM',sc&&sc.n?Math.round(100*sc.ok/sc.n)+' %':'—',sc&&sc.n?`${fr(sc.ok)} sur ${fr(sc.n)} · ${fr(seen)} question${seen>1?'s':''} vue${seen>1?'s':''} sur ${fr(QUIZ.length)}`:`${fr(QUIZ.length)} questions t'attendent`],
   ['netlab','Labs et exercices réussis',fait,`sur ${tot}`],
   ['quiz:exam','Dernier examen blanc',ex?casFr(ex.note)+'<small>/20</small>':'—',ex?`le ${new Date(ex.d).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}`:'Pas encore passé']];
  $('#bilanS').innerHTML=`<div class="btiles">${T.map(([p,l,a,b])=>`<button data-p="${p}"><span>${l}</span><b>${a}</b><small>${b}</small></button>`).join('')}</div>`;
  $$('#bilanS [data-p]').forEach(b=>b.onclick=()=>navBtn(b.dataset.p).click());
  /* Régularité : une case par jour, 16 semaines, une seule teinte du clair au foncé */
  const t=today(),V=S.act||{},g=goal(),se={};(S.planLog||[]).forEach(h=>{if(h.done)se[h.d]=1});
  const jd=new Date(t*864e5).getUTCDay(),lun=t-(jd+6)%7,N=16,deb=lun-7*(N-1);let cells='',mois='',pm=-1;const lignes=[];
  for(let s=0;s<N;s++){const m=new Date((deb+7*s)*864e5);if(m.getUTCMonth()!==pm){pm=m.getUTCMonth();mois+=`<span style="grid-column:${s+1}">${m.toLocaleDateString('fr-FR',{month:'short',timeZone:'UTC'})}</span>`}
    for(let j=0;j<7;j++){const d=deb+7*s+j;if(d>t){cells+='<i class="f"></i>';continue}const n=d===t?dayN():V[d]||0,q=n?(n>=2*g?4:n>=g?3:n>=g/2?2:1):se[d]?1:0,txt=new Date(d*864e5).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}),v=n?`${n} réponse${n>1?'s':''}`:se[d]?'séance terminée':'rien';
      if(n||se[d])lignes.push([txt,v]);cells+=`<i data-q="${q}"${d===t?' class="auj"':''} data-tip="${esc(txt)} : ${v}"></i>`}}
  const j30=Array.from({length:30},(_,i)=>t-i).filter(d=>(d===t?dayN():V[d])||se[d]).length;
  $('#bilanA').innerHTML=`<div class="card"><h3>Régularité</h3><p class="empty">${st?`${st} jour${st>1?'s':''} d'affilée avec l'objectif atteint. `:''}${j30} jour${j30>1?'s':''} travaillé${j30>1?'s':''} sur les 30 derniers.</p>
     <div class="cal"><div class="calm">${mois}</div><div class="calj"><span>lun.</span><span>mer.</span><span>ven.</span></div><div class="calc">${cells}</div></div>
     <div class="call"><span>Moins</span><i data-q="0"></i><i data-q="1"></i><i data-q="2"></i><i data-q="3"></i><i data-q="4"></i><span>Plus. Objectif : ${g} réponses par jour</span></div>
     <details><summary>Voir les chiffres</summary>${lignes.length?`<div class="calt"><table><tr><th>Jour</th><th>Travail</th></tr>${lignes.reverse().map(([a,b])=>`<tr><td>${esc(a)}</td><td>${b}</td></tr>`).join('')}</table></div>`:'<p class="empty">Pas encore de jour enregistré.</p>'}</details></div>`;
  $('#bilanP').innerHTML=`<div class="card"><h3>Pratique</h3><div class="jgs">${PR.map(x=>jauge(svgI(navIco(x.k))+esc(navNom(x.k)),100*x.ok/x.n,`${x.ok} sur ${x.n}`,{at:`data-p="${x.k}"`})).join('')}</div></div>`;
  $$('#bilanP [data-p]').forEach(b=>b.onclick=()=>navBtn(b.dataset.p).click())}
function bilan(){
  // réussite à la dernière réponse (questions simplement affichées, sans réponse : ignorées)
  const last=x=>{const c=S.srs[qKey(x)];if(c)return c[0]>0;return (S.miss[qKey(x)]||0)>0?false:null};
  const rows=QTHEMES.map(t=>{const L=[...QUIZ,...OUV].filter(x=>x.t===t);const v=L.filter(x=>last(x)!=null);const ok=v.filter(x=>last(x)).length;
    return{t,n:L.length,v:v.length,p:v.length?Math.round(100*ok/v.length):null,due:L.filter(x=>{const c=S.srs[qKey(x)];return c&&c[1]<=DAY()}).length,hc:HCT.includes(t)}});
  const seen=rows.filter(r=>r.v).sort((a,b)=>(a.v<3)-(b.v<3)||a.p-b.p), unseen=rows.filter(r=>!r.v);
  const miss=[...QUIZ,...OUV].filter(x=>(S.miss[qKey(x)]||0)>0).sort((a,b)=>S.miss[qKey(b)]-S.miss[qKey(a)]).slice(0,10);
  $('#bilanB').innerHTML=`<div class="card"><h3>Réussite par bloc du titre</h3><div class="jgs">${TITRE.blocs.map((b,i)=>{const st=tStats(b.c.flatMap(c=>c.t));return jauge(`Bloc ${i+1} · ${esc(b.court)}`,st.p,st.p==null?'à faire':st.p+' %',{at:`data-b="bc:${i}" data-tip="${st.v} questions faites sur ${st.n}"`})}).join('')}</div><p class="empty">Selon ta dernière réponse à chaque question.</p></div>`;
  $$('#bilanB [data-b]').forEach(b=>b.onclick=()=>goQuiz(b.dataset.b,'qcm'));
  /* Examens blancs : du plus ancien au plus récent, avec la moyenne à atteindre */
  const E=(S.exams||[]).slice(0,10).reverse();
  $('#bilanE').innerHTML=`<div class="card"><h3>Examens blancs</h3>${E.length?`<div class="exg"><span class="ref" style="bottom:50%"><em>10/20</em></span>${E.map(e=>{const d=new Date(e.d);return `<span class="exb" data-tip="${d.toLocaleDateString('fr-FR',{day:'numeric',month:'long'})} : ${casFr(e.note)}/20"><i style="height:${5*e.note}%"><b>${casFr(e.note)}</b></i><small>${d.toLocaleDateString('fr-FR',{day:'numeric',month:'numeric'})}</small></span>`}).join('')}</div>`:'<p class="empty">Ta première note apparaîtra ici. Un examen blanc par étape terminée suffit.</p>'}<div class="actions"><button class="btn" data-x>Passer un examen blanc</button></div></div>`;
  $('#bilanE [data-x]').onclick=()=>navBtn('quiz:exam').click();
  const lig=r=>`<div class="thl"><span class="jn">${esc(r.t)}${r.hc?' <small>hors cours</small>':''}</span><span class="jt"><i style="width:${r.p}%"></i></span><span class="jv">${r.p} %</span><small>${r.v} sur ${r.n} faites${r.due?` · <strong>${r.due} à revoir</strong>`:''}</small><button class="btn mini" data-t="${esc(r.t)}">S'entraîner</button></div>`;
  $('#bilanT').innerHTML=!seen.length?'<div class="card"><h3>Tes thèmes</h3><p class="empty">Pas encore de réponse enregistrée : fais quelques questions, tes points forts et tes points faibles apparaîtront ici.</p></div>':
   `<div class="card"><h3>Tes thèmes, du plus faible au plus fort</h3><div class="ths">${seen.slice(0,8).map(lig).join('')}</div>${seen.length>8?`<details class="thp"><summary>Voir les ${seen.length-8} autres thèmes</summary><div class="ths">${seen.slice(8).map(lig).join('')}</div></details>`:''}
    ${unseen.length?`<p class="empty">Jamais travaillés : ${unseen.map(r=>`<button class="link" data-t="${esc(r.t)}">${esc(r.t)}</button>`).join(', ')}.</p>`:''}</div>
    ${miss.length?`<div class="card"><h3>Tes questions les plus ratées</h3><ol class="rat">${miss.map(x=>`<li>${esc(x.q)} <small>${esc(x.t)}, ratée ${S.miss[qKey(x)]} fois</small></li>`).join('')}</ol><div class="actions"><button class="btn" data-c>Ouvrir mes erreurs</button></div></div>`:''}`;
  $$('#bilanT [data-t]').forEach(b=>b.onclick=()=>goQuiz(b.dataset.t,'qcm'));const c=$('#bilanT [data-c]');if(c)c.onclick=()=>navBtn('carnet').click();
}
