# Exercices en double (23/12/2026)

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
4. Correction d'un travail Packet Tracer à partir du texte collé (`pt.js`). L'Atelier et les examens blancs ne le font que pour leurs propres sujets.

Non repris : guides (la Bibliothèque Cisco couvre les commandes Cisco ; commandes du PC à compléter, `arp -a` et `curl`), documentation automatique (`doc.js`), comparaison de configurations (`compare.js`), ECF au hasard (`ecf.js`, remplacé par les 5 examens blancs).

## Missions Active Directory S5 et S7

| | En double avec la page Windows Server | Seulement ici |
|---|---|---|
| S5 | Créer l'OU, le compte, le groupe global (missions `ou`, `user`, `grp`) | Installer AD DS et promouvoir le serveur, autoriser le DHCP, joindre CLI-W11 au domaine |
| S7 | Groupes GG et DL (mission `agdlp`) | Droits NTFS et partage du dossier, puis test avec un nouveau compte |

Proposition : garder S5 et S7 jusqu'au chantier 5, qui doit intégrer la jonction au domaine, le DHCP, le DNS et les droits NTFS à la page Windows Server. Ne les retirer qu'une fois leur partie unique reprise.
