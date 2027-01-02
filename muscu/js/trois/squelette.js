// Squelette du mannequin : 43 os, en centimètres, debout face à +z. Le côté gauche du corps est du côté +x.
// La place des articulations est mesurée sur les os de l'atlas d'anatomie qui a servi au corps (voir ../donnees/SOURCES.md).
// Une pose se décrit avec des angles d'anatomie, ou avec la place des mains et des pieds (les coudes et genoux suivent).
import * as M from './maths.js';

const EP = [16.6, 138.3, -.4], COUDE = [21.8, 110.4, -1], POIG = [26.1, 85.3, 4.2], DOIGT = [26.5, 77.7, 6], DOIGT2 = [27, 74.2, 8.2], POUCE = [28.6, 84, 5.4];
const HANCHE = [8.4, 86.1, 1.9], GENOU = [7.7, 45.2, -.6], CHEVILLE = [7.2, 7.4, -1.2], ORTEIL = [10.1, 2.4, 9.4];
const droite = ([x, y, z]) => [-x, y, z];

// [nom, parent, place au repos]
const G = [['clav', 2, [1.8, 140, 3.6]], ['bras', 5, EP], ['avant', 7, COUDE], ['main', 9, POIG], ['doigts', 11, DOIGT], ['bouts', 13, DOIGT2], ['cuisse', 0, HANCHE], ['tibia', 17, GENOU], ['pied', 19, CHEVILLE], ['orteils', 21, ORTEIL],
  // Os ajoutés au milieu des grosses articulations : ils tournent deux fois moins, et la chair garde son volume.
  ['delt', 5, EP], ['fesse', 0, HANCHE], ['rotule', 17, GENOU], ['saignee', 7, COUDE], ['pouce', 11, POUCE],
  // L'avant-bras tourne sur toute sa longueur : la moitié au milieu, le tout au poignet.
  ['vrille', 9, M.fois(M.plus(COUDE, POIG), .5)], ['manche', 9, POIG],
  // Attache du pectoral et du grand dorsal sur l'os du bras : elle suit le bras sans tourner, et le muscle s'étire.
  ['attache', 7, M.plus(M.fois(EP, .76), M.fois(COUDE, .24))],
  // Haut du trapèze : il remonte et se ramasse entre le cou et l'épaule quand le bras se lève.
  ['trapeze', 2, [9, 145.5, -3.5]]];
export const OS = [['bassin', -1, [0, 92, 0]], ['ventre', 0, [0, 100.5, -.5]], ['thorax', 1, [0, 115, -2]], ['cou', 2, [0, 145, -1]], ['tete', 3, [0, 153.5, .6]],
  ...G.flatMap(([n, p, o]) => [[n + 'G', p, o], [n + 'D', p < 5 ? p : p + 1, droite(o)]])];
