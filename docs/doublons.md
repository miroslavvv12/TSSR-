# Exercices en double (23/12/2026)

Tri accepté par Dimitri le 23/12/2026.

Comparaison faite par thème et par technique, sans rejouer chaque ancien exercice.

## Ancien simulateur réseau (`outils/simu/`), absent de la nouvelle appli

16 labs et 10 missions. Toutes leurs techniques sont déjà dans « Monter un réseau » (37 exercices) ou les labs Cisco (33) :

| Ancien | Où le travailler maintenant |
|---|---|
| Labs 1, 2 ; mission 1 (premier réseau, switch administrable, nouveau poste) | Apprendre 1 à 4 |
| Labs 3, 4 ; missions 2, 4 (VLAN, trunk, router-on-a-stick, agence) | Apprendre 5, 6, 10 ; client 1 ; Cisco 7, 8, 11 |
| Labs 5, 6, 7, 16 ; mission 5 (statique, RIP, OSPF, EIGRP) | Apprendre 8, 13 ; thème 8 ; Cisco 9, 10, 12 à 15 |
| Lab 8 ; mission 6 (DHCP, DNS) | Apprendre 7, 9, 11 ; Cisco 22 |
| Labs 9, 10 ; mission 8 (STP, HSRP) | Thèmes 5, 6 ; client 6 ; Cisco 17 |
| Labs 11, 12 ; missions 3, 7 (pannes) | Réseau existant 1, 2, 6 ; Cisco 16, 24 à 30 |
| Labs 13, 14, 15 ; missions 9, 10 (ACL, NAT, SSH, site complet) | Thèmes 2, 3, 7 ; Apprendre 12, 14 ; Cisco 19 à 21, 23 |

Outils sans équivalent, à refaire sur le nouveau moteur au chantier 6 :
1. Routes statiques au hasard, 5 niveaux, chaque route corrigée (`routes.js`), demande du 14/12/2026.
2. « Casse mon réseau » : 1 à 3 pannes cachées au hasard (`casse.js`).
3. « Pourquoi ce ping échoue ? » : le trajet suivi saut par saut (`why.js`).
4. Correction d'un travail Packet Tracer à partir du texte collé (`pt.js`). Les examens blancs ne le font que pour leurs propres sujets ; l'Atelier le fait pour ses labs et ses séances.

Non repris : guides (la Bibliothèque Cisco couvre les commandes Cisco ; commandes du PC à compléter, `arp -a` et `curl`), documentation automatique (`doc.js`), comparaison de configurations (`compare.js`), ECF au hasard (`ecf.js`, remplacé par les 5 examens blancs).

## Missions Active Directory S5 et S7

| | En double avec la page Windows Server | Seulement ici |
|---|---|---|
| S5 | Créer l'OU, le compte, le groupe global (missions `ou`, `user`, `grp`) | Installer AD DS et promouvoir le serveur, autoriser le DHCP, joindre CLI-W11 au domaine |
| S7 | Groupes GG et DL (mission `agdlp`) | Droits NTFS et partage du dossier, puis test avec un nouveau compte |

Décision du 22/12/2026 : garder S5 et S7 jusqu'au chantier 5. Ne les retirer qu'une fois leur partie unique reprise.

Comparaison du 24/12/2026, à la fin du chantier 5 :

| Ancienne mission | Repris dans la page Windows Server | Encore unique | Proposition |
|---|---|---|---|
| S1 Préparer le serveur | non | nommer un serveur neuf, lui donner une adresse fixe | garder |
| S2 DHCP, S3 réservation | lab `wsdhcp` | dans le cours, sur un serveur sans domaine | garder |
| S4 DNS | lab `wsdns` | installer le rôle DNS, partir de zéro | garder |
| S5 Active Directory | OU, compte et groupe (`ou`, `user`, `grp`), DHCP autorisé (`wsdhcp`), jonction (`wsjoint`) | installer AD DS et promouvoir le serveur | garder jusqu'à la reprise de la promotion |
| S6 dépannage | lab `wsmatin`, plus complet | une panne tirée au hasard | garder |
| S7 droits du dossier Compta | groupes (`agdlp`), droits NTFS, partage et essai depuis le poste (`wspartage`), accès donné par un groupe (`wsacces`) | rien | retirer |
| S8 journée de technicien | non | tout enchaîner, avec des comptes locaux | garder |

S7 retirée le 24/12/2026, avec l'accord de Dimitri (code dans l'historique Git). Les résultats déjà enregistrés ne sont pas effacés. Les missions 1 à 9 portent sur un poste sans domaine : elles ne font pas double emploi.

## Oublié lors de la fusion de `main` : repris le 23/12/2026

1. **Atelier** : 18 labs Packet Tracer, « Vérifier ma réponse », mode examen, bilan, schémas (exercices, labs, séances, QCM). Code dans `source/js/modules/atelier/`, un fichier par rôle. Six exercices que l'ancienne appli n'affichait jamais n'ont pas été repris.
2. **Atelier, séance 2** : le DHCP se fait avec un serveur par site.
3. **Terminal Cisco** : les 24 formes manquantes sont là, avec les filtres `| include`, `exclude`, `begin`, `section`.

Pages en ligne et absentes de la version du 22/12 : Fiche J-1, Plan de révision, Mon rythme du soir. À trancher par Dimitri.

## Exercices réseau : comparaison du 28/12/2026 (chantier 6, lot 8)

