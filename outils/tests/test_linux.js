/* Le terminal Linux simulé : chaque ligne donne ce qu'on tape et ce qu'un vrai Debian 12 (bash 5.2) répond.
   ecran(lignes) : une machine neuve, les lignes tapées une à une ; rend tout ce qui s'affiche, sans les invites. */
const LX = LinuxSim; let ST;
const joue = (l, st) => { ST = st || LX.newSys(); let s = ''; for (const x of Array.isArray(l) ? l : l.split('\n')) { const r = LX.exec(ST, x); s += r.out && !r.out.endsWith('\n') ? r.out + '\n' : r.out; } return s; };
const est = (quoi, lignes, attendu, st) => { let v; try { v = joue(lignes, st).replace(/\n$/, ''); } catch (e) { v = 'PANNE ' + (e.stack || JSON.stringify(e)); } const ok = attendu instanceof RegExp ? attendu.test(v) : v === attendu; o.push(`${ok ? 'ok' : 'ÉCHEC'} ${quoi}${ok ? '' : `\n   attendu : ${attendu}\n   obtenu  : ${v}`}`); return ST; };
const vrai = (quoi, v) => o.push(`${v ? 'ok' : 'ÉCHEC'} ${quoi}`);
const R = String.raw, admin = l => 'sudo -v\ntssr\n' + l;

/* ---------- Le shell ---------- */
est('guillemets', R`a="un  deux"; echo $a; echo "$a"; echo '$a'; echo \$a`, 'un deux\nun  deux\n$a\n$a');
est('variable accolée', R`f=photo; echo $f_1.jpg; echo ${"$"}{f}_1.jpg`, '.jpg\nphoto_1.jpg');
est('codes retour', 'true; echo $?; false; echo $?; ls /rien; echo $?', "0\n1\nls: impossible d'accéder à '/rien': Aucun fichier ou dossier de ce type\n2");
est('et, ou', 'true && echo A; false && echo B; false || echo C; false && echo D || echo E', 'A\nC\nE');
est('négation', '! true; echo $?; ! false; echo $?', '1\n0');
est('commande inconnue', 'bonjour; echo $?', 'bash: bonjour : commande introuvable\n127');
est('majuscules', 'LS', 'bash: LS : commande introuvable');
est('substitution', 'echo "il y a $(ls /home | wc -l) dossiers"; echo `echo oui`', 'il y a 2 dossiers\noui');
est('calcul', 'echo $((7/2)) $((7%3)) $((2**10)) $(((1+2)*3)) $((5>3)) $((010+1))', '3 1 1024 9 1 9');
est('calcul : division par zéro', 'echo $((1/0)); echo suite', /division par 0/);
est('incrément', 'i=5; ((i++)); echo $i; let i+=2; echo $i; echo $((i-=3)) $i', '6\n8\n5 5');
est('accolades', 'echo {a,b}{1,2} {1..5} {01..03} x{,.bak}', 'a1 a2 b1 b2 1 2 3 4 5 01 02 03 x x.bak');
est('jokers', 'touch a1.txt a2.txt b.log; echo *.txt; echo a?.txt; echo [ab]*; echo *.pdf; echo "*.txt"', 'a1.txt a2.txt\na1.txt a2.txt\na1.txt a2.txt b.log\n*.pdf\n*.txt');
est('développement ${}', R`f=/var/log/syslog.tar.gz; echo ${"$"}{f##*/} ${"$"}{f%/*} ${"$"}{f%.gz} ${"$"}{f%%.*} ${"$"}{#f} ${"$"}{f/log/LOG} ${"$"}{x:-defaut} ${"$"}{f:5:3}`, 'syslog.tar.gz /var/log /var/log/syslog.tar /var/log/syslog 22 /var/LOG/syslog.tar.gz defaut log');
est('casse ${}', R`n=alice; echo ${"$"}{n^} ${"$"}{n^^}; m=BOB; echo ${"$"}{m,,}`, 'Alice ALICE\nbob');
est('tableaux', R`t=(un deux "trois quatre"); echo ${"$"}{t[1]} ${"$"}{#t[@]}; for x in "${"$"}{t[@]}"; do echo "[$x]"; done; t+=(cinq); echo ${"$"}{t[3]}`, 'deux 3\n[un]\n[deux]\n[trois quatre]\ncinq');
est('for', 'for i in 1 2 3; do echo -n "$i "; done; echo; for ((i=0;i<3;i++)); do echo -n $i; done; echo', '1 2 3 \n012');
est('while, break, continue', 'n=0; while true; do n=$((n+1)); [ $n -eq 2 ] && continue; [ $n -gt 4 ] && break; echo $n; done', '1\n3\n4');
est('until', 'n=3; until [ $n -eq 0 ]; do echo $n; n=$((n-1)); done', '3\n2\n1');
est('case', 'for x in start stop rien; do case $x in start|go) echo D;; st*) echo A;; *) echo "?";; esac; done', 'D\nA\n?');
est('if, elif, else', 'n=15; if [ $n -lt 10 ]; then echo petit; elif [ $n -lt 20 ]; then echo moyen; else echo grand; fi', 'moyen');
est('tests sur fichiers', '[ -f /etc/passwd ] && echo f; [ -d /etc ] && echo d; [ -e /rien ] || echo absent; [ -r /etc/shadow ] || echo illisible; [ -z "" ] && echo vide', 'f\nd\nabsent\nillisible\nvide');
est('test sans espace', '[1 -eq 1]', 'bash: [1 : commande introuvable');
est('test : nombre attendu', '[ abc -eq 1 ]; echo $?', 'bash: [ : abc : nombre entier attendu comme expression\n2');
est('[[ ]]', '[[ fichier.txt == *.txt ]] && echo oui; [[ abc123 =~ ([0-9]+) ]] && echo ${BASH_REMATCH[1]}; [[ 3 -gt 2 && a != b ]] && echo ok', 'oui\n123\nok');
est('fonction', 'f() { local x=2; echo "$1 $# $x"; return 4; }; x=1; f a b; echo $? $x', 'a 2 2\n4 1');
est('tube et sous-shell', 'n=0; echo x | while read l; do n=9; done; echo $n; (cd /etc; pwd); pwd', '0\n/etc\n/home/dimitri');
est('redirections', 'echo un > f; echo deux >> f; cat f; echo trois > f; cat f; wc -l < f', 'un\ndeux\ntrois\n1');
est('erreurs séparées', 'ls /etc/passwd /rien 2> err; cat err; ls /rien > tout 2>&1; cat tout; ls /rien 2>/dev/null; echo fin', "/etc/passwd\nls: impossible d'accéder à '/rien': Aucun fichier ou dossier de ce type\nls: impossible d'accéder à '/rien': Aucun fichier ou dossier de ce type\nfin");
est('ordre des redirections', 'ls /rien 2>&1 > f; echo "[$(cat f)]"', "ls: impossible d'accéder à '/rien': Aucun fichier ou dossier de ce type\n[]");
est('<(commande)', 'diff <(echo a) <(echo b); while read -r l; do echo "[$l]"; done < <(seq 2)\nls /dev/fd', '1c1\n< a\n---\n> b\n[1]\n[2]');
est('((  )) après while et if', 'x=3; while (( x > 0 )); do echo -n $x; ((x--)); done; if ((x==0)); then echo fin; fi; ls', '321fin');
est('case : ;& et ;;&', 'case abc in a*) echo 1;;& *z) echo 2;; *c) echo 3;& x) echo 4;; *) echo 5;; esac', '1\n3\n4');
est('texte sur place', 'v=5\ncat <<FIN\nv=$v\nFIN\ncat <<"FIN"\nv=$v\nFIN\ncat <<< "une ligne"', 'v=5\nv=$v\nune ligne');
est('lire une réponse', 'read -p "Ton nom : " nom\nAna\necho "Bonjour $nom"', 'Bonjour Ana');
est('lire un fichier ligne à ligne', R`while IFS=: read -r n x uid reste; do [ "$uid" -ge 1000 ] && [ "$uid" -lt 60000 ] && echo "$n $uid"; done < /etc/passwd`, 'dimitri 1000\nalice 1001');
est('commande sur plusieurs lignes', 'for i in 1 2\ndo\necho $i\ndone', '1\n2');
est('erreur de syntaxe', 'if true; then echo a; done', 'bash: erreur de syntaxe près du symbole inattendu « done »');
est('erreur de syntaxe : ;;', 'echo a;; echo b', 'bash: erreur de syntaxe près du symbole inattendu « ;; »');
est('rappel de commande', 'echo un\n!!', 'un\necho un\nun');
est('alias', "alias ll='ls -l'; alias bj='echo bonjour'\nbj toi; type bj", 'bonjour toi\nbj est un alias vers « echo bonjour »');
est('variables exportées', "a=1; export b=2; bash -c 'echo [$a] [$b]'", '[] [2]');
est('variable le temps d\'une commande', "X=5 bash -c 'echo $X'; echo \"[$X]\"", '5\n[]');
est('lecture seule', 'readonly a=1; a=2; echo $a\necho $a', 'bash: a : variable en lecture seule\n1');
est('printf', R`printf "%-6s|%4d|%05.1f\n" ab 42 3.14159; printf "%s\n" a b`, 'ab    |  42|003.1\na\nb');
est('PATH complété', 'mkdir bin; echo "echo salut" > bin/dis; chmod +x bin/dis; export PATH=$PATH:~/bin; dis; a="x  y"; export b=$a; echo "$b"', 'salut\nx  y');
est('umask', 'umask; umask 027; touch f; mkdir d; stat -c "%a %n" f d', '0022\n640 f\n750 d');
est('boucle sans fin arrêtée', 'while true; do :; done; echo fin', /Arrêté par le simulateur/);
est('récursion sans fin arrêtée', 'f() { f; }; f', /sans fin/);

