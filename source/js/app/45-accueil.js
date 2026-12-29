/* ---------- Accueil : ce que je fais maintenant, ce que je dois revoir, où j'en suis par compétence ---------- */
const hoDate=()=>new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
const minTxt=m=>m<60?m+' min':`${Math.floor(m/60)} h${m%60?' '+String(m%60).padStart(2,'0'):''}`;
const plur=(n,m)=>`${n} ${m}${n>1?'s':''}`;
function homeRender(){if(!$('#hoSea'))return;hoNow();hoRevoir();hoComp()}
/* 1. Maintenant : la séance préparée, dans l'ordre */
function hoNow(){const P=plan(),{L,n:k}=planCheck(),nx=L.find(x=>!x.ok),o=P.les&&!L.att&&parcGet(P.les),A=parcAll(),D=planDur(),min=L.filter(x=>!x.ok).reduce((a,x)=>a+x.min,0);
  const lt=S.pref.lastTab,rb=lt&&!['plan','parc','home','search'].includes(lt)&&navBtn(lt==='quiz'?'quiz:'+qMode:lt);
  /* fenêtre de 6 lignes autour de l'activité en cours ; le grand écran les montre toutes */
  const deb=Math.max(0,Math.min(L.length-6,(nx?L.indexOf(nx):0)-1));
  $('#hoSea').innerHTML=`<header class="ac-h"><h2 class="ac-t" id="hoSeaT">${nx?'Maintenant':'Séance terminée'}</h2><span class="ac-d">${hoDate()}</span></header>
   <div class="ac-les"><h3>${typo(esc(L.ti))}</h3>
    ${o?`<p>Leçon ${A.indexOf(o)+1} sur ${A.length}<span class="pt" aria-hidden="true"></span>Étape ${o.E.n} sur ${PARC.length} : ${typo(esc(o.E.t))}</p>`:''}${nx?`<p class="ac-pq">${typo(esc(L.pq))}</p>`:''}</div>
   ${nx?`<div class="ac-go"><button class="btn primary" data-h="go">${k?'Continuer':'Commencer'} : ${esc(bMin(nx.t.split(' : ')[0]))}</button><button class="btn" data-h="plan">Toute la séance</button>${rb?`<button class="link" data-h="go2">Reprendre : ${esc(rb.querySelector('.lb').textContent)}</button>`:''}${A.some(x=>parcSt(x).ok)||S.po&&S.po.fin?'':`<button class="link" data-po>${poCours()?'Reprendre le test de positionnement':'Test de positionnement, si tu ne pars pas de zéro'}</button>`}</div>`
    :`<p class="ac-vide">Les ${plur(L.length,'activité')} de la séance sont faites. La suivante sera prête demain.</p><div class="ac-go"><button class="btn" data-h="plan">Revoir la séance</button></div>`}
   <ol class="ac-ord" aria-label="Déroulé de la séance">${L.map((x,i)=>`<li${i<deb||i>=deb+6?' class="loin"':''}><button data-hs="${esc(x.k)}" class="${x.ok?'ok':x===nx?'nx':''}"${x===nx?' aria-current="step"':''}><span class="mk" aria-hidden="true">${x.ok?svgI('check'):''}</span><span class="t">${esc(x.t)}${x.ok?'<span class="sr-only"> (fait)</span>':''}</span><span class="c">${x.cnt&&!x.ok?x.cnt:''}</span><span class="m">${x.ok?'fait':x.min+' min'}</span></button></li>`).join('')}</ol>
   <footer class="ac-f">${nx?`<span>${L.length-k} activité${L.length-k>1?'s':''} à faire, ${minTxt(min)}</span><div class="ac-du"><span id="hoDurL">Temps disponible</span><div class="seg" role="group" aria-labelledby="hoDurL">${[[30,'30 min'],[60,'1 h'],[120,'2 h']].map(([v,t])=>`<button data-du="${v}" aria-pressed="${v===D}">${t}</button>`).join('')}</div></div>`:''}</footer>`;
  $$('#hoSea [data-du]').forEach(b=>b.onclick=()=>{S.pref.planDur=b.dataset.du;save();homeRender();const n=$(`#hoSea [data-du="${b.dataset.du}"]`);if(n)n.focus()});
  $$('#hoSea [data-hs]').forEach(b=>b.onclick=()=>planGo(b.dataset.hs));
  $$('#hoSea [data-h]').forEach(b=>b.onclick=()=>b.dataset.h==='go'?planGo(nx.k):b.dataset.h==='go2'?rb.click():navBtn('plan').click())}
