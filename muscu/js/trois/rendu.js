// Affichage 3D avec WebGL 2. Une seule surface de dessin sert à toute l'appli : l'iPhone en limite le nombre.
// Chaque image est dessinée ici, puis copiée à l'endroit voulu.
import * as M from './maths.js';
import { OS, N, miroir, matrices } from './squelette.js';

const NB = OS.length;
// Place d'un point : peau attachée à ses os, ou objet posé dans la scène. Sert aux trois passages (ombre, sol, image).
const PLACE = `#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 mu; layout(location=3) in vec4 oi; layout(location=4) in vec4 ow;
uniform mat4 os[${NB}]; uniform mat4 vp, mo; uniform bool peau; uniform float cote;
mat4 lieu(){ return peau ? os[int(oi.x)]*ow.x + os[int(oi.y)]*ow.y + os[int(oi.z)]*ow.z + os[int(oi.w)]*ow.w : mo; }
`;
const VS = PLACE + `uniform mat4 vo; uniform vec4 cm[14]; uniform vec4 uni; out vec3 vn; out vec3 vp3; out vec4 vc; out vec4 vf; out vec3 vo3;
void main(){
  vec3 cs = vec3(peau ? cote : 1., 1., 1.); mat4 m = lieu(); vec4 q = m*vec4(p*cs,1.); vn = mat3(m)*(n*cs); vp3 = q.xyz;
  vc = peau ? cm[int(mu.x+.5)] : uni; vf = peau ? vec4(mu.y, mu.z, mu.w, mu.x > 12.5 || mu.x < .5 ? 0. : 1.) : vec4(0.,1.,0.,-1.);
  vec4 o = vo*vec4(q.xyz + normalize(vn)*.5, 1.); vo3 = o.xyz*.5+.5; gl_Position = vp*q;
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vn; in vec3 vp3; in vec4 vc; in vec4 vf; in vec3 vo3; out vec4 c;
uniform vec3 lum, oeil, tendon, haut, droite; uniform float sombre, opac; uniform sampler2DShadow omb;
float ombre(vec2 g){
  if(vo3.x < .01 || vo3.x > .99 || vo3.y < .01 || vo3.y > .99 || vo3.z > 1.) return 1.;
  float a = fract(sin(dot(g, vec2(12.9898,78.233)))*43758.5453)*6.2831, s = 0.; mat2 r = mat2(cos(a),sin(a),-sin(a),cos(a));
  vec2 d[8]; d[0]=vec2(-.33,.1); d[1]=vec2(.5,.4); d[2]=vec2(.1,-.55); d[3]=vec2(-.7,-.45); d[4]=vec2(.85,-.2); d[5]=vec2(-.25,.85); d[6]=vec2(.3,.95); d[7]=vec2(-.95,.3);
  for(int i=0;i<8;i++) s += texture(omb, vec3(vo3.xy + r*d[i]*.0085, vo3.z - .0016));
  return s/8.;
}
// Studio simulé : plafond clair, sol plus sombre, deux grands panneaux lumineux. Donne leurs reflets au métal et à la fonte.
vec3 studio(vec3 r, float net){
  float y = dot(r,haut), x = dot(r,droite), z = dot(r,lum); vec3 f = mix(vec3(.16,.17,.18), vec3(.80,.83,.86), smoothstep(-.5,.9,y));
  float pan = smoothstep(.55-net,.75,z) + .6*smoothstep(.75-net,.95,x)*smoothstep(-.6,.1,y);
  return f + pan*vec3(1.5,1.47,1.42);
}
void main(){
  vec3 n = normalize(vn), v = normalize(oeil-vp3); if(dot(n,v) < 0.) n = -n;
  float creux = mix(.34, 1., smoothstep(.02,.85,vf.y)), chair = max(vf.w, 0.)*(1.-smoothstep(.2,.8,vf.x)), strie = 0.;
  if(vf.w > .5){
    // Fibres : un relief très fin dans la longueur du muscle, qui s'efface quand on est loin.
    float w = vf.z*6.2832, l = fwidth(w), a = clamp(1.35-l*.55, 0., 1.), b = clamp(1.35-l*1.25, 0., 1.);
    strie = (sin(w*1.15 + 1.6*sin(w*.21))*.62*a + sin(w*2.6 + 2.1*sin(w*.37))*.38*b)*chair;
    vec3 px = dFdx(vp3), py = dFdy(vp3); vec3 r1 = cross(py,n), r2 = cross(n,px); float de = dot(px,r1);
    n = normalize(n*abs(de) - sign(de)*(dFdx(strie)*r1 + dFdy(strie)*r2)*.034);
  }
  vec3 base = pow(mix(vc.rgb, tendon, vf.w > -.5 ? smoothstep(.15,.85,vf.x)*.9 : 0.), vec3(2.2)); base *= 1. + strie*.06;
  float ndl = dot(n,lum), cle = clamp((ndl+.18)/1.18, 0., 1.), o = mix(.0, 1., ombre(gl_FragCoord.xy)); cle *= cle*.35+.65;
  float y = .5+.5*dot(n,haut), nv = max(dot(n,v),0.), fre = pow(1.-nv,4.), cont = pow(1.-nv,2.4)*smoothstep(-.35,.55,dot(n,haut)+.35*dot(n,droite));
  vec3 h = normalize(lum+v); float nh = max(dot(n,h),0.);
  vec3 r = base*(mix(vec3(.30,.31,.34), vec3(.66,.68,.71), y)*creux + cle*o*mix(.72,1.,creux)*vec3(1.16,1.12,1.06) + max(dot(n,droite),0.)*.20*creux);
  if(vf.w < -.5){
    float net = 1.-vc.a; vec3 re = studio(reflect(-v,n), vc.a*.5); float f0 = mix(.045,.50,net*net);
    r = mix(r, r*(1.-f0) + re*mix(vec3(1.), base*1.8, net*.5)*(f0+(1.-f0)*fre*.55), 1.);
    r += pow(nh, mix(30.,160.,net))*o*mix(.18,.8,net);
  } else {
    r += (pow(nh,26.)*.10 + pow(nh,90.)*.07)*o*creux;
    r += cont*mix(.20,.30,sombre)*creux*mix(vec3(.9,.95,1.), base*2.2+.25, .45);
  }
  r = r*(1.+r*.10)/(1.+r*.34); c = vec4(pow(clamp(r,0.,1.), vec3(1./2.2)), 1.)*opac;
}`;
// Ombre portée : la scène vue de la lumière, seule la distance compte.
const VO = PLACE + `void main(){ gl_Position = vp*lieu()*vec4(p*vec3(peau ? cote : 1.,1.,1.),1.); }`, FO = `#version 300 es
precision highp float; void main(){}`;
// Ombre du sol : la scène vue de dessus. Plus c'est près du sol, plus c'est foncé ; puis le tout est flouté.
const VT = PLACE + `out float hy; void main(){ vec4 q = lieu()*vec4(p*vec3(peau ? cote : 1.,1.,1.),1.); hy = q.y; gl_Position = vp*q; }`, FT = `#version 300 es
precision highp float; in float hy; out vec4 c; void main(){ c = vec4(exp(-max(hy,0.)/34.)); }`;
const VF = `#version 300 es
precision highp float; layout(location=0) in vec2 p; out vec2 t; void main(){ t = p*.5+.5; gl_Position = vec4(p,0.,1.); }`, FF = `#version 300 es
precision highp float; in vec2 t; out vec4 c; uniform sampler2D im; uniform vec2 pas;
void main(){ float s = 0., k = 0.; for(int i=-7;i<=7;i++){ float w = exp(-float(i*i)/24.); s += texture(im, t+pas*float(i)).r*w; k += w; } c = vec4(s/k); }`;
const VS2 = `#version 300 es
precision highp float; layout(location=0) in vec2 p; uniform mat4 vp; uniform vec3 zone; out vec2 t;
void main(){ t = p*.5+.5; gl_Position = vp*vec4(zone.x+p.x*zone.z, .05, zone.y+p.y*zone.z, 1.); }`, FS2 = `#version 300 es
precision highp float; in vec2 t; out vec4 c; uniform sampler2D im; uniform float force;
void main(){ float b = length(t*2.-1.); c = vec4(0.,0.,0., texture(im,t).r*force*(1.-smoothstep(.75,1.,b))); }`;

