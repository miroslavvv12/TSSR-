// Gestes du haut du corps : d = départ, a = arrivée, o = matériel, v = angle de la caméra (0 : de face, 90 : côté gauche du corps).
import * as Q from './materiel.js';
import * as M from './maths.js';

const DROIT = { h: [0, 91.5, 0] }, FENDU = { h: [0, 89, 0], jG: { p: [9, 7.4, 20] }, jD: { p: [-9, 7.4, -22], pi: 18, or: 18 } };
const ASSIS = { h: [0, 52, 0], j: { p: [11, 7.4, 43], g: 8 } };
const LAT = { ab: 5, fl: 4, co: 14, do: .35 };                       // bras qui ne travaille pas
const LIGNE = 138;                                                  // hauteur des épaules, debout
const deux = (p, d, a, o) => ({ d: { ...p, ...d }, a: { ...p, ...a }, ...o });
const c = (co, x = {}) => ({ b: { fl: 2, ab: 4, pr: -90, do: 1, ...x, co } });
const g = (bG, x = {}) => ({ bG: { do: 1, ...bG }, bD: LAT, ...x });
const levier = (J, pivot) => [['mG', 1], ['mD', -1]].flatMap(([m, s]) => { const ext = M.plus(J[m], [s * 9, 0, 0]), p = [s * pivot[0], pivot[1], pivot[2]]; return [Q.tube('acier', M.plus(J[m], [s * -6, 0, 0]), ext, 1.7), Q.tube('bati', ext, p, 2.4), Q.tube('bati', p, [s * pivot[0], 3, pivot[2]], 2.8)]; });