/* 2. À revoir : les questions dont c'est le jour, puis le thème le moins sûr */
function hoRevoir(){const due={};let n=0;revCount();QUIZ.forEach(x=>{if(isDue(x)){n++;due[x.t]=(due[x.t]||0)+1}});
  const er=erDues(),T=Object.entries(due).sort((a,b)=>b[1]-a[1]),faible=QTHEMES.map(t=>({t,s:tStats([t])})).filter(x=>x.s.v>=5&&x.s.p<80).sort((a,b)=>a.s.p-b.s.p)[0];
  let suite=null;if(!n)Object.values(S.srs).forEach(c=>{if(c&&c[1]>DAY()&&(suite==null||c[1]<suite))suite=c[1]});const dans=suite==null?0:suite-DAY();
  $('#hoRev').innerHTML=`<header class="ac-h"><h2 class="ac-t" id="hoRevT">À revoir</h2>${n?`<span class="ac-d">${plur(n,'question')} aujourd'hui</span>`:''}</header>
   ${n?`<ul class="ac-th">${T.slice(0,3).map(([t,c])=>`<li><span>${esc(t)}</span><b>${c}</b></li>`).join('')}${T.length>3?`<li><span>${plur(T.length-3,'autre')} thème${T.length>4?'s':''}</span><b>${T.slice(3).reduce((a,x)=>a+x[1],0)}</b></li>`:''}</ul>`
     :`<p class="ac-vide">${suite==null?'Rien à revoir. Les questions que tu fais reviennent ici le jour où il faut les revoir.':`Rien à revoir aujourd'hui. Prochaine révision ${dans===1?'demain':`dans ${dans} jours`}.`}</p>`}
   ${faible?`<p class="ac-fa">Thème le moins sûr : <b>${esc(faible.t)}</b>, ${faible.s.p} % de réussite sur ${faible.s.v} questions.</p>`:''}
   ${er.length?`<p class="ac-fa">${er[0].s==='verif'?'Erreur à vérifier':'Erreur qui revient'} : <b>${typo(esc(er[0].e.n))}</b>${er.length>1?`, et ${er.length-1} autre${er.length>2?'s':''}`:''}.</p>`:''}
   ${n||faible||er.length?`<div class="ac-go">${n?'<button class="btn" data-r="rev">Réviser</button>':''}${faible?`<button class="btn" data-r="fa">Travailler ce thème</button>`:''}${er.length?`<button class="btn" data-r="er">Voir mes erreurs</button>`:''}</div>`:''}`;
  $$('#hoRev [data-r]').forEach(b=>b.onclick=()=>b.dataset.r==='er'?navBtn('carnet').click():b.dataset.r==='rev'?navBtn('quiz:rev').click():goQuiz(faible.t,'qcm'))}
/* 3. Les 10 compétences du titre, par bloc : combien de savoir-faire en autonomie */
function hoComp(){const L=savoirs(),M=maitrise(L),ev=L.filter(m=>m.niv).length,vf=L.filter(m=>m.age).length;
  $('#hoCmp').innerHTML=`<header class="ac-h"><h2 class="ac-t" id="hoCmpT">Où j'en suis</h2><span class="ac-d">${ev} savoir-faire évalué${ev>1?'s':''} sur ${L.length}${vf?`, ${vf} à vérifier`:''}</span></header>
   <table class="ac-tb"><thead><tr><th scope="col">Compétence du titre</th><th scope="col">Savoir-faire en autonomie</th><th scope="col" class="nb">Questions</th></tr></thead>
   ${TITRE.blocs.map((b,i)=>`<tbody><tr class="bl"><th colspan="3" scope="rowgroup">Bloc ${i+1} : ${esc(b.court.toLowerCase())}</th></tr>${M.filter(m=>m.b===i).map(m=>`<tr><th scope="row"><button data-cp="${m.i}" title="${esc(m.long)}">${esc(m.n)}</button></th><td title="${esc(mRepTxt(m))}">${mRep(m)}</td><td class="nb">${m.st.v?`${m.st.p} %<small>sur ${m.st.v}</small>`:'<span class="nul">aucune</span>'}</td></tr>`).join('')}</tbody>`).join('')}</table>
   <p class="ac-leg"><span class="mrb" aria-hidden="true"><i data-n="4"></i><i data-n="3"></i><i data-n="2"></i><i data-n="1"></i><i data-n="0"></i></span>De « Confirmé », le plus foncé, à « Non évalué ». <button class="link" data-cpt>Voir mes compétences</button></p>`;
  $$('#hoCmp [data-cp]').forEach(b=>b.onclick=()=>compOuvre(+b.dataset.cp));$('#hoCmp [data-cpt]').onclick=()=>navBtn('comp').click()}
/* Missions Windows Server ajoutées au parcours : les étapes déjà maîtrisées avant ne repassent pas « à faire ». */
if((parcS().v||0)<2){parcAll().forEach(o=>{const r=S.parc.r[o.id];if(r&&r.ok&&(o.x.p||[]).every(k=>k.startsWith('ws:')||pracInfo(o,k).ok))r.f=1});S.parc.v=2}
// À chaque ouverture : la page d'accueil (« Reprendre » ramène à la dernière rubrique).
if(S.pref.tab&&S.pref.tab!=='home')S.pref.lastTab=S.pref.tab;
tab('home');
document.addEventListener('DOMContentLoaded',()=>{try{planCheck();errCount();tmTick();Ecr=Ecran;if(!Ecran.debut())Volet.reprise();Ecran.maj()}catch(e){}});
})();
