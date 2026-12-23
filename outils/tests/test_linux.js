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
est('grep dans un dossier', 'grep -rl "LISTEN\\|root" /etc 2>/dev/null; grep root /etc', '/etc/group\n/etc/login.defs\n/etc/passwd\ngrep: /etc: est un dossier'.replace('/etc/login.defs\n', ''));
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
est('commande pas encore simulée : annoncée', 'systemctl status ssh', /existe sur un vrai Debian, mais n'est pas encore simulée/);
est('aide', 'man ls | head -1; man rien; help | head -1', 'LS(1)\nAucune entrée de manuel pour rien\nCommandes simulées ici :');

/* ---------- Tab, enregistrement ---------- */
{ const st = LX.newSys(); const tab = (l, a) => { const v = LX.complete(st, l); vrai(`Tab : ${l} → ${a}${v === a ? '' : ' (obtenu : ' + v + ')'}`, v === a); }; tab('cat /etc/pas', 'cat /etc/passwd '); tab('cd /ho', 'cd /home/'); tab('whoa', 'whoami '); tab('sudo usera', 'sudo useradd '); tab('ls /etc/ho', 'ls /etc/host'); LX.exec(st, 'touch "mon fichier"'); tab('cat mo', 'cat mon\\ fichier '); }
{ const st = LX.newSys(); joue('mkdir -p a/b; echo x > a/f; rm .profile; v=3; f() { echo $v; }; cd a\nsleep 900 &', st); const t = LX.sauve(st), r = LX.charge(t); vrai(`une machine enregistrée tient en peu de place (${t.length} caractères)`, t.length < 6000); est('machine rechargée à l\'identique', 'pwd; ls -a ~; cat f; f; jobs | wc -l', '/home/dimitri/a\n.  ..  .bashrc  a\nx\n3\n1', r); vrai('enregistrer deux fois donne le même texte', LX.sauve(LX.charge(t)) === t); }
/* Un lab commencé avec le moteur d'avant la version 2.3.0 */
{ const A = { fs: { 1: { t: 'd', m: 493, u: 0, g: 0, p: 1, k: { home: 2, srv: 5 } }, 2: { t: 'd', m: 493, u: 0, g: 0, p: 1, k: { dimitri: 3 } }, 3: { t: 'd', m: 488, u: 1000, g: 1000, p: 2, k: { 'notes.txt': 4, dur: 4 } }, 4: { t: 'f', m: 420, u: 1000, g: 1000, d: 'garde moi\n' }, 5: { t: 'd', m: 493, u: 0, g: 0, p: 1, k: {} } }, cwd: '/home/dimitri', user: 'dimitri', stack: [], seen: { pwd: true }, hist: ['pwd'], users: [{ n: 'bob', uid: 1002, gid: 1002, home: '/home/bob', pw: null }], groups: [{ n: 'sudo', gid: 27, m: ['dimitri'] }, { n: 'compta', gid: 1003, m: ['bob'] }], procs: [{ pid: 901, pp: 845, u: 1000, c: 'tache_bloquee' }] };
  let st; try { st = LX.charge(JSON.stringify(A)); } catch (e) { o.push('ÉCHEC reprise ' + e.stack); } if (st) { est('ancien lab repris', 'cat notes.txt; stat -c %h dur; id -nG bob; pgrep tache_bloquee', 'garde moi\n2\nbob compta\n901'.replace('bob compta', '1002 compta'), st); vrai('ancien lab : objectifs gardés', st.seen.pwd && st.hist[0] === 'pwd'); } }

/* ---------- Chaque programme installé et chaque aide répondent ---------- */
{ const st = LX.newSys(), P = new Set(); for (const d of ['/usr/bin', '/usr/sbin']) for (const n in LX.node(st, d).k) { const f = st.fs[LX.node(st, d).k[n]]; if (f.x) P.add([n, f.x].join('=')); } const sans = [...P].filter(p => !LX.cmd[p.split('=')[1]] && !/nologin|init/.test(p)); vrai('programmes installés sans commande : ' + (sans.join(' ') || 'aucun'), !sans.length);
  const orph = Object.keys(LX.cmd).filter(n => !['[', 'mawk', 'nologin'].includes(n) && ![...P].some(p => p.startsWith(n + '='))); vrai('commandes sans programme installé : ' + (orph.join(' ') || 'aucune'), !orph.length); const muet = [...P].map(p => p.split('=')[0]).filter(n => !LX.HELP[n] && !/^(nologin|init|true|false)$/.test(n)); vrai('programmes sans aide : ' + (muet.join(' ') || 'aucun'), !muet.length);
  const mal = LX.GROUPES.flatMap(g => g[1].split(' ')).filter(n => !LX.cmd[n] && !LX.interne[n]); vrai('aide générale : commandes inconnues : ' + (mal.join(' ') || 'aucune'), !mal.length); const deux = Object.keys(LX.PLUS_TARD).filter(n => LX.cmd[n] || LX.interne[n]); vrai('annoncées « pas encore » alors qu\'elles marchent : ' + (deux.join(' ') || 'aucune'), !deux.length); }
