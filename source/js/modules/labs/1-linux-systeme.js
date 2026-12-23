/* =====================================================================
   Linux simulé, 1 : le système (Debian 12). Fichiers, droits, comptes, horloge, enregistrement.
   Les autres fichiers du dossier s'ajoutent à LinuxSim : 2 l'interpréteur bash, 3 les fichiers, 4 le texte, 5 les comptes et les processus, 6 les services et les journaux, 7 les paquets et le web, 8 le réseau et SSH, 9 les disques et les tâches planifiées.
   Un moteur ne touche jamais à la page : il se teste seul sous Node.

   st, l'état d'une machine :
     fs       inodes : { t: 'd' dossier, 'f' fichier, 'l' lien, 'c'/'b' périphérique ; m droits, u, g, mt date ; k noms et p parent (dossier),
              d texte, l cible du lien, x programme (nom), b taille d'un fichier binaire, ar archive, gz fichier compressé, j journal du système }
     user     l'utilisateur actif ; cwd le dossier ; sh le shell (variables, fonctions, options) ; stack les shells en attente (su, sudo -i, bash)
     svc      services, jr journal de systemd, net réseau, dsk disques et montages, paq paquets : voir les fichiers 6 à 9
     procs    processus ; jobs tâches de fond ; dec secondes ajoutées à l'horloge par sleep
     seen     ce que l'élève a fait (sert aux objectifs) ; hist l'historique ; pend ce que le terminal attend
   Les comptes sont lus dans /etc/passwd, /etc/shadow et /etc/group : les modifier à la main a donc le même effet que sur une vraie machine.
   ===================================================================== */
const LinuxSim = (() => {
/* PROGS et NEUF : ce que les fichiers suivants ajoutent à une machine neuve (programmes installés, puis réglages : services, réseau, disques). */
const X = { cmd: {}, HELP: {}, PLUS_TARD: {}, PROGS: { bin: [], sbin: [] }, NEUF: [], MACHINES: {} };
const ROOT = 2, NEUF = 131072, JOUR = new Date(2026, 10, 20, 9, 0).getTime();
const E = X.E = { noent: 'Aucun fichier ou dossier de ce type', acces: 'Permission non accordée', notdir: "N'est pas un dossier", isdir: 'est un dossier', exist: 'Le fichier existe', notempty: "Le dossier n'est pas vide", perm: 'Opération non permise', loop: 'Trop de niveaux de liens symboliques', ro: 'Système de fichiers accessible en lecture seulement' };
const now = X.now = st => Date.now() + (st.dec || 0) * 1000;
/* Un fichier binaire (programme, archive, fichier compressé) traverse un tube ou une redirection sous cette forme : gzip, tar et cp le retrouvent intact, et grep n'y trouve rien. */
const BIN_ = '\u0000BIN', cache = s => s.replace(/[^ -~]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).replace(/[ -~]/g, c => String.fromCharCode(0xe000 + c.charCodeAt(0))), montre = s => s.replace(/[\ue000-\ue0ff]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xe000)), deflux = X.deflux = s => s.startsWith(BIN_) && s.indexOf('\u0000', 1) === s.length - 1 ? JSON.parse(montre(s.slice(BIN_.length, -1))) : { d: s };
X.flux = c => c.x || c.ar || c.gz || c.b ? BIN_ + cache(JSON.stringify(X.contenu(c))) + '\u0000' : c.d || '';
X.montrable = s => s.includes(BIN_) ? s.replace(/\u0000BIN[^\u0000]*(\u0000|$)/g, BINAIRE) : s;
const octets = s => { if (s[0] === '\u0000') { const c = deflux(s); if (c.b) return c.b; } let n = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); n += c < 128 ? 1 : c < 2048 ? 2 : c >= 0xd800 && c < 0xdc00 ? (i++, 4) : 3; } return n; };
X.octets = octets;

/* ---------- Création ---------- */
function mk(st, t, m, u, g, extra) { const ino = st.next++; st.fs[ino] = Object.assign({ t, m, u, g, mt: now(st) }, extra || {}); return ino; }
function mkdirIn(st, dir, name, m, u, g) { const ino = mk(st, 'd', m, u, g, { k: {}, p: dir }); st.fs[dir].k[name] = ino; st.fs[dir].mt = now(st); if (st.fs[dir].acl) herite(st, dir, ino); return ino; }
function mkfileIn(st, dir, name, m, u, g, data) { const ino = mk(st, 'f', m, u, g, { d: data || '' }); st.fs[dir].k[name] = ino; st.fs[dir].mt = now(st); if (st.fs[dir].acl) herite(st, dir, ino); return ino; }
Object.assign(X, { ROOT, mk, mkdirIn, mkfileIn });

