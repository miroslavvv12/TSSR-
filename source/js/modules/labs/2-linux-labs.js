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
  intro: "Crée un compte et un dossier partagé pour le service comptabilité. Ces commandes demandent les droits root : utilise sudo, avec ton mot de passe (tssr).",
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
  intro: "Chaque programme lancé devient un processus avec un numéro (PID). Les processus forment un arbre dont la racine est init (PID 1). Sur Debian, ce premier processus s'appelle systemd.",
  setup: st => { st.procs.push({ pid: 880, pp: 845, u: 1000, c: 'lanceur.sh' }, { pid: 881, pp: 880, u: 1000, c: 'calcul' }, { pid: 901, pp: 845, u: 1000, c: 'tache_bloquee' }); return st; },
  tasks: [
    ['Liste tous les processus de la machine, avec leur parent (PPID).', 'ps -ef', st => !!st.seen['ps-all']],
    ['Affiche l\'arbre des processus avec leurs numéros.', 'pstree -p\n(systemd, le PID 1, est la racine)', st => !!st.seen.pstree],
    ['Essaie d\'arrêter le daemon sshd (PID 312) : refusé, il appartient à root.', 'kill 312', st => !!st.seen['kill-refus:312']],
    ['Arrête le processus tache_bloquee.', 'kill 901', st => !st.procs.some(p => p.pid === 901)],
    ['Arrête lanceur.sh (PID 880) mais pas son enfant calcul.', 'kill 880', st => !st.procs.some(p => p.pid === 880) && st.procs.some(p => p.pid === 881)],
    ['Vérifie : calcul, devenu orphelin, est rattaché au PID 1.', 'pstree -p   (ou ps -ef : son PPID vaut 1)', st => { const p = st.procs.find(x => x.pid === 881); return !!p && p.pp === 1 && !!st.seen['orphelin:881'] && (!!st.seen.pstree); }],
    ['Lance sleep 300 en arrière-plan, puis vérifie qu\'il apparaît.', 'sleep 300 &\nps', st => st.procs.some(p => /^sleep/.test(p.c))]] },
{ id: 'libre', n: 7, niv: 0, titre: 'Bac à sable', src: '',
  intro: "Aucune consigne : entraîne-toi librement. Tape help pour la liste des commandes.", setup: st => st, tasks: [] },
];

/* ---------- Coach Linux : explique en français pourquoi une commande échoue, et comment corriger ----------
   Il lit la réponse du système, comme on le ferait à l'écran. b.pend : ce qui a été tapé répondait à une question. */
