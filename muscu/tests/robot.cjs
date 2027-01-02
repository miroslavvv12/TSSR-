// Touche des boutons au hasard partout, et note chaque erreur, débordement ou écran vide.
// node muscu/tests/robot.cjs [graine] [secondes] [moteur] [clair|sombre]
const O = require('./outils.cjs'); const [, , graine = '1', secondes = '45', moteur = 'webkit', theme = 'clair'] = process.argv;
let g = +graine * 7919 % 2147483647; const al = () => (g = g * 48271 % 2147483647) / 2147483647, au = l => l[Math.floor(al() * l.length)];
const EVITE = /^(Tout effacer|Effacer définitivement|Verrouiller maintenant|Appeler|Recharger|Installer la mise à jour|Revenir à la version)/, TEXTES = ['2 œufs et 80 g de pain', 'pomme', '72,5', '0', '-4', '99999', '<b>x</b>', 'é', '', '12/3', 'riz 200 g, truc', '3e5', '   '];
(async () => {
  const s = await O.serveur(), a = await O.ouvre({ base: s.base, moteur, sombre: theme === 'sombre', viewport: { width: +graine % 2 ? 390 : 375, height: +graine % 2 ? 844 : 667 }, reducedMotion: 'reduce' }), p = a.page; p.setDefaultTimeout(3000); p.on('dialog', d => d.dismiss()); let n = 0, ko = 0; const suite = [], vus = new Set(), ecrans = new Map();
  const note = (quoi, l) => { const c = quoi + l; if (vus.has(c)) return; vus.add(c); ko++; console.log(`ECHEC ${quoi} : ${l}\n      après : ${suite.slice(-7).join(' > ')}`); };
  /* Une graine paire joue un confirmé. */ await O.premierLancement(p, +graine % 2 ? {} : { experience: 'Depuis plus d\'un an', but: 'Gagner en force', materiel: 'Un peu de tout' }); await O.remplis(p, { endurance: true }); await p.evaluate(() => { window.open = () => null; }); const fin = Date.now() + secondes * 1000;
  while (Date.now() < fin) {
    const r = await p.evaluate(({ x, y, evite, texte }) => {
      const ouverte = [...document.querySelectorAll('dialog[open]')].at(-1), zone = ouverte || document, e = new RegExp(evite), nom = b => (b.getAttribute('aria-label') || b.textContent || b.placeholder || b.name || b.tagName).trim().slice(0, 40);
      const l = [...zone.querySelectorAll('button, a[href], summary, input:not([type=file]), textarea, select, [role=button]')].filter(b => { const q = b.getBoundingClientRect(); return q.width && q.height && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !e.test(nom(b)) && !/^tel:/.test(b.getAttribute('href') || ''); });
      if (!l.length) return { vide: document.body.textContent.trim().slice(0, 80) || '(rien)' }; // Ce qui a été le moins touché passe d'abord.
      const deja = window.touches ||= {}, moins = Math.min(...l.map(b => deja[nom(b)] || 0)), m = l.filter(b => (deja[nom(b)] || 0) <= moins + (y < .25 ? 3 : 0)), b = m[Math.floor(x * m.length)]; deja[nom(b)] = (deja[nom(b)] || 0) + 1; b.scrollIntoView({ block: 'center' });
      if (/^(INPUT|TEXTAREA)$/.test(b.tagName) && !/radio|checkbox|range/.test(b.type)) { const pose = Object.getOwnPropertyDescriptor(b.tagName === 'INPUT' ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, 'value').set; try { pose.call(b, texte); } catch { } b.dispatchEvent(new Event('input', { bubbles: true })); b.dispatchEvent(new Event('change', { bubbles: true })); return { nom: `« ${texte} » dans ${nom(b)}` }; }
      if (b.tagName === 'SELECT') { b.selectedIndex = Math.floor(y * b.options.length); b.dispatchEvent(new Event('change', { bubbles: true })); return { nom: 'choix ' + nom(b) }; } b.click(); return { nom: nom(b) };
    }, { x: al(), y: al(), evite: EVITE.source, texte: au(TEXTES) }).catch(e => ({ rate: e.message.slice(0, 120) }));
    if (r.rate) { await p.waitForLoadState('load').catch(() => { }); await p.waitForTimeout(300); if (await p.getByRole('heading', { name: 'Ton code' }).count()) { await O.code(p, '493817'); await p.waitForTimeout(500); suite.push('(code)'); } continue; }
    if (r.vide) { await p.waitForTimeout(500); if (++n % 3 === 0) { note('écran sans rien à toucher', r.vide); await p.reload(); await p.waitForTimeout(800); } continue; } suite.push(r.nom); n++; await p.waitForTimeout(25 + al() * 60);
    if (await p.getByRole('heading', { name: 'Ton code' }).count()) { await O.code(p, '493817'); await p.waitForTimeout(500); suite.push('(code)'); }
    const h1 = await p.evaluate(() => (document.querySelector('dialog[open] h2') || document.querySelector('h1'))?.textContent.trim().slice(0, 40)).catch(() => null); if (h1) ecrans.set(h1, (ecrans.get(h1) || 0) + 1);
    for (const x of a.erreurs.splice(0)) if (!O.SANS_GRAVITE.test(x)) note('erreur', x.slice(0, 260)); if (n % 4 === 0) { await p.waitForTimeout(120); for (const x of await O.mesure(p).catch(() => [])) note('mise en page', x.slice(0, 160)); const t = await p.evaluate(() => document.getElementById('appli').textContent.match(/.{0,30}(NaN|undefined|null|Infinity|\[object).{0,20}/)?.[0]).catch(() => null); if (t) note('texte cassé', t); }
  }
  await a.ferme(); s.ferme(); if (process.env.TRACE) console.log([...ecrans].map(x => x.join(' ')).join(' · ')); console.log(`graine ${graine} : ${n} touches, ${ecrans.size} écrans et fenêtres, ${ko ? ko + ' problème(s)' : 'aucun problème'}`); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('ECHEC du robot : ' + e.message.slice(0, 400)); process.exit(1); });
