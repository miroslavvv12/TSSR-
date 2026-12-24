/* Aides pour décrire la correction automatique de la partie Packet Tracer des examens blancs (window.EXB_K).
   Un contrôle = {d: appareil, re: expression cherchée, h: en-tête de section de la running-config (facultatif), neg: doit être absent,
   lbl: ce qu'on vérifie, fix: ce qu'il fallait taper}. Le texte vérifié est ce que Dimitri colle pour cet appareil. */
(()=>{
const e=x=>String(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const K={e,
 h:(d,re,lbl,fix)=>({d,re,lbl,fix}),
 s:(d,h,re,lbl,fix)=>({d,h,re,lbl,fix}),
 sn:(d,h,re,lbl,fix)=>({d,h,re,lbl,fix,neg:1}),
 lit:(d,line,lbl)=>({d,re:'^'+e(line)+'\\s*$',lbl:lbl||line,fix:line}),
 sl:(d,h,line,lbl)=>({d,h,re:'^\\s*'+e(line)+'\\s*$',lbl:lbl||(h+' → '+line),fix:h+'  puis  '+line}),
 base:(d,host,secret,con)=>[
  {d,re:'^hostname '+e(host)+'\\s*$',lbl:'Nom d\'hôte '+host,fix:'hostname '+host},
  {d,re:'^enable secret ',lbl:'Mot de passe privilégié chiffré (enable secret)',fix:'enable secret '+secret},
  {d,re:'^no ip domain-lookup\\s*$',lbl:'Pas de traduction des commandes mal tapées',fix:'no ip domain-lookup'},
  {d,h:'line con 0',re:'^\\s*password '+e(con)+'\\s*$',lbl:'Mot de passe console '+con,fix:'line console 0  puis  password '+con},
  {d,h:'line con 0',re:'^\\s*login\\s*$',lbl:'Mot de passe console demandé (login)',fix:'line console 0  puis  login'}],
 acc:(d,a,b,v)=>{const r=[];for(let i=a;i<=b;i++)r.push({d,h:'interface FastEthernet0/'+i,re:'^\\s*switchport access vlan '+v+'\\s*$',lbl:'Fa0/'+i+' dans le VLAN '+v,fix:'interface FastEthernet0/'+i+'  puis  switchport mode access + switchport access vlan '+v});return r},
 vlan:(d,id,name)=>({d,re:'^'+id+'\\s+'+e(name)+'\\s+active',lbl:'VLAN '+id+' nommé '+name+' (show vlan brief)',fix:'vlan '+id+'  puis  name '+name}),
 trunk:(d,ifc)=>({d,h:'interface '+ifc,re:'^\\s*switchport mode trunk\\s*$',lbl:ifc+' en trunk',fix:'interface '+ifc+'  puis  switchport mode trunk'}),
 up:(d,ifc)=>({d,h:'interface '+ifc,re:'^\\s*shutdown\\s*$',neg:1,lbl:ifc+' activée (pas de shutdown)',fix:'interface '+ifc+'  puis  no shutdown'}),
 sub:(d,ifc,v,ip,mask)=>[
  {d,h:'interface '+ifc,re:'^\\s*encapsulation dot1Q '+v+'\\b',lbl:ifc+' : encapsulation dot1Q '+v,fix:'interface '+ifc+'  puis  encapsulation dot1Q '+v},
  {d,h:'interface '+ifc,re:'^\\s*ip address '+e(ip)+' '+e(mask)+'\\s*$',lbl:ifc+' : adresse '+ip,fix:'ip address '+ip+' '+mask}],
 ip:(d,ifc,ip,mask)=>({d,h:'interface '+ifc,re:'^\\s*ip address '+e(ip)+' '+e(mask)+'\\s*$',lbl:ifc+' : adresse '+ip,fix:'interface '+ifc+'  puis  ip address '+ip+' '+mask}),
 /* PC : ipconfig /all. reIp = expression de l'adresse attendue (ex. '192\\.168\\.10\\.(1[0-4]\\d)'). */
 pc:(d,reIp,lblIp,gw,dns,srv)=>{const r=[{d,re:'IP(?:v4)? Address[ .]*:\\s*'+reIp+'\\b',lbl:d+' : adresse '+lblIp,fix:d+' → IP Configuration'}];
  if(gw)r.push({d,re:'Default Gateway[ .]*:[\\s:]*'+e(gw)+'\\b',lbl:d+' : passerelle '+gw,fix:'passerelle '+gw});
  if(dns)r.push({d,re:'DNS Servers?[ .]*:[\\s:]*'+e(dns)+'\\b',lbl:d+' : DNS '+dns,fix:'DNS '+dns});
  if(srv)r.push({d,re:'DHCP Servers?[ .]*:\\s*'+e(srv)+'\\b',lbl:d+' : adresse reçue du serveur DHCP '+srv,fix:'PC en DHCP + serveur '+srv+' (Services → DHCP : On, pool correct)'});
  return r},
 ping:(d,reIp,lbl)=>({d,re:'Reply from '+reIp+'\\b',lbl:'ping réussi : '+lbl,fix:'le ping doit répondre « Reply from … »'}),
 ns:(d,name,ip)=>({d,re:'Name:\\s*'+e(name)+'\\s*[\\r\\n]+\\s*Address:\\s*'+e(ip),lbl:'nslookup '+name+' → '+ip,fix:'enregistrement A '+name+' → '+ip+' sur le serveur DNS, et DNS du poste correct'})
};
window.EXB_K=K;
})();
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
/* 🎓 Examens blancs ECF (19/12/2026, demande de Dimitri : « dans l'application, que sur le PC »).
   Sujets dans outils/examens/e*.js (window.EXB_DATA). Rendu dans <section id="exb"> par window.EXB_RENDER().
   Épreuve de 2 h 30 d'un bloc : chrono sans repère ni rappel, aucune aide ; la correction n'apparaît qu'une fois l'épreuve rendue
   (ou le temps écoulé). Qualification, priorité et escalade des tickets sont notées automatiquement ; le reste se corrige avec Claude,
   à qui Dimitri envoie ses sorties de commandes et ses captures. État : localStorage 'tssr2-exb'. */
(()=>{
const DATA=(window.EXB_DATA||[]).slice().sort((a,b)=>a.num-b.num), KEY='tssr2-exb', DUR=150, root=document.getElementById('exb');
if(!root||!DATA.length)return;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const noPar=s=>String(s).replace(/\s*\([^)]*\)/g,'');
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.e=ST.e||{};ST.h=ST.h||[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};PROG.partage(KEY,ST,['cur']);
const ex=id=>ST.e[id]||(ST.e[id]={ans:{},cap:{},notes:''});
const subj=id=>DATA.find(x=>x.id===id);
const left=e=>e.t0?Math.max(0,e.t0+DUR*60000-Date.now()):DUR*60000;
const hm=ms=>{const s=Math.ceil(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h+' h '+String(m).padStart(2,'0')+' min '+String(x).padStart(2,'0')+' s'};
const minUsed=e=>Math.round(Math.min(DUR*60000,(e.end||Date.now())-(e.t0||Date.now()))/60000);
const running=e=>!!(e.t0&&!e.end);
const ticketMax=t=>4+t.bareme.reduce((a,b)=>a+b[0],0);
const p1Max=s=>s.tickets.reduce((a,t)=>a+ticketMax(t),0);
const p2Max=s=>s.ptBareme.reduce((a,b)=>a+b[0],0);
const IMP={fort:'Fort',moyen:'Moyen',faible:'Faible'}, URG={haute:'Haute',moyenne:'Moyenne',basse:'Basse'};
const ESC={non:'Non',fonc:'Oui — fonctionnelle (vers le N2 / N3)',hier:'Oui — hiérarchique (vers un responsable)'};
const GRID={fort:{haute:1,moyenne:2,basse:3},moyen:{haute:2,moyenne:3,basse:4},faible:{haute:3,moyenne:4,basse:4}};
const PLBL={1:'P1 · critique',2:'P2 · haute',3:'P3 · moyenne',4:'P4 · basse'};

/* Note automatique d'un ticket : qualification 1, priorité 2, escalade 1 */
const autoT=(t,a)=>{a=a||{};const r={q:a.q===t.ans.q,p:+a.p===t.ans.p,esc:t.ans.esc.includes(a.esc),i:a.i===t.ans.i,u:a.u===t.ans.u};r.pts=(r.q?1:0)+(r.p?2:0)+(r.esc?1:0);return r};
const autoS=s=>{const e=ex(s.id);return s.tickets.reduce((n,t)=>n+autoT(t,e.ans[t.id]).pts,0)};

const css=document.createElement('style');
css.textContent=`
#exb{display:flex;flex-direction:column;gap:14px}
#exb h2{font-size:var(--t-6);margin:0}#exb h3{font-size:var(--t-5);margin:0}#exb h4{font-size:var(--t-4);margin:0}
#exb p{margin:0;line-height:1.6}#exb ul{margin:0;padding-left:20px;line-height:1.6}
#exb .exb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
#exb .exb-card{display:flex;flex-direction:column;gap:8px;text-align:left;font:inherit;color:inherit;cursor:pointer;margin:0}
#exb .exb-card:hover{border-color:var(--accent)}#exb .exb-card.run{border-color:var(--accent);background:var(--sel)}
#exb .exb-meta{font:500 var(--t-2) var(--f-ui);color:var(--muted)}
#exb .exb-tag{display:inline-block;font:500 var(--t-2) var(--f-ui);color:var(--muted)}#exb .run .exb-tag{color:var(--selfg);font-weight:600}#exb .done .exb-tag{color:var(--ok);font-weight:600}
#exb .exb-bar{position:sticky;top:var(--exbTop,64px);z-index:4;display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-l);padding:10px 14px}
#exb .exb-clock{font:600 var(--t-5) var(--f-mono);min-width:150px}
#exb .exb-sp{flex:1}
#exb .exb-part{display:flex;flex-direction:column;gap:14px}
#exb .exb-part>.exb-ph{font:600 var(--t-5) var(--f-ui)}
#exb .exb-mail{border:1px solid var(--line);border-radius:var(--r-l);overflow:hidden}
#exb .exb-mail .hd{background:var(--sunk);padding:10px 14px;font-size:var(--t-2);line-height:1.6;border-bottom:1px solid var(--line)}
#exb .exb-mail .bd{padding:12px 16px;display:flex;flex-direction:column;gap:8px}
/* ticket façon document Word */
#exb .exb-doc{background:var(--papier);color:var(--papier-fg);border:1px solid var(--papier-line);border-radius:var(--r-s);padding:22px 26px;font:var(--t-3)/1.6 Calibri,"Segoe UI",Arial,sans-serif;box-shadow:var(--pose);display:flex;flex-direction:column;gap:10px}
#exb .exb-doc table{border-collapse:collapse;width:100%;font-size:var(--t-2)}
#exb .exb-doc th,#exb .exb-doc td{border:1px solid var(--papier-line);padding:5px 8px;text-align:left;vertical-align:top}
#exb .exb-doc th{width:150px;font-weight:600;background:var(--papier-bg)}
#exb .exb-doc .tt{font:700 var(--t-4) Calibri,"Segoe UI",Arial,sans-serif;border-bottom:2px solid var(--papier-fg);padding-bottom:4px}
#exb .exb-doc .msg{border-left:3px solid var(--papier-line);padding:2px 0 2px 12px;display:flex;flex-direction:column;gap:6px}
#exb .exb-doc p{margin:0}
#exb .exb-form{display:grid;grid-template-columns:170px 1fr;gap:8px 12px;align-items:center;font-size:var(--t-2)}
#exb .exb-form label.l{font-weight:600}
#exb .exb-form select,#exb .exb-form textarea{font:var(--t-2) Calibri,"Segoe UI",Arial,sans-serif;color:var(--papier-fg);background:var(--papier);border:1px solid var(--papier-line);border-radius:var(--r-s);padding:4px 6px}
#exb .exb-form textarea{width:100%;min-height:70px;resize:vertical;box-sizing:border-box}
#exb .exb-form .rad{display:flex;gap:14px;flex-wrap:wrap}
#exb .exb-form .rad label{display:flex;flex-direction:row;gap:6px;align-items:center;cursor:pointer;margin:0}
#exb .exb-form .rad input{margin:0}
#exb .exb-form .full{grid-column:1/-1}
#exb table.exb-t{border-collapse:collapse;width:100%;font-size:var(--t-2)}
#exb table.exb-t th,#exb table.exb-t td{border:1px solid var(--line);padding:6px 9px;text-align:left;vertical-align:top}
#exb table.exb-t th{background:var(--sunk);font-weight:600}
#exb pre{margin:0;font:var(--t-1)/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:var(--r-l);padding:10px 12px;overflow-x:auto;white-space:pre}
#exb .exb-cons ol{margin:0;padding-left:22px;line-height:1.6}
#exb .exb-caps label{display:flex;gap:8px;align-items:flex-start;line-height:1.5;padding:3px 0;cursor:pointer}
#exb .exb-notes{width:100%;min-height:120px;font:var(--t-2) var(--f-mono);box-sizing:border-box;padding:8px;border:1px solid var(--line);border-radius:var(--r-l);background:var(--surface);color:var(--fg)}
#exb .exb-ok::before{content:"✓ Juste  ";font-weight:700;color:var(--ok)}
#exb .exb-ko::before{content:"✗ Faux  ";font-weight:700;color:var(--ko)}
#exb .exb-ok,#exb .exb-ko{display:block;padding:6px 10px;border-radius:var(--r);line-height:1.55}
#exb .exb-ok{border:2px solid var(--fg)}#exb .exb-ko{border:2px dashed var(--fg)}
#exb .exb-grille{border-collapse:collapse;font-size:var(--t-2)}
#exb .exb-grille th,#exb .exb-grille td{border:1px solid var(--fg);padding:5px 10px;text-align:center}
#exb .exb-grille td.on{outline:3px solid var(--fg);outline-offset:-3px;font-weight:800}
#exb .exb-grille td.on::before{content:"● "}
#exb .exb-why{font-size:var(--t-3);line-height:1.6}
#exb .exb-step{border-left:3px solid var(--fg);padding:2px 0 2px 12px;display:flex;flex-direction:column;gap:4px}
#exb .exb-step .p{font-size:var(--t-2);color:var(--muted)}
#exb .exb-hc{border:1px dashed var(--fg);border-radius:var(--r-l);padding:6px 10px;font-size:var(--t-2)}
#exb .exb-hc::before{content:"HORS COURS · ";font-weight:700;letter-spacing:.4px}
#exb .exb-score{font:700 var(--t-7) var(--f-ui)}
#exb .exb-yours{font-size:var(--t-2);line-height:1.6;border:1px solid var(--line);border-radius:var(--r-l);padding:8px 12px;white-space:pre-wrap}
#exb details.exb-d{border:1px solid var(--line);border-radius:var(--r-l)}
#exb details.exb-d>summary{cursor:pointer;padding:12px 14px;font-weight:600;list-style:none}
#exb details.exb-d>summary::-webkit-details-marker{display:none}
#exb details.exb-d>summary::before{content:"▸ "}#exb details.exb-d[open]>summary::before{content:"▾ "}
#exb details.exb-d>div{padding:0 14px 14px;display:flex;flex-direction:column;gap:12px}
#exb .exb-copy{font:500 var(--t-1) var(--f-ui);margin-left:8px}
#exb .exb-sch{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r-l);background:#fff;padding:6px}
#exb .exb-sch svg{display:block;margin:0 auto;color:#111;font-family:Calibri,"Segoe UI",Arial,sans-serif}
#exb .exb-leg{font-size:var(--t-2);color:var(--muted)}
#exb .exb-pta{width:100%;min-height:110px;font:var(--t-1) var(--f-mono);box-sizing:border-box;padding:8px;border:1px solid var(--line);border-radius:var(--r-l);background:var(--surface);color:var(--fg)}
#exb .exb-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}#exb .exb-kpi div{border:1px solid var(--line);border-radius:var(--r-l);padding:10px;display:flex;flex-direction:column}#exb .exb-kpi b{font-size:var(--t-6)}#exb .exb-kpi span{font-size:var(--t-2);opacity:.8}#exb .exb-hn{width:80px;padding:4px 6px;border:1px solid var(--line);border-radius:var(--r);background:transparent;color:inherit;font:inherit}
#exb .exb-chk{display:flex;flex-direction:column;gap:4px;font-size:var(--t-2)}
#exb .exb-chk .c{padding:3px 8px;border-radius:var(--r-s);line-height:1.5}
#exb .exb-chk .c.ok{border-left:3px solid var(--fg)}#exb .exb-chk .c.ok::before{content:"✓ "}
#exb .exb-chk .c.ko{border-left:3px dashed var(--fg)}#exb .exb-chk .c.ko::before{content:"✗ "}
#exb .exb-chk .c.na{border-left:3px dotted var(--fg);color:var(--muted)}#exb .exb-chk .c.na::before{content:"? "}
#exb .exb-chk .fx{display:block;font:var(--t-1) var(--f-mono);color:var(--muted)}
`;
document.head.appendChild(css);

let timer=null;
const stopTimer=()=>{if(timer){clearInterval(timer);timer=null}};

/* Schéma du réseau (dessiné pour l'appli, noir et blanc) : sch = {w, h, n:[[id, type r|s|pc|srv, x, y]], l:[[a, portA, b, portB, kind eth|ser]], z:[[x, y, w, h, nom]]}.
   Il décrit le réseau donné par le sujet, jamais la réponse (pas de trunk dessiné, pas d'adresse à calculer). */
function drawSch(S){
 const N={};S.n.forEach(n=>N[n[0]]={id:n[0],t:n[1],x:n[2],y:n[3],b:n[4]==='b'});
 const T=(x,y,t,o)=>`<text x="${x}" y="${y}" text-anchor="${(o&&o.a)||'middle'}" font-size="${(o&&o.s)||12}"${o&&o.b?' font-weight="700"':''} fill="currentColor">${esc(t)}</text>`;
 let z=(S.z||[]).map(q=>`<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" rx="10" fill="none" stroke="currentColor" stroke-dasharray="6 5"/>${T(q[0]+10,q[5]==='b'?q[1]+q[3]-9:q[1]+17,q[4],{a:'start',s:13,b:1})}`).join('');
 let L='',P='';
 S.l.forEach(l=>{const A=N[l[0]],B=N[l[2]];if(!A||!B)return;const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,px=-uy,py=ux;
  if(l[4]==='ser'){const m1=[A.x+dx*.44+px*9,A.y+dy*.44+py*9],m2=[A.x+dx*.56-px*9,A.y+dy*.56-py*9];L+=`<polyline points="${A.x},${A.y} ${m1} ${m2} ${B.x},${B.y}" fill="none" stroke="currentColor" stroke-width="1.6"/>`}
  else L+=`<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="currentColor" stroke-width="1.6"/>`;
  const lab=(n,t,txt)=>{if(!txt)return;const d=Math.min(n.t==='s'?70:58,len*.38),x=n.x+ux*d*t+px*11*(Math.abs(uy)>.7?1:-1)*(Math.abs(uy)>.7?1:1),y=n.y+uy*d*t+(Math.abs(uy)>.7?0:-8);P+=`<text x="${x}" y="${y+4}" text-anchor="${Math.abs(uy)>.7?'start':'middle'}" font-size="10.5" fill="currentColor" paint-order="stroke" stroke="#fff" stroke-width="3">${esc(txt)}</text>`};
  lab(A,1,l[1]);lab(B,-1,l[3])});
 const ic=n=>{const{x,y}=n;if(n.t==='r')return `<circle cx="${x}" cy="${y}" r="20" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M${x-10} ${y-5}h20m-5-4l5 4-5 4M${x+10} ${y+5}h-20m5-4l-5 4 5 4" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
  if(n.t==='s')return `<rect x="${x-30}" y="${y-13}" width="60" height="26" rx="3" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M${x-18} ${y-4}h36m-5-4l5 4-5 4M${x+18} ${y+5}h-36m5-4l-5 4 5 4" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  if(n.t==='srv')return `<rect x="${x-13}" y="${y-20}" width="26" height="40" rx="2" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M${x-8} ${y-11}h16M${x-8} ${y-4}h16M${x-8} ${y+3}h16" stroke="currentColor" stroke-width="1.4"/>`;
  return `<rect x="${x-17}" y="${y-15}" width="34" height="23" rx="2" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M${x} ${y+8}v5M${x-9} ${y+14}h18" stroke="currentColor" stroke-width="2"/>`};
 const nd=Object.values(N).map(n=>ic(n)+(n.t==='r'?T(n.x,n.y-27,n.id,{b:1,s:12}):n.t==='s'&&!n.b?T(n.x-36,n.y+4,n.id,{b:1,s:12,a:'end'}):n.t==='s'?T(n.x,n.y+29,n.id,{b:1,s:12}):T(n.x,n.y+(n.t==='srv'?35:31),n.id,{b:1,s:12}))).join('');
 return `<div class="exb-sch"><svg viewBox="0 0 ${S.w} ${S.h}" width="${S.w}" height="${S.h}" role="img" aria-label="Schéma du réseau">${z}${L}${nd}${P}</svg></div>
 <p class="exb-leg">Légende : rond = routeur · rectangle à flèches = switch · écran = PC · tour = serveur · trait droit = câble Ethernet · trait en zigzag = liaison série · cadre en pointillés = site. Les noms de ports sont écrits au bout de chaque câble.</p>`;
}

/* Correction automatique de la partie Packet Tracer : s.auto = {devs:[[nom, 'ios'|'pc', ce qu'il faut coller]], items:{n° de ligne du barème: [contrôles]}}. */
function runChk(c,txt){
 const t=String(txt||'').replace(/\r/g,'');if(!t.trim())return null;
 let src=t;
 if(c.h){const L=t.split('\n'),h=c.h.toLowerCase();const i=L.findIndex(x=>x.trim().toLowerCase()===h);if(i<0)return c.neg?false:false;const out=[];for(let j=i+1;j<L.length&&/^\s+\S/.test(L[j]);j++)out.push(L[j]);src=out.join('\n');}
 const f=new RegExp(c.re,'im').test(src);return c.neg?!f:f;
}
function autoPT(s,e){
 const A=s.auto;if(!A)return null;const P=e.pt||{};let got=0,max=0,auto=0;
 const rows=s.ptBareme.map((b,i)=>{const C=A.items[i];if(!C||!C.length)return {b,man:1};
  const R=C.map(c=>({c,r:runChk(c,P[c.d])}));const ok=R.filter(x=>x.r===true).length;const pts=Math.round(b[0]*ok/C.length*2)/2;
  got+=pts;auto+=b[0];return {b,R,pts}});
 rows.forEach(r=>{max+=r.b[0]});
 return {rows,got,auto,max};
}


/* Tableau « Où j'en suis » : résumé de chaque épreuve rendue, erreurs qui reviennent. */
const ORD={faible:0,moyen:1,fort:2,basse:0,moyenne:1,haute:2};
function tkErr(s,e){const r={q:0,p:0,esc:0,imp:[0,0],urg:[0,0],clo:0,t:[]};
 s.tickets.forEach(t=>{const a=e.ans[t.id]||{},x=autoT(t,a);if(!x.q)r.q++;if(!x.p)r.p++;if(!x.esc)r.esc++;
  if(a.i&&!x.i)r.imp[ORD[a.i]<ORD[t.ans.i]?0:1]++;if(a.u&&!x.u)r.urg[ORD[a.u]<ORD[t.ans.u]?0:1]++;if(!String(a.clo||'').trim())r.clo++;
  if(!x.q||!x.p||!x.esc)r.t.push(t.id)});return r}
const PTCAT=[['Tests',/^tests?\b/i],['Panne cachée',/panne/i],['NAT / PAT',/NAT|PAT/],['DNS',/DNS/],['Liaison série',/série/i],['Sous-interfaces (router-on-a-stick)',/sous-interface/i],['SVI et passerelle du switch',/SVI/i],['Trunk',/trunk/i],['VLAN et ports',/VLAN|ports? access/i],['Routage (statique, RIP, OSPF, route par défaut)',/route|RIP|OSPF|voisin/i],['DHCP et serveurs',/DHCP|serveur|postes/i],['Configuration de base et mots de passe',/base|vty|distance/i]];
/* Savoir-faire d'une ligne du barème réseau. Un test ou la panne cachée dépend de tout le reste : on ne devine pas. */
const PTSAV={'NAT / PAT':'nat',DNS:'dns','Liaison série':'ios','Sous-interfaces (router-on-a-stick)':'intervlan','SVI et passerelle du switch':'ios',Trunk:'trunk','VLAN et ports':'vlan','DHCP et serveurs':'dhcp','Configuration de base et mots de passe':'ios'};
const ptSav=l=>/^Routage/.test(ptCat(l))?/OSPF|voisin/i.test(l)?'ospf':/RIP/.test(l)?'rip':'routage':PTSAV[ptCat(l)];
const ptCat=l=>{const c=PTCAT.find(c=>c[1].test(l));return c?c[0]:'Autre'};
function ptHist(s,e){const R=autoPT(s,e);if(!R)return;const h=ST.h.find(x=>x.id===s.id);if(!h)return;h.pg=R.got;h.pm=R.auto;h.pc={};
 R.rows.forEach(r=>{if(r.man)return;const c=ptCat(r.b[1]),o=h.pc[c]||(h.pc[c]=[0,0]);o[0]+=r.b[0]-r.pts;o[1]+=r.b[0]})}
function dash(){const H=ST.h.filter(h=>h.id);if(!H.length)return '';
 const n=H.length,nt=H.reduce((a,h)=>a+(h.nt||0),0),sum=k=>H.reduce((a,h)=>a+(h.er?h.er[k]:0),0),sum2=(k,i)=>H.reduce((a,h)=>a+(h.er?h.er[k][i]:0),0);
 const avgMin=Math.round(H.reduce((a,h)=>a+h.min,0)/n),tout=H.filter(h=>h.min>=DUR).length;
 const pct=(x,m)=>m?Math.round(100*x/m):0;
 const tk=[['Qualification (incident / demande)',sum('q')],['Priorité',sum('p')],['Escalade',sum('esc')],['Clôture pas écrite',sum('clo')]].sort((a,b)=>b[1]-a[1]);
 const pc={};H.forEach(h=>{if(h.pc)for(const k in h.pc){const o=pc[k]||(pc[k]=[0,0]);o[0]+=h.pc[k][0];o[1]+=h.pc[k][1]}});
 const pcs=Object.entries(pc).filter(x=>x[1][0]>0).sort((a,b)=>b[1][0]/b[1][1]-a[1][0]/a[1][1]);
 const adv=[];
 if(sum2('urg',0)>=2)adv.push('Tu <b>sous-estimes souvent l\'urgence</b> ('+sum2('urg',0)+' fois) : cherche dans le message l\'échéance (« demain matin », « avant midi », « les camions attendent »).');
 if(sum2('urg',1)>=2)adv.push('Tu <b>surestimes souvent l\'urgence</b> ('+sum2('urg',1)+' fois) : « c\'est embêtant » n\'est pas « c\'est bloquant maintenant ».');
 if(sum2('imp',0)>=2)adv.push('Tu <b>sous-estimes souvent l\'impact</b> ('+sum2('imp',0)+' fois) : compte toutes les personnes bloquées, pas seulement celle qui écrit.');
 if(sum2('imp',1)>=2)adv.push('Tu <b>surestimes souvent l\'impact</b> ('+sum2('imp',1)+' fois) : une seule personne touchée = impact faible.');
 if(sum('esc')>=2)adv.push('L\'<b>escalade</b> revient ('+sum('esc')+' erreurs) : niveau 1 = comptes, groupes, droits, disques ; fonctionnelle = matériel, serveurs, sauvegardes ; hiérarchique = une décision ou une autorisation.');
 if(tout)adv.push('Tu as utilisé <b>tout le temps</b> sur '+tout+' épreuve'+(tout>1?'s':'')+' : traite d\'abord les tickets rapides, puis la partie Packet Tracer, et garde 10 minutes pour les captures.');
 if(pcs.length)adv.push('En Packet Tracer, ton point le plus faible : <b>'+esc(pcs[0][0])+'</b> ('+pct(pcs[0][1][0],pcs[0][1][1])+' % des points perdus).');
 return `<div class="card"><p class="eyebrow">Où j'en suis</p><h3>Mon tableau de bord des examens blancs</h3>
 <div class="exb-kpi"><div><b>${n}</b><span>épreuve${n>1?'s':''} rendue${n>1?'s':''}</span></div><div><b>${avgMin} min</b><span>temps moyen sur 150</span></div><div><b>${pct(H.reduce((a,h)=>a+h.a,0),H.reduce((a,h)=>a+h.m,0))} %</b><span>points automatiques des tickets</span></div>${H.some(h=>h.pm)?`<div><b>${pct(H.reduce((a,h)=>a+(h.pg||0),0),H.reduce((a,h)=>a+(h.pm||0),0))} %</b><span>points automatiques Packet Tracer</span></div>`:''}</div>
 <h4>Mes notes</h4><table class="exb-t"><tr><th>Date</th><th>Sujet</th><th>Temps</th><th>Tickets (auto)</th><th>Packet Tracer (auto)</th><th>Note de Claude /20</th></tr>${H.slice(0,15).map(h=>`<tr><td>${esc(h.d)}</td><td>${esc(h.t)}</td><td>${h.min} min${h.min>=DUR?' (tout)':''}</td><td>${h.a} / ${h.m}</td><td>${h.pm?h.pg+' / '+h.pm:'pas corrigé'}</td><td><input class="exb-hn" data-f="hnote" data-ts="${h.ts}" value="${esc(h.n||'')}" placeholder="ex. 13,5" inputmode="decimal"></td></tr>`).join('')}</table>
 <h4>Mes erreurs qui reviennent</h4>
 <table class="exb-t"><tr><th>Tickets (${nt} traités)</th><th>Erreurs</th></tr>${tk.map(x=>`<tr><td>${x[0]}</td><td>${x[1]} (${pct(x[1],nt)} %)</td></tr>`).join('')}</table>
 ${pcs.length?`<table class="exb-t"><tr><th>Packet Tracer</th><th>Points perdus</th></tr>${pcs.map(x=>`<tr><td>${esc(x[0])}</td><td>${Math.round(x[1][0]*2)/2} / ${x[1][1]} (${pct(x[1][0],x[1][1])} %)</td></tr>`).join('')}</table>`:'<p class="exb-meta">Les points perdus en Packet Tracer apparaîtront ici dès que tu utiliseras « Corriger ma partie Packet Tracer automatiquement ».</p>'}
 ${adv.length?`<h4>Ce qu'il faut travailler</h4><ul>${adv.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="exb-why">Aucune erreur ne revient pour l\'instant. Continue avec le sujet suivant.</p>'}
 <p class="exb-meta">Les notes de Claude se notent à la main : recopie la note sur 20 que je te donne après la correction complète.</p></div>`}
function render(){
 stopTimer();
 const cur=ST.cur&&subj(ST.cur);
 root.innerHTML=`<div class="exb-main" style="display:flex;flex-direction:column;gap:14px">${cur?viewSubj(cur):viewList()}</div>`;
 if(cur&&running(ex(cur.id)))startTimer(cur);
 const h=document.querySelector('header');if(h)root.style.setProperty('--exbTop',(h.offsetHeight+6)+'px');
}

function viewList(){
 const hist=ST.h.slice(0,10);
 return `<div class="card"><p class="eyebrow">Examens blancs · format ECF</p><h2>Mes examens blancs</h2>
 <p>Chaque sujet dure <b>2 h 30</b>, d'un seul bloc : des tickets à traiter sur ta VM Windows, puis un réseau à construire dans Packet Tracer. Pendant l'épreuve : ni indice, ni aide, ni repère de temps. La correction s'affiche quand tu rends ta copie.</p>
 <p>Après l'épreuve, envoie tes sorties de commandes et tes captures à Claude pour la correction complète et ta note sur 20.</p></div>
 <div class="exb-grid">${DATA.map(s=>{const e=ST.e[s.id]||{};const st=e.end?'done':e.t0?'run':'';return `<button class="card exb-card ${st}" data-a="open" data-id="${s.id}">
  <span class="exb-meta">Sujet ${s.num} · ${esc(s.niveau)}</span><h3>${esc(s.titre)}</h3><span class="exb-meta">${esc(s.resume)}</span>
  <span><span class="exb-tag">${e.end?'Rendu · '+autoS(s)+' / '+s.tickets.length*4+' pts automatiques':e.t0?'En cours':'Pas commencé'}</span></span></button>`}).join('')}</div>
 ${dash()}`;
}

function viewSubj(s){
 const e=ex(s.id);
 const head=`<div class="card"><button class="btn" data-a="back" style="align-self:flex-start">← Tous les examens blancs</button>
  <p class="eyebrow">Examen blanc n° ${s.num} · ${esc(s.niveau)} · format ECF</p><h2>${esc(s.titre)}</h2>`;
 if(!e.t0) return head+`<p><b>Durée : 2 h 30.</b> Le sujet s'affiche quand tu démarres. Prépare avant de commencer ta VM Windows 10/11 (avec un 2<sup>e</sup> disque) et Packet Tracer.</p>
  <div class="actions"><button class="btn primary" data-a="start" data-id="${s.id}">${e.arm?'Je confirme : démarrer le chrono de 2 h 30':'Commencer l\'épreuve'}</button>${e.arm?'<button class="btn" data-a="unarm" data-id="'+s.id+'">Annuler</button>':''}</div></div>`;
 if(running(e)) return head+`</div>${bar(s,e)}${sujet(s,e,false)}`;
 return head+`<p>Épreuve rendue · temps utilisé : <b>${minUsed(e)} min</b>${e.tout?' (temps écoulé)':''}.</p></div>${correction(s,e)}`;
}

function bar(s,e){return `<div class="exb-bar"><span class="exb-clock" id="exbClk">${e.hide?'Temps masqué':hm(left(e))}</span>
 <button class="btn" data-a="hide" data-id="${s.id}">${e.hide?'Afficher le temps restant':'Masquer le temps'}</button><span class="exb-sp"></span>
 <button class="btn primary" data-a="end" data-id="${s.id}">${e.arm2?'Je confirme : rendre ma copie':'Terminer et rendre ma copie'}</button>${e.arm2?'<button class="btn" data-a="unarm2" data-id="'+s.id+'">Annuler</button>':''}</div>`}

/* Le sujet. ro = lecture seule (rappel du sujet dans la correction). */
function sujet(s,e,ro){
 const dis=ro?' disabled':'';
 const P=s.pt;
 return `<div class="card"><h3>Contexte</h3>${s.contexte}</div>
 <div class="card"><h3>Cahier des charges</h3><div class="exb-mail"><div class="hd"><b>De :</b> ${esc(s.cdc.de)}<br><b>À :</b> ${esc(s.cdc.a)}<br><b>Objet :</b> ${esc(s.cdc.objet)}</div><div class="bd">${s.cdc.corps}</div></div></div>
 <div class="card exb-part"><span class="exb-ph">Partie 1 — Tickets utilisateurs · ${p1Max(s)} points</span>
  <p>Poste : <b>${esc(s.vm.poste)}</b> (VM ${esc(s.vm.os)}). Pour chaque ticket : qualifie-le (incident ou demande), donne sa priorité avec la grille impact × urgence de ton cours ITIL, indique s'il faut l'escalader, réalise ce qui est demandé sur ta VM, puis rédige la clôture.</p>
  <h4>Situation de départ à reproduire sur ta VM (non notée)</h4><ul>${s.vm.depart.map(x=>`<li>${x}</li>`).join('')}</ul>
  ${s.tickets.map(t=>ticket(t,e.ans[t.id]||{},dis)).join('')}
 </div>
 <div class="card exb-part"><span class="exb-ph">Partie 2 — Réseau sous Cisco Packet Tracer · ${p2Max(s)} points</span>
  ${P.intro}
  ${s.sch?`<h4>Schéma</h4>${drawSch(s.sch)}`:''}
  <h4>Matériel</h4><ul>${P.materiel.map(x=>`<li>${x}</li>`).join('')}</ul>
  <h4>Câblage</h4><table class="exb-t"><tr><th>De</th><th>Vers</th></tr>${P.cablage.map(c=>`<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td></tr>`).join('')}</table>
  <h4>Plan d'adressage</h4><table class="exb-t"><tr>${P.plan.tete.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${P.plan.lignes.map(l=>`<tr>${l.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>
  ${(P.scripts||[]).map((x,i)=>`<h4>${esc(x[0])}<button class="btn exb-copy" data-a="cpscript" data-i="${i}" data-id="${s.id}">Copier</button></h4><pre>${esc(x[1])}</pre>`).join('')}
  <h4>Travail demandé</h4><div class="exb-cons">${P.consignes.map(c=>`<p><b>${esc(c[0])}</b></p><ol>${c[1].map(x=>`<li>${x}</li>`).join('')}</ol>`).join('')}</div>
  <h4>Mes notes (brouillon, plan d'adressage…)</h4><textarea class="exb-notes" data-f="notes" data-id="${s.id}"${dis}>${esc(e.notes)}</textarea>
 </div>
 <div class="card exb-part"><span class="exb-ph">Rendu</span><p>À rendre : les captures d'écran ci-dessous (coche celles que tu as faites) et ton fichier .pkt.</p>
  <div class="exb-caps">${s.captures.map((c,i)=>`<label><input type="checkbox" data-f="cap" data-i="${i}" data-id="${s.id}"${e.cap[i]?' checked':''}${dis}> ${esc(c)}</label>`).join('')}</div></div>
 <div class="card exb-part"><span class="exb-ph">Barème · sur 100, ramené sur 20</span>
  <table class="exb-t"><tr><th>Élément</th><th>Points</th></tr>
  ${s.tickets.map(t=>`<tr><td>Ticket ${t.id} — ${esc(t.objet)} (qualification, priorité, escalade, traitement, clôture)</td><td>${ticketMax(t)}</td></tr>`).join('')}
  ${s.ptBareme.map(b=>`<tr><td>Packet Tracer — ${esc(noPar(b[1]))}</td><td>${b[0]}</td></tr>`).join('')}
  <tr><th>Total</th><th>${p1Max(s)+p2Max(s)}</th></tr></table></div>`;
}

function ticket(t,a,dis){
 const id=t.id, nm=n=>`data-t="${id}" data-f="${n}"`;
 const rad=(n,opts)=>`<span class="rad">${Object.entries(opts).map(([k,v])=>`<label><input type="radio" name="exb_${id}_${n}" value="${k}" ${nm(n)}${a[n]===k?' checked':''}${dis}> ${v}</label>`).join('')}</span>`;
 const sel=(n,opts)=>`<select ${nm(n)}${dis}><option value="">—</option>${Object.entries(opts).map(([k,v])=>`<option value="${k}"${String(a[n])===String(k)?' selected':''}>${v}</option>`).join('')}</select>`;
 const ta=(n,ph)=>`<textarea ${nm(n)} placeholder="${ph}"${dis}>${esc(a[n]||'')}</textarea>`;
 return `<div class="exb-doc"><div class="tt">Ticket ${id} — ${esc(t.objet)}</div>
 <table><tr><th>N° de ticket</th><td>${esc(t.num)}</td></tr><tr><th>Date / heure</th><td>${esc(t.date)}</td></tr><tr><th>Demandeur</th><td>${esc(t.de)}</td></tr><tr><th>Service</th><td>${esc(t.service)}</td></tr><tr><th>Poste concerné</th><td>${esc(t.poste)}</td></tr></table>
 <div class="msg">${t.msg}</div>
 <div class="exb-form">
  <label class="l">Qualification</label>${rad('q',{I:'Incident',D:'Demande'})}
  <label class="l">Impact</label>${sel('i',IMP)}
  <label class="l">Urgence</label>${sel('u',URG)}
  <label class="l">Priorité</label>${sel('p',PLBL)}
  <label class="l">Escalade</label>${rad('esc',ESC)}
  <label class="l full">Diagnostic et actions réalisées</label><div class="full">${ta('act','Ce que tu as constaté, la cause, ce que tu as fait (chemins, fenêtres, commandes)…')}</div>
  <label class="l full">Vérification</label><div class="full">${ta('ver','Comment tu as prouvé que c\'est résolu…')}</div>
  <label class="l full">Clôture / réponse au demandeur</label><div class="full">${ta('clo','Le texte de clôture du ticket…')}</div>
 </div></div>`;
}

function grille(i,u){
 const R=[['fort','Fort'],['moyen','Moyen'],['faible','Faible']], C=[['haute','Haute'],['moyenne','Moyenne'],['basse','Basse']];
 return `<table class="exb-grille"><tr><th>Impact \\ Urgence</th>${C.map(c=>`<th>${c[1]}</th>`).join('')}</tr>${R.map(r=>`<tr><th>${r[1]}</th>${C.map(c=>`<td class="${r[0]===i&&c[0]===u?'on':''}">P${GRID[r[0]][c[0]]}</td>`).join('')}</tr>`).join('')}</table>`;
}


/* Comparer une clôture de ticket à la clôture modèle (indicatif, ne donne pas de points). */
const nrm=x=>String(x||'').replace(/<[^>]+>/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const CLO_R=[
 ['Nature du ticket (incident ou demande)',/\b(incident|demande)\b/],
 ['Action réalisée (ce que tu as fait)',/\b(cree|ajoute|retire|supprime|desactive|reactive|active|initialise|reinitialise|modifie|corrige|remis|coupe|transfere|escalade|restaure|partage|refuse|change)/],
 ['Cause trouvée',/\b(cause|parce|car |a cause|origine|du a|venait)/,t=>t.ans.q==='I'&&/cause/i.test(t.clo)],
 ['Vérification (comment tu as prouvé que ça marche)',/(verifi|teste|test |controle|acces effectif|net user|net localgroup|ping|gestion des disques)/],
 ['Utilisateur informé',/(inform|prevenu|averti|avec l.utilisat|avec m\.|avec mme)/],
 ['Statut final (clôturé, transféré, en attente)',/(clotur|ferme|resolu|transfer|en attente|escalad)/]];
function cloKeys(t){const out=[],seen={},cl=nrm(t.clo);
 const add=w=>{const k=nrm(w).trim();if(k.length<2||seen[k]||!cl.includes(k))return;seen[k]=1;out.push([w.replace(/<[^>]+>/g,'').trim(),k])};
 t.sol.forEach(x=>{(String(x[1]).match(/<b>(.*?)<\/b>/g)||[]).forEach(m=>add(m.slice(3,-4)))});
 return out.slice(0,8)}
function cloCmp(t,txt){const y=nrm(txt);if(!y.trim())return '<p class="exb-why">Tu n\'as pas écrit de clôture : à l\'examen, un ticket sans clôture perd ses points de traçabilité.</p>';
 const R=CLO_R.filter(r=>!r[2]||r[2](t)).map(r=>[r[0],r[1].test(y)]),K=cloKeys(t).map(k=>[k[0],y.includes(k[1])]);
 const n=R.filter(r=>r[1]).length+K.filter(k=>k[1]).length,m=R.length+K.length;
 return `<div class="exb-chk"><p class="exb-meta" style="margin:0">Les rubriques d'une clôture complète :</p>${R.map(r=>`<span class="c ${r[1]?'ok':'ko'}">${esc(r[0])}${r[1]?'':' <span class="fx">absent de ta clôture</span>'}</span>`).join('')}
  ${K.length?`<p class="exb-meta" style="margin:6px 0 0">Les éléments précis du modèle (noms, groupes, réglages) :</p>${K.map(k=>`<span class="c ${k[1]?'ok':'ko'}">${esc(k[0])}${k[1]?'':' <span class="fx">pas cité</span>'}</span>`).join('')}`:''}
  <p class="exb-why" style="margin:6px 0 0"><b>${n} / ${m}</b> éléments retrouvés. C'est une aide : elle cherche des mots, elle ne juge pas le sens. La note de la clôture reste donnée par Claude.</p></div>`}
function correction(s,e){
 const auto=autoS(s), autoMax=s.tickets.length*4, rest=p1Max(s)+p2Max(s)-autoMax;
 const yours=(a,k,map)=>a[k]?(map?map[a[k]]:a[k]):'(pas de réponse)';
 return `<div class="card"><p class="eyebrow">Résultat automatique</p><div class="exb-score">${auto} / ${autoMax}</div>
  <p>Ce sont les points de <b>qualification, priorité et escalade</b> de tes tickets, comptés tout seuls. Les <b>${rest} autres points</b> (traitement des tickets, clôtures, Packet Tracer) se corrigent avec tes preuves${s.auto?' : la partie Packet Tracer d\'abord, dans la carte « Corriger ma partie Packet Tracer automatiquement » ci-dessous ; pour le reste':''} : clique sur « Copier mes réponses pour Claude », colle le texte dans la conversation avec Claude, puis ajoute tes sorties de commandes (Packet Tracer et Windows) et tes captures. Claude corrige ticket par ticket et question par question, et te donne ta note sur 20.</p>
  <div class="actions"><button class="btn primary" data-a="copyans" data-id="${s.id}">Copier mes réponses pour Claude</button><button class="btn" data-a="redo" data-id="${s.id}">${e.arm3?'Je confirme : tout effacer et recommencer':'Recommencer ce sujet'}</button>${e.arm3?'<button class="btn" data-a="unarm3" data-id="'+s.id+'">Annuler</button>':''}</div>
  <p id="exbCopied" class="exb-meta"></p></div>
${s.auto?ptCard(s,e):''}
 <div class="card exb-part"><span class="exb-ph">Correction — Partie 1 · Tickets</span>
  <p>Rappel de la grille de priorité de ton cours ITIL : impact (l'étendue des dégâts) × urgence (le délai avant que ça compte). Chaque organisation définit la sienne ; c'est celle de ton cours qui s'applique ici.</p>
  ${s.tickets.map(t=>{const a=e.ans[t.id]||{}, r=autoT(t,a);return `<details class="exb-d" open><summary>Ticket ${t.id} — ${esc(t.objet)} · automatique ${r.pts} / 4 · total du ticket ${ticketMax(t)} pts</summary><div>
   <h4>Qualification · 1 pt</h4><span class="${r.q?'exb-ok':'exb-ko'}">Ta réponse : ${esc(yours(a,'q',{I:'Incident',D:'Demande'}))} · attendu : <b>${t.ans.q==='I'?'Incident':'Demande'}</b></span><p class="exb-why">${t.why.q}</p>
   <h4>Priorité · 2 pts</h4><span class="${r.p?'exb-ok':'exb-ko'}">Ta réponse : impact ${esc(yours(a,'i',IMP))}, urgence ${esc(yours(a,'u',URG))}, ${esc(a.p?PLBL[a.p]:'pas de priorité')} · attendu : impact <b>${IMP[t.ans.i]}</b> × urgence <b>${URG[t.ans.u]}</b> = <b>${PLBL[t.ans.p]}</b></span>
   <p class="exb-why">${t.why.i} ${t.why.u}</p>${grille(t.ans.i,t.ans.u)}
   ${!r.p&&r.i&&r.u?'<p class="exb-why"><b>Tu avais le bon impact et la bonne urgence</b> : relis la grille, la case se trouve au croisement des deux.</p>':''}
   <h4>Escalade · 1 pt</h4><span class="${r.esc?'exb-ok':'exb-ko'}">Ta réponse : ${esc(yours(a,'esc',ESC))} · attendu : <b>${t.ans.esc.map(x=>ESC[x]).join(' ou ')}</b></span><p class="exb-why">${t.why.esc}</p>
   <h4>Résolution attendue</h4>${t.sol.map(x=>`<div class="exb-step"><b>${esc(x[0])}</b><span>${x[1]}</span>${x[2]?`<span class="p">Pourquoi : ${x[2]}</span>`:''}</div>`).join('')}
   <h4>Résultat attendu de la vérification</h4><pre>${t.verif}</pre>
   <h4>Exemple de clôture</h4><p class="exb-why">${t.clo}</p>
   <h4>Barème du traitement (corrigé par Claude avec tes captures)</h4><table class="exb-t">${t.bareme.map(b=>`<tr><td>${esc(b[1])}</td><td>${b[0]} pt${b[0]>1?'s':''}</td></tr>`).join('')}</table>
   <h4>Ce que tu as écrit</h4><div class="exb-yours"><b>Actions :</b> ${esc(a.act||'—')}\n<b>Vérification :</b> ${esc(a.ver||'—')}\n<b>Clôture :</b> ${esc(a.clo||'—')}</div>
   <h4>Ta clôture comparée à la clôture modèle</h4>${cloCmp(t,(e.clo2&&e.clo2[t.id]!=null)?e.clo2[t.id]:a.clo)}
   <details class="exb-d"><summary>Réécrire ma clôture pour m'entraîner</summary><div><textarea class="exb-pta" style="min-height:90px" data-f="clo2" data-t="${t.id}" data-id="${s.id}" placeholder="Réécris ta clôture ici, puis compare.">${esc((e.clo2&&e.clo2[t.id]!=null)?e.clo2[t.id]:(a.clo||''))}</textarea><div class="actions"><button class="btn" data-a="clocmp" data-id="${s.id}">Comparer à nouveau</button></div></div></details>
  </div></details>`}).join('')}
 </div>
 <div class="card exb-part"><span class="exb-ph">Correction — Partie 2 · Packet Tracer</span>
  <p>Commandes exactes dans l'ordre, pourquoi chaque étape, puis le résultat attendu des vérifications. Les adresses MAC, les numéros de port des traductions et les temps seront différents chez toi.</p>
  ${s.corrPT.map(c=>`<details class="exb-d" open><summary>${esc(c.t)}</summary><div>
   <p class="exb-why"><b>Pourquoi :</b> ${c.why}</p>${c.hc?`<div class="exb-hc">${esc(c.hc)}</div>`:''}
   <pre>${c.cmd}</pre>${c.verif?`<h4>Vérification attendue</h4><pre>${c.verif}</pre>`:''}${c.lire?`<p class="exb-why"><b>Comment lire le résultat :</b> ${c.lire}</p>`:''}
  </div></details>`).join('')}
  <h4>Barème Packet Tracer</h4><table class="exb-t">${s.ptBareme.map(b=>`<tr><td>${esc(b[1])}</td><td>${b[0]} pts</td></tr>`).join('')}<tr><th>Total partie 2</th><th>${p2Max(s)}</th></tr></table>
 </div>
 <details class="exb-d"><summary>Revoir le sujet tel que tu l'as eu</summary><div>${sujet(s,e,true)}</div></details>`;
}

function ptCard(s,e){
 const P=e.pt||{},R=e.ptDone?autoPT(s,e):null;
 return `<div class="card exb-part"><span class="exb-ph">Corriger ma partie Packet Tracer automatiquement</span>
 <p>Dans Packet Tracer, tape les commandes indiquées sur chaque appareil, sélectionne à la souris le texte du terminal, de la commande jusqu'à la fin, copie-le (Ctrl + C) et colle-le dans la case de l'appareil. Pour un PC : onglet Desktop → Command Prompt. Appuie sur Espace à chaque « --More-- » pour avoir la configuration complète.</p>
 ${s.auto.devs.map(d=>`<div><h4>${esc(d[0])}</h4><p class="exb-meta">À coller : ${esc(d[2])}</p><textarea class="exb-pta" data-f="pt" data-dev="${esc(d[0])}" data-id="${s.id}" placeholder="Colle ici ce que tu as obtenu sur ${esc(d[0])}…">${esc(P[d[0]]||'')}</textarea></div>`).join('')}
 <div class="actions"><button class="btn primary" data-a="ptgo" data-id="${s.id}">Corriger ma partie Packet Tracer</button></div>
 ${R?`<div class="card" style="gap:10px"><p class="eyebrow">Résultat Packet Tracer (vérifiable dans ce que tu as collé)</p><div class="exb-score">${R.got} / ${R.auto}</div>
  <p>Note provisoire de l'épreuve : tickets ${autoS(s)} / ${s.tickets.length*4} (qualification, priorité, escalade) + Packet Tracer ${R.got} / ${R.auto} = <b>${autoS(s)+R.got} / ${s.tickets.length*4+R.auto}</b>. Les ${p1Max(s)+p2Max(s)-s.tickets.length*4-R.auto} autres points (traitement des tickets, éléments qu'on ne voit qu'à l'écran) sont corrigés par Claude avec tes captures.</p>
  ${R.rows.map(r=>`<details class="exb-d"${r.R&&r.pts<r.b[0]?' open':''}><summary>${esc(r.b[1])} · ${r.man?'vérifié par Claude sur capture':r.pts+' / '+r.b[0]}</summary><div class="exb-chk">${r.man?'<span class="c na">Ce point ne se voit pas dans les sorties de commandes : envoie la capture demandée à Claude.</span>':r.R.map(x=>`<span class="c ${x.r===true?'ok':x.r===null?'na':'ko'}">${esc(x.c.lbl)}${x.r===null?` — rien de collé pour ${esc(x.c.d)}`:x.r?'':`<span class="fx">Attendu : ${esc(x.c.fix)}</span>`}</span>`).join('')}</div></details>`).join('')}
 </div>`:''}
 </div>`;
}

function answersText(s){
 const e=ex(s.id);
 const L=[`EXAMEN BLANC ECF n° ${s.num} — ${s.titre}`,`Temps utilisé : ${minUsed(e)} min sur 150${e.tout?' (temps écoulé)':''}`,`Points automatiques (qualification, priorité, escalade) : ${autoS(s)} / ${s.tickets.length*4}`,'','=== PARTIE 1 — TICKETS ==='];
 s.tickets.forEach(t=>{const a=e.ans[t.id]||{};L.push('',`--- Ticket ${t.id} — ${t.objet}`,`Qualification : ${a.q==='I'?'Incident':a.q==='D'?'Demande':'—'} · Impact : ${IMP[a.i]||'—'} · Urgence : ${URG[a.u]||'—'} · Priorité : ${a.p?PLBL[a.p]:'—'} · Escalade : ${ESC[a.esc]||'—'}`,`Actions : ${a.act||'—'}`,`Vérification : ${a.ver||'—'}`,`Clôture : ${a.clo||'—'}`)});
 {const R=autoPT(s,e);if(R&&e.ptDone){L.push('','=== PACKET TRACER (correction automatique de l\'appli) : '+R.got+' / '+R.auto+' ===');R.rows.forEach(r=>{if(r.man)return;L.push(`${r.b[1]} : ${r.pts} / ${r.b[0]}`);r.R.filter(x=>x.r!==true).forEach(x=>L.push(`   ✗ ${x.c.lbl}`))})}}
 L.push('','=== RENDU — captures cochées ===');s.captures.forEach((c,i)=>L.push(`${e.cap[i]?'[x]':'[ ]'} ${c}`));
 if(e.notes)L.push('','=== MES NOTES ===',e.notes);
 L.push('','(Je colle ensuite mes sorties de commandes Packet Tracer et Windows, et mes captures.)');
 return L.join('\n');
}
const copy=(txt,done)=>{const fb=()=>{const t=document.createElement('textarea');t.value=txt;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(x){}t.remove();done()};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,fb);else fb()};

function finish(s,tout){const e=ex(s.id);if(e.end)return;e.end=Math.min(Date.now(),e.t0+DUR*60000);e.tout=!!tout;delete e.arm2;
 /* Seuls la qualification, la priorité et l'escalade sont vérifiées par l'appli : les tickets ne prouvent que cela, si 75 % des points automatiques y sont */
 if(autoS(s)>=.75*4*s.tickets.length)s.tickets.forEach(t=>{if(autoT(t,e.ans[t.id]).pts===4)PREUVE('exb',s.id+':'+t.id,0)});
 ST.h.unshift({id:s.id,ts:Date.now(),d:new Date().toLocaleDateString('fr-FR'),t:'Sujet '+s.num+' · '+s.titre,min:minUsed(e),a:autoS(s),m:s.tickets.length*4,er:tkErr(s,e),nt:s.tickets.length});ST.h=ST.h.slice(0,30);save();render();window.scrollTo(0,0)}

function startTimer(s){const e=ex(s.id);timer=setInterval(()=>{if(!root.isConnected||root.hidden&&false)return;const l=left(e);if(l<=0){stopTimer();finish(s,true);return}const c=document.getElementById('exbClk');if(c&&!e.hide)c.textContent=hm(l)},1000)}

root.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a, s=b.dataset.id&&subj(b.dataset.id), e=s&&ex(s.id);
 if(a==='open'){ST.cur=b.dataset.id;save();render();window.scrollTo(0,0)}
 else if(a==='back'){ST.cur=null;save();render()}
 else if(a==='start'){if(!e.arm){e.arm=1;save();render();return}delete e.arm;e.t0=Date.now();e.ans={};e.cap={};e.notes='';save();render();window.scrollTo(0,0)}
 else if(a==='unarm'){delete e.arm;save();render()}
 else if(a==='hide'){e.hide=!e.hide;save();const c=document.getElementById('exbClk');if(c)c.textContent=e.hide?'Temps masqué':hm(left(e));b.textContent=e.hide?'Afficher le temps restant':'Masquer le temps'}
 else if(a==='end'){if(!e.arm2){e.arm2=1;save();const y=window.scrollY;render();window.scrollTo(0,y);return}finish(s,false)}
 else if(a==='unarm2'){delete e.arm2;save();const y=window.scrollY;render();window.scrollTo(0,y)}
 else if(a==='redo'){if(!e.arm3){e.arm3=1;save();render();return}ST.e[s.id]={ans:{},cap:{},notes:''};save();render();window.scrollTo(0,0)}
 else if(a==='unarm3'){delete e.arm3;save();render()}
 else if(a==='clocmp'){const y=window.scrollY;render();window.scrollTo(0,y)}
 else if(a==='ptgo'){e.ptDone=1;ptHist(s,e);
  /* Le corrigé est déjà affiché : la partie réseau prouve « Guidé » au plus, à 90 % des points automatiques */
  {const R=autoPT(s,e);if(R)BLOQUE.note('exb',s.id+':pt',[...new Set(R.rows.filter(r=>!r.man&&r.R.every(x=>x.r!==null)&&r.pts<r.b[0]/2).map(r=>ptSav(r.b[1])).filter(Boolean))]);if(R&&!e.prPt&&R.got>=.9*R.auto){e.prPt=1;PREUVE('exb',s.id+':pt',null)}}save();const y=window.scrollY;render();window.scrollTo(0,y)}
 else if(a==='copyans'){copy(answersText(s),()=>{const p=document.getElementById('exbCopied');if(p)p.textContent='✓ Copié. Colle-le dans la conversation avec Claude, puis ajoute tes sorties de commandes et tes captures.'})}
 else if(a==='cpscript'){const x=s.pt.scripts[+b.dataset.i];copy(x[1],()=>{b.textContent='✓ Copié';setTimeout(()=>b.textContent='Copier',1500)})}
});
const onField=ev=>{const el=ev.target;const f=el.dataset&&el.dataset.f;if(!f)return;
 if(f==='hnote'){const h=ST.h.find(x=>String(x.ts)===el.dataset.ts);if(h){h.n=el.value.trim();save()}return}
 if(f==='clo2'){const e=ex(el.dataset.id);if(!e.end)return;(e.clo2||(e.clo2={}))[el.dataset.t]=el.value;save();return}
 if(f==='pt'){const e=ex(el.dataset.id);if(!e.end)return;(e.pt||(e.pt={}))[el.dataset.dev]=el.value;save();return}
 if(f==='notes'||f==='cap'){const e=ex(el.dataset.id);if(!running(e))return;if(f==='notes')e.notes=el.value;else e.cap[el.dataset.i]=el.checked;save();return}
 const cur=ST.cur&&subj(ST.cur);if(!cur)return;const e=ex(cur.id);if(!running(e))return;const t=el.dataset.t;const A=e.ans[t]||(e.ans[t]={});A[f]=el.value;save()};
root.addEventListener('input',onField);root.addEventListener('change',onField);

window.EXB_RENDER=()=>render();
})();
