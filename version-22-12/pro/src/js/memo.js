function fiRender(){if(S.plan&&S.plan.d===today()&&fiTheme===S.plan.theme&&!S.plan.c.fiche){S.plan.c.fiche=1;save();planCheck()}
  const nav=$('#fiTheme'),sel=$('#fiSel'),va=t=>{fiTheme=S.pref.fiTheme=t;save();fiRender();vHaut()};
  if(!nav.childElementCount){const G=[['Mes cours',[...new Set([...FICHES.map(x=>x.t),...CT])].filter(t=>!HCT.includes(t))],['Hors cours',HCT]];
    nav.innerHTML=G.map(([g,L])=>`<h3>${g}</h3>${L.map(t=>`<button data-v="${esc(t)}">${esc(t)}</button>`).join('')}`).join('');
    sel.innerHTML=G.map(([g,L])=>`<optgroup label="${g}">${L.map(t=>`<option>${esc(t)}</option>`).join('')}</optgroup>`).join('');
    $$('#fiTheme button').forEach(b=>b.onclick=()=>va(b.dataset.v));sel.onchange=()=>va(sel.value)}
  sel.value=fiTheme;$$('#fiTheme button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===fiTheme));
  const F=FICHES.find(x=>x.t===fiTheme),hc=HCT.includes(fiTheme),memo=QUIZ.filter(x=>x.t===fiTheme&&x.n<=2).sort((a,b)=>a.n-b.n);
  $('#fiBody').innerHTML=`<div class="fih"><div><span class="eyebrow">${F?'Fiche à retenir':'Mémo express'}${hc?' · hors cours':''}</span><h2 class="ptitle">${esc(fiTheme)}</h2></div><button class="btn primary" id="fiGo">${svgI('quest')}S'entraîner sur ce thème</button></div>
   ${F?`<p class="intro">${esc(F.intro)}</p><div class="fibl">${F.blocs.map(([h,L])=>`<div class="fib"><h3>${esc(h)}</h3><ul>${L.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div>`).join('')}</div>
     ${F.pieges&&F.pieges.length?`<div class="note"><h3>${svgI('alert')}Pièges et points à vérifier</h3><ul>${F.pieges.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div>`:''}
     <p class="src">Source : ${esc(F.src)}</p>`
    :`<p class="intro">Pas encore de fiche rédigée pour ce thème${hc?' (il n\'est pas dans tes cours)':''}. Voici l'essentiel, tiré des questions de niveau 0 à 2.</p>`}
   ${memo.length?`<div class="fim"><div class="bar"><h3>Mémo express<small>${memo.length} réponses à connaître</small></h3><button class="btn mini" id="fiCache">${svgI('eye')}<span>Cacher les réponses</span></button></div><div class="fiml">${memo.map(x=>`<details open><summary>${esc(x.q)}</summary><p>${esc(x.o[0])}</p></details>`).join('')}</div></div>`:''}`;
  $('#fiGo').onclick=()=>{qTheme=S.pref.qTheme=fiTheme;chips('qTheme',qTheme,v=>{qTheme=S.pref.qTheme=v;save();qRefresh()});navBtn('quiz:qcm').click()};
  const c=$('#fiCache');if(c)c.onclick=()=>{const D=$$('#fiBody .fiml details'),o=D.some(d=>d.open);D.forEach(d=>d.open=!o);c.lastChild.textContent=o?'Montrer les réponses':'Cacher les réponses'};
}
function gloRender(){const L=gloBuild(),q=nk(glQ.trim()),F=q?L.filter(g=>nk(g.t+' '+g.d).includes(q)):L,G=new Map();
  F.forEach(g=>{const l=gloLetter(g.t);G.has(l)?G.get(l).push(g):G.set(l,[g])});
  $('#glLet').innerHTML=[...new Set(L.map(g=>gloLetter(g.t)))].map(l=>`<button data-l="${l}"${G.has(l)?'':' disabled'}>${l}</button>`).join('');
  $$('#glLet button').forEach(b=>b.onclick=()=>{const e=$(`#glList [data-l="${b.dataset.l}"]`);e&&e.scrollIntoView({block:'start'})});
  $('#glN').textContent=q?`${F.length} mot${F.length>1?'s':''} sur ${L.length}`:`${L.length} mots`;
  $('#glList').innerHTML=F.length?[...G].map(([l,T])=>`<div class="glg" data-l="${l}"><h3>${l}</h3><div class="gll">${T.map(g=>`<div class="glterm"><b>${esc(g.t)}</b><p>${esc(g.d)}</p><small>${esc(g.e)}</small><small class="src">${esc(g.th)}${g.hc?' · hors cours':''} · ${esc(g.s)}</small></div>`).join('')}</div></div>`).join(''):'<p class="empty">Aucun mot ne correspond.</p>';
  $('#glList').insertAdjacentHTML('beforeend','<p class="empty">Il manque un mot ? Signale-le-moi : je l\'ajouterai à partir de tes cours.</p>')}
function vfRender(){const q=nk(vfQ.trim()),L=VERIF.filter(f=>!q||nk(f.th+' '+(f.c||'')+' '+f.v).includes(q)),N=L.filter(f=>f.k!=='ok'),O=L.filter(f=>f.k==='ok');
  $('#vfN').textContent=`${L.length} point${L.length>1?'s':''}`;
  $('#vfBody').innerHTML=([...new Set(N.map(f=>f.th))].map(t=>`<div class="card vft"><h3>${esc(t)}</h3>${N.filter(f=>f.th===t).map(f=>`<div class="vfi"><div class="vfc"><h4>Ton cours</h4><p>${esc(f.c)}</p></div><div><h4>${svgI('check')}En vrai</h4><p>${esc(f.v)}</p>${vfSrc(f)}</div></div>`).join('')}</div>`).join('')
   +(O.length?`<div class="card vft"><h3>Confirmés : tu peux les apprendre tels quels</h3>${O.map(f=>`<div class="vfi un"><div><h4>${esc(f.th)}</h4><p>${esc(f.v)}</p>${vfSrc(f)}</div></div>`).join('')}</div>`:''))||'<p class="empty">Rien pour cette recherche.</p>'}
function errRender(){const L=(S.errs||[]).map(e=>e.k==='q'?Object.assign({},e,{x:QUIZ.find(x=>qKey(x)===e.id)}):e).filter(e=>e.k!=='q'||e.x),n=k=>L.filter(e=>e.k===k).length;
  $('#errF').innerHTML=[['all','Tout',L.length],['q','QCM',n('q')],['cisco','Labs Cisco',n('cisco')],['linux','Labs Linux',n('linux')]].map(([v,t,c])=>`<button data-v="${v}">${t} <span>${c}</span></button>`).join('');
  chips('errF',errFil,v=>{errFil=v;errRender()});
  const V=L.filter(e=>errFil==='all'||e.k===errFil),when=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  $('#errList').innerHTML=V.length?V.map((e,i)=>{const meta=(ic,t)=>`<div class="erm">${svgI(ic)}<b>${t}</b><span>${when(e.d)}${e.n>1?` · ${e.n} fois`:''}</span></div>`,ok=`<button class="btn mini" data-eo="${i}">${svgI('check')}Compris</button>`;
    if(e.k==='q'){const x=e.x,ri=e.r!=null?x.o.indexOf(e.r):-1,why=ri>0&&x.x?x.x[ri-1]:'';
      return`<div class="card errc">${meta('quest',esc(x.t))}<div class="q">${esc(x.q)}</div>
      <div class="erd"><div class="ko"><h4>Ta réponse</h4><p>${e.r!=null&&ri!==0?esc(e.r):'Tu ne savais pas.'}</p>${why?`<small>${esc(why)}</small>`:''}</div><div class="ok"><h4>Bonne réponse</h4><p><strong>${esc(x.o[0])}</strong></p></div></div>
      ${x.e?`<p>${esc(x.e)}</p>`:''}${vfBox(x)}${x.s?`<p class="src">${esc(x.s)}</p>`:''}
      <div class="actions">${ok}<button class="btn mini" data-eq="${i}">Refaire des QCM sur ce thème</button></div></div>`}
    return`<div class="card errc">${meta(e.k==='cisco'?'router':'linux',`Lab ${e.k==='cisco'?'Cisco':'Linux'} ${e.ln} · ${esc(e.lt)}`)}
      ${e.task?`<div class="q">${esc(e.task)}</div>`:''}<div class="erd"><div class="ko"><h4>Tu as tapé</h4><p><code>${esc(e.cmd)}</code></p></div><div class="ok"><h4>Conseil</h4><p>${esc(e.tip)}</p></div></div>
      <div class="actions">${ok}<button class="btn mini" data-ed="${i}">Décoder la commande</button><button class="btn mini" data-el="${i}">Rouvrir le lab</button></div></div>`}).join('')
    :`<div class="vide">${svgI(L.length?'search':'award')}<p>${L.length?'Rien dans cette catégorie.':'Aucune erreur pour le moment. Elles arriveront ici toutes seules, au fil des QCM et des labs.'}</p></div>`;
  const nav=t=>$(`#sideNav button[data-tab="${t}"]`).click();
  $$('#errList [data-eo]').forEach(b=>b.onclick=()=>{const e=V[+b.dataset.eo];S.errs=(S.errs||[]).filter(x=>!(x.k===e.k&&x.d===e.d&&(x.id||x.cmd)===(e.id||e.cmd)));save();errCount();errRender()});
  $$('#errList [data-eq]').forEach(b=>b.onclick=()=>goQuiz(V[+b.dataset.eq].x.t,'qcm'));
  $$('#errList [data-ed]').forEach(b=>b.onclick=()=>{const e=V[+b.dataset.ed];decOpen(e.cmd,e.k)});
  $$('#errList [data-el]').forEach(b=>b.onclick=()=>{const e=V[+b.dataset.el];nav(e.k);const s=$(`#${e.k==='cisco'?'ci':'lx'}Labs .sc[data-v="${e.lab}"]`);s&&s.click()});
  }
function decShow(){const raw=$('#decIn').value.trim(),O=$('#decOut');O.hidden=!raw;if(!raw){O.innerHTML='';return}
  const k=decK==='auto'?decGuess(raw):decK,r=k==='linux'?decLinux(raw):decCisco(raw),lin=r.k==='linux';
  const rows=`<dl class="dec-w">${r.rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`,tete=`<div class="bar"><div class="dec-line">${esc(raw)}</div><span class="tag">${svgI(lin?'linux':'router')}${lin?'Linux':'Cisco'}</span></div>`;
  if(lin){O.innerHTML=`<div class="card">${tete}${rows}
    <p class="empty">Forme générale : commande -options cible. Dans le terminal de l'appli, « man ${esc(r.main||'')} » rappelle l'aide de la commande.</p></div>`;return}
  const M=CLIB.MODES,f=r.f,ln=r.ln,mk=ln&&M[ln[0]];
  const chain=k=>{const a=[];let m=k;while(m&&M[m]){a.unshift(m);m=M[m].from}return a};
  O.innerHTML=`<div class="card">${tete}
    <p class="dec-r ${ln?'ok':'ko'}">${ln?`${r.neg?'<b>Avec « no » : annule.</b> ':''}${esc(ln[2])}`:'Je ne retrouve pas cette commande dans les fiches Cisco. Les mots connus sont quand même expliqués ci-dessous.'}</p>
    ${rows}
    <div class="dec-d">${mk?`<div><h4>Où la taper</h4><p>${esc(mk.n)} <code>${esc(mk.p)}</code></p><p class="empty">Pour y aller : ${chain(ln[0]).filter(x=>x!=='ue').map(x=>`<kbd>${esc(M[x].e)}</kbd>`).join(' puis ')||'tu y es dès la connexion'}</p></div>`:''}
    ${f&&f.no&&!r.neg?`<div><h4>Pour l'annuler</h4><p>${esc(f.no)}</p></div>`:''}
    ${f&&f.pg&&f.pg.length?`<div><h4>Pièges</h4><ul>${f.pg.slice(0,3).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
    ${f?`<div><h4>La fiche</h4><p>${esc(f.b||'')}</p><button class="btn mini" id="decFiche">${svgI('lib')}${esc(f.t)}</button></div>`:''}</div></div>`;
  const b=$('#decFiche');if(b)b.onclick=()=>{$('#sideNav button[data-tab="clib"]').click();CLIB.open(f.id)}}
function decModes(){if(!window.CLIB)return'';const M=CLIB.MODES,box=k=>`<div class="dec-box"><b>${esc(M[k].p)}</b><span>${esc(M[k].n)}</span></div>`,arr=t=>`<div class="dec-arr"><kbd>${esc(t)}</kbd>${svgI('right')}</div>`;
  const subs=Object.keys(M).filter(k=>M[k].from==='gc');
  return`<div class="dec-row">${box('ue')}${arr('enable')}${box('pe')}${arr('configure terminal')}${box('gc')}</div>
   <h4>Depuis la configuration globale, selon la commande que tu tapes</h4>
   <div class="dec-subs">${subs.map(k=>`<div class="dec-box"><b>${esc(M[k].p)}</b><span>${esc(M[k].n)}</span><kbd>${esc(M[k].e)}</kbd></div>`).join('')}</div>
   <p class="empty">Pour redescendre : <kbd>exit</kbd> remonte d'un niveau, <kbd>end</kbd> (ou Ctrl+Z) revient directement à <b>#</b>. Les <kbd>show</kbd> se tapent en <b>#</b> ; depuis la configuration, ajoute <kbd>do</kbd> devant.</p>`}
function decRender(){const ex=$('#decEx');if(!ex.dataset.ok){ex.dataset.ok=1;ex.innerHTML='<span class="lout">Exemples</span>'+DEC_EX.map(x=>`<button class="chip mono" data-x="${esc(x)}">${esc(x)}</button>`).join('');
    $$('#decEx [data-x]').forEach(b=>b.onclick=()=>{$('#decIn').value=b.dataset.x;decShow()});$('#decIn').addEventListener('input',decShow)}
  chips('decK',decK,v=>{decK=v;decShow()});$('#decModesB').innerHTML=decModes();decShow()}
function tmTick(){let e=$('#ecfTimer');const t=S.tm;if(!t){if(e)e.remove();return}
  if(!e){e=document.createElement('div');e.id='ecfTimer';e.setAttribute('role','timer');document.body.appendChild(e);
    e.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.t==='p')tmPause();if(b.dataset.t==='x')tmStop();if(b.dataset.t==='g')$(`#sideNav button[data-tab="${'plan'}"]`).click()}}
  const el=tmEl(),D=t.dur*60000,brk=Math.floor(el/(45*60000));
  if(!t.end&&el>=D){t.end=1;save();toast('Ta soirée de révision est finie ! Repose-toi, ça aide à retenir.')}
  else if(!t.pz&&brk>t.br&&el<D){t.br=brk;save();toast('45 minutes : fais une pause de 5 minutes (lève-toi, bois de l\'eau).')}
  const pzm=t.pz?Date.now()-t.pz:0;if(t.pz&&pzm>=5*60000&&!t.pzw){t.pzw=1;save();toast('5 minutes de pause : on reprend !')}if(!t.pz)t.pzw=0;
  const k=t.end?'e':t.pz?'p':'r';if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=`<button class="tmo" data-t="g" title="Ouvrir ma séance">${svgI(t.end?'check':t.pz?'cup':'timer')}<span class="tmt"></span></button>${t.end?'':`<button class="tb" data-t="p" title="${t.pz?'Reprendre':'Pause'}" aria-label="${t.pz?'Reprendre':'Mettre en pause'}">${svgI(t.pz?'play':'pause')}</button>`}<button class="tb" data-t="x" title="Arrêter le minuteur" aria-label="Arrêter le minuteur">${svgI('x')}</button>`}
  e.classList.toggle('brk',!!t.pz);e.querySelector('.tmt').textContent=t.end?'Soirée finie':t.pz?`Pause ${tmF(pzm)}`:`${tmF(el)} sur ${tmF(D)}`}
