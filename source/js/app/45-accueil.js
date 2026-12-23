/* ---------- Accueil : la séance de ce soir, le parcours dessiné en baie de serveurs, puis ce qui aide à tenir ---------- */
const hoDate=()=>new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const minTxt=m=>m<60?m+' min':`${Math.floor(m/60)} h${m%60?' '+String(m%60).padStart(2,'0'):''}`;
/* Une unité par étape du parcours, un voyant par leçon : plein = maîtrisée, à moitié = test réussi mais pratique à faire, qui clignote = la prochaine. */
function rackH(){const A=parcAll(),nx=parcNext();
  return PARC.map(E=>{const L=A.filter(o=>o.E===E),s=L.map(parcSt),ok=s.filter(x=>x.ok).length,full=s.every(x=>x.full),cur=nx&&nx.E===E;
    return `<button class="ru${full?' ok':''}${cur?' cur':''}" data-rk="${E.n}" title="${esc(E.but)}"><span class="run">${full?svgI('check'):E.n}</span><span class="rut">${esc(E.t)}</span><span class="rul" aria-hidden="true">${L.map((o,i)=>`<i class="${s[i].full?'ok':s[i].ok?'mi':nx&&nx.id===o.id?'cur':''}"></i>`).join('')}</span><span class="sr-only">, ${ok} leçon${ok>1?'s':''} sur ${L.length}</span></button>`}).join('')}
/* Réponses des 7 derniers jours */
function semH(){const t=today(),A=S.act||{},g=goal(),V=[6,5,4,3,2,1,0].map(d=>({d:t-d,n:d?A[t-d]||0:dayN()})),mx=Math.max(g,...V.map(v=>v.n));
  return `<div class="sem7" role="img" aria-label="Réponses des 7 derniers jours : ${V.map(v=>v.n).join(', ')}"><i class="cible" style="bottom:${Math.round(100*g/mx)}%"></i>${V.map(v=>{const j=new Date(v.d*864e5).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});return `<span data-tip="${esc(j)} : ${v.n} réponse${v.n>1?'s':''}"><i class="${v.n>=g?'plein':''}" style="height:${v.n?Math.max(6,Math.round(100*v.n/mx)):0}%"></i><small>${j[0].toUpperCase()}</small></span>`}).join('')}</div>`}
