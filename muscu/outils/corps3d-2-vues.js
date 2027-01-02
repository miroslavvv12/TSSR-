// Corps 3D, étape 2 (dans une page) : quels triangles se voient, dans plusieurs poses et de tous les côtés ? Et à quel point chaque point est-il au creux ?
import * as M from './js/trois/maths.js'; import { pose, matrices, miroir } from './js/trois/squelette.js';
const lit = async (n, T) => new T(await (await fetch('./hd/' + n)).arrayBuffer());
const P = await lit('p', Float32Array), NO = await lit('n', Float32Array), I = await lit('i', Uint32Array), G = await lit('g', Uint8Array), W = await lit('w', Float32Array), nv = P.length / 3, nt = I.length / 3, C = 1024;
const t = document.createElement('canvas'); t.width = t.height = C; const g = t.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
const pr = g.createProgram();
for (const [a, b] of [[g.VERTEX_SHADER, `#version 300 es
precision highp float; layout(location=0) in vec3 p; uniform mat4 vp; uniform float mi; flat out uint id; out float z;
void main(){ id = uint(gl_VertexID/3); gl_Position = vp*vec4(p*vec3(mi,1.,1.),1.); z = gl_Position.z*.5+.5; }`], [g.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp int; flat in uint id; in float z; uniform int mode; uniform float mi; out vec4 c;
void main(){ uint v = mode==0 ? (mi>0. ? id+1u : 0u) : uint(clamp(z,0.,1.)*16777214.); c = vec4(float(v&255u),float((v>>8)&255u),float((v>>16)&255u),255.)/255.; }`]]) { const s = g.createShader(a); g.shaderSource(s, b); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s)); g.attachShader(pr, s); }
g.linkProgram(pr); g.useProgram(pr); const U = n => g.getUniformLocation(pr, n); g.enable(g.DEPTH_TEST); g.viewport(0, 0, C, C); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0);
function place(w) { const m = matrices(w), q = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let e = 0; e < 4; e++) { const k = W[i * 4 + e], o = G[i * 6 + 2 + e] * 16; if (k) for (let r = 0; r < 3; r++) q[i * 3 + r] += k * (m[o + r] * P[i * 3] + m[o + 4 + r] * P[i * 3 + 1] + m[o + 8 + r] * P[i * 3 + 2] + m[o + 12 + r]); } return q; }
const dirs = n => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; });
const vu = new Uint8Array(nt), px = new Uint8Array(C * C * 4), R = 125;
function vue(q, d, mode) {
  const x = M.unit(M.croix([0, 1, .001], d)), y = M.croix(d, x), c = [0, 92, 0], vp = [x[0] / R, y[0] / R, -d[0] / 300, 0, x[1] / R, y[1] / R, -d[1] / 300, 0, x[2] / R, y[2] / R, -d[2] / 300, 0, -M.scal(x, c) / R, -M.scal(y, c) / R, M.scal(d, c) / 300, 1];
  g.uniformMatrix4fv(U('vp'), false, vp); g.uniform1i(U('mode'), mode); g.clearColor(mode ? 1 : 0, mode ? 1 : 0, mode ? 1 : 0, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); for (const s of [1, -1]) { g.uniform1f(U('mi'), s); g.drawArrays(g.TRIANGLES, 0, nt * 3); } g.readPixels(0, 0, C, C, g.RGBA, g.UNSIGNED_BYTE, px); return vp;
}
const charge = q => { const d = new Float32Array(nt * 9); for (let i = 0; i < nt * 3; i++) d.set(q.subarray(I[i] * 3, I[i] * 3 + 3), i * 3); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); };
const POSES = [null, { b: { ab: 165, fl: 0, co: 15, do: 1 } }, { b: { ab: 20, fl: 90, co: 5, do: 1 }, v: [12, 0, 0] }, { b: { ab: 75, fl: 10, co: 135, do: 1 }, jG: { fl: 100, ge: 120, ab: 20 }, jD: { fl: 95, ge: 100, ab: 20 } }, { b: { ab: 10, fl: -45, co: 90 }, jG: { fl: -25, ge: 70 }, jD: { fl: -25, ge: 70 } }, { b: { ab: 100, fl: 0, co: 30 }, jG: { ab: 40, fl: 0, ge: 0 }, jD: { ab: 40, fl: 0, ge: 0 }, v: [-10, 0, 0] }];
// Étirement : un triangle tendu entre deux os quand le corps bouge.
const tend = new Uint8Array(nt), repos = new Uint8Array(nt), lg = (q, a, b) => Math.hypot(q[a * 3] - q[b * 3], q[a * 3 + 1] - q[b * 3 + 1], q[a * 3 + 2] - q[b * 3 + 2]);
for (const p of POSES) { const q = p ? place(pose(p)) : P; charge(q); if (p) for (let i = 0; i < nt; i++) for (let e = 0; e < 3; e++) { const a = I[i * 3 + e], b = I[i * 3 + (e + 1) % 3]; tend[i] = Math.max(tend[i], Math.min(255, 20 * lg(q, a, b) / Math.max(.08, lg(P, a, b)))); } for (const d of dirs(p ? 20 : 30)) { vue(q, d, 0); for (let i = 0; i < px.length; i += 4) { const v = px[i] | px[i + 1] << 8 | px[i + 2] << 16; if (v) { if (vu[v - 1] < 255) vu[v - 1]++; if (!p) repos[v - 1] = 1; } } } }
// Creux : part du ciel visible depuis chaque point.
charge(P); const a = new Float32Array(nv), b = new Float32Array(nv);
for (const d of dirs(72)) { const m = vue(P, d, 1); for (let i = 0; i < nv; i++) { const k = NO[i * 3] * d[0] + NO[i * 3 + 1] * d[1] + NO[i * 3 + 2] * d[2]; if (k < .05) continue; const q = [0, 1, 2].map(e => P[i * 3 + e] + NO[i * 3 + e] * .25), c = [0, 1, 2].map(e => m[e] * q[0] + m[4 + e] * q[1] + m[8 + e] * q[2] + m[12 + e]), X = Math.floor((c[0] * .5 + .5) * C), Y = Math.floor((c[1] * .5 + .5) * C), o = (Y * C + X) * 4, z = (px[o] | px[o + 1] << 8 | px[o + 2] << 16) / 16777214; b[i] += k; if (c[2] * .5 + .5 < z + .0012) a[i] += k; } }
window.sortie = { vu: [...vu].join(), repos: [...repos].join(), tend: [...tend].join(), creux: [...a].map((x, i) => Math.round(255 * (b[i] ? x / b[i] : 0))).join(',') }; window.fini = 1;
