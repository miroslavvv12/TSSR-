/* ---------- Entretien technique (oral) ----------
   Comme devant le jury : une question, 2 minutes pour répondre à voix haute (des notes possibles), puis les points attendus à cocher.
   Questions : les questions ouvertes (périmètre au choix) + « raconte ton lab » pour les labs Cisco et Linux commencés ou réussis. */
S.orals=S.orals||[];let OR=null,orTimer=null,orScope=S.pref.orScope||'cours';
const OR_N=5,OR_SEC=120;
function labsFaits(){const L=[];const add=(key,labs,sys)=>{const st=parcJson(key).labs||{};
  labs.forEach(l=>{const x=st[l.id];if(l.T&&x&&(x.done||x.n>0))L.push({sys,l})})};
  add('tssr2-cisco',LABT.cisco,'Cisco');add('tssr2-linux',LABT.linux,'Linux');return L}
function orStart(){const Ls=shuffle(labsFaits()).slice(0,2),sel=selThemes(orScope);
  const pool=OUV.filter(x=>sel?sel.includes(x.t):orScope==='all'||!isHC(x));
  const it=[...Ls.map(({sys,l})=>({k:'lab',sys,id:l.id})),...exDraw(pool,OR_N-Ls.length).map(x=>({k:'o',key:qKey(x)}))];
  OR={items:shuffle(it),i:0,res:[],t0:Date.now(),phase:'q',notes:''};if(Ls.length)Mod.quand('labs',orRender);else orRender()}
function orItem(it){if(it.k==='o'){const x=KQ.get(it.key);return x&&{q:x.q,pts:x.p.map(([l,k])=>[l,k]),model:x.r,src:x.s,t:x.t}}
  const labs=it.sys==='Cisco'?CiscoLabs.LABS:LinuxLabs.LABS,l=labs.find(z=>z.id===it.id);if(!l)return null;const T=l.tasks.slice(0,6);
  return{q:`Lab ${it.sys} « ${l.titre} » : explique au jury ce que tu as configuré, dans quel ordre, et comment tu as vérifié que ça marchait.`,
    pts:T.map(t=>[t[0],[]]),model:T.map(t=>`• ${t[0]} → ${t[1].split('\n')[0]}`).join('\n'),src:`Lab ${it.sys} n° ${l.n}`,t:'Lab '+it.sys}}
function orTick(){clearInterval(orTimer);orTimer=setInterval(()=>{const c=$('#orClock');if(!c||!OR||OR.phase!=='q'||!Volet.vu('quiz:oral')){clearInterval(orTimer);return}
  const left=Math.max(0,OR_SEC-Math.floor((Date.now()-OR.q0)/1000));c.textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;c.classList.toggle('low',left<=20);
  if(!left){c.textContent='Temps écoulé';clearInterval(orTimer)}},500)}
