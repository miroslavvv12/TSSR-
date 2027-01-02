// Petit serveur et outils communs aux tests dans un vrai navigateur.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const playwright = require('playwright');
const RACINE = path.join(__dirname, '../..');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png' };

// Sert le dépôt entier, comme GitHub Pages : l'appli est dans /TSSR-/muscu/, à côté de l'autre site. « remplace » simule une autre version.
function serveur({ remplace = {} } = {}) {
  // muscu : dossier d'où vient l'appli, pour servir une ancienne version.
  const etat = { remplace, muscu: null, coupe: false, demandes: [] };
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]); etat.demandes.push(u);
    if (etat.coupe) return q.socket.destroy();
    let c = u.replace(/^\/TSSR-\//, ''); if (!c || c.endsWith('/')) c += 'index.html';
    const f = etat.remplace[c] ?? path.join(c.startsWith('muscu/') && etat.muscu || RACINE, c);
    fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': TYPES[c.split('.').pop()] || 'application/octet-stream', 'cache-control': 'max-age=600' }), r.end(d)));
  });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok({ etat, base: `http://localhost:${s.address().port}/TSSR-/muscu/`, ferme: () => { s.closeAllConnections(); s.close(); } })));
}
const IPHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris' };
async function ouvre({ moteur = 'webkit', base, sombre = false, installee = true, dossier, ...plus }) {
  const o = { ...IPHONE, colorScheme: sombre ? 'dark' : 'light', ...plus }, n = dossier ? null : await playwright[moteur].launch();
  const contexte = dossier ? await playwright[moteur].launchPersistentContext(dossier, o) : await n.newContext(o);
  if (installee) await contexte.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  // Cette machine n'a pas de carte son : WebKit s'arrête net. On remplace la sortie audio par un carnet des notes jouées.
  await contexte.addInitScript(() => { window.notes = []; const g = () => ({ connect: x => x, gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} } }); window.AudioContext = window.webkitAudioContext = class { state = 'running'; currentTime = 0; destination = {}; resume() {} createGain = g; createOscillator() { const o = { frequency: { value: 0 }, connect: x => x, start() { window.notes.push(o.frequency.value); }, stop() {} }; return o; } }; });
  const page = contexte.pages()[0] || await contexte.newPage(), erreurs = [];
  // Un fichier demandé puis abandonné parce que l'essai a rechargé la page n'est pas une erreur de l'appli. Un fichier absent ou refusé en reste une.
  let abandon = 0; const garde = (quoi, t) => { if (/Importing a module script failed|Load failed|Failed to fetch dynamically/.test(t) && Date.now() - abandon < 3000) return; erreurs.push(quoi + ' : ' + t); };
  const suit = p => { p.on('requestfailed', r => { if (/cancel|abort/i.test(r.failure()?.errorText || '')) abandon = Date.now(); }); p.on('pageerror', e => garde('page', e.message)); p.on('console', m => { if (m.type() === 'error') garde('console', m.text()); }); };
  suit(page); contexte.on('page', suit);
  await page.goto(base);
  return { page, contexte, erreurs, ferme: async () => { await contexte.close(); await n?.close(); } };
}
const touche = (p, nom) => p.getByRole('button', { name: nom, exact: true }).click();
const radio = (p, nom) => p.getByRole('radio', { name: nom, exact: true }).click();
const code = async (p, c) => { for (const x of c) await p.locator('.touche', { hasText: x }).click(); };
// Premier lancement complet. Valeurs inventées.
async function premierLancement(p, { chiffres = '493817', epaule = 'La gauche', quoi = 'Je décide, exercice par exercice', experience = 'Je débute, ou je reprends', but = 'Être en forme', materiel = null, ancienne = null } = {}) {
  await touche(p, 'Commencer'); await p.getByText('Choisis ton code').waitFor(); await code(p, chiffres); await p.getByText('Retape ton code').waitFor(); await code(p, chiffres);
  await p.getByText('Ta clé de secours').waitFor(); const cle = (await p.locator('.cle span').allTextContents()).join('-');
  await touche(p, 'Elle est rangée'); await p.getByLabel('Les 4 derniers caractères de la clé').fill(cle.slice(-4)); await touche(p, 'Continuer');
  await touche(p, 'Non, je commence');
  await radio(p, 'Homme'); await p.getByLabel('Âge').fill('35'); await p.getByLabel('Taille').fill('178'); await p.getByLabel('Poids').fill('77,5'); await touche(p, 'Continuer');
  // ancienne : numéro d'une version déjà publiée, dont les questions étaient différentes.
  if (ancienne && ancienne < '1.2') { await radio(p, 'Non'); await radio(p, 'Oui'); } else { await radio(p, epaule); if (epaule !== 'Non') await radio(p, quoi); } await touche(p, 'Continuer');
  if (!ancienne || ancienne >= '1.3') { await radio(p, experience); await p.getByRole('radio', { name: but }).click(); if (materiel) await p.getByRole('radio', { name: materiel }).click(); await touche(p, 'Continuer'); }
  await radio(p, 'Assis la plupart du temps'); await radio(p, 'Perdre doucement'); await touche(p, 'Terminer');
  await p.locator('.onglets').waitFor();
  return cle;
}
const onglet = (p, nom) => p.locator('.onglets').getByRole('button', { name: nom }).click();
// Rien ne dépasse de l'écran, et chaque bouton fait au moins 44 px de haut (48 visés).
const mesure = p => p.evaluate(() => {
  const r = [], l = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > l) r.push('page plus large que l\'écran');
  for (const e of document.querySelectorAll('button, input, [role=button]')) {
    if (e.closest('.cache-vue') || e.classList.contains('cache-vue') || e.classList.contains('terme')) continue; const b = e.getBoundingClientRect(); if (!b.width) continue;
    if (b.height < 44) r.push(`trop petit (${Math.round(b.height)} px) : ${(e.textContent || e.ariaLabel || '').slice(0, 30)}`);
    if (!e.closest('.bande, .defile') && (b.right > l + 1 || b.left < -1)) r.push('dépasse : ' + (e.textContent || e.ariaLabel || '').slice(0, 30));
  }
  return r;
});
// Attend qu'une condition devienne vraie, au lieu de compter sur un délai.
async function attends(f, quoi = 'condition', ms = 4000) { const t = process.hrtime.bigint(); for (;;) { if (await f()) return; if (Number(process.hrtime.bigint() - t) / 1e6 > ms) throw new Error('jamais vrai : ' + quoi); await new Promise(r => setTimeout(r, 60)); } }
// Joue une liste d'essais [nom, fonction(page, aide)], trois à la fois. « seul » : une partie du nom.
async function joue(essais, { moteur = 'webkit', seul = '', avant = premierLancement, ...options } = {}) {
  const s = await serveur(), choisis = essais.filter(([n]) => n.includes(seul)); let ko = 0;
  const un = async ([n, f, plus = {}]) => {
    const a = await ouvre({ base: 'about:blank', moteur: plus.moteur || moteur, reducedMotion: 'reduce', ...options, ...plus.options }); a.page.setDefaultTimeout(8000);
    try { if (plus.avant !== null) { if (plus.horloge !== false) await a.page.clock.install(); await a.page.goto(s.base); await avant(a.page, plus.depart); } await f(a.page, { ...a, serveur: s }); const e = a.erreurs.filter(x => !SANS_GRAVITE.test(x) && !plus.tolere?.test(x)); if (e.length) throw new Error(e.join(' | ')); console.log('ok    ' + n); }
    catch (e) { ko++; console.log('ECHEC ' + n + '\n      ' + e.message.slice(0, 600)); } finally { await a.ferme().catch(() => {}); }
  };
  for (let i = 0; i < choisis.length; i += 3) await Promise.all(choisis.slice(i, i + 3).map(un));
  s.ferme(); console.log(ko ? ko + ' échec(s)' : 'tout est bon'); return ko;
}
// Message écrit par les captures d'écran de Playwright, qui ajoutent une feuille de style que la politique de sécurité refuse.
const SANS_GRAVITE = /Refused to apply a stylesheet|Applying inline style violates/;
const remplis = (p, options = {}) => p.evaluate(require('./exemple.cjs'), options);
module.exports = { joue, remplis, SANS_GRAVITE, attends, serveur, ouvre, touche, radio, code, premierLancement, onglet, mesure, RACINE };
