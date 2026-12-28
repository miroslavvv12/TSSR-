# Entraînement TSSR : consignes pour Claude

Outil personnel de Dimitri, qui prépare le titre TSSR (RNCP 42463). Appli web installable, **sur PC seulement**, qui marche **sans Internet**.
Le site de lecture des cours, dans le même dépôt, est à part.

## Règles
- Répondre en **français simple**, en tutoyant : Dimitri est débutant. Définir chaque terme technique.
- **Un chantier à la fois** (`docs/feuille-de-route.md`). Attendre son accord avant le chantier suivant, avant de publier et avant de supprimer un module.
- Ne jamais dire qu'une chose marche sans l'avoir testée. Dire ce qui est testé, ce qui ne l'est pas, ce qui reste fragile.

**Le dépôt est public**
- Jamais les cours, les TP, le nom du formateur, un document personnel ou un secret. Une copie de travail va dans `cours_prives/` (ignoré par Git).
- Jamais la page des cours (artifact privé) dans ce dépôt.
- Aucun logo, icône ou écran copié d'une marque : tout est redessiné.
- Cybersécurité **défensive**, dans une simulation fermée. Aucun outil utilisable contre un vrai système.

**Git**
- Jamais de force-push ni de réécriture d'historique. Pas d'identifiant de modèle dans les commits.
- GitHub Pages sert `main` : fusionner dans `main`, c'est publier.

**Site de cours** : `index.html`, `keys.json`, `content.enc`, `manifest.webmanifest`, `outils/build_app.py`, `shell.html`, `encrypt.mjs`. Ne pas les modifier ni les supprimer sans demander.

**Contenu**
- Ne rien inventer. Chaque question cite sa source (`s` : « Cours <titre>, p. N », sans nom de personne). Hors des cours : source officielle, date, et mention « hors cours ».
- Chaque lab commence par la notion ; chaque tâche a un indice en 2 temps (rappel, puis commande expliquée), ou en 3 temps dans un lab Linux ou PowerShell complet (question, méthode, commande expliquée) ; chaque erreur dit pourquoi et comment corriger ; chaque lab finit par un récapitulatif.
- QCM : expliquer la bonne réponse et chaque mauvaise. Un schéma ne donne jamais la réponse.
- Dire dans l'appli ce qui n'est pas simulé. Une vraie commande non simulée est annoncée comme telle.
- **DHCP** : un exercice ne demande jamais `ip dhcp pool` ni `ip helper-address`. Le DHCP se règle dans la fenêtre Services d'un serveur placé dans le même réseau (ou VLAN) que les PC (`dh`, `gDh`, `dhOk` dans `7-reseau-exercices.js` ; test : `test_dhcp_reseau.js`). Les labs qui les utilisent (`dhcp`, lab 13 de l'Atelier) sont « hors cours » et jamais proposés comme lab suivant.
- Active Directory (mission S5 des fenêtres Windows) : pas encore vu en cours, rangé dans « Plus tard ».
- Juste et faux se distinguent aussi par la forme (✓ ✗, trait plein ou pointillé), pas seulement par la couleur.

**Design et ton** (chantier 2)
- Une seule couleur d'accent. Vert, ambre, rouge et ardoise disent réussi, attention, erreur, information, toujours avec un mot ou une icône. Couleurs, tailles de texte et arrondis viennent de `0-jetons.css` : la série `construction` refuse une valeur en dur.
- Pas de personnage, pas d'encouragement (« Bravo », « Oups »), pas de série à ne pas casser. Un message dit ce qui s'est passé, puis quoi faire.
- Une **étape** = un des 8 blocs du parcours. Une **leçon** = une des 50. Un lab a des **objectifs**.
- Labs : consignes à gauche, schéma au centre, CLI à droite sur toute la hauteur (`js/base/trois-colonnes.js`). La CLI ne passe **jamais** sous le schéma, et la ligne de saisie est toujours visible.
- Clavier et souris : `js/base/terminal.js` pour **tous** les terminaux et labs. Nouveau terminal : `Terminal.monte()` ; annuler et rétablir : `Retour.monte()` ; clic droit : `MenuCtx.ouvre()`. Un nouveau raccourci s'ajoute à la liste F1 (`Raccourcis`). Un raccourci qui n'existe pas sur le vrai appareil est annoncé « Aide de l'appli ».
- Second écran : `js/app/07-second-ecran.js`. Un module qui garde sa progression en mémoire appelle `PROG.partage()`, sinon une fenêtre efface ce que l'autre enregistre (série `deux_fenetres`).
- Maîtrise : Non évalué, Notions, Guidé, Autonome, Confirmé, calculée par des preuves pour chaque **savoir-faire** (`js/app/24a-maitrise.js`, page `24b-mes-competences.js`). « Compétence » = une des 10 du titre ; « savoir-faire » = une des 85 de l'appli.