const BIN = 'ls cat cp mv rm ln mkdir rmdir touch pwd echo printf test true false chmod chown chgrp stat file find grep egrep fgrep sed awk sort uniq cut tr tee head tail wc diff cmp nl rev tac seq basename dirname realpath readlink xargs tar gzip gunzip zcat du date uptime who w id whoami groups uname hostname less more man env printenv clear mktemp ps pstree top pgrep pkill killall kill nice nohup sleep su sudo passwd chage chsh gpasswd nano sh bash which sha256sum tree yes paste join column split expr timeout tty arch nproc free';
const SBIN = 'useradd userdel usermod groupadd groupdel groupmod adduser deluser addgroup delgroup visudo';
const BASHRC = `# ~/.bashrc : lu par bash quand il s'ouvre dans un terminal\n# alias ll='ls -l'\n# alias la='ls -A'\nHISTSIZE=1000\nHISTFILESIZE=2000\n`;
const PROFILE = `# ~/.profile : lu à la connexion\nif [ -f "$HOME/.bashrc" ]; then\n    . "$HOME/.bashrc"\nfi\n`;
/* Chaque ligne : [chemin, droits, contenu | null pour un dossier, uid, gid]. Le numéro d'inode vient du chemin : ajouter un fichier ici ne déplace pas
   les autres, et une machine enregistrée avant la mise à jour reste lisible. */