let etat = null, corps = null;
export const disponible = () => { try { return !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: false }); } catch { return false; } };

async function chargeCorps() {
  if (corps) return corps;
  const b = await (await fetch(new URL('../donnees/corps.bin', import.meta.url))).arrayBuffer(), v = new DataView(b), ns = v.getUint32(0, true), nt = v.getUint32(4, true);
  // Le fichier contient le côté gauche ; le droit en est le miroir. Seize bits par triangle : chaque côté a sa propre liste.
  const P = new Float32Array(ns * 3), NO = new Float32Array(ns * 3), MU = new Float32Array(ns * 4), OI = new Float32Array(ns * 4), OW = new Float32Array(ns * 4), I = new Uint16Array(b.slice(8 + ns * 22, 8 + ns * 22 + nt * 6));
  for (let i = 0; i < ns; i++) {
    const o = 8 + i * 22, w = [0, 1, 2].map(e => v.getUint8(o + 14 + e)); w.push(255 - w[0] - w[1] - w[2]);
    for (let e = 0; e < 3; e++) { P[i * 3 + e] = v.getInt16(o + e * 2, true) / 150; NO[i * 3 + e] = v.getInt8(o + 6 + e) / 127; }
    for (let e = 0; e < 4; e++) { OI[i * 4 + e] = v.getUint8(o + 10 + e); OW[i * 4 + e] = w[e] / 255; }
    MU.set([v.getUint8(o + 9), v.getUint8(o + 18) / 255, v.getUint8(o + 17) / 255, v.getInt16(o + 20, true) / 500], i * 4);
  }
  return corps = { P, NO, MU, OI, OW, I };
}

