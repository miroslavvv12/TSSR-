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

