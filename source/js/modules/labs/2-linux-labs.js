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
  if (dit(/existe sur un vrai Debian, mais n'est pas encore simulée/)) T.push("Ta commande est bonne : c'est le simulateur qui ne la connaît pas encore. Tu peux l'essayer sur ta VM Debian.");
  else if ((m = /(?:^|\s)(\S+) : commande introuvable/m.exec(o))) { const x = m[1], lw = x.toLowerCase(), pq = Object.keys(L.PAQUETS).find(p => !st.paq[p] && L.PAQUETS[p].bin.concat(L.PAQUETS[p].sbin).includes(x));
    T.push(pq ? `${x} n'est pas installé sur cette machine. Il est dans le paquet ${pq} : sudo apt install ${pq}` : /^\[./.test(x) ? 'Il manque une espace après le crochet : [ est une commande à part entière. Écris [ 1 -eq 1 ], avec une espace de chaque côté.' : WIN[lw] ? `« ${x} » est une commande Windows. Sous Linux, on utilise : ${WIN[lw]}.` : L.HELP[lw] && lw !== x ? `Linux fait la différence entre majuscules et minuscules : tape ${lw}, tout en minuscules.` : L.node(st, '/usr/sbin/' + x) ? `${x} existe, mais il est rangé dans /usr/sbin, le dossier des commandes d'administration, que ton compte ne parcourt pas. Avec sudo, il est trouvé : sudo ${c}` : /^\w+$/.test(x) && c.startsWith(x + ' =') ? `Pour créer une variable, pas d'espace autour du signe égal : ${x}=valeur.` : proche(x) ? `« ${x} » n'existe pas. Tu voulais peut-être taper ${proche(x)}.` : `« ${x} » n'existe pas (faute de frappe ?). Tape help pour la liste des commandes, ou le début du nom puis Tab pour le compléter. Pour lancer un script du dossier courant, il faut ./ devant son nom.`); }
  if (/^bash: type: [^\n]*[./][^\n]* : non trouvé/m.test(o)) T.push("Sous Linux, « type » dit où se trouve une commande. Pour lire un fichier, comme « type » sous Windows : cat fichier.");
  /* services et journaux */
  if (dit(/Interactive authentication required|vous devez être le superutilisateur|Seul le superutilisateur|seul le superutilisateur|verrou de dpkg|Running as a non-root user|must be root|Operation not permitted|être root pour/)) T.push(`Cette commande change le système : elle est réservée à root (l'administrateur). Ajoute sudo devant : sudo ${c}`);
  if ((m = /Job for (\S+?)(?:\.service)? failed/.exec(o))) T.push(`Le service ${m[1]} n'a pas démarré : sa configuration contient sûrement une erreur. 1) sudo journalctl -u ${m[1]} -n 20 : les dernières lignes du journal donnent le fichier et le numéro de ligne. 2) Corrige cette ligne avec sudo nano. 3) sudo systemctl restart ${m[1]}.${{ apache2: ' Avant de redémarrer, sudo apache2ctl configtest vérifie le fichier.', nginx: ' Avant de redémarrer, sudo nginx -t vérifie le fichier.', ssh: ' Avant de redémarrer, sudo sshd -t vérifie le fichier.', nftables: ' Avant de redémarrer, sudo nft -c -f /etc/nftables.conf vérifie le fichier.' }[m[1]] || ''}`);
  if ((m = /Unit (\S+?)(?:\.service)? (?:could not be found|not found)/.exec(o))) T.push(`systemd ne connaît pas de service ${m[1]}. Soit le nom est différent (sur Debian : ssh, apache2, cron), soit le paquet n'est pas installé. systemctl list-unit-files --type=service donne la liste.`);
  if (dit(/changed on disk\. Run 'systemctl daemon-reload'/)) T.push("Le fichier du service a changé, mais systemd garde l'ancienne version en mémoire. Fais-lui relire ses fichiers : sudo systemctl daemon-reload, puis redémarre le service.");
  if (dit(/is masked/)) T.push("Le service est masqué : il est relié à /dev/null, rien ne peut le démarrer. Pour l'autoriser à nouveau : sudo systemctl unmask nom.");
  if (dit(/Address already in use/)) T.push("Le port demandé est déjà pris par un autre programme : deux services ne peuvent pas écouter sur le même port. sudo ss -tlnp montre lequel. Arrête-le, ou change le port de l'un des deux.");
  /* disque, certificats, GLPI, fail2ban */
  if (dit(/Aucun espace disponible sur le périphérique|failed with error 28/)) T.push("Le disque est plein. df -h montre lequel. Puis sudo du -xh -d1 / : descends dans le plus gros dossier, jusqu'au fichier. Souvent, un journal de /var/log.");
  if (dit(/curl: \(60\)[\s\S]*(self-signed|unable to get local issuer)/)) T.push("Le site est chiffré, mais personne de connu ne se porte garant de son certificat. Pour un site à toi : copie le certificat (jamais la clé) dans /usr/local/share/ca-certificates/, avec un nom en .crt, puis sudo update-ca-certificates. curl -k passe outre le contrôle : seulement pour un essai.");
  else if (dit(/curl: \(60\)[\s\S]*no alternative certificate subject name/)) T.push("Le certificat est au nom d'un autre site. Le nom tapé doit figurer dans subjectAltName : openssl x509 -in fichier.crt -noout -ext subjectAltName.");
  if (dit(/curl: \(35\)/)) T.push("Ce port répond, mais il ne parle pas HTTPS. Dans Apache : le module ssl, un bloc VirtualHost *:443, et la ligne SSLEngine on.");
  if (/bin\/console/.test(c) && dit(/running as root|as root is discouraged|--allow-superuser/i)) T.push("La console de GLPI ne veut pas de root : les fichiers créés lui appartiendraient, et le site ne pourrait plus les écrire. Lance-la avec le compte du site : sudo -u www-data php bin/console …");
  if (dit(/iptables: (?:not found|command not found|commande introuvable)|returned 127/)) T.push("fail2ban appelle iptables, qui n'est pas installé : il compte l'adresse comme bloquée, mais rien ne la bloque. Dans /etc/fail2ban/jail.local : banaction = nftables-multiport, puis redémarre fail2ban.");
  /* paquets */
  if ((m = /Impossible de trouver le paquet (\S+)/.exec(o))) T.push(`Aucun paquet ne s'appelle ${m[1]} dans la liste que ta machine connaît. Mets la liste à jour (sudo apt update), puis cherche le bon nom : apt search mot.`);
  if (dit(/Échec temporaire dans la résolution|Impossible de récupérer|Temporary failure/)) T.push("La machine ne joint aucun serveur DNS (celui qui traduit les noms en adresses). Vérifie dans l'ordre : ip a (as-tu une adresse ?), ip r (une passerelle ?), ping 192.168.1.1, puis cat /etc/resolv.conf (l'adresse du DNS).");
  /* réseau */
  else if (dit(/Nom ou service inconnu|Name or service not known|Could not resolve host/)) T.push("Le DNS répond, mais ce nom n'existe pas : vérifie l'orthographe. host nom ou dig nom interroge le DNS ; /etc/hosts est lu avant lui.");
  if (dit(/Le réseau n'est pas accessible|Network is unreachable/)) T.push("Aucune route ne mène à cette adresse. ip a : la carte est-elle UP, avec une adresse ? ip r : y a-t-il une ligne « default via … » (la passerelle) ?");
  if (dit(/Hôte de destination injoignable|No route to host/)) T.push("Personne ne répond à cette adresse sur ton réseau : machine éteinte, mauvaise adresse, ou carte du mauvais côté. Compare avec ip a : les deux adresses doivent être dans le même réseau.");
  else if (/^ping/.test(c0) && dit(/ 0 reçus/)) T.push("Les paquets partent, mais rien ne revient. Soit un pare-feu les bloque (sudo nft list ruleset, sudo ufw status), soit la machine ignore le ping. Un ping muet ne prouve pas que la machine est éteinte : teste aussi un port, nc -zv adresse 22.");
  if (dit(/Connection refused|Connexion refusée/)) T.push("La machine répond, mais aucun programme n'écoute sur ce port : service arrêté, ou réglé sur un autre port. Sur cette machine : sudo ss -tlnp, puis systemctl status du service.");
  else if (dit(/Connection timed out|Couldn't connect to server|Connexion terminée par expiration/)) T.push("Aucune réponse du tout, ni oui ni non : c'est la marque d'un pare-feu qui jette les paquets, ou d'une adresse qui n'existe pas. Un service arrêté, lui, répond « Connection refused ».");
  /* bases de données, partages, noms */
  if (dit(/ERROR 1698 |ERROR 1045 [^\n]*'root'@/)) T.push("Le compte root de MariaDB n'a pas de mot de passe : il te reconnaît à ton compte Linux. Passe par sudo : sudo mariadb.");
  else if ((m = /ERROR 1045 [^\n]*'([^']*)'@'([^']*)' \(using password: (YES|NO)\)/.exec(o))) T.push(m[3] === 'NO' ? `MariaDB ne connaît pas ${m[1]} sans mot de passe. Pour administrer : sudo mariadb. Pour un compte de la base : mariadb -u compte -p.` : `Mot de passe refusé, ou aucun compte '${m[1]}'@'${m[2]}'. Un compte MariaDB, c'est un nom et une provenance. En administrateur : SELECT user, host FROM mysql.user;`);
  if (dit(/ERROR 1064 /)) T.push("Faute de syntaxe SQL. Regarde le texte après « near » : l'erreur est juste avant. Souvent une virgule, une parenthèse ou une apostrophe oubliée.");
  if (dit(/ERROR 1046 /)) T.push('Aucune base n\'est choisie. Tape USE nom_de_la_base; ou écris base.table.');
  if (dit(/ERROR (1049|1146) /)) T.push("Ce nom n'existe pas. SHOW DATABASES; et SHOW TABLES; donnent les noms exacts. Sous Linux, les majuscules comptent dans les noms de bases et de tables.");
  if (dit(/ERROR (1044|1142|1227) /)) T.push("Le compte est bien connecté, mais n'a pas ce droit. SHOW GRANTS; montre les siens. C'est peut-être voulu : une application n'a que le nécessaire.");
  if (dit(/through socket '\/run\/mysqld/)) T.push('Le serveur MariaDB ne tourne pas. systemctl status mariadb, puis sudo journalctl -u mariadb -n 20 si le démarrage échoue.');
  if (dit(/NT_STATUS_LOGON_FAILURE/)) T.push("Samba refuse le compte ou le mot de passe. Il a ses propres mots de passe : sudo pdbedit -L liste les comptes qu'il connaît, sudo smbpasswd -a compte en ajoute un.");
  if (dit(/tree connect failed: NT_STATUS_BAD_NETWORK_NAME/)) T.push('Ce partage n\'existe pas, ou son dossier est introuvable. smbclient -L //serveur -N liste les partages. Après une modification de smb.conf : testparm, puis sudo systemctl reload smbd.');
  if (dit(/NT_STATUS_ACCESS_DENIED/)) T.push("Accès refusé. Deux portes à regarder, dans l'ordre : les règles du partage (valid users, read only, guest ok), puis les droits Linux du dossier (ls -ld). Un compte que Samba ne connaît pas est traité en invité et refusé de la même façon : sudo pdbedit -L liste ceux qu'il connaît.");
  if (/^(dig|host|nslookup)$/.test(c0) && dit(/status: SERVFAIL|SERVFAIL\)/)) T.push("SERVFAIL : le serveur DNS connaît la zone, mais n'a pas pu la charger, ou n'obtient pas de réponse fiable. sudo named-checkconf -z contrôle toutes les zones ; sudo journalctl -u named donne la raison.");
  if (dit(/Not configured to listen on any interfaces/)) T.push('Le serveur DHCP ne sert que les réseaux où il a lui-même une adresse. Compare ip -br address, la ligne INTERFACESv4 de /etc/default/isc-dhcp-server et le bloc subnet de dhcpd.conf.');
  if (dit(/Missing required variable: address/)) T.push("Dans /etc/network/interfaces, une carte en « static » a besoin d'une ligne address. Vérifie l'orthographe : address (deux d, deux s), puis relance : sudo systemctl restart networking.");
  if (dit(/misplaced option|unknown method|too few parameters for iface/)) T.push("Le message donne le fichier et le numéro de ligne. La forme attendue : iface enp0s3 inet static, puis des lignes address et gateway juste en dessous.");
  if (dit(/ifup: unknown interface/)) T.push("Cette carte n'est pas décrite dans /etc/network/interfaces. ip a donne son vrai nom ; ajoute ensuite « auto nom » et « iface nom inet static » (ou dhcp).");
  if (dit(/RTNETLINK answers: File exists/)) T.push("Cette adresse ou cette route est déjà en place. ip a et ip r montrent l'état actuel.");
  if (dit(/Nexthop has invalid gateway/)) T.push("La passerelle doit être dans le même réseau que ta carte, sinon la machine ne sait pas la joindre. Compare avec ip a.");
  /* pare-feu */
  if (dit(/^(?:\S+:\d+:[\d-]+: )?Error: [\s\S]*\^/m) && dit(/chain|rule|table|\^/) && (/nft/.test(c0))) T.push(/No such file/.test(o) ? "La table ou la chaîne nommée n'existe pas encore. sudo nft list ruleset montre ce qui existe. Ordre : créer la table, puis la chaîne, puis la règle." : "Les ^ montrent le mot que nft ne comprend pas. Forme d'une règle : nft add rule inet filter input tcp dport 22 accept. Rien n'a été changé.");
  if (dit(/plus personne ne peut ouvrir de nouvelle session SSH/)) T.push("Tu viens de fermer l'accès à distance. Avant de bloquer par défaut, on autorise toujours SSH (port 22) et les connexions déjà établies.");
  /* SSH */
  if (dit(/REMOTE HOST IDENTIFICATION HAS CHANGED/)) T.push("La clé du serveur n'est plus celle que tu avais acceptée. Deux raisons possibles : le serveur a été réinstallé, ou quelqu'un se fait passer pour lui. Vérifie auprès de l'administrateur AVANT d'effacer l'ancienne clé avec ssh-keygen -R nom.");
  else if (dit(/UNPROTECTED PRIVATE KEY FILE/)) T.push("Ta clé privée est lisible par d'autres : ssh refuse de s'en servir. Réserve-la à toi seul : chmod 600 ~/.ssh/id_ed25519.");
  else if (dit(/Permission denied \(publickey\)/)) T.push("Ce serveur n'accepte que les clés, et la tienne n'est pas autorisée. Installe-la avec ssh-copy-id (il faut un moment où le mot de passe est encore accepté), et vérifie le nom d'utilisateur.");
  else if (dit(/Permission denied/) && /^(ssh|scp|rsync|ssh-copy-id)$/.test(c0)) T.push("Connexion refusée : mauvais utilisateur ou mauvais mot de passe. Sur srv-sauve, le compte est dimitri (mot de passe tssr). Côté serveur, /var/log/auth.log dit pourquoi.");
  /* disques */
  if (dit(/le point de montage n'existe pas/)) T.push("Un disque se monte dans un dossier qui existe déjà. Crée-le d'abord : sudo mkdir -p /chemin.");
  if (dit(/mauvais type de système de fichiers/)) T.push("Cette partition n'est pas formatée, ou pas dans le type indiqué. lsblk -f montre son système de fichiers. S'il est vide : sudo mkfs.ext4 /dev/… (attention, formater efface tout).");
  if (dit(/« LVM2_member » inconnu/)) T.push("Ce disque appartient à LVM : on ne le monte pas directement. On monte un volume logique créé dessus, par exemple /dev/vg0/data (sudo lvs les liste).");
  if (dit(/la cible est occupée/)) T.push("On ne démonte pas un disque utilisé. Si tu es dans ce dossier, sors-en avec cd, puis recommence. Un autre disque peut aussi être monté à l'intérieur (findmnt).");
  if (dit(/le périphérique spécial|impossible de trouver (UUID|LABEL)|ne trouve pas le périphérique/)) T.push("Ce disque ou cet UUID n'existe pas. lsblk liste les disques ; sudo blkid donne les UUID : copie-colle la valeur, sans la retaper.");
  if (dit(/accessible en lecture seulement/)) T.push("Ce disque est monté en lecture seule (ro) : on peut lire, pas écrire. findmnt le montre. Pour écrire : sudo mount -o remount,rw /dossier.");
  if (dit(/Aucun espace disponible/)) T.push("Le disque est plein. df -h montre lequel, puis sudo du -sh /dossier/* | sort -h trouve ce qui prend la place.");
  if (dit(/insufficient free space|Insufficient free space/)) T.push("Le groupe de volumes n'a plus assez de place libre. sudo vgs la montre (VFree). Demande moins, ou ajoute un disque au groupe : sudo vgextend vg0 /dev/sdc.");
  if (dit(/Démarrage interrompu/)) T.push("Une ligne de /etc/fstab vise un disque introuvable. Corrige-la avec nano /etc/fstab, puis reboot. Pour éviter cela : sudo findmnt --verify avant de redémarrer, et l'option nofail pour un disque qui peut manquer.");
  /* cron */
  if ((m = /bad (minute|hour|day-of-month|month|day-of-week)/.exec(o))) T.push(`Le champ « ${{ minute: 'minute (0 à 59)', hour: 'heure (0 à 23)', 'day-of-month': 'jour du mois (1 à 31)', month: 'mois (1 à 12)', 'day-of-week': 'jour de la semaine (0 à 7, 0 et 7 = dimanche)' }[m[1]]} » est faux. Une ligne de crontab : minute heure jour mois jour-de-semaine commande. Exemple, tous les jours à 2 h 30 : 30 2 * * * /chemin/script.sh`);
  if (dit(/missing newline before EOF/)) T.push("cron exige un retour à la ligne à la fin du fichier : appuie sur Entrée après la dernière ligne.");
  if (dit(/mauvais interpréteur/)) T.push("La première ligne du script (#!) désigne un programme qui n'existe pas à cet endroit. Pour bash : #!/bin/bash, sans faute et sans espace avant.");
  else if (/^\/dev\//.test(w[w.length - 1]) && dit(/Aucun fichier ou dossier de ce type|n'existe pas et aucune taille/)) T.push("Ce disque ou cette partition n'existe pas. lsblk liste les disques et leurs partitions.");
  else if ((m = /^([^:\n]+?) ?: (?:.*: )?.*Aucun fichier ou dossier de ce type/m.exec(o))) T.push(c0 === 'mkdir' && !/-p/.test(c) ? "Le dossier parent n'existe pas encore. mkdir -p crée tout le chemin d'un coup (ex. mkdir -p ~/tssr/cours)." : `Ce chemin n'existe pas. Vérifie : où tu es (pwd), ce qu'il y a ici (ls), l'orthographe (Tab complète les noms). Un chemin absolu commence par / (depuis la racine) ; un chemin relatif part du dossier où tu es ; ~ = ton dossier personnel (${L.cur(st).home}).`);
  if (dit(/Permission non accordée/) && !T.length) {
    if (/^(fdisk|blkid|mkfs.*|mkswap|wipefs|resize2fs|e2fsck|fsck|swapon|dhclient|ifup|ifdown|apt|apt-get|dmesg)$/.test(c0)) T.push(`Travailler sur les disques, les cartes réseau ou les paquets est réservé à root. Ajoute sudo devant : sudo ${c}`); else
    if (/>/.test(c) && sudo && dit(/^bash: /m)) T.push("Le > est traité par ton shell, avant sudo : l'écriture se fait donc sans les droits root. Utilise tee, que sudo peut lancer : echo texte | sudo tee /etc/fichier (tee -a pour ajouter à la fin).");
    else if (dit(/^bash: cd: /m)) T.push("Pour entrer dans un dossier, il faut le droit x sur ce dossier. ls -ld dossier montre ses droits.");
    else if (/^(~|\.{0,2})\//.test(c0) && dit(/^bash: /m)) T.push("Le fichier n'a pas le droit d'exécution (x) pour toi. Regarde ses droits avec ls -l, puis donne-lui x : chmod u+x fichier. Autre façon : bash fichier, qui demande seulement le droit de lecture.");
    else if (/verrouiller \/etc|jeton/.test(o)) T.push(`Créer ou modifier des comptes est réservé à root (l'administrateur). Ajoute sudo devant : sudo ${c}`);
    else T.push(`Tu es connecté en tant que ${who} (whoami) et tes droits ne suffisent pas. Regarde les droits avec ls -l : ils se lisent en 3 groupes rwx (propriétaire, groupe, autres) ; r = lire, w = écrire, x = exécuter (ou entrer dans un dossier). Si c'est ton fichier : chmod ; si c'est un fichier du système : sudo devant la commande.`); }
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

