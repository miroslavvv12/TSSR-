function renderDet(){const f=BY[st.cur];if(!f)return;const fav=FAV.includes(f.id);
 const prac=f.ex&&!['asa','wlc'].includes(f.c)&&!['asa','wlc'].includes(f.d),cp=(k,t)=>`<button class="btn mini cl-cp" data-cp="${k}">${t||'Copier'}</button>`;
 let A='',C='';
 if(WHY[f.id])A+=`<div class="card"><h3>Avant les commandes : pourquoi ?</h3><div id="clWhyF"></div></div>`;
 if(f.id==='modes-cli')A+=`<div class="card"><h3>Tous les modes</h3><div>`+Object.values(MODES).map(M=>`<div class="cl-sl"><div class="cm">${esc(M.p)}</div><div class="ds">${esc(M.n)} · ${esc(M.e)}</div></div>`).join('')+'</div></div>';
 if(f.s&&f.s.length)A+=`<div class="card"><h3>Syntaxe</h3><div>`+f.s.map((x,i)=>`<div class="cl-sl"><div class="cm"><span class="pm">${esc(MODES[x[0]]?.p||'')}</span>${esc(x[1])}</div>${cp('s'+i)}<div class="ds">${esc(x[2])}</div></div>`).join('')+'</div>'+(f.p&&f.p.length?`<h4>Paramètres</h4><div class="tabw"><table class="tabl">${f.p.map(r=>`<tr><td><code>${esc(r[0])}</code></td><td>${esc(r[1])}</td></tr>`).join('')}</table></div>`:'')+'</div>';
 if(f.ex)A+=`<div class="card"><div class="bar"><h3>Exemple</h3>${cp('ex','Copier les commandes')}</div><pre class="cl-pre">${exHTML(f.ex)}</pre></div>`;
 if(f.v&&f.v.length)A+=`<div class="card"><h3>Vérifier</h3><div>${f.v.map((v,i)=>`<div class="cl-sl"><div class="cm">${esc(v)}</div>${cp('v'+i)}</div>`).join('')}</div></div>`;
 C+=`<div class="card">${modeBlock(f)}${f.pr&&f.pr.length?`<h4>À faire avant</h4><div class="cl-links">${f.pr.map(id=>link(id)).join('')}</div>`:''}${f.no?`<h4>Pour annuler</h4><p><code>${esc(f.no)}</code></p>`:''}</div>`;
 if(f.pg&&f.pg.length)C+=`<div class="card"><h3>Pièges fréquents</h3><ul class="cl-pg">${f.pg.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div>`;
 const see=(f.see||[]).filter(id=>BY[id]),used=FI.filter(x=>(x.pr||[]).includes(f.id)&&!see.includes(x.id)).map(x=>x.id);
 if(see.length||used.length)C+=`<div class="card"><h3>Voir aussi</h3><div class="cl-links">${see.concat(used).map(id=>link(id)).join('')}</div></div>`;
 g('clDet').innerHTML=`<div class="bar"><button class="btn mini" data-back="1">${svgI('left')}Toutes les fiches</button><div class="actions">${prac?`<button class="btn mini" data-prac="1">${svgI('term')}Pratiquer dans le terminal</button>`:''}<button class="btn mini cl-star" data-fav="${f.id}" aria-pressed="${fav}">${svgI('star')}${fav?'Dans mes favoris':'Ajouter aux favoris'}</button></div></div>
<div class="cl-dh"><span class="eyebrow">${esc(CN[f.c]||'')} · ${esc(DEV[f.d]||DEV.both)}</span><h2 class="ptitle">${esc(f.t)}</h2><p>${esc(f.b)}</p></div>
<div class="cl-dg"><div class="exo">${A}</div><div class="exo">${C}</div></div>
<p class="src">Syntaxe IOS 15 (Catalyst 2960/3560, ISR 1900/4000) ; elle peut varier selon le modèle et la version. Ces fiches sont des notions générales (hors cours), à comparer avec tes cours.</p>`;
 if(WHY[f.id]){const L=WHY[f.id],go=k=>whyBox(g('clWhyF'),L[k],k+1<L.length?()=>go(k+1):null,'Question suivante');go(0)}}
