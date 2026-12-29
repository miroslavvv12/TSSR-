# Décisions

**23/12/2026, source unique.** On part de la version du 22/12 déjà construite, découpée en fichiers à des limites naturelles. Les anciens scripts de remplacement (`patchs*.py`, `new5.html`) ne servent plus.
- `source/ordre.txt` : ordre des fichiers de la page. `source/modules.json` : fichiers chargés à la demande.
- `source/donnees/` : QCM, questions ouvertes, fiches. La construction s'arrête si un champ, une source ou une réponse manque, ou si une question est en double.
- Les leçons désignent les QCM par leur numéro dans le thème : ajouter les nouvelles questions **à la fin** d'un thème, jamais au milieu.

**23/12/2026, questions en double.** 55 QCM, 6 questions ouvertes et 5 fiches différaient : on garde le texte de la version du 22/12 (corrigé et sourcé).

**23/12/2026, modules de `main`.** Styles `ws-` renommés `wd-` (ils entraient en conflit avec la page Windows Server). Les émojis de leurs textes deviennent les icônes de l'appli à l'affichage (`Traits`, dans `js/base/listes-fichiers.js`). Leurs erreurs vont dans « Mes erreurs », leurs pages dans la recherche.

**23/12/2026, simulateur Cisco.** `show ip nat statistics` et `clear ip nat translation *` ajoutés. Non simulés, donc non affichés : compteurs Hits, Misses et extended.

**23/12/2026, sauvegarde (`source/js/base/progression.js`).** Clés `tssr2-…`, numéro de format dans `tssr2-format`. Toute nouvelle clé passe par `PROG.nom()`.
- Changer le format = augmenter `FORMAT` et ajouter une fonction dans `ETAPES`. Une copie est faite avant ; si l'adaptation rate, rien n'est écrit et un écran l'explique.
- Aucune reprise des anciennes données `tssr-…` : elles ne sont ni lues ni effacées.

**23/12/2026, hors ligne (`source/js/hors-ligne/`).** `sw-appli.js` ne s'occupe que de `entrainement.html` ; `sw.js` ne s'occupe que du site de cours.
- `sw.js` est modifié sur trois points seulement : il ne liste plus les fichiers de l'appli, n'efface pas leur réserve, et demande toujours la page de l'appli à jour (sinon l'ancienne pouvait revenir après la mise à jour).
- Chaque fichier est vérifié par son empreinte SHA-256. Une version incomplète est refusée, l'ancienne reste.
- Une version téléchargée ne s'affiche qu'après un clic, refusé pendant un lab ou un examen.
- À chaque publication : augmenter `source/version.txt`, construire, tester.
- `outils/build_app.py` (site de cours) réécrit `sw.js` à l'ancienne façon : relancer `python outils/construire.py` après lui.

**23/12/2026, petits écrans.** Un téléphone affiche « Conçue pour PC ». Une fenêtre étroite ou un zoom à 200 % sur PC restent utilisables (accessibilité).

**23/12/2026, polices (choix de Dimitri).** On garde celles de Windows : Segoe UI pour le texte, Consolas pour les terminaux. Aucune police à télécharger ni à intégrer.

