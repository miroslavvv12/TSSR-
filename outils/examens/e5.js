/* Examen blanc ECF n° 5 — niveau complet+. Entreprise fictive. Contenu tiré des cours (ITIL, Droits NTFS et partage,
   Partitionnement, Gestion des utilisateurs, VLAN, Routeurs, NAT/PAT, DHCP, DNS) ; commandes absentes des cours marquées « hors cours » avec leur source. */
(window.EXB_DATA=window.EXB_DATA||[]).push({
id:'e5', num:5, niveau:'Complet +', titre:'Coopérative agricole des Coteaux de Saône',
resume:'7 tickets dont deux causes cachées et un P1 · 2 sites avec VLAN des deux côtés · OSPF · PAT + NAT statique · une panne cachée dans un switch',
contexte:`<p>La <b>Coopérative agricole des Coteaux de Saône</b> (CACS, coopérative fictive de 60 salariés et 200 agriculteurs adhérents) a deux sites : le <b>siège</b> à Mâcon (administration, comptabilité, service commercial, direction) et le <b>silo</b> de Tournus (réception des récoltes, pont-bascule pour peser les camions, laboratoire qui contrôle la qualité des grains). Une liaison louée relie les deux sites ; l'accès à Internet passe par un routeur du fournisseur d'accès (FAI) au siège.</p>
<p>Tu es <b>technicien support de niveau 1</b> chez <b>Bourgogne Numérique Services</b>, prestataire informatique de la coopérative. Le <b>niveau 2</b> est l'équipe systèmes et réseaux de Bourgogne Numérique Services (serveurs, sauvegardes, matériel) ; le <b>niveau 3</b>, les éditeurs (dont l'éditeur du logiciel de pesée), les constructeurs et le FAI. Ton interlocutrice est la directrice administrative, <b>Mme Laura Garcia</b>.</p>
<p>C'est la période des moissons : le silo reçoit des camions toute la journée. Un ancien prestataire a configuré le switch du silo avant de partir.</p>`,
cdc:{de:'Laura Garcia — Directrice administrative', a:'Bourgogne Numérique Services — Centre de services', objet:'Poste administratif, réseau des deux sites et extranet', corps:`<p>Bonjour,</p>
<p><b>1. Le poste administratif.</b> Le poste PC-ADMIN du siège héberge les dossiers de la comptabilité, du service commercial et de la direction. Vous avez reçu plusieurs tickets ; deux d'entre eux nous inquiètent, car des personnes voient ce qu'elles ne devraient pas voir ou ne voient plus ce qu'elles devraient voir. La confidentialité des salaires est essentielle.</p>
<p><b>2. Le réseau.</b> Au siège, trois réseaux séparés : administration, commercial et gestion du matériel. Au silo, deux réseaux séparés : le silo (pont-bascule et bureaux) et le laboratoire. Nous voulons :</p>
<ul><li>que les deux routeurs apprennent automatiquement les réseaux de l'autre site ;</li>
<li>que tous les postes des deux sites accèdent à Internet par le routeur du FAI, qui ne connaît que nos adresses publiques ;</li>
<li>que notre <b>extranet</b> (le serveur où les adhérents consultent leurs livraisons) soit joignable depuis Internet à l'adresse publique <b>203.0.113.11</b> ;</li>
<li>que les postes reçoivent leur adresse automatiquement, d'un serveur placé dans leur réseau ; le poste du laboratoire garde une adresse fixe ;</li>
<li>un DNS unique pour toute la coopérative, au siège ;</li>
<li>nos équipements protégés par mot de passe.</li></ul>
<p>Enfin, l'ancien prestataire nous a laissé la configuration du switch du silo : reprenez-la telle quelle et vérifiez que tout fonctionne. Le laboratoire nous dit qu'il « n'a jamais eu le réseau ».</p>
<p>Laura Garcia</p>`},
vm:{poste:'PC-ADMIN', os:'Windows 10 ou 11 Professionnel', depart:[
 'Disque système C: et 2<sup>e</sup> disque NTFS <b>D:</b> nommé <b>DONNEES</b>. Ajoute aussi un disque virtuel vide de <b>80 Go</b>, sans l\'initialiser (ticket T4).',
 'Comptes locaux standard : <b>ebrun</b> (Emma Brun, comptable), <b>mrobert</b> (Michel Robert, commercial), <b>bmercier</b> (Bruno Mercier, commercial), <b>lgarcia</b> (Laura Garcia, directrice administrative). Mots de passe au choix.',
 'Groupes locaux : <b>G_Compta</b> (ebrun), <b>G_Commercial</b> (mrobert, bmercier), <b>G_Direction</b> (lgarcia).',
 'Dossiers : <b>D:\\CACS\\Compta</b>, <b>D:\\CACS\\Commercial</b>, <b>D:\\CACS\\Commercial\\bmercier</b>, <b>D:\\CACS\\Direction</b>.',
 'Compta : héritage désactivé (convertir), Utilisateurs et Utilisateurs authentifiés retirés, <b>G_Compta : Modification</b>. Crée dedans <b>bilan-2026.txt</b> et <b>notes.txt</b>. Sur <b>bilan-2026.txt seulement</b> : Avancé → Désactiver l\'héritage → Convertir, puis supprime la ligne <b>G_Compta</b> (erreur de l\'ancien prestataire, à reproduire telle quelle).',
 'Commercial : héritage désactivé (convertir), Utilisateurs et Utilisateurs authentifiés retirés, <b>G_Commercial : Modification</b>. Crée dedans <b>tarifs-silo.txt</b>. Sur le sous-dossier <b>bmercier</b>, ajoute <b>bmercier : Modification</b>.',
 'Ensuite, <b>supprime le compte bmercier</b>, puis recrée un compte <b>bmercier</b> (même nom) et remets-le dans G_Commercial : c\'est ce qu\'a fait un collègue hier.',
 'Direction : droits hérités de D: (ne change rien). Crée dedans <b>salaires-2026.txt</b>.'
]},
tickets:[
{id:'T1', num:'REQ-2026-2201', date:'Lundi 16 h 30', de:'Laura Garcia', service:'Direction administrative', poste:'PC-ADMIN', objet:'Deux saisonniers demain matin',
 msg:`<p>Bonjour,</p><p>Deux saisonniers arrivent <b>demain à 7 h</b> pour les moissons : <b>Lucas Petit</b> et <b>Rosa Gomez</b>. Merci de leur créer un compte sur PC-ADMIN et de les regrouper dans un groupe <b>G_Saisonniers</b>, pour que nous puissions leur donner des accès plus tard en une seule fois.</p><p>Je leur remettrai leur mot de passe à leur arrivée.</p><p>L. Garcia</p>`,
 ans:{q:'D', i:'faible', u:'haute', p:3, esc:['non']},
 why:{q:'Création de comptes prévue → <b>demande</b>.', i:'Deux personnes, aucun service bloqué → impact <b>faible</b>.', u:'Ils arrivent demain à 7 h, ce doit être prêt ce soir → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : comptes et groupes locaux, niveau 1. La demande vient de la directrice administrative, qui a autorité.'},
 sol:[
  ['Créer les comptes','Gestion de l\'ordinateur → Utilisateurs → Nouvel utilisateur : <b>lpetit</b> (Lucas Petit) et <b>rgomez</b> (Rosa Gomez), description « Saisonnier moissons », mot de passe provisoire, case <b>« L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session »</b>.',''],
  ['Créer le groupe','Groupes → Nouveau groupe → <b>G_Saisonniers</b>, description, Ajouter → lpetit ; rgomez → Vérifier les noms → Créer.','Ton cours : on donne les droits aux groupes ; plus tard, un seul réglage suffira pour tous les saisonniers.'],
  ['Vérifier','<code>net localgroup G_Saisonniers</code> → lpetit et rgomez.','']],
 verif:`C:\\&gt;net localgroup G_Saisonniers
Nom alias     G_Saisonniers
Membres
-------------------------------------------------------------------------------
lpetit
rgomez`,
 clo:'Demande réalisée : comptes lpetit et rgomez créés (mot de passe provisoire, changement obligatoire à la prochaine ouverture de session), groupe G_Saisonniers créé avec les deux comptes. Vérifié par net localgroup. Mme Garcia informée. Ticket clôturé.',
 bareme:[[1,'Deux comptes créés, changement de mot de passe obligatoire'],[1,'Groupe G_Saisonniers avec les deux membres'],[1,'Vérification et clôture']]},
{id:'T2', num:'INC-2026-2204', date:'Mardi 7 h 20', de:'Sylvain Fontaine', service:'Silo de Tournus (responsable)', poste:'—', objet:'URGENT pont-bascule bloqué',
 msg:`<p>URGENT !!!</p><p>Le logiciel de pesée du pont-bascule affiche « Connexion à la base impossible » depuis 7 h. On ne peut plus peser aucun camion, donc plus rien ne rentre au silo. Il y a déjà <b>quinze bennes</b> qui attendent sur la route, en pleine moisson, et d'autres arrivent.</p><p>S. Fontaine</p>`,
 ans:{q:'I', i:'fort', u:'haute', p:1, esc:['fonc']},
 why:{q:'Interruption non prévue d\'un service → <b>incident</b>.', i:'Toute l\'activité du silo est arrêtée, et les adhérents attendent → impact <b>fort</b>.', u:'Bloquant tout de suite, en pleine moisson → urgence <b>haute</b>.',
  esc:'<b>Escalade fonctionnelle</b> immédiate vers le niveau 2 (serveur et base de données), qui fera appel à l\'éditeur du logiciel (niveau 3) si besoin. Rien à réparer sur ta VM. Pour un P1, on prévient aussi son responsable.'},
 sol:[
  ['Qualifier et recueillir','Ticket en P1 tout de suite. Noter le message exact, l\'heure de début, ce qui est touché (tous les postes du pont-bascule ? un seul ?), ce qui a changé récemment.','Le niveau 1 enregistre, qualifie et transmet un dossier complet (cours Centre d\'assistance).'],
  ['Escalader et informer','Transfert immédiat au niveau 2 avec ces informations ; responsable prévenu. Informer M. Fontaine de la prise en charge et proposer une solution de contournement si elle existe (pesées notées sur papier, ressaisies ensuite).','Solution de contournement = limiter l\'impact sans traiter la cause.']],
 verif:'Rien à faire sur ta VM pour ce ticket.',
 clo:'Ticket transféré en P1 au niveau 2 (logiciel de pesée : « Connexion à la base impossible » depuis 7 h, silo arrêté, 15 camions en attente). Responsable prévenu. Contournement proposé : pesées sur papier. M. Fontaine informé. Clôture par le N2 après rétablissement et vérification avec l\'utilisateur.',
 bareme:[[1,'Informations recueillies et transmises au N2, pas d\'intervention hasardeuse'],[1,'Utilisateur informé, contournement proposé, responsable prévenu']]},
{id:'T3', num:'INC-2026-2207', date:'Mardi 8 h 45', de:'Emma Brun', service:'Comptabilité', poste:'PC-ADMIN', objet:'Accès refusé sur le bilan',
 msg:`<p>Bonjour,</p><p>Je n'arrive pas à ouvrir <b>bilan-2026.txt</b> dans le dossier Compta : « Accès refusé ». Les autres fichiers du dossier s'ouvrent très bien, et je suis bien dans le groupe de la compta. Je dois envoyer le bilan au commissaire aux comptes <b>avant midi</b>.</p><p>Emma</p>`,
 ans:{q:'I', i:'faible', u:'haute', p:3, esc:['non']},
 why:{q:'Elle devrait pouvoir ouvrir ce fichier et ne peut pas → <b>incident</b>.', i:'Une personne → impact <b>faible</b>.', u:'Envoi avant midi → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : droits NTFS sur un fichier, niveau 1.'},
 sol:[
  ['Chercher la cause','Propriétés de bilan-2026.txt → Sécurité → Avancé : bouton « <b>Activer l\'héritage</b> » proposé (l\'héritage est désactivé sur ce fichier) et aucune ligne G_Compta. Les autres fichiers ont la ligne G_Compta « héritée de D:\\CACS\\Compta ». Accès effectif de ebrun = aucun.','Un fichier hérite normalement des droits de son dossier. Ici, quelqu\'un a coupé l\'héritage sur CE fichier et retiré G_Compta : c\'est la cause cachée. Le dossier, lui, est juste.'],
  ['Corriger','Avancé → <b>Activer l\'héritage</b> → Appliquer. (Les lignes Administrateurs et Système copiées peuvent rester.)','Réactiver l\'héritage remet le fichier en accord avec son dossier. Ajouter G_Compta à la main marcherait aussi, mais laisserait le fichier « à part » et créerait une exception à gérer. Ne jamais donner Contrôle total à Tout le monde pour « débloquer ».'],
  ['Vérifier','Accès effectif de ebrun sur bilan-2026.txt = Modification ; elle ouvre le fichier.','']],
 verif:`Paramètres de sécurité avancés de bilan-2026.txt après correction :
Autoriser  G_Compta          Modification    Hérité de D:\\CACS\\Compta
Autoriser  Administrateurs   Contrôle total  Hérité de D:\\CACS\\Compta
Autoriser  Système           Contrôle total  Hérité de D:\\CACS\\Compta`,
 clo:'Incident résolu au niveau 1. Cause : héritage désactivé sur le seul fichier bilan-2026.txt, sans la ligne G_Compta. Action : héritage réactivé sur le fichier. Vérifié par l\'accès effectif et l\'ouverture du fichier par Mme Brun à 9 h. Ticket clôturé.',
 bareme:[[3,'Cause trouvée : héritage désactivé sur le fichier, G_Compta absent'],[1,'Héritage réactivé (aucun droit excessif ajouté)'],[1,'Vérification et clôture']]},
{id:'T4', num:'REQ-2026-2210', date:'Mardi 10 h 00', de:'Sylvain Fontaine', service:'Silo de Tournus', poste:'PC-ADMIN', objet:'Disque pour les archives du silo',
 msg:`<p>Bonjour,</p><p>Le disque de 80 Go est arrivé <i>(déjà ajouté à ta VM)</i>. Nous voudrions un lecteur <b>S:</b> nommé <b>SILO-ARCHIVES</b> de <b>50 Go</b> pour les relevés de pesée, et un lecteur <b>T:</b> nommé <b>TRANSFERT</b> avec tout le reste.</p><p>Ce n'est pas urgent, pour la fin des moissons.</p><p>S. Fontaine</p>`,
 ans:{q:'D', i:'faible', u:'basse', p:4, esc:['non']},
 why:{q:'Besoin nouveau → <b>demande</b>.', i:'Rien de bloqué → impact <b>faible</b>.', u:'« fin des moissons » → urgence <b>basse</b>.',
  esc:'Pas d\'escalade : gestion des disques, niveau 1.'},
 sol:[
  ['Initialiser','Gestion des disques → Initialiser le disque → <b>GPT</b>.',''],
  ['Premier volume','Clic droit sur l\'espace non alloué → Nouveau volume simple → <b>51200 Mo</b> → lettre <b>S</b> → NTFS → nom <b>SILO-ARCHIVES</b>.','50 × 1024 = 51 200 Mo.'],
  ['Second volume','Clic droit sur l\'espace non alloué restant → Nouveau volume simple → taille maximale proposée → lettre <b>T</b> → NTFS → nom <b>TRANSFERT</b>.','« Tout le reste » = la taille maximale proposée par l\'assistant (un peu moins de 30 Go, car le disque fait 80 Go « commerciaux » et Windows compte en 1024).'],
  ['Vérifier','Gestion des disques : S: 50 Go et T: le reste, plus aucun espace non alloué.','']],
 verif:'Disque 2 : SILO-ARCHIVES (S:) 50,00 Go NTFS · TRANSFERT (T:) ≈ 29,9 Go NTFS · plus d\'espace non alloué',
 clo:'Demande réalisée : disque de 80 Go initialisé en GPT, SILO-ARCHIVES (S:) 50 Go NTFS et TRANSFERT (T:) sur le reste, NTFS. Vérifié dans la Gestion des disques. M. Fontaine informé. Ticket clôturé.',
 bareme:[[1,'Disque initialisé'],[1,'S: SILO-ARCHIVES 50 Go NTFS'],[1,'T: TRANSFERT sur tout le reste, vérification']]},
{id:'T5', num:'INC-2026-2213', date:'Mardi 11 h 15', de:'Laura Garcia', service:'Direction administrative', poste:'PC-ADMIN', objet:'Un commercial a ouvert le fichier des salaires',
 msg:`<p>Bonjour,</p><p>Michel Robert, du service commercial, m'a dit en toute honnêteté qu'il avait pu ouvrir <b>salaires-2026.txt</b> dans le dossier <b>Direction</b>. Seule la direction doit pouvoir lire et modifier ce dossier. C'est très grave : merci de corriger <b>immédiatement</b>.</p><p>L. Garcia</p>`,
 ans:{q:'I', i:'moyen', u:'haute', p:2, esc:['hier','non']},
 why:{q:'Des personnes non autorisées accèdent à des données confidentielles → <b>incident</b> (de sécurité).', i:'Tous les comptes du poste peuvent lire les salaires de toute l\'entreprise → impact <b>moyen</b> (aucun service arrêté, mais des données sensibles exposées).', u:'La fuite continue tant que ce n\'est pas corrigé → urgence <b>haute</b>.',
  esc:'La correction est de niveau 1. On accepte « pas d\'escalade » ; la meilleure réponse est une <b>escalade hiérarchique</b> pour information : des données personnelles (salaires) ont été exposées, ton responsable et la direction doivent le savoir pour décider de la suite.'},
 sol:[
  ['Cause','Propriétés de Direction → Sécurité → Avancé : toutes les lignes sont « héritées de D:\\ » ; <b>Utilisateurs authentifiés : Modification</b> et Utilisateurs : Lecture et exécution donnent l\'accès à tout le monde.','Un dossier créé à la racine de D: hérite de ses droits : personne n\'avait protégé Direction.'],
  ['Corriger','Avancé → <b>Désactiver l\'héritage</b> → <b>Convertir</b> → supprimer <b>Utilisateurs</b> et <b>Utilisateurs authentifiés</b> → ajouter <b>G_Direction : Modification</b>. Aucune ligne Refuser.','Moindre privilège : seule la direction a une ligne. Un Refuser à Utilisateurs bloquerait aussi lgarcia (elle est membre de Utilisateurs).'],
  ['Vérifier et informer','Accès effectif : lgarcia = Modification, mrobert = aucun accès. Informer Mme Garcia et son responsable (données exposées).','']],
 verif:`Sécurité de Direction : Administrateurs Contrôle total · Système Contrôle total · G_Direction Modification
(plus de ligne Utilisateurs ni Utilisateurs authentifiés)`,
 clo:'Incident résolu au niveau 1. Cause : Direction héritait des droits de D: (Utilisateurs authentifiés Modification). Action : héritage désactivé (converti), Utilisateurs et Utilisateurs authentifiés retirés, G_Direction Modification. Vérifié par l\'accès effectif (mrobert n\'a plus accès). Mme Garcia et mon responsable informés de l\'exposition des données. Ticket clôturé.',
 bareme:[[2,'Héritage coupé en convertissant, Utilisateurs et Utilisateurs authentifiés retirés, G_Direction Modification, sans Refuser'],[1,'Vérification par l\'accès effectif, direction informée']]},
{id:'T6', num:'INC-2026-2216', date:'Mardi 14 h 00', de:'Bruno Mercier', service:'Commercial', poste:'PC-ADMIN', objet:'Plus accès à mon dossier',
 msg:`<p>Bonjour,</p><p>Hier mon compte a été supprimé par erreur, puis un collègue l'a recréé avec le même nom. Depuis, j'ai « Accès refusé » sur mon dossier <b>Commercial\\bmercier</b>, alors que j'accède bien au reste du dossier Commercial. J'en ai besoin pour une réunion client <b>demain</b>.</p><p>Bruno</p>`,
 ans:{q:'I', i:'faible', u:'moyenne', p:4, esc:['non']},
 why:{q:'Accès perdu → <b>incident</b>.', i:'Une personne → impact <b>faible</b>.', u:'Besoin demain → urgence <b>moyenne</b>.',
  esc:'Pas d\'escalade : droits NTFS, niveau 1.'},
 sol:[
  ['Cause','Propriétés de Commercial\\bmercier → Sécurité : une ligne « <b>Compte inconnu (S-1-5-21-…)</b> » avec Modification, et aucune ligne bmercier.','Windows ne reconnaît pas un compte par son nom mais par son <b>SID</b> (identifiant de sécurité unique). Le compte recréé porte le même nom mais un nouveau SID : les anciens droits pointent vers l\'ancien compte, qui n\'existe plus. (Ton TP Utilisateurs : supprimer puis recréer = un compte différent.)'],
  ['Corriger','Sécurité → Modifier : ajouter <b>bmercier : Modification</b> ; supprimer la ligne <b>Compte inconnu</b>.','La ligne orpheline ne sert plus à rien et brouille la lecture des droits.'],
  ['Vérifier','Accès effectif de bmercier sur son dossier = Modification.','Pour éviter cela : désactiver un compte au lieu de le supprimer.']],
 verif:'Sécurité de Commercial\\bmercier : bmercier Modification · plus de « Compte inconnu »',
 clo:'Incident résolu au niveau 1. Cause : compte bmercier supprimé puis recréé, nouveau SID ; l\'ancienne autorisation pointait vers l\'ancien SID (Compte inconnu). Action : bmercier ajouté en Modification sur son dossier, ligne orpheline supprimée. Vérifié par l\'accès effectif. M. Mercier informé. Ticket clôturé.',
 bareme:[[1,'Cause expliquée : nouveau SID, ligne « Compte inconnu »'],[1,'bmercier remis en Modification'],[1,'Ligne orpheline supprimée, vérification']]},
{id:'T7', num:'REQ-2026-2219', date:'Mardi 15 h 40', de:'Michel Robert', service:'Commercial', poste:'PC-ADMIN', objet:'Protéger le fichier des tarifs du silo',
 msg:`<p>Bonjour,</p><p>Je suis le seul responsable du fichier <b>tarifs-silo.txt</b> dans Commercial. Les autres commerciaux doivent pouvoir le lire, mais <b>seul moi</b> dois pouvoir le modifier. Le reste du dossier ne change pas.</p><p>Quand vous aurez un moment.</p><p>Michel Robert</p>`,
 ans:{q:'D', i:'faible', u:'basse', p:4, esc:['non']},
 why:{q:'Besoin nouveau → <b>demande</b>.', i:'Peu de personnes, rien de bloqué → impact <b>faible</b>.', u:'« quand vous aurez un moment » → urgence <b>basse</b>.',
  esc:'Pas d\'escalade.'},
 sol:[
  ['Couper l\'héritage du fichier seulement','Propriétés de tarifs-silo.txt → Sécurité → Avancé → <b>Désactiver l\'héritage</b> → <b>Convertir</b>.','On veut une exception pour ce seul fichier : le dossier Commercial ne change pas.'],
  ['Régler les droits','Modifier : <b>G_Commercial</b> → décocher Modification et Écriture, garder <b>Lecture et exécution</b> ; ajouter <b>mrobert : Modification</b>.','Les droits se cumulent : mrobert a Lecture par le groupe + Modification en direct = Modification. Un Refuser Écriture sur G_Commercial bloquerait aussi mrobert, qui en est membre : à éviter.'],
  ['Vérifier','Accès effectif : mrobert = Modification ; bmercier = lecture.','']],
 verif:'Sécurité de tarifs-silo.txt : G_Commercial Lecture et exécution · mrobert Modification · Administrateurs et Système Contrôle total',
 clo:'Demande réalisée : héritage désactivé sur tarifs-silo.txt (converti), G_Commercial en Lecture et exécution, mrobert en Modification. Vérifié par l\'accès effectif (mrobert modifie, bmercier lit). M. Robert informé. Ticket clôturé.',
 bareme:[[1,'Héritage coupé sur le fichier seul, G_Commercial en lecture, mrobert en Modification'],[1,'Pas de Refuser, vérification']]}
],
pt:{
 intro:`<p>Construis la maquette des deux sites et de l'accès Internet dans Cisco Packet Tracer, enregistre-la sous le nom <b>ECF5-TonNom.pkt</b>.</p>`,
 materiel:['Siège : 1 routeur <b>2911</b> + <b>HWIC-2T</b> (R-SIEGE), 1 switch <b>2960-24TT</b> (SW-SIEGE), serveurs <b>SRV-SIEGE</b>, <b>SRV-EXTRANET</b> et <b>SRV-COM</b>, PC <b>PC-ADM1</b> et <b>PC-COM1</b>','Silo : 1 routeur <b>2911</b> + <b>HWIC-2T</b> (R-SILO), 1 switch <b>2960-24TT</b> (SW-SILO), serveur <b>SRV-SILO</b>, PC <b>PC-SILO1</b> et <b>PC-LABO1</b>','Fournisseur d\'accès : 1 routeur <b>2911</b> (R-FAI), 1 switch <b>2960-24TT</b> (SW-FAI), 1 serveur <b>SRV-WEB</b> et 1 PC <b>PC-EXTERNE</b> (un adhérent sur Internet)'],
 cablage:[['R-SIEGE Gi0/0','SW-SIEGE Gi0/1'],['SRV-SIEGE / SRV-EXTRANET / PC-ADM1','SW-SIEGE Fa0/1 / Fa0/2 / Fa0/3'],['SRV-COM / PC-COM1','SW-SIEGE Fa0/11 / Fa0/12'],['R-SIEGE Se0/0/0 (côté DCE)','R-SILO Se0/0/0'],['R-SIEGE Gi0/1','R-FAI Gi0/0'],['R-FAI Gi0/1','SW-FAI Gi0/1'],['SRV-WEB / PC-EXTERNE','SW-FAI Fa0/1 / Fa0/2'],['R-SILO Gi0/0','SW-SILO Gi0/1'],['SRV-SILO / PC-SILO1','SW-SILO Fa0/1 / Fa0/2'],['PC-LABO1','SW-SILO Fa0/11']],
 plan:{tete:['Réseau','VLAN / ports','Adresse réseau','Adresses imposées'],lignes:[['Administration (siège)','10 — ADMIN · Fa0/1 à 0/10','192.168.10.0 /24','passerelle .254 · SRV-SIEGE .10 · SRV-EXTRANET .20'],['Commercial (siège)','20 — COMMERCIAL · Fa0/11 à 0/20','192.168.20.0 /24','passerelle .254 · SRV-COM .10'],['Gestion (siège)','99 — GESTION','192.168.99.0 /24','passerelle .254 · SW-SIEGE .2'],['Silo','30 — SILO · Fa0/1 à 0/10','192.168.30.0 /24','passerelle .254 · SRV-SILO .10'],['Laboratoire','40 — LABO · Fa0/11 à 0/20','192.168.40.0 /24','passerelle .254 · PC-LABO1 .10'],['Liaison entre sites','—','10.0.12.0 /30','R-SIEGE .1 · R-SILO .2'],['Lien FAI (adresses publiques)','—','203.0.113.8 /29','R-FAI .9 · R-SIEGE .10 · extranet publié en .11'],['« Internet »','—','198.51.100.0 /24','R-FAI .254 · SRV-WEB .10 · PC-EXTERNE .20']]},
 scripts:[
  ['R-FAI (fourni par le FAI, à coller tel quel)',`enable
configure terminal
hostname R-FAI
interface GigabitEthernet0/0
 ip address 203.0.113.9 255.255.255.248
 no shutdown
interface GigabitEthernet0/1
 ip address 198.51.100.254 255.255.255.0
 no shutdown
end`],
  ['SW-SILO (laissé par l\'ancien prestataire, à coller tel quel)',`enable
configure terminal
hostname SW-SILO
vlan 30
 name SILO
vlan 40
 name LABO
exit
interface range FastEthernet0/1 - 10
 switchport mode access
 switchport access vlan 30
interface range FastEthernet0/11 - 20
 switchport mode access
 switchport access vlan 40
interface GigabitEthernet0/1
 switchport mode trunk
 switchport trunk allowed vlan 1,30
end`]],
 consignes:[
  ['Configuration de base',['Noms d\'hôte comme dans la liste du matériel. Sur R-SIEGE, R-SILO et SW-SIEGE : mot de passe privilégié chiffré <b>Coop2026</b>, console protégée par <b>ConsCoop</b>, pas de traduction des commandes mal tapées.']],
  ['Siège',['VLAN 10 ADMIN, 20 COMMERCIAL et 99 GESTION, ports du plan ; lien vers le routeur qui transporte les trois VLAN ; SW-SIEGE joignable à 192.168.99.2 depuis tous les réseaux.','R-SIEGE route les trois VLAN par sa seule interface Gi0/0.']],
  ['Silo',['Reprends la configuration laissée pour SW-SILO et fais en sorte que le silo ET le laboratoire fonctionnent.','R-SILO route les VLAN 30 et 40 par sa seule interface Gi0/0.']],
  ['Liaison et routage',['Liaison série à 64000, horloge côté DCE.','Routage dynamique <b>OSPF</b> (processus 1, zone 0) sur R-SIEGE et R-SILO.','R-SIEGE envoie vers R-FAI tout ce qui n\'est pas un réseau de la coopérative ; R-SILO l\'apprend par OSPF (rien de statique sur R-SILO).']],
  ['Accès Internet et extranet',['Tous les postes des deux sites sortent sur Internet avec l\'adresse 203.0.113.10 (traduction d\'adresses et de ports).','SRV-EXTRANET (192.168.10.20) est joignable depuis Internet à l\'adresse publique <b>203.0.113.11</b> (traduction un pour un).','Ne touche pas à R-FAI après avoir collé sa configuration.']],
  ['Serveurs et postes',['SRV-SIEGE : DHCP du VLAN 10 (première adresse 192.168.10.100, 50 adresses) et DNS de la coopérative : <b>intranet.cacs.lan</b> → 192.168.10.20, <b>silo.cacs.lan</b> → 192.168.30.10, <b>www.fournisseur.test</b> → 198.51.100.10.','SRV-COM : DHCP du VLAN 20 (première adresse 192.168.20.100, 50 adresses). SRV-SILO : DHCP du VLAN 30 (première adresse 192.168.30.100, 50 adresses). DNS distribué partout : 192.168.10.10.','SRV-EXTRANET : 192.168.10.20 /24 fixe, service HTTP actif. SRV-WEB : 198.51.100.10 /24, passerelle .254. PC-EXTERNE : 198.51.100.20 /24, passerelle .254.','PC-ADM1, PC-COM1 et PC-SILO1 en DHCP ; PC-LABO1 en adresse fixe.']],
  ['Tests et sauvegarde',['PC-SILO1 joint PC-ADM1, résout les noms de la coopérative et joint SRV-WEB ; PC-LABO1 joint SRV-SIEGE ; PC-EXTERNE joint 203.0.113.11 et ouvre http://203.0.113.11 dans son navigateur.','Configurations de R-SIEGE, R-SILO, SW-SIEGE et SW-SILO sauvegardées.']]
 ]
},
captures:[
 'Partie 1 — T1 : net localgroup G_Saisonniers',
 'Partie 1 — T3 : Paramètres de sécurité avancés de bilan-2026.txt AVANT et APRÈS',
 'Partie 1 — T4 : Gestion des disques (S: et T:)',
 'Partie 1 — T5 : Sécurité de Direction + Accès effectif de mrobert',
 'Partie 1 — T6 : Sécurité de Commercial\\bmercier AVANT (Compte inconnu) et APRÈS',
 'Partie 1 — T7 : Sécurité de tarifs-silo.txt',
 'Partie 2 : show vlan brief et show interfaces trunk sur SW-SIEGE et SW-SILO',
 'Partie 2 : show ip interface brief et show ip route sur les deux routeurs',
 'Partie 2 : show ip ospf neighbor sur les deux routeurs',
 'Partie 2 : show ip nat translations sur R-SIEGE après les tests',
 'Partie 2 : ipconfig /all sur PC-SILO1 et PC-COM1',
 'Partie 2 : ping PC-LABO1 → SRV-SIEGE, ping PC-SILO1 → SRV-WEB, navigateur de PC-EXTERNE sur http://203.0.113.11',
 'Le fichier ECF5-TonNom.pkt'
],
ptBareme:[[3,'Configuration de base (R-SIEGE, R-SILO, SW-SIEGE)'],[2,'VLAN 10, 20, 99 du siège'],[2,'Ports access du siège'],[1,'Trunk du siège'],[3,'Sous-interfaces .10, .20, .99 de R-SIEGE'],[1,'SVI de gestion et passerelle de SW-SIEGE'],[3,'Sous-interfaces .30 et .40 de R-SILO'],[3,'Liaison série (adresses, horloge DCE, up / up)'],[6,'OSPF sur les deux routeurs (bons network, zone 0, lien FAI non annoncé)'],[5,'Panne cachée de SW-SILO trouvée et corrigée (VLAN 40 refusé sur le trunk)'],[2,'Voisins OSPF FULL et routes O dans les deux sens'],[3,'Route par défaut vers R-FAI et default-information originate'],[6,'PAT : liste d\'accès, inside (dont Se0/0/0) / outside, overload'],[3,'NAT statique de SRV-EXTRANET vers 203.0.113.11'],[3,'Trois serveurs DHCP corrects'],[2,'Enregistrements DNS'],[3,'Tests réussis']],
corrPT:[
 {t:'1. SW-SIEGE',why:'Même méthode qu\'aux sujets précédents : VLAN, ports access, trunk vers le routeur, SVI de gestion + passerelle par défaut (le switch est un simple appareil du VLAN 99 : il lui faut une passerelle pour répondre aux autres réseaux).',hc:'Commandes vlan / switchport / interface vlan / ip default-gateway : hors cours (Cisco, Catalyst 2960 Software Configuration Guide).',
  cmd:`Switch(config)#hostname SW-SIEGE
SW-SIEGE(config)#enable secret Coop2026
SW-SIEGE(config)#no ip domain-lookup
SW-SIEGE(config)#line console 0
SW-SIEGE(config-line)#password ConsCoop
SW-SIEGE(config-line)#login
SW-SIEGE(config-line)#exit
SW-SIEGE(config)#vlan 10
SW-SIEGE(config-vlan)#name ADMIN
SW-SIEGE(config-vlan)#vlan 20
SW-SIEGE(config-vlan)#name COMMERCIAL
SW-SIEGE(config-vlan)#vlan 99
SW-SIEGE(config-vlan)#name GESTION
SW-SIEGE(config-vlan)#exit
SW-SIEGE(config)#interface range FastEthernet0/1 - 10
SW-SIEGE(config-if-range)#switchport mode access
SW-SIEGE(config-if-range)#switchport access vlan 10
SW-SIEGE(config-if-range)#interface range FastEthernet0/11 - 20
SW-SIEGE(config-if-range)#switchport mode access
SW-SIEGE(config-if-range)#switchport access vlan 20
SW-SIEGE(config-if-range)#interface GigabitEthernet0/1
SW-SIEGE(config-if)#switchport mode trunk
SW-SIEGE(config-if)#interface vlan 99
SW-SIEGE(config-if)#ip address 192.168.99.2 255.255.255.0
SW-SIEGE(config-if)#no shutdown
SW-SIEGE(config-if)#exit
SW-SIEGE(config)#ip default-gateway 192.168.99.254
SW-SIEGE(config)#end
SW-SIEGE#copy running-config startup-config`},
 {t:'2. R-SIEGE : base, sous-interfaces, liaison série, route par défaut',why:'Router-on-a-stick pour les trois VLAN, liaison série côté DCE (clock rate), lien vers le FAI en 203.0.113.10 /29 (masque 255.255.255.248 : 8 adresses, de .8 à .15). La route par défaut (0.0.0.0 0.0.0.0) envoie vers le FAI tout ce que le routeur ne connaît pas.',hc:'Sous-interfaces, clock rate : hors cours (Cisco, document 14976 ; « Configuring Serial Interfaces »).',
  cmd:`Router(config)#hostname R-SIEGE
R-SIEGE(config)#enable secret Coop2026
R-SIEGE(config)#no ip domain-lookup
R-SIEGE(config)#line console 0
R-SIEGE(config-line)#password ConsCoop
R-SIEGE(config-line)#login
R-SIEGE(config-line)#exit
R-SIEGE(config)#interface GigabitEthernet0/0
R-SIEGE(config-if)#no shutdown
R-SIEGE(config-if)#interface GigabitEthernet0/0.10
R-SIEGE(config-subif)#encapsulation dot1Q 10
R-SIEGE(config-subif)#ip address 192.168.10.254 255.255.255.0
R-SIEGE(config-subif)#interface GigabitEthernet0/0.20
R-SIEGE(config-subif)#encapsulation dot1Q 20
R-SIEGE(config-subif)#ip address 192.168.20.254 255.255.255.0
R-SIEGE(config-subif)#interface GigabitEthernet0/0.99
R-SIEGE(config-subif)#encapsulation dot1Q 99
R-SIEGE(config-subif)#ip address 192.168.99.254 255.255.255.0
R-SIEGE(config-subif)#interface Serial0/0/0
R-SIEGE(config-if)#ip address 10.0.12.1 255.255.255.252
R-SIEGE(config-if)#clock rate 64000
R-SIEGE(config-if)#no shutdown
R-SIEGE(config-if)#interface GigabitEthernet0/1
R-SIEGE(config-if)#ip address 203.0.113.10 255.255.255.248
R-SIEGE(config-if)#no shutdown
R-SIEGE(config-if)#exit
R-SIEGE(config)#ip route 0.0.0.0 0.0.0.0 203.0.113.9`},
 {t:'3. R-SILO : base, sous-interfaces .30 et .40, liaison série',why:'Même principe au silo : une sous-interface par VLAN sur Gi0/0. Le côté DTE de la liaison série ne prend pas de clock rate.',hc:'',
  cmd:`Router(config)#hostname R-SILO
R-SILO(config)#enable secret Coop2026
R-SILO(config)#no ip domain-lookup
R-SILO(config)#line console 0
R-SILO(config-line)#password ConsCoop
R-SILO(config-line)#login
R-SILO(config-line)#exit
R-SILO(config)#interface GigabitEthernet0/0
R-SILO(config-if)#no shutdown
R-SILO(config-if)#interface GigabitEthernet0/0.30
R-SILO(config-subif)#encapsulation dot1Q 30
R-SILO(config-subif)#ip address 192.168.30.254 255.255.255.0
R-SILO(config-subif)#interface GigabitEthernet0/0.40
R-SILO(config-subif)#encapsulation dot1Q 40
R-SILO(config-subif)#ip address 192.168.40.254 255.255.255.0
R-SILO(config-subif)#interface Serial0/0/0
R-SILO(config-if)#ip address 10.0.12.2 255.255.255.252
R-SILO(config-if)#no shutdown`},
 {t:'4. La panne cachée de SW-SILO',why:'La configuration laissée contient « switchport trunk allowed vlan 1,30 » : le trunk vers R-SILO ne laisse passer que les VLAN 1 et 30. Les trames du VLAN 40 (laboratoire) sont jetées par le switch : PC-LABO1 ne joint même pas sa passerelle 192.168.40.254, alors que tout est juste sur le routeur. C\'est pour cela que « le labo n\'a jamais eu le réseau ».',hc:'switchport trunk allowed vlan : hors cours. Source : Cisco, Catalyst 2960 Software Configuration Guide, « Configuring VLANs » → « Defining the Allowed VLANs on a Trunk ».',
  cmd:`SW-SILO#show interfaces trunk
Port        Mode         Encapsulation  Status        Native vlan
Gig0/1      on           802.1q         trunking      1

Port        Vlans allowed on trunk
Gig0/1      1,30                          ← le VLAN 40 manque

SW-SILO#configure terminal
SW-SILO(config)#interface GigabitEthernet0/1
SW-SILO(config-if)#switchport trunk allowed vlan add 40
     (ou : no switchport trunk allowed vlan → tous les VLAN passent)
SW-SILO(config-if)#end
SW-SILO#copy running-config startup-config`,
  lire:'Méthode de dépannage du bas vers le haut : PC-LABO1 a la bonne adresse et la bonne passerelle, mais le ping vers 192.168.40.254 échoue → problème de couche 2 entre le PC et le routeur → show vlan brief (Fa0/11 bien dans le VLAN 40) puis show interfaces trunk (VLAN 40 absent de « Vlans allowed ») → cause trouvée.'},
 {t:'5. OSPF et route par défaut annoncée',why:'Comme au sujet 3 : chaque routeur déclare ses réseaux dans le processus OSPF 1, zone 0, avec le masque générique. Le lien vers le FAI n\'est pas déclaré. default-information originate fait annoncer la route par défaut de R-SIEGE à R-SILO (ligne O*E2).',hc:'router ospf, network … area, passive-interface, default-information originate : hors cours. Source : Cisco, IP Routing: OSPF Configuration Guide.',
  cmd:`R-SIEGE(config)#router ospf 1
R-SIEGE(config-router)#network 192.168.10.0 0.0.0.255 area 0
R-SIEGE(config-router)#network 192.168.20.0 0.0.0.255 area 0
R-SIEGE(config-router)#network 192.168.99.0 0.0.0.255 area 0
R-SIEGE(config-router)#network 10.0.12.0 0.0.0.3 area 0
R-SIEGE(config-router)#default-information originate
R-SIEGE(config-router)#exit

R-SILO(config)#router ospf 1
R-SILO(config-router)#network 192.168.30.0 0.0.0.255 area 0
R-SILO(config-router)#network 192.168.40.0 0.0.0.255 area 0
R-SILO(config-router)#network 10.0.12.0 0.0.0.3 area 0
R-SILO(config-router)#end
R-SILO#copy running-config startup-config`,
  verif:`R-SILO#show ip route
...
Gateway of last resort is 10.0.12.1 to network 0.0.0.0
O    192.168.10.0/24 [110/65] via 10.0.12.1, 00:00:41, Serial0/0/0
O    192.168.20.0/24 [110/65] via 10.0.12.1, 00:00:41, Serial0/0/0
O    192.168.99.0/24 [110/65] via 10.0.12.1, 00:00:41, Serial0/0/0
O*E2 0.0.0.0/0 [110/1] via 10.0.12.1, 00:00:41, Serial0/0/0`,
  lire:'Coût 65 = 64 (liaison série) + 1 (Ethernet). Pas de voisin FULL ? Zones ou masques différents des deux côtés de la liaison, ou network qui ne couvre pas 10.0.12.0.'},
 {t:'6. PAT pour tous les postes et NAT statique pour l\'extranet',why:'Ton cours NAT/PAT. La PAT (overload) fait sortir tous les postes avec l\'adresse de Gi0/1 (203.0.113.10). Le NAT statique associe une adresse privée à une adresse publique, une pour une et dans les deux sens : depuis Internet, 203.0.113.11 mène à SRV-EXTRANET. Les interfaces côté coopérative sont inside (dont Se0/0/0, par où arrivent le silo et le labo), Gi0/1 est outside.',hc:'access-list, ip nat inside / outside, ip nat inside source list … overload, ip nat inside source static : hors cours. Source : Cisco, « Configure Network Address Translation » (document 13772).',
  cmd:`R-SIEGE(config)#access-list 1 permit 192.168.0.0 0.0.255.255
R-SIEGE(config)#interface GigabitEthernet0/0.10
R-SIEGE(config-subif)#ip nat inside
R-SIEGE(config-subif)#interface GigabitEthernet0/0.20
R-SIEGE(config-subif)#ip nat inside
R-SIEGE(config-subif)#interface GigabitEthernet0/0.99
R-SIEGE(config-subif)#ip nat inside
R-SIEGE(config-subif)#interface Serial0/0/0
R-SIEGE(config-if)#ip nat inside
R-SIEGE(config-if)#interface GigabitEthernet0/1
R-SIEGE(config-if)#ip nat outside
R-SIEGE(config-if)#exit
R-SIEGE(config)#ip nat inside source list 1 interface GigabitEthernet0/1 overload
R-SIEGE(config)#ip nat inside source static 192.168.10.20 203.0.113.11
R-SIEGE(config)#end
R-SIEGE#copy running-config startup-config`,
  verif:`R-SIEGE#show ip nat translations       (exemple après les tests)
Pro  Inside global      Inside local       Outside local      Outside global
---  203.0.113.11       192.168.10.20      ---                ---
icmp 203.0.113.10:5     192.168.30.100:5   198.51.100.10:5    198.51.100.10:5
tcp  203.0.113.11:80    192.168.10.20:80   198.51.100.20:1025 198.51.100.20:1025`,
  lire:'La ligne sans protocole (« --- ») est l\'association statique : elle est toujours là. Les lignes icmp / tcp en 203.0.113.10 avec des ports différents sont la PAT. Le silo ne sort pas sur Internet ? Il manque ip nat inside sur Se0/0/0, ou la route O*E2 sur R-SILO.'},
 {t:'7. Serveurs, postes et tests',why:'Un serveur DHCP par réseau de PC, branché dans ce réseau (règle de ton cours DHCP). Le DNS est au siège et sert toute la coopérative.',hc:'',
  cmd:`SRV-SIEGE : 192.168.10.10 /24 · passerelle .254 · DNS 192.168.10.10
   DHCP : On · passerelle 192.168.10.254 · DNS 192.168.10.10 · Start 192.168.10.100 · Max 50 → Save
   DNS : On · intranet.cacs.lan A 192.168.10.20 · silo.cacs.lan A 192.168.30.10 · www.fournisseur.test A 198.51.100.10
SRV-COM : 192.168.20.10 /24 · passerelle .254 · DHCP : passerelle 192.168.20.254 · DNS 192.168.10.10 · Start 192.168.20.100 · Max 50
SRV-SILO : 192.168.30.10 /24 · passerelle .254 · DHCP : passerelle 192.168.30.254 · DNS 192.168.10.10 · Start 192.168.30.100 · Max 50
SRV-EXTRANET : 192.168.10.20 /24 · passerelle 192.168.10.254 · Services → HTTP : On
PC-LABO1 : 192.168.40.10 /24 · passerelle 192.168.40.254 · DNS 192.168.10.10
PC-ADM1, PC-COM1, PC-SILO1 : DHCP`,
  verif:`C:\\&gt;ping 203.0.113.11          (sur PC-EXTERNE)
Reply from 203.0.113.11: bytes=32 time=1ms TTL=126

C:\\&gt;ping 192.168.10.10          (sur PC-LABO1, après la correction de SW-SILO)
Reply from 192.168.10.10: bytes=32 time=2ms TTL=126`,
  lire:'PC-EXTERNE joint 203.0.113.11 alors qu\'il ne connaît aucune adresse privée : c\'est la preuve que le NAT statique fonctionne.'}
]
});

