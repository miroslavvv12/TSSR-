function planRender(){const P=plan(),{L,n}=planCheck(),min=L.filter(x=>!x.ok).reduce((a,x)=>a+x.min,0),nx=L.find(x=>!x.ok),D=planDur(),fini=n===L.length,o=P.les&&parcGet(P.les),log=(S.planLog||[]).slice(0,14);
  const PARTS={1:'Échauffement',2:P.les?'Apprendre':`Thème : ${P.theme}`,3:'Pratiquer',4:'Valider',5:'Entretenir'};
  const step=x=>`<div class="plstep ${x.ok?'ok':''}"><span class="mk" aria-hidden="true">${x.ok?'✓':x.ic}</span><span class="tx"><b>${esc(x.t)}</b><span>${esc(x.sub)}${x.cnt?` · ${x.cnt}`:''} · ~${x.min} min</span></span>${x.ok?'':`<button class="btn${x===nx?' primary':''}" data-pg="${esc(x.k)}">${x===nx?'Commencer':'Ouvrir'}</button>`}</div>`;
  let body='',last='',cum=0,pz=false,oid=P.les;for(const x of L){if(D===120&&!pz&&cum>=40){pz=true;body+='<div class="plstep"><span class="mk" aria-hidden="true">☕</span><span class="tx"><b>Pause de 5 minutes</b><span>Lève-toi, bois de l\'eau, regarde au loin.</span></span></div>'}
    if(x.oid&&x.oid!==oid){oid=x.oid;last='';body+=`<h3 class="plnext">Ensuite : ${esc(parcGet(oid).x.t)}</h3>`}if(x.part!==last){body+=`<div class="plpart">${esc(PARTS[x.part])}</div>`;last=x.part}body+=step(x);cum+=x.min}
  const tmOn=S.tm&&!S.tm.end,nom={120:'2 h',60:'1 h',30:'30 min'}[D],more=fini&&(!P.les||parcNext());
  $('#plBody').innerHTML=`<div class="card"><h2 class="ptitle">${esc(P.lt||P.theme)}</h2>
    ${o?`<p class="empty" style="margin:0">Étape ${parcAll().findIndex(x=>x.id===o.id)+1}/${parcAll().length} de ton parcours · ${esc(o.E.t)}</p>`:''}
    <div class="casopt"><div class="pcsem"><span class="empty">Ce soir, j'ai</span><div class="chips" id="plDur"><button class="chip" data-v="120">2 h</button><button class="chip" data-v="60">1 h</button><button class="chip" data-v="30">30 min, je suis fatigué</button></div></div>
     <button class="btn" id="plTm">${tmOn?'Minuteur en cours':`Lancer le minuteur (${nom})`}</button></div>
    <div class="serbar"><span class="track" aria-hidden="true"><i style="width:${Math.round(100*n/L.length)}%"></i></span><span>${n}/${L.length}</span></div>
    <div>${body}</div>
    <p class="empty" style="margin:0">${fini?'Séance terminée, bravo. Dormir aide à retenir : arrête-toi là si tu es fatigué.':`Encore ${min} minutes environ. Si tu t'arrêtes avant la fin, tu reprendras ici.`}${L.rest?` ${L.rest} exercice${L.rest>1?'s':''} de cette étape reste${L.rest>1?'nt':''} pour un prochain soir.`:''}</p>
    ${more?'<div class="actions"><button class="btn" id="plMore">J\'ai encore de l\'énergie : continuer</button></div>':''}</div>
   ${log.length?`<div class="card"><h3 style="margin:0">Mes dernières soirées</h3><div class="plhist">${log.map(h=>`<div class="${h.done?'ok':''}">${h.done?'✓':'○'} ${new Date(h.d*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} · ${esc(h.theme)}</div>`).join('')}</div></div>`:''}`;
  $('#plBody').insertAdjacentHTML('beforeend',remCard());remBind();
  chips('plDur',String(D),v=>{S.pref.planDur=v;save();planRender()});
  $('#plTm').onclick=()=>{if(!(S.tm&&!S.tm.end))tmStart(planDur());planRender()};
  $$('#plBody [data-pg]').forEach(b=>b.onclick=()=>planGo(b.dataset.pg));
  if($('#plMore'))$('#plMore').onclick=()=>{planMore();planRender();window.scrollTo({top:0})}}
