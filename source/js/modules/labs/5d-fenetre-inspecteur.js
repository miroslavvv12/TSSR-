/* =====================================================================
   Inspecteur de paquets, l'affichage : arrêter le temps, avancer d'un appareil à l'autre, lire ce que chacun fait. Le calcul est dans 5c-inspecteur.js.
   InspecteurUI.monte({ svg: () => le schéma, pos: id => {x, y}, dit(texte, échec) }) → un lecteur pour ce schéma :
     charge(t, { vite, fin, tete, bloc })   prend un trajet ; vite : le parcourt d'abord sans s'arrêter, puis fin()
     dessine(zone)                          affiche l'étape dans la zone (onglet « Trajet »)
     replace()                              à appeler quand le schéma vient d'être redessiné
     ferme()                                enlève l'enveloppe et oublie le trajet
   ===================================================================== */
const InspecteurUI = (() => {
const esc = s => LabUI.esc(String(s)), ty = s => esc(s).replace(/ (?=[:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0'), ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`, NS = 'http://www.w3.org/2000/svg';
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const table = t => `<div class="nl-tw"><table class="nl-tb in-t"><caption>${ty(t.titre)}${t.cmd ? ` <code>${esc(t.cmd)}</code>` : ''}</caption><thead><tr><th class="in-m"><span class="sr-only">Ligne utilisée</span></th>${t.tetes.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${t.lignes.length ? t.lignes.map((l, i) => `<tr${i === t.ix ? ' class="ici"' : ''}><td class="in-m">${i === t.ix ? ic('right') + '<span class="sr-only">Ligne utilisée</span>' : ''}</td>${l.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') : `<tr><td class="in-m"></td><td colspan="${t.tetes.length}">Table vide</td></tr>`}</tbody></table></div>${t.note ? `<p class="in-n">${ty(t.note)}</p>` : ''}`;
const change = L => L.length ? `<div class="nl-tw"><table class="nl-tb in-c"><thead><tr><th>Champ</th><th>Avant</th><th>Après</th></tr></thead><tbody>${L.map(([q, a, b]) => `<tr><td>${esc(q)}</td><td>${a ? `<s>${esc(a)}</s>` : '—'}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</tbody></table></div>` : '<p>Rien : la trame ressort telle qu\'elle est entrée.</p>';

function monte(o) {
  let t = null, k = 0, u = 0, joue = false, vite = false, fin = null, opt = {}, raf = 0, last = 0, pause = 0, Z = null, env = null, vuP = false, durV = 500;
  const n = () => t.etapes.length;

  /* ---------- Sur le schéma ---------- */
  function replace() {
    const s = o.svg(); if (!t || !s) return retire(); if (!env || env.parentNode !== s) { retire(); env = document.createElementNS(NS, 'g'); env.setAttribute('class', 'env'); env.innerHTML = '<rect class="env-h" x="-40" y="-33" width="80" height="60" rx="10"/><g><rect class="env-r" x="-15" y="-10" width="30" height="20" rx="2"/><path d="M-13-8L0 3L13-8"/></g>'; s.append(env); }
    const e = t.etapes[k], a = o.pos(e.dev), f = u > 0 && t.etapes[k + 1], b = f && o.pos(f.dev); env.style.display = a ? '' : 'none'; if (!a) return;
    const v = b ? u : 0, x = b ? a.x + (b.x - a.x) * v : a.x, y = b ? a.y + (b.y - a.y) * v : a.y, h = 34 * Math.max(0, 1 - 4 * Math.min(v, 1 - v)), ko = e.fin === 'ko' && !v;
    env.classList.toggle('ko', ko); env.firstChild.setAttribute('transform', `translate(${a.x} ${a.y})`); env.firstChild.style.display = v ? 'none' : ''; env.lastChild.setAttribute('transform', `translate(${x.toFixed(1)} ${(y - h).toFixed(1)})`);
  }
  function retire() { if (env) env.remove(); env = null; }

  /* ---------- Le temps ---------- */
  function tic(now) {
    if (!joue || !t) return; const s = o.svg(); if (!s || !s.isConnected) return arrete(); const d = Math.min(100, now - last); last = now; let pas = false;
    if (pause > 0) pause -= d; else { const f = t.etapes[k + 1]; if (!f) return bout(); u += d / (f.leg ? vite ? durV : 900 : 1); if (u >= 1) { u = 0; k++; pas = true; pause = vite ? 0 : 1400; } }
    replace(); if (pas) peint(); if (pas && k === n() - 1 && vite) return bout(); raf = requestAnimationFrame(tic);
  }
  function lance() { if (!t || joue) return; if (k >= n() - 1) { k = 0; u = 0; } if (calme()) return va(k + 1); joue = true; last = performance.now(); pause = 0; peint(); raf = requestAnimationFrame(tic); }
  /* fin du parcours rapide : un échec reste ouvert là où il se produit, une réussite revient au départ */
  function bout() { const f = fin, v = vite; joue = vite = false; fin = null; cancelAnimationFrame(raf); u = 0; if (v) k = t.ok ? 0 : n() - 1; replace(); peint(); if (f) f(); }
  function arrete() { if (!joue) return; joue = false; cancelAnimationFrame(raf); const f = vite && fin; vite = false; fin = null; peint(); if (f) f(); }
  function va(i) { if (!t) return; const f = joue && vite && fin; joue = vite = false; fin = null; cancelAnimationFrame(raf); k = Math.max(0, Math.min(n() - 1, i)); u = 0; replace(); peint(); if (f) f(); }
  /* Si l'écran ne dessine plus (fenêtre cachée), le résultat du test arrive quand même */
  let tard = 0;
  function charge(x, p = {}) {
    arreteNet(); t = x; opt = p; k = 0; u = 0; vuP = false; if (!n()) { t = null; if (p.fin) p.fin(); return; }
    if (p.vite && !calme() && n() > 1) { vite = joue = true; fin = p.fin || null; durV = Math.max(200, Math.min(520, 4200 / n())); last = performance.now(); pause = 0; raf = requestAnimationFrame(tic); tard = setTimeout(() => { if (vite && t === x) bout(); }, durV * n() + 1500); }
    else { k = x.ok ? 0 : n() - 1; if (p.fin) p.fin(); }
    replace(); peint();
  }
  function arreteNet() { joue = vite = false; fin = null; cancelAnimationFrame(raf); clearTimeout(tard); }
  function ferme() { arreteNet(); t = null; Z = null; retire(); }

  /* ---------- Le panneau ---------- */
  function dessine(z) {
    if (!t) return; const chip = (e, i) => `<li><button type="button" data-k="${i}" title="Étape ${i + 1} : ${esc(e.titre)}">${e.fin ? ic(e.fin === 'ok' ? 'check' : 'x') : ''}${esc(e.dev)}</button></li>`, L = t.etapes.map((e, i) => [e, i]), R = L.filter(x => x[0].sens === 'retour');
    z.innerHTML = '<div class="in"></div>'; Z = z = z.firstChild; z.innerHTML = `${opt.tete || ''}<div class="in-top"><ol class="nl-path" aria-label="Aller">${'<li class="in-s">Aller</li>' + L.filter(x => x[0].sens === 'aller').map(x => chip(...x)).join('')}</ol>${R.length ? `<ol class="nl-path" aria-label="Retour"><li class="in-s">Retour</li>${R.map(x => chip(...x)).join('')}</ol>` : ''}
<div class="in-cmd" role="group" aria-label="Avancer dans le temps"><button type="button" class="btn mini" data-c="av">${ic('left')}Précédent</button><button type="button" class="btn mini" data-c="jeu"></button><button type="button" class="btn mini" data-c="ap">Suivant${ic('right')}</button><span class="in-no"></span></div></div>
<div class="in-pq"></div><article class="in-e" aria-live="polite"></article><p class="foot"><button type="button" class="link" data-simule>Ce que l'inspecteur ne montre pas</button></p>`;
    z.onclick = ev => { if (ev.target.closest('[data-simule]') && z.ownerDocument !== document) { window.focus(); return document.querySelector('#navPages [data-tab=simule],[data-tab=simule]').click(); } const b = ev.target.closest('[data-k],[data-c],[data-pq]'); if (!b || !z.contains(b)) return; if (b.dataset.k) return va(+b.dataset.k); if (b.dataset.pq) { vuP = true; if (opt.aide) opt.aide(); return peint(); } b.dataset.c === 'jeu' ? joue ? arrete() : lance() : va(k + (b.dataset.c === 'av' ? u > 0 ? 0 : -1 : 1)); };
    z.onkeydown = ev => { if (ev.ctrlKey || ev.altKey || ev.metaKey || ev.shiftKey || /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName)) return; const f = { ArrowRight: () => va(k + 1), ArrowLeft: () => va(u > 0 ? k : k - 1), Home: () => va(0), End: () => va(n() - 1) }[ev.key]; if (f) { ev.preventDefault(); f(); } };
    peint();
  }
  function peint() {
    if (!t || !Z || !Z.isConnected) return; const e = t.etapes[k], q = s => Z.querySelector(s), J = q('[data-c=jeu]');
    Z.querySelectorAll('[data-k]').forEach((b, i) => { +b.dataset.k === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    J.innerHTML = joue ? ic('pause') + 'Arrêter le temps' : ic('play') + 'Lecture'; J.disabled = n() < 2; q('[data-c=av]').disabled = !k; q('[data-c=ap]').disabled = k === n() - 1; q('.in-no').textContent = `Étape ${k + 1} sur ${n()}`;
    q('.in-e').hidden = q('.in-pq').hidden = vite; if (vite) return;
    q('.in-pq').innerHTML = t.ok ? '' : opt.panne && !vuP ? '<button type="button" class="btn mini" data-pq="1">Voir l\'explication de l\'échec</button><span class="in-n">Elle compte comme une aide.</span>' : `<div class="nl-tip"><b>Pourquoi ça échoue.</b> ${ty(t.pourquoi)}</div>`;
    const B = q('.in-e'); B.classList.toggle('ko', e.fin === 'ko');
    B.innerHTML = `<h3>${e.fin ? ic(e.fin === 'ok' ? 'check' : 'x') : ''}${ty(e.titre)}</h3>${e.lit.length ? `<h4>${e.genre === 'depart' ? 'Ce qu\'il doit envoyer' : 'Ce qu\'il lit'}</h4><dl>${e.lit.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${ty(b)}</dd></div>`).join('')}</dl>` : ''}<h4>Ce qu'il décide</h4><ol class="in-d">${e.decide.map(d => `<li${d.ko ? ' class="ko"' : ''}><p>${ty(d.t)}</p>${d.table ? table(d.table) : ''}</li>`).join('')}</ol>${e.sortie ? `<h4>${e.genre === 'depart' ? 'Ce qu\'il écrit' : 'Ce qu\'il change'}</h4>${change(e.change)}<p class="in-n">${ty(`La trame sort par ${e.sortie.port}.`)}</p>` : ''}`;
  }
  return { charge, dessine, replace, ferme, va, lance, arrete, get t() { return t; }, get k() { return k; }, get u() { return u; }, get joue() { return joue; } };
}
return { monte };
})();
