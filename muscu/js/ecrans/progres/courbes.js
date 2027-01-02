// Graphiques : une courbe ou des colonnes. On lit une valeur en posant le doigt dessus ; les chiffres existent aussi en liste.
import { h } from '../dom.js';
import { enClair } from '../../calculs/dates.js';
import { maxEstime } from '../../calculs/force.js';
import { nb, kilos, serie } from '../formats.js';

const NS = 'http://www.w3.org/2000/svg', L = 340, G = 34, D = 8;
const s = (b, a, t) => { const e = document.createElementNS(NS, b); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; return e; };
const court = j => { const [, m, d] = j.split('-'); return +d + ' ' + ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][m - 1]; };
const jourN = j => Date.parse(j + 'T12:00:00Z') / 864e5;
// Graduations rondes : 1, 2, 2,5 ou 5 fois une puissance de dix.
function gradue(a, b, n = 3) { const brut = (b - a) / n || 1, p = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= brut), de = Math.floor(a / pas) * pas, r = []; for (let y = de; y < b + pas * .999; y += pas) r.push(Math.round(y * 1e6) / 1e6); return r; }

// Cadre commun : lecture en haut, graphique, puis « Voir les chiffres ».
function cadre({ nom, lecture, svg, points, dit, choisit, tableau }) {
  const lu = h('p', { class: 'lecture', role: 'status' }), pose = i => { lu.replaceChildren(...lecture(i)); choisit(i); }, dernier = points.length - 1;
  const va = e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * L; let m = 0; points.forEach((p, i) => { if (Math.abs(p - x) < Math.abs(points[m] - x)) m = i; }); pose(m); };
  let bas = false; svg.addEventListener('pointerdown', e => { bas = true; va(e); }); svg.addEventListener('pointermove', e => { if (bas || e.pointerType === 'mouse') va(e); }); for (const k of ['pointerup', 'pointercancel']) svg.addEventListener(k, () => { bas = false; });
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', nom + '. ' + dit); pose(dernier);
  return h('figure', { class: 'graphe' }, lu, svg, h('details', { class: 'chiffres-graphe' }, h('summary', {}, 'Voir les chiffres'), h('ul', {}, ...tableau.slice(-60).reverse().map(([a, b]) => h('li', {}, h('span', {}, a), h('b', { class: 'nb' }, b))))));
}
function repere(svg, H, ticks, y, dates) {
  for (const t of ticks) svg.append(s('line', { x1: G, x2: L - D, y1: y(t), y2: y(t), class: 'g-ligne' }), s('text', { x: G - 6, y: y(t) + 4, class: 'g-texte', 'text-anchor': 'end' }, nb(t, 1)));
  dates.forEach(([x, t], i) => svg.append(s('text', { x, y: H - 4, class: 'g-texte', 'text-anchor': i === 0 ? 'start' : i === dates.length - 1 ? 'end' : 'middle' }, t)));
}
// points : [{ jour, y }] ; fond : [{ jour, y }] montrés en petits points gris derrière la courbe.
export function courbe({ nom, points, fond = [], unite, format = v => nb(v, 1) + ' ' + unite, H = 180, noms = null, entier = false }) {
  const tout = [...points, ...fond], x0 = Math.min(...tout.map(p => jourN(p.jour))), x1 = Math.max(...tout.map(p => jourN(p.jour))), ys = tout.map(p => p.y); let a = Math.min(...ys), b = Math.max(...ys); if (b - a < (entier ? 2 : 1)) { const m = (a + b) / 2; a = Math.max(0, m - 1); b = m + 1; }
  const ticks = gradue(a, b), y0 = ticks[0], y1 = ticks.at(-1), x = j => x1 === x0 ? (G + L - D) / 2 : G + 8 + (jourN(j) - x0) / (x1 - x0) * (L - D - G - 16), y = v => 10 + (1 - (v - y0) / (y1 - y0)) * (H - 36), svg = s('svg', { viewBox: `0 0 ${L} ${H}`, class: 'g' });
  const premier = points[0].jour, fin = points.at(-1).jour; repere(svg, H, ticks, y, premier === fin ? [[x(fin), court(fin)]] : [[G + 8, court(tout.reduce((m, p) => p.jour < m ? p.jour : m, premier))], [L - D, court(tout.reduce((m, p) => p.jour > m ? p.jour : m, fin))]]);
  for (const p of fond) svg.append(s('circle', { cx: x(p.jour), cy: y(p.y), r: 2.6, class: 'g-fond' }));
  if (points.length > 1) svg.append(s('path', { d: points.map((p, i) => (i ? 'L' : 'M') + x(p.jour).toFixed(1) + ' ' + y(p.y).toFixed(1)).join(''), class: 'g-courbe' }));
  if (points.length < 15) for (const p of points) svg.append(s('circle', { cx: x(p.jour), cy: y(p.y), r: 4, class: 'g-point' }));
  const fil = s('line', { y1: 6, y2: H - 22, class: 'g-fil' }), rond = s('circle', { r: 6, class: 'g-point la' }); svg.append(fil, rond);
  const parJour = new Map(fond.map(p => [p.jour, p.y]));
  const f = cadre({ nom, svg, points: points.map(p => x(p.jour)), dit: `De ${format(points[0].y)} à ${format(points.at(-1).y)}.`, choisit: i => { const p = points[i]; for (const k of ['x1', 'x2']) fil.setAttribute(k, x(p.jour)); rond.setAttribute('cx', x(p.jour)); rond.setAttribute('cy', y(p.y)); },
    lecture: i => [h('b', { class: 'nb' }, format(points[i].y)), h('span', {}, enClair(points[i].jour) + (parJour.has(points[i].jour) ? ` · ce jour-là ${format(parJour.get(points[i].jour))}` : '') + (points[i].plus ? ' · ' + points[i].plus : ''))], tableau: points.map(p => [enClair(p.jour), format(p.y)]) });
  if (noms) f.insertBefore(h('p', { class: 'legende' }, h('span', {}, h('i', { class: 'trace' }), noms[0]), h('span', {}, h('i', { class: 'grain' }), noms[1])), f.children[2]);
  return f;
}
// donnees : [{ nom, court, y }], de la plus ancienne à la plus récente. genre : « epaule » pour le rouge.
export function colonnes({ nom, donnees, format, genre = '', H = 150, repereY = null }) {
  const max = Math.max(1, repereY || 0, ...donnees.map(d => d.y)), ticks = gradue(0, max, max <= 3 ? Math.ceil(max) : 3).filter(t => max > 3 || Number.isInteger(t)), y1 = ticks.at(-1), larg = (L - D - G) / donnees.length, ep = Math.min(24, Math.max(3, larg - Math.max(2, larg * .28))), x = i => G + larg * (i + .5), y = v => 10 + (1 - v / y1) * (H - 36), svg = s('svg', { viewBox: `0 0 ${L} ${H}`, class: 'g ' + genre });
  const pas = donnees.length <= 8 ? donnees.map((_, i) => i) : [0, Math.floor((donnees.length - 1) / 2), donnees.length - 1]; for (const t of ticks) svg.append(s('line', { x1: G, x2: L - D, y1: y(t), y2: y(t), class: 'g-ligne' }), s('text', { x: G - 6, y: y(t) + 4, class: 'g-texte', 'text-anchor': 'end' }, nb(t, 1)));
  for (const i of pas) svg.append(s('text', { x: donnees.length <= 8 ? x(i) : i === 0 ? G : i === donnees.length - 1 ? L - D : x(i), y: H - 4, class: 'g-texte', 'text-anchor': donnees.length <= 8 ? 'middle' : i === 0 ? 'start' : i === donnees.length - 1 ? 'end' : 'middle' }, donnees[i].court));
  const cols = donnees.map((d, i) => { if (!d.y) return s('path', { d: `M${x(i) - ep / 2} ${y(0)}h${ep}`, class: 'g-zero' }); const yy = y(d.y), r = Math.min(4, ep / 2, y(0) - yy), g = x(i) - ep / 2; return s('path', { d: `M${g} ${y(0)}V${yy + r}q0 ${-r} ${r} ${-r}h${ep - 2 * r}q${r} 0 ${r} ${r}V${y(0)}z`, class: 'g-colonne' }); }); svg.append(...cols);
  return cadre({ nom, svg, points: donnees.map((_, i) => x(i)), dit: `Dernière valeur : ${format(donnees.at(-1).y)}.`, choisit: i => cols.forEach((c, k) => c.classList.toggle('la', k === i)), lecture: i => [h('b', { class: 'nb' }, format(donnees[i].y)), h('span', {}, donnees[i].nom)], tableau: donnees.map(d => [d.nom, format(d.y)]) });
}
// Barres couchées, avec leur nom et leur valeur écrits : pas besoin de toucher.
export function barres(lignes, max = Math.max(1, ...lignes.map(l => l.v))) {
  return h('ul', { class: 'barres' }, ...lignes.map(l => { const svg = s('svg', { viewBox: '0 0 100 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }); svg.append(s('rect', { x: 0, y: 0, width: 100, height: 10, class: 'b-fond' }), s('rect', { x: 0, y: 0, width: l.v / max * 100, height: 10, class: 'b-plein' })); return h('li', {}, h('span', {}, l.nom), svg, h('b', { class: 'nb' }, l.t)); }));
}
// Charge (ou répétitions, secondes) au fil des séances.
// Pour un exercice avec une charge : la charge, ou la charge maximale estimée, qui progresse aussi quand on gagne des répétitions.
export function courbesExo(hist, e, corps = 0) {
  const max = e.m === 'kg' && (corps || !e.lest) ? hist.map(x => ({ jour: x.jour, series: x.series, m: maxEstime(x.series, corps) })).filter(x => x.m) : [];
  if (new Set(max.map(x => x.jour)).size < 2) return courbeExo(hist, e);
  const zone = h('div', { class: 'pile' }), vues = { charge: ['Charge', () => courbeExo(hist, e)], max: ['Maximum estimé', () => { const points = []; for (const x of max) { const p = { jour: x.jour, y: x.m.kg, plus: 'série de ' + serie(x.m.de, e) }; if (points.at(-1)?.jour === x.jour) { if (points.at(-1).y < p.y) points[points.length - 1] = p; } else points.push(p); } return courbe({ nom: 'Maximum estimé', points, entier: true, format: y => kilos(Math.round(y * 2) / 2) }); }] };
  const va = v => zone.replaceChildren(h('div', { class: 'segments' }, ...Object.entries(vues).map(([k, [n]]) => h('button', { type: 'button', 'aria-pressed': String(k === v), onclick: () => va(k) }, n))), vues[v][1]()); va('charge'); return zone;
}
export function courbeExo(hist, e) {
  const v = z => e.m === 'kg' ? z.kg || 0 : e.m === 'temps' ? (z.s || 0) / 60 : z.r ?? z.s ?? 0, points = []; for (const x of hist) { const y = Math.max(...x.series.map(v)), p = { jour: x.jour, y, plus: e.m === 'kg' ? x.series.map(z => z.r ?? z.s + ' s').join(', ') + (x.series[0].r !== null ? ' répétitions' : '') : '' }; if (points.at(-1)?.jour === x.jour) { if (points.at(-1).y < y) points[points.length - 1] = p; } else points.push(p); }
  return courbe({ nom: 'Évolution', points, entier: true, format: y => e.m === 'kg' ? kilos(y) : e.m === 'temps' ? nb(y, 0) + ' min' : nb(y, 0) + (e.u === 's' || e.secondes ? ' s' : ' fois') });
}
