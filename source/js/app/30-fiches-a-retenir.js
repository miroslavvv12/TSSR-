/* ---------- Fiches à retenir ----------
   Fiches rédigées à partir des cours (outils/fiches/*.json) + « mémo express » généré à partir des QCM de niveau 0 à 2. */
const FICHES=/*FICHES_DEBUT*/{{fiches}}/*FICHES_FIN*/;
let fiTheme=QTHEMES.includes(S.pref.fiTheme)||/^Méthode/.test(S.pref.fiTheme)?S.pref.fiTheme:(FICHES[0]||{}).t||QTHEMES[0];
function fiRender(){if(S.plan&&S.plan.d===today()&&fiTheme===S.plan.theme&&!S.plan.c.fiche){S.plan.c.fiche=1;save();planCheck()}
  const nav=$('#fiTheme'),sel=$('#fiSel'),va=t=>{fiTheme=S.pref.fiTheme=t;save();fiRender();vHaut()};
  if(!nav.childElementCount){const G=[['Méthode',[METH.t]],['Mes cours',[...new Set([...FICHES.map(x=>x.t),...CT])].filter(t=>!HCT.includes(t))],['Hors cours',HCT]];
    nav.innerHTML=G.map(([g,L])=>`<h3 aria-level="2">${g}</h3>${L.map(t=>`<button data-v="${esc(t)}">${esc(t)}</button>`).join('')}`).join('');
    sel.innerHTML=G.map(([g,L])=>`<optgroup label="${g}">${L.map(t=>`<option>${esc(t)}</option>`).join('')}</optgroup>`).join('');
    $$('#fiTheme button').forEach(b=>b.onclick=()=>va(b.dataset.v));sel.onchange=()=>va(sel.value)}
  sel.value=fiTheme;$$('#fiTheme button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===fiTheme));
  const M=fiTheme===METH.t,li=p=>M?methCode(typo(esc(p))):typo(esc(p)),F=M?METH:FICHES.find(x=>x.t===fiTheme),hc=HCT.includes(fiTheme),memo=QUIZ.filter(x=>x.t===fiTheme&&x.n<=2).sort((a,b)=>a.n-b.n);
  $('#fiBody').innerHTML=`<div class="fih"><div><span class="eyebrow">${M?'Avant une épreuve pratique':F?'Fiche à retenir':'Mémo express'}${hc?' · hors cours':''}</span><h2 class="ptitle">${typo(esc(fiTheme))}</h2></div><button class="btn primary" id="fiGo">${svgI('quest')}${M?'Monter un réseau':'S\'entraîner sur ce thème'}</button></div>
   ${F?`<p class="intro">${typo(esc(F.intro))}</p><div class="fibl">${F.blocs.map(([h,L])=>`<div class="fib"><h3>${typo(esc(h))}</h3><ul>${L.map(p=>`<li>${li(p)}</li>`).join('')}</ul></div>`).join('')}</div>
     ${F.pieges&&F.pieges.length?`<div class="note"><h3>${svgI('alert')}Pièges et points à vérifier</h3><ul>${F.pieges.map(p=>`<li>${li(p)}</li>`).join('')}</ul></div>`:''}
     <p class="src">Source : ${esc(F.src)}</p>`
    :`<p class="intro">Pas encore de fiche rédigée pour ce thème${hc?' (il n\'est pas dans tes cours)':''}. Voici l'essentiel, tiré des questions de niveau 0 à 2.</p>`}
   ${memo.length?`<div class="fim"><div class="bar"><h3>Mémo express<small>${memo.length} réponses à connaître</small></h3><button class="btn mini" id="fiCache">${svgI('eye')}<span>Cacher les réponses</span></button></div><div class="fiml">${memo.map(x=>`<details open><summary>${typo(esc(x.q))}</summary><p>${typo(esc(x.o[0]))}</p></details>`).join('')}</div></div>`:''}`;
  $('#fiGo').onclick=()=>{if(M)return navBtn('netlab').click();qTheme=S.pref.qTheme=fiTheme;chips('qTheme',qTheme,v=>{qTheme=S.pref.qTheme=v;save();qRefresh()});navBtn('quiz:qcm').click()};
  const c=$('#fiCache');if(c)c.onclick=()=>{const D=$$('#fiBody .fiml details'),o=D.some(d=>d.open);D.forEach(d=>d.open=!o);c.lastChild.textContent=o?'Montrer les réponses':'Cacher les réponses'};
}