function programme(gl, vs, fs, noms) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || 'affichage 3D refusé'); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'affichage 3D refusé');
  return { p, u: Object.fromEntries(noms.map(n => [n, gl.getUniformLocation(p, n === 'os' || n === 'cm' ? n + '[0]' : n)])) };
}
const PL = ['os', 'vp', 'mo', 'peau', 'cote'];
function maille(gl, { P, NO, MU, OI, OW, I }) {
  const a = gl.createVertexArray(); gl.bindVertexArray(a);
  [[P, 3], [NO, 3], [MU, 4], [OI, 4], [OW, 4]].forEach(([d, n], i) => { if (!d) return; const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d instanceof Float32Array ? d : new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
  gl.bindVertexArray(null); return { a, n: I.length };
}

/* ---- Formes du matériel ---- */
function grille(f, nu, nv) { const P = [], NO = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [p, n] = f(i / nu, j / nv); P.push(...p); NO.push(...n); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } } return { P, NO, I }; }
const joint = l => { const r = { P: [], NO: [], I: [] }; for (const g of l) { const o = r.P.length / 3; r.P.push(...g.P); r.NO.push(...g.NO); r.I.push(...g.I.map(x => x + o)); } return r; };
const T2 = Math.PI * 2;
const sphere = () => grille((u, v) => { const a = u * T2, b = v * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; return [n, n]; }, 20, 12);
const cylindre = () => joint([grille((u, v) => { const a = u * T2, n = [Math.cos(a), 0, Math.sin(a)]; return [[n[0], v, n[2]], n]; }, 24, 1), ...[0, 1].map(y => grille((u, v) => { const a = u * T2; return [[Math.cos(a) * v, y, Math.sin(a) * v], [0, y ? 1 : -1, 0]]; }, 24, 1))]);
// Boîte aux bords arrondis, aux dimensions demandées.
function boite(w, h, d, r) {
  r = Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01); const g = [], demi = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (const [ax, si] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3;
    g.push(grille((a, b) => {
      const cu = [Math.round(a * 7), Math.round(b * 7)].map(i => { const c = i < 4 ? -1 : 1, ang = i < 4 ? -Math.PI / 4 * (1 - i / 3) : Math.PI / 4 * ((i - 4) / 3); return [c, Math.tan(ang)]; }), dir = [0, 0, 0];
      dir[ax] = si; dir[u] = cu[0][1]; dir[v] = cu[1][1]; const no = M.unit(dir), p = [0, 0, 0]; p[ax] = si * demi[ax] + no[ax] * r; p[u] = cu[0][0] * demi[u] + no[u] * r; p[v] = cu[1][0] * demi[v] + no[v] * r; return [p, no];
    }, 7, 7));
  }
  return joint(g);
}

