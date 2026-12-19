/* Examen blanc ECF n° 4 — niveau intermédiaire+. Entreprise fictive. Contenu tiré des cours (ITIL, Droits NTFS et partage,
   Partitionnement, Gestion des utilisateurs, VLAN, Routeurs, DHCP, DNS) ; commandes absentes des cours marquées « hors cours » avec leur source. */
(window.EXB_DATA=window.EXB_DATA||[]).push({
id:'e4', num:4, niveau:'Intermédiaire +', titre:'Transports Garonne Fret',
resume:'6 tickets dont une cause cachée · 2 sites · RIP version 2 · router-on-a-stick · accès Telnet protégé · DHCP et DNS sur serveurs',
contexte:`<p><b>Transports Garonne Fret</b> (entreprise fictive de transport routier, 45 salariés) a deux sites : le <b>siège</b> à Agen (exploitation, direction, comptabilité) et l'<b>entrepôt</b> de Marmande (quais de chargement), reliés par une liaison louée.</p>
<p>Tu es <b>technicien support de niveau 1</b> chez <b>Sud-Ouest Infogérance</b>, prestataire informatique de l'entreprise. Le <b>niveau 2</b> est l'administrateur systèmes et réseaux de Sud-Ouest Infogérance (serveurs, sauvegardes, matériel réseau) ; le <b>niveau 3</b>, les éditeurs de logiciels et les constructeurs. Ton contact chez le client est la responsable administrative, <b>Mme Nadia Carpentier</b>.</p>
<p>Les tickets arrivent par le portail du centre de services. Tu les traites dans l'ordre de ton choix.</p>`,
cdc:{de:'Nadia Carpentier — Responsable administrative', a:'Sud-Ouest Infogérance — Centre de services', objet:'Poste d\'exploitation et réseau des deux sites', corps:`<p>Bonjour,</p>
<p><b>1. Le poste d'exploitation.</b> Le poste PC-EXPLOIT du siège contient les plannings, les tarifs et les documents des quais. Mes collègues vous ont envoyé plusieurs tickets. Attention : depuis la semaine dernière, nous avons des soucis de droits, et un document important a disparu. Merci de tout tracer.</p>
<p><b>2. Le réseau.</b> Au siège, nous voulons séparer l'exploitation et la direction sur notre switch. L'entrepôt garde un seul réseau. Nous souhaitons :</p>
<ul><li>que nos deux routeurs apprennent tout seuls les réseaux de l'autre site : nous ouvrons un 3<sup>e</sup> site l'an prochain et ne voulons pas tout ressaisir à la main ;</li>
<li>que les postes de l'exploitation et de l'entrepôt reçoivent leur adresse automatiquement, chacun du serveur de son site ; le poste de direction garde une adresse fixe ;</li>
<li>que notre logiciel de planning soit joignable par son nom depuis les deux sites ;</li>
<li>que le routeur du siège puisse être administré à distance par Sud-Ouest Infogérance, avec un mot de passe ;</li>
<li>que nos équipements soient protégés par mot de passe.</li></ul>
<p>Merci de nous rendre une maquette Packet Tracer qui prouve que tout fonctionne.</p>
<p>Cordialement,<br>Nadia Carpentier<br>Responsable administrative — Transports Garonne Fret</p>`},
vm:{poste:'PC-EXPLOIT', os:'Windows 10 ou 11 Professionnel', depart:[
 'Disque système C: et 2<sup>e</sup> disque NTFS <b>D:</b> nommé <b>DONNEES</b>.',
 'Comptes locaux standard : <b>mfaure</b> (Marion Faure, cheffe d\'exploitation), <b>tvidal</b> (Thomas Vidal, exploitation), <b>jmartin</b> (Julien Martin, chauffeur), <b>ncarpentier</b> (Nadia Carpentier, responsable administrative). Mots de passe au choix.',
 'Groupes locaux : <b>G_Exploitation</b> (mfaure, tvidal), <b>G_Interimaires</b> (tvidal), <b>G_Chauffeurs</b> (jmartin), <b>G_Direction</b> (ncarpentier).',
 'Dossiers : <b>D:\\GaronneFret\\Plannings</b> et <b>D:\\GaronneFret\\Tarifs</b>.',
 'Plannings : héritage désactivé (convertir), Utilisateurs et Utilisateurs authentifiés retirés, <b>G_Exploitation : Modification</b>, <b>G_Interimaires : Lecture et exécution</b>, et une ligne <b>G_Interimaires : Refuser — Écriture</b> ajoutée par l\'ancien prestataire.',
 'Tarifs : droits hérités de D: (ne change rien). Partage <b>Tarifs</b> créé avec <b>Tout le monde : Contrôle total</b>.',
 'Ajoute à la VM un disque virtuel vide de <b>40 Go</b> (pour le ticket T4), sans l\'initialiser.'
]},
tickets:[
{id:'T1', num:'REQ-2026-1180', date:'Mardi 5 h 40', de:'Marion Faure', service:'Exploitation (cheffe)', poste:'PC-EXPLOIT', objet:'Mot de passe oublié, les camions attendent',
 msg:`<p>Bonjour,</p><p>Je rentre de trois semaines de congé et j'ai oublié mon mot de passe. J'ai essayé plusieurs fois, rien à faire. C'est moi qui imprime les feuilles de route : les <b>12 chauffeurs</b> attendent dans la cour pour partir, les premiers départs sont à 6 h.</p><p>Je vous appelle du téléphone du quai.</p><p>Marion Faure</p>`,
 ans:{q:'D', i:'moyen', u:'haute', p:2, esc:['non']},
 why:{q:'Rien n\'est cassé : l\'utilisatrice a oublié son mot de passe. En ITIL, la réinitialisation d\'un mot de passe est l\'exemple type de <b>demande de service</b> (une demande courante, prévue, avec une procédure connue). Si tu as mis « incident », c\'est faux ici.',
  i:'Une seule personne a le problème, mais <b>12 chauffeurs</b> sont bloqués derrière elle → impact <b>moyen</b> (plusieurs personnes, pas toute l\'entreprise).', u:'Les départs sont à 6 h, dans 20 minutes → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : réinitialiser le mot de passe d\'un compte local est une tâche de niveau 1.'},
 sol:[
  ['Vérifier l\'identité','Avant de toucher au compte, s\'assurer que c\'est bien Mme Faure qui demande (rappel sur le poste du quai, ou confirmation par sa responsable).','Donner un nouveau mot de passe à la mauvaise personne ouvrirait le compte à quelqu\'un d\'autre.'],
  ['Réinitialiser','Gestion de l\'ordinateur → Utilisateurs et groupes locaux → Utilisateurs → clic droit sur <b>mfaure</b> → <b>Définir le mot de passe…</b> → Continuer → mot de passe provisoire. Puis Propriétés de mfaure → Général : cocher <b>« L\'utilisateur doit changer le mot de passe à la prochaine ouverture de session »</b> ; si la case « Le compte est verrouillé » est cochée, la décocher.','Le mot de passe provisoire est connu du technicien : Mme Faure doit choisir le sien à la connexion. Le compte a pu se verrouiller après plusieurs essais ratés.'],
  ['Vérifier','Mme Faure ouvre sa session, choisit son nouveau mot de passe et imprime les feuilles de route.','']],
 verif:'Ouverture de session de mfaure réussie, avec la demande de changement de mot de passe.',
 clo:'Demande réalisée : identité de Mme Faure vérifiée, mot de passe de mfaure réinitialisé (mot de passe provisoire, changement obligatoire à la prochaine ouverture de session). Connexion vérifiée avec l\'utilisatrice à 5 h 50, feuilles de route imprimées. Ticket clôturé.',
 bareme:[[1,'Identité vérifiée avant la réinitialisation'],[2,'Mot de passe réinitialisé + changement obligatoire à la prochaine ouverture'],[1,'Vérification avec l\'utilisatrice et clôture']]},
{id:'T2', num:'REQ-2026-1184', date:'Mardi 9 h 15', de:'Marion Faure', service:'Exploitation (cheffe)', poste:'PC-EXPLOIT', objet:'Nouveau dossier pour les quais',
 msg:`<p>Bonjour,</p><p>Pouvez-vous créer un dossier <b>Quais</b> à côté de Plannings ? L'exploitation doit pouvoir y créer et modifier les plans de chargement. Les chauffeurs doivent seulement pouvoir les lire. Personne d'autre ne doit y avoir accès, pas même la direction.</p><p>Pour la semaine prochaine, ce n'est pas pressé.</p><p>Merci, Marion</p>`,
 ans:{q:'D', i:'moyen', u:'basse', p:4, esc:['non']},
 why:{q:'Besoin nouveau, rien n\'est en panne → <b>demande</b>.', i:'Concerne deux équipes (exploitation et chauffeurs) → impact <b>moyen</b>.', u:'« la semaine prochaine, pas pressé » → urgence <b>basse</b>.',
  esc:'Pas d\'escalade : dossier et droits NTFS, niveau 1.'},
 sol:[
  ['Créer le dossier','Explorateur → D:\\GaronneFret → Nouveau dossier <b>Quais</b>.',''],
  ['Couper l\'héritage','Propriétés de Quais → Sécurité → Avancé → <b>Désactiver l\'héritage</b> → <b>Convertir</b> les autorisations héritées en autorisations explicites. Puis supprimer <b>Utilisateurs</b> et <b>Utilisateurs authentifiés</b>.','Quais hérite de D:, où Utilisateurs authentifiés a Modification : tout le monde (direction comprise) pourrait écrire. Convertir garde Administrateurs et Système, qu\'on veut garder.'],
  ['Donner les droits aux groupes','Sécurité → Modifier → Ajouter <b>G_Exploitation : Modification</b> et <b>G_Chauffeurs : Lecture et exécution</b>. Aucune ligne Refuser.','Ton cours : on donne les droits à des groupes, au plus juste (moindre privilège). « Personne d\'autre » = pas de ligne, pas besoin de Refuser.'],
  ['Vérifier','Avancé → onglet <b>Accès effectif</b> : tvidal = Modification ; jmartin = lecture ; ncarpentier = aucun accès.','']],
 verif:`Sécurité de Quais après réglage :
Administrateurs        Contrôle total
Système                Contrôle total
G_Exploitation         Modification
G_Chauffeurs           Lecture et exécution`,
 clo:'Demande réalisée : dossier D:\\GaronneFret\\Quais créé, héritage désactivé (autorisations converties), Utilisateurs et Utilisateurs authentifiés retirés, G_Exploitation en Modification, G_Chauffeurs en Lecture et exécution. Vérifié par l\'accès effectif (tvidal, jmartin, ncarpentier). Mme Faure informée. Ticket clôturé.',
 bareme:[[2,'Héritage désactivé en convertissant, Utilisateurs et Utilisateurs authentifiés retirés'],[2,'G_Exploitation Modification, G_Chauffeurs Lecture et exécution, aucun Refuser'],[1,'Vérification par l\'accès effectif et clôture']]},
{id:'T3', num:'INC-2026-1187', date:'Mardi 10 h 30', de:'Thomas Vidal', service:'Exploitation', poste:'PC-EXPLOIT', objet:'Toujours pas le droit d\'enregistrer les plannings',
 msg:`<p>Bonjour,</p><p>J'étais intérimaire et je suis embauché en CDI depuis lundi. Marion a demandé que j'aie les mêmes droits que l'équipe d'exploitation, et on m'a dit que c'était fait. Pourtant, quand j'enregistre le planning de demain dans <b>Plannings</b>, j'ai toujours « Accès refusé ». Je peux l'ouvrir, mais pas l'enregistrer.</p><p>Il doit être fini à <b>16 h</b> aujourd'hui pour les chauffeurs.</p><p>Thomas</p>`,
 ans:{q:'I', i:'faible', u:'haute', p:3, esc:['non']},
 why:{q:'Il devrait pouvoir enregistrer et il ne peut pas → <b>incident</b>.', i:'Un seul utilisateur bloqué → impact <b>faible</b>.', u:'Le planning doit être fini à 16 h aujourd\'hui → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : droits NTFS et groupes locaux, niveau 1.'},
 sol:[
  ['Chercher la cause','Propriétés de Plannings → Sécurité → Avancé → <b>Accès effectif</b> → tvidal : Écriture refusée. Le tableau des autorisations montre <b>G_Interimaires : Refuser — Écriture</b>. Propriétés de tvidal → <b>Membre de</b> : G_Exploitation (ajouté lundi) <b>et toujours G_Interimaires</b>.','Ton cours : les droits se cumulent, mais un <b>refus explicite l\'emporte</b> sur une autorisation. On l\'a ajouté à G_Exploitation sans le retirer de G_Interimaires : c\'est la cause cachée.'],
  ['Corriger au bon endroit','Propriétés de tvidal → Membre de → <b>G_Interimaires</b> → <b>Supprimer</b>. Ne pas toucher à la ligne Refuser : elle sert encore pour les autres intérimaires.','Supprimer la ligne Refuser ou donner des droits à tvidal en direct corrigerait son cas mais casserait la règle des intérimaires.'],
  ['Faire prendre en compte','tvidal ferme sa session et la rouvre.','Les groupes d\'un utilisateur sont lus à l\'ouverture de session : tant qu\'il ne s\'est pas reconnecté, il garde l\'ancien refus.'],
  ['Vérifier','Accès effectif de tvidal sur Plannings = Modification ; il enregistre le planning.','']],
 verif:`C:\\&gt;net user tvidal
...
Appartenance aux groupes locaux   *G_Exploitation  *Utilisateurs
(G_Interimaires n'apparaît plus)`,
 clo:'Incident résolu au niveau 1. Cause : tvidal était encore membre de G_Interimaires, qui a un refus explicite d\'écriture sur Plannings (le refus l\'emporte sur la Modification de G_Exploitation). Action : tvidal retiré de G_Interimaires, réouverture de session. Vérifié par l\'accès effectif et un enregistrement réussi. M. Vidal informé. Ticket clôturé.',
 bareme:[[3,'Cause trouvée : refus explicite de G_Interimaires, tvidal encore membre'],[2,'Correction : retiré de G_Interimaires (ligne Refuser gardée, pas de droit en direct)'],[1,'Réouverture de session, vérification et clôture']]},
{id:'T4', num:'REQ-2026-1190', date:'Mardi 11 h 45', de:'Nadia Carpentier', service:'Direction', poste:'PC-EXPLOIT', objet:'Bons de livraison scannés',
 msg:`<p>Bonjour,</p><p>Nous scannons désormais tous les bons de livraison. Un disque de 40 Go a été ajouté au poste <i>(déjà fait sur ta VM)</i>. Je voudrais un lecteur <b>L:</b> nommé <b>LIVRAISONS</b> de <b>25 Go</b>. Gardez le reste du disque libre : il servira plus tard.</p><p>Avant la fin du mois.</p><p>N. Carpentier</p>`,
 ans:{q:'D', i:'faible', u:'basse', p:4, esc:['non']},
 why:{q:'Besoin nouveau → <b>demande</b>.', i:'Aucun travail bloqué, peu de personnes concernées pour l\'instant → impact <b>faible</b>.', u:'« avant la fin du mois » → urgence <b>basse</b>.',
  esc:'Pas d\'escalade : gestion des disques, niveau 1.'},
 sol:[
  ['Initialiser le disque','Gestion des disques (clic droit sur Démarrer) → la fenêtre « Initialiser le disque » s\'ouvre → <b>GPT</b> → OK.','Ton cours Partitionnement : GPT est le schéma moderne (UEFI, plus de 4 partitions, plus de 2 To). MBR fonctionnerait aussi pour 40 Go.'],
  ['Créer le volume','Clic droit sur l\'espace non alloué → <b>Nouveau volume simple</b> → taille <b>25600 Mo</b> (25 Go) → lettre <b>L</b> → NTFS → nom de volume <b>LIVRAISONS</b> → Terminer.','La taille se donne en Mo : 25 × 1024 = 25 600. Le reste du disque reste <b>non alloué</b>, comme demandé.'],
  ['Vérifier','Gestion des disques : LIVRAISONS (L:) 25 Go NTFS, sain, et environ 15 Go non alloués.','']],
 verif:'Disque 1 : LIVRAISONS (L:) 25,00 Go NTFS — Sain (Partition principale) · environ 15 Go Non alloué',
 clo:'Demande réalisée : disque de 40 Go initialisé en GPT, volume LIVRAISONS (L:) de 25 Go en NTFS, environ 15 Go laissés non alloués. Vérifié dans la Gestion des disques. Mme Carpentier informée. Ticket clôturé.',
 bareme:[[1,'Disque initialisé'],[2,'Volume de 25 Go, lettre L:, NTFS, nom LIVRAISONS'],[1,'Reste laissé non alloué, vérification et clôture']]},
{id:'T5', num:'INC-2026-1193', date:'Mardi 14 h 10', de:'Nadia Carpentier', service:'Direction', poste:'PC-EXPLOIT', objet:'Fichier des tarifs supprimé par un chauffeur',
 msg:`<p>Bonjour,</p><p>Ce matin, un chauffeur a supprimé par erreur le fichier <b>tarifs-2027</b> depuis la tablette du quai, en passant par le partage <b>\\\\PC-EXPLOIT\\Tarifs</b>. Les chauffeurs ne devraient même pas voir ce dossier !</p><p>Seule la direction doit pouvoir modifier les tarifs ; l'exploitation doit seulement pouvoir les lire. Et nous avons besoin de récupérer ce fichier : les tarifs partent chez nos clients <b>jeudi</b>.</p><p>N. Carpentier</p>`,
 ans:{q:'I', i:'moyen', u:'moyenne', p:3, esc:['fonc']},
 why:{q:'Un fichier a été perdu et des personnes accèdent à ce qu\'elles ne devraient pas → <b>incident</b>.', i:'La direction et l\'exploitation dépendent des tarifs → impact <b>moyen</b>.', u:'Les tarifs partent jeudi (dans deux jours) : il faut agir vite mais rien n\'est bloqué à l\'heure → urgence <b>moyenne</b>.',
  esc:'<b>Escalade fonctionnelle</b> vers le niveau 2 pour la <b>restauration</b> du fichier depuis la sauvegarde (les sauvegardes sont gérées par le N2). Les droits, eux, se corrigent au niveau 1.'},
 sol:[
  ['Corriger les droits NTFS','Propriétés de Tarifs → Sécurité → Avancé → <b>Désactiver l\'héritage</b> → <b>Convertir</b> → supprimer <b>Utilisateurs</b> et <b>Utilisateurs authentifiés</b> → ajouter <b>G_Direction : Modification</b> et <b>G_Exploitation : Lecture et exécution</b>.','Tarifs héritait de D: : Utilisateurs authentifiés y a Modification, donc tous les comptes (chauffeurs compris) pouvaient supprimer.'],
  ['Corriger le partage','Propriétés → Partage → Partage avancé → Autorisations : retirer <b>Tout le monde : Contrôle total</b> ; mettre <b>Utilisateurs authentifiés : Modifier</b> (ou G_Direction Modifier + G_Exploitation Lecture).','Ton cours : par le réseau, on a le plus restrictif entre le partage et NTFS. Contrôle total sur le partage permet aussi de changer les autorisations : on ne le donne jamais à Tout le monde. Ici, c\'est NTFS qui fait le tri fin.'],
  ['Restaurer le fichier','Escalade au niveau 2 : demande de restauration de D:\\GaronneFret\\Tarifs\\tarifs-2027 depuis la dernière sauvegarde, avant jeudi.',''],
  ['Vérifier','Accès effectif : ncarpentier = Modification ; tvidal = lecture ; jmartin = aucun accès.','']],
 verif:`Sécurité de Tarifs : Administrateurs CT · Système CT · G_Direction Modification · G_Exploitation Lecture et exécution
Partage Tarifs : Tout le monde retiré · Utilisateurs authentifiés Modifier`,
 clo:'Droits de Tarifs corrigés au niveau 1 : héritage désactivé (converti), Utilisateurs et Utilisateurs authentifiés retirés, G_Direction Modification, G_Exploitation Lecture et exécution ; partage : Tout le monde Contrôle total retiré, Utilisateurs authentifiés Modifier. Vérifié par l\'accès effectif (le chauffeur n\'a plus accès). Restauration de tarifs-2027 escaladée au niveau 2 (sauvegardes), échéance jeudi. Mme Carpentier informée. Ticket en attente du N2.',
 bareme:[[2,'NTFS : héritage coupé, Utilisateurs authentifiés retirés, G_Direction / G_Exploitation au bon niveau'],[2,'Partage : Tout le monde Contrôle total retiré'],[1,'Restauration demandée au N2 et utilisatrice informée']]},
{id:'T6', num:'REQ-2026-1196', date:'Mardi 15 h 30', de:'Julien Martin', service:'Chauffeurs', poste:'PC-EXPLOIT', objet:'Droits administrateur',
 msg:`<p>Salut,</p><p>Tu peux me mettre administrateur du PC de l'exploitation ? Je voudrais installer moi-même une application de GPS que j'ai trouvée sur Internet, elle est mieux que celle de la boîte. Ça me ferait gagner du temps.</p><p>Julien</p>`,
 ans:{q:'D', i:'faible', u:'basse', p:4, esc:['hier']},
 why:{q:'C\'est une demande (droits, installation), rien n\'est cassé → <b>demande</b>.', i:'Une personne, aucun travail bloqué → impact <b>faible</b>.', u:'Aucune échéance → urgence <b>basse</b>.',
  esc:'<b>Escalade hiérarchique</b> : donner des droits d\'administrateur et installer un logiciel non validé n\'est pas une décision du technicien. On refuse de le faire soi-même et on transmet à la personne qui décide (la responsable côté client, ou ton responsable).'},
 sol:[
  ['Ne pas ajouter aux Administrateurs','Ne pas mettre jmartin dans le groupe Administrateurs. Lui expliquer pourquoi : un compte administrateur peut tout modifier sur le poste, et un logiciel trouvé sur Internet peut contenir un programme malveillant.','Ton cours : principe du moindre privilège, chacun a seulement les droits dont il a besoin. Un chauffeur n\'a pas besoin d\'administrer le poste de l\'exploitation.'],
  ['Transmettre la demande','Escalade hiérarchique : transmettre la demande d\'installation à Mme Carpentier (ou à ton responsable) pour décision. Si elle est acceptée, c\'est le technicien qui installe le logiciel validé, pas l\'utilisateur.','']],
 verif:'Rien à changer sur ta VM : jmartin reste membre de Utilisateurs et G_Chauffeurs seulement.',
 clo:'Demande non réalisée par le niveau 1 : ajout aux Administrateurs refusé (moindre privilège, logiciel non validé). Demande d\'installation transmise à Mme Carpentier pour décision. M. Martin informé du refus et de la procédure. Ticket transféré.',
 bareme:[[2,'Refus d\'ajouter aux Administrateurs, expliqué (moindre privilège, risque)'],[1,'Escalade hiérarchique tracée, utilisateur informé']]}
],
pt:{
 intro:`<p>Construis la maquette des deux sites dans Cisco Packet Tracer et enregistre-la sous le nom <b>ECF4-TonNom.pkt</b>.</p>`,
 materiel:['Siège : 1 routeur <b>2911</b> + module <b>HWIC-2T</b> (R-SIEGE), 1 switch <b>2960-24TT</b> (SW-SIEGE), 1 serveur (SRV-SIEGE), 2 PC d\'exploitation (PC-EXPLOIT1, PC-EXPLOIT2), 1 PC de direction (PC-DIR1)','Entrepôt : 1 routeur <b>2911</b> + module <b>HWIC-2T</b> (R-ENTREPOT), 1 switch <b>2960-24TT</b> (SW-ENTREPOT), 1 serveur (SRV-ENTREPOT), 2 PC de quai (PC-QUAI1, PC-QUAI2)'],
 cablage:[['R-SIEGE GigabitEthernet0/0','SW-SIEGE GigabitEthernet0/1'],['SRV-SIEGE','SW-SIEGE FastEthernet0/1'],['PC-EXPLOIT1 / PC-EXPLOIT2','SW-SIEGE FastEthernet0/2 / 0/3'],['PC-DIR1','SW-SIEGE FastEthernet0/13'],['R-SIEGE Serial0/0/0 (côté DCE)','R-ENTREPOT Serial0/0/0'],['R-ENTREPOT GigabitEthernet0/0','SW-ENTREPOT GigabitEthernet0/1'],['SRV-ENTREPOT','SW-ENTREPOT FastEthernet0/1'],['PC-QUAI1 / PC-QUAI2','SW-ENTREPOT FastEthernet0/2 / 0/3']],
 plan:{tete:['Réseau','VLAN / ports','Adresse réseau','Adresses imposées'],lignes:[['Exploitation (siège)','10 — EXPLOITATION · Fa0/1 à 0/12','192.168.10.0 /24','passerelle .254 · SRV-SIEGE .10'],['Direction (siège)','20 — DIRECTION · Fa0/13 à 0/20','192.168.20.0 /24','passerelle .254 · PC-DIR1 .10'],['Liaison louée','—','10.1.1.0 /30','R-SIEGE .1 · R-ENTREPOT .2'],['Entrepôt','— (VLAN 1)','192.168.50.0 /24','passerelle .254 · SRV-ENTREPOT .10']]},
 consignes:[
  ['Configuration de base',['Noms d\'hôte comme dans la liste du matériel.','Sur R-SIEGE, R-ENTREPOT et SW-SIEGE : mot de passe privilégié chiffré <b>Fret2026</b>, console protégée par <b>ConsFret</b>, pas de traduction des commandes mal tapées.','R-SIEGE accepte les connexions à distance (lignes vty 0 à 4) avec le mot de passe <b>VtyFret</b>.']],
  ['Siège : VLAN',['VLAN 10 EXPLOITATION et 20 DIRECTION, ports comme dans le plan.','Le lien vers R-SIEGE transporte les deux VLAN ; R-SIEGE route les deux VLAN par sa seule interface Gi0/0.']],
  ['Liaison et routage',['Liaison série avec une horloge à <b>128000</b> côté DCE.','Routage dynamique <b>RIP version 2</b> sur les deux routeurs, sans résumé automatique : chaque routeur apprend les réseaux de l\'autre site.']],
  ['Serveurs',['SRV-SIEGE : adresse fixe, DHCP pour le VLAN 10 (première adresse 192.168.10.20, 100 adresses), DNS : <b>planning.garonne-fret.lan</b> → 192.168.10.10 et <b>entrepot.garonne-fret.lan</b> → 192.168.50.10.','SRV-ENTREPOT : adresse fixe, DHCP pour l\'entrepôt (première adresse 192.168.50.100, 50 adresses), DNS distribué : 192.168.10.10.']],
  ['Postes et tests',['PC d\'exploitation et PC de quai en DHCP ; PC-DIR1 en adresse fixe (passerelle et DNS à déduire du plan).','PC-QUAI1 joint PC-EXPLOIT1 et PC-DIR1, et résout planning.garonne-fret.lan.','Configurations des trois équipements Cisco configurés sauvegardées.']]
 ]
},
captures:[
 'Partie 1 — T1 : propriétés de mfaure (case « doit changer le mot de passe »)',
 'Partie 1 — T2 : Sécurité de Quais + Accès effectif de jmartin',
 'Partie 1 — T3 : Accès effectif de tvidal sur Plannings AVANT et APRÈS + net user tvidal',
 'Partie 1 — T4 : Gestion des disques (LIVRAISONS L: + espace non alloué)',
 'Partie 1 — T5 : Sécurité de Tarifs et autorisations du partage Tarifs',
 'Partie 2 : show vlan brief et show interfaces trunk sur SW-SIEGE',
 'Partie 2 : show ip interface brief et show ip route sur les deux routeurs',
 'Partie 2 : show ip protocols sur R-SIEGE',
 'Partie 2 : onglets DHCP et DNS des deux serveurs',
 'Partie 2 : ipconfig /all sur PC-EXPLOIT1 et PC-QUAI1',
 'Partie 2 : ping PC-QUAI1 → PC-EXPLOIT1 et → PC-DIR1, nslookup planning.garonne-fret.lan sur PC-QUAI1',
 'Le fichier ECF4-TonNom.pkt'
],
ptBareme:[[5,'Configuration de base (noms, enable secret, console, no ip domain-lookup)'],[2,'Accès à distance de R-SIEGE (vty : mot de passe + login)'],[3,'VLAN 10 et 20 créés et nommés'],[3,'Ports access'],[2,'Trunk'],[6,'Sous-interfaces .10 et .20 de R-SIEGE'],[5,'Liaison série (adresses, horloge 128000 côté DCE, up / up)'],[8,'RIP version 2 sur les deux routeurs (bons network, pas de résumé automatique)'],[3,'Routes R apprises dans les deux sens'],[5,'Deux serveurs DHCP corrects'],[2,'Enregistrements DNS'],[4,'Tests réussis'],[1,'Sauvegardes']],
corrPT:[
 {t:'1. SW-SIEGE : base, VLAN, ports, trunk',why:'Même méthode qu\'au sujet 1 : on crée et nomme les VLAN, on range les ports en access, puis le lien vers le routeur passe en trunk (il porte les deux VLAN avec leur étiquette 802.1Q).',hc:'Commandes vlan / switchport : hors cours. Source : Cisco, Catalyst 2960 Software Configuration Guide, « Configuring VLANs ».',
  cmd:`Switch(config)#hostname SW-SIEGE
SW-SIEGE(config)#enable secret Fret2026
SW-SIEGE(config)#no ip domain-lookup
SW-SIEGE(config)#line console 0
SW-SIEGE(config-line)#password ConsFret
SW-SIEGE(config-line)#login
SW-SIEGE(config-line)#exit
SW-SIEGE(config)#vlan 10
SW-SIEGE(config-vlan)#name EXPLOITATION
SW-SIEGE(config-vlan)#vlan 20
SW-SIEGE(config-vlan)#name DIRECTION
SW-SIEGE(config-vlan)#exit
SW-SIEGE(config)#interface range FastEthernet0/1 - 12
SW-SIEGE(config-if-range)#switchport mode access
SW-SIEGE(config-if-range)#switchport access vlan 10
SW-SIEGE(config-if-range)#interface range FastEthernet0/13 - 20
SW-SIEGE(config-if-range)#switchport mode access
SW-SIEGE(config-if-range)#switchport access vlan 20
SW-SIEGE(config-if-range)#exit
SW-SIEGE(config)#interface GigabitEthernet0/1
SW-SIEGE(config-if)#switchport mode trunk
SW-SIEGE(config-if)#end
SW-SIEGE#copy running-config startup-config`,
  lire:'show vlan brief : Fa0/1 à 0/12 dans EXPLOITATION, Fa0/13 à 0/20 dans DIRECTION ; Gig0/1 n\'apparaît pas (c\'est un trunk). show interfaces trunk : Gig0/1 « trunking », VLAN actifs 1,10,20.'},
 {t:'2. R-SIEGE : base, accès à distance, sous-interfaces, liaison série',why:'Les lignes vty sont les « portes » d\'accès à distance (Telnet) du routeur : sans mot de passe et sans login, IOS refuse la connexion (« Password required, but none set »). Le router-on-a-stick fait passer les deux VLAN par Gi0/0 (une sous-interface par VLAN). Le côté DCE de la liaison série fournit l\'horloge (clock rate) : sans elle, la ligne reste up / down.',hc:'Sous-interfaces, encapsulation dot1Q, clock rate : hors cours. Sources : Cisco, document 14976 (Inter-VLAN routing) ; Cisco, « Configuring Serial Interfaces ».',
  cmd:`Router(config)#hostname R-SIEGE
R-SIEGE(config)#enable secret Fret2026
R-SIEGE(config)#no ip domain-lookup
R-SIEGE(config)#line console 0
R-SIEGE(config-line)#password ConsFret
R-SIEGE(config-line)#login
R-SIEGE(config-line)#line vty 0 4
R-SIEGE(config-line)#password VtyFret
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
R-SIEGE(config-subif)#interface Serial0/0/0
R-SIEGE(config-if)#ip address 10.1.1.1 255.255.255.252
R-SIEGE(config-if)#clock rate 128000
R-SIEGE(config-if)#no shutdown`,
  verif:`R-SIEGE#show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     unassigned      YES unset  up                    up
GigabitEthernet0/0.10  192.168.10.254  YES manual up                    up
GigabitEthernet0/0.20  192.168.20.254  YES manual up                    up
Serial0/0/0            10.1.1.1        YES manual up                    up`,
  lire:'Serial0/0/0 « up down » : il manque le clock rate côté DCE, ou l\'autre côté est encore en shutdown. Pour savoir quel côté est le DCE : show controllers serial0/0/0.'},
 {t:'3. R-ENTREPOT : base, interfaces',why:'Le côté DTE ne reçoit pas de clock rate (IOS le refuse : « This command applies only to DCE interfaces »).',hc:'',
  cmd:`Router(config)#hostname R-ENTREPOT
R-ENTREPOT(config)#enable secret Fret2026
R-ENTREPOT(config)#no ip domain-lookup
R-ENTREPOT(config)#line console 0
R-ENTREPOT(config-line)#password ConsFret
R-ENTREPOT(config-line)#login
R-ENTREPOT(config-line)#exit
R-ENTREPOT(config)#interface GigabitEthernet0/0
R-ENTREPOT(config-if)#ip address 192.168.50.254 255.255.255.0
R-ENTREPOT(config-if)#no shutdown
R-ENTREPOT(config-if)#interface Serial0/0/0
R-ENTREPOT(config-if)#ip address 10.1.1.2 255.255.255.252
R-ENTREPOT(config-if)#no shutdown`},
 {t:'4. RIP version 2 sur les deux routeurs',why:'RIP est un protocole de routage dynamique à vecteur de distance : chaque routeur envoie sa table à ses voisins toutes les 30 secondes et choisit le chemin avec le moins de sauts (au plus 15). La version 2 transporte le masque de chaque réseau (la version 1 non). Dans « network », on donne les réseaux branchés sur le routeur, par classe : IOS écrit lui-même « network 10.0.0.0 » si tu tapes 10.1.1.0. « no auto-summary » empêche le résumé des réseaux par classe aux frontières.',hc:'router rip, version 2, network, no auto-summary, passive-interface : hors cours. Source : Cisco, IP Routing: RIP Configuration Guide, « Configuring Routing Information Protocol ».',
  cmd:`R-SIEGE(config)#router rip
R-SIEGE(config-router)#version 2
R-SIEGE(config-router)#network 192.168.10.0
R-SIEGE(config-router)#network 192.168.20.0
R-SIEGE(config-router)#network 10.1.1.0
R-SIEGE(config-router)#no auto-summary
R-SIEGE(config-router)#passive-interface GigabitEthernet0/0.10     (conseillé, pas noté)
R-SIEGE(config-router)#passive-interface GigabitEthernet0/0.20     (conseillé, pas noté)
R-SIEGE(config-router)#end
R-SIEGE#copy running-config startup-config

R-ENTREPOT(config)#router rip
R-ENTREPOT(config-router)#version 2
R-ENTREPOT(config-router)#network 192.168.50.0
R-ENTREPOT(config-router)#network 10.1.1.0
R-ENTREPOT(config-router)#no auto-summary
R-ENTREPOT(config-router)#end
R-ENTREPOT#copy running-config startup-config`,
  verif:`R-ENTREPOT#show ip route
...
     10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C       10.1.1.0/30 is directly connected, Serial0/0/0
L       10.1.1.2/32 is directly connected, Serial0/0/0
R    192.168.10.0/24 [120/1] via 10.1.1.1, 00:00:12, Serial0/0/0
R    192.168.20.0/24 [120/1] via 10.1.1.1, 00:00:12, Serial0/0/0
     192.168.50.0/24 is variably subnetted, 2 subnets, 2 masks
C       192.168.50.0/24 is directly connected, GigabitEthernet0/0
L       192.168.50.254/32 is directly connected, GigabitEthernet0/0`,
  lire:'R = route apprise par RIP. [120/1] : 120 = distance administrative de RIP, 1 = un saut. Pas de ligne R ? Vérifie « version 2 » des deux côtés, les network et la liaison série (up / up). Les routes peuvent mettre jusqu\'à 30 secondes à arriver.'},
 {t:'5. Serveurs, postes et tests',why:'Chaque serveur DHCP est dans le réseau de ses PC (règle de ton cours : les demandes DHCP sont des diffusions, elles ne traversent pas le routeur). Le DNS est sur SRV-SIEGE : les PC de l\'entrepôt le joignent en passant par les routeurs, grâce à RIP.',hc:'',
  cmd:`SRV-SIEGE → IP Configuration : 192.168.10.10 · 255.255.255.0 · passerelle 192.168.10.254 · DNS 192.168.10.10
SRV-SIEGE → Services → DHCP : On · passerelle 192.168.10.254 · DNS 192.168.10.10 · Start 192.168.10.20 · masque 255.255.255.0 · Max 100 → Save
SRV-SIEGE → Services → DNS : On · planning.garonne-fret.lan A 192.168.10.10 · entrepot.garonne-fret.lan A 192.168.50.10

SRV-ENTREPOT → IP Configuration : 192.168.50.10 · 255.255.255.0 · passerelle 192.168.50.254 · DNS 192.168.10.10
SRV-ENTREPOT → Services → DHCP : On · passerelle 192.168.50.254 · DNS 192.168.10.10 · Start 192.168.50.100 · Max 50 → Save

PC-EXPLOIT1/2, PC-QUAI1/2 → DHCP
PC-DIR1 → Static : 192.168.20.10 · 255.255.255.0 · passerelle 192.168.20.254 · DNS 192.168.10.10`,
  verif:`C:\\&gt;ipconfig /all          (PC-QUAI1, extrait)
   IPv4 Address....................: 192.168.50.100
   Default Gateway.................: 192.168.50.254
   DHCP Servers....................: 192.168.50.10
   DNS Servers.....................: 192.168.10.10

C:\\&gt;nslookup planning.garonne-fret.lan
Name: planning.garonne-fret.lan
Address: 192.168.10.10`,
  lire:'Ping de PC-QUAI1 vers PC-EXPLOIT1 : TTL=126, deux routeurs traversés. nslookup qui échoue alors que le ping vers 192.168.10.10 marche : regarde le DNS distribué par SRV-ENTREPOT et le service DNS de SRV-SIEGE.'}
]
});

