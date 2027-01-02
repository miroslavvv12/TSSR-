// Dessin de secours, sans 3D : la même pose, projetée en traits épais. Sert si l'iPhone refuse l'affichage 3D.
import { image, musclesDe, geste } from './gestes.js';
import { cadre } from './cadre.js';
import { camera } from './rendu.js';
import { pose, reperes } from './squelette.js';
import * as M from './maths.js';

const NS = 'http://www.w3.org/2000/svg', trait = (b, a) => { const e = document.createElementNS(NS, b); for (const k in a) e.setAttribute(k, a[k]); return e; };
// Chaque morceau : de, à, épaisseur, groupes de muscles qui le colorent.
const MEMBRES = J => [['h', 'th', 27, [7]], ['th', 'cou', 32, [1, 2]], ['cou', 'tete', 11, []], ...['G', 'D'].flatMap(s => [['cou', 'e' + s, 13, [3]], ['e' + s, 'c' + s, 10, [4, 5]], ['c' + s, 'p' + s, 8, [6]], ['p' + s, 'm' + s, 7, []], ['hg' + s, 'g' + s, 16, [9, 10, 8]], ['g' + s, 'ch' + s, 11, [11]], ['ch' + s, 'o' + s, 8, []]])].map(([a, b, e, g]) => [J[a], J[b], e, g]);
function peint(W, objets, cam, muscles, cotes) {
  const J = reperes(W); J.hgG = M.pos(W[17]); J.hgD = M.pos(W[18]);
  const c = camera(cam, 1), pr = p => { const q = M.projete(c.vp, p); return [50 + q[0] * 50, 50 - q[1] * 50, q[2]]; }, ep = (e, z) => e / (z * Math.tan(12 * Math.PI / 180)) * 50;
  const svg = trait('svg', { viewBox: '0 0 100 100', class: 'plat', 'aria-hidden': 'true' }), l = [];
  for (const o of objets) { if (o[1] === 'limite' || o[1] === 'eau' || o[6]) continue; const seg = o[0] === 'tube' ? [o[2], o[3], o[4] * 2] : o[0] === 'disque' ? [o[2], M.plus(o[2], [0, .1, 0]), o[4] * 2] : o[0] === 'boule' ? [o[2], M.plus(o[2], [0, .1, 0]), o[3] * 2] : null; if (seg) l.push([...seg, 'objet']); else { const [w, h, d] = o[3], R = [M.ry(o[4][1]), M.rx(o[4][0]), M.rz(o[4][2])].reduce(M.mul), m = [w, h, d], i = m.indexOf(Math.max(...m)), ax = [0, 0, 0]; ax[i] = m[i] / 2 - 2; const v = M.sens(R, ax); l.push([M.moins(o[2], v), M.plus(o[2], v), m.toSorted((a, b) => a - b)[1] * .8, 'objet']); } }
  for (const [a, b, e, g] of MEMBRES(J)) { const t = g.find(x => muscles[x]?.[0] === 'muscle') || g.find(x => muscles[x]); l.push([a, b, e, t ? muscles[t][0] : 'corps']); }
  l.push([M.point(W[4], [0, 7, 1]), M.point(W[4], [0, 11, 1]), 17, 'corps']);
  for (const [a, b, e, c] of l.map(([a, b, e, c]) => [pr(a), pr(b), e, c]).sort((p, q) => q[0][2] + q[1][2] - p[0][2] - p[1][2])) svg.append(trait('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], 'stroke-width': Math.max(.6, ep(e, (a[2] + b[2]) / 2)), 'stroke-linecap': 'round', class: 'trait-' + c }));
  void cotes; return svg;
}
export function dessinPlat(id, e, { seul = null } = {}) {
  const f = x => { const im = image(id, x); return peint(im.W, im.objets, cadre(id, 1), musclesDe(e.g)); }, d = document.createElement('div'); d.className = 'plats';
  if (seul !== null) { d.append(f(geste(id).cy ? .1 : seul)); return d; }
  for (const [x, t] of geste(id).cy ? [[.1, 'Un côté'], [.6, 'Puis l\'autre']] : [[0, 'Départ'], [1, 'Arrivée']]) { const c = document.createElement('figure'), l = document.createElement('figcaption'); l.textContent = t; c.append(f(x), l); d.append(c); }
  return d;
}
export function corpsPlat(muscles) { const d = document.createElement('div'); d.className = 'plats'; for (const yaw of [0, 180]) d.append(peint(pose({ b: { ab: 15 } }), [], { yaw, pitch: 3, cible: [0, 87, 0], dist: 445 }, muscles)); return d; }
