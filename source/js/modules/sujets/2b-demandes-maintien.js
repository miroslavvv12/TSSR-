/* =====================================================================
   Les demandes du bloc 3, « Maintenir l'exploitation et contribuer à la sécurité » : restaurer, corriger un script écrit par une IA, mettre à jour, surveiller, faire tourner un journal, fermer l'accès SSH, trier les comptes d'administration.
   Même format que 2-demandes.js. On essaie vraiment, sur une copie du serveur : le script est lancé, les nuits passent, le serveur redémarre. Aucun DOM ici.
   Sécurité : défensive seulement. L'attaque du sujet n'est qu'une suite de lignes dans un journal.
   ===================================================================== */
(() => {
const S = Societe, G = Demandes, X = LinuxSim, D = WsAD, { part, nu, comme, compte, groupe, lie, tcp } = G, JOUR = 864e5;
const root = (o, c) => comme(o, 'root', c).out || '', iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/* Faire passer du temps sur la copie : les tâches planifiées tournent */
const passe = (st, ms) => { const t = X.now(st); st.cronT = t; st.dec += Math.round(ms / 1000); X.tic(st); };

/* ---------- Ce que ces demandes trouvent en arrivant ---------- */
const SAU = '/var/backups/intranet', WWW = '/var/www/intranet', page = (v, t, x) => `<!DOCTYPE html>\n<html lang="fr">\n<head><meta charset="utf-8"><title>${t}</title></head>\n<body>\n<h1>${t}</h1>\n${x}\n</body>\n</html>\n`;
const VERS = v => [`<p>${v.pg[1]}, première version, à relire.</p>`, `<p>${v.pg[1]}, version validée par la direction.</p>`], MOT = 'Note du jour';
const DEFAUT = v => { const { d, n, nom, f } = v.sv; return `#!/bin/bash\n# Sauvegarde des sites. Script écrit par une IA, jamais essayé.\nSOURCE=/var/www\nDEST=${d}\n\nmkdir -p "$DEST"\ntar czf "$DEST/sites.tar.gz" "$SOURCE" 2>/dev/null\n\n# garder ${n} jours\n${f ? `find "$DEST" -type f -mtime -${n} -exec rm -f {} \\;` : `find "$DEST" -mtime -${n} -delete`}\n\nlogger -t ${nom} "Sauvegarde terminée"\necho "Sauvegarde terminée"\n`; };
const SCR = v => `/usr/local/sbin/${v.sv.nom}`, LOG = v => `/var/log/${v.jl.app}/${v.jl.app}.log`;
S.AVANT[3] = (p, v) => {
  const L = p.L, t0 = X.now(L), pose = (f, c, m) => { X.installe(L, f, c); if (m) X.noeud(L, f).m = m; }, r = L2 => Tickets.root(p, L2, 1), f = `${WWW}/${v.pg[0]}.html`, idx = X.lis(L, WWW + '/index.html'), ar = k => `${SAU}/intranet-${iso(t0 - k * JOUR)}.tar.gz`, tar = k => [`tar czf ${ar(k)} -C /var/www intranet`, `touch -d "${iso(t0 - k * JOUR)} 01:30" ${ar(k)}`];
  X.dossier(L, SAU); pose(f, page(v, v.pg[1], VERS(v)[0])); r(tar(4)); pose(f, page(v, v.pg[1], VERS(v)[1])); r([...tar(3), ...tar(2)]); r([`rm ${f}`, ...tar(1)]); X.installe(L, WWW + '/index.html', idx.replace('</body>', `<h2>${MOT}</h2>\n<p>Réunion à 14 h, salle du haut.</p>\n</body>`));
  pose(SCR(v), DEFAUT(v), 0o755); if (v.d3 === 'journal') { X.dossier(L, `/var/log/${v.jl.app}`); r([`fallocate -l ${v.jl.mo}M ${LOG(v)}`]); }
  const d = L.dec, ip = `${v.b}.${v.at.h}`, N = v.at.u; L.dec = d - 9 * 3600; for (let i = 0; i < 14; i++) { L.dec += 7; X.note(L, 'sshd', `Failed password for ${N === 'root' ? 'root' : 'invalid user ' + N} from ${ip} port ${41200 + i * 6} ssh2`, { p: 2300 + i, f: 'auth.log', n: 5 }); } L.dec = d - 2 * 3600; X.note(L, 'sshd', `Accepted password for dimitri from ${v.b}.20 port 50112 ssh2`, { p: 2400, f: 'auth.log', n: 6 }); L.dec = d;
  if (v.ad) { const A = p.A, g = v.pre, adm = D.bySam(A, 'Admins du domaine', 'group'); WsMis.x.mkU(A, g.p, g.n, g.sam, 'Informatique'); const u = D.bySam(A, g.sam); u.last = D.now() - 190 * JOUR; u.desc = 'Prestataire'; adm.m = [...adm.m, u.i, D.bySam(A, v.gens[v.tr].sam).i]; }
};

/* ---------- Restaurer ---------- */
const PG = o => `${WWW}/${o.v.pg[0]}.html`, texteP = o => X.lis(o.P.L, PG(o)) || '', revenue = o => texteP(o).includes(o.v.pg[1]);
const RESTAURE = { id: 'restaure', t: 'Restaurer une page perdue', l: 'SRV-WEB',
  dem: v => [`La page http://intranet.tssr.lan/${v.pg[0]}.html, « ${v.pg[1]} », a disparu hier. Personne ne sait comment. Remets-la, dans sa dernière version.`, `Chaque nuit, une archive du dossier de l'intranet est rangée dans ${SAU}.`, 'Le reste de l\'intranet a changé ce matin : les autres pages ne doivent pas revenir en arrière.'],
  q: [
    { n: 'La page est revenue, dans sa dernière version', p: 5, s: 'sauvegarde', f: o => texteP(o).includes(VERS(o.v)[1]) ? 1 : texteP(o).includes(VERS(o.v)[0]) ? .4 : 0, d: o => texteP(o).includes(VERS(o.v)[0]) ? 'La page est revenue, mais dans une version plus ancienne : une archive plus récente la contient aussi.' : `${PG(o)} n'existe pas, ou ne contient pas la page. La dernière archive ne la contient pas : la page avait déjà disparu.` },
    { n: 'Elle s\'ouvre dans un navigateur', p: 2, s: 'lxdroits', si: revenue, f: o => { root(o, 'systemctl start nginx'); const r = X.sert(o.Q.L, { h: 'intranet.tssr.lan', port: 80, p: `/${o.v.pg[0]}.html`, ip: o.v.b + '.20', dst: o.v.b + '.30', m: 'GET', ag: 'examen' }); return r && r.c === 200 && r.b.includes(o.v.pg[1]) ? 1 : 0; }, d: o => revenue(o) ? 'Le fichier est là, mais nginx ne peut pas le donner : regarde ses droits.' : 'La page n\'est pas revenue.' },
    { n: 'Les autres pages n\'ont pas reculé', p: 3, s: 'sauvegarde', si: revenue, f: o => (X.lis(o.P.L, WWW + '/index.html') || '').includes(MOT) ? 1 : 0, d: o => revenue(o) ? `L'accueil de l'intranet a perdu sa « ${MOT.toLowerCase()} » de ce matin : toute l'archive a été remise par-dessus. On n'extrait que le fichier perdu.` : 'La page n\'est pas revenue.' }],
  rep: (v, P) => { const L = P ? Tickets.root(P, [`ls ${SAU}`]).trim().split(/\s+/).sort() : [], a = L[L.length - 2] || 'intranet-AAAA-MM-JJ.tar.gz'; return [['SRV-WEB', [`for a in ${SAU}/*.tar.gz; do echo $a; tar tzf $a | grep ${v.pg[0]}; done`, `tar xzf ${SAU}/${a} -C /var/www intranet/${v.pg[0]}.html`]]]; },
  piege: 'La dernière sauvegarde n\'est pas toujours la bonne : ici, elle a été faite après la perte. On regarde ce que contient chaque archive avant d\'extraire.' };

/* ---------- Le script écrit par une IA ---------- */
/* On le lance sur la copie : deux jours de suite avec de vieilles archives, puis avec un dossier source absent */
function essaie(o) {
  if (o.scr) return o.scr; const st = o.Q.L, { d, n } = o.v.sv, f = SCR(o.v), ls = () => root(o, `ls -1 ${d}`).split('\n').map(x => x.trim()).filter(Boolean), nom = k => `sites-${iso(X.now(st) - k * JOUR)}.tar.gz`, va = () => +((/code=(\d+)/.exec(root(o, `${f} > /dev/null 2>&1; echo code=$?`)) || [])[1] || 0);
  const prep = () => { root(o, `rm -rf ${d}`); root(o, `mkdir -p ${d}`); const R = [2, n - 2, n + 4, n + 40].map(nom); [2, n - 2, n + 4, n + 40].forEach((k, i) => root(o, `touch -d "${k} days ago" ${d}/${R[i]}`)); root(o, `touch -d "${n + 60} days ago" ${d}/LISEZMOI.txt`); return R; };
  if (!X.noeud(st, f)) return o.scr = { absent: 1 }; const R = prep(), c1 = va(), L1 = ls(), neufs = L1.filter(x => !R.includes(x) && x !== 'LISEZMOI.txt'), a = neufs.find(x => /\.(tar|tgz|tar\.\w+)$/.test(x)), plein = a ? /intranet\/index\.html/.test(root(o, `tar tf ${d}/${a} 2>/dev/null`)) : false;
  passe(st, JOUR); va(); const L2 = ls(), date = !!a && L2.includes(a) && L2.some(x => !L1.includes(x)); const R2 = prep(); root(o, 'mv /var/www /var/www.absent'); const c2 = va(), L3 = ls(); root(o, 'mv /var/www.absent /var/www');
  return o.scr = { c1, a, plein, date, garde: R.slice(0, 2).every(x => L1.includes(x)), jette: R.slice(2).every(x => !L1.includes(x)), note: L1.includes('LISEZMOI.txt'), c2, reste: R2.every(x => L3.includes(x)) };
}
const tri = r => r.garde && r.jette;
const SCRIPT = { id: 'script', t: 'Corriger un script avant de s\'en servir', l: 'SRV-WEB',
  dem: v => [`Un collègue a demandé à une IA un script de sauvegarde des sites : ${SCR(v)}. Personne ne l'a relu ni essayé. Corrige-le, ou réécris-le au même endroit.`, `Il doit faire chaque jour une archive de /var/www dans ${v.sv.d}, nommée « sites-AAAA-MM-JJ.tar.gz ».`, `Il efface les archives de plus de ${v.sv.n} jours, et rien d'autre : d'autres fichiers sont rangés dans ce dossier.`, 'Si l\'archive ne peut pas être faite, il n\'efface rien et se termine par un code d\'erreur (autre que 0).', 'On le planifiera plus tard : ne t\'en occupe pas.'],
  q: [
    { n: 'Chaque jour a son archive, qui contient les sites', p: 3, s: 'bash', f: o => { const r = essaie(o); return r.date ? part([1, r.plein]) : 0; }, d: o => { const r = essaie(o); return r.absent ? `${SCR(o.v)} n'existe plus.` : !r.a ? 'On a lancé le script : aucune archive ne reste dans le dossier.' : !r.date ? 'L\'archive du lendemain remplace celle de la veille : son nom ne contient pas la date.' : 'L\'archive ne contient pas les pages des sites.'; } },
    { n: v => `Il garde ${v.sv.n} jours, et efface ce qui est plus vieux`, p: 4, s: 'scriptia', f: o => { const r = essaie(o); return r.absent ? 0 : tri(r) ? 1 : 0; }, d: o => { const r = essaie(o); return r.absent ? 'Pas de script à essayer.' : !r.garde ? 'Il efface les archives récentes, et garde les vieilles : « -mtime -N » veut dire « il y a moins de N jours ».' : `Des archives de plus de ${o.v.sv.n} jours sont toujours là.`; } },
    { n: 'Il n\'efface rien d\'autre', p: 2, s: 'scriptia', si: o => { const r = essaie(o); return !r.absent && tri(r); }, f: o => essaie(o).note ? 1 : 0, d: o => essaie(o).note === false && tri(essaie(o)) ? 'Un vieux fichier qui n\'est pas une archive a été effacé : la recherche doit viser « sites-*.tar.gz ».' : 'Le tri des archives ne marche pas encore.' },
    { n: 'Si l\'archive échoue, il n\'efface rien et le dit', p: 4, s: 'scriptia', f: o => { const r = essaie(o); return r.absent || !r.date ? 0 : part([r.c2, r.c2 && r.reste]); }, d: o => { const r = essaie(o); return r.absent || !r.date ? 'Le script ne fait pas encore une archive par jour.' : !r.c2 ? 'On a rendu /var/www introuvable : le script a quand même fini avec le code 0, comme si tout allait bien.' : 'L\'archive a échoué, et de vieilles sauvegardes ont été effacées quand même : au bout de quelques jours, il ne reste plus rien.'; } }],
  rep: v => { const { d, n, nom } = v.sv; return [['SRV-WEB', [`cat ${SCR(v)}`, `cat > ${SCR(v)} << 'FIN'\n#!/bin/bash\nSOURCE=/var/www\nDEST=${d}\nARCHIVE="$DEST/sites-$(date +%F).tar.gz"\n\nmkdir -p "$DEST"\nif ! tar czf "$ARCHIVE" -C /var "$(basename "$SOURCE")"; then\n    logger -t ${nom} "ECHEC de la sauvegarde"\n    exit 1\nfi\nfind "$DEST" -type f -name 'sites-*.tar.gz' -mtime +${n} -delete\nlogger -t ${nom} "Sauvegarde faite : $ARCHIVE"\nFIN`, `chmod 755 ${SCR(v)}`, SCR(v)]]]; },
  piege: 'Le script de l\'IA avait l\'air juste et affichait « Sauvegarde terminée ». Il effaçait pourtant les archives récentes, même la sienne. Un script qui supprime s\'essaie d\'abord sans supprimer : remplace -delete par -print.' };

/* ---------- Les mises à jour ---------- */
const attend = o => { if (o.att != null) return o.att; root(o, 'apt update'); return o.att = root(o, 'apt list --upgradable 2>/dev/null').split('\n').filter(x => /^\S+\/\S+ /.test(x)).map(x => x.split('/')[0]); };
const seules = o => root(o, 'apt-config dump 2>/dev/null').match(/Unattended-Upgrade "([1-9]\d*)"/);
const MAJ = { id: 'maj', t: 'Mettre SRV-WEB à jour', l: 'SRV-WEB',
  dem: () => ['Personne n\'a mis SRV-WEB à jour depuis plusieurs semaines. Installe toutes les mises à jour qui attendent.', 'Ensuite, les mises à jour de sécurité devront s\'installer toutes seules, chaque jour.'],
  q: [
    { n: 'Plus aucune mise à jour n\'attend', p: 4, s: 'misesajour', f: o => attend(o).length ? 0 : 1, d: o => `En attente : ${lie(attend(o))}. La commande « apt update » rafraîchit seulement la liste, « apt upgrade » installe.` },
    { n: 'Les prochaines s\'installeront toutes seules', p: 4, s: 'misesajour', f: o => auto(o) ? 1 : 0, d: o => X.majAuto(o.P.L).c && auto1(o) ? 'Le réglage existe, mais ce qui le lance chaque jour est arrêté.' : 'Rien n\'installe les mises à jour de sécurité sans toi : il manque unattended-upgrades, ou il n\'est pas activé.' }],
  rep: () => [['SRV-WEB', ['apt update', 'apt upgrade -y', 'apt install -y unattended-upgrades', 'cat /etc/apt/apt.conf.d/20auto-upgrades']]],
  piege: 'Un serveur s\'arrête rarement à cause d\'une mise à jour. Il est attaqué bien plus souvent à cause d\'une mise à jour qui manque. On les installe, et on vérifie que le service marche encore.' };
const auto1 = o => { const c = X.lis(o.P.L, '/etc/apt/apt.conf.d/20auto-upgrades') || ''; return /Unattended-Upgrade\s+"[1-9]/.test(c); };
const auto = o => /ii\s+unattended-upgrades/.test(root(o, 'dpkg -l unattended-upgrades 2>/dev/null')) && (auto1(o) || !!seules(o)) && X.active(o.P.L, 'apt-daily-upgrade.timer');

/* ---------- Surveiller l'intranet ---------- */
const SURV = '/var/log/surveille-intranet.log';
function garde(o) {
  if (o.gar) return o.gar; const st = o.Q.L, demie = () => { for (let i = 0; i < 10; i++) passe(st, 18e4); }, lit = () => (X.lis(st, SURV) || '').split('\n').filter(x => x.trim()); root(o, 'systemctl start nginx'); passe(st, 6e4); const n0 = lit().length; demie(); const n1 = lit().length;
  root(o, 'systemctl stop nginx'); demie(); const L = lit(); return o.gar = { bon: n1 - n0, mal: L.length - n1, l: L[L.length - 1] || '' };
}
const SURVEILLE = { id: 'surveille', t: 'Être prévenu quand l\'intranet s\'arrête', l: 'SRV-WEB',
  dem: () => ['Deux fois ce mois-ci, le personnel a découvert la panne de l\'intranet avant toi. Toutes les 5 minutes, SRV-WEB doit vérifier lui-même que http://intranet.tssr.lan répond.', `S'il ne répond pas, une ligne s'ajoute dans ${SURV}, avec la date et l'heure. S'il répond, rien ne s'écrit.`],
  q: [
    { n: 'Une ligne s\'écrit quand l\'intranet ne répond plus', p: 5, s: 'supervision', f: o => garde(o).mal > 0 ? 1 : 0, d: () => `On a arrêté nginx, puis laissé passer 30 minutes : rien de neuf dans ${SURV}. Vérifie la ligne de cron, le compte qui la lance, et le signe % (il s'écrit \\%).` },
    { n: 'Rien ne s\'écrit quand il répond', p: 3, s: 'supervision', si: o => garde(o).mal > 0, f: o => garde(o).bon ? 0 : 1, d: o => garde(o).mal > 0 ? `L'intranet répondait, et ${garde(o).bon} lignes se sont ajoutées en 30 minutes. Une alerte qui sonne tout le temps, plus personne ne la lit.` : 'La surveillance n\'écrit rien.' },
    { n: 'La vérification se fait toutes les 5 minutes', p: 2, s: 'taches', si: o => garde(o).mal > 0, f: o => garde(o).mal >= 5 && garde(o).mal <= 7 ? 1 : 0, d: o => garde(o).mal > 0 ? `En 30 minutes de panne, il y a eu ${garde(o).mal} ligne${garde(o).mal > 1 ? 's' : ''}. On en attend 6.` : 'La surveillance n\'écrit rien.' },
    { n: 'La ligne dit la date et l\'heure', p: 2, s: 'journaux', si: o => garde(o).mal > 0, f: o => part([/\d{1,2}\s?[:h]\s?\d{2}/.test(garde(o).l), /\d{4}|\d{1,2}[/-]\d{1,2}|(janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc|jan|feb|dec)/i.test(garde(o).l)]), d: o => garde(o).mal > 0 ? `La ligne écrite : « ${garde(o).l.slice(0, 90)} ». Sans la date et l'heure, on ne peut pas dire combien de temps la panne a duré.` : 'La surveillance n\'écrit rien.' }],
  rep: () => [['SRV-WEB', [`echo '*/5 * * * * root curl -sf -o /dev/null http://intranet.tssr.lan || echo "$(date "+\\%F \\%T") intranet muet" >> ${SURV}' > /etc/cron.d/surveille-intranet`]]],
  piege: 'Une surveillance se teste dans les deux sens : arrête le service et attends la ligne, puis relance-le et vérifie que plus rien ne s\'écrit.' };

/* ---------- Un journal qui grossit ---------- */
const dosL = v => `/var/log/${v.jl.app}`, poids = o => { const n = X.noeud(o.P.L, dosL(o.v)); if (!n) return 0; return +(root(o, `du -sm ${dosL(o.v)}`).split(/\s/)[0] || 0); };
function tourne(o) {
  if (o.tou) return o.tou; const st = o.Q.L, f = LOG(o.v), d = dosL(o.v), base = f.split('/').pop(), ls = () => root(o, `ls -1 ${d}`).split('\n').map(x => x.trim()).filter(x => x && x !== base), jour = g => { passe(st, JOUR + 6e4); root(o, `echo "ligne de journal" >> ${f}`); return root(o, `logrotate ${g} /etc/logrotate.conf 2>&1`); };
  root(o, `rm -f ${d}/${base}.* ${d}/${base}-*`); root(o, `echo depart > ${f}`); root(o, 'logrotate /etc/logrotate.conf'); const a = ls().length; jour(''); const b = ls().length; jour(''); const c = ls().length; for (let i = 0; i < o.v.jl.n + 3; i++) jour('-f'); const L = ls(); return o.tou = { jour: b > a && c > b, L, gz: L.filter(x => /\.(gz|xz|bz2|zst)$/.test(x)).length, la: !!X.noeud(st, f) };
}
const JOURNAL = { id: 'journal', t: 'Un disque qui se remplit', l: 'SRV-WEB',
  dem: v => ['Le disque de SRV-WEB se remplit : un fichier de /var/log grossit sans arrêt. Trouve-le.', 'Fais de la place : son dossier doit revenir sous 10 Mo. Les anciennes lignes ne servent plus, mais l\'application continue d\'écrire dans le même fichier : il doit exister.', `Ensuite, ce journal doit tourner tout seul, chaque jour. On garde ${v.jl.n} anciens fichiers, compressés.`],
  q: [
    { n: 'La place est rendue, et le journal existe toujours', p: 3, s: 'journaux', f: o => poids(o) < 10 ? X.noeud(o.P.L, LOG(o.v)) ? 1 : .5 : 0, d: o => poids(o) < 10 ? `${LOG(o.v)} n'existe plus : l'application n'a plus où écrire. On vide un journal, on ne le supprime pas.` : `${dosL(o.v)} pèse encore ${poids(o)} Mo.` },
    { n: 'Le journal tourne tout seul chaque jour', p: 4, s: 'journaux', f: o => tourne(o).jour ? 1 : tourne(o).L.length ? .5 : 0, d: o => tourne(o).L.length ? 'Il tourne, mais pas chaque jour : sans « daily », c\'est le réglage de /etc/logrotate.conf, une fois par semaine.' : 'On a fait passer des jours, et logrotate n\'a pas touché ce journal. Son réglage se range dans /etc/logrotate.d.' },
    { n: v => `${v.jl.n} anciens fichiers sont gardés`, p: 3, s: 'journaux', si: o => tourne(o).L.length, f: o => tourne(o).L.length === o.v.jl.n ? 1 : 0, d: o => tourne(o).L.length ? `Après plusieurs jours, il en reste ${tourne(o).L.length}, au lieu de ${o.v.jl.n}.` : 'Le journal ne tourne pas.' },
    { n: 'Les anciens fichiers sont compressés', p: 2, s: 'journaux', si: o => tourne(o).L.length, f: o => tourne(o).gz >= tourne(o).L.length - 1 && tourne(o).gz ? 1 : 0, d: o => tourne(o).L.length ? 'Ils gardent toute leur taille : il manque « compress ».' : 'Le journal ne tourne pas.' }],
  rep: v => [['SRV-WEB', ['du -sh /var/log/* | sort -h', `truncate -s 0 ${LOG(v)}`, `printf '${LOG(v)} {\\n    daily\\n    rotate ${v.jl.n}\\n    compress\\n    missingok\\n    notifempty\\n}\\n' > /etc/logrotate.d/${v.jl.app}`, 'logrotate -d /etc/logrotate.conf']]],
  piege: 'Supprimer un journal ouvert par une application ne rend pas toujours la place : elle continue d\'écrire dans le fichier supprimé. On le vide, avec truncate -s 0.' };

/* ---------- Fermer l'accès SSH ---------- */
const AIP = v => `${v.b}.${v.at.h}`;
/* Ce compte peut-il ouvrir une session SSH depuis cette machine ? Par le pare-feu, ou par le réglage de sshd : les deux comptent */
const entre = (P, h, ip, u) => { if (!tcp(P, h, ip, 22)) return false; const d = P.N.devs[({ cli: 'CLI-W11' })[h] || h], r = X.accueilSSH(P.L, u, [], CiscoSim.n2ip(d.ip || 0)); return !!r && !r.refus && !!(r.mdp || r.parCle); };
const autres = P => ['CLI-W11', 'SRV-DC1'].filter(h => P.N.devs[h].ip != null), ferme = (P, v) => entre(P, 'PC-ADMIN', v.b + '.30', 'dimitri') && !autres(P).some(h => entre(P, h, v.b + '.30', 'dimitri') || entre(P, h, v.b + '.30', 'root'));
const apres = o => { if (o.apr) return o.apr; X.redemarre(o.Q.L); Pont.lie(o.Q); const r = { ssh: ferme(o.Q, o.v), web: autres(o.Q).filter(h => h === 'CLI-W11').every(h => tcp(o.Q, h, o.v.b + '.30', 80)) && tcp(o.Q, 'PC-ADMIN', o.v.b + '.30', 80) }; Pont.lie(o.P); return o.apr = r; };
const SECURITE = { id: 'securite', t: 'Fermer un accès attaqué', l: 'SRV-WEB', texte: { l: 'Ce que tu as trouvé dans les journaux', ph: 'Quelle machine, quel compte, a-t-elle réussi à entrer ?' },
  dem: v => ['Cette nuit, une machine a essayé des mots de passe en SSH sur SRV-WEB. Cherche dans les journaux : quelle adresse, quel compte visé, et est-elle entrée ? Écris-le ci-dessous.', 'À partir de maintenant, une session SSH sur SRV-WEB ne s\'ouvre que depuis PC-ADMIN.', 'Personne ne se connecte en SSH avec le compte root, même depuis PC-ADMIN.', 'L\'intranet reste ouvert à tous, et tout doit tenir après un redémarrage du serveur.'],
  q: [
    { n: 'Tu as trouvé l\'adresse, le compte, et si l\'attaque a réussi', p: 3, s: 'menaces', f: o => { const t = nu(o.t); return t.includes(AIP(o.v)) || new RegExp(`\\b${o.v.at.u}\\b`).test(t) ? part([t.includes(AIP(o.v)), new RegExp(`\\b${o.v.at.u}\\b`).test(t), /pas (reussi|entre|pu)|n'est pas|aucun|echou|echec|refus|rate|\bnon\b|jamais|sans succes/.test(t)]) : 0; }, d: o => nu(o.t).length > 5 ? `Les lignes « Failed password » du journal donnent l'adresse ${AIP(o.v)} et le compte « ${o.v.at.u} ». Aucune ligne « Accepted » ne vient de cette adresse : elle n'est pas entrée.` : 'Tu n\'as rien écrit. Les réponses sont dans journalctl -u ssh, ou dans /var/log/auth.log.' },
    { n: 'Seul PC-ADMIN peut ouvrir une session SSH', p: 4, s: 'durcir', f: o => ferme(o.P, o.v) ? 1 : 0, d: o => !entre(o.P, 'PC-ADMIN', o.v.b + '.30', 'dimitri') ? 'PC-ADMIN lui-même ne peut plus entrer : le serveur n\'est plus administrable à distance.' : `Une session SSH s'ouvre encore depuis ${lie(autres(o.P).filter(h => entre(o.P, h, o.v.b + '.30', 'dimitri')))}.` },
    { n: 'Le compte root est refusé en SSH', p: 2, s: 'lxssh', f: o => { const r = X.accueilSSH(o.P.L, 'root', [], o.v.b + '.20'); return r && !r.refus && (r.mdp || r.parCle) ? 0 : 1; }, d: () => 'sshd accepte encore root : le réglage de départ de Debian, « prohibit-password », le laisse entrer avec une clé. Il faut « PermitRootLogin no », puis recharger ssh.' },
    { n: 'Tout tient après un redémarrage, et l\'intranet reste ouvert', p: 3, s: 'parefeu', si: o => ferme(o.P, o.v), f: o => part([apres(o).ssh, apres(o).web]) === 1 ? 1 : apres(o).ssh ? .5 : 0, d: o => !ferme(o.P, o.v) ? 'L\'accès SSH n\'est pas encore fermé.' : !apres(o).ssh ? 'On a redémarré le serveur : le SSH est de nouveau ouvert à tous. La règle n\'était que dans la mémoire.' : 'Le port 80 ne répond plus : le pare-feu bloque aussi l\'intranet.' }],
  rep: v => [['SRV-WEB', ['journalctl -u ssh | grep -E "Failed|Accepted"', 'apt install -y ufw', `ufw allow from ${v.b}.20 to any port 22 proto tcp`, 'ufw allow 80/tcp', 'ufw --force enable', 'echo "PermitRootLogin no" > /etc/ssh/sshd_config.d/10-root.conf', 'sshd -t', 'systemctl reload ssh']]],
  piege: 'Autoriser son propre poste avant d\'activer le pare-feu. Dans l\'autre ordre, on se ferme la porte à soi-même.' };

/* ---------- Les comptes d'administration ---------- */
const AD = 'Admins du domaine', admins = o => (groupe(o, AD).m || []).map(i => o.P.A.o[i]).filter(Boolean), trop = o => [o.v.gens[o.v.tr], o.v.pre], neufA = v => 'adm.' + v.gens[4].sam;
const ADMINS = { id: 'admins', t: 'Trier les comptes qui peuvent tout faire', l: 'SRV-DC1',
  dem: v => { const g = v.gens[4], p = v.pre; return [`Trop de comptes sont dans « ${AD} ». La règle de l'entreprise : on n'y trouve que Administrateur et des comptes réservés à l'administration, jamais le compte de tous les jours d'une personne.`, `${g.p} ${g.n} administre le domaine. Crée-lui un second compte pour cela, ${neufA(v)}, et donne-lui les droits qu'il faut.`, `${p.p} ${p.n} (${p.sam}) travaillait pour un prestataire, et son contrat est fini depuis six mois. Plus personne ne doit pouvoir ouvrir ce compte. Garde-le pour l'enquête.`]; },
  q: [
    { n: `Aucun compte de tous les jours dans « ${AD} »`, p: 4, s: 'privileges', f: o => { const L = admins(o).map(u => u.sam), n = trop(o).filter(g => !L.includes(g.sam)).length; return o.v.gens.some(g => L.includes(g.sam)) ? n === 2 ? 0 : n / 2 : n / 2; }, d: o => `Il reste : ${lie(admins(o).filter(u => [...o.v.gens, o.v.pre].some(g => g.sam === u.sam)).map(u => u.n)) || 'rien'}.` },
    { n: v => `${neufA(v)} existe, et administre le domaine`, p: 4, s: 'privileges', f: o => { const u = compte(o, neufA(o.v)); return u ? part([1, u.en, admins(o).includes(u), admins(o).includes(u)]) : 0; }, d: o => { const u = compte(o, neufA(o.v)); return !u ? `Aucun compte ${neufA(o.v)}.` : [!u.en && 'Le compte est désactivé.', !admins(o).includes(u) && `Il n'est pas dans « ${AD} ».`].filter(Boolean).join(' '); } },
    { n: 'Le compte du prestataire ne s\'ouvre plus, et il existe encore', p: 3, s: 'annuaire', f: o => { const u = compte(o, o.v.pre.sam); return u && !u.en ? 1 : 0; }, d: o => compte(o, o.v.pre.sam) ? 'Le compte est encore actif. Personne ne s\'en sert, donc personne ne verrait qu\'un autre s\'en sert.' : 'Le compte a été supprimé : l\'enquête ne peut plus relier ses traces à une personne.' }],
  rep: v => { const g = v.gens[4], a = neufA(v); return [['SRV-DC1', [`Get-ADGroupMember "${AD}" | Format-Table name`, `Remove-ADGroupMember -Identity "${AD}" -Members ${v.gens[v.tr].sam},${v.pre.sam} -Confirm:$false`, `New-ADUser -Name "${g.p} ${g.n} (admin)" -SamAccountName ${a} -UserPrincipalName ${a}@tssr.lan -Path "OU=Informatique,${D.ROOT}" -AccountPassword (ConvertTo-SecureString "Admin-Provisoire-2026!" -AsPlainText -Force) -ChangePasswordAtLogon $true -Enabled $true`, `Add-ADGroupMember -Identity "${AD}" -Members ${a}`, `Disable-ADAccount -Identity ${v.pre.sam}`]]]; },
  piege: 'Le compte de tous les jours lit des messages et ouvre des pages web. S\'il est aussi administrateur, une seule pièce jointe piégée donne tout le domaine.' };

Object.assign(G.TOUT, { restaure: RESTAURE, script: SCRIPT, maj: MAJ, surveille: SURVEILLE, journal: JOURNAL, securite: SECURITE, admins: ADMINS });
})();
