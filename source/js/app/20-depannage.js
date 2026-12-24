/* ---------- Dépannage : liste des pannes, enquête, diagnostic, correction, bilan ---------- */
const depMot=n=>n>=90?'Panne résolue, avec les bons tests':n>=60?'Panne résolue':'Panne résolue, à refaire dans quelques jours';
function depList(){dep=null;const B=$('#depBox');
  B.innerHTML=LabUI.tete('Dépannage','Un utilisateur t\'appelle. Lance les tests qui t\'aident vraiment, trouve la cause, puis choisis la bonne correction. Tu pars de 100 points : un test inutile en coûte 10, une mauvaise correction 15, une mauvaise cause 25.','depNb','Pannes résolues')+'<div class="lbox" id="depL"></div>';
  LabUI.prog('depNb',DEP.filter(s=>S.depBest[s.id]!=null).length,DEP.length);
  LabUI.liste($('#depL'),'dep',DEP.map((s,i)=>{const b=S.depBest[s.id];return{at:`data-i="${i}"`,n:i+1,t:s.t,st:b!=null?'ok':'',m:THEMES[s.theme]+(b!=null?` · ${+b} points sur 100`:'')}}),{fait:'Résolues',outils:`<button class="btn mini" id="depRnd">${svgI('dice')}Une panne au hasard</button>`});
  $$('#depL .sc').forEach(b=>b.onclick=()=>depStart(+b.dataset.i));
  $('#depRnd').onclick=()=>{const all=DEP.map((s,i)=>i),todo=all.filter(i=>S.depBest[DEP[i].id]==null);depStart(pick(todo.length?todo:all))}}
