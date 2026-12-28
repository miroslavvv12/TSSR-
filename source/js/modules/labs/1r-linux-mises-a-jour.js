/* =====================================================================
   Linux simulé, 18 : les mises à jour automatiques (paquet unattended-upgrades), les réglages d'apt (/etc/apt/apt.conf.d).

   X.aptConf(st)   { V: { clé en minuscules: [nom, valeur] }, L: { clé: [nom, [valeurs]] }, mal } : tous les fichiers, dans l'ordre alphabétique
   X.majAuto(st)   ce qu'unattended-upgrade ferait maintenant : { D: paquets mis à jour, G: laissés à cause de la liste noire, R: 1 si la machine redémarrerait }
   Deux minuteries de Debian lancent le travail : apt-daily (relire les listes) et apt-daily-upgrade (installer). Leur délai au hasard n'est pas simulé.
   Contenu des fichiers et messages : paquet unattended-upgrades 2.9.1+nmu3 et apt 2.6.1, lus sur sources.debian.org le 28/12/2026. Les questions de dpkg-reconfigure sont traduites.
   ===================================================================== */
(() => {
const X = LinuxSim, C = X.cmd, root = X.root, lis = X.lis, { depots, joint, plusVieux, versionDe, installe, SECU } = X.apt0, CAT = X.PAQUETS, DC = '/etc/apt/apt.conf.d/', UU = 'unattended-upgrades', AUTO = DC + '20auto-upgrades', REG = DC + '50unattended-upgrades', JNL = '/var/log/unattended-upgrades/unattended-upgrades.log';

/* ---------- Les réglages d'apt ---------- */
function lisConf(t, f, R) {
  const J = []; let i = 0, l = 1; while (i < t.length) { const c = t[i]; if (c === '\n') { l++; i++; } else if (/\s/.test(c)) i++; else if (c === '#' || t.startsWith('//', i)) { while (i < t.length && t[i] !== '\n') i++; } else if (t.startsWith('/*', i)) { const e = t.indexOf('*/', i + 2), z = e < 0 ? t.length : e + 2; l += t.slice(i, z).split('\n').length - 1; i = z; } else if ('{};'.includes(c)) { J.push([c, l]); i++; } else if (c === '"') { const e = t.indexOf('"', i + 1); if (e < 0 || t.slice(i, e).includes('\n')) return `E: Erreur syntaxique ${f}:${l} : valeur suivie de choses illicites`; J.push(['v', l, t.slice(i + 1, e)]); i = e + 1; } else { const m = /^[^\s{};"]+/.exec(t.slice(i))[0]; J.push(['m', l, m]); i += m.length; } }
  const mal = (l, m) => `E: Erreur syntaxique ${f}:${l} : ${m}`, pile = []; let k = 0; const pose = (cle, v) => { const nu = cle.replace(/::$/, ''), q = nu.toLowerCase(); if (cle !== nu) { const e = R.L[q] || (R.L[q] = [nu, []]); e[1].push(v); } else R.V[q] = [nu, v]; };
  while (k < J.length) { const [q, l, v] = J[k++], pre = pile.length ? pile.join('::') + '::' : ''; if (q === ';') continue; if (q === '}') { if (!pile.length) return mal(l, 'valeur suivie de choses illicites'); pile.pop(); continue; } if (q === '{') return mal(l, 'le bloc commence sans aucun nom.'); const n = J[k];
    if (q === 'v') { if (!pile.length) return mal(l, 'valeur suivie de choses illicites'); if (!n || n[0] !== ';' && n[0] !== '}') return mal(n ? n[1] : l, n ? 'valeur suivie de choses illicites' : 'valeur aberrante à la fin du fichier'); pose(pre, v); continue; }
    if (!n) return mal(l, 'valeur aberrante à la fin du fichier'); if (n[0] === '{') { pile.push(v); k++; continue; } if (n[0] === ';') { pose(pre + v, ''); continue; } if (n[0] === '}') return mal(n[1], 'valeur suivie de choses illicites'); const s = J[k + 1]; if (!s) return mal(n[1], 'valeur aberrante à la fin du fichier'); if (s[0] !== ';' && s[0] !== '}') return mal(s[1], 'valeur suivie de choses illicites'); pose(pre + v, n[2]); k++; }
  return pile.length ? mal(l, 'valeur aberrante à la fin du fichier') : null;
}
X.aptConf = st => { const R = { V: {}, L: {}, mal: null }; for (const f of X.globe(st, DC + '*').sort()) { const n = f.split('/').pop(); if (!/^[\w.-]+$/.test(n) || /\./.test(n) && !/\.conf$/.test(n)) continue; const t = lis(st, f); if (t != null) { const m = lisConf(t, f, R); if (m) { R.mal = m; break; } } } return R; };
const val = (c, k) => (c.V[k.toLowerCase()] || [])[1], liste = (c, k) => (c.L[k.toLowerCase()] || [0, []])[1], jours = v => /^\d+$/.test(v || '') ? +v : v === 'always' ? 1 : 0, oui = v => /^(true|yes|1|on|with|enable)$/i.test(v || '');
C['apt-config'] = io => { const c = X.aptConf(io.st), k = io.a[1]; if (c.mal) { io.brut(c.mal); return 100; } if (io.a[0] !== 'dump') { io.brut('apt 2.6.1 (amd64)\nUtilisation : apt-config [options] commande\n\nCommandes les plus utilisées :\n  shell - fournit les valeurs de configuration via l\'interpréteur de commandes\n  dump - affiche la configuration'); return io.a.length ? 100 : 0; } const M = n => !k || n.toLowerCase().startsWith(k.toLowerCase()); for (const [n, v] of Object.values(c.V)) if (M(n)) io.out(`${n} "${v}";\n`); for (const [n, L] of Object.values(c.L)) if (M(n)) io.out(`${n} "";\n` + L.map(v => `${n}:: "${v}";\n`).join('')); return 0; };

/* ---------- Le paquet ---------- */
CAT[UU] = { v: '2.9.1+nmu3', t: 312, d: 'installe automatiquement les mises à jour de sécurité', dep: [], bin: ['unattended-upgrade', 'unattended-upgrades'], sbin: [], svc: [UU + '.service'], sug: 'bsd-mailx default-mta | mail-transport-agent needrestart powermgmt-base', page: 'https://wiki.debian.org/UnattendedUpgrades', f: [
  ['/var/log/unattended-upgrades', 0o750, null, 0, 4], ['/lib/systemd/system/' + UU + '.service', 0o644, X.gabarit('Unattended Upgrades Shutdown', 'man:unattended-upgrade(8)', 'ExecStart=/usr/share/unattended-upgrades/unattended-upgrade-shutdown --wait-for-signal\nKillMode=process\nTimeoutStopSec=1800', 'multi-user.target', 'network.target local-fs.target')],
  [AUTO, 0o644, 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n', 0, 0, 1],
  [REG, 0o644, `// Quelles mises à jour installer toutes seules : celles dont l'origine est dans cette liste.
// (Commentaires traduits et raccourcis pour le simulateur. Les réglages sont les vrais.)
Unattended-Upgrade::Origins-Pattern {
//      "origin=Debian,codename=\${distro_codename}-updates";
        "origin=Debian,codename=\${distro_codename},label=Debian";
        "origin=Debian,codename=\${distro_codename},label=Debian-Security";
        "origin=Debian,codename=\${distro_codename}-security,label=Debian-Security";
};

// Paquets à ne jamais mettre à jour tout seul (expressions régulières Python)
Unattended-Upgrade::Package-Blacklist {
    // Tous les paquets dont le nom commence par linux-
//  "linux-";

    // Le signe $ marque la fin du nom : libc6, mais pas libc6-dev
//  "libc6$";
};

// Envoyer un courriel à cette adresse
//Unattended-Upgrade::Mail "";

// Redémarrer SANS DEMANDER si une mise à jour l'exige
//Unattended-Upgrade::Automatic-Reboot "false";

// À quelle heure redémarrer, si c'est permis
//Unattended-Upgrade::Automatic-Reboot-Time "02:00";
`, 0, 0, 1]] };
X.DEMONS[UU + '.service'] = { exe: '/usr/share/unattended-upgrades/unattended-upgrade-shutdown', mem: 10.9, procs: () => [['/usr/bin/python3 /usr/share/unattended-upgrades/unattended-upgrade-shutdown --wait-for-signal', 0]] };
X.PROGS.bin.push('apt-config'); X.PROGS.sbin.push('dpkg-reconfigure');

/* ---------- Le travail de la nuit ---------- */
const enCours = (c, n) => { const O = liste(c, 'Unattended-Upgrade::Origins-Pattern').concat(liste(c, 'Unattended-Upgrade::Allowed-Origins')), s = O.some(x => /security/i.test(x)), u = O.some(x => /-updates/i.test(x)); return SECU.test(n) ? s : u; };
const noire = (c, n) => liste(c, 'Unattended-Upgrade::Package-Blacklist').some(x => { try { return new RegExp('^(?:' + x + ')').test(n); } catch (e) { return false; } });
/* un paquet de même source et de même version qu'un paquet interdit reste avec lui */
const lie = (c, n) => noire(c, n) || Object.keys(CAT).some(m => CAT[m].v === CAT[n].v && noire(c, m) && (CAT[m].dep.includes(n) || CAT[n].dep.includes(m)));
X.majAuto = st => { const c = X.aptConf(st), V = plusVieux(st).filter(n => !st.paq[n].h && enCours(c, n)), G = V.filter(n => lie(c, n)), D = V.filter(n => !G.includes(n)); return { c, D, G, R: oui(val(c, 'Unattended-Upgrade::Automatic-Reboot')) && D.some(n => /^linux-image/.test(n)) ? 1 : 0 }; };
const note = (st, L) => { const d = X.iso(X.now(st)).slice(0, 19).replace('T', ' '); X.installe(st, JNL, (lis(st, JNL) || '') + L.map(l => `${d},214 INFO ${l}\n`).join(''), 0o644, 0, 4); };
C['unattended-upgrade'] = C['unattended-upgrades'] = io => {
  const st = io.st, a = io.a, dbg = a.some(x => /^(-d|--debug)$/.test(x)), sec = a.includes('--dry-run'), dit = dbg || a.some(x => /^(-v|--verbose)$/.test(x)), P = s => { if (dit) io.out(s + '\n'); }; if (a.some(x => /^(-h|--help)$/.test(x))) { io.out('Usage: unattended-upgrade [options]\n\nOptions:\n  -h, --help     affiche cette aide\n  -d, --debug    affiche ce qu\'il fait\n  -v, --verbose  affiche les étapes\n  --dry-run      simule, sans rien installer\n'); return 0; } if (!root(st)) { io.brut('Vous devez être administrateur pour lancer cette application'); return 1; }
  const m = X.majAuto(st), c = m.c; if (c.mal) { io.brut(c.mal); return 1; } st.seen['uu'] = (st.seen['uu'] || 0) + 1; const O = liste(c, 'Unattended-Upgrade::Origins-Pattern').map(x => x.replace(/\$\{distro_codename\}/g, 'bookworm')), N = liste(c, 'Unattended-Upgrade::Package-Blacklist'), J = ['Démarrage du script de mise à niveau automatique', `Les origines permises sont : ${O.join(', ')}`, `Paquets initialement sur la liste noire : ${N.join(' ')}`]; J.forEach(P);
  const e = m.D.length && joint(st, 'http://security.debian.org/debian-security'); if (e) { J.push('Échec du téléchargement : ' + e); P(J[3]); note(st, J.slice(3)); return 1; } if (dbg) for (const n of m.G) P(`${n} est sur la liste noire : laissé tel quel`);
  if (!m.D.length) { const f = 'Aucun paquet à mettre à niveau automatiquement ni à supprimer automatiquement'; P(f); if (!sec) note(st, J.concat(f)); return 0; } const Nv = [...new Set(m.D.flatMap(n => CAT[n].dep.filter(x => (st.paq[x] || {}).e !== 'ii')))]; J.push(`Paquets mis à niveau : ${m.D.join(' ')}`); P(J[3]); if (sec) return 0;
  for (const n of Nv) installe(st, n, 1); for (const n of m.D) { st.paq[n].v = versionDe(st, n); for (const s of CAT[n].svc) if (X.active(st, s)) { X.arrete(st, s); X.demarre(st, s); } st.seen['uu:' + n] = true; } X.paqJournal(st, 'upgrade', Nv.concat(m.D)); st.dec += 8; const F = ['Écriture du journal de dpkg dans /var/log/unattended-upgrades/unattended-upgrades-dpkg.log', 'Toutes les mises à niveau ont été installées']; F.forEach(P); if (m.R) { F.push('Redémarrage de la machine demandé'); io.out(`(Avec Automatic-Reboot, la machine redémarrerait ${val(c, 'Unattended-Upgrade::Automatic-Reboot-Time') ? 'à ' + val(c, 'Unattended-Upgrade::Automatic-Reboot-Time') : 'tout de suite'}. Ce redémarrage n'est pas joué ici.)\n`); st.uuR = 1; } note(st, J.concat(F)); return 0;
};
/* le script lancé par les deux minuteries */
C['apt.systemd.daily'] = io => { const st = io.st, c = X.aptConf(st), F = st.aptJ = st.aptJ || {}, du = k => { const j = jours(val(c, 'APT::Periodic::' + k)), n = X.now(st); if (!j || F[k] && n - F[k] < j * 864e5 - 36e5) return false; F[k] = n; return true; }; if (c.mal || !root(st)) return c.mal ? 100 : 1; if (io.a[0] === 'update') { if (du('Update-Package-Lists')) { const d = depots(st), L = (d.L || []).filter(q => !joint(st, q[0])); if (!d.mal && L.length) st.apt = { t: X.now(st), src: L }; } return 0; } if ((st.paq[UU] || {}).e === 'ii' && du('Unattended-Upgrade')) return C['unattended-upgrade'](Object.assign({}, io, { a: [] })); return 0; };

/* ---------- Les minuteries de Debian ---------- */
X.NEUF.push((st, pose) => {
  pose('/usr/lib/apt', { t: 'd', m: 0o755, u: 0, g: 0, k: {} }); pose('/usr/lib/apt/apt.systemd.daily', { t: 'f', m: 0o755, u: 0, g: 0, d: '', x: 'apt.systemd.daily', b: 18174 }); const f = (n, d) => pose('/usr/lib/systemd/system/' + n, { t: 'f', m: 0o644, u: 0, g: 0, d });
  for (const [n, d, t, a, s] of [['apt-daily', 'Daily apt download activities', '*-*-* 6,18:00', 'update', '12h'], ['apt-daily-upgrade', 'Daily apt upgrade and clean activities', '*-*-* 6:00', 'install', '60m']]) { f(n + '.timer', `[Unit]\nDescription=${d}\n\n[Timer]\nOnCalendar=${t}\nRandomizedDelaySec=${s}\nPersistent=true\n\n[Install]\nWantedBy=timers.target\n`); f(n + '.service', `[Unit]\nDescription=${d}\nDocumentation=man:apt(8)\n\n[Service]\nType=oneshot\nExecStart=/usr/lib/apt/apt.systemd.daily ${a}\n`); X.lie(st, `/etc/systemd/system/timers.target.wants/${n}.timer`, `/lib/systemd/system/${n}.timer`); st.svc[n + '.timer'] = { a: 'active', t: X.boot(st) + 5000, sub: 'waiting' }; }
});
/* Joue la nuit jusqu'à 7 heures demain, sur l'état donné (à appeler sur une copie) */
X.nuitApt = st => { const d = new Date(X.now(st)); d.setDate(d.getDate() + 1); d.setHours(6, 30, 0, 0); st.dec = Math.round((+d - Date.now()) / 1000); st.cronT = +d - 35 * 6e4; delete st.aptJ; X.tic(st); return st; };

/* ---------- dpkg-reconfigure ---------- */
C['dpkg-reconfigure'] = function* (io) {
  const st = io.st, n = io.a.filter(x => x[0] !== '-')[0]; if (!root(st)) { io.brut('/usr/sbin/dpkg-reconfigure doit être lancé par le superutilisateur'); return 1; } if (!n) { io.brut('Veuillez indiquer un paquet à reconfigurer'); return 1; } if ((st.paq[n] || {}).e !== 'ii') { io.brut(`/usr/sbin/dpkg-reconfigure : ${n} n'est pas installé`); return 1; }
  if (n !== UU) { io.brut(`(dpkg-reconfigure ${n} n'est pas simulé ici.)`); return 1; } io.out('Configuration de unattended-upgrades\n------------------------------------\n\nLes mises à jour peuvent être téléchargées et installées toutes seules, chaque jour.\n\n'); const r = yield* io.ligne({ prompt: 'Télécharger et installer automatiquement les mises à jour de la version stable ? [oui/non] ' }), v = /^(o|y)/i.test(r || '') ? 1 : 0; X.installe(st, AUTO, `APT::Periodic::Update-Package-Lists "${v}";\nAPT::Periodic::Unattended-Upgrade "${v}";\n`); io.out(`\nReplacing config file ${AUTO} with new version\n`); st.seen['uu-reconf'] = v; return 0; };
Object.assign(X.HELP, { 'unattended-upgrades': 'autre nom de unattended-upgrade', 'unattended-upgrade': 'installe les mises à jour de sécurité toutes seules (-d : montre tout ; --dry-run : simule)', 'apt-config': 'montre les réglages d\'apt (dump)', 'dpkg-reconfigure': 'repose les questions d\'installation d\'un paquet (unattended-upgrades seulement, ici)' });
})();
