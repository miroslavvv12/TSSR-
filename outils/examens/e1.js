/* Examen blanc ECF n° 1 — niveau accessible. Entreprise fictive. Contenu tiré des cours (ITIL, Centre d'assistance,
   Droits NTFS et partage, Partitionnement, Gestion des utilisateurs, VLAN, Routeurs, DHCP, DNS) ; commandes absentes des cours
   marquées « hors cours » avec leur source. */
(window.EXB_DATA=window.EXB_DATA||[]).push({
id:'e1', num:1, niveau:'Accessible', titre:'Mairie de Saint-Aubin-sur-Lot',
resume:'3 tickets · 1 routeur · 2 VLAN · router-on-a-stick · DHCP et DNS sur un serveur',
contexte:`<p>La <b>mairie de Saint-Aubin-sur-Lot</b> (commune fictive de 2 400 habitants) emploie 12 agents répartis dans quatre services : secrétariat général, état civil, urbanisme et accueil du public.</p>
<p>Tu es <b>technicien support de niveau 1</b> chez <b>Lot Info Services</b>, l'entreprise de services numériques qui assure la maintenance informatique de la mairie sous contrat. Dans ton équipe, le <b>niveau 2</b> est le technicien systèmes et réseaux de Lot Info Services ; le <b>niveau 3</b> correspond aux éditeurs de logiciels et aux constructeurs. Le responsable de contrat côté mairie est la directrice générale des services (DGS), <b>Mme Claire Lefèvre</b>.</p>
<p>Les tickets arrivent par le portail du centre de services. Tu les traites dans l'ordre de ton choix.</p>`,
cdc:{de:'Claire Lefèvre — Directrice générale des services', a:'Lot Info Services — Centre de services', objet:'Mise à niveau informatique de la mairie', corps:`<p>Bonjour,</p>
<p>Comme convenu lors de notre réunion, voici nos besoins pour cette intervention.</p>
<p><b>1. Le poste de l'état civil.</b> Nos agents nous ont remonté plusieurs demandes et un problème sur le poste partagé de l'état civil (PC-ETATCIVIL). Vous les trouverez sous forme de tickets. Merci de bien tout tracer, notre maire tient à savoir ce qui est fait sur nos postes.</p>
<p><b>2. Le réseau de la mairie.</b> Aujourd'hui, tous nos postes sont sur le même réseau, y compris le poste en libre accès du hall d'accueil, que les habitants utilisent pour leurs démarches en ligne. Nous ne voulons plus que ce poste public soit mélangé avec les postes des agents. Nous souhaitons donc :</p>
<ul><li>un réseau séparé pour les agents et un autre pour l'accueil du public, sur notre switch actuel ;</li>
<li>notre routeur pour faire communiquer les deux réseaux (le poste d'accueil doit pouvoir joindre notre serveur intranet) ;</li>
<li>que les postes des agents reçoivent leur adresse automatiquement de notre serveur ; le poste d'accueil garde une adresse fixe ;</li>
<li>que notre intranet soit joignable par son nom, et pas seulement par son adresse IP ;</li>
<li>que nos équipements soient protégés par mot de passe.</li></ul>
<p>Merci de nous rendre une maquette Packet Tracer qui prouve que tout fonctionne avant le passage en production.</p>
<p>Cordialement,<br>Claire Lefèvre<br>Directrice générale des services — Mairie de Saint-Aubin-sur-Lot</p>`},
vm:{poste:'PC-ETATCIVIL', os:'Windows 10 ou 11 Professionnel', depart:[
 'La VM a un disque système C: et un 2<sup>e</sup> disque déjà formaté en NTFS, lettre <b>D:</b>, nom <b>DONNEES</b>.',
 'Comptes locaux standard : <b>pgarnier</b> (Pascal Garnier, responsable de l\'état civil) et <b>lbernard</b> (Léa Bernard, agent de l\'état civil). Mot de passe au choix.',
 'Groupe local <b>G_EtatCivil</b> avec pour membres pgarnier et lbernard.',
 'Dossiers <b>D:\\Mairie\\EtatCivil</b> et <b>D:\\Mairie\\Commun</b>.',
 'Sur <b>D:\\Mairie\\EtatCivil</b> : héritage désactivé (en convertissant les autorisations héritées), ligne <b>Utilisateurs</b> et ligne <b>Utilisateurs authentifiés</b> retirées, <b>G_EtatCivil</b> en <b>Modification</b>.',
 'Le prestataire précédent a aussi ajouté sur <b>D:\\Mairie\\EtatCivil</b> une ligne <b>G_EtatCivil : Refuser — Écriture</b>. Reproduis-la telle quelle : c\'est l\'état dans lequel la mairie te confie le poste.'
]},
tickets:[
{id:'T1', num:'INC-2026-0412', date:'Jeudi 14 h 05', de:'Pascal Garnier', service:'État civil (responsable)', poste:'PC-ETATCIVIL', objet:'Compte pour une nouvelle collègue',
 msg:`<p>Bonjour,</p><p>Sandrine Morel arrive <b>demain matin à 8 h 30</b> en renfort à l'état civil pour trois mois. Pouvez-vous lui préparer un compte sur notre poste partagé ? Elle doit avoir exactement les mêmes accès que Léa Bernard.</p><p>Je lui donnerai le mot de passe en main propre demain matin.</p><p>Merci, Pascal Garnier</p>`,
 ans:{q:'D', i:'faible', u:'haute', p:3, esc:['non']},
 why:{q:'Rien n\'est en panne : M. Garnier demande une chose prévue et courante (créer un compte). Ton cours ITIL classe la création de compte dans les <b>demandes de service</b>.',
  i:'Une seule personne concernée → impact <b>faible</b>.', u:'Elle arrive demain à 8 h 30 : il faut que ce soit prêt avant → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : la création d\'un compte local est une tâche de niveau 1, et la demande vient du responsable du service, qui a autorité pour la faire.'},
 sol:[
  ['Créer le compte','Gestion de l\'ordinateur (clic droit sur Démarrer → Gestion de l\'ordinateur) → Utilisateurs et groupes locaux → Utilisateurs → clic droit → <b>Nouvel utilisateur</b>. Nom d\'utilisateur <b>smorel</b>, nom complet Sandrine Morel, description « État civil – renfort ». Mot de passe provisoire, case <b>« L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session »</b> cochée.','Le mot de passe provisoire est connu du technicien et du responsable : la case oblige Mme Morel à choisir son propre mot de passe, que personne d\'autre ne connaît.'],
  ['Lui donner les mêmes accès que Léa Bernard','Propriétés de smorel → onglet <b>Membre de</b> → Ajouter → <b>G_EtatCivil</b> → Vérifier les noms → OK. (Elle est déjà membre de Utilisateurs.)','« Les mêmes accès que Léa » = les mêmes <b>groupes</b>. Ton cours : on donne les droits aux groupes, puis on gère les accès en ajoutant ou retirant des utilisateurs du groupe. On ne recopie jamais les droits utilisateur par utilisateur.'],
  ['Vérifier','Propriétés de lbernard et de smorel → onglet Membre de : mêmes groupes. Ou dans une invite de commandes : <code>net user smorel</code> → ligne « Appartenance aux groupes locaux : *G_EtatCivil *Utilisateurs ».','Tu prouves que la demande est réalisée avant de clôturer.']],
 verif:`C:\\&gt;net user smorel
Nom d'utilisateur                            smorel
Nom complet                                  Sandrine Morel
...
Compte : actif                               Oui
...
Le mot de passe doit être changé            Oui   (selon la version : « Mot de passe modifiable »)
...
Appartenance aux groupes locaux             *G_EtatCivil          *Utilisateurs
La commande s'est terminée correctement.`,
 clo:'Demande réalisée : compte local smorel (Sandrine Morel) créé sur PC-ETATCIVIL, membre de G_EtatCivil comme Léa Bernard, mot de passe provisoire à changer à la 1re ouverture de session. Vérifié par net user smorel. M. Garnier informé ; mot de passe provisoire remis à M. Garnier pour remise en main propre. Ticket clôturé.',
 bareme:[[2,'Compte smorel créé (nom, nom complet)'],[1,'Changement du mot de passe à la 1re ouverture de session'],[2,'Membre de G_EtatCivil (par le groupe, pas de droit individuel)'],[2,'Vérification montrée (Membre de ou net user)'],[2,'Fiche de clôture : actions, vérification, demandeur informé']]},
{id:'T2', num:'INC-2026-0413', date:'Jeudi 10 h 40', de:'Léa Bernard', service:'État civil', poste:'PC-ETATCIVIL', objet:'URGENT impossible d\'enregistrer les actes',
 msg:`<p>Bonjour,</p><p>Depuis ce matin, impossible d'enregistrer quoi que ce soit dans le dossier EtatCivil : Windows me dit que je n'ai pas l'autorisation. J'arrive à ouvrir les documents mais pas à les modifier, et je ne peux pas créer de nouveau fichier. M. Garnier a exactement le même problème.</p><p>On a deux mariages cet après-midi et les livrets de famille doivent être prêts <b>pour 14 h</b> !!</p><p>Léa</p>`,
 ans:{q:'I', i:'moyen', u:'haute', p:2, esc:['non']},
 why:{q:'Le service fonctionnait et ne fonctionne plus : c\'est une interruption non prévue d\'un service → <b>incident</b>. Le but est de rétablir vite.',
  i:'Tout le service de l\'état civil est bloqué (deux personnes, toute leur activité), mais pas toute la mairie → impact <b>moyen</b>.', u:'Les livrets doivent être prêts à 14 h, il est 10 h 40 → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : un problème d\'autorisations NTFS sur un poste se règle au niveau 1.'},
 sol:[
  ['Reproduire et diagnostiquer','Propriétés de D:\\Mairie\\EtatCivil → onglet <b>Sécurité</b> → <b>Avancé</b> : on voit deux lignes pour G_EtatCivil : Autoriser Modification <b>et</b> Refuser Écriture. Onglet <b>Accès effectif</b> → Sélectionner un utilisateur → lbernard → Afficher l\'accès effectif : « Créer des fichiers / écrire des données » est refusé.','Ton cours : « le refus d\'autorisation annule toute autre autorisation dont il bénéficie ; l\'autorisation Refuser est une exception à la règle du cumul ». Lecture permise, écriture refusée : c\'est exactement le symptôme décrit.'],
  ['Corriger','Avancé → sélectionner la ligne <b>Refuser — G_EtatCivil — Écriture</b> → <b>Supprimer</b> → Appliquer → OK. Garder la ligne Autoriser Modification.','On retire la cause, on ne rajoute rien. Ton cours : éviter Refuser, préférer ne pas donner le droit ; une absence de droit suffit à interdire.'],
  ['Vérifier','Accès effectif pour lbernard : Modification accordée. Puis ouvrir une session lbernard (ou « Exécuter en tant qu\'autre utilisateur ») et créer un fichier test dans D:\\Mairie\\EtatCivil, puis le supprimer.','Le test réel prouve que l\'utilisateur peut de nouveau travailler.']],
 verif:`Accès effectif de lbernard sur D:\\Mairie\\EtatCivil (après correction) :
✓ Parcours du dossier / exécuter le fichier
✓ Liste du dossier / lecture de données
✓ Création de fichiers / écriture de données
✓ Création de dossiers / ajout de données
✓ Suppression
(✗ Contrôle total, Modifier les autorisations, Appropriation : normal, ils ont Modification)`,
 clo:'Incident résolu. Cause : une autorisation « Refuser – Écriture » pour le groupe G_EtatCivil sur D:\\Mairie\\EtatCivil (le refus l\'emporte sur l\'autorisation Modification). Action : suppression de cette ligne de refus. Vérification : accès effectif Modification pour lbernard et test de création de fichier réussi. Mme Bernard et M. Garnier informés, ils peuvent de nouveau enregistrer. Ticket clôturé.',
 bareme:[[4,'Cause trouvée et expliquée (Refuser l\'emporte sur Autoriser)'],[3,'Ligne Refuser supprimée, Modification gardée, rien d\'autre ajouté'],[2,'Vérification (accès effectif et/ou test réel)'],[2,'Fiche de clôture avec la cause']]},
{id:'T3', num:'INC-2026-0414', date:'Jeudi 15 h 20', de:'Claire Lefèvre', service:'Direction générale', poste:'PC-ETATCIVIL', objet:'Disque pour les archives scannées',
 msg:`<p>Bonjour,</p><p>Le service urbanisme va scanner les anciens permis de construire, qui seront consultés depuis le poste de l'état civil. Nous avons fait installer un deuxième disque de 40 Go sur ce poste <i>(sur ta VM : ajoute un disque virtuel de 40 Go)</i>.</p><p>Je voudrais un lecteur nommé <b>ARCHIVES</b>, en lettre <b>R:</b>, de <b>30 Go</b>. Gardez le reste du disque libre pour plus tard.</p><p>Rien d'urgent : à faire dans le mois.</p><p>Claire Lefèvre</p>`,
 ans:{q:'D', i:'faible', u:'basse', p:4, esc:['non']},
 why:{q:'Rien n\'est cassé, c\'est un besoin nouveau et prévu → <b>demande</b>.',
  i:'Personne n\'est bloqué aujourd\'hui → impact <b>faible</b>.', u:'« dans le mois » → urgence <b>basse</b>.',
  esc:'Pas d\'escalade : le disque est déjà installé ; préparer un volume dans la Gestion des disques est une tâche de niveau 1.'},
 sol:[
  ['Initialiser le disque','Clic droit sur Démarrer → <b>Gestion des disques</b> (ou Exécuter : <code>diskmgmt.msc</code>). La fenêtre « Initialiser le disque » s\'ouvre : choisir <b>GPT</b> → OK.','Un disque neuf doit être initialisé avant d\'y créer une partition. GPT : ton cours Le partitionnement (jusqu\'à 128 partitions, plus de limite à 2,2 To). MBR serait aussi accepté pour 40 Go, mais GPT est le choix actuel.'],
  ['Créer le volume','Clic droit sur l\'espace <b>non alloué</b> du disque 2 → <b>Nouveau volume simple</b> → taille <b>30720</b> Mo (30 × 1024) → lettre <b>R</b> → système de fichiers <b>NTFS</b>, nom de volume <b>ARCHIVES</b>, formatage rapide → Terminer.','30 Go = 30 × 1024 Mo = 30 720 Mo. NTFS permet de mettre des droits (ton cours Droits NTFS). Le reste (environ 10 Go) reste « non alloué », comme demandé.'],
  ['Vérifier','Gestion des disques : disque 2 = ARCHIVES (R:) 30 Go NTFS + environ 10 Go non alloués. Explorateur → Ce PC : le lecteur ARCHIVES (R:) apparaît.','Capture de la Gestion des disques = preuve demandée.']],
 verif:`Gestion des disques, disque 2 (40 Go, en ligne) :
| ARCHIVES (R:)  30,00 Go NTFS  Sain (Partition de base) | 10,00 Go Non alloué |
(Windows affiche environ 9,98 Go non alloués : normal, une petite partie sert à la table GPT)`,
 clo:'Demande réalisée : disque 2 (40 Go) initialisé en GPT, volume simple ARCHIVES de 30 Go en R:, NTFS ; environ 10 Go laissés non alloués. Vérifié dans la Gestion des disques et l\'Explorateur. Mme Lefèvre informée. Ticket clôturé.',
 bareme:[[1,'Disque initialisé (GPT, MBR toléré)'],[3,'Volume de 30 Go (30 720 Mo)'],[1,'Lettre R:'],[1,'NTFS et nom ARCHIVES'],[1,'Reste du disque non alloué'],[2,'Fiche de clôture']]}
],
pt:{
 intro:`<p>Construis dans Cisco Packet Tracer la maquette du nouveau réseau de la mairie, puis enregistre-la sous le nom <b>ECF1-TonNom.pkt</b>.</p>`,
 materiel:['1 routeur Cisco <b>2911</b> nommé <b>R-MAIRIE</b>','1 switch Cisco <b>2960-24TT</b> nommé <b>SW-MAIRIE</b>','1 serveur nommé <b>SRV-MAIRIE</b>','2 PC agents : <b>PC-ADM1</b> et <b>PC-ADM2</b>','1 PC du hall d\'accueil : <b>PC-ACCUEIL</b>'],
 cablage:[['R-MAIRIE GigabitEthernet0/0','SW-MAIRIE GigabitEthernet0/1'],['SRV-MAIRIE FastEthernet0','SW-MAIRIE FastEthernet0/1'],['PC-ADM1 FastEthernet0','SW-MAIRIE FastEthernet0/2'],['PC-ADM2 FastEthernet0','SW-MAIRIE FastEthernet0/3'],['PC-ACCUEIL FastEthernet0','SW-MAIRIE FastEthernet0/11']],
 plan:{tete:['Réseau','VLAN','Adresse réseau','Passerelle'],lignes:[['Agents de la mairie','10 — ADMINISTRATION','192.168.10.0 /24','192.168.10.254'],['Accueil du public','20 — ACCUEIL','192.168.20.0 /24','192.168.20.254']]},
 consignes:[
  ['Configuration de base (switch et routeur)',['Noms d\'hôte : SW-MAIRIE et R-MAIRIE.','Mot de passe du mode privilégié chiffré : <b>MairieAdm</b>.','Mot de passe de la console : <b>Console26</b>, demandé à la connexion.','Le switch et le routeur ne doivent pas chercher à traduire une commande mal tapée en nom de domaine.']],
  ['VLAN et ports',['Créer le VLAN 10 nommé ADMINISTRATION et le VLAN 20 nommé ACCUEIL.','Ports FastEthernet0/1 à 0/10 : VLAN 10. Ports FastEthernet0/11 à 0/20 : VLAN 20.','Le lien entre le switch et le routeur doit transporter les deux VLAN.']],
  ['Routage entre les VLAN',['R-MAIRIE fait communiquer les deux VLAN par une seule interface physique (GigabitEthernet0/0), avec les passerelles du plan d\'adressage.']],
  ['Serveur SRV-MAIRIE',['Adresse fixe : 192.168.10.10 /24, passerelle 192.168.10.254, DNS 192.168.10.10.','Service DHCP pour les agents : première adresse distribuée 192.168.10.100, 50 adresses au maximum, passerelle et DNS corrects.','Service DNS : <b>intranet.mairie.local</b> et <b>srv-mairie.mairie.local</b> → 192.168.10.10.']],
  ['Postes',['PC-ADM1 et PC-ADM2 : adresse automatique (DHCP).','PC-ACCUEIL : adresse fixe 192.168.20.10 /24, passerelle et DNS à déduire du plan.']],
  ['Tests et sauvegarde',['PC-ACCUEIL doit joindre PC-ADM1 et le serveur, et résoudre intranet.mairie.local.','Configurations du switch et du routeur sauvegardées.']]
 ]
},
captures:[
 'Partie 1 — T1 : onglet « Membre de » de smorel (ou net user smorel)',
 'Partie 1 — T2 : fenêtre Paramètres de sécurité avancés de D:\\Mairie\\EtatCivil AVANT et APRÈS correction',
 'Partie 1 — T2 : onglet Accès effectif de lbernard après correction',
 'Partie 1 — T3 : Gestion des disques montrant ARCHIVES (R:) et l\'espace non alloué',
 'Partie 2 : show vlan brief sur SW-MAIRIE',
 'Partie 2 : show interfaces trunk sur SW-MAIRIE',
 'Partie 2 : show ip interface brief sur R-MAIRIE',
 'Partie 2 : onglets Services → DHCP et Services → DNS de SRV-MAIRIE',
 'Partie 2 : ipconfig /all sur PC-ADM1',
 'Partie 2 : ping de PC-ACCUEIL vers PC-ADM1 et nslookup intranet.mairie.local sur PC-ACCUEIL',
 'Le fichier ECF1-TonNom.pkt'
],
ptBareme:[[8,'Configuration de base des deux équipements (noms, enable secret, console, no ip domain-lookup)'],[6,'VLAN 10 et 20 créés et nommés'],[6,'Ports access dans le bon VLAN'],[5,'Trunk switch → routeur'],[10,'Sous-interfaces Gi0/0.10 et Gi0/0.20 (encapsulation, adresses) et Gi0/0 activée'],[8,'Serveur : adresse fixe et pool DHCP correct'],[5,'Serveur : enregistrements DNS'],[4,'Postes : DHCP sur les agents, adresse fixe correcte sur l\'accueil'],[4,'Tests : ping entre VLAN et nslookup réussis'],[3,'Configurations sauvegardées (copy running-config startup-config)']],
corrPT:[
 {t:'1. Configuration de base de SW-MAIRIE',why:'On donne un nom (pour savoir sur quel équipement on est), on protège l\'accès (enable secret est chiffré, contrairement à enable password), on protège la console, et no ip domain-lookup évite d\'attendre quand une commande est mal tapée (le switch croit que c\'est un nom à traduire : message « Translating… »).',hc:'',
  cmd:`Switch&gt;enable
Switch#configure terminal
Switch(config)#hostname SW-MAIRIE
SW-MAIRIE(config)#enable secret MairieAdm
SW-MAIRIE(config)#no ip domain-lookup
SW-MAIRIE(config)#line console 0
SW-MAIRIE(config-line)#password Console26
SW-MAIRIE(config-line)#login
SW-MAIRIE(config-line)#exit`},
 {t:'2. VLAN, ports access et trunk sur SW-MAIRIE',why:'Ton cours VLAN : un port qui appartient à un seul VLAN est un port d\'accès (access port) ; il doit être associé à un VLAN qui existe. Le lien vers le routeur porte les trames des deux VLAN avec leur étiquette 802.1Q : c\'est un port trunk. On crée d\'abord les VLAN, puis on y range les ports.',hc:'Commandes vlan / switchport : hors cours (ton cours explique les ports access et trunk sans les commandes). Source : Cisco, Catalyst 2960 Software Configuration Guide, « Configuring VLANs ».',
  cmd:`SW-MAIRIE(config)#vlan 10
SW-MAIRIE(config-vlan)#name ADMINISTRATION
SW-MAIRIE(config-vlan)#vlan 20
SW-MAIRIE(config-vlan)#name ACCUEIL
SW-MAIRIE(config-vlan)#exit
SW-MAIRIE(config)#interface range FastEthernet0/1 - 10
SW-MAIRIE(config-if-range)#switchport mode access
SW-MAIRIE(config-if-range)#switchport access vlan 10
SW-MAIRIE(config-if-range)#interface range FastEthernet0/11 - 20
SW-MAIRIE(config-if-range)#switchport mode access
SW-MAIRIE(config-if-range)#switchport access vlan 20
SW-MAIRIE(config-if-range)#exit
SW-MAIRIE(config)#interface GigabitEthernet0/1
SW-MAIRIE(config-if)#switchport mode trunk
SW-MAIRIE(config-if)#end
SW-MAIRIE#copy running-config startup-config`,
  verif:`SW-MAIRIE#show vlan brief
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/21, Fa0/22, Fa0/23, Fa0/24
                                                Gig0/2
10   ADMINISTRATION                   active    Fa0/1, Fa0/2, Fa0/3, Fa0/4
                                                Fa0/5, Fa0/6, Fa0/7, Fa0/8
                                                Fa0/9, Fa0/10
20   ACCUEIL                          active    Fa0/11, Fa0/12, Fa0/13, Fa0/14
                                                Fa0/15, Fa0/16, Fa0/17, Fa0/18
                                                Fa0/19, Fa0/20
1002 fddi-default                     active
1003 token-ring-default               active
1004 fddinet-default                  active
1005 trnet-default                    active

SW-MAIRIE#show interfaces trunk
Port        Mode         Encapsulation  Status        Native vlan
Gig0/1      on           802.1q         trunking      1

Port        Vlans allowed on trunk
Gig0/1      1-1005

Port        Vlans allowed and active in management domain
Gig0/1      1,10,20`,
  lire:'Gig0/1 n\'apparaît pas dans show vlan brief : c\'est normal, un port trunk n\'appartient à aucun VLAN en particulier. Dans show interfaces trunk, « trunking » et « 1,10,20 » prouvent que le trunk transporte bien les deux VLAN.'},
 {t:'3. Router-on-a-stick sur R-MAIRIE',why:'Une seule interface physique (Gi0/0) découpée en sous-interfaces, une par VLAN. Chaque sous-interface lit l\'étiquette 802.1Q de son VLAN (encapsulation dot1Q) et porte la passerelle de ce VLAN. L\'interface physique doit être activée (no shutdown), sinon toutes les sous-interfaces restent éteintes. Le routeur connaît alors les deux réseaux (lignes C) et route de l\'un à l\'autre : aucune route statique n\'est nécessaire.',hc:'Sous-interfaces et encapsulation dot1Q : hors cours. Source : Cisco, « Configure Inter VLAN Routing with the Use of an External Router » (document 14976).',
  cmd:`Router&gt;enable
Router#configure terminal
Router(config)#hostname R-MAIRIE
R-MAIRIE(config)#enable secret MairieAdm
R-MAIRIE(config)#no ip domain-lookup
R-MAIRIE(config)#line console 0
R-MAIRIE(config-line)#password Console26
R-MAIRIE(config-line)#login
R-MAIRIE(config-line)#exit
R-MAIRIE(config)#interface GigabitEthernet0/0
R-MAIRIE(config-if)#no shutdown
R-MAIRIE(config-if)#exit
R-MAIRIE(config)#interface GigabitEthernet0/0.10
R-MAIRIE(config-subif)#encapsulation dot1Q 10
R-MAIRIE(config-subif)#ip address 192.168.10.254 255.255.255.0
R-MAIRIE(config-subif)#exit
R-MAIRIE(config)#interface GigabitEthernet0/0.20
R-MAIRIE(config-subif)#encapsulation dot1Q 20
R-MAIRIE(config-subif)#ip address 192.168.20.254 255.255.255.0
R-MAIRIE(config-subif)#end
R-MAIRIE#copy running-config startup-config`,
  verif:`R-MAIRIE#show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     unassigned      YES unset  up                    up
GigabitEthernet0/0.10  192.168.10.254  YES manual up                    up
GigabitEthernet0/0.20  192.168.20.254  YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  administratively down down
GigabitEthernet0/2     unassigned      YES unset  administratively down down
Vlan1                  unassigned      YES unset  administratively down down

R-MAIRIE#show ip route
...
     192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.10.0/24 is directly connected, GigabitEthernet0/0.10
L       192.168.10.254/32 is directly connected, GigabitEthernet0/0.10
     192.168.20.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.20.0/24 is directly connected, GigabitEthernet0/0.20
L       192.168.20.254/32 is directly connected, GigabitEthernet0/0.20`,
  lire:'Les trois lignes Gi0/0, Gi0/0.10 et Gi0/0.20 doivent être « up up ». Si Gi0/0 est « administratively down », il manque le no shutdown sur l\'interface physique.'},
 {t:'4. Serveur SRV-MAIRIE : adresse, DHCP et DNS',why:'Le serveur est dans le VLAN 10 (port Fa0/1), le même réseau que les PC agents : leurs demandes DHCP (diffusées en broadcast) l\'atteignent directement, sans relais. Ton cours DHCP : le serveur loue une adresse (un bail) avec masque, passerelle et DNS. Le DNS (ton cours DNS) relie un nom à une adresse par un enregistrement de type A.',hc:'',
  cmd:`SRV-MAIRIE → Desktop → IP Configuration : Static
   IPv4 Address 192.168.10.10 · Subnet Mask 255.255.255.0
   Default Gateway 192.168.10.254 · DNS Server 192.168.10.10

SRV-MAIRIE → Services → DHCP : Service On
   Pool Name : serverPool (on modifie le pool existant)
   Default Gateway : 192.168.10.254
   DNS Server : 192.168.10.10
   Start IP Address : 192.168.10.100
   Subnet Mask : 255.255.255.0
   Maximum Number of Users : 50
   → Save

SRV-MAIRIE → Services → DNS : DNS Service On
   Name : intranet.mairie.local · Type : A Record · Address : 192.168.10.10 → Add
   Name : srv-mairie.mairie.local · Type : A Record · Address : 192.168.10.10 → Add`,
  lire:'Piège classique : oublier de cliquer sur Save après avoir modifié le pool, ou laisser la passerelle du pool à 0.0.0.0. Le PC reçoit alors une adresse mais ne sort pas de son réseau.'},
 {t:'5. Postes et tests',why:'PC-ADM1 et PC-ADM2 en DHCP doivent recevoir une adresse entre .100 et .149. PC-ACCUEIL est dans le VLAN 20 : sa passerelle est la sous-interface Gi0/0.20 (192.168.20.254) et son DNS est le serveur (192.168.10.10), joint en passant par le routeur.',hc:'',
  cmd:`PC-ADM1 et PC-ADM2 → Desktop → IP Configuration → DHCP
PC-ACCUEIL → Desktop → IP Configuration → Static
   192.168.20.10 · 255.255.255.0 · passerelle 192.168.20.254 · DNS 192.168.10.10`,
  verif:`C:\\&gt;ipconfig /all            (sur PC-ADM1, extrait)
   Physical Address................: 0001.4A2B.7C3D   (la tienne sera différente)
   IPv4 Address....................: 192.168.10.100
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 192.168.10.254
   DHCP Servers....................: 192.168.10.10
   DNS Servers.....................: 192.168.10.10

C:\\&gt;ping 192.168.10.100      (sur PC-ACCUEIL)
Reply from 192.168.10.100: bytes=32 time&lt;1ms TTL=127
...
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)   (le 1er ping peut échouer : temps de l'ARP)

C:\\&gt;nslookup intranet.mairie.local
Server: [192.168.10.10]
Address: 192.168.10.10

Non-authoritative answer:
Name: intranet.mairie.local
Address: 192.168.10.10`,
  lire:'TTL=127 (et non 128) : le paquet a traversé un routeur, preuve que le routage entre VLAN fonctionne. Si PC-ADM1 a une adresse en 169.254.x.x, il n\'a reçu aucune réponse DHCP : vérifie le port du serveur (VLAN 10), le service DHCP sur On et le pool.'}
]
});

