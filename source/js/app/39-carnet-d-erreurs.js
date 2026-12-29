/* ---------- Carnet d'erreurs (PC) : S.errs = [{k:'q', id: qKey, r: réponse choisie, n, d} | {k:'cisco'|'linux', lab, ln, lt, cmd, tip, task, n, d}], le plus récent en premier, 150 maximum.
   Rempli par qAnswer et les cartes (QCM ratés) et par les labs (window.TSSRErr, commandes refusées dans les labs). « Compris ✓ » retire l'erreur. */
function errAdd(e){S.errs=S.errs||[];const key=x=>x.k==='q'?'q|'+x.id:x.k+'|'+x.lab+'|'+x.cmd.toLowerCase();const k=key(e),o=S.errs.find(x=>key(x)===k);
  if(o){o.n=(o.n||1)+1;o.d=Date.now();if(e.r!==undefined)o.r=e.r;if(e.tip)o.tip=e.tip;S.errs=[o,...S.errs.filter(x=>x!==o)]}else S.errs.unshift(Object.assign(e,{n:1,d:Date.now()}));
  S.errs=S.errs.slice(0,150);save();errCount()}
/* Fenêtres Windows ('win') et NAT ('nat') : même carnet et mêmes scores que le reste */
window.TSSRErrAdd=e=>{try{errAdd(e)}catch(x){}};Object.assign(window,{tally,goQuiz});
window.TSSRErr=e=>{try{if(e&&e.cmd)errAdd(e)}catch(x){}};
/* Le nombre du menu : les exercices à faire s'il y en a, sinon tout ce qui a été noté */
function errCount(){const e=$('#errCnt');if(e)e.textContent=erDues().length||(S.errs||[]).length||''}
let errFil='all';
function errRender(){erRender();const L=(S.errs||[]).map(e=>e.k==='q'?Object.assign({},e,{x:QUIZ.find(x=>qKey(x)===e.id)}):e).filter(e=>e.k!=='q'||e.x),n=k=>L.filter(e=>e.k===k).length;
  $('#errF').innerHTML=[['all','Tout',L.length],['q','QCM',n('q')],['cisco','Labs Cisco',n('cisco')],['linux','Labs Linux',n('linux')],['net','Monter un réseau',n('net')],['nat','NAT / PAT',n('nat')],['win','Droits et serveurs',n('win')],['ecf','Atelier',n('ecf')]].map(([v,t,c])=>`<button data-v="${v}">${t} <span>${c}</span></button>`).join('');
  chips('errF',errFil,v=>{errFil=v;errRender()});
  const V=L.filter(e=>errFil==='all'||e.k===errFil),when=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  $('#errList').innerHTML=V.length?V.map((e,i)=>{const meta=(ic,t)=>`<div class="erm">${svgI(ic)}<b>${t}</b><span>${when(e.d)}${e.n>1?` · ${+e.n} fois`:''}</span></div>`,ok=`<button class="btn mini" data-eo="${i}">${svgI('check')}Compris</button>`;
    if(e.k==='q'){const x=e.x,ri=e.r!=null?x.o.indexOf(e.r):-1,why=ri>0&&x.x?x.x[ri-1]:'';
      return`<div class="card errc">${meta('quest',esc(x.t))}<div class="q">${typo(esc(x.q))}</div>
      <div class="erd"><div class="ko"><h4>Ta réponse</h4><p>${e.r!=null&&ri!==0?esc(e.r):'Tu ne savais pas.'}</p>${why?`<small>${typo(esc(why))}</small>`:''}</div><div class="ok"><h4>Bonne réponse</h4><p><strong>${typo(esc(x.o[0]))}</strong></p></div></div>
      ${x.e?`<p>${typo(esc(x.e))}</p>`:''}${vfBox(x)}${x.s?`<p class="src">${typo(esc(x.s))}</p>`:''}
      <div class="actions">${ok}<button class="btn mini" data-eq="${i}">Refaire des QCM sur ce thème</button></div></div>`}
    const F={net:['net','Monter un réseau'],nat:['globe','NAT / PAT'],win:['win','Droits et serveurs'],ecf:['net',esc(e.ln||'Atelier')]}[e.k];
    if(F)return`<div class="card errc">${meta(F[0],`${F[1]} · ${esc(e.lt)}`)}
      <div class="q">${typo(esc(e.cmd))}</div><div class="erd"><div class="ko"><h4>Ce qui n'allait pas</h4><p>${typo(esc(e.tip||''))}</p></div>${e.fix?`<div class="ok"><h4>À faire</h4><p>${typo(esc(e.fix))}</p></div>`:''}</div>
      <div class="actions">${ok}<button class="btn mini" data-ew="${i}">Rouvrir l'exercice</button></div></div>`;
    return`<div class="card errc">${meta(e.k==='cisco'?'router':'linux',`Lab ${e.k==='cisco'?'Cisco':'Linux'} ${esc(e.ln)} · ${esc(e.lt)}`)}
      ${e.task?`<div class="q">${typo(esc(e.task))}</div>`:''}<div class="erd"><div class="ko"><h4>Tu as tapé</h4><p><code>${esc(e.cmd)}</code></p></div><div class="ok"><h4>Conseil</h4><p>${typo(esc(e.tip))}</p></div></div>
      <div class="actions">${ok}<button class="btn mini" data-ed="${i}">Décoder la commande</button><button class="btn mini" data-el="${i}">Rouvrir le lab</button></div></div>`}).join('')
    :`<div class="vide">${svgI(L.length?'search':'award')}<p>${L.length?'Rien dans cette catégorie.':'Aucune erreur pour le moment. Elles arriveront ici toutes seules, au fil des QCM et des labs.'}</p></div>`;
  const nav=t=>$(`#sideNav button[data-tab="${t}"]`).click();
  $$('#errList [data-eo]').forEach(b=>b.onclick=()=>{const e=V[+b.dataset.eo];S.errs=(S.errs||[]).filter(x=>!(x.k===e.k&&x.d===e.d&&(x.id||x.cmd)===(e.id||e.cmd)));save();errCount();errRender()});
  $$('#errList [data-eq]').forEach(b=>b.onclick=()=>goQuiz(V[+b.dataset.eq].x.t,'qcm'));
  $$('#errList [data-ed]').forEach(b=>b.onclick=()=>{const e=V[+b.dataset.ed];decOpen(e.cmd,e.k)});
  $$('#errList [data-ew]').forEach(b=>b.onclick=()=>{const e=V[+b.dataset.ew];if(e.k==='net')return actOuvre('net',e.lab);const [t,m,f]={win:['drt','droits',()=>WINSIM_OPEN(e.lab)],nat:['natg','nat',()=>NATG_OPEN(e.lab)],ecf:['atelier','atelier',()=>ECF_OPEN(...e.lab.split(':'))]}[e.k];nav(t);Mod.quand(m,()=>setTimeout(f,0))});
  $$('#errList [data-el]').forEach(b=>b.onclick=()=>{const e=V[+b.dataset.el];nav(e.k);Mod.quand('labs',()=>{const s=$(`#${e.k==='cisco'?'ci':'lx'}Labs .sc[data-v="${e.lab}"]`);s&&s.click()})});
  }