export const N = Object.fromEntries(OS.map(([n], i) => [n, i]));
export const miroir = i => OS[i][0].endsWith('G') ? i + 1 : OS[i][0].endsWith('D') ? i - 1 : i;
// Repère d'un os qui descend de a vers b, charnière perpendiculaire au plan du membre. « avant » : côté vers lequel il se plie.
function reperer(a, b, avant) { const y = M.unit(M.moins(a, b)), z = M.unit(M.moins(avant, M.fois(y, M.scal(avant, y)))); return M.repere(M.croix(y, z), y, z, a); }
// Position de l'atlas : bras le long du corps, paumes devant.
const AVT = [0, 0, 1], INDEX = [29.4, 77.2, 6], PETIT = [23.9, 78.5, 6.3];
export const REPOS = OS.map(([n, , p]) => {
  const s = n.endsWith('D') ? -1 : 1, m = n.slice(0, -1), v = a => s > 0 ? a : droite(a), th = M.moins(v(INDEX), v(PETIT));
  if (m === 'bras') return reperer(p, v(COUDE), AVT);
  if (m === 'avant') return reperer(p, v(POIG), AVT);
  if (m === 'vrille' || m === 'manche') { const r = reperer(v(COUDE), v(POIG), AVT); return M.mul([...r.slice(0, 12), ...p, 1], M.ry(s * (m === 'vrille' ? 45 : 90))); }
  if (m === 'main') return reperer(p, v(DOIGT), th);
  if (m === 'doigts') return reperer(p, v(DOIGT2), th);
  if (m === 'bouts') return reperer(p, v([27.2, 71.5, 10.8]), th);
  if (m === 'pouce') return M.mul(reperer(v(POIG), v(DOIGT), th), M.dep(M.point(M.inv(reperer(v(POIG), v(DOIGT), th)), p)));
  if (m === 'cuisse') return reperer(p, v(GENOU), AVT);
  if (m === 'tibia') return reperer(p, v(CHEVILLE), AVT);
  if (m === 'pied' || m === 'orteils') return M.mul(M.dep(p), M.ry(s * 13));
  return M.dep(p);
});
for (const s of ['G', 'D']) for (const [a, b, c] of [['delt', 'clav', 'bras'], ['fesse', 'bassin', 'cuisse'], ['rotule', 'cuisse', 'tibia'], ['saignee', 'bras', 'avant']]) REPOS[N[a + s]] = M.mi(REPOS[N[a === 'fesse' ? b : b + s]], REPOS[N[c + s]], OS[N[a + s]][2]);
const INVERSE = REPOS.map(M.inv);
// Décalage de chaque os par rapport à son parent, dans le repère du parent.
const LOCAL = OS.map(([, pa], i) => pa < 0 ? [0, 0, 0] : M.point(INVERSE[pa], OS[i][2]));
const lg = (a, b) => M.long(M.moins(a, b)), BRAS = lg(EP, COUDE), AVANT = lg(COUDE, POIG), CUISSE = lg(HANCHE, GENOU), TIBIA = lg(GENOU, CHEVILLE);
export const CHEV = CHEVILLE[1];     // hauteur de la cheville quand le pied est à plat
export const PRISE = [0, -7.6, 0];   // creux de la main, là où passe une barre
export const PAUME = 3.4;            // distance entre ce creux et la barre, côté paume

/* Pose : tout est facultatif.
   h : place du bassin. ro : [penché en avant, tourné, incliné, roulé sur lui-même]. v : dos [enroulé, incliné, tourné]. t : tête [baissée, inclinée, tournée].
   bG, bD : bras ; jG, jD : jambes. b et j : les deux côtés à la fois (en miroir).
   Bras : { m: [x, y, z] place de la main, c: [x, y, z] vers où va le coude, pouce: [x, y, z] vers où va le pouce, l: 1 par rapport au buste }
       ou { fl, ab, ro : épaule, co : coude plié, pr : 0 pouce devant, 90 paume derrière, -90 paume devant }
       m avec { te : { a : angle du coude, x : sens où la main peut glisser } } : bras qui reste tendu
       et { po : poignet plié, do : doigts fermés de 0 à 1, cl: [épaule haussée, épaule avancée] }
   Jambe : { p: [x, y, z] place de la cheville, g : genou tourné vers l'extérieur } ou { fl, ab, ro, ge }
       et { pi : pointe de pied baissée (+) ou levée (-), pt : pied tourné vers l'extérieur, or : orteils pliés } */
const DEB = { h: [0, 92, 0], ro: [0, 0, 0], v: [0, 0, 0], t: [0, 0, 0] };
const miroirV = (v, s) => [v[0] * s, v[1], v[2]], R = Math.PI / 180, CHEVILLE_MIN = 74; // angle le plus fermé entre le tibia et un pied en l'air ; 90 : debout

