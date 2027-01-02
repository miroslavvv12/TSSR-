// Lecture d'un code-barres EAN-13, UPC-A ou EAN-8 sur des lignes d'une image en niveaux de gris.
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const inverse = s => [...s].map(c => c === '0' ? '1' : '0').join(''), R = L.map(inverse), G = R.map(s => [...s].reverse().join('')), PARITE = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const largeurs = s => { const r = []; let n = 1; for (let i = 1; i < s.length; i++) { if (s[i] === s[i - 1]) n++; else { r.push(n); n = 1; } } r.push(n); return r; }, W = { L: L.map(largeurs), G: G.map(largeurs), R: R.map(largeurs) };
export function cle(chiffres) { const d = [...chiffres].map(Number), s = d.reverse().reduce((t, x, i) => t + x * (i % 2 ? 1 : 3), 0); return (10 - s % 10) % 10; }
export const codeValable = c => /^(\d{8}|\d{12,14})$/.test(c) && cle(c.slice(0, -1)) === +c.at(-1);

// Un chiffre : quatre largeurs, comparées aux modèles.
function chiffre(r, i, jeux) { const w = r.slice(i, i + 4); if (w.length < 4) return null; const t = w[0] + w[1] + w[2] + w[3]; if (!t) return null; let m = null; for (const j of jeux) for (let n = 0; n < 10; n++) { let e = 0; for (let k = 0; k < 4; k++) e += Math.abs(w[k] * 7 / t - W[j][n][k]); if (!m || e < m.e) m = { e, n, j }; } return m.e < 1.75 ? m : null; }
const egaux = (r, i, n, module) => { for (let k = 0; k < n; k++) if (Math.abs(r[i + k] / module - 1) > .75) return false; return true; };
// r : largeurs des bandes, en commençant par une blanche. Une barre noire a donc un indice impair.
function lisBandes(r) {
  for (let i = 1; i + 42 < r.length; i += 2) {
    const m = (r[i] + r[i + 1] + r[i + 2]) / 3; if (!egaux(r, i, 3, m) || r[i - 1] < m * 4) continue;
    for (const n of [6, 4]) {
      let p = i + 3, ok = true, code = '', par = ''; const t0 = r.slice(i, i + 3 + n * 8 + 5 + 3).reduce((a, b) => a + b, 0), mod = t0 / (n === 6 ? 95 : 67); if (Math.abs(m / mod - 1) > .5) continue;
      for (let k = 0; k < n && ok; k++, p += 4) { const c = chiffre(r, p, n === 6 ? ['L', 'G'] : ['L']); if (!c) ok = false; else { code += c.n; par += c.j; } }
      if (!ok || !egaux(r, p, 5, mod)) continue; p += 5;
      for (let k = 0; k < n && ok; k++, p += 4) { const c = chiffre(r, p, ['R']); if (!c) ok = false; else code += c.n; }
      if (!ok || !egaux(r, p, 3, mod)) continue; if (n === 6) { const d = PARITE.indexOf(par); if (d < 0) continue; code = d + code; } if (codeValable(code)) return code;
    }
  }
  return null;
}
// Une ligne de luminosité (0 à 255) devient des largeurs de bandes, avec un seuil qui suit l'éclairage.
export function lisLigne(g) {
  const n = g.length, f = Math.max(12, Math.round(n / 14)), s = new Float32Array(n + 1); for (let i = 0; i < n; i++) s[i + 1] = s[i] + g[i];
  const ecart = i => { const a = Math.max(0, i - f), b = Math.min(n, i + f + 1); return g[i] - (s[b] - s[a]) / (b - a); }, r = []; let noir = false, debut = 0, av = ecart(0);
  let mn = 255, mx = 0; for (const v of g) { if (v < mn) mn = v; if (v > mx) mx = v; } if (mx - mn < 40) return null; const marge = (mx - mn) * .06;
  for (let i = 1; i < n; i++) { const e = ecart(i), N = noir ? e < marge : e < -marge; if (N !== noir) { const k = av === e ? i : i - 1 + Math.min(1, Math.max(0, av / (av - e))); r.push(k - debut); debut = k; noir = N; } av = e; }
  r.push(n - debut); return lisBandes(r) || lisBandes(renverse(r));
}
const renverse = r => { const x = [...r].reverse(); return r.length % 2 ? x : [20, ...x]; };
// image : { data RGBA, width, height }. Plusieurs lignes, et le même code doit être vu deux fois.
export function lisImage({ data, width, height }, essais = 15) {
  const vus = {}; for (let k = 0; k < essais; k++) { const y = Math.round(height * (.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) / essais * .8)), g = new Uint8Array(width); for (let x = 0; x < width; x++) { const i = (y * width + x) * 4; g[x] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8; } const c = lisLigne(g); if (c && (vus[c] = (vus[c] || 0) + 1) >= 2) return c; } return null;
}
// Pour les tests : les barres d'un code, en 0 et 1.
export function barres(code) { if (code.length === 8) return '101' + [...code.slice(0, 4)].map(c => L[c]).join('') + '01010' + [...code.slice(4)].map(c => R[c]).join('') + '101'; const p = PARITE[code[0]]; return '101' + [...code.slice(1, 7)].map((c, i) => (p[i] === 'L' ? L : G)[c]).join('') + '01010' + [...code.slice(7)].map(c => R[c]).join('') + '101'; }
