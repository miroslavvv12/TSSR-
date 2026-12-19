/* Examen blanc ECF n° 2 — niveau intermédiaire. Entreprise fictive. */
(window.EXB_DATA=window.EXB_DATA||[]).push({
id:'e2', num:2, niveau:'Intermédiaire', titre:'Clinique vétérinaire des Trois Vallées',
resume:'5 tickets · 2 routeurs reliés en série · 3 VLAN dont un de gestion · routes statiques · un serveur DHCP par site',
contexte:`<p>La <b>clinique vétérinaire des Trois Vallées</b> (entreprise fictive) compte 3 vétérinaires et 4 auxiliaires spécialisées vétérinaires (ASV). Elle a un <b>site principal</b> (salles de soins, accueil, facturation) et, depuis cette année, une <b>antenne</b> de consultation dans le village voisin, reliée au site principal par une liaison louée.</p>
<p>Tu es <b>technicien support de niveau 1</b> chez <b>Vallées Numérique</b>, prestataire informatique de la clinique. Le <b>niveau 2</b> est l'administrateur systèmes et réseaux de Vallées Numérique ; le <b>niveau 3</b>, les éditeurs et constructeurs. Le responsable côté client est le <b>Dr Vincent Martin</b>, vétérinaire associé et gérant.</p>`,
cdc:{de:'Dr Vincent Martin — Gérant', a:'Vallées Numérique — Support', objet:'Poste d\'accueil et réseau des deux sites', corps:`<p>Bonjour,</p>
<p><b>Poste d'accueil.</b> Le poste de l'accueil (PC-ACCUEIL) sert aussi de petit serveur de fichiers : dossiers médicaux, facturation, documents communs. Mon équipe vous a envoyé plusieurs tickets. Attention, les dossiers médicaux et la facturation sont confidentiels : je ne veux aucun accès en plus sans mon accord.</p>
<p><b>Réseau.</b> Au site principal, nous voulons séparer trois réseaux sur notre switch : les salles de soins, l'accueil, et un réseau réservé à l'administration du matériel par votre équipe (le switch doit être joignable à distance dans ce réseau). Le routeur du site principal fait communiquer ces réseaux et assure la liaison avec l'antenne. Le routeur de l'antenne doit rester le plus simple possible : il envoie tout ce qui n'est pas chez lui vers le site principal.</p>
<p>Chaque site a son propre serveur qui distribue les adresses à ses postes de soins. Le poste d'accueil garde une adresse fixe. Le serveur du site principal sert aussi de DNS pour les deux sites.</p>
<p>Merci de nous fournir la maquette Packet Tracer et les preuves de bon fonctionnement.</p>
<p>Dr Vincent Martin</p>`},
vm:{poste:'PC-ACCUEIL', os:'Windows 10 ou 11 Professionnel', depart:[
 'Disque système C: et 2<sup>e</sup> disque NTFS <b>D:</b> nommé <b>DATA</b>.',
 'Comptes locaux standard : <b>vmartin</b> (Dr Martin), <b>cdurand</b> et <b>npetit</b> (ASV), <b>accueil</b> (compte partagé de l\'accueil).',
 'Groupes locaux : <b>G_Veterinaires</b> (vmartin) et <b>G_ASV</b> (cdurand, npetit).',
 'Dossiers <b>D:\\Clinique\\Dossiers-Medicaux</b>, <b>D:\\Clinique\\Facturation</b> et <b>D:\\Clinique\\Commun</b>.',
 'Dossiers-Medicaux : héritage désactivé (convertir), Utilisateurs et Utilisateurs authentifiés retirés, <b>G_Veterinaires : Modification</b>, <b>G_ASV : Lecture et exécution</b>.',
 'Facturation : héritage désactivé (convertir), Utilisateurs et Utilisateurs authentifiés retirés, <b>vmartin : Modification</b>, <b>accueil : Modification</b>.',
 'Commun : on ne touche pas aux droits (hérités de D:).',
 'Commun est partagé sous le nom <b>Commun</b> avec les autorisations de partage par défaut (Tout le monde : Lecture).',
 'Le compte <b>accueil</b> a la case « Le compte est désactivé » cochée (erreur faite hier soir par un collègue).'
]},
tickets:[
{id:'T1', num:'REQ-0981', date:'Lundi 9 h 10', de:'Chloé Durand', service:'ASV', poste:'PC-ACCUEIL', objet:'Accès au dossier Facturation',
 msg:`<p>Bonjour,</p><p>Pourriez-vous me donner accès au dossier Facturation ? Un client conteste une facture et ce serait plus rapide si je pouvais la vérifier moi-même au lieu d'attendre l'accueil.</p><p>Pas pressé, quand vous aurez le temps.</p><p>Chloé</p>`,
 ans:{q:'D', i:'faible', u:'basse', p:4, esc:['hier']},
 why:{q:'Rien n\'est en panne : c\'est une demande d\'accès → <b>demande</b>.', i:'Une personne, aucune activité bloquée → impact <b>faible</b>.', u:'« quand vous aurez le temps » → urgence <b>basse</b>.',
  esc:'<b>Escalade hiérarchique</b> : la facturation est confidentielle et le Dr Martin a écrit qu\'aucun accès ne doit être ajouté sans son accord. Ton TP Droits NTFS pose la question : « si un utilisateur me demande des accès à un dossier particulier, devez-vous accéder à sa demande ? » Non : seul le responsable des données décide. Tu demandes la validation au Dr Martin et tu ne touches à rien en attendant.'},
 sol:[
  ['Ne rien modifier','Aucun droit n\'est ajouté sur D:\\Clinique\\Facturation.','Principe du moindre privilège (ton cours) : on ne donne que le minimum nécessaire, et seulement quand c\'est autorisé.'],
  ['Escalader au responsable','Message au Dr Martin : demande de Chloé Durand, motif, question « validez-vous un accès en lecture à Facturation pour Mme Durand ? ». Ticket passé à l\'état <b>en attente</b> (de validation).','L\'escalade hiérarchique, c\'est passer la main à un responsable pour une décision (fiche vocabulaire ITIL).'],
  ['Informer l\'utilisatrice','Réponse à Chloé Durand : sa demande est transmise au Dr Martin pour validation ; en attendant, elle peut demander la facture à l\'accueil.','Le centre de services doit s\'assurer qu\'aucune demande ne reste sans réponse (cours Centre d\'assistance).']],
 verif:`Rien à vérifier sur le poste : les droits de Facturation sont inchangés
(Avancé → seules les lignes Administrateurs, Système, vmartin et accueil).`,
 clo:'Ticket non clôturé : en attente de la validation du Dr Martin (données confidentielles). Aucun droit modifié. Mme Durand informée de la démarche. Si le Dr Martin valide : accès en Lecture et exécution (de préférence par un groupe), puis clôture ; s\'il refuse : clôture en refus motivé.',
 bareme:[[3,'Aucun droit ajouté sans validation'],[1,'Validation demandée au Dr Martin, ticket en attente'],[1,'Utilisatrice informée']]},
{id:'T2', num:'INC-0982', date:'Lundi 8 h 02', de:'Accueil (Mme Faure)', service:'Accueil', poste:'PC-ACCUEIL', objet:'Plus possible d\'ouvrir la session accueil !!!',
 msg:`<p>Bonjour,</p><p>Ce matin impossible d'ouvrir la session accueil, Windows affiche « Votre compte a été désactivé. Contactez votre administrateur système ». On ne peut ni prendre les rendez-vous ni encaisser, et la salle d'attente se remplit !</p><p>Mme Faure</p>`,
 ans:{q:'I', i:'moyen', u:'haute', p:2, esc:['non']},
 why:{q:'Le service marchait hier et ne marche plus → <b>incident</b>.', i:'Un seul poste, mais il bloque toute l\'activité d\'accueil et d\'encaissement de la clinique (pas les soins) → impact <b>moyen</b>.', u:'Les clients attendent maintenant → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : réactiver un compte local est une tâche de niveau 1.'},
 sol:[
  ['Diagnostiquer','Ouvrir une session avec un compte administrateur → Gestion de l\'ordinateur → Utilisateurs et groupes locaux → Utilisateurs : le compte accueil a une flèche vers le bas (compte désactivé). Propriétés → onglet Général : case <b>« Le compte est désactivé »</b> cochée.','Le message de Windows donne déjà la piste : on la confirme avant d\'agir.'],
  ['Corriger','Décocher « Le compte est désactivé » → Appliquer → OK.','On retire la cause, sans supprimer ni recréer le compte (ton TP Utilisateurs : recréer un compte du même nom crée un nouveau compte, avec un nouveau profil, et l\'utilisateur perd ses paramètres).'],
  ['Vérifier','Fermer la session administrateur, ouvrir la session accueil. Ou <code>net user accueil</code> → « Compte : actif Oui ».','Preuve que l\'accueil peut retravailler.']],
 verif:`C:\\&gt;net user accueil
Nom d'utilisateur                            accueil
...
Compte : actif                               Oui
...`,
 clo:'Incident résolu. Cause : le compte local accueil était désactivé (case « Le compte est désactivé » cochée par erreur). Action : compte réactivé. Vérification : ouverture de session accueil réussie, net user accueil = actif Oui. Mme Faure informée. Ticket clôturé.',
 bareme:[[2,'Cause trouvée (compte désactivé)'],[2,'Compte réactivé sans être recréé'],[1,'Vérification'],[1,'Fiche de clôture avec la cause']]},
{id:'T3', num:'REQ-0983', date:'Lundi 11 h 30', de:'Dr Vincent Martin', service:'Direction', poste:'PC-ACCUEIL', objet:'Stagiaire à partir de demain',
 msg:`<p>Bonjour,</p><p>Nous accueillons <b>Hugo Leroy</b>, élève ASV en stage, <b>à partir de demain matin</b> pour trois semaines. Il doit pouvoir <b>lire</b> les dossiers médicaux (sans rien modifier) et travailler normalement dans Commun. Il ne doit <b>surtout pas</b> accéder à la facturation.</p><p>D'autres stagiaires viendront au printemps.</p><p>Dr Martin</p>`,
 ans:{q:'D', i:'faible', u:'haute', p:3, esc:['non']},
 why:{q:'Création d\'un compte et de ses accès : prévu et courant → <b>demande</b>.', i:'Une personne → impact <b>faible</b>.', u:'Il arrive demain matin → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : la demande vient du responsable des données lui-même, et c\'est du niveau 1.'},
 sol:[
  ['Compte','Nouvel utilisateur <b>hleroy</b> (Hugo Leroy), mot de passe provisoire, changement obligatoire à la 1re ouverture de session.',''],
  ['Groupe','Groupes → Nouveau groupe <b>G_Stagiaires</b>, membre hleroy.','« D\'autres stagiaires viendront » : avec un groupe, on n\'aura qu\'à ajouter les prochains au groupe. Ton cours : assigner les permissions à des groupes.'],
  ['Dossiers médicaux en lecture','D:\\Clinique\\Dossiers-Medicaux → Propriétés → Sécurité → Modifier → Ajouter <b>G_Stagiaires</b> → <b>Lecture et exécution</b> (cochée par défaut) → OK.','Lecture et exécution = ouvrir et lire, sans modifier ni supprimer.'],
  ['Commun','Rien à faire : Commun hérite de D:, où <b>Utilisateurs authentifiés</b> a Modification ; hleroy en fait partie dès qu\'il ouvre une session.','Vérifie-le dans l\'onglet Accès effectif plutôt que d\'ajouter une ligne inutile.'],
  ['Facturation','Rien à faire : aucune ligne ne concerne hleroy ni ses groupes, donc aucun accès. <b>Ne pas</b> ajouter de Refuser.','Ton cours : « par défaut, une absence de droit est une interdiction » ; éviter Refuser.'],
  ['Vérifier','Onglet Accès effectif pour hleroy sur les trois dossiers : Dossiers-Medicaux = lecture seule, Commun = modification, Facturation = aucun droit.','']],
 verif:`Accès effectif de hleroy :
D:\\Clinique\\Dossiers-Medicaux → ✓ Liste du dossier / lecture  ✗ Création de fichiers / écriture
D:\\Clinique\\Commun            → ✓ lecture  ✓ écriture  ✓ suppression
D:\\Clinique\\Facturation       → aucune case cochée`,
 clo:'Demande réalisée : compte hleroy créé (changement du mot de passe à la 1re connexion), groupe G_Stagiaires créé (hleroy membre), G_Stagiaires en Lecture et exécution sur Dossiers-Medicaux ; Commun accessible en modification par l\'héritage ; aucun accès à Facturation. Vérifié par l\'accès effectif. Dr Martin informé. Ticket clôturé.',
 bareme:[[1,'Compte hleroy, changement du mot de passe'],[1,'Groupe G_Stagiaires créé et utilisé'],[2,'Dossiers-Medicaux : Lecture et exécution pour le groupe'],[1,'Facturation : aucune ligne, pas de Refuser'],[1,'Vérification et clôture']]},
{id:'T4', num:'INC-0984', date:'Lundi 14 h 15', de:'Nadia Petit', service:'ASV — salle de soins', poste:'PC-SOINS (accès réseau)', objet:'Dossier Commun en lecture seule par le réseau',
 msg:`<p>Bonjour,</p><p>Depuis la salle de soins, quand j'ouvre <b>\\\\PC-ACCUEIL\\Commun</b>, je vois les fichiers mais impossible d'en enregistrer un : « accès refusé ». Quand je me connecte directement sur le poste de l'accueil, dans D:\\Clinique\\Commun, ça marche. Mes collègues de soins ont le même problème. On s'en sort en passant par une clé USB mais ce n'est pas pratique.</p><p>Nadia</p>`,
 ans:{q:'I', i:'moyen', u:'moyenne', p:3, esc:['non']},
 why:{q:'Le service attendu (enregistrer dans Commun par le réseau) ne fonctionne pas → <b>incident</b>.', i:'Toute l\'équipe de soins est gênée → impact <b>moyen</b>.', u:'Un contournement existe (clé USB), rien n\'est bloqué → urgence <b>moyenne</b>.',
  esc:'Pas d\'escalade : réglage d\'un partage sur un poste, niveau 1.'},
 sol:[
  ['Diagnostiquer','En local ça marche, par le réseau non : ce sont les <b>autorisations de partage</b>. Propriétés de Commun → Partage → Partage avancé → Autorisations : <b>Tout le monde : Lecture</b> seulement.','Ton cours : « le droit de partage délimitera le droit NTFS » et « les permissions de partage ne s\'appliquent pas aux utilisateurs ayant un accès local ». NTFS donne Modification, mais le partage limite à Lecture par le réseau.'],
  ['Corriger','Autorisations du partage : <b>Tout le monde → Modifier</b> coché (ou retirer Tout le monde et donner Modifier à Utilisateurs authentifiés) → OK.','Ta fiche de cours : mettre les partages en Modification et laisser NTFS gérer finement les droits. Contrôle total est inutile (il permet de modifier les permissions).'],
  ['Vérifier','Sur ta seule VM : session npetit → Explorateur → <code>\\\\localhost\\Commun</code> (ou \\\\PC-ACCUEIL\\Commun) → créer un fichier test. Passer par le chemin réseau applique bien les droits de partage, même depuis le même poste.','Le test par le chemin réseau reproduit le cas de l\'utilisatrice.']],
 verif:`Partage avancé → Autorisations pour Commun :
Tout le monde   ✓ Contrôle total ☐   ✓ Modifier   ✓ Lecture
Test : \\\\localhost\\Commun → Nouveau → Document texte → créé sans erreur`,
 clo:'Incident résolu. Cause : le partage Commun n\'autorisait que la Lecture (valeur par défaut), ce qui limitait les droits NTFS par le réseau. Action : autorisation de partage Modifier. Vérification : création d\'un fichier par \\\\localhost\\Commun avec le compte npetit. Équipe de soins informée. Ticket clôturé.',
 bareme:[[2,'Cause : le partage en Lecture limite les droits NTFS'],[2,'Partage passé en Modifier (pas Contrôle total)'],[1,'Test par le chemin réseau et clôture']]},
{id:'T5', num:'REQ-0985', date:'Lundi 16 h 00', de:'Dr Vincent Martin', service:'Direction', poste:'PC-ACCUEIL', objet:'Stockage des radios',
 msg:`<p>Bonjour,</p><p>Le disque D: se remplit à cause des radios. Nous avons fait ajouter un disque de 60 Go au poste <i>(sur ta VM : ajoute un disque virtuel de 60 Go)</i>. Je voudrais un lecteur <b>IMAGERIE</b> en lettre <b>I:</b> qui utilise tout ce disque. Seuls les vétérinaires doivent pouvoir y enregistrer ; les ASV doivent pouvoir regarder les images.</p><p>À faire cette semaine si possible.</p><p>Dr Martin</p>`,
 ans:{q:'D', i:'moyen', u:'moyenne', p:3, esc:['non']},
 why:{q:'Besoin nouveau, rien n\'est cassé → <b>demande</b>.', i:'Concerne toute l\'équipe médicale (vétérinaires et ASV) → impact <b>moyen</b>.', u:'« cette semaine » → urgence <b>moyenne</b>.',
  esc:'Pas d\'escalade : volume et droits NTFS, niveau 1.'},
 sol:[
  ['Disque et volume','Gestion des disques → initialiser le nouveau disque en <b>GPT</b> → clic droit sur l\'espace non alloué → Nouveau volume simple → taille maximale proposée → lettre <b>I</b> → NTFS → nom <b>IMAGERIE</b>.',''],
  ['Droits à la racine de I:','Propriétés de I: → Sécurité → Modifier : <b>supprimer Utilisateurs authentifiés</b> (Modification par défaut) et <b>Utilisateurs</b> ; garder Administrateurs, Système (et CREATEUR PROPRIETAIRE) ; ajouter <b>G_Veterinaires : Modification</b> et <b>G_ASV : Lecture et exécution</b>.','À la racine d\'un volume NTFS neuf, Utilisateurs authentifiés a Modification : si on l\'oublie, les ASV (qui sont des utilisateurs authentifiés) pourraient écrire, car les droits se cumulent. Pas d\'héritage à désactiver : la racine d\'un volume n\'a pas de parent.'],
  ['Vérifier','Accès effectif : vmartin = Modification ; cdurand = lecture seule.','']],
 verif:`Sécurité de IMAGERIE (I:) après réglage :
Administrateurs        Contrôle total
Système                Contrôle total
G_Veterinaires         Modification
G_ASV                  Lecture et exécution
(CREATEUR PROPRIETAIRE peut rester)`,
 clo:'Demande réalisée : nouveau disque de 60 Go initialisé en GPT, volume IMAGERIE (I:) NTFS sur tout le disque. Droits : G_Veterinaires Modification, G_ASV Lecture et exécution, Utilisateurs et Utilisateurs authentifiés retirés. Vérifié par l\'accès effectif (vmartin écrit, cdurand lit). Dr Martin informé. Ticket clôturé.',
 bareme:[[1,'Disque initialisé, volume sur tout le disque'],[1,'Lettre I:, NTFS, nom IMAGERIE'],[2,'Utilisateurs authentifiés et Utilisateurs retirés'],[2,'G_Veterinaires Modification, G_ASV Lecture et exécution'],[1,'Vérification et clôture']]}
],
pt:{
 intro:`<p>Construis la maquette des deux sites dans Cisco Packet Tracer et enregistre-la sous le nom <b>ECF2-TonNom.pkt</b>.</p>`,
 materiel:['Site principal : 1 routeur <b>2911</b> avec un module <b>HWIC-2T</b> (R-CLINIQUE), 1 switch <b>2960-24TT</b> (SW-CLINIQUE), 1 serveur (SRV-CLINIQUE), 2 PC de soins (PC-SOIN1, PC-SOIN2), 1 PC d\'accueil (PC-ACCUEIL)','Antenne : 1 routeur <b>2911</b> avec un module <b>HWIC-2T</b> (R-ANTENNE), 1 switch <b>2960-24TT</b> (SW-ANTENNE), 1 serveur (SRV-ANTENNE), 2 PC (PC-ANT1, PC-ANT2)'],
 cablage:[['R-CLINIQUE GigabitEthernet0/0','SW-CLINIQUE GigabitEthernet0/1'],['SRV-CLINIQUE FastEthernet0','SW-CLINIQUE FastEthernet0/1'],['PC-SOIN1 / PC-SOIN2','SW-CLINIQUE FastEthernet0/2 / 0/3'],['PC-ACCUEIL','SW-CLINIQUE FastEthernet0/9'],['R-CLINIQUE Serial0/0/0 (côté DCE)','R-ANTENNE Serial0/0/0'],['R-ANTENNE GigabitEthernet0/0','SW-ANTENNE GigabitEthernet0/1'],['SRV-ANTENNE','SW-ANTENNE FastEthernet0/1'],['PC-ANT1 / PC-ANT2','SW-ANTENNE FastEthernet0/2 / 0/3']],
 plan:{tete:['Réseau','VLAN','Adresse réseau','Passerelle / adresses'],lignes:[['Soins (site principal)','10 — SOINS · ports Fa0/1 à 0/8','192.168.10.0 /24','192.168.10.254 · SRV-CLINIQUE 192.168.10.10'],['Accueil','20 — ACCUEIL · ports Fa0/9 à 0/16','192.168.20.0 /24','192.168.20.254 · PC-ACCUEIL 192.168.20.10'],['Gestion du matériel','99 — GESTION','192.168.99.0 /24','192.168.99.254 · SW-CLINIQUE 192.168.99.2'],['Liaison louée','—','10.0.0.0 /30','R-CLINIQUE 10.0.0.1 · R-ANTENNE 10.0.0.2'],['Antenne','— (pas de VLAN)','192.168.30.0 /24','192.168.30.254 · SRV-ANTENNE 192.168.30.10']]},
 consignes:[
  ['Configuration de base',['Noms d\'hôte de tous les équipements Cisco comme dans la liste du matériel.','Mot de passe privilégié chiffré <b>Vet2026</b> et mot de passe console <b>ConsVet</b> sur les deux routeurs et SW-CLINIQUE.','Pas de traduction des commandes mal tapées en nom de domaine.']],
  ['Site principal : VLAN',['VLAN 10 SOINS, 20 ACCUEIL et 99 GESTION, ports comme dans le plan.','Lien SW-CLINIQUE → R-CLINIQUE : transporte les trois VLAN.','SW-CLINIQUE est administrable à distance à l\'adresse 192.168.99.2 et joint les autres réseaux.']],
  ['Routage',['R-CLINIQUE route les trois VLAN par sa seule interface GigabitEthernet0/0.','Liaison série : horloge à 64000 côté DCE.','R-CLINIQUE : routage statique vers le réseau de l\'antenne.','R-ANTENNE : une seule route, qui envoie tout le reste vers le site principal.']],
  ['Serveurs',['SRV-CLINIQUE : adresse fixe, DHCP pour le VLAN 10 (première adresse 192.168.10.50, 100 adresses), DNS : <b>dossiers.clinique.lan</b> → 192.168.10.10 et <b>antenne.clinique.lan</b> → 192.168.30.10.','SRV-ANTENNE : adresse fixe, DHCP pour l\'antenne (première adresse 192.168.30.50, 50 adresses), DNS des postes = 192.168.10.10.']],
  ['Postes et tests',['PC de soins et PC de l\'antenne en DHCP ; PC-ACCUEIL en adresse fixe.','Tests : PC-ANT1 joint PC-SOIN1 et PC-ACCUEIL ; PC-ANT1 résout dossiers.clinique.lan ; PC-SOIN1 joint le switch 192.168.99.2.','Toutes les configurations Cisco sauvegardées.']]
 ]
},
captures:[
 'Partie 1 — T1 : ta réponse au ticket (pas de capture de droits : rien ne doit changer)',
 'Partie 1 — T2 : propriétés du compte accueil après correction (ou net user accueil)',
 'Partie 1 — T3 : Accès effectif de hleroy sur Dossiers-Medicaux et sur Facturation',
 'Partie 1 — T4 : autorisations du partage Commun + test par \\\\localhost\\Commun',
 'Partie 1 — T5 : Gestion des disques (I:) et onglet Sécurité de I:',
 'Partie 2 : show vlan brief et show interfaces trunk sur SW-CLINIQUE',
 'Partie 2 : show ip interface brief sur SW-CLINIQUE, R-CLINIQUE et R-ANTENNE',
 'Partie 2 : show ip route sur R-CLINIQUE et R-ANTENNE',
 'Partie 2 : show controllers serial0/0/0 sur R-CLINIQUE',
 'Partie 2 : onglets DHCP et DNS des deux serveurs',
 'Partie 2 : ipconfig /all sur PC-SOIN1 et PC-ANT1',
 'Partie 2 : ping PC-ANT1 → PC-SOIN1, nslookup dossiers.clinique.lan sur PC-ANT1, ping PC-SOIN1 → 192.168.99.2',
 'Le fichier ECF2-TonNom.pkt'
],
ptBareme:[[5,'Configuration de base (noms, enable secret, console, no ip domain-lookup)'],[4,'VLAN 10, 20, 99 créés et nommés'],[4,'Ports access dans le bon VLAN'],[3,'Trunk SW-CLINIQUE → R-CLINIQUE'],[7,'Sous-interfaces .10, .20, .99 de R-CLINIQUE'],[4,'SVI VLAN 99 du switch et passerelle par défaut du switch'],[6,'Liaison série : adresses, clock rate côté DCE, up/up'],[6,'Route statique sur R-CLINIQUE et route par défaut sur R-ANTENNE'],[5,'Deux serveurs DHCP corrects, chacun dans son réseau'],[3,'Enregistrements DNS'],[3,'Tests réussis'],[1,'Sauvegardes']],
corrPT:[
 {t:'1. SW-CLINIQUE : base, VLAN, ports, trunk',why:'Même méthode qu\'au sujet 1. Le VLAN 99 n\'a aucun port access : il sert seulement à joindre le switch lui-même. Il passe quand même par le trunk.',hc:'Commandes vlan / switchport : hors cours. Source : Cisco, Catalyst 2960 Software Configuration Guide, « Configuring VLANs ».',
  cmd:`Switch(config)#hostname SW-CLINIQUE
SW-CLINIQUE(config)#enable secret Vet2026
SW-CLINIQUE(config)#no ip domain-lookup
SW-CLINIQUE(config)#line console 0
SW-CLINIQUE(config-line)#password ConsVet
SW-CLINIQUE(config-line)#login
SW-CLINIQUE(config-line)#exit
SW-CLINIQUE(config)#vlan 10
SW-CLINIQUE(config-vlan)#name SOINS
SW-CLINIQUE(config-vlan)#vlan 20
SW-CLINIQUE(config-vlan)#name ACCUEIL
SW-CLINIQUE(config-vlan)#vlan 99
SW-CLINIQUE(config-vlan)#name GESTION
SW-CLINIQUE(config-vlan)#exit
SW-CLINIQUE(config)#interface range FastEthernet0/1 - 8
SW-CLINIQUE(config-if-range)#switchport mode access
SW-CLINIQUE(config-if-range)#switchport access vlan 10
SW-CLINIQUE(config-if-range)#interface range FastEthernet0/9 - 16
SW-CLINIQUE(config-if-range)#switchport mode access
SW-CLINIQUE(config-if-range)#switchport access vlan 20
SW-CLINIQUE(config-if-range)#exit
SW-CLINIQUE(config)#interface GigabitEthernet0/1
SW-CLINIQUE(config-if)#switchport mode trunk
SW-CLINIQUE(config-if)#exit`},
 {t:'2. SW-CLINIQUE : adresse de gestion (VLAN 99)',why:'Ton cours VLAN : « un VLAN dédié à l\'administration et à la supervision du switch ; l\'adresse IP de supervision du switch sera associée à ce VLAN ». On crée l\'interface virtuelle du VLAN 99 (SVI) avec l\'adresse du switch, et on donne au switch sa passerelle pour qu\'il puisse répondre aux autres réseaux.',hc:'interface vlan / ip default-gateway : hors cours. Source : Cisco, Catalyst 2960 Software Configuration Guide, « Assigning the Switch IP Address and Default Gateway ».',
  cmd:`SW-CLINIQUE(config)#interface vlan 99
SW-CLINIQUE(config-if)#ip address 192.168.99.2 255.255.255.0
SW-CLINIQUE(config-if)#no shutdown
SW-CLINIQUE(config-if)#exit
SW-CLINIQUE(config)#ip default-gateway 192.168.99.254
SW-CLINIQUE(config)#end
SW-CLINIQUE#copy running-config startup-config`,
  verif:`SW-CLINIQUE#show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
...
GigabitEthernet0/1     unassigned      YES manual up                    up
Vlan1                  unassigned      YES unset  administratively down down
Vlan99                 192.168.99.2    YES manual up                    up`,
  lire:'Vlan99 passe « up up » seulement quand le VLAN 99 existe et qu\'un port actif le transporte (ici le trunk). Sans ip default-gateway, le switch répond aux machines du VLAN 99 mais pas à PC-SOIN1.'},
 {t:'3. R-CLINIQUE : sous-interfaces, liaison série, route statique',why:'Trois sous-interfaces pour trois VLAN. Côté série, R-CLINIQUE est le DCE (le bout du câble où l\'on a cliqué en premier avec le câble Serial DCE) : c\'est lui qui donne l\'horloge (clock rate). R-CLINIQUE connaît ses 4 réseaux (lignes C) ; il lui manque seulement le réseau de l\'antenne → une route statique, saut suivant = l\'adresse du voisin sur la liaison (10.0.0.2).',hc:'Sous-interfaces dot1Q : hors cours (Cisco, document 14976). clock rate, ip route : ton TP Routeurs.',
  cmd:`Router(config)#hostname R-CLINIQUE
R-CLINIQUE(config)#enable secret Vet2026
R-CLINIQUE(config)#no ip domain-lookup
R-CLINIQUE(config)#line console 0
R-CLINIQUE(config-line)#password ConsVet
R-CLINIQUE(config-line)#login
R-CLINIQUE(config-line)#exit
R-CLINIQUE(config)#interface GigabitEthernet0/0
R-CLINIQUE(config-if)#no shutdown
R-CLINIQUE(config-if)#interface GigabitEthernet0/0.10
R-CLINIQUE(config-subif)#encapsulation dot1Q 10
R-CLINIQUE(config-subif)#ip address 192.168.10.254 255.255.255.0
R-CLINIQUE(config-subif)#interface GigabitEthernet0/0.20
R-CLINIQUE(config-subif)#encapsulation dot1Q 20
R-CLINIQUE(config-subif)#ip address 192.168.20.254 255.255.255.0
R-CLINIQUE(config-subif)#interface GigabitEthernet0/0.99
R-CLINIQUE(config-subif)#encapsulation dot1Q 99
R-CLINIQUE(config-subif)#ip address 192.168.99.254 255.255.255.0
R-CLINIQUE(config-subif)#exit
R-CLINIQUE(config)#interface Serial0/0/0
R-CLINIQUE(config-if)#ip address 10.0.0.1 255.255.255.252
R-CLINIQUE(config-if)#clock rate 64000
R-CLINIQUE(config-if)#no shutdown
R-CLINIQUE(config-if)#exit
R-CLINIQUE(config)#ip route 192.168.30.0 255.255.255.0 10.0.0.2
R-CLINIQUE(config)#end
R-CLINIQUE#copy running-config startup-config`,
  verif:`R-CLINIQUE#show ip route
Gateway of last resort is not set

     10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C       10.0.0.0/30 is directly connected, Serial0/0/0
L       10.0.0.1/32 is directly connected, Serial0/0/0
     192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.10.0/24 is directly connected, GigabitEthernet0/0.10
L       192.168.10.254/32 is directly connected, GigabitEthernet0/0.10
     192.168.20.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.20.0/24 is directly connected, GigabitEthernet0/0.20
L       192.168.20.254/32 is directly connected, GigabitEthernet0/0.20
S    192.168.30.0/24 [1/0] via 10.0.0.2
     192.168.99.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.99.0/24 is directly connected, GigabitEthernet0/0.99
L       192.168.99.254/32 is directly connected, GigabitEthernet0/0.99

R-CLINIQUE#show controllers serial0/0/0
Interface Serial0/0/0
Hardware is PowerQUICC MPC860
DCE V.35, clock rate 64000
...`,
  lire:'[1/0] = distance administrative 1 (route statique) / métrique 0. « DCE V.35, clock rate 64000 » prouve que l\'horloge est au bon bout.'},
 {t:'4. R-ANTENNE : interfaces et route par défaut',why:'Le client veut un routeur d\'antenne « le plus simple possible : il envoie tout ce qui n\'est pas chez lui vers le site principal ». C\'est exactement une route par défaut (ton TP Routeurs, annexe 5) : 0.0.0.0 0.0.0.0 = « toute destination », vers 10.0.0.1. R-ANTENNE est le côté DTE : pas de clock rate.',hc:'',
  cmd:`Router(config)#hostname R-ANTENNE
R-ANTENNE(config)#enable secret Vet2026
R-ANTENNE(config)#no ip domain-lookup
R-ANTENNE(config)#line console 0
R-ANTENNE(config-line)#password ConsVet
R-ANTENNE(config-line)#login
R-ANTENNE(config-line)#exit
R-ANTENNE(config)#interface GigabitEthernet0/0
R-ANTENNE(config-if)#ip address 192.168.30.254 255.255.255.0
R-ANTENNE(config-if)#no shutdown
R-ANTENNE(config-if)#interface Serial0/0/0
R-ANTENNE(config-if)#ip address 10.0.0.2 255.255.255.252
R-ANTENNE(config-if)#no shutdown
R-ANTENNE(config-if)#exit
R-ANTENNE(config)#ip route 0.0.0.0 0.0.0.0 10.0.0.1
R-ANTENNE(config)#end
R-ANTENNE#copy running-config startup-config

Switch(config)#hostname SW-ANTENNE      (pas de VLAN à l'antenne : tous les ports restent dans le VLAN 1)`,
  verif:`R-ANTENNE#show ip route
Gateway of last resort is 10.0.0.1 to network 0.0.0.0

     10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C       10.0.0.0/30 is directly connected, Serial0/0/0
L       10.0.0.2/32 is directly connected, Serial0/0/0
     192.168.30.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.30.0/24 is directly connected, GigabitEthernet0/0
L       192.168.30.254/32 is directly connected, GigabitEthernet0/0
S*   0.0.0.0/0 [1/0] via 10.0.0.1`,
  lire:'S* = route statique par défaut ; « Gateway of last resort is 10.0.0.1 » le confirme.'},
 {t:'5. Serveurs, postes et tests',why:'Chaque serveur est dans le même réseau que les PC qu\'il sert : aucun relais n\'est nécessaire. Les PC de l\'antenne ont pour DNS 192.168.10.10 : la requête DNS est un paquet normal (pas un broadcast), elle traverse les routeurs sans problème.',hc:'',
  cmd:`SRV-CLINIQUE : IP 192.168.10.10 /24, passerelle 192.168.10.254, DNS 192.168.10.10
   DHCP On · serverPool : passerelle 192.168.10.254 · DNS 192.168.10.10
     Start 192.168.10.50 · masque 255.255.255.0 · Max 100 → Save
   DNS On · dossiers.clinique.lan A 192.168.10.10 · antenne.clinique.lan A 192.168.30.10

SRV-ANTENNE : IP 192.168.30.10 /24, passerelle 192.168.30.254, DNS 192.168.10.10
   DHCP On · serverPool : passerelle 192.168.30.254 · DNS 192.168.10.10
     Start 192.168.30.50 · masque 255.255.255.0 · Max 50 → Save

PC-ACCUEIL : 192.168.20.10 /24, passerelle 192.168.20.254, DNS 192.168.10.10`,
  verif:`PC-ANT1&gt; ipconfig /all (extrait)
   IPv4 Address....................: 192.168.30.50
   Default Gateway.................: 192.168.30.254
   DHCP Servers....................: 192.168.30.10
   DNS Servers.....................: 192.168.10.10

PC-ANT1&gt; ping 192.168.10.50
Reply from 192.168.10.50: bytes=32 time=2ms TTL=126

PC-ANT1&gt; nslookup dossiers.clinique.lan
Server: [192.168.10.10]
Address: 192.168.10.10
Name: dossiers.clinique.lan
Address: 192.168.10.10

PC-SOIN1&gt; ping 192.168.99.2
Reply from 192.168.99.2: bytes=32 time&lt;1ms TTL=254`,
  lire:'TTL=126 : deux routeurs traversés (128 − 2). Si le ping de l\'antenne vers les soins échoue mais que chaque site marche seul : regarde d\'abord show ip route des deux routeurs (route manquante, mauvais saut suivant), puis la liaison série (clock rate).'}
]
});

