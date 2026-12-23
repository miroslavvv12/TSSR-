/* =====================================================================
   Linux simulé, 10 : vim. Le cœur de l'éditeur, sans écran : un texte, un curseur, des touches.
   X.vim.neuf({ nom, d, l, ro, neuf }, enregistre) rend un éditeur v ; X.vim.touche(v, k) lui donne une touche ; X.vim.tape(v, 'ihello<Esc>:wq<CR>') plusieurs.
   v.L lignes, v.y et v.x curseur, v.m mode (n normal, i insertion, R remplacement, v et V visuel, : / ? ligne de commande), v.msg, v.er (code de la dernière erreur), v.fini.
   enregistre(texte, nom, forcer) rend { er: message ou '', neuf } : le moteur écrit le vrai fichier.
   Comportement comparé au vrai vim par outils/tests/vim_vrai.py ; messages français : src/po/fr.po de vim 9.0.1378 (la version de Debian 12).
   ===================================================================== */
(() => {
const X = LinuxSim, C = X.cmd;
const cls = (c, G) => c === undefined || c === '' || /[ \t]/.test(c) ? 0 : G ? 1 : /[\p{L}\p{N}_]/u.test(c) ? 2 : 1;
const blanc = l => /^[ \t]*/.exec(l)[0].length, premier = l => Math.min(blanc(l), Math.max(l.length - 1, 0));
/* Colonne à l'écran (une tabulation va jusqu'au prochain multiple de 8) : j et k gardent cette colonne */
const ecran = (l, x, fin) => { let c = 0; for (let i = 0; i < x; i++) c += l[i] === '\t' ? 8 - c % 8 : 1; return fin && l[x] === '\t' ? c + 7 - c % 8 : c; }, sousCol = (l, w) => { if (w === Infinity) return Math.max(l.length - 1, 0); let c = 0, i = 0; for (; i < l.length; i++) { c += l[i] === '\t' ? 8 - c % 8 : 1; if (c > w) break; } return Math.max(0, Math.min(i, l.length - 1)); };
const PAS = 'existe dans vim, mais n\'est pas simulé ici.', RATE = { rate: true };
/* Avance ou recule d'un caractère. inc : 0 dans la ligne, 2 sur la fin de ligne, 1 ligne suivante, -1 fin du texte */
const inc = (L, p) => { if (p.x < L[p.y].length) return ++p.x < L[p.y].length ? 0 : 2; if (p.y < L.length - 1) { p.y++; p.x = 0; return 1; } return -1; };
const dec = (L, p) => { if (p.x > 0) { p.x--; return 0; } if (p.y > 0) { p.y--; p.x = L[p.y].length; return 1; } return -1; };
const ici = (L, p, G) => cls(L[p.y][p.x], G), saute = (L, p, c, f, G) => { while (ici(L, p, G) === c) if (f(L, p) === -1) return true; return false; };
function motAvant(L, p, n, G, op) { while (--n >= 0) { const c = ici(L, p, G), der = p.y === L.length - 1; let i = inc(L, p); if (i === -1 || i >= 1 && der) return false; if (i >= 1 && op && !n) return true; if (c) while (ici(L, p, G) === c) { i = inc(L, p); if (i === -1 || i >= 1 && op && !n) return true; } while (!ici(L, p, G)) { if (!L[p.y].length) break; const d = p.y === L.length - 1; i = inc(L, p); if (i === -1 || i >= 1 && d) return true; } } return true; }
function motArriere(L, p, n, G) { while (--n >= 0) { if (dec(L, p) === -1) return false; let fini = false; while (!ici(L, p, G)) { if (!L[p.y].length) { fini = true; break; } if (dec(L, p) === -1) return true; } if (fini) continue; if (saute(L, p, ici(L, p, G), dec, G)) return true; inc(L, p); } return true; }
function motFin(L, p, n, G, reste) { while (--n >= 0) { const c = ici(L, p, G); if (inc(L, p) === -1) return false; if (ici(L, p, G) === c && c) { if (saute(L, p, c, inc, G)) return false; } else if (!reste || !c) { while (!ici(L, p, G)) if (inc(L, p) === -1) return false; if (saute(L, p, ici(L, p, G), inc, G)) return false; } dec(L, p); reste = false; } return true; }
function finArriere(L, p, n, G) { while (--n >= 0) { const c = ici(L, p, G); if (dec(L, p) === -1) return false; if (c && ici(L, p, G) === c) if (saute(L, p, c, dec, G)) return true; while (!ici(L, p, G)) { if (!L[p.y].length) break; if (dec(L, p) === -1) return true; } } return true; }

const LETTRE = '[0-9A-Za-z_\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u017f]';
/* Expression régulière de vim (mode « magic ») vers JavaScript */
function motif(s, i) {
  let r = '', k = 0; const q = c => c.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
  for (; k < s.length; k++) { const c = s[k];
    if (c === '\\') { const d = s[++k]; if (d === undefined) r += '\\\\'; else if ('()|+?'.includes(d)) r += d; else if (d === '=') r += '?'; else if (d === '{') { const e = s.indexOf('}', k); if (e < 0) throw 1; let x = s.slice(k + 1, e).replace(/\\$/, ''); const paresse = x[0] === '-'; if (paresse) x = x.slice(1); r += (/^\d+$/.test(x) ? `{${x}}` : `{${x.split(',')[0] || 0},${x.split(',')[1] || ''}}`) + (paresse ? '?' : ''); k = e; } else if (d === '<' || d === '>') r += d === '<' ? `(?<!${LETTRE})(?=${LETTRE})` : `(?<=${LETTRE})(?!${LETTRE})`; else if (d === 'c') i = true; else if (d === 'C') i = false; else if (/[dDwWsS]/.test(d)) r += '\\' + d; else if (d === 'a') r += '[A-Za-z]'; else if (d === 't') r += '\\t'; else if (d === 'n') r += '\\n'; else if (/\d/.test(d)) r += '\\' + d; else r += q(d); }
    else if (c === '[') { const e = s.indexOf(']', k + (s[k + 1] === '^' ? 3 : 2)); if (e < 0) r += '\\['; else { r += '[' + s.slice(k + 1, e).replace(/\[/g, '\\[') + ']'; k = e; } }
    else if (c === '*') r += !r || r === '^' ? '\\*' : '*'; else if (c === '^') r += !k || /\\[(|]$/.test(s.slice(0, k)) ? '^' : '\\^'; else if (c === '$') r += k === s.length - 1 || /^\\[)|]/.test(s.slice(k + 1)) ? '$' : '\\$'; else if (c === '.') r += '.'; else r += q(c); }
  return new RegExp(r, 'gu'.replace('u', '') + (i ? 'i' : ''));
}

const neuf = (e, enregistre) => { const v = { nom: e.nom || '', L: decoupe(e.d), y: 0, x: 0, w: 0, m: 'n', msg: '', er: '', ligne: '', at: '', ro: !!e.ro, no: false, R: {}, undo: [], redo: [], seq: 0, der: 0, pris: 0, H: 24, hist: [], pat: '', sens: 1, fini: false, enregistre, dot: null };
  v.msg = !e.nom ? '' : e.msg || (e.neuf ? `"${e.nom}" [Nouveau]` : `"${e.nom}" ${e.ro ? '[lecture-seule] ' : ''}${taille(v)}`); if (e.l) { v.y = Math.min(e.l === Infinity ? v.L.length : e.l, v.L.length) - 1; v.x = premier(v.L[v.y]); } if (e.cherche) cherche(v, v.pat = e.cherche, 1, 1); v.g = boucle(v); v.g.next(); return v; };
const decoupe = d => (d || '').replace(/\n$/, '').split('\n'), texte = v => v.L.length === 1 && !v.L[0] ? '' : v.L.join('\n') + '\n', octets = t => new TextEncoder().encode(t).length, taille = v => { const t = texte(v); return `${t ? v.L.length : 0}L, ${octets(t)}B`; };
const modifie = v => v.seq !== v.pris;
const borne = v => { v.y = Math.max(0, Math.min(v.y, v.L.length - 1)); v.x = Math.max(0, Math.min(v.x, v.L[v.y].length - (/[iRvV]/.test(v.m) && v.m !== 'V' ? 0 : 1))); };
const erreur = (v, m) => { v.msg = m; v.er = (/^E\d+/.exec(m) || [''])[0]; return RATE; }, pasIci = (v, k) => { v.msg = `(${k} ${PAS})`; return RATE; };

/* Recherche : rend la position, ou null. n fois, dans un sens ou l'autre, en repartant de l'autre bout */
function cherche(v, pat, sens, n, d) {
  let re; try { re = motif(pat); } catch (e) { erreur(v, `E486: Motif introuvable : ${pat}`); return null; }
  let y = d ? d.y : v.y, x = d ? d.x : v.x, tour = false; const T = l => { const R = []; let m; re.lastIndex = 0; while ((m = re.exec(l))) { if (!l.length || m.index < l.length) R.push(m.index); if (!m[0].length) re.lastIndex++; if (re.lastIndex > l.length) break; } return R; };
  for (; n > 0; n--) { let ok = false; for (let k = 0; k <= v.L.length; k++) { const z = y + sens * k, zz = ((z % v.L.length) + v.L.length) % v.L.length; let R = T(v.L[zz]); if (!k) R = R.filter(a => sens > 0 ? a > x : a < x); if (R.length) { if (z !== zz) tour = true; y = zz; x = sens > 0 ? R[0] : R[R.length - 1]; ok = true; break; } }
    if (!ok) { erreur(v, `E486: Motif introuvable : ${pat}`); return null; } }
  v.msg = tour ? sens > 0 ? 'La recherche a atteint le BAS, et continue en HAUT' : 'La recherche a atteint le HAUT, et continue en BAS' : (sens > 0 ? '/' : '?') + pat; if (!d) { v.y = y; v.x = x; } return { y, x };
}

/* ---------- Déplacements ---------- */
/* Rend { y, x, l: par lignes, i: dernier caractère compris, w: colonne voulue } ou RATE. Un objet (iw, i", i(…) rend aussi le début : { sy, sx }. */
const PAIRES = { '(': '()', ')': '()', b: '()', '{': '{}', '}': '{}', B: '{}', '[': '[]', ']': '[]', '<': '<>', '>': '<>' };
function* deplace(v, k, n, op) {
  const L = v.L, N = n || 1, p = { y: v.y, x: v.x }, l = L[v.y], bas = (a, col) => { if (!a) return { y: v.y, l: true, x: col != null ? premier(l) : v.x }; if (a > 0 ? v.y >= L.length - 1 : v.y <= 0) return RATE; const y = Math.max(0, Math.min(L.length - 1, v.y + a)); return { y, l: true, x: col != null ? premier(L[y]) : sousCol(L[y], v.w), w: col != null ? undefined : v.w }; };
  switch (k) {
    case 'h': case '<Left>': case '<BS>': if (!v.x) { if (k === '<BS>' && v.y && !op) return { y: v.y - 1, x: Math.max(L[v.y - 1].length - 1, 0) }; return op ? { y: v.y, x: 0 } : RATE; } return { y: v.y, x: Math.max(0, v.x - N) };
    case 'l': case '<Right>': case ' ': if (v.x >= l.length - (op || v.m === 'v' ? 0 : 1)) { if (k === ' ' && v.y < L.length - 1 && !op) return { y: v.y + 1, x: 0 }; return op ? { y: v.y, x: v.x } : RATE; } return { y: v.y, x: Math.min(l.length - (op ? 0 : 1), v.x + N) };
    case 'j': case '<Down>': return bas(N); case 'k': case '<Up>': return bas(-N); case '<CR>': case '+': return bas(N, 0); case '-': return bas(-N, 0); case '_': return N > 1 ? bas(N - 1, 0) : { y: v.y, x: premier(l), l: true };
    case '0': case '<Home>': return { y: v.y, x: 0 }; case '^': return { y: v.y, x: premier(l) };
    case '$': case '<End>': { const y = v.y + N - 1; if (y >= L.length) return RATE; return { y, x: Math.max(L[y].length - 1, 0), i: true, w: Infinity, vide: !L[y].length }; }
    case 'w': case 'W': { const G = k === 'W'; if (op === 'c' && l[v.x] && cls(l[v.x])) { motFin(L, p, N, G, true); return Object.assign(p, { i: true }); } const r = motAvant(L, p, N, G, op); return r || op ? p : p.y !== v.y || p.x < L[p.y].length ? p : v.x < l.length - 1 ? Object.assign(p, { x: l.length - 1 }) : RATE; }
    case 'b': case 'B': return motArriere(L, p, N, k === 'B') ? p : v.y || v.x ? p : RATE; case 'e': case 'E': { const r = motFin(L, p, N, k === 'E'); if (!r && !op && p.y === v.y && v.x >= l.length - 1) return RATE; if (p.x >= L[p.y].length) p.x = Math.max(L[p.y].length - 1, 0); return Object.assign(p, { i: true }); }
    case 'G': { const y = Math.min(n || L.length, L.length) - 1; return { y, x: premier(L[y]), l: true }; }
    case '<C-d>': case '<C-u>': case '<C-f>': case '<C-b>': case '<PageDown>': case '<PageUp>': { if (op) return RATE; const s = /[df]|Down/.test(k.replace('Page', '')) ? 1 : -1, y = Math.max(0, Math.min(L.length - 1, v.y + s * (/-[du]>/.test(k) ? n || Math.floor(v.H / 2) : N * Math.max(v.H - 2, 1)))); return y === v.y ? RATE : { y, x: premier(L[y]) }; }
    case '{': case '}': { let y = v.y, i = N; const s = k === '}' ? 1 : -1; while (i--) { let vu = false; for (let a = true; ; a = false) { if (L[y]) vu = true; if (!a && vu && !L[y]) break; if (y + s < 0 || y + s >= L.length) { if (i) return RATE; break; } y += s; } } return y === L.length - 1 && s > 0 && L[y] ? { y, x: L[y].length - 1, i: true } : { y, x: 0 }; }
    case 'f': case 'F': case 't': case 'T': { const c = yield; if (!c || c.length > 1) return RATE; v.fT = [k, c]; return vers(v, k, c, N); }
    case ';': case ',': { if (!v.fT) return RATE; let [a, c] = v.fT, m = N; if (k === ',') a = a === a.toLowerCase() ? a.toUpperCase() : a.toLowerCase(); if (m === 1 && (a === 't' && l[v.x + 1] === c || a === 'T' && l[v.x - 1] === c)) m = 2; return vers(v, a, c, m); }
    case '%': { let x = v.x; while (x < l.length && !'()[]{}'.includes(l[x])) x++; if (x >= l.length) return RATE; const c = l[x], f = '([{'.includes(c), o = '([{)]}'['([{)]}'.indexOf(c) + (f ? 3 : -3)], q = { y: v.y, x }; let z = 0; for (;;) { const d = L[q.y][q.x]; if (d === c) z++; else if (d === o && !--z) return Object.assign(q, { i: true }); if ((f ? inc : dec)(L, q) === -1) return RATE; } }
    case '/': case '?': { const m = v.m, t = yield* ligne(v, k); v.m = m; if (t == null) return RATE; const q = t.replace(new RegExp(`(^|[^\\\\])\\${k}.*$`), '$1') || v.pat; if (!q) return erreur(v, 'E35: Aucune expression régulière précédente'); v.pat = q; v.sens = k === '/' ? 1 : -1; return cherche(v, q, v.sens, N, v) || RATE; }
    case 'n': case 'N': if (!v.pat) return erreur(v, 'E35: Aucune expression régulière précédente'); return cherche(v, v.pat, k === 'n' ? v.sens : -v.sens, N, v) || RATE;
    case '*': case '#': { let a = v.x; while (a < l.length && cls(l[a]) !== 2) a++; if (a >= l.length) return erreur(v, 'E348: Aucune chaîne sous le curseur'); let b = a; while (a > 0 && cls(l[a - 1]) === 2) a--; while (cls(l[b]) === 2) b++; v.pat = `\\<${l.slice(a, b)}\\>`; v.sens = k === '*' ? 1 : -1; return cherche(v, v.pat, v.sens, N, { y: v.y, x: a }) || RATE; }
    case 'g': { const c = yield; if (c === 'g') { const y = Math.min(n || 1, L.length) - 1; return { y, x: premier(L[y]), l: true }; } if (c === 'e' || c === 'E') { return finArriere(L, p, N, c === 'E') ? Object.assign(p, { i: true }) : RATE; } if (c === '_') return { y: v.y, x: Math.max(l.replace(/[ \t]+$/, '').length - 1, 0), i: true }; return c === '<Esc>' ? RATE : pasIci(v, 'g' + c); }
    case 'H': case 'L': case 'M': return pasIci(v, k);
    case 'i': case 'a': if (op || /[vV]/.test(v.m)) return objet(v, yield, k === 'a', N); }
  return null;
}
function vers(v, k, c, n) { const l = v.L[v.y], s = /[ft]/.test(k) ? 1 : -1; let x = v.x; while (n--) { x += s; while (x >= 0 && x < l.length && l[x] !== c) x += s; if (x < 0 || x >= l.length) return RATE; } if (k === 't') x--; if (k === 'T') x++; return { y: v.y, x, i: s > 0 }; }
function objet(v, c, a, n) {
  const L = v.L, l = L[v.y];
  if (c === 'w' || c === 'W') { const G = c === 'W'; let s = v.x, e = v.x; const k = cls(l[s], G); if (!l.length && !a && v.y && v.y === L.length - 1) return { sy: v.y - 1, sx: Math.max(L[v.y - 1].length - 1, 0), y: v.y, x: 0, i: true };   /* étrange, mais c'est ce que fait vim sur une dernière ligne vide */
    if (!l.length && !a) return { sy: v.y, sx: 0, y: v.y, x: 0 }; while (s > 0 && cls(l[s - 1], G) === k) s--; while (e < l.length - 1 && cls(l[e + 1], G) === k) e++; if (a) { if (!k) { const q = { y: v.y, x: v.x }; if (!motFin(L, q, 1, G, true)) return RATE; return { sy: v.y, sx: s, y: q.y, x: q.x, i: true }; } else if (e < l.length - 1 && !cls(l[e + 1])) while (e < l.length - 1 && !cls(l[e + 1])) e++; else if (s > 0 && l.slice(0, s).trim()) while (s > 0 && !cls(l[s - 1])) s--; } return { sy: v.y, sx: s, y: v.y, x: e, i: true }; }
  if (c === '"' || c === "'" || c === '`') { const Q = []; for (let i = 0; i < l.length; i++) { if (l[i] === '\\') i++; else if (l[i] === c) Q.push(i); } for (let i = 0; i + 1 < Q.length; i += 2) if (v.x <= Q[i + 1]) { let s = Q[i], e = Q[i + 1]; if (!a) return e - s < 2 ? { sy: v.y, sx: s + 1, y: v.y, x: s + 1 } : { sy: v.y, sx: s + 1, y: v.y, x: e - 1, i: true }; if (/[ \t]/.test(l[e + 1] || '')) while (/[ \t]/.test(l[e + 1] || '')) e++; else while (s > 0 && /[ \t]/.test(l[s - 1])) s--; return { sy: v.y, sx: s, y: v.y, x: e, i: true }; } return RATE; }
  if (PAIRES[c]) { const [o, f] = PAIRES[c], s = { y: v.y, x: v.x }; let z = L[s.y][s.x] === f ? 0 : 1; if (L[s.y][s.x] !== o) for (;;) { if (dec(L, s) === -1) return RATE; const d = L[s.y][s.x]; if (d === f) z++; else if (d === o && !--z) break; if (z === 0) { z = 1; } } const e = { y: s.y, x: s.x }; z = 0; for (;;) { const d = L[e.y][e.x]; if (d === o) z++; else if (d === f && !--z) break; if (inc(L, e) === -1) return RATE; } if (a) return { sy: s.y, sx: s.x, y: e.y, x: e.x, i: true };
    let sy = s.y, sx = s.x + 1; if (sx >= L[sy].length && sy < e.y) { sy++; sx = 0; } if (!L[e.y].slice(0, e.x).trim() && e.y > sy) return { sy, sx, y: e.y - 1, x: Math.max(L[e.y - 1].length - 1, 0), i: true, l: sx === 0 }; if (e.y === sy && e.x === sx) return { sy, sx, y: sy, x: sx }; return { sy, sx, y: e.y, x: e.x - 1, i: true }; }
  if (c === 'p') { const vide = y => !L[y].trim(); let s = v.y, e = v.y; const k = vide(s); while (s > 0 && vide(s - 1) === k) s--; while (e < L.length - 1 && vide(e + 1) === k) e++; if (a) { if (e < L.length - 1) { const q = vide(e + 1); while (e < L.length - 1 && vide(e + 1) === q) e++; } else if (k) return RATE; else while (s > 0 && vide(s - 1)) s--; } return { sy: s, sx: 0, y: e, x: 0, l: true }; }
  return c === '<Esc>' ? RATE : pasIci(v, (a ? 'a' : 'i') + c);
}

/* ---------- Opérations ---------- */
const range = (v, r, t, l, copie) => { const q = { t, l }; v.R[r && r !== '"' ? r.toLowerCase() : '"'] = r && /[A-Z]/.test(r) && v.R[r.toLowerCase()] ? { t: v.R[r.toLowerCase()].t.concat(t), l: l || v.R[r.toLowerCase()].l } : q; v.R['"'] = q; if (copie && !r) v.R['0'] = q; };
const plus = (v, n) => { if (n > 2) v.msg = `${n} lignes en plus`; else if (n < -2) v.msg = `${-n} lignes en moins`; };
/* s, e : début et fin ; t : 'l' par lignes, 'c' par caractères ; e.x : premier caractère non compris */
function* opere(v, op, r, s, e, t, vis) {
  const L = v.L; if (op !== 'y') v.rien = true; if (op === 'd' && L.length === 1 && !L[0]) return;
  if (op === '>' || op === '<') { if (vis && v.s0) v.s0.x = 0; for (let y = s.y; y <= e.y; y++) if (L[y]) { const n = L[y].replace(/^[ \t]*/, b => { const c = [...b].reduce((a, x) => x === '\t' ? a + 8 - a % 8 : a + 1, 0) + (op === '>' ? 8 : -8); return c > 0 ? '\t'.repeat(c >> 3) + ' '.repeat(c % 8) : ''; }); L[y] = n; } v.y = s.y; v.x = premier(L[s.y]); if (e.y - s.y > 1) v.msg = `${e.y - s.y + 1} lignes ${op}ées 1 fois`; return; }
  if (op === 'g~' || op === 'gu' || op === 'gU' || op === '~') { const f = c => op === 'gu' ? c.toLowerCase() : op === 'gU' ? c.toUpperCase() : c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase(); for (let y = s.y; y <= e.y; y++) { const a = t === 'l' || y > s.y ? 0 : s.x, b = t === 'l' || y < e.y ? L[y].length : e.x; L[y] = L[y].slice(0, a) + [...L[y].slice(a, b)].map(f).join('') + L[y].slice(b); } v.y = s.y; v.x = t === 'l' && !vis ? v.x : s.x; return; }
  if (t === 'c' && !vis && op === 'd' && e.y > s.y && !L[e.y].slice(e.x).trim() && s.x <= blanc(L[s.y])) t = 'l';
  if (t === 'l') { const T = L.slice(s.y, e.y + 1); range(v, r, T, true, op === 'y'); if (op === 'y') { v.y = s.y; v.x = vis ? 0 : s.x; if (T.length > 2) v.msg = `${T.length} lignes copiées`; return; } if (op === 'c') { if (v.s0) { v.s0.x = vis ? 0 : premier(T[0]); if (T.length > 1) { v.s0.y = s.y + 1; v.s0.x = 0; } } L.splice(s.y, T.length, ''); v.y = s.y; v.x = 0; yield* insertion(v, 1); return; } if (vis && v.s0) v.s0.x = 0; L.splice(s.y, T.length); const vide = !L.length; if (vide) { L.push(''); v.msg = '--Le tampon est vide--'; } else plus(v, -T.length); v.y = Math.min(s.y, L.length - 1); v.x = premier(L[v.y]); return; }
  const T = s.y === e.y ? [L[s.y].slice(s.x, e.x)] : [L[s.y].slice(s.x), ...L.slice(s.y + 1, e.y), L[e.y].slice(0, e.x)]; if (T.length > 1 || T[0] || op === 'y') range(v, r, T, false, op === 'y'); v.y = s.y; v.x = s.x; if (op === 'y') { if (T.length > 2) v.msg = `${T.length} lignes copiées`; return; }
  L.splice(s.y, e.y - s.y + 1, L[s.y].slice(0, s.x) + L[e.y].slice(e.x)); plus(v, s.y - e.y); if (op === 'c') yield* insertion(v, 1);
}
function colle(v, q, n, avant) {
  const L = v.L; if (q.l) { const T = []; for (let i = 0; i < n; i++) T.push(...q.t); const y = v.y + (avant ? 0 : 1); L.splice(y, 0, ...T); v.y = y; v.x = premier(L[y]); plus(v, T.length); return; }
  const l = L[v.y], x = avant || !l.length ? v.x : v.x + 1; if (q.t.length === 1) { const t = q.t[0].repeat(n); L[v.y] = l.slice(0, x) + t + l.slice(x); v.x = Math.max(x + t.length - 1, 0); return; }
  let T = q.t.slice(); for (let i = 1; i < n; i++) T = [...T.slice(0, -1), T[T.length - 1] + q.t[0], ...q.t.slice(1)]; const fin = l.slice(x); T[0] = l.slice(0, x) + T[0]; T[T.length - 1] += fin; L.splice(v.y, 1, ...T); v.x = x; plus(v, T.length - 1);
}
/* Insertion, jusqu'à Échap. n : nombre de fois ; lignes : le texte se répète sur de nouvelles lignes (3ox) */
function* insertion(v, n, lignes, mode = 'i') {
  v.m = mode; const L = v.L, t = []; const vieux = [], met = k => { const l = L[v.y]; if (k === '<CR>') { L.splice(v.y, 1, l.slice(0, v.x), l.slice(v.x)); v.y++; v.x = 0; } else if (k === '<Tab>' || k.length === 1) { const c = k === '<Tab>' ? '\t' : k; if (mode === 'R') vieux.push(l[v.x]); L[v.y] = l.slice(0, v.x) + c + l.slice(v.x + (mode === 'R' ? 1 : 0)); v.x++; } else if (k === '<BS>') { if (mode === 'R') { if (v.x) { v.x--; if (vieux.length) { const o = vieux.pop(); L[v.y] = l.slice(0, v.x) + (o || '') + l.slice(v.x + 1); } } } else if (v.x) { L[v.y] = l.slice(0, v.x - 1) + l.slice(v.x); v.x--; } else if (v.y) { v.x = L[v.y - 1].length; L[v.y - 1] += l; L.splice(v.y, 1); v.y--; } } else if (k === '<Del>') { if (v.x < l.length) L[v.y] = l.slice(0, v.x) + l.slice(v.x + 1); else if (v.y < L.length - 1) { L[v.y] += L[v.y + 1]; L.splice(v.y + 1, 1); } } else return false; return true; };
  for (;;) { const k = yield; if (k === '<Esc>' || k === '<C-c>') break; v.msg = ''; if (met(k)) { t.push(k); continue; } const l = L[v.y]; if (k === '<Left>') v.x = Math.max(0, v.x - 1); else if (k === '<Right>') v.x = Math.min(l.length, v.x + 1); else if (k === '<Up>' || k === '<Down>') { const y = v.y + (k === '<Up>' ? -1 : 1); if (y >= 0 && y < L.length) { v.y = y; v.x = Math.min(v.x, L[y].length); } } else if (k === '<Home>') v.x = 0; else if (k === '<End>') v.x = l.length; else continue; t.length = 0; n = 1; vieux.length = 0; if (v.coupe) v.coupe(); }
  for (let i = 1; i < n; i++) { if (lignes) { L.splice(v.y + 1, 0, ''); v.y++; v.x = 0; } t.forEach(met); }
  v.m = 'n'; v.x = Math.max(0, v.x - 1);
}

/* ---------- Ligne de commande ---------- */
function* ligne(v, c, d = '') {
  const m = v.m; v.m = c; v.ligne = d; v.pl = d.length; const H = v.hist.filter(h => h[0] === c); let h = H.length; for (;;) { const k = yield; if (k === '<CR>') { const t = v.ligne; if (t) v.hist.push([c, t]); v.m = m; v.ligne = ''; return t; } if (k === '<Esc>' || k === '<C-c>' || k === '<BS>' && !v.ligne) { v.m = m; v.ligne = ''; v.msg = ''; return null; }
    if (k === '<BS>') { if (v.pl) { v.ligne = v.ligne.slice(0, v.pl - 1) + v.ligne.slice(v.pl); v.pl--; } } else if (k === '<Del>') v.ligne = v.ligne.slice(0, v.pl) + v.ligne.slice(v.pl + 1); else if (k === '<Left>') v.pl = Math.max(0, v.pl - 1); else if (k === '<Right>') v.pl = Math.min(v.ligne.length, v.pl + 1); else if (k === '<Home>') v.pl = 0; else if (k === '<End>') v.pl = v.ligne.length; else if (k === '<Up>' || k === '<Down>') { h = Math.max(0, Math.min(H.length, h + (k === '<Up>' ? -1 : 1))); v.ligne = H[h] ? H[h][1] : ''; v.pl = v.ligne.length; } else if (k.length === 1) { v.ligne = v.ligne.slice(0, v.pl) + k + v.ligne.slice(v.pl); v.pl++; } }
}
const REELLES = 'help h split sp vsplit vs new tabnew edit e read r syntax syn global g vglobal normal norm undo redo move m copy t co yank join earlier later buffer b bn bp ls args next prev map unmap abbreviate source mksession terminal make grep registers marks sort retab write'.split(' ');
function ecris(v, nom, force, a, b) {
  const n = nom || v.nom; if (!n) return erreur(v, 'E32: Aucun nom de fichier'); if (v.ro && !force && n === v.nom) return erreur(v, 'E45: L\'option \'readonly\' est activée (ajoutez ! pour passer outre)');
  const tout = a == null, w = tout ? v : { L: v.L.slice(a, b + 1) }, r = v.enregistre(texte(w), n, force, n !== v.nom) || {}; if (r.er) return erreur(v, r.er); if (!v.nom) v.nom = n; if (tout && n === v.nom) v.pris = v.seq; v.msg = `"${n}"${r.neuf ? ' [Nouveau]' : ''} ${taille(w)} écrit(s)`; return null;
}
function remplace(v, c, a, b) {
  const d = c[0]; if (!d || /[\w\s]/.test(d)) return erreur(v, `E486: Motif introuvable : ${v.pat}`); const P = ['']; let i = 1; for (; i < c.length && P.length < 3; i++) { if (c[i] === '\\' && i + 1 < c.length) { P[P.length - 1] += c[i + 1] === d ? d : c[i] + c[i + 1]; i++; } else if (c[i] === d) P.push(''); else P[P.length - 1] += c[i]; }
  let [q, par = '', f = ''] = P; if (P.length > 2) f = c.slice(i); q = q || v.pat; if (!q) return erreur(v, 'E35: Aucune expression régulière précédente'); if (!/^[&giceInp#lr]*$/.test(f.trim())) return erreur(v, `E488: Caractères surnuméraires : ${f}`); if (/c/.test(f)) return pasIci(v, ':s avec c, qui demande une confirmation,'); v.pat = q;
  let re; try { re = motif(q, /i/.test(f)); } catch (e) { return erreur(v, `E486: Motif introuvable : ${q}`); } let n = 0, nl = 0, der = -1; const g = /g/.test(f);
  for (let y = a; y <= b; y++) { let fait = 0; re.lastIndex = 0; const t = v.L[y].replace(re, (...m) => { if (fait && !g) return m[0]; fait++; const G = m.slice(0, -2); let s = ''; for (let k = 0; k < par.length; k++) { if (par[k] === '\\') { const e = par[++k]; s += /\d/.test(e || '') ? G[+e] || '' : e === 'r' ? '\n' : e === 't' ? '\t' : e === 'n' ? '\0' : e || '\\'; } else s += par[k] === '&' ? m[0] : par[k]; } return s; }); if (!fait) continue; n += fait; nl++; if (/n/.test(f)) continue; if (der < 0 && v.s0) { v.s0.y = y; v.s0.x = 0; } const T = t.split('\n'); v.L.splice(y, 1, ...T); y += T.length - 1; b += T.length - 1; der = y; }
  if (!n) return /e/.test(f) ? null : erreur(v, `E486: Motif introuvable : ${q}`); if (der >= 0) { v.y = der; v.x = premier(v.L[der]); } if (n > 2 || /n/.test(f)) v.msg = `${n} substitution${n > 1 ? 's' : ''} sur ${nl} ligne${nl > 1 ? 's' : ''}`; return null;
}
function commande(v, t) {
  let s = t.trim().replace(/^:+\s*/, ''), a = null, b = null; const der = v.L.length - 1;
  const adr = () => { let m, y; if ((m = /^\d+/.exec(s))) { y = +m[0] - 1; } else if ((m = /^[.$]/.exec(s))) y = m[0] === '.' ? v.y : der; else if ((m = /^'([<>])/.exec(s))) y = v.vis ? v.vis[m[1] === '<' ? 0 : 1] : v.y; else if ((m = /^[+-]/.exec(s))) { m = ['']; y = v.y; } else if ((m = /^\/((?:[^/\\]|\\.)*)(\/|$)/.exec(s))) { const r = cherche(v, m[1], 1, 1, v); if (!r) return NaN; y = r.y; } else return null; s = s.slice(m[0].length); while ((m = /^\s*([+-])(\d*)/.exec(s))) { y += (m[1] === '+' ? 1 : -1) * (m[2] === '' ? 1 : +m[2]); s = s.slice(m[0].length); } return y; };
  if (s[0] === '%') { a = 0; b = der; s = s.slice(1); } else { a = adr(); if (/^\s*,/.test(s)) { s = s.replace(/^\s*,/, ''); if (a == null) a = v.y; b = adr(); if (b == null) b = v.y; } else b = a; } if (a !== a || b !== b) return RATE; const plage = a != null; if (plage && (a > b)) [a, b] = [b, a]; s = s.trim();
  if (!s) { if (plage) { v.y = Math.max(0, Math.min(b, der)); v.x = premier(v.L[v.y]); } return null; } if (plage && (a < 0 && a !== -1 || b > der)) return erreur(v, 'E16: Plage invalide'); if (plage) a = Math.max(a, 0);
  if (s[0] === '!') return pasIci(v, ':!commande, qui lance une commande du shell,'); const m = /^([a-zA-Z]+)(!?)\s*([\s\S]*)$/.exec(s) || ['', s, '', '']; let [, c, f, r] = m; f = !!f; let u;
  if ((u = /^s(?:ubstitute)?([^a-zA-Z0-9\s"|\\][\s\S]*)$/.exec(s))) return remplace(v, u[1], plage ? a : v.y, plage ? b : v.y);
  const est = (long, court) => long.startsWith(c) && c.length >= court;
  if (est('quit', 1) || c === 'qa' || c === 'qall') { if (r) return erreur(v, `E488: Caractères surnuméraires : ${r}`); if (modifie(v) && !f) return erreur(v, c[1] === 'a' ? `E37: Modifications non enregistrées` : 'E37: Modifications non enregistrées (ajoutez ! pour passer outre)'); v.fini = true; return null; }
  if (c === 'wq' || est('xit', 1) || c === 'exit' || c === 'wqa' || c === 'xa') { if (c[0] === 'x' && !modifie(v) && !r) { v.fini = true; return null; } const e = ecris(v, r, f); if (!e) v.fini = true; return e; }
  if (est('write', 1) || c === 'wa') { if (/^>>/.test(r) || r[0] === '!') return pasIci(v, `:w ${r}`); return ecris(v, r, f, plage ? a : null, plage ? b : null); }
  if (est('delete', 1)) { const y = plage ? a : v.y, n = (plage ? b : v.y) - y + 1, T = v.L.splice(y, n); range(v, '', T, true); if (v.s0) { v.s0.y = y; v.s0.x = 0; } if (!v.L.length) { v.L.push(''); v.msg = '--Le tampon est vide--'; } else plus(v, -T.length); v.y = Math.min(y, v.L.length - 1); v.x = premier(v.L[v.y]); return null; }
  if (est('set', 2)) { for (const o of r.split(/\s+/)) { if (o === 'nu' || o === 'number') v.no = true; else if (o === 'nonu' || o === 'nonumber') v.no = false; else if (/^(nu|number)!$/.test(o)) v.no = !v.no; else if (/^(no)?(hls|hlsearch|is|incsearch|ai|autoindent|et|expandtab|ic|ignorecase|paste|list|wrap)$|^(ts|tabstop|sw|shiftwidth)=\d+$/.test(o)) return pasIci(v, `L'option ${o}`); else if (o) return erreur(v, `E518: Option inconnue : ${o}`); } return null; }
  if (c === 'noh' || c === 'nohlsearch') return null; if (est('edit', 1) && f && !r) { return pasIci(v, ':e!'); } if (REELLES.includes(c)) return pasIci(v, ':' + c); return erreur(v, `E492: Commande inconnue : ${t.trim().replace(/^:+/, '')}`);
}

/* ---------- Mode normal : une commande à la fois ---------- */
function* nombre(v, k) { let n = ''; while (/^\d$/.test(k) && (n || k !== '0')) { n += k; v.at += k; k = yield; } return [n ? Math.min(+n, 99999) : 0, k]; }
const VERS = { x: ['d', 'l'], '<Del>': ['d', 'l'], X: ['d', 'h'], D: ['d', '$'], C: ['c', '$'], s: ['c', 'l'], S: ['c', 'c'], Y: ['y', 'y'] };
function* une(v, k0, force) {
  let reg = '', n, k; v.at = ''; [n, k] = yield* nombre(v, k0); if (k === '"') { v.at += k; reg = yield; if (reg === '<Esc>') return; if (!/^[a-zA-Z"0]$/.test(reg)) return pasIci(v, `Le registre ${reg}`); v.at += reg; [n, k] = yield* nombre(v, yield); } if (force) n = force; const L = v.L, N = n || 1, l = L[v.y]; v.at += k.length === 1 ? k : '';
  const change = v.change = f => { v.touche = true; return f; };
  if (VERS[k] && !/[vV]/.test(v.m)) { const [op, m] = VERS[k]; if (op !== 'y') change(); return yield* avec(v, op, reg, n, m); }
  if (k === 'd' || k === 'c' || k === 'y' || k === '>' || k === '<' && k) { const a = yield; let m, q = a; [m, q] = yield* nombre(v, a); if (q === '<Esc>') return; if (k !== 'y') change(); return yield* avec(v, k, reg, n && m ? n * m : n || m, q); }
  switch (k) {
    case '<Esc>': case '<C-c>': return; case 'i': case '<Insert>': change(); return yield* insertion(v, N); case 'a': change(); if (l.length) v.x++; v.s0.x = v.x; return yield* insertion(v, N); case 'I': change(); v.s0.x = v.x = blanc(l); return yield* insertion(v, N); case 'A': change(); v.s0.x = v.x = l.length; return yield* insertion(v, N);
    case 'o': case 'O': change(); L.splice(v.y + (k === 'o' ? 1 : 0), 0, ''); if (k === 'o') v.y++; v.x = 0; return yield* insertion(v, N, true); case 'R': change(); return yield* insertion(v, N, false, 'R');
    case 'p': case 'P': { const q = v.R[reg ? reg.toLowerCase() : '"']; if (!q) return erreur(v, `E353: Le registre ${reg || '"'} est vide`); change(); return colle(v, q, N, k === 'P'); }
    case 'r': { const c = yield; if (c === '<Esc>') return; if (l.length - v.x < N) return RATE; change(); if (c === '<CR>') { L.splice(v.y, 1, l.slice(0, v.x), l.slice(v.x + N)); v.y++; v.x = 0; return; } if (c.length > 1 && c !== '<Tab>') return RATE; L[v.y] = l.slice(0, v.x) + (c === '<Tab>' ? '\t' : c).repeat(N) + l.slice(v.x + N); v.x += N - 1; return; }
    case '~': if (!l.length) return RATE; change(); { const e = Math.min(l.length, v.x + N); L[v.y] = l.slice(0, v.x) + [...l.slice(v.x, e)].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('') + l.slice(e); v.x = Math.min(e, l.length - 1); return; }
    case 'J': return joint(v, v.y, Math.max(N, 2), change);
    case 'u': { for (let i = 0; i < N; i++) if (!annule(v, v.undo, v.redo)) { v.msg = 'Déjà à la modification la plus ancienne'; return; } return; } case '<C-r>': { for (let i = 0; i < N; i++) if (!annule(v, v.redo, v.undo)) { v.msg = 'Déjà à la modification la plus récente'; return; } return; }
    case '.': { if (!v.dot) return RATE; const T = v.dot; v.sansDot = true; const g = une(v, T[0], n || undefined); let r = g.next(); for (const c of T.slice(1)) { if (r.done) break; r = g.next(c); } change(); return; }
    case 'v': case 'V': return yield* visuel(v, k); case 'Z': { const c = yield; if (c === 'Z') return modifie(v) ? (ecris(v, '', false) || (v.fini = true, undefined)) : (v.fini = true, undefined); if (c === 'Q') v.fini = true; return; }
    case ':': { const t = yield* ligne(v, ':', n ? n > 1 ? `.,.+${n - 1}` : '.' : ''); if (t) { v.msg = ''; change(); v.sansDot = true; return commande(v, t); } return; }
    case 'z': { yield; return; } case '<C-g>': v.msg = `"${v.nom || '[Aucun nom]'}"${modifie(v) ? ' [Modifié]' : ''} ${v.L.length} lignes`; return; case '<C-l>': return;
    case 'q': case '@': case 'm': case "'": case '`': { const c = yield; return c === '<Esc>' ? undefined : pasIci(v, k + c); } case '&': case 'U': case 'K': case 'Q': case '=': case '!': case '<C-v>': case '<C-w>': case '<C-a>': case '<C-x>': case '(': case ')': case '[': case ']': return pasIci(v, k.replace(/[<>]/g, '').replace('C-', 'Ctrl+')); }
  if (k === 'g') { const c = yield; if (/^[uU~]$/.test(c)) { change(); const m = yield; return yield* avec(v, 'g' + c, reg, n, m === c ? '_' : m); } if (c === 'J') return pasIci(v, 'gJ'); if (c === 'i' || c === 'v') return pasIci(v, 'g' + c); const g = deplace(v, 'g', n); g.next(); return va(v, g.next(c).value); }
  const d = yield* deplace(v, k, n); if (d) return va(v, d); return RATE;
}
const colonne = v => ecran(v.L[v.y], v.x, !/[vV]/.test(v.m) || v.y > v.vy || v.y === v.vy && v.x > v.vx);
const va = (v, d) => { if (!d || d.rate) return RATE; v.y = d.y; v.x = d.x; v.w = d.w !== undefined ? d.w : colonne(v); };
function joint(v, y, n, change) { const L = v.L; if (y >= L.length - 1) return RATE; n = Math.min(n, L.length - y); change(); let t = L[y], x = 0; for (let i = 1; i < n; i++) { const s = L[y + i].replace(/^[ \t]+/, ''); x = t.length; t += s && s[0] !== ')' && t && !/[ \t]$/.test(t) ? ' ' + s : s; } L.splice(y, n, t); v.y = y; v.x = Math.min(x, Math.max(t.length - 1, 0)); }
/* Un opérateur et son déplacement */
function* avec(v, op, reg, n, k) {
  const L = v.L, N = n || 1, dep = { y: v.y, x: v.x }; if (k === op || k === 'c' && op === 'c') { if (v.y + N > L.length && N > 1 && v.y === L.length - 1) return RATE; const e = Math.min(v.y + N - 1, L.length - 1); return yield* opere(v, op, reg, { y: v.y, x: v.x }, { y: e }, 'l'); }
  const d = yield* deplace(v, k, n, op); if (!d || d.rate) { v.touche = false; return RATE; } let s = d.sy != null ? { y: d.sy, x: d.sx } : dep, e = { y: d.y, x: d.x }, i = d.i; if (d.sy == null && (e.y < s.y || e.y === s.y && e.x < s.x)) [s, e] = [e, s];
  if (d.l) return yield* opere(v, op, reg, s, e, 'l'); if (d.vide) i = false; let t = 'c'; if (!i && e.x === 0 && e.y > s.y && d.sy == null) { e.y--; if (s.x <= blanc(L[s.y])) t = 'l'; else { e.x = L[e.y].length; } } else if (i) e.x = Math.min(e.x + 1, L[e.y].length);
  if (t === 'c' && s.y === e.y && s.x === e.x && op === 'd') { v.rien = true; return RATE; } if (op === '>' || op === '<') t = 'l'; return yield* opere(v, op, reg, s, e, t);
}
function* visuel(v, m) {
  v.m = m; v.vy = v.y; v.vx = v.x; for (;;) { v.at = ''; let [n, k] = yield* nombre(v, yield); let reg = ''; v.msg = ''; if (k === '"') { reg = yield; [n, k] = yield* nombre(v, yield); } const mode = v.m; if (k === '<Esc>' || k === '<C-c>' || k === mode) { v.m = 'n'; borne(v); return; } if (k === 'v' || k === 'V') { v.m = k; continue; } if (k === 'o') { [v.y, v.x, v.vy, v.vx] = [v.vy, v.vx, v.y, v.x]; continue; }
    let s = { y: v.vy, x: v.vx }, e = { y: v.y, x: v.x }; if (e.y < s.y || e.y === s.y && e.x < s.x) [s, e] = [e, s]; const f = { y: e.y, x: Math.min(e.x + 1, v.L[e.y].length) }, t = mode === 'V' ? 'l' : 'c'; v.vis = [s.y, e.y]; const fin = () => { v.m = 'n'; };
    if (t === 'c' && e.x >= v.L[e.y].length && v.L[e.y].length === 0 && e.y < v.L.length - 1) { f.y = e.y + 1; f.x = 0; } else if (t === 'c' && v.w === Infinity && e.y === v.y && e.x === v.x && e.y < v.L.length - 1) { f.y = e.y + 1; f.x = 0; }
    const repete = (...K) => { const dy = e.y - s.y, dx = e.x - s.x; v.dot = [mode, ...(dy ? String(dy) + 'j' : ''), ...(t === 'l' ? '' : dy ? '0' + (e.x ? e.x + 'l' : '') : dx ? dx + 'l' : ''), ...K]; };
    if (k === ':') { v.m = 'n'; const c = yield* ligne(v, ':', "'<,'>"); if (c) { v.y = s.y; v.touche = true; v.sansDot = true; return commande(v, c); } return; }
    const O = { d: 'd', x: 'd', '<Del>': 'd', y: 'y', c: 'c', s: 'c', '>': '>', '<': '<', '~': '~', u: 'gu', U: 'gU' }[k]; if (O) { fin(); if (O !== 'y') { v.touche = true; v.sansDot = true; repete(k); } const i0 = v.T.length; yield* opere(v, O, reg, s, O === '>' || O === '<' || t === 'l' ? e : f, t, true); if (O === 'c') v.dot.push(...v.T.slice(i0)); return; } if (/^[DXCSRY]$/.test(k)) { fin(); if (k !== 'Y') { v.touche = true; v.sansDot = true; } return yield* opere(v, k === 'Y' ? 'y' : /[DX]/.test(k) ? 'd' : 'c', reg, s, e, 'l', true); }
    if (k === 'J') { fin(); repete('J'); v.sansDot = true; v.y = s.y; v.x = 0; return joint(v, s.y, Math.max(e.y - s.y + 1, 2), () => { v.touche = true; }); } if (k === 'r') { const c = yield; if (c.length > 1) { fin(); return; } fin(); repete('r', c); v.touche = true; v.sansDot = true; for (let y = s.y; y <= e.y; y++) { const a = t === 'l' || y > s.y ? 0 : s.x, b = t === 'l' || y < e.y ? v.L[y].length : f.x; v.L[y] = v.L[y].slice(0, a) + c.repeat(Math.max(b - a, 0)) + v.L[y].slice(b); } v.y = s.y; v.x = t === 'l' ? 0 : s.x; return; }
    if (k === 'p' || k === 'P') { fin(); pasIci(v, `${k} sur une sélection`); return RATE; } const d = yield* deplace(v, k, n); if (d && !d.rate) { if (d.sy != null) { if (d.sy < v.vy || d.sy === v.vy && d.sx <= v.vx || v.vy === v.y && v.vx === v.x) { v.vy = d.sy; v.vx = d.sx; } if (d.l) v.m = 'V'; } va(v, d); } }
}
/* Annuler, rétablir : une entrée = { L, y, x, seq } d'avant le changement */
function annule(v, de, vers) {
  const e = de.pop(); if (!e) return false; vers.push({ L: v.L.slice(), y: e.y, x: e.x, seq: v.seq }); const A = v.L, B = e.L; let t = 0; if (A.length === B.length && A.every((l, i) => l === B[i])) { v.y = e.y; v.x = e.x; v.msg = ''; return true; } while (t < A.length && t < B.length && A[t] === B[t]) t++; let q = 0; while (q < A.length - t && q < B.length - t && A[A.length - 1 - q] === B[B.length - 1 - q]) q++; const n = B.length - t - q, o = A.length - t - q; v.L.splice(0, v.L.length, ...B); v.seq = e.seq;
  if (n > o && e.y >= t - 1 && e.y <= t + n || n <= o && e.y >= t && e.y <= t + n - 1) { v.y = e.y; v.x = e.x; } else { v.y = t; if (e.y + 1 === t) v.y = e.y; v.y = Math.min(v.y, v.L.length - 1); v.x = e.y === v.y ? e.x : premier(v.L[v.y]); } if (n - o === 1) v.msg = 'Une ligne en plus'; else if (n - o === -1) v.msg = 'Une ligne en moins'; else if (n !== o) v.msg = n > o ? `${n - o} lignes en plus` : `${o - n} lignes en moins`; else v.msg = '1 modification'; return true;
}
function* boucle(v) {
  for (;;) { v.at = ''; const k = yield; v.er = ''; v.msg = ''; v.touche = false; v.sansDot = false; v.rien = false; v.T = [k]; let s0 = v.s0 = { L: v.L.slice(), y: v.y, x: v.x, seq: v.seq }; const garde = () => { let ok = false; if (s0.L.length !== v.L.length || s0.L.some((l, i) => l !== v.L[i])) { if (v.seq === s0.seq) { ok = true; v.undo.push(s0); v.redo.length = 0; v.seq = ++v.der; } } s0 = v.s0 = { L: v.L.slice(), y: v.y, x: v.x, seq: v.seq }; return ok; }; v.coupe = garde;
    const g = une(v, k); let r = g.next(); while (!r.done) { const c = yield; v.T.push(c); r = g.next(c); } v.at = ''; if (k !== 'u' && k !== '<C-r>' && !(/^\d$/.test(k) && /^(u|<C-r>)$/.test(v.T[v.T.length - 1]))) { const n = v.undo.length; if (!garde() && v.rien && n === v.undo.length) { v.undo.push(s0); v.redo.length = 0; } } if (v.touche && !v.sansDot) v.dot = v.T.slice(); v.rate = !!(r.value && r.value.rate); if (v.m !== 'n') v.m = 'n'; borne(v); if (!/^([jk$]|<(Up|Down|End)>)$/.test(v.T[v.T.length - 1])) v.w = colonne(v); }
}
const touche = (v, k) => { if (!v.fini) v.g.next(k); return v; }, tape = (v, s) => { for (const m of s.match(/<(?:Esc|CR|BS|Del|Tab|Up|Down|Left|Right|Home|End|PageUp|PageDown|Insert|C-.|lt)>|[^\n]/gu) || []) touche(v, m === '<lt>' ? '<' : m); return v; };
X.vim = { neuf, touche, tape, texte, modifie, motif };

/* ---------- Les commandes vim, vi, view ---------- */
const ouvre = lecture => function* (io) {
  const st = io.st, A = io.a, f = A.filter(x => !/^[-+]./.test(x))[0] || ''; if (A.includes('--version')) { io.out('VIM - Vi IMproved 9.0 (2022 Jun 28, compiled May 04 2023 10:24:44)\nRustines incluses : 1-1378\n'); return 0; } const opt = A.find(x => /^-./.test(x) && !/^-R$/.test(x)); if (opt) { io.brut(`(L'option ${opt} de vim n'est pas simulée ici.)`); return 1; }
  let d = '', neuf = false, msg = '', ro = lecture || A.includes('-R'); if (f) { const q = X.lit(st, f), w = X.walk(st, f); if (q.err === X.E.isdir) { io.brut(`(« ${f} » est un dossier. Le vrai vim ouvrirait un explorateur de fichiers, qui n'est pas simulé ici.)`); return 1; } if (!q.err) { d = X.montrable(q.d); X.lu(st, f); if (!X.can(st, st.fs[q.ino], 2)) ro = true; } else if (q.err === X.E.noent && !w.err) neuf = true; else msg = `"${f}" ${q.err === X.E.noent ? '[Nouveau RÉPERTOIRE]' : '[Permission refusée]'}`; }
  const p = A.find(x => /^\+/.test(x)), abs = n => X.absPath(st, n) || n; st.seen['vim:' + (f ? abs(f) : '')] = true;
  yield* X.edite(io, { nom: f, d, vim: { ro, neuf, msg, l: p === '+' ? Infinity : +(p || '').slice(1) || undefined, cherche: /^\+\//.test(p || '') ? p.slice(2) : undefined, vi: io.n === 'vi' }, sauve: (t, nom, r) => {
    const w = X.walk(st, nom), x = w.ino != null ? st.fs[w.ino] : null; if (x && x.t === 'd') return `E17: "${nom}" est un répertoire`; if (r.autre && x && !r.force) return 'E13: Le fichier existe déjà (ajoutez ! pour passer outre)'; const moi = X.U(st, st.user), droit = x && r.force && moi && x.u === moi.uid && !X.can(st, x, 2), m = droit && x.m; if (droit) x.m |= 0o200; const e = X.ecrit(st, nom, t); if (droit) x.m = m; if (e) { st.seen['vim-refus:' + abs(nom)] = true; return 'E212: Impossible d\'ouvrir le fichier pour y écrire'; } st.seen['vim-ecrit:' + abs(nom)] = true; r.neuf = !x; return ''; } }); return 0;
};
C.vim = ouvre(false); C.vi = ouvre(false); C.view = ouvre(true);
X.PROGS.bin.push('vi', 'view');
Object.assign(X.HELP, { vim: 'éditeur de texte à modes (vim fichier ; i : écrire ; Échap : mode normal ; :wq : enregistrer et quitter ; :q! : quitter sans enregistrer)', vi: 'version réduite de vim, toujours présente sur Debian (mêmes touches)', view: 'ouvre un fichier dans vi, en lecture seule' });
})();
