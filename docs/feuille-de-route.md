# Feuille de route

Ordre : 0, 1, 2, 4 (Linux), 5 (Windows Server), 3, 6, 7, 8, 9, 10. Le 11 est en pause.
Un chantier à la fois ; accord de Dimitri avant de passer au suivant et avant toute publication.

## Chantier 0 : une seule appli (branche `chantier-0/source-unique`)

- [x] Sauvegarde des écrits personnels (hors dépôt)
- [x] Source unique : `source/` + `outils/construire.py`. Preuve : avant toute fusion, la construction redonnait la version du 22/12 octet pour octet (SHA-256 `50d4f817…`)
- [x] Fusion : 130 QCM, 9 questions ouvertes, 7 fiches, 5 examens blancs ECF, NAT / PAT, droits et serveurs Windows, lab Cisco « NAT dynamique avec un pool »
- [x] Une commande de test sans Node : `python outils/tests/jouer.py`
- [x] Doublons comparés : voir `docs/doublons.md`. Tri accepté
- [x] Oublis de la fusion de `main` repris : Atelier (18 labs Packet Tracer, vérification, mode examen, schémas), DHCP par serveur en séance 2, commandes Cisco (`docs/doublons.md`)
- [x] Mobile retiré (tiroir, touches virtuelles, QR codes, styles petits écrans) ; téléphone = « Conçue pour PC »
- [x] Appli installable et hors ligne, version visible, mise à jour sur accord (page « Hors ligne »)
- [x] Départ à zéro : nouvelles clés `tssr2-…`, format numéroté, copie avant chaque mise à jour ; les anciennes clés `tssr-…` restent intactes
- [x] Tests hors ligne automatiques, appli et site de cours
- [x] Polices : celles de Windows (Segoe UI, Consolas), rien à télécharger
- [x] `source/js/modules/qr/qr.js` supprimé (accord de Dimitri)
- [x] Repris de `main` : schéma dessiné des labs Cisco, prérequis expliqués de la Bibliothèque (`docs/doublons.md`)
- [x] Essai de Dimitri dans Edge, puis version 2.0.0 publiée avec son accord (23/12/2026)
- [x] Ancien code repris supprimé : `outils/atelier`, `soirs`, `vmlabs`, `vendor`, `linux_sim.js`, `build_entrainement.py`
- [x] `outils/cisco_sim.js` et `ciscolib` repris puis supprimés
- [x] `outils/simu` et `tests/test_simu.js` supprimés le 28/12/2026, une fois repris
- [x] Supprimer `entrainement.frag.html` (fait en 2.49.0) : Fiche J-1, Plan de révision, Mon rythme du soir

`entrainement.html`, `js/`, `sw-appli.js` et `sw.js` à la racine sont construits : ne pas les modifier à la main.

## Chantier 1 : fondations techniques (branche `chantier-1/fondations`)

- [x] Mesures avant et après (`outils/tests/mesures.py`) ; terminaux environ 30 % plus rapides
- [x] Moteurs séparés de l'interface (`source/moteurs.json`), testés seuls dans un Worker et sous Node
- [x] Données contrôlées : à la construction (`construire.py`) et dans l'appli (`tests/donnees.js`)
- [x] Politique de sécurité du contenu ; code piégé tapé et importé sans effet (`tests/securite.py`)
- [x] Accessibilité (`tests/accessibilite.py`) : noms, étiquettes, contraste, titres, clavier
- [x] Copie automatique de la progression dans un dossier du PC, rappel hebdomadaire sinon
- [x] `CLAUDE.md` réduit à 6 Ko ; l'ancien est dans `docs/historique.md`
- [x] Tests sur GitHub : moteurs sous Node et 9 séries dans Chrome, réussis le 23/12/2026 (commit `e83e902`). Le contrôle « fichiers en ligne = source » ne tourne que sur `main` : pas encore vu
- [x] Essai de Dimitri dans Edge, le 23/12/2026 : « Tout marche »
- [x] Publication de la version 2.1.0, le 23/12/2026, avec son accord

Repris du chantier 0 : application installée, hors ligne, page « Hors ligne », mise à jour sur accord.

