// Tous les gestes de l'appli : la pose, le matériel et les muscles à colorer pour un moment donné.
import { CATALOGUE } from '../donnees/corrections.js';
import { pose, reperes, entre } from './squelette.js';
import { doux } from './maths.js';
import { HAUT } from './poses-haut.js';
import { LIBRES } from './poses-libres.js';
import { BAS } from './poses-bas.js';

export const GESTES = { ...HAUT, ...LIBRES, ...BAS };
export const GROUPE = { pecs: 1, dos: 2, epaules: 3, biceps: 4, triceps: 5, avantbras: 6, abdos: 7, fessiers: 8, cuisses: 9, ischios: 10, mollets: 11 };
// Le premier muscle est le principal, les autres aident. Le cardio fait surtout travailler les jambes.
export function musclesDe(g) { const r = {}, pose1 = (m, c) => { for (const x of m === 'cardio' ? ['cuisses', 'mollets', 'fessiers'] : [m]) r[GROUPE[x]] ||= [c]; }; g.forEach((m, i) => pose1(m, i || m === 'cardio' && g.length > 1 && i ? 'muscle2' : 'muscle')); return r; }
export const geste = id => GESTES[id];

// Un réglage écrit d'un seul côté du geste part de sa valeur de repos, pas de celle d'arrivée.
const REPOS = { h: [0, 92, 0], ro: [0, 0, 0, 0], v: [0, 0, 0], t: [0, 0, 0] }, MEMBRE = { cl: [0, 0], po: 0, pi: 0, or: 0 };
function complete(d, a) {
  const r = [d, a].map(p => ({ ...REPOS, ...p, ro: [...(p.ro || []), 0, 0, 0, 0].slice(0, 4) }));
  for (const m of ['b', 'bG', 'bD', 'j', 'jG', 'jD']) if (r[0][m] && r[1][m]) r.forEach((p, i) => { const autre = r[1 - i][m]; p[m] = { ...Object.fromEntries(Object.entries(MEMBRE).filter(([c]) => c in autre)), ...p[m] }; });
  return r;
}
const courbe = (d, via, a, k) => via ? entre(entre(d, { ...d, ...via }, k), entre({ ...d, ...via }, a, k), k) : entre(d, a, k);
for (const g of Object.values(GESTES)) if (!g.cy) g.p0 = complete(g.d, g.a);
// x : avancée du geste de 0 (départ) à 1 (arrivée), ou moment du cycle pour un geste qui tourne en boucle.
export function image(id, x) {
  const d = GESTES[id]; if (!d) return null;
  const W = pose(d.cy ? d.cy(x) : courbe(d.p0[0], d.via, d.p0[1], x)), J = reperes(W);
  return { W, J, objets: d.o ? d.o(J, d.cy ? .5 + .5 * Math.sin(2 * Math.PI * x) : x, x) : [] };
}
// Temps du geste : on monte en 1,6 s, on tient, on redescend en 2,6 s.
export function avance(id, ms) {
  const d = GESTES[id], v = d.vite || 1;
  if (d.cy) return (ms / 1500 * v) % 1;
  const T = d.vite > 1 || d.vite === 1 ? [420, 60, 420, 60] : [1600, 500, 2600, 400]; let t = ms % T.reduce((a, b) => a + b);
  if (t < T[0]) return doux(t / T[0]); t -= T[0]; if (t < T[1]) return 1; t -= T[1]; if (t < T[2]) return doux(1 - t / T[2]); return 0;
}
export const SANS_GESTE = Object.keys(CATALOGUE).filter(id => !GESTES[id]);