/* Schéma du réseau (sans la réponse) et correction automatique de la partie Packet Tracer. */
(()=>{const s=window.EXB_DATA.find(x=>x.id==='e5'),K=window.EXB_K;
s.sch={w:980,h:480,z:[[380,8,500,124,'Fournisseur d\'accès (Internet)','b'],[20,140,560,330,'Siège (Mâcon)'],[610,170,350,300,'Silo (Tournus)']],
 n:[['R-FAI','r',460,55],['SW-FAI','s',620,55,'b'],['SRV-WEB','srv',760,38],['PC-EXTERNE','pc',820,98],['R-SIEGE','r',300,195],['SW-SIEGE','s',300,295],['SRV-SIEGE','srv',70,410],['SRV-EXTRANET','srv',175,410],['PC-ADM1','pc',280,410],['SRV-COM','srv',385,410],['PC-COM1','pc',495,410],['R-SILO','r',790,220],['SW-SILO','s',790,315],['SRV-SILO','srv',680,410],['PC-SILO1','pc',790,410],['PC-LABO1','pc',900,410]],
 l:[['R-SIEGE','Gi0/1','R-FAI','Gi0/0','eth'],['R-FAI','Gi0/1','SW-FAI','Gi0/1','eth'],['SW-FAI','Fa0/1','SRV-WEB','','eth'],['SW-FAI','Fa0/2','PC-EXTERNE','','eth'],['R-SIEGE','Se0/0/0 (DCE)','R-SILO','Se0/0/0','ser'],['R-SIEGE','Gi0/0','SW-SIEGE','Gi0/1','eth'],['SW-SIEGE','Fa0/1','SRV-SIEGE','','eth'],['SW-SIEGE','Fa0/2','SRV-EXTRANET','','eth'],['SW-SIEGE','Fa0/3','PC-ADM1','','eth'],['SW-SIEGE','Fa0/11','SRV-COM','','eth'],['SW-SIEGE','Fa0/12','PC-COM1','','eth'],['R-SILO','Gi0/0','SW-SILO','Gi0/1','eth'],['SW-SILO','Fa0/1','SRV-SILO','','eth'],['SW-SILO','Fa0/2','PC-SILO1','','eth'],['SW-SILO','Fa0/11','PC-LABO1','','eth']]};
const SW='SW-SIEGE',SS='SW-SILO',R='R-SIEGE',RS='R-SILO',AD='PC-ADM1',CO='PC-COM1',SI='PC-SILO1',LA='PC-LABO1',EX='PC-EXTERNE',OS='router ospf 1',RAD='192\\.168\\.10\\.1[0-4]\\d';
const io='show running-config (Espace à chaque --More--), show ip interface brief, show ip ospf neighbor, show ip route';
s.auto={devs:[[SW,'ios','show running-config puis show vlan brief'],[SS,'ios','show running-config puis show interfaces trunk'],[R,'ios',io],[RS,'ios',io],[AD,'pc','ipconfig /all'],[CO,'pc','ipconfig /all'],[SI,'pc','ipconfig /all, ping vers l\'adresse de PC-ADM1, ping 198.51.100.10, nslookup intranet.cacs.lan, nslookup www.fournisseur.test'],[LA,'pc','ipconfig /all puis ping 192.168.10.10'],[EX,'pc','ping 203.0.113.11']],
items:{
 0:[...K.base(SW,SW,'Coop2026','ConsCoop'),...K.base(R,R,'Coop2026','ConsCoop'),...K.base(RS,RS,'Coop2026','ConsCoop')],
 1:[K.vlan(SW,10,'ADMIN'),K.vlan(SW,20,'COMMERCIAL'),K.vlan(SW,99,'GESTION')],
 2:[...K.acc(SW,1,10,10),...K.acc(SW,11,20,20)],
 3:[K.trunk(SW,'GigabitEthernet0/1')],
 4:[K.up(R,'GigabitEthernet0/0'),...K.sub(R,'GigabitEthernet0/0.10',10,'192.168.10.254','255.255.255.0'),...K.sub(R,'GigabitEthernet0/0.20',20,'192.168.20.254','255.255.255.0'),...K.sub(R,'GigabitEthernet0/0.99',99,'192.168.99.254','255.255.255.0')],
 5:[K.ip(SW,'Vlan99','192.168.99.2','255.255.255.0'),K.lit(SW,'ip default-gateway 192.168.99.254','Passerelle du switch 192.168.99.254')],
 6:[K.up(RS,'GigabitEthernet0/0'),...K.sub(RS,'GigabitEthernet0/0.30',30,'192.168.30.254','255.255.255.0'),...K.sub(RS,'GigabitEthernet0/0.40',40,'192.168.40.254','255.255.255.0')],
 7:[K.ip(R,'Serial0/0/0','10.0.12.1','255.255.255.252'),K.sl(R,'interface Serial0/0/0','clock rate 64000','Horloge 64000 côté DCE (R-SIEGE Se0/0/0)'),K.ip(RS,'Serial0/0/0','10.0.12.2','255.255.255.252'),{d:R,re:'^Serial0/0/0\\s+10\\.0\\.12\\.1\\s+\\S+\\s+\\S+\\s+up\\s+up',lbl:'Liaison série up / up (show ip interface brief de R-SIEGE)',fix:'no shutdown des deux côtés + clock rate 64000 côté DCE'}],
 8:[K.sl(R,OS,'network 192.168.10.0 0.0.0.255 area 0'),K.sl(R,OS,'network 192.168.20.0 0.0.0.255 area 0'),K.sl(R,OS,'network 192.168.99.0 0.0.0.255 area 0'),K.sl(R,OS,'network 10.0.12.0 0.0.0.3 area 0'),K.sn(R,OS,'^\\s*network 203\\.0\\.113\\.','Le lien vers le FAI n\'est pas annoncé dans OSPF','retirer la ligne network 203.0.113.8 …'),
    K.sl(RS,OS,'network 192.168.30.0 0.0.0.255 area 0'),K.sl(RS,OS,'network 192.168.40.0 0.0.0.255 area 0'),K.sl(RS,OS,'network 10.0.12.0 0.0.0.3 area 0')],
 9:[K.sn(SS,'interface GigabitEthernet0/1','^\\s*switchport trunk allowed vlan (?!.*\\b40\\b)','Trunk de SW-SILO : le VLAN 40 est autorisé','interface GigabitEthernet0/1  puis  switchport trunk allowed vlan add 40'),K.trunk(SS,'GigabitEthernet0/1'),K.ping(LA,'192\\.168\\.10\\.10','PC-LABO1 → SRV-SIEGE (le labo a le réseau)')],
 10:[{d:R,re:'\\sFULL/',lbl:'R-SIEGE : voisin OSPF en FULL',fix:'même zone et bons network des deux côtés'},{d:RS,re:'\\sFULL/',lbl:'R-SILO : voisin OSPF en FULL',fix:'même zone et bons network des deux côtés'},{d:R,re:'^O\\s+192\\.168\\.40\\.0',lbl:'R-SIEGE apprend 192.168.40.0 par OSPF',fix:'network 192.168.40.0 0.0.0.255 area 0 sur R-SILO'},{d:RS,re:'^O\\s+192\\.168\\.10\\.0',lbl:'R-SILO apprend 192.168.10.0 par OSPF',fix:'network 192.168.10.0 0.0.0.255 area 0 sur R-SIEGE'}],
 11:[{d:R,re:'^ip route 0\\.0\\.0\\.0 0\\.0\\.0\\.0 (?:203\\.0\\.113\\.9|GigabitEthernet0/1)\\s*$',lbl:'R-SIEGE : route par défaut vers R-FAI',fix:'ip route 0.0.0.0 0.0.0.0 203.0.113.9'},K.sl(R,OS,'default-information originate'),{d:RS,re:'^O\\*E2\\s+0\\.0\\.0\\.0',lbl:'R-SILO reçoit la route par défaut par OSPF (O*E2)',fix:'default-information originate sur R-SIEGE'}],
 12:[{d:R,re:'^access-list \\d+ permit 192\\.168\\.0\\.0 0\\.0\\.255\\.255\\s*$',lbl:'Liste d\'accès : 192.168.0.0 0.0.255.255 (les deux sites)',fix:'access-list 1 permit 192.168.0.0 0.0.255.255'},K.sl(R,'interface GigabitEthernet0/0.10','ip nat inside'),K.sl(R,'interface GigabitEthernet0/0.20','ip nat inside'),K.sl(R,'interface Serial0/0/0','ip nat inside','Se0/0/0 en ip nat inside (sinon le silo ne sort pas)'),K.sl(R,'interface GigabitEthernet0/1','ip nat outside'),{d:R,re:'^ip nat inside source list \\S+ interface GigabitEthernet0/1 overload\\s*$',lbl:'Règle PAT : … interface GigabitEthernet0/1 overload',fix:'ip nat inside source list 1 interface GigabitEthernet0/1 overload'}],
 13:[{d:R,re:'^ip nat inside source static 192\\.168\\.10\\.20 203\\.0\\.113\\.11\\s*$',lbl:'NAT statique 192.168.10.20 ↔ 203.0.113.11',fix:'ip nat inside source static 192.168.10.20 203.0.113.11'},K.ping(EX,'203\\.0\\.113\\.11','PC-EXTERNE → 203.0.113.11 (l\'extranet depuis Internet)')],
 14:[...K.pc(AD,RAD,'entre 192.168.10.100 et .149',0,0,'192.168.10.10'),...K.pc(CO,'192\\.168\\.20\\.1[0-4]\\d','entre 192.168.20.100 et .149',0,0,'192.168.20.10'),...K.pc(SI,'192\\.168\\.30\\.1[0-4]\\d','entre 192.168.30.100 et .149','192.168.30.254','192.168.10.10','192.168.30.10')],
 15:[K.ns(SI,'intranet.cacs.lan','192.168.10.20'),K.ns(SI,'www.fournisseur.test','198.51.100.10')],
 16:[K.ping(SI,RAD,'PC-SILO1 → PC-ADM1'),K.ping(SI,'198\\.51\\.100\\.10','PC-SILO1 → SRV-WEB (Internet)'),K.ping(LA,'192\\.168\\.10\\.10','PC-LABO1 → SRV-SIEGE')]
}}})();
