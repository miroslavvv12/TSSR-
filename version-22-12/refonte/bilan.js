/* Résumé en haut du bilan : une case par activité, qui ouvre la page. */
function bilanTop(){['#nlPick','#ciPick','#lxPick'].forEach(p=>{const e=$(p);if(e)e.dispatchEvent(new Event('labs'))});
  const cnt=id=>{const m=($(id)?.textContent||'').match(/(\d+)\s*\/\s*(\d+)/);return m?[+m[1],+m[2]]:[0,0]},sc=S.score.quiz,ex=S.exams&&S.exams[0];
  const N=TssrCas.map(x=>((casS().r[x.id]||{}).n||[]).map(y=>y[1])).filter(l=>l.length).map(l=>Math.max(...l)),seen=QUIZ.filter(x=>S.qlast[qKey(x)]!=null).length;
  const T=[['quiz:qcm','Questions vues',seen,QUIZ.length,sc&&sc.n?`${Math.round(100*sc.ok/sc.n)} % justes`:''],
   ['cas','Mises en situation',N.length,TssrCas.length,N.length?`moyenne ${casFr(Math.round(10*N.reduce((a,b)=>a+b,0)/N.length)/10)}/20`:''],
   ['netlab','Réseaux montés',...cnt('#nlCount'),''],['cisco','Labs Cisco',...cnt('#ciCount'),''],['linux','Labs Linux',...cnt('#lxCount'),''],
   ['quiz:exam','Dernier examen blanc',ex?casFr(ex.note):'—',ex?20:'','']];
  $('#bilanS').innerHTML=`<div class="btiles">${T.map(([p,l,a,b,x])=>`<button data-p="${p}"><span>${l}</span><b>${a}${b!==''?`<small>/${b}</small>`:''}</b>${x?`<span>${x}</span>`:''}</button>`).join('')}</div>`;
  $$('#bilanS [data-p]').forEach(b=>b.onclick=()=>navBtn(b.dataset.p).click())}