/* Schéma du réseau (sans la réponse) et correction automatique de la partie Packet Tracer. */
(()=>{const s=window.EXB_DATA.find(x=>x.id==='e1'),K=window.EXB_K;
s.sch={w:620,h:320,n:[['R-MAIRIE','r',310,45],['SW-MAIRIE','s',310,150],['SRV-MAIRIE','srv',90,265],['PC-ADM1','pc',230,265],['PC-ADM2','pc',380,265],['PC-ACCUEIL','pc',530,265]],
 l:[['R-MAIRIE','Gi0/0','SW-MAIRIE','Gi0/1','eth'],['SW-MAIRIE','Fa0/1','SRV-MAIRIE','','eth'],['SW-MAIRIE','Fa0/2','PC-ADM1','','eth'],['SW-MAIRIE','Fa0/3','PC-ADM2','','eth'],['SW-MAIRIE','Fa0/11','PC-ACCUEIL','','eth']]};
const SW='SW-MAIRIE',R='R-MAIRIE',A='PC-ADM1',C='PC-ACCUEIL',RG='192\\.168\\.10\\.1[0-4]\\d';
s.auto={devs:[[SW,'ios','show running-config (Espace à chaque --More--) puis show vlan brief'],[R,'ios','show running-config'],[A,'pc','ipconfig /all'],[C,'pc','ipconfig /all, ping vers l\'adresse de PC-ADM1, ping 192.168.10.10, nslookup intranet.mairie.local, nslookup srv-mairie.mairie.local']],
items:{
 0:[...K.base(SW,SW,'MairieAdm','Console26'),...K.base(R,R,'MairieAdm','Console26')],
 1:[K.vlan(SW,10,'ADMINISTRATION'),K.vlan(SW,20,'ACCUEIL')],
 2:[...K.acc(SW,1,10,10),...K.acc(SW,11,20,20)],
 3:[K.trunk(SW,'GigabitEthernet0/1')],
 4:[K.up(R,'GigabitEthernet0/0'),...K.sub(R,'GigabitEthernet0/0.10',10,'192.168.10.254','255.255.255.0'),...K.sub(R,'GigabitEthernet0/0.20',20,'192.168.20.254','255.255.255.0')],
 5:[...K.pc(A,RG,'entre 192.168.10.100 et .149 (pool du serveur)','192.168.10.254','192.168.10.10','192.168.10.10'),K.ping(C,'192\\.168\\.10\\.10','PC-ACCUEIL → SRV-MAIRIE (adresse fixe du serveur)')],
 6:[K.ns(C,'intranet.mairie.local','192.168.10.10'),K.ns(C,'srv-mairie.mairie.local','192.168.10.10')],
 7:[...K.pc(C,'192\\.168\\.20\\.10','fixe 192.168.20.10','192.168.20.254','192.168.10.10'),{d:A,re:'DHCP Servers?[ .]*:\\s*\\d',lbl:'PC-ADM1 en DHCP (un serveur DHCP apparaît)',fix:'PC-ADM1 → Desktop → IP Configuration → DHCP'}],
 8:[K.ping(C,RG,'PC-ACCUEIL → PC-ADM1 (entre les deux VLAN)'),K.ns(C,'intranet.mairie.local','192.168.10.10')]
}}})();