// Matière : [couleur, netteté du reflet de 0 (mat) à 1 (chrome)]
const MATIERES = { eau: ['dominante', .5], bati: ['objet', .45], siege: ['objet-fonce', .38], fonte: ['objet-fonce', .30], acier: ['acier', .92], cable: ['objet-fonce', .2], mur: ['objet-clair', 0], bois: ['objet-clair', .1], clair: ['objet-clair', .1], accent: ['dominante', .4], alerte: ['alerte', .2], elastique: ['action', .2], limite: ['action', 0] };
function couleurs() {
  const s = getComputedStyle(document.documentElement), lit = n => { const h = s.getPropertyValue('--' + n).trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  const r = { sombre: s.colorScheme === 'dark' ? 1 : 0, corps: lit('corps'), tendon: lit('tendon'), peau: lit('peau'), muscle: lit('muscle'), muscle2: lit('muscle2'), pret: lit('etat-pret'), recup: lit('etat-recup'), ancien: lit('etat-ancien'), faible: lit('muscle-faible'), moyen: lit('muscle2'), fort: lit('muscle') };
  for (const [k, [v, net]] of Object.entries(MATIERES)) r['m-' + k] = [...lit(v), 1 - net];
  return r;
}
export const videCouleurs = () => { if (etat) etat.couleurs = null; };

const CARTE = 1024, TACHE = 192;
function prepare(toile) {
  const gl = toile.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('affichage 3D absent');
  const cadre = (l, h, profond) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, profond ? gl.DEPTH_COMPONENT24 : gl.RGBA8, l, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], ...(profond ? [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] : [])]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, profond ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (profond) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    return { t, f };
  };
  const carre = gl.createVertexArray(); gl.bindVertexArray(carre); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const r = {
    gl, carre, image: programme(gl, VS, FS, [...PL, 'vo', 'cm', 'uni', 'lum', 'oeil', 'tendon', 'haut', 'droite', 'sombre', 'opac', 'omb']), omb: programme(gl, VO, FO, PL), dessus: programme(gl, VT, FT, PL), flou: programme(gl, VF, FF, ['im', 'pas']), sol: programme(gl, VS2, FS2, ['vp', 'zone', 'im', 'force']),
    carte: cadre(CARTE, CARTE, true), taches: [cadre(TACHE, TACHE), cadre(TACHE, TACHE)], corps: maille(gl, corps), sphere: maille(gl, sphere()), cylindre: maille(gl, cylindre()), boites: new Map(),
  };
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); return r;
}
// Demande la surface commune. Elle est refaite si l'iPhone l'a coupée pendant que l'appli était derrière.
export async function moteur() {
  await chargeCorps();
  if (!etat || etat.gl.isContextLost()) { const toile = document.createElement('canvas'); etat = { toile, ...prepare(toile) }; }
  return etat;
}
export const points = () => corps;

