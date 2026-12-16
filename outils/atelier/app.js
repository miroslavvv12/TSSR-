/* Entraînement ECF : affichage, indices, solution, suivi. Rendu dans <section id="atelier">. */
(()=>{
const DATA=window.ECF_DATA, KEY='tssr-ecf', root=document.getElementById('atelier');
if(!root||!DATA)return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};
ST.cur=ST.cur||'s1';
const sess=()=>DATA.find(s=>s.id===ST.cur)||DATA[0];
const ss=s=>ST[s.id]||(ST[s.id]={st:{},fin:false,pv:{}});
const sst=(s,id)=>{const o=ss(s).st;return o[id]||(o[id]={h:0,sol:false,ok:false})};
const exMin=s=>s.lab?s.steps.reduce((a,x)=>a+x.min,0):210; /* mode examen : 3 h 30 pour une séance, la somme des étapes pour un lab */
const exLbl=s=>{const m=exMin(s);return Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')};
const LABS=DATA.filter(x=>x.lab);
const labDone=s=>{const o=ST[s.id];return !!(o&&(o.fin||s.steps.every(x=>o.st[x.id]&&o.st[x.id].ok)))};
const exOn=s=>{const e=ss(s).ex;return !!(e&&!e.end)};
const dur=ms=>{const m=Math.max(0,Math.round(ms/60000));return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const mn=ms=>Math.round((ms||0)/60000);
const variant=(s,step)=>{const p=ss(s).pv;if(p[step.id]==null){p[step.id]=Math.floor(Math.random()*step.pannes.length);save()}return step.pannes[p[step.id]]};

/* styles propres à la page (préfixe ecf-) */
const css=document.createElement('style');
css.textContent=`
#atelier .ecf-head h2{font-size:21px;margin:0}
#atelier .ecf-labs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-top:10px}
#atelier .ecf-lab-c{display:flex;flex-direction:column;gap:6px;text-align:left;font:inherit;color:inherit;cursor:pointer;margin:0;border:1px dashed var(--line,#999)}
#atelier .ecf-lab-c.done{border:2px solid var(--ok,var(--fg))}
#atelier .ecf-lab-c.next{border:2px solid var(--accent,var(--fg))}
#atelier .ecf-head p{margin:0;line-height:1.55}
#atelier .ecf-topo{margin:0;font:12.5px/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:10px 12px;overflow-x:auto;white-space:pre}
#atelier .ecf-t{border-collapse:collapse;width:100%;font-size:14px}
#atelier .ecf-t th,#atelier .ecf-t td{border-top:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
#atelier .ecf-t th{color:var(--muted);font-weight:500}
#atelier .ecf-wrapt{overflow-x:auto}
#atelier .ecf-plan td:first-child{font-family:var(--f-mono);white-space:nowrap}
#atelier .ecf-plan tr.pause td{color:var(--muted);font-style:italic}
#atelier .ecf-prog{display:flex;gap:12px;flex-wrap:wrap;align-items:center;font-size:14px;color:var(--muted)}
#atelier .ecf-pbar{flex:1;min-width:140px;height:8px;border:1px solid var(--fg);border-radius:4px}
#atelier .ecf-pbar i{display:block;height:100%;background:var(--fg)}
#atelier .ecf-step{padding:0;gap:0}
#atelier .ecf-step>summary{list-style:none;cursor:pointer;padding:14px 16px;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
#atelier .ecf-step>summary::-webkit-details-marker{display:none}
#atelier .ecf-step>summary::before{content:"▸";color:var(--muted)}
#atelier .ecf-step[open]>summary::before{content:"▾"}
#atelier .ecf-num{font:600 13px var(--f-mono);color:var(--muted)}
#atelier .ecf-tt{font-weight:600;font-size:16px;flex:1;min-width:200px}
#atelier .ecf-badge{font:500 12px var(--f-mono);border:1px solid var(--line);border-radius:999px;padding:1px 9px;white-space:nowrap;color:var(--muted)}
#atelier .ecf-badge.ok{border:2px solid var(--fg);color:var(--fg);font-weight:700}
#atelier .ecf-badge.sol{border-style:dashed;color:var(--fg)}
#atelier .ecf-body{padding:0 16px 16px;display:flex;flex-direction:column;gap:12px}
#atelier .ecf-lab{font:600 11px var(--f-ui);text-transform:uppercase;letter-spacing:.8px;color:var(--muted);margin:0 0 4px}
#atelier .ecf-obj{margin:0;font-size:16px}
#atelier .ecf-cons{border-left:3px solid var(--fg);padding:2px 0 2px 12px}
#atelier .ecf-cons p{margin:0 0 6px;line-height:1.55}#atelier .ecf-cons p:last-child{margin:0}
#atelier .ecf-bonus{border:1px dashed var(--fg);border-radius:8px;padding:6px 10px;font-size:14px}
#atelier .ecf-bonus::before{content:"BONUS · ";font-weight:700;letter-spacing:.5px}
#atelier .ecf-inj{border:2px dashed var(--fg);border-radius:10px;padding:0}
#atelier .ecf-inj summary{cursor:pointer;padding:10px 14px;font-weight:600}
#atelier .ecf-inj div{padding:0 14px 12px;line-height:1.55}
#atelier .ecf-hints{display:flex;flex-direction:column;gap:8px}
#atelier .ecf-hbtns{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#atelier .ecf-hbtns .btn:disabled,#atelier .ecf-solbtn:disabled{opacity:.45;cursor:not-allowed}
#atelier .ecf-cnt{font:13px var(--f-mono);color:var(--muted);margin-left:auto}
#atelier .ecf-hint{border:1px dashed var(--line);border-radius:8px;padding:10px 12px;line-height:1.55;background:var(--sunk)}
#atelier .ecf-hint b.n{font-weight:700;margin-right:6px}
#atelier .ecf-hint code,#atelier .ecf-cons code,#atelier .ecf-test code,#atelier .ecf-inj code,#atelier .ecf-sol code,#atelier .ecf-memo code{font-family:var(--f-mono);font-size:.92em;background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:0 5px;overflow-wrap:anywhere}
#atelier .ecf-sol{border:2px solid var(--fg);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
#atelier .ecf-sol h4,#atelier .ecf-memo h4{margin:0;font-size:14px}
#atelier .ecf-cmds{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
#atelier .ecf-cmds li{display:grid;grid-template-columns:minmax(0,1fr);gap:1px}
#atelier .ecf-cmds .c{font:600 14px var(--f-mono);overflow-wrap:anywhere}
#atelier .ecf-cmds .e{font-size:14px;color:var(--muted)}
#atelier .ecf-crit{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:4px}
#atelier .ecf-test{background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:10px 12px;line-height:1.55}
#atelier label.ecf-done{flex-direction:row;align-items:center;gap:10px;font-size:16px;color:var(--fg);font-weight:600;cursor:pointer;border:1px solid var(--line);border-radius:8px;padding:10px 12px;align-self:flex-start}
#atelier label.ecf-done input{width:22px;height:22px;accent-color:var(--accent);margin:0}
#atelier .ecf-end h3{margin:0;font-size:18px}
#atelier .ecf-nav{justify-content:space-between;border-top:1px solid var(--line);padding-top:12px;margin-top:4px}#atelier .ecf-schb{display:flex;justify-content:flex-end}
#atelier .ecf-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
#atelier .ecf-stats div{border:1px solid var(--line);border-radius:8px;padding:10px 12px}
#atelier .ecf-stats b{display:block;font:600 24px var(--f-mono)}
#atelier .ecf-stats span{font-size:13px;color:var(--muted)}
#atelier .ecf-memo{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
#atelier .ecf-memo section{display:block;border:1px solid var(--line);border-radius:8px;padding:10px 12px}
#atelier .ecf-memo ul{margin:6px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px;font-size:14px}
#atelier .ecf-memo li span{color:var(--muted)}
#atelier .ecf-guide{border:1px solid var(--fg);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
#atelier .ecf-guide h4{margin:0;font-size:15px}
#atelier .ecf-guide p{margin:0 0 6px;line-height:1.55}
#atelier .ecf-guide .ecf-cmds{border-left:3px solid var(--line);padding-left:10px}
#atelier .ecf-doc{font-size:13px;color:var(--muted);line-height:1.5;border-top:1px solid var(--line);padding-top:8px}
#atelier .ecf-doc a{color:inherit}
#atelier .ecf-badge.g{color:var(--fg);border-color:var(--fg)}
#atelier .ecf-exam{border:2px solid var(--fg);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
#atelier .ecf-exam b.t{font:700 22px var(--f-mono)}
#atelier .ecf-exam.over b.t{text-decoration:underline wavy}
#atelier .ecf-lock{color:var(--muted);font-style:italic;margin:0}
#atelier .ecf-msg{font-size:14px;color:var(--muted);margin:0}
@media (min-width:1024px){#atelier .ecf-tt{font-size:18px}#atelier .ecf-cmds .c{font-size:15px}#atelier .ecf-topo{font-size:13.5px}}
@media print{#atelier .ecf-step:not([open]){display:none}}
`;
document.head.appendChild(css);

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
   <div><h4>1. À quoi ça sert</h4>${g.role}</div>
   <div><h4>2. Pas à pas : tape chaque commande en même temps dans Packet Tracer</h4>${g.demarche.map(b=>`<p class="ecf-lab" style="margin-top:10px">${esc(b.h)}</p>${cmdList(b.c)}`).join('')}</div>
   <div><h4>3. Vérification : ce que tu dois voir</h4>${cmdList(g.verif)}</div>
   <div class="ecf-doc">${g.doc}</div></div>`}

function cmdList(c){return `<ul class="ecf-cmds">${c.map(([x,e])=>`<li><span class="c">${esc(x)}</span>${e?`<span class="e">${esc(e)}</span>`:''}</li>`).join('')}</ul>`}

function solHTML(s,step){
  if(step.type==='plan')return `<h4>Exemple corrigé</h4><div class="ecf-wrapt">${step.exemple}</div><h4>Ta réponse est correcte si…</h4><ul class="ecf-crit">${step.criteres.map(c=>`<li>${esc(c)}</li>`).join('')}</ul><p class="ecf-msg">Plusieurs réponses sont possibles : compare la tienne aux critères, pas seulement à l’exemple.</p>`;
  if(step.panne){const v=variant(s,step);return `<p style="margin:0">${esc(step.solIntro)}</p><h4>Ta panne : ${v.inj.replace(/<code>/g,'').replace(/<\/code>/g,'')}</h4><h4>Correction</h4>${cmdList(v.fix)}`}
  return step.sol.map(b=>`<h4>${esc(b.h)}</h4>${cmdList(b.c)}`).join('');
}

function stepHTML(s,step,i,openId){
  const o=sst(s,step.id), H=step.ind, ex=exOn(s);
  const badges=[`<span class="ecf-badge">${step.min} min</span>`,`<span class="ecf-badge">Indices ${o.h}/3</span>`];
  if(step.guide)badges.unshift('<span class="ecf-badge g">Guidé</span>');
  if(step.skip)badges.push('<span class="ecf-badge">Facultative</span>');
  if(o.sol)badges.push('<span class="ecf-badge sol">Solution vue</span>');
  if(o.ok)badges.push('<span class="ecf-badge ok">✓ Réussie</span>');
  if(mn(o.t))badges.push(`<span class="ecf-badge ecf-tm${mn(o.t)>step.min*1.5?' sol':''}">⏱ ${mn(o.t)} min</span>`);
  const hints=H.slice(0,o.h).map((h,k)=>`<div class="ecf-hint"><b class="n">Indice ${k+1}${k===0?' · piste':k===1?' · méthode':' · structure à compléter'}</b>${h}</div>`).join('');
  const next=o.h<3?`<button class="btn ecf-hbtn" data-a="hint">Ouvrir l’indice ${o.h+1}</button>`:'';
  const solBtn=o.sol?'':`<button class="btn ecf-solbtn" data-a="sol" ${o.h<3?'disabled title="Ouvre d’abord les 3 indices"':''}>${o.h<3?`Solution (ouvre d’abord les ${3-o.h} indice${3-o.h>1?'s':''} restant${3-o.h>1?'s':''})`:'Voir la solution'}</button>`;
  const inj=step.panne?`<details class="ecf-inj"><summary>Panne à introduire (lis-la, applique-la, puis referme ce cadre)</summary><div>${variant(s,step).inj}</div></details>`:'';
  return `<details class="card ecf-step" data-id="${step.id}" ${step.id===openId?'open':''}>
  <summary><span class="ecf-num">Étape ${i+1}</span><span class="ecf-tt">${esc(step.titre)}</span>${badges.join('')}</summary>
  <div class="ecf-body">
   ${window.ECF_LABSCH&&ECF_LABSCH(s.id)?'<div class="ecf-schb"><button type="button" class="btn" data-a="sch">🗺 Revoir le schéma du réseau</button></div>':''}
   <div><p class="ecf-lab">Objectif</p><p class="ecf-obj">${esc(step.obj)} <span class="ecf-msg">(temps conseillé : ${step.min} min)</span></p></div>
   ${step.bonus?`<div class="ecf-bonus">${esc(step.bonus)}</div>`:''}
   ${step.guide?guideHTML(step.guide):''}
   <div><p class="ecf-lab">${step.guide?'4. À toi de jouer (seul, avec les indices si besoin)':'Consigne'}</p><div class="ecf-cons">${step.consigne}</div></div>
   ${inj}
   ${ex?'<p class="ecf-lock">Mode examen : pas d’indice ni de solution, comme le jour de l’ECF.</p>':`<div class="ecf-hints"><p class="ecf-lab">Indices (dans l’ordre)</p>${hints}
    <div class="ecf-hbtns">${next}${solBtn}<span class="ecf-cnt">${o.h}/3 indice${o.h>1?'s':''} ouvert${o.h>1?'s':''}</span></div></div>`}
   ${o.sol?`<div class="ecf-sol"><p class="ecf-lab" style="margin:0">Solution</p>${solHTML(s,step)}</div>`:''}
   <div><p class="ecf-lab">Test de validation</p><div class="ecf-test">${step.test}</div></div>
   ${window.ECF_VERIF&&ECF_VERIF.has(s.id,step.id)?ECF_VERIF.html(s.id,step,ss(s).pv[step.id]||0,ex):''}
   ${ex?'':`<label class="ecf-done"><input type="checkbox" data-a="ok" ${o.ok?'checked':''}> Étape réussie</label>`}
   <div class="actions ecf-nav">${i>0?'<button type="button" class="btn" data-a="prevstep">← Étape précédente</button>':''}<button type="button" class="btn primary" data-a="nextstep">${i+1<s.steps.length?`Étape suivante (${i+2}/${s.steps.length}) →`:(s.lab?'Fin du lab ↓':'Fin de séance ↓')}</button></div>
  </div></details>`;
}

function firstHTML(s){const V=window.ECF_VERIF;if(!V)return'';
  const L=s.steps.map((st,i)=>({i:i+1,st,v:V.has(s.id,st.id)?V.stat(s.id,st.id):null})).filter(x=>x.v&&x.v.n);
  if(!L.length)return'';
  const f1=L.filter(x=>x.v.okAt===1),f2=L.filter(x=>x.v.okAt>1),f0=L.filter(x=>!x.v.okAt);
  const li=a=>a.map(x=>`<li>Étape ${x.i} · ${esc(x.st.titre)}${x.v.okAt>1?` (juste au ${x.v.okAt}e essai)`:!x.v.okAt?` (${x.v.n} vérification${x.v.n>1?'s':''})`:''}</li>`).join('');
  return `<h3>« Vérifier ma réponse » : juste du premier coup ?</h3>
  <div class="ecf-stats"><div><b>${f1.length}</b><span>justes du 1er coup</span></div><div><b>${f2.length}</b><span>justes après plusieurs essais</span></div><div><b>${f0.length}</b><span>pas encore justes</span></div></div>
  ${f1.length?`<details><summary>Justes du 1er coup (${f1.length})</summary><ul>${li(f1)}</ul></details>`:''}
  ${f2.length?`<details open><summary>Justes après plusieurs essais (${f2.length}) : à refaire</summary><ul>${li(f2)}</ul></details>`:''}
  ${f0.length?`<details open><summary>Pas encore justes (${f0.length})</summary><ul>${li(f0)}</ul></details>`:''}
  <p class="ecf-msg">Le jour de l’ECF, tu n’as qu’un essai : refais en priorité les étapes qui n’étaient pas justes du premier coup. Tes erreurs sont dans le Carnet d’erreurs (sur PC).</p>`}
function timeHTML(s){const L=s.steps.map((st,i)=>({i:i+1,st,t:mn(sst(s,st.id).t)})).filter(x=>x.t);if(!L.length)return'';
  const tot=L.reduce((a,x)=>a+x.t,0),slow=L.filter(x=>x.t>x.st.min*1.5);
  return `<h3>Ton temps par étape</h3><div class="ecf-wrapt"><table class="ecf-t"><tr><th>Étape</th><th>Ton temps</th><th>Conseillé</th></tr>${L.map(x=>`<tr><td>${x.i} · ${esc(x.st.titre)}</td><td>${x.t>x.st.min*1.5?'<strong>⚠ ':''}${x.t} min${x.t>x.st.min*1.5?'</strong>':''}</td><td>${x.st.min} min</td></tr>`).join('')}<tr><td><strong>Total</strong></td><td><strong>${dur(tot*60000)}</strong></td><td>${dur(s.steps.reduce((a,x)=>a+x.min,0)*60000)}</td></tr></table></div>
  <p class="ecf-msg">${slow.length?`Tu perds du temps sur : ${slow.map(x=>'étape '+x.i).join(', ')} (plus de 1,5 fois le temps conseillé). Refais-les en te chronométrant.`:'Tu tiens les temps conseillés : bien.'} Le temps compte seulement quand l’étape est ouverte, la page affichée et que tu as fait quelque chose dans les 5 dernières minutes.</p>`}
function examHTML(s){const e=ss(s).ex;if(!e||!e.end)return'';const t=e.end-e.t0,ok=s.steps.filter(x=>sst(s,x.id).ok).length;
  return `<div class="ecf-exam"><b>🎓 Examen terminé en ${dur(t)}${t>exMin(s)*60000?` (${dur(t-exMin(s)*60000)} de plus que les ${exLbl(s)})`:''}</b><span>${ok}/${s.steps.length} étapes justes au corrigé. Le corrigé de chaque étape est affiché dans l’étape (ouvre-la).</span></div>`}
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
  <h3>Ce qu’il faut retravailler avant jeudi</h3>
  ${work.length?`<ul>${work.map(x=>`<li><strong>${esc(x.st.notion)}</strong><br><span class="ecf-msg">Étape ${x.i} : ${x.o.sol?'solution consultée':!x.o.ok?'non validée':x.o.h+' indices'} → refais-la de zéro sans aide, puis chronomètre-toi.</span></li>`).join('')}</ul>`:'<p>Rien de bloquant : toutes les étapes sont validées avec au plus un indice. Refais la séance en visant zéro indice et moins de temps.</p>'}
  ${firstHTML(s)}${timeHTML(s)}`;
}

function exHead(s){const e=ss(s).ex;
  if(e&&!e.end)return `<div class="ecf-exam" id="ecfEx"><span>🎓 <b>Mode examen</b> · temps écoulé</span><b class="t" id="ecfExT">0 h 00</b><span>sur ${exLbl(s)}. Pas d’indice, pas de solution, et « Vérifier ma réponse » enregistre sans corriger. Le corrigé complet s’affiche quand tu termines l’examen (en bas de la page).</span></div>`;
  if(e&&e.end)return '';
  return `<details><summary>🎓 Mode examen (comme le jour de l’ECF)</summary><p class="ecf-msg" style="margin:6px 0">Chrono de ${exLbl(s)}, aucun indice ni solution, et tes réponses ne sont corrigées qu’à la fin. Ça efface ce que tu as fait dans cette séance.</p><div class="actions"><button class="btn primary" data-a="exam">Lancer le mode examen</button></div></details>`}
let exTimer=null;
function exTick(){const s=sess(),e=ss(s).ex,el=root.querySelector('#ecfExT');if(!el||!e||e.end){clearInterval(exTimer);exTimer=null;return}
  const t=Date.now()-e.t0;el.textContent=dur(t);root.querySelector('#ecfEx').classList.toggle('over',t>exMin(s)*60000);if(t>exMin(s)*60000)el.textContent+=' · temps dépassé'}
const DR=window.ECF_DRILLS;
/* liste des labs d'1 heure : un par soir, dans l'ordre, chacun avec sa topologie */
const nextLab=()=>LABS.find(l=>!l.hc&&!labDone(l))||LABS[0];
function labsHTML(){const nx=nextLab(),nd=LABS.filter(labDone).length;
  return `<div class="card ecf-head"><span class="eyebrow">Packet Tracer · 1 h à 2 h par soir</span><h2>Labs Packet Tracer (1 h à 2 h)</h2><p>${LABS.length} labs, un par soir, chacun sur une topologie différente : un routeur, un switch et un routeur, des VLAN, deux sites, OSPF, DHCP, NAT et PAT guidés, HSRP, un dépannage complet, puis VLSM et routes statiques, EIGRP, DHCP avec agent de relais, un mini-ECF, RIP v2, toutes les routes statiques à la main, et deux grands labs de 2 h (VLAN + OSPF + DHCP ; RIP v2 + NAT/PAT). Même méthode que les séances : indices en 3 temps, solution, « Vérifier ma réponse », bilan. Le mode examen dure le temps du lab (1 h ou 2 h).</p><div class="ecf-prog"><span>${nd}/${LABS.length} labs terminés</span><span class="ecf-pbar"><i style="width:${100*nd/LABS.length}%"></i></span></div></div>
  <div class="ecf-labs">${LABS.map(l=>{const o=ST[l.id],ok=l.steps.filter(x=>o&&o.st[x.id]&&o.st[x.id].ok).length,d=labDone(l);
   return `<button class="card ecf-lab-c${d?' done':''}${l===nx?' next':''}" data-lab="${l.id}"><span class="eyebrow">Lab ${l.num} · ${esc(l.niveau)}</span><strong>${esc(l.titre.replace(/^Lab \d+ : /,''))}</strong><span class="ecf-msg">${d?'✓ Terminé':ok?`${ok}/${l.steps.length} étapes réussies`:'Pas commencé'}${l===nx&&!d?' · ▶ à faire ce soir':''}</span></button>`}).join('')}</div>`}
const chipsHTML=cur=>`<div class="chips" id="ecfSess">${DATA.filter(x=>!x.lab).map(x=>[x.id,x.court]).concat(LABS.length?[['labs','🧪 Labs (1 h à 2 h)']]:[]).concat(DR?Object.entries(DR.modes):[]).map(([id,n])=>`<button class="chip" data-v="${id}" aria-pressed="${id===cur||(id==='labs'&&LABS.some(l=>l.id===cur))}">${esc(n)}</button>`).join('')}</div>`;
function render(keepOpen){
  if(DR&&DR.modes[ST.cur]){root.innerHTML=chipsHTML(ST.cur)+'<div id="ecfDrill"></div><p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »).</p>';
    bind();DR.render(root.querySelector('#ecfDrill'),ST.cur);return}
  if(ST.cur==='labs'){root.innerHTML=chipsHTML('labs')+labsHTML()+'<p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »). Les entreprises et les scénarios sont fictifs.</p>';bind();
    root.querySelectorAll('[data-lab]').forEach(b=>b.onclick=()=>{ST.cur=b.dataset.lab;save();render();root.scrollIntoView({block:'start'})});return}
  const s=sess(), st=ss(s), pl=planning(s);
  const nOk=s.steps.filter(x=>sst(s,x.id).ok).length, nH=s.steps.reduce((a,x)=>a+sst(s,x.id).h,0);
  const openId=keepOpen!==undefined?keepOpen:(s.steps.find(x=>!sst(s,x.id).ok)||{}).id;
  const all=nOk===s.steps.length;
  root.innerHTML=`
  ${chipsHTML(s.id)}
  ${s.lab?'<div class="actions" style="margin:0 0 10px"><button class="btn" data-lab-back>← Tous les labs</button></div>':''}
  <div class="card ecf-head">
   <span class="eyebrow">${s.lab?`Lab ${s.num}/${LABS.length} · Packet Tracer · ${esc(s.niveau)} · ${exLbl(s)}`:`Entraînement ECF · Packet Tracer · ${esc(s.jour)}`}</span>
   <h2>${esc(s.titre)}</h2>${s.contexte}
   <div class="actions" style="margin:0"><button type="button" class="btn" data-a="pop">↗ Construire ce réseau dans le simulateur (autre page)</button></div>
   ${(window.ECF_LABSCH&&ECF_LABSCH(s.id))?ECF_LABSCH(s.id)+`<details><summary>Le même schéma en texte</summary><pre class="ecf-topo">${esc(s.topo)}</pre></details>`:`<pre class="ecf-topo">${esc(s.topo)}</pre>`}
   <details open><summary>Planning ${s.lab?'de la soirée':'de la matinée'} (${hhmm(toMin(s.debut))} – ${pl.fin})</summary>${pl.html}</details>
   ${exHead(s)}
   <div class="ecf-prog"><span>${nOk}/${s.steps.length} étapes réussies · ${nH} indice${nH>1?'s':''} ouvert${nH>1?'s':''}</span><span class="ecf-pbar"><i style="width:${100*nOk/s.steps.length}%"></i></span></div>
  </div>
  ${s.steps.map((x,i)=>stepHTML(s,x,i,openId)).join('')}
  <div class="card ecf-end">
   <h3>${s.lab?'Fin du lab':'Fin de séance'}</h3>
   ${st.fin?bilanHTML(s):exOn(s)?`<p class="ecf-lock">Quand tu as fini (ou au bout des ${exLbl(s)}), termine l’examen : chaque étape sera corrigée et tes erreurs iront dans le Carnet d’erreurs.</p><div class="actions"><button class="btn primary" data-a="fin">Terminer l’examen et voir le corrigé</button></div>`:`<p class="ecf-lock">Le bilan et la fiche mémo des commandes s’ouvrent en fin de séance : quand toutes les étapes sont cochées « réussie », ou si tu termines la séance toi-même.</p><div class="actions"><button class="btn primary" data-a="fin">${all?'Voir mon bilan':'Terminer la séance maintenant'}</button></div>`}
   ${st.fin?`<h3>Fiche mémo des commandes</h3><div class="ecf-memo">${s.memo.map(b=>`<section><h4>${esc(b.h)}</h4><ul>${b.c.map(([c,e])=>`<li><code>${esc(c)}</code><br><span>${esc(e)}</span></li>`).join('')}</ul></section>`).join('')}</div>`:''}
   <div class="actions">${s.lab&&LABS[LABS.findIndex(x=>x.id===s.id)+1]?`<button class="btn primary" data-a="nextlab">Lab suivant (${esc(LABS[LABS.findIndex(x=>x.id===s.id)+1].court||'')}) →</button>`:''}<button class="btn" data-a="reset">${s.lab?'Recommencer ce lab':'Recommencer la séance'}</button></div>
   <p class="ecf-msg" id="ecfMsg"></p>
  </div>
  <p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »). Les entreprises et les scénarios sont fictifs.</p>`;
  bind();
  clearInterval(exTimer);exTimer=null;if(exOn(s)){exTick();exTimer=setInterval(exTick,15000)}
}

let lastAct=Date.now(),lastOpen=null,tTick=null;
function timeTick(){if(root.hidden||document.hidden||Date.now()-lastAct>300000)return;const s=sess();if(!s||!s.steps)return;
  const open=[...root.querySelectorAll('.ecf-step[open]')].map(c=>c.dataset.id);if(!open.length)return;
  const id=open.includes(lastOpen)?lastOpen:open[0],o=sst(s,id),m0=mn(o.t);o.t=(o.t||0)+20000;save();
  if(mn(o.t)!==m0){const c=root.querySelector(`.ecf-step[data-id="${id}"] .ecf-tm`);if(c)c.textContent=`⏱ ${mn(o.t)} min`}}
['click','keydown','input','scroll'].forEach(ev=>root.addEventListener(ev,()=>{lastAct=Date.now()},{passive:true,capture:true}));
root.addEventListener('toggle',e=>{const c=e.target;if(c.classList&&c.classList.contains('ecf-step')&&c.open){lastOpen=c.dataset.id;lastAct=Date.now()}},true);
if(!tTick)tTick=setInterval(timeTick,20000);
let armFin=false, armReset=false;
function bind(){
  keepDraft();
  const bk=root.querySelector('[data-lab-back]');if(bk)bk.onclick=()=>{ST.cur='labs';save();render();root.scrollIntoView({block:'start'})};
  root.querySelectorAll('#ecfSess .chip').forEach(b=>b.onclick=()=>{ST.cur=b.dataset.v;save();armFin=armReset=false;render();root.scrollIntoView({block:'start'})});
  root.querySelectorAll('[data-a]').forEach(el=>{
    const a=el.dataset.a, card=el.closest('.ecf-step'), s=sess();
    if(a==='ok'){el.onchange=()=>{const o=sst(s,card.dataset.id);o.ok=el.checked;
      if(s.steps.every(x=>sst(s,x.id).ok))ss(s).fin=true;save();
      const idx=s.steps.findIndex(x=>x.id===card.dataset.id), nx=s.steps.slice(idx+1).find(x=>!sst(s,x.id).ok);
      render(el.checked?(nx||{}).id:card.dataset.id);
      if(el.checked&&nx){const c=root.querySelector(`.ecf-step[data-id="${nx.id}"]`);c&&c.scrollIntoView({block:'start',behavior:'smooth'})}};return}
    if(a==='vf'||a==='vfclr'){el.onclick=()=>{const V=window.ECF_VERIF,id=card.dataset.id,step=s.steps.find(x=>x.id===id);
      if(a==='vfclr'){V.clear(s.id,id);render(id);return}
      const ex=exOn(s),r=V.check(s.id,step,ss(s).pv[id]||0,card,ex);if(!ex&&r.ok){sst(s,id).ok=true;if(s.steps.every(x=>sst(s,x.id).ok))ss(s).fin=true;save()}
      render(id);focusIn(id,'.ecf-res')};return}
    el.onclick=()=>{
      if(a==='pop'){window.SIMU_POPOUT&&SIMU_POPOUT();return}
      if(a==='sch'){window.NS_ZOOM&&NS_ZOOM(root.querySelector('.ecf-head svg.ns'));return}
      if(a==='nextstep'||a==='prevstep'){const k=s.steps.findIndex(x=>x.id===card.dataset.id)+(a==='nextstep'?1:-1),nx=s.steps[k];
        if(!nx){render(null);root.querySelector('.ecf-end').scrollIntoView({block:'start',behavior:'smooth'});return}
        render(nx.id);const c=root.querySelector(`.ecf-step[data-id="${nx.id}"]`);c&&c.scrollIntoView({block:'start',behavior:'smooth'});return}
      if(a==='nextlab'){const k=LABS.findIndex(x=>x.id===s.id),nx=LABS[k+1];if(nx){ST.cur=nx.id;save();render();root.scrollIntoView({block:'start'})}return}
      if(a==='hint'){const o=sst(s,card.dataset.id);if(o.h<3){o.h++;save()}render(card.dataset.id);focusIn(card.dataset.id,'.ecf-hint:last-of-type')}
      else if(a==='sol'){const o=sst(s,card.dataset.id);if(o.h<3)return;o.sol=true;save();render(card.dataset.id);focusIn(card.dataset.id,'.ecf-sol')}
      else if(a==='exam'){if(!armReset){armReset=true;el.textContent='Confirmer : effacer cette séance et lancer le chrono';return}
        armReset=false;ST[s.id]={st:{},fin:false,pv:{},ex:{t0:Date.now()}};if(window.ECF_VERIF)s.steps.forEach(x=>ECF_VERIF.clear(s.id,x.id));save();render();root.scrollIntoView({block:'start'})}
      else if(a==='fin'&&exOn(s)){if(!armFin){armFin=true;el.textContent='Confirmer : terminer l’examen';root.querySelector('#ecfMsg').textContent='Tu ne pourras plus modifier tes réponses de cet examen.';return}
        armFin=false;const e=ss(s).ex;e.end=Date.now();const res=window.ECF_VERIF?ECF_VERIF.grade(s.id,s.steps,ss(s).pv):{};
        s.steps.forEach(x=>{sst(s,x.id).ok=!!(res[x.id]&&res[x.id].ok)});ss(s).fin=true;save();render(null);root.querySelector('.ecf-end').scrollIntoView({block:'start'})}
      else if(a==='fin'){const all=s.steps.every(x=>sst(s,x.id).ok);
        if(!all&&!armFin){armFin=true;el.textContent='Confirmer : terminer sans tout valider';root.querySelector('#ecfMsg').textContent='Les étapes non cochées compteront comme « non validées » dans le bilan.';return}
        armFin=false;ss(s).fin=true;save();render(null);root.querySelector('.ecf-end').scrollIntoView({block:'start'})}
      else if(a==='reset'){if(!armReset){armReset=true;el.textContent='Confirmer : effacer cette séance';root.querySelector('#ecfMsg').textContent='Indices, solutions, cases cochées et pannes tirées de cette séance seront effacés.';return}
        armReset=false;ST[s.id]={st:{},fin:false,pv:{}};save();if(window.ECF_VERIF)s.steps.forEach(x=>ECF_VERIF.clear(s.id,x.id));render();root.scrollIntoView({block:'start'})}
    }});
}
function keepDraft(){root.querySelectorAll('.ecf-step .ecf-vf').forEach(v=>{const card=v.closest('.ecf-step'),s=sess();let t;v.oninput=v.onchange=()=>{clearTimeout(t);t=setTimeout(()=>window.ECF_VERIF.keep(s.id,card.dataset.id,card),400)}})}
function focusIn(id,sel){const c=root.querySelector(`.ecf-step[data-id="${id}"] ${sel}`);if(c)c.scrollIntoView({block:'nearest',behavior:'smooth'})}

/* Rendu au premier affichage de la rubrique (tab('atelier') appelle ECF_RENDER), pas au chargement de la page. */
window.ECF_RENDER=()=>render();
/* Compte à rebours jusqu'à l'ECF (jeudi 17/12/2026) : quoi faire chaque jour, pour la carte de l'accueil. */
const ECF_DAY='2026-12-17';
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const PROG={
 '2026-12-11':{h:'Ce soir : échauffement',t:'Un exercice court de l’Atelier : « Blocs de config » (20 min), puis « Calcul rapide » (10 min). Demain matin, la séance 1.',go:'blocs'},
 '2026-12-12':{h:'Aujourd’hui : séance 1 (3 h 30)',t:'Switch, VLAN, routeur, HSRP guidé, dans Packet Tracer. Vérifie chaque étape avec « Vérifier ma réponse ».',go:'s1'},
 '2026-12-13':{h:'Aujourd’hui : séance 2 (3 h 30)',t:'Sous-réseaux, routage statique, RIP, OSPF, EIGRP guidé, DHCP, NAT guidé.',go:'s2'},
 '2026-12-14':{h:'Ce soir : séance 1 en mode examen',t:'Refais la séance 1 de zéro, en mode examen : chrono, sans indice, corrigé à la fin.',go:'s1',ex:1},
 '2026-12-15':{h:'Ce soir (mardi) : en conditions d’examen, environ 1 h 45',t:'L’ECF porte sur toute la formation : on se teste au lieu de relire, puis on corrige ses erreurs.',go:'next',
   L:[[45,'Examen blanc sur toute la formation','exam'],[40,'Mission S8 « Journée de technicien » en 🎓 mode examen','s8'],[20,'Vider ta 🎯 Fiche J-1','j1']]},
 '2026-12-16':{h:'Aujourd’hui : une journée complète pour tout revoir (8 h 30 → 17 h 20)',t:'Fais les étapes dans l’ordre. Chaque lab et chaque exercice a ses indices (en 3 temps) puis sa solution : essaie d’abord seul, ouvre un indice si tu bloques plus de 5 minutes, regarde la solution si tu bloques encore, puis refais l’étape sans aide. Coche ○ quand c’est fait. Ce soir : repos, pas de révision.',go:'next',
   L:[[15,'Révisions du jour : À revoir','rev','Les questions que l’appli te repose aujourd’hui. Lis bien l’explication de chaque erreur.','8 h 30'],
    [10,'Lire la 🧭 Méthode ECF (en haut de la Fiche J-1)','j1','L’ordre de configuration, les vérifications et les 10 pièges : tu vas les appliquer toute la journée.','8 h 45'],
    [15,'QCM Routeurs (avec schémas)','quiz:Routeurs','Pas de découpage réseau à l’ECF (16/12/2026) : à la place, les routeurs. Routes statiques, table de routage, interfaces. Bouton Indice si tu hésites.','8 h 55'],
    [10,'Dans quel mode ?','mode','Pour chaque commande, trouve l’invite où on la tape (Switch>, Switch#, Switch(config)#…).','9 h 10'],
    [60,'Lab 3 : deux VLAN et un routeur (router-on-a-stick)','l3','Dans Packet Tracer : VLAN, trunk, sous-interfaces, PC. Après chaque étape, colle ton show dans « Vérifier ma réponse ».','9 h 20'],
    [10,'Pause : lève-toi, bois de l’eau','','','10 h 20'],
    [60,'Lab 5 : deux sites, une liaison série, des routes statiques','l5','Clock rate côté DCE, puis une route sur CHAQUE routeur (aller et retour). Teste avec ping et show ip route.','10 h 30'],
    [45,'Lab 7 : un serveur DHCP dans chaque VLAN','l7','Serveur > Services > DHCP : Service On, passerelle, DNS, première adresse, masque, nombre, Save. Vérifie avec ipconfig /all sur les PC.','11 h 30'],
    [60,'Pause déjeuner (sans écran si possible)','','','12 h 15'],
    [60,'Lab 8 : NAT statique et PAT, pas à pas','l8','ip nat inside côté LAN, ip nat outside côté Internet, access-list, overload. Vérifie avec show ip nat translations après un ping.','13 h 15'],
    [20,'Trouve l’erreur','err','Des configurations fausses : trouve la ligne qui coince. C’est l’entraînement au dépannage de l’ECF.','14 h 15'],
    [15,'Lire un show','show','Lis une sortie (show ip route, show vlan brief…) et réponds. C’est ce que tu feras pour vérifier ton travail.','14 h 35'],
    [10,'Pause','','','14 h 50'],
    [30,'Mission Windows S8 « Journée de technicien »','s8','Serveur : IP fixe, DHCP, DNS, compte, droits NTFS, partage. Chaque tâche a un indice en 2 temps et « Montre-moi comment ».','15 h 00'],
    [30,'Examen blanc sur toute la formation','exam','Hardware, OSI, câblage, Windows, Linux, réseaux… Après la note, lis la correction de chaque erreur.','15 h 30'],
    [15,'QCM ITIL (ton nouveau cours)','quiz:ITIL et support','Définition, roue PDCA, 4 dimensions. Bouton Indice si tu hésites.','16 h 00'],
    [15,'QCM Linux','quiz:Linux','Commandes, droits rwx, arborescence. Bouton Indice si tu hésites.','16 h 15'],
    [15,'Blocs de config','blocs','Écris de mémoire la configuration demandée (switch, VLAN, routeur…). Le correcteur suit le mode IOS ligne par ligne et explique chaque erreur.','16 h 30'],
    [20,'🎯 Fiche J-1 : tes erreurs de la journée','j1','Refais chaque point raté aujourd’hui. Juste = acquis. Ensuite tu as fini : pas de révision ce soir.','16 h 50']]},
 '2026-12-17':{h:'C’est aujourd’hui !',t:'Pendant l’épreuve : lis tout le sujet avant de commencer, fais d’abord ce que tu sais faire, teste après chaque étape (ping, ipconfig /all, nslookup, show), note ce que tu fais au fur et à mesure (traçabilité), sauvegarde.',go:'next',
   L:[[10,'10 min maximum : relire ta 🎯 Fiche J-1, rien de nouveau','j1']]}};
/* Plan des derniers jours (15/12/2026, demande de Dimitri : « mets ce plan dans l'appli ») : étapes cochées à la main, clé tssr-ecf-plan {date:{i:1}}. */
const PK='tssr-ecf-plan';const pGet=()=>{try{return JSON.parse(localStorage.getItem(PK)||'{}')||{}}catch(e){return{}}};
window.ECF_TICK=i=>{const o=pGet(),t=ymd(new Date());o[t]=o[t]||{};o[t][i]=o[t][i]?0:1;try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}};
window.ECF_RESET=()=>{const o=pGet();delete o[ymd(new Date())];try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}};
window.ECF_SET=(i,v)=>{const o=pGet(),t=ymd(new Date());o[t]=o[t]||{};o[t][i]=v?1:0;try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}};
window.ECF_STEP=go=>{const nav=(t,qm)=>{const b=document.querySelector(`#sideNav button[data-tab="${t}"]`+(qm?`[data-qm="${qm}"]`:''));b&&b.click()};
  if(go==='exam'||go==='rev'||go==='oral')return nav('quiz',go);
  if(go==='j1')return nav('j1');
  if(go.startsWith('quiz:'))return window.goQuiz&&goQuiz(go.slice(5),'qcm');
  if(go.startsWith('win:')){nav('drt');return setTimeout(()=>{window.WINSIM_OPEN&&WINSIM_OPEN(go.slice(4))},50)}
  if(go==='s8'){nav('drt');return setTimeout(()=>{window.WINSIM_OPEN&&WINSIM_OPEN('s8')},50)}
  return ECF_GO(go)};
