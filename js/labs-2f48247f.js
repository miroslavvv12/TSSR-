/*LINUX_DEBUT*/
/* =====================================================================
   Terminal Linux simulé (bash) : système de fichiers, droits UGO, utilisateurs
   et groupes, liens physiques et symboliques, processus.
   Notions tirées du cours « Initiation à Linux » ; les
   commandes elles-mêmes sont des notions générales (hors cours).
   ===================================================================== */
const LinuxSim = (() => {
const HOST = 'tssr-pc';
const MONTHS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const E = { noent: 'Aucun fichier ou dossier de ce type', acces: 'Permission non accordée', notdir: "N'est pas un dossier", isdir: 'est un dossier', exist: 'Le fichier existe', notempty: "Le dossier n'est pas vide", perm: 'Opération non permise', loop: 'Trop de niveaux de liens symboliques' };

/* ---------- création du système ---------- */
function mk(st, t, m, u, g, extra) { const ino = st.next++; st.fs[ino] = Object.assign({ t, m, u, g, mt: Date.now() }, extra || {}); return ino; }
function mkdirIn(st, dir, name, m, u, g) { const ino = mk(st, 'd', m, u, g, { k: {}, p: dir }); st.fs[dir].k[name] = ino; return ino; }
function mkfileIn(st, dir, name, m, u, g, data) { const ino = mk(st, 'f', m, u, g, { d: data || '' }); st.fs[dir].k[name] = ino; return ino; }
function newSys() {
  const st = { fs: {}, next: 2, cwd: '/home/dimitri', user: 'dimitri', stack: [], seen: {}, hist: [], pend: null, nextPid: 1200,
    users: [
      { n: 'root', uid: 0, gid: 0, home: '/root', pw: null },
      { n: 'www-data', uid: 33, gid: 33, home: '/var/www', pw: null },
      { n: 'dimitri', uid: 1000, gid: 1000, home: '/home/dimitri', pw: 'tssr' },
      { n: 'alice', uid: 1001, gid: 1001, home: '/home/alice', pw: 'alice' }],
    groups: [{ n: 'root', gid: 0, m: [] }, { n: 'sudo', gid: 27, m: ['dimitri'] }, { n: 'www-data', gid: 33, m: [] }, { n: 'shadow', gid: 42, m: [] }, { n: 'dimitri', gid: 1000, m: [] }, { n: 'alice', gid: 1001, m: [] }],
    procs: [
      { pid: 1, pp: 0, u: 0, c: 'init' }, { pid: 312, pp: 1, u: 0, c: 'sshd' }, { pid: 420, pp: 1, u: 0, c: 'cron' },
      { pid: 610, pp: 1, u: 33, c: 'apache2' }, { pid: 611, pp: 610, u: 33, c: 'apache2' },
      { pid: 845, pp: 1, u: 1000, c: 'bash' }] };
  const R = 1; st.fs[R] = { t: 'd', m: 0o755, u: 0, g: 0, k: {}, p: R, mt: Date.now() };
  const d = (n, m = 0o755, u = 0, g = 0, at = R) => mkdirIn(st, at, n, m, u, g);
  for (const n of ['bin', 'boot', 'dev', 'lib', 'media', 'mnt', 'opt', 'proc', 'sbin', 'srv', 'sys', 'usr', 'var']) d(n);
  d('tmp', 0o1777); const etc = d('etc'); const home = d('home'); d('root', 0o700);
  for (const c of ['bash', 'ls', 'cat', 'cp', 'mv', 'rm', 'chmod', 'mkdir', 'ps']) mkfileIn(st, st.fs[R].k.bin, c, 0o755, 0, 0, '(programme)');
  for (const c of ['useradd', 'usermod', 'groupadd', 'init']) mkfileIn(st, st.fs[R].k.sbin, c, 0o755, 0, 0, '(programme)');
  for (const c of ['sda', 'sda1', 'tty1', 'null']) mkfileIn(st, st.fs[R].k.dev, c, 0o660, 0, 0, '');
  mkfileIn(st, st.fs[R].k.boot, 'vmlinuz', 0o644, 0, 0, '(noyau Linux)');
  mkfileIn(st, etc, 'hostname', 0o644, 0, 0, HOST + '\n');
  mkfileIn(st, etc, 'inittab', 0o644, 0, 0, '# Niveau d\'exécution par défaut\nid:5:initdefault:\n');
  mkfileIn(st, etc, 'fstab', 0o644, 0, 0, '/dev/sda1  /  ext4  defaults  0  1\n');
  mkfileIn(st, etc, 'passwd', 0o644, 0, 0); mkfileIn(st, etc, 'group', 0o644, 0, 0); mkfileIn(st, etc, 'shadow', 0o640, 0, 42);
  const log = d('log', 0o755, 0, 0, st.fs[R].k.var); mkfileIn(st, log, 'syslog', 0o640, 0, 0, 'nov. 26 08:00:01 tssr-pc systemd[1]: Démarrage terminé.\nnov. 26 08:00:05 tssr-pc sshd[312]: Serveur en écoute sur le port 22.\nnov. 26 08:02:10 tssr-pc cron[420]: (root) CMD (sauvegarde)\n');
  d('www', 0o755, 33, 33, st.fs[R].k.var);
  for (const u of st.users.filter(x => x.home.startsWith('/home/'))) { const h = d(u.n, 0o750, u.uid, u.gid, home); mkfileIn(st, h, '.bashrc', 0o644, u.uid, u.gid, '# Configuration du shell bash\n'); }
  syncEtc(st); return st;
}
function syncEtc(st) {
  const etc = st.fs[1].k.etc, K = st.fs[etc].k;
  st.fs[K.passwd].d = st.users.map(u => `${u.n}:x:${u.uid}:${u.gid}::${u.home}:${u.uid === 33 ? '/usr/sbin/nologin' : '/bin/bash'}`).join('\n') + '\n';
  st.fs[K.group].d = st.groups.map(g => `${g.n}:x:${g.gid}:${g.m.join(',')}`).join('\n') + '\n';
  st.fs[K.shadow].d = st.users.map(u => `${u.n}:${u.pw ? '$6$tssr$' + btoa(u.n + u.pw).replace(/=/g, '') : '*'}:20000:0:99999:7:::`).join('\n') + '\n';
}

/* ---------- utilisateurs ---------- */
const U = (st, n) => st.users.find(u => u.n === n);
const UID = (st, uid) => st.users.find(u => u.uid === uid);
const G = (st, n) => st.groups.find(g => g.n === n);
const GID = (st, gid) => st.groups.find(g => g.gid === gid);
const cur = st => U(st, st.user);
function gidsOf(st, u) { return [u.gid, ...st.groups.filter(g => g.m.includes(u.n)).map(g => g.gid)].filter((x, i, a) => a.indexOf(x) === i); }
function can(st, node, bit, u) { u = u || cur(st); if (u.uid === 0) return bit !== 1 || node.t === 'd' || (node.m & 0o111) !== 0; const sh = node.u === u.uid ? 6 : gidsOf(st, u).includes(node.g) ? 3 : 0; return ((node.m >> sh) & bit) !== 0; }

/* ---------- chemins ---------- */
function absOf(st, ino) { if (ino === 1) return '/'; const parts = []; let i = ino; while (i !== 1) { const p = st.fs[i].p; const name = Object.keys(st.fs[p].k).find(k => st.fs[p].k[k] === i); parts.unshift(name); i = p; } return '/' + parts.join('/'); }
function expandHome(st, p) { if (p === '~' || p.startsWith('~/')) return cur(st).home + p.slice(1); const m = /^~([a-z_][\w-]*)(\/.*)?$/.exec(p); if (m && U(st, m[1])) return U(st, m[1]).home + (m[2] || ''); return p; }
// Résout un chemin. Renvoie { ino, dir, name } ou { err, at } ; ino = null si le dernier élément n'existe pas.
function walk(st, path, follow = true, depth = 0) {
  if (depth > 8) return { err: E.loop };
  path = expandHome(st, path);
  let at = path.startsWith('/') ? 1 : walk(st, st.cwd, true, depth + 1).ino;
  if (at == null) at = 1;
  const comps = path.split('/').filter(c => c && c !== '.');
  if (!comps.length) return { ino: at, dir: st.fs[at].p, name: '.' };
  for (let i = 0; i < comps.length; i++) {
    const c = comps[i], last = i === comps.length - 1, node = st.fs[at];
    if (node.t !== 'd') return { err: E.notdir };
    if (!can(st, node, 1)) return { err: E.acces };
    if (c === '..') { at = node.p; if (last) return { ino: at, dir: st.fs[at].p, name: '..' }; continue; }
    const ch = node.k[c];
    if (ch == null) return last ? { ino: null, dir: at, name: c } : { err: E.noent };
    const cn = st.fs[ch];
    if (cn.t === 'l' && (!last || follow)) {
      const tgt = cn.l.startsWith('/') ? cn.l : absOf(st, at).replace(/\/$/, '') + '/' + cn.l;
      const r = walk(st, tgt, true, depth + 1); if (r.err) return r;
      if (last) return r.ino == null ? { err: E.noent, dangling: true } : r;
      if (r.ino == null) return { err: E.noent };
      at = r.ino; continue;
    }
    if (last) return { ino: ch, dir: at, name: c };
    at = ch;
  }
  return { ino: at, dir: st.fs[at].p, name: comps[comps.length - 1] };
}
function absPath(st, p) { const r = walk(st, p, false); if (r.err) return null; if (r.ino != null && st.fs[r.ino].t === 'd') return absOf(st, r.ino); return absOf(st, r.dir).replace(/\/$/, '') + '/' + r.name; }
function links(st, ino) { let n = 0; for (const x of Object.values(st.fs)) if (x.t === 'd') for (const [k, v] of Object.entries(x.k)) if (v === ino) n++; const me = st.fs[ino]; if (me.t === 'd') n = 2 + Object.values(me.k).filter(v => st.fs[v] && st.fs[v].t === 'd').length; return n; }
function unlink(st, dir, name) { const ino = st.fs[dir].k[name]; delete st.fs[dir].k[name]; if (ino != null && st.fs[ino] && st.fs[ino].t !== 'd' && links(st, ino) === 0) delete st.fs[ino]; }

/* ---------- affichage ---------- */
function modeStr(n) { const t = n.t === 'd' ? 'd' : n.t === 'l' ? 'l' : '-'; let s = ''; for (let sh = 6; sh >= 0; sh -= 3) { const v = n.m >> sh; s += (v & 4 ? 'r' : '-') + (v & 2 ? 'w' : '-') + (v & 1 ? 'x' : '-'); } if (n.m & 0o1000) s = s.slice(0, 8) + (n.m & 1 ? 't' : 'T'); return t + s; }
function dateStr(ms) { const d = new Date(ms); return `${MONTHS[d.getMonth()].padEnd(5)} ${String(d.getDate()).padStart(2)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
const sizeOf = n => n.t === 'd' ? 4096 : n.t === 'l' ? n.l.length : new TextEncoder().encode(n.d).length;
const uname = (st, uid) => (UID(st, uid) || { n: String(uid) }).n, gname = (st, gid) => (GID(st, gid) || { n: String(gid) }).n;
function prompt(st) { if (st.pend && st.pend.prompt != null) return st.pend.prompt; const u = cur(st); let p = st.cwd; if (p === u.home) p = '~'; else if (p.startsWith(u.home + '/')) p = '~' + p.slice(u.home.length); return `${u.n}@${HOST}:${p}${u.uid === 0 ? '#' : '$'} `; }

/* ---------- analyse de la ligne ---------- */
function tokenize(line) {
  const out = []; let t = '', q = null, any = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === q) q = null; else t += c; continue; }
    if (c === '"' || c === "'") { q = c; any = true; continue; }
    if (c === ' ' || c === '\t') { if (t || any) out.push(t); t = ''; any = false; continue; }
    if (c === '|' || c === '>' || c === '&') { if (t || any) out.push(t); t = ''; any = false; if (c === '>' && line[i + 1] === '>') { out.push({ op: '>>' }); i++; } else out.push({ op: c }); continue; }
    t += c;
  }
  if (q) return { err: 'bash: fin de fichier inattendue en cherchant « ' + q + ' »' };
  if (t || any) out.push(t); return out;
}
function vars(st, s) { const u = cur(st); return s.replace(/\$(USER|HOME|PWD|HOSTNAME)\b/g, (m, v) => ({ USER: u.n, HOME: u.home, PWD: st.cwd, HOSTNAME: HOST }[v])); }
function glob(st, a) {
  if (!/[*?]/.test(a)) return [a];
  const i = a.lastIndexOf('/'), base = i < 0 ? '' : a.slice(0, i + 1), pat = a.slice(i + 1);
  const r = walk(st, base || '.'); if (r.err || r.ino == null || st.fs[r.ino].t !== 'd') return [a];
  const re = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
  const m = Object.keys(st.fs[r.ino].k).filter(n => re.test(n) && (pat.startsWith('.') || !n.startsWith('.'))).sort();
  return m.length ? m.map(n => base + n) : [a];
}
function opts(args, known) { const o = {}, rest = []; let stop = false; for (const a of args) { if (!stop && a === '--') { stop = true; continue; } if (!stop && /^-[a-zA-Z]+$/.test(a)) { for (const c of a.slice(1)) o[c] = true; } else rest.push(a); } return [o, rest]; }

/* ---------- commandes ---------- */
const HELP = {
  pwd: 'affiche le dossier courant', cd: 'change de dossier (cd /etc, cd .., cd ~)', ls: 'liste un dossier (-l détails, -a fichiers cachés, -i numéros d\'inode)', tree: 'affiche une arborescence',
  mkdir: 'crée un dossier (-p : avec les parents)', rmdir: 'supprime un dossier vide', touch: 'crée un fichier vide', cat: 'affiche un fichier', echo: 'affiche du texte (echo "texte" > fichier pour écrire)',
  cp: 'copie (-r pour un dossier)', mv: 'déplace ou renomme', rm: 'supprime (-r pour un dossier)', ln: 'crée un lien physique (ln -s : symbolique)', file: 'indique le type d\'un fichier', find: 'cherche des fichiers (find /home -name "*.txt")',
  chmod: 'change les droits (chmod 750 f, chmod u+x f)', chown: 'change le propriétaire (chown bob:compta f)', chgrp: 'change le groupe',
  id: 'affiche UID, GID et groupes', whoami: 'affiche l\'utilisateur courant', groups: 'affiche les groupes', su: 'change d\'utilisateur (su - alice)', sudo: 'exécute une commande en root', exit: 'quitte la session su',
  useradd: 'crée un utilisateur (-m : avec son dossier personnel)', userdel: 'supprime un utilisateur (-r : et son dossier)', usermod: 'modifie un utilisateur (usermod -aG groupe user)', groupadd: 'crée un groupe', passwd: 'change un mot de passe',
  ps: 'liste les processus (ps -ef : tous)', pstree: 'affiche l\'arbre des processus', kill: 'arrête un processus (kill PID)', sleep: 'attend (sleep 300 & : en arrière-plan)',
  grep: 'filtre les lignes (grep motif fichier, ou après |)', head: 'premières lignes', tail: 'dernières lignes', wc: 'compte (wc -l : lignes)', history: 'historique des commandes', clear: 'efface l\'écran', hostname: 'nom de la machine', man: 'aide d\'une commande', help: 'liste des commandes' };
const ADMIN = ['useradd', 'userdel', 'usermod', 'groupadd'];

function run(st, line) {
  const raw = line; line = line.trim();
  if (!line) return '';
  if (line === 'clear') { st.hist.push(raw); return { clear: true }; }
  st.hist.push(raw); if (st.hist.length > 200) st.hist.shift();
  const tk = tokenize(line); if (tk.err) return tk.err;
  // arrière-plan « & »
  let bg = false; if (tk.length && tk[tk.length - 1].op === '&') { bg = true; tk.pop(); }
  // redirection
  let redir = null; const ri = tk.findIndex(x => x.op === '>' || x.op === '>>');
  if (ri >= 0) { const f = tk[ri + 1]; if (typeof f !== 'string') return 'bash: erreur de syntaxe près du symbole inattendu « newline »'; redir = { op: tk[ri].op, f: vars(st, f) }; tk.splice(ri, 2); }
  // tubes
  const cmds = [[]]; for (const x of tk) { if (x.op === '|') cmds.push([]); else if (typeof x === 'string') cmds[cmds.length - 1].push(x); else return 'bash: erreur de syntaxe près du symbole inattendu « ' + x.op + ' »'; }
  if (cmds.some(c => !c.length)) return 'bash: erreur de syntaxe près du symbole inattendu « | »';
  let input = null, out = '', err = '';
  for (const [ci, c] of cmds.entries()) {
    st.piped = ci < cmds.length - 1 || !!redir;
    let args = c.map(a => vars(st, a)); args = [args[0], ...args.slice(1).flatMap(a => glob(st, a))];
    const r = cmd(st, args, input, bg); st.piped = false;
    err += r.err ? (err ? '\n' : '') + r.err : '';
    input = r.out || ''; out = input;
  }
  if (redir) {
    const r = walk(st, redir.f);
    if (r.err) return (err ? err + '\n' : '') + 'bash: ' + redir.f + ': ' + r.err;
    if (r.ino != null) { const n = st.fs[r.ino]; if (n.t === 'd') return 'bash: ' + redir.f + ': ' + E.isdir; if (!can(st, n, 2)) return 'bash: ' + redir.f + ': ' + E.acces; n.d = (redir.op === '>>' ? n.d : '') + out; n.mt = Date.now(); }
    else { const dn = st.fs[r.dir]; if (!can(st, dn, 2) || !can(st, dn, 1)) return 'bash: ' + redir.f + ': ' + E.acces; const u = cur(st); mkfileIn(st, r.dir, r.name, 0o664 & ~(u.uid === 0 ? 0o020 : 0), u.uid, u.gid, out); }
    st.seen['redir:' + absPath(st, redir.f)] = true;
    return err;
  }
  return [err, out.replace(/\n$/, '')].filter(Boolean).join('\n');
}

function cmd(st, args, input, bg) {
  const [c, ...a] = args; const u = cur(st);
  const ok = s => ({ out: s == null ? '' : (s && !s.endsWith('\n') ? s + '\n' : s) });
  const ko = s => ({ err: s });
  const need = (r, p) => r.err ? `${c}: impossible d'accéder à '${p}': ${r.err}` : r.ino == null ? `${c}: impossible d'accéder à '${p}': ${E.noent}` : null;
  st.seen[c] = true;
  switch (c) {
  case 'help': return ok('Commandes disponibles :\n' + Object.entries(HELP).map(([k, v]) => '  ' + k.padEnd(9) + v).join('\n') + '\nAstuce : Tab complète, ↑ rappelle les commandes, « man commande » donne l\'aide.');
  case 'man': return a[0] && HELP[a[0]] ? ok(`${a[0]} : ${HELP[a[0]]}`) : ko(`Il n'y a pas de page de manuel pour ${a[0] || '?'}.`);
  case 'clear': return { out: '', clear: true };
  case 'pwd': return ok(st.cwd);
  case 'hostname': return ok(HOST);
  case 'whoami': return ok(u.n);
  case 'history': return ok(st.hist.map((h, i) => String(i + 1).padStart(5) + '  ' + h).join('\n'));
  case 'uname': return ok(a.includes('-a') ? `Linux ${HOST} 6.8.0-tssr #1 SMP x86_64 GNU/Linux` : 'Linux');
  case 'nano': case 'vi': case 'vim': return ko(`${c} : éditeur non disponible dans ce simulateur. Écris avec : echo "texte" > fichier (ou >> pour ajouter).`);
  case 'cd': {
    const p = a[0] == null ? u.home : a[0] === '-' ? (st.old || st.cwd) : a[0];
    const r = walk(st, p);
    if (r.err || r.ino == null) return ko(`bash: cd: ${a[0]}: ${r.err || E.noent}`);
    const n = st.fs[r.ino]; if (n.t !== 'd') return ko(`bash: cd: ${a[0]}: ${E.notdir}`);
    if (!can(st, n, 1)) return ko(`bash: cd: ${a[0]}: ${E.acces}`);
    st.old = st.cwd; st.cwd = absOf(st, r.ino); st.seen['cd:' + st.cwd] = true; return ok('');
  }
  case 'ls': {
    const [o, ps] = opts(a); const paths = ps.length ? ps : ['.']; const blocks = [];
    if (o.l) st.seen['ls-l'] = true; if (o.i) st.seen['ls-i'] = true; if (o.l && o.i) st.seen['ls-li'] = true; if (o.a) st.seen['ls-a'] = true;
    const line = (name, ino) => { const n = st.fs[ino]; let s = ''; if (o.i) s += String(ino).padStart(6) + ' '; if (!o.l) return s + name; return s + `${modeStr(n)} ${String(links(st, ino)).padStart(2)} ${uname(st, n.u).padEnd(8)} ${gname(st, n.g).padEnd(8)} ${String(sizeOf(n)).padStart(5)} ${dateStr(n.mt)} ${name}${n.t === 'l' ? ' -> ' + n.l : ''}`; };
    let errs = [];
    for (const p of paths) {
      const r = walk(st, p, !o.l || /\/$/.test(p)); const e = need(r, p); if (e) { errs.push(`ls: impossible d'accéder à '${p}': ${r.err || E.noent}`); continue; }
      const n = st.fs[r.ino];
      if (n.t !== 'd' || o.d) { blocks.push(line(p, r.ino)); continue; }
      if (!can(st, n, 4)) { errs.push(`ls: impossible d'ouvrir le dossier '${p}': ${E.acces}`); continue; }
      st.seen['ls:' + absOf(st, r.ino)] = true;
      let names = Object.keys(n.k).filter(x => o.a || !x.startsWith('.')).sort((x, y) => x.replace(/^\./, '').localeCompare(y.replace(/^\./, '')));
      const ent = names.map(x => [x, n.k[x]]); if (o.a) ent.unshift(['.', r.ino], ['..', n.p]);
      const body = o.l ? ['total ' + ent.length * 4, ...ent.map(([x, i]) => line(x, i))].join('\n') : ent.map(([x, i]) => line(x, i)).join(o.i || st.piped ? '\n' : '  ');
      blocks.push((paths.length > 1 ? p + ' :\n' : '') + body);
    }
    return { out: blocks.join('\n\n') + (blocks.length ? '\n' : ''), err: errs.join('\n') || undefined };
  }
  case 'tree': {
    const p = a[0] || '.'; const r = walk(st, p); const e = need(r, p); if (e) return ko(e);
    const L = [p]; let nd = 0, nf = 0;
    const rec = (ino, pre) => { const n = st.fs[ino]; if (!can(st, n, 4)) return; const ks = Object.keys(n.k).filter(x => !x.startsWith('.')).sort(); ks.forEach((k, i) => { const ch = n.k[k], cn = st.fs[ch], last = i === ks.length - 1; L.push(pre + (last ? '└── ' : '├── ') + k + (cn.t === 'l' ? ' -> ' + cn.l : '')); if (cn.t === 'd') { nd++; rec(ch, pre + (last ? '    ' : '│   ')); } else nf++; }); };
    if (st.fs[r.ino].t === 'd') rec(r.ino, ''); st.seen['tree'] = true; st.seen['tree:' + absOf(st, r.ino)] = true;
    return ok(L.join('\n') + `\n\n${nd} dossiers, ${nf} fichiers`);
  }
  case 'cat': {
    if (!a.length) return ok(input || '');
    let out = '', errs = [];
    for (const p of a) {
      const r = walk(st, p);
      if (r.err || r.ino == null) { errs.push(`cat: ${p}: ${r.err || E.noent}`); st.seen['catfail:' + absPath(st, p)] = st.user; continue; }
      const n = st.fs[r.ino]; if (n.t === 'd') { errs.push(`cat: ${p}: ${E.isdir}`); continue; }
      const ap = absPath(st, p);
      if (!can(st, n, 4)) { errs.push(`cat: ${p}: ${E.acces}`); st.seen['denied:' + ap] = st.user; continue; }
      out += n.d; st.seen['cat:' + ap] = st.user; st.seen['catok:' + ap + ':' + st.user] = true;
    }
    return { out, err: errs.join('\n') || undefined };
  }
  case 'echo': { const n = a[0] === '-n'; return { out: (n ? a.slice(1) : a).join(' ') + (n ? '' : '\n') }; }
  case 'grep': {
    const [o, r] = opts(a); if (!r.length) return ko('Utilisation : grep [OPTION]... MOTIFS [FICHIER]...');
    const pat = o.i ? r[0].toLowerCase() : r[0]; let txt = input || '';
    if (r[1]) { const w = walk(st, r[1]); if (w.err || w.ino == null) return ko(`grep: ${r[1]}: ${w.err || E.noent}`); const n = st.fs[w.ino]; if (!can(st, n, 4)) return ko(`grep: ${r[1]}: ${E.acces}`); txt = n.d || ''; }
    const L = txt.split('\n').filter(l => l && ((o.i ? l.toLowerCase() : l).includes(pat) !== !!o.v)); st.seen['grep'] = true; if (r[1]) st.seen['grep:' + absPath(st, r[1])] = true;
    return ok(L.join('\n'));
  }
  case 'head': case 'tail': {
    let n = 10, f = null; for (let i = 0; i < a.length; i++) { if (a[i] === '-n') n = +a[++i]; else if (/^-\d+$/.test(a[i])) n = +a[i].slice(1); else f = a[i]; }
    let txt = input || ''; if (f) { const w = walk(st, f); if (w.err || w.ino == null) return ko(`${c}: impossible d'ouvrir '${f}' en lecture: ${w.err || E.noent}`); if (!can(st, st.fs[w.ino], 4)) return ko(`${c}: impossible d'ouvrir '${f}' en lecture: ${E.acces}`); txt = st.fs[w.ino].d; }
    const L = txt.replace(/\n$/, '').split('\n'); return ok((c === 'head' ? L.slice(0, n) : L.slice(-n)).join('\n'));
  }
  case 'wc': { let txt = input || ''; const f = a.find(x => !x.startsWith('-')); if (f) { const w = walk(st, f); if (w.err || w.ino == null) return ko(`wc: ${f}: ${w.err || E.noent}`); txt = st.fs[w.ino].d; } const l = (txt.match(/\n/g) || []).length; return ok(a.includes('-l') ? String(l) + (f ? ' ' + f : '') : `${l} ${txt.split(/\s+/).filter(Boolean).length} ${txt.length}${f ? ' ' + f : ''}`); }
  case 'touch': case 'mkdir': {
    const [o, ps] = opts(a); if (!ps.length) return ko(`${c}: opérande manquant`); const errs = [];
    for (const p of ps) {
      if (c === 'mkdir' && o.p) { const ep = expandHome(st, p); let base = ep.startsWith('/') ? '/' : ''; let bad = null; for (const part of ep.split('/').filter(Boolean)) { base = base ? (base.endsWith('/') ? base : base + '/') + part : part; const r = walk(st, base); if (r.err) { bad = r.err; break; } if (r.ino == null) { const dn = st.fs[r.dir]; if (!can(st, dn, 2)) { bad = E.acces; break; } mkdirIn(st, r.dir, r.name, 0o775 & ~(u.uid === 0 ? 0o020 : 0), u.uid, u.gid); } else if (st.fs[r.ino].t !== 'd') { bad = E.exist; break; } } if (bad) errs.push(`mkdir: impossible de créer le dossier « ${p} »: ${bad}`); else st.seen['mkdir:' + absPath(st, p)] = true; continue; }
      const r = walk(st, p);
      if (r.err) { errs.push(c === 'touch' ? `touch: impossible de faire un touch '${p}': ${r.err}` : `mkdir: impossible de créer le dossier « ${p} »: ${r.err}`); continue; }
      if (r.ino != null) { if (c === 'mkdir') errs.push(`mkdir: impossible de créer le dossier « ${p} »: ${E.exist}`); else st.fs[r.ino].mt = Date.now(); continue; }
      const dn = st.fs[r.dir]; if (!can(st, dn, 2)) { errs.push(c === 'touch' ? `touch: impossible de faire un touch '${p}': ${E.acces}` : `mkdir: impossible de créer le dossier « ${p} »: ${E.acces}`); continue; }
      if (c === 'mkdir') mkdirIn(st, r.dir, r.name, 0o775 & ~(u.uid === 0 ? 0o020 : 0), u.uid, u.gid); else mkfileIn(st, r.dir, r.name, 0o664 & ~(u.uid === 0 ? 0o020 : 0), u.uid, u.gid, '');
      st.seen[c + ':' + absPath(st, p)] = true;
    }
    return { out: '', err: errs.join('\n') || undefined };
  }
  case 'rmdir': {
    const errs = []; for (const p of a) { const r = walk(st, p, false); if (r.err || r.ino == null) { errs.push(`rmdir: impossible de supprimer '${p}': ${r.err || E.noent}`); continue; } const n = st.fs[r.ino]; if (n.t !== 'd') { errs.push(`rmdir: impossible de supprimer '${p}': ${E.notdir}`); continue; } if (Object.keys(n.k).length) { errs.push(`rmdir: impossible de supprimer '${p}': ${E.notempty}`); continue; } if (!can(st, st.fs[r.dir], 2)) { errs.push(`rmdir: impossible de supprimer '${p}': ${E.acces}`); continue; } unlink(st, r.dir, r.name); }
    return { out: '', err: errs.join('\n') || undefined };
  }
  case 'rm': {
    const [o, ps] = opts(a); if (!ps.length) return ko('rm: opérande manquant'); const errs = [];
    for (const p of ps) {
      const r = walk(st, p, false); if (r.err || r.ino == null) { if (!o.f) errs.push(`rm: impossible de supprimer '${p}': ${r.err || E.noent}`); continue; }
      const n = st.fs[r.ino]; if (n.t === 'd' && !o.r && !o.R) { errs.push(`rm: impossible de supprimer '${p}': ${E.isdir}`); continue; }
      if (!can(st, st.fs[r.dir], 2)) { errs.push(`rm: impossible de supprimer '${p}': ${E.acces}`); continue; }
      if (r.ino === 1) { errs.push("rm: il est dangereux d'opérer récursivement sur '/'"); continue; }
      const ap = absPath(st, p); const kill = ino => { const x = st.fs[ino]; if (x && x.t === 'd') { for (const k of Object.keys(x.k)) { const ch = x.k[k]; delete x.k[k]; kill(ch); } delete st.fs[ino]; } else if (x && links(st, ino) === 0) delete st.fs[ino]; };
      unlink(st, r.dir, r.name); if (n.t === 'd') kill(r.ino); st.seen['rm:' + ap] = true;
    }
    return { out: '', err: errs.join('\n') || undefined };
  }
  case 'cp': case 'mv': {
    const [o, ps] = opts(a); if (ps.length < 2) return ko(`${c}: opérande de fichier cible manquant après '${ps[0] || ''}'`);
    const dst = ps.pop(); const dr = walk(st, dst); const errs = [];
    const intoDir = dr.ino != null && st.fs[dr.ino].t === 'd';
    if (ps.length > 1 && !intoDir) return ko(`${c}: la cible '${dst}' n'est pas un dossier`);
    for (const p of ps) {
      const r = walk(st, p, c === 'cp'); if (r.err || r.ino == null) { errs.push(`${c}: impossible d'évaluer '${p}': ${r.err || E.noent}`); continue; }
      const n = st.fs[r.ino];
      let tdir, tname; if (intoDir) { tdir = dr.ino; tname = r.name; } else if (dr.err) { errs.push(`${c}: impossible de créer '${dst}': ${dr.err}`); continue; } else { tdir = dr.dir; tname = dr.name; }
      if (!can(st, st.fs[tdir], 2)) { errs.push(`${c}: impossible de créer '${dst}': ${E.acces}`); continue; }
      const ex = st.fs[tdir].k[tname]; if (ex != null && st.fs[ex].t === 'd' && n.t !== 'd') { errs.push(`${c}: impossible d'écraser le dossier '${dst}'`); continue; }
      if (c === 'mv') { if (!can(st, st.fs[r.dir], 2)) { errs.push(`mv: impossible de déplacer '${p}': ${E.acces}`); continue; } if (n.t === 'd') { let x = tdir; while (x !== 1) { if (x === r.ino) break; x = st.fs[x].p; } if (x === r.ino) { errs.push(`mv: impossible de déplacer '${p}' vers un sous-dossier de lui-même`); continue; } } delete st.fs[r.dir].k[r.name]; if (ex != null) unlink(st, tdir, tname); st.fs[tdir].k[tname] = r.ino; if (n.t === 'd') n.p = tdir; }
      else {
        if (!can(st, n, 4)) { errs.push(`cp: impossible d'ouvrir '${p}' en lecture: ${E.acces}`); continue; }
        if (n.t === 'd' && !o.r && !o.R) { errs.push(`cp: -r non spécifié ; omission du dossier '${p}'`); continue; }
        const copy = (ino, dir, name) => { const x = st.fs[ino]; if (x.t === 'd') { const ni = mkdirIn(st, dir, name, x.m, u.uid, u.gid); for (const [k, v] of Object.entries(x.k)) copy(v, ni, k); } else if (dir === tdir && name === tname && ex != null && st.fs[ex].t === 'f') { st.fs[ex].d = x.d; st.fs[ex].mt = Date.now(); } else mkfileIn(st, dir, name, x.m, u.uid, u.gid, x.d); };
        copy(r.ino, tdir, tname);
      }
      st.seen[c + ':' + absPath(st, p) + '>' + absOf(st, tdir).replace(/\/$/, '') + '/' + tname] = true;
    }
    return { out: '', err: errs.join('\n') || undefined };
  }
  case 'ln': {
    const [o, ps] = opts(a); if (ps.length !== 2) return ko('ln: opérande manquant (ln [-s] cible nom_du_lien)');
    const [tgt, name] = ps; const nr = walk(st, name, false); if (nr.err) return ko(`ln: ${name}: ${nr.err}`);
    if (nr.ino != null) return ko(`ln: impossible de créer le lien '${name}': ${E.exist}`);
    if (!can(st, st.fs[nr.dir], 2)) return ko(`ln: impossible de créer le lien '${name}': ${E.acces}`);
    if (o.s) { const ino = mk(st, 'l', 0o777, u.uid, u.gid, { l: tgt }); st.fs[nr.dir].k[nr.name] = ino; st.seen['ln-s'] = true; return ok(''); }
    const tr = walk(st, tgt); if (tr.err || tr.ino == null) return ko(`ln: impossible d'accéder à '${tgt}': ${tr.err || E.noent}`);
    if (st.fs[tr.ino].t === 'd') return ko(`ln: '${tgt}': les liens physiques ne sont pas permis pour les dossiers`);
    st.fs[nr.dir].k[nr.name] = tr.ino; st.seen['ln'] = true; return ok('');
  }
  case 'file': return ok(a.map(p => { const r = walk(st, p, false); if (r.err || r.ino == null) return `${p}: impossible d'ouvrir (${r.err || E.noent})`; const n = st.fs[r.ino]; return `${p}: ` + (n.t === 'd' ? 'directory' : n.t === 'l' ? `symbolic link to ${n.l}` : n.d === '(programme)' ? 'ELF 64-bit LSB executable' : n.d ? 'ASCII text' : 'empty'); }).join('\n'));
  case 'find': {
    const p = a[0] && !a[0].startsWith('-') ? a[0] : '.'; const ni = a.indexOf('-name'); const pat = ni >= 0 ? a[ni + 1] : null; const ti = a.indexOf('-type'); const typ = ti >= 0 ? a[ti + 1] : null;
    const r = walk(st, p); if (r.err || r.ino == null) return ko(`find: '${p}': ${r.err || E.noent}`);
    const re = pat ? new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null;
    const out = [], errs = []; const rec = (ino, path, name) => { const n = st.fs[ino]; if ((!re || re.test(name)) && (!typ || (typ === 'd') === (n.t === 'd') && (typ !== 'l' || n.t === 'l'))) out.push(path); if (n.t === 'd') { if (!can(st, n, 4) || !can(st, n, 1)) { errs.push(`find: '${path}': ${E.acces}`); return; } for (const k of Object.keys(n.k).sort()) rec(n.k[k], path.replace(/\/$/, '') + '/' + k, k); } };
    rec(r.ino, p, p.split('/').filter(Boolean).pop() || p); st.seen['find'] = true;
    return { out: out.join('\n') + (out.length ? '\n' : ''), err: errs.join('\n') || undefined };
  }
  case 'chmod': {
    if (a.length < 2) return ko('chmod: opérande manquant'); const spec = a[0], errs = [];
    for (const p of a.slice(1)) {
      const r = walk(st, p); if (r.err || r.ino == null) { errs.push(`chmod: impossible d'accéder à '${p}': ${r.err || E.noent}`); continue; }
      const n = st.fs[r.ino]; if (u.uid !== 0 && n.u !== u.uid) { errs.push(`chmod: modification des droits de '${p}': ${E.perm}`); continue; }
      if (/^[0-7]{3,4}$/.test(spec)) n.m = parseInt(spec, 8);
      else { let m = n.m; for (const part of spec.split(',')) { const mm = /^([ugoa]*)([+=-])([rwxt]*)$/.exec(part); if (!mm) return ko(`chmod: mode incorrect : « ${spec} »`); const who = mm[1] || 'a'; let bits = 0; for (const w of who.replace('a', 'ugo')) { const sh = { u: 6, g: 3, o: 0 }[w]; for (const x of mm[3]) if (x !== 't') bits |= ({ r: 4, w: 2, x: 1 }[x]) << sh; if (mm[2] === '=') m &= ~(7 << sh); } if (mm[3].includes('t')) bits |= 0o1000; if (mm[2] === '-') m &= ~bits; else m |= bits; } n.m = m; }
      st.seen['chmod:' + absPath(st, p)] = spec;
    }
    return { out: '', err: errs.join('\n') || undefined };
  }
  case 'chown': case 'chgrp': {
    const [o, ps] = opts(a); if (ps.length < 2) return ko(`${c}: opérande manquant`);
    let [us, gs] = c === 'chgrp' ? [null, ps[0]] : ps[0].split(/[:.]/); const nu = us ? U(st, us) : null, ng = gs ? G(st, gs) : null;
    if (us && !nu) return ko(`chown: utilisateur incorrect : « ${ps[0]} »`); if (gs && !ng) return ko(`${c}: groupe incorrect : « ${gs} »`);
    const errs = [];
    for (const p of ps.slice(1)) {
      const r = walk(st, p); if (r.err || r.ino == null) { errs.push(`${c}: impossible d'accéder à '${p}': ${r.err || E.noent}`); continue; }
      const n = st.fs[r.ino];
      if (u.uid !== 0 && (nu || n.u !== u.uid || (ng && !gidsOf(st, u).includes(ng.gid)))) { errs.push(`${c}: modification du propriétaire de '${p}': ${E.perm}`); continue; }
      const apply = ino => { const x = st.fs[ino]; if (nu) x.u = nu.uid; if (ng) x.g = ng.gid; if (o.R && x.t === 'd') Object.values(x.k).forEach(apply); }; apply(r.ino);
      st.seen[c + ':' + absPath(st, p)] = true;
    }
    return { out: '', err: errs.join('\n') || undefined };
  }
  case 'id': case 'groups': {
    const t = a[0] ? U(st, a[0]) : u; if (!t) return ko(`${c}: '${a[0]}' : utilisateur inexistant`);
    st.seen[c + ':' + t.n] = true; const gs = gidsOf(st, t);
    if (c === 'groups') return ok((a[0] ? t.n + ' : ' : '') + gs.map(g => gname(st, g)).join(' '));
    return ok(`uid=${t.uid}(${t.n}) gid=${t.gid}(${gname(st, t.gid)}) groupes=${gs.map(g => `${g}(${gname(st, g)})`).join(',')}`);
  }
  case 'sudo': {
    if (!a.length) return ko('usage: sudo commande');
    if (u.uid !== 0 && !G(st, 'sudo').m.includes(u.n)) { st.seen['sudo-refus:' + u.n] = true; return ko(`${u.n} n'est pas dans le fichier sudoers.`); }
    if (a[0] === '-i' || (a[0] === 'su' && a.length === 1)) { st.stack.push({ user: st.user, cwd: st.cwd }); st.user = 'root'; st.cwd = '/root'; return ok(''); }
    const save = st.user; st.user = 'root'; let r; try { r = cmd(st, a, input, bg); } finally { if (st.user === 'root' && !(a[0] === 'su')) st.user = save; }
    st.seen['sudo:' + a[0]] = true; return r;
  }
  case 'su': {
    const dash = a[0] === '-' || a[0] === '-l'; const name = (dash ? a[1] : a[0]) || 'root'; const t = U(st, name);
    if (!t) return ko(`su : l'utilisateur ${name} n'existe pas`);
    const go = () => { st.stack.push({ user: st.user, cwd: st.cwd }); st.user = t.n; if (dash) st.cwd = t.home; st.seen['su:' + t.n] = true; return ''; };
    if (u.uid === 0) return ok(go());
    if (!t.pw) { st.pend = { prompt: 'Mot de passe : ', secret: true, fn: () => 'su : Échec de l\'authentification' + (t.uid === 0 ? '\n(Sur Ubuntu, le compte root est verrouillé : utilise sudo -i ou sudo commande.)' : '') }; return ok(''); }
    st.pend = { prompt: 'Mot de passe : ', secret: true, fn: pw => pw === t.pw ? go() : 'su : Échec de l\'authentification' }; return ok('');
  }
  case 'exit': case 'logout': {
    if (!st.stack.length) return ko('Ceci est le shell principal du lab : il ne se ferme pas.');
    const s = st.stack.pop(); st.user = s.user; st.cwd = s.cwd; return ok('déconnexion');
  }
  case 'passwd': {
    const t = a[0] ? U(st, a[0]) : u; if (!t) return ko(`passwd : l'utilisateur « ${a[0]} » n'existe pas`);
    if (t !== u && u.uid !== 0) return ko('passwd : Vous ne pouvez pas afficher ou modifier les informations de mot de passe pour ' + t.n + '.');
    st.pend = { prompt: 'Nouveau mot de passe : ', secret: true, fn: p1 => { st.pend = { prompt: 'Retapez le nouveau mot de passe : ', secret: true, fn: p2 => { if (p1 !== p2) return 'Les mots de passe ne correspondent pas.\npasswd : Erreur de manipulation du jeton d\'authentification'; if (!p1) return 'Aucun mot de passe fourni.'; t.pw = p1; syncEtc(st); st.seen['passwd:' + t.n] = true; return 'passwd : le mot de passe a été mis à jour avec succès'; } }; return ''; } };
    return ok('');
  }
  case 'useradd': case 'userdel': case 'usermod': case 'groupadd': case 'groupdel': {
    if (u.uid !== 0) return ko(`${c} : Permission non accordée.\n${c} : impossible de verrouiller /etc/passwd ; veuillez réessayer plus tard.\n(Il faut être root : sudo ${args.join(' ')})`);
    if (c === 'groupadd') { const n = a.find(x => !x.startsWith('-')); if (!n) return ko('Utilisation : groupadd [options] GROUPE'); if (G(st, n)) return ko(`groupadd : le groupe « ${n} » existe déjà`); const gid = Math.max(1000, ...st.groups.map(g => g.gid)) + 1; st.groups.push({ n, gid, m: [] }); syncEtc(st); st.seen['groupadd:' + n] = true; return ok(''); }
    if (c === 'groupdel') { const g = G(st, a[0]); if (!g) return ko(`groupdel : le groupe « ${a[0]} » n'existe pas`); st.groups = st.groups.filter(x => x !== g); syncEtc(st); return ok(''); }
    if (c === 'useradd') {
      let m = false, g = null, gl = [], n = null; for (let i = 0; i < a.length; i++) { if (a[i] === '-m') m = true; else if (a[i] === '-g') g = a[++i]; else if (a[i] === '-G') gl = (a[++i] || '').split(','); else if (a[i] === '-s' || a[i] === '-d' || a[i] === '-c') i++; else n = a[i]; }
      if (!n) return ko('Utilisation : useradd [options] IDENTIFIANT'); if (U(st, n)) return ko(`useradd : l'utilisateur « ${n} » existe déjà`);
      if (g && !G(st, g)) return ko(`useradd : le groupe « ${g} » n'existe pas`); for (const x of gl) if (!G(st, x)) return ko(`useradd : le groupe « ${x} » n'existe pas`);
      const uid = Math.max(1000, ...st.users.map(x => x.uid)) + 1; let gid;
      if (g) gid = G(st, g).gid; else { if (G(st, n)) return ko(`useradd : le groupe ${n} existe. Si vous voulez ajouter cet utilisateur à ce groupe, utilisez -g.`); gid = Math.max(uid, ...st.groups.map(x => x.gid + 1)); st.groups.push({ n, gid, m: [] }); }
      gl.forEach(x => G(st, x).m.push(n)); const home = '/home/' + n; st.users.push({ n, uid, gid, home, pw: null });
      if (m) { const hr = walk(st, '/home'); const h = mkdirIn(st, hr.ino, n, 0o750, uid, gid); mkfileIn(st, h, '.bashrc', 0o644, uid, gid, '# Configuration du shell bash\n'); }
      syncEtc(st); st.seen['useradd:' + n] = m ? 'm' : true; return ok('');
    }
    if (c === 'userdel') { const r = a.includes('-r'); const n = a.find(x => !x.startsWith('-')); const t = U(st, n); if (!t) return ko(`userdel : l'utilisateur « ${n} » n'existe pas`); if (t.uid === 0) return ko('userdel : impossible de supprimer root'); st.users = st.users.filter(x => x !== t); st.groups.forEach(g => g.m = g.m.filter(x => x !== n)); const own = st.groups.find(g => g.gid === t.gid && g.n === n); if (own) st.groups = st.groups.filter(g => g !== own); if (r) { const hr = walk(st, t.home); if (hr.ino != null) { cmd(st, ['rm', '-r', t.home]); } } syncEtc(st); return ok(''); }
    // usermod
    let ag = false, gl = null, n = null; for (let i = 0; i < a.length; i++) { if (a[i] === '-aG' || a[i] === '-Ga') { ag = true; gl = a[++i]; } else if (a[i] === '-a') ag = true; else if (a[i] === '-G') gl = a[++i]; else n = a[i]; }
    const t = U(st, n); if (!t) return ko(`usermod : l'utilisateur « ${n} » n'existe pas`); if (!gl) return ko('Utilisation : usermod -aG GROUPE IDENTIFIANT');
    const names = gl.split(','); for (const x of names) if (!G(st, x)) return ko(`usermod : le groupe « ${x} » n'existe pas`);
    if (!ag) { st.groups.forEach(g => g.m = g.m.filter(x => x !== n)); st.seen['usermod-G-sans-a'] = true; }
    names.forEach(x => { const g = G(st, x); if (!g.m.includes(n)) g.m.push(n); }); syncEtc(st); st.seen['usermod:' + n + ':' + names.join(',')] = true; return ok('');
  }
  case 'ps': {
    const all = a.some(x => /^(-e|-ef|aux|-aux|ax|-A)$/.test(x)); const L = [];
    const mine = st.procs.filter(p => all || (p.u === u.uid && p.c !== 'init'));
    if (all && a.some(x => /aux/.test(x))) { L.push('USER         PID  %CPU %MEM COMMAND'); for (const p of st.procs) L.push(uname(st, p.u).padEnd(10) + String(p.pid).padStart(6) + '   0.0  0.1 ' + p.c); L.push(u.n.padEnd(10) + String(st.nextPid).padStart(6) + '   0.0  0.0 ps aux'); }
    else if (all) { L.push('UID          PID    PPID  CMD'); for (const p of st.procs) L.push(uname(st, p.u).padEnd(10) + String(p.pid).padStart(6) + String(p.pp).padStart(8) + '  ' + p.c); L.push(u.n.padEnd(10) + String(st.nextPid).padStart(6) + String(845).padStart(8) + '  ps ' + a.join(' ')); }
    else { L.push('    PID TTY          TIME CMD'); for (const p of mine) L.push(String(p.pid).padStart(7) + ' pts/0    00:00:00 ' + p.c); L.push(String(st.nextPid).padStart(7) + ' pts/0    00:00:00 ps'); }
    st.seen[all ? 'ps-all' : 'ps'] = true; return ok(L.join('\n'));
  }
  case 'pstree': {
    const L = []; const kids = pid => st.procs.filter(p => p.pp === pid).sort((x, y) => x.pid - y.pid);
    const showPid = a.includes('-p');
    const lab = p => p.c + (showPid ? `(${p.pid})` : '');
    // une ligne par processus, indentée sous son parent
    const out = []; const draw = (p, pre, isLast, root) => { out.push(root ? lab(p) : pre + (isLast ? '└─' : '├─') + lab(p)); const ks = kids(p.pid); ks.forEach((k, i) => draw(k, root ? '' : pre + (isLast ? '  ' : '│ '), i === ks.length - 1, false)); };
    const init = st.procs.find(p => p.pid === 1); draw(init, '', true, true); st.seen['pstree'] = true; return ok(out.join('\n'));
  }
  case 'kill': {
    const ps = a.filter(x => !/^-/.test(x)); if (!ps.length) return ko('kill : utilisation : kill [-s sigspec | -n signum | -sigspec] pid');
    const errs = [];
    for (const x of ps) {
      const pid = +x; const p = st.procs.find(q => q.pid === pid);
      if (!p) { errs.push(`bash: kill: (${x}) - Aucun processus de ce type`); continue; }
      if (u.uid !== 0 && p.u !== u.uid) { errs.push(`bash: kill: (${x}) - ${E.perm}`); st.seen['kill-refus:' + pid] = true; continue; }
      if (pid === 1) { errs.push(u.uid === 0 ? '(init ignore ce signal : le processus 1 ne peut pas être tué)' : `bash: kill: (1) - ${E.perm}`); continue; }
      if (p.c === 'bash' && p.pid === 845) { errs.push('(Tu allais fermer ton propre shell : ce simulateur l\'empêche.)'); continue; }
      st.procs = st.procs.filter(q => q !== p); st.procs.forEach(q => { if (q.pp === pid) { q.pp = 1; st.seen['orphelin:' + q.pid] = true; } }); st.seen['kill:' + p.c + ':' + pid] = true;
    }
    return { out: '', err: errs.join('\n') || undefined };
  }
  case 'sleep': { if (!bg) return ok('(Sans « & », le terminal attendrait la fin. Essaie : sleep 300 &)'); const pid = ++st.nextPid; st.procs.push({ pid, pp: 845, u: u.uid, c: 'sleep ' + (a[0] || '') }); st.nextPid++; return ok(`[1] ${pid}`); }
  case '':
    return ok('');
  default:
    if (/^\.?\.?\//.test(c)) { const r = walk(st, c); if (r.err || r.ino == null) return ko(`bash: ${c}: ${r.err || E.noent}`); const n = st.fs[r.ino]; if (n.t === 'd') return ko(`bash: ${c}: ${E.isdir}`); if (!can(st, n, 1) || !can(st, n, 4)) { st.seen['exec-refus:' + absPath(st, c)] = true; return ko(`bash: ${c}: ${E.acces}`); } st.seen['exec:' + absPath(st, c)] = st.user; return ok(n.d.split('\n').filter(l => /^echo /.test(l)).map(l => l.slice(5).replace(/^["']|["']$/g, '')).join('\n') || '(le script s\'exécute)'); }
    return ko(`${c} : commande introuvable` + (HELP[c.toLowerCase()] ? ' (Linux distingue les majuscules : tape ' + c.toLowerCase() + ')' : ''));
  }
}

function exec(st, line) {
  if (st.pend) { const p = st.pend; st.pend = null; const r = p.fn(line); return { out: r || '' }; }
  const r = run(st, line); if (r && r.clear) return { out: '', clear: true };
  return { out: r };
}
function complete(st, line) {
  const m = /^(.*?)(\S*)$/.exec(line); const before = m[1], word = m[2];
  if (!before.trim()) { const c = Object.keys(HELP).filter(k => k.startsWith(word)); return c.length === 1 ? before + c[0] + ' ' : line; }
  const i = word.lastIndexOf('/'); const base = i < 0 ? '' : word.slice(0, i + 1), part = word.slice(i + 1);
  const r = walk(st, base || '.'); if (r.err || r.ino == null || st.fs[r.ino].t !== 'd' || !can(st, st.fs[r.ino], 4)) return line;
  const c = Object.keys(st.fs[r.ino].k).filter(n => n.startsWith(part) && (part.startsWith('.') || !n.startsWith('.')));
  if (!c.length) return line;
  if (c.length === 1) { const n = st.fs[st.fs[r.ino].k[c[0]]]; return before + base + c[0] + (n.t === 'd' ? '/' : ' '); }
  let pre = c[0]; for (const x of c) while (!x.startsWith(pre)) pre = pre.slice(0, -1); return before + base + pre;
}
function node(st, path, as = 'root') { const save = st.user, sc = st.cwd; st.user = as; const r = walk(st, path, false); st.user = save; st.cwd = sc; return r.ino != null ? st.fs[r.ino] : null; }
return { modeStr, newSys, exec, prompt, complete, node, U, G, gidsOf, links, walk, syncEtc, HELP, cur: st => cur(st) };
})();
if (typeof module !== 'undefined') module.exports = LinuxSim;

/* =====================================================================
   Labs Linux (vérifiés automatiquement) — notions du cours « Initiation à Linux »
   ===================================================================== */
const LinuxLabs = (() => {
const L = LinuxSim;
const nd = (st, p) => L.node(st, p);
const H = '/home/dimitri';
const LABS = [
{ id: 'arbo', n: 1, niv: 1, titre: "Se repérer dans l'arborescence", src: 'Cours Initiation à Linux, p. 12 et 17-18',
  intro: "Sous Linux, tout est fichier, et tout part d'une seule racine « / ». Promène-toi dans les dossiers vus en cours.",
  setup: st => st,
  tasks: [
    ['Affiche le dossier où tu te trouves.', 'pwd', st => !!st.seen.pwd],
    ['Liste le contenu de la racine /.', 'ls /', st => !!st.seen['ls:/']],
    ['Va dans le dossier de configuration du système et liste-le.', 'cd /etc\nls', st => !!st.seen['cd:/etc'] && !!st.seen['ls:/etc']],
    ['Affiche la liste des utilisateurs (fichier /etc/passwd).', 'cat /etc/passwd\n(une ligne par utilisateur : nom, UID, GID, dossier personnel, shell)', st => !!st.seen['cat:/etc/passwd']],
    ['Liste le dossier des périphériques.', 'ls /dev\n(tout est fichier : même un disque, comme sda)', st => !!st.seen['ls:/dev']],
    ['Reviens dans ton dossier personnel et affiche aussi les fichiers cachés.', 'cd   (ou cd ~)\nls -a\n(les fichiers qui commencent par un point sont cachés)', st => st.cwd === H && !!st.seen['ls-a']],
    ['Affiche l\'arborescence de /home.', 'tree /home', st => !!st.seen.tree]] },
{ id: 'fich', n: 2, niv: 2, titre: 'Fichiers et dossiers', src: 'Cours Initiation à Linux, p. 17-19',
  intro: "Crée une petite arborescence de révision dans ton dossier personnel, puis manipule des fichiers.",
  setup: st => { L.exec(st, 'echo "a supprimer" > brouillon.txt'); st.hist = []; st.seen = {}; return st; },
  tasks: [
    ['Crée les dossiers ~/tssr/cours (avec ses parents) et ~/tssr/archives.', 'mkdir -p ~/tssr/cours\nmkdir ~/tssr/archives', st => { const c = nd(st, H + '/tssr/cours'), a = nd(st, H + '/tssr/archives') || nd(st, H + '/tssr/anciens'); return !!c && c.t === 'd' && !!a && a.t === 'd'; }],
    ['Écris « Tout est fichier » dans ~/tssr/cours/linux.txt.', 'echo "Tout est fichier" > ~/tssr/cours/linux.txt', st => { const n = nd(st, H + '/tssr/cours/linux.txt'); return !!n && /tout est fichier/i.test(n.d); }],
    ['Ajoute une 2e ligne « Linux est multi-utilisateur » sans effacer la première.', 'echo "Linux est multi-utilisateur" >> ~/tssr/cours/linux.txt\n(>> ajoute, > écrase)', st => { const n = nd(st, H + '/tssr/cours/linux.txt'); return !!n && /tout est fichier/i.test(n.d) && /multi-utilisateur/i.test(n.d); }],
    ['Copie linux.txt dans ~/tssr/archives sous le nom linux_sauvegarde.txt.', 'cp ~/tssr/cours/linux.txt ~/tssr/archives/linux_sauvegarde.txt', st => { const n = nd(st, H + '/tssr/archives/linux_sauvegarde.txt') || nd(st, H + '/tssr/anciens/linux_sauvegarde.txt'); return !!n && /multi-utilisateur/i.test(n.d); }],
    ['Renomme ~/tssr/archives en ~/tssr/anciens.', 'mv ~/tssr/archives ~/tssr/anciens', st => !nd(st, H + '/tssr/archives') && !!nd(st, H + '/tssr/anciens/linux_sauvegarde.txt')],
    ['Supprime le fichier brouillon.txt de ton dossier personnel.', 'rm ~/brouillon.txt', st => !nd(st, H + '/brouillon.txt')],
    ['Affiche le contenu de linux.txt.', 'cat ~/tssr/cours/linux.txt', st => !!st.seen['cat:' + H + '/tssr/cours/linux.txt']]] },
{ id: 'droits', n: 3, niv: 3, titre: 'Les droits UGO', src: 'Cours Initiation à Linux, p. 22-25',
  intro: "Chaque fichier a des droits pour le propriétaire (u), le groupe (g) et les autres (o) : r = 4, w = 2, x = 1. Alice (mot de passe : alice) est une autre utilisatrice de la machine.",
  setup: st => { L.exec(st, 'echo "echo Bonjour TSSR" > script.sh'); L.exec(st, 'echo "mon mot de passe de messagerie" > secret.txt'); L.exec(st, 'chmod 755 ~'); st.hist = []; st.seen = {}; return st; },
  tasks: [
    ['Affiche les droits détaillés de ton dossier personnel.', 'ls -l', st => !!st.seen['ls-l']],
    ['Essaie de lancer ./script.sh : refusé, il n\'est pas exécutable.', './script.sh', st => !!st.seen['exec-refus:' + H + '/script.sh'] || !!st.seen['exec:' + H + '/script.sh']],
    ['Donne au script les droits de l\'exemple du cours : propriétaire 111, groupe 100, autres 101.', 'chmod 745 script.sh\n(111 = 7, 100 = 4, 101 = 5)', st => { const n = nd(st, H + '/script.sh'); return !!n && n.m === 0o745; }],
    ['Lance le script.', './script.sh', st => !!st.seen['exec:' + H + '/script.sh']],
    ['Rends secret.txt lisible et modifiable par toi seul.', 'chmod 600 secret.txt\n(ou chmod go-rwx secret.txt)', st => { const n = nd(st, H + '/secret.txt'); return !!n && n.m === 0o600; }],
    ['Deviens alice et essaie de lire ton secret : refusé.', 'su - alice   (mot de passe : alice)\ncat /home/dimitri/secret.txt', st => st.seen['denied:' + H + '/secret.txt'] === 'alice'],
    ['Toujours en alice, lis script.sh : autorisé, car les « autres » ont r.', 'cat /home/dimitri/script.sh\npuis exit', st => !!st.seen['catok:' + H + '/script.sh:alice']],
    ['Reviens en dimitri.', 'exit', st => st.user === 'dimitri' && !!st.seen['su:alice']]] },
{ id: 'users', n: 4, niv: 3, titre: 'Utilisateurs et groupes', src: 'Cours Initiation à Linux, p. 22-25',
  intro: "Crée un compte et un dossier partagé pour le service comptabilité. Ces commandes demandent les droits root : utilise sudo.",
  setup: st => st,
  tasks: [
    ['Essaie de lire /etc/shadow (les mots de passe chiffrés) : refusé.', 'cat /etc/shadow', st => !!st.seen['denied:/etc/shadow']],
    ['Crée l\'utilisateur bob avec son dossier personnel.', 'sudo useradd -m bob', st => !!L.U(st, 'bob') && !!nd(st, '/home/bob')],
    ['Crée le groupe compta.', 'sudo groupadd compta', st => !!L.G(st, 'compta')],
    ['Ajoute bob au groupe compta, sans lui retirer ses autres groupes.', 'sudo usermod -aG compta bob\n(sans -a, -G remplacerait tous ses groupes secondaires)', st => !!L.G(st, 'compta') && L.G(st, 'compta').m.includes('bob')],
    ['Vérifie l\'identité et les groupes de bob.', 'id bob', st => !!st.seen['id:bob']],
    ['Crée /srv/compta, donne-le à root et au groupe compta.', 'sudo mkdir /srv/compta\nsudo chown root:compta /srv/compta', st => { const n = nd(st, '/srv/compta'); return !!n && n.u === 0 && L.G(st, 'compta') && n.g === L.G(st, 'compta').gid; }],
    ['Droits : tout pour le propriétaire et le groupe, rien pour les autres.', 'sudo chmod 770 /srv/compta', st => { const n = nd(st, '/srv/compta'); return !!n && n.m === 0o770; }],
    ['Vérifie la ligne de compta dans /etc/group.', 'grep compta /etc/group', st => !!st.seen['grep:/etc/group']]] },
{ id: 'liens', n: 5, niv: 4, titre: 'Inodes et liens', src: 'Cours Initiation à Linux, p. 19-20',
  intro: "Un fichier est identifié par un inode. Un lien physique est un autre nom pour le même inode ; un lien symbolique pointe vers un chemin.",
  setup: st => { L.exec(st, 'echo "Notes de cours Linux" > cours.txt'); st.hist = []; st.seen = {}; return st; },
  tasks: [
    ['Crée un lien physique cours_dur vers cours.txt.', 'ln cours.txt cours_dur', st => { const a = L.walk(st, H + '/cours_dur', false); return a.ino != null && st.fs[a.ino].t === 'f' && !!st.seen.ln; }],
    ['Crée un lien symbolique cours_sym vers cours.txt.', 'ln -s cours.txt cours_sym', st => { const a = L.walk(st, H + '/cours_sym', false); return a.ino != null && st.fs[a.ino].t === 'l'; }],
    ['Affiche les numéros d\'inode : cours.txt et cours_dur ont le même.', 'ls -li', st => !!st.seen['ls-li']],
    ['Supprime cours.txt.', 'rm cours.txt', st => !nd(st, H + '/cours.txt') && !!st.seen['rm:' + H + '/cours.txt']],
    ['Lis cours_dur : le contenu existe toujours (l\'inode a encore un nom).', 'cat cours_dur', st => !!st.seen['cat:' + H + '/cours_dur']],
    ['Lis cours_sym : le lien est cassé (son chemin n\'existe plus).', 'cat cours_sym', st => !!st.seen['catfail:' + H + '/cours_sym']]] },
{ id: 'proc', n: 6, niv: 4, titre: 'Processus', src: 'Cours Initiation à Linux, p. 26-27',
  intro: "Chaque programme lancé devient un processus avec un numéro (PID). Les processus forment un arbre dont la racine est init (PID 1).",
  setup: st => { st.procs.push({ pid: 880, pp: 845, u: 1000, c: 'lanceur.sh' }, { pid: 881, pp: 880, u: 1000, c: 'calcul' }, { pid: 901, pp: 845, u: 1000, c: 'tache_bloquee' }); return st; },
  tasks: [
    ['Liste tous les processus de la machine, avec leur parent (PPID).', 'ps -ef', st => !!st.seen['ps-all']],
    ['Affiche l\'arbre des processus avec leurs numéros.', 'pstree -p\n(init est la racine)', st => !!st.seen.pstree],
    ['Essaie d\'arrêter le daemon sshd (PID 312) : refusé, il appartient à root.', 'kill 312', st => !!st.seen['kill-refus:312']],
    ['Arrête le processus tache_bloquee.', 'kill 901', st => !st.procs.some(p => p.pid === 901)],
    ['Arrête lanceur.sh (PID 880) mais pas son enfant calcul.', 'kill 880', st => !st.procs.some(p => p.pid === 880) && st.procs.some(p => p.pid === 881)],
    ['Vérifie : calcul, devenu orphelin, est rattaché à init.', 'pstree -p   (ou ps -ef : son PPID vaut 1)', st => { const p = st.procs.find(x => x.pid === 881); return !!p && p.pp === 1 && !!st.seen['orphelin:881'] && (!!st.seen.pstree); }],
    ['Lance sleep 300 en arrière-plan, puis vérifie qu\'il apparaît.', 'sleep 300 &\nps', st => st.procs.some(p => /^sleep/.test(p.c))]] },
{ id: 'libre', n: 7, niv: 0, titre: 'Bac à sable', src: '',
  intro: "Aucune consigne : entraîne-toi librement. Tape help pour la liste des commandes.", setup: st => st, tasks: [] },
];

/* ---------- Coach Linux : explique en français pourquoi une commande échoue, et comment corriger ---------- */
const WIN = { dir: 'ls', cls: 'clear', type: 'cat', copy: 'cp', move: 'mv', del: 'rm', erase: 'rm', md: 'mkdir', rd: 'rmdir', ren: 'mv', ipconfig: 'ip a', tracert: 'traceroute', findstr: 'grep', tasklist: 'ps', taskkill: 'kill', where: 'which', net: 'id / groups' };
function coach(st, b, raw, out) {
  const c = raw.trim(), o = String(out || ''), w = c.split(/\s+/), c0 = (w[0] === 'sudo' ? w[1] : w[0]) || '', T = [];
  if (!c || b.pend) { if (b.pend && /Échec de l'authentification/.test(o)) T.push("Mot de passe incorrect. Dans ce simulateur : dimitri = tssr, alice = alice. Rien ne s'affiche pendant qu'on tape un mot de passe : c'est normal sous Linux, tape-le quand même puis Entrée."); return T.join('\n\n'); }
  const who = L.cur(st).n;
  if (/commande introuvable/.test(o)) { const lw = c0.toLowerCase();
    T.push(WIN[lw] ? `« ${c0} » est une commande Windows. Sous Linux, on utilise : ${WIN[lw]}.` : L.HELP[lw] && lw !== c0 ? `Linux fait la différence entre majuscules et minuscules : tape ${lw}, tout en minuscules.` : `« ${c0} » n'existe pas (faute de frappe ?). Tape help pour la liste des commandes, ou le début du nom puis Tab pour le compléter.`); }
  if (/Aucun fichier ou dossier de ce type/.test(o)) T.push(c0 === 'mkdir' && !/-p/.test(c) ? "Le dossier parent n'existe pas encore. mkdir -p crée tout le chemin d'un coup (ex. mkdir -p ~/tssr/cours)." : `Ce chemin n'existe pas. Vérifie : où tu es (pwd), ce qu'il y a ici (ls), l'orthographe (Tab complète les noms). Un chemin absolu commence par / (depuis la racine) ; un chemin relatif part du dossier où tu es ; ~ = ton dossier personnel (/home/${who === 'root' ? 'dimitri' : who}).`);
  if (/Permission non accordée/.test(o)) {
    if (/^\.\//.test(c0) || /^\//.test(c0) && !/^(cat|ls)/.test(c0)) T.push("Le fichier n'a pas le droit d'exécution (x) pour toi. Regarde ses droits avec ls -l, puis donne-lui x : chmod u+x fichier (ou un nombre, ex. chmod 755 : 7 = rwx pour le propriétaire).");
    else if (/^(useradd|userdel|usermod|groupadd|groupdel)$/.test(c0)) T.push(`Créer ou modifier des comptes est réservé à root (l'administrateur). Ajoute sudo devant : sudo ${c}`);
    else T.push(`Tu es connecté en tant que ${who} (whoami) et tes droits ne suffisent pas. Regarde les droits avec ls -l : ils se lisent en 3 groupes rwx (propriétaire, groupe, autres) ; r = lire, w = écrire, x = exécuter (ou entrer dans un dossier). Si c'est ton fichier : chmod ; si c'est un fichier du système : sudo devant la commande.`); }
  if (/n'est pas dans le fichier sudoers/.test(o)) T.push(`${who} n'a pas le droit d'utiliser sudo : seuls les membres du groupe sudo l'ont (dimitri en fait partie). Reviens en dimitri avec exit.`);
  if (/Opération non permise/.test(o)) T.push(c0 === 'kill' ? "Ce processus appartient à un autre utilisateur (souvent root) : on ne peut arrêter que ses propres processus. ps -ef montre le propriétaire (colonne UID)." : "Cette opération est réservée à root ou au propriétaire du fichier. Essaie avec sudo devant.");
  if (/N'est pas un dossier/.test(o)) T.push("C'est un fichier, pas un dossier : on ne peut pas y entrer avec cd. Pour lire un fichier : cat ; pour voir les dossiers : ls -l (les dossiers commencent par d).");
  if (/: est un dossier/.test(o)) T.push(c0 === 'rm' ? "rm seul ne supprime que des fichiers. Pour un dossier et tout son contenu : rm -r dossier (attention, sans corbeille). Pour un dossier vide : rmdir." : "C'est un dossier, pas un fichier : pour voir son contenu, ls ; cat ne lit que des fichiers.");
  if (/Le dossier n'est pas vide/.test(o)) T.push("rmdir ne supprime que les dossiers vides. Vide-le d'abord, ou supprime-le avec tout son contenu : rm -r dossier.");
  if (/Le fichier existe/.test(o)) T.push("Ce nom est déjà pris dans ce dossier. Choisis un autre nom, ou supprime d'abord l'ancien (rm).");
  if (/opérande (de fichier cible )?manquant|Utilisation :|usage:/.test(o)) T.push(`Il manque quelque chose après ${c0} : en général le nom du fichier, du dossier ou de l'utilisateur. Exemples : mkdir dossier ; cp source destination ; chmod 755 fichier. help rappelle à quoi sert chaque commande.`);
  if (/mode incorrect/.test(o)) T.push("Le mode de chmod s'écrit en chiffres (3 chiffres : propriétaire, groupe, autres ; r = 4, w = 2, x = 1 ; ex. 754 = rwx r-x r--) ou en lettres (u, g, o, a + ou - r, w, x ; ex. chmod g+w fichier).");
  if (/(utilisateur|groupe) incorrect|n'existe pas|utilisateur inexistant/.test(o)) T.push("Ce compte ou ce groupe n'existe pas : vérifie l'orthographe. La liste des utilisateurs est dans /etc/passwd, celle des groupes dans /etc/group (cat ou grep). On les crée avec sudo useradd -m nom / sudo groupadd nom.");
  if (/existe déjà/.test(o)) T.push("Il existe déjà : pas besoin de le recréer. Passe à l'étape suivante (vérifie avec id nom ou grep nom /etc/group).");
  if (/erreur de syntaxe près du symbole/.test(o)) T.push("Il manque quelque chose autour de > , >> ou | : après > il faut un nom de fichier (echo texte > fichier.txt), et de chaque côté de | une commande (ls | grep txt).");
  if (/les liens physiques ne sont pas permis pour les dossiers/.test(o)) T.push("Un lien physique ne peut pas viser un dossier. Pour un dossier, fais un lien symbolique : ln -s cible nom_du_lien.");
  if (/la cible .* n'est pas un dossier/.test(o)) T.push("Avec plusieurs fichiers à copier ou déplacer, la destination (le dernier mot) doit être un dossier existant.");
  return [...new Set(T)].join('\n\n');
}
// Indices : 1) la méthode (ce que font les commandes, sans les écrire) ; 2) la solution + le rôle de chaque commande
function cmdsIn(sol) { const out = []; for (const line of String(sol).split('\n')) { const m = /^\s*(?:\(?ou\s+)?(?:sudo\s+)?([a-z][\w-]*)/.exec(line.replace(/^.*?:\s+(?=[a-z])/, '')); if (m && L.HELP[m[1]] && !out.includes(m[1])) out.push(m[1]); } return out; }
const rappel = t => { const C = cmdsIn(t[1]); return 'Méthode (sans la réponse) :\n' + (C.length ? C.map((c, i) => `${i + 1}) une commande qui ${L.HELP[c].replace(/\s*\(.*?\)/g, '')}`).join('\n') : 'relis la consigne : de quel fichier ou dossier parle-t-on ?') + (/sudo/.test(t[1]) ? '\nAttention : il faut les droits root (l\'administrateur).' : '') + '\nAstuce : help liste les commandes, Tab complète les noms.'; };
const solExplain = t => t[1] + (cmdsIn(t[1]).length ? '\n\nCe que fait chaque commande :\n' + cmdsIn(t[1]).map(c => `• ${c} : ${L.HELP[c]}`).join('\n') : '') + (/sudo/.test(t[1]) ? '\n• sudo : exécute la commande en tant que root (administrateur).' : '');
return { LABS, coach, rappel, solExplain };
})();
if (typeof module !== 'undefined') { module.exports.LABS = LinuxLabs.LABS; module.exports.Labs = LinuxLabs; }

/* =====================================================================
   Interface (section #linux)
   ===================================================================== */
if (typeof document !== 'undefined') (function () {
  const root = document.getElementById('linux'); if (!root) return;
  const S = LinuxSim, LL = LinuxLabs, LABS = LinuxLabs.LABS;
  let COL = null; const ici = () => COL ? [root, ...COL.racines()] : [root];   // la CLI ou les consignes peuvent être dans une autre fenêtre
  const q = s => { for (const r of ici()) { const e = r.querySelector(s); if (e) return e; } return null; }, qa = s => ici().flatMap(r => [...r.querySelectorAll(s)]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'tssr2-linux'; let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  ST.labs = ST.labs || {};
  const out = q('#lxOut'), inp = q('#lxIn'), ps = q('#lxPs');
  let lab, st, screen = '', hpos = 0, showAll = false, armReset = false;
  /* L'appli peut être ouverte dans deux fenêtres : on reprend les labs enregistrés par l'autre avant d'afficher ou d'enregistrer. garde : le lab en cours ici reste tel quel. */
  let TXT = null, vieux = false; try { TXT = localStorage.getItem(KEY); } catch (e) { }
  const relit = garde => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return false; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
    n.labs = n.labs || {}; if (garde && lab && ST.labs[lab.id]) n.labs[lab.id] = ST.labs[lab.id]; ST.labs = n.labs; TXT = t; return true; };
  const save = () => { try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { st: JSON.stringify(st, (k, v) => k === 'pend' ? undefined : v) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } if (RET) RET.note(ST.labs[lab.id].st, fait); };
  let RET = null, fait = '';
  function fresh(l) { const s = S.newSys(); l.setup(s); s.seen = {}; s.hist = []; return s; }
  function load(id, reset) {
    relit(); vieux = false;
    lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; q('#lxView').dataset.lab = lab.id; st = null;
    const sv = !reset && ST.labs[lab.id] && ST.labs[lab.id].st; if (sv) { try { st = JSON.parse(sv); } catch (e) { st = null; } }
    if (!st) st = fresh(lab); st.pend = null;
    screen = `Terminal Linux simulé (Ubuntu) : connecté en tant que dimitri sur ${'tssr-pc'}.\nTape help pour la liste des commandes. Tab complète, ↑ rappelle les commandes.\n\n`;
    hpos = st.hist.length; showAll = false; armReset = false; renderLabs(); renderBrief(); paint(); budN = check(); save(); RET.debut(ST.labs[lab.id].st); budReset();
  }
  /* Annuler, rétablir : le système juste avant ; les commandes tapées restent dans l'historique */
  function remet(t) { const h = st.hist; st = JSON.parse(t); st.hist = h; st.pend = null; hpos = h.length; inp.value = ''; paint(); budN = check(); save(); }
  function renderLabs() {
    if (relit()) vieux = true;
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    LabUI.prog('lxCount', ok, LABS.filter(l => l.tasks.length).length);
    LabUI.liste(q('#lxLabs'), 'linux', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length;
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, libre: !T, st: s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans objectif' : s.done ? 'Réussi' : s.n ? `${obj(+s.n)} sur ${T}` : obj(T) }; }));
    qa('#lxLabs .sc').forEach(b => b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id) load(b.dataset.v); openLab(); });
  }
  function openLab() { q('#lxPick').hidden = true; q('#lxView').hidden = false; Volet.labo(); vHaut(); COL.ouvre(); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  q('#lxBack').onclick = () => { renderLabs(); q('#lxView').hidden = true; q('#lxPick').hidden = false; vHaut(); };
  q('#lxPick').addEventListener('labs', renderLabs);

  function renderBrief() {
    q('#lxTitle').textContent = `Lab ${lab.n} · ${lab.titre}`;
    q('#lxLvl').textContent = lab.niv ? `Difficulté ${lab.niv} sur 5` : '';
    q('#lxIntro').textContent = lab.intro; q('#lxSrc').textContent = lab.src ? 'Notions : ' + lab.src + ' · commandes : notions générales (hors cours)' : '';
    q('#lxTasks').innerHTML = lab.tasks.map(([t, h], i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${esc(t)}<\/span><button class="link hb" data-i="${i}">Indice<\/button><pre class="hint" hidden>${esc(h)}<\/pre><\/li>`).join('') || '<li class="free">Aucun objectif : essaie ce que tu veux (help pour la liste).<\/li>';
    qa('#lxTasks .hb').forEach(b => b.onclick = () => { const p = b.parentElement.querySelector('.hint'); p.hidden = !p.hidden; b.textContent = p.hidden ? 'Indice' : 'Cacher'; });
    q('#lxSol').hidden = !lab.tasks.length; q('#lxSol').textContent = 'Voir toutes les solutions'; q('#lxReset').textContent = 'Recommencer ce lab';
  }
  function paint() { LabUI.term(out, screen); ps.textContent = S.prompt(st); inp.type = st.pend && st.pend.secret ? 'password' : 'text'; LabUI.bas(out); }
  /* Arborescence au centre : elle montre seulement ce que tu connais déjà. Un dossier s'ouvre quand tu l'as listé, créé ou copié ;
     ton dossier personnel et le chemin jusqu'à toi sont toujours là. Les fichiers cachés arrivent avec ls -a, les droits avec ls -l. */
  let arbH = '';
  function arbre() {
    const V = st.seen, vus = new Set(['/']), ouv = new Set([S.cur(st).home]), add = p => { while (p && p !== '/') { vus.add(p); p = p.replace(/\/[^/]*$/, '') || '/'; } };
    add(st.cwd); add(S.cur(st).home);
    for (const k in V) { const m = /^([a-z-]+):(\/.*)$/.exec(k); if (!m) continue; const L = m[2].split('>'); L.forEach(add); if (/^(ls|mkdir)$/.test(m[1])) ouv.add(m[2]); else if (/^(mv|cp)$/.test(m[1]) && L[1]) ouv.add(L[1]); }
    const T = Object.keys(V).filter(k => k.startsWith('tree:')).map(k => k.slice(5)), ouvert = p => ouv.has(p) || T.some(t => t === '/' || p === t || p.startsWith(t + '/')), droits = V['ls-l'];
    const ligne = (ino, nom, p, prof) => { const n = st.fs[ino], d = n.t === 'd', la = p === st.cwd, K = d ? Object.keys(n.k) : [];
      const L = K.filter(k => { const c = (p === '/' ? '' : p) + '/' + k; return vus.has(c) || (ouvert(p) && (V['ls-a'] || !k.startsWith('.'))); }).sort((a, b) => (st.fs[n.k[b]].t === 'd') - (st.fs[n.k[a]].t === 'd') || a.localeCompare(b));
      return `<li><div class="lx-l${la ? ' ici' : ''}" style="padding-left:${prof * 16 + 6}px">${LabUI.svg(d ? 'folder' : 'doc')}<span class="lx-n">${esc(nom)}${n.t === 'l' ? ' → ' + esc(n.l) : ''}<\/span>${la ? '<b>tu es ici<\/b>' : ''}${droits ? `<code>${S.modeStr(n)}<\/code>` : ''}<\/div>${L.length ? `<ul>${L.map(k => ligne(n.k[k], k, (p === '/' ? '' : p) + '/' + k, prof + 1)).join('')}<\/ul>` : ''}<\/li>`; };
    const h = `<ul>${ligne(1, '/', '/', 0)}<\/ul>`; if (h === arbH) return; arbH = h; q('#lxArbre').innerHTML = h; q('#lxOu').textContent = `${S.cur(st).n} dans ${st.cwd}`;
    const l = q('#lxArbre .ici'); if (l) requestAnimationFrame(() => { const b = q('#lxArbre'), r = b.getBoundingClientRect(), a = l.getBoundingClientRect(); if (a.top < r.top || a.bottom > r.bottom) b.scrollTop += a.top - r.top - r.height * .35; });
  }
  function write(s) { screen += s; const L = screen.split('\n'); if (L.length > 600) screen = L.slice(-600).join('\n'); }
  function check() {
    arbre();
    if (!lab.tasks.length) { q('#lxProg').textContent = ''; q('#lxDone').hidden = true; return 0; }
    let n = 0; lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(st); } catch (e) { } if (r) n++; const li = q(`#lxTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    const all = n === lab.tasks.length; q('#lxProg').textContent = `${obj(n)} sur ${lab.tasks.length}`; q('#lxDone').hidden = !all;
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  function run(raw) {
    const secret = st.pend && st.pend.secret; fait = secret ? 'mot de passe' : raw.trim(); write(S.prompt(st) + (secret ? '' : raw) + '\n');
    const b = { pend: !!st.pend };
    const r = S.exec(st, raw); if (r.clear) screen = ''; else if (r.out) write(r.out.replace(/\n?$/, '\n'));
    hpos = st.hist.length; inp.value = ''; paint(); const n0 = budN, n1 = check(); save();
    let tip = ''; try { tip = LL.coach(st, b, raw, r.out); } catch (e) { } budAfter(raw, tip, n0, n1);
  }
  /* ---------- Assistant : le même que dans les labs Cisco ---------- */
  const bud = q('#lxBuddy'), bubble = q('#lxCoach');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const ASTUCES = ['Tab complète les noms de commandes, de fichiers et de dossiers : moins de fautes de frappe.', 'pwd dit où tu es, ls ce qu\'il y a ici : en cas de doute, commence par ces deux-là.', 'Linux fait la différence entre majuscules et minuscules : Fichier.txt et fichier.txt sont deux fichiers différents.', 'ls -l affiche les droits : d = dossier, puis rwx pour le propriétaire, le groupe et les autres.', 'Droits en chiffres : r = 4, w = 2, x = 1. On additionne : 7 = rwx, 5 = r-x, 4 = r--.', '> écrase le fichier, >> ajoute à la fin : attention à ne pas tout effacer avec >.', 'sudo devant une commande l\'exécute en root (l\'administrateur). On l\'utilise seulement quand c\'est nécessaire.', 'Les flèches ↑ et ↓ rappellent tes commandes : pratique pour corriger une faute sans tout retaper.', '~ veut dire ton dossier personnel, . le dossier où tu es, .. le dossier au-dessus.', 'Rien ne s\'affiche quand tu tapes un mot de passe : c\'est normal, tape-le puis Entrée.'];
  const ASI = { neutral: 'assist', happy: 'check', oops: 'alert', think: 'bulb' }, AST = { neutral: 'Assistant', happy: 'Objectif validé', oops: 'Commande refusée', think: 'Indice' };
  function say(text, mood, titre) { const m = mood || 'neutral'; bubble.classList.remove('ai'); q('#lxAsT').textContent = titre || AST[m]; q('#lxAsI').setAttribute('href', '#i-' + ASI[m]); bubble.textContent = text; bubble.scrollTop = 0; bud.dataset.mood = m; }
  function obj(n) { return `${n} objectif${n > 1 ? 's' : ''}`; }
  const curIdx = () => qa('#lxTasks li[data-i]').findIndex(li => !li.classList.contains('ok'));
  function budReset() { window.tssrBipStop && window.tssrBipStop(); budTip = ''; budH = 0; budHT = -1; budOops = false; const T = lab.tasks.length;
    if (!T) say('Bac à sable : aucune consigne (help pour la liste des commandes). Chaque commande refusée est expliquée ici.');
    else if (budN) say(`${obj(budN)} sur ${T} ${budN > 1 ? 'validés' : 'validé'}.`, 'neutral', 'Lab repris');
    else say('Chaque commande refusée est expliquée ici. « Indice » donne d\'abord la méthode, puis la commande.'); }
  function budAfter(raw, tip, n0, n1) {
    budN = n1; const T = lab.tasks, f = curIdx(), voulu = tip ? `Ce refus était voulu : ${tip}\n` : '';
    if (T.length && n1 === T.length && n0 < n1) { budOops = false; say(`${voulu}${obj(n1)} sur ${T.length}.`, 'happy', 'Lab réussi'); return; }
    if (n1 > n0) { budOops = false; say(`${voulu}${n1} sur ${T.length}.${f >= 0 ? ` Suite : ${T[f][0]}` : ''}`, 'happy', n1 - n0 > 1 ? `${n1 - n0} objectifs validés` : 'Objectif validé'); return; }
    if (tip) { budTip = tip; budOops = true; say(tip, 'oops'); try { window.TSSRErr && window.TSSRErr({ k: 'linux', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && T[f] ? T[f][0] : '' }); } catch (e) {} return; }
    if (n1 < n0) { say(`Cette commande a défait un objectif déjà validé. ${n1} sur ${T.length}.`, 'oops', 'Objectif perdu'); return; }
    if (budOops && raw.trim()) { budOops = false; say(f >= 0 ? `En cours : ${T[f][0]}` : 'Aucune erreur sur la dernière commande.', 'neutral', 'Commande acceptée'); }
  }
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (a === 'bloque') { if (!T.length) { say('Aucune consigne ici. Commence par pwd et ls, puis help pour la liste des commandes.', 'think'); return; } if (f < 0) { say('Tous les objectifs sont validés. « Recommencer ce lab » le remet à zéro.'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } budH = Math.min(2, budH + 1);
      say(budH === 1 ? `${LL.rappel(T[f])}\nClique encore sur « Indice » pour voir la commande.` : LL.solExplain(T[f]), 'think', `Objectif ${f + 1}, ${budH === 1 ? 'la méthode' : 'la commande'}`); return; }
    if (a === 'pourquoi') { say(budTip || 'Aucune commande refusée pour l\'instant.', budTip ? 'oops' : 'neutral', budTip ? 'Dernière erreur' : 'Assistant'); return; }
    if (a === 'ia') { window.tssrBipAI({ kind: 'Linux (terminal Ubuntu simulé)', lab, task: f >= 0 ? T[f][0] : '', sol: f >= 0 ? (() => { try { return LL.solExplain(T[f]); } catch (e) { return ''; } })() : '',
        done: qa('#lxTasks li.ok .tx').map(e => e.textContent), screen: q('#lxOut').textContent, tip: budTip, say, bubble }); return; }
    if (a === 'astuce') say(ASTUCES.join('\n'), 'neutral', 'Astuces du terminal');
  }
  qa('#lxBudActs button').forEach(b => b.onclick = () => budAct(b.dataset.b));
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); run(inp.value); return; }
    if (e.key === 'Tab') { e.preventDefault(); if (!st.pend) inp.value = S.complete(st, inp.value); return; }
    if ((e.key === 'l' || e.key === 'L') && e.ctrlKey) { e.preventDefault(); screen = ''; paint(); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = st.hist; hpos = Math.max(0, Math.min(h.length, hpos + (e.key === 'ArrowUp' ? -1 : 1))); inp.value = h[hpos] || ''; }
  });
  out.addEventListener('click', () => { if (!out.ownerDocument.getSelection().toString()) inp.focus(); });
  const efface = () => { screen = ''; paint(); inp.focus(); };
  const stop = () => { write(S.prompt(st) + (inp.type === 'password' ? '' : inp.value) + '^C\n'); inp.value = ''; st.pend = null; hpos = st.hist.length; paint(); };
  q('#lxClr').onclick = efface;
  RET = Retour.monte(q('#lxView'), { bar: q('#lxOu').parentElement, hors: Retour.linux, remet, dit: t => say('Le système est revenu à cet état. Un vrai Linux n\'a pas de bouton « Annuler » : un fichier supprimé avec rm est perdu, sauf sauvegarde.', 'neutral', t) });
  Terminal.monte(inp, { out: () => out, hist: () => st.hist, sys: () => 'linux', secret: () => !!st.pend, run, stop, efface, retour: RET });
  q('#lxSol').onclick = () => { showAll = !showAll; qa('#lxTasks .hint').forEach(p => p.hidden = !showAll); qa('#lxTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#lxSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#lxReset').onclick = () => { if (!armReset) { armReset = true; q('#lxReset').textContent = 'Confirmer : tout effacer'; return; } load(lab.id, true); };
  COL = Colonnes.monte(q('#lxView'), { cle: 'lx', G: 27, D: 45, quand: n => { if (n === 'cli' && COL && COL.ouvert && st) { paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); } } });
  window.LinuxUI = { cols: COL };
  load(ST.cur || LABS[0].id);
})();

/*LINUX_FIN*/
/*CISCO_DEBUT*/
/* =====================================================================
   Simulateur Cisco IOS pédagogique (routeur ISR + switch 2960, simplifié)
   - Moteur pur (sans DOM) : CiscoSim.* — testable avec Node.
   - Interface : se branche sur la section #cisco si elle existe.
   ===================================================================== */
const CiscoSim = (() => {
'use strict';

/* ---------- IP ---------- */
const ip2n = s => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s)); if (!m) return null; const o = m.slice(1).map(Number); if (o.some(x => x > 255)) return null; return (o[0] * 16777216 + (o[1] << 16) + (o[2] << 8) + o[3]) >>> 0; };
const n2ip = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const pmask = p => p ? (0xFFFFFFFF << (32 - p)) >>> 0 : 0;
const plen = m => { for (let p = 0; p <= 32; p++) if (pmask(p) === m) return p; return -1; };
const netOf = (ip, m) => (ip & m) >>> 0;
const cfulLen = n => { const a = n >>> 24; return a < 128 ? 8 : a < 192 ? 16 : 24; };
const hex8 = n => '0x' + n.toString(16).toUpperCase().padStart(8, '0');

/* ---------- Interfaces ---------- */
const IFT = [['gigabitethernet', 'GigabitEthernet', 'Gi'], ['fastethernet', 'FastEthernet', 'Fa'], ['serial', 'Serial', 'Se'], ['vlan', 'Vlan', 'Vl'], ['loopback', 'Loopback', 'Lo']];
function parseIf(s) {
  const m = /^([a-z]+)\s*(\d+(?:\/\d+)*)(?:\.(\d+))?$/i.exec(String(s).trim()); if (!m) return null;
  const t = m[1].toLowerCase(); const f = IFT.filter(x => x[0].startsWith(t)); if (f.length !== 1) return null;
  return { base: f[0][1] + m[2], sub: m[3] != null ? +m[3] : null, type: f[0][1] };
}
const shortIf = n => { for (const [, l, s] of IFT) if (n.startsWith(l)) return s + n.slice(l.length); return n; };
function blankIf(router) { return { ip: null, mask: null, shut: router, desc: '', mode: 'access', vlan: 1, native: 1, allowed: null, encap: null, voice: null, helper: null, clock: null, nonego: false, tenc: false, portfast: false, acin: null, acout: null, nat: null, cost: null, mset: false, ps: null, bpdug: false, hsrp: null, glbp: null }; }
const ifSort = (a, b) => { const k = s => s.replace(/\d+/g, d => d.padStart(4, '0')); return k(a) < k(b) ? -1 : 1; };

/* ---------- Appareils ---------- */
const CFG = ['hostname', 'secret', 'enpw', 'dl', 'pwenc', 'banner', 'con', 'vty', 'ifs', 'routes', 'rip', 'vlans', 'gw', 'ospf', 'acls', 'nat', 'users', 'dom', 'rsa', 'ssh', 'dhcp', 'stp', 'eigrp', 'minlen', 'blockfor'];
function newDev(kind, id, model) {
  const d = { id, kind, model, mode: 'user', cur: null, pend: null, seen: {}, startup: null };
  Object.assign(d, defaults(kind, model));
  if (model === 'FW') { d.fw = { rules: [{ on: 'LAN', act: 'pass', proto: 'any', src: 'LAN', dst: 'any', port: '' }], fwd: [], nat: true }; d.hostname = id; fwSync(d); }
  if (model === 'NET') { d.role = 'net'; d.hostname = 'Internet'; d.recs = [['www.exemple.com', '198.51.100.10'], ['dns.google', '8.8.8.8']]; }
  return d;
}
function defaults(kind, model) {
  const d = { hostname: kind === 'router' ? 'Router' : 'Switch', secret: null, enpw: null, dl: true, pwenc: false, banner: null, con: { pw: null, login: false }, vty: { pw: null, login: false, transport: 'all', acl: null }, ifs: {}, routes: [], rip: null, vlans: null, gw: null, ospf: null, acls: {}, nat: { statics: [], dyn: [], pools: {} }, users: {}, dom: null, rsa: null, ssh: { v: null }, dhcp: { excl: [], pools: {} }, stp: { mode: 'pvst', prio: {} }, eigrp: null };
  if (kind === 'ap') { d.hostname = 'Borne'; d.ifs.GigabitEthernet0 = blankIf(false); d.ssids = []; return d; }
  if (model === 'FW') { for (const n of Object.keys(ZONE)) d.ifs[n] = blankIf(false); return d; }
  if (model === 'NET') { [['0/0', '203.0.113.1', 30], ['0/1', '203.0.113.5', 30], ['0/2', '203.0.113.9', 30]].forEach(([n, a, p]) => { d.ifs['GigabitEthernet' + n] = Object.assign(blankIf(false), { ip: ip2n(a), mask: pmask(p) }); }); d.ifs.Loopback0 = Object.assign(blankIf(false), { ip: ip2n('8.8.8.8'), mask: pmask(32) }); d.ifs.Loopback1 = Object.assign(blankIf(false), { ip: ip2n('198.51.100.10'), mask: pmask(32) }); return d; }
  if (kind === 'router') { for (const n of ['GigabitEthernet0/0', 'GigabitEthernet0/1', ...(model === '2911' ? ['GigabitEthernet0/2'] : []), 'Serial0/0/0', 'Serial0/0/1']) d.ifs[n] = blankIf(true); }
  else {
    for (let i = 1; i <= 24; i++) d.ifs['FastEthernet0/' + i] = blankIf(false);
    for (const n of ['GigabitEthernet0/1', 'GigabitEthernet0/2']) d.ifs[n] = blankIf(false);
    d.ifs.Vlan1 = blankIf(true);
    d.vlans = { 1: 'default', 1002: 'fddi-default', 1003: 'token-ring-default', 1004: 'fddinet-default', 1005: 'trnet-default' };
  }
  return d;
}
// Routage : un routeur (ou un pare-feu, ou Internet), et un switch de couche 3 dont « ip routing » est activé
const isRt = d => d.kind === 'router' || (d.kind === 'switch' && !!d.iprt), isL3 = d => d.kind === 'switch' && d.model === '3560';
const kOk = (c, d) => !c.kind || c.kind === d.kind || (isL3(d) && (c.kind === 'l3' || (c.kind === 'router' && !c.p.includes('nat'))));
const snap = d => JSON.stringify(CFG.map(k => d[k]).concat(d.iprt ? [1] : []));
function loadSnap(d, s) { const dd = s ? JSON.parse(s) : null; const def = defaults(d.kind, d.model); CFG.forEach((k, i) => { d[k] = dd && dd[i] !== undefined ? dd[i] : def[k]; }); if (isL3(d)) d.iprt = !!(dd && dd[CFG.length]); fixDev(d); d.natx = []; }
// Complète un appareil enregistré avec une version plus ancienne du simulateur.
function fixDev(d) { if (d.kind === 'pc') { if (!d.mac) d.mac = macOf(d.id + ':nic'); return; } const def = defaults(d.kind, d.model); for (const k of CFG) if (d[k] === undefined) d[k] = def[k]; if (d.vty.transport === undefined) d.vty.transport = 'all'; if (!d.leases) d.leases = []; const b = blankIf(false); for (const i of Object.values(d.ifs)) for (const k in b) if (i[k] === undefined) i[k] = b[k]; if (!d.natx) d.natx = []; }
function fixup(N) { for (const d of Object.values(N.devs)) fixDev(d); return N; }
const saved = d => d.startup != null && d.startup === snap(d);
function macOf(k) { let h = 0x811c9dc5; for (const c of k) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } const x = h.toString(16).padStart(8, '0'); return '0050.79' + x.slice(0, 2) + '.' + x.slice(2, 6); }
function newPC(id, ip, mask, gw, web) { return { id, kind: 'pc', ip: ip ? ip2n(ip) : null, mask: mask ? ip2n(mask) : null, gw: gw ? ip2n(gw) : null, web: !!web, seen: {}, mac: macOf(id + ':nic'), dhcp: !ip, dns: null, dhcpSrv: null }; }
const isSwPort = (d, n) => d.kind === 'switch' && !/^Vlan|^Loop/.test(n) && !(d.ifs[n] && d.ifs[n].routed);
const allowedHas = (al, v) => al == null || al.includes(v);
function parseVlist(s) { const out = []; for (const p of String(s).split(',')) { const m = /^(\d+)(?:-(\d+))?$/.exec(p.trim()); if (!m) return null; const a = +m[1], b = m[2] ? +m[2] : a; if (a < 1 || b > 4094 || b < a) return null; for (let v = a; v <= b; v++) out.push(v); } return out; }
function fmtVlist(l) { if (l == null) return 'all'; const s = [...new Set(l)].sort((a, b) => a - b); const r = []; for (let i = 0; i < s.length; i++) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; r.push(j > i ? s[i] + '-' + s[j] : '' + s[i]); i = j; } return r.join(','); }

/* ---------- Réseau : couche 2, état des interfaces, adresses ---------- */
/* Wi-Fi : un poste s'associe à la borne allumée la plus proche qui diffuse son réseau (SSID), si la clé est bonne. La liaison compte ensuite comme un câble. */
const RAYON = 420;
const cable = (N, id, tous) => N.links.some(l => (tous || !l[4]) && (l[0] === id || l[2] === id));
function assoc(N, d) {
  if (d.kind !== 'pc' || (d.role !== 'lap' && d.role !== 'tel')) return null; if (d.off || cable(N, d.id)) return null; const w = d.wifi; if (!w || !w.ssid) return { why: 'aucun' };
  const p = (N.pos || {})[d.id]; let best = null, vu = null;
  for (const a of Object.values(N.devs)) { if (a.kind !== 'ap' || a.off) continue; const i = a.ssids.findIndex(s => s.nom === w.ssid); if (i < 0) continue; const s = a.ssids[i], q = (N.pos || {})[a.id], r = p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 0;
    if (r > RAYON) { vu = vu || 'loin'; continue; } if (s.cle && s.cle !== w.cle) { vu = 'cle'; continue; } if (!best || r < best.r) best = { ap: a.id, i, r }; }
  return best || { why: vu || 'ssid' };
}
function LK(N) {
  let l = N.links; if (l.some(x => x[4])) l = l.filter(x => !x[4]);
  if (Object.values(N.devs).some(d => d.kind === 'ap')) for (const d of Object.values(N.devs)) { const a = assoc(N, d); if (a && a.ap) { if (l === N.links) l = l.slice(); l.push([d.id, 'nic', a.ap, 'wl' + a.i]); } }
  return l;
}
/* Pare-feu : trois zones, règles lues dans l'ordre à l'entrée de chaque zone, tout le reste est bloqué. Les réponses à une connexion autorisée passent (filtrage à états). */
const ZONE = { 'GigabitEthernet0/0': 'WAN', 'GigabitEthernet0/1': 'LAN', 'GigabitEthernet0/2': 'DMZ' }, ZIF = { WAN: 'GigabitEthernet0/0', LAN: 'GigabitEthernet0/1', DMZ: 'GigabitEthernet0/2' };
function fwAdr(d, s, a) {
  if (!s || s === 'any') return true; if (ZIF[s]) { const i = d.ifs[ZIF[s]]; return i.ip != null && netOf(a, i.mask) === netOf(i.ip, i.mask); }
  const [x, p] = String(s).split('/'), n = ip2n(x), k = pmask(p == null ? 32 : +p); return n != null && netOf(a, k) === netOf(n, k);
}
function fwPass(d, inIf, k) {
  for (const r of d.fw.rules) { if (r.on !== ZONE[inIf]) continue; if (r.proto !== 'any' && r.proto !== k.proto) continue; if (r.port && +r.port !== k.dport) continue; if (!fwAdr(d, r.src, k.src) || !fwAdr(d, r.dst, k.dst)) continue; return r.act === 'pass'; }
  return false;
}
function fwSync(d) {
  const W = d.ifs[ZIF.WAN]; W.nat = 'outside'; d.ifs[ZIF.LAN].nat = d.ifs[ZIF.DMZ].nat = 'inside';
  d.nat.dyn = d.fw.nat ? [{ acl: 'sortie', ifn: ZIF.WAN, overload: true }] : [];
  d.nat.statics = W.ip == null ? [] : d.fw.fwd.map(f => ({ proto: f.proto || 'tcp', local: ip2n(f.ip), lport: +(f.lport || f.port), global: W.ip, gport: +f.port }));
}
/* Services qui répondent sur chaque appareil */
function svc(t, port) {
  if (t.kind === 'pc') return (!!t.web && (port === 80 || port === 443)) || (!!t.smb && port === 445) || (t.role === 'imp' && port === 9100);
  if (t.role === 'net') return port === 80 || port === 443; if (t.fw) return port === 443; return port === 22 || port === 23;
}
function linkPeer(N, dev, ifn, tous) { for (const [a, ia, b, ib] of tous ? N.links : LK(N)) { if (a === dev && ia === ifn) return [b, ib]; if (b === dev && ib === ifn) return [a, ia]; } return null; }
function voixDe(N, dev) { const l = N.links.find(x => !x[4] && ((x[0] === dev && x[1] === 'nic') || (x[2] === dev && x[3] === 'nic'))); if (!l) return 0; const [o, f] = l[0] === dev ? [l[2], l[3]] : [l[0], l[1]], i = N.devs[o].kind === 'switch' && N.devs[o].ifs[f]; return i && i.mode === 'access' && i.voice && N.devs[o].vlans[i.voice] ? i.voice : 0; }
function side(N, dev, ifn) {
  const d = N.devs[dev];
  if (d.off) return { up: false };
  // Téléphone IP : sa prise « pc » prolonge le port du switch ; sa voix part dans le VLAN voix annoncé par le switch
  if (d.role === 'voip') { if (ifn === 'pc') return { up: true, untag: dev + ':pt', tag: {} }; const v = voixDe(N, dev); return v ? { up: true, untag: dev + ':pt', tag: { [v]: dev + ':nic' } } : { up: true, untag: dev + ':nic', tag: {} }; }
  if (d.kind === 'pc') return { up: true, untag: dev + ':nic', tag: {} };
  if (d.kind === 'ap') { const cle = s => dev + (s.vlan ? ':v' + s.vlan : ':br'); if (/^wl/.test(ifn)) { const s = d.ssids[+ifn.slice(2)]; return s ? { up: true, untag: cle(s), tag: {} } : { up: false }; } const tag = {}; for (const s of d.ssids) if (s.vlan) tag[s.vlan] = cle(s); return { up: true, untag: dev + ':br', tag }; }
  const i = d.ifs[ifn]; if (!i || i.shut) return { up: false };
  if (i.routed) return { up: true, untag: dev + ':' + ifn, tag: {} };
  if (d.kind === 'router') { const tag = {}; for (const [n, s] of Object.entries(d.ifs)) if (s.encap != null && n.startsWith(ifn + '.') && !s.shut) tag[s.encap] = dev + ':' + n; return { up: true, untag: dev + ':' + ifn, tag }; }
  if (i.mode === 'trunk') { const tag = {}; for (const v of Object.keys(d.vlans).map(Number)) { if (v >= 1002 || v === i.native) continue; if (allowedHas(i.allowed, v)) tag[v] = dev + ':v' + v; } return { up: true, untag: d.vlans[i.native] && allowedHas(i.allowed, i.native) ? dev + ':v' + i.native : null, tag }; }
  return { up: true, untag: d.vlans[i.vlan] ? dev + ':v' + i.vlan : null, tag: i.voice && d.vlans[i.voice] ? { [i.voice]: dev + ':v' + i.voice } : {} };
}
function physUp(N, dev, ifn) { const d = N.devs[dev]; const i = d.ifs[ifn]; if (!i || i.shut) return false; const p = linkPeer(N, dev, ifn); return !!p && side(N, p[0], p[1]).up; }
function ifStatus(N, dev, ifn) {
  const d = N.devs[dev], i = d.ifs[ifn];
  if (d.off) return ['down', 'down'];
  if (i.shut) return ['administratively down', 'down'];
  if (ifn.startsWith('Loopback')) return ['up', 'up'];
  if (ifn.includes('.')) { const base = ifn.split('.')[0]; const bs = ifStatus(N, dev, base); return bs[0] === 'up' && bs[1] === 'up' ? ['up', 'up'] : (d.ifs[base].shut ? ['administratively down', 'down'] : ['down', 'down']); }
  if (ifn.startsWith('Vlan')) {
    const v = +ifn.slice(4); if (!d.vlans[v]) return ['up', 'down'];
    const any = Object.keys(d.ifs).filter(n => isSwPort(d, n)).some(n => { const p = d.ifs[n]; if (!physUp(N, dev, n)) return false; return p.mode === 'trunk' ? (allowedHas(p.allowed, v)) : p.vlan === v || p.voice === v; });
    return any ? ['up', 'up'] : ['up', 'down'];
  }
  if (!physUp(N, dev, ifn)) return ['down', 'down'];
  if (ifn.startsWith('Serial')) { const l = serLink(N, dev, ifn); if (l && N.devs[l[0]].kind === 'router') { const ci = N.devs[l[0]].ifs[l[1]]; if (!ci || !ci.clock) return ['up', 'down']; } }
  return ['up', 'up'];
}
// Lien série : le 1er appareil du lien est le côté DCE (celui qui donne l'horloge).
function serLink(N, dev, ifn) { return N.links.find(([a, ia, b, ib]) => (a === dev && ia === ifn) || (b === dev && ib === ifn)) || null; }
function isDce(N, dev, ifn) { const l = serLink(N, dev, ifn); return l ? l[0] === dev && l[1] === ifn : null; }
function build(N) {
  const P = {}; const f = x => { while (P[x] && P[x] !== x) x = P[x]; return x; }; const u = (a, b) => { a = f(a); b = f(b); if (a !== b) P[a] = b; };
  for (const d of Object.values(N.devs)) if (d.role === 'voip' && !d.off && !voixDe(N, d.id)) u(d.id + ':nic', d.id + ':pt');
  for (const [a, ia, b, ib] of LK(N)) { const sa = side(N, a, ia), sb = side(N, b, ib); if (!sa.up || !sb.up) continue; if (sa.untag && sb.untag) u(sa.untag, sb.untag); for (const v in sa.tag) if (sb.tag[v]) u(sa.tag[v], sb.tag[v]); }
  const owners = [];
  for (const d of Object.values(N.devs)) {
    if (d.off) continue;
    if (d.kind === 'pc') { if (d.ip != null) owners.push({ dev: d.id, ifn: 'nic', ip: d.ip, mask: d.mask, key: d.id + ':nic' }); continue; }
    for (const [n, i] of Object.entries(d.ifs)) {
      if (i.ip == null) continue; const st = ifStatus(N, d.id, n); if (st[0] !== 'up' || st[1] !== 'up') continue;
      owners.push({ dev: d.id, ifn: n, ip: i.ip, mask: i.mask, key: n.startsWith('Vlan') ? d.id + ':v' + n.slice(4) : d.id + ':' + n });
    }
  }
  // Adresses globales de NAT statique et de pool : le routeur répond pour elles sur son interface outside (comme un proxy ARP)
  for (const d of Object.values(N.devs)) {
    if (d.kind !== 'router' || !d.nat) continue; const outs = owners.filter(o => o.dev === d.id && d.ifs[o.ifn].nat === 'outside');
    const glob = [...d.nat.statics.map(x => x.global), ...Object.values(d.nat.pools).flatMap(p => { const r = []; for (let a = p.start; a <= p.end && r.length < 64; a++) r.push(a); return r; })];
    for (const g of glob) { const o = outs.find(x => netOf(g, x.mask) === netOf(x.ip, x.mask)); if (o && !owners.some(x => x.ip === g && x.dev === d.id)) owners.push({ dev: d.id, ifn: o.ifn, ip: g, mask: o.mask, key: o.key, virt: true }); }
  }
  // HSRP / GLBP : le routeur actif répond pour l'adresse IP virtuelle (passerelle des PC)
  const FH = fhrpAll(N, f, owners);
  for (const g of FH) { if (!g.active || g.vip == null) continue; const o = owners.find(x => x.dev === g.active && x.ifn === g.ifnOf[g.active] && !x.virt); if (o) owners.push({ dev: o.dev, ifn: o.ifn, ip: g.vip, mask: o.mask, key: o.key, virt: true, fhrp: true }); }
  const C = { find: f, owners, N, fhrp: FH }; C.rip = ripAll(C); C.ospf = ospfAll(C); C.eigrp = eigrpAll(C); C.rt = {};
  for (const d of Object.values(N.devs)) if (isRt(d)) C.rt[d.id] = rtable(C, d);
  return C;
}
function rtable(C, d) {
  const R = []; const mine = C.owners.filter(o => o.dev === d.id && !o.fhrp);
  for (const o of mine) { const l = plen(o.mask); R.push({ code: 'C', net: netOf(o.ip, o.mask), len: l, ifn: o.ifn }); if (l < 32) R.push({ code: 'L', net: o.ip, len: 32, ifn: o.ifn }); }
  const conn = R.filter(r => r.code === 'C');
  for (const s of d.routes) {
    const len = plen(s.mask); if (len < 0) continue;
    if (s.nh != null) { const c = conn.find(r => netOf(s.nh, pmask(r.len)) === r.net); if (!c) continue; R.push({ code: 'S', net: s.net, len, nh: s.nh, ifn: c.ifn, ad: 1 }); }
    else if (s.ifn) { const st = d.ifs[s.ifn] && ifStatus(C.N, d.id, s.ifn); if (!st || st[1] !== 'up') continue; R.push({ code: 'S', net: s.net, len, ifn: s.ifn, ad: 1 }); }
  }
  // Routes dynamiques : on garde, pour chaque réseau, la distance administrative la plus faible (S 1 < D 90 < O 110 < R 120 < D EX 170)
  const dyn = [...(C.eigrp.routes[d.id] || []), ...(C.ospf.routes[d.id] || []), ...(C.rip[d.id] || [])];
  for (const r of dyn) { const ex = R.find(x => x.net === r.net && x.len === r.len); if (ex && (ex.code === 'C' || ex.code === 'L' || (ex.ad || 0) <= r.ad)) continue; if (ex) R.splice(R.indexOf(ex), 1); R.push(r); }
  return R;
}
function lookup(R, dst) { let best = null; for (const r of R) if (netOf(dst, pmask(r.len)) === r.net && (!best || r.len > best.len || (r.len === best.len && (r.ad || 0) < (best.ad || 0)))) best = r; return best; }
function ripAll(C) {
  const N = C.N, res = {}; const routers = Object.values(N.devs).filter(d => isRt(d) && d.rip);
  const en = {}, tbl = {};
  for (const r of routers) {
    en[r.id] = C.owners.filter(o => o.dev === r.id && r.rip.nets.some(n => { const L = cfulLen(n); return netOf(o.ip, pmask(L)) === netOf(n, pmask(L)); }));
    tbl[r.id] = {}; for (const o of en[r.id]) { const l = plen(o.mask); tbl[r.id][netOf(o.ip, o.mask) + '/' + l] = { net: netOf(o.ip, o.mask), len: l, metric: 0 }; }
  }
  const nb = []; for (const r of routers) for (const n of routers) { if (r === n) continue; for (const a of en[r.id]) for (const b of en[n.id]) if (C.find(a.key) === C.find(b.key) && netOf(a.ip, a.mask) === netOf(b.ip, b.mask)) nb.push({ r, n, via: b.ip, ifn: a.ifn }); }
  const compat = (rcv, snd) => !((rcv.rip.v === 2 && snd.rip.v !== 2) || (rcv.rip.v === 1 && snd.rip.v === 2));
  const connAll = id => C.owners.filter(o => o.dev === id).map(o => netOf(o.ip, o.mask) + '/' + plen(o.mask));
  for (let it = 0; it < 16; it++) for (const { r, n, via, ifn } of nb) {
    if (!compat(r, n)) continue; const cn = connAll(r.id);
    for (const [k, e] of Object.entries(tbl[n.id])) { const m = e.metric + 1; if (m > 15 || cn.includes(k)) continue; const cur = tbl[r.id][k]; if (!cur || cur.metric > m) tbl[r.id][k] = { net: e.net, len: e.len, metric: m, nh: via, ifn, learned: true }; }
  }
  for (const r of routers) res[r.id] = Object.values(tbl[r.id]).filter(e => e.learned).map(e => ({ code: 'R', net: e.net, len: e.len, nh: e.nh, ifn: e.ifn, metric: e.metric, ad: 120 }));
  return res;
}
function ospfCost(d, n) { const i = d.ifs[n]; if (i && i.cost) return i.cost; if (i && i.bw) return Math.min(65535, Math.max(1, Math.floor(1e5 / i.bw))); return n.startsWith('Serial') ? 64 : 1; }
function ospfRid(C, d) { if (d.ospf.rid != null) return d.ospf.rid; const lo = C.owners.filter(o => o.dev === d.id && !o.virt && o.ifn.startsWith('Loopback')).map(o => o.ip); const all = C.owners.filter(o => o.dev === d.id && !o.virt).map(o => o.ip); const l = lo.length ? lo : all; return l.length ? Math.max(...l) : 0; }
function ospfAll(C) {
  const N = C.N, res = { routes: {}, nb: {} }; const rs = Object.values(N.devs).filter(d => isRt(d) && d.ospf);
  const en = {};
  for (const r of rs) { en[r.id] = []; for (const o of C.owners.filter(x => x.dev === r.id && !x.virt)) { const st = r.ospf.nets.find(n => ((o.ip & ~n.w) >>> 0) === ((n.a & ~n.w) >>> 0)); if (st) en[r.id].push({ o, area: st.area, passive: r.ospf.passive.includes(o.ifn) }); } }
  const adj = {}; for (const r of rs) { adj[r.id] = []; res.nb[r.id] = []; }
  for (const r of rs) for (const n of rs) { if (r === n) continue; for (const a of en[r.id]) for (const b of en[n.id]) { if (a.passive || b.passive || a.area !== b.area) continue; if (C.find(a.o.key) === C.find(b.o.key) && netOf(a.o.ip, a.o.mask) === netOf(b.o.ip, b.o.mask)) { adj[r.id].push({ n: n.id, cost: ospfCost(r, a.o.ifn), via: b.o.ip, ifn: a.o.ifn }); res.nb[r.id].push({ rid: ospfRid(C, n), ip: b.o.ip, ifn: a.o.ifn, area: a.area, dr: ospfRid(C, n) > ospfRid(C, r) }); } } }
  for (const r of rs) {
    const dist = { [r.id]: 0 }, first = {}, todo = new Set(rs.map(x => x.id));
    while (todo.size) { let u = null; for (const x of todo) if (dist[x] != null && (u == null || dist[x] < dist[u])) u = x; if (u == null) break; todo.delete(u); for (const e of adj[u]) { const nd = dist[u] + e.cost; if (dist[e.n] == null || nd < dist[e.n]) { dist[e.n] = nd; first[e.n] = u === r.id ? { nh: e.via, ifn: e.ifn } : first[u]; } } }
    const mine = C.owners.filter(o => o.dev === r.id).map(o => netOf(o.ip, o.mask) + '/' + plen(o.mask)); const best = {};
    for (const x of rs) { if (x === r || dist[x.id] == null) continue; for (const e of en[x.id]) { const l = plen(e.o.mask), k = netOf(e.o.ip, e.o.mask) + '/' + l; if (mine.includes(k)) continue; const m = dist[x.id] + ospfCost(x, e.o.ifn); if (!best[k] || best[k].metric > m) best[k] = { code: 'O', net: netOf(e.o.ip, e.o.mask), len: l, nh: first[x.id].nh, ifn: first[x.id].ifn, metric: m, ad: 110 }; }
      if (x.ospf.dio && x.routes.some(rt => rt.net === 0 && rt.mask === 0) && (!best.def || best.def.dist > dist[x.id])) best.def = { code: 'O*E2', net: 0, len: 0, nh: first[x.id].nh, ifn: first[x.id].ifn, metric: 1, ad: 110, dist: dist[x.id] }; }
    res.routes[r.id] = Object.values(best);
  }
  return res;
}
/* ---------- EIGRP ----------
   Métrique composite (K1 = K3 = 1) : 256 × (10^7 / bande passante minimale en kbit/s + somme des délais en dizaines de µs).
   Voisins : même numéro d'AS, interfaces annoncées (network), non passives, sur le même sous-réseau. */
function ifBwDly(n, i) { const b = bwDly0(n); return i && i.bw ? [i.bw, b[1]] : b; }
function bwDly0(n) { if (n.startsWith('Serial')) return [1544, 20000]; if (n.startsWith('Loopback')) return [8000000, 5000]; if (n.startsWith('FastEthernet')) return [100000, 100]; return [1000000, 10]; }
const eMetric = (bw, dly) => 256 * (Math.floor(1e7 / bw) + Math.floor(dly / 10));
const isWild = w => plen((~w) >>> 0) >= 0;
const eMatch = (net, ipn) => ((ipn & ~net.w) >>> 0) === ((net.a & ~net.w) >>> 0);
function eigrpRid(C, d) { if (d.eigrp.rid != null) return d.eigrp.rid; const own = C.owners.filter(o => o.dev === d.id && !o.virt); const lo = own.filter(o => o.ifn.startsWith('Loopback')).map(o => o.ip); const l = lo.length ? lo : own.map(o => o.ip); return l.length ? Math.max(...l) : 0; }
function eigrpAll(C) {
  const N = C.N, res = { routes: {}, nb: {} }; const rs = Object.values(N.devs).filter(d => isRt(d) && d.eigrp);
  const en = {}, tbl = {}, adj = [];
  for (const r of rs) {
    en[r.id] = C.owners.filter(o => o.dev === r.id && !o.virt && r.eigrp.nets.some(n => eMatch(n, o.ip))).map(o => ({ o, passive: r.eigrp.passive.includes(o.ifn) }));
    tbl[r.id] = {}; res.nb[r.id] = [];
    for (const { o } of en[r.id]) { const l = plen(o.mask), [bw, dly] = ifBwDly(o.ifn, r.ifs[o.ifn]); tbl[r.id][netOf(o.ip, o.mask) + '/' + l] = { net: netOf(o.ip, o.mask), len: l, bw, dly, local: true }; }
    if (r.eigrp.redist) for (const s of r.routes) {
      const len = plen(s.mask); if (len < 0) continue; let exitIf = null;
      if (s.nh != null) { const o = C.owners.find(x => x.dev === r.id && !x.virt && netOf(s.nh, x.mask) === netOf(x.ip, x.mask)); if (o) exitIf = o.ifn; }
      else if (s.ifn && r.ifs[s.ifn] && ifStatus(N, r.id, s.ifn)[1] === 'up') exitIf = s.ifn;
      if (!exitIf) continue; const [bw, dly] = ifBwDly(exitIf, r.ifs[exitIf]); const k = s.net + '/' + len; if (!tbl[r.id][k]) tbl[r.id][k] = { net: s.net, len, bw, dly, local: true, ext: true };
    }
  }
  for (const r of rs) for (const n of rs) { if (r === n || r.eigrp.as !== n.eigrp.as) continue; for (const a of en[r.id]) for (const b of en[n.id]) { if (a.passive || b.passive) continue; if (C.find(a.o.key) === C.find(b.o.key) && netOf(a.o.ip, a.o.mask) === netOf(b.o.ip, b.o.mask)) { adj.push({ r: r.id, n: n.id, via: b.o.ip, ifn: a.o.ifn }); res.nb[r.id].push({ ip: b.o.ip, ifn: a.o.ifn, as: r.eigrp.as, rid: eigrpRid(C, n) }); } } }
  const conn = {}; for (const r of rs) conn[r.id] = new Set(C.owners.filter(o => o.dev === r.id).map(o => netOf(o.ip, o.mask) + '/' + plen(o.mask)));
  for (let it = 0, ch = true; ch && it < 32; it++) { ch = false;
    for (const { r, n, via, ifn } of adj) for (const [k, e] of Object.entries(tbl[n])) {
      if (e.from === r || conn[r].has(k)) continue; const [b0, d0] = ifBwDly(ifn, N.devs[r].ifs[ifn]); const bw = Math.min(e.bw, b0), dly = e.dly + d0, m = eMetric(bw, dly);
      const cur = tbl[r][k]; if (cur && (cur.local || eMetric(cur.bw, cur.dly) <= m)) continue;
      tbl[r][k] = { net: e.net, len: e.len, bw, dly, nh: via, ifn, from: n, ext: !!e.ext }; ch = true;
    } }
  for (const r of rs) res.routes[r.id] = Object.values(tbl[r.id]).filter(e => !e.local).map(e => ({ code: e.ext ? (e.len === 0 ? 'D*EX' : 'D EX') : 'D', net: e.net, len: e.len, nh: e.nh, ifn: e.ifn, metric: eMetric(e.bw, e.dly), ad: e.ext ? 170 : 90 }));
  return res;
}
function eigrpNbKeys(N) { if (!Object.values(N.devs).some(d => isRt(d) && d.eigrp)) return []; const C = build(N); const out = []; for (const [id, l] of Object.entries(C.eigrp.nb)) for (const x of l) out.push([id, x.as, n2ip(x.ip), x.ifn].join('|')); return out; }

/* ---------- ACL ---------- */
const PORTS = { www: 80, http: 80, telnet: 23, ftp: 21, ssh: 22, domain: 53, smtp: 25, pop3: 110 };
function parseAddr(t, i) { // any | host A | A W | A (standard)
  const w = (t[i] || '').toLowerCase();
  if (w === 'any') return { a: { any: true }, n: 1 };
  if (w === 'host') { const ip = ip2n(t[i + 1]); return ip == null ? null : { a: { ip, w: 0 }, n: 2 }; }
  const ip = ip2n(t[i]); if (ip == null) return null; const wl = ip2n(t[i + 1]);
  if (wl != null) return { a: { ip: (ip & ~wl) >>> 0, w: wl }, n: 2 }; return { a: { ip, w: 0 }, n: 1 };
}
function parseRule(ext, line) {
  const t = line.trim().split(/\s+/); const act = (t[0] || '').toLowerCase();
  if (act === 'remark') return { remark: line.trim().slice(6).trim() };
  if (act !== 'permit' && act !== 'deny') return { err: '% Invalid input detected at \'^\' marker.' };
  if (!ext) { const s = parseAddr(t, 1); if (!s || t.length !== 1 + s.n) return { err: '% Invalid input detected at \'^\' marker.' }; return { r: { act, src: s.a } }; }
  const proto = (t[1] || '').toLowerCase(); if (!['ip', 'icmp', 'tcp', 'udp'].includes(proto)) return { err: '% Invalid input detected at \'^\' marker.' };
  const s = parseAddr(t, 2); if (!s) return { err: '% Incomplete command.' }; const d = parseAddr(t, 2 + s.n); if (!d) return { err: '% Incomplete command.' };
  let k = 2 + s.n + d.n, port = null;
  if (t[k] && t[k].toLowerCase() === 'eq') { if (proto !== 'tcp' && proto !== 'udp') return { err: '% Invalid input detected at \'^\' marker.' }; const v = t[k + 1] && t[k + 1].toLowerCase(); port = /^\d+$/.test(v || '') ? +v : PORTS[v]; if (!port) return { err: '% Incomplete command.' }; k += 2; }
  if (k !== t.length) return { err: '% Invalid input detected at \'^\' marker.' };
  return { r: { act, proto, src: s.a, dst: d.a, port } };
}
const addrOk = (a, ip) => a.any || ((ip & ~a.w) >>> 0) === ((a.ip & ~a.w) >>> 0);
function aclPermit(d, name, pkt) {
  const acl = d.acls[name]; if (!acl) return true; // une ACL appliquée mais inexistante laisse tout passer
  for (const r of acl.rules) {
    if (r.remark != null) continue;
    if (!acl.ext) { if (addrOk(r.src, pkt.src)) return r.act === 'permit'; continue; }
    if (r.proto !== 'ip' && r.proto !== pkt.proto) continue;
    if (!addrOk(r.src, pkt.src) || !addrOk(r.dst, pkt.dst)) continue;
    if (r.port != null && pkt.dport !== r.port) continue;
    return r.act === 'permit';
  }
  return false; // deny any implicite
}
const isStdNum = n => /^\d+$/.test(n) && ((+n >= 1 && +n <= 99) || (+n >= 1300 && +n <= 1999));
const isExtNum = n => /^\d+$/.test(n) && ((+n >= 100 && +n <= 199) || (+n >= 2000 && +n <= 2699));
/* ---------- NAT ---------- */
function natTrans(C, d, pkt) {
  for (const st of d.nat.statics) { if (st.local !== pkt.src) continue; if (st.proto) { if (pkt.proto === st.proto && pkt.sport === st.lport) { C.natLog.push({ dev: d.id, pro: st.proto, ig: n2ip(st.global) + ':' + st.gport, il: n2ip(st.local) + ':' + st.lport, og: n2ip(pkt.dst) }); return { src: st.global, sport: st.gport }; } continue; } C.natLog.push({ dev: d.id, pro: pkt.proto, ig: n2ip(st.global), il: n2ip(st.local), og: n2ip(pkt.dst), stat: true }); return { src: st.global }; }
  for (const r of d.nat.dyn) {
    if (!aclPermit(d, r.acl, { src: pkt.src, dst: pkt.dst, proto: pkt.proto, dport: pkt.dport })) continue;
    let g = null; if (r.ifn) { const o = C.owners.find(x => x.dev === d.id && x.ifn === r.ifn && !x.virt); if (!o) return { fail: true }; g = o.ip; } else { const p = d.nat.pools[r.pool]; if (!p) return { fail: true }; if (r.overload) g = p.start; else { const T = (d.natx || []).map(x => [x.il.split(':')[0], ip2n(x.ig.split(':')[0])]).filter(x => x[1] >= p.start && x[1] <= p.end), t = T.find(x => x[0] === n2ip(pkt.src)); if (t) g = t[1]; else { for (let a = p.start; a <= p.end && g == null; a++) if (!T.some(x => x[1] === a)) g = a; if (g == null) return { fail: true }; } } }
    C.natFlow.push({ dev: d.id, global: g, local: pkt.src }); C.natLog.push({ dev: d.id, pro: pkt.proto, ig: n2ip(g) + ':1', il: n2ip(pkt.src) + ':1', og: n2ip(pkt.dst) + ':1' });
    return { src: g };
  }
  return null;
}
function natUntrans(C, d, pkt) {
  for (const st of d.nat.statics) { if (st.global !== pkt.dst) continue; if (st.proto) { if (pkt.proto === st.proto && pkt.dport === st.gport) return { dst: st.local, dport: st.lport }; continue; } return { dst: st.local }; }
  const fl = C.natFlow.slice().reverse().find(x => x.dev === d.id && x.global === pkt.dst); if (fl) return { dst: fl.local };
  return null;
}
function owns(C, dev, ip) { return C.owners.some(o => o.dev === dev && o.ip === ip && (!o.virt || o.fhrp)); }
/* ---------- HSRP et GLBP (redondance de la passerelle) ----------
   Groupe = protocole + numéro + réseau de l'interface. Élection : plus grande priorité (défaut 100), à égalité plus grande adresse IP.
   Le routeur actif garde sa place, sauf si un routeur meilleur a « preempt ». N.fhrp garde le routeur actif et l'ordre des forwarders GLBP. */
const hx2 = n => n.toString(16).padStart(2, '0');
const hsrpMac = g => '0000.0c07.ac' + hx2(g & 255);
const glbpMac = (g, k) => '0007.b400.' + hx2(g & 255) + hx2(k);
function fhrpAll(N, f, owners) {
  if (!N.fhrp) N.fhrp = {}; const G = {};
  for (const d of Object.values(N.devs)) { if (!isRt(d)) continue;
    for (const [n, i] of Object.entries(d.ifs)) for (const proto of ['hsrp', 'glbp']) { const cfg = i[proto]; if (!cfg || i.ip == null) continue;
      const o = owners.find(x => x.dev === d.id && x.ifn === n && !x.virt);
      for (const [gs, c] of Object.entries(cfg)) { const grp = +gs, key = proto + '|' + grp + '|' + netOf(i.ip, i.mask);
        const g = G[key] = G[key] || { key, proto, grp, vip: null, mask: i.mask, members: [], ifnOf: {}, lb: 'round-robin' };
        if (c.ip != null) g.vip = c.ip; if (c.lb) g.lb = c.lb;
        g.members.push({ dev: d.id, ifn: n, ip: i.ip, prio: c.prio != null ? c.prio : 100, pre: !!c.pre, up: !!o, seg: o ? f(o.key) : null }); g.ifnOf[d.id] = n; } } }
  const better = (a, b) => a.prio > b.prio || (a.prio === b.prio && a.ip > b.ip);
  for (const g of Object.values(G)) {
    const st = N.fhrp[g.key] = N.fhrp[g.key] || { active: null, fwd: [], rr: 0 };
    const up = g.members.filter(m => m.up && g.vip != null); const best = up.slice().sort((a, b) => better(a, b) ? -1 : 1)[0] || null;
    const cur = up.find(m => m.dev === st.active);
    let act = cur && !(best && best !== cur && best.pre && better(best, cur)) ? cur : best;
    st.active = act ? act.dev : null; g.active = st.active;
    const sb = up.filter(m => m !== act).sort((a, b) => better(a, b) ? -1 : 1)[0]; g.standby = sb ? sb.dev : null;
    if (g.proto === 'glbp') { for (const m of up) if (!st.fwd.includes(m.dev)) st.fwd.push(m.dev); st.fwd = st.fwd.slice(0, 4);
      g.fwd = st.fwd.map((dev, k) => ({ n: k + 1, owner: dev, actual: up.some(m => m.dev === dev) ? dev : g.active, mac: glbpMac(g.grp, k + 1) })); }
    g.vmac = g.proto === 'hsrp' ? hsrpMac(g.grp) : null;
    g.state = m => !m.up || g.vip == null ? 'Init' : m.dev === g.active ? 'Active' : m.dev === g.standby ? 'Standby' : (g.proto === 'glbp' ? 'Listen' : 'Listen');
  }
  return Object.values(G);
}
const fhrpOf = (C, vip, seg) => C.fhrp.find(g => g.vip === vip && g.members.some(m => m.up && m.seg === seg));
function hop(C, dev, dst) {
  const d = C.N.devs[dev];
  if (d.kind === 'pc') { if (d.ip == null) return null; if (netOf(dst, d.mask) === netOf(d.ip, d.mask)) return { key: dev + ':nic', target: dst, src: d.ip }; if (d.gw == null) return null; return { key: dev + ':nic', target: d.gw, src: d.ip }; }
  if (d.kind === 'switch' && !d.iprt) { const sv = C.owners.filter(o => o.dev === dev); for (const o of sv) if (netOf(dst, o.mask) === netOf(o.ip, o.mask)) return { key: o.key, target: dst, src: o.ip }; if (d.gw != null) for (const o of sv) if (netOf(d.gw, o.mask) === netOf(o.ip, o.mask)) return { key: o.key, target: d.gw, src: o.ip }; return null; }
  const e = lookup(C.rt[dev], dst); if (!e) return null;
  const o = C.owners.find(x => x.dev === dev && x.ifn === e.ifn); if (!o) return null;
  if (e.code === 'C') return { key: o.key, target: dst, src: o.ip, ifn: o.ifn };
  if (e.nh != null) return { key: o.key, target: e.nh, src: o.ip, ifn: o.ifn };
  return { key: o.key, target: dst, src: o.ip, ifn: o.ifn };
}
function deliver(C, from, pkt) {
  let dev = from, inIf = null, hops = 0, origin = true; const path = pkt.path = [];
  for (let i = 0; i < 24; i++) {
    const d = C.N.devs[dev];
    if (isRt(d) && inIf) {
      const ii = d.ifs[inIf];
      if (ii && ii.acin && !aclPermit(d, ii.acin, pkt)) return { ok: false, why: 'acl', dev };
      if (ii && ii.nat === 'outside') { const t = natUntrans(C, d, pkt); if (t) Object.assign(pkt, t); }
      if (d.fw && !pkt.ret && !fwPass(d, inIf, pkt)) return { ok: false, why: 'fw', dev, path };
    }
    if (owns(C, dev, pkt.dst)) return { ok: true, dev, pkt, hops, path };
    if (inIf && !isRt(d)) return { ok: false, why: 'l2', dev, path };
    const h = hop(C, dev, pkt.dst); if (!h) return { ok: false, why: i === 0 ? 'noroute' : 'drop', dev };
    if (pkt.src == null) pkt.src = h.src;
    if (isRt(d) && !origin) {
      if (inIf && d.ifs[inIf] && d.ifs[inIf].nat === 'inside' && d.ifs[h.ifn].nat === 'outside') { const t = natTrans(C, d, pkt); if (t && t.fail) return { ok: false, why: 'nat', dev }; if (t) Object.assign(pkt, t); }
      const oi = d.ifs[h.ifn]; if (oi && oi.acout && !aclPermit(d, oi.acout, pkt)) return { ok: false, why: 'acl', dev };
    }
    const seg = C.find(h.key);
    let nx = C.owners.find(o => o.ip === h.target && C.find(o.key) === seg && o.dev !== dev);
    // GLBP : le PC envoie à l'adresse MAC du forwarder que la passerelle virtuelle lui a donnée (round-robin)
    if (nx && nx.fhrp && d.kind === 'pc' && d.glbpFwd && d.glbpFwd[h.target] != null) { const g = fhrpOf(C, h.target, seg); const fw = g && g.fwd && g.fwd[d.glbpFwd[h.target] - 1]; const who = fw ? fw.actual : g && g.active; const o2 = who && C.owners.find(o => o.dev === who && !o.virt && C.find(o.key) === seg); if (o2) nx = o2; }
    if (!nx) { pkt.stop = { dev, key: h.key, target: h.target }; return { ok: false, why: 'arp', dev, path }; }
    if (isRt(C.N.devs[nx.dev])) { const ri = C.N.devs[nx.dev].ifs[nx.ifn]; path.push(owns(C, nx.dev, pkt.dst) ? pkt.dst : ri && ri.ip != null ? ri.ip : nx.ip); }
    if (isRt(C.N.devs[nx.dev]) && !owns(C, nx.dev, pkt.dst)) hops++;
    (pkt.trace = pkt.trace || []).push({ from: dev, fk: h.key, to: nx.dev, tk: nx.key, src: pkt.src, dst: pkt.dst, nh: h.target });
    dev = nx.dev; inIf = nx.ifn; origin = false;
  }
  return { ok: false, why: 'loop' };
}
// opt : { proto: 'icmp' | 'tcp', dport, record (garde les traductions NAT pour show ip nat translations) }
function ping(N, from, dstIp, opt = {}) {
  const dst = typeof dstIp === 'number' ? dstIp : ip2n(dstIp); if (dst == null) return { ok: false };
  const C = build(N); C.natLog = []; C.natFlow = [];
  const proto = opt.proto || 'icmp';
  const fd = N.devs[from]; const pkt = { src: fd.kind === 'pc' ? fd.ip : null, dst, proto, dport: opt.dport || null, sport: proto === 'tcp' ? 49152 : null };
  const a = deliver(C, from, pkt); let ok = a.ok, bp = null, back = null;
  if (ok && proto === 'tcp') { const t = N.devs[a.dev]; if (!svc(t, opt.dport)) { ok = false; a.why = 'svc'; } }
  if (ok && a.pkt.src != null && !(a.dev === from)) { bp = { ret: true, src: a.pkt.dst, dst: a.pkt.src, proto, sport: a.pkt.dport, dport: a.pkt.sport }; back = deliver(C, a.dev, bp); ok = back.ok; }
  if (opt.record) for (const l of C.natLog) { const r = N.devs[l.dev]; if (!r.natx) r.natx = []; if (!l.stat) { r.natx.push(l); r.natx = r.natx.slice(-12); } }
  if (opt.record) { arpNote(N, pkt.trace); arpNote(N, bp && bp.trace); }
  return { ok, hops: a.hops || 0, why: a.why, at: a.dev, path: a.path || [], aller: a.ok && a.why !== 'svc', trace: pkt.trace || [], stop: pkt.stop, btrace: bp && bp.trace || [], bwhy: back && back.why, bat: back && back.dev, bstop: bp && bp.stop };
}

// Chemin de couche 2 entre deux points (clés de build) : liste de [n° du lien, appareil de départ, appareil d'arrivée]
function l2path(N, k1, k2) {
  const E = {}, add = (a, b, i, x, y) => { (E[a] = E[a] || []).push([b, i, x, y]); (E[b] = E[b] || []).push([a, i, y, x]); };
  for (const d of Object.values(N.devs)) if (d.role === 'voip' && !voixDe(N, d.id)) add(d.id + ':nic', d.id + ':pt', -1, d.id, d.id);
  LK(N).forEach(([a, ia, b, ib], i) => { const sa = side(N, a, ia), sb = side(N, b, ib); if (!sa.up || !sb.up) return; if (sa.untag && sb.untag) add(sa.untag, sb.untag, i, a, b); for (const v in sa.tag) if (sb.tag[v]) add(sa.tag[v], sb.tag[v], i, a, b); });
  const prev = { [k1]: null }, Q = [k1]; while (Q.length) { const k = Q.shift(); if (k === k2) break; for (const e of E[k] || []) if (!(e[0] in prev)) { prev[e[0]] = [k, e]; Q.push(e[0]); } }
  if (!(k2 in prev)) return []; const out = []; for (let k = k2; prev[k]; k = prev[k][0]) { const e = prev[k][1]; if (e[1] >= 0) out.unshift([e[1], e[2], e[3]]); } return out;
}
// Résolution DNS : le serveur configuré sur le poste doit être joignable, avoir le service DNS activé et connaître le nom
function dnsAsk(N, d, name) {
  if (d.dns == null) return null; const q53 = (a, x) => ping(N, a, x, { proto: 'udp', dport: 53 }).ok, pub = ip2n('8.8.8.8'), nom = name.toLowerCase().replace(/\.$/, '');
  const s = Object.values(N.devs).find(x => !x.off && ((x.kind === 'pc' && x.ip === d.dns && x.dnsOn) || (x.role === 'net' && d.dns === pub))); if (!s || !q53(d.id, d.dns)) return null;
  const cherche = x => (x.recs || []).find(y => y[0].toLowerCase() === nom); let r = cherche(s);
  if (!r && s.kind === 'pc') { const w = Object.values(N.devs).find(x => x.role === 'net' && !x.off); if (w && q53(s.id, pub)) r = cherche(w); }
  return { ip: r ? ip2n(r[1]) : null, srv: s };
}

/* ---------- Analyse des commandes ---------- */
// Chaque commande : motif (mots-clés + paramètres), fonction, type d'appareil éventuel.
// Paramètres : A.B.C.D, MASK, IF, IFR, WORD, LINE (reste de la ligne), N, VLIST, NH (IP ou interface).
const HELP = {
  'enable': "Turn on privileged commands", 'disable': 'Turn off privileged commands', 'configure': 'Enter configuration mode', 'terminal': 'Configure from the terminal',
  'show': 'Show running system information', 'running-config': 'Current operating configuration', 'startup-config': 'Contents of startup configuration', 'ip': 'IP information',
  'interface': 'Select an interface to configure', 'interfaces': 'Interface status and configuration', 'brief': 'Brief summary of IP status and configuration', 'route': 'IP routing table',
  'vlan': 'VTP VLAN status', 'trunk': 'Trunking characteristics and information', 'version': 'System hardware and software status', 'protocols': 'IP routing protocol process parameters and statistics',
  'copy': 'Copy from one file to another', 'write': 'Write running configuration to memory', 'memory': 'Write to NV memory', 'erase': 'Erase a filesystem', 'reload': 'Halt and perform a cold restart',
  'ping': 'Send echo messages', 'exit': 'Exit from the EXEC', 'logout': 'Exit from the EXEC', 'end': 'Exit from configure mode', 'do': 'To run exec commands in config mode',
  'hostname': 'Set system\'s network name', 'secret': 'Assign the privileged level secret', 'password': 'Assign the terminal connection password', 'no': 'Negate a command or set its defaults',
  'domain-lookup': 'Enable IP Domain Name System hostname translation', 'service': 'Modify use of network based services', 'password-encryption': 'Encrypt system passwords',
  'channel-group': 'Etherchannel/port bundling configuration', 'etherchannel': 'EtherChannel information', 'port-channel': 'Ethernet Channel of interfaces', 'summary': 'One-line summary per channel-group', 'active': 'Enable LACP unconditionally', 'passive': 'Enable LACP only if a LACP device is detected', 'desirable': 'Enable PAgP unconditionally', 'auto': 'Enable PAgP only if a PAgP device is detected',
  'banner': 'Define a login banner', 'motd': 'Set Message of the Day banner', 'range': 'interface range command', 'default-gateway': 'Specify default gateway (if not routing IP)',
  'router': 'Enable a routing process', 'rip': 'Routing Information Protocol (RIP)', 'line': 'Configure a terminal line', 'console': 'Primary terminal line', 'vty': 'Virtual terminal',
  'address': 'Set the IP address of an interface', 'shutdown': 'Shutdown the selected interface', 'description': 'Interface specific description', 'helper-address': 'Specify a destination address for UDP broadcasts',
  'clock': 'Configure serial interface clock', 'rate': 'Configure serial interface clock speed', 'encapsulation': 'Set encapsulation type for an interface', 'dot1q': 'IEEE 802.1Q Virtual LAN',
  'switchport': 'Set switching mode characteristics', 'mode': 'Set trunking mode of the interface', 'access': 'Set access mode characteristics of the interface', 'native': 'Set trunking native characteristics when interface is in trunking mode',
  'allowed': 'Set allowed VLAN characteristics when interface is in trunking mode', 'add': 'add VLANs to the current list', 'all': 'all VLANs', 'nonegotiate': 'Device will not engage in negotiation protocol on this interface',
  'voice': 'Voice appliance attributes', 'spanning-tree': 'Spanning Tree Subsystem', 'portfast': 'Enable an interface to move directly to forwarding on link up',
  'network': 'Enable routing on an IP network', 'auto-summary': 'Enable automatic network number summarization', 'passive-interface': 'Suppress routing updates on an interface',
  'name': 'Ascii name of the VLAN', 'login': 'Enable password checking', 'logging': 'Modify message logging facilities', 'synchronous': 'Synchronized message output',
  'exec-timeout': 'Set the EXEC timeout', 'ospf': 'Open Shortest Path First (OSPF)', 'area': 'Set the OSPF area ID', 'router-id': 'router-id for this OSPF process', 'default-information': 'Control distribution of default information', 'originate': 'Distribute a default route', 'cost': 'Interface cost', 'neighbor': 'Neighbor list', 'access-list': 'Add an access list entry', 'access-lists': 'List access lists', 'access-group': 'Specify access control for packets', 'standard': 'Standard Access List', 'extended': 'Extended Access List', 'in': 'inbound packets', 'out': 'outbound packets', 'nat': 'NAT configuration commands', 'inside': 'Inside interface for address translation', 'outside': 'Outside interface for address translation', 'source': 'Source address translation', 'translations': 'Translation entries', 'pool': 'Define pool of addresses', 'permit': 'Specify packets to forward', 'deny': 'Specify packets to reject', 'remark': 'Access list entry comment', 'reference-bandwidth': 'Use reference bandwidth method to assign OSPF cost', 'dhcp': 'Configure DHCP server and relay parameters', 'excluded-address': 'Prevent DHCP from assigning certain addresses', 'default-router': 'Default routers', 'dns-server': 'DNS servers', 'domain-name': 'Define the default domain name', 'lease': 'Address lease time', 'binding': 'DHCP address bindings', 'username': 'Establish User Name Authentication', 'crypto': 'Encryption module', 'key': 'Long term key operations', 'generate': 'Generate new keys', 'rsa': 'Generate RSA keys', 'ssh': 'Configure ssh options', 'transport': 'Define transport protocols for line', 'input': 'Define which protocols to use when connecting to the terminal server', 'local': 'Local password checking', 'access-class': 'Filter connections based on an IP access list', 'port-security': 'Security related command', 'maximum': 'Max secure addresses', 'mac-address': 'Secure mac address', 'sticky': 'Configure dynamic secure addresses as sticky', 'violation': 'Security violation mode', 'mac': 'MAC configuration', 'address-table': 'MAC forwarding table', 'cdp': 'CDP information', 'neighbors': 'CDP neighbor entries', 'status': 'Show interface line status', 'priority': 'Set the bridge priority for the spanning tree', 'bpduguard': 'Don\'t accept BPDUs on this interface', 'domain': 'IP DNS Resolver', 'auto-cost': 'Calculate OSPF interface cost according to bandwidth', 'history': 'Display the session command history', 'clock rate': '', 'A.B.C.D': 'IP address', 'MASK': 'IP subnet mask', 'WORD': 'Text',
  'eigrp': 'Enhanced Interior Gateway Routing Protocol (EIGRP)', 'standby': 'HSRP interface configuration commands', 'glbp': 'Gateway Load Balancing Protocol interface commands', 'preempt': 'Overthrow lower priority designated routers', 'load-balancing': 'Load balancing method', 'round-robin': 'Load balance in a round-robin manner', 'weighted': 'Load balance in proportion to forwarder weighting', 'host-dependent': 'Load balance equally, source MAC determines forwarder choice', 'redistribute': 'Redistribute information from another routing protocol', 'static': 'Static routes', 'connected': 'Connected networks', 'controllers': 'Interface controller status', 'loopback': 'Loopback interface',
  'LINE': 'Text', 'N': 'Number', 'VLIST': 'VLAN IDs of the allowed VLANs', 'IF': 'Interface name (ex. g0/0)', 'IFR': 'Interface range (ex. f0/1-5)', 'NH': 'Forwarding router\'s address or interface',
};
const CMD = {}; const add = (modes, pat, fn, kind) => { for (const m of modes.split(' ')) (CMD[m] = CMD[m] || []).push({ p: pat.split(' '), fn, kind }); };
const CFGM = 'conf if subif swport svi ifr router ospf eigrp vlan line acl dhcp';
const IFM = { if: 1, subif: 1, swport: 1, svi: 1, ifr: 1 };

function tokenize(raw) {
  const t = []; const re = /\S+/g; let m; while ((m = re.exec(raw))) t.push({ s: m[0], i: m.index });
  // « int g 0/0 » → « int g0/0 » ; « interface range f0/1 - 5 » → un seul jeton
  for (let k = 1; k < t.length; k++) {
    const prev = t[k - 1].s.toLowerCase();
    if ('range'.startsWith(prev) && prev.length >= 1 && k >= 2 && 'interface'.startsWith(t[k - 2].s.toLowerCase())) { const rest = t.slice(k); t.splice(k, rest.length, { s: rest.map(x => x.s).join(''), i: t[k].i }); break; }
    if (/^[a-z]+$/i.test(t[k].s) && t[k + 1] && /^\d/.test(t[k + 1].s) && ('interface'.startsWith(prev) && prev.length >= 2 || prev === 'passive-interface') && IFT.some(x => x[0].startsWith(t[k].s.toLowerCase()))) { t[k] = { s: t[k].s + t[k + 1].s, i: t[k].i }; t.splice(k + 1, 1); }
  }
  return t;
}
function okParam(p, s) {
  switch (p) {
    case 'A.B.C.D': case 'MASK': return ip2n(s) != null;
    case 'IF': return parseIf(s) != null;
    case 'IFR': return /^[a-z]+\d+\/\d+(-\d+)?(,[a-z]*\d+\/\d+(-\d+)?)*$/i.test(s);
    case 'WORD': return true;
    case 'N': return /^\d+$/.test(s);
    case 'VLIST': return parseVlist(s) != null;
    case 'NH': return ip2n(s) != null || parseIf(s) != null;
  }
  return false;
}
const isParam = p => /^[A-Z.]+$/.test(p) && p !== 'LINE' || p === 'A.B.C.D';
function match(d, raw) {
  const mode = d.mode; const list = (CMD[mode] || []).filter(c => kOk(c, d));
  const toks = tokenize(raw); if (!toks.length) return { empty: true };
  let alive = list.map(c => ({ c, args: [], done: false }));
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i].s, tl = t.toLowerCase();
    const live = alive.filter(a => !a.done && a.c.p.length > i);
    const kws = [...new Set(live.map(a => a.c.p[i]).filter(p => !isParam(p) && p !== 'LINE' && p.startsWith(tl)))];
    let chosen = kws.includes(tl) ? [tl] : kws;
    if (chosen.length > 1) return { err: 'ambig', tok: t };
    const next = [];
    for (const a of alive) {
      if (a.done) { next.push(a); continue; }
      const p = a.c.p[i]; if (p === undefined) continue;
      if (p === 'LINE') { next.push({ c: a.c, args: [...a.args, raw.slice(toks[i].i)], done: true }); continue; }
      if (isParam(p)) { if (okParam(p, t)) next.push({ c: a.c, args: [...a.args, t], done: false }); continue; }
      if (chosen.length === 1 && p === chosen[0]) next.push({ c: a.c, args: a.args, done: false });
    }
    // si un mot-clé correspond, il passe avant un paramètre au même endroit
    const kwHit = chosen.length === 1 && next.some(a => a.c.p[i] === chosen[0]);
    alive = kwHit ? next.filter(a => a.c.p[i] === chosen[0] || (a.done && a.c.p.indexOf('LINE') < i)) : next;
    if (!alive.length) return { err: 'invalid', pos: toks[i].i };
  }
  const full = alive.filter(a => a.done || a.c.p.length === toks.length);
  if (!full.length) return { err: 'incomplete' };
  return { c: full[0].c, args: full[0].args };
}
function helpFor(d, raw) {
  const endsSpace = /\s$/.test(raw) || raw === '';
  const toks = tokenize(raw); const list = (CMD[d.mode] || []).filter(c => kOk(c, d));
  const known = endsSpace ? toks : toks.slice(0, -1); const partial = endsSpace ? '' : toks[toks.length - 1].s.toLowerCase();
  let alive = list;
  for (let i = 0; i < known.length; i++) { const t = known[i].s.toLowerCase(); const kws = [...new Set(alive.map(c => c.p[i]).filter(p => p && !isParam(p) && p !== 'LINE' && p.startsWith(t)))]; const ch = kws.includes(t) ? [t] : kws; alive = alive.filter(c => { const p = c.p[i]; if (p === undefined) return false; if (p === 'LINE') return true; if (isParam(p)) return okParam(p, known[i].s); return ch.length === 1 && p === ch[0]; }); }
  const i = known.length; const opts = new Map(); let cr = false;
  for (const c of alive) { const p = c.p[i]; if (p === undefined) { cr = true; continue; } if (c.p[i - 1] === 'LINE') { cr = true; continue; } if (p.startsWith(partial) || isParam(p) || p === 'LINE') opts.set(p, HELP[p] || ''); }
  if (!endsSpace) { const ks = [...opts.keys()].filter(k => !isParam(k) && k !== 'LINE'); return ks.length ? ks.sort().join('  ') : '% Unrecognized command'; }
  const rows = [...opts.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, h]) => '  ' + k.padEnd(18) + ' ' + h); if (cr) rows.push('  <cr>');
  return rows.length ? rows.join('\n') : '% Unrecognized command';
}
function complete(d, raw) {
  const toks = tokenize(raw); if (!toks.length || /\s$/.test(raw)) return raw;
  const list = (CMD[d.mode] || []).filter(c => kOk(c, d)); let alive = list;
  for (let i = 0; i < toks.length - 1; i++) { const t = toks[i].s.toLowerCase(); const kws = [...new Set(alive.map(c => c.p[i]).filter(p => p && !isParam(p) && p !== 'LINE' && p.startsWith(t)))]; const ch = kws.includes(t) ? [t] : kws; alive = alive.filter(c => { const p = c.p[i]; if (p === undefined) return false; if (isParam(p) || p === 'LINE') return true; return ch.length === 1 && p === ch[0]; }); }
  const last = toks[toks.length - 1]; const kws = [...new Set(alive.map(c => c.p[toks.length - 1]).filter(p => p && !isParam(p) && p !== 'LINE' && p.startsWith(last.s.toLowerCase())))];
  if (kws.length === 1) return raw.slice(0, last.i) + kws[0] + ' ';
  return raw;
}

/* ---------- Exécution ---------- */
const PROMPT = { user: '>', priv: '#', conf: '(config)#', if: '(config-if)#', swport: '(config-if)#', svi: '(config-if)#', subif: '(config-subif)#', ifr: '(config-if-range)#', router: '(config-router)#', ospf: '(config-router)#', eigrp: '(config-router)#', vlan: '(config-vlan)#', line: '(config-line)#', acl: '(config-std-nacl)#', dhcp: '(dhcp-config)#' };
function prompt(d, N) { if (d.kind === 'pc') { if (d.pend && d.pend.prompt != null) return d.pend.prompt; if (d.remote && N && N.devs[d.remote]) return prompt(N.devs[d.remote], N); return 'C:\\>'; } if (d.pend && d.pend.prompt != null) return d.pend.prompt; if (d.mode === 'acl' && d.acls[d.cur] && d.acls[d.cur].ext) return d.hostname + '(config-ext-nacl)#'; return d.hostname + PROMPT[d.mode]; }
function setMode(d, m) { d.mode = m; d.seen[m] = true; }
// Exécution « de haut niveau » : en plus de la commande, détecte les voisins EIGRP qui apparaissent ou disparaissent
// (message %DUAL-5-NBRCHANGE sur la console de chaque routeur concerné, file d.logq lue par l'interface).
function fhKeys(N) { const out = {}; if (!Object.values(N.devs).some(d => isRt(d) && Object.values(d.ifs).some(i => i.hsrp || i.glbp))) return out; const C = build(N);
  for (const g of C.fhrp) for (const m of g.members) { out[[g.proto, m.dev, m.ifn, g.grp].join('|')] = g.state(m); if (g.proto === 'glbp' && m.up) for (const fw of g.fwd || []) out[['fwd', m.dev, m.ifn, g.grp, fw.n].join('|')] = fw.actual === m.dev ? 'Active' : 'Listen'; }
  return out; }
function execTop(N, devId, raw) {
  let before = null, fb = {}; try { before = eigrpNbKeys(N); fb = fhKeys(N); } catch (e) { }
  const r = exec(N, devId, raw);
  try { const fa = fhKeys(N);
    for (const k of new Set([...Object.keys(fb), ...Object.keys(fa)])) { const o = fb[k], n = fa[k] || 'Init'; if (o === n || (!o && n === 'Init')) continue; const [pr, dev, ifn, grp, fw] = k.split('|'); const d = N.devs[dev]; if (!d) continue;
      const old = o || (n === 'Listen' ? 'Init' : 'Speak'); (d.logq = d.logq || []).push(pr === 'fwd' ? `%GLBP-6-FWDSTATECHANGE: ${ifn} Grp ${grp} Fwd ${fw} state ${old === 'Speak' ? 'Init' : old} -> ${n}` : `%${pr.toUpperCase()}-6-STATECHANGE: ${ifn} Grp ${grp} state ${old} -> ${n}`); }
  } catch (e) { }
  if (before) { let after = []; try { after = eigrpNbKeys(N); } catch (e) { }
    const msg = (k, upx) => { const [id, as, ip, ifn] = k.split('|'); const d = N.devs[id]; (d.logq = d.logq || []).push(`%DUAL-5-NBRCHANGE: EIGRP-IPv4 ${as}: Neighbor ${ip} (${ifn}) is ${upx ? 'up: new adjacency' : 'down: ' + (upx === false ? 'interface down' : 'holding time expired')}`); };
    for (const k of after) if (!before.includes(k)) msg(k, true);
    for (const k of before) if (!after.includes(k)) { const [id, , , ifn] = k.split('|'); const d = N.devs[id]; msg(k, d && d.ifs[ifn] && d.ifs[ifn].shut ? false : null); }
  }
  const d = N.devs[devId]; if (d.kind !== 'pc' && d.logq && d.logq.length) { r.out = (r.out ? r.out.replace(/\n?$/, '\n') : '') + d.logq.join('\n'); d.logq = []; }
  return r;
}
/* Ctrl+C : une question posée est abandonnée, une configuration ramène en mode privilégié. Un mot de passe demandé pour entrer reste demandé. */
function ctrlC(N, devId) {
  const d = N.devs[devId], e = (d.kind === 'pc' && d.remote && !d.pend && N.devs[d.remote]) || d;
  if (e.pend) { const p = e.pend; if (e.kind !== 'pc' && (p.secret || !p.prompt || /^username/i.test(p.prompt))) return execTop(N, devId, ''); e.pend = null; return { out: '' }; }
  return e.kind !== 'pc' && e.mode !== 'user' && e.mode !== 'priv' ? execTop(N, devId, 'end') : { out: '' };
}
function exec(N, devId, raw) {
  const d = N.devs[devId];
  if (d.pend) { const p = d.pend; d.pend = null; return p.fn(raw); }
  if (d.kind === 'pc') return pcExec(N, d, raw);
  if (/^\s*\^z\s*$/i.test(raw)) raw = 'end';
  if (/^\s*!/.test(raw)) return { out: '' };   // une ligne qui commence par ! est un commentaire
  { const pm = /^(.*?\S)\s*\|\s*(\S+)\s+(.+)$/.exec(raw); if (pm && !/\?\s*$/.test(raw) && /^\s*(do\s+)?(sh|sho|show|more)\b/i.test(pm[1])) {
    const fk = ['include', 'exclude', 'begin', 'section'].find(k => k.startsWith(pm[2].toLowerCase()));
    if (!fk) return { out: `${' '.repeat(raw.indexOf('|') + 2 + prompt(d).length)}^\n% Invalid input detected at '^' marker.` };
    let re; try { re = new RegExp(pm[3].trim()); } catch (e) { re = { test: x => x.includes(pm[3].trim()) }; }
    const r = exec(N, devId, pm[1]); const L = String(r.out || '').split('\n'); let O;
    if (fk === 'include') O = L.filter(x => re.test(x)); else if (fk === 'exclude') O = L.filter(x => !re.test(x));
    else if (fk === 'begin') { const k = L.findIndex(x => re.test(x)); O = k < 0 ? [] : L.slice(k); }
    else { O = []; for (let k = 0; k < L.length; k++) if (!/^\s/.test(L[k]) && re.test(L[k])) { O.push(L[k]); while (k + 1 < L.length && /^\s/.test(L[k + 1])) O.push(L[++k]); } }
    d.seen['pipe ' + fk] = true; return Object.assign({}, r, { out: O.join('\n') }); } }
  if (/\?\s*$/.test(raw)) return { out: helpFor(d, raw.replace(/\?\s*$/, '')), keep: raw.replace(/\?\s*$/, '') };
  let m = match(d, raw);
  // Comme sur un vrai IOS : une commande de configuration globale tapée dans un sous-mode est acceptée et ramène en (config)
  if (m.err && d.mode !== 'conf' && CFGM.split(' ').includes(d.mode)) { const keep = d.mode; d.mode = 'conf'; const g = match(d, raw); if (!g.err && !g.empty) { d.cur = null; m = g; } else d.mode = keep; }
  if (m.empty) return { out: '' };
  if (m.err === 'ambig') return { out: `% Ambiguous command:  "${raw.trim()}"` };
  if (m.err === 'incomplete') return { out: '% Incomplete command.' };
  if (m.err === 'invalid') { const first = (raw.trim().split(/\s+/)[0] || '').toLowerCase(); const tip = d.mode !== 'priv' && d.mode !== 'user' && first.length >= 2 && ('show'.startsWith(first) || 'ping'.startsWith(first) || 'copy'.startsWith(first) || 'write'.startsWith(first)) ? '\n(Astuce : en mode configuration, ajoute « do » devant : do ' + raw.trim() + ')' : ''; const real = /^(no\s+)?(ipv6|vtp|ntp|lldp|cdp|snmp-server|aaa|logging\s+\d|show\s+(ipv6|vtp|lldp|ntp|cdp\s+neighbors\s+detail|processes|memory|logging|ip\s+cache|tech)|debug|undebug|archive|crypto\s+pki|radius|tacacs|license|boot|config-register|monitor\s+session|errdisable|udld|storm-control|power)\b/i.test(raw.trim()) && !tip ? '\n(Simulateur : cette commande existe sur un vrai Cisco, mais elle n’est pas simulée ici. Ce n’est pas une faute de frappe.)' : ''; return { out: ' '.repeat(prompt(d).length + m.pos) + '^\n% Invalid input detected at \'^\' marker.' + tip + real, caret: true }; }
  const r = m.c.fn(N, d, m.args, raw); d.seen['cmd:' + m.c.p.filter(p => !isParam(p) && p !== 'LINE').join(' ')] = true;
  return typeof r === 'string' ? { out: r } : (r || { out: '' });
}
function ifMsgs(N, d, n, wasUp) { const up = ifStatus(N, d.id, n)[1] === 'up'; if (up === wasUp) return ''; const st = up ? 'up' : 'down'; return `%LINK-5-CHANGED: Interface ${n}, changed state to ${up ? 'up' : 'administratively down'}\n` + (up || wasUp ? `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to ${st}` : ''); }
function curIfs(d) { return Array.isArray(d.cur) ? d.cur : [d.cur]; }
function forIfs(N, d, f) { const out = []; for (const n of curIfs(d)) { const r = f(d.ifs[n], n); if (r) out.push(r); } return out.join('\n'); }
function logout(N, d) {
  setMode(d, 'user'); d.cur = null;
  const go = () => {
    const ban = d.banner ? d.banner + '\n' : '';
    if (d.con.login === 'local' && Object.keys(d.users).length) { const askU = () => ({ prompt: 'Username: ', fn: u => { d.pend = { prompt: 'Password: ', secret: true, fn: pw => { if (d.users[u] && d.users[u].pw === pw) { d.pend = null; return { out: '' }; } d.pend = askU(); return { out: '% Login invalid\n' }; } }; return { out: '' }; } }); d.pend = askU(); return { out: ban + '\nUser Access Verification\n' }; }
    if (d.con.login && d.con.pw) { let tries = 0; const ask = () => ({ prompt: 'Password: ', secret: true, fn: pw => { if (pw === d.con.pw) { d.pend = null; return { out: '' }; } if (++tries >= 3) { d.pend = { prompt: '', fn: () => ({ out: '' }) }; return { out: '% Bad passwords' }; } d.pend = ask(); return { out: '' }; } }); d.pend = ask(); return { out: ban + '\nUser Access Verification\n' }; }
    return { out: ban };
  };
  d.pend = { prompt: '', fn: go };
  return { out: `\n${d.hostname} con0 is now available\n\n\n\n\n\nPress RETURN to get started.` };
}
function confirm(d, msg, then) { d.pend = { prompt: msg, fn: a => (/^\s*(y|yes|o|oui)?\s*$/i.test(a) ? then() : { out: '%Aborted' }) }; return { out: '' }; }
function doSave(d) { d.startup = snap(d); d.seen.saved = true; return 'Building configuration...\n[OK]'; }
function encPw(s) { let h = 0x1f; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ('0822' + h.toString(16).toUpperCase().padStart(8, '0') + (s.length * 7).toString(16).toUpperCase()).slice(0, 4 + s.length * 2); }
function secretHash(s) { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return '$1$mERr$' + h.toString(36).padStart(7, 'x') + 'Qb5LzN9Xm0'; }

/* --- Mode utilisateur / privilégié --- */
add('user', 'enable', (N, d) => {
  if (d.secret || d.enpw) { let tries = 0; const ask = () => ({ prompt: 'Password: ', secret: true, fn: pw => { if (pw === (d.secret || d.enpw)) { setMode(d, 'priv'); return { out: '' }; } if (++tries >= 3) return { out: '% Bad secrets\n' }; d.pend = ask(); return { out: '' }; } }); d.pend = ask(); return { out: '' }; }
  setMode(d, 'priv'); return '';
});
add('user priv', 'exit', (N, d) => logout(N, d)); add('user priv', 'logout', (N, d) => logout(N, d));
add('priv', 'disable', (N, d) => { setMode(d, 'user'); return ''; });
add('priv', 'configure terminal', (N, d) => { setMode(d, 'conf'); return 'Enter configuration commands, one per line.  End with CNTL/Z.'; });
const SHOWS = [
  ['show running-config', (N, d) => runCfg(N, d)],
  ['show startup-config', (N, d) => d.startup ? runCfg(N, Object.assign({}, d, Object.fromEntries(CFG.map((k, i) => [k, JSON.parse(d.startup)[i]]))), true) : 'startup-config is not present'],
  ['show ip interface brief', (N, d) => sipib(N, d)],
  ['show ip route', (N, d) => isRt(d) ? sir(N, d) : (d.gw != null ? 'Default gateway is ' + n2ip(d.gw) + '\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty' : 'Default gateway is not set\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty')],
  ['show vlan brief', (N, d) => svb(N, d), 'switch'], ['show vlan', (N, d) => svb(N, d), 'switch'],
  ['show interfaces trunk', (N, d) => sit(N, d), 'switch'],
  ['show ip protocols', (N, d) => sip(N, d), 'router'],
  ['show version', (N, d) => d.kind === 'router' ? `Cisco IOS Software, C1900 Software (C1900-UNIVERSALK9-M), Version 15.1(4)M4, RELEASE SOFTWARE (fc2)\nTechnical Support: http://www.cisco.com/techsupport\n\nROM: System Bootstrap, Version 15.1(4)M4, RELEASE SOFTWARE (fc1)\n\n${d.hostname} uptime is 1 hour, 12 minutes\nSystem image file is "flash0:c1900-universalk9-mz.SPA.151-4.M4.bin"\n\nCisco CISCO1941/K9 (revision 1.0) with 491520K/32768K bytes of memory.\n2 Gigabit Ethernet interfaces\n2 Low-speed serial(sync/async) network interface(s)\n255K bytes of non-volatile configuration memory.\n249856K bytes of ATA System CompactFlash 0 (Read/Write)\n\nConfiguration register is 0x2102` : `Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.0(2)SE4, RELEASE SOFTWARE (fc1)\n\nROM: Bootstrap program is C2960 boot loader\n\n${d.hostname} uptime is 1 hour, 12 minutes\nSystem image file is "flash:c2960-lanbasek9-mz.150-2.SE4.bin"\n\ncisco WS-C2960-24TT-L (PowerPC405) processor with 65536K bytes of memory.\n24 FastEthernet interfaces\n2 Gigabit Ethernet interfaces\n64K bytes of flash-simulated non-volatile configuration memory.\n\nConfiguration register is 0xF`],
  ['show history', (N, d) => (d.hist || []).slice(-10).map(h => '  ' + h).join('\n')],
  ['show ip ospf neighbor', (N, d) => soN(N, d), 'router'],
  ['show ip eigrp neighbors', (N, d) => seN(N, d), 'router'],
  ['show standby', (N, d) => sStandby(N, d), 'router'], ['show standby brief', (N, d) => sStandbyB(N, d), 'router'],
  ['show glbp', (N, d) => sGlbp(N, d), 'router'], ['show glbp brief', (N, d) => sGlbpB(N, d), 'router'],
  ['show ip route eigrp', (N, d) => sir(N, d, r => r.code[0] === 'D'), 'router'],
  ['show ip route ospf', (N, d) => sir(N, d, r => r.code[0] === 'O'), 'router'], ['show ip route rip', (N, d) => sir(N, d, r => r.code[0] === 'R'), 'router'],
  ['show ip route static', (N, d) => sir(N, d, r => r.code === 'S'), 'router'],
  ['show ip route connected', (N, d) => sir(N, d, r => r.code === 'C' || r.code === 'L'), 'router'],
  ['show ip dhcp binding', (N, d) => 'Bindings from all pools not associated with VRF:\nIP address      Client-ID/              Lease expiration        Type\n                Hardware address\n' + (d.leases || []).map(l => n2ip(l.ip).padEnd(16) + ('01' + l.mac.replace(/\./g, '')).padEnd(24) + 'Mar 02 2026 12:00 AM    Automatic').join('\n'), 'router'],
  ['show ip dhcp pool', (N, d) => Object.entries(d.dhcp.pools).map(([n, p]) => `Pool ${n} :\n Utilization mark (high/low)    : 100 / 0\n Total addresses                : ${p.mask != null ? (2 ** (32 - plen(p.mask)) - 2) : 0}\n Leased addresses               : ${(d.leases || []).filter(l => p.net != null && netOf(l.ip, p.mask) === p.net).length}\n Network                        : ${p.net != null ? n2ip(p.net) + ' ' + n2ip(p.mask) : '(non défini)'}\n Default router                 : ${p.gw != null ? n2ip(p.gw) : ''}\n DNS server                     : ${p.dns != null ? n2ip(p.dns) : ''}`).join('\n\n'), 'router'],
  ['show ip ssh', (N, d) => d.rsa ? `SSH Enabled - version ${d.ssh.v === 2 ? '2.0' : '1.99'}\nAuthentication timeout: 120 secs; Authentication retries: 3` : 'SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).'],
  ['show users', (N, d) => '    Line       User       Host(s)              Idle       Location\n*  0 con 0                idle                 00:00:00\n' + Object.values(N.devs).filter(x => x.kind === 'pc' && x.remote === d.id).map((x, k) => `   ${2 + k} vty ${k}     ${x.ruser || ''}`.padEnd(32) + 'idle                 00:00:05 ' + n2ip(x.ip)).join('\n')],
  ['show cdp neighbors', (N, d) => sCdp(N, d)],
  ['show mac address-table', (N, d) => sMac(N, d), 'switch'],
  ['show interfaces status', (N, d) => sIfSt(N, d), 'switch'],
  ['show port-security', (N, d) => 'Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action\n                (Count)       (Count)          (Count)\n---------------------------------------------------------------------------\n' + Object.keys(d.ifs).filter(n => d.ifs[n].ps && d.ifs[n].ps.on).sort(ifSort).map(n => { const p = d.ifs[n].ps; return shortIf(n).padEnd(13) + String(p.max).padStart(9) + String(p.macs.length).padStart(14) + String(p.count).padStart(17) + '         ' + p.viol[0].toUpperCase() + p.viol.slice(1); }).join('\n'), 'switch'],
  ['show spanning-tree', (N, d) => sStp(N, d), 'switch'],
  ['show etherchannel summary', (N, d) => sEth(N, d), 'switch'],
  ['show access-lists', (N, d) => sAcl(N, d), 'router'],
  ['show ip nat translations', (N, d) => sNat(N, d), 'router'],
];
for (const [p, f, k] of SHOWS) { add(p === 'show users' ? 'user priv' : 'priv', p, (N, d) => { d.seen[p] = true; return f(N, d); }, k); }
add('priv', 'show controllers IF', (N, d, [n]) => { const pf = parseIf(n); const nm = pf && pf.base; const i = nm && d.ifs[nm]; if (!i || !nm.startsWith('Serial')) return '% Invalid input detected at \'^\' marker.'; d.seen['show controllers'] = true;
  const l = N.links.find(([a, ia, b, ib]) => (a === d.id && ia === nm) || (b === d.id && ib === nm)); if (!l) return `Interface ${nm}\nHardware is GT96K\nNo serial cable attached`;
  const dce = l[0] === d.id; return `Interface ${nm}\nHardware is GT96K\n${dce ? 'DCE' : 'DTE'} V.35, ${dce ? (i.clock ? 'clock rate ' + i.clock : 'no clock') : 'clocks stopped (l\'horloge vient du côté DCE)'}`; }, 'router');
add('priv', 'show port-security interface IF', (N, d, [n]) => { const pf = parseIf(n); const nm = pf && pf.base; const i = nm && d.ifs[nm]; if (!i) return '% Invalid input detected at \'^\' marker.'; d.seen['show port-security interface'] = true; const p = i.ps; if (!p || !p.on) return 'Port Security              : Disabled\nPort Status                : Secure-down'; return `Port Security              : Enabled\nPort Status                : ${physUp(N, d.id, nm) ? 'Secure-up' : 'Secure-down'}\nViolation Mode             : ${p.viol[0].toUpperCase() + p.viol.slice(1)}\nAging Time                 : 0 mins\nAging Type                 : Absolute\nSecureStatic Address Aging : Disabled\nMaximum MAC Addresses      : ${p.max}\nTotal MAC Addresses        : ${p.macs.length}\nConfigured MAC Addresses   : 0\nSticky MAC Addresses       : ${p.sticky ? p.macs.length : 0}\nLast Source Address:Vlan   : ${p.macs[0] || '0000.0000.0000'}:${i.vlan}\nSecurity Violation Count   : ${p.count}`; }, 'switch');
add('priv', 'show spanning-tree vlan N', (N, d, [v]) => { d.seen['show spanning-tree'] = true; return sStp(N, d, +v); }, 'switch');
for (const [p, f, k] of SHOWS.filter(s => /ip interface brief|version|history/.test(s[0]))) add('user', p, (N, d) => { d.seen[p] = true; return f(N, d); }, k);
/* --- Commandes courantes : interfaces, table ARP, horloge, traceroute (compteurs de trafic à 0 : pas de trafic simulé) --- */
function sIf1(N, d, n) { const i = d.ifs[n]; if (!i) return null; const [a, l] = ifStatus(N, d.id, n); const mac = macOf(d.id + ':' + n), ser = n.startsWith('Serial'), lo = n.startsWith('Loopback'), vl = n.startsWith('Vlan');
  const [bw, dly0] = ifBwDly(n, i);
  const L = [`${n} is ${a}, line protocol is ${l}${isSwPort(d, n) ? (l === 'up' ? ' (connected)' : i.shut ? ' (disabled)' : ' (notconnect)') : ''}`, `  Hardware is ${ser ? 'GT96K Serial' : lo ? 'Loopback' : vl ? 'EtherSVI' : n.startsWith('Fast') ? 'Fast Ethernet' : 'CN Gigabit Ethernet'}${ser || lo ? '' : `, address is ${mac} (bia ${mac})`}`];
  if (i.desc) L.push(`  Description: ${i.desc}`); if (i.ip != null) L.push(`  Internet address is ${n2ip(i.ip)}/${plen(i.mask)}`);
  L.push(`  MTU 1500 bytes, BW ${bw} Kbit/sec, DLY ${dly0} usec,`, '     reliability 255/255, txload 1/255, rxload 1/255', `  Encapsulation ${ser ? 'HDLC' : i.encap != null ? '802.1Q Virtual LAN, Vlan ID  ' + i.encap : 'ARPA'}, loopback not set`);
  if (!ser && !lo && !vl) L.push(`  ${i.duplex === 'half' ? 'Half' : i.duplex === 'full' || l === 'up' ? 'Full' : 'Auto'}-duplex, ${i.speed ? i.speed + 'Mb/s' : l === 'up' ? (n.startsWith('Fast') ? '100Mb/s' : '1Gbps') : 'Auto-speed'}, media type is RJ45`);
  L.push('  Last input never, output never, output hang never', '  5 minute input rate 0 bits/sec, 0 packets/sec', '  5 minute output rate 0 bits/sec, 0 packets/sec'); return L.join('\n'); }
const physIfs = d => Object.keys(d.ifs).sort(ifSort);
add('priv', 'show interfaces', (N, d) => { d.seen['show interfaces'] = true; return physIfs(d).map(n => sIf1(N, d, n)).join('\n'); });
add('priv', 'show interfaces IF', (N, d, [x]) => { const p = parseIf(x); const n = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!n || !d.ifs[n]) return '                    ^\n% Invalid input detected at \'^\' marker.'; d.seen['show interfaces ' + n] = true; return sIf1(N, d, n); });
add('priv', 'show interfaces description', (N, d) => { d.seen['show interfaces description'] = true; return ['Interface                      Status         Protocol Description', ...physIfs(d).map(n => { const [a, l] = ifStatus(N, d.id, n); return shortIf(n).padEnd(31) + (a === 'administratively down' ? 'admin down' : a).padEnd(15) + l.padEnd(9) + (d.ifs[n].desc || ''); })].join('\n'); });
add('priv', 'show interfaces IF switchport', (N, d, [x]) => { const p = parseIf(x); const n = p && p.base, i = n && d.ifs[n]; if (!i || !isSwPort(d, n)) return '% Invalid input detected at \'^\' marker.'; d.seen['show interfaces switchport'] = true;
  const tr = i.mode === 'trunk', up = ifStatus(N, d.id, n)[1] === 'up', vn = v => `${v} (${d.vlans[v] || (v === 1 ? 'default' : 'Inactive')})`;
  return [`Name: ${shortIf(n)}`, 'Switchport: Enabled', `Administrative Mode: ${tr ? 'trunk' : i.mset || i.vlan !== 1 ? 'static access' : 'dynamic auto'}`, `Operational Mode: ${!up ? 'down' : tr ? 'trunk' : 'static access'}`, 'Administrative Trunking Encapsulation: dot1q', `Operational Trunking Encapsulation: ${tr && up ? 'dot1q' : 'native'}`, `Negotiation of Trunking: ${i.nonego ? 'Off' : tr ? 'On' : 'Off'}`, `Access Mode VLAN: ${vn(i.vlan)}`, `Trunking Native Mode VLAN: ${vn(i.native)}`, `Voice VLAN: ${i.voice || 'none'}`, `Trunking VLANs Enabled: ${i.allowed ? fmtVlist(i.allowed) : 'ALL'}`, 'Pruning VLANs Enabled: 2-1001', 'Protected: false', 'Unknown unicast blocked: disabled', 'Unknown multicast blocked: disabled'].join('\n'); }, 'switch');
add('priv', 'show vlan id N', (N, d, [v]) => { v = +v; if (!d.vlans[v]) return `VLAN id ${v} not found in current VLAN database`; d.seen['show vlan brief'] = true; const L = svb(N, d).split('\n'); const k = L.findIndex(x => new RegExp('^' + v + '\\s').test(x)); const O = L.slice(0, 2); if (k >= 0) { O.push(L[k]); for (let j = k + 1; j < L.length && /^\s/.test(L[j]); j++) O.push(L[j]); } return O.join('\n'); }, 'switch');
add('priv', 'show mac address-table dynamic', (N, d) => { d.seen['show mac address-table'] = true; return sMac(N, d).split('\n').filter(x => !/STATIC/.test(x)).join('\n'); }, 'switch');
add('priv', 'show running-config interface IF', (N, d, [x]) => { const p = parseIf(x); const n = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!n || !d.ifs[n]) return '% Invalid input detected at \'^\' marker.'; d.seen['show running-config'] = true;
  const L = runCfg(N, d).split('\n'), k = L.indexOf('interface ' + n); const B = []; if (k >= 0) { B.push(L[k]); for (let j = k + 1; j < L.length && L[j] !== '!'; j++) B.push(L[j]); }
  return ['Building configuration...', '', `Current configuration : ${B.join('\n').length + 6} bytes`, '!', ...B, 'end'].join('\n'); });
const clockNow = d => new Date(Date.now() + (d.clkOff || 0));
add('user priv', 'show clock', (N, d) => { const t = clockNow(d), z = x => String(x).padStart(2, '0'), D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][t.getDay()], M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][t.getMonth()];
  return `${d.clkOff != null ? '' : '*'}${z(t.getHours())}:${z(t.getMinutes())}:${z(t.getSeconds())}.${String(t.getMilliseconds()).padStart(3, '0')} UTC ${D} ${M} ${t.getDate()} ${t.getFullYear()}`; });
add('priv', 'clock set LINE', (N, d, [l]) => { const m = /^(\d{1,2}):(\d{2}):(\d{2})\s+(\d{1,2})\s+([a-z]{3})\w*\s+(\d{4})$/i.exec(l.trim()) || /^(\d{1,2}):(\d{2}):(\d{2})\s+([a-z]{3})\w*\s+(\d{1,2})\s+(\d{4})$/i.exec(l.trim());
  if (!m) return '% Incomplete command.'; const mi = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], a = /^\d/.test(m[4]) ? [m[4], m[5]] : [m[5], m[4]], mo = mi.indexOf(a[1].toLowerCase()); if (mo < 0) return '% Invalid input detected at \'^\' marker.';
  d.clkOff = new Date(+m[6], mo, +a[0], +m[1], +m[2], +m[3]).getTime() - Date.now(); return ''; });
add('priv', 'show flash', (N, d) => d.kind === 'router' ? 'System flash directory:\nFile  Length   Name/status\n  3   33591768 c1900-universalk9-mz.SPA.151-4.M4.bin\n  2   28282    sigdef-category.xml\n  1   227537   sigdef-default.xml\n[33847587 bytes used, 221896413 available, 255744000 total]\n249856K bytes of processor board System flash (Read/Write)' : 'Directory of flash:/\n\n    1  -rw-     4670455          <no date>  2960-lanbasek9-mz.150-2.SE4.bin\n\n64016384 bytes total (59345929 bytes free)');
/* Table ARP : comme en vrai, un voisin n'y est qu'après un échange avec lui (ping, traceroute). L'âge n'est pas simulé : 0. */
function arpNote(N, tr) { for (const h of tr || []) { const f = N.devs[h.from], t = N.devs[h.to]; if (!f || !t) continue;
  const nic = (dev, k) => { const n = k.slice(dev.id.length + 1); return dev.kind === 'pc' ? [dev.ip, dev.mac] : [dev.ifs[n] && dev.ifs[n].ip, macOf(dev.id + ':' + n)]; };
  const [fi, fm] = nic(f, h.fk), [, tm] = nic(t, h.tk);
  if (f.kind !== 'pc') (f.arpc = f.arpc || {})[h.nh] = tm;
  if (t.kind !== 'pc' && fi != null) (t.arpc = t.arpc || {})[fi] = fm; } }
function sArp(N, d) { const L = ['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'];
  for (const n of physIfs(d)) { const i = d.ifs[n]; if (i.ip == null || n.startsWith('Serial') || n.startsWith('Loopback') || ifStatus(N, d.id, n)[1] !== 'up') continue;
    L.push(`Internet  ${n2ip(i.ip).padEnd(17)}-         ${macOf(d.id + ':' + n)}  ARPA   ${n}`);
    for (const [ip, mac] of Object.entries(d.arpc || {})) if (+ip !== i.ip && netOf(+ip, i.mask) === netOf(i.ip, i.mask)) L.push(`Internet  ${n2ip(+ip).padEnd(17)}0         ${mac}  ARPA   ${n}`); }
  return L.join('\n'); }
add('user priv', 'show ip arp', (N, d) => { d.seen['show ip arp'] = true; return sArp(N, d); }, 'router'); add('user priv', 'show arp', (N, d) => { d.seen['show ip arp'] = true; return sArp(N, d); });
add('priv', 'traceroute A.B.C.D', (N, d, [ip]) => { const r = ping(N, d.id, ip, { record: true }); d.seen['traceroute ' + ip] = r.ok; const hops = (r.path || []).map(x => typeof x === 'number' ? n2ip(x) : x); if (r.ok && hops[hops.length - 1] !== ip) hops.push(ip);
  const L = hops.map((h, k) => `  ${k + 1} ${h} ${k ? '1 msec 0 msec 1 msec' : '0 msec 0 msec 0 msec'}`); if (!r.ok) for (let k = hops.length; k < hops.length + 3; k++) L.push(`  ${k + 1}  *  *  *`);
  return `Type escape sequence to abort.\nTracing the route to ${ip}\nVRF info: (vrf in name/id, vrf out name/id)\n${L.join('\n')}`; });
add('user priv', 'terminal length N', () => ''); add('user priv', 'terminal no monitor', () => ''); add('priv', 'terminal monitor', () => '');
/* interface : vitesse, duplex, bande passante (gardés et affichés dans show running-config) */
add('if swport ifr', 'speed WORD', (N, d, [v]) => { if (!/^(10|100|1000|auto)$/.test(v)) return '% Invalid input detected at \'^\' marker.'; return forIfs(N, d, i => { i.speed = v === 'auto' ? null : v; }); });
add('if swport ifr', 'duplex WORD', (N, d, [v]) => { if (!/^(full|half|auto)$/.test(v)) return '% Invalid input detected at \'^\' marker.'; return forIfs(N, d, i => { i.duplex = v === 'auto' ? null : v; }); });
add('if subif', 'bandwidth N', (N, d, [v]) => { if (+v < 1 || +v > 10000000) return '% Invalid input detected at \'^\' marker.'; d.ifs[d.cur].bw = +v; return ''; }, 'router');
add('if subif', 'no bandwidth', (N, d) => { d.ifs[d.cur].bw = null; return ''; }, 'router');

add('priv', 'copy running-config startup-config', (N, d) => { d.pend = { prompt: 'Destination filename [startup-config]? ', fn: () => ({ out: doSave(d) }) }; return { out: '' }; });
add('priv', 'write memory', (N, d) => doSave(d)); add('priv', 'write', (N, d) => doSave(d));
add('priv', 'erase startup-config', (N, d) => { d.pend = { prompt: 'Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]', fn: a => (/^\s*(y|yes)?\s*$/i.test(a) ? (d.startup = null, { out: '[OK]\nErase of nvram: complete' }) : { out: '%Aborted' }) }; return { out: '' }; });
add('priv', 'reload', (N, d) => {
  const boot = () => { loadSnap(d, d.startup); d.cur = null; setMode(d, 'user'); d.seen.reload = true; return { out: `\nSystem Bootstrap, Version 15.1(4)M4, RELEASE SOFTWARE (fc1)\nInitializing memory for ECC\n\nReadonly ROMMON initialized\nboot of "flash:..." using boot helper "bootflash:"\n${d.startup ? '' : '\n         --- System Configuration Dialog ---\n\nWould you like to enter the initial configuration dialog? [yes/no]: no\n'}\nPress RETURN to get started!\n` }; };
  const proceed = () => { d.pend = { prompt: 'Proceed with reload? [confirm]', fn: a => (/^\s*(y|yes)?\s*$/i.test(a) ? boot() : { out: '' }) }; return { out: '' }; };
  if (!saved(d)) { d.pend = { prompt: 'System configuration has been modified. Save? [yes/no]: ', fn: a => { if (/^\s*y/i.test(a)) { const o = doSave(d); const r = proceed(); r.out = o; return r; } if (/^\s*n/i.test(a)) return proceed(); return { out: '% Please answer \'yes\' or \'no\'.' }; } }; return { out: '' }; }
  return proceed();
});
const pingOut = (dst, ok) => `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${dst}, timeout is 2 seconds:\n${ok ? '!!!!!' : '.....'}\nSuccess rate is ${ok ? '100 percent (5/5), round-trip min/avg/max = 1/1/2 ms' : '0 percent (0/5)'}`;
add('user priv', 'ping A.B.C.D', (N, d, [ip]) => { const r = ping(N, d.id, ip, { record: true }); d.seen['ping ' + ip] = r.ok; d.seen.ping = true; return pingOut(ip, r.ok); });

/* --- Configuration globale --- */
add(CFGM, 'exit', (N, d) => { if (d.mode === 'conf') setMode(d, 'priv'); else { setMode(d, 'conf'); d.cur = null; } return ''; });
add(CFGM, 'end', (N, d) => { setMode(d, 'priv'); d.cur = null; return ''; });
add(CFGM, 'do LINE', (N, d, [line]) => { const m = d.mode, c = d.cur; d.mode = 'priv'; const r = exec(N, d.id, line); const back = () => { d.mode = m; d.cur = c; }; if (d.pend) { const pf = d.pend.fn; d.pend.fn = a => { const rr = pf(a); if (!d.pend) back(); return rr; }; } else back(); return r; });
add('conf', 'hostname WORD', (N, d, [h]) => { if (!/^[a-z][a-z0-9-]{0,62}$/i.test(h)) return '% Hostname contains one or more illegal characters.'; d.hostname = h; return ''; });
const court = (d, s) => d.minlen && s.length < d.minlen ? `% Password too short - must be at least ${d.minlen} characters. Password not configured.` : '';
add('conf', 'security passwords min-length N', (N, d, [v]) => { if (+v > 16) return '% Invalid input detected at \'^\' marker.'; d.minlen = +v; return ''; });
add('conf', 'login block-for N attempts N within N', (N, d, [a, b, c]) => { d.blockfor = [a, b, c].join(' '); return ''; });
add('line', 'history size N', () => '');
add('conf', 'enable secret WORD', (N, d, [s]) => { const k = court(d, s); if (k) return k; d.secret = s; return ''; });
add('conf', 'enable password WORD', (N, d, [s]) => { const k = court(d, s); if (k) return k; d.enpw = s; return ''; });
add('conf', 'no enable secret', (N, d) => { d.secret = null; return ''; });
add('conf', 'no enable password', (N, d) => { d.enpw = null; return ''; });
add('conf', 'no ip domain-lookup', (N, d) => { d.dl = false; return ''; });
add('conf', 'ip domain-lookup', (N, d) => { d.dl = true; return ''; });
add('conf', 'service password-encryption', (N, d) => { d.pwenc = true; return ''; });
add('conf', 'no service password-encryption', (N, d) => { d.pwenc = false; return ''; });
add('conf', 'banner motd LINE', (N, d, [l]) => { const t = l.trim(); const c = t[0]; const e = t.indexOf(c, 1); d.banner = (e > 0 ? t.slice(1, e) : t.slice(1)).trim(); return ''; });
add('conf', 'no banner motd', (N, d) => { d.banner = null; return ''; });
const cgPorts = (d, g) => Object.keys(d.ifs).filter(n => d.ifs[n].cg && d.ifs[n].cg.n === g).sort(ifSort);
const CGP = { active: 'LACP', passive: 'LACP', desirable: 'PAgP', auto: 'PAgP', on: '-' };
/* Un port est dans l'agrégat si les deux côtés s'entendent : même protocole, un côté qui parle, même mode de port */
function cgOk(N, d, n) {
  const i = d.ifs[n], p = i && i.cg && physUp(N, d.id, n) && linkPeer(N, d.id, n), o = p && N.devs[p[0]], j = o && o.kind === 'switch' && o.ifs[p[1]]; if (!j || !j.cg || i.mode !== j.mode) return false;
  const a = i.cg.mode, b = j.cg.mode; return a === 'on' || b === 'on' ? a === b : CGP[a] === CGP[b] && !(['passive', 'auto'].includes(a) && ['passive', 'auto'].includes(b));
}
function sEth(N, d) {
  const G = [...new Set(Object.values(d.ifs).filter(i => i.cg).map(i => i.cg.n))].sort((a, b) => a - b), L = ['Flags:  D - down        P - bundled in port-channel', '        I - stand-alone s - suspended', '        S - Layer2      U - in use', '', 'Number of channel-groups in use: ' + G.length, 'Number of aggregators:           ' + G.length, '', 'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+-----------------------------------------------'];
  for (const g of G) { const P = cgPorts(d, g), f = n => !physUp(N, d.id, n) ? 'D' : cgOk(N, d, n) ? 'P' : CGP[d.ifs[n].cg.mode] === '-' ? 's' : 'I', u = P.some(n => f(n) === 'P'); L.push(String(g).padEnd(7) + ('Po' + g + '(S' + (u ? 'U' : 'D') + ')').padEnd(16) + CGP[d.ifs[P[0]].cg.mode].padEnd(12) + P.map(n => shortIf(n) + '(' + f(n) + ')').join('  ')); }
  return L.join('\n');
}
/* Spanning-tree d'un VLAN : racine, coût, port racine et ports bloqués ; un agrégat compte pour un seul lien */
function stpV(N, v) {
  const W = Object.values(N.devs).filter(d => d.kind === 'switch' && !d.off && d.vlans && d.vlans[v]), por = (d, n) => isSwPort(d, n) && physUp(N, d.id, n) && (d.ifs[n].mode === 'trunk' ? allowedHas(d.ifs[n].allowed, v) : d.ifs[n].vlan === v);
  const bid = {}, ix = (d, n) => Object.keys(N.devs[d].ifs).indexOf(n), E = new Map(); for (const d of W) bid[d.id] = String((d.stp.prio[v] != null ? d.stp.prio[v] : 32768) + v).padStart(6, '0') + macOf(d.id + ':bridge');
  for (const [a, ia, b, ib] of LK(N)) { if (a === b || !bid[a] || !bid[b] || !por(N.devs[a], ia) || !por(N.devs[b], ib)) continue; const k = cgOk(N, N.devs[a], ia) ? a + N.devs[a].ifs[ia].cg.n + b : a + ia, e = E.get(k); if (e) { e.P[a].push(ia); e.P[b].push(ib); } else E.set(k, { a, b, P: { [a]: [ia], [b]: [ib] } }); }
  const L = [...E.values()]; for (const e of L) { const q = e.P[e.a].length, g = [e.a, e.b].every(x => e.P[x].every(n => n.startsWith('Gig'))); e.c = g ? [4, 3][q > 1 ? 1 : 0] : q > 3 ? 8 : [19, 12, 9][q - 1]; for (const x of [e.a, e.b]) e.P[x].sort(ifSort); }
  const R = {}; for (const id of Object.keys(bid).sort((x, y) => bid[x] < bid[y] ? -1 : 1)) {
    if (R[id]) continue; R[id] = { root: id, d: 0, bid }; let ch = true;
    while (ch) { ch = false; for (const e of L) for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) { const s = R[x]; if (!s || s.root !== id || y === id) continue; const k = [String(s.d + e.c).padStart(6, '0'), bid[x], String(ix(x, e.P[x][0])).padStart(4, '0')].join(), t = R[y]; if (!t || k < t.k) { R[y] = { root: id, d: s.d + e.c, k, rp: e.P[y], bid }; ch = true; } else if (t.e === e && k !== t.k) t.k = k; } }
  }
  const blk = {}; for (const e of L) { const f = x => String(R[x].d).padStart(6, '0') + bid[x], y = f(e.a) < f(e.b) ? e.b : e.a; if (!(R[y].rp && R[y].rp[0] === e.P[y][0])) for (const n of e.P[y]) blk[y + ':' + n] = 1; }
  return { R, blk };
}
/* Ports bloqués pour l'affichage du plan : ceux qui ne servent à aucun VLAN où il y a des postes */
function bloques(N) { const S0 = Object.values(N.devs).filter(d => d.kind === 'switch'); if (S0.length < 2) return {}; const V = new Set(), A = new Set(); for (const d of S0) { for (const n in d.ifs) if (isSwPort(d, n) && d.ifs[n].mode === 'access' && physUp(N, d.id, n)) A.add(d.ifs[n].vlan); for (const v in d.vlans) if (+v < 1002) V.add(+v); }
  const B = [...(A.size ? A : V)].slice(0, 16).filter(v => V.has(v)).map(v => stpV(N, v).blk), o = {}; if (B.length) for (const k in B[0]) if (B.every(b => b[k])) o[k] = 1; return o; }
function enterIf(N, d, name) {
  const po = /^po[a-z-]*\s*(\d+)$/i.exec(name); if (po && d.kind === 'switch') { const P = cgPorts(d, +po[1]); if (!P.length) return '% Port-channel' + po[1] + ' : aucun port dans ce groupe. Commence par channel-group sur les ports.'; d.cur = P; setMode(d, 'swport'); return ''; }
  const p = parseIf(name); if (!p) return '% Invalid interface';
  let n = p.base;
  if (p.type === 'Vlan') { if (d.kind !== 'switch') return '% Invalid input detected at \'^\' marker.'; const v = +p.base.slice(4); if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; if (!d.ifs[n]) d.ifs[n] = blankIf(true); d.cur = n; setMode(d, 'svi'); return ''; }
  if (p.type === 'Loopback') { if (d.kind !== 'router' && !isL3(d)) return '% Invalid input detected at \'^\' marker.'; if (!d.ifs[n]) d.ifs[n] = Object.assign(blankIf(false)); d.cur = n; setMode(d, 'if'); return ''; }
  if (!d.ifs[n]) return '% Invalid input detected at \'^\' marker.';
  if (p.sub != null) { if (d.kind !== 'router') return '% Invalid input detected at \'^\' marker.'; n = n + '.' + p.sub; if (!d.ifs[n]) d.ifs[n] = Object.assign(blankIf(false)); d.cur = n; setMode(d, 'subif'); return ''; }
  d.cur = n; setMode(d, isSwPort(d, n) ? 'swport' : 'if'); return '';
}
add('conf if subif swport svi ifr', 'interface IF', (N, d, [n]) => enterIf(N, d, n));
add('conf if subif swport svi ifr', 'interface port-channel N', (N, d, [n]) => enterIf(N, d, 'po' + n), 'switch');
for (const M of Object.keys(CGP)) add('swport ifr', 'channel-group N mode ' + M, (N, d, [n]) => { n = +n; if (n < 1 || n > 48) return '% Invalid input detected at \'^\' marker.'; const neuf = !cgPorts(d, n).length, K = Object.values(d.ifs).find(i => i.cg && i.cg.n === n && CGP[i.cg.mode] !== CGP[M] && !curIfs(d).some(x => d.ifs[x] === i)); if (K) return 'Command rejected: the channel protocol of the group is already ' + CGP[K.cg.mode]; forIfs(N, d, i => { i.cg = { n, mode: M }; }); return neuf ? 'Creating a port-channel interface Port-channel ' + n : ''; }, 'switch');
add('swport ifr', 'no channel-group', (N, d) => { forIfs(N, d, i => { delete i.cg; }); return ''; }, 'switch');
add('conf if subif swport svi ifr', 'interface range IFR', (N, d, [r]) => {
  const out = [];
  for (const part of r.split(',')) { const m = /^([a-z]*)(\d+)\/(\d+)(?:-(\d+))?$/i.exec(part); if (!m) return '% Invalid interface range'; const p = parseIf((m[1] || 'f') + m[2] + '/' + m[3]); if (!p) return '% Invalid interface range'; const a = +m[3], b = m[4] ? +m[4] : a; for (let k = a; k <= b; k++) { const n = p.type + m[2] + '/' + k; if (!d.ifs[n]) return '% Invalid interface range'; out.push(n); } }
  d.cur = out; setMode(d, 'ifr'); return '';
}, 'switch');
add('conf', 'no interface IF', (N, d, [n]) => { const p = parseIf(n); const name = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!name || !d.ifs[name] || !(p.sub != null || p.type === 'Vlan' || p.type === 'Loopback')) return '% Invalid input detected at \'^\' marker.'; delete d.ifs[name]; return ''; });
function parseRoute(args) { const [a, m, nh] = args; const net = ip2n(a), mask = ip2n(m); if (plen(mask) < 0) return { err: '%Inconsistent address and mask' }; if (netOf(net, mask) !== net) return { err: '%Inconsistent address and mask' }; const r = { net, mask }; if (nh != null) { if (ip2n(nh) != null) r.nh = ip2n(nh); else { const p = parseIf(nh); r.ifn = p && (p.sub != null ? p.base + '.' + p.sub : p.base); } } return r; }
add('conf', 'ip route A.B.C.D MASK NH', (N, d, args) => { const r = parseRoute(args); if (r.err) return r.err; if (r.ifn && !d.ifs[r.ifn]) return '% Invalid input detected at \'^\' marker.'; d.routes = d.routes.filter(x => !(x.net === r.net && x.mask === r.mask && x.nh === r.nh && x.ifn === r.ifn)); d.routes.push(r); return ''; }, 'router');
add('conf', 'no ip route A.B.C.D MASK NH', (N, d, args) => { const r = parseRoute(args); const before = d.routes.length; d.routes = d.routes.filter(x => !(x.net === r.net && x.mask === r.mask && (x.nh === r.nh && x.ifn === r.ifn))); return before === d.routes.length ? '%No matching route to delete' : ''; }, 'router');
add('conf', 'no ip route A.B.C.D MASK', (N, d, args) => { const r = parseRoute(args); const before = d.routes.length; d.routes = d.routes.filter(x => !(x.net === r.net && x.mask === r.mask)); return before === d.routes.length ? '%No matching route to delete' : ''; }, 'router');
add('conf', 'ip default-gateway A.B.C.D', (N, d, [g]) => { d.gw = ip2n(g); return ''; }, 'switch');
add('conf', 'no ip default-gateway', (N, d) => { d.gw = null; return ''; }, 'switch');
add('conf vlan', 'vlan N', (N, d, [v]) => { v = +v; if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; if (v >= 1002 && v <= 1005) return `Default VLAN ${v} may not have its name changed.`; if (!d.vlans[v]) d.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); d.cur = v; d.vrange = null; setMode(d, 'vlan'); return ''; }, 'switch');
add('conf vlan', 'vlan VLIST', (N, d, [x]) => { const L = parseVlist(x); if (!L || L.some(v => v >= 1002 && v <= 1005)) return '% Invalid input detected at \'^\' marker.'; for (const v of L) if (!d.vlans[v]) d.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); d.cur = L[0]; d.vrange = L; setMode(d, 'vlan'); return ''; }, 'switch');
add('conf', 'no vlan N', (N, d, [v]) => { v = +v; if (v === 1 || (v >= 1002 && v <= 1005)) return `%Default VLAN ${v} may not be deleted.`; delete d.vlans[v]; return ''; }, 'switch');
add('vlan', 'name WORD', (N, d, [n]) => { if (d.vrange && d.vrange.length > 1) return `(Simulateur : tu viens de créer plusieurs VLAN d’un coup. Donne un nom à un seul à la fois : vlan ${d.vrange[0]}, puis name …)`; d.vlans[d.cur] = n.slice(0, 32); return ''; }, 'switch');
add('conf', 'router rip', (N, d) => { if (!d.rip) d.rip = { v: null, nets: [], noauto: false, passive: [] }; setMode(d, 'router'); return ''; }, 'router');
add('conf', 'no router rip', (N, d) => { d.rip = null; return ''; }, 'router');
add('router', 'version N', (N, d, [v]) => { if (v !== '1' && v !== '2') return '% Invalid input detected at \'^\' marker.'; d.rip.v = +v; return ''; });
add('router', 'no version', (N, d) => { d.rip.v = null; return ''; });
add('router', 'network A.B.C.D', (N, d, [a]) => { const n = ip2n(a); const c = netOf(n, pmask(cfulLen(n))); if (!d.rip.nets.includes(c)) d.rip.nets.push(c); return ''; });
add('router', 'no network A.B.C.D', (N, d, [a]) => { const n = ip2n(a); const c = netOf(n, pmask(cfulLen(n))); d.rip.nets = d.rip.nets.filter(x => x !== c); return ''; });
add('router', 'no auto-summary', (N, d) => { d.rip.noauto = true; return ''; });
add('router', 'auto-summary', (N, d) => { d.rip.noauto = false; return ''; });
add('router', 'no passive-interface IF', (N, d, [n]) => { const p = parseIf(n); if (p) d.rip.passive = d.rip.passive.filter(x => x !== p.base); return ''; });
add('router', 'passive-interface IF', (N, d, [n]) => { const p = parseIf(n); if (p && !d.rip.passive.includes(p.base)) d.rip.passive.push(p.base); return ''; });
add('conf', 'line console N', (N, d, [n]) => { if (n !== '0') return '% Invalid input detected at \'^\' marker.'; d.cur = 'con'; setMode(d, 'line'); return ''; });
add('conf', 'line vty N N', (N, d, [a, b]) => { if (+a > +b || +b > 15) return '% Invalid input detected at \'^\' marker.'; d.cur = 'vty'; d.vty.last = +b; setMode(d, 'line'); return ''; });
add('line', 'password WORD', (N, d, [p]) => { const k = court(d, p); if (k) return k; d[d.cur].pw = p; return ''; });
add('line', 'no password', (N, d) => { d[d.cur].pw = null; return ''; });
add('line', 'login', (N, d) => { const l = d[d.cur]; l.login = true; return l.pw ? '' : '% Login disabled on line, until \'password\' is set'; });
add('line', 'no login', (N, d) => { d[d.cur].login = false; return ''; });
add('line', 'logging synchronous', (N, d) => { d[d.cur].sync = true; return ''; });
add('line', 'no logging synchronous', (N, d) => { d[d.cur].sync = false; return ''; });
add('line', 'exec-timeout N N', () => '');

/* --- OSPF --- */
add('conf', 'router ospf N', (N, d, [p]) => { if (!d.ospf || d.ospf.pid !== +p) d.ospf = { pid: +p, rid: null, nets: [], passive: [], dio: false }; setMode(d, 'ospf'); return ''; }, 'router');
add('conf', 'no router ospf N', (N, d) => { d.ospf = null; return ''; }, 'router');
add('ospf', 'network A.B.C.D A.B.C.D area N', (N, d, [a, w, ar]) => { const n = { a: (ip2n(a) & ~ip2n(w)) >>> 0, w: ip2n(w), area: +ar }; if (!d.ospf.nets.some(x => x.a === n.a && x.w === n.w)) d.ospf.nets.push(n); return ''; });
add('ospf', 'no network A.B.C.D A.B.C.D area N', (N, d, [a, w]) => { const na = (ip2n(a) & ~ip2n(w)) >>> 0; d.ospf.nets = d.ospf.nets.filter(x => !(x.a === na && x.w === ip2n(w))); return ''; });
add('ospf', 'router-id A.B.C.D', (N, d, [r]) => { d.ospf.rid = ip2n(r); return 'Reload or use "clear ip ospf process" command, for this to take effect'; });
add('ospf', 'passive-interface IF', (N, d, [n]) => { const p = parseIf(n); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!nm || !d.ifs[nm]) return '% Invalid input detected at \'^\' marker.'; if (!d.ospf.passive.includes(nm)) d.ospf.passive.push(nm); return ''; });
add('ospf', 'no passive-interface IF', (N, d, [n]) => { const p = parseIf(n); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); d.ospf.passive = d.ospf.passive.filter(x => x !== nm); return ''; });
add('ospf', 'default-information originate', (N, d) => { d.ospf.dio = true; return ''; });
add('ospf', 'no default-information originate', (N, d) => { d.ospf.dio = false; return ''; });
add('ospf', 'auto-cost reference-bandwidth N', () => '% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.');
add('if subif', 'ip ospf cost N', (N, d, [c]) => { d.ifs[d.cur].cost = +c; return ''; });
add('if subif', 'no ip ospf cost', (N, d) => { d.ifs[d.cur].cost = null; return ''; });
/* --- HSRP et GLBP (sur l'interface côté LAN) --- */
function fhCfg(d, proto, g, create) { const i = d.ifs[d.cur]; if (!i[proto]) { if (!create) return null; i[proto] = {}; } if (!i[proto][g]) { if (!create) return null; i[proto][g] = { ip: null, prio: null, pre: false, lb: null }; } return i[proto][g]; }
function fhIp(d, proto, g, a) { const i = d.ifs[d.cur], v = ip2n(a); if (+g < 0 || +g > (proto === 'hsrp' ? 255 : 1023)) return '% Invalid input detected at \'^\' marker.';
  if (i.ip == null) return `% ${proto === 'hsrp' ? 'HSRP' : 'GLBP'}: ${d.cur} : configure d'abord l'adresse IP de l'interface (ip address).`;
  if (netOf(v, i.mask) !== netOf(i.ip, i.mask)) return proto === 'hsrp' ? `% Warning: address is not within a subnet on this interface` : `% GLBP: ${a} is not in the subnet of interface ${d.cur}`;
  if (v === i.ip) return `% address ${a} in group ${g} is the interface address`;
  fhCfg(d, proto, +g, true).ip = v; return ''; }
add('if subif', 'standby N ip A.B.C.D', (N, d, [g, a]) => fhIp(d, 'hsrp', g, a), 'router');
add('if subif', 'standby ip A.B.C.D', (N, d, [a]) => fhIp(d, 'hsrp', '0', a), 'router');
add('if subif', 'standby N priority N', (N, d, [g, p]) => { if (+p > 255) return '% Invalid input detected at \'^\' marker.'; fhCfg(d, 'hsrp', +g, true).prio = +p; return ''; }, 'router');
add('if subif', 'standby N preempt', (N, d, [g]) => { fhCfg(d, 'hsrp', +g, true).pre = true; return ''; }, 'router');
add('if subif', 'no standby N preempt', (N, d, [g]) => { const c = fhCfg(d, 'hsrp', +g); if (c) c.pre = false; return ''; }, 'router');
add('if subif', 'no standby N priority', (N, d, [g]) => { const c = fhCfg(d, 'hsrp', +g); if (c) c.prio = null; return ''; }, 'router');
add('if subif', 'no standby N', (N, d, [g]) => { const i = d.ifs[d.cur]; if (i.hsrp) { delete i.hsrp[+g]; if (!Object.keys(i.hsrp).length) i.hsrp = null; } return ''; }, 'router');
add('if subif', 'no standby', (N, d) => { d.ifs[d.cur].hsrp = null; return ''; }, 'router');
add('if subif', 'glbp N ip A.B.C.D', (N, d, [g, a]) => fhIp(d, 'glbp', g, a), 'router');
add('if subif', 'glbp N priority N', (N, d, [g, p]) => { if (+p < 1 || +p > 255) return '% Invalid input detected at \'^\' marker.'; fhCfg(d, 'glbp', +g, true).prio = +p; return ''; }, 'router');
add('if subif', 'glbp N preempt', (N, d, [g]) => { fhCfg(d, 'glbp', +g, true).pre = true; return ''; }, 'router');
add('if subif', 'no glbp N preempt', (N, d, [g]) => { const c = fhCfg(d, 'glbp', +g); if (c) c.pre = false; return ''; }, 'router');
for (const lb of ['round-robin', 'weighted', 'host-dependent']) add('if subif', 'glbp N load-balancing ' + lb, (N, d, [g]) => { fhCfg(d, 'glbp', +g, true).lb = lb; return ''; }, 'router');
add('if subif', 'no glbp N', (N, d, [g]) => { const i = d.ifs[d.cur]; if (i.glbp) { delete i.glbp[+g]; if (!Object.keys(i.glbp).length) i.glbp = null; } return ''; }, 'router');
/* --- EIGRP --- */
add('conf', 'router eigrp N', (N, d, [a]) => { a = +a; if (a < 1 || a > 65535) return '% Invalid input detected at \'^\' marker.'; if (d.eigrp && d.eigrp.as !== a) return `% Le simulateur ne gère qu'un seul processus EIGRP par routeur : celui de l'AS ${d.eigrp.as} existe déjà.\n  Pour changer de numéro d'AS : no router eigrp ${d.eigrp.as}, puis router eigrp ${a}.`; if (!d.eigrp) d.eigrp = { as: a, nets: [], passive: [], auto: null, redist: false, rid: null }; setMode(d, 'eigrp'); return ''; }, 'router');
add('conf', 'no router eigrp N', (N, d, [a]) => { if (!d.eigrp || d.eigrp.as !== +a) return '% EIGRP: AS ' + a + ' is not configured'; d.eigrp = null; return ''; }, 'router');
function eNet(a, w) {
  const ipn = ip2n(a); if (w == null) { const L = cfulLen(ipn); return { a: netOf(ipn, pmask(L)), w: (~pmask(L)) >>> 0, cls: true }; }
  let wn = ip2n(w), note = '';
  if (!isWild(wn)) { if (plen(wn) < 0) return { err: '% Invalid input detected at \'^\' marker.\n(' + w + ' n\'est ni un masque générique ni un masque de sous-réseau valide.)' }; const ww = (~wn) >>> 0; note = `(Note du simulateur : ${w} est un masque de sous-réseau. IOS le convertit tout seul en masque générique ${n2ip(ww)} = 255.255.255.255 − ${w}.\n Prends l'habitude de taper le masque générique : OSPF et les ACL ne font pas cette conversion.)`; wn = ww; }
  return { a: (ipn & ~wn) >>> 0, w: wn, note };
}
add('eigrp', 'network A.B.C.D', (N, d, [a]) => { const n = eNet(a); if (!d.eigrp.nets.some(x => x.a === n.a && x.w === n.w)) d.eigrp.nets.push(n); return ''; });
add('eigrp', 'network A.B.C.D A.B.C.D', (N, d, [a, w]) => { const n = eNet(a, w); if (n.err) return n.err; if (!d.eigrp.nets.some(x => x.a === n.a && x.w === n.w)) d.eigrp.nets.push({ a: n.a, w: n.w }); return n.note; });
add('eigrp', 'no network A.B.C.D', (N, d, [a]) => { const n = eNet(a); const b = d.eigrp.nets.length; d.eigrp.nets = d.eigrp.nets.filter(x => !(x.a === n.a && x.w === n.w)); return b === d.eigrp.nets.length ? '%EIGRP: Network ' + a + ' not found' : ''; });
add('eigrp', 'no network A.B.C.D A.B.C.D', (N, d, [a, w]) => { const n = eNet(a, w); if (n.err) return n.err; const b = d.eigrp.nets.length; d.eigrp.nets = d.eigrp.nets.filter(x => !(x.a === n.a && x.w === n.w)); return b === d.eigrp.nets.length ? '%EIGRP: Network ' + a + ' not found' : ''; });
add('eigrp', 'no auto-summary', (N, d) => { d.eigrp.auto = false; return ''; });
add('eigrp', 'auto-summary', (N, d) => { d.eigrp.auto = true; return ''; });
add('eigrp', 'redistribute static', (N, d) => { d.eigrp.redist = true; return ''; });
add('eigrp', 'no redistribute static', (N, d) => { d.eigrp.redist = false; return ''; });
add('eigrp', 'eigrp router-id A.B.C.D', (N, d, [r]) => { d.eigrp.rid = ip2n(r); return ''; });
add('eigrp', 'passive-interface IF', (N, d, [n]) => { const p = parseIf(n); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!nm || !d.ifs[nm]) return '% Invalid input detected at \'^\' marker.'; if (!d.eigrp.passive.includes(nm)) d.eigrp.passive.push(nm); return ''; });
add('eigrp', 'no passive-interface IF', (N, d, [n]) => { const p = parseIf(n); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); d.eigrp.passive = d.eigrp.passive.filter(x => x !== nm); return ''; });
/* --- ACL --- */
add('conf', 'access-list N LINE', (N, d, [n, line]) => { if (!isStdNum(n) && !isExtNum(n)) return '% Invalid input detected at \'^\' marker.'; const ext = isExtNum(n); const p = parseRule(ext, line); if (p.err) return p.err; if (!d.acls[n]) d.acls[n] = { ext, rules: [] }; d.acls[n].rules.push(p.remark != null ? { remark: p.remark } : p.r); return ''; }, 'router');
add('conf', 'no access-list N', (N, d, [n]) => { delete d.acls[n]; return ''; }, 'router');
add('conf', 'ip access-list standard WORD', (N, d, [n]) => { if (isExtNum(n)) return '% Invalid input detected at \'^\' marker.'; if (!d.acls[n]) d.acls[n] = { ext: false, rules: [], named: !/^\d+$/.test(n) }; d.cur = n; setMode(d, 'acl'); return ''; }, 'router');
add('conf', 'ip access-list extended WORD', (N, d, [n]) => { if (isStdNum(n)) return '% Invalid input detected at \'^\' marker.'; if (!d.acls[n]) d.acls[n] = { ext: true, rules: [], named: !/^\d+$/.test(n) }; d.cur = n; setMode(d, 'acl'); return ''; }, 'router');
add('conf', 'no ip access-list standard WORD', (N, d, [n]) => { delete d.acls[n]; return ''; }, 'router');
add('conf', 'no ip access-list extended WORD', (N, d, [n]) => { delete d.acls[n]; return ''; }, 'router');
for (const w of ['permit', 'deny', 'remark']) add('acl', w + ' LINE', (N, d, [line]) => { const acl = d.acls[d.cur]; const p = parseRule(acl.ext, w + ' ' + line); if (p.err) return p.err; acl.rules.push(p.remark != null ? { remark: p.remark } : p.r); return ''; });
add('if subif', 'ip access-group WORD in', (N, d, [n]) => { d.ifs[d.cur].acin = n; return ''; });
add('if subif', 'ip access-group WORD out', (N, d, [n]) => { d.ifs[d.cur].acout = n; return ''; });
add('if subif', 'no ip access-group WORD in', (N, d) => { d.ifs[d.cur].acin = null; return ''; });
add('if subif', 'no ip access-group WORD out', (N, d) => { d.ifs[d.cur].acout = null; return ''; });
/* --- NAT --- */
add('if subif', 'ip nat inside', (N, d) => { d.ifs[d.cur].nat = 'inside'; return ''; });
add('if subif', 'ip nat outside', (N, d) => { d.ifs[d.cur].nat = 'outside'; return ''; });
add('if subif', 'no ip nat inside', (N, d) => { d.ifs[d.cur].nat = null; return ''; });
add('if subif', 'no ip nat outside', (N, d) => { d.ifs[d.cur].nat = null; return ''; });
function natSource(d, line, del) {
  const t = line.trim().split(/\s+/); const lw = t.map(x => x.toLowerCase()); const bad = '% Invalid input detected at \'^\' marker.';
  if (lw[0] === 'static') {
    let st;
    if (lw[1] === 'tcp' || lw[1] === 'udp') { const l = ip2n(t[2]), g = ip2n(t[4]); if (l == null || g == null || !/^\d+$/.test(t[3] || '') || !/^\d+$/.test(t[5] || '') || t.length !== 6) return bad; st = { proto: lw[1], local: l, lport: +t[3], global: g, gport: +t[5] }; }
    else { const l = ip2n(t[1]), g = ip2n(t[2]); if (l == null || g == null || t.length !== 3) return bad; st = { local: l, global: g }; }
    const same = x => x.local === st.local && x.global === st.global && x.proto === st.proto && x.lport === st.lport;
    d.nat.statics = d.nat.statics.filter(x => !same(x)); if (!del) d.nat.statics.push(st); return '';
  }
  if (lw[0] === 'list') {
    const acl = t[1]; if (!acl) return '% Incomplete command.'; let r;
    if (lw[2] === 'interface') { const p = parseIf(t[3] || ''); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!nm || !d.ifs[nm]) return bad; r = { acl, ifn: nm, overload: lw[4] === 'overload' }; if (t.length > (r.overload ? 5 : 4)) return bad; }
    else if (lw[2] === 'pool') { if (!t[3]) return '% Incomplete command.'; r = { acl, pool: t[3], overload: lw[4] === 'overload' }; if (t.length > (r.overload ? 5 : 4)) return bad; }
    else return t.length < 3 ? '% Incomplete command.' : bad;
    d.nat.dyn = d.nat.dyn.filter(x => x.acl !== acl); if (!del) d.nat.dyn.push(r); return '';
  }
  return bad;
}
add('conf', 'ip nat inside source LINE', (N, d, [l]) => natSource(d, l, false), 'router');
add('conf', 'no ip nat inside source LINE', (N, d, [l]) => natSource(d, l, true), 'router');
add('conf', 'ip nat pool WORD A.B.C.D A.B.C.D netmask MASK', (N, d, [n, a, b, m]) => { d.nat.pools[n] = { start: ip2n(a), end: ip2n(b), mask: ip2n(m) }; return ''; }, 'router');
add('priv', 'clear ip nat translation *', (N, d) => { d.natx = []; d.seen['clear ip nat translation'] = true; return ''; }, 'router');
/* Les compteurs (extended, Hits, Misses) d'un vrai routeur ne sont pas simulés : ils ne sont pas affichés plutôt qu'inventée. */
add('priv', 'show ip nat statistics', (N, d) => {
  d.seen['show ip nat statistics'] = true;
  const cote = c => { const l = Object.keys(d.ifs).filter(n => d.ifs[n].nat === c); return '  ' + l.join(', '); };
  const dyn = [...new Set((d.natx || []).map(x => x.ig + ' ' + x.il))], nst = d.nat.statics.length;
  const L = ['Total active translations: ' + (nst + dyn.length) + ' (' + nst + ' static, ' + dyn.length + ' dynamic)', 'Outside interfaces:', cote('outside'), 'Inside interfaces:', cote('inside'), 'Dynamic mappings:'];
  d.nat.dyn.forEach((r, k) => {
    L.push('-- Inside Source', '[Id: ' + (k + 1) + '] access-list ' + r.acl + (r.ifn ? ' interface ' + r.ifn : ' pool ' + r.pool) + ' refcount ' + dyn.length);
    const p = r.pool && d.nat.pools[r.pool]; if (!p) return;
    const n = p.end - p.start + 1, u = new Set((d.natx || []).map(x => ip2n(x.ig.split(':')[0])).filter(g => g >= p.start && g <= p.end)).size;
    L.push(' pool ' + r.pool + ': netmask ' + n2ip(p.mask), '\tstart ' + n2ip(p.start) + ' end ' + n2ip(p.end), '\ttype generic, total addresses ' + n + ', allocated ' + u + ' (' + Math.floor(100 * u / n) + '%)');
  });
  return L.join('\n'); }, 'router');
add('conf', 'no ip nat pool WORD', (N, d, [n]) => { delete d.nat.pools[n]; return ''; }, 'router');

/* --- Serveur DHCP du routeur --- */
add('conf', 'ip dhcp excluded-address A.B.C.D', (N, d, [a]) => { d.dhcp.excl.push([ip2n(a), ip2n(a)]); return ''; }, 'router');
add('conf', 'ip dhcp excluded-address A.B.C.D A.B.C.D', (N, d, [a, b]) => { if (ip2n(b) < ip2n(a)) return '% Invalid input detected at \'^\' marker.'; d.dhcp.excl.push([ip2n(a), ip2n(b)]); return ''; }, 'router');
add('conf', 'no ip dhcp excluded-address A.B.C.D A.B.C.D', (N, d, [a, b]) => { d.dhcp.excl = d.dhcp.excl.filter(x => !(x[0] === ip2n(a) && x[1] === ip2n(b))); return ''; }, 'router');
add('conf', 'ip dhcp pool WORD', (N, d, [n]) => { if (!d.dhcp.pools[n]) d.dhcp.pools[n] = { net: null, mask: null, gw: null, dns: null, domain: null, lease: 1 }; d.cur = n; setMode(d, 'dhcp'); return ''; }, 'router');
add('conf', 'no ip dhcp pool WORD', (N, d, [n]) => { delete d.dhcp.pools[n]; return ''; }, 'router');
add('dhcp', 'network A.B.C.D MASK', (N, d, [a, m]) => { const mask = ip2n(m); if (plen(mask) < 0) return '% Invalid input detected at \'^\' marker.'; const p = d.dhcp.pools[d.cur]; p.net = netOf(ip2n(a), mask); p.mask = mask; return ''; });
add('dhcp', 'default-router A.B.C.D', (N, d, [a]) => { d.dhcp.pools[d.cur].gw = ip2n(a); return ''; });
add('dhcp', 'dns-server A.B.C.D', (N, d, [a]) => { d.dhcp.pools[d.cur].dns = ip2n(a); return ''; });
add('dhcp', 'domain-name WORD', (N, d, [n]) => { d.dhcp.pools[d.cur].domain = n; return ''; });
add('dhcp', 'lease N', (N, d, [n]) => { d.dhcp.pools[d.cur].lease = +n; return ''; });
function allocate(N, C, srv, giaddr, pc) {
  const p = Object.values(srv.dhcp.pools).find(x => x.net != null && netOf(giaddr, x.mask) === x.net); if (!p) return null;
  if (!srv.leases) srv.leases = [];
  const mine = srv.leases.find(l => l.mac === pc.mac && netOf(l.ip, p.mask) === p.net); if (mine) return { ip: mine.ip, mask: p.mask, gw: p.gw, dns: p.dns, srv: srv.id };
  const used = new Set([...C.owners.map(o => o.ip), ...srv.leases.map(l => l.ip), ...Object.values(N.devs).filter(x => x.kind === 'pc' && x.ip != null && x !== pc).map(x => x.ip)]);
  const last = (p.net | (~p.mask >>> 0)) >>> 0;
  for (let a = p.net + 1; a < last; a++) { if (used.has(a) || srv.dhcp.excl.some(([x, y]) => a >= x && a <= y)) continue; srv.leases.push({ ip: a, mac: pc.mac, pc: pc.id }); return { ip: a, mask: p.mask, gw: p.gw, dns: p.dns, srv: srv.id }; }
  return null;
}
const srvDh = r => r.kind === 'router' || isL3(r) || !!r.dhcpOn;
function dhcpRequest(N, pc) {
  if (pc.off) return null;
  const C = build(N); const seg = C.find(pc.id + ':nic');
  for (const o of C.owners.filter(x => !x.virt && C.find(x.key) === seg)) {
    const r = N.devs[o.dev]; if (!srvDh(r)) { if (!r.ifs || r.ifs[o.ifn].helper == null) continue; }
    let l = allocate(N, C, r, o.ip, pc); if (l) return l;
    const h = r.ifs ? r.ifs[o.ifn].helper : null;
    if (h != null) { const so = C.owners.find(x => x.ip === h && !x.virt); if (!so || !srvDh(N.devs[so.dev])) continue; if (!ping(N, r.id, h).ok) continue; l = allocate(N, C, N.devs[so.dev], o.ip, pc); if (l) return l; }
  }
  return null;
}
/* --- Utilisateurs, SSH, Telnet --- */
add('conf', 'ip domain-name WORD', (N, d, [n]) => { d.dom = n; return ''; });
add('conf', 'ip domain name WORD', (N, d, [n]) => { d.dom = n; return ''; });
add('conf', 'username WORD secret WORD', (N, d, [u, p]) => { const k = court(d, p); if (k) return k; d.users[u] = { pw: p, secret: true }; return ''; });
add('conf', 'username WORD password WORD', (N, d, [u, p]) => { const k = court(d, p); if (k) return k; d.users[u] = { pw: p, secret: false }; return ''; });
add('conf', 'no username WORD', (N, d, [u]) => { delete d.users[u]; return ''; });
function genKey(d, bits) {
  if (/^(router|switch)$/i.test(d.hostname)) return '% Please define a hostname other than ' + d.hostname + '.';
  if (!d.dom) return '% Please define a domain-name first.';
  if (bits < 360 || bits > 4096) return '% Invalid input detected at \'^\' marker.';
  d.rsa = bits; return `The name for the keys will be: ${d.hostname}.${d.dom}\n% The key modulus size is ${bits} bits\n% Generating ${bits} bit RSA keys, keys will be non-exportable...[OK]\n*Mar 1 00:12:41.123: %SSH-5-ENABLED: SSH 1.99 has been enabled`;
}
add('conf', 'crypto key generate rsa', (N, d) => { if (/^(router|switch)$/i.test(d.hostname) || !d.dom) return genKey(d, 1024); d.pend = { prompt: 'How many bits in the modulus [512]: ', fn: a => ({ out: genKey(d, /^\s*\d+\s*$/.test(a) ? +a : 512).split('\n').slice(1).join('\n') }) }; return { out: `The name for the keys will be: ${d.hostname}.${d.dom}\nChoose the size of the key modulus in the range of 360 to 4096 for your\n  General Purpose Keys. Choosing a key modulus greater than 512 may take\n  a few minutes.\n` }; });
add('conf', 'crypto key generate rsa modulus N', (N, d, [b]) => genKey(d, +b));
add('conf', 'crypto key generate rsa general-keys modulus N', (N, d, [b]) => genKey(d, +b));
add('conf', 'crypto key zeroize rsa', (N, d) => { d.rsa = null; return '% All keys will be removed.\n% All router certs issued using these keys will also be removed.'; });
add('conf', 'ip ssh version N', (N, d, [v]) => { if (v !== '1' && v !== '2') return '% Invalid input detected at \'^\' marker.'; if (!d.rsa || (v === '2' && d.rsa < 768)) return 'Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).'; d.ssh.v = +v; return ''; });
add('conf', 'ip ssh time-out N', () => '');
add('conf', 'ip ssh authentication-retries N', () => '');
for (const t of ['ssh', 'telnet', 'all', 'none']) add('line', 'transport input ' + t, (N, d) => { d[d.cur].transport = t; return ''; });
add('line', 'transport input telnet ssh', (N, d) => { d[d.cur].transport = 'all'; return ''; });
add('line', 'transport input ssh telnet', (N, d) => { d[d.cur].transport = 'all'; return ''; });
add('line', 'login local', (N, d) => { d[d.cur].login = 'local'; return ''; });
add('line', 'access-class WORD in', (N, d, [n]) => { if (d.cur !== 'vty') return '% Invalid input detected at \'^\' marker.'; d.vty.acl = n; return ''; });
add('line', 'no access-class WORD in', (N, d) => { d.vty.acl = null; return ''; });
/* --- Spanning-tree --- */
add('conf', 'spanning-tree mode pvst', (N, d) => { d.stp.mode = 'pvst'; return ''; }, 'switch');
add('conf', 'spanning-tree mode rapid-pvst', (N, d) => { d.stp.mode = 'rapid-pvst'; return ''; }, 'switch');
add('conf', 'spanning-tree vlan N priority N', (N, d, [v, p]) => { if (+p % 4096 || +p > 61440) return '% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440'; d.stp.prio[v] = +p; return ''; }, 'switch');
add('conf', 'spanning-tree vlan N root primary', (N, d, [v]) => { d.stp.prio[v] = 24576; return ''; }, 'switch');
add('conf', 'spanning-tree vlan N root secondary', (N, d, [v]) => { d.stp.prio[v] = 28672; return ''; }, 'switch');
/* --- Sécurité des ports --- */
function psOn(N, d, i, n) { if (!i.mset || i.mode !== 'access') return 'Command rejected: ' + n + ' is a dynamic port.'; if (!i.ps) i.ps = { max: 1, sticky: false, viol: 'shutdown', macs: [], count: 0 }; return null; }
function learnSticky(N, d, i, n) { if (!i.ps || !i.ps.sticky) return; const p = linkPeer(N, d.id, n); if (!p) return; const pd = N.devs[p[0]]; const mac = pd.kind === 'pc' ? pd.mac : macOf(p[0] + ':' + p[1]); if (!i.ps.macs.includes(mac) && i.ps.macs.length < i.ps.max) i.ps.macs.push(mac); }
add('swport ifr', 'switchport port-security', (N, d) => forIfs(N, d, (i, n) => { const e = psOn(N, d, i, n); if (e) return e; i.ps.on = true; learnSticky(N, d, i, n); return ''; }));
add('swport ifr', 'no switchport port-security', (N, d) => forIfs(N, d, i => { i.ps = null; return ''; }));
add('swport ifr', 'switchport port-security maximum N', (N, d, [m]) => forIfs(N, d, (i, n) => { const e = psOn(N, d, i, n); if (e) return e; i.ps.max = Math.max(1, +m); return ''; }));
add('swport ifr', 'switchport port-security mac-address sticky', (N, d) => forIfs(N, d, (i, n) => { const e = psOn(N, d, i, n); if (e) return e; i.ps.sticky = true; if (i.ps.on) learnSticky(N, d, i, n); return ''; }));
for (const v of ['shutdown', 'restrict', 'protect']) add('swport ifr', 'switchport port-security violation ' + v, (N, d) => forIfs(N, d, (i, n) => { const e = psOn(N, d, i, n); if (e) return e; i.ps.viol = v; return ''; }));
add('swport ifr', 'spanning-tree bpduguard enable', (N, d) => { forIfs(N, d, i => { i.bpdug = true; }); return ''; });

/* --- Interfaces --- */
function setIp(N, d, n, a, m) {
  const i = d.ifs[n]; const ip = ip2n(a), mask = ip2n(m); const l = plen(mask);
  if (l < 0) return `% Bad mask ${hex8(mask)} for address ${a}`;
  if (l < 31 && (netOf(ip, mask) === ip || (ip | (~mask >>> 0)) >>> 0 === ip)) return `% Bad mask /${l} for address ${a}`;
  if (n.includes('.') && i.encap == null) return '% Configuring IP routing on a LAN subinterface is only allowed if that\nsubinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q,\nor ISL vLAN.';
  for (const [o, oi] of Object.entries(d.ifs)) { if (o === n || oi.ip == null) continue; const ml = Math.min(l, plen(oi.mask)); if (netOf(ip, pmask(ml)) === netOf(oi.ip, pmask(ml))) return `% ${n2ip(netOf(ip, mask))} overlaps with ${o}`; }
  i.ip = ip; i.mask = mask; return '';
}
add('if subif svi', 'ip address A.B.C.D MASK', (N, d, [a, m]) => setIp(N, d, d.cur, a, m));
add('if subif svi', 'no ip address', (N, d) => { const i = d.ifs[d.cur]; i.ip = i.mask = null; return ''; });
add('if subif svi swport ifr', 'shutdown', (N, d) => forIfs(N, d, (i, n) => { const was = ifStatus(N, d.id, n)[1] === 'up'; i.shut = true; return `%LINK-5-CHANGED: Interface ${n}, changed state to administratively down` + (was ? `\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to down` : ''); }));
add('if subif svi swport ifr', 'no shutdown', (N, d) => forIfs(N, d, (i, n) => { if (!i.shut) return ''; i.shut = false; const st = ifStatus(N, d.id, n); return `%LINK-5-CHANGED: Interface ${n}, changed state to ${st[0] === 'up' ? 'up' : 'down'}` + (st[1] === 'up' ? `\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to up` : ''); }));
add('if subif svi swport ifr', 'description LINE', (N, d, [t]) => { forIfs(N, d, i => { i.desc = t.trim(); }); return ''; });
add('if subif svi swport ifr', 'no description', (N, d) => { forIfs(N, d, i => { i.desc = ''; }); return ''; });
add('if subif svi', 'ip helper-address A.B.C.D', (N, d, [a]) => { d.ifs[d.cur].helper = ip2n(a); return ''; });
add('if subif svi', 'no ip helper-address', (N, d) => { d.ifs[d.cur].helper = null; return ''; });
const CLOCKS = [1200, 2400, 4800, 9600, 19200, 38400, 56000, 64000, 72000, 125000, 128000, 148000, 250000, 500000, 800000, 1000000, 1300000, 2000000, 4000000];
add('if', 'clock rate N', (N, d, [r]) => { if (!d.cur.startsWith('Serial')) return '% Invalid input detected at \'^\' marker.'; if (isDce(N, d.id, d.cur) === false) return 'This command applies only to DCE interfaces'; if (!CLOCKS.includes(+r)) return '        ^\n% Invalid input detected at \'^\' marker.\n(Valeurs possibles : ' + CLOCKS.join(', ') + ')'; d.ifs[d.cur].clock = +r; return ''; });
add('if', 'no clock rate', (N, d) => { d.ifs[d.cur].clock = null; return ''; });
add('subif', 'encapsulation dot1q N', (N, d, [v]) => { v = +v; if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; d.ifs[d.cur].encap = v; return ''; });
add('swport ifr', 'switchport mode access', (N, d) => { forIfs(N, d, i => { i.mode = 'access'; i.mset = true; }); return ''; });
add('swport ifr', 'switchport mode trunk', (N, d) => { if (isL3(d) && curIfs(d).some(n => !d.ifs[n].tenc)) return 'Command rejected: An interface whose trunk encapsulation is "Auto" can not be configured to "trunk" mode.'; forIfs(N, d, i => { if (i.ps) return; i.mode = 'trunk'; i.mset = true; }); return ''; });
add('swport ifr', 'switchport access vlan N', (N, d, [v]) => { v = +v; if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; let msg = ''; if (!d.vlans[v]) { d.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); msg = '% Access VLAN does not exist. Creating vlan ' + v; } forIfs(N, d, i => { i.vlan = v; }); return msg; });
add('swport ifr', 'no switchport access vlan', (N, d) => { forIfs(N, d, i => { i.vlan = 1; }); return ''; });
add('swport ifr', 'switchport trunk native vlan N', (N, d, [v]) => { forIfs(N, d, i => { i.native = +v; }); return ''; });
add('swport ifr', 'switchport trunk allowed vlan VLIST', (N, d, [l]) => { const v = parseVlist(l); forIfs(N, d, i => { i.allowed = v; }); return ''; });
add('swport ifr', 'switchport trunk allowed vlan add VLIST', (N, d, [l]) => { const v = parseVlist(l); forIfs(N, d, i => { if (i.allowed) i.allowed = [...new Set([...i.allowed, ...v])]; }); return ''; });
add('swport ifr', 'switchport trunk allowed vlan all', (N, d) => { forIfs(N, d, i => { i.allowed = null; }); return ''; });
add('swport ifr', 'switchport trunk encapsulation dot1q', (N, d) => { forIfs(N, d, i => { i.tenc = true; }); return ''; });
add('swport ifr', 'switchport nonegotiate', (N, d) => { forIfs(N, d, i => { i.nonego = true; }); return ''; });
add('swport ifr', 'switchport voice vlan N', (N, d, [v]) => { forIfs(N, d, i => { i.voice = +v; }); return ''; });
add('swport ifr', 'spanning-tree portfast', (N, d) => { forIfs(N, d, i => { i.portfast = true; }); return '%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION'; });

/* --- Switch de couche 3 (3560) --- */
add('conf', 'ip routing', (N, d) => { d.iprt = true; return ''; }, 'l3');
add('conf', 'no ip routing', (N, d) => { d.iprt = false; return ''; }, 'l3');
add('conf', 'ip routing', () => '', 'router');
add('swport ifr', 'no switchport', (N, d) => { forIfs(N, d, i => { i.routed = true; i.mode = 'access'; i.vlan = 1; i.ps = null; }); if (!Array.isArray(d.cur)) setMode(d, 'if'); return ''; }, 'l3');
add('if', 'switchport', (N, d) => { if (d.cur.startsWith('Loopback')) return '% Invalid input detected at \'^\' marker.'; const i = d.ifs[d.cur]; delete i.routed; i.ip = i.mask = null; setMode(d, 'swport'); return ''; }, 'l3');
for (const c of CMD.if.slice()) if (/^(no )?(standby|ip access-group|ip ospf)\b/.test(c.p.join(' '))) CMD.svi.push(Object.assign({}, c, { kind: 'l3' }));
for (const pr of ['ospf', 'rip', 'eigrp']) for (const c of CMD.conf) if (c.p[0] === 'router' && c.p[1] === pr) { const f = c.fn; c.fn = (N, d, a, r) => isL3(d) && !d.iprt ? 'IP routing not enabled' : f(N, d, a, r); }

/* ---------- Affichages ---------- */
function runCfg(N, d, startup) {
  const L = []; const p = s => L.push(s);
  p(startup ? 'Using 1 bytes' : 'Building configuration...'); p(''); p(startup ? '' : 'Current configuration : 1 bytes'); p('!'); p('version ' + (d.kind === 'router' ? '15.1' : '15.0'));
  p(d.pwenc ? 'service password-encryption' : 'no service password-encryption'); if (d.minlen != null) p('security passwords min-length ' + d.minlen); p('!'); p('hostname ' + d.hostname); p('!');
  if (d.secret) p('enable secret 5 ' + secretHash(d.secret));
  if (d.enpw) p('enable password ' + (d.pwenc ? '7 ' + encPw(d.enpw) : d.enpw));
  p('!'); if (!d.dl) { p('no ip domain-lookup'); p('!'); }
  if (d.dom) { p('ip domain-name ' + d.dom); p('!'); }
  if (d.dhcp && (d.dhcp.excl.length || Object.keys(d.dhcp.pools).length)) { for (const [a, b] of d.dhcp.excl) p('ip dhcp excluded-address ' + n2ip(a) + (b !== a ? ' ' + n2ip(b) : '')); p('!'); for (const [n, pl] of Object.entries(d.dhcp.pools)) { p('ip dhcp pool ' + n); if (pl.net != null) p(' network ' + n2ip(pl.net) + ' ' + n2ip(pl.mask)); if (pl.gw != null) p(' default-router ' + n2ip(pl.gw)); if (pl.dns != null) p(' dns-server ' + n2ip(pl.dns)); if (pl.domain) p(' domain-name ' + pl.domain); p('!'); } }
  for (const [u, x] of Object.entries(d.users || {})) p('username ' + u + (x.secret ? ' secret 5 ' + secretHash(x.pw) : ' password ' + (d.pwenc ? '7 ' + encPw(x.pw) : x.pw)));
  if (d.ssh && d.ssh.v) { p('!'); p('ip ssh version ' + d.ssh.v); }
  if (d.blockfor) { p('!'); p('login block-for ' + d.blockfor.replace(/^(\S+) (\S+) (\S+)$/, '$1 attempts $2 within $3')); }
  if (d.iprt) { p('!'); p('ip routing'); }
  if (d.kind === 'switch') { p('!'); p('spanning-tree mode ' + d.stp.mode); for (const [v, pr] of Object.entries(d.stp.prio)) p('spanning-tree vlan ' + v + ' priority ' + pr); }
  p('!');
  if (d.kind === 'switch') { const vs = Object.keys(d.vlans).map(Number).filter(v => v > 1 && v < 1002); for (const v of vs) { p('vlan ' + v); p(' name ' + d.vlans[v]); p('!'); } }
  if (d.kind === 'switch') for (const g of [...new Set(Object.values(d.ifs).filter(i => i.cg).map(i => i.cg.n))].sort((a, b) => a - b)) { const i = d.ifs[cgPorts(d, g)[0]]; p('interface Port-channel' + g); if (i.mode === 'trunk') { if (i.native !== 1) p(' switchport trunk native vlan ' + i.native); if (i.allowed) p(' switchport trunk allowed vlan ' + fmtVlist(i.allowed)); p(' switchport mode trunk'); } else if (i.vlan !== 1) p(' switchport access vlan ' + i.vlan); p('!'); }
  for (const n of Object.keys(d.ifs).sort(ifSort)) {
    const i = d.ifs[n]; p('interface ' + n); if (i.desc) p(' description ' + i.desc);
    if (isSwPort(d, n)) {
      if (i.duplex) p(' duplex ' + i.duplex); if (i.speed) p(' speed ' + i.speed);
      if (i.mode === 'access' && i.vlan !== 1) p(' switchport access vlan ' + i.vlan);
      if (i.mode === 'trunk') { if (i.tenc) p(' switchport trunk encapsulation dot1q'); if (i.native !== 1) p(' switchport trunk native vlan ' + i.native); if (i.allowed) p(' switchport trunk allowed vlan ' + fmtVlist(i.allowed)); }
      if (i.mode === 'trunk') p(' switchport mode trunk'); else if (i.vlan !== 1 || i.voice || i.mset) p(' switchport mode access');
      if (i.voice) p(' switchport voice vlan ' + i.voice); if (i.nonego) p(' switchport nonegotiate');
      if (i.ps && i.ps.on) { p(' switchport port-security'); if (i.ps.max !== 1) p(' switchport port-security maximum ' + i.ps.max); if (i.ps.viol !== 'shutdown') p(' switchport port-security violation ' + i.ps.viol); if (i.ps.sticky) { p(' switchport port-security mac-address sticky'); for (const m of i.ps.macs) p(' switchport port-security mac-address sticky ' + m); } }
      if (i.cg) p(' channel-group ' + i.cg.n + ' mode ' + i.cg.mode);
      if (i.portfast) p(' spanning-tree portfast'); if (i.bpdug) p(' spanning-tree bpduguard enable');
    } else {
      if (i.bw) p(' bandwidth ' + i.bw);
      if (i.encap != null) p(' encapsulation dot1Q ' + i.encap);
      if (i.routed) p(' no switchport');
      p(i.ip != null ? ' ip address ' + n2ip(i.ip) + ' ' + n2ip(i.mask) : ' no ip address');
      if (i.helper != null) p(' ip helper-address ' + n2ip(i.helper));
      if (i.acin) p(' ip access-group ' + i.acin + ' in'); if (i.acout) p(' ip access-group ' + i.acout + ' out');
      if (i.nat) p(' ip nat ' + i.nat); if (i.cost) p(' ip ospf cost ' + i.cost);
      for (const [g, c] of Object.entries(i.hsrp || {})) { if (c.ip != null) p(' standby ' + g + ' ip ' + n2ip(c.ip)); if (c.prio != null) p(' standby ' + g + ' priority ' + c.prio); if (c.pre) p(' standby ' + g + ' preempt'); }
      for (const [g, c] of Object.entries(i.glbp || {})) { if (c.ip != null) p(' glbp ' + g + ' ip ' + n2ip(c.ip)); if (c.prio != null) p(' glbp ' + g + ' priority ' + c.prio); if (c.pre) p(' glbp ' + g + ' preempt'); if (c.lb) p(' glbp ' + g + ' load-balancing ' + c.lb); }
      if (!n.includes('.') && !n.startsWith('Vlan') && !n.startsWith('Loopback') && !n.startsWith('Serial') && d.kind === 'router') p(' duplex ' + (i.duplex || 'auto') + '\n speed ' + (i.speed || 'auto'));
      if (i.clock) p(' clock rate ' + i.clock);
    }
    if (i.shut) p(' shutdown'); p('!');
  }
  if (d.rip) { p('router rip'); if (d.rip.v) p(' version ' + d.rip.v); for (const pi of d.rip.passive) p(' passive-interface ' + pi); for (const n of d.rip.nets) p(' network ' + n2ip(n)); if (d.rip.noauto) p(' no auto-summary'); p('!'); }
  if (d.ospf) { p('router ospf ' + d.ospf.pid); if (d.ospf.rid != null) p(' router-id ' + n2ip(d.ospf.rid)); p(' log-adjacency-changes'); for (const pi of d.ospf.passive) p(' passive-interface ' + pi); for (const n of d.ospf.nets) p(' network ' + n2ip(n.a) + ' ' + n2ip(n.w) + ' area ' + n.area); if (d.ospf.dio) p(' default-information originate'); p('!'); }
  if (d.eigrp) { p('router eigrp ' + d.eigrp.as); if (d.eigrp.rid != null) p(' eigrp router-id ' + n2ip(d.eigrp.rid)); for (const pi of d.eigrp.passive) p(' passive-interface ' + pi); if (d.eigrp.redist) p(' redistribute static'); for (const n of d.eigrp.nets) p(' network ' + n2ip(n.a) + (n.cls ? '' : ' ' + n2ip(n.w))); if (d.eigrp.auto === true) p(' auto-summary'); if (d.eigrp.auto === false) p(' no auto-summary'); p('!'); }
  if (d.gw != null) { p('ip default-gateway ' + n2ip(d.gw)); p('!'); }
  if (d.kind === 'router' && d.nat) { for (const [n, pl] of Object.entries(d.nat.pools)) p('ip nat pool ' + n + ' ' + n2ip(pl.start) + ' ' + n2ip(pl.end) + ' netmask ' + n2ip(pl.mask)); for (const r of d.nat.dyn) p('ip nat inside source list ' + r.acl + ' ' + (r.ifn ? 'interface ' + r.ifn : 'pool ' + r.pool) + (r.overload ? ' overload' : '')); for (const st of d.nat.statics) p('ip nat inside source static ' + (st.proto ? st.proto + ' ' + n2ip(st.local) + ' ' + st.lport + ' ' + n2ip(st.global) + ' ' + st.gport : n2ip(st.local) + ' ' + n2ip(st.global))); }
  if (d.kind === 'router' || isL3(d)) { p('ip classless'); for (const r of d.routes) p('ip route ' + n2ip(r.net) + ' ' + n2ip(r.mask) + ' ' + (r.nh != null ? n2ip(r.nh) : r.ifn)); p('!'); }
  if (d.kind === 'router' && d.acls) { for (const [n, a] of Object.entries(d.acls)) { const rl = r => r.remark != null ? 'remark ' + r.remark : r.act + ' ' + (a.ext ? r.proto + ' ' + fmtAddr(r.src) + ' ' + fmtAddr(r.dst) + (r.port != null ? ' eq ' + (PNAME[r.port] || r.port) : '') : (r.src.any ? 'any' : r.src.w === 0 ? 'host ' + n2ip(r.src.ip) : n2ip(r.src.ip) + ' ' + n2ip(r.src.w))); if (/^\d+$/.test(n) && !a.named) { for (const r of a.rules) p('access-list ' + n + ' ' + rl(r)); } else { p('ip access-list ' + (a.ext ? 'extended ' : 'standard ') + n); for (const r of a.rules) p(' ' + rl(r)); } } p('!'); }
  if (d.banner) { p('banner motd ^C' + d.banner + '^C'); p('!'); }
  const line = (name, l) => { p(name); if (l.acl) p(' access-class ' + l.acl + ' in'); if (l.pw) p(' password ' + (d.pwenc ? '7 ' + encPw(l.pw) : l.pw)); if (l.sync) p(' logging synchronous'); if (l.login) p(l.login === 'local' ? ' login local' : ' login'); if (l.transport && l.transport !== 'all' && name.startsWith('line vty')) p(' transport input ' + l.transport); };
  line('line con 0', d.con); p('!'); line('line vty 0 ' + (d.vty.last != null ? d.vty.last : (d.kind === 'switch' ? 15 : 4)), d.vty); p('!'); p('end');
  return L.join('\n').replace('Current configuration : 1 bytes', 'Current configuration : ' + (L.join('\n').length) + ' bytes');
}
function sipib(N, d) {
  const L = ['Interface              IP-Address      OK? Method Status                Protocol'];
  for (const n of Object.keys(d.ifs).sort(ifSort)) { const i = d.ifs[n]; const st = ifStatus(N, d.id, n); L.push(n.padEnd(23) + (i.ip != null ? n2ip(i.ip) : 'unassigned').padEnd(16) + 'YES ' + (i.ip != null ? 'manual' : 'unset ').padEnd(7) + st[0].padEnd(22) + st[1]); }
  return L.join('\n');
}
function sir(N, d, only) {
  const C = build(N); const R = C.rt[d.id].slice().sort((a, b) => a.net - b.net || a.len - b.len);
  const def = R.find(r => r.len === 0);
  const L = ['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP', '       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area', '       E1 - OSPF external type 1, E2 - OSPF external type 2', '       * - candidate default, U - per-user static route', '', 'Gateway of last resort is ' + (def ? (def.nh != null ? n2ip(def.nh) : '0.0.0.0') + ' to network 0.0.0.0' : 'not set'), ''];
  for (const r of R) { if (only && !only(r)) continue;
    const code = (r.code.length > 1 ? r.code : r.code + (r.len === 0 ? '*' : '')).padEnd(5); const dst = n2ip(r.net) + '/' + r.len;
    if (r.code === 'C' || r.code === 'L') L.push(code + '   ' + dst + ' is directly connected, ' + r.ifn);
    else if (r.code === 'S') L.push(code + '   ' + dst + (r.nh != null ? ' [1/0] via ' + n2ip(r.nh) : ' is directly connected, ' + r.ifn));
    else L.push(code + '   ' + dst + ' [' + r.ad + '/' + r.metric + '] via ' + n2ip(r.nh) + ', ' + (r.code === 'R' ? '00:00:' + String(10 + (r.metric * 7) % 40).padStart(2, '0') : r.code[0] === 'D' ? '00:01:' + String(10 + r.metric % 40).padStart(2, '0') : '00:02:' + String(10 + r.metric % 40).padStart(2, '0')) + ', ' + r.ifn);
  }
  return L.join('\n');
}
function svb(N, d) {
  const L = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
  for (const v of Object.keys(d.vlans).map(Number).sort((a, b) => a - b)) {
    const ports = Object.keys(d.ifs).filter(n => isSwPort(d, n) && d.ifs[n].mode === 'access' && d.ifs[n].vlan === v).sort(ifSort).map(shortIf);
    const lines = []; for (let k = 0; k < ports.length; k += 4) lines.push(ports.slice(k, k + 4).join(', '));
    L.push(String(v).padEnd(5) + d.vlans[v].padEnd(33) + (v >= 1002 ? 'act/unsup' : 'active   ') + ' ' + (lines[0] || ''));
    for (const l of lines.slice(1)) L.push(' '.repeat(48) + l);
  }
  return L.join('\n');
}
function sit(N, d) {
  const T = Object.keys(d.ifs).filter(n => isSwPort(d, n) && d.ifs[n].mode === 'trunk' && physUp(N, d.id, n)).sort(ifSort);
  if (!T.length) return '';
  const L = ['Port        Mode         Encapsulation  Status        Native vlan'];
  for (const n of T) L.push(shortIf(n).padEnd(12) + 'on'.padEnd(13) + '802.1q'.padEnd(15) + 'trunking'.padEnd(14) + d.ifs[n].native);
  L.push('', 'Port        Vlans allowed on trunk'); for (const n of T) L.push(shortIf(n).padEnd(12) + (d.ifs[n].allowed ? fmtVlist(d.ifs[n].allowed) : '1-4094'));
  L.push('', 'Port        Vlans allowed and active in management domain'); for (const n of T) L.push(shortIf(n).padEnd(12) + fmtVlist(Object.keys(d.vlans).map(Number).filter(v => v < 1002 && allowedHas(d.ifs[n].allowed, v))));
  return L.join('\n');
}
function soN(N, d) {
  if (!d.ospf) return '';
  const C = build(N); const L = ['Neighbor ID     Pri   State           Dead Time   Address         Interface'];
  for (const n of C.ospf.nb[d.id] || []) L.push(n2ip(n.rid).padEnd(16) + '1'.padEnd(6) + (n.ifn.startsWith('Serial') ? 'FULL/  -' : n.dr ? 'FULL/DR' : 'FULL/BDR').padEnd(16) + '00:00:3' + (n.rid % 9) + '    ' + n2ip(n.ip).padEnd(16) + n.ifn);
  return L.join('\n');
}
function myFh(N, d, proto) { const C = build(N); return C.fhrp.filter(g => g.proto === proto && g.members.some(m => m.dev === d.id)).map(g => ({ g, m: g.members.find(m => m.dev === d.id), C })); }
const ipOf = (g, dev) => { const m = g.members.find(x => x.dev === dev); return m ? n2ip(m.ip) : 'unknown'; };
function sStandby(N, d) {
  return myFh(N, d, 'hsrp').map(({ g, m }) => { const st = g.state(m), sb = g.members.find(x => x.dev === g.standby);
    return `${m.ifn} - Group ${g.grp}\n  State is ${st}\n    ${st === 'Init' ? 0 : 1 + (g.active !== d.id ? 1 : 0)} state change, last state change 00:02:11\n  Virtual IP address is ${g.vip != null ? n2ip(g.vip) : 'unknown'}\n  Active virtual MAC address is ${g.active ? g.vmac : 'unknown'}\n    Local virtual MAC address is ${g.vmac} (v1 default)\n  Hello time 3 sec, hold time 10 sec\n    Next hello sent in 0.784 secs\n  Preemption ${m.pre ? 'enabled' : 'disabled'}\n  Active router is ${g.active === d.id ? 'local' : g.active ? ipOf(g, g.active) + ', priority ' + g.members.find(x => x.dev === g.active).prio + ' (expires in 9.568 sec)' : 'unknown'}\n  Standby router is ${g.standby === d.id ? 'local' : sb ? ipOf(g, sb.dev) + ', priority ' + sb.prio + ' (expires in 9.568 sec)' : 'unknown'}\n  Priority ${m.prio} (${m.prio === 100 ? 'default 100' : 'configured ' + m.prio})\n  Group name is "hsrp-${shortIf(m.ifn)}-${g.grp}" (default)`; }).join('\n');
}
function sStandbyB(N, d) {
  const L = ['                     P indicates configured to preempt.', '                     |', 'Interface   Grp  Pri P State   Active          Standby         Virtual IP'];
  for (const { g, m } of myFh(N, d, 'hsrp')) { const st = g.state(m); L.push(shortIf(m.ifn).padEnd(12) + String(g.grp).padEnd(5) + String(m.prio).padEnd(4) + (m.pre ? 'P ' : '  ') + st.padEnd(8) + (g.active === d.id ? 'local' : g.active ? ipOf(g, g.active) : 'unknown').padEnd(16) + (g.standby === d.id ? 'local' : g.standby ? ipOf(g, g.standby) : 'unknown').padEnd(16) + (g.vip != null ? n2ip(g.vip) : 'unknown')); }
  return L.join('\n');
}
function sGlbpB(N, d) {
  const L = ['Interface   Grp  Fwd Pri State    Address         Active router   Standby router'];
  for (const { g, m } of myFh(N, d, 'glbp')) { const st = g.state(m), who = x => x === d.id ? 'local' : x ? ipOf(g, x) : 'unknown';
    L.push(shortIf(m.ifn).padEnd(12) + String(g.grp).padEnd(5) + '-'.padEnd(4) + String(m.prio).padEnd(4) + st.padEnd(9) + (g.vip != null ? n2ip(g.vip) : 'unknown').padEnd(16) + who(g.active).padEnd(16) + who(g.standby));
    if (m.up) for (const fw of g.fwd || []) L.push(shortIf(m.ifn).padEnd(12) + String(g.grp).padEnd(5) + String(fw.n).padEnd(4) + '-'.padEnd(4) + (fw.actual === d.id ? 'Active' : 'Listen').padEnd(9) + fw.mac.padEnd(16) + who(fw.actual).padEnd(16) + '-'); }
  return L.join('\n');
}
function sGlbp(N, d) {
  return myFh(N, d, 'glbp').map(({ g, m }) => { const st = g.state(m), sb = g.members.find(x => x.dev === g.standby);
    return `${m.ifn} - Group ${g.grp}\n  State is ${st}\n  Virtual IP address is ${g.vip != null ? n2ip(g.vip) : 'unknown'}\n  Hello time 3 sec, hold time 10 sec\n  Preemption ${m.pre ? 'enabled' : 'disabled'}, min delay 0 sec\n  Active is ${g.active === d.id ? 'local' : g.active ? ipOf(g, g.active) : 'unknown'}\n  Standby is ${g.standby === d.id ? 'local' : sb ? ipOf(g, sb.dev) + ', priority ' + sb.prio : 'unknown'}\n  Priority ${m.prio} (${m.prio === 100 ? 'default' : 'configured'})\n  Load balancing: ${g.lb}\n  Group members:\n${g.members.map(x => '    ' + macOf(x.dev + ':' + x.ifn) + ' (' + n2ip(x.ip) + ')' + (x.dev === d.id ? ' local' : '')).join('\n')}\n  There are ${(g.fwd || []).length} forwarders (${(g.fwd || []).filter(f => f.actual === d.id).length} active)` +
      (m.up ? (g.fwd || []).map(fw => `\n  Forwarder ${fw.n}\n    State is ${fw.actual === d.id ? 'Active' : 'Listen'}\n    MAC address is ${fw.mac} (${fw.owner === d.id ? 'default' : 'learnt'})\n    Owner ID is ${macOf(fw.owner + ':' + g.ifnOf[fw.owner])}\n    Active is ${fw.actual === d.id ? 'local' : ipOf(g, fw.actual)}`).join('') : ''); }).join('\n');
}
function seN(N, d) {
  if (!d.eigrp) return '';
  const C = build(N); const L = [`EIGRP-IPv4 Neighbors for AS(${d.eigrp.as})`, 'H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq', '                                                   (sec)         (ms)       Cnt Num'];
  (C.eigrp.nb[d.id] || []).forEach((n, k) => L.push(String(k).padEnd(4) + n2ip(n.ip).padEnd(24) + shortIf(n.ifn).padEnd(23) + String(11 + (n.ip % 4)).padStart(4) + ' 00:0' + (1 + k) + ':1' + (n.ip % 10) + '  ' + String(n.ifn.startsWith('Serial') ? 40 : 1).padStart(4) + '  ' + String(n.ifn.startsWith('Serial') ? 240 : 100).padStart(4) + '  0  ' + (3 + k)));
  return L.join('\n');
}
function fmtAddr(a, std) { if (a.any) return 'any'; if (a.w === 0) return std ? n2ip(a.ip) : 'host ' + n2ip(a.ip); return std ? n2ip(a.ip) + ', wildcard bits ' + n2ip(a.w) : n2ip(a.ip) + ' ' + n2ip(a.w); }
const PNAME = { 80: 'www', 23: 'telnet', 21: 'ftp', 22: '22', 53: 'domain', 25: 'smtp', 110: 'pop3' };
function sAcl(N, d) {
  const L = [];
  for (const [n, a] of Object.entries(d.acls)) { L.push((a.ext ? 'Extended' : 'Standard') + ' IP access list ' + n); let k = 0; for (const r of a.rules) { if (r.remark != null) continue; k += 10; L.push('    ' + k + ' ' + r.act + ' ' + (a.ext ? r.proto + ' ' + fmtAddr(r.src) + ' ' + fmtAddr(r.dst) + (r.port != null ? ' eq ' + (PNAME[r.port] || r.port) : '') : fmtAddr(r.src, true))); } }
  return L.join('\n');
}
function sNat(N, d) {
  const L = ['Pro  Inside global         Inside local          Outside local         Outside global'];
  for (const x of (d.natx || [])) L.push((x.pro || 'icmp').padEnd(5) + x.ig.padEnd(22) + x.il.padEnd(22) + x.og.padEnd(22) + x.og);
  for (const st of d.nat.statics) L.push((st.proto || '---').padEnd(5) + (n2ip(st.global) + (st.proto ? ':' + st.gport : '')).padEnd(22) + (n2ip(st.local) + (st.proto ? ':' + st.lport : '')).padEnd(22) + '---'.padEnd(22) + '---');
  return L.join('\n');
}
function sCdp(N, d) {
  const L = ['Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge', '                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone', '', 'Device ID        Local Intrfce     Holdtme    Capability   Platform    Port ID'];
  for (const n of Object.keys(d.ifs).sort(ifSort)) { const p = linkPeer(N, d.id, n); if (!p || !physUp(N, d.id, n)) continue; const pd = N.devs[p[0]]; if (pd.kind === 'pc') continue; const sh = x => shortIf(x).replace(/^([A-Z][a-z])/, m => ({ Gi: 'Gig ', Fa: 'Fas ', Se: 'Ser ' }[m] || m)); L.push(pd.hostname.padEnd(17) + sh(n).padEnd(18) + '160'.padEnd(11) + (pd.kind === 'router' ? 'R' : 'S I').padEnd(13) + (pd.kind === 'router' ? 'C1941' : '2960').padEnd(12) + sh(p[1])); }
  return L.join('\n');
}
function portMacs(N, d, n, depth) {
  const p = linkPeer(N, d.id, n); if (!p || !physUp(N, d.id, n)) return []; const pd = N.devs[p[0]]; const i = d.ifs[n]; const out = [];
  if (pd.kind === 'pc') out.push([i.mode === 'trunk' ? i.native : i.vlan, pd.mac]);
  else if (pd.kind === 'router') { out.push([i.mode === 'trunk' ? i.native : i.vlan, macOf(p[0] + ':' + p[1])]); if (i.mode === 'trunk') for (const [sn, si] of Object.entries(pd.ifs)) if (sn.startsWith(p[1] + '.') && si.encap != null && !si.shut) out.push([si.encap, macOf(p[0] + ':' + p[1])]); }
  else if (depth > 0) for (const m of Object.keys(pd.ifs).filter(x => isSwPort(pd, x) && x !== p[1])) for (const [v, mac] of portMacs(N, pd, m, depth - 1)) { const ok = i.mode === 'trunk' ? allowedHas(i.allowed, v) && allowedHas(pd.ifs[p[1]].allowed, v) : v === i.vlan; if (ok) out.push([v, mac]); }
  return out;
}
function sMac(N, d) {
  const L = ['          Mac Address Table', '-------------------------------------------', '', 'Vlan    Mac Address       Type        Ports', '----    -----------       --------    -----'];
  const rows = []; for (const n of Object.keys(d.ifs).filter(x => isSwPort(d, x))) for (const [v, mac] of portMacs(N, d, n, 2)) rows.push([v, mac, (d.ifs[n].ps && d.ifs[n].ps.sticky && d.ifs[n].ps.macs.includes(mac)) ? 'STATIC' : 'DYNAMIC', shortIf(n)]);
  rows.sort((a, b) => a[0] - b[0] || (a[3] < b[3] ? -1 : 1)); for (const r of rows) L.push(String(r[0]).padStart(4) + '    ' + r[1].padEnd(18) + r[2].padEnd(12) + r[3]);
  return L.join('\n');
}
function sIfSt(N, d) {
  const L = ['Port      Name               Status       Vlan       Duplex  Speed  Type'];
  for (const n of Object.keys(d.ifs).filter(x => isSwPort(d, x)).sort(ifSort)) { const i = d.ifs[n]; const st = i.shut ? 'disabled' : physUp(N, d.id, n) ? 'connected' : 'notconnect'; L.push(shortIf(n).padEnd(10) + (i.desc || '').slice(0, 18).padEnd(19) + st.padEnd(13) + (i.mode === 'trunk' ? 'trunk' : String(i.vlan)).padEnd(11) + (st === 'connected' ? 'a-full' : 'auto').padEnd(8) + (st === 'connected' ? (n.startsWith('Gig') ? 'a-1000' : 'a-100') : 'auto').padEnd(7) + (n.startsWith('Gig') ? '10/100/1000BaseTX' : '10/100BaseTX')); }
  return L.join('\n');
}
function sStp(N, d, only) {
  const C = build(N); const base = macOf(d.id + ':bridge');
  const vl = only ? [only] : Object.keys(d.vlans).map(Number).filter(v => v < 1002 && (v === 1 || Object.values(d.ifs).some(i => i.vlan === v || i.mode === 'trunk')));
  const L = [];
  for (const v of vl) {
    if (!d.vlans[v]) { L.push('Spanning tree instance(s) for vlan ' + v + ' does not exist.'); continue; }
    const { R, blk } = stpV(N, v), me = R[d.id]; if (!me) { L.push('Spanning tree instance(s) for vlan ' + v + ' does not exist.'); continue; }
    const prio = id => +me.bid[id].slice(0, 6), isRoot = me.root === d.id, rp = me.rp, cgn = n => cgOk(N, d, n) ? d.ifs[n].cg.n : 0, nom = n => cgn(n) ? 'Port-channel' + cgn(n) : n;
    L.push('VLAN' + String(v).padStart(4, '0'), '  Spanning tree enabled protocol ' + (d.stp.mode === 'rapid-pvst' ? 'rstp' : 'ieee'), '  Root ID    Priority    ' + prio(me.root), '             Address     ' + macOf(me.root + ':bridge').toUpperCase());
    const ports = Object.keys(d.ifs).filter(n => isSwPort(d, n) && physUp(N, d.id, n) && (d.ifs[n].mode === 'trunk' ? allowedHas(d.ifs[n].allowed, v) : d.ifs[n].vlan === v)).sort(ifSort);
    L.push(isRoot ? '             This bridge is the root' : '             Cost        ' + me.d + '\n             Port        ' + (cgn(rp[0]) ? 55 + cgn(rp[0]) : Object.keys(d.ifs).indexOf(rp[0]) + 1) + ' (' + nom(rp[0]) + ')');
    L.push('  Bridge ID  Priority    ' + prio(d.id) + '  (priority ' + (prio(d.id) - v) + ' sys-id-ext ' + v + ')', '             Address     ' + base.toUpperCase(), '', 'Interface        Role Sts Cost      Prio.Nbr Type', '---------------- ---- --- --------- -------- --------------------------------');
    const vu = {}; for (const n of ports) { const g = cgn(n); if (g) { if (vu[g]) continue; vu[g] = 1; } const gig = n.startsWith('Gig'), q = g ? cgPorts(d, g).filter(x => cgOk(N, d, x)).length : 1, c = gig ? (q > 1 ? 3 : 4) : q > 3 ? 8 : [19, 12, 9][q - 1]; L.push((g ? 'Po' + g : shortIf(n)).padEnd(17) + (rp && rp.includes(n) ? 'Root FWD ' : blk[d.id + ':' + n] ? 'Altn BLK ' : 'Desg FWD ') + String(c).padEnd(10) + ('128.' + (g ? 55 + g : Object.keys(d.ifs).indexOf(n) + 1)).padEnd(9) + (d.ifs[n].portfast ? 'P2p Edge' : 'P2p')); }
    L.push('');
  }
  return L.join('\n');
}
function sipE(N, d) {
  const e = d.eigrp; if (!e) return ''; const C = build(N);
  return `Routing Protocol is "eigrp ${e.as}"\n  Outgoing update filter list for all interfaces is not set\n  Incoming update filter list for all interfaces is not set\n  Default networks flagged in outgoing updates\n  Default networks accepted from incoming updates\n${e.redist ? '  Redistributing: static\n' : ''}  EIGRP-IPv4 Protocol for AS(${e.as})\n    Metric weight K1=1, K2=0, K3=1, K4=0, K5=0\n    Router-ID: ${n2ip(eigrpRid(C, d))}\n\n  Automatic Summarization: ${e.auto ? 'enabled' : 'disabled'}\n  Maximum path: 4\n  Routing for Networks:\n${e.nets.map(n => '    ' + n2ip(n.a) + (n.cls ? '' : ' ' + n2ip(n.w))).join('\n')}\n  Passive Interface(s):\n${e.passive.map(p => '    ' + p).join('\n')}\n  Routing Information Sources:\n    Gateway         Distance      Last Update\n${(C.eigrp.nb[d.id] || []).map(n => '    ' + n2ip(n.ip).padEnd(16) + '90'.padEnd(14) + '00:01:12').join('\n')}\n  Distance: internal 90 external 170\n\n`;
}
function sip(N, d) {
  const o = sipE(N, d) + (d.ospf ? `Routing Protocol is "ospf ${d.ospf.pid}"\nOutgoing update filter list for all interfaces is not set\nIncoming update filter list for all interfaces is not set\nRouter ID ${n2ip(ospfRid(build(N), d))}\nNumber of areas in this router is 1. 1 normal 0 stub 0 nssa\nMaximum path: 4\nRouting for Networks:\n${d.ospf.nets.map(n => '    ' + n2ip(n.a) + ' ' + n2ip(n.w) + ' area ' + n.area).join('\n')}\nPassive Interface(s):\n${d.ospf.passive.map(p => '    ' + p).join('\n')}\nDistance: (default is 110)\n\n` : '');
  if (!d.rip) return o.trim();
  return o + sipRip(N, d);
}
function sipRip(N, d) {
  const nets = d.rip.nets.map(n => '    ' + n2ip(n)).join('\n');
  return `Routing Protocol is "rip"\nSending updates every 30 seconds, next due in 12 seconds\nInvalid after 180 seconds, hold down 180, flushed after 240\nDefault version control: send version ${d.rip.v || 1}, receive ${d.rip.v ? 'version ' + d.rip.v : 'any version'}\nAutomatic network summarization is ${d.rip.noauto ? 'not ' : ''}in effect\nMaximum path: 4\nRouting for Networks:\n${nets}\nPassive Interface(s):\n${d.rip.passive.map(p => '    ' + p).join('\n')}\nRouting Information Sources:\n  Gateway         Distance      Last Update\nDistance: (default is 120)`;
}

/* ---------- PC (invite Windows) ---------- */
function remoteLogin(N, pc, ip, proto, user) {
  const C = build(N); const o = C.owners.find(x => x.ip === ip2n(ip) && !x.virt); const port = proto === 'ssh' ? 22 : 23;
  const r = ping(N, pc.id, ip, { proto: 'tcp', dport: port });
  const fail = proto === 'ssh' ? `ssh: connect to host ${ip} port 22: Connection timed out` : `Connexion à ${ip}...Impossible d'ouvrir une connexion à l'hôte, sur le port 23: Échec lors de la connexion`;
  if (!o || !r.ok) return { out: fail };
  const d = N.devs[o.dev]; if (d.kind === 'pc') return { out: fail.replace('timed out', 'refused') };
  const tr = d.vty.transport; const okT = tr === 'all' || tr === proto;
  if (!okT || (proto === 'ssh' && !d.rsa)) return { out: proto === 'ssh' ? `ssh: connect to host ${ip} port 22: Connection refused` : `Connexion à ${ip}...Impossible d'ouvrir une connexion à l'hôte, sur le port 23: Échec lors de la connexion` };
  if (d.vty.acl && !aclPermit(d, d.vty.acl, { src: pc.ip, dst: ip2n(ip), proto: 'tcp', dport: port })) return { out: proto === 'ssh' ? `ssh: connect to host ${ip} port 22: Connection refused` : `Connexion à ${ip}...Impossible d'ouvrir une connexion à l'hôte, sur le port 23: Échec lors de la connexion` };
  const open = u => { pc.remote = d.id; pc.ruser = u || ''; pc.rsave = { mode: d.mode, cur: d.cur }; d.mode = 'user'; d.cur = null; d.seen[proto + 'Login'] = true; pc.seen[proto + ' ' + ip] = true; return { out: (d.banner ? d.banner + '\n' : '') + `\n(Connecté en ${proto.toUpperCase()} à ${d.hostname}. Tape « exit » pour revenir au PC.)\n` }; };
  if (d.vty.login === 'local') {
    if (!Object.keys(d.users).length) return { out: '% Login disabled : aucun utilisateur local n\'est défini.' };
    const askPw = u => ({ prompt: (proto === 'ssh' ? u + '@' + ip + "'s " : '') + 'Password: ', secret: true, fn: pw => { if (d.users[u] && d.users[u].pw === pw) return open(u); pc.seen[proto + ' ' + ip] = false; return { out: proto === 'ssh' ? 'Permission denied, please try again.' : '% Login invalid' }; } });
    if (proto === 'ssh') { if (!user) return { out: 'usage: ssh -l <utilisateur> <adresse>' }; pc.pend = askPw(user); return { out: '' }; }
    pc.pend = { prompt: 'Username: ', fn: u => { pc.pend = askPw(u); return { out: '' }; } }; return { out: '\nUser Access Verification\n' };
  }
  if (proto === 'ssh') return { out: `ssh: connect to host ${ip} port 22: Connection refused (SSH demande « login local » et un utilisateur)` };
  if (!d.vty.login || !d.vty.pw) return { out: '\nPassword required, but none set\n\n[Connexion à l\'hôte perdue.]' };
  pc.pend = { prompt: 'Password: ', secret: true, fn: pw => pw === d.vty.pw ? open('') : { out: '% Bad passwords' } }; return { out: '\nUser Access Verification\n' };
}
function pcArp(N, d, dst) {
  if (d.ip == null) return; const tgt = netOf(dst, d.mask) === netOf(d.ip, d.mask) ? dst : d.gw; if (tgt == null) return;
  const C = build(N), seg = C.find(d.id + ':nic'); d.arp = d.arp || {}; d.glbpFwd = d.glbpFwd || {};
  const g = fhrpOf(C, tgt, seg);
  if (g && g.active) { if (g.proto === 'hsrp') { d.arp[n2ip(tgt)] = g.vmac; return; }
    const st = N.fhrp[g.key], n = (g.fwd || []).length; if (!n) return; st.rr = (st.rr || 0) + 1; const k = g.lb === 'round-robin' || !g.lb ? ((st.rr - 1) % n) + 1 : 1; d.glbpFwd[n2ip(tgt)] = k; d.glbpFwd[tgt] = k; d.arp[n2ip(tgt)] = g.fwd[k - 1].mac; return; }
  const o = C.owners.find(x => x.ip === tgt && C.find(x.key) === seg && !x.virt); if (o) d.arp[n2ip(tgt)] = o.dev && N.devs[o.dev].kind === 'pc' ? N.devs[o.dev].mac : macOf(o.dev + ':' + o.ifn);
}
function pcExec(N, d, raw) {
  const t = raw.trim(); const tl = t.toLowerCase();
  if (d.remote) {
    const rd = N.devs[d.remote];
    if (!rd) { d.remote = null; } else {
      if ((tl === 'exit' || tl === 'logout' || tl === 'quit') && (rd.mode === 'user' || rd.mode === 'priv')) { d.remote = null; const sv = d.rsave || { mode: 'user', cur: null }; rd.mode = sv.mode; rd.cur = sv.cur; d.rsave = null; return { out: `\n[Connexion à ${rd.hostname} fermée.]` }; }
      return exec(N, rd.id, raw);
    }
  }
  d.seen[tl] = true;
  const nsl = /^nslookup\s+(\S+)$/.exec(tl);
  if (nsl) { const R = dnsAsk(N, d, nsl[1]); if (!R) return { out: 'DNS request timed out.\n    timeout was 2 seconds.\n*** Le délai de la requête a expiré.' }; const h = `Serveur :   ${R.srv.id}\nAddress:  ${n2ip(d.dns)}\n\n`; return { out: R.ip == null ? h + `*** ${R.srv.id} ne parvient pas à trouver ${nsl[1]} : Non-existent domain` : h + `Nom :    ${nsl[1]}\nAddress:  ${n2ip(R.ip)}` }; }
  const nm = /^(ping\s+-t|ping|tracert|curl)\s+(?:https?:\/\/)?((?=[a-z0-9.-]*[a-z])[a-z0-9.-]+)\/?$/.exec(tl);
  if (nm) { const R = dnsAsk(N, d, nm[2]);
    if (R && R.ip != null) { const a = n2ip(R.ip), x = pcExec(N, d, nm[1] + ' ' + a), k = nm[1].replace(/\s+-t/, ''); d.seen[k + ' ' + nm[2]] = d.seen[k + ' ' + a]; x.out = x.out.replace(`Envoi d'une requête 'Ping'  ${a} avec`, `Envoi d'une requête 'ping' sur ${nm[2]} [${a}] avec`).replace(`l'itinéraire vers ${a} avec`, `l'itinéraire vers ${nm[2]} [${a}] avec`); return x; }
    if (nm[1] === 'curl') return { out: 'curl: (6) Could not resolve host: ' + nm[2] }; }
  if (/^ipconfig\s+\/renew$/.test(tl)) { if (!d.dhcp || d.role === 'srv') return { out: "L'opération a échoué : cette carte a une adresse IP fixe (DHCP désactivé)." }; const l = dhcpRequest(N, d); if (l) { d.ip = l.ip; d.mask = l.mask; d.gw = l.gw; d.dns = l.dns; d.dhcpSrv = l.srv; d.seen.renewOk = true; } else { d.ip = ip2n('169.254.' + (17 + d.id.length * 13 % 200) + '.' + (20 + d.id.charCodeAt(d.id.length - 1) % 200)); d.mask = ip2n('255.255.0.0'); d.gw = null; d.dns = null; d.dhcpSrv = null; d.seen.renewOk = false; } return pcExec(N, d, 'ipconfig'); }
  if (/^ipconfig\s+\/release$/.test(tl)) { if (d.dhcp && d.role !== 'srv') { for (const r of Object.values(N.devs)) if (r.leases) r.leases = r.leases.filter(l => l.mac !== d.mac); d.ip = d.mask = d.gw = d.dns = null; d.dhcpSrv = null; } return pcExec(N, d, 'ipconfig'); }
  const sm = /^ssh\s+(?:-l\s+(\S+)\s+(\S+)|(\S+)@(\S+))$/.exec(t); if (sm) return remoteLogin(N, d, sm[2] || sm[4], 'ssh', sm[1] || sm[3]);
  if (/^ssh\b/.test(tl)) return { out: 'usage: ssh -l <utilisateur> <adresse IP>   (ou ssh utilisateur@adresse)' };
  const tm = /^telnet\s+(\S+)$/.exec(tl); if (tm) return remoteLogin(N, d, tm[1], 'telnet');
  if (!t) return { out: '' };
  if (/^ipconfig(\s+\/all)?$/.test(tl)) return { out: `\nConfiguration IP de Windows\n\nCarte Ethernet Ethernet :\n\n   Adresse physique . . . . . . . . . . . : ${d.mac.replace(/\./g, '').replace(/(..)(?!$)/g, '$1-').toUpperCase()}\n   DHCP activé. . . . . . . . . . . . . . : ${d.dhcp && d.role !== 'srv' ? 'Oui' : 'Non'}\n   Adresse IPv4. . . . . . . . . . . . . .: ${d.ip != null ? n2ip(d.ip) + (d.ip >>> 16 === 0xA9FE ? '(autoconfiguration APIPA)' : '') : '0.0.0.0'}\n   Masque de sous-réseau. . . . . . . . . : ${d.mask != null ? n2ip(d.mask) : '0.0.0.0'}\n   Passerelle par défaut. . . . . . . . . : ${d.gw != null ? n2ip(d.gw) : ''}\n   Serveur DHCP . . . . . . . . . . . . . : ${d.dhcpSrv ? d.dhcpSrv : ''}\n   Serveurs DNS. . . . . . . . . . . . . .: ${d.dns != null ? n2ip(d.dns) : ''}\n` };
  // Changer l'adresse (et la passerelle) du PC : netsh interface ip set address "Ethernet" static <IP> <masque> <passerelle>
  const ns = /^netsh\s+interface\s+ip(?:v4)?\s+set\s+address\s+(?:name=)?"?[^"]+?"?\s+(?:source=)?static\s+(?:address=)?(\S+)\s+(?:mask=)?(\S+)(?:\s+(?:gateway=)?(\S+))?$/i.exec(t);
  if (ns) { const a = ip2n(ns[1]), mk = ip2n(ns[2]), g = ns[3] ? ip2n(ns[3]) : null; if (a == null || mk == null || plen(mk) < 0 || (ns[3] && g == null)) return { out: 'Le paramètre est incorrect.' }; d.ip = a; d.mask = mk; d.gw = g; if (d.role !== 'srv') d.dhcp = false; d.arp = {}; d.seen['netsh'] = true; return { out: '' }; }
  if (/^netsh\b/.test(tl)) return { out: 'Syntaxe : netsh interface ip set address "Ethernet" static <adresse IP> <masque> <passerelle>' };
  if (/^arp\s+-d(\s+\*)?$/.test(tl)) { d.arp = {}; d.glbpFwd = {}; return { out: '' }; }
  if (/^arp\s+-a$/.test(tl)) { const e = Object.entries(d.arp || {}); d.seen['arp -a'] = true; for (const [a, mac] of e) { d.arpLog = (d.arpLog || []).concat(a + '=' + mac).slice(-20); }
    return { out: e.length ? `\nInterface : ${n2ip(d.ip)} --- 0xb\n  Adresse Internet      Adresse physique      Type\n` + e.map(([a, mac]) => '  ' + a.padEnd(22) + mac.replace(/\./g, '').replace(/(..)(?!$)/g, '$1-').padEnd(22) + 'dynamique').join('\n') : 'Aucune entrée ARP trouvée.' }; }
  const tr = /^tracert\s+(\S+)$/.exec(tl);
  if (tr) { if (ip2n(tr[1]) == null) return { out: `Impossible de résoudre le nom système cible ${tr[1]}.` }; { const t0 = ip2n(tr[1]), nh = d.ip != null && netOf(t0, d.mask) === netOf(d.ip, d.mask) ? t0 : d.gw; if (nh == null || !(d.arp || {})[n2ip(nh)]) pcArp(N, d, t0); } const r = ping(N, d.id, tr[1]); d.seen['tracert ' + tr[1]] = r.ok; if (r.ok && r.path && r.path.length) d.seen['via ' + tr[1]] = r.path[0];
    const hopsL = (r.path || []).map(n => typeof n === 'number' ? n2ip(n) : n); if (r.ok && hopsL[hopsL.length - 1] !== tr[1]) hopsL.push(tr[1]);
    const L = hopsL.map((a, k) => `  ${k + 1}    ${k ? '13 ms    13 ms    13 ms' : '<1 ms    <1 ms    <1 ms'}  ${a}`); if (!r.ok) L.push(`  ${hopsL.length + 1}     *        *        *     Délai d'attente de la demande dépassé.`);
    return { out: `\nDétermination de l'itinéraire vers ${tr[1]} avec un maximum de 30 sauts.\n\n${L.join('\n')}\n\n${r.ok ? 'Itinéraire déterminé.' : '(Le simulateur s\'arrête au premier saut sans réponse.)'}` }; }
  const m = /^ping\s+(?:-t\s+)?(\S+)(\s+-t)?$/.exec(tl), pt = /(^ping\s+-t\s)|(\s-t$)/.test(tl);
  if (m) {
    if (ip2n(m[1]) == null) return { out: `La requête Ping n'a pas pu trouver l'hôte ${m[1]}. Vérifiez le nom et essayez à nouveau.` };
    pcArp(N, d, ip2n(m[1]));
    const r = ping(N, d.id, m[1], { record: true }); d.seen['ping ' + m[1]] = r.ok; if (!r.ok) d.seen['pingKO ' + m[1]] = true; else delete d.seen['pingKO ' + m[1]]; d.seen['via ' + m[1]] = r.ok && r.path && r.path.length ? r.path[0] : null; if (d.gw != null) d.seen['ping ' + m[1] + ' gw ' + n2ip(d.gw)] = r.ok;
    const ttl = 255 - (r.hops || 0);
    const lines = r.ok ? Array(4).fill(`Réponse de ${m[1]} : octets=32 temps<1ms TTL=${ttl}`) : Array(4).fill('Délai d\'attente de la demande dépassé.');
    return { out: `\nEnvoi d'une requête 'Ping'  ${m[1]} avec 32 octets de données :\n${lines.join('\n')}\n\nStatistiques Ping pour ${m[1]}:\n    Paquets : envoyés = 4, reçus = ${r.ok ? 4 : 0}, perdus = ${r.ok ? 0 : 4} (perte ${r.ok ? 0 : 100}%),` + (pt ? `\n(ping -t : sur un vrai PC, le ping continue jusqu'à Ctrl+C. Ici, 4 envois : pour simuler une panne « pendant » le ping, coupe le lien puis relance le ping.)` : '') };
  }
  const c = /^curl\s+(?:https?:\/\/)?([0-9.]+)\/?$/.exec(tl);
  if (c) { if (ip2n(c[1]) == null) return { out: 'curl: (6) Could not resolve host: ' + c[1] }; const r = ping(N, d.id, c[1], { proto: 'tcp', dport: 80, record: true }); d.seen['curl ' + c[1]] = r.ok; return { out: r.ok ? '<html><body><h1>Serveur web TSSR<\/h1><p>La page s\'affiche : HTTP (TCP 80) passe.<\/p><\/body><\/html>' : 'curl: (28) Failed to connect to ' + c[1] + ' port 80: Timed out' }; }
  const tn = /^(?:test-netconnection|tnc)\s+(\S+)\s+-port\s+(\d+)$/.exec(tl);
  if (tn) { let a = tn[1]; if (ip2n(a) == null) { const R = dnsAsk(N, d, a); if (!R || R.ip == null) return { out: `AVERTISSEMENT : la résolution du nom ${a} a échoué` }; a = n2ip(R.ip); } const r = ping(N, d.id, a, { proto: 'tcp', dport: +tn[2], record: true }); d.seen['tnc ' + a + ' ' + tn[2]] = r.ok; return { out: `\nComputerName     : ${tn[1]}\nRemoteAddress    : ${a}\nRemotePort       : ${tn[2]}\nSourceAddress    : ${d.ip != null ? n2ip(d.ip) : ''}\nTcpTestSucceeded : ${r.ok ? 'True' : 'False'}\n` }; }
  if (tl === 'help' || tl === '?') return { out: 'Commandes disponibles sur ce PC : Test-NetConnection <IP ou nom> -Port <port>, ipconfig, ipconfig /renew, ipconfig /release, ping <IP> (ou ping -t <IP>), tracert <IP>, arp -a, arp -d, nslookup <nom>, curl http://<IP ou nom>, ssh -l <utilisateur> <IP>, telnet <IP>, netsh interface ip set address "Ethernet" static <IP> <masque> <passerelle>' };
  return { out: `'${t.split(/\s+/)[0]}' n'est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.` };
}

/* ---------- Réseaux de départ ---------- */
function mkNet(devs, links) { const N = { devs: {}, links: [] }; for (const d of devs) N.devs[d.id] = d; N.links = links.map(([a, ia, b, ib]) => [a, canon(N, a, ia), b, canon(N, b, ib)]); return N; }
function canon(N, dev, i) { if (N.devs[dev].kind === 'pc') return 'nic'; const p = parseIf(i); return p.base; }
function preset(N, dev, lines, save = true) { const d = N.devs[dev]; d.mode = 'priv'; for (const l of lines) { exec(N, dev, l); d.pend = null; } d.mode = 'user'; d.cur = null; d.seen = {}; if (save) d.startup = snap(d); }
const R = id => newDev('router', id), SW = id => newDev('switch', id);

return { cgOk, stpV, bloques, aclPermit, isRt, isL3, assoc, LK, RAYON, ZONE, ZIF, fwSync, fwPass, svc, voixDe, l2path, dhcpRequest, linkPeer, shortIf, dnsAsk, ip2n, n2ip, parseIf, newDev, newPC, macOf, mkNet, preset, exec: execTop, execRaw: exec, ctrlC, prompt, isDce, plen, pmask, netOf, isWild, eMetric, helpFor, complete, ping, build, snap, saved, ifStatus, R, SW, CMD, match, fixup };
})();
if (typeof module !== 'undefined') module.exports = CiscoSim;

/* =====================================================================
   Labs : tâches vérifiées automatiquement sur l'état du réseau simulé
   ===================================================================== */
const CiscoLabs = (() => {
const S = CiscoSim; const ip = S.ip2n;
const dv = (N, id) => N.devs[id];
const I = (N, id, n) => dv(N, id).ifs[n] || {};
const hasIp = (N, id, n, a, m) => I(N, id, n).ip === ip(a) && I(N, id, n).mask === ip(m);
const up = (N, id, n) => !!dv(N, id).ifs[n] && S.ifStatus(N, id, n)[1] === 'up';
const route = (N, id, net, mask, nh) => dv(N, id).routes.some(r => r.net === ip(net) && r.mask === ip(mask) && (nh == null || r.nh === ip(nh)));
const pingOk = (N, from, to) => S.ping(N, from, to).ok;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ripOn = (N, id, ...nets) => { const r = dv(N, id).rip; return !!r && r.v === 2 && nets.every(n => r.nets.includes(ip(n))); };
const vlanName = (N, id, v, name) => norm(dv(N, id).vlans && dv(N, id).vlans[v]) === norm(name);
const access = (N, id, n, v) => I(N, id, n).mode === 'access' && I(N, id, n).vlan === v;
const trunk = (N, id, n) => I(N, id, n).mode === 'trunk';
const allSaved = (N, ids) => ids.every(id => S.saved(dv(N, id)));
const ospfNet = (N, id, a, w, area) => { const o = dv(N, id).ospf; return !!o && o.nets.some(n => n.a === ip(a) && n.w === ip(w) && n.area === area); };
const rid = (N, id, r) => !!dv(N, id).ospf && dv(N, id).ospf.rid === ip(r);
const rules = (N, id, n) => (dv(N, id).acls[n] || { rules: [] }).rules.filter(r => r.remark == null);
const isHost = (a, x) => a && !a.any && a.w === 0 && a.ip === ip(x);
const curlOk = (N, from, to) => S.ping(N, from, to, { proto: 'tcp', dport: 80 }).ok;

/* ---------- Configuration de base d'un switch et d'un routeur (fiches de Dimitri) ---------- */
const SW_FICHE = { name: 'S1', ip: '192.168.1.11', mask: '255.255.255.0', gw: '192.168.1.1', pc: '192.168.1.10', en: 'class', con: 'cisco', vty: 'cisco' };
const RT_FICHE = { name: 'R1', lan: '192.168.1.1', lmask: '255.255.255.0', ser: '10.1.1.1', smask: '255.255.255.252', peer: '10.1.1.2', clock: 128000, pc: '192.168.1.10', en: 'class', con: 'cisco', vty: 'cisco' };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pk = a => a[rnd(0, a.length - 1)];
const PWS = ['class', 'cisco', 'tssr', 'admin', 'secret', 'reseau', 'Cisco123', 'Tssr2026', 'console', 'distant'];
const pws = () => { const a = [...PWS].sort(() => Math.random() - .5); return { en: a[0], con: a[1], vty: a[2] }; };
function swRandom() { const x = rnd(2, 250), g = pk([1, 254]); let h = rnd(2, 200); if (h === g) h++; let pc = rnd(2, 200); if (pc === h || pc === g) pc = h + 1 === g ? h + 2 : h + 1;
  return Object.assign({ name: pk(['S2', 'S3', 'SW1', 'SW2', 'SW-COMPTA', 'SW-RH', 'SW-ETAGE1']), ip: `192.168.${x}.${h}`, mask: '255.255.255.0', gw: `192.168.${x}.${g}`, pc: `192.168.${x}.${pc}` }, pws()); }
function rtRandom() { const x = rnd(2, 250), g = pk([1, 254]), a = rnd(1, 254), b = 4 * rnd(0, 63);
  return Object.assign({ name: pk(['R2', 'R3', 'RT1', 'RT-SIEGE', 'RT-AGENCE', 'R-PARIS']), lan: `192.168.${x}.${g}`, lmask: '255.255.255.0', ser: `10.${a}.${b}.${b + 1}`, smask: '255.255.255.252', peer: `10.${a}.${b}.${b + 2}`, clock: pk([64000, 128000, 56000]), pc: `192.168.${x}.${g === 1 ? 10 : 20}` }, pws()); }
const swTopo = p => `   PC1 ${p.pc} ── Fa0/1 [ switch ] G0/1 ── G0/1 [ routeur ${p.gw} ]\n   Adresse de gestion du switch : ${p.ip} / ${p.mask} (interface vlan 1)`;
const rtTopo = p => `   PC1 ${p.pc} ── G0/1 [ ${p.name} ] S0/0/0 (DCE) ═══ S0/0/0 [ voisin ${p.peer} ]\n   LAN : ${p.lan} / ${p.lmask}   ·   WAN : ${p.ser} / ${p.smask}`;
function swNet(p) { const N = S.mkNet([S.SW('S1'), S.R('GW'), S.newPC('PC1', p.pc, p.mask, p.gw)], [['PC1', '', 'S1', 'f0/1'], ['S1', 'g0/1', 'GW', 'g0/1']]);
  S.preset(N, 'GW', ['conf t', 'hostname GW', 'int g0/1', 'ip address ' + p.gw + ' ' + p.mask, 'no shut', 'end']); N.params = p; return N; }
function rtNet(p) { const N = S.mkNet([S.R('R1'), S.R('VOISIN'), S.newPC('PC1', p.pc, p.lmask, p.lan)], [['PC1', '', 'R1', 'g0/1'], ['R1', 's0/0/0', 'VOISIN', 's0/0/0']]);
  S.preset(N, 'VOISIN', ['conf t', 'hostname VOISIN', 'int s0/0/0', 'ip address ' + p.peer + ' ' + p.smask, 'no shut', 'end']); N.params = p; return N; }
const lineOk = (l, pw, last) => l.pw === pw && l.login === true && !!l.sync && (last == null || l.last === last);
// Tâches communes : nom, DNS, mots de passe, chiffrement, sauvegarde, vérification
function baseTasks(id, p, kind, middle, vtyLast) { const D = N => dv(N, id), T = [
  ['Passe en mode privilégié, puis en mode de configuration globale.', 'enable\nconfigure terminal  (abrégé : conf t)', N => !!D(N).seen.conf],
  [`Nomme ${kind === 'switch' ? 'le switch' : 'le routeur'} ${p.name}.`, `hostname ${p.name}`, N => D(N).hostname === p.name],
  ['Désactive la recherche DNS (sinon, une faute de frappe bloque le terminal quelques secondes).', 'no ip domain-lookup', N => !D(N).dl],
  ...middle,
  [`Mot de passe chiffré du mode privilégié : « ${p.en} ».`, `enable secret ${p.en}`, N => D(N).secret === p.en],
  [`Console : mot de passe « ${p.con} », demande du mot de passe, et messages du système qui ne coupent plus ta saisie.`, `line console 0\npassword ${p.con}\nlogin\nlogging synchronous\nexit`, N => lineOk(D(N).con, p.con)],
  [`Accès à distance (lignes vty 0 à ${vtyLast}) : mot de passe « ${p.vty} », login, logging synchronous.`, `line vty 0 ${vtyLast}\npassword ${p.vty}\nlogin\nlogging synchronous\nexit`, N => lineOk(D(N).vty, p.vty, vtyLast)],
  ['Chiffre les mots de passe console et vty dans la configuration, puis reviens en mode privilégié.', 'service password-encryption\nend', N => D(N).pwenc],
 ];
 const cfg = T.slice(1);
 T.push(['Sauvegarde la configuration.', 'copy running-config startup-config\n(puis Entrée à « Destination filename [startup-config]? »)', N => S.saved(D(N)) && cfg.every(t => { try { return t[2](N); } catch (e) { return false; } })]);
 T.push(['Vérifie : show ip interface brief, puis show running-config.', 'show ip interface brief\nshow running-config', N => !!D(N).seen['show ip interface brief'] && !!D(N).seen['show running-config']]);
 return T; }
function swTasks(p) { return [...baseTasks('S1', p, 'switch', [
  [`Adresse de gestion : ${p.ip} / ${p.mask} sur l'interface VLAN 1, puis active-la.`, `interface vlan 1\nip address ${p.ip} ${p.mask}\nno shutdown\nexit`, N => hasIp(N, 'S1', 'Vlan1', p.ip, p.mask) && !I(N, 'S1', 'Vlan1').shut],
  [`Passerelle par défaut : l'adresse du routeur, ${p.gw}.`, `ip default-gateway ${p.gw}`, N => dv(N, 'S1').gw === ip(p.gw)],
 ], 15),
  [`Teste : depuis le switch, pingue le routeur (${p.gw}).`, `ping ${p.gw}  (en mode privilégié)`, N => !!dv(N, 'S1').seen['ping ' + p.gw] && pingOk(N, 'S1', p.gw)],
  [`Depuis PC1, connecte-toi au switch à distance : telnet ${p.ip}, mot de passe « ${p.vty} ».`, `Clique sur PC1 : telnet ${p.ip}\nmot de passe : ${p.vty}\n(exit pour te déconnecter)`, N => dv(N, 'PC1').seen['telnet ' + p.ip] === true],
 ]; }
function rtTasks(p) { return [...baseTasks('R1', p, 'routeur', [
  [`Interface LAN G0/1 : ${p.lan} / ${p.lmask}, puis active-la.`, `interface g0/1\nip address ${p.lan} ${p.lmask}\nno shutdown\nexit`, N => hasIp(N, 'R1', 'GigabitEthernet0/1', p.lan, p.lmask) && !I(N, 'R1', 'GigabitEthernet0/1').shut],
  [`Interface série S0/0/0 (WAN, côté DCE) : ${p.ser} / ${p.smask}, horloge à ${p.clock}, puis active-la.`, `interface s0/0/0\nip address ${p.ser} ${p.smask}\nclock rate ${p.clock}\nno shutdown\nexit`, N => hasIp(N, 'R1', 'Serial0/0/0', p.ser, p.smask) && I(N, 'R1', 'Serial0/0/0').clock === p.clock && !I(N, 'R1', 'Serial0/0/0').shut],
 ], 4),
  ['Vérifie que R1 est bien du côté DCE du câble série (c\'est lui qui donne l\'horloge).', 'show controllers s0/0/0\n(la ligne « DCE V.35, clock rate … » le confirme)', N => !!dv(N, 'R1').seen['show controllers']],
  [`Teste le lien série : depuis le routeur, pingue le voisin (${p.peer}).`, `ping ${p.peer}`, N => !!dv(N, 'R1').seen['ping ' + p.peer] && pingOk(N, 'R1', p.peer)],
  [`Depuis PC1, connecte-toi au routeur à distance : telnet ${p.lan}, mot de passe « ${p.vty} ».`, `Clique sur PC1 : telnet ${p.lan}\nmot de passe : ${p.vty}\n(exit pour te déconnecter)`, N => dv(N, 'PC1').seen['telnet ' + p.lan] === true],
 ]; }

/* ---------- EIGRP : labs construits à partir d'un plan ----------
   Un plan (sp) décrit les routeurs, les liaisons, les réseaux locaux, le numéro d'AS et l'éventuel « Internet » (loopback).
   eiNet(sp) fabrique le réseau simulé ; eiTasks(sp) les tâches (texte, solution détaillée, vérification, rappel, script de test). */
const SH = n => String(n).replace('GigabitEthernet', 'G').replace('FastEthernet', 'Fa').replace('Serial', 'S').replace('Loopback', 'Lo');
const m2s = p => S.n2ip(S.pmask(p)), w2s = p => S.n2ip((~S.pmask(p)) >>> 0), net2s = (a, p) => S.n2ip(S.netOf(ip(a), S.pmask(p)));
function wildTxt(p) { const m = m2s(p).split('.').map(Number); return `masque /${p} = ${m2s(p)} ; masque générique = 255 − chaque octet : ${m.map(o => `255−${o}=${255 - o}`).join(', ')} → ${w2s(p)}`; }
function netTxt(a, p) {
  const o = a.split('.').map(Number), m = m2s(p).split('.').map(Number), n = net2s(a, p);
  if (p % 8 === 0) return `${a}/${p} : le masque garde les ${p / 8} premiers octets tels quels et met le reste à 0 → réseau ${n}`;
  const k = Math.floor(p / 8), size = 256 - m[k], st = Math.floor(o[k] / size) * size;
  return `${a}/${p} : octet intéressant = le ${k + 1}e (${o[k]}) ; taille du bloc = 256 − ${m[k]} = ${size} ; ${o[k]} est dans le bloc ${st}–${st + size - 1} → réseau ${n}`;
}
// Interfaces de chaque routeur d'après le plan
function eiIfs(sp, r) {
  const L = [];
  for (const l of sp.links) { if (l.a === r) L.push({ ifn: l.ia, ip: l.ipa, p: l.p, role: 'link', dce: l.ia.startsWith('Serial') ? true : null, peer: l.b, pif: l.ib }); if (l.b === r) L.push({ ifn: l.ib, ip: l.ipb, p: l.p, role: 'link', dce: l.ib.startsWith('Serial') ? false : null, peer: l.a, pif: l.ia }); }
  for (const n of sp.lans) for (const [rr, ifn, a] of n.rs) if (rr === r) L.push({ ifn, ip: a, p: n.p, role: 'lan', shared: n.rs.length > 1, pcs: n.pcs.map(x => x[0]) });
  if (sp.inet && sp.inet.r === r) L.push({ ifn: 'Loopback1', ip: sp.inet.ip, p: sp.inet.p, role: 'inet' });
  return L;
}
const eiAnn = (sp, r) => eiIfs(sp, r).filter(i => i.role !== 'inet'); // réseaux annoncés par EIGRP
const eiPassive = (sp, r) => sp.passive ? eiIfs(sp, r).filter(i => i.role === 'lan' && !i.shared) : [];
function eiNbCount(sp, r) { let k = sp.links.filter(l => l.a === r || l.b === r).length; for (const n of sp.lans) if (n.rs.length > 1 && n.rs.some(x => x[0] === r)) k += n.rs.length - 1; return k; }
const eiAdj = sp => sp.links.length + sp.lans.reduce((s, n) => s + (n.rs.length * (n.rs.length - 1)) / 2, 0);
function eiNet(sp) {
  const pcs = []; for (const n of sp.lans) for (const [id, a, g] of n.pcs) pcs.push(S.newPC(id, a, m2s(n.p), g || n.rs[0][2]));
  const links = sp.links.map(l => [l.a, l.ia, l.b, l.ib]);
  for (const n of sp.lans) { if (n.wire) { links.push(...n.wire.links); } else if (n.sw) { n.rs.forEach(([r, ifn], k) => links.push([r, ifn, n.sw, 'g0/' + (k + 1)])); n.pcs.forEach(([id], k) => links.push([id, '', n.sw, 'f0/' + (k + 1)])); } else links.push([n.pcs[0][0], '', n.rs[0][0], n.rs[0][1]]); }
  const N = S.mkNet([...sp.routers.map(r => S.R(r)), ...eiSws(sp).map(w => S.SW(w)), ...pcs], links);
  for (const n of sp.lans) { if (n.wire) for (const [w, a, g] of n.wire.sws) S.preset(N, w, ['conf t', 'hostname ' + w, 'interface vlan 1', 'ip address ' + a + ' ' + m2s(n.p), 'no shutdown', 'exit', 'ip default-gateway ' + g, 'end']); else if (n.sw) S.preset(N, n.sw, ['conf t', 'hostname ' + n.sw, 'end']); }
  const cfg = eiCfg(sp); if (sp.faults) for (const f of sp.faults) FAULTS[f.t].apply(cfg, f, sp);
  for (const r of sp.routers) S.preset(N, r, eiLines(cfg[r], sp));
  N.params = sp; return N;
}
// Configuration « structurée » de chaque routeur (modifiée par les pannes des labs de dépannage)
function eiCfg(sp) {
  const C = {};
  for (const r of sp.routers) {
    const ifs = sp.pre ? eiIfs(sp, r).map(i => ({ ifn: i.ifn, ip: i.ip, mask: m2s(i.p), clock: i.dce ? sp.clock : null, shut: false })) : [];
    const e = sp.full ? { as: sp.as, nets: eiAnn(sp, r).map(i => [net2s(i.ip, i.p), w2s(i.p)]), passive: eiPassive(sp, r).map(i => i.ifn), redist: !!(sp.inet && sp.inet.r === r) } : null;
    C[r] = { name: r, ifs, e, defr: !!(sp.full && sp.inet && sp.inet.r === r) };
  }
  return C;
}
function eiLines(c, sp) {
  const L = ['conf t', 'hostname ' + c.name];
  for (const i of c.ifs) { L.push('interface ' + i.ifn, 'ip address ' + i.ip + ' ' + i.mask); if (i.clock) L.push('clock rate ' + i.clock); if (!i.ifn.startsWith('Loopback')) L.push(i.shut ? 'shutdown' : 'no shutdown'); L.push('exit'); }
  if (c.defr) L.push('ip route 0.0.0.0 0.0.0.0 Loopback1');
  if (c.e) { L.push('router eigrp ' + c.e.as); for (const [a, w] of c.e.nets) L.push('network ' + a + ' ' + w); L.push('no auto-summary'); for (const p of c.e.passive) L.push('passive-interface ' + p); if (c.e.redist) L.push('redistribute static'); L.push('exit'); }
  L.push('end'); return L;
}
// Vérifications
const eiHasNet = (N, r, i) => { const e = dv(N, r).eigrp; const a = ip(net2s(i.ip, i.p)), w = (~S.pmask(i.p)) >>> 0; return !!e && e.nets.some(n => n.a === a && n.w === w); };
const eiEigrpOk = (N, sp, r) => { const e = dv(N, r).eigrp; return !!e && e.as === sp.as && e.auto === false && eiAnn(sp, r).every(i => eiHasNet(N, r, i)); };
const eiIfOk = (N, r, i) => { const x = I(N, r, i.ifn); return x.ip === ip(i.ip) && x.mask === S.pmask(i.p) && !x.shut && (!i.dce || !!x.clock); };
const eiNbs = (N, r) => (S.build(N).eigrp.nb[r] || []).length;
const eiAllNb = (N, sp) => sp.routers.every(r => eiNbs(N, r) === eiNbCount(sp, r));
const eiRemote = sp => { const own = r => eiIfs(sp, r).map(i => net2s(i.ip, i.p)); const all = []; for (const r of sp.routers) for (const i of eiAnn(sp, r)) all.push(net2s(i.ip, i.p)); return r => [...new Set(all)].filter(n => !own(r).includes(n)); };
const pcsOf = sp => sp.lans.flatMap(n => n.pcs.map(([id, a, g]) => ({ id, ip: a, gw: g || n.rs[0][2] })));
// Script de test (commandes tapées sur chaque appareil)
const eiIfCmds = (sp, r) => eiIfs(sp, r).flatMap(i => ['interface ' + SH(i.ifn).toLowerCase(), 'ip address ' + i.ip + ' ' + m2s(i.p), ...(i.dce ? ['clock rate ' + sp.clock] : []), ...(i.role === 'inet' ? [] : ['no shutdown']), 'exit']);
const eiEigrpCmds = (sp, r) => ['router eigrp ' + sp.as, ...eiAnn(sp, r).map(i => 'network ' + net2s(i.ip, i.p) + ' ' + w2s(i.p)), 'no auto-summary', 'exit'];
const wrap = c => ['enable', 'conf t', ...c, 'end'];

function eiTasks(sp) {
  const T = [], R1 = sp.routers[0], pcs = pcsOf(sp), pc1 = pcs[0], pcz = pcs[pcs.length - 1];
  const ser = sp.links.some(l => l.ia.startsWith('Serial'));
  const ifDesc = i => `${SH(i.ifn)} ${i.ip}/${i.p}${i.role === 'inet' ? ' (loopback « Internet »)' : ''}`;
  if (!sp.pre && !sp.full) for (const r of sp.routers) {
    const L = eiIfs(sp, r), hasSer = L.some(i => i.dce != null);
    T.push([`${r} : configure ses interfaces et allume-les — ${L.map(ifDesc).join(' ; ')}.` + (hasSer ? ' Liaison série : règle l\'horloge à ' + sp.clock + ' seulement du côté DCE (à toi de le trouver).' : ''),
      L.map(i => `interface ${SH(i.ifn).toLowerCase()}\nip address ${i.ip} ${m2s(i.p)}` + (i.dce ? `\nclock rate ${sp.clock}     ← ${SH(i.ifn)} est le bout DCE du câble` : i.dce === false ? `\n(pas de clock rate : ${SH(i.ifn)} est le bout DTE ; l'horloge vient de ${i.peer})` : '') + (i.role === 'inet' ? '\n(une loopback est toujours allumée : pas besoin de no shutdown)' : '\nno shutdown') + '\nexit').join('\n') +
      '\n\nPourquoi :\n• ip address = adresse + masque en décimal (Cisco refuse la notation /' + L[0].p + ').\n' + [...new Set(L.map(i => i.p))].map(p => '• /' + p + ' = ' + m2s(p)).join('\n') + '\n• no shutdown : une interface de routeur est éteinte au départ.' + (hasSer ? '\n• clock rate : sur une liaison série, un seul bout donne le rythme (l\'horloge) : le bout DCE. show controllers ' + SH(L.find(i => i.dce != null).ifn).toLowerCase() + ' affiche « DCE » ou « DTE ».' : ''),
      N => L.every(i => eiIfOk(N, r, i)),
      `Méthode, pour chaque interface : 1) entre dans l'interface (l'invite devient ${r}(config-if)#) ; 2) donne l'adresse IP et le masque écrit en décimal (Cisco n'accepte pas /${L[0].p}) ; 3) allume l'interface : sur un routeur, elle est éteinte au départ.` + (hasSer ? `\nLiaison série : le câble a un bout DCE et un bout DTE. Seul le bout DCE donne l'horloge (clock rate). Pour savoir de quel côté tu es, regarde en mode privilégié l'état du « contrôleur » de l'interface série : la ligne affiche DCE ou DTE.` : '') + (L.some(i => i.role === 'inet') ? '\nUne loopback est une interface virtuelle : on la crée en entrant dedans (interface loopback 1), elle est toujours allumée.' : ''),
      [[r, wrap(eiIfCmds(sp, r))]]]);
  }
  if (!sp.full) for (const r of sp.routers) {
    const L = eiAnn(sp, r);
    T.push([`${r} : active EIGRP dans l'AS ${sp.as}, annonce chacun de ses réseaux avec le masque générique exact, et désactive le résumé automatique.`,
      `router eigrp ${sp.as}\n` + L.map(i => `network ${net2s(i.ip, i.p)} ${w2s(i.p)}`).join('\n') + '\nno auto-summary\n\nDétail, réseau par réseau :\n' + L.map(i => `• ${SH(i.ifn)} — ${netTxt(i.ip, i.p)} ; ${wildTxt(i.p)}\n  → network ${net2s(i.ip, i.p)} ${w2s(i.p)}`).join('\n') + `\n• router eigrp ${sp.as} : ouvre EIGRP ; ${sp.as} est le numéro d'AS, identique sur tous les routeurs.\n• no auto-summary : sans lui, EIGRP résumerait les réseaux par classe (A, B, C), ce qui casse le routage quand un réseau est découpé en morceaux.`,
      N => eiEigrpOk(N, sp, r),
      `EIGRP se configure en mode routeur (invite ${r}(config-router)#). On l'ouvre avec le numéro d'AS (« système autonome ») : ${sp.as}, le même sur tous les routeurs, sinon ils ne deviennent jamais voisins.\nPour chaque réseau de ${r} (${L.map(i => i.ip + '/' + i.p).join(', ')}) : 1) calcule l'adresse du réseau ; 2) calcule le masque générique = 255 moins chaque octet du masque. Exemple : /30 = 255.255.255.252 → 0.0.0.3.\nEnfin, désactive le résumé automatique par classe.`,
      [[r, wrap(eiEigrpCmds(sp, r))]]]);
  }
  if (sp.faults) {
    T.push(['Constate la panne : depuis ' + pc1.id + ', pingue ' + pcz.id + ' (' + pcz.ip + '), puis sur chaque routeur regarde ses voisins EIGRP.', `Clique sur ${pc1.id} : ping ${pcz.ip}\nPuis sur chaque routeur : show ip eigrp neighbors\nIl faudrait ${eiAdj(sp)} relations de voisinage en tout : ${sp.routers.map(r => r + ' ' + eiNbCount(sp, r)).join(', ')}.`,
      N => dv(N, pc1.id).seen['ping ' + pcz.ip] !== undefined && sp.routers.filter(r => dv(N, r).seen['show ip eigrp neighbors']).length >= 2,
      'Méthode de dépannage : 1) constater (ping) ; 2) observer sans rien changer (voisins, interfaces, configuration) ; 3) comparer avec le plan ; 4) corriger une chose à la fois ; 5) vérifier.\nUn voisin EIGRP manque quand : les deux routeurs n\'ont pas le même numéro d\'AS, ou l\'interface n\'est pas annoncée (network), ou elle est passive, ou éteinte, ou la liaison série n\'a pas d\'horloge.',
      [[pc1.id, ['ping ' + pcz.ip]], ...sp.routers.map(r => [r, ['enable', 'show ip eigrp neighbors']])]]);
    sp.faults.forEach((f, k) => { const F = FAULTS[f.t]; T.push([`Panne n° ${k + 1} : trouve-la et corrige-la.`, F.sol(f, sp), N => F.ok(N, f, sp), F.clue(f, sp), [[f.r, wrap(F.fix(f, sp))]]]); });
  }
  const mid = sp.routers.slice().sort((a, b) => eiNbCount(sp, b) - eiNbCount(sp, a))[0], k = eiNbCount(sp, mid);
  T.push([`Sur ${mid}, affiche ses voisins EIGRP : il doit en avoir ${k}.`, `show ip eigrp neighbors   (en mode privilégié ; en configuration : do show ip eigrp neighbors)\nChaque ligne = un voisin : son adresse et l'interface par laquelle on le joint. Il doit y en avoir ${k}. Quand un voisin apparaît, le message %DUAL-5-NBRCHANGE … is up: new adjacency s'affiche.`,
    N => !!dv(N, mid).seen['show ip eigrp neighbors'] && eiNbs(N, mid) === k,
    `Un voisin EIGRP est un routeur relié directement, avec le même numéro d'AS, dont l'interface est annoncée. La commande se tape en mode privilégié : show ip, puis le nom du protocole, puis le mot anglais pour « voisins ». S'il en manque, vérifie le numéro d'AS et les lignes network des deux routeurs.`,
    [[mid, ['enable', 'show ip eigrp neighbors']]]]);
  const rem = eiRemote(sp)(R1);
  T.push([`Sur ${R1}, regarde la table de routage : les réseaux des autres routeurs (${rem.join(', ')}) doivent apparaître avec la lettre D.`, `show ip route   (ou seulement EIGRP : show ip route eigrp)\nD = route apprise par EIGRP ; [90/…] = distance administrative 90 (confiance donnée à EIGRP) / métrique (calculée avec la bande passante et le délai). C = réseau directement connecté, L = adresse de l'interface elle-même.`,
    N => (!!dv(N, R1).seen['show ip route'] || !!dv(N, R1).seen['show ip route eigrp']) && rem.every(n => S.build(N).rt[R1].some(x => x.code === 'D' && x.net === ip(n))),
    `La table de routage dit au routeur par où envoyer chaque paquet. Chaque ligne commence par une lettre qui dit d'où vient la route : C connecté, S statique, D EIGRP, O OSPF, R RIP. Commande en mode privilégié : show ip …`,
    [[R1, ['enable', 'show ip route']]]]);
  if (sp.passive && !sp.full) { const P = sp.routers.flatMap(r => eiPassive(sp, r).map(i => [r, i])); T.push([`Rends passives les interfaces LAN (côté PC) : ${P.map(([r, i]) => r + ' ' + SH(i.ifn)).join(', ')}.`, P.map(([r, i]) => `Sur ${r} : router eigrp ${sp.as}\npassive-interface ${SH(i.ifn).toLowerCase()}`).join('\n') + '\n\nUne interface passive : EIGRP n\'y envoie plus de Hello (inutile : il n\'y a que des PC), mais son réseau reste annoncé aux autres routeurs. Jamais sur une interface qui mène à un autre routeur : le voisin disparaîtrait.',
    N => P.every(([r, i]) => !!dv(N, r).eigrp && dv(N, r).eigrp.passive.includes(i.ifn)),
    `Côté LAN il n'y a que des PC : inutile d'y envoyer les messages Hello d'EIGRP (sécurité et trafic en moins). Cela se règle dans le mode routeur EIGRP, avec une commande qui rend l'interface « passive ».`,
    P.map(([r, i]) => [r, wrap(['router eigrp ' + sp.as, 'passive-interface ' + SH(i.ifn).toLowerCase()])])]); }
  if (sp.inet && !sp.full) { const r = sp.inet.r, ok2 = sp.routers.filter(x => x !== r); T.push([`Sur ${r}, Lo1 (${sp.inet.ip}/${sp.inet.p}) simule Internet. Crée une route par défaut qui sort par Lo1, puis fais-la annoncer par EIGRP aux autres routeurs. Vérifie sur ${ok2[0]} : elle apparaît en D*EX.`,
    `Sur ${r} :\nip route 0.0.0.0 0.0.0.0 loopback1\nrouter eigrp ${sp.as}\nredistribute static\nend\nPuis sur ${ok2[0]} : show ip route\n\nPourquoi :\n• 0.0.0.0 0.0.0.0 = « toutes les destinations » : c'est la route par défaut (S* sur ${r}).\n• redistribute static : EIGRP annonce les routes statiques de ${r} aux autres routeurs.\n• Sur ${ok2[0]}, la route arrive en D*EX : D = EIGRP, * = route par défaut, EX = externe (venue d'ailleurs que d'EIGRP), distance administrative 170.`,
    N => dv(N, r).routes.some(x => x.net === 0 && x.mask === 0) && !!dv(N, r).eigrp && dv(N, r).eigrp.redist && ok2.every(x => S.build(N).rt[x].some(y => y.code === 'D*EX')) && !!dv(N, ok2[0]).seen['show ip route'],
    `Une route par défaut sert quand aucune autre route ne correspond (« tout le reste », vers Internet) : réseau 0.0.0.0, masque 0.0.0.0. Ici elle sort par l'interface loopback 1. Les autres routeurs ne la connaissent pas : il faut demander à EIGRP de « redistribuer » les routes statiques (mode routeur EIGRP).`,
    [[r, wrap(['ip route 0.0.0.0 0.0.0.0 loopback1', 'router eigrp ' + sp.as, 'redistribute static'])], [ok2[0], ['enable', 'show ip route']]]]); }
  const tg = sp.ping || [pcz !== pc1 ? pcz.ip : sp.links[sp.links.length - 1].ipb, ...(sp.inet ? [sp.inet.ip] : [])];
  T.push([`Depuis ${pc1.id}, pingue ${tg.join(' puis ')}.`, tg.map(a => `Clique sur ${pc1.id} : ping ${a}`).join('\n') + '\n\nSi ça échoue : sur chaque routeur, show ip route (la destination est-elle connue ?) et show ip eigrp neighbors.',
    N => tg.every(a => dv(N, pc1.id).seen['ping ' + a] === true) && (!sp.faults || eiAllNb(N, sp)),
    `Le PC envoie tout ce qui n'est pas dans son réseau à sa passerelle (${pc1.gw}), qui suit sa table de routage. Le ping doit aller ET revenir : chaque routeur du chemin doit connaître les deux réseaux.`,
    [[pc1.id, tg.map(a => 'ping ' + a)]]]);
  T.push([`Sauvegarde ${sp.routers.length > 1 ? 'tous les routeurs' : 'le routeur'}.`, 'copy run start  (sur chaque routeur, en mode privilégié, puis Entrée)\ncopy running-config startup-config : copie la configuration en cours (RAM, perdue à l\'extinction) dans la configuration de démarrage (NVRAM, gardée).',
    N => allSaved(N, sp.routers), 'La configuration tapée est en mémoire vive : elle disparaît au redémarrage. Il faut la copier dans la configuration de démarrage, sur chaque routeur.',
    sp.routers.map(r => [r, ['enable', 'copy running-config startup-config', '']])]);
  const last = T[T.length - 1], ok0 = last[2], prev = T.slice(0, -1); last[2] = N => ok0(N) && prev.every(t => { try { return !!t[2](N); } catch (e) { return false; } });
  return T;
}
// Pannes des labs de dépannage : apply (modifie la config de départ), ok (corrigée ?), clue (rappel), sol (correction détaillée), fix (script de test)
const ifOf = (sp, f) => eiIfs(sp, f.r).find(i => i.ifn === f.ifn);
const FAULTS = {
  as: { apply: (c, f) => { c[f.r].e.as = f.bad; }, ok: (N, f, sp) => eiEigrpOk(N, sp, f.r) && (!sp.passive || eiPassive(sp, f.r).every(i => dv(N, f.r).eigrp.passive.includes(i.ifn))) && (!(sp.inet && sp.inet.r === f.r) || dv(N, f.r).eigrp.redist),
    clue: (f, sp) => `Un routeur n'a aucun voisin. Compare sur chaque routeur la 1re ligne de show ip protocols : Routing Protocol is "eigrp …". Deux routeurs EIGRP ne deviennent voisins que si ce numéro (l'AS) est identique.`,
    sol: (f, sp) => `Cause : ${f.r} est dans l'AS ${f.bad} ; les autres routeurs sont dans l'AS ${sp.as}. Avec des AS différents, aucune relation de voisinage.\nÉtapes, sur ${f.r} :\n1) conf t\n2) no router eigrp ${f.bad}      ← supprime le mauvais processus (et ses lignes network)\n3) router eigrp ${sp.as}\n` + eiAnn(sp, f.r).map(i => `   network ${net2s(i.ip, i.p)} ${w2s(i.p)}      (${i.ip}/${i.p})`).join('\n') + `\n   no auto-summary` + eiPassive(sp, f.r).map(i => `\n   passive-interface ${SH(i.ifn).toLowerCase()}`).join('') + (sp.inet && sp.inet.r === f.r ? '\n   redistribute static' : '') + `\n4) Vérifie : le message %DUAL-5-NBRCHANGE … is up s'affiche, et show ip eigrp neighbors liste les voisins.`,
    fix: (f, sp) => ['no router eigrp ' + f.bad, ...eiEigrpCmds(sp, f.r).slice(0, -1), ...eiPassive(sp, f.r).map(i => 'passive-interface ' + SH(i.ifn).toLowerCase()), ...(sp.inet && sp.inet.r === f.r ? ['redistribute static'] : []), 'exit'] },
  net: { apply: (c, f, sp) => { const i = ifOf(sp, f), e = c[f.r].e, a = net2s(i.ip, i.p); const k = e.nets.findIndex(x => x[0] === a); const sz = 2 ** (32 - i.p); e.nets[k] = [S.n2ip((ip(a) + sz) >>> 0), w2s(i.p)]; }, ok: (N, f, sp) => eiHasNet(N, f.r, ifOf(sp, f)),
    clue: (f, sp) => `Un réseau n'est pas annoncé. Sur chaque routeur, compare les lignes « network » de show running-config (ou de show ip protocols) avec les adresses de show ip interface brief. Recalcule l'adresse du réseau de chaque interface.`,
    sol: (f, sp) => { const i = ifOf(sp, f), sz = 2 ** (32 - i.p), bad = S.n2ip((ip(net2s(i.ip, i.p)) + sz) >>> 0); return `Cause : sur ${f.r}, la ligne « network ${bad} ${w2s(i.p)} » ne correspond pas à ${SH(i.ifn)} (${i.ip}/${i.p}) : ce n'est pas le bon réseau, donc l'interface n'est pas annoncée.\nCalcul : ${netTxt(i.ip, i.p)} ; ${wildTxt(i.p)}.\nÉtapes, sur ${f.r} :\n1) conf t\n2) router eigrp ${sp.as}\n3) no network ${bad} ${w2s(i.p)}      ← retire la ligne fausse\n4) network ${net2s(i.ip, i.p)} ${w2s(i.p)}\n5) Vérifie : show ip protocols (Routing for Networks) puis show ip route sur un autre routeur.`; },
    fix: (f, sp) => { const i = ifOf(sp, f); return ['router eigrp ' + sp.as, 'network ' + net2s(i.ip, i.p) + ' ' + w2s(i.p), 'exit']; } },
  miss: { apply: (c, f, sp) => { const i = ifOf(sp, f), e = c[f.r].e, a = net2s(i.ip, i.p); e.nets = e.nets.filter(x => x[0] !== a); }, ok: (N, f, sp) => eiHasNet(N, f.r, ifOf(sp, f)),
    clue: (f, sp) => `Il manque une ligne « network » quelque part. Pour chaque routeur, liste ses interfaces (show ip interface brief) et vérifie que chaque réseau est dans show ip protocols, partie « Routing for Networks ».`,
    sol: (f, sp) => { const i = ifOf(sp, f); return `Cause : sur ${f.r}, le réseau de ${SH(i.ifn)} (${i.ip}/${i.p}) n'est pas annoncé : aucune ligne network ne le couvre.${i.role === 'link' ? ' Pas d\'annonce = pas de Hello sur ce lien = pas de voisin ' + i.peer + '.' : ' Les autres routeurs ne connaissent donc pas ce réseau.'}\nCalcul : ${netTxt(i.ip, i.p)} ; ${wildTxt(i.p)}.\nÉtapes, sur ${f.r} :\n1) conf t\n2) router eigrp ${sp.as}\n3) network ${net2s(i.ip, i.p)} ${w2s(i.p)}\n4) Vérifie avec show ip protocols et show ip eigrp neighbors.`; },
    fix: (f, sp) => { const i = ifOf(sp, f); return ['router eigrp ' + sp.as, 'network ' + net2s(i.ip, i.p) + ' ' + w2s(i.p), 'exit']; } },
  passive: { apply: (c, f) => { c[f.r].e.passive.push(f.ifn); }, ok: (N, f) => !!dv(N, f.r).eigrp && !dv(N, f.r).eigrp.passive.includes(f.ifn),
    clue: (f, sp) => `Les deux routeurs d'un lien ont le même AS et annoncent bien le réseau, mais ne sont pas voisins. Regarde la partie « Passive Interface(s) » de show ip protocols : une interface passive n'envoie plus de Hello.`,
    sol: (f, sp) => { const i = ifOf(sp, f); return `Cause : sur ${f.r}, ${SH(i.ifn)} (vers ${i.peer}) est passive. Une interface passive n'envoie plus de messages Hello : le voisin ${i.peer} ne peut pas se former. passive-interface se met seulement côté LAN (vers les PC).\nÉtapes, sur ${f.r} :\n1) conf t\n2) router eigrp ${sp.as}\n3) no passive-interface ${SH(i.ifn).toLowerCase()}\n4) Vérifie : %DUAL-5-NBRCHANGE … is up, puis show ip eigrp neighbors.`; },
    fix: (f, sp) => ['router eigrp ' + sp.as, 'no passive-interface ' + SH(f.ifn).toLowerCase(), 'exit'] },
  shut: { apply: (c, f) => { c[f.r].ifs.find(i => i.ifn === f.ifn).shut = true; }, ok: (N, f) => !I(N, f.r, f.ifn).shut,
    clue: (f, sp) => `Commence par la couche physique : show ip interface brief sur chaque routeur. Une interface « administratively down » a été éteinte par une commande.`,
    sol: (f, sp) => { const i = ifOf(sp, f); return `Cause : sur ${f.r}, ${SH(i.ifn)} (vers ${i.peer}) est éteinte : show ip interface brief affiche « administratively down ». Sans interface allumée, pas de voisin.\nÉtapes, sur ${f.r} :\n1) conf t\n2) interface ${SH(i.ifn).toLowerCase()}\n3) no shutdown\n4) Vérifie : show ip interface brief → up / up, puis le message %DUAL-5-NBRCHANGE … is up.`; },
    fix: f => ['interface ' + SH(f.ifn).toLowerCase(), 'no shutdown', 'exit'] },
  clock: { apply: (c, f) => { c[f.r].ifs.find(i => i.ifn === f.ifn).clock = null; }, ok: (N, f) => !!I(N, f.r, f.ifn).clock,
    clue: (f, sp) => `Une liaison série affiche « up / down » dans show ip interface brief : le câble est là, mais la ligne ne fonctionne pas. Sur une liaison série, qui doit donner l'horloge ? Regarde show controllers sur les deux bouts.`,
    sol: (f, sp) => { const i = ifOf(sp, f); return `Cause : ${SH(i.ifn)} de ${f.r} est le bout DCE du câble série, mais aucune horloge n'est réglée : la ligne reste « up / down » (protocole down).\nVérification : show controllers ${SH(i.ifn).toLowerCase()} sur ${f.r} → « DCE V.35, no clock ».\nÉtapes, sur ${f.r} :\n1) conf t\n2) interface ${SH(i.ifn).toLowerCase()}\n3) clock rate ${sp.clock}\n4) Vérifie : show ip interface brief → up / up.\n(Sur ${i.peer}, bout DTE, clock rate serait refusé : « This command applies only to DCE interfaces ».)`; },
    fix: (f, sp) => ['interface ' + SH(f.ifn).toLowerCase(), 'clock rate ' + sp.clock, 'exit'] },
};
// Texte du schéma
function eiTopo(sp) {
  const shape = { line: 'en ligne', tri: 'en triangle', ring: 'en carré (boucle)' }[sp.shape] || '';
  const L = [`   ${sp.routers.length} routeurs ${shape} · EIGRP AS ${sp.as}`, '   Liaisons entre routeurs :'];
  for (const l of sp.links) { const s = l.ia.startsWith('Serial'); L.push(`     ${l.a} ${SH(l.ia)} ${s ? '═══ série ═══' : '─── Ethernet ───'} ${SH(l.ib)} ${l.b}   réseau ${net2s(l.ipa, l.p)}/${l.p} (${l.a} .${l.ipa.split('.')[3]}, ${l.b} .${l.ipb.split('.')[3]})`); }
  L.push('   Réseaux locaux :');
  for (const n of sp.lans) if (n.wire) { L.push(`     Réseau ${net2s(n.rs[0][2], n.p)}/${n.p} :`); for (const [a, ia, b, ib] of n.wire.links) L.push(`       ${a}${ia ? ' ' + ia.toUpperCase() : ''} ── ${b} ${ib.toUpperCase()}`); for (const [r, , a] of n.rs) L.push(`       ${r} G0/1 = ${a}`); for (const [w, a, g] of n.wire.sws) L.push(`       ${w} (VLAN 1) = ${a}, passerelle ${g}`); for (const [id, a, g] of n.pcs) L.push(`       ${id} = ${a}, passerelle ${g || n.rs[0][2]}`); } else L.push(`     ${n.rs.map(([r, ifn, a]) => `${r} ${SH(ifn)} ${a}/${n.p}`).join(' + ')} ── ${n.sw ? '[switch ' + n.sw + '] ── ' : ''}${n.pcs.map(([id, a]) => id + ' ' + a).join(', ')} (passerelle ${n.rs[0][2]})`);
  if (sp.inet) L.push(`   ${sp.inet.r} Lo1 ${sp.inet.ip}/${sp.inet.p} : simule Internet`);
  return L.join('\n');
}
// Plan tiré au hasard : 2 à 4 routeurs, en ligne / triangle / carré, série ou Ethernet, DCE d'un côté ou de l'autre,
// adresses en 10.x, 172.16.x ou 192.168.x, réseaux locaux en /24 à /27, liaisons en /30, numéro d'AS, « Internet » ou non.
function eiRandom(dep) {
  for (let essai = 0; essai < 50; essai++) {
    const n = rnd(2, 4), shape = n === 2 ? 'line' : n === 3 ? pk(['line', 'tri']) : pk(['line', 'ring']);
    const routers = Array.from({ length: n }, (_, k) => 'R' + (k + 1));
    const pairs = []; for (let k = 0; k < n - 1; k++) pairs.push([k, k + 1]); if (shape !== 'line') pairs.push([n - 1, 0]);
    const free = routers.map(() => ({ g: true, s: ['Serial0/0/0', 'Serial0/0/1'] }));
    const fam = pk(['10', '172', '192']), used = [];
    const over = (a, p) => used.some(([b, q]) => { const m = S.pmask(Math.min(p, q)); return S.netOf(ip(a), m) === S.netOf(ip(b), m); });
    const take = (gen, p) => { for (let t = 0; t < 200; t++) { const a = gen(); if (!over(a, p)) { used.push([a, p]); return a; } } return null; };
    const blk = p => 2 ** (32 - p), al = p => blk(p) * rnd(0, 256 / blk(p) - 1);
    const lanGen = p => () => fam === '10' ? `10.${rnd(1, 254)}.${rnd(0, 255)}.${al(p)}` : fam === '172' ? `172.16.${rnd(0, 255)}.${al(p)}` : `192.168.${rnd(1, 254)}.${al(p)}`;
    const X = rnd(0, 255), Y = rnd(1, 254);
    const linkGen = () => fam === '10' ? `10.${Y}.${X}.${4 * rnd(0, 63)}` : fam === '172' ? `172.16.${X}.${4 * rnd(0, 63)}` : `192.168.${Y}.${4 * rnd(0, 63)}`;
    const links = []; let bad = false;
    for (const [i, j] of pairs) {
      let ia, ib; const eth = free[i].g && free[j].g && (Math.random() < 0.45 || !free[i].s.length || !free[j].s.length);
      if (eth) { ia = ib = 'GigabitEthernet0/0'; free[i].g = free[j].g = false; } else if (free[i].s.length && free[j].s.length) { ia = free[i].s.shift(); ib = free[j].s.shift(); } else { bad = true; break; }
      const net = take(linkGen, 30); if (!net) { bad = true; break; } const b = ip(net), sw = Math.random() < 0.5;
      let A = routers[i], B = routers[j], IA = ia, IB = ib; if (Math.random() < 0.5) { [A, B, IA, IB] = [B, A, IB, IA]; } // côté DCE au hasard
      links.push({ a: A, ia: IA, b: B, ib: IB, p: 30, ipa: S.n2ip(b + (sw ? 2 : 1)), ipb: S.n2ip(b + (sw ? 1 : 2)) });
    }
    if (bad) continue;
    const lans = []; const swOn = Math.random() < 0.5 ? 0 : -1;
    routers.forEach((r, k) => { const p = pk([24, 25, 26, 27]), net = take(lanGen(p), p); if (!net) { bad = true; return; } const b = ip(net), last = b + blk(p) - 2, rip = Math.random() < 0.6 ? b + 1 : last;
      let pc = rnd(b + 1, last); if (pc === rip) pc = rip === b + 1 ? b + 2 : last - 1;
      lans.push({ p, rs: [[r, 'GigabitEthernet0/1', S.n2ip(rip)]], pcs: [['PC' + (k + 1), S.n2ip(pc)]], sw: k === swOn ? 'S1' : null }); });
    if (bad) continue;
    let inet = null; if (Math.random() < 0.6) { const p = pk([27, 28, 29]), base = pk(['209.165.200.0', '203.0.113.0', '198.51.100.0']), a = ip(base) + blk(p) * rnd(0, 256 / blk(p) - 1) + 1; inet = { r: routers[rnd(1, n - 1)], ip: S.n2ip(a), p }; }
    const sp = { shape, routers, links, lans, inet, as: pk([rnd(1, 99), rnd(100, 999), rnd(1000, 65000)]), clock: pk([64000, 128000, 56000, 250000]), pre: n === 4, passive: Math.random() < 0.5, rand: true };
    if (dep) { sp.pre = sp.full = true; sp.faults = eiPickFaults(sp); }
    return sp;
  }
  return EI_FIX[0];
}
function eiPickFaults(sp) {
  const out = [], usedR = new Set(), k = rnd(2, 3);
  const cands = [];
  for (const r of sp.routers.slice(1)) cands.push({ t: 'as', r, bad: sp.as + pk([1, 2, 10, 100]) });
  for (const l of sp.links) { cands.push({ t: 'passive', r: l.a, ifn: l.ia }, { t: 'shut', r: l.b, ifn: l.ib }, { t: 'miss', r: pk([l.a, l.b]), ifn: null, l }); if (l.ia.startsWith('Serial')) cands.push({ t: 'clock', r: l.a, ifn: l.ia }); }
  for (const n of sp.lans) cands.push({ t: 'net', r: n.rs[0][0], ifn: n.rs[0][1] });
  cands.sort(() => Math.random() - 0.5);
  for (const c of cands) { if (out.length >= k || usedR.has(c.r) || (c.t === 'as' && out.some(x => x.t === 'as'))) continue; if (c.t === 'miss') { c.ifn = c.r === c.l.a ? c.l.ia : c.l.ib; delete c.l; } out.push(c); usedR.add(c.r); }
  return out;
}
// Plans des labs guidés (topologies différentes)
const EI_FIX = [
  // 1. Deux routeurs reliés en Ethernet, sans switch, 172.16.x, /25 /26 /30, AS 50
  { shape: 'line', routers: ['R1', 'R2'], as: 50, clock: 128000, pre: true, passive: true,
    links: [{ a: 'R1', ia: 'GigabitEthernet0/0', b: 'R2', ib: 'GigabitEthernet0/0', p: 30, ipa: '172.16.0.1', ipb: '172.16.0.2' }],
    lans: [{ p: 25, rs: [['R1', 'GigabitEthernet0/1', '172.16.10.1']], pcs: [['PC1', '172.16.10.10']] }, { p: 26, rs: [['R2', 'GigabitEthernet0/1', '172.16.20.1']], pcs: [['PC2', '172.16.20.20']] }] },
  // 2. Topologie du TP 2.4.3.4 (Cisco Networking Academy, « Configuration des protocoles HSRP et GLBP », partie 1, étape 7) :
  //    3 routeurs, liaisons série (DCE sur R1 S0/0/0 et R2 S0/0/1), Lo1 sur R2, R1 et R3 sur le LAN 192.168.1.0/24
  //    par deux switchs reliés entre eux (R1 G0/1 – S1 F0/5, S1 F0/3 – S3 F0/3, R3 G0/1 – S3 F0/5), EIGRP AS 1.
  { shape: 'tri', routers: ['R1', 'R2', 'R3'], as: 1, clock: 128000, pre: false, passive: false,
    links: [{ a: 'R1', ia: 'Serial0/0/0', b: 'R2', ib: 'Serial0/0/0', p: 30, ipa: '10.1.1.1', ipb: '10.1.1.2' }, { a: 'R2', ia: 'Serial0/0/1', b: 'R3', ib: 'Serial0/0/1', p: 30, ipa: '10.2.2.2', ipb: '10.2.2.1' }],
    lans: [{ p: 24, rs: [['R1', 'GigabitEthernet0/1', '192.168.1.1'], ['R3', 'GigabitEthernet0/1', '192.168.1.3']], pcs: [['PC-A', '192.168.1.31', '192.168.1.1'], ['PC-C', '192.168.1.33', '192.168.1.3']],
      wire: { sws: [['S1', '192.168.1.11', '192.168.1.1'], ['S3', '192.168.1.13', '192.168.1.3']], links: [['R1', 'g0/1', 'S1', 'f0/5'], ['S1', 'f0/3', 'S3', 'f0/3'], ['R3', 'g0/1', 'S3', 'f0/5'], ['PC-A', '', 'S1', 'f0/6'], ['PC-C', '', 'S3', 'f0/18']] } }],
    inet: { r: 'R2', ip: '209.165.200.225', p: 27 }, ping: ['10.1.1.2', '10.2.2.2', '10.2.2.1', '209.165.200.225'] },
  // 3. Quatre routeurs en ligne, 10.x, /26 /27 /30, série et Ethernet, DCE côté R3, switch sur le LAN de R4, AS 200
  { shape: 'line', routers: ['R1', 'R2', 'R3', 'R4'], as: 200, clock: 64000, pre: true, passive: true,
    links: [{ a: 'R1', ia: 'GigabitEthernet0/0', b: 'R2', ib: 'GigabitEthernet0/0', p: 30, ipa: '10.0.12.1', ipb: '10.0.12.2' }, { a: 'R3', ia: 'Serial0/0/0', b: 'R2', ib: 'Serial0/0/1', p: 30, ipa: '10.0.23.2', ipb: '10.0.23.1' }, { a: 'R3', ia: 'GigabitEthernet0/0', b: 'R4', ib: 'GigabitEthernet0/0', p: 30, ipa: '10.0.34.1', ipb: '10.0.34.2' }],
    lans: [{ p: 26, rs: [['R1', 'GigabitEthernet0/1', '10.10.1.1']], pcs: [['PC1', '10.10.1.10']] }, { p: 27, rs: [['R2', 'GigabitEthernet0/1', '10.10.2.30']], pcs: [['PC2', '10.10.2.20']] }, { p: 26, rs: [['R3', 'GigabitEthernet0/1', '10.10.3.65']], pcs: [['PC3', '10.10.3.100']] }, { p: 27, rs: [['R4', 'GigabitEthernet0/1', '10.10.4.33']], pcs: [['PC4', '10.10.4.40']], sw: 'S1' }],
    inet: { r: 'R4', ip: '198.51.100.65', p: 26 } },
  // 4. Dépannage : triangle sans switch, 192.168.x, /24 /25 /27 /30, série et Ethernet, AS 77, 3 pannes
  { shape: 'tri', routers: ['R1', 'R2', 'R3'], as: 77, clock: 128000, pre: true, full: true, passive: true,
    links: [{ a: 'R1', ia: 'Serial0/0/0', b: 'R2', ib: 'Serial0/0/0', p: 30, ipa: '192.168.100.1', ipb: '192.168.100.2' }, { a: 'R2', ia: 'GigabitEthernet0/0', b: 'R3', ib: 'GigabitEthernet0/0', p: 30, ipa: '192.168.100.5', ipb: '192.168.100.6' }, { a: 'R3', ia: 'Serial0/0/0', b: 'R1', ib: 'Serial0/0/1', p: 30, ipa: '192.168.100.9', ipb: '192.168.100.10' }],
    lans: [{ p: 24, rs: [['R1', 'GigabitEthernet0/1', '192.168.10.1']], pcs: [['PC1', '192.168.10.10']] }, { p: 25, rs: [['R2', 'GigabitEthernet0/1', '192.168.20.1']], pcs: [['PC2', '192.168.20.50']] }, { p: 27, rs: [['R3', 'GigabitEthernet0/1', '192.168.30.30']], pcs: [['PC3', '192.168.30.2']] }],
    faults: [{ t: 'as', r: 'R3', bad: 78 }, { t: 'net', r: 'R2', ifn: 'GigabitEthernet0/1' }, { t: 'clock', r: 'R1', ifn: 'Serial0/0/0' }] },
];
const eiSws = sp => sp.lans.flatMap(n => n.wire ? n.wire.sws.map(x => x[0]) : n.sw ? [n.sw] : []);
const eiDevs = sp => [...sp.routers, ...eiSws(sp), ...pcsOf(sp).map(x => x.id)];

/* ---------- Pédagogie : modes, dictionnaire des commandes, notions, récapitulatifs ---------- */
// Modes : [invite type, nom, comment y arriver]
const MODES = {
  user: ['R1>', 'mode utilisateur', "c'est le mode de départ (après « Press RETURN »)"],
  priv: ['R1#', 'mode privilégié', 'depuis R1> : enable ; depuis la configuration : end'],
  conf: ['R1(config)#', 'mode de configuration globale', 'depuis R1# : configure terminal (conf t) ; depuis un sous-mode : exit'],
  if: ['R1(config-if)#', "mode de configuration d'une interface", 'depuis R1(config)# : interface <nom>, ex. interface g0/1'],
  swport: ['S1(config-if)#', "mode de configuration d'un port de switch", 'depuis S1(config)# : interface f0/1'],
  svi: ['S1(config-if)#', "mode de configuration d'une interface VLAN", 'depuis S1(config)# : interface vlan 1'],
  ifr: ['S1(config-if-range)#', 'mode de configuration de plusieurs ports à la fois', 'depuis S1(config)# : interface range f0/1 - 5'],
  subif: ['R1(config-subif)#', "mode de configuration d'une sous-interface", 'depuis R1(config)# : interface g0/0.10'],
  line: ['R1(config-line)#', "mode de configuration d'une ligne (console ou accès à distance)", 'depuis R1(config)# : line console 0 ou line vty 0 4'],
  router: ['R1(config-router)#', 'mode de configuration de RIP', 'depuis R1(config)# : router rip'],
  ospf: ['R1(config-router)#', "mode de configuration d'OSPF", 'depuis R1(config)# : router ospf 1'],
  eigrp: ['R1(config-router)#', "mode de configuration d'EIGRP", 'depuis R1(config)# : router eigrp <numéro d\'AS>'],
  vlan: ['S1(config-vlan)#', "mode de configuration d'un VLAN", 'depuis S1(config)# : vlan 10'],
  dhcp: ['R1(dhcp-config)#', "mode de configuration d'un pool DHCP", 'depuis R1(config)# : ip dhcp pool <nom>'],
  acl: ['R1(config-std-nacl)#', "mode de configuration d'une ACL nommée", 'depuis R1(config)# : ip access-list standard <nom>'],
  pc: ['C:\\>', "invite de commandes Windows d'un PC", 'clique sur le PC dans la liste des appareils'],
  rt: ['R1(config-router)#', 'mode de configuration du protocole de routage (RIP, OSPF ou EIGRP)', 'depuis R1(config)# : router rip, router ospf 1 ou router eigrp <AS>'],
  any: ['R1(config-…)#', 'un mode de configuration', 'depuis R1# : configure terminal'],
};
// [motif, mode, ce que fait la commande (sans la recopier : sert aussi d'indice)]
const CMD_DOC = [
  [/^enable$/, 'user', 'Passe du mode utilisateur (>) au mode privilégié (#) : celui des commandes show, ping, copy et de l\'accès à la configuration.'],
  [/^(conf t|configure terminal)$/, 'priv', 'Entre dans la configuration globale : à partir de là, chaque commande modifie la configuration en cours.'],
  [/^end$/, 'any', 'Quitte toute la configuration d\'un coup et revient au mode privilégié (comme Ctrl+Z).'],
  [/^exit$/, 'any', 'Remonte d\'un seul niveau (ex. de config-if à config) ; en mode privilégié, ferme la session.'],
  [/^hostname /, 'conf', 'Donne un nom à l\'appareil : il apparaît aussitôt dans l\'invite et permet de savoir sur quel appareil on travaille.'],
  [/^no ip domain-lookup$/, 'conf', 'Empêche l\'appareil de prendre une faute de frappe pour un nom à chercher sur un DNS (sinon le terminal se bloque quelques secondes).'],
  [/^enable secret /, 'conf', 'Protège le mode privilégié par un mot de passe stocké haché (illisible) dans la configuration.'],
  [/^enable password /, 'conf', 'Protège le mode privilégié par un mot de passe stocké en clair (moins sûr que enable secret).'],
  [/^banner motd /, 'conf', 'Affiche un message d\'avertissement (bannière) à chaque connexion. Le caractère au début et à la fin délimite le texte.'],
  [/^line console 0$/, 'conf', 'Entre dans la configuration de la ligne console (le câble bleu branché directement sur l\'appareil).'],
  [/^line vty \d+ \d+$/, 'conf', 'Entre dans la configuration des lignes d\'accès à distance (telnet, SSH) : 0 4 = 5 connexions simultanées (routeur), 0 15 = 16 (switch 2960).'],
  [/^password /, 'line', 'Définit le mot de passe de la ligne. Il ne sera demandé que si la commande login est aussi présente.'],
  [/^login$/, 'line', 'Oblige à taper le mot de passe de la ligne pour se connecter. Sans elle, le mot de passe n\'est jamais demandé.'],
  [/^login local$/, 'line', 'Demande un nom d\'utilisateur et son mot de passe, pris dans les comptes locaux (username) : obligatoire pour SSH.'],
  [/^logging synchronous$/, 'line', 'Empêche les messages du système (%LINK…, %DUAL…) de couper ce que tu es en train de taper.'],
  [/^service password-encryption$/, 'conf', 'Chiffre (type 7, chiffrement faible) les mots de passe affichés en clair dans la configuration : console, vty, enable password.'],
  [/^(copy run start|copy running-config startup-config|write( memory)?|wr)$/, 'priv', 'Copie la configuration en cours (RAM, perdue à l\'extinction) dans la configuration de démarrage (NVRAM, gardée).'],
  [/^(do )?(sh|show) (run|running-config)$/, 'priv', 'Affiche la configuration en cours, ligne par ligne, pour vérifier son travail.'],
  [/^(do )?(sh|show) ip (int|interface) (br|brief)$/, 'priv', 'Résume toutes les interfaces : adresse IP et état. up / up = elle fonctionne ; administratively down = éteinte par shutdown ; up / down = câble branché mais ligne inactive (ex. pas d\'horloge en série).'],
  [/^(do )?show ip route( eigrp)?$/, 'priv', 'Affiche la table de routage : chaque réseau connu et par où l\'envoyer. Lettres : C connecté, L adresse locale, S statique, R RIP, O OSPF, D EIGRP, D EX EIGRP externe, * route par défaut.'],
  [/^(do )?show ip eigrp neighbors$/, 'priv', 'Liste les voisins EIGRP : adresse du voisin et interface par laquelle on le joint.'],
  [/^(do )?show ip protocols$/, 'priv', 'Résume les protocoles de routage : numéro d\'AS, réseaux annoncés (network), interfaces passives, redistribution.'],
  [/^(do )?show controllers /, 'priv', 'Affiche l\'état matériel d\'une interface série, dont le bout du câble : DCE (donne l\'horloge) ou DTE (la reçoit).'],
  [/^(do )?show vlan brief$/, 'priv', 'Liste les VLAN du switch et les ports placés dans chacun.'],
  [/^(do )?show interfaces trunk$/, 'priv', 'Liste les ports en trunk, leur VLAN natif et les VLAN autorisés à passer.'],
  [/^(do )?show access-lists$/, 'priv', 'Affiche les ACL et leurs règles, dans l\'ordre où elles sont testées.'],
  [/^(do )?show ip ospf neighbor$/, 'priv', 'Liste les voisins OSPF et l\'état de la relation (FULL = complète).'],
  [/^(do )?show ip nat translations$/, 'priv', 'Affiche les traductions NAT en cours : adresse privée (inside local) ↔ adresse publique (inside global).'],
  [/^(do )?show ip dhcp binding$/, 'priv', 'Liste les adresses distribuées par le serveur DHCP du routeur, avec l\'adresse MAC du client.'],
  [/^(do )?show port-security$/, 'priv', 'Résume la sécurité des ports du switch : nombre d\'adresses MAC permises et violations.'],
  [/^(do )?show mac address-table$/, 'priv', 'Affiche la table des adresses MAC du switch : quelle adresse MAC est derrière quel port.'],
  [/^(do )?show users$/, 'priv', 'Liste les personnes connectées à l\'appareil (console et accès à distance).'],
  [/^ping /, 'priv', 'Envoie 5 paquets de test (ICMP) : ! = réponse reçue, . = pas de réponse. Teste l\'aller ET le retour.'],
  [/^(int|interface) (range )?(f|fa)/, 'conf', 'Entre dans la configuration d\'un port (ou d\'une plage de ports avec range) du switch.'],
  [/^(int|interface) (vlan) ?\d+$/, 'conf', 'Entre dans l\'interface virtuelle d\'un VLAN : c\'est là qu\'on donne au switch son adresse de gestion.'],
  [/^(int|interface) (lo|loopback) ?\d+$/, 'conf', 'Crée (ou ouvre) une interface loopback : virtuelle, toujours allumée, utile pour tester ou simuler un réseau.'],
  [/^(int|interface) g\S*\.\d+$/, 'conf', 'Crée une sous-interface : une interface logique par VLAN sur un même câble physique.'],
  [/^(int|interface) /, 'conf', 'Entre dans la configuration d\'une interface du routeur (G = GigabitEthernet, S = série).'],
  [/^ip address /, 'if', 'Donne une adresse IP et son masque (écrit en décimal) à l\'interface.'],
  [/^no (shut|shutdown)$/, 'if', 'Allume l\'interface. Sur un routeur, les interfaces sont éteintes au départ.'],
  [/^shutdown$/, 'if', 'Éteint l\'interface (état « administratively down »).'],
  [/^description /, 'if', 'Ajoute une description à l\'interface, pour s\'y retrouver (visible dans show running-config).'],
  [/^clock rate /, 'if', 'Règle l\'horloge (vitesse en bits/s) d\'une liaison série. Seulement sur le bout DCE du câble.'],
  [/^ip default-gateway /, 'conf', 'Donne au switch l\'adresse de sa passerelle (le routeur), pour être joignable depuis d\'autres réseaux.'],
  [/^vlan \d+$/, 'conf', 'Crée un VLAN (ou l\'ouvre) sur le switch.'],
  [/^name /, 'vlan', 'Donne un nom au VLAN.'],
  [/^switchport mode access$/, 'swport', 'Met le port en mode accès : il appartient à un seul VLAN (port de PC).'],
  [/^switchport access vlan /, 'swport', 'Place le port dans un VLAN.'],
  [/^switchport mode trunk$/, 'swport', 'Met le port en trunk : il transporte plusieurs VLAN, chaque trame étant étiquetée (802.1Q).'],
  [/^switchport trunk native vlan /, 'swport', 'Choisit le VLAN natif du trunk : celui dont les trames passent sans étiquette.'],
  [/^switchport trunk allowed vlan /, 'swport', 'Choisit les VLAN autorisés à passer sur le trunk (add = en ajouter sans retirer les autres).'],
  [/^switchport port-security/, 'swport', 'Sécurité des ports : limite et retient les adresses MAC autorisées sur le port.'],
  [/^channel-group \d+ mode /, 'swport', 'Met le port dans un agrégat (EtherChannel) : plusieurs câbles comptent comme un seul. active et passive = LACP, desirable et auto = PAgP, on = sans négociation.'],
  [/^interface port-channel/, 'conf', 'Ouvre l\'interface logique de l\'agrégat : ce que tu y règles s\'applique à tous ses câbles.'],
  [/^(do )?show etherchannel summary$/, 'priv', 'Résume les agrégats. SU = en service ; (P) = câble bien dans le groupe ; (I) ou (s) = les deux côtés ne s\'entendent pas ; (D) = câble débranché.'],
  [/^spanning-tree portfast$/, 'swport', 'Le port passe tout de suite en transmission (pas d\'attente STP) : seulement pour un port de PC.'],
  [/^spanning-tree bpduguard enable$/, 'swport', 'Coupe le port s\'il reçoit des messages de switch (BPDU) : protège contre un switch branché à la place d\'un PC.'],
  [/^encapsulation dot1q /, 'subif', 'Associe la sous-interface à un VLAN : ses trames portent l\'étiquette 802.1Q de ce VLAN.'],
  [/^ip route 0\.0\.0\.0 0\.0\.0\.0 /, 'conf', 'Crée la route par défaut : « tout ce qui n\'est pas connu, envoie-le là ». Notée S* dans la table.'],
  [/^ip route /, 'conf', 'Crée une route statique : réseau de destination, masque, puis adresse du routeur suivant (ou interface de sortie).'],
  [/^no ip route /, 'conf', 'Supprime une route statique (il faut retaper la route exactement).'],
  [/^router rip$/, 'conf', 'Active RIP et entre dans sa configuration.'],
  [/^version 2$/, 'router', 'Passe RIP en version 2 : elle transmet les masques (CIDR) et utilise le multicast.'],
  [/^router ospf /, 'conf', 'Active OSPF (le nombre est un numéro de processus local) et entre dans sa configuration.'],
  [/^router-id /, 'ospf', 'Fixe l\'identifiant OSPF du routeur (écrit comme une adresse IP), qui le distingue des autres.'],
  [/^network \S+ \S+ area /, 'ospf', 'Active OSPF sur les interfaces de ce réseau (adresse + masque générique) et les place dans une zone.'],
  [/^router eigrp /, 'conf', 'Active EIGRP pour un numéro d\'AS (le même sur tous les routeurs) et entre dans sa configuration.'],
  [/^no router eigrp /, 'conf', 'Supprime le processus EIGRP de ce numéro d\'AS, avec toutes ses lignes.'],
  [/^network \S+ \S+$/, 'eigrp', 'EIGRP : active EIGRP sur les interfaces dont l\'adresse est dans ce réseau (adresse du réseau + masque générique) et annonce ce réseau.'],
  [/^no network /, 'eigrp', 'Retire une ligne network (il faut la retaper exactement).'],
  [/^network \S+$/, 'router', 'RIP (ou EIGRP sans masque) : annonce le réseau « par classe » (A, B ou C) et toutes les interfaces qui en font partie.'],
  [/^no auto-summary$/, 'rt', 'Désactive le résumé automatique par classe : chaque sous-réseau est annoncé avec son vrai masque.'],
  [/^redistribute static$/, 'eigrp', 'Fait annoncer par EIGRP les routes statiques du routeur (dont la route par défaut). Elles arrivent en D EX / D*EX.'],
  [/^passive-interface /, 'rt', 'Le protocole n\'envoie plus de messages sur cette interface (pas de voisin possible), mais son réseau reste annoncé. Pour les interfaces côté PC.'],
  [/^no passive-interface /, 'rt', 'Rend l\'interface active à nouveau : les messages Hello repartent et le voisin peut se former.'],
  [/^default-information originate$/, 'ospf', 'Fait annoncer par OSPF la route par défaut du routeur aux autres (O*E2).'],
  [/^access-list \d+ (permit|deny) (tcp|udp|ip|icmp) /, 'conf', 'ACL étendue (100-199) : filtre selon le protocole, la source, la destination et le port.'],
  [/^access-list /, 'conf', 'ACL standard (1-99) : une règle permit (autoriser) ou deny (refuser) selon l\'adresse source. Les règles sont lues dans l\'ordre ; à la fin, un deny any invisible.'],
  [/^ip access-group /, 'if', 'Applique une ACL à l\'interface, en entrée (in) ou en sortie (out).'],
  [/^access-class /, 'line', 'Applique une ACL standard aux lignes vty : seules les adresses permises peuvent se connecter à distance.'],
  [/^ip nat (inside|outside)$/, 'if', 'Indique à la NAT si l\'interface est côté réseau privé (inside) ou côté Internet (outside).'],
  [/^ip nat inside source list /, 'conf', 'Traduit les adresses permises par l\'ACL ; avec interface … overload = PAT : tous sortent avec l\'adresse de l\'interface.'],
  [/^ip nat inside source static /, 'conf', 'NAT statique : une adresse privée est toujours traduite par la même adresse publique (pour publier un serveur).'],
  [/^ip dhcp excluded-address /, 'conf', 'Réserve des adresses : le serveur DHCP ne les distribuera pas (serveurs, imprimantes, passerelle).'],
  [/^ip dhcp pool /, 'conf', 'Crée un pool DHCP (une plage d\'adresses à distribuer) et entre dans sa configuration.'],
  [/^network \S+ \S+$/, 'dhcp', 'Pool DHCP : réseau et masque (en décimal) dont les adresses seront distribuées.'],
  [/^default-router /, 'dhcp', 'Passerelle donnée aux clients DHCP.'],
  [/^dns-server /, 'dhcp', 'Serveur DNS donné aux clients DHCP.'],
  [/^ip helper-address /, 'if', 'Relais DHCP : transforme le broadcast DHCP des clients en message direct (unicast) vers le serveur, situé dans un autre réseau.'],
  [/^no ip helper-address$/, 'if', 'Supprime le relais DHCP de l\'interface.'],
  [/^ip domain-name /, 'conf', 'Donne un nom de domaine au routeur : nécessaire pour générer les clés SSH.'],
  [/^username /, 'conf', 'Crée un compte local (nom + mot de passe) utilisé par login local.'],
  [/^crypto key generate rsa/, 'conf', 'Génère la paire de clés RSA qui chiffre les sessions SSH (1024 bits ou plus pour SSH version 2).'],
  [/^ip ssh version 2$/, 'conf', 'N\'accepte que la version 2 de SSH, plus sûre.'],
  [/^transport input /, 'line', 'Choisit les protocoles d\'accès à distance acceptés sur les lignes vty (ssh, telnet ou les deux).'],
  [/^standby \d+ ip /, 'if', 'HSRP : crée le groupe et son adresse IP virtuelle (la passerelle à donner aux PC), sur l\'interface côté LAN.'],
  [/^standby \d+ priority /, 'if', 'HSRP : priorité du routeur dans le groupe (100 par défaut) ; la plus haute devient active.'],
  [/^standby \d+ preempt$/, 'if', 'HSRP : le routeur reprend la place d\'actif quand il revient, s\'il a la plus haute priorité.'],
  [/^no standby \d+$/, 'if', 'Supprime le groupe HSRP de l\'interface.'],
  [/^glbp \d+ ip /, 'if', 'GLBP : crée le groupe et son adresse IP virtuelle, sur l\'interface côté LAN.'],
  [/^glbp \d+ priority /, 'if', 'GLBP : priorité du routeur ; la plus haute devient l\'AVG (celui qui répond aux demandes ARP).'],
  [/^glbp \d+ preempt$/, 'if', 'GLBP : le routeur de plus haute priorité reprend le rôle d\'AVG quand il revient.'],
  [/^glbp \d+ load-balancing /, 'if', 'GLBP : méthode de partage de charge ; round-robin = les MAC des routeurs sont données à tour de rôle.'],
  [/^(do )?show standby( brief)?$/, 'priv', 'Affiche l\'état HSRP : Active / Standby, adresse virtuelle, MAC virtuelle, priorité, preempt.'],
  [/^(do )?show glbp( brief)?$/, 'priv', 'Affiche l\'état GLBP : l\'AVG, et pour chaque forwarder sa MAC virtuelle et le routeur qui la tient.'],
  [/^tracert /, 'pc', 'Affiche les routeurs traversés jusqu\'à la destination (le 1er = la passerelle du PC).'],
  [/^arp -a$/, 'pc', 'Affiche la table ARP du PC : adresse IP → adresse MAC.'],
  [/^netsh interface /, 'pc', 'Change l\'adresse IP, le masque et la passerelle de la carte réseau (commande Windows).'],
  [/^ip default-gateway /, 'conf', 'Donne au switch l\'adresse de sa passerelle.'],
  [/^ipconfig \/renew$/, 'pc', 'Demande (ou renouvelle) une adresse IP au serveur DHCP.'],
  [/^ipconfig$/, 'pc', 'Affiche l\'adresse IP, le masque, la passerelle et le DNS du PC.'],
  [/^curl /, 'pc', 'Demande une page web (HTTP, port TCP 80) : teste un serveur web.'],
  [/^telnet /, 'pc', 'Se connecte à distance à l\'appareil en Telnet (non chiffré).'],
  [/^ssh /, 'pc', 'Se connecte à distance à l\'appareil en SSH (chiffré), avec un compte local.'],
];
const CLEAN = l => l.replace(/^\s*\d+\)\s*/, '').replace(/^(Clique sur|Sur|Puis sur) [A-Za-z0-9-]+( et [A-Za-z0-9-]+)?\s*(, puis)?\s*:\s*/, '').replace(/^(Solution|Puis)\s*:?\s*/, '').replace(/\s*(\(|←|→| sur [A-Z]+\d*$).*$/, '').replace(/^\s+|\s+$/g, '');
function docOf(c, mode) { const l = c.toLowerCase(); for (const d of CMD_DOC) if (d[0].test(l) && (!mode || d[1] === mode || d[1] === 'router' || d[1] === 'rt')) return d; for (const d of CMD_DOC) if (d[0].test(l)) return d; return null; }
// Commandes d'une solution (texte de la tâche) → [[commande, doc]] sans doublon
function cmdsOf(sol) {
  const out = [], seen = new Set(); let mode = null, onPc = false;
  for (const raw of String(sol).split('\n')) { if (/^\s*(Clique sur|Sur|Puis sur) [A-Za-z0-9-]+/.test(raw)) { mode = null; onPc = /^\s*(Clique sur|Sur|Puis sur) (PC|NET|SRV)/.test(raw); } for (const part of raw.split(/\s+\/\s+|\s+et\s+(?=[a-z])|^ou\s*:\s*|\s+ou\s*:\s*/)) {
    const c = CLEAN(part); if (!c || /[A-ZÉÈ]/.test(c[0]) && !/^(R|S)\d/.test(c)) continue;
    let d = docOf(c, mode); if (!d) continue; if (onPc && d[1] !== 'pc') d = [d[0], 'pc', d[2]]; if (/^router (eigrp|ospf|rip)/.test(c)) mode = c.split(' ')[1] === 'rip' ? 'router' : c.split(' ')[1]; else if (/^ip dhcp pool/.test(c)) mode = 'dhcp'; else if (d[1] === 'conf') mode = null;
    const k = CMD_DOC.findIndex(x => x[0] === d[0]) + d[1] + '|' + (/^(hostname|password|enable secret|ip address|ping|name|network|ip route|access-list|interface|int|router eigrp|default-router|clock rate)/.test(c) ? '' : c);
    if (seen.has(k)) continue; seen.add(k); out.push([c, d]);
  } }
  return out;
}
// Indice 1 automatique : la méthode, sans les commandes
function autoRappel(t) {
  const L = cmdsOf(t[1]); if (!L.length) return 'Relis la consigne et le schéma : quels appareils sont concernés ? Puis demande-toi dans quel mode il faut être. En cas de doute, tape ? pour voir les commandes possibles.';
  const steps = []; let prev = null;
  for (const [, d] of L) { const m = MODES[d[1]] || MODES.conf; const txt = (d[1] !== prev ? `en ${m[1]} (invite ${m[0]}) : ` : '') + d[2]; prev = d[1]; steps.push(txt); }
  return 'Méthode (sans la réponse) :\n' + steps.map((s, i) => `${i + 1}) ${s}`).join('\n') + '\nAstuce : tape le début d\'un mot puis ? pour voir ce qui est possible.';
}
// Indice 2 : la solution + ce que fait chaque commande
function solExplain(t) { const L = cmdsOf(t[1]); return t[1] + (L.length && !/Pourquoi|Détail|Cause/.test(t[1]) ? '\n\nCe que fait chaque commande :\n' + L.map(([c, d]) => `• ${c} — ${d[2]}`).join('\n') : ''); }
// Récapitulatif de fin de lab
function recap(lab) { const all = [], seen = new Set(); for (const t of lab.tasks) for (const [c, d] of cmdsOf(t[1])) { const k = CMD_DOC.findIndex(x => x[0] === d[0]) + d[1]; if (seen.has(k)) continue; seen.add(k); all.push({ c, mode: MODES[d[1]] || MODES.conf, quoi: d[2] }); } return all; }
// Définitions réutilisées (2-3 phrases chacune)
const DEF = {
  modes: ['Modes Cisco', "L'invite indique où tu es : R1> (utilisateur, on regarde peu de choses), R1# (privilégié, toutes les commandes show), R1(config)# (configuration globale) et ses sous-modes comme R1(config-if)#. Une commande ne marche que dans son mode."],
  running: ['running-config / startup-config', "La running-config est la configuration en cours, en mémoire vive (RAM) : elle est perdue si l'appareil s'éteint. La startup-config est en mémoire permanente (NVRAM) et est chargée au démarrage. copy run start copie la première dans la seconde."],
  secret: ['enable secret', "Mot de passe qui protège le mode privilégié. Il est stocké haché (transformé de façon irréversible), donc illisible dans la configuration, contrairement à enable password."],
  ligne: ['Ligne console / vty', "La ligne console est l'accès par le câble console branché sur l'appareil. Les lignes vty (virtual terminal) sont les accès à distance par le réseau (telnet ou SSH) : 0 4 sur un routeur, 0 15 sur un switch 2960."],
  login: ['login', "Commande de ligne qui oblige à taper le mot de passe de la ligne. Sans login, le mot de passe existe mais n'est jamais demandé : n'importe qui entre."],
  logsync: ['logging synchronous', "Les messages du système (%LINK…, %DUAL…) s'affichent quand ils arrivent, au milieu de ce que tu tapes. Avec logging synchronous, ta ligne est réaffichée proprement après le message."],
  pwenc: ['service password-encryption', "Chiffre les mots de passe en clair de la configuration (console, vty, enable password) avec un chiffrement faible (type 7). Il évite qu'on les lise par-dessus ton épaule, sans être une vraie protection."],
  interface: ['Interface', "Prise réseau d'un appareil : GigabitEthernet (G0/0), FastEthernet (Fa0/1) ou série (S0/0/0). Sur un routeur, chaque interface est dans un réseau différent et elle est éteinte au départ (shutdown)."],
  masque: ['Masque de sous-réseau', "Il indique quelle partie de l'adresse IP désigne le réseau : /24 = 255.255.255.0, /30 = 255.255.255.252. Cisco l'attend écrit en décimal, jamais avec /."],
  passerelle: ['Passerelle par défaut', "Adresse du routeur à qui un PC (ou un switch) envoie tout ce qui n'est pas dans son propre réseau. Sans passerelle, on ne joint que son réseau local."],
  svi: ['Interface VLAN (SVI)', "Interface virtuelle du switch, rattachée à un VLAN (interface vlan 1). On lui donne une adresse IP pour administrer le switch à distance ; elle ne sert pas à faire passer le trafic des PC."],
  dce: ['DCE / DTE', "Les deux bouts d'un câble série. Le bout DCE fournit l'horloge (le rythme d'envoi des bits), le bout DTE la reçoit. En entreprise, le DCE est le boîtier de l'opérateur ; en TP, c'est l'un des deux routeurs, et show controllers dit lequel."],
  clock: ['clock rate', "Vitesse de l'horloge d'une liaison série, en bits par seconde (ex. 128000), réglée seulement sur le bout DCE. Sans elle, la ligne reste « up / down » ; côté DTE, le routeur répond « This command applies only to DCE interfaces »."],
  vlan: ['VLAN', "Réseau local virtuel : un switch découpé en plusieurs réseaux séparés. Deux PC de VLAN différents ne se voient pas sans un routeur, même branchés sur le même switch."],
  trunk: ['Trunk', "Lien entre switchs (ou vers un routeur) qui transporte plusieurs VLAN. Chaque trame reçoit une étiquette 802.1Q qui dit à quel VLAN elle appartient ; le VLAN natif passe sans étiquette."],
  table: ['Table de routage', "Liste des réseaux connus par le routeur et du chemin pour les joindre. Chaque ligne commence par une lettre : C connecté, S statique, R RIP, O OSPF, D EIGRP ; * signale la route par défaut."],
  statique: ['Route statique', "Route écrite à la main : réseau de destination, masque, routeur suivant. Simple et sûre, mais rien ne change tout seul si le réseau évolue ; il faut aussi penser à la route de retour."],
  defaut: ['Route par défaut', "Route utilisée quand aucune autre ne correspond (« tout le reste »), écrite 0.0.0.0 0.0.0.0. Elle mène en général vers Internet ; une étoile * la signale dans la table."],
  dyn: ['Protocole de routage dynamique', "Règles qui permettent aux routeurs de s'échanger automatiquement les réseaux qu'ils connaissent. La table se remplit et se met à jour seule si un lien tombe. Exemples : RIP, OSPF, EIGRP."],
  ad: ['Distance administrative', "Note de confiance donnée à l'origine d'une route : plus elle est petite, plus la route est préférée. Connecté 0, statique 1, EIGRP 90, OSPF 110, RIP 120, EIGRP externe 170."],
  metrique: ['Métrique', "« Longueur » d'un chemin pour un protocole de routage : le routeur garde le chemin de plus petite métrique. RIP compte les sauts, OSPF additionne des coûts, EIGRP calcule avec la bande passante la plus faible et le délai total."],
  wild: ['Masque générique (wildcard)', "Inverse du masque de sous-réseau : 0 = bit à vérifier, 1 = bit libre. On le calcule en faisant 255 moins chaque octet du masque : 255.255.255.252 (/30) donne 0.0.0.3. OSPF, EIGRP et les ACL l'utilisent."],
  as: ["Numéro d'AS (système autonome)", "Nombre de 1 à 65535 qui identifie un groupe de routeurs EIGRP. On le choisit librement, mais il doit être identique sur tous les routeurs : avec des numéros différents, ils ne deviennent jamais voisins."],
  voisin: ['Voisin (adjacence)', "Routeur directement relié avec lequel le protocole échange ses routes. Les voisins EIGRP se découvrent par des messages Hello (toutes les 5 secondes sur un lien rapide) ; le message %DUAL-5-NBRCHANGE annonce l'arrivée ou la perte d'un voisin."],
  network: ['Commande network (EIGRP, OSPF)', "Elle désigne les interfaces qui participent : toute interface dont l'adresse tombe dans le réseau indiqué (adresse + masque générique) envoie des Hello et voit son réseau annoncé. Elle n'invente pas de réseau : elle sélectionne des interfaces."],
  autosum: ['Résumé automatique (auto-summary)', "Regroupement des sous-réseaux par classe (A, B, C) aux frontières : 10.1.1.0/30 serait annoncé comme 10.0.0.0/8. Il casse le routage quand un réseau est découpé en morceaux séparés ; on le désactive par no auto-summary."],
  passive: ['Interface passive', "Interface sur laquelle le protocole de routage n'envoie plus de messages : aucun voisin ne peut s'y former, mais son réseau reste annoncé. On l'utilise côté PC, jamais sur un lien entre routeurs."],
  loopback: ['Loopback', "Interface virtuelle créée par une commande (interface loopback 1), toujours allumée tant que le routeur fonctionne. Elle sert à tester, à donner un identifiant stable, ou, ici, à simuler un réseau comme Internet."],
  redist: ['Redistribution', "Faire annoncer par un protocole de routage des routes qu'il n'a pas apprises lui-même, par exemple les routes statiques (redistribute static). Chez les autres routeurs, elles arrivent en routes externes : D EX, ou D*EX pour la route par défaut."],
  eigrp: ['EIGRP', "Enhanced Interior Gateway Routing Protocol : protocole de routage dynamique créé par Cisco. Les routeurs voisins s'échangent leurs réseaux, et l'algorithme DUAL choisit le meilleur chemin selon la bande passante et le délai."],
  depannage: ['Méthode de dépannage', "1) Constater (ping) ; 2) observer sans rien changer (show) ; 3) comparer avec ce qui est prévu ; 4) corriger une seule chose à la fois ; 5) vérifier et noter. On part du bas : câble et interface, puis adresses, puis routage."],
  ospf: ['OSPF', "Open Shortest Path First : protocole de routage dynamique standard (tous constructeurs). Chaque routeur connaît le plan complet de la zone et calcule le chemin de plus petit coût."],
  rip: ['RIP', "Routing Information Protocol : protocole de routage dynamique simple qui compte les sauts (nombre de routeurs traversés), au maximum 15. La version 2 transmet les masques."],
  acl: ['ACL (liste de contrôle d\'accès)', "Liste de règles permit / deny lue dans l'ordre, de haut en bas : la première qui correspond s'applique. À la fin, une règle invisible « deny any » refuse tout le reste."],
  nat: ['NAT / PAT', "La NAT remplace l'adresse privée d'un poste par une adresse publique quand il sort vers Internet. La PAT (overload) fait partager une seule adresse publique à tous les postes, en les distinguant par le numéro de port."],
  dhcp: ['DHCP', "Service qui donne automatiquement aux postes une adresse IP, un masque, une passerelle et un DNS. Le client crie en broadcast « y a-t-il un serveur DHCP ? » : ce broadcast ne traverse pas un routeur sans relais (ip helper-address)."],
  ssh: ['SSH / Telnet', "Deux façons d'administrer un appareil à distance. Telnet envoie tout en clair, mots de passe compris ; SSH chiffre la session, il demande des clés RSA, un nom de domaine et un compte local."],
  subif: ['Sous-interface', "Interface logique créée sur une interface physique (G0/0.10). Chacune est liée à un VLAN par encapsulation dot1q et sert de passerelle à ce VLAN."],
  fhrp: ['FHRP (redondance au premier saut)', "Famille de protocoles qui donnent aux PC une passerelle par défaut de secours, sans rien changer sur les PC. Plusieurs routeurs partagent une adresse IP virtuelle : si l'un tombe, un autre la reprend. HSRP et GLBP en font partie."],
  vip: ['Adresse IP virtuelle', "Adresse qui n'appartient à aucune interface physique mais au groupe de routeurs (ici 192.168.1.254). C'est elle qu'on donne comme passerelle aux PC ; le routeur actif répond pour elle, avec une adresse MAC virtuelle."],
  hsrp: ['HSRP', "Hot Standby Router Protocol, protocole Cisco. Un routeur est actif (il fait passer le trafic de l'adresse virtuelle), un autre est en secours (standby) et prend le relais s'il n'entend plus les messages Hello de l'actif (toutes les 3 s, délai de 10 s). La MAC virtuelle est 0000.0c07.acXX, XX = numéro de groupe."],
  prio: ['Priorité et preempt', "La priorité (0 à 255, 100 par défaut) désigne le routeur actif : la plus haute gagne, à égalité la plus grande adresse IP. Avec preempt, un routeur de plus haute priorité reprend la place d'actif quand il revient ; sans preempt, il attend."],
  glbp: ['GLBP', "Gateway Load Balancing Protocol, protocole Cisco. Comme HSRP il fournit une passerelle virtuelle de secours, mais en plus il partage la charge : chaque routeur a sa propre MAC virtuelle (0007.b400.XXYY) et tous font passer du trafic."],
  avg: ['AVG et AVF (GLBP)', "L'AVG (Active Virtual Gateway) est le chef du groupe GLBP : il répond aux demandes ARP des PC pour l'adresse virtuelle. Les AVF (Active Virtual Forwarders) sont les routeurs qui font passer le trafic, chacun pour une MAC virtuelle ; si l'un tombe, un autre reprend sa MAC."],
  arp: ['ARP et table ARP', "ARP trouve l'adresse MAC (adresse de la carte réseau) qui correspond à une adresse IP du réseau local. Le PC garde les réponses quelques minutes dans sa table ARP, affichée par arp -a."],
  rr: ['Round-robin', "« À tour de rôle » : l'AVG GLBP donne aux demandes ARP successives la MAC du 1er forwarder, puis du 2e, puis de nouveau du 1er… Les PC se répartissent ainsi entre les routeurs."],
  tracert: ['tracert', "Commande Windows (traceroute sous Linux) qui affiche la liste des routeurs traversés jusqu'à une destination, un par ligne. Le 1er saut est la passerelle par défaut du PC."],
  portsec: ['Sécurité des ports', "Fonction du switch qui limite les adresses MAC autorisées sur un port. Si un appareil inconnu se branche, le port réagit (shutdown : il se coupe)."],
};
const D = (...k) => k.map(x => DEF[x]);
const NOTIONS = {
  base: { quoi: "La configuration de départ d'un routeur : lui donner un nom, protéger ses accès par des mots de passe et enregistrer le tout.", sert: "Un routeur neuf n'a ni nom ni mot de passe : n'importe qui branché dessus peut tout changer. Ces commandes sont les premières à taper sur tout appareil Cisco.", ex: "Tu nommes le routeur R1, tu mets « cisco » sur le mode privilégié et « class » sur la console, puis tu sauvegardes : au redémarrage, tout est encore là.", mots: D('modes', 'secret', 'login', 'pwenc', 'running'), learn: ['Les modes Cisco et leur invite (>, #, (config)#, (config-line)#).', 'Protéger le mode privilégié et la console par des mots de passe.', 'Sauvegarder : la configuration en cours est perdue au redémarrage si on ne la copie pas.'] },
  if: { quoi: "Donner une adresse IP à chaque interface d'un routeur et l'allumer.", sert: "Un routeur relie plusieurs réseaux : chaque interface est la « porte » d'un réseau et a son adresse dans ce réseau. Elle sert de passerelle aux PC du réseau.", ex: "G0/0 reçoit 192.168.1.254/24 : c'est la passerelle de PC1 (192.168.1.1). G0/1 reçoit 10.0.0.1/8 vers R2.", mots: D('interface', 'masque', 'passerelle'), learn: ["Entrer dans une interface et lui donner une adresse IP avec son masque en décimal.", "Allumer une interface de routeur (no shutdown).", 'Vérifier avec show ip interface brief et ping.'] },
  swbase: { quoi: "La configuration de base d'un switch Cisco 2960, d'après ta fiche.", sert: "Le switch fait passer le trafic des PC sans configuration, mais pour l'administrer à distance il lui faut une adresse (sur l'interface VLAN 1), une passerelle et des mots de passe.", ex: "S1 reçoit 192.168.1.11 sur le VLAN 1 et la passerelle 192.168.1.1 : depuis PC1, telnet 192.168.1.11 ouvre une session sur le switch.", mots: D('svi', 'passerelle', 'ligne', 'login', 'logsync', 'pwenc'), learn: ["L'adresse IP d'un switch sert seulement à l'administrer (interface vlan 1).", 'line vty 0 15 sur un switch 2960, avec password + login.', 'Tester l\'accès à distance avec telnet depuis un PC.'] },
  rtbase: { quoi: "La configuration de base d'un routeur, d'après ta fiche : nom, interfaces LAN et série, mots de passe.", sert: "C'est la configuration minimale de tout routeur avant d'y ajouter du routage. La liaison série demande en plus une horloge du côté DCE.", ex: "R1 : G0/1 192.168.1.1/24 vers le LAN, S0/0/0 10.1.1.1/30 vers le voisin, clock rate 128000 parce que R1 a le bout DCE du câble.", mots: D('interface', 'dce', 'clock', 'ligne', 'login', 'running'), learn: ['clock rate seulement du côté DCE, vérifié par show controllers.', 'line vty 0 4 sur un routeur, avec password + login.', 'Tester le lien série par ping et l\'accès à distance par telnet.'] },
  vlan: { quoi: "Découper un switch en plusieurs réseaux séparés : les VLAN.", sert: "Séparer les services (Compta, RH) pour la sécurité et pour limiter les broadcasts, sans acheter un switch par service.", ex: "Fa0/1 et Fa0/2 dans le VLAN 10 COMPTA, Fa0/3 dans le VLAN 20 RH : PC1 joint PC2, mais pas PC3.", mots: D('vlan', 'svi'), learn: ['Créer et nommer un VLAN.', 'Placer un port en mode accès dans un VLAN.', 'Vérifier avec show vlan brief.'] },
  trunk: { quoi: "Relier deux switchs par un trunk, pour que chaque VLAN existe des deux côtés.", sert: "Sans trunk, il faudrait un câble par VLAN entre les switchs. Le trunk les transporte tous sur un seul câble, en étiquetant les trames.", ex: "PC1 (VLAN 10 sur SW1) joint PC3 (VLAN 10 sur SW2) grâce au trunk G0/1 ↔ G0/1.", mots: D('trunk', 'vlan'), learn: ['Passer un port en trunk.', 'Choisir le VLAN natif et les VLAN autorisés.', 'Vérifier avec show interfaces trunk.'] },
  static: { quoi: "Écrire à la main, sur chaque routeur, le chemin vers les réseaux qu'il ne connaît pas.", sert: "Un routeur ne connaît que ses réseaux directement connectés. Pour aller plus loin, il lui faut une route, et il en faut une aussi pour le retour.", ex: "R1 apprend « 192.168.2.0/24 via 10.0.0.2 », R2 apprend « 192.168.1.0/24 via 10.0.0.1 » : PC1 et PC2 se joignent.", mots: D('table', 'statique'), learn: ['Lire la table de routage (C, L, S).', 'Écrire une route statique : réseau, masque, routeur suivant.', 'Toujours penser à la route de retour.'] },
  rip: { quoi: "Laisser les routeurs s'échanger leurs réseaux tout seuls avec RIP version 2, puis ajouter une route par défaut.", sert: "Avec beaucoup de réseaux, les routes statiques deviennent ingérables. Un protocole dynamique les apprend et les met à jour automatiquement.", ex: "R1 annonce 192.168.1.0 : R3 l'apprend avec la lettre R, sans route écrite à la main.", mots: D('dyn', 'rip', 'metrique', 'defaut'), learn: ['Activer RIP v2 et annoncer ses réseaux (network).', 'Reconnaître une route apprise par RIP (R).', 'Créer une route par défaut (0.0.0.0 0.0.0.0).'] },
  ros: { quoi: "Faire communiquer deux VLAN grâce à un routeur relié au switch par un seul câble trunk : le « router-on-a-stick ».", sert: "Les VLAN sont séparés : il faut un routeur pour passer de l'un à l'autre. Les sous-interfaces évitent d'utiliser une interface physique par VLAN.", ex: "G0/0.10 (VLAN 10) = passerelle 192.168.10.254, G0/0.20 (VLAN 20) = 192.168.20.254 : PC1 joint PC2.", mots: D('vlan', 'trunk', 'subif'), learn: ['Créer une sous-interface par VLAN avec encapsulation dot1q.', 'Mettre le port du switch vers le routeur en trunk.', 'Le routeur sert de passerelle à chaque VLAN.'] },
  ospf: { quoi: "Configurer OSPF dans une seule zone (zone 0), puis annoncer la sortie vers Internet.", sert: "OSPF est le protocole de routage standard des entreprises : il converge vite et choisit le chemin de plus petit coût.", ex: "network 10.0.0.0 0.0.0.3 area 0 active OSPF sur le lien /30 ; R1 apprend 192.168.3.0 avec la lettre O.", mots: D('ospf', 'wild', 'network', 'passive', 'defaut'), learn: ['Activer OSPF avec un router-id et des lignes network + masque générique + zone.', 'Vérifier les voisins (show ip ospf neighbor) et les routes O.', 'Annoncer la route par défaut (default-information originate).'] },
  acl: { quoi: "Filtrer le trafic sur un routeur avec des listes de contrôle d'accès (ACL).", sert: "Autoriser ou interdire certains postes ou services : par exemple empêcher un poste de joindre un serveur, ou bloquer seulement le web.", ex: "ACL 10 : deny host 192.168.1.20, permit any, appliquée en sortie vers le serveur : PC2 est bloqué, les autres passent.", mots: D('acl', 'wild'), learn: ['ACL standard (source) près de la destination, étendue (source, destination, port) près de la source.', 'Ne pas oublier le permit final : sinon le deny any implicite bloque tout.', 'Appliquer une ACL avec ip access-group in / out.'] },
  natdyn: { quoi: "Traduire les adresses privées avec un pool de plusieurs adresses publiques (n privées → m publiques), puis voir ce qui se passe quand le pool est vide.", sert: "Avec une NAT dynamique sans overload, chaque poste qui sort prend une adresse libre du pool. S'il y a plus de postes que d'adresses, les derniers ne sortent pas : overload règle le problème en distinguant les postes par le port.", ex: "Pool 203.0.113.10 à .11 : PC1 sort avec .10, PC2 avec .11, PC3 n'a plus d'adresse… jusqu'à ce qu'on ajoute overload.", mots: [['Pool NAT', "Liste d'adresses publiques que le routeur peut prêter aux postes qui sortent. On la crée avec ip nat pool NOM PREMIÈRE DERNIÈRE netmask MASQUE."], ['NAT dynamique', "Traduction dont les correspondances ne sont pas écrites à l'avance : le routeur les ajoute dans sa table quand un poste sort, et les efface au bout d'un moment."], ['overload', "Mot ajouté à la fin de la règle NAT : plusieurs postes partagent la même adresse publique, le routeur les distingue par le numéro de port. C'est la PAT."], ...D('acl')], learn: ['Créer un pool : ip nat pool PUBLIC 203.0.113.10 203.0.113.11 netmask 255.255.255.0.', 'Relier l’ACL au pool : ip nat inside source list 1 pool PUBLIC.', 'Pool épuisé = les postes en trop ne sortent pas ; overload (PAT) règle le problème ; clear ip nat translation * vide la table.'] },
  nat: { quoi: "Faire sortir un réseau privé sur Internet avec la PAT, et publier un serveur avec une NAT statique.", sert: "Les adresses privées (192.168.x.x) ne circulent pas sur Internet : le routeur les remplace par son adresse publique.", ex: "PC1 (192.168.1.10) sort avec 203.0.113.2 ; le serveur 192.168.1.100 est joignable depuis Internet par 203.0.113.10.", mots: D('nat', 'acl'), learn: ['Déclarer les interfaces inside / outside.', 'PAT : ip nat inside source list … interface … overload.', 'NAT statique pour un serveur, vérification avec show ip nat translations.'] },
  dhcp: { quoi: "Faire du routeur un serveur DHCP, et relayer les demandes d'un autre réseau.", sert: "Éviter de configurer chaque poste à la main : il reçoit tout seul adresse, masque, passerelle et DNS.", ex: "PC1 fait ipconfig /renew et reçoit 192.168.10.11 ; PC3, derrière R2, reçoit une adresse grâce au relais ip helper-address.", mots: D('dhcp', 'passerelle'), learn: ['Exclure des adresses, créer un pool (network, default-router, dns-server).', 'Le broadcast DHCP ne traverse pas un routeur : ip helper-address.', 'Vérifier avec show ip dhcp binding et ipconfig.'] },
  secu: { quoi: "Administrer le routeur seulement en SSH, depuis le seul poste admin, et sécuriser les ports du switch.", sert: "Telnet envoie les mots de passe en clair ; un port libre permet à n'importe qui de se brancher. Ces réglages ferment ces portes.", ex: "ssh -l admin 192.168.1.254 fonctionne depuis PC1, telnet est refusé ; un switch pirate branché sur Fa0/1 coupe le port.", mots: D('ssh', 'portsec', 'acl'), learn: ['Préparer SSH : domaine, compte local, clés RSA, version 2, login local, transport input ssh.', 'Limiter l\'accès distant avec access-class.', 'Couper les ports inutilisés, port-security, portfast et BPDU Guard.'] },
  dep1: { quoi: "Trouver une panne de routage statique en observant avant de corriger.", sert: "En entreprise, on dépanne un réseau déjà configuré : tout reconfigurer ferait perdre du temps et risquerait d'autres pannes.", ex: "show ip interface brief révèle une interface éteinte ; show ip route révèle un routeur suivant qui n'existe pas.", mots: D('depannage', 'table'), learn: ['Constater, observer (show), corriger une chose à la fois, vérifier.', 'Une interface « administratively down » = éteinte par shutdown.', 'Une route statique doit viser l\'adresse réelle du voisin.'] },
  dep2: { quoi: "Trouver pourquoi deux PC du même VLAN ne se voient pas à travers un trunk.", sert: "Les pannes de VLAN sont fréquentes : un port dans le mauvais VLAN, ou un VLAN interdit sur le trunk.", ex: "show vlan brief montre Fa0/1 dans le VLAN 20 au lieu du 10 ; show interfaces trunk montre que seul le VLAN 20 passe.", mots: D('depannage', 'vlan', 'trunk'), learn: ['Vérifier le VLAN de chaque port avec show vlan brief.', 'Vérifier les VLAN autorisés avec show interfaces trunk.', 'allowed vlan add ajoute un VLAN sans retirer les autres.'] },
  dep3: { quoi: "Trouver pourquoi un poste n'obtient pas d'adresse DHCP, puis ne sort pas de son réseau.", sert: "Un poste sans bonne adresse ne peut rien faire : c'est l'une des pannes les plus courantes au support.", ex: "169.254.x.x (APIPA) = aucun serveur DHCP n'a répondu ; une mauvaise passerelle distribuée empêche de sortir du réseau.", mots: D('depannage', 'dhcp'), learn: ['APIPA (169.254.x.x) = pas de réponse DHCP.', 'Vérifier l\'adresse du relais (ip helper-address).', 'Vérifier la passerelle distribuée (default-router).'] },
  dep4: { quoi: "Trouver pourquoi une ACL ajoutée pour bloquer un poste bloque tout le monde.", sert: "Une ACL mal écrite coupe souvent plus que prévu : il faut savoir la lire.", ex: "access-list 10 deny host 192.168.1.20 seule : le deny any implicite refuse aussi PC1. Il manque permit any.", mots: D('depannage', 'acl'), learn: ['Toute ACL se termine par un deny any invisible.', 'Ajouter permit any après les refus.', 'Vérifier avec show access-lists.'] },
  libre: { quoi: "Un terminal libre pour t'entraîner sans consigne.", sert: "Refaire les commandes à ton rythme, tester une idée, revoir une notion avant un TP.", ex: "Configure R1 et R2, puis essaie RIP, OSPF ou EIGRP et compare les tables de routage.", mots: D('modes', 'table'), learn: [] },
};
NOTIONS.swdefi = Object.assign({}, NOTIONS.swbase, { quoi: "La configuration de base d'un switch, avec des valeurs différentes à chaque essai." });
NOTIONS.rtdefi = Object.assign({}, NOTIONS.rtbase, { quoi: "La configuration de base d'un routeur, avec des valeurs différentes à chaque essai." });
const EIGRP_N = { quoi: "EIGRP est un protocole de routage dynamique créé par Cisco : chaque routeur se présente à ses voisins (messages Hello) et leur transmet les réseaux qu'il connaît.", sert: "Ne pas écrire une route statique par réseau : les routes s'apprennent et se mettent à jour toutes seules quand un réseau s'ajoute ou qu'un lien tombe.", ex: "R1 annonce son réseau local à R2 : dans la table de R2, il apparaît avec la lettre D, et les PC des deux côtés se joignent sans route écrite à la main.", mots: D('eigrp', 'as', 'voisin', 'network', 'wild', 'autosum', 'ad', 'metrique') };
const EIGRP_L = ["Activer EIGRP avec un numéro d'AS identique sur tous les routeurs.", "Calculer l'adresse du réseau et le masque générique de chaque interface (255 − chaque octet du masque).", "Reconnaître un voisin (%DUAL-5-NBRCHANGE, show ip eigrp neighbors) et une route EIGRP (D, distance 90)."];
NOTIONS.eigrp1 = Object.assign({}, EIGRP_N, { mots: [...EIGRP_N.mots, DEF.passive], learn: [...EIGRP_L, 'Rendre passive une interface côté PC.'] });
NOTIONS.eigrptp = Object.assign({}, EIGRP_N, { ex: "R2 a une loopback qui simule Internet et une route par défaut ; avec redistribute static, R1 et R3 apprennent cette route en D*EX.", mots: [...EIGRP_N.mots, ...D('dce', 'clock', 'loopback', 'defaut', 'redist')], learn: ['Configurer des liaisons série : clock rate seulement côté DCE, vérifié par show controllers.', ...EIGRP_L, 'Créer une loopback, une route par défaut, et la redistribuer (D*EX).'] });
NOTIONS.eigrp4 = Object.assign({}, EIGRP_N, { ex: "Sur 4 routeurs en ligne, R1 apprend le réseau de R4 à travers R2 et R3 : la métrique additionne les délais et garde la bande passante la plus faible (la liaison série).", mots: [...EIGRP_N.mots, ...D('passive', 'loopback', 'redist')], learn: [...EIGRP_L, 'Masques /26 et /27 : masques génériques 0.0.0.63 et 0.0.0.31.', 'Redistribuer une route par défaut sur un grand réseau.'] });
NOTIONS.eigrpdep = Object.assign({}, EIGRP_N, { quoi: "Dépanner un réseau EIGRP déjà configuré : trois erreurs empêchent des voisins de se former ou des réseaux d'être annoncés.", ex: "Un routeur dans le mauvais AS n'a aucun voisin ; une ligne network fausse laisse un réseau inconnu ; une liaison série sans horloge reste « up / down ».", mots: [...D('depannage', 'as', 'voisin', 'network', 'wild', 'dce', 'clock')], learn: ['Méthode : constater, observer (show), comparer avec le plan, corriger une chose à la fois, vérifier.', "Causes d'un voisin EIGRP absent : AS différent, network manquant ou faux, interface passive ou éteinte, pas d'horloge.", 'Outils : show ip eigrp neighbors, show ip protocols, show ip interface brief, show controllers.'] });
NOTIONS.eialea = Object.assign({}, EIGRP_N, { quoi: "Un réseau EIGRP différent à chaque fois : nombre de routeurs, forme, câbles, plan d'adressage et numéro d'AS sont tirés au hasard.", mots: [...EIGRP_N.mots, ...D('dce', 'clock', 'loopback', 'redist', 'passive')], learn: [...EIGRP_L, 'Appliquer la méthode sur un plan d\'adressage jamais vu.'] });
NOTIONS.hsrp = { quoi: "HSRP donne aux PC une passerelle par défaut virtuelle, partagée par deux routeurs : l'un est actif, l'autre attend en secours.", sert: "Sans lui, un PC n'a qu'une passerelle : si ce routeur ou son câble tombe, le PC perd Internet. Avec HSRP, le routeur de secours reprend l'adresse virtuelle et les PC ne voient presque rien.", ex: "R1 (priorité 150) et R3 (100) partagent 192.168.1.254. On débranche le câble de R1 : R3 devient actif et PC-A continue de pinguer Internet, sans changer sa passerelle. Source : ton TP 2.4.3.4, partie 2.", mots: D('fhrp', 'vip', 'hsrp', 'prio', 'tracert', 'arp'), learn: ['Une seule passerelle = un point de panne : vérifié avec tracert et un câble « débranché ».', 'HSRP : standby <groupe> ip, priority, preempt sur l\'interface côté LAN ; vérifier avec show standby (brief).', 'Les PC et les switchs utilisent l\'adresse virtuelle comme passerelle ; en cas de panne, le secours prend le relais tout seul.'] };
NOTIONS.glbp = { quoi: "GLBP fait comme HSRP (passerelle virtuelle de secours) mais fait aussi travailler tous les routeurs en même temps : il partage la charge.", sert: "Avec HSRP, le routeur de secours ne fait rien tant que tout va bien. Avec GLBP, R1 et R3 font passer chacun une partie du trafic, et l'un reprend la part de l'autre en cas de panne.", ex: "PC-A pingue Internet : arp -a montre la MAC 0007.b400.0101 (R1), puis au trafic suivant 0007.b400.0102 (R3). Source : ton TP 2.4.3.4, partie 3.", mots: D('glbp', 'avg', 'rr', 'vip', 'prio', 'arp'), learn: ['GLBP : glbp <groupe> ip, priority, preempt, load-balancing round-robin.', 'show glbp brief : l\'AVG (Fwd -) et un forwarder par routeur (0007.b400.01XX).', 'Partage de charge vu sur le PC avec arp -a et tracert ; en panne, l\'autre routeur reprend les deux forwarders.'] };
NOTIONS.eidepa = Object.assign({}, NOTIONS.eigrpdep, { quoi: "Un réseau EIGRP tiré au hasard, déjà configuré, avec 2 ou 3 pannes tirées au hasard elles aussi." });
/* ---------- Coach : explique en français pourquoi une commande échoue, et comment corriger ---------- */
const MODE_LIST = ['user', 'priv', 'conf', 'if', 'subif', 'swport', 'svi', 'ifr', 'line', 'router', 'ospf', 'eigrp', 'vlan', 'dhcp', 'acl'];
const promptOf = (d, m) => (MODES[m] || MODES.conf)[0].replace(/^(R1|S1)/, d.hostname);
function before(N, devId) { const d0 = N.devs[devId]; const d = (d0.kind === 'pc' && d0.remote && !d0.pend && N.devs[d0.remote]) || d0; return { id: d.id, mode: d.mode, cur: Array.isArray(d.cur) ? d.cur.slice() : d.cur, pend: !!d.pend, pc: d0.kind === 'pc' ? d0.id : null }; }
function whereValid(d, raw) { const out = []; for (const m of MODE_LIST) { if (m === d.mode) continue; const r = S.match({ mode: m, kind: d.kind }, raw); if (r && (!r.err || r.err === 'incomplete') && !r.empty) out.push(m); } return out; }
function ifName(d, n) { const p = S.parseIf(n); return p && (p.sub != null ? p.base + '.' + p.sub : p.base); }
function coach(N, b, raw, out, lab) {
  if (b.pend) return '';
  const d = N.devs[b.id], c = raw.trim().replace(/\s+/g, ' '), cl = c.toLowerCase(), T = [], o = String(out || '');
  if (!c) return '';
  const sp = lab && lab.eigrp ? lab.plan : null;
  if (d.kind === 'pc') {
    const pm = /^ping (\S+)$/.exec(cl);
    if (pm && /Délai d'attente/.test(o)) { const r = S.ping(N, d.id, pm[1]); T.push(r.why === 'noroute' && d.gw == null ? `${d.id} n'a pas de passerelle : il ne peut joindre que son propre réseau.` : `Le ping ne revient pas. Méthode : 1) la passerelle de ${d.id} (${d.gw != null ? S.n2ip(d.gw) : 'aucune'}) répond-elle ? (ping de la passerelle) ; 2) sur chaque routeur du chemin : show ip interface brief (interfaces up / up ?) ; 3) show ip route : la destination ${pm[1]} ET le réseau de ${d.id} (pour le retour) sont-ils connus ?` + (sp ? ' 4) show ip eigrp neighbors : tous les voisins sont-ils là ?' : '')); }
    else if (/^Syntaxe : netsh|Le paramètre est incorrect/.test(o)) T.push('Forme attendue : netsh interface ip set address "Ethernet" static <adresse du PC> <masque> <passerelle>. Garde l\'adresse et le masque actuels du PC (ipconfig les affiche) et change seulement la passerelle.');
    else if (/n'est pas reconnu/.test(o)) T.push('Sur le PC, seules les commandes Windows marchent (ipconfig, ping, curl, telnet, ssh). Les commandes Cisco se tapent sur le routeur ou le switch : clique sur lui dans la liste des appareils.');
    return T.join('\n\n');
  }
  const here = `${MODES[b.mode] ? MODES[b.mode][1] : b.mode} (invite ${promptOf(d, b.mode)})`;
  // 1. Messages d'erreur d'IOS
  if (/applies only to DCE/.test(o)) { const l = N.links.find(([a, ia, x, ib]) => (a === d.id && ia === b.cur) || (x === d.id && ib === b.cur)); const pr = l ? (l[0] === d.id ? [l[2], l[3]] : [l[0], l[1]]) : null;
    T.push(`« clock rate » se met seulement du côté DCE. ${SH(b.cur)} de ${d.hostname} est le bout DTE du câble : il reçoit l'horloge, il ne la donne pas.` + (pr ? ` L'horloge se règle sur ${N.devs[pr[0]].hostname}, interface ${SH(pr[1])}.` : '') + ` Vérifie avec show controllers ${SH(b.cur).toLowerCase()} (ici : do show controllers ${SH(b.cur).toLowerCase()}) : la ligne affiche « DTE ».`); }
  if (/Note du simulateur/.test(o)) { const m = /network (\S+) (\S+)/.exec(cl); const p = m ? S.plen(S.ip2n(m[2])) : -1; if (p >= 0) T.push(`Le masque générique d'un /${p} est ${w2s(p)}, pas ${m[2]}. ${wildTxt(p)}. Écris : network ${m[1]} ${w2s(p)}.`); }
  if (/% Invalid input/.test(o)) {
    const cidr = /(\d+\.\d+\.\d+\.\d+)\/(\d+)/.exec(c);
    if (cidr && +cidr[2] <= 32) T.push(`Cisco n'accepte pas la notation /${cidr[2]}. Écris l'adresse, un espace, puis le masque en décimal : ${cidr[1]} ${m2s(+cidr[2])}` + (/^network /.test(cl) && b.mode !== 'dhcp' ? ` — et pour EIGRP/OSPF, le masque générique : ${w2s(+cidr[2])}.` : '.'));
    else if (cl === 'enable' && b.mode === 'priv') T.push('Tu es déjà en mode privilégié : l\'invite se termine par #.');
    else if (/^clock rate \d+$/.test(cl)) T.push('Cette vitesse d\'horloge n\'existe pas sur ce routeur. Choisis une valeur de la liste affichée, par exemple 64000 ou 128000.');
    else { const w = whereValid(d, c);
      if (w.length) { const m = w.includes('priv') && ['conf', 'if', 'subif', 'swport', 'svi', 'ifr', 'line', 'router', 'ospf', 'eigrp', 'vlan', 'dhcp', 'acl'].includes(b.mode) ? 'priv' : d.kind === 'switch' && w.includes('svi') && !w.includes('swport') ? 'svi' : w[0]; const M = MODES[m] || MODES.conf;
        const mots = c.split(' '), k = mots.findIndex(x => /[\d./]/.test(x)), nom = mots.slice(0, Math.min(3, k > 0 ? k : mots.length)).join(' ');
        T.push(`« ${nom} » se tape en ${M[1].replace('mode de configuration', 'configuration')} (${promptOf(d, m)}). Tu es en ${(MODES[b.mode] ? MODES[b.mode][1] : b.mode).replace('mode de configuration', 'configuration')}.` + `\nPour y aller, ${M[2].replace(/R1|S1/g, d.hostname)}.` + (m === 'priv' && b.mode !== 'user' ? ` Ou, sans quitter la configuration : do ${c}` : '')); }
      else { const w0 = cl.split(' ')[0]; const known = MODE_LIST.some(m => (S.CMD[m] || []).some(x => x.p[0].startsWith(w0)));
        T.push(known ? `Le début de la commande est bon, mais le mot ou la valeur à l'endroit du ^ ne va pas. Tape la commande jusqu'avant le ^, un espace, puis ? : IOS affiche ce qu'il attend. Tu es en ${here}.` : `« ${c.split(' ')[0]} » n'est pas une commande Cisco (faute de frappe ?). Tu es en ${here} : tape ? pour voir les commandes possibles ici.`); }
    }
  }
  if (/% Incomplete command/.test(o)) T.push(/^router eigrp$/.test(cl) ? "Il manque le numéro d'AS : router eigrp suivi d'un nombre (le même sur tous les routeurs)." : /^ip address \S+$/.test(cl) ? 'Il manque le masque, écrit en décimal après l\'adresse (ex. 255.255.255.252 pour un /30).' : /^network$/.test(cl) ? "Il manque l'adresse du réseau (et, pour EIGRP, son masque générique)." : `Il manque la fin de la commande. Tape « ${c} ? » (avec un espace avant le ?) pour voir ce qui est attendu.`);
  if (/% Ambiguous command/.test(o)) T.push(`Abréviation trop courte : plusieurs commandes commencent pareil. Ajoute une ou deux lettres au mot abrégé (ex. « sh » au lieu de « s »), ou utilise Tab pour compléter.`);
  const bm = /% Bad mask \/(\d+) for address (\S+)/.exec(o);
  if (bm) { const p = +bm[1], a = S.ip2n(bm[2]), n = S.netOf(a, S.pmask(p)), bc = (n | (~S.pmask(p) >>> 0)) >>> 0; T.push(`Avec /${p}, ${bm[2]} est ${a === n ? "l'adresse du réseau" : "l'adresse de diffusion (broadcast)"} : elle ne peut pas être donnée à une interface. ${netTxt(bm[2], p)}. Adresses utilisables : ${S.n2ip(n + 1)} à ${S.n2ip(bc - 1)}.`); }
  else if (/% Bad mask 0x/.test(o)) T.push('Ce masque n\'est pas valide : les bits à 1 doivent être tous à gauche. Valeurs possibles d\'un octet : 0, 128, 192, 224, 240, 248, 252, 254, 255 (ex. /26 = 255.255.255.192).');
  const ov = /overlaps with (\S+)/.exec(o); if (ov) T.push(`Ce réseau est déjà utilisé par ${SH(ov[1])} sur ce routeur. Deux interfaces d'un même routeur doivent être dans des réseaux différents : vérifie l'adresse et le masque dans le plan.`);
  if (/qu'un seul processus EIGRP/.test(o)) T.push(`Un routeur n'utilise qu'un seul numéro d'AS EIGRP, le même que ses voisins. Si tu t'es trompé de numéro, supprime l'ancien processus (no router eigrp ${d.eigrp ? d.eigrp.as : '…'}) puis recrée le bon, avec ses lignes network.`);
  if (/not within a subnet on this interface|is not in the subnet of interface/.test(o)) { const i = d.ifs[b.cur]; T.push(`L'adresse virtuelle doit être dans le même réseau que l'interface${i && i.ip != null ? ` (${SH(b.cur)} = ${S.n2ip(i.ip)}/${S.plen(i.mask)}, réseau ${S.n2ip(S.netOf(i.ip, i.mask))})` : ''} : c'est la passerelle des PC de ce réseau. Choisis une adresse libre de ce réseau, la même sur tous les routeurs du groupe (dans ton TP : 192.168.1.254).`); }
  if (/is the interface address/.test(o)) T.push('L\'adresse virtuelle doit être différente de l\'adresse réelle de l\'interface : c\'est une adresse partagée par le groupe, qui passe d\'un routeur à l\'autre.');
  if (/configure d'abord l'adresse IP de l'interface/.test(o)) T.push('HSRP et GLBP fonctionnent sur une interface qui a déjà son adresse : tape d\'abord ip address <adresse> <masque> sur cette interface.');
  if (/Login disabled on line/.test(o)) T.push('Le mot de passe de la ligne n\'est pas encore défini : tape d\'abord password <mot de passe>, puis login. Sans mot de passe, login bloque la ligne.');
  if (/Inconsistent address and mask/.test(o)) T.push('Dans ip route, la 1re adresse doit être celle du RÉSEAU de destination (tous les bits d\'hôte à 0), par exemple 192.168.2.0 et non 192.168.2.1 pour un /24.');
  // 2. Commandes acceptées mais qui ne donneront pas le résultat attendu
  const err = /^\s*(\^|%(?!LINK|LINEPROTO|DUAL|SSH|OSPF)|This command|Command rejected)/m.test(o);
  if (!err) {
    const ln = b.mode === 'line' && d.mode !== 'line' && d[b.cur] ? d[b.cur] : null;
    if (ln && ln.pw && !ln.login) T.push(`login oublié : sur la ligne ${b.cur === 'con' ? 'console' : 'vty'}, le mot de passe « ${ln.pw} » est défini mais ne sera jamais demandé. Retourne dans ${b.cur === 'con' ? 'line console 0' : 'line vty 0 ' + (d.vty.last != null ? d.vty.last : 4)} et tape login.`);
    if (['if', 'subif', 'svi'].includes(b.mode) && typeof b.cur === 'string' && (d.cur !== b.cur || !['if', 'subif', 'svi'].includes(d.mode))) { const i = d.ifs[b.cur];
      if (i && i.ip != null && i.shut && !b.cur.startsWith('Loopback')) T.push(`${SH(b.cur)} a une adresse mais est toujours éteinte (administratively down) : retourne dans interface ${SH(b.cur).toLowerCase()} et tape no shutdown.`);
      if (i && b.cur.startsWith('Serial') && S.isDce(N, d.id, b.cur) === true && !i.clock && !i.shut) T.push(`${SH(b.cur)} est le bout DCE du câble série : sans clock rate, la ligne restera « up / down ». Retourne dans l'interface et tape clock rate ${sp ? sp.clock : 128000}.`); }
    const ia = /^ip add(?:ress)? (\S+) (\S+)$/.exec(cl);
    if (ia && sp && typeof d.cur === 'string') { const x = eiIfs(sp, d.id).find(i => i.ifn === d.cur); if (x && (x.ip !== ia[1] || m2s(x.p) !== ia[2])) T.push(`D'après le plan, ${SH(d.cur)} de ${d.id} doit avoir ${x.ip} / ${x.p} (masque ${m2s(x.p)}). Tu as tapé ${ia[1]} ${ia[2]}. Retape ip address ${x.ip} ${m2s(x.p)} : la nouvelle adresse remplace l'ancienne.`); else if (!x && sp.routers.includes(d.id)) T.push(`Le plan ne prévoit pas d'adresse sur ${SH(d.cur)} de ${d.id} : regarde le schéma, tu t'es peut-être trompé d'interface.`); }
    const re = /^router eigrp (\d+)$/.exec(cl);
    if (re) { const as = +re[1], other = Object.values(N.devs).find(x => x.kind === 'router' && x.eigrp && x.id !== d.id && x.eigrp.as !== as); const want = sp ? sp.as : other ? other.eigrp.as : null;
      if (want != null && want !== as) T.push(`Attention : ${sp ? 'le plan prévoit' : 'les autres routeurs utilisent'} l'AS ${want}. Deux routeurs EIGRP ne deviennent voisins que si leurs numéros d'AS sont identiques. Corrige : exit, no router eigrp ${as}, puis router eigrp ${want}.`); }
    const nw = /^network (\S+)(?: (\S+))?$/.exec(cl);
    if (nw && d.mode === 'eigrp' && d.eigrp) { const a = S.ip2n(nw[1]); let w = nw[2] ? S.ip2n(nw[2]) : null; if (w != null && !S.isWild(w)) w = (~w) >>> 0;
      const cls = w == null ? (S.ip2n(nw[1]) >>> 24 < 128 ? 8 : S.ip2n(nw[1]) >>> 24 < 192 ? 16 : 24) : null; if (w == null) w = (~S.pmask(cls)) >>> 0;
      const ifs = Object.entries(d.ifs).filter(([, i]) => i.ip != null), hit = ifs.filter(([, i]) => ((i.ip & ~w) >>> 0) === ((a & ~w) >>> 0));
      const lineOf = ([n, i]) => { const p = S.plen(i.mask); return `${SH(n)} ${S.n2ip(i.ip)}/${p} → network ${S.n2ip(S.netOf(i.ip, i.mask))} ${w2s(p)}`; };
      if (!hit.length) T.push(`Aucune interface de ${d.hostname} n'a son adresse dans ce réseau : cette ligne n'active EIGRP nulle part. Pour chaque interface, l'adresse du réseau et le masque générique :\n` + ifs.map(lineOf).join('\n'));
      else if (sp) for (const [n, i] of hit) { const p = S.plen(i.mask); if (w !== ((~i.mask) >>> 0)) { T.push(`Accepté : ${SH(n)} (${S.n2ip(i.ip)}/${p}) participe à EIGRP. Mais ${nw[2] ? 'ce masque générique couvre plus large que' : 'sans masque générique, la ligne prend tout le réseau de classe, plus large que'} le /${p} de l'interface. Le lab attend la ligne exacte : network ${S.n2ip(S.netOf(i.ip, i.mask))} ${w2s(p)} (${wildTxt(p)}).`); break; } }
    }
    const pi = /^passive-interface (\S+)$/.exec(cl);
    if (pi && ['eigrp', 'ospf', 'router'].includes(d.mode)) { const n = ifName(d, pi[1]); const l = n && N.links.find(([a, ia, x, ib]) => (a === d.id && ia === n) || (x === d.id && ib === n)); const peer = l && (l[0] === d.id ? l[2] : l[0]); const pd = peer && N.devs[peer];
      const viaSw = pd && pd.kind === 'switch' && N.links.some(([a, , x]) => (a === peer || x === peer) && [a, x].some(z => z !== d.id && N.devs[z].kind === 'router'));
      if (pd && (pd.kind === 'router' || viaSw)) T.push(`Attention : ${SH(n)} mène à un autre routeur. Sur une interface passive, plus aucun Hello n'est envoyé : ce voisin va disparaître. passive-interface se met seulement côté PC. Pour annuler : no passive-interface ${pi[1]}.`); }
    const ir = /^ip route (\S+) (\S+) (\d+\.\d+\.\d+\.\d+)$/.exec(cl);
    if (ir && d.mode === 'conf') { const nh = S.ip2n(ir[3]); if (!Object.values(d.ifs).some(i => i.ip != null && S.netOf(i.ip, i.mask) === S.netOf(nh, i.mask))) T.push(`Le routeur suivant ${ir[3]} n'est dans aucun réseau directement connecté à ${d.hostname} : la route n'apparaîtra pas dans la table. Le « next hop » doit être l'adresse du voisin, sur un lien direct (vérifie avec show ip interface brief).`); }
    const pg = /^ping (\S+)$/.exec(cl);
    if (pg && /\.\.\.\.\./.test(o)) { const r = S.ping(N, d.id, pg[1]); T.push(r.why === 'noroute' ? `${d.hostname} n'a aucune route vers ${pg[1]} : regarde show ip route. Il manque un réseau connecté, une route statique, ou une route ${sp ? 'EIGRP (voisins ? lignes network ?)' : 'dynamique'}.` : `Le paquet part mais ne revient pas. Méthode : sur chaque routeur du chemin, show ip interface brief (up / up ?), puis show ip route (la destination ET le réseau de retour sont-ils connus ?)` + (sp ? ', puis show ip eigrp neighbors.' : '.')); }
  }
  return [...new Set(T)].join('\n\n');
}

/* ---------- HSRP et GLBP : parties 2 et 3 du TP 2.4.3.4 (même réseau, EIGRP déjà configuré) ---------- */
const TPN = '209.165.200.225', VIP = '192.168.1.254', vR3 = ip('192.168.1.3');
const stick = (N, k, f) => { N.flags = N.flags || {}; if (N.flags[k]) return true; if (f(N)) { N.flags[k] = true; return true; } return false; };
const f05 = N => !!I(N, 'S1', 'FastEthernet0/5').shut;
const fhAct = (N, proto) => { const g = S.build(N).fhrp.find(x => x.proto === proto); return g ? g.active : null; };
const fh = (N, r, proto) => ((I(N, r, 'GigabitEthernet0/1')[proto] || {})[1]) || {};
const gwOk = (N, id) => id.startsWith('PC') ? dv(N, id).gw === ip(VIP) : dv(N, id).gw === ip(VIP);
function tpNet(gw254) { const sp = JSON.parse(JSON.stringify(EI_FIX[1])); sp.pre = true; sp.full = true; const N = eiNet(sp);
  if (gw254) { for (const pc of ['PC-A', 'PC-C']) dv(N, pc).gw = ip(VIP); for (const w of ['S1', 'S3']) S.preset(N, w, ['conf t', 'ip default-gateway ' + VIP, 'end']); }
  delete N.params; return N; }
const W2 = c => ['enable', 'conf t', ...c.split(';'), 'end'];
const tpTopo = () => eiTopo(EI_FIX[1]) + '\n   EIGRP (AS 1), la route par défaut de R2 et sa redistribution sont déjà configurés (partie 1 du TP).';
const HSRP_T = [
  ['Repère le chemin vers Internet : tracert 209.165.200.225 depuis PC-A, puis depuis PC-C.', `Sur PC-A : tracert ${TPN}\nSur PC-C : tracert ${TPN}\nPC-A passe par R1 (192.168.1.1), PC-C par R3 (192.168.1.3) : chacun n'a qu'une passerelle.`,
    N => dv(N, 'PC-A').seen['tracert ' + TPN] !== undefined && dv(N, 'PC-C').seen['tracert ' + TPN] !== undefined,
    'tracert (trace route) affiche chaque routeur traversé jusqu\'à la destination. Le 1er saut est toujours la passerelle par défaut du PC. Commande Windows, sur le PC.',
    [['PC-A', ['tracert ' + TPN]], ['PC-C', ['tracert ' + TPN]]]],
  ['Sans redondance : sur S1, éteins le port F0/5 (le câble vers R1 « débranché »), pingue 209.165.200.225 depuis PC-A (échec), puis rallume F0/5.', `Sur S1 :\nenable\nconf t\ninterface f0/5\nshutdown\nSur PC-A : ping ${TPN}   → Délai d'attente dépassé\nSur S1 : no shutdown   (toujours dans interface f0/5)\n\nPourquoi : PC-A envoie tout à sa passerelle 192.168.1.1 (R1). R1 n'est plus joignable, donc PC-A ne sort plus, alors que R3 est là, sur le même réseau.`,
    N => stick(N, 'h2', n => f05(n) && !!dv(n, 'PC-A').seen['pingKO ' + TPN]) && !f05(N),
    'Débrancher un câble se simule en éteignant le port du switch (dans le mode interface du port). Un PC n\'a qu\'une passerelle : si elle tombe, il ne sort plus du réseau.',
    [['S1', W2('interface f0/5;shutdown')], ['PC-A', ['ping ' + TPN]], ['S1', W2('interface f0/5;no shutdown')]]],
  ['Sur R1 (interface G0/1) : HSRP groupe 1, adresse virtuelle 192.168.1.254, priorité 150, preempt.', `interface g0/1\nstandby 1 ip ${VIP}\nstandby 1 priority 150\nstandby 1 preempt\n\n• standby 1 ip : crée le groupe HSRP 1 et son adresse IP virtuelle, la future passerelle des PC.\n• priority 150 : plus haute que la valeur par défaut (100) → R1 sera le routeur actif.\n• preempt : si R1 revient après une panne, il reprend la place de routeur actif.`,
    N => fh(N, 'R1', 'hsrp').ip === ip(VIP) && fh(N, 'R1', 'hsrp').prio === 150 && fh(N, 'R1', 'hsrp').pre,
    'HSRP se configure sur l\'interface côté PC (ici G0/1), avec le mot-clé standby suivi du numéro de groupe : d\'abord l\'adresse virtuelle, puis la priorité, puis la reprise (preempt).',
    [['R1', W2(`interface g0/1;standby 1 ip ${VIP};standby 1 priority 150;standby 1 preempt`)]]],
  ['Sur R3 (interface G0/1) : HSRP groupe 1, même adresse virtuelle 192.168.1.254 (priorité par défaut).', `interface g0/1\nstandby 1 ip ${VIP}\n\nMême numéro de groupe et même adresse virtuelle que R1 : R3 devient le routeur de secours (Standby), priorité 100.`,
    N => fh(N, 'R3', 'hsrp').ip === ip(VIP),
    'Les deux routeurs d\'un groupe HSRP partagent le même numéro de groupe et la même adresse virtuelle. Sans priorité configurée, c\'est 100.',
    [['R3', W2(`interface g0/1;standby 1 ip ${VIP}`)]]],
  ['Vérifie sur R1 et sur R3 avec show standby, puis show standby brief : R1 est Active, R3 Standby.', 'show standby\nshow standby brief   (en mode privilégié, sur R1 puis sur R3)\nÀ lire : State is Active/Standby, Virtual IP address 192.168.1.254, adresse MAC virtuelle 0000.0c07.ac01 (ac + numéro de groupe en hexadécimal), Hello 3 s, hold 10 s.',
    N => ['R1', 'R3'].every(r => dv(N, r).seen['show standby'] || dv(N, r).seen['show standby brief']) && fhAct(N, 'hsrp') === 'R1',
    'La commande d\'affichage de HSRP reprend le mot-clé standby, en mode privilégié. La version brief tient sur une ligne par groupe.',
    [['R1', ['show standby', 'show standby brief']], ['R3', ['show standby', 'show standby brief']]]],
  ['Mets l\'adresse virtuelle 192.168.1.254 comme passerelle sur PC-A, PC-C, S1 et S3.', `Sur PC-A : netsh interface ip set address "Ethernet" static 192.168.1.31 255.255.255.0 ${VIP}\nSur PC-C : netsh interface ip set address "Ethernet" static 192.168.1.33 255.255.255.0 ${VIP}\nSur S1 et sur S3 : conf t puis ip default-gateway ${VIP}\n\nLes PC et les switchs ne parlent plus à R1 ou R3 directement mais à l'adresse virtuelle, tenue par le routeur actif.`,
    N => ['PC-A', 'PC-C', 'S1', 'S3'].every(x => gwOk(N, x)),
    'Sur un PC Windows, on change la passerelle dans les paramètres de la carte réseau (ici en ligne de commande avec netsh : même adresse, même masque, nouvelle passerelle). Sur un switch, c\'est la passerelle par défaut, en configuration globale.',
    [['PC-A', [`netsh interface ip set address "Ethernet" static 192.168.1.31 255.255.255.0 ${VIP}`]], ['PC-C', [`netsh interface ip set address "Ethernet" static 192.168.1.33 255.255.255.0 ${VIP}`]], ['S1', W2('ip default-gateway ' + VIP)], ['S3', W2('ip default-gateway ' + VIP)]]],
  ['Depuis PC-A et PC-C, pingue 209.165.200.225 : ça passe par l\'adresse virtuelle.', `Sur PC-A : ping ${TPN}\nSur PC-C : ping ${TPN}\nPuis arp -a : l'adresse 192.168.1.254 correspond à la MAC virtuelle 00-00-0c-07-ac-01.`,
    N => ['PC-A', 'PC-C'].every(x => dv(N, x).seen['ping ' + TPN + ' gw ' + VIP] === true),
    'Le ping sort par la passerelle du PC, qui est maintenant l\'adresse virtuelle. arp -a montre quelle adresse MAC répond pour elle.',
    [['PC-A', ['ping ' + TPN, 'arp -a']], ['PC-C', ['ping ' + TPN]]]],
  ['Avec HSRP : éteins de nouveau S1 F0/5, pingue 209.165.200.225 depuis PC-A (ça marche, par R3), puis show standby brief sur R3 (Active).', `Sur S1 : interface f0/5 puis shutdown\nSur PC-A : ping ${TPN}   → réponses\n(tracert ${TPN} montre que le 1er saut est maintenant 192.168.1.3)\nSur R3 : show standby brief   → State Active\n\nR3 n'entend plus les Hello de R1 : au bout du hold time (10 s en vrai, tout de suite ici), il devient actif et répond pour 192.168.1.254. Le PC n'a rien eu à changer.`,
    N => stick(N, 'h8', n => f05(n) && dv(n, 'PC-A').seen['ping ' + TPN] === true && dv(n, 'PC-A').seen['via ' + TPN] === vR3 && fhAct(n, 'hsrp') === 'R3') && !!dv(N, 'R3').seen['show standby brief'],
    'Même panne que tout à l\'heure. Cette fois, le routeur de secours prend l\'adresse virtuelle : le PC continue d\'envoyer à la même passerelle sans rien savoir.',
    [['S1', W2('interface f0/5;shutdown')], ['PC-A', ['ping ' + TPN, 'tracert ' + TPN]], ['R3', ['show standby brief']]]],
  ['Rallume S1 F0/5 et vérifie sur R1 qu\'il redevient Active (grâce à preempt).', 'Sur S1 : interface f0/5 puis no shutdown\nSur R1 : show standby brief   → Active, la lettre P indique preempt.\nSans preempt, R3 resterait actif même quand R1 revient.',
    N => !f05(N) && fhAct(N, 'hsrp') === 'R1' && !!dv(N, 'R1').seen['show standby brief'],
    'preempt permet au routeur de plus haute priorité de reprendre sa place quand il revient. Vérifie l\'état sur R1 avec la version courte de l\'affichage HSRP.',
    [['S1', W2('interface f0/5;no shutdown')], ['R1', ['show standby brief']]]],
  ['Sauvegarde R1, R3, S1 et S3.', 'copy run start  (sur R1, R3, S1 et S3, en mode privilégié, puis Entrée)', N => allSaved(N, ['R1', 'R3', 'S1', 'S3']), 'La configuration en cours est perdue au redémarrage si on ne la copie pas dans la configuration de démarrage.', ['R1', 'R3', 'S1', 'S3'].map(x => [x, ['enable', 'copy running-config startup-config', '']])],
];
const GLBP_T = [
  ['Sur R1 (G0/1) : GLBP groupe 1, adresse virtuelle 192.168.1.254, preempt, priorité 150, partage de charge round-robin.', `interface g0/1\nglbp 1 ip ${VIP}\nglbp 1 preempt\nglbp 1 priority 150\nglbp 1 load-balancing round-robin\n\n• glbp 1 ip : groupe GLBP 1 et son adresse virtuelle.\n• priority 150 + preempt : R1 sera l'AVG (le chef du groupe, qui répond aux demandes ARP).\n• round-robin : l'AVG donne à tour de rôle l'adresse MAC de chaque routeur → la charge est partagée.`,
    N => { const c = fh(N, 'R1', 'glbp'); return c.ip === ip(VIP) && c.prio === 150 && c.pre && c.lb === 'round-robin'; },
    'GLBP se configure comme HSRP, sur l\'interface côté PC, mais avec le mot-clé glbp. Il faut l\'adresse virtuelle, la reprise, la priorité et la méthode de partage de charge (à tour de rôle).',
    [['R1', W2(`interface g0/1;glbp 1 ip ${VIP};glbp 1 preempt;glbp 1 priority 150;glbp 1 load-balancing round-robin`)]]],
  ['Sur R3 (G0/1) : GLBP groupe 1, adresse 192.168.1.254, round-robin.', `interface g0/1\nglbp 1 ip ${VIP}\nglbp 1 load-balancing round-robin`,
    N => fh(N, 'R3', 'glbp').ip === ip(VIP) && fh(N, 'R3', 'glbp').lb === 'round-robin',
    'Même groupe, même adresse virtuelle, même méthode de partage que sur R1.',
    [['R3', W2(`interface g0/1;glbp 1 ip ${VIP};glbp 1 load-balancing round-robin`)]]],
  ['Vérifie sur R1 et R3 avec show glbp brief : R1 est l\'AVG (Active), et chaque routeur est Active pour son forwarder.', 'show glbp brief   (sur R1 puis sur R3)\nLigne « Fwd - » : l\'AVG (R1 Active, R3 Standby).\nLignes Fwd 1 et Fwd 2 : les deux adresses MAC virtuelles 0007.b400.0101 (R1) et 0007.b400.0102 (R3) ; chaque routeur est Active pour la sienne, Listen pour l\'autre.',
    N => ['R1', 'R3'].every(r => dv(N, r).seen['show glbp brief']) && fhAct(N, 'glbp') === 'R1',
    'Comme pour HSRP, l\'affichage reprend le mot-clé du protocole, en mode privilégié, en version courte.',
    [['R1', ['show glbp brief']], ['R3', ['show glbp brief']]]],
  ['Depuis PC-A : ping 209.165.200.225, puis arp -a. Note l\'adresse MAC de 192.168.1.254.', `Sur PC-A : ping ${TPN}\narp -a   → 192.168.1.254 = 00-07-b4-00-01-01 ou 00-07-b4-00-01-02`,
    N => (dv(N, 'PC-A').arpLog || []).some(x => x.startsWith(VIP + '=0007.b400.01')),
    'arp -a affiche la table ARP du PC : adresse IP → adresse MAC. Avec GLBP, la MAC de la passerelle virtuelle est celle d\'un des forwarders.',
    [['PC-A', ['ping ' + TPN, 'arp -a']]]],
  ['Génère encore du trafic (ping) puis refais arp -a : l\'adresse MAC de 192.168.1.254 a changé. tracert montre l\'autre routeur.', `ping ${TPN}\narp -a   → l'autre adresse MAC\ntracert ${TPN}   → 1er saut 192.168.1.1 ou 192.168.1.3 selon la MAC\n\nRound-robin : l'AVG répond à chaque demande ARP avec la MAC suivante. R1 et R3 font passer du trafic tous les deux, aucun ne reste inactif (avec HSRP, R3 attendait sans rien faire).`,
    N => new Set((dv(N, 'PC-A').arpLog || []).filter(x => x.startsWith(VIP + '=')).map(x => x.split('=')[1])).size >= 2,
    'Le simulateur considère qu\'à chaque nouveau ping le PC redemande l\'adresse MAC (sur un vrai PC, l\'entrée ARP expire au bout de quelques minutes). Compare les deux arp -a.',
    [['PC-A', ['ping ' + TPN, 'arp -a', 'tracert ' + TPN]]]],
  ['Panne : éteins S1 F0/5, pingue 209.165.200.225 depuis PC-A (ça passe par R3), puis show glbp brief sur R3.', `Sur S1 : interface f0/5 puis shutdown\nSur PC-A : ping ${TPN}   → réponses (via R3)\nSur R3 : show glbp brief   → R3 devient AVG (Active) et prend aussi le forwarder 1 : les deux MAC sont Active sur R3.`,
    N => stick(N, 'g6', n => f05(n) && dv(n, 'PC-A').seen['ping ' + TPN] === true && dv(n, 'PC-A').seen['via ' + TPN] === vR3) && !!dv(N, 'R3').seen['show glbp brief'],
    'Quand un routeur tombe, l\'autre reprend son adresse MAC virtuelle : les PC qui l\'utilisaient continuent sans rien changer.',
    [['S1', W2('interface f0/5;shutdown')], ['PC-A', ['ping ' + TPN]], ['R3', ['show glbp brief']]]],
  ['Rallume S1 F0/5 et vérifie sur R1 : il redevient AVG (preempt).', 'Sur S1 : interface f0/5 puis no shutdown\nSur R1 : show glbp brief   → Active',
    N => !f05(N) && fhAct(N, 'glbp') === 'R1' && !!dv(N, 'R1').seen['show glbp brief'], 'Même principe que pour HSRP : preempt rend la main au routeur de plus haute priorité.',
    [['S1', W2('interface f0/5;no shutdown')], ['R1', ['show glbp brief']]]],
  ['Sauvegarde R1 et R3.', 'copy run start  (sur R1 et R3)', N => allSaved(N, ['R1', 'R3']), 'Copie la configuration en cours dans la configuration de démarrage, sur chaque routeur.', ['R1', 'R3'].map(x => [x, ['enable', 'copy running-config startup-config', '']])],
];
for (const T of [HSRP_T, GLBP_T]) { const last = T[T.length - 1], ok0 = last[2], prev = T.slice(0, -1); last[2] = N => ok0(N) && prev.every(t => { try { return !!t[2](N); } catch (e) { return false; } }); }

/* ---------- Défi du jour : un mini-labo chronométré, vide au départ, différent chaque jour ----------
   Les indices restent cachés pendant la première moitié du temps (voir l'interface : lab.chrono). */
const dayIdx = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const ospf3 = () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.R('R3'), S.R('FAI'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254'), S.newPC('PC3', '192.168.3.1', '255.255.255.0', '192.168.3.254')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 's0/0/0', 'R3', 's0/0/0'], ['PC3', '', 'R3', 'g0/0'], ['R3', 'g0/1', 'FAI', 'g0/1']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.1 255.255.255.252', 'no shut', 'end']);
  S.preset(N, 'R2', ['conf t', 'hostname R2', 'int g0/1', 'ip address 10.0.0.2 255.255.255.252', 'no shut', 'int s0/0/0', 'ip address 10.0.0.5 255.255.255.252', 'clock rate 64000', 'no shut', 'int g0/0', 'ip address 192.168.2.254 255.255.255.0', 'no shut', 'end']);
  S.preset(N, 'R3', ['conf t', 'hostname R3', 'int s0/0/0', 'ip address 10.0.0.6 255.255.255.252', 'no shut', 'int g0/0', 'ip address 192.168.3.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 203.0.113.2 255.255.255.252', 'no shut', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'end']);
  S.preset(N, 'FAI', ['conf t', 'hostname FAI', 'int g0/1', 'ip address 203.0.113.1 255.255.255.252', 'no shut', 'int loopback0', 'ip address 8.8.8.8 255.255.255.255', 'exit', 'ip route 192.168.0.0 255.255.0.0 203.0.113.2', 'ip route 10.0.0.0 255.0.0.0 203.0.113.2', 'end']); return N; };
const DEFIS = [
 { id: 'vt', titre: '2 VLAN et un trunk', min: 10,
   intro: "Deux switchs neufs. La Compta (VLAN 10) et les RH (VLAN 20) sont réparties sur les deux : fais-les communiquer chacun dans son VLAN.",
   topo: '   PC1 V10 192.168.10.1 ─ Fa0/1 [ SW1 ] G0/1 ═══ G0/1 [ SW2 ] Fa0/1 ─ PC3 V10 192.168.10.3\n   PC2 V20 192.168.20.1 ─ Fa0/2                       Fa0/2 ─ PC4 V20 192.168.20.3',
   devs: ['SW1', 'SW2', 'PC1', 'PC2', 'PC3', 'PC4'],
   make: () => { const N = S.mkNet([S.SW('SW1'), S.SW('SW2'), S.newPC('PC1', '192.168.10.1', '255.255.255.0'), S.newPC('PC2', '192.168.20.1', '255.255.255.0'), S.newPC('PC3', '192.168.10.3', '255.255.255.0'), S.newPC('PC4', '192.168.20.3', '255.255.255.0')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['PC3', '', 'SW2', 'f0/1'], ['PC4', '', 'SW2', 'f0/2'], ['SW1', 'g0/1', 'SW2', 'g0/1']]); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); S.preset(N, 'SW2', ['conf t', 'hostname SW2', 'end']); return N; },
   tasks: [
    ['Sur SW1 et SW2 : crée le VLAN 10 (COMPTA) et le VLAN 20 (RH).', 'Sur chaque switch : vlan 10\nname COMPTA\nvlan 20\nname RH', N => ['SW1', 'SW2'].every(s => dv(N, s).vlans[10] && dv(N, s).vlans[20])],
    ['Sur les deux switchs : Fa0/1 en accès VLAN 10, Fa0/2 en accès VLAN 20.', 'interface f0/1\nswitchport mode access\nswitchport access vlan 10\ninterface f0/2\nswitchport mode access\nswitchport access vlan 20', N => ['SW1', 'SW2'].every(s => access(N, s, 'FastEthernet0/1', 10) && access(N, s, 'FastEthernet0/2', 20))],
    ['Relie les switchs par un trunk sur G0/1.', 'Sur SW1 et SW2 : interface g0/1\nswitchport mode trunk', N => trunk(N, 'SW1', 'GigabitEthernet0/1') && trunk(N, 'SW2', 'GigabitEthernet0/1')],
    ['Vérifie : PC1 joint PC3, et PC2 joint PC4.', 'Sur PC1 : ping 192.168.10.3\nSur PC2 : ping 192.168.20.3', N => dv(N, 'PC1').seen['ping 192.168.10.3'] === true && dv(N, 'PC2').seen['ping 192.168.20.3'] === true],
   ] },
 { id: 'roas', titre: 'Routage inter-VLAN (router-on-a-stick)', min: 12,
   intro: "Un switch et un routeur neufs. PC1 (VLAN 10) et PC2 (VLAN 20) doivent se joindre en passant par R1, avec un seul câble.",
   topo: '   PC1 V10 192.168.10.1 ─ Fa0/1 ┐\n                               ├ [ SW1 ] G0/1 ═══ G0/0 [ R1 ]\n   PC2 V20 192.168.20.1 ─ Fa0/2 ┘          passerelles : 192.168.10.254 et 192.168.20.254',
   devs: ['SW1', 'R1', 'PC1', 'PC2'],
   make: () => { const N = S.mkNet([S.SW('SW1'), S.R('R1'), S.newPC('PC1', '192.168.10.1', '255.255.255.0', '192.168.10.254'), S.newPC('PC2', '192.168.20.1', '255.255.255.0', '192.168.20.254')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']]); S.preset(N, 'R1', ['conf t', 'hostname R1', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
   tasks: [
    ['Sur SW1 : VLAN 10 et 20, Fa0/1 dans le 10, Fa0/2 dans le 20.', 'vlan 10\nvlan 20\ninterface f0/1\nswitchport mode access\nswitchport access vlan 10\ninterface f0/2\nswitchport mode access\nswitchport access vlan 20', N => access(N, 'SW1', 'FastEthernet0/1', 10) && access(N, 'SW1', 'FastEthernet0/2', 20)],
    ['Sur SW1 : G0/1 (vers R1) en trunk.', 'interface g0/1\nswitchport mode trunk', N => trunk(N, 'SW1', 'GigabitEthernet0/1')],
    ['Sur R1 : allume G0/0, puis une sous-interface par VLAN avec la bonne passerelle.', 'interface g0/0\nno shutdown\ninterface g0/0.10\nencapsulation dot1q 10\nip address 192.168.10.254 255.255.255.0\ninterface g0/0.20\nencapsulation dot1q 20\nip address 192.168.20.254 255.255.255.0', N => !I(N, 'R1', 'GigabitEthernet0/0').shut && I(N, 'R1', 'GigabitEthernet0/0.10').encap === 10 && hasIp(N, 'R1', 'GigabitEthernet0/0.10', '192.168.10.254', '255.255.255.0') && I(N, 'R1', 'GigabitEthernet0/0.20').encap === 20 && hasIp(N, 'R1', 'GigabitEthernet0/0.20', '192.168.20.254', '255.255.255.0')],
    ['Vérifie : PC1 joint PC2.', 'Sur PC1 : ping 192.168.20.1', N => dv(N, 'PC1').seen['ping 192.168.20.1'] === true],
   ] },
 { id: 'stat', titre: 'Routage statique entre deux routeurs', min: 10,
   intro: "Deux routeurs neufs relient deux réseaux. Adresse les interfaces et ajoute les routes pour que PC1 joigne PC2.",
   topo: '   PC1 192.168.1.1 ── G0/0 [ R1 ] G0/1 ──── 10.0.0.0/8 ──── G0/1 [ R2 ] G0/0 ── PC2 192.168.2.1\n                       .254        .1                       .2          .254',
   devs: ['R1', 'R2', 'PC1', 'PC2'],
   make: () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.2.1', '255.255.255.0', '192.168.2.254')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['PC2', '', 'R2', 'g0/0']]); S.preset(N, 'R1', ['conf t', 'hostname R1', 'end']); S.preset(N, 'R2', ['conf t', 'hostname R2', 'end']); return N; },
   tasks: [
    ['R1 : G0/0 en 192.168.1.254/24 et G0/1 en 10.0.0.1/8, allumées.', 'interface g0/0\nip address 192.168.1.254 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.0.1 255.0.0.0\nno shutdown', N => hasIp(N, 'R1', 'GigabitEthernet0/0', '192.168.1.254', '255.255.255.0') && hasIp(N, 'R1', 'GigabitEthernet0/1', '10.0.0.1', '255.0.0.0') && !I(N, 'R1', 'GigabitEthernet0/0').shut && !I(N, 'R1', 'GigabitEthernet0/1').shut],
    ['R2 : G0/0 en 192.168.2.254/24 et G0/1 en 10.0.0.2/8, allumées.', 'interface g0/0\nip address 192.168.2.254 255.255.255.0\nno shutdown\ninterface g0/1\nip address 10.0.0.2 255.0.0.0\nno shutdown', N => hasIp(N, 'R2', 'GigabitEthernet0/0', '192.168.2.254', '255.255.255.0') && hasIp(N, 'R2', 'GigabitEthernet0/1', '10.0.0.2', '255.0.0.0') && !I(N, 'R2', 'GigabitEthernet0/0').shut && !I(N, 'R2', 'GigabitEthernet0/1').shut],
    ['Une route statique sur chaque routeur, vers le réseau d\'en face.', 'Sur R1 : ip route 192.168.2.0 255.255.255.0 10.0.0.2\nSur R2 : ip route 192.168.1.0 255.255.255.0 10.0.0.1', N => dv(N, 'R1').routes.some(r => r.net === ip('192.168.2.0')) && dv(N, 'R2').routes.some(r => r.net === ip('192.168.1.0'))],
    ['Vérifie : PC1 joint PC2.', 'Sur PC1 : ping 192.168.2.1', N => dv(N, 'PC1').seen['ping 192.168.2.1'] === true],
   ] },
 { id: 'ospf', titre: 'OSPF sur trois routeurs', min: 10,
   intro: "Les adresses sont prêtes, aucun routage. Mets OSPF (zone 0) sur les trois routeurs et donne Internet à tout le monde.",
   topo: '   PC1 192.168.1.1 ─ [R1] ── 10.0.0.0/30 ── [R2] ── 10.0.0.4/30 ── [R3] ── 203.0.113.0/30 ── [FAI] Lo0 8.8.8.8\n              G0/0 .254  G0/1 .1          .2 G0/1  S0/0/0 .5    .6 S0/0/0  G0/1 .2           .1\n                                   R2 G0/0 : 192.168.2.254/24       R3 G0/0 : 192.168.3.254/24 ─ PC3 192.168.3.1\n   R3 a une route par défaut vers le FAI.',
   devs: ['R1', 'R2', 'R3', 'PC1', 'PC3', 'FAI'], make: ospf3,
   tasks: [
    ['OSPF (zone 0) sur R1, R2 et R3 : chacun annonce ses réseaux, sauf le lien vers le FAI.', 'router ospf 1\nnetwork <réseau> <masque générique> area 0  (une ligne par réseau, sur chaque routeur)', N => (S.build(N).ospf.nb.R2 || []).length === 2 && ['R1', 'R2', 'R3'].every(r => dv(N, r).ospf && dv(N, r).ospf.nets.length >= 2)],
    ['Côté PC, rends G0/0 passive sur R1 et R3.', 'router ospf 1\npassive-interface g0/0', N => ['R1', 'R3'].every(r => dv(N, r).ospf && dv(N, r).ospf.passive.includes('GigabitEthernet0/0'))],
    ['R3 diffuse sa route par défaut dans OSPF.', 'Sur R3 : router ospf 1\ndefault-information originate', N => dv(N, 'R3').ospf && dv(N, 'R3').ospf.dio],
    ['Vérifie : PC1 joint PC3 et 8.8.8.8.', 'Sur PC1 : ping 192.168.3.1 puis ping 8.8.8.8', N => dv(N, 'PC1').seen['ping 192.168.3.1'] === true && dv(N, 'PC1').seen['ping 8.8.8.8'] === true],
   ] },
 { id: 'hsrp', titre: 'HSRP entre R1 et R3', min: 10,
   intro: "Le réseau de ton TP 2.4.3.4 tourne déjà (EIGRP), et les PC ont 192.168.1.254 comme passerelle. Mets HSRP en place pour que cette adresse existe et survive à la panne de R1.",
   get topo() { return tpTopo(); }, devs: ['R1', 'R3', 'S1', 'PC-A', 'PC-C', 'R2', 'S3'], make: () => tpNet(true),
   tasks: [
    ['R1 (G0/1) : groupe 1, adresse virtuelle 192.168.1.254, priorité 150, reprise automatique.', `interface g0/1\nstandby 1 ip ${VIP}\nstandby 1 priority 150\nstandby 1 preempt`, N => fh(N, 'R1', 'hsrp').ip === ip(VIP) && fh(N, 'R1', 'hsrp').prio === 150 && fh(N, 'R1', 'hsrp').pre],
    ['R3 (G0/1) : même groupe, même adresse virtuelle.', `interface g0/1\nstandby 1 ip ${VIP}`, N => fh(N, 'R3', 'hsrp').ip === ip(VIP) && fhAct(N, 'hsrp') === 'R1'],
    ['Teste : éteins S1 F0/5, PC-A joint 209.165.200.225 par R3 ; rallume F0/5 : R1 redevient actif.', `Sur S1 : interface f0/5, shutdown\nSur PC-A : ping ${TPN}\nSur S1 : no shutdown`, N => stick(N, 'dfh', n => f05(n) && dv(n, 'PC-A').seen['via ' + TPN] === vR3 && dv(n, 'PC-A').seen['ping ' + TPN] === true) && !f05(N) && fhAct(N, 'hsrp') === 'R1'],
   ] },
 { id: 'dhcp', titre: 'Serveur DHCP pour un LAN', min: 8,
   intro: "R1 est neuf. Les deux PC attendent une adresse automatique. Fais de R1 leur passerelle et leur serveur DHCP.",
   topo: '   PC1 (DHCP) ─ Fa0/1 ┐\n                      ├ [SW1] G0/1 ── G0/0 [ R1 ]  192.168.1.254/24\n   PC2 (DHCP) ─ Fa0/2 ┘          DNS à distribuer : 8.8.8.8',
   devs: ['R1', 'PC1', 'PC2'],
   make: () => { const N = S.mkNet([S.R('R1'), S.SW('SW1'), S.newPC('PC1'), S.newPC('PC2')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']]); S.preset(N, 'R1', ['conf t', 'hostname R1', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
   tasks: [
    ['R1 : G0/0 en 192.168.1.254/24, allumée.', 'interface g0/0\nip address 192.168.1.254 255.255.255.0\nno shutdown', N => hasIp(N, 'R1', 'GigabitEthernet0/0', '192.168.1.254', '255.255.255.0') && !I(N, 'R1', 'GigabitEthernet0/0').shut],
    ['Exclus les adresses 192.168.1.1 à 192.168.1.10 (réservées aux équipements).', 'ip dhcp excluded-address 192.168.1.1 192.168.1.10', N => dv(N, 'R1').dhcp.excl.some(([a, b]) => a <= ip('192.168.1.1') && b >= ip('192.168.1.10'))],
    ['Pool DHCP pour 192.168.1.0/24 : passerelle 192.168.1.254, DNS 8.8.8.8.', 'ip dhcp pool LAN\nnetwork 192.168.1.0 255.255.255.0\ndefault-router 192.168.1.254\ndns-server 8.8.8.8', N => Object.values(dv(N, 'R1').dhcp.pools).some(p => p.net === ip('192.168.1.0') && p.gw === ip('192.168.1.254'))],
    ['Vérifie : PC1 obtient une adresse et pingue sa passerelle.', 'Sur PC1 : ipconfig /renew puis ping 192.168.1.254', N => dv(N, 'PC1').dhcpSrv === 'R1' && dv(N, 'PC1').seen['ping 192.168.1.254'] === true],
   ] },
];
const DEFI = { id: 'defi', niv: 3, chrono: true, p: null,
  cur() { return DEFIS.find(x => x.id === this.p) || DEFIS[dayIdx() % DEFIS.length]; },
  get titre() { const d = this.cur(); return `Défi du jour : ${d.titre} (${d.min} min)`; },
  get intro() { const d = this.cur(); return `${d.intro}\nObjectif : ${d.min} minutes. Le chrono part quand tu ouvres le défi. Pas d'indice pendant les ${d.min / 2} premières minutes : cherche avec ? et les commandes show. Un nouveau défi chaque jour.`; },
  get topo() { return this.cur().topo; }, get devs() { return this.cur().devs; }, get tasks() { return this.cur().tasks; },
  make() { const d = DEFIS[dayIdx() % DEFIS.length]; this.p = d.id; const N = d.make(); N.params = d.id; N.day = dayIdx(); return N; },
  stale(N) { return N.day !== dayIdx(); } };

const eiLab = (id, niv, titre, fix, dep) => ({ id, niv, titre, p: null, eigrp: true, rand: !fix, dep: !!dep || !!(fix && fix.faults),
  def() { return this.p || fix || EI_FIX[0]; },
  get topo() { return eiTopo(this.def()); }, get devs() { return eiDevs(this.def()); }, get plan() { return this.def(); },
  make() { this.p = fix ? JSON.parse(JSON.stringify(fix)) : eiRandom(dep); return eiNet(this.p); },
  get tasks() { return eiTasks(this.def()); } });

const LABS = [
{
 id: 'base', n: 1, niv: 1, titre: 'Premiers pas sur un routeur',
 intro: "Tu es connecté au port console d'un routeur neuf. Sécurise-le et donne-lui un nom.",
 topo: '   [PC console] ---- câble console ---- [ R1 ]',
 devs: ['R1'], make: () => S.mkNet([S.R('R1')], []),
 tasks: [
  ['Passe en mode privilégié.', 'enable', N => !!dv(N, 'R1').seen.priv],
  ['Entre en mode de configuration globale.', 'configure terminal  (abrégé : conf t)', N => !!dv(N, 'R1').seen.conf],
  ['Nomme le routeur R1.', 'hostname R1', N => dv(N, 'R1').hostname === 'R1'],
  ['Protège le mode privilégié par le mot de passe chiffré « cisco ».', 'enable secret cisco', N => dv(N, 'R1').secret === 'cisco'],
  ['Empêche le routeur de chercher un DNS quand tu fais une faute de frappe.', 'no ip domain-lookup', N => !dv(N, 'R1').dl],
  ['Ajoute la bannière « Acces reserve au personnel autorise ».', 'banner motd #Acces reserve au personnel autorise#', N => norm(dv(N, 'R1').banner).includes('acces reserve')],
  ['Protège la console par le mot de passe « class », avec demande du mot de passe.', 'line console 0\npassword class\nlogin', N => dv(N, 'R1').con.pw === 'class' && dv(N, 'R1').con.login],
  ['Chiffre les mots de passe en clair de la configuration.', 'service password-encryption', N => dv(N, 'R1').pwenc],
  ['Vérifie ta configuration.', 'end\nshow running-config  (abrégé : sh run)', N => !!dv(N, 'R1').seen['show running-config']],
  ['Sauvegarde la configuration.', 'copy running-config startup-config  (puis Entrée)\nou : write memory', N => S.saved(dv(N, 'R1'))],
 ],
},
{
 id: 'if', n: 2, niv: 1, titre: 'Interfaces et adressage',
 intro: "R1 relie le LAN de PC1 au routeur R2 (déjà configuré). Configure les interfaces de R1 puis vérifie avec ping.",
 topo: '   PC1 192.168.1.1/24 ---- G0/0 [ R1 ] G0/1 ---- G0/1 [ R2 ]\n   passerelle .254          .254       10.0.0.1/8     10.0.0.2/8',
 devs: ['R1', 'R2', 'PC1'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1']]); S.preset(N, 'R2', ['conf t', 'hostname R2', 'int g0/1', 'ip address 10.0.0.2 255.0.0.0', 'no shut', 'end']); S.preset(N, 'R1', ['conf t', 'hostname R1', 'end']); return N; },
 tasks: [
  ['Sur R1, donne l\'adresse 192.168.1.254/24 à G0/0.', 'interface g0/0\nip address 192.168.1.254 255.255.255.0', N => hasIp(N, 'R1', 'GigabitEthernet0/0', '192.168.1.254', '255.255.255.0')],
  ['Ajoute la description « LAN » sur G0/0.', 'description LAN', N => norm(I(N, 'R1', 'GigabitEthernet0/0').desc) === 'lan'],
  ['Active G0/0 (les interfaces de routeur sont éteintes par défaut).', 'no shutdown', N => up(N, 'R1', 'GigabitEthernet0/0')],
  ['Donne l\'adresse 10.0.0.1/8 à G0/1 et active-la.', 'interface g0/1\nip address 10.0.0.1 255.0.0.0\nno shutdown', N => hasIp(N, 'R1', 'GigabitEthernet0/1', '10.0.0.1', '255.0.0.0') && up(N, 'R1', 'GigabitEthernet0/1')],
  ['Vérifie l\'état des interfaces.', 'do show ip interface brief  (en mode config)\nou : end puis sh ip int br', N => !!dv(N, 'R1').seen['show ip interface brief']],
  ['Depuis R1, pingue PC1.', 'ping 192.168.1.1  (en mode privilégié)', N => !!dv(N, 'R1').seen['ping 192.168.1.1']],
  ['Depuis R1, pingue R2.', 'ping 10.0.0.2', N => !!dv(N, 'R1').seen['ping 10.0.0.2']],
  ['Sauvegarde la configuration de R1.', 'copy run start', N => S.saved(dv(N, 'R1'))],
 ],
},
{
 id: 'swbase', niv: 1, titre: 'Configurer un switch (ta fiche)', p: null,
 get intro() { return "D'après ta fiche « configuration de base d'un switch » : nom, adresse de gestion sur le VLAN 1, passerelle, mots de passe, sauvegarde. À retenir : l'adresse IP du switch sert seulement à le joindre (ping, telnet) et à l'administrer ; pas de clock rate sur un switch ; line vty 0 15 sur un 2960 (16 connexions). Fais les tâches dans l'ordre de la fiche."; },
 get topo() { return swTopo(this.p || SW_FICHE); },
 devs: ['S1', 'PC1'], make() { this.p = SW_FICHE; return swNet(this.p); },
 get tasks() { return swTasks(this.p || SW_FICHE); },
},
{
 id: 'rtbase', niv: 2, titre: 'Configurer un routeur (ta fiche)', p: null,
 get intro() { return "D'après ta fiche « configuration de base d'un routeur » : nom, interface LAN, interface série (WAN) avec l'horloge côté DCE, mots de passe, sauvegarde. À retenir : clock rate seulement côté DCE (vérifie avec show controllers s0/0/0) ; line vty 0 4 sur un routeur ; sans login, le mot de passe de la ligne n'est jamais demandé."; },
 get topo() { return rtTopo(this.p || RT_FICHE); },
 devs: ['R1', 'PC1'], make() { this.p = RT_FICHE; return rtNet(this.p); },
 get tasks() { return rtTasks(this.p || RT_FICHE); },
},
{
 id: 'swdefi', niv: 2, titre: 'Défi : un switch, valeurs au hasard', p: null,
 get intro() { return "Même configuration que ta fiche switch, mais le nom, les adresses et les mots de passe changent à chaque fois : impossible de recopier, il faut savoir faire. « Recommencer ce lab » tire de nouvelles valeurs. Lis bien chaque tâche."; },
 get topo() { return swTopo(this.p || SW_FICHE); },
 devs: ['S1', 'PC1'], make() { this.p = swRandom(); return swNet(this.p); },
 get tasks() { return swTasks(this.p || SW_FICHE); },
},
{
 id: 'rtdefi', niv: 3, titre: 'Défi : un routeur, valeurs au hasard', p: null,
 get intro() { return "Même configuration que ta fiche routeur, mais le nom, les adresses, l'horloge et les mots de passe changent à chaque fois. « Recommencer ce lab » tire de nouvelles valeurs."; },
 get topo() { return rtTopo(this.p || RT_FICHE); },
 devs: ['R1', 'PC1'], make() { this.p = rtRandom(); return rtNet(this.p); },
 get tasks() { return rtTasks(this.p || RT_FICHE); },
},
{
 id: 'vlan', n: 3, niv: 2, titre: 'Switch et VLAN',
 intro: "Sépare la Compta et les RH dans deux VLAN, puis prépare un VLAN d'administration pour le switch.",
 topo: '   PC1 (Compta) 192.168.10.1 ---- Fa0/1 ┐\n   PC2 (Compta) 192.168.10.2 ---- Fa0/2 ├ [ SW1 ]\n   PC3 (RH)     192.168.20.1 ---- Fa0/3 ┘',
 devs: ['SW1', 'PC1', 'PC2', 'PC3'],
 make: () => S.mkNet([S.SW('SW1'), S.newPC('PC1', '192.168.10.1', '255.255.255.0', '192.168.10.254'), S.newPC('PC2', '192.168.10.2', '255.255.255.0', '192.168.10.254'), S.newPC('PC3', '192.168.20.1', '255.255.255.0', '192.168.20.254')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['PC3', '', 'SW1', 'f0/3']]),
 tasks: [
  ['Nomme le switch SW1.', 'enable\nconf t\nhostname SW1', N => dv(N, 'SW1').hostname === 'SW1', '', null, 'L\'invite affiche maintenant le nom SW1.'],
  ['Crée le VLAN 10 nommé COMPTA.', 'vlan 10\nname COMPTA', N => vlanName(N, 'SW1', 10, 'COMPTA'), '', null, 'Le VLAN 10 COMPTA existe sur SW1.'],
  ['Crée le VLAN 20 nommé RH.', 'vlan 20\nname RH', N => vlanName(N, 'SW1', 20, 'RH'), '', null, 'Le VLAN 20 RH existe sur SW1.'],
  ['Mets Fa0/1 et Fa0/2 en mode accès dans le VLAN 10.', 'interface range f0/1-2\nswitchport mode access\nswitchport access vlan 10', N => access(N, 'SW1', 'FastEthernet0/1', 10) && access(N, 'SW1', 'FastEthernet0/2', 10), '', null, 'Fa0/1 et Fa0/2 sont des ports d\'accès du VLAN 10 : PC1 et PC2 sont dans le même domaine de diffusion.'],
  ['Mets Fa0/3 en mode accès dans le VLAN 20.', 'interface f0/3\nswitchport mode access\nswitchport access vlan 20', N => access(N, 'SW1', 'FastEthernet0/3', 20), '', null, 'Fa0/3 est un port d\'accès du VLAN 20 : PC3 est séparé de la Compta.'],
  ['Vérifie les VLAN.', 'do show vlan brief', N => !!dv(N, 'SW1').seen['show vlan brief'], '', null, 'show vlan brief liste chaque VLAN avec ses ports d\'accès.'],
  ['Depuis PC1, pingue PC2 (même VLAN : ça doit marcher).', 'Clique sur PC1, puis : ping 192.168.10.2', N => !!dv(N, 'PC1').seen['ping 192.168.10.2'], '', null, 'PC1 joint PC2 : même VLAN et même réseau IP.'],
  ['Crée le VLAN 99 ADMIN et donne au switch l\'adresse 192.168.99.2/24 dessus.', 'vlan 99\nname ADMIN\ninterface vlan 99\nip address 192.168.99.2 255.255.255.0\nno shutdown', N => vlanName(N, 'SW1', 99, 'ADMIN') && hasIp(N, 'SW1', 'Vlan99', '192.168.99.2', '255.255.255.0') && !I(N, 'SW1', 'Vlan99').shut, '', null, 'SW1 a son adresse d\'administration sur Vlan99. Sur un vrai switch, cette interface ne monte que si un port actif transporte le VLAN 99.'],
  ['Indique la passerelle du switch : 192.168.99.254.', 'ip default-gateway 192.168.99.254', N => dv(N, 'SW1').gw === ip('192.168.99.254'), '', null, 'SW1 peut répondre à une machine d\'un autre réseau, par 192.168.99.254.'],
  ['Sauvegarde.', 'end\ncopy run start', N => S.saved(dv(N, 'SW1')), '', null, 'La configuration est dans startup-config : elle survit à un redémarrage.'],
 ],
},
{
 id: 'trunk', n: 4, niv: 3, titre: 'Trunk entre deux switchs',
 intro: "Les VLAN 10 et 20 existent sur deux switchs. Relie-les par un trunk pour que PC1 et PC3 (VLAN 10) se joignent.",
 topo: '   PC1 V10 192.168.10.1 ─ Fa0/1 [ SW1 ] G0/1 ═══ trunk ═══ G0/1 [ SW2 ] Fa0/1 ─ PC3 V10 192.168.10.3\n   PC2 V20 192.168.20.1 ─ Fa0/2                                   Fa0/2 ─ PC4 V20 192.168.20.3',
 devs: ['SW1', 'SW2', 'PC1', 'PC3'],
 make: () => { const N = S.mkNet([S.SW('SW1'), S.SW('SW2'), S.newPC('PC1', '192.168.10.1', '255.255.255.0'), S.newPC('PC2', '192.168.20.1', '255.255.255.0'), S.newPC('PC3', '192.168.10.3', '255.255.255.0'), S.newPC('PC4', '192.168.20.3', '255.255.255.0')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['PC3', '', 'SW2', 'f0/1'], ['PC4', '', 'SW2', 'f0/2'], ['SW1', 'g0/1', 'SW2', 'g0/1']]); for (const s of ['SW1', 'SW2']) S.preset(N, s, ['conf t', 'hostname ' + s, 'vlan 10', 'name COMPTA', 'vlan 20', 'name RH', 'int f0/1', 'switchport mode access', 'switchport access vlan 10', 'int f0/2', 'switchport mode access', 'switchport access vlan 20', 'end']); return N; },
 tasks: [
  ['Depuis PC1, pingue PC3 : ça ne marche pas encore. Pourquoi ?', 'Clique sur PC1 : ping 192.168.10.3\n(le lien G0/1 est en accès, dans le VLAN 1)', N => dv(N, 'PC1').seen['ping 192.168.10.3'] !== undefined],
  ['Crée le VLAN 99 NATIF sur les deux switchs.', 'vlan 99\nname NATIF  (sur SW1 et sur SW2)', N => vlanName(N, 'SW1', 99, 'NATIF') && vlanName(N, 'SW2', 99, 'NATIF')],
  ['Passe G0/1 en trunk sur SW1 et sur SW2.', 'interface g0/1\nswitchport mode trunk', N => trunk(N, 'SW1', 'GigabitEthernet0/1') && trunk(N, 'SW2', 'GigabitEthernet0/1')],
  ['Mets le VLAN natif 99 sur les deux trunks.', 'switchport trunk native vlan 99', N => I(N, 'SW1', 'GigabitEthernet0/1').native === 99 && I(N, 'SW2', 'GigabitEthernet0/1').native === 99],
  ['N\'autorise que les VLAN 10, 20 et 99 sur les trunks.', 'switchport trunk allowed vlan 10,20,99', N => ['SW1', 'SW2'].every(s => { const a = I(N, s, 'GigabitEthernet0/1').allowed; return a && [10, 20, 99].every(v => a.includes(v)) && a.length === 3; })],
  ['Vérifie le trunk.', 'do show interfaces trunk', N => !!(dv(N, 'SW1').seen['show interfaces trunk'] || dv(N, 'SW2').seen['show interfaces trunk'])],
  ['Depuis PC1, pingue PC3 : cette fois, ça marche.', 'Clique sur PC1 : ping 192.168.10.3', N => dv(N, 'PC1').seen['ping 192.168.10.3'] === true],
  ['Sauvegarde les deux switchs.', 'copy run start  (sur SW1 et sur SW2)', N => allSaved(N, ['SW1', 'SW2'])],
 ],
},
{
 id: 'static', n: 5, niv: 3, titre: 'Routage statique',
 intro: "C'est l'exemple de ton cours « Les routeurs » : PC1 doit joindre PC2. Configure les deux routeurs.",
 topo: '   PC1 192.168.1.1 ── G0/0 [ R1 ] G0/1 ──── 10.0.0.0/8 ──── G0/1 [ R2 ] G0/0 ── PC2 192.168.2.1\n                       .254        .1                       .2          .254',
 devs: ['R1', 'R2', 'PC1', 'PC2'],
 make: () => S.mkNet([S.R('R1'), S.R('R2'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.2.1', '255.255.255.0', '192.168.2.254')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['PC2', '', 'R2', 'g0/0']]),
 tasks: [
  ['Nomme les routeurs R1 et R2.', 'hostname R1  /  hostname R2', N => dv(N, 'R1').hostname === 'R1' && dv(N, 'R2').hostname === 'R2'],
  ['Configure et active les deux interfaces de R1 (G0/0 192.168.1.254/24, G0/1 10.0.0.1/8).', 'int g0/0\nip address 192.168.1.254 255.255.255.0\nno shut\nint g0/1\nip address 10.0.0.1 255.0.0.0\nno shut', N => hasIp(N, 'R1', 'GigabitEthernet0/0', '192.168.1.254', '255.255.255.0') && hasIp(N, 'R1', 'GigabitEthernet0/1', '10.0.0.1', '255.0.0.0') && !I(N, 'R1', 'GigabitEthernet0/0').shut && !I(N, 'R1', 'GigabitEthernet0/1').shut],
  ['Configure et active les deux interfaces de R2 (G0/0 192.168.2.254/24, G0/1 10.0.0.2/8).', 'int g0/0\nip address 192.168.2.254 255.255.255.0\nno shut\nint g0/1\nip address 10.0.0.2 255.0.0.0\nno shut', N => hasIp(N, 'R2', 'GigabitEthernet0/0', '192.168.2.254', '255.255.255.0') && hasIp(N, 'R2', 'GigabitEthernet0/1', '10.0.0.2', '255.0.0.0') && up(N, 'R2', 'GigabitEthernet0/1')],
  ['Regarde la table de routage de R1 : il ne connaît pas 192.168.2.0.', 'do show ip route', N => !!dv(N, 'R1').seen['show ip route']],
  ['Sur R1, ajoute la route statique vers 192.168.2.0/24 via R2.', 'ip route 192.168.2.0 255.255.255.0 10.0.0.2', N => route(N, 'R1', '192.168.2.0', '255.255.255.0', '10.0.0.2')],
  ['Sur R2, ajoute la route de retour vers 192.168.1.0/24 via R1.', 'ip route 192.168.1.0 255.255.255.0 10.0.0.1', N => route(N, 'R2', '192.168.1.0', '255.255.255.0', '10.0.0.1')],
  ['Depuis PC1, pingue PC2.', 'Clique sur PC1 : ping 192.168.2.1', N => dv(N, 'PC1').seen['ping 192.168.2.1'] === true],
  ['Sauvegarde les deux routeurs.', 'copy run start  (sur R1 et sur R2)', N => allSaved(N, ['R1', 'R2'])],
 ],
},
{
 id: 'rip', n: 6, niv: 4, titre: 'Route par défaut et RIP v2',
 intro: "Trois routeurs en ligne. Les interfaces sont prêtes. Fais apprendre les réseaux par RIP v2, puis ajoute une sortie par défaut sur R3.",
 topo: '   PC1 192.168.1.1 ─ [R1] ─ 10.0.0.0/30 ─ [R2] ─ 10.0.0.4/30 ─ [R3] ─ PC3 192.168.3.1\n                    G0/0 .254  G0/1 .1    .2 G0/1   S0/0/0 .5   .6 S0/0/0  G0/0 .254\n                                           R2 G0/0 : 192.168.2.254/24 (LAN vide)',
 devs: ['R1', 'R2', 'R3', 'PC1', 'PC3'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.R('R3'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254'), S.newPC('PC3', '192.168.3.1', '255.255.255.0', '192.168.3.254')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 's0/0/0', 'R3', 's0/0/0'], ['PC3', '', 'R3', 'g0/0']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.1 255.255.255.252', 'no shut', 'end']);
  S.preset(N, 'R2', ['conf t', 'hostname R2', 'int g0/1', 'ip address 10.0.0.2 255.255.255.252', 'no shut', 'int s0/0/0', 'ip address 10.0.0.5 255.255.255.252', 'clock rate 64000', 'no shut', 'int g0/0', 'ip address 192.168.2.254 255.255.255.0', 'no shut', 'end']);
  S.preset(N, 'R3', ['conf t', 'hostname R3', 'int s0/0/0', 'ip address 10.0.0.6 255.255.255.252', 'no shut', 'int g0/0', 'ip address 192.168.3.254 255.255.255.0', 'no shut', 'end']); return N; },
 tasks: [
  ['Sur R1, active RIP version 2 et annonce 192.168.1.0 et 10.0.0.0.', 'router rip\nversion 2\nnetwork 192.168.1.0\nnetwork 10.0.0.0\nno auto-summary', N => ripOn(N, 'R1', '192.168.1.0', '10.0.0.0')],
  ['Même chose sur R2 (ses trois réseaux).', 'router rip\nversion 2\nnetwork 10.0.0.0\nnetwork 192.168.2.0\nno auto-summary', N => ripOn(N, 'R2', '10.0.0.0', '192.168.2.0')],
  ['Même chose sur R3.', 'router rip\nversion 2\nnetwork 10.0.0.0\nnetwork 192.168.3.0\nno auto-summary', N => ripOn(N, 'R3', '10.0.0.0', '192.168.3.0')],
  ['Sur R1, vérifie que 192.168.3.0 est appris par RIP (lettre R).', 'do show ip route', N => !!dv(N, 'R1').seen['show ip route'] && S.build(N).rt.R1.some(r => r.code === 'R' && r.net === ip('192.168.3.0'))],
  ['Depuis PC1, pingue PC3.', 'Clique sur PC1 : ping 192.168.3.1', N => dv(N, 'PC1').seen['ping 192.168.3.1'] === true],
  ['Sur R3, ajoute une route par défaut vers R2 (10.0.0.5).', 'ip route 0.0.0.0 0.0.0.0 10.0.0.5', N => route(N, 'R3', '0.0.0.0', '0.0.0.0', '10.0.0.5')],
  ['Sauvegarde les trois routeurs.', 'copy run start  (sur R1, R2, R3)', N => allSaved(N, ['R1', 'R2', 'R3'])],
 ],
},
{
 id: 'ros', n: 7, niv: 4, titre: 'Router-on-a-stick (routage inter-VLAN)',
 intro: "PC1 (VLAN 10) et PC2 (VLAN 20) sont sur le même switch. Fais-les communiquer grâce à R1 et un seul câble trunk.",
 topo: '   PC1 V10 192.168.10.1 ─ Fa0/1 ┐\n                               ├ [ SW1 ] G0/1 ═══ trunk ═══ G0/0 [ R1 ]\n   PC2 V20 192.168.20.1 ─ Fa0/2 ┘                       G0/0.10 : 192.168.10.254\n                                                         G0/0.20 : 192.168.20.254',
 devs: ['SW1', 'R1', 'PC1', 'PC2'],
 make: () => { const N = S.mkNet([S.SW('SW1'), S.R('R1'), S.newPC('PC1', '192.168.10.1', '255.255.255.0', '192.168.10.254'), S.newPC('PC2', '192.168.20.1', '255.255.255.0', '192.168.20.254')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']]); S.preset(N, 'R1', ['conf t', 'hostname R1', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
 tasks: [
  ['Sur SW1, crée les VLAN 10 et 20 et place Fa0/1 dans le 10, Fa0/2 dans le 20.', 'vlan 10\nvlan 20\nint f0/1\nswitchport mode access\nswitchport access vlan 10\nint f0/2\nswitchport mode access\nswitchport access vlan 20', N => access(N, 'SW1', 'FastEthernet0/1', 10) && access(N, 'SW1', 'FastEthernet0/2', 20)],
  ['Sur SW1, passe G0/1 (vers R1) en trunk.', 'int g0/1\nswitchport mode trunk', N => trunk(N, 'SW1', 'GigabitEthernet0/1')],
  ['Sur R1, active G0/0 (sans adresse IP).', 'int g0/0\nno shutdown', N => !I(N, 'R1', 'GigabitEthernet0/0').shut],
  ['Crée la sous-interface G0/0.10 pour le VLAN 10, avec 192.168.10.254/24.', 'int g0/0.10\nencapsulation dot1q 10\nip address 192.168.10.254 255.255.255.0', N => I(N, 'R1', 'GigabitEthernet0/0.10').encap === 10 && hasIp(N, 'R1', 'GigabitEthernet0/0.10', '192.168.10.254', '255.255.255.0')],
  ['Crée la sous-interface G0/0.20 pour le VLAN 20, avec 192.168.20.254/24.', 'int g0/0.20\nencapsulation dot1q 20\nip address 192.168.20.254 255.255.255.0', N => I(N, 'R1', 'GigabitEthernet0/0.20').encap === 20 && hasIp(N, 'R1', 'GigabitEthernet0/0.20', '192.168.20.254', '255.255.255.0')],
  ['Sur R1, regarde la table de routage : les deux réseaux sont « C ».', 'do show ip route', N => !!dv(N, 'R1').seen['show ip route']],
  ['Depuis PC1, pingue PC2.', 'Clique sur PC1 : ping 192.168.20.1', N => dv(N, 'PC1').seen['ping 192.168.20.1'] === true],
  ['Sauvegarde R1 et SW1.', 'copy run start  (sur les deux)', N => allSaved(N, ['R1', 'SW1'])],
 ],
},
{
 id: 'ospf', n: 8, niv: 4, titre: 'OSPF (une seule zone)',
 intro: "Les adresses sont déjà en place. Remplace le routage manuel par OSPF dans la zone 0, puis donne l'accès à Internet à tout le réseau.",
 topo: '   PC1 192.168.1.1 ─ [R1] ── 10.0.0.0/30 ── [R2] ── 10.0.0.4/30 ── [R3] ── 203.0.113.0/30 ── [FAI] Lo0 8.8.8.8\n              G0/0 .254  G0/1 .1          .2 G0/1  S0/0/0 .5    .6 S0/0/0  G0/1 .2           .1\n                                   R2 G0/0 : 192.168.2.254/24       R3 G0/0 : 192.168.3.254/24 ─ PC3 192.168.3.1\n   R3 a déjà une route par défaut vers le FAI (203.0.113.1).',
 devs: ['R1', 'R2', 'R3', 'FAI', 'PC1', 'PC3'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.R('R3'), S.R('FAI'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254'), S.newPC('PC3', '192.168.3.1', '255.255.255.0', '192.168.3.254')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 's0/0/0', 'R3', 's0/0/0'], ['PC3', '', 'R3', 'g0/0'], ['R3', 'g0/1', 'FAI', 'g0/1']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.1 255.255.255.252', 'no shut', 'end']);
  S.preset(N, 'R2', ['conf t', 'hostname R2', 'int g0/1', 'ip address 10.0.0.2 255.255.255.252', 'no shut', 'int s0/0/0', 'ip address 10.0.0.5 255.255.255.252', 'clock rate 64000', 'no shut', 'int g0/0', 'ip address 192.168.2.254 255.255.255.0', 'no shut', 'end']);
  S.preset(N, 'R3', ['conf t', 'hostname R3', 'int s0/0/0', 'ip address 10.0.0.6 255.255.255.252', 'no shut', 'int g0/0', 'ip address 192.168.3.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 203.0.113.2 255.255.255.252', 'no shut', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'end']);
  S.preset(N, 'FAI', ['conf t', 'hostname FAI', 'int g0/1', 'ip address 203.0.113.1 255.255.255.252', 'no shut', 'int loopback0', 'ip address 8.8.8.8 255.255.255.255', 'exit', 'ip route 192.168.0.0 255.255.0.0 203.0.113.2', 'ip route 10.0.0.0 255.0.0.0 203.0.113.2', 'end']); return N; },
 tasks: [
  ['Sur R1 : OSPF processus 1, router-id 1.1.1.1, annonce ses deux réseaux dans la zone 0.', 'router ospf 1\nrouter-id 1.1.1.1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0\n(le 2e nombre est un masque inversé : 255.255.255.252 → 0.0.0.3)', N => rid(N, 'R1', '1.1.1.1') && ospfNet(N, 'R1', '192.168.1.0', '0.0.0.255', 0) && ospfNet(N, 'R1', '10.0.0.0', '0.0.0.3', 0)],
  ['Sur R2 : router-id 2.2.2.2 et ses trois réseaux dans la zone 0.', 'router ospf 1\nrouter-id 2.2.2.2\nnetwork 10.0.0.0 0.0.0.3 area 0\nnetwork 10.0.0.4 0.0.0.3 area 0\nnetwork 192.168.2.0 0.0.0.255 area 0', N => rid(N, 'R2', '2.2.2.2') && ospfNet(N, 'R2', '10.0.0.0', '0.0.0.3', 0) && ospfNet(N, 'R2', '10.0.0.4', '0.0.0.3', 0) && ospfNet(N, 'R2', '192.168.2.0', '0.0.0.255', 0)],
  ['Sur R3 : router-id 3.3.3.3, annonce 10.0.0.4/30 et 192.168.3.0/24 (pas le lien vers le FAI).', 'router ospf 1\nrouter-id 3.3.3.3\nnetwork 10.0.0.4 0.0.0.3 area 0\nnetwork 192.168.3.0 0.0.0.255 area 0', N => rid(N, 'R3', '3.3.3.3') && ospfNet(N, 'R3', '10.0.0.4', '0.0.0.3', 0) && ospfNet(N, 'R3', '192.168.3.0', '0.0.0.255', 0)],
  ['Sur R2, vérifie qu\'il a deux voisins OSPF (état FULL).', 'do show ip ospf neighbor', N => !!dv(N, 'R2').seen['show ip ospf neighbor'] && (S.build(N).ospf.nb.R2 || []).length === 2],
  ['Sur R1, vérifie que 192.168.3.0 est appris par OSPF (lettre O).', 'do show ip route', N => !!dv(N, 'R1').seen['show ip route'] && S.build(N).rt.R1.some(r => r.code === 'O' && r.net === ip('192.168.3.0'))],
  ['Depuis PC1, pingue PC3.', 'Clique sur PC1 : ping 192.168.3.1', N => dv(N, 'PC1').seen['ping 192.168.3.1'] === true],
  ['Sur R1 et R3, rends l\'interface LAN (G0/0) passive : pas de voisin OSPF à chercher côté PC.', 'router ospf 1\npassive-interface g0/0', N => dv(N, 'R1').ospf && dv(N, 'R1').ospf.passive.includes('GigabitEthernet0/0') && dv(N, 'R3').ospf && dv(N, 'R3').ospf.passive.includes('GigabitEthernet0/0')],
  ['Sur R3, fais annoncer sa route par défaut par OSPF, puis pingue 8.8.8.8 depuis PC1.', 'Sur R3 : router ospf 1\ndefault-information originate\nPuis sur PC1 : ping 8.8.8.8\n(sur R1, la route apparaît en O*E2)', N => dv(N, 'R3').ospf && dv(N, 'R3').ospf.dio && dv(N, 'PC1').seen['ping 8.8.8.8'] === true],
  ['Sauvegarde R1, R2 et R3.', 'copy run start  (sur les trois)', N => allSaved(N, ['R1', 'R2', 'R3'])],
 ],
},
eiLab('eigrp1', 3, 'EIGRP : deux routeurs voisins', EI_FIX[0]),
Object.assign(eiLab('eigrptp', 4, 'EIGRP : ton TP 2.4.3.4, partie 1 (3 routeurs, 2 switchs, route par défaut)', EI_FIX[1]), { intro: "C'est la partie 1 (étapes 4, 7 et 8) de ton TP 2.4.3.4 « Configuration des protocoles HSRP et GLBP » : mêmes appareils, mêmes câbles, mêmes adresses, EIGRP dans l'AS 1. Les switchs S1 et S3 et les PC sont déjà prêts. Les parties 2 et 3 (HSRP et GLBP) ne sont pas dans ce simulateur." }),
eiLab('eigrp4', 4, 'EIGRP : quatre routeurs en ligne', EI_FIX[2]),
eiLab('eigrpdep', 5, 'Dépannage EIGRP : trois pannes dans un triangle', EI_FIX[3]),
{ id: 'hsrp', niv: 4, titre: 'HSRP : passerelle de secours (TP 2.4.3.4, partie 2)', intro: "Partie 2 de ton TP 2.4.3.4 : PC-A utilise R1 comme passerelle, PC-C utilise R3. Si un routeur tombe, ses PC perdent Internet. HSRP donne aux PC une passerelle virtuelle, 192.168.1.254, tenue par R1 et reprise par R3 en cas de panne.", get topo() { return tpTopo(); }, devs: ['R1', 'R2', 'R3', 'S1', 'S3', 'PC-A', 'PC-C'], make: () => tpNet(false), tasks: HSRP_T },
{ id: 'glbp', niv: 5, titre: 'GLBP : secours et partage de charge (TP 2.4.3.4, partie 3)', intro: "Partie 3 de ton TP 2.4.3.4 : avec HSRP, R3 attendait sans rien faire. GLBP fait travailler R1 et R3 en même temps : la passerelle virtuelle 192.168.1.254 a deux adresses MAC, distribuées à tour de rôle. Départ : la fin de la partie 2 (passerelles en 192.168.1.254, HSRP retiré).", get topo() { return tpTopo(); }, devs: ['R1', 'R2', 'R3', 'S1', 'S3', 'PC-A', 'PC-C'], make: () => tpNet(true), tasks: GLBP_T },
{
 id: 'acl', n: 9, niv: 4, titre: 'Listes de contrôle d\'accès (ACL)',
 intro: "PC2 ne doit plus joindre le serveur. PC1 doit garder le ping vers le serveur, mais plus son site web. Règle d'or : ACL standard près de la destination, ACL étendue près de la source.",
 topo: '   PC1 192.168.1.10 ─ Fa0/1 ┐\n                           ├ [SW1] G0/1 ── G0/0 [ R1 ] G0/1 ── SRV 192.168.2.100 (serveur web)\n   PC2 192.168.1.20 ─ Fa0/2 ┘          192.168.1.254    192.168.2.254',
 devs: ['R1', 'PC1', 'PC2', 'SRV'],
 make: () => { const N = S.mkNet([S.R('R1'), S.SW('SW1'), S.newPC('PC1', '192.168.1.10', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.1.20', '255.255.255.0', '192.168.1.254'), S.newPC('SRV', '192.168.2.100', '255.255.255.0', '192.168.2.254', true)], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['SRV', '', 'R1', 'g0/1']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 192.168.2.254 255.255.255.0', 'no shut', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
 tasks: [
  ['Depuis PC2, pingue le serveur : pour l\'instant, tout passe.', 'Clique sur PC2 : ping 192.168.2.100', N => dv(N, 'PC2').seen['ping 192.168.2.100'] !== undefined],
  ['Sur R1, crée l\'ACL standard 10 : refuse l\'hôte 192.168.1.20, autorise tout le reste.', 'access-list 10 deny host 192.168.1.20\naccess-list 10 permit any\n(sans « permit any », le deny implicite bloquerait tout le monde)', N => { const r = rules(N, 'R1', '10'); return r.length >= 2 && r[0].act === 'deny' && isHost(r[0].src, '192.168.1.20') && r.some(x => x.act === 'permit' && x.src.any); }],
  ['Applique l\'ACL 10 en sortie de G0/1, près de la destination.', 'interface g0/1\nip access-group 10 out', N => I(N, 'R1', 'GigabitEthernet0/1').acout === '10'],
  ['Vérifie : PC2 ne joint plus le serveur, PC1 oui.', 'Sur PC2 : ping 192.168.2.100 (échec)\nSur PC1 : ping 192.168.2.100 (réussite)', N => dv(N, 'PC2').seen['ping 192.168.2.100'] === false && pingOk(N, 'PC1', '192.168.2.100')],
  ['Crée l\'ACL étendue 110 : refuse le web (TCP 80) de PC1 vers le serveur, autorise tout le reste.', 'access-list 110 deny tcp host 192.168.1.10 host 192.168.2.100 eq 80\naccess-list 110 permit ip any any', N => { const r = rules(N, 'R1', '110'); return r.some(x => x.act === 'deny' && x.proto === 'tcp' && isHost(x.src, '192.168.1.10') && isHost(x.dst, '192.168.2.100') && x.port === 80) && r.some(x => x.act === 'permit' && x.proto === 'ip' && x.src.any && x.dst.any); }],
  ['Applique l\'ACL 110 en entrée de G0/0, près de la source.', 'interface g0/0\nip access-group 110 in', N => I(N, 'R1', 'GigabitEthernet0/0').acin === '110'],
  ['Vérifie depuis PC1 : le site web est bloqué, le ping passe toujours.', 'Sur PC1 : curl http://192.168.2.100 (échec)\nping 192.168.2.100 (réussite)', N => dv(N, 'PC1').seen['curl 192.168.2.100'] === false && pingOk(N, 'PC1', '192.168.2.100') && !curlOk(N, 'PC1', '192.168.2.100')],
  ['Affiche tes ACL.', 'do show access-lists', N => !!dv(N, 'R1').seen['show access-lists']],
  ['Sauvegarde R1.', 'copy run start', N => S.saved(dv(N, 'R1'))],
 ],
},
{
 id: 'nat', n: 10, niv: 5, titre: 'NAT et PAT',
 intro: "Le LAN utilise des adresses privées : le FAI ne sait pas lui répondre. Mets en place la PAT pour les postes, puis une NAT statique pour publier le serveur web sur Internet.",
 topo: '   PC1 192.168.1.10  ─ Fa0/1 ┐\n   PC2 192.168.1.20  ─ Fa0/2 ├ [SW1] G0/1 ── G0/0 [ R1 ] G0/1 ──── G0/1 [ FAI ] G0/0 ── NET 198.51.100.10\n   SRV 192.168.1.100 ─ Fa0/3 ┘ (web)     inside .254   outside 203.0.113.2/24   .1   Lo0 8.8.8.8   .1  (PC sur Internet)\n   R1 a déjà une route par défaut vers le FAI. Le FAI ne connaît pas 192.168.1.0.',
 devs: ['R1', 'PC1', 'NET', 'FAI'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('FAI'), S.SW('SW1'), S.newPC('PC1', '192.168.1.10', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.1.20', '255.255.255.0', '192.168.1.254'), S.newPC('SRV', '192.168.1.100', '255.255.255.0', '192.168.1.254', true), S.newPC('NET', '198.51.100.10', '255.255.255.0', '198.51.100.1')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SRV', '', 'SW1', 'f0/3'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'FAI', 'g0/1'], ['NET', '', 'FAI', 'g0/0']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 203.0.113.2 255.255.255.0', 'no shut', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'end']);
  S.preset(N, 'FAI', ['conf t', 'hostname FAI', 'int g0/1', 'ip address 203.0.113.1 255.255.255.0', 'no shut', 'int g0/0', 'ip address 198.51.100.1 255.255.255.0', 'no shut', 'int loopback0', 'ip address 8.8.8.8 255.255.255.255', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
 tasks: [
  ['Depuis PC1, pingue 8.8.8.8 : ça échoue. Le FAI ne sait pas répondre à une adresse privée.', 'Clique sur PC1 : ping 8.8.8.8', N => dv(N, 'PC1').seen['ping 8.8.8.8'] !== undefined],
  ['Sur R1, déclare G0/0 côté réseau local (inside) et G0/1 côté Internet (outside).', 'interface g0/0\nip nat inside\ninterface g0/1\nip nat outside', N => I(N, 'R1', 'GigabitEthernet0/0').nat === 'inside' && I(N, 'R1', 'GigabitEthernet0/1').nat === 'outside'],
  ['Crée l\'ACL 1 qui désigne les adresses à traduire : 192.168.1.0/24.', 'access-list 1 permit 192.168.1.0 0.0.0.255', N => rules(N, 'R1', '1').some(r => r.act === 'permit' && !r.src.any && r.src.ip === ip('192.168.1.0') && r.src.w === ip('0.0.0.255'))],
  ['Active la PAT : tous les postes sortent avec l\'adresse de G0/1.', 'ip nat inside source list 1 interface g0/1 overload', N => dv(N, 'R1').nat.dyn.some(r => r.acl === '1' && r.ifn === 'GigabitEthernet0/1' && r.overload)],
  ['Depuis PC1, pingue 8.8.8.8 : cette fois, ça marche.', 'Clique sur PC1 : ping 8.8.8.8', N => dv(N, 'PC1').seen['ping 8.8.8.8'] === true],
  ['Sur R1, regarde la table des traductions.', 'show ip nat translations\n(Inside local = 192.168.1.10, Inside global = 203.0.113.2)', N => !!dv(N, 'R1').seen['show ip nat translations']],
  ['Publie le serveur web : NAT statique de 192.168.1.100 vers 203.0.113.10.', 'ip nat inside source static 192.168.1.100 203.0.113.10', N => dv(N, 'R1').nat.statics.some(x => !x.proto && x.local === ip('192.168.1.100') && x.global === ip('203.0.113.10'))],
  ['Depuis le PC sur Internet (NET), ouvre le site : curl http://203.0.113.10', 'Clique sur NET : curl http://203.0.113.10', N => dv(N, 'NET').seen['curl 203.0.113.10'] === true],
  ['Sauvegarde R1.', 'copy run start', N => S.saved(dv(N, 'R1'))],
 ],
},
{
 id: 'natdyn', n: 10, niv: 5, titre: 'NAT dynamique avec un pool',
 intro: "Le FAI t'a donné seulement 2 adresses publiques (203.0.113.10 et .11) pour 3 postes. Mets en place une NAT dynamique avec un pool : chaque poste qui sort reçoit une adresse libre du pool. Observe ce qui arrive au 3e poste, puis corrige avec overload (PAT sur le pool).",
 topo: '   PC1 192.168.1.10 ─ Fa0/1 ┐\n   PC2 192.168.1.20 ─ Fa0/2 ├ [SW1] G0/1 ── G0/0 [ R1 ] G0/1 ──── G0/1 [ FAI ] G0/0 ── NET 198.51.100.10\n   PC3 192.168.1.30 ─ Fa0/3 ┘        inside .254   outside 203.0.113.2/24   .1        .1  (PC sur Internet)\n   Pool public : 203.0.113.10 à 203.0.113.11. R1 a déjà une route par défaut vers le FAI.',
 devs: ['R1', 'PC1', 'PC2', 'PC3', 'NET', 'FAI'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('FAI'), S.SW('SW1'), S.newPC('PC1', '192.168.1.10', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.1.20', '255.255.255.0', '192.168.1.254'), S.newPC('PC3', '192.168.1.30', '255.255.255.0', '192.168.1.254'), S.newPC('NET', '198.51.100.10', '255.255.255.0', '198.51.100.1')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['PC3', '', 'SW1', 'f0/3'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'FAI', 'g0/1'], ['NET', '', 'FAI', 'g0/0']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 203.0.113.2 255.255.255.0', 'no shut', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'end']);
  S.preset(N, 'FAI', ['conf t', 'hostname FAI', 'int g0/1', 'ip address 203.0.113.1 255.255.255.0', 'no shut', 'int g0/0', 'ip address 198.51.100.1 255.255.255.0', 'no shut', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
 tasks: [
  ['Sur R1, déclare G0/0 côté réseau local (inside) et G0/1 côté Internet (outside).', 'interface g0/0\nip nat inside\ninterface g0/1\nip nat outside', N => I(N, 'R1', 'GigabitEthernet0/0').nat === 'inside' && I(N, 'R1', 'GigabitEthernet0/1').nat === 'outside', "Chaque interface doit dire à la NAT de quel côté elle est. C'est une commande d'interface : entre d'abord dans l'interface."],
  ['Crée l\'ACL 1 qui désigne les adresses à traduire : 192.168.1.0/24.', 'access-list 1 permit 192.168.1.0 0.0.0.255', N => rules(N, 'R1', '1').some(r => r.act === 'permit' && !r.src.any && r.src.ip === ip('192.168.1.0') && r.src.w === ip('0.0.0.255')), "Une ACL standard (numéro 1 à 99) en configuration globale, avec le masque générique (l'inverse du masque) : /24 → 0.0.0.255."],
  ['Crée le pool PUBLIC : de 203.0.113.10 à 203.0.113.11, masque 255.255.255.0.', 'ip nat pool PUBLIC 203.0.113.10 203.0.113.11 netmask 255.255.255.0', N => { const p = dv(N, 'R1').nat.pools.PUBLIC; return !!p && p.start === ip('203.0.113.10') && p.end === ip('203.0.113.11') && p.mask === ip('255.255.255.0'); }, "En configuration globale : ip nat pool, puis le nom, la première adresse, la dernière, et le mot netmask suivi du masque du réseau public."],
  ['Relie l\'ACL 1 au pool PUBLIC (NAT dynamique, sans overload).', 'ip nat inside source list 1 pool PUBLIC', N => dv(N, 'R1').nat.dyn.some(r => r.acl === '1' && r.pool === 'PUBLIC'), "Même commande que pour la PAT, mais avec le mot pool et le nom du pool à la place de interface."],
  ['Depuis PC1 puis PC2, pingue NET (198.51.100.10) : les deux répondent.', 'Clique sur PC1 : ping 198.51.100.10\nClique sur PC2 : ping 198.51.100.10', N => dv(N, 'PC1').seen['ping 198.51.100.10'] === true && dv(N, 'PC2').seen['ping 198.51.100.10'] === true],
  ['Sur R1, affiche la table : PC1 et PC2 ont chacun leur adresse publique.', 'show ip nat translations\n(192.168.1.10 → 203.0.113.10 et 192.168.1.20 → 203.0.113.11)', N => stick(N, 'tab2', n => !!dv(n, 'R1').seen['show ip nat translations'] && new Set((dv(n, 'R1').natx || []).map(x => x.ig.split(':')[0]).filter(g => /^203\.0\.113\.1[01]$/.test(g))).size >= 2)],
  ['Depuis PC3, pingue NET : ça échoue. Le pool est épuisé : il n\'y a que 2 adresses pour 3 postes.', 'Clique sur PC3 : ping 198.51.100.10', N => stick(N, 'pool', n => dv(n, 'PC3').seen['ping 198.51.100.10'] === false && !dv(n, 'R1').nat.dyn.some(r => r.overload))],
  ['Corrige : ajoute overload à la fin de la règle pour que les postes partagent les adresses du pool grâce aux ports (PAT).', 'ip nat inside source list 1 pool PUBLIC overload', N => dv(N, 'R1').nat.dyn.some(r => r.acl === '1' && r.pool === 'PUBLIC' && r.overload), "Retape la même règle avec le mot overload à la fin : elle remplace l'ancienne."],
  ['Vide la table des traductions, puis pingue NET depuis PC3 : cette fois, ça marche.', 'clear ip nat translation *\nClique sur PC3 : ping 198.51.100.10', N => !!dv(N, 'R1').seen['clear ip nat translation'] && dv(N, 'PC3').seen['ping 198.51.100.10'] === true],
  ['Sauvegarde R1.', 'copy run start', N => S.saved(dv(N, 'R1'))],
 ],
},
{
 id: 'dhcp', n: 11, niv: 4, titre: 'Serveur DHCP et relais',
 intro: "Les PC n'ont pas d'adresse : ils attendent un serveur DHCP. R1 sera le serveur pour les deux réseaux. R2 relaiera les demandes de son réseau vers R1 (un broadcast DHCP ne traverse pas un routeur).",
 topo: '   PC1 (DHCP) ─ Fa0/1 ┐\n                      ├ [SW1] G0/1 ── G0/0 [ R1 ] G0/1 ── 10.0.0.0/30 ── G0/1 [ R2 ] G0/0 ── PC3 (DHCP)\n   PC2 (DHCP) ─ Fa0/2 ┘          192.168.10.254   .1                .2   192.168.20.254\n   Les routes statiques entre R1 et R2 sont déjà en place. DNS à distribuer : 8.8.8.8',
 devs: ['R1', 'R2', 'PC1', 'PC2', 'PC3'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.SW('SW1'), S.newPC('PC1'), S.newPC('PC2'), S.newPC('PC3')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['PC3', '', 'R2', 'g0/0']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.10.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.1 255.255.255.252', 'no shut', 'exit', 'ip route 192.168.20.0 255.255.255.0 10.0.0.2', 'end']);
  S.preset(N, 'R2', ['conf t', 'hostname R2', 'int g0/0', 'ip address 192.168.20.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.2 255.255.255.252', 'no shut', 'exit', 'ip route 192.168.10.0 255.255.255.0 10.0.0.1', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
 tasks: [
  ['Sur PC1, demande une adresse : ipconfig /renew. Sans serveur, il prend une adresse APIPA en 169.254.x.x.', 'Clique sur PC1 : ipconfig /renew', N => !!dv(N, 'PC1').seen['ipconfig /renew']],
  ['Sur R1, exclus les adresses 192.168.10.1 à 192.168.10.10 (réservées aux serveurs et imprimantes).', 'ip dhcp excluded-address 192.168.10.1 192.168.10.10', N => dv(N, 'R1').dhcp.excl.some(([a, b]) => a === ip('192.168.10.1') && b === ip('192.168.10.10'))],
  ['Crée le pool LAN10 : réseau 192.168.10.0/24, passerelle 192.168.10.254, DNS 8.8.8.8.', 'ip dhcp pool LAN10\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.254\ndns-server 8.8.8.8', N => Object.values(dv(N, 'R1').dhcp.pools).some(p => p.net === ip('192.168.10.0') && p.mask === ip('255.255.255.0') && p.gw === ip('192.168.10.254') && p.dns === ip('8.8.8.8'))],
  ['Sur PC1, refais ipconfig /renew : il doit recevoir 192.168.10.11 (la première adresse libre).', 'Clique sur PC1 : ipconfig /renew', N => dv(N, 'PC1').dhcpSrv === 'R1' && dv(N, 'PC1').ip === ip('192.168.10.11')],
  ['Sur R1, affiche les baux distribués.', 'show ip dhcp binding  (en mode privilégié, ou « do » devant en configuration)', N => !!dv(N, 'R1').seen['show ip dhcp binding']],
  ['Sur R1, crée le pool LAN20 pour le réseau de R2 : 192.168.20.0/24, passerelle 192.168.20.254, DNS 8.8.8.8.', 'ip dhcp pool LAN20\nnetwork 192.168.20.0 255.255.255.0\ndefault-router 192.168.20.254\ndns-server 8.8.8.8', N => Object.values(dv(N, 'R1').dhcp.pools).some(p => p.net === ip('192.168.20.0') && p.gw === ip('192.168.20.254'))],
  ['Sur PC3, ipconfig /renew : échec. Sur R2, active le relais DHCP sur G0/0 vers R1.', 'interface g0/0\nip helper-address 10.0.0.1\n(le relais transforme le broadcast en unicast vers le serveur)', N => I(N, 'R2', 'GigabitEthernet0/0').helper === ip('10.0.0.1')],
  ['Sur PC3, ipconfig /renew : il reçoit une adresse en 192.168.20.x. Puis pingue PC1 depuis PC3.', 'Sur PC3 : ipconfig /renew\nping 192.168.10.11', N => dv(N, 'PC3').dhcpSrv === 'R1' && dv(N, 'PC1').ip != null && dv(N, 'PC3').seen['ping ' + S.n2ip(dv(N, 'PC1').ip)] === true],
  ['Sauvegarde R1 et R2.', 'copy run start  (sur les deux)', N => allSaved(N, ['R1', 'R2'])],
 ],
},
{
 id: 'secu', n: 12, niv: 5, titre: 'SSH et sécurisation du switch',
 intro: "Administre R1 à distance en SSH seulement, depuis le poste de l'admin (PC1). Puis sécurise SW1 : ports inutilisés coupés, sécurité des ports et protection contre les switchs pirates.",
 topo: '   PC1 192.168.1.10 (admin) ─ Fa0/1 ┐\n                                    ├ [SW1] G0/1 ── G0/0 [ R1 ] 192.168.1.254\n   PC2 192.168.1.20         ─ Fa0/2 ┘',
 devs: ['R1', 'SW1', 'PC1', 'PC2'],
 make: () => { const N = S.mkNet([S.R('R1'), S.SW('SW1'), S.newPC('PC1', '192.168.1.10', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.1.20', '255.255.255.0', '192.168.1.254')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
 tasks: [
  ['Sur R1, définis le domaine tssr.lan et un compte local admin (mot de passe chiffré : Cisco123).', 'ip domain-name tssr.lan\nusername admin secret Cisco123', N => dv(N, 'R1').dom === 'tssr.lan' && !!dv(N, 'R1').users.admin && dv(N, 'R1').users.admin.secret],
  ['Génère les clés RSA (1024 bits) et active SSH version 2.', 'crypto key generate rsa\n1024   (à la question du nombre de bits)\nip ssh version 2', N => dv(N, 'R1').rsa >= 768 && dv(N, 'R1').ssh.v === 2],
  ['Sur les lignes VTY 0 à 4 : authentification par les comptes locaux, SSH uniquement.', 'line vty 0 4\nlogin local\ntransport input ssh', N => dv(N, 'R1').vty.login === 'local' && dv(N, 'R1').vty.transport === 'ssh'],
  ['Depuis PC1, connecte-toi en SSH à R1, puis tape show users et exit.', 'Clique sur PC1 : ssh -l admin 192.168.1.254\nmot de passe : Cisco123\nenable\nshow users\nexit', N => !!dv(N, 'R1').seen.sshLogin && !!dv(N, 'R1').seen['show users']],
  ['Depuis PC2, essaie telnet 192.168.1.254 : refusé, seul SSH est permis.', 'Clique sur PC2 : telnet 192.168.1.254', N => !!dv(N, 'PC2').seen['telnet 192.168.1.254'] && dv(N, 'R1').vty.transport === 'ssh'],
  ['Limite l\'accès distant au seul PC1 : ACL 5 et access-class sur les lignes VTY.', 'access-list 5 permit host 192.168.1.10\nline vty 0 4\naccess-class 5 in', N => dv(N, 'R1').vty.acl === '5' && rules(N, 'R1', '5').some(r => r.act === 'permit' && isHost(r.src, '192.168.1.10'))],
  ['Sur SW1, coupe les ports inutilisés Fa0/3 à Fa0/24.', 'interface range fa0/3 - 24\nshutdown', N => { const d = dv(N, 'SW1'); for (let k = 3; k <= 24; k++) { const i = d.ifs['FastEthernet0/' + k]; if (!i || !i.shut) return false; } return true; }],
  ['Sur Fa0/1 et Fa0/2 : mode accès, port-security (1 adresse MAC apprise en sticky, violation shutdown).', 'interface range fa0/1 - 2\nswitchport mode access\nswitchport port-security\nswitchport port-security maximum 1\nswitchport port-security mac-address sticky\nswitchport port-security violation shutdown', N => ['FastEthernet0/1', 'FastEthernet0/2'].every(n => { const p = I(N, 'SW1', n).ps; return p && p.on && p.sticky && p.max === 1 && p.viol === 'shutdown' && p.macs.length === 1; })],
  ['Sur ces deux ports, active portfast et BPDU Guard (un switch branché à la place d\'un PC coupera le port).', 'interface range fa0/1 - 2\nspanning-tree portfast\nspanning-tree bpduguard enable', N => ['FastEthernet0/1', 'FastEthernet0/2'].every(n => I(N, 'SW1', n).portfast && I(N, 'SW1', n).bpdug)],
  ['Vérifie sur SW1 : show port-security et show mac address-table.', 'show port-security\nshow mac address-table  (les adresses sticky sont STATIC)', N => !!dv(N, 'SW1').seen['show port-security'] && !!dv(N, 'SW1').seen['show mac address-table']],
  ['Sauvegarde R1 et SW1.', 'copy run start  (sur les deux)', N => allSaved(N, ['R1', 'SW1'])],
 ],
},
{
 id: 'dep1', n: 13, niv: 4, titre: 'Dépannage : PC1 ne joint plus PC2',
 intro: "Panne signalée : « PC1 n'arrive plus à joindre PC2 depuis ce matin. » Le réseau était configuré (routage statique). Trouve les 2 pannes, sans tout reconfigurer : observe d'abord, corrige ensuite.",
 topo: '   PC1 192.168.1.1 ── G0/0 [ R1 ] G0/1 ──── 10.0.0.0/8 ──── G0/1 [ R2 ] G0/0 ── PC2 192.168.2.1\n                       .254        .1                       .2          .254',
 devs: ['R1', 'R2', 'PC1', 'PC2'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.2.1', '255.255.255.0', '192.168.2.254')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['PC2', '', 'R2', 'g0/0']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.1 255.0.0.0', 'shutdown', 'exit', 'ip route 192.168.2.0 255.255.255.0 10.0.0.2', 'end']);
  S.preset(N, 'R2', ['conf t', 'hostname R2', 'int g0/0', 'ip address 192.168.2.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.2 255.0.0.0', 'no shut', 'exit', 'ip route 192.168.1.0 255.255.255.0 10.0.0.3', 'end']); return N; },
 tasks: [
  ['Constate la panne : depuis PC1, pingue PC2.', 'Clique sur PC1 : ping 192.168.2.1 (échec)', N => dv(N, 'PC1').seen['ping 192.168.2.1'] !== undefined],
  ['Sur R1, vérifie l\'état des interfaces.', 'show ip interface brief\n→ G0/1 est « administratively down »', N => !!dv(N, 'R1').seen['show ip interface brief']],
  ['Corrige la 1re panne sur R1.', 'Solution : interface g0/1\nno shutdown', N => !I(N, 'R1', 'GigabitEthernet0/1').shut],
  ['Depuis R1, pingue R2 (10.0.0.2), puis regarde la table de routage de R2.', 'ping 10.0.0.2 sur R1 (réussite)\nshow ip route sur R2\n→ la route vers 192.168.1.0 passe par 10.0.0.3, qui n\'existe pas', N => !!dv(N, 'R1').seen['ping 10.0.0.2'] && !!dv(N, 'R2').seen['show ip route']],
  ['Corrige la 2e panne sur R2 : la route de retour.', 'Solution :\nno ip route 192.168.1.0 255.255.255.0 10.0.0.3\nip route 192.168.1.0 255.255.255.0 10.0.0.1', N => route(N, 'R2', '192.168.1.0', '255.255.255.0', '10.0.0.1') && !route(N, 'R2', '192.168.1.0', '255.255.255.0', '10.0.0.3')],
  ['Vérifie : PC1 joint PC2.', 'Clique sur PC1 : ping 192.168.2.1', N => dv(N, 'PC1').seen['ping 192.168.2.1'] === true],
  ['Sauvegarde les deux routeurs.', 'copy run start  (sur R1 et sur R2)', N => allSaved(N, ['R1', 'R2']) && !I(N, 'R1', 'GigabitEthernet0/1').shut && route(N, 'R2', '192.168.1.0', '255.255.255.0', '10.0.0.1')],
 ],
},
{
 id: 'dep2', n: 14, niv: 4, titre: 'Dépannage : VLAN coupé entre deux switchs',
 intro: "Panne signalée : « PC1 et PC3 sont tous les deux au service COMPTA (VLAN 10) mais ne se voient pas. » Les VLAN et le trunk existent déjà. Trouve les 2 erreurs de configuration.",
 topo: '   PC1 V10 192.168.10.1 ─ Fa0/1 [ SW1 ] G0/1 ═══ trunk ═══ G0/1 [ SW2 ] Fa0/1 ─ PC3 V10 192.168.10.3\n   PC2 V20 192.168.20.1 ─ Fa0/2                                   Fa0/2 ─ PC4 V20 192.168.20.3',
 devs: ['SW1', 'SW2', 'PC1', 'PC3', 'PC2', 'PC4'],
 make: () => { const N = S.mkNet([S.SW('SW1'), S.SW('SW2'), S.newPC('PC1', '192.168.10.1', '255.255.255.0'), S.newPC('PC2', '192.168.20.1', '255.255.255.0'), S.newPC('PC3', '192.168.10.3', '255.255.255.0'), S.newPC('PC4', '192.168.20.3', '255.255.255.0')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['PC3', '', 'SW2', 'f0/1'], ['PC4', '', 'SW2', 'f0/2'], ['SW1', 'g0/1', 'SW2', 'g0/1']]);
  const base = s => ['conf t', 'hostname ' + s, 'vlan 10', 'name COMPTA', 'vlan 20', 'name RH', 'int f0/1', 'switchport mode access', 'switchport access vlan 10', 'int f0/2', 'switchport mode access', 'switchport access vlan 20', 'int g0/1', 'switchport mode trunk'];
  S.preset(N, 'SW1', [...base('SW1'), 'switchport trunk allowed vlan 20', 'end']);
  S.preset(N, 'SW2', [...base('SW2'), 'int f0/1', 'switchport access vlan 20', 'end']); return N; },
 tasks: [
  ['Constate la panne : PC1 ne joint pas PC3, mais PC2 joint PC4.', 'Sur PC1 : ping 192.168.10.3 (échec)\nSur PC2 : ping 192.168.20.3 (réussite) → le trunk fonctionne, mais pas pour le VLAN 10', N => dv(N, 'PC1').seen['ping 192.168.10.3'] !== undefined && dv(N, 'PC2').seen['ping 192.168.20.3'] !== undefined],
  ['Sur SW2, vérifie dans quel VLAN est le port de PC3.', 'show vlan brief\n→ Fa0/1 est dans le VLAN 20 au lieu du 10', N => !!dv(N, 'SW2').seen['show vlan brief']],
  ['Corrige le port de PC3 sur SW2.', 'Solution : interface f0/1\nswitchport access vlan 10', N => access(N, 'SW2', 'FastEthernet0/1', 10)],
  ['Vérifie les trunks : quels VLAN sont autorisés ?', 'show interfaces trunk  (sur SW1)\n→ seul le VLAN 20 est autorisé', N => !!dv(N, 'SW1').seen['show interfaces trunk']],
  ['Autorise le VLAN 10 sur le trunk de SW1, sans retirer le 20.', 'Solution : interface g0/1\nswitchport trunk allowed vlan add 10\n(ou switchport trunk allowed vlan 10,20)', N => { const a = I(N, 'SW1', 'GigabitEthernet0/1').allowed; return trunk(N, 'SW1', 'GigabitEthernet0/1') && (a == null || (a.includes(10) && a.includes(20))); }],
  ['Vérifie : PC1 joint PC3, et PC2 joint toujours PC4.', 'Sur PC1 : ping 192.168.10.3\nSur PC2 : ping 192.168.20.3', N => pingOk(N, 'PC1', '192.168.10.3') && pingOk(N, 'PC2', '192.168.20.3') && dv(N, 'PC1').seen['ping 192.168.10.3'] === true],
  ['Sauvegarde les deux switchs.', 'copy run start  (sur SW1 et sur SW2)', N => allSaved(N, ['SW1', 'SW2']) && access(N, 'SW2', 'FastEthernet0/1', 10)],
 ],
},
{
 id: 'dep3', n: 15, niv: 5, titre: 'Dépannage : pas d\'adresse DHCP',
 intro: "Panne signalée : « PC3 n'a pas d'adresse, et quand il en avait une, il ne sortait pas de son réseau. » R1 est le serveur DHCP des deux réseaux ; R2 relaie. Trouve les 2 erreurs.",
 topo: '   PC1 192.168.10.10 (fixe) ─ G0/0 [ R1 ] G0/1 ── 10.0.0.0/30 ── G0/1 [ R2 ] G0/0 ── PC3 (DHCP)\n                       192.168.10.254   .1                .2   192.168.20.254\n   R1 : pools DHCP LAN10 et LAN20. R2 : relais DHCP sur G0/0.',
 devs: ['R1', 'R2', 'PC3', 'PC1'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.newPC('PC1', '192.168.10.10', '255.255.255.0', '192.168.10.254'), S.newPC('PC3')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['PC3', '', 'R2', 'g0/0']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.10.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.1 255.255.255.252', 'no shut', 'exit', 'ip route 192.168.20.0 255.255.255.0 10.0.0.2', 'ip dhcp excluded-address 192.168.10.1 192.168.10.10', 'ip dhcp excluded-address 192.168.20.250 192.168.20.254', 'ip dhcp pool LAN10', 'network 192.168.10.0 255.255.255.0', 'default-router 192.168.10.254', 'dns-server 8.8.8.8', 'exit', 'ip dhcp pool LAN20', 'network 192.168.20.0 255.255.255.0', 'default-router 192.168.20.1', 'dns-server 8.8.8.8', 'end']);
  S.preset(N, 'R2', ['conf t', 'hostname R2', 'int g0/0', 'ip address 192.168.20.254 255.255.255.0', 'ip helper-address 10.0.0.9', 'no shut', 'int g0/1', 'ip address 10.0.0.2 255.255.255.252', 'no shut', 'exit', 'ip route 192.168.10.0 255.255.255.0 10.0.0.1', 'end']); return N; },
 tasks: [
  ['Constate la panne : sur PC3, ipconfig /renew donne une adresse APIPA (169.254.x.x).', 'Clique sur PC3 : ipconfig /renew', N => !!dv(N, 'PC3').seen['ipconfig /renew']],
  ['Sur R2, regarde la configuration de l\'interface G0/0.', 'show running-config\n→ ip helper-address 10.0.0.9 : ce n\'est pas l\'adresse de R1', N => !!dv(N, 'R2').seen['show running-config']],
  ['Corrige le relais DHCP sur R2.', 'Solution : interface g0/0\nno ip helper-address\nip helper-address 10.0.0.1', N => I(N, 'R2', 'GigabitEthernet0/0').helper === ip('10.0.0.1')],
  ['Sur PC3, renouvelle l\'adresse, puis pingue PC1 : ça échoue encore. Regarde la passerelle reçue.', 'ipconfig /renew\nping 192.168.10.10 (échec)\nipconfig → passerelle 192.168.20.1 : ce n\'est pas R2 (192.168.20.254)', N => dv(N, 'PC3').dhcpSrv === 'R1' && dv(N, 'PC3').seen['ping 192.168.10.10'] !== undefined],
  ['Sur R1, corrige la passerelle distribuée par le pool LAN20.', 'Solution : ip dhcp pool LAN20\ndefault-router 192.168.20.254', N => Object.values(dv(N, 'R1').dhcp.pools).some(p => p.net === ip('192.168.20.0') && p.gw === ip('192.168.20.254'))],
  ['Sur PC3, renouvelle l\'adresse et pingue PC1.', 'ipconfig /renew\nping 192.168.10.10', N => dv(N, 'PC3').gw === ip('192.168.20.254') && dv(N, 'PC3').seen['ping 192.168.10.10'] === true],
  ['Sauvegarde R1 et R2.', 'copy run start  (sur les deux)', N => allSaved(N, ['R1', 'R2']) && I(N, 'R2', 'GigabitEthernet0/0').helper === ip('10.0.0.1')],
 ],
},
{
 id: 'dep4', n: 16, niv: 5, titre: 'Dépannage : plus personne n\'accède au serveur',
 intro: "Panne signalée : « Depuis qu'un collègue a ajouté une ACL pour bloquer PC2, plus personne n'accède au serveur. » PC2 doit rester bloqué, PC1 doit retrouver l'accès.",
 topo: '   PC1 192.168.1.10 ─ Fa0/1 ┐\n                           ├ [SW1] G0/1 ── G0/0 [ R1 ] G0/1 ── SRV 192.168.2.100 (serveur web)\n   PC2 192.168.1.20 ─ Fa0/2 ┘          192.168.1.254    192.168.2.254',
 devs: ['R1', 'PC1', 'PC2', 'SRV'],
 make: () => { const N = S.mkNet([S.R('R1'), S.SW('SW1'), S.newPC('PC1', '192.168.1.10', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.1.20', '255.255.255.0', '192.168.1.254'), S.newPC('SRV', '192.168.2.100', '255.255.255.0', '192.168.2.254', true)], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['SRV', '', 'R1', 'g0/1']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 192.168.2.254 255.255.255.0', 'ip access-group 10 out', 'no shut', 'exit', 'access-list 10 deny host 192.168.1.20', 'end']); S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'end']); return N; },
 tasks: [
  ['Constate la panne : PC1 ne joint plus le serveur.', 'Clique sur PC1 : ping 192.168.2.100 (échec)', N => dv(N, 'PC1').seen['ping 192.168.2.100'] !== undefined],
  ['Sur R1, affiche les ACL.', 'show access-lists\n→ une seule règle « deny » : à la fin de chaque ACL, un « deny any » implicite bloque tout le reste', N => !!dv(N, 'R1').seen['show access-lists']],
  ['Corrige l\'ACL 10 sans retirer la règle qui bloque PC2.', 'Solution : access-list 10 permit any\n(elle s\'ajoute après le deny)', N => { const r = rules(N, 'R1', '10'); return r.length >= 2 && r[0].act === 'deny' && isHost(r[0].src, '192.168.1.20') && r.some(x => x.act === 'permit' && x.src.any); }],
  ['Vérifie : PC1 joint le serveur et ouvre le site web ; PC2 reste bloqué.', 'Sur PC1 : ping 192.168.2.100 et curl http://192.168.2.100\nSur PC2 : ping 192.168.2.100 (échec)', N => dv(N, 'PC1').seen['ping 192.168.2.100'] === true && dv(N, 'PC1').seen['curl 192.168.2.100'] === true && dv(N, 'PC2').seen['ping 192.168.2.100'] === false],
  ['Sauvegarde R1.', 'copy run start', N => S.saved(dv(N, 'R1')) && rules(N, 'R1', '10').some(x => x.act === 'permit' && x.src.any)],
 ],
},
{
 id: 'dephsrp', niv: 5, titre: 'Dépannage : HSRP ne joue pas son rôle',
 intro: "Panne signalée : « R1 est réparé depuis ce matin, mais tout le trafic passe encore par R3. Et pendant la maintenance de R3, le poste PC-C a perdu Internet alors que R1 marchait. » HSRP est en place (groupe 1, adresse virtuelle 192.168.1.254, R1 priorité 150). Trouve les 2 erreurs.",
 get topo() { return tpTopo() + '\n   HSRP groupe 1 sur G0/1 de R1 et R3, adresse virtuelle 192.168.1.254.'; },
 devs: ['R1', 'R3', 'S1', 'PC-A', 'PC-C', 'R2', 'S3'],
 make: () => { const N = tpNet(true);
  S.preset(N, 'R1', ['conf t', 'interface g0/1', 'standby 1 ip ' + VIP, 'standby 1 priority 150', 'end']);
  S.preset(N, 'R3', ['conf t', 'interface g0/1', 'standby 1 ip ' + VIP, 'end']);
  S.build(N); for (const k of Object.keys(N.fhrp || {})) if (k.startsWith('hsrp|')) N.fhrp[k].active = 'R3';
  dv(N, 'PC-C').gw = ip('192.168.1.3'); return N; },
 tasks: [
  ['Constate : sur R1, affiche l\'état HSRP. R1 a la priorité 150, pourtant il n\'est pas Active.', 'show standby brief  (sur R1, en mode privilégié)\n→ R1 : Pri 150, State Standby, pas de lettre « P ». R3 est Active.\nCause : sans preempt, le routeur actif garde sa place même quand un routeur de plus haute priorité revient.', N => !!(dv(N, 'R1').seen['show standby brief'] || dv(N, 'R1').seen['show standby'])],
  ['Corrige R1 pour qu\'il reprenne sa place de routeur actif (maintenant et après chaque panne).', 'Solution : interface g0/1\nstandby 1 preempt\n→ R1 repasse Active (show standby brief : lettre P).', N => fh(N, 'R1', 'hsrp').pre && fhAct(N, 'hsrp') === 'R1'],
  ['Sur PC-C, regarde la passerelle configurée.', 'Clique sur PC-C : ipconfig\n→ passerelle 192.168.1.3 : c\'est l\'adresse réelle de R3, pas l\'adresse virtuelle. Quand R3 s\'arrête, PC-C n\'a plus de passerelle, même si R1 marche.', N => !!dv(N, 'PC-C').seen['ipconfig']],
  ['Corrige la passerelle de PC-C.', `Solution (sur PC-C) : netsh interface ip set address "Ethernet" static 192.168.1.33 255.255.255.0 ${VIP}\nMême adresse, même masque ; la passerelle devient l'adresse virtuelle HSRP.`, N => gwOk(N, 'PC-C')],
  ['Teste la redondance : sur S1, éteins F0/5 (R1 « débranché »), pingue 209.165.200.225 depuis PC-A et PC-C, puis rallume F0/5.', `Sur S1 : interface f0/5 puis shutdown\nSur PC-A et sur PC-C : ping ${TPN}   → réponses, via R3\nSur S1 : no shutdown\nSur R1 : show standby brief   → de nouveau Active, grâce à preempt.`, N => stick(N, 'dh5', n => f05(n) && dv(n, 'PC-A').seen['via ' + TPN] === vR3 && dv(n, 'PC-C').seen['ping ' + TPN + ' gw ' + VIP] === true) && !f05(N) && fhAct(N, 'hsrp') === 'R1'],
  ['Sauvegarde R1.', 'copy run start  (sur R1)', N => allSaved(N, ['R1']) && fh(N, 'R1', 'hsrp').pre],
 ],
},
{
 id: 'depros', niv: 4, titre: 'Dépannage : routage inter-VLAN en panne',
 intro: "Panne signalée : « Les PC du VLAN 10 et du VLAN 20 ne se joignent plus, et le VLAN 20 ne joint même pas sa passerelle. » Le router-on-a-stick est déjà configuré. Trouve les 2 erreurs, en observant avant de corriger.",
 topo: '   PC1 V10 192.168.10.1 ─ Fa0/1 ┐\n                               ├ [ SW1 ] G0/1 ═══ trunk ═══ G0/0 [ R1 ]\n   PC2 V20 192.168.20.1 ─ Fa0/2 ┘                       G0/0.10 : 192.168.10.254\n                                                         G0/0.20 : 192.168.20.254',
 devs: ['R1', 'SW1', 'PC1', 'PC2'],
 make: () => { const N = S.mkNet([S.SW('SW1'), S.R('R1'), S.newPC('PC1', '192.168.10.1', '255.255.255.0', '192.168.10.254'), S.newPC('PC2', '192.168.20.1', '255.255.255.0', '192.168.20.254')], [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']]);
  S.preset(N, 'SW1', ['conf t', 'hostname SW1', 'vlan 10', 'vlan 20', 'int f0/1', 'switchport mode access', 'switchport access vlan 10', 'int f0/2', 'switchport mode access', 'switchport access vlan 20', 'int g0/1', 'switchport mode trunk', 'end']);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0.10', 'encapsulation dot1q 10', 'ip address 192.168.10.254 255.255.255.0', 'int g0/0.20', 'encapsulation dot1q 30', 'ip address 192.168.20.254 255.255.255.0', 'end']); return N; },
 tasks: [
  ['Constate : PC1 ne joint même pas sa passerelle 192.168.10.254.', 'Clique sur PC1 : ping 192.168.10.254 (échec)', N => dv(N, 'PC1').seen['ping 192.168.10.254'] !== undefined],
  ['Sur R1, vérifie l\'état des interfaces.', 'show ip interface brief\n→ GigabitEthernet0/0 est « administratively down », et ses sous-interfaces sont down avec elle.', N => !!dv(N, 'R1').seen['show ip interface brief']],
  ['Corrige l\'interface physique de R1.', 'Solution : interface g0/0\nno shutdown\nLes sous-interfaces dépendent de l\'interface physique. Sur un routeur, les interfaces sont éteintes par défaut.', N => !I(N, 'R1', 'GigabitEthernet0/0').shut],
  ['PC1 joint maintenant sa passerelle, mais pas PC2. Depuis PC2, pingue 192.168.20.254, puis regarde la configuration de G0/0.20 sur R1.', 'Sur PC2 : ping 192.168.20.254 (échec)\nSur R1 : show running-config, partie interface GigabitEthernet0/0.20\n→ encapsulation dot1Q 30, alors que PC2 est dans le VLAN 20 : la sous-interface attend des trames étiquetées 30.', N => dv(N, 'PC2').seen['ping 192.168.20.254'] !== undefined && !!dv(N, 'R1').seen['show running-config']],
  ['Corrige la sous-interface G0/0.20.', 'Solution : interface g0/0.20\nencapsulation dot1q 20\nPuis vérifie que l\'adresse 192.168.20.254 est toujours là (show ip interface brief).', N => I(N, 'R1', 'GigabitEthernet0/0.20').encap === 20 && hasIp(N, 'R1', 'GigabitEthernet0/0.20', '192.168.20.254', '255.255.255.0')],
  ['Vérifie : PC1 joint PC2.', 'Sur PC1 : ping 192.168.20.1', N => dv(N, 'PC1').seen['ping 192.168.20.1'] === true],
  ['Sauvegarde R1.', 'copy run start  (sur R1)', N => allSaved(N, ['R1']) && I(N, 'R1', 'GigabitEthernet0/0.20').encap === 20],
 ],
},
{
 id: 'depospf', niv: 5, titre: 'Dépannage : OSPF sans voisins',
 intro: "Panne signalée : « Depuis une modification d'hier soir, PC1 ne joint plus PC3 ni Internet. » OSPF est configuré sur les trois routeurs (processus 1). Trouve les 2 erreurs : un routeur qui n'envoie plus de Hello, et un lien mal annoncé.",
 topo: '   PC1 192.168.1.1 ─ [R1] ── 10.0.0.0/30 ── [R2] ── 10.0.0.4/30 ── [R3] ── 203.0.113.0/30 ── [FAI] Lo0 8.8.8.8\n              G0/0 .254  G0/1 .1          .2 G0/1  S0/0/0 .5    .6 S0/0/0  G0/1 .2           .1\n                                   R2 G0/0 : 192.168.2.254/24       R3 G0/0 : 192.168.3.254/24 ─ PC3 192.168.3.1\n   Tout doit être dans la zone 0. R3 diffuse la route par défaut vers le FAI.',
 devs: ['R1', 'R2', 'R3', 'PC1', 'PC3', 'FAI'],
 make: () => { const N = S.mkNet([S.R('R1'), S.R('R2'), S.R('R3'), S.R('FAI'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254'), S.newPC('PC3', '192.168.3.1', '255.255.255.0', '192.168.3.254')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 's0/0/0', 'R3', 's0/0/0'], ['PC3', '', 'R3', 'g0/0'], ['R3', 'g0/1', 'FAI', 'g0/1']]);
  S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 10.0.0.1 255.255.255.252', 'no shut', 'exit', 'router ospf 1', 'router-id 1.1.1.1', 'network 192.168.1.0 0.0.0.255 area 0', 'network 10.0.0.0 0.0.0.3 area 0', 'passive-interface g0/0', 'passive-interface g0/1', 'end']);
  S.preset(N, 'R2', ['conf t', 'hostname R2', 'int g0/1', 'ip address 10.0.0.2 255.255.255.252', 'no shut', 'int s0/0/0', 'ip address 10.0.0.5 255.255.255.252', 'clock rate 64000', 'no shut', 'int g0/0', 'ip address 192.168.2.254 255.255.255.0', 'no shut', 'exit', 'router ospf 1', 'router-id 2.2.2.2', 'network 10.0.0.0 0.0.0.3 area 0', 'network 10.0.0.4 0.0.0.3 area 1', 'network 192.168.2.0 0.0.0.255 area 0', 'passive-interface g0/0', 'end']);
  S.preset(N, 'R3', ['conf t', 'hostname R3', 'int s0/0/0', 'ip address 10.0.0.6 255.255.255.252', 'no shut', 'int g0/0', 'ip address 192.168.3.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 203.0.113.2 255.255.255.252', 'no shut', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'router ospf 1', 'router-id 3.3.3.3', 'network 10.0.0.4 0.0.0.3 area 0', 'network 192.168.3.0 0.0.0.255 area 0', 'passive-interface g0/0', 'default-information originate', 'end']);
  S.preset(N, 'FAI', ['conf t', 'hostname FAI', 'int g0/1', 'ip address 203.0.113.1 255.255.255.252', 'no shut', 'int loopback0', 'ip address 8.8.8.8 255.255.255.255', 'exit', 'ip route 192.168.0.0 255.255.0.0 203.0.113.2', 'ip route 10.0.0.0 255.0.0.0 203.0.113.2', 'end']); return N; },
 tasks: [
  ['Constate : PC1 ne joint pas PC3.', 'Clique sur PC1 : ping 192.168.3.1 (échec)', N => dv(N, 'PC1').seen['ping 192.168.3.1'] !== undefined],
  ['Sur R2, affiche les voisins OSPF : il devrait en avoir deux (R1 et R3).', 'show ip ospf neighbor  (sur R2)\n→ aucun voisin : les deux liens de R2 posent problème.', N => !!dv(N, 'R2').seen['show ip ospf neighbor']],
  ['Sur R1, cherche pourquoi il n\'est pas voisin de R2.', 'show ip protocols  (sur R1)\n→ Passive Interface(s) : GigabitEthernet0/0 et GigabitEthernet0/1.\nG0/1 est le lien vers R2 : une interface passive n\'envoie plus de Hello, donc pas de voisin.', N => !!dv(N, 'R1').seen['show ip protocols']],
  ['Corrige R1, en laissant G0/0 (côté PC) passive.', 'Solution : router ospf 1\nno passive-interface g0/1\n→ message %OSPF-5-ADJCHG … FULL', N => { const o = dv(N, 'R1').ospf; return !!o && !o.passive.includes('GigabitEthernet0/1') && o.passive.includes('GigabitEthernet0/0'); }],
  ['R1 et R2 sont voisins, mais R2 ne voit toujours pas R3. Compare, sur R2 et sur R3, la ligne network du lien 10.0.0.4/30.', 'show ip protocols  (sur R2, puis sur R3)\n→ R2 annonce 10.0.0.4 0.0.0.3 dans la zone 1, R3 dans la zone 0.\nLes deux interfaces d\'un même lien doivent être dans la même zone.', N => !!dv(N, 'R2').seen['show ip protocols'] && !!(dv(N, 'R3').seen['show ip protocols'] || dv(N, 'R3').seen['show running-config'])],
  ['Corrige la zone sur R2.', 'Solution : router ospf 1\nno network 10.0.0.4 0.0.0.3 area 1\nnetwork 10.0.0.4 0.0.0.3 area 0\n(retire d\'abord l\'ancienne ligne)', N => ospfNet(N, 'R2', '10.0.0.4', '0.0.0.3', 0) && !ospfNet(N, 'R2', '10.0.0.4', '0.0.0.3', 1)],
  ['Vérifie : R2 a deux voisins, et PC1 joint PC3 et Internet.', 'show ip ospf neighbor  (sur R2)\nSur PC1 : ping 192.168.3.1 puis ping 8.8.8.8', N => (S.build(N).ospf.nb.R2 || []).length === 2 && dv(N, 'PC1').seen['ping 192.168.3.1'] === true && dv(N, 'PC1').seen['ping 8.8.8.8'] === true],
  ['Sauvegarde R1 et R2.', 'copy run start  (sur R1 et sur R2)', N => allSaved(N, ['R1', 'R2']) && ospfNet(N, 'R2', '10.0.0.4', '0.0.0.3', 0)],
 ],
},
eiLab('eialea', 4, 'Lab aléatoire EIGRP : construire', null, false),
eiLab('eidepa', 5, 'Lab aléatoire EIGRP : dépanner', null, true),
DEFI,
{
 id: 'libre', n: 17, niv: 0, titre: 'Bac à sable',
 intro: "Aucune consigne : entraîne-toi librement. Tout est vierge.",
 topo: '   PC1 192.168.1.1/24 (passerelle .254) ─ Fa0/1 [ SW1 ] G0/1 ─ G0/0 [ R1 ] G0/1 ─ G0/1 [ R2 ] G0/0 ─ PC2 192.168.2.1/24 (passerelle .254)',
 devs: ['R1', 'R2', 'SW1', 'PC1', 'PC2'],
 make: () => S.mkNet([S.R('R1'), S.R('R2'), S.SW('SW1'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254'), S.newPC('PC2', '192.168.2.1', '255.255.255.0', '192.168.2.254')], [['PC1', '', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['PC2', '', 'R2', 'g0/0']]),
 tasks: [],
},
];
LABS.forEach((l, i) => { l.n = i + 1; });
// La tâche finale « Sauvegarde » ne compte que si toutes les autres tâches sont réussies
// (sinon elle paraîtrait validée dès le départ : la configuration de départ est déjà sauvegardée).
for (const L of LABS) { const T = L.tasks, last = T[T.length - 1]; if (last && /copy run start/.test(last[1])) { const ok = last[2], prev = T.slice(0, -1); last[2] = N => ok(N) && prev.every(t => { try { return !!t[2](N); } catch (e) { return false; } }); } }
return { LABS, eiRandom, eiNet, eiTasks, EI_FIX, netTxt, wildTxt, NOTIONS, MODES, CMD_DOC, cmdsOf, autoRappel, solExplain, recap, coach, before };
})();
if (typeof module !== 'undefined') { module.exports.LABS = CiscoLabs.LABS; module.exports.Labs = CiscoLabs; }

/* =====================================================================
   Schéma des labs Cisco : dessin original (aucune image de Packet Tracer), calculé sur le réseau du lab et redessiné après chaque commande.
   Plein = câble droit, tirets = croisé, zigzag = série. Voyant de chaque port : triangle = allumé, carré = éteint.
   Mise en page en arbre à partir de la plus longue chaîne de routeurs et de switchs.
   ===================================================================== */
const CiscoSchema = (() => {
  const S = CiscoSim, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let N = null, lab = null;
  const SHN = n => n.replace(/^GigabitEthernet/, 'Gi').replace(/^FastEthernet/, 'Fa').replace(/^Serial/, 'Se').replace(/^Loopback/, 'Lo').replace(/^Vlan/, 'Vlan');
  const ipTxt = i => i && i.ip != null ? `${S.n2ip(i.ip)}/${S.plen(i.mask)}` : '';
  function schLayout(ids, links, TB) {
    const inf = id => N.devs[id] && N.devs[id].kind !== 'pc', adj = {}; for (const id of ids) adj[id] = [];
    for (const [a, , b] of links) { if (adj[a] && adj[b]) { adj[a].push(b); adj[b].push(a); } }
    const bfs = (s, ok) => { const d = { [s]: 0 }, p = {}, Q = [s]; while (Q.length) { const u = Q.shift(); for (const v of adj[u]) if (ok(v) && !(v in d)) { d[v] = d[u] + 1; p[v] = u; Q.push(v); } } return { d, p }; };
    const pos = {}; let x0 = 0; const uw = id => inf(id) ? 200 : 160;
    const comps = []; const seen = new Set();
    for (const id of ids) if (!seen.has(id)) { const c = Object.keys(bfs(id, () => true).d); c.forEach(x => seen.add(x)); comps.push(c); }
    /* quatre appareils en anneau : dessinés en carré, ce qui pend à chaque coin part vers l'extérieur */
    const carre = infs => {
      for (const a of infs) for (const b of adj[a].filter(inf)) for (const c of adj[b].filter(v => inf(v) && v !== a && !adj[a].includes(v))) {
        const d = adj[c].find(v => inf(v) && v !== b && adj[v].includes(a) && !adj[b].includes(v)); if (!d) continue;
        const A = [a, b, c, d], out = [];
        const ok = A.every((u, i) => { const dir = i === 0 || i === 3 ? -1 : 1, y = i < 2 ? 0 : 1; let x = dir * 125, av = null, cur = u; out.push([u, x, y]);
          for (;;) { const n = adj[cur].filter(v => v !== av && !A.includes(v)); if (!n.length) return true; if (n.length > 1) return false; av = cur; cur = n[0]; x += dir * 205; out.push([cur, x, y]); } });
        if (ok) return out;
      }
      return null;
    };
    for (const comp of comps) {
      const infs = comp.filter(inf); let path = [comp[0]];
      const car = carre(infs); if (car) { car.forEach(([id, x, y]) => { pos[id] = { x, y }; }); const ids2 = car.map(c => c[0]), g = Math.min(...ids2.map(id => pos[id].x - uw(id) / 2)); ids2.forEach(id => { pos[id].x += x0 - g; }); x0 = Math.max(...ids2.map(id => pos[id].x + uw(id) / 2)) + 30; continue; }
      if (infs.length) { const far = (s) => { const r = bfs(s, inf); let m = s; for (const k in r.d) if (r.d[k] > r.d[m]) m = k; return [m, r]; };
        const [a] = far(infs[0]), [b, r] = far(a); path = [b]; while (path[0] !== a) path.unshift(r.p[path[0]]); }
      /* un PC seul au bout de la chaîne reste sur la même ligne (PC1 — R1 — R2 — PC2) */
      const pont = v => inf(v) && path.some((p, i) => path[i + 1] && adj[v].includes(p) && adj[v].includes(path[i + 1]));
      const lone = e => { if (path.length > 1 && !inf(e)) return null; const h = adj[e].filter(v => !path.includes(v) && !pont(v)); return h.length === 1 && !inf(h[0]) ? h[0] : null; };
      { const s = lone(path[0]); if (s) path.unshift(s); const e = path.length > 1 && lone(path[path.length - 1]); if (e) path.push(e); }
      const ord = id => { const k = lab.devs.indexOf(id); return k < 0 ? 99 : k; };
      const fi = path.find(inf), la = [...path].reverse().find(inf); if (fi && la && ord(la) < ord(fi)) path.reverse();
      /* arbre : chaque appareil hors chaîne est rattaché au premier voisin qui le trouve (routeurs / switchs d'abord) */
      const kids = {}, par = {}; path.forEach(p => { kids[p] = []; par[p] = null; });
      let Q = [...path]; const inT = new Set(path);
      for (const pass of [inf, () => true]) { let i = 0; Q = [...inT]; while (i < Q.length) { const u = Q[i++]; for (const v of adj[u].slice().sort()) if (!inT.has(v) && pass(v)) { inT.add(v); kids[u].push(v); kids[v] = []; par[v] = u; Q.push(v); } } }
      const W = id => Math.max(uw(id), kids[id].reduce((s, k) => s + W(k), 0));
      const put = (id, x, depth) => { const w = W(id); pos[id] = { x: x + w / 2, y: depth }; let cx = x; for (const k of kids[id]) { put(k, cx, depth + 1); cx += W(k); } };
      /* triangle : un routeur relié à deux appareils voisins de la chaîne se dessine entre eux, une ligne plus bas */
      const bridge = {}; path.forEach((p, i) => { const nx = path[i + 1]; if (!nx) return; for (const v of kids[p].slice()) if (inf(v) && adj[v].includes(nx)) { kids[p] = kids[p].filter(x => x !== v); (bridge[p] = bridge[p] || []).push(v); } });
      /* un PC seul sous un appareil du 2e étage se dessine à côté, pas dessous : le schéma reste bas */
      const cote = [], range = (u, dir) => { if (inf(u) && kids[u].length === 1 && !inf(kids[u][0])) { cote.push([kids[u][0], u, dir]); kids[u] = []; } };
      const bout = [path.find(inf), [...path].reverse().find(inf)];
      Object.values(bridge).flat().forEach(v => range(v, 1)); bout.forEach((p, i) => { if (p && kids[p].length === 1 && (i === 0 || p !== bout[0])) range(kids[p][0], i ? 1 : -1); });
      const x1 = x0;
      for (const p of path) { put(p, x0, 0); x0 += W(p); for (const v of bridge[p] || []) { const D = Math.max(400, W(v)); put(v, x0 - 100 + D / 2 - W(v) / 2, 1); x0 += D - 200; } }
      for (const [pc, u, dir] of cote) pos[pc] = { x: pos[u].x + dir * 180, y: pos[u].y };
      const mes = comp.filter(id => pos[id]), g = Math.min(...mes.map(id => pos[id].x - uw(id) / 2)); mes.forEach(id => { pos[id].x += x1 - g; });
      x0 = Math.max(...mes.map(id => pos[id].x + uw(id) / 2)) + 30;
    }
    const maxD = Math.max(0, ...Object.values(pos).map(p => p.y));
    /* hauteur d'une ligne : textes sous les appareils, puis place des noms de ports */
    const bas = d => Math.max(0, ...Object.keys(pos).filter(id => pos[id].y === d).map(id => TB[id])), Y = [40];
    for (let d = 1; d <= maxD; d++) Y[d] = Y[d - 1] + bas(d - 1) + (Object.keys(pos).some(id => pos[id].y === d && inf(id)) ? 116 : 78);
    const h = Y[maxD] + bas(maxD) + 8; for (const id in pos) pos[id].y = Y[pos[id].y];
    return { pos, w: Math.max(x0 - 30, 300), h };
  }
  /* Le même schéma tourné : la chaîne descend, ce qui pend part vers la droite. Pour une colonne plus haute que large. */
  function tourne({ pos: pos0 }, links, TB) {
    const pos = {}; for (const id in pos0) pos[id] = { ...pos0[id] };
    const inf = id => N.devs[id].kind !== 'pc', rt = id => N.devs[id].kind === 'router', ids = Object.keys(pos), ys = [...new Set(ids.map(id => pos[id].y))].sort((a, b) => a - b), col = id => ys.indexOf(pos[id].y);
    const lies = (a, b) => links.some(l => (l[0] === a && l[2] === b) || (l[0] === b && l[2] === a)), CW = links.some(([a, , b]) => col(a) !== col(b) && (rt(a) || rt(b))) ? 250 : 210;
    /* seul à droite de son appareil : à la même hauteur que lui, la liaison est droite et ses textes ont la place */
    const vois = (id, d) => [...new Set(links.flatMap(l => l[0] === id ? [l[2]] : l[2] === id ? [l[0]] : []))].filter(v => pos[v] && col(v) === col(id) + d); let pont = false;
    for (const id of ids.slice().sort((a, b) => col(a) - col(b))) { const G = vois(id, -1).sort((a, b) => pos[a].x - pos[b].x); if (!G.length) continue; if (rt(id) && G.length > 1) pont = true; if (vois(G[0], 1).length === 1) { const dx = pos[G[0]].x - pos[id].x; for (const k of [id, ...vois(id, 0).filter(v => !inf(v))]) pos[k].x += dx; } }
    const bas = {}, Q = {}; let y = 40, x0 = null;
    for (const x of [...new Set(ids.map(id => Math.round(pos[id].x)))].sort((a, b) => a - b)) {
      const L = ids.filter(id => Math.round(pos[id].x) === x); if (x0 != null) y += (x - x0) * .35; x0 = x;
      for (const id of L) { const u = bas[col(id)]; if (u) y = Math.max(y, Q[u].y + TB[u] + (!lies(u, id) ? 45 : inf(id) ? inf(u) ? 116 : 88 : 82)); }
      for (const id of L) { Q[id] = { x: (pont ? 140 : 75) + col(id) * (pont ? 330 : CW), y }; bas[col(id)] = id; }
    }
    const der = ys.length - 1, large = links.some(([a, , b]) => col(a) === der && col(b) === der && (rt(a) || rt(b)));
    return { pos: Q, gauche: pont, w: (pont ? 215 : 150) + der * (pont ? 330 : CW) + (large ? 70 : 0), h: Math.max(...ids.map(id => Q[id].y + TB[id])) + 8 };
  }
  const ICON = {
    router: `<ellipse cx="0" cy="8" rx="26" ry="9" class="sh"/><rect x="-26" y="-8" width="52" height="16" class="bd"/><ellipse cx="0" cy="-8" rx="26" ry="9" class="tp"/><path d="M-14-8h-7m0 0l3-2.5m-3 2.5l3 2.5M14-8h7m0 0l-3-2.5m3 2.5l-3 2.5M0-12v-3.5m0 0l-2.5 2.5m2.5-2.5l2.5 2.5M0-4v3.5m0 0l-2.5-2.5m2.5 2.5l2.5-2.5" class="ar"/>`,
    switch: `<rect x="-30" y="-12" width="60" height="24" rx="3" class="bd"/><path d="M-30-12l6-6h60l-6 6z" class="tp"/><path d="M24-12l6-6v24l-6 6z" class="sh"/><path d="M-18-4h14m0 0l-3-3m3 3l-3 3M4 4h-14m0 0l3-3m-3 3l3 3M6-4h14m0 0l-3-3m3 3l-3 3M22 4h-14m0 0l3-3m-3 3l3 3" class="ar"/>`,
    pc: `<rect x="-20" y="-18" width="40" height="27" rx="2" class="mon"/><rect x="-16" y="-14.5" width="32" height="20" class="scr"/><path d="M-5 9h10l3 7h-16z" class="mon"/><rect x="-13" y="16" width="26" height="3" rx="1" class="mon"/>`,
    srv: `<rect x="-14" y="-22" width="28" height="42" rx="2" class="mon"/><path d="M-9-15h18M-9-9h18M-9-3h18" class="ln"/><circle cx="6" cy="11" r="2.2" class="led"/>`,
  };
  /* box : où dessiner ; n : le réseau ; l : le lab ; dev : l'appareil ouvert ; task : appareils de la tâche en cours ; open(id) : ouvrir la console ; T : place disponible {w, h}, pour choisir le sens */
  function draw(box, n, l, dev, task, open, T) {
    N = n; lab = l;
    const ids = [...new Set([...lab.devs, ...N.links.flatMap(l => [l[0], l[2]])])].filter(id => N.devs[id]);
    const links = N.links.filter(([a, , b]) => N.devs[a] && N.devs[b]);
    if (!ids.length) { box.innerHTML = ''; return; }
    const st = (id, n) => { const d = N.devs[id]; if (!d || d.kind === 'pc' || !d.ifs[n]) return null; try { return S.ifStatus(N, id, n)[1] === 'up'; } catch (e) { return null; } };
    const TB = {}; for (const id of ids) { const d = N.devs[id]; let n = 0; if (d.kind === 'pc') n = 1 + (d.gw != null ? 1 : 0); else for (const [k2, i] of Object.entries(d.ifs)) if (i.ip != null && (/^(Vlan|Loopback)/.test(k2) || k2.includes('.'))) n++; TB[id] = (d.kind !== 'pc' ? 51 : d.web || /^(SRV|NET|WEB)/i.test(id) ? 43 : 42) + 15 * Math.min(n, 4); }
    let P0 = schLayout(ids, links, TB); if (T) { const V = tourne(P0, links, TB), k = p => Math.min(T.w / (p.w + 20), T.h / p.h, 1.2); if (k(V) > k(P0) * 1.05) P0 = V; }
    const { pos, w, h, gauche } = P0; /* gauche : dans un triangle, les textes de la chaîne se mettent du côté libre */ let L = '', P = '', D = '';
    for (const [a, ia, b, ib] of links) {
      const A = pos[a], B = pos[b]; if (!A || !B) continue;
      const ser = /^Serial/.test(ia) || /^Serial/.test(ib), ka = N.devs[a].kind, kb = N.devs[b].kind;
      const cross = !ser && (ka === 'switch') === (kb === 'switch');
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      let path = `M${A.x} ${A.y}L${B.x} ${B.y}`;
      if (ser) { const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, z = 9; path = `M${A.x} ${A.y}L${mx - ux * 14} ${my - uy * 14}L${mx + nx * z - ux * 4} ${my + ny * z - uy * 4}L${mx - nx * z + ux * 4} ${my - ny * z + uy * 4}L${mx + ux * 14} ${my + uy * 14}L${B.x} ${B.y}`; }
      L += `<path d="${path}" class="cb ${ser ? 'ser' : cross ? 'cross' : 'str'}"><title>${esc(a)} ${SHN(ia)} ↔ ${esc(b)} ${SHN(ib)} : ${ser ? 'câble série' : cross ? 'câble croisé' : 'câble droit'}<\/title><\/path>`;
      const sa = st(a, ia), sb = st(b, ib), pcUp = sa == null ? sb : sb == null ? sa : null;
      for (const [id, n, S0, s, o] of [[a, ia, A, sa == null ? pcUp : sa, 1], [b, ib, B, sb == null ? pcUp : sb, -1]]) {
        const d = N.devs[id], r = d.kind === 'pc' ? 30 : d.kind === 'switch' ? 36 : 34, k = o;
        const dy0 = uy * k, dx0 = ux * k, md = Math.min(Math.abs(dx0) > .5 ? (d.kind === 'pc' ? 44 : 66) / Math.abs(dx0) : 1e9, dy0 > .3 ? ((TB[id] || 50) + 6) / dy0 : dy0 < -.3 ? (r + 10) / -dy0 : r + 16), lx = S0.x + dx0 * md, ly = S0.y + dy0 * md;
        if (s != null) D += s ? `<path d="M${lx} ${ly - 5}l5 8.5h-10z" class="up"><title>${esc(id)} ${SHN(n)} : allumé (up)<\/title><\/path>` : `<rect x="${lx - 4}" y="${ly - 4}" width="8" height="8" class="dn"><title>${esc(id)} ${SHN(n)} : éteint (down)<\/title><\/rect>`;
        if (d.kind === 'pc') continue;
        let tx, ty, iy, anc;
        if (Math.abs(dy0) > .3) { const st0 = gauche && Math.abs(dx0) < .15 ? S0.x > 200 : dx0 > -.15; tx = lx + (st0 ? 9 : -9); ty = ly + (dy0 > 0 ? 12 : -21); iy = ty + 15; anc = ` style="text-anchor:${st0 ? 'start' : 'end'}"`; }
        else { const right = dx0 > 0; tx = S0.x + dx0 * (r + 8); const by = S0.y + dy0 * (r + 8); ty = k > 0 ? by - 25 : by + 20; iy = ty + 15; anc = ` style="text-anchor:${right ? 'start' : 'end'}"`; }
        const i = d.ifs[n], ip = ipTxt(i), dce = ser && S.isDce && (() => { try { return S.isDce(N, id, n); } catch (e) { return false; } })();
        P += `<text x="${tx}" y="${ty}" class="pt"${anc}>${SHN(n)}${dce ? ' · DCE' : ''}<\/text>` + (ip ? `<text x="${tx}" y="${iy}" class="ip"${anc}>${ip}<\/text>` : '');
      }
    }
    let G = '';
    for (const id of ids) {
      const d = N.devs[id], p = pos[id]; if (!p) continue;
      const k = d.kind === 'pc' ? (d.web || /^(SRV|NET|WEB)/i.test(id) ? 'srv' : 'pc') : d.kind;
      const model = d.kind === 'router' ? 'Routeur 1941' : d.kind === 'switch' ? 'Switch 2960' : k === 'srv' ? 'Serveur' : 'PC';
      const extra = [];
      if (d.kind === 'pc') extra.push(d.ip != null ? `${S.n2ip(d.ip)}/${S.plen(d.mask)}` : 'pas d’adresse IP', ...(d.gw != null ? ['passerelle ' + S.n2ip(d.gw)] : []));
      else for (const [n, i] of Object.entries(d.ifs)) if (i.ip != null && (/^(Vlan|Loopback)/.test(n) || n.includes('.'))) extra.push(`${SHN(n)} ${ipTxt(i)}`);
      G += `<g class="dv ${k}${id === dev ? ' on' : ''}${task.includes(id) ? ' task' : ''}" data-v="${esc(id)}" transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-label="Ouvrir ${esc(id)}"><title>${esc(id)} (${model}) : clique pour ouvrir sa console<\/title><rect x="-36" y="-31" width="72" height="58" rx="10" class="hit"/><rect x="-36" y="27" width="72" height="${TB[id] - 25}" class="fd"/>${extra.length ? `<rect x="-58" y="46" width="116" height="${TB[id] - 44}" class="fd"/>` : ''}${ICON[k]}
       <text y="${k === 'srv' ? 41 : 40}" class="nm">${esc(id)}<\/text>${d.kind === 'pc' ? '' : `<text y="54" class="md">${model}<\/text>`}${extra.slice(0, 4).map((t, j) => `<text y="${(d.kind !== 'pc' ? 69 : k === 'srv' ? 58 : 57) + j * 15}" class="ip">${esc(t)}<\/text>`).join('')}<\/g>`;
    }
    box.innerHTML = `<svg viewBox="-10 0 ${w + 20} ${h}" style="max-width:${Math.round((w + 20) * 1.2)}px;max-height:${Math.round(h * 1.2)}px" role="img" aria-label="Schéma du réseau du lab">${L}${D}${G}${P}<\/svg>`;
    box.querySelectorAll('.dv').forEach(g => { g.onclick = () => open(g.dataset.v); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(g.dataset.v); } }; });
  }
  return { draw };
})();
/* =====================================================================
   Interface : terminal, appareils, panneau du lab (section #cisco)
   ===================================================================== */
if (typeof document !== 'undefined') (function () {
  const root = document.getElementById('cisco'); if (!root) return;
  const S = CiscoSim, L = CiscoLabs, LABS = CiscoLabs.LABS;
  /* La CLI et les consignes peuvent être dans une autre fenêtre (trois-colonnes.js) : on cherche partout. */
  let COL = null; const ici = () => COL ? [root, ...COL.racines()] : [root];
  const q = s => { for (const r of ici()) { const e = r.querySelector(s); if (e) return e; } return null; }, qa = s => ici().flatMap(r => [...r.querySelectorAll(s)]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'tssr2-cisco'; let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  ST.labs = ST.labs || {};
  const strip = (k, v) => k === 'pend' ? undefined : v;
  /* L'appli peut être ouverte dans deux fenêtres : on reprend les labs enregistrés par l'autre avant d'afficher ou d'enregistrer. garde : le lab en cours ici reste tel quel. */
  let TXT = null, vieux = false; try { TXT = localStorage.getItem(KEY); } catch (e) { }
  const relit = garde => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return false; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
    n.labs = n.labs || {}; if (garde && lab && ST.labs[lab.id]) n.labs[lab.id] = ST.labs[lab.id]; ST.labs = n.labs; TXT = t; return true; };
  const save = () => { try { relit(true); ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { net: JSON.stringify(N, strip) }); const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; } catch (e) { } if (RET) RET.note(ST.labs[lab.id].net, fait); };
  let RET = null, fait = '', lab = null, N = null, dev = null, outs = {}, hpos = {}, ouverts = [], brouillon = {}, taille = null, showAll = false, armReset = false;
  const out = q('#ciOut'), inp = q('#ciIn'), ps = q('#ciPs');
  const kindName = { router: 'Routeur', switch: 'Switch', pc: 'PC' };

  function welcome(d) {
    if (d.kind === 'pc') return `${d.id} : invite de commandes Windows.\nCommandes : ipconfig, ipconfig /renew, ping <IP>, curl http://<IP>, ssh -l <utilisateur> <IP>, telnet <IP>. Tape help pour la liste.\n`;
    return `${d.id} (${d.kind === 'router' ? 'routeur Cisco 1941' : 'switch Cisco 2960'}) : connexion console.\nAide : « ? » liste les commandes, Tab complète, ↑ ↓ rappellent l'historique.\n\nPress RETURN to get started!\n`;
  }
  function loadLab(id, fresh) {
    relit(); vieux = false;
    lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; q('#ciView').dataset.lab = lab.id;
    if (fresh && ST.labs[lab.id]) Object.assign(ST.labs[lab.id], { h: 0, n: 0 });   // nouveau passage : aide et objectifs repartent de zéro
    const s = !fresh && ST.labs[lab.id] && ST.labs[lab.id].net;
    N = null; if (s) { try { N = JSON.parse(s); } catch (e) { N = null; } }
    if (N && lab.stale && lab.stale(N)) N = null;
    if (!N) N = lab.make(); else { try { S.fixup(N); } catch (e) { N = lab.make(); } }
    if (N.params && 'p' in lab) lab.p = N.params;
    for (const d of Object.values(N.devs)) d.pend = null;
    outs = {}; hpos = {}; ouverts = []; brouillon = {}; dev = null; inp.value = ''; showAll = false; armReset = false;
    renderLabs(); renderBrief(); showDev(lab.devs[0]); check(); save(); RET.debut(ST.labs[lab.id].net);
  }
  function renderLabs() {
    if (relit()) vieux = true;
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    LabUI.prog('ciCount', ok, LABS.filter(l => l.tasks.length).length);
    const G = ['Prise en main', 'VLAN', 'Routage', 'Passerelle de secours', 'Services et sécurité', 'Dépannage', 'Au hasard et libre'],
      gr = t => G[/^Dépannage/.test(t) ? 5 : /aléatoire|Défi du jour|Bac à sable/.test(t) ? 6 : /VLAN|Trunk/.test(t) ? 1 : /HSRP|GLBP/.test(t) ? 3 : /EIGRP|OSPF|Routage|RIP/.test(t) ? 2 : /ACL|NAT|DHCP|SSH|contrôle/.test(t) ? 4 : 0];
    LabUI.liste(q('#ciLabs'), 'cisco', LABS.map(l => { const s = ST.labs[l.id] || {}, T = l.tasks.length; let vieux = false; if (l.stale) try { vieux = !s.net || l.stale(JSON.parse(s.net)); } catch (e) { vieux = true; }
      return { at: `data-v="${l.id}"`, n: l.n, ic: T ? '' : 'term', t: l.titre, l: T ? l.niv : 0, g: gr(l.titre), libre: !T, st: vieux ? '' : s.done ? 'ok' : s.n ? 'run' : '', p: s.n / T,
        m: !T ? 'Terminal libre, sans objectif' : vieux ? 'Nouveau défi aujourd\'hui' : s.done ? 'Réussi' : s.n ? `${obj(+s.n)} sur ${T}` : obj(T) }; }).sort((a, b) => G.indexOf(a.g) - G.indexOf(b.g)));
    qa('#ciLabs .sc').forEach(b => b.onclick = () => { if (relit() || vieux || b.dataset.v !== lab.id || (lab.stale && lab.stale(N))) loadLab(b.dataset.v); openLab(); });
  }
  function openLab() { if (lab.chrono && !N.t0) { N.t0 = Date.now(); save(); } chronoTick(); q('#ciPick').hidden = true; q('#ciView').hidden = false; Volet.labo(); vHaut(); if (!ouverts.length) showDev(lab.devs[0]); COL.ouvre(); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  q('#ciBack').onclick = () => { renderLabs(); q('#ciView').hidden = true; q('#ciPick').hidden = false; vHaut(); };
  q('#ciPick').addEventListener('labs', renderLabs);

  // Indice en 2 temps : 1) rappel de la notion / méthode (sans la commande) ; 2) commande attendue + explication ; puis on cache.
  function hintPaint(btn, box, t, k) {
    if (!t) { box.hidden = true; return; }
    box.hidden = k === 0; box.classList.toggle('h2', k === 2);
    box.textContent = k === 1 ? 'Rappel, sans la réponse\n' + (t[3] || L.autoRappel(t)) : k === 2 ? 'Commande attendue\n' + L.solExplain(t) : '';
    btn.textContent = k === 0 ? 'Indice' : k === 1 ? 'Voir la commande' : 'Cacher l\'indice';
  }
  function renderBrief() {
    q('#ciTitle').textContent = `Lab ${lab.n} · ${lab.titre}`;
    q('#ciLvl').innerHTML = `Difficulté ${lab.niv} sur 5`;
    q('#ciIntro').textContent = lab.intro || ''; q('#ciTopo').textContent = lab.topo;
    const tasks = lab.tasks; TK = tasks;
    q('#ciTasks').innerHTML = tasks.map((T, i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${esc(T[0]).replace(/ (?=[:;!?»])/g, '\u00a0')}<\/span><button class="link hb" data-i="${i}">Indice<\/button>${metaHtml(T)}<pre class="hint" hidden><\/pre><\/li>`).join('') || '<li class="free">Aucun objectif : configure ce que tu veux, puis vérifie avec show et ping.<\/li>';
    qa('#ciTasks .hb').forEach(b => { let k = 0; b.onclick = () => { k = (k + 1) % 3; aide(k); hintPaint(b, b.parentElement.querySelector('.hint'), TK[+b.dataset.i], k); }; });
    qa('#ciTasks .ci-devb').forEach(b => b.onclick = () => ouvreDev(b.dataset.v));
    renderNotion(); q('#ciRecap').hidden = true; budReset();
    q('#ciSol').hidden = !lab.tasks.length; q('#ciSol').textContent = 'Voir toutes les solutions';
    q('#ciReset').textContent = 'Recommencer ce lab';
  }
  let TK = [];
  /* Pour chaque tâche : sur quel appareil et dans quel mode commencer, sans donner la commande */
  function taskMeta(t) {
    const inTxt = x => lab.devs.filter(id => new RegExp('(^|[^\\w-])' + id.replace(/[-]/g, '\\-') + '(?![\\w-])').test(x));
    const lead = /^\s*(?:Sur|Depuis|Dans|De)\s+([^,:]+)[,:]/.exec(t[0]);
    let devs = lead && inTxt(lead[1]).length ? inTxt(lead[1]) : inTxt(t[0]);
    const net = lab.devs.filter(id => N.devs[id] && N.devs[id].kind !== 'pc');
    if (!devs.length && net.length === 1) devs = net;
    else if (!devs.length && !/panne|tous les|chaque/i.test(t[0])) { const k = lab.tasks.findIndex(x => x[0] === t[0]); if (k > 0) devs = taskMeta(lab.tasks[k - 1]).devs; }
    const skip = /^(enable|en|conf t|configure terminal|end|exit|)$/i, first = String(t[1] || '').split('\n').map(x => x.trim()).find(x => !skip.test(x)) || '';
    const doc = L.CMD_DOC.find(([re]) => re.test(first)), d0 = devs[0] && N.devs[devs[0]];
    let mode = d0 && d0.kind === 'pc' ? 'pc' : doc ? doc[1] : null; if (mode === 'any' || mode === 'user') mode = null;
    const M = mode && L.MODES[mode], name = d0 ? d0.id : '$1';
    return { devs, inv: M ? (mode === 'pc' ? 'C:\\>' : M[0].replace(/^(R1|S1)/, name)) : null, how: M ? M[1] + ' : ' + M[2].replace(/\b(R1|S1)\b/g, name) : '' };
  }
  function metaHtml(t) { const m = taskMeta(t); if (!m.devs.length && !m.inv) return '';
    return `<span class="ci-tmeta">${m.devs.map(id => `<button class="ci-devb" data-v="${esc(id)}" title="Ouvrir la console de ${esc(id)}">${esc(id)}<\/button>`).join('')}${m.inv ? `<span title="${esc(m.how)}">commence en <code>${esc(m.inv)}<\/code><\/span>` : ''}<\/span>`; }
  /* Annuler, rétablir : l'état du réseau juste avant. Les commandes tapées, le chrono et les preuves de réussite ne reviennent pas en arrière. */
  function remet(t) {
    const av = N; N = JSON.parse(t); S.fixup(N); for (const d of Object.values(N.devs)) { d.pend = null; d.hist = (av.devs[d.id] || {}).hist || d.hist; }
    for (const k of ['pr', 't0', 'tDone']) if (av[k] != null) N[k] = av[k]; if (N.params && 'p' in lab) lab.p = N.params;
    hpos = {}; inp.value = ''; brouillon = {}; paint(); check(); budN = (ST.labs[lab.id] || {}).n || 0; save();
  }
  function drawSch() { const f = curIdx(); CiscoSchema.draw(q('#ciSch'), N, lab, dev, f >= 0 && lab.tasks[f] ? taskMeta(lab.tasks[f]).devs : [], ouvreDev, taille); }
  /* La place du schéma est mesurée quand elle change, pas à chaque commande. */
  let attS = 0; if (window.ResizeObserver) new ResizeObserver(L => { const r = L[0].contentRect; if (!r.width || !r.height) return; taille = { w: r.width, h: r.height }; if (!attS) attS = requestAnimationFrame(() => { attS = 0; if (N) drawSch(); }); }).observe(q('#ciSch'));
  q('#ciLeg').onclick = () => { const t = q('#ciLegT'); t.hidden = !t.hidden; q('#ciLeg').setAttribute('aria-expanded', String(!t.hidden)); };
  /* ---------- Assistant : dit ce qui vient de se passer, puis aide par paliers ---------- */
  const bud = q('#ciBuddy'), bubble = q('#ciCoach'), acts = q('#ciBudActs');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const ASTUCES = ['Tab complète le mot que tu as commencé : « conf » + Tab → « configure ».', 'Tape ? pour voir les commandes possibles dans le mode où tu es. « show ? » liste tout ce qu\'on peut afficher.', 'En configuration, ajoute « do » devant une commande show ou ping : do show ip interface brief.', 'Lis l\'invite avant de taper : R1> utilisateur, R1# privilégié, R1(config)# configuration, R1(config-if)# interface.', 'end (ou Ctrl+Z) te ramène directement en mode privilégié, d\'où que tu sois.', 'Les flèches ↑ et ↓ rappellent tes commandes précédentes : pratique pour corriger une faute.', 'Les abréviations marchent : conf t, int g0/1, sh ip int br, copy run start.', 'Après chaque étape, vérifie : show ip interface brief, show ip route, show running-config.', 'Un ping qui échoue ? Pense à l\'aller ET au retour : chaque routeur doit connaître les deux réseaux.', 'Sur un PC, ipconfig affiche son adresse et sa passerelle ; tracert montre par où passent les paquets.'];
  const ASI = { neutral: 'assist', happy: 'check', oops: 'alert', think: 'bulb' }, AST = { neutral: 'Assistant', happy: 'Objectif validé', oops: 'Commande refusée', think: 'Indice' };
  function say(text, mood, titre) { const m = mood || 'neutral'; bubble.classList.remove('ai'); q('#ciAsT').textContent = titre || AST[m]; q('#ciAsI').setAttribute('href', '#i-' + ASI[m]); bubble.textContent = text; bubble.scrollTop = 0; bud.dataset.mood = m; }
  /* Aide utilisée dans ce lab : 0 aucune, 1 la méthode, 2 la commande. Elle compte dans le niveau de maîtrise. */
  function aide(k) { const s = ST.labs[lab.id] = ST.labs[lab.id] || {}; if ((s.h || 0) < k) { s.h = k; save(); } }
  const obj = n => `${n} objectif${n > 1 ? 's' : ''}`;
  function curIdx() { return qa('#ciTasks li[data-i]').findIndex(li => !li.classList.contains('ok')); }
  function budReset() { window.tssrBipStop && window.tssrBipStop(); budTip = ''; budH = 0; budHT = -1; budOops = false; if (libBtn) libBtn.hidden = true;
    budN = (ST.labs[lab.id] || {}).n || 0; const T = lab.tasks.length;
    if (!T) say('Bac à sable : aucune consigne. Chaque commande refusée est expliquée ici.');
    else if (budN) say(`${obj(budN)} sur ${T} ${budN > 1 ? 'validés' : 'validé'}.`, 'neutral', 'Lab repris');
    else say('Chaque commande refusée est expliquée ici. « Indice » donne d\'abord la méthode, puis la commande.'); }
  function budAfter(raw, tip, n0, n1, refus, faits) {
    budN = n1; const T = lab.tasks, f = curIdx();
    if (tip) { budTip = tip; budOops = true; say(tip, 'oops', refus ? 'Commande refusée' : 'À vérifier'); try { window.TSSRErr && window.TSSRErr({ k: 'cisco', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && T[f] ? T[f][0] : '' }); } catch (e) {} return; }
    if (T.length && n1 === T.length && n0 < n1) { budOops = false; const h = (ST.labs[lab.id] || {}).h || 0; say(`${obj(n1)} sur ${T.length}. ${h ? 'Réussi avec un indice : niveau Guidé. Refais-le sans aide pour passer Autonome.' : 'Réussi sans aide : niveau Autonome.'} Le bilan est sous les objectifs.`, 'happy', 'Lab réussi'); return; }
    if (n1 > n0) { budOops = false; const c = (faits || []).map(i => T[i][5]).filter(Boolean).join(' '); say(`${c ? c + '\n' : ''}${n1} sur ${T.length}.${f >= 0 ? ` Suite : ${T[f][0]}` : ''}`, 'happy', n1 - n0 > 1 ? `${n1 - n0} objectifs validés` : 'Objectif validé'); return; }
    if (n1 < n0) { say(`Cette commande a défait un objectif déjà validé. ${n1} sur ${T.length}.`, 'oops', 'Objectif perdu'); return; }
    if (budOops && raw.trim()) { budOops = false; say(f >= 0 ? `En cours : ${T[f][0]}` : 'Aucune erreur sur la dernière commande.', 'neutral', 'Commande acceptée'); }
  }
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (a === 'bloque' && chronoLocked()) { say(`Défi chronométré : pas d'indice avant ${fmtT(lab.cur().min * 30000)}. En attendant : « ? » et les commandes show.`, 'think', 'Indice indisponible'); return; }
    if (a === 'bloque') { if (!T.length) { say('Aucune consigne ici. Commence par enable, puis configure terminal, et tape ? pour lister les commandes.', 'think'); return; } if (f < 0) { say('Tous les objectifs sont validés. « Recommencer ce lab » le remet à zéro.', 'neutral'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } budH = Math.min(2, budH + 1); aide(budH);
      say(budH === 1 ? `${T[f][3] || L.autoRappel(T[f])}\nClique encore sur « Indice » pour voir la commande.` : L.solExplain(T[f]), 'think', `Objectif ${f + 1}, ${budH === 1 ? 'la méthode' : 'la commande'}`); return; }
    if (a === 'pourquoi') { say(budTip || 'Aucune commande refusée pour l\'instant.', budTip ? 'oops' : 'neutral', budTip ? 'Dernière erreur' : 'Assistant'); return; }
    if (a === 'ia') { if (chronoLocked()) { say(`Défi chronométré : pas d'analyse avant ${fmtT(lab.cur().min * 30000)}. En attendant : « ? » et les commandes show.`, 'think', 'Analyse indisponible'); return; }
      window.tssrBipAI({ kind: 'Cisco IOS (simulateur de type Packet Tracer)', lab, task: f >= 0 ? T[f][0] : '', sol: f >= 0 ? (() => { try { return L.solExplain(T[f]); } catch (e) { return ''; } })() : '',
        done: qa('#ciTasks li.ok .tx').map(e => e.textContent), screen: q('#ciOut').textContent, tip: budTip, say, bubble }); return; }
    if (a === 'astuce') say(ASTUCES.join('\n'), 'neutral', 'Astuces du terminal');
  }
  qa('#ciBudActs button').forEach(b => b.onclick = () => budAct(b.dataset.b));
  // La notion du lab (en tête) : ce que c'est, à quoi ça sert, un exemple, les mots à connaître
  function renderNotion() {
    const n = L.NOTIONS[lab.id], box = q('#ciNot'); if (!n) { box.hidden = true; return; } box.hidden = false;
    const s = ST.labs[lab.id] || {}; box.open = !s.n && !s.done;
    q('#ciNotB').innerHTML = `<p><b>Ce que c'est.<\/b> ${esc(n.quoi)}<\/p><p><b>À quoi ça sert.<\/b> ${esc(n.sert)}<\/p><p><b>Exemple concret.<\/b> ${esc(n.ex)}<\/p>` + (n.mots.length ? `<h4 aria-level="2">Les mots à connaître<\/h4><dl>${n.mots.map(([t, d]) => `<dt>${typo(esc(t))}<\/dt><dd>${typo(esc(d))}<\/dd>`).join('')}<\/dl>` : '');
  }
  // Récapitulatif de fin de lab
  function renderRecap() {
    const n = L.NOTIONS[lab.id] || {}, R = L.recap(lab), box = q('#ciRecap');
    box.innerHTML = `<span class="eyebrow">✓ Lab réussi · récapitulatif<\/span>` + (n.learn && n.learn.length ? `<h4 aria-level="2">Ce que tu as appris<\/h4><ul>${n.learn.map(x => `<li>${typo(esc(x))}<\/li>`).join('')}<\/ul>` : '') +
      `<h4 aria-level="2">Les commandes utilisées<\/h4><div class="rc-tab">${R.map(x => `<div class="rc"><code>${esc(x.c)}<\/code><span class="rc-m">${esc(x.mode[0])} · ${esc(x.mode[1])}<\/span><span>${esc(x.quoi)}<\/span><\/div>`).join('')}<\/div>`;
    box.hidden = false;
  }
  function renderDevs() { Colonnes.onglets(q('#ciDevs'), ouverts.map(id => ({ k: id, t: id, titre: kindName[N.devs[id].kind] })), dev, { choisit: showDev, ferme: fermeDev }); }
  function fermeDev(id) { const i = ouverts.indexOf(id); if (i < 0) return; ouverts.splice(i, 1); delete brouillon[id]; if (id !== dev) return renderDevs(); const n = ouverts[i] || ouverts[i - 1]; dev = null; inp.value = '';
    if (n) return showDev(n); renderDevs(); drawSch(); COL.ferme(); }
  /* Depuis le schéma ou les consignes : ouvre l'onglet, et la CLI si elle était fermée */
  function ouvreDev(id) { showDev(id); COL.ouvre(); COL.devant(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  function showDev(id) {
    if (dev && dev !== id) { brouillon[dev] = inp.value; inp.value = brouillon[id] || ''; } dev = id; if (!ouverts.includes(id)) ouverts.push(id); renderDevs();
    if (!outs[id]) outs[id] = welcome(N.devs[id]);
    paint(); drawSch(); if (matchMedia('(pointer:fine)').matches) inp.focus();
  }
  function eff() { const d = N.devs[dev]; return (d.kind === 'pc' && d.remote && !d.pend && N.devs[d.remote]) || d; }
  function paint() {
    if (!dev) return; const d = eff(); const pr = S.prompt(N.devs[dev], N);
    LabUI.term(out, outs[dev]); ps.textContent = pr;
    inp.type = d.pend && d.pend.secret ? 'password' : 'text';
    LabUI.bas(out);
  }
  function write(s) { outs[dev] += s; const L = outs[dev].split('\n'); if (L.length > 600) outs[dev] = L.slice(-600).join('\n'); }
  function check() {
    if (!lab.tasks.length) { q('#ciProg').textContent = ''; drawSch(); return 0; }
    let n = 0;
    lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(N); } catch (e) { } if (r) n++; const li = q(`#ciTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    drawSch();
    const all = n === lab.tasks.length;
    q('#ciProg').textContent = `${obj(n)} sur ${lab.tasks.length}`;
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    if (all && lab.chrono && N.t0 && !N.tDone) { N.tDone = Date.now(); const dd = lab.cur(), b = ST.defi = ST.defi || {}, t = N.tDone - N.t0; if (!b[dd.id] || t < b[dd.id]) b[dd.id] = t; chronoTick(); }
    if (all && !N.pr) { N.pr = 1; const s = ST.labs[lab.id], j = new Date(); s.pr = (s.pr || []).concat({ d: Math.floor((j - j.getTimezoneOffset() * 60000) / 864e5), h: s.h || 0 }).slice(-10); }
    q('#ciDone').hidden = !all; if (all) { if (q('#ciRecap').hidden) renderRecap(); } else q('#ciRecap').hidden = true;
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  function run(raw) {
    const d = N.devs[dev]; const e = eff(); const pr = S.prompt(d, N); const secret = (d.pend && d.pend.secret) || (e.pend && e.pend.secret); fait = `${dev}, ${secret ? 'mot de passe' : raw.trim()}`;
    write(pr + (secret ? '' : raw) + '\n');
    if (raw.trim() && !secret && d.kind !== 'pc') { d.hist = (d.hist || []).concat(raw).slice(-50); }
    if (raw.trim() && !secret && d.kind === 'pc') { d.hist = (d.hist || []).concat(raw).slice(-50); }
    hpos[dev] = (d.hist || []).length;
    const b = L.before(N, dev);
    const r = S.exec(N, dev, raw);
    if (r.out) write(r.out.replace(/\n?$/, '\n'));
    // Messages %DUAL… arrivés sur la console des autres appareils
    for (const x of Object.values(N.devs)) if (x.logq && x.logq.length) { if (x.id !== dev) { if (!outs[x.id]) outs[x.id] = welcome(x); outs[x.id] += x.logq.join('\n') + '\n'; } x.logq = []; }
    let tip = ''; try { tip = L.coach(N, b, raw, r.out, lab); } catch (e) { }
    inp.value = r.keep != null ? r.keep : '';
    const ouv = qa('#ciTasks li[data-i]:not(.ok)').map(li => +li.dataset.i);
    paint(); const n0 = budN, n1 = check(); save(); budAfter(raw, tip, n0, n1, /^\s*%\s*(Invalid|Incomplete|Ambiguous|Unrecognized|Unknown|Bad)/m.test(r.out || ''), ouv.filter(i => q(`#ciTasks li[data-i="${i}"]`).classList.contains('ok')));
    libLink(raw, /%\s*(Invalid|Incomplete|Ambiguous|Unrecognized)/.test(r.out || '') || !!tip);
  }
  // Commande refusée : lien vers la fiche de la Bibliothèque Cisco (onglet Bibliothèque, window.CLIB) qui l'explique
  let libBtn = null;
  function libLink(raw, bad) {
    if (!libBtn) { libBtn = document.createElement('button'); libBtn.className = 'link'; libBtn.id = 'ciLib'; libBtn.hidden = true; bubble.insertAdjacentElement('afterend', libBtn);
      libBtn.onclick = () => { const t = document.querySelector('#sideNav button[data-tab="clib"]'); if (t) t.click(); window.CLIB.open(libBtn.dataset.f); }; }
    const d = N && N.devs[dev], m = bad && raw.trim() && d && d.kind !== 'pc' && window.CLIB ? window.CLIB.match(raw, d.kind === 'switch' ? 'sw' : 'r') : null;
    libBtn.hidden = !m; if (m) { libBtn.dataset.f = m.id; libBtn.textContent = 'Fiche : ' + m.t; }
  }
  // Défi chronométré : temps écoulé, indices cachés pendant la première moitié du temps
  const fmtT = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const chronoLocked = () => !!(lab && lab.chrono && N && N.t0 && !N.tDone && Date.now() - N.t0 < lab.cur().min * 30000);
  let chEl = null;
  function chronoTick() {
    if (!chEl) { chEl = document.createElement('span'); chEl.id = 'ciChrono'; chEl.style.cssText = 'margin-left:10px;font-variant-numeric:tabular-nums'; q('#ciProg').insertAdjacentElement('afterend', chEl);}
    const on = !!(lab && lab.chrono && N && N.t0); chEl.hidden = !on; q('#ciCons').classList.toggle('lock', chronoLocked()); if (!on) return;
    const d = lab.cur(), t = (N.tDone || Date.now()) - N.t0, best = (ST.defi || {})[d.id];
    chEl.textContent = N.tDone ? `Réussi en ${fmtT(t)} (objectif ${d.min}:00${best ? ', record ' + fmtT(best) : ''})` : `${fmtT(t)} / ${d.min}:00` + (chronoLocked() ? ` · indices à ${fmtT(d.min * 30000)}` : '');
  }
  setInterval(() => { if (lab && lab.chrono && !q('#ciView').hidden) chronoTick(); }, 1000);
  // Depuis une fiche de la Bibliothèque : ouvrir le bac à sable sur le bon appareil, l’Assistant affiche les commandes à essayer
  window.CiscoUI = { ctx() { const open = !!lab && !q('#ciView').hidden && !root.hidden, f = open ? curIdx() : -1, T = lab ? lab.tasks : [];
      return { open, lab: lab && `Lab ${lab.n} · ${lab.titre}`, task: f >= 0 ? T[f][0] : null, rappel: f >= 0 ? (T[f][3] || L.autoRappel(T[f])) : null, sol: f >= 0 ? L.solExplain(T[f]) : null, tip: budTip, locked: chronoLocked(), dev }; },
    practice(text, devId) { if (lab.id !== 'libre') loadLab('libre'); openLab(); if (devId && lab.devs.includes(devId)) showDev(devId); say(text, 'think'); libLink('', false); } };
  function help() { const d = eff(); if (d.kind === 'pc') { run('help'); return; } const v = inp.value.replace(/\?$/, ''); write(S.prompt(N.devs[dev], N) + v + '?\n'); const r = S.exec(N, dev, v + '?'); if (r.out) write(r.out + '\n'); inp.value = v; paint(); }
  inp.addEventListener('keydown', e => {
    const d = eff();
    if (e.key === 'Enter') { e.preventDefault(); run(inp.value); return; }
    if (e.key === 'Tab') { e.preventDefault(); if (d.kind !== 'pc' && !(d.pend)) inp.value = S.complete(d, inp.value); return; }
    if (e.key === '?' && d.kind !== 'pc' && !d.pend) { e.preventDefault(); help(); return; }
    if ((e.key === 'z' || e.key === 'Z') && e.ctrlKey && d.kind !== 'pc') { e.preventDefault(); inp.value = ''; run('^Z'); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = d.hist || []; let p = hpos[dev] == null ? h.length : hpos[dev]; p = Math.max(0, Math.min(h.length, p + (e.key === 'ArrowUp' ? -1 : 1))); hpos[dev] = p; inp.value = h[p] || ''; }
  });
  inp.addEventListener('input', () => { const d = eff(); if (inp.value.endsWith('?') && d.kind !== 'pc' && !d.pend) help(); });
  out.addEventListener('click', () => { if (!out.ownerDocument.getSelection().toString()) inp.focus(); });
  const efface = () => { outs[dev] = ''; paint(); inp.focus(); };
  function stop() { const d = N.devs[dev]; write(S.prompt(d, N) + (inp.type === 'password' ? '' : inp.value) + '^C\n'); inp.value = ''; hpos[dev] = (d.hist || []).length; const r = S.ctrlC(N, dev); if (r.out) write(r.out.replace(/\n?$/, '\n')); paint(); check(); save(); }
  q('#ciClr').onclick = efface;
  RET = Retour.monte(q('#ciView'), { bar: q('#ciSch').parentElement.querySelector('.bar'), hors: Retour.reseau, remet, dit: t => say(`Le réseau est revenu à cet état. Un vrai appareil n'a pas de bouton « Annuler » : on retire une commande avec no.`, 'neutral', t) });
  Terminal.monte(inp, { out: () => out, hist: () => N.devs[dev].hist, sys: () => eff().kind === 'pc' ? 'cmd' : 'cisco', secret: () => !!eff().pend, run, stop, efface, retour: RET });
  /* Clic droit sur un appareil du schéma */
  q('#ciSch').addEventListener('contextmenu', e => { const g = e.target.closest('.dv'); if (!g) return; e.preventDefault(); const id = g.dataset.v;
    MenuCtx.ouvre(e, id, [['Ouvrir ' + id, () => ouvreDev(id)], ['Fermer son onglet', () => fermeDev(id), '', !ouverts.includes(id)], [COL.ext.cli ? 'Ramener la CLI ici' : 'Mettre la CLI dans une autre fenêtre', () => { showDev(id); if (COL.ext.cli) COL.ramene('cli'); else { COL.ouvre(); COL.detache('cli'); } }], '-', ['Annuler le dernier changement', RET.annule, 'Ctrl+Z', !RET.peut], ['Rétablir', RET.refait, 'Ctrl+Y', !RET.peutR]]); });
  q('#ciSol').onclick = () => { showAll = !showAll; if (showAll) aide(2); qa('#ciTasks .hint').forEach((p, i) => { p.hidden = !showAll; p.classList.add('h2'); p.textContent = 'Commande attendue\n' + L.solExplain(TK[i]); }); qa('#ciTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#ciSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#ciReset').onclick = () => { if (!armReset) { armReset = true; q('#ciReset').textContent = 'Confirmer : tout effacer'; return; } loadLab(lab.id, true); };
  COL = Colonnes.monte(q('#ciView'), { quand: n => { if (n === 'cli' && N && COL && COL.ouvert) { if (!dev) showDev(lab.devs[0]); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); } } });
  window.CiscoUI.cols = COL;
  loadLab(ST.cur || LABS[0].id);
})();

/*CISCO_FIN*/
/* =====================================================================
   Constructeur de réseau : exercices de mise en place
   f(v) → { ctx, plan, goals:[texte, vérification, méthode, commandes], sol } ; v = valeurs (réseaux), tirées au hasard pour refaire l'exercice.
   La solution sert aussi au test automatique de chaque exercice.
   ===================================================================== */
const NetExos = (() => {
const S = CiscoSim, ip = S.ip2n, M24 = '255.255.255.0', M30 = '255.255.255.252';
const D = (N, id) => N.devs[id], has = (N, ...l) => l.every(i => D(N, i));
const lk = (N, a, b) => N.links.find(l => (l[0] === a && l[2] === b) || (l[0] === b && l[2] === a));
const port = (N, sw, d) => { const l = lk(N, sw, d); return l ? (l[0] === sw ? l[1] : l[3]) : null; };
const cab = (N, ...p) => p.every(([a, b]) => !!lk(N, a, b));
const pc = (N, id, a, m, g) => { const d = D(N, id); return !!d && d.ip === ip(a) && d.mask === ip(m || M24) && (g === undefined || d.gw === ip(g)); };
const ping = (N, a, b) => { const d = D(N, b); return has(N, a, b) && d.ip != null && S.ping(N, a, d.ip).ok; };
const pingIp = (N, a, x) => has(N, a) && S.ping(N, a, x).ok;
const ifIp = (N, r, a, m) => { const d = D(N, r); return !!d && Object.entries(d.ifs).some(([n, i]) => i.ip === ip(a) && i.mask === ip(m || M24) && S.ifStatus(N, r, n)[1] === 'up'); };
const acc = (N, sw, d, v) => { const p = port(N, sw, d), i = p && D(N, sw).ifs[p]; return !!i && i.mode === 'access' && i.vlan === v && !!D(N, sw).vlans[v]; };
const trk = (N, sw, d) => { const p = port(N, sw, d); return !!p && D(N, sw).ifs[p].mode === 'trunk'; };
const sav = (N, ...l) => l.every(i => D(N, i) && S.saved(D(N, i)));
const lease = (N, id, a) => { const d = D(N, id); return !!d && d.dhcp && d.ip != null && S.netOf(d.ip, ip(M24)) === ip(a) && !!d.dhcpSrv; };
const web = (N, id, nom) => { const d = D(N, id); if (!d) return false; const r = S.dnsAsk(N, d, nom); return !!r && r.ip != null && S.ping(N, id, r.ip, { proto: 'tcp', dport: 80 }).ok; };
const nat = (N, r) => Object.values(D(N, r).ifs).some(i => i.nat === 'inside') && Object.values(D(N, r).ifs).some(i => i.nat === 'outside');
const natRule = (N, r) => D(N, r).nat.dyn.some(x => x.overload && D(N, r).acls[x.acl]);
const rv = () => 2 + Math.floor(Math.random() * 180);
const abc = () => { const s = new Set(); while (s.size < 4) s.add(rv()); const [a, b, c, d] = [...s]; return { a, b, c, d }; };
const n = (x, h) => `192.168.${x}.${h}`;
const T_PC = 'Clique sur le PC, onglet « Configuration IP » : choisis « Adresse fixe », remplis les champs, puis « Appliquer ».';
const T_CAB = 'Choisis un câble dans la barre d\'outils, clique sur le premier appareil et son port, puis sur le second et son port. Câble : droit entre appareils différents (PC–switch, switch–routeur), croisé entre deux switchs, deux routeurs, ou un PC et un routeur.';
const T_POSE = 'Clique sur un appareil dans la barre d\'outils (ou fais-le glisser sur le plan). Les noms sont donnés dans l\'ordre : PC1, PC2…';
const gPose = (t, ...l) => [`Pose les appareils : ${t}.`, N => has(N, ...l), T_POSE, l.join(', ')];
const gCab = (t, ...p) => [t, N => cab(N, ...p), T_CAB, p.map(([a, b]) => a + ' ↔ ' + b).join('\n')];
const gPc = (id, a, g, d) => [`Règle ${id} : ${a}/24` + (g ? `, passerelle ${g}` : '') + (d ? `, DNS ${d}` : '') + '.', N => pc(N, id, a, M24, g || undefined) && (!d || D(N, id).dns === ip(d)), T_PC, `Adresse ${a}, masque ${M24}` + (g ? `, passerelle ${g}` : '') + (d ? `, DNS ${d}` : '')];
const gSave = (...l) => [`Sauvegarde la configuration de ${l.join(', ')}.`, N => sav(N, ...l), 'Sans sauvegarde, tout est perdu au redémarrage. Il faut copier la configuration en cours (running) vers la configuration de démarrage (startup).', 'copy running-config startup-config'];
const int = (i, a, m) => [`interface ${i}`, `ip address ${a} ${m || M24}`, 'no shutdown', 'exit'];
const accs = (p, v) => [`interface ${p}`, 'switchport mode access', `switchport access vlan ${v}`, 'exit'];
const trunk = p => [`interface ${p}`, 'switchport mode trunk', 'exit'];
const sub = (v, a) => [`interface g0/0.${v}`, `encapsulation dot1q ${v}`, `ip address ${a} ${M24}`, 'exit'];
const P = (x, y) => ({ x, y });
const st = (a, g, dns) => ({ ip: a, mask: M24, gw: g || null, dns: dns || null });

const E = [
{ id: 'lan', niv: 1, min: 10, t: 'Ton premier réseau local', def: { a: 10 }, f: v => ({
  ctx: 'Une petite association a deux PC à relier pour échanger des fichiers. Il n\'y a pas d\'Internet, donc pas besoin de routeur.',
  plan: [['Poste', 'Adresse', 'Masque'], ['PC1', n(v.a, 10), M24], ['PC2', n(v.a, 20), M24]],
  goals: [gPose('2 PC et 1 switch', 'PC1', 'PC2', 'SW1'), gCab('Branche les deux PC sur le switch.', ['PC1', 'SW1'], ['PC2', 'SW1']), gPc('PC1', n(v.a, 10)), gPc('PC2', n(v.a, 20)),
   ['Vérifie : PC1 et PC2 communiquent (outil « Tester »).', N => ping(N, 'PC1', 'PC2') && pc(N, 'PC1', n(v.a, 10)) && pc(N, 'PC2', n(v.a, 20)), 'Deux postes d\'un même LAN communiquent s\'ils ont le même masque et la même adresse réseau. Si le ping échoue, compare les deux configurations.', `Sur PC1 : ping ${n(v.a, 20)}`]],
  sol: { devs: { PC1: P(250, 330), PC2: P(750, 330), SW1: P(500, 130) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2']], pc: { PC1: st(n(v.a, 10)), PC2: st(n(v.a, 20)) } },
  learn: ['Un switch relie des postes d\'un même réseau, sans configuration.', 'Même réseau = même masque et même adresse réseau.', 'Pas besoin de passerelle tant qu\'on reste dans le LAN.'] }) },

{ id: 'adr', niv: 2, min: 12, t: 'Choisis toi-même les adresses', def: { a: 15, k: 2 }, rnd: () => ({ a: rv(), k: 1 + Math.floor(Math.random() * 6) }), f: v => { const b = 32 * v.k, net = ip(n(v.a, b)), m = '255.255.255.224', L = ['PC1', 'PC2', 'PC3'], ok = (N, i) => { const d = D(N, i); return !!d && d.mask === ip(m) && d.ip > net && d.ip < net + 31; }; return {
  ctx: `L'administrateur t'a réservé un seul sous-réseau pour l'atelier : ${n(v.a, b)}/27. À toi de calculer le masque et de choisir trois adresses valides.`,
  plan: [['Élément', 'Valeur'], ['Sous-réseau', n(v.a, b) + '/27'], ['Masque', 'à calculer'], ['Adresses des PC', 'à choisir']],
  goals: [gPose('3 PC et 1 switch', ...L, 'SW1'), gCab('Branche les trois PC sur le switch.', ...L.map(x => [x, 'SW1'])),
   ...L.map(i => [`Donne à ${i} une adresse utilisable du sous-réseau, avec le bon masque.`, N => ok(N, i) && L.every(o => o === i || !D(N, o) || D(N, o).ip !== D(N, i).ip), `/27 = 27 bits à 1, donc 3 bits dans le dernier octet. Pas = 256 − (valeur du masque). L'adresse réseau et le broadcast ne sont pas utilisables, et chaque adresse doit être unique.`, `Masque ${m}. Adresses utilisables : ${n(v.a, b + 1)} à ${n(v.a, b + 30)} (broadcast ${n(v.a, b + 31)}).`]),
   ['Les trois PC communiquent entre eux.', N => L.every(i => ok(N, i)) && ping(N, 'PC1', 'PC2') && ping(N, 'PC2', 'PC3') && ping(N, 'PC1', 'PC3'), 'Teste avec l\'outil « Tester » entre chaque paire de PC.', 'ping depuis PC1 vers PC2 et PC3']],
  sol: { devs: { PC1: P(200, 340), PC2: P(500, 360), PC3: P(800, 340), SW1: P(500, 130) }, links: L.map((x, i) => [x, '', 'SW1', 'f0/' + (i + 1)]), pc: Object.fromEntries(L.map((x, i) => [x, { ip: n(v.a, b + 1 + i), mask: m, gw: null, dns: null }])) },
  learn: ['/27 = 255.255.255.224 : 32 adresses, 30 utilisables.', 'La première (réseau) et la dernière (broadcast) ne se donnent jamais à un poste.'] }; } },

{ id: 'swadm', niv: 2, min: 15, t: 'Un switch administrable à distance', def: { a: 20 }, f: v => ({
  ctx: 'Le service informatique veut administrer le switch depuis son poste, sans se déplacer avec un câble console.',
  plan: [['Appareil', 'Adresse', 'Masque'], ['PC1', n(v.a, 10), M24], ['SW1 (interface vlan 1)', n(v.a, 2), M24]],
  goals: [gPose('1 PC et 1 switch', 'PC1', 'SW1'), gCab('Branche PC1 sur le switch.', ['PC1', 'SW1']), gPc('PC1', n(v.a, 10)),
   ['Nomme le switch SW-ADMIN.', N => D(N, 'SW1').hostname === 'SW-ADMIN', 'Mode privilégié (enable), puis configuration globale (configure terminal), puis la commande qui change le nom.', 'enable\nconfigure terminal\nhostname SW-ADMIN'],
   ['Protège le mode privilégié avec le mot de passe chiffré « class ».', N => { const s = D(N, 'SW1').secret; return !!s && (s === 'class' || s.pw === 'class' || JSON.stringify(s).includes('class')); }, 'En configuration globale : la version chiffrée de « enable password ».', 'enable secret class'],
   [`Donne au switch l'adresse d'administration ${n(v.a, 2)}/24.`, N => ifIp(N, 'SW1', n(v.a, 2)), 'Un switch de couche 2 n\'a pas d\'adresse sur ses ports : elle se met sur l\'interface virtuelle vlan 1, qui est éteinte au départ.', `interface vlan 1\nip address ${n(v.a, 2)} ${M24}\nno shutdown`],
   ['PC1 joint l\'adresse du switch.', N => ifIp(N, 'SW1', n(v.a, 2)) && pingIp(N, 'PC1', n(v.a, 2)), 'Depuis PC1, onglet « Invite de commandes ».', `ping ${n(v.a, 2)}`], gSave('SW1')],
  sol: { devs: { PC1: P(300, 330), SW1: P(650, 150) }, links: [['PC1', '', 'SW1', 'f0/1']], pc: { PC1: st(n(v.a, 10)) }, cli: { SW1: ['hostname SW-ADMIN', 'enable secret class', ...int('vlan 1', n(v.a, 2))] } },
  learn: ['L\'adresse d\'un switch se met sur l\'interface vlan 1.', 'enable secret chiffre le mot de passe, contrairement à enable password.'] }) },

{ id: 'rout', niv: 2, min: 15, t: 'Relier deux réseaux avec un routeur', def: { a: 1, b: 2 }, f: v => ({
  ctx: 'L\'accueil et l\'atelier ont chacun leur réseau. Ils doivent maintenant pouvoir se joindre.',
  plan: [['Appareil', 'Adresse', 'Passerelle'], ['PC1 (accueil)', n(v.a, 10) + '/24', n(v.a, 254)], ['PC2 (atelier)', n(v.b, 10) + '/24', n(v.b, 254)], ['R1 côté accueil', n(v.a, 254) + '/24', '—'], ['R1 côté atelier', n(v.b, 254) + '/24', '—']],
  goals: [gPose('2 PC, 2 switchs et 1 routeur', 'PC1', 'PC2', 'SW1', 'SW2', 'R1'), gCab('Câble : PC1 et R1 sur SW1, PC2 et R1 sur SW2.', ['PC1', 'SW1'], ['R1', 'SW1'], ['PC2', 'SW2'], ['R1', 'SW2']),
   gPc('PC1', n(v.a, 10), n(v.a, 254)), gPc('PC2', n(v.b, 10), n(v.b, 254)),
   [`Configure l'interface de R1 côté accueil : ${n(v.a, 254)}/24.`, N => ifIp(N, 'R1', n(v.a, 254)), 'Repère sur le plan le port branché vers SW1. Les interfaces d\'un routeur sont éteintes au départ : il faut une adresse ET les allumer.', int('g0/0', n(v.a, 254)).join('\n')],
   [`Configure l'interface de R1 côté atelier : ${n(v.b, 254)}/24.`, N => ifIp(N, 'R1', n(v.b, 254)), 'Même chose sur le port branché vers SW2.', int('g0/1', n(v.b, 254)).join('\n')],
   ['PC1 et PC2 communiquent.', N => ping(N, 'PC1', 'PC2'), 'Sur R1, « show ip route » doit montrer les deux réseaux avec un C (directement connecté).', `Sur PC1 : ping ${n(v.b, 10)}`], gSave('R1')],
  sol: { devs: { PC1: P(120, 350), SW1: P(280, 200), R1: P(500, 100), SW2: P(720, 200), PC2: P(880, 350) }, links: [['PC1', '', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'SW2', 'g0/1'], ['PC2', '', 'SW2', 'f0/1']], pc: { PC1: st(n(v.a, 10), n(v.a, 254)), PC2: st(n(v.b, 10), n(v.b, 254)) }, cli: { R1: [...int('g0/0', n(v.a, 254)), ...int('g0/1', n(v.b, 254))] } },
  learn: ['La passerelle d\'un poste = l\'adresse du routeur dans SON réseau.', 'Un routeur connaît tout seul les réseaux branchés sur lui (C dans show ip route).'] }) },

{ id: 'vlan', niv: 3, min: 20, t: 'Séparer deux services avec des VLAN', def: { a: 10, b: 20 }, f: v => ({
  ctx: 'La comptabilité et les ventes partagent le même switch. La direction veut que les deux services ne se voient plus, sans acheter un deuxième switch.',
  plan: [['VLAN', 'Postes', 'Réseau'], ['10 COMPTA', 'PC1 .1, PC2 .2', n(v.a, 0) + '/24'], ['20 VENTES', 'PC3 .1, PC4 .2', n(v.b, 0) + '/24']],
  goals: [gPose('4 PC et 1 switch', 'PC1', 'PC2', 'PC3', 'PC4', 'SW1'), gCab('Branche les quatre PC sur SW1.', ...[1, 2, 3, 4].map(i => ['PC' + i, 'SW1'])),
   ['Règle l\'adresse des quatre PC (sans passerelle).', N => pc(N, 'PC1', n(v.a, 1)) && pc(N, 'PC2', n(v.a, 2)) && pc(N, 'PC3', n(v.b, 1)) && pc(N, 'PC4', n(v.b, 2)), T_PC, `PC1 ${n(v.a, 1)} · PC2 ${n(v.a, 2)} · PC3 ${n(v.b, 1)} · PC4 ${n(v.b, 2)} · masque ${M24}`],
   ['Crée le VLAN 10 nommé COMPTA et le VLAN 20 nommé VENTES.', N => { const V = D(N, 'SW1').vlans; return /^compta$/i.test(V[10] || '') && /^ventes$/i.test(V[20] || ''); }, 'En configuration globale : entre dans chaque VLAN, puis donne-lui un nom.', 'vlan 10\nname COMPTA\nvlan 20\nname VENTES'],
   ['Mets les ports de PC1 et PC2 dans le VLAN 10.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC2', 10), 'Regarde sur le plan le port de chaque PC. Sur chaque port : mode access, puis le numéro du VLAN.', [...accs('f0/1', 10), ...accs('f0/2', 10)].join('\n')],
   ['Mets les ports de PC3 et PC4 dans le VLAN 20.', N => acc(N, 'SW1', 'PC3', 20) && acc(N, 'SW1', 'PC4', 20), 'Même chose avec le VLAN 20.', [...accs('f0/3', 20), ...accs('f0/4', 20)].join('\n')],
   ['PC1 joint PC2, PC3 joint PC4, mais PC1 ne joint pas PC3.', N => ping(N, 'PC1', 'PC2') && ping(N, 'PC3', 'PC4') && !ping(N, 'PC1', 'PC3') && acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC3', 20), '« show vlan brief » montre quels ports sont dans quel VLAN.', 'show vlan brief'], gSave('SW1')],
  sol: { devs: { PC1: P(130, 350), PC2: P(370, 380), PC3: P(630, 380), PC4: P(870, 350), SW1: P(500, 130) }, links: [1, 2, 3, 4].map(i => ['PC' + i, '', 'SW1', 'f0/' + i]), pc: { PC1: st(n(v.a, 1)), PC2: st(n(v.a, 2)), PC3: st(n(v.b, 1)), PC4: st(n(v.b, 2)) }, cli: { SW1: ['vlan 10', 'name COMPTA', 'vlan 20', 'name VENTES', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 10), ...accs('f0/3', 20), ...accs('f0/4', 20)] } },
  learn: ['Un VLAN = un réseau séparé dans le même switch.', 'Un port vers un poste est en mode access, dans un seul VLAN.', 'Pour passer d\'un VLAN à l\'autre, il faut un routeur.'] }) },

{ id: 'trunk', niv: 3, min: 20, t: 'Les mêmes VLAN sur deux étages', def: { a: 10, b: 20 }, f: v => ({
  ctx: 'La comptabilité et les ventes ont chacune un poste à chaque étage. Il y a un switch par étage et un seul câble entre les deux.',
  plan: [['VLAN', 'Étage 1 (SW1)', 'Étage 2 (SW2)'], ['10', 'PC1 ' + n(v.a, 1), 'PC2 ' + n(v.a, 2)], ['20', 'PC3 ' + n(v.b, 1), 'PC4 ' + n(v.b, 2)]],
  goals: [gPose('4 PC et 2 switchs', 'PC1', 'PC2', 'PC3', 'PC4', 'SW1', 'SW2'), gCab('Câble : PC1 et PC3 sur SW1, PC2 et PC4 sur SW2, et SW1 avec SW2.', ['PC1', 'SW1'], ['PC3', 'SW1'], ['PC2', 'SW2'], ['PC4', 'SW2'], ['SW1', 'SW2']),
   ['Règle l\'adresse des quatre PC (masque /24).', N => pc(N, 'PC1', n(v.a, 1)) && pc(N, 'PC2', n(v.a, 2)) && pc(N, 'PC3', n(v.b, 1)) && pc(N, 'PC4', n(v.b, 2)), T_PC, `PC1 ${n(v.a, 1)} · PC2 ${n(v.a, 2)} · PC3 ${n(v.b, 1)} · PC4 ${n(v.b, 2)}`],
   ['Sur SW1 : crée les VLAN 10 et 20, et place PC1 et PC3.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC3', 20), 'Crée les VLAN, puis mets chaque port en access dans le bon VLAN.', ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20)].join('\n')],
   ['Sur SW2 : crée les VLAN 10 et 20, et place PC2 et PC4.', N => acc(N, 'SW2', 'PC2', 10) && acc(N, 'SW2', 'PC4', 20), 'Les VLAN doivent exister sur les deux switchs.', ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20)].join('\n')],
   ['Mets le lien entre les deux switchs en trunk, des deux côtés.', N => trk(N, 'SW1', 'SW2') && trk(N, 'SW2', 'SW1'), 'Un port access ne transporte qu\'un VLAN. Pour en faire passer plusieurs sur un seul câble, il faut un trunk (802.1Q).', trunk('g0/1').join('\n')],
   ['PC1 joint PC2 et PC3 joint PC4, d\'un étage à l\'autre.', N => ping(N, 'PC1', 'PC2') && ping(N, 'PC3', 'PC4'), '« show interfaces trunk » montre les trunks et les VLAN qui y passent.', 'show interfaces trunk'], gSave('SW1', 'SW2')],
  sol: { devs: { PC1: P(120, 370), PC3: P(360, 390), SW1: P(250, 150), SW2: P(750, 150), PC2: P(640, 390), PC4: P(880, 370) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC3', '', 'SW1', 'f0/2'], ['PC2', '', 'SW2', 'f0/1'], ['PC4', '', 'SW2', 'f0/2'], ['SW1', 'g0/1', 'SW2', 'g0/1']], pc: { PC1: st(n(v.a, 1)), PC2: st(n(v.a, 2)), PC3: st(n(v.b, 1)), PC4: st(n(v.b, 2)) }, cli: Object.fromEntries(['SW1', 'SW2'].map(s => [s, ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20), ...trunk('g0/1')]])) },
  learn: ['Un trunk transporte plusieurs VLAN sur un seul câble, avec une étiquette 802.1Q.', 'Chaque VLAN doit être créé sur chaque switch.'] }) },

{ id: 'ros', niv: 4, min: 25, t: 'Faire communiquer les VLAN (router-on-a-stick)', def: { a: 10, b: 20 }, f: v => ({
  ctx: 'Finalement, la comptabilité (VLAN 10) et les ventes (VLAN 20) doivent échanger des fichiers. Tu as un routeur, avec un seul câble vers le switch.',
  plan: [['VLAN', 'Poste', 'Passerelle (R1)'], ['10', 'PC1 ' + n(v.a, 1) + '/24', n(v.a, 254)], ['20', 'PC2 ' + n(v.b, 1) + '/24', n(v.b, 254)]],
  goals: [gPose('2 PC, 1 switch et 1 routeur', 'PC1', 'PC2', 'SW1', 'R1'), gCab('Branche PC1, PC2 et R1 sur SW1.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['R1', 'SW1']), gPc('PC1', n(v.a, 1), n(v.a, 254)), gPc('PC2', n(v.b, 1), n(v.b, 254)),
   ['Sur SW1 : VLAN 10 pour PC1, VLAN 20 pour PC2.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC2', 20), 'Crée les deux VLAN, puis règle les deux ports en access.', ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20)].join('\n')],
   ['Sur SW1 : mets le port vers R1 en trunk.', N => trk(N, 'SW1', 'R1'), 'Les deux VLAN passent par le même câble.', trunk('g0/1').join('\n')],
   [`Sur R1 : une sous-interface par VLAN (${n(v.a, 254)} et ${n(v.b, 254)}).`, N => ifIp(N, 'R1', n(v.a, 254)) && ifIp(N, 'R1', n(v.b, 254)), 'Allume d\'abord l\'interface physique (sans adresse). Puis, pour chaque VLAN : la sous-interface, l\'étiquette (encapsulation dot1q), et enfin l\'adresse.', ['interface g0/0', 'no shutdown', 'exit', ...sub(10, n(v.a, 254)), ...sub(20, n(v.b, 254))].join('\n')],
   ['PC1 et PC2 communiquent.', N => ping(N, 'PC1', 'PC2') && acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'PC2', 20), 'Sur R1, « show ip interface brief » : les deux sous-interfaces doivent être up / up.', `Sur PC1 : ping ${n(v.b, 1)}`], gSave('SW1', 'R1')],
  sol: { devs: { PC1: P(250, 380), PC2: P(750, 380), SW1: P(500, 260), R1: P(500, 90) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']], pc: { PC1: st(n(v.a, 1), n(v.a, 254)), PC2: st(n(v.b, 1), n(v.b, 254)) }, cli: { SW1: ['vlan 10', 'vlan 20', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 20), ...trunk('g0/1')], R1: ['interface g0/0', 'no shutdown', 'exit', ...sub(10, n(v.a, 254)), ...sub(20, n(v.b, 254))] } },
  learn: ['Une sous-interface par VLAN ; elle sert de passerelle aux postes du VLAN.', 'L\'encapsulation se tape avant l\'adresse IP.'] }) },

{ id: 'dhcp', niv: 3, min: 20, t: 'Distribuer les adresses avec DHCP', def: { a: 30 }, f: v => ({
  ctx: 'L\'entreprise grandit et en a assez de régler chaque PC à la main. Le routeur doit donner les adresses automatiquement.',
  plan: [['Élément', 'Valeur'], ['Réseau', n(v.a, 0) + '/24'], ['Passerelle (R1)', n(v.a, 254)], ['Adresses réservées', n(v.a, 1) + ' à ' + n(v.a, 20)], ['DNS à donner', '8.8.8.8']],
  goals: [gPose('2 PC, 1 switch et 1 routeur', 'PC1', 'PC2', 'SW1', 'R1'), gCab('Branche PC1, PC2 et R1 sur SW1.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['R1', 'SW1']),
   [`Configure l'interface de R1 : ${n(v.a, 254)}/24.`, N => ifIp(N, 'R1', n(v.a, 254)), 'Adresse, masque, puis no shutdown.', int('g0/0', n(v.a, 254)).join('\n')],
   [`Exclus les adresses ${n(v.a, 1)} à ${n(v.a, 20)} de la distribution.`, N => D(N, 'R1').dhcp.excl.some(([x, y]) => x <= ip(n(v.a, 1)) && y >= ip(n(v.a, 20))), 'Les adresses réservées (serveurs, imprimantes) s\'excluent en configuration globale, avant de créer le pool.', `ip dhcp excluded-address ${n(v.a, 1)} ${n(v.a, 20)}`],
   ['Crée le pool DHCP : réseau, passerelle et DNS.', N => Object.values(D(N, 'R1').dhcp.pools).some(p => p.net === ip(n(v.a, 0)) && p.mask === ip(M24) && p.gw === ip(n(v.a, 254)) && p.dns === ip('8.8.8.8')), 'Dans le pool, trois informations : le réseau à distribuer, la passerelle (default-router) et le serveur DNS (dns-server).', `ip dhcp pool LAN\nnetwork ${n(v.a, 0)} ${M24}\ndefault-router ${n(v.a, 254)}\ndns-server 8.8.8.8`],
   ['Mets PC1 et PC2 en DHCP : ils reçoivent une adresse.', N => lease(N, 'PC1', n(v.a, 0)) && lease(N, 'PC2', n(v.a, 0)) && D(N, 'PC1').ip > ip(n(v.a, 20)) && D(N, 'PC2').ip > ip(n(v.a, 20)), 'Onglet « Configuration IP » : choisis « Automatique (DHCP) ». Une adresse en 169.254… veut dire qu\'aucun serveur n\'a répondu.', 'Sur chaque PC : ipconfig /renew\nSur R1 : show ip dhcp binding'], gSave('R1')],
  sol: { devs: { PC1: P(250, 380), PC2: P(750, 380), SW1: P(500, 260), R1: P(500, 90) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0']], pc: { PC1: 'dhcp', PC2: 'dhcp' }, cli: { R1: [...int('g0/0', n(v.a, 254)), `ip dhcp excluded-address ${n(v.a, 1)} ${n(v.a, 20)}`, 'ip dhcp pool LAN', `network ${n(v.a, 0)} ${M24}`, `default-router ${n(v.a, 254)}`, 'dns-server 8.8.8.8', 'exit'] } },
  learn: ['Un pool DHCP = réseau + passerelle + DNS.', '169.254.x.x (APIPA) = aucun serveur DHCP n\'a répondu.'] }) },

{ id: 'stat', niv: 3, min: 25, t: 'Relier deux sites (routes statiques)', def: { a: 1, b: 2, c: 1 }, f: v => { const w = h => `10.0.${v.c}.${h}`; return {
  ctx: 'Le siège et l\'agence sont reliés par une liaison entre leurs deux routeurs. Les postes des deux sites doivent communiquer.',
  plan: [['Appareil', 'Adresse', 'Passerelle'], ['PC1 (siège)', n(v.a, 10) + '/24', n(v.a, 254)], ['PC2 (agence)', n(v.b, 10) + '/24', n(v.b, 254)], ['R1 – liaison', w(1) + '/30', '—'], ['R2 – liaison', w(2) + '/30', '—']],
  goals: [gPose('2 PC, 2 switchs et 2 routeurs', 'PC1', 'PC2', 'SW1', 'SW2', 'R1', 'R2'), gCab('Câble PC1–SW1–R1, puis R1–R2, puis R2–SW2–PC2.', ['PC1', 'SW1'], ['SW1', 'R1'], ['R1', 'R2'], ['R2', 'SW2'], ['PC2', 'SW2']),
   gPc('PC1', n(v.a, 10), n(v.a, 254)), gPc('PC2', n(v.b, 10), n(v.b, 254)),
   ['Configure les deux interfaces de R1.', N => ifIp(N, 'R1', n(v.a, 254)) && ifIp(N, 'R1', w(1), M30), '/30 = 255.255.255.252 : juste deux adresses, idéal entre deux routeurs. L\'interface reste « down » tant que l\'autre côté est éteint.', [...int('g0/0', n(v.a, 254)), ...int('g0/1', w(1), M30)].join('\n')],
   ['Configure les deux interfaces de R2.', N => ifIp(N, 'R2', n(v.b, 254)) && ifIp(N, 'R2', w(2), M30), 'Même chose avec les adresses de R2.', [...int('g0/0', n(v.b, 254)), ...int('g0/1', w(2), M30)].join('\n')],
   ['Sur R1, ajoute la route vers le réseau de l\'agence.', N => D(N, 'R1').routes.some(r => S.netOf(ip(n(v.b, 0)), r.mask) === r.net), 'R1 ne connaît que ses réseaux branchés. Une route statique = réseau à atteindre, son masque, et le prochain routeur.', `ip route ${n(v.b, 0)} ${M24} ${w(2)}`],
   ['Sur R2, ajoute la route de retour vers le siège.', N => D(N, 'R2').routes.some(r => S.netOf(ip(n(v.a, 0)), r.mask) === r.net), 'Un ping fait un aller et un retour : sans route sur R2, la réponse se perd.', `ip route ${n(v.a, 0)} ${M24} ${w(1)}`],
   ['PC1 et PC2 communiquent.', N => ping(N, 'PC1', 'PC2'), '« show ip route » sur chaque routeur : tu dois voir une ligne S vers l\'autre site.', `Sur PC1 : tracert ${n(v.b, 10)}`], gSave('R1', 'R2')],
  sol: { devs: { PC1: P(90, 380), SW1: P(200, 220), R1: P(370, 100), R2: P(630, 100), SW2: P(800, 220), PC2: P(910, 380) }, links: [['PC1', '', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 'g0/0', 'SW2', 'g0/1'], ['PC2', '', 'SW2', 'f0/1']], pc: { PC1: st(n(v.a, 10), n(v.a, 254)), PC2: st(n(v.b, 10), n(v.b, 254)) }, cli: { R1: [...int('g0/0', n(v.a, 254)), ...int('g0/1', w(1), M30), `ip route ${n(v.b, 0)} ${M24} ${w(2)}`], R2: [...int('g0/0', n(v.b, 254)), ...int('g0/1', w(2), M30), `ip route ${n(v.a, 0)} ${M24} ${w(1)}`] } },
  learn: ['Une route statique se met dans les deux sens.', 'Le prochain saut est l\'adresse du routeur voisin, sur la liaison commune.'] }; } },

{ id: 'serv', niv: 3, min: 20, t: 'Un intranet avec serveur DNS et web', def: { a: 40 }, f: v => ({
  ctx: 'L\'entreprise veut un site intranet que les salariés ouvrent par son nom : intranet.tssr.local. Un seul serveur fera le web et le DNS.',
  plan: [['Appareil', 'Adresse', 'DNS'], ['SRV1', n(v.a, 5) + '/24', n(v.a, 5)], ['PC1', n(v.a, 10) + '/24', n(v.a, 5)], ['PC2', n(v.a, 11) + '/24', n(v.a, 5)]],
  goals: [gPose('2 PC, 1 serveur et 1 switch', 'PC1', 'PC2', 'SRV1', 'SW1'), gCab('Branche les deux PC et le serveur sur SW1.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['SRV1', 'SW1']),
   gPc('SRV1', n(v.a, 5)), gPc('PC1', n(v.a, 10), '', n(v.a, 5)), gPc('PC2', n(v.a, 11), '', n(v.a, 5)),
   ['Sur SRV1, active le service web.', N => !!D(N, 'SRV1').web, 'Clique sur SRV1, onglet « Services ».', 'SRV1 → Services → Web : activé'],
   [`Sur SRV1, active le DNS et crée l'enregistrement A : intranet.tssr.local → ${n(v.a, 5)}.`, N => { const s = D(N, 'SRV1'); return s.dnsOn && (s.recs || []).some(r => r[0] === 'intranet.tssr.local' && r[1] === n(v.a, 5)); }, 'Un enregistrement A associe un nom à une adresse IPv4.', `SRV1 → Services → DNS : activé, nom intranet.tssr.local, adresse ${n(v.a, 5)}`],
   ['PC1 et PC2 ouvrent http://intranet.tssr.local.', N => web(N, 'PC1', 'intranet.tssr.local') && web(N, 'PC2', 'intranet.tssr.local'), 'Teste le nom avec nslookup, puis la page avec curl. Si le nom ne marche pas mais que l\'adresse IP marche, c\'est le DNS.', 'nslookup intranet.tssr.local\ncurl http://intranet.tssr.local']],
  sol: { devs: { PC1: P(200, 370), PC2: P(500, 390), SRV1: P(800, 370), SW1: P(500, 140) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SRV1', '', 'SW1', 'g0/1']], pc: { SRV1: st(n(v.a, 5), null, n(v.a, 5)), PC1: st(n(v.a, 10), null, n(v.a, 5)), PC2: st(n(v.a, 11), null, n(v.a, 5)) }, srv: { SRV1: { web: true, dnsOn: true, recs: [['intranet.tssr.local', n(v.a, 5)]] } } },
  learn: ['Le poste demande d\'abord l\'adresse au DNS, puis se connecte au serveur web (port 80).', 'Ping vers l\'IP qui marche + nom qui échoue = problème de DNS.'] }) },

{ id: 'relais', niv: 4, min: 25, t: 'Un seul serveur DHCP pour deux réseaux (relais)', def: { a: 50, b: 60 }, f: v => ({
  ctx: 'Le serveur DHCP est dans le réseau des serveurs. Les PC sont dans un autre réseau, derrière le routeur : leurs demandes DHCP ne le traversent pas toutes seules.',
  plan: [['Appareil', 'Adresse', 'Passerelle'], ['SRV1', n(v.a, 5) + '/24', n(v.a, 254)], ['R1 côté serveurs', n(v.a, 254) + '/24', '—'], ['R1 côté PC', n(v.b, 254) + '/24', '—'], ['PC1, PC2', 'par DHCP, à partir de ' + n(v.b, 100), n(v.b, 254)]],
  goals: [gPose('2 PC, 1 serveur, 2 switchs et 1 routeur', 'PC1', 'PC2', 'SRV1', 'SW1', 'SW2', 'R1'), gCab('Câble : SRV1 et R1 sur SW1 ; PC1, PC2 et R1 sur SW2.', ['SRV1', 'SW1'], ['R1', 'SW1'], ['PC1', 'SW2'], ['PC2', 'SW2'], ['R1', 'SW2']),
   gPc('SRV1', n(v.a, 5), n(v.a, 254)),
   ['Configure les deux interfaces de R1.', N => ifIp(N, 'R1', n(v.a, 254)) && ifIp(N, 'R1', n(v.b, 254)), 'Repère sur le plan quel port va vers quel switch.', [...int('g0/0', n(v.a, 254)), ...int('g0/1', n(v.b, 254))].join('\n')],
   [`Sur SRV1, active le DHCP pour le réseau ${n(v.b, 0)}/24, à partir de ${n(v.b, 100)}.`, N => { const s = D(N, 'SRV1'), p = s.dhcp && s.dhcpOn && Object.values(s.dhcp.pools)[0]; return !!p && p.net === ip(n(v.b, 0)) && p.gw === ip(n(v.b, 254)) && s.dhcp.excl.some(([x, y]) => y === ip(n(v.b, 99))); }, 'Clique sur SRV1, onglet « Services ». La plage distribuée est celle du réseau des PC, pas celle du serveur.', `SRV1 → Services → DHCP : réseau ${n(v.b, 0)}, masque ${M24}, passerelle ${n(v.b, 254)}, première adresse ${n(v.b, 100)}`],
   ['Sur R1, configure le relais DHCP du côté des PC.', N => { const p = port(N, 'R1', 'SW2'); return !!p && Object.entries(D(N, 'R1').ifs).some(([k, i]) => k.split('.')[0] === p && i.helper === ip(n(v.a, 5))); }, 'Une demande DHCP est un broadcast : un routeur ne la transmet pas. Sur l\'interface qui reçoit la demande (côté PC), on indique l\'adresse du serveur.', `interface g0/1\nip helper-address ${n(v.a, 5)}`],
   ['PC1 et PC2 reçoivent leur adresse du serveur.', N => lease(N, 'PC1', n(v.b, 0)) && lease(N, 'PC2', n(v.b, 0)) && D(N, 'PC1').dhcpSrv === 'SRV1', 'Mets les PC en « Automatique (DHCP) ».', 'ipconfig /renew'], gSave('R1')],
  sol: { devs: { SRV1: P(120, 360), SW1: P(270, 200), R1: P(500, 100), SW2: P(720, 200), PC1: P(630, 390), PC2: P(880, 370) }, links: [['SRV1', '', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'SW2', 'g0/1'], ['PC1', '', 'SW2', 'f0/1'], ['PC2', '', 'SW2', 'f0/2']], pc: { SRV1: st(n(v.a, 5), n(v.a, 254)), PC1: 'dhcp', PC2: 'dhcp' }, srv: { SRV1: { dhcp: { net: n(v.b, 0), mask: M24, gw: n(v.b, 254), dns: '', first: n(v.b, 100) } } }, cli: { R1: [...int('g0/0', n(v.a, 254)), 'interface g0/1', `ip address ${n(v.b, 254)} ${M24}`, `ip helper-address ${n(v.a, 5)}`, 'no shutdown', 'exit'] } },
  learn: ['Un routeur bloque les broadcasts, donc les demandes DHCP.', 'ip helper-address se met sur l\'interface côté clients.', 'Le serveur a besoin d\'une passerelle pour répondre.'] }) },

{ id: 'ospf', niv: 5, min: 35, t: 'Trois sites en triangle avec OSPF', def: { a: 1, b: 2, c: 3 }, f: v => { const X = [v.a, v.b, v.c], L = [1, 2, 3];
  const cli = i => { const A = { 1: [['g0/1', '10.0.0.1', '10.0.0.0'], ['g0/2', '10.0.0.10', '10.0.0.8']], 2: [['g0/1', '10.0.0.2', '10.0.0.0'], ['g0/2', '10.0.0.5', '10.0.0.4']], 3: [['g0/1', '10.0.0.6', '10.0.0.4'], ['g0/2', '10.0.0.9', '10.0.0.8']] }[i]; return [...int('g0/0', n(X[i - 1], 254)), ...A.flatMap(([p, a]) => int(p, a, M30)), 'router ospf 1', `network ${n(X[i - 1], 0)} 0.0.0.255 area 0`, ...A.map(([, , w]) => `network ${w} 0.0.0.3 area 0`), 'exit']; };
  return {
  ctx: 'Trois agences sont reliées en triangle. Si une liaison tombe, le trafic doit passer par l\'autre chemin sans que personne n\'intervienne : le routage statique ne suffit plus.',
  plan: [['Lien / LAN', 'Réseau', 'Adresses'], ...L.map(i => [`LAN de R${i}`, n(X[i - 1], 0) + '/24', `R${i} .254 · PC${i} .10`]), ['R1–R2', '10.0.0.0/30', 'R1 .1 · R2 .2'], ['R2–R3', '10.0.0.4/30', 'R2 .5 · R3 .6'], ['R3–R1', '10.0.0.8/30', 'R3 .9 · R1 .10']],
  goals: [gPose('3 routeurs et 3 PC', 'R1', 'R2', 'R3', 'PC1', 'PC2', 'PC3'), gCab('Câble le triangle R1–R2–R3, et chaque PC sur son routeur.', ['R1', 'R2'], ['R2', 'R3'], ['R3', 'R1'], ['PC1', 'R1'], ['PC2', 'R2'], ['PC3', 'R3']),
   ['Règle les trois PC (.10, passerelle .254).', N => L.every(i => pc(N, 'PC' + i, n(X[i - 1], 10), M24, n(X[i - 1], 254))), T_PC, L.map(i => `PC${i} : ${n(X[i - 1], 10)}, passerelle ${n(X[i - 1], 254)}`).join('\n')],
   ...L.map(i => [`Configure les trois interfaces de R${i}.`, N => ifIp(N, 'R' + i, n(X[i - 1], 254)) && { 1: ['10.0.0.1', '10.0.0.10'], 2: ['10.0.0.2', '10.0.0.5'], 3: ['10.0.0.6', '10.0.0.9'] }[i].every(a => ifIp(N, 'R' + i, a, M30)), 'Regarde les ports sur le plan. Les liaisons passent en « up » quand les deux côtés sont allumés.', cli(i).slice(0, 12).join('\n')]),
   ['Active OSPF (zone 0) : chaque routeur a deux voisins.', N => { const nb = S.build(N).ospf.nb; return ['R1', 'R2', 'R3'].every(r => (nb[r] || []).length === 2); }, 'Sur chaque routeur : router ospf 1, puis une ligne network par réseau branché, avec le masque générique (inverse du masque) et area 0. /30 → 0.0.0.3.', 'Sur R1 :\n' + cli(1).slice(12, -1).join('\n')],
   ['Les trois PC communiquent.', N => ping(N, 'PC1', 'PC2') && ping(N, 'PC2', 'PC3') && ping(N, 'PC1', 'PC3') && ['R1', 'R2', 'R3'].every(r => D(N, r).ospf && !D(N, r).routes.length), 'Les LAN doivent aussi être annoncés dans OSPF. « show ip route » : les réseaux appris ont un O. N\'ajoute pas de route statique.', 'show ip route'], gSave('R1', 'R2', 'R3')],
  sol: { devs: { R1: P(500, 90), R2: P(280, 280), R3: P(720, 280), PC1: P(760, 80), PC2: P(120, 400), PC3: P(880, 400) }, links: [['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 'g0/2', 'R3', 'g0/1'], ['R3', 'g0/2', 'R1', 'g0/2'], ['PC1', '', 'R1', 'g0/0'], ['PC2', '', 'R2', 'g0/0'], ['PC3', '', 'R3', 'g0/0']], pc: Object.fromEntries(L.map(i => ['PC' + i, st(n(X[i - 1], 10), n(X[i - 1], 254))])), cli: { R1: cli(1), R2: cli(2), R3: cli(3) } },
  learn: ['OSPF apprend les routes tout seul et trouve un autre chemin en cas de panne. Essaie : supprime le câble R1–R2, puis renvoie un ping.', 'Le masque générique est l\'inverse du masque : /30 → 0.0.0.3.'] }; } },

{ id: 'nat', niv: 4, min: 25, t: 'Donner Internet à tout le réseau (PAT)', def: { a: 1 }, f: v => ({
  ctx: 'Le fournisseur d\'accès a installé son routeur (FAI) et te donne une seule adresse publique. Tous les postes doivent sortir avec cette adresse. L\'appareil WEB représente un site sur Internet ; FAI et WEB sont déjà réglés et verrouillés.',
  plan: [['Appareil', 'Adresse', 'Passerelle'], ['PC1', n(v.a, 10) + '/24', n(v.a, 254)], ['PC2', n(v.a, 11) + '/24', n(v.a, 254)], ['R1 côté LAN', n(v.a, 254) + '/24', '—'], ['R1 côté Internet', '203.0.113.2/30', '203.0.113.1 (FAI)'], ['WEB (Internet)', '198.51.100.10', '—']],
  start: { devs: { FAI: P(720, 90), WEB: P(910, 90) }, links: [['FAI', 'g0/1', 'WEB', '']], pc: { WEB: { ip: '198.51.100.10', mask: M24, gw: '198.51.100.1', dns: null } }, srv: { WEB: { web: true } }, cli: { FAI: ['hostname FAI', ...int('g0/0', '203.0.113.1', M30), ...int('g0/1', '198.51.100.1')] }, lock: ['FAI', 'WEB'] },
  goals: [gPose('2 PC, 1 switch et 1 routeur', 'PC1', 'PC2', 'SW1', 'R1'), gCab('Câble : PC1, PC2 et R1 sur SW1, puis R1 vers FAI.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['R1', 'SW1'], ['R1', 'FAI']), gPc('PC1', n(v.a, 10), n(v.a, 254)), gPc('PC2', n(v.a, 11), n(v.a, 254)),
   ['Configure les deux interfaces de R1.', N => ifIp(N, 'R1', n(v.a, 254)) && ifIp(N, 'R1', '203.0.113.2', M30), '/30 = 255.255.255.252 côté FAI.', [...int('g0/0', n(v.a, 254)), ...int('g0/1', '203.0.113.2', M30)].join('\n')],
   ['Sur R1, ajoute la route par défaut vers le FAI.', N => D(N, 'R1').routes.some(r => r.net === 0 && r.mask === 0), '0.0.0.0 0.0.0.0 = « tout ce que je ne connais pas ».', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1'],
   ['Sur R1, indique le côté intérieur et le côté extérieur du NAT.', N => nat(N, 'R1'), 'Une commande sur chaque interface : inside côté LAN, outside côté FAI.', 'interface g0/0\nip nat inside\ninterface g0/1\nip nat outside'],
   ['Sur R1, active le PAT : PC1 et PC2 ouvrent le site 198.51.100.10.', N => natRule(N, 'R1') && ['PC1', 'PC2'].every(p => has(N, p) && S.ping(N, p, '198.51.100.10', { proto: 'tcp', dport: 80 }).ok), 'D\'abord une ACL qui désigne les adresses à traduire, puis la règle NAT avec « overload » : plusieurs postes partagent une seule adresse, grâce aux numéros de port.', `access-list 1 permit ${n(v.a, 0)} 0.0.0.255\nip nat inside source list 1 interface g0/1 overload`], gSave('R1')],
  sol: { devs: { PC1: P(90, 380), PC2: P(330, 390), SW1: P(210, 220), R1: P(460, 90) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'FAI', 'g0/0']], pc: { PC1: st(n(v.a, 10), n(v.a, 254)), PC2: st(n(v.a, 11), n(v.a, 254)) }, cli: { R1: ['interface g0/0', `ip address ${n(v.a, 254)} ${M24}`, 'ip nat inside', 'no shutdown', 'exit', 'interface g0/1', `ip address 203.0.113.2 ${M30}`, 'ip nat outside', 'no shutdown', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', `access-list 1 permit ${n(v.a, 0)} 0.0.0.255`, 'ip nat inside source list 1 interface g0/1 overload'] } },
  learn: ['Une adresse privée (192.168…) ne circule pas sur Internet : le NAT la remplace.', 'overload = PAT : un numéro de port par connexion.', 'show ip nat translations montre les traductions.'] }) },

{ id: 'pme', niv: 5, min: 60, t: 'Projet : le réseau complet d\'une PME', def: { a: 10, b: 20, c: 30 }, f: v => { const A = n(v.a, 254), B = n(v.b, 254), C = n(v.c, 254), s = n(v.c, 5); return {
  ctx: 'Une PME emménage. Deux services (administration et production) sur deux étages, un serveur intranet, et Internet pour tout le monde. Tu montes tout, de la prise au site web. FAI et WEB sont déjà réglés et verrouillés.',
  plan: [['VLAN', 'Réseau', 'Passerelle (R1)'], ['10 Administration (PC1, SW1)', n(v.a, 0) + '/24 · DHCP', A], ['20 Production (PC2, SW2)', n(v.b, 0) + '/24 · DHCP', B], ['30 Serveurs (SRV1, SW1)', 'SRV1 = ' + s + '/24', C], ['R1 vers FAI', '203.0.113.2/30', '203.0.113.1']],
  start: { devs: { FAI: P(720, 80), WEB: P(910, 80) }, links: [['FAI', 'g0/1', 'WEB', '']], pc: { WEB: { ip: '198.51.100.10', mask: M24, gw: '198.51.100.1', dns: null } }, srv: { WEB: { web: true } }, cli: { FAI: ['hostname FAI', ...int('g0/0', '203.0.113.1', M30), ...int('g0/1', '198.51.100.1')] }, lock: ['FAI', 'WEB'] },
  goals: [gPose('2 PC, 1 serveur, 2 switchs et 1 routeur', 'PC1', 'PC2', 'SRV1', 'SW1', 'SW2', 'R1'), gCab('Câble : PC1, SRV1, SW2 et R1 sur SW1 ; PC2 sur SW2 ; R1 vers FAI.', ['PC1', 'SW1'], ['SRV1', 'SW1'], ['SW2', 'SW1'], ['R1', 'SW1'], ['PC2', 'SW2'], ['R1', 'FAI']),
   ['VLAN 10, 20 et 30 : chaque poste dans le bon VLAN.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW1', 'SRV1', 30) && acc(N, 'SW2', 'PC2', 20), 'Crée les VLAN sur les deux switchs, puis mets les ports des postes en access.', ['vlan 10', 'vlan 20', 'vlan 30', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 30)].join('\n')],
   ['Trunks : SW1–SW2 (des deux côtés) et SW1–R1.', N => trk(N, 'SW1', 'SW2') && trk(N, 'SW2', 'SW1') && trk(N, 'SW1', 'R1'), 'Tout lien qui transporte plusieurs VLAN est un trunk.', trunk('g0/1').concat(trunk('g0/2')).join('\n')],
   ['Sur R1 : une sous-interface par VLAN, et l\'interface vers le FAI.', N => ifIp(N, 'R1', A) && ifIp(N, 'R1', B) && ifIp(N, 'R1', C) && ifIp(N, 'R1', '203.0.113.2', M30), 'Allume l\'interface physique, puis encapsulation et adresse sur chaque sous-interface.', ['interface g0/0', 'no shutdown', 'exit', ...sub(10, A), ...sub(20, B), ...sub(30, C), ...int('g0/1', '203.0.113.2', M30)].join('\n')],
   [`Règle SRV1 : ${s}/24, passerelle ${C}. Active le web et le DNS (intranet.pme.local → ${s}).`, N => { const d = D(N, 'SRV1'); return pc(N, 'SRV1', s, M24, C) && d.web && d.dnsOn && (d.recs || []).some(r => r[0] === 'intranet.pme.local' && r[1] === s); }, 'Onglets « Configuration IP » et « Services » de SRV1.', `Adresse ${s}, masque ${M24}, passerelle ${C} ; web activé ; DNS activé + enregistrement A`],
   [`Sur R1 : un pool DHCP pour chaque VLAN de postes, avec SRV1 comme DNS. PC1 et PC2 ont une adresse.`, N => lease(N, 'PC1', n(v.a, 0)) && lease(N, 'PC2', n(v.b, 0)) && D(N, 'PC1').dns === ip(s) && D(N, 'PC2').dns === ip(s), 'Deux pools : R1 choisit le bon selon la sous-interface par laquelle arrive la demande.', [`ip dhcp pool ADMIN`, `network ${n(v.a, 0)} ${M24}`, `default-router ${A}`, `dns-server ${s}`, 'exit', 'ip dhcp pool PROD', `network ${n(v.b, 0)} ${M24}`, `default-router ${B}`, `dns-server ${s}`].join('\n')],
   ['PC1 et PC2 ouvrent http://intranet.pme.local.', N => web(N, 'PC1', 'intranet.pme.local') && web(N, 'PC2', 'intranet.pme.local'), 'Avance par étapes : ping de la passerelle, ping de SRV1, nslookup, puis curl.', 'curl http://intranet.pme.local'],
   ['PC1 et PC2 ouvrent le site Internet 198.51.100.10 (route par défaut et PAT).', N => natRule(N, 'R1') && ['PC1', 'PC2'].every(p => has(N, p) && S.ping(N, p, '198.51.100.10', { proto: 'tcp', dport: 80 }).ok), 'inside sur chaque sous-interface, outside vers le FAI, une ACL qui autorise les réseaux internes, la règle overload et la route par défaut.', ['interface g0/0.10', 'ip nat inside', 'interface g0/0.20', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'access-list 1 permit 192.168.0.0 0.0.255.255', 'ip nat inside source list 1 interface g0/1 overload'].join('\n')], gSave('R1', 'SW1', 'SW2')],
  sol: { devs: { R1: P(480, 80), SW1: P(330, 230), SW2: P(680, 260), PC1: P(110, 330), SRV1: P(320, 410), PC2: P(850, 400) }, links: [['PC1', '', 'SW1', 'f0/1'], ['SRV1', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['SW1', 'g0/2', 'SW2', 'g0/1'], ['PC2', '', 'SW2', 'f0/1'], ['R1', 'g0/1', 'FAI', 'g0/0']], pc: { SRV1: st(s, C, s), PC1: 'dhcp', PC2: 'dhcp' }, srv: { SRV1: { web: true, dnsOn: true, recs: [['intranet.pme.local', s]] } },
   cli: { SW1: ['vlan 10', 'vlan 20', 'vlan 30', 'exit', ...accs('f0/1', 10), ...accs('f0/2', 30), ...trunk('g0/1'), ...trunk('g0/2')], SW2: ['vlan 10', 'vlan 20', 'vlan 30', 'exit', ...accs('f0/1', 20), ...trunk('g0/1')],
    R1: ['interface g0/0', 'no shutdown', 'exit', ...[[10, A], [20, B], [30, C]].flatMap(([k, a]) => [...sub(k, a).slice(0, -1), 'ip nat inside', 'exit']), 'interface g0/1', `ip address 203.0.113.2 ${M30}`, 'ip nat outside', 'no shutdown', 'exit', 'ip dhcp pool ADMIN', `network ${n(v.a, 0)} ${M24}`, `default-router ${A}`, `dns-server ${s}`, 'exit', 'ip dhcp pool PROD', `network ${n(v.b, 0)} ${M24}`, `default-router ${B}`, `dns-server ${s}`, 'exit', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'access-list 1 permit 192.168.0.0 0.0.255.255', 'ip nat inside source list 1 interface g0/1 overload'] } },
  learn: ['Un réseau d\'entreprise se monte par couches : câbles, VLAN, trunks, adresses, services, puis Internet.', 'Tester après chaque étape évite de chercher une panne dans tout le réseau à la fin.'] }; } }
];
/* ---------- Exercices proches du réel : « mont » = tout monter d'après une demande client, « exist » = reprendre un réseau en place ---------- */
const FAM = ['app', 'lab', 'mont', 'exist'];
const WEBIP = '198.51.100.10', PUB = '203.0.113.2', FAIP = '203.0.113.1';
const tcp = (N, a, x, port) => has(N, a) && S.ping(N, a, x, { proto: 'tcp', dport: port }).ok;
const web2 = (N, ...l) => l.every(i => has(N, i) && web(N, i, 'www.exemple.com'));
const si = (N, f) => { const M = JSON.parse(JSON.stringify(N, (k, v) => ['pend', 'hist', 'logq', 'startup', 'remote'].includes(k) ? undefined : v)); f(M); return M; };
const wf = (N, id, ssid) => { const d = D(N, id), a = d && S.assoc(N, d); return !!(a && a.ap) && d.wifi.ssid === ssid; };
const rtOut = [`ip route 0.0.0.0 0.0.0.0 ${FAIP}`, 'access-list 1 permit 192.168.0.0 0.0.255.255'];
const wan = (i, a, inn) => [...inn.flatMap(x => [`interface ${x}`, 'ip nat inside', 'exit']), `interface ${i}`, `ip address ${a} ${M30}`, 'ip nat outside', 'no shutdown', 'exit', `ip nat inside source list 1 interface ${i} overload`];
const pool = (nom, net, gw, dns) => [`ip dhcp pool ${nom}`, `network ${net} ${M24}`, `default-router ${gw}`, `dns-server ${dns}`, 'exit'];
const subs = L => ['interface g0/0', 'no shutdown', 'exit', ...L.flatMap(([v, a]) => sub(v, a))];
const tr3 = p => [`interface ${p}`, 'switchport trunk encapsulation dot1q', 'switchport mode trunk', 'exit'];
const nbO = (N, r, k) => (S.build(N).ospf.nb[r] || []).length === k;
/* Dernier objectif : tout marche encore, et c'est enregistré */
const fin = (G, ...l) => [...G, [`Tout fonctionne : sauvegarde ${l.join(', ')}.`, N => G.every(g => g[1](N)) && sav(N, ...l), 'Une réparation non enregistrée disparaît à la prochaine coupure de courant. Le but ne se coche que si tous les autres sont atteints.', 'copy running-config startup-config']];
const T_FW = 'Clique sur FW1. Onglet « Règles » : choisis la zone par laquelle le trafic entre. Les règles se lisent de haut en bas, la première qui correspond décide.';

/* Réseau d'une PME, en service : sert de départ à plusieurs exercices */
const VL = ['vlan 10', 'name BUREAU', 'vlan 20', 'name ATELIER', 'vlan 30', 'name SERVEURS', 'exit'];
const pme = () => ({
  devs: { NET1: P(860, 80), R1: P(560, 80), SW1: P(330, 230), SW2: P(790, 260), PC1: P(100, 330), SRV1: P(260, 430), IMP1: P(480, 430), PC2: P(690, 430), PC3: P(910, 430) },
  links: [['R1', 'g0/0', 'SW1', 'g0/1'], ['R1', 'g0/1', 'NET1', 'g0/0'], ['SW1', 'g0/2', 'SW2', 'g0/1'], ['PC1', '', 'SW1', 'f0/1'], ['SRV1', '', 'SW1', 'f0/2'], ['IMP1', '', 'SW1', 'f0/3'], ['PC2', '', 'SW2', 'f0/1'], ['PC3', '', 'SW2', 'f0/2']],
  nom: { PC1: 'Accueil', PC2: 'Nadia', PC3: 'Atelier', SRV1: 'Intranet' }, zones: [[10, 170, 570, 350, 'Rez-de-chaussée'], [610, 170, 390, 350, 'Étage']], lock: ['NET1'],
  pc: { PC1: 'dhcp', PC2: 'dhcp', PC3: 'dhcp', SRV1: st('192.168.30.5', '192.168.30.254', '192.168.30.5'), IMP1: st('192.168.30.20', '192.168.30.254') },
  srv: { SRV1: { web: true, smb: true, dnsOn: true, recs: [['intranet.pme.local', '192.168.30.5']] } },
  cli: {
    SW1: ['hostname SW1', ...VL, ...accs('f0/1', 10), ...accs('f0/2', 30), ...accs('f0/3', 30), ...trunk('g0/1'), ...trunk('g0/2')],
    SW2: ['hostname SW2', ...VL, ...accs('f0/1', 10), ...accs('f0/2', 20), ...trunk('g0/1')],
    R1: ['hostname R1', ...subs([[10, '192.168.10.254'], [20, '192.168.20.254'], [30, '192.168.30.254']]), 'ip dhcp excluded-address 192.168.10.1 192.168.10.9', 'ip dhcp excluded-address 192.168.20.1 192.168.20.9', ...pool('BUREAU', '192.168.10.0', '192.168.10.254', '192.168.30.5'), ...pool('ATELIER', '192.168.20.0', '192.168.20.254', '192.168.30.5'), ...rtOut, ...wan('g0/1', PUB, ['g0/0.10', 'g0/0.20', 'g0/0.30'])]
  }
});
const T_PME = [['VLAN', 'Réseau', 'Passerelle (R1)'], ['10 Bureau (PC1, PC2)', '192.168.10.0/24 · DHCP', '192.168.10.254'], ['20 Atelier (PC3)', '192.168.20.0/24 · DHCP', '192.168.20.254'], ['30 Serveurs', 'SRV1 .5 · IMP1 .20', '192.168.30.254'], ['R1 vers Internet', PUB + '/30', FAIP]];
const casse = (b, cli, plus) => { for (const [k, l] of Object.entries(cli)) b.cli[k] = (b.cli[k] || []).concat(l); return Object.assign(b, plus || {}); };
const intra = 'intranet.pme.local';

E.push(
{ id: 'agence', fam: 'mont', niv: 2, min: 30, t: 'Ouvrir une petite agence', def: {}, f: () => { const G = [
  gPose('2 PC, 1 imprimante, 1 switch et 1 routeur', 'PC1', 'PC2', 'IMP1', 'SW1', 'R1'), gCab('Câble : PC1, PC2, IMP1 et R1 sur SW1, puis R1 vers NET1.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['IMP1', 'SW1'], ['R1', 'SW1'], ['R1', 'NET1']),
  ['R1 : une adresse côté agence, une côté Internet.', N => ifIp(N, 'R1', '192.168.10.254') && ifIp(N, 'R1', PUB, M30), 'Regarde sur le plan quel port de R1 va vers le switch et lequel va vers NET1. Un /30 a pour masque 255.255.255.252.', [...int('g0/0', '192.168.10.254'), ...int('g0/1', PUB, M30)].join('\n')],
  gPc('IMP1', '192.168.10.200', '192.168.10.254'),
  ['Les PC reçoivent leur adresse tout seuls, et celle de l\'imprimante n\'est jamais distribuée.', N => lease(N, 'PC1', '192.168.10.0') && lease(N, 'PC2', '192.168.10.0') && D(N, 'PC1').dns === ip('8.8.8.8') && D(N, 'R1').dhcp.excl.some(([a, b]) => a <= ip('192.168.10.200') && b >= ip('192.168.10.200')), 'Exclus d\'abord les adresses fixes, puis crée le pool. Le DNS à donner est 8.8.8.8. Ensuite, sur chaque PC : « Automatique (DHCP) ».', ['ip dhcp excluded-address 192.168.10.200 192.168.10.254', ...pool('AGENCE', '192.168.10.0', '192.168.10.254', '8.8.8.8')].join('\n')],
  ['Les deux PC impriment sur IMP1.', N => ['PC1', 'PC2'].every(p => tcp(N, p, '192.168.10.200', 9100)), 'Outil « Tester », avec « Impression (9100) » dans la liste d\'à côté.', 'Rien de plus à régler si les étapes d\'avant sont bonnes.'],
  ['Les deux PC ouvrent www.exemple.com.', N => web2(N, 'PC1', 'PC2') && natRule(N, 'R1'), 'Il faut une route par défaut, puis le PAT : inside, outside, une ACL et la règle overload.', ['ip route 0.0.0.0 0.0.0.0 ' + FAIP, 'access-list 1 permit 192.168.10.0 0.0.0.255', 'interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit', 'ip nat inside source list 1 interface g0/1 overload', '(sur PC1) curl http://www.exemple.com'].join('\n')]]; return {
  ctx: 'Un cabinet d\'assurance ouvre une agence. La fibre est posée : NET1 représente l\'accès Internet. L\'équipe arrive lundi, tout doit être prêt.',
  dem: ['Deux postes fixes et une imprimante réseau partagée.', 'Aucun réglage à faire sur les PC : l\'adresse arrive toute seule.', 'L\'imprimante garde toujours la même adresse.', 'Internet sur les deux postes.'],
  plan: [['Élément', 'Adresse', 'Passerelle'], ['Réseau de l\'agence', '192.168.10.0/24', '—'], ['R1 côté agence', '192.168.10.254/24', '—'], ['IMP1', '192.168.10.200/24', '192.168.10.254'], ['PC1, PC2', 'DHCP, DNS 8.8.8.8', '192.168.10.254'], ['R1 vers Internet', PUB + '/30', FAIP]],
  start: { devs: { NET1: P(860, 90) }, lock: ['NET1'], zones: [[60, 40, 640, 440, 'Agence']] }, goals: fin(G, 'R1'),
  sol: { devs: { R1: P(540, 110), SW1: P(330, 240), PC1: P(140, 390), PC2: P(330, 400), IMP1: P(520, 390) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['IMP1', '', 'SW1', 'f0/3'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'NET1', 'g0/0']], pc: { IMP1: st('192.168.10.200', '192.168.10.254'), PC1: 'dhcp', PC2: 'dhcp' },
   cli: { R1: [...int('g0/0', '192.168.10.254'), 'ip dhcp excluded-address 192.168.10.200 192.168.10.254', ...pool('AGENCE', '192.168.10.0', '192.168.10.254', '8.8.8.8'), ...rtOut, ...wan('g0/1', PUB, ['g0/0'])] } },
  learn: ['Imprimantes, serveurs et routeurs ont une adresse fixe, exclue du DHCP.', 'Un site relié à Internet a toujours : une route par défaut, du NAT et un DNS.'] }; } },

{ id: 'voip', fam: 'mont', niv: 3, min: 35, t: 'Un plateau téléphonique en VoIP', def: {}, f: () => { const G = [
  gPose('2 téléphones IP, 2 PC, 1 switch et 1 routeur', 'VOIP1', 'VOIP2', 'PC1', 'PC2', 'SW1', 'R1'), gCab('Câble : chaque téléphone sur SW1, chaque PC derrière son téléphone, et R1 sur SW1.', ['VOIP1', 'SW1'], ['VOIP2', 'SW1'], ['PC1', 'VOIP1'], ['PC2', 'VOIP2'], ['R1', 'SW1']),
  ['SW1 : les deux ports portent le VLAN 10 pour le PC et le VLAN 20 pour la voix.', N => ['VOIP1', 'VOIP2'].every(v => acc(N, 'SW1', v, 10) && D(N, 'SW1').ifs[port(N, 'SW1', v)].voice === 20) && !!D(N, 'SW1').vlans[20], 'Crée les deux VLAN. Sur chaque port : mode access, le VLAN de données, puis le VLAN voix avec « switchport voice ».', ['(SW1)', 'vlan 10', 'vlan 20', 'exit', 'interface range f0/1-2', 'switchport mode access', 'switchport access vlan 10', 'switchport voice vlan 20'].join('\n')],
  ['Le lien SW1–R1 est un trunk, et R1 a une sous-interface par VLAN.', N => trk(N, 'SW1', 'R1') && ifIp(N, 'R1', '192.168.10.254') && ifIp(N, 'R1', '192.168.20.254'), 'Allume l\'interface physique de R1, puis une sous-interface par VLAN avec encapsulation dot1q.', ['(SW1)', ...trunk('g0/1'), '(R1)', ...subs([[10, '192.168.10.254'], [20, '192.168.20.254']])].join('\n')],
  ['Les téléphones reçoivent une adresse en 192.168.20.x et les PC en 192.168.10.x.', N => ['VOIP1', 'VOIP2'].every(x => lease(N, x, '192.168.20.0')) && ['PC1', 'PC2'].every(x => lease(N, x, '192.168.10.0')), 'Un pool DHCP par VLAN sur R1. Puis « Demander une adresse » sur chaque appareil.', ['(R1)', ...pool('DATA', '192.168.10.0', '192.168.10.254', '8.8.8.8'), ...pool('VOIX', '192.168.20.0', '192.168.20.254', '8.8.8.8')].join('\n')],
  ['Les téléphones se joignent, et les PC aussi.', N => ping(N, 'VOIP1', 'VOIP2') && ping(N, 'PC1', 'PC2') && lease(N, 'VOIP1', '192.168.20.0') && lease(N, 'PC1', '192.168.10.0'), 'Outil « Tester » entre VOIP1 et VOIP2, puis entre PC1 et PC2.', 'ping depuis PC1 vers l\'adresse de PC2']]; return {
  ctx: 'Un service client passe à la téléphonie IP. Il n\'y a qu\'une prise réseau par bureau : le PC se branche derrière le téléphone.',
  dem: ['Une seule prise par bureau pour le téléphone et le PC.', 'La voix séparée des données, pour que les appels restent bons quand le réseau est chargé.', 'Tout en adresses automatiques.'],
  plan: [['VLAN', 'Réseau', 'Passerelle (R1)'], ['10 Données (PC)', '192.168.10.0/24 · DHCP', '192.168.10.254'], ['20 Voix (téléphones)', '192.168.20.0/24 · DHCP', '192.168.20.254']],
  goals: fin(G, 'SW1', 'R1'),
  sol: { devs: { R1: P(500, 80), SW1: P(500, 220), VOIP1: P(280, 310), VOIP2: P(720, 310), PC1: P(130, 420), PC2: P(870, 420) }, links: [['VOIP1', '', 'SW1', 'f0/1'], ['VOIP2', '', 'SW1', 'f0/2'], ['PC1', '', 'VOIP1', 'pc'], ['PC2', '', 'VOIP2', 'pc'], ['R1', 'g0/0', 'SW1', 'g0/1']], pc: { PC1: 'dhcp', PC2: 'dhcp', VOIP1: 'dhcp', VOIP2: 'dhcp' },
   cli: { SW1: ['vlan 10', 'vlan 20', 'exit', 'interface range f0/1-2', 'switchport mode access', 'switchport access vlan 10', 'switchport voice vlan 20', 'exit', ...trunk('g0/1')], R1: [...subs([[10, '192.168.10.254'], [20, '192.168.20.254']]), ...pool('DATA', '192.168.10.0', '192.168.10.254', '8.8.8.8'), ...pool('VOIX', '192.168.20.0', '192.168.20.254', '8.8.8.8')] } },
  learn: ['Le switch annonce le VLAN voix au téléphone (protocole CDP) : le téléphone étiquette sa voix, le PC reste sans étiquette.', 'Séparer la voix permet de lui donner la priorité (QoS).'] }; } },

{ id: 'wifi', fam: 'mont', niv: 3, min: 45, t: 'Le Wi-Fi d\'un cabinet : équipe et visiteurs', def: {}, f: () => { const G = [
  gPose('1 routeur, 1 switch, 1 borne Wi-Fi, 1 serveur, 1 portable et 1 smartphone', 'R1', 'SW1', 'AP1', 'SRV1', 'LAP1', 'TEL1'), gCab('Câble : SRV1, AP1 et R1 sur SW1, puis R1 vers NET1.', ['SRV1', 'SW1'], ['AP1', 'SW1'], ['R1', 'SW1'], ['R1', 'NET1']),
  ['SW1 : SRV1 dans le VLAN 10, et un trunk vers AP1 et vers R1.', N => acc(N, 'SW1', 'SRV1', 10) && trk(N, 'SW1', 'AP1') && trk(N, 'SW1', 'R1') && !!D(N, 'SW1').vlans[40], 'La borne transporte deux réseaux : son port est un trunk, comme celui du routeur. Crée aussi le VLAN 40.', ['(SW1)', 'vlan 10', 'vlan 40', 'exit', ...accs('f0/1', 10), ...trunk('f0/2'), ...trunk('g0/1')].join('\n')],
  ['R1 : une sous-interface par VLAN, et l\'adresse côté Internet.', N => ifIp(N, 'R1', '192.168.10.254') && ifIp(N, 'R1', '192.168.40.254') && ifIp(N, 'R1', PUB, M30), 'Interface physique allumée, puis encapsulation et adresse sur chaque sous-interface.', ['(R1)', ...subs([[10, '192.168.10.254'], [40, '192.168.40.254']]), ...int('g0/1', PUB, M30)].join('\n')],
  ['SRV1 : 192.168.10.5/24, passerelle 192.168.10.254, partage de fichiers activé.', N => pc(N, 'SRV1', '192.168.10.5', M24, '192.168.10.254') && !!D(N, 'SRV1').smb, 'Onglets « Configuration IP », puis « Services ».', 'Adresse 192.168.10.5, masque 255.255.255.0, passerelle 192.168.10.254 ; case « Partage de fichiers » cochée'],
  ['AP1 diffuse « Cabinet » (VLAN 10) et « Visiteurs » (VLAN 40), chacun avec sa clé.', N => { const L = D(N, 'AP1').ssids, a = L.find(s => s.nom === 'Cabinet'), b = L.find(s => s.nom === 'Visiteurs'); return !!a && !!b && a.vlan === 10 && b.vlan === 40 && a.cle === 'Medic-2026' && b.cle === 'Bienvenue'; }, 'Clique sur la borne, onglet « Réseaux Wi-Fi ». Respecte les majuscules, dans le nom comme dans la clé.', 'Cabinet, clé Medic-2026, VLAN 10\nVisiteurs, clé Bienvenue, VLAN 40'],
  ['LAP1 est sur « Cabinet » et TEL1 sur « Visiteurs », chacun avec une adresse de son réseau.', N => wf(N, 'LAP1', 'Cabinet') && wf(N, 'TEL1', 'Visiteurs') && lease(N, 'LAP1', '192.168.10.0') && lease(N, 'TEL1', '192.168.40.0'), 'Deux pools DHCP sur R1, puis l\'onglet « Wi-Fi » de chaque appareil. Trop loin de la borne, l\'appareil ne voit pas le réseau : rapproche-le.', ['ip dhcp excluded-address 192.168.10.1 192.168.10.9', ...pool('CABINET', '192.168.10.0', '192.168.10.254', '8.8.8.8'), ...pool('VISITEURS', '192.168.40.0', '192.168.40.254', '8.8.8.8')].join('\n')],
  ['LAP1 et TEL1 ouvrent www.exemple.com.', N => web2(N, 'LAP1', 'TEL1') && natRule(N, 'R1'), 'Route par défaut et PAT. N\'oublie pas « ip nat inside » sur les deux sous-interfaces.', [...rtOut, ...wan('g0/1', PUB, ['g0/0.10', 'g0/0.40'])].join('\n')],
  ['TEL1 ne joint pas SRV1, mais garde Internet. LAP1 ouvre le partage de SRV1.', N => pc(N, 'SRV1', '192.168.10.5', M24, '192.168.10.254') && lease(N, 'TEL1', '192.168.40.0') && !pingIp(N, 'TEL1', '192.168.10.5') && web2(N, 'TEL1') && tcp(N, 'LAP1', '192.168.10.5', 445), 'Une ACL étendue, à l\'entrée de la sous-interface des visiteurs : refuse leur réseau vers celui du cabinet, puis autorise le reste.', ['access-list 100 deny ip 192.168.40.0 0.0.0.255 192.168.10.0 0.0.0.255', 'access-list 100 permit ip any any', 'interface g0/0.40', 'ip access-group 100 in'].join('\n')]]; return {
  ctx: 'Un cabinet médical veut du Wi-Fi pour son équipe et pour la salle d\'attente. Les dossiers des patients sont sur SRV1 : les visiteurs ne doivent jamais les atteindre.',
  dem: ['L\'équipe (LAP1) travaille en Wi-Fi et ouvre le partage de SRV1.', 'Les visiteurs (TEL1) ont Internet, et rien d\'autre.', 'Une seule borne pour les deux réseaux.'],
  plan: [['VLAN', 'Réseau', 'Wi-Fi et clé'], ['10 Cabinet', '192.168.10.0/24, passerelle .254', 'Cabinet · Medic-2026'], ['40 Visiteurs', '192.168.40.0/24, passerelle .254', 'Visiteurs · Bienvenue'], ['SRV1', '192.168.10.5/24', '—'], ['DNS à donner', '8.8.8.8', '—'], ['R1 vers Internet', PUB + '/30', 'passerelle ' + FAIP]],
  start: { devs: { NET1: P(900, 90) }, lock: ['NET1'], zones: [[60, 300, 420, 230, 'Bureau'], [520, 300, 420, 230, 'Salle d\'attente']] }, goals: fin(G, 'R1', 'SW1'),
  sol: { devs: { R1: P(620, 90), SW1: P(380, 200), AP1: P(500, 370), SRV1: P(130, 400), LAP1: P(330, 420), TEL1: P(700, 420) }, links: [['SRV1', '', 'SW1', 'f0/1'], ['AP1', 'g0', 'SW1', 'f0/2'], ['R1', 'g0/0', 'SW1', 'g0/1'], ['R1', 'g0/1', 'NET1', 'g0/0']], pc: { SRV1: st('192.168.10.5', '192.168.10.254') }, srv: { SRV1: { smb: true } }, ap: { AP1: [['Cabinet', 'Medic-2026', 10], ['Visiteurs', 'Bienvenue', 40]] }, wifi: { LAP1: ['Cabinet', 'Medic-2026'], TEL1: ['Visiteurs', 'Bienvenue'] },
   cli: { SW1: ['vlan 10', 'vlan 40', 'exit', ...accs('f0/1', 10), ...trunk('f0/2'), ...trunk('g0/1')], R1: [...subs([[10, '192.168.10.254'], [40, '192.168.40.254']]), 'ip dhcp excluded-address 192.168.10.1 192.168.10.9', ...pool('CABINET', '192.168.10.0', '192.168.10.254', '8.8.8.8'), ...pool('VISITEURS', '192.168.40.0', '192.168.40.254', '8.8.8.8'), ...rtOut, ...wan('g0/1', PUB, ['g0/0.10', 'g0/0.40']), 'access-list 100 deny ip 192.168.40.0 0.0.0.255 192.168.10.0 0.0.0.255', 'access-list 100 permit ip any any', 'interface g0/0.40', 'ip access-group 100 in', 'exit'] } },
  learn: ['Un réseau Wi-Fi (SSID) par usage, un VLAN par SSID, et la séparation se fait sur le routeur.', 'La clé protège l\'entrée du Wi-Fi ; c\'est l\'ACL qui protège les serveurs.'] }; } },

{ id: 'coeur', fam: 'mont', niv: 4, min: 60, t: 'Un siège avec un switch de cœur (couche 3)', def: {}, f: () => {
  const mls = ['vlan 10', 'vlan 20', 'vlan 30', 'exit', ...tr3('g0/1'), ...tr3('g0/2'), ...accs('f0/1', 30)], svi = [[10, 254], [20, 254], [30, 254]].flatMap(([v]) => int('vlan ' + v, n(v, 254))), rt = ['interface f0/24', 'no switchport', `ip address 10.0.0.1 ${M30}`, 'exit'], dh = [...pool('COMMERCE', n(10, 0), n(10, 254), '8.8.8.8'), ...pool('ETUDES', n(20, 0), n(20, 254), '8.8.8.8')];
  const r1 = [...int('g0/0', '10.0.0.2', M30), 'ip route 192.168.0.0 255.255.0.0 10.0.0.1', ...rtOut, ...wan('g0/1', PUB, ['g0/0'])];
  const G = [gPose('1 switch de couche 3, 2 switchs, 2 PC, 1 serveur et 1 routeur', 'MLS1', 'SW1', 'SW2', 'PC1', 'PC2', 'SRV1', 'R1'), gCab('Câble : SW1, SW2, SRV1 et R1 sur MLS1 ; PC1 sur SW1 ; PC2 sur SW2 ; R1 vers NET1.', ['SW1', 'MLS1'], ['SW2', 'MLS1'], ['SRV1', 'MLS1'], ['R1', 'MLS1'], ['PC1', 'SW1'], ['PC2', 'SW2'], ['R1', 'NET1']),
  ['VLAN 10 pour PC1, 20 pour PC2, 30 pour SRV1.', N => acc(N, 'SW1', 'PC1', 10) && acc(N, 'SW2', 'PC2', 20) && acc(N, 'MLS1', 'SRV1', 30), 'Un VLAN doit exister sur chaque switch qui le transporte, et surtout sur MLS1.', ['(MLS1)', 'vlan 10', 'vlan 20', 'vlan 30', 'exit', ...accs('f0/1', 30), '(SW1)', 'vlan 10', 'exit', ...accs('f0/1', 10), '(SW2)', 'vlan 20', 'exit', ...accs('f0/1', 20)].join('\n')],
  ['Un trunk entre MLS1 et chaque switch, des deux côtés.', N => ['SW1', 'SW2'].every(s => trk(N, 'MLS1', s) && trk(N, s, 'MLS1')), 'Sur un 3560, il faut choisir l\'encapsulation avant le mode trunk. Sur un 2960, elle est déjà fixée.', ['(MLS1)', ...tr3('g0/1'), ...tr3('g0/2'), '(SW1 et SW2)', ...trunk('g0/1')].join('\n')],
  ['MLS1 a une adresse dans chaque VLAN (.254) et route entre eux.', N => D(N, 'MLS1').iprt && [10, 20, 30].every(v => ifIp(N, 'MLS1', n(v, 254))), 'Une interface vlan par réseau : c\'est la passerelle des postes. Sans « ip routing », le switch ne route pas.', ['(MLS1)', 'ip routing', ...svi].join('\n')],
  gPc('SRV1', n(30, 5), n(30, 254)),
  ['PC1 et PC2 reçoivent leur adresse de MLS1, et se joignent entre eux et avec SRV1.', N => lease(N, 'PC1', n(10, 0)) && lease(N, 'PC2', n(20, 0)) && ping(N, 'PC1', 'PC2') && pingIp(N, 'PC1', n(30, 5)), 'Un switch de couche 3 sait distribuer des adresses : un pool par VLAN, comme sur un routeur.', ['(MLS1)', ...dh].join('\n')],
  ['Le lien MLS1–R1 est routé : 10.0.0.1/30 côté MLS1, 10.0.0.2/30 côté R1.', N => { const p = port(N, 'MLS1', 'R1'); return !!p && !!D(N, 'MLS1').ifs[p].routed && ifIp(N, 'MLS1', '10.0.0.1', M30) && ifIp(N, 'R1', '10.0.0.2', M30); }, '« no switchport » transforme un port du switch en port de routeur : il peut alors porter une adresse.', ['(MLS1)', ...rt, '(R1)', ...int('g0/0', '10.0.0.2', M30)].join('\n')],
  ['PC1 et PC2 ouvrent www.exemple.com.', N => web2(N, 'PC1', 'PC2') && natRule(N, 'R1'), 'Trois routes : MLS1 vers R1 par défaut, R1 vers Internet par défaut, et R1 vers les réseaux internes par MLS1. Puis le PAT sur R1.', ['(MLS1)', 'ip route 0.0.0.0 0.0.0.0 10.0.0.2', '(R1)', ...r1.slice(4)].join('\n')]]; return {
  ctx: 'Le siège d\'une société grandit. Le trafic entre services passait par le routeur, qui sature. Un switch de couche 3 prend le relais au centre du réseau ; le routeur ne garde qu\'Internet.',
  dem: ['Commerce sur SW1, bureau d\'études sur SW2, serveur branché directement au cœur.', 'Le routage entre services se fait sur MLS1.', 'R1 ne sert plus qu\'à sortir sur Internet.'],
  plan: [['Élément', 'Réseau', 'Passerelle'], ['VLAN 10 Commerce (PC1)', n(10, 0) + '/24 · DHCP', n(10, 254)], ['VLAN 20 Études (PC2)', n(20, 0) + '/24 · DHCP', n(20, 254)], ['VLAN 30 Serveurs (SRV1)', n(30, 5) + '/24', n(30, 254)], ['MLS1 vers R1', '10.0.0.1/30', '10.0.0.2 (R1)'], ['R1 vers Internet', PUB + '/30', FAIP], ['DNS à donner', '8.8.8.8', '—']],
  start: { devs: { NET1: P(900, 80) }, lock: ['NET1'] }, goals: fin(G, 'MLS1', 'SW1', 'SW2', 'R1'),
  sol: { devs: { R1: P(640, 80), MLS1: P(460, 210), SW1: P(220, 310), SW2: P(700, 310), PC1: P(140, 440), PC2: P(800, 440), SRV1: P(460, 440) }, links: [['MLS1', 'g0/1', 'SW1', 'g0/1'], ['MLS1', 'g0/2', 'SW2', 'g0/1'], ['SRV1', '', 'MLS1', 'f0/1'], ['MLS1', 'f0/24', 'R1', 'g0/0'], ['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW2', 'f0/1'], ['R1', 'g0/1', 'NET1', 'g0/0']], pc: { SRV1: st(n(30, 5), n(30, 254)), PC1: 'dhcp', PC2: 'dhcp' },
   cli: { MLS1: [...mls, 'ip routing', ...svi, ...rt, ...dh, 'ip route 0.0.0.0 0.0.0.0 10.0.0.2'], SW1: ['vlan 10', 'exit', ...accs('f0/1', 10), ...trunk('g0/1')], SW2: ['vlan 20', 'exit', ...accs('f0/1', 20), ...trunk('g0/1')], R1: r1 } },
  learn: ['Un switch de couche 3 route à la vitesse d\'un switch : c\'est la passerelle habituelle dans une grande entreprise.', 'no switchport = port routé, interface vlan = passerelle d\'un VLAN.'] }; } },

{ id: 'dmz', fam: 'mont', niv: 4, min: 45, t: 'Publier un site web derrière un pare-feu', def: {}, f: () => { const z = (N, x, y) => port(N, 'FW1', x) === S.ZIF[y]; const G = [
  gPose('1 pare-feu, 1 switch, 2 PC et 1 serveur', 'FW1', 'SW1', 'PC1', 'PC2', 'SRV1'),
  ['Câble : SW1 sur le port LAN, SRV1 sur le port DMZ, NET1 sur le port WAN, et les PC sur SW1.', N => z(N, 'SW1', 'LAN') && z(N, 'SRV1', 'DMZ') && z(N, 'NET1', 'WAN') && cab(N, ['PC1', 'SW1'], ['PC2', 'SW1']), 'La zone est écrite à côté de chaque port du pare-feu. Gi0/0 = WAN, Gi0/1 = LAN, Gi0/2 = DMZ.', 'FW1 Gi0/0 ↔ NET1\nFW1 Gi0/1 ↔ SW1\nFW1 Gi0/2 ↔ SRV1\nPC1 ↔ SW1, PC2 ↔ SW1'],
  ['FW1 : les trois adresses et la passerelle Internet.', N => ifIp(N, 'FW1', PUB, M30) && ifIp(N, 'FW1', n(1, 254)) && ifIp(N, 'FW1', '172.16.1.254') && D(N, 'FW1').routes.some(r => r.net === 0 && r.nh === ip(FAIP)), 'Clique sur FW1, onglet « Interfaces et NAT ».', `WAN ${PUB} / ${M30}, passerelle ${FAIP}\nLAN ${n(1, 254)} / ${M24}\nDMZ 172.16.1.254 / ${M24}`],
  ['PC1 et PC2 reçoivent une adresse du pare-feu et ouvrent www.exemple.com.', N => lease(N, 'PC1', n(1, 0)) && lease(N, 'PC2', n(1, 0)) && web2(N, 'PC1', 'PC2'), 'Même onglet : première et dernière adresse du DHCP, DNS 8.8.8.8. La règle du LAN vers Internet existe déjà.', `DHCP du LAN : ${n(1, 50)} à ${n(1, 150)}, DNS 8.8.8.8\nPuis « Demander une adresse » sur PC1 et PC2`],
  ['SRV1 : 172.16.1.10/24, passerelle 172.16.1.254, DNS 8.8.8.8, service web activé.', N => pc(N, 'SRV1', '172.16.1.10', M24, '172.16.1.254') && D(N, 'SRV1').dns === ip('8.8.8.8') && !!D(N, 'SRV1').web, 'Onglets « Configuration IP » et « Services » de SRV1.', 'Adresse 172.16.1.10, masque 255.255.255.0, passerelle 172.16.1.254, DNS 8.8.8.8 ; case « Web » cochée'],
  [`Depuis Internet, http://${PUB} affiche le site de SRV1.`, N => tcp(N, 'NET1', PUB, 80), 'Onglet « Redirections » : ce qui arrive sur le port 80 de l\'adresse publique part vers SRV1.', 'Port public 80 → 172.16.1.10, port interne 80'],
  ['SRV1 fait ses mises à jour en HTTPS sur Internet, mais ne peut rien ouvrir vers le LAN.', N => has(N, 'SRV1', 'PC1') && D(N, 'PC1').ip != null && tcp(N, 'SRV1', WEBIP, 443) && [443, 445].every(p => S.ping(N, 'SRV1', D(N, 'PC1').ip, { proto: 'tcp', dport: p }).why === 'fw'), T_FW + ' Ici, entrée DMZ : bloque d\'abord le réseau LAN, puis autorise le port 443.', 'Entrée DMZ, règle 1 : Bloquer, tous, source tout, destination réseau LAN\nEntrée DMZ, règle 2 : Autoriser, TCP, source réseau DMZ, destination tout, port 443']]; return {
  ctx: 'Une boutique veut héberger son site chez elle. Un serveur visible d\'Internet peut être attaqué : il va dans une zone à part, la DMZ, d\'où il ne peut pas atteindre les postes.',
  dem: ['Le site est visible depuis Internet, sur l\'adresse publique.', 'Les postes ont Internet et une adresse automatique.', 'Si le serveur est piraté, il ne doit pas atteindre les postes.'],
  plan: [['Zone', 'Adresse de FW1', 'Dans la zone'], ['WAN', PUB + '/30', 'passerelle ' + FAIP], ['LAN', n(1, 254) + '/24', `DHCP ${n(1, 50)} à .150`], ['DMZ', '172.16.1.254/24', 'SRV1 = 172.16.1.10']],
  start: { devs: { NET1: P(820, 90) }, lock: ['NET1'] }, goals: G,
  sol: { devs: { FW1: P(500, 130), SW1: P(290, 260), SRV1: P(760, 340), PC1: P(160, 410), PC2: P(400, 410) }, links: [['FW1', 'g0/0', 'NET1', 'g0/0'], ['FW1', 'g0/1', 'SW1', 'g0/1'], ['FW1', 'g0/2', 'SRV1', ''], ['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2']], pc: { SRV1: st('172.16.1.10', '172.16.1.254', '8.8.8.8'), PC1: 'dhcp', PC2: 'dhcp' }, srv: { SRV1: { web: true } },
   fw: { FW1: { wan: [PUB, 30, FAIP], lan: [n(1, 254), 24], dmz: ['172.16.1.254', 24], dhcp: { LAN: [n(1, 50), n(1, 150), '8.8.8.8'] }, fwd: [[80, '172.16.1.10']], rules: [['LAN', 'pass', 'any', 'LAN', 'any'], ['WAN', 'pass', 'tcp', 'any', '172.16.1.10', 80], ['DMZ', 'block', 'any', 'any', 'LAN'], ['DMZ', 'pass', 'tcp', 'DMZ', 'any', 443]] } } },
  learn: ['DMZ : une zone pour ce qui est visible d\'Internet, séparée du réseau interne.', 'Un pare-feu bloque tout par défaut : on n\'ouvre que le nécessaire.', 'L\'ordre des règles compte : la première qui correspond décide.'] }; } },

{ id: 'haute', fam: 'mont', niv: 5, min: 50, t: 'Une passerelle qui ne tombe jamais (HSRP)', def: {}, f: () => {
  const cf = (k, pub, gw, prio) => ['interface g0/0', `ip address ${n(50, 251 + k)} ${M24}`, `standby 1 ip ${n(50, 254)}`, ...(prio ? ['standby 1 priority 110', 'standby 1 preempt'] : []), 'ip nat inside', 'no shutdown', 'exit', 'interface g0/1', `ip address ${pub} ${M30}`, 'ip nat outside', 'no shutdown', 'exit', `ip route 0.0.0.0 0.0.0.0 ${gw}`, 'access-list 1 permit 192.168.50.0 0.0.0.255', 'ip nat inside source list 1 interface g0/1 overload'];
  const act = N => (S.build(N).fhrp.find(g => g.proto === 'hsrp' && g.vip === ip(n(50, 254))) || {}).active; const G = [
  gPose('2 routeurs, 1 switch et 2 PC', 'R1', 'R2', 'SW1', 'PC1', 'PC2'), gCab('Câble : PC1, PC2, R1 et R2 sur SW1, puis R1 et R2 vers NET1.', ['PC1', 'SW1'], ['PC2', 'SW1'], ['R1', 'SW1'], ['R2', 'SW1'], ['R1', 'NET1'], ['R2', 'NET1']),
  ['R1 et R2 : une adresse côté LAN et une côté Internet.', N => ifIp(N, 'R1', n(50, 252)) && ifIp(N, 'R2', n(50, 253)) && ifIp(N, 'R1', PUB, M30) && ifIp(N, 'R2', '203.0.113.6', M30), 'Chaque routeur a son propre accès Internet. Clique sur NET1 pour voir quel accès correspond à quel port : R1 doit être sur Gi0/0, R2 sur Gi0/1.', ['(R1)', ...int('g0/0', n(50, 252)), ...int('g0/1', PUB, M30), '(R2)', ...int('g0/0', n(50, 253)), ...int('g0/1', '203.0.113.6', M30)].join('\n')],
  gPc('PC1', n(50, 11), n(50, 254), '8.8.8.8'), gPc('PC2', n(50, 12), n(50, 254), '8.8.8.8'),
  [`HSRP groupe 1 : les deux routeurs partagent ${n(50, 254)}, et R1 est actif.`, N => { const g = S.build(N).fhrp.find(x => x.proto === 'hsrp' && x.grp === 1 && x.vip === ip(n(50, 254))); return !!g && g.members.length === 2 && g.active === 'R1' && g.members.find(m => m.dev === 'R1').pre; }, 'Même groupe et même adresse virtuelle sur les deux. R1 a une priorité plus haute que 100, et « preempt » pour reprendre sa place après une panne.', ['(R1)', 'interface g0/0', `standby 1 ip ${n(50, 254)}`, 'standby 1 priority 110', 'standby 1 preempt', '(R2)', 'interface g0/0', `standby 1 ip ${n(50, 254)}`].join('\n')],
  ['PC1 et PC2 ouvrent www.exemple.com.', N => web2(N, 'PC1', 'PC2') && act(N) === 'R1', 'Chaque routeur a sa route par défaut et son PAT.', [['(R1)', FAIP], ['(R2)', '203.0.113.5']].flatMap(([a, g]) => [a, 'interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit', `ip route 0.0.0.0 0.0.0.0 ${g}`, 'access-list 1 permit 192.168.50.0 0.0.0.255', 'ip nat inside source list 1 interface g0/1 overload']).join('\n')],
  ['Si R1 tombe, les PC gardent Internet ; quand il revient, il reprend la main.', N => { if (act(N) !== 'R1') return false; const M = si(N, x => { x.devs.R1.off = true; }); if (act(M) !== 'R2' || !web2(M, 'PC1', 'PC2')) return false; delete M.devs.R1.off; return act(M) === 'R1'; }, 'L\'appli fait le test pour toi. Tu peux le voir : clic droit sur R1, « Éteindre », puis envoie un ping vers NET1. Pense à le rallumer.', 'Il faut que R2 soit complet : HSRP, route par défaut et PAT.']]; return {
  ctx: 'Un centre d\'appels perd de l\'argent à chaque coupure. Il a deux accès Internet et deux routeurs : si l\'un tombe, l\'autre doit prendre le relais sans toucher aux postes.',
  dem: ['Une seule passerelle réglée sur les postes, toujours la même.', 'R1 travaille en temps normal, R2 attend.', 'La panne de R1 ne se voit pas.'],
  plan: [['Élément', 'Adresse', 'Passerelle'], ['Passerelle virtuelle', n(50, 254) + '/24', '—'], ['R1 côté LAN', n(50, 252) + '/24', '—'], ['R2 côté LAN', n(50, 253) + '/24', '—'], ['R1 vers NET1 Gi0/0', PUB + '/30', FAIP], ['R2 vers NET1 Gi0/1', '203.0.113.6/30', '203.0.113.5'], ['PC1, PC2', `${n(50, 11)} et .12, DNS 8.8.8.8`, n(50, 254)]],
  start: { devs: { NET1: P(500, 70) }, lock: ['NET1'] }, goals: fin(G, 'R1', 'R2'),
  sol: { devs: { R1: P(290, 170), R2: P(710, 170), SW1: P(500, 290), PC1: P(290, 420), PC2: P(710, 420) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['R1', 'g0/0', 'SW1', 'g0/1'], ['R2', 'g0/0', 'SW1', 'g0/2'], ['R1', 'g0/1', 'NET1', 'g0/0'], ['R2', 'g0/1', 'NET1', 'g0/1']], pc: { PC1: st(n(50, 11), n(50, 254), '8.8.8.8'), PC2: st(n(50, 12), n(50, 254), '8.8.8.8') }, cli: { R1: cf(1, PUB, FAIP, 1), R2: cf(2, '203.0.113.6', '203.0.113.5', 0) } },
  learn: ['HSRP : plusieurs routeurs se partagent une adresse virtuelle, qui sert de passerelle.', 'Le routeur de secours doit avoir la même configuration complète, sinon la bascule ne sert à rien.'] }; } },

/* ----- Réseau existant ----- */
{ id: 't1', fam: 'exist', niv: 2, min: 20, t: 'Deux tickets : Nadia et l\'imprimante', def: {}, f: () => { const G = [
  ['Nadia (PC2) reçoit de nouveau une adresse en 192.168.10.x.', N => lease(N, 'PC2', '192.168.10.0'), 'Une adresse en 169.254 veut dire : aucun serveur DHCP n\'a répondu. PC1 en reçoit une, donc R1 marche. Compare le port de Nadia sur SW2 avec le plan : « show vlan brief ».', '(SW2)\nenable\nconfigure terminal\ninterface f0/1\nswitchport mode access\nswitchport access vlan 10\nend\n(PC2) ipconfig /renew'],
  ['PC2 ouvre l\'intranet et Internet.', N => web(N, 'PC2', intra) && web2(N, 'PC2'), 'Quand l\'adresse est bonne, le reste suit : teste avec curl depuis PC2.', `curl http://${intra}\ncurl http://www.exemple.com`],
  ['PC1 et PC2 impriment sur IMP1 (192.168.30.20).', N => pc(N, 'IMP1', '192.168.30.20', M24, '192.168.30.254') && ['PC1', 'PC2'].every(p => tcp(N, p, '192.168.30.20', 9100)), 'SRV1 joint l\'imprimante, mais pas les PC : elle répond dans son réseau, pas en dehors. Qu\'est-ce qui sert à sortir de son réseau ?', 'IMP1 : passerelle par défaut 192.168.30.254 (elle avait 192.168.30.1)']]; const b = pme(); return {
  ctx: 'Tu es technicien dans une PME de 30 personnes. Le réseau marchait vendredi. Ce week-end, quelqu\'un a déplacé des bureaux et remplacé l\'imprimante.',
  dem: ['Nadia, à l\'étage : « Je n\'ai plus rien, ni Internet ni l\'intranet. »', 'L\'accueil : « L\'imprimante est allumée, mais rien ne sort. »'],
  tp: 'Documentation du réseau', plan: T_PME, start: casse(b, { SW2: ['interface f0/1', 'switchport access vlan 1', 'exit'] }, { pc: Object.assign(b.pc, { IMP1: st('192.168.30.20', '192.168.30.1') }) }), goals: fin(G, 'SW2'),
  sol: { pc: { IMP1: st('192.168.30.20', '192.168.30.254') }, cli: { SW2: ['interface f0/1', 'switchport access vlan 10', 'exit'] } },
  learn: ['169.254.x.x : le poste n\'a trouvé aucun serveur DHCP. Regarde d\'abord le port et le VLAN.', 'Joignable depuis son réseau mais pas d\'ailleurs : pense à la passerelle.', 'Compare toujours avec un poste qui marche.'] }; } },

{ id: 't4', fam: 'exist', niv: 3, min: 35, t: 'Lundi matin : quatre tickets', def: {}, f: () => { const G = [
  ['Ticket 1 : l\'accueil (PC1) retrouve l\'intranet et Internet.', N => web(N, 'PC1', 'www.exemple.com') && tcp(N, 'PC1', '192.168.30.5', 80) && S.netOf(D(N, 'PC1').ip, ip(M24)) === ip('192.168.10.0'), 'Regarde « ipconfig » sur PC1 et compare chaque ligne avec la documentation. Les autres PC sont en automatique.', 'PC1, onglet « Configuration IP » : Automatique (DHCP), puis « Demander une adresse »\n(il avait une adresse fixe avec une mauvaise passerelle)'],
  ['Ticket 2 : l\'atelier (PC3) reçoit une adresse en 192.168.20.x.', N => lease(N, 'PC3', '192.168.20.0'), 'Le port de PC3 est bon. Suis le chemin jusqu\'à R1 : par quel lien passe le VLAN 20 ? « show interfaces trunk » sur SW1 et SW2.', '(SW1)\ninterface g0/2\nswitchport trunk allowed vlan 10,20,30\nend\n(PC3) ipconfig /renew'],
  [`Ticket 3 : le nom ${intra} ouvre bien l'intranet.`, N => ['PC1', 'PC2'].every(p => web(N, p, intra)), 'L\'adresse 192.168.30.5 marche, mais pas le nom : c\'est le DNS. Compare « nslookup » avec la vraie adresse de SRV1.', `SRV1, onglet « Services », DNS : ajoute ${intra} → 192.168.30.5\n(il pointait vers 192.168.30.50)`],
  ['Ticket 4 : l\'atelier (PC3) ouvre www.exemple.com.', N => web2(N, 'PC3'), 'PC3 joint R1 et l\'intranet, mais pas Internet, alors que le bureau y arrive. Qu\'est-ce qui choisit les réseaux à traduire ? « show access-lists » sur R1.', '(R1)\naccess-list 1 permit 192.168.20.0 0.0.0.255']];
  const b = pme(); b.cli.R1 = b.cli.R1.flatMap(l => l === rtOut[1] ? ['access-list 1 permit 192.168.10.0 0.0.0.255', 'access-list 1 permit 192.168.30.0 0.0.0.255'] : [l]); return {
  ctx: 'Un prestataire est passé vendredi soir « améliorer deux ou trois choses », sans laisser de compte rendu. Lundi, 8 h 10 : le téléphone sonne. Chaque ticket a une cause différente.',
  dem: ['Ticket 1, accueil (PC1) : « Je n\'ai ni Internet ni l\'intranet depuis que le prestataire a touché à mon poste. »', 'Ticket 2, atelier (PC3) : « Plus rien ne marche. »', 'Ticket 3, tout le monde : « L\'intranet ne s\'ouvre plus. »', 'Ticket 4, atelier (PC3) : « On n\'a pas Internet. »'],
  tp: 'Documentation du réseau', plan: T_PME, start: casse(b, { SW1: ['interface g0/2', 'switchport trunk allowed vlan 10,30', 'exit'] }, { pc: Object.assign(b.pc, { PC1: st('192.168.10.60', '192.168.10.1', '192.168.30.5') }), srv: { SRV1: { web: true, smb: true, dnsOn: true, recs: [[intra, '192.168.30.50']] } } }), goals: fin(G, 'SW1', 'R1'),
  sol: { pc: { PC1: 'dhcp' }, srv: { SRV1: { recs: [[intra, '192.168.30.5']] } }, cli: { SW1: ['interface g0/2', 'switchport trunk allowed vlan 10,20,30', 'exit'], R1: ['access-list 1 permit 192.168.20.0 0.0.0.255'] } },
  learn: ['Un ticket à la fois, du plus proche du poste vers le plus loin : adresse, passerelle, VLAN, routage, DNS, NAT.', 'L\'adresse marche mais pas le nom : c\'est le DNS.', 'Après chaque réparation, teste, puis note ce que tu as changé.'] }; } },

{ id: 'wifip', fam: 'exist', niv: 3, min: 30, t: 'Les visiteurs voient les dossiers', def: {}, f: () => { const M = E.find(e => e.id === 'wifi').f({}).sol, G = [
  ['TEL1 est sur « Visiteurs », avec une adresse en 192.168.40.x.', N => wf(N, 'TEL1', 'Visiteurs') && lease(N, 'TEL1', '192.168.40.0'), 'Dans quel réseau TEL1 est-il ? Le VLAN d\'un Wi-Fi se choisit sur la borne. Ensuite, vérifie que ce VLAN passe sur le trunk entre SW1 et AP1.', 'AP1 : réseau « Visiteurs », VLAN 40\n(SW1)\ninterface f0/2\nswitchport trunk allowed vlan 10,40\nTEL1 : « Demander une adresse »'],
  ['TEL1 ne joint plus SRV1, et ouvre toujours www.exemple.com.', N => lease(N, 'TEL1', '192.168.40.0') && !pingIp(N, 'TEL1', '192.168.10.5') && !tcp(N, 'TEL1', '192.168.10.5', 445) && web2(N, 'TEL1'), 'L\'ACL 100 existe sur R1. Est-elle appliquée, et sur la bonne sous-interface ? « show running-config ».', '(R1)\ninterface g0/0.10\nno ip access-group 100 in\ninterface g0/0.40\nip access-group 100 in'],
  ['LAP1 est de nouveau sur « Cabinet » et ouvre le partage de SRV1.', N => wf(N, 'LAP1', 'Cabinet') && lease(N, 'LAP1', '192.168.10.0') && tcp(N, 'LAP1', '192.168.10.5', 445), 'Ouvre l\'onglet « Wi-Fi » de LAP1 : le message dit ce qui ne va pas. La bonne clé est dans la documentation.', 'LAP1, onglet « Wi-Fi » : Cabinet, clé Medic-2026']]; return {
  ctx: 'Le cabinet médical t\'appelle en urgence : un patient a ouvert le partage de fichiers depuis son téléphone. Un collègue avait « refait le Wi-Fi » la veille.',
  dem: ['Un visiteur (TEL1) voit les dossiers de SRV1.', 'Le portable du médecin (LAP1) ne se connecte plus.'],
  tp: 'Documentation du réseau', plan: [['VLAN', 'Réseau', 'Wi-Fi et clé'], ['10 Cabinet', '192.168.10.0/24, passerelle .254', 'Cabinet · Medic-2026'], ['40 Visiteurs', '192.168.40.0/24, passerelle .254', 'Visiteurs · Bienvenue'], ['SRV1', '192.168.10.5/24', '—'], ['Règle', 'Visiteurs → Internet seulement', 'ACL 100 sur R1']],
  start: Object.assign({}, M, { devs: Object.assign({ NET1: P(900, 90) }, M.devs), lock: ['NET1'], zones: [[60, 300, 420, 230, 'Bureau'], [520, 300, 420, 230, 'Salle d\'attente']], nom: { LAP1: 'Médecin', TEL1: 'Patient' }, ap: { AP1: [['Cabinet', 'Medic-2026', 10], ['Visiteurs', 'Bienvenue', 10]] }, wifi: { LAP1: ['Cabinet', 'medic2025'], TEL1: ['Visiteurs', 'Bienvenue'] }, cli: { SW1: [...M.cli.SW1, 'interface f0/2', 'switchport trunk allowed vlan 10', 'exit'], R1: [...M.cli.R1, 'interface g0/0.40', 'no ip access-group 100 in', 'exit', 'interface g0/0.10', 'ip access-group 100 in', 'exit'] } }), goals: fin(G, 'R1', 'SW1'),
  sol: { ap: M.ap, wifi: M.wifi, cli: { SW1: ['interface f0/2', 'switchport trunk allowed vlan 10,40', 'exit'], R1: ['interface g0/0.10', 'no ip access-group 100 in', 'exit', 'interface g0/0.40', 'ip access-group 100 in', 'exit'] } },
  learn: ['Un Wi-Fi « invités » avec une clé différente ne protège rien s\'il est dans le même VLAN.', 'Une ACL doit être appliquée sur la bonne interface et dans le bon sens.'] }; } },

{ id: 'ext', fam: 'exist', niv: 3, min: 45, t: 'L\'entreprise s\'agrandit : la comptabilité', def: {}, f: () => { const sw3 = ['vlan 50', 'name COMPTA', 'exit', ...accs('f0/1', 50), ...accs('f0/2', 50), ...trunk('g0/1')], acl = ['access-list 120 deny ip 192.168.20.0 0.0.0.255 192.168.50.0 0.0.0.255', 'access-list 120 permit ip any any', 'interface g0/0.20', 'ip access-group 120 in', 'exit'], G = [
  gPose('1 switch et 2 PC de plus', 'SW3', 'PC4', 'PC5'), gCab('Câble : PC4 et PC5 sur SW3, et SW3 sur SW2.', ['PC4', 'SW3'], ['PC5', 'SW3'], ['SW3', 'SW2']),
  ['Le VLAN 50 existe sur les trois switchs, avec PC4 et PC5 dedans.', N => ['SW1', 'SW2', 'SW3'].every(s => has(N, s) && !!D(N, s).vlans[50]) && acc(N, 'SW3', 'PC4', 50) && acc(N, 'SW3', 'PC5', 50), 'Un VLAN doit exister sur chaque switch traversé jusqu\'à R1, même sans poste dessus.', ['(SW1, SW2 et SW3)', 'vlan 50', 'name COMPTA', 'exit', '(SW3)', 'interface range f0/1-2', 'switchport mode access', 'switchport access vlan 50'].join('\n')],
  ['Le lien SW2–SW3 est un trunk des deux côtés.', N => trk(N, 'SW2', 'SW3') && trk(N, 'SW3', 'SW2'), 'Regarde sur le plan quel port a été utilisé de chaque côté.', '(SW2)\ninterface g0/2\nswitchport mode trunk\n(SW3)\ninterface g0/1\nswitchport mode trunk'],
  ['R1 a une sous-interface pour le VLAN 50, et PC4 et PC5 reçoivent une adresse.', N => ifIp(N, 'R1', '192.168.50.254') && lease(N, 'PC4', '192.168.50.0') && lease(N, 'PC5', '192.168.50.0') && D(N, 'PC4').dns === ip('192.168.30.5'), 'Regarde comment sont faits les VLAN 10 et 20 dans « show running-config », et fais pareil.', ['(R1)', ...sub(50, '192.168.50.254'), ...pool('COMPTA', '192.168.50.0', '192.168.50.254', '192.168.30.5')].join('\n')],
  ['PC4 ouvre l\'intranet et www.exemple.com.', N => web(N, 'PC4', intra) && web2(N, 'PC4'), 'L\'ACL du NAT couvre déjà 192.168.0.0/16. Il manque une chose sur la nouvelle sous-interface.', '(R1)\ninterface g0/0.50\nip nat inside'],
  ['L\'atelier (PC3) ne joint pas la comptabilité, mais garde l\'intranet et Internet. Le bureau (PC1) joint PC4.', N => has(N, 'PC4') && lease(N, 'PC4', '192.168.50.0') && !ping(N, 'PC3', 'PC4') && web(N, 'PC3', intra) && web2(N, 'PC3') && ping(N, 'PC1', 'PC4'), 'Une ACL étendue à l\'entrée de la sous-interface de l\'atelier : un refus précis, puis « permit ip any any ».', ['(R1)', ...acl].join('\n')]]; return {
  ctx: 'La PME recrute deux comptables. Le réseau tourne, avec 30 personnes dessus : tu ajoutes un service sans rien casser.',
  dem: ['Deux postes de comptabilité, sur un nouveau switch branché à l\'étage.', 'Accès à l\'intranet et à Internet, comme les autres.', 'L\'atelier ne doit pas pouvoir atteindre la comptabilité.'],
  tp: 'Documentation, avec la partie à créer', plan: [...T_PME, ['50 Comptabilité (à créer)', '192.168.50.0/24 · DHCP, DNS .30.5', '192.168.50.254']], start: pme(), goals: fin(G, 'R1', 'SW1', 'SW2', 'SW3'),
  sol: { devs: { SW3: P(1110, 260), PC4: P(1050, 430), PC5: P(1220, 430) }, links: [['PC4', '', 'SW3', 'f0/1'], ['PC5', '', 'SW3', 'f0/2'], ['SW2', 'g0/2', 'SW3', 'g0/1']], pc: { PC4: 'dhcp', PC5: 'dhcp' }, cli: { SW1: ['vlan 50', 'name COMPTA', 'exit'], SW2: ['vlan 50', 'name COMPTA', 'exit', ...trunk('g0/2')], SW3: sw3, R1: [...sub(50, '192.168.50.254'), 'interface g0/0.50', 'ip nat inside', 'exit', ...pool('COMPTA', '192.168.50.0', '192.168.50.254', '192.168.30.5'), ...acl] } },
  learn: ['Ajouter un VLAN : tous les switchs du chemin, les trunks, la passerelle, le DHCP, le NAT, puis la sécurité.', 'Avant de modifier, lis la configuration en place et garde la même façon de faire.'] }; } },

{ id: 'secu', fam: 'exist', niv: 4, min: 40, t: 'Après l\'audit de sécurité', def: {}, f: () => { const ssh = ['username admin secret Tssr-2026', 'ip domain-name pme.local', 'crypto key generate rsa modulus 2048', 'ip ssh version 2', 'line vty 0 4', 'login local', 'transport input ssh', 'exit'], G = [
  ['Le mode privilégié de R1, SW1 et SW2 demande un mot de passe chiffré.', N => ['R1', 'SW1', 'SW2'].every(i => !!D(N, i).secret), '« enable password » se lit en clair dans la configuration. Il existe une version chiffrée.', '(sur les trois)\nenable secret Tssr-2026'],
  ['R1 : administration en SSH version 2 avec l\'utilisateur admin, Telnet refusé.', N => { const d = D(N, 'R1'); return !!d.users.admin && d.users.admin.secret && d.rsa >= 2048 && d.ssh.v === 2 && d.vty.login === 'local' && d.vty.transport === 'ssh'; }, 'Dans l\'ordre : un utilisateur, un nom de domaine, une clé RSA de 2048 bits, SSH version 2, puis les lignes vty.', ['(R1)', ...ssh].join('\n')],
  ['Seul le bureau (192.168.10.0/24) peut administrer R1.', N => { const d = D(N, 'R1'), a = d.vty.acl; return !!a && !!d.acls[a] && S.aclPermit(d, a, { src: ip('192.168.10.20'), dst: 0, proto: 'tcp', dport: 22 }) && !S.aclPermit(d, a, { src: ip('192.168.20.20'), dst: 0, proto: 'tcp', dport: 22 }) && !S.aclPermit(d, a, { src: ip('192.168.30.20'), dst: 0, proto: 'tcp', dport: 22 }); }, 'Une ACL standard, puis « access-class » sur les lignes vty. Prends un autre numéro que l\'ACL 1, qui sert au NAT.', '(R1)\naccess-list 5 permit 192.168.10.0 0.0.0.255\nline vty 0 4\naccess-class 5 in'],
  ['SW2 : tous les ports libres sont éteints (f0/3 à f0/24 et g0/2).', N => Object.entries(D(N, 'SW2').ifs).every(([k, i]) => k.startsWith('Vlan') || N.links.some(l => (l[0] === 'SW2' && l[1] === k) || (l[2] === 'SW2' && l[3] === k)) || i.shut), 'Une prise libre et active, c\'est une porte ouverte. « interface range » règle plusieurs ports d\'un coup.', '(SW2)\ninterface range f0/3-24\nshutdown\ninterface g0/2\nshutdown'],
  ['SW2 : le port de Nadia (f0/1) n\'accepte que son PC, appris automatiquement.', N => { const p = D(N, 'SW2').ifs['FastEthernet0/1'].ps; return !!p && !!p.on && p.sticky && p.max === 1; }, 'Port security, avec une seule adresse MAC, apprise en « sticky ».', '(SW2)\ninterface f0/1\nswitchport port-security\nswitchport port-security maximum 1\nswitchport port-security mac-address sticky'],
  ['Rien n\'est cassé : les trois PC ouvrent l\'intranet et Internet.', N => !!D(N, 'R1').secret && ['PC1', 'PC2', 'PC3'].every(p => web(N, p, intra)) && web2(N, 'PC1', 'PC2', 'PC3'), 'Sécuriser ne doit rien couper. Teste chaque poste.', 'curl http://' + intra]]; return {
  ctx: 'Un audit est passé dans la PME. Le réseau marche, mais n\'importe qui peut brancher un PC à l\'étage ou se connecter au routeur. Tu appliques les corrections du rapport.',
  dem: ['Mots de passe absents sur les équipements.', 'Routeur administrable en Telnet, depuis n\'importe où.', 'Prises libres actives à l\'étage.'],
  tp: 'Documentation du réseau', plan: T_PME, start: pme(), goals: fin(G, 'R1', 'SW1', 'SW2'),
  sol: { cli: { R1: ['enable secret Tssr-2026', ...ssh, 'access-list 5 permit 192.168.10.0 0.0.0.255', 'line vty 0 4', 'access-class 5 in', 'exit'], SW1: ['enable secret Tssr-2026'], SW2: ['enable secret Tssr-2026', 'interface range f0/3-24', 'shutdown', 'exit', 'interface g0/2', 'shutdown', 'exit', 'interface f0/1', 'switchport port-security', 'switchport port-security maximum 1', 'switchport port-security mac-address sticky', 'exit'] } },
  learn: ['Telnet envoie le mot de passe en clair, SSH le chiffre.', 'Port éteint, port security, accès d\'administration limité : trois réflexes de base.'] }; } },

...(() => {
  /* Siège, opérateur et agence de Lyon : trois routeurs en ligne */
  const base = () => ({ devs: { SRV1: P(90, 400), PC1: P(310, 400), SW1: P(200, 260), R1: P(300, 110), R2: P(560, 110), R3: P(820, 110), SW2: P(900, 260), PC2: P(810, 400), PC3: P(1030, 400) },
    links: [['SRV1', '', 'SW1', 'f0/1'], ['PC1', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/0'], ['R2', 'g0/1', 'R3', 'g0/1'], ['R3', 'g0/0', 'SW2', 'g0/1'], ['PC2', '', 'SW2', 'f0/1'], ['PC3', '', 'SW2', 'f0/2']],
    zones: [[0, 30, 420, 460, 'Siège (Paris)'], [710, 30, 420, 460, 'Agence de Lyon']], pc: { SRV1: st(n(1, 5), n(1, 254), n(1, 5)), PC1: st(n(1, 11), n(1, 254), n(1, 5)), PC2: st(n(2, 11), n(2, 254), n(1, 5)), PC3: st(n(2, 12), n(2, 254), n(1, 5)) }, srv: { SRV1: { web: true, smb: true, dnsOn: true, recs: [[intra, n(1, 5)]] } },
    cli: { R1: ['hostname PARIS', ...int('g0/0', n(1, 254)), ...int('g0/1', '10.0.0.1', M30)], R2: ['hostname OPERATEUR', ...int('g0/0', '10.0.0.2', M30), ...int('g0/1', '10.0.0.5', M30)], R3: ['hostname LYON', ...int('g0/0', n(2, 254)), ...int('g0/1', '10.0.0.6', M30)] } });
  const tb = [['Liaison ou réseau', 'Adresses'], ['Siège (SRV1 .5, PC1 .11)', n(1, 0) + '/24, passerelle .254'], ['PARIS (R1) – OPERATEUR (R2)', '10.0.0.1 – 10.0.0.2 /30'], ['OPERATEUR (R2) – LYON (R3)', '10.0.0.5 – 10.0.0.6 /30'], ['Lyon (PC2 .11, PC3 .12)', n(2, 0) + '/24, passerelle .254']];
  const vu = (N, r, net, code) => (S.build(N).rt[r] || []).some(x => x.net === ip(net) && x.code === code), T_O = 'Pour être voisins, deux routeurs doivent annoncer leur lien commun, dans la même zone, sans interface passive de ce côté.';
  return [
{ id: 'lyon', fam: 'exist', niv: 4, min: 35, t: 'L\'agence de Lyon est coupée du siège', def: {}, f: () => { const G = [
  ['R1 et R2 sont voisins OSPF.', N => (S.build(N).ospf.nb.R1 || []).some(x => x.ip === ip('10.0.0.2')), T_O + ' « show ip ospf neighbor », puis « show ip protocols » sur R1.', '(R1)\nrouter ospf 1\nno passive-interface g0/1'],
  ['R2 et R3 sont voisins OSPF.', N => (S.build(N).ospf.nb.R3 || []).some(x => x.ip === ip('10.0.0.5')), T_O + ' Compare les lignes « network » de R2 et de R3.', '(R3)\nrouter ospf 1\nno network 10.0.0.4 0.0.0.3 area 1\nnetwork 10.0.0.4 0.0.0.3 area 0'],
  ['Le siège connaît le réseau de Lyon, et Lyon celui du siège (lettre O).', N => vu(N, 'R1', n(2, 0), 'O') && vu(N, 'R3', n(1, 0), 'O'), 'Un routeur n\'annonce que les réseaux listés avec « network ». Regarde la table de routage de R1, puis la configuration de R3.', '(R3)\nrouter ospf 1\nnetwork 192.168.2.0 0.0.0.255 area 0'],
  ['PC2 et PC3 ouvrent l\'intranet du siège.', N => ['PC2', 'PC3'].every(p => web(N, p, intra)), 'Teste depuis PC2 avec curl. En cas d\'échec, « tracert 192.168.1.5 » montre où ça s\'arrête.', `curl http://${intra}`]], b = base(); return {
  ctx: 'Le routeur de Lyon a été changé hier soir. Ce matin, l\'agence n\'ouvre plus l\'intranet du siège. Sur place, les postes de Lyon se joignent entre eux. L\'entreprise utilise OSPF, zone 0, et aucune route statique.',
  dem: ['PC2 et PC3, à Lyon : « L\'intranet ne répond plus depuis ce matin. »', 'Le siège : « Chez nous, tout marche. »'], tp: 'Documentation du réseau', plan: tb,
  start: casse(b, { R1: ['router ospf 1', 'network 192.168.1.0 0.0.0.255 area 0', 'network 10.0.0.0 0.0.0.3 area 0', 'passive-interface g0/0', 'passive-interface g0/1', 'exit'], R2: ['router ospf 1', 'network 10.0.0.0 0.0.0.3 area 0', 'network 10.0.0.4 0.0.0.3 area 0', 'exit'], R3: ['router ospf 1', 'network 10.0.0.4 0.0.0.3 area 1', 'exit'] }), goals: fin(G, 'R1', 'R3'),
  sol: { cli: { R1: ['router ospf 1', 'no passive-interface g0/1', 'exit'], R3: ['router ospf 1', 'no network 10.0.0.4 0.0.0.3 area 1', 'network 10.0.0.4 0.0.0.3 area 0', 'network 192.168.2.0 0.0.0.255 area 0', 'exit'] } },
  learn: ['Avec OSPF, commence toujours par les voisins : sans voisin, pas de route.', 'passive-interface se met côté postes, jamais entre deux routeurs.'] }; } },
{ id: 'migr', fam: 'exist', niv: 4, min: 45, t: 'Remplacer les routes statiques par OSPF', def: {}, f: () => { const o = L => ['router ospf 1', ...L, 'exit'], C = { R1: o(['network 192.168.1.0 0.0.0.255 area 0', 'network 10.0.0.0 0.0.0.3 area 0', 'passive-interface g0/0', 'default-information originate']), R2: o(['network 10.0.0.0 0.0.0.3 area 0', 'network 10.0.0.4 0.0.0.3 area 0']), R3: o(['network 192.168.2.0 0.0.0.255 area 0', 'network 10.0.0.4 0.0.0.3 area 0', 'passive-interface g0/0']) }, sans = (N, r) => !D(N, r).routes.length, G = [
  ['OSPF tourne sur les trois routeurs : R1 et R3 ont un voisin, R2 en a deux.', N => nbO(N, 'R1', 1) && nbO(N, 'R2', 2) && nbO(N, 'R3', 1), 'Mets OSPF en place avant de toucher aux routes statiques : elles restent prioritaires, donc rien ne se coupe.', ['(R1)', ...C.R1.slice(0, 3), '(R2)', ...C.R2.slice(0, 3), '(R3)', ...C.R3.slice(0, 3)].join('\n')],
  ['OSPF n\'envoie rien vers les postes : l\'interface LAN de R1 et de R3 est passive.', N => ['R1', 'R3'].every(r => !!D(N, r).ospf && D(N, r).ospf.passive.includes('GigabitEthernet0/0') && !D(N, r).ospf.passive.includes('GigabitEthernet0/1')), 'Le réseau reste annoncé, mais aucun message Hello ne part vers les PC.', '(R1 et R3)\nrouter ospf 1\npassive-interface g0/0'],
  ['Il ne reste aucune route statique sur R2 et R3, et une seule sur R1 : la route vers Internet.', N => sans(N, 'R2') && sans(N, 'R3') && D(N, 'R1').routes.length === 1 && D(N, 'R1').routes[0].mask === 0 && nbO(N, 'R2', 2), 'Affiche-les avec « show running-config », puis retire-les une par une avec « no » devant.', '(R1) no ip route 192.168.2.0 255.255.255.0 10.0.0.2\n(R2) no ip route 192.168.1.0 255.255.255.0 10.0.0.1\n(R2) no ip route 192.168.2.0 255.255.255.0 10.0.0.6\n(R2) no ip route 0.0.0.0 0.0.0.0 10.0.0.1\n(R3) no ip route 0.0.0.0 0.0.0.0 10.0.0.5'],
  ['R3 apprend la route par défaut de R1 par OSPF (O*E2).', N => (S.build(N).rt.R3 || []).some(x => x.code === 'O*E2'), 'R1 connaît la sortie vers Internet : une commande sous « router ospf » la partage avec les autres.', '(R1)\nrouter ospf 1\ndefault-information originate'],
  ['Lyon ouvre toujours l\'intranet et www.exemple.com.', N => nbO(N, 'R3', 1) && sans(N, 'R3') && ['PC2', 'PC3'].every(p => web(N, p, intra)) && web2(N, 'PC2', 'PC3'), 'Si Internet ne marche plus, regarde « show ip route » sur R3 : a-t-il une route par défaut ?', 'curl http://www.exemple.com']], b = base(); b.devs.NET1 = P(560, 260); b.links.push(['R1', 'g0/2', 'NET1', 'g0/0']); b.lock = ['NET1'];
  casse(b, { R1: ['ip route 192.168.2.0 255.255.255.0 10.0.0.2', ...rtOut, ...wan('g0/2', PUB, ['g0/0', 'g0/1'])], R2: ['ip route 192.168.1.0 255.255.255.0 10.0.0.1', 'ip route 192.168.2.0 255.255.255.0 10.0.0.6', 'ip route 0.0.0.0 0.0.0.0 10.0.0.1'], R3: ['ip route 0.0.0.0 0.0.0.0 10.0.0.5'] }); return {
  ctx: 'L\'entreprise va ouvrir trois agences de plus. Tenir les routes statiques à jour à la main n\'est plus possible : tu passes le réseau en OSPF, zone 0, pendant que les gens travaillent.',
  dem: ['Plus aucune route statique, sauf la sortie vers Internet sur R1.', 'Tout le monde garde l\'intranet et Internet à la fin.'], tp: 'Documentation du réseau', plan: [...tb, ['PARIS (R1) vers Internet', PUB + '/30, passerelle ' + FAIP]], start: b, goals: fin(G, 'R1', 'R2', 'R3'),
  sol: { cli: { R1: [...C.R1, 'no ip route 192.168.2.0 255.255.255.0 10.0.0.2'], R2: [...C.R2, 'no ip route 192.168.1.0 255.255.255.0 10.0.0.1', 'no ip route 192.168.2.0 255.255.255.0 10.0.0.6', 'no ip route 0.0.0.0 0.0.0.0 10.0.0.1'], R3: [...C.R3, 'no ip route 0.0.0.0 0.0.0.0 10.0.0.5'] } },
  learn: ['Une route statique (distance 1) passe avant OSPF (110) : on installe OSPF d\'abord, on retire les statiques ensuite.', 'default-information originate partage la route par défaut.'] }; } }]; })(),

{ id: 'fwp', fam: 'exist', niv: 4, min: 35, t: 'Pare-feu : le site ne répond plus', def: {}, f: () => { const M = E.find(e => e.id === 'dmz').f({}).sol, w = M.fw.FW1, G = [
  [`Depuis Internet, http://${PUB} affiche de nouveau le site.`, N => tcp(N, 'NET1', PUB, 80), 'Le site marche depuis le LAN avec l\'adresse 172.16.1.10 : le serveur va bien. Vérifie vers quelle adresse part la redirection.', 'FW1, « Redirections » : port 80 → 172.16.1.10\n(elle partait vers 172.16.1.100 ; la règle WAN s\'ajoute avec)'],
  ['PC1 et PC2 ouvrent les sites en HTTPS (port 443).', N => ['PC1', 'PC2'].every(p => tcp(N, p, WEBIP, 443)), T_FW + ' Ici, entrée LAN.', 'Entrée LAN : retire la règle « Bloquer TCP 443 », ou fais-la descendre sous celle qui autorise'],
  ['Le serveur ne peut plus rien ouvrir vers le LAN, mais garde le HTTPS vers Internet.', N => tcp(N, 'SRV1', WEBIP, 443) && [443, 445].every(p => S.ping(N, 'SRV1', D(N, 'PC1').ip, { proto: 'tcp', dport: p }).why === 'fw') && S.ping(N, 'SRV1', D(N, 'PC1').ip).why === 'fw', T_FW + ' Ici, entrée DMZ : une règle autorise bien trop de choses.', 'Entrée DMZ, dans cet ordre :\n1. Bloquer, tous, source tout, destination réseau LAN\n2. Autoriser, TCP, source réseau DMZ, destination tout, port 443\nPuis retire « Autoriser, tous, tout → tout »'],
  ['Les postes ouvrent toujours www.exemple.com et le site de SRV1.', N => web2(N, 'PC1', 'PC2') && tcp(N, 'PC1', '172.16.1.10', 80) && tcp(N, 'PC1', WEBIP, 443), 'Vérifie que tu n\'as rien coupé en corrigeant.', 'Outil « Tester », avec « Web (HTTP 80) »']]; return {
  ctx: 'La boutique en ligne est coupée depuis une « mise à jour des règles ». Le patron s\'inquiète aussi : l\'hébergeur lui a dit que son serveur pouvait atteindre les postes.',
  dem: ['« Mes clients ne voient plus le site. »', '« Au bureau, certains sites ne s\'ouvrent plus. » (tous ceux en HTTPS)', '« Mon serveur peut-il vraiment entrer dans nos PC ? »'],
  tp: 'Documentation du réseau', plan: [['Zone', 'Adresse de FW1', 'Dans la zone'], ['WAN', PUB + '/30', 'passerelle ' + FAIP], ['LAN', n(1, 254) + '/24', 'PC1 et PC2 en DHCP'], ['DMZ', '172.16.1.254/24', 'SRV1 = 172.16.1.10'], ['Accès prévus', 'Internet → SRV1 en HTTP', 'SRV1 → Internet en HTTPS seulement']],
  start: Object.assign({}, M, { devs: Object.assign({ NET1: P(820, 90) }, M.devs), lock: ['NET1'], nom: { SRV1: 'Boutique' }, fw: { FW1: Object.assign({}, w, { fwd: [[80, '172.16.1.100']], rules: [['LAN', 'block', 'tcp', 'any', 'any', 443], ['LAN', 'pass', 'any', 'LAN', 'any'], ['WAN', 'pass', 'tcp', 'any', '172.16.1.100', 80], ['DMZ', 'pass', 'any', 'any', 'any']] }) } }), goals: G,
  sol: { fw: { FW1: { fwd: w.fwd, rules: w.rules } } },
  learn: ['Teste de l\'intérieur, puis de l\'extérieur : tu sais tout de suite si c\'est le serveur ou le pare-feu.', 'Une règle « tout autoriser » en DMZ annule l\'intérêt de la DMZ.'] }; } }
);

/* ---------- Labs par thème : réseau déjà câblé, une technique à configurer, à vérifier puis à corriger ---------- */
(() => {
  const vu = (N, c, ...l) => l.some(i => !!D(N, i).seen[c]), LAN = '192.168.1.0', R1L = int('g0/0', n(1, 254));
  const verif = (c, i, t, h) => [`Vérifie avec « ${c} » sur ${i} : ${t}`, N => vu(N, c, i), h, `(${i})\n${c}`];
  /* Petit fournisseur d'accès : R1 en 203.0.113.17/28, le FAI en .30, un poste ou un serveur derrière */
  const FAI = ['hostname FAI', ...int('g0/0', '203.0.113.30', '255.255.255.240'), ...int('g0/1', '198.51.100.254')], M28 = '255.255.255.240', r1w = [...int('g0/1', '203.0.113.17', M28), 'ip route 0.0.0.0 0.0.0.0 203.0.113.30'];
  E.push(
{ id: 'l-dhcp', fam: 'lab', niv: 2, min: 15, t: 'DHCP sur un routeur Cisco', def: {}, f: () => { const G = [
  ['Réserve les adresses .1 à .20 et .254 : le DHCP ne doit jamais les donner.', N => [1, 20, 254].every(x => D(N, 'R1').dhcp.excl.some(([a, b]) => a <= ip(n(1, x)) && b >= ip(n(1, x)))), 'Une exclusion peut couvrir une plage : première et dernière adresse. Fais-le avant de créer le pool.', `(R1)\nip dhcp excluded-address ${n(1, 1)} ${n(1, 20)}\nip dhcp excluded-address ${n(1, 254)}`],
  ['Crée le pool « LAN » : réseau, passerelle et DNS du plan d\'adressage.', N => { const p = D(N, 'R1').dhcp.pools.LAN; return !!p && p.net === ip(LAN) && [].concat(p.gw).includes(ip(n(1, 254))) && [].concat(p.dns).includes(ip(n(1, 10))); }, 'Dans le pool : network, default-router, dns-server.', ['(R1)', ...pool('LAN', LAN, n(1, 254), n(1, 10))].join('\n')],
  ['PC1 et PC2 reçoivent leur adresse, à partir de .21.', N => ['PC1', 'PC2'].every(x => lease(N, x, LAN) && (D(N, x).ip & 255) > 20), 'Sur chaque PC, « Automatique (DHCP) », ou « ipconfig /renew » dans l\'invite de commandes.', '(PC1 et PC2) ipconfig /renew'],
  ['PC1 ouvre http://intranet.lab, dont l\'adresse est donnée par SRV1.', N => web(N, 'PC1', 'intranet.lab'), 'Si l\'adresse marche mais pas le nom, regarde le serveur DNS donné par le pool.', '(PC1) curl http://intranet.lab'],
  verif('show ip dhcp binding', 'R1', 'tu y vois les deux adresses données.', 'Cette table associe chaque adresse donnée à une adresse MAC.')]; return {
  ctx: 'Un petit réseau est câblé et R1 est déjà réglé côté LAN. Tu configures R1 pour qu\'il distribue les adresses.', dem: ['Les postes reçoivent adresse, passerelle et DNS.', 'Les adresses fixes sont protégées.'],
  plan: [['Élément', 'Adresse'], ['Réseau', LAN + '/24'], ['R1 (passerelle)', n(1, 254)], ['SRV1 (DNS et intranet)', n(1, 10)], ['Adresses à donner', 'à partir de ' + n(1, 21)]],
  start: { devs: { R1: P(500, 80), SW1: P(500, 230), PC1: P(250, 400), PC2: P(500, 400), SRV1: P(750, 400) }, links: [['R1', 'g0/0', 'SW1', 'g0/1'], ['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SRV1', '', 'SW1', 'f0/3']], pc: { SRV1: st(n(1, 10), n(1, 254)), PC1: 'dhcp', PC2: 'dhcp' }, srv: { SRV1: { web: true, dnsOn: true, recs: [['intranet.lab', n(1, 10)]] } }, cli: { R1: R1L } }, goals: fin(G, 'R1'),
  sol: { cli: { R1: [`ip dhcp excluded-address ${n(1, 1)} ${n(1, 20)}`, `ip dhcp excluded-address ${n(1, 254)}`, ...pool('LAN', LAN, n(1, 254), n(1, 10))] } },
  learn: ['DHCP en quatre messages : Discover, Offer, Request, Ack.', 'On exclut les adresses fixes avant de créer le pool.'] }; } },

{ id: 'l-ssh', fam: 'lab', niv: 2, min: 20, t: 'Accès SSH sur un routeur et un switch', def: {}, f: () => { const C = h => ['ip domain-name lab.local', 'username admin secret Tssr-2026', 'crypto key generate rsa modulus 2048', 'ip ssh version 2', 'line vty 0 4', 'login local', 'transport input ssh', 'exit', 'enable secret Tssr-2026'], ok = (N, i) => { const d = D(N, i); return !!d.users.admin && d.users.admin.secret && !!d.dom && d.rsa >= 2048 && d.ssh.v === 2; }, v = (N, i) => { const d = D(N, i); return d.vty.login === 'local' && d.vty.transport === 'ssh' && !!d.secret; }, G = [
  ['R1 : crée l\'utilisateur admin, le domaine lab.local et une clé RSA de 2048 bits, en SSH version 2.', N => ok(N, 'R1'), 'La clé a besoin du nom d\'hôte et du domaine : règle-les d\'abord.', ['(R1)', ...C().slice(0, 4)].join('\n')],
  ['R1 : n\'accepte que SSH sur les lignes vty, et protège le mode privilégié.', N => v(N, 'R1'), '« login local » utilise les comptes créés sur l\'appareil. « transport input ssh » refuse Telnet.', ['(R1)', ...C().slice(4)].join('\n')],
  ['SW1 : la même chose.', N => ok(N, 'SW1') && v(N, 'SW1'), 'Les commandes sont les mêmes sur un switch. Son adresse d\'administration (VLAN 1) est déjà réglée.', ['(SW1)', ...C()].join('\n')],
  ['Depuis PC1, connecte-toi en SSH à R1, puis à SW1.', N => [n(1, 254), n(1, 2)].every(a => !!D(N, 'PC1').seen['ssh ' + a]), 'Dans l\'invite de commandes de PC1. Le mot de passe est celui de l\'utilisateur admin. « exit » ferme la connexion.', `(PC1) ssh -l admin ${n(1, 254)}\n(PC1) ssh -l admin ${n(1, 2)}`],
  verif('show ip ssh', 'R1', 'la version doit être 2.0.', 'La version 1.99 veut dire que la version 1 est encore acceptée.')]; return {
  ctx: 'R1 et SW1 sont configurés, mais on ne peut les régler que sur place, avec le câble console. Tu ouvres une administration à distance et chiffrée.', dem: ['Connexion en SSH version 2 avec un compte personnel.', 'Telnet refusé.'],
  plan: [['Élément', 'Valeur'], ['R1', n(1, 254) + '/24'], ['SW1 (VLAN 1)', n(1, 2) + '/24'], ['PC1', n(1, 11) + '/24'], ['Compte', 'admin, mot de passe Tssr-2026']],
  start: { devs: { R1: P(500, 80), SW1: P(500, 230), PC1: P(500, 400) }, links: [['R1', 'g0/0', 'SW1', 'g0/1'], ['PC1', '', 'SW1', 'f0/1']], pc: { PC1: st(n(1, 11), n(1, 254)) }, cli: { R1: ['hostname R1', ...R1L], SW1: ['hostname SW1', ...int('vlan 1', n(1, 2)), `ip default-gateway ${n(1, 254)}`] } }, goals: fin(G, 'R1', 'SW1'),
  sol: { cli: { R1: [...C()], SW1: C() } }, learn: ['Quatre éléments : un compte, un domaine, une clé RSA, puis les lignes vty.', 'Une clé de 2048 bits au minimum.'] }; } },

{ id: 'l-nat', fam: 'lab', niv: 3, min: 20, t: 'NAT statique : une adresse publique par serveur', def: {}, f: () => { const S1 = [`ip nat inside source static ${n(1, 10)} 203.0.113.20`, `ip nat inside source static ${n(1, 11)} 203.0.113.21`], io = ['interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit'], stc = (N, a, b) => D(N, 'R1').nat.statics.some(s => JSON.stringify(s).includes(ip(a)) && JSON.stringify(s).includes(ip(b))), G = [
  ['R1 : indique le côté intérieur et le côté extérieur.', N => D(N, 'R1').ifs['GigabitEthernet0/0'].nat === 'inside' && D(N, 'R1').ifs['GigabitEthernet0/1'].nat === 'outside', 'Intérieur = vers le LAN. Extérieur = vers le fournisseur.', ['(R1)', ...io].join('\n')],
  ['Traduis SRV1 en 203.0.113.20 et PC1 en 203.0.113.21.', N => stc(N, n(1, 10), '203.0.113.20') && stc(N, n(1, 11), '203.0.113.21'), 'Une ligne par appareil : l\'adresse privée d\'abord, l\'adresse publique ensuite.', ['(R1)', ...S1].join('\n')],
  ['PC1 ouvre http://198.51.100.10, sur Internet.', N => tcp(N, 'PC1', '198.51.100.10', 80), 'Le FAI ne connaît que les adresses publiques : sans traduction, la réponse ne revient pas.', '(PC1) curl http://198.51.100.10'],
  ['Depuis Internet, PC2 ouvre http://203.0.113.20 : c\'est le site de SRV1.', N => tcp(N, 'PC2', '203.0.113.20', 80), 'Le NAT statique marche dans les deux sens.', '(PC2) curl http://203.0.113.20'],
  verif('show ip nat translations', 'R1', 'chaque adresse privée est en face de son adresse publique.', 'Inside local = adresse privée. Inside global = adresse publique.')]; return {
  ctx: 'L\'entreprise a reçu une plage d\'adresses publiques. Le réseau est câblé et adressé, mais rien ne sort sur Internet : les adresses privées n\'y circulent pas.', dem: ['SRV1 est joignable depuis Internet sur sa propre adresse publique.', 'PC1 sort toujours avec la même adresse.'],
  plan: [['Élément', 'Adresse privée', 'Adresse publique'], ['SRV1', n(1, 10), '203.0.113.20'], ['PC1', n(1, 11), '203.0.113.21'], ['R1 côté Internet', '—', '203.0.113.17/28'], ['FAI (R2)', '—', '203.0.113.30/28'], ['SRV2, PC2 (Internet)', '—', '198.51.100.10 et .20']],
  start: { devs: { SRV1: P(90, 380), PC1: P(310, 380), SW1: P(200, 230), R1: P(400, 100), R2: P(700, 100), SW2: P(900, 230), SRV2: P(790, 380), PC2: P(1010, 380) }, links: [['SRV1', '', 'SW1', 'f0/1'], ['PC1', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/0'], ['R2', 'g0/1', 'SW2', 'g0/1'], ['SRV2', '', 'SW2', 'f0/1'], ['PC2', '', 'SW2', 'f0/2']], nom: { R2: 'FAI (déjà réglé)' }, zones: [[0, 30, 480, 440, 'Entreprise'], [610, 30, 490, 440, 'Internet']],
   pc: { SRV1: st(n(1, 10), n(1, 254)), PC1: st(n(1, 11), n(1, 254)), SRV2: st('198.51.100.10', '198.51.100.254'), PC2: st('198.51.100.20', '198.51.100.254') }, srv: { SRV1: { web: true }, SRV2: { web: true } }, cli: { R1: ['hostname R1', ...R1L, ...r1w], R2: FAI } }, goals: fin(G, 'R1'),
  sol: { cli: { R1: [...io, ...S1] } }, learn: ['NAT statique : une adresse privée = une adresse publique, dans les deux sens. Idéal pour un serveur.', 'PAT : toute l\'entreprise partage une seule adresse, en sortie seulement.'] }; } },

{ id: 'l-eth', fam: 'lab', niv: 3, min: 25, t: 'EtherChannel entre trois switchs', def: {}, f: () => { const cg = (p, g) => [`interface range ${p}`, `channel-group ${g} mode active`, 'switchport mode trunk', 'exit'], C = { SW1: [...cg('f0/1-2', 1), ...cg('f0/3-4', 2)], SW2: [...cg('f0/1-2', 1), ...cg('f0/3-4', 3)], SW3: [...cg('f0/1-2', 2), ...cg('f0/3-4', 3)] };
  const po = (N, a, b) => { const L = N.links.filter(l => (l[0] === a && l[2] === b) || (l[0] === b && l[2] === a)); return L.length === 2 && L.every(l => S.cgOk(N, D(N, l[0]), l[1]) && D(N, l[0]).ifs[l[1]].mode === 'trunk' && S.cgOk(N, D(N, l[2]), l[3]) && ['active', 'passive'].includes(D(N, l[0]).ifs[l[1]].cg.mode)) && new Set(L.map(l => D(N, a).ifs[l[0] === a ? l[1] : l[3]].cg.n)).size === 1; };
  const et = (a, b, i, j, g) => [`Agrège les deux câbles entre ${a} et ${b} : groupe ${g}, LACP, en trunk.`, N => po(N, a, b), `Des deux côtés : les deux ports ensemble (interface range), puis channel-group. En LACP, au moins un côté est « active ». Ports : ${i} sur ${a}, ${j} sur ${b}.`, [`(${a})`, ...cg(i, g), `(${b})`, ...cg(j, g)].join('\n')], G = [
  et('SW1', 'SW2', 'f0/1-2', 'f0/1-2', 1), et('SW1', 'SW3', 'f0/3-4', 'f0/1-2', 2), et('SW2', 'SW3', 'f0/3-4', 'f0/3-4', 3),
  verif('show etherchannel summary', 'SW1', 'les deux groupes sont en (SU) et chaque port en (P).', 'S = couche 2, U = en service. P = le câble est bien dans le groupe.'),
  ['Les trois PC se joignent, même si un câble de chaque agrégat est coupé.', N => { if (!po(N, 'SW1', 'SW2') || !po(N, 'SW1', 'SW3') || !po(N, 'SW2', 'SW3')) return false; const M = si(N, x => { const v = {}; for (const l of x.links) { const k = [l[0], l[2]].sort().join(); if (/^SW/.test(l[0]) && /^SW/.test(l[2]) && !v[k]) { v[k] = 1; l[4] = 1; } } }); return [N, M].every(x => ping(x, 'PC1', 'PC2') && ping(x, 'PC1', 'PC3') && ping(x, 'PC2', 'PC3')); }, 'Essaie toi-même : clique sur un câble, « Couper le câble », puis envoie un ping. Rétablis-le ensuite.', 'Rien de plus à régler si les trois agrégats sont en service.']]; return {
  ctx: 'Trois switchs sont reliés deux par deux par deux câbles. Sans agrégat, le spanning-tree bloque presque tout (voyants orange) : les câbles en plus ne servent à rien.', dem: ['Deux câbles qui comptent comme un seul, deux fois plus rapide.', 'La coupure d\'un câble ne se voit pas.'], tp: 'Plan des agrégats',
  plan: [['Liaison', 'Ports', 'Groupe'], ['SW1 – SW2', 'f0/1-2 et f0/1-2', '1'], ['SW1 – SW3', 'f0/3-4 et f0/1-2', '2'], ['SW2 – SW3', 'f0/3-4 et f0/3-4', '3'], ['PC1, PC2, PC3', `${n(1, 11)}, .12, .13 /24`, '—']],
  start: { devs: { SW1: P(500, 90), SW2: P(260, 290), SW3: P(740, 290), PC1: P(730, 90), PC2: P(90, 420), PC3: P(910, 420) }, links: [['SW1', 'f0/1', 'SW2', 'f0/1'], ['SW1', 'f0/2', 'SW2', 'f0/2'], ['SW1', 'f0/3', 'SW3', 'f0/1'], ['SW1', 'f0/4', 'SW3', 'f0/2'], ['SW2', 'f0/3', 'SW3', 'f0/3'], ['SW2', 'f0/4', 'SW3', 'f0/4'], ['PC1', '', 'SW1', 'f0/24'], ['PC2', '', 'SW2', 'f0/24'], ['PC3', '', 'SW3', 'f0/24']], pc: { PC1: st(n(1, 11)), PC2: st(n(1, 12)), PC3: st(n(1, 13)) }, cli: { SW1: ['hostname SW1'], SW2: ['hostname SW2'], SW3: ['hostname SW3'] } }, goals: fin(G, 'SW1', 'SW2', 'SW3'),
  sol: { cli: { SW1: [...C.SW1], SW2: C.SW2, SW3: C.SW3 } }, learn: ['LACP (active, passive) est le protocole standard, PAgP celui de Cisco.', 'Les ports d\'un agrégat ont tous les mêmes réglages : règle-les ensemble, ou sur l\'interface port-channel.'] }; } },

{ id: 'l-stp', fam: 'lab', niv: 3, min: 20, t: 'Spanning-tree : choisir le switch racine', def: {}, f: () => { const root = (N, v) => (S.stpV(N, v).R.SW3 || {}).root, v2 = ['vlan 10', 'vlan 20', 'exit'], tk = [...trunk('g0/1'), ...trunk('g0/2')], G = [
  ['Trouve le port bloqué : affiche le spanning-tree sur les trois switchs.', N => ['SW1', 'SW2', 'SW3'].every(i => vu(N, 'show spanning-tree', i)), 'Sur la racine, tous les ports sont Desg. Pour les VLAN 10 et 20, un seul port du triangle est en « Altn BLK » : son voyant est orange.', '(SW1, SW2 et SW3)\nshow spanning-tree'],
  ['SW1 devient la racine du VLAN 10, et le secours du VLAN 20.', N => root(N, 10) === 'SW1' && D(N, 'SW1').stp.prio[20] === 28672, 'La plus petite priorité gagne. « root primary » et « root secondary » choisissent la valeur pour toi.', '(SW1)\nspanning-tree vlan 10 root primary\nspanning-tree vlan 20 root secondary'],
  ['SW2 devient la racine du VLAN 20, et le secours du VLAN 10.', N => root(N, 20) === 'SW2' && D(N, 'SW2').stp.prio[10] === 28672, 'L\'inverse de SW1 : chaque switch travaille pour un VLAN.', '(SW2)\nspanning-tree vlan 20 root primary\nspanning-tree vlan 10 root secondary'],
  ['Passe les trois switchs en Rapid PVST+.', N => ['SW1', 'SW2', 'SW3'].every(i => D(N, i).stp.mode === 'rapid-pvst'), 'La reprise après une coupure prend quelques secondes au lieu de 30 à 50.', '(SW1, SW2 et SW3)\nspanning-tree mode rapid-pvst'],
  ['Les ports des PC passent tout de suite en service, et se coupent si on y branche un switch.', N => ['PC1', 'PC2'].every(p => { const i = D(N, 'SW3').ifs[port(N, 'SW3', p)]; return i.portfast && i.bpdug; }), 'PortFast et BPDU Guard, seulement sur les ports de postes.', '(SW3)\ninterface range f0/1-2\nspanning-tree portfast\nspanning-tree bpduguard enable']]; return {
  ctx: 'Trois switchs forment un triangle, pour survivre à la coupure d\'un câble. Le spanning-tree bloque un port pour éviter la boucle, mais la racine a été choisie au hasard, par l\'adresse MAC.', dem: ['La racine est choisie, pas subie.', 'Les deux liens montants de SW3 servent : un par VLAN.'],
  plan: [['VLAN', 'Racine', 'Secours'], ['10', 'SW1', 'SW2'], ['20', 'SW2', 'SW1']], tp: 'Plan du spanning-tree',
  start: { devs: { SW1: P(280, 100), SW2: P(720, 100), SW3: P(500, 270), PC1: P(360, 420), PC2: P(640, 420) }, links: [['SW1', 'g0/1', 'SW2', 'g0/1'], ['SW1', 'g0/2', 'SW3', 'g0/1'], ['SW2', 'g0/2', 'SW3', 'g0/2'], ['PC1', '', 'SW3', 'f0/1'], ['PC2', '', 'SW3', 'f0/2']], pc: { PC1: st(n(10, 11)), PC2: st(n(20, 11)) }, cli: { SW1: ['hostname SW1', ...v2, ...tk], SW2: ['hostname SW2', ...v2, ...tk], SW3: ['hostname SW3', ...v2, ...tk, ...accs('f0/1', 10), ...accs('f0/2', 20), 'spanning-tree vlan 10 priority 24576', 'spanning-tree vlan 20 priority 24576'] } }, goals: fin([...G.slice(0, 1), ['SW3 a une priorité trop basse, réglée à la main : remets la valeur de départ.', N => [10, 20].every(v => { const p = D(N, 'SW3').stp.prio[v]; return p == null || p === 32768; }), 'La valeur de départ est 32768.', '(SW3)\nspanning-tree vlan 10 priority 32768\nspanning-tree vlan 20 priority 32768'], ...G.slice(1)], 'SW1', 'SW2', 'SW3'),
  sol: { cli: { SW1: ['do show spanning-tree', 'spanning-tree vlan 10 root primary', 'spanning-tree vlan 20 root secondary', 'spanning-tree mode rapid-pvst'], SW2: ['do show spanning-tree', 'spanning-tree vlan 20 root primary', 'spanning-tree vlan 10 root secondary', 'spanning-tree mode rapid-pvst'], SW3: ['do show spanning-tree', 'spanning-tree vlan 10 priority 32768', 'spanning-tree vlan 20 priority 32768', 'spanning-tree mode rapid-pvst', 'interface range f0/1-2', 'spanning-tree portfast', 'spanning-tree bpduguard enable', 'exit'] } }, learn: ['Racine = priorité la plus basse, puis adresse MAC la plus basse.', 'La racine se met au cœur du réseau, jamais sur un switch d\'étage.'] }; } },

{ id: 'l-hsrp', fam: 'lab', niv: 3, min: 20, t: 'HSRP : deux routeurs, une seule passerelle', def: {}, f: () => { const g = N => S.build(N).fhrp.find(x => x.proto === 'hsrp' && x.vip === ip(n(1, 254))), G = [
  ['R1 et R2 partagent l\'adresse virtuelle 192.168.1.254, dans le groupe 1.', N => !!g(N) && g(N).grp === 1 && g(N).members.length === 2, 'La même commande sur les deux, sur l\'interface du LAN.', `(R1 et R2)\ninterface g0/0\nstandby 1 ip ${n(1, 254)}`],
  ['R1 est actif, avec une priorité de 150, et reprend sa place après une panne.', N => !!g(N) && g(N).active === 'R1' && !!g(N).members.find(m => m.dev === 'R1').pre && D(N, 'R1').ifs['GigabitEthernet0/0'].hsrp[1].prio === 150, 'La priorité de départ est 100, la plus haute gagne. Sans « preempt », R1 resterait en attente à son retour.', '(R1)\ninterface g0/0\nstandby 1 priority 150\nstandby 1 preempt'],
  ['PC1 utilise l\'adresse virtuelle comme passerelle, et joint SRV1.', N => D(N, 'PC1').gw === ip(n(1, 254)) && ping(N, 'PC1', 'SRV1'), 'Aujourd\'hui, sa passerelle est l\'adresse de R1 : si R1 tombe, PC1 est coupé.', `PC1 : passerelle ${n(1, 254)}`],
  ['La panne de R1 ne coupe pas PC1.', N => { if (!g(N) || g(N).active !== 'R1' || D(N, 'PC1').gw !== ip(n(1, 254))) return false; const M = si(N, x => { x.devs.R1.off = true; }); return !!g(M) && g(M).active === 'R2' && ping(M, 'PC1', 'SRV1'); }, 'Clic droit sur R1, « Éteindre », puis envoie un ping de PC1 à SRV1. Pense à rallumer R1.', 'Rien de plus à régler si les étapes d\'avant sont bonnes.'],
  verif('show standby brief', 'R1', 'R1 est Active, R2 est Standby.', 'P veut dire que « preempt » est réglé.')]; return {
  ctx: 'Deux routeurs relient le LAN au réseau des serveurs. Tout est câblé et adressé, mais les postes ne connaissent que R1.', dem: ['Une passerelle qui reste joignable si un routeur tombe.', 'R1 travaille, R2 attend.'],
  plan: [['Élément', 'Adresse', 'Passerelle'], ['Adresse virtuelle', n(1, 254) + '/24', '—'], ['R1, R2 côté LAN', `${n(1, 252)} et .253`, '—'], ['PC1', n(1, 11) + '/24', 'à changer'], ['R1, R2 côté serveurs', `${n(9, 252)} et .253`, '—'], ['SRV1', n(9, 10) + '/24', n(9, 254)]],
  start: { devs: { PC1: P(110, 240), SW1: P(310, 240), R1: P(530, 110), R2: P(530, 370), SW2: P(750, 240), SRV1: P(950, 240) }, links: [['PC1', '', 'SW1', 'f0/1'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['SW1', 'g0/2', 'R2', 'g0/0'], ['R1', 'g0/1', 'SW2', 'g0/1'], ['R2', 'g0/1', 'SW2', 'g0/2'], ['SRV1', '', 'SW2', 'f0/1']], pc: { PC1: st(n(1, 11), n(1, 252)), SRV1: st(n(9, 10), n(9, 254)) },
   cli: { R1: ['hostname R1', ...int('g0/0', n(1, 252)), ...int('g0/1', n(9, 252)), 'interface g0/1', `standby 9 ip ${n(9, 254)}`, 'exit'], R2: ['hostname R2', ...int('g0/0', n(1, 253)), ...int('g0/1', n(9, 253)), 'interface g0/1', `standby 9 ip ${n(9, 254)}`, 'exit'] } }, goals: fin(G, 'R1', 'R2'),
  sol: { pc: { PC1: st(n(1, 11), n(1, 254)) }, cli: { R1: ['interface g0/0', `standby 1 ip ${n(1, 254)}`, 'standby 1 priority 150', 'standby 1 preempt', 'exit'], R2: ['interface g0/0', `standby 1 ip ${n(1, 254)}`, 'exit'] } }, learn: ['Les postes ne connaissent que l\'adresse virtuelle.', 'HSRP est propre à Cisco. VRRP est l\'équivalent standard.'] }; } },

{ id: 'l-acl', fam: 'lab', niv: 3, min: 20, t: 'ACL étendue : filtrer par service', def: {}, f: () => { const L = [`access-list 110 permit tcp 192.168.2.0 0.0.0.255 host ${n(9, 10)} eq 80`, `access-list 110 deny ip 192.168.2.0 0.0.0.255 ${n(9, 0)} 0.0.0.255`, 'access-list 110 permit ip any any'], ap = ['interface g0/1', 'ip access-group 110 in', 'exit'], G = [
  ['PC2 (stagiaires) ouvre le site de SRV1, mais pas son partage de fichiers, et ne le joint pas en ping.', N => tcp(N, 'PC2', n(9, 10), 80) && !tcp(N, 'PC2', n(9, 10), 445) && !pingIp(N, 'PC2', n(9, 10)), 'Trois lignes dans l\'ordre : autoriser le web vers SRV1, refuser le reste vers les serveurs, autoriser tout le reste.', ['(R1)', ...L, ...ap].join('\n')],
  ['PC2 joint toujours PC1.', N => ping(N, 'PC2', 'PC1') && !tcp(N, 'PC2', n(9, 10), 445), 'Une ACL finit toujours par un refus caché : sans « permit ip any any », tout le reste est coupé.', '(R1)\naccess-list 110 permit ip any any'],
  ['PC1 (équipe) garde tous les accès à SRV1.', N => tcp(N, 'PC1', n(9, 10), 80) && tcp(N, 'PC1', n(9, 10), 445) && !tcp(N, 'PC2', n(9, 10), 445), 'L\'ACL se pose à l\'entrée de l\'interface des stagiaires, et là seulement.', ['(R1)', ...ap].join('\n')],
  verif('show access-lists', 'R1', 'relis l\'ordre de tes lignes.', 'Le routeur s\'arrête à la première ligne qui correspond.')]; return {
  ctx: 'R1 relie trois réseaux et laisse tout passer. Les stagiaires ne doivent voir que le site web interne.', dem: ['Stagiaires : le site de SRV1, rien d\'autre sur les serveurs.', 'Équipe : tout.'],
  plan: [['Réseau', 'Adresses', 'Interface de R1'], ['Équipe (PC1 .11)', n(1, 0) + '/24', 'g0/0'], ['Stagiaires (PC2 .11)', n(2, 0) + '/24', 'g0/1'], ['Serveurs (SRV1 .10)', n(9, 0) + '/24', 'g0/2']],
  start: { devs: { R1: P(500, 180), PC1: P(180, 100), PC2: P(180, 330), SRV1: P(830, 180) }, links: [['PC1', '', 'R1', 'g0/0'], ['PC2', '', 'R1', 'g0/1'], ['SRV1', '', 'R1', 'g0/2']], nom: { PC1: 'Équipe', PC2: 'Stagiaires' }, pc: { PC1: st(n(1, 11), n(1, 254)), PC2: st(n(2, 11), n(2, 254)), SRV1: st(n(9, 10), n(9, 254)) }, srv: { SRV1: { web: true, smb: true } }, cli: { R1: ['hostname R1', ...R1L, ...int('g0/1', n(2, 254)), ...int('g0/2', n(9, 254))] } }, goals: fin(G, 'R1'),
  sol: { cli: { R1: [...L, ...ap, 'do show access-lists'] } }, learn: ['ACL étendue : au plus près de la source.', 'Du plus précis au plus général.'] }; } },

{ id: 'l-ospf', fam: 'lab', niv: 3, min: 25, t: 'OSPF : trois routeurs et un chemin de secours', def: {}, f: () => { const o = (l, a, b) => ['router ospf 1', `network ${n(l, 0)} 0.0.0.255 area 0`, `network ${a} 0.0.0.3 area 0`, `network ${b} 0.0.0.3 area 0`, 'passive-interface g0/0', 'exit'], A = '10.0.12.0', B = '10.0.13.0', C0 = '10.0.23.0', O = { R1: o(1, A, B), R2: o(2, A, C0), R3: o(3, B, C0) }, G = [
  ['Active OSPF (processus 1, zone 0) sur les trois routeurs : chacun a deux voisins.', N => ['R1', 'R2', 'R3'].every(r => nbO(N, r, 2)), 'Une ligne « network » par réseau branché. Le masque est inversé : /30 donne 0.0.0.3.', ['R1', 'R2', 'R3'].flatMap(r => [`(${r})`, ...O[r].filter(l => !l.startsWith('passive'))]).join('\n')],
  ['Aucun message OSPF ne part vers les postes.', N => ['R1', 'R2', 'R3'].every(r => !!D(N, r).ospf && D(N, r).ospf.passive.includes('GigabitEthernet0/0')), 'L\'interface des postes devient passive : son réseau reste annoncé.', '(R1, R2 et R3)\nrouter ospf 1\npassive-interface g0/0'],
  ['Les trois PC se joignent.', N => ping(N, 'PC1', 'PC2') && ping(N, 'PC1', 'PC3') && ping(N, 'PC2', 'PC3'), 'Si un réseau manque, il n\'est pas annoncé par son routeur.', '(PC1) ping ' + n(2, 11)],
  verif('show ip route', 'R1', 'les routes apprises par OSPF portent la lettre O.', '[110/2] : distance 110, coût 2.'),
  ['Si le lien R1–R2 est coupé, PC1 joint encore PC2 en passant par R3.', N => { if (!nbO(N, 'R1', 2)) return false; const M = si(N, x => { x.links.find(l => l[0] === 'R1' && l[2] === 'R2')[4] = 1; }); return ping(M, 'PC1', 'PC2'); }, 'Essaie : clique sur le câble R1–R2, « Couper le câble », puis « tracert ». Rétablis-le ensuite.', 'Rien de plus à régler : OSPF recalcule le chemin tout seul.']]; return {
  ctx: 'Trois sites sont reliés en triangle. Les adresses sont en place, il manque le routage.', dem: ['Les trois sites communiquent, sans route statique.', 'La coupure d\'un lien ne coupe personne.'],
  plan: [['Réseau', 'Adresse', 'Interfaces'], ['Site 1, 2 et 3', '192.168.1.0, .2.0 et .3.0 /24', 'g0/0'], ['R1 – R2', A + '/30', 'g0/1 et g0/1'], ['R1 – R3', B + '/30', 'g0/2 et g0/1'], ['R2 – R3', C0 + '/30', 'g0/2 et g0/2']],
  start: { devs: { R1: P(260, 120), R2: P(740, 120), R3: P(500, 300), PC1: P(80, 120), PC2: P(920, 120), PC3: P(500, 450) }, links: [['R1', 'g0/1', 'R2', 'g0/1'], ['R1', 'g0/2', 'R3', 'g0/1'], ['R2', 'g0/2', 'R3', 'g0/2'], ['PC1', '', 'R1', 'g0/0'], ['PC2', '', 'R2', 'g0/0'], ['PC3', '', 'R3', 'g0/0']], pc: { PC1: st(n(1, 11), n(1, 254)), PC2: st(n(2, 11), n(2, 254)), PC3: st(n(3, 11), n(3, 254)) },
   cli: { R1: ['hostname R1', ...R1L, ...int('g0/1', '10.0.12.1', M30), ...int('g0/2', '10.0.13.1', M30)], R2: ['hostname R2', ...int('g0/0', n(2, 254)), ...int('g0/1', '10.0.12.2', M30), ...int('g0/2', '10.0.23.1', M30)], R3: ['hostname R3', ...int('g0/0', n(3, 254)), ...int('g0/1', '10.0.13.2', M30), ...int('g0/2', '10.0.23.2', M30)] } }, goals: fin(G, 'R1', 'R2', 'R3'),
  sol: { cli: { R1: [...O.R1], R2: O.R2, R3: O.R3 } }, learn: ['OSPF choisit le chemin au coût le plus bas.', 'Le masque inversé est l\'inverse du masque : /24 donne 0.0.0.255.'] }; } },

{ id: 'l-multi', fam: 'lab', niv: 4, min: 35, t: 'Lab complet : DHCP, relais et NAT dynamique', def: {}, f: () => { const G = [
  ['R1 et R2 connaissent tous les réseaux : une route par défaut sur R2, une route vers le LAN sur R1.', N => S.build(N).rt.R1.some(x => x.net === ip(n(2, 0))) && D(N, 'R2').routes.some(r => r.mask === 0 && r.nh === ip('10.0.0.1')), 'R2 envoie tout ce qu\'il ne connaît pas à R1. R1 doit savoir revenir vers 192.168.2.0.', `(R2)\nip route 0.0.0.0 0.0.0.0 10.0.0.1\n(R1)\nip route ${n(2, 0)} ${M24} 10.0.0.2`],
  ['R1 est le serveur DHCP du réseau 192.168.2.0/24.', N => Object.values(D(N, 'R1').dhcp.pools).some(p => p.net === ip(n(2, 0))) && !Object.keys(D(N, 'R2').dhcp.pools).length, 'Le pool est sur R1, mais la passerelle des clients est R2.', ['(R1)', `ip dhcp excluded-address ${n(2, 254)}`, ...pool('CLIENTS', n(2, 0), n(2, 254), '198.51.100.10')].join('\n')],
  ['PC1 et PC2 reçoivent leur adresse de R1, à travers R2.', N => ['PC1', 'PC2'].every(x => lease(N, x, n(2, 0))), 'Un message DHCP ne traverse pas un routeur. Sur l\'interface des clients, R2 doit le relayer.', '(R2)\ninterface g0/0\nip helper-address 10.0.0.1'],
  ['R1 traduit les clients avec le pool d\'adresses 203.0.113.20 à .25.', N => { const x = D(N, 'R1').nat; return Object.values(x.pools).some(p => p.start === ip('203.0.113.20') && p.end === ip('203.0.113.25')) && x.dyn.some(r => r.pool && x.pools[r.pool]) && D(N, 'R1').ifs['GigabitEthernet0/0'].nat === 'inside' && D(N, 'R1').ifs['GigabitEthernet0/1'].nat === 'outside'; }, 'Une ACL dit qui est traduit, un pool dit avec quelles adresses, une ligne relie les deux. Puis inside et outside.', ['(R1)', 'access-list 1 permit 192.168.2.0 0.0.0.255', `ip nat pool PUBLIC 203.0.113.20 203.0.113.25 netmask ${M28}`, 'ip nat inside source list 1 pool PUBLIC', 'interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside'].join('\n')],
  ['PC1 et PC2 ouvrent http://www.lab.fr, sur Internet.', N => ['PC1', 'PC2'].every(x => web(N, x, 'www.lab.fr')), 'Le nom est donné par SRV1, qui est aussi le serveur DNS.', '(PC1) curl http://www.lab.fr'],
  verif('show ip nat translations', 'R1', 'chaque PC a sa propre adresse publique.', 'Fais d\'abord sortir un PC : la table se remplit à ce moment-là.')]; return {
  ctx: 'Une agence (R2) passe par le siège (R1) pour tout : ses adresses et son accès à Internet. Les adresses des routeurs sont en place, le reste est à faire.', dem: ['Le DHCP est au siège, les clients sont à l\'agence.', 'Chaque client sort avec une adresse publique du pool.'],
  plan: [['Élément', 'Adresse'], ['Clients (PC1, PC2)', n(2, 0) + '/24 · DHCP, passerelle ' + n(2, 254)], ['R2 – R1', '10.0.0.2 – 10.0.0.1 /30'], ['R1 vers le FAI', '203.0.113.17/28'], ['Pool NAT', '203.0.113.20 à .25 /28'], ['SRV1 (DNS et www.lab.fr)', '198.51.100.10']],
  start: { devs: { PC1: P(90, 380), PC2: P(310, 380), SW1: P(200, 240), R2: P(300, 100), R1: P(540, 100), R3: P(780, 100), SRV1: P(900, 300) }, links: [['PC1', '', 'SW1', 'f0/1'], ['PC2', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R2', 'g0/0'], ['R2', 'g0/1', 'R1', 'g0/0'], ['R1', 'g0/1', 'R3', 'g0/0'], ['R3', 'g0/1', 'SRV1', '']], nom: { R3: 'FAI (déjà réglé)' }, zones: [[0, 30, 410, 440, 'Agence']], pc: { PC1: 'dhcp', PC2: 'dhcp', SRV1: st('198.51.100.10', '198.51.100.254', '198.51.100.10') }, srv: { SRV1: { web: true, dnsOn: true, recs: [['www.lab.fr', '198.51.100.10']] } },
   cli: { R1: ['hostname R1', ...int('g0/0', '10.0.0.1', M30), ...r1w], R2: ['hostname R2', ...int('g0/0', n(2, 254)), ...int('g0/1', '10.0.0.2', M30)], R3: FAI } }, goals: fin(G, 'R1', 'R2'),
  sol: { cli: { R2: ['ip route 0.0.0.0 0.0.0.0 10.0.0.1', 'interface g0/0', 'ip helper-address 10.0.0.1', 'exit'], R1: [`ip route ${n(2, 0)} ${M24} 10.0.0.2`, `ip dhcp excluded-address ${n(2, 254)}`, ...pool('CLIENTS', n(2, 0), n(2, 254), '198.51.100.10'), 'access-list 1 permit 192.168.2.0 0.0.0.255', `ip nat pool PUBLIC 203.0.113.20 203.0.113.25 netmask ${M28}`, 'ip nat inside source list 1 pool PUBLIC', 'interface g0/0', 'ip nat inside', 'interface g0/1', 'ip nat outside', 'exit'] } }, learn: ['ip helper-address se met sur l\'interface des clients, avec l\'adresse du serveur.', 'NAT dynamique : une adresse publique par client, tant qu\'il en reste. Au-delà, il faut « overload ».'] }; } }
  );
})();

E.sort((x, y) => FAM.indexOf(x.fam || 'app') - FAM.indexOf(y.fam || 'app') || x.niv - y.niv);

/* Construction d'un réseau à partir d'une description (départ d'un exercice, solution, tests) */
const kindOf = id => /^R\d|^FAI/.test(id) ? 'router' : /^SW/.test(id) ? 'switch' : /^SRV|^WEB/.test(id) ? 'srv' : ({ MLS: 'mls', FW: 'fw', NET: 'net', AP: 'ap', LAP: 'lap', TEL: 'tel', IMP: 'imp', VOIP: 'voip' })[id.replace(/\d+$/, '')] || 'pc';
function mk(id, k) { if (k === 'router') return S.newDev('router', id, '2911'); if (k === 'switch') return S.newDev('switch', id); if (k === 'mls') return S.newDev('switch', id, '3560'); if (k === 'fw') return S.newDev('router', id, 'FW'); if (k === 'net') return S.newDev('router', id, 'NET'); if (k === 'ap') return S.newDev('ap', id); const d = S.newPC(id); d.dhcp = false; if (['lap', 'tel', 'imp', 'voip'].includes(k)) d.role = k; if (k === 'lap' || k === 'tel') { d.wifi = { ssid: '', cle: '' }; d.dhcp = true; } if (k === 'voip') d.dhcp = true; if (k === 'srv') { d.role = 'srv'; d.recs = []; d.dhcpC = null; } return d; }
// Pare-feu : { wan:[ip, préfixe, passerelle], lan:[ip, préfixe], dmz:[ip, préfixe], rules:[[zone, action, protocole, source, destination, port]], fwd:[[port, ip, port interne]], nat, dhcp:{LAN:[première, dernière, dns]} }
function setFw(d, o) {
  for (const [z, k] of [['WAN', 'wan'], ['LAN', 'lan'], ['DMZ', 'dmz']]) if (o[k]) { const i = d.ifs[S.ZIF[z]]; i.ip = ip(o[k][0]); i.mask = S.pmask(o[k][1]); if (z === 'WAN') d.routes = o[k][2] ? [{ net: 0, mask: 0, nh: ip(o[k][2]) }] : []; }
  if (o.rules) d.fw.rules = o.rules.map(([on, act, proto, src, dst, port]) => ({ on, act, proto, src, dst, port: port ? String(port) : '' })); if (o.fwd) d.fw.fwd = o.fwd.map(([port, a, lport]) => ({ proto: 'tcp', port: String(port), ip: a, lport: String(lport || port) })); if ('nat' in o) d.fw.nat = !!o.nat;
  if (o.dhcp) for (const z of ['LAN', 'DMZ']) { const c = o.dhcp[z]; if (c === undefined) continue; const i = d.ifs[S.ZIF[z]]; delete d.dhcp.pools[z]; if (c && i.ip != null) { const nt = S.netOf(i.ip, i.mask), bc = (nt | ~i.mask) >>> 0, a = ip(c[0]), b = ip(c[1]); d.dhcp.pools[z] = { net: nt, mask: i.mask, gw: i.ip, dns: ip(c[2]), first: c[0], last: c[1] }; d.dhcp.excl = d.dhcp.excl.filter(x => S.netOf(x[0], i.mask) !== nt); if (a > nt + 1) d.dhcp.excl.push([nt + 1, a - 1]); if (b < bc - 1) d.dhcp.excl.push([b + 1, bc - 1]); } }
  S.fwSync(d);
}
function setSrv(d, o) { if ('smb' in o) d.smb = !!o.smb; if ('web' in o) d.web = !!o.web; if ('dnsOn' in o) d.dnsOn = !!o.dnsOn; if (o.recs) d.recs = o.recs.map(r => r.slice()); if (o.dhcp) { const p = o.dhcp, nt = ip(p.net), f = ip(p.first); d.dhcpOn = true; d.dhcpC = p; d.leases = d.leases || []; d.dhcp0 = 0; d.dhcpPool = 1; d.dhcp = { pools: { P: { net: nt, mask: ip(p.mask), gw: ip(p.gw), dns: ip(p.dns) } }, excl: f > nt + 1 ? [[nt + 1, f - 1]] : [] }; } }
function apply(N, o) {
  N.pos = N.pos || {}; for (const [id, p] of Object.entries(o.devs || {})) { if (!N.devs[id]) N.devs[id] = mk(id, kindOf(id)); N.pos[id] = { x: p.x, y: p.y }; }
  const pf = x => !x ? 'nic' : x === 'pc' ? 'pc' : S.parseIf(x).base; for (const [a, ia, b, ib] of o.links || []) N.links.push([a, pf(ia), b, pf(ib)]);
  for (const [id, c] of Object.entries(o.pc || {})) { const d = N.devs[id]; if (c === 'dhcp') { d.dhcp = true; continue; } if (d.role !== 'srv') d.dhcp = false; d.ip = ip(c.ip); d.mask = ip(c.mask); d.gw = c.gw ? ip(c.gw) : null; d.dns = c.dns ? ip(c.dns) : null; }
  for (const [id, c] of Object.entries(o.srv || {})) setSrv(N.devs[id], c); for (const [id, c] of Object.entries(o.fw || {})) setFw(N.devs[id], c);
  for (const [id, c] of Object.entries(o.ap || {})) N.devs[id].ssids = c.map(([nom, cle, vlan]) => ({ nom, cle: cle || '', vlan: vlan || null })); for (const [id, c] of Object.entries(o.wifi || {})) N.devs[id].wifi = { ssid: c[0], cle: c[1] || '' };
  for (const [id, c] of Object.entries(o.nom || {})) N.devs[id].nom = c; if (o.zones) N.zones = o.zones.map(([x, y, w, h, t]) => ({ x, y, w, h, t })); if (o.unlink) N.links = N.links.filter(l => !o.unlink.some(([a, b]) => (l[0] === a && l[2] === b) || (l[0] === b && l[2] === a)));
  const errs = []; for (const [id, L] of Object.entries(o.cli || {})) { const d = N.devs[id]; d.mode = 'priv'; for (const l of ['configure terminal', ...L, 'end']) { const r = S.execRaw(N, id, l); if (/^\s*[%^]|Invalid|Incomplete/m.test((r.out || '').replace(/^%(LINK|LINEPROTO|SYS|OSPF|DUAL|DHCP)[^\n]*$/gm, ''))) errs.push(id + ' : ' + l + ' → ' + r.out); d.pend = null; } d.mode = 'user'; d.cur = null; d.seen = {}; d.startup = S.snap(d); }
  for (const d of Object.values(N.devs)) if (d.kind === 'pc' && d.role !== 'srv' && d.dhcp) S.execRaw(N, d.id, 'ipconfig /renew');
  if (o.lock) N.lock = o.lock.slice(); return errs;
}
const vals = (e, rnd) => rnd ? (e.rnd ? e.rnd() : abc()) : Object.assign({}, e.def);
function start(e, v) { const N = { devs: {}, links: [], pos: {}, v }, d = e.f(v); if (d.start) apply(N, d.start); return N; }
return { E, FAM, start, vals, apply, mk, setSrv, setFw, kindOf };
})();
/* =====================================================================
   Constructeur de réseau : plan (poser, câbler, supprimer), réglages, trajet des paquets
   ===================================================================== */
const NetLab = (() => {
const S = CiscoSim, X = NetExos, root = document.getElementById('netlab'); if (!root) return {};
/* Les consignes et la CLI peuvent être dans une autre fenêtre (trois-colonnes.js) : on les cherche partout. */
let COL = null; const ici = () => COL ? [root, ...COL.racines()] : [root];
const q = s => { for (const r of ici()) { const e = r.querySelector(s); if (e) return e; } return null; }, qa = s => ici().flatMap(r => [...r.querySelectorAll(s)]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'tssr2-netlab', W = 1600, H = 900;
let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
ST.ex = ST.ex || {}; ST.free = ST.free || [];
/* Deux fenêtres ouvertes : reprendre les réseaux enregistrés par l'autre ; celui ouvert ici reste tel quel */
let TXT = null; try { TXT = localStorage.getItem(KEY); } catch (e) { }
const relit = () => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
  n.ex = n.ex || {}; if (cur && cur.e && ST.ex[cur.e.id]) n.ex[cur.e.id] = ST.ex[cur.e.id]; ST.ex = n.ex; if (!(cur && cur.free)) ST.free = n.free || []; TXT = t; };
const ecrit = () => { const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; };
let N = null, cur = null, DEF = null, sel = null, tool = 'sel', from = null, labels = true, tabOf = {}, outs = {}, hpos = {}, trace = null, vt = false, ouverts = [], brouillon = {}, joue = 0, tip = '', anim = 0, drag = null, stat = [], proto = 'icmp', passe = [], futur = [], sigD = '', etatD = '', gr = new Set(), clip = null, souris = null;
const KIND = { router: 'Routeur', switch: 'Switch', mls: 'Switch couche 3', fw: 'Pare-feu', ap: 'Borne Wi-Fi', net: 'Internet', pc: 'PC', lap: 'Portable', tel: 'Smartphone', srv: 'Serveur', imp: 'Imprimante', voip: 'Téléphone IP' };
const COURT = { mls: 'Switch L3', ap: 'Wi-Fi', voip: 'Tél. IP', tel: 'Mobile' };
const PRE = { router: 'R', switch: 'SW', mls: 'MLS', fw: 'FW', ap: 'AP', net: 'NET', pc: 'PC', lap: 'LAP', tel: 'TEL', srv: 'SRV', imp: 'IMP', voip: 'VOIP' };
const kd = d => d.kind === 'pc' ? d.role || 'pc' : d.kind === 'router' ? (d.fw ? 'fw' : d.role === 'net' ? 'net' : 'router') : d.kind === 'switch' && d.model === '3560' ? 'mls' : d.kind;
const INFRA = ['router', 'switch', 'mls', 'fw', 'ap', 'net'];
const CAB = { auto: 'automatique', droit: 'droit', croise: 'croisé', serie: 'série' };
const TESTS = [['icmp', 0, 'Ping'], ['tcp', 80, 'Web (HTTP 80)'], ['tcp', 443, 'Web (HTTPS 443)'], ['tcp', 445, 'Partage de fichiers (445)'], ['tcp', 9100, 'Impression (9100)'], ['tcp', 22, 'SSH (22)']];
let famV = 'tous'; try { famV = localStorage.getItem('tssr2-lab-fam') || 'tous'; } catch (e) { }
const sh = f => f === 'pc' ? 'prise PC' : S.shortIf(f), n2 = S.n2ip, i2 = s => S.ip2n(String(s || '').trim().replace(/,/g, '.')), locked = id => (N.lock || []).includes(id);

/* ---------- Enregistrement : seules les interfaces modifiées sont gardées, pour rester léger ---------- */
function pack(n) {
  const o = JSON.parse(JSON.stringify(n, (k, v) => ['pend', 'hist', 'logq', 'remote', 'rsave'].includes(k) ? undefined : v));
  for (const [id, d] of Object.entries(o.devs)) { if (d.kind === 'pc') continue; if (S.saved(n.devs[id])) d.startup = 1; const ref = S.newDev(d.kind, id, d.model).ifs; for (const k in d.ifs) if (ref[k] && JSON.stringify(ref[k]) === JSON.stringify(d.ifs[k])) delete d.ifs[k]; }
  return o;
}
function unpack(o) {
  const n = JSON.parse(JSON.stringify(o));
  for (const [id, d] of Object.entries(n.devs)) { if (d.kind === 'pc') continue; const ref = S.newDev(d.kind, id, d.model).ifs, all = {}; for (const k in ref) all[k] = d.ifs[k] ? Object.assign(ref[k], d.ifs[k]) : ref[k]; for (const k in d.ifs) if (!all[k]) all[k] = d.ifs[k]; d.ifs = all; d.mode = 'user'; d.cur = null; }
  S.fixup(n); for (const d of Object.values(n.devs)) if (d.startup === 1) d.startup = S.snap(d);
  return n;
}
function save() {
  if (!N) return; relit(); const p = pack(N); histo(p);
  if (cur.free) cur.free.net = p; else ST.ex[cur.e.id] = Object.assign(ST.ex[cur.e.id] || {}, { net: p });
  try { ecrit(); } catch (e) { msg('L\'espace de stockage du navigateur est plein : ce réseau n\'est pas enregistré. Supprime un réseau libre.', 1); }
}
const store = () => { try { ecrit(); } catch (e) { } };

/* ---------- Liste ---------- */
function renderList() {
  relit();
  const done = X.E.filter(e => (ST.ex[e.id] || {}).done).length;
  LabUI.prog('nlCount', done, X.E.length);
  LabUI.liste(q('#nlList'), 'netlab', X.E.map((e, i) => { const s = ST.ex[e.id] || {}; return { at: `data-id="${e.id}"`, n: X.E.filter(x => x.fam === e.fam).indexOf(e) + 1, t: e.t, l: e.niv, g: e.fam === 'lab' ? 'Labs par thème : le réseau est câblé, tu configures une technique' : e.fam === 'mont' ? 'Comme chez un client : tu montes tout' : e.fam === 'exist' ? 'Réseau existant : pannes et évolutions' : 'Apprendre : ' + ['', 'les bases', 'les bases', 'VLAN, DHCP et routes statiques', 'relier les VLAN, sortir sur Internet', 'comme en entreprise'][e.niv],
    st: s.done ? 'ok' : s.n ? 'run' : '', m: (s.done ? 'Réussi' : s.n ? `${s.n} objectif${s.n > 1 ? 's' : ''} atteint${s.n > 1 ? 's' : ''}` : '') + (s.done || s.n ? ' · ' : '') + e.min + ' min' }; }), { outils: `<div class="seg nl-fam" role="group" aria-label="Type d'exercice">${[['tous', 'Tout'], ['app', 'Apprendre'], ['lab', 'Par thème'], ['mont', 'À monter'], ['exist', 'Réseau existant']].map(([k, t]) => `<button data-fam="${k}" aria-pressed="${k === famV}">${t}</button>`).join('')}</div>` });
  qa('#nlList .lgrp').forEach(g => { const b = g.querySelector('.sc'), e = b && X.E.find(x => x.id === b.dataset.id); g.dataset.fam = e && e.fam || 'app'; });
  q('#nlList').dataset.fam = famV;
  qa('#nlList .nl-fam button').forEach(b => b.onclick = () => { famV = b.dataset.fam; try { localStorage.setItem('tssr2-lab-fam', famV); } catch (e) { } q('#nlList').dataset.fam = famV; qa('#nlList .nl-fam button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  q('#nlFree').innerHTML = LabUI.carte({ at: 'data-new="1"', ic: 'plus', t: 'Nouveau réseau', m: 'Construis ce que tu veux' }) + ST.free.map((f, i) => { const n = Object.keys(f.net.devs).length; return LabUI.carte({ at: `data-free="${i}"`, ic: 'net', t: f.name, m: `${n} appareil${n > 1 ? 's' : ''}` }); }).join('');
  qa('#nlList .sc').forEach(b => b.onclick = () => openEx(b.dataset.id));
  qa('#nlFree .sc').forEach(b => b.onclick = () => { if (b.dataset.new) { let k = 1; while (ST.free.some(f => f.name === 'Réseau ' + k)) k++; ST.free.push({ name: 'Réseau ' + k, net: { devs: {}, links: [], pos: {} } }); store(); openFree(ST.free.length - 1); } else openFree(+b.dataset.free); });
}
function openView() { pop(); q('#nlPick').hidden = true; q('#nlView').hidden = false; Volet.labo(); q('#nlView').classList.toggle('exist', !!(cur.e && cur.e.fam === 'exist')); sel = null; ouverts = []; vt = false; brouillon = {}; COL.ferme(); tool = 'sel'; gr.clear(); from = null; trace = null; tip = ''; tabOf = {}; outs = {}; hpos = {}; passe = []; futur = []; etatD = JSON.stringify(pack(N)); sigD = sig(etatD); stopAnim(); renderBrief(); vue = null; draw(); win(); tools(); cadrer(true); msg(Object.keys(N.devs).length ? 'Clique sur un appareil pour le configurer.' : 'Commence par poser les appareils : clique dessus dans la barre, ou fais-les glisser sur le plan.'); vHaut(); }
function openEx(id) { q('#nlView').dataset.lab = id; const e = X.E.find(x => x.id === id), s = ST.ex[id] || {}; N = s.net ? unpack(s.net) : X.start(e, X.vals(e)); cur = { e }; DEF = e.f(N.v || X.vals(e)); openView(); }
function openFree(i) { q('#nlView').dataset.lab = ''; cur = { free: ST.free[i] }; DEF = null; N = unpack(ST.free[i].net); openView(); }
function reset(v) { keep('Réseau remis à zéro.'); N = X.start(cur.e, v); DEF = cur.e.f(v); trace = null; outs = {}; brouillon = {}; hpos = {}; renderBrief(); change(); cadrer(true); }

/* ---------- Consignes ---------- */
function renderBrief() {
  const B = q('#nlBrief');
  if (cur.free) {
    B.innerHTML = `<span class="eyebrow">Réseau libre</span><label class="empty" for="nlName">Nom du réseau</label><input type="text" id="nlName" maxlength="40" autocomplete="off" value="${esc(cur.free.name)}"><p>Construis le réseau que tu veux. Il est enregistré au fur et à mesure.</p><p class="empty">Astuces : la poignée ronde d'un appareil sert à tirer un câble, le clic droit ouvre ses actions, la molette zoome. L'appareil « Internet » donne trois accès (203.0.113.1, .5 et .9, en /30), un DNS public (8.8.8.8) et un site (198.51.100.10).</p><div class="actions"><button class="btn" id="nlDelNet">Supprimer ce réseau</button></div>`;
    q('#nlName').oninput = ev => { cur.free.name = ev.target.value.trim() || 'Sans nom'; store(); };
    let sure = false; q('#nlDelNet').onclick = ev => { if (!sure) { sure = true; ev.target.textContent = 'Confirmer la suppression'; return; } ST.free = ST.free.filter(f => f !== cur.free); store(); back(); }; return;
  }
  const e = cur.e, [h, ...rows] = DEF.plan;
  B.innerHTML = `<div class="bar"><span class="eyebrow">${{ lab: 'Lab par thème · ', mont: 'À monter · ', exist: 'Réseau existant · ' }[e.fam] || ''}Niveau ${e.niv} · ${e.min} min</span><span class="empty" id="nlProg"></span></div><h3 aria-level="2" style="margin:0">${typo(esc(e.t))}</h3><p>${typo(esc(DEF.ctx))}</p>${DEF.dem ? `<h4 aria-level="3">${e.fam === 'lab' ? 'Objectif' : e.fam === 'exist' ? 'Ce qu\'on te signale' : 'Ce que veut le client'}</h4><ul class="nl-dem">${DEF.dem.map(x => `<li>${typo(esc(x))}</li>`).join('')}</ul>` : ''}
<h4 aria-level="3">${DEF.tp || 'Plan d\'adressage'}</h4><div class="nl-tw"><table><tr>${h.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${typo(esc(x))}</td>`).join('')}</tr>`).join('')}</table></div>
<h4 aria-level="3">Objectifs</h4><ol class="nl-goals">${DEF.goals.map((g, i) => `<li data-i="${i}"><details><summary><span class="mk">○</span> <span>${esc(g[0])}</span></summary><p>${typo(esc(g[2]))}</p><details class="nl-sol"><summary>Voir la réponse</summary><pre>${esc(g[3])}</pre></details></details></li>`).join('')}</ol>
<p class="empty">Clique sur un objectif pour avoir un indice.</p>
<div class="nl-done" id="nlDone" hidden><b>Réseau en service ✓</b><ul>${DEF.learn.map(x => `<li>${typo(esc(x))}</li>`).join('')}</ul><div class="actions"><button class="btn" id="nlNext">Exercice suivant</button></div></div>
<div class="actions">${e.fam ? '' : '<button class="btn" id="nlNew">Refaire avec d\'autres adresses</button>'}<button class="btn" id="nlReset">Recommencer</button></div>`;
  q('#nlReset').onclick = () => reset(N.v || X.vals(e)); if (q('#nlNew')) q('#nlNew').onclick = () => reset(X.vals(e, true));
  const nx = X.E[X.E.indexOf(e) + 1]; if (nx) q('#nlNext').onclick = () => openEx(nx.id); else q('#nlNext').hidden = true;
}
function check() {
  if (!DEF) return; let n = 0; const old = stat.join(); stat = DEF.goals.map(g => { try { return !!g[1](N); } catch (e) { return false; } });
  stat.forEach((r, i) => { if (r) n++; const li = q(`.nl-goals li[data-i="${i}"]`); li.classList.toggle('ok', r); li.classList.toggle('now', !r && stat.indexOf(false) === i); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
  const all = n === stat.length, s = ST.ex[cur.e.id] = Object.assign(ST.ex[cur.e.id] || {}, { n }); q('#nlProg').textContent = `${n}/${stat.length} objectifs`; q('#nlDone').hidden = !all;
  if (all && old !== stat.join() && old) msg('Tous les objectifs sont validés. Le réseau est en service.');
  if (all) s.done = true;
  if (old !== stat.join()) { const B = q('#nlBrief'), t = all ? q('#nlDone') : q('.nl-goals li.now'); if (t && B.scrollHeight > B.clientHeight + 4) B.scrollTop += t.getBoundingClientRect().top - B.getBoundingClientRect().top - B.clientHeight / 3; }
}
function change() { trace = null; draw(); win(); check(); save(); if (hors()) cadrer(true); }

/* ---------- Messages et annulation ---------- */
function msg(t, bad, un) { const m = q('#nlMsg'); m.className = 'nl-msg' + (bad ? ' ko' : ''); m.textContent = t; if (un) { const b = document.createElement('button'); b.className = 'link'; b.textContent = 'Annuler'; b.onclick = annule; m.append(' ', b); } }
function keep(t) { msg(t, 0, 1); }
/* Historique : un pas par vraie modification (les pings et l'affichage n'en créent pas) */
const sig = t => Retour.signe(t, Retour.reseau);
let fige = false;
function histo(p) { const t = JSON.stringify(p), g = sig(t); if (fige) { fige = false; sigD = g; } else if (g !== sigD) { if (etatD) passe.push(etatD); if (passe.length > 60) passe.shift(); futur = []; sigD = g; } etatD = t; boutH(); }
function boutH() { const a = q('#nlUndo'), b = q('#nlRedo'); if (a) { a.disabled = !passe.length; b.disabled = !futur.length; } }
function remet(de, vers, t) { if (!de.length) return; vers.push(etatD); etatD = de.pop(); sigD = sig(etatD); N = unpack(JSON.parse(etatD)); DEF = cur.e ? cur.e.f(N.v || X.vals(cur.e)) : null; if (sel && !N.devs[sel]) sel = null; for (const i of [...gr]) if (!N.devs[i]) gr.delete(i); from = null; pop(); fige = true; change(); boutH(); msg(t); }
function annule() { remet(passe, futur, 'C\'est annulé.'); }
function refait() { remet(futur, passe, 'C\'est rétabli.'); }

/* ---------- Plan ---------- */
const ICON = {
  router: '<ellipse class="ic" cx="0" cy="0" rx="30" ry="20"/><path class="ln" d="M-18 0h11m-4-4l4 4l-4 4M18 0h-11m4-4l-4 4l4 4M0-15v9m-3-3l3 3l3-3M0 15v-9m-3 3l3-3l3 3"/>',
  switch: '<rect class="ic" x="-32" y="-16" width="64" height="32" rx="4"/><path class="ln" d="M-20-5h34m-5-4l5 4l-5 4M20 6h-34m5-4l-5 4l5 4"/>',
  pc: '<rect class="ic" x="-24" y="-20" width="48" height="31" rx="3"/><path class="ln" d="M0 11v8M-12 20h24"/>',
  mls: '<rect class="ic" x="-32" y="-19" width="64" height="38" rx="4"/><circle class="ln" cx="0" cy="0" r="12"/><path class="ln" d="M-27 0h12m-4-4l4 4l-4 4M27 0h-12m4-4l-4 4l4 4M0-8v16M-8 0h16"/>',
  fw: '<rect class="ic" x="-28" y="-20" width="56" height="40" rx="3"/><path class="ln" d="M-28-7h56M-28 7h56M-9-20v13M13-20v13M-18-7v14M2-7v14M20-7v14M-9 7v13M13 7v13"/>',
  ap: '<rect class="ic" x="-26" y="2" width="52" height="17" rx="5"/><path class="ln" d="M-16 11h.01M-8 11h.01M-9-4a13 13 0 0 1 18 0M-17-12a24 24 0 0 1 34 0"/>',
  net: '<path class="ic" d="M-20 18a13 13 0 0 1-3-25.500a18 18 0 0 1 34-6a14 14 0 0 1 13 31.500z"/>',
  lap: '<rect class="ic" x="-20" y="-19" width="40" height="27" rx="3"/><path class="ic" d="M-27 12h54l-4 7h-46z"/>',
  tel: '<rect class="ic" x="-12" y="-23" width="24" height="44" rx="5"/><path class="ln" d="M-3 15h6"/>',
  imp: '<path class="ic" d="M-14-6v-16h28v16"/><rect class="ic" x="-25" y="-7" width="50" height="20" rx="3"/><path class="ic" d="M-14 6h28v15h-28z"/><path class="ln" d="M-8 13h16M17-1h.01"/>',
  voip: '<rect class="ic" x="-24" y="-13" width="48" height="33" rx="4"/><path class="ic" d="M-25-13v-6a5 5 0 0 1 5-5h40a5 5 0 0 1 5 5v6h-12v-4h-26v4z"/><path class="ln" d="M4 0h.01M11 0h.01M18 0h.01M4 7h.01M11 7h.01M18 7h.01M4 14h.01M11 14h.01M18 14h.01M-16 0h11v12h-11z"/>',
  srv: '<rect class="ic" x="-16" y="-24" width="32" height="46" rx="3"/><path class="ln" d="M-9-14h18M-9-5h18M-9 13h5"/>'
};
function endUp(l, e) { if (l[4]) return false; const [a, ia, b, ib] = l, id = e ? b : a, f = e ? ib : ia, d = N.devs[id]; if (d.off) return false; if (d.kind !== 'pc') return S.ifStatus(N, id, f)[1] === 'up'; const o = e ? [a, ia] : [b, ib], od = N.devs[o[0]]; return !od.off && (od.kind === 'pc' || !od.ifs[o[1]].shut); }
function ends(l) { const p = N.pos[l[0]], r = N.pos[l[2]], dx = r.x - p.x, dy = r.y - p.y, L = Math.hypot(dx, dy) || 1, twin = N.links.filter(k => (k[0] === l[0] && k[2] === l[2]) || (k[0] === l[2] && k[2] === l[0])), t = twin.indexOf(l), o = (t - (twin.length - 1) / 2) * 16 * (l[0] === twin[0][0] ? 1 : -1), nx = -dy / L * o, ny = dx / L * o; return { x1: p.x + nx, y1: p.y + ny, x2: r.x + nx, y2: r.y + ny, ux: dx / L, uy: dy / L, L }; }
/* ---------- Vue : cadrage automatique, zoom à la molette, déplacement du fond ---------- */
let vue = null, autoV = true;
/* l'appareil montré à droite : c'est lui que le schéma met en évidence */
const vis = () => COL.ouvert && !vt ? sel : null;
function boite(m = 85) {
  const P = Object.values(N.pos), Z = N.zones || []; if (!P.length && !Z.length) return [0, 0, 1000, 480];
  const x0 = Math.min(...P.map(p => p.x - m), ...Z.map(z => z.x - 14)), y0 = Math.min(...P.map(p => p.y - 52), ...Z.map(z => z.y - 14)), x1 = Math.max(...P.map(p => p.x + m), ...Z.map(z => z.x + z.w + 14)), y1 = Math.max(...P.map(p => p.y + (p.n ? 106 : 88)), ...Z.map(z => z.y + z.h + 14)); return [x0, y0, x1, y1];
}
function cadrer(tout) {
  const svg = q('#nlSvg'), cv = q('#nlCv'); if (!N || drag) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const [x0, y0, x1, y1] = boite(); let vb, k;
  if (tout) autoV = true; if (!vue || autoV) { k = Math.min(w / (x1 - x0), h / (y1 - y0), .95); const [a0, , a1] = boite(Math.max(85, 82 * Math.min(1.7, .84 / k))); k = Math.min(k, w / (a1 - a0)); vue = { k, x: (x0 + x1 - w / k) / 2, y: (y0 + y1 - h / k) / 2 }; }
  k = vue.k; vb = [vue.x, vue.y, w / k, h / k];
  const t = vb.map(v => Math.round(v * 10) / 10).join(' '); if (svg.getAttribute('viewBox') !== t) svg.setAttribute('viewBox', t);
  svg.classList.toggle('loin', !!vue && k < .62); svg.style.setProperty('--tz', Math.max(1, Math.min(1.7, .84 / k)).toFixed(2)); const e = q('#nlZv'); if (e) e.textContent = Math.round(k * 100) + ' %'; poser();
}
const hors = () => { if (!vue) return true; const cv = q('#nlCv'), [x0, y0, x1, y1] = boite(); return x0 < vue.x - 2 || y0 < vue.y - 2 || x1 > vue.x + cv.clientWidth / vue.k + 2 || y1 > vue.y + cv.clientHeight / vue.k + 2; };
function zoom(f, ev) {
  if (!vue) return; const r = q('#nlCv').getBoundingClientRect(), cx = ev ? ev.clientX - r.left : r.width / 2, cy = ev ? ev.clientY - r.top : r.height / 2, k = Math.max(.3, Math.min(2.2, vue.k * f));
  vue = { k, x: vue.x + cx / vue.k - cx / k, y: vue.y + cy / vue.k - cy / k }; autoV = false; pop(); cadrer();
}
/* Noms de ports : chacun cherche la place libre la plus proche de sa prise, le long de son câble. Aucun ne couvre un appareil, un nom, un voyant ou un autre port ;
   celui qui n'a pas de place reste caché (il revient en zoomant). */
let LB = [], SG = [];
function poser() {
  const svg = q('#nlSvg'), tz = parseFloat(svg.style.getPropertyValue('--tz')) || 1, O = [], vus = [];
  qa('#nlSvg .dv').forEach(g => { const p = N.pos[g.dataset.id]; if (!p) return; const T = [...g.children].filter(e => e.tagName === 'text'), b = kd(N.devs[g.dataset.id]) === 'router' ? 40 : 42;
    T.forEach((e, i) => e.setAttribute('y', Math.round((b + 15 * (tz - 1) + 18 * tz * i) * 10) / 10)); O.push([p.x - 37, p.y - 28, p.x + 37, p.y + 25]);
    T.forEach(e => { const c = e.getBBox(); if (c.width) O.push([p.x + c.x, p.y + c.y + c.height * .16, p.x + c.x + c.width, p.y + c.y + c.height * .9]); }); });
  qa('#nlSvg .zn text').forEach(e => { const c = e.getBBox(); if (c.width) O.push([c.x, c.y, c.x + c.width, c.y + c.height]); });
  qa('#nlSvg circle:is(.up,.dn,.bk)').forEach(c => { const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'); O.push([x - 6, y - 6, x + 6, y + 6]); });
  const E = qa('#nlSvg text.pt'), h = 13 * tz, inter = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const dist = (x, y, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - s[0] - u * dx, y - s[1] - u * dy); };
  const coupe = (b, s) => { let a = 0, z = 1; for (const [p, d, lo, hi] of [[s[0], s[2] - s[0], b[0], b[2]], [s[1], s[3] - s[1], b[1], b[3]]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } const u = (lo - p) / d, v = (hi - p) / d; a = Math.max(a, Math.min(u, v)); z = Math.min(z, Math.max(u, v)); } return a <= z; };
  LB.map((l, n) => ({ ...l, e: E[n] })).filter(l => l.e && getComputedStyle(l.e).display !== 'none').sort((a, b) => b.act - a.act || a.L - b.L).forEach(l => {
    const w = l.e.textContent.length * 9.6 * tz, nx = -l.uy, ny = l.ux, ec = Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2 + 5; let best = null, bs = 1e9;
    for (let d = Math.min(l.r, l.L * .3) * .6; d <= l.L * .7; d += 6) for (const g of [0, 10, 20, 32]) for (const c of g ? [-1, 1] : [-1, 1, 0]) {
      const x = l.x + l.ux * d + nx * (ec + g) * c, y = l.y + l.uy * d + ny * (ec + g) * c, b = [x - w / 2 - 2, y - h / 2 - 2, x + w / 2 + 2, y + h / 2 + 2];
      let s = Math.abs(d - l.r) * .5 + g * 1.5 + (c ? (ny * c > 0 ? 3 : 0) : 14); if (d > l.L * .47) s += 40; if (s >= bs) continue;
      if (O.some(o => inter(b, o) > 0) || vus.some(o => inter(b, o) > 0)) continue;
      const mien = dist(x, y, SG[l.i]); SG.forEach((g, n) => { if (n === l.i) return; if (coupe(b, g)) s += 25; if (dist(x, y, g) < mien) s += 60; });
      if (s < bs) { bs = s; best = [x, y, b]; }
    }
    l.e.classList.toggle('sans', !best); if (best) { vus.push(best[2]); l.e.setAttribute('x', best[0].toFixed(1)); l.e.setAttribute('y', (best[1] + 5.5 * tz).toFixed(1)); }
  });
}
function draw() {
  const svg = q('#nlSvg'), foc = document.activeElement && document.activeElement.closest && document.activeElement.closest('#nlSvg .dv'), fid = foc && foc.dataset.id; let h = '', t = ''; const sel = vis();
  (N.zones || []).forEach((z, i) => { h += `<g class="zn" data-zone="${i}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="14"/><text x="${z.x + 14}" y="${z.y + 27}">${esc(z.t)}</text></g>`; });
  if (sel && N.devs[sel] && N.devs[sel].kind === 'ap') h += `<circle class="ray" cx="${N.pos[sel].x}" cy="${N.pos[sel].y}" r="${S.RAYON}"/>`;
  for (const d of Object.values(N.devs)) { const a = S.assoc(N, d); if (!a || !a.ap) continue; const p = N.pos[d.id], r = N.pos[a.ap]; h += `<line class="wl" x1="${p.x}" y1="${p.y}" x2="${r.x}" y2="${r.y}"/>`; }
  const BK = S.bloques(N); LB = []; SG = [];
  N.links.forEach((l, i) => {
    const e = ends(l), cls = (l[1].startsWith('Serial') ? 's' : need(l[0], l[2]) === 'croise' ? 'x' : '') + (l[4] ? ' cut' : ''), act = l[0] === sel || l[2] === sel; SG.push([e.x1, e.y1, e.x2, e.y2]);
    h += `<g data-link="${i}"><line class="lk ${cls}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/><line class="lkh" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>${l[4] ? `<path class="ctx" d="M${(e.x1 + e.x2) / 2 - 9} ${(e.y1 + e.y2) / 2 - 9}l18 18m0-18l-18 18"/>` : ''}</g>`;
    [0, 1].forEach(k => { const d = N.devs[l[k * 2]], f = l[k * 2 + 1], s = k ? -1 : 1, x0 = k ? e.x2 : e.x1, y0 = k ? e.y2 : e.y1, dn = e.uy * s > .45, r = Math.min(dn ? 60 + (d.nom ? 18 : 0) : 40 + 8 * Math.abs(e.ux), e.L * (dn ? .4 : .32)), x = x0 + e.ux * s * r, y = y0 + e.uy * s * r;
      h += `<circle class="${endUp(l, k) ? (BK[l[k * 2] + ':' + f] ? 'bk' : 'up') : 'dn'}" cx="${x}" cy="${y}" r="6" stroke-width="2"/>`;
      if (labels && f !== 'nic') { let a = ''; if (d.fw) a = ' ' + S.ZONE[f]; else if (d.kind !== 'pc' && d.ifs[f].ip != null) a = ' .' + (d.ifs[f].ip & 255); t += `<text class="pt${act ? ' s' : ''}" data-e="${i},${k}">${esc(sh(f) + a)}</text>`; LB.push({ i, act, x: x0, y: y0, ux: e.ux * s, uy: e.uy * s, r, L: e.L }); } });
  });
  for (const [id, d] of Object.entries(N.devs)) {
    const p = N.pos[id], k = kd(d), w = S.assoc(N, d); let sub = '';
    if (labels) sub = d.off ? 'éteint' : w && w.why ? 'pas de Wi-Fi' : d.kind === 'pc' ? (d.ip != null ? n2(d.ip) + '/' + S.plen(d.mask) : 'pas d\'adresse') : k === 'switch' && d.ifs.Vlan1.ip != null ? n2(d.ifs.Vlan1.ip) : k === 'ap' ? (d.ssids.length ? d.ssids.map(s => s.nom).join(', ').slice(0, 26) : 'aucun réseau') : ''; else if (d.off) sub = 'éteint';
    const y0 = k === 'router' ? 40 : 42;
    h += `<g class="dv${id === (from ? from.id : sel) ? ' sel' : ''}${gr.has(id) ? ' grp' : ''}${d.off ? ' off' : ''}" data-id="${id}" tabindex="0" role="button" aria-label="${esc(`${KIND[k]} ${id}${d.nom ? ' (' + d.nom + ')' : ''}${sub ? ', ' + sub : ''}${gr.has(id) ? ', sélectionné' : ''}`)}" transform="translate(${p.x} ${p.y})"><rect class="hal" x="-46" y="-34" width="92" height="${d.nom ? 120 : 102}" rx="10"/>${ICON[k]}<text y="${y0}">${esc(id)}</text>${locked(id) ? '<use href="#i-lock" class="lkx" x="26" y="-36" width="22" height="22"/>' : ''}${d.nom ? `<text class="nm" y="${y0 + 18}">${esc(d.nom)}</text>` : ''}${sub ? `<text class="ad" y="${y0 + (d.nom ? 36 : 18)}">${esc(sub)}</text>` : ''}${k === 'tel' ? '' : '<g class="hd" transform="translate(40 -26)"><circle r="17" class="hdz"/><circle r="9"/><path d="M-4 0h8M0-4v8"/></g>'}</g>`;
  }
  if (!Object.keys(N.devs).length) h += '<text class="emp" x="500" y="240">Le plan est vide. Pose ton premier appareil.</text>';
  svg.innerHTML = h + t; poser(); svg.classList.toggle('del', tool === 'del'); svg.classList.toggle('tz', tool === 'zone'); if (fid) { const g = svg.querySelector(`.dv[data-id="${fid}"]`); if (g) g.focus({ preventScroll: true }); }
}
const I2 = { undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', zone: '<rect x="3.500" y="5" width="17" height="14" rx="2.500" stroke-dasharray="3.500 2.800"/>', eti: '<path d="M4 7h16M4 12h10M4 17h13"/>' };
const ic2 = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I2[k]}</svg>`;
function tools() {
  const G = [['Réseau', ['router', 'switch', 'mls', 'fw', 'ap', 'net']], ['Postes', ['pc', 'lap', 'tel', 'srv', 'imp', 'voip']]];
  q('#nlAdd').innerHTML = G.map(([g, l]) => `<span class="nl-pg" role="group" aria-label="${g}">${l.map(k => `<button class="add" data-k="${k}" title="Poser : ${KIND[k]}"><svg viewBox="-36 -28 72 54" aria-hidden="true">${ICON[k]}</svg><span>${COURT[k] || KIND[k]}</span></button>`).join('')}</span>`).join('');
  const T = (k, i, t) => `<button class="chip" data-t="${k}" aria-pressed="${k === tool}" title="${t.replace(/<[^>]+>/g, '')}">${i}<span>${t.replace(/<[^>]+>/g, '')}</span></button>`;
  q('#nlTool').innerHTML = T('sel', svgI('cursor'), 'Sélection') + T('auto', '<svg class="cbl droit" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h24"/></svg>', 'Câble')
    + `<select id="nlCt" class="nl-sel" aria-label="Type de câble">${Object.entries(CAB).map(([k, t]) => `<option value="${k}">${k === 'auto' ? 'Auto' : t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select>`
    + T('ping', svgI('send'), 'Tester') + `<select id="nlPro" class="nl-sel" aria-label="Que veux-tu envoyer ?">${TESTS.map((x, i) => `<option value="${i}">${x[2]}</option>`).join('')}</select>` + T('zone', ic2('zone'), '<span>Zone</span>') + T('del', svgI('trash'), '<span>Supprimer</span>');
  q('#nlHist').innerHTML = `<button class="tb" id="nlUndo" title="Annuler (Ctrl+Z)" aria-label="Annuler">${ic2('undo')}</button><button class="tb" id="nlRedo" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">${ic2('redo')}</button><button class="chip" id="nlLab" aria-pressed="${labels}" title="Ports et adresses sur le plan">${ic2('eti')}<span>Étiquettes</span></button>`;
  q('#nlZoom').innerHTML = `<button class="tb" data-z="0.8" aria-label="Réduire">−</button><span id="nlZv"></span><button class="tb" data-z="1.25" aria-label="Agrandir">+</button><button class="btn mini" id="nlFit" title="Montrer tout le réseau">Ajuster</button>`;
  q('#nlUndo').onclick = annule; q('#nlRedo').onclick = refait; q('#nlLab').onclick = () => { labels = !labels; q('#nlLab').setAttribute('aria-pressed', labels); draw(); };
  qa('#nlZoom [data-z]').forEach(b => b.onclick = () => zoom(+b.dataset.z)); q('#nlFit').onclick = () => cadrer(true); boutH();
  qa('#nlTool .chip').forEach(b => b.onclick = () => setTool(b.dataset.t === 'auto' ? q('#nlCt').value : b.dataset.t));
  q('#nlCt').onchange = e => setTool(e.target.value); q('#nlPro').onchange = e => { proto = +e.target.value; setTool('ping'); }; q('#nlPro').value = proto = 0;
  qa('#nlAdd .add').forEach(b => {
    let st = null, g = null;
    b.onpointerdown = ev => { st = [ev.clientX, ev.clientY]; b.setPointerCapture(ev.pointerId); };
    b.onpointermove = ev => { if (!st || Math.hypot(ev.clientX - st[0], ev.clientY - st[1]) < 8) return; if (!g) { g = document.createElement('div'); g.className = 'nl-ghost'; g.textContent = KIND[b.dataset.k]; document.body.appendChild(g); } g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px'; };
    b.onpointerup = ev => { if (!g) { st = null; return; } g.remove(); g = null; st = null; b.dataset.skip = 1; setTimeout(() => delete b.dataset.skip, 50); const r = q('#nlCv').getBoundingClientRect(); if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) addDev(b.dataset.k, pt(ev)); };
    b.onpointercancel = () => { if (g) g.remove(); g = null; st = null; };
    b.onclick = () => { if (!b.dataset.skip) addDev(b.dataset.k); };
  });
}
const HELP = { sel: 'Clique sur un appareil pour le configurer, fais-le glisser pour le déplacer. Sa poignée ronde tire un câble, le clic droit montre ses actions. Ctrl+clic en choisit plusieurs.', auto: 'Câble automatique : clique sur le premier appareil. Le type de câble et les ports sont choisis pour toi.', zone: 'Trace un rectangle sur le plan : bureau, étage, agence…', droit: 'Câble droit : clique sur le premier appareil.', croise: 'Câble croisé : clique sur le premier appareil.', serie: 'Câble série (entre routeurs) : clique d\'abord sur le côté DCE, celui qui donne l\'horloge.', ping: 'Clique sur l\'appareil qui envoie le ping.', del: 'Clique sur un appareil ou un câble pour le supprimer.' };
function setTool(t) { tool = t; from = null; if (t !== 'sel') gr.clear(); pop(); const c = CAB[t] ? 'auto' : t; qa('#nlTool .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === c)); if (CAB[t]) q('#nlCt').value = t; msg(HELP[t]); draw(); }
function pt(ev) { const s = q('#nlSvg'), p = s.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const r = p.matrixTransform(s.getScreenCTM().inverse()); return { x: Math.max(50, Math.min(W - 50, Math.round(r.x))), y: Math.max(38, Math.min(H - 62, Math.round(r.y))) }; }
function freeSpot(k) {
  const Y = INFRA.includes(k) ? (['switch', 'mls', 'ap'].includes(k) ? [225, 70, 320] : [70, 225, 320]) : [395, 300, 150], P = Object.values(N.pos); let best = null, bd = -1;
  for (const [ys, xs] of [[Y, [200, 500, 800, 350, 650, 90, 910]], [[540, 680, ...Y], [200, 500, 800, 350, 650, 1100, 1300]]]) for (const y of ys) for (const x of xs) { const d = Math.min(999, ...P.map(p => Math.hypot(p.x - x, (p.y - y) * 1.2))); if (d > 125) return { x, y }; if (d > bd) { bd = d; best = { x, y }; } } return best;
}
const neuf = k => { let i = 1; while (N.devs[PRE[k] + i]) i++; return PRE[k] + i; };
const DIT = { router: ' Ses interfaces sont éteintes au départ, comme sur un vrai routeur.', mls: ' Pour qu\'il route entre les VLAN : ip routing, puis une interface vlan par réseau.', fw: ' Trois zones : WAN (Internet), LAN et DMZ. Tout ce qui n\'est pas autorisé est bloqué.', ap: ' Branche-la sur un switch, puis crée un réseau Wi-Fi.', net: ' Relie-y ton routeur ou ton pare-feu.', lap: ' Relie-le au Wi-Fi (onglet « Wi-Fi ») ou avec un câble.', tel: ' Il se connecte seulement en Wi-Fi.', voip: ' Branche-le sur un switch ; un PC peut se brancher derrière lui.' };
function addDev(k, p) { if (Object.keys(N.devs).length >= 40) return msg('40 appareils au maximum sur un plan.', 1); const id = neuf(k); N.devs[id] = X.mk(id, k); N.pos[id] = p || freeSpot(k); delete outs[id]; if (tool !== 'sel') setTool('sel'); change(); msg(`${id} est posé. Clique dessus pour l'ouvrir.` + (DIT[k] || '')); }
/* ---------- Copier, coller, dupliquer : un ou plusieurs appareils, avec les câbles qui les relient entre eux ---------- */
function prend(ids) { ids = ids.filter(i => N.devs[i] && !locked(i)); if (!ids.length) return null; const devs = {}, pos = {}; for (const i of ids) { devs[i] = N.devs[i]; pos[i] = Object.assign({}, N.pos[i]); } const links = N.links.filter(l => devs[l[0]] && devs[l[2]]); return { ids, pos, k: Object.fromEntries(ids.map(i => [i, kd(N.devs[i])])), devs: pack({ devs }).devs, links: JSON.parse(JSON.stringify(links)) }; }
function pose(c, dx, dy) {
  if (Object.keys(N.devs).length + c.ids.length > 40) return msg('40 appareils au maximum sur un plan.', 1); const nv = {};
  for (const i of c.ids) { const n = neuf(c.k[i]), x = JSON.parse(JSON.stringify(c.devs[i])), p = c.pos[i]; nv[i] = n; x.id = n; x.leases = []; x.startup = null; if (x.kind === 'pc') { x.mac = S.macOf(n + ':nic'); x.ip = null; x.dhcpSrv = null; } N.devs[n] = unpack({ devs: { [n]: x }, links: [] }).devs[n]; N.pos[n] = { x: Math.round(borneX(p.x + dx)), y: Math.round(borneY(p.y + dy)) }; delete outs[n]; }
  for (const l of c.links) { const m = l.slice(); m[0] = nv[l[0]]; m[2] = nv[l[2]]; N.links.push(m); }
  gr.clear(); const L = Object.values(nv); if (L.length > 1) L.forEach(i => gr.add(i)); change(); return L;
}
function copie(id) { const c = prend([id]), L = c && pose(c, 130, 30); if (L) msg(`${L[0]} est une copie de ${id}.` + (N.devs[L[0]].kind === 'pc' ? ' Donne-lui sa propre adresse.' : ' Pense à changer son nom et ses adresses.')); }
const nb = n => `${n} appareil${n > 1 ? 's' : ''}`, RAPPEL = ' Donne-leur leurs propres noms et adresses.';
function copieG(ids) { const c = prend(ids); if (!c) return msg('Rien à copier : cet appareil appartient au fournisseur d\'accès.', 1); clip = c; msg(`${nb(c.ids.length)} copié${c.ids.length > 1 ? 's' : ''}. Ctrl+V pour coller.`); }
function colleG(p) { if (!clip) return msg('Rien à coller : choisis des appareils, puis Ctrl+C.', 1); let dx = 60, dy = 50; if (p) { const P = Object.values(clip.pos); dx = p.x - (Math.min(...P.map(q => q.x)) + Math.max(...P.map(q => q.x))) / 2; dy = p.y - (Math.min(...P.map(q => q.y)) + Math.max(...P.map(q => q.y))) / 2; } const L = pose(clip, dx, dy); if (L) { msg(`${nb(L.length)} collé${L.length > 1 ? 's' : ''}.` + RAPPEL); foc(L[0]); } }
function duplique(ids) { const c = prend(ids), L = c && pose(c, 60, 50); if (L) { msg(`${nb(L.length)} de plus.` + RAPPEL); foc(L[0]); } }
function toutSel() { setTool('sel'); gr = new Set(Object.keys(N.devs)); draw(); msg(gr.size ? `${nb(gr.size)} dans la sélection.` : 'Le plan est vide.'); }
function bascule(id) { gr.has(id) ? gr.delete(id) : gr.add(id); draw(); foc(id); msg(gr.size ? `${nb(gr.size)} dans la sélection. Glisse, copie ou supprime : tout suit.` : HELP.sel); }
/* Le clavier suit la sélection : l'appareil prend le focus, à la place du terminal */
const foc = id => { const g = svg.querySelector(`.dv[data-id="${id}"]`); if (g) g.focus({ preventScroll: true }); };
function courant(id) { const d = N.devs[id]; d.off = !d.off; if (!d.off) delete d.off; change(); msg(d.off ? `${id} est éteint : plus rien ne passe par lui.` : `${id} est rallumé.`); }
function coupe(i) { const l = N.links[i]; if (l[4]) l.length = 4; else l[4] = 1; change(); msg(l[4] ? `Câble ${l[0]}–${l[2]} coupé : tu simules une panne.` : `Câble ${l[0]}–${l[2]} rétabli.`); }
function delDev(id) { pop(); if (locked(id)) return msg(`${id} appartient au fournisseur d'accès : tu ne peux pas le supprimer.`, 1); ote(id); change(); keep(`${id} et ses câbles sont supprimés.`); }
function delG() { pop(); const L = [...gr].filter(i => !locked(i)); if (!L.length) return msg('Ces appareils appartiennent au fournisseur d\'accès : tu ne peux pas les supprimer.', 1); L.forEach(ote); gr.clear(); change(); keep(`${nb(L.length)} supprimé${L.length > 1 ? 's' : ''}, avec leurs câbles.`); }
function ote(id) { N.links = N.links.filter(l => l[0] !== id && l[2] !== id); for (const d of Object.values(N.devs)) { if (d.leases) d.leases = d.leases.filter(l => l.mac !== N.devs[id].mac); if (d.remote === id) d.remote = null; } delete N.devs[id]; delete N.pos[id]; delete outs[id]; gr.delete(id); if (sel === id) sel = null; }
function delLink(i) { const l = N.links[i]; if (!l) return; if (locked(l[0]) && locked(l[2])) return msg('Ce câble appartient au fournisseur d\'accès.', 1); keep(`Câble ${l[0]}–${l[2]} supprimé.`); N.links.splice(i, 1); change(); }

/* ---------- Câblage ---------- */
const need = (a, b) => { const A = N.devs[a], B = N.devs[b]; if ((A.role === 'voip') !== (B.role === 'voip') && A.kind === 'pc' && B.kind === 'pc') return 'droit'; return (A.kind === 'switch') !== (B.kind === 'switch') ? 'droit' : 'croise'; };
const used = (id, f) => !!S.linkPeer(N, id, f, true);
function ports(id) { const d = N.devs[id], k = kd(d); if (d.kind === 'pc') return tool === 'serie' || k === 'tel' ? [] : k === 'voip' ? ['nic', 'pc'] : ['nic']; return Object.keys(d.ifs).filter(n => !/^Vlan|^Loop|\./.test(n) && (n.startsWith('Serial') === (tool === 'serie')) && !(locked(id) && d.ifs[n].ip == null)); }
/* Port choisi tout seul : postes sur les ports Fa, liaisons entre équipements sur les ports Gi, zones du pare-feu selon ce qu'on y branche */
function autoPort(id, autre) {
  const d = N.devs[id], k = kd(d), o = kd(N.devs[autre]), L = (d.kind === 'pc' ? (k === 'tel' ? [] : k === 'voip' ? (INFRA.includes(o) ? ['nic', 'pc'] : ['pc', 'nic']) : ['nic']) : Object.keys(d.ifs).filter(n => !/^Vlan|^Loop|^Serial|\./.test(n) && !(locked(id) && d.ifs[n].ip == null))).filter(f => !used(id, f));
  if (d.kind === 'switch') { const g = L.filter(f => /^Gig/.test(f)), a = L.filter(f => !/^Gig/.test(f)); return (INFRA.includes(o) && o !== 'ap' ? [...g, ...a.reverse()] : [...a, ...g])[0]; }
  if (d.fw && o !== 'net' && o !== 'router') return L.filter(f => S.ZONE[f] !== 'WAN')[0]; return L[0];
}
function relie(a, b) {
  from = null; if (a === b) { draw(); return msg('Choisis deux appareils différents.'); } const fa = autoPort(a, b), fb = autoPort(b, a), ko = !fa ? a : !fb ? b : null;
  if (ko) { draw(); return msg(kd(N.devs[ko]) === 'tel' ? `${ko} n'a pas de prise réseau : il se connecte en Wi-Fi.` : `${ko} n'a plus de port libre.`, 1); }
  N.links.push([a, fa, b, fb]); change(); const l = N.links[N.links.length - 1], ok = endUp(l, 0) && endUp(l, 1), nm = (i, f) => i + (f === 'nic' ? '' : ' (' + sh(f) + ')');
  msg(`Câble ${CAB[need(a, b)]} branché : ${nm(a, fa)} ↔ ${nm(b, fb)}. ` + (ok ? 'Les voyants sont verts.' : 'Voyant rouge : une interface est encore éteinte (no shutdown).'));
}
function cable(id) {
  if (from && from.id === id) { from = null; draw(); return msg('Choisis deux appareils différents. ' + HELP[tool]); }
  if (tool === 'auto') { if (from) return relie(from.id, id); if (!ports(id).some(f => !used(id, f))) return msg(kd(N.devs[id]) === 'tel' ? `${id} n'a pas de prise réseau : il se connecte en Wi-Fi.` : `${id} n'a plus de port libre.`, 1); from = { id }; draw(); return msg(`${id} : clique maintenant sur le deuxième appareil.`); }
  if (from && tool !== 'serie' && need(from.id, id) !== tool) { const a = KIND[kd(N.devs[from.id])], b = KIND[kd(N.devs[id])], w = CAB[need(from.id, id)]; from = null; draw(); return msg(`Entre ${a} et ${b}, il faut un câble ${w}. Règle : droit entre un switch et un autre type d'appareil, croisé dans les autres cas. (Les appareils récents s'adaptent souvent tout seuls, c'est l'auto-MDIX.)`, 1); }
  const P = ports(id), free = P.filter(f => !used(id, f));
  if (!P.length) return msg(kd(N.devs[id]) === 'tel' ? `${id} n'a pas de prise réseau : il se connecte en Wi-Fi.` : tool === 'serie' ? `${id} n'a pas de port série : ce câble relie deux routeurs.` : `${id} n'a pas de port pour ce câble.`, 1);
  if (!free.length) return msg(`${id} n'a plus de port libre.`, 1);
  if (P.length === 1) return plug(id, P[0]);
  pop(id, `<b>Port de ${esc(id)}</b><div class="pp">${P.map(f => `<button class="btn" data-f="${f}"${used(id, f) ? ' disabled title="Déjà utilisé"' : ''}>${esc(sh(f))}</button>`).join('')}</div>`);
  qa('#nlPop [data-f]').forEach(b => b.onclick = () => plug(id, b.dataset.f)); const b = q('#nlPop [data-f]:not([disabled])'); if (b) b.focus({ preventScroll: true });
}
function plug(id, f) { pop(); if (!from) { from = { id, f }; draw(); return msg(`${id}${f === 'nic' ? '' : ' (' + sh(f) + ')'} : clique maintenant sur le deuxième appareil.`); } const a = from; from = null; N.links.push([a.id, a.f, id, f]); change(); const l = N.links[N.links.length - 1], ok = endUp(l, 0) && endUp(l, 1); msg(`Câble branché : ${a.id} ↔ ${id}. ` + (ok ? 'Les voyants sont verts.' : tool === 'serie' ? 'Pour allumer la liaison : no shutdown des deux côtés, et clock rate 64000 côté DCE (' + a.id + ').' : 'Voyant rouge : une interface de routeur est encore éteinte (no shutdown).')); }
function popXY(x, y, html) { const p = q('#nlPop'), r = q('#nlCv').getBoundingClientRect(); p.innerHTML = html; p.hidden = false; const mx = Math.max(r.width, q('#nlCv').scrollWidth); p.style.left = Math.max(4, Math.min(mx - p.offsetWidth - 4, x)) + 'px'; p.style.top = Math.max(4, Math.min(r.height - p.offsetHeight - 4, y)) + 'px'; }
function pop(id, html) { const p = q('#nlPop'); if (!id) { p.hidden = true; p.classList.remove('menu'); return; } p.classList.remove('menu'); const s = q('#nlSvg'), m = s.getScreenCTM(), r = q('#nlCv').getBoundingClientRect(), x = N.pos[id].x * m.a + m.e - r.left + q('#nlCv').scrollLeft, y = N.pos[id].y * m.d + m.f - r.top; popXY(x + (x > r.width / 2 ? -320 : 44), y - 60, html); }
const saisie = (t, v, f) => { const p = q('#nlPop'); p.classList.remove('menu'); p.innerHTML = `<form class="nl-nm"><label>${t}<input type="text" maxlength="24" autocomplete="off" value="${esc(v)}"></label><button class="btn" type="submit">Valider</button></form>`; p.hidden = false; const cv = q('#nlCv'); p.style.top = Math.max(4, Math.min(cv.clientHeight - p.offsetHeight - 6, parseFloat(p.style.top) || 4)) + 'px'; p.style.left = Math.max(4, Math.min(Math.max(cv.clientWidth, cv.scrollWidth) - p.offsetWidth - 6, parseFloat(p.style.left) || 4)) + 'px'; const i = p.querySelector('input'); i.focus({ preventScroll: true }); i.select(); p.querySelector('form').onsubmit = e => { e.preventDefault(); pop(); f(i.value.trim()); }; };
/* Menu d'un appareil, d'un câble ou d'une zone. L : [texte, fonction] */
function menu(ev, t, L) { const r = q('#nlCv').getBoundingClientRect(), p = q('#nlPop'); p.classList.add('menu'); popXY(ev.clientX - r.left + q('#nlCv').scrollLeft + 4, ev.clientY - r.top + 4, `<b>${esc(t)}</b>${L.map((x, i) => `<button class="nl-mi" data-i="${i}">${esc(x[0])}</button>`).join('')}`); qa('#nlPop [data-i]').forEach(b => b.onclick = () => { const g = L[+b.dataset.i]; if (!g[2]) pop(); else p.classList.remove('menu'); g[1](); }); const f = p.querySelector('.nl-mi'); if (f) f.focus({ preventScroll: true }); }
/* Clic droit sur une sélection, puis sur le fond du plan */
function menuGr(ev) { const L = [...gr]; menu(ev, nb(L.length), [['Copier', () => copieG(L)], ['Dupliquer', () => duplique(L)], ['Supprimer', delG], ['Ne plus sélectionner', () => { gr.clear(); draw(); }]]); }
function menuFond(ev) {
  const p = pt(ev), L = ['pc', 'switch', 'router'].map(k => [`Poser un ${KIND[k] === 'PC' ? 'PC' : KIND[k].toLowerCase()} ici`, () => addDev(k, p)]);
  if (clip) L.unshift([`Coller ${nb(clip.ids.length)} ici`, () => colleG(p)]); if (Object.keys(N.devs).length) L.push(['Tout sélectionner', toutSel], ['Voir tout le réseau', () => cadrer(true)]);
  if (passe.length) L.push(['Annuler', annule]); if (futur.length) L.push(['Rétablir', refait]); menu(ev, 'Plan', L);
}
function menuDev(ev, id) {
  if (gr.size > 1 && gr.has(id)) return menuGr(ev);
  const d = N.devs[id], k = kd(d), v = locked(id), L = [['Ouvrir', () => { if (tool !== 'sel') setTool('sel'); act(id); }]];
  if (k !== 'tel') L.push(['Tirer un câble', () => { setTool('auto'); cable(id); }]); if (addrs(id).length && k !== 'net') L.push(['Tester depuis ici', () => { setTool('ping'); pingClick(id); }]);
  L.push(['Donner un nom', () => saisie(`Nom affiché pour ${esc(id)}`, d.nom || '', t => { if (t) d.nom = t; else delete d.nom; change(); }), 1]);
  if (!v) L.push([d.off ? 'Allumer' : 'Éteindre', () => courant(id)], ['Dupliquer', () => copie(id)], ['Copier', () => copieG([id])], ['Supprimer', () => delDev(id)]); menu(ev, id + ' · ' + KIND[k], L);
}
function menuLien(ev, i) { const l = N.links[i], nm = k => l[k * 2] + (l[k * 2 + 1] === 'nic' ? '' : ' ' + sh(l[k * 2 + 1])); menu(ev, nm(0) + ' ↔ ' + nm(1), [[l[4] ? 'Rétablir le câble' : 'Couper le câble (panne)', () => coupe(i)], ['Supprimer le câble', () => delLink(i)]]); }
function menuZone(ev, i) { const z = N.zones[i]; menu(ev, 'Zone ' + z.t, [['Renommer', () => saisie('Nom de la zone', z.t, t => { z.t = t || 'Zone'; change(); }), 1], ['Supprimer la zone', () => { N.zones.splice(i, 1); change(); keep('Zone supprimée.'); }]]); }

/* ---------- Ping et trajet ---------- */
const addrs = id => { const d = N.devs[id]; return d.kind === 'pc' ? (d.ip != null ? [['', d.ip]] : []) : kd(d) === 'net' ? [['Site www.exemple.com', S.ip2n('198.51.100.10')], ['DNS public', S.ip2n('8.8.8.8')], ...['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2'].map(f => [sh(f), d.ifs[f].ip])] : Object.entries(d.ifs).filter(([, i]) => i.ip != null).map(([n, i]) => [sh(n), i.ip]); };
function pingClick(id) {
  if (!from) { if (kd(N.devs[id]) === 'net') return msg('Lance le test depuis un appareil de ton réseau : Internet ne fait que répondre.', 1); if (!addrs(id).length) return msg(`${id} n'a pas encore d'adresse IP : il ne peut rien envoyer.`, 1); from = { id }; draw(); return msg(`${id} envoie. Clique sur le destinataire.`); }
  if (from.id === id) return msg('Clique sur un autre appareil que l\'expéditeur.', 1);
  const A = addrs(id); if (!A.length) { from = null; draw(); return msg(`${id} n'a pas encore d'adresse IP : on ne peut pas l'atteindre.`, 1); }
  if (A.length === 1) return go(from.id, A[0][1], id);
  const a = from.id; pop(id, `<b>Quelle adresse de ${esc(id)} ?</b>${A.map(([n, x]) => `<button class="btn" data-a="${x}">${esc(n)} · ${n2(x)}</button>`).join('')}`); qa('#nlPop [data-a]').forEach(b => b.onclick = () => go(a, +b.dataset.a, id));
}
const WHO = (key) => { const [d, f] = key.split(':'); return f === 'nic' ? '' : /^v\d/.test(f) ? 'Vlan' + f.slice(1) : sh(f); };
function macAt(id, key) { const d = N.devs[id]; return d.kind === 'pc' ? d.mac : S.macOf(id + ':' + (/:v\d/.test(key) ? 'Vlan' + key.split(':v')[1] : key.split(':')[1])); }
function why(r, a, dst) {
  const back = r.aller && r.why !== 'svc', w = back ? r.bwhy : r.why, at = back ? r.bat : r.at, st = back ? r.bstop : r.stop, d = N.devs[at], pre = back ? 'L\'aller fonctionne, mais la réponse ne revient pas. ' : '', tgt = back ? 'l\'expéditeur' : n2(dst);
  if (w === 'svc') return `${at} reçoit bien la demande, mais aucun service n'écoute sur ce port. Vérifie les services de ${at}.`;
  if (w === 'fw') return pre + `Le pare-feu ${at} bloque ce paquet : aucune règle ne l'autorise à l'entrée de sa zone. Ouvre ses règles et lis-les dans l'ordre.`;
  if (w === 'l2') return pre + `Le paquet arrive sur ${at}, qui ne route pas : ${d.kind === 'switch' ? 'sur un switch de couche 3, il faut « ip routing »' : 'cette adresse ne peut pas servir de passerelle'}.`;
  if (d.off) return pre + `${at} est éteint.`;
  if (w === 'arp') { const x = S.assoc(N, d); if (x && x.why) return pre + wifiWhy(d, x); }
  if (w === 'noroute' || w === 'drop') { if (d.kind === 'pc') return pre + `${at} doit joindre un autre réseau, mais n'a pas de passerelle.`; if (d.kind === 'switch' && !d.iprt) return pre + `${at} n'a pas de passerelle (ip default-gateway) pour répondre à un autre réseau.`; return pre + `${at} n'a pas de route vers le réseau de ${tgt} : il jette le paquet. Regarde « show ip route » sur ${at}.`; }
  if (w === 'acl') return pre + `Une liste de contrôle d'accès (ACL) de ${at} bloque ce paquet.`;
  if (w === 'nat') return pre + `Le NAT de ${at} ne peut pas traduire cette adresse : vérifie l'ACL et la règle « ip nat inside source ».`;
  if (w === 'loop') return pre + 'Le paquet tourne en rond entre les routeurs : deux routes se renvoient la balle.';
  if (w === 'arp' && st) {
    const T = Object.values(N.devs).find(x => x.id !== at && (x.kind === 'pc' ? x.ip === st.target : Object.values(x.ifs).some(i => i.ip === st.target))), t = n2(st.target);
    const gw = d.kind === 'pc' && st.target === d.gw ? `sa passerelle ${t}` : t;
    if (!T) return pre + `${at} cherche ${gw}, mais aucun appareil n'a cette adresse.`;
    if (d.off || T.off) return pre + `${T.off ? T.id : at} est éteint.`; for (const x of [d, T]) { const w = S.assoc(N, x); if (w && w.why) return pre + wifiWhy(x, w); }
    const Lk = S.LK(N); if (!Lk.some(l => l[0] === at || l[2] === at)) return pre + `${at} n'est branché à rien.`; if (!Lk.some(l => l[0] === T.id || l[2] === T.id)) return pre + `${T.id} (${t}) n'est branché à rien.`;
    if (T.kind !== 'pc') { const e = Object.entries(T.ifs).find(([, i]) => i.ip === st.target), s = S.ifStatus(N, T.id, e[0]); if (s[1] !== 'up') return pre + `${T.id} a bien l'adresse ${t}, mais son interface ${sh(e[0])} est ${T.ifs[e[0]].shut ? 'éteinte (no shutdown)' : '« down » : vérifie le câble et l\'autre extrémité'}.`; }
    return pre + `${at} cherche ${gw}, qui est sur ${T.id}, mais ils ne sont pas dans le même réseau de niveau 2. Vérifie les câbles, les VLAN des ports et les trunks.`;
  }
  return pre + 'Le paquet s\'est perdu en route.';
}
function story(L, dst, ret) {
  return L.map(s => { const f = N.devs[s.from], t = N.devs[s.to], direct = s.nh === s.dst, i = WHO(s.fk); return { seg: s, html: `<b>${ret ? 'Retour' : 'Aller'} : ${esc(s.from)} → ${esc(s.to)}</b>. ${direct ? `${esc(n2(s.dst))} est dans un réseau branché sur ${esc(s.from)} : envoi direct.` : f.kind === 'pc' ? `${esc(n2(s.dst))} est dans un autre réseau : ${esc(s.from)} envoie à sa passerelle ${n2(s.nh)}.` : `La table de routage de ${esc(s.from)} indique le prochain saut ${n2(s.nh)}.`}${i ? ` Sortie par ${esc(i)}.` : ''}<br><code>IP ${s.src != null ? n2(s.src) : '?'} → ${n2(s.dst)} · MAC ${macAt(s.from, s.fk)} → ${macAt(s.to, s.tk)}</code>` }; });
}
const wifiWhy = (d, w) => ({ aucun: `${d.id} n'est relié à aucun réseau : choisis un Wi-Fi ou branche un câble.`, ssid: `${d.id} cherche le Wi-Fi « ${d.wifi.ssid} », mais aucune borne allumée ne le diffuse.`, loin: `${d.id} est trop loin de la borne qui diffuse « ${d.wifi.ssid} » : rapproche-le.`, cle: `La clé Wi-Fi enregistrée sur ${d.id} n'est pas la bonne.` }[w.why]);
function go(a, dst, bId) {
  pop(); from = null; const te = TESTS[proto], o = te[1] ? { proto: te[0], dport: te[1] } : {}; if (N.devs[a].kind === 'pc') S.exec(N, a, te[1] ? `tnc ${n2(dst)} -port ${te[1]}` : 'ping ' + n2(dst)); const r = S.ping(N, a, dst, Object.assign({ record: true }, o));
  const F = story(r.trace, dst), B = r.aller && r.at !== a ? story(r.btrace, dst, true) : [];
  trace = { a, b: bId, dst, ok: r.ok, steps: [...F, ...B], why: r.ok ? '' : why(r, a, dst), nom: te[1] ? 'Test ' + te[2] : '' }; vt = true; COL.ouvre(); draw(); win(); check(); save();
  const res = () => msg(r.ok ? (te[1] ? `Réussi : ${bId} répond à ${a} (${te[2]}).` : `Réussi : ${a} et ${bId} communiquent (${n2(dst)}).`) + (DEF && stat.every(Boolean) ? ' Tous les objectifs sont validés.' : '') : 'Échec : ' + trace.why, !r.ok); play(trace, res);
}
function stopAnim() { joue++; cancelAnimationFrame(anim); anim = 0; const e = q('#nlSvg .env'); if (e) e.remove(); }
function play(tr, fin) {
  stopAnim(); const moi = joue; let over = false; const end = () => { if (over || trace !== tr || joue !== moi) return; over = true; clearTimeout(late); fin(); }; let late = 0; const legs = []; let last = tr.a; for (const s of tr.steps) for (const [i, x, y] of S.l2path(N, s.seg.fk, s.seg.tk)) { legs.push([x, y, i]); last = y; }
  if (!legs.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
  msg('Le paquet circule…'); const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'env'); g.innerHTML = '<rect x="-15" y="-10" width="30" height="20" rx="2"/><path d="M-13-8L0 3L13-8"/>'; q('#nlSvg').appendChild(g);
  const D = Math.max(260, Math.min(600, 5000 / legs.length)); const t0 = performance.now(); late = setTimeout(() => { if (tr.ok) g.remove(); end(); }, D * legs.length + 1500);
  const f = now => { const T = trace === tr ? Math.max(0, now - t0) / D : 1e9, k = Math.floor(T); if (T > 1e8 || !g.isConnected) { g.remove(); return; }
    if (k >= legs.length) { const p = N.pos[last]; if (!tr.ok) { g.classList.add('ko'); g.setAttribute('transform', `translate(${p.x} ${p.y - 34})`); } else g.remove(); return end(); }
    const [x, y] = legs[k], p = N.pos[x], r = N.pos[y], u = T - k; if (p && r) g.setAttribute('transform', `translate(${p.x + (r.x - p.x) * u} ${p.y + (r.y - p.y) * u})`); anim = requestAnimationFrame(f); };
  anim = requestAnimationFrame(f);
}

/* ---------- Fenêtre de l'appareil ---------- */
const welcome = d => d.kind === 'pc' ? 'Microsoft Windows\n\nTape « help » pour voir les commandes de ce poste.\n\n' : `${d.kind === 'router' ? 'Routeur Cisco 2911' : S.isL3(d) ? 'Switch de couche 3 Cisco 3560' : 'Switch Cisco 2960'}. Tape « enable » pour commencer, « ? » pour l'aide.\n\n`;
function win() {
  const Z = q('#nlWin'); ouverts = ouverts.filter(id => N.devs[id]); if (sel && !N.devs[sel]) sel = null; if (!trace) vt = false;
  if (sel && !ouverts.includes(sel)) ouverts.push(sel); if (!sel && ouverts.length) sel = ouverts[ouverts.length - 1];
  onglets(); if (!COL.ouvert) return;
  if (vt) {
    Z.innerHTML = `<div class="bar"><b>${trace.nom || 'Trajet du ping'} : ${esc(trace.a)} → ${esc(trace.b)} (${n2(trace.dst)})</b><span class="nl-act"><button class="btn mini" id="nlAgain">Revoir</button></span></div>${trace.ok ? '' : `<div class="nl-tip"><b>Pourquoi ça échoue.</b> ${esc(trace.why)}</div>`}${trace.steps.length ? `<ol class="nl-path">${trace.steps.map(s => `<li>${s.html}</li>`).join('')}</ol><p class="empty" style="margin:0">L'adresse IP reste la même d'un bout à l'autre (sauf avec le NAT). Les adresses MAC changent à chaque saut.</p>` : ''}`;
    const t = trace; q('#nlAgain').onclick = () => play(t, () => msg(t.ok ? 'Réussi.' : 'Échec : ' + t.why, !t.ok)); return;
  }
  if (!sel) { Z.innerHTML = '<p class="nl-vide">Clique sur un appareil du schéma pour l\'ouvrir ici.</p>'; return; }
  const d = N.devs[sel], k = kd(d);
  if (k === 'net') { Z.innerHTML = Q_NET(); return tete2(Z); }
  if (locked(sel)) { Z.innerHTML = `<b>${typo(esc(sel))}</b><p style="margin:0">Cet appareil est sur Internet, géré par le fournisseur d'accès. Il est déjà réglé : ${addrs(sel).map(([n, x]) => (n ? esc(n) + ' ' : '') + n2(x)).join(', ')}.</p>`; return; }
  const T = { pc: [['ip', 'Configuration IP'], ['cli', 'Invite de commandes']], srv: [['ip', 'Configuration IP'], ['srv', 'Services'], ['cli', 'Invite de commandes']], lap: [['wifi', 'Wi-Fi'], ['ip', 'Configuration IP'], ['cli', 'Invite de commandes']], tel: [['wifi', 'Wi-Fi'], ['ip', 'Configuration IP']], imp: [['ip', 'Configuration IP']], voip: [['ip', 'Configuration IP']], ap: [['ap', 'Réseaux Wi-Fi'], ['if', 'Interfaces']], fw: [['fwi', 'Interfaces et NAT'], ['fwr', 'Règles'], ['fwn', 'Redirections']] }[k] || [['cli', 'Terminal'], ['if', 'Interfaces']], t = tabOf[sel] || T[0][0];
  Z.innerHTML = `<div class="bar"><span class="nl-grp">${T.length > 1 ? T.map(([a, b]) => `<button class="chip" data-tb="${a}" aria-pressed="${a === t}">${b}</button>`).join('') : ''}</span></div>${d.off ? '<div class="nl-tip">Cet appareil est éteint. <button class="link" id="nlOn">Allumer</button></div>' : ''}<div id="nlBody"></div>`;
  if (d.off) q('#nlOn').onclick = () => courant(sel);
  qa('#nlWin [data-tb]').forEach(b => b.onclick = () => { tabOf[sel] = b.dataset.tb; win(); q('#nlWin').scrollTop = 0; }); ({ ip: wIp, cli: wCli, srv: wSrv, if: wIf, wifi: wWifi, ap: wAp, fwi: wFwi, fwr: wFwr, fwn: wFwn })[t](q('#nlBody'), d); tete2(Z);
}
/* Un onglet par appareil ouvert, plus celui du dernier trajet de paquet */
let ongH = '';
function onglets() {
  const T = q('#nlTabs'), un = (k, t, titre) => { const on = vt ? k === '*' : k === sel; return `<span class="ong${on ? ' on' : ''}" role="presentation"><button role="tab" data-o="${esc(k)}" aria-selected="${on}" aria-controls="nlWin" tabindex="${on ? 0 : -1}" title="${esc(titre)}">${esc(t)}</button><button class="ox" data-x="${esc(k)}" tabindex="-1" aria-label="Fermer ${esc(t)}" title="Fermer ${esc(t)}">${svgI('x')}</button></span>`; };
  const h = ouverts.map(id => un(id, id, KIND[kd(N.devs[id])] + (N.devs[id].nom ? ' · ' + N.devs[id].nom : ''))).join('') + (trace ? un('*', 'Trajet', 'Trajet du dernier paquet') : ''); if (h === ongH && T.firstChild) return; ongH = h; T.innerHTML = h;
  const a = T.querySelector('.on'); if (a && T.scrollWidth > T.clientWidth) T.scrollLeft = a.offsetLeft - T.offsetLeft - 20;
}
function fermeOnglet(k) {
  if (k === '*') { trace = null; vt = false; stopAnim(); } else { const i = ouverts.indexOf(k); ouverts.splice(i, 1); if (sel === k) { sel = ouverts[i] || ouverts[i - 1] || null; tip = ''; if (!sel && trace) vt = true; } }
  if (!ouverts.length && !trace) COL.ferme(); draw(); win();
}
{ const T = q('#nlTabs');
  T.addEventListener('click', e => { const x = e.target.closest('[data-x]'), o = e.target.closest('[data-o]'); if (x) fermeOnglet(x.dataset.x); else if (o) { if (o.dataset.o === '*') { vt = true; draw(); win(); } else montre(o.dataset.o); } });
  T.addEventListener('auxclick', e => { const o = e.button === 1 && e.target.closest('.ong'); if (o) { e.preventDefault(); fermeOnglet(o.querySelector('[data-x]').dataset.x); } });
  T.addEventListener('keydown', e => { const L = [...T.querySelectorAll('[role=tab]')], i = L.indexOf(e.target); if (i < 0) return; const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: L.length - 1 }[e.key];
    if (j != null) { e.preventDefault(); L[(j + L.length) % L.length].focus(); } else if (e.key === 'Delete') { e.preventDefault(); fermeOnglet(e.target.dataset.o); const n = T.querySelector('.on [role=tab]'); if (n) n.focus(); } }); }
/* Bouton à droite : les actions de l'appareil (nom, éteindre, dupliquer…) */
function tete2(Z) { const b = Z.querySelector('.bar'); if (!b) return; const s = document.createElement('span'); s.className = 'nl-act'; s.innerHTML = '<button class="btn mini" id="nlMore">Actions</button>'; b.appendChild(s); q('#nlMore').onclick = e => { e.stopPropagation(); if (COL.ext.cli) window.focus(); const p = N.pos[sel], m = q('#nlSvg').getScreenCTM(); menuDev({ clientX: p.x * m.a + m.e + 46, clientY: p.y * m.d + m.f - 40 }, sel); }; }
const Q_NET = () => `<div class="bar"><b>${esc(sel)} · Internet simulé</b></div><p style="margin:0">Trois accès, un par client du fournisseur. Donne à ton routeur ou ton pare-feu l'adresse indiquée, et la passerelle en route par défaut.</p><div class="nl-tw"><table class="nl-tb"><tr><th>Port</th><th>Ton adresse publique</th><th>Passerelle</th><th>Branché à</th></tr>${[['0/0', 1], ['0/1', 5], ['0/2', 9]].map(([f, x]) => { const p = S.linkPeer(N, sel, 'GigabitEthernet' + f, true); return `<tr><td>Gi${f}</td><td>203.0.113.${x + 1}/30</td><td>203.0.113.${x}</td><td>${p ? esc(p[0]) : '—'}</td></tr>`; }).join('')}</table></div><p style="margin:0">Pour tester : le site www.exemple.com (198.51.100.10) et le DNS public 8.8.8.8. Internet ne connaît pas les adresses privées : sans NAT, aucune réponse ne revient.</p>`;
const fld = (id, l, v, ph) => `<label>${l}<input type="text" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="decimal" value="${esc(v)}" placeholder="${ph || ''}"></label>`;
const s2 = x => x == null ? '' : n2(x);
function wIp(B, d) {
  const srv = d.role === 'srv', dh = !srv && d.dhcp;
  B.innerHTML = `<form class="nl-frm">${srv ? '' : `<div class="nl-rad"><label><input type="radio" name="nlDh" value="1"${dh ? ' checked' : ''}> Automatique (DHCP)</label><label><input type="radio" name="nlDh" value="0"${dh ? '' : ' checked'}> Adresse fixe</label></div>`}<div class="nl-form">${fld('nlIp', 'Adresse IP', s2(d.ip))}${fld('nlMk', 'Masque de sous-réseau', s2(d.mask))}${fld('nlGw', 'Passerelle par défaut', s2(d.gw))}${fld('nlDns', 'Serveur DNS', s2(d.dns))}</div><div class="actions"><button class="btn" type="submit" id="nlOk"></button></div><div class="nl-msg" id="nlErr" role="alert"></div></form>`;
  const F = ['#nlIp', '#nlMk', '#nlGw', '#nlDns'].map(q), auto = () => { const r = q('input[name=nlDh]:checked'); return !!r && r.value === '1'; };
  const upd = () => { F.forEach(i => i.disabled = auto()); q('#nlOk').textContent = auto() ? 'Demander une adresse' : 'Appliquer'; }; upd(); qa('input[name=nlDh]').forEach(r => r.onchange = upd);
  if (q('#nlClr2')) q('#nlClr2').onclick = () => { d.ip = d.mask = d.gw = d.dns = null; change(); };
  F[0].onblur = () => { const a = i2(F[0].value); if (a != null && !F[1].value.trim() && !auto()) F[1].value = a >>> 24 < 128 ? '255.0.0.0' : a >>> 24 < 192 ? '255.255.0.0' : '255.255.255.0'; };
  B.querySelector('form').onsubmit = ev => {
    ev.preventDefault(); const er = t => { q('#nlErr').textContent = t; q('#nlErr').className = 'nl-msg ko'; };
    if (auto()) { d.dhcp = true; S.exec(N, d.id, 'ipconfig /renew'); const ok = !!d.dhcpSrv; change(); return msg(ok ? `${d.id} a reçu ${n2(d.ip)} du serveur DHCP ${d.dhcpSrv}.` : `Aucun serveur DHCP n'a répondu : ${d.id} s'est donné une adresse ${n2(d.ip)} (APIPA), inutilisable sur le réseau.`, !ok); }
    const [a, m, g, n] = F.map(i => i.value.trim() ? i2(i.value) : null), bad = F.findIndex((i, k) => i.value.trim() && [a, m, g, n][k] == null);
    if (bad >= 0) { F[bad].focus(); return er('Cette adresse n\'est pas valide : il faut quatre nombres de 0 à 255, séparés par des points.'); }
    if (a == null || m == null) return er('Il faut au moins une adresse IP et un masque.');
    const pl = S.plen(m); if (pl < 1) return er('Ce masque n\'est pas valide : en binaire, tous les 1 doivent être à gauche.');
    if (pl < 31 && a === S.netOf(a, m)) return er('C\'est l\'adresse du réseau : elle ne se donne pas à un poste.'); if (pl < 31 && a === (S.netOf(a, m) | ~m) >>> 0) return er('C\'est l\'adresse de broadcast : elle ne se donne pas à un poste.');
    if (d.dhcpSrv) S.exec(N, d.id, 'ipconfig /release');
    if (!srv) d.dhcp = false; d.dhcpSrv = null; d.ip = a; d.mask = m; d.gw = g; d.dns = n; d.arp = {}; change();
    const dup = Object.values(N.devs).find(x => x.id !== d.id && (x.kind === 'pc' ? x.ip === a : Object.values(x.ifs).some(i => i.ip === a)));
    dup ? msg(`Attention : ${dup.id} a déjà l'adresse ${n2(a)}.`, 1) : g != null && S.netOf(g, m) !== S.netOf(a, m) ? msg(`Attention : la passerelle ${n2(g)} n'est pas dans le réseau de ${d.id}. Il ne pourra pas la joindre.`, 1) : msg(`${d.id} est réglé sur ${n2(a)}/${pl}.`);
  };
}
function wSrv(B, d) {
  const c = d.dhcpC || {}, recs = d.recs || (d.recs = []);
  B.innerHTML = `<div class="nl-srv"><label class="nl-ck"><input type="checkbox" id="nlWeb"${d.web ? ' checked' : ''}> <b>Web</b> (HTTP 80 et HTTPS 443)</label><label class="nl-ck"><input type="checkbox" id="nlSmb"${d.smb ? ' checked' : ''}> <b>Partage de fichiers</b> (SMB, port 445)</label>
<div><label class="nl-ck"><input type="checkbox" id="nlDnsOn"${d.dnsOn ? ' checked' : ''}> <b>DNS</b> (port 53)</label>${recs.length ? `<ul class="nl-recs">${recs.map((r, i) => `<li><code>${esc(r[0])} → ${esc(r[1])}</code> <button class="link" data-rm="${i}">Retirer</button></li>`).join('')}</ul>` : ''}
<form id="nlRec" class="nl-form"><label>Nom (enregistrement A)<input type="text" id="nlRn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="intranet.exemple.local"></label>${fld('nlRa', 'Adresse IPv4', '')}<div class="actions"><button class="btn" type="submit">Ajouter</button></div></form></div>
<form id="nlDhF"><label class="nl-ck"><input type="checkbox" id="nlDhOn"${d.dhcpOn ? ' checked' : ''}> <b>DHCP</b> (ports 67 et 68)</label><div class="nl-form">${fld('nlDn', 'Réseau distribué', c.net || '')}${fld('nlDm', 'Masque', c.mask || '')}${fld('nlDg', 'Passerelle donnée', c.gw || '')}${fld('nlDd', 'DNS donné', c.dns || '')}${fld('nlDf', 'Première adresse', c.first || '')}</div><div class="actions"><button class="btn" type="submit">Enregistrer le DHCP</button></div></form></div>`;
  q('#nlWeb').onchange = e => { d.web = e.target.checked; change(); msg(`Service web ${d.web ? 'activé' : 'arrêté'} sur ${d.id}.`); };
  q('#nlSmb').onchange = e => { d.smb = e.target.checked; change(); msg(`Partage de fichiers ${d.smb ? 'activé' : 'arrêté'} sur ${d.id}.`); };
  q('#nlDnsOn').onchange = e => { d.dnsOn = e.target.checked; change(); msg(`Service DNS ${d.dnsOn ? 'activé' : 'arrêté'} sur ${d.id}.`); };
  q('#nlDhOn').onchange = e => { if (!e.target.checked) { d.dhcpOn = false; change(); msg(`Service DHCP arrêté sur ${d.id}.`); } else if (d.dhcpC) { d.dhcpOn = true; change(); msg(`Service DHCP activé sur ${d.id}.`); } else msg('Remplis la plage à distribuer, puis « Enregistrer le DHCP ».'); };
  qa('[data-rm]').forEach(b => b.onclick = () => { recs.splice(+b.dataset.rm, 1); change(); });
  q('#nlRec').onsubmit = e => { e.preventDefault(); const n = q('#nlRn').value.trim().toLowerCase(), a = i2(q('#nlRa').value); if (!/^(?=.*[a-z])[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(n)) return msg('Ce nom n\'est pas valide : lettres, chiffres, points et tirets.', 1); if (a == null) return msg('L\'adresse IPv4 n\'est pas valide.', 1); d.recs = recs.filter(r => r[0] !== n).concat([[n, n2(a)]]); change(); msg(`Enregistrement ajouté : ${n} → ${n2(a)}.` + (d.dnsOn ? '' : ' Pense à activer le service DNS.')); };
  q('#nlDhF').onsubmit = e => { e.preventDefault(); const v = { net: '#nlDn', mask: '#nlDm', gw: '#nlDg', dns: '#nlDd', first: '#nlDf' }, o = {}; for (const k in v) { const s = q(v[k]).value.trim(), x = i2(s); if (s ? x == null : k !== 'dns' && k !== 'gw') return msg('DHCP : vérifie le réseau, le masque et la première adresse.', 1); o[k] = s ? n2(x) : ''; }
    const m = i2(o.mask); if (S.plen(m) < 1 || i2(o.net) !== S.netOf(i2(o.net), m)) return msg('DHCP : l\'adresse du réseau ne correspond pas au masque.', 1); if (S.netOf(i2(o.first), m) !== i2(o.net)) return msg('DHCP : la première adresse n\'est pas dans ce réseau.', 1);
    X.setSrv(d, { dhcp: o }); change(); msg(`${d.id} distribue des adresses à partir de ${o.first}.`); };
}
function wIf(B, d) {
  const R = Object.keys(d.ifs).filter(n => used(d.id, n) || d.ifs[n].ip != null || d.ifs[n].encap != null || (d.kind === 'router' && !n.includes('.'))).map(n => { const i = d.ifs[n], p = S.linkPeer(N, d.id, n), s = S.ifStatus(N, d.id, n), sw = d.kind === 'switch' && !/^Vlan|^Loop/.test(n) && !i.routed; return `<tr><td>${typo(esc(sh(n)))}</td><td>${s[1] === 'up' ? 'active' : i.shut ? 'éteinte (shutdown)' : 'sans liaison'}</td><td>${sw ? (i.mode === 'trunk' ? 'trunk' : 'access, VLAN ' + i.vlan) : i.ip != null ? n2(i.ip) + '/' + S.plen(i.mask) + (i.encap != null ? ', VLAN ' + i.encap : '') + (S.ZONE[n] && d.fw ? ' · ' + S.ZONE[n] : '') : '—'}</td><td>${p ? esc(p[0] + (p[1] === 'nic' ? '' : ' ' + sh(p[1]))) : '—'}</td></tr>`; });
  B.innerHTML = R.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Interface</th><th>État</th><th>${d.kind === 'switch' ? 'Mode' : 'Adresse'}</th><th>Branchée à</th></tr>${R.join('')}</table></div>` : '<p class="empty">Aucun câble branché sur ce switch.</p>';
}
/* ---------- Wi-Fi ---------- */
function wWifi(B, d) {
  const w = S.assoc(N, d), p = N.pos[d.id], V = []; for (const a of Object.values(N.devs)) if (a.kind === 'ap' && !a.off && Math.hypot(p.x - N.pos[a.id].x, p.y - N.pos[a.id].y) <= S.RAYON) for (const s of a.ssids) if (!V.some(v => v.nom === s.nom)) V.push({ nom: s.nom, cle: !!s.cle, ap: a.id });
  B.innerHTML = `<p style="margin:0">${w == null ? (d.off ? 'Le poste est éteint.' : 'Le câble est branché : il passe avant le Wi-Fi.') : w.ap ? `Connecté à <b>${esc(d.wifi.ssid)}</b> par la borne ${esc(w.ap)}${d.ip != null ? ', adresse ' + n2(d.ip) : ''}.` : esc(wifiWhy(d, w))}</p>${V.length ? `<ul class="nl-wf">${V.map((v, i) => `<li><span>${esc(v.nom)}<small>${v.cle ? 'Protégé (WPA2)' : 'Ouvert'}</small></span><button class="btn" data-w="${i}">${w && w.ap && d.wifi.ssid === v.nom ? 'Reconnecter' : 'Se connecter'}</button></li>`).join('')}</ul>` : '<p class="empty" style="margin:0">Aucun réseau à portée. Il faut une borne allumée, avec un réseau Wi-Fi créé, et le poste dans sa portée : clique sur la borne pour voir le cercle, puis rapproche le poste.</p>'}<form id="nlWk" class="nl-form" hidden><label><span></span><input type="text" id="nlWc" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="actions"><button class="btn" type="submit">Connexion</button></div></form>`;
  const lie = (v, c) => { if (d.ip != null && d.dhcp) S.execRaw(N, d.id, 'ipconfig /release'); d.wifi = { ssid: v.nom, cle: c }; const x = S.assoc(N, d); if (x && x.ap && d.dhcp) S.execRaw(N, d.id, 'ipconfig /renew'); change(); if (x && x.why) return msg(wifiWhy(d, x), 1); msg(`${d.id} est connecté à « ${v.nom} ».` + (d.dhcp ? (d.dhcpSrv ? ` Il a reçu ${n2(d.ip)} de ${d.dhcpSrv}.` : ' Mais aucun serveur DHCP n\'a répondu.') : ''), d.dhcp && !d.dhcpSrv); };
  qa('#nlBody [data-w]').forEach(b => b.onclick = () => { const v = V[+b.dataset.w]; if (!v.cle) return lie(v, ''); const f = q('#nlWk'); f.hidden = false; f.querySelector('span').textContent = `Clé de « ${v.nom} »`; q('#nlWc').value = d.wifi && d.wifi.ssid === v.nom ? d.wifi.cle : ''; q('#nlWc').focus({ preventScroll: true }); f.onsubmit = e => { e.preventDefault(); lie(v, q('#nlWc').value); }; });
}
function wAp(B, d) {
  const cl = Object.values(N.devs).filter(x => { const a = S.assoc(N, x); return a && a.ap === d.id; });
  B.innerHTML = `${d.ssids.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Réseau (SSID)</th><th>Sécurité</th><th>VLAN</th><th>Connectés</th><th></th></tr>${d.ssids.map((s, i) => `<tr><td>${esc(s.nom)}</td><td>${s.cle ? 'WPA2, clé ' + esc(s.cle) : 'Ouvert'}</td><td>${s.vlan || 'aucun'}</td><td>${cl.filter(x => S.assoc(N, x).i === i).map(x => esc(x.id)).join(', ') || '—'}</td><td><button class="link" data-mo="${i}">Modifier</button> <button class="link" data-rm="${i}">Retirer</button></td></tr>`).join('')}</table></div>` : '<p style="margin:0">Cette borne ne diffuse encore aucun réseau.</p>'}
<form id="nlSs" class="nl-form"><label>Nom du réseau (SSID)<input type="text" id="nlSn" maxlength="32" autocomplete="off" spellcheck="false"></label><label>Clé WPA2 (vide : réseau ouvert)<input type="text" id="nlSk" maxlength="63" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label>VLAN (vide : sans étiquette)<input type="text" id="nlSv" inputmode="numeric" maxlength="4" autocomplete="off"></label><div class="actions"><button class="btn" type="submit">Enregistrer le réseau</button></div></form><p class="empty" style="margin:0">Avec un VLAN, le port du switch vers la borne doit être un trunk.</p>`;
  let ed = -1; qa('#nlBody [data-rm]').forEach(b => b.onclick = () => { d.ssids.splice(+b.dataset.rm, 1); change(); }); qa('#nlBody [data-mo]').forEach(b => b.onclick = () => { ed = +b.dataset.mo; const s = d.ssids[ed]; q('#nlSn').value = s.nom; q('#nlSk').value = s.cle; q('#nlSv').value = s.vlan || ''; q('#nlSn').focus({ preventScroll: true }); });
  q('#nlSs').onsubmit = e => { e.preventDefault(); const nom = q('#nlSn').value.trim(), cle = q('#nlSk').value, v = q('#nlSv').value.trim(); if (!nom) return msg('Donne un nom au réseau Wi-Fi.', 1); if (cle && cle.length < 8) return msg('Une clé WPA2 a au moins 8 caractères.', 1); if (v && !(/^\d+$/.test(v) && +v >= 1 && +v <= 4094)) return msg('Le VLAN va de 1 à 4094.', 1); const o = { nom, cle, vlan: v ? +v : null }, j = ed >= 0 ? ed : d.ssids.findIndex(s => s.nom === nom); if (j < 0 && d.ssids.length >= 4) return msg('Quatre réseaux au maximum par borne.', 1); if (j >= 0) d.ssids[j] = o; else d.ssids.push(o); change(); msg(`La borne ${d.id} diffuse « ${nom} »${v ? ' dans le VLAN ' + v : ''}.`); };
}
/* ---------- Pare-feu ---------- */
function wFwi(B, d) {
  const I = z => d.ifs[S.ZIF[z]], g = (d.routes[0] || {}).nh, L = d.dhcp.pools.LAN || {}, ch = (id, l, v) => fld(id, l, v || '');
  B.innerHTML = `<form class="nl-fw"><div class="nl-tw"><table class="nl-tb"><tr><th>Zone</th><th>Port</th><th>Adresse IP</th><th>Masque</th></tr>${['WAN', 'LAN', 'DMZ'].map(z => `<tr><td><b>${z}</b></td><td>${sh(S.ZIF[z])}</td><td><input type="text" aria-label="Adresse IP ${z}" id="fa${z}" inputmode="decimal" autocomplete="off" value="${s2(I(z).ip)}"></td><td><input type="text" aria-label="Masque ${z}" id="fm${z}" inputmode="decimal" autocomplete="off" value="${s2(I(z).mask)}"></td></tr>`).join('')}</table></div>
<div class="nl-form">${ch('faG', 'Passerelle Internet (WAN)', s2(g))}${ch('fd1', 'DHCP du LAN : première adresse', L.first)}${ch('fd2', 'DHCP du LAN : dernière adresse', L.last)}${ch('fd3', 'DHCP du LAN : serveur DNS', s2(L.dns))}</div><label class="nl-ck"><input type="checkbox" id="faN"${d.fw.nat ? ' checked' : ''}> NAT sortant : le LAN et la DMZ sortent avec l'adresse WAN</label><div class="actions"><button class="btn" type="submit">Appliquer</button></div></form>`;
  B.querySelector('form').onsubmit = e => {
    e.preventDefault(); const o = {}, val = id => q('#' + id).value.trim(); for (const z of ['WAN', 'LAN', 'DMZ']) { const a = val('fa' + z), m = val('fm' + z); if (!a) { I(z).ip = I(z).mask = null; continue; } const x = i2(a), k = m ? i2(m) : i2('255.255.255.0'), p = k == null ? -1 : S.plen(k); if (x == null || p < 1) return msg(`Zone ${z} : l'adresse ou le masque n'est pas valide.`, 1); if (p < 31 && (x === S.netOf(x, k) || x === (S.netOf(x, k) | ~k) >>> 0)) return msg(`Zone ${z} : c'est l'adresse du réseau ou de broadcast.`, 1); o[z.toLowerCase()] = [n2(x), p]; }
    const gw = val('faG'); if (gw && i2(gw) == null) return msg('La passerelle Internet n\'est pas valide.', 1); if (o.wan) o.wan[2] = gw ? n2(i2(gw)) : null; o.nat = q('#faN').checked; const [a, b, c] = ['fd1', 'fd2', 'fd3'].map(val);
    if (a || b) { if (i2(a) == null || i2(b) == null || (c && i2(c) == null) || i2(b) < i2(a)) return msg('DHCP : donne une première et une dernière adresse valides.', 1); if (!o.lan) return msg('DHCP : règle d\'abord l\'adresse du LAN.', 1); const k = S.pmask(o.lan[1]), nt = S.netOf(i2(o.lan[0]), k); if (S.netOf(i2(a), k) !== nt || S.netOf(i2(b), k) !== nt) return msg('DHCP : ces adresses ne sont pas dans le réseau du LAN.', 1); o.dhcp = { LAN: [n2(i2(a)), n2(i2(b)), c ? n2(i2(c)) : ''] }; } else o.dhcp = { LAN: null };
    X.setFw(d, o); change(); msg(`Les interfaces de ${d.id} sont réglées.`);
  };
}
const adrT = s => s === 'any' ? 'tout' : ZN[s] || s, ZN = { WAN: 'réseau WAN', LAN: 'réseau LAN', DMZ: 'réseau DMZ' }, lisA = t => { t = t.trim(); if (!t || /^(any|tout|\*)$/i.test(t)) return 'any'; const z = /^(?:r[ée]seau\s+)?(wan|lan|dmz)$/i.exec(t); if (z) return z[1].toUpperCase(); const m = /^([\d.]+)(?:\/(\d+))?$/.exec(t); if (!m || i2(m[1]) == null || (m[2] && +m[2] > 32)) return null; return m[1] + (m[2] ? '/' + m[2] : ''); };
let zoneF = 'LAN';
function wFwr(B, d) {
  const R = d.fw.rules, L = R.map((r, i) => [r, i]).filter(x => x[0].on === zoneF);
  B.innerHTML = `<div class="bar"><span class="nl-grp" role="group" aria-label="Zone d'entrée">${['LAN', 'DMZ', 'WAN'].map(z => `<button class="chip" data-zf="${z}" aria-pressed="${z === zoneF}">Entrée ${z}</button>`).join('')}</span></div>
<div class="nl-tw"><table class="nl-tb nl-rg"><tr><th>Ordre</th><th>Action</th><th>Protocole</th><th>Source</th><th>Destination</th><th>Port</th><th></th></tr>${L.map(([r, i], k) => `<tr><td>${k + 1}</td><td><b class="${r.act === 'pass' ? 'ok' : 'ko'}">${r.act === 'pass' ? 'Autoriser' : 'Bloquer'}</b></td><td>${r.proto === 'any' ? 'tous' : r.proto.toUpperCase()}</td><td>${esc(adrT(r.src))}</td><td>${esc(adrT(r.dst))}</td><td>${r.port || 'tous'}</td><td><button class="link" data-up="${k}"${k ? '' : ' disabled'}>Monter</button> <button class="link" data-rr="${i}">Retirer</button></td></tr>`).join('')}<tr class="dern"><td>—</td><td><b class="ko">Bloquer</b></td><td colspan="4">tout le reste</td><td></td></tr></table></div>
<form class="nl-form" id="nlRf"><label>Action<select id="rA"><option value="pass">Autoriser</option><option value="block">Bloquer</option></select></label><label>Protocole<select id="rP"><option value="tcp">TCP</option><option value="udp">UDP</option><option value="icmp">ICMP (ping)</option><option value="any">Tous</option></select></label><label>Source<input type="text" id="rS" list="nlAdr" autocomplete="off" value="tout"></label><label>Destination<input type="text" id="rD" list="nlAdr" autocomplete="off" value="tout"></label><label>Port (vide : tous)<input type="text" id="rO" inputmode="numeric" maxlength="5" autocomplete="off"></label><datalist id="nlAdr"><option value="tout"><option value="réseau LAN"><option value="réseau DMZ"><option value="réseau WAN"></datalist><label>Placer<select id="rX"><option value="fin">à la fin</option><option value="deb">en premier</option></select></label><div class="actions"><button class="btn" type="submit">Ajouter la règle</button></div></form><p class="empty" style="margin:0">La première règle qui correspond décide. Les réponses à une connexion autorisée passent toutes seules.</p>`;
  qa('#nlBody [data-zf]').forEach(b => b.onclick = () => { zoneF = b.dataset.zf; win(); }); qa('#nlBody [data-rr]').forEach(b => b.onclick = () => { R.splice(+b.dataset.rr, 1); change(); });
  qa('#nlBody [data-up]').forEach(b => b.onclick = () => { const k = +b.dataset.up, i = L[k][1], j = L[k - 1][1]; [R[i], R[j]] = [R[j], R[i]]; change(); });
  q('#nlRf').onsubmit = e => { e.preventDefault(); const s = lisA(q('#rS').value), t = lisA(q('#rD').value), o = q('#rO').value.trim(), p = q('#rP').value; if (s == null || t == null) return msg('Source ou destination : écris « tout », « réseau LAN », une adresse (192.168.1.10) ou un réseau (192.168.1.0/24).', 1); if (o && (!/^\d+$/.test(o) || +o < 1 || +o > 65535)) return msg('Le port va de 1 à 65535.', 1); if (o && p !== 'tcp' && p !== 'udp') return msg('Un port ne va qu\'avec TCP ou UDP.', 1); const x = { on: zoneF, act: q('#rA').value, proto: p, src: s, dst: t, port: o }; if (q('#rX').value === 'deb') R.unshift(x); else R.push(x); change(); msg(`Règle ajoutée à l'entrée ${zoneF}.`); };
}
function wFwn(B, d) {
  const F = d.fw.fwd, w = d.ifs[S.ZIF.WAN].ip;
  B.innerHTML = `<p style="margin:0">Une redirection envoie vers un serveur interne ce qui arrive sur l'adresse publique${w != null ? ' ' + n2(w) : ''}. La règle WAN qui va avec est ajoutée en même temps.</p>${F.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Port public</th><th>Serveur interne</th><th>Port interne</th><th></th></tr>${F.map((f, i) => `<tr><td>TCP ${f.port}</td><td>${esc(f.ip)}</td><td>${f.lport}</td><td><button class="link" data-rf="${i}">Retirer</button></td></tr>`).join('')}</table></div>` : ''}<form class="nl-form" id="nlFf"><label>Port public<input type="text" id="fP" inputmode="numeric" maxlength="5" autocomplete="off"></label>${fld('fI', 'Adresse du serveur', '')}<label>Port interne<input type="text" id="fL" inputmode="numeric" maxlength="5" autocomplete="off"></label><div class="actions"><button class="btn" type="submit">Ajouter la redirection</button></div></form>`;
  qa('#nlBody [data-rf]').forEach(b => b.onclick = () => { const f = F.splice(+b.dataset.rf, 1)[0], j = d.fw.rules.findIndex(r => r.on === 'WAN' && r.act === 'pass' && r.dst === f.ip && r.port === f.lport); if (j >= 0) d.fw.rules.splice(j, 1); S.fwSync(d); change(); });
  q('#nlFf').onsubmit = e => { e.preventDefault(); const p = q('#fP').value.trim(), a = i2(q('#fI').value), l = q('#fL').value.trim() || p, ok = x => /^\d+$/.test(x) && +x >= 1 && +x <= 65535; if (!ok(p) || !ok(l) || a == null) return msg('Il faut un port public et l\'adresse du serveur.', 1); d.fw.fwd = F.filter(f => f.port !== p).concat({ proto: 'tcp', port: p, ip: n2(a), lport: l }); if (!d.fw.rules.some(r => r.on === 'WAN' && r.act === 'pass' && r.proto === 'tcp' && r.dst === n2(a) && r.port === l)) d.fw.rules.push({ on: 'WAN', act: 'pass', proto: 'tcp', src: 'any', dst: n2(a), port: l }); S.fwSync(d); change(); msg(`Le port ${p} de l'adresse publique mène à ${n2(a)}.`); };
}
function eff(d) { return (d.kind === 'pc' && d.remote && !d.pend && N.devs[d.remote]) || d; }
function wCli(B, d) {
  const id = d.id; if (!outs[id]) outs[id] = welcome(d);
  B.innerHTML = `<div class="termw"><pre class="term" tabindex="0" aria-label="Terminal de ${esc(id)}"></pre><div class="term-in"><label class="ps" for="nlIn"></label><input type="text" id="nlIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div></div><div class="nl-tip" id="nlTip" hidden></div>`;
  const out = B.querySelector('.term'), ps = B.querySelector('.ps'), inp = q('#nlIn'), isPc = () => eff(d).kind === 'pc';
  const paint = () => { LabUI.term(out, outs[id]); ps.textContent = S.prompt(d, N); inp.type = eff(d).pend && eff(d).pend.secret ? 'password' : 'text'; LabUI.bas(out); const t = q('#nlTip'); t.hidden = !tip; t.textContent = tip; };
  const write = s => { outs[id] = (outs[id] + s).split('\n').slice(-500).join('\n'); };
  const run = raw => {
    const e = eff(d), sec = (d.pend && d.pend.secret) || (e.pend && e.pend.secret); write(S.prompt(d, N) + (sec ? '' : raw) + '\n'); if (raw.trim() && !sec) d.hist = (d.hist || []).concat(raw).slice(-50); hpos[id] = (d.hist || []).length;
    let b = null; try { b = CiscoLabs.before(N, id); } catch (x) { } const r = S.exec(N, id, raw); if (r.out) write(r.out.replace(/\n?$/, '\n'));
    for (const x of Object.values(N.devs)) if (x.logq && x.logq.length) { if (x.id !== id) outs[x.id] = (outs[x.id] || welcome(x)) + x.logq.join('\n') + '\n'; x.logq = []; }
    tip = ''; try { tip = CiscoLabs.coach(N, b, raw, r.out, { tasks: DEF ? DEF.goals : [], devs: Object.keys(N.devs) }) || ''; } catch (x) { }
    inp.value = brouillon[id] = r.keep != null ? r.keep : ''; paint(); draw(); check(); save();
  };
  const help = () => { if (isPc()) return run('help'); const v = inp.value.replace(/\?$/, ''); write(S.prompt(d, N) + v + '?\n'); const r = S.exec(N, id, v + '?'); if (r.out) write(r.out + '\n'); inp.value = v; paint(); };
  const comp = () => { if (!isPc() && !eff(d).pend) inp.value = S.complete(eff(d), inp.value); inp.focus(); };
  const stop = () => { write(S.prompt(d, N) + (inp.type === 'password' ? '' : inp.value) + '^C\n'); inp.value = brouillon[id] = ''; hpos[id] = (d.hist || []).length; const r = S.ctrlC(N, id); if (r.out) write(r.out.replace(/\n?$/, '\n')); paint(); check(); save(); };
  Terminal.monte(inp, { out: () => out, hist: () => d.hist, sys: () => isPc() ? 'cmd' : 'cisco', secret: () => !!eff(d).pend, run, stop, efface: () => { outs[id] = ''; paint(); inp.focus({ preventScroll: true }); }, pose: t => { inp.value = t; brouillon[id] = inp.type === 'password' ? '' : t; }, retour: { annule, refait, get peut() { return passe.length > 0; }, get peutR() { return futur.length > 0; } } });
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); run(inp.value); } else if (e.key === 'Tab' && !e.shiftKey && inp.value) { e.preventDefault(); comp(); } else if (e.key === '?' && !isPc() && !eff(d).pend) { e.preventDefault(); help(); } else if (/^z$/i.test(e.key) && e.ctrlKey && !isPc()) { e.preventDefault(); inp.value = ''; run('^Z'); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = d.hist || []; let p = hpos[id] == null ? h.length : hpos[id]; p = Math.max(0, Math.min(h.length, p + (e.key === 'ArrowUp' ? -1 : 1))); hpos[id] = p; inp.value = h[p] || ''; } };
  inp.oninput = () => { brouillon[id] = inp.type === 'password' ? '' : inp.value; }; inp.value = brouillon[id] || '';
  out.onclick = () => { if (!String(out.ownerDocument.getSelection())) inp.focus({ preventScroll: true }); };
  paint(); if (matchMedia('(pointer:fine)').matches) inp.focus({ preventScroll: true });
}

/* ---------- Souris, doigt et clavier sur le plan ---------- */
function act(id) { if (tool === 'del') return delDev(id); if (tool === 'ping') return pingClick(id); if (CAB[tool]) return cable(id); montre(id); COL.devant(); if (!locked(id)) msg(`${id} est ouvert.`); }
function montre(id) { if (sel !== id) tip = ''; sel = id; vt = false; stopAnim(); COL.ouvre(); draw(); win(); }
const svg = q('#nlSvg'), brut = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }, sous = ev => { const e = document.elementFromPoint(ev.clientX, ev.clientY), g = e && e.closest && e.closest('#nlSvg .dv'); return g && g.dataset.id; };
const borneX = x => Math.max(50, Math.min(W - 50, x)), borneY = y => Math.max(38, Math.min(H - 82, y));
svg.addEventListener('pointerdown', e => {
  if (e.button === 2) return; const g = e.target.closest('.dv'), l = e.target.closest('[data-link]'), z = e.target.closest('.zn text'); pop();
  if (g && e.target.closest('.hd') && !CAB[tool] && tool !== 'del') { drag = { fil: g.dataset.id, mv: true }; const p = N.pos[drag.fil], f = document.createElementNS('http://www.w3.org/2000/svg', 'line'); f.setAttribute('class', 'fil'); for (const k of ['x1', 'x2']) f.setAttribute(k, p.x); for (const k of ['y1', 'y2']) f.setAttribute(k, p.y); svg.appendChild(f); drag.l = f; }
  else if (g && tool === 'sel' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); return bascule(g.dataset.id); }
  else if (g) { const p = brut(e), o = N.pos[g.dataset.id]; if (gr.size && !gr.has(g.dataset.id)) { gr.clear(); draw(); } drag = { id: g.dataset.id, dx: o.x - p.x, dy: o.y - p.y, x: e.clientX, y: e.clientY, mv: false, g: gr.size > 1 ? [...gr].map(i => [i, N.pos[i].x - o.x, N.pos[i].y - o.y]) : null }; }
  else if (!l && !z && tool === 'sel' && e.shiftKey) { const p = brut(e); drag = { cadre: { x: p.x, y: p.y, w: 0, h: 0 }, ox: p.x, oy: p.y, mv: true }; const f = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); f.setAttribute('class', 'fil'); svg.appendChild(f); drag.l = f; }
  else if (tool === 'zone') { const p = brut(e); drag = { nz: { x: p.x, y: p.y, w: 0, h: 0 }, ox: p.x, oy: p.y, mv: true }; const f = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); f.setAttribute('class', 'fil'); f.setAttribute('rx', 14); svg.appendChild(f); drag.l = f; }
  else if (l && tool === 'del') return delLink(+l.dataset.link);
  else if (l && tool === 'sel') return menuLien(e, +l.dataset.link);
  else if (z && tool === 'sel') { const p = brut(e), i = +z.closest('.zn').dataset.zone; drag = { z: i, dx: N.zones[i].x - p.x, dy: N.zones[i].y - p.y, x: e.clientX, y: e.clientY, mv: false }; }
  else if (vue) drag = { fond: true, vx: vue.x, vy: vue.y, x: e.clientX, y: e.clientY, mv: false };
  if (drag) { svg.setPointerCapture(e.pointerId); e.preventDefault(); }
});
svg.addEventListener('pointermove', e => {
  if (!drag) return; if (!drag.mv && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; if (!drag.mv) { drag.mv = true; stopAnim(); }
  if (drag.fond) { vue = { k: vue.k, x: drag.vx - (e.clientX - drag.x) / vue.k, y: drag.vy - (e.clientY - drag.y) / vue.k }; autoV = false; const d = drag; drag = null; cadrer(); drag = d; svg.classList.add('pan'); return; }
  const p = brut(e);
  if (drag.fil) { drag.l.setAttribute('x2', p.x); drag.l.setAttribute('y2', p.y); const c = sous(e); svg.querySelectorAll('.dv.cib').forEach(g => g.classList.remove('cib')); if (c && c !== drag.fil) svg.querySelector(`.dv[data-id="${c}"]`).classList.add('cib'); return; }
  if (drag.nz || drag.cadre) { const z = drag.nz || drag.cadre; z.x = Math.min(p.x, drag.ox); z.y = Math.min(p.y, drag.oy); z.w = Math.abs(p.x - drag.ox); z.h = Math.abs(p.y - drag.oy); for (const [k, v] of [['x', z.x], ['y', z.y], ['width', z.w], ['height', z.h]]) drag.l.setAttribute(k, v); return; }
  if (drag.z != null) { const z = N.zones[drag.z]; z.x = Math.round(p.x + drag.dx); z.y = Math.round(p.y + drag.dy); return draw(); }
  if (drag.g) { let x = p.x + drag.dx, y = p.y + drag.dy; const X_ = drag.g.map(q => q[1]), Y_ = drag.g.map(q => q[2]); x = Math.max(50 - Math.min(...X_), Math.min(W - 50 - Math.max(...X_), x)); y = Math.max(38 - Math.min(...Y_), Math.min(H - 82 - Math.max(...Y_), y)); for (const [i, a, b] of drag.g) N.pos[i] = { x: Math.round(x + a), y: Math.round(y + b) }; return draw(); }
  N.pos[drag.id] = { x: Math.round(borneX(p.x + drag.dx)), y: Math.round(borneY(p.y + drag.dy)) }; draw();
});
const drop = e => {
  if (!drag) return; const d = drag; drag = null; svg.classList.remove('pan'); if (d.l) d.l.remove(); const up = e.type === 'pointerup';
  if (d.fil) { const c = up && sous(e); if (c && c !== d.fil) return relie(d.fil, c); draw(); if (up && !c) return msg('Lâche le câble sur un appareil pour le brancher.'); return; }
  if (d.nz) { if (up && d.nz.w > 60 && d.nz.h > 50) { const z = {}; for (const k in d.nz) z[k] = Math.round(d.nz[k]); z.t = 'Zone ' + ((N.zones || []).length + 1); (N.zones = N.zones || []).push(z); setTool('sel'); change(); const r = q('#nlCv').getBoundingClientRect(); popXY(e.clientX - r.left - 130, e.clientY - r.top - 60, ''); saisie('Nom de la zone', z.t, t => { z.t = t || z.t; const y = N.zones[N.zones.length - 1]; if (y) y.t = z.t; change(); }); } return; }
  if (d.z != null) { if (d.mv) save(); else if (up) menuZone(e, d.z); return; }
  if (d.cadre) { const c = d.cadre; gr = new Set(up ? Object.keys(N.devs).filter(i => { const o = N.pos[i]; return o.x >= c.x && o.x <= c.x + c.w && o.y >= c.y && o.y <= c.y + c.h; }) : []); draw(); if (gr.size) foc([...gr][0]); msg(gr.size ? `${nb(gr.size)} dans la sélection. Glisse, copie ou supprime : tout suit.` : 'Aucun appareil dans ce cadre.'); return; }
  if (d.fond) { if (!d.mv && gr.size) { gr.clear(); draw(); } return; }
  if (d.mv) save(); else if (up) act(d.id);
};
svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
svg.addEventListener('contextmenu', e => { const g = e.target.closest('.dv'), l = e.target.closest('[data-link]'), z = e.target.closest('.zn text'); e.preventDefault(); if (!g && !l && !z) return menuFond(e); if (g) menuDev(e, g.dataset.id); else if (l) menuLien(e, +l.dataset.link); else menuZone(e, +z.closest('.zn').dataset.zone); });
q('#nlCv').addEventListener('wheel', e => { if (!vue || e.target.closest('.nl-pop')) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e); }, { passive: false });
if (window.ResizeObserver) { let t = 0; new ResizeObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(() => { if (N && !q('#nlView').hidden) cadrer(true); }); }).observe(q('#nlCv')); }
svg.addEventListener('keydown', e => { const g = e.target.closest('.dv'); if (!g) return; const id = g.dataset.id, k = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key]; const G = gr.size > 1 && gr.has(id); if (e.key === ' ' && e.ctrlKey) { e.preventDefault(); bascule(id); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(id); } else if (e.key === 'Escape' && gr.size) { e.preventDefault(); gr.clear(); draw(); } else if (e.key === 'Delete') { e.preventDefault(); G ? delG() : delDev(id); } else if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) { e.preventDefault(); const r = g.getBoundingClientRect(); menuDev({ clientX: r.right, clientY: r.top }, id); } else if (k) { e.preventDefault(); for (const i of G ? gr : [id]) { const p = N.pos[i]; N.pos[i] = { x: borneX(p.x + k[0]), y: borneY(p.y + k[1]) }; } draw(); save(); } });
document.addEventListener('keydown', e => { if (!N || !(e.ctrlKey || e.metaKey) || e.altKey || !root.offsetParent || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); annule(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); refait(); }
  else if (e.shiftKey || document.querySelector('dialog[open]')) return;
  else if (k === 'a') { if (e.target.closest && e.target.closest('.termw')) return; e.preventDefault(); toutSel(); }
  else if (k === 'c' && !String(getSelection())) { const f = document.activeElement.closest('#nlSvg .dv'), L = gr.size ? [...gr] : f ? [f.dataset.id] : []; if (L.length) { e.preventDefault(); copieG(L); } }
  else if (k === 'v' && clip && !e.target.closest('.termw')) { e.preventDefault(); colleG(souris); } });
/* Ctrl+V colle là où se trouve la souris, sinon à côté des originaux */
svg.addEventListener('pointermove', e => { souris = e.target === svg || !e.target.closest('.dv') ? brut(e) : null; }); svg.addEventListener('pointerleave', () => { souris = null; });
q('#nlPop').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); setTool(tool); } });

function back() { stopAnim(); pop(); N = null; cur = null; q('#nlView').hidden = true; q('#nlPick').hidden = false; renderList(); vHaut(); }
q('#nlBack').onclick = back; q('#nlPick').addEventListener('labs', () => { stopAnim(); renderList(); });
COL = Colonnes.monte(q('#nlView'), { quand: n => { if (N && n === 'cli') { draw(); win(); } } });
renderList();
const go2 = document.getElementById('ciToNet'); if (go2) go2.onclick = () => document.querySelector('#sideNav button[data-tab="netlab"]').click();
return { annule, refait, toutSel, copieG, colleG, get gr() { return gr; }, cadrer, relie, autoPort, get vue() { return vue; }, get N() { return N; }, openEx, openFree, act, setTool, pack, unpack, back, get trace() { return trace; }, get cols() { return COL; }, get ouverts() { return ouverts; }, get sel() { return sel; }, get stat() { return stat; } };
})();
