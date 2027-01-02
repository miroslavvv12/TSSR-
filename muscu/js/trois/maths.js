// Calculs 3D : vecteurs [x, y, z] et matrices 4 x 4 rangées par colonnes, comme les attend WebGL.
export const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const fois = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const scal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = a => Math.hypot(a[0], a[1], a[2]);
export const unit = a => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mele = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
export const borne = (x, a, b) => Math.min(b, Math.max(a, x));
const R = Math.PI / 180;

export const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function mul(a, b) {
  const r = new Array(16);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
  return r;
}
export const dep = ([x, y, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const ech = ([x, y, z]) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const rx = d => { const c = Math.cos(d * R), s = Math.sin(d * R); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const ry = d => { const c = Math.cos(d * R), s = Math.sin(d * R); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
export const rz = d => { const c = Math.cos(d * R), s = Math.sin(d * R); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
export const repere = (x, y, z, o = [0, 0, 0]) => [...x, 0, ...y, 0, ...z, 0, ...o, 1];
export const point = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
export const sens = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
export const pos = m => [m[12], m[13], m[14]];
// Inverse d'une matrice faite seulement de rotations et d'un déplacement.
export function inv(m) { const t = [-(m[0] * m[12] + m[1] * m[13] + m[2] * m[14]), -(m[4] * m[12] + m[5] * m[13] + m[6] * m[14]), -(m[8] * m[12] + m[9] * m[13] + m[10] * m[14])]; return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, ...t, 1]; }
export function perspective(angle, rapport, pres, loin) { const f = 1 / Math.tan(angle * R / 2); return [f / rapport, 0, 0, 0, 0, f, 0, 0, 0, 0, (loin + pres) / (pres - loin), -1, 0, 0, 2 * loin * pres / (pres - loin), 0]; }
export const projete = (m, p) => { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], q = point(m, p); return [q[0] / w, q[1] / w, w]; };
// Transforme un « oui » lent au début et à la fin : le geste paraît naturel.
export const doux = k => k * k * (3 - 2 * k);

/* Rotation à mi-chemin entre deux repères, pour que l'épaule garde son volume quand le bras se lève. */
function quat(m) {
  const t = m[0] + m[5] + m[10]; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[6] - m[9]) / s, (m[8] - m[2]) / s, (m[1] - m[4]) / s, s / 4]; }
  else if (m[0] > m[5] && m[0] > m[10]) { const s = Math.sqrt(1 + m[0] - m[5] - m[10]) * 2; q = [s / 4, (m[4] + m[1]) / s, (m[8] + m[2]) / s, (m[6] - m[9]) / s]; }
  else if (m[5] > m[10]) { const s = Math.sqrt(1 + m[5] - m[0] - m[10]) * 2; q = [(m[4] + m[1]) / s, s / 4, (m[9] + m[6]) / s, (m[8] - m[2]) / s]; }
  else { const s = Math.sqrt(1 + m[10] - m[0] - m[5]) * 2; q = [(m[8] + m[2]) / s, (m[9] + m[6]) / s, s / 4, (m[1] - m[4]) / s]; }
  return q;
}
export function mi(a, b, o) {
  const p = quat(a); let q = quat(b); if (p.reduce((t, x, i) => t + x * q[i], 0) < 0) q = q.map(x => -x);
  const r = p.map((x, i) => x + q[i]), l = Math.hypot(...r) || 1, [x, y, z, w] = r.map(v => v / l);
  return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, ...o, 1];
}