window.ECF_TODAY=()=>{const d=new Date(),t=ymd(d),n=Math.round((new Date(ECF_DAY+'T12:00')-new Date(t+'T12:00'))/86400000);if(n<0||n>14)return null;
  const p=PROG[t]||{h:'Avant l’ECF',t:'Fais les 2 séances de l’Atelier ECF, puis refais-les en mode examen.',go:'s1'};let prog='';
  const sid=p.go==='s1'||p.go==='s2'?p.go:null;if(sid){const s=DATA.find(x=>x.id===sid),ok=s.steps.filter(x=>sst(s,x.id).ok).length,e=ss(s).ex;prog=`${s.court} : ${ok}/${s.steps.length} étapes réussies${e&&!e.end?' · examen en cours':e&&e.end?' · examen terminé':''}`}
  if(p.L){const d=pGet()[t]||{},L=p.L.map(([m,l,g,dt,hr],i)=>({m,l,g,d:dt,hr,ok:!!d[i]})),nx=L.find(x=>!x.ok&&x.g);
   return{n,h:p.h,t:p.t,prog:`${L.filter(x=>x.ok).length}/${L.length} étapes faites`,L,go:nx?nx.g:null,btn:nx?'▶ Étape suivante : '+nx.l:''}}
  return{n,h:p.h,t:p.t,prog,go:p.go,ex:!!p.ex,btn:p.go==='carnet'?'Ouvrir le carnet d’erreurs':sid?(p.ex?`Ouvrir la ${sid==='s1'?'séance 1':'séance 2'} (mode examen)`:`Ouvrir la ${sid==='s1'?'séance 1':'séance 2'}`):'Ouvrir l’exercice'}};
