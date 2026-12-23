/* ---------- Dépannage : liste des pannes, enquête, diagnostic, correction, bilan ---------- */
const depMot=n=>n>=90?'Excellent travail':n>=60?'Bien joué':'À refaire dans quelques jours';
function depList(){dep=null;const B=$('#depBox');
  B.innerHTML=LabUI.tete('Dépannage','Un utilisateur t\'appelle. Lance les tests qui t\'aident vraiment, trouve la cause, puis choisis la bonne correction. Tu pars de 100 points : un test inutile en coûte 10, une mauvaise correction 15, une mauvaise cause 25.','depNb','Pannes résolues')+'<div class="lbox" id="depL"></div>';
  LabUI.prog('depNb',DEP.filter(s=>S.depBest[s.id]!=null).length,DEP.length);
  LabUI.liste($('#depL'),'dep',DEP.map((s,i)=>{const b=S.depBest[s.id];return{at:`data-i="${i}"`,n:i+1,t:s.t,st:b!=null?'ok':'',m:THEMES[s.theme]+(b!=null?` · ${b} points sur 100`:'')}}),{fait:'Résolues',outils:`<button class="btn mini" id="depRnd">${svgI('dice')}Une panne au hasard</button>`});
  $$('#depL .sc').forEach(b=>b.onclick=()=>depStart(+b.dataset.i));
  $('#depRnd').onclick=()=>{const all=DEP.map((s,i)=>i),todo=all.filter(i=>S.depBest[DEP[i].id]==null);depStart(pick(todo.length?todo:all))}}
const depH=(n,t)=>`<h3 class="dst"><span>${n}</span>${t}</h3>`;
const depPts=()=>{const e=$('#depPts');if(e)e.textContent=Math.max(0,dep.pts)};
function depStart(i){const s=DEP[i];dep={i,s,pts:100,used:new Set(),errC:0,errF:0};
  $('#depBox').innerHTML=`<div class="bar"><button class="btn mini" id="depBack">${svgI('left')}Toutes les pannes</button><span class="dpts"><b id="depPts">100</b> points</span></div>
  <div class="exog"><div class="exol"><div class="card"><span class="eyebrow">Ticket ${i+1} sur ${DEP.length} · ${THEMES[s.theme]}</span><h2 class="ptitle">${esc(s.t)}</h2>
    <blockquote class="ticket"><p>« ${esc(s.user)} »</p><small>${esc(s.who)}</small></blockquote>
    <h4>Ce que tu sais déjà</h4><ul class="ctx">${s.ctx.map(c=>`<li>${esc(c)}</li>`).join('')}</ul></div></div>
   <div class="exor"><div class="card">${depH(1,'Enquête')}<p class="empty">Choisis tes tests un par un. Le résultat s'affiche en dessous.</p>
     <div class="tests">${s.tests.map((t,k)=>`<button class="btn test" data-k="${k}">${esc(t[0])}</button>`).join('')}</div>
     <div class="log" id="depLog"></div>
     <div class="actions"><button class="btn primary" id="depGo" disabled>J'ai une idée de la cause</button></div></div>
    <div class="card" id="depC" hidden></div><div class="card" id="depF" hidden></div><div class="card" id="depE" hidden></div></div></div>`;
  $('#depBack').onclick=()=>{depList();vHaut()};
  $$('#depBox .test').forEach(b=>b.onclick=()=>depTest(+b.dataset.k,b));
  $('#depGo').onclick=()=>depAsk('C');vHaut()}
function depTest(k,b){if(!dep||dep.used.has(k))return;dep.used.add(k);b.disabled=true;
  const t=dep.s.tests[k];if(!t[3])dep.pts-=10;depPts();
  $('#depLog').insertAdjacentHTML('beforeend',`<div><div class="cmdline">${esc(t[1])}</div><pre class="out">${esc(t[2])}</pre></div>`);
  $('#depGo').disabled=false}
function depAsk(w){const s=dep.s,list=w==='C'?s.cause:s.fix,box=$('#dep'+w);
  if(w==='C'){$$('#depBox .test').forEach(b=>b.disabled=true);$('#depGo').hidden=true}
  box.hidden=false;
  box.innerHTML=depH(...(w==='C'?[2,'Diagnostic : quelle est la cause ?']:[3,'Correction : que fais-tu ?']))+`<div class="opts col">${shuffle(list.map((o,k)=>k)).map(k=>`<button class="opt" data-k="${k}">${esc(list[k][0])}</button>`).join('')}</div><div class="fb" hidden></div>`;
  const fb=box.querySelector('.fb');
  box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(box.dataset.done)return;const o=list[+b.dataset.k];fb.hidden=false;
    if(o[1]){b.classList.add('ok');box.dataset.done='1';box.querySelectorAll('.opt').forEach(x=>x.disabled=true);
      fb.className='fb ok';fb.innerHTML=`<span class="verdict ok">Bien vu.</span><div class="why">${esc(o[2])}</div>`;w==='C'?depAsk('F'):depEnd()}
    else{b.classList.add('ko');b.disabled=true;const cost=w==='C'?25:15;dep.pts-=cost;w==='C'?dep.errC++:dep.errF++;depPts();
      fb.className='fb ko';fb.innerHTML=`<span class="verdict ko">Pas ça : ${cost} points de moins. Essaie encore.</span><div class="why">${esc(o[2])}</div>`}});
  box.scrollIntoView({behavior:'smooth',block:'start'})}