## Commandes
```
python outils/construire.py                    construit à la racine (à faire seulement pour publier)
python outils/construire.py --sortie DOSSIER   construit ailleurs, pour essayer
python outils/tests/jouer.py                   tous les tests, environ cinq minutes (46 séries)
python outils/tests/jouer.py ecrans            une seule série (voir SERIES dans jouer.py)
python outils/tests/mesures.py                 ouverture (moins de 1 s) et commandes (moins de 100 ms)
python outils/tests/mesures_pages.py           passage d'une rubrique à l'autre (médiane de moins de 100 ms)
```
Il faut Python 3 et Chrome, rien à installer. Node n'est pas sur ce PC : `moteurs.cjs` tourne sur GitHub.
Après chaque modification : la série concernée. Avant chaque livraison : tous les tests, puis un contrôle visuel en 1366×768 et 1920×1080.
GitHub relance tout à chaque envoi (`.github/workflows/tests.yml`).

**Pour publier** (avec accord) : augmenter `source/version.txt`, construire à la racine, tout tester, fusionner dans `main`, puis comparer les fichiers en ligne aux fichiers locaux.

## Architecture
Tout se modifie dans `source/`. `entrainement.html`, `js/`, `sw-appli.js` et `sw.js` à la racine sont **construits** : ne jamais les modifier à la main.

