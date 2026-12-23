/* Examen blanc ECF n° 3 — niveau complet. Établissement fictif. */
(window.EXB_DATA=window.EXB_DATA||[]).push({
id:'e3', num:3, niveau:'Complet', titre:'Lycée des Hautes-Terres',
resume:'7 tickets dont une cause cachée · 2 sites · OSPF · route par défaut vers le FAI · NAT/PAT · une panne cachée à trouver',
contexte:`<p>Le <b>lycée des Hautes-Terres</b> (établissement fictif, 900 élèves) a deux sites : le <b>bâtiment principal</b> (administration, vie scolaire, salles de cours) et le <b>site des ateliers</b>, à 2 km, relié par une liaison louée. L'accès à Internet passe par un routeur fourni par le fournisseur d'accès (FAI), branché au bâtiment principal.</p>
<p>Tu es <b>technicien support de niveau 1</b> au sein du service informatique mutualisé de la collectivité, qui gère le lycée. Le <b>niveau 2</b> est l'équipe systèmes et réseaux (administration des serveurs, remplacement du matériel réseau, sauvegardes des serveurs) ; le <b>niveau 3</b>, les éditeurs, constructeurs et le FAI. Ton interlocutrice au lycée est <b>Mme Sophie Benoît</b>, secrétaire de direction, qui transmet les demandes du proviseur.</p>
<p>Un ancien prestataire a commencé la configuration du site des ateliers avant de partir. On te dit que « ça devait marcher ».</p>`,
cdc:{de:'Sophie Benoît — Secrétariat de direction, pour le Proviseur', a:'Service informatique — Centre de services', objet:'Vie scolaire et réseau des deux sites', corps:`<p>Bonjour,</p>
<p><b>Poste de la vie scolaire.</b> Le poste PC-VIESCO héberge les dossiers de la vie scolaire, de la direction et un dossier public. Plusieurs collègues vous ont envoyé des tickets. Merci de respecter la confidentialité : les sanctions et les documents de direction ne doivent être vus que par les personnes autorisées.</p>
<p><b>Réseau.</b> Au bâtiment principal, nous voulons trois réseaux séparés : l'administration, la pédagogie (professeurs et élèves) et un réseau de gestion du matériel. Chacun de ces réseaux d'utilisateurs a son serveur, qui donne les adresses aux postes. Le site des ateliers a aussi son serveur pour ses postes.</p>
<p>Les deux routeurs du lycée doivent apprendre automatiquement les réseaux de l'autre site (nous ajouterons d'autres sites plus tard et ne voulons pas tout ressaisir à la main). Tous les postes, y compris ceux des ateliers, doivent accéder à Internet par le routeur du FAI, qui ne connaît que l'adresse publique que nous avons reçue. Le serveur de l'administration sert de DNS pour tout le lycée.</p>
<p>Enfin, l'ancien prestataire nous a laissé la configuration du routeur des ateliers : merci de la reprendre telle quelle et de vérifier qu'elle fonctionne.</p>
<p>Sophie Benoît</p>`},
vm:{poste:'PC-VIESCO', os:'Windows 10 ou 11 Professionnel', depart:[
 'Disque système C: et 2<sup>e</sup> disque NTFS <b>D:</b> nommé <b>DONNEES</b>.',
 'Comptes locaux standard : <b>mdupont</b> (Mme Dupont, conseillère principale d\'éducation, CPE), <b>aleroy</b>, <b>pmoreau</b> et <b>jroux</b> (assistants d\'éducation, AED), <b>sbenoit</b> (secrétaire de direction).',
 'Groupes locaux : <b>G_VieScolaire</b> avec mdupont, aleroy et pmoreau ; <b>G_Direction</b> avec sbenoit. (jroux a été créé hier par un collègue : ne fais rien de plus pour lui.)',
 'Dossiers : <b>D:\\Lycee\\VieScolaire</b>, <b>D:\\Lycee\\VieScolaire\\Sanctions</b>, <b>D:\\Lycee\\Direction</b>, <b>D:\\Lycee\\Public</b>.',
 'VieScolaire : héritage désactivé (convertir), Utilisateurs et Utilisateurs authentifiés retirés, <b>G_VieScolaire : Modification</b>. Sanctions garde l\'héritage de VieScolaire.',
 'Direction : héritage désactivé (convertir), Utilisateurs et Utilisateurs authentifiés retirés, <b>G_Direction : Modification</b>. Public : droits hérités de D:, rien à changer.',
 'Ouvre une session <b>aleroy</b>, crée le fichier <b>D:\\Lycee\\VieScolaire\\appel-lundi.txt</b>, puis supprime-le avec la touche Suppr (sans Maj). Ferme la session.'
]},
tickets:[
{id:'T1', num:'INC-5521', date:'Mardi 9 h 40', de:'Julien Roux', service:'Vie scolaire (AED)', poste:'PC-VIESCO', objet:'Pas accès au dossier VieScolaire',
 msg:`<p>Bonjour,</p><p>Je suis arrivé lundi comme assistant d'éducation. Quand j'ouvre le dossier VieScolaire, Windows m'affiche « Vous n'avez actuellement pas l'autorisation d'accéder à ce dossier ». Mes collègues AED y arrivent sans problème. J'ai besoin des listes d'absence <b>pour l'appel de 10 h</b>.</p><p>Julien Roux</p>`,
 ans:{q:'I', i:'faible', u:'haute', p:3, esc:['non']},
 why:{q:'L\'utilisateur devrait avoir accès et ne l\'a pas : le service attendu ne fonctionne pas pour lui → <b>incident</b>.', i:'Une seule personne gênée → impact <b>faible</b>.', u:'Il en a besoin dans 20 minutes → urgence <b>haute</b>.',
  esc:'Pas d\'escalade : appartenance à un groupe local, niveau 1.'},
 sol:[
  ['Trouver la cause (cachée)','Accès effectif de jroux sur D:\\Lycee\\VieScolaire : aucun droit. Les droits du dossier sont donnés à G_VieScolaire. Propriétés de jroux → Membre de : seulement Utilisateurs. <b>Il n\'a jamais été ajouté à G_VieScolaire.</b>','Ses collègues ont accès par le groupe ; lui n\'est pas dans le groupe. Ne change pas les droits du dossier : le problème est dans le compte.'],
  ['Corriger','Propriétés de jroux → Membre de → Ajouter → G_VieScolaire. Demander à M. Roux de <b>fermer puis rouvrir sa session</b>.','Les groupes d\'un utilisateur sont lus à l\'ouverture de session : tant qu\'il ne se reconnecte pas, il garde l\'ancien accès.'],
  ['Vérifier','Accès effectif de jroux = Modification ; session jroux → ouverture du dossier VieScolaire.','']],
 verif:`C:\\&gt;net user jroux
...
Appartenance aux groupes locaux             *G_VieScolaire        *Utilisateurs`,
 clo:'Incident résolu. Cause : le compte jroux, créé la veille, n\'avait pas été ajouté au groupe G_VieScolaire qui porte les droits du dossier. Action : ajout au groupe, puis déconnexion / reconnexion de l\'utilisateur. Vérification : accès effectif Modification et ouverture du dossier par M. Roux. Ticket clôturé.',
 bareme:[[2,'Cause trouvée : jroux absent de G_VieScolaire (droits du dossier non modifiés)'],[1,'Ajout au groupe + reconnexion de la session']]},
{id:'T2', num:'REQ-5522', date:'Mardi 10 h 15', de:'Mme Marie Dupont', service:'Vie scolaire (CPE)', poste:'PC-VIESCO', objet:'Confidentialité du dossier Sanctions',
 msg:`<p>Bonjour,</p><p>Le dossier Sanctions contient des informations confidentielles sur les élèves. À partir de maintenant, il ne doit être accessible <b>qu'à moi</b> (lecture et modification). Les AED ne doivent plus pouvoir l'ouvrir. Le reste du dossier VieScolaire ne change pas.</p><p>Merci de le faire cette semaine.</p><p>M. Dupont, CPE</p>`,
 ans:{q:'D', i:'faible', u:'moyenne', p:4, esc:['non']},
 why:{q:'Modification d\'accès demandée, rien n\'est en panne → <b>demande</b>.', i:'Aucun utilisateur bloqué → impact <b>faible</b>.', u:'« cette semaine » → urgence <b>moyenne</b>.',
  esc:'Pas d\'escalade : la CPE est la responsable de ces données et elle réduit les accès (moindre privilège) : niveau 1.'},
 sol:[
  ['Couper l\'héritage','D:\\Lycee\\VieScolaire\\Sanctions → Propriétés → Sécurité → Avancé → <b>Désactiver l\'héritage</b> → <b>Convertir les autorisations héritées en autorisations explicites</b>.','Ton cours : bloquer l\'héritage pour qu\'un sous-dossier ait des droits différents de son parent ; on peut copier les droits hérités, puis les modifier. « Supprimer » enlèverait tout, même Administrateurs.'],
  ['Changer les lignes','Supprimer <b>G_VieScolaire</b>. Ajouter <b>mdupont : Modification</b> (ou créer un groupe G_CPE contenant mdupont et lui donner Modification, ce qui est encore mieux pour l\'avenir). Garder Administrateurs et Système.','Retirer le groupe suffit à interdire les AED : pas de Refuser.'],
  ['Vérifier','Accès effectif : mdupont = Modification, aleroy = aucun droit sur Sanctions mais toujours Modification sur VieScolaire.','']],
 verif:`Paramètres de sécurité avancés de Sanctions :
Héritage : désactivé
Autoriser  Administrateurs   Contrôle total
Autoriser  Système           Contrôle total
Autoriser  mdupont (ou G_CPE) Modification`,
 clo:'Demande réalisée : héritage désactivé sur Sanctions (autorisations converties), G_VieScolaire retiré, mdupont en Modification. Vérifié par l\'accès effectif (mdupont : modification ; AED : aucun droit). Mme Dupont informée. Ticket clôturé.',
 bareme:[[1,'Héritage désactivé en convertissant'],[1,'G_VieScolaire retiré, sans Refuser'],[1,'mdupont (ou un groupe) en Modification, vérifié']]},
{id:'T3', num:'INC-5523', date:'Mardi 8 h 12', de:'Sophie Benoît', service:'Direction', poste:'—', objet:'URGENT plus de réseau au bâtiment administratif',
 msg:`<p>URGENT</p><p>Depuis 8 h, plus aucun ordinateur du bâtiment administratif n'a accès au réseau ni à Internet : ni le secrétariat, ni l'intendance, ni la vie scolaire. Dans le local technique, le switch a tous ses voyants éteints et il y a une odeur de brûlé. Les bulletins du trimestre doivent partir aujourd'hui.</p><p>S. Benoît</p>`,
 ans:{q:'I', i:'fort', u:'haute', p:1, esc:['fonc']},
 why:{q:'Interruption non prévue du réseau → <b>incident</b>.', i:'Tout le bâtiment administratif est coupé → impact <b>fort</b>.', u:'Les bulletins doivent partir aujourd\'hui, tout est bloqué maintenant → urgence <b>haute</b>.',
  esc:'<b>Escalade fonctionnelle</b> vers le niveau 2 (équipe réseau) : un switch probablement grillé se remplace, ce n\'est pas du niveau 1, et il n\'y a rien à réparer sur ta VM. Pour un P1, on informe aussi son responsable (escalade hiérarchique en plus), mais la bonne réponse attendue est l\'escalade fonctionnelle.'},
 sol:[
  ['Qualifier et sécuriser','Ticket en P1 tout de suite. Conseiller de ne pas manipuler le switch (odeur de brûlé) et de ne pas le rebrancher.','Le niveau 1 enregistre, qualifie et filtre (cours Centre d\'assistance).'],
  ['Escalader','Transfert immédiat au niveau 2 réseau avec les informations recueillies : bâtiment touché, symptômes (voyants éteints, odeur), heure de début, impact (bulletins). Prévenir son responsable (P1).','Escalade fonctionnelle = vers une équipe plus experte (fiche vocabulaire ITIL).'],
  ['Informer et proposer un contournement','Informer Mme Benoît : prise en charge, délai donné par le niveau 2 ; solution de contournement possible si elle existe (par exemple éditer les bulletins depuis un poste d\'un autre bâtiment).','Solution de contournement = limiter l\'impact sans traiter la cause (fiche vocabulaire ITIL).']],
 verif:'Rien à faire sur ta VM pour ce ticket.',
 clo:'Ticket transféré au niveau 2 réseau en priorité P1 (switch du local technique hors service : voyants éteints, odeur de brûlé, tout le bâtiment administratif coupé depuis 8 h). Responsable informé. Mme Benoît informée de la prise en charge. Clôture par le niveau 2 après remplacement du switch et vérification avec l\'utilisatrice.',
 bareme:[[1,'Pas d\'intervention hasardeuse sur le matériel, informations transmises au N2'],[1,'Utilisatrice informée, responsable prévenu']]},
{id:'T4', num:'REQ-5524', date:'Mardi 11 h 00', de:'Sophie Benoît', service:'Direction', poste:'PC-VIESCO', objet:'Espace pour les sujets d\'examen',
 msg:`<p>Bonjour,</p><p>Le proviseur souhaite un espace pour les sujets des examens blancs. Un disque de 50 Go a été ajouté au poste <i>(sur ta VM : ajoute un disque virtuel de 50 Go)</i>. Il faut :</p><ul><li>un lecteur <b>SUJETS</b> en <b>S:</b> de <b>20 Go</b>, accessible <b>uniquement à la direction</b> (en plus des administrateurs) ;</li><li>un lecteur <b>SAUVEGARDE</b> en <b>K:</b> de <b>25 Go</b>.</li></ul><p>Le reste peut rester libre. Avant vendredi, s'il vous plaît.</p><p>S. Benoît</p>`,
 ans:{q:'D', i:'moyen', u:'moyenne', p:3, esc:['non']},
 why:{q:'Besoin nouveau → <b>demande</b>.', i:'Concerne la direction et l\'organisation des examens de tout le lycée → impact <b>moyen</b>.', u:'« avant vendredi » → urgence <b>moyenne</b>.',
  esc:'Pas d\'escalade : volumes et droits NTFS, niveau 1.'},
 sol:[
  ['Volumes','Gestion des disques → initialiser en GPT → Nouveau volume simple 20480 Mo, S:, NTFS, SUJETS → Nouveau volume simple 25600 Mo, K:, NTFS, SAUVEGARDE. Environ 5 Go restent non alloués.','20 × 1024 = 20 480 Mo ; 25 × 1024 = 25 600 Mo.'],
  ['Droits de S:','Sécurité de S: → Modifier : retirer <b>Utilisateurs authentifiés</b> et <b>Utilisateurs</b>, ajouter <b>G_Direction : Modification</b>, garder Administrateurs et Système.','Sans retirer Utilisateurs authentifiés (Modification par défaut à la racine), tout le monde pourrait lire et écrire les sujets.'],
  ['Vérifier','Accès effectif : sbenoit = Modification ; mdupont = aucun droit sur S:.','']],
 verif:`Gestion des disques, disque 2 (50 Go) :
| SUJETS (S:) 20,00 Go NTFS | SAUVEGARDE (K:) 25,00 Go NTFS | ≈ 5 Go Non alloué |`,
 clo:'Demande réalisée : disque de 50 Go initialisé en GPT, volumes SUJETS (S:, 20 Go) et SAUVEGARDE (K:, 25 Go) en NTFS. S: : G_Direction Modification, Utilisateurs et Utilisateurs authentifiés retirés. Vérifié (accès effectif). Mme Benoît informée. Ticket clôturé.',
 bareme:[[1,'Deux volumes aux bonnes tailles, lettres et noms'],[2,'S: réservé à G_Direction (Utilisateurs authentifiés et Utilisateurs retirés)']]},
{id:'T5', num:'REQ-5525', date:'Mardi 13 h 30', de:'Sophie Benoît', service:'Direction', poste:'PC-VIESCO', objet:'Partager le dossier Public',
 msg:`<p>Bonjour,</p><p>Nous voudrions partager le dossier Public sur le réseau sous le nom <b>PUBLIC-LYCEE</b>. Tout le personnel doit pouvoir lire les documents ; <b>seule la direction</b> doit pouvoir les modifier ou en ajouter.</p><p>Pas urgent.</p><p>S. Benoît</p>`,
 ans:{q:'D', i:'faible', u:'basse', p:4, esc:['non']},
 why:{q:'Besoin nouveau → <b>demande</b>.', i:'Personne n\'est bloqué → impact <b>faible</b>.', u:'« pas urgent » → urgence <b>basse</b>.', esc:'Pas d\'escalade.'},
 sol:[
  ['NTFS d\'abord','Public hérite de D: où Utilisateurs authentifiés a Modification : tout le monde peut écrire. Avancé → Désactiver l\'héritage → Convertir ; supprimer <b>Utilisateurs authentifiés</b> ; garder <b>Utilisateurs : Lecture et exécution</b> ; ajouter <b>G_Direction : Modification</b>.','Ton cours : les permissions NTFS s\'appliquent en local et par le réseau ; c\'est donc là qu\'on règle finement qui écrit.'],
  ['Partage','Propriétés → Partage → Partage avancé → Partager ce dossier → nom <b>PUBLIC-LYCEE</b> → Autorisations : Tout le monde (ou Utilisateurs authentifiés) <b>Modifier</b>. Accepté aussi : Tout le monde Lecture + G_Direction Modifier.','Le partage limite, NTFS précise. Si le partage restait à Lecture pour tous, la direction ne pourrait pas écrire par le réseau.'],
  ['Vérifier','\\\\localhost\\PUBLIC-LYCEE : sbenoit crée un fichier ; mdupont lit mais ne peut pas écrire.','']],
 verif:`C:\\&gt;net share
Nom partage   Ressource                       Remarque
-------------------------------------------------------------
PUBLIC-LYCEE  D:\\Lycee\\Public
...`,
 clo:'Demande réalisée : D:\\Lycee\\Public partagé sous PUBLIC-LYCEE (partage en Modifier) ; NTFS : héritage désactivé, Utilisateurs authentifiés retiré, Utilisateurs Lecture et exécution, G_Direction Modification. Testé par \\\\localhost\\PUBLIC-LYCEE avec sbenoit et mdupont. Mme Benoît informée. Ticket clôturé.',
 bareme:[[2,'NTFS : seuls Utilisateurs en lecture et G_Direction en modification'],[1,'Partage PUBLIC-LYCEE cohérent (ne bloque pas la direction)']]},
{id:'T6', num:'INC-5526', date:'Mardi 14 h 50', de:'Antoine Leroy', service:'Vie scolaire (AED)', poste:'PC-VIESCO', objet:'Fichier supprimé par erreur',
 msg:`<p>Bonjour,</p><p>Hier soir j'ai supprimé par erreur le fichier <b>appel-lundi.txt</b> dans le dossier VieScolaire. J'en ai besoin pour le conseil de discipline <b>demain matin</b>. Est-ce que vous pouvez le récupérer ?</p><p>Antoine</p>`,
 ans:{q:'I', i:'faible', u:'moyenne', p:4, esc:['non']},
 why:{q:'Perte de données qui gêne l\'utilisateur → <b>incident</b> (on rétablit son accès au fichier).', i:'Un fichier, une personne → impact <b>faible</b>.', u:'Il en a besoin demain matin → urgence <b>moyenne</b>.',
  esc:'Pas d\'escalade si tu commences par le plus simple : une suppression faite avec Suppr sur un disque local envoie le fichier dans la <b>Corbeille</b> de l\'utilisateur. Le niveau 1 le restaure. On escaladerait au niveau 2 (restauration depuis les sauvegardes) seulement si le fichier n\'y était plus.'},
 sol:[
  ['Chercher dans la Corbeille','Ouvrir la session aleroy (ou la faire ouvrir par l\'utilisateur) → Corbeille → appel-lundi.txt → clic droit → <b>Restaurer</b>.','Chaque utilisateur a sa propre Corbeille : il faut être dans SA session pour la voir simplement.'],
  ['Vérifier','Le fichier est revenu dans D:\\Lycee\\VieScolaire et s\'ouvre.','']],
 verif:'D:\\Lycee\\VieScolaire\\appel-lundi.txt présent et lisible.',
 clo:'Incident résolu au niveau 1 : fichier appel-lundi.txt restauré depuis la Corbeille de la session aleroy à son emplacement d\'origine. Vérifié avec M. Leroy. Ticket clôturé.',
 bareme:[[2,'Fichier restauré depuis la Corbeille (pas d\'escalade inutile)']]},
{id:'T7', num:'REQ-5527', date:'Mardi 16 h 20', de:'Sophie Benoît', service:'Direction', poste:'PC-VIESCO', objet:'Départ d\'un assistant d\'éducation',
 msg:`<p>Bonjour,</p><p>Paul Moreau (pmoreau) termine son contrat ce soir. Son compte ne doit plus pouvoir être utilisé, mais on <b>garde ses fichiers</b> pour son remplaçant, qui arrivera dans quelques semaines.</p><p>S. Benoît</p>`,
 ans:{q:'D', i:'faible', u:'moyenne', p:4, esc:['non']},
 why:{q:'Fin de contrat prévue → <b>demande</b>.', i:'Une personne, personne bloqué → impact <b>faible</b>.', u:'À faire avant ce soir, mais aucun travail n\'est bloqué → urgence <b>moyenne</b>. (Urgence haute acceptée si tu l\'as justifiée par la sécurité.)',
  esc:'Pas d\'escalade.'},
 sol:[
  ['Désactiver, pas supprimer','Propriétés de pmoreau → Général → cocher <b>« Le compte est désactivé »</b>. Le retirer de G_VieScolaire est un plus.','Ton TP Utilisateurs : supprimer puis recréer un compte crée un compte différent ; le profil et les droits liés à l\'ancien sont perdus. Désactiver bloque la connexion et garde tout.'],
  ['Vérifier','<code>net user pmoreau</code> → « Compte : actif Non ».','']],
 verif:`C:\\&gt;net user pmoreau
...
Compte : actif                               Non`,
 clo:'Demande réalisée : compte pmoreau désactivé (non supprimé, fichiers et profil conservés), retiré de G_VieScolaire. Vérifié par net user. Mme Benoît informée. Ticket clôturé.',
 bareme:[[2,'Compte désactivé (et non supprimé), vérifié']]}
],
pt:{
 intro:`<p>Construis la maquette des deux sites et de l'accès Internet dans Cisco Packet Tracer, enregistre-la sous le nom <b>ECF3-TonNom.pkt</b>.</p>`,
 materiel:['Bâtiment principal : 1 routeur <b>2911</b> + <b>HWIC-2T</b> (R-LYCEE), 1 switch <b>2960-24TT</b> (SW-LYCEE), serveurs <b>SRV-ADMIN</b> et <b>SRV-PEDA</b>, PC <b>PC-ADM1</b>, <b>PC-PROF1</b>, <b>PC-ELEVE1</b>','Ateliers : 1 routeur <b>2911</b> + <b>HWIC-2T</b> (R-ATELIERS), 1 switch <b>2960-24TT</b> (SW-ATELIERS), serveur <b>SRV-ATELIERS</b>, PC <b>PC-ATEL1</b> et <b>PC-ATEL2</b>','Fournisseur d\'accès : 1 routeur <b>2911</b> (R-FAI) et 1 serveur <b>SRV-WEB</b> qui représente Internet'],
 cablage:[['R-LYCEE Gi0/0','SW-LYCEE Gi0/1'],['SRV-ADMIN / PC-ADM1','SW-LYCEE Fa0/1 / Fa0/2'],['SRV-PEDA / PC-PROF1 / PC-ELEVE1','SW-LYCEE Fa0/11 / Fa0/12 / Fa0/13'],['R-LYCEE Se0/0/0 (côté DCE)','R-ATELIERS Se0/0/0'],['R-LYCEE Gi0/1','R-FAI Gi0/0'],['R-FAI Gi0/1','SRV-WEB Fa0'],['R-ATELIERS Gi0/0','SW-ATELIERS Gi0/1'],['SRV-ATELIERS / PC-ATEL1 / PC-ATEL2','SW-ATELIERS Fa0/1 / Fa0/2 / Fa0/3']],
 plan:{tete:['Réseau','VLAN / ports','Adresse réseau','Adresses imposées'],lignes:[['Administration','10 — ADMINISTRATION · Fa0/1 à 0/10','172.16.10.0 /24','passerelle .254 · SRV-ADMIN .10'],['Pédagogie','20 — PEDAGOGIE · Fa0/11 à 0/20','172.16.20.0 /24','passerelle .254 · SRV-PEDA .10'],['Gestion','99 — GESTION','172.16.99.0 /24','passerelle .254 · SW-LYCEE .2'],['Liaison entre sites','—','10.10.10.0 /30','R-LYCEE .1 · R-ATELIERS .2'],['Ateliers','— (VLAN 1)','172.16.30.0 /24','passerelle .254 · SRV-ATELIERS .10'],['Lien FAI (adresse publique)','—','203.0.113.0 /30','R-FAI .1 · R-LYCEE .2'],['« Internet »','—','198.51.100.0 /24','R-FAI .254 · SRV-WEB .10']]},
 scripts:[
  ['R-FAI (fourni par le FAI, à coller tel quel)',`enable
configure terminal
hostname R-FAI
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface GigabitEthernet0/1
 ip address 198.51.100.254 255.255.255.0
 no shutdown
end`],
  ['R-ATELIERS (laissé par l\'ancien prestataire, à coller tel quel)',`enable
configure terminal
hostname R-ATELIERS
enable secret Lycee2026
no ip domain-lookup
interface GigabitEthernet0/0
 ip address 172.16.30.254 255.255.255.0
 no shutdown
interface Serial0/0/0
 ip address 10.10.10.2 255.255.255.252
 no shutdown
router ospf 1
 network 172.16.30.0 0.0.0.255 area 0
 network 10.10.10.0 0.0.0.3 area 1
end`]],
 consignes:[
  ['Configuration de base',['Noms d\'hôte comme dans la liste du matériel. Sur R-LYCEE et SW-LYCEE : mot de passe privilégié chiffré <b>Lycee2026</b>, console protégée par <b>ConsLycee</b>, pas de traduction des commandes mal tapées.']],
  ['Bâtiment principal',['VLAN 10, 20 et 99 avec les noms et les ports du plan ; lien vers le routeur qui transporte les trois VLAN.','SW-LYCEE joignable à 172.16.99.2 depuis tous les réseaux du lycée.','R-LYCEE route les trois VLAN par sa seule interface Gi0/0.']],
  ['Liaison entre sites et routage',['Liaison série à 64000, horloge côté DCE.','Routage dynamique <b>OSPF</b> (processus 1, zone 0) sur R-LYCEE et R-ATELIERS : chaque routeur apprend les réseaux de l\'autre automatiquement.','Reprends la configuration laissée pour R-ATELIERS et fais en sorte que tout fonctionne.']],
  ['Accès Internet',['R-LYCEE envoie vers R-FAI tout ce qui n\'est pas un réseau du lycée, et R-ATELIERS l\'apprend par OSPF (rien de statique sur R-ATELIERS).','R-FAI ne connaît pas les réseaux privés du lycée : tous les postes des deux sites sortent avec l\'adresse publique 203.0.113.2 (traduction d\'adresses et de ports).','Ne touche pas à R-FAI après avoir collé sa configuration.']],
  ['Serveurs et postes',['SRV-ADMIN : DHCP du VLAN 10 (première adresse 172.16.10.100, 50 adresses) et DNS du lycée : <b>intranet.lycee.lan</b> → 172.16.10.10, <b>cdi.lycee.lan</b> → 172.16.20.10, <b>www.fai.test</b> → 198.51.100.10.','SRV-PEDA : DHCP du VLAN 20 (première adresse 172.16.20.100, 100 adresses). SRV-ATELIERS : DHCP des ateliers (première adresse 172.16.30.100, 50 adresses). DNS distribué : 172.16.10.10 partout.','SRV-WEB : 198.51.100.10 /24, passerelle 198.51.100.254, service HTTP actif.','Tous les PC en DHCP.']],
  ['Tests et sauvegarde',['PC-ATEL1 joint PC-ADM1 ; PC-ELEVE1 et PC-ATEL1 joignent SRV-WEB et ouvrent http://www.fai.test dans le navigateur.','Configurations de R-LYCEE, R-ATELIERS et SW-LYCEE sauvegardées.']]
 ]
},
captures:[
 'Partie 1 — T1 : Membre de de jroux après correction',
 'Partie 1 — T2 : Paramètres de sécurité avancés de Sanctions',
 'Partie 1 — T4 : Gestion des disques (S: et K:) et Sécurité de S:',
 'Partie 1 — T5 : Sécurité de Public + autorisations du partage PUBLIC-LYCEE',
 'Partie 1 — T6 : appel-lundi.txt restauré dans VieScolaire',
 'Partie 1 — T7 : net user pmoreau',
 'Partie 2 : show vlan brief et show interfaces trunk sur SW-LYCEE',
 'Partie 2 : show ip interface brief sur R-LYCEE et R-ATELIERS',
 'Partie 2 : show ip ospf neighbor sur les deux routeurs',
 'Partie 2 : show ip route sur R-ATELIERS (routes O et O*E2)',
 'Partie 2 : show running-config de R-ATELIERS après ta correction (section router ospf)',
 'Partie 2 : show ip nat translations sur R-LYCEE après les tests',
 'Partie 2 : ipconfig /all sur PC-ELEVE1 et PC-ATEL1',
 'Partie 2 : ping PC-ATEL1 → PC-ADM1, ping PC-ATEL1 → 198.51.100.10, navigateur de PC-ELEVE1 sur http://www.fai.test',
 'Le fichier ECF3-TonNom.pkt'
],
ptBareme:[[4,'Configuration de base'],[3,'VLAN 10, 20, 99 créés et nommés'],[3,'Ports access'],[2,'Trunk'],[5,'Sous-interfaces .10, .20, .99'],[1,'SVI de gestion et passerelle du switch'],[4,'Liaison série (adresses, horloge DCE)'],[6,'OSPF sur R-LYCEE (bons network, zone 0)'],[6,'Panne cachée de R-ATELIERS trouvée et corrigée (zone 1 → zone 0)'],[3,'Voisins OSPF FULL et routes O dans les deux sens'],[3,'Route par défaut vers R-FAI et default-information originate'],[7,'NAT/PAT : liste d\'accès, inside / outside (dont Se0/0/0), overload'],[3,'Trois serveurs DHCP corrects'],[2,'Enregistrements DNS'],[2,'Tests réussis (inter-sites et Internet)']],
corrPT:[
 {t:'1. SW-LYCEE',why:'Même méthode qu\'aux sujets 1 et 2 : VLAN, ports access, trunk, SVI de gestion + passerelle.',hc:'Commandes vlan / switchport / interface vlan / ip default-gateway : hors cours (Cisco, Catalyst 2960 Software Configuration Guide).',
  cmd:`Switch(config)#hostname SW-LYCEE
SW-LYCEE(config)#enable secret Lycee2026
SW-LYCEE(config)#no ip domain-lookup
SW-LYCEE(config)#line console 0
SW-LYCEE(config-line)#password ConsLycee
SW-LYCEE(config-line)#login
SW-LYCEE(config-line)#exit
SW-LYCEE(config)#vlan 10
SW-LYCEE(config-vlan)#name ADMINISTRATION
SW-LYCEE(config-vlan)#vlan 20
SW-LYCEE(config-vlan)#name PEDAGOGIE
SW-LYCEE(config-vlan)#vlan 99
SW-LYCEE(config-vlan)#name GESTION
SW-LYCEE(config-vlan)#exit
SW-LYCEE(config)#interface range FastEthernet0/1 - 10
SW-LYCEE(config-if-range)#switchport mode access
SW-LYCEE(config-if-range)#switchport access vlan 10
SW-LYCEE(config-if-range)#interface range FastEthernet0/11 - 20
SW-LYCEE(config-if-range)#switchport mode access
SW-LYCEE(config-if-range)#switchport access vlan 20
SW-LYCEE(config-if-range)#exit
SW-LYCEE(config)#interface GigabitEthernet0/1
SW-LYCEE(config-if)#switchport mode trunk
SW-LYCEE(config-if)#exit
SW-LYCEE(config)#interface vlan 99
SW-LYCEE(config-if)#ip address 172.16.99.2 255.255.255.0
SW-LYCEE(config-if)#no shutdown
SW-LYCEE(config-if)#exit
SW-LYCEE(config)#ip default-gateway 172.16.99.254
SW-LYCEE(config)#end
SW-LYCEE#copy running-config startup-config`},
 {t:'2. R-LYCEE : interfaces, série et lien FAI',why:'Sous-interfaces pour les VLAN, liaison série côté DCE (clock rate), interface Gi0/1 avec l\'adresse publique reçue du FAI.',hc:'Sous-interfaces dot1Q : hors cours (Cisco, document 14976).',
  cmd:`Router(config)#hostname R-LYCEE
R-LYCEE(config)#enable secret Lycee2026
R-LYCEE(config)#no ip domain-lookup
R-LYCEE(config)#line console 0
R-LYCEE(config-line)#password ConsLycee
R-LYCEE(config-line)#login
R-LYCEE(config-line)#exit
R-LYCEE(config)#interface GigabitEthernet0/0
R-LYCEE(config-if)#no shutdown
R-LYCEE(config-if)#interface GigabitEthernet0/0.10
R-LYCEE(config-subif)#encapsulation dot1Q 10
R-LYCEE(config-subif)#ip address 172.16.10.254 255.255.255.0
R-LYCEE(config-subif)#interface GigabitEthernet0/0.20
R-LYCEE(config-subif)#encapsulation dot1Q 20
R-LYCEE(config-subif)#ip address 172.16.20.254 255.255.255.0
R-LYCEE(config-subif)#interface GigabitEthernet0/0.99
R-LYCEE(config-subif)#encapsulation dot1Q 99
R-LYCEE(config-subif)#ip address 172.16.99.254 255.255.255.0
R-LYCEE(config-subif)#exit
R-LYCEE(config)#interface Serial0/0/0
R-LYCEE(config-if)#ip address 10.10.10.1 255.255.255.252
R-LYCEE(config-if)#clock rate 64000
R-LYCEE(config-if)#no shutdown
R-LYCEE(config-if)#interface GigabitEthernet0/1
R-LYCEE(config-if)#ip address 203.0.113.2 255.255.255.252
R-LYCEE(config-if)#no shutdown
R-LYCEE(config-if)#exit`},
 {t:'3. R-LYCEE : OSPF et route par défaut',why:'Ton cours Routage dynamique : OSPF est un protocole à état de liens ; chaque routeur connaît tous les réseaux de sa zone (area) et choisit selon le coût. On déclare dans le processus OSPF les réseaux du routeur, avec un masque générique (l\'inverse du masque : /24 → 0.0.0.255, /30 → 0.0.0.3) et la zone. Le lien vers le FAI n\'est pas déclaré (on ne parle pas OSPF avec le FAI). La route par défaut vers R-FAI est statique ; default-information originate la fait annoncer par OSPF à R-ATELIERS, qui n\'a donc rien de statique à ajouter. passive-interface sur les sous-interfaces des LAN est conseillé (aucun routeur derrière, inutile d\'y envoyer des messages OSPF) mais n\'est pas noté.',hc:'router ospf, network … area, passive-interface, default-information originate : hors cours (ton cours donne seulement show ip protocols et show ip route). Source : Cisco, IP Routing: OSPF Configuration Guide, « Configuring OSPF ».',
  cmd:`R-LYCEE(config)#ip route 0.0.0.0 0.0.0.0 203.0.113.1
R-LYCEE(config)#router ospf 1
R-LYCEE(config-router)#network 172.16.10.0 0.0.0.255 area 0
R-LYCEE(config-router)#network 172.16.20.0 0.0.0.255 area 0
R-LYCEE(config-router)#network 172.16.99.0 0.0.0.255 area 0
R-LYCEE(config-router)#network 10.10.10.0 0.0.0.3 area 0
R-LYCEE(config-router)#passive-interface GigabitEthernet0/0.10
R-LYCEE(config-router)#passive-interface GigabitEthernet0/0.20
R-LYCEE(config-router)#passive-interface GigabitEthernet0/0.99
R-LYCEE(config-router)#default-information originate
R-LYCEE(config-router)#exit`},
 {t:'4. La panne cachée de R-ATELIERS',why:'Après avoir collé la configuration de l\'ancien prestataire, show ip ospf neighbor reste vide sur les deux routeurs, alors que la liaison série est up/up et que le ping 10.10.10.1 ↔ 10.10.10.2 marche. Méthode : couche 1 OK (up/up), couche 3 OK (ping du voisin) → c\'est le protocole de routage. show running-config sur R-ATELIERS : le réseau de la liaison est déclaré en <b>area 1</b> alors que R-LYCEE est en <b>area 0</b>. Deux routeurs OSPF ne deviennent voisins que si leur lien commun est dans la même zone. On retire la mauvaise ligne (no + la ligne exacte) et on remet la bonne.',hc:'Source : Cisco, IP Routing: OSPF Configuration Guide (conditions de voisinage : même zone sur le lien).',
  cmd:`R-ATELIERS#show running-config | section router ospf
router ospf 1
 network 172.16.30.0 0.0.0.255 area 0
 network 10.10.10.0 0.0.0.3 area 1          ← la panne

R-ATELIERS#configure terminal
R-ATELIERS(config)#router ospf 1
R-ATELIERS(config-router)#no network 10.10.10.0 0.0.0.3 area 1
R-ATELIERS(config-router)#network 10.10.10.0 0.0.0.3 area 0
R-ATELIERS(config-router)#passive-interface GigabitEthernet0/0
R-ATELIERS(config-router)#end
R-ATELIERS#copy running-config startup-config`,
  verif:`R-LYCEE#show ip ospf neighbor
Neighbor ID     Pri   State           Dead Time   Address         Interface
172.16.30.254     0   FULL/  -        00:00:36    10.10.10.2      Serial0/0/0

R-ATELIERS#show ip route
Gateway of last resort is 10.10.10.1 to network 0.0.0.0

     10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C       10.10.10.0/30 is directly connected, Serial0/0/0
L       10.10.10.2/32 is directly connected, Serial0/0/0
     172.16.0.0/16 is variably subnetted, 5 subnets, 2 masks
O       172.16.10.0/24 [110/65] via 10.10.10.1, 00:01:12, Serial0/0/0
O       172.16.20.0/24 [110/65] via 10.10.10.1, 00:01:12, Serial0/0/0
C       172.16.30.0/24 is directly connected, GigabitEthernet0/0
L       172.16.30.254/32 is directly connected, GigabitEthernet0/0
O       172.16.99.0/24 [110/65] via 10.10.10.1, 00:01:12, Serial0/0/0
O*E2 0.0.0.0/0 [110/1] via 10.10.10.1, 00:01:12, Serial0/0/0`,
  lire:'FULL = voisinage complet. [110/65] : 110 = distance administrative d\'OSPF ; 65 = coût (64 pour la liaison série + 1 pour le réseau Gigabit). O*E2 = route par défaut apprise par OSPF grâce au default-information originate de R-LYCEE. Le temps (00:01:12) et l\'ordre exact des lignes peuvent varier.'},
 {t:'5. NAT/PAT sur R-LYCEE',why:'Ton cours NAT/PAT : les adresses privées ne sont pas routées sur Internet ; le routeur remplace l\'adresse source privée par son adresse publique et change le port source pour distinguer les connexions (PAT). Ici : une liste d\'accès dit QUI a le droit d\'être traduit (tout 172.16.0.0/16, donc les deux sites), on dit quelles interfaces sont à l\'intérieur (inside : tous les réseaux du lycée, y compris la liaison série par laquelle arrivent les ateliers) et laquelle est à l\'extérieur (outside : vers le FAI), puis la règle « overload » = PAT sur l\'adresse de Gi0/1. Oublier ip nat inside sur Se0/0/0 est le piège : les ateliers ne sortiraient pas sur Internet.',hc:'access-list, ip nat inside / outside, ip nat inside source list … overload : hors cours (ton cours explique le principe sans les commandes). Source : Cisco, « Configure Network Address Translation » (document 13772).',
  cmd:`R-LYCEE(config)#access-list 1 permit 172.16.0.0 0.0.255.255
R-LYCEE(config)#interface GigabitEthernet0/0.10
R-LYCEE(config-subif)#ip nat inside
R-LYCEE(config-subif)#interface GigabitEthernet0/0.20
R-LYCEE(config-subif)#ip nat inside
R-LYCEE(config-subif)#interface GigabitEthernet0/0.99
R-LYCEE(config-subif)#ip nat inside
R-LYCEE(config-subif)#interface Serial0/0/0
R-LYCEE(config-if)#ip nat inside
R-LYCEE(config-if)#interface GigabitEthernet0/1
R-LYCEE(config-if)#ip nat outside
R-LYCEE(config-if)#exit
R-LYCEE(config)#ip nat inside source list 1 interface GigabitEthernet0/1 overload
R-LYCEE(config)#end
R-LYCEE#copy running-config startup-config`,
  verif:`R-LYCEE#show ip nat translations       (après un ping et une page web, exemple)
Pro  Inside global      Inside local       Outside local      Outside global
icmp 203.0.113.2:1024   172.16.30.100:1    198.51.100.10:1    198.51.100.10:1024
tcp 203.0.113.2:1025    172.16.20.100:1025 198.51.100.10:80   198.51.100.10:80`,
  lire:'Inside local = adresse privée du PC ; Inside global = l\'adresse publique 203.0.113.2 avec un port différent par connexion : c\'est la PAT. Les numéros de port seront différents chez toi. Table vide après un test ? Le test n\'est pas passé par R-LYCEE, ou il manque ip nat inside / outside.'},
 {t:'6. Serveurs, postes et tests',why:'Un serveur DHCP dans chaque réseau d\'utilisateurs, comme le demande le client (pas de relais). Le DNS est sur SRV-ADMIN ; www.fai.test pointe vers SRV-WEB pour tester Internet par un nom.',hc:'',
  cmd:`SRV-ADMIN : 172.16.10.10 /24, passerelle 172.16.10.254, DNS 172.16.10.10
   DHCP : passerelle 172.16.10.254 · DNS 172.16.10.10 · Start 172.16.10.100 · Max 50
   DNS : intranet.lycee.lan A 172.16.10.10 · cdi.lycee.lan A 172.16.20.10 · www.fai.test A 198.51.100.10
SRV-PEDA : 172.16.20.10 /24, passerelle 172.16.20.254, DNS 172.16.10.10
   DHCP : passerelle 172.16.20.254 · DNS 172.16.10.10 · Start 172.16.20.100 · Max 100
SRV-ATELIERS : 172.16.30.10 /24, passerelle 172.16.30.254, DNS 172.16.10.10
   DHCP : passerelle 172.16.30.254 · DNS 172.16.10.10 · Start 172.16.30.100 · Max 50
SRV-WEB : 198.51.100.10 /24, passerelle 198.51.100.254 · Services → HTTP : On`,
  verif:`PC-ATEL1&gt; ping 172.16.10.100
Reply from 172.16.10.100: bytes=32 time=2ms TTL=126

PC-ATEL1&gt; ping 198.51.100.10
Reply from 198.51.100.10: bytes=32 time=3ms TTL=125

PC-ELEVE1 → Desktop → Web Browser → http://www.fai.test → page d'accueil de SRV-WEB`,
  lire:'TTL=125 vers Internet : trois routeurs traversés (R-ATELIERS, R-LYCEE, R-FAI). Ping inter-sites OK mais Internet KO depuis les ateliers : regarde ip nat inside sur Se0/0/0 et la route O*E2 sur R-ATELIERS.'}
]
});