/* ---- Une image ----
   o : { l, h en pixels ; W : pose ; objets ; muscles : { 1: [couleur, éclat] } ; cam : { yaw, pitch, cible, dist } ; ombre ; sol } */
// La lumière suit le regard : le dos est aussi lisible que la face.
export function camera({ yaw, pitch, cible, dist }, rapport, angle = 24) {
  const sens = [Math.sin(yaw * Math.PI / 180) * Math.cos(pitch * Math.PI / 180), Math.sin(pitch * Math.PI / 180), Math.cos(yaw * Math.PI / 180) * Math.cos(pitch * Math.PI / 180)], oeil = M.plus(cible, M.fois(sens, dist));
  const z = sens, x = M.unit(M.croix([0, 1, 0], z)), y = M.croix(z, x);
  return { oeil, x, y, z, lum: M.unit(M.plus(M.plus(M.fois(x, -.62), M.fois(y, .78)), M.fois(z, .58))), vp: M.mul(M.perspective(angle, rapport, Math.max(5, dist - 400), dist + 600), M.inv(M.repere(x, y, z, oeil))) };
}
// Vue sans perspective, pour les ombres : r est la demi-largeur de la zone.
function plate(z, c, r, prof) { const x = M.unit(M.croix(Math.abs(z[1]) > .99 ? [0, 0, -1] : [0, 1, 0], z)), y = M.croix(z, x), e = [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -1 / prof, 0, 0, 0, 0, 1]; return M.mul(e, M.inv(M.repere(x, y, z, c))); }
export function dessine(e, { l, h, W, objets = [], muscles = {}, cam, ombre = true }) {
  const { gl, toile } = e, C = e.couleurs ||= couleurs();
  if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
  const { oeil, vp, lum, x, y } = camera(cam, l / h), gauche = matrices(W), droit = new Float32Array(gauche.length);
  for (let i = 0; i < NB; i++) droit.set(gauche.subarray(miroir(i) * 16, miroir(i) * 16 + 16), i * 16);
  const voile = o => o[1] === 'limite' || o[1] === 'eau', solides = objets.filter(o => !voile(o)), voiles = objets.filter(voile), poses = new Map(objets.map(o => [o, forme(e, o)])), th = M.pos(W[N.ventre]);
  const scene = (u, liste, corpsAussi = true, avant) => {
    if (corpsAussi) { gl.uniform1i(u.peau, 1); gl.bindVertexArray(e.corps.a); for (const [c, m] of [[1, gauche], [-1, droit]]) { gl.uniform1f(u.cote, c); gl.uniformMatrix4fv(u.os, false, m); gl.drawElements(gl.TRIANGLES, e.corps.n, gl.UNSIGNED_SHORT, 0); } }
    gl.uniform1i(u.peau, 0); for (const o of liste) { const { g, m } = poses.get(o); avant?.(o); gl.uniformMatrix4fv(u.mo, false, m); gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); }
  };
  const fond = o => ['sol', 'mur'].includes(o[6]), centre = [th[0], Math.max(60, th[1] - 10), th[2]], vo = plate(lum, centre, 135, 320);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0);
  if (ombre) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, e.carte.f); gl.viewport(0, 0, CARTE, CARTE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(e.omb.p); gl.uniformMatrix4fv(e.omb.u.vp, false, vo); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4); scene(e.omb.u, solides.filter(o => !fond(o))); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, e.taches[0].f); gl.viewport(0, 0, TACHE, TACHE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.useProgram(e.dessus.p);
    gl.uniformMatrix4fv(e.dessus.u.vp, false, [1 / 200, 0, 0, 0, 0, 0, 0, 0, 0, 1 / 200, 0, 0, -th[0] / 200, -th[2] / 200, 0, 1]); scene(e.dessus.u, solides.filter(o => !fond(o))); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    gl.useProgram(e.flou.p); gl.uniform1i(e.flou.u.im, 0); gl.bindVertexArray(e.carre); for (const [a, b, px, py] of [[0, 1, 1, 0], [1, 0, 0, 1]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, e.taches[b].f); gl.bindTexture(gl.TEXTURE_2D, e.taches[a].t); gl.uniform2f(e.flou.u.pas, px / TACHE, py / TACHE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.enable(gl.DEPTH_TEST);
  } else { gl.bindFramebuffer(gl.FRAMEBUFFER, e.carte.f); gl.clear(gl.DEPTH_BUFFER_BIT); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, l, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const u = e.image.u; gl.useProgram(e.image.p); gl.bindTexture(gl.TEXTURE_2D, e.carte.t); gl.uniform1i(u.omb, 0); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniformMatrix4fv(u.vo, false, vo);
  for (const [k, v] of Object.entries({ lum, oeil, haut: M.unit([y[0] * .4, 1, y[2] * .4]), droite: x, tendon: C.tendon })) gl.uniform3fv(u[k], v); gl.uniform1f(u.sombre, C.sombre); gl.uniform1f(u.opac, 1);
  const cm = new Float32Array(56); for (let i = 0; i < 14; i++) cm.set([...(muscles[i] ? C[muscles[i][0]] || C.corps : i === 13 || i === 0 ? C.peau : C.corps), 1], i * 4); gl.uniform4fv(u.cm, cm);
  const teinte = o => gl.uniform4fv(u.uni, C['m-' + o[1]] || C['m-bati']);
  scene(u, solides, true, teinte); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  if (ombre) { const s = e.sol.u; gl.useProgram(e.sol.p); gl.bindTexture(gl.TEXTURE_2D, e.taches[0].t); gl.uniform1i(s.im, 0); gl.uniformMatrix4fv(s.vp, false, vp); gl.uniform3f(s.zone, th[0], th[2], 200); gl.uniform1f(s.force, C.sombre ? .62 : .42); gl.bindVertexArray(e.carre); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  if (voiles.length) { gl.useProgram(e.image.p); gl.bindTexture(gl.TEXTURE_2D, e.carte.t); gl.uniform1f(u.opac, .30); scene(u, voiles, false, teinte); }
  gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  return { vp };
}
/* Matériel : ['boite', matière, centre, [l, h, p], [rx, ry, rz]], ['tube', matière, a, b, rayon], ['boule', matière, centre, rayon], ['disque', matière, centre, axe, rayon, épaisseur] */
function forme(e, o) {
  if (o[0] === 'boite') {
    const [w, h, d] = o[3], r = o[1] === 'siege' ? 2.2 : o[1] === 'mur' ? .4 : .9, cle = [w, h, d, r].map(x => x.toFixed(1)).join(); let g = e.boites.get(cle); if (!g) { g = maille(e.gl, boite(w, h, d, r)); e.boites.set(cle, g); }
    const a = o[4] || [0, 0, 0]; return { g, m: [M.dep(o[2]), M.ry(a[1]), M.rx(a[0]), M.rz(a[2])].reduce(M.mul) };
  }
  if (o[0] === 'boule') return { g: e.sphere, m: M.mul(M.dep(o[2]), M.ech([o[3], o[3], o[3]])) };
  let a = o[2], b = o[3], r = o[4];
  if (o[0] === 'disque') { const d = M.fois(M.unit(o[3]), o[5] / 2); a = M.moins(o[2], d); b = M.plus(o[2], d); }
  const y = M.moins(b, a), l = M.long(y) || .01, j = M.fois(y, 1 / l), x = M.unit(M.croix(j, Math.abs(j[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
  return { g: e.cylindre, m: M.mul(M.repere(x, j, M.croix(x, j), a), M.ech([r, l, r])) };
}
