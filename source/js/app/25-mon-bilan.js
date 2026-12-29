/* ---------- Mon bilan ----------
   S.act = {jour : réponses de ce jour}, noté par dayCount(). Les séances d'avant cette mesure viennent de S.planLog. */
const labsFaitsK=k=>{const L=parcJson(k).labs||{};return Object.keys(L).filter(i=>L[i]&&L[i].done)};
function pratBilan(){const R=[],nl=parcJson('tssr2-netlab').ex||{},ws=parcJson('tssr2-winsrv').done||{},cas=casS().r,add=(k,ok,n)=>{if(n)R.push({k,ok,n})};
  const labs=k=>{const L=LABT[k].filter(l=>l.T),d=labsFaitsK(PROG.nom(k));add(k,L.filter(l=>d.includes(l.id)).length,L.length)},W=LABT.ws.filter(m=>m.T);
  {const L=LABT.net.filter(e=>!e.tp);add('netlab',L.filter(e=>(nl[e.id]||{}).done).length,L.length)}labs('cisco');add('winsrv',W.filter(m=>ws[m.id]).length,W.length);labs('linux');add('pme',LABT.pme.filter(e=>(S.pr['pme:'+e.id]||[]).length).length,LABT.pme.length);
  if(typeof VMLABS!=='undefined')add('vm',VMLABS.filter(l=>((S.vm||{})[l.id]||{}).done).length,VMLABS.length);
  add('dep',DEP.filter(s=>S.depBest[s.id]!=null).length,DEP.length);add('cas',TssrCas.filter(x=>((cas[x.id]||{}).n||[]).length).length,TssrCas.length);return R}
/* Une ligne : nom, jauge, valeur. La jauge et son fond sont de la même couleur ; le texte reste à l'encre. */
const jauge=(nom,p,val,o)=>{o=o||{};return `<${o.at?'button':'div'} class="jg" ${o.at||''}><span class="jn">${nom}</span><span class="jt"><i style="width:${p||0}%"></i></span><span class="jv">${val}</span></${o.at?'button':'div'}>`};
/* Un seul format de date pour les 112 cases : en refaire un à chaque case prenait l'essentiel du temps */
const JourFr=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
function bilanTop(){const sc=S.score.quiz,ex=(S.exams||[])[0],A=parcAll(),done=A.filter(o=>parcSt(o).ok).length,nx=parcNext(),fr=n=>(+n).toLocaleString('fr-FR');
  const seen=QUIZ.filter(x=>S.qlast[qKey(x)]!=null).length,PR=pratBilan(),fait=PR.reduce((a,x)=>a+x.ok,0),tot=PR.reduce((a,x)=>a+x.n,0);
  const T=[['parc','Leçons validées',done,`sur ${A.length}`],
   ['quiz:qcm','Réponses justes aux QCM',sc&&sc.n?Math.round(100*sc.ok/sc.n)+' %':'—',sc&&sc.n?`${fr(sc.ok)} sur ${fr(sc.n)} · ${fr(seen)} question${seen>1?'s':''} vue${seen>1?'s':''} sur ${fr(QUIZ.length)}`:`${fr(QUIZ.length)} questions t'attendent`],
   ['netlab','Labs et exercices réussis',fait,`sur ${tot}`],
   ['quiz:exam','Dernier examen blanc',ex?casFr(ex.note)+'<small>/20</small>':'—',ex?`le ${new Date(ex.d).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}`:'Pas encore passé']];
  $('#bilanS').innerHTML=`<div class="btiles">${T.map(([p,l,a,b])=>`<button data-p="${p}"><span>${l}</span><b>${a}</b><small>${b}</small></button>`).join('')}</div>`;
  $$('#bilanS [data-p]').forEach(b=>b.onclick=()=>navBtn(b.dataset.p).click());
  /* Régularité : une case par jour, 16 semaines, une seule teinte du clair au foncé */
  const t=today(),V=S.act||{},g=goal(),se={};(S.planLog||[]).forEach(h=>{if(h.done)se[h.d]=1});
  const jd=new Date(t*864e5).getUTCDay(),lun=t-(jd+6)%7,N=16,deb=lun-7*(N-1);let cells='',mois='',pm=-1;const lignes=[];
  for(let s=0;s<N;s++){const m=new Date((deb+7*s)*864e5);if(m.getUTCMonth()!==pm){pm=m.getUTCMonth();mois+=`<span style="grid-column:${s+1}">${m.toLocaleDateString('fr-FR',{month:'short',timeZone:'UTC'})}</span>`}
    for(let j=0;j<7;j++){const d=deb+7*s+j;if(d>t){cells+='<i class="f"></i>';continue}const n=d===t?dayN():V[d]||0,q=n?(n>=2*g?4:n>=g?3:n>=g/2?2:1):se[d]?1:0,txt=JourFr.format(new Date(d*864e5)),v=n?`${n} réponse${n>1?'s':''}`:se[d]?'séance terminée':'rien';
      if(n||se[d])lignes.push([txt,v]);cells+=`<i data-q="${q}"${d===t?' class="auj"':''} data-tip="${esc(txt)} : ${v}"></i>`}}
  const j30=Array.from({length:30},(_,i)=>t-i).filter(d=>(d===t?dayN():V[d])||se[d]).length;
  $('#bilanA').innerHTML=`<div class="card"><h3 aria-level="2">Régularité</h3><p class="empty">${j30} jour${j30>1?'s':''} travaillé${j30>1?'s':''} sur les 30 derniers.</p>
     <div class="cal"><div class="calm">${mois}</div><div class="calj"><span>lun.</span><span>mer.</span><span>ven.</span></div><div class="calc">${cells}</div></div>
     <div class="call"><span>Moins</span><i data-q="0"></i><i data-q="1"></i><i data-q="2"></i><i data-q="3"></i><i data-q="4"></i><span>Plus</span></div>
     <div class="bobj"><span id="goalL">Objectif de réponses par jour</span><div class="seg" id="goalSet" role="group" aria-labelledby="goalL">${[10,20,30,50].map(v=>`<button data-v="${v}" aria-pressed="${v===g}">${v}</button>`).join('')}</div></div>
     <details><summary>Voir les chiffres</summary>${lignes.length?`<div class="calt"><table><tr><th>Jour</th><th>Travail</th></tr>${lignes.reverse().map(([a,b])=>`<tr><td>${typo(esc(a))}</td><td>${b}</td></tr>`).join('')}</table></div>`:'<p class="empty">Pas encore de jour enregistré.</p>'}</details></div>`;
  $$('#goalSet button').forEach(b=>b.onclick=()=>{S.goal=+b.dataset.v;save();bilanTop();const n=$(`#goalSet [data-v="${b.dataset.v}"]`);if(n)n.focus()});
  $('#bilanP').innerHTML=`<div class="card"><h3 aria-level="2">Pratique</h3><div class="jgs">${PR.map(x=>jauge(svgI(navIco(x.k))+esc(navNom(x.k)),100*x.ok/x.n,`${x.ok} sur ${x.n}`,{at:`data-p="${x.k}"`})).join('')}</div></div>`;
  $$('#bilanP [data-p]').forEach(b=>b.onclick=()=>navBtn(b.dataset.p).click())}