function orRender(){const B=$('#orBody');clearInterval(orTimer);
  if(!OR){const nL=labsFaits().length,last=S.orals[0];
    B.innerHTML=LabUI.tete('Entretien technique','À l\'examen, après la mise en situation et le questionnaire, le jury t\'interroge à l\'oral (30 min par bloc) sur ce que tu as fait et sur tes connaissances.')
    +`<div class="exset"><div class="card"><h3>${OR_N} questions, 2 minutes chacune</h3><p>Réponds à voix haute, comme devant le jury. Ensuite, tu coches ce que tu as vraiment dit.</p>
    <h4>Questions sur</h4><div class="chips" id="orScope"><button class="chip" data-v="cours">Mes cours</button><button class="chip" data-v="all">Tout le TSSR</button>${TITRE.blocs.map((b,i)=>`<button class="chip" data-v="bc:${i}">Bloc ${i+1} · ${esc(b.court)}</button>`).join('')}</div>
    <p class="empty">${nL?`Il y aura aussi jusqu'à 2 questions sur tes labs (${nL} lab${nL>1?'s':''} commencé${nL>1?'s':''} ou réussi${nL>1?'s':''}).`:'Fais quelques labs Cisco ou Linux : le jury te demandera aussi de les raconter.'}</p>
    <div class="actions"><button class="btn primary gros" id="orGo">${svgI('mic')}Commencer l'entretien</button></div>
    ${last?`<p class="empty">Dernier entretien : ${+last.p} % des points (${esc(String(last.d)).split('-').reverse().join('/')}).</p>`:''}</div>
    <div class="card"><h3>La méthode</h3><ol class="orm"><li>Reformule la question.</li><li>Réponds dans l'ordre : le contexte, ce que tu as fait, comment tu as vérifié.</li><li>Utilise le bon vocabulaire.</li><li>Si tu ne sais pas, dis-le et explique comment tu chercherais (documentation, commande de vérification).</li></ol></div></div>`;
    chips('orScope',orScope,v=>{orScope=S.pref.orScope=v;save()});$('#orGo').onclick=orStart;return}
  if(OR.i>=OR.items.length){const tot=OR.res.reduce((a,r)=>a+r.t,0),got=OR.res.reduce((a,r)=>a+r.n,0),pc=tot?Math.round(100*got/tot):0;
    if(!OR.saved){OR.saved=1;S.orals.unshift({d:new Date().toISOString().slice(0,10),p:pc});S.orals=S.orals.slice(0,10);save()}
    B.innerHTML=`<div class="card"><span class="eyebrow">Entretien terminé</span><p class="casnote">${pc}<small> %</small></p>
     <p>Tu as cité ${got} point${got>1?'s':''} attendu${got>1?'s':''} sur ${tot}.</p>
     <div class="ths">${OR.res.map(r=>`<div class="jg"><span>${esc(r.q)}</span><span class="jt"><i style="width:${r.t?Math.round(100*r.n/r.t):0}%"></i></span><span class="jv">${r.n} sur ${r.t}</span></div>`).join('')}</div>
     <div class="actions"><button class="btn primary" id="orAgain">Nouvel entretien</button><button class="btn" id="orBack">Changer les réglages</button></div></div>`;
    $('#orAgain').onclick=orStart;$('#orBack').onclick=()=>{OR=null;orRender()};return}
  const it=OR.items[OR.i],x=orItem(it);if(!x){OR.i++;orRender();return}
  const head=`<div class="bar"><span class="eyebrow">Question ${OR.i+1} sur ${OR.items.length} · ${esc(x.t)}</span>${OR.phase==='q'?'<span class="time" id="orClock">2:00</span>':''}</div><div class="q">${typo(esc(x.q))}</div>`;
  if(OR.phase==='q'){OR.q0=OR.q0||Date.now();
    B.innerHTML=`<div class="card">${head}<p class="empty">Réponds à voix haute. Tu peux noter tes idées ici (facultatif).</p><textarea class="oqin" id="orNotes" placeholder="Mes notes…" aria-label="Mes notes">${esc(OR.notes)}</textarea>
     <div class="actions"><button class="btn primary" id="orDone">J'ai fini de répondre</button></div></div>`;
    $('#orNotes').oninput=e=>OR.notes=e.target.value;$('#orDone').onclick=()=>{OR.phase='c';orRender()};orTick();return}
  const t=nrm(OR.notes||'');
  B.innerHTML=`<div class="card">${head}<h4>Points attendus : coche ceux que tu as vraiment dits</h4>
   <ul class="ptl">${x.pts.map(([l,ks],i)=>`<li><label><input type="checkbox" ${ks.some(k=>t.includes(nk(k)))?'checked':''}>${esc(l)}</label></li>`).join('')}</ul>
   <h4>${it.k==='lab'?'Ce que le jury attend (tâches du lab et commandes)':'Réponse modèle'}</h4><p class="modele" style="white-space:pre-line">${esc(x.model)}</p>
   <p class="src">Source : ${esc(x.src)}</p>
   <div class="actions"><button class="btn primary" id="orNext">${OR.i+1<OR.items.length?'Question suivante'+svgI('right'):'Voir mon bilan'}</button></div></div>`;
  $('#orNext').onclick=()=>{dayCount();try{planCount('oral')}catch(e){}save();const c=$$('#orBody .ptl input');OR.res.push({q:x.q,n:c.filter(z=>z.checked).length,t:c.length});OR.i++;OR.phase='q';OR.q0=0;OR.notes='';orRender();vHaut()};
}