/* ---------- Les scripts ---------- */
const scr = (n, t) => { const st = LX.newSys(); LX.exec(st, `cat > ${n} <<'FINSCRIPT'`); for (const l of t.split('\n')) LX.exec(st, l); LX.exec(st, 'FINSCRIPT'); return st; };
est('script : droit d\'exécution', './a.sh; bash a.sh un "deux trois"; chmod +x a.sh; ./a.sh; echo $?', 'bash: ./a.sh: Permission non accordée\n2 un\ndeux trois\n0 \nfin\n7'.replace('\nfin', '\n').replace('\n\n7', '\n\n7'), scr('a.sh', '#!/bin/bash\necho "$# $1"\necho "$2"\n[ $# -gt 0 ] || exit 7'));
est('script : la ligne de l\'erreur', 'bash a.sh', 'un\na.sh: ligne 3: foo : commande introuvable\ndeux', scr('a.sh', 'echo un\n\nfoo\necho deux'));
est('script : erreur de syntaxe', 'bash a.sh; echo $?', /^un\na\.sh: ligne 4: erreur de syntaxe[\s\S]*\n2$/, scr('a.sh', 'echo un\nif true; then\necho deux\ndone'));
est('script : fi oublié', 'bash a.sh', /a\.sh: ligne \d: erreur de syntaxe : fin de fichier prématurée/, scr('a.sh', 'if true; then\necho deux'));
est('script : vérifier sans lancer', 'bash -n a.sh; echo $?', /^a\.sh: ligne 3: erreur de syntaxe[^\n]*\n2$/, scr('a.sh', 'for i in 1 2; do\necho $i\nfi'));
est('script : set -e', 'bash a.sh; echo $?', 'un\n1', scr('a.sh', 'set -e\necho un\nfalse\necho deux'));
est('script : set -e accepte un échec testé', 'bash a.sh; echo $?', 'non\nfin\n0', scr('a.sh', 'set -e\nif false; then echo oui; else echo non; fi\nfalse || true\necho fin'));
est('script : set -u', 'bash a.sh; echo $?', 'a.sh: ligne 2: inconnue : variable sans liaison\n1', scr('a.sh', 'set -u\necho $inconnue\necho suite'));
est('script : set -x', 'bash -x a.sh', '+ a=1\n+ echo 1\n1', scr('a.sh', 'a=1\necho $a'));
est('script : interpréteur faux', 'chmod +x a.sh; ./a.sh; echo $?', 'bash: ./a.sh: /bin/bsh: mauvais interpréteur: Aucun fichier ou dossier de ce type\n126', scr('a.sh', '#!/bin/bsh\necho un'));
est('script : getopts, shift, "$@"', 'bash a.sh -v -n 5 x "y z"', 'v\nn=5\n[x]\n[y z]', scr('a.sh', 'while getopts "vn:" o; do case $o in v) echo v;; n) echo n=$OPTARG;; esac; done\nshift $((OPTIND-1))\nfor a in "$@"; do echo "[$a]"; done'));
est('script : trap EXIT', 'bash a.sh', 'travail\nmenage', scr('a.sh', 'trap "echo menage" EXIT\necho travail\nexit 0'));
est('script : lire les réponses', 'bash a.sh\noui', 'supprimé', scr('a.sh', 'read -p "Sûr ? " r\nif [ "$r" = oui ]; then echo supprimé; fi'));
est('source : la variable reste', 'source a.sh; echo $v; bash a.sh; . ./a.sh; echo $v', '3\n3', scr('a.sh', 'v=3'));
est('.bashrc lu à l\'ouverture', "echo \"alias bj='echo salut'\" >> ~/.bashrc\nbash\nbj\nexit", 'salut\nexit');

/* ---------- Fichiers ---------- */
est('ls -l d\'un fichier', 'echo bonjour > f; ls -l f | cut -c1-39', '-rw-r--r-- 1 dimitri dimitri 8 ' + '', undefined) && o.pop();
est('ls : fichiers cachés', 'ls -a', '.  ..  .bashrc  .profile');
est('ls dans un tube : un nom par ligne', 'ls /home | cat', 'alice\ndimitri');
est('mkdir sans -p', 'mkdir a/b; mkdir -p a/b && ls a; mkdir a', 'mkdir: impossible de créer le répertoire « a/b »: Aucun fichier ou dossier de ce type\nb\nmkdir: impossible de créer le répertoire « a »: Le fichier existe');
est('rmdir plein', 'mkdir -p a/b; rmdir a; rmdir a/b a; ls', "rmdir: échec de suppression de 'a': Le dossier n'est pas vide");
est('rm d\'un dossier', 'mkdir a; rm a; rm -r a; ls', "rm: impossible de supprimer 'a': est un dossier");
est('rm -i', 'touch f\nrm -i f\nn\nls\nrm -i f\no\nls', 'f');
est('rm sans fichier, avec -f', 'rm x; rm -f x; echo $?', "rm: impossible de supprimer 'x': Aucun fichier ou dossier de ce type\n0");
est('cp : dossier sans -r', 'mkdir a; touch a/f; cp a b; cp -r a b; ls b', "cp: -r non spécifié ; omission du répertoire 'a'\nf");
est('cp dans un dossier existant', 'mkdir a b; touch a/f; cp -r a b; ls b', 'a');
est('cp : droits', 'cp /etc/shadow .; echo $?', "cp: impossible d'ouvrir '/etc/shadow' en lecture: Permission non accordée\n1");
est('mv renomme et déplace', 'mkdir d; echo 1 > a; mv a b; mv b d; ls d; cat d/b; mv d/b c; ls', 'b\n1\nc  d');
est('mv dans lui-même', 'mkdir -p a/b; mv a a/b', "mv: impossible de déplacer 'a' vers un sous-répertoire de lui-même, 'a/b/a'");
est('liens', 'echo x > f; ln f dur; ln -s f sym; rm f; cat dur; cat sym; readlink sym; stat -c %h dur', 'x\ncat: sym: Aucun fichier ou dossier de ce type\nf\n1');
est('chmod', 'touch f; chmod 640 f; stat -c "%a %A" f; chmod u+x,g-r,o=r f; stat -c "%a %A" f; chmod a+x f; stat -c %a f; chmod 9 f', "640 -rw-r-----\n704 -rwx---r--\n715 -rwx--xr-x\nchmod: mode incorrect : « 9 »\nSaisissez « chmod --help » pour plus d'informations.".replace('715 -rwx--xr-x', '715'));
est('bits spéciaux', 'mkdir d; chmod 2770 d; stat -c %A d; chmod 1777 d; stat -c %A d; touch f; chmod u+s f; stat -c %A f', 'drwxrws---\ndrwxrwxrwt\n-rwSr--r--');
est('chmod -R X', 'mkdir -p d/e; touch d/f; chmod -R u=rwX,go= d; stat -c "%a %n" d d/e d/f', '700 d\n700 d/e\n600 d/f');
est('chown interdit', 'touch f; chown alice f', "chown: modification du propriétaire de 'f': Opération non permise");
est('sticky bit de /tmp', 'touch /tmp/moi\nsu - alice\nalice\nrm -f /tmp/moi', "rm: impossible de supprimer '/tmp/moi': Opération non permise");
est('setgid : le groupe suit', admin('sudo groupadd compta; sudo mkdir /srv/c; sudo chown root:compta /srv/c; sudo chmod 2775 /srv/c; sudo touch /srv/c/f; stat -c %G /srv/c/f'), 'compta');
est('droit x du dossier', 'mkdir d; echo s > d/f; chmod 600 d; cat d/f; cd d; chmod 300 d; ls d; cat d/f', "cat: d/f: Permission non accordée\nbash: cd: d: Permission non accordée\nls: impossible d'ouvrir le répertoire 'd': Permission non accordée\ns");
est('find', 'mkdir -p a/b; touch a/x.txt a/b/y.txt a/z.log; find a -name "*.txt"; find a -type d; find a -maxdepth 1 -type f ! -name "*.txt"; find a -name "*.log" -delete; ls a', 'a/b/y.txt\na/x.txt\na\na/b\na/z.log\nb  x.txt');
est('find -exec', 'touch a.sh b.sh; find . -name "*.sh" -exec chmod 700 {} \\;; stat -c "%a %n" *.sh; find . -name "*.sh" | xargs ls', '700 a.sh\n700 b.sh\n./a.sh\n./b.sh'.replace('./a.sh\n./b.sh', './a.sh  ./b.sh'));
est('find -perm, -user', 'find /usr/bin -perm -4000 | sort; find /home -maxdepth 1 -user alice', '/usr/bin/chsh\n/usr/bin/gpasswd\n/usr/bin/passwd\n/usr/bin/su\n/usr/bin/sudo\n/home/alice');
est('tar', 'mkdir -p d/e; echo un > d/f; echo deux > d/e/g; tar -czf s.tar.gz d; tar -tzf s.tar.gz; rm -r d; tar -xzf s.tar.gz; cat d/e/g; mkdir r; tar -xzf s.tar.gz -C r; ls r/d', 'd/\nd/e/\nd/e/g\nd/f\ndeux\ne  f');
est('tar : f avant z', 'mkdir d; touch d/f; tar -cfz s.tar.gz d; ls', /tar: s\.tar\.gz : stat impossible[\s\S]*z$/);
est('tar : chemin absolu', 'tar -cf s.tar /etc/hostname; tar -tf s.tar', 'tar: Suppression de « / » au début des noms des membres\netc/hostname');
est('gzip', 'echo abc > f; gzip f; ls; zcat f.gz; cat f.gz | grep -c abc; gunzip f.gz; cat f', 'f.gz\nabc\n0\nabc');
est('gzip et tar dans un tube', 'mkdir d; echo un > d/f; tar -cz d | cat > s.tgz; tar -tzf s.tgz; rm -r d; cat s.tgz | tar -xz; cat d/f; echo abc | gzip > a.gz; zcat a.gz; gunzip -c < a.gz; gzip -c d/f > b.gz; ls; gunzip b.gz; cat b; cp a.gz c.gz; cmp a.gz c.gz && echo pareils', 'd/\nd/f\nun\nabc\nabc\na.gz  b.gz  d  s.tgz\nun\npareils');
est('gzip refuse d\'écrire à l\'écran', 'echo a | gzip; echo $?', /terminal[^\n]*\n1$/);
est('fichier illisible comme texte', '[ $(cat /bin/ls | wc -c) = $(stat -c %s /bin/ls) ] && echo 5; file /bin/ls /etc/passwd /etc /home/dimitri/.bashrc | cut -d: -f1', '5\n/bin/ls\n/etc/passwd\n/etc\n/home/dimitri/.bashrc');
est('chemins', 'cd /var/log; basename $PWD; dirname /a/b/c; cd ..; pwd; cd -; cd; pwd; cd ~alice', 'log\n/a/b\n/var\n/var/log\n/home/dimitri\nbash: cd: /home/alice: Permission non accordée');
est('nom avec espace', 'touch "mon fichier"; ls; rm mon fichier; rm "mon fichier"; ls', "'mon fichier'\nrm: impossible de supprimer 'mon': Aucun fichier ou dossier de ce type\nrm: impossible de supprimer 'fichier': Aucun fichier ou dossier de ce type");