/* Schéma du réseau (sans la réponse) et correction automatique de la partie Packet Tracer. */
(()=>{const s=window.EXB_DATA.find(x=>x.id==='e3'),K=window.EXB_K;
s.sch={w:980,h:440,z:[[400,8,400,100,'Fournisseur d\'accès (Internet)','b'],[20,110,600,320,'Bâtiment principal'],[640,150,320,280,'Ateliers']],
 n:[['R-FAI','r',490,50],['SRV-WEB','srv',700,50],['R-LYCEE','r',310,150],['SW-LYCEE','s',310,250],['SRV-ADMIN','srv',80,360],['PC-ADM1','pc',190,360],['SRV-PEDA','srv',310,360],['PC-PROF1','pc',420,360],['PC-ELEVE1','pc',530,360],['R-ATELIERS','r',800,200],['SW-ATELIERS','s',800,290],['SRV-ATELIERS','srv',690,380],['PC-ATEL1','pc',800,380],['PC-ATEL2','pc',905,380]],
 l:[['R-LYCEE','Gi0/1','R-FAI','Gi0/0','eth'],['R-FAI','Gi0/1','SRV-WEB','','eth'],['R-LYCEE','Se0/0/0 (DCE)','R-ATELIERS','Se0/0/0','ser'],['R-LYCEE','Gi0/0','SW-LYCEE','Gi0/1','eth'],['SW-LYCEE','Fa0/1','SRV-ADMIN','','eth'],['SW-LYCEE','Fa0/2','PC-ADM1','','eth'],['SW-LYCEE','Fa0/11','SRV-PEDA','','eth'],['SW-LYCEE','Fa0/12','PC-PROF1','','eth'],['SW-LYCEE','Fa0/13','PC-ELEVE1','','eth'],['R-ATELIERS','Gi0/0','SW-ATELIERS','Gi0/1','eth'],['SW-ATELIERS','Fa0/1','SRV-ATELIERS','','eth'],['SW-ATELIERS','Fa0/2','PC-ATEL1','','eth'],['SW-ATELIERS','Fa0/3','PC-ATEL2','','eth']]};
const SW='SW-LYCEE',R='R-LYCEE',RA='R-ATELIERS',AD='PC-ADM1',EL='PC-ELEVE1',AT='PC-ATEL1',OS='router ospf 1',RAD='172\\.16\\.10\\.1[0-4]\\d';
const io='show running-config (Espace à chaque --More--), show ip interface brief, show ip ospf neighbor, show ip route';
s.auto={devs:[[SW,'ios','show running-config puis show vlan brief'],[R,'ios',io],[RA,'ios',io],[AD,'pc','ipconfig /all'],[EL,'pc','ipconfig /all puis ping 198.51.100.10'],[AT,'pc','ipconfig /all, ping vers l\'adresse de PC-ADM1, ping 198.51.100.10, nslookup intranet.lycee.lan, nslookup www.fai.test']],
items:{
 0:[...K.base(SW,SW,'Lycee2026','ConsLycee'),...K.base(R,R,'Lycee2026','ConsLycee')],
 1:[K.vlan(SW,10,'ADMINISTRATION'),K.vlan(SW,20,'PEDAGOGIE'),K.vlan(SW,99,'GESTION')],
 2:[...K.acc(SW,1,10,10),...K.acc(SW,11,20,20)],
 3:[K.trunk(SW,'GigabitEthernet0/1')],
 4:[K.up(R,'GigabitEthernet0/0'),...K.sub(R,'GigabitEthernet0/0.10',10,'172.16.10.254','255.255.255.0'),...K.sub(R,'GigabitEthernet0/0.20',20,'172.16.20.254','255.255.255.0'),...K.sub(R,'GigabitEthernet0/0.99',99,'172.16.99.254','255.255.255.0')],
 5:[K.ip(SW,'Vlan99','172.16.99.2','255.255.255.0'),K.lit(SW,'ip default-gateway 172.16.99.254','Passerelle du switch 172.16.99.254')],
 6:[K.ip(R,'Serial0/0/0','10.10.10.1','255.255.255.252'),K.sl(R,'interface Serial0/0/0','clock rate 64000','Horloge 64000 côté DCE (R-LYCEE Se0/0/0)'),{d:R,re:'^Serial0/0/0\\s+10\\.10\\.10\\.1\\s+\\S+\\s+\\S+\\s+up\\s+up',lbl:'Liaison série up / up (show ip interface brief de R-LYCEE)',fix:'no shutdown + clock rate 64000 côté DCE'}],
 7:[K.sl(R,OS,'network 172.16.10.0 0.0.0.255 area 0'),K.sl(R,OS,'network 172.16.20.0 0.0.0.255 area 0'),K.sl(R,OS,'network 172.16.99.0 0.0.0.255 area 0'),K.sl(R,OS,'network 10.10.10.0 0.0.0.3 area 0'),K.sn(R,OS,'^\\s*network 203\\.0\\.113\\.','Le lien vers le FAI n\'est pas annoncé dans OSPF','retirer : no network 203.0.113.0 0.0.0.3 area 0')],
 8:[K.sl(RA,OS,'network 10.10.10.0 0.0.0.3 area 0','R-ATELIERS : liaison série annoncée en zone 0'),K.sn(RA,OS,'^\\s*network 10\\.10\\.10\\.0 0\\.0\\.0\\.3 area 1\\s*$','La ligne fausse en zone 1 a été retirée','router ospf 1  puis  no network 10.10.10.0 0.0.0.3 area 1')],
 9:[{d:R,re:'\\sFULL/',lbl:'R-LYCEE : voisin OSPF en FULL (show ip ospf neighbor)',fix:'même zone (area 0) des deux côtés de la liaison série'},{d:RA,re:'\\sFULL/',lbl:'R-ATELIERS : voisin OSPF en FULL',fix:'même zone des deux côtés'},{d:R,re:'^O\\s+172\\.16\\.30\\.0',lbl:'R-LYCEE apprend 172.16.30.0 par OSPF (ligne O)',fix:'voisinage OSPF + network 172.16.30.0 sur R-ATELIERS'},{d:RA,re:'^O\\s+172\\.16\\.10\\.0',lbl:'R-ATELIERS apprend 172.16.10.0 par OSPF (ligne O)',fix:'voisinage OSPF + network des VLAN sur R-LYCEE'}],
 10:[{d:R,re:'^ip route 0\\.0\\.0\\.0 0\\.0\\.0\\.0 (?:203\\.0\\.113\\.1|GigabitEthernet0/1)\\s*$',lbl:'R-LYCEE : route par défaut vers R-FAI',fix:'ip route 0.0.0.0 0.0.0.0 203.0.113.1'},K.sl(R,OS,'default-information originate'),{d:RA,re:'^O\\*E2\\s+0\\.0\\.0\\.0',lbl:'R-ATELIERS reçoit la route par défaut par OSPF (O*E2)',fix:'default-information originate sur R-LYCEE'}],
 11:[{d:R,re:'^access-list \\d+ permit 172\\.16\\.0\\.0 0\\.0\\.255\\.255\\s*$',lbl:'Liste d\'accès : 172.16.0.0 0.0.255.255 (les deux sites)',fix:'access-list 1 permit 172.16.0.0 0.0.255.255'},K.sl(R,'interface GigabitEthernet0/0.10','ip nat inside'),K.sl(R,'interface GigabitEthernet0/0.20','ip nat inside'),K.sl(R,'interface GigabitEthernet0/0.99','ip nat inside'),K.sl(R,'interface Serial0/0/0','ip nat inside','Se0/0/0 en ip nat inside (sinon les ateliers ne sortent pas)'),K.sl(R,'interface GigabitEthernet0/1','ip nat outside'),{d:R,re:'^ip nat inside source list \\S+ interface GigabitEthernet0/1 overload\\s*$',lbl:'Règle PAT : … interface GigabitEthernet0/1 overload',fix:'ip nat inside source list 1 interface GigabitEthernet0/1 overload'}],
 12:[...K.pc(AD,RAD,'entre 172.16.10.100 et .149',0,0,'172.16.10.10'),...K.pc(EL,'172\\.16\\.20\\.1\\d\\d','entre 172.16.20.100 et .199',0,0,'172.16.20.10'),...K.pc(AT,'172\\.16\\.30\\.1[0-4]\\d','entre 172.16.30.100 et .149','172.16.30.254','172.16.10.10','172.16.30.10')],
 13:[K.ns(AT,'intranet.lycee.lan','172.16.10.10'),K.ns(AT,'www.fai.test','198.51.100.10')],
 14:[K.ping(AT,RAD,'PC-ATEL1 → PC-ADM1'),K.ping(AT,'198\\.51\\.100\\.10','PC-ATEL1 → SRV-WEB'),K.ping(EL,'198\\.51\\.100\\.10','PC-ELEVE1 → SRV-WEB')]
}}})();
