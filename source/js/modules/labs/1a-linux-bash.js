/* =====================================================================
   Linux simulé, 2 : l'interpréteur bash.
   lire(texte) rend l'arbre des commandes ; joue(cx, arbre) l'exécute. Tout ce qui peut attendre une réponse au clavier (read, mot de passe, nano)
   est un générateur : « yield { prompt, secret } » rend la main au terminal, qui la redonne avec la ligne tapée (null = Ctrl+D).

   cx, le contexte d'exécution : st, fd (0 entrée, 1 sortie, 2 erreurs), nom ('bash' ou le script), l la ligne du script, cond (> 0 : un échec est attendu, set -e l'ignore)
   Une commande simulée : LinuxSim.cmd.nom = io => code retour (rien = 0), ou function* si elle attend une réponse. io : voir appelle().
   ===================================================================== */
(() => {
const X = LinuxSim, E = X.E, MOTS = new Set(['if', 'then', 'elif', 'else', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac', '{', '}', '!', '[[', 'function', 'time', 'select']);
const MAXI = 20000;
class Syntaxe extends Error { constructor(m, l, suite) { super(m); this.l = l; this.suite = suite; } }   /* suite : la commande n'est pas finie, bash attend la suite */
class Saut { constructor(q, n) { this.q = q; this.n = n; } }   /* break, continue, return, exit */
X.Saut = Saut;

/* ---------- Lecture ---------- */
/* Fin d'une partie protégée qui commence en i : '…', "…", `…`, $(…), ${…}, $((…)) */
function saute(s, i) {
  const c = s[i], fin = m => { throw new Syntaxe(`fin de fichier inattendue lors de la recherche du « ${m} » correspondant`, 0, true); };
  if (c === '\\') return i + 2;
  if (c === "'") { const j = s.indexOf("'", i + 1); if (j < 0) fin("'"); return j + 1; }
  if (c === '`') { for (let j = i + 1; j < s.length; j++) { if (s[j] === '\\') j++; else if (s[j] === '`') return j + 1; } fin('`'); }
  if (c === '"') { for (let j = i + 1; j < s.length;) { if (s[j] === '"') return j + 1; j = s[j] === '\\' || s[j] === '`' || s[j] === '$' ? saute(s, j) : j + 1; } fin('"'); }
  if (c === '$' && s[i + 1] === "'") { for (let j = i + 2; j < s.length; j++) { if (s[j] === '\\') j++; else if (s[j] === "'") return j + 1; } fin("'"); }
  if (c === '$' && (s[i + 1] === '(' || s[i + 1] === '{')) { const o = s[i + 1], f = o === '(' ? ')' : '}'; let n = 0;
    for (let j = i + 1; j < s.length;) { const d = s[j]; if (d === o) { n++; j++; } else if (d === f) { j++; if (!--n) return j; } else if (d === "'" && o === '{') j++; else if (d === '#' && o === '(' && /\s/.test(s[j - 1])) { while (j < s.length && s[j] !== '\n') j++; } else j = '\\\'"`$'.includes(d) ? saute(s, j) : j + 1; } fin(f); }
  return i + 1;
}
const OPS = [';;&', '&>>', '<<<', '<<-', ';;', ';&', '&&', '||', '|&', '&>', '>>', '>&', '<&', '>|', '<<', '((', ';', '&', '|', '<', '>', '(', ')'];
function jetons(s) {
  const T = [], att = []; let i = 0, l = 1;
  const nl = () => { T.push({ t: 'nl', l }); l++; i++;
    while (att.length) { const h = att.shift(), L = []; for (;;) { if (i >= s.length) throw new Syntaxe('texte en attente', l, true); let j = s.indexOf('\n', i); if (j < 0) j = s.length; let x = s.slice(i, j); i = j + 1; l++; if (h.tab) x = x.replace(/^\t+/, ''); if (x === h.fin) break; if (j >= s.length) throw new Syntaxe('texte en attente', l, true); L.push(x); } h.t.d = L.join('\n') + (L.length ? '\n' : ''); } };
  while (i < s.length) {
    const c = s[i]; if (c === ' ' || c === '\t' || c === '\r') { i++; continue; } if (c === '\\' && s[i + 1] === '\n') { i += 2; l++; continue; }
    if (c === '\\' && i === s.length - 1) throw new Syntaxe('suite', l, true);
    if (c === '\n') { nl(); continue; }
    if (c === '#') { while (i < s.length && s[i] !== '\n') i++; continue; }
    const fd = /^(\d)(?=[<>])/.exec(s.slice(i, i + 2)); let n = null, k = i; if (fd) { n = +fd[1]; k++; }
    const o = OPS.find(x => s.startsWith(x, k)); if (o && !(o === '((' && T.length && !/^(nl|op)$/.test(T[T.length - 1].t) && !/^(for|while|until|if|elif|then|else|do|time|!|\{)$/.test(T[T.length - 1].s))) {
      if (o === '<' && s[k + 1] === '(' && n == null) { const j = tableau(s, k + 1), w = s.slice(i, j); T.push({ t: 'w', s: w, l }); l += (w.match(/\n/g) || []).length; i = j; continue; }
      if (o === '>' && s[k + 1] === '(') throw new Syntaxe(`« ${o}(commande) » existe dans le vrai bash, mais n'est pas simulé ici : passe par un fichier`, l);
      const t = { t: 'op', s: o, l }; if (n != null) t.n = n; T.push(t); i = k + o.length;
      if (o === '((') { let p = 2, j = i; for (; j < s.length && p; j++) p += s[j] === '(' ? 1 : s[j] === ')' ? -1 : 0; if (p) throw new Syntaxe('suite', l, true); t.d = s.slice(i, j - 2); i = j; }
      continue; }
    let j = i; while (j < s.length && !' \t\r\n;&|<>()'.includes(s[j])) j = '\\\'"`$'.includes(s[j]) ? saute(s, j) : s[j] === '=' && s[j + 1] === '(' && /^[A-Za-z_]\w*\+?$/.test(s.slice(i, j)) ? tableau(s, j + 1) : j + 1;
    const w = s.slice(i, j), t = { t: 'w', s: w, l }; l += (w.match(/\n/g) || []).length; const av = T[T.length - 1]; T.push(t); i = j;
    if (av && av.t === 'op' && (av.s === '<<' || av.s === '<<-')) { t.brut = /['"\\]/.test(w); att.push({ t, fin: w.replace(/['"\\]/g, ''), tab: av.s === '<<-' }); }
  }
  if (att.length) throw new Syntaxe('texte en attente', l, true);
  return T;
}
function tableau(s, i) { let n = 0; for (let j = i; j < s.length;) { if (s[j] === '(') n++; if (s[j] === ')' && !--n) return j + 1; j = '\\\'"`$'.includes(s[j]) ? saute(s, j) : j + 1; } throw new Syntaxe('suite', 0, true); }
const memoLire = new Map();
function lire(s) {
  if (memoLire.has(s)) return memoLire.get(s);
  const T = jetons(s); let p = 0;
  const cur = () => T[p], est = (...o) => { const t = T[p]; return !!t && t.t === 'op' && o.includes(t.s); }, mot = (...m) => { const t = T[p]; return !!t && t.t === 'w' && m.includes(t.s); };
  const rate = () => { const t = T[p]; if (!t) throw new Syntaxe('erreur de syntaxe : fin de fichier prématurée', T.length ? T[T.length - 1].l : 1, true); throw new Syntaxe(`erreur de syntaxe près du symbole inattendu « ${t.t === 'nl' ? 'newline' : t.s} »`, t.l); };
  const veut = m => { if (mot(m)) return p++; rate(); }, sauts = () => { while (cur() && cur().t === 'nl') p++; };
  function liste(...fin) {
    const L = []; sauts();
    while (cur() && !mot(...fin) && !est(')', ';;', ';&', ';;&')) { const x = chaine(); if (est('&')) { x.bg = 1; p++; } else if (est(';')) p++; else if (cur() && cur().t !== 'nl' && !est(')', ';;', ';&', ';;&')) rate(); L.push(x); sauts(); if (est(';', '&')) rate(); }
    return L;
  }
  const corps = (...fin) => { const L = liste(...fin); if (!L.length) rate(); return L; };
  function chaine() { const l = cur().l, d = p, L = [[null, tube()]]; while (est('&&', '||')) { const o = cur().s; p++; sauts(); L.push([o, tube()]); } return { L, l, s: source(d, p) }; }
  const source = (a, b) => T.slice(a, b).map(t => (t.n != null ? t.n : '') + (t.t === 'nl' ? ';' : t.s + (t.s === '((' ? t.d + '))' : ''))).join(' ').replace(/ ;/g, ';').replace(/([<>]&?) (\d)\b/g, '$1$2');
  function tube() { let non = 0, tps = 0; while (mot('!', 'time')) { if (mot('!')) non ^= 1; else tps = 1; p++; } const L = [commande()]; while (est('|', '|&')) { const e = est('|&'); p++; sauts(); if (e) L[L.length - 1].r.push({ o: '>&', n: 2, w: '1' }); L.push(commande()); } return { c: L, non, tps }; }
  function redir(r) { const t = cur(); if (!t || t.t !== 'op' || !/^(&?>>?|<<?<?-?|>\||[<>]&)$/.test(t.s)) return false; p++; const w = cur(); if (!w || w.t !== 'w') rate(); p++; const x = { o: t.s, w: w.s }; if (t.n != null) x.n = t.n; if (t.s === '<<' || t.s === '<<-') { x.d = w.d; x.brut = w.brut; } r.push(x); return true; }
  function commande() {
    const t = cur(); if (!t || t.t === 'nl') rate(); const l = t.l, r = [], fini = x => { while (redir(r)); x.l = l; x.r = r; return x; };
    if (t.t === 'op') {
      if (t.s === '(') { p++; const b = corps(); if (!est(')')) rate(); p++; return fini({ t: 'sous', b }); }
      if (t.s === '((') { p++; return fini({ t: 'arit', e: t.d }); }
      if (!/[<>]/.test(t.s)) rate();
    } else switch (t.s) {
      case '{': { p++; const b = corps('}'); veut('}'); return fini({ t: 'bloc', b }); }
      case 'if': { p++; const c = []; let e = null; c.push([corps('then'), (veut('then'), corps('elif', 'else', 'fi'))]); for (;;) { if (mot('elif')) { p++; c.push([corps('then'), (veut('then'), corps('elif', 'else', 'fi'))]); } else if (mot('else')) { p++; e = corps('fi'); } else { veut('fi'); return fini({ t: 'if', c, e }); } } }
      case 'while': case 'until': { p++; const c = corps('do'); veut('do'); const b = corps('done'); veut('done'); return fini({ t: 'tant', c, b, non: t.s === 'until' }); }
      case 'for': { p++; const v = cur(); if (!v) rate(); if (v.s === '((') { p++; const e = v.d.split(';'); if (e.length !== 3) throw new Syntaxe('erreur de syntaxe : for (( début ; condition ; pas ))', l); if (est(';')) p++; sauts(); veut('do'); const b = corps('done'); veut('done'); return fini({ t: 'forc', e, b }); }
        if (v.t !== 'w') rate(); if (!/^[A-Za-z_]\w*$/.test(v.s)) throw new Syntaxe(`« ${v.s} » : n'est pas un nom de variable valable`, l); p++; let w = null; sauts(); if (mot('in')) { p++; w = []; while (cur() && cur().t === 'w') w.push(T[p++].s); if (!est(';') && !(cur() && cur().t === 'nl')) rate(); } if (est(';')) p++; sauts(); veut('do'); const b = corps('done'); veut('done'); return fini({ t: 'for', v: v.s, w, b }); }
      case 'case': { p++; const w = cur(); if (!w || w.t !== 'w') rate(); p++; sauts(); veut('in'); sauts(); const c = []; while (!mot('esac')) { if (est('(')) p++; const m = []; for (;;) { if (!cur() || cur().t !== 'w') rate(); m.push(T[p++].s); if (est('|')) p++; else break; } if (!est(')')) rate(); p++; const b = liste('esac'); c.push([m, b, est(';&', ';;&') ? cur().s : '']); if (est(';;', ';&', ';;&')) { p++; sauts(); } else if (!mot('esac')) rate(); } p++; return fini({ t: 'case', w: w.s, c }); }
      case '[[': { p++; const e = []; while (!mot(']]')) { const x = cur(); if (!x) rate(); if (x.t !== 'nl') e.push(x.t === 'op' ? { o: x.s } : x.s); if (x.t === 'op' && x.s === '((') { e.pop(); e.push({ o: '(' }, { o: '(' }); } p++; if (x.s === '=~') { let m = ''; while (cur() && !mot(']]') && !est('&&', '||')) { const y = T[p++]; m += y.s; if (cur() && !mot(']]') && !est('&&', '||') && y.t === 'w' && cur().t === 'w') m += ' '; } e.push(m); } } p++; return fini({ t: 'cond', e }); }
      case 'function': { p++; const n = cur(); if (!n || n.t !== 'w') rate(); p++; if (est('(')) { p++; if (!est(')')) rate(); p++; } sauts(); return fonction(n.s, l); }
      case 'select': throw new Syntaxe('« select » existe dans le vrai bash, mais n\'est pas simulé ici', l);
      default: if (MOTS.has(t.s)) rate();
    }
    const as = [], w = [];
    while (cur()) { if (redir(r)) continue; const x = cur(); if (x.t !== 'w') { if (x.t === 'op' && x.s === '(' && w.length === 1 && !as.length && T[p + 1] && T[p + 1].s === ')') { p += 2; sauts(); return fonction(w[0], l); } if (est('(')) rate(); break; }
      const m = !w.length && /^([A-Za-z_]\w*)(\[[^\]]*\])?(\+?)=([\s\S]*)$/.exec(x.s); if (m) as.push([m[1], m[4], m[3] ? 1 : 0, m[2] ? m[2].slice(1, -1) : null]); else w.push(x.s); p++; }
    return { t: 's', as, w, r, l };
  }
  function fonction(n, l) { const d = p, b = commande(); if (b.t === 's') rate(); return { t: 'fn', n, b, l, r: [], s: source(d, p) }; }
  const L = liste(); if (cur()) rate(); if (memoLire.size > 300) memoLire.clear(); memoLire.set(s, L); return L;
}

/* ---------- Le shell ---------- */
/* v variables, x variables exportées, ro en lecture seule, f fonctions, al alias, o options (e, u, x, pipefail, C), um umask, gr groupes de la session, a arguments, d dernier code */
function shell(st, nom, garde) {
  const u = nom && X.U(st, nom) || { n: nom || 'dimitri', gid: 1000, home: '/home/dimitri', uid: 1000, sh: '/bin/bash' };
  const PATH = u.uid === 0 ? '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' : '/usr/local/bin:/usr/bin:/bin:/usr/local/games:/usr/games';
  return Object.assign({ v: { PATH, HOME: u.home, USER: u.n, LOGNAME: u.n, SHELL: u.sh, LANG: 'fr_FR.UTF-8', TERM: 'xterm-256color', IFS: ' \t\n' }, x: { PATH: 1, HOME: 1, USER: 1, LOGNAME: 1, SHELL: 1, LANG: 1, TERM: 1 }, ro: {}, f: {}, al: {}, o: {}, um: 0o022, gr: [u.n, X.gidsLus(st, u)], id: { uid: u.uid, gid: u.gid, home: u.home, sh: u.sh }, a: [], z: 'bash', d: 0 }, garde || {});
}
const clone = o => JSON.parse(JSON.stringify(o));
/* Un programme lancé ne reçoit que les variables exportées */
const enfant = (sh, nom, a) => { const v = { IFS: ' \t\n' }; for (const n in sh.x) if (n in sh.v) v[n] = sh.v[n]; return { v, x: Object.assign({}, sh.x), ro: {}, f: {}, al: {}, o: {}, um: sh.um, gr: sh.gr, a, z: nom, d: 0 }; };
const spec = { PWD: s => s.cwd, UID: s => String(X.cur(s).uid), EUID: s => String(X.cur(s).uid), HOSTNAME: s => X.hote(s), RANDOM: () => String(Math.floor(Math.random() * 32768)), PPID: () => '1', BASH_VERSION: () => '5.2.15(1)-release', EPOCHSECONDS: s => String(Math.floor(X.now(s) / 1000)), OSTYPE: () => 'linux-gnu' };
function val(cx, n) {
  const st = cx.st, sh = st.sh;
  if (/^\d+$/.test(n)) return n === '0' ? sh.z : sh.a[n - 1];
  switch (n) { case '?': return String(sh.d); case '#': return String(sh.a.length); case '$': return String(sh.pid || 845); case '!': return sh.bg ? String(sh.bg) : ''; case '-': return 'himBHs'; case '@': case '*': return sh.a.join(' '); case 'LINENO': return String(cx.l || 1); }
  const v = Object.prototype.hasOwnProperty.call(sh.v, n) ? sh.v[n] : spec[n] ? spec[n](st) : undefined; return Array.isArray(v) ? v[0] : v;
}
function pose(cx, n, v) { const sh = cx.st.sh; if (sh.ro[n]) { dit(cx, `${n} : variable en lecture seule`); throw new Saut('ligne', 1); } sh.v[n] = v; }
const ou = cx => cx.nom === 'bash' ? 'bash: ' : `${cx.nom}: ligne ${cx.l}: `;
const dit = (cx, m) => cx.fd[2].w(ou(cx) + (X.vuRo && m.includes(E.acces) ? m.split(E.acces).join(E.ro) : m) + '\n');
X.val = val; X.pose = pose; X.shell = shell; X.enfant = enfant;

/* ---------- Développement des mots ---------- */
const ECH = { n: '\n', t: '\t', r: '\r', a: '\u0007', b: '\b', e: '\u001b', E: '\u001b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' };
const echappe = X.echappe = s => s.replace(/\\(0[0-7]{0,3}|[1-7][0-7]{0,2}|x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|[\s\S])/g, (m, c) => /^[0-7]/.test(c) ? String.fromCharCode(parseInt(c, 8) & 255) : /^[xu]./.test(c) ? String.fromCharCode(parseInt(c.slice(1), 16)) : ECH[c] != null ? ECH[c] : m);
/* {a,b} et {1..5} */
function accolades(w) {
  for (let i = 0; i < w.length;) {
    if ('\\\'"`$'.includes(w[i])) { i = saute(w, i); continue; } if (w[i] !== '{') { i++; continue; }
    let n = 0, j = i, P = [], d = i + 1; for (; j < w.length;) { const c = w[j]; if (c === '{') n++; else if (c === '}') { if (!--n) break; } else if (c === ',' && n === 1) { P.push(w.slice(d, j)); d = j + 1; } j = '\\\'"`$'.includes(c) ? saute(w, j) : j + 1; }
    if (j >= w.length) return [w]; const av = w.slice(0, i), ap = w.slice(j + 1); let L = null;
    if (P.length) { P.push(w.slice(d, j)); L = P.flatMap(accolades); }
    else { const m = /^(-?\d+|[a-zA-Z])\.\.(-?\d+|[a-zA-Z])(?:\.\.(-?\d+))?$/.exec(w.slice(d, j)); if (m) { const let_ = /[a-zA-Z]/.test(m[1]), a = let_ ? m[1].charCodeAt(0) : +m[1], b = let_ ? m[2].charCodeAt(0) : +m[2], p = Math.abs(+m[3] || 1), z = !let_ && /^-?0\d|^-?\d+\.\.-?0\d/.test(m[0]) ? Math.max(m[1].length, m[2].length) : 0; if (Math.abs(a - b) / p < 5000 && !isNaN(a + b)) { L = []; for (let x = a; a <= b ? x <= b : x >= b; x += a <= b ? p : -p) L.push(let_ ? String.fromCharCode(x) : String(x).padStart(z, '0')); } } }
    if (!L) { i++; continue; }
    const F = accolades(ap); return L.flatMap(x => F.map(y => av + x + y));
  }
  return [w];
}
/* Un motif de bash (* ? [abc]) en expression régulière */
function motif(p) {
  let r = ''; for (let i = 0; i < p.length; i++) { const c = p[i];
    if (c === '\\') { i++; r += (p[i] || '\\').replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); } else if (c === '*') r += '[\\s\\S]*'; else if (c === '?') r += '[\\s\\S]';
    else if (c === '[') { let j = i + 1; if (p[j] === '!' || p[j] === '^') j++; if (p[j] === ']') j++; while (j < p.length && p[j] !== ']') { if (p[j] === '[' && p[j + 1] === ':') { const f = p.indexOf(':]', j); if (f > 0) j = f + 1; } j++; } if (j >= p.length) { r += '\\['; continue; } r += X.crochets(p.slice(i + 1, j).replace(/^!/, '^')); i = j; }
    else r += c.replace(/[.+^${}()|\]\/]/g, '\\$&'); }
  return r;
}
const CLASSES = { alpha: 'a-zA-ZÀ-ÿ', digit: '0-9', alnum: 'a-zA-Z0-9À-ÿ', upper: 'A-ZÀ-Þ', lower: 'a-zß-ÿ', space: '\\s', blank: ' \\t', punct: '!-\\/:-@\\[-`{-~', xdigit: '0-9a-fA-F', word: '\\w', cntrl: '\\x00-\\x1f', print: ' -~À-ÿ', graph: '!-~À-ÿ' };
X.crochets = c => { const n = c[0] === '^'; if (n) c = c.slice(1); let r = ''; for (let i = 0; i < c.length; i++) { const m = /^\[:(\w+):\]/.exec(c.slice(i)); if (m && CLASSES[m[1]]) { r += CLASSES[m[1]]; i += m[0].length - 1; } else r += /[\]\[\\^]/.test(c[i]) ? '\\' + c[i] : c[i]; } return '[' + (n ? '^' : '') + r + ']'; };
X.motif = p => new RegExp('^' + motif(p) + '$');
function jokers(st, pat) {
  const abs = pat[0] === '/', P = pat.split('/').filter((x, i, a) => x || i === a.length - 1), dirs = P[P.length - 1] === ''; if (dirs) P.pop();
  let L = [abs ? '/' : '']; const clair = s => s.replace(/\\([\s\S])/g, '$1');
  P.forEach((p, i) => { const N = [], fin = i === P.length - 1, jok = /(^|[^\\])[*?[]/.test(p);
    for (const b of L) { const pre = b && !b.endsWith('/') ? b + '/' : b; if (!jok) { const c = pre + clair(p), r = X.walk(st, c, false); if (!r.err && r.ino != null) N.push(c); continue; }
      const r = X.walk(st, b || '.'); if (r.err || r.ino == null) continue; const d = st.fs[r.ino]; if (d.t !== 'd' || !X.can(st, d, 4)) continue; const re = X.motif(p);
      for (const n of Object.keys(d.k).sort(tri)) if ((n[0] !== '.' || p[0] === '.') && re.test(n)) { const c = pre + n; if (!fin || dirs) { const q = X.walk(st, c); if (q.err || q.ino == null || st.fs[q.ino].t !== 'd') continue; } N.push(c); } }
    L = N; });
  return dirs ? L.map(x => x + '/') : L;
}
const tri = X.tri = (a, b) => a.localeCompare(b, 'fr') || (a < b ? -1 : a > b ? 1 : 0);
/* Morceaux d'un mot : [texte, protégé par des guillemets, à découper]. null = séparation entre deux arguments de "$@" */
function* morceaux(cx, w, dq, brut) {
  const S = [], st = cx.st; let i = 0, lit = ''; const vide = () => { if (lit) S.push([lit, dq, false]); lit = ''; };
  if (!dq && !brut && w[0] === '~') { const m = /^~([a-z_][\w-]*)?(?=\/|$)/.exec(w); if (m) { const h = m[1] ? (X.U(st, m[1]) || {}).home : val(cx, 'HOME'); if (h != null) { S.push([h, true, false]); i = m[0].length; } } }
  while (i < w.length) {
    const c = w[i];
    if (c === '\\') { const d = w[i + 1]; if (d === '\n') { i += 2; continue; } if (dq || brut) { if (d != null && (brut ? '$`\\' : '$`"\\').includes(d)) lit += d; else lit += c + (d == null ? '' : d); } else { vide(); S.push([d == null ? '\\' : d, true, false]); } i += 2; continue; }
    if (c === "'" && !dq && !brut) { const j = saute(w, i); vide(); S.push([w.slice(i + 1, j - 1), true, false]); i = j; continue; }
    if (c === '"' && !brut && !dq) { const j = saute(w, i); vide(); const T = yield* morceaux(cx, w.slice(i + 1, j - 1), true); if (!T.length) S.push(w.slice(i + 1, j - 1) === '$@' || w.slice(i + 1, j - 1) === '${@}' ? ['', false, true] : ['', true, false]); S.push(...T); i = j; continue; }
    if (c === '$' && w[i + 1] === "'" && !dq && !brut) { const j = saute(w, i); vide(); S.push([echappe(w.slice(i + 2, j - 1)), true, false]); i = j; continue; }
    /* <(commande) : le résultat est lu comme un fichier, /dev/fd/63 */
    if (c === '<' && w[i + 1] === '(' && !dq && !brut) { const j = tableau(w, i + 1), b = tampon(); yield* sousShell(cx, function* () { yield* source(Object.assign({}, cx, { fd: Object.assign({}, cx.fd, { 1: b }) }), w.slice(i + 2, j - 1)); }); const L = cx.g.sub = cx.g.sub || [], D = X.walk(st, '/dev/fd', true, 0, true).ino, nom = String(63 - L.length); L.push(nom); X.mkfileIn(st, D, nom, 0o600, X.cur(st).uid, X.cur(st).gid, b.s); vide(); S.push(['/dev/fd/' + nom, true, false]); i = j; continue; }
    if (c === '`') { const j = saute(w, i); vide(); S.push([yield* capture(cx, w.slice(i + 1, j - 1).replace(/\\([$`\\])/g, '$1')), dq, !dq]); i = j; continue; }
    if (c === '$') {
      if (w.startsWith('$((', i)) { const j = saute(w, i); if (w.slice(j - 2, j) === '))') { vide(); S.push([String(yield* calcul(cx, w.slice(i + 3, j - 2))), dq, !dq]); i = j; continue; } }
      if (w[i + 1] === '(') { const j = saute(w, i); vide(); S.push([yield* capture(cx, w.slice(i + 2, j - 1)), dq, !dq]); i = j; continue; }
      if (w[i + 1] === '{') { const j = saute(w, i); vide(); S.push(...(yield* parametre(cx, w.slice(i + 2, j - 1), dq))); i = j; continue; }
      const m = /^\$([A-Za-z_]\w*|[0-9@*#?$!-])/.exec(w.slice(i)); if (m) { vide(); i += m[0].length; if (m[1] === '@' || m[1] === '*') { S.push(...tous(cx, st.sh.a, m[1], dq)); continue; } const v = val(cx, m[1]); if (v == null && st.sh.o.u) { dit(cx, `${m[1]} : variable sans liaison`); throw new Saut('exit', 1); } S.push([v == null ? '' : v, dq, !dq]); continue; }
    }
    lit += c; i++;
  }
  vide(); return S;
}
const tous = (cx, A, q, dq) => { if (dq && q === '*') return [[A.join((val(cx, 'IFS') || ' ')[0]), true, false]]; const S = []; A.forEach((x, i) => { if (i) S.push(null); S.push([x, dq, !dq]); }); return S; };
/* L'intérieur de ${…} */
function* parametre(cx, e, dq) {
  const st = cx.st, sh = st.sh, un = v => [[v == null ? '' : String(v), dq, !dq]], mauvais = () => { dit(cx, `\${${e}} : mauvaise substitution`); throw new Saut('ligne', 1); };
  let m = /^(#|!)?([A-Za-z_]\w*|\d+|[@*#?$!-])(\[([^\]]*)\])?([\s\S]*)$/.exec(e); if (e === '#') return un(sh.a.length); if (!m) mauvais();
  let [, pre, n, , idx, r] = m; const tab = idx === '@' || idx === '*' ? idx : n === '@' || n === '*' ? n : null, A = () => n === '@' || n === '*' ? sh.a : [].concat(sh.v[n] == null ? [] : sh.v[n]).filter(x => x != null);
  if (pre === '#') return un(tab ? A().length : [...String((idx != null ? A()[yield* calcul(cx, idx)] : val(cx, n)) || '')].length);
  if (pre === '!') { if (tab) return tous(cx, [].concat(sh.v[n] == null ? [] : sh.v[n]).map((x, i) => x == null ? null : String(i)).filter(x => x != null), tab, dq); n = val(cx, n); if (!n) mauvais(); return un(val(cx, n)); }
  let v = idx != null && !tab ? (L => { const i = L.i; return L[i < 0 ? L.length + i : i]; })(Object.assign((Array.isArray(sh.v[n]) ? sh.v[n] : [sh.v[n]]).slice(), { i: yield* calcul(cx, idx) })) : tab ? null : val(cx, n);
  if (!r) { if (tab) return tous(cx, A(), tab, dq); if (v == null && sh.o.u) { dit(cx, `${n} : variable sans liaison`); throw new Saut('exit', 1); } return un(v); }
  const seul = function* (w) { return (yield* morceaux(cx, w, dq)).map(x => x ? x[0] : ' ').join(''); }, pat = function* (w) { return (yield* morceaux(cx, w, false)).map(x => x ? x[1] ? x[0].replace(/[\\*?[\]]/g, '\\$&') : x[0] : ' ').join(''); };
  const tout = f => tab ? tous(cx, A().map(f), tab, dq) : un(f(v == null ? '' : String(v)));
  if ((m = /^(:?)([-=?+])([\s\S]*)$/.exec(r))) { const abs = tab ? !A().length : v == null || (m[1] && v === ''), mm = m; if (mm[2] === '+') return abs ? un('') : yield* morceaux(cx, mm[3], dq); if (!abs) return tab ? tous(cx, A(), tab, dq) : un(v); if (mm[2] === '-') return yield* morceaux(cx, mm[3], dq); const t = yield* seul(mm[3]); if (mm[2] === '=') { pose(cx, n, t); return un(t); } dit(cx, `${n} : ${t || 'paramètre vide ou non défini'}`); throw new Saut('exit', 1); }
  if ((m = /^(##?|%%?)([\s\S]*)$/.exec(r))) { const p = motif(yield* pat(m[2])), o = m[1]; return tout(x => { if (o[0] === '#') { const re = new RegExp('^' + p + '$'); if (o === '#') { for (let i = 0; i <= x.length; i++) if (re.test(x.slice(0, i))) return x.slice(i); } else for (let i = x.length; i >= 0; i--) if (re.test(x.slice(0, i))) return x.slice(i); return x; } const re = new RegExp('^' + p + '$'); if (o === '%') { for (let i = x.length; i >= 0; i--) if (re.test(x.slice(i))) return x.slice(0, i); } else for (let i = 0; i <= x.length; i++) if (re.test(x.slice(i))) return x.slice(0, i); return x; }); }
  if (r[0] === '/') { let q = r.slice(1), g = ''; const t = q[0]; if (t === '/') { g = 'g'; q = q.slice(1); } else if (t === '#' || t === '%') q = q.slice(1); let j = 0; while (j < q.length && q[j] !== '/') j = '\\\'"`$'.includes(q[j]) ? saute(q, j) : j + 1; const p = motif(yield* pat(q.slice(0, j))), par = yield* seul(q.slice(j + 1)); return tout(x => p ? x.replace(new RegExp((t === '#' ? '^' : '') + p + (t === '%' ? '$' : ''), g), () => par) : x); }
  if ((m = /^(\^\^?|,,?)$/.exec(r))) { const o = m[1], f = o[0] === '^' ? s => s.toUpperCase() : s => s.toLowerCase(); return tout(x => o.length > 1 ? f(x) : f(x.slice(0, 1)) + x.slice(1)); }
  if (r[0] === ':') { const [a, b] = r.slice(1).split(':'), d = yield* calcul(cx, a), l = b == null ? null : yield* calcul(cx, b); if (tab) { const T = n === '@' || n === '*' ? [sh.z, ...sh.a] : A(); return tous(cx, l == null ? T.slice(d) : T.slice(d, d + l), tab, dq); } const s = v == null ? '' : String(v), k = d < 0 ? Math.max(0, s.length + d) : d; return un(l == null ? s.slice(k) : l < 0 ? s.slice(k, l) : s.substr(k, l)); }
  mauvais();
}
function* capture(cx, src) { const b = tampon(); yield* sousShell(cx, function* () { const c = Object.assign({}, cx, { fd: Object.assign({}, cx.fd, { 1: b }) }); if (/^\s*<\s*\S+\s*$/.test(src)) src = 'cat ' + src; yield* source(c, src); }); return b.s.replace(/\n+$/, ''); }
/* Un mot en un seul texte (affectation, redirection, case) */
function* un(cx, w) { return (yield* morceaux(cx, w, false)).map(x => x ? x[0] : ' ').join(''); }
function* unMotif(cx, w) { return (yield* morceaux(cx, w, false)).map(x => x ? x[1] ? x[0].replace(/[\\*?[\]]/g, '\\$&') : x[0] : ' ').join(''); }
/* Les arguments d'une commande : accolades, variables, découpage, jokers */
function* mots(cx, W) {
  const R = [];
  for (const w0 of W) {
    if (/^[\w\/.:,@%+=-]*$/.test(w0)) { R.push(w0); continue; }
    for (const w of accolades(w0)) {
      const S = yield* morceaux(cx, w, false), F = []; let f = null; const ifs = val(cx, 'IFS'), I = ifs == null ? ' \t\n' : ifs, plein = () => f || (f = { t: '', p: '', j: false }), pousse = () => { if (f) F.push(f); f = null; };
      for (const s of S) { if (!s) { pousse(); f = { t: '', p: '', j: false }; continue; } const [t, q, d] = s;
        if (d) { for (let i = 0; i < t.length; i++) { const c = t[i]; if (I.includes(c)) { if (!/\s/.test(c)) plein(); pousse(); } else { plein(); f.t += c; f.p += c; if ('*?['.includes(c)) f.j = true; } } }
        else { plein(); f.t += t; if (q) f.p += t.replace(/[\\*?[\]]/g, '\\$&'); else { f.p += t; if (/[*?[]/.test(t)) f.j = true; } } }
      pousse();
      for (const x of F) { const L = x.j ? jokers(cx.st, x.p) : []; if (L.length) R.push(...L); else if (!x.j || !cx.st.sh.o.nullglob) R.push(x.t); }
    }
  }
  return R;
}
Object.assign(X, { un, mots });

/* ---------- Calcul : $(( )), (( )), let ---------- */
function* calcul(cx, e0) {
  const e = /[$`"]/.test(e0) ? (yield* morceaux(cx, e0.replace(/"/g, ''), true)).map(x => x ? x[0] : ' ').join('') : e0;
  const T = e.match(/\d+#\w+|0[xX][0-9a-fA-F]+|\d+|[A-Za-z_]\w*|\*\*=?|<<=?|>>=?|\+\+|--|&&|\|\||[-+*\/%&|^<>=!]=|[-+*\/%&|^<>=!~?:(),\[\]]|\S/g) || []; let p = 0, sec = 0;
  const err = m => { dit(cx, `${e.trim()} : ${m}`); throw new Saut('ligne', 1); };
  const nb = (s, n = 0) => { s = String(s == null ? '' : s).trim(); if (!s) return 0; if (/^-?\d+$/.test(s)) { if (/^-?0\d/.test(s)) { if (/[89]/.test(s)) err(`valeur trop grande pour la base (le symbole erroné est « ${s} »)`); return parseInt(s, 8); } return +s; } if (/^0x/i.test(s)) return parseInt(s, 16); const m = /^(\d+)#(\w+)$/.exec(s); if (m) return parseInt(m[2], +m[1]); if (/^[A-Za-z_]\w*$/.test(s) && n < 20) return nb(val(cx, s), n + 1); if (n) { const [a, b] = [T.splice(0), p]; T.push(...(s.match(/\d+|[A-Za-z_]\w*|\*\*|[-+*\/%()]/g) || [])); p = 0; const r = seq(); T.splice(0); T.push(...a); p = b; return r; } err(`erreur de syntaxe : opérande attendu (le symbole erroné est « ${s} »)`); };
  const B = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  const op = { '|': (a, b) => a | b, '^': (a, b) => a ^ b, '&': (a, b) => a & b, '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b), '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '<<': (a, b) => a * 2 ** b, '>>': (a, b) => Math.floor(a / 2 ** b), '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '**': (a, b) => a ** b,
    '/': (a, b) => { if (!b && !sec) err('division par 0 (le symbole erroné est « 0 »)'); return b ? Math.trunc(a / b) : 0; }, '%': (a, b) => { if (!b && !sec) err('division par 0 (le symbole erroné est « 0 »)'); return b ? a % b : 0; } };
  const range = (n, i, v) => { if (sec) return v; if (i == null) pose(cx, n, String(v)); else { const a = [].concat(cx.st.sh.v[n] == null ? [] : cx.st.sh.v[n]); a[i] = String(v); pose(cx, n, a); } return v; };
  const seq = () => { let v = aff(); while (T[p] === ',') { p++; v = aff(); } return v; };
  function aff() {
    if (/^[A-Za-z_]\w*$/.test(T[p] || '')) { const n = T[p], q = p; p++; let i = null; if (T[p] === '[') { p++; i = seq(); p++; } const o = T[p]; if (o === '=' || /^(\*\*|<<|>>|[-+*\/%&|^])=$/.test(o || '')) { p++; const lu = i == null ? nb(n) : nb(([].concat(cx.st.sh.v[n] || []))[i]), v = aff(); return range(n, i, o === '=' ? v : op[o.slice(0, -1)](lu, v)); } p = q; }
    const c = bin(0); if (T[p] !== '?') return c; p++; if (!c) sec++; const a = aff(); if (!c) sec--; if (T[p++] !== ':') err('« : » attendu pour une expression conditionnelle'); if (c) sec++; const b = aff(); if (c) sec--; return c ? a : b;
  }
  function bin(k) { if (k === B.length) return pui(); let a = bin(k + 1); while (B[k].includes(T[p])) { const o = T[p++]; if (o === '||' || o === '&&') { const s = o === '||' ? !!a : !a; if (s) sec++; const b = bin(k + 1); if (s) sec--; a = o === '||' ? +(!!a || !!b) : +(!!a && !!b); } else a = op[o](a, bin(k + 1)); } return a; }
  function pui() { const a = una(); if (T[p] === '**') { p++; return a ** pui(); } return a; }
  function una() {
    const t = T[p++]; if (t === '-') return -una(); if (t === '+') return una(); if (t === '!') return +!una(); if (t === '~') return ~una(); if (t === '(') { const v = seq(); if (T[p++] !== ')') err('« ) » manquante'); return v; }
    if (t === '++' || t === '--') { const n = T[p++]; return range(n, null, nb(n) + (t === '++' ? 1 : -1)); }
    if (t == null) err('erreur de syntaxe : opérande attendu'); if (/^[A-Za-z_]/.test(t)) { let i = null; if (T[p] === '[') { p++; i = seq(); p++; } const v = i == null ? nb(val(cx, t), 1) : nb(([].concat(cx.st.sh.v[t] || []))[i], 1); if (T[p] === '++' || T[p] === '--') range(t, i, v + (T[p++] === '++' ? 1 : -1)); return v; }
    return nb(t);
  }
  if (!T.length) return 0; const v = seq(); if (p < T.length) err(`erreur de syntaxe dans l'expression (le symbole erroné est « ${T.slice(p).join(' ')} »)`); return v;
}
X.calcul = calcul;

/* ---------- Tests : [ ], test, [[ ]] ---------- */
const FIC = { e: () => true, f: n => n.t === 'f', d: n => n.t === 'd', s: n => X.sizeOf(n) > 0, r: (n, s) => X.can(s, n, 4), w: (n, s) => X.can(s, n, 2), x: (n, s) => X.can(s, n, 1), b: n => n.t === 'b', c: n => n.t === 'c', u: n => !!(n.m & 0o4000), g: n => !!(n.m & 0o2000), k: n => !!(n.m & 0o1000), O: (n, s) => n.u === X.cur(s).uid, G: (n, s) => n.g === X.cur(s).gid };
function testUn(cx, o, a) {
  const st = cx.st; if (o === '-z') return a === ''; if (o === '-n') return a !== ''; if (o === '-v') return val(cx, a) != null; if (o === '-t') { const f = cx.fd[a]; return !!f && (!!f.tty || f === cx.g.tty); } if (o === '-o') return !!st.sh.o[a];
  if (o === '-L' || o === '-h') { const r = X.walk(st, a, false); return !r.err && r.ino != null && st.fs[r.ino].t === 'l'; }
  const f = FIC[o[1]]; if (!f || o.length !== 2) return null; const r = X.walk(st, a); return !r.err && r.ino != null && !!f(st.fs[r.ino], st);
}
function testDeux(cx, a, o, b, dbl) {
  if (/^-(eq|ne|lt|le|gt|ge)$/.test(o)) { for (const x of [a, b]) if (!/^\s*[-+]?\d+\s*$/.test(x)) throw { test: `${x} : nombre entier attendu comme expression` }; const x = +a, y = +b; return { eq: x === y, ne: x !== y, lt: x < y, le: x <= y, gt: x > y, ge: x >= y }[o.slice(1)]; }
  if (o === '=' || o === '==') return dbl ? X.motif(b).test(a) : a === b; if (o === '!=') return dbl ? !X.motif(b).test(a) : a !== b; if (o === '<') return a < b; if (o === '>') return a > b;
  if (o === '-nt' || o === '-ot' || o === '-ef') { const n = p => { const r = X.walk(cx.st, p); return r.err || r.ino == null ? null : r.ino; }, x = n(a), y = n(b), F = cx.st.fs; if (o === '-ef') return x != null && x === y; const [i, j] = o === '-nt' ? [x, y] : [y, x]; return i != null && (j == null || F[i].mt > F[j].mt); }
  return null;
}
const DEUX = /^(=|==|!=|<|>|-eq|-ne|-lt|-le|-gt|-ge|-nt|-ot|-ef)$/;
function test(io) {
  const a = io.a.slice(), nom = io.n; if (nom === '[') { if (a.pop() !== ']') { io.dit('[ : « ] » manquant'); return 2; } } let p = 0;
  const prim = () => { const t = a[p]; if (t === '!') { p++; return !prim(); } if (t === '(' && a.includes(')', p)) { p++; const v = ou_(); if (a[p++] !== ')') throw { test: '« ) » attendu' }; return v; }
    if (a[p + 1] != null && DEUX.test(a[p + 1]) && a[p + 2] != null) { const v = testDeux(io.cx, t, a[p + 1], a[p + 2]); p += 3; return v; }
    if (/^-[a-zA-Z]$/.test(t || '') && a[p + 1] != null) { const v = testUn(io.cx, t, a[p + 1]); if (v == null) throw { test: `${t} : opérateur unaire attendu` }; p += 2; return v; }
    if (a[p + 1] != null && DEUX.test(t || '')) throw { test: `${t} : opérateur unaire attendu` };
    p++; return !!t; };
  const et = () => { let v = prim(); while (a[p] === '-a') { p++; const w = prim(); v = v && w; } return v; }, ou_ = () => { let v = et(); while (a[p] === '-o') { p++; const w = et(); v = v || w; } return v; };
  if (!a.length) return 1; try { const v = ou_(); if (p < a.length) throw { test: a.length > 3 ? 'trop d\'arguments' : `${a[1]} : opérateur binaire attendu` }; return v ? 0 : 1; } catch (e) { if (!e.test) throw e; io.dit(`${nom} : ${e.test}`); return 2; }
}
function* testDouble(cx, e) {
  let p = 0; const M = function* (w) { return yield* un(cx, w); };
  function* prim() { const t = e[p]; if (t === '!') { p++; return !(yield* prim()); } if (t && t.o === '(') { p++; const v = yield* ou_(); p++; return v; }
    const o = e[p + 1] && e[p + 1].o || e[p + 1];
    if (typeof t === 'string' && typeof o === 'string' && (DEUX.test(o) || o === '=~') && e[p + 2] != null) { p += 3; const a = yield* M(t), w = e[p - 1];
      if (o === '=~') { const S = yield* morceaux(cx, w, false), src = X.ere(S.map(x => x[1] ? x[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : x[0]).join('')); let m; try { m = new RegExp(src).exec(a); } catch (x) { throw { test: 'expression régulière incorrecte' }; } cx.st.sh.v.BASH_REMATCH = m ? [...m].map(x => x || '') : []; return !!m; }
      if (/^-(eq|ne|lt|le|gt|ge)$/.test(o)) return testDeux(cx, String(yield* calcul(cx, a)), o, String(yield* calcul(cx, yield* M(w)))); return testDeux(cx, a, o, /^[!=]/.test(o) ? yield* unMotif(cx, w) : yield* M(w), true); }
    if (/^-[a-zA-Z]$/.test(t) && typeof e[p + 1] === 'string') { p += 2; const v = testUn(cx, t, yield* M(e[p - 1])); if (v == null) throw { test: `opérateur conditionnel inconnu : ${t}` }; return v; }
    p++; return (yield* M(t)) !== ''; }
  function* et() { let v = yield* prim(); while (e[p] && e[p].o === '&&') { p++; const w = yield* prim(); v = v && w; } return v; }
  function* ou_() { let v = yield* et(); while (e[p] && e[p].o === '||') { p++; const w = yield* et(); v = v || w; } return v; }
  try { return (yield* ou_()) ? 0 : 1; } catch (x) { if (!x.test) throw x; dit(cx, `[[ : ${x.test}`); return 2; }
}

/* ---------- Exécution ---------- */
const tampon = X.tampon = ecran => ({ s: '', w(t) { this.s += t; if (this.s.length > 4e6) { if (!ecran) throw new Saut('exit', 1); this.s = this.s.slice(0, 2e4) + '\n'; throw Object.assign(new Saut('arret', 130), { m: 'après 4 millions de caractères produits' }); } } }), RIEN = { w() { } }, ferme = { w() { } };
const texteEntree = s => ({ s, i: 0, tty: false });
function compteur(cx) { if (++cx.g.n > MAXI) { cx.g.n = 0; cx.g.stop = true; throw new Saut('arret', 130); } }
function* joue(cx, L) { let r = 0; for (const x of L) try { r = x.bg ? yield* fond(cx, x) : yield* chaine(cx, x); } catch (e) { if (!cx.script || !(e instanceof Saut) || e.q !== 'ligne') throw e; r = st_(cx, e.n); } return r; }
const st_ = (cx, n) => cx.st.sh.d = n;   /* dans un script, une erreur de calcul n'arrête que sa commande */
function* chaine(cx, x) {
  let r = 0; for (let i = 0; i < x.L.length; i++) { const [o, t] = x.L[i]; if (o === '&&' && r || o === '||' && !r) continue; const c = i < x.L.length - 1 || t.non; if (c) cx.cond++; try { r = yield* tube(cx, t); } finally { if (c) cx.cond--; } cx.st.sh.d = r; if (r && !cx.cond && cx.st.sh.o.e && i === x.L.length - 1 && !t.non) throw new Saut('exit', r); }
  return r;
}
function* tube(cx, t) {
  let r = 0; const t0 = cx.st.dec;
  if (t.c.length === 1) { r = yield* une(cx, t.c[0]); cx.st.sh.v.PIPESTATUS = [String(r)]; }
  else { let ent = cx.fd[0]; const C = []; for (let i = 0; i < t.c.length; i++) { const der = i === t.c.length - 1, b = der ? null : tampon(), c = Object.assign({}, cx, { fd: Object.assign({}, cx.fd, { 0: ent }, b ? { 1: b } : {}), tube: true }); C.push(yield* sousShell(cx, function* () { cx.st.sh.d = yield* une(c, t.c[i]); })); if (b) ent = texteEntree(b.s); }
    r = cx.st.sh.o.pipefail ? C.filter(Boolean).pop() || 0 : C[C.length - 1]; cx.st.sh.v.PIPESTATUS = C.map(String); }
  if (t.tps) { const s = cx.st.dec - t0; cx.fd[2].w(`\nreal\t${Math.floor(s / 60)}m${(s % 60).toFixed(3).replace('.', ',')}s\nuser\t0m0,001s\nsys\t0m0,002s\n`); }
  return t.non ? +!r : r;
}
/* Un sous-shell : ce qu'il change (variables, dossier) disparaît avec lui */
function* sousShell(cx, f) { const st = cx.st, sh = st.sh, cwd = st.cwd, us = st.user; st.sh = clone(sh); let r; try { yield* f(); r = st.sh.d; } catch (e) { if (!(e instanceof Saut) || e.q === 'arret' || e.q === 'coupe') throw e; r = e.n; } finally { st.sh = sh; st.cwd = cwd; st.user = us; } sh.d = r; return r; }
/* Commande de fond : elle est jouée tout de suite, et reste dans la liste des processus pendant la durée de ses « sleep » */
function* fond(cx, x) {
  if ((cx.g.taches = (cx.g.taches || 0) + 1) > 50) { cx.g.motif = 'après 50 tâches de fond lancées par la même commande'; throw new Saut('arret', 130); }
  const st = cx.st, dec = st.dec, pid = ++st.nextPid, sh = st.sh, u = X.cur(st).uid; let r = 0;
  const p = { pid, pp: sh.pid || 845, u, c: x.s, tty: 'pts/0' }; st.procs.push(p); const j = { n: Math.max(0, ...st.jobs.map(q => q.n)) + 1, pid, c: x.s };
  if (!cx.tube && cx.nom === 'bash') cx.fd[2].w(`[${j.n}] ${pid}\n`);
  try { r = yield* sousShell(cx, function* () { cx.st.sh.pid = pid; cx.st.sh.d = yield* chaine(Object.assign({}, cx, { fd: Object.assign({}, cx.fd, { 0: texteEntree('') }), fond: pid }), x); }); } finally { const s = st.dec - dec; st.dec = dec; if (st.procs.includes(p)) { j.fin = X.now(st) + s * 1000; j.r = r; st.jobs.push(j); } }
  sh.bg = pid; return 0;
}
function recolte(st, dire) { const t = X.now(st); st.jobs = st.jobs.filter(j => { const v = st.procs.some(p => p.pid === j.pid); if (v && j.fin > t) return true; st.procs = st.procs.filter(p => p.pid !== j.pid); X.orphelins(st, j.pid); if (dire) dire(`[${j.n}]+  ${v ? j.r ? 'Termine ' + j.r : 'Fini' : 'Complété'}                 ${j.c}`); return false; }); }
X.recolte = recolte; X.orphelins = (st, pid) => st.procs.forEach(q => { if (q.pp === pid) { q.pp = 1; st.seen['orphelin:' + q.pid] = true; } });

const DEF = { '<': 0, '<<': 0, '<<-': 0, '<<<': 0, '<&': 0 };
/* Prépare les redirections. Rend le nouveau contexte, ou null si un fichier ne s'ouvre pas. */
function* redirige(cx, R) {
  if (!R || !R.length) return cx; const st = cx.st, fd = Object.assign({}, cx.fd), c = Object.assign({}, cx, { fd });
  for (const r of R) { const o = r.o, n = r.n != null ? r.n : o in DEF ? DEF[o] : 1;
    if (o === '<<' || o === '<<-') { fd[n] = texteEntree(r.brut ? r.d : (yield* morceaux(cx, r.d, false, true)).map(x => x ? x[0] : ' ').join('')); continue; }
    const L = o === '<<<' ? [yield* un(cx, r.w)] : yield* mots(cx, [r.w]); if (L.length !== 1) { dit(cx, `${r.w} : redirection ambiguë`); return null; } const f = L[0];
    if (o === '<<<') { fd[n] = texteEntree(f + '\n'); continue; }
    if (o === '>&' || o === '<&') { if (f === '-') { fd[n] = ferme; continue; } if (/^\d$/.test(f)) { if (!fd[f]) { dit(cx, `${f} : mauvais descripteur de fichier`); return null; } fd[n] = fd[f]; continue; } }
    if (o === '<') { const x = X.lit(st, f); if (x.err && x.err !== E.isdir) { dit(cx, `${f}: ${x.err}`); if (x.err === E.acces) st.seen['denied:' + X.absPath(st, f)] = st.user; return null; } fd[n] = Object.assign(texteEntree(x.d || ''), { f }); continue; }
    const aj = o.includes('>>'), av = X.walk(st, f); if (o === '>' && st.sh.o.C && !av.err && av.ino != null && st.fs[av.ino].t === 'f') { dit(cx, `${f}: impossible d'écraser le fichier existant`); return null; }
    const er = X.ecrit(st, f, '', aj); if (er) { dit(cx, `${f}: ${er}`); if (er === E.acces) st.seen['redir-refus:' + (X.absPath(st, f) || f)] = st.user; return null; }
    st.seen['redir:' + X.absPath(st, f)] = true; const i = X.walk(st, f).ino, N = st.fs[i], s = !N || N.t !== 'f' ? RIEN : { i, w(t) { if (t && st.dsk && st.dsk.serre && X.plein(st, f, X.octets(t))) { if (!s.ko) dit(cx, `erreur d'écriture : ${E.nospc}`); s.ko = 1; return; } N.d += t; if (N.d[0] === '\u0000') Object.assign(N, X.deflux(N.d)); N.mt = X.now(st); } };
    if (o[0] === '&' || o === '>&') fd[1] = fd[2] = s; else fd[n] = s; }
  return c;
}
function* une(cx, c) {
  compteur(cx); if (c.l) cx.l = cx.l0 ? cx.l0 + c.l : c.l; const st = cx.st;
  if (c.t === 's') return yield* simple(cx, c);
  if (c.t === 'fn') { st.sh.f[c.n] = { b: c.b, s: c.s }; return 0; }
  const x = yield* redirige(cx, c.r); if (!x) return 1; const cond = function* (L) { cx.cond++; x.cond = cx.cond; try { return yield* joue(x, L); } finally { cx.cond--; x.cond = cx.cond; } };
  const tour = function* (b) { try { r = yield* joue(x, b); } catch (e) { if (!(e instanceof Saut) || e.q !== 'break' && e.q !== 'continue') throw e; r = 0; if (--e.n > 0) throw e; return e.q === 'break'; } return false; }; let r = 0;
  switch (c.t) {
    case 'bloc': return yield* joue(x, c.b);
    case 'sous': return yield* sousShell(cx, function* () { st.sh.d = yield* joue(x, c.b); });
    case 'arit': return +!(yield* calcul(x, c.e));
    case 'cond': return yield* testDouble(x, c.e);
    case 'if': for (const [q, b] of c.c) if (!(yield* cond(q))) return yield* joue(x, b); return c.e ? yield* joue(x, c.e) : 0;
    case 'tant': for (;;) { compteur(cx); const v = yield* cond(c.c); if (c.non ? !v : v) break; if (yield* tour(c.b)) break; } return r;
    case 'for': { const L = c.w ? yield* mots(x, c.w) : st.sh.a.slice(); for (const v of L) { compteur(cx); pose(x, c.v, v); if (yield* tour(c.b)) break; } return r; }
    case 'forc': yield* calcul(x, c.e[0]); while (!c.e[1].trim() || (yield* calcul(x, c.e[1]))) { compteur(cx); if (yield* tour(c.b)) break; yield* calcul(x, c.e[2]); } return r;
    case 'case': { const v = yield* un(x, c.w); let suit = false; for (const [M, b, s] of c.c) { let ok = suit; for (const m of M) if (!ok) ok = X.motif(yield* unMotif(x, m)).test(v); if (!ok) continue; r = b.length ? yield* joue(x, b) : 0; if (!s) return r; suit = s === ';&'; } return r; }
  }
}
/* Dans une affectation, ~ compte aussi après « : » (PATH=$PATH:~/bin) */
const tildes = w => /['"]/.test(w) ? w : w.replace(/(^|[:=])~(?=[\/:]|$)/g, '$1"$HOME"');
function* affecte(cx, [n, w, aj, idx]) {
  const sh = cx.st.sh; if (/^\(/.test(w)) { const L = yield* mots(cx, jetons(w.slice(1, -1)).filter(t => t.t === 'w').map(t => t.s)); pose(cx, n, aj ? [].concat(sh.v[n] == null ? [] : sh.v[n], L) : L); return; }
  let v = yield* un(cx, tildes(w)); if (idx != null) { const A = [].concat(sh.v[n] == null ? [] : sh.v[n]), i = yield* calcul(cx, idx); for (let k = A.length; k < i; k++) A[k] = null; A[i] = aj ? (A[i] || '') + v : v; pose(cx, n, A); return; }
  if (aj) v = sh.ent && sh.ent[n] ? String((+val(cx, n) || 0) + (yield* calcul(cx, v))) : (val(cx, n) || '') + v; else if (sh.ent && sh.ent[n]) v = String(yield* calcul(cx, v)); pose(cx, n, v);
}
function* simple(cx, c) {
  const st = cx.st; let W = c.w, r = 0;
  if (!cx.script && W.length && st.sh.al[W[0]] != null && !c.al) { const vu = c.vu || []; if (!vu.includes(W[0])) { const src = st.sh.al[W[0]]; let T; try { T = jetons(src); } catch (e) { T = []; } if (T.length && T.every(t => t.t === 'w')) return yield* simple(cx, Object.assign({}, c, { w: [...T.map(t => t.s), ...W.slice(1)], vu: [...vu, W[0]] })); return yield* source(cx, src + ' ' + W.slice(1).join(' '), true); } }
  let a; if (/^(export|declare|typeset|local|readonly)$/.test(W[0])) { a = []; for (const w of W) if (/^[A-Za-z_]\w*\+?=(?!\()/.test(w)) a.push(yield* un(cx, tildes(w))); else a.push(...yield* mots(cx, [w])); } else a = yield* mots(cx, W);
  if (!a.length) { const x = yield* redirige(cx, c.r); if (!x) return 1; const capt = c.as.some(q => /\$\(|`/.test(q[1])); st.sh.d = 0; for (const q of c.as) yield* affecte(cx, q); r = capt ? st.sh.d : 0; if (st.sh.o.x) for (const q of c.as) cx.fd[2].w(`+ ${q[0]}=${val(cx, q[0])}\n`); return r; }
  if (st.sh.o.x) cx.fd[2].w('+ ' + a.map(q => /^[\w\/.:,@%+=-]+$/.test(q) ? q : "'" + q.replace(/'/g, "'\\''") + "'").join(' ') + '\n');
  const x = yield* redirige(cx, c.r); if (!x) return 1; if (a[0] === 'exec' && a.length === 1) { cx.fd = x.fd; return 0; }
  if (!c.as.length) return yield* appelle(x, a);
  const sh = st.sh, av = c.as.map(q => [q[0], sh.v[q[0]], sh.x[q[0]]]); for (const q of c.as) { yield* affecte(x, q); sh.x[q[0]] = 1; }
  try { return yield* appelle(x, a); } finally { for (const [n, v, e] of av) { if (v === undefined) delete sh.v[n]; else sh.v[n] = v; if (!e) delete sh.x[n]; } }
}
/* Cherche un programme dans le PATH. Rend { p, ino } ; refus : trouvé mais sans droit x */
function trouve(st, n, chemin) {
  if (n.includes('/')) { const r = X.walk(st, n); return r.err || r.ino == null ? { err: r.err || E.noent } : { p: n, ino: r.ino }; }
  let refus = null; for (const d of (chemin != null ? chemin : String(st.sh.v.PATH || '')).split(':')) { const p = (d || '.').replace(/\/$/, '') + '/' + n, r = X.walk(st, p); if (r.err || r.ino == null) continue; const f = st.fs[r.ino]; if (f.t !== 'f') continue; if (X.can(st, f, 1)) return { p, ino: r.ino }; refus = refus || { p, refus: true }; }
  return refus;
}
X.trouve = trouve;
/* io, ce que reçoit une commande : st, cx, a (arguments), n (son nom), out(texte), err(message : « nom : message »), dit (message précédé du script et de la ligne),
   ent (l'entrée : { s, i } ou le clavier { tty }), entree() lit tout, ligne() lit une ligne (null : plus rien) */
/* Un refus dû à un disque monté en lecture seule a son propre message */
const ro = m => X.vuRo && String(m).includes(E.acces) ? String(m).split(E.acces).join(E.ro) : m;
function faitIo(cx, n, a) {
  X.vuRo = false;
  const st = cx.st, io = { st, cx, n, a, sh: st.sh, out: s => { if (s) cx.fd[1].w(s); }, err: m => { cx.fd[2].w(`${n}: ${ro(m)}\n`); return 1; }, brut: m => { cx.fd[2].w(ro(m) + '\n'); return 1; }, dit: m => { dit(cx, m); return 1; }, ent: cx.fd[0], tty: cx.fd[1] === cx.g.tty,
    *ligne(q) { const e = cx.fd[0]; if (!e || e.w) return null; if (e.tty) { if (cx.fond) return null; const l = yield Object.assign({ prompt: '' }, q); return l; } if (e.i >= e.s.length) return null; let j = e.s.indexOf('\n', e.i); io.sansFin = j < 0; if (j < 0) j = e.s.length; const l = e.s.slice(e.i, j); e.i = j + 1; return l; },
    /* le mot de passe se tape toujours au clavier, même quand l'entrée vient d'un tube */
    *clavier(q) { return cx.fond ? null : yield Object.assign({ prompt: '' }, q); },
    *entree() { const e = cx.fd[0]; if (!e || e.w) return ''; if (!e.tty) { const s = e.s.slice(e.i); e.i = e.s.length; return s; } let s = ''; for (;;) { const l = yield* io.ligne(); if (l == null) return s; s += l + '\n'; } },
    lance: (b, o) => appelle(Object.assign({}, cx, o), b, { prog: true }), lance2: (b, p, o) => appelle(Object.assign({}, cx, o), p ? [b[0], ...b.slice(1)] : b, { prog: true }) };
  return io;
}
function* appelle(cx, a, o) {
  const st = cx.st, n = a[0], sh = st.sh, opt = o || {}; cx.g.der = n;
  if (!opt.prog && sh.f[n]) { const av = sh.a, loc = sh.loc, fn = sh.v.FUNCNAME; sh.v.FUNCNAME = n; sh.a = a.slice(1); sh.loc = {}; if ((cx.g.prof = (cx.g.prof || 0) + 1) > 150) { cx.g.prof = 0; dit(cx, `${n} : trop d'appels imbriqués (la fonction s'appelle elle-même sans fin ?)`); throw new Saut('ligne', 1); }
    try { return yield* une(cx, sh.f[n].b); } catch (e) { if (e instanceof Saut && e.q === 'return') return e.n; throw e; } finally { cx.g.prof--; const s = st.sh; for (const k in s.loc) if (s.loc[k] == null) delete s.v[k]; else s.v[k] = s.loc[k]; s.a = av; s.loc = loc; if (fn == null) delete s.v.FUNCNAME; else s.v.FUNCNAME = fn; } }
  if (!opt.prog && X.interne[n]) { st.seen[n] = true; return yield* execute(X.interne[n], faitIo(cx, n, a.slice(1))); }
  const t = n === '' ? null : trouve(st, n, opt.chemin);
  if (!t) { if (X.PLUS_TARD[n]) { dit(cx, `${n} : cette commande existe sur un vrai Debian, mais n'est pas encore simulée ici (${X.PLUS_TARD[n]})`); return 127; } st.seen['introuvable:' + n] = true; dit(cx, `${n} : commande introuvable`); return 127; }
  if (t.err) { dit(cx, `${n}: ${t.err}`); return t.err === E.acces ? 126 : 127; }
  const f = t.ino && st.fs[t.ino]; if (f && f.t === 'd') { dit(cx, `${n}: ${E.isdir}`); return 126; }
  if (t.refus || !X.can(st, f, 1)) { st.seen['exec-refus:' + X.absPath(st, t.p)] = true; dit(cx, `${t.p}: ${E.acces}`); return 126; }
  if (f.x) { const g = X.cmd[f.x]; if (!g) { dit(cx, `${n} : ce programme existe sur un vrai Debian, mais n'est pas simulé ici`); return 127; } st.seen[f.x] = true; return yield* execute(g, faitIo(cx, n.includes('/') ? f.x : n, a.slice(1))); }
  if (f.b || f.ar || f.gz) { dit(cx, `${t.p}: impossible d'exécuter le fichier binaire : Erreur de format pour exec()`); return 126; }
  const m = /^#!\s*(\S+)(?:[ \t]+(\S+))?/.exec(f.d); if (m) { let q = m[1]; if (/\/env$/.test(q)) q = m[2] || ''; if (/\r/.test(f.d.split('\n')[0])) { dit(cx, `${t.p}: ${m[1]}^M: mauvais interpréteur: ${E.noent}`); return 126; } if (!/^(\/(usr\/)?bin\/)?(ba)?sh$/.test(q)) { const w = trouve(st, q); if (q === 'php' && w && !w.err && !w.refus && X.can(st, f, 4)) return yield* execute(X.cmd.php, faitIo(cx, 'php', [t.p, ...a.slice(1)])); if (/python|perl|php|node/.test(q)) dit(cx, `${t.p}: les scripts ${q.replace(/.*\//, '')} ne sont pas simulés ici, seulement les scripts shell`); else if (!w || w.err) dit(cx, `${t.p}: ${q}: mauvais interpréteur: ${E.noent}`); else dit(cx, `${t.p}: interpréteur ${q} non simulé pour un script`); return 126; } }
  if (!X.can(st, f, 4)) { cx.fd[2].w(`/bin/bash: ${t.p}: ${E.acces}\n`); st.seen['exec-refus:' + X.absPath(st, t.p)] = true; return 126; }
  st.seen['exec:' + X.absPath(st, t.p)] = st.user; return yield* script(cx, f.d, t.p, a.slice(1), /-\w*e/.test(m && m[2] || '') ? { e: 1 } : {});
}
function* execute(f, io) { const r = f(io); const v = r && typeof r.next === 'function' ? yield* r : r; return v == null || v === true ? 0 : v === false ? 1 : +v & 255; }
/* Un script : un nouveau shell, qui ne reçoit que les variables exportées */
function* script(cx, src, nom, a, opt) {
  const st = cx.st, sh = st.sh, cwd = st.cwd, us = st.user; st.sh = enfant(sh, nom, a); Object.assign(st.sh.o, opt); const pid = st.sh.pid = ++st.nextPid; st.procs.push({ pid, pp: sh.pid || 845, u: X.cur(st).uid, c: ['/bin/bash', nom, ...a].join(' '), tty: 'pts/0', sc: 1 }); let r = 0; const c = Object.assign({}, cx, { nom, script: true, l: 1, l0: 0, cond: 0 });
  try { r = yield* source(c, src); } catch (e) { if (!(e instanceof Saut) || e.q === 'arret' || e.q === 'coupe') throw e; r = e.n; }
  finally { st.procs = st.procs.filter(p => p.pid !== pid); const t = st.sh.trap; if (t && t.EXIT) { const q = t.EXIT; st.sh.trap = null; st.sh.d = r; try { yield* source(c, q); } catch (e) { if (!(e instanceof Saut)) throw e; } } st.sh = sh; st.cwd = cwd; st.user = us; }
  return r;
}
X.script = script;
/* Lit et joue un texte dans le shell en cours. Comme bash, ce qui précède une erreur de syntaxe est déjà exécuté. */
function* source(cx, src) {
  let L; try { L = lire(src); } catch (e) {
    if (!(e instanceof Syntaxe)) throw e; const G = src.split('\n'); let k = 0; if (cx.script && G.length > 1) { for (let i = 1, av = 0; i <= G.length; i++) { try { const t = lire(G.slice(av, i).join('\n')); const l0 = cx.l0; cx.l0 = av; try { yield* joue(cx, t); } finally { cx.l0 = l0; } av = i; k = i; } catch (x) { if (!(x instanceof Syntaxe)) throw x; if (!x.suite) break; } } }
    cx.l = e.suite ? G.length : Math.max(e.l, 1); dit(cx, e.suite && !/^fin|^erreur/.test(e.message) ? 'erreur de syntaxe : fin de fichier prématurée' : e.message); if (cx.script && !e.suite) cx.fd[2].w(`${ou(cx)}\`${G[cx.l - 1] || ''}'\n`); cx.st.sh.d = 2; return 2; }
  return yield* joue(cx, L);
}
X.source = source; X.lire = lire;

/* ---------- Commandes internes de bash ---------- */
const nomOk = n => /^[A-Za-z_]\w*$/.test(n), cite = v => /^[\w\/.:,@%+=-]*$/.test(v) ? v : "'" + String(v).replace(/'/g, "'\\''") + "'";
const montre = (n, v) => Array.isArray(v) ? `(${v.map((x, i) => `[${i}]="${x}"`).join(' ')})` : `"${v}"`;
function* declare(io) {
  const sh = io.sh, F = {}, N = []; let ret = 0, moins = false; const loc = io.n === 'local' || (io.n === 'declare' || io.n === 'typeset') && sh.loc; if (io.n === 'export') F.x = 1; if (io.n === 'readonly') F.r = 1;
  if (io.n === 'local' && !sh.loc) return io.dit('local : utilisable seulement dans une fonction');
  for (const x of io.a) if (/^[-+][a-zA-Z]+$/.test(x) && !N.length) { for (const c of x.slice(1)) F[c] = 1; if (x[0] === '+') moins = true; } else N.push(x);
  if (F.A) return io.dit(`${io.n} : les tableaux associatifs (-A) existent dans le vrai bash, mais ne sont pas simulés ici`);
  if (F.f) { for (const n of N.length ? N : Object.keys(sh.f)) if (sh.f[n]) io.out(`${n} ()\n${sh.f[n].s}\n`); else ret = 1; return ret; }
  if (!N.length || F.p) { for (const n of (N.length ? N : Object.keys(sh.v).sort())) { if (!(n in sh.v)) { ret = io.dit(`${io.n} : ${n} : non trouvé`); continue; } if (N.length || io.n === 'declare' || (F.x ? sh.x[n] : F.r ? sh.ro[n] : 1)) io.out(`declare -${(Array.isArray(sh.v[n]) ? 'a' : '') + (sh.ro[n] ? 'r' : '') + (sh.x[n] ? 'x' : '') || '-'} ${n}=${montre(n, sh.v[n])}\n`); } return ret; }
  for (const x of N) { const m = /^([^=+]*)(\+?)=([\s\S]*)$/.exec(x), n = m ? m[1] : x; if (!nomOk(n)) { ret = io.dit(`${io.n} : « ${x} » : identifiant non valable`); continue; }
    if (loc && !(n in sh.loc)) { sh.loc[n] = n in sh.v ? sh.v[n] : null; if (!m) delete sh.v[n]; } if (F.i) (sh.ent = sh.ent || {})[n] = 1; if (m) { let v = m[3]; if (F.i) v = String(yield* calcul(io.cx, v)); if (F.a && /^\(.*\)$/.test(v)) v = v.slice(1, -1).trim().split(/\s+/); pose(io.cx, n, m[2] ? (val(io.cx, n) || '') + v : v); } else if (F.a && !(n in sh.v)) sh.v[n] = [];
    if (F.x) { if (F.n || moins) delete sh.x[n]; else sh.x[n] = 1; } if (F.r) sh.ro[n] = 1; }
  return ret;
}
const nombre = (io, d) => { const x = io.a[0]; if (x == null) return d; if (!/^-?\d+$/.test(x)) { io.dit(`${io.n} : ${x} : argument numérique nécessaire`); return 2; } return +x & 255; };
const saut = q => io => { const n = io.a[0] == null ? 1 : +io.a[0]; throw new Saut(q, n || 1); };
const I = X.interne = {
  ':': () => 0, true: () => 0, false: () => 1, test, '[': test, declare, typeset: declare, local: declare, export: declare, readonly: declare, break: saut('break'), continue: saut('continue'),
  return: io => { throw new Saut('return', nombre(io, io.sh.d)); },
  exit: io => { throw new Saut('exit', nombre(io, io.sh.d)); }, logout: io => { throw new Saut('exit', 0); },
  cd(io) { const st = io.st, a = io.a.filter(x => x !== '--' && x !== '-P' && x !== '-L'); if (a.length > 1) return io.dit('cd : trop d\'arguments'); const old = val(io.cx, 'OLDPWD'); let p = a[0] == null ? val(io.cx, 'HOME') : a[0]; if (p === '-') { if (!old) return io.dit('cd : « OLDPWD » non défini'); p = old; io.out(p + '\n'); } if (p === '') return 0;
    const r = X.walk(st, p); if (r.err || r.ino == null) { if (r.err === E.acces) st.seen['cd-refus:' + p] = st.user; return io.dit(`cd: ${p}: ${r.err || E.noent}`); } const n = st.fs[r.ino]; if (n.t !== 'd') return io.dit(`cd: ${p}: ${E.notdir}`); if (!X.can(st, n, 1)) { st.seen['cd-refus:' + X.absOf(st, r.ino)] = st.user; return io.dit(`cd: ${p}: ${E.acces}`); }
    io.sh.v.OLDPWD = st.cwd; st.cwd = X.absOf(st, r.ino); st.seen['cd:' + st.cwd] = true; },
  pwd: io => io.out(io.st.cwd + '\n'),
  echo(io) { const a = io.a.slice(); let n = false, e = false; while (/^-[neE]+$/.test(a[0] || '')) { const o = a.shift(); if (o.includes('n')) n = true; if (o.includes('e')) e = true; if (o.includes('E')) e = false; } let s = a.join(' '); if (e) { const c = s.indexOf('\\c'); if (c >= 0) { s = s.slice(0, c); n = true; } s = echappe(s); } io.out(s + (n ? '' : '\n')); },
  printf(io) { let a = io.a.slice(), v = null; if (a[0] === '-v') { v = a[1]; a = a.slice(2); } if (a[0] === '--') a.shift(); if (!a.length) { io.dit('printf : utilisation : printf [-v var] format [arguments]'); return 2; } const [s, r] = X.formate(a[0], a.slice(1), m => io.dit('printf : ' + m)); if (v) pose(io.cx, v, s); else io.out(s); return r; },
  *read(io) {
    const a = io.a.slice(), V = []; let p = '', s = false, r = false, A = null, nb = 0; while (a.length) { const x = a.shift(); if (/^-[a-z]+$/.test(x)) { for (let i = 1; i < x.length; i++) { const c = x[i]; if (c === 'r') r = true; else if (c === 's') s = true; else if ('pantdu'.includes(c)) { const w = x.slice(i + 1) || a.shift() || ''; if (c === 'p') p = w; if (c === 'a') A = w; if (c === 'n') nb = +w; break; } else { io.dit(`read : -${c} : option non valable`); return 2; } } } else if (nomOk(x)) V.push(x); else return io.dit(`read : « ${x} » : identifiant non valable`); }
    if (p && !(io.ent && io.ent.tty)) p = ''; let l = yield* io.ligne({ prompt: p, secret: s }); if (s && l != null && io.ent.tty) io.out(''); const fin = l == null; if (fin) l = ''; if (!r) { while (/(^|[^\\])(\\\\)*\\$/.test(l)) { const m = yield* io.ligne({ prompt: '> ' }); l = l.slice(0, -1) + (m || ''); if (m == null) break; } l = l.replace(/\\([\s\S])/g, '$1'); } if (nb) l = l.slice(0, nb);
    const ifs = val(io.cx, 'IFS'), I = ifs == null ? ' \t\n' : ifs, b = I.replace(/\S/g, ''), nets = t => { let i = 0, j = t.length; while (i < j && b.includes(t[i])) i++; while (j > i && b.includes(t[j - 1])) j--; return t.slice(i, j); };
    const coupe = max => { const L = []; let t = I ? nets(l) : l; while (t !== '' && I) { if (L.length === max - 1) { L.push(t); return L; } let j = 0; while (j < t.length && !I.includes(t[j])) j++; L.push(t.slice(0, j)); if (j >= t.length) return L; let k = j, d = false; while (k < t.length && I.includes(t[k])) { if (!b.includes(t[k])) { if (d) break; d = true; } k++; } t = t.slice(k); } if (t !== '') L.push(t); return L; };
    if (A) pose(io.cx, A, coupe(Infinity)); else if (!V.length) pose(io.cx, 'REPLY', l); else { const L = coupe(V.length); V.forEach((n, i) => pose(io.cx, n, L[i] || '')); } return fin || io.sansFin && !io.ent.tty ? (io.sansFin = false, 1) : 0; },
  *mapfile(io) { const n = io.a.filter(x => x[0] !== '-').pop() || 'MAPFILE', s = yield* io.entree(); pose(io.cx, n, s.replace(/\n$/, '').split('\n').filter((x, i, L) => L.length > 1 || x)); },
  unset(io) { const F = io.a[0] === '-f'; for (const n of io.a.filter(x => x[0] !== '-')) { const m = /^(\w+)\[(\d+)\]$/.exec(n); if (io.sh.ro[n]) return io.dit(`unset : ${n} : « unset » impossible : variable en lecture seule`); if (m) { if (Array.isArray(io.sh.v[m[1]])) io.sh.v[m[1]][+m[2]] = null; } else if (F || !(n in io.sh.v)) delete io.sh.f[n]; else { delete io.sh.v[n]; delete io.sh.x[n]; } } },
  shift(io) { const n = io.a[0] == null ? 1 : +io.a[0]; if (n > io.sh.a.length) return 1; io.sh.a = io.sh.a.slice(n); },
  set(io) { const sh = io.sh, L = { errexit: 'e', nounset: 'u', xtrace: 'x', noclobber: 'C', pipefail: 'pipefail' }; if (!io.a.length) { for (const n of Object.keys(sh.v).sort()) io.out(`${n}=${Array.isArray(sh.v[n]) ? montre(n, sh.v[n]) : cite(sh.v[n]).replace(/\n/g, '\\n')}\n`); return 0; }
    for (let i = 0; i < io.a.length; i++) { const x = io.a[i]; if (x === '--') { sh.a = io.a.slice(i + 1); return 0; } if (!/^[-+]\w/.test(x)) { sh.a = io.a.slice(i); return 0; } const on = x[0] === '-'; for (const c of x.slice(1)) { if (c === 'o') { const n = io.a[++i]; if (n == null) { for (const k in L) io.out(`${k.padEnd(15)}\t${sh.o[L[k]] ? 'on' : 'off'}\n`); return 0; } if (!L[n]) { if (/^(vi|emacs|history|monitor|noglob|noexec|verbose)$/.test(n)) continue; return io.dit(`set : ${n} : nom d'option non valable`); } if (on) sh.o[L[n]] = 1; else delete sh.o[L[n]]; } else if ('euxC'.includes(c)) { if (on) sh.o[c] = 1; else delete sh.o[c]; } else if (!'abefhkmnptvBEHPT'.includes(c)) { io.dit(`set : -${c} : option non valable`); return 2; } } } },
  shopt(io) { const s = io.a[0], O = ['nullglob']; if (s !== '-s' && s !== '-u') return 0; for (const n of io.a.slice(1)) if (O.includes(n)) { if (s === '-s') io.sh.o[n] = 1; else delete io.sh.o[n]; } }, hash: () => 0, bind: () => 0,
  *eval(io) { return yield* source(io.cx, io.a.join(' ')); },
  *source(io) { const f = io.a[0]; if (!f) { io.dit(`${io.n} : nom de fichier nécessaire en argument`); return 2; } let x = X.lit(io.st, f); if (x.err && !f.includes('/')) { const t = trouve(io.st, f); if (t && t.ino) x = { d: io.st.fs[t.ino].d }; } if (x.err) return io.dit(`${f}: ${x.err}`); io.st.seen['source:' + X.absPath(io.st, f)] = true; const sh = io.sh, a = sh.a; if (io.a.length > 1) sh.a = io.a.slice(1); try { return yield* source(Object.assign({}, io.cx, { nom: f, script: true, l: 1, l0: 0 }), x.d); } catch (e) { if (e instanceof Saut && e.q === 'return') return e.n; throw e; } finally { sh.a = a; } },
  *exec(io) { const r = yield* appelle(io.cx, io.a, { prog: true }); throw new Saut('exit', r); },
  *command(io) { if (io.a[0] === '-v' || io.a[0] === '-V') { let r = 0; for (const n of io.a.slice(1)) { const q = quoi(io, n)[0]; if (!q) r = 1; else io.out((io.a[0] === '-v' ? q[2] : q[1]) + '\n'); } return r; } if (!io.a.length) return 0; return I[io.a[0]] ? yield* execute(I[io.a[0]], faitIo(io.cx, io.a[0], io.a.slice(1))) : yield* appelle(io.cx, io.a, { prog: true }); },
  *builtin(io) { if (!io.a.length) return 0; return I[io.a[0]] ? yield* execute(I[io.a[0]], faitIo(io.cx, io.a[0], io.a.slice(1))) : io.dit(`builtin : ${io.a[0]} : n'est pas une primitive du shell`); },
  type(io) { let r = 0; const t = io.a[0] === '-t', a = /^-a$/.test(io.a[0]); for (const n of io.a.filter(x => !/^-[at]$/.test(x))) { const Q = quoi(io, n); if (!Q.length) { r = 1; if (!t) io.dit(`type: ${n} : non trouvé`); } else for (const q of a ? Q : Q.slice(0, 1)) io.out((t ? q[0] : q[1]) + '\n'); } return r; },
  alias(io) { const A = io.sh.al; let r = 0; if (!io.a.length) for (const n of Object.keys(A).sort()) io.out(`alias ${n}='${A[n]}'\n`); for (const x of io.a) { const i = x.indexOf('='); if (i > 0) { A[x.slice(0, i)] = x.slice(i + 1); io.st.seen['alias:' + x.slice(0, i)] = true; } else if (A[x] != null) io.out(`alias ${x}='${A[x]}'\n`); else r = io.dit(`alias : ${x} : non trouvé`); } return r; },
  unalias(io) { if (io.a[0] === '-a') { io.sh.al = {}; return 0; } let r = 0; for (const n of io.a) if (io.sh.al[n] == null) r = io.dit(`unalias : ${n} : non trouvé`); else delete io.sh.al[n]; return r; },
  history(io) { const H = io.st.hist; if (io.a[0] === '-c') { H.length = 0; return 0; } const n = +io.a[0] || H.length; H.forEach((h, i) => { if (i >= H.length - n) io.out(`${String(i + 1).padStart(5)}  ${h}\n`); }); },
  umask(io) { const x = io.a[0]; if (x == null) { io.out(String(io.sh.um.toString(8)).padStart(4, '0') + '\n'); return 0; } if (x === '-S') { const m = 0o777 & ~io.sh.um; io.out(['u', 'g', 'o'].map((c, i) => { const v = m >> (6 - 3 * i) & 7; return c + '=' + (v & 4 ? 'r' : '') + (v & 2 ? 'w' : '') + (v & 1 ? 'x' : ''); }).join(',') + '\n'); return 0; } if (/^[0-7]{1,4}$/.test(x)) { io.sh.um = parseInt(x, 8) & 0o777; return 0; } const m = X.modeCalc(0o777 & ~io.sh.um, x, false, 0); if (m == null) return io.dit(`umask : « ${x} » : nombre octal hors limites ou mode incorrect`); io.sh.um = 0o777 & ~m; },
  *let(io) { let v = 0; for (const e of io.a) v = yield* calcul(io.cx, e); return +!v; },
  getopts(io) { const [o, n, ...r] = io.a, A = r.length ? r : io.sh.a, sh = io.sh; let i = +(sh.v.OPTIND || 1), k = sh.optk || 1; const x = A[i - 1]; if (x == null || x[0] !== '-' || x === '-') { sh.v[n] = '?'; return 1; } if (x === '--') { sh.v.OPTIND = String(i + 1); sh.v[n] = '?'; return 1; } const c = x[k], q = o.indexOf(c), mu = o[0] === ':'; delete sh.v.OPTARG; const suite = () => { k++; if (k >= x.length) { i++; k = 1; } };
    if (q < 0 || c === ':') { suite(); sh.v[n] = '?'; if (mu) sh.v.OPTARG = c; else io.brut(`${sh.z} : option non permise -- ${c}`); } else if (o[q + 1] === ':') { let v = x.slice(k + 1); i++; if (!v) { v = A[i - 1]; i++; } k = 1; if (v == null) { sh.v[n] = mu ? ':' : '?'; if (mu) sh.v.OPTARG = c; else io.brut(`${sh.z} : l'option nécessite un argument -- ${c}`); i--; } else { sh.v[n] = c; sh.v.OPTARG = v; } } else { suite(); sh.v[n] = c; } sh.v.OPTIND = String(i); sh.optk = k; return 0; },
  trap(io) { const [c, ...S] = io.a, T = io.sh.trap = io.sh.trap || {}; if (c == null) { for (const s in T) io.out(`trap -- '${T[s]}' ${s}\n`); return 0; } for (const s of S) { const n = s.replace(/^SIG/, '').replace(/^0$/, 'EXIT'); if (c === '-') delete T[n]; else T[n] = c; } },
  jobs(io) { recolte(io.st, l => io.out(l + '\n')); io.st.jobs.forEach((j, i, L) => io.out(`[${j.n}]${i === L.length - 1 ? '+' : i === L.length - 2 ? '-' : ' '}  ${io.a.includes('-l') ? j.pid + ' ' : ''}En cours d'exécution   ${j.c} &\n`)); },
  fg(io) { const j = tache(io, io.a[0]); if (!j) return io.dit(`${io.n} : ${io.a[0] || 'courant'} : tâche inexistante`); io.out(j.c + '\n'); io.st.dec += Math.max(0, Math.ceil((j.fin - X.now(io.st)) / 1000)); recolte(io.st); return j.r || 0; },
  bg(io) { const j = tache(io, io.a[0]); return j ? io.dit(`bg : la tâche ${j.n} est déjà en arrière-plan`) : io.dit(`bg : ${io.a[0] || 'courant'} : tâche inexistante`); },
  wait(io) { const st = io.st, L = io.a.length ? io.a.map(x => /^%/.test(x) ? tache(io, x) : st.jobs.find(j => j.pid === +x)).filter(Boolean) : st.jobs; const f = Math.max(0, ...L.map(j => j.fin)), r = L.length ? L[L.length - 1].r : 0; if (f > X.now(st)) st.dec += Math.ceil((f - X.now(st)) / 1000); recolte(st, io.cx.nom === 'bash' ? l => io.out(l + '\n') : null); return io.a.length ? r || 0 : 0; },
};
I['.'] = I.source; I.readarray = I.mapfile;
const tache = X.tache = (io, x) => { const J = io.st.jobs; recolte(io.st); if (x == null || x === '%%' || x === '%+') return J[J.length - 1] && io.st.jobs[io.st.jobs.length - 1]; const n = +String(x).replace('%', ''); return io.st.jobs.find(j => j.n === n); };
function quoi(io, n) { const L = [], sh = io.sh; if (sh.al[n] != null) L.push(['alias', `${n} est un alias vers « ${sh.al[n]} »`, `alias ${n}='${sh.al[n]}'`]); if (MOTS.has(n)) L.push(['keyword', `${n} est un mot-clé du shell`, n]); if (sh.f[n]) L.push(['function', `${n} est une fonction\n${n} ()\n${sh.f[n].s}`, n]); if (I[n]) L.push(['builtin', `${n} est une primitive du shell`, n]); const t = trouve(io.st, n); if (t && t.ino) L.push(['file', `${n} est ${t.p}`, t.p]); return L; }

/* printf, partagé avec awk. Rend [texte, code]. */
X.formate = (f, A, plainte) => {
  let r = 0, out = '', k = 0; const F = f; const num = x => { if (x == null || x === '') return 0; if (/^['"]./.test(x)) return x.charCodeAt(1); const v = /^\s*0x/i.test(x) ? parseInt(x, 16) : parseFloat(String(x).replace(',', '.')); if (isNaN(v) || !/^\s*[-+]?(0x[\da-f]+|\d*[.,]?\d*(e[-+]?\d+)?)\s*$/i.test(x)) { r = 1; if (plainte) plainte(`${x} : nombre non valable`); return isNaN(v) ? 0 : v; } return v; };
  do { const k0 = k; let i = 0;
    while (i < F.length) { const c = F[i]; if (c === '\\') { const m = /^\\(0?[0-7]{1,3}|x[0-9a-fA-F]{1,2}|[\s\S])/.exec(F.slice(i)); if (!m) { out += c; i++; continue; } if (m[1] === 'c') return [out, r]; out += echappe(m[0]); i += m[0].length; continue; } if (c !== '%') { out += c; i++; continue; }
      const m = /^%([-+ 0#']*)(\*|\d+)?(?:\.(\*|\d+)?)?([diouxXeEfFgGcsbq%])/.exec(F.slice(i)); if (!m) { out += c; i++; continue; } i += m[0].length; if (m[4] === '%') { out += '%'; continue; }
      let [, fl, la, , t] = m, pr = /\./.test(m[0]) ? m[3] === '*' ? +A[k++] : +(m[3] || 0) : null; if (la === '*') la = +A[k++]; const x = A[k++]; let s;
      if (t === 's') { s = String(x == null ? '' : x); if (pr != null) s = s.slice(0, pr); } else if (t === 'b') s = echappe(String(x || '')); else if (t === 'q') s = cite(x || ''); else if (t === 'c') s = String(x == null ? '' : x).slice(0, 1);
      else { let v = num(x); if ('diu'.includes(t)) { v = Math.trunc(v); s = String(Math.abs(v)); if (pr != null) s = s.padStart(pr, '0'); } else if (t === 'o') s = Math.trunc(v).toString(8); else if (t === 'x' || t === 'X') { s = Math.trunc(v).toString(16); if (t === 'X') s = s.toUpperCase(); if (fl.includes('#')) s = '0' + t + s; } else if (t === 'f' || t === 'F') s = Math.abs(v).toFixed(pr == null ? 6 : pr); else if (/[eE]/.test(t)) s = Math.abs(v).toExponential(pr == null ? 6 : pr).replace(/e([-+])(\d)$/, 'e$10$2'); else s = String(+Math.abs(v).toPrecision(pr || 6)); const sg = v < 0 ? '-' : fl.includes('+') ? '+' : fl.includes(' ') ? ' ' : ''; if (!/[oxX]/.test(t)) { if (fl.includes('0') && !fl.includes('-') && la) s = s.padStart(+la - sg.length, '0'); s = sg + s; } else if (fl.includes('0') && la) s = s.padStart(+la, '0'); }
      if (la) s = fl.includes('-') ? s.padEnd(+la) : s.padStart(+la); out += s; }
    if (k === k0) break; } while (k < A.length);
  return [out, r];
};

/* ---------- Le terminal ---------- */
/* Rappel de l'historique : !!, !5, !-2, !mot */
function rappelle(st, l) { let mal = null; if (!l.includes('!')) return [l]; const H = st.hist; let q = null, r = ''; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q === "'") { if (c === "'") q = null; r += c; continue; } if (c === '\\') { r += c + (l[++i] || ''); continue; } if (c === "'" && q !== '"') q = "'"; else if (c === '"') q = q ? null : '"'; if (c !== '!') { r += c; continue; } const m = /^!(!|-?\d+|\$|[a-zA-Z][\w.-]*)/.exec(l.slice(i)); if (!m || /[$\w]/.test(l[i - 1] || '') || l[i - 1] === '[') { r += c; continue; } const x = m[1], h = x === '!' ? H[H.length - 1] : x === '$' ? (H[H.length - 1] || '').split(/\s+/).pop() : /^-/.test(x) ? H[H.length + +x] : /^\d/.test(x) ? H[x - 1] : [...H].reverse().find(y => y.startsWith(x)); if (h == null) { mal = m[0]; break; } r += h; i += m[0].length - 1; } return mal ? [l, mal] : [r]; }
const colle = (a, b) => a + (/(^|[\s;])(then|do|else|in|\{|\()\s*$|(\||&&|\|\||;)\s*$/.test(a) ? ' ' : /\\$/.test(a) ? '' : '; ') + b.trim();
function* terminal(st, g, line) {
  const cx = { st, g, fd: { 0: { tty: true }, 1: g.tty, 2: g.tty }, nom: 'bash', l: 1, cond: 0 }; let src = line, h = line;
  const [e, mal] = rappelle(st, line); if (mal) { dit(cx, `${mal} : événement non trouvé`); return; } if (e !== line) { src = h = e; g.tty.w(e + '\n'); }
  let L; for (;;) { try { L = lire(src); break; } catch (x) { if (!(x instanceof Syntaxe)) throw x; if (!x.suite) { note(st, h); dit(cx, x.message); st.sh.d = 2; return; } const s = yield { prompt: '> ', suite: true }; if (s == null) { note(st, h); dit(cx, 'erreur de syntaxe : fin de fichier prématurée'); st.sh.d = 2; return; } h = /<<|["']/.test(h) ? h + '\n' + s : colle(h, s); src = src.replace(/\\$/, '\\') + '\n' + s; } }
  note(st, h); st.sh.d = yield* joue(cx, L);
}
const note = (st, h) => { if (!h.trim() || h[0] === ' ' || st.hist[st.hist.length - 1] === h) return; st.hist.push(h); if (st.hist.length > 300) st.hist.shift(); };
/* Fait avancer le programme en cours jusqu'à sa prochaine question. Rend { out, clear }. */
function avance(st, g, f) {
  g.n = 0; g.tty.s = ''; g.clear = false; let r = null;
  try { r = f(); } catch (e) {
    if (e instanceof Saut) { if (e.q === 'exit' || e.q === 'return' && 0) quitte(st, g, e.n); else if (e.q === 'arret') { st.jobs = st.jobs.filter(j => j.pid <= g.pid0); st.procs = st.procs.filter(p => p.pid <= g.pid0); g.tty.w(`^C\n(Arrêté par le simulateur ${e.m || g.motif || `après ${MAXI} étapes`} : boucle sans fin ? Sur un vrai Linux, on l'arrête avec Ctrl+C.)\n`); st.sh.d = 130; st.seen.boucle = true; } else if (e.q === 'return') g.tty.w('bash: return : possible seulement dans une fonction ou un script appelé avec « source »\n'); else if (e.q === 'ligne') st.sh.d = e.n; else if (e.q === 'break' || e.q === 'continue') g.tty.w(`bash: ${e.q} : utile seulement dans une boucle for, while ou until\n`); }
    else if (e instanceof RangeError) { g.tty.w('bash: trop d\'appels imbriqués\n'); st.sh.d = 1; } else throw e; }
  if ((!r || r.done) && g.sub) { const D = X.walk(st, '/dev/fd', true, 0, true).ino; for (const n of g.sub) if (st.fs[D].k[n]) X.unlink(st, D, n); }
  let out = X.montrable(g.tty.s); if (r && !r.done) { const q = r.value, j = out.lastIndexOf('\n') + 1; st.pend = { prompt: (q.prompt || '') && out.slice(j) + (q.prompt || '') || out.slice(j), secret: !!q.secret, g, edit: q.edit, libre: q.libre }; out = out.slice(0, j); } else recolte(st, l => { out = out.replace(/([^\n])$/, '$1\n') + l + '\n'; });
  return { out, clear: g.clear };
}
function quitte(st, g, code) { const s = st.stack.pop(); if (!s) { g.tty.w('(C\'est le premier shell du lab : il reste ouvert. Sur une vraie machine, exit fermerait la session.)\n'); st.sh.d = code; return; } if (s.pid) { st.procs = st.procs.filter(p => p.pid !== s.pid); X.orphelins(st, s.pid); } if (s.ssh) X.quitteSSH(st, s, t => g.tty.w(t)); else g.tty.w(s.log ? 'déconnexion\n' : 'exit\n'); st.user = s.user; st.cwd = s.cwd; st.sh = s.sh; st.sh.d = code; }
/* Ouvre un shell interactif par-dessus celui-ci (su, sudo -i, bash). Il se ferme avec exit. */
X.ouvre = function* (io, nom, o) {
  const st = io.st, u = X.U(st, nom), pid = ++st.nextPid; if (io.cx.nom !== 'bash' || io.cx.tube) { io.brut(`(Dans un script ou un tube, ${io.n} ouvrirait un shell interactif. Pour lancer une seule commande : su - ${nom} -c 'commande'.)`); return 1; }
  st.stack.push(Object.assign({ user: st.user, cwd: st.cwd, sh: st.sh, pid, log: !!o.log }, o.cadre)); const base = st.sh; st.user = nom; st.sh = shell(st, nom); if (!o.log) { for (const n in base.x) if (!(n in st.sh.v)) { st.sh.v[n] = base.v[n]; st.sh.x[n] = 1; } if (o.garde) Object.assign(st.sh, { v: Object.assign({}, st.sh.v, Object.fromEntries(Object.keys(base.x).map(n => [n, base.v[n]]))), gr: base.gr }); }
  st.sh.pid = pid; st.procs.push({ pid, pp: base.pid || 845, u: u.uid, c: o.log ? '-bash' : 'bash', tty: 'pts/0' }); if (o.log) { const w = X.walk(st, u.home); if (w.err || w.ino == null || !X.can(st, st.fs[w.ino], 1)) { io.brut(`su: avertissement : impossible de changer le répertoire vers ${u.home}: ${w.err || E.noent}`); } else st.cwd = X.absOf(st, w.ino); }
  const cx = Object.assign({}, io.cx, { fd: { 0: { tty: true }, 1: io.cx.g.tty, 2: io.cx.g.tty }, script: true });
  for (const f of o.log ? ['/etc/profile', u.home + '/.bash_profile', u.home + '/.profile'] : [u.home + '/.bashrc']) { const x = X.lit(st, f); if (x.err) continue; try { yield* source(Object.assign({}, cx, { nom: f, l: 1, l0: 0 }), x.d); } catch (e) { if (!(e instanceof Saut)) throw e; if (e.q === 'exit' || e.q === 'arret') throw e; } if (/bash_profile/.test(f)) break; }
  st.sh.d = 0; return 0;
};
/* Une ligne tapée dans le terminal ; null = Ctrl+D (fin de l'entrée) */
X.exec = (st, line) => {
  if (st.pend) { const p = st.pend; st.pend = null; return avance(st, p.g, () => p.g.i.next(line)); }
  st.av = { user: st.user, sh: st.sh, cwd: st.cwd, stack: st.stack.slice() }; const g = { tty: tampon(true), n: 0, pid0: st.nextPid }; if (line == null) line = 'exit'; recolte(st, l => { g.fini = (g.fini || '') + l + '\n'; }); const fini = g.fini || '';
  g.i = terminal(st, g, line); const r = avance(st, g, () => g.i.next()); r.out = fini + r.out; return r;
};
/* Ctrl+C */
X.coupe = st => { const p = st.pend; st.pend = null; if (p && p.g) { try { p.g.i.return(); } catch (e) { if (!(e instanceof Saut)) throw e; } st.sh.d = 130; } };
/* Tab : complète une commande ou un chemin */
X.complete = (st, line) => {
  const m = /^([\s\S]*?)((?:\\.|[^\s\\'"|;&<>()=])*)$/.exec(line), av = m[1], w = m[2].replace(/\\(.)/g, '$1'), mot = /(^|[|;&(]|\b(sudo|then|do|else|if|while|man|which|type|help)\s)\s*$/.test(av), prot = s => s.replace(/[\s'"\\$&|;<>()*?]/g, '\\$&');
  if (mot && !w.includes('/')) { const S = new Set(Object.keys(X.interne).filter(k => /^[a-z]/.test(k))); for (const k in st.sh.al) S.add(k); for (const k in st.sh.f) S.add(k); for (const d of (/sudo\s*$/.test(av) ? '/usr/sbin:/usr/bin' : st.sh.v.PATH || '').split(':')) { const r = X.walk(st, d); if (!r.err && r.ino != null && st.fs[r.ino].t === 'd') for (const k in st.fs[r.ino].k) S.add(k); } return finit([...S].filter(k => k.startsWith(w)), k => k + ' ', ''); }
  const i = w.lastIndexOf('/'), base = i < 0 ? '' : w.slice(0, i + 1), part = w.slice(i + 1), dev = base.replace(/^~(?=\/)/, X.cur(st).home), r = X.walk(st, dev || '.'); if (r.err || r.ino == null || st.fs[r.ino].t !== 'd' || !X.can(st, st.fs[r.ino], 4)) return line;
  const K = st.fs[r.ino].k; return finit(Object.keys(K).filter(n => n.startsWith(part) && (part[0] === '.' || n[0] !== '.')), n => { const q = X.walk(st, (dev || './') + n); return prot(n) + (!q.err && q.ino != null && st.fs[q.ino].t === 'd' ? '/' : ' '); }, base);
  function finit(C, f, b) { if (!C.length) return line; if (C.length === 1) return av + b + f(C[0]); let p = C[0]; for (const x of C) while (!x.startsWith(p)) p = p.slice(0, -1); return av + b + prot(p); }
};
})();