const WIN = { dir: 'ls', cls: 'clear', type: 'cat', copy: 'cp', move: 'mv', del: 'rm', erase: 'rm', md: 'mkdir', rd: 'rmdir', ren: 'mv', ipconfig: 'ip a', tracert: 'traceroute', findstr: 'grep', tasklist: 'ps', taskkill: 'kill', where: 'which', net: 'id ou groups', notepad: 'nano', powershell: 'bash' };
/* La commande connue la plus proche : une lettre en trop, en moins, changée ou deux lettres inversées */
const proche = m => { if (m.length < 3) return m[1] && L.HELP[m[1] + m[0]] ? m[1] + m[0] : ''; const A = 'abcdefghijklmnopqrstuvwxyz'; const V = new Set(); for (let i = 0; i <= m.length; i++) { V.add(m.slice(0, i) + m.slice(i + 1)); V.add(m.slice(0, i) + (m[i + 1] || '') + (m[i] || '') + m.slice(i + 2)); for (const c of A) { V.add(m.slice(0, i) + c + m.slice(i)); V.add(m.slice(0, i) + c + m.slice(i + 1)); } } return Object.keys(L.HELP).find(h => h.length > 1 && h !== m && V.has(h)) || ''; };
function coach(st, b, raw, out) {
  const o = String(out || ''), T = [], who = L.cur(st).n; if (!o || b.nano) return '';
  const c = String(b.pend ? st.hist[st.hist.length - 1] || '' : raw || '').trim(), w = c.split(/\s+/), sudo = w[0] === 'sudo', c0 = (sudo ? w.slice(1).find(x => x[0] !== '-') : w[0]) || '', dit = re => re.test(o); let m;
  /* mots de passe et sudo */
  if (dit(/su: Échec de l'authentification/)) T.push("Mot de passe refusé. su demande le mot de passe du compte visé : alice a « alice », dimitri a « tssr ». Le compte root est verrouillé, comme après une installation de Debian qui utilise sudo : passe par sudo -i.");
  if (dit(/Désolé, essayez de nouveau|saisies de mots de passe incorrectes/)) T.push(`sudo demande ton mot de passe à toi, pas celui de root : ${who === 'alice' ? 'alice' : 'tssr'}. Rien ne s'affiche pendant la saisie, c'est normal : tape-le puis Entrée.`);
  if ((m = /^(\S+) n'est pas dans le fichier sudoers/m.exec(o)) || (m = /l'utilisateur (\S+) ne peut pas utiliser sudo/.exec(o))) T.push(`${m[1]} n'a pas le droit d'utiliser sudo : sur Debian, seuls les membres du groupe sudo l'ont (dimitri en fait partie). Reviens en dimitri avec exit. La tentative est notée dans /var/log/auth.log.`);
  if (dit(/n'est pas autorisé à exécuter/)) T.push("sudo te connaît, mais ta règle dans /etc/sudoers ne permet pas cette commande. sudo -l montre ce que tu peux lancer.");
  if (dit(/est une primitive du shell/)) T.push("cd fait partie du shell : ce n'est pas un programme, sudo ne peut donc pas le lancer. Pour travailler dans un dossier réservé à root : sudo ls /dossier, ou sudo -i pour ouvrir un shell root (puis exit).");
  /* commandes */
  else if (dit(/existe sur un vrai Debian, mais n'est pas encore simulée/)) T.push("Ta commande est bonne : c'est le simulateur qui ne la connaît pas encore. Tu peux l'essayer sur ta VM Debian.");
  else if ((m = /(?:^|\s)(\S+) : commande introuvable/m.exec(o))) { const x = m[1], lw = x.toLowerCase();
    T.push(/^\[./.test(x) ? 'Il manque une espace après le crochet : [ est une commande à part entière. Écris [ 1 -eq 1 ], avec une espace de chaque côté.' : WIN[lw] ? `« ${x} » est une commande Windows. Sous Linux, on utilise : ${WIN[lw]}.` : L.HELP[lw] && lw !== x ? `Linux fait la différence entre majuscules et minuscules : tape ${lw}, tout en minuscules.` : L.node(st, '/usr/sbin/' + x) ? `${x} existe, mais il est rangé dans /usr/sbin, le dossier des commandes d'administration, que ton compte ne parcourt pas. Avec sudo, il est trouvé : sudo ${c}` : /^\w+$/.test(x) && c.startsWith(x + ' =') ? `Pour créer une variable, pas d'espace autour du signe égal : ${x}=valeur.` : proche(x) ? `« ${x} » n'existe pas. Tu voulais peut-être taper ${proche(x)}.` : `« ${x} » n'existe pas (faute de frappe ?). Tape help pour la liste des commandes, ou le début du nom puis Tab pour le compléter. Pour lancer un script du dossier courant, il faut ./ devant son nom.`); }
  if (dit(/mauvais interpréteur/)) T.push("La première ligne du script (#!) désigne un programme qui n'existe pas à cet endroit. Pour bash : #!/bin/bash, sans faute et sans espace avant.");
  else if ((m = /^([^:\n]+?) ?: (?:.*: )?.*Aucun fichier ou dossier de ce type/m.exec(o))) T.push(c0 === 'mkdir' && !/-p/.test(c) ? "Le dossier parent n'existe pas encore. mkdir -p crée tout le chemin d'un coup (ex. mkdir -p ~/tssr/cours)." : `Ce chemin n'existe pas. Vérifie : où tu es (pwd), ce qu'il y a ici (ls), l'orthographe (Tab complète les noms). Un chemin absolu commence par / (depuis la racine) ; un chemin relatif part du dossier où tu es ; ~ = ton dossier personnel (${L.cur(st).home}).`);
  if (dit(/Permission non accordée/)) {
    if (/>/.test(c) && sudo && dit(/^bash: /m)) T.push("Le > est traité par ton shell, avant sudo : l'écriture se fait donc sans les droits root. Utilise tee, que sudo peut lancer : echo texte | sudo tee /etc/fichier (tee -a pour ajouter à la fin).");
    else if (dit(/^bash: cd: /m)) T.push("Pour entrer dans un dossier, il faut le droit x sur ce dossier. ls -ld dossier montre ses droits.");
    else if (/^\.{0,2}\//.test(c0) && dit(/^bash: /m)) T.push("Le fichier n'a pas le droit d'exécution (x) pour toi. Regarde ses droits avec ls -l, puis donne-lui x : chmod u+x fichier. Autre façon : bash fichier, qui demande seulement le droit de lecture.");
    else if (/verrouiller \/etc|jeton/.test(o)) T.push(`Créer ou modifier des comptes est réservé à root (l'administrateur). Ajoute sudo devant : sudo ${c}`);
    else T.push(`Tu es connecté en tant que ${who} (whoami) et tes droits ne suffisent pas. Regarde les droits avec ls -l : ils se lisent en 3 groupes rwx (propriétaire, groupe, autres) ; r = lire, w = écrire, x = exécuter (ou entrer dans un dossier). Si c'est ton fichier : chmod ; si c'est un fichier du système : sudo devant la commande.`); }
  if (dit(/Seul le superutilisateur/)) T.push(`Cette commande est réservée à root. Ajoute sudo devant : sudo ${c}`);
  if (dit(/Opération non permise/)) T.push(/^p?kill/.test(c0) ? "Ce processus appartient à un autre utilisateur (souvent root) : on ne peut arrêter que ses propres processus. ps -ef montre le propriétaire (colonne UID)." : /^\/tmp/.test(w[w.length - 1]) ? "Dans /tmp, tout le monde peut écrire, mais chacun ne supprime que ses propres fichiers : c'est l'effet du « t » à la fin de drwxrwxrwt (sticky bit)." : "Cette opération est réservée à root ou au propriétaire du fichier. Essaie avec sudo devant.");
  if (dit(/N'est pas un dossier/)) T.push("C'est un fichier, pas un dossier : on ne peut pas y entrer avec cd. Pour lire un fichier : cat ; pour voir les dossiers : ls -l (les dossiers commencent par d).");
  if (dit(/omission du répertoire/)) T.push("cp seul ne copie que des fichiers. Pour un dossier et tout son contenu : cp -r source destination.");
  else if (dit(/: est un dossier/)) T.push(c0 === 'rm' ? "rm seul ne supprime que des fichiers. Pour un dossier et tout son contenu : rm -r dossier (attention, sans corbeille). Pour un dossier vide : rmdir." : c0 === 'grep' ? "grep cherche dans des fichiers. Pour chercher dans tout un dossier : grep -r mot dossier." : "C'est un dossier, pas un fichier : pour voir son contenu, ls ; cat ne lit que des fichiers.");
  if (dit(/Le dossier n'est pas vide/)) T.push("rmdir ne supprime que les dossiers vides. Vide-le d'abord, ou supprime-le avec tout son contenu : rm -r dossier.");
  if (dit(/Le fichier existe/)) T.push("Ce nom est déjà pris dans ce dossier. Choisis un autre nom, ou supprime d'abord l'ancien (rm).");
  if (dit(/opérande (de fichier cible )?manquant|Utilisation :|usage:/)) T.push(`Il manque quelque chose après ${c0} : en général le nom du fichier, du dossier ou de l'utilisateur. « man ${c0} » rappelle la forme de la commande.`);
  if (dit(/option (invalide|non valable|non reconnue)/)) T.push(`Cette option n'existe pas pour ${c0}, ou n'est pas simulée ici. « man ${c0} » liste celles que tu peux utiliser.`);
  if (dit(/mode incorrect/)) T.push("Le mode de chmod s'écrit en chiffres (3 chiffres : propriétaire, groupe, autres ; r = 4, w = 2, x = 1 ; ex. 754 = rwx r-x r--) ou en lettres (u, g, o, a + ou - r, w, x ; ex. chmod g+w fichier).");
  if (dit(/(utilisateur|groupe)[^\n]* (incorrect|n'existe pas)|utilisateur inexistant|utilisateur inconnu/)) T.push("Ce compte ou ce groupe n'existe pas : vérifie l'orthographe. La liste des utilisateurs est dans /etc/passwd, celle des groupes dans /etc/group (cat ou grep). On les crée avec sudo useradd -m nom / sudo groupadd nom.");
  if (dit(/existe déjà/)) T.push("Il existe déjà : pas besoin de le recréer. Passe à l'étape suivante (vérifie avec id nom ou grep nom /etc/group).");
  if (dit(/est actuellement utilisé par le processus/)) T.push("On ne supprime pas un compte connecté : il a encore un processus en cours (ps -u nom). Ferme sa session, puis recommence.");
  /* scripts */
  if ((m = /ligne (\d+): erreur de syntaxe[^\n]*fin de fichier/.exec(o))) T.push("Le fichier se termine alors qu'un bloc est encore ouvert : il manque un fi (pour if), un done (pour for ou while), une accolade ou un guillemet fermant. bash le voit seulement à la fin : le numéro de ligne est celui de la fin du fichier, pas celui de l'oubli.");
  else if ((m = /erreur de syntaxe près du symbole inattendu « (.+?) »/.exec(o))) T.push(/^(done|fi|then|do|else|esac|\})$/.test(m[1]) ? `« ${m[1]} » arrive au mauvais endroit : le bloc n'est pas ouvert, ou il est fermé avec le mauvais mot. if … then … fi ; for … do … done ; while … do … done.` : "Il manque quelque chose autour de > , >> , | ou ; : après > il faut un nom de fichier (echo texte > fichier.txt), et de chaque côté de | une commande (ls | grep txt).");
  if (dit(/nombre entier attendu/)) T.push("-eq, -lt et -gt comparent des nombres. La variable contient du texte, ou rien : affiche-la avec echo. Pour comparer du texte : [ \"$a\" = \"$b\" ].");
  if (dit(/opérateur (unaire|binaire) attendu|trop d'arguments/) && /\[|if|while/.test(c)) T.push("Une variable vide ou qui contient des espaces casse le test. Mets-la entre guillemets : [ \"$a\" = oui ].");
  if (dit(/variable sans liaison/)) T.push("Avec set -u, bash s'arrête dès qu'une variable n'a jamais reçu de valeur : souvent une faute de frappe dans son nom.");
  if (dit(/boucle sans fin/)) T.push("La condition ne devient jamais fausse. Vérifie que la boucle change bien la variable testée, par exemple n=$((n+1)).");
  if (dit(/les liens physiques ne sont pas permis pour les dossiers/)) T.push("Un lien physique ne peut pas viser un dossier. Pour un dossier, fais un lien symbolique : ln -s cible nom_du_lien.");
  if (dit(/la cible .* n'est pas un dossier/)) T.push("Avec plusieurs fichiers à copier ou déplacer, la destination (le dernier mot) doit être un dossier existant.");
  return [...new Set(T)].slice(0, 2).join('\n\n');
}
// Indices : 1) la méthode (ce que font les commandes, sans les écrire) ; 2) la solution + le rôle de chaque commande
function cmdsIn(sol) { const out = []; for (const line of String(sol).split('\n')) { const m = /^\s*(?:\(?ou\s+)?(?:sudo\s+)?([a-z][\w-]*)/.exec(line.replace(/^.*?:\s+(?=[a-z])/, '')); if (m && L.HELP[m[1]] && !out.includes(m[1])) out.push(m[1]); } return out; }
const rappel = t => { const C = cmdsIn(t[1]); return 'Méthode (sans la réponse) :\n' + (C.length ? C.map((c, i) => `${i + 1}) une commande qui ${L.HELP[c].replace(/\s*\(.*?\)/g, '')}`).join('\n') : 'relis la consigne : de quel fichier ou dossier parle-t-on ?') + (/sudo/.test(t[1]) ? '\nAttention : il faut les droits root (l\'administrateur).' : '') + '\nAstuce : help liste les commandes, Tab complète les noms.'; };
const solExplain = t => t[1] + (cmdsIn(t[1]).length ? '\n\nCe que fait chaque commande :\n' + cmdsIn(t[1]).map(c => `• ${c} : ${L.HELP[c]}`).join('\n') : '') + (/sudo/.test(t[1]) ? '\n• sudo : exécute la commande en tant que root (administrateur). Il demande ton mot de passe : tssr.' : '');
return { LABS, coach, rappel, solExplain };
})();
if (typeof module !== 'undefined') { module.exports.LABS = LinuxLabs.LABS; module.exports.Labs = LinuxLabs; }