// doux : le membre finit de se tendre en douceur sur cette longueur, au lieu de claquer en bout de course.
function deuxOs(a, cible, l1, l2, pole, doux = 0) {
  let d = M.moins(cible, a); const max = l1 + l2 - .05, trop = M.long(d) - max + doux;
  if (trop > 0) d = M.fois(M.unit(d), max - doux + (doux && doux * (1 - Math.exp(-trop / doux))));
  const l = Math.max(M.long(d), Math.abs(l1 - l2) + .5), u = M.unit(d), x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = M.unit(M.moins(pole, M.fois(u, M.scal(pole, u))));
  return { milieu: M.plus(M.plus(a, M.fois(u, x)), M.fois(p, h)), bout: M.plus(a, M.fois(u, l)) };
}
// Vers où regarde un genou : l'avant du bassin, tourné de g degrés vers l'extérieur, qui suit la jambe quand la hanche se plie.
// Une direction fixe ne marche pas : assis, la jambe part elle aussi vers l'avant, et le genou se retournait.
function versGenou(bassin, u, s, g) {
  const a = M.sens(bassin, [0, -1, 0]), v = M.sens(bassin, [s * Math.sin(g), 0, Math.cos(g)]), w = M.croix(a, u), c = M.scal(a, u);
  return M.plus(M.plus(M.fois(v, c), M.croix(w, v)), M.fois(w, M.scal(w, v) / Math.max(.05, 1 + c)));
}
export function pose(p = {}) {
  const o = { ...DEB, ...p }, W = new Array(OS.length), enf = (i, ...r) => { W[i] = r.reduce(M.mul, M.mul(W[OS[i][1]], M.dep(LOCAL[i]))); };
  W[0] = [M.dep(o.h), M.ry(o.ro[1]), M.rx(o.ro[0]), M.rz(o.ro[2]), M.ry(o.ro[3] || 0)].reduce(M.mul);
  const [en, inc, to] = o.v;
  enf(1, M.ry(to * .4), M.rx(en * .5), M.rz(-inc * .5)); enf(2, M.ry(to * .6), M.rx(en * .5), M.rz(-inc * .5));
  enf(3, M.ry(o.t[2] * .5), M.rx(o.t[0] * .5), M.rz(-o.t[1] * .5)); enf(4, M.ry(o.t[2] * .5), M.rx(o.t[0] * .5), M.rz(-o.t[1] * .5));
  for (const s of [1, -1]) {
    const k = s > 0 ? 0 : 1, b = { do: 0, po: 0, cl: [0, 0], ...o.b, ...(o.b?.m ? { m: miroirV(o.b.m, s), c: o.b.c && miroirV(o.b.c, s), pouce: o.b.pouce && miroirV(o.b.pouce, s) } : {}), ...(s > 0 ? o.bG : o.bD) };
    // « l » : la main est donnée par rapport au buste, comme s'il était debout. Elle le suit quand il bouge.
    if (b.m && b.l) { const q = M.mul(W[2], M.dep(M.fois(OS[2][2], -1))); b.m = M.point(q, b.m); b.c &&= M.sens(q, b.c); b.pouce &&= M.sens(q, b.pouce); }
    const [cl, br, av, ma, d1, d2] = [5, 7, 9, 11, 13, 15].map(i => i + k), po = N.pouceG + k; let vr = 0;
    // L'omoplate accompagne le bras : au-delà de 30°. La clavicule monte d'une vingtaine de degrés au plus.
    const pivot = M.point(W[2], M.point(M.dep(LOCAL[cl]), LOCAL[br])), vers = b.m ? M.sens(M.inv([...W[2]]), M.unit(M.moins(b.m, pivot))) : M.sens([M.rz(s * (b.ab ?? 6)), M.rx(-(b.fl ?? 0))].reduce(M.mul), [0, -1, 0]);
    const leve = Math.acos(M.borne(-vers[1], -1, 1)) * 180 / Math.PI, suit = Math.min(28, Math.max(0, leve - (b.m ? 40 : 30)) * .22);
    enf(cl, M.rz(s * (b.cl[0] + suit)), M.ry(-s * (b.cl[1] + Math.max(0, vers[2]) * suit * .35)));
    const epaule = M.point(W[cl], LOCAL[br]), base = [...W[2].slice(0, 12), 0, 0, 0, 1];
    if (b.m) {
      const pole = M.unit(b.c || [s * .35, -1, -.5]);
      let poignet = b.m, but = b.m;
      for (let i = 0; i < 6; i++) {
        // Bras qui reste tendu : la main glisse le long de « x » (sans x : vers l'épaule) jusqu'à ce que le coude fasse l'angle voulu.
        if (b.te) { const L = Math.sqrt(BRAS * BRAS + AVANT * AVANT - 2 * BRAS * AVANT * Math.cos(b.te.a * R)), d = M.moins(poignet, epaule), x = b.te.x || M.unit(d), q = M.scal(d, x), k = q * q - M.scal(d, d) + L * L, g = k > 0 ? M.fois(x, Math.sign(q) * Math.sqrt(k) - q) : [0, 0, 0]; but = M.plus(but, g); poignet = M.plus(poignet, g); }
        const { milieu, bout } = deuxOs(epaule, poignet, BRAS, AVANT, pole), dir = M.moins(bout, milieu);
        W[br] = reperer(epaule, milieu, M.long(M.croix(M.unit(dir), M.unit(M.moins(milieu, epaule)))) < .02 ? M.fois(pole, -1) : dir);
        // Repère de l'avant-bras, puis torsion jusqu'à ce que le pouce regarde où il faut.
        const plie = M.borne(-M.scal(M.unit(dir), M.sens(W[br], [0, 1, 0])), -1, 1), av0 = reperer(milieu, bout, M.sens(W[br], [0, Math.sqrt(1 - plie * plie), plie]));
        let pr = b.pr ?? 0;
        if (b.pouce) { const x = M.scal(b.pouce, M.sens(av0, [1, 0, 0])), z = M.scal(b.pouce, M.sens(av0, [0, 0, 1])); pr = -s * Math.atan2(x, z) * 180 / Math.PI; }
        W[av] = av0; W[ma] = [M.dep([0, -AVANT, 0]), M.ry(-s * pr), M.rz(s * -b.po), M.rx(b.pd || 0)].reduce(M.mul, W[av]); vr = pr;
        poignet = M.plus(poignet, M.moins(but, M.point(W[ma], [PRISE[0] - s * PAUME * (b.do ? 1 : 0), PRISE[1], PRISE[2]])));
      }
    } else {
      W[br] = [M.dep(epaule), base, M.rz(s * (b.ab ?? 6)), M.rx(-(b.fl ?? 0)), M.ry(-s * (b.ro ?? -90 * M.doux(M.borne(((b.ab ?? 6) - 70) / 80, 0, 1))))].reduce(M.mul);
      W[av] = [M.dep([0, -BRAS, 0]), M.rx(-(b.co ?? 10))].reduce(M.mul, W[br]); vr = b.pr ?? 0;
      W[ma] = [M.dep([0, -AVANT, 0]), M.ry(-s * vr), M.rz(-s * b.po), M.rx(b.pd || 0)].reduce(M.mul, W[av]);
    }
    // Bras levé, le deltoïde se ramasse contre l'articulation au lieu de pointer vers l'extérieur.
    const ramasse = M.borne((leve - 50) / 95, 0, 1), ram = ramasse * ramasse * (3 - 2 * ramasse), serre = 1 - .12 * ram;
    W[N.deltG + k] = M.mul(M.mi(W[cl], W[br], epaule), M.ech([serre, 1 - .36 * ram, serre]));
    const tz = N.trapezeG + k, milieu = M.mele(M.point(W[2], LOCAL[tz]), M.point(W[cl], M.moins(OS[tz][2], OS[cl][2])), .62);
    W[tz] = [M.mi(W[2], W[cl], M.plus(milieu, M.sens(W[2], [0, 4.2 * ram, .8 * ram]))), M.ech([1 + .1 * ram, 1 + .3 * ram, 1 + .25 * ram])].reduce(M.mul); W[N.saigneeG + k] = M.mi(W[br], W[av], M.pos(W[av]));
    W[N.vrilleG + k] = [M.dep([0, -AVANT / 2, 0]), M.ry(-s * vr * .5)].reduce(M.mul, W[av]); W[N.mancheG + k] = [M.dep([0, -AVANT, 0]), M.ry(-s * vr)].reduce(M.mul, W[av]);
    const att = M.point(W[br], M.point(INVERSE[br], OS[N.attacheG + k][2])); W[N.attacheG + k] = [...W[2].slice(0, 12), ...M.plus(att, M.sens(W[2], [s * -1.2 * ramasse, -4.6 * ramasse, -2.6 * ramasse])), 1];
    // Doigts : ils se referment du côté de la paume.
    enf(d1, M.rz(-s * (10 + 78 * b.do))); enf(d2, M.rz(-s * (12 + 88 * b.do))); enf(po, M.ry(-s * 78 * b.do), M.rx(-16 * b.do));

    const j = { ...o.j, ...(o.j?.p ? { p: miroirV(o.j.p, s) } : {}), ...(o.j?.av ? { av: miroirV(o.j.av, s) } : {}), ...(s > 0 ? o.jG : o.jD) }, [cu, ti, pi, or] = [17, 19, 21, 23].map(i => i + k), hanche = M.point(W[0], LOCAL[cu]);
    if (j.fl === undefined && j.ge === undefined) {
      const cheville = j.p || [s * 8.6, CHEV, -.6], u = M.unit(M.moins(cheville, hanche)), naturel = versGenou(W[0], u, s, (j.g ?? 6) * Math.PI / 180),
        // Une direction imposée ne compte plus quand elle se confond avec celle de la jambe.
        net = j.av ? M.doux(M.borne(M.long(M.croix(M.unit(j.av), u)) / .4, 0, 1)) : 0, av = j.av ? M.unit(M.mele(naturel, M.unit(j.av), net)) : naturel;
      const { milieu, bout } = deuxOs(hanche, cheville, CUISSE, TIBIA, av, 1.2);
      const plie = M.fois(M.moins(bout, milieu), -1), droit = M.long(M.croix(M.unit(plie), M.unit(M.moins(milieu, hanche)))) < .03;
      W[cu] = reperer(hanche, milieu, droit ? av : plie);
      W[ti] = reperer(milieu, bout, droit ? av : M.fois(M.moins(hanche, milieu), -1));
    } else {
      W[cu] = [M.dep(hanche), [...W[0].slice(0, 12), 0, 0, 0, 1], M.rz(s * (j.ab ?? 0)), M.rx(-(j.fl ?? 0)), M.ry(s * (j.ro ?? 0))].reduce(M.mul);
      W[ti] = [M.dep([0, -CUISSE, 0]), M.rx(j.ge ?? 0)].reduce(M.mul, W[cu]);
    }
    W[N.fesseG + k] = M.mi(W[0], W[cu], hanche); W[N.rotuleG + k] = M.mi(W[cu], W[ti], M.pos(W[ti]));
    const ch = M.point(W[ti], [0, -TIBIA, 0]);
    // Pied : à plat par rapport au sol, sauf si l'angle est donné par rapport au tibia (pa).
    // « air », de 0 à 1 : pied en l'air, la pointe descend plutôt que de plier la cheville plus loin qu'un corps ne le peut.
    let incl = j.pi ?? 0;
    if (j.air) { const av = [s * Math.sin((j.pt ?? 8) * R) * Math.cos(incl * R), -Math.sin(incl * R), Math.cos((j.pt ?? 8) * R) * Math.cos(incl * R)], x = CHEVILLE_MIN - 180 + Math.acos(M.borne(M.scal(M.sens(W[ti], [0, -1, 0]), av), -1, 1)) / R; incl += j.air * (x + Math.sqrt(x * x + 30)) / 2; }
    W[pi] = j.pa !== undefined ? [M.dep([0, -TIBIA, 0]), M.rx(j.pa)].reduce(M.mul, W[ti]) : [M.dep(ch), M.ry(s * (j.pt ?? 8)), M.rx(incl)].reduce(M.mul);
    enf(or, M.rx(-(j.or ?? 0)));
  }
  return W;
}