| Où | Quoi |
|---|---|
| `source/ordre.txt` | fichiers de la page, dans l'ordre |
| `source/modules.json` | parties chargées à la demande : labs, bibliothèque, Windows Server… |
| `source/moteurs.json` | moteurs des simulateurs : **jamais** `document`, `window` ni `localStorage` |
| `source/js/modules/labs/1*-linux-*.js` | machine Debian 12 simulée (`LinuxSim`) : système, bash, fichiers, texte, comptes, services, paquets, réseau, disques, puis un fichier par serveur : DNS (`1j`), DHCP (`1k`), Samba (`1l`), MariaDB (`1m`), PHP et GLPI (`1n`), certificats (`1o`), fail2ban (`1p`), logrotate et journaux (`1q`), mises à jour (`1r`). Un serveur = `DEMONS['nom.service']`, qui lit ses réglages dans `verif` et garde le résultat dans `eff` (enregistré en JSON). Nouvelle commande : `X.cmd.nom = io => code`, son nom dans `BIN`, `SBIN` ou `X.PROGS` (ou dans son paquet, `X.PAQUETS`), son aide dans `X.HELP`. Nouveau comportement du shell : un script de plus dans `outils/tests/bash_vrai.txt`. vim : `1i-linux-vim.js`, comparé au vrai par `outils/tests/vim_vrai.py` (un cas de plus dans `vim_vrai.txt`) |
| `source/js/modules/labs/4-cisco-moteur.js`, `4a-cisco-complements.js` | simulateur Cisco (`CiscoSim`), sans page. Nouvelle commande : `add(mode, 'motif', (N, d, args) => sortie, 'router' ou 'switch')` dans `4a-` ; ses réglages vont dans `d.plus`. Une vraie commande non simulée se déclare dans `VRAI` (ou `VRAI_PC`), une ligne acceptée sans effet dans `SANS` : la page « Ce qui est simulé » (`9-ce-qui-est-simule.js`) se remplit toute seule, seuls `ECARTS` et `DOCS` y sont écrits à la main. `CiscoSim.charge(N, id, texte)` rejoue une configuration entière. Tests : `test_cisco_complements.js`, `simule_page.py` |
| `source/js/modules/labs/7a-comparer-configuration.js`, `7b-expliquer-un-ecart.js`, `7c-fenetre-comparaison.js` | « Comparer une vraie configuration » : calcul (`CompareIOS`), phrases et corrections (`ExpliqueIOS`, un réglage = une ligne de `REGLES`), fenêtre (`CompareUI`). Le lab résolu vient de `5b-cisco-modeles.js` (labs Cisco : une solution par lab, obligatoire pour un nouveau lab) ou de `sol` (Monter un réseau). Un écart n'est une erreur que s'il empêche un objectif. Le texte collé n'est jamais enregistré. Tests : `test_comparer.js` (abîme chaque réglage de chaque lab, puis joue la correction proposée), `comparer_page.py` |
| `source/js/modules/labs/4b-securite-switch.js`, `7-securite-des-switchs.js` | protections d'un switch (DHCP snooping, inspection ARP, BPDU guard, port-security, ports coupés), puis leurs quatre labs. Modèle d'un lab complet : `notion`, objectif `[consigne, vérification, méthode, réponse, {q: question, d: N => retour précis}]`, `piege`, `vrai`, `rnd` avec `sans: 1` (variante sans aide), `sol.puis` (étapes suivantes de la solution). La mémoire du switch (`d.sec`) n'est jamais une configuration |
| `source/js/modules/labs/4c-administrer.js`, `7-administrer-le-reseau.js`, `7c-serveur-administration.js` | NTP, Syslog, SNMP et TFTP (moteur `ADM`), leurs quatre labs (même format que ceux des switchs), et les onglets « Journal reçu », « Supervision », « Fichiers » d'un serveur. Réglages dans `d.plus` (ntp, tz, st, log, snmp) ; `d.adm`, `d.clkOff` et `d.clkBoot` ne sont jamais une configuration. Pour juger une coupure, un lab rétablit d'abord le lien dans sa copie |
| `source/js/modules/labs/4d-ipv6.js`, `7-reseau-ipv6.js`, `7d-fenetre-ipv6.js` | IPv6 : moteur (`CiscoSim.V6`), quatre labs, et la partie IPv6 des fenêtres (PC, DHCPv6 d'un serveur, interfaces). Réglages dans `d.plus.v6` et `i.v6` (routeur), `d.v6` (adresse fixe d'un poste ; absent = automatique), `d.d6` (DHCPv6). Adresses reçues, routes et voisins se recalculent avec `V6.monte(N)` : ne jamais les enregistrer |
| `source/js/modules/labs/4e-vpn.js`, `7-reseau-vpn.js`, `7e-fenetre-vpn.js` | VPN : moteur (`CiscoSim.VPN` : IPsec par crypto map, IKEv2 et interface Tunnel, GRE, WireGuard), trois labs, onglet « VPN » d'un poste ou d'un serveur. Réglages dans `d.plus.vpn`, `i.cmap` et `i.tun` (routeur), `d.wg` (poste) ; `d.vpnm` (échanges, compteurs) n'est jamais une configuration. Le moteur compare les réglages des deux côtés, puis envoie un vrai paquet porteur. `VPN.dit(N, k)` écrit la phrase de chaque échec : une nouvelle cause = une phrase de plus. Tests : `test_vpn.js`, `test_labs_vpn.js` (casse chaque réglage), `vpn_page.py` |
| `source/js/modules/labs/4f-pannes-reseau.js`, `7-pannes-combinees.js` | pannes : messages de console (boucle, VLAN natif différent, adresse en double) et état d'une plage DHCP (`CiscoSim.plageDhcp`) ; le calcul est dans `4-` (`tempetes`, `natifs`, `memes`). Quatre labs où plusieurs pannes existent en même temps : une version = une liste de pannes (`V1` à `V4`), un ticket par panne. `suivi(start, f)` : le retour est muet tant que rien n'a changé, puis dit ce qui a avancé, jamais la cause ; les causes sont dans le bilan. `S.surveille` après un geste sur le plan range aussi les messages. Tests : `test_pannes_reseau.js`, `test_labs_pannes.js` (toutes les versions), `pannes_reseau_page.py` |
| `source/js/modules/labs/7-routes-au-hasard.js` | routes statiques au hasard : cinq niveaux, un réseau tiré d'un nombre (`v.c`), famille `has`. `juge(N, X, r)` relit chaque ligne tapée : juste ou fausse, rien entre les deux, avec la raison et la commande qui corrige. Un exercice qui rend `corrige: N => …` a le bouton « Corriger » (`8-`) : l'ouvrir compte comme un indice, ouvrir une commande comme une réponse, rien après la réussite. Tests : `test_routes.js` (chaque erreur, sur chaque routeur, puis la correction proposée), `routes_page.py` |
| `source/js/modules/labs/5c-inspecteur.js`, `5d-fenetre-inspecteur.js` | inspecteur de paquets : étapes d'un paquet (`InspecteurIOS.suit`), puis l'affichage, commun à « Monter un réseau » et aux labs Cisco (`InspecteurUI.monte`). Il ne recalcule rien : `deliver` (`4-`) note ses décisions (`note(…)`, option `notes` de `CiscoSim.ping`). Une nouvelle décision du moteur = une `note` de plus, et sa phrase dans `5c-`. Tests : `test_inspecteur.js` (chaque lab, résolu et abîmé), `inspecteur_page.py` |
| `source/js/base/lecture-config.js` | `LectureIOS`, le seul lecteur de configuration collée (Atelier, NAT, examens). Test : `test_lecture.js` |
| `source/js/modules/winsrv/` | serveur Windows simulé : annuaire (`1-`, `WsAD`), réseau, DNS, DHCP et poste client (`1a-`, `WsNet`, état dans `A.net`), analyseur PowerShell 5.1 (`2-`), valeurs et types (`2a-`), affichage (`2b-`), fichiers du disque C: (`2c-`, `WsFs`), droits NTFS, partages et lecteurs réseau (`2d-`, `WsDr`), stratégies de groupe (`2e-`, `WsGpo`), exploitation (`2f-`, `WsEx` : horloge du labo, journaux, tâches, sauvegarde, corbeille), mises à jour (`2g-`, `WsMaj` : WSUS et l'agent de chaque poste, état dans `A.maj`), Hyper-V (`2h-`, `WsHv`, état dans `A.hv`), pare-feu (`2i-`, `WsPf`), délégation de contrôle (`2j-`, `WsDel` : droits posés sur une OU, dans `o.dl`), messagerie (`2k-`, `WsMel`, état dans `A.mel`, seulement dans `wsmail`), interpréteur (`3-`, `WsSh.Shell`), commandes (`3a-` générales, `3b-` annuaire, `3c-` réseau et rôles, `3d-` droits et partages, `3e-` GPO, `3f-` exploitation, `3g-` WSUS, `3h-` Hyper-V, `3i-` pare-feu, `3j-` annuaire depuis le poste et `dsacls`), missions (`4-`), labs complets (`4a-` PowerShell, `4c-` réseau, `4d-` partages, `4e-` GPO, `4f-` exploitation, `4g-` mises à jour et virtualisation, `4h-` pannes, `4i-` sécurité, `4j-` comptes d'administration, `4k-` hameçonnage), éditeur de script (`4b-`), page (`5-`), fenêtres DNS, DHCP et poste (`5a-`, `WsFen`), fichiers et Explorateur (`5b-`, `WsFic`), gestion et éditeur de GPO (`5c-`, `WsGpm`), événements, tâches, services et sauvegarde (`5d-`, `WsExp`), WSUS et Windows Update du poste (`5e-`, `WsFma`), Gestionnaire Hyper-V (`5f-`, `WsFhv`), pare-feu (`5g-`, `WsFpf`), assistant de délégation, onglet Sécurité et outil d'annuaire du poste (`5h-`, `WsFco`), messagerie (`5i-`, `WsFme`). L'heure se lit par `WsAD.now()`, jamais `Date.now()`. Nouvelle commande : `def('Verbe-Nom', paramètres, function* …)` ; type `q` pour une taille (`2GB`), option `chem` pour un programme qui se lance par son chemin complet. Nouveau comportement : un script de plus dans `outils/tests/ps_vrai.txt`, joué aussi par le **vrai** Windows PowerShell du PC (série `ps_vrai`, en français seulement ; rien n'est vérifié ailleurs) |
| `source/donnees/` | QCM, questions ouvertes, fiches, référentiel de compétences, contrôlés à la construction |
| `source/page/`, `source/css/` | une page HTML par rubrique, les styles. `0-jetons.css` : toutes les couleurs, tailles et espacements |
| `source/js/base/` | progression, téléchargements, chargement à la demande, composants communs |
| `source/js/app/` | une rubrique par fichier |
| `source/js/parcours/` | leçons et mises en situation |
| `source/js/modules/` | simulateurs, labs, atelier, examens |
| `source/js/modules/pme/` | l'entreprise simulée : `1-pont.js` (relie réseau, Windows et Linux : `Pont.va`, `Pont.web`), `2-entreprise.js` (la PME, sa documentation, `PME.neuve/sauve/ouvre`), `2b-journal.js` (`Journal` : questions, hypothèses, tests et changements, notés seuls), `3-tickets.js` (déroulement d'un ticket, `sante`), `3a-` à `3c-` et `3e-` (les tickets), `escalade` (passer la main), `4-demarche.js` (`Demarche.note`), `5-page.js` (accueil, fiche du ticket, écrans prêtés). Chaque simulateur appelle `H.fait(machine, commande)` après une commande, un test ou une fenêtre ouverte ; un changement se voit en comparant deux `Journal.empreinte(p)`, jamais d'après la commande. État : `tssr2-pme` |
| `source/js/hors-ligne/` | `sw-appli.js` (l'appli) et `sw-cours.js` (devient `sw.js`, le site de cours) |

**Progression** (`js/base/progression.js`) : elle ne doit **jamais** être perdue.
- Clés `tssr2-…`, toujours nommées par `PROG.nom()`. Les anciennes clés `tssr-…` ne sont ni lues ni effacées.
- Changer le format = augmenter `FORMAT`, ajouter une étape dans `ETAPES`, et un test.

**Sécurité**
- Tout texte tapé, collé ou importé passe par `esc()` avant `innerHTML` ; un nombre enregistré s'affiche avec `+x`.
- La construction pose une politique de sécurité : pas de script en ligne ajouté après coup, pas d'`eval`, pas de `onclick="…"` dans le HTML, pas de fichier venu d'un autre site.

**Vitesse** : ne pas lire une taille (`offsetWidth`, `scrollHeight`…) juste après avoir modifié la page. Utiliser `LabUI.bas()`. Pas de règle CSS `:has()` sur `body` ou `.pane` : elle ralentit chaque changement de page (`Volet.labo()` pose une classe).

## Formats
- QCM : `{t: thème, s: source, q, o: [bonne réponse, 3 fausses], e: explication, x: [pourquoi chaque fausse], n: niveau 0 à 5}`. Les leçons désignent les questions par leur numéro : ajouter **à la fin** d'un thème.
- Question ouverte : `{t, s, q, r: modèle, p: [[point attendu, [mots-clés]]], n}`.
- Fiche : `{t, src, intro, blocs: [[titre, [points]]], pieges}`.
- Lab Cisco ou Linux : tâche = `[consigne, solution, vérification, rappel, commandes par appareil, constat]` (les trois derniers sont facultatifs ; constat = la phrase affichée quand l'objectif est validé). Rien n'est validé au départ, tout l'est avec la solution : les tests le vérifient.
- Lab Linux complet (`js/modules/labs/2a-…` à `2e-…`, modèle des prochains labs) : contexte, notion, schéma de 33 caractères de large au plus, objectifs en résultat attendu, bilan, sources, et `vals` : trois jeux de valeurs, la version guidée puis deux variantes sans aide. Chaque objectif a en plus `.q` (question qui oriente) et `.d(st)` (ce qui est faux dans l'état de la machine, '' sinon). `outils/tests/test_labs_linux.js` joue dans les trois versions le modèle, une autre solution valable, le lab vide et chaque erreur classique : un nouveau lab y ajoute les siens.
- Lab PowerShell complet (`winsrv/4a-powershell-labs.js`) : même contenu qu'un lab Linux complet. Objectif = `{t: résultat attendu, qu: question, m: méthode, s: [fichier, texte] ou p: commande, x: explication, ck(A): atteint ?, d(A): ce qui est faux, c: constat}`. `essai(A, code)` joue le script de l'élève sur une **copie** du serveur : on juge le résultat, jamais le texte. Tests : `outils/tests/test_labs_ps.js` et `ps_page.py`.
- Lab réseau Windows (`winsrv/4c-labs-reseau.js`) : pareil, avec `vues` (fenêtres montrées), et dans un objectif `g` (chemin à la souris), `L` : `[['srv' ou 'cli', commandes, réponses tapées]]`, `essai(A)` (geste sans commande). Le poste se lit et se règle par `WsNet.poste(A)`. Tests en plus : `reseau_page.py`, à la souris.
- Lab de partages (`winsrv/4d-labs-partages.js`) : pareil. `L` accepte aussi `['ouvre', compte]` (ouvrir sa session sur le poste) et `['ses', commandes]` (sa console) ; `refus: 1` si l'objectif provoque un accès refusé ; `expl: 1` ouvre le poste sur l'Explorateur, `dos` choisit le dossier montré, `lu` date les sources. Les droits se jugent par `WsDr.acces(A, compte, chemin, geste, partage)`, un essai fait depuis le poste par `WsDr.vuPar`. Tests : `test_droits.js` (règles) et `droits_page.py` (à la souris, chaque geste comparé à sa commande).
- Lab de GPO (`winsrv/4e-labs-gpo.js`) : pareil. On juge ce que chaque compte reçoit (`WsGpo.resultat`) et ce que le poste a appliqué (`cli.gp`). Un paramètre de plus = une ligne dans `DEFS` (`2e-`) **et** son effet visible sur le poste (`5c-`). Tests : `test_gpo.js` (règles) et `gpo_page.py` (à la souris, chaque geste comparé à sa commande).
- Lab d'exploitation (`winsrv/4f-labs-exploitation.js`) : pareil. `heure: 1` montre l'horloge du labo, `['nuit']` dans `L` fait passer la nuit. Une tâche se juge en la lançant sur une copie du serveur (`sonde`). `WsEx.jadis(A, date, geste, {q, poste, ip})` prépare un événement passé. Tests : `test_exploit.js` (règles) et `exploit_page.py` (à la souris, chaque geste comparé à sa commande).
- Lab de mises à jour ou de virtualisation (`winsrv/4g-labs-virtu.js`) : pareil. `['vm', [geste, machine, …], phrase]` dans `L` est un geste fait dans la machine virtuelle (`WsMis.vm`) : il n'a pas de commande Hyper-V, et l'appli le dit. Ce qui s'est passé dans une machine se lit dans son journal `jl`. `WsMaj.ajoutePC` ajoute un poste au parc. Tests : `test_virtu.js` (règles) et `virtu_page.py` (à la souris, chaque geste comparé à sa commande).
- Lab de panne Windows (`winsrv/4h-labs-pannes.js`) : pareil. `CAUSE` change la panne, l'aide et la réparation d'une version à l'autre. Un service se lit et se règle par `WsEx.services`, jamais en touchant `svc`. Test : `pannes_page.py` (à la souris, chaque geste comparé à sa commande).
- Preuve de maîtrise d'un lab Linux ou PowerShell : `pr: [{d: jour, h: aide 0, 1, 2 ou null, v: variante}]`. Les savoir-faire prouvés sont dans `competences.json`, nulle part ailleurs.
- Preuve d'une autre activité : `PREUVE(genre, id, aide, {v, m, k})`, une fois par passage réussi (`m` = niveau au plus, `k` = seuls savoir-faire prouvés). Exercice tiré au hasard : `SERIE(genre, id, juste)`, longueur dans `series` de `competences.json`. Chaque aide ouverte appelle `AIDE(genre, id, variante)` : le même exercice refait le jour même s'arrête à « Guidé ». Un niveau ancien est « à vérifier » (`MVIEUX`), jamais baissé. Tests : `preuves_page.py` joue chaque activité.
- Référentiel (`source/donnees/competences.json`) : `savoirs` (`id`, `n` nom, `c` compétences du titre 0 à 9, la principale d'abord, `pre` prérequis directs), `genres` et `plafonds` (niveau le plus haut qu'une activité peut prouver), `themes` (savoir-faire par défaut d'un thème de questions), `activites`, `sans` (activité sans savoir-faire, et pourquoi), `jamais` (jamais proposées), `retires` (exercice retiré de l'appli : `[nom, savoir-faire]`, pour que ses réussites comptent toujours). Une question d'un autre savoir-faire que son thème porte `k`. Une panne déclare aussi `diag` : sa fiche ne nomme alors pas la cause.
- Ce qui bloque (`js/app/24c-ce-qui-bloque.js`) : `objectifs` de `competences.json` donne le savoir-faire de chaque objectif d'un lab, dans l'ordre, `-` pour un résultat ; sans cette ligne, tous valent le premier savoir-faire déclaré. Un lab appelle `BLOQUE.aide(genre, id, objectif, atteints, élément)` quand la réponse est ouverte, `BLOQUE.teste` quand un test échoue, `BLOQUE.leve` à chaque vérification, `BLOQUE.fin` après la preuve. Ailleurs : `BLOQUE.note(genre, id, savoir-faire)`. Une panne ne nomme jamais sa cause avant d'être réparée. Test : `cause_page.py`.
- Séance du jour (`js/app/38-seance-du-jour.js`) : `priorites()` choisit les savoir-faire à reprendre, `planSteps()` répartit le temps et écrit la phrase (`pq`). Toute modification passe par `seance_page.py` : son élève simulé doit finir le parcours en 30 min, 1 h et 2 h par jour.
- Test de positionnement (`js/app/26a-positionnement.js`) : une leçon validée porte `po` (jour) dans `S.parc.r` ; ce qu'il lui reste à pratiquer se lit par `parcReste(o)`, jamais directement dans `o.x.p`. Test : `positionnement_page.py`.
- Nouveau lab ou renommé : mettre à jour la liste courte `LABT` (`js/app/00-demarrage.js`, `v: 1` s'il a des variantes), `activites` et `objectifs`.
- Ticket de niveau technicien (`niv: 2`, `pme/3e-tickets-technicien.js`) : `h` peut être une liste (deux pannes), `esc: 'fai'` et `rep` quand la panne est chez le fournisseur, `piste` (ce que dit Alice, sans la cause ni la commande). `Tickets.escalade` contrôle le message ; la note a un sixième critère. Compléter `A`, `F` et `NOMME` dans `test_technicien.js`, et `technicien_page.py` pour l'écran. SRV-DC1 garde son adresse et sa passerelle : le simulateur ne permet pas de les changer, donc pas de panne là.
- Matinée au support (`pme/3d-matinee.js`, page dans `5a-matinee-page.js`) : un scénario = trois tickets existants avec leurs causes possibles, l'appelant, l'heure, l'impact et l'urgence vrais, le message et la réponse à « qu'est-ce qui presse ». Le temps vient de `COUT`, jamais de la montre ; une conséquence vient de `casse(p)`, jamais d'un tirage. Tous les mélanges de causes doivent se réparer (`test_matinee.js`). Un message ne nomme jamais la cause.
- Ticket de l'entreprise (`Tickets.ajoute({…})`, format complet en tête de `pme/3-tickets.js`) : questions, gestes demandés à la personne, hypothèses (`te` reconnaît les tests utiles), quatre étapes avec trois niveaux d'aide, notion, sources, bilan, et `C`, les pannes : `pose`, `sol`, `h` (la bonne hypothèse), `z` (zones du journal où la réparation est normale), textes et mots attendus. Le déclarer aussi dans `LABT.pme` et `activites.pme`. `test_entreprise.js` joue pour chaque panne la solution modèle, une autre solution, rien, et l'erreur classique : compléter `A2`, `F2`, `NOMME` et `UT`.

## À lire au besoin
- `docs/feuille-de-route.md` : où on en est, questions à trancher. **À tenir à jour.**
- `docs/decisions.md` : choix faits et pourquoi. Y noter les nouveaux.
- `docs/doublons.md` : tri des contenus lors de la fusion.
- `docs/historique.md` : ancien `CLAUDE.md`, long et en partie périmé. Y chercher un mot plutôt que le lire en entier.