const T = X.BASE = [
  ['/boot', 0o755], ['/boot/grub', 0o755], ['/boot/grub/grub.cfg', 0o444, '# Créé par update-grub : ne pas modifier à la main\nset timeout=5\n'],
  ['/dev', 0o755], ['/dev/pts', 0o755], ['/dev/fd', 0o755], ['/etc', 0o755], ['/home', 0o755], ['/media', 0o755], ['/mnt', 0o755], ['/opt', 0o755], ['/proc', 0o555], ['/root', 0o700], ['/run', 0o755], ['/srv', 0o755], ['/sys', 0o555], ['/tmp', 0o1777],
  ['/usr', 0o755], ['/usr/bin', 0o755], ['/usr/sbin', 0o755], ['/usr/lib', 0o755], ['/usr/local', 0o755], ['/usr/local/bin', 0o755], ['/usr/local/sbin', 0o755], ['/usr/share', 0o755], ['/usr/share/doc', 0o755],
  ['/var', 0o755], ['/var/backups', 0o755], ['/var/cache', 0o755], ['/var/lib', 0o755], ['/var/log', 0o755], ['/var/mail', 0o2775, null, 0, 8], ['/var/spool', 0o755], ['/var/spool/cron', 0o755], ['/var/tmp', 0o1777], ['/var/www', 0o755, null, 33, 33],
  ['/etc/hostname', 0o644, 'tssr-pc\n'], ['/etc/hosts', 0o644, '127.0.0.1\tlocalhost\n127.0.1.1\ttssr-pc\n'],
  ['/etc/debian_version', 0o644, '12.8\n'],
  ['/etc/os-release', 0o644, 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nNAME="Debian GNU/Linux"\nVERSION_ID="12"\nVERSION="12 (bookworm)"\nVERSION_CODENAME=bookworm\nID=debian\nHOME_URL="https://www.debian.org/"\n'],
  ['/etc/issue', 0o644, 'Debian GNU/Linux 12 \\n \\l\n'], ['/etc/motd', 0o644, ''],
  ['/etc/fstab', 0o644, '# <système de fichiers> <point de montage> <type> <options> <dump> <pass>\nUUID=3f1c9a52-7d5e-4c1b-9a60-2b8f7e41d0aa /     ext4 errors=remount-ro 0 1\nUUID=b7e2d8f4-0c3a-4e77-8f55-61a9c2d4e311 none  swap sw                0 0\n'],
  ['/etc/passwd', 0o644, 'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nbin:x:2:2:bin:/bin:/usr/sbin/nologin\nmail:x:8:8:mail:/var/mail:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\nsshd:x:104:65534::/run/sshd:/usr/sbin/nologin\ndimitri:x:1000:1000:Dimitri,,,:/home/dimitri:/bin/bash\nalice:x:1001:1001:Alice,,,:/home/alice:/bin/bash\n'],
  ['/etc/group', 0o644, 'root:x:0:\ndaemon:x:1:\nbin:x:2:\nadm:x:4:dimitri\nmail:x:8:\nsudo:x:27:dimitri\nwww-data:x:33:\nshadow:x:42:\nusers:x:100:\nnogroup:x:65534:\ndimitri:x:1000:\nalice:x:1001:\n'],
  ['/etc/shadow', 0o640, null, 0, 42], ['/etc/shells', 0o644, '# Shells de connexion valables\n/bin/sh\n/usr/bin/sh\n/bin/bash\n/usr/bin/bash\n'],
  ['/etc/login.defs', 0o644, 'PASS_MAX_DAYS\t99999\nPASS_MIN_DAYS\t0\nPASS_WARN_AGE\t7\nUID_MIN\t\t1000\nUID_MAX\t\t60000\nUMASK\t\t022\nHOME_MODE\t0700\n'],
  ['/etc/profile', 0o644, '# /etc/profile : lu par tous les shells de connexion\nif [ "$(id -u)" -eq 0 ]; then\n  PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\nelse\n  PATH="/usr/local/bin:/usr/bin:/bin:/usr/local/games:/usr/games"\nfi\nexport PATH\n'],
  ['/etc/bash.bashrc', 0o644, '# Réglages de bash communs à tous les utilisateurs\n'], ['/etc/skel', 0o755], ['/etc/skel/.bashrc', 0o644, BASHRC], ['/etc/skel/.profile', 0o644, PROFILE],
  ['/etc/sudoers', 0o440, '# Se modifie avec la commande visudo, qui contrôle la syntaxe.\nDefaults\tenv_reset\nDefaults\tsecure_path="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"\n\n# utilisateur machine=(en tant que) commandes\nroot\tALL=(ALL:ALL) ALL\n\n# Les membres du groupe sudo peuvent tout faire\n%sudo\tALL=(ALL:ALL) ALL\n\n@includedir /etc/sudoers.d\n'], ['/etc/sudoers.d', 0o750],
  ['/etc/timezone', 0o644, 'Europe/Paris\n'], ['/etc/services', 0o644, 'ftp\t\t21/tcp\nssh\t\t22/tcp\ntelnet\t\t23/tcp\nsmtp\t\t25/tcp\ndomain\t\t53/tcp\ndomain\t\t53/udp\nbootps\t\t67/udp\nbootpc\t\t68/udp\nhttp\t\t80/tcp\npop3\t\t110/tcp\nntp\t\t123/udp\nimap2\t\t143/tcp\nsnmp\t\t161/udp\nldap\t\t389/tcp\nhttps\t\t443/tcp\nmicrosoft-ds\t445/tcp\nsyslog\t\t514/udp\nms-wbt-server\t3389/tcp\nmysql\t\t3306/tcp\n'],
  ['/proc/cpuinfo', 0o444, 'processor\t: 0\nmodel name\t: Processeur virtuel (simulé)\ncpu MHz\t\t: 2400.000\ncpu cores\t: 2\n\nprocessor\t: 1\nmodel name\t: Processeur virtuel (simulé)\ncpu MHz\t\t: 2400.000\ncpu cores\t: 2\n'],
  ['/proc/meminfo', 0o444, 'MemTotal:        2014888 kB\nMemFree:          812344 kB\nMemAvailable:    1433020 kB\nSwapTotal:        998396 kB\nSwapFree:         998396 kB\n'],
  ['/proc/version', 0o444, 'Linux version 6.1.0-28-amd64 (debian-kernel@lists.debian.org) #1 SMP PREEMPT_DYNAMIC Debian 6.1.119-1\n'],
  ['/var/log/syslog', 0o640, 'nov. 20 08:00:01 tssr-pc systemd[1]: Startup finished in 6.412s.\nnov. 20 08:00:05 tssr-pc sshd[312]: Server listening on 0.0.0.0 port 22.\nnov. 20 08:02:10 tssr-pc CRON[702]: (root) CMD (/usr/local/sbin/sauvegarde)\nnov. 20 08:02:11 tssr-pc sauvegarde[703]: erreur : disque /mnt/sauvegarde absent\nnov. 20 08:17:01 tssr-pc CRON[741]: (root) CMD (cd / && run-parts --report /etc/cron.hourly)\n', 0, 4],
  ['/var/log/auth.log', 0o640, 'nov. 20 08:01:12 tssr-pc sshd[655]: Failed password for root from 192.168.1.77 port 51022 ssh2\nnov. 20 08:01:15 tssr-pc sshd[655]: Failed password for root from 192.168.1.77 port 51022 ssh2\nnov. 20 08:01:19 tssr-pc sshd[658]: Failed password for invalid user admin from 192.168.1.77 port 51030 ssh2\nnov. 20 08:05:40 tssr-pc sshd[690]: Accepted password for alice from 192.168.1.20 port 50112 ssh2\nnov. 20 08:06:02 tssr-pc sudo:  dimitri : TTY=pts/0 ; PWD=/home/dimitri ; USER=root ; COMMAND=/usr/bin/apt update\nnov. 20 08:09:33 tssr-pc sshd[712]: Failed password for alice from 192.168.1.20 port 50160 ssh2\n', 0, 4],
  ['/home/dimitri', 0o700, null, 1000, 1000], ['/home/dimitri/.bashrc', 0o644, BASHRC, 1000, 1000], ['/home/dimitri/.profile', 0o644, PROFILE, 1000, 1000],
  ['/home/alice', 0o700, null, 1001, 1001], ['/home/alice/.bashrc', 0o644, BASHRC, 1001, 1001], ['/home/alice/.profile', 0o644, PROFILE, 1001, 1001],
  ['/root/.bashrc', 0o644, BASHRC], ['/root/.profile', 0o644, PROFILE]];

/* Empreinte simulée d'un mot de passe : à sens unique, mais sans valeur de sécurité (tout reste dans l'appli). */
function empreinte(sel, pw) { let h = 0x811c9dc5, s = ''; const A = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', t = sel + '\n' + pw; for (let r = 0; r < 43; r++) { for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i) + r; h = Math.imul(h, 0x01000193) >>> 0; } s += A[h % 64]; } return `$y$j9T$${sel}$${s}`; }
function numeros() { const pris = new Set(); return p => { let h = 0x811c9dc5; for (let i = 0; i < p.length; i++) { h ^= p.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } let n = 100 + h % 120000; while (pris.has(n)) n++; pris.add(n); return n; }; }
function vierge(nom) {
  const st = { v: 2, fs: { [ROOT]: { t: 'd', m: 0o755, u: 0, g: 0, k: {}, p: ROOT, mt: JOUR } }, next: NEUF, user: 'dimitri', cwd: '/home/dimitri', sh: null, stack: [], seen: {}, hist: [], pend: null, dec: 0, sudoT: {}, jobs: [], nextPid: 1200,
    procs: [{ pid: 1, pp: 0, u: 0, c: '/sbin/init' }, { pid: 2, pp: 0, u: 0, c: '[kthreadd]' }] };
  const num = numeros(), par = { '': ROOT };
  const pose = (p, n) => { const i = p.lastIndexOf('/'), dir = par[p.slice(0, i)], ino = num(p); n.mt = JOUR; st.fs[ino] = n; st.fs[dir].k[p.slice(i + 1)] = ino; if (n.t === 'd') { n.p = dir; par[p] = ino; } };
  for (const [p, m, d, u = 0, g = 0] of T) pose(p, d == null && p !== '/etc/shadow' ? { t: 'd', m, u, g, k: {} } : p.startsWith('/var/log/') ? { t: 'f', m, u, g, d, j: 1 } : { t: 'f', m, u, g, d: d || '' });
  for (const l of ['bin', 'sbin', 'lib']) pose('/' + l, { t: 'l', m: 0o777, u: 0, g: 0, l: 'usr/' + l });
  for (const [L, d] of [[BIN, 'bin'], [SBIN, 'sbin']]) for (const c of new Set(L.split(' ').concat(X.PROGS[d]))) pose(`/usr/${d}/${c}`, { t: 'f', m: /^(sudo|su|passwd|chsh|gpasswd)$/.test(c) ? 0o4755 : 0o755, u: 0, g: 0, d: '', x: c, b: 20000 + c.length * 7919 });
  pose('/usr/sbin/nologin', { t: 'f', m: 0o755, u: 0, g: 0, d: '', x: 'nologin', b: 18664 }); pose('/usr/sbin/init', { t: 'l', m: 0o777, u: 0, g: 0, l: '/lib/systemd/systemd' });
  pose('/usr/lib/systemd', { t: 'd', m: 0o755, u: 0, g: 0, k: {} }); pose('/usr/lib/systemd/systemd', { t: 'f', m: 0o755, u: 0, g: 0, d: '', x: 'systemd', b: 92288 });
  pose('/boot/vmlinuz-6.1.0-28-amd64', { t: 'f', m: 0o644, u: 0, g: 0, d: '', b: 8185792 }); pose('/boot/initrd.img-6.1.0-28-amd64', { t: 'f', m: 0o644, u: 0, g: 0, d: '', b: 39217152 });
  for (const [c, m, g] of [['null', 0o666, 0], ['zero', 0o666, 0], ['random', 0o666, 0], ['urandom', 0o666, 0], ['tty', 0o666, 5], ['tty1', 0o620, 5], ['console', 0o600, 5]]) pose('/dev/' + c, { t: 'c', m, u: 0, g, d: '' });
  for (const c of ['sda', 'sda1', 'sda2', 'sda5']) pose('/dev/' + c, { t: 'b', m: 0o660, u: 0, g: 6, d: '' });
  const pw = { dimitri: 'tssr', alice: 'alice' }; st.fs[walk(st, '/etc/shadow', true, 0, true).ino].d = lignes(st, '/etc/passwd').map(l => { const n = l.split(':')[0]; return `${n}:${pw[n] ? empreinte(n + '1', pw[n]) : n === 'root' ? '!' : '*'}:20777:0:99999:7:::`; }).join('\n') + '\n';
  st.sh = X.shell(st, 'dimitri'); for (const f of X.NEUF) f(st, pose); if (nom !== 'tssr-pc') X.MACHINES[nom](st); st.procs.push({ pid: 845, pp: 312, u: 1000, c: '-bash', tty: 'pts/0' }); return st;
}
const modele = {};
/* Une machine neuve. Chaque modèle (tssr-pc, srv-sauve) n'est construit qu'une fois. */
function newSys(nom) { const n = X.MACHINES[nom] ? nom : 'tssr-pc'; if (!modele[n]) modele[n] = JSON.stringify(vierge(n)); return JSON.parse(modele[n]); }

/* ---------- Enregistrer ----------
   Seulement ce qui diffère du modèle : une machine tient en quelques Ko, et profite des fichiers ajoutés au modèle par une mise à jour. */
const MODELE = nom => { if (!MODELE[nom]) { const o = newSys(nom), t = {}; for (const i in o.fs) t[i] = JSON.stringify(o.fs[i]); MODELE[nom] = { o, t }; } return MODELE[nom]; };
function sauve(st) {
  /* Une commande attend une réponse (mot de passe, nano) : on enregistre la session qui l'a lancée, jamais celle de root ouverte le temps d'un sudo. */
  if (st.pend && st.av) st = Object.assign({}, st, st.av, { procs: st.procs.filter(p => !p.sc) });
  const o = ecart(st, st.ici || 'tssr-pc'); if (st.autres) { o.autres = {}; for (const n in st.autres) { o.autres[n] = ecart(st.autres[n], n); for (const c of ['seen', 'dec', 'stack', 'postes']) delete o.autres[n][c]; } } return JSON.stringify(o);
}
function ecart(st, nom) {
  const { o: M, t: T } = MODELE(nom), o = { v: 2, fs: {}, sup: [] };
  for (const i in st.fs) { const a = st.fs[i], b = M.fs[i]; if (!b) { o.fs[i] = a; continue; } if (JSON.stringify(a) === T[i]) continue;
    if (a.t === 'd') { const k = {}; for (const n in a.k) if (a.k[n] !== b.k[n]) k[n] = a.k[n]; for (const n in b.k) if (!(n in a.k)) k[n] = 0; o.fs[i] = Object.assign({}, a, { k }); } else o.fs[i] = a; }
  for (const i in M.fs) if (!st.fs[i]) o.sup.push(+i);
  for (const c in st) if (!/^(fs|pend|v|av|autres)$/.test(c) && JSON.stringify(st[c]) !== JSON.stringify(M[c])) o[c] = st[c];
  for (const c in M) if (!(c in st) && !/^(fs|pend|v|av|autres|seen|dec|stack)$/.test(c)) (o.sans = o.sans || []).push(c);
  return o;
}
function charge(t) { const o = JSON.parse(t); if (o.v !== 2) return reprise(o, newSys()); const st = applique(o, newSys(o.ici)); if (o.autres) { st.autres = {}; for (const n in o.autres) if (X.MACHINES[n] || n === 'tssr-pc') st.autres[n] = applique(o.autres[n], newSys(n)); } return st; }
function applique(o, st) {
  for (const i of o.sup) delete st.fs[i];
  for (const i in o.fs) { const a = o.fs[i], b = st.fs[i]; if (b && a.t === 'd' && b.t === 'd') { const k = Object.assign({}, b.k); for (const n in a.k) if (a.k[n]) k[n] = a.k[n]; else delete k[n]; st.fs[i] = Object.assign({}, a, { k }); } else st.fs[i] = a; }
  for (const i in st.fs) { const n = st.fs[i]; if (n.t === 'd') for (const c in n.k) if (!st.fs[n.k[c]]) delete n.k[c]; }
  for (const c in o) if (!/^(fs|sup|v|autres|sans)$/.test(c)) st[c] = o[c]; for (const c of o.sans || []) delete st[c];
  if (!o.svc) st.procs = st.procs.filter(p => !/^\/usr\/sbin\/apache2/.test(p.c)); /* jusqu'à la 2.3.0, apache2 tournait sans être installé */
  st.pend = null; return st;
}
/* Lab commencé avec l'ancien moteur (jusqu'à la version 2.2.0) : comptes, dossiers personnels, /srv et /tmp sont repris sur une machine neuve. */
function reprise(o, st) {
  if (!o.fs || !o.users || !o.groups) throw new Error('état illisible');
  for (const g of o.groups) { const x = G(st, g.n); if (!x) groupe(st, g.n, g.gid, g.m); else x.m.length !== g.m.length && ecritGroupe(st, g.n, { m: g.m }); }
  for (const u of o.users) if (!U(st, u.n)) compte(st, { n: u.n, uid: u.uid, gid: u.gid, home: u.home, sh: '/bin/bash', ge: '', pw: u.pw ? empreinte(u.n + '1', u.pw) : '!' });
  const copie = (i, dir, nom) => { const n = o.fs[i]; if (!n) return; let j = st.fs[dir].k[nom]; if (n.t === 'd') { if (j == null) j = mkdirIn(st, dir, nom, n.m, n.u, n.g); Object.assign(st.fs[j], { m: n.m, u: n.u, g: n.g }); for (const k in n.k) copie(n.k[k], j, k); } else { const c = copie.vu[i]; if (c) { st.fs[dir].k[nom] = c; return; } j = copie.vu[i] = mk(st, n.t, n.m, n.u, n.g, n.t === 'l' ? { l: n.l } : { d: n.d }); st.fs[dir].k[nom] = j; } }; copie.vu = {};
  for (const d of ['home', 'srv', 'tmp']) { const i = o.fs[1] && o.fs[1].k[d]; if (i) copie(i, ROOT, d); }
  st.seen = o.seen || {}; st.hist = o.hist || []; if (U(st, o.user)) st.user = o.user; const w = walk(st, o.cwd || '/', true, 0, true); if (w.ino) st.cwd = o.cwd; st.stack = (o.stack || []).map(s => ({ user: s.user, cwd: s.cwd, sh: X.shell(st, s.user) })); st.sh = X.shell(st, st.user);
  if (o.procs) { st.procs = st.procs.filter(p => o.procs.some(q => q.pid === p.pid) || p.pid < 300); for (const p of o.procs) if (!st.procs.some(q => q.pid === p.pid)) st.procs.push(p); }
  return st;
}

/* ---------- Comptes : les fichiers de /etc font foi ---------- */
const memo = {};
const texte = (st, p) => { const w = walk(st, p, true, 0, true); return w.ino != null && st.fs[w.ino] ? st.fs[w.ino].d || '' : ''; };
const lignes = (st, p) => texte(st, p).split('\n').filter(l => l && l[0] !== '#');
const parse = (nom, t, f) => { const m = memo[nom]; if (m && m[0] === t) return m[1]; const r = f(); memo[nom] = [t, r]; return r; };
function users(st) { const t = texte(st, '/etc/passwd'), s = texte(st, '/etc/shadow'); return parse('u', t + '\0' + s, () => { const S = {}; for (const l of s.split('\n')) { const c = l.split(':'); S[c[0]] = c; }
  return t.split('\n').filter(l => /^[^#:]+:[^:]*:\d+:\d+:/.test(l)).map(l => { const c = l.split(':'), h = S[c[0]] || []; return { n: c[0], uid: +c[2], gid: +c[3], ge: c[4] || '', home: c[5] || '/', sh: c[6] || '/bin/sh', pw: h[1] == null ? '!' : h[1], ch: h[2] || '', min: h[3] || '0', max: h[4] || '99999', warn: h[5] || '7', exp: h[7] || '' }; }); }); }
function groups(st) { const t = texte(st, '/etc/group'); return parse('g', t, () => t.split('\n').filter(l => /^[^#:]+:[^:]*:\d+:/.test(l)).map(l => { const c = l.split(':'); return { n: c[0], gid: +c[2], m: (c[3] || '').split(',').filter(Boolean) }; })); }
const fichier = (st, p) => st.fs[walk(st, p, true, 0, true).ino];
const remplace = (st, p, n, l) => { const f = fichier(st, p); f.d = f.d.split('\n').map(x => x.split(':')[0] === n && x ? l : x).filter(x => x !== null).join('\n'); f.mt = now(st); };
const ajoute = (st, p, l) => { const f = fichier(st, p); f.d = f.d.replace(/\n?$/, '\n') + l + '\n'; f.mt = now(st); };
const lp = u => `${u.n}:x:${u.uid}:${u.gid}:${u.ge}:${u.home}:${u.sh}`, ls = u => `${u.n}:${u.pw}:${u.ch || Math.floor(JOUR / 864e5)}:${u.min || 0}:${u.max || 99999}:${u.warn || 7}::${u.exp || ''}:`, lg = g => `${g.n}:x:${g.gid}:${g.m.join(',')}`;
function compte(st, u) { ajoute(st, '/etc/passwd', lp(u)); ajoute(st, '/etc/shadow', ls(u)); }
function ecritCompte(st, n, o) { const u = Object.assign({}, U(st, n), o); remplace(st, '/etc/passwd', n, lp(u)); remplace(st, '/etc/shadow', n, ls(u)); }
function otCompte(st, n) { remplace(st, '/etc/passwd', n, null); remplace(st, '/etc/shadow', n, null); }
function groupe(st, n, gid, m) { ajoute(st, '/etc/group', lg({ n, gid, m: m || [] })); }
function ecritGroupe(st, n, o) { remplace(st, '/etc/group', n, lg(Object.assign({}, G(st, n), o))); }
const U = (st, n) => users(st).find(u => u.n === n), UID = (st, i) => users(st).find(u => u.uid === i), G = (st, n) => groups(st).find(g => g.n === n), GID = (st, i) => groups(st).find(g => g.gid === i);
/* Un compte effacé pendant sa session garde son numéro : un processus appartient à un UID, pas à un nom. */
const cur = st => U(st, st.user) || Object.assign({ n: st.user, uid: 65534, gid: 65534, ge: '', home: '/', sh: '/bin/sh' }, st.sh && st.sh.id, { pw: '!', efface: true });
/* Les groupes d'une session sont lus à la connexion : c'est pour cela qu'il faut se reconnecter après usermod -aG. */
const gidsLus = (st, u) => [u.gid, ...groups(st).filter(g => g.m.includes(u.n)).map(g => g.gid)].filter((x, i, a) => a.indexOf(x) === i);
const gidsOf = (st, u) => u.n === st.user && st.sh && st.sh.gr && st.sh.gr[0] === u.n ? st.sh.gr[1] : gidsLus(st, u);
const uname = (st, i) => (UID(st, i) || { n: String(i) }).n, gname = (st, i) => (GID(st, i) || { n: String(i) }).n;
function lectureSeule(st, n) { for (const i of st.dsk.ro) if (n === st.fs[i] || n.t === 'd' && (() => { let q = n; while (q && q.p !== ROOT && st.fs[q.p] !== q) { q = st.fs[q.p]; if (q === st.fs[i]) return true; } return false; })()) return true; return false; }
function can(st, n, bit, u) { u = u || cur(st); if (bit === 2 && st.dsk && st.dsk.ro && lectureSeule(st, n)) { X.vuRo = true; return false; } if (n.acl && u.uid !== 0) return ((acl(st, n, u)) & bit) !== 0; if (u.uid === 0) return bit !== 1 || n.t === 'd' || (n.m & 0o111) !== 0; const sh = n.u === u.uid ? 6 : gidsOf(st, u).includes(n.g) ? 3 : 0; return ((n.m >> sh) & bit) !== 0; }
/* Les ACL (setfacl) : propriétaire, puis utilisateur nommé, puis groupes, puis les autres. Le masque limite tout sauf le propriétaire et les autres. */
function acl(st, n, u) { const A = n.acl, m = n.m >> 3 & 7, nm = Object.keys(A.u).length || Object.keys(A.g).length; if (n.u === u.uid) return n.m >> 6 & 7; if (A.u[u.uid] != null) return A.u[u.uid] & m; const G = gidsOf(st, u); let v = null; if (G.includes(n.g)) v = A.go; for (const g in A.g) if (G.includes(+g)) v |= A.g[g]; return v != null ? nm ? v & m : v : n.m & 7; }
/* Les ACL par défaut d'un dossier passent à ce qu'on y crée */
function herite(st, dir, ino) { const D = st.fs[dir].acl && st.fs[dir].acl.d; if (!D) return; const n = st.fs[ino], c = n.t === 'd' ? 7 : 6; n.acl = { u: Object.assign({}, D.u), g: Object.assign({}, D.g), go: D.go }; if (n.t === 'd') n.acl.d = JSON.parse(JSON.stringify(D)); const m = Object.values(D.u).concat(Object.values(D.g), [D.go]).reduce((a, b) => a | b, 0); n.m = n.m & ~0o777 | (D.uo & c) << 6 | (m & c) << 3 | D.o & c; }
/* Peut-on retirer ce nom du dossier ? Avec le sticky bit (/tmp), seulement ses propres fichiers. */
const peutOter = (st, dir, n) => { const d = st.fs[dir], u = cur(st); return can(st, d, 2) && can(st, d, 1) && (!(d.m & 0o1000) || u.uid === 0 || n.u === u.uid || d.u === u.uid); };

/* ---------- Chemins ---------- */
const nomDe = (st, d, i) => { const k = st.fs[d].k; for (const n in k) if (k[n] === i) return n; return '?'; };
function absOf(st, ino) { const L = []; let i = ino; while (i !== ROOT && st.fs[i]) { const p = st.fs[i].p; if (!st.fs[p]) break; L.unshift(nomDe(st, p, i)); i = p; } return '/' + L.join('/'); }
/* Suit un chemin. Rend { ino, dir, name } ou { err }. ino = null : le dernier nom n'existe pas encore. libre : sans contrôler les droits. */
function walk(st, path, follow = true, depth = 0, libre = false) {
  if (depth > 10) return { err: E.loop };
  if (path === '') return { err: E.noent };
  let at = ROOT; if (path[0] !== '/') { const c = walk(st, st.cwd, true, depth + 1, true); if (c.ino == null) return { err: E.noent }; at = c.ino; }
  const C = path.split('/').filter(c => c && c !== '.'), fin = /\/\.?$/.test(path);
  if (!C.length) return { ino: at, dir: st.fs[at].p, name: at === ROOT ? '/' : nomDe(st, st.fs[at].p, at) };
  for (let i = 0; i < C.length; i++) {
    const c = C[i], last = i === C.length - 1, n = st.fs[at];
    if (n.t !== 'd') return { err: E.notdir }; if (!libre && !can(st, n, 1)) return { err: E.acces };
    if (c === '..') { at = n.p; if (last) return { ino: at, dir: st.fs[at].p, name: at === ROOT ? '/' : nomDe(st, st.fs[at].p, at) }; continue; }
    const j = Object.prototype.hasOwnProperty.call(n.k, c) ? n.k[c] : null; if (j == null) return last ? { ino: null, dir: at, name: c } : { err: E.noent };
    const m = st.fs[j];
    if (m.t === 'l' && (!last || follow || fin)) {
      const r = walk(st, m.l[0] === '/' ? m.l : absOf(st, at).replace(/\/$/, '') + '/' + m.l, true, depth + 1, libre); if (r.err) return r;
      if (last) return r.ino == null ? Object.assign(r, { casse: true }) : r; if (r.ino == null) return { err: E.noent }; at = r.ino; continue;
    }
    if (last) return fin && m.t !== 'd' ? { err: E.notdir } : { ino: j, dir: at, name: c };
    at = j;
  }
}
/* Le chemin complet, sans suivre le dernier lien */
function absPath(st, p) { const r = walk(st, p, false, 0, true); if (r.err) return null; if (r.ino != null && st.fs[r.ino].t === 'd') return absOf(st, r.ino); return absOf(st, r.dir).replace(/\/$/, '') + '/' + r.name; }
function links(st, ino) { const me = st.fs[ino]; if (me.t === 'd') return 2 + Object.values(me.k).filter(v => st.fs[v] && st.fs[v].t === 'd').length; let n = 0; for (const i in st.fs) { const x = st.fs[i]; if (x.t === 'd') for (const k in x.k) if (x.k[k] === ino) n++; } return n; }
function unlink(st, dir, name) { const i = st.fs[dir].k[name]; delete st.fs[dir].k[name]; st.fs[dir].mt = now(st); if (i != null && st.fs[i] && st.fs[i].t !== 'd' && links(st, i) === 0) delete st.fs[i]; }
function effaceArbre(st, dir, name) { const i = st.fs[dir].k[name], n = st.fs[i]; if (n.t === 'd') { for (const k of Object.keys(n.k)) effaceArbre(st, i, k); if (st.dsk && st.dsk.m.some(m => m.i === i)) return; delete st.fs[dir].k[name]; delete st.fs[i]; st.fs[dir].mt = now(st); } else unlink(st, dir, name); }

/* ---------- Lire et écrire, avec les droits de l'utilisateur ---------- */
const BINAIRE = '\u007fELF\u0002\u0001\u0001 (contenu binaire : illisible comme du texte)\n';
/* Rend { d } ou { err } */
function lit(st, p) {
  const r = walk(st, p); if (r.err || r.ino == null) return { err: r.err || E.noent }; const n = st.fs[r.ino];
  if (!can(st, n, 4)) return { err: E.acces, ino: r.ino }; if (n.t === 'd') return { err: E.isdir, ino: r.ino };
  if (n.t === 'c') return { d: r.name === 'zero' ? '\u0000'.repeat(8192) : /random$/.test(r.name) ? Array.from({ length: 8192 }, () => String.fromCharCode(Math.floor(Math.random() * 128))).join('') : '', ino: r.ino }; if (n.t === 'b') return { d: '', ino: r.ino };
  return { d: X.flux(n), ino: r.ino, bin: !!(n.x || n.ar || n.gz || n.b) };
}
/* Écrit ou ajoute. Rend null, ou le message d'erreur. */
function ecrit(st, p, d, ajout) {
  const r = walk(st, p); if (r.err) return r.err;
  if (r.ino != null) { const n = st.fs[r.ino]; if (n.t === 'd') return E.isdir; if (!can(st, n, 2)) return E.acces; if (n.t === 'c' || n.t === 'b') return null; const av = ajout && !n.x && !n.ar ? n.d : ''; for (const c of ['x', 'ar', 'gz', 'b']) delete n[c]; if (!ajout) delete n.gros; Object.assign(n, deflux(av + d)); n.mt = now(st); return null; }
  const D = st.fs[r.dir]; if (!can(st, D, 2) || !can(st, D, 1)) return E.acces; const u = cur(st);
  mkfileIn(st, r.dir, r.name, 0o666 & ~masque(st), u.uid, D.m & 0o2000 ? D.g : u.gid, ''); Object.assign(st.fs[D.k[r.name]], deflux(d)); return null;
}
const masque = st => st.sh && st.sh.um != null ? st.sh.um : 0o022;

/* ---------- Affichage ---------- */
const MOIS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const d2 = n => String(n).padStart(2, '0');
function modeStr(n) { const t = { d: 'd', l: 'l', c: 'c', b: 'b' }[n.t] || '-'; let s = ''; for (let i = 0; i < 3; i++) { const v = n.m >> (6 - 3 * i), sp = n.m & [0o4000, 0o2000, 0o1000][i], L = i === 2 ? 'tT' : 'sS'; s += (v & 4 ? 'r' : '-') + (v & 2 ? 'w' : '-') + (sp ? (v & 1 ? L[0] : L[1]) : v & 1 ? 'x' : '-'); } return t + s + (n.acl ? '+' : ''); }
function dateStr(st, ms) { const d = new Date(ms), vieux = now(st) - ms > 157788e5; return `${String(d.getDate()).padStart(2)} ${MOIS[d.getMonth()].padEnd(5)} ${vieux ? ' ' + d.getFullYear() : d2(d.getHours()) + ':' + d2(d.getMinutes())}`; }
const sizeOf = n => n.t === 'd' ? 4096 : n.t === 'l' ? octets(n.l) : n.b != null ? n.b : octets(n.d || '') + (n.gros || 0);
const humain = o => { if (o < 1024) return String(o); let i = -1; do { o /= 1024; i++; } while (o >= 1024 && i < 4); return (o < 10 ? (Math.ceil(o * 10) / 10).toFixed(1).replace('.', ',') : String(Math.ceil(o))) + 'KMGTP'[i]; };
/* /etc/hostname n'est lu qu'au démarrage : le modifier ne change pas le nom en cours */
const hote = st => st.hn || 'tssr-pc';
const ou = st => { const u = cur(st), p = st.cwd; return p === u.home ? '~' : p.startsWith(u.home + '/') && u.home !== '/' ? '~' + p.slice(u.home.length) : p; };
function prompt(st) { if (st.pend) return st.pend.prompt || ''; return `${st.user}@${hote(st)}:${ou(st)}${cur(st).uid === 0 ? '#' : '$'} `; }

Object.assign(X, { newSys, sauve, charge, empreinte, texte, lignes, users, groups, U, UID, G, GID, cur, gidsOf, gidsLus, uname, gname, can, peutOter, compte, ecritCompte, otCompte, groupe, ecritGroupe, fichier, absOf, absPath, walk, links, unlink, effaceArbre, lit, ecrit, masque, modeStr, dateStr, sizeOf, humain, hote, ou, prompt, MOIS, JOURS, d2, JOUR, BASHRC,
  node(st, path) { const r = walk(st, path, false, 0, true); return r.ino != null ? st.fs[r.ino] : null; } });
return X;
})();