Objectifs des labs Cisco (32), de « Monter un réseau » (56) et de l'Atelier (20) comparés thème par thème. Deux labs retirés le 28/12/2026 avec l'accord de Dimitri : `eigrp4` et `dep3` (code dans l'historique Git). Leurs réussites déjà enregistrées comptent toujours (`retires` dans `competences.json`).

Le même thème revient souvent aux trois endroits, mais le travail demandé n'est pas le même : terminal guidé, commande par commande (labs Cisco) ; réseau à construire ou à réparer, jugé sur le résultat (Monter un réseau) ; vrai Packet Tracer (Atelier). Ce n'est pas un doublon.

| Exercice | Fait double emploi avec | Ce qu'on perdrait | Proposition |
|---|---|---|---|
| Labs Cisco « EIGRP : quatre routeurs en ligne » (`eigrp4`) | « Lab aléatoire EIGRP : construire » (`eialea`), même générateur et mêmes objectifs | la route par défaut annoncée par EIGRP, présente aussi dans `eigrptp` | **retiré** |
| Labs Cisco « Dépannage : pas d'adresse DHCP » (`dep3`) | « Trois tickets d'adresses, trois causes » (`p-adr`), avec un serveur dans le réseau des postes | la panne du relais DHCP, hors cours | **retiré** |
| Labs Cisco « Serveur DHCP et relais » (`dhcp`), Atelier lab 13 | rien : seuls à montrer le DHCP sur un routeur | un sujet hors cours | ce n'est pas un doublon : gardés, « hors cours » |
| Labs Cisco `eigrp1`, `eigrptp`, `eigrpdep` | en partie `eialea` et `eidepa` | valeurs fixes, utiles pour un premier essai ; `eigrptp` reprend un sujet précis | garder |
| Labs Cisco `vlan`, `trunk`, `static`, `ros`, `ospf`, `nat` | mêmes noms dans « Monter un réseau » | l'apprentissage des commandes, une par une | garder |
| Labs Cisco `dep1`, `dep2`, `dep4` | en partie `p-sites` et `p-etage` | une seule panne à la fois, étape nécessaire avant les pannes combinées | garder |
| « Monter un réseau » `ospf` et `l-ospf` | même triangle | l'un fait construire, l'autre fait régler les interfaces passives et le chemin de secours | garder |

### Ancien code `outils/simu/`

| Outil à refaire | Où il en est |
|---|---|
| `casse.js`, pannes cachées au hasard | repris : quatre labs `p-…`, vingt versions |
| `why.js`, trajet d'un ping | repris : inspecteur de paquets |
| `pt.js`, correction d'un travail collé | repris : « Comparer une vraie configuration » |
| `routes.js`, routes statiques au hasard, 5 niveaux | repris : « Routes au hasard » |

`outils/simu/` et `tests/test_simu.js` ont été supprimés le 28/12/2026 avec l'accord de Dimitri : tout ce qui servait encore est repris. L'historique Git les garde.

## Ancien code

Supprimé le 23/12/2026 avec l'accord de Dimitri, après comparaison ligne par ligne : `outils/atelier`, `soirs`, `vmlabs`, `vendor`, `linux_sim.js`, `build_entrainement.py` et `source/js/modules/qr`. L'historique Git les garde.

Supprimés ensuite, une fois repris le 23/12/2026 :
- `outils/cisco_sim.js` : schéma dessiné des labs Cisco (`source/js/modules/labs/5a-cisco-schema.js`), appareil et mode de départ de chaque tâche (`taskMeta`). Toutes ses commandes sont dans le nouveau terminal.
- `outils/ciscolib/` : 57 explications « pourquoi cette fiche avant » (`prw`) et les prérequis de 47 fiches (`pr`).

Gardé, car pas entièrement repris :
- `outils/entrainement.frag.html` : Fiche J-1, Plan de révision, Mon rythme du soir. Supprimé en 2.49.0, il reste dans l'historique Git.

## Tri du 29/12/2026, appliqué en 2.49.0 avec l'accord de Dimitri

`outils/entrainement.frag.html` (4,5 Mo) est l'ancienne appli entière. La construction ne s'en sert pas : ses trois pages ne sont pas dans l'appli actuelle.

| Élément | Où | Remplacé par | Ce qu'on perdrait | Proposition |
|---|---|---|---|---|
| Fiche J-1 : liste des erreurs | ancien fichier | « Mes erreurs », séance du jour, « Mon niveau réel » | rien | retirer |
| Fiche J-1 : méthode d'une page (ordre de configuration, vérifications, 10 pièges, ping qui échoue) | ancien fichier | rien d'équivalent sur une seule page | la méthode | reprendre dans une fiche de Mémo, puis retirer |
| Plan de révision (15 soirs, puis le titre en boucle) | ancien fichier | séance du jour et « Mon parcours », calculés d'après les preuves | un programme fixe | retirer |
| Mon rythme du soir (fatigue estimée) | ancien fichier | minuteur avec pauses | l'estimation de la fatigue, qui ne prouve aucune compétence | retirer |
| Voix de l'Assistant (lecture, dictée, voix à télécharger) | appli | l'Assistant au clavier | l'écoute des réponses | retirer la voix, garder l'Assistant |

Défaut trouvé en préparant ce tri : l'Assistant répond à côté hors de Cisco (« c'est quoi une GPO » donne une fiche de pare-feu ASA). Il prenait la première fiche Cisco qui ressemblait. Corrigé en 2.49.0.
