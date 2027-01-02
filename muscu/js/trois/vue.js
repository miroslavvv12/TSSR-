// Vues 3D de l'appli : un exercice animé qu'on tourne au doigt, une vignette, et le corps où l'on touche un muscle.
// Une seule surface 3D dessine tout, puis chaque image est recopiée dans la vue qui l'a demandée.
import { h, icone } from '../ecrans/dom.js';
import { CATALOGUE } from '../donnees/corrections.js';
import { moteur, dessine, disponible, videCouleurs } from './rendu.js';
import { pose } from './squelette.js';
import { image, avance, musclesDe, geste, GROUPE } from './gestes.js';
import { cadre } from './cadre.js';
import { groupeTouche } from './toucher.js';
import { dessinPlat, corpsPlat } from './plat.js';

let possible = null;
export const en3D = () => possible ??= disponible();
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const finesse = () => Math.min(2, devicePixelRatio || 1);

/* ---- Boucle commune : 30 images par seconde au plus, et rien quand la vue n'est pas à l'écran ---- */
const vues = new Set(); let tourne = 0, derniere = 0;
const visible = new IntersectionObserver(l => l.forEach(e => { const v = e.target.vue; if (!v) return; v.vu = e.isIntersecting; if (v.vu) { v.sale = true; relance(); } }));
function relance() { if (!tourne) tourne = requestAnimationFrame(boucle); }
async function boucle(t) {
  tourne = 0; let encore = false;
  if (document.visibilityState === 'hidden') return;
  if (t - derniere < 30) { tourne = requestAnimationFrame(boucle); return; }
  const dt = Math.min(100, t - derniere); derniere = t;
  const liste = [...vues].filter(v => v.toile.isConnected || !v.montree); let m = null;
  for (const v of vues) { if (v.toile.isConnected) v.montree = true; else if (v.montree) { vues.delete(v); visible.unobserve(v.toile); } }
  for (const v of liste) {
    if (!v.vu || !v.toile.isConnected) continue;
    if (v.anime) v.temps += dt;
    if (!v.sale && !v.anime && !v.elan) continue;
    if (v.elan) { v.yaw += v.elan * dt; v.elan *= Math.pow(.994, dt); if (Math.abs(v.elan) < .01) v.elan = 0; }
    try { m ||= await moteur(); v.sale = false; v.peint(m); v.toile.classList.add('prete'); } catch (e) { console.error(e); possible = false; v.secours?.(); vues.delete(v); continue; }
    if (v.anime || v.elan) encore = true;
  }
  if (encore || [...vues].some(v => v.sale && v.vu)) relance();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') toutRefaire(); });
export function toutRefaire() { for (const v of vues) v.sale = true; relance(); }
// Un changement de thème change les couleurs du corps.
const change = () => { videCouleurs(); memoire.clear(); toutRefaire(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', change);
new MutationObserver(change).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

function vue(toile, peint, secours) {
  const v = { toile, temps: 0, sale: true, vu: false, anime: false, elan: 0, yaw: 0, peint, secours }; toile.vue = v; vues.add(v); visible.observe(toile);
  new ResizeObserver(() => { v.sale = true; relance(); }).observe(toile);
  return v;
}
function copie(m, v, e) {
  const l = Math.round(v.toile.clientWidth * finesse()), H = Math.round(v.toile.clientHeight * finesse()); if (!l || !H) return null;
  if (v.toile.width !== l || v.toile.height !== H) { v.toile.width = l; v.toile.height = H; }
  const r = dessine(m, { ...e(l / H), l, h: H }), c = v.toile.getContext('2d'); c.clearRect(0, 0, l, H); c.drawImage(m.toile, 0, 0, l, H); return r;
}
// Glisser horizontalement fait tourner. Le défilement vertical de la page reste libre.
function tourneAuDoigt(v, toile, { touche } = {}) {
  let p = null;
  toile.addEventListener('pointerdown', e => { p = { x: e.clientX, y: e.clientY, x0: e.clientX, t: e.timeStamp, bouge: false, v: 0 }; v.elan = 0; });
  toile.addEventListener('pointermove', e => { if (!p) return; const dx = e.clientX - p.x; if (!p.bouge && Math.hypot(e.clientX - p.x0, e.clientY - p.y) < 8) return; if (!p.bouge) { p.bouge = true; toile.setPointerCapture(e.pointerId); } v.yaw -= dx * .55; p.v = -dx * .55 / Math.max(8, e.timeStamp - p.t); p.x = e.clientX; p.t = e.timeStamp; v.sale = true; relance(); });
  const fin = e => { if (!p) return; if (p.bouge) { v.elan = Math.abs(p.v) > .03 && e.timeStamp - p.t < 60 ? p.v : 0; v.sale = true; relance(); } else if (e.type === 'pointerup') touche?.(e); p = null; };
  toile.addEventListener('pointerup', fin); toile.addEventListener('pointercancel', () => { p = null; });
}

/* ---- Un exercice ---- */
const muscles = e => musclesDe(e.g);
export function exercice3D(id, e = CATALOGUE[id], { grand = false, pause = false, arret = null } = {}) {
  // arret : le geste s'arrête tout seul après ce temps, pour ménager la batterie pendant la séance.
  if (!geste(id)) return null;
  const boite = h('div', { class: 'scene' + (grand ? ' grande' : ''), role: 'group', 'aria-label': 'Le geste en 3D : ' + e.n });
  if (!en3D()) { boite.append(dessinPlat(id, e)); return boite; }
  const toile = h('canvas', { class: 'toile', 'aria-hidden': 'true' }); let etape = null;
  const v = vue(toile, m => copie(m, v, r => { if (arret && v.anime && v.temps > arret) { v.temps = 0; setTimeout(() => regle(cycle ? .1 : 1)); } const x = etape ?? avance(id, v.temps), im = image(id, x), c = cadre(id, r), bas = Math.min(.16, 30 / Math.max(1, toile.clientHeight)), d = c.dist * (1 + bas);
    // Un peu de place en bas pour les boutons.
    return { W: im.W, objets: im.objets, muscles: muscles(e), cam: { ...c, dist: d, cible: [c.cible[0], c.cible[1] - d * .2126 * bas, c.cible[2]], yaw: c.yaw + v.yaw } }; }), () => boite.replaceChildren(dessinPlat(id, e)));
  const lance = h('button', { type: 'button', class: 'scene-bouton', onclick: () => regle(v.anime ? null : undefined) }), cycle = !!geste(id).cy;
  const etapes = cycle ? [] : [['Départ', 0], ['Arrivée', 1]].map(([t, x]) => h('button', { type: 'button', class: 'scene-etape', 'aria-pressed': 'false', onclick: () => regle(x) }, t));
  function regle(x) { v.anime = x === undefined; etape = typeof x === 'number' ? x : x === null ? (cycle ? avance(id, v.temps) : avance(id, v.temps)) : null; lance.replaceChildren(icone(v.anime ? 'pause' : 'lecture')); lance.setAttribute('aria-label', v.anime ? 'Arrêter le geste' : 'Voir le geste'); etapes.forEach((b, i) => b.setAttribute('aria-pressed', String(!v.anime && x === i))); v.sale = true; relance(); }
  regle(pause || calme() ? (cycle ? .1 : 1) : undefined);
  let avant = 0; tourneAuDoigt(v, toile, { touche: ev => { if (ev.timeStamp - avant < 350) { v.yaw = 0; v.elan = 0; v.sale = true; relance(); } avant = ev.timeStamp; } });
  const quart = h('button', { type: 'button', class: 'scene-bouton', 'aria-label': 'Tourner le corps', onclick: () => { const d = v.yaw - 90; const t0 = performance.now(), y0 = v.yaw, pas = t => { const k = Math.min(1, (t - t0) / 350); v.yaw = y0 + (d - y0) * k * (2 - k); v.sale = true; relance(); if (k < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); } }, icone('tourne'));
  boite.append(toile, h('div', { class: 'scene-commandes' }, lance, etapes.length ? h('div', { class: 'scene-etapes' }, ...etapes) : h('span'), quart));
  boite.pause = () => regle(null);
  return boite;
}

/* ---- Vignettes, dessinées une fois puis gardées ---- */
const memoire = new Map(), attente = []; let enCours = false;
async function sert() {
  if (enCours) return; enCours = true;
  try {
    while (attente.length) {
      const { cle, toile, fait } = attente.shift(); if (!toile.isConnected && toile.vue1) continue;
      let im = memoire.get(cle); if (!im) { im = fait(await moteur()); memoire.set(cle, im); if (memoire.size > 220) memoire.delete(memoire.keys().next().value); await new Promise(r => setTimeout(r)); }
      toile.width = im.width; toile.height = im.height; toile.getContext('2d').drawImage(im, 0, 0); toile.classList.add('prete');
    }
  } catch (e) { console.error(e); possible = false; attente.length = 0; } finally { enCours = false; }
}
const proches = new IntersectionObserver(l => l.forEach(e => { if (!e.isIntersecting) return; proches.unobserve(e.target); attente.push(e.target.demande); sert(); }), { rootMargin: '300px' });
export function vignette(id, e = CATALOGUE[id], { x } = {}) {
  if (!geste(id)) return h('span', { class: 'vignette vide', 'aria-hidden': 'true' }, icone('muscu'));
  if (!en3D()) return h('span', { class: 'vignette', 'aria-hidden': 'true' }, dessinPlat(id, e, { seul: 1 }));
  const toile = h('canvas', { class: 'vignette', 'aria-hidden': 'true' }), cote = 76 * finesse();
  toile.demande = { toile, cle: 'v|' + id + (x ?? ''), fait: m => { const im = image(id, x ?? (geste(id).cy ? .1 : 1)); dessine(m, { l: cote, h: cote, W: im.W, objets: im.objets, muscles: muscles(e), cam: cadre(id, 1) }); const c = document.createElement('canvas'); c.width = c.height = cote; c.getContext('2d').drawImage(m.toile, 0, 0, cote, cote); return c; } };
  toile.width = toile.height = 1; proches.observe(toile);
  return toile;
}

/* ---- Le corps debout ---- */
const DEBOUT = { b: { ab: 15, fl: 2, co: 12, pr: 20, do: .25 }, j: { p: [11.5, 7.4, -.6], g: 8, pt: 12 } };
const teintes = (liste, c = 'muscle') => Object.fromEntries(liste.filter(m => GROUPE[m]).map(m => [GROUPE[m], [c]]));
// couleurs() rend { groupe: [teinte] } ; touche(muscle) est appelée quand on touche un muscle.
// deux : de face et de dos, côte à côte. haut : seulement le haut du corps.
export function corps3D({ couleurs, touche, yaw = 0, haut = false, deux = false, nom = 'Corps' }) {
  const boite = h('div', { class: 'corps3d' + (haut ? ' petit-corps' : ''), role: 'img', 'aria-label': nom }), secours = () => boite.replaceChildren(corpsPlat(couleurs()));
  boite.vers = () => {}; if (!en3D()) { secours(); boite.refait = secours; return boite; }
  const toile = h('canvas', { class: 'toile', 'aria-hidden': 'true' }), W = pose(DEBOUT), angles = deux ? [0, 180] : [0]; let vps = [], cible = null;
  const v = vue(toile, m => {
    const l = Math.round(toile.clientWidth * finesse()), H = Math.round(toile.clientHeight * finesse()); if (!l || !H) return;
    if (toile.width !== l || toile.height !== H) { toile.width = l; toile.height = H; }
    const c = toile.getContext('2d'), part = Math.floor(l / angles.length), rap = part / H; c.clearRect(0, 0, l, H);
    vps = angles.map((a, i) => { const r = dessine(m, { l: part, h: H, W, muscles: couleurs(), cam: { yaw: v.yaw + a, pitch: 3, cible: haut ? [0, 124, 0] : [0, 87, 0], dist: haut ? 190 : Math.max(432, 196 / rap) } }); c.drawImage(m.toile, i * part, 0); return r.vp; });
  }, secours);
  v.yaw = yaw;
  boite.vers = y => { cible = y; const t0 = performance.now(), y0 = v.yaw, d = ((y - y0) % 360 + 540) % 360 - 180; v.elan = 0; if (calme()) { v.yaw = y; v.sale = true; return relance(); } const pas = t => { if (cible !== y) return; const k = Math.min(1, Math.max(0, t - t0) / 420); v.yaw = y0 + d * (k * k * (3 - 2 * k)); v.sale = true; relance(); if (k < 1) requestAnimationFrame(pas); }; requestAnimationFrame(pas); };
  let avant = 0;
  tourneAuDoigt(v, toile, { touche: e => {
    if (!vps.length) return; const b = toile.getBoundingClientRect(), lp = b.width / vps.length, i = Math.min(vps.length - 1, Math.floor((e.clientX - b.left) / lp));
    const g = groupeTouche(W, vps[i], (e.clientX - b.left - i * lp) / lp * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, lp, b.height), m = Object.keys(GROUPE).find(k => GROUPE[k] === g);
    if (m && touche) touche(m); else if (!m && e.timeStamp - avant < 350) boite.vers(0); avant = m ? 0 : e.timeStamp;
  } });
  boite.append(toile); boite.refait = () => { v.sale = true; relance(); };
  return boite;
}
export { teintes, GROUPE };
