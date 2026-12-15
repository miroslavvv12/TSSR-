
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
    if (st.fs[r.ino].t === 'd') rec(r.ino, ''); st.seen['tree'] = true;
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
return { newSys, exec, prompt, complete, node, U, G, gidsOf, links, walk, syncEtc, HELP, cur: st => cur(st) };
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
  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'tssr-linux'; let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  ST.labs = ST.labs || {};
  const out = q('#lxOut'), inp = q('#lxIn'), ps = q('#lxPs');
  let lab, st, screen = '', hpos = 0, showAll = false, armReset = false;
  const save = () => { try { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { st: JSON.stringify(st, (k, v) => k === 'pend' ? undefined : v) }); localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } };
  function fresh(l) { const s = S.newSys(); l.setup(s); s.seen = {}; s.hist = []; return s; }
  function load(id, reset) {
    lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id; st = null;
    const sv = !reset && ST.labs[lab.id] && ST.labs[lab.id].st; if (sv) { try { st = JSON.parse(sv); } catch (e) { st = null; } }
    if (!st) st = fresh(lab); st.pend = null;
    screen = `Terminal Linux simulé (Ubuntu) : connecté en tant que dimitri sur ${'tssr-pc'}.\nTape help pour la liste des commandes. Tab complète, ↑ rappelle les commandes.\n\n`;
    hpos = st.hist.length; showAll = false; armReset = false; renderLabs(); renderBrief(); paint(); budN = check(); save(); budReset();
  }
  function renderLabs() {
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    q('#lxCount').textContent = `${ok}/${LABS.filter(l => l.tasks.length).length} labs réussis`;
    q('#lxLabs').innerHTML = LABS.map(l => { const s = ST.labs[l.id] || {}, cur = l.id === lab.id;
      const etat = !l.tasks.length ? 'Terminal libre, sans tâche' : s.done ? '✓ Réussi' : s.n ? `${s.n}/${l.tasks.length} tâches faites` : 'Pas encore fait';
      return `<button class="sc" data-v="${l.id}"${cur ? ' aria-current="true"' : ''}><span class="tag">Lab ${l.n}${l.niv ? ' · niveau ' + l.niv : ''}${cur ? ' · dernier ouvert' : ''}<\/span><b>${esc(l.titre)}<\/b><small>${etat}<\/small><\/button>`; }).join('');
    qa('#lxLabs .sc').forEach(b => b.onclick = () => { if (b.dataset.v !== lab.id) load(b.dataset.v); openLab(); });
  }
  function openLab() { q('#lxPick').hidden = true; q('#lxView').hidden = false; window.scrollTo({ top: 0 }); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  q('#lxBack').onclick = () => { renderLabs(); q('#lxView').hidden = true; q('#lxPick').hidden = false; window.scrollTo({ top: 0 }); };
  q('#lxPick').addEventListener('labs', renderLabs);

  // Tâche en cours (affichée seule au-dessus du terminal sur téléphone)
  let curF = -2, curN = null, full = false;
  function curReset() { curF = -2; curN = null; full = !lab.tasks.length; q('#lxCurR').textContent = 'Recommencer ce lab'; q('#lxView').classList.toggle('full', full); q('#lxAll').textContent = 'Voir toutes les tâches et le schéma'; }
  function curTask() {
    const box = q('#lxCur'); if (!lab.tasks.length) { box.hidden = true; return; } box.hidden = false;
    const res = qa('#lxTasks li[data-i]').map(li => li.classList.contains('ok')), f = res.indexOf(false), n = res.filter(Boolean).length;
    const gained = curN != null && n > curN; curN = n;
    q('#lxCurE').textContent = `Lab ${lab.n} · ` + (f < 0 ? 'terminé' : `tâche ${f + 1}/${res.length}`) + (gained ? ' · ✓ tâche validée' : '');
    if (f === curF) return; curF = f;
    q('#lxCurT').textContent = f < 0 ? '✓ Lab réussi : toutes les tâches sont validées.' : lab.tasks[f][0];
    q('#lxCurH').hidden = f < 0; q('#lxCurH').textContent = 'Indice'; q('#lxCurP').hidden = true; q('#lxCurP').textContent = f < 0 ? '' : lab.tasks[f][1];
  }
  q('#lxCurH').onclick = () => { const h = q('#lxCurP'); h.hidden = !h.hidden; q('#lxCurH').textContent = h.hidden ? 'Indice' : 'Cacher l\'indice'; };
  q('#lxCurR').onclick = () => { q('#lxReset').click(); q('#lxCurR').textContent = q('#lxReset').textContent; };
  q('#lxAll').onclick = () => { full = !full; q('#lxView').classList.toggle('full', full); q('#lxAll').textContent = full ? 'Masquer le détail' : 'Voir toutes les tâches et le schéma'; };
  // Clavier ouvert sur téléphone : garder la ligne de saisie visible.
  inp.addEventListener('focus', () => { if (innerWidth < 1024) setTimeout(() => inp.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350); });
  function renderBrief() {
    curReset();
    q('#lxTitle').textContent = `Lab ${lab.n} · ${lab.titre}`;
    q('#lxLvl').innerHTML = `Niveau ${lab.niv}<span class="d" aria-hidden="true">${'●'.repeat(lab.niv)}${'○'.repeat(5 - lab.niv)}<\/span>`;
    q('#lxIntro').textContent = lab.intro; q('#lxSrc').textContent = lab.src ? 'Notions : ' + lab.src + ' · commandes : notions générales (hors cours)' : '';
    q('#lxTasks').innerHTML = lab.tasks.map(([t, h], i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${esc(t)}<\/span><button class="link hb" data-i="${i}">Indice<\/button><pre class="hint" hidden>${esc(h)}<\/pre><\/li>`).join('') || '<li class="free">Pas de tâche : essaie ce que tu veux (help pour la liste).<\/li>';
    qa('#lxTasks .hb').forEach(b => b.onclick = () => { const p = b.parentElement.querySelector('.hint'); p.hidden = !p.hidden; b.textContent = p.hidden ? 'Indice' : 'Cacher'; });
    q('#lxSol').hidden = !lab.tasks.length; q('#lxSol').textContent = 'Voir toutes les solutions'; q('#lxReset').textContent = 'Recommencer ce lab';
  }
  /* commandes tapées en couleur (14/12/2026) */
  const tFmt = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/\u0001([^\u0002\n]*)\u0002([^\n]*)/g, (m, p, c) => p + (c ? '<span class="tcmd">' + c + '<\/span>' : '')); 
  function paint() { out.innerHTML = tFmt(screen); ps.textContent = S.prompt(st); inp.type = st.pend && st.pend.secret ? 'password' : 'text'; out.scrollTop = out.scrollHeight; }
  function write(s) { screen += s; const L = screen.split('\n'); if (L.length > 600) screen = L.slice(-600).join('\n'); }
  function check() {
    if (!lab.tasks.length) { q('#lxProg').textContent = ''; q('#lxDone').hidden = true; curTask(); return 0; }
    let n = 0; lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(st); } catch (e) { } if (r) n++; const li = q(`#lxTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    const all = n === lab.tasks.length; q('#lxProg').textContent = `${n}/${lab.tasks.length} tâches` + (all ? ' · Lab réussi ✓' : ''); q('#lxDone').hidden = !all; curTask();
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  function run(raw) {
    const secret = st.pend && st.pend.secret; write('\u0001' + S.prompt(st) + '\u0002' + (secret ? '' : raw) + '\n');
    const b = { pend: !!st.pend };
    const r = S.exec(st, raw); if (r.clear) screen = ''; else if (r.out) write(r.out.replace(/\n?$/, '\n'));
    hpos = st.hist.length; inp.value = ''; paint(); const n0 = budN, n1 = check(); save();
    let tip = ''; try { tip = LL.coach(st, b, raw, r.out); } catch (e) { } budAfter(raw, tip, n0, n1);
  }
  /* ---------- Bip, le coach des labs Linux ---------- */
  const bud = q('#lxBuddy'), bubble = q('#lxCoach'), acts = q('#lxBudActs');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const CHEERS = ['Bien joué !', 'Super !', 'Validé, bravo !', 'Excellent !', 'Parfait !', 'Ça avance bien !'];
  const ASTUCES = ['Tab complète les noms de commandes, de fichiers et de dossiers : moins de fautes de frappe.', 'pwd dit où tu es, ls ce qu\'il y a ici : en cas de doute, commence par ces deux-là.', 'Linux fait la différence entre majuscules et minuscules : Fichier.txt et fichier.txt sont deux fichiers différents.', 'ls -l affiche les droits : d = dossier, puis rwx pour le propriétaire, le groupe et les autres.', 'Droits en chiffres : r = 4, w = 2, x = 1. On additionne : 7 = rwx, 5 = r-x, 4 = r--.', '> écrase le fichier, >> ajoute à la fin : attention à ne pas tout effacer avec >.', 'sudo devant une commande l\'exécute en root (l\'administrateur). On l\'utilise seulement quand c\'est nécessaire.', 'Les flèches ↑ et ↓ rappellent tes commandes : pratique pour corriger une faute sans tout retaper.', '~ veut dire ton dossier personnel, . le dossier où tu es, .. le dossier au-dessus.', 'Rien ne s\'affiche quand tu tapes un mot de passe : c\'est normal, tape-le puis Entrée.'];
  function say(text, mood) { bubble.textContent = text; bud.dataset.mood = mood || 'neutral'; bud.classList.remove('hop'); void bud.offsetWidth; bud.classList.add('hop'); }
  const curIdx = () => qa('#lxTasks li[data-i]').findIndex(li => !li.classList.contains('ok'));
  function budReset() { budTip = ''; budH = 0; budHT = -1; budOops = false; acts.hidden = true; q('#lxBudFace').setAttribute('aria-expanded', 'false');
    say(!lab.tasks.length ? 'Salut, je suis Bip ! Ici c\'est le bac à sable : essaie ce que tu veux (help pour la liste), je t\'explique les erreurs.' : budN ? `Re-bonjour ! On reprend le lab ${lab.n} là où tu l'avais laissé.` : 'Salut, je suis Bip ! Je regarde ce que tu tapes : si une commande échoue, je t\'explique pourquoi. Touche-moi si tu bloques.', budN ? 'happy' : 'neutral'); }
  function budAfter(raw, tip, n0, n1) {
    budN = n1;
    if (lab.tasks.length && n1 === lab.tasks.length && n0 < n1) { budOops = false; say('🏆 Lab réussi, bravo !' + (tip ? '\n(Et ce refus était voulu : ' + tip + ')' : ''), 'happy'); return; }
    if (n1 > n0) { budOops = false; const f = curIdx(); say(CHEERS[n1 % CHEERS.length] + (tip ? ' Ce refus était justement voulu : ' + tip : '') + (f >= 0 ? `\nTâche suivante : ${lab.tasks[f][0]}` : ''), 'happy'); return; }
    if (tip) { budTip = tip; budOops = true; say('Oups ! ' + tip, 'oops'); try { const f = curIdx(); window.TSSRErr && window.TSSRErr({ k: 'linux', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && lab.tasks[f] ? lab.tasks[f][0] : '' }); } catch (e) {} return; }
    if (budOops && raw.trim()) { budOops = false; say('Ça, c\'est passé 👍 Continue.', 'neutral'); }
  }
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (a === 'bloque') { if (!T.length) { say('Pas de consigne ici. Commence par pwd et ls, puis help pour la liste des commandes.', 'think'); return; } if (f < 0) { say('Toutes les tâches sont faites ! Tu peux recommencer le lab pour t\'entraîner encore.', 'happy'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } budH = Math.min(2, budH + 1);
      say(budH === 1 ? `Pas de panique ! ${LL.rappel(T[f])}\n\nSi tu bloques encore, appuie de nouveau sur « Je bloque ».` : `D'accord, voici la commande attendue :\n${LL.solExplain(T[f])}`, 'think'); return; }
    if (a === 'pourquoi') { say(budTip ? `Ta dernière erreur :\n${budTip}` : 'Pour l\'instant, je n\'ai rien vu de faux. Si une commande ne fait pas ce que tu veux, retape-la : je regarderai.', 'think'); return; }
    if (a === 'notion') { say(lab.intro + (lab.src ? `\n\n(Notions de ton ${lab.src}.)` : ''), 'neutral'); return; }
    if (a === 'ou') { if (!T.length) { say('Ici, pas de tâche : c\'est le bac à sable.', 'neutral'); return; } const n = T.length - qa('#lxTasks li[data-i]').filter(li => !li.classList.contains('ok')).length;
      say(f < 0 ? `Tout est fait : ${n}/${T.length} tâches. 🏆` : `Tu as validé ${n} tâche${n > 1 ? 's' : ''} sur ${T.length}. Maintenant, tâche ${f + 1} : ${T[f][0]}`, n ? 'happy' : 'neutral'); return; }
    if (a === 'astuce') say('Astuce : ' + ASTUCES[Math.floor(Math.random() * ASTUCES.length)], 'happy');
  }
  q('#lxBudFace').onclick = () => { acts.hidden = !acts.hidden; q('#lxBudFace').setAttribute('aria-expanded', String(!acts.hidden)); if (!acts.hidden) say('Oui ? Qu\'est-ce que je peux faire pour toi ?', 'happy'); };
  qa('#lxBudActs .chip').forEach(b => b.onclick = () => budAct(b.dataset.b));
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); run(inp.value); return; }
    if (e.key === 'Tab') { e.preventDefault(); if (!st.pend) inp.value = S.complete(st, inp.value); return; }
    if ((e.key === 'c' || e.key === 'C') && e.ctrlKey) { e.preventDefault(); write(S.prompt(st) + inp.value + '^C\n'); inp.value = ''; st.pend = null; paint(); return; }
    if ((e.key === 'l' || e.key === 'L') && e.ctrlKey) { e.preventDefault(); screen = ''; paint(); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = st.hist; hpos = Math.max(0, Math.min(h.length, hpos + (e.key === 'ArrowUp' ? -1 : 1))); inp.value = h[hpos] || ''; }
  });
  out.addEventListener('click', () => { if (!getSelection().toString()) inp.focus(); });
  q('#lxTab').onclick = () => { if (!st.pend) inp.value = S.complete(st, inp.value); inp.focus(); };
  q('#lxUp').onclick = () => { inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); inp.focus(); };
  q('#lxCtc').onclick = () => { inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', ctrlKey: true })); inp.focus(); };
  q('#lxClr').onclick = () => { screen = ''; paint(); inp.focus(); };
  q('#lxHelp').onclick = () => { run('help'); inp.focus(); };
  q('#lxSol').onclick = () => { showAll = !showAll; qa('#lxTasks .hint').forEach(p => p.hidden = !showAll); qa('#lxTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#lxSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#lxReset').onclick = () => { if (!armReset) { armReset = true; q('#lxReset').textContent = 'Confirmer : tout effacer'; return; } load(lab.id, true); };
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
function newDev(kind, id) {
  const d = { id, kind, mode: 'user', cur: null, pend: null, seen: {}, startup: null };
  Object.assign(d, defaults(kind));
  return d;
}
function defaults(kind) {
  const d = { hostname: kind === 'router' ? 'Router' : 'Switch', secret: null, enpw: null, dl: true, pwenc: false, banner: null, con: { pw: null, login: false }, vty: { pw: null, login: false, transport: 'all', acl: null }, ifs: {}, routes: [], rip: null, vlans: null, gw: null, ospf: null, acls: {}, nat: { statics: [], dyn: [], pools: {} }, users: {}, dom: null, rsa: null, ssh: { v: null }, dhcp: { excl: [], pools: {} }, stp: { mode: 'pvst', prio: {} }, eigrp: null };
  if (kind === 'router') { for (const n of ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'Serial0/0/0', 'Serial0/0/1']) d.ifs[n] = blankIf(true); }
  else {
    for (let i = 1; i <= 24; i++) d.ifs['FastEthernet0/' + i] = blankIf(false);
    for (const n of ['GigabitEthernet0/1', 'GigabitEthernet0/2']) d.ifs[n] = blankIf(false);
    d.ifs.Vlan1 = blankIf(true);
    d.vlans = { 1: 'default', 1002: 'fddi-default', 1003: 'token-ring-default', 1004: 'fddinet-default', 1005: 'trnet-default' };
  }
  return d;
}
const snap = d => JSON.stringify(CFG.map(k => d[k]));
function loadSnap(d, s) { const dd = s ? JSON.parse(s) : null; const def = defaults(d.kind); CFG.forEach((k, i) => { d[k] = dd && dd[i] !== undefined ? dd[i] : def[k]; }); fixDev(d); d.natx = []; d.natPool = {}; }
// Complète un appareil enregistré avec une version plus ancienne du simulateur.
function fixDev(d) { if (d.kind === 'pc') { if (!d.mac) d.mac = macOf(d.id + ':nic'); return; } const def = defaults(d.kind); for (const k of CFG) if (d[k] === undefined) d[k] = def[k]; if (d.vty.transport === undefined) d.vty.transport = 'all'; if (!d.leases) d.leases = []; const b = blankIf(false); for (const i of Object.values(d.ifs)) for (const k in b) if (i[k] === undefined) i[k] = b[k]; if (!d.natx) d.natx = []; }
function fixup(N) { for (const d of Object.values(N.devs)) fixDev(d); return N; }
const saved = d => d.startup != null && d.startup === snap(d);
function macOf(k) { let h = 0x811c9dc5; for (const c of k) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } const x = h.toString(16).padStart(8, '0'); return '0050.79' + x.slice(0, 2) + '.' + x.slice(2, 6); }
function newPC(id, ip, mask, gw, web) { return { id, kind: 'pc', ip: ip ? ip2n(ip) : null, mask: mask ? ip2n(mask) : null, gw: gw ? ip2n(gw) : null, web: !!web, seen: {}, mac: macOf(id + ':nic'), dhcp: !ip, dns: null, dhcpSrv: null }; }
const isSwPort = (d, n) => d.kind === 'switch' && !n.startsWith('Vlan');
const allowedHas = (al, v) => al == null || al.includes(v);
function parseVlist(s) { const out = []; for (const p of String(s).split(',')) { const m = /^(\d+)(?:-(\d+))?$/.exec(p.trim()); if (!m) return null; const a = +m[1], b = m[2] ? +m[2] : a; if (a < 1 || b > 4094 || b < a) return null; for (let v = a; v <= b; v++) out.push(v); } return out; }
function fmtVlist(l) { if (l == null) return 'all'; const s = [...new Set(l)].sort((a, b) => a - b); const r = []; for (let i = 0; i < s.length; i++) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; r.push(j > i ? s[i] + '-' + s[j] : '' + s[i]); i = j; } return r.join(','); }

