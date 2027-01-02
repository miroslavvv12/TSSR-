// Quel muscle est sous le doigt ? On projette les triangles du corps et on garde le plus proche.
import { matrices, miroir, N } from './squelette.js';
import { points } from './rendu.js';

const NB = Object.keys(N).length; let memo = null;
function places(W) {
  if (memo?.W === W) return memo;
  const { P, OI, OW } = points(), g = matrices(W), n = P.length / 3, cotes = [];
  for (const s of [1, -1]) {
    const q = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const x = P[i * 3] * s, y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let e = 0; e < 4; e++) { const k = OW[i * 4 + e]; if (!k) continue; const o = OI[i * 4 + e], m = (s > 0 ? o : miroir(o)) * 16; q[i * 3] += k * (g[m] * x + g[m + 4] * y + g[m + 8] * z + g[m + 12]); q[i * 3 + 1] += k * (g[m + 1] * x + g[m + 5] * y + g[m + 9] * z + g[m + 13]); q[i * 3 + 2] += k * (g[m + 2] * x + g[m + 6] * y + g[m + 10] * z + g[m + 14]); } }
    cotes.push(q);
  }
  return memo = { W, cotes };
}
export function groupeTouche(W, vp, x, y, largeur, hauteur) {
  if (!points() || !NB) return null;
  const { MU, I } = points(), { cotes } = places(W), R = 20, rx = R / largeur * 2, ry = R / hauteur * 2;
  // Le doigt est large : on regarde d'abord au centre, puis autour, et un vrai muscle passe avant la peau.
  const essais = [[0, 0], ...[.35, .7, 1].flatMap(r => [...Array(8)].map((_, i) => [Math.cos(i * Math.PI / 4) * r * rx, Math.sin(i * Math.PI / 4) * r * ry]))].map(([a, b]) => ({ x: x + a, y: y + b, z: Infinity, g: 0 }));
  for (const q of cotes) {
    const n = q.length / 3, E = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = q[i * 3], b = q[i * 3 + 1], c = q[i * 3 + 2], w = vp[3] * a + vp[7] * b + vp[11] * c + vp[15]; E[i * 3] = (vp[0] * a + vp[4] * b + vp[8] * c + vp[12]) / w; E[i * 3 + 1] = (vp[1] * a + vp[5] * b + vp[9] * c + vp[13]) / w; E[i * 3 + 2] = w; }
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = E[a], ay = E[a + 1], bx = E[b], by = E[b + 1], cx = E[c], cy = E[c + 1];
      if (Math.min(ax, bx, cx) > x + rx || Math.max(ax, bx, cx) < x - rx || Math.min(ay, by, cy) > y + ry || Math.max(ay, by, cy) < y - ry) continue;
      const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (!d) continue;
      for (const e of essais) { const u = ((e.x - ax) * (cy - ay) - (cx - ax) * (e.y - ay)) / d, v = ((bx - ax) * (e.y - ay) - (e.x - ax) * (by - ay)) / d; if (u < 0 || v < 0 || u + v > 1) continue; const z = E[a + 2] + u * (E[b + 2] - E[a + 2]) + v * (E[c + 2] - E[a + 2]); if (z < e.z) { e.z = z; e.g = MU[a / 3 * 4]; } }
    }
  }
  return essais.find(e => e.g >= 1 && e.g <= 11)?.g ?? null;
}
