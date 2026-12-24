/* Page de l’atelier : séances, labs, indices, solution, vérification, mode examen, bilan. Rendue dans <section id="atelier">. */
(()=>{
const DATA=window.ECF_DATA, KEY='tssr2-ecf', root=document.getElementById('atelier');
if(!root||!DATA)return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};PROG.partage(KEY,ST,['cur']);
ST.cur=ST.cur||'s1';
const sess=()=>DATA.find(s=>s.id===ST.cur)||DATA[0];
const ss=s=>ST[s.id]||(ST[s.id]={st:{},fin:false,pv:{}});
const sst=(s,id)=>{const o=ss(s).st;return o[id]||(o[id]={h:0,sol:false,ok:false})};
const LABS=DATA.filter(x=>x.lab), V=window.ECF_VERIF;
/* Preuve : toutes les étapes non facultatives réussies. o.vf = vérifiée par l'appli ; une étape seulement cochée ne dit rien de l'aide reçue. Une fois par passage (pr). */
function preuve(s){const E=ss(s),L=s.steps.filter(x=>!x.skip).map(x=>sst(s,x.id));if(E.pr||!L.every(o=>o.ok))return;
  E.pr=PREUVE('atelier',s.id,L.every(o=>o.vf)?Math.max(...L.map(o=>o.sol||o.h>2?2:o.h?1:0)):null);save();toast(`${s.lab?'Lab':'Séance'} : ${E.pr}`)}
/* Séances finies avant le journal : leur preuve n'a ni jour ni aide connus */
if(!ST.j){ST.j=1;for(const s of DATA)if(ST[s.id]&&s.steps.filter(x=>!x.skip).every(x=>(ST[s.id].st[x.id]||{}).ok)){ST[s.id].pr='Réussi avant que l\'appli note l\'aide.';PREUVE('atelier',s.id,null,{d:null})}save()}
const labDone=s=>{const o=ST[s.id];return !!(o&&(o.fin||s.steps.every(x=>o.st[x.id]&&o.st[x.id].ok)))};
const labOk=s=>{const o=ST[s.id];return o?s.steps.filter(x=>o.st[x.id]&&o.st[x.id].ok).length:0};
const nextLab=()=>LABS.find(l=>!l.hc&&!labDone(l));  /* les labs hors cours (hc) ne sont jamais proposés */
/* mode examen : 3 h 30 pour une séance, la somme des étapes pour un lab */
const exMin=s=>s.lab?s.steps.reduce((a,x)=>a+x.min,0):210;
const exLbl=s=>{const m=exMin(s);return Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')};
const exOn=s=>{const e=ss(s).ex;return !!(e&&!e.end)};
const dur=ms=>{const m=Math.max(0,Math.round(ms/60000));return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const mn=ms=>Math.round((ms||0)/60000);
const pl=(n,mot)=>`${n} ${mot}${n>1?'s':''}`;
const variant=(s,step)=>{const p=ss(s).pv;if(p[step.id]==null){p[step.id]=Math.floor(Math.random()*step.pannes.length);save()}return step.pannes[p[step.id]]};


/* planning : étapes enchaînées depuis l'heure de début, pause de 15 min après les étapes marquées */
const toMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const hhmm=m=>String(Math.floor(m/60)).padStart(2,'0')+'h'+String(m%60).padStart(2,'0');
function planning(s){let t=toMin(s.debut);const rows=[];
  s.steps.forEach((st,i)=>{rows.push(`<tr><td>${hhmm(t)} – ${hhmm(t+st.min)}</td><td>${i+1}. ${esc(st.titre)}${st.skip?' <em>(facultative)</em>':''}${st.bonus&&!st.guide?' <em>(bonus inclus)</em>':''}</td></tr>`);t+=st.min;
    if(s.pauses.includes(st.id)){rows.push(`<tr class="pause"><td>${hhmm(t)} – ${hhmm(t+15)}</td><td>Pause (15 min) : lève-toi, bois, ne regarde pas l’écran</td></tr>`);t+=15}});
  const sk=s.steps.map((x,i)=>x.skip?`étape ${i+1} (${esc(x.skip)})`:'').filter(Boolean);
  return{html:`<div class="ecf-wrapt"><table class="ecf-t ecf-plan">${rows.join('')}</table></div>${sk.length?`<p class="ecf-msg" style="margin-top:8px"><strong>Si tu manques de temps</strong>, saute dans cet ordre : ${sk.join(' ; ')}. Garde les parties guidées : ce sont les notions qui ne sont pas dans tes cours.</p>`:''}`,fin:hhmm(t)}}

function guideHTML(g){
  return `<div class="ecf-guide">
   <div><h4 aria-level="3">1. À quoi ça sert</h4>${g.role}</div>
   <div><h4 aria-level="3">2. Pas à pas : tape chaque commande en même temps dans Packet Tracer</h4>${g.demarche.map(b=>`<h4 aria-level="3">${typo(esc(b.h))}</h4>${cmdList(b.c)}`).join('')}</div>
   <div><h4 aria-level="3">3. Vérification : ce que tu dois voir</h4>${cmdList(g.verif)}</div>
   <div class="ecf-doc">${g.doc}</div></div>`}

function cmdList(c){return `<ul class="ecf-cmds">${c.map(([x,e])=>`<li><span class="c">${esc(x)}</span>${e?`<span class="e">${esc(e)}</span>`:''}</li>`).join('')}</ul>`}

function solHTML(s,step){
  if(step.type==='plan')return `<h4 aria-level="3">Exemple corrigé</h4><div class="ecf-wrapt">${step.exemple}</div><h4 aria-level="3">Ta réponse est correcte si…</h4><ul class="ecf-crit">${step.criteres.map(c=>`<li>${typo(esc(c))}</li>`).join('')}</ul><p class="ecf-msg">Plusieurs réponses sont possibles : compare la tienne aux critères, pas seulement à l’exemple.</p>`;
  if(step.panne){const v=variant(s,step);return `<p style="margin:0">${typo(esc(step.solIntro))}</p><h4 aria-level="3">Ta panne : ${v.inj.replace(/<code>/g,'').replace(/<\/code>/g,'')}</h4><h4 aria-level="3">Correction</h4>${cmdList(v.fix)}`}
  return step.sol.map(b=>`<h4 aria-level="3">${typo(esc(b.h))}</h4>${cmdList(b.c)}`).join('');
}

/* Ce qui bloque : après la solution, ou après trois vérifications fausses */
let bq=null;
const bloque=(s,id)=>{bq={s:s.id,id,h:BLOQUE.aide('atelier',s.id,s.steps.findIndex(x=>x.id===id),s.steps.map(x=>!!sst(s,x.id).ok))}};
function stepHTML(s,step,i,openId){
  const o=sst(s,step.id), H=step.ind, ex=exOn(s);
  const meta=[`${step.min} min`,step.guide?'guidé':'',step.skip?'facultative':'',o.h?`${+o.h} indice${o.h>1?'s':''} sur 3`:'',o.sol?'solution vue':'',mn(o.t)?`${mn(o.t)} min passées`:''].filter(Boolean).join(' · ');
  const hints=H.slice(0,o.h).map((h,k)=>`<div class="ecf-hint"><b>Indice ${k+1}${k===0?' : la piste':k===1?' : la méthode':' : la structure à compléter'}</b>${h}</div>`).join('');
  const next=o.h<3?`<button class="btn mini ecf-hbtn" data-a="hint">${svgI('bulb')}Ouvrir l’indice ${o.h+1}</button>`:'';
  const solBtn=o.sol?'':`<button class="btn mini ecf-solbtn" data-a="sol" ${o.h<3?'disabled title="Ouvre d’abord les 3 indices"':''}>${o.h<3?`Solution après ${3-o.h} indice${3-o.h>1?'s':''} de plus`:'Voir la solution'}</button>`;
  const inj=step.panne?`<details class="ecf-inj"><summary>Panne à introduire (lis-la, applique-la, puis referme ce cadre)</summary><div>${variant(s,step).inj}</div></details>`:'';
  return `<details class="card pas ecf-step" data-id="${step.id}" ${step.id===openId?'open':''}>
  <summary><span class="exn${o.ok?' ok':''}">${o.ok?svgI('check')+'<span class="sr-only">Réussie. </span>':i+1}</span><span>${esc(step.titre)}<small>${meta}</small></span></summary>
  <div class="pasc">
   <p class="ecf-obj">${typo(esc(step.obj))}</p>
   ${window.ECF_LABSCH&&ECF_LABSCH(s.id)?`<div class="actions"><button class="btn mini" data-a="sch">${svgI('net')}Revoir le schéma</button></div>`:''}
   ${step.bonus?`<p class="ecf-bonus"><b>Bonus.</b> ${esc(step.bonus)}</p>`:''}
   ${step.guide?guideHTML(step.guide):''}
   <h4 aria-level="3">${step.guide?'4. À toi de jouer (seul, avec les indices si besoin)':'Consigne'}</h4><div class="ecf-cons">${step.consigne}</div>
   ${inj}
   ${ex?'<p class="ecf-lock">Mode examen : ni indice ni solution, comme le jour de l’épreuve.</p>':''}
   ${!ex&&hints?`<div class="ecf-hints">${hints}</div>`:''}
   ${!ex&&(next||solBtn)?`<div class="actions">${next}${solBtn}</div>`:''}
   ${!ex&&o.sol?`<h4 aria-level="3">Solution</h4><div class="ecf-sol">${solHTML(s,step)}</div>`:''}
   ${!ex&&!o.ok&&bq&&bq.s===s.id&&bq.id===step.id?bq.h:''}
   <h4 aria-level="3">Test de validation</h4><div class="ecf-test">${step.test}</div>
   ${V.has(s.id,step.id)?V.html(s.id,step,ss(s).pv[step.id]||0,ex):''}
   ${ex?'':`<label class="ecf-done"><input type="checkbox" data-a="ok" ${o.ok?'checked':''}>Étape réussie</label>`}
   <div class="actions ecf-nav">${i?`<button class="btn" data-a="prevstep">${svgI('left')}Étape précédente</button>`:'<span></span>'}<button class="btn" data-a="nextstep">${i+1<s.steps.length?'Étape suivante':s.lab?'Fin du lab':'Fin de séance'}${svgI('right')}</button></div>
  </div></details>`;
}

/* « Vérifier ma réponse » : juste du premier coup, après plusieurs essais, pas encore */
function firstHTML(s){const L=s.steps.map((st,i)=>({i:i+1,st,v:V.has(s.id,st.id)?V.stat(s.id,st.id):{n:0}})).filter(x=>x.v.n);if(!L.length)return'';
  const li=a=>`<ul>${a.map(x=>`<li>Étape ${x.i} · ${esc(x.st.titre)}${x.v.okAt>1?` (juste au ${x.v.okAt}e essai)`:!x.v.okAt?` (${pl(x.v.n,'essai')})`:''}</li>`).join('')}</ul>`;
  const f1=L.filter(x=>x.v.okAt===1),f2=L.filter(x=>x.v.okAt>1),f0=L.filter(x=>!x.v.okAt);
  return `<h3>« Vérifier ma réponse » : juste du premier coup ?</h3>
  <div class="ecf-stats"><div><b>${f1.length}</b><span>justes du premier coup</span></div><div><b>${f2.length}</b><span>justes après plusieurs essais</span></div><div><b>${f0.length}</b><span>pas encore justes</span></div></div>
  ${f2.length?`<details open><summary>Justes après plusieurs essais (${f2.length})</summary>${li(f2)}</details>`:''}
  ${f0.length?`<details open><summary>Pas encore justes (${f0.length})</summary>${li(f0)}</details>`:''}
  <p class="ecf-msg">Le jour de l’épreuve, tu n’as qu’un essai : refais d’abord les étapes qui n’étaient pas justes du premier coup. Tes erreurs sont dans le carnet d’erreurs.</p>`}
function timeHTML(s){const L=s.steps.map((st,i)=>({i:i+1,st,t:mn(sst(s,st.id).t)})).filter(x=>x.t);if(!L.length)return'';
  const slow=L.filter(x=>x.t>x.st.min*1.5);
  return `<h3>Ton temps par étape</h3><div class="ecf-wrapt"><table class="ecf-t"><tr><th>Étape</th><th>Ton temps</th><th>Conseillé</th></tr>${L.map(x=>`<tr><td>${x.i} · ${esc(x.st.titre)}</td><td>${slow.includes(x)?`<strong>${x.t} min, trop long</strong>`:x.t+' min'}</td><td>${x.st.min} min</td></tr>`).join('')}</table></div>
  <p class="ecf-msg">${slow.length?`Plus de 1,5 fois le temps conseillé : étape${slow.length>1?'s':''} ${slow.map(x=>x.i).join(', ')}. Refais-${slow.length>1?'les':'la'} en te chronométrant.`:'Tu tiens les temps conseillés.'} Le temps compte quand l’étape est ouverte et que tu as agi dans les 5 dernières minutes.</p>`}
function examHTML(s){const e=ss(s).ex;if(!e||!e.end)return'';const t=e.end-e.t0,m=exMin(s)*60000;
  return `<p class="ecf-exfin"><b>Examen terminé en ${dur(t)}${t>m?`, soit ${dur(t-m)} de trop`:''}.</b> ${(n=>n+(n>1?' étapes justes':' étape juste'))(s.steps.filter(x=>sst(s,x.id).ok).length)} sur ${s.steps.length}. Ouvre une étape pour voir son corrigé.</p>`}
function bilanHTML(s){
  const cat={sans:[],ind:[],sol:[],non:[]};
  s.steps.forEach((st,i)=>{const o=sst(s,st.id),x={i:i+1,st,o};
    if(!o.ok)cat.non.push(x);else if(o.sol)cat.sol.push(x);else if(o.h>0)cat.ind.push(x);else cat.sans.push(x)});
  const li=a=>a.map(x=>`<li>Étape ${x.i} · ${esc(x.st.titre)}${x.o.h&&!x.o.sol?` (${x.o.h} indice${x.o.h>1?'s':''})`:''}</li>`).join('');
  const work=[...cat.sol,...cat.non,...cat.ind.filter(x=>x.o.h>=2)];
  return `${examHTML(s)}<div class="ecf-stats"><div><b>${cat.sans.length}</b><span>réussies sans indice</span></div><div><b>${cat.ind.length}</b><span>réussies avec indices</span></div><div><b>${cat.sol.length}</b><span>avec la solution</span></div><div><b>${cat.non.length}</b><span>non validées</span></div></div>
  ${cat.sans.length?`<details><summary>Réussies sans indice (${cat.sans.length})</summary><ul>${li(cat.sans)}</ul></details>`:''}
  ${cat.ind.length?`<details><summary>Réussies avec indices (${cat.ind.length})</summary><ul>${li(cat.ind)}</ul></details>`:''}
  ${cat.sol.length?`<details open><summary>Avec la solution (${cat.sol.length})</summary><ul>${li(cat.sol)}</ul></details>`:''}
  ${cat.non.length?`<details open><summary>Non validées (${cat.non.length})</summary><ul>${li(cat.non)}</ul></details>`:''}
  <h3>Ce qu’il faut retravailler avant l’ECF</h3>
  ${work.length?`<ul>${work.map(x=>`<li><strong>${typo(esc(x.st.notion))}</strong><br><span class="ecf-msg">Étape ${x.i} : ${x.o.sol?'solution consultée':!x.o.ok?'non validée':x.o.h+' indices'} → refais-la de zéro sans aide, puis chronomètre-toi.</span></li>`).join('')}</ul>`:'<p>Rien de bloquant : toutes les étapes sont validées avec au plus un indice. Refais la séance en visant zéro indice et moins de temps.</p>'}
  ${firstHTML(s)}${timeHTML(s)}`;
}

const DR=window.ECF_DRILLS;
const chipsHTML=cur=>`<div class="seg" id="ecfSess" role="group" aria-label="Séances et entraînements">${[...DATA.filter(x=>!x.lab).map(x=>[x.id,x.court]),['labs','Labs Packet Tracer'],...Object.entries(DR.modes)].map(([id,n])=>`<button data-v="${id}" aria-pressed="${id===cur||(id==='labs'&&LABS.some(l=>l.id===cur))}">${esc(n)}</button>`).join('')}</div>`;
function labsHTML(){const nx=nextLab(),nd=LABS.filter(labDone).length;
  return `<div class="card ecf-labs"><h2 class="ptitle">Labs Packet Tracer</h2><p class="ecf-msg">${LABS.length} réseaux différents à construire dans Packet Tracer, de 1 h à 2 h chacun. Tu colles ensuite ta configuration : chaque étape est corrigée.</p>
  <div class="ecf-prog"><span class="track"><i style="width:${100*nd/LABS.length}%"></i></span><span>${pl(nd,'lab')} terminé${nd>1?'s':''} sur ${LABS.length}</span></div>
  <div class="sclist">${LABS.map(l=>{const ok=labOk(l),d=labDone(l);
   return `<button class="sc${l===nx?' nx':''}" data-lab="${l.id}"><span class="scn">${d?svgI('check'):l.num}</span><b>${typo(esc(l.titre.replace(/^Lab \d+ : (.)/,(m,c)=>c.toUpperCase())))}</b><small>${esc(l.niveau)} · ${exLbl(l)}</small><small>${d?'Terminé':ok?`${ok} étape${ok>1?'s':''} sur ${l.steps.length}`:l===nx?'<em>À faire ensuite</em>':'Pas commencé'}</small>${ok&&!d?`<span class="scp"><i style="width:${100*ok/l.steps.length}%"></i></span>`:''}</button>`}).join('')}</div></div>`}
function exHead(s){const e=ss(s).ex;
  if(e&&!e.end)return `<div class="ecf-exam" id="ecfEx"><span>Mode examen</span><b id="ecfExT">${dur(Date.now()-e.t0)}</b><span>sur ${exLbl(s)}. « Vérifier ma réponse » enregistre sans corriger.</span><button class="btn mini" data-a="voirfin">Terminer l’examen</button></div>`;
  return `<details class="ecf-exo"><summary>Mode examen</summary><p class="ecf-msg">Chrono de ${exLbl(s)}, ni indice ni solution, et tes réponses ne sont corrigées qu’à la fin. Ce que tu as fait dans ${s.lab?'ce lab':'cette séance'} est effacé.</p><button class="btn mini primary" data-a="exam">Lancer le mode examen</button></details>`}
let exTimer=null;
function exTick(){const s=sess(),e=ss(s).ex,el=root.querySelector('#ecfExT');if(!el||!e||e.end){clearInterval(exTimer);exTimer=null;return}
  const t=Date.now()-e.t0,trop=t>exMin(s)*60000;el.textContent=dur(t)+(trop?' : temps dépassé':'');el.parentNode.classList.toggle('over',trop)}
function render(keepOpen){
  if(DR&&DR.modes[ST.cur]){root.innerHTML=chipsHTML(ST.cur)+'<div id="ecfDrill"></div>';
    bind();DR.render(root.querySelector('#ecfDrill'),ST.cur);return}
  if(ST.cur==='labs'){root.innerHTML=chipsHTML('labs')+labsHTML()+'<p class="foot">Les entreprises et les scénarios sont fictifs.</p>';bind();return}
  const s=sess(), st=ss(s), plan=planning(s), sch=window.ECF_LABSCH?ECF_LABSCH(s.id):'', nom=s.lab?'lab':'séance', suiv=s.lab&&LABS[LABS.indexOf(s)+1];
  const nOk=s.steps.filter(x=>sst(s,x.id).ok).length, nH=s.steps.reduce((a,x)=>a+sst(s,x.id).h,0);
  const openId=keepOpen!==undefined?keepOpen:(s.steps.find(x=>!sst(s,x.id).ok)||{}).id;
  const all=nOk===s.steps.length;
  root.innerHTML=`
  ${chipsHTML(s.id)}
  <div class="exog etroit"><div class="exol"><div class="card ecf-head">
   ${s.lab?`<button class="btn mini ecf-back" data-v="labs">${svgI('left')}Tous les labs</button>`:''}
   <h2 class="ptitle">${typo(esc(s.titre))}</h2>
   ${exHead(s)}
   <div class="ecf-prog"><span class="track"><i style="width:${100*nOk/s.steps.length}%"></i></span><span>${nOk} étape${nOk>1?'s':''} réussie${nOk>1?'s':''} sur ${s.steps.length}${nH?` · ${nH} indice${nH>1?'s':''} ouvert${nH>1?'s':''}`:''}</span></div>
   <div class="exnv">${s.steps.map((x,i)=>{const o=sst(s,x.id);return `<button data-go="${x.id}" class="${x.id===openId?'cur':''}"><span class="exn${o.ok?' ok':''}">${o.ok?svgI('check'):i+1}</span><span>${esc(x.titre)}<small>${x.min} min</small></span></button>`}).join('')}</div>
   </div></div><div class="exor">
  <details class="card pas" ${nOk?'':'open'}><summary><span class="exn">${svgI('net')}</span><span>L’entreprise et le schéma<small>${s.lab?`${esc(s.niveau)} · ${exLbl(s)}`:`Séance conseillée de ${hhmm(toMin(s.debut))} à ${plan.fin}`}</small></span></summary><div class="pasc">${s.contexte}
   ${sch}${sch?'<details><summary>Le même schéma en texte</summary>':''}<pre class="ecf-topo">${esc(s.topo)}</pre>${sch?'</details>':''}
   <details><summary>Le planning conseillé</summary>${plan.html}</details></div></details>
  ${s.steps.map((x,i)=>stepHTML(s,x,i,openId)).join('')}
  <div class="card ecf-end">
   <h3>${s.lab?'Fin du lab':'Fin de séance'}</h3>
   ${st.fin?bilanHTML(s):exOn(s)?`<p class="ecf-lock">Quand tu as fini, termine l’examen : chaque étape est corrigée et tes erreurs vont dans le carnet d’erreurs.</p><div class="actions"><button class="btn primary" data-a="fin">Terminer l’examen et voir le corrigé</button></div>`:`<p class="ecf-lock">Le bilan et la fiche mémo des commandes s’ouvrent à la fin : quand toutes les étapes sont réussies, ou si tu termines toi-même.</p><div class="actions"><button class="btn primary" data-a="fin">${all?'Voir mon bilan':'Terminer maintenant'}</button></div>`}
   ${st.fin?`<h3>Fiche mémo des commandes</h3><div class="ecf-memo">${s.memo.map(b=>`<section><h4 aria-level="3">${typo(esc(b.h))}</h4><ul>${b.c.map(([c,e])=>`<li><code>${esc(c)}</code><br><span>${esc(e)}</span></li>`).join('')}</ul></section>`).join('')}</div>`:''}
   <div class="actions">${suiv?`<button class="btn${st.fin?' primary':''}" data-v="${suiv.id}">Lab suivant${svgI('right')}</button>`:''}<button class="btn" data-a="reset">Recommencer ${s.lab?'ce lab':'la séance'}</button></div>
   <p class="ecf-msg" id="ecfMsg"></p>
  </div></div></div>
  <p class="foot">Les entreprises et les scénarios sont fictifs.</p>`;
  bind();
  clearInterval(exTimer);exTimer=null;if(exOn(s)){exTick();exTimer=setInterval(exTick,15000)}
}

/* Temps par étape : +20 s toutes les 20 s pour l'étape ouverte, si la page est affichée et utilisée depuis moins de 5 min */
let lastAct=Date.now(),lastOpen=null;
function timeTick(){if(root.hidden||document.hidden||Date.now()-lastAct>300000)return;const s=DATA.find(x=>x.id===ST.cur);if(!s)return;
  const open=[...root.querySelectorAll('.ecf-step[open]')].map(c=>c.dataset.id);if(!open.length)return;
  const o=sst(s,open.includes(lastOpen)?lastOpen:open[0]);o.t=(o.t||0)+20000;save()}
['click','keydown','input','wheel'].forEach(ev=>root.addEventListener(ev,()=>{lastAct=Date.now()},{passive:true,capture:true}));
root.addEventListener('toggle',e=>{if(e.target.classList.contains('ecf-step')&&e.target.open)lastOpen=e.target.dataset.id},true);
setInterval(timeTick,20000);

const vaA=id=>{ST.cur=id;save();armFin=armReset=false;render();root.scrollIntoView({block:'start'})};
const vaEtape=(id,doux)=>{const c=root.querySelector(`.ecf-step[data-id="${id}"]`);if(c)c.scrollIntoView({block:'start',behavior:doux?'smooth':'auto'})};
const vaFin=()=>root.querySelector('.ecf-end').scrollIntoView({block:'start'});
let armFin=false, armReset=false;
function bind(){
  root.querySelectorAll('[data-v],[data-lab]').forEach(b=>b.onclick=()=>vaA(b.dataset.v||b.dataset.lab));
  root.querySelectorAll('.ecf-vf').forEach(v=>{const c=v.closest('.ecf-step');let t;v.oninput=v.onchange=()=>{clearTimeout(t);const s=sess();t=setTimeout(()=>{if(c.isConnected)V.keep(s.id,c.dataset.id,c)},400)}});
  root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const c=root.querySelector(`.ecf-step[data-id="${b.dataset.go}"]`);c.open=true;c.scrollIntoView({block:'start',behavior:'smooth'})});
  root.querySelectorAll('.ecf-step').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)root.querySelectorAll('[data-go]').forEach(b=>b.classList.toggle('cur',b.dataset.go===d.dataset.id))}));
  root.querySelectorAll('[data-a]').forEach(el=>{
    const a=el.dataset.a, card=el.closest('.ecf-step'), s=sess();
    if(a==='ok'){el.onchange=()=>{const o=sst(s,card.dataset.id);o.ok=el.checked;
      if(s.steps.every(x=>sst(s,x.id).ok))ss(s).fin=true;save();preuve(s);
      const idx=s.steps.findIndex(x=>x.id===card.dataset.id), nx=s.steps.slice(idx+1).find(x=>!sst(s,x.id).ok);
      render(el.checked?(nx||{}).id:card.dataset.id);
      if(el.checked&&nx){const c=root.querySelector(`.ecf-step[data-id="${nx.id}"]`);c&&c.scrollIntoView({block:'start',behavior:'smooth'})}};return}
    el.onclick=()=>{
      const id=card&&card.dataset.id;
      if(a==='vfclr'){V.clear(s.id,id);render(id);return}
      if(a==='vf'){const ex=exOn(s),r=V.check(s.id,s.steps.find(x=>x.id===id),ss(s).pv[id]||0,card,ex);
        if(!ex&&r.ok){sst(s,id).ok=sst(s,id).vf=true;if(s.steps.every(x=>sst(s,x.id).ok))ss(s).fin=true;save();preuve(s)}else if(!ex&&!sst(s,id).ok&&V.stat(s.id,id).n>2)bloque(s,id);
        render(id);focusIn(id,'.ecf-res');return}
      if(a==='sch'){NS.zoom(root.querySelector('svg.ns'));return}
      if(a==='voirfin'){vaFin();return}
      if(a==='nextstep'||a==='prevstep'){const nx=s.steps[s.steps.findIndex(x=>x.id===id)+(a==='nextstep'?1:-1)];render(nx?nx.id:null);if(nx)vaEtape(nx.id,1);else vaFin();return}
      if(a==='exam'){if(!armReset){armReset=true;el.textContent='Confirmer : effacer et lancer le chrono';return}
        armReset=false;s.steps.forEach(x=>V.clear(s.id,x.id));ST[s.id]={st:{},fin:false,pv:{},ex:{t0:Date.now()}};save();render();root.scrollIntoView({block:'start'});return}
      if(a==='fin'&&exOn(s)){if(!armFin){armFin=true;el.textContent='Confirmer : terminer l’examen';root.querySelector('#ecfMsg').textContent='Tu ne pourras plus modifier tes réponses de cet examen.';return}
        armFin=false;ss(s).ex.end=Date.now();const res=V.grade(s.id,s.steps,ss(s).pv);
        s.steps.forEach(x=>{const o=sst(s,x.id);o.ok=o.vf=!!(res[x.id]&&res[x.id].ok)});ss(s).fin=true;save();preuve(s);BLOQUE.note('atelier',s.id,s.steps.map((x,i)=>res[x.id]&&!res[x.id].ok?BLOQUE.sav('atelier',s.id,i):null).filter(Boolean));render(null);vaFin();return}
      if(a==='hint'){const o=sst(s,card.dataset.id);if(o.h<3){o.h++;save();AIDE('atelier',s.id)}render(card.dataset.id);focusIn(card.dataset.id,'.ecf-hint:last-of-type')}
      else if(a==='sol'){const o=sst(s,card.dataset.id);if(o.h<3)return;o.sol=true;save();bloque(s,card.dataset.id);render(card.dataset.id);focusIn(card.dataset.id,'.ecf-sol')}
      else if(a==='fin'){const all=s.steps.every(x=>sst(s,x.id).ok);
        if(!all&&!armFin){armFin=true;el.textContent='Confirmer : terminer sans tout valider';root.querySelector('#ecfMsg').textContent='Les étapes non cochées compteront comme « non validées » dans le bilan.';return}
        armFin=false;ss(s).fin=true;save();render(null);root.querySelector('.ecf-end').scrollIntoView({block:'start'})}
      else if(a==='reset'){if(!armReset){armReset=true;el.textContent=`Confirmer : effacer ${s.lab?'ce lab':'cette séance'}`;root.querySelector('#ecfMsg').textContent='Indices, réponses collées, cases cochées et pannes tirées seront effacés.';return}
        armReset=false;s.steps.forEach(x=>V.clear(s.id,x.id));ST[s.id]={st:{},fin:false,pv:{}};save();render();root.scrollIntoView({block:'start'})}
    }});
}
function focusIn(id,sel){const c=root.querySelector(`.ecf-step[data-id="${id}"] ${sel}`);if(c)c.scrollIntoView({block:'nearest',behavior:'smooth'})}

/* Rendu au premier affichage de la rubrique (tab('atelier') appelle ECF_RENDER), pas au chargement de la page. */
/* Revenir sur une séance inchangée ne la reconstruit pas. Les minutes passées comptent, pas les secondes. */
const etat=()=>JSON.stringify(ST,(k,v)=>k==='t'&&typeof v==='number'?mn(v):v);let vu='';
window.ECF_RENDER=()=>{const seance=ST.cur!=='labs'&&!(DR&&DR.modes[ST.cur]);if(seance&&root.childElementCount&&vu===etat())return;render();vu=seance?etat():''};
/* Depuis le carnet d'erreurs : ouvre une étape d'une séance ou d'un lab */
window.ECF_OPEN=(sid,id)=>{if(!DATA.some(x=>x.id===sid))return;ST.cur=sid;save();render(id);setTimeout(()=>vaEtape(id),60)};
if(!root.hidden)render();
})();
