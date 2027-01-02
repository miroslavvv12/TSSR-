// Le corps en 3D pendant tout le geste, pas seulement au départ et à l'arrivée : rien ne saute, rien ne se déboîte, rien ne traverse.
import * as M from '../js/trois/maths.js';
import { N, REPOS } from '../js/trois/squelette.js';
import { GESTES, image } from '../js/trois/gestes.js';

const D = 180 / Math.PI, PAS = 48, os = (W, n) => M.pos(W[N[n]]), bas = m => M.sens(m, [0, -1, 0]);
const angle = (a, b) => Math.acos(M.borne(M.scal(a, b), -1, 1)) * D, dans = (W, p, e, axe) => M.sens(M.inv(W[p]), M.sens(W[e], axe));
// Rotation d'un os sur sa longueur, par rapport à celui qui le porte.
const torsion = (W, p, e, r) => { const z = M.sens(W[p], M.sens(M.inv(REPOS[p]), M.sens(REPOS[e], [0, 0, 1]))), y = M.sens(W[e], [0, 1, 0]), yp = M.sens(W[p], M.sens(M.inv(REPOS[p]), M.sens(REPOS[e], [0, 1, 0]))), w = M.croix(yp, y), c = M.scal(yp, y);
  const v = M.plus(M.plus(M.fois(z, c), M.croix(w, z)), M.fois(w, M.scal(w, z) / Math.max(.02, 1 + c))); return Math.atan2(M.scal(v, M.sens(W[e], [1, 0, 0])), M.scal(v, M.sens(W[e], [0, 0, 1]))) * D; };
const segment = (p, a, b) => { const ab = M.moins(b, a), t = M.borne(M.scal(M.moins(p, a), ab) / M.scal(ab, ab), 0, 1); return M.long(M.moins(p, M.plus(a, M.fois(ab, t)))); };

export function controle(ids = Object.keys(GESTES)) {
  const mal = new Set();
  for (const id of ids) {
    const cy = GESTES[id].cy, suite = [...Array(PAS + (cy ? 2 : 1))].map((_, i) => image(id, cy ? i / PAS % 1 : i / PAS).W), dit = (t, v) => mal.add(`${id} : ${t}${v === undefined ? '' : ' ' + Math.round(v)}`);
    // Un coude ou un genou ne se plie pas au milieu du geste s'il est tendu au départ et à l'arrivée.
    if (!cy) for (const c of ['G', 'D']) for (const [n, a, e] of [['coude', 'bras', 'avant'], ['genou', 'cuisse', 'tibia']]) { const v = suite.map(W => 180 - angle(bas(W[N[a + c]]), bas(W[N[e + c]]))), d = Math.min(v[0], v.at(-1)) - Math.min(...v); if (d > 15) dit(n + c + ' se plie au milieu de', d); }
    suite.forEach((W, i) => {
      if (!W.every(m => m.every(Number.isFinite))) return dit('nombre impossible');
      const tete = M.point(W[N.tete], [0, 9, 1]), b = [M.point(W[N.thorax], [0, 22, 2]), M.point(W[N.thorax], [0, 4, 3]), M.point(W[N.bassin], [0, 2, 2])];
      for (const c of ['G', 'D']) {
        for (const [e, p] of [['bras', 'thorax'], ['cuisse', 'bassin'], ['avant', 'bras'], ['tibia', 'cuisse']]) {
          const pn = N[p + c] ?? N[p], en = N[e + c], t = torsion(W, pn, en); if (Math.abs(t) > (e === 'bras' ? 120 : e === 'cuisse' ? 92 : 12)) dit(e + c + ' trop tourné', t);
          if (i) { const u = Math.max(...[[1, 0, 0], [0, 1, 0]].map(a => angle(dans(W, pn, en, a), dans(suite[i - 1], pn, en, a)))); if (u > 22) dit(e + c + ' saute', u); }
        }
        const ti = bas(W[N['tibia' + c]]), pied = W[N['pied' + c]], ch = 180 - angle(ti, M.sens(pied, [0, 0, 1])), tr = Math.abs(angle(ti, M.sens(pied, [1, 0, 0])) - 90);
        if (ch < 50 || ch > 162) dit('cheville ' + c + ' pliée à', ch); if (tr > 30) dit('pied ' + c + ' de travers', tr);
        const coude = 180 - angle(bas(W[N['bras' + c]]), bas(W[N['avant' + c]])); if (coude < 28) dit('coude ' + c + ' trop plié', coude);
        const pts = [[os(W, 'avant' + c), os(W, 'main' + c)], [os(W, 'main' + c), M.point(W[N['main' + c]], [0, -7.6, 0])]].flatMap(([p, q]) => [.3, .6, 1].map(k => M.mele(p, q, k)));
        for (const q of pts) {
          if (M.long(M.moins(q, tete)) < 9) dit('main ' + c + ' dans la tête'); if (Math.min(segment(q, b[0], b[1]), segment(q, b[1], b[2])) < 9) dit('bras ' + c + ' dans le buste');
          for (const d of ['G', 'D']) if (segment(q, os(W, 'cuisse' + d), os(W, 'tibia' + d)) < 6) dit(`bras ${c} dans la cuisse ${d}`);
        }
      }
    });
  }
  return [...mal];
}