const depH=(n,t)=>`<h3 class="dst"><span>${n}</span>${t}</h3>`;
const depPts=()=>{const e=$('#depPts');if(e)e.textContent=Math.max(0,dep.pts)};
function depStart(i){const s=DEP[i];dep={i,s,pts:100,used:new Set(),errC:0,errF:0};
  $('#depBox').innerHTML=`<div class="bar"><button class="btn mini" id="depBack">${svgI('left')}Toutes les pannes</button><span class="dpts"><b id="depPts">100</b> points</span></div>
  <div class="exog"><div class="exol"><div class="card"><span class="eyebrow">Ticket ${i+1} sur ${DEP.length} · ${THEMES[s.theme]}</span><h2 class="ptitle">${typo(esc(s.t))}</h2>
    <blockquote class="ticket"><p>« ${esc(s.user)} »</p><small>${typo(esc(s.who))}</small></blockquote>
    <h4>Ce que tu sais déjà</h4><ul class="ctx">${s.ctx.map(c=>`<li>${typo(esc(c))}</li>`).join('')}</ul></div></div>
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
      fb.className='fb ok';fb.innerHTML=`<span class="verdict ok">Bien vu.</span><div class="why">${typo(esc(o[2]))}</div>`;w==='C'?depAsk('F'):depEnd()}
    else{b.classList.add('ko');b.disabled=true;const cost=w==='C'?25:15;dep.pts-=cost;w==='C'?dep.errC++:dep.errF++;depPts();
      fb.className='fb ko';fb.innerHTML=`<span class="verdict ko">Pas ça : ${cost} points de moins. Essaie encore.</span><div class="why">${typo(esc(o[2]))}</div>`}});
  box.scrollIntoView({behavior:'smooth',block:'start'})}
function depEnd(){
  const s=dep.s,pts=Math.max(0,dep.pts),prev=S.depBest[s.id],rec=prev==null||pts>prev;
  if(rec)S.depBest[s.id]=pts;save();if(pts>=60)PREUVE('dep',s.id,0);else BLOQUE.note('dep',s.id);
  tally('dep',dep.errC===0&&dep.errF===0);
  const useless=[...dep.used].filter(k=>!s.tests[k][3]).length;
  const e=$('#depE');e.hidden=false;
  e.innerHTML=`${depH(svgI('check'),depMot(pts))}
   <p class="casnote">${pts}<small>/100</small></p>
   <div class="empty">${useless} test${useless>1?'s':''} inutile${useless>1?'s':''} · ${dep.errC} mauvaise${dep.errC>1?'s':''} cause${dep.errC>1?'s':''} · ${dep.errF} mauvaise${dep.errF>1?'s':''} correction${dep.errF>1?'s':''}${prev!=null?(rec&&pts>prev?` · nouveau record (ancien : ${prev})`:` · record : ${Math.max(prev,pts)}`):''}</div>
   <div class="fb"><strong>À retenir</strong><div>${esc(s.lesson)}</div></div>
   <div><h4 style="margin-bottom:9px">Tes tests, un par un</h4>
    <ul class="review">${s.tests.map((t,k)=>{const u=dep.used.has(k);if(!u&&!t[3])return'';return `<li class="${u?(t[3]?'ok':'ko'):''}" data-m="${u?(t[3]?'✓':'✗'):'·'}"><b>${typo(esc(t[0]))}</b>${u?'':' <span class="empty">(pas lancé, mais utile)</span>'} : ${esc(t[4])}</li>`}).join('')}</ul></div>
   <div class="empty">Source : ${esc(s.src)}</div>
   <div class="fiche-int">${depH(4,'Ta fiche d\'intervention')}<p class="empty">Comme à l'examen, tu dois tracer ce que tu fais. Rédige la clôture du ticket.</p>
    <textarea class="oqin" id="depFi" placeholder="Symptôme, tests réalisés et résultats, cause, action corrective, vérification, information de l'utilisateur…">${esc((S.depFiche||{})[s.id]||'')}</textarea>
    <div class="actions"><button class="btn" id="depFiOk">Comparer avec la fiche modèle</button></div><div id="depFiR"></div></div>
   <div class="actions"><button class="btn primary" id="depNext">Panne suivante</button><button class="btn" id="depAgain">Recommencer</button><button class="btn" id="depAll">Toutes les pannes</button></div>`;
  const i=dep.i;
  $('#depNext').onclick=()=>{let n=DEP.findIndex((x,j)=>j>i&&S.depBest[x.id]==null);if(n<0)n=DEP.findIndex(x=>S.depBest[x.id]==null);depStart(n<0?(i+1)%DEP.length:n)};
  $('#depFi').oninput=e=>{S.depFiche=S.depFiche||{};S.depFiche[s.id]=e.target.value;save()};
  $('#depFiOk').onclick=()=>{const t=nrm($('#depFi').value),good=s.tests.filter(x=>x[3]),cz=s.cause.find(c=>c[1]),fx=s.fix.find(c=>c[1]);
    const P=[['Le symptôme (ce que l\'utilisateur constate)',['symptome','constat','ne peut','plus de','n\'arrive','signal','probleme']],
      ['Les tests réalisés et leurs résultats',['test','ping','ipconfig','nslookup','verifi','resultat',...good.map(x=>String(x[1]).replace(/^[^>#$]*[>#$]\s*/,'').split(' ')[0].toLowerCase()).filter(w=>w.length>2)]],
      ['La cause trouvée',['cause','parce que','origine','car ','du a','venait']],
      ['L\'action corrective',['corrig','modifi','reconfigur','redemarr','remplac','ajout','supprim','activ','action']],
      ['La vérification après correction',['verifi','teste','fonctionne','ok','retabli','de nouveau']],
      ['L\'utilisateur informé, ticket clôturé',['utilisateur','inform','prevenu','clotur','ferme']]];
    $('#depFiR').innerHTML=`<ul class="ptl">${P.map(([l,ks])=>`<li><label><input type="checkbox" ${ks.some(k=>t.includes(nk(k)))?'checked':''}>${esc(l)}</label></li>`).join('')}</ul>
     <div><strong>Fiche modèle</strong></div><p class="modele" style="white-space:pre-line">${esc(`Symptôme : ${s.user} (${s.who})
Tests : ${good.map(x=>x[0]).join(' ; ')}
Cause : ${cz?cz[0]:''}
Action : ${fx?fx[0]:''}
Vérification : relancer le test qui échouait et confirmer avec l'utilisateur que tout fonctionne.
Clôture : utilisateur informé, ticket fermé.`)}</p>`};
  $('#depAgain').onclick=()=>depStart(i);
  $('#depAll').onclick=()=>{depList();vHaut()};
  setTimeout(()=>e.scrollIntoView({behavior:'smooth',block:'start'}),50);
}
depList();

