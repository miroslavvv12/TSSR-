// Matériel de salle dessiné avec des formes simples : bancs, poulies, barres, machines. Aucune marque, aucun modèle réel copié.
import * as M from './maths.js';

export const boite = (m, c, d, r) => ['boite', m, c, d, r || [0, 0, 0]];
export const tube = (m, a, b, r = 1.6) => ['tube', m, a, b, r];
export const boule = (m, c, r) => ['boule', m, c, r];
export const disque = (m, c, axe, r, e) => ['disque', m, c, axe, r, e];
const X = [1, 0, 0];

export const mur = (axe, d) => [axe === 'z' ? ['boite', 'mur', [0, 105, d + Math.sign(d) * 3], [112, 210, 6], [0, 0, 0], 0, 'mur'] : ['boite', 'mur', [d + Math.sign(d) * 3, 105, 0], [6, 210, 170], [0, 0, 0], 0, 'mur']];
export const tapisSol = (z = 0, l = 190, w = 66) => [['boite', 'mur', [0, .9, z], [w, 1.8, l], [0, 0, 0], 0, 'sol']];
export const marche = (z, h = 20, p = 32, w = 62, x = 0) => [boite('bati', [x, h / 2, z], [w, h, p]), boite('siege', [x, h - .6, z], [w + .6, 2.4, p + .6])];

// Banc : dessus à la hauteur y, de z1 à z2, incliné de « a » degrés autour de son milieu.
export function banc(y, z1, z2, { a = 0, w = 27, pieds = true } = {}) {
  const c = (z1 + z2) / 2, l = Math.abs(z2 - z1), s = Math.sin(a * Math.PI / 180) * l * .34, k = Math.cos(a * Math.PI / 180) * l * .34;
  return [boite('siege', [0, y - 3.5, c], [w, 7, l], [a, 0, 0]), ...(pieds ? [[c - k, y - 7 + s], [c + k, y - 7 - s]].flatMap(([z, h]) => [tube('bati', [0, h, z], [0, 3, z], 2.4), tube('bati', [-w / 2, 2.2, z], [w / 2, 2.2, z], 2.2)]) : [])];
}
// Siège de machine : assise à la hauteur y, dossier incliné vers l'arrière de « a » degrés.
export function siege(y = 40, { z = 0, a = 0, dossier = 62, p = 40, w = 34, avance = 4 } = {}) {
  const r = a * Math.PI / 180, zb = z - 13.5, m = dossier / 2 + 8;
  return [boite('siege', [0, y - 3.5, z + avance], [w, 7, p]), tube('bati', [0, y - 6, z + avance], [0, 3, z + avance], 3), tube('bati', [-22, 2.5, z + avance - 14], [22, 2.5, z + avance - 14], 2.5), tube('bati', [-22, 2.5, z + avance + 14], [22, 2.5, z + avance + 14], 2.5), tube('bati', [0, 2.5, z + avance - 14], [0, 2.5, z + avance + 14], 2.5),
    ...(dossier ? [boite('siege', [0, y + Math.cos(r) * m, zb - Math.sin(r) * m - 3], [30, dossier, 7], [-a, 0, 0]), tube('bati', [0, y - 6, zb - 2], [0, y + Math.cos(r) * m * 1.3, zb - 8 - Math.sin(r) * m * 1.3], 2.6)] : [])];
}
export function chaise(y = 40, z = 0) {
  return [boite('clair', [0, y - 1.8, z + 4], [42, 3.6, 42]), ...[-18, 18].flatMap(x => [tube('bati', [x, y, z + 22], [x, 0, z + 22], 1.5), tube('bati', [x, y + 46, z - 19], [x, 0, z - 16], 1.5)]), boite('clair', [0, y + 36, z - 18.5], [40, 20, 2.6], [-3, 0, 0])];
}
export function table(y, z1, z2, { w = 84, x = 0 } = {}) { return [boite('clair', [x, y - 1.7, (z1 + z2) / 2], [w, 3.4, z2 - z1]), ...[-1, 1].flatMap(s => [z1 + 5, z2 - 5].map(z => tube('bati', [x + s * (w / 2 - 6), y - 3, z], [x + s * (w / 2 - 6), 0, z], 1.7)))]; }

