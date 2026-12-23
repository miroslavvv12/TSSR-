function planRender(){const P=plan(),{L,n}=planCheck(),min=L.filter(x=>!x.ok).reduce((a,x)=>a+x.min,0),nx=L.find(x=>!x.ok),D=planDur(),fini=n===L.length,o=P.les&&parcGet(P.les),log=(S.planLog||[]).slice(0,14),A=parcAll();
  const PARTS={1:'Échauffement',2:P.les?'Apprendre':`Thème : ${P.theme}`,3:'Pratiquer',4:'Valider',5:'Entretenir'};
  const step=(x,t)=>`<div class="plstep${x.ok?' ok':x===nx?' nx':''}"><span class="hr">${t}</span><span class="mk" aria-hidden="true">${svgI(x.ok?'check':x.ic)}</span><span class="tx"><b>${esc(x.t)}${x.ok?'<span class="sr-only"> (fait)</span>':''}</b><span>${esc(x.sub)}${x.cnt?` ${x.cnt}.`:''}</span></span><span class="mn">${x.min} min</span>${x.ok?'':`<button class="btn${x===nx?' primary':''}" data-pg="${esc(x.k)}">${x===nx?'Commencer':'Ouvrir'}</button>`}</div>`;
  /* Heures prévues : on part de maintenant pour ce qui reste à faire */
  let t=Date.now(),cum=0,pz=false,oid=P.les,last='',body='';const hm=()=>new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  for(const x of L){if(D===120&&!pz&&cum>=40){pz=true;const fait=L.slice(L.indexOf(x)).every(y=>y.ok);body+=`<div class="plstep pz"><span class="hr">${x.ok||fait?'':hm()}</span><span class="mk" aria-hidden="true">${svgI('cup')}</span><span class="tx"><b>Pause</b><span>Lève-toi, bois de l'eau, regarde au loin.</span></span><span class="mn">5 min</span></div>`;if(!x.ok)t+=3e5}
    if(x.oid&&x.oid!==oid){oid=x.oid;last='';body+=`<h3 class="plnext">Ensuite : ${esc(parcGet(oid).x.t)}</h3>`}if(x.part!==last){body+=`<div class="plpart">${esc(PARTS[x.part])}</div>`;last=x.part}
    body+=step(x,x.ok?'':hm());cum+=x.min;if(!x.ok)t+=x.min*6e4}
  const tmOn=S.tm&&!S.tm.end,nom={120:'2 h',60:'1 h',30:'30 min'}[D],more=fini&&(!P.les||parcNext());
  $('#plBody').innerHTML=`<div class="plgrid"><div class="card plcard"><div class="plt"><div><span class="eyebrow">Séance de ce soir</span><h2 class="ptitle">${esc(P.lt||P.theme)}</h2>${o?`<p class="empty">Étape ${A.findIndex(x=>x.id===o.id)+1} sur ${A.length} · ${esc(o.E.t)}</p>`:''}</div>
      <div class="hodur"><span class="empty" id="plDurL">Ce soir, j'ai</span><div class="seg" id="plDur" role="group" aria-labelledby="plDurL">${[['120','2 h'],['60','1 h'],['30','30 min']].map(([v,t])=>`<button data-v="${v}" aria-pressed="${v===String(D)}">${t}</button>`).join('')}</div></div></div>
     <div class="serbar"><span class="track" aria-hidden="true"><i style="width:${Math.round(100*n/L.length)}%"></i></span><span>${n} sur ${L.length}</span></div>
     <div class="plsteps">${body}</div>
     <p class="empty">${fini?'Séance terminée, bravo. Dormir aide à retenir : arrête-toi là si tu es fatigué.':`Encore ${minTxt(min)} environ, fin vers ${hm()}. Si tu t'arrêtes avant, tu reprendras ici.`}${L.rest?` ${L.rest} exercice${L.rest>1?'s':''} de cette étape reste${L.rest>1?'nt':''} pour un prochain soir.`:''}</p>
     ${more?'<div class="actions"><button class="btn" id="plMore">J\'ai encore de l\'énergie : continuer</button></div>':''}</div>
    <div class="plcol"><div class="card"><span class="eyebrow">${svgI('timer')}Minuteur</span><p>${tmOn?'Il tourne : le temps restant s\'affiche en bas de l\'écran.':`Il compte ${nom} et te prévient pour la pause et la fin.`}</p><div class="actions"><button class="btn" id="plTm"${tmOn?' disabled':''}>${tmOn?'Minuteur en cours':`Lancer (${nom})`}</button></div></div>
     ${log.length?`<div class="card"><span class="eyebrow">${svgI('cal')}Mes dernières soirées</span><ul class="plhist">${log.slice(0,8).map(h=>`<li class="${h.done?'ok':''}">${svgI(h.done?'check':'clock')}<span>${esc(h.theme)}</span><small>${new Date(h.d*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})}</small></li>`).join('')}</ul></div>`:''}${remCard()}</div></div>`;
  remBind();
  $$('#plDur button').forEach(b=>b.onclick=()=>{S.pref.planDur=b.dataset.v;save();planRender()});
  $('#plTm').onclick=()=>{if(!(S.tm&&!S.tm.end))tmStart(planDur());planRender()};
  $$('#plBody [data-pg]').forEach(b=>b.onclick=()=>planGo(b.dataset.pg));
  if($('#plMore'))$('#plMore').onclick=()=>{planMore();planRender();vHaut()}}
function remCard(){const t=S.pref.remT||'18:30',dd=S.pref.remD||'tous';
  return `<div class="card"><span class="eyebrow">${svgI('bell')}Rappel dans mon calendrier</span>
   <div class="bar" style="justify-content:flex-start"><label class="lig">Heure <input type="time" id="remT" value="${t}" class="sein"></label><div class="chips" id="remD"><button class="chip" data-v="tous">Tous les jours</button><button class="chip" data-v="sem">Du lundi au vendredi</button></div></div>
   <div class="actions"><button class="btn" id="remGo">Créer le rappel</button></div>
   <p class="empty" id="remMsg">L'appli crée un petit fichier calendrier (.ics) : ouvre-le et accepte l'ajout.</p></div>`}