/* Schéma du réseau (sans la réponse) et correction automatique de la partie Packet Tracer. */
(()=>{const s=window.EXB_DATA.find(x=>x.id==='e4'),K=window.EXB_K;
s.sch={w:940,h:330,z:[[20,10,500,310,'Siège (Agen)'],[560,10,360,310,'Entrepôt (Marmande)']],
 n:[['R-SIEGE','r',270,65],['SW-SIEGE','s',270,165],['SRV-SIEGE','srv',80,270],['PC-EXPLOIT1','pc',200,270],['PC-EXPLOIT2','pc',320,270],['PC-DIR1','pc',440,270],['R-ENTREPOT','r',740,65],['SW-ENTREPOT','s',740,165],['SRV-ENTREPOT','srv',620,270],['PC-QUAI1','pc',740,270],['PC-QUAI2','pc',860,270]],
 l:[['R-SIEGE','Se0/0/0 (DCE)','R-ENTREPOT','Se0/0/0','ser'],['R-SIEGE','Gi0/0','SW-SIEGE','Gi0/1','eth'],['SW-SIEGE','Fa0/1','SRV-SIEGE','','eth'],['SW-SIEGE','Fa0/2','PC-EXPLOIT1','','eth'],['SW-SIEGE','Fa0/3','PC-EXPLOIT2','','eth'],['SW-SIEGE','Fa0/13','PC-DIR1','','eth'],['R-ENTREPOT','Gi0/0','SW-ENTREPOT','Gi0/1','eth'],['SW-ENTREPOT','Fa0/1','SRV-ENTREPOT','','eth'],['SW-ENTREPOT','Fa0/2','PC-QUAI1','','eth'],['SW-ENTREPOT','Fa0/3','PC-QUAI2','','eth']]};
const SW='SW-SIEGE',R='R-SIEGE',RE='R-ENTREPOT',E1='PC-EXPLOIT1',Q1='PC-QUAI1',RX='192\\.168\\.10\\.(?:[2-9]\\d|1[01]\\d)',RQ='192\\.168\\.50\\.1[0-4]\\d',RIP='router rip';
const io='show running-config (Espace à chaque --More--), show ip interface brief, show ip route';
s.auto={devs:[[SW,'ios','show running-config puis show vlan brief'],[R,'ios',io],[RE,'ios',io],[E1,'pc','ipconfig /all'],[Q1,'pc','ipconfig /all, ping vers l\'adresse de PC-EXPLOIT1, ping 192.168.20.10, nslookup planning.garonne-fret.lan, nslookup entrepot.garonne-fret.lan']],
items:{
 0:[...K.base(SW,SW,'Fret2026','ConsFret'),...K.base(R,R,'Fret2026','ConsFret'),...K.base(RE,RE,'Fret2026','ConsFret')],
 1:[K.sl(R,'line vty 0 4','password VtyFret','Lignes vty : mot de passe VtyFret'),K.sl(R,'line vty 0 4','login','Lignes vty : login (mot de passe demandé)')],
 2:[K.vlan(SW,10,'EXPLOITATION'),K.vlan(SW,20,'DIRECTION')],
 3:[...K.acc(SW,1,12,10),...K.acc(SW,13,20,20)],
 4:[K.trunk(SW,'GigabitEthernet0/1')],
 5:[K.up(R,'GigabitEthernet0/0'),...K.sub(R,'GigabitEthernet0/0.10',10,'192.168.10.254','255.255.255.0'),...K.sub(R,'GigabitEthernet0/0.20',20,'192.168.20.254','255.255.255.0')],
 6:[K.ip(R,'Serial0/0/0','10.1.1.1','255.255.255.252'),K.sl(R,'interface Serial0/0/0','clock rate 128000','Horloge 128000 côté DCE (R-SIEGE Se0/0/0)'),K.ip(RE,'Serial0/0/0','10.1.1.2','255.255.255.252'),{d:R,re:'^Serial0/0/0\\s+10\\.1\\.1\\.1\\s+\\S+\\s+\\S+\\s+up\\s+up',lbl:'Liaison série up / up (show ip interface brief de R-SIEGE)',fix:'no shutdown des deux côtés + clock rate 128000 côté DCE'}],
 7:[K.sl(R,RIP,'version 2','R-SIEGE : RIP version 2'),{d:R,h:RIP,re:'^\\s*network 10\\.(?:0\\.0\\.0|1\\.1\\.0)\\s*$',lbl:'R-SIEGE : network 10.0.0.0 (liaison série)',fix:'router rip  puis  network 10.1.1.0'},K.sl(R,RIP,'network 192.168.10.0'),K.sl(R,RIP,'network 192.168.20.0'),K.sl(R,RIP,'no auto-summary','R-SIEGE : pas de résumé automatique'),
    K.sl(RE,RIP,'version 2','R-ENTREPOT : RIP version 2'),{d:RE,h:RIP,re:'^\\s*network 10\\.(?:0\\.0\\.0|1\\.1\\.0)\\s*$',lbl:'R-ENTREPOT : network 10.0.0.0 (liaison série)',fix:'router rip  puis  network 10.1.1.0'},K.sl(RE,RIP,'network 192.168.50.0'),K.sl(RE,RIP,'no auto-summary','R-ENTREPOT : pas de résumé automatique')],
 8:[{d:R,re:'^R\\s+192\\.168\\.50\\.0',lbl:'R-SIEGE apprend 192.168.50.0 par RIP (ligne R)',fix:'RIP v2 + network 192.168.50.0 sur R-ENTREPOT, liaison série up'},{d:RE,re:'^R\\s+192\\.168\\.10\\.0',lbl:'R-ENTREPOT apprend 192.168.10.0 par RIP',fix:'RIP v2 + network 192.168.10.0 sur R-SIEGE'},{d:RE,re:'^R\\s+192\\.168\\.20\\.0',lbl:'R-ENTREPOT apprend 192.168.20.0 par RIP',fix:'network 192.168.20.0 sur R-SIEGE'}],
 9:[...K.pc(E1,RX,'entre 192.168.10.20 et .119','192.168.10.254','192.168.10.10','192.168.10.10'),...K.pc(Q1,RQ,'entre 192.168.50.100 et .149','192.168.50.254','192.168.10.10','192.168.50.10')],
 10:[K.ns(Q1,'planning.garonne-fret.lan','192.168.10.10'),K.ns(Q1,'entrepot.garonne-fret.lan','192.168.50.10')],
 11:[K.ping(Q1,RX,'PC-QUAI1 → PC-EXPLOIT1'),K.ping(Q1,'192\\.168\\.20\\.10','PC-QUAI1 → PC-DIR1')]
}}})();