export const HAUT = {
  /* Pectoraux */
  devassis: deux(ASSIS, { b: { m: [24, 88, 31], c: [.6, -1, -.5], pouce: [-1, 0, 0], do: 1 } }, { b: { m: [21, 92, 56], c: [.6, -1, -.2], pouce: [-1, 0, 0], do: 1 } }, { v: 48, o: (J, k) => [...Q.siege(40), ...levier(J, [37, 128, -24]), Q.tube('bati', [-37, 128, -24], [37, 128, -24], 2.6), ...Q.pile([0, -46], k)] }),
  devserre: deux(ASSIS, { b: { m: [15, 86, 30], c: [.15, -1, -.3], pouce: [0, 1, 0], do: 1 } }, { b: { m: [13, 91, 56], c: [.15, -1, -.2], pouce: [0, 1, 0], do: 1 } }, { v: 52, o: (J, k) => [...Q.siege(40), ...[['mG', 1], ['mD', -1]].flatMap(([m, s]) => [Q.poignee(J[m], [0, 1, 0], 16), Q.tube('bati', M.plus(J[m], [0, 8, 0]), [s * 37, 128, -24], 2.4), Q.tube('bati', [s * 37, 128, -24], [s * 37, 3, -24], 2.8)]), Q.tube('bati', [-37, 128, -24], [37, 128, -24], 2.6), ...Q.pile([0, -46], k)] }),
  develast: deux(FENDU, { ro: [6, 0, 0], b: { m: [21, 119, 28], c: [.5, -1, -.4], pouce: [-1, 0, 0], do: 1 } }, { ro: [6, 0, 0], b: { m: [15, 123, 55], c: [.5, -1, -.2], pouce: [-1, 0, 0], do: 1 } }, { v: 52, o: (J, k) => [...Q.poulie([30, 118, -74], J.mG, k), ...Q.poulie([-30, 118, -74], J.mD, k), Q.poignee(J.mG, [1, 0, 0]), Q.poignee(J.mD, [1, 0, 0])] }),
  pompemur: deux({}, { h: [0, 91.6, 9], ro: [7, 0, 0], b: { m: [20, 124, 69], c: [.6, -1, -.2], pouce: [-1, 0, 0], po: -68, do: .1 } }, { h: [0, 88.6, 22.5], ro: [16, 0, 0], b: { m: [20, 124, 69], c: [.6, -1, -.2], pouce: [-1, 0, 0], po: -76, do: .1 }, j: { p: [8.6, 7.4, -.6], pi: 6 } }, { v: 82, e: 8, o: () => Q.mur('z', 74) }),
  pallof: deux({ h: [0, 89, 0], j: { p: [13, 7.4, -.6], g: 12 } }, { bG: { m: [4, 113, 20], c: [1, -.7, -.1], pouce: [0, 1, 0], do: 1 }, bD: { m: [-4, 113, 20], c: [-1, -.7, -.1], pouce: [0, 1, 0], do: 1 } }, { bG: { m: [4, 117, 54], c: [1, -.7, 0], pouce: [0, 1, 0], do: 1 }, bD: { m: [-4, 117, 54], c: [-1, -.7, 0], pouce: [0, 1, 0], do: 1 } }, { v: 32, o: (J, k) => [...Q.poulie([-88, 114, 20], Q.milieu(J), k), Q.poignee(Q.milieu(J), [0, 1, 0], 15)] }),
  paumes: deux(ASSIS, { b: { m: [2, 80, 29], c: [.5, -1, -.2], pouce: [0, 1, 0], do: 0 } }, { b: { m: [1.4, 80, 29], c: [.5, -1, -.2], pouce: [0, 1, 0], do: 0 } }, { v: 28, o: () => Q.chaise(40) }),
  coussin: deux(ASSIS, { b: { m: [14, 82, 32], c: [.2, -1, -.2], pouce: [0, 1, 0], do: .3 } }, { b: { m: [11.5, 82, 32], c: [.2, -1, -.2], pouce: [0, 1, 0], do: .3 } }, { v: 30, o: (J, k) => [...Q.chaise(40), Q.boite('siege', [0, 78, 22], [26 - 5 * k, 24, 24])] }),
  isoavant: deux(DROIT, g({ co: 88, fl: 2, ab: 4 }), g({ co: 88, fl: 4, ab: 4 }), { v: 84, e: 8, o: () => Q.mur('z', 41) }),
  isoint: deux(DROIT, g({ co: 90, ab: 5, do: 0 }), g({ co: 90, ab: 5, ro: 2, do: 0 }), { v: 64, o: J => [Q.boite('mur', [J.mG[0] - 6, 105, 34], [6, 210, 14]), ...Q.serviette(J)] }),

  /* Dos */
  tirage: deux({ h: [0, 52, 0], j: { p: [13, 14, 42], g: 12, pi: -14 } }, { b: { m: [15, 97, 53], c: [.2, -1, -.4], pouce: [0, 1, 0], do: 1 } }, { b: { m: [16, 84, 20], c: [.25, -.5, -1], pouce: [0, 1, 0], do: 1, cl: [-2, -12] } }, { v: 98, o: (J, k) => [...Q.siege(40, { dossier: 0 }), Q.boite('siege', [0, 84, 17], [24, 30, 7]), Q.tube('bati', [0, 84, 21], [0, 60, 40], 2.6), Q.tube('bati', [0, 60, 40], [0, 3, 46], 2.6), ...[['mG', 1], ['mD', -1]].flatMap(([m, s]) => [Q.poignee(J[m], [0, 1, 0], 15), Q.tube('bati', M.plus(J[m], [0, -7, 0]), [s * 30, 30, 62], 2.3), Q.tube('bati', [s * 30, 30, 62], [s * 30, 3, 62], 2.8)]), Q.tube('bati', [-30, 30, 62], [30, 30, 62], 2.4), ...Q.pile([0, 82], k), Q.boite('bati', [0, 9, 47], [50, 3, 12], [-14, 0, 0])] }),
  tirelast: deux(ASSIS, { b: { m: [9, 74, 48], c: [.2, -1, -.3], pouce: [0, 1, 0], do: 1 } }, { b: { m: [17, 72, 15], c: [.25, -.6, -1], pouce: [0, 1, 0], do: 1, cl: [-2, -12] } }, { v: 58, o: (J, k) => { const n = [0, 73 - k, 62 - 30 * k]; return [...Q.banc(40, -20, 34), ...Q.corde(J, n), ...Q.poulie([0, 72, 104], n, k)]; } }),
  tirbas: deux({ h: [0, 42, 0], j: { p: [12, 24, 76], g: 10, pi: -72 } }, { ro: [8, 0, 0], b: { m: [5, 74, 58], c: [.3, -1, -.3], pouce: [0, 1, 0], do: 1 } }, { ro: [-4, 0, 0], b: { m: [5.5, 62, 20], c: [.4, -.6, -1], pouce: [0, 1, 0], do: 1, cl: [-2, -12] } }, { v: 62, o: (J, k) => { const m = Q.milieu(J); return [...Q.banc(30, -24, 46), Q.boite('bati', [0, 27, 86], [56, 26, 4], [-18, 0, 0]), Q.poignee(J.mG, [0, 1, 0]), Q.poignee(J.mD, [0, 1, 0]), Q.tube('acier', J.mG, M.plus(m, [0, 0, 9]), 1.2), Q.tube('acier', J.mD, M.plus(m, [0, 0, 9]), 1.2), ...Q.poulie([0, 46, 118], M.plus(m, [0, 0, 9]), k)]; } }),
  omoelast: deux(DROIT, { b: { co: 90, ab: 5, ro: 14, do: 1, pr: 0 } }, { b: { co: 90, ab: 6, ro: -16, do: 1, pr: 0, cl: [-2, -12] } }, { v: 24, o: J => [Q.elastique(J.mG, J.mD)] }),
  omoplates: deux(ASSIS, { v: [5, 0, 0], b: { m: [13, 64, 22], c: [.7, -.4, -.8], pouce: [-.5, 0, 1], do: .1, cl: [4, 10] } }, { b: { m: [13, 64, 22], c: [.7, -.4, -.8], pouce: [-.5, 0, 1], do: .1, cl: [-4, -14] } }, { v: 140, o: () => Q.chaise(40).slice(0, 5) }),
  isoarr: deux(DROIT, g({ co: 92, fl: -4, ab: 5 }), g({ co: 92, fl: -9, ab: 5 }), { v: 70, o: () => Q.mur('z', -17) }),
  superman: deux({ h: [0, 13, -20], ro: [90, 0, 0], j: { fl: 2, ab: 4, ge: 2, pa: 62 } }, { b: { fl: -7, ab: 9, co: 6, pr: -90, do: .2 } }, { v: [-26, 0, 0], t: [-10, 0, 0], b: { fl: -16, ab: 9, co: 4, pr: -90, do: .2, cl: [0, -10] } }, { v: 62, e: 16, o: () => Q.tapisSol(0) }),
  charniere: deux({ b: { m: [-9, 126, 17], c: [.9, -.8, .3], pouce: [0, 1, 0], do: 0, l: 1 } }, { h: [0, 91, 0] }, { h: [0, 85, -17], ro: [62, 0, 0], t: [-14, 0, 0] }, { v: 80 }),

  /* Épaules */
  rotelast: deux(DROIT, g({ co: 90, ab: 7, ro: 42 }), g({ co: 90, ab: 7, ro: -28 }), { v: 20, o: (J, k) => [...Q.poulie([-84, 110, 24], J.mG, k, { monte: 16 }), Q.poignee(J.mG, J.axeG), ...Q.serviette(J)] }),
  rotintelast: deux(DROIT, g({ co: 90, ab: 7, ro: -28 }), g({ co: 90, ab: 7, ro: 46 }), { v: 16, o: (J, k) => [...Q.poulie([88, 110, 24], J.mG, k, { monte: 16 }), Q.poignee(J.mG, J.axeG), ...Q.serviette(J)] }),
  elevavant: deux(DROIT, { b: { fl: 6, ab: 5, co: 10, do: 1 } }, { b: { fl: 52, ab: 3, co: 8, do: 1 } }, { v: 58, e: 13, o: J => [...Q.halteres(J, 4.4, 11), ...Q.limite(LIGNE)] }),
  scaption: deux(DROIT, { b: { fl: 6, ab: 9, co: 10, do: 1 } }, { b: { fl: 46, ab: 27, co: 8, do: 1 } }, { v: 32, e: 13, o: J => [...Q.halteres(J, 4.4, 11), ...Q.limite(LIGNE)] }),
  isoext: deux(DROIT, g({ co: 90, ab: 5, do: .1 }), g({ co: 90, ab: 5, ro: -2, do: .1 }), { v: -28, o: J => [Q.boite('mur', [J.mG[0] + 8.5, 105, 14], [6, 210, 110]), ...Q.serviette(J)] }),
  iso: deux(DROIT, g({ co: 90, ab: 5, do: .1 }), g({ co: 90, ab: 5, ro: -2, do: .1 }), { v: -28, o: J => [Q.boite('mur', [J.mG[0] + 8.5, 105, 14], [6, 210, 110]), ...Q.serviette(J)] }),

  /* Biceps */
  ...Object.fromEntries([['biceps', -90], ['marteau', 0]].map(([n, pr]) => [n, deux({ ...ASSIS, ro: [6, 0, 0] }, { b: { fl: 42, ab: 2, co: 18, pr, do: 1 } }, { b: { fl: 42, ab: 2, co: 118, pr, do: 1 } }, { v: 60, o: J => [...Q.siege(40, { dossier: 0 }), Q.boite('siege', [0, 76, 31], [46, 6, 32], [44, 0, 0]), Q.tube('bati', [0, 70, 34], [0, 3, 46], 3), Q.tube('bati', [-24, 2.5, 46], [24, 2.5, 46], 2.5), ...(pr ? Q.barre(J, { demi: 40, d: 11, n: 1 }) : Q.halteres(J, 5, 12))] })])),
  curlpoulie: deux(DROIT, c(14), c(124), { v: 56, o: (J, k) => [...Q.barrette(J), ...Q.poulie([0, 14, 62], Q.milieu(J), k)] }),
  curlelast: deux(DROIT, c(16, { pr: 0 }), c(122, { pr: 0 }), { v: 56, o: (J, k) => { const n = M.plus(Q.milieu(J), [0, -9 + 2 * k, 8 - 4 * k]); return [...Q.corde(J, n), ...Q.poulie([0, 14, 62], n, k)]; } }),
  curltable: deux(ASSIS, g({ fl: 50, ab: 4, co: 42, pr: -90 }), g({ fl: 50, ab: 4, co: 122, pr: -90 }), { v: 52, o: J => [...Q.chaise(40), ...Q.table(75, 14, 62, { x: 8 }), ...Q.haltere(J.mG, J.axeG, 4, 10)] }),
  ...Object.fromEntries([['isotable', -90, 0], ['isomarteau', 0, 1]].map(([n, pr, f]) => [n, deux(ASSIS, { b: { fl: 8, ab: 4, co: 84, pr, do: f } }, { b: { fl: 8, ab: 4, co: 86, pr, do: f } }, { v: 52, e: -4, o: J => [...Q.chaise(40), ...Q.table(J.mG[1] + (f ? 11 : 4.5), 20, 64)] })])),
  isomain: deux(DROIT, { bG: { fl: 4, ab: 5, co: 90, pr: -90, do: .8 }, bD: { m: [13, 114, 30], c: [-.9, -1, .1], pouce: [.5, 0, -1], do: .3 } }, { bG: { fl: 4, ab: 5, co: 92, pr: -90, do: .8 }, bD: { m: [13, 114, 30], c: [-.9, -1, .1], pouce: [.5, 0, -1], do: .3 } }, { v: 24 }),

  /* Triceps */
  triceps: deux(DROIT, { ro: [5, 0, 0], ...c(104, { pr: 90 }) }, { ro: [5, 0, 0], ...c(10, { pr: 90 }) }, { v: 56, o: (J, k) => [...Q.barrette(J, 21), ...Q.poulie([0, 196, 42], Q.milieu(J), k)] }),
  tricorde: deux(DROIT, { ro: [5, 0, 0], ...c(104, { pr: 0 }) }, { ro: [5, 0, 0], ...c(8, { pr: 30, ab: 9 }) }, { v: 52, o: (J, k) => { const n = M.plus(Q.milieu(J), [0, 15 + 4 * k, 2 + 2 * k]); return [...Q.corde(J, n), ...Q.poulie([0, 196, 42], n, k)]; } }),
  trielast: deux(DROIT, { ro: [5, 0, 0], ...c(104) }, { ro: [5, 0, 0], ...c(12) }, { v: 52, o: (J, k) => [...Q.barrette(J, 21), ...Q.poulie([0, 196, 42], Q.milieu(J), k)] }),
  tri1bras: deux(DROIT, g({ fl: 2, ab: 4, co: 104, pr: 90 }, { ro: [5, 0, 0] }), g({ fl: 2, ab: 4, co: 10, pr: 90 }, { ro: [5, 0, 0] }), { v: 56, o: (J, k) => [Q.poignee(J.mG, J.axeG), ...Q.poulie([20, 196, 42], J.mG, k)] }),
  ...Object.fromEntries([['isotribas', 6, 84, 5], ['isotri45', 30, 58, 11]].map(([n, fl, co, ab]) => [n, deux(ASSIS, { b: { fl, ab, co, pr: 0, do: 1 } }, { b: { fl, ab, co: co - 2, pr: 0, do: 1 } }, { v: 52, o: J => [...Q.chaise(40), ...Q.table(J.mG[1] - 5.5, J.mG[2] - 12, J.mG[2] + 34)] })])),
  isocuisse: deux(ASSIS, { b: { m: [12, 63, 22], c: [.5, -.2, -1], pouce: [0, 0, 1], do: 1 } }, { b: { m: [12, 62, 22], c: [.5, -.2, -1], pouce: [0, 0, 1], do: 1 } }, { v: 42, o: () => Q.chaise(40) }),
  isotrimain: deux(DROIT, { bG: { fl: 4, ab: 5, co: 90, pr: 0, do: 1 }, bD: { m: [15, 103, 30], c: [-.9, -1, -.1], pouce: [0, 0, 1], po: 10, do: .3 } }, { bG: { fl: 4, ab: 5, co: 88, pr: 0, do: 1 }, bD: { m: [15, 103, 30], c: [-.9, -1, -.1], pouce: [0, 0, 1], po: 10, do: .3 } }, { v: 20 }),

  /* Avant-bras, posés sur une table */
  ...(() => {
    const A = { fl: 46, ab: 4, co: 44 }, pose = (x, y, o, v = 46) => deux(ASSIS, g({ ...A, ...x }), g({ ...A, ...y }), { v, dist: .62, vise: J => M.plus(J.mG, [-6, -3, -12]), o: J => [...Q.chaise(40), ...Q.table(J.pG[1] - 4, 8, J.pG[2] + (o === 'balle' ? 20 : -1), { x: 8 }), ...(o === 'balle' ? [] : o === 'bouteille' ? [Q.tube('clair', M.plus(J.mG, M.fois(J.axeG, -7)), M.plus(J.mG, M.fois(J.axeG, 15)), 3.4), Q.tube('accent', M.plus(J.mG, M.fois(J.axeG, 15)), M.plus(J.mG, M.fois(J.axeG, 18)), 1.6)] : Q.haltere(J.mG, J.axeG, 4, 10))] });
    return {
      balle: { ...pose({ pr: 0, do: .5 }, { pr: 0, do: .78 }, 'balle'), o: (J, k) => [...Q.chaise(40), ...Q.table(J.pG[1] - 4, 8, J.pG[2] + 20, { x: 8 }), Q.boule('accent', J.mG, 4 - .8 * k)] },
      poignetflex: pose({ pr: -90, po: -38, do: 1 }, { pr: -90, po: 42, do: 1 }), poignetext: pose({ pr: 90, po: 40, do: 1 }, { pr: 90, po: -42, do: 1 }), pronosup: pose({ pr: -75, do: 1 }, { pr: 80, do: 1 }, 'bouteille', 20),
    };
  })(),
};