## Chantier 2 : refonte visuelle (branche `chantier-2/design`)
Validée en entier par Dimitri le 23/12/2026 et publiée en version 2.2.0.
- [x] Lot 1 : jetons du design, accueil, une leçon (« Ce qu'il y a dans un PC »), un lab (« Switch et VLAN »), Assistant à la place de Bip sur ces écrans. Validé le 23/12/2026.
- [x] Lot 2, prioritaire (demande de Dimitri, 23/12/2026) : disposition des labs en trois colonnes, consignes à gauche, schéma au centre, CLI à droite sur toute la hauteur, jamais sous le schéma.
  - [x] « Monter un réseau » (validé le 23/12/2026).
  - [x] Labs Cisco, Linux et Windows Server, avec `trois-colonnes.js`. Validé le 23/12/2026. L'Assistant remplace Bip dans les labs Linux.
- [x] Lot 3 : même design et même vocabulaire sur toutes les pages. Validé le 23/12/2026.
  - 41 « idées à retenir » réécrites (les 8 projets n'en ont pas), Bip retiré du QCM, encouragements et séries retirés, « Mon parcours » montre les 8 étapes par leur nom.
  - Tailles, arrondis et couleurs ramenés aux jetons. Restent à part : les fenêtres Windows simulées de « Droits et serveurs Windows », reprises au chantier 5.
- [x] Lot 4 : clavier et souris. Validé le 23/12/2026.
  - Les quatre terminaux : Ctrl+R, copier-coller de plusieurs lignes, Ctrl+C, menu du clic droit.
  - Annuler et rétablir dans les labs Cisco, Linux et Windows Server (40 pas), comme dans « Monter un réseau ».
  - « Monter un réseau » : sélection multiple, copier-coller d'appareils avec leurs câbles, clic droit sur le plan.
  - Liste des raccourcis avec F1. Clic droit sur une page du menu : l'ouvrir à côté ou dans une autre fenêtre.
  - Pas encore : le bureau Windows simulé de « Droits et serveurs Windows » (chantier 5).
- [x] Lot 5 : second écran pour toutes les pages. Validé le 23/12/2026. `consignes-autre-ecran.patch` (branche `version-22-12`) n'est plus utile : « Détacher » le remplace.
  - La fenêtre s'ouvre à sa dernière place, ou sur le second écran. Le bouton dit ce qu'elle affiche : y envoyer une page, échanger, ramener, fermer.
  - Leçon dans la seconde fenêtre : l'exercice s'ouvre dans la première.
  - La progression de tous les modules est partagée entre les deux fenêtres (avant, l'une pouvait effacer ce que l'autre venait d'enregistrer).
  - Reste à essayer sur un vrai second écran : les tests n'en ont qu'un simulé.

## Chantier 4 : Linux (branche `chantier-4/linux`)

- [x] Lot 1 : le moteur. Machine Debian 12 simulée, vrai interpréteur bash (variables, guillemets, tubes, redirections, `if`, `for`, `while`, `case`, fonctions, scripts), 150 commandes environ, comptes lus dans `/etc/passwd`, `sudo` avec mot de passe et `/etc/sudoers`, processus, éditeur nano. Les 6 labs d'avant marchent dessus, les labs commencés sont repris. Validé et publié en 2.3.0 le 23/12/2026.
- [x] Lot 2, publié en 2.4.0 le 23/12/2026 : services, journaux, paquets, Apache et Nginx, réseau, pare-feu, SSH vers une deuxième machine, disques, LVM, tâches planifiées, ACL, reliés entre eux : une faute dans un fichier de configuration empêche le service de démarrer, le journal donne la ligne, le port disparaît de `ss`.
- [x] Lot 3, publié en 2.5.0 le 23/12/2026 : cinq labs complets (site Apache, dossier partagé, clé SSH, disque, service en panne), chacun avec notion, trois niveaux d'aide comptés dans la maîtrise, retour précis, bilan et deux variantes sans aide.
- [x] Lot 4, publié en 2.6.0 le 23/12/2026 : `vim` dans le terminal, et six labs complets (vim, script, tâches planifiées, sauvegarde, LVM, pare-feu). 17 labs sur les 30 prévus.
- [x] Lot 5, publié en 2.7.0 le 23/12/2026 : serveurs DNS, DHCP, Samba et MariaDB simulés, et cinq labs complets (serveur de noms, distribution des adresses, partage pour PC Windows, base d'une application, récupération d'une table effacée). 22 labs sur les 30 prévus.
- [x] Lot 6, publié en 2.8.0 le 23/12/2026 : GLPI, HTTPS, fail2ban et rotation des journaux simulés, et huit labs complets (installer GLPI, site en HTTPS, bloquer les essais de mots de passe, serveur négligé à remettre au propre, puis quatre pannes : disque plein, réseau coupé, compte bloqué, GLPI en panne). 30 labs sur les 30 prévus.

## Chantier 5 : Windows Server (branche `chantier-5/windows-server`)

- [x] Lot 1, publié en 2.9.0 le 23/12/2026 : PowerShell 5.1 complet (objets, pipeline, CSV, fonctions, erreurs, journal), comparé au vrai PowerShell du PC ; éditeur de script, onglet Fichiers, six labs complets.
- [x] Lot 2, publié en 2.10.0 le 24/12/2026 : DNS, DHCP et jonction au domaine, avec le poste client. Fenêtres DNS, DHCP et poste, deux consoles (serveur et poste), trois labs complets.
  - La console de la personne connectée, qui manquait ici, est arrivée au lot 3 (utile pour `gpresult`, lot 4).
- [x] Lot 3, publié en 2.11.0 le 24/12/2026 : partages, droits NTFS, accès effectif, lecteurs réseau. Fenêtre Fichiers du serveur, Explorateur et console de la personne connectée sur le poste, trois labs complets (`wspartage`, `wsacces`, `wslecteur`).
- [x] Lot 4, publié en 2.12.0 le 24/12/2026 : stratégies de groupe. Liens, ordre, héritage, blocage, « Appliqué », filtrage, délégation, `gpupdate`, `gpresult`, module PowerShell GroupPolicy. Fenêtres de gestion et éditeur, effets visibles sur le poste, lecteur réseau par GPO, trois labs complets (`wsgpo`, `wsfiltre`, `wsgpopanne`).
- [x] Lot 5 : exploitation, en deux parties.
  - [x] Partie A, publiée en 2.13.0 le 24/12/2026 : journaux d'événements, planificateur de tâches, Sauvegarde Windows Server, sauvegarde des GPO, corbeille Active Directory, horloge du labo. Trois labs complets (`wssauve`, `wstache`, `wsenquete`).
  - [x] Partie B, publiée en 2.14.0 le 24/12/2026 : WSUS, page Windows Update du poste, Hyper-V (commutateurs, machines, points de contrôle, export). Trois labs complets (`wswsus`, `wshyperv`, `wspoint`). Vitesse comparée à la 2.13.0 sur un PC chargé : pas plus lente. La mesure sur un PC au repos reste à faire.
- [x] Lot 6, publié en 2.15.0 le 24/12/2026 : pannes et rangement des doublons, fenêtre « Services », trois labs de panne en trois versions (`wsmatin`, `wssession`, `wscoupure`), 26e série de tests `pannes_page`.
  - Mission S7 retirée avec l'accord de Dimitri. S5 reste jusqu'à la reprise de la promotion en contrôleur de domaine (voir `docs/doublons.md`).

## Chantier 3 : moteur de compétences (branche `chantier-3/competences`)

- [x] Lot 1, publié en 2.16.0 le 24/12/2026 : référentiel de 81 savoir-faire reliés aux 10 compétences du titre, avec prérequis ; chaque question et activité déclare ce qu'elle prouve ; niveau calculé par savoir-faire ; page « Mes compétences » ; accueil corrigé ; 27e série de tests `competences_page`.
- [x] Lot 2, publié en 2.17.0 le 24/12/2026 : toutes les activités notent le jour et l'aide (journal `S.pr`), un niveau ancien passe « à vérifier » (30 jours, 90 pour « Confirmé »). L'appli peut prouver « Confirmé » pour 50 savoir-faire sur 81, « Autonome » au plus pour 5, « Guidé » pour 9, « Notions » pour 17. Pas testé en vrai : la preuve de la partie Packet Tracer d'un examen blanc.
- [x] Lot 3, publié en 2.18.0 le 24/12/2026 : chaque objectif de lab est relié à un savoir-faire ; quand un exercice coince, l'appli nomme le savoir-faire en cause et renvoie vers une pratique ; « Ce qui te bloque » en tête de « Mes compétences » ; 29e série de tests (`cause_page`). Correctif 2.18.1, publié le 24/12/2026 : terminer un examen de l'Atelier ou d'une mission Windows provoquait une erreur, et un examen blanc sans rien de collé notait des blocages.
- [x] Lot 4, publié en 2.19.0 le 25/12/2026 : la séance du jour part de ce qui bloque, de ce qui est à vérifier et de ce qui peut être confirmé, puis avance dans le parcours ; une phrase dit pourquoi, sur l'accueil et dans « Séance du jour » ; 30e série de tests (`seance_page`), avec un élève simulé jusqu'au bout du parcours.
- [x] Lot 5, publié en 2.20.0 le 25/12/2026 : test de positionnement facultatif, par étape. Quatre réponses justes valident une leçon ; il reste à la prouver par une pratique sans aide. 31e série de tests (`positionnement_page`).

Savoir-faire sans pratique dans l'appli (questions seulement) : réseaux, matériel, numération, cloud, Entra ID, téléphonie, veille, IA, messagerie, registre… La page le dit.

## Chantier 6 : réseau, la référence (branche `chantier-6/reseau`)

Constat du 25/12/2026, avant de commencer (détail dans `docs/decisions.md`) :

- Un seul simulateur Cisco (`4-cisco-moteur.js`) sert déjà aux labs Cisco, à « Monter un réseau » et au module NAT. Il reste trois lecteurs de configuration différents : le simulateur, l'Atelier avec les examens blancs, le module NAT.
- 324 commandes essayées sur un petit réseau : 142 comprises. Il manque surtout IPv6, NTP, Syslog, SNMP, TFTP, VPN, DHCP snooping, inspection ARP, mais aussi des commandes courantes : `show ip access-lists`, `show ip interface g0/0`, `username … privilege 15`, une route statique avec sa distance.
- Un `show running-config` dans la forme de Packet Tracer, rejoué dans le simulateur, est refusé sur 17 lignes.

Découpage :

- [x] Lot 1 (2.21.0) : la base. Un seul lecteur de configuration pour toute l'appli ; commandes courantes manquantes ; sorties comparées à la documentation Cisco ; page « Ce qui est simulé, ce qui ne l'est pas » ; un message clair quand une vraie commande n'est pas simulée ; les dix exercices de DHCP réécrits avec un serveur dans le réseau des postes.
- [x] Lot 2, publié en 2.22.0 le 25/12/2026 : bouton « Comparer une vraie configuration » dans les labs Cisco et « Monter un réseau ». On colle un `show running-config`, l'appli dit quels objectifs tiennent, explique chaque écart et donne la correction.
- [x] Lot 3, publié en 2.23.0 le 25/12/2026 : inspecteur de paquets. Dans « Monter un réseau » et les labs Cisco, on arrête le temps et on suit un paquet d'un appareil à l'autre : ce que chacun lit, décide et change, avec la ligne de la table utilisée. L'échec s'arrête là où il se produit.
- [x] Lot 4, publié en 2.24.0 le 25/12/2026 : sécurité des switchs. DHCP snooping, inspection ARP, BPDU guard, port-security complétée, ports coupés et reprise automatique ; quatre labs complets (notion, trois niveaux d'aide, retour précis, variante sans aide) ; six questions ; un savoir-faire « Protéger les prises d'un switch ».
- [x] Lot 5, publié en 2.25.0 le 25/12/2026 : administrer. NTP, Syslog, SNMP (versions 2c et 3) et sauvegarde TFTP sur routeurs, switchs et serveurs ; quatre labs complets ; six questions ; un savoir-faire « Suivre et sauvegarder les appareils du réseau » ; comparaison de configuration étendue à ces réglages ; 36e série de tests `admin_page`.
- [x] Lot 6, publié en 2.26.0 le 25/12/2026 : IPv6. Adresses, SLAAC, DHCPv6, routes et OSPFv3 sur routeurs, PC et serveurs ; quatre labs complets ; comparaison d'une vraie configuration IPv6.
- [x] Lot 7, publié en 2.27.0 le 28/12/2026 : VPN. Site à site (IPsec avec crypto map, puis IKEv2 avec interface Tunnel et OSPF) et accès distant (WireGuard) ; trois labs complets ; six questions et une question ouverte ; un savoir-faire « Relier des sites et des postes par un VPN » ; inspecteur de paquets et comparaison de configuration étendus aux VPN ; 38e série de tests `vpn_page`.
- [x] Lot 8, publié en 2.28.0 le 28/12/2026 : pannes réalistes et combinées. Boucle entre switchs, VLAN natif différent, adresse en double et plage DHCP épuisée simulées ; quatre labs de pannes combinées, vingt versions ; liste des adresses données par un serveur DHCP ; 39e série de tests `pannes_reseau_page`. Doublons listés dans `docs/doublons.md`, rien de supprimé.
- [x] Doublons, publié en 2.28.1 le 28/12/2026 : labs Cisco `eigrp4` et `dep3` retirés le 28/12/2026, avec l'accord de Dimitri.
- [x] Lot 9, publié en 2.29.0 le 28/12/2026 : routes statiques au hasard, demande du 14/12/2026. Cinq niveaux dans « Monter un réseau », un réseau différent à chaque fois, chaque ligne corrigée avec sa raison ; 40e série de tests `routes_page`.
- [x] Ménage : `outils/simu` et `tests/test_simu.js` supprimés le 28/12/2026, avec l'accord de Dimitri.

## Chantier 7 : les bases de sécurité (branche `chantier-7/securite`)

Pas de parcours à part : chaque notion se travaille dans un lab. Inventaire du 28/12/2026 :

| Notion | Déjà travaillée | Manque |
|---|---|---|
| Mots de passe solides | GPO de mot de passe et de verrouillage (`ws:wsgpopanne`), fail2ban, clés SSH | rien, depuis le lot 2 |
| Moindre privilège | AGDLP, NTFS, partages, sudo (`linux:audit`), `ws:audit` | rien |
| Compte d'administration séparé | `ws:wsadmin`, questions | rien |
| Départ d'un salarié | `ws:depart` (mission courte), `ws:wsdepartadm` (administrateur) | rien |
| SSH, ports, ACL, visiteurs | `cisco:secu`, `net:l-ssh`, `net:secu`, `net:l-psec`, `net:l-acl`, `net:wifi`, `net:wifip` | rien |
| Pare-feu simple | Linux (`linux:parefeu`), réseau (`net:dmz`), Windows (`ws:wspare`) | rien |
| Services inutiles | Linux (`linux:audit`), Windows (`ws:wspare`) | rien |
| Mises à jour | WSUS (`ws:wswsus`), Linux (`linux:maj`) | rien |
| Sauvegarde et restauration testée | `linux:sauve`, `linux:bsauve`, `ws:wssauve` | rien |
| Hameçonnage | `ws:wsmail` (trier, couper l'accès, prévenir), neuf questions, une question ouverte | rien, depuis le lot 3 |

- [x] Lot 1 (2.30.0) : `ws:wspare` (pare-feu et services inutiles d'un serveur Windows, fenêtre « Pare-feu » et commandes `NetFirewall`), `linux:maj` (dépôt de sécurité, noyau, `unattended-upgrades`), sept questions
- [x] Publication de la 2.30.0, le 28/12/2026, avec l'accord de Dimitri
- [x] Lot 2 (2.31.0) : `ws:wsadmin` (compte séparé, groupes imbriqués, délégation au support, session interdite sur les postes), `ws:wsdepartadm` (comptes, session, tâches, mots de passe partagés, compte caché), huit questions, savoir-faire « Protéger les comptes d'administration »
- [x] Publication de la 2.31.0, le 28/12/2026, avec l'accord de Dimitri
- [x] Lot 3 (2.32.0) : `ws:wsmail` (sept messages à trier avec une preuve, compte volé, règle de transfert, quarantaine, alerte, compte rendu), fenêtre « Messagerie », huit questions ajoutées et une réécrite, 43e série de tests `messagerie_page`
- [x] Vérification du chantier, le 28/12/2026 : chaque ligne du tableau a au moins un lab qui la fait pratiquer
- [x] Publication de la 2.32.0, le 28/12/2026, avec l'accord de Dimitri
- [x] Correction (2.32.1) : le lab réseau `p-tout` était impossible une fois sur soixante, l'agence prenant le réseau des invités
- [x] Publication de la 2.32.1, le 28/12/2026, avec l'accord de Dimitri

## Chantier 8 : l'entreprise simulée (branche `chantier-8/entreprise`)

Découpage accepté par Dimitri le 28/12/2026 :

| Lot | Ce que Dimitri peut faire |
|---|---|
| 1. Le socle | Visiter l'entreprise et la retrouver comme il l'a laissée. Couper un câble : le serveur devient vraiment injoignable. Un premier ticket complet |
| 2. Support | Tickets vagues, questions, hypothèses, tests, réparation, réponse, documentation. Note sur la démarche |
| 3. Priorités et risques | Plusieurs tickets à la fois, délais ; une erreur a des conséquences, retour en arrière possible |
| 4. Technicien | Pannes touchant réseau, Windows et Linux ; escalade justifiée |
| 5. Administrateur | Préparer un changement, choisir quand intervenir, retour arrière, incident grave |
| 6. Dossier professionnel | Brouillon étiqueté « simulation », tickets qui changent à chaque fois |

- [x] Lot 1 (2.33.0) : page « L'entreprise », Menuiserie Lorvanel (siège, agence, 18 appareils), un seul état pour les trois simulateurs, documentation, historique, ticket « Ça ne marche plus depuis ce matin » (six pannes), 44e série de tests `entreprise_page` et suite `test_entreprise.js`
- [x] Publication de la 2.33.0, le 28/12/2026, avec l'accord de Dimitri
- [x] Lot 2 (2.34.0) : cinq tickets de support et 23 pannes (intranet, poste coupé, imprimante, session, dossier partagé), hypothèses, journal automatique des tests et des changements, gestes demandés à la personne, note sur 20 dont la moitié pour la démarche
- [x] Publication de la 2.34.0, le 28/12/2026, avec l'accord de Dimitri
- [x] Lot 3 (2.35.0) : « Une matinée au support », quatre scénarios de trois tickets (48 mélanges de pannes), priorité par impact et urgence, horloge simulée et délais, appels quand un changement casse autre chose, coupure de courant annoncée, copies et retour en arrière, note sur 20 ; 45e série de tests `matinee_page` et suite `test_matinee.js`
- [x] Publication de la 2.35.0, le 29/12/2026, avec l'accord de Dimitri
- [x] Lot 4 (2.36.0) : niveau technicien, trois tickets et 14 pannes (agence coupée, Internet coupé, coupure de courant avec deux pannes à la fois), « Passer la main » au fournisseur ou à Alice, note sur six critères ; route statique par une liaison série corrigée dans tous les labs ; 46e série de tests `technicien_page` et suite `test_technicien.js`
- [x] Publication de la 2.36.0, le 29/12/2026, avec l'accord de Dimitri
- [x] Lot 5 (2.37.0) : niveau administrateur. Préparer un changement (trois scénarios, trois jeux de valeurs), le faire relire, le mener dans une fenêtre, revenir en arrière ; conduire un incident grave (trois causes), prévenir, rétablir, écrire le bilan ; 47e série de tests `administrateur_page` et suite `test_administrateur.js`
- [x] Publication de la 2.37.0, le 29/12/2026, avec l'accord de Dimitri
- [x] Lot 6 (2.38.0) : chaque intervention réussie donne un brouillon dans « Dossier pro », toujours étiqueté « simulation » et à part des vrais exemples ; messages, personnes et mauvaises valeurs qui changent, ticket au hasard sans aide ; 48e série de tests `brouillon_page` et suite `test_brouillon.js`
- [x] Publication de la 2.38.0, le 29/12/2026, avec l'accord de Dimitri

## Chantier 9 : évaluation crédible (branche `chantier-9/evaluation`)

Découpage proposé le 29/12/2026 :

| Lot | Ce que Dimitri peut faire |
|---|---|
| 1. L'épreuve pratique | Un sujet tiré par numéro, travaillé dans les simulateurs, chronomètre, correction par l'état, barème et corrigé après le rendu (bloc 2) |
| 2. Questions et entretien | Des questions, puis un entretien sur ce qu'il vient de faire ; une seule note pour l'examen complet |
| 3. Blocs 1 et 3 | Sujets de support, de maintien, de pannes et de sécurité |
| 4. QCM des cours | Relecture de toutes les questions, contrôle automatique des réponses trop longues |
| 5. QCM hors cours | La même relecture pour le reste |

- [x] Lot 1 (2.39.0) : page « Examen pratique », 9999 numéros, avec ou sans Active Directory, dix demandes possibles, cinq pannes, 2 h 15, points partiels expliqués, preuves dans « Mes compétences » ; 49e série de tests `sujets_page` et suite `test_sujets.js`
- [x] Publication de la 2.39.0, le 29/12/2026, avec l'accord de Dimitri
- [x] Lot 2 (2.40.0) : la page devient « Examen complet » : pratique (2 h 15), questionnaire (45 min), entretien (30 min), note globale ; la pratique seule reste possible
- [x] Publication de la 2.40.0, le 29/12/2026, avec l'accord de Dimitri
- [x] Lot 3 (2.41.0) : sujets des blocs 1 (support) et 3 (maintien), avec leurs durées. Douze nouvelles demandes, 35 questions, onze sujets d'entretien. Voir `docs/decisions.md`
- [x] Publication de la 2.41.0, le 29/12/2026, avec l'accord de Dimitri
- [x] Lot 4 (2.42.0) : les 572 QCM des cours relus. La bonne réponse est la plus longue dans 81 questions (14 %, contre 381 avant), jamais nettement. Explications vides réécrites. La construction refuse maintenant une question qui se devine à sa forme
- [x] Publication de la 2.42.0, le 29/12/2026, avec l'accord de Dimitri
- [x] Lot 5 (2.43.0) : les 249 QCM hors cours relus de la même façon, et 75 explications des autres thèmes qui ne faisaient que répéter la question. Sur les 821 QCM, la bonne réponse est la plus longue dans 154 (18 %, contre 69 % avant), jamais nettement. Chantier 9 terminé
- [x] Publication de la 2.43.0, le 29/12/2026, avec l'accord de Dimitri

Relevé avant les lots 4 et 5 : sur 821 QCM, la bonne réponse est la plus longue dans 570 (69 %), et nettement plus longue dans 463.

## Chantier 10 : une appli qui s'adapte à moi (branche `chantier-10/adaptation`)

| Lot | Ce que Dimitri peut faire |
|---|---|
| 1. Mes TP deviennent des labs | Coller un TP de réseau, le terminer dans le simulateur, choisir les objectifs, le refaire avec d'autres valeurs |
| 2. Mes erreurs deviennent des exercices | Une erreur qui revient donne un exercice court, puis un cas différent quelques jours plus tard |
| 3. Mode sans filet | Un cas complet sans aide, puis la comparaison avec la démarche d'un professionnel |
| 4. Carnet technique | Notes, commandes et procédures reliées aux savoir-faire, recherche, export en PDF |
| 5. Mon niveau réel | Ce que je sais faire seul, avec de l'aide, pas encore, avec les preuves |

- [x] Lot 1 (2.44.0) : « Mes TP » dans « Monter un réseau ». Lecture d'un TP collé, réseau fini dans le simulateur, objectifs proposés et vérifiés, trois aides, corrigé complet, variantes sans aide. Le TP reste sur le PC. 50e série de tests `mes_tp_page` et suite `test_mes_tp.js`. Voir `docs/decisions.md`
- [x] Publication de la 2.44.0, le 29/12/2026, avec l'accord de Dimitri

Limites du lot 1 : seulement les TP de réseau (ni Linux, ni Windows) ; un schéma en image n'est pas lu ; EtherChannel, HSRP, IPv6, VPN et les réglages du pare-feu ou de la borne Wi-Fi ne sont pas vérifiés à part (l'appli le dit).

- [x] Lot 2 (2.45.0) : 24 erreurs de commandes (13 Cisco, 11 Linux) et 7 erreurs de calcul reconnues. Une erreur qui revient donne un exercice, puis un cas différent trois jours plus tard ; elle est « réglée » s'il est réussi sans aide. Page « Mes erreurs », accueil et séance du jour. 51e série `cibles_page` et suite `test_cibles.js`. Voir `docs/decisions.md`
- [x] Publication de la 2.45.0, le 29/12/2026, avec l'accord de Dimitri

Limites du lot 2 : les erreurs PowerShell et Windows ne donnent pas encore d'exercice ciblé (l'appli note la commande dans « Toutes mes erreurs ») ; une erreur que le coach ne reconnaît pas n'est pas comptée.

- [x] Lot 3 (2.46.0) : mode sans filet dans « L'entreprise ». Un message, aucune étape, aucune piste ; c'est l'élève qui dit que c'est fini, et la personne rappelle si c'est faux. Ensuite : les deux déroulés, le temps perdu, les risques. 37 démarches de professionnel, toutes jouées dans la vraie panne. 52e série `filet_page` et suite `test_sans_filet.js`. Corrigé en passant : la troisième aide d'un ticket (« Voir la commande ») ne s'affichait pas depuis la 2.33.0. Voir `docs/decisions.md`
- [x] Publication de la 2.46.0, le 29/12/2026, avec l'accord de Dimitri

Limites du lot 3 : les minutes viennent d'un barème, pas d'une vraie intervention ; la démarche du professionnel a été écrite pour l'appli, sans relecture par un professionnel ; les questions possibles restent proposées en liste.

- [x] Lot 4 (2.47.0) : « Mon carnet », dans Mémo. Commandes, procédures et notes, reliées aux savoir-faire, avec recherche et export en PDF. Une fiche s'écrit aussi depuis un lab (avec les dernières commandes tapées), le Décodeur, le bilan d'un ticket et « Mes compétences ». 53e série `notes_page`. Voir `docs/decisions.md`
- [x] Publication de la 2.47.0, le 29/12/2026, avec l'accord de Dimitri

Limites du lot 4 : du texte seulement, pas d'image ; le PDF passe par la fenêtre d'impression du navigateur ; le savoir-faire proposé vient d'une liste de mots.

- [x] Lot 5 (2.48.0) : « Mon niveau réel », dans Mon bilan. Ce que Dimitri sait faire seul, avec de l'aide ou pas encore, avec les preuves ; puis ce que cela veut dire pour l'examen, le stage et l'entretien d'embauche. Export en PDF. 54e série `niveau_page`. Voir `docs/decisions.md`
- [x] Publication de la 2.48.0, le 29/12/2026, avec l'accord de Dimitri
- [x] 2.48.1 : le lab Cisco de DHCP sur routeur est annoncé « hors cours », et le défi du jour ne le tire plus
- [x] Publication de la 2.48.1, le 29/12/2026, avec l'accord de Dimitri
- [x] 2.49.0 : l'ancienne appli (`entrainement.frag.html`) et la voix de l'Assistant sont retirées, la « Méthode ECF » devient une fiche de Mémo, l'Assistant répond d'après toute l'appli ou dit qu'il ne sait pas
- [x] Publication de la 2.49.0, le 29/12/2026, avec l'accord de Dimitri

Limites du lot 5 : les tâches de stage et les demandes d'un premier poste sont un choix de l'appli, sans source officielle ; 23 savoir-faire sur 86 ne peuvent pas y être prouvés « seul ».

## À trancher avec Dimitri