window.ECF_LAB=()=>{if(!LABS.length)return null;const l=nextLab(),nd=LABS.filter(labDone).length,o=ST[l.id],ok=l.steps.filter(x=>o&&o.st[x.id]&&o.st[x.id].ok).length;
  return{id:l.id,h:`Lab du soir · ${nd}/${LABS.length} terminés`,dur:exLbl(l),t:l.titre,niv:l.niveau,prog:ok?`${ok}/${l.steps.length} étapes réussies`:'',btn:ok?'Reprendre ce lab':'Lancer le lab'}};
window.ECF_GO=go=>{if(['exam','rev','oral','j1','s8'].includes(go)||/:/.test(go))return ECF_STEP(go);const nav=t=>{const b=document.querySelector(`#sideNav button[data-tab="${t}"]`);b&&b.click()};
  if(go==='carnet'&&matchMedia('(min-width:1000px)').matches)return nav('carnet');
  ST.cur=go==='carnet'?'s1':go;save();nav('atelier');render();root.scrollIntoView({block:'start'})};
if(window.homeRender){const h=document.getElementById('home');if(h&&!h.hidden)try{homeRender()}catch(e){}}
window.ECF_OPEN=(sid,id)=>{if(!DATA.some(x=>x.id===sid))return;ST.cur=sid;save();render(id);const c=root.querySelector(`.ecf-step[data-id="${id}"]`);c&&setTimeout(()=>c.scrollIntoView({block:'start'}),60)};
if(!root.hidden)render();
})();