// Pile de plaques : la partie choisie monte avec la charge. k : avancée du geste de 0 à 1.
export function pile([x, z], k = 0, { h = 150, monte = 34, w = 26, tourne = false } = {}) {
  const t = (a, y1, y2, m, r) => { const [px, pz] = tourne ? [x, z + a] : [x + a, z]; return tube(m, [px, y1, pz], [px, y2, pz], r); }, d = (l, e, p) => tourne ? [p, e, l] : [l, e, p], y = k * monte;
  return [boite('bati', [x, 3, z], d(w + 14, 6, 26)), boite('bati', [x, h, z], d(w + 14, 6, 14)), t(-w / 2 - 4, 4, h, 'bati', 2.6), t(w / 2 + 4, 4, h, 'bati', 2.6), t(-6, 5, h, 'acier', .9), t(6, 5, h, 'acier', .9),
    boite('fonte', [x, 20, z], d(w, 27, 12)), ...[0, 1, 2].map(i => boite('fonte', [x, 37 + i * 5.2 + y, z], d(w, 4.7, 12))), t(0, 50 + y, h, 'cable', .5)];
}
// Poulie : colonne avec sa pile de plaques, et un câble jusqu'à chaque point donné.
export function poulie([x, y, z], points, k = 0, o = {}) {
  const cote = Math.abs(x) > Math.abs(z), r = o.recul ?? 9, c = cote ? [x + Math.sign(x) * r, z] : [x, z + Math.sign(z) * r], h = Math.max(150, y + 12);
  return [...pile(c, k, { h, tourne: cote, ...o }), cote ? boite('bati', [x + Math.sign(x) * 3, y, z], [9, 12, 7]) : boite('bati', [x, y, z + Math.sign(z) * 3], [7, 12, 9]), disque('acier', [x, y, z], cote ? [0, 0, 1] : X, 4.5, 2.2), ...(Array.isArray(points[0]) ? points : [points]).map(p => tube('cable', [x, y, z], p, .45))];
}

const mid = (a, b) => M.fois(M.plus(a, b), .5);
// Barre tenue à deux mains. demi : demi-longueur, d : rayon des disques (0 : sans disque).
export function barre(J, { demi = 78, d = 20, n = 2, c } = {}) {
  const m = c || mid(J.mG, J.mD), u = c ? X : M.unit(M.moins(J.mG, J.mD)), p = k => M.plus(m, M.fois(u, k));
  return [tube('acier', p(-demi), p(demi), 1.3), ...(d ? [-1, 1].flatMap(s => [...Array(n)].map((_, i) => disque('fonte', p(s * (demi - 15 + i * 4.6)), u, d - i * 2.4, 3.6)).concat([tube('acier', p(s * (demi - 19)), p(s * demi), 2.3)])) : [])];
}
// Barre courte d'une poulie, avec le point où s'accroche le câble.
export const barrette = (J, demi = 24) => { const m = mid(J.mG, J.mD), u = M.unit(M.moins(J.mG, J.mD)); return [tube('acier', M.plus(m, M.fois(u, -demi)), M.plus(m, M.fois(u, demi)), 1.4)]; };
export const milieu = J => mid(J.mG, J.mD);
export function haltere(m, axe, r = 5.6, l = 13) { const p = k => M.plus(m, M.fois(axe, k)); return [tube('acier', p(-l / 2), p(l / 2), 1.5), ...[-1, 1].flatMap(s => [disque('fonte', p(s * (l / 2 + 1.5)), axe, r, 4), disque('fonte', p(s * (l / 2 + 4.8)), axe, r * .78, 3)])]; }
export const halteres = (J, r, l) => [...haltere(J.mG, J.axeG, r, l), ...haltere(J.mD, J.axeD, r, l)];
export const poignee = (m, axe, l = 13) => tube('acier', M.plus(m, M.fois(axe, -l / 2)), M.plus(m, M.fois(axe, l / 2)), 1.7);
// Corde de tirage : un nœud, deux brins, un embout dans chaque main.
export function corde(J, noeud) { return [['mG', 'axeG'], ['mD', 'axeD']].flatMap(([m, a]) => { const d = M.scal(J[a], M.moins(noeud, J[m])) > 0 ? 1 : -1, h = M.plus(J[m], M.fois(J[a], d * 6)); return [tube('mur', noeud, h, 1.4), tube('mur', h, M.plus(J[m], M.fois(J[a], -d * 6.5)), 1.7), boule('fonte', M.plus(J[m], M.fois(J[a], -d * 7.5)), 2.8)]; }); }
export const serviette = J => [boite('clair', M.plus(J.cG, [-4.5, 3, 0]), [4, 15, 11])];
export const elastique = (a, b) => tube('elastique', a, b, .8);
// Limite à ne pas dépasser : un plan translucide à hauteur d'épaule.
export const limite = y => [['boite', 'limite', [0, y, 26], [118, .8, 84], [0, 0, 0]]];
export const cage = (z, h = 212, w = 58) => [[-w, z], [w, z]].flatMap(([x]) => [tube('bati', [x, 0, z], [x, h, z], 3), boite('bati', [x, 2.5, z + 14], [7, 5, 56])]).concat([tube('bati', [-w, h, z], [w, h, z], 3)]);
export { mid };
