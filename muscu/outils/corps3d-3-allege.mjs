// Corps 3D, étape 3 : enlève ce qui ne se voit jamais, allège le maillage et écrit js/donnees/corps.bin.
// node corps3d-3-allege.mjs <dossier hd> <meshoptimizer.mjs> [triangles]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [, , D, MO, CIBLE = '82000'] = process.argv, { MeshoptSimplifier: S } = await import(pathToFileURL(path.resolve(MO))); await S.ready;
const lit = (n, T) => { const b = fs.readFileSync(path.join(D, n)); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const P = lit('p', Float32Array), N = lit('n', Float32Array), G = lit('g', Uint8Array), W = lit('w', Float32Array), PA = lit('a', Uint16Array), I0 = lit('i', Uint32Array), U = lit('u', Float32Array), nv = P.length / 3, vu = fs.readFileSync(path.join(D, 'vu'), 'utf8').split(','), creux = fs.readFileSync(path.join(D, 'creux'), 'utf8').split(',').map(Number), repos = fs.readFileSync(path.join(D, 'repos'), 'utf8').split(','), tend = fs.readFileSync(path.join(D, 'tend'), 'utf8').split(',').map(Number), noms = JSON.parse(fs.readFileSync(path.join(D, 'noms.json')));
// La peau est lisse : pas de creux aux coutures entre deux zones.
for (let i = 0; i < nv; i++) if (G[i * 6] === 13) creux[i] = Math.max(creux[i], 150); else if (G[i * 6] === 7) creux[i] = Math.max(creux[i], 130); else if (P[i * 3] < .8) creux[i] = Math.max(creux[i], 165);
// Un triangle est gardé s'il se voit, ou s'il touche (à deux pas près) un triangle visible de la même forme.
let pt = new Uint8Array(nv); const nt = I0.length / 3, garde = new Uint8Array(nt); for (let t = 0; t < nt; t++) if (+vu[t] > 0) garde[t] = 1;
const cle = new Map(), id = new Uint32Array(nv); for (let i = 0; i < nv; i++) { const k = PA[i] + ':' + [0, 1, 2].map(e => Math.round(P[i * 3 + e] * 500)).join(); if (!cle.has(k)) cle.set(k, i); id[i] = cle.get(k); }
for (let tour = 0; tour < 2; tour++) { pt.fill(0); for (let t = 0; t < nt; t++) if (garde[t]) for (let e = 0; e < 3; e++) pt[id[I0[t * 3 + e]]] = 1; for (let t = 0; t < nt; t++) if (!garde[t] && [0, 1, 2].some(e => pt[id[I0[t * 3 + e]]])) garde[t] = 1; }
// Enveloppes du coude et du genou : gardées bien au-delà de ce qui se voit, sinon le pli s'ouvre.
const plis = ['coude', 'genou'].map(n => noms.indexOf(n)); for (let tour = 0; tour < 8; tour++) { pt.fill(0); for (let t = 0; t < nt; t++) if (garde[t] && plis.includes(PA[I0[t * 3]])) for (let e = 0; e < 3; e++) pt[id[I0[t * 3 + e]]] = 1; for (let t = 0; t < nt; t++) if (!garde[t] && plis.includes(PA[I0[t * 3]]) && [0, 1, 2].some(e => pt[id[I0[t * 3 + e]]])) garde[t] = 1; }
// Le fond ne sert qu'aux jours entre deux muscles, debout : ailleurs il dépasserait quand une articulation se plie.
const fond = noms.indexOf('fond'), pire = {}; for (let t = 0; t < nt; t++) { const a = PA[I0[t * 3]]; if (a === fond && (repos[t] !== '1' || tend[t] > 34)) garde[t] = 0; if (garde[t] && tend[t] > 70) { pire[noms[a]] = (pire[noms[a]] || 0) + 1; if (tend[t] > 110) garde[t] = 0; } }
console.log('étirés', JSON.stringify(pire));
const I = new Uint32Array([...Array(nt).keys()].filter(t => garde[t]).flatMap(t => [I0[t * 3], I0[t * 3 + 1], I0[t * 3 + 2]]));
const A = new Float32Array(nv * 6); for (let i = 0; i < nv; i++) A.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], G[i * 6 + 1] / 255, creux[i] / 255, U[i]], i * 6);
const milieu = new Uint8Array(nv).map((_, i) => P[i * 3] < .005 ? 1 : 0);
const [R, err] = S.simplifyWithAttributes(I, P, 3, A, 6, [.45, .45, .45, .25, .3, .02], milieu, CIBLE * 3, .02, ['Regularize']);
const num = new Map(), ordre = []; for (const v of R) if (!num.has(v)) { num.set(v, ordre.length); ordre.push(v); }
if (ordre.length > 65535) throw Error('trop de points : ' + ordre.length);
const b = Buffer.alloc(8 + ordre.length * 22 + R.length * 2); b.writeUInt32LE(ordre.length, 0); b.writeUInt32LE(R.length / 3, 4);
ordre.forEach((v, i) => {
  const o = 8 + i * 22, w = [0, 1, 2].map(e => Math.round(W[v * 4 + e] * 255)); while (w[0] + w[1] + w[2] > 255) w[w.indexOf(Math.max(...w))]--;
  for (let e = 0; e < 3; e++) { b.writeInt16LE(Math.round(P[v * 3 + e] * 150), o + e * 2); b.writeInt8(Math.round(Math.max(-1, Math.min(1, N[v * 3 + e])) * 127), o + 6 + e); b.writeUInt8(w[e], o + 14 + e); }
  b.writeUInt8(G[v * 6], o + 9); for (let e = 0; e < 4; e++) b.writeUInt8(G[v * 6 + 2 + e], o + 10 + e); b.writeUInt8(creux[v], o + 17); b.writeUInt8(G[v * 6 + 1], o + 18); b.writeInt16LE(Math.round(Math.max(-60, Math.min(60, U[v])) * 500), o + 20);
});
for (let i = 0; i < R.length; i++) b.writeUInt16LE(num.get(R[i]), 8 + ordre.length * 22 + i * 2);
fs.writeFileSync(new URL('../js/donnees/corps.bin', import.meta.url), b); console.log(`${nt} triangles, ${I.length / 3} visibles, ${R.length / 3} gardés, ${ordre.length} points, écart ${(err * 100).toFixed(3)} %, ${Math.round(b.length / 1024)} Ko`);