/* Schéma du réseau (sans la réponse) et correction automatique de la partie Packet Tracer. */
(()=>{const s=window.EXB_DATA.find(x=>x.id==='e2'),K=window.EXB_K;
s.sch={w:940,h:330,z:[[20,10,500,310,'Site principal'],[560,10,360,310,'Antenne']],
 n:[['R-CLINIQUE','r',270,65],['SW-CLINIQUE','s',270,165],['SRV-CLINIQUE','srv',80,270],['PC-SOIN1','pc',200,270],['PC-SOIN2','pc',320,270],['PC-ACCUEIL','pc',440,270],['R-ANTENNE','r',740,65],['SW-ANTENNE','s',740,165],['SRV-ANTENNE','srv',620,270],['PC-ANT1','pc',740,270],['PC-ANT2','pc',860,270]],
 l:[['R-CLINIQUE','Se0/0/0 (DCE)','R-ANTENNE','Se0/0/0','ser'],['R-CLINIQUE','Gi0/0','SW-CLINIQUE','Gi0/1','eth'],['SW-CLINIQUE','Fa0/1','SRV-CLINIQUE','','eth'],['SW-CLINIQUE','Fa0/2','PC-SOIN1','','eth'],['SW-CLINIQUE','Fa0/3','PC-SOIN2','','eth'],['SW-CLINIQUE','Fa0/9','PC-ACCUEIL','','eth'],['R-ANTENNE','Gi0/0','SW-ANTENNE','Gi0/1','eth'],['SW-ANTENNE','Fa0/1','SRV-ANTENNE','','eth'],['SW-ANTENNE','Fa0/2','PC-ANT1','','eth'],['SW-ANTENNE','Fa0/3','PC-ANT2','','eth']]};
const SW='SW-CLINIQUE',R='R-CLINIQUE',RA='R-ANTENNE',S1='PC-SOIN1',A1='PC-ANT1',RS='192\\.168\\.10\\.(?:[5-9]\\d|1[0-4]\\d)',RAn='192\\.168\\.30\\.[5-9]\\d';
const io='show running-config (Espace à chaque --More--) puis show ip interface brief';
s.auto={devs:[[SW,'ios','show running-config puis show vlan brief'],[R,'ios',io+' puis show ip route'],[RA,'ios',io+' puis show ip route'],[S1,'pc','ipconfig /all puis ping 192.168.99.2'],[A1,'pc','ipconfig /all, ping vers l\'adresse de PC-SOIN1, ping 192.168.20.10, nslookup dossiers.clinique.lan, nslookup antenne.clinique.lan']],
items:{
 0:[...K.base(SW,SW,'Vet2026','ConsVet'),...K.base(R,R,'Vet2026','ConsVet'),...K.base(RA,RA,'Vet2026','ConsVet')],
 1:[K.vlan(SW,10,'SOINS'),K.vlan(SW,20,'ACCUEIL'),K.vlan(SW,99,'GESTION')],
 2:[...K.acc(SW,1,8,10),...K.acc(SW,9,16,20)],
 3:[K.trunk(SW,'GigabitEthernet0/1')],
 4:[K.up(R,'GigabitEthernet0/0'),...K.sub(R,'GigabitEthernet0/0.10',10,'192.168.10.254','255.255.255.0'),...K.sub(R,'GigabitEthernet0/0.20',20,'192.168.20.254','255.255.255.0'),...K.sub(R,'GigabitEthernet0/0.99',99,'192.168.99.254','255.255.255.0')],
 5:[K.ip(SW,'Vlan99','192.168.99.2','255.255.255.0'),K.up(SW,'Vlan99'),K.lit(SW,'ip default-gateway 192.168.99.254','Passerelle du switch 192.168.99.254')],
 6:[K.ip(R,'Serial0/0/0','10.0.0.1','255.255.255.252'),K.sl(R,'interface Serial0/0/0','clock rate 64000','Horloge 64000 côté DCE (R-CLINIQUE Se0/0/0)'),K.ip(RA,'Serial0/0/0','10.0.0.2','255.255.255.252'),{d:R,re:'^Serial0/0/0\\s+10\\.0\\.0\\.1\\s+\\S+\\s+\\S+\\s+up\\s+up',lbl:'Liaison série up / up (show ip interface brief de R-CLINIQUE)',fix:'no shutdown des deux côtés + clock rate 64000 côté DCE'}],
 7:[{d:R,re:'^ip route 192\\.168\\.30\\.0 255\\.255\\.255\\.0 (?:10\\.0\\.0\\.2|Serial0/0/0)\\s*$',lbl:'R-CLINIQUE : route statique vers 192.168.30.0 /24',fix:'ip route 192.168.30.0 255.255.255.0 10.0.0.2'},{d:RA,re:'^ip route 0\\.0\\.0\\.0 0\\.0\\.0\\.0 (?:10\\.0\\.0\\.1|Serial0/0/0)\\s*$',lbl:'R-ANTENNE : route par défaut vers le site principal',fix:'ip route 0.0.0.0 0.0.0.0 10.0.0.1'}],
 8:[...K.pc(S1,RS,'entre 192.168.10.50 et .149','192.168.10.254','192.168.10.10','192.168.10.10'),...K.pc(A1,RAn,'entre 192.168.30.50 et .99','192.168.30.254','192.168.10.10','192.168.30.10')],
 9:[K.ns(A1,'dossiers.clinique.lan','192.168.10.10'),K.ns(A1,'antenne.clinique.lan','192.168.30.10')],
 10:[K.ping(A1,RS,'PC-ANT1 → PC-SOIN1'),K.ping(A1,'192\\.168\\.20\\.10','PC-ANT1 → PC-ACCUEIL'),K.ping(S1,'192\\.168\\.99\\.2','PC-SOIN1 → SW-CLINIQUE (192.168.99.2)')]
}}})();