export const matrices = W => { const r = new Float32Array(W.length * 16); W.forEach((m, i) => r.set(M.mul(m, INVERSE[i]), i * 16)); return r; };

// Places utiles pour poser le matériel : mains (creux de la paume, à la barre), coudes, genoux, pieds…
export function reperes(W) {
  const p = n => M.pos(W[N[n]]), main = s => M.point(W[s > 0 ? 11 : 12], [PRISE[0] - s * PAUME, PRISE[1], PRISE[2]]), axe = s => M.unit(M.sens(W[s > 0 ? 11 : 12], [0, 0, 1]));
  return { mG: main(1), mD: main(-1), axeG: axe(1), axeD: axe(-1), cG: p('avantG'), cD: p('avantD'), pG: p('mainG'), pD: p('mainD'), eG: p('brasG'), eD: p('brasD'), h: p('bassin'), th: p('thorax'), cou: p('cou'), tete: M.point(W[4], [0, 8, 1]), gG: p('tibiaG'), gD: p('tibiaD'), chG: p('piedG'), chD: p('piedD'), oG: p('orteilsG'), oD: p('orteilsD'), W };
}
export const entre = (a, b, k) => {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => entre(x, b[i], k));
  if (a && b && typeof a === 'object' && typeof b === 'object') return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(c => [c, c in a && c in b ? entre(a[c], b[c], k) : a[c] ?? b[c]]));
  return k < 1 ? a ?? b : b ?? a;
};