/* ---------- Réseau : couche 2, état des interfaces, adresses ---------- */
function linkPeer(N, dev, ifn) { for (const [a, ia, b, ib] of N.links) { if (a === dev && ia === ifn) return [b, ib]; if (b === dev && ib === ifn) return [a, ia]; } return null; }
function side(N, dev, ifn) {
  const d = N.devs[dev];
  if (d.kind === 'pc') return { up: true, untag: dev + ':nic', tag: {} };
  const i = d.ifs[ifn]; if (!i || i.shut) return { up: false };
  if (d.kind === 'router') { const tag = {}; for (const [n, s] of Object.entries(d.ifs)) if (s.encap != null && n.startsWith(ifn + '.') && !s.shut) tag[s.encap] = dev + ':' + n; return { up: true, untag: dev + ':' + ifn, tag }; }
  if (i.mode === 'trunk') { const tag = {}; for (const v of Object.keys(d.vlans).map(Number)) { if (v >= 1002 || v === i.native) continue; if (allowedHas(i.allowed, v)) tag[v] = dev + ':v' + v; } return { up: true, untag: d.vlans[i.native] && allowedHas(i.allowed, i.native) ? dev + ':v' + i.native : null, tag }; }
  return { up: true, untag: d.vlans[i.vlan] ? dev + ':v' + i.vlan : null, tag: {} };
}
function physUp(N, dev, ifn) { const d = N.devs[dev]; const i = d.ifs[ifn]; if (!i || i.shut) return false; const p = linkPeer(N, dev, ifn); return !!p && side(N, p[0], p[1]).up; }
function ifStatus(N, dev, ifn) {
  const d = N.devs[dev], i = d.ifs[ifn];
  if (i.shut) return ['administratively down', 'down'];
  if (ifn.startsWith('Loopback')) return ['up', 'up'];
  if (ifn.includes('.')) { const base = ifn.split('.')[0]; const bs = ifStatus(N, dev, base); return bs[0] === 'up' && bs[1] === 'up' ? ['up', 'up'] : (d.ifs[base].shut ? ['administratively down', 'down'] : ['down', 'down']); }
  if (ifn.startsWith('Vlan')) {
    const v = +ifn.slice(4); if (!d.vlans[v]) return ['up', 'down'];
    const any = Object.keys(d.ifs).filter(n => isSwPort(d, n)).some(n => { const p = d.ifs[n]; if (!physUp(N, dev, n)) return false; return p.mode === 'trunk' ? (allowedHas(p.allowed, v)) : p.vlan === v; });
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
  for (const [a, ia, b, ib] of N.links) { const sa = side(N, a, ia), sb = side(N, b, ib); if (!sa.up || !sb.up) continue; if (sa.untag && sb.untag) u(sa.untag, sb.untag); for (const v in sa.tag) if (sb.tag[v]) u(sa.tag[v], sb.tag[v]); }
  const owners = [];
  for (const d of Object.values(N.devs)) {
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
  for (const d of Object.values(N.devs)) if (d.kind === 'router') C.rt[d.id] = rtable(C, d);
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
  const N = C.N, res = {}; const routers = Object.values(N.devs).filter(d => d.kind === 'router' && d.rip);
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
function ospfCost(d, n) { const i = d.ifs[n]; if (i && i.cost) return i.cost; return n.startsWith('Serial') ? 64 : 1; }
function ospfRid(C, d) { if (d.ospf.rid != null) return d.ospf.rid; const lo = C.owners.filter(o => o.dev === d.id && !o.virt && o.ifn.startsWith('Loopback')).map(o => o.ip); const all = C.owners.filter(o => o.dev === d.id && !o.virt).map(o => o.ip); const l = lo.length ? lo : all; return l.length ? Math.max(...l) : 0; }
function ospfAll(C) {
  const N = C.N, res = { routes: {}, nb: {} }; const rs = Object.values(N.devs).filter(d => d.kind === 'router' && d.ospf);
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
function ifBwDly(n) { if (n.startsWith('Serial')) return [1544, 20000]; if (n.startsWith('Loopback')) return [8000000, 5000]; if (n.startsWith('FastEthernet')) return [100000, 100]; return [1000000, 10]; }
const eMetric = (bw, dly) => 256 * (Math.floor(1e7 / bw) + Math.floor(dly / 10));
const isWild = w => plen((~w) >>> 0) >= 0;
const eMatch = (net, ipn) => ((ipn & ~net.w) >>> 0) === ((net.a & ~net.w) >>> 0);
function eigrpRid(C, d) { if (d.eigrp.rid != null) return d.eigrp.rid; const own = C.owners.filter(o => o.dev === d.id && !o.virt); const lo = own.filter(o => o.ifn.startsWith('Loopback')).map(o => o.ip); const l = lo.length ? lo : own.map(o => o.ip); return l.length ? Math.max(...l) : 0; }
function eigrpAll(C) {
  const N = C.N, res = { routes: {}, nb: {} }; const rs = Object.values(N.devs).filter(d => d.kind === 'router' && d.eigrp);
  const en = {}, tbl = {}, adj = [];
  for (const r of rs) {
    en[r.id] = C.owners.filter(o => o.dev === r.id && !o.virt && r.eigrp.nets.some(n => eMatch(n, o.ip))).map(o => ({ o, passive: r.eigrp.passive.includes(o.ifn) }));
    tbl[r.id] = {}; res.nb[r.id] = [];
    for (const { o } of en[r.id]) { const l = plen(o.mask), [bw, dly] = ifBwDly(o.ifn); tbl[r.id][netOf(o.ip, o.mask) + '/' + l] = { net: netOf(o.ip, o.mask), len: l, bw, dly, local: true }; }
    if (r.eigrp.redist) for (const s of r.routes) {
      const len = plen(s.mask); if (len < 0) continue; let exitIf = null;
      if (s.nh != null) { const o = C.owners.find(x => x.dev === r.id && !x.virt && netOf(s.nh, x.mask) === netOf(x.ip, x.mask)); if (o) exitIf = o.ifn; }
      else if (s.ifn && r.ifs[s.ifn] && ifStatus(N, r.id, s.ifn)[1] === 'up') exitIf = s.ifn;
      if (!exitIf) continue; const [bw, dly] = ifBwDly(exitIf); const k = s.net + '/' + len; if (!tbl[r.id][k]) tbl[r.id][k] = { net: s.net, len, bw, dly, local: true, ext: true };
    }
  }
  for (const r of rs) for (const n of rs) { if (r === n || r.eigrp.as !== n.eigrp.as) continue; for (const a of en[r.id]) for (const b of en[n.id]) { if (a.passive || b.passive) continue; if (C.find(a.o.key) === C.find(b.o.key) && netOf(a.o.ip, a.o.mask) === netOf(b.o.ip, b.o.mask)) { adj.push({ r: r.id, n: n.id, via: b.o.ip, ifn: a.o.ifn }); res.nb[r.id].push({ ip: b.o.ip, ifn: a.o.ifn, as: r.eigrp.as, rid: eigrpRid(C, n) }); } } }
  const conn = {}; for (const r of rs) conn[r.id] = new Set(C.owners.filter(o => o.dev === r.id).map(o => netOf(o.ip, o.mask) + '/' + plen(o.mask)));
  for (let it = 0, ch = true; ch && it < 32; it++) { ch = false;
    for (const { r, n, via, ifn } of adj) for (const [k, e] of Object.entries(tbl[n])) {
      if (e.from === r || conn[r].has(k)) continue; const [b0, d0] = ifBwDly(ifn); const bw = Math.min(e.bw, b0), dly = e.dly + d0, m = eMetric(bw, dly);
      const cur = tbl[r][k]; if (cur && (cur.local || eMetric(cur.bw, cur.dly) <= m)) continue;
      tbl[r][k] = { net: e.net, len: e.len, bw, dly, nh: via, ifn, from: n, ext: !!e.ext }; ch = true;
    } }
  for (const r of rs) res.routes[r.id] = Object.values(tbl[r.id]).filter(e => !e.local).map(e => ({ code: e.ext ? (e.len === 0 ? 'D*EX' : 'D EX') : 'D', net: e.net, len: e.len, nh: e.nh, ifn: e.ifn, metric: eMetric(e.bw, e.dly), ad: e.ext ? 170 : 90 }));
  return res;
}
function eigrpNbKeys(N) { if (!Object.values(N.devs).some(d => d.kind === 'router' && d.eigrp)) return []; const C = build(N); const out = []; for (const [id, l] of Object.entries(C.eigrp.nb)) for (const x of l) out.push([id, x.as, n2ip(x.ip), x.ifn].join('|')); return out; }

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
    let g = null; if (r.ifn) { const o = C.owners.find(x => x.dev === d.id && x.ifn === r.ifn && !x.virt); if (!o) return { fail: true }; g = o.ip; } else { const p = d.nat.pools[r.pool]; if (!p) return { fail: true };
      if (r.overload) g = p.start;
      else { /* NAT dynamique sans overload : une adresse du pool par poste, gardée tant que la traduction existe ; pool épuisé = échec */
        const m = ((d.natPool = d.natPool || {})[r.pool] = d.natPool[r.pool] || {});
        if (m[pkt.src] != null && m[pkt.src] >= p.start && m[pkt.src] <= p.end) g = m[pkt.src];
        else { const used = new Set(Object.values(m)); for (let a = p.start; a <= p.end; a++) if (!used.has(a)) { g = a; break; } if (g == null) return { fail: true, full: true }; m[pkt.src] = g; } } }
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
  for (const d of Object.values(N.devs)) { if (d.kind !== 'router') continue;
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
  if (d.kind === 'switch') { const sv = C.owners.filter(o => o.dev === dev); for (const o of sv) if (netOf(dst, o.mask) === netOf(o.ip, o.mask)) return { key: o.key, target: dst, src: o.ip }; if (d.gw != null) for (const o of sv) if (netOf(d.gw, o.mask) === netOf(o.ip, o.mask)) return { key: o.key, target: d.gw, src: o.ip }; return null; }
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
    if (d.kind === 'router' && inIf) {
      const ii = d.ifs[inIf];
      if (ii && ii.acin && !aclPermit(d, ii.acin, pkt)) return { ok: false, why: 'acl', dev };
      if (ii && ii.nat === 'outside') { const t = natUntrans(C, d, pkt); if (t) Object.assign(pkt, t); }
    }
    if (owns(C, dev, pkt.dst)) return { ok: true, dev, pkt, hops, path };
    const h = hop(C, dev, pkt.dst); if (!h) return { ok: false, why: i === 0 ? 'noroute' : 'drop', dev };
    if (pkt.src == null) pkt.src = h.src;
    if (d.kind === 'router' && !origin) {
      if (inIf && d.ifs[inIf] && d.ifs[inIf].nat === 'inside' && d.ifs[h.ifn].nat === 'outside') { const t = natTrans(C, d, pkt); if (t && t.fail) return { ok: false, why: 'nat', dev }; if (t) Object.assign(pkt, t); }
      const oi = d.ifs[h.ifn]; if (oi && oi.acout && !aclPermit(d, oi.acout, pkt)) return { ok: false, why: 'acl', dev };
    }
    const seg = C.find(h.key);
    let nx = C.owners.find(o => o.ip === h.target && C.find(o.key) === seg && o.dev !== dev);
    // GLBP : le PC envoie à l'adresse MAC du forwarder que la passerelle virtuelle lui a donnée (round-robin)
    if (nx && nx.fhrp && d.kind === 'pc' && d.glbpFwd && d.glbpFwd[h.target] != null) { const g = fhrpOf(C, h.target, seg); const fw = g && g.fwd && g.fwd[d.glbpFwd[h.target] - 1]; const who = fw ? fw.actual : g && g.active; const o2 = who && C.owners.find(o => o.dev === who && !o.virt && C.find(o.key) === seg); if (o2) nx = o2; }
    if (!nx) return { ok: false, why: 'arp', dev, path };
    if (C.N.devs[nx.dev].kind === 'router') { const ri = C.N.devs[nx.dev].ifs[nx.ifn]; path.push(owns(C, nx.dev, pkt.dst) ? pkt.dst : ri && ri.ip != null ? ri.ip : nx.ip); }
    if (C.N.devs[nx.dev].kind === 'router' && !owns(C, nx.dev, pkt.dst)) hops++;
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
  const a = deliver(C, from, pkt); let ok = a.ok;
  if (ok && proto === 'tcp') { const t = N.devs[a.dev]; if (!((t.kind === 'pc' && t.web && opt.dport === 80) || (t.kind !== 'pc' && (opt.dport === 22 || opt.dport === 23)))) ok = false; }
  if (ok && a.pkt.src != null && !(a.dev === from)) { const back = deliver(C, a.dev, { src: a.pkt.dst, dst: a.pkt.src, proto, sport: a.pkt.dport, dport: a.pkt.sport }); ok = back.ok; }
  if (opt.record) for (const l of C.natLog) { const r = N.devs[l.dev]; if (!r.natx) r.natx = []; if (!l.stat) { r.natx.push(l); r.natx = r.natx.slice(-12); } }
  return { ok, hops: a.hops || 0, why: a.why, at: a.dev, path: a.path || [] };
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
  const mode = d.mode; const list = (CMD[mode] || []).filter(c => !c.kind || c.kind === d.kind);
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
  const toks = tokenize(raw); const list = (CMD[d.mode] || []).filter(c => !c.kind || c.kind === d.kind);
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
  const list = (CMD[d.mode] || []).filter(c => !c.kind || c.kind === d.kind); let alive = list;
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
function fhKeys(N) { const out = {}; if (!Object.values(N.devs).some(d => d.kind === 'router' && Object.values(d.ifs).some(i => i.hsrp || i.glbp))) return out; const C = build(N);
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
function exec(N, devId, raw) {
  const d = N.devs[devId];
  if (d.pend) { const p = d.pend; d.pend = null; return p.fn(raw); }
  if (d.kind === 'pc') return pcExec(N, d, raw);
  if (/^\s*\^z\s*$/i.test(raw)) raw = 'end';
  { const pm = /^(.*?\S)\s*\|\s*(\S+)\s+(.+)$/.exec(raw); if (pm && !/\?\s*$/.test(raw) && /^\s*(do\s+)?(sh|sho|show|more)\b/i.test(pm[1])) {
    const fk = ['include', 'exclude', 'begin', 'section'].find(k => k.startsWith(pm[2].toLowerCase()));
    if (!fk) return { out: `${' '.repeat(raw.indexOf('|') + 2 + prompt(d, N).length)}^\n% Invalid input detected at '^' marker.` };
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
  if (m.err === 'invalid') { const first = (raw.trim().split(/\s+/)[0] || '').toLowerCase(); const tip = d.mode !== 'priv' && d.mode !== 'user' && first.length >= 2 && ('show'.startsWith(first) || 'ping'.startsWith(first) || 'copy'.startsWith(first) || 'write'.startsWith(first)) ? '\n(Astuce : en mode configuration, ajoute « do » devant : do ' + raw.trim() + ')' : ''; const real = /^(no\s+)?(ipv6|vtp|channel-group|etherchannel|ntp|lldp|cdp|snmp-server|aaa|logging\s+\d|show\s+(ipv6|vtp|etherchannel|lldp|ntp|cdp\s+neighbors\s+detail|processes|memory|logging|ip\s+cache|tech)|debug|undebug|archive|crypto\s+pki|radius|tacacs|license|boot|config-register|monitor\s+session|errdisable|udld|storm-control|power)\b/i.test(raw.trim()) && !tip ? '\n(Simulateur : cette commande existe sur un vrai Cisco, mais elle n’est pas simulée ici. Ce n’est pas une faute de frappe.)' : ''; return { out: ' '.repeat(prompt(d).length + m.pos) + '^\n% Invalid input detected at \'^\' marker.' + tip + real, caret: true }; }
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
  ['show ip route', (N, d) => d.kind === 'router' ? sir(N, d) : (d.gw != null ? 'Default gateway is ' + n2ip(d.gw) + '\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty' : 'Default gateway is not set\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty')],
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
/* --- Ajouts du 15/12/2026 (Dimitri : « le terminal n'est pas terrible ») : commandes IOS courantes qui étaient refusées.
   Formats repris de la sortie IOS 15 ; valeurs de compteurs simplifiées (pas de trafic simulé). --- */
const ifLong = n => n;
function sIf1(N, d, n) { const i = d.ifs[n]; if (!i) return null; const [a, l] = ifStatus(N, d.id, n); const mac = macOf(d.id + ':' + n), ser = n.startsWith('Serial'), lo = n.startsWith('Loopback'), vl = n.startsWith('Vlan');
  const [bw0, dly0] = ifBwDly(n); const bw = i.bw || bw0;
  const L = [`${n} is ${a}, line protocol is ${l}`, `  Hardware is ${ser ? 'GT96K Serial' : lo ? 'Loopback' : vl ? 'EtherSVI' : n.startsWith('Fast') ? 'Fast Ethernet' : 'CN Gigabit Ethernet'}${ser || lo ? '' : `, address is ${mac} (bia ${mac})`}`];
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
add('priv', 'show flash', (N, d) => d.kind === 'router' ? '-#- --length-- -----date/time------ path\n1     68831808 Dec 15 2026 08:00:00 +00:00 c1900-universalk9-mz.SPA.151-4.M4.bin\n\n187527168 bytes available (68836352 bytes used)' : 'Directory of flash:/\n\n    2  -rwx     4414921   Mar 1 1993 00:00:00 +00:00  c2960-lanbasek9-mz.150-2.SE4.bin\n    3  -rwx         736   Mar 1 1993 00:00:00 +00:00  vlan.dat\n\n64016384 bytes total (59601463 bytes free)');
function sArp(N, d) { const L = ['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'];
  for (const n of physIfs(d)) { const i = d.ifs[n]; if (i.ip == null || ifStatus(N, d.id, n)[1] !== 'up') continue; L.push(`Internet  ${n2ip(i.ip).padEnd(17)}-          ${macOf(d.id + ':' + n)}  ARPA   ${n}`);
    for (const o of Object.values(N.devs)) { if (o.id === d.id) continue; const ips = o.kind === 'pc' ? (o.ip != null ? [[o.ip, macOf(o.id + ':nic')]] : []) : Object.entries(o.ifs).filter(([, j]) => j.ip != null).map(([m, j]) => [j.ip, macOf(o.id + ':' + m)]);
      for (const [ip, mac] of ips) if (netOf(ip, i.mask) === netOf(i.ip, i.mask) && (o.kind !== 'pc' || ifStatus(N, d.id, n)[1] === 'up')) L.push(`Internet  ${n2ip(ip).padEnd(17)}0          ${mac}  ARPA   ${n}`); } }
  return L.join('\n'); }
add('user priv', 'show ip arp', (N, d) => { d.seen['show ip arp'] = true; return sArp(N, d); }, 'router'); add('user priv', 'show arp', (N, d) => { d.seen['show ip arp'] = true; return sArp(N, d); });
add('priv', 'traceroute A.B.C.D', (N, d, [ip]) => { const r = ping(N, d.id, ip); d.seen['traceroute ' + ip] = r.ok; d.arpSeen = d.arpSeen || {}; const hops = (r.path || []).map(x => typeof x === 'number' ? n2ip(x) : x); if (r.ok && hops[hops.length - 1] !== ip) hops.push(ip);
  for (const h of hops.slice(0, 1)) d.arpSeen[h] = 1;
  const L = hops.map((h, k) => `  ${k + 1} ${h} ${k ? '1 msec 0 msec 1 msec' : '0 msec 0 msec 0 msec'}`); if (!r.ok) for (let k = hops.length; k < hops.length + 3; k++) L.push(`  ${k + 1}  *  *  *`);
  return `Type escape sequence to abort.\nTracing the route to ${ip}\nVRF info: (vrf in name/id, vrf out name/id)\n${L.join('\n')}`; });
add('user priv', 'terminal length N', () => ''); add('user priv', 'terminal no monitor', () => ''); add('priv', 'terminal monitor', () => '');
/* interface : vitesse, duplex, bande passante (gardés et affichés dans show running-config) */
add('if swport ifr', 'speed WORD', (N, d, [v]) => { if (!/^(10|100|1000|auto)$/.test(v)) return '% Invalid input detected at \'^\' marker.'; return forIfs(N, d, i => { i.speed = v === 'auto' ? null : v; }); });
add('if swport ifr', 'duplex WORD', (N, d, [v]) => { if (!/^(full|half|auto)$/.test(v)) return '% Invalid input detected at \'^\' marker.'; return forIfs(N, d, i => { i.duplex = v === 'auto' ? null : v; }); });
add('if subif', 'bandwidth N', (N, d, [v]) => { if (+v < 1 || +v > 10000000) return '% Invalid input detected at \'^\' marker.'; d.ifs[d.cur].bw = +v; return ''; }, 'router');
add('if subif', 'no bandwidth', (N, d) => { d.ifs[d.cur].bw = null; return ''; }, 'router');
/* VLAN en liste : vlan 20,30 ou vlan 10-12 */
add('conf vlan', 'vlan VLIST', (N, d, [x]) => { const L = parseVlist(x); if (!L || L.some(v => v < 1 || v > 4094)) return '% Invalid input detected at \'^\' marker.'; for (const v of L) if (!d.vlans[v]) d.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); d.cur = L[0]; d.vrange = L; setMode(d, 'vlan'); return ''; }, 'switch');
/* lignes de sécurité courantes du cours (gardées dans la running-config) */
add('conf', 'security passwords min-length N', (N, d, [v]) => { if (+v < 0 || +v > 16) return '% Invalid input detected at \'^\' marker.'; d.minlen = +v; return ''; });
add('conf', 'login block-for N attempts N within N', (N, d, [a, b, c]) => { d.blockfor = [a, b, c].join(' '); return ''; });
add('line', 'history size N', () => '');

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
add('conf', 'enable secret WORD', (N, d, [s]) => { d.secret = s; return ''; });
add('conf', 'enable password WORD', (N, d, [s]) => { d.enpw = s; return ''; });
add('conf', 'no enable secret', (N, d) => { d.secret = null; return ''; });
add('conf', 'no enable password', (N, d) => { d.enpw = null; return ''; });
add('conf', 'no ip domain-lookup', (N, d) => { d.dl = false; return ''; });
add('conf', 'ip domain-lookup', (N, d) => { d.dl = true; return ''; });
add('conf', 'service password-encryption', (N, d) => { d.pwenc = true; return ''; });
add('conf', 'no service password-encryption', (N, d) => { d.pwenc = false; return ''; });
add('conf', 'banner motd LINE', (N, d, [l]) => { const t = l.trim(); const c = t[0]; const e = t.indexOf(c, 1); d.banner = (e > 0 ? t.slice(1, e) : t.slice(1)).trim(); return ''; });
add('conf', 'no banner motd', (N, d) => { d.banner = null; return ''; });
function enterIf(N, d, name) {
  const p = parseIf(name); if (!p) return '% Invalid interface';
  let n = p.base;
  if (p.type === 'Vlan') { if (d.kind !== 'switch') return '% Invalid input detected at \'^\' marker.'; const v = +p.base.slice(4); if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; if (!d.ifs[n]) d.ifs[n] = blankIf(true); d.cur = n; setMode(d, 'svi'); return ''; }
  if (p.type === 'Loopback') { if (d.kind !== 'router') return '% Invalid input detected at \'^\' marker.'; if (!d.ifs[n]) d.ifs[n] = Object.assign(blankIf(false)); d.cur = n; setMode(d, 'if'); return ''; }
  if (!d.ifs[n]) return '% Invalid input detected at \'^\' marker.';
  if (p.sub != null) { if (d.kind !== 'router') return '% Invalid input detected at \'^\' marker.'; n = n + '.' + p.sub; if (!d.ifs[n]) d.ifs[n] = Object.assign(blankIf(false)); d.cur = n; setMode(d, 'subif'); return ''; }
  d.cur = n; setMode(d, d.kind === 'switch' ? 'swport' : 'if'); return '';
}
add('conf if subif swport svi ifr', 'interface IF', (N, d, [n]) => enterIf(N, d, n));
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
add('conf vlan', 'vlan N', (N, d, [v]) => { v = +v; if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; if (v >= 1002 && v <= 1005) return `Default VLAN ${v} may not have its name changed.`; if (!d.vlans[v]) d.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); d.cur = v; setMode(d, 'vlan'); return ''; }, 'switch');
add('conf', 'no vlan N', (N, d, [v]) => { v = +v; if (v === 1 || (v >= 1002 && v <= 1005)) return `%Default VLAN ${v} may not be deleted.`; delete d.vlans[v]; return ''; }, 'switch');
add('vlan', 'name WORD', (N, d, [n]) => { d.vlans[d.cur] = n.slice(0, 32); return ''; }, 'switch');
add('conf', 'router rip', (N, d) => { if (!d.rip) d.rip = { v: null, nets: [], noauto: false, passive: [] }; setMode(d, 'router'); return ''; }, 'router');
add('conf', 'no router rip', (N, d) => { d.rip = null; return ''; }, 'router');
add('router', 'version N', (N, d, [v]) => { if (v !== '1' && v !== '2') return '% Invalid input detected at \'^\' marker.'; d.rip.v = +v; return ''; });
add('router', 'no version', (N, d) => { d.rip.v = null; return ''; });
add('router', 'network A.B.C.D', (N, d, [a]) => { const n = ip2n(a); const c = netOf(n, pmask(cfulLen(n))); if (!d.rip.nets.includes(c)) d.rip.nets.push(c); return ''; });
add('router', 'no network A.B.C.D', (N, d, [a]) => { const n = ip2n(a); const c = netOf(n, pmask(cfulLen(n))); d.rip.nets = d.rip.nets.filter(x => x !== c); return ''; });
add('router', 'no auto-summary', (N, d) => { d.rip.noauto = true; return ''; });
add('router', 'auto-summary', (N, d) => { d.rip.noauto = false; return ''; });
add('router', 'passive-interface IF', (N, d, [n]) => { const p = parseIf(n); if (p && !d.rip.passive.includes(p.base)) d.rip.passive.push(p.base); return ''; });
add('conf', 'line console N', (N, d, [n]) => { if (n !== '0') return '% Invalid input detected at \'^\' marker.'; d.cur = 'con'; setMode(d, 'line'); return ''; });
add('conf', 'line vty N N', (N, d, [a, b]) => { if (+a > +b || +b > 15) return '% Invalid input detected at \'^\' marker.'; d.cur = 'vty'; d.vty.last = +b; setMode(d, 'line'); return ''; });
add('line', 'password WORD', (N, d, [p]) => { d[d.cur].pw = p; return ''; });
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
add('priv', 'clear ip nat translation *', (N, d) => { d.natx = []; d.natPool = {}; d.seen['clear ip nat translation'] = true; return ''; }, 'router');
add('priv', 'show ip nat statistics', (N, d) => { d.seen['show ip nat statistics'] = true; const ins = Object.keys(d.ifs).filter(n => d.ifs[n].nat === 'inside'), out = Object.keys(d.ifs).filter(n => d.ifs[n].nat === 'outside'), nd = Object.values(d.natPool || {}).reduce((a, m) => a + Object.keys(m).length, 0);
  const L = ['Total active translations: ' + (d.nat.statics.length + nd + (d.natx || []).length) + ' (' + d.nat.statics.length + ' static, ' + (nd + (d.natx || []).length) + ' dynamic)', 'Outside interfaces:', '  ' + (out.join(', ') || '(aucune)'), 'Inside interfaces:', '  ' + (ins.join(', ') || '(aucune)'), 'Dynamic mappings:'];
  for (const r of d.nat.dyn) { L.push('-- Inside Source', '[Id: 1] access-list ' + r.acl + (r.ifn ? ' interface ' + r.ifn : ' pool ' + r.pool) + (r.overload ? ' overload' : '') + ' refcount ' + ((d.natx || []).length)); const p = r.pool && d.nat.pools[r.pool]; if (p) { const n = p.end - p.start + 1, a = Object.keys((d.natPool || {})[r.pool] || {}).length; L.push(' pool ' + r.pool + ': netmask ' + n2ip(p.mask), '\tstart ' + n2ip(p.start) + ' end ' + n2ip(p.end), '\ttype generic, total addresses ' + n + ', allocated ' + a + ' (' + Math.round(100 * a / n) + '%), misses 0'); } }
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
function dhcpRequest(N, pc) {
  const C = build(N); const seg = C.find(pc.id + ':nic');
  for (const o of C.owners.filter(x => !x.virt && C.find(x.key) === seg)) {
    const r = N.devs[o.dev]; if (r.kind !== 'router') continue;
    let l = allocate(N, C, r, o.ip, pc); if (l) return l;
    const h = r.ifs[o.ifn].helper;
    if (h != null) { const so = C.owners.find(x => x.ip === h && !x.virt); if (!so || N.devs[so.dev].kind !== 'router') continue; if (!ping(N, r.id, h).ok) continue; l = allocate(N, C, N.devs[so.dev], o.ip, pc); if (l) return l; }
  }
  return null;
}
/* --- Utilisateurs, SSH, Telnet --- */
add('conf', 'ip domain-name WORD', (N, d, [n]) => { d.dom = n; return ''; });
add('conf', 'ip domain name WORD', (N, d, [n]) => { d.dom = n; return ''; });
add('conf', 'username WORD secret WORD', (N, d, [u, p]) => { d.users[u] = { pw: p, secret: true }; return ''; });
add('conf', 'username WORD password WORD', (N, d, [u, p]) => { d.users[u] = { pw: p, secret: false }; return ''; });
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
add('swport ifr', 'switchport mode trunk', (N, d) => { forIfs(N, d, i => { if (i.ps) return; i.mode = 'trunk'; i.mset = true; }); return ''; });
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

/* ---------- Affichages ---------- */
function runCfg(N, d, startup) {
  const L = []; const p = s => L.push(s);
  p(startup ? 'Using 1 bytes' : 'Building configuration...'); p(''); p(startup ? '' : 'Current configuration : 1 bytes'); p('!'); p('version ' + (d.kind === 'router' ? '15.1' : '15.0'));
  p(d.pwenc ? 'service password-encryption' : 'no service password-encryption'); p('!'); p('hostname ' + d.hostname); p('!');
  if (d.secret) p('enable secret 5 ' + secretHash(d.secret));
  if (d.enpw) p('enable password ' + (d.pwenc ? '7 ' + encPw(d.enpw) : d.enpw));
  if (d.minlen != null) p('security passwords min-length ' + d.minlen);
  p('!'); if (!d.dl) { p('no ip domain-lookup'); p('!'); }
  if (d.blockfor) { p('login block-for ' + d.blockfor.replace(/^(\S+) (\S+) (\S+)$/, '$1 attempts $2 within $3')); p('!'); }
  if (d.dom) { p('ip domain-name ' + d.dom); p('!'); }
  if (d.dhcp && (d.dhcp.excl.length || Object.keys(d.dhcp.pools).length)) { for (const [a, b] of d.dhcp.excl) p('ip dhcp excluded-address ' + n2ip(a) + (b !== a ? ' ' + n2ip(b) : '')); p('!'); for (const [n, pl] of Object.entries(d.dhcp.pools)) { p('ip dhcp pool ' + n); if (pl.net != null) p(' network ' + n2ip(pl.net) + ' ' + n2ip(pl.mask)); if (pl.gw != null) p(' default-router ' + n2ip(pl.gw)); if (pl.dns != null) p(' dns-server ' + n2ip(pl.dns)); if (pl.domain) p(' domain-name ' + pl.domain); p('!'); } }
  for (const [u, x] of Object.entries(d.users || {})) p('username ' + u + (x.secret ? ' secret 5 ' + secretHash(x.pw) : ' password ' + (d.pwenc ? '7 ' + encPw(x.pw) : x.pw)));
  if (d.ssh && d.ssh.v) { p('!'); p('ip ssh version ' + d.ssh.v); }
  if (d.kind === 'switch') { p('!'); p('spanning-tree mode ' + d.stp.mode); for (const [v, pr] of Object.entries(d.stp.prio)) p('spanning-tree vlan ' + v + ' priority ' + pr); }
  p('!');
  if (d.kind === 'switch') { const vs = Object.keys(d.vlans).map(Number).filter(v => v > 1 && v < 1002); for (const v of vs) { p('vlan ' + v); p(' name ' + d.vlans[v]); p('!'); } }
  for (const n of Object.keys(d.ifs).sort(ifSort)) {
    const i = d.ifs[n]; p('interface ' + n); if (i.desc) p(' description ' + i.desc);
    if (isSwPort(d, n)) {
      if (i.mode === 'access' && i.vlan !== 1) p(' switchport access vlan ' + i.vlan);
      if (i.mode === 'trunk') { if (i.tenc) p(' switchport trunk encapsulation dot1q'); if (i.native !== 1) p(' switchport trunk native vlan ' + i.native); if (i.allowed) p(' switchport trunk allowed vlan ' + fmtVlist(i.allowed)); }
      if (i.mode === 'trunk') p(' switchport mode trunk'); else if (i.vlan !== 1 || i.voice || i.mset) p(' switchport mode access');
      if (i.voice) p(' switchport voice vlan ' + i.voice); if (i.nonego) p(' switchport nonegotiate');
      if (i.ps && i.ps.on) { p(' switchport port-security'); if (i.ps.max !== 1) p(' switchport port-security maximum ' + i.ps.max); if (i.ps.viol !== 'shutdown') p(' switchport port-security violation ' + i.ps.viol); if (i.ps.sticky) { p(' switchport port-security mac-address sticky'); for (const m of i.ps.macs) p(' switchport port-security mac-address sticky ' + m); } }
      if (i.duplex) p(' duplex ' + i.duplex); if (i.speed) p(' speed ' + i.speed);
      if (i.portfast) p(' spanning-tree portfast'); if (i.bpdug) p(' spanning-tree bpduguard enable');
    } else {
      if (i.encap != null) p(' encapsulation dot1Q ' + i.encap);
      p(i.ip != null ? ' ip address ' + n2ip(i.ip) + ' ' + n2ip(i.mask) : ' no ip address');
      if (i.helper != null) p(' ip helper-address ' + n2ip(i.helper));
      if (i.acin) p(' ip access-group ' + i.acin + ' in'); if (i.acout) p(' ip access-group ' + i.acout + ' out');
      if (i.nat) p(' ip nat ' + i.nat); if (i.cost) p(' ip ospf cost ' + i.cost);
      for (const [g, c] of Object.entries(i.hsrp || {})) { if (c.ip != null) p(' standby ' + g + ' ip ' + n2ip(c.ip)); if (c.prio != null) p(' standby ' + g + ' priority ' + c.prio); if (c.pre) p(' standby ' + g + ' preempt'); }
      for (const [g, c] of Object.entries(i.glbp || {})) { if (c.ip != null) p(' glbp ' + g + ' ip ' + n2ip(c.ip)); if (c.prio != null) p(' glbp ' + g + ' priority ' + c.prio); if (c.pre) p(' glbp ' + g + ' preempt'); if (c.lb) p(' glbp ' + g + ' load-balancing ' + c.lb); }
      if (i.bw) p(' bandwidth ' + i.bw);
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
  if (d.kind === 'router') { p('ip classless'); for (const r of d.routes) p('ip route ' + n2ip(r.net) + ' ' + n2ip(r.mask) + ' ' + (r.nh != null ? n2ip(r.nh) : r.ifn)); p('!'); }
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
  for (const m of Object.values(d.natPool || {})) for (const [l, g] of Object.entries(m)) L.push('---'.padEnd(5) + n2ip(g).padEnd(22) + n2ip(+l).padEnd(22) + '---'.padEnd(22) + '---');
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
    const key = d.id + ':v' + v; const sws = Object.values(N.devs).filter(x => x.kind === 'switch' && x.vlans && x.vlans[v] && C.find(x.id + ':v' + v) === C.find(key));
    const bid = x => [(x.stp.prio[v] != null ? x.stp.prio[v] : 32768) + v, macOf(x.id + ':bridge')]; const me = bid(d);
    const root = sws.map(x => [x, bid(x)]).sort((a, b) => a[1][0] - b[1][0] || (a[1][1] < b[1][1] ? -1 : 1))[0];
    const isRoot = root[0] === d;
    L.push('VLAN' + String(v).padStart(4, '0'), '  Spanning tree enabled protocol ' + (d.stp.mode === 'rapid-pvst' ? 'rstp' : 'ieee'), '  Root ID    Priority    ' + root[1][0], '             Address     ' + root[1][1].toUpperCase());
    const ports = Object.keys(d.ifs).filter(n => isSwPort(d, n) && physUp(N, d.id, n) && (d.ifs[n].mode === 'trunk' ? allowedHas(d.ifs[n].allowed, v) : d.ifs[n].vlan === v)).sort(ifSort);
    const rootPort = isRoot ? null : ports.find(n => { const p = linkPeer(N, d.id, n); return p && N.devs[p[0]].kind === 'switch'; });
    L.push(isRoot ? '             This bridge is the root' : '             Cost        ' + (rootPort && rootPort.startsWith('Gig') ? 4 : 19) + '\n             Port        ' + (rootPort ? (Object.keys(d.ifs).indexOf(rootPort) + 1) + ' (' + rootPort + ')' : ''));
    L.push('  Bridge ID  Priority    ' + me[0] + '  (priority ' + (me[0] - v) + ' sys-id-ext ' + v + ')', '             Address     ' + base.toUpperCase(), '', 'Interface        Role Sts Cost      Prio.Nbr Type', '---------------- ---- --- --------- -------- --------------------------------');
    for (const n of ports) L.push(shortIf(n).padEnd(17) + (n === rootPort ? 'Root' : 'Desg') + ' FWD ' + String(n.startsWith('Gig') ? 4 : 19).padEnd(10) + ('128.' + (Object.keys(d.ifs).indexOf(n) + 1)).padEnd(9) + (d.ifs[n].portfast ? 'P2p Edge' : 'P2p'));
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
  if (/^ipconfig\s+\/renew$/.test(tl)) { if (!d.dhcp) return { out: "L'opération a échoué : cette carte a une adresse IP fixe (DHCP désactivé)." }; const l = dhcpRequest(N, d); if (l) { d.ip = l.ip; d.mask = l.mask; d.gw = l.gw; d.dns = l.dns; d.dhcpSrv = l.srv; d.seen.renewOk = true; } else { d.ip = ip2n('169.254.' + (17 + d.id.length * 13 % 200) + '.' + (20 + d.id.charCodeAt(d.id.length - 1) % 200)); d.mask = ip2n('255.255.0.0'); d.gw = null; d.dns = null; d.dhcpSrv = null; d.seen.renewOk = false; } return pcExec(N, d, 'ipconfig'); }
  if (/^ipconfig\s+\/release$/.test(tl)) { if (d.dhcp) { for (const r of Object.values(N.devs)) if (r.leases) r.leases = r.leases.filter(l => l.mac !== d.mac); d.ip = d.mask = d.gw = d.dns = null; d.dhcpSrv = null; } return pcExec(N, d, 'ipconfig'); }
  const sm = /^ssh\s+(?:-l\s+(\S+)\s+(\S+)|(\S+)@(\S+))$/.exec(t); if (sm) return remoteLogin(N, d, sm[2] || sm[4], 'ssh', sm[1] || sm[3]);
  if (/^ssh\b/.test(tl)) return { out: 'usage: ssh -l <utilisateur> <adresse IP>   (ou ssh utilisateur@adresse)' };
  const tm = /^telnet\s+(\S+)$/.exec(tl); if (tm) return remoteLogin(N, d, tm[1], 'telnet');
  if (!t) return { out: '' };
  if (/^ipconfig(\s+\/all)?$/.test(tl)) return { out: `\nConfiguration IP de Windows\n\nCarte Ethernet Ethernet :\n\n   Adresse physique . . . . . . . . . . . : ${d.mac.replace(/\./g, '').replace(/(..)(?!$)/g, '$1-').toUpperCase()}\n   DHCP activé. . . . . . . . . . . . . . : ${d.dhcp ? 'Oui' : 'Non'}\n   Adresse IPv4. . . . . . . . . . . . . .: ${d.ip != null ? n2ip(d.ip) + (d.ip >>> 16 === 0xA9FE ? '(autoconfiguration APIPA)' : '') : '0.0.0.0'}\n   Masque de sous-réseau. . . . . . . . . : ${d.mask != null ? n2ip(d.mask) : '0.0.0.0'}\n   Passerelle par défaut. . . . . . . . . : ${d.gw != null ? n2ip(d.gw) : ''}\n   Serveur DHCP . . . . . . . . . . . . . : ${d.dhcpSrv ? d.dhcpSrv : ''}\n   Serveurs DNS. . . . . . . . . . . . . .: ${d.dns != null ? n2ip(d.dns) : ''}\n` };
  // Changer l'adresse (et la passerelle) du PC : netsh interface ip set address "Ethernet" static <IP> <masque> <passerelle>
  const ns = /^netsh\s+interface\s+ip(?:v4)?\s+set\s+address\s+(?:name=)?"?[^"]+?"?\s+(?:source=)?static\s+(?:address=)?(\S+)\s+(?:mask=)?(\S+)(?:\s+(?:gateway=)?(\S+))?$/i.exec(t);
  if (ns) { const a = ip2n(ns[1]), mk = ip2n(ns[2]), g = ns[3] ? ip2n(ns[3]) : null; if (a == null || mk == null || plen(mk) < 0 || (ns[3] && g == null)) return { out: 'Le paramètre est incorrect.' }; d.ip = a; d.mask = mk; d.gw = g; d.dhcp = false; d.arp = {}; d.seen['netsh'] = true; return { out: '' }; }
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
  if (c) { if (ip2n(c[1]) == null) return { out: 'curl: (6) Could not resolve host: ' + c[1] }; const r = ping(N, d.id, c[1], { proto: 'tcp', dport: 80, record: true }); d.seen['curl ' + c[1]] = r.ok; return { out: r.ok ? '<html><body><h1>Serveur web TSSR<\/h1><p>La page s\'affiche : HTTP (TCP 80) passe.<\/p><\/body><\/html>' : 'curl: (28) Failed to connect to ' + c[1] + ' port 80: Timed out' }; }
  if (tl === 'help' || tl === '?') return { out: 'Commandes disponibles sur ce PC : ipconfig, ipconfig /renew, ipconfig /release, ping <IP> (ou ping -t <IP>), tracert <IP>, arp -a, arp -d, curl http://<IP>, ssh -l <utilisateur> <IP>, telnet <IP>, netsh interface ip set address "Ethernet" static <IP> <masque> <passerelle>' };
  return { out: `'${t.split(/\s+/)[0]}' n'est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.` };
}

/* ---------- Réseaux de départ ---------- */
function mkNet(devs, links) { const N = { devs: {}, links: [] }; for (const d of devs) N.devs[d.id] = d; N.links = links.map(([a, ia, b, ib]) => [a, canon(N, a, ia), b, canon(N, b, ib)]); return N; }
function canon(N, dev, i) { if (N.devs[dev].kind === 'pc') return 'nic'; const p = parseIf(i); return p.base; }
function preset(N, dev, lines, save = true) { const d = N.devs[dev]; d.mode = 'priv'; for (const l of lines) { exec(N, dev, l); d.pend = null; } d.mode = 'user'; d.cur = null; d.seen = {}; if (save) d.startup = snap(d); }
const R = id => newDev('router', id), SW = id => newDev('switch', id);

return { ip2n, n2ip, parseIf, newDev, newPC, macOf, mkNet, preset, exec: execTop, execRaw: exec, prompt, isDce, plen, pmask, netOf, isWild, eMetric, helpFor, complete, ping, build, snap, saved, ifStatus, R, SW, CMD, match, fixup };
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
  svi: ['S1(config-if)#', "mode de configuration de l'interface VLAN du switch", 'depuis S1(config)# : interface vlan 1'],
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
      if (w.length) { const m = w.includes('priv') && ['conf', 'if', 'subif', 'swport', 'svi', 'ifr', 'line', 'router', 'ospf', 'eigrp', 'vlan', 'dhcp', 'acl'].includes(b.mode) ? 'priv' : w[0]; const M = MODES[m] || MODES.conf;
        T.push(`Cette commande existe, mais pas ici : tu es en ${here}. Elle se tape en ${M[1]} (invite ${promptOf(d, m)}). Pour y aller : ${M[2].replace(/R1|S1/g, d.hostname)}.` + (m === 'priv' && b.mode !== 'user' ? ` Ou, sans quitter la configuration : do ${c}` : '')); }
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
 { id: 'dhcp', off: 1, titre: 'Serveur DHCP pour un LAN', min: 8,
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
/* défis réellement tirés : sans le DHCP tapé dans un routeur (pas vu en cours, 15/12/2026) */
const DEFON = DEFIS.filter(x => !x.off);
const DEFI = { id: 'defi', niv: 3, chrono: true, p: null,
  cur() { return DEFIS.find(x => x.id === this.p) || DEFON[dayIdx() % DEFON.length]; },
  get titre() { const d = this.cur(); return `Défi du jour : ${d.titre} (${d.min} min)`; },
  get intro() { const d = this.cur(); return `${d.intro}\nObjectif : ${d.min} minutes. Le chrono part quand tu ouvres le défi. Pas d'indice pendant les ${d.min / 2} premières minutes : cherche avec ? et les commandes show. Un nouveau défi chaque jour.`; },
  get topo() { return this.cur().topo; }, get devs() { return this.cur().devs; }, get tasks() { return this.cur().tasks; },
  make() { const d = DEFON[dayIdx() % DEFON.length]; this.p = d.id; const N = d.make(); N.params = d.id; N.day = dayIdx(); return N; },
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
  ['Nomme le switch SW1.', 'enable\nconf t\nhostname SW1', N => dv(N, 'SW1').hostname === 'SW1'],
  ['Crée le VLAN 10 nommé COMPTA.', 'vlan 10\nname COMPTA', N => vlanName(N, 'SW1', 10, 'COMPTA')],
  ['Crée le VLAN 20 nommé RH.', 'vlan 20\nname RH', N => vlanName(N, 'SW1', 20, 'RH')],
  ['Mets Fa0/1 et Fa0/2 en mode accès dans le VLAN 10.', 'interface range f0/1-2\nswitchport mode access\nswitchport access vlan 10', N => access(N, 'SW1', 'FastEthernet0/1', 10) && access(N, 'SW1', 'FastEthernet0/2', 10)],
  ['Mets Fa0/3 en mode accès dans le VLAN 20.', 'interface f0/3\nswitchport mode access\nswitchport access vlan 20', N => access(N, 'SW1', 'FastEthernet0/3', 20)],
  ['Vérifie les VLAN.', 'do show vlan brief', N => !!dv(N, 'SW1').seen['show vlan brief']],
  ['Depuis PC1, pingue PC2 (même VLAN : ça doit marcher).', 'Clique sur PC1, puis : ping 192.168.10.2', N => !!dv(N, 'PC1').seen['ping 192.168.10.2']],
  ['Crée le VLAN 99 ADMIN et donne au switch l\'adresse 192.168.99.2/24 dessus.', 'vlan 99\nname ADMIN\ninterface vlan 99\nip address 192.168.99.2 255.255.255.0\nno shutdown', N => vlanName(N, 'SW1', 99, 'ADMIN') && hasIp(N, 'SW1', 'Vlan99', '192.168.99.2', '255.255.255.0') && !I(N, 'SW1', 'Vlan99').shut],
  ['Indique la passerelle du switch : 192.168.99.254.', 'ip default-gateway 192.168.99.254', N => dv(N, 'SW1').gw === ip('192.168.99.254')],
  ['Sauvegarde.', 'end\ncopy run start', N => S.saved(dv(N, 'SW1'))],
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
  ['Sur R1, affiche la table : PC1 et PC2 ont chacun leur adresse publique.', 'show ip nat translations\n(192.168.1.10 → 203.0.113.10 et 192.168.1.20 → 203.0.113.11)', N => stick(N, 'tab2', n => !!dv(n, 'R1').seen['show ip nat translations'] && Object.keys(((dv(n, 'R1').natPool || {}).PUBLIC) || {}).length >= 2)],
  ['Depuis PC3, pingue NET : ça échoue. Le pool est épuisé : il n\'y a que 2 adresses pour 3 postes.', 'Clique sur PC3 : ping 198.51.100.10', N => stick(N, 'pool', n => dv(n, 'PC3').seen['ping 198.51.100.10'] === false && !dv(n, 'R1').nat.dyn.some(r => r.overload))],
  ['Corrige : ajoute overload à la fin de la règle pour que les postes partagent les adresses du pool grâce aux ports (PAT).', 'ip nat inside source list 1 pool PUBLIC overload', N => dv(N, 'R1').nat.dyn.some(r => r.acl === '1' && r.pool === 'PUBLIC' && r.overload), "Retape la même règle avec le mot overload à la fin : elle remplace l'ancienne."],
  ['Vide la table des traductions, puis pingue NET depuis PC3 : cette fois, ça marche.', 'clear ip nat translation *\nClique sur PC3 : ping 198.51.100.10', N => !!dv(N, 'R1').seen['clear ip nat translation'] && dv(N, 'PC3').seen['ping 198.51.100.10'] === true],
  ['Sauvegarde R1.', 'copy run start', N => S.saved(dv(N, 'R1'))],
 ],
},
{
 id: 'dhcp', n: 11, niv: 4, titre: 'Hors cours : DHCP et relais tapés dans un routeur',
 intro: "Hors cours : en cours, le DHCP se règle dans la fenêtre d’un serveur (simulateur réseau, onglet Services). Ce lab montre la version Cisco, à faire seulement par curiosité. Les PC n'ont pas d'adresse : ils attendent un serveur DHCP. R1 sera le serveur pour les deux réseaux. R2 relaiera les demandes de son réseau vers R1 (un broadcast DHCP ne traverse pas un routeur).",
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
 id: 'dep3', n: 15, niv: 5, titre: 'Hors cours : dépannage DHCP sur routeur',
 intro: "Hors cours : DHCP et relais tapés dans un routeur (pas vu en cours). Panne signalée : « PC3 n'a pas d'adresse, et quand il en avait une, il ne sortait pas de son réseau. » R1 est le serveur DHCP des deux réseaux ; R2 relaie. Trouve les 2 erreurs.",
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
   Interface : terminal, appareils, panneau du lab (section #cisco)
   ===================================================================== */
if (typeof document !== 'undefined') (function () {
  const root = document.getElementById('cisco'); if (!root) return;
  const S = CiscoSim, L = CiscoLabs, LABS = CiscoLabs.LABS;
  const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'tssr-cisco'; let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  ST.labs = ST.labs || {};
  const strip = (k, v) => k === 'pend' ? undefined : v;
  const save = () => { try { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { net: JSON.stringify(N, strip) }); localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } };
  let lab = null, N = null, dev = null, outs = {}, hpos = {}, showAll = false, armReset = false;
  const out = q('#ciOut'), inp = q('#ciIn'), ps = q('#ciPs');
  const kindName = { router: 'Routeur', switch: 'Switch', pc: 'PC' };
  /* ---------- Schéma du lab, façon logiciel de simulation (15/12/2026, demande de Dimitri : « que ce soit clair à lire ») ----------
     Dessin original (aucune image de Packet Tracer) calculé à partir du réseau du lab N et redessiné après chaque commande :
     icônes routeur / switch / PC / serveur, nom et modèle, câbles (plein = droit, tirets = croisé, rouge en zigzag = série,
     règle du cours Le câblage réseau p. 11), nom des ports aux deux bouts, voyant par port (▲ vert = up, ■ rouge = down),
     adresses IP configurées, DCE. Mise en page en arbre à partir de la plus longue chaîne de routeurs / switchs. Clic = ouvrir l'appareil. */
  const SHN = n => n.replace(/^GigabitEthernet/, 'Gi').replace(/^FastEthernet/, 'Fa').replace(/^Serial/, 'Se').replace(/^Loopback/, 'Lo').replace(/^Vlan/, 'Vlan');
  const ipTxt = i => i && i.ip != null ? `${S.n2ip(i.ip)}/${S.plen(i.mask)}` : '';
  function schLayout(ids, links) {
    const inf = id => N.devs[id] && N.devs[id].kind !== 'pc', adj = {}; for (const id of ids) adj[id] = [];
    for (const [a, , b] of links) { if (adj[a] && adj[b]) { adj[a].push(b); adj[b].push(a); } }
    const bfs = (s, ok) => { const d = { [s]: 0 }, p = {}, Q = [s]; while (Q.length) { const u = Q.shift(); for (const v of adj[u]) if (ok(v) && !(v in d)) { d[v] = d[u] + 1; p[v] = u; Q.push(v); } } return { d, p }; };
    const pos = {}; let x0 = 0; const UW = 230, RH = 190;
    const comps = []; const seen = new Set();
    for (const id of ids) if (!seen.has(id)) { const c = Object.keys(bfs(id, () => true).d); c.forEach(x => seen.add(x)); comps.push(c); }
    for (const comp of comps) {
      const infs = comp.filter(inf); let path = [comp[0]];
      if (infs.length) { const far = (s) => { const r = bfs(s, inf); let m = s; for (const k in r.d) if (r.d[k] > r.d[m]) m = k; return [m, r]; };
        const [a] = far(infs[0]), [b, r] = far(a); path = [b]; while (path[0] !== a) path.unshift(r.p[path[0]]); }
      /* un PC seul au bout de la chaîne reste sur la même ligne (PC1 — R1 — R2 — PC2) */
      const lone = e => { if (path.length > 1 && !inf(e)) return null; const pc = adj[e].filter(v => !inf(v) && !path.includes(v)); return pc.length === 1 && adj[e].filter(v => !path.includes(v)).length === 1 ? pc[0] : null; };
      { const s = lone(path[0]); if (s) path.unshift(s); const e = path.length > 1 && lone(path[path.length - 1]); if (e) path.push(e); }
      const ord = id => { const k = lab.devs.indexOf(id); return k < 0 ? 99 : k; };
      const fi = path.find(inf), la = [...path].reverse().find(inf); if (fi && la && ord(la) < ord(fi)) path.reverse();
      /* arbre : chaque appareil hors chaîne est rattaché au premier voisin qui le trouve (routeurs / switchs d'abord) */
      const kids = {}, par = {}; path.forEach(p => { kids[p] = []; par[p] = null; });
      let Q = [...path]; const inT = new Set(path);
      for (const pass of [inf, () => true]) { let i = 0; Q = [...inT]; while (i < Q.length) { const u = Q[i++]; for (const v of adj[u].slice().sort()) if (!inT.has(v) && pass(v)) { inT.add(v); kids[u].push(v); kids[v] = []; par[v] = u; Q.push(v); } } }
      const W = id => Math.max(UW, kids[id].reduce((s, k) => s + W(k), 0));
      const put = (id, x, depth) => { const w = W(id); pos[id] = { x: x + w / 2, y: depth }; let cx = x; for (const k of kids[id]) { put(k, cx, depth + 1); cx += W(k); } };
      /* triangle : un routeur relié à deux appareils voisins de la chaîne se dessine entre eux, une ligne plus bas */
      const bridge = {}; path.forEach((p, i) => { const nx = path[i + 1]; if (!nx) return; for (const v of kids[p].slice()) if (inf(v) && adj[v].includes(nx)) { kids[p] = kids[p].filter(x => x !== v); (bridge[p] = bridge[p] || []).push(v); } });
      for (const p of path) { put(p, x0, 0); x0 += W(p); for (const v of bridge[p] || []) { put(v, x0 - 40, 1); x0 += W(v) - 80; } }
      x0 += 30;
    }
    const maxD = Math.max(0, ...Object.values(pos).map(p => p.y));
    for (const id in pos) pos[id].y = 70 + pos[id].y * RH;
    return { pos, w: Math.max(x0, 300), h: 70 + maxD * RH + 110 };
  }
  const ICON = {
    router: `<ellipse cx="0" cy="8" rx="26" ry="9" class="sh"/><rect x="-26" y="-8" width="52" height="16" class="bd"/><ellipse cx="0" cy="-8" rx="26" ry="9" class="tp"/><path d="M-14-8h-7m0 0l3-2.5m-3 2.5l3 2.5M14-8h7m0 0l-3-2.5m3 2.5l-3 2.5M0-12v-3.5m0 0l-2.5 2.5m2.5-2.5l2.5 2.5M0-4v3.5m0 0l-2.5-2.5m2.5 2.5l2.5-2.5" class="ar"/>`,
    switch: `<rect x="-30" y="-12" width="60" height="24" rx="3" class="bd"/><path d="M-30-12l6-6h60l-6 6z" class="tp"/><path d="M24-12l6-6v24l-6 6z" class="sh"/><path d="M-18-4h14m0 0l-3-3m3 3l-3 3M4 4h-14m0 0l3-3m-3 3l3 3M6-4h14m0 0l-3-3m3 3l-3 3M22 4h-14m0 0l3-3m-3 3l3 3" class="ar"/>`,
    pc: `<rect x="-20" y="-18" width="40" height="27" rx="2" class="mon"/><rect x="-16" y="-14.5" width="32" height="20" class="scr"/><path d="M-5 9h10l3 7h-16z" class="mon"/><rect x="-13" y="16" width="26" height="3" rx="1" class="mon"/>`,
    srv: `<rect x="-14" y="-22" width="28" height="42" rx="2" class="mon"/><path d="M-9-15h18M-9-9h18M-9-3h18" class="ln"/><circle cx="6" cy="11" r="2.2" class="led"/>`,
  };
  function drawSch() {
    const box = q('#ciSch'); if (!box || !N) return;
    const ids = [...new Set([...lab.devs, ...N.links.flatMap(l => [l[0], l[2]])])].filter(id => N.devs[id]);
    const links = N.links.filter(([a, , b]) => N.devs[a] && N.devs[b]);
    if (!ids.length) { box.innerHTML = ''; return; }
    const { pos, w, h } = schLayout(ids, links);
    const st = (id, n) => { const d = N.devs[id]; if (!d || d.kind === 'pc' || !d.ifs[n]) return null; try { return S.ifStatus(N, id, n)[1] === 'up'; } catch (e) { return null; } };
    const TB = {}; for (const id of ids) { const d = N.devs[id]; let n = 0; if (d.kind === 'pc') n = 1 + (d.gw != null ? 1 : 0); else for (const [k2, i] of Object.entries(d.ifs)) if (i.ip != null && (/^(Vlan|Loopback)/.test(k2) || k2.includes('.'))) n++; TB[id] = (d.kind === 'pc' && (d.web || /^(SRV|NET|WEB)/i.test(id)) ? 53 : 51) + 14 * Math.min(n, 4); }
    let L = '', P = '', D = '';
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
        const dy0 = uy * k, dx0 = ux * k, md = dy0 > .3 ? ((TB[id] || 50) + 6) / dy0 : dy0 < -.3 ? (r + 10) / -dy0 : r + 16, lx = S0.x + dx0 * md, ly = S0.y + dy0 * md;
        if (s != null) D += s ? `<path d="M${lx} ${ly - 5}l5 8.5h-10z" class="up"><title>${esc(id)} ${SHN(n)} : allumé (up)<\/title><\/path>` : `<rect x="${lx - 4}" y="${ly - 4}" width="8" height="8" class="dn"><title>${esc(id)} ${SHN(n)} : éteint (down)<\/title><\/rect>`;
        if (d.kind === 'pc') continue;
        let tx, ty, iy, anc;
        if (Math.abs(dy0) > .3) { const st0 = dx0 > -.15; tx = lx + (st0 ? 9 : -9); ty = ly + (dy0 > 0 ? 12 : -20); iy = ty + 14; anc = ` style="text-anchor:${st0 ? 'start' : 'end'}"`; }
        else { const right = dx0 > 0; tx = S0.x + dx0 * (r + 8); const by = S0.y + dy0 * (r + 8); ty = k > 0 ? by - 24 : by + 19; iy = ty + 13; anc = ` style="text-anchor:${right ? 'start' : 'end'}"`; }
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
      G += `<g class="dv ${k}${id === dev ? ' on' : ''}" data-v="${esc(id)}" transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-label="Ouvrir ${esc(id)}"><title>${esc(id)} (${model}) : clique pour ouvrir sa console<\/title><rect x="-44" y="-34" width="88" height="68" rx="10" class="hit"/>${ICON[k]}
       <text y="${k === 'srv' ? 38 : 36}" class="nm">${esc(id)}<\/text><text y="${k === 'srv' ? 51 : 49}" class="md">${model}<\/text>${extra.slice(0, 4).map((t, j) => `<text y="${(k === 'srv' ? 65 : 63) + j * 14}" class="ip">${esc(t)}<\/text>`).join('')}<\/g>`;
    }
    box.innerHTML = `<svg viewBox="-10 0 ${w + 20} ${h}" style="max-width:${Math.round((w + 20) * 1.15)}px;margin:0 auto" role="img" aria-label="Schéma du réseau du lab">${L}${D}${P}${G}<\/svg>`;
    box.querySelectorAll('.dv').forEach(g => { g.onclick = () => showDev(g.dataset.v); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showDev(g.dataset.v); } }; });
  }

  function welcome(d) {
    if (d.kind === 'pc') return `${d.id} : invite de commandes Windows.\nCommandes : ipconfig, ipconfig /renew, ping <IP>, curl http://<IP>, ssh -l <utilisateur> <IP>, telnet <IP>. Tape help pour la liste.\n`;
    return `${d.id} (${d.kind === 'router' ? 'routeur Cisco 1941' : 'switch Cisco 2960'}) : connexion console.\nAide : « ? » liste les commandes, Tab complète, ↑ ↓ rappellent l'historique.\n\nPress RETURN to get started!\n`;
  }
  function loadLab(id, fresh) {
    lab = LABS.find(l => l.id === id) || LABS[0]; ST.cur = lab.id;
    const s = !fresh && ST.labs[lab.id] && ST.labs[lab.id].net;
    N = null; if (s) { try { N = JSON.parse(s); } catch (e) { N = null; } }
    if (N && lab.stale && lab.stale(N)) N = null;
    if (!N) N = lab.make(); else { try { S.fixup(N); } catch (e) { N = lab.make(); } }
    if (N.params && 'p' in lab) lab.p = N.params;
    for (const d of Object.values(N.devs)) d.pend = null;
    outs = {}; hpos = {}; showAll = false; armReset = false;
    dev = lab.devs[0]; renderLabs(); renderBrief(); renderDevs(); showDev(dev); check(); save();
  }
  function renderLabs() {
    const ok = LABS.filter(l => ST.labs[l.id] && ST.labs[l.id].done).length;
    q('#ciCount').textContent = `${ok}/${LABS.filter(l => l.tasks.length).length} labs réussis`;
    q('#ciLabs').innerHTML = LABS.map(l => { const s = ST.labs[l.id] || {}, cur = l.id === lab.id;
      const etat = !l.tasks.length ? 'Terminal libre, sans tâche' : s.done ? '✓ Réussi' : s.n ? `${s.n}/${l.tasks.length} tâches faites` : 'Pas encore fait';
      return `<button class="sc" data-v="${l.id}"${cur ? ' aria-current="true"' : ''}><span class="tag">Lab ${l.n}${l.niv ? ' · niveau ' + l.niv : ''}${cur ? ' · dernier ouvert' : ''}<\/span><b>${esc(l.titre)}<\/b><small>${etat}<\/small><\/button>`; }).join('');
    qa('#ciLabs .sc').forEach(b => b.onclick = () => { if (b.dataset.v !== lab.id || (lab.stale && lab.stale(N))) loadLab(b.dataset.v); openLab(); });
  }
  function openLab() { if (lab.chrono && !N.t0) { N.t0 = Date.now(); save(); } chronoTick(); q('#ciPick').hidden = true; q('#ciView').hidden = false; window.scrollTo({ top: 0 }); paint(); if (matchMedia('(pointer:fine)').matches) inp.focus(); }
  q('#ciBack').onclick = () => { renderLabs(); q('#ciView').hidden = true; q('#ciPick').hidden = false; window.scrollTo({ top: 0 }); };
  q('#ciPick').addEventListener('labs', renderLabs);

  // Tâche en cours (affichée seule au-dessus du terminal sur téléphone)
  let curF = -2, curN = null, full = false;
  function curReset() { curF = -2; curN = null; full = !lab.tasks.length; q('#ciCurR').textContent = 'Recommencer ce lab'; q('#ciView').classList.toggle('full', full); q('#ciAll').textContent = 'Voir toutes les tâches et le schéma'; }
  function curTask() {
    const box = q('#ciCur'); if (!lab.tasks.length) { box.hidden = true; return; } box.hidden = false;
    const res = qa('#ciTasks li[data-i]').map(li => li.classList.contains('ok')), f = res.indexOf(false), n = res.filter(Boolean).length;
    const gained = curN != null && n > curN; curN = n;
    q('#ciCurE').textContent = `Lab ${lab.n} · ` + (f < 0 ? 'terminé' : `tâche ${f + 1}/${res.length}`) + (gained ? ' · ✓ tâche validée' : '');
    if (f === curF) return; curF = f;
    q('#ciCurT').textContent = f < 0 ? '✓ Lab réussi : toutes les tâches sont validées.' : lab.tasks[f][0];
    q('#ciCurH').hidden = f < 0; curH = 0; hintPaint(q('#ciCurH'), q('#ciCurP'), f < 0 ? null : lab.tasks[f], 0);
  }
  // Indice en 2 temps : 1) rappel de la notion / méthode (sans la commande) ; 2) commande attendue + explication ; puis on cache.
  let curH = 0;
  function hintPaint(btn, box, t, k) {
    if (!t) { box.hidden = true; return; }
    box.hidden = k === 0; box.classList.toggle('h2', k === 2);
    box.textContent = k === 1 ? '💡 Rappel (sans la réponse)\n' + (t[3] || L.autoRappel(t)) : k === 2 ? '✅ Commande attendue\n' + L.solExplain(t) : '';
    btn.textContent = k === 0 ? 'Indice' : k === 1 ? 'Je bloque encore : voir la commande' : 'Cacher l\'indice';
  }
  q('#ciCurH').onclick = () => { const f = qa('#ciTasks li[data-i]').findIndex(li => !li.classList.contains('ok')); if (f < 0) return; curH = (curH + 1) % 3; hintPaint(q('#ciCurH'), q('#ciCurP'), lab.tasks[f], curH); };
  q('#ciCurR').onclick = () => { q('#ciReset').click(); q('#ciCurR').textContent = q('#ciReset').textContent; };
  q('#ciAll').onclick = () => { full = !full; q('#ciView').classList.toggle('full', full); q('#ciAll').textContent = full ? 'Masquer le détail' : 'Voir toutes les tâches et le schéma'; };
  // Clavier ouvert sur téléphone : garder la ligne de saisie visible.
  inp.addEventListener('focus', () => { if (innerWidth < 1024) setTimeout(() => inp.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350); });
  function renderBrief() {
    curReset();
    q('#ciTitle').textContent = `Lab ${lab.n} · ${lab.titre}`;
    q('#ciLvl').innerHTML = `Niveau ${lab.niv}<span class="d" aria-hidden="true">${'●'.repeat(lab.niv)}${'○'.repeat(5 - lab.niv)}<\/span>`;
    q('#ciIntro').textContent = lab.intro || ''; q('#ciTopo').textContent = lab.topo; drawSch();
    const tasks = lab.tasks; TK = tasks;
    q('#ciTasks').innerHTML = tasks.map((T0, i) => `<li data-i="${i}"><span class="mk" aria-hidden="true">○<\/span><span class="tx">${metaHtml(T0)}${esc(T0[0])}<\/span><button class="link hb" data-i="${i}">Indice<\/button><pre class="hint" hidden><\/pre><\/li>`).join('') || '<li class="free">Pas de tâche : configure ce que tu veux, puis vérifie avec show et ping.<\/li>';
    qa('#ciTasks .hb').forEach(b => { let k = 0; b.onclick = () => { k = (k + 1) % 3; hintPaint(b, b.parentElement.querySelector('.hint'), TK[+b.dataset.i], k); }; });
    renderNotion(); placeNot(); q('#ciRecap').hidden = true; budReset();
    qa('#ciTasks .ci-devb').forEach(b => b.onclick = e => { e.stopPropagation(); showDev(b.dataset.v); });
    q('#ciSol').hidden = !lab.tasks.length; q('#ciSol').textContent = 'Voir toutes les solutions';
    q('#ciReset').textContent = 'Recommencer ce lab';
  }
  let TK = [];
  /* ---------- Bip, le coach : une tête qui réagit et répond quand on la touche ---------- */
  const bud = q('#ciBuddy'), bubble = q('#ciCoach'), acts = q('#ciBudActs');
  let budN = 0, budTip = '', budH = 0, budHT = -1, budOops = false;
  const CHEERS = ['Bien joué !', 'Super !', 'Validé, bravo !', 'Excellent !', 'Parfait !', 'Ça avance bien !'];
  const ASTUCES = ['Tab complète le mot que tu as commencé : « conf » + Tab → « configure ».', 'Tape ? pour voir les commandes possibles dans le mode où tu es. « show ? » liste tout ce qu\'on peut afficher.', 'En configuration, ajoute « do » devant une commande show ou ping : do show ip interface brief.', 'Lis l\'invite avant de taper : R1> utilisateur, R1# privilégié, R1(config)# configuration, R1(config-if)# interface.', 'end (ou Ctrl+Z) te ramène directement en mode privilégié, d\'où que tu sois.', 'Les flèches ↑ et ↓ rappellent tes commandes précédentes : pratique pour corriger une faute.', 'Les abréviations marchent : conf t, int g0/1, sh ip int br, copy run start.', 'Après chaque étape, vérifie : show ip interface brief, show ip route, show running-config.', 'Un ping qui échoue ? Pense à l\'aller ET au retour : chaque routeur doit connaître les deux réseaux.', 'Sur un PC, ipconfig affiche son adresse et sa passerelle ; tracert montre par où passent les paquets.'];
  function say(text, mood) { bubble.textContent = text; bud.dataset.mood = mood || 'neutral'; bud.classList.remove('hop'); void bud.offsetWidth; bud.classList.add('hop'); }
  function curIdx() { return qa('#ciTasks li[data-i]').findIndex(li => !li.classList.contains('ok')); }
  function budReset() { budTip = ''; budH = 0; budHT = -1; budOops = false; acts.hidden = true; if (libBtn) libBtn.hidden = true; q('#ciBudFace').setAttribute('aria-expanded', 'false');
    budN = (ST.labs[lab.id] || {}).n || 0;
    say(lab.tasks.length ? (budN ? `Re-bonjour ! On reprend le lab ${lab.n} là où tu l'avais laissé.` : `Salut, je suis Bip ! Je regarde ce que tu tapes : si tu te trompes, je t'explique pourquoi. Touche-moi si tu bloques.`) : `Salut, je suis Bip ! Ici c'est le bac à sable : essaie ce que tu veux, je t'explique les erreurs.`, budN ? 'happy' : 'neutral'); }
  function budAfter(raw, tip, n0, n1) {
    budN = n1;
    if (tip) { budTip = tip; budOops = true; say('Oups ! ' + tip, 'oops'); try { const f = curIdx(); window.TSSRErr && window.TSSRErr({ k: 'cisco', lab: lab.id, ln: lab.n, lt: lab.titre, cmd: String(raw).trim(), tip, task: f >= 0 && lab.tasks[f] ? lab.tasks[f][0] : '' }); } catch (e) {} return; }
    if (lab.tasks.length && n1 === lab.tasks.length && n0 < n1) { budOops = false; say('🏆 Lab réussi, bravo ! Regarde le récapitulatif : ce que tu as appris et les commandes utilisées.', 'happy'); return; }
    if (n1 > n0) { budOops = false; const f = curIdx(); say(CHEERS[n1 % CHEERS.length] + (f >= 0 ? ` Tâche suivante : ${lab.tasks[f][0]}` : ''), 'happy'); return; }
    if (budOops && raw.trim()) { budOops = false; say('Ça, c\'est accepté 👍 Continue.', 'neutral'); }
  }
  function budAct(a) {
    const f = curIdx(), T = lab.tasks;
    if (a === 'bloque' && chronoLocked()) { say(`Défi chronométré : pas d'indice avant ${fmtT(lab.cur().min * 30000)}. Cherche avec ? et les commandes show, tu peux le faire !`, 'think'); return; }
    if (a === 'bloque') { if (!T.length) { say('Pas de consigne ici. Commence par enable puis configure terminal, et tape ? pour voir les commandes.', 'think'); return; } if (f < 0) { say('Toutes les tâches sont faites ! Tu peux recommencer le lab pour t\'entraîner encore.', 'happy'); return; }
      if (budHT !== f) { budHT = f; budH = 0; } budH = Math.min(2, budH + 1);
      say(budH === 1 ? `Pas de panique ! Voici la méthode, sans la réponse :\n${T[f][3] || L.autoRappel(T[f])}\n\nSi tu bloques encore, appuie de nouveau sur « Je bloque ».` : `D'accord, voici la commande attendue :\n${L.solExplain(T[f])}`, 'think'); return; }
    if (a === 'pourquoi') { say(budTip ? `Ta dernière erreur :\n${budTip}` : 'Pour l\'instant, je n\'ai rien vu de faux. Si une commande ne fait pas ce que tu veux, retape-la : je regarderai.', 'think'); return; }
    if (a === 'notion') { const n = L.NOTIONS[lab.id]; say(n ? `${n.quoi}\n\nÀ quoi ça sert : ${n.sert}\n\n(Tout le détail et les mots expliqués sont dans « La notion de ce lab », en haut.)` : 'Ce lab n\'a pas de fiche notion.', 'neutral'); return; }
    if (a === 'ou') { if (!T.length) { say('Ici, pas de tâche : c\'est le bac à sable.', 'neutral'); return; } const n = T.length - qa('#ciTasks li[data-i]').filter(li => !li.classList.contains('ok')).length;
      say(f < 0 ? `Tout est fait : ${n}/${T.length} tâches. 🏆` : `Tu as validé ${n} tâche${n > 1 ? 's' : ''} sur ${T.length}. Maintenant, tâche ${f + 1} : ${T[f][0]}`, n ? 'happy' : 'neutral'); return; }
    if (a === 'astuce') say('Astuce : ' + ASTUCES[Math.floor(Math.random() * ASTUCES.length)], 'happy');
  }
  q('#ciBudFace').onclick = () => { acts.hidden = !acts.hidden; q('#ciBudFace').setAttribute('aria-expanded', String(!acts.hidden)); if (!acts.hidden) say('Oui ? Qu\'est-ce que je peux faire pour toi ?', 'happy'); };
  qa('#ciBudActs .chip').forEach(b => b.onclick = () => budAct(b.dataset.b));
  // La notion du lab (en tête) : ce que c'est, à quoi ça sert, un exemple, les mots à connaître
  /* Consigne plus claire (15/12/2026) : sur quel appareil et dans quel mode commencer, sans donner la commande. */
  function taskMeta(t) {
    const inTxt = x => lab.devs.filter(id => new RegExp('(^|[^\\w-])' + id.replace(/[-]/g, '\\-') + '(?![\\w-])').test(x));
    const lead = /^\s*(?:Sur|Depuis|Dans|De)\s+([^,:]+)[,:]/.exec(t[0]);
    let devs = lead && inTxt(lead[1]).length ? inTxt(lead[1]) : inTxt(t[0]);
    const net = lab.devs.filter(id => N.devs[id] && N.devs[id].kind !== 'pc');
    if (!devs.length && net.length === 1) devs = net;
    else if (!devs.length && !/panne|tous les|chaque/i.test(t[0])) { const k = lab.tasks.indexOf(t); if (k > 0) devs = taskMeta(lab.tasks[k - 1]).devs; }
    const skip = /^(enable|en|conf t|configure terminal|end|exit|)$/i, first = String(t[1] || '').split('\n').map(x => x.trim()).find(x => !skip.test(x)) || '';
    const doc = L.CMD_DOC.find(([re]) => re.test(first)); let mode = doc ? doc[1] : null;
    const d0 = devs[0] && N.devs[devs[0]]; if (d0 && d0.kind === 'pc') mode = 'pc';
    if (mode === 'any' || mode === 'user') mode = null;
    const M = mode && L.MODES[mode], name = d0 ? (d0.kind === 'pc' ? d0.id : d0.id) : null;
    const inv = M ? (mode === 'pc' ? 'C:\\>' : M[0].replace(/^(R1|S1)/, name || '$1')) : null;
    return { devs, mode, inv, lib: M ? M[1] : null, how: M ? M[2].replace(/\b(R1|S1)\b/g, name || '$1') : null };
  }
  function metaHtml(t) { const m = taskMeta(t); if (!m.devs.length && !m.inv) return '';
    return `<span class="ci-tmeta">${m.devs.map(id => `<button class="ci-devb" data-v="${esc(id)}" title="Ouvrir la console de ${esc(id)}">${N.devs[id].kind === 'pc' ? '🖥' : N.devs[id].kind === 'switch' ? '🔀' : '🛜'} ${esc(id)}<\/button>`).join('')}${m.inv ? `<span class="ci-mode" title="${esc(m.lib + ' — ' + m.how)}">commence en <code>${esc(m.inv)}<\/code><\/span>` : ''}<\/span>`; }
  function placeNot() { const box = q('#ciNot'), pc = matchMedia('(min-width:1024px)').matches, brief = q('.ci-brief');
    const plan = q('.ci-plan'), tl = q('#ciTasks');
    if (pc) { if (box.parentElement !== brief || box.previousElementSibling !== q('#ciDone').nextElementSibling) { brief.appendChild(box); brief.appendChild(plan); } }
    else { if (box.parentElement === brief) q('#ciView').insertBefore(box, q('#ciCur')); if (plan.nextElementSibling !== tl) brief.insertBefore(plan, tl); } }
  addEventListener('resize', () => { if (lab) placeNot(); });
  { const big = () => { const c = q('.ci-schc'); if (!c) return; const on = c.classList.toggle('big'); q('#ciBig').textContent = on ? '✕ Fermer' : '⛶ Agrandir'; };
    document.addEventListener('click', e => { if (e.target && e.target.id === 'ciBig') big(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { const c = q('.ci-schc.big'); if (c) { e.stopPropagation(); big(); } } }, true); }
  function schTask() { const li = q('#ciTasks li.cur'), td = li && lab.tasks[+li.dataset.i] ? taskMeta(lab.tasks[+li.dataset.i]).devs : []; qa('#ciSch .dv').forEach(g => g.classList.toggle('task', td.includes(g.dataset.v))); }
  function renderNotion() {
    const n = L.NOTIONS[lab.id], box = q('#ciNot'); if (!n) { box.hidden = true; return; } box.hidden = false;
    const s = ST.labs[lab.id] || {}; box.open = !s.n && !s.done;
    q('#ciNotB').innerHTML = `<p><b>Ce que c'est.<\/b> ${esc(n.quoi)}<\/p><p><b>À quoi ça sert.<\/b> ${esc(n.sert)}<\/p><p><b>Exemple concret.<\/b> ${esc(n.ex)}<\/p>` + (n.mots.length ? `<h4>Les mots à connaître<\/h4><dl>${n.mots.map(([t, d]) => `<dt>${esc(t)}<\/dt><dd>${esc(d)}<\/dd>`).join('')}<\/dl>` : '');
  }
  // Récapitulatif de fin de lab
  function renderRecap() {
    const n = L.NOTIONS[lab.id] || {}, R = L.recap(lab), box = q('#ciRecap');
    box.innerHTML = `<span class="eyebrow">✓ Lab réussi · récapitulatif<\/span>` + (n.learn && n.learn.length ? `<h4>Ce que tu as appris<\/h4><ul>${n.learn.map(x => `<li>${esc(x)}<\/li>`).join('')}<\/ul>` : '') +
      `<h4>Les commandes utilisées<\/h4><div class="rc-tab">${R.map(x => `<div class="rc"><code>${esc(x.c)}<\/code><span class="rc-m">${esc(x.mode[0])} · ${esc(x.mode[1])}<\/span><span>${esc(x.quoi)}<\/span><\/div>`).join('')}<\/div>`;
    box.hidden = false;
  }
  function renderDevs() {
    q('#ciDevs').innerHTML = lab.devs.map(id => { const d = N.devs[id]; return `<button class="chip" data-v="${id}" aria-pressed="${id === dev}">${id} <small>${kindName[d.kind]}<\/small><\/button>`; }).join('');
    qa('#ciDevs .chip').forEach(b => b.onclick = () => showDev(b.dataset.v));
  }
  function showDev(id) {
    dev = id; qa('#ciDevs .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === id)); drawSch(); schTask();
    if (!outs[id]) outs[id] = welcome(N.devs[id]);
    paint(); if (matchMedia('(pointer:fine)').matches) inp.focus();
  }
  function eff() { const d = N.devs[dev]; return (d.kind === 'pc' && d.remote && !d.pend && N.devs[d.remote]) || d; }
  function paint() {
    const d = eff(); const pr = S.prompt(N.devs[dev], N);
    out.innerHTML = tFmt(outs[dev]); ps.textContent = pr;
    inp.type = d.pend && d.pend.secret ? 'password' : 'text';
    out.scrollTop = out.scrollHeight;
  }
  /* commandes tapées : marquées \u0001 invite \u0002 commande, puis affichées en couleur (demande du 14/12/2026 : mieux voir ce qu'on écrit) */
  const tFmt = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/\u0001([^\u0002\n]*)\u0002([^\n]*)/g, (m, p, c) => p + (c ? '<span class="tcmd">' + c + '<\/span>' : '')); 
  function write(s) { outs[dev] += s; const L = outs[dev].split('\n'); if (L.length > 600) outs[dev] = L.slice(-600).join('\n'); }
  function check() {
    drawSch();
    if (!lab.tasks.length) { q('#ciProg').textContent = ''; curTask(); return 0; }
    let n = 0;
    let firstKo = -1; lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(N); } catch (e) { } if (!r && firstKo < 0) firstKo = i; }); qa('#ciTasks li[data-i]').forEach(li => li.classList.toggle('cur', +li.dataset.i === firstKo)); schTask();
    lab.tasks.forEach(([, , ok], i) => { let r = false; try { r = !!ok(N); } catch (e) { } if (r) n++; const li = q(`#ciTasks li[data-i="${i}"]`); li.classList.toggle('ok', r); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
    const all = n === lab.tasks.length;
    q('#ciProg').textContent = `${n}/${lab.tasks.length} tâches` + (all ? ' · Lab réussi ✓' : '');
    ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { n });
    if (all && lab.chrono && N.t0 && !N.tDone) { N.tDone = Date.now(); const dd = lab.cur(), b = ST.defi = ST.defi || {}, t = N.tDone - N.t0; if (!b[dd.id] || t < b[dd.id]) b[dd.id] = t; chronoTick(); }
    q('#ciDone').hidden = !all; curTask(); if (all) { if (q('#ciRecap').hidden) renderRecap(); } else q('#ciRecap').hidden = true;
    if (all && !(ST.labs[lab.id] && ST.labs[lab.id].done)) { ST.labs[lab.id] = Object.assign(ST.labs[lab.id] || {}, { done: true }); renderLabs(); }
    return n;
  }
  function run(raw) {
    const d = N.devs[dev]; const e = eff(); const pr = S.prompt(d, N); const secret = (d.pend && d.pend.secret) || (e.pend && e.pend.secret);
    write('\u0001' + pr + '\u0002' + (secret ? '' : raw) + '\n');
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
    paint(); const n0 = budN, n1 = check(); save(); budAfter(raw, tip, n0, n1);
    libLink(raw, /%\s*(Invalid|Incomplete|Ambiguous|Unrecognized)/.test(r.out || '') || !!tip);
  }
  // Commande refusée : lien vers la fiche de la Bibliothèque Cisco (onglet Bibliothèque, window.CLIB) qui l'explique
  let libBtn = null;
  function libLink(raw, bad) {
    if (!libBtn) { libBtn = document.createElement('button'); libBtn.className = 'link'; libBtn.id = 'ciLib'; libBtn.hidden = true; bubble.insertAdjacentElement('afterend', libBtn);
      libBtn.onclick = () => { const t = document.querySelector('#sideNav button[data-tab="clib"]'); if (t) t.click(); window.CLIB.open(libBtn.dataset.f); }; }
    const d = N && N.devs[dev], m = bad && raw.trim() && d && d.kind !== 'pc' && window.CLIB ? window.CLIB.match(raw) : null;
    libBtn.hidden = !m; if (m) { libBtn.dataset.f = m.id; libBtn.textContent = '📚 Revoir la fiche : ' + m.t; }
  }
  // Défi chronométré : temps écoulé, indices cachés pendant la première moitié du temps
  const fmtT = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const chronoLocked = () => !!(lab && lab.chrono && N && N.t0 && !N.tDone && Date.now() - N.t0 < lab.cur().min * 30000);
  let chEl = null;
  function chronoTick() {
    if (!chEl) { chEl = document.createElement('span'); chEl.id = 'ciChrono'; chEl.style.cssText = 'margin-left:10px;font-variant-numeric:tabular-nums'; q('#ciProg').insertAdjacentElement('afterend', chEl);
      const st = document.createElement('style'); st.textContent = '#ciView.lock .hb,#ciView.lock #ciCurH,#ciView.lock #ciSol{display:none!important}'; document.head.appendChild(st); }
    const on = !!(lab && lab.chrono && N && N.t0); chEl.hidden = !on; q('#ciView').classList.toggle('lock', chronoLocked()); if (!on) return;
    const d = lab.cur(), t = (N.tDone || Date.now()) - N.t0, best = (ST.defi || {})[d.id];
    chEl.textContent = N.tDone ? `⏱ Réussi en ${fmtT(t)} (objectif ${d.min}:00${best ? ', record ' + fmtT(best) : ''})` : `⏱ ${fmtT(t)} / ${d.min}:00` + (chronoLocked() ? ` · indices à ${fmtT(d.min * 30000)}` : '');
  }
  setInterval(() => { if (lab && lab.chrono && !q('#ciView').hidden) chronoTick(); }, 1000);
  // Depuis une fiche de la Bibliothèque : ouvrir le bac à sable sur le bon appareil, Bip affiche les commandes à essayer
  window.CiscoUI = { ctx() { const open = !!lab && !q('#ciView').hidden && !root.hidden, f = open ? curIdx() : -1, T = lab ? lab.tasks : [];
      return { open, lab: lab && `Lab ${lab.n} · ${lab.titre}`, task: f >= 0 ? T[f][0] : null, rappel: f >= 0 ? (T[f][3] || L.autoRappel(T[f])) : null, sol: f >= 0 ? L.solExplain(T[f]) : null, tip: budTip, locked: chronoLocked(), dev }; },
    practice(text, devId) { if (lab.id !== 'libre') loadLab('libre'); openLab(); if (devId && lab.devs.includes(devId)) showDev(devId); say(text, 'think'); libLink('', false); } };
  function help() { const d = eff(); if (d.kind === 'pc') { run('help'); return; } const v = inp.value.replace(/\?$/, ''); write(S.prompt(N.devs[dev], N) + v + '?\n'); const r = S.exec(N, dev, v + '?'); if (r.out) write(r.out + '\n'); inp.value = v; paint(); }
  inp.addEventListener('keydown', e => {
    const d = eff();
    if (e.key === 'Enter') { e.preventDefault(); run(inp.value); return; }
    if (e.key === 'Tab') { e.preventDefault(); if (d.kind !== 'pc' && !(d.pend)) inp.value = S.complete(d, inp.value); return; }
    if (e.key === '?' && d.kind !== 'pc' && !d.pend) { e.preventDefault(); help(); return; }
    if ((e.key === 'z' || e.key === 'Z') && e.ctrlKey) { e.preventDefault(); inp.value = ''; run('^Z'); return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = d.hist || []; let p = hpos[dev] == null ? h.length : hpos[dev]; p = Math.max(0, Math.min(h.length, p + (e.key === 'ArrowUp' ? -1 : 1))); hpos[dev] = p; inp.value = h[p] || ''; }
  });
  inp.addEventListener('input', () => { const d = eff(); if (inp.value.endsWith('?') && d.kind !== 'pc' && !d.pend) help(); });
  out.addEventListener('click', () => { if (!getSelection().toString()) inp.focus(); });
  q('#ciTab').onclick = () => { const d = eff(); if (d.kind !== 'pc') inp.value = S.complete(d, inp.value); inp.focus(); };
  q('#ciHelp').onclick = () => { help(); inp.focus(); };
  q('#ciUp').onclick = () => { inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); inp.focus(); };
  q('#ciCtz').onclick = () => { run('^Z'); inp.focus(); };
  q('#ciClr').onclick = () => { outs[dev] = ''; paint(); inp.focus(); };
  q('#ciSol').onclick = () => { showAll = !showAll; qa('#ciTasks .hint').forEach((p, i) => { p.hidden = !showAll; p.classList.add('h2'); p.textContent = '✅ Commande attendue\n' + L.solExplain(TK[i]); }); qa('#ciTasks .hb').forEach(b => b.textContent = showAll ? 'Cacher' : 'Indice'); q('#ciSol').textContent = showAll ? 'Cacher les solutions' : 'Voir toutes les solutions'; };
  q('#ciReset').onclick = () => { if (!armReset) { armReset = true; q('#ciReset').textContent = 'Confirmer : tout effacer'; return; } loadLab(lab.id, true); };
  loadLab(ST.cur || LABS[0].id);
})();

/*CISCO_FIN*/
