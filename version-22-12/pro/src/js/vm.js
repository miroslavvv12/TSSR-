function vmRender(){const B=$('#vmBody');if(!B||typeof VMLABS==='undefined')return;
  if(vmCur){const l=VMLABS.find(x=>x.id===vmCur);if(l)return vmLab(B,l);vmCur=null}
  const started=VMLABS.some(l=>vmN(l));
  B.innerHTML=LabUI.tete('Labs sur machines virtuelles','Tu travailles sur de vraies machines installées sur ton PC, comme à l\'examen. Chaque étape se vérifie : tu lances une commande de contrôle sur ta VM, tu colles le résultat ici, et l\'appli te dit ce qui manque.','vmNb','Labs réussis')+`
   <details class="card pas" ${started?'':'open'}><summary><span class="exn">${svgI('map')}</span><span>Le plan de ton labo<small>${VM_PLAN.machines.length} machines, un seul réseau</small></span></summary><div class="pasc">
    <p>${esc(VM_PLAN.reseau)}<br>${esc(VM_PLAN.domaine)}</p>
    <div class="ptab"><table class="vmplan"><thead><tr><th>Machine</th><th>Système</th><th>Adresse</th><th>Rôle</th><th>Ressources</th></tr></thead><tbody>${VM_PLAN.machines.map(m=>`<tr>${m.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="empty">Prends un instantané de chaque VM avant chaque lab (VirtualBox, menu Instantanés). En cas d'erreur, tu reviens en arrière en quelques secondes.</p></div></details>
   <div class="lbox" id="vmL"></div>
   <p class="foot">Les labs s'enchaînent et construisent ensemble le réseau d'une petite entreprise : fais-les dans l'ordre. Contenu hors cours, vérifié dans la documentation officielle (Microsoft Learn, manuel VirtualBox, wiki Debian).</p>`;
  LabUI.prog('vmNb',VMLABS.filter(l=>(S.vm[l.id]||{}).done).length,VMLABS.length);
  LabUI.liste($('#vmL'),'vm',VMLABS.map((l,i)=>{const n=vmN(l),st=S.vm[l.id]||{};return{at:`data-vm="${l.id}"`,n:i+1,t:l.titre,st:st.done?'ok':n?'run':'',p:n/l.etapes.length,m:(st.done?'Réussi · ':n?`${n} étape${n>1?'s':''} sur ${l.etapes.length} · `:'')+esc(l.duree)+' · '+esc(l.vms)}}));
  $$('#vmL [data-vm]').forEach(b=>b.onclick=()=>{vmCur=b.dataset.vm;vmRender();vHaut()})}
function vmLab(B,l){const idx=VMLABS.indexOf(l),st=vmSt(l.id),n=vmN(l),T=l.etapes.length,cur=l.etapes.findIndex((_,i)=>!st.ok[i]),lnx=s=>/SRV-LNX/.test(s);
  const num=i=>`<span class="exn${st.ok[i]?' ok':''}">${st.ok[i]?svgI('check'):i+1}</span>`,code=(t,k,lab)=>`<div class="cmdb"><pre>${esc(t)}</pre><button class="tb" data-cp="${k}" title="${lab}">${svgI('copy')}Copier</button></div>`;
  B.innerHTML=`<div class="bar"><button class="btn mini" id="vmBack">${svgI('left')}Tous les labs sur VM</button><span class="score">${n} étape${n>1?'s':''} sur ${T}</span></div>
  <div class="exog etroit"><div class="exol"><div class="card"><span class="eyebrow">Lab ${idx+1} · Bloc ${l.bloc+1}, ${esc(TITRE.blocs[l.bloc].court)}</span><h2 class="ptitle">${esc(l.titre)}</h2><p>${esc(l.but)}</p>
     <span class="track" aria-hidden="true"><i style="width:${Math.round(100*n/T)}%"></i></span>
     <nav class="exnv" aria-label="Étapes du lab">${l.etapes.map((e,i)=>`<button data-go="${i}"${i===cur?' class="cur"':''}>${num(i)}<span>${esc(e.t)}<small>${esc(e.sur)}</small></span></button>`).join('')}</nav>
     <p class="empty">Durée : ${esc(l.duree)}. Machines : ${esc(l.vms)}. Lab hors cours.</p></div></div>
   <div class="exor"><details class="card pas" ${n?'':'open'}><summary><span class="exn">${svgI('book')}</span><span>La notion de ce lab<small>À lire avant de commencer</small></span></summary><div class="pasc"><p>${esc(l.notion.quoi)}</p>
      <h4>Les mots à connaître</h4><dl class="solex">${l.notion.mots.map(([t,d])=>`<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div></details>
    ${l.etapes.map((e,i)=>{const ok=!!st.ok[i];return `<details class="card pas vmstep${ok?' done':''}" data-i="${i}" ${i===cur?'open':''}><summary>${num(i)}<span>${esc(e.t)}<small>Sur ${esc(e.sur)}</small></span></summary><div class="pasc">
      <h4>À faire</h4><ol>${e.faire.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
      <div class="actions"><button class="btn mini" data-h1>${svgI('bulb')}Indice</button>${e.ps?`<button class="btn mini" data-h2>${svgI('term')}La méthode en ligne de commande</button>`:''}</div>
      <div class="sofb" data-b1 hidden><p><b>Rappel.</b> ${esc(e.ind)}</p></div>
      ${e.ps?`<div class="sofb" data-b2 hidden><p><b>Où la taper :</b> ${lnx(e.sur)?'dans le terminal de la machine (en root, ou avec sudo devant)':/Ton PC/.test(e.sur)?'PowerShell sur ton PC (pas dans une VM)':'PowerShell lancé en administrateur (clic droit, puis Exécuter en tant qu\'administrateur)'} sur ${esc(e.sur)}. Les lignes qui commencent par # expliquent la ligne qui suit : inutile de les taper.</p>${code(e.ps,'ps','Copier la méthode')}</div>`:''}
      <h4>Vérifier mon travail</h4>
      ${e.v?`<p>1. Sur <b>${esc(e.sur.replace(/ \(.*\)/,''))}</b>, lance cette commande de contrôle :</p>${code(e.v.cmd,'v','Copier la commande de contrôle')}
       <p>2. Sélectionne tout ce qu'elle affiche, copie, et colle ici :</p>
       <textarea class="oqin" data-out aria-label="Résultat de la commande de contrôle" placeholder="Colle ici le résultat de la commande…" spellcheck="false">${esc((st.o||{})[i]||'')}</textarea>
       <div class="actions"><button class="btn primary" data-chk>Vérifier</button><button class="link" data-man>Je ne peux pas coller le résultat : je confirme que c'est fait</button></div>
       <div class="vmres" aria-live="polite"></div><p class="empty">Résultat attendu : ${esc(e.v.ok)}</p>`
      :`<p>Cette étape se vérifie à l'œil : relis la liste ci-dessus, puis confirme.</p><div class="actions"><button class="btn primary" data-man>${svgI('check')}${ok?'Fait':'C\'est fait'}</button></div>`}
      ${e.err&&e.err.length?`<details class="vmerr"><summary>Erreurs fréquentes (${e.err.length})</summary><dl class="solex">${e.err.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl></details>`:''}
     </div></details>`}).join('')}
    ${st.done?`<div class="card exfin"><h3>Lab réussi</h3><h4>Ce que tu as appris</h4><ul>${l.recap.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      <p class="empty">À l'oral, raconte-le dans l'ordre : contexte, action, vérification. Ce lab peut nourrir ton dossier professionnel, en précisant qu'il s'agit d'un labo d'entraînement.</p>
      <div class="actions">${VMLABS[idx+1]?`<button class="btn primary" id="vmNext">Lab suivant${svgI('right')}</button>`:''}<button class="btn" id="vmDp">${svgI('folder')}Ajouter à mon dossier professionnel</button></div><p class="empty" id="vmDpMsg"></p></div>`:''}
    <details class="card pas"><summary><span class="exn">${svgI('doc')}</span><span>Sources<small>${l.src.length} documentations officielles</small></span></summary><div class="pasc"><ul>${l.src.map(([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul></div></details></div></div>`;
  $('#vmBack').onclick=()=>{vmCur=null;vmRender();vHaut()};
  $$('#vmBody [data-go]').forEach(b=>b.onclick=()=>{const d=B.querySelector(`.vmstep[data-i="${b.dataset.go}"]`);d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'})});
  $$('#vmBody .vmstep').forEach(D=>{const i=+D.dataset.i,e=l.etapes[i],q=x=>D.querySelector(x);
    q('[data-h1]').onclick=()=>{q('[data-b1]').hidden=false};
    if(q('[data-h2]'))q('[data-h2]').onclick=()=>{q('[data-b1]').hidden=false;q('[data-b2]').hidden=false};
    D.querySelectorAll('[data-cp]').forEach(b=>b.onclick=async()=>{const t=b.dataset.cp==='ps'?e.ps:e.v.cmd;let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(x){}if(ok)b.innerHTML=svgI('check')+'Copié';else toast('Copie impossible ici : sélectionne le texte à la main.')});
    const done=()=>{vmMark(l,i);const sc=vY();vmRender();vHaut(sc);toast(vmSt(l.id).done&&vmN(l)===l.etapes.length?'Lab réussi, bravo !':'Étape validée')};
    const ta=q('[data-out]');
    if(ta){ta.oninput=()=>{const o=st.o||(st.o={});o[i]=ta.value.slice(0,4000);save()};
      q('[data-chk]').onclick=()=>{const r=vmCheck(e,ta.value),R=q('.vmres');
        if(!ta.value.trim()){R.innerHTML='<p class="ko">Rien n\'est collé. Lance la commande de contrôle sur ta VM, sélectionne le résultat, copie (Ctrl+C) et colle-le ici (Ctrl+V).</p>';return}
        R.innerHTML=r.res.map(([ok,m])=>ok?'':`<p class="ko">${esc(m)}</p>`).join('')+r.glob.map(m=>`<p class="info">${esc(m)}</p>`).join('')+(r.pass?'<p class="ok">Tout est bon : étape validée.</p>':`<p class="info">${r.res.filter(x=>x[0]).length} point${r.res.filter(x=>x[0]).length>1?'s':''} vérifié${r.res.filter(x=>x[0]).length>1?'s':''} sur ${r.res.length}. Corrige, relance la commande de contrôle et recolle le résultat. Besoin d'aide ? Ouvre « Indice », puis « La méthode en ligne de commande ».</p>`);
        if(r.pass)setTimeout(done,700)}}
    const man=q('[data-man]');if(man)man.onclick=()=>{if(st.ok[i])return;if(e.v&&!man.dataset.arm){man.dataset.arm=1;man.textContent='Confirmer : l\'étape est faite et vérifiée sur ma VM';return}done()}});
  if($('#vmDp'))$('#vmDp').onclick=()=>{S.dp=S.dp||[];if(S.dp.some(x=>x.vm===l.id)){$('#vmDpMsg').textContent='Déjà dans ton dossier professionnel (page « Dossier pro »).';return}
    S.dp.push({id:'dp'+Date.now(),vm:l.id,b:l.bloc,titre:'Labo d\'entraînement · '+l.titre,
      taches:`Objectif : ${l.but}\n`+l.etapes.map(e=>`- ${e.t} (${e.sur})`).join('\n')+'\n- Vérification de chaque étape par une commande de contrôle.',
      moyens:`Machines virtuelles VirtualBox (${l.vms}), ${/SRV-LNX/.test(l.vms)?'Debian, terminal, SSH':'Windows Server 2025, consoles d\'administration, PowerShell'}, documentation officielle.`,
      avec:'Seul, en autoformation (labo personnel).',contexte:'Labo d\'entraînement sur machines virtuelles pendant la formation TSSR.',infos:'',d:new Date().toISOString().slice(0,10)});
    save();$('#vmDpMsg').textContent='Ajouté : complète-le dans « Dossier pro » (le jury attend surtout ton travail réel en entreprise).'};
  if($('#vmNext'))$('#vmNext').onclick=()=>{vmCur=VMLABS[idx+1].id;vmRender();vHaut()}}