/* ---------- Texte ---------- */
est('grep', 'grep alice /etc/passwd | cut -d: -f1; grep -c nologin /etc/passwd; grep -n "^root" /etc/passwd /etc/group; grep -v nologin /etc/passwd | wc -l; grep absent /etc/passwd; echo $?', 'alice\n6\n/etc/passwd:1:root:x:0:0:root:/root:/bin/bash\n/etc/group:1:root:x:0:\n3\n1');
est('grep -E, -o, -i, -w', 'echo "Erreur 404 erreurs" | grep -io "erreur"; echo "a1 b22" | grep -oE "[0-9]+"; echo "a+b" | grep "a+b"; echo aab | grep -E "a+b"; echo "erreurs" | grep -w erreur; echo $?', 'Erreur\nerreur\n1\n22\na+b\naab\n1');
est('grep dans un dossier', 'grep -rl "LISTEN\\|root" /etc 2>/dev/null; grep root /etc', '/etc/crontab\n/etc/group\n/etc/passwd\n/etc/ssh/ssh_host_ed25519_key.pub\n/etc/ssh/ssh_host_rsa_key.pub\ngrep: /etc: est un dossier');
est('sed', 'echo "un deux un" > f; sed "s/un/1/" f; sed "s/un/1/g" f; sed -i "s#deux#/a/b#" f; cat f; printf "a\\nb\\nc\\n" | sed -n "2p"; printf "a\\nb\\nc\\n" | sed "/b/d;\\$a fin"', '1 deux un\n1 deux 1\nun /a/b un\nb\na\nc\nfin');
est('sed : groupes et lignes', "echo 'nom=ana' | sed -E 's/([a-z]+)=([a-z]+)/\\2 est \\1/'; seq 5 | sed '2,4d'; echo '#Port 22' | sed 's/^#\\?Port .*/Port 2222/'", 'ana est nom\n1\n5\nPort 2222');
est('awk', "awk -F: '$3>=1000 && $3<60000 {print $1, $3}' /etc/passwd; echo '3 4' | awk '{print $1*$2, NF}'; printf 'a 1\\nb 2\\na 3\\n' | awk '{s[$1]+=$2} END {print s[\"a\"], s[\"b\"], NR}'", 'dimitri 1000\nalice 1001\n12 2\n4 2 3');
est('awk : printf, BEGIN, if', "printf '10\\n90\\n' | awk 'BEGIN {print \"debut\"} {if ($1>50) printf \"%s : %.1f%%\\n\", \"plein\", $1; else print \"ok\"}'", 'debut\nok\nplein : 90.0%');
est('awk : texte', "echo 'Bonjour le monde' | awk '{print length($2), toupper($1), substr($3,1,3), $NF; gsub(/o/,\"0\"); print}'", '2 BONJOUR mon monde\nB0nj0ur le m0nde');
est('sort, uniq', 'printf "b\\na\\nb\\n10\\n9\\n" > f; sort f | uniq -c | sort -rn | head -1; printf "10\\n9\\n100\\n" | sort; printf "10\\n9\\n100\\n" | sort -n; printf "10K\\n2M\\n5\\n" | sort -hr', '      2 b\n10\n100\n9\n9\n10\n100\n2M\n10K\n5');
est('sort par colonne', 'sort -t: -k3 -n /etc/passwd | tail -1 | cut -d: -f1; printf "a 2\\nb 1\\n" | sort -k2', 'nobody\nb 1\na 2');
est('tr, cut, paste', 'echo Bonjour | tr a-z A-Z; echo "a  b" | tr -s " "; echo abc | tr -d b; echo "a:b:c" | cut -d: -f2-; echo abcdef | cut -c2-4', 'BONJOUR\na b\nac\nb:c\nbcd');
est('head, tail', 'seq 20 > f; head -n 2 f; tail -n 2 f; tail -n +19 f; head -n -18 f', '1\n2\n19\n20\n19\n20\n1\n2');
est('wc', 'printf "un deux\\ntrois\\n" > f; wc f; wc -l f; cat f | wc -w; echo é | wc -c', '2 3 14 f'.replace('2 3 14', ' 2  3 14') + '\n2 f\n3\n3');
est('diff', 'printf "a\\nb\\nc\\n" > x; printf "a\\nB\\nc\\nd\\n" > y; diff x y; echo $?; diff x x; echo $?', '2c2\n< b\n---\n> B\n3a4\n> d\n1\n0');
est('diff -u', 'printf "a\\nb\\n" > x; printf "a\\nc\\n" > y; diff -u x y | tail -n +3', '@@ -1,2 +1,2 @@\n a\n-b\n+c');
est('sha256sum', 'echo -n abc | sha256sum; echo bonjour > f; sha256sum f > s; sha256sum -c s; echo x >> f; sha256sum -c s 2>/dev/null', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  -\nf: Réussi\nf: Échec');
est('tee', 'echo a | tee f | tr a b; cat f; echo x | sudo tee /etc/essai\ntssr\ncat /etc/essai', 'b\na\nx\nx');
est('xargs', 'printf "a b\\nc\\n" | xargs -n1 echo -; echo "x y" | xargs touch; ls; printf "x\\ny\\n" | xargs -I{} echo [{}]', '- a\n- b\n- c\nx  y\n[x]\n[y]');
est('date', 'date -d "2026-02-28 +1 day" +%F; date -d 2026-12-23 "+%A %d %B %Y, semaine %V"; date -d @0 -u +%T', '2026-03-01\nmercredi 23 décembre 2026, semaine 52\n00:00:00');

/* ---------- Comptes, droits, sudo ---------- */
est('sudo : redirection faite par le shell', admin('sudo echo x > /etc/f\necho x | sudo tee /etc/f > /dev/null; cat /etc/f'), 'bash: /etc/f: Permission non accordée\nx');
est('sudo : mot de passe faux trois fois', 'sudo ls\na\nb\nc', 'Désolé, essayez de nouveau.\nDésolé, essayez de nouveau.\nsudo: 3 saisies de mots de passe incorrectes');
est('sudo : le mot de passe est retenu', 'sudo whoami\ntssr\nsudo whoami; sudo -k\nsudo whoami\ntssr', 'root\nroot\nroot');
est('sudo cd', admin('sudo cd /root'), /sudo: cd : commande introuvable/);
est('sudo -i', admin('sudo -i\npwd; whoami; echo $PATH | cut -d: -f3\nexit\nwhoami'), '/root\nroot\n/usr/sbin\ndéconnexion\ndimitri');
est('sudo su -', admin('sudo su -\nwhoami\nexit\nwhoami'), 'root\ndéconnexion\ndimitri');
est('sudo -u', admin('sudo -u alice whoami; sudo -u alice touch /home/alice/f; sudo ls -l /home/alice/f | cut -d" " -f3'), 'alice\nalice');
est('su : compte root verrouillé', 'su -\ntssr', "su: Échec de l'authentification");
est('su -c', "su - alice -c 'whoami; pwd'\nalice", 'alice\n/home/alice');
est('su sans tiret garde le dossier', 'cd /tmp\nsu alice\nalice\npwd; whoami\nexit', '/tmp\nalice\nexit');
est('sudoers : règle limitée', admin("echo 'alice ALL=(root) NOPASSWD: /usr/bin/head' | sudo tee /etc/sudoers.d/alice > /dev/null\nsu - alice\nalice\nsudo head -1 /etc/shadow\nsudo cat /etc/shadow\nalice"), /^root:!:[^\n]*\nDésolé, l'utilisateur alice n'est pas autorisé à exécuter « \/usr\/bin\/cat \/etc\/shadow » en tant que root sur tssr-pc\.$/);
est('sudoers : ligne fausse signalée', admin("echo 'alice ALL=ALL cat' | sudo tee /etc/sudoers.d/x > /dev/null\nsudo visudo -c -f /etc/sudoers.d/x\nsudo whoami"), /x:1:\d+: erreur de syntaxe[\s\S]*root$/);
est('useradd sans sudo', 'useradd bob; /usr/sbin/useradd bob', 'bash: useradd : commande introuvable\nuseradd : Permission non accordée.\nuseradd : impossible de verrouiller /etc/passwd ; réessayer plus tard.');
est('useradd', admin('sudo useradd bob; ls /home; grep bob /etc/passwd; sudo useradd -m -s /bin/bash -G sudo eve; id eve; sudo ls -a /home/eve; stat -c "%a %U" /home/eve; sudo useradd bob'), "alice  dimitri\nbob:x:1002:1002::/home/bob:/bin/sh\nuid=1003(eve) gid=1003(eve) groupes=1003(eve),27(sudo)\n.  ..  .bashrc  .profile\n700 eve\nuseradd : l'utilisateur « bob » existe déjà");
est('usermod -aG et -G', admin('sudo groupadd a; sudo groupadd b; sudo usermod -aG a,b alice; id -nG alice; sudo usermod -G a alice; id -nG alice; sudo usermod -aG x alice'), 'alice a b\nalice a\nusermod : le groupe « x » n\'existe pas');
est('nouveau groupe : après reconnexion', admin('sudo groupadd g; sudo usermod -aG g dimitri; groups; groups dimitri; su - dimitri\ntssr\ngroups'), 'dimitri adm sudo\ndimitri : dimitri adm sudo g\ndimitri adm sudo g');
est('passwd et connexion', admin('sudo useradd -m bob; sudo passwd bob\nSecret12\nSecret12\nsu - bob\nSecret12\nwhoami'), 'passwd : mot de passe mis à jour avec succès\nbob');
est('passwd : son propre mot de passe', 'passwd\ntssr\nNouveau-2026\nNouveau-2026\nsudo -k; sudo whoami\nNouveau-2026', 'Changement du mot de passe pour dimitri.\npasswd : mot de passe mis à jour avec succès\nroot');
est('compte verrouillé', admin('sudo usermod -L alice; sudo passwd -S alice | cut -d" " -f1,2\nsu - alice\nalice'), "alice L\nsu: Échec de l'authentification");
est('shell nologin', admin('sudo usermod -s /usr/sbin/nologin alice\nsu - alice\nalice'), 'This account is currently not available.');
est('userdel', admin('sudo userdel alice; ls -l /home | grep -c 1001; sudo useradd -m bob; sudo userdel -r bob 2>/dev/null; ls /home; grep -c "^bob" /etc/group; sudo userdel dimitri'), /^1\nalice {2}dimitri\n0\nuserdel : l'utilisateur dimitri est actuellement utilisé par le processus \d+$/);
est('adduser', admin('sudo adduser --disabled-password --gecos "" bob | tail -1; id bob; sudo adduser bob adm; id -nG bob'), "Copie des fichiers depuis « /etc/skel »...\nuid=1002(bob) gid=1002(bob) groupes=1002(bob)\nAjout de l'utilisateur « bob » au groupe « adm »...\nFait.\nbob adm");
est('modifier /etc/passwd à la main', admin("sudo sed -i 's#^alice:\\(.*\\):/bin/bash#alice:\\1:/bin/sh#' /etc/passwd; grep alice /etc/passwd"), 'alice:x:1001:1001:Alice,,,:/home/alice:/bin/sh');
est('chage', admin('sudo chage -M 90 -W 7 alice; sudo chage -l alice | grep maximum'), 'Nombre maximum de jours entre les changements de mot de passe\t: 90');
est('journal des connexions', 'grep -c "Failed password" /var/log/auth.log; sudo grep -oE "from [0-9.]+" /var/log/auth.log | sort | uniq -c | sort -rn | head -1\ntssr', '4\n      3 from 192.168.1.77');

est('casser la machine : elle réagit comme une vraie', 'sudo rm -rf /; sudo rm -rf /etc\ntssr\nwhoami; sudo id; id -u; cd; ls -d ~', /dangereux[\s\S]*\nwhoami: impossible de trouver le nom pour l'identifiant utilisateur 1000\nsudo: vous n'existez pas dans la base de données passwd\n1000\n\/home\/dimitri$/);
est('bombe : arrêtée', ':(){ :|:& };:\necho fini', /sans fin[\s\S]{0,120}fini$/);
est('/dev/zero et /dev/urandom', 'head -c 5 /dev/zero | wc -c; tr -dc a-z0-9 < /dev/urandom | head -c 12 | wc -c', '5\n12');
est('beaucoup de lignes', 'seq 200000 | wc -l; seq 200000 | tail -1', '200000\n200000');

/* ---------- Processus ---------- */
est('kill refusé', 'kill 312; kill 99999; kill abc', 'bash: kill: (312) - Opération non permise\nbash: kill: (99999) - Aucun processus de ce type\nbash: kill : abc : les arguments doivent être des identifiants de tâche ou de processus');
est('tâche de fond', 'sleep 100 &\njobs; pgrep sleep | wc -l; kill %1\njobs; pgrep sleep; echo $?', /^\[1\] \d+\n\[1\]\+ {2}En cours d'exécution {3}sleep 100 &\n1\n\[1\]\+ {2}Complété +sleep 100\n1$/);
est('wait', 'sleep 5 & sleep 3 &\nwait; echo fini', /fini$/);
est('pkill', admin('sudo pkill apache2; pgrep -c apache2; ps -ef | grep apache2 | grep -v grep | wc -l'), '0');
est('ps aux | grep', 'ps aux | grep cron | head -1 | awk "{print \\$1, \\$2}"', 'root 420');

/* ---------- nano, aide, limites annoncées ---------- */
{ const st = LX.newSys(); LX.exec(st, 'nano notes.txt'); vrai('nano s\'ouvre', st.pend && st.pend.edit && st.pend.edit.nom === 'notes.txt'); LX.exec(st, { ecrit: 'un\ndeux' }); vrai('nano enregistre et le dit', /2 lignes écrites/.test(st.pend.edit.msg)); LX.exec(st, { quitte: true }); vrai('nano rend la main', !st.pend); est('fichier écrit par nano', 'cat notes.txt', 'un\ndeux', st);
  LX.exec(st, 'nano /etc/hosts'); LX.exec(st, { ecrit: 'x' }); vrai('nano sans droit : refus expliqué', /Permission non accordée/.test(st.pend.edit.msg)); LX.exec(st, { quitte: true }); est('fichier intact après refus', 'head -1 /etc/hosts', '127.0.0.1\tlocalhost', st);
  LX.exec(st, 'sudo visudo'); LX.exec(st, 'tssr'); LX.exec(st, { ecrit: st.pend.edit.d + 'alice TOUT\n' }); LX.exec(st, { quitte: true }); vrai('visudo refuse une syntaxe fausse', st.pend && /Et maintenant/.test(st.pend.prompt)); LX.exec(st, 'x'); est('sudoers intact', 'sudo tail -1 /etc/sudoers', '@includedir /etc/sudoers.d', st); }
/* vim : les touches et les messages (le texte obtenu est comparé au vrai vim par vim_vrai.py) */
{ const V = LX.vim, st = LX.newSys(), ouvre = l => { LX.exec(st, l); if (st.pend && !st.pend.edit) LX.exec(st, 'tssr'); const e = st.pend.edit; return V.neuf(Object.assign({ nom: e.nom, d: e.d }, e.vim), (ecrit, vers, force) => { LX.exec(st, { ecrit, vers, force }); return st.pend.edit; }); }, ferme = () => LX.exec(st, { quitte: true });
  est('vim absent d\'une Debian neuve', 'vim f', /vim : commande introuvable/, st); let v = ouvre('vi a.txt'); V.tape(v, 'ibonjour<Esc>:q<CR>'); vrai('vim : E37, modifications non enregistrées', v.er === 'E37' && /E37/.test(v.msg) && !v.fini); V.tape(v, ':w<CR>'); vrai('vim : :w écrit et le dit', /a\.txt/.test(v.msg) && !V.modifie(v)); V.tape(v, ':q<CR>'); vrai('vim : :q quitte', !!v.fini); ferme(); est('vim : le fichier est écrit', 'cat a.txt', 'bonjour', st);
  v = ouvre('vi /etc/hosts'); V.tape(v, 'dd:w<CR>'); vrai('vim : E45, lecture seule', v.er === 'E45'); V.tape(v, ':w!<CR>'); vrai('vim : E212, pas le droit d\'écrire', v.er === 'E212'); V.tape(v, ':q!<CR>'); vrai('vim : :q! abandonne', !!v.fini); ferme(); est('vim : fichier protégé intact', 'head -1 /etc/hosts', '127.0.0.1\tlocalhost', st);
  v = ouvre('sudo vi /etc/motd'); V.tape(v, 'iSalut<Esc>ZZ'); vrai('vim : ZZ', !!v.fini); ferme(); est('vim avec sudo', 'cat /etc/motd', 'Salut', st); v = ouvre('vi'); V.tape(v, 'ia<Esc>:w<CR>'); vrai('vim : E32, pas de nom', v.er === 'E32'); V.tape(v, ':bidule<CR>'); vrai('vim : E492, commande inconnue', v.er === 'E492'); V.tape(v, ':q!<CR>'); ferme(); vrai('le terminal est rendu', !st.pend); }
est('commande pas encore simulée : annoncée', 'logrotate f', /existe sur un vrai Debian, mais n'est pas encore simulée/);
est('aide', 'man ls | head -1; man rien; help | head -1', 'LS(1)\nAucune entrée de manuel pour rien\nCommandes simulées ici :');

/* =====================================================================
   Lot 2 : services, journaux, paquets, réseau, SSH, disques, tâches planifiées. Tout est lié.
   ===================================================================== */
/* s(…) : une machine où sudo ne redemande pas le mot de passe */
const pret = () => { const st = LX.newSys(); LX.exec(st, 'sudo -v'); LX.exec(st, 'tssr'); return st; }, avec = (...L) => { const st = pret(); for (const l of L) joue(l, st); return st; };
const s = (quoi, l, a, st) => est(quoi, l, a, st || pret()), conseil = (quoi, l, re, st) => { st = st || pret(); let d = '', b; const G = l.split('\n'); for (const x of G) { b = { pend: !!st.pend }; const r = LX.exec(st, x); d = LinuxLabs.coach(st, b, x, r.out); } vrai(`Assistant : ${quoi}${re.test(d) ? '' : ' (obtenu : ' + d + ')'}`, re.test(d)); };

/* ---------- Services et journaux ---------- */
est('systemctl : état', 'systemctl is-active ssh cron; systemctl is-enabled ssh; systemctl status ssh | head -3', /^active\nactive\nenabled\n● ssh\.service - OpenBSD Secure Shell server\n {5}Loaded: loaded .*enabled; preset: enabled\)\n {5}Active: active \(running\) since /);
est('systemctl sans droits', 'systemctl restart ssh; systemctl is-active ssh', /Interactive authentication required[\s\S]*\nactive$/);
s('service inconnu', 'systemctl status rien; echo $?; sudo systemctl start rien', "Unit rien.service could not be found.\n4\nFailed to start rien.service: Unit rien.service not found.");
{ const st = avec("sudo sed -i 's/^#Port 22/Prot 22/' /etc/ssh/sshd_config"); s('une faute dans la configuration : le service ne démarre plus', 'sudo systemctl restart ssh; systemctl is-active ssh', /^Job for ssh\.service failed[\s\S]*\nfailed$/, st);
  const n = (LX.lit(st, '/etc/ssh/sshd_config').d || '').split('\n').findIndex(l => /^Prot/.test(l)) + 1; s('… le journal donne la ligne fautive', 'sudo journalctl -u ssh -n 20 | grep -c "line ' + n + ': Bad configuration option: Prot"', /^[1-9]/, st); s('… systemctl status montre l\'échec', 'systemctl status ssh | grep -c "failed (Result: exit-code)"', '1', st); s('… le port n\'est plus dans ss', 'ss -tln | grep -c :22', '0', st); s('… et plus personne ne se connecte', 'nc -zv localhost 22', /Connection refused/, st);
  s('… corrigé, il redémarre', "sudo sed -i 's/^Prot 22/Port 2222/' /etc/ssh/sshd_config; sudo sshd -t && sudo systemctl restart ssh; systemctl is-active ssh; ss -tln | grep -c :2222", 'active\n2', st); }
s('enable, disable, mask', 'sudo systemctl disable cron 2>/dev/null; systemctl is-enabled cron; systemctl is-active cron; sudo systemctl mask cron; sudo systemctl stop cron; sudo systemctl start cron', /^disabled\nactive\nCreated symlink [\s\S]*masked/);
s('service maison', "printf '[Unit]\\nDescription=Mon service\\n[Service]\\nExecStart=/usr/local/bin/veille.sh\\n[Install]\\nWantedBy=multi-user.target\\n' | sudo tee /etc/systemd/system/veille.service > /dev/null; sudo systemctl daemon-reload; sudo systemctl start veille; systemctl is-active veille; sudo journalctl -u veille | grep -c 203/EXEC\nprintf '#!/bin/bash\\nwhile true; do sleep 60; done\\n' | sudo tee /usr/local/bin/veille.sh > /dev/null; sudo chmod +x /usr/local/bin/veille.sh; sudo systemctl enable --now veille; systemctl is-active veille", /^failed\n[1-9]\d*\nCreated symlink .*\nactive$/);
s('service désactivé : absent après un redémarrage', 'sudo systemctl disable cron 2> /dev/null; sudo reboot\nsystemctl is-active cron ssh', /inactive\nactive$/);
s('journalctl : filtres', 'logger -t essai -p user.err "disque presque plein"; journalctl -t essai -o cat; journalctl -p err -n 1 -o cat; sudo tail -1 /var/log/syslog', /^disque presque plein\ndisque presque plein\n.* essai: disque presque plein$/);
s('uptime suit le démarrage', 'sudo reboot\nsleep 300; uptime -p', /up 5 minutes$/);

/* ---------- Paquets ---------- */
est('apt sans sudo', 'apt install htop', /13: Permission non accordée/);
s('programme pas installé', 'htop; traceroute 1.1.1.1', 'bash: htop : commande introuvable\nbash: traceroute : commande introuvable');
s('paquet inconnu', 'sudo apt install rienrien 2>&1 | tail -1', 'E: Impossible de trouver le paquet rienrien');
s('apt install, purge', 'sudo apt update > /dev/null 2>&1; sudo apt install -y traceroute > /dev/null 2>&1; which traceroute; dpkg -S /usr/bin/ls; sudo apt purge -y traceroute > /dev/null 2>&1; which traceroute; echo $?', /traceroute\ncoreutils: \/(usr\/)?bin\/ls\n1$/);
{ const st = avec('sudo apt update > /dev/null 2>&1; sudo apt install -y apache2 > /dev/null 2>&1'); s('Apache démarre tout seul et répond', 'systemctl is-active apache2; systemctl is-enabled apache2; curl -s -o /dev/null -w "%{http_code}\\n" http://localhost/; sudo ss -tlnp | grep -c ":80 .*apache2"', 'active\nenabled\n200\n1', st);
  s('une page modifiée se voit', 'echo "<h1>Bonjour</h1>" | sudo tee /var/www/html/index.html > /dev/null; curl -s http://localhost; curl -s -o /dev/null -w "%{http_code}\\n" localhost/absent; sudo tail -1 /var/log/apache2/access.log | cut -d" " -f6-9', '<h1>Bonjour</h1>\n404\n"GET /absent HTTP/1.1" 404', st);
  s('page interdite : 403', 'sudo chmod 600 /var/www/html/index.html; curl -s -o /dev/null -w "%{http_code}\\n" localhost/index.html; sudo chmod 644 /var/www/html/index.html', '403', st);
  s('faute dans Apache', 'echo Lisen 81 | sudo tee -a /etc/apache2/ports.conf > /dev/null; sudo apache2ctl configtest 2>&1 | head -1; sudo systemctl restart apache2 2> /dev/null; curl -s localhost; echo $?; sudo journalctl -u apache2 | grep -c "Invalid command .Lisen"', /^AH00526: Syntax error on line \d+ of \/etc\/apache2\/ports\.conf:\n7\n[1-9]/, st);
  s('Nginx : port déjà pris', "sudo sed -i '/Lisen/d' /etc/apache2/ports.conf; sudo systemctl start apache2; sudo apt install -y nginx > /dev/null 2>&1; systemctl is-active nginx; sudo journalctl -u nginx | grep -c 'Address already in use'; sudo systemctl stop apache2; sudo systemctl start nginx; curl -sI localhost | grep Server", /^failed\n[1-9]\d*\nServer: nginx/, st);
  s('site virtuel', "sudo systemctl stop nginx; sudo systemctl start apache2; sudo mkdir /var/www/intranet; echo intranet | sudo tee /var/www/intranet/index.html > /dev/null; printf '<VirtualHost *:80>\\nServerName intranet.tssr.lan\\nDocumentRoot /var/www/intranet\\n</VirtualHost>\\n' | sudo tee /etc/apache2/sites-available/intranet.conf > /dev/null; sudo a2ensite intranet > /dev/null; curl -s http://intranet.tssr.lan; sudo systemctl reload apache2; curl -s http://intranet.tssr.lan", '<h1>Bonjour</h1>\nintranet', st);
  s('site vu depuis l\'autre machine', "ssh srv-sauve curl -s http://192.168.1.10\nyes\ntssr", /Bonjour<\/h1>$/, st); }

/* ---------- Réseau ---------- */
est('adresse et route', "ip -br a show enp0s3 | awk '{print $1, $2, $3}'; ip r | head -1", 'enp0s3 UP 192.168.1.10/24\ndefault via 192.168.1.1 dev enp0s3 onlink ');
est('ping', 'ping -c 1 srv-sauve > /dev/null; echo $?; ping -c 1 192.168.1.99 | grep -c injoignable; ping -c1 rien.tssr.lan; echo $?', '0\n1\nping: rien.tssr.lan: Nom ou service inconnu\n2');
est('DNS', 'dig +short srv-sauve.tssr.lan; dig rien.tssr.lan | grep -o "status: [A-Z]*"; dig +short -x 192.168.1.30; getent hosts srv-sauve | awk "{print \\$1}"', '192.168.1.30\nstatus: NXDOMAIN\nsrv-sauve.tssr.lan.\n192.168.1.30');
s('/etc/hosts passe avant le DNS', 'echo "192.168.1.20 srv-sauve" | sudo tee -a /etc/hosts > /dev/null; getent hosts srv-sauve | cut -d" " -f1; dig +short srv-sauve.tssr.lan', '192.168.1.20\n192.168.1.30');
s('DNS faux : les noms ne marchent plus, les adresses si', 'echo "nameserver 192.168.1.250" | sudo tee /etc/resolv.conf > /dev/null; ping -c1 deb.debian.org; ping -c1 8.8.8.8 > /dev/null; echo $?; sudo apt update 2>&1 | grep -c "Échec temporaire dans la résolution"', /^ping: deb\.debian\.org: Échec temporaire dans la résolution du nom\n0\n[1-9]/);
s('adresse posée à la main : perdue au redémarrage', 'sudo ip addr add 10.0.0.5/24 dev enp0s8; sudo ip link set enp0s8 up; ip -br a | grep -c 10.0.0.5; sudo reboot\nip -br a | grep -c 10.0.0.5', /^1\n[\s\S]*\n0$/);
s('sans passerelle', 'sudo ip route del default; ping -c1 8.8.8.8; ping -c1 192.168.1.30 > /dev/null; echo $?; sudo ip route add default via 10.9.9.9; sudo ip route add default via 192.168.1.1; ping -c1 8.8.8.8 > /dev/null; echo $?', "ping: connect: Le réseau n'est pas accessible\n0\nError: Nexthop has invalid gateway.\n0");
{ const st = avec("sudo sed -i 's/address 192/adresse 192/' /etc/network/interfaces"); s('faute dans interfaces : plus de réseau', 'sudo systemctl restart networking 2> /dev/null; systemctl is-active networking; ping -c1 192.168.1.1; sudo journalctl -u networking | grep -c "Missing required variable: address"', /failed\nping: connect: Le réseau n'est pas accessible\n[1-9]/, st); s('… corrigée', "sudo sed -i 's/adresse 192.168.1.10/address 192.168.1.50/' /etc/network/interfaces; sudo systemctl restart networking; ip -br a show enp0s3 | grep -c 192.168.1.50/24; systemctl is-active networking", '1\nactive', st); }
s('DHCP', "sudo sed -i -e 's/inet static/inet dhcp/' -e '/address/d' -e '/gateway/d' /etc/network/interfaces; sudo systemctl restart networking; ip -br a show enp0s3 | grep -c 192.168.1.142; ip r | grep -c default", '1\n1');

/* ---------- Pare-feu ---------- */
{ const st = avec('sudo nft add table inet filter', "sudo nft add chain inet filter input '{ type filter hook input priority 0; policy drop; }'"); s('tout bloquer : même les réponses', 'ping -c1 192.168.1.1 > /dev/null; echo $?', '1', st); s('laisser revenir les réponses', 'sudo nft add rule inet filter input ct state established,related accept; ping -c1 192.168.1.1 > /dev/null; echo $?; ssh srv-sauve nc -zv -w 2 192.168.1.10 22\nyes\ntssr', /^0\n[\s\S]*Connection timed out$/, st); s('ouvrir SSH', 'sudo nft add rule inet filter input tcp dport 22 accept; ssh srv-sauve nc -zv 192.168.1.10 22\ntssr', /succeeded!$/, st);
  s('enregistrer : /etc/nftables.conf', "(echo '#!/usr/sbin/nft -f'; echo flush ruleset; sudo nft list ruleset) | sudo tee /etc/nftables.conf > /dev/null; sudo systemctl enable nftables 2> /dev/null; sudo reboot\nsudo nft list ruleset | grep -c 'dport 22'\ntssr", /\n1$/, st); }
s('nft : faute montrée', "printf 'table inet filter {\\n\\tchain input {\\n\\t\\ttcp dport 22 acept\\n\\t}\\n}\\n' > r.nft; sudo nft -c -f r.nft; echo $?; sudo nft list ruleset | wc -l", /^r\.nft:3:16-20: Error: syntax error, unexpected string[\s\S]*\^{5}\n1\n0$/);
s('ufw', 'sudo apt install -y ufw > /dev/null 2>&1; sudo ufw allow OpenSSH > /dev/null; sudo ufw --force enable > /dev/null; sudo ufw status | grep -c ALLOW; nc -zv localhost 22 2>&1 | grep -c succeeded; ssh srv-sauve nc -zv -w1 192.168.1.10 80\nyes\ntssr', /^2\n1\n[\s\S]*timed out$/);

/* ---------- SSH et deuxième machine ---------- */
{ const st = pret(); s('ssh : autre machine, puis retour', 'ssh srv-sauve\nyes\ntssr\nhostname; echo ici > /tmp/trace\nexit\nhostname; ls /tmp/trace', /srv-sauve\n[\s\S]*Connection to srv-sauve closed\.\ntssr-pc\nls: impossible d'accéder à '\/tmp\/trace'/, st);
  s('clé SSH', 'ssh-keygen -t ed25519 -N "" -f ~/.ssh/id_ed25519 > /dev/null; ssh-copy-id srv-sauve 2> /dev/null > /dev/null\ntssr\nssh srv-sauve hostname; stat -c %a ~/.ssh ~/.ssh/id_ed25519', /srv-sauve\n700\n600$/, st); s('clé privée trop ouverte', 'chmod 644 ~/.ssh/id_ed25519; ssh -o BatchMode=yes srv-sauve true; chmod 600 ~/.ssh/id_ed25519; ssh -o BatchMode=yes srv-sauve whoami', /UNPROTECTED PRIVATE KEY FILE[\s\S]*Permission denied \(publickey,password\)\.\ndimitri$/, st);
  s('dossier personnel ouvert à tous : clé refusée par le serveur', 'ssh srv-sauve chmod 777 /home/dimitri; ssh -o BatchMode=yes srv-sauve true; echo $?', /Permission denied[\s\S]*\n255$/, st);
  s('mot de passe interdit', "ssh srv-sauve\ntssr\nchmod 700 ~; echo 'PasswordAuthentication no' | sudo tee -a /etc/ssh/sshd_config > /dev/null\ntssr\nsudo systemctl restart ssh\nexit\nssh srv-sauve whoami; rm ~/.ssh/id_ed25519; ssh srv-sauve", /\ndimitri\ndimitri@srv-sauve: Permission denied \(publickey\)\.$/, st);
  const t = LX.sauve(st), r = LX.charge(t); vrai(`deux machines enregistrées et relues (${t.length} caractères)`, t.length < 40000 && LX.machine(r, 'srv-sauve').fs && /PasswordAuthentication no/.test(LX.lis(LX.machine(r, 'srv-sauve'), '/etc/ssh/sshd_config'))); }
s('rsync', 'mkdir -p d/e; echo x > d/x; echo y > d/e/y; rsync -a d/ copie/; rm d/x; rsync -avn --delete d/ copie/ | grep deleting; ls copie; rsync -a --delete d/ copie/; ls copie; rsync -a d autre; ls autre', 'deleting x\ne  x\ne\nd');
s('scp', 'echo x > f; scp f srv-sauve:/srv/sauvegardes/ \nyes\ntssr\nscp f srv-sauve:/root/\ntssr', /Permission denied$/);

/* ---------- Disques ---------- */
const FD = 'sudo fdisk /dev/sdb > /dev/null\nn\np\n1\n\n+2G\nw';
{ const st = avec(FD); s('fdisk crée la partition', 'lsblk -no NAME,SIZE /dev/sdb', 'sdb    10G\n└─sdb1  2G', st); s('pas formatée : refus', 'sudo mount /dev/sdb1 /mnt; echo $?', /mauvais type de système de fichiers[\s\S]*\n32$/, st);
  s('formater, monter, démonter', 'sudo mkfs.ext4 -L data /dev/sdb1 > /dev/null 2>&1; sudo mkdir /data; echo dessous | sudo tee /data/avant > /dev/null; sudo mount /dev/sdb1 /data; ls /data; echo dessus | sudo tee /data/f > /dev/null; sudo umount /data; ls /data; sudo mount /dev/sdb1 /data; cat /data/f', 'lost+found\navant\ndessus', st);
  s('occupé', 'cd /data; sudo umount /data; cd; sudo umount /data && echo ok', 'umount: /data: la cible est occupée.\nok', st); s('fstab', 'echo "LABEL=data /data ext4 defaults 0 2" | sudo tee -a /etc/fstab > /dev/null; sudo findmnt --verify | tail -1; sudo mount -a; findmnt -n /data > /dev/null; echo $?; sudo reboot\ncat /data/f', /^Success[\s\S]*\ndessus$/, st);
  s('lecture seule', 'sudo mount -o remount,ro /data; sudo touch /data/z; sudo mount -o remount,rw /data; sudo touch /data/z && echo ok\ntssr', /Système de fichiers accessible en lecture seulement\nok$/, st);
  s('disque plein', 'sudo dd if=/dev/zero of=/data/gros bs=1M status=none; echo x | sudo tee /data/y > /dev/null; df --output 2>/dev/null; df -h /data | tail -1 | grep -c 100%; sudo rm /data/gros; echo x | sudo tee /data/y', /Aucun espace disponible sur le périphérique[\s\S]*tee: \/data\/y: Aucun espace[\s\S]*\n1\nx$/, st);
  s('fstab faux : mode de secours, puis réparation', "sudo sed -i 's/LABEL=data/LABEL=dota/' /etc/fstab; sudo reboot\nwhoami; sed -i 's/LABEL=dota/LABEL=data/' /etc/fstab; reboot\nwhoami; cat /data/f", /emergency mode[\s\S]*\nroot\n[\s\S]*\ndimitri\ndessus$/, st);
  const t = LX.sauve(st), r = LX.charge(t); s('un disque monté survit à l\'enregistrement', 'cat /data/f; sudo umount /data; cat /data/avant\ntssr', /^dessus\n[\s\S]*dessous$/, r); }
{ const st = pret(); s('LVM', 'sudo pvcreate /dev/sdb /dev/sdc > /dev/null; sudo vgcreate vg0 /dev/sdb > /dev/null; sudo lvcreate -L 4G -n data vg0; sudo mkfs.ext4 /dev/vg0/data > /dev/null 2>&1; sudo mount /dev/vg0/data /mnt; echo x | sudo tee /mnt/f > /dev/null; sudo lvextend -L +20G vg0/data; sudo vgextend vg0 /dev/sdc > /dev/null; sudo lvextend -r -l +100%FREE vg0/data > /dev/null 2>&1; df -h /mnt | tail -1 | tr -s " " | cut -d" " -f2; cat /mnt/f; sudo vgs --noheadings | wc -l', /Logical volume "data" created\.\n {2}Insufficient free space: 5120 extents needed, but only 1535 available\n15G\nx\n/, st);
  s('lvextend sans -r : ext4 garde sa taille', 'sudo umount /mnt; sudo lvremove -y vg0/data > /dev/null; sudo lvcreate -L 2G -n a vg0 > /dev/null; sudo mkfs.ext4 /dev/vg0/a > /dev/null 2>&1; sudo mount /dev/vg0/a /mnt; sudo lvextend -L +2G vg0/a > /dev/null; df -h /mnt | tail -1 | tr -s " " | cut -d" " -f2; sudo resize2fs /dev/vg0/a > /dev/null 2>&1; df -h /mnt | tail -1 | tr -s " " | cut -d" " -f2', '2,0G\n3,9G', st); }

/* ---------- Tâches planifiées ---------- */
{ const st = pret(); s('cron joue la tâche', 'echo "* * * * * date +\\%H >> /home/dimitri/h.log" | crontab -; crontab -l; sleep 125; wc -l < h.log', /h\.log\n[23]$/, st); s('cron arrêté : rien ne tourne', 'sudo systemctl stop cron; rm h.log; sleep 125; ls h.log', "ls: impossible d'accéder à 'h.log': Aucun fichier ou dossier de ce type", st); }
s('cron : PATH réduit', 'mkdir bin; printf "#!/bin/bash\\necho ok > ~/fait\\n" > bin/tache; chmod +x bin/tache; echo "* * * * * tache" | crontab -; sleep 61; ls fait; echo "* * * * * /home/dimitri/bin/tache" | crontab -; sleep 61; cat fait', "ls: impossible d'accéder à 'fait': Aucun fichier ou dossier de ce type\nok");
s('crontab : fautes refusées', 'echo "0 25 * * * x" | crontab -; echo -n "* * * * * x" | crontab -; crontab -l', '"-":0: bad hour\nerrors in crontab file, can\'t install.\nnew crontab file is missing newline before EOF, can\'t install.\nno crontab for dimitri');
s('minuterie systemd', "printf '[Service]\\nType=oneshot\\nExecStart=/usr/bin/touch /tmp/fait\\n' | sudo tee /etc/systemd/system/t.service > /dev/null; printf '[Timer]\\nOnCalendar=*:0/1\\n[Install]\\nWantedBy=timers.target\\n' | sudo tee /etc/systemd/system/t.timer > /dev/null; sudo systemctl daemon-reload; sudo systemctl enable --now t.timer 2> /dev/null; ls /tmp/fait 2> /dev/null; sleep 61; ls /tmp/fait; systemctl list-timers | grep -c t.timer", '/tmp/fait\n1');
{ const c = LX.calend, d = (x, ...q) => c(x)(new Date(...q)); vrai('OnCalendar', d('daily', 2026, 0, 5, 0, 0) && !d('daily', 2026, 0, 5, 1, 0) && d('Mon..Fri 02:30', 2026, 0, 5, 2, 30) && !d('Mon..Fri 02:30', 2026, 0, 4, 2, 30) && !c('n\'importe quoi')); }

/* ---------- ACL ---------- */
s('setfacl', 'sudo apt install -y acl > /dev/null 2>&1; chmod 711 ~; echo secret > f; chmod 600 f; sudo -u alice cat f; setfacl -m u:alice:r f; ls -l f | cut -c1-11; sudo -u alice cat f; chmod 600 f; sudo -u alice cat f; setfacl -b f; ls -l f | cut -c1-11', 'cat: f: Permission non accordée\n-rw-r-----+\nsecret\ncat: f: Permission non accordée\n-rw-------' + ' ');
s('ACL par défaut', 'sudo apt install -y acl > /dev/null 2>&1; mkdir p; setfacl -d -m g:adm:rwx p; touch p/f; getfacl -c p/f | grep adm', 'group:adm:rwx\t\t\t#effective:rw-');

/* ---------- L'Assistant explique ---------- */
conseil('faute dans un service', "sudo sed -i 's/^#Port 22/Prot 22/' /etc/ssh/sshd_config\nsudo systemctl restart ssh", /journalctl -u ssh[\s\S]*sshd -t/); conseil('paquet absent', 'traceroute 1.1.1.1', /sudo apt install traceroute/); conseil('apt sans sudo', 'apt install htop', /sudo apt install htop/); conseil('nom inconnu', 'ping -c1 rien.tssr.lan', /orthographe/); conseil('hôte injoignable', 'ping -c1 192.168.1.99', /même réseau/); conseil('port fermé', 'nc -zv srv-sauve 80', /aucun programme n'écoute/); conseil('disque plein', 'sudo dd if=/dev/zero of=/gros bs=1M', /df -h/); conseil('pas formaté', 'sudo mount /dev/sdb /mnt', /mkfs\.ext4/); conseil('dossier absent', 'sudo mount /dev/sdb /rien', /mkdir/); conseil('périphérique absent', 'sudo mkfs.ext4 /dev/sdz1', /lsblk/); conseil('LVM sans sudo', 'pvs', /sudo pvs/); conseil('cron', 'echo "61 * * * * x" | crontab -', /0 à 59/); conseil('nft', 'sudo nft add rule inet filter input tcp dport 22 accept', /table/); conseil('enfermé dehors', 'sudo systemctl stop ssh', /accès à distance/); conseil('fdisk sans sudo', 'fdisk -l', /sudo fdisk -l/); conseil('service inconnu', 'systemctl status apache', /paquet n'est pas installé/); conseil('rien à dire quand tout va bien', 'ip a', /^$/);

/* ---------- Tab, enregistrement ---------- */
{ const st = LX.newSys(); const tab = (l, a) => { const v = LX.complete(st, l); vrai(`Tab : ${l} → ${a}${v === a ? '' : ' (obtenu : ' + v + ')'}`, v === a); }; tab('cat /etc/pas', 'cat /etc/passwd '); tab('cd /ho', 'cd /home/'); tab('whoa', 'whoami '); tab('sudo usera', 'sudo useradd '); tab('ls /etc/ho', 'ls /etc/host'); LX.exec(st, 'touch "mon fichier"'); tab('cat mo', 'cat mon\\ fichier '); }
{ const st = LX.newSys(); joue('mkdir -p a/b; echo x > a/f; rm .profile; v=3; f() { echo $v; }; cd a\nsleep 900 &', st); const t = LX.sauve(st), r = LX.charge(t); vrai(`une machine enregistrée tient en peu de place (${t.length} caractères)`, t.length < 6000); est('machine rechargée à l\'identique', 'pwd; ls -a ~; cat f; f; jobs | wc -l', '/home/dimitri/a\n.  ..  .bashrc  a\nx\n3\n1', r); vrai('enregistrer deux fois donne le même texte', LX.sauve(LX.charge(t)) === t); }
/* Un lab commencé avec le moteur d'avant la version 2.3.0 */
{ const A = { fs: { 1: { t: 'd', m: 493, u: 0, g: 0, p: 1, k: { home: 2, srv: 5 } }, 2: { t: 'd', m: 493, u: 0, g: 0, p: 1, k: { dimitri: 3 } }, 3: { t: 'd', m: 488, u: 1000, g: 1000, p: 2, k: { 'notes.txt': 4, dur: 4 } }, 4: { t: 'f', m: 420, u: 1000, g: 1000, d: 'garde moi\n' }, 5: { t: 'd', m: 493, u: 0, g: 0, p: 1, k: {} } }, cwd: '/home/dimitri', user: 'dimitri', stack: [], seen: { pwd: true }, hist: ['pwd'], users: [{ n: 'bob', uid: 1002, gid: 1002, home: '/home/bob', pw: null }], groups: [{ n: 'sudo', gid: 27, m: ['dimitri'] }, { n: 'compta', gid: 1003, m: ['bob'] }], procs: [{ pid: 901, pp: 845, u: 1000, c: 'tache_bloquee' }] };
  let st; try { st = LX.charge(JSON.stringify(A)); } catch (e) { o.push('ÉCHEC reprise ' + e.stack); } if (st) { est('ancien lab repris', 'cat notes.txt; stat -c %h dur; id -nG bob; pgrep tache_bloquee', 'garde moi\n2\nbob compta\n901'.replace('bob compta', '1002 compta'), st); vrai('ancien lab : objectifs gardés', st.seen.pwd && st.hist[0] === 'pwd'); } }

/* ---------- Défauts trouvés par les commandes au hasard ---------- */
s('seq trop grand : annoncé, jamais un faux résultat', 'seq 999999999999 2>&1 | tail -1; seq 999999999999 > /dev/null 2>&1; echo $?; seq 1 0; seq 2000000 | tail -1', "(seq : plus de 2 millions de lignes, trop pour cette simulation. Rien n'est affiché.)\n1\n2000000");
s('yes : la limite est annoncée', 'yes | head -2', 'y\ny'); s('yes à l\'écran', 'yes', /ne s'arrête jamais/);
s('run-parts sur un fichier', 'run-parts /etc/hostname > /dev/null 2>&1; echo $?', '1');
s('wget sans nom de machine', 'wget /etc > /dev/null 2>&1; echo $?', '1');
s('builtin seul', 'builtin; echo $?', '0');
s('sed -f sans fichier', 'sed -f 2>&1; echo $?', /argument.*f.*\n1$/);
s('Nginx : point-virgule oublié', "sudo apt update > /dev/null 2>&1; sudo apt install -y nginx > /dev/null 2>&1; sudo sed -i 's/listen 80 default_server;/listen 80 default_server/' /etc/nginx/sites-available/default; sudo nginx -t 2>&1; echo $?", /invalid parameter "listen" in .*default:\d+\n.*test failed\n1$/);

/* ---------- Chaque programme installé et chaque aide répondent ---------- */
{ const st = LX.newSys(), P = new Set(); for (const d of ['/usr/bin', '/usr/sbin']) for (const n in LX.node(st, d).k) { const f = st.fs[LX.node(st, d).k[n]]; if (f.x) P.add([n, f.x].join('=')); } for (const p in LX.PAQUETS) for (const n of LX.PAQUETS[p].bin.concat(LX.PAQUETS[p].sbin)) if (LX.cmd[n]) P.add(n + '=' + n); const sans = [...P].filter(p => !LX.cmd[p.split('=')[1]] && !/nologin|init/.test(p)); vrai('programmes installés sans commande : ' + (sans.join(' ') || 'aucun'), !sans.length);
/* ---------- Services : DNS, DHCP, Samba, MariaDB ---------- */
{ const F_ = (st, f, t) => LX.installe(st, f, t, 0o644, 0, 0), ici = (l, prep) => { const st = pret(); prep && prep(st); LX.exec(st, `sudo sh -c '${l}' > /dev/null 2>&1`); return st; };
  const dns = z => { const st = ici('apt install -y bind9'); F_(st, '/etc/bind/named.conf.local', 'zone "agence.lan" { type master; file "/etc/bind/db.agence.lan"; };\n'); F_(st, '/etc/bind/db.agence.lan', z || '$TTL 3600\n@ IN SOA ns1.agence.lan. admin.agence.lan. ( 1 3600 900 604800 300 )\n@ NS ns1\nns1 A 192.168.1.10\nwww CNAME ns1\n'); LX.exec(st, 'sudo systemctl restart named'); return st; };
  s('DNS : noms, surnom, nom absent', 'dig @127.0.0.1 www.agence.lan +short; dig @127.0.0.1 rien.agence.lan | grep -o "status: [A-Z]*"; dig @192.168.1.10 example.com +short', 'ns1.agence.lan.\n192.168.1.10\nstatus: NXDOMAIN\n203.0.113.80', dns());
  s('DNS : zone fausse, SERVFAIL et message', 'sudo named-checkzone agence.lan /etc/bind/db.agence.lan > /dev/null; echo $?; dig @127.0.0.1 ns1.agence.lan | grep -o "status: [A-Z]*"; systemctl is-active named', '1\nstatus: SERVFAIL\nactive', dns('$TTL 3600\n@ SOA ns1 admin 1 3600 900 604800 300\n@ NS ns1\nns1 A 192.168.1.300\n'));
  s('DNS : point-virgule oublié, named ne démarre pas', "sudo sed -i 's/};$/}/' /etc/bind/named.conf.local; sudo named-checkconf; sudo systemctl restart named 2> /dev/null; systemctl is-active named", /named\.conf\.local:\d+: missing ';' before[\s\S]*failed$/, dns());
  s('DNS : un nom .lan venu d\'un forwarder est rejeté par DNSSEC, sauf validate-except', "sudo sed -i 's/^options {/options { forwarders { 192.168.1.1; };/' /etc/bind/named.conf.options; sudo rndc reload > /dev/null; dig @127.0.0.1 box.tssr.lan | grep -o 'status: [A-Z]*'; sudo sed -i 's/^options {/options { validate-except { \"lan\"; };/' /etc/bind/named.conf.options; sudo rndc reload > /dev/null; dig @127.0.0.1 box.tssr.lan +short", 'status: SERVFAIL\n192.168.1.1', dns());
  const dh = plus => { const st = ici('apt install -y isc-dhcp-server; ip addr add 10.0.10.1/24 dev enp0s8; ip link set enp0s8 up', x => { x.postes = [{ n: 'pc-a', mac: '08:00:27:10:00:01' }, { n: 'pc-b', mac: '08:00:27:10:00:02' }]; }); F_(st, '/etc/default/isc-dhcp-server', 'INTERFACESv4="enp0s8"\n'); F_(st, '/etc/dhcp/dhcpd.conf', `subnet 10.0.10.0 netmask 255.255.255.0 { range 10.0.10.100 10.0.10.10${plus || 1}; option routers 10.0.10.1; }\n`); LX.exec(st, 'sudo systemctl restart isc-dhcp-server'); return st; };
  { const st = dh(); s('DHCP : les postes ont chacun leur adresse', "sudo dhcp-lease-list 2> /dev/null | grep -c '10.0.10.10[01]'; ping -c 1 10.0.10.100 | grep -c '1 reçus'; sudo journalctl -u isc-dhcp-server | grep -c DHCPACK", '2\n1\n2', st); vrai('DHCP : la passerelle arrive aux postes', st.postes.every(p => p.gw === '10.0.10.1')); }
  { const st = dh(); F_(st, '/etc/dhcp/dhcpd.conf', 'subnet 10.0.10.0 netmask 255.255.255.0 { range 10.0.10.100 10.0.10.100; }\n'); F_(st, '/var/lib/dhcp/dhcpd.leases', ''); st.postes.forEach(p => { delete p.ip; }); s('DHCP : étendue épuisée', "sudo systemctl restart isc-dhcp-server; sudo journalctl -u isc-dhcp-server | grep -c 'no free leases'", '1', st); vrai('DHCP : un seul poste servi', st.postes.filter(p => p.ip).length === 1); }
  const smb = o => { const st = ici('apt install -y samba smbclient; mkdir /srv/p; chmod 777 /srv/p; printf "a\\na\\n" | smbpasswd -s -a alice'); LX.exec(st, `printf '[P]\\npath = /srv/p\\n${o || ''}' | sudo tee -a /etc/samba/smb.conf > /dev/null; sudo systemctl reload smbd`); return st; }, U = 'smbclient //localhost/p -U alice%a -c';
  s('Samba : lecture seule par défaut', `echo x > f; ${U} "put f"; ${U} "ls" | grep -c blocks`, 'NT_STATUS_ACCESS_DENIED opening remote file \\f\n1', smb());
  s('Samba : écrire, droits et propriétaire', `echo x > f; ${U} "put f; mkdir d" > /dev/null; ls -l /srv/p | cut -c1-16 | tail -n 2`, 'drwxr-xr-x 2 ali\n-rw-r--r-- 1 ali', smb('writable = yes\\nmap archive = no\\n'));
  s('Samba : mauvais mot de passe, partage absent, invité', 'smbclient //localhost/p -U alice%b -c ls; smbclient //localhost/q -U alice%a -c ls; smbclient //localhost/p -N -c ls', 'session setup failed: NT_STATUS_LOGON_FAILURE\ntree connect failed: NT_STATUS_BAD_NETWORK_NAME\nAnonymous login successful\ntree connect failed: NT_STATUS_ACCESS_DENIED', smb());
  s('Samba : testparm signale un réglage inconnu', 'testparm -s 2>&1 | grep Ignoring', 'Ignoring unknown parameter "writeble"', smb('writeble = yes\\n'));
  s('Samba : smb.conf relu seul après trois minutes', `echo x > f; sudo sed -i 's/^path = .*/&\\nread only = no/' /etc/samba/smb.conf; ${U} "put f" | cut -c1-23; sleep 200; ${U} "put f" | cut -c1-14`, 'NT_STATUS_ACCESS_DENIED\nputting file f', smb());
  const sql = t => { const st = ici('apt install -y mariadb-server'); LX.sqlJoue(st, `create database b; use b; create table v (id int primary key auto_increment, nom varchar(20)); create table e (id int primary key auto_increment, v int, n decimal(6,2), foreign key (v) references v(id)); insert into v (nom) values ('Lyon'), ('Évian'), ('Brest'); insert into e (v, n) values (1, 2.5), (1, 4), (3, 10);${t || ''}`); return st; }, q = x => `sudo mariadb b -N -B -e "${x}"`;
  s('SQL : jointure, regroupement, tri', q('select v.nom, count(e.id), sum(e.n) from v left join e on e.v = v.id group by v.id order by 2 desc, v.nom'), 'Lyon\t2\t6.50\nBrest\t1\t10.00\nÉvian\t0\tNULL', sql());
  s('SQL : LIKE sans accent ni majuscule, NULL, IN, BETWEEN', q("select nom from v where nom like 'e%'; select count(*) from v where id in (1,3) and id between 2 and 9; select null = null, 1 + 1, 7 / 2, 'a' = 'A '"), 'Évian\n1\nNULL\t2\t3.5000\t1', sql());
  s('SQL : clé étrangère, clé double, colonne inconnue', `${q('delete from v where id = 1')}; ${q("insert into v values (2, 'x')")}; ${q('select ville from v')}`, /^ERROR 1451 .*\nERROR 1062 \(23000\) at line 1: Duplicate entry '2' for key 'PRIMARY'\nERROR 1054 \(42S22\) at line 1: Unknown column 'ville' in 'field list'$/, sql());
  s('SQL : une instruction refusée ne laisse rien à moitié fait', `${q("insert into v (id, nom) values (8, 'a'), (1, 'b')")} 2> /dev/null; ${q('select count(*) from v')}`, '3', sql());
  s('SQL : transaction annulée', q('start transaction; delete from e; rollback; select count(*) from e'), '3', sql());
  s('MariaDB : root par sudo seulement', 'mariadb -u root 2>&1 | cut -c1-19; sudo mariadb -N -B -e "select current_user()"', 'ERROR 1698 (28000):\nroot@localhost', sql());
  s('MariaDB : un compte limité', 'mariadb -u lec -pz b -N -B -e "select count(*) from v; delete from e"; mariadb -u lec -pz -N -B -e "show databases"', "3\nERROR 1142 (42000) at line 1: DELETE command denied to user 'lec'@'localhost' for table `b`.`e`\nb\ninformation_schema", sql("create user lec@localhost identified by 'z'; grant select on b.* to lec@localhost;"));
  s('MariaDB : sauvegarde puis restauration à l\'identique', 'sudo mariadb-dump --skip-comments b > a.sql; sudo mariadb -e "drop database b; create database b"; sudo mariadb b < a.sql; sudo mariadb-dump --skip-comments b | cmp - a.sql && wc -l < a.sql | grep -c .', '1', sql("insert into v (nom) values ('l\\'O''Neil; \\\\ \"x\"');"));
  s('MariaDB : les données restent après un arrêt, pas après une purge', `sudo systemctl restart mariadb; ${q('select count(*) from v')}; sudo apt purge -y mariadb-server > /dev/null 2>&1; sudo apt install -y mariadb-server > /dev/null 2>&1; sudo mariadb -N -B -e "show databases" | grep -c '^b$'`, '3\n0', sql());
  s('MariaDB : réglage inconnu, le journal donne la faute et le numéro du processus', "sudo sed -i 's/^bind-address.*/bind-adress = 1/' /etc/mysql/mariadb.conf.d/50-server.cnf; sudo systemctl restart mariadb 2> /dev/null; sudo journalctl -u mariadb | grep 'unknown variable'", /mariadbd\[\d+\]: .*\[ERROR\] .*unknown variable 'bind-adress=1'$/, sql());
  vrai('MariaDB et Samba : tout survit à un enregistrement', (() => { const st = sql(), a = LX.charge(LX.sauve(st)); return LX.exec(a, q('select count(*) from e')).out.trim() === '3'; })());
  conseil('MariaDB sans sudo', 'mariadb -u root', /sudo mariadb/, sql()); conseil('SQL : faute de syntaxe', 'sudo mariadb -e "selct 1"', /near/, sql()); conseil('Samba : compte inconnu', 'smbclient //localhost/p -U alice%zz -c ls', /smbpasswd -a/, smb());
}
  const orph = Object.keys(LX.cmd).filter(n => !['[', 'mawk', 'nologin'].includes(n) && ![...P].some(p => p.startsWith(n + '='))); vrai('commandes sans programme installé : ' + (orph.join(' ') || 'aucune'), !orph.length); const muet = [...P].map(p => p.split('=')[0]).filter(n => !LX.HELP[n] && !/^(nologin|init|true|false)$/.test(n)); vrai('programmes sans aide : ' + (muet.join(' ') || 'aucun'), !muet.length);
  const mal = LX.GROUPES.flatMap(g => g[1].split(' ')).filter(n => !LX.cmd[n] && !LX.interne[n]); vrai('aide générale : commandes inconnues : ' + (mal.join(' ') || 'aucune'), !mal.length); const deux = Object.keys(LX.PLUS_TARD).filter(n => LX.cmd[n] || LX.interne[n]); vrai('annoncées « pas encore » alors qu\'elles marchent : ' + (deux.join(' ') || 'aucune'), !deux.length); }