**23/12/2026, Atelier et terminal Cisco.** Chaque solution est rejouée dans le terminal simulé, puis soumise à « Vérifier ma réponse » : `test_atelier.js` (labs 1 à 10 et 15 à 18, séances), `test_exos.js` (labs 11 à 14), `test_cisco_commandes.js` (commandes hors labs).
- Corrigé grâce à ces tests : lab 8 sur un routeur 2911 (un 1941 n'a pas de G0/2), nom des routeurs ajouté à sa solution, solutions RIP et OSPF de la séance 2 écrites routeur par routeur.
- Terminal : `show arp` ne montre un voisin qu'après un échange ; `bandwidth` change la métrique OSPF et EIGRP ; `security passwords min-length` refuse un mot de passe trop court.
- Non simulé : compteurs de trafic (toujours 0), âge des entrées ARP, blocage de `login block-for` (la ligne est seulement gardée dans la configuration), effet d'une vitesse ou d'un duplex différents aux deux bouts.
- Réponses aux exercices : `tssr2-ecf-rep`. Textes collés, plus lourds : `tssr2-ecf-colle`, hors sauvegarde exportée.
- **Schéma des labs Cisco (23/12/2026)** : au-dessus du terminal, pas dans la colonne des consignes, où les textes seraient illisibles à 1366 de large. Il se cache, s'agrandit et montre l'état des ports. Un PC seul se dessine à côté de son switch pour laisser la place au terminal.

**23/12/2026, sécurité.** La construction ajoute une politique de sécurité (CSP) avec l'empreinte de chaque script. `blob:` y est autorisé pour la voix de Bip, qui tourne dans un Worker ; les seuls sites joignables sont ceux de cette voix. Retiré en 2.49.0 avec la voix : l'appli ne peut plus joindre aucun autre site. `--apercu` construit sans cette politique, pour un aperçu dans Claude, qui ajoute ses propres scripts.

**23/12/2026, vitesse.** Processeur ralenti 4 fois, médiane de 3 essais alternés. Commande Cisco : 56 ms avant, 40 après. Linux : 40 avant, 27 après. Accueil inchangé, vers 300 ms. Cause : deux mises en page forcées par commande. Ces mesures ne tournent pas sur GitHub, dont les machines varient trop.

**23/12/2026, copie dans un dossier.** Deux fichiers : `progression-tssr-derniere.txt` et un par jour de la semaine, donc 8 au plus, jamais d'effacement. Une progression vide n'est jamais écrite. Un dossier qui contient déjà une copie n'est pas écrasé sans demander. Le navigateur peut redemander l'accord à l'ouverture : l'appli affiche alors une petite barre.

**23/12/2026, séance du jour.** Les labs Cisco `dhcp` et `dep3` (DHCP sur un routeur, hors cours) ne sont plus proposés comme lab suivant. Le lab `natdyn` manquait dans la liste courte `LABT` : ajouté, et un test compare maintenant cette liste aux vrais labs.

**23/12/2026, changement de rubrique (2.1.1).** Dimitri le trouvait lent, et les mesures du chantier 1 ne le couvraient pas. Edge, processeur ralenti 4 fois : Atelier 230 ms avant, 51 après ; Mon bilan 158, puis 61 ; médiane 43, puis 32. Causes : le clavier envoyé dans un champ hors de l'écran, « Mon bilan » dessiné deux fois, 112 formats de date recréés, l'Atelier reconstruit à chaque visite, des règles `:has()` relues à chaque clic. Le contrôle GitHub « fichiers en ligne = source » échouait à cause des fins de ligne de `index.html` et des `__pycache__` : réglé dans `.gitattributes` et `.gitignore`.

**23/12/2026, design (chantier 2, lot 1).** Accent bleu : c'est la seule teinte qui ne se confond ni avec le vert (réussi), ni avec l'ambre, ni avec le rouge. L'information est en ardoise, pour ne pas ressembler à un lien. `light-dark()` donne les deux thèmes dans une seule table. Terminaux en Cascadia Mono, livrée avec Windows 11, sinon Consolas.
- Accueil : trois blocs seulement. L'objectif quotidien se règle dans Mon bilan ; les séries de jours ont disparu.
- Lab : le schéma en texte devient l'alternative au dessin, repliée. L'appareil et le mode de départ ne s'affichent que pour l'objectif en cours. Sur grand écran, l'Assistant a sa colonne.
- Commande refusée : la fiche proposée est d'abord celle dont la syntaxe correspond en entier (avant, `ip address` menait à la fiche DHCP). Sur un switch, `ip address` renvoie vers l'interface VLAN, plus vers un port.

**23/12/2026, maîtrise.** Règle du cahier : avec indice = Guidé ; sans aide = Autonome ; sans aide, sur un autre cas, à 7 jours d'écart = Confirmé. Une preuve est gardée à chaque lab Cisco terminé (`pr` : jour et aide utilisée). Linux et Windows Server ne notent pas encore l'aide : ils comptent pour Guidé. Limite : une compétence du titre est large (« Réseau IP » couvre 12 thèmes), deux labs faciles suffisent à la confirmer. À affiner par notion au chantier 3.

**23/12/2026, profil Chrome publié par erreur.** `outils/tests/chr9352` (profil vide d'un Chrome de test : ni mot de passe, ni cookie, seulement des chemins de ce PC) est en ligne depuis la 2.1.0. Cause : `cdp.py` rangeait par défaut ce profil à côté des tests. Il va maintenant dans le dossier temporaire, `.gitignore` l'exclut et la série `construction` refuse tout fichier de ce genre. Le retirer de `main` ne l'efface pas de l'historique.

**23/12/2026, labs en trois colonnes (demande de Dimitri).** `js/base/trois-colonnes.js` et `css/14-trois-colonnes.css`, faits pour servir à tous les labs. Remplace l'ancienne règle « appareil ouvert sous le plan ».
- Largeurs de départ : 22 % et 36 %. Minimums : 240, 300 et 320 pixels. En dessous de 884 pixels, les consignes deviennent une bande à gauche ; on peut les rouvrir par-dessus le schéma, jamais sur la CLI. Réglages dans `tssr2-lab-vue`, clé `c`.
- « Détacher » déplace le vrai panneau dans une autre fenêtre (`window.open`), au lieu d'en afficher une copie : rien à synchroniser. Fermer la fenêtre le remet à sa place. Le code du simulateur cherche donc ses éléments dans toutes les fenêtres (`q`, `qa`).
- Avec un second écran, le navigateur demande une fois l'autorisation de le voir ; la fenêtre s'y ouvre ensuite toute seule. Testé avec un second écran simulé seulement.
- Poser un appareil ne l'ouvre plus : sinon dix appareils posés feraient dix onglets.
- Un tableau du terminal (`show ip interface brief`) reste sur une ligne et défile, au lieu d'être coupé en deux.
- Cisco : le schéma se dessine en large ou en hauteur, selon ce qui l'affiche en plus grand (`tourne()` dans `5a-cisco-schema.js`). « Cacher » et « Agrandir » sont retirés : fermer la CLI fait la même chose. L'Assistant est sous le terminal, il suit la CLI quand on la détache.
- Linux n'a pas de réseau à dessiner : au centre, l'arborescence des dossiers. Elle ne montre que ce qui a été listé (`ls`, `tree`), créé ou copié, pour ne donner aucune réponse.
- Windows Server : Active Directory et le poste client au centre, PowerShell à droite. Une commande PowerShell met la fenêtre à jour aussitôt. PowerShell s'ouvre seul pour les missions qui le demandent.
- Largeurs communes à « Monter un réseau » et aux labs Cisco ; Linux et Windows Server ont les leurs. Le menu de l'appli se range dans tous les labs (« Afficher le menu » le remet).
- QCM : pas d'Assistant sous la question. « Indice », « Je ne sais pas » et la correction faisaient déjà la même chose. Celui de la barre du haut reste.
- Défi chrono : 10 points par adresse juste, sans bonus de série. Les anciens records restent affichés.
- Fiche proposée après une commande refusée : jamais celle d'un switch sur un routeur, ni l'inverse (`CLIB.match(commande, 'r' ou 'sw')`).
- « Idée à retenir » : le vrai mécanisme, avec au plus une image courte.
- Ctrl+R cherche dans l'historique partout. C'est vrai dans bash et PowerShell ; sur Cisco et dans l'invite de commandes Windows, c'est une aide de l'appli, et elle le dit.
- Coller plusieurs lignes : chacune est lancée, la dernière attend Entrée. Dans PowerShell, tout reste sur la ligne de saisie.
- Ctrl+C sur Cisco : abandonne la ligne et ramène en mode privilégié, mais ne contourne jamais un mot de passe demandé.
- « Annuler » dans un lab : n'existe sur aucun vrai système, et le message le rappelle. Tester ou afficher ne crée pas de pas. Une réussite n'est comptée qu'une fois.
- Dans un terminal, Ctrl+Z garde son vrai rôle (Cisco : fin de configuration). Pour annuler : les boutons, ou Ctrl+Z hors du terminal.
- Ctrl+W, Ctrl+T et Ctrl+N ne sont pas utilisables : le navigateur les garde pour lui.

**23/12/2026, second écran.** `js/app/07-second-ecran.js` (les messages entre fenêtres y sont décrits).
- Une seule seconde fenêtre. Chacune garde sa page, sa leçon et ses réglages d'affichage ; le thème, le style et la progression sont communs.
- Une leçon affichée dans la seconde fenêtre ouvre ses exercices dans la première : on garde la leçon sous les yeux.
- Progression : l'Atelier, les examens, la bibliothèque Cisco, NAT et Droits enregistraient tout ce qu'ils avaient en mémoire. Avec deux fenêtres, la dernière effaçait le travail de l'autre. `PROG.partage()` reprend aussitôt ce que l'autre enregistre. Limite : deux enregistrements au même instant, à quelques millièmes de seconde, ne sont pas départagés.
- Dans Claude, seul un vrai lien ouvre une fenêtre : elle s'y ouvre sans place choisie.
- L'appli ne rouvre pas la seconde fenêtre toute seule au démarrage : le navigateur bloque une fenêtre ouverte sans clic.

## Chantier 4, lot 1 : le moteur Linux (23/12/2026)

- Un seul objet, `LinuxSim`, réparti en cinq fichiers : système, bash, fichiers, texte, comptes. `/etc/passwd`, `/etc/shadow`, `/etc/group` et `/etc/sudoers` font foi : les modifier à la main a le même effet que les commandes.
- Une commande est une fonction, ou un générateur quand elle attend une réponse (mot de passe, `read`, nano). Le terminal reprend le générateur avec la réponse.
- Enregistrement : seulement ce qui diffère d'une machine neuve. Pendant une commande qui attend une réponse, c'est la session qui l'a lancée qui est enregistrée, jamais celle de root.
- `bash_vrai.py` joue les mêmes scripts dans le vrai bash et dans le simulateur. Tout nouveau comportement du shell s'ajoute à `bash_vrai.txt`.
- Une vraie commande pas encore simulée l'annonce, au lieu de « commande introuvable » (liste `PLUS_TARD`).
- Pas simulés dans bash : `select`, tableaux associatifs, `>(commande)`. Ils l'annoncent aussi. Une boucle s'arrête après 20 000 étapes.
- Mots de passe des comptes simulés affichés dans l'appli (`tssr`, `alice`) : ils n'existent que dans la simulation.
- nano : Ctrl+W ferme l'onglet du navigateur, la recherche est donc sur F6, une vraie touche de nano.

**23/12/2026, test de sécurité réparé.** Le test GitHub de la 2.3.0 a échoué alors qu'il passait sur le PC : il donnait un résultat différent selon la vitesse de la machine.
- Cause : l'import recharge la page, et la page de test se vidait avant la vérification. Chaque passe abîmait aussi les données de la suivante. `securite.py` part maintenant d'une progression propre à chaque passe et vérifie que les pièges sont bien là.
- Défauts trouvés et corrigés : des nombres et des dates enregistrés étaient affichés sans protection (entretien, bilan, carnet, examen blanc, dossier professionnel, dépannage, dérouler). Il fallait importer soi-même une sauvegarde piégée, et la politique de sécurité empêchait le code de s'exécuter.

## Chantier 4, lot 2 : une machine où tout est lié (23/12/2026)

- Quatre fichiers de plus dans `LinuxSim` : `1e` services et journaux, `1f` paquets et sites web, `1g` réseau, pare-feu et SSH, `1h` disques et tâches planifiées. Un service lit son vrai fichier de configuration au démarrage ; ses ports, ses processus et son journal en découlent.
- Un paquet non installé n'existe pas : la commande est « introuvable », comme en vrai, et l'Assistant dit quoi installer.
- Un petit monde fixe : passerelle et DNS 192.168.1.1, poste d'administration 192.168.1.20, `srv-sauve` 192.168.1.30. `srv-sauve` est une vraie deuxième machine simulée (fichiers, services, pare-feu). Les autres adresses ne répondent pas.
- Internet n'est jamais joint. Quelques noms sont imités, avec des adresses réservées à la documentation (203.0.113.0/24).
- Une seule horloge pour les deux machines. `sleep` et les attentes réseau la font avancer ; cron et les minuteries rattrapent une heure au plus, trois passages au plus par tâche.
- Un disque introuvable dans `/etc/fstab` ouvre un shell root pour réparer. Une vraie Debian dont root est verrouillé refuserait ce shell : l'appli le dit.
- Annoncés comme non simulés : PHP, iptables, tunnels SSH, ensembles nommés de nft, réduction d'un volume LVM, formats autres qu'ext4, `logrotate`. (`vim` est venu au lot 4 ; MariaDB, Samba, DNS et DHCP au lot 5.)
- Les messages sont écrits d'après le comportement connu de Debian 12. Ils n'ont pas été comparés ligne à ligne à une vraie machine, sauf pour bash (`bash_vrai.py`).
- Vitesse, mesurée en alternance avec la 2.3.0 : ouverture identique, moins de 1 ms de plus par commande.

## Chantier 4, lot 3 : les labs complets (23/12/2026)

- Trois niveaux d'aide dans ces labs (question, méthode, commande), comme le demande le cahier des charges. L'ancienne règle de `CLAUDE.md` en prévoyait deux : elle reste vraie pour les labs plus anciens.
- Aide notée par passage : la question ou la méthode compte comme aide, la commande et « Voir toutes les solutions » aussi. Un passage avec aide donne Guidé, sans aide Autonome. Un lab réussi avant cette version : aide inconnue, donc Guidé.
- Une variante est le même travail avec d'autres valeurs. Elle compte comme un cas différent : réussie sans aide au moins 7 jours après, elle donne Confirmé. Ni indice, ni explication des erreurs ; demander les solutions la fait compter comme aidée.
- La vérification regarde l'état de la machine (port ouvert, droit réel d'un compte, montage après redémarrage), jamais la commande tapée. Pour « après un redémarrage », le contrôle redémarre une copie.
- Site du lab 7 dans `/var/www` : la configuration Debian d'Apache interdit les autres dossiers.
- Durées des labs : estimées, pas mesurées.
- Sources : pages de manuel Debian 12 et documentation d'Apache, lues le 23/12/2026. nginx.org et wiki.debian.org n'ont pas pu être consultés.
- `seq` au-delà de 2 millions de lignes s'arrête en l'annonçant, sans rien afficher. Avant, il donnait un faux résultat.

## Chantier 4, lot 4 : vim et l'exploitation d'un serveur (23/12/2026)

- vim est simulé sans modèle tout fait : `1i-linux-vim.js` traite les touches, `3-linux-vim.js` dessine. Une Debian neuve n'a que `vi` (vim.tiny) : `vim` s'installe, comme en vrai.
- Le texte obtenu est comparé au vrai vim (celui de Git, version 9) par `vim_vrai.py` : 68 cas écrits et 1500 suites de touches tirées au hasard, toujours les mêmes. Avec d'autres tirages, environ 99,6 % d'accord. Les écarts restants sont des cas rares, surtout la place du curseur après `u`.
- Non simulés dans vim : fenêtres, macros, registres nommés, extensions, `:g`. Ctrl+W ferme l'onglet du navigateur et ne peut pas être rattrapé.
- Un texte collé en mode normal est inséré, pas pris pour des commandes : c'est aussi ce que fait un terminal récent.
- Six labs dans `2b-linux-labs-exploitation.js` : vim, script, tâches planifiées, sauvegarde, LVM, pare-feu. Numéros 12 à 17, à la suite, sans renuméroter les anciens.
- Le lab 12 exige vim : c'est ce qu'il enseigne. Les autres labs acceptent tout éditeur.
- Script : le contrôle le lance pour de bon sur une copie (services actifs, un service arrêté, sans argument). Tâches : une heure de cron est jouée sur une copie. Pare-feu : des connexions sont essayées depuis plusieurs adresses, puis après un redémarrage de la copie.
- Preuve « depuis une autre machine » (lab 17) : le moteur note d'où vient chaque essai de connexion (`st.seen['de:machine:adresse:port']`).
- Non simulés, dits dans les bilans : `shellcheck`, envoi de courrier par cron, RAID, XFS.
- Durées des labs : estimées, pas mesurées.

## Chantier 4, lot 5 : les services d'un serveur (23/12/2026)

- Quatre moteurs : `1j-linux-dns.js` (BIND 9.18), `1k-linux-dhcp.js` (ISC DHCP 4.4), `1l-linux-samba.js` (Samba 4.17), `1m-linux-mariadb.js` (MariaDB 10.11). Les messages viennent du code source officiel des mêmes versions, lu le 23/12/2026. Ils n'ont pas été comparés à de vrais serveurs : aucun n'est installé sur ce PC.
- Un service garde en mémoire ce qu'il a lu au démarrage ou au dernier rechargement. Modifier un fichier ne change donc rien tant qu'il n'est pas relu (Samba le relit seul après trois minutes, comme en vrai).
- DHCP : le lab se passe sur la deuxième carte, dans le même réseau que les postes. Aucun relais, aucun `ip helper-address`. Le serveur ISC est abandonné par son éditeur au profit de Kea : dit dans le bilan. Les postes redemandent une adresse au redémarrage du service (simplification, dite aussi).
- DNS : BIND accepte par défaut la copie complète d'une zone. Le lab le montre, puis l'interdit. Un nom en `.lan` obtenu d'un autre serveur est rejeté par DNSSEC, sauf avec `validate-except` ; ce rejet est imité pour les noms privés seulement, le reste de DNSSEC n'est pas simulé.
- Samba : deux portes séparées, les règles du partage puis les droits Linux. `force group` sans `+` fait entrer tout le monde dans le groupe : le lab le détecte.
- MariaDB : petit moteur SQL (tables, clés, jointures, regroupements, transactions simples, comptes et droits). Ce qui manque est annoncé au moment où on le tape.
- Les labs ne vérifient pas un mot de passe choisi par l'élève : ils demandent au moteur d'entrer « avec le bon mot de passe », sur une copie de la machine.
- Non simulés : zone secondaire, vues, DHCP pour IPv6, domaine Active Directory, imprimantes, sous-requêtes, vues et procédures SQL, réplication, journal binaire.
- Durées des labs : estimées, pas mesurées.

## Chantier 4, lot 6 : GLPI, sécurité et pannes (23/12/2026)

- Quatre moteurs : `1n-linux-glpi.js` (PHP et GLPI), `1o-linux-tls.js` (openssl, certificats), `1p-linux-fail2ban.js`, `1q-linux-journaux.js` (truncate, logrotate, journal qui grossit). Messages tirés des documentations et du code source officiels, lus le 23/12/2026. Pas comparés à de vrais serveurs.
- GLPI 11.0.14 et non 12 : la version 12 demande PHP 8.3, Debian 12 fournit PHP 8.2.
- GLPI : la page de connexion, les pages d'erreur et de maintenance, et la console (`bin/console`). Les écrans après connexion ne sont pas simulés : c'est dit dans l'appli. L'archive ne contient que les fichiers utiles, et la base 22 tables.
- PHP n'exécute que GLPI, `phpinfo()` et un `echo` simple. Le reste est annoncé comme non simulé.
- Certificats : clés RSA seulement, factices. Un certificat fabriqué ici ne vaut rien sur une vraie machine. Les sites d'Internet n'en ont pas.
- fail2ban : le réglage d'origine de Debian 12 appelle `iptables`, absent d'une installation minimale. L'adresse est alors comptée comme bloquée sans l'être. Le lab 25 le fait découvrir, et demande `banaction = nftables-multiport`. Seule la prison `sshd` lit vraiment son journal ; `fail2ban-regex` n'est pas simulé.
- Les robots qui essaient des mots de passe sont joués par le simulateur : une tentative à chaque commande tapée. Aucun outil d'attaque n'est montré ni simulé.
- Disque plein : un fichier effacé mais encore ouvert garde sa place, comme en vrai. Une copie, une redirection ou un démarrage de MariaDB échouent quand il n'y a plus de place.
- Labs dans `2d-linux-labs-securite.js` (23 à 26) et `2e-linux-labs-pannes.js` (27 à 30). Les pannes rejoignent le groupe « Dépanner ». Le bac à sable passe au numéro 31.
- Les pannes ne disent pas la cause : l'énoncé donne le symptôme, comme un utilisateur au téléphone.
- Non simulés : `.htaccess`, ECDSA, commande `iptables`, `lsof`, `truncate` pour agrandir un fichier.
- Durées des labs : estimées, pas mesurées.

## Chantier 5, lot 1 : PowerShell (23/12/2026)

- La référence est le vrai Windows PowerShell 5.1 en français du PC : `ps_vrai.py` joue les mêmes scripts des deux côtés et compare l'écran, mot pour mot. La version anglaise n'est pas imitée.
- Les commandes Active Directory n'ont **pas** pu être comparées : ce PC n'a pas de domaine. Elles suivent la documentation Microsoft Learn. Points supposés : leurs erreurs sont attrapées par `try/catch` sans `-ErrorAction Stop`, et `-ErrorAction SilentlyContinue` ne cache pas « identité introuvable ».
- Le serveur simulé est en stratégie d'exécution Restricted dans le lab `psscript`, pour faire rencontrer le refus. Le réglage d'origine de Windows Server est RemoteSigned : c'est dit dans le lab.
- Un script d'élève est jugé sur son résultat : il est joué sur une copie du serveur, avec des valeurs qu'il n'a pas vues. Toute solution correcte passe, un nom écrit en dur échoue.
- Une boucle sans fin est coupée : la correction prend alors moins d'une seconde dans les cas essayés, et l'objectif est refusé.
- `powershell -File` et `-Command` sont simulés (utiles pour les tâches planifiées). Une console ouverte dans la console ne l'est pas.
- L'éditeur enregistre en UTF-8 avec BOM : sans cette marque, PowerShell 5.1 abîme les accents. Il est propre à l'appli : ce n'est ni le Bloc-notes ni PowerShell ISE.
- Les trois moteurs Windows (`WsAD`, `WINSIM`, `WINSIM_EXT`) existent encore séparément : la fusion se fait dans les lots 2 à 6.
- Durées des labs : estimées, pas mesurées.

## Chantier 5, lot 2 : DNS, DHCP, jonction (24/12/2026)

- Un seul état pour le réseau : `A.net`, tenu par `WsNet` (`1a-windows-reseau.js`). Les fenêtres et PowerShell appellent les mêmes fonctions ; chaque action à la souris affiche la commande équivalente.
- Réseau simulé : 192.168.10.0/24, SRV-DC1 en .10, passerelle en .254, un poste en .50. Un seul serveur, un seul poste.
- Le poste a sa propre console, ouverte avec son administrateur local. Les commandes du serveur n'y existent pas, comme sur un poste sans outils d'administration.
- Pas comparé à un vrai serveur : ce PC n'a ni les modules DnsServer et DhcpServer, ni domaine. Les réponses suivent la documentation Microsoft Learn lue le 23/12/2026 ; la forme exacte de certains messages et tableaux est supposée. C'est dit dans la page.
- Les labs réseau se font à la souris ou en PowerShell, au choix. On juge l'état : le bail reçu, le nom trouvé, la session ouverte.
- Le DHCP est réglé sur le serveur, dans le même réseau que le poste. Ni relais ni `ip helper-address`.
- Sécurité dans les labs : autorisation du serveur DHCP, mises à jour DNS sécurisées, `ms-DS-MachineAccountQuota` à 0.
- `Set-ADDomain` et l'éditeur d'attributs du domaine ne gèrent que cet attribut.
- Une adresse de site Internet donnée par le DNS simulé est inventée (203.0.113.x, réservé aux exemples).
- Non simulés : IPv6, NetBIOS, fichier hosts, basculement DHCP, cache des réponses négatives, horloge du poste, jonction hors connexion.
- Durées des labs : estimées, pas mesurées.

## Chantier 5, lot 3 : partages et droits (24/12/2026)

- Les droits ne sont pas recopiés de dossier en dossier : `WsDr` (`2d-windows-droits.js`) garde les lignes posées et calcule les lignes héritées à la lecture. Seule exception : un fichier déplacé garde ses anciennes lignes, jusqu'au prochain changement de droits au-dessus de lui.
- Ordre de lecture : refus posé, autorisation posée, refus hérité, autorisation héritée. Par le réseau, partage et NTFS sont calculés à part, puis le plus strict gagne. Sources : Microsoft Learn, lues le 24/12/2026.
- La règle du fichier déplacé vient d'un article écrit pour Windows XP et Server 2003. C'est dit dans le bilan du lab.
- Les groupes d'une personne sont fixés à l'ouverture de sa session sur le poste. « Accès effectif », lui, prend les groupes du moment, et le dit.
- La personne connectée a sa propre console, avec ses droits. Le poste n'a pas de partage à lui.
- Chaque geste des fenêtres affiche sa commande. `droits_page.py` rejoue cette commande sur une copie de l'état d'avant et exige le même résultat.
- Ce qu'une personne a réussi à ouvrir est noté par le poste (`WsDr.vuPar`) : les labs demandent une preuve, pas seulement un réglage.
- Noms des groupes : `GG_` (global) et `DL_` (domaine local), comme dans la mission AGDLP.
- L'énumération basée sur l'accès se règle dans les propriétés du partage. Sur un vrai serveur, elle est dans le Gestionnaire de serveur : l'indice le dit.
- Pas comparé à un vrai Windows : les textes de `net use` et `net share`, les tableaux du module SmbShare, les erreurs de partage et celles de `Set-Acl`. Ils suivent la documentation ou sont supposés.
- Non simulés : audit, quotas, clichés instantanés, fichiers hors connexion, DFS.
- Durées des labs : estimées, pas mesurées.

## 24/12/2026, chantier 5, lot 4 (stratégies de groupe)

- Une GPO est un objet de `WsGpo` (`2e-windows-gpo.js`). Ses liens sont portés par le domaine et les OU, comme dans un vrai annuaire. `resultat()` calcule ce qu'un compte reçoit ; le poste garde ce qu'il a vraiment appliqué (`cli.gp`), jusqu'au prochain `gpupdate`, démarrage ou ouverture de session.
- Règles suivies, lues sur Microsoft Learn le 24/12/2026 : ordre d'application, « Appliqué », blocage, filtrage, lecture par l'ordinateur (MS16-072), préférences qui restent, mots de passe du domaine à la racine seulement.
- Les règles de mots de passe de l'annuaire viennent maintenant de Default Domain Policy. Son seuil de verrouillage est à 5, comme avant dans le simulateur. Sur un domaine neuf il vaut 0 : c'est dit dans le bilan du lab `wsgpopanne`.
- L'éditeur ne montre que les paramètres dont le simulateur montre l'effet. Une valeur de registre inconnue posée en PowerShell est gardée, et un conseil le dit.
- Les lecteurs mappés, les règles de comptes et le refus d'appliquer n'ont pas de commande : la fenêtre le dit au lieu d'en inventer une. Pour tous les autres gestes, `gpo_page.py` rejoue la commande affichée et exige le même résultat.
- Une GPO se voit à l'ouverture de session dès la première fois. Un vrai poste peut en demander deux (ouverture rapide) : c'est dit dans le bilan du lab `wsgpo`.
- Phrases de `gpupdate`, de `gpresult` et des accès bloqués : celles d'un vrai Windows 11 en français. Pas comparé à un vrai domaine : la mise en page de `gpresult`, les noms des Modèles d'administration, les erreurs du module GroupPolicy.
- Non simulés : actualisation automatique, sites, GPO locales, bouclage, filtres WMI, GPO Starter, stratégies de mot de passe affinées, historique des mots de passe. C'est dit en bas de la rubrique.
- Les anciennes fenêtres sur les GPO (S5, S7, module Droits) restent en place : le rangement est au lot 6.

## 24/12/2026, chantier 5, lot 5, partie A (exploitation)

- Le lot 5 est coupé en deux : journaux, tâches et sauvegarde d'abord, WSUS et Hyper-V ensuite. Chaque partie s'essaie seule.
- Le serveur a une horloge à lui (`A.dec`, lue par `WsAD.now()`). « Avancer d'une heure » et « Passer la nuit » sont annoncés « Aide de l'appli ». La nuit ferme la session de l'administrateur : une tâche réglée sur « si l'utilisateur est connecté » ne part donc pas. Dans un lab, cette horloge s'arrête quand on quitte le lab.
- Un geste est noté dans les journaux là où il est fait dans l'annuaire (`WsAD.op`), donc de la même façon à la souris et en PowerShell. La création de la société de départ n'est pas notée.
- Textes des événements : ceux de Windows 11 en français. Certains champs manquent, et c'est dit en bas de la rubrique. Un échec de session (4625) est noté sur la machine visée, un verrouillage (4740) sur le contrôleur de domaine.
- Une tâche ne fait tourner que PowerShell et wbadmin. Pour un autre programme, le simulateur dit qu'il n'a rien lancé.
- La fenêtre des tâches et celle de la sauvegarde ont un seul formulaire, à la place des onglets et des assistants de Windows.
- La sauvegarde va seulement sur E:, garde six versions et dure trois minutes à l'horloge du labo. Un fichier récupéré garde le numéro de sa version (`rv`) : un simple copier-coller ne valide pas le test de restauration.
- Pas comparé à un vrai serveur : les textes de `wbadmin`, le module WindowsServerBackup, `Backup-GPO`, `Restore-GPO` et la corbeille Active Directory. Ils suivent la documentation. Les objets du module ScheduledTasks sont comparés au vrai PowerShell du PC, sans rien y enregistrer.
- Le lab d'enquête reste défensif : garder les preuves, isoler, désactiver, chercher ce qui permettrait de revenir. La tâche posée par l'intrus n'agit que sur l'annuaire simulé.
- Non simulés : sauvegarde vers le réseau, restauration de l'état du système (mode DSRM), abonnements d'événements, déclencheur sur événement.

## 24/12/2026, chantier 5, lot 5, partie B (WSUS et Hyper-V)

- WSUS est enseigné, bien que Microsoft ne le développe plus : il reste pris en charge, présent dans Windows Server 2025 et demandé dans le cahier des charges. Le bilan du lab `wswsus` le dit.
- WSUS et Hyper-V tournent sur SRV-DC1, le seul serveur du labo. En vrai, ils vont sur des serveurs dédiés : c'est dit dans les bilans et en bas de la rubrique.
- Numéros KB et versions : ceux de Microsoft, lus le 24/12/2026. Le catalogue s'arrête aux mises à jour mensuelles de septembre à décembre 2026.
- « Approuvée après l'essai » se juge à l'approbation : elle garde le nombre de postes qui avaient déjà installé la mise à jour (`dj`). Approuver pour tout le monde trop tôt se corrige : on retire, puis on approuve de nouveau.
- Un poste mal rangé, dans Computers, ne reçoit pas la GPO et n'apparaît jamais dans WSUS : c'est le piège du lab `wswsus`.
- L'écran d'une machine virtuelle est un formulaire. Les gestes faits dedans n'ont pas de commande Hyper-V : l'appli le dit au lieu d'en inventer une.
- Un disque virtuel est un fichier du serveur. Un point de contrôle fige le disque et ouvre un `.avhdx`. Supprimer un point fusionne. Effacer un `.avhdx` à la main casse la machine, comme en vrai.
- Le lab `wshyperv` refuse la solution qui désactive le démarrage sécurisé : changer de modèle suffit, et la protection reste.
- Gestock, Paie Simple et Planéo sont des logiciels imaginaires. Aucune vraie mise à jour n'est accusée de casser quelque chose.
- Le serveur redémarre maintenant pour de bon (`Restart-Computer`, ou le bouton après un rôle qui le demande).
- Pas comparé à un vrai serveur : modules UpdateServices et Hyper-V, `wsusutil`, noms français des fenêtres. Ils suivent la documentation.
- Non simulés : HTTPS et serveurs WSUS en cascade, rapports, mises à jour hors calendrier, mémoire dynamique, réplication, migration, VLAN, virtualisation imbriquée.

## 24/12/2026, chantier 5, lot 6 (pannes et doublons)

- Dans `wsmatin`, la panne DHCP change d'une version à l'autre : étendue inactive, étendue pleine, serveur non autorisé. Les indices suivent la panne. Une réparation faite à la main sur le poste est refusée : tous les postes sont touchés.
- `wssession` juge chaque ticket par une session vraiment ouverte après 9 h, pas par un réglage. Changer un mot de passe qui n'était pas en cause est accepté s'il n'empêche rien, mais le retour le signale tant que la session n'est pas ouverte.
- `wscoupure` : le Spouleur est désactivé exprès, sur le conseil de Microsoft pour un contrôleur de domaine. Le relancer est une erreur.
- Services : au redémarrage, seuls les services « Automatique » repartent. Un service « Désactivé » refuse de démarrer. Avant ce lot, un service « Manuel » restait en marche après un redémarrage, et un service désactivé démarrait quand même.
- Date de fin d'un compte : la fenêtre donne le dernier jour, l'annuaire garde le lendemain à 0 h (Microsoft Learn, « Account Expiration »). Avant ce lot, la commande affichée par la fenêtre faisait perdre un jour.
- Le compte d'un ordinateur s'active et se désactive maintenant par le clic droit. L'indice à la souris du lab `wsenquete` le demandait, et c'était impossible.
- Un fichier lu par le réseau est noté comme ouvert par la personne (`WsDr.vuPar`), pas seulement le dossier.
- Non simulés : mot de passe d'ordinateur désynchronisé, `Set-DnsServerResourceRecord`, début différé et récupération d'un service.

## 24/12/2026, chantier 3, lot 1 (référentiel de compétences)

- Deux mots : une **compétence** est une des 10 du titre, un **savoir-faire** est une des 81 parties découpées par l'appli. Ce découpage n'est pas officiel, et la page le dit.
- Le niveau se calcule par savoir-faire. Avant, un seul lab sans aide mettait « Serveurs Windows et Linux » entier à « Autonome ». Une compétence du titre affiche maintenant « x sur n » savoir-faire en autonomie.
- « Notions » demande 70 % de réponses justes (50 % avant), sur 5 questions, ou toutes s'il y en a 3 ou 4.
- Chaque genre d'activité a un plafond : question et leçon « Notions » ; dépannage à choix, mise en situation, NAT, VM « Guidé » ; seuls les labs où l'on fait tout soi-même vont plus haut.
- Une preuve sans aide notée compte comme « Guidé » : on n'invente pas une réussite sans aide.
- La fiche d'une panne ne nomme pas ses savoir-faire, et « Mes compétences » ne la propose sous le nom de sa cause que s'il ne reste rien d'autre : ce serait donner la réponse.
- Les listes `c` (`LABT`) et `comp` (labs) sont supprimées : `source/donnees/competences.json` est la seule déclaration.
- « Mes compétences » ne propose que des activités qui peuvent vraiment faire monter d'un niveau (`portee()`, table `GLU`). Un genre dont l'aide n'est pas notée ne va pas au-dessus de « Guidé ».

## 24/12/2026, chantier 3, lot 2 (journal de preuves)

- Un seul journal, `S.pr`, dans la progression existante : pas de nouvelle clé ni de nouveau format. Cisco, Linux et Windows Server gardent leurs preuves avec le lab. La table `GLU` du lot 1 disparaît : tous les genres notent l'aide.
- Pour chaque version et chaque aide, on garde la première et la dernière réussite. Avant, seules les 10 dernières restaient : une preuve ancienne, donc « Confirmé », pouvait se perdre.
- Une réussite d'avant le journal reste « Guidé » : on ne sait pas si une aide a servi, et rouvrir l'exercice n'ajoute rien.
- **Aide le même jour** : si une aide d'un exercice a été ouverte dans la journée, le refaire « sans aide » s'arrête à « Guidé ». Sinon, recopier la réponse lue cinq minutes plus tôt donnait « Autonome ». Une autre version du lab n'est pas concernée.
- **À vérifier** : 30 jours sans preuve du même niveau, 90 pour « Confirmé ». Choix de l'appli, pas une règle officielle. Le niveau n'est jamais baissé.
- Exercices tirés au hasard : une série juste d'affilée fait une preuve (3 calculs, 3 exercices de droits, 10 ports, 5 pannes ou trajets), et deux séries sont deux cas. Sous-réseaux « Facile » : « Guidé » au plus.
- Dépannage : une preuve seulement à 60 points ou plus. En dessous, l'appli dit elle-même de le refaire.
- Examen blanc : l'appli ne vérifie que la qualification, la priorité et l'escalade des tickets. Ils ne prouvent donc que « traiter un ticket », si 75 % de ces points y sont. La partie Packet Tracer prouve « Guidé » au plus, à 90 %, car le corrigé est déjà affiché.
- Atelier : une étape cochée à la main, sans vérification, laisse l'aide inconnue, donc « Guidé ».
- Défaut ancien corrigé : en rouvrant un exercice de « Monter un réseau », les objectifs déjà atteints ne s'affichaient plus avant la première action.
- Le test de sauvegarde Windows échouait après 21 h, parce que la sauvegarde de 21 h était déjà passée : il utilise maintenant 3 h.

## 24/12/2026, chantier 3, lot 3 (ce qui bloque)

- Un blocage est un **fait** : la réponse d'un objectif a été ouverte, un test échoue alors qu'un objectif a été sauté (un suivant est déjà atteint), une réponse est ratée à un examen ou à un dépannage. Un indice ou une méthode ne suffit pas.
- La cause est le savoir-faire de cet objectif (`objectifs` dans `competences.json`). On remonte à un prérequis seulement s'il a lui-même un blocage actif, ou moins de 70 % aux questions. « Jamais pratiqué » n'est pas une preuve : sinon, l'appli renverrait toujours un débutant au modèle OSI.
- Un objectif « résultat » (« PC1 joint PC2 ») n'a pas de savoir-faire à lui : il renvoie au premier objectif non atteint.
- Rien ne s'affiche si la cause est le sujet même du lab : on y est déjà. Le blocage est noté quand même.
- **Panne** : la cause n'est nommée qu'une fois la panne réparée. Avant, seul « trouver une cause avec une méthode » est noté.
- Un blocage tombe avec une réussite sans aide du même savoir-faire ou du même exercice, quand l'objectif sauté est fait sans ouvrir la réponse, ou après 30 jours.
- La pratique proposée n'est jamais une panne ni un exercice à éviter.
- Examen blanc, partie réseau : une ligne du barème sous la moitié de ses points compte. Ce qui n'a pas été collé ne compte pas : l'appli n'en sait rien. Les lignes « Tests » et « Panne cachée » dépendent de tout le reste : on ne devine pas.
- Non fait : un ping qui échoue dans Linux ou Windows Server ne déclenche rien (la phrase « À corriger » de l'objectif le fait déjà) ; les commandes en situation, le NAT pas à pas, les leçons et les labs sur VM ne notent pas de blocage.

## 25/12/2026, chantier 3, lot 4 (séance du jour)

- La séance garde « Mon parcours » comme fil. Avant la leçon, elle reprend au plus deux savoir-faire (un seul en 1 h ou 30 min), dans cet ordre : ce qui bloque, ce qui est à vérifier, ce qui peut passer « Confirmé », ce qui a été réussi avec de l'aide il y a 3 jours ou plus.
- Entre deux blocages, celui dont dépend la prochaine leçon passe devant. Si la leçon du jour porte elle-même sur ce qui bloque, elle suffit : pas de reprise en double.
- Un savoir-faire pratiqué aujourd'hui n'est pas reproposé le jour même : c'est à distance dans le temps qu'il se confirme.
- **Une séance sur deux au pire** : si la reprise n'a pas laissé de place à la leçon ou à sa pratique, la séance suivante commence par elle. Sans cette règle, un élève simulé qui bloque souvent, à 1 h par jour, n'avançait plus.
- La séance est calculée une fois par jour et ne bouge plus. Un blocage de la journée compte le lendemain, ou avec « Continuer avec la suite ».
- Parcours fini : la séance propose les savoir-faire jamais pratiqués dont les prérequis sont là. L'ancien choix par thème, en partie au hasard, est retiré.
- `net:dhcp`, `net:pme` et `dep:dhcp-relais` (DHCP sur un routeur) restent dans les leçons, marqués « Hors cours, facultatif », mais ne sont plus proposés par la séance ni exigés pour finir une étape. Les réécrire avec un serveur reste à trancher.
- Durées, 3 jours et 65 % du temps au plus pour les reprises : choix de l'appli, pas des règles officielles.
- Le test `pages` ne compare plus le nombre de tâches du défi du jour : il change avec la date.

## 25/12/2026, chantier 3, lot 5 (test de positionnement)

- Facultatif : un lien sur l'accueil tant qu'aucune leçon n'est validée, une ligne dans « Mon parcours » ensuite. On choisit les étapes qu'on pense connaître, on peut s'arrêter et reprendre.
- Une leçon est validée à 4 réponses justes, avant 2 fausses (5 questions au plus, les plus difficiles d'abord). En devinant tout, elle passe 1 à 2 fois sur 100. « Je ne sais pas » compte comme une erreur et évite de deviner.
- Elle prouve « Notions », jamais plus : un QCM ne montre pas qu'on sait faire. Ses exercices de mémoire (cartes, questions ouvertes) tombent. Une pratique réussie sans aide par savoir-faire suffit pour la terminer, au lieu de toutes.
- Quand toutes les leçons d'une étape sont validées ainsi, son test final l'est aussi : il pose les mêmes questions. Sa mission reste à faire.
- Une erreur ne note rien : ni carnet, ni révision, ni blocage. Ce n'est pas une notion oubliée, elle n'a pas encore été apprise. Les corrections sont montrées à la fin.
- Une leçon ratée peut être retestée 7 jours plus tard. Une leçon validée peut être remise à faire (« La refaire quand même »).
- La séance du jour est refaite dès la fin du test. Elle garde l'ordre du parcours : une étape validée plus loin attend son tour.
- Les seuils (4 sur 5, 7 jours) sont des choix de l'appli.
- Le test `test_virtu.js` échouait entre 1 h et 8 h du matin : « Passer la nuit » s'arrête à 8 h le jour même. L'appli est juste, le test part maintenant toujours d'une nuit entière.

## 25/12/2026, chantier 6, constat de départ

Mesure faite dans la 2.20.0 : chaque commande tapée seule, dans son mode, sur deux routeurs, deux switchs et un PC reliés. « Comprise » = pas refusée par l'analyse ; cela ne dit pas que la sortie est exacte.

| Contexte | Comprises |
|---|---|
| Routeur, mode privilégié | 36 sur 79 |
| Routeur, configuration globale | 32 sur 81 |
| Routeur, interface | 16 sur 41 |
| Switch, mode privilégié | 15 sur 37 |
| Switch, configuration globale | 10 sur 30 |
| Switch, port | 20 sur 35 |
| PC | 13 sur 21 |

- La liste contient des commandes au-dessus du niveau TSSR (VRF, pare-feu par zones, qualité de service). Elles ne seront pas simulées : la page du lot 1 le dira.
- Quand une ligne `interface …` est refusée, les lignes suivantes s'appliquent à l'interface d'avant. Au clavier c'est le comportement normal ; en collant une configuration entière, c'est un piège. Le lecteur du lot 1 doit l'éviter.
- Le simulateur calcule en IPv4 seulement (adresses sur 32 bits). IPv6 demande un second calcul à côté, d'où un lot à part.

## 25/12/2026, chantier 6, lot 1 : la base (2.21.0)

**Le simulateur**
- Même mesure, après : routeur en mode privilégié 58 sur 79 (avant 36), configuration globale 44 sur 81 (32), interface 23 sur 41 (16) ; switch en mode privilégié 25 sur 37 (15), configuration globale 11 sur 30 (10), port 21 sur 35 (20) ; PC 21 sur 21 (13). Le reste est prévu aux lots 4 à 7, ou annoncé comme non simulé.
- Trois réponses possibles à une commande : elle marche ; elle est acceptée, gardée dans la configuration, mais sans effet (`SANS`) ; c'est une vraie commande que le simulateur ne fait pas (`VRAI`, `VRAI_PC`). Seule une commande inconnue reçoit « % Invalid input ».
- Les affichages ont été comparés aux exemples de la documentation Cisco, lue le 25/12/2026 : IP Routing Protocol-Independent (page `iri-cr-s1`, 23/07/2014), OSPF (`ospf-s1`, 08/10/2014), EIGRP (`ire-s1`, 15/12/2019), CDP (`cdp-cr-a1`, 28/09/2011), HSRP (`fhp-s1`, 18/08/2014), RIP (`irr-cr-rip`), adressage et DHCP (`ipaddr-r1`), LAN Switching (`lsw-s1`, `lsw-s2`), Catalyst 2960 15.0(2)SE (`cli2`). Comparé à la documentation, pas à un vrai routeur : il peut rester des écarts d'espaces ou de lignes.
- Les VLAN survivent à un redémarrage sans sauvegarde, comme en vrai (fichier `vlan.dat`).
- Un prochain saut égal à l'adresse du routeur lui-même est refusé, comme sur IOS. Une panne de l'Atelier reposait dessus : elle a été changée.
- `d.plus` garde les réglages ajoutés dans ce lot. Il n'est enregistré que s'il contient quelque chose : les réseaux déjà enregistrés restent lisibles.

**Un seul lecteur de configuration** (`js/base/lecture-config.js`)
- L'Atelier, le module NAT et les examens blancs l'utilisent. Un défaut corrigé : « Réponse de … : Impossible de joindre l'hôte » comptait comme un ping réussi.
- `CiscoSim.charge()` rejoue une configuration entière. Si l'en-tête d'un bloc est refusé, tout son bloc est sauté, pour ne pas régler l'interface d'avant. Les interfaces sans `shutdown` sont allumées, car un `show running-config` n'écrit jamais `no shutdown`. Le lot 2 s'en servira.

**Page « Ce qui est simulé »** (rubrique Mémo)
- Ses listes viennent du simulateur : elles ne peuvent pas être en retard sur lui. Seuls les écarts de comportement et les sources sont écrits à la main.

**DHCP : un serveur dans chaque réseau**
- Un serveur du simulateur n'a qu'une étendue : il y a donc un serveur DHCP par VLAN. En entreprise, un seul serveur relayé est plus courant ; l'exercice `relais` le dit.
- `relais` devient « Deux réseaux, un serveur DHCP dans chacun », `l-dhcp` « DHCP : un serveur de trop », `l-multi` garde le routage et le NAT sans relais. `coeur` passe en adresses fixes : son sujet est le routage dans un switch. Les identifiants ne changent pas, pour garder la progression.
- Un exercice commencé avant la 2.21.0 garde son réseau, mais ses objectifs ont changé : il faut le recommencer.
- Le dépannage `dhcp-relais` a une autre cause : le port du serveur est resté dans le VLAN 1. Les commandes à taper sur le relais sont remplacées par la mise du port du serveur dans le VLAN des postes.
- Ces exercices sont de nouveau proposés et comptés dans le parcours. Il ne reste dans `jamais` que `cisco:dhcp`, `cisco:dep3` et `atelier:l13`.
- La page `virtu_page.py` échouait entre 1 h 30 et 8 h du matin, pour la même raison que `test_virtu.js` : elle démarre maintenant toujours à 14 h.

## 25/12/2026, chantier 6, lot 2 : coller une vraie configuration (2.22.0)

- **Comment on juge** : le lab est résolu dans une copie, l'appareil choisi y est remplacé par la configuration collée, et on regarde quels objectifs tiennent. Un écart n'est « à corriger » que s'il empêche un objectif ; les autres sont « sans conséquence pour ce lab ». Une autre solution juste est donc acceptée.
- Deux exceptions : une adresse IP ou un masque différent du plan est toujours signalé ; une adresse déjà prise par un autre appareil du lab est toujours une erreur, car le simulateur ne reproduit pas ce conflit (prévu au lot 8).
- **Aide comptée** : voir des écarts = un indice ; ouvrir une correction = la réponse ; dans un dépannage, voir l'écart = la réponse, puisqu'il donne la cause. Une configuration juste ne compte rien. Comparer ne prouve aucun savoir-faire : l'appli ne sait pas qui a écrit le texte.
- **Le texte collé n'est jamais enregistré** : il peut contenir des mots de passe. Il reste en mémoire jusqu'à la fermeture de l'appli. Un mot de passe chiffré n'est jamais déchiffré : on dit qu'il n'est pas vérifié.
- Ce qu'une configuration ne montre pas est annoncé : clé RSA, sauvegarde, VLAN d'un switch (fichier `vlan.dat` ; on peut coller aussi `show vlan brief`), état des autres appareils.
- Les ports nommés autrement (`Fa0/0`, `Gi0/0/0`, `Gi1/0/1`) sont lus comme ceux du lab qui ont le même numéro. Les explications et les corrections reprennent les noms collés.
- Les solutions des labs Cisco étaient dans les tests seulement : elles sont maintenant dans l'appli (`5b-cisco-modeles.js`), et les tests s'en servent.
- Les objectifs OSPF des labs Cisco jugent maintenant la zone de l'interface, pas le texte de la ligne `network` : `ip ospf 1 area 0` et un autre masque générique conviennent.
- L'Atelier garde son bouton « Vérifier ma réponse » : il juge déjà un texte collé.

## 25/12/2026, chantier 6, lot 3 : inspecteur de paquets (2.23.0)

- **Une seule vérité** : le simulateur note ses décisions pendant qu'il transporte le paquet, l'inspecteur les raconte. Il ne peut pas dire autre chose que le ping.
- **Où** : l'onglet « Trajet » de « Monter un réseau » (il remplace l'ancienne liste) et le bouton « Suivre un paquet » des labs Cisco, qui reprend le dernier test tapé. Une réussite revient à la première étape, un échec reste ouvert là où il se produit.
- **Suivre un paquet ne valide aucun objectif** et ne remplit aucune table dans un lab Cisco : il faut toujours taper son ping.
- **Aide** : ce que lit et décide un appareil est un fait, visible librement, comme avec les commandes show. Dans un dépannage Cisco, la phrase qui explique l'échec se demande et compte comme un indice. Dans un défi chronométré, l'inspecteur ouvre en même temps que les indices. « Monter un réseau » disait déjà la cause d'un test raté : rien ne change.
- Ordre des décisions d'un routeur vérifié chez Cisco (document 6209) : vers l'extérieur, ACL d'entrée, routage, NAT, ACL de sortie ; vers l'intérieur, ACL d'entrée, NAT, routage. TTL et paquet jeté : RFC 1812. Table ARP : RFC 826. VLAN natif sans étiquette : guide du Catalyst 2960. Le TTL de départ (128, 255, 64) est la valeur habituelle, sans page officielle trouvée.
- Pas montré, et annoncé : la demande ARP comme paquet à part, DHCP, DNS, OSPF, EIGRP, spanning-tree, sommes de contrôle.
- **Défauts du simulateur trouvés et corrigés** : dans une boucle de switchs, `show mac address-table` montrait la même adresse sur deux ports, et l'enveloppe pouvait passer par un port bloqué ; une sous-interface (Gi0/0.10) n'avait pas la même adresse MAC que son interface ; un agrégat s'affiche maintenant `Po1` dans la table MAC.
- **Tests** : la série `moteurs` joue ses suites quatre à la fois (99 s au lieu de plus de 180). `deux_fenetres` attend maintenant que l'autre fenêtre soit prévenue : sur un PC très chargé, elle écrivait trop tôt et échouait parfois. Limite connue : deux fenêtres qui enregistrent la même chose au même instant, avant d'être prévenues l'une de l'autre, ne gardent que le dernier enregistrement.

## 25/12/2026, chantier 6, lot 4 : sécurité des switchs (2.24.0)

- **Défensif seulement** : le poste qui se fait passer pour la passerelle est posé par le lab. Aucune commande de l'appli ne permet de le faire, et copier l'appareil ne copie pas ce comportement.
- **Quatre labs** (`l-snoop`, `l-dai`, `l-bpdu`, `l-psec`), hors cours, avec leur source. Ce sont les premiers au format complet du cahier : la notion d'abord, puis pour chaque objectif une question, la méthode, la réponse. Les deux premières aides comptent comme un indice, la réponse compte plus.
- **Retour précis** : il s'affiche sous l'objectif en cours quand l'état du réseau montre une erreur connue. Il dit ce qui se passe, pourquoi, et la commande pour le voir. Il ne donne pas la commande qui corrige et ne compte pas comme une aide. Rien ne s'affiche si l'élève n'a encore rien fait.
- **Variante sans aide** : autres VLAN, adresses et prises, aucun indice. Demander les aides reste possible, et compte.
- **Vérification par l'état** : une liste ARP ou un port sûr pour la passerelle, « bpduguard » par prise ou par défaut, adresse MAC apprise ou écrite à la main conviennent.
- Le DHCP de ces labs vient d'un serveur du même VLAN : la règle « ni `ip dhcp pool` ni `ip helper-address` » tient. Son test accepte maintenant `ip dhcp snooping`.
- Un seul savoir-faire par lab (`secuswitch`) : sinon « Ce qui bloque » renvoyait du premier lab vers un lab plus difficile qui le demande déjà.
- Une question ARP jetée par un switch efface l'ancienne réponse de la table du poste. En vrai, elle y reste quelques minutes.
- **Sources Cisco lues le 25/12/2026** : guide du Catalyst 2960, 15.0(2)SE, chapitres DHCP (`swdhcp82`), Dynamic ARP Inspection (`swdynarp`, licence LAN Base), Optional Spanning-Tree Features (`swstpopt`), Port-Based Traffic Control (`swtrafc`) ; référence des commandes du 2960 (`cli1`, `cli2`) ; documents 69980 (ports err-disabled) et 72846 (sécurité de couche 2).
- **Pas vérifié mot à mot pour un 2960** : le texte des messages `%DHCP_SNOOPING-5-…`, `%SW_DAI-4-…`, `%PM-4-ERR_RECOVER`, `%SPANTREE-2-BLOCK_BPDUGUARD` (lu pour un autre modèle), la première ligne « (err-disabled) » de `show interfaces`, et l'effet de `spanning-tree bpduguard disable` face au réglage global. La page « Ce qui est simulé » le dit.

## 25/12/2026, chantier 6, lot 5 : administrer le réseau (2.25.0)

- **Quatre labs** (`l-ntp`, `l-syslog`, `l-snmp`, `l-tftp`), hors cours, avec leur source, au même format que ceux du lot 4. Un seul savoir-faire, `admreseau`, relié aux compétences 3 et 9 du titre.
- **Un serveur du plan rend ces services** : quatre cases dans sa fenêtre « Services », et un onglet par service qui reçoit quelque chose. C'est un serveur neutre, pas la copie d'un logiciel de supervision.
- **Vérification par l'état** : l'appli provoque un message, coupe un câble ou interroge un appareil depuis un autre poste, dans une copie du réseau. Dans cette copie, le lien vers l'agence est d'abord rétabli : couper le câble pour essayer n'annule plus un objectif.
- **SNMP** : le lab retire « public » et « private », puis passe en version 3 avec chiffrement, limitée au serveur. Rien ne permet d'écrire dans un appareil par SNMP.
- **TFTP** : deux façons justes de restaurer (fusion puis `no shutdown`, ou startup-config puis `reload`). Le lab demande une configuration identique à la sauvegarde.
- **ACL sur les switchs** : `access-list` est maintenant acceptée sur un 2960, pour protéger SNMP et l'accès à distance.
- **Messages d'interface** : une interface qui s'allume écrit `%LINK-3-UPDOWN`, une interface éteinte à la main `%LINK-5-CHANGED`. Avant, le simulateur écrivait `%LINK-5-CHANGED` dans les deux cas. Un câble coupé écrit maintenant un message sur l'appareil, dans tous les labs.
- **Comparer une vraie configuration** : les réglages d'heure, de journal et de SNMP sont comparés et expliqués. Les utilisateurs SNMP version 3 n'apparaissent pas dans `show running-config` : la fenêtre le dit.
- **Sources Cisco lues le 25/12/2026** : référence des commandes NTP (`bsm-cr-n1`), documents 116161 et 220303 (NTP), guide du Catalyst 2960, 15.0(2)SE, chapitres `swadmin`, `swlog`, `swsnmp`, `swiosfs` ; référence SNMP (`nm-snmp-cr-s1`, `-s5`), document 46741 (sauvegarde) ; RFC 1350 (TFTP).
- **Pas confirmé chez Cisco** : le texte des erreurs TFTP « (Timed out) » et « (No such file or directory) » ; la phrase exacte de `show ntp status` quand l'heure n'est pas synchronisée (vue sur le forum seulement) ; la règle d'heure d'été européenne écrite mot à mot (la syntaxe, elle, est confirmée).
- **Pas simulé** : le temps que prend une synchronisation, l'authentification NTP, `debug`, la copie du système. La page « Ce qui est simulé » le dit.

## 25/12/2026, chantier 6, lot 6 : IPv6 (2.26.0)

- **Un second calcul à côté de l'IPv4** (`4d-ipv6.js`, `CiscoSim.V6`). Rien n'est gardé en mémoire : adresses reçues, passerelles, routes et voisins sont recalculés à partir des réglages. Une adresse = 32 chiffres hexadécimaux.
- **Où l'IPv6 marche** : routeurs, PC et serveurs. Un switch transmet l'IPv6 sans avoir d'adresse (en vrai, un 2960 demande `sdm prefer dual-ipv4-and-ipv6` et un redémarrage). Pas d'IPv6 sur le switch de niveau 3, le pare-feu et l'Internet simulé. Pas d'ACL IPv6.
- **DHCPv6 dans la fenêtre « Services » d'un serveur** du même réseau, comme le DHCP de l'IPv4. Le routeur ne règle que l'annonce. `ipv6 dhcp pool` et le relais ne sont pas simulés.
- **La passerelle vient toujours de l'annonce du routeur**, jamais du DHCPv6. Le drapeau « managed » sans `no-autoconfig` donne deux adresses par poste : c'est une panne voulue du lab.
- **Quatre labs** (`l-v6`, `l-v6dhcp`, `l-v6rt`, `l-ospf6`), hors cours, avec leur source, au même format que ceux des lots 4 et 5. Nouveau savoir-faire `ipv6rout` (84 en tout). Six questions de plus (792).
- **OSPFv3** : le lab n'a aucune adresse IPv4 (l'identifiant est donc obligatoire) et contient un délai différent sur un lien. Tout communique quand même par le détour : l'élève doit compter ses voisins.
- **Outil Ping** : il propose les adresses IPv4 et IPv6. En IPv6, le résultat est expliqué, mais le trajet n'est pas montré pas à pas.
- **Comparer une vraie configuration** : les réglages IPv6 sont comparés et expliqués. Une correction qui touche plusieurs interfaces d'un routeur les prend maintenant une par une.
- **Sources lues le 25/12/2026** : Cisco, IPv6 Command Reference (`ipv6-i1`, `-i3`, `-i4`, `-i5`, `-m1`, `-s2`, `-s4`, `-s5`), documents 112100 (OSPFv3), 113328 (adresses lien-local), 213272 (attribution des adresses) ; RFC 2464, 4193, 4291, 4861, 4862, 5952, 6724, 9915 ; Microsoft, `ipconfig`, `ping` et `netsh interface ipv6`.
- **Pas confirmé chez Cisco** : la dernière ligne de `show ipv6 interface` avec un drapeau DHCPv6 ou des annonces coupées, `% Interface has to be specified for a link-local nexthop`, `%OSPFv3-4-NORTRID` (vu sur un forum), `% No valid route for destination`, la question de `clear ipv6 ospf process`, le détail de `show ipv6 ospf interface`, la forme du traceroute IPv6. Le tableau de `netsh interface ipv6 show addresses` est écrit de mémoire.
- **Pas simulé** : adresse temporaire de Windows, noms en IPv6 (AAAA), durées de vie, demande DHCPv6 d'un Windows sans annonce de routeur (aucune source officielle trouvée pour la décrire), authentification OSPFv3, IPv6 dans l'inspecteur de paquets. La page « Ce qui est simulé » le dit.
- **Relecture critique, trois défauts corrigés** : une adresse en double n'était visible que dans le message du plan (elle est maintenant marquée « Refusée » dans la fenêtre du poste) ; `netsh interface ipv6 add address "Ethernet"` sans adresse plantait (plus de 500 commandes coupées sont jouées à chaque test) ; une correction proposée par « Comparer une vraie configuration » employait `interface range`, refusé sur un routeur du simulateur.

## 28/12/2026, chantier 6, lot 7 : VPN (2.27.0)

- **Rien n'est vraiment chiffré** (`4e-vpn.js`, `CiscoSim.VPN`). Le simulateur compare les réglages des deux côtés comme le ferait la négociation, puis envoie un paquet porteur à travers le réseau : une ACL, un NAT ou une route absente l'arrête comme un autre. Les appareils du milieu ne voient que l'enveloppe.
- **Trois labs** : `l-vpn` (IKEv1 et crypto map), `l-vpntun` (IKEv2, interface Tunnel, OSPF ; le siège est déjà réglé, l'élève lit sa configuration et règle l'agence), `l-vpnpc` (WireGuard, un portable perdu à retirer). L'IKEv1 est abandonné depuis avril 2023 (RFC 9395), mais encore très présent : on l'apprend, et le lab le dit.
- **WireGuard pour l'accès distant**, plutôt que le client VPN de Cisco ou de Windows : libre, court à régler, documentation publique complète. L'onglet « VPN » d'un poste est redessiné. Comme le vrai, il ne dit pas pourquoi un échange échoue : c'est l'inspecteur de paquets, ou l'outil Ping, qui l'explique.
- **Lignes numérotées d'une ACL** (`5 deny …`, `no 5`) : ajoutées, car exclure le trafic du VPN d'un NAT déjà réglé en a besoin.
- **Nouveau savoir-faire** `vpn` (85 en tout) ; `parefeu` ne parle plus de VPN. Six questions (798) et une question ouverte (78).
- **Sources lues le 25/12/2026** : Cisco, chapitres `sec-key-exch-ipsec`, `sec-cfg-vpn-ipsec`, `sec-cfg-ikev2-flex`, `sec-ipsec-virt-tunnl` (15 M&T), documents 5409, 6209, 25885, 115782, 118361 ; RFC 7296 et 9395 ; WireGuard (page d'accueil, « Quick Start », protocole), pages de manuel `wg(8)` et `wg-quick(8)`.
- **Pas confirmé chez Cisco** : le mot-clé `esp-sha256-hmac`, la note « This new crypto map will remain disabled… », `%CRYPTO-6-ISAKMP_ON_OFF`, l'affichage de `show crypto map`, `show crypto session` et `show crypto ipsec transform-set`, l'alerte d'un profil IKEv2 incomplet. Les pages de l'ANSSI n'ont pas pu être lues : rien n'en est cité.
- **Pas simulé** : durées de vie, premier paquet perdu, IPsec à travers un NAT (UDP 4500), certificats, AES-GCM, taille des paquets (MTU), PersistentKeepalive. La page « Ce qui est simulé » le dit.
- **Relecture critique, défauts corrigés** : un serveur publié répondait même sans « ip nat inside » de son côté (défaut plus ancien que ce lot, dans tous les labs de NAT) ; annoncer l'adresse publique dans OSPF coupait le tunnel sans que le lab dise pourquoi ; « Comparer une vraie configuration » pouvait répondre « aucun écart » quand le modèle d'un lab ne se recomposait pas (un test vérifie maintenant chaque modèle).

## 28/12/2026, chantier 6, lot 8 : pannes combinées (2.28.0)

- **Une panne se voit, elle ne se dit pas.** L'inspecteur de paquets et le retour décrivent ce qui se passe et jusqu'où un poste arrive. Ils sont muets tant que rien n'a changé, et ne nomment la cause qu'au bilan, ticket par ticket.
- **Quatre labs** : `p-adr` (4 versions), `p-etage` (5), `p-sites` (5), `p-tout` (6). La version guidée est toujours la première ; « Faire la variante sans aide » en tire une autre. La même plainte peut avoir une autre cause.
- **Boucle** : le spanning-tree est calculé par segments. Sans lui, un VLAN qui tourne en rond ne transmet plus rien, et les switchs écrivent `MACFLAP`. Sur 1500 réseaux tirés au hasard, le nouvel arbre est le même que l'ancien.
- **VLAN natif différent** : les deux VLAN sont bloqués sur le lien, comme le dit Cisco (document 24063). Avant, l'appli faisait passer la trame d'un VLAN à l'autre : ce n'est vrai que sans spanning-tree.
- **Adresse en double** : le plus proche répond, toujours le même. En vrai, cela change d'un moment à l'autre.
- **Serveur DHCP** : champ « Dernière adresse » et liste des adresses données, avec « Libérer ». L'adresse d'un poste allumé reste prise.
- **Solutions autres que le modèle, essayées** : OSPF à la place des routes, route plus large, VLAN natif changé de l'autre côté, trunk sans liste. Un EtherChannel à la place du spanning-tree est refusé, avec la raison : la documentation du lab demande le spanning-tree partout.
- **Sources lues le 28/12/2026** : Cisco 24063, 116514, 13718, 221722, 10556, 12778, 23602, guide du Catalyst 2960 (`swstp`) ; RFC 5227 ; Microsoft Learn (dépanner le DHCP, agrandir une plage).
- **Pas confirmé chez Cisco** : `%IP-4-DUPADDR`, `%CDP-4-NATIVE_VLAN_MISMATCH`, `BLOCK_PVID_PEER`, `*PVID_Inc`, le tableau de `show spanning-tree inconsistentports`.
- **Pas simulé** : la charge des liens et du processeur pendant une boucle, le proxy ARP, la fin d'un bail avec le temps.
- **Tests** : `test_comparer.js` joue tous les labs en trois parties, en même temps ; aucun cas n'est retiré.
- **Relecture critique, défauts corrigés** : l'inspecteur donnait la commande de spanning-tree à regarder, donc la cause de la boucle ; à l'ouverture d'un lab, les switchs ne disaient rien de la boucle ; après un geste à la souris, les messages n'allaient plus dans `show logging` ni vers le serveur Syslog (défaut né dans ce lot).

- **Doublons retirés (2.28.1)** : labs Cisco `eigrp4` et `dep3`. Un exercice retiré garde sa ligne dans `retires` : ses preuves comptent, il n'est plus proposé. L'exemple et les masques d'`eigrp4` sont passés dans la notion d'`eialea`.
- **Routes au hasard (2.29.0)** : une ligne tapée est juste ou fausse, rien entre les deux (demande du 14/12/2026). Un masque trop large est faux même si le ping passe, et la consigne le dit (« avec le masque du plan ») ; un résumé de plusieurs réseaux et la route par défaut sont justes. Une route vers un lien entre routeurs est juste, facultative : elle sert à joindre les routeurs. Une route qui ne donne qu'une interface est juste en série, fausse en Ethernet : elle ne marcherait que par proxy ARP, non simulé (Cisco, `ip route`, page lue le 28/12/2026). Pas d'objectif de sauvegarde : ici on répète un seul geste, le bilan le rappelle. Le niveau à deux routeurs ne prouve pas plus que « Autonome ».

## 28/12/2026, chantier 7, lot 1 : protéger les machines (2.30.0)

- **Un seul pare-feu Windows** (`2i-`, `WsPf`) : `WsPf.decide` tranche pour toute l'appli (ping, DNS, partages, WSUS, `Test-NetConnection`). Une règle qui bloque passe avant une règle qui autorise. Le profil en service est Domaine.
- **`wspare` se juge en essayant** : une connexion depuis le poste de l'administrateur, d'autres postes, les visiteurs et le VPN. Toute règle qui donne le bon résultat est acceptée.
- **Pas simulé dans le pare-feu Windows** : les règles de sortie, par programme ou par utilisateur, IPsec, le journal du pare-feu. Le service `mpssvc` refuse de s'arrêter, comme en vrai.
- **Noyau Linux** : `st.noyau` = celui qui travaille ; un paquet par version, le nouveau à côté de l'ancien, choisi au redémarrage. `apt-get upgrade` ne l'installe pas (nouveau paquet), `apt upgrade` oui.
- **Dépôt de sécurité** : curl, openssl, sudo, OpenSSH, Apache, MariaDB, PHP et le noyau ont leur nouvelle version dans `bookworm-security` seulement. Simplification : en vrai, une correction rejoint aussi `bookworm` à la version mineure suivante de Debian.
- **La nuit de `maj` est jouée** sur une copie remise un mois en arrière : on regarde ce qui s'installe, pas le texte des fichiers. Un point-virgule oublié devant une accolade fermante est accepté par apt, donc ici aussi.
- **Pas simulé** : le délai au hasard des minuteries, `needrestart`, le courriel d'unattended-upgrades, le redémarrage automatique (il est annoncé, pas joué).
- **Sources lues le 28/12/2026** : paquets Debian `unattended-upgrades` 2.9.1+nmu3 et `apt` 2.6.1, wiki Debian (PeriodicUpdates) ; Microsoft Learn (règles du pare-feu, services à désactiver, `NetSecurity`).

## 28/12/2026, chantier 7, lot 2 : protéger les comptes (2.31.0)

- **Délégation simulée par droits précis** (`2j-`, `WsDel`) : réinitialiser un mot de passe, forcer le changement, déverrouiller, gérer les comptes, gérer les membres. Posée sur une OU ou le domaine, elle vaut pour les OU contenues. Les refus à la main (« Refuser ») et les autres droits ne sont pas simulés.
- **Comptes protégés** : aucun droit délégué ne vaut sur un administrateur ni un groupe d'administration. Simplification : en vrai, l'effet vient dans l'heure (SDProp), et le marquage `adminCount` reste après le retrait du groupe. Le bilan du lab le dit.
- **Les groupes comptent à l'ouverture de la session** : une délégation à un groupe rejoint après coup ne sert qu'à la session suivante.
- **`wsadmin` se juge par les effets** : qui est administrateur jusqu'au bout des groupes, ce que Hugo peut faire compte par compte, qui peut ouvrir une session. Assistant, onglet Sécurité, `dsacls`, groupes imbriqués : tout est accepté. Deux preuves demandées, un refus et une réussite.
- **`wsdepartadm`** : chaque tâche est lancée sur une copie du serveur. Le compte de service est dans « Opérateurs de sauvegarde », groupe qui a le droit d'ouvrir une session en tant que tâche. Le retour dit qu'il reste un administrateur imprévu, sans le nommer.
- **Hors du lab, dit dans le bilan** : `krbtgt` à changer deux fois à dix heures d'écart, gMSA, Bureau à distance à interdire aussi, double authentification.
- **Savoir-faire ajouté** : `privileges`, « Protéger les comptes d'administration et leurs mots de passe ».
- **Sources lues le 28/12/2026** : Microsoft Learn (moindre privilège, comptes et groupes protégés, délégation, `dsacls`, Windows LAPS, `krbtgt`), KB 296999, CNIL (recommandation de 2022 et questions-réponses), it-connect (assistant en français). Le message de refus de session vient du vrai Windows 11 de Dimitri.
- **Pas confirmé** : le nom français du droit « Reset Password » attendu par `dsacls` sur un serveur en français, et le texte français de sa sortie. Les deux noms sont acceptés. La page de l'ANSSI n'a pas pu être lue.

## 28/12/2026, chantier 7, lot 3 : l'hameçonnage (2.32.0)

- **Messagerie simulée** (`2k-`, `WsMel`, fenêtre `5i-`) : elle n'existe que dans `wsmail`, pas dans le bac à sable, où elle serait vide. Aucun lien ne s'ouvre : ce sont des boutons qui montrent leur adresse. Domaines en `.example` (RFC 2606), adresses publiques prises dans les plages de documentation (RFC 5737), aucune marque réelle.
- **Un classement se justifie** : « hameçonnage » demande l'indice qui le prouve. Le ton pressant et les fautes ne sont jamais acceptés : un des vrais messages est pressant, et les faux sont bien écrits. Le retour ne nomme pas un message mal classé.
- **En-têtes du faux directeur** : `spf=pass` et `dmarc=fail`. SPF contrôle le domaine d'envoi technique, DMARC le domaine affiché. L'indice « la réponse partirait vers une autre adresse » est accepté aussi.
- **Ordre jugé par l'effet** : une session fermée avant le changement de mot de passe se rouvre. Mot de passe, sessions, puis transferts : c'est l'ordre de Microsoft.
- **Compte rendu** : il n'est juste que si les mesures annoncées sont prises (objectifs 1, 2 et 4). Prévenir la CNIL n'est pas la décision du technicien.
- **Limite du cahier respectée** : quoi faire et qui prévenir, sans analyse d'attaque ni réponse à incident complète, en pause.
- **Pas simulé** : la double authentification, les applications autorisées à lire la boîte, DKIM, l'analyse d'une pièce jointe. Le bilan dit l'essentiel.
- **Relecture critique, défauts corrigés** : les en-têtes disaient que SPF contrôle l'adresse affichée ; un compte rendu pouvait annoncer des mesures pas prises ; le classement était coupé en bas de l'écran en 1366 × 768.
- **Sources lues le 28/12/2026** : Cybermalveillance (hameçonnage, piratage d'une boîte mail), CNIL (violations de données), Microsoft Learn (compte de messagerie compromis, DMARC).
- **Défaut trouvé par les tests de GitHub (2.32.1)** : dans `p-tout`, le tirage a = 26 donnait à l'agence 192.168.66.0, réseau des invités, donc interdit de serveurs. Ce tirage donne maintenant 192.168.111.0. Les 1 220 tirages possibles des quatre labs de pannes ont été joués, plus 40 tirages au hasard de chaque autre exercice de réseau.

## 28/12/2026, chantier 8, lot 1 : l'entreprise et son premier ticket (2.33.0)

- **Un seul état** (`pme/1-pont.js`) : les trois simulateurs gardent leur moteur. Une machine Windows ou Linux de l'entreprise a un double sur le plan (`hote`), et chaque paquet qu'elle envoie passe par le moteur réseau. Le pare-feu et les services restent jugés par la machine visée. Sans `pont`, rien ne change : les labs ordinaires ne passent jamais par là.
- **Les écrans sont prêtés, pas copiés** : la page « L'entreprise » déplace la vue du simulateur et la rend au retour. Une seule vue par simulateur, donc jamais deux versions d'une machine à l'écran.
- **Les machines restent en place** : pas d'ajout ni de suppression d'appareil. Câbles, réglages, extinction : tout est permis.
- **Un seul poste a un Windows complet** (CLI-W11). Les autres ont leurs réglages IP, l'invite de commandes et un navigateur.
- **DHCP sur SRV-DC1**, dans le réseau des postes ; l'agence est en adresses fixes, pour ne pas demander de relais.
- **Six pannes, une même plainte** : port éteint, mauvais VLAN, faute dans nginx, nginx arrêté, mauvaise adresse dans le DNS, alias supprimé. Le tirage prend d'abord une famille pas encore réussie. Trois interventions de la veille sont notées, toutes plausibles : aucune ne désigne la panne.
- **Réussite jugée par l'effet** : l'utilisateur ouvre la page, et rien d'autre n'est cassé (Internet, imprimante, visiteurs isolés). nginx relancé sans être activé au démarrage : ticket accepté, défaut signalé.
- **Réponse et compte rendu** : l'appli cherche des points attendus et dit lesquels manquent, sans bloquer. Elle ne juge pas le style, et montre un modèle à la fin.
- **Pas simulé, et dit** : HTTPS depuis les postes. Un test de port DNS se fait en UDP. Le pare-feu ne filtre pas le DHCP.
- **Relecture critique, défauts corrigés** : les appareils du plan étaient verrouillés ; un texte tapé sans avoir cliqué dans la case n'était pas gardé ; les adresses se chevauchaient sur le plan ; dans la colonne étroite, la documentation cachait le port de chaque machine et les réponses étaient coupées ; au clavier, on perdait sa place en ouvrant une machine.
- **Sources lues le 28/12/2026** : Microsoft Learn (dépannage du client DNS, `Test-NetConnection`), nginx.org (guide du débutant, options), freedesktop.org (`systemctl`).

## 28/12/2026, chantier 8, lot 2 : le support et la note de démarche (2.34.0)

- **Quatre tickets de plus**, 17 pannes : « Je n'ai plus rien sur mon ordinateur » (passerelle, DNS, câble, service DHCP, étendue), « L'imprimante boude encore » (éteinte, adresse, nom, port), « Je n'arrive plus à entrer » (verrouillé, désactivé, expiré, oublié), « Je ne peux plus travailler sur mes fichiers » (groupe, refus NTFS, partage supprimé, partage en lecture). Deux dossiers partagés, Compta et Commun, avec leurs groupes, sont ajoutés à l'entreprise ; une entreprise enregistrée avant les reçoit à l'ouverture.
- **Le journal s'écrit seul** : un changement se voit en comparant l'entreprise avant et après, jamais d'après la commande. Vider un cache, renouveler un bail ou enregistrer une configuration ne sont pas des changements. Un mot de passe tapé n'y entre jamais.
- **Note sur 20** : démarche sur 10 (cerner, supposer puis trancher, tester avant de changer, risque pris, vérifier), résultat sur 10 (réparé 4, propre 2, réponse 2, compte rendu 2). Chaque critère dit sa raison. Revenir au début du ticket n'est pas puni. Une démarche sous 5 sur 10 fait compter le ticket comme « guidé ».
- **Les hypothèses sont proposées**, pas écrites : l'appli ne sait pas juger une phrase libre. La bonne doit être notée avant le premier changement, et chaque piste notée doit être tranchée.
- **Prudence** : réinitialiser un mot de passe sans rappeler la personne, sans l'obliger à le changer, ou alors qu'il était bon, coûte un point.
- **« Je l'ai écrit autrement »** : l'appli cherche des mots et peut se tromper. Le point déclaré compte, et le bilan dit qu'il est déclaré.
- **Session et dossier : Paul seulement**, son poste est le seul Windows complet.
- **Pas simulé, et dit** : la file d'attente, le pilote et le papier de l'imprimante ; la fin automatique d'un verrouillage ; un poste qui redemande seul son adresse.
- **Relecture critique, défauts corrigés** : la carte d'un ticket disait déjà qu'une seule personne était touchée ; ouvrir la fenêtre Fichiers comptait comme une vérification des droits ; une piste laissée sans verdict passait pour juste ; un ticket pouvait être noté « réparé » alors que Paul n'entrait toujours pas.
- **Sources lues le 28/12/2026** : Microsoft Learn (DHCP et adresse automatique, verrouillage des comptes, `Unlock-ADAccount`, `Set-ADAccountPassword`, groupes et ouverture de session, accès refusé à un partage, dépannage de l'impression).

## 29/12/2026, chantier 8, lot 3 : priorités et risques (2.35.0)

- **Une matinée, trois tickets déjà connus** : les pannes sont celles du lot 2, avec un autre message. Quatre scénarios, 48 mélanges. Les trois pannes sont là dès 8 h ; un ticket arrive quand quelqu'un s'en aperçoit.
- **Priorité = impact × urgence**, trois niveaux chacun, de P1 à P4. Le principe vient de la documentation de Microsoft Service Manager ; le tableau et les délais (1 h, 2 h, 4 h, 8 h) sont ceux de l'entreprise inventée, et l'appli le dit. Le ton d'un message ne suit pas toujours sa gravité.
- **L'horloge est simulée** : chaque geste coûte un nombre fixe de minutes. Lire et réfléchir ne coûte rien : un débutant n'est pas puni parce qu'il est lent. Le délai s'arrête quand la personne confirme que ça remarche.
- **Les conséquences viennent de l'état de l'entreprise**, jamais d'un tirage : ce qui marchait et ne marche plus fait appeler quelqu'un. Une coupure de moins de quatre minutes passe inaperçue. Regarder se fait sur une copie, sans toucher aux mémoires ni aux journaux.
- **Coupure de courant annoncée** dans trois scénarios : R-SIEGE et SW-SIEGE redémarrent. Une réparation pas enregistrée est perdue.
- **Revenir en arrière demande une copie** : les boutons « Annuler » sont retirés pendant la matinée. Copie demandée avant de changer un fichier, le réseau ou le pare-feu de SRV-WEB, et le DNS, le DHCP, l'adresse ou les droits de SRV-DC1. Un simple `cp` est accepté sous Linux. Rien n'est exigé pour déverrouiller un compte ni pour un switch : sa configuration de démarrage sert de retour.
- **SRV-DC1** : sauvegarde de l'état du système, longue à remettre. Microsoft déconseille l'instantané comme sauvegarde d'un contrôleur de domaine.
- **Note sur 20** : priorité 4, ordre 2, délais 2, ne rien casser 2, retour possible 2, démarche 4, propre 2, textes 2. Sous 10, la matinée compte comme « guidée ».
- **Pas simulé, et dit** : prévenir les personnes qui attendent ; la vraie durée d'une sauvegarde.
- **Relecture critique, défauts corrigés** : quand deux pannes se croisaient, la réponse d'une collègue faisait croire que toute l'entreprise avait le même problème ; un poste réparé restait « en panne » à cause de l'intranet coupé pour tous ; la fiche du ticket pris restait cachée sous la file ; une ligne de note affichait le maximum alors qu'un point manquait.
- **Sources lues le 28/12/2026** : Microsoft Learn (priorité d'un incident dans Service Manager, sauvegarde et restauration d'un contrôleur de domaine virtuel).

## 29/12/2026, chantier 8, lot 4 : le technicien et l'escalade (2.36.0)

- **Trois tickets, 14 pannes** qui traversent le réseau, Windows et Linux : l'agence coupée (route du retour, adresse de la liaison, passerelle ou pare-feu de SRV-WEB, pare-feu DNS de SRV-DC1), Internet coupé (deux pannes chez le fournisseur, trois chez nous), la coupure de courant (deux pannes à la fois, quatre mélanges).
- **Une bonne escalade a quatre points** : ce qui ne marche pas, depuis quand, les tests et leur résultat, la référence du contrat. Le fournisseur renvoie une panne qui est chez nous, et demande ce qui manque. Il faut aussi un vrai test dans le journal : écrire « j'ai testé » ne suffit pas.
- **Alice oriente, sans nommer la cause.** Son aide compte comme un indice, et n'est donnée qu'après deux tests.
- **Note** : « cerner » et « vérifier » passent à 1 point, un sixième critère « Passer la main, ou non » vaut 2 points. Le support garde ses cinq critères.
- **Deux pannes** : deux bonnes hypothèses sont attendues, l'ordre des réparations est libre, et rien ne doit dépendre d'un redémarrage oublié.
- **Moteur réseau corrigé** : « ip route … s0/0/0 » (route par une interface série, sans adresse du voisin) entrait dans la table mais ne menait nulle part au-delà de l'autre bout. Une liaison série n'a pas d'ARP : le paquet va à l'autre routeur. Vaut pour tous les labs. Par une interface Ethernet, le simulateur demande toujours l'adresse du voisin.
- **Écarté** : la mauvaise passerelle sur SRV-DC1. Le simulateur ne laisse pas changer son adresse, l'élève n'aurait donc pas pu réparer.
- **Pas simulé, et dit** : l'attente du fournisseur ; un serveur DNS réel essaie aussi les serveurs racine quand son redirecteur se tait.
- **Relecture critique, défauts corrigés** : la réparation faite par le fournisseur était reprochée à l'élève ; la note disait « tu n'as touché qu'à ce qui était en cause » alors que rien n'avait été changé ; le bloc « Passer la main » était tassé ; une case vide décalait les lignes de la documentation.
- **Sources lues le 29/12/2026** : Microsoft Learn (règles du pare-feu Windows, redirecteurs DNS, niveaux d'un incident dans Service Manager), Cisco (dépannage du NAT), nftables.org et wiki.debian.org (règles et fichier de démarrage).

## 29/12/2026, chantier 8, lot 5 : l'administrateur (2.37.0)

- **Deux exercices, six situations.** Préparer un changement (déplacer l'intranet, changer les adresses de la liaison entre les sites, filtrer SRV-WEB avec nftables ; trois jeux de valeurs chacun). Conduire un incident grave (boucle entre deux switchs, passerelle du siège perdue, service DNS désactivé).
- **Le changement a trois temps** : préparer (qui est coupé, créneau, ordre, annonce, retour en arrière), intervenir dans une fenêtre de 90 minutes, clore. Alice refuse un plan incomplet en posant une question, sans donner la réponse. La note retient la première demande.
- **L'ordre des étapes n'est pas unique** : seules les contraintes comptent (copier avant de changer, tester après, documenter à la fin). Plusieurs ordres passent.
- **Un retour en arrière réussi est une réussite** : 3 points sur 4 au résultat, et l'exercice est validé. On ne peut pas partir à moitié changé.
- **Après un changement, l'entreprise reprend sa configuration habituelle**, et le bilan le dit : les autres tickets supposent les adresses de la documentation. L'incident, lui, laisse l'entreprise réparée par l'élève.
- **L'incident note d'abord l'information et le rétablissement** : premier message en 15 minutes, puis un toutes les 30 minutes, délais de cette entreprise inventée. La direction appelle si l'élève se tait. Remettre la copie de la veille est accepté.
- **Le bilan d'incident cherche des faits et une action**, et refuse d'accuser quelqu'un. Contrôle par mots, comme les autres textes : l'élève peut déclarer « je l'ai écrit autrement ».
- **Rien de neuf dans les moteurs** : tout vient de l'état de l'entreprise. Le démarrage du pare-feu est essayé sur une copie.
- **Pas simulé, et dit** : « reload in 15 » de Cisco, le TTL du DNS, une seconde personne qui répond aux appels.
- **Relecture critique, défauts corrigés** : le câble de la boucle portait un nom de port abrégé, donc la boucle n'existait pas (trouvé par le test) ; ouvrir une fenêtre comptait comme un test ; la demande n'était plus lisible à côté des machines ; l'appel de l'incident s'affichait deux fois.
- **Sources lues le 29/12/2026** : Microsoft Learn (gestion des changements, modèle de demande, plan d'incident, bilan sans reproche), Cisco (Configuration Replace, `reload in`).

## 29/12/2026, chantier 8, lot 6 : dossier professionnel et tickets variés (2.38.0)

- **Un brouillon par panne réussie** (note d'au moins 10 sur 20), pour les tickets, la matinée, le changement et l'incident. Il raconte ce qui a été testé, changé et écrit, d'après le journal et les textes de l'élève. Rien n'est inventé.
- **L'étiquette « simulation » ne se retire pas.** Elle est à l'écran, au début du texte copié, et les brouillons sont dans une liste à part. « Copier tout mon dossier » et le téléchargement ne prennent que les vrais exemples.
- **« Écrire l'exemple réel » part d'une page vide**, avec le titre seulement : recopier la simulation serait la faire passer pour une expérience.
- **Un brouillon retouché n'est jamais remplacé.** Sinon, refaire la même panne le met à jour.
- **Les idées tirées des labs sont aussi étiquetées** : avant, elles citaient un « routeur Cisco 1941 » et un « câble console » qui n'existaient pas. Les labos sur de vraies machines virtuelles restent de vrais exemples d'entraînement.
- **Ce qui change d'un ticket à l'autre** : la panne (celles jamais réussies d'abord), la personne, le message (trois par ticket), et la mauvaise valeur pour sept pannes (trois chacune). Le message tourne : jamais deux fois le même de suite. Les autres pannes n'ont pas de valeur à changer (un port éteint est un port éteint).
- **Ticket au hasard**, dès deux tickets différents réussis : sans aide, les moins faits d'abord.
- **Relecture critique, défauts corrigés** : le titre du brouillon reprenait la plainte et se répétait d'une panne à l'autre ; le champ principal ne montrait que trois lignes ; la signature du message était recopiée.
- **Modèle officiel** : les cinq rubriques étaient déjà dans l'appli. La version en vigueur du modèle n'a pas pu être relue à la source : l'appli demande de la vérifier avec le centre de formation.

## 29/12/2026, chantier 9, lot 1 : l'épreuve pratique (2.39.0)

- **Une nouvelle page, « Examen pratique »**, à côté des cinq « Examens blancs ECF » (Packet Tracer, configuration collée), qui restent.
- **Le numéro décide de tout** : entreprise, adresses, VLAN, personnes, demandes et panne. Le même numéro redonne le même sujet, même après une mise à jour : on n'ajoute un tirage qu'à la fin.
- **Avec ou sans Active Directory**, « sans » par défaut : ce n'est pas encore vu en cours. Sans, deux demandes sont remplacées par une sur le DHCP et le DNS du serveur Windows.
- **On juge l'état, jamais les commandes.** Les tests jouent d'autres solutions valables (liste nommée, minuterie systemd au lieu de cron, câble déplacé…) et elles ont tous les points.
- **La sauvegarde planifiée est vraiment jouée** : la correction fait passer deux nuits à une copie du serveur, puis ouvre l'archive.
- **Une copie blanche vaut 0** : « le reste est refusé » ne compte que si le réseau marche. Ce qui marchait au départ et ne marche plus retire 3 points, 9 au plus.
- **Pas de double peine** : si nginx est la panne du sujet, le réseau et le filtre se jugent sans lui.
- **Aucune aide pendant l'épreuve** : Assistant retiré, erreurs de commande non expliquées, un test sur le plan dit seulement s'il y a une réponse. Le temps continue si l'appli est fermée. Les autres pages restent ouvertes : l'appli ne peut pas empêcher de tricher, et ne le prétend pas.
- **Une preuve demande tous les points de la demande.** Un même sujet ne compte que pour un seul cas. Une fois le corrigé lu, refaire le sujet le jour même ne prouve plus rien. L'examen n'est jamais proposé comme exercice par « Mes compétences ».
- **Le corrigé affiché est celui que les tests jouent** : il est donc toujours complet.
- **2 h 15** est la durée de la mise en situation du bloc 2, déjà citée dans « Mon titre ». Le barème est celui de l'appli, et la page le dit.
- **Compte rendu** : contrôle par mots, comme ailleurs. Seuls 4 points en dépendent, et la correction dit que c'est une recherche de mots.
- **Relecture critique, défauts corrigés** : l'outil « Tester » du plan expliquait la cause pendant l'épreuve ; les boutons d'aide de Linux restaient affichés ; « sept demandes » était annoncé « six » ; des noms de postes étaient coupés (« PC-ACCUEI1 »).

## 29/12/2026, chantier 9, lot 2 : questionnaire et entretien (2.40.0)

- **La page s'appelle « Examen complet »**, avec les trois épreuves du bloc 2 et leurs durées. La pratique seule reste possible. Les copies de la 2.39.0 se relisent sans rien changer.
- **Entre deux parties, le temps s'arrête** et rien n'est corrigé à l'écran. On peut finir là et lire la correction de ce qui est fait.
- **Le questionnaire n'utilise pas le stock de QCM** : la bonne réponse y est trop souvent la plus longue (lots 4 et 5). Il a ses propres questions, et un test refuse une bonne réponse plus longue que toutes les autres.
- **Sept questions sur douze ne sont pas du par cœur** : trois calculs et quatre sorties à lire, avec les valeurs du sujet. Les sorties sont produites par les simulateurs. Une réponse écrite est jugée sur sa valeur (« /26 » et « 255.255.255.192 » se valent).
- **Documentation en anglais** : le titre en demande une par bloc. Les quatre textes sont écrits pour l'exercice, sur des produits inventés : rien n'est recopié.
- **L'entretien part de la copie** : le réseau, la panne et les trois demandes qui ont perdu le plus de points. La question change selon que la demande est réussie, incomplète ou pas faite.
- **« Montrez-moi »** : à chaque sujet, le candidat écrit une commande. L'appli la joue sur une copie de ses machines et regarde si la réponse montre ce qui est demandé. Toute commande qui le montre est acceptée ; écrire la réponse avec echo est refusé. Si ses machines ne peuvent pas le montrer, elle est jouée sur l'entreprise corrigée, et la correction le dit.
- **Le reste de l'entretien est une recherche de mots.** Elle se trompe : l'élève corrige les cases après avoir lu la réponse type, et l'appli affiche combien il en a changé.
- **Note globale : 60 % la pratique, 20 % le questionnaire, 20 % l'entretien.** C'est le choix de l'appli, et la page le dit. Seule la pratique donne des preuves dans « Mes compétences ».
- **Relecture critique, défauts corrigés** : le bouton pour commencer était hors de l'écran en 1366 × 768 ; un message « c'est rendu » cachait le haut de la partie suivante ; deux réponses types ne contenaient pas leurs propres points attendus.

## 29/12/2026, chantier 9, lot 3 : les blocs 1 et 3 (2.41.0)

- **On choisit le bloc du titre** : 1 support, 2 infrastructure, 3 maintien. Durées du titre : 2 h 15, 30 et 30 min ; 2 h 15, 45 et 30 min ; 1 h 45, 45 et 30 min.
- **Même entreprise, autres demandes.** Un numéro du bloc 2 redonne exactement le sujet d'avant : les valeurs des blocs 1 et 3 sont tirées après. Une copie enregistrée sans bloc est une copie du bloc 2.
- **Bloc 1** : deux postes à mettre en service, un poste à dépanner (trois causes), un message au personnel, un départ (avec Active Directory), l'inventaire des postes, l'appel. **Bloc 3** : une page à restaurer, un script écrit par une IA à corriger, les mises à jour, la surveillance ou un journal qui remplit le disque, un accès SSH attaqué, les comptes d'administration (avec Active Directory), l'appel.
- **Le script de l'élève est lancé sur une copie du serveur**, avec de vieux fichiers, des fichiers à garder, puis un dossier manquant. La surveillance est jugée en arrêtant l'intranet pendant trente minutes. logrotate est jugé en faisant passer des jours. La règle SSH est jugée après un redémarrage.
- **Le message au personnel et les tickets sont lus par recherche de mots.** Le message n'a pas de question du jury. Le ticket d'un dépannage ne compte pas dans les preuves.
- **Rançongiciel, SIEM et réponse à incident restent absents** : ils sont en pause.
- **Un seul questionnaire par bloc**, avec des questions communes quand elles valent pour les deux métiers (`AUSSI`). Dix questions au bloc 1, douze aux autres.
- **Simulateurs corrigés** : `systemctl kill` existe (la rotation de rsyslog l'appelle) ; `Get-NetFirewallRule` et `Get-NetFirewallProfile` affichent la liste complète, comme le vrai Windows, au lieu du seul nom.
- **Relecture critique, défauts corrigés** : le bouton pour commencer était de nouveau hors de l'écran en 1366 × 768 ; « Sur Un message à écrire » ; une réponse type qui ne contenait pas son propre point attendu.

## 29/12/2026, chantier 9, lot 4 : les QCM des cours (2.42.0)

- **Le thème et la question ne changent pas** : la progression y est attachée. Seules les réponses et les explications sont réécrites.
- **La bonne réponse est courte, le détail passe dans l'explication.** Avant, elle disait tout, et se voyait. Rien n'est perdu : ce qui a quitté la réponse est dans l'explication.
- **Les mauvaises réponses sont des erreurs de débutant** : la notion voisine, l'inverse, la bonne commande d'un autre appareil. Plus de réponse absurde (« Changer la couleur du boîtier »).
- **Chaque mauvaise réponse a sa raison.** « Non. » ou « Rien à voir » ne dit rien : c'est remplacé par ce que désigne vraiment la réponse.
- **La construction contrôle la forme** (`forme`, `forme_du_theme` dans `outils/construire.py`) : elle s'arrête si la bonne réponse dépasse toutes les autres de 25 % et de 8 caractères, si une explication est vide de sens, ou si la bonne réponse est la plus longue (ou la plus courte) dans plus de 40 % d'un fichier. Un hasard parfait donnerait 25 %.
- **`hors_cours.json` est exempté** jusqu'au lot 5.
- **Ce que la machine ne contrôle pas** : qu'une mauvaise réponse soit vraiment fausse. Cela reste une relecture.

## 29/12/2026, chantier 9, lot 5 : les QCM hors cours (2.43.0)

- **Même méthode que le lot 4.** Plus aucun fichier n'est exempté du contrôle.
- **Une explication qui répète la question est refusée** (« Ce n'est pas la raison », « Ce n'est pas un sigle du cours »). Elle doit dire ce que désigne la mauvaise réponse, ou pourquoi elle semble juste.
- **Commandes inventées remplacées par de vraies commandes** qui font autre chose : on apprend aussi en se trompant.
- **Une explication corrigée** : CAPEX et OPEX, la raison ne parlait pas de la bonne réponse.
- **Fragile** : une seule relecture, sans formateur. Le bouton « Signaler une erreur dans cette question » reste le recours.

## 29/12/2026, chantier 10, lot 1 : mes TP deviennent des labs (2.44.0)

- **Le texte aide, le simulateur décide.** Un TP collé n'est jamais complet : l'appli en tire un premier réseau, dit ce qu'elle a déduit et ce qu'elle n'a pas compris, puis Dimitri termine le réseau dans le simulateur. C'est ce réseau fini qui sert de corrigé.
- **Les objectifs sont des données** (`{k: genre, …}`), proposés d'après ce que le réseau fini réussit. Rien n'est proposé qui ne marche pas dans le corrigé. Un objectif déjà vrai au départ est écarté.
- **On juge l'état.** Un autre port, une route par défaut ou RIP à la place d'une route statique passent, si le réseau réel les accepte.
- **Autres valeurs** : adresses privées décalées par un « ou exclusif » aligné sur le masque, numéros de VLAN décalés du même pas, consignes comprises. Chaque tirage est rejoué sur le corrigé avant d'être proposé ; si aucun ne marche, l'appli le dit.
- **Stockage à part** (`tssr2-mestp`) : dans les sauvegardes, jamais dans la synchronisation. Le journal des preuves ne garde que le numéro du TP. Un TP supprimé garde son nom et ses savoir-faire, pour que ses réussites comptent toujours.
- **Un lab retouché redevient « à terminer »** : ses objectifs doivent être revus avant de le refaire.
- **Borne Wi-Fi et pare-feu donnés réglés** : aucun objectif ne sait encore décrire leurs réglages. L'inventer aurait donné un lab impossible à finir.
- **Fragile** : la lecture du texte n'a été essayée que sur des TP inventés. Un vrai TP peut avoir une présentation que l'appli ne lit pas ; il reste alors l'étape 2.

## 29/12/2026, chantier 10, lot 2 : mes erreurs deviennent des exercices (2.45.0)

- **Une erreur « revient »** à partir de trois fois, ou de deux fois dans deux exercices ou deux jours différents. La même commande retapée dans les dix minutes ne compte qu'une fois. Au-delà de 60 jours, elle est oubliée.
- **C'est le coach qui reconnaît l'erreur**, comme avant : aucune deuxième analyse. Un refus demandé par un objectif n'est pas compté.
- **Trois jours avant la vérification** : assez pour que ce ne soit plus de la mémoire immédiate. La vérification est un autre cas, plus long, sans la règle. Une aide ouverte ou l'erreur refaite : retour à l'exercice.
- **Pas de preuve de maîtrise** : un exercice de quelques minutes sur un seul point ne prouve pas un savoir-faire. Le lab complet s'en charge.
- **Sous-réseaux** : seule la première case fausse est notée. Un réseau faux rend forcément faux le broadcast et les bornes.
- **Les questions ratées restent dans « À revoir »**, qui les espace déjà. Les mettre aussi ici aurait fait un doublon.
- **Écarté pour l'instant** : PowerShell. Ses labs jugent un résultat sur un serveur entier, un exercice d'une minute demanderait un autre moule.

## 29/12/2026, chantier 10, lot 3 : le mode sans filet (2.46.0)

- **Il remplace « Un ticket au hasard »**, qui n'enlevait que les indices. Garder les deux aurait fait un doublon.
- **Rien n'est dit pendant l'intervention** : ni étape, ni hypothèse proposée, ni « c'est réparé ». L'élève déclare qu'il a terminé. S'il se trompe, la personne rappelle, comme au travail, sans nommer la cause.
- **Le critère « Supposer, puis trancher » est remplacé** par « Aller droit à la panne » : aucune hypothèse n'étant proposée, on ne peut pas la noter. La note reste sur 20.
- **Le temps vient du barème de la matinée au support**, pas de la montre. Le temps réel est affiché à côté, pour information.
- **La démarche du professionnel est vérifiée** : chaque étape est jouée dans la vraie panne, sa réponse doit contenir ce que l'appli prétend, et la dernière ne doit pas être vraie dans une entreprise en marche.
- **Abandonner est permis** : la démarche s'affiche, rien n'est prouvé, et la même panne refaite le jour même s'arrête à « Guidé ».
- **Pas d'appel à Alice** : c'est une aide. Le fournisseur, lui, reste joignable, même quand la panne est chez nous.

## 29/12/2026, chantier 10, lot 4 : mon carnet technique (2.47.0)

- **C'est l'élève qui écrit.** L'appli propose une commande tapée, une explication du Décodeur ou les étapes d'un ticket ; elle n'enregistre rien toute seule. Reformuler fait réviser, un carnet rempli d'avance non.
- **Fiches fermées par défaut** : on essaie de se souvenir avant d'ouvrir.
- **Une fiche ne prouve aucun savoir-faire** : écrire une commande n'est pas savoir s'en servir.
- **Une fiche venue d'une panne** est reliée à « Trouver une cause », pas au savoir-faire de la panne, qui en donnerait la cause.
- **Le PDF est fait par le navigateur** (Imprimer, puis Enregistrer au format PDF) : rien à installer, marche sans Internet, texte copiable. Il contient ce que la recherche affiche.
- **Rien ne se perd** : une fiche fermée sans être enregistrée est gardée comme brouillon, même après un redémarrage. Le carnet est dans la sauvegarde.
- **Test `dossier` rendu stable** : sur les machines de GitHub, il lisait parfois un fichier en cours d'écriture (échec de la 2.45.0 sur la branche, réussite sur `main` avec le même code). Il relit maintenant pendant dix secondes au plus. L'appli n'était pas en cause.
- **Deux fonctions du même nom : refusé à la construction.** Les fichiers de `js/app/` partagent leurs noms. La première version du carnet remplaçait sans le vouloir une fonction de la page « Commandes », et l'appli plantait au redémarrage. La série `securite` l'a vu avant la publication.

## 29/12/2026, chantier 10, lot 5 : mon niveau réel (2.48.0)

- **Une page de plus, pas un doublon** : « Mes compétences » sert à travailler un savoir-faire à la fois ; « Mon niveau réel » répond à « où j'en suis, et qu'est-ce que je peux dire de moi ».
- **« Seul » se mérite et se perd** : réussi sans aide, et revérifié depuis moins de 30 jours (90 si confirmé). Sinon, retour dans « Avec de l'aide ». Le niveau de « Mes compétences » ne baisse pas pour autant.
- **La théorie seule reste dans « Pas encore »** : 100 % aux questions ne prouve pas qu'on sait faire.
- **L'appli dit ce qu'elle ne peut pas prouver** : 23 savoir-faire sur 86 n'ont pas d'exercice assez complet. Ils sont « à montrer en vrai ».
- **Le texte pour le CV ne contient que « Seul »**, et le texte pour le tuteur dit que tout vient de simulateurs.
- **Aucune prédiction de réussite à l'examen** : l'appli nomme les trous, le jury décide.

## 29/12/2026 : DHCP sur un routeur Cisco, gardé

- Dimitri garde `cisco:dhcp` et le lab 13 de l'Atelier, étiquetés « hors cours » et jamais proposés comme lab suivant. L'étiquette manquait sur `cisco:dhcp` : ajoutée (2.48.1).
- Le « Défi du jour » pouvait encore tirer un DHCP sur routeur : il ne le peut plus. Cinq défis restent. Un défi déjà commencé se finit.

## 29/12/2026 : tri des anciennes pages, Assistant (2.49.0)

- Fiche J-1, Plan de révision et Mon rythme du soir ne reviennent pas : la séance du jour, « Mes erreurs » et « Mon niveau réel » les remplacent. Seule la méthode d'une page est reprise, dans Mémo.
- L'Assistant n'a plus de voix : ni lecture, ni dictée, ni téléchargement.
- Il ne donne une réponse que si tous les mots importants de la question y sont. Une définition vient d'une vraie définition (glossaire, mots à connaître des labs, texte d'ouverture d'une leçon). Un geste nommé (créer, supprimer…) doit être dans le titre de la réponse. Sinon il propose des pages, ou dit qu'il ne trouve pas.