function homeRender(){if(!$('#hoSea'))return;const h=new Date().getHours(),n=revCount(),nav=(t,qm)=>navBtn(t+(qm?':'+qm:'')).click();
  /* 1. La séance de ce soir */
  const P=plan(),{L,n:k}=planCheck(),nx=L.find(x=>!x.ok),o=P.les&&parcGet(P.les),pa=parcAll(),D=planDur(),min=L.filter(x=>!x.ok).reduce((a,x)=>a+x.min,0),fini=!nx,voir=L.slice(0,7);
  $('#hoSea').innerHTML=`<div class="hohd"><div><p class="hodate"><span id="homeHi">${h<5||h>=18?'Bonsoir':h<12?'Bonjour':'Bon après-midi'}</span>, ${hoDate()}</p>
   <h2 class="hotit">${typo(esc(P.lt||P.theme))}</h2>
   <p class="hosub">${o?`Étape ${pa.findIndex(x=>x.id===o.id)+1} sur ${pa.length} · ${esc(o.E.t)} · `:''}niveau <strong>${typo(esc(parcLvl()))}</strong></p></div>
    ${fini?'':`<div class="hodur"><span class="empty" id="hoDurL">Ce soir, j'ai</span><div class="seg" role="group" aria-labelledby="hoDurL">${[[120,'2 h'],[60,'1 h'],[30,'30 min']].map(([v,t])=>`<button data-du="${v}" aria-pressed="${v===D}">${t}</button>`).join('')}</div></div>`}</div>
   <ol class="hosteps">${voir.map(x=>`<li><button data-hs="${esc(x.k)}" class="${x.ok?'ok':x===nx?'nx':''}"><span class="mk">${svgI(x.ok?'check':x.ic)}</span><span class="t">${esc(x.t)}${x.ok?'<span class="sr-only"> (fait)</span>':''}</span><small>${x.cnt&&!x.ok?x.cnt+' · ':''}${x.min} min</small></button></li>`).join('')}</ol>
   ${L.length>voir.length?`<p class="empty homore">et ${L.length-voir.length} autre${L.length-voir.length>1?'s':''} pour finir la soirée</p>`:''}
   <div class="hocta">${fini?`<button class="btn primary gros" data-h="plan">${svgI('check')}Séance terminée</button><span class="empty">Bravo. La suite sera prête demain.</span>`:`<button class="btn primary gros" data-h="go">${svgI('play')}${k?'Continuer':'Commencer'}<small>${minTxt(min)}</small></button><button class="btn gros" data-h="plan">Voir le détail</button>`}</div>`;
  $('#hoRack').innerHTML=rackH();
  /* 2. Révision, objectif, exercice, reprise */
  const d=dayN(),g=goal(),st=dstreak(),lt=S.pref.lastTab,rb=lt&&!['plan','parc','home','search','cas'].includes(lt)&&navBtn(lt==='quiz'?'quiz:'+qMode:lt);
  const cx=typeof TssrCas!=='undefined'?casNext():null,run=cx&&(casS().r[cx.id]||{}).t0&&!(casS().r[cx.id]||{}).fin;
  const last=x=>{const c=S.srs[qKey(x)];if(c)return c[0]>0;return (S.miss[qKey(x)]||0)>0?false:null};
  const w=QTHEMES.map(t=>{const v=QUIZ.filter(x=>x.t===t).map(last).filter(r=>r!=null);return{t,v:v.length,p:v.length?Math.round(100*v.filter(Boolean).length/v.length):0}}).filter(r=>r.v>=3&&r.p<100).sort((a,b)=>a.p-b.p)[0];
  const carte=(k,sec,ic,eye,t,p,btn)=>`<div class="card hoc" data-sec="${sec}"><span class="eyebrow">${svgI(ic)}${eye}</span><h3>${t}</h3>${p?`<p class="empty">${p}</p>`:''}${btn?`<div class="actions"><button class="btn" data-h="${k}">${btn}</button></div>`:''}</div>`;
  const C=[`<div class="card hoc hoobj" data-sec="titre"><span class="eyebrow">${svgI('target')}Objectif du jour</span><h3>${d}<small> réponse${d>1?'s':''} sur ${g}</small></h3>${semH()}<p class="empty">${st?`${st} jour${st>1?'s':''} d'affilée avec l'objectif atteint.`:'Atteins ton objectif pour lancer une série de jours.'}</p><div class="hogoal"><span class="empty" id="goalL">Viser</span><div class="seg" id="goalSet" role="group" aria-labelledby="goalL">${[10,20,30,50].map(v=>`<button data-v="${v}" aria-pressed="${v===g}">${v}</button>`).join('')}</div></div></div>`];
  C.push(n?carte('rev','cours','redo','À revoir aujourd\'hui',`${n} question${n>1?'s':''}`,'Les revoir au bon moment évite de les oublier.','Réviser'):w?carte('weak','cours','target','Ton point faible',esc(w.t),`${w.p} % de réussite sur ${w.v} questions.`,'S\'entraîner'):carte('qcm','cours','quest','Questions','Rien à revoir aujourd\'hui','Découvre de nouvelles questions.','Faire un QCM'));
  C.push(cx?carte('cas','prat','case',run?'Exercice en cours':'Exercice type TSSR',esc(cx.t),`Bloc ${cx.b} · ${cx.min} min · noté sur 20`,run?'Continuer':'Faire cet exercice'):carte('cas','prat','case','Exercices type TSSR','Tous faits','Refais ceux où ta note est la plus basse.','Voir les exercices'));
  if(rb)C.push(carte('go2',secOf(lt==='quiz'?'quiz:'+qMode:lt),rb.dataset.ic,'Reprendre',esc(rb.querySelector('.lb').textContent),'La dernière page que tu as ouverte.','Continuer'));
  $('#homeCards').innerHTML=C.join('');
  $$('#goalSet button').forEach(b=>b.onclick=()=>{S.goal=+b.dataset.v;save();homeRender()});
  $$('#hoSea [data-du]').forEach(b=>b.onclick=()=>{S.pref.planDur=b.dataset.du;save();homeRender()});
  $$('#hoSea [data-hs]').forEach(b=>b.onclick=()=>planGo(b.dataset.hs));
  $$('#hoRack [data-rk]').forEach(b=>b.onclick=()=>parcEtape(+b.dataset.rk));
  hoBipRender();
  $$('#home [data-h]').forEach(b=>b.onclick=()=>{const k=b.dataset.h;
    if(k==='go')planGo(nx.k);else if(k==='go2')rb.click();else if(k==='rev')nav('quiz','rev');else if(k==='qcm')nav('quiz','qcm');else if(k==='weak')goQuiz(w.t,'qcm');
    else if(k==='cas'){nav('cas');if(cx)casOpen(cx.id);else{casS().cur=null;save();casRender()}}else{if(k==='parc')parcS().cur=null;nav(k)}})}
/* Missions Windows Server ajoutées au parcours : les étapes déjà maîtrisées avant ne repassent pas « à faire ». */
if((parcS().v||0)<2){parcAll().forEach(o=>{const r=S.parc.r[o.id];if(r&&r.ok&&(o.x.p||[]).every(k=>k.startsWith('ws:')||pracInfo(o,k).ok))r.f=1});S.parc.v=2}
// À chaque ouverture : la page d'accueil (« Reprendre » ramène à la dernière rubrique).
if(S.pref.tab&&S.pref.tab!=='home')S.pref.lastTab=S.pref.tab;
tab('home');
document.addEventListener('DOMContentLoaded',()=>{try{planCheck();errCount();tmTick();Ecr=Ecran;if(!Ecran.debut())Volet.reprise();Ecran.maj()}catch(e){}});
})();
