// Place de la caméra : tout le geste tient dans l'image, sans bouger pendant le mouvement.
import * as M from './maths.js';
import { GESTES, image } from './gestes.js';
import { camera } from './rendu.js';

const memo = new Map();
export function cadre(id, rapport, yaw = null, pitch = null) {
  const g = GESTES[id], y = yaw ?? g.v ?? 40, p = pitch ?? g.e ?? 6, cle = [id, rapport.toFixed(2), y, p].join();
  if (memo.has(cle)) return memo.get(cle);
  const pts = [];
  for (const x of g.cy ? [0, .25, .5, .75] : [0, .5, 1]) { const { W, J } = image(id, x); W.forEach(m => pts.push(M.pos(m))); pts.push(M.point(W[4], [0, 23, 0]), M.point(W[4], [0, 10, 11]), J.mG, J.mD, M.point(W[23], [0, 0, 8]), M.point(W[24], [0, 0, 8])); if (g.vise) pts.splice(0, pts.length, ...[J.cG, J.pG, J.mG, J.eG].flatMap(q => [M.plus(q, [7, 9, 7]), M.moins(q, [7, 9, 7])])); }
  const c0 = { yaw: y, pitch: p, cible: [0, 80, 0], dist: 400 }, { x: ax, y: ay, z: az } = camera(c0, rapport);
  const pr = pts.map(q => [M.scal(q, ax), M.scal(q, ay), M.scal(q, az)]), b = i => [Math.min(...pr.map(q => q[i])), Math.max(...pr.map(q => q[i]))], [u0, u1] = b(0), [v0, v1] = b(1), [w0, w1] = b(2);
  const c = M.plus(M.plus(M.fois(ax, (u0 + u1) / 2), M.fois(ay, (v0 + v1) / 2)), M.fois(az, (w0 + w1) / 2)), t = Math.tan(12 * Math.PI / 180), marge = 11;
  const r = { yaw: y, pitch: p, cible: c, dist: Math.max(((v1 - v0) / 2 + marge) / t, ((u1 - u0) / 2 + marge) / t / rapport) + (w1 - w0) / 2 * .8 };
  if (memo.size > 400) memo.clear(); memo.set(cle, r); return r;
}
