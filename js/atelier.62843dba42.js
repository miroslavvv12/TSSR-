
/* Atelier ECF (outils/atelier/ : data.js, exercices.js, app.js) : 2 séances Packet Tracer guidées + 5 exercices. Injecté par build_entrainement.py. */
/*ATELIER_DEBUT*/
/* Entraînement ECF : contenu des deux séances (scénarios fictifs). */
window.ECF_DATA = [
/* =====================================================================
   SÉANCE 1 : switch, VLAN, routeur
   ===================================================================== */
{
 id:'s1', court:'Séance 1 · samedi', titre:'Séance 1 : switch, VLAN et routeur', jour:'Samedi 12 décembre', debut:'09:00',
 contexte:`<p><strong>Imprimerie Vasseur<\/strong> (entreprise fictive) occupe un seul bâtiment. Tout le câblage arrive sur un switch Cisco 2960, relié à un routeur Cisco 1941. Trois services doivent être séparés : <strong>Administration<\/strong> (VLAN 10), <strong>Production<\/strong> (VLAN 20) et <strong>Commercial<\/strong> (VLAN 30). Ils doivent quand même pouvoir communiquer entre eux en passant par le routeur.<\/p>
<p>Adresses disponibles : le bloc <code>172.18.0.0/16<\/code>. Mot de passe enable : <code>class<\/code> ; mot de passe console : <code>cisco<\/code>.<\/p>`,
 topo:`        [R-VASSEUR]  Cisco 1941
             | G0/0
             |
             | G0/1 (trunk)
        [SW-VASSEUR]  Cisco 2960-24TT
   Fa0/1  Fa0/2 | Fa0/11  Fa0/12 | Fa0/21  Fa0/22
  PC-ADM1 PC-ADM2|PC-PROD1 PC-PROD2|PC-COM1 PC-COM2
   VLAN 10 Admin | VLAN 20 Prod    | VLAN 30 Commercial

  Étape 8 (HSRP) : [R-SECOURS] 1941
     G0/0 → SW Fa0/10 (VLAN 10) · G0/1 → SW Fa0/20 (VLAN 20)`,
 steps:[
 {id:'plan', titre:'Plan d’adressage (sur papier d’abord)', min:15, type:'plan',
  notion:'Plan d’adressage : un sous-réseau par VLAN, passerelle dans le réseau du poste (fiche VLAN § 11 et § 6)',
  obj:'Établir le plan d’adressage complet avant de toucher à Packet Tracer.',
  consigne:`<p>À partir du bloc <code>172.18.0.0/16<\/code>, propose un plan d’adressage pour les trois VLAN. Pour chaque VLAN, donne : l’adresse réseau et le masque, l’adresse de la passerelle (sous-interface du routeur), l’adresse IP et le masque de chacun des deux PC.<\/p><p>Fais le tableau sur papier, sans ouvrir Packet Tracer.<\/p>`,
  ind:[
   `Ton cours recommande trois choses : un sous-réseau par VLAN, la continuité des adresses, et pas de masques variables.`,
   `Découpe le /16 en /24 : chaque VLAN prend un 3<sup>e<\/sup> octet différent. Choisis une règle facile à retenir pour le 3<sup>e<\/sup> octet et pour la passerelle, et applique-la partout.`,
   `Une ligne du tableau a cette forme : VLAN 10 · réseau 172.18.<b>__<\/b>.0 / 255.255.255.<b>__<\/b> · passerelle 172.18.<b>__<\/b>.<b>___<\/b> · PC-ADM1 172.18.<b>__<\/b>.<b>__<\/b>`
  ],
  exemple:`<table class="ecf-t"><tr><th>VLAN<\/th><th>Réseau<\/th><th>Passerelle (routeur)<\/th><th>PC 1<\/th><th>PC 2<\/th><\/tr>
<tr><td>10 Administration<\/td><td>172.18.10.0/24<\/td><td>172.18.10.254 (G0/0.10)<\/td><td>PC-ADM1 172.18.10.1<\/td><td>PC-ADM2 172.18.10.2<\/td><\/tr>
<tr><td>20 Production<\/td><td>172.18.20.0/24<\/td><td>172.18.20.254 (G0/0.20)<\/td><td>PC-PROD1 172.18.20.1<\/td><td>PC-PROD2 172.18.20.2<\/td><\/tr>
<tr><td>30 Commercial<\/td><td>172.18.30.0/24<\/td><td>172.18.30.254 (G0/0.30)<\/td><td>PC-COM1 172.18.30.1<\/td><td>PC-COM2 172.18.30.2<\/td><\/tr><\/table>
<p>Masque partout : 255.255.255.0. Règle choisie ici : 3<sup>e<\/sup> octet = numéro du VLAN, routeur en .254 (comme dans ton cours).<\/p>`,
  criteres:['Un sous-réseau différent par VLAN, sans chevauchement entre eux.','Le même masque pour tous les postes d’un VLAN (ici le même partout, comme le recommande ton cours).','La passerelle de chaque PC appartient au même réseau que lui, et c’est l’adresse de la sous-interface du routeur de ce VLAN.','Aucune adresse en double, ni adresse réseau, ni adresse de broadcast donnée à un équipement.','Une règle cohérente (par exemple 3e octet = n° de VLAN), appliquée partout.'],
  test:`Relis ton tableau avec les critères de la solution. Pour chaque PC, vérifie : (adresse du PC) ET (masque) = adresse réseau de son VLAN, et la passerelle donne le même résultat.`},

 {id:'cab', titre:'Placement des équipements et câblage', min:10,
  notion:'Câblage Packet Tracer : types de câbles et ports (fiche Câblage réseau)',
  obj:'Construire la topologie dans Packet Tracer avec les bons câbles sur les bons ports.',
  consigne:`<p>Place un routeur <strong>1941<\/strong>, un switch <strong>2960-24TT<\/strong> et six PC. Nomme les équipements comme sur le schéma (nom affiché et nom d’hôte plus tard). Câble chaque PC sur le port indiqué, et le port <strong>G0/1<\/strong> du switch sur le port <strong>G0/0<\/strong> du routeur.<\/p>`,
  ind:[
   `PC → switch et switch → routeur relient des équipements de types différents : quel type de câble cuivre ?`,
   `Évite « Automatically Choose Connection Type » (l’éclair) : il choisit les ports à ta place. Prends le câble toi-même, puis clique sur l’équipement et choisis le port dans la liste.`,
   `Câble : Copper <b>________<\/b>-<b>_______<\/b>. Côté PC : port <b>_____________<\/b>. Côté switch : <b>Fa0/__<\/b>. Lien vers le routeur : switch <b>G0/_<\/b> → routeur <b>G0/_<\/b>.`
  ],
  sol:[{h:'Dans Packet Tracer',c:[
   ['Câble « Copper Straight-Through »','Câble droit : il relie deux équipements différents (PC–switch, switch–routeur).'],
   ['PC FastEthernet0 → SW Fa0/1, Fa0/2, Fa0/11, Fa0/12, Fa0/21, Fa0/22','Chaque PC sur le port prévu dans le plan (2 ports par service).'],
   ['SW GigabitEthernet0/1 → R GigabitEthernet0/0','Ce lien deviendra le trunk vers le routeur.'],
   ['Config > Display Name : R-VASSEUR, SW-VASSEUR, PC-ADM1…','Le nom affiché sur le schéma (le hostname se règle plus tard en CLI).']]}],
  test:`Survole chaque câble : les ports affichés correspondent au schéma. Côté PC–switch, les voyants passent au vert (après quelques secondes d’orange). Côté routeur, le voyant reste <strong>rouge<\/strong> : normal, les interfaces d’un routeur sont éteintes par défaut.`},

 {id:'swbase', titre:'Configuration de base du switch', min:20,
  bonus:'La bannière (banner motd) n’est pas dans tes cours : partie bonus.',
  notion:'Configuration de base Cisco : hostname, enable secret, console, sauvegarde (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Sécuriser l’accès au switch, le nommer et sauvegarder sa configuration.',
  consigne:`<p>Sur le switch : nom d’hôte <code>SW-VASSEUR<\/code> ; mot de passe chiffré du mode privilégié <code>class<\/code> ; mot de passe <code>cisco<\/code> sur la console, demandé à la connexion ; plus de recherche DNS sur les fautes de frappe ; mots de passe chiffrés dans la configuration ; une bannière d’avertissement (<em>bonus<\/em>) ; configuration sauvegardée.<\/p>`,
  ind:[
   `Pense à l’ordre : d’abord le mode privilégié, puis le mode de configuration globale ; la console a son propre sous-mode (line).`,
   `Les mêmes commandes que dans ton bloc « Configuration de base d’un routeur Cisco », sans la partie interfaces. La bannière se tape en configuration globale, entre deux caractères délimiteurs identiques.`,
   `<code>hostname ________<\/code> · <code>enable ______ class<\/code> · <code>line ________ 0<\/code> → <code>password cisco<\/code> + <code>_____<\/code> · <code>no ip ______-lookup<\/code> · <code>service __________-encryption<\/code> · <code>banner ____ #texte#<\/code> · <code>copy ___________ ___________<\/code>`
  ],
  sol:[{h:'Sur SW-VASSEUR',c:[
   ['enable','Passe en mode privilégié (Switch#).'],
   ['configure terminal','Passe en configuration globale (Switch(config)#).'],
   ['hostname SW-VASSEUR','Nomme le switch ; l’invite devient SW-VASSEUR(config)#.'],
   ['enable secret class','Mot de passe du mode privilégié, haché dans la configuration.'],
   ['no ip domain-lookup','Évite l’attente « Translating… » après une faute de frappe.'],
   ['banner motd #Acces reserve au personnel autorise#','Bonus : message affiché à chaque connexion (# = délimiteur).'],
   ['line console 0','Entre dans la configuration de la ligne console.'],
   ['password cisco','Mot de passe de la console.'],
   ['login','Sans login, le mot de passe n’est jamais demandé.'],
   ['logging synchronous','Confort : les messages système ne coupent plus ta saisie.'],
   ['exit','Revient en configuration globale.'],
   ['service password-encryption','Chiffre le mot de passe console (type 7) dans la configuration.'],
   ['end','Revient en mode privilégié.'],
   ['copy running-config startup-config','Sauvegarde la configuration en NVRAM (Entrée pour confirmer le nom).']]}],
  test:`Tape <code>exit<\/code> jusqu’à quitter la console, puis appuie sur Entrée : la bannière s’affiche et le mot de passe <code>cisco<\/code> est demandé. Puis <code>enable<\/code> demande <code>class<\/code>. Dans <code>show running-config<\/code> : <code>enable secret 5 …<\/code> et <code>password 7 …<\/code> (plus rien en clair).`},

 {id:'vlan', titre:'Création des VLAN et ports en mode access', min:20,
  notion:'VLAN : créer, nommer, affecter un port access (fiche VLAN, partie 2 § 2)',
  obj:'Créer les trois VLAN et placer chaque port de PC dans le bon VLAN.',
  consigne:`<p>Crée les VLAN 10 <code>ADMINISTRATION<\/code>, 20 <code>PRODUCTION<\/code> et 30 <code>COMMERCIAL<\/code>. Configure les six ports des PC en mode access, chacun dans le VLAN de son service (voir le schéma). Sauvegarde.<\/p>`,
  ind:[
   `Deux actions distinctes : créer le VLAN (et le nommer), puis dire à chaque port qu’il est un port access et à quel VLAN il appartient.`,
   `La création se fait en configuration globale (sous-mode config-vlan). L’affectation se fait port par port, en configuration d’interface. Vérifie avec la commande qui liste les VLAN et leurs ports.`,
   `<code>vlan __<\/code> → <code>name ______________<\/code> → <code>exit<\/code> · <code>interface fa0/__<\/code> → <code>switchport mode ______<\/code> → <code>switchport ______ vlan __<\/code>`
  ],
  sol:[{h:'Sur SW-VASSEUR (configure terminal)',c:[
   ['vlan 10','Crée le VLAN 10 (invite config-vlan).'],
   ['name ADMINISTRATION','Lui donne son nom.'],
   ['vlan 20','Crée le VLAN 20.'],
   ['name PRODUCTION',''],
   ['vlan 30','Crée le VLAN 30.'],
   ['name COMMERCIAL',''],
   ['exit','Revient en configuration globale.'],
   ['interface fa0/1','Port de PC-ADM1.'],
   ['switchport mode access','Le port appartient à un seul VLAN.'],
   ['switchport access vlan 10','Le port est placé dans le VLAN 10.'],
   ['interface fa0/2','Même chose pour PC-ADM2 (VLAN 10).'],
   ['switchport mode access',''],
   ['switchport access vlan 10',''],
   ['interface fa0/11 … fa0/12','Mêmes 2 commandes avec « switchport access vlan 20 ».'],
   ['interface fa0/21 … fa0/22','Mêmes 2 commandes avec « switchport access vlan 30 ».'],
   ['end','Revient en mode privilégié.'],
   ['copy running-config startup-config','Sauvegarde.'],
   ['interface range fa0/11 - 12','Bonus (hors cours) : configure plusieurs ports d’un coup.']]}],
  test:`<code>show vlan brief<\/code> : ADMINISTRATION avec Fa0/1, Fa0/2 ; PRODUCTION avec Fa0/11, Fa0/12 ; COMMERCIAL avec Fa0/21, Fa0/22. Ces six ports ne doivent plus apparaître dans le VLAN 1 (default).`},

 {id:'pc', titre:'IP fixes des PC et tests dans chaque VLAN', min:10,
  notion:'Adressage des postes et passerelle par défaut (fiche VLAN § 6, Packet Tracer > IP Configuration)',
  obj:'Configurer les six PC et prouver que chaque VLAN fonctionne seul.',
  consigne:`<p>Donne à chaque PC l’adresse, le masque et la passerelle de ton plan d’adressage. Prouve que les deux PC d’un même VLAN se joignent, et note ce qui se passe entre deux VLAN différents.<\/p>`,
  ind:[
   `Le routeur n’est pas encore configuré : que devrait-il se passer entre deux VLAN à ce stade ?`,
   `Sur chaque PC : onglet Desktop, IP Configuration, mode Static. Puis Desktop, Command Prompt pour les tests.`,
   `IPv4 Address <b>172.18.__.__<\/b> · Subnet Mask <b>255.255.255.___<\/b> · Default Gateway <b>172.18.__.___<\/b> · test : <code>ping 172.18.__.__<\/code>`
  ],
  sol:[{h:'Sur chaque PC (Desktop > IP Configuration > Static)',c:[
   ['PC-ADM1 : 172.18.10.1 / 255.255.255.0 / passerelle 172.18.10.254','PC-ADM2 : 172.18.10.2, même masque et même passerelle.'],
   ['PC-PROD1 : 172.18.20.1 / 255.255.255.0 / passerelle 172.18.20.254','PC-PROD2 : 172.18.20.2.'],
   ['PC-COM1 : 172.18.30.1 / 255.255.255.0 / passerelle 172.18.30.254','PC-COM2 : 172.18.30.2.']]},
   {h:'Tests (Desktop > Command Prompt)',c:[
   ['ping 172.18.10.2  (depuis PC-ADM1)','Même VLAN : Reply. À refaire dans les VLAN 20 et 30.'],
   ['ping 172.18.20.1  (depuis PC-ADM1)','Autre VLAN : Request timed out. Normal : aucun routeur ne fait encore passer le trafic entre VLAN.']]}],
  test:`Dans chaque VLAN, un ping entre les deux PC répond (Reply). Entre deux VLAN, le ping échoue : c’est le résultat attendu à cette étape.`},

 {id:'rbase', titre:'Configuration de base du routeur et de ses interfaces', min:15,
  notion:'Configuration de base d’un routeur, no shutdown, show ip interface brief',
  obj:'Sécuriser le routeur et activer son interface vers le switch.',
  consigne:`<p>Sur le routeur : nom d’hôte <code>R-VASSEUR<\/code>, mot de passe enable chiffré <code>class<\/code>, mot de passe console <code>cisco<\/code> demandé à la connexion, pas de recherche DNS, mots de passe chiffrés. Active l’interface <code>G0/0<\/code> reliée au switch (elle ne porte pas d’adresse IP : les adresses iront sur les sous-interfaces à l’étape suivante). Sauvegarde.<\/p>`,
  ind:[
   `Le voyant rouge de l’étape 2 te dit déjà ce qu’il manque sur G0/0.`,
   `Reprends ton bloc de configuration de base du routeur. Pour l’interface : mode configuration d’interface, puis la commande qui l’allume.`,
   `<code>hostname _________<\/code> · <code>enable secret _____<\/code> · <code>line console 0<\/code> → <code>password _____<\/code> + <code>login<\/code> · <code>interface g0/_<\/code> → <code>no ________<\/code> · <code>copy run start<\/code>`
  ],
  sol:[{h:'Sur R-VASSEUR',c:[
   ['enable',''],
   ['configure terminal',''],
   ['hostname R-VASSEUR','Nomme le routeur.'],
   ['enable secret class','Mot de passe privilégié haché.'],
   ['no ip domain-lookup','Pas de recherche DNS sur une faute de frappe.'],
   ['line console 0',''],
   ['password cisco',''],
   ['login','Active la demande du mot de passe.'],
   ['exit',''],
   ['service password-encryption','Chiffre les mots de passe en clair.'],
   ['interface g0/0','Interface reliée au switch.'],
   ['no shutdown','Les interfaces d’un routeur sont éteintes par défaut.'],
   ['end',''],
   ['copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show ip interface brief<\/code> : G0/0 en <strong>up / up<\/strong> (adresse « unassigned », c’est normal ici). Le voyant du lien switch–routeur passe au vert.`},

 {id:'intervlan', titre:'Communication entre VLAN (router-on-a-stick)', min:20,
  notion:'Routage inter-VLAN : trunk + sous-interfaces 802.1Q (fiche VLAN, partie 2 § 3 et § 4)',
  obj:'Faire communiquer les trois VLAN en passant par le routeur.',
  consigne:`<p>Le lien switch–routeur doit transporter les trois VLAN. Configure-le côté switch, puis crée côté routeur ce qu’il faut pour que le routeur ait une adresse (la passerelle) dans chaque VLAN. Sauvegarde les deux équipements.<\/p>`,
  ind:[
   `Un seul câble, trois VLAN : quel type de port transporte plusieurs VLAN ? Et sur le routeur, comment avoir trois adresses sur une seule interface physique ?`,
   `Côté switch : mode trunk sur G0/1. Côté routeur : une sous-interface par VLAN (G0/0.10, .20, .30) avec l’encapsulation 802.1Q et l’adresse de passerelle du plan.`,
   `Switch : <code>interface g0/1<\/code> → <code>switchport mode _____<\/code>. Routeur : <code>interface g0/0.__<\/code> → <code>encapsulation ______ __<\/code> → <code>ip address 172.18.__.___ 255.255.255.0<\/code>`
  ],
  sol:[{h:'Sur SW-VASSEUR (configure terminal)',c:[
   ['interface g0/1','Port relié au routeur.'],
   ['switchport mode trunk','Le lien transporte tous les VLAN, avec l’étiquette 802.1Q.'],
   ['end',''],['copy running-config startup-config','']]},
   {h:'Sur R-VASSEUR (configure terminal)',c:[
   ['interface g0/0.10','Crée la sous-interface du VLAN 10 (invite config-subif).'],
   ['encapsulation dot1Q 10','Elle traite les trames étiquetées VLAN 10.'],
   ['ip address 172.18.10.254 255.255.255.0','Passerelle du VLAN 10.'],
   ['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 172.18.20.254 255.255.255.0','Passerelle du VLAN 20.'],
   ['interface g0/0.30',''],['encapsulation dot1Q 30',''],['ip address 172.18.30.254 255.255.255.0','Passerelle du VLAN 30.'],
   ['end',''],['copy running-config startup-config','']]}],
  test:`Depuis PC-ADM1 : <code>ping 172.18.10.254<\/code> (sa passerelle), puis <code>ping 172.18.20.1<\/code> et <code>ping 172.18.30.1<\/code> : Reply. Le premier paquet peut se perdre (le temps de la résolution ARP), relance si besoin.`},

 {id:'hsrp', titre:'HSRP guidé : une passerelle de secours', min:35,
  notion:'HSRP : passerelle virtuelle partagée, priorité, preempt (ton TP 2.4.3.4 HSRP et GLBP)',
  obj:'Ajouter un second routeur qui reprend la passerelle si R-VASSEUR tombe.',
  guide:{
   role:`<p>Un PC ne connaît qu’<strong>une seule passerelle<\/strong>. Si R-VASSEUR tombe, tous les postes perdent l’accès aux autres services, même si un autre routeur est branché sur le switch. HSRP fait partager à deux routeurs une <strong>adresse IP virtuelle<\/strong> (et une adresse MAC virtuelle) : le routeur <em>actif<\/em> répond à sa place, l’autre reste en <em>secours<\/em> et prend le relais s’il n’entend plus le premier.<\/p>
<p>Exemple : l’Imprimerie Vasseur ajoute un routeur <strong>R-SECOURS<\/strong>. Les PC de l’Administration gardent la passerelle <code>172.18.10.254<\/code>, qui devient virtuelle : R-VASSEUR prend l’adresse réelle .252 et R-SECOURS la .253. Les PC n’ont rien à changer.<\/p>`,
   demarche:[
    {h:'Préparation dans Packet Tracer',c:[
     ['Ajouter un routeur 1941, Display Name : R-SECOURS','Le routeur de secours.'],
     ['Câble droit : R-SECOURS G0/0 → SW-VASSEUR Fa0/10','Il sera dans le VLAN 10.'],
     ['Câble droit : R-SECOURS G0/1 → SW-VASSEUR Fa0/20','Servira pour le VLAN 20, dans « À toi de jouer ».']]},
    {h:'Sur SW-VASSEUR (configure terminal)',c:[
     ['interface fa0/10','Port de R-SECOURS côté VLAN 10.'],
     ['switchport mode access',''],
     ['switchport access vlan 10','R-SECOURS G0/0 est dans le LAN Administration.'],
     ['interface fa0/20','Port de R-SECOURS côté VLAN 20.'],
     ['switchport mode access',''],
     ['switchport access vlan 20',''],
     ['end',''],['copy running-config startup-config','']]},
    {h:'Sur R-VASSEUR d’abord (configure terminal)',c:[
     ['interface g0/0.10','Sous-interface du VLAN 10.'],
     ['ip address 172.18.10.252 255.255.255.0','Nouvelle adresse réelle : .254 est libérée pour devenir l’adresse virtuelle. Les PC perdent leur passerelle quelques secondes : normal.'],
     ['standby 1 ip 172.18.10.254','Crée le groupe HSRP 1 avec l’adresse virtuelle = la passerelle des PC.'],
     ['standby 1 priority 150','Priorité plus haute que 100 (la valeur par défaut) : R-VASSEUR sera le routeur actif.'],
     ['standby 1 preempt','S’il tombe puis revient, il reprend le rôle actif (sinon il resterait en secours).'],
     ['end',''],['copy running-config startup-config','']]},
    {h:'Puis sur R-SECOURS',c:[
     ['enable',''],['configure terminal',''],
     ['hostname R-SECOURS',''],
     ['interface g0/0','Interface reliée à Fa0/10 (VLAN 10). Pas de sous-interface : le port du switch est en access.'],
     ['ip address 172.18.10.253 255.255.255.0','Son adresse réelle dans le VLAN 10.'],
     ['standby 1 ip 172.18.10.254','Même groupe (1) et même adresse virtuelle que R-VASSEUR.'],
     ['no shutdown','Priorité laissée à 100 : il sera le routeur de secours.'],
     ['end',''],['copy running-config startup-config','']]}],
   verif:[
    ['show standby brief  (R-VASSEUR)','Ligne Gi0/0.10, Grp 1, Pri 150, P (= preempt), State Active, Standby 172.18.10.253, Virtual IP 172.18.10.254.'],
    ['show standby brief  (R-SECOURS)','Ligne Gi0/0, Grp 1, Pri 100, State Standby, Active 172.18.10.252.'],
    ['PC-ADM1 : ping -t 172.18.10.254','Les réponses défilent (Ctrl+C pour arrêter, plus tard).'],
    ['Pendant le ping : R-VASSEUR → interface g0/0 → shutdown','2 ou 3 « Request timed out » (le temps que R-SECOURS ne reçoive plus les hellos), puis les réponses reprennent : R-SECOURS est devenu Active (vérifie avec show standby brief).'],
    ['R-VASSEUR → interface g0/0 → no shutdown','Grâce à preempt (150 > 100), R-VASSEUR redevient Active quelques secondes plus tard.']],
   doc:`Notion vue dans ton TP 2.4.3.4 (HSRP et GLBP), pas dans les cours du dépôt. Commandes vérifiées dans la documentation Cisco officielle : guide « Configuring HSRP » (<code>standby … ip<\/code>, <code>standby … priority<\/code>, <code>standby … preempt<\/code>, priorité par défaut 100) et référence des commandes IP Application Services (<code>show standby brief<\/code>, colonne P = preempt). <a href="https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ntw-servs/b-network-services/m_fhp-hsrp-0.html" target="_blank" rel="noopener">Guide HSRP<\/a> · <a href="https://www.cisco.com/c/en/us/td/docs/ios/ipapp/command/reference/iap_s4.html" target="_blank" rel="noopener">show standby<\/a>`},
  consigne:`<p>Fais la même chose seul pour le <strong>VLAN 20<\/strong> (Production) : la passerelle <code>172.18.20.254<\/code> devient virtuelle, dans le groupe HSRP <strong>2<\/strong>. R-VASSEUR (adresse réelle .252) est le routeur actif, et reprend la main à son retour. R-SECOURS (interface G0/1, adresse .253) est le secours. Refais ensuite le test de bascule depuis PC-PROD1.<\/p>`,
  ind:[
   `Même démarche que pour le VLAN 10 : d’abord libérer l’adresse .254 sur R-VASSEUR, puis les trois réglages HSRP ; R-SECOURS a une adresse réelle et la même adresse virtuelle.`,
   `Sur R-VASSEUR, tout se passe sur la sous-interface G0/0.20. Sur R-SECOURS, sur G0/1 (reliée à Fa0/20, déjà dans le VLAN 20), sans oublier de l’allumer. Un numéro de groupe HSRP différent par VLAN.`,
   `R-VASSEUR : <code>interface g0/0.__<\/code> → <code>ip address 172.18.20.___ 255.255.255.0<\/code> → <code>standby _ ip 172.18.20.___<\/code> → <code>standby _ priority ___<\/code> → <code>standby _ _______<\/code> · R-SECOURS : <code>interface g0/_<\/code> → <code>ip address 172.18.20.___ 255.255.255.0<\/code> → <code>standby _ ip 172.18.20.___<\/code> → <code>no ________<\/code>`
  ],
  sol:[{h:'Sur R-VASSEUR',c:[
   ['interface g0/0.20','Sous-interface du VLAN 20.'],
   ['ip address 172.18.20.252 255.255.255.0','Libère .254.'],
   ['standby 2 ip 172.18.20.254','Groupe 2, adresse virtuelle = passerelle des PC du VLAN 20.'],
   ['standby 2 priority 150','Actif.'],
   ['standby 2 preempt','Reprend la main à son retour.'],
   ['end · copy running-config startup-config','']]},
   {h:'Sur R-SECOURS',c:[
   ['interface g0/1','Reliée à Fa0/20 (VLAN 20).'],
   ['ip address 172.18.20.253 255.255.255.0',''],
   ['standby 2 ip 172.18.20.254','Même groupe, même adresse virtuelle.'],
   ['no shutdown','Priorité par défaut 100 : secours.'],
   ['end · copy running-config startup-config','']]}],
  test:`<code>show standby brief<\/code> : deux lignes sur chaque routeur (groupes 1 et 2), R-VASSEUR <strong>Active<\/strong> pour les deux. Depuis PC-PROD1, <code>ping -t 172.18.20.254<\/code> puis <code>shutdown<\/code> sur G0/0 de R-VASSEUR : quelques pertes, puis les réponses reprennent. Bonus : pendant la panne, PC-ADM1 joint toujours PC-PROD1, en passant par R-SECOURS. Termine par <code>no shutdown<\/code> sur R-VASSEUR.`},

 {id:'verif', titre:'Vérifications et recette', min:10,
  bonus:'show interfaces trunk n’est pas dans tes cours : bonus.',
  notion:'Commandes de vérification : show vlan brief, show ip interface brief, show running-config',
  obj:'Prouver, commande par commande, que toute l’installation est conforme.',
  consigne:`<p>Comme devant le jury : montre avec les commandes de vérification que (1) les ports sont dans les bons VLAN, (2) les interfaces du routeur sont actives avec les bonnes adresses, (3) la configuration est sauvegardée, (4) tous les PC se joignent.<\/p>`,
  ind:[
   `Quatre preuves, donc au moins quatre commandes : une par équipement et par sujet, plus les pings.`,
   `Côté switch : la liste des VLAN. Côté routeur : le résumé des interfaces. Sur les deux : la configuration en cours. Puis un ping de chaque PC vers un PC de chaque autre VLAN.`,
   `<code>show vlan _____<\/code> · <code>show ip interface _____<\/code> · <code>show ___________<\/code> · <code>ping 172.18.__.__<\/code>`
  ],
  sol:[{h:'Commandes de vérification',c:[
   ['show vlan brief  (switch)','Les 6 ports dans les bons VLAN ; G0/1 n’y figure pas (c’est un trunk).'],
   ['show ip interface brief  (routeur)','G0/0, G0/0.10, G0/0.20, G0/0.30 en up/up avec les bonnes adresses.'],
   ['show running-config  (les deux)','Hostname, enable secret, sous-interfaces, trunk : tout est présent.'],
   ['show startup-config','Identique à la running-config : la sauvegarde est faite.'],
   ['ping depuis chaque PC vers un PC de chaque autre VLAN','Tout répond : la communication entre VLAN fonctionne.'],
   ['show interfaces trunk  (switch)','Bonus : G0/1 en mode trunk, VLAN autorisés 1-4094.']]}],
  test:`Tu as vu, dans l’ordre : les bons VLAN dans <code>show vlan brief<\/code>, 4 lignes up/up dans <code>show ip interface brief<\/code>, une startup-config identique, et 100 % de pings réussis entre VLAN.`},

 {id:'p1', titre:'Dépannage 1 : un port dans le mauvais VLAN', min:8, panne:true,
  notion:'Diagnostic VLAN : show vlan brief, switchport access vlan',
  obj:'Retrouver et corriger un port placé dans le mauvais VLAN, en partant du symptôme.',
  pannes:[
   {inj:'Sur SW-VASSEUR : <code>interface fa0/22<\/code> puis <code>switchport access vlan 20<\/code> (PC-COM2 passe dans le VLAN Production).', fix:[['interface fa0/22','Port de PC-COM2.'],['switchport access vlan 30','Le remet dans le VLAN Commercial.']]},
   {inj:'Sur SW-VASSEUR : <code>interface fa0/2<\/code> puis <code>switchport access vlan 30<\/code> (PC-ADM2 passe dans le VLAN Commercial).', fix:[['interface fa0/2','Port de PC-ADM2.'],['switchport access vlan 10','Le remet dans le VLAN Administration.']]},
   {inj:'Sur SW-VASSEUR : <code>interface fa0/11<\/code> puis <code>switchport access vlan 10<\/code> (PC-PROD1 passe dans le VLAN Administration).', fix:[['interface fa0/11','Port de PC-PROD1.'],['switchport access vlan 20','Le remet dans le VLAN Production.']]}],
  consigne:`<p>Ouvre « Panne à introduire », applique-la, puis referme-la. Ensuite, joue le technicien : un utilisateur appelle, « mon PC ne joint plus personne, même pas son collègue d’à côté ». Trouve le poste touché par des pings, puis la cause avec les commandes de diagnostic, et corrige.<\/p>`,
  ind:[
   `Son adresse IP est restée la même : si ce poste ne joint ni sa passerelle ni son voisin du même service, le problème est entre le PC et le reste de son VLAN.`,
   `Vérifie d’abord le PC (ipconfig), puis le switch : quelle commande montre dans quel VLAN est chaque port ?`,
   `<code>show vlan _____<\/code> → repère le port dans la mauvaise ligne → <code>interface fa0/__<\/code> → <code>switchport access vlan __<\/code>`
  ],
  solIntro:'Méthode : ipconfig sur le PC (adresse correcte) → show vlan brief sur le switch → le port apparaît dans un autre VLAN → correction.',
  test:`<code>show vlan brief<\/code> montre à nouveau le port dans le VLAN de son service, et le PC touché joint sa passerelle et son voisin.`},

 {id:'p2', titre:'Dépannage 2 : une interface éteinte', min:8, panne:true, skip:'dépannage 2',
  notion:'Diagnostic d’interface : administratively down, no shutdown',
  obj:'Retrouver et rallumer une interface désactivée.',
  pannes:[
   {inj:'Sur R-VASSEUR : <code>interface g0/0<\/code> puis <code>shutdown<\/code>.', fix:[['interface g0/0','Interface physique vers le switch.'],['no shutdown','La rallume : les 3 sous-interfaces repassent up.']], sympt:'Plus aucun ping entre VLAN ; dans un même VLAN, tout marche.'},
   {inj:'Sur SW-VASSEUR : <code>interface fa0/12<\/code> puis <code>shutdown<\/code>.', fix:[['interface fa0/12','Port de PC-PROD2.'],['no shutdown','Le rallume.']]},
   {inj:'Sur SW-VASSEUR : <code>interface g0/1<\/code> puis <code>shutdown<\/code>.', fix:[['interface g0/1','Trunk vers le routeur.'],['no shutdown','Le rallume.']]}],
  consigne:`<p>Introduis la panne, referme le cadre, puis diagnostique en partant des symptômes : teste d’abord dans un même VLAN, puis entre VLAN, pour savoir quelle partie du réseau est touchée.<\/p>`,
  ind:[
   `Regarde les voyants sur le schéma : un lien rouge est un bon indice. Et compare : qu’est-ce qui marche encore, qu’est-ce qui ne marche plus ?`,
   `Sur le routeur et sur le switch, la commande qui résume l’état de chaque interface. Cherche un état particulier dans la colonne Status.`,
   `<code>show ip interface brief<\/code> → cherche « ______________ down » → <code>interface ____<\/code> → <code>no ________<\/code>`
  ],
  solIntro:'Méthode : pings pour délimiter la zone → show ip interface brief → une ligne en « administratively down » = commande shutdown → no shutdown.',
  test:`La ligne de l’interface repasse en <strong>up / up<\/strong> dans <code>show ip interface brief<\/code>, et tous les pings répondent à nouveau.`},

 {id:'p3', titre:'Dépannage 3 : mauvaise passerelle sur un PC', min:9, panne:true, skip:'dépannage 3',
  notion:'Passerelle par défaut d’un poste : dans le réseau du poste, = sous-interface du routeur',
  obj:'Trouver le poste qui a une mauvaise passerelle et la corriger.',
  pannes:[
   {inj:'Sur PC-ADM2 : passerelle <code>172.18.20.254<\/code> au lieu de 172.18.10.254.', fix:[['PC-ADM2 > Desktop > IP Configuration','Default Gateway : 172.18.10.254.']]},
   {inj:'Sur PC-PROD1 : passerelle <code>172.18.20.1<\/code> (l’adresse de son propre PC… ou d’un collègue).', fix:[['PC-PROD1 > Desktop > IP Configuration','Default Gateway : 172.18.20.254.']]},
   {inj:'Sur PC-COM2 : passerelle <code>172.18.30.25<\/code> (faute de frappe).', fix:[['PC-COM2 > Desktop > IP Configuration','Default Gateway : 172.18.30.254.']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Un utilisateur se plaint : « je vois mes collègues de service, mais pas ceux des autres services ». Les autres postes de son service n’ont aucun problème. Trouve et corrige.<\/p>`,
  ind:[
   `Un seul poste est touché et son VLAN fonctionne : le switch et le routeur sont innocents. Le problème est sur le poste.`,
   `Sur le PC, la commande qui affiche sa configuration IP. Compare chaque valeur avec le plan d’adressage.`,
   `<code>ipconfig<\/code> → ligne « Default Gateway » : elle doit valoir 172.18.__.___ (la sous-interface G0/0.__ du routeur)`
  ],
  solIntro:'Méthode : ping vers son voisin (OK) et vers un autre VLAN (échec) → ipconfig → passerelle différente de l’adresse du routeur dans ce VLAN → correction dans IP Configuration.',
  test:`<code>ipconfig<\/code> affiche la bonne passerelle, et le poste joint un PC de chaque autre VLAN.`}
 ],
 pauses:['pc','hsrp'],
 memo:[
  {h:'Base (switch et routeur)',c:[['enable / configure terminal','Mode privilégié / configuration globale.'],['hostname NOM','Nom d’hôte.'],['enable secret MDP','Mot de passe privilégié haché.'],['line console 0 · password MDP · login','Mot de passe console demandé.'],['no ip domain-lookup','Pas de recherche DNS.'],['service password-encryption','Chiffre les mots de passe en clair.'],['banner motd #texte#','Bonus : bannière.'],['copy running-config startup-config','Sauvegarde (wr).']]},
  {h:'VLAN (switch 2960)',c:[['vlan 10 · name NOM','Crée et nomme un VLAN.'],['interface fa0/1 · switchport mode access · switchport access vlan 10','Port access dans un VLAN.'],['interface g0/1 · switchport mode trunk','Port trunk (plusieurs VLAN).']]},
  {h:'Routeur (router-on-a-stick)',c:[['interface g0/0 · no shutdown','Allume l’interface physique (obligatoire).'],['interface g0/0.10 · encapsulation dot1Q 10 · ip address A.B.C.D masque','Une sous-interface par VLAN = passerelle du VLAN.']]},
  {h:'HSRP (guidé)',c:[['standby 1 ip IP_VIRTUELLE','Sur l’interface LAN des 2 routeurs ; les PC prennent l’IP virtuelle comme passerelle.'],['standby 1 priority 150 · standby 1 preempt','Sur le routeur principal (100 par défaut).'],['show standby brief','Active / Standby, IP virtuelle.']]},
  {h:'Vérifier et dépanner',c:[['show vlan brief','Ports par VLAN → port dans le mauvais VLAN.'],['show ip interface brief','État et IP → « administratively down » = no shutdown.'],['show running-config / show startup-config','Configuration en cours / sauvegardée.'],['ipconfig (PC)','IP, masque, passerelle du poste.'],['ping','Teste d’abord dans le VLAN, puis entre VLAN.']]}
 ]
},

/* =====================================================================
   SÉANCE 2 : 3 sites, routage, DHCP
   ===================================================================== */
{
 id:'s2', court:'Séance 2 · dimanche', titre:'Séance 2 : 3 sites, routage et DHCP', jour:'Dimanche 13 décembre', debut:'09:00',
 contexte:`<p><strong>Transports Morel<\/strong> (entreprise fictive) a trois sites : le <strong>Siège<\/strong> (100 postes prévus), l’<strong>Entrepôt<\/strong> (50 postes) et l’<strong>Agence<\/strong> (20 postes). Chaque site a un routeur Cisco 1941 et un switch 2960. Le routeur du Siège est relié aux deux autres par des liaisons série. Un serveur DNS est installé au Siège, et chaque site a un serveur pour le DHCP.<\/p>
<p>Adresses disponibles : le seul bloc <code>192.168.40.0/24<\/code>, pour les 3 LAN et les 2 liaisons. Mot de passe enable : <code>class<\/code>.<\/p>`,
 topo:`   PC-S1  PC-S2  SRV-DNS          PC-E1  PC-E2  SRV-E
       \\   |   /                    \\   /
       [SW-SIEGE]                   [SW-ENTREPOT]
           | G0/0                        | G0/0
       [R-SIEGE] S0/0/0 ========= S0/0/0 [R-ENTREPOT]
           | S0/0/1
           |
           | S0/0/0
       [R-AGENCE] G0/0 --- [SW-AGENCE] --- PC-A1  PC-A2  SRV-A

  Étape 13 (NAT) : R-SIEGE G0/1 --- G0/0 [R-FAI]  Loopback0 = « Internet »`,
 steps:[
 {id:'decoup', titre:'Découpage d’adresses et plan d’adressage', min:20, type:'plan',
  notion:'VLSM : sous-réseaux de tailles différentes, liaisons point à point en /30 (TP Initiation réseau 2)',
  obj:'Découper 192.168.40.0/24 en 3 LAN et 2 liaisons, sans gaspiller ni chevaucher.',
  consigne:`<p>À partir de <code>192.168.40.0/24<\/code>, découpe des sous-réseaux pour : le LAN du Siège (100 hôtes), le LAN de l’Entrepôt (50 hôtes), le LAN de l’Agence (20 hôtes), la liaison Siège–Entrepôt et la liaison Siège–Agence (au moins une en /30).<\/p><p>Pour chacun : adresse réseau, masque (/xx et décimal), première et dernière adresse utilisable, broadcast. Puis attribue les adresses des interfaces des routeurs et celle du serveur DNS.<\/p>`,
  ind:[
   `Pour chaque besoin, cherche la plus petite puissance de 2 telle que 2<sup>h<\/sup> − 2 ≥ nombre d’hôtes. Une liaison entre deux routeurs compte pour 2 hôtes.`,
   `Méthode VLSM : classe les besoins du plus grand au plus petit, et place-les l’un après l’autre à partir de 192.168.40.0. Chaque réseau commence juste après le broadcast du précédent.`,
   `100 hôtes → /<b>__<\/b> (<b>___<\/b> adresses) · 50 → /<b>__<\/b> · 20 → /<b>__<\/b> · liaison → /<b>__<\/b> (4 adresses). Siège : 192.168.40.0/__ → broadcast 192.168.40.___ ; Entrepôt commence à 192.168.40.___`
  ],
  exemple:`<table class="ecf-t"><tr><th>Réseau<\/th><th>Adresse / masque<\/th><th>Utilisables<\/th><th>Broadcast<\/th><th>Attribution<\/th><\/tr>
<tr><td>LAN Siège (100)<\/td><td>192.168.40.0/25 · 255.255.255.128<\/td><td>.1 à .126<\/td><td>.127<\/td><td>R-SIEGE G0/0 = .126 · SRV-DNS = .10<\/td><\/tr>
<tr><td>LAN Entrepôt (50)<\/td><td>192.168.40.128/26 · 255.255.255.192<\/td><td>.129 à .190<\/td><td>.191<\/td><td>R-ENTREPOT G0/0 = .190 · SRV-E = .130<\/td><\/tr>
<tr><td>LAN Agence (20)<\/td><td>192.168.40.192/27 · 255.255.255.224<\/td><td>.193 à .222<\/td><td>.223<\/td><td>R-AGENCE G0/0 = .222 · SRV-A = .194<\/td><\/tr>
<tr><td>Siège–Entrepôt<\/td><td>192.168.40.224/30 · 255.255.255.252<\/td><td>.225 à .226<\/td><td>.227<\/td><td>R-SIEGE S0/0/0 = .225 · R-ENTREPOT S0/0/0 = .226<\/td><\/tr>
<tr><td>Siège–Agence<\/td><td>192.168.40.228/30 · 255.255.255.252<\/td><td>.229 à .230<\/td><td>.231<\/td><td>R-SIEGE S0/0/1 = .229 · R-AGENCE S0/0/0 = .230<\/td><\/tr><\/table>
<p>Il reste 192.168.40.232 à .255 pour de futures liaisons. Passerelles : dernière adresse utilisable de chaque LAN.<\/p>`,
  criteres:['Chaque LAN a assez d’adresses : /25 (126) ≥ 100, /26 (62) ≥ 50, /27 (30) ≥ 20. Un masque plus grand marche aussi, mais gaspille.','Les liaisons point à point sont en /30 (2 adresses utilisables), au moins une.','Aucun chevauchement : chaque réseau commence sur un multiple de sa taille (0, 128, 192, 224, 228…) après la fin du précédent.','Tout tient dans 192.168.40.0/24.','Les deux extrémités d’une liaison sont dans le même /30, et chaque passerelle est dans le LAN de son site.','Ni adresse réseau ni broadcast attribuée à un équipement.'],
  test:`Pour chaque réseau, vérifie : adresse réseau = multiple de sa taille ; broadcast = réseau + taille − 1 ; le réseau suivant commence à broadcast + 1. Contrôle express dans l’onglet Sous-réseaux de l’appli si tu as un doute.`},

 {id:'topo', titre:'Construction de la topologie', min:15,
  notion:'Module série HWIC-2T, câbles série DCE/DTE, câble droit',
  obj:'Construire les 3 sites dans Packet Tracer avec les liaisons série.',
  consigne:`<p>Place 3 routeurs 1941, 3 switchs 2960, 2 PC et un serveur par site (SRV-DNS au Siège, SRV-E à l’Entrepôt, SRV-A à l’Agence). Ajoute ce qu’il faut aux routeurs pour avoir des ports série, puis câble les LAN et les deux liaisons série comme sur le schéma. Le Siège doit être côté <strong>DCE<\/strong> sur les deux liaisons. Donne une IP fixe au serveur (192.168.40.10/25, passerelle .126) et active son service DNS.<\/p>`,
  ind:[
   `Un 1941 n’a que deux ports Gigabit : il lui faut une carte pour les liaisons série. Et une liaison série a un côté qui fournit l’horloge.`,
   `Onglet Physical du routeur : éteins-le, glisse le module HWIC-2T dans un emplacement, rallume-le. Pour les liaisons, le câble « Serial DCE » : le premier routeur cliqué devient le côté DCE.`,
   `Module : <b>HWIC-__<\/b> (interrupteur sur <b>___<\/b> avant de l’insérer). Câble : Serial <b>___<\/b>, en commençant par <b>R-_____<\/b>. LAN : Copper <b>Straight-_______<\/b>. Serveur : Services > <b>___<\/b> > On.`
  ],
  sol:[{h:'Dans Packet Tracer',c:[
   ['R-SIEGE, R-ENTREPOT, R-AGENCE > Physical : éteindre, ajouter HWIC-2T, rallumer','Ajoute les ports Serial0/0/0 et Serial0/0/1.'],
   ['Câble Serial DCE : clic sur R-SIEGE S0/0/0 puis R-ENTREPOT S0/0/0','R-SIEGE est côté DCE (une horloge apparaît près du câble).'],
   ['Câble Serial DCE : clic sur R-SIEGE S0/0/1 puis R-AGENCE S0/0/0','R-SIEGE est côté DCE sur la 2e liaison.'],
   ['Copper Straight-Through : routeur G0/0 → switch G0/1 ; PC et serveur → switch Fa0/x','LAN de chaque site.'],
   ['SRV-DNS > Desktop > IP Configuration : 192.168.40.10 / 255.255.255.128 / passerelle 192.168.40.126','IP fixe du serveur.'],
   ['SRV-DNS > Services > DNS : On, ajouter un enregistrement A (ex. intranet → 192.168.40.10)','Le serveur répondra aux requêtes DNS.'],
   ['SRV-E > Desktop > IP Configuration : 192.168.40.130 / 255.255.255.192 / passerelle 192.168.40.190','IP fixe du serveur DHCP de l’Entrepôt.'],
   ['SRV-A > Desktop > IP Configuration : 192.168.40.194 / 255.255.255.224 / passerelle 192.168.40.222','IP fixe du serveur DHCP de l’Agence.']]}],
  test:`Survole un câble série : le côté R-SIEGE porte l’icône d’horloge (DCE). <code>show controllers s0/0/0<\/code> sur R-SIEGE indique « DCE ». Les PC et le serveur ont un lien vert vers leur switch.`},

 {id:'intf', titre:'Configuration des interfaces des routeurs', min:15,
  notion:'Interfaces Ethernet et série, clock rate côté DCE (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Donner leurs adresses aux interfaces et activer les liaisons.',
  consigne:`<p>Sur chaque routeur : nom d’hôte, adresse IP de l’interface LAN et des interfaces série selon ton plan, horloge sur les interfaces côté DCE, interfaces actives. Donne aussi une IP fixe provisoire au PC n°1 de chaque site (adresse libre de son LAN, avec la passerelle du site) pour pouvoir tester le routage.<\/p>`,
  ind:[
   `Trois choses par interface : l’adresse, l’activation et, seulement côté DCE, l’horloge.`,
   `Configuration d’interface, masque en décimal (pas en /xx). L’horloge se règle uniquement sur S0/0/0 et S0/0/1 de R-SIEGE.`,
   `<code>interface s0/0/_<\/code> → <code>ip address 192.168.40.___ 255.255.255.___<\/code> → <code>clock rate ______<\/code> → <code>no ________<\/code>`
  ],
  sol:[{h:'R-SIEGE',c:[
   ['hostname R-SIEGE',''],
   ['interface g0/0 · ip address 192.168.40.126 255.255.255.128 · no shutdown','Passerelle du LAN Siège.'],
   ['interface s0/0/0 · ip address 192.168.40.225 255.255.255.252','Liaison vers l’Entrepôt.'],
   ['clock rate 128000','Côté DCE seulement : fournit l’horloge de la liaison.'],
   ['no shutdown',''],
   ['interface s0/0/1 · ip address 192.168.40.229 255.255.255.252 · clock rate 128000 · no shutdown','Liaison vers l’Agence (DCE).']]},
   {h:'R-ENTREPOT',c:[
   ['hostname R-ENTREPOT',''],
   ['interface g0/0 · ip address 192.168.40.190 255.255.255.192 · no shutdown','Passerelle du LAN Entrepôt.'],
   ['interface s0/0/0 · ip address 192.168.40.226 255.255.255.252 · no shutdown','Côté DTE : pas de clock rate.']]},
   {h:'R-AGENCE',c:[
   ['hostname R-AGENCE',''],
   ['interface g0/0 · ip address 192.168.40.222 255.255.255.224 · no shutdown','Passerelle du LAN Agence.'],
   ['interface s0/0/0 · ip address 192.168.40.230 255.255.255.252 · no shutdown','Côté DTE.']]},
   {h:'PC de test (IP fixe provisoire)',c:[
   ['PC-S1 : 192.168.40.50 / 255.255.255.128 / passerelle 192.168.40.126',''],
   ['PC-E1 : 192.168.40.150 / 255.255.255.192 / passerelle 192.168.40.190',''],
   ['PC-A1 : 192.168.40.210 / 255.255.255.224 / passerelle 192.168.40.222','Ces PC passeront en DHCP à l’étape 8.']]},
   {h:'Sur chaque routeur, à la fin',c:[['copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show ip interface brief<\/code> sur chaque routeur : G0/0 et les interfaces série en <strong>up / up<\/strong>. Depuis R-SIEGE : <code>ping 192.168.40.226<\/code> et <code>ping 192.168.40.230<\/code> répondent (réseaux directement connectés).`},

 {id:'static', titre:'Routage statique', min:15,
  notion:'Routes statiques et route par défaut, lecture de show ip route (cours Les routeurs)',
  obj:'Rendre tous les LAN joignables avec des routes statiques.',
  consigne:`<p>Ajoute les routes nécessaires pour que chaque LAN joigne les deux autres. Le Siège connaît le détail des sites ; les deux autres routeurs n’ont qu’une seule sortie possible. Vérifie avec la table de routage et des pings entre PC de sites différents.<\/p>`,
  ind:[
   `Pour chaque routeur, liste les réseaux qu’il ne connaît pas (ceux qui n’ont pas de « C » dans sa table). Et n’oublie pas le chemin du retour.`,
   `R-SIEGE : une route statique par LAN distant, vers le routeur voisin. R-ENTREPOT et R-AGENCE : tout passe par le Siège, donc une seule route par défaut suffit.`,
   `<code>ip route 192.168.40.___ 255.255.255.___ 192.168.40.___<\/code> · route par défaut : <code>ip route _._._._ _._._._ 192.168.40.___<\/code>`
  ],
  sol:[{h:'R-SIEGE (configure terminal)',c:[
   ['ip route 192.168.40.128 255.255.255.192 192.168.40.226','LAN Entrepôt, via R-ENTREPOT.'],
   ['ip route 192.168.40.192 255.255.255.224 192.168.40.230','LAN Agence, via R-AGENCE.']]},
   {h:'R-ENTREPOT',c:[['ip route 0.0.0.0 0.0.0.0 192.168.40.225','Route par défaut : tout le reste part vers R-SIEGE.']]},
   {h:'R-AGENCE',c:[['ip route 0.0.0.0 0.0.0.0 192.168.40.229','Route par défaut vers R-SIEGE.']]},
   {h:'Variante acceptée',c:[['ip route 192.168.40.0 255.255.255.128 192.168.40.225 (etc.)','Des routes précises sur les sites marchent aussi, à condition d’y ajouter aussi la liaison distante (sinon certains pings depuis les routeurs n’ont pas de retour).']]}],
  test:`<code>show ip route<\/code> : sur R-SIEGE, deux lignes <code>S<\/code> ; sur les autres, une ligne <code>S*<\/code> (0.0.0.0/0). Depuis PC-E1 : <code>ping 192.168.40.210<\/code> (PC-A1) et <code>ping 192.168.40.50<\/code> (PC-S1) répondent.`},

 {id:'rip', titre:'Suppression des routes statiques, puis RIP v2', min:10,
  notion:'RIP v2 : router rip, version 2, network ; distance administrative (fiche Routage dynamique § 3 et § 7)',
  obj:'Remplacer le routage statique par RIP version 2.',
  consigne:`<p>Supprime toutes les routes statiques et vérifie qu’elles ont disparu. Configure ensuite RIP version 2 sur les trois routeurs, pour qu’ils s’échangent tous les réseaux. Empêche l’envoi de mises à jour RIP vers les LAN (facultatif, vu en cours).<\/p>`,
  ind:[
   `Pourquoi supprimer d’abord les statiques ? Pense à la distance administrative : statique 1, RIP 120.`,
   `Une route se supprime en retapant exactement la même commande précédée de « no ». Puis, sur chaque routeur : le mode de configuration RIP, la version, et les réseaux à annoncer.`,
   `<code>no ip route …<\/code> · <code>router ___<\/code> → <code>version _<\/code> → <code>network 192.168.40._<\/code> → <code>passive-interface g0/_<\/code>`
  ],
  sol:[{h:'Suppression des routes statiques',c:[
   ['R-SIEGE : no ip route 192.168.40.128 255.255.255.192 192.168.40.226','Retire la route vers l’Entrepôt.'],
   ['R-SIEGE : no ip route 192.168.40.192 255.255.255.224 192.168.40.230','Retire la route vers l’Agence.'],
   ['R-ENTREPOT et R-AGENCE : no ip route 0.0.0.0 0.0.0.0 192.168.40.22x','Retire chaque route par défaut (.225 ou .229).']]},
   {h:'Sur chacun des 3 routeurs',c:[
   ['router rip','Mode de configuration RIP (config-router).'],
   ['version 2','RIPv2 : envoie les masques (classless), donc gère le VLSM.'],
   ['network 192.168.40.0','RIP attend le réseau « par classe » : toutes tes interfaces sont dans 192.168.40.0, une seule ligne suffit (IOS convertit d’ailleurs 192.168.40.128 en 192.168.40.0).'],
   ['passive-interface g0/0','Facultatif (cours) : pas de mises à jour RIP envoyées vers le LAN.'],
   ['no auto-summary','Complément : désactive le résumé automatique (sans effet ici, tout est dans le même réseau de classe C).']]}],
  test:`Après la suppression, <code>show ip route<\/code> n’a plus de <code>S<\/code> et les pings entre sites échouent. Après RIP (attends ~30 s) : lignes <code>R … [120/1]<\/code> ou <code>[120/2]<\/code>, <code>show ip protocols<\/code> montre RIP version 2, et les pings entre PC de sites différents répondent.`},

 {id:'ospf', titre:'Remplacement de RIP v2 par OSPF', min:15,
  bonus:'Les commandes OSPF sont un complément Cisco de ta fiche (ton cours donne la notion, pas la syntaxe).',
  notion:'OSPF : router ospf, network + masque générique + area ; comparaison RIP/OSPF (fiche Routage dynamique § 6 et § 7)',
  obj:'Passer de RIP à OSPF et comparer les deux tables de routage.',
  consigne:`<p>Avant de toucher à quoi que ce soit, note la table de routage de R-ENTREPOT. Retire RIP des trois routeurs, puis configure OSPF (processus 1, zone 0) en déclarant chaque réseau directement connecté. Compare ensuite la nouvelle table de R-ENTREPOT à l’ancienne : code, distance administrative, métrique.<\/p>`,
  ind:[
   `OSPF ne prend pas le masque normal dans la commande network, mais son inverse.`,
   `Retire RIP en une commande (no devant le mode). Puis router ospf 1, et une ligne network par réseau connecté au routeur : adresse réseau, masque générique (255.255.255.255 − masque), area 0.`,
   `<code>no router ___<\/code> · <code>router ospf _<\/code> → <code>network 192.168.40.___ 0.0.0.___ area _<\/code> (/25 → 0.0.0.___ ; /26 → 0.0.0.__ ; /27 → 0.0.0.__ ; /30 → 0.0.0._)`
  ],
  sol:[{h:'Sur chacun des 3 routeurs',c:[['no router rip','Supprime toute la configuration RIP.'],['router ospf 1','Démarre OSPF (1 = numéro de processus local).']]},
   {h:'R-SIEGE',c:[
   ['network 192.168.40.0 0.0.0.127 area 0','LAN Siège (/25).'],
   ['network 192.168.40.224 0.0.0.3 area 0','Liaison vers l’Entrepôt (/30).'],
   ['network 192.168.40.228 0.0.0.3 area 0','Liaison vers l’Agence (/30).']]},
   {h:'R-ENTREPOT',c:[['network 192.168.40.128 0.0.0.63 area 0','LAN Entrepôt (/26).'],['network 192.168.40.224 0.0.0.3 area 0','Liaison vers le Siège.']]},
   {h:'R-AGENCE',c:[['network 192.168.40.192 0.0.0.31 area 0','LAN Agence (/27).'],['network 192.168.40.228 0.0.0.3 area 0','Liaison vers le Siège.']]}],
  test:`<code>show ip ospf neighbor<\/code> : voisin(s) en état <strong>FULL<\/strong>. <code>show ip route<\/code> sur R-ENTREPOT : les <code>R … [120/x]<\/code> sont devenus <code>O … [110/x]<\/code>. Distance administrative 110 au lieu de 120 ; métrique = coût (par exemple 65 vers le LAN Siège sur une liaison série par défaut) au lieu du nombre de sauts. Les pings entre sites répondent.`},

 {id:'eigrp', titre:'EIGRP guidé : remplacer OSPF', min:25,
  notion:'EIGRP : router eigrp, network + masque générique, no auto-summary, show ip eigrp neighbors (ta doc « Configuration EIGRP Cisco »)',
  obj:'Remplacer OSPF par EIGRP sur les trois routeurs et comparer les tables de routage.',
  guide:{
   role:`<p>EIGRP est un protocole de routage dynamique de Cisco, classé « hybride » dans ta fiche. Comme avec OSPF, les routeurs deviennent <strong>voisins<\/strong> et s’échangent leurs réseaux, mais sans notion de zone. Sa distance administrative est <strong>90<\/strong> (OSPF 110, RIP 120). Il calcule une métrique à partir de la bande passante et du délai des liaisons.<\/p>
<p>Exemple : Transports Morel passe tout son réseau en EIGRP, avec le numéro 1 sur les trois routeurs. Tu configures ici R-SIEGE et R-ENTREPOT avec moi ; R-AGENCE sera pour toi.<\/p>`,
   demarche:[
    {h:'Avant de commencer',c:[
     ['R-ENTREPOT : show ip route','Note les lignes O (code, [110/x]) : tu les compareras à la fin.']]},
    {h:'Sur les 3 routeurs (configure terminal)',c:[
     ['no router ospf 1','Supprime OSPF. Les routes O disparaissent et les sites ne se joignent plus : normal.']]},
    {h:'Sur R-SIEGE',c:[
     ['router eigrp 1','Démarre EIGRP. Le numéro (1) doit être le même sur tous les routeurs, sinon ils ne deviennent pas voisins.'],
     ['network 192.168.40.0 0.0.0.127','LAN Siège (/25) : adresse du réseau + masque générique (255 − 128 = 127).'],
     ['network 192.168.40.224 0.0.0.3','Liaison vers l’Entrepôt (/30 : 255 − 252 = 3).'],
     ['network 192.168.40.228 0.0.0.3','Liaison vers l’Agence.'],
     ['no auto-summary','Pas de résumé automatique (à faire sur chaque routeur, comme dans ta doc).'],
     ['end',''],['copy running-config startup-config','']]},
    {h:'Sur R-ENTREPOT',c:[
     ['router eigrp 1','Même numéro.'],
     ['network 192.168.40.128 0.0.0.63','LAN Entrepôt (/26 : 255 − 192 = 63).'],
     ['network 192.168.40.224 0.0.0.3','Liaison vers le Siège.'],
     ['no auto-summary',''],
     ['end',''],['copy running-config startup-config','Un message %DUAL-5-NBRCHANGE … is up: new adjacency apparaît : les deux routeurs sont voisins.']]}],
   verif:[
    ['show ip eigrp neighbors  (R-SIEGE)','Une ligne : le voisin 192.168.40.226 sur Se0/0/0.'],
    ['show ip route  (R-SIEGE)','Une ligne D 192.168.40.128/26 [90/…] via 192.168.40.226.'],
    ['show ip protocols  (R-SIEGE)','« Routing Protocol is eigrp 1 » et les trois réseaux déclarés.'],
    ['PC-S1 : ping vers PC-E1','Répond. L’Agence ne répond pas encore : c’est la suite.']],
   doc:`Notion vue dans ta doc « Configuration EIGRP Cisco » et ton TP, pas dans les cours du dépôt. Commandes vérifiées dans la documentation Cisco officielle : guide de configuration EIGRP (<code>router eigrp<\/code>, <code>network<\/code> avec masque générique, <code>no auto-summary<\/code>) et référence des commandes EIGRP (<code>show ip eigrp neighbors<\/code>). <a href="https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ip-routing/b-ip-routing/m_ire-enhanced-igrp.html" target="_blank" rel="noopener">Guide EIGRP<\/a> · <a href="https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_eigrp/command/ire-cr-book/ire-s1.html" target="_blank" rel="noopener">Commandes show<\/a>`},
  consigne:`<p>Configure seul EIGRP sur <strong>R-AGENCE<\/strong>, pour que les trois sites se joignent à nouveau. Puis compare la table de routage de R-ENTREPOT avec celle que tu as notée au début de l’étape : code de la route, distance administrative et métrique.<\/p>`,
  ind:[
   `Quel numéro EIGRP utilisent déjà les deux autres routeurs ? Et quels réseaux sont directement connectés à R-AGENCE ?`,
   `Le mode EIGRP, puis une ligne network par réseau connecté (le LAN /27 et la liaison /30) avec le masque générique (255 − chaque octet du masque), puis la désactivation du résumé automatique.`,
   `<code>router eigrp _<\/code> → <code>network 192.168.40.___ 0.0.0.__<\/code> → <code>network 192.168.40.___ 0.0.0._<\/code> → <code>no ____-_______<\/code>`
  ],
  sol:[{h:'Sur R-AGENCE',c:[
   ['router eigrp 1','Même numéro que les autres.'],
   ['network 192.168.40.192 0.0.0.31','LAN Agence (/27 : 255 − 224 = 31).'],
   ['network 192.168.40.228 0.0.0.3','Liaison vers le Siège.'],
   ['no auto-summary',''],
   ['end · copy running-config startup-config','']]},
   {h:'Comparaison des tables de R-ENTREPOT',c:[
   ['Avant : O 192.168.40.0/25 [110/65] via 192.168.40.225','OSPF : code O, distance administrative 110, métrique = coût (64 pour la série + 1 pour le LAN).'],
   ['Après : D 192.168.40.0/25 [90/…] via 192.168.40.225','EIGRP : code D, distance administrative 90, métrique composite (bande passante + délai), un grand nombre (de l’ordre de 2 millions sur une liaison série).'],
   ['Même chemin','Les deux protocoles choisissent la même route : il n’y a qu’un chemin possible.']]}],
  test:`<code>show ip eigrp neighbors<\/code> sur R-SIEGE : <strong>2 voisins<\/strong> (192.168.40.226 et 192.168.40.230). <code>show ip route<\/code> sur R-ENTREPOT : des lignes <code>D<\/code> pour le LAN Siège, le LAN Agence et la liaison 192.168.40.228/30. Un PC de l’Entrepôt joint un PC de l’Agence.`},

 {id:'dhcp', titre:'DHCP : un serveur par site', min:15,
  notion:'Serveur DHCP réglé dans sa fenêtre Services : nom du pool, passerelle (option 3), DNS (option 6), première adresse, masque, nombre d’adresses. Le serveur est dans le même réseau que ses PC (fiches DHCP).',
  obj:'Faire distribuer automatiquement les adresses de chaque site, depuis un serveur.',
  consigne:`<p>Chaque site a son serveur DHCP, branché dans son LAN : <strong>SRV-DNS<\/strong> au Siège, <strong>SRV-E<\/strong> à l’Entrepôt, <strong>SRV-A<\/strong> à l’Agence. Sur chacun : onglet Services, DHCP, active le service et règle un pool pour le LAN du site.<\/p><p>Garde les 20 premières adresses de chaque LAN pour les équipements à IP fixe : la première adresse distribuée est la 21e. Les clients reçoivent la passerelle de leur site et le DNS du Siège (192.168.40.10). <strong>Rien à taper sur les routeurs.<\/strong><\/p><p>Pourquoi un serveur par site : un PC qui cherche une adresse envoie un broadcast (un message à tout le réseau local). Un routeur ne laisse pas passer les broadcasts, donc le serveur doit être dans le même LAN que les PC.<\/p>`,
  ind:[
   `Pour chaque site, il te faut 5 valeurs : la passerelle, le DNS, la première adresse à distribuer, le masque et le nombre d’adresses. Le serveur lui-même a une IP fixe dans ce LAN (étape 2).`,
   `Clique sur le serveur, onglet Services, puis DHCP dans la liste de gauche. Service : On. Modifie le pool « serverPool » : Default Gateway, DNS Server, Start IP Address, Subnet Mask, Maximum Number of Users, puis Save.`,
   `Siège : Start IP 192.168.40.___, masque 255.255.255.___, ___ adresses (jusqu’à .125). Entrepôt : Start IP 192.168.40.___, ___ adresses (jusqu’à .189). Agence : Start IP 192.168.40.___, ___ adresses (jusqu’à .221).`
  ],
  sol:[{h:'SRV-DNS (Siège) > Services > DHCP',c:[
   ['Service : On','Le serveur répond aux demandes DHCP.'],
   ['Pool Name : SIEGE (en modifiant serverPool)','Un seul pool par serveur : c’est le plus simple.'],
   ['Default Gateway : 192.168.40.126','Passerelle donnée aux PC (option 3).'],
   ['DNS Server : 192.168.40.10','Serveur DNS donné aux PC (option 6).'],
   ['Start IP Address : 192.168.40.21','.1 à .20 restent pour les IP fixes (le serveur est en .10).'],
   ['Subnet Mask : 255.255.255.128','Le masque du LAN Siège (/25).'],
   ['Maximum Number of Users : 105','De .21 à .125 : la .126 est la passerelle.'],
   ['Save','Enregistre le pool.']]},
   {h:'SRV-E (Entrepôt) > Services > DHCP',c:[
   ['Service : On · Pool Name : ENTREPOT',''],
   ['Default Gateway : 192.168.40.190 · DNS Server : 192.168.40.10',''],
   ['Start IP Address : 192.168.40.149 · Subnet Mask : 255.255.255.192','.129 à .148 = les 20 premières, gardées.'],
   ['Maximum Number of Users : 41 · Save','De .149 à .189.']]},
   {h:'SRV-A (Agence) > Services > DHCP',c:[
   ['Service : On · Pool Name : AGENCE',''],
   ['Default Gateway : 192.168.40.222 · DNS Server : 192.168.40.10',''],
   ['Start IP Address : 192.168.40.213 · Subnet Mask : 255.255.255.224','.193 à .212 = les 20 premières, gardées.'],
   ['Maximum Number of Users : 9 · Save','De .213 à .221.']]}],
  test:`Passe un PC de chaque site en DHCP (Desktop > IP Configuration > DHCP) : il reçoit la 1re adresse de son pool (.21, .149 ou .213), sa passerelle et le DNS 192.168.40.10. Colle son <code>ipconfig /all<\/code> ci-dessous.`},

 {id:'client', titre:'Vérification sur les PC', min:5,
  notion:'ipconfig, /all, /release, /renew ; échange DHCP (fiche DHCP débutants)',
  obj:'Prouver que chaque PC reçoit une configuration complète et correcte.',
  consigne:`<p>Passe tous les PC en DHCP (y compris les PC de test de l’étape 3). Sur un PC par site, montre l’adresse obtenue, la passerelle et le DNS, puis fais rendre et redemander le bail. Termine par un ping vers un PC d’un autre site et vers le serveur DNS.<\/p>`,
  ind:[
   `Une adresse en 169.254.x.x veut dire que le PC n’a reçu aucune réponse DHCP.`,
   `Desktop > IP Configuration > DHCP. Puis Desktop > Command Prompt : la commande qui affiche tout, puis celle qui rend le bail, puis celle qui en demande un nouveau.`,
   `<code>ipconfig /___<\/code> · <code>ipconfig /_______<\/code> · <code>ipconfig /_____<\/code>`
  ],
  sol:[{h:'Sur un PC par site',c:[
   ['IP Configuration > DHCP','Le PC demande une adresse (« DHCP request successful »).'],
   ['ipconfig /all','Adresse dans le pool (au-delà des exclusions), masque, passerelle et DNS 192.168.40.10.'],
   ['ipconfig /release','Le PC rend son adresse (0.0.0.0).'],
   ['ipconfig /renew','Nouveau bail : Discover, Offer, Request, Ack.'],
   ['ping 192.168.40.10','Le serveur DNS du Siège répond.']]},
   {h:'Si un PC reste en 169.254.x.x',c:[['Serveur de son site > Services > DHCP','Service sur On ? Start IP et masque dans le LAN du site ? Puis Save et ipconfig /renew.']]}],
  test:`Exemple attendu à l’Agence : adresse ≥ 192.168.40.213, masque 255.255.255.224, passerelle 192.168.40.222, DNS 192.168.40.10. Après <code>/release<\/code> puis <code>/renew<\/code>, le PC retrouve une adresse du pool, et le ping vers un autre site répond.`},

 {id:'q1', titre:'Dépannage 1 : une route manquante', min:6, panne:true,
  notion:'Diagnostic de routage : show ip route, show ip protocols, réseaux annoncés',
  obj:'Retrouver le réseau qui n’est plus annoncé et le rétablir.',
  pannes:[
   {inj:'Sur R-AGENCE : <code>router eigrp 1<\/code> puis <code>no network 192.168.40.192 0.0.0.31<\/code>.', fix:[['R-AGENCE : router eigrp 1','Mode EIGRP.'],['network 192.168.40.192 0.0.0.31','Annonce à nouveau le LAN Agence.']]},
   {inj:'Sur R-ENTREPOT : <code>router eigrp 1<\/code> puis <code>no network 192.168.40.128 0.0.0.63<\/code>.', fix:[['R-ENTREPOT : router eigrp 1',''],['network 192.168.40.128 0.0.0.63','Annonce à nouveau le LAN Entrepôt.']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Symptôme : les PC d’un site obtiennent bien leur adresse DHCP, mais ne joignent plus aucun autre site. Trouve le routeur fautif et corrige.<\/p>`,
  ind:[
   `Le DHCP marche : le LAN du site est sain. Le problème est entre les sites. Où vérifies-tu que les autres routeurs connaissent ce LAN ?`,
   `Regarde la table de routage d’un autre routeur : une ligne D manque. Puis, sur le routeur du site touché, regarde quels réseaux il annonce.`,
   `<code>show ip route<\/code> (sur R-SIEGE) → <code>show ip protocols<\/code> ou <code>show running-config<\/code> (sur le routeur du site) → <code>router eigrp 1<\/code> → <code>network ___.___.___.___ 0.0.0.__<\/code>`
  ],
  solIntro:'Méthode : ping vers la passerelle (OK) puis vers un autre site (échec) → show ip route sur R-SIEGE : le LAN du site n’y est plus → show ip protocols sur le routeur du site → la ligne network manque → on la rajoute.',
  test:`La ligne <code>D<\/code> du LAN réapparaît dans <code>show ip route<\/code> de R-SIEGE, et les PC du site rejoignent les autres sites.`},

 {id:'q2', titre:'Dépannage 2 : un serveur DHCP mal réglé', min:6, panne:true, skip:'dépannage 2',
  notion:'Diagnostic DHCP : adresse 169.254 (APIPA = aucune réponse), passerelle reçue fausse, fenêtre DHCP du serveur',
  obj:'Trouver l’erreur sur le serveur DHCP d’un site et la corriger.',
  pannes:[
   {inj:'Sur SRV-A : Services > DHCP, Default Gateway = <code>192.168.40.1<\/code>, puis Save. Ensuite, <code>ipconfig /release<\/code> et <code>/renew<\/code> sur PC-A1.', fix:[['SRV-A > Services > DHCP : Default Gateway 192.168.40.222, Save','Remet la bonne passerelle dans le pool.'],['PC-A1 : ipconfig /release puis ipconfig /renew','Le PC reprend une adresse avec la bonne passerelle.']]},
   {inj:'Sur SRV-E : Services > DHCP, Service = <code>Off<\/code>. Ensuite, <code>ipconfig /release<\/code> et <code>/renew<\/code> sur PC-E1.', fix:[['SRV-E > Services > DHCP : Service On','Le serveur répond de nouveau.'],['PC-E1 : ipconfig /renew','Le PC obtient une adresse du pool (.149 ou plus).']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Un utilisateur du site signale qu’il n’a « plus Internet » après un redémarrage. Diagnostique depuis son PC, puis sur le serveur DHCP de son site.<\/p>`,
  ind:[
   `Regarde ce que le PC a reçu : une adresse du pool, une 169.254.x.x (aucune réponse du serveur), une bonne passerelle ?`,
   `Ouvre le serveur DHCP du site (Services > DHCP) et compare avec ton plan : service actif, passerelle, première adresse, masque.`,
   `<code>ipconfig /all<\/code> (PC) → serveur du site > Services > DHCP → corriger (Service On, ou Default Gateway) → Save → <code>ipconfig /renew<\/code>`
  ],
  solIntro:'Méthode : ipconfig /all sur le PC (169.254 = le serveur ne répond pas ; adresse OK mais passerelle fausse = pool mal réglé) → fenêtre DHCP du serveur du site → corriger, Save → ipconfig /renew.',
  test:`Après <code>ipconfig /renew<\/code>, le PC a une adresse du bon réseau et la bonne passerelle ; il joint un autre site.`},

 {id:'q3', titre:'Dépannage 3 : une erreur de masque', min:6, panne:true, skip:'dépannage 3',
  notion:'Masque de sous-réseau : un mauvais masque fausse le calcul « local ou distant »',
  obj:'Trouver un poste dont le masque est faux, et expliquer le symptôme.',
  pannes:[
   {inj:'Sur PC-A2 : IP fixe 192.168.40.202, masque <code>255.255.255.0<\/code>, passerelle 192.168.40.222.', fix:[['PC-A2 > IP Configuration > DHCP (ou masque 255.255.255.224)','Avec /24, le PC croit que tout 192.168.40.x est local : il ne passe plus par la passerelle pour les autres sites.']], sympt:''},
   {inj:'Sur PC-E2 : IP fixe 192.168.40.140, masque <code>255.255.255.240<\/code>, passerelle 192.168.40.190.', fix:[['PC-E2 > IP Configuration > DHCP (ou masque 255.255.255.192)','Avec /28, le PC est dans 192.168.40.128–143 : sa passerelle .190 n’est plus dans son réseau.']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Le poste a une adresse IP qui semble correcte, mais certaines destinations ne répondent pas. Trouve la cause, explique pourquoi elle donne ce symptôme, et corrige.<\/p>`,
  ind:[
   `Teste dans l’ordre : sa passerelle, un PC de son site, un PC d’un autre site. Note exactement ce qui répond et ce qui ne répond pas.`,
   `Sur le PC, compare chaque valeur de ipconfig à ton plan. Calcule le réseau du PC avec SON masque : la destination est-elle « locale » ou « distante » pour lui ? Et la passerelle est-elle dans son réseau ?`,
   `<code>ipconfig<\/code> → Subnet Mask attendu à ce site : 255.255.255.___ → correction : repasser en <b>____<\/b> ou corriger le masque`
  ],
  solIntro:'Méthode : pings en escalier (passerelle, site, autre site) → ipconfig → masque différent du plan → calcul du réseau avec ce masque → correction.',
  test:`<code>ipconfig<\/code> montre le masque du site, et le poste joint sa passerelle, son site et les autres sites.`},

 {id:'nat', titre:'NAT guidé : sortir vers Internet (PAT)', min:27,
  notion:'NAT/PAT : ip nat inside / outside, ip nat inside source list … overload, show ip nat translations (cours NAT/PAT pour la notion)',
  obj:'Donner l’accès à « Internet » aux trois sites avec une seule adresse publique.',
  guide:{
   role:`<p>Les adresses 192.168.x.x sont <strong>privées<\/strong> : elles ne circulent pas sur Internet. Le routeur de sortie remplace l’adresse source privée de chaque paquet par son adresse publique, et garde l’association dans sa table (Inside Local → Inside Global, comme dans ton cours). Avec la <strong>PAT<\/strong> (mot-clé <code>overload<\/code>), tous les postes partagent la même adresse publique, distingués par les ports : c’est ce que fait ta box.<\/p>
<p>Exemple : le fournisseur d’accès de Transports Morel lui attribue l’adresse publique <code>203.0.113.1/30<\/code> sur une liaison vers son routeur R-FAI. Le « serveur Internet » est simulé par l’interface Loopback 0 de R-FAI : <code>198.51.100.1<\/code>. (Ces deux plages sont réservées aux exemples de documentation.)<\/p>`,
   demarche:[
    {h:'Préparation dans Packet Tracer',c:[
     ['Ajouter un routeur 1941, Display Name : R-FAI','Le routeur du fournisseur d’accès.'],
     ['Câble Copper Cross-Over : R-SIEGE G0/1 → R-FAI G0/0','Routeur à routeur en cuivre : câble croisé.']]},
    {h:'Sur R-FAI (le fournisseur)',c:[
     ['enable · configure terminal · hostname R-FAI',''],
     ['interface g0/0','Côté client (Transports Morel).'],
     ['ip address 203.0.113.2 255.255.255.252',''],
     ['no shutdown',''],
     ['interface loopback 0','Interface virtuelle, toujours active.'],
     ['ip address 198.51.100.1 255.255.255.0','Simule un serveur sur Internet. R-FAI n’a aucune route vers 192.168.40.0 : comme sur Internet, les adresses privées ne sont pas routées.']]},
    {h:'Sur R-SIEGE : la sortie vers Internet',c:[
     ['interface g0/1',''],
     ['ip address 203.0.113.1 255.255.255.252','L’adresse publique de l’entreprise.'],
     ['no shutdown',''],
     ['exit',''],
     ['ip route 0.0.0.0 0.0.0.0 203.0.113.2','Route par défaut : tout ce qui est inconnu part vers le fournisseur.'],
     ['router eigrp 1',''],
     ['redistribute static','Annonce cette route par défaut aux autres sites (ils la verront en D*EX), comme dans ton TP EIGRP.'],
     ['exit',''],
     ['Test : PC-S1 → ping 198.51.100.1','Échec : le paquet arrive bien à R-FAI, mais R-FAI ne sait pas répondre à une adresse privée. C’est le problème que règle la NAT.']]},
    {h:'Sur R-SIEGE : la NAT (PAT), pour le LAN Siège',c:[
     ['access-list 1 permit 192.168.40.0 0.0.0.127','Liste des adresses à traduire : le LAN Siège (liste de contrôle d’accès standard, masque générique).'],
     ['interface g0/0',''],
     ['ip nat inside','Côté réseau privé.'],
     ['interface g0/1',''],
     ['ip nat outside','Côté Internet.'],
     ['exit',''],
     ['ip nat inside source list 1 interface g0/1 overload','Traduit les sources autorisées par la liste 1 en l’adresse de G0/1 ; overload = plusieurs postes en même temps grâce aux ports (PAT).'],
     ['end',''],['copy running-config startup-config','']]}],
   verif:[
    ['PC-S1 : ping 198.51.100.1','Reply : le « serveur Internet » répond.'],
    ['R-SIEGE : show ip nat translations','Juste après le ping : des lignes icmp avec Inside global 203.0.113.1:x, Inside local 192.168.40.x:x (le PC) et Outside 198.51.100.1. Les entrées s’effacent au bout d’un moment : refais un ping si la table est vide.'],
    ['R-SIEGE : show ip nat statistics','Les interfaces inside (G0/0) et outside (G0/1), et le nombre de traductions.'],
    ['R-ENTREPOT : show ip route','Une ligne D*EX 0.0.0.0/0 : la route par défaut est bien annoncée.']],
   doc:`La notion de NAT/PAT est dans ton cours (Inside Local / Inside Global) ; les commandes Cisco n’y sont pas : elles viennent de ton TP NAT et ont été vérifiées dans la documentation Cisco officielle, guide « Configuring NAT for IP Address Conservation » (<code>ip nat inside<\/code>, <code>ip nat outside<\/code>, <code>ip nat inside source list … interface … overload<\/code>, <code>show ip nat translations<\/code>). <a href="https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ip-addressing/b-ip-addressing/m_iadnat-addr-consv-xe.html" target="_blank" rel="noopener">Guide NAT<\/a>`},
  consigne:`<p>Les PC de l’<strong>Entrepôt<\/strong> et de l’<strong>Agence<\/strong> n’ont toujours pas accès à « Internet ». Sans toucher à ce qui fonctionne, complète la configuration de R-SIEGE pour qu’ils sortent aussi, avec la même adresse publique.<\/p>`,
  ind:[
   `Deux questions : leurs adresses font-elles partie de la liste des adresses à traduire ? Et par quelles interfaces leurs paquets entrent-ils dans R-SIEGE ?`,
   `Ajoute leurs deux réseaux à la liste 1 (une ligne par réseau, avec le masque générique), et marque comme « inside » les interfaces par lesquelles arrive leur trafic : les liaisons série. La commande ip nat inside source ne change pas.`,
   `<code>access-list 1 permit 192.168.40.___ 0.0.0.__<\/code> (×2) · <code>interface s0/0/_<\/code> → <code>ip nat ______<\/code> (×2)`
  ],
  sol:[{h:'Sur R-SIEGE (configure terminal)',c:[
   ['access-list 1 permit 192.168.40.128 0.0.0.63','Ajoute le LAN Entrepôt à la liste.'],
   ['access-list 1 permit 192.168.40.192 0.0.0.31','Ajoute le LAN Agence.'],
   ['interface s0/0/0','Liaison vers l’Entrepôt.'],
   ['ip nat inside','Le trafic de l’Entrepôt entre par ici.'],
   ['interface s0/0/1','Liaison vers l’Agence.'],
   ['ip nat inside',''],
   ['end · copy running-config startup-config','']]},
   {h:'Variante acceptée',c:[['access-list 1 permit 192.168.40.0 0.0.0.255','Une seule ligne pour tout le /24 (liaisons comprises) : ça marche aussi ici.']]}],
  test:`Depuis un PC de l’Entrepôt et un PC de l’Agence : <code>ping 198.51.100.1<\/code> répond. Juste après, <code>show ip nat translations<\/code> sur R-SIEGE montre des Inside local en 192.168.40.1xx et 192.168.40.2xx, tous traduits en la même Inside global 203.0.113.1.`}
 ],
 pauses:['static','eigrp'],
 memo:[
  {h:'Interfaces',c:[['interface g0/0 · ip address A.B.C.D masque · no shutdown','LAN.'],['interface s0/0/0 · ip address … · clock rate 128000 · no shutdown','Série ; clock rate seulement côté DCE.'],['show controllers s0/0/0','Côté DCE ou DTE ?']]},
  {h:'Routage statique',c:[['ip route RÉSEAU MASQUE PASSERELLE','Route statique (S, DA 1).'],['ip route 0.0.0.0 0.0.0.0 PASSERELLE','Route par défaut (S*).'],['no ip route …','Supprime une route (même ligne, précédée de no).']]},
  {h:'RIP v2',c:[['router rip · version 2 · network 192.168.40.0','Réseau par classe ; R, DA 120, métrique = sauts.'],['passive-interface g0/0','Pas de mises à jour vers le LAN.'],['no router rip','Supprime RIP.']]},
  {h:'OSPF (complément)',c:[['router ospf 1 · network RÉSEAU WILDCARD area 0','Wildcard = 255.255.255.255 − masque ; O, DA 110, métrique = coût.'],['show ip ospf neighbor','Voisins en FULL.']]},
  {h:'EIGRP (guidé)',c:[['router eigrp 1 · network RÉSEAU WILDCARD · no auto-summary','Même numéro partout ; D, DA 90.'],['redistribute static','Sur le routeur de sortie : annonce la route par défaut (D*EX).'],['show ip eigrp neighbors','Voisins EIGRP.']]},
  {h:'NAT / PAT (guidé)',c:[['access-list 1 permit RÉSEAU WILDCARD','Adresses à traduire.'],['ip nat inside / ip nat outside','Sur les interfaces côté privé / côté Internet.'],['ip nat inside source list 1 interface g0/1 overload','PAT vers l’adresse de G0/1.'],['show ip nat translations','Inside local → Inside global.']]},
  {h:'DHCP (serveur)',c:[['Serveur > Services > DHCP : Service On','Active le service.'],['Default Gateway · DNS Server · Start IP Address · Subnet Mask · Maximum Number of Users','Le pool du site, puis Save.'],['Un serveur dans le LAN de ses PC','Une demande DHCP est un broadcast : elle ne traverse pas le routeur.']]},
  {h:'Vérifier et dépanner',c:[['show ip route / show ip protocols','Routes et protocole actif.'],['show ip interface brief','État des interfaces.'],['ipconfig /all · /release · /renew','Côté PC.'],['169.254.x.x','Aucune réponse DHCP reçue.']]}
 ]
}
];

/* Labs d'1 heure (1 à 5) : un lab Packet Tracer par jour, même format que les séances (indices en 3 temps, solution,
   « Vérifier ma réponse » décrit par chk). Ajoutés à window.ECF_DATA avec lab:true. Entreprises fictives. */
(()=>{
const PW='Mot de passe enable : <code>class<\/code> ; mot de passe console : <code>cisco<\/code>.';
const BASE_IND=n=>[
 `Cinq choses à régler : le nom, le mot de passe du mode privilégié (chiffré), la console (mot de passe + demande à la connexion), la recherche DNS sur les fautes de frappe, le chiffrement des mots de passe. Puis la sauvegarde.`,
 `Tout se fait en mode configuration globale <code>(config)#<\/code>, sauf la console qui a son propre mode (line). « Chiffré » = secret, pas password. La sauvegarde se fait en mode privilégié (#).`,
 `<code>hostname ${n}<\/code> · <code>enable ______ class<\/code> · <code>line console 0<\/code> → <code>password cisco<\/code> → <code>_____<\/code> · <code>no ip domain-______<\/code> · <code>service password-__________<\/code> · <code>copy running-config ______-config<\/code>`];
const BASE_SOL=n=>[{h:`Sur ${n}`,c:[
 ['enable · configure terminal','Mode privilégié puis configuration globale.'],
 [`hostname ${n}`,'Nom d’hôte : il apparaît dans l’invite.'],
 ['enable secret class','Mot de passe du mode privilégié, haché dans la configuration.'],
 ['line console 0',''],['password cisco',''],['login','Demande le mot de passe à la connexion.'],['exit',''],
 ['no ip domain-lookup','Une faute de frappe ne bloque plus la console (« Translating… »).'],
 ['service password-encryption','Chiffre les mots de passe encore lisibles (console).'],
 ['end · copy running-config startup-config','Sauvegarde : la configuration survit à un redémarrage.']]}];
const BASE_TEST=`Sors de la console (exit) et rentre : le mot de passe <code>cisco<\/code> est demandé. <code>enable<\/code> demande <code>class<\/code>. Dans <code>show running-config<\/code>, plus aucun mot de passe en clair.`;
const L=[];

/* ============================== LAB 1 : un routeur, deux réseaux ============================== */
L.push({id:'l1',lab:true,num:1,niveau:'Routeur',court:'Lab 1 · Un routeur',titre:'Lab 1 : un routeur, deux réseaux',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Cabinet Lemaire<\/strong> (fictif) a deux salles : l’<strong>accueil<\/strong> et les <strong>bureaux<\/strong>. Chaque salle a son petit switch (non configuré) et son réseau. Un routeur Cisco 1941 relie les deux réseaux.<\/p>
<p>Plan d’adressage imposé : accueil <code>192.168.1.0/24<\/code>, bureaux <code>192.168.2.0/24<\/code> ; le routeur prend <code>.254<\/code> dans chaque réseau, les PC <code>.1<\/code> et <code>.2<\/code>. ${PW}<\/p>`,
 topo:`             [R-LEMAIRE]  Cisco 1941
          G0/0 |         | G0/1
               |         |
        G0/1 [SW-A]     [SW-B] G0/1     (2960, non configurés)
       Fa0/1 Fa0/2     Fa0/1 Fa0/2
      PC-A1  PC-A2     PC-B1  PC-B2
   192.168.1.0/24      192.168.2.0/24
     (accueil)           (bureaux)`,
 steps:[
 {id:'cab',titre:'Placement et câblage',min:8,notion:'Câblage : câble droit entre équipements différents (cours Câblage réseau)',
  obj:'Construire la topologie avec les bons câbles sur les bons ports.',
  consigne:`<p>Place un routeur 1941, deux switchs 2960 et quatre PC. Câble chaque PC sur Fa0/1 ou Fa0/2 de son switch, et le port G0/1 de chaque switch sur le routeur (SW-A → G0/0, SW-B → G0/1). Nomme les équipements comme sur le schéma. Puis réponds aux questions.<\/p>`,
  ind:[`PC–switch et switch–routeur : des équipements de types différents. Quel câble cuivre ?`,`Prends le câble toi-même (pas l’éclair « automatique ») : tu choisis ainsi le port à chaque bout.`,`Copper <b>________<\/b>-<b>_______<\/b> · SW-A G0/1 → R <b>G0/_<\/b> · SW-B G0/1 → R <b>G0/_<\/b>`],
  sol:[{h:'Dans Packet Tracer',c:[['Câble Copper Straight-Through partout','Câble droit : équipements de types différents.'],['SW-A G0/1 → R-LEMAIRE G0/0 ; SW-B G0/1 → R-LEMAIRE G0/1',''],['Config > Display Name : R-LEMAIRE, SW-A, SW-B, PC-A1…','']]}],
  test:`Les voyants PC–switch passent au vert. Côté routeur, ils restent rouges : normal, ses interfaces sont éteintes par défaut.`,
  chk:{quiz:[
   {q:'Quel câble entre un PC et un switch ?',o:['Croisé (Cross-Over)','Droit (Straight-Through)','Console','Série'],a:1,w:'deux équipements de types différents : câble droit.'},
   {q:'Sur quel port du routeur arrive le switch des bureaux ?',o:['G0/0','Fa0/1','G0/1','S0/0/0'],a:2,w:'SW-B (bureaux) → G0/1, voir le schéma.'},
   {q:'Les voyants côté routeur restent rouges. Pourquoi ?',o:['Mauvais câble','Interfaces du routeur éteintes par défaut','Switch non configuré','Il manque un VLAN'],a:1,w:'il faudra un no shutdown sur chaque interface.'}]}},
 {id:'base',titre:'Configuration de base du routeur',min:15,notion:'Configuration de base Cisco (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Nommer et sécuriser le routeur, puis sauvegarder.',
  consigne:`<p>Sur le routeur : nom <code>R-LEMAIRE<\/code>, mot de passe chiffré du mode privilégié <code>class<\/code>, mot de passe <code>cisco<\/code> demandé sur la console, plus de recherche DNS sur les fautes de frappe, mots de passe chiffrés, sauvegarde.<\/p>`,
  ind:BASE_IND('R-LEMAIRE'),sol:BASE_SOL('R-LEMAIRE'),test:BASE_TEST,
  chk:{dev:[{h:'R-LEMAIRE',base:true,save:true}]}},
 {id:'intf',titre:'Les deux interfaces du routeur',min:12,notion:'Interface de routeur : une adresse par réseau, passerelle des PC (cours Routeurs)',
  obj:'Donner au routeur une adresse dans chaque réseau et allumer ses interfaces.',
  consigne:`<p>Configure G0/0 (accueil) et G0/1 (bureaux) avec l’adresse <code>.254<\/code> de leur réseau, masque /24, et allume-les.<\/p>`,
  ind:[`Le routeur a une « patte » dans chaque réseau : chaque interface prend une adresse du réseau qui y est branché. Et un routeur Cisco a ses interfaces éteintes au départ.`,`Entre dans chaque interface (mode config-if), donne l’adresse et le masque en notation complète (255.255.255.x), puis rallume-la.`,`<code>interface g0/_<\/code> → <code>ip address 192.168.__.254 255.255.255.___<\/code> → <code>no ________<\/code> (×2)`],
  sol:[{h:'Sur R-LEMAIRE (configure terminal)',c:[['interface g0/0','Côté accueil.'],['ip address 192.168.1.254 255.255.255.0',''],['no shutdown','Allume l’interface.'],['interface g0/1','Côté bureaux.'],['ip address 192.168.2.254 255.255.255.0',''],['no shutdown',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief<\/code> : G0/0 et G0/1 en <strong>up / up<\/strong> avec leur adresse.`,
  chk:{dev:[{h:'R-LEMAIRE',ifs:[['g0/0','192.168.1.254',24,{lab:'accueil'}],['g0/1','192.168.2.254',24,{lab:'bureaux'}]],save:true}]}},
 {id:'pc',titre:'Adresses des PC et tests',min:10,notion:'Passerelle par défaut d’un poste (cours Initiation aux réseaux)',
  obj:'Configurer les 4 PC et tester les deux réseaux.',
  consigne:`<p>Donne une IP fixe aux 4 PC (.1 et .2 de leur réseau, masque /24, passerelle = le routeur). Teste : PC-A1 → PC-A2, puis PC-A1 → PC-B1.<\/p>`,
  ind:[`Un PC parle directement aux PC de son réseau ; pour l’autre réseau, il passe par sa passerelle. Laquelle, pour l’accueil ? pour les bureaux ?`,`Desktop › IP Configuration › Static. La passerelle de chaque PC est l’adresse du routeur dans SON réseau.`,`PC-A1 : 192.168.1.1 / 255.255.255.0 / passerelle 192.168.1.<b>___<\/b> · PC-B1 : 192.168.2.1 / … / passerelle 192.168.<b>_<\/b>.254`],
  sol:[{h:'Sur les PC (Desktop › IP Configuration)',c:[['PC-A1','192.168.1.1 / 255.255.255.0 / passerelle 192.168.1.254'],['PC-A2','192.168.1.2 / 255.255.255.0 / passerelle 192.168.1.254'],['PC-B1','192.168.2.1 / 255.255.255.0 / passerelle 192.168.2.254'],['PC-B2','192.168.2.2 / 255.255.255.0 / passerelle 192.168.2.254']]}],
  test:`PC-A1 → <code>ping 192.168.1.2<\/code> et <code>ping 192.168.2.1<\/code> répondent (le tout premier paquet peut se perdre : résolution ARP).`,
  chk:{pcs:[{n:'PC-A1',ip:'192.168.1.1',p:24,gw:'192.168.1.254'},{n:'PC-A2',ip:'192.168.1.2',p:24,gw:'192.168.1.254'},{n:'PC-B1',ip:'192.168.2.1',p:24,gw:'192.168.2.254'},{n:'PC-B2',ip:'192.168.2.2',p:24,gw:'192.168.2.254'}],ping:'un ping vers l’autre réseau',pingWhy:'Vers l’autre réseau : vérifie la passerelle du PC, puis que les 2 interfaces du routeur sont up / up.'}},
 {id:'verif',titre:'Vérifications et recette',min:15,notion:'Table de routage : réseaux directement connectés (C) (cours Routeurs)',
  obj:'Prouver que tout marche, comme devant le jury.',
  consigne:`<p>Sur le routeur, affiche l’état des interfaces et la table de routage, puis vérifie la sauvegarde. Explique à voix haute pourquoi le routeur connaît les deux réseaux sans aucune route ajoutée.<\/p>`,
  ind:[`Deux commandes « show » : une pour l’état des interfaces, une pour les routes. Et une pour la configuration sauvegardée.`,`Dans la table de routage, cherche les lignes qui commencent par C : ce sont les réseaux branchés directement sur le routeur.`,`<code>show ip interface ______<\/code> · <code>show ip _____<\/code> · <code>show ________-config<\/code>`],
  sol:[{h:'Sur R-LEMAIRE (#)',c:[['show ip interface brief','G0/0 et G0/1 up / up.'],['show ip route','C 192.168.1.0/24 et C 192.168.2.0/24 : réseaux directement connectés, appris dès que l’interface est active.'],['show startup-config','La configuration sauvegardée existe.']]}],
  test:`Deux lignes C dans <code>show ip route<\/code>, et <code>show startup-config<\/code> affiche ta configuration.`,
  chk:{dev:[{h:'R-LEMAIRE',what:'la sortie de show ip interface brief, show ip route et show startup-config',help:'Sur le routeur (#) : <code>show ip interface brief<\/code>, <code>show ip route<\/code>, puis <code>show startup-config<\/code> ; copie le tout et colle ici.',state:[['g0/0','up'],['g0/1','up']],rtNeed:[['C','192.168.1.0',24],['C','192.168.2.0',24]],save:true}]}}
 ],
 pauses:[],
 memo:[{h:'Routeur',c:[['interface g0/0 · ip address A.B.C.D MASQUE · no shutdown','Une adresse par réseau, interface allumée.'],['show ip interface brief','up / up = active.'],['show ip route','C = directement connecté.']]},{h:'Base',c:[['hostname · enable secret · line console 0 (password, login)','Sécurité minimale.'],['no ip domain-lookup · service password-encryption',''],['copy running-config startup-config','Sauvegarde.']]}]
});

/* ============================== LAB 2 : switch administrable + routeur ============================== */
L.push({id:'l2',lab:true,num:2,niveau:'Switch et routeur',court:'Lab 2 · Switch + routeur',titre:'Lab 2 : un switch administrable et un routeur',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Boulangerie Petit<\/strong> (fictive) : un switch 2960 et un routeur 1941. Le switch doit être <strong>administrable à distance<\/strong> : il lui faut une adresse IP (sur l’interface VLAN 1), une passerelle et un mot de passe pour les connexions Telnet.<\/p>
<p>Réseau : <code>192.168.10.0/24<\/code>. Routeur <code>.254<\/code>, switch <code>.2<\/code>, PC-CAISSE <code>.1<\/code>, PC-BUREAU <code>.11<\/code>. ${PW}<\/p>`,
 topo:`        [R-PETIT]  1941
           | G0/0
           | G0/1
        [SW-PETIT]  2960   (gestion : interface VLAN 1 = 192.168.10.2)
       Fa0/1    Fa0/2
     PC-CAISSE  PC-BUREAU
     .1         .11        réseau 192.168.10.0/24`,
 steps:[
 {id:'swbase',titre:'Configuration de base du switch',min:15,notion:'Configuration de base d’un switch (doc « Configuration de base d’un switch Cisco »)',
  obj:'Nommer et sécuriser le switch.',
  consigne:`<p>Câble le tout (câbles droits : PC → Fa0/1 et Fa0/2, switch G0/1 → routeur G0/0). Sur le switch : nom <code>SW-PETIT<\/code>, enable secret <code>class<\/code>, console <code>cisco<\/code> avec login, pas de recherche DNS, mots de passe chiffrés, sauvegarde.<\/p>`,
  ind:BASE_IND('SW-PETIT'),sol:BASE_SOL('SW-PETIT'),test:BASE_TEST,
  chk:{dev:[{h:'SW-PETIT',base:true,save:true}]}},
 {id:'svi',titre:'Adresse de gestion et accès Telnet du switch',min:12,notion:'Interface VLAN 1 (SVI), ip default-gateway, lignes VTY (doc « Configuration de base d’un switch »)',
  obj:'Rendre le switch joignable et administrable à distance.',
  consigne:`<p>Donne au switch l’adresse <code>192.168.10.2/24<\/code> sur l’interface VLAN 1 et la passerelle <code>192.168.10.254<\/code>. Protège les connexions à distance (lignes VTY 0 à 15) par le mot de passe <code>cisco<\/code>, demandé à la connexion.<\/p>`,
  ind:[`Un switch n’a pas d’adresse sur ses ports : on la met sur une interface virtuelle, celle du VLAN 1. Comme un PC, il a aussi besoin d’une passerelle pour répondre à un autre réseau.`,`L’interface VLAN 1 se règle comme une interface de routeur (adresse, masque, et elle est éteinte au départ). La passerelle est une commande globale. Les lignes VTY se règlent comme la console.`,`<code>interface vlan _<\/code> → <code>ip address 192.168.10.2 255.255.255.0<\/code> → <code>no shutdown<\/code> · <code>ip default-________ 192.168.10.254<\/code> · <code>line vty 0 15<\/code> → <code>password cisco<\/code> → <code>login<\/code>`],
  sol:[{h:'Sur SW-PETIT (configure terminal)',c:[['interface vlan 1','Interface virtuelle de gestion.'],['ip address 192.168.10.2 255.255.255.0',''],['no shutdown','Elle est éteinte par défaut.'],['exit',''],['ip default-gateway 192.168.10.254','Passerelle du switch (il ne route pas).'],['line vty 0 15','Les 16 lignes de connexion à distance (Telnet).'],['password cisco',''],['login',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief<\/code> : Vlan1 en up / up (elle passe up dès qu’un port du VLAN 1 est actif).`,
  chk:{dev:[{h:'SW-PETIT',svi:{vlan:1,ip:'192.168.10.2',p:24,gw:'192.168.10.254'},vty:true,save:true}]}},
 {id:'rbase',titre:'Le routeur : base et interface',min:15,notion:'Configuration de base d’un routeur, interface LAN (cours Routeurs)',
  obj:'Configurer le routeur, passerelle du réseau.',
  consigne:`<p>Sur le routeur : nom <code>R-PETIT<\/code>, enable secret <code>class<\/code>, console <code>cisco<\/code> avec login, pas de recherche DNS, mots de passe chiffrés ; G0/0 en <code>192.168.10.254/24<\/code>, allumée ; sauvegarde.<\/p>`,
  ind:[`C’est la même configuration de base que le switch, plus une interface : celle qui va vers le switch.`,`Fais d’abord la base (comme sur le switch), puis entre dans G0/0 : adresse, masque complet, et rallume-la.`,`… base … · <code>interface g0/0<\/code> → <code>ip address 192.168.10.254 255.255.255.0<\/code> → <code>no ________<\/code>`],
  sol:[...BASE_SOL('R-PETIT').map(b=>({h:b.h,c:b.c.slice(0,-1)})),{h:'Sur R-PETIT : interface',c:[['interface g0/0',''],['ip address 192.168.10.254 255.255.255.0',''],['no shutdown',''],['end · copy running-config startup-config','']]}],
  test:`Le voyant routeur–switch passe au vert ; <code>show ip interface brief<\/code> : G0/0 up / up.`,
  chk:{dev:[{h:'R-PETIT',base:true,ifs:[['g0/0','192.168.10.254',24]],save:true}]}},
 {id:'pc',titre:'Les PC et le test Telnet',min:8,notion:'IP fixe d’un poste, Telnet (cours Initiation aux réseaux)',
  obj:'Configurer les PC et administrer le switch depuis un PC.',
  consigne:`<p>IP fixes : PC-CAISSE <code>.1<\/code>, PC-BUREAU <code>.11<\/code>, masque /24, passerelle le routeur. Depuis PC-BUREAU : ping du switch, ping du routeur, puis <code>telnet 192.168.10.2<\/code> (mot de passe <code>cisco<\/code>).<\/p>`,
  ind:[`Tous les équipements sont dans le même réseau : passerelle = le routeur.`,`Desktop › IP Configuration pour l’adresse ; Desktop › Command Prompt pour ping et telnet.`,`PC-BUREAU : 192.168.10.11 / 255.255.255.0 / passerelle 192.168.10.<b>___<\/b> · <code>ping 192.168.10.2<\/code> · <code>telnet 192.168.10.2<\/code>`],
  sol:[{h:'Sur les PC',c:[['PC-CAISSE','192.168.10.1 / 255.255.255.0 / passerelle 192.168.10.254'],['PC-BUREAU','192.168.10.11 / 255.255.255.0 / passerelle 192.168.10.254'],['PC-BUREAU > Command Prompt : telnet 192.168.10.2','« Password: » → cisco, puis l’invite SW-PETIT> : tu administres le switch à distance.']]}],
  test:`Les pings vers .2 et .254 répondent ; Telnet affiche l’invite <code>SW-PETIT&gt;<\/code>.`,
  chk:{pcs:[{n:'PC-CAISSE',ip:'192.168.10.1',p:24,gw:'192.168.10.254'},{n:'PC-BUREAU',ip:'192.168.10.11',p:24,gw:'192.168.10.254'}],ping:'un ping vers le switch (192.168.10.2)',pingWhy:'Vers le switch : son interface VLAN 1 a-t-elle l’adresse et no shutdown ? Vers le routeur : G0/0 up ?'}},
 {id:'verif',titre:'Vérifications et sauvegarde',min:10,notion:'show ip interface brief sur switch et routeur',
  obj:'Vérifier les deux équipements comme devant le jury.',
  consigne:`<p>Affiche l’état des interfaces du switch et du routeur, et vérifie que les deux configurations sont sauvegardées.<\/p>`,
  ind:[`Une même commande résume l’état des interfaces sur les deux équipements.`,`Sur le switch, regarde la ligne Vlan1 ; sur le routeur, la ligne GigabitEthernet0/0. Puis la configuration sauvegardée.`,`<code>show ip interface brief<\/code> · <code>show startup-config<\/code> (sur chacun)`],
  sol:[{h:'Sur SW-PETIT et R-PETIT (#)',c:[['show ip interface brief','SW : Vlan1 192.168.10.2 up / up ; R : G0/0 192.168.10.254 up / up.'],['show startup-config','Configuration sauvegardée.']]}],
  test:`Vlan1 et G0/0 up / up, et une startup-config sur les deux.`,
  chk:{dev:[{h:'SW-PETIT',what:'la sortie de show ip interface brief et show startup-config',help:'Sur le switch : <code>show ip interface brief<\/code> puis <code>show startup-config<\/code>.',state:[['vlan1','up']],save:true},{h:'R-PETIT',what:'la sortie de show ip interface brief et show startup-config',help:'Sur le routeur : <code>show ip interface brief<\/code> puis <code>show startup-config<\/code>.',state:[['g0/0','up']],save:true}]}}
 ],
 pauses:[],
 memo:[{h:'Switch administrable',c:[['interface vlan 1 · ip address … · no shutdown','Adresse de gestion.'],['ip default-gateway A.B.C.D','Passerelle du switch.'],['line vty 0 15 · password · login','Accès Telnet protégé.']]},{h:'Base',c:[['hostname · enable secret · line console 0','Sécurité minimale.'],['copy running-config startup-config','Sauvegarde.']]}]
});

/* ============================== LAB 3 : VLAN et router-on-a-stick ============================== */
const L3D={10:['fa0/1','fa0/2'],20:['fa0/11','fa0/12']};
L.push({id:'l3',lab:true,num:3,niveau:'VLAN et routeur',court:'Lab 3 · VLAN + routeur',titre:'Lab 3 : deux VLAN et un routeur (router-on-a-stick)',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Garage Rousseau<\/strong> (fictif) : l’<strong>atelier<\/strong> (VLAN 10) et le <strong>bureau<\/strong> (VLAN 20) partagent le même switch, mais doivent être séparés. Ils communiquent par le routeur, relié au switch par un seul câble (trunk).<\/p>
<p>VLAN 10 ATELIER : <code>192.168.10.0/24<\/code> ; VLAN 20 BUREAU : <code>192.168.20.0/24<\/code>. Passerelles en <code>.254<\/code> (sous-interfaces G0/0.10 et G0/0.20), PC en <code>.1<\/code> et <code>.2<\/code>.<\/p>`,
 topo:`        [R-ROUSSEAU]  1941
             | G0/0  (sous-interfaces .10 et .20)
             | G0/1  (trunk)
        [SW-ROUSSEAU]  2960
    Fa0/1  Fa0/2   |  Fa0/11  Fa0/12
    PC-AT1 PC-AT2  |  PC-BU1  PC-BU2
    VLAN 10 ATELIER|  VLAN 20 BUREAU`,
 steps:[
 {id:'vlan',titre:'Création des VLAN et ports access',min:15,notion:'VLAN et ports access (fiche VLAN)',
  obj:'Créer les deux VLAN et y ranger les ports des PC.',
  consigne:`<p>Câble (PC sur les ports du schéma, switch G0/1 → routeur G0/0). Sur le switch, nom <code>SW-ROUSSEAU<\/code> ; crée le VLAN 10 <code>ATELIER<\/code> et le VLAN 20 <code>BUREAU<\/code> ; mets Fa0/1-2 dans le VLAN 10 et Fa0/11-12 dans le VLAN 20, en mode access.<\/p>`,
  ind:[`Un VLAN se crée et se nomme ; puis chaque port de PC est mis en mode « access » dans un seul VLAN.`,`Pour régler deux ports d’un coup : interface range. Vérifie ensuite avec la commande qui liste les VLAN et leurs ports.`,`<code>vlan 10<\/code> → <code>name ATELIER<\/code> · <code>interface range fa0/1 - 2<\/code> → <code>switchport mode ______<\/code> → <code>switchport access vlan __<\/code> · <code>show vlan brief<\/code>`],
  sol:[{h:'Sur SW-ROUSSEAU (configure terminal)',c:[['hostname SW-ROUSSEAU',''],['vlan 10',''],['name ATELIER',''],['vlan 20',''],['name BUREAU',''],['interface range fa0/1 - 2',''],['switchport mode access','Port pour un poste.'],['switchport access vlan 10',''],['interface range fa0/11 - 12',''],['switchport mode access',''],['switchport access vlan 20',''],['end · copy running-config startup-config','']]}],
  test:`<code>show vlan brief<\/code> : Fa0/1-2 sur la ligne 10 ATELIER, Fa0/11-12 sur la ligne 20 BUREAU.`,
  chk:{dev:[{h:'SW-ROUSSEAU',what:'la sortie de show vlan brief et de show running-config',help:'Sur le switch : <code>show vlan brief<\/code> puis <code>show running-config<\/code>.',vlans:[[10,'ATELIER'],[20,'BUREAU']],acc:{'fa0/1':10,'fa0/2':10,'fa0/11':20,'fa0/12':20},save:true}]}},
 {id:'trunk',titre:'Le trunk vers le routeur',min:5,notion:'Trunk 802.1Q (fiche VLAN)',
  obj:'Faire passer les deux VLAN sur le câble vers le routeur.',
  consigne:`<p>Passe le port G0/1 du switch en mode trunk.<\/p>`,
  ind:[`Un port access ne porte qu’un VLAN. Le lien vers le routeur doit porter les deux.`,`Une seule commande sur l’interface G0/1 du switch.`,`<code>interface g0/1<\/code> → <code>switchport mode _____<\/code>`],
  sol:[{h:'Sur SW-ROUSSEAU',c:[['interface g0/1',''],['switchport mode trunk','Les trames portent l’étiquette de leur VLAN (802.1Q).'],['end · copy running-config startup-config','']]}],
  test:`<code>show interfaces trunk<\/code> : G0/1 en trunking, VLAN 10 et 20 autorisés.`,
  chk:{dev:[{h:'SW-ROUSSEAU',trunk:['g0/1'],save:true}]}},
 {id:'roas',titre:'Les sous-interfaces du routeur',min:15,notion:'Router-on-a-stick : sous-interfaces, encapsulation dot1Q (fiche VLAN)',
  obj:'Donner une passerelle à chaque VLAN sur une seule interface physique.',
  consigne:`<p>Sur le routeur, nom <code>R-ROUSSEAU<\/code> : allume G0/0 (sans adresse), puis crée G0/0.10 (VLAN 10, <code>192.168.10.254/24<\/code>) et G0/0.20 (VLAN 20, <code>192.168.20.254/24<\/code>).<\/p>`,
  ind:[`Une sous-interface par VLAN, sur la même interface physique. Chacune doit savoir quelle étiquette de VLAN elle traite, et porte la passerelle de ce VLAN.`,`L’interface physique est seulement allumée. Dans chaque sous-interface : d’abord l’encapsulation (sinon IOS refuse l’adresse), puis l’adresse.`,`<code>interface g0/0<\/code> → <code>no shutdown<\/code> · <code>interface g0/0.10<\/code> → <code>encapsulation dot1Q __<\/code> → <code>ip address 192.168.10.254 255.255.255.0<\/code> (idem pour .20)`],
  sol:[{h:'Sur R-ROUSSEAU (configure terminal)',c:[['hostname R-ROUSSEAU',''],['interface g0/0',''],['no shutdown','Les sous-interfaces suivent son état.'],['interface g0/0.10',''],['encapsulation dot1Q 10','Traite les trames étiquetées VLAN 10.'],['ip address 192.168.10.254 255.255.255.0','Passerelle du VLAN 10.'],['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 192.168.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief<\/code> : G0/0, G0/0.10 et G0/0.20 en up / up.`,
  chk:{dev:[{h:'R-ROUSSEAU',subs:{par:'g0/0',l:[[10,'192.168.10.254',24],[20,'192.168.20.254',24]]},save:true}]}},
 {id:'pc',titre:'PC et tests entre VLAN',min:10,notion:'Routage inter-VLAN',
  obj:'Configurer les PC et vérifier que les VLAN communiquent par le routeur.',
  consigne:`<p>IP fixes des 4 PC (.1 et .2 de leur VLAN, /24, passerelle .254 de leur VLAN). Teste PC-AT1 → PC-AT2 (même VLAN) puis PC-AT1 → PC-BU1 (autre VLAN).<\/p>`,
  ind:[`La passerelle de chaque PC est la sous-interface du routeur de SON VLAN.`,`Même VLAN : le switch suffit. Autre VLAN : le paquet monte au routeur par le trunk, puis redescend.`,`PC-BU1 : 192.168.20.1 / 255.255.255.0 / passerelle 192.168.<b>__<\/b>.254`],
  sol:[{h:'Sur les PC',c:[['PC-AT1','192.168.10.1 / 255.255.255.0 / passerelle 192.168.10.254'],['PC-AT2','192.168.10.2 / 255.255.255.0 / passerelle 192.168.10.254'],['PC-BU1','192.168.20.1 / 255.255.255.0 / passerelle 192.168.20.254'],['PC-BU2','192.168.20.2 / 255.255.255.0 / passerelle 192.168.20.254']]}],
  test:`Les deux pings répondent.`,
  chk:{pcs:[{n:'PC-AT1',ip:'192.168.10.1',p:24,gw:'192.168.10.254'},{n:'PC-AT2',ip:'192.168.10.2',p:24,gw:'192.168.10.254'},{n:'PC-BU1',ip:'192.168.20.1',p:24,gw:'192.168.20.254'},{n:'PC-BU2',ip:'192.168.20.2',p:24,gw:'192.168.20.254'}],ping:'un ping vers l’autre VLAN',pingWhy:'Entre VLAN : passerelle du PC, trunk G0/1 du switch, encapsulation et adresses des sous-interfaces.'}},
 {id:'panne',titre:'Dépannage : deux pannes',min:15,notion:'Diagnostic : show vlan brief, show ip interface brief',
  obj:'Retrouver et corriger deux pannes en partant des symptômes.',
  consigne:`<p>Introduis ces deux pannes, puis oublie-les : sur le switch <code>interface fa0/2<\/code> → <code>switchport access vlan 20<\/code> ; sur le routeur <code>interface g0/0.20<\/code> → <code>shutdown<\/code>.<\/p><p>Symptômes : « PC-AT2 ne joint plus son collègue PC-AT1 » et « le bureau ne joint plus sa passerelle ». Diagnostique et corrige.<\/p>`,
  ind:[`Deux symptômes, deux zones : le premier reste dans un VLAN (le switch), le second touche la passerelle d’un VLAN (le routeur).`,`Sur le switch, la commande qui montre le VLAN de chaque port ; sur le routeur, celle qui montre l’état de chaque interface (cherche « administratively down »).`,`<code>show vlan brief<\/code> → <code>interface fa0/_<\/code> → <code>switchport access vlan __<\/code> · <code>show ip interface brief<\/code> → <code>interface g0/0.__<\/code> → <code>no ________<\/code>`],
  sol:[{h:'Sur SW-ROUSSEAU',c:[['show vlan brief','Fa0/2 apparaît dans le VLAN 20.'],['interface fa0/2',''],['switchport access vlan 10','Retour dans le VLAN de l’atelier.']]},{h:'Sur R-ROUSSEAU',c:[['show ip interface brief','G0/0.20 : administratively down.'],['interface g0/0.20',''],['no shutdown','']]}],
  test:`PC-AT2 joint PC-AT1 ; PC-BU1 joint 192.168.20.254 et PC-AT1.`,
  chk:{dev:[{h:'SW-ROUSSEAU',what:'la sortie de show vlan brief',help:'Après ta correction, sur le switch : <code>show vlan brief<\/code>.',acc:{'fa0/1':10,'fa0/2':10,'fa0/11':20,'fa0/12':20}},{h:'R-ROUSSEAU',what:'la sortie de show ip interface brief',help:'Après ta correction, sur le routeur : <code>show ip interface brief<\/code>.',state:[['g0/0','up'],['g0/0.10','up'],['g0/0.20','up']]}]}}
 ],
 pauses:[],
 memo:[{h:'VLAN',c:[['vlan 10 · name NOM','Créer et nommer.'],['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10','Ports des PC.'],['interface g0/1 · switchport mode trunk','Lien vers le routeur.'],['show vlan brief · show interfaces trunk','Vérifier.']]},{h:'Router-on-a-stick',c:[['interface g0/0 · no shutdown','Interface physique, sans adresse.'],['interface g0/0.10 · encapsulation dot1Q 10 · ip address …','Une sous-interface par VLAN.']]}]
});

/* ============================== LAB 4 : deux switchs, un trunk, un routeur ============================== */
L.push({id:'l4',lab:true,num:4,niveau:'2 switchs, VLAN et routeur',court:'Lab 4 · 2 switchs',titre:'Lab 4 : deux switchs reliés par un trunk',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Collège Martin<\/strong> (fictif) : un switch au rez-de-chaussée, un à l’étage. Les <strong>professeurs<\/strong> (VLAN 10) et les <strong>élèves<\/strong> (VLAN 20) sont présents aux deux étages. Le routeur est au rez-de-chaussée.<\/p>
<p>VLAN 10 PROFS : <code>10.10.10.0/24<\/code> ; VLAN 20 ELEVES : <code>10.10.20.0/24<\/code>. Passerelles <code>.254<\/code>.<\/p>`,
 topo:`        [R-COLLEGE] 1941
             | G0/0
             | G0/2 (trunk)
        [SW-RDC] 2960 ---- G0/1  trunk  G0/1 ---- [SW-ETAGE] 2960
       Fa0/1     Fa0/2                       Fa0/1      Fa0/2
     PC-PROF1  PC-ELEVE1                   PC-PROF2   PC-ELEVE2
     VLAN 10   VLAN 20                     VLAN 10    VLAN 20
     10.10.10.1 10.10.20.1                 10.10.10.2 10.10.20.2`,
 steps:[
 {id:'cab',titre:'Câblage',min:5,notion:'Câble croisé entre deux switchs (cours Câblage réseau)',
  obj:'Relier les deux switchs et le routeur avec les bons câbles.',
  consigne:`<p>Place le routeur, les deux switchs et les 4 PC, câble selon le schéma, puis réponds aux questions.<\/p>`,
  ind:[`Deux équipements du même type (switch–switch) : quel câble ?`,`En pratique les 2960 s’adaptent (auto-MDIX), mais à l’ECF on attend le câble « théorique ».`,`Switch–switch : Copper <b>_____<\/b>-<b>____<\/b> · switch–routeur : Copper <b>________<\/b>-<b>_______<\/b>`],
  sol:[{h:'Dans Packet Tracer',c:[['SW-RDC G0/1 ↔ SW-ETAGE G0/1 : Copper Cross-Over','Même type d’équipement : câble croisé.'],['SW-RDC G0/2 → R-COLLEGE G0/0 : Copper Straight-Through',''],['PC → Fa0/1 et Fa0/2 : Copper Straight-Through','']]}],
  test:`Tous les voyants entre switchs et PC passent au vert.`,
  chk:{quiz:[
   {q:'Quel câble entre deux switchs ?',o:['Droit','Croisé (Cross-Over)','Console','Série DCE'],a:1,w:'deux équipements du même type : câble croisé.'},
   {q:'Quel port de SW-RDC va vers le routeur ?',o:['G0/1','Fa0/24','G0/2','Fa0/1'],a:2,w:'G0/1 sert au lien vers SW-ETAGE, G0/2 au routeur.'},
   {q:'PC-PROF2 (étage) doit joindre PC-PROF1 (rez-de-chaussée). Par où passent ses trames ?',o:['Par le routeur','Par le trunk entre les switchs','Par aucun câble','Par le VLAN 1'],a:1,w:'même VLAN : le trunk entre switchs suffit, sans routeur.'}]}},
 {id:'vlan',titre:'Les VLAN sur les deux switchs',min:15,notion:'VLAN : à créer sur chaque switch (fiche VLAN)',
  obj:'Créer les mêmes VLAN aux deux étages et ranger les ports.',
  consigne:`<p>Sur chaque switch (noms <code>SW-RDC<\/code> et <code>SW-ETAGE<\/code>) : VLAN 10 <code>PROFS<\/code> et VLAN 20 <code>ELEVES<\/code> ; Fa0/1 en access VLAN 10, Fa0/2 en access VLAN 20.<\/p>`,
  ind:[`Les VLAN ne se propagent pas tout seuls : chaque switch doit les connaître.`,`Même configuration sur les deux switchs (seul le nom change). Tu peux la préparer dans un bloc-notes et la coller dans chaque CLI.`,`<code>vlan 10<\/code> → <code>name PROFS<\/code> · <code>vlan 20<\/code> → <code>name ELEVES<\/code> · <code>interface fa0/1<\/code> → <code>switchport mode access<\/code> → <code>switchport access vlan 10<\/code> (fa0/2 → 20)`],
  sol:['SW-RDC','SW-ETAGE'].map(n=>({h:`Sur ${n} (configure terminal)`,c:[[`hostname ${n}`,''],['vlan 10',''],['name PROFS',''],['vlan 20',''],['name ELEVES',''],['interface fa0/1',''],['switchport mode access',''],['switchport access vlan 10',''],['interface fa0/2',''],['switchport mode access',''],['switchport access vlan 20',''],['end · copy running-config startup-config','']]})),
  test:`<code>show vlan brief<\/code> sur chaque switch : Fa0/1 dans 10 PROFS, Fa0/2 dans 20 ELEVES.`,
  chk:{dev:['SW-RDC','SW-ETAGE'].map(h=>({h,what:'la sortie de show vlan brief et de show running-config',help:`Sur ${h} : <code>show vlan brief<\/code> puis <code>show running-config<\/code>.`,vlans:[[10,'PROFS'],[20,'ELEVES']],acc:{'fa0/1':10,'fa0/2':20},save:true}))}},
 {id:'trunk',titre:'Les trunks',min:10,notion:'Trunk entre switchs et vers le routeur (fiche VLAN)',
  obj:'Faire passer les deux VLAN entre les étages et vers le routeur.',
  consigne:`<p>Mets en trunk : sur SW-RDC, G0/1 (vers l’étage) et G0/2 (vers le routeur) ; sur SW-ETAGE, G0/1.<\/p>`,
  ind:[`Tout lien qui doit porter plusieurs VLAN est un trunk : entre switchs, et vers le routeur.`,`Trois ports au total, sur deux switchs.`,`SW-RDC : <code>interface range g0/1 - 2<\/code> → <code>switchport mode trunk<\/code> · SW-ETAGE : <code>interface g0/1<\/code> → <code>switchport mode trunk<\/code>`],
  sol:[{h:'Sur SW-RDC',c:[['interface range g0/1 - 2',''],['switchport mode trunk',''],['end · copy running-config startup-config','']]},{h:'Sur SW-ETAGE',c:[['interface g0/1',''],['switchport mode trunk',''],['end · copy running-config startup-config','']]}],
  test:`<code>show interfaces trunk<\/code> : 2 trunks sur SW-RDC, 1 sur SW-ETAGE. PC-PROF1 → <code>ping 10.10.10.2<\/code> répond (après l’étape PC).`,
  chk:{dev:[{h:'SW-RDC',trunk:['g0/1','g0/2'],save:true},{h:'SW-ETAGE',trunk:['g0/1'],save:true}]}},
 {id:'roas',titre:'Le routeur : sous-interfaces',min:15,notion:'Router-on-a-stick (fiche VLAN)',
  obj:'Donner une passerelle à chaque VLAN.',
  consigne:`<p>Routeur <code>R-COLLEGE<\/code> : allume G0/0 ; G0/0.10 en <code>10.10.10.254/24<\/code> (VLAN 10), G0/0.20 en <code>10.10.20.254/24<\/code> (VLAN 20).<\/p>`,
  ind:[`Comme au lab 3 : une sous-interface par VLAN, avec l’étiquette du VLAN et sa passerelle.`,`G0/0 sans adresse mais allumée ; encapsulation avant l’adresse.`,`<code>interface g0/0.10<\/code> → <code>encapsulation dot1Q 10<\/code> → <code>ip address 10.10.10.254 255.255.255.0<\/code>`],
  sol:[{h:'Sur R-COLLEGE (configure terminal)',c:[['hostname R-COLLEGE',''],['interface g0/0',''],['no shutdown',''],['interface g0/0.10',''],['encapsulation dot1Q 10',''],['ip address 10.10.10.254 255.255.255.0',''],['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 10.10.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief<\/code> : G0/0, G0/0.10, G0/0.20 up / up.`,
  chk:{dev:[{h:'R-COLLEGE',subs:{par:'g0/0',l:[[10,'10.10.10.254',24],[20,'10.10.20.254',24]]},save:true}]}},
 {id:'pc',titre:'PC et tests',min:15,notion:'Même VLAN sur deux switchs, routage inter-VLAN',
  obj:'Vérifier les deux types de communication.',
  consigne:`<p>IP fixes des 4 PC (adresses du schéma, /24, passerelle .254 de leur VLAN). Teste PC-PROF2 → PC-PROF1 (même VLAN, autre étage) puis PC-ELEVE2 → PC-PROF1 (autre VLAN).<\/p>`,
  ind:[`Même VLAN à l’autre étage : seul le trunk entre switchs sert. Autre VLAN : le routeur.`,`Si le premier ping échoue : trunk entre switchs ou VLAN mal créé sur un switch. Si seul le second échoue : passerelle, trunk vers le routeur, sous-interfaces.`,`PC-ELEVE2 : 10.10.20.2 / 255.255.255.0 / passerelle 10.10.<b>__<\/b>.254`],
  sol:[{h:'Sur les PC',c:[['PC-PROF1','10.10.10.1 / 255.255.255.0 / passerelle 10.10.10.254'],['PC-ELEVE1','10.10.20.1 / 255.255.255.0 / passerelle 10.10.20.254'],['PC-PROF2','10.10.10.2 / 255.255.255.0 / passerelle 10.10.10.254'],['PC-ELEVE2','10.10.20.2 / 255.255.255.0 / passerelle 10.10.20.254']]}],
  test:`Les deux pings répondent.`,
  chk:{pcs:[{n:'PC-PROF1',ip:'10.10.10.1',p:24,gw:'10.10.10.254'},{n:'PC-ELEVE1',ip:'10.10.20.1',p:24,gw:'10.10.20.254'},{n:'PC-PROF2',ip:'10.10.10.2',p:24,gw:'10.10.10.254'},{n:'PC-ELEVE2',ip:'10.10.20.2',p:24,gw:'10.10.20.254'}],ping:'un ping vers l’autre étage et un vers l’autre VLAN'}}
 ],
 pauses:[],
 memo:[{h:'Plusieurs switchs',c:[['Mêmes VLAN sur chaque switch','Ils ne se propagent pas seuls (sans VTP).'],['switchport mode trunk','Sur chaque lien switch–switch et switch–routeur.'],['Câble croisé','Entre deux switchs.']]},{h:'Routeur',c:[['interface g0/0.X · encapsulation dot1Q X · ip address …','Une sous-interface par VLAN.']]}]
});

/* ============================== LAB 5 : deux routeurs, routage statique ============================== */
L.push({id:'l5',lab:true,num:5,niveau:'2 routeurs',court:'Lab 5 · Routage statique',titre:'Lab 5 : deux sites, une liaison série, des routes statiques',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Pharmacie Duval<\/strong> (fictive) : la pharmacie du <strong>centre<\/strong> et son <strong>annexe<\/strong>, reliées par une liaison série. Chaque site a son routeur 1941 (avec un module série HWIC-2T) et son réseau.<\/p>
<p>Centre : <code>192.168.1.0/24<\/code> ; annexe : <code>192.168.2.0/24<\/code> ; liaison : <code>10.0.0.0/30<\/code> (centre <code>.1<\/code>, côté DCE ; annexe <code>.2<\/code>). Routeurs en <code>.254<\/code> sur leur LAN, PC en <code>.1<\/code>.<\/p>`,
 topo:`  PC-CENTRE --- [R-CENTRE] S0/0/0 (DCE) ===== S0/0/0 [R-ANNEXE] --- PC-ANNEXE
  192.168.1.1    G0/0 .254      10.0.0.0/30         G0/0 .254    192.168.2.1
                       .1                     .2
  (PC branchés directement sur G0/0 avec un câble croisé)`,
 steps:[
 {id:'cab',titre:'Matériel et câblage série',min:8,notion:'Liaison série : module HWIC-2T, côté DCE (TP routage)',
  obj:'Préparer les routeurs et câbler la liaison série.',
  consigne:`<p>Ajoute un module HWIC-2T à chaque routeur. Câble la liaison série S0/0/0 – S0/0/0 avec R-CENTRE côté DCE, et chaque PC directement sur G0/0 de son routeur. Puis réponds aux questions.<\/p>`,
  ind:[`Le module se glisse dans un emplacement vide de l’onglet Physical, routeur éteint.`,`Avec le câble « Serial DCE », le premier équipement cliqué devient le côté DCE (celui qui donne l’horloge). PC–routeur en direct : câble croisé.`,`Physical → interrupteur OFF → glisser <b>HWIC-2T<\/b> → ON · câble Serial <b>DCE<\/b> : cliquer d’abord sur <b>R-______<\/b>`],
  sol:[{h:'Dans Packet Tracer',c:[['Physical : éteindre, glisser HWIC-2T dans un emplacement, rallumer','Ajoute S0/0/0 et S0/0/1.'],['Câble Serial DCE : clic sur R-CENTRE (S0/0/0) puis R-ANNEXE (S0/0/0)','R-CENTRE devient le côté DCE.'],['PC → G0/0 : Copper Cross-Over','PC et routeur en direct : câble croisé.']]}],
  test:`Survole la liaison : une horloge apparaît côté R-CENTRE (DCE).`,
  chk:{quiz:[
   {q:'Quel module donne des ports série au 1941 ?',o:['HWIC-4ESW','HWIC-2T','NM-1FE-TX','WIC-1ENET'],a:1,w:'2T = 2 ports série.'},
   {q:'Avec le câble Serial DCE, qui devient DCE ?',o:['Le 2e équipement cliqué','Le 1er équipement cliqué','Celui qui a le plus petit nom','Les deux'],a:1,w:'le premier cliqué : ici R-CENTRE.'},
   {q:'Câble entre un PC et un routeur, en direct ?',o:['Droit','Croisé','Console','Série'],a:1,w:'PC et routeur se comportent comme deux « hôtes » : câble croisé.'}]}},
 {id:'intf',titre:'Interfaces des deux routeurs',min:17,notion:'Interfaces LAN et série, clock rate côté DCE (cours Routeurs)',
  obj:'Adresser et allumer les interfaces des deux routeurs.',
  consigne:`<p>R-CENTRE : G0/0 <code>192.168.1.254/24<\/code>, S0/0/0 <code>10.0.0.1/30<\/code> avec horloge 128000. R-ANNEXE : G0/0 <code>192.168.2.254/24<\/code>, S0/0/0 <code>10.0.0.2/30<\/code>. Toutes allumées. Noms d’hôte <code>R-CENTRE<\/code> et <code>R-ANNEXE<\/code>.<\/p>`,
  ind:[`Chaque routeur a deux réseaux : son LAN et la liaison. Le côté DCE donne en plus l’horloge.`,`Un /30 s’écrit 255.255.255.252 (4 adresses, 2 utilisables : .1 et .2). clock rate uniquement sur R-CENTRE.`,`<code>interface s0/0/0<\/code> → <code>ip address 10.0.0.1 255.255.255.___<\/code> → <code>clock rate 128000<\/code> → <code>no shutdown<\/code>`],
  sol:[{h:'Sur R-CENTRE',c:[['hostname R-CENTRE',''],['interface g0/0',''],['ip address 192.168.1.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.0.0.1 255.255.255.252',''],['clock rate 128000','Côté DCE seulement.'],['no shutdown',''],['end · copy running-config startup-config','']]},{h:'Sur R-ANNEXE',c:[['hostname R-ANNEXE',''],['interface g0/0',''],['ip address 192.168.2.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.0.0.2 255.255.255.252',''],['no shutdown',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief<\/code> sur chacun : G0/0 et S0/0/0 up / up. Depuis R-CENTRE, <code>ping 10.0.0.2<\/code> répond.`,
  chk:{dev:[{h:'R-CENTRE',ifs:[['g0/0','192.168.1.254',24,{lab:'LAN'}],['s0/0/0','10.0.0.1',30,{lab:'liaison',dce:true}]],save:true},{h:'R-ANNEXE',ifs:[['g0/0','192.168.2.254',24,{lab:'LAN'}],['s0/0/0','10.0.0.2',30,{lab:'liaison',dte:true}]],save:true}]}},
 {id:'pc',titre:'Les PC',min:5,notion:'Passerelle par défaut',
  obj:'Configurer les deux PC.',
  consigne:`<p>PC-CENTRE <code>192.168.1.1/24<\/code>, PC-ANNEXE <code>192.168.2.1/24<\/code>, passerelle = leur routeur. Teste PC-CENTRE → PC-ANNEXE : ça échoue, pourquoi ?<\/p>`,
  ind:[`Chaque PC a pour passerelle le routeur de son site.`,`Le paquet arrive à R-CENTRE… qui ne connaît pas le réseau de l’annexe : il n’est pas branché sur lui.`,`PC-ANNEXE : 192.168.2.1 / 255.255.255.0 / passerelle 192.168.2.<b>___<\/b>`],
  sol:[{h:'Sur les PC',c:[['PC-CENTRE','192.168.1.1 / 255.255.255.0 / passerelle 192.168.1.254'],['PC-ANNEXE','192.168.2.1 / 255.255.255.0 / passerelle 192.168.2.254'],['ping 192.168.2.1 depuis PC-CENTRE','Échec : R-CENTRE n’a pas de route vers 192.168.2.0 (étape suivante).']]}],
  test:`Chaque PC joint sa passerelle ; le ping vers l’autre site échoue (normal à ce stade).`,
  chk:{pcs:[{n:'PC-CENTRE',ip:'192.168.1.1',p:24,gw:'192.168.1.254'},{n:'PC-ANNEXE',ip:'192.168.2.1',p:24,gw:'192.168.2.254'}]}},
 {id:'static',titre:'Les routes statiques',min:15,notion:'Route statique : réseau, masque, prochain saut (cours Routeurs)',
  obj:'Apprendre à chaque routeur le réseau de l’autre site.',
  consigne:`<p>Ajoute sur chaque routeur une route statique vers le LAN de l’autre site, par l’adresse du voisin sur la liaison série.<\/p>`,
  ind:[`Un routeur ne connaît que les réseaux branchés sur lui. Pour l’autre LAN, il faut lui dire : « pour ce réseau, envoie à tel voisin ».`,`Trois informations : le réseau de destination, son masque, et l’adresse du routeur voisin de l’autre côté de la liaison (pas la tienne). Il faut une route dans chaque sens.`,`R-CENTRE : <code>ip route 192.168.2.0 255.255.255.0 10.0.0._<\/code> · R-ANNEXE : <code>ip route 192.168._.0 255.255.255.0 10.0.0._<\/code>`],
  sol:[{h:'Sur R-CENTRE',c:[['ip route 192.168.2.0 255.255.255.0 10.0.0.2','Pour l’annexe : envoyer à R-ANNEXE.'],['end · copy running-config startup-config','']]},{h:'Sur R-ANNEXE',c:[['ip route 192.168.1.0 255.255.255.0 10.0.0.1','Pour le centre : envoyer à R-CENTRE (la route retour).'],['end · copy running-config startup-config','']]}],
  test:`PC-CENTRE → <code>ping 192.168.2.1<\/code> répond ; <code>show ip route<\/code> montre une ligne S sur chaque routeur.`,
  chk:{dev:[{h:'R-CENTRE',routes:[['192.168.2.0',24,'10.0.0.2']],save:true},{h:'R-ANNEXE',routes:[['192.168.1.0',24,'10.0.0.1']],save:true}],ping:'un ping de PC-CENTRE vers PC-ANNEXE',pcsOpt:true,pcsLab:'PC : ping vers l’autre site (facultatif)',pingWhy:'Il faut une route dans chaque sens : le retour aussi.'}},
 {id:'def',titre:'Une route par défaut à l’annexe',min:15,notion:'Route par défaut 0.0.0.0 0.0.0.0 (cours Routeurs)',
  obj:'Simplifier la configuration de l’annexe : tout ce qui n’est pas local part vers le centre.',
  consigne:`<p>L’annexe n’a qu’une sortie : le centre. Remplace sa route statique par une <strong>route par défaut<\/strong> vers R-CENTRE, puis vérifie la table de routage et les pings.<\/p>`,
  ind:[`Une route par défaut couvre « tous les réseaux » : on l’utilise quand il n’y a qu’une seule sortie.`,`Supprime l’ancienne route (même ligne précédée de no), puis ajoute la route avec 0.0.0.0 comme réseau et comme masque.`,`<code>no ip route 192.168.1.0 255.255.255.0 10.0.0.1<\/code> · <code>ip route 0.0.0.0 0.0.0.0 10.0.0._<\/code> · <code>show ip route<\/code> → ligne <b>S*<\/b>`],
  sol:[{h:'Sur R-ANNEXE',c:[['no ip route 192.168.1.0 255.255.255.0 10.0.0.1','Supprime la route précise.'],['ip route 0.0.0.0 0.0.0.0 10.0.0.1','Route par défaut : tout le reste part vers R-CENTRE.'],['end · copy running-config startup-config',''],['show ip route','S* 0.0.0.0/0 via 10.0.0.1 et « Gateway of last resort is 10.0.0.1 ».']]}],
  test:`<code>show ip route<\/code> de R-ANNEXE : une ligne S* ; PC-ANNEXE → <code>ping 192.168.1.1<\/code> répond toujours.`,
  chk:{dev:[{h:'R-ANNEXE',routes:[['192.168.1.0',24,'10.0.0.1',{def:true}]],save:true}],ping:'un ping entre les deux PC',pcsOpt:true,pcsLab:'PC : ping entre les sites (facultatif)'}}
 ],
 pauses:[],
 memo:[{h:'Liaison série',c:[['HWIC-2T, routeur éteint','Ajoute S0/0/0 et S0/0/1.'],['clock rate 128000','Côté DCE seulement.'],['/30 = 255.255.255.252','2 adresses utilisables.']]},{h:'Routes',c:[['ip route RÉSEAU MASQUE PROCHAIN_SAUT','S, une route dans chaque sens.'],['ip route 0.0.0.0 0.0.0.0 PROCHAIN_SAUT','Route par défaut, S*.'],['no ip route …','Supprimer.']]}]
});

window.ECF_DATA.push(...L);
})();

/* Labs d'1 heure (6 à 10). Même format que labs1.js. Entreprises fictives. */
(()=>{
const L=[];
const NAT_DOC=`La notion de NAT/PAT (Inside Local / Inside Global) est dans ton cours NAT/PAT ; les commandes Cisco (<code>ip nat inside<\/code>, <code>ip nat outside<\/code>, <code>ip nat inside source static<\/code>, <code>ip nat inside source list … interface … overload<\/code>, <code>show ip nat translations<\/code>) viennent de la documentation Cisco officielle, guide « Configuring NAT for IP Address Conservation ».`;

/* ============================== LAB 6 : trois routeurs, OSPF ============================== */
const L6IF={M:[['g0/0','172.16.1.254',24,{lab:'LAN Mairie'}],['s0/0/0','10.1.1.1',30,{lab:'vers l’école',dce:true}],['s0/0/1','10.1.1.5',30,{lab:'vers la médiathèque',dce:true}]],
 E:[['g0/0','172.16.2.254',24,{lab:'LAN École'}],['s0/0/0','10.1.1.2',30,{lab:'vers la mairie',dte:true}]],
 B:[['g0/0','172.16.3.254',24,{lab:'LAN Médiathèque'}],['s0/0/0','10.1.1.6',30,{lab:'vers la mairie',dte:true}]]};
L.push({id:'l6',lab:true,num:6,niveau:'3 routeurs',court:'Lab 6 · OSPF',titre:'Lab 6 : trois sites reliés par OSPF',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Mairie de Bellerive<\/strong> (fictive) : la mairie est reliée à l’<strong>école<\/strong> et à la <strong>médiathèque<\/strong> par deux liaisons série. Plutôt que d’écrire des routes à la main, les routeurs s’échangent leurs réseaux avec <strong>OSPF<\/strong> (zone 0).<\/p>
<p>LAN : mairie <code>172.16.1.0/24<\/code>, école <code>172.16.2.0/24<\/code>, médiathèque <code>172.16.3.0/24<\/code> (routeurs en .254, un PC en .1). Liaisons : mairie–école <code>10.1.1.0/30<\/code> (mairie .1, DCE), mairie–médiathèque <code>10.1.1.4/30<\/code> (mairie .5, DCE). Les routeurs ont déjà un module HWIC-2T.<\/p>`,
 topo:`  PC-ECOLE --[R-ECOLE] S0/0/0 ===10.1.1.0/30=== S0/0/0 (DCE) [R-MAIRIE] S0/0/1 (DCE) ===10.1.1.4/30=== S0/0/0 [R-MEDIA]-- PC-MEDIA
  172.16.2.1    G0/0 .254   .2                  .1     G0/0 .254    .5                     .6   G0/0 .254   172.16.3.1
                                                         |
                                                     PC-MAIRIE 172.16.1.1
  (PC branchés directement sur G0/0, câble croisé)`,
 steps:[
 {id:'intf',titre:'Interfaces des trois routeurs',min:20,notion:'Interfaces LAN et série, /30, clock rate (cours Routeurs)',
  obj:'Adresser et allumer toutes les interfaces.',
  consigne:`<p>Câble selon le schéma (R-MAIRIE côté DCE sur ses deux liaisons). Noms <code>R-MAIRIE<\/code>, <code>R-ECOLE<\/code>, <code>R-MEDIA<\/code>. Configure toutes les interfaces du schéma, horloge 128000 sur les côtés DCE, et allume-les.<\/p>`,
  ind:[`Chaque liaison /30 a 2 adresses utilisables : .1/.2 pour la première, .5/.6 pour la seconde. La mairie, côté DCE, donne l’horloge sur ses deux interfaces série.`,`Fais un routeur à la fois. Masque /30 = 255.255.255.252, /24 = 255.255.255.0. clock rate seulement sur R-MAIRIE.`,`R-MAIRIE : <code>interface s0/0/1<\/code> → <code>ip address 10.1.1.5 255.255.255.252<\/code> → <code>clock rate 128000<\/code> → <code>no shutdown<\/code>`],
  sol:[{h:'Sur R-MAIRIE',c:[['hostname R-MAIRIE',''],['interface g0/0',''],['ip address 172.16.1.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.1.1.1 255.255.255.252',''],['clock rate 128000','Côté DCE.'],['no shutdown',''],['interface s0/0/1',''],['ip address 10.1.1.5 255.255.255.252',''],['clock rate 128000',''],['no shutdown',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-ECOLE',c:[['hostname R-ECOLE',''],['interface g0/0',''],['ip address 172.16.2.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.1.1.2 255.255.255.252',''],['no shutdown',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-MEDIA',c:[['hostname R-MEDIA',''],['interface g0/0',''],['ip address 172.16.3.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.1.1.6 255.255.255.252',''],['no shutdown',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief<\/code> : tout en up / up. Depuis R-MAIRIE, <code>ping 10.1.1.2<\/code> et <code>ping 10.1.1.6<\/code> répondent.`,
  chk:{dev:[{h:'R-MAIRIE',ifs:L6IF.M,save:true},{h:'R-ECOLE',ifs:L6IF.E,save:true},{h:'R-MEDIA',ifs:L6IF.B,save:true}]}},
 {id:'ospf',titre:'OSPF dans la zone 0',min:20,notion:'OSPF : router ospf, network + masque générique + area 0 (cours Routeurs)',
  obj:'Faire annoncer par chaque routeur tous ses réseaux.',
  consigne:`<p>Sur chaque routeur, active OSPF (processus 1) et annonce chacun de ses réseaux (LAN et liaisons) dans la zone 0.<\/p>`,
  ind:[`OSPF annonce les réseaux des interfaces que tu « inclus » avec des lignes network. Une ligne par réseau branché sur le routeur, toutes dans la même zone.`,`La ligne network prend le réseau, son masque générique (l’inverse du masque : /24 → 0.0.0.255, /30 → 0.0.0.3) et la zone. Le numéro de processus est local (1 partout, c’est plus simple).`,`<code>router ospf 1<\/code> → <code>network 172.16.1.0 0.0.0.___ area 0<\/code> → <code>network 10.1.1.0 0.0.0._ area 0<\/code> …`],
  sol:[{h:'Sur R-MAIRIE',c:[['router ospf 1',''],['network 172.16.1.0 0.0.0.255 area 0','Son LAN.'],['network 10.1.1.0 0.0.0.3 area 0','Liaison école.'],['network 10.1.1.4 0.0.0.3 area 0','Liaison médiathèque.'],['end · copy running-config startup-config','']]},
   {h:'Sur R-ECOLE',c:[['router ospf 1',''],['network 172.16.2.0 0.0.0.255 area 0',''],['network 10.1.1.0 0.0.0.3 area 0',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-MEDIA',c:[['router ospf 1',''],['network 172.16.3.0 0.0.0.255 area 0',''],['network 10.1.1.4 0.0.0.3 area 0',''],['end · copy running-config startup-config','']]}],
  test:`Messages « Nbr … from LOADING to FULL » sur la console ; <code>show ip ospf neighbor<\/code> : voisins en FULL.`,
  chk:{dev:[{h:'R-MAIRIE',ospf:[['172.16.1.0',24],['10.1.1.0',30],['10.1.1.4',30]],save:true},{h:'R-ECOLE',ospf:[['172.16.2.0',24],['10.1.1.0',30]],save:true},{h:'R-MEDIA',ospf:[['172.16.3.0',24],['10.1.1.4',30]],save:true}]}},
 {id:'pc',titre:'PC et tests de bout en bout',min:10,notion:'Passerelle, ping entre sites',
  obj:'Vérifier que les trois sites communiquent.',
  consigne:`<p>IP fixes : PC-MAIRIE <code>172.16.1.1<\/code>, PC-ECOLE <code>172.16.2.1<\/code>, PC-MEDIA <code>172.16.3.1<\/code>, /24, passerelle .254. Teste PC-ECOLE → PC-MEDIA (il traverse la mairie).<\/p>`,
  ind:[`Chaque PC a pour passerelle le routeur de son site.`,`Si le ping échoue : sur R-ECOLE, la table de routage contient-elle une ligne O vers 172.16.3.0 ?`,`PC-ECOLE : 172.16.2.1 / 255.255.255.0 / passerelle 172.16.2.<b>___<\/b>`],
  sol:[{h:'Sur les PC',c:[['PC-MAIRIE','172.16.1.1 / 255.255.255.0 / passerelle 172.16.1.254'],['PC-ECOLE','172.16.2.1 / 255.255.255.0 / passerelle 172.16.2.254'],['PC-MEDIA','172.16.3.1 / 255.255.255.0 / passerelle 172.16.3.254']]}],
  test:`PC-ECOLE → <code>ping 172.16.3.1<\/code> répond ; <code>tracert 172.16.3.1<\/code> passe par 10.1.1.1.`,
  chk:{pcs:[{n:'PC-MAIRIE',ip:'172.16.1.1',p:24,gw:'172.16.1.254'},{n:'PC-ECOLE',ip:'172.16.2.1',p:24,gw:'172.16.2.254'},{n:'PC-MEDIA',ip:'172.16.3.1',p:24,gw:'172.16.3.254'}],ping:'un ping de l’école vers la médiathèque',pingWhy:'Regarde show ip route sur chaque routeur : il faut des lignes O vers les LAN des autres sites.'}},
 {id:'verif',titre:'Vérifier OSPF comme devant le jury',min:10,notion:'show ip route (O, DA 110), show ip ospf neighbor',
  obj:'Lire la table de routage et les voisins.',
  consigne:`<p>Sur R-ECOLE, affiche la table de routage et les voisins OSPF. Explique : que veut dire « O », et que représentent les deux nombres entre crochets ?<\/p>`,
  ind:[`Deux commandes show : les routes, et les voisins du protocole.`,`Dans la table, O = appris par OSPF ; entre crochets : [distance administrative / métrique (coût)].`,`<code>show ip route<\/code> · <code>show ip ospf ________<\/code>`],
  sol:[{h:'Sur R-ECOLE (#)',c:[['show ip route','O 172.16.1.0/24 et O 172.16.3.0/24 [110/x] via 10.1.1.1 : appris par OSPF ; 110 = distance administrative d’OSPF, x = coût.'],['show ip ospf neighbor','Un voisin (R-MAIRIE) en FULL.']]}],
  test:`Deux routes O vers les autres LAN, et un voisin FULL.`,
  chk:{dev:[{h:'R-ECOLE',what:'la sortie de show ip route',help:'Sur R-ECOLE : <code>show ip route<\/code> (et <code>show ip ospf neighbor<\/code>).',rtNeed:[['O','172.16.1.0',24],['O','172.16.3.0',24],['C','172.16.2.0',24]]}]}}
 ],
 pauses:[],
 memo:[{h:'OSPF',c:[['router ospf 1','Processus local.'],['network RÉSEAU MASQUE_GÉNÉRIQUE area 0','Une ligne par réseau du routeur.'],['/24 → 0.0.0.255 · /30 → 0.0.0.3','Masque générique = 255.255.255.255 − masque.'],['show ip ospf neighbor · show ip route','FULL ; routes O [110/coût].']]}]
});

/* ============================== LAB 7 : DHCP pour deux VLAN ============================== */
L.push({id:'l7',lab:true,num:7,niveau:'VLAN, routeur et DHCP',court:'Lab 7 · DHCP',titre:'Lab 7 : un serveur DHCP dans chaque VLAN',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Clinique des Tilleuls<\/strong> (fictive) : les <strong>soignants<\/strong> (VLAN 10) et l’<strong>accueil<\/strong> (VLAN 20). Les PC ne doivent plus être configurés à la main : ils reçoivent leur adresse par <strong>DHCP<\/strong>, d’un serveur placé dans leur VLAN. Un serveur DNS (IP fixe) est dans le VLAN 10.<\/p>
<p>VLAN 10 SOIGNANTS <code>192.168.10.0/24<\/code>, VLAN 20 ACCUEIL <code>192.168.20.0/24<\/code> ; passerelles .254 ; SRV-DNS <code>192.168.10.10<\/code> ; adresses .1 à .10 de chaque réseau réservées (jamais distribuées).<\/p>`,
 topo:`        [R-CLINIQUE] 1941
             | G0/0 (.10 et .20)
             | G0/1 trunk
        [SW-CLINIQUE] 2960
   Fa0/1   Fa0/2   Fa0/3     |  Fa0/11   Fa0/12   Fa0/13
   PC-S1   PC-S2   SRV-DNS   |  PC-A1    PC-A2    SRV-ACC
   VLAN 10 SOIGNANTS (DHCP)  |  VLAN 20 ACCUEIL (DHCP)
   SRV-DNS 192.168.10.10 et SRV-ACC 192.168.20.10 (fixes, serveurs DHCP)`,
 steps:[
 {id:'sw',titre:'Le switch : VLAN, ports et trunk',min:15,notion:'VLAN, ports access, trunk (fiche VLAN)',
  obj:'Préparer le switch.',
  consigne:`<p>Câble selon le schéma. Switch <code>SW-CLINIQUE<\/code> : VLAN 10 <code>SOIGNANTS<\/code> (Fa0/1, Fa0/2, Fa0/3) et VLAN 20 <code>ACCUEIL<\/code> (Fa0/11, Fa0/12), en access ; G0/1 en trunk.<\/p>`,
  ind:[`Comme au lab 3, avec un port de plus dans le VLAN 10 pour le serveur.`,`interface range permet de régler Fa0/1 à Fa0/3 d’un coup.`,`<code>interface range fa0/1 - 3<\/code> → <code>switchport mode access<\/code> → <code>switchport access vlan 10<\/code> · <code>interface g0/1<\/code> → <code>switchport mode trunk<\/code>`],
  sol:[{h:'Sur SW-CLINIQUE',c:[['hostname SW-CLINIQUE',''],['vlan 10',''],['name SOIGNANTS',''],['vlan 20',''],['name ACCUEIL',''],['interface range fa0/1 - 3',''],['switchport mode access',''],['switchport access vlan 10',''],['interface range fa0/11 - 12',''],['switchport mode access',''],['switchport access vlan 20',''],['interface g0/1',''],['switchport mode trunk',''],['end · copy running-config startup-config','']]}],
  test:`<code>show vlan brief<\/code> et <code>show interfaces trunk<\/code> conformes au schéma.`,
  chk:{dev:[{h:'SW-CLINIQUE',what:'la sortie de show vlan brief et de show running-config',help:'Sur le switch : <code>show vlan brief<\/code> puis <code>show running-config<\/code>.',vlans:[[10,'SOIGNANTS'],[20,'ACCUEIL']],acc:{'fa0/1':10,'fa0/2':10,'fa0/3':10,'fa0/11':20,'fa0/12':20},trunk:['g0/1'],save:true}]}},
 {id:'roas',titre:'Le routeur : sous-interfaces',min:10,notion:'Router-on-a-stick (fiche VLAN)',
  obj:'Donner une passerelle à chaque VLAN.',
  consigne:`<p>Routeur <code>R-CLINIQUE<\/code> : G0/0 allumée ; G0/0.10 <code>192.168.10.254/24<\/code>, G0/0.20 <code>192.168.20.254/24<\/code>.<\/p>`,
  ind:[`Une sous-interface par VLAN, avec l’étiquette du VLAN et la passerelle.`,`Encapsulation avant l’adresse ; G0/0 allumée.`,`<code>interface g0/0.20<\/code> → <code>encapsulation dot1Q 20<\/code> → <code>ip address 192.168.20.254 255.255.255.0<\/code>`],
  sol:[{h:'Sur R-CLINIQUE',c:[['hostname R-CLINIQUE',''],['interface g0/0',''],['no shutdown',''],['interface g0/0.10',''],['encapsulation dot1Q 10',''],['ip address 192.168.10.254 255.255.255.0',''],['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 192.168.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`G0/0.10 et G0/0.20 up / up.`,
  chk:{dev:[{h:'R-CLINIQUE',subs:{par:'g0/0',l:[[10,'192.168.10.254',24],[20,'192.168.20.254',24]]},save:true}]}},
 {id:'dhcp',titre:'Un serveur DHCP par VLAN',min:20,notion:'Serveur DHCP réglé dans sa fenêtre Services : pool, passerelle (option 3), DNS (option 6), première adresse, masque, nombre d’adresses (cours DHCP)',
  obj:'Faire distribuer une adresse, une passerelle et un DNS à chaque VLAN, depuis un serveur placé dans ce VLAN.',
  consigne:`<p>Donne au serveur SRV-DNS son IP fixe <code>192.168.10.10/24<\/code> (passerelle .254). Il sera aussi le serveur DHCP du VLAN 10. Ajoute <strong>SRV-ACC<\/strong> sur Fa0/13 du switch (port en access VLAN 20), IP fixe <code>192.168.20.10/24<\/code>, passerelle .254 : c’est le serveur DHCP du VLAN 20.<\/p><p>Sur chaque serveur : Services > DHCP, Service On, un pool pour son VLAN : passerelle .254, DNS 192.168.10.10, adresses à partir de .11 (les .1 à .10 restent pour les IP fixes). <strong>Rien à taper sur le routeur.<\/strong><\/p><p>Pourquoi un serveur par réseau : un PC qui cherche une adresse envoie un broadcast (un message à tout son réseau local). Le routeur ne le laisse pas passer : le serveur doit donc être dans le même réseau (le même VLAN) que les PC.<\/p>`,
  ind:[`Un serveur par VLAN, chacun dans le VLAN qu’il sert. Pour chaque pool : passerelle, DNS, première adresse, masque, nombre d’adresses.`,`Serveur › Services › DHCP (à gauche) › Service On. Modifie « serverPool » : Default Gateway, DNS Server, Start IP Address, Subnet Mask, Maximum Number of Users, puis Save.`,`SRV-DNS : Start IP 192.168.10.___, masque 255.255.255.___, ___ adresses (jusqu’à .253). SRV-ACC : Start IP 192.168.20.___. Switch : <code>interface fa0/13<\/code> → <code>switchport access vlan __<\/code>`],
  sol:[{h:'Sur SW-CLINIQUE',c:[['interface fa0/13',''],['switchport mode access',''],['switchport access vlan 20','Le port de SRV-ACC dans le VLAN 20.'],['end · copy running-config startup-config','']]},
   {h:'SRV-DNS (VLAN 10)',c:[['Desktop › IP Configuration : 192.168.10.10 / 255.255.255.0 / 192.168.10.254','IP fixe.'],['SRV-DNS > Services > DHCP : Service On',''],['Pool Name : SOIGNANTS (en modifiant serverPool), puis Default Gateway : 192.168.10.254','Passerelle donnée aux PC (option 3).'],['DNS Server : 192.168.10.10','Serveur DNS donné aux PC (option 6).'],['Start IP Address : 192.168.10.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.10.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.10.11 à 192.168.10.253.']]},
   {h:'SRV-ACC (VLAN 20)',c:[['Desktop › IP Configuration : 192.168.20.10 / 255.255.255.0 / 192.168.20.254','IP fixe.'],['SRV-ACC > Services > DHCP : Service On',''],['Pool Name : ACCUEIL (en modifiant serverPool), puis Default Gateway : 192.168.20.254','Passerelle donnée aux PC (option 3).'],['DNS Server : 192.168.10.10','Serveur DNS donné aux PC (option 6).'],['Start IP Address : 192.168.20.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.20.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.20.11 à 192.168.20.253.']]}],
  test:`Un PC de chaque VLAN passé en DHCP reçoit .11, la passerelle .254 de son VLAN et le DNS 192.168.10.10. Le réglage des serveurs ne se voit pas dans un show : colle l’<code>ipconfig /all<\/code> des PC.`,
  chk:{dhcp:[{net:'192.168.10.0',p:24,gw:'192.168.10.254',dns:'192.168.10.10',ex:['192.168.10.1','192.168.10.10']},{net:'192.168.20.0',p:24,gw:'192.168.20.254',dns:'192.168.10.10',ex:['192.168.20.1','192.168.20.10']}],pcsLab:'Un PC de chaque VLAN en DHCP : ipconfig /all'}},
 {id:'pc',titre:'Les PC en DHCP',min:15,notion:'Client DHCP : ipconfig /all, /renew, APIPA 169.254 (cours DHCP)',
  obj:'Passer les PC en DHCP et vérifier ce qu’ils reçoivent.',
  consigne:`<p>Passe les 4 PC en DHCP. Sur un PC de chaque VLAN : <code>ipconfig /all<\/code>, puis ping du serveur DNS (192.168.10.10) et d’un PC de l’autre VLAN.<\/p>`,
  ind:[`Un PC en DHCP demande tout seul : adresse, masque, passerelle, DNS.`,`Desktop › IP Configuration › DHCP. Si l’adresse commence par 169.254, aucun serveur n’a répondu : vérifie le serveur DHCP de son VLAN (Service On, pool) et le port du serveur.`,`<code>ipconfig /all<\/code> → IPv4 192.168.__.11 et plus, passerelle .254, DNS 192.168.10.10 · <code>ping 192.168.10.10<\/code>`],
  sol:[{h:'Sur les PC',c:[['Desktop › IP Configuration › DHCP','« DHCP request successful ».'],['Command Prompt : ipconfig /all','Adresse à partir de .11, passerelle .254 de son VLAN, DNS 192.168.10.10.'],['ping 192.168.10.10','Le serveur répond (depuis les deux VLAN).']]}],
  test:`Les PC ont une adresse à partir de .11, la bonne passerelle et le DNS ; les pings répondent.`,
  chk:{dhcp:[{net:'192.168.10.0',p:24,gw:'192.168.10.254',dns:'192.168.10.10',ex:['192.168.10.1','192.168.10.10']},{net:'192.168.20.0',p:24,gw:'192.168.20.254',dns:'192.168.10.10',ex:['192.168.20.1','192.168.20.10']}],pcsLab:'PC : ipconfig /all, puis ping',ping:'un ping vers le serveur DNS'}}
 ],
 pauses:[],
 memo:[{h:'DHCP (serveur)',c:[['Serveur › Services › DHCP : Service On','Active le service.'],['Default Gateway · DNS Server · Start IP Address · Subnet Mask · Maximum Number of Users · Save','Un pool par réseau.'],['Un serveur dans chaque VLAN','Le broadcast DHCP ne traverse pas le routeur.']]},{h:'Client',c:[['ipconfig /all · /release · /renew','Voir, rendre, redemander.'],['169.254.x.x','Aucun serveur DHCP n’a répondu.']]}]
});

/* ============================== LAB 8 : NAT statique et PAT (guidé) ============================== */
const L8R={ifs:[['g0/0','192.168.50.254',24,{lab:'LAN'}],['g0/1','203.0.113.1',29,{lab:'vers le fournisseur'}]]};
L.push({id:'l8',lab:true,num:8,niveau:'NAT et PAT (guidé)',court:'Lab 8 · NAT + PAT guidé',titre:'Lab 8 : NAT statique et PAT, pas à pas',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Agence Horizon Voyages<\/strong> (fictive) a un réseau privé <code>192.168.50.0/24<\/code> : deux PC et un serveur web <strong>SRV-WEB<\/strong> (<code>192.168.50.10<\/code>). Son fournisseur d’accès lui donne le petit bloc public <code>203.0.113.0/29<\/code>.<\/p>
<p>Objectifs : 1) les PC sortent sur Internet en partageant l’adresse publique du routeur (<strong>PAT<\/strong>) ; 2) le serveur web est joignable depuis Internet sur une adresse publique fixe, <code>203.0.113.3<\/code> (<strong>NAT statique<\/strong>). « Internet » est simulé par le routeur du fournisseur R-FAI et son interface Loopback 0 (<code>198.51.100.1<\/code>). Ces plages sont réservées aux exemples de documentation.<\/p>`,
 topo:`  PC1 .1 ─┐                                         203.0.113.0/29
  PC2 .2 ─┼─ [SW-HORIZON] ── G0/0 [R-HORIZON] G0/1 ══════════════ G0/0 [R-FAI]  Lo0 198.51.100.1
  SRV-WEB ┘   192.168.50.0/24   .254           .1        (croisé)  .6          (« Internet »)
  .10                                    publique du serveur : .3`,
 steps:[
 {id:'prep',titre:'Préparer le réseau et « Internet »',min:12,notion:'Adresses privées / publiques, route par défaut (cours NAT/PAT, cours Routeurs)',
  obj:'Construire la topologie et donner au routeur sa sortie vers le fournisseur.',
  guide:{
   role:`<p>Les adresses <code>192.168.x.x<\/code> sont <strong>privées<\/strong> : elles ne sont jamais routées sur Internet. Pour sortir, le routeur de l’agence devra remplacer l’adresse privée par une adresse <strong>publique<\/strong> : c’est la <strong>NAT<\/strong> (traduction d’adresses). Avant cela, on construit le réseau et la sortie vers le fournisseur.<\/p>`,
   demarche:[
    {h:'Dans Packet Tracer',c:[['2 routeurs 1941 (R-HORIZON, R-FAI), 1 switch 2960, 2 PC, 1 serveur (SRV-WEB)',''],['Câbles droits : PC, serveur et R-HORIZON G0/0 sur le switch',''],['Câble croisé : R-HORIZON G0/1 → R-FAI G0/0','Routeur à routeur en cuivre.']]},
    {h:'Sur R-FAI (le fournisseur)',c:[['enable · configure terminal · hostname R-FAI',''],['interface g0/0',''],['ip address 203.0.113.6 255.255.255.248','Le /29 du client : 8 adresses (.0 à .7), 6 utilisables.'],['no shutdown',''],['interface loopback 0','Interface virtuelle, toujours active.'],['ip address 198.51.100.1 255.255.255.0','Simule un serveur sur Internet. R-FAI ne connaît pas 192.168.50.0 : comme sur Internet.']]},
    {h:'Sur R-HORIZON',c:[['hostname R-HORIZON',''],['interface g0/0',''],['ip address 192.168.50.254 255.255.255.0',''],['no shutdown',''],['interface g0/1',''],['ip address 203.0.113.1 255.255.255.248','Adresse publique du routeur.'],['no shutdown',''],['exit',''],['ip route 0.0.0.0 0.0.0.0 203.0.113.6','Route par défaut : tout le reste part vers le fournisseur.']]},
    {h:'Sur les PC et le serveur',c:[['PC1','192.168.50.1 / 255.255.255.0 / passerelle 192.168.50.254'],['PC2','192.168.50.2 / 255.255.255.0 / passerelle 192.168.50.254'],['SRV-WEB','192.168.50.10 / 255.255.255.0 / passerelle 192.168.50.254 (Services › HTTP : On)']]}],
   verif:[['PC1 : ping 192.168.50.254','La passerelle répond.'],['PC1 : ping 198.51.100.1','Échec : le paquet arrive chez R-FAI avec une source privée, et R-FAI ne sait pas lui répondre. C’est ce que la NAT va régler.']],
   doc:NAT_DOC},
  consigne:`<p>Fais la démarche ci-dessus, puis vérifie ta configuration avec « Vérifier ma réponse ».<\/p>`,
  ind:[`Trois blocs : les câbles, les adresses des deux routeurs, la route par défaut de R-HORIZON.`,`Un /29 s’écrit 255.255.255.248. La route par défaut part vers l’adresse de R-FAI.`,`<code>ip route 0.0.0.0 0.0.0.0 203.0.113._<\/code>`],
  sol:[{h:'Sur R-HORIZON',c:[['interface g0/0 · ip address 192.168.50.254 255.255.255.0 · no shutdown',''],['interface g0/1 · ip address 203.0.113.1 255.255.255.248 · no shutdown',''],['ip route 0.0.0.0 0.0.0.0 203.0.113.6','']]},{h:'Sur R-FAI',c:[['interface g0/0 · ip address 203.0.113.6 255.255.255.248 · no shutdown',''],['interface loopback 0 · ip address 198.51.100.1 255.255.255.0','']]}],
  test:`R-HORIZON → <code>ping 203.0.113.6<\/code> répond ; PC1 → <code>ping 198.51.100.1<\/code> échoue (normal avant la NAT).`,
  chk:{dev:[{h:'R-HORIZON',ifs:L8R.ifs,routes:[['198.51.100.0',24,'203.0.113.6',{def:true}]]},{h:'R-FAI',ifs:[['g0/0','203.0.113.6',29],['lo0','198.51.100.1',24,{noup:true,lab:'« Internet »'}]]}]}},
 {id:'pat',titre:'PAT guidé : les PC sortent sur Internet',min:18,notion:'PAT (overload) : plusieurs postes, une adresse publique, distingués par les ports (cours NAT/PAT)',
  obj:'Faire partager l’adresse publique du routeur à tous les postes.',
  guide:{
   role:`<p>La <strong>PAT<\/strong> (traduction d’adresse et de port, mot-clé <code>overload<\/code>) remplace l’adresse source privée de chaque paquet par l’adresse publique du routeur, et garde l’association dans une table : <strong>Inside local<\/strong> (l’adresse privée du PC) → <strong>Inside global<\/strong> (l’adresse publique, avec un numéro de port pour distinguer les postes). C’est ce que fait ta box à la maison.<\/p><p>Il faut dire au routeur 3 choses : quelles interfaces sont côté privé (<em>inside<\/em>) et côté Internet (<em>outside<\/em>), quelles adresses traduire (une liste d’accès), et en quelle adresse les traduire.<\/p>`,
   demarche:[{h:'Sur R-HORIZON (configure terminal)',c:[
    ['access-list 1 permit 192.168.50.0 0.0.0.255','Liste des adresses à traduire : tout le LAN (masque générique, comme pour OSPF).'],
    ['interface g0/0',''],['ip nat inside','Côté réseau privé.'],
    ['interface g0/1',''],['ip nat outside','Côté Internet.'],['exit',''],
    ['ip nat inside source list 1 interface g0/1 overload','« Traduis les sources de la liste 1 en l’adresse de G0/1, en partageant (overload) ». '],
    ['end · copy running-config startup-config','']]}],
   verif:[['PC1 puis PC2 : ping 198.51.100.1','Ça répond.'],['R-HORIZON : show ip nat translations','Juste après les pings : lignes icmp, Inside global 203.0.113.1:x et Inside local 192.168.50.1:x / .2:x. Même adresse publique pour les deux PC, ports différents.']],
   doc:NAT_DOC},
  consigne:`<p><strong>À toi de jouer :<\/strong> après la démarche, fais pinguer 198.51.100.1 par PC1 et PC2, puis affiche la table de traduction. Explique à voix haute la différence entre Inside local et Inside global.<\/p>`,
  ind:[`Trois réglages : inside/outside sur les interfaces, la liste des adresses, la règle de traduction.`,`La liste d’accès prend un masque générique (0.0.0.255 pour un /24). La règle utilise l’interface G0/1 et le mot overload.`,`<code>access-list 1 permit 192.168.50.0 0.0.0.___<\/code> · <code>ip nat ______<\/code> / <code>ip nat _______<\/code> · <code>ip nat inside source list 1 interface g0/1 ________<\/code>`],
  sol:[{h:'Sur R-HORIZON',c:[['access-list 1 permit 192.168.50.0 0.0.0.255',''],['interface g0/0',''],['ip nat inside',''],['interface g0/1',''],['ip nat outside',''],['exit',''],['ip nat inside source list 1 interface g0/1 overload',''],['end · copy running-config startup-config','']]}],
  test:`Les pings vers 198.51.100.1 répondent ; <code>show ip nat translations<\/code> montre 203.0.113.1 comme Inside global pour les deux PC.`,
  chk:{dev:[{h:'R-HORIZON',nat:{in:['g0/0'],out:'g0/1',pat:[['192.168.50.0',24]]},save:true}],ping:'un ping de PC1 vers 198.51.100.1',pcsLab:'PC : ping 198.51.100.1',pingWhy:'Vérifie ip nat inside / outside, la liste 1 et la règle overload, puis la route par défaut.'}},
 {id:'stat',titre:'NAT statique guidé : publier le serveur web',min:15,notion:'NAT statique : une adresse privée ↔ une adresse publique fixe (cours NAT/PAT)',
  obj:'Rendre SRV-WEB joignable depuis Internet sur 203.0.113.3.',
  guide:{
   role:`<p>La PAT ne marche que dans un sens : un PC de l’agence ouvre la connexion. Pour qu’un client sur Internet puisse joindre le <strong>serveur<\/strong>, il lui faut une adresse publique <strong>fixe<\/strong>, toujours associée à la même adresse privée : c’est la <strong>NAT statique<\/strong>. Ici : <code>192.168.50.10<\/code> (Inside local) ↔ <code>203.0.113.3<\/code> (Inside global). Le routeur répond à la place du serveur pour l’adresse 203.0.113.3 sur le réseau du fournisseur.<\/p>`,
   demarche:[{h:'Sur R-HORIZON (configure terminal)',c:[
    ['ip nat inside source static 192.168.50.10 203.0.113.3','Association fixe, dans les deux sens. Les interfaces inside / outside sont déjà marquées.'],
    ['end · copy running-config startup-config','']]}],
   verif:[['R-FAI : ping 203.0.113.3','Ça répond : c’est le serveur, traduit par R-HORIZON.'],['Pour le fun : sur R-FAI il n’y a pas de navigateur, mais un PC branché côté fournisseur pourrait ouvrir http://203.0.113.3',''],['R-HORIZON : show ip nat translations','Une ligne fixe « --- 203.0.113.3 192.168.50.10 --- --- » (toujours présente), plus les lignes du ping.']],
   doc:NAT_DOC},
  consigne:`<p><strong>À toi de jouer :<\/strong> après la démarche, depuis R-FAI, <code>ping 203.0.113.3<\/code>, puis affiche la table de traduction de R-HORIZON. Pourquoi la ligne du serveur reste-t-elle même sans trafic ?<\/p>`,
  ind:[`Une seule commande : elle associe l’adresse privée du serveur à son adresse publique.`,`Mode configuration globale ; d’abord l’adresse privée (inside local), puis la publique (inside global).`,`<code>ip nat inside source ______ 192.168.50.10 203.0.113._<\/code>`],
  sol:[{h:'Sur R-HORIZON',c:[['ip nat inside source static 192.168.50.10 203.0.113.3','Traduction fixe du serveur.'],['end · copy running-config startup-config','']]}],
  test:`R-FAI → <code>ping 203.0.113.3<\/code> répond ; la ligne statique apparaît dans <code>show ip nat translations<\/code>.`,
  chk:{dev:[{h:'R-HORIZON',nat:{in:['g0/0'],out:'g0/1',stat:[['192.168.50.10','203.0.113.3']]},save:true}],ping:'le ping de R-FAI vers 203.0.113.3',pcsOpt:true,pcsLab:'R-FAI : ping 203.0.113.3 (facultatif)'}},
 {id:'toi',titre:'À toi de jouer : un 2e serveur et un 2e réseau',min:15,notion:'NAT statique et liste d’accès de la PAT',
  obj:'Appliquer seul ce que tu viens de faire.',
  consigne:`<p>L’agence ajoute : 1) un serveur de messagerie <strong>SRV-MAIL<\/strong> en <code>192.168.50.11<\/code>, à publier sur <code>203.0.113.4<\/code> ; 2) un réseau Wi-Fi invités <code>192.168.60.0/24<\/code> (sur G0/2 du routeur, en .254), qui doit sortir sur Internet par la même PAT. Configure R-HORIZON (et le serveur).<\/p>`,
  ind:[`Deux ajouts : une 2e traduction fixe, et un 2e réseau dans la liste des adresses traduites. Le nouveau réseau arrive par une nouvelle interface : de quel côté est-elle ?`,`Ajoute une ligne à la même liste d’accès 1 ; la règle PAT ne change pas. G0/2 reçoit son adresse, no shutdown et ip nat inside.`,`<code>ip nat inside source static 192.168.50.11 203.0.113._<\/code> · <code>access-list 1 permit 192.168.60.0 0.0.0.255<\/code> · <code>interface g0/2<\/code> → <code>ip address 192.168.60.254 255.255.255.0<\/code> → <code>ip nat ______<\/code> → <code>no shutdown<\/code>`],
  sol:[{h:'Sur R-HORIZON',c:[['ip nat inside source static 192.168.50.11 203.0.113.4','Publie SRV-MAIL.'],['access-list 1 permit 192.168.60.0 0.0.0.255','Le réseau invités sera traduit aussi.'],['interface g0/2',''],['ip address 192.168.60.254 255.255.255.0',''],['ip nat inside','Côté privé.'],['no shutdown',''],['end · copy running-config startup-config','']]},{h:'Sur SRV-MAIL',c:[['IP Configuration','192.168.50.11 / 255.255.255.0 / passerelle 192.168.50.254']]}],
  test:`R-FAI → <code>ping 203.0.113.4<\/code> répond ; un PC branché sur G0/2 (192.168.60.1, passerelle .254) joint 198.51.100.1.`,
  chk:{dev:[{h:'R-HORIZON',ifs:[['g0/2','192.168.60.254',24,{lab:'réseau invités'}]],nat:{in:['g0/0','g0/2'],out:'g0/1',stat:[['192.168.50.10','203.0.113.3'],['192.168.50.11','203.0.113.4']],pat:[['192.168.50.0',24],['192.168.60.0',24]]},save:true}]}}
 ],
 pauses:[],
 memo:[{h:'NAT / PAT',c:[['ip nat inside / ip nat outside','Sur l’interface côté privé / côté Internet.'],['access-list 1 permit RÉSEAU MASQUE_GÉNÉRIQUE','Adresses à traduire (PAT).'],['ip nat inside source list 1 interface g0/1 overload','PAT : tous derrière l’adresse de G0/1.'],['ip nat inside source static PRIVÉE PUBLIQUE','NAT statique : publier un serveur.'],['show ip nat translations','Inside local → Inside global.']]}]
});

/* ============================== LAB 9 : HSRP ============================== */
L.push({id:'l9',lab:true,num:9,niveau:'2 routeurs, HSRP (guidé)',court:'Lab 9 · HSRP',titre:'Lab 9 : une passerelle de secours avec HSRP',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Cabinet Arnaud<\/strong> (fictif) ne veut plus perdre le réseau quand son routeur tombe. Deux routeurs partagent une <strong>passerelle virtuelle<\/strong> <code>192.168.30.254<\/code> : si le principal tombe, le secours prend le relais sans toucher aux PC.<\/p>
<p>Réseau <code>192.168.30.0/24<\/code> : R-PRINCIPAL <code>.252<\/code>, R-SECOURS <code>.253<\/code>, passerelle virtuelle <code>.254<\/code> (groupe HSRP 1), PC <code>.1<\/code> et <code>.2<\/code>.<\/p>`,
 topo:`   [R-PRINCIPAL] .252        [R-SECOURS] .253
         G0/0 |                   | G0/0
        Fa0/23|                   |Fa0/24
              +---[SW-ARNAUD]-----+       passerelle virtuelle : 192.168.30.254
                  Fa0/1   Fa0/2
                  PC1 .1  PC2 .2`,
 steps:[
 {id:'intf',titre:'Les deux routeurs et les PC',min:12,notion:'Interfaces LAN, passerelle des PC',
  obj:'Mettre en place le réseau de base.',
  consigne:`<p>Câble selon le schéma (câbles droits). R-PRINCIPAL G0/0 <code>192.168.30.252/24<\/code>, R-SECOURS G0/0 <code>192.168.30.253/24<\/code>, allumées. PC1 <code>.1<\/code> et PC2 <code>.2<\/code>, /24, passerelle <code>192.168.30.254<\/code> (elle ne répond pas encore : normal).<\/p>`,
  ind:[`Chaque routeur a sa propre adresse réelle ; les PC, eux, utiliseront l’adresse virtuelle comme passerelle.`,`Configure chaque G0/0 (adresse, no shutdown) et nomme les routeurs.`,`<code>interface g0/0<\/code> → <code>ip address 192.168.30.25_ 255.255.255.0<\/code> → <code>no shutdown<\/code>`],
  sol:[{h:'Sur R-PRINCIPAL',c:[['hostname R-PRINCIPAL',''],['interface g0/0',''],['ip address 192.168.30.252 255.255.255.0',''],['no shutdown','']]},{h:'Sur R-SECOURS',c:[['hostname R-SECOURS',''],['interface g0/0',''],['ip address 192.168.30.253 255.255.255.0',''],['no shutdown','']]},{h:'Sur les PC',c:[['PC1','192.168.30.1 / 255.255.255.0 / passerelle 192.168.30.254'],['PC2','192.168.30.2 / 255.255.255.0 / passerelle 192.168.30.254']]}],
  test:`PC1 → <code>ping 192.168.30.252<\/code> et <code>.253<\/code> répondent ; <code>ping 192.168.30.254<\/code> échoue (pas encore de HSRP).`,
  chk:{dev:[{h:'R-PRINCIPAL',ifs:[['g0/0','192.168.30.252',24]]},{h:'R-SECOURS',ifs:[['g0/0','192.168.30.253',24]]}],pcs:[{n:'PC1',ip:'192.168.30.1',p:24,gw:'192.168.30.254'},{n:'PC2',ip:'192.168.30.2',p:24,gw:'192.168.30.254'}],pcsOpt:true}},
 {id:'hsrp',titre:'HSRP guidé',min:20,notion:'HSRP : groupe, adresse virtuelle, priorité, preempt (TP 2.4.3.4)',
  obj:'Créer la passerelle virtuelle partagée par les deux routeurs.',
  guide:{
   role:`<p><strong>HSRP<\/strong> fait travailler deux routeurs en équipe : un <strong>actif<\/strong> répond pour l’adresse virtuelle (192.168.30.254), l’autre est en <strong>veille<\/strong> (standby) et surveille. Si l’actif tombe, le standby devient actif en quelques secondes. Le routeur actif est celui qui a la plus haute <strong>priorité<\/strong> (100 par défaut) ; avec <strong>preempt<\/strong>, il reprend sa place quand il revient.<\/p>`,
   demarche:[{h:'Sur R-PRINCIPAL (configure terminal)',c:[
    ['interface g0/0',''],['standby 1 ip 192.168.30.254','Groupe 1, adresse virtuelle = passerelle des PC.'],['standby 1 priority 150','Plus haute que 100 : il sera actif.'],['standby 1 preempt','Reprend le rôle actif après une panne.'],['end · copy running-config startup-config','']]}],
   verif:[['R-PRINCIPAL : show standby brief','State Active, Virtual IP 192.168.30.254.'],['PC1 : ping 192.168.30.254','La passerelle virtuelle répond.']],
   doc:`Commandes du TP 2.4.3.4 « Configuration des protocoles HSRP et GLBP » (partie 2), vérifiées sur la documentation Cisco (guide « Configuring HSRP »).`},
  consigne:`<p><strong>À toi de jouer :<\/strong> configure R-SECOURS dans le même groupe HSRP, avec la même adresse virtuelle et la priorité par défaut.<\/p>`,
  ind:[`Même groupe, même adresse virtuelle : sinon les deux routeurs ne travaillent pas ensemble.`,`Une seule commande suffit sur R-SECOURS (sa priorité reste 100 par défaut, donc il sera standby).`,`<code>interface g0/0<\/code> → <code>standby _ ip 192.168.30.254<\/code>`],
  sol:[{h:'Sur R-PRINCIPAL',c:[['interface g0/0',''],['standby 1 ip 192.168.30.254',''],['standby 1 priority 150',''],['standby 1 preempt',''],['end · copy running-config startup-config','']]},{h:'Sur R-SECOURS',c:[['interface g0/0',''],['standby 1 ip 192.168.30.254','Même groupe, même adresse virtuelle ; priorité 100 par défaut.'],['end · copy running-config startup-config','']]}],
  test:`<code>show standby brief<\/code> : R-PRINCIPAL Active, R-SECOURS Standby.`,
  chk:{dev:[{h:'R-PRINCIPAL',hsrp:{c:'g0/0',g:1,vip:'192.168.30.254',act:true},save:true},{h:'R-SECOURS',hsrp:{c:'g0/0',g:1,vip:'192.168.30.254'},save:true}]}},
 {id:'ping',titre:'Les PC utilisent la passerelle virtuelle',min:8,notion:'Passerelle virtuelle',
  obj:'Vérifier que les PC joignent la passerelle virtuelle.',
  consigne:`<p>Depuis PC1 : <code>ping 192.168.30.254<\/code>, puis <code>arp -a<\/code>. Quelle adresse MAC voit-il pour la passerelle ?<\/p>`,
  ind:[`La passerelle n’est plus un routeur précis mais une adresse partagée.`,`arp -a affiche les correspondances IP ↔ MAC connues du PC.`,`MAC virtuelle HSRP : <code>0000.0c07.ac__<\/code> (__ = numéro du groupe en hexadécimal)`],
  sol:[{h:'Sur PC1',c:[['ping 192.168.30.254','Répond.'],['arp -a','192.168.30.254 → 0000.0c07.ac01 : la MAC virtuelle du groupe 1, portée par le routeur actif.']]}],
  test:`Le ping répond ; la MAC de .254 est 0000.0c07.ac01.`,
  chk:{ping:'un ping vers 192.168.30.254',pcsLab:'PC1 : ping 192.168.30.254'}},
 {id:'panne',titre:'Test de panne : le principal tombe',min:15,notion:'Bascule HSRP',
  obj:'Prouver que la passerelle survit à la panne du routeur principal.',
  consigne:`<p>Lance <code>ping -t 192.168.30.254<\/code> sur PC1 (ou plusieurs pings). Éteins l’interface G0/0 de R-PRINCIPAL. Observe les pings, puis affiche l’état HSRP de R-SECOURS.<\/p>`,
  ind:[`On simule la panne en éteignant l’interface du principal.`,`Sur R-SECOURS, la commande qui résume l’état HSRP doit montrer qu’il est devenu actif.`,`R-PRINCIPAL : <code>interface g0/0<\/code> → <code>________<\/code> · R-SECOURS : <code>show standby ______<\/code>`],
  sol:[{h:'Sur R-PRINCIPAL',c:[['interface g0/0',''],['shutdown','Simule la panne.']]},{h:'Sur R-SECOURS',c:[['show standby brief','State : Active (message %HSRP-6-STATECHANGE … Standby -> Active).']]},{h:'Sur PC1',c:[['ping 192.168.30.254','Un ou deux paquets perdus pendant la bascule, puis ça répond à nouveau.']]}],
  test:`R-SECOURS passe Active ; les pings reprennent après 1 ou 2 pertes.`,
  chk:{dev:[{h:'R-SECOURS',what:'la sortie de show standby brief',help:'Sur R-SECOURS : <code>show standby brief<\/code>.',sb:{g:1,st:'active'}},{h:'R-PRINCIPAL',what:'la sortie de show ip interface brief',help:'Sur R-PRINCIPAL : <code>show ip interface brief<\/code>.',state:[['g0/0','shut']]}]}},
 {id:'retour',titre:'Retour du principal (preempt)',min:5,notion:'preempt',
  obj:'Vérifier que le principal reprend sa place.',
  consigne:`<p>Rallume G0/0 de R-PRINCIPAL et attends quelques secondes. Qui est actif ? Pourquoi ?<\/p>`,
  ind:[`Le principal a une priorité plus haute… mais cela suffit-il pour reprendre la place ?`,`C’est preempt qui l’autorise à reprendre le rôle actif.`,`<code>no shutdown<\/code> · <code>show standby brief<\/code> sur R-PRINCIPAL → Active`],
  sol:[{h:'Sur R-PRINCIPAL',c:[['interface g0/0 · no shutdown',''],['show standby brief','Active à nouveau, grâce à priority 150 + preempt.']]}],
  test:`R-PRINCIPAL redevient Active, R-SECOURS Standby.`,
  chk:{dev:[{h:'R-PRINCIPAL',what:'la sortie de show standby brief',help:'Sur R-PRINCIPAL : <code>show standby brief<\/code>.',sb:{g:1,st:'active'}}]}}
 ],
 pauses:[],
 memo:[{h:'HSRP',c:[['standby 1 ip ADRESSE_VIRTUELLE','Même groupe et même adresse sur les deux routeurs.'],['standby 1 priority 150 · standby 1 preempt','Sur le principal.'],['show standby brief','Active / Standby.'],['Passerelle des PC = adresse virtuelle','MAC 0000.0c07.acXX.']]}]
});

/* ============================== LAB 10 : dépannage complet ============================== */
const L10SW=`enable
configure terminal
hostname SW-LEROY
vlan 10
 name BUREAU
vlan 20
 name QUAI
interface range fa0/1 - 2
 switchport mode access
 switchport access vlan 10
interface fa0/11
 switchport mode access
 switchport access vlan 20
interface fa0/12
 switchport mode access
 switchport access vlan 10
interface g0/1
 switchport mode trunk
end`;
const L10R1=`enable
configure terminal
hostname R-LEROY
interface g0/0
 no shutdown
interface g0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.254 255.255.255.0
interface g0/0.20
 encapsulation dot1Q 2
 ip address 192.168.20.254 255.255.255.0
interface g0/1
 ip address 10.0.0.1 255.255.255.252
 shutdown
exit
ip route 192.168.30.0 255.255.255.0 10.0.0.2
end`;
const L10R2=`enable
configure terminal
hostname R-DEPOT
interface g0/0
 ip address 192.168.30.254 255.255.255.0
 no shutdown
interface g0/1
 ip address 10.0.0.2 255.255.255.252
 no shutdown
exit
ip route 192.168.10.0 255.255.255.0 10.0.0.1
ip route 192.168.20.0 255.255.255.0 10.0.0.5
end`;
const pre=t=>`<pre class="ecf-topo">${t}<\/pre>`;
L.push({id:'l10',lab:true,num:10,niveau:'Dépannage complet',court:'Lab 10 · Dépannage',titre:'Lab 10 : cinq pannes à retrouver',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Transports Leroy<\/strong> (fictifs) : un siège avec deux VLAN (BUREAU 10, QUAI 20) en router-on-a-stick, relié à un <strong>dépôt<\/strong> par un câble entre routeurs. Un technicien pressé a tout configuré… avec <strong>cinq erreurs<\/strong>. Tu charges sa configuration, puis tu joues le technicien qui répare, symptôme par symptôme.<\/p>
<p>Plan : VLAN 10 <code>192.168.10.0/24<\/code>, VLAN 20 <code>192.168.20.0/24<\/code>, dépôt <code>192.168.30.0/24<\/code> (passerelles .254) ; liaison R-LEROY G0/1 <code>10.0.0.1/30<\/code> ↔ R-DEPOT G0/1 <code>10.0.0.2/30<\/code>.<\/p>`,
 topo:`        [R-LEROY] G0/1 .1 ===10.0.0.0/30 (croisé)=== .2 G0/1 [R-DEPOT] G0/0 .254 --- PC-DEPOT 192.168.30.1
           | G0/0 (.10 / .20)                                         (câble croisé, en direct)
           | G0/1 trunk
        [SW-LEROY]
   Fa0/1   Fa0/2  |  Fa0/11   Fa0/12
   PC-BU1  PC-BU2 |  PC-QU1   PC-QU2
   .10.1   .10.2  |  .20.1    .20.2      (passerelles .254)`,
 steps:[
 {id:'charge',titre:'Charger la configuration de départ',min:10,notion:'Méthode de dépannage : du plus proche au plus loin (cours Initiation aux réseaux)',
  obj:'Mettre en place le réseau « cassé ».',
  consigne:`<p>Construis la topologie et câble-la. Dans le CLI de chaque équipement, colle le script correspondant (copie le bloc, puis clic droit › coller ou Ctrl+V dans le CLI). Configure les PC avec les adresses du schéma, sauf <strong>PC-DEPOT<\/strong> : passerelle <code>192.168.30.25<\/code> (c’est la 5<sup>e<\/sup> erreur, faite exprès). Ne lis pas les scripts en détail : les erreurs y sont cachées. Puis réponds aux questions de méthode.<\/p>
<p><strong>SW-LEROY<\/strong><\/p>${pre(L10SW)}<p><strong>R-LEROY<\/strong><\/p>${pre(L10R1)}<p><strong>R-DEPOT<\/strong><\/p>${pre(L10R2)}`,
  ind:[`Le CLI accepte un collage de plusieurs lignes : elles s’exécutent comme si tu les tapais.`,`Colle chaque script en mode utilisateur (Router&gt; ou Switch&gt;) : il commence par enable.`,`Ordre conseillé : switch, R-LEROY, R-DEPOT, puis les PC.`],
  sol:[{h:'Méthode',c:[['Couche par couche, du plus proche au plus loin','Câbles et voyants → interfaces (up/up) → VLAN et trunk → adresses et passerelles → routes.'],['Un test à la fois, et noter le résultat','Ping de la passerelle, puis du même réseau, puis d’un autre réseau.']]}],
  test:`Les trois équipements ont leur nom d’hôte ; les PC ont leur adresse.`,
  chk:{quiz:[
   {q:'Un PC ne joint rien. Premier test logique ?',o:['Ping d’un serveur distant','Ping de sa propre passerelle','Redémarrer le routeur','Changer le câble'],a:1,w:'on commence au plus proche : si la passerelle ne répond pas, inutile de chercher plus loin.'},
   {q:'Deux PC du même VLAN ne se joignent pas. Où chercher en premier ?',o:['Les routes du routeur','Le VLAN des ports sur le switch','Le NAT','Le DNS'],a:1,w:'dans un même VLAN, le routeur ne sert pas : c’est le switch (VLAN des ports) et les adresses.'},
   {q:'Quelle commande montre « administratively down » ?',o:['show vlan brief','show ip interface brief','show ip route','ipconfig'],a:1,w:'show ip interface brief résume l’état de chaque interface.'}]}},
 {id:'p1',titre:'Panne 1 : « PC-QU2 ne joint pas son collègue »',min:10,notion:'Diagnostic VLAN : show vlan brief',
  obj:'Corriger la panne du quai.',
  consigne:`<p>Symptôme : PC-QU2 ne joint pas PC-QU1 (même service, même réseau). Trouve et corrige.<\/p>`,
  ind:[`Même réseau, même service : le routeur n’intervient pas. Reste le switch.`,`Regarde dans quel VLAN est chaque port des PC du quai.`,`<code>show vlan brief<\/code> → <code>interface fa0/12<\/code> → <code>switchport access vlan __<\/code>`],
  sol:[{h:'Sur SW-LEROY',c:[['show vlan brief','Fa0/12 est dans le VLAN 10 au lieu du 20.'],['interface fa0/12',''],['switchport access vlan 20','']]}],
  test:`PC-QU2 → <code>ping 192.168.20.1<\/code> répond.`,
  chk:{dev:[{h:'SW-LEROY',what:'la sortie de show vlan brief',help:'Après ta correction : <code>show vlan brief<\/code>.',acc:{'fa0/1':10,'fa0/2':10,'fa0/11':20,'fa0/12':20}}]}},
 {id:'p2',titre:'Panne 2 : « le quai ne joint pas sa passerelle »',min:10,notion:'Sous-interface : encapsulation dot1Q',
  obj:'Corriger la passerelle du VLAN 20.',
  consigne:`<p>Symptôme : les PC du quai joignent leurs collègues, mais pas 192.168.20.254. Le bureau, lui, joint sa passerelle.<\/p>`,
  ind:[`Un seul VLAN touché, et le switch marche (panne 1 réglée) : regarde la sous-interface de ce VLAN sur le routeur.`,`L’état peut être up / up et la configuration fausse : lis la configuration de G0/0.20.`,`<code>show running-config<\/code> (partie interface GigabitEthernet0/0.20) → <code>encapsulation dot1Q __<\/code>`],
  sol:[{h:'Sur R-LEROY',c:[['show running-config','G0/0.20 : encapsulation dot1Q 2 au lieu de 20.'],['interface g0/0.20',''],['encapsulation dot1Q 20','IOS peut retirer l’adresse quand l’encapsulation change : vérifie-la et retape-la si besoin.'],['ip address 192.168.20.254 255.255.255.0','']]}],
  test:`PC-QU1 → <code>ping 192.168.20.254<\/code> et <code>ping 192.168.10.1<\/code> répondent.`,
  chk:{dev:[{h:'R-LEROY',subs:{par:'g0/0',l:[[10,'192.168.10.254',24],[20,'192.168.20.254',24]]}}]}},
 {id:'p3',titre:'Panne 3 : « personne ne joint le dépôt »',min:10,notion:'Interface éteinte : administratively down',
  obj:'Rétablir la liaison vers le dépôt.',
  consigne:`<p>Symptôme : aucun PC du siège ne joint le dépôt, et depuis R-LEROY <code>ping 10.0.0.2<\/code> échoue.<\/p>`,
  ind:[`Le routeur ne joint même pas son voisin direct : le problème est sur la liaison elle-même.`,`Regarde l’état des interfaces de R-LEROY.`,`<code>show ip interface brief<\/code> → G0/1 « administratively down » → <code>no ________<\/code>`],
  sol:[{h:'Sur R-LEROY',c:[['show ip interface brief','G0/1 : administratively down.'],['interface g0/1',''],['no shutdown','']]}],
  test:`R-LEROY → <code>ping 10.0.0.2<\/code> répond.`,
  chk:{dev:[{h:'R-LEROY',what:'la sortie de show ip interface brief',help:'Après ta correction : <code>show ip interface brief<\/code>.',state:[['g0/1','up']]}]}},
 {id:'p4',titre:'Panne 4 : « le bureau joint le dépôt, pas le quai »',min:10,notion:'Route statique : prochain saut',
  obj:'Corriger la route retour.',
  consigne:`<p>Symptôme : PC-BU1 joint PC-DEPOT (passerelle de PC-DEPOT mise à part, voir panne 5), mais pas PC-QU1. Indice : pense au chemin <em>retour<\/em>.<\/p>`,
  ind:[`L’aller marche (le siège connaît le dépôt). C’est le retour, depuis R-DEPOT vers le quai, qui coince.`,`Regarde les routes de R-DEPOT : le prochain saut vers 192.168.20.0 est-il bien l’adresse de R-LEROY sur la liaison ?`,`<code>show ip route<\/code> / <code>show running-config<\/code> · <code>no ip route 192.168.20.0 255.255.255.0 10.0.0.5<\/code> · <code>ip route 192.168.20.0 255.255.255.0 10.0.0._<\/code>`],
  sol:[{h:'Sur R-DEPOT',c:[['show running-config','ip route 192.168.20.0 … 10.0.0.5 : ce voisin n’existe pas.'],['no ip route 192.168.20.0 255.255.255.0 10.0.0.5',''],['ip route 192.168.20.0 255.255.255.0 10.0.0.1','']]}],
  test:`Depuis R-DEPOT, <code>ping 192.168.20.254<\/code> répond.`,
  chk:{dev:[{h:'R-DEPOT',routes:[['192.168.10.0',24,'10.0.0.1'],['192.168.20.0',24,'10.0.0.1']]}]}},
 {id:'p5',titre:'Panne 5 : « PC-DEPOT ne sort pas de son réseau »',min:10,notion:'Passerelle d’un poste',
  obj:'Corriger le poste du dépôt, puis sauvegarder.',
  consigne:`<p>Symptôme : PC-DEPOT joint son routeur (192.168.30.254) mais aucun autre réseau. Corrige, teste tout, puis sauvegarde les trois équipements.<\/p>`,
  ind:[`Il joint son routeur mais ne sort pas : à qui envoie-t-il les paquets destinés aux autres réseaux ?`,`Compare la passerelle de ipconfig à l’adresse du routeur.`,`<code>ipconfig<\/code> → Default Gateway 192.168.30.<b>___<\/b> · puis <code>copy running-config startup-config<\/code> sur les 3 équipements`],
  sol:[{h:'Sur PC-DEPOT',c:[['Desktop › IP Configuration','192.168.30.1 / 255.255.255.0 / passerelle 192.168.30.254']]},{h:'Sur les 3 équipements',c:[['copy running-config startup-config','']]}],
  test:`PC-DEPOT joint PC-BU1 et PC-QU1.`,
  chk:{pcs:[{n:'PC-DEPOT',ip:'192.168.30.1',p:24,gw:'192.168.30.254'}],ping:'un ping de PC-DEPOT vers un PC du siège',pcsLab:'PC-DEPOT : ipconfig, puis ping'}}
 ],
 pauses:[],
 memo:[{h:'Méthode',c:[['Du plus proche au plus loin','Passerelle → même réseau → autre réseau.'],['show vlan brief','VLAN des ports.'],['show ip interface brief','administratively down = shutdown.'],['show running-config','Encapsulation, routes, adresses.'],['ipconfig','Adresse, masque, passerelle du poste.']]}]
});

window.ECF_DATA.push(...L);
})();

/* Atelier ECF : labs d'1 h n° 11 à 14 (VLSM + statique, EIGRP, DHCP + relais, mini-ECF), à la suite de labs1.js / labs2.js.
   Écrits d'abord comme une série de 10 (d'où le tableau X) ; seuls les 4 sujets absents des labs 1 à 10 sont gardés (choix de Dimitri, 12/12/2026).
   Même forme que les séances (data.js) ; chaque étape a en plus « v » : ce que « Vérifier ma réponse » contrôle
   (correcteur générique de verif.js). Les blocs de solution qui ont « d » sont rejoués dans le simulateur Cisco
   par outils/tests/test_exos.js (commandes séparées par « · »). */
(()=>{
const D=window.ECF_DATA;if(!D)return;
/* petits constructeurs de contrôles */
const ip=(i,a,m,lab)=>({k:'ip',i,a,m,lab}), up=(i,sw)=>({k:'up',i,sw}), ln=(c,p,o)=>Object.assign({k:'line',c,p},o||{});
const cov=(r,a,n,w,o)=>Object.assign({k:'cover',r,a,n,w},o||{}), rte=(n,m,nh,o)=>Object.assign({k:'route',n,m,nh},o||{});
const vl=(id,n)=>({k:'vlan',id,n}), acc=(p,id)=>({k:'acc',p,id}), tr=(i,w)=>({k:'trunk',i,w}), sub=(i,id,a,m)=>({k:'sub',i,id,a,m});
const png=(d,o)=>Object.assign({k:'ping',d},o||{}), rt=(code,n,o)=>Object.assign({k:'rt',code,n},o||{});
const SAVE={k:'saved'}, HOST={k:'host'}, BASE={k:'base'};
const cB=(id,dev,c,o)=>Object.assign({id,dev,c},o||{}), vB=(id,dev,c,o)=>Object.assign({id,dev,t:'vb',c},o||{});
const rB=(id,dev,c,o)=>Object.assign({id,dev,t:'rt',c},o||{}), pB=(lab,c,o)=>Object.assign({id:'pcs',t:'pc',lab,c},o||{});
const M24='255.255.255.0', M30='255.255.255.252';
const baseSol=(h,last)=>[
 ['enable · configure terminal','Mode privilégié (#), puis configuration globale (config)#.'],
 [`hostname ${h}`,'Nom d’hôte : l’invite devient '+h+'(config)#.'],
 ['enable secret class','Mot de passe du mode privilégié, haché dans la configuration.'],
 ['line console 0 · password cisco · login · exit','Mot de passe de la console, demandé à la connexion grâce à login.'],
 ['no ip domain-lookup','Une faute de frappe n’est plus prise pour un nom à chercher dans le DNS.'],
 ['service password-encryption','Chiffre les mots de passe encore en clair (console, vty).'],
 ...(last?[['end · copy running-config startup-config','Sauvegarde : la configuration survivra au redémarrage.']]:[])];

const X=[
/* =====================================================================
   1 · Switch, VLAN et accès d'administration
   ===================================================================== */
(()=>{const PCS=[['PC-COMPTA1','192.168.10.1',M24,'192.168.10.254'],['PC-COMPTA2','192.168.10.2',M24,'192.168.10.254'],['PC-RH1','192.168.20.1',M24,'192.168.20.254'],['PC-RH2','192.168.20.2',M24,'192.168.20.254'],['PC-ADMIN','192.168.99.10',M24,'192.168.99.254']];
 const PORTS=[acc(['fa0/1','fa0/2'],10),acc(['fa0/6','fa0/7'],20),acc(['fa0/24'],99)];
 return{titre:'Exo 1 : switch, VLAN et accès d’administration',
 contexte:`<p><strong>Cabinet Lemaire<\/strong> (fictif) : un seul switch Cisco 2960 pour la comptabilité et les ressources humaines, qui ne doivent pas se voir. Le technicien veut aussi administrer le switch à distance, depuis le poste PC-ADMIN, sur un VLAN réservé.<\/p>
<p>Mot de passe enable : <code>class<\/code> ; console et accès à distance (vty) : <code>cisco<\/code>. Le routeur sera ajouté plus tard : sa future adresse est en <code>.254<\/code> dans chaque réseau.<\/p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>VLAN<\/th><th>Ports<\/th><th>Réseau<\/th><th>Postes<\/th><\/tr>
<tr><td>10 COMPTA<\/td><td>Fa0/1, Fa0/2<\/td><td>192.168.10.0/24<\/td><td>PC-COMPTA1 .1, PC-COMPTA2 .2<\/td><\/tr>
<tr><td>20 RH<\/td><td>Fa0/6, Fa0/7<\/td><td>192.168.20.0/24<\/td><td>PC-RH1 .1, PC-RH2 .2<\/td><\/tr>
<tr><td>99 ADMIN<\/td><td>Fa0/24<\/td><td>192.168.99.0/24<\/td><td>PC-ADMIN .10 · switch (interface Vlan99) .2<\/td><\/tr><\/table><\/div>`,
 topo:`                 [SW-LEMAIRE]  Cisco 2960-24TT
     Fa0/1   Fa0/2  |  Fa0/6   Fa0/7  |  Fa0/24
 PC-COMPTA1 PC-COMPTA2| PC-RH1  PC-RH2 | PC-ADMIN
   VLAN 10 COMPTA     |  VLAN 20 RH    | VLAN 99 ADMIN`,
 steps:[
 {id:'base',titre:'Configuration de base du switch',min:12,
  notion:'Configuration de base Cisco : hostname, enable secret, console, sauvegarde (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Nommer et sécuriser le switch, puis sauvegarder.',
  consigne:`<p>Place le switch et les 5 PC, câble-les comme sur le schéma (câble droit). Sur le switch : nom <code>SW-LEMAIRE<\/code>, mot de passe enable chiffré <code>class<\/code>, mot de passe console <code>cisco<\/code> demandé à la connexion, pas de recherche DNS sur les fautes de frappe, mots de passe chiffrés dans la configuration. Sauvegarde.<\/p>`,
  ind:[`Six réglages, toujours les mêmes sur un équipement Cisco neuf : le nom, le mot de passe du mode privilégié, celui de la console, le DNS, le chiffrement, la sauvegarde.`,
   `Tout se fait en configuration globale, sauf la console (sous-mode line) et la sauvegarde (mode privilégié). « Chiffré » = secret, pas password.`,
   `<code>hostname ______<\/code> · <code>enable ______ class<\/code> · <code>line console 0<\/code> → <code>password cisco<\/code> → <code>_____<\/code> · <code>no ip ______-lookup<\/code> · <code>service ________-encryption<\/code> · <code>copy running-config ________-config<\/code>`],
  sol:[{h:'Sur SW-LEMAIRE',d:'SW-LEMAIRE',c:baseSol('SW-LEMAIRE',true)}],
  test:`Quitte la console (<code>exit<\/code>) puis Entrée : le mot de passe <code>cisco<\/code> est demandé, puis <code>enable<\/code> demande <code>class<\/code>. Dans <code>show running-config<\/code> : <code>enable secret 5 …<\/code> et <code>password 7 …<\/code>.`,
  v:{b:[cB('sw','SW-LEMAIRE',[BASE])]}},
 {id:'vlan',titre:'Créer les VLAN et affecter les ports',min:15,
  notion:'VLAN : créer, nommer, affecter un port access (fiche VLAN, partie 2 § 2)',
  obj:'Séparer la comptabilité, les RH et l’administration.',
  consigne:`<p>Crée les VLAN 10 <code>COMPTA<\/code>, 20 <code>RH<\/code> et 99 <code>ADMIN<\/code>. Mets chaque port de PC en mode access dans le VLAN de son service (voir le tableau). Sauvegarde.<\/p>`,
  ind:[`Un VLAN se crée et se nomme, puis on y range des ports. Un port de PC est un port « access » : il ne transporte qu’un VLAN.`,
   `En configuration globale : vlan + numéro, puis name. Ensuite, pour chaque port (ou une plage avec interface range) : le mode, puis le VLAN.`,
   `<code>vlan 10<\/code> → <code>name ______<\/code> · <code>interface range fa0/1 - 2<\/code> → <code>switchport mode ______<\/code> → <code>switchport ______ vlan 10<\/code>`],
  sol:[{h:'Sur SW-LEMAIRE (configure terminal)',d:'SW-LEMAIRE',c:[
   ['vlan 10 · name COMPTA','Crée le VLAN 10 et le nomme.'],['vlan 20 · name RH',''],['vlan 99 · name ADMIN',''],
   ['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10','Les deux postes de la comptabilité.'],
   ['interface range fa0/6 - 7 · switchport mode access · switchport access vlan 20','Les deux postes RH.'],
   ['interface fa0/24 · switchport mode access · switchport access vlan 99','Le poste d’administration.'],
   ['end · copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show vlan brief<\/code> : COMPTA avec Fa0/1, Fa0/2 ; RH avec Fa0/6, Fa0/7 ; ADMIN avec Fa0/24. Ces ports ne sont plus dans le VLAN 1.`,
  v:{b:[vB('sw','SW-LEMAIRE',[vl(10,'COMPTA'),vl(20,'RH'),vl(99,'ADMIN'),...PORTS,SAVE])]}},
 {id:'adm',titre:'Adresse d’administration et accès à distance',min:13,
  notion:'Interface VLAN (SVI) du switch, ip default-gateway, line vty (fiche « Configuration de base d’un switch »)',
  obj:'Donner une adresse IP au switch dans le VLAN 99 et autoriser l’accès à distance.',
  consigne:`<p>Le switch doit être joignable en <code>192.168.99.2/24<\/code> dans le VLAN 99, avec la passerelle <code>192.168.99.254<\/code> (le futur routeur). Autorise l’accès à distance sur les 16 lignes vty avec le mot de passe <code>cisco<\/code>. Sauvegarde.<\/p>`,
  ind:[`Un switch de niveau 2 n’a qu’une adresse IP, pour être administré : elle se met sur une interface virtuelle, celle du VLAN d’administration. Comme un PC, il a besoin d’une passerelle pour répondre hors de son réseau.`,
   `Interface vlan 99 : adresse + no shutdown (elle est éteinte par défaut). La passerelle du switch se règle en configuration globale. Les lignes vty 0 à 15 : mot de passe + login.`,
   `<code>interface vlan 99<\/code> → <code>ip address 192.168.99.2 ___.___.___.___<\/code> → <code>no ________<\/code> · <code>ip default-_______ 192.168.99.254<\/code> · <code>line vty 0 __<\/code> → <code>password cisco<\/code> → <code>login<\/code>`],
  sol:[{h:'Sur SW-LEMAIRE (configure terminal)',d:'SW-LEMAIRE',c:[
   ['interface vlan 99','Interface virtuelle du VLAN 99 (SVI).'],['ip address 192.168.99.2 255.255.255.0','Adresse d’administration du switch.'],['no shutdown','Elle est éteinte par défaut.'],['exit',''],
   ['ip default-gateway 192.168.99.254','Passerelle du switch (sa « sortie » vers les autres réseaux).'],
   ['line vty 0 15 · password cisco · login · exit','Accès à distance (Telnet) protégé par mot de passe.'],
   ['end · copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show ip interface brief<\/code> : Vlan99 en <strong>up / up<\/strong> avec 192.168.99.2 (elle passe up dès qu’un port actif du VLAN 99, Fa0/24, est branché). À l’étape suivante, PC-ADMIN fera <code>ping 192.168.99.2<\/code> puis <code>telnet 192.168.99.2<\/code>.`,
  v:{b:[cB('sw','SW-LEMAIRE',[ip('vlan99','192.168.99.2',M24,'administration'),up('vlan99'),ln('g','ip default-gateway 192.168.99.254',{w:'Sans passerelle, le switch ne peut pas répondre à un poste d’un autre réseau.'}),ln('ln:vty',['password cisco','password 7 *'],{lab:'Mot de passe vty',fix:'line vty 0 15 · password cisco'}),ln('ln:vty','login',{lab:'login sur les lignes vty',w:'Sans login, le mot de passe n’est pas demandé (et Packet Tracer refuse la connexion Telnet).',fix:'line vty 0 15 · login'}),SAVE])]}},
 {id:'pc',titre:'Adresser les PC et tester',min:12,
  notion:'Adressage des postes, ping dans un VLAN et entre VLAN (fiche VLAN § 6)',
  obj:'Prouver que chaque VLAN fonctionne seul, que les VLAN sont séparés et que le switch est joignable.',
  consigne:`<p>Configure les 5 PC (adresse, masque, passerelle du tableau). Depuis PC-COMPTA1 : ping vers PC-COMPTA2 (doit répondre) puis vers PC-RH1 (doit échouer : pas encore de routeur). Depuis PC-ADMIN : ping vers le switch, puis <code>telnet 192.168.99.2<\/code>.<\/p>`,
  ind:[`Chaque PC prend une adresse de son VLAN. La passerelle est l’adresse en .254 de son réseau, même si le routeur n’existe pas encore.`,
   `Desktop › IP Configuration › Static. Puis Desktop › Command Prompt pour les tests. Avant les pings, tape ipconfig : je saurai d’où part chaque ping.`,
   `PC-COMPTA1 : <code>192.168.10.1<\/code> / <code>255.255.255.0<\/code> / <code>192.168.10.___<\/code> · tests : <code>ping 192.168.10.2<\/code>, <code>ping 192.168.20.1<\/code> · PC-ADMIN : <code>ping 192.168.99.2<\/code>`],
  sol:[{h:'Sur chaque PC (Desktop › IP Configuration › Static)',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])},
   {h:'Tests',c:[['PC-COMPTA1 : ping 192.168.10.2','Même VLAN : réponse.'],['PC-COMPTA1 : ping 192.168.20.1','Autre VLAN : échec, c’est normal (aucun routeur).'],['PC-ADMIN : ping 192.168.99.2 · telnet 192.168.99.2','Le switch répond ; Telnet demande le mot de passe cisco.']]}],
  test:`Ping dans le VLAN : <strong>Reply<\/strong>. Ping vers l’autre VLAN : <strong>Request timed out<\/strong> (attendu). Depuis PC-ADMIN, Telnet affiche « Password: », puis l’invite <code>SW-LEMAIRE&gt;<\/code>.`,
  v:{b:[pB('Les PC : ipconfig, puis tes ping',[{k:'pcs',L:PCS},png('192.168.10.2',{need:1,s:'192.168.10.1',lab:'PC-COMPTA1 → PC-COMPTA2'}),png('192.168.20.1',{x:false,s:'192.168.10.1',lab:'PC-COMPTA1 → PC-RH1',ok:'Deux VLAN différents sans routeur : rien ne passe, c’est voulu.',w:'Deux VLAN différents ne devraient pas se joindre sans routeur : vérifie le VLAN des ports et les adresses.'}),png('192.168.99.2',{need:1,lab:'PC-ADMIN → switch',w:'Vérifie l’interface vlan 99 du switch (adresse, no shutdown) et que Fa0/24 est dans le VLAN 99.'})])]}},
 {id:'dep',titre:'Dépannage : un poste ne voit plus personne',min:8,panne:true,
  notion:'Diagnostic : show vlan brief, show ip interface brief, ipconfig',
  obj:'Partir du symptôme, trouver la cause, corriger.',
  pannes:[
   {inj:'Sur SW-LEMAIRE : <code>interface fa0/7<\/code> puis <code>switchport access vlan 10<\/code>.',fix:[['interface fa0/7','Port de PC-RH2.'],['switchport access vlan 20','Le remet dans le VLAN RH.']],
    v:{b:[vB('sw','SW-LEMAIRE (après correction)',[acc(['fa0/6','fa0/7'],20),acc(['fa0/1','fa0/2'],10)],{what:'la sortie de show vlan brief'})]}},
   {inj:'Sur SW-LEMAIRE : <code>interface vlan 99<\/code> puis <code>shutdown<\/code>.',fix:[['interface vlan 99','Interface d’administration.'],['no shutdown','La rallume : le switch répond à nouveau.']],
    v:{b:[cB('sw','SW-LEMAIRE (après correction)',[up('vlan99'),ip('vlan99','192.168.99.2',M24)],{what:'la sortie de show ip interface brief',help:'Sur le switch : <code>show ip interface brief<\/code>, copie et colle ici.'})]}},
   {inj:'Sur PC-COMPTA2 : masque <code>255.255.0.0<\/code> et adresse <code>192.168.20.2<\/code>.',fix:[['PC-COMPTA2 › IP Configuration','192.168.10.2 / 255.255.255.0 / 192.168.10.254.']],
    v:{b:[pB('PC-COMPTA2 : ipconfig, puis ping 192.168.10.1',[{k:'pcs',L:PCS,all:false},png('192.168.10.1',{need:1})])]}}],
  consigne:`<p>Ouvre « Panne à introduire », applique-la sans regarder la correction, referme le cadre. Un utilisateur appelle : « mon poste ne joint plus rien ». Trouve qui est touché par des pings, la cause par les commandes de diagnostic, corrige.<\/p>`,
  ind:[`Commence par le poste (ipconfig) : son adresse est-elle toujours dans son réseau ? Puis le switch : le port est-il dans le bon VLAN, l’interface est-elle allumée ?`,
   `Deux commandes du switch résument tout : la liste des ports par VLAN, et l’état de chaque interface.`,
   `<code>ipconfig<\/code> (PC) · <code>show vlan _____<\/code> · <code>show ip interface _____<\/code> → la ligne anormale → la commande inverse`],
  solIntro:'Méthode : ipconfig sur le poste → show vlan brief → show ip interface brief → corriger la seule chose qui diffère de la consigne.',
  test:`Le poste touché joint à nouveau son collègue du même VLAN (ou PC-ADMIN joint le switch).`}],
 memo:[{h:'Base',c:[['hostname · enable secret · line console 0 + password + login','Les réglages de départ.'],['no ip domain-lookup · service password-encryption',''],['copy running-config startup-config','Sauvegarde.']]},
  {h:'VLAN',c:[['vlan 10 · name COMPTA','Créer et nommer.'],['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10','Ports access.'],['show vlan brief','Contrôle.']]},
  {h:'Administration du switch',c:[['interface vlan 99 · ip address … · no shutdown','Adresse du switch (SVI).'],['ip default-gateway 192.168.99.254','Sa passerelle.'],['line vty 0 15 · password cisco · login','Accès Telnet.']]}]}})(),

/* =====================================================================
   2 · Routage inter-VLAN (router-on-a-stick)
   ===================================================================== */
(()=>{const PCS=[['PC-AT1','10.0.10.1',M24,'10.0.10.254'],['PC-AT2','10.0.10.2',M24,'10.0.10.254'],['PC-BUR1','10.0.20.1',M24,'10.0.20.254'],['PC-BUR2','10.0.20.2',M24,'10.0.20.254'],['PC-ACC','10.0.30.1',M24,'10.0.30.254']];
 const SUBS=[sub('g0/0',10,'10.0.10.254',M24),sub('g0/0',20,'10.0.20.254',M24),sub('g0/0',30,'10.0.30.254',M24)];
 const PORTS=[acc(['fa0/1','fa0/2'],10),acc(['fa0/11','fa0/12'],20),acc(['fa0/21'],30)];
 return{titre:'Exo 2 : faire communiquer trois VLAN (router-on-a-stick)',
 contexte:`<p><strong>Garage Duval<\/strong> (fictif) : l’atelier, le bureau et l’accueil sont dans trois VLAN. Ils doivent communiquer en passant par le routeur, relié au switch par un seul câble.<\/p>
<p>Mot de passe enable : <code>class<\/code>. Passerelle de chaque VLAN : l’adresse <code>.254<\/code>.<\/p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>VLAN<\/th><th>Ports<\/th><th>Réseau<\/th><th>Postes<\/th><\/tr>
<tr><td>10 ATELIER<\/td><td>Fa0/1, Fa0/2<\/td><td>10.0.10.0/24<\/td><td>PC-AT1 .1, PC-AT2 .2<\/td><\/tr>
<tr><td>20 BUREAU<\/td><td>Fa0/11, Fa0/12<\/td><td>10.0.20.0/24<\/td><td>PC-BUR1 .1, PC-BUR2 .2<\/td><\/tr>
<tr><td>30 ACCUEIL<\/td><td>Fa0/21<\/td><td>10.0.30.0/24<\/td><td>PC-ACC .1<\/td><\/tr><\/table><\/div>`,
 topo:`             [R-DUVAL]  Cisco 1941
                 | G0/0  (sous-interfaces .10 .20 .30)
                 | G0/1  (trunk)
             [SW-DUVAL]  Cisco 2960
  Fa0/1 Fa0/2 | Fa0/11  Fa0/12 | Fa0/21
 PC-AT1 PC-AT2|PC-BUR1 PC-BUR2 | PC-ACC
  VLAN 10     |   VLAN 20      | VLAN 30`,
 steps:[
 {id:'sw',titre:'Le switch : VLAN, ports access et trunk',min:15,
  notion:'VLAN et trunk 802.1Q (fiche VLAN, partie 2 § 2 et § 3)',
  obj:'Préparer le switch : trois VLAN et un lien qui les transporte tous vers le routeur.',
  consigne:`<p>Nom <code>SW-DUVAL<\/code>. Crée les VLAN 10 <code>ATELIER<\/code>, 20 <code>BUREAU<\/code>, 30 <code>ACCUEIL<\/code>, place les ports des PC, et configure <code>G0/1<\/code> (vers le routeur) pour qu’il transporte les trois VLAN. Sauvegarde.<\/p>`,
  ind:[`Un port de PC ne porte qu’un VLAN (access). Le lien vers le routeur doit porter les trois : c’est un trunk, qui étiquette chaque trame avec son numéro de VLAN.`,
   `Crée et nomme les VLAN, puis affecte les ports access. Sur G0/1, une seule commande de mode suffit.`,
   `<code>vlan 30<\/code> → <code>name ACCUEIL<\/code> · <code>interface fa0/21<\/code> → <code>switchport mode access<\/code> → <code>switchport access vlan 30<\/code> · <code>interface g0/1<\/code> → <code>switchport mode _____<\/code>`],
  sol:[{h:'Sur SW-DUVAL',d:'SW-DUVAL',c:[['hostname SW-DUVAL',''],['vlan 10 · name ATELIER',''],['vlan 20 · name BUREAU',''],['vlan 30 · name ACCUEIL',''],
   ['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10',''],['interface range fa0/11 - 12 · switchport mode access · switchport access vlan 20',''],['interface fa0/21 · switchport mode access · switchport access vlan 30',''],
   ['interface g0/1 · switchport mode trunk','Le lien vers le routeur transporte tous les VLAN (étiquettes 802.1Q).'],['end · copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show vlan brief<\/code> : les bons ports dans les bons VLAN, et G0/1 n’apparaît dans aucun VLAN (c’est le signe d’un trunk). <code>show interfaces trunk<\/code> (bonus) liste G0/1.`,
  v:{b:[vB('sw','SW-DUVAL',[HOST,vl(10,'ATELIER'),vl(20,'BUREAU'),vl(30,'ACCUEIL'),...PORTS,tr('g0/1'),SAVE])]}},
 {id:'rbase',titre:'Le routeur : base et interface physique',min:8,
  notion:'Configuration de base d’un routeur, no shutdown (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Nommer le routeur, le protéger et allumer l’interface vers le switch.',
  consigne:`<p>Sur le routeur : nom <code>R-DUVAL<\/code>, mot de passe enable chiffré <code>class<\/code>, pas de recherche DNS. Allume <code>G0/0<\/code> sans lui donner d’adresse (les adresses iront sur les sous-interfaces).<\/p>`,
  ind:[`Les interfaces d’un routeur sont éteintes au départ. L’interface physique ne porte pas d’adresse ici : elle ne fait que transporter les VLAN.`,
   `Configuration globale pour le nom, le secret et le DNS ; puis l’interface G0/0 et la commande qui l’allume.`,
   `<code>hostname R-DUVAL<\/code> · <code>enable secret class<\/code> · <code>no ip domain-lookup<\/code> · <code>interface g0/0<\/code> → <code>no ________<\/code>`],
  sol:[{h:'Sur R-DUVAL',d:'R-DUVAL',c:[['hostname R-DUVAL',''],['enable secret class',''],['no ip domain-lookup',''],['interface g0/0 · no shutdown','Allume l’interface physique : les sous-interfaces en dépendent.']]}],
  test:`<code>show ip interface brief<\/code> : G0/0 <strong>up / up<\/strong>, adresse « unassigned » (normal). Le voyant du lien passe au vert.`,
  v:{b:[cB('r','R-DUVAL',[HOST,ln('g',['enable secret class','enable secret 5 *','enable secret 4 *','enable secret 8 *','enable secret 9 *'],{lab:'enable secret',fix:'enable secret class',w:'Il faut un mot de passe chiffré : enable secret (pas enable password).'}),ln('g','no ip domain-lookup'),up('g0/0')])]}},
 {id:'sub',titre:'Les sous-interfaces : une passerelle par VLAN',min:15,
  notion:'Routage inter-VLAN : sous-interfaces 802.1Q (fiche VLAN, partie 2 § 4)',
  obj:'Donner au routeur une adresse dans chaque VLAN.',
  consigne:`<p>Crée sur <code>G0/0<\/code> une sous-interface par VLAN (numéro de sous-interface = numéro de VLAN), avec l’étiquette du VLAN et l’adresse de passerelle <code>.254<\/code> de son réseau. Sauvegarde.<\/p>`,
  ind:[`Une sous-interface est une interface logique sur le même câble. Elle doit savoir quel VLAN elle traite (l’étiquette 802.1Q) avant de recevoir son adresse.`,
   `Pour chaque VLAN : interface g0/0.N, puis encapsulation dot1Q N, puis ip address. L’ordre compte : IOS refuse l’adresse sans l’encapsulation.`,
   `<code>interface g0/0.20<\/code> → <code>encapsulation ______ 20<\/code> → <code>ip address 10.0.20.___ 255.255.255.0<\/code>`],
  sol:[{h:'Sur R-DUVAL (configure terminal)',d:'R-DUVAL',c:[
   ['interface g0/0.10 · encapsulation dot1Q 10 · ip address 10.0.10.254 255.255.255.0','Passerelle du VLAN 10.'],
   ['interface g0/0.20 · encapsulation dot1Q 20 · ip address 10.0.20.254 255.255.255.0','Passerelle du VLAN 20.'],
   ['interface g0/0.30 · encapsulation dot1Q 30 · ip address 10.0.30.254 255.255.255.0','Passerelle du VLAN 30.'],
   ['end · copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show ip interface brief<\/code> : G0/0.10, G0/0.20, G0/0.30 en up / up avec leurs adresses .254. <code>show ip route<\/code> : trois lignes C.`,
  v:{b:[cB('r','R-DUVAL',[up('g0/0'),...SUBS,SAVE])]}},
 {id:'pc',titre:'Adresser les PC et tester entre VLAN',min:12,
  notion:'Passerelle par défaut d’un poste (fiche VLAN § 6)',
  obj:'Prouver que les trois VLAN communiquent.',
  consigne:`<p>Configure les 5 PC. Depuis PC-AT1 : ping vers sa passerelle, vers PC-BUR1 et vers PC-ACC.<\/p>`,
  ind:[`Un PC qui veut joindre un autre réseau envoie le paquet à sa passerelle : l’adresse du routeur dans SON réseau.`,
   `IP Configuration › Static pour chaque PC. Teste d’abord la passerelle, puis les autres VLAN. Le 1er ping peut se perdre (ARP) : relance.`,
   `PC-BUR2 : <code>10.0.20.2<\/code> / <code>255.255.255.0<\/code> / <code>10.0.20.___<\/code> · PC-AT1 : <code>ping 10.0.10.254<\/code>, <code>ping 10.0.20.1<\/code>, <code>ping 10.0.30.1<\/code>`],
  sol:[{h:'Sur chaque PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])},{h:'Tests depuis PC-AT1',c:[['ping 10.0.10.254','Sa passerelle.'],['ping 10.0.20.1 · ping 10.0.30.1','Les autres VLAN, via le routeur.']]}],
  test:`Les trois pings répondent (le premier paquet peut être perdu).`,
  v:{b:[pB('Les PC : ipconfig, puis les ping de PC-AT1',[{k:'pcs',L:PCS},png('10.0.10.254',{need:1}),png('10.0.20.1',{need:1}),png('10.0.30.1',{need:1})])]}},
 {id:'dep',titre:'Dépannage : un VLAN isolé',min:10,panne:true,
  notion:'Diagnostic inter-VLAN : show vlan brief, show running-config, ipconfig',
  obj:'Retrouver ce qui coupe un VLAN des autres.',
  pannes:[
   {inj:'Sur R-DUVAL : <code>interface g0/0.20<\/code> puis <code>encapsulation dot1Q 21<\/code>.',fix:[['interface g0/0.20','Sous-interface du VLAN 20.'],['encapsulation dot1Q 20','Le numéro doit être celui du VLAN.']],
    v:{b:[cB('r','R-DUVAL (après correction)',SUBS)]}},
   {inj:'Sur SW-DUVAL : <code>interface g0/1<\/code> puis <code>switchport mode access<\/code>.',fix:[['interface g0/1','Lien vers le routeur.'],['switchport mode trunk','Il doit transporter les trois VLAN.']],
    v:{b:[vB('sw','SW-DUVAL (après correction)',[tr('g0/1')])]}},
   {inj:'Sur PC-BUR2 : passerelle <code>10.0.10.254<\/code>.',fix:[['PC-BUR2 › IP Configuration','Default Gateway : 10.0.20.254.']],
    v:{b:[pB('PC-BUR2 : ipconfig, puis ping 10.0.10.1',[{k:'pcs',L:PCS,all:false},png('10.0.10.1',{need:1})])]}}],
  consigne:`<p>Applique la panne, referme le cadre. Symptôme : « un poste (ou tout un service) ne joint plus les autres services ». Délimite par des pings (même VLAN ? passerelle ? autre VLAN ?), trouve, corrige.<\/p>`,
  ind:[`Si un poste joint son voisin mais pas sa passerelle, le problème est entre le switch et le routeur (trunk, sous-interface). S’il joint sa passerelle mais pas les autres VLAN, regarde le PC.`,
   `Commandes utiles : ipconfig (PC), show vlan brief (switch : où est G0/1 ?), show running-config sur le routeur (encapsulation).`,
   `<code>ipconfig<\/code> · <code>show vlan brief<\/code> · <code>show running-config | section interface<\/code> → corrige la ligne qui ne correspond pas au plan`],
  solIntro:'Méthode : ping voisin → ping passerelle → ping autre VLAN ; le premier qui échoue désigne la zone (PC, trunk ou sous-interface).',
  test:`Tous les pings entre VLAN répondent à nouveau.`}],
 memo:[{h:'Switch',c:[['vlan N · name NOM','VLAN.'],['switchport mode access · switchport access vlan N','Port de PC.'],['interface g0/1 · switchport mode trunk','Lien vers le routeur.']]},
  {h:'Routeur',c:[['interface g0/0 · no shutdown','Interface physique, sans adresse.'],['interface g0/0.N · encapsulation dot1Q N · ip address … ','Une passerelle par VLAN.']]},
  {h:'Diagnostic',c:[['show vlan brief','G0/1 absent = trunk.'],['show ip interface brief','Sous-interfaces up / up ?'],['ipconfig','Passerelle du PC.']]}]}})(),

/* =====================================================================
   3 · Deux switchs reliés par un trunk
   ===================================================================== */
(()=>{const PCS=[['PC-ACC1','192.168.10.11',M24,'192.168.10.254'],['PC-ACC2','192.168.10.12',M24,'192.168.10.254'],['PC-SOIN1','192.168.20.11',M24,'192.168.20.254'],['PC-SOIN2','192.168.20.12',M24,'192.168.20.254']];
 const VL=[vl(10,'ACCUEIL'),vl(20,'SOINS')],PO=[acc(['fa0/1'],10),acc(['fa0/11'],20)];
 return{titre:'Exo 3 : deux switchs, un trunk et le routeur',
 contexte:`<p><strong>Clinique vétérinaire Arnaud<\/strong> (fictive), sur deux niveaux. L’accueil (VLAN 10) et les salles de soins (VLAN 20) ont des postes au rez-de-chaussée ET à l’étage. Les deux switchs sont reliés par un seul câble ; le routeur est branché sur le switch du rez-de-chaussée.<\/p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>VLAN<\/th><th>Réseau<\/th><th>RDC (SW-RDC)<\/th><th>Étage (SW-ETAGE)<\/th><th>Passerelle<\/th><\/tr>
<tr><td>10 ACCUEIL<\/td><td>192.168.10.0/24<\/td><td>Fa0/1 PC-ACC1 .11<\/td><td>Fa0/1 PC-ACC2 .12<\/td><td>192.168.10.254<\/td><\/tr>
<tr><td>20 SOINS<\/td><td>192.168.20.0/24<\/td><td>Fa0/11 PC-SOIN1 .11<\/td><td>Fa0/11 PC-SOIN2 .12<\/td><td>192.168.20.254<\/td><\/tr><\/table><\/div>`,
 topo:`        [R-ARNAUD] 1941
             | G0/0
             | G0/2
         [SW-RDC] ──G0/1──────G0/1── [SW-ETAGE]
        Fa0/1  Fa0/11              Fa0/1   Fa0/11
      PC-ACC1  PC-SOIN1          PC-ACC2  PC-SOIN2
      VLAN 10  VLAN 20           VLAN 10  VLAN 20`,
 steps:[
 {id:'vlan',titre:'Les mêmes VLAN sur les deux switchs',min:14,
  notion:'VLAN sur plusieurs switchs (fiche VLAN, partie 2 § 2)',
  obj:'Créer les VLAN et placer les ports, sur chaque switch.',
  consigne:`<p>Nomme les switchs <code>SW-RDC<\/code> et <code>SW-ETAGE<\/code>. Sur <strong>chacun<\/strong>, crée les VLAN 10 <code>ACCUEIL<\/code> et 20 <code>SOINS<\/code>, et place Fa0/1 et Fa0/11 dans leur VLAN. Sauvegarde les deux.<\/p>`,
  ind:[`Chaque switch a sa propre liste de VLAN : un VLAN qui n’existe pas sur un switch n’y passe pas, même par un trunk.`,
   `Fais exactement la même configuration sur les deux switchs (seul le nom change).`,
   `Sur chaque switch : <code>vlan 10<\/code> → <code>name ACCUEIL<\/code> · <code>vlan 20<\/code> → <code>name SOINS<\/code> · <code>interface fa0/11<\/code> → <code>switchport mode access<\/code> → <code>switchport access vlan __<\/code>`],
  sol:['SW-RDC','SW-ETAGE'].map(h=>({h:'Sur '+h,d:h,c:[[`hostname ${h}`,''],['vlan 10 · name ACCUEIL',''],['vlan 20 · name SOINS',''],['interface fa0/1 · switchport mode access · switchport access vlan 10',''],['interface fa0/11 · switchport mode access · switchport access vlan 20',''],['end · copy running-config startup-config','']]})),
  test:`<code>show vlan brief<\/code> sur chaque switch : ACCUEIL avec Fa0/1, SOINS avec Fa0/11.`,
  v:{b:[vB('s1','SW-RDC',[HOST,...VL,...PO,SAVE]),vB('s2','SW-ETAGE',[HOST,...VL,...PO,SAVE])]}},
 {id:'trunk',titre:'Le trunk entre les deux switchs',min:10,
  notion:'Trunk 802.1Q entre deux switchs (fiche VLAN, partie 2 § 3)',
  obj:'Faire passer les deux VLAN d’un étage à l’autre par un seul câble.',
  consigne:`<p>Relie SW-RDC G0/1 à SW-ETAGE G0/1 (câble croisé, ou droit : les 2960 s’adaptent) et configure ce lien des deux côtés pour qu’il transporte les deux VLAN.<\/p>`,
  ind:[`Un seul câble pour deux VLAN : il faut étiqueter les trames.`,
   `La même commande de mode, sur G0/1, des deux côtés.`,
   `<code>interface g0/1<\/code> → <code>switchport mode _____<\/code> (sur SW-RDC et sur SW-ETAGE)`],
  sol:['SW-RDC','SW-ETAGE'].map(h=>({h:'Sur '+h,d:h,c:[['interface g0/1 · switchport mode trunk','Lien inter-switchs : il transporte tous les VLAN.'],['end · copy running-config startup-config','']]})),
  test:`<code>show interfaces trunk<\/code> (bonus) ou <code>show vlan brief<\/code> : G0/1 n’apparaît plus dans un VLAN.`,
  v:{b:[cB('s1','SW-RDC',[tr('g0/1')]),cB('s2','SW-ETAGE',[tr('g0/1')])]}},
 {id:'test1',titre:'Test d’un étage à l’autre',min:8,
  notion:'Un VLAN = un domaine de diffusion, même sur plusieurs switchs',
  obj:'Prouver qu’un même VLAN fonctionne sur les deux switchs, et que les VLAN restent séparés.',
  consigne:`<p>Configure les 4 PC. Depuis PC-ACC1 : ping vers PC-ACC2 (à l’étage, même VLAN : doit répondre) et vers PC-SOIN1 (autre VLAN, pas encore de routage : doit échouer).<\/p>`,
  ind:[`Deux postes du même VLAN sont dans le même réseau, quel que soit le switch : le trunk les relie.`,
   `IP Configuration › Static, puis ipconfig et les pings depuis PC-ACC1.`,
   `PC-ACC2 : <code>192.168.10.12<\/code> / <code>255.255.255.0<\/code> / <code>192.168.10.254<\/code> · PC-ACC1 : <code>ping 192.168.10.12<\/code>, <code>ping 192.168.20.11<\/code>`],
  sol:[{h:'Sur chaque PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])},{h:'Tests depuis PC-ACC1',c:[['ping 192.168.10.12','Réponse : le VLAN 10 traverse le trunk.'],['ping 192.168.20.11','Échec attendu : il faut un routeur entre deux VLAN.']]}],
  test:`Le ping vers PC-ACC2 répond ; celui vers PC-SOIN1 échoue (pour l’instant).`,
  v:{b:[pB('Les PC : ipconfig, puis les ping de PC-ACC1',[{k:'pcs',L:PCS},png('192.168.10.12',{need:1,s:'192.168.10.11',w:'Même VLAN sur deux switchs : vérifie le trunk G0/1 des deux côtés et que le VLAN 10 existe sur les deux switchs.'}),png('192.168.20.11',{x:false,s:'192.168.10.11',ok:'Deux VLAN, pas encore de routeur : c’est voulu.'})])]}},
 {id:'rtr',titre:'Le routeur pour relier les deux VLAN',min:16,
  notion:'Router-on-a-stick : trunk vers le routeur + sous-interfaces (fiche VLAN, partie 2 § 4)',
  obj:'Permettre aux deux VLAN de communiquer, sur les deux étages.',
  consigne:`<p>Relie R-ARNAUD G0/0 à SW-RDC G0/2. Côté switch, ce lien transporte les deux VLAN. Côté routeur (nom <code>R-ARNAUD<\/code>) : interface physique allumée, une sous-interface par VLAN avec la passerelle <code>.254<\/code>. Sauvegarde. Puis, depuis PC-ACC2 (étage), ping vers PC-SOIN1 (RDC).<\/p>`,
  ind:[`Même principe que l’exercice 2 ; seule différence : le lien vers le routeur part du port G0/2 du switch du rez-de-chaussée.`,
   `SW-RDC : G0/2 en trunk. R-ARNAUD : g0/0 no shutdown, puis g0/0.10 et g0/0.20 (encapsulation, puis adresse).`,
   `<code>interface g0/0.20<\/code> → <code>encapsulation dot1Q 20<\/code> → <code>ip address 192.168.20.254 255.255.255.0<\/code>`],
  sol:[{h:'Sur SW-RDC',d:'SW-RDC',c:[['interface g0/2 · switchport mode trunk','Lien vers le routeur.'],['end · copy running-config startup-config','']]},
   {h:'Sur R-ARNAUD',d:'R-ARNAUD',c:[['hostname R-ARNAUD',''],['interface g0/0 · no shutdown',''],['interface g0/0.10 · encapsulation dot1Q 10 · ip address 192.168.10.254 255.255.255.0',''],['interface g0/0.20 · encapsulation dot1Q 20 · ip address 192.168.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`Depuis PC-ACC2 : <code>ping 192.168.20.11<\/code> répond. Le paquet fait : étage → trunk → SW-RDC → trunk → routeur → retour.`,
  v:{b:[cB('s1','SW-RDC',[tr('g0/2')]),cB('r','R-ARNAUD',[HOST,up('g0/0'),sub('g0/0',10,'192.168.10.254',M24),sub('g0/0',20,'192.168.20.254',M24),SAVE]),pB('PC-ACC2 : ipconfig, puis ping 192.168.20.11',[{k:'pcs',L:PCS,all:false},png('192.168.20.11',{need:1})],{opt:true})]}},
 {id:'dep',titre:'Dépannage : l’étage ne suit plus',min:12,panne:true,
  notion:'Diagnostic sur deux switchs : show vlan brief, show interfaces trunk',
  obj:'Trouver pourquoi un poste de l’étage est isolé.',
  pannes:[
   {inj:'Sur SW-ETAGE : <code>no vlan 20<\/code>.',fix:[['vlan 20 · name SOINS','Recrée le VLAN : Fa0/11 y revient tout seul.']],
    v:{b:[vB('s2','SW-ETAGE (après correction)',[vl(20,'SOINS'),acc(['fa0/11'],20)],{what:'la sortie de show vlan brief'})]}},
   {inj:'Sur SW-ETAGE : <code>interface g0/1<\/code> puis <code>switchport mode access<\/code>.',fix:[['interface g0/1','Lien inter-switchs.'],['switchport mode trunk','']],
    v:{b:[cB('s2','SW-ETAGE (après correction)',[tr('g0/1')])]}},
   {inj:'Sur SW-ETAGE : <code>interface fa0/11<\/code> puis <code>switchport access vlan 10<\/code>.',fix:[['interface fa0/11','Port de PC-SOIN2.'],['switchport access vlan 20','']],
    v:{b:[vB('s2','SW-ETAGE (après correction)',[acc(['fa0/11'],20),acc(['fa0/1'],10)],{what:'la sortie de show vlan brief'})]}}],
  consigne:`<p>Applique la panne, referme le cadre. Symptôme : « un ou plusieurs postes de l’étage ne joignent plus leurs collègues du rez-de-chaussée ». Trouve et corrige.<\/p>`,
  ind:[`La panne est à l’étage. Compare ce que montre SW-ETAGE avec SW-RDC : VLAN présents, port des PC, état du lien G0/1.`,
   `show vlan brief sur SW-ETAGE : un VLAN manque ? un port dans le mauvais VLAN ? G0/1 apparaît dans un VLAN (donc en access) ?`,
   `<code>show vlan brief<\/code> → <code>vlan 20<\/code> / <code>switchport access vlan 20<\/code> / <code>switchport mode trunk<\/code> selon ce que tu vois`],
  solIntro:'Méthode : ping depuis l’étage → show vlan brief sur SW-ETAGE, comparé à SW-RDC → la différence est la panne.',
  test:`PC-SOIN2 joint PC-SOIN1, et PC-ACC2 joint PC-ACC1.`}],
 memo:[{h:'Plusieurs switchs',c:[['vlan N sur CHAQUE switch','Un VLAN absent ne passe pas.'],['interface g0/1 · switchport mode trunk (des deux côtés)','Lien inter-switchs.']]},
  {h:'Routeur',c:[['G0/2 du switch en trunk vers le routeur',''],['interface g0/0.N · encapsulation dot1Q N · ip address …','']]}]}})(),

/* =====================================================================
   4 · Découpage VLSM et routage statique
   ===================================================================== */
(()=>{const PCS=[['PC-SIEGE','10.50.0.1','255.255.255.128','10.50.0.126'],['PC-DEPOT','10.50.0.129','255.255.255.192','10.50.0.190']];
 const RS=[HOST,ip('g0/0','10.50.0.126','255.255.255.128','LAN Siège'),ip('s0/0/0','10.50.0.193',M30,'liaison'),ln('if:s0/0/0','clock rate *',{lab:'clock rate sur S0/0/0 (côté DCE)',w:'R-SIEGE est côté DCE : c’est lui qui donne l’horloge de la liaison série. Sans clock rate, la liaison reste down.',fix:'interface s0/0/0 · clock rate 64000'}),up('g0/0'),up('s0/0/0')];
 const RD=[HOST,ip('g0/0','10.50.0.190','255.255.255.192','LAN Dépôt'),ip('s0/0/0','10.50.0.194',M30,'liaison'),up('g0/0'),up('s0/0/0')];
 return{titre:'Exo 4 : découpage VLSM et routage statique',
 contexte:`<p><strong>Transports Mercier<\/strong> (fictif) : un siège (100 postes) et un dépôt (50 postes), reliés par une liaison série. Le fournisseur a donné le bloc <code>10.50.0.0/24<\/code>.<\/p>
<p>Règle : les sous-réseaux se suivent, du plus grand au plus petit ; la passerelle d’un LAN = <strong>dernière<\/strong> adresse utilisable ; le PC = première. R-SIEGE est côté DCE.<\/p>`,
 topo:`  PC-SIEGE ── [SW] ── G0/0 [R-SIEGE] S0/0/0 (DCE) ═══ S0/0/0 [R-DEPOT] G0/0 ── [SW] ── PC-DEPOT
   (100 postes)                    liaison série /30                     (50 postes)`,
 steps:[
 {id:'calc',titre:'Calculer le plan d’adressage (VLSM)',min:12,
  notion:'VLSM : sous-réseaux de tailles différentes, liaison point à point en /30 (TP Initiation réseau 2)',
  obj:'Trouver masques, réseaux, passerelles et adresses de la liaison.',
  consigne:`<p>Sur papier : pour le LAN Siège (100 postes), le LAN Dépôt (50 postes) et la liaison série (2 adresses), donne le réseau, le masque, la première et la dernière adresse utilisable et le broadcast. Réponds ensuite aux questions de « Vérifier ma réponse ».<\/p>`,
  ind:[`Pour chaque besoin : le plus petit bloc dont le nombre d’adresses utilisables (2<sup>n<\/sup> − 2) suffit. On commence par le plus grand.`,
   `100 postes → 128 adresses (126 utilisables). 50 → 64 (62). 2 → 4 (2). Chaque réseau commence juste après le broadcast du précédent.`,
   `Siège : 10.50.0.0 /<b>__<\/b> (masque 255.255.255.<b>___<\/b>) · Dépôt : 10.50.0.<b>___<\/b> /26 · Liaison : 10.50.0.<b>___<\/b> /30`],
  sol:[{h:'Plan d’adressage',c:[['LAN Siège : 10.50.0.0/25 · masque 255.255.255.128','Utilisables .1 à .126, broadcast .127. Passerelle R-SIEGE G0/0 = 10.50.0.126 ; PC-SIEGE = 10.50.0.1.'],
   ['LAN Dépôt : 10.50.0.128/26 · masque 255.255.255.192','Utilisables .129 à .190, broadcast .191. Passerelle R-DEPOT G0/0 = 10.50.0.190 ; PC-DEPOT = 10.50.0.129.'],
   ['Liaison : 10.50.0.192/30 · masque 255.255.255.252','Utilisables .193 et .194, broadcast .195. R-SIEGE S0/0/0 = .193 ; R-DEPOT S0/0/0 = .194.']]}],
  test:`Pour chaque adresse : (adresse) ET (masque) = adresse réseau de son sous-réseau, et aucun chevauchement entre les trois sous-réseaux.`,
  v:{intro:'Réponds aux questions : chacune est corrigée avec son explication.',quiz:[
   {q:'Quel masque pour le LAN Siège (100 postes) ?',o:['255.255.255.0','255.255.255.128','255.255.255.192','255.255.255.224'],a:1,w:'/25 = 128 adresses, 126 utilisables : le plus petit bloc qui suffit pour 100.'},
   {q:'Broadcast du LAN Siège 10.50.0.0/25 ?',o:['10.50.0.126','10.50.0.255','10.50.0.127','10.50.0.128'],a:2,w:'Le bloc va de .0 à .127 : .127 est la dernière adresse, le broadcast.'},
   {q:'Réseau du LAN Dépôt (juste après le Siège) ?',o:['10.50.0.128/26','10.50.0.64/26','10.50.0.127/26','10.50.0.192/26'],a:0,w:'Il commence juste après le broadcast du Siège (.127) : .128. Un /26 (62 utilisables) suffit pour 50 postes.'},
   {q:'Passerelle du LAN Dépôt (dernière utilisable) ?',o:['10.50.0.191','10.50.0.254','10.50.0.129','10.50.0.190'],a:3,w:'.128 à .191 : .191 est le broadcast, donc la dernière utilisable est .190.'},
   {q:'Adresses de la liaison série 10.50.0.192/30 ?',o:['.192 et .193','.193 et .194','.194 et .195','.193 à .198'],a:1,w:'Un /30 a 4 adresses : .192 (réseau), .193 et .194 (utilisables), .195 (broadcast).'}]}},
 {id:'intf',titre:'Câbler et adresser les deux routeurs',min:15,
  notion:'Interfaces Ethernet et série, clock rate côté DCE (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Mettre en place les deux LAN et la liaison série.',
  consigne:`<p>Ajoute un module <strong>HWIC-2T<\/strong> à chaque 1941 (routeur éteint). Câble la liaison avec « Serial DCE » en cliquant d’abord sur R-SIEGE. Nomme les routeurs <code>R-SIEGE<\/code> et <code>R-DEPOT<\/code>, adresse G0/0 et S0/0/0 selon ton plan, horloge <code>64000<\/code> côté DCE, allume tout.<\/p>`,
  ind:[`Chaque interface : adresse + masque du plan, puis no shutdown. Sur une liaison série, le côté DCE fournit l’horloge.`,
   `R-SIEGE : g0/0 et s0/0/0 (+ clock rate). R-DEPOT : g0/0 et s0/0/0. Vérifie le côté DCE avec show controllers s0/0/0.`,
   `<code>interface s0/0/0<\/code> → <code>ip address 10.50.0.193 255.255.255.___<\/code> → <code>clock rate _____<\/code> → <code>no shutdown<\/code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['hostname R-SIEGE',''],['interface g0/0 · ip address 10.50.0.126 255.255.255.128 · no shutdown','Passerelle du LAN Siège.'],['interface s0/0/0 · ip address 10.50.0.193 255.255.255.252 · clock rate 64000 · no shutdown','Côté DCE : il donne l’horloge.']]},
   {h:'Sur R-DEPOT',d:'R-DEPOT',c:[['hostname R-DEPOT',''],['interface g0/0 · ip address 10.50.0.190 255.255.255.192 · no shutdown','Passerelle du LAN Dépôt.'],['interface s0/0/0 · ip address 10.50.0.194 255.255.255.252 · no shutdown','Côté DTE : pas de clock rate.']]}],
  test:`<code>show ip interface brief<\/code> sur chaque routeur : G0/0 et S0/0/0 <strong>up / up<\/strong>. Depuis R-SIEGE : <code>ping 10.50.0.194<\/code> répond.`,
  v:{b:[cB('rs','R-SIEGE',RS),cB('rd','R-DEPOT',RD)]}},
 {id:'static',titre:'Routes statiques',min:13,
  notion:'Routes statiques et route par défaut, lecture de show ip route (cours Les routeurs)',
  obj:'Apprendre à chaque routeur le réseau qu’il ne connaît pas.',
  consigne:`<p>R-SIEGE : une route statique vers le LAN Dépôt. R-DEPOT est un site « en bout de ligne » : une <strong>route par défaut<\/strong> vers R-SIEGE suffit. Sauvegarde les deux.<\/p>`,
  ind:[`Un routeur connaît seulement ses réseaux directement connectés (lignes C). Pour un réseau lointain : réseau + masque + prochain saut (l’adresse du voisin sur la liaison).`,
   `Route par défaut = réseau 0.0.0.0, masque 0.0.0.0 : « tout ce que je ne connais pas, envoie-le là ».`,
   `R-SIEGE : <code>ip route 10.50.0.128 255.255.255.___ 10.50.0.___<\/code> · R-DEPOT : <code>ip route 0.0.0.0 0.0.0.0 10.50.0.___<\/code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['ip route 10.50.0.128 255.255.255.192 10.50.0.194','Vers le LAN Dépôt, par R-DEPOT (.194).'],['end · copy running-config startup-config','']]},
   {h:'Sur R-DEPOT',d:'R-DEPOT',c:[['ip route 0.0.0.0 0.0.0.0 10.50.0.193','Route par défaut vers R-SIEGE (.193).'],['end · copy running-config startup-config','']]}],
  test:`<code>show ip route<\/code> : R-SIEGE a une ligne <code>S 10.50.0.128/26 [1/0] via 10.50.0.194<\/code> ; R-DEPOT a <code>S* 0.0.0.0/0 [1/0] via 10.50.0.193<\/code>.`,
  v:{b:[cB('rs','R-SIEGE',[rte('10.50.0.128','255.255.255.192','10.50.0.194',{lab:'Route vers le LAN Dépôt'}),SAVE]),cB('rd','R-DEPOT',[rte('0.0.0.0','0.0.0.0','10.50.0.193',{lab:'Route par défaut'}),SAVE])]}},
 {id:'test',titre:'Adresser les PC et tester',min:10,
  notion:'ping, lecture de show ip route',
  obj:'Prouver que les deux sites communiquent.',
  consigne:`<p>Configure PC-SIEGE et PC-DEPOT (première adresse de leur LAN, passerelle = le routeur). Ping de l’un vers l’autre. Colle aussi <code>show ip route<\/code> de R-SIEGE.<\/p>`,
  ind:[`Attention aux masques : ce ne sont pas des /24 !`,
   `PC-SIEGE : 10.50.0.1 /25 ; PC-DEPOT : 10.50.0.129 /26.`,
   `PC-DEPOT : <code>10.50.0.129<\/code> / <code>255.255.255.___<\/code> / <code>10.50.0.190<\/code> · <code>ping 10.50.0.1<\/code>`],
  sol:[{h:'Sur les PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])},{h:'Tests',c:[['PC-SIEGE : ping 10.50.0.129','Réponse.'],['R-SIEGE : show ip route','C pour ses deux réseaux, S pour le Dépôt.']]}],
  test:`Le ping traverse la liaison série. Dans show ip route de R-SIEGE : 2 lignes C et 1 ligne S.`,
  v:{b:[pB('Les PC : ipconfig, puis ping',[{k:'pcs',L:PCS},png('10.50.0.129',{need:1,s:'10.50.0.1'})]),rB('rt','R-SIEGE : show ip route',[rt('C','10.50.0.0'),rt('S','10.50.0.128')],{opt:true})]}},
 {id:'dep',titre:'Dépannage : le dépôt est coupé',min:10,panne:true,
  notion:'Diagnostic de routage : show ip interface brief, show ip route, ipconfig',
  obj:'Trouver la cause en suivant le paquet.',
  pannes:[
   {inj:'Sur R-SIEGE : <code>no ip route 10.50.0.128 255.255.255.192 10.50.0.194<\/code> puis <code>ip route 10.50.0.128 255.255.255.192 10.50.0.193<\/code>.',fix:[['no ip route 10.50.0.128 255.255.255.192 10.50.0.193','Retire la mauvaise route (prochain saut = sa propre adresse).'],['ip route 10.50.0.128 255.255.255.192 10.50.0.194','Le prochain saut est le VOISIN.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[rte('10.50.0.128','255.255.255.192','10.50.0.194'),ln('g','ip route 10.50.0.128 255.255.255.192 10.50.0.193',{no:true,lab:'Mauvaise route encore présente',w:'Retire-la : le prochain saut ne peut pas être ta propre adresse.'})])]}},
   {inj:'Sur R-SIEGE : <code>interface s0/0/0<\/code> puis <code>no clock rate<\/code>.',fix:[['interface s0/0/0','Côté DCE.'],['clock rate 64000','Sans horloge, la liaison reste down.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[RS[3],up('s0/0/0')])]}},
   {inj:'Sur PC-DEPOT : masque <code>255.255.255.0<\/code>.',fix:[['PC-DEPOT › IP Configuration','Masque 255.255.255.192 (/26).']],
    v:{b:[pB('PC-DEPOT : ipconfig, puis ping 10.50.0.1',[{k:'pcs',L:PCS,all:false},png('10.50.0.1',{need:1})])]}}],
  consigne:`<p>Applique la panne, referme. Symptôme : « au dépôt, plus rien ne passe vers le siège ». Suis le paquet : PC → sa passerelle → la liaison → l’autre routeur → la route retour.<\/p>`,
  ind:[`Avec un mauvais masque /24, PC-DEPOT croit que 10.50.0.1 est dans son propre réseau : il ne passe plus par sa passerelle.`,
   `show ip interface brief (liaison up ?), show ip route (bon prochain saut ?), show controllers s0/0/0 (horloge ?), ipconfig (masque ?).`,
   `Liaison down → <code>clock rate 64000<\/code> · route fausse → <code>no ip route …<\/code> puis la bonne · masque → IP Configuration`],
  solIntro:'Méthode : ping de proche en proche (passerelle, liaison, LAN distant), puis show ip interface brief et show ip route sur chaque routeur.',
  test:`PC-DEPOT joint PC-SIEGE.`}],
 memo:[{h:'VLSM',c:[['/25 = 126 · /26 = 62 · /27 = 30 · /30 = 2','Hôtes utilisables (2^n − 2).'],['Du plus grand au plus petit','Chaque réseau commence après le broadcast du précédent.']]},
  {h:'Routeurs',c:[['clock rate 64000','Côté DCE seulement.'],['ip route RÉSEAU MASQUE PROCHAIN_SAUT','Route statique.'],['ip route 0.0.0.0 0.0.0.0 PROCHAIN_SAUT','Route par défaut (site en bout de ligne).'],['show ip route','C = connecté, S = statique, S* = par défaut.']]}]}})(),

/* =====================================================================
   5 · OSPF sur trois routeurs
   ===================================================================== */
(()=>{const PCS=[['PC-CENTRE','172.16.1.1',M24,'172.16.1.254'],['PC-NORD','172.16.2.1',M24,'172.16.2.254'],['PC-SUD','172.16.3.1',M24,'172.16.3.254']];
 const IC=[ip('g0/0','172.16.1.254',M24,'LAN'),ip('s0/0/0','10.0.0.1',M30,'vers R-NORD'),ip('s0/0/1','10.0.0.5',M30,'vers R-SUD'),ln('if:s0/0/0','clock rate *',{lab:'clock rate sur S0/0/0 (DCE)',fix:'interface s0/0/0 · clock rate 64000'}),ln('if:s0/0/1','clock rate *',{lab:'clock rate sur S0/0/1 (DCE)',fix:'interface s0/0/1 · clock rate 64000'}),up('g0/0'),up('s0/0/0'),up('s0/0/1')];
 const IN=[ip('g0/0','172.16.2.254',M24,'LAN'),ip('s0/0/0','10.0.0.2',M30,'vers R-CENTRE'),ip('g0/1','10.0.0.9',M30,'vers R-SUD'),up('g0/0'),up('s0/0/0'),up('g0/1')];
 const IS=[ip('g0/0','172.16.3.254',M24,'LAN'),ip('s0/0/0','10.0.0.6',M30,'vers R-CENTRE'),ip('g0/1','10.0.0.10',M30,'vers R-NORD'),up('g0/0'),up('s0/0/0'),up('g0/1')];
 const o=(a,n,w,l)=>cov('ospf',a,n,w,{area:'0',lab:l});
 const OC=[o('172.16.1.254','172.16.1.0','0.0.0.255','LAN Centre'),o('10.0.0.1','10.0.0.0','0.0.0.3','Liaison Centre–Nord'),o('10.0.0.5','10.0.0.4','0.0.0.3','Liaison Centre–Sud')];
 const ON=[o('172.16.2.254','172.16.2.0','0.0.0.255','LAN Nord'),o('10.0.0.2','10.0.0.0','0.0.0.3','Liaison Centre–Nord'),o('10.0.0.9','10.0.0.8','0.0.0.3','Liaison Nord–Sud')];
 const OS=[o('172.16.3.254','172.16.3.0','0.0.0.255','LAN Sud'),o('10.0.0.6','10.0.0.4','0.0.0.3','Liaison Centre–Sud'),o('10.0.0.10','10.0.0.8','0.0.0.3','Liaison Nord–Sud')];
 const net=(n,w)=>[`network ${n} ${w} area 0`,''];
 return{titre:'Exo 5 : OSPF sur trois routeurs en triangle',
 contexte:`<p><strong>Médiathèques du Val<\/strong> (fictives) : trois sites reliés en triangle, pour qu’une liaison coupée ne coupe pas un site. Le routage doit s’adapter tout seul : OSPF, zone 0.<\/p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>Lien<\/th><th>Réseau<\/th><th>Adresses<\/th><\/tr>
<tr><td>LAN Centre / Nord / Sud (G0/0)<\/td><td>172.16.1.0/24 · 172.16.2.0/24 · 172.16.3.0/24<\/td><td>routeur .254, PC .1<\/td><\/tr>
<tr><td>R-CENTRE S0/0/0 (DCE) – R-NORD S0/0/0<\/td><td>10.0.0.0/30<\/td><td>.1 – .2<\/td><\/tr>
<tr><td>R-CENTRE S0/0/1 (DCE) – R-SUD S0/0/0<\/td><td>10.0.0.4/30<\/td><td>.5 – .6<\/td><\/tr>
<tr><td>R-NORD G0/1 – R-SUD G0/1<\/td><td>10.0.0.8/30<\/td><td>.9 – .10<\/td><\/tr><\/table><\/div>`,
 topo:`                 PC-CENTRE
                     |
                 [R-CENTRE]
          S0/0/0 (DCE)  S0/0/1 (DCE)
              /              \\
         S0/0/0              S0/0/0
       [R-NORD] G0/1 ──── G0/1 [R-SUD]
           |                    |
        PC-NORD              PC-SUD`,
 steps:[
 {id:'intf',titre:'Adresser les trois routeurs',min:18,
  notion:'Interfaces Ethernet et série, clock rate côté DCE',
  obj:'Mettre en place les 3 LAN et les 3 liaisons.',
  consigne:`<p>Module HWIC-2T sur chaque routeur. Câble selon le schéma (R-CENTRE côté DCE sur ses deux liaisons série, câble droit entre R-NORD et R-SUD). Nomme <code>R-CENTRE<\/code>, <code>R-NORD<\/code>, <code>R-SUD<\/code>, adresse toutes les interfaces du tableau, horloge <code>64000<\/code> côté DCE, allume tout. Configure les PC.<\/p>`,
  ind:[`9 interfaces au total : adresse + masque + no shutdown. Les deux interfaces série de R-CENTRE sont DCE : clock rate sur les deux.`,
   `Avance routeur par routeur et vérifie avec show ip interface brief avant de passer au suivant ; chaque liaison doit répondre au ping (ex. R-CENTRE : ping 10.0.0.2).`,
   `R-NORD : <code>interface g0/1<\/code> → <code>ip address 10.0.0.9 255.255.255.252<\/code> → <code>no shutdown<\/code>`],
  sol:[{h:'Sur R-CENTRE',d:'R-CENTRE',c:[['hostname R-CENTRE',''],['interface g0/0 · ip address 172.16.1.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.1 255.255.255.252 · clock rate 64000 · no shutdown',''],['interface s0/0/1 · ip address 10.0.0.5 255.255.255.252 · clock rate 64000 · no shutdown','']]},
   {h:'Sur R-NORD',d:'R-NORD',c:[['hostname R-NORD',''],['interface g0/0 · ip address 172.16.2.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.2 255.255.255.252 · no shutdown',''],['interface g0/1 · ip address 10.0.0.9 255.255.255.252 · no shutdown','']]},
   {h:'Sur R-SUD',d:'R-SUD',c:[['hostname R-SUD',''],['interface g0/0 · ip address 172.16.3.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.6 255.255.255.252 · no shutdown',''],['interface g0/1 · ip address 10.0.0.10 255.255.255.252 · no shutdown','']]},
   {h:'Sur les PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])}],
  test:`<code>show ip interface brief<\/code> : 3 lignes up / up par routeur. Chaque liaison répond au ping de bout en bout (10.0.0.2, 10.0.0.6, 10.0.0.10).`,
  v:{b:[cB('rc','R-CENTRE',[{k:'host',v:'R-CENTRE'},...IC]),cB('rn','R-NORD',[{k:'host',v:'R-NORD'},...IN]),cB('rsu','R-SUD',[{k:'host',v:'R-SUD'},...IS])]}},
 {id:'ospf',titre:'Activer OSPF',min:17,
  notion:'OSPF : router ospf, network + masque générique + area (fiche Routage dynamique § 6)',
  obj:'Faire annoncer tous les réseaux par OSPF, zone 0.',
  consigne:`<p>Sur chaque routeur : processus OSPF 1, et une ligne <code>network<\/code> par réseau connecté (masque générique, zone 0). Sauvegarde.<\/p>`,
  ind:[`OSPF n’annonce que les réseaux désignés par une ligne network, et ne cherche des voisins que sur ces interfaces.`,
   `Masque générique = 255.255.255.255 − masque : /24 → 0.0.0.255 ; /30 → 0.0.0.3. Tous dans area 0.`,
   `<code>router ospf 1<\/code> → <code>network 10.0.0.8 0.0.0.___ area 0<\/code> → <code>network 172.16.2.0 0.0.0.___ area 0<\/code>`],
  sol:[{h:'Sur R-CENTRE',d:'R-CENTRE',c:[['router ospf 1',''],net('172.16.1.0','0.0.0.255'),net('10.0.0.0','0.0.0.3'),net('10.0.0.4','0.0.0.3'),['end · copy running-config startup-config','']]},
   {h:'Sur R-NORD',d:'R-NORD',c:[['router ospf 1',''],net('172.16.2.0','0.0.0.255'),net('10.0.0.0','0.0.0.3'),net('10.0.0.8','0.0.0.3'),['end · copy running-config startup-config','']]},
   {h:'Sur R-SUD',d:'R-SUD',c:[['router ospf 1',''],net('172.16.3.0','0.0.0.255'),net('10.0.0.4','0.0.0.3'),net('10.0.0.8','0.0.0.3'),['end · copy running-config startup-config','']]},
   {h:'Bonus (hors cours)',c:[['passive-interface g0/0','Dans router ospf : pas d’annonces OSPF vers le LAN (aucun routeur à y trouver).']]}],
  test:`Des messages <code>%OSPF-5-ADJCHG … from LOADING to FULL<\/code> s’affichent quand deux voisins se trouvent.`,
  v:{b:[cB('rc','R-CENTRE',[...OC,SAVE]),cB('rn','R-NORD',[...ON,SAVE]),cB('rsu','R-SUD',[...OS,SAVE])]}},
 {id:'nbr',titre:'Vérifier voisins et routes',min:8,
  notion:'show ip ospf neighbor, show ip route (code O)',
  obj:'Prouver que chaque routeur a 2 voisins et connaît tous les réseaux.',
  consigne:`<p>Sur R-CENTRE : <code>show ip ospf neighbor<\/code> puis <code>show ip route<\/code>. Colle les deux sorties.<\/p>`,
  ind:[`Dans un triangle, chaque routeur a exactement deux voisins.`,
   `Voisins : état FULL. Routes apprises : lettre O dans show ip route.`,
   `<code>show ip ospf neighbor<\/code> (2 lignes FULL) · <code>show ip route<\/code> (lignes O vers 172.16.2.0, 172.16.3.0 et 10.0.0.8)`],
  sol:[{h:'Sur R-CENTRE',c:[['show ip ospf neighbor','2 voisins FULL (R-NORD et R-SUD).'],['show ip route','O 172.16.2.0/24, O 172.16.3.0/24, O 10.0.0.8/30.']]}],
  test:`2 voisins FULL ; 3 routes O.`,
  v:{b:[rB('rt','R-CENTRE : show ip ospf neighbor et show ip route',[{k:'nbr',p:'ospf',n:2},rt('O','172.16.2.0'),rt('O','172.16.3.0'),rt('O','10.0.0.8')],{what:'la sortie de show ip ospf neighbor et de show ip route',help:'Sur R-CENTRE (#) : <code>show ip ospf neighbor<\/code> puis <code>show ip route<\/code>, copie et colle ici.'})]}},
 {id:'redon',titre:'Test de redondance',min:9,
  notion:'Routage dynamique : recalcul automatique après une panne (fiche Routage dynamique § 7)',
  obj:'Voir OSPF contourner une liaison coupée.',
  consigne:`<p>PC-CENTRE : ping vers PC-NORD et PC-SUD. Puis sur R-CENTRE : <code>interface s0/0/0<\/code>, <code>shutdown<\/code>. Attends quelques secondes et refais le ping vers PC-NORD (et <code>tracert 172.16.2.1<\/code>) : il passe par R-SUD. Termine par <code>no shutdown<\/code>.<\/p>`,
  ind:[`Quand une liaison tombe, les voisins OSPF le voient et recalculent le meilleur chemin.`,
   `Avant la coupure, tracert passe par 10.0.0.2 ; après, par 10.0.0.6 puis 10.0.0.9.`,
   `<code>ping 172.16.2.1<\/code> · <code>tracert 172.16.2.1<\/code> · R-CENTRE : <code>interface s0/0/0<\/code> → <code>shutdown<\/code> … puis <code>no shutdown<\/code>`],
  sol:[{h:'Déroulé',c:[['PC-CENTRE : ping 172.16.2.1 · ping 172.16.3.1','Réponses.'],['R-CENTRE : interface s0/0/0 · shutdown','Coupe la liaison Centre–Nord.'],['PC-CENTRE : ping 172.16.2.1 · tracert 172.16.2.1','Répond encore, par R-SUD puis R-NORD.'],['R-CENTRE : interface s0/0/0 · no shutdown','Rétablit la liaison.']]}],
  test:`Pendant la coupure, le ping vers PC-NORD répond toujours et tracert montre le détour par R-SUD.`,
  v:{b:[pB('PC-CENTRE : ipconfig, puis tes ping',[{k:'pcs',L:PCS,all:false},png('172.16.2.1',{need:1,s:'172.16.1.1'}),png('172.16.3.1',{need:1,s:'172.16.1.1'})])]}},
 {id:'dep',titre:'Dépannage : un site n’est plus annoncé',min:8,panne:true,
  notion:'Diagnostic OSPF : show ip protocols, show ip ospf neighbor, show running-config',
  obj:'Trouver la ligne OSPF fautive.',
  pannes:[
   {inj:'Sur R-SUD : <code>router ospf 1<\/code>, <code>no network 10.0.0.4 0.0.0.3 area 0<\/code>, puis <code>network 10.0.0.4 0.0.0.3 area 1<\/code>.',fix:[['router ospf 1 · no network 10.0.0.4 0.0.0.3 area 1',''],['network 10.0.0.4 0.0.0.3 area 0','Les deux bouts d’un lien doivent être dans la même zone.']],
    v:{b:[cB('rsu','R-SUD (après correction)',OS)]}},
   {inj:'Sur R-NORD : <code>router ospf 1<\/code> puis <code>no network 172.16.2.0 0.0.0.255 area 0<\/code>.',fix:[['router ospf 1 · network 172.16.2.0 0.0.0.255 area 0','Le LAN Nord est de nouveau annoncé.']],
    v:{b:[cB('rn','R-NORD (après correction)',ON)]}},
   {inj:'Sur R-CENTRE : <code>interface s0/0/1<\/code> puis <code>shutdown<\/code>.',fix:[['interface s0/0/1 · no shutdown','Liaison Centre–Sud rallumée.']],
    v:{b:[cB('rc','R-CENTRE (après correction)',[up('s0/0/1')],{what:'la sortie de show ip interface brief',help:'Sur R-CENTRE : <code>show ip interface brief<\/code>, copie et colle ici.'})]}}],
  consigne:`<p>Applique la panne, referme. Symptôme : « un LAN n’est plus joignable » ou « on passe par un détour ». Compare les voisins et les routes des trois routeurs.<\/p>`,
  ind:[`Un voisin manque ? Regarde la zone et l’état de l’interface. Un réseau manque partout ? Le routeur qui le possède ne l’annonce plus.`,
   `show ip ospf neighbor (combien de voisins ?), show ip interface brief, show ip protocols (réseaux annoncés), show running-config | section ospf.`,
   `<code>show ip protocols<\/code> → la ligne network manquante ou dans la mauvaise area → <code>router ospf 1<\/code> → <code>network … area 0<\/code>`],
  solIntro:'Méthode : show ip ospf neighbor sur chaque routeur → le lien sans voisin ; show ip route → le réseau absent ; show ip protocols → la cause.',
  test:`Chaque routeur a de nouveau 2 voisins et 3 routes O.`}],
 memo:[{h:'OSPF',c:[['router ospf 1','Le numéro de processus est local.'],['network RÉSEAU MASQUE_GÉNÉRIQUE area 0','/24 → 0.0.0.255 · /30 → 0.0.0.3.'],['show ip ospf neighbor','Voisins FULL.'],['show ip route','O = appris par OSPF.'],['show ip protocols','Réseaux annoncés.']]}]}})(),

/* =====================================================================
   6 · EIGRP et route par défaut
   ===================================================================== */
(()=>{const PCS=[['PC-DIR','192.168.1.1',M24,'192.168.1.254'],['PC-SILO','192.168.2.1',M24,'192.168.2.254'],['PC-MAG','192.168.3.1',M24,'192.168.3.254']];
 const e=(a,n,w,l)=>cov('eigrp 10',a,n,w,{lab:l});
 const ED=[e('192.168.1.254','192.168.1.0','0.0.0.255','LAN Direction'),e('10.1.1.1','10.1.1.0','0.0.0.3','Liaison Direction–Silo'),e('10.1.1.5','10.1.1.4','0.0.0.3','Liaison Direction–Magasin')];
 const ES=[e('192.168.2.254','192.168.2.0','0.0.0.255','LAN Silo'),e('10.1.1.2','10.1.1.0','0.0.0.3','Liaison Direction–Silo')];
 const EM=[e('192.168.3.254','192.168.3.0','0.0.0.255','LAN Magasin'),e('10.1.1.6','10.1.1.4','0.0.0.3','Liaison Direction–Magasin')];
 const NAS=ln('rtr:eigrp 10','no auto-summary',{w:'Comme dans ta doc : sans elle, selon la version d’IOS, EIGRP résume les réseaux à leur classe.'});
 return{titre:'Exo 6 : EIGRP et route par défaut vers Internet',
 contexte:`<p><strong>Coopérative Terres d’Ouest<\/strong> (fictive) : la direction est reliée au silo et au magasin par deux liaisons série. La sortie Internet est à la direction ; comme dans ton TP HSRP/GLBP, Internet est simulé par une interface <strong>Loopback<\/strong>. Routage : EIGRP, numéro d’AS <code>10<\/code>.<\/p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>Interface<\/th><th>Adresse<\/th><\/tr>
<tr><td>R-DIRECTION G0/0 · R-SILO G0/0 · R-MAGASIN G0/0<\/td><td>192.168.1.254/24 · 192.168.2.254/24 · 192.168.3.254/24 (PC en .1)<\/td><\/tr>
<tr><td>R-DIRECTION S0/0/0 (DCE) – R-SILO S0/0/0<\/td><td>10.1.1.1/30 – 10.1.1.2/30<\/td><\/tr>
<tr><td>R-DIRECTION S0/0/1 (DCE) – R-MAGASIN S0/0/0<\/td><td>10.1.1.5/30 – 10.1.1.6/30<\/td><\/tr>
<tr><td>R-DIRECTION Loopback0 (« Internet »)<\/td><td>209.165.200.225/27<\/td><\/tr><\/table><\/div>`,
 topo:`                    Lo0 209.165.200.225/27 (« Internet »)
         PC-DIR ── G0/0 [R-DIRECTION]
                  S0/0/0 (DCE)    S0/0/1 (DCE)
                     |                 |
                  S0/0/0            S0/0/0
                 [R-SILO]          [R-MAGASIN]
                   G0/0              G0/0
                  PC-SILO           PC-MAG`,
 steps:[
 {id:'intf',titre:'Adresser les routeurs et la loopback',min:15,
  notion:'Interfaces, clock rate, interface Loopback (ton TP 2.4.3.4)',
  obj:'Mettre en place les liaisons, les LAN et « Internet ».',
  consigne:`<p>Modules HWIC-2T, câblage série avec R-DIRECTION côté DCE. Nomme les routeurs, adresse toutes les interfaces du tableau (horloge <code>64000<\/code> côté DCE), crée la Loopback0 sur R-DIRECTION. Configure les PC.<\/p>`,
  ind:[`Une loopback est une interface virtuelle, toujours active : pratique pour simuler un réseau sans câble.`,
   `interface loopback 0 puis ip address ; pas besoin de no shutdown. Les interfaces physiques, elles, doivent être allumées.`,
   `<code>interface loopback 0<\/code> → <code>ip address 209.165.200.225 255.255.255.___<\/code> (/27)`],
  sol:[{h:'Sur R-DIRECTION',d:'R-DIRECTION',c:[['hostname R-DIRECTION',''],['interface g0/0 · ip address 192.168.1.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.1.1.1 255.255.255.252 · clock rate 64000 · no shutdown',''],['interface s0/0/1 · ip address 10.1.1.5 255.255.255.252 · clock rate 64000 · no shutdown',''],['interface loopback 0 · ip address 209.165.200.225 255.255.255.224','« Internet » simulé (/27 = 255.255.255.224).']]},
   {h:'Sur R-SILO',d:'R-SILO',c:[['hostname R-SILO',''],['interface g0/0 · ip address 192.168.2.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.1.1.2 255.255.255.252 · no shutdown','']]},
   {h:'Sur R-MAGASIN',d:'R-MAGASIN',c:[['hostname R-MAGASIN',''],['interface g0/0 · ip address 192.168.3.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.1.1.6 255.255.255.252 · no shutdown','']]},
   {h:'Sur les PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])}],
  test:`<code>show ip interface brief<\/code> sur R-DIRECTION : G0/0, S0/0/0, S0/0/1 et Loopback0 up / up.`,
  v:{b:[cB('rd','R-DIRECTION',[HOST,ip('g0/0','192.168.1.254',M24,'LAN'),ip('s0/0/0','10.1.1.1',M30),ip('s0/0/1','10.1.1.5',M30),ip('lo0','209.165.200.225','255.255.255.224','« Internet »'),ln('if:s0/0/0','clock rate *',{lab:'clock rate S0/0/0 (DCE)',fix:'interface s0/0/0 · clock rate 64000'}),ln('if:s0/0/1','clock rate *',{lab:'clock rate S0/0/1 (DCE)',fix:'interface s0/0/1 · clock rate 64000'}),up('g0/0'),up('s0/0/0'),up('s0/0/1')]),
   cB('rs','R-SILO',[HOST,ip('g0/0','192.168.2.254',M24,'LAN'),ip('s0/0/0','10.1.1.2',M30),up('g0/0'),up('s0/0/0')]),cB('rm','R-MAGASIN',[HOST,ip('g0/0','192.168.3.254',M24,'LAN'),ip('s0/0/0','10.1.1.6',M30),up('g0/0'),up('s0/0/0')])]}},
 {id:'eigrp',titre:'Activer EIGRP (AS 10)',min:17,
  notion:'EIGRP : router eigrp, network + masque générique, no auto-summary (ta doc « Configuration EIGRP Cisco », TP 2.4.3.4)',
  obj:'Faire échanger les routes entre les trois routeurs.',
  consigne:`<p>Sur chaque routeur : EIGRP avec le numéro d’AS <code>10<\/code>, une ligne <code>network<\/code> (avec masque générique) par réseau connecté — <strong>sauf<\/strong> la loopback « Internet » —, et <code>no auto-summary<\/code>. Sauvegarde.<\/p>`,
  ind:[`Le numéro d’AS doit être le même partout : c’est lui qui fait que deux routeurs se reconnaissent comme voisins.`,
   `Comme OSPF : network + masque générique, mais sans area.`,
   `<code>router eigrp 10<\/code> → <code>network 192.168.2.0 0.0.0.255<\/code> → <code>network 10.1.1.0 0.0.0.3<\/code> → <code>no auto-summary<\/code>`],
  sol:[{h:'Sur R-DIRECTION',d:'R-DIRECTION',c:[['router eigrp 10',''],['network 192.168.1.0 0.0.0.255',''],['network 10.1.1.0 0.0.0.3',''],['network 10.1.1.4 0.0.0.3',''],['no auto-summary',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-SILO',d:'R-SILO',c:[['router eigrp 10 · network 192.168.2.0 0.0.0.255 · network 10.1.1.0 0.0.0.3 · no auto-summary',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-MAGASIN',d:'R-MAGASIN',c:[['router eigrp 10 · network 192.168.3.0 0.0.0.255 · network 10.1.1.4 0.0.0.3 · no auto-summary',''],['end · copy running-config startup-config','']]}],
  test:`Message <code>%DUAL-5-NBRCHANGE: IP-EIGRP 10: Neighbor 10.1.1.2 … is up: new adjacency<\/code> sur R-DIRECTION.`,
  v:{b:[cB('rd','R-DIRECTION',[...ED,NAS,SAVE]),cB('rs','R-SILO',[...ES,NAS,SAVE]),cB('rm','R-MAGASIN',[...EM,NAS,SAVE])]}},
 {id:'verif',titre:'Vérifier voisins et routes D',min:8,
  notion:'show ip eigrp neighbors, show ip route (code D, distance 90)',
  obj:'Prouver que les trois LAN sont connus partout.',
  consigne:`<p>Sur R-DIRECTION : <code>show ip eigrp neighbors<\/code> et <code>show ip route<\/code>. PC-SILO : ping vers PC-MAG.<\/p>`,
  ind:[`R-DIRECTION a deux voisins ; R-SILO et R-MAGASIN en ont un seul (R-DIRECTION).`,
   `Les routes EIGRP portent la lettre D et la distance administrative 90.`,
   `<code>show ip eigrp neighbors<\/code> → 10.1.1.2 et 10.1.1.6 · <code>show ip route<\/code> → D 192.168.2.0/24, D 192.168.3.0/24`],
  sol:[{h:'Sur R-DIRECTION',c:[['show ip eigrp neighbors','2 voisins.'],['show ip route','D 192.168.2.0/24 [90/…] via 10.1.1.2 ; D 192.168.3.0/24 via 10.1.1.6.']]},{h:'PC-SILO',c:[['ping 192.168.3.1','Réponse (via R-DIRECTION).']]}],
  test:`2 voisins, 2 routes D sur R-DIRECTION, ping Silo → Magasin OK.`,
  v:{b:[rB('rt','R-DIRECTION : show ip eigrp neighbors et show ip route',[{k:'nbr',p:'eigrp',n:2},rt('D','192.168.2.0'),rt('D','192.168.3.0')],{what:'la sortie de show ip eigrp neighbors et de show ip route',help:'Sur R-DIRECTION (#) : <code>show ip eigrp neighbors<\/code> puis <code>show ip route<\/code>, copie et colle ici.'}),pB('PC-SILO : ipconfig, puis ping 192.168.3.1',[{k:'pcs',L:PCS,all:false},png('192.168.3.1',{need:1})],{opt:true})]}},
 {id:'def',titre:'Route par défaut redistribuée',min:12,
  notion:'Route par défaut + redistribute static dans EIGRP (ton TP 2.4.3.4, partie 1)',
  obj:'Donner à tous les routeurs le chemin vers « Internet ».',
  consigne:`<p>Sur R-DIRECTION : une route par défaut qui sort par la Loopback0, puis fais-la annoncer par EIGRP aux autres routeurs. Vérifie sur R-SILO (<code>show ip route<\/code>) et teste depuis PC-SILO et PC-MAG : <code>ping 209.165.200.225<\/code>.<\/p>`,
  ind:[`Les routeurs du silo et du magasin ne connaissent pas 209.165.200.224/27. Plutôt que de leur écrire une route chacun, la direction leur « distribue » sa route par défaut.`,
   `Une route statique par défaut vers l’interface loopback 0, puis, dans router eigrp 10, la commande qui injecte les routes statiques.`,
   `<code>ip route 0.0.0.0 0.0.0.0 loopback0<\/code> · <code>router eigrp 10<\/code> → <code>redistribute ______<\/code> · R-SILO : <code>show ip route<\/code> → <code>D*EX 0.0.0.0/0<\/code>`],
  sol:[{h:'Sur R-DIRECTION',d:'R-DIRECTION',c:[['ip route 0.0.0.0 0.0.0.0 loopback0','Route par défaut : tout ce qui est inconnu part vers « Internet ».'],['router eigrp 10 · redistribute static','EIGRP annonce cette route statique aux voisins.'],['end · copy running-config startup-config','']]},
   {h:'Vérification',c:[['R-SILO : show ip route','D*EX 0.0.0.0/0 [170/…] via 10.1.1.1 : route externe (EX), distance 170.'],['PC-SILO : ping 209.165.200.225','Réponse.']]}],
  test:`R-SILO et R-MAGASIN ont une ligne <code>D*EX 0.0.0.0/0<\/code> ; les PC des trois sites joignent 209.165.200.225.`,
  v:{b:[cB('rd','R-DIRECTION',[rte('0.0.0.0','0.0.0.0',null,{ifc:'lo0',lab:'Route par défaut vers Loopback0'}),ln('rtr:eigrp 10','redistribute static',{w:'Sans elle, les autres routeurs ne reçoivent pas la route par défaut.'}),SAVE]),rB('rts','R-SILO : show ip route',[rt('D','0.0.0.0',{lab:'Route par défaut reçue par EIGRP (D*EX)'})]),pB('PC-SILO ou PC-MAG : ping 209.165.200.225',[png('209.165.200.225',{need:1})])]}},
 {id:'dep',titre:'Dépannage : un site isolé',min:8,panne:true,
  notion:'Diagnostic EIGRP : show ip eigrp neighbors, show ip protocols',
  obj:'Trouver pourquoi un routeur n’a plus de voisin ou n’annonce plus son LAN.',
  pannes:[
   {inj:'Sur R-MAGASIN : <code>no router eigrp 10<\/code>, puis <code>router eigrp 100<\/code>, <code>network 192.168.3.0 0.0.0.255<\/code>, <code>network 10.1.1.4 0.0.0.3<\/code>.',fix:[['no router eigrp 100','Mauvais numéro d’AS.'],['router eigrp 10 · network 192.168.3.0 0.0.0.255 · network 10.1.1.4 0.0.0.3 · no auto-summary','Le même AS que les voisins.']],
    v:{b:[cB('rm','R-MAGASIN (après correction)',[...EM,ln('g','router eigrp 100',{no:true,lab:'router eigrp 100 encore présent',w:'Supprime ce processus au mauvais numéro.',fix:'no router eigrp 100'})])]}},
   {inj:'Sur R-SILO : <code>router eigrp 10<\/code> puis <code>no network 192.168.2.0 0.0.0.255<\/code>.',fix:[['router eigrp 10 · network 192.168.2.0 0.0.0.255','Le LAN Silo est de nouveau annoncé.']],
    v:{b:[cB('rs','R-SILO (après correction)',ES)]}},
   {inj:'Sur R-MAGASIN : <code>router eigrp 10<\/code> puis <code>passive-interface s0/0/0<\/code>.',fix:[['router eigrp 10 · no passive-interface s0/0/0','Une interface passive n’envoie plus de « hello » : plus de voisin sur ce lien.']],
    v:{b:[cB('rm','R-MAGASIN (après correction)',[...EM,ln('rtr:eigrp 10','passive-interface s0/0/0',{no:true,lab:'passive-interface s0/0/0 encore présent',w:'Une interface passive n’établit pas de voisinage : retire-la sur la liaison vers R-DIRECTION.',fix:'router eigrp 10 · no passive-interface s0/0/0'})])]}}],
  consigne:`<p>Applique la panne, referme. Symptôme : « le silo (ou le magasin) ne joint plus les autres sites ni Internet ». Trouve et corrige.<\/p>`,
  ind:[`Plus de voisin : numéro d’AS différent, ou interface passive. Voisin présent mais LAN inconnu : ligne network manquante.`,
   `show ip eigrp neighbors (le voisin est-il là ?), show ip protocols (AS, réseaux annoncés, interfaces passives).`,
   `<code>show ip protocols<\/code> → « Routing Protocol is eigrp ___ » / « Passive Interface(s) » / « Routing for Networks »`],
  solIntro:'Méthode : show ip eigrp neighbors sur R-DIRECTION → le voisin manquant ; show ip protocols sur ce routeur → la cause.',
  test:`R-DIRECTION a de nouveau 2 voisins et les PC joignent 209.165.200.225.`}],
 memo:[{h:'EIGRP',c:[['router eigrp 10','Même AS sur tous les routeurs.'],['network RÉSEAU MASQUE_GÉNÉRIQUE','Réseaux annoncés.'],['no auto-summary','Comme dans ta doc.'],['show ip eigrp neighbors · show ip route (D = 90)','Vérifications.']]},
  {h:'Route par défaut',c:[['ip route 0.0.0.0 0.0.0.0 loopback0','Sur le routeur de sortie.'],['router eigrp 10 · redistribute static','Annoncée aux autres : D*EX (170).']]}]}})(),

/* =====================================================================
   7 · DHCP : serveur sur routeur et agent de relais
   ===================================================================== */
(()=>{const DH=[['PC du siège','192.168.10.0',M24,'192.168.10.254','192.168.10.5'],['PC de la cave','192.168.20.0',M24,'192.168.20.254','192.168.10.5']];
 const PS={k:'pool',name:'SIEGE',net:'192.168.10.0',m:M24,gw:'192.168.10.254',dns:'192.168.10.5'},PC={k:'pool',name:'CAVE',net:'192.168.20.0',m:M24,gw:'192.168.20.254',dns:'192.168.10.5'};
 const HLP=ln('if:g0/0',['ip helper-address 10.0.0.1','ip helper-address 192.168.10.254'],{lab:'Agent de relais sur G0/0 (ip helper-address)',w:'Sans relais, les demandes DHCP (diffusées) des PC de la cave s’arrêtent au routeur et n’atteignent jamais R-SIEGE.',fix:'interface g0/0 · ip helper-address 10.0.0.1'});
 return{titre:'Exo 7 : hors cours, DHCP sur routeur et agent de relais',hc:1,
 contexte:`<p><strong>Hors cours, facultatif<\/strong> : en cours, le DHCP se règle dans la fenêtre Services d’un serveur placé dans le réseau des PC (labs 7, 14 et 17). Ce lab montre la version Cisco tapée dans un routeur, seulement par curiosité.<\/p><p><strong>Fromagerie Bastide<\/strong> (fictive) : le siège et la cave d’affinage sont reliés par une liaison série. Un seul serveur DHCP, <strong>R-SIEGE<\/strong>, distribue les adresses des deux sites. Le serveur DNS de l’entreprise est <code>SRV-DNS<\/code>, 192.168.10.5 (adresse fixe).<\/p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>Réseau<\/th><th>Adresses<\/th><th>Réservé (non distribué)<\/th><\/tr>
<tr><td>LAN Siège 192.168.10.0/24<\/td><td>R-SIEGE G0/0 .254 · SRV-DNS .5<\/td><td>.1 à .20 et .254<\/td><\/tr>
<tr><td>LAN Cave 192.168.20.0/24<\/td><td>R-CAVE G0/0 .254<\/td><td>.1 à .20 et .254<\/td><\/tr>
<tr><td>Liaison 10.0.0.0/30<\/td><td>R-SIEGE S0/0/0 (DCE) .1 · R-CAVE S0/0/0 .2<\/td><td><\/td><\/tr><\/table><\/div>`,
 topo:` SRV-DNS .5 ─┐                                            ┌─ PC-CAVE1 (DHCP)
 PC-SIEGE1 ──[SW]── G0/0 [R-SIEGE] S0/0/0 (DCE) ═══ S0/0/0 [R-CAVE] G0/0 ──[SW]┤
 PC-SIEGE2 ─┘   (serveur DHCP)        10.0.0.0/30      (agent de relais)   └─ PC-CAVE2 (DHCP)`,
 steps:[
 {id:'intf',titre:'Interfaces et routes',min:14,
  notion:'Interfaces, routes statiques (cours Les routeurs)',
  obj:'Relier les deux sites.',
  consigne:`<p>Nomme <code>R-SIEGE<\/code> et <code>R-CAVE<\/code>, adresse les interfaces du tableau (horloge 64000 côté DCE). R-SIEGE : route statique vers le LAN Cave ; R-CAVE : route par défaut vers R-SIEGE. SRV-DNS : 192.168.10.5 /24, passerelle .254. Laisse les PC en DHCP.<\/p>`,
  ind:[`Avant le DHCP, le routage doit marcher : la réponse du serveur doit pouvoir revenir à la cave.`,
   `Même méthode que le lab 11 : interfaces, clock rate, ip route.`,
   `R-SIEGE : <code>ip route 192.168.20.0 255.255.255.0 10.0.0.2<\/code> · R-CAVE : <code>ip route 0.0.0.0 0.0.0.0 10.0.0.1<\/code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['hostname R-SIEGE',''],['interface g0/0 · ip address 192.168.10.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.1 255.255.255.252 · clock rate 64000 · no shutdown',''],['exit · ip route 192.168.20.0 255.255.255.0 10.0.0.2','Vers le LAN Cave.']]},
   {h:'Sur R-CAVE',d:'R-CAVE',c:[['hostname R-CAVE',''],['interface g0/0 · ip address 192.168.20.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.2 255.255.255.252 · no shutdown',''],['exit · ip route 0.0.0.0 0.0.0.0 10.0.0.1','Route par défaut vers le siège.']]},
   {h:'SRV-DNS',c:[['Desktop › IP Configuration : 192.168.10.5 / 255.255.255.0 / 192.168.10.254','Adresse fixe : un serveur ne doit pas changer d’adresse.']]}],
  test:`Depuis R-CAVE : <code>ping 192.168.10.5<\/code> répond.`,
  v:{b:[cB('rs','R-SIEGE',[HOST,ip('g0/0','192.168.10.254',M24),ip('s0/0/0','10.0.0.1',M30),up('g0/0'),up('s0/0/0'),rte('192.168.20.0',M24,'10.0.0.2',{lab:'Route vers le LAN Cave'})]),cB('rc','R-CAVE',[HOST,ip('g0/0','192.168.20.254',M24),ip('s0/0/0','10.0.0.2',M30),up('g0/0'),up('s0/0/0'),rte('0.0.0.0','0.0.0.0','10.0.0.1',{lab:'Route par défaut'})])]}},
 {id:'pool1',titre:'Pool DHCP du siège',min:12,
  notion:'DHCP sur routeur Cisco : exclusions, pool, passerelle (option 3), DNS (option 6) (fiches DHCP)',
  obj:'Distribuer automatiquement les adresses du LAN Siège.',
  consigne:`<p>Sur R-SIEGE : réserve 192.168.10.1 à .20 et .254, puis crée le pool <code>SIEGE<\/code> (réseau du LAN, passerelle, DNS 192.168.10.5). Sur PC-SIEGE1 : <code>ipconfig /renew<\/code>.<\/p>`,
  ind:[`Trois choses : ce qu’on ne distribue pas (exclusions, AVANT le pool), le réseau distribué, les options (passerelle, DNS).`,
   `Exclusions en configuration globale ; puis ip dhcp pool NOM (invite dhcp-config) avec network, default-router, dns-server.`,
   `<code>ip dhcp excluded-address 192.168.10.1 192.168.10.___<\/code> · <code>ip dhcp pool SIEGE<\/code> → <code>network …<\/code> → <code>default-router …<\/code> → <code>dns-server …<\/code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['ip dhcp excluded-address 192.168.10.1 192.168.10.20','Serveurs, imprimantes…'],['ip dhcp excluded-address 192.168.10.254','La passerelle.'],['ip dhcp pool SIEGE','Invite (dhcp-config)#.'],['network 192.168.10.0 255.255.255.0','Réseau distribué.'],['default-router 192.168.10.254','Option 3 : passerelle.'],['dns-server 192.168.10.5','Option 6 : DNS.']]}],
  test:`PC-SIEGE1 reçoit 192.168.10.21 (la première adresse libre), passerelle .254, DNS .5. <code>show ip dhcp binding<\/code> le liste.`,
  v:{b:[cB('rs','R-SIEGE',[{k:'excl',a:'192.168.10.1',b:'192.168.10.20'},{k:'excl',a:'192.168.10.254',lab:'Passerelle 192.168.10.254 exclue'},PS]),pB('PC-SIEGE1 : ipconfig /all',[{k:'pcs',dh:[DH[0]],all:false}],{opt:true})]}},
 {id:'relais',titre:'Pool de la cave et agent de relais',min:14,
  notion:'Agent de relais DHCP : le routeur transmet les demandes diffusées au serveur (fiches DHCP) ; commande ip helper-address',
  obj:'Servir aussi la cave, depuis le serveur du siège.',
  consigne:`<p>Sur R-SIEGE : réserve 192.168.20.1 à .20 et .254, crée le pool <code>CAVE<\/code> (passerelle 192.168.20.254, DNS 192.168.10.5). Sur R-CAVE : fais de G0/0 un agent de relais vers R-SIEGE. Sauvegarde les deux.<\/p>`,
  ind:[`Une demande DHCP est une diffusion : un routeur ne la transmet pas. Il faut lui dire de la relayer, en unicast, vers le serveur.`,
   `Le pool de la cave est sur R-SIEGE. Le relais se configure sur l’interface de R-CAVE qui reçoit les demandes (côté LAN Cave).`,
   `R-CAVE : <code>interface g0/0<\/code> → <code>ip helper-address 10.0.0.___<\/code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['ip dhcp excluded-address 192.168.20.1 192.168.20.20',''],['ip dhcp excluded-address 192.168.20.254',''],['ip dhcp pool CAVE · network 192.168.20.0 255.255.255.0 · default-router 192.168.20.254 · dns-server 192.168.10.5','Passerelle = R-CAVE, pas R-SIEGE !'],['end · copy running-config startup-config','']]},
   {h:'Sur R-CAVE',d:'R-CAVE',c:[['interface g0/0 · ip helper-address 10.0.0.1','Relaie les demandes DHCP du LAN Cave vers R-SIEGE.'],['end · copy running-config startup-config','']]}],
  test:`Sur PC-CAVE1 : <code>ipconfig /renew<\/code> → 192.168.20.21, passerelle 192.168.20.254.`,
  v:{b:[cB('rs','R-SIEGE',[{k:'excl',a:'192.168.20.1',b:'192.168.20.20'},{k:'excl',a:'192.168.20.254',lab:'Passerelle 192.168.20.254 exclue'},PC,SAVE]),cB('rc','R-CAVE',[HLP,SAVE])]}},
 {id:'client',titre:'Vérifier sur les PC',min:10,
  notion:'ipconfig /all, /release, /renew ; échange DHCP (fiche DHCP débutants)',
  obj:'Prouver que chaque PC reçoit une configuration complète.',
  consigne:`<p>Sur les 4 PC : <code>ipconfig /renew<\/code> puis <code>ipconfig /all<\/code>. Depuis PC-CAVE1 : ping vers SRV-DNS (192.168.10.5). Sur R-SIEGE : <code>show ip dhcp binding<\/code>.<\/p>`,
  ind:[`ipconfig /all montre aussi le serveur DNS reçu.`,
   `Si un PC a 169.254.x.x : aucune réponse DHCP. Vérifie le relais, le pool et le routage.`,
   `<code>ipconfig /renew<\/code> → <code>ipconfig /all<\/code> → <code>ping 192.168.10.5<\/code>`],
  sol:[{h:'Résultat attendu',c:[['PC du siège : 192.168.10.21, .22 … / passerelle .254 / DNS 192.168.10.5',''],['PC de la cave : 192.168.20.21, .22 … / passerelle 192.168.20.254 / DNS 192.168.10.5',''],['R-SIEGE : show ip dhcp binding','4 baux.']]}],
  test:`Aucun PC en 169.254 ; PC-CAVE1 joint SRV-DNS.`,
  v:{b:[pB('Les PC : ipconfig /all, puis ping 192.168.10.5 depuis la cave',[{k:'pcs',dh:DH,all:false},png('192.168.10.5',{need:1})])]}},
 {id:'dep',titre:'Dépannage : la cave ne reçoit plus d’adresse',min:10,panne:true,
  notion:'Diagnostic DHCP : APIPA 169.254, ip helper-address, show ip dhcp binding',
  obj:'Trouver pourquoi les PC de la cave ont une mauvaise configuration.',
  pannes:[
   {inj:'Sur R-CAVE : <code>interface g0/0<\/code>, <code>no ip helper-address<\/code>, puis <code>ip helper-address 10.0.0.3<\/code>.',fix:[['interface g0/0 · no ip helper-address','Retire le mauvais relais.'],['ip helper-address 10.0.0.1','L’adresse du serveur DHCP (R-SIEGE).']],
    v:{b:[cB('rc','R-CAVE (après correction)',[HLP,ln('if:g0/0','ip helper-address 10.0.0.3',{no:true,lab:'Relais vers 10.0.0.3 encore présent',w:'Aucun serveur DHCP à cette adresse : retire la ligne.',fix:'interface g0/0 · no ip helper-address'})])]}},
   {inj:'Sur R-SIEGE : <code>ip dhcp pool CAVE<\/code> puis <code>default-router 192.168.10.254<\/code>.',fix:[['ip dhcp pool CAVE · default-router 192.168.20.254','La passerelle des PC de la cave est R-CAVE.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[PC])]}},
   {inj:'Sur R-SIEGE : <code>ip dhcp pool CAVE<\/code> puis <code>network 192.168.21.0 255.255.255.0<\/code>.',fix:[['ip dhcp pool CAVE · network 192.168.20.0 255.255.255.0','Le pool doit correspondre au réseau de la cave.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[PC])]}}],
  consigne:`<p>Applique la panne, referme. Sur PC-CAVE1 : <code>ipconfig /release<\/code> puis <code>/renew<\/code>. Symptôme : 169.254.x.x, ou une adresse mais pas d’accès au siège. Trouve et corrige.<\/p>`,
  ind:[`169.254 = aucune réponse : la demande n’arrive pas au serveur (relais) ou le serveur n’a pas de pool pour ce réseau. Adresse reçue mais rien ne passe : regarde la passerelle reçue.`,
   `ipconfig /all sur le PC, show running-config | section dhcp sur R-SIEGE, show running-config interface g0/0 sur R-CAVE.`,
   `Relais : <code>ip helper-address 10.0.0.1<\/code> · pool : <code>network 192.168.20.0 …<\/code> / <code>default-router 192.168.20.254<\/code>`],
  solIntro:'Méthode : ipconfig /all (169.254 ou mauvaise passerelle ?) → relais sur R-CAVE → pool CAVE sur R-SIEGE.',
  test:`PC-CAVE1 reçoit 192.168.20.x, passerelle 192.168.20.254, et joint SRV-DNS.`}],
 memo:[{h:'Serveur DHCP (routeur)',c:[['ip dhcp excluded-address DÉBUT FIN','Avant le pool.'],['ip dhcp pool NOM · network · default-router · dns-server','Le pool et ses options.'],['show ip dhcp binding','Baux distribués.']]},
  {h:'Relais',c:[['interface g0/0 · ip helper-address IP_SERVEUR','Sur le routeur du site sans serveur, côté LAN.']]},
  {h:'PC',c:[['ipconfig /release · /renew · /all','169.254 = pas de réponse DHCP.']]}]}})(),

/* =====================================================================
   8 · NAT statique et PAT
   ===================================================================== */
(()=>{const PCS=[['PC-AGENT1','192.168.1.10',M24,'192.168.1.254'],['PC-AGENT2','192.168.1.11',M24,'192.168.1.254'],['SRV-WEB','192.168.1.100',M24,'192.168.1.254'],['PC-INTERNET','198.51.100.10',M24,'198.51.100.254']];
 const M29='255.255.255.248';
 const IN=ln('if:g0/0','ip nat inside',{lab:'G0/0 : ip nat inside (côté LAN)',w:'L’interface côté réseau privé doit être marquée inside.',fix:'interface g0/0 · ip nat inside'}),OUT=ln('if:g0/1','ip nat outside',{lab:'G0/1 : ip nat outside (côté Internet)',w:'L’interface côté fournisseur doit être marquée outside.',fix:'interface g0/1 · ip nat outside'});
 const ACL={k:'acl',l:1,n:'192.168.1.0',w:'0.0.0.255',why:'la règle PAT utilise la liste 1'};
 const PAT=ln('g','ip nat inside source list 1 interface g0/1 overload',{lab:'Règle PAT : list 1 → adresse de G0/1, overload',w:'Il faut traduire la liste 1 vers l’adresse de l’interface G0/1, avec overload (plusieurs postes partagent une adresse grâce aux ports).'});
 const STA=ln('g','ip nat inside source static 192.168.1.100 203.0.113.5',{lab:'NAT statique 192.168.1.100 ↔ 203.0.113.5',w:'La traduction fixe du serveur : adresse privée d’abord, adresse publique ensuite.'});
 return{titre:'Exo 8 : NAT statique pour un serveur et PAT pour les postes',
 contexte:`<p><strong>Horizon Immo<\/strong> (fictive) : les postes doivent sortir sur Internet, et le serveur web de l’agence doit être joignable depuis Internet. Le fournisseur a attribué le bloc public <code>203.0.113.0/29<\/code> : <code>.1<\/code> = son routeur, <code>.2<\/code> = R-HORIZON, <code>.5<\/code> = adresse publique du serveur web.<\/p>
<p>« Internet » est simulé par R-FAI et un poste PC-INTERNET : sa configuration est donnée. R-FAI ne connaît <strong>pas<\/strong> les adresses privées 192.168.1.x : c’est tout l’intérêt du NAT.<\/p>`,
 topo:` PC-AGENT1 .10 ─┐
 PC-AGENT2 .11 ─┼─[SW]── G0/0 [R-HORIZON] G0/1 ── G0/1 [R-FAI] G0/0 ── PC-INTERNET
 SRV-WEB  .100 ─┘   192.168.1.254   203.0.113.2/29   203.0.113.1/29  198.51.100.254   198.51.100.10
     LAN 192.168.1.0/24 (privé)                       (« Internet »)`,
 steps:[
 {id:'intf',titre:'Adressage et route par défaut',min:12,
  notion:'Adresses privées / publiques, route par défaut (cours NAT/PAT, cours Les routeurs)',
  obj:'Préparer les deux routeurs et les postes.',
  consigne:`<p>Tape la configuration de R-FAI (donnée ci-dessous). Sur R-HORIZON : nom, G0/0 = 192.168.1.254/24, G0/1 = 203.0.113.2/29, route par défaut vers le fournisseur. Configure les 3 postes du LAN et PC-INTERNET.<\/p>
<p><strong>R-FAI (à recopier) :<\/strong> <code>hostname R-FAI<\/code> · <code>interface g0/1<\/code> · <code>ip address 203.0.113.1 255.255.255.248<\/code> · <code>no shutdown<\/code> · <code>interface g0/0<\/code> · <code>ip address 198.51.100.254 255.255.255.0<\/code> · <code>no shutdown<\/code><\/p>`,
  ind:[`/29 = masque 255.255.255.248 (8 adresses, 6 utilisables : .1 à .6).`,
   `R-HORIZON ne connaît pas Internet : une route par défaut vers l’adresse du fournisseur.`,
   `<code>ip route 0.0.0.0 0.0.0.0 203.0.113.___<\/code>`],
  sol:[{h:'Sur R-FAI (donné)',d:'R-FAI',c:[['hostname R-FAI',''],['interface g0/1 · ip address 203.0.113.1 255.255.255.248 · no shutdown',''],['interface g0/0 · ip address 198.51.100.254 255.255.255.0 · no shutdown','']]},
   {h:'Sur R-HORIZON',d:'R-HORIZON',c:[['hostname R-HORIZON',''],['interface g0/0 · ip address 192.168.1.254 255.255.255.0 · no shutdown',''],['interface g0/1 · ip address 203.0.113.2 255.255.255.248 · no shutdown',''],['exit · ip route 0.0.0.0 0.0.0.0 203.0.113.1','Tout ce qui n’est pas local part chez le fournisseur.']]},
   {h:'Postes',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])}],
  test:`R-HORIZON : <code>ping 198.51.100.10<\/code> répond (il utilise son adresse publique). Mais PC-AGENT1 : <code>ping 198.51.100.10<\/code> échoue : R-FAI ne sait pas répondre à 192.168.1.10. C’est normal : pas encore de NAT.`,
  v:{b:[cB('r','R-HORIZON',[HOST,ip('g0/0','192.168.1.254',M24,'LAN'),ip('g0/1','203.0.113.2',M29,'Internet'),up('g0/0'),up('g0/1'),rte('0.0.0.0','0.0.0.0','203.0.113.1',{lab:'Route par défaut vers le fournisseur'})]),cB('f','R-FAI',[HOST,ip('g0/1','203.0.113.1',M29),ip('g0/0','198.51.100.254',M24)],{opt:true})]}},
 {id:'io',titre:'Interfaces inside et outside',min:8,
  notion:'NAT : réseau interne (inside) et externe (outside) (cours NAT/PAT)',
  obj:'Dire au routeur quel côté est privé et quel côté est public.',
  consigne:`<p>Sur R-HORIZON, marque G0/0 comme côté interne et G0/1 comme côté externe.<\/p>`,
  ind:[`Le NAT ne traduit que ce qui passe de l’intérieur vers l’extérieur (et retour).`,
   `Une commande sur chaque interface.`,
   `<code>interface g0/0<\/code> → <code>ip nat ______<\/code> · <code>interface g0/1<\/code> → <code>ip nat _______<\/code>`],
  sol:[{h:'Sur R-HORIZON',d:'R-HORIZON',c:[['interface g0/0 · ip nat inside','Côté LAN privé.'],['interface g0/1 · ip nat outside','Côté Internet.']]}],
  test:`<code>show running-config<\/code> : <code>ip nat inside<\/code> sous G0/0, <code>ip nat outside<\/code> sous G0/1.`,
  v:{intro:'Colle la configuration et réponds à la question.',quiz:[{q:'Quelle interface est « inside » ?',o:['G0/1, vers le fournisseur','G0/0, vers le LAN privé','Les deux','Aucune : on ne marque que outside'],a:1,w:'inside = côté adresses privées (le LAN), outside = côté Internet.'}],b:[cB('r','R-HORIZON',[IN,OUT])]}},
 {id:'pat',titre:'PAT : tous les postes derrière une adresse',min:15,
  notion:'PAT (surcharge) : liste d’accès + ip nat inside source list … overload (cours NAT/PAT pour la notion)',
  obj:'Faire sortir les postes du LAN avec l’adresse publique du routeur.',
  consigne:`<p>Crée la liste d’accès standard <code>1<\/code> qui autorise le LAN 192.168.1.0/24, puis la règle qui traduit ces adresses vers l’adresse de G0/1, en partageant cette adresse (PAT). Teste depuis PC-AGENT1 : <code>ping 198.51.100.10<\/code>, puis sur le routeur <code>show ip nat translations<\/code>.<\/p>`,
  ind:[`La liste d’accès dit QUI a le droit d’être traduit ; la règle NAT dit VERS QUOI. « overload » = plusieurs postes, une seule adresse publique, distingués par les numéros de port.`,
   `Une ACL prend un masque générique (/24 → 0.0.0.255). La règle : ip nat inside source list 1 interface g0/1 overload.`,
   `<code>access-list 1 permit 192.168.1.0 0.0.0.___<\/code> · <code>ip nat inside source list 1 interface g0/1 ________<\/code>`],
  sol:[{h:'Sur R-HORIZON',d:'R-HORIZON',c:[['access-list 1 permit 192.168.1.0 0.0.0.255','Les adresses à traduire.'],['ip nat inside source list 1 interface g0/1 overload','PAT : tout le LAN sort avec 203.0.113.2.']]},
   {h:'Vérification',c:[['PC-AGENT1 : ping 198.51.100.10','Réponse.'],['R-HORIZON : show ip nat translations','icmp 203.0.113.2:1 192.168.1.10:1 … : l’adresse privée devient 203.0.113.2.']]}],
  test:`Le ping vers PC-INTERNET répond ; la table de traduction montre 192.168.1.10 traduite en 203.0.113.2.`,
  v:{b:[cB('r','R-HORIZON',[ACL,PAT]),{id:'tr',t:'nat',lab:'PC-AGENT1 : ping 198.51.100.10, puis R-HORIZON : show ip nat translations',opt:true,c:[png('198.51.100.10',{need:1,w:'Vérifie ip nat inside / outside, la liste 1 et la règle overload, puis la route par défaut.'})]}]}},
 {id:'static',titre:'NAT statique pour le serveur web',min:13,
  notion:'NAT statique : une adresse privée ↔ une adresse publique fixe (cours NAT/PAT)',
  obj:'Rendre SRV-WEB joignable depuis Internet par 203.0.113.5.',
  consigne:`<p>Crée la traduction fixe 192.168.1.100 ↔ 203.0.113.5. Depuis PC-INTERNET : <code>ping 203.0.113.5<\/code>, puis Desktop › Web Browser › <code>http://203.0.113.5<\/code>. Sauvegarde.<\/p>`,
  ind:[`Le PAT ne permet pas d’entrer depuis Internet : personne ne sait vers quel poste envoyer. Le NAT statique fixe une adresse publique pour UN équipement.`,
   `Une seule ligne en configuration globale : adresse locale (privée), puis adresse globale (publique).`,
   `<code>ip nat inside source static 192.168.1.___ 203.0.113.___<\/code>`],
  sol:[{h:'Sur R-HORIZON',d:'R-HORIZON',c:[['ip nat inside source static 192.168.1.100 203.0.113.5','SRV-WEB est publié sous 203.0.113.5.'],['end · copy running-config startup-config','']]},
   {h:'Vérification',c:[['PC-INTERNET : ping 203.0.113.5','Réponse de SRV-WEB, traduite par R-HORIZON.'],['show ip nat translations','Ligne fixe --- 203.0.113.5 192.168.1.100.']]}],
  test:`PC-INTERNET joint 203.0.113.5 et affiche la page du serveur. <code>show ip nat translations<\/code> contient la ligne statique.`,
  v:{b:[cB('r','R-HORIZON',[STA,SAVE]),pB('PC-INTERNET : ping 203.0.113.5',[png('203.0.113.5',{need:1,w:'Vérifie la ligne ip nat inside source static (privée puis publique), et que SRV-WEB a bien la passerelle 192.168.1.254.'})])]}},
 {id:'dep',titre:'Dépannage : plus d’accès à Internet',min:12,panne:true,
  notion:'Diagnostic NAT : show ip nat translations, show running-config, show access-lists',
  obj:'Trouver pourquoi la traduction ne se fait plus.',
  pannes:[
   {inj:'Sur R-HORIZON : <code>interface g0/0<\/code> puis <code>no ip nat inside<\/code>.',fix:[['interface g0/0 · ip nat inside','Sans inside, rien n’est traduit.']],
    v:{b:[cB('r','R-HORIZON (après correction)',[IN,OUT])]}},
   {inj:'Sur R-HORIZON : <code>no access-list 1<\/code> puis <code>access-list 1 permit 192.168.10.0 0.0.0.255<\/code>.',fix:[['no access-list 1',''],['access-list 1 permit 192.168.1.0 0.0.0.255','Le bon réseau.']],
    v:{b:[cB('r','R-HORIZON (après correction)',[ACL])]}},
   {inj:'Sur R-HORIZON : <code>no ip nat inside source static 192.168.1.100 203.0.113.5<\/code> puis <code>ip nat inside source static 192.168.1.10 203.0.113.5<\/code>.',fix:[['no ip nat inside source static 192.168.1.10 203.0.113.5',''],['ip nat inside source static 192.168.1.100 203.0.113.5','Vers le serveur, pas vers un poste.']],
    v:{b:[cB('r','R-HORIZON (après correction)',[STA,ln('g','ip nat inside source static 192.168.1.10 203.0.113.5',{no:true,lab:'Mauvaise traduction statique encore présente',w:'203.0.113.5 pointe encore vers un poste : retire cette ligne.'})])]}}],
  consigne:`<p>Applique la panne, referme. Symptômes possibles : « les postes ne vont plus sur Internet », « le site web n’est plus joignable de l’extérieur ». Trouve et corrige.<\/p>`,
  ind:[`La table de traduction est-elle vide après un ping ? Alors la traduction ne se déclenche plus (inside/outside, ACL). Le serveur ne répond plus ? Regarde la ligne statique.`,
   `show ip nat translations, show running-config (interfaces, règles ip nat), show access-lists.`,
   `<code>show access-lists<\/code> → réseau autorisé ? · <code>show running-config | include nat<\/code> → inside, outside, static`],
  solIntro:'Méthode : ping + show ip nat translations → rien de traduit ? interfaces inside/outside, puis ACL ; serveur injoignable ? ligne statique.',
  test:`Les postes joignent PC-INTERNET et PC-INTERNET joint 203.0.113.5.`}],
 memo:[{h:'NAT / PAT',c:[['interface LAN · ip nat inside · interface WAN · ip nat outside','Les deux côtés.'],['access-list 1 permit 192.168.1.0 0.0.0.255','Qui est traduit.'],['ip nat inside source list 1 interface g0/1 overload','PAT (tous derrière une adresse).'],['ip nat inside source static PRIVÉE PUBLIQUE','NAT statique (un serveur).'],['show ip nat translations','Traductions en cours.']]}]}})(),

/* =====================================================================
   9 · HSRP : passerelle de secours
   ===================================================================== */
(()=>{const PCS=[['PC1','192.168.1.10',M24,'192.168.1.254'],['PC2','192.168.1.11',M24,'192.168.1.254']];
 const o=(a,n,w,l)=>cov('ospf',a,n,w,{area:'0',lab:l});
 return{titre:'Exo 9 : HSRP, une passerelle qui ne tombe pas',
 contexte:`<p><strong>Laboratoire Ortega<\/strong> (fictif) : deux routeurs, R-A et R-B, relient le LAN à « Internet » (R-FAI, avec une Loopback 209.165.200.225 comme dans ton TP 2.4.3.4). Les PC n’ont qu’une passerelle : avec HSRP, R-A et R-B partagent l’adresse virtuelle <code>192.168.1.254<\/code>. R-A est le routeur actif (priorité 150, reprend la main à son retour) ; R-B est le secours. Groupe HSRP <code>1<\/code>.<\/p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>Interface<\/th><th>Adresse<\/th><\/tr>
<tr><td>R-A G0/0 · R-B G0/0 (LAN) · passerelle virtuelle<\/td><td>192.168.1.1 · 192.168.1.2 · <strong>192.168.1.254<\/strong><\/td><\/tr>
<tr><td>R-A G0/1 – R-FAI G0/0<\/td><td>10.0.1.1/30 – 10.0.1.2/30<\/td><\/tr>
<tr><td>R-B G0/1 – R-FAI G0/1<\/td><td>10.0.2.1/30 – 10.0.2.2/30<\/td><\/tr>
<tr><td>R-FAI Loopback0<\/td><td>209.165.200.225/27<\/td><\/tr><\/table><\/div>`,
 topo:`                 [R-FAI]  Lo0 209.165.200.225 (« Internet »)
              G0/0 /      \\ G0/1
            G0/1  /        \\  G0/1
             [R-A]          [R-B]
         .1 G0/0 \\          / G0/0 .2
                  \\        /
            Fa0/23 [SW-LABO] Fa0/24
              Fa0/1 |    | Fa0/2
                   PC1  PC2      passerelle : 192.168.1.254 (virtuelle)`,
 steps:[
 {id:'prep',titre:'Mise en place : adresses et OSPF (donnés)',min:12,
  notion:'Interfaces et OSPF (déjà travaillés à l’exercice 5)',
  obj:'Construire le réseau de départ ; le cœur de l’exercice est HSRP.',
  consigne:`<p>Câble selon le schéma (câbles droits vers le switch, croisés entre routeurs). Adresse les interfaces du tableau et active OSPF (zone 0) sur les trois routeurs pour tous leurs réseaux, Loopback de R-FAI comprise. PC1 et PC2 : passerelle <strong>192.168.1.254<\/strong> (elle ne répondra qu’après HSRP).<\/p>`,
  ind:[`C’est de la révision : adresse + no shutdown, puis router ospf 1 et une ligne network par réseau.`,
   `R-A et R-B annoncent le LAN 192.168.1.0/24 et leur liaison ; R-FAI annonce ses deux liaisons et 209.165.200.224/27.`,
   `R-A : <code>router ospf 1<\/code> → <code>network 192.168.1.0 0.0.0.255 area 0<\/code> → <code>network 10.0.1.0 0.0.0.3 area 0<\/code>`],
  sol:[{h:'Sur R-A',d:'R-A',c:[['hostname R-A',''],['interface g0/0 · ip address 192.168.1.1 255.255.255.0 · no shutdown',''],['interface g0/1 · ip address 10.0.1.1 255.255.255.252 · no shutdown',''],['router ospf 1 · network 192.168.1.0 0.0.0.255 area 0 · network 10.0.1.0 0.0.0.3 area 0','']]},
   {h:'Sur R-B',d:'R-B',c:[['hostname R-B',''],['interface g0/0 · ip address 192.168.1.2 255.255.255.0 · no shutdown',''],['interface g0/1 · ip address 10.0.2.1 255.255.255.252 · no shutdown',''],['router ospf 1 · network 192.168.1.0 0.0.0.255 area 0 · network 10.0.2.0 0.0.0.3 area 0','']]},
   {h:'Sur R-FAI',d:'R-FAI',c:[['hostname R-FAI',''],['interface g0/0 · ip address 10.0.1.2 255.255.255.252 · no shutdown',''],['interface g0/1 · ip address 10.0.2.2 255.255.255.252 · no shutdown',''],['interface loopback 0 · ip address 209.165.200.225 255.255.255.224',''],['router ospf 1 · network 10.0.1.0 0.0.0.3 area 0 · network 10.0.2.0 0.0.0.3 area 0 · network 209.165.200.224 0.0.0.31 area 0','']]},
   {h:'PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])}],
  test:`R-A : <code>ping 209.165.200.225<\/code> répond. Depuis PC1, <code>ping 192.168.1.1<\/code> répond, mais <code>ping 192.168.1.254<\/code> échoue : l’adresse virtuelle n’existe pas encore.`,
  v:{b:[cB('ra','R-A',[HOST,ip('g0/0','192.168.1.1',M24),ip('g0/1','10.0.1.1',M30),up('g0/0'),up('g0/1'),o('192.168.1.1','192.168.1.0','0.0.0.255','LAN dans OSPF'),o('10.0.1.1','10.0.1.0','0.0.0.3','Liaison vers R-FAI dans OSPF')]),
   cB('rb','R-B',[HOST,ip('g0/0','192.168.1.2',M24),ip('g0/1','10.0.2.1',M30),up('g0/0'),up('g0/1'),o('192.168.1.2','192.168.1.0','0.0.0.255','LAN dans OSPF'),o('10.0.2.1','10.0.2.0','0.0.0.3','Liaison vers R-FAI dans OSPF')]),
   cB('rf','R-FAI',[HOST,ip('lo0','209.165.200.225','255.255.255.224'),o('209.165.200.225','209.165.200.224','0.0.0.31','« Internet » dans OSPF')],{opt:true})]}},
 {id:'hsrpa',titre:'HSRP sur R-A (routeur actif)',min:14,
  notion:'HSRP : adresse virtuelle, priorité, preempt (ton TP 2.4.3.4 HSRP et GLBP)',
  obj:'Créer la passerelle virtuelle et faire de R-A le routeur actif.',
  consigne:`<p>Sur l’interface LAN de R-A : groupe HSRP 1, adresse virtuelle 192.168.1.254, priorité 150, reprise de la main à son retour (preempt).<\/p>`,
  ind:[`Trois réglages HSRP, tous sur l’interface LAN, tous avec le numéro de groupe : l’adresse virtuelle, la priorité (100 par défaut), preempt.`,
   `interface g0/0, puis standby 1 … trois fois.`,
   `<code>standby 1 ip 192.168.1.254<\/code> · <code>standby 1 priority ___<\/code> · <code>standby 1 _______<\/code>`],
  sol:[{h:'Sur R-A',d:'R-A',c:[['interface g0/0','Interface LAN.'],['standby 1 ip 192.168.1.254','Adresse virtuelle du groupe 1 = la passerelle des PC.'],['standby 1 priority 150','Plus haute que 100 (R-B) : R-A sera actif.'],['standby 1 preempt','R-A reprend le rôle actif quand il revient.']]}],
  test:`Message <code>%HSRP-6-STATECHANGE: GigabitEthernet0/0 Grp 1 state Standby -> Active<\/code>. <code>show standby brief<\/code> : Active, Virtual IP 192.168.1.254.`,
  v:{b:[cB('ra','R-A',[{k:'sb',i:'g0/0',g:1,ip:'192.168.1.254',pri:150,pre:true,st:'active'}],{what:'la sortie de show standby brief et de show running-config',help:'Sur R-A (#) : <code>show standby brief<\/code> puis <code>show running-config<\/code>, copie et colle ici.'})]}},
 {id:'hsrpb',titre:'HSRP sur R-B (secours) et test',min:8,
  notion:'HSRP : même groupe, même adresse virtuelle ; routeur actif / en attente',
  obj:'Ajouter le routeur de secours et vérifier que la passerelle répond.',
  consigne:`<p>Sur l’interface LAN de R-B : même groupe, même adresse virtuelle, priorité par défaut. Puis depuis PC1 : <code>ping 192.168.1.254<\/code> et <code>ping 209.165.200.225<\/code>.<\/p>`,
  ind:[`Le secours n’a besoin que de l’adresse virtuelle, dans le même groupe.`,
   `Une seule commande standby sur R-B. show standby brief : R-B en Standby, R-A en Active.`,
   `R-B : <code>interface g0/0<\/code> → <code>standby 1 ip 192.168.1.254<\/code>`],
  sol:[{h:'Sur R-B',d:'R-B',c:[['interface g0/0 · standby 1 ip 192.168.1.254','Même groupe, même adresse virtuelle ; priorité 100 par défaut.'],['end · copy running-config startup-config','(sur R-A aussi)']]},{h:'PC1',c:[['ping 192.168.1.254 · ping 209.165.200.225','Réponses.']]}],
  test:`<code>show standby brief<\/code> sur R-B : <strong>Standby<\/strong>, Active = 192.168.1.1. PC1 joint 209.165.200.225.`,
  v:{b:[cB('rb','R-B',[{k:'sb',i:'g0/0',g:1,ip:'192.168.1.254',pri:100,st:'standby'}],{what:'la sortie de show standby brief et de show running-config',help:'Sur R-B (#) : <code>show standby brief<\/code> puis <code>show running-config<\/code>, copie et colle ici.'}),pB('PC1 : ipconfig, puis tes ping',[{k:'pcs',L:PCS,all:false},png('192.168.1.254',{need:1}),png('209.165.200.225',{need:1})])]}},
 {id:'bascule',titre:'Test de bascule',min:14,
  notion:'HSRP : bascule vers le secours, preempt au retour (ton TP 2.4.3.4)',
  obj:'Prouver que les PC gardent leur passerelle quand R-A tombe.',
  consigne:`<p>PC1 : <code>ping -t 209.165.200.225<\/code>. Sur R-A : <code>interface g0/0<\/code>, <code>shutdown<\/code>. Observe : quelques pertes, puis les réponses reprennent (par R-B). <code>show standby brief<\/code> sur R-B : Active. Puis <code>no shutdown<\/code> sur R-A : il redevient actif (preempt). Réponds aux questions.<\/p>`,
  ind:[`R-B n’entend plus R-A : il prend l’adresse virtuelle ET la MAC virtuelle. Les PC ne voient aucune différence.`,
   `Regarde show standby brief sur R-B pendant la panne, puis sur R-A après le no shutdown.`,
   `<code>ping -t …<\/code> (Ctrl+C pour arrêter) · <code>show standby brief<\/code> · <code>arp -a<\/code> sur PC1 : MAC 0000.0c07.ac01`],
  sol:[{h:'Ce qu’on observe',c:[['Panne de R-A','R-B passe Active (message HSRP), le ping reprend après quelques pertes.'],['Retour de R-A (preempt)','R-A redevient Active, R-B repasse Standby.'],['Sans preempt','R-A resterait en Standby à son retour, jusqu’à une panne de R-B.']]}],
  test:`Le ping vers 209.165.200.225 continue (après quelques pertes) pendant la panne de R-A.`,
  v:{intro:'Réponds aux questions, puis colle la sortie du ping de PC1 (facultatif).',quiz:[
   {q:'Avant la panne, qui répond aux paquets envoyés à 192.168.1.254 ?',o:['R-A (actif)','R-B','Les deux à tour de rôle','Le switch'],a:0,w:'Le routeur actif (priorité la plus haute) répond pour l’adresse virtuelle.'},
   {q:'Pendant la panne de R-A, que doit changer l’administrateur sur les PC ?',o:['La passerelle','Le masque','Rien','L’adresse IP'],a:2,w:'R-B prend l’adresse IP et la MAC virtuelles : les PC gardent la même passerelle.'},
   {q:'R-A revient. Grâce à quelle commande redevient-il actif ?',o:['standby 1 priority 150','standby 1 preempt','no shutdown','standby 1 ip'],a:1,w:'preempt : le routeur de plus haute priorité reprend le rôle actif dès son retour.'},
   {q:'Quelle MAC virtuelle HSRP voit PC1 dans arp -a (groupe 1) ?',o:['0007.b400.0101','0000.0c07.ac01','ffff.ffff.ffff','La MAC de R-A'],a:1,w:'HSRP version 1 : 0000.0c07.acXX, XX = numéro de groupe en hexadécimal.'}],
   b:[pB('PC1 : sortie de ping -t 209.165.200.225',[png('209.165.200.225',{need:1})],{opt:true})]}},
 {id:'dep',titre:'Dépannage : la bascule ne marche pas',min:12,panne:true,
  notion:'Diagnostic HSRP : show standby brief, groupe, priorité, passerelle des PC',
  obj:'Trouver pourquoi HSRP ne joue pas son rôle.',
  pannes:[
   {inj:'Sur R-B : <code>interface g0/0<\/code>, <code>no standby 1<\/code>, puis <code>standby 2 ip 192.168.1.254<\/code>.',fix:[['interface g0/0 · no standby 2',''],['standby 1 ip 192.168.1.254','Le même numéro de groupe que R-A.']],
    v:{b:[cB('rb','R-B (après correction)',[{k:'sb',i:'g0/0',g:1,ip:'192.168.1.254',pri:100},ln('if:g0/0','standby 2 ip *',{no:true,lab:'Groupe 2 encore présent',w:'Retire ce groupe : les deux routeurs doivent être dans le même groupe.',fix:'interface g0/0 · no standby 2'})])]}},
   {inj:'Sur R-A : <code>interface g0/0<\/code> puis <code>no standby 1 priority<\/code>.',fix:[['interface g0/0 · standby 1 priority 150','À priorité égale (100), c’est l’adresse IP la plus haute qui gagne : R-B (.2) devenait actif.']],
    v:{b:[cB('ra','R-A (après correction)',[{k:'sb',i:'g0/0',g:1,ip:'192.168.1.254',pri:150,pre:true}])]}},
   {inj:'Sur PC2 : passerelle <code>192.168.1.1<\/code>.',fix:[['PC2 › IP Configuration','Default Gateway : 192.168.1.254 (l’adresse virtuelle, pas celle de R-A).']],
    v:{b:[pB('PC2 : ipconfig',[{k:'pcs',L:PCS,all:false}])]}}],
  consigne:`<p>Applique la panne, referme. Refais le test de bascule. Symptôme : « R-B n’est jamais en secours », « ce n’est pas R-A qui est actif » ou « PC2 perd Internet quand R-A tombe ». Trouve et corrige.<\/p>`,
  ind:[`Un routeur HSRP qui se croit seul est « Active » des deux côtés : groupes différents. Le mauvais routeur actif : priorité. Un seul PC touché : sa passerelle.`,
   `show standby brief sur les deux routeurs (groupe, priorité, état, routeur actif), ipconfig sur les PC.`,
   `<code>show standby brief<\/code> → colonne Grp, Pri, State, Active · <code>ipconfig<\/code> → Default Gateway = 192.168.1.254 ?`],
  solIntro:'Méthode : show standby brief sur R-A et R-B, comparés ligne à ligne ; puis ipconfig sur le PC touché.',
  test:`R-A Active, R-B Standby, et PC1 comme PC2 gardent l’accès pendant la panne de R-A.`}],
 memo:[{h:'HSRP (sur l’interface LAN)',c:[['standby 1 ip IP_VIRTUELLE','Sur les deux routeurs.'],['standby 1 priority 150','Le routeur principal (100 par défaut).'],['standby 1 preempt','Reprend la main à son retour.'],['show standby brief','Active / Standby.']]},{h:'Postes',c:[['Passerelle = IP virtuelle','Jamais l’adresse réelle d’un routeur.']]}]}})(),

/* =====================================================================
   10 · Mini-ECF : tout en une heure
   ===================================================================== */
(()=>{const DH=[['PC du VLAN 10','192.168.10.0',M24,'192.168.10.254','198.51.100.20'],['PC du VLAN 20','192.168.20.0',M24,'192.168.20.254','198.51.100.20']];
 return{titre:'Exo 10 : mini-ECF, tout en une heure',
 contexte:`<p><strong>Brasserie Kerlann<\/strong> (fictive). Mise en situation complète, comme à l’ECF : switch, VLAN, routage inter-VLAN, DHCP par serveurs (SRV-BUR dans le VLAN 10, SRV-PROD dans le VLAN 20) et sortie Internet en PAT. Fais d’abord sans indice, en surveillant l’heure.<\/p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>VLAN<\/th><th>Ports<\/th><th>Réseau<\/th><th>Passerelle<\/th><th>DHCP<\/th><\/tr>
<tr><td>10 BUREAUX<\/td><td>Fa0/1, Fa0/2<\/td><td>192.168.10.0/24<\/td><td>192.168.10.254<\/td><td>sauf .1 à .9 et .254<\/td><\/tr>
<tr><td>20 PRODUCTION<\/td><td>Fa0/11, Fa0/12<\/td><td>192.168.20.0/24<\/td><td>192.168.20.254<\/td><td>sauf .1 à .9 et .254<\/td><\/tr><\/table><\/div>
<p>Internet : R-KERLANN G0/1 = <code>203.0.113.10/30<\/code>, fournisseur R-FAI G0/1 = <code>203.0.113.9<\/code>. Serveur DNS (chez le fournisseur) : <code>198.51.100.20<\/code>. Mots de passe : enable <code>class<\/code>, console <code>cisco<\/code>.<\/p>`,
 topo:`                       [R-FAI] G0/0 ── SRV-INTERNET 198.51.100.20
                          | G0/1 203.0.113.9
                          | G0/1 203.0.113.10
                     [R-KERLANN]
                          | G0/0 (sous-interfaces .10 .20)
                          | G0/1 (trunk)
                     [SW-KERLANN]
        Fa0/1   Fa0/2     |     Fa0/11    Fa0/12
       PC-BUR1 PC-BUR2         PC-PROD1  PC-PROD2
        VLAN 10 BUREAUX         VLAN 20 PRODUCTION
        + SRV-BUR (Fa0/3, .5)    + SRV-PROD (Fa0/13, .5) : serveurs DHCP`,
 steps:[
 {id:'sw',titre:'Switch : base, VLAN et trunk',min:14,
  notion:'Configuration de base, VLAN, trunk (fiche VLAN, doc « Configuration de base »)',
  obj:'Le switch complet en moins d’un quart d’heure.',
  consigne:`<p><code>SW-KERLANN<\/code> : configuration de base (enable secret <code>class<\/code>, console <code>cisco<\/code> + login, no ip domain-lookup, service password-encryption), VLAN 10 <code>BUREAUX<\/code> et 20 <code>PRODUCTION<\/code>, ports access, G0/1 en trunk. Sauvegarde.<\/p>`,
  ind:[`Base, VLAN, ports, trunk, sauvegarde : dans cet ordre, sans rien oublier.`,
   `Tout est dans les labs 2 et 3.`,
   `<code>hostname<\/code> · <code>enable secret<\/code> · <code>line console 0<\/code> · <code>vlan 10<\/code> · <code>interface range fa0/1 - 2<\/code> · <code>interface g0/1<\/code> → <code>switchport mode trunk<\/code>`],
  sol:[{h:'Sur SW-KERLANN',d:'SW-KERLANN',c:[...baseSol('SW-KERLANN').slice(1),['vlan 10 · name BUREAUX',''],['vlan 20 · name PRODUCTION',''],['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10',''],['interface range fa0/11 - 12 · switchport mode access · switchport access vlan 20',''],['interface g0/1 · switchport mode trunk',''],['end · copy running-config startup-config','']]}],
  test:`<code>show vlan brief<\/code> : les 4 ports dans leurs VLAN, G0/1 absent (trunk).`,
  v:{b:[vB('sw','SW-KERLANN',[BASE,vl(10,'BUREAUX'),vl(20,'PRODUCTION'),acc(['fa0/1','fa0/2'],10),acc(['fa0/11','fa0/12'],20),tr('g0/1')])]}},
 {id:'ros',titre:'Routeur : sous-interfaces et sortie Internet',min:12,
  notion:'Router-on-a-stick, route par défaut (fiche VLAN § 4, cours Les routeurs)',
  obj:'Passerelles des deux VLAN et lien vers le fournisseur.',
  consigne:`<p>Tape la configuration de R-FAI donnée ci-dessous. <code>R-KERLANN<\/code> : G0/0 allumée, sous-interfaces .10 et .20 (passerelles .254), G0/1 = 203.0.113.10/30, route par défaut vers le fournisseur.<\/p>
<p><strong>R-FAI (à recopier) :<\/strong> <code>hostname R-FAI<\/code> · <code>interface g0/1<\/code> · <code>ip address 203.0.113.9 255.255.255.252<\/code> · <code>no shutdown<\/code> · <code>interface g0/0<\/code> · <code>ip address 198.51.100.254 255.255.255.0<\/code> · <code>no shutdown<\/code>. SRV-INTERNET : 198.51.100.20 /24, passerelle 198.51.100.254.<\/p>`,
  ind:[`Deux sous-interfaces comme au lab 3, une interface publique et une route par défaut comme au lab 8.`,
   `Encapsulation avant l’adresse ; /30 = 255.255.255.252.`,
   `<code>interface g0/0.10<\/code> → <code>encapsulation dot1Q 10<\/code> → <code>ip address 192.168.10.254 255.255.255.0<\/code> · <code>ip route 0.0.0.0 0.0.0.0 203.0.113.9<\/code>`],
  sol:[{h:'Sur R-FAI (donné)',d:'R-FAI',c:[['hostname R-FAI',''],['interface g0/1 · ip address 203.0.113.9 255.255.255.252 · no shutdown',''],['interface g0/0 · ip address 198.51.100.254 255.255.255.0 · no shutdown','']]},
   {h:'Sur R-KERLANN',d:'R-KERLANN',c:[['hostname R-KERLANN',''],['interface g0/0 · no shutdown',''],['interface g0/0.10 · encapsulation dot1Q 10 · ip address 192.168.10.254 255.255.255.0',''],['interface g0/0.20 · encapsulation dot1Q 20 · ip address 192.168.20.254 255.255.255.0',''],['interface g0/1 · ip address 203.0.113.10 255.255.255.252 · no shutdown',''],['exit · ip route 0.0.0.0 0.0.0.0 203.0.113.9','Vers le fournisseur.']]}],
  test:`<code>show ip interface brief<\/code> : G0/0, G0/0.10, G0/0.20, G0/1 up / up. R-KERLANN : <code>ping 198.51.100.20<\/code> répond.`,
  v:{b:[cB('r','R-KERLANN',[HOST,up('g0/0'),sub('g0/0',10,'192.168.10.254',M24),sub('g0/0',20,'192.168.20.254',M24),ip('g0/1','203.0.113.10',M30,'Internet'),up('g0/1'),rte('0.0.0.0','0.0.0.0','203.0.113.9',{lab:'Route par défaut'})])]}},
 {id:'dhcp',titre:'DHCP : un serveur par VLAN',min:14,
  notion:'Serveur DHCP réglé dans sa fenêtre Services : pool, passerelle (option 3), DNS (option 6), première adresse, masque, nombre d’adresses (fiches DHCP)',
  obj:'Les PC des deux VLAN reçoivent leur adresse automatiquement, d’un serveur placé dans leur VLAN.',
  consigne:`<p>Ajoute <strong>SRV-BUR<\/strong> sur Fa0/3 (VLAN 10, IP fixe <code>192.168.10.5/24<\/code>) et <strong>SRV-PROD<\/strong> sur Fa0/13 (VLAN 20, IP fixe <code>192.168.20.5/24<\/code>), passerelle .254 de leur VLAN. Mets ces deux ports dans le bon VLAN.<\/p><p>Sur chaque serveur : Services > DHCP, Service On, un pool : passerelle .254, DNS 198.51.100.20, adresses à partir de .10 (les .1 à .9 restent pour les IP fixes). Passe les 4 PC en DHCP. <strong>Rien à taper sur le routeur.<\/strong><\/p><p>Pourquoi un serveur par réseau : un PC qui cherche une adresse envoie un broadcast (un message à tout son réseau local). Le routeur ne le laisse pas passer : le serveur doit donc être dans le même réseau (le même VLAN) que les PC.<\/p>`,
  ind:[`Un serveur par VLAN, branché sur un port de ce VLAN. Pour chaque pool : passerelle, DNS, première adresse, masque, nombre d’adresses.`,
   `Switch : le port d’un serveur se règle comme celui d’un PC. Serveur › Services › DHCP › Service On, modifie « serverPool » puis Save.`,
   `<code>interface fa0/13<\/code> → <code>switchport access vlan __<\/code> · SRV-PROD : Start IP 192.168.20.___, masque 255.255.255.___, ___ adresses (jusqu’à .253)`],
  sol:[{h:'Sur SW-KERLANN',d:'SW-KERLANN',c:[['interface fa0/3 · switchport mode access · switchport access vlan 10','Port de SRV-BUR.'],['interface fa0/13 · switchport mode access · switchport access vlan 20','Port de SRV-PROD.'],['end · copy running-config startup-config','']]},
   {h:'SRV-BUR (VLAN 10)',c:[['IP fixe 192.168.10.5 / 255.255.255.0 / 192.168.10.254',''],['SRV-BUR > Services > DHCP : Service On',''],['Pool Name : BUREAUX (en modifiant serverPool), puis Default Gateway : 192.168.10.254','Passerelle donnée aux PC (option 3).'],['DNS Server : 198.51.100.20','Serveur DNS donné aux PC (option 6).'],['Start IP Address : 192.168.10.10 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.10.10 restent pour les IP fixes.'],['Maximum Number of Users : 244 · Save','De 192.168.10.10 à 192.168.10.253.']]},
   {h:'SRV-PROD (VLAN 20)',c:[['IP fixe 192.168.20.5 / 255.255.255.0 / 192.168.20.254',''],['SRV-PROD > Services > DHCP : Service On',''],['Pool Name : PRODUCTION (en modifiant serverPool), puis Default Gateway : 192.168.20.254','Passerelle donnée aux PC (option 3).'],['DNS Server : 198.51.100.20','Serveur DNS donné aux PC (option 6).'],['Start IP Address : 192.168.20.10 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.20.10 restent pour les IP fixes.'],['Maximum Number of Users : 244 · Save','De 192.168.20.10 à 192.168.20.253.']]},
   {h:'Sur les PC',c:[['Desktop › IP Configuration › DHCP','Chaque PC demande son adresse.']]}],
  test:`Chaque PC reçoit une adresse .10 ou plus de son VLAN, la bonne passerelle et le DNS. Le réglage des serveurs ne se voit pas dans un show : colle l’<code>ipconfig /all<\/code> des PC.`,
  v:{b:[pB('Un PC par VLAN en DHCP : ipconfig /all',[{k:'pcs',dh:DH}])]}},
 {id:'pat',titre:'PAT vers Internet',min:12,
  notion:'NAT/PAT : inside, outside, liste d’accès, overload (cours NAT/PAT)',
  obj:'Les deux VLAN sortent sur Internet avec l’adresse 203.0.113.10.',
  consigne:`<p>Sur R-KERLANN : côté interne = les deux sous-interfaces, côté externe = G0/1 ; liste d’accès 1 qui autorise les deux réseaux des VLAN ; règle PAT vers l’adresse de G0/1. Sauvegarde.<\/p>`,
  ind:[`Attention : ici, les adresses privées arrivent sur les SOUS-interfaces : c’est sur elles qu’on met ip nat inside.`,
   `Deux lignes access-list 1 (une par réseau), ou une seule qui couvre 192.168.0.0/16 si tu sais pourquoi.`,
   `<code>interface g0/0.10<\/code> → <code>ip nat inside<\/code> · <code>access-list 1 permit 192.168.20.0 0.0.0.255<\/code> · <code>ip nat inside source list 1 interface g0/1 overload<\/code>`],
  sol:[{h:'Sur R-KERLANN',d:'R-KERLANN',c:[['interface g0/0.10 · ip nat inside',''],['interface g0/0.20 · ip nat inside',''],['interface g0/1 · ip nat outside',''],['exit · access-list 1 permit 192.168.10.0 0.0.0.255',''],['access-list 1 permit 192.168.20.0 0.0.0.255',''],['ip nat inside source list 1 interface g0/1 overload','PAT.'],['end · copy running-config startup-config','']]}],
  test:`Un PC de chaque VLAN : <code>ping 198.51.100.20<\/code> répond ; <code>show ip nat translations<\/code> montre leurs adresses traduites en 203.0.113.10.`,
  v:{b:[cB('r','R-KERLANN',[ln('if:g0/0.10','ip nat inside',{lab:'G0/0.10 : ip nat inside',w:'Le trafic du VLAN 10 entre par cette sous-interface : elle doit être inside.'}),ln('if:g0/0.20','ip nat inside',{lab:'G0/0.20 : ip nat inside',w:'Le trafic du VLAN 20 entre par cette sous-interface : elle doit être inside.'}),ln('if:g0/1','ip nat outside',{lab:'G0/1 : ip nat outside'}),{k:'acl',l:1,n:'192.168.10.0',w:'0.0.0.255'},{k:'acl',l:1,n:'192.168.20.0',w:'0.0.0.255'},ln('g','ip nat inside source list 1 interface g0/1 overload',{lab:'Règle PAT (overload)'}),SAVE])]}},
 {id:'final',titre:'Vérification finale',min:8,
  notion:'Commandes de vérification devant le jury',
  obj:'Prouver que tout fonctionne, comme à l’ECF.',
  consigne:`<p>Sur un PC de chaque VLAN : <code>ipconfig /all<\/code> puis <code>ping 198.51.100.20<\/code>. Colle tout.<\/p>`,
  ind:[`Le jury veut des preuves : configuration reçue, accès Internet.`,
   `ipconfig /all (adresse, passerelle, DNS), puis le ping.`,
   `<code>ipconfig /all<\/code> → <code>ping 198.51.100.20<\/code>`],
  sol:[{h:'Résultat attendu',c:[['PC-BUR1 : 192.168.10.10 / passerelle .254 / DNS 198.51.100.20 · ping OK',''],['PC-PROD1 : 192.168.20.10 / passerelle .254 / DNS 198.51.100.20 · ping OK','']]}],
  test:`Les deux PC ont une configuration complète et joignent SRV-INTERNET.`,
  v:{b:[pB('Un PC par VLAN : ipconfig /all, puis ping 198.51.100.20',[{k:'pcs',dh:DH},png('198.51.100.20',{need:1})])]}}],
 memo:[{h:'Ordre de travail ECF',c:[['1. Switch : base, VLAN, ports, trunk','Vérifie : show vlan brief.'],['2. Routeur : sous-interfaces, WAN, route par défaut','Vérifie : show ip interface brief, ping.'],['3. DHCP : un serveur par VLAN (Services > DHCP)','Vérifie : ipconfig /all.'],['4. PAT : inside (sous-interfaces), outside, ACL, overload','Vérifie : show ip nat translations.'],['5. copy running-config startup-config partout','']]}]}})()
];
const KEEP=[[3,'VLSM et routage statique','VLSM + statique'],[5,'EIGRP et route par défaut','EIGRP'],[6,'Hors cours : DHCP tapé dans un routeur + relais','Hors cours · DHCP routeur'],[9,'Mini-ECF','Mini-ECF']];
KEEP.forEach(([i,niveau,c],k)=>{const x=X[i],num=11+k;Object.assign(x,{id:'l'+num,lab:true,num,niveau,court:`Lab ${num} · ${c}`,titre:x.titre.replace(/^Exo \d+ : /,`Lab ${num} : `),jour:'Lab d’1 heure',debut:'18:30',pauses:[]});D.push(x)});
})();

/* Labs 15 à 18 : RIP v2 (1 h), routes statiques sur 3 routeurs (1 h), puis deux grands labs de 2 h.
   Même format que labs1.js / labs2.js (vérification décrite par chk). Entreprises fictives. */
(()=>{
const L=[];
const NAT_DOC=`Notion NAT/PAT : ton cours NAT/PAT. Syntaxe Cisco (<code>ip nat inside<\/code> / <code>outside<\/code>, <code>ip nat inside source list … interface … overload<\/code>, <code>ip nat inside source static<\/code>) : documentation Cisco officielle, guide « Configuring NAT for IP Address Conservation ».`;
/* bloc de solution « interfaces d'un routeur » */
const IFSOL=(h,ifs)=>({h:`Sur ${h}`,c:[[`hostname ${h}`,''],...ifs.flatMap(([c,ip,p,o])=>[[`interface ${c}`,o&&o.lab?o.lab:''],[`ip address ${ip} ${p===24?'255.255.255.0':p===30?'255.255.255.252':'255.255.255.248'}`,''],...(o&&o.dce?[['clock rate 128000','Côté DCE seulement.']]:[]),['no shutdown','']]),['end · copy running-config startup-config','']]});
const RIPSOL=(h,lan)=>({h:`Sur ${h}`,c:[['router rip','Mode de configuration RIP.'],['version 2','RIP v2 envoie les masques.'],[`network ${lan}`,'Son LAN (réseau de classe C).'],['network 10.0.0.0','Les liaisons série : RIP prend le réseau « par classe », 10.0.0.0 couvre les deux /30.'],['passive-interface g0/0','Pas de mises à jour RIP vers le LAN (aucun routeur de ce côté).'],['no auto-summary','Désactive le résumé automatique.'],['end · copy running-config startup-config','']]});

/* ============================== LAB 15 : RIP v2 sur trois routeurs ============================== */
const R15={N:[['g0/0','192.168.11.254',24,{lab:'LAN Nord'}],['s0/0/0','10.11.0.1',30,{lab:'vers le centre',dce:true}]],
 C:[['g0/0','192.168.12.254',24,{lab:'LAN Centre'}],['s0/0/0','10.11.0.2',30,{lab:'vers le nord',dte:true}],['s0/0/1','10.11.0.5',30,{lab:'vers le sud',dce:true}]],
 S:[['g0/0','192.168.13.254',24,{lab:'LAN Sud'}],['s0/0/0','10.11.0.6',30,{lab:'vers le centre',dte:true}]]};
L.push({id:'l15',lab:true,num:15,niveau:'3 routeurs, RIP v2',court:'Lab 15 · RIP v2',titre:'Lab 15 : trois ateliers reliés par RIP v2',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Imprimerie Garnier<\/strong> (fictive) a trois ateliers en ligne : <strong>nord<\/strong>, <strong>centre<\/strong>, <strong>sud<\/strong>, reliés par deux liaisons série. Les routeurs s’échangent leurs réseaux avec <strong>RIP version 2<\/strong> : chaque routeur annonce ses réseaux à ses voisins, et le chemin choisi est celui qui traverse le moins de routeurs (le nombre de sauts).<\/p>
<p>LAN : nord <code>192.168.11.0/24<\/code>, centre <code>192.168.12.0/24<\/code>, sud <code>192.168.13.0/24<\/code> (routeurs en .254, un PC en .1). Liaisons : nord–centre <code>10.11.0.0/30<\/code> (nord .1, DCE), centre–sud <code>10.11.0.4/30<\/code> (centre .5, DCE). Les routeurs ont un module HWIC-2T.<\/p>`,
 topo:`  PC-NORD --[R-NORD] S0/0/0 (DCE) ==10.11.0.0/30== S0/0/0 [R-CENTRE] S0/0/1 (DCE) ==10.11.0.4/30== S0/0/0 [R-SUD]-- PC-SUD
  .11.1      G0/0 .254   .1                          .2        G0/0 .254   .5                         .6   G0/0 .254   .13.1
                                                                  |
                                                            PC-CENTRE 192.168.12.1
  (PC branchés directement sur G0/0, câble croisé)`,
 steps:[
 {id:'intf',titre:'Interfaces des trois routeurs',min:18,notion:'Interfaces LAN et série, /30, clock rate (cours Routeurs)',
  obj:'Adresser et allumer toutes les interfaces.',
  consigne:`<p>Câble selon le schéma (R-NORD côté DCE vers le centre, R-CENTRE côté DCE vers le sud). Noms <code>R-NORD<\/code>, <code>R-CENTRE<\/code>, <code>R-SUD<\/code>. Configure toutes les interfaces, horloge 128000 côté DCE, allume-les, sauvegarde.<\/p>`,
  ind:[`Chaque /30 a deux adresses utilisables : .1/.2 pour la 1re liaison, .5/.6 pour la 2e. R-CENTRE a trois interfaces.`,`/30 = 255.255.255.252. clock rate seulement sur les interfaces côté DCE (R-NORD S0/0/0 et R-CENTRE S0/0/1).`,`R-CENTRE : <code>interface s0/0/1<\/code> → <code>ip address 10.11.0.5 255.255.255.252<\/code> → <code>clock rate 128000<\/code> → <code>no shutdown<\/code>`],
  sol:[IFSOL('R-NORD',R15.N),IFSOL('R-CENTRE',R15.C),IFSOL('R-SUD',R15.S)],
  test:`<code>show ip interface brief<\/code> : tout en up / up. R-CENTRE joint <code>10.11.0.1<\/code> et <code>10.11.0.6<\/code>.`,
  chk:{dev:[{h:'R-NORD',ifs:R15.N,save:true},{h:'R-CENTRE',ifs:R15.C,save:true},{h:'R-SUD',ifs:R15.S,save:true}]}},
 {id:'rip',titre:'RIP version 2',min:15,notion:'RIP v2 : router rip, version 2, network par classe, passive-interface (fiche Routage dynamique § 3)',
  obj:'Faire annoncer par chaque routeur tous ses réseaux.',
  consigne:`<p>Sur chaque routeur : RIP version 2, annonce de tous ses réseaux, pas de mises à jour vers le LAN (passive-interface), pas de résumé automatique.<\/p>`,
  ind:[`RIP annonce les réseaux « par classe » : pas de masque dans la ligne network. Les deux /30 font partie du même réseau de classe A.`,`Mode config-router (router rip), puis version, une ligne network par réseau de classe, passive-interface vers le LAN, no auto-summary.`,`<code>router rip<\/code> → <code>version _<\/code> → <code>network 192.168.1_.0<\/code> → <code>network __.0.0.0<\/code> → <code>passive-interface g0/0<\/code> → <code>no auto-summary<\/code>`],
  sol:[RIPSOL('R-NORD','192.168.11.0'),RIPSOL('R-CENTRE','192.168.12.0'),RIPSOL('R-SUD','192.168.13.0')],
  test:`Attends ~30 s : <code>show ip route<\/code> montre des lignes <strong>R<\/strong> ; <code>show ip protocols<\/code> indique RIP version 2.`,
  chk:{dev:[{h:'R-NORD',rip:['192.168.11.0','10.11.0.0'],save:true},{h:'R-CENTRE',rip:['192.168.12.0','10.11.0.0'],save:true},{h:'R-SUD',rip:['192.168.13.0','10.11.0.0'],save:true}]}},
 {id:'pc',titre:'PC et test de bout en bout',min:7,notion:'Passerelle par défaut',
  obj:'Vérifier que le nord joint le sud.',
  consigne:`<p>PC-NORD <code>192.168.11.1<\/code>, PC-CENTRE <code>192.168.12.1<\/code>, PC-SUD <code>192.168.13.1<\/code>, /24, passerelle .254. Teste PC-NORD → PC-SUD.<\/p>`,
  ind:[`Passerelle = le routeur de son atelier.`,`Si le ping échoue : sur R-NORD, y a-t-il une ligne R vers 192.168.13.0 ?`,`PC-SUD : 192.168.13.1 / 255.255.255.0 / passerelle 192.168.13.<b>___<\/b>`],
  sol:[{h:'Sur les PC',c:[['PC-NORD','192.168.11.1 / 255.255.255.0 / passerelle 192.168.11.254'],['PC-CENTRE','192.168.12.1 / 255.255.255.0 / passerelle 192.168.12.254'],['PC-SUD','192.168.13.1 / 255.255.255.0 / passerelle 192.168.13.254']]}],
  test:`PC-NORD → <code>ping 192.168.13.1<\/code> répond.`,
  chk:{pcs:[{n:'PC-NORD',ip:'192.168.11.1',p:24,gw:'192.168.11.254'},{n:'PC-CENTRE',ip:'192.168.12.1',p:24,gw:'192.168.12.254'},{n:'PC-SUD',ip:'192.168.13.1',p:24,gw:'192.168.13.254'}],ping:'un ping du nord vers le sud',pingWhy:'Regarde show ip route sur chaque routeur : il faut des lignes R vers les LAN des autres ateliers.'}},
 {id:'verif',titre:'Lire la table de routage RIP',min:8,notion:'show ip route : R, [120/sauts] (fiche Routage dynamique § 7)',
  obj:'Expliquer les routes RIP comme devant le jury.',
  consigne:`<p>Sur R-NORD, affiche la table de routage. Explique : que veut dire <code>[120/2]<\/code> sur la route vers le sud ?<\/p>`,
  ind:[`Une seule commande show pour la table de routage.`,`R = appris par RIP ; entre crochets : distance administrative / métrique. Pour RIP, la métrique est le nombre de sauts (routeurs traversés).`,`<code>show ip route<\/code> → <code>R 192.168.13.0/24 [120/_] via 10.11.0.2<\/code>`],
  sol:[{h:'Sur R-NORD (#)',c:[['show ip route','R 192.168.12.0/24 [120/1] et R 192.168.13.0/24 [120/2] via 10.11.0.2 : 120 = distance administrative de RIP, 2 = deux routeurs à traverser.']]}],
  test:`Trois lignes R : 192.168.12.0, 192.168.13.0 et 10.11.0.4/30.`,
  chk:{quiz:[{q:'Dans [120/2], que vaut 2 ?',o:['La distance administrative','Le nombre de sauts (routeurs à traverser)','La bande passante','Le numéro de processus'],a:1,w:'pour RIP, la métrique est le nombre de sauts ; 120 est la distance administrative.'}],
   dev:[{h:'R-NORD',what:'la sortie de show ip route',help:'Sur R-NORD : <code>show ip route<\/code>.',rtNeed:[['R','192.168.12.0',24],['R','192.168.13.0',24],['R','10.11.0.4',30]]}]}},
 {id:'panne',titre:'Dépannage : deux pannes RIP',min:12,notion:'Diagnostic RIP : show ip protocols, show running-config',
  obj:'Retrouver deux pannes à partir des symptômes.',
  consigne:`<p>Introduis ces pannes, puis oublie-les : sur R-CENTRE <code>router rip<\/code> → <code>passive-interface s0/0/1<\/code> ; sur R-SUD <code>router rip<\/code> → <code>no network 192.168.13.0<\/code>. Attends 3 minutes (les anciennes routes RIP expirent).<\/p><p>Symptôme : « le sud ne joint plus personne, et plus personne ne joint le LAN sud ». Diagnostique et corrige.<\/p>`,
  ind:[`Deux causes possibles pour un réseau qui n’est plus appris : le routeur ne l’annonce plus, ou un routeur sur le chemin n’envoie plus ses mises à jour.`,`<code>show ip protocols<\/code> liste les réseaux annoncés et les interfaces passives ; compare avec la configuration attendue.`,`R-CENTRE : <code>router rip<\/code> → <code>no passive-interface s0/0/1<\/code> · R-SUD : <code>router rip<\/code> → <code>network 192.168.13.0<\/code>`],
  sol:[{h:'Sur R-CENTRE',c:[['show ip protocols','« Passive Interface(s): Serial0/0/1 » : RIP n’envoie plus rien vers le sud.'],['router rip',''],['no passive-interface s0/0/1','']]},{h:'Sur R-SUD',c:[['show ip protocols','192.168.13.0 manque dans « Routing for Networks ».'],['router rip',''],['network 192.168.13.0','']]}],
  test:`Après ~30 s, PC-NORD joint à nouveau PC-SUD.`,
  chk:{dev:[{h:'R-CENTRE',what:'la partie router rip de show running-config',help:'Après ta correction, sur R-CENTRE : <code>show running-config<\/code>.',rip:['192.168.12.0','10.11.0.0']},{h:'R-SUD',what:'la partie router rip de show running-config',help:'Après ta correction, sur R-SUD : <code>show running-config<\/code>.',rip:['192.168.13.0','10.11.0.0']}]}}
 ],
 pauses:[],
 memo:[{h:'RIP v2',c:[['router rip · version 2','Mode RIP, version 2 (masques envoyés).'],['network RÉSEAU_DE_CLASSE','Sans masque : 10.0.0.0, 172.16.0.0, 192.168.x.0.'],['passive-interface g0/0','Pas de mises à jour vers le LAN.'],['no auto-summary','Pas de résumé automatique.'],['show ip route · show ip protocols','R [120/sauts] ; réseaux annoncés, interfaces passives.']]}]
});

/* ============================== LAB 16 : routes statiques sur trois routeurs ============================== */
const R16={O:[['g0/0','192.168.31.254',24,{lab:'LAN Ouest'}],['s0/0/0','10.30.0.1',30,{lab:'vers le milieu',dce:true}]],
 M:[['g0/0','192.168.32.254',24,{lab:'LAN Milieu'}],['s0/0/0','10.30.0.2',30,{lab:'vers l’ouest',dte:true}],['s0/0/1','10.30.0.5',30,{lab:'vers l’est',dce:true}]],
 E:[['g0/0','192.168.33.254',24,{lab:'LAN Est'}],['s0/0/0','10.30.0.6',30,{lab:'vers le milieu',dte:true}]]};
const ST16={O:[['192.168.32.0',24,'10.30.0.2'],['192.168.33.0',24,'10.30.0.2'],['10.30.0.4',30,'10.30.0.2']],
 M:[['192.168.31.0',24,'10.30.0.1'],['192.168.33.0',24,'10.30.0.6']],
 E:[['192.168.31.0',24,'10.30.0.5'],['192.168.32.0',24,'10.30.0.5'],['10.30.0.0',30,'10.30.0.5']]};
const rl=([n,p,nh])=>[`ip route ${n} ${p===24?'255.255.255.0':'255.255.255.252'} ${nh}`,''];
L.push({id:'l16',lab:true,num:16,niveau:'3 routeurs, routes statiques',court:'Lab 16 · Routes statiques',titre:'Lab 16 : toutes les routes à la main sur trois routeurs',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Fromagerie Blanc<\/strong> (fictive) : trois sites en ligne, <strong>ouest<\/strong>, <strong>milieu<\/strong>, <strong>est<\/strong>. Pas de protocole de routage : <strong>c’est toi qui écris chaque route<\/strong>, dans les deux sens. Puis tu simplifies les sites du bout avec une route par défaut.<\/p>
<p>LAN : ouest <code>192.168.31.0/24<\/code>, milieu <code>192.168.32.0/24<\/code>, est <code>192.168.33.0/24<\/code> (routeurs .254, PC .1). Liaisons : ouest–milieu <code>10.30.0.0/30<\/code> (ouest .1, DCE), milieu–est <code>10.30.0.4/30<\/code> (milieu .5, DCE).<\/p>`,
 topo:`  PC-OUEST --[R-OUEST] S0/0/0 (DCE) ==10.30.0.0/30== S0/0/0 [R-MILIEU] S0/0/1 (DCE) ==10.30.0.4/30== S0/0/0 [R-EST]-- PC-EST
  .31.1      G0/0 .254   .1                          .2        G0/0 .254   .5                         .6  G0/0 .254  .33.1
                                                                  |
                                                            PC-MILIEU 192.168.32.1`,
 steps:[
 {id:'intf',titre:'Interfaces et PC',min:18,notion:'Interfaces LAN et série (cours Routeurs)',
  obj:'Adresser les trois routeurs et les PC.',
  consigne:`<p>Câble (R-OUEST DCE vers le milieu, R-MILIEU DCE vers l’est). Noms <code>R-OUEST<\/code>, <code>R-MILIEU<\/code>, <code>R-EST<\/code> ; toutes les interfaces du schéma, horloge côté DCE, allumées, sauvegardées. Configure aussi les 3 PC (.1, passerelle .254).<\/p>`,
  ind:[`Comme au lab 15 : deux /30, R-MILIEU a trois interfaces.`,`clock rate sur R-OUEST S0/0/0 et R-MILIEU S0/0/1.`,`<code>interface s0/0/0<\/code> → <code>ip address 10.30.0.1 255.255.255.252<\/code> → <code>clock rate 128000<\/code> → <code>no shutdown<\/code>`],
  sol:[IFSOL('R-OUEST',R16.O),IFSOL('R-MILIEU',R16.M),IFSOL('R-EST',R16.E),{h:'Sur les PC',c:[['PC-OUEST','192.168.31.1 / 255.255.255.0 / passerelle 192.168.31.254'],['PC-MILIEU','192.168.32.1 / 255.255.255.0 / passerelle 192.168.32.254'],['PC-EST','192.168.33.1 / 255.255.255.0 / passerelle 192.168.33.254']]}],
  test:`Tout en up / up ; chaque PC joint sa passerelle.`,
  chk:{dev:[{h:'R-OUEST',ifs:R16.O,save:true},{h:'R-MILIEU',ifs:R16.M,save:true},{h:'R-EST',ifs:R16.E,save:true}],pcs:[{n:'PC-OUEST',ip:'192.168.31.1',p:24,gw:'192.168.31.254'},{n:'PC-MILIEU',ip:'192.168.32.1',p:24,gw:'192.168.32.254'},{n:'PC-EST',ip:'192.168.33.1',p:24,gw:'192.168.33.254'}],pcsOpt:true,pcsLab:'PC : ipconfig (facultatif)'}},
 {id:'plan',titre:'Le plan de routage',min:7,notion:'Table de routage : réseaux connectés et réseaux distants',
  obj:'Savoir quelles routes écrire avant de taper.',
  consigne:`<p>Avant de taper, réfléchis : pour chaque routeur, quels réseaux ne sont <strong>pas<\/strong> branchés sur lui, et par quel voisin les joindre ? Réponds aux questions.<\/p>`,
  ind:[`Il y a 5 réseaux en tout (3 LAN, 2 liaisons). Un routeur connaît déjà ceux qui sont branchés sur lui.`,`Le prochain saut est toujours l’adresse du voisin sur la liaison commune.`,`R-OUEST connaît 2 réseaux ; il lui en manque <b>_<\/b>, tous via 10.30.0.<b>_<\/b>.`],
  sol:[{h:'Plan',c:[['R-OUEST : 192.168.32.0, 192.168.33.0, 10.30.0.4/30 via 10.30.0.2','3 routes.'],['R-MILIEU : 192.168.31.0 via 10.30.0.1, 192.168.33.0 via 10.30.0.6','2 routes (les deux liaisons sont connectées).'],['R-EST : 192.168.31.0, 192.168.32.0, 10.30.0.0/30 via 10.30.0.5','3 routes.']]}],
  test:`Tu sais combien de routes taper sur chaque routeur : 3, 2, 3.`,
  chk:{quiz:[
   {q:'Combien de routes statiques faut-il sur R-OUEST pour joindre tous les réseaux ?',o:['1','2','3','5'],a:2,w:'5 réseaux moins les 2 connectés : 192.168.32.0, 192.168.33.0 et 10.30.0.4/30.'},
   {q:'Prochain saut de R-OUEST vers 192.168.33.0 ?',o:['10.30.0.6','10.30.0.1','10.30.0.2','192.168.33.254'],a:2,w:'R-OUEST ne connaît que son voisin direct, R-MILIEU (10.30.0.2) ; c’est lui qui fera suivre.'},
   {q:'R-MILIEU a besoin de combien de routes ?',o:['0','2','3','4'],a:1,w:'les deux liaisons sont connectées ; il lui manque seulement les LAN ouest et est.'},
   {q:'Seules les routes de R-OUEST sont faites. PC-OUEST → PC-EST : que se passe-t-il ?',o:['Ça marche','Échec : R-EST et R-MILIEU ne savent pas renvoyer la réponse','Échec : le câble','Ça marche à moitié'],a:1,w:'il faut aussi la route retour sur chaque routeur.'}]}},
 {id:'static',titre:'Toutes les routes statiques',min:20,notion:'ip route réseau masque prochain-saut (cours Routeurs)',
  obj:'Écrire les 8 routes du plan.',
  consigne:`<p>Tape toutes les routes du plan sur les trois routeurs, sauvegarde, puis teste PC-OUEST → PC-EST.<\/p>`,
  ind:[`Une ligne par réseau manquant : réseau, masque, prochain saut.`,`Masque /24 = 255.255.255.0, /30 = 255.255.255.252. Le réseau est l’adresse de réseau (.0 ou .4), pas une adresse d’interface.`,`R-EST : <code>ip route 10.30.0.0 255.255.255.252 10.30.0._<\/code>`],
  sol:[{h:'Sur R-OUEST',c:[...ST16.O.map(rl),['end · copy running-config startup-config','']]},{h:'Sur R-MILIEU',c:[...ST16.M.map(rl),['end · copy running-config startup-config','']]},{h:'Sur R-EST',c:[...ST16.E.map(rl),['end · copy running-config startup-config','']]}],
  test:`PC-OUEST → <code>ping 192.168.33.1<\/code> répond ; <code>show ip route<\/code> montre les lignes S.`,
  chk:{dev:[{h:'R-OUEST',routes:ST16.O,save:true},{h:'R-MILIEU',routes:ST16.M,save:true},{h:'R-EST',routes:ST16.E,save:true}],ping:'un ping de PC-OUEST vers PC-EST',pcsOpt:true,pcsLab:'PC : ping ouest → est (facultatif)',pingWhy:'Il faut une route dans chaque sens, sur chaque routeur du chemin.'}},
 {id:'def',titre:'Routes par défaut aux deux bouts',min:15,notion:'Route par défaut 0.0.0.0 0.0.0.0 (cours Routeurs)',
  obj:'Remplacer les 3 routes des sites du bout par une seule route par défaut.',
  consigne:`<p>R-OUEST et R-EST n’ont qu’une sortie : R-MILIEU. Sur ces deux routeurs, supprime les 3 routes précises et remplace-les par une route par défaut. R-MILIEU garde ses routes (il a deux sorties). Teste de nouveau.<\/p>`,
  ind:[`Une route par défaut remplace toutes les routes qui partent vers le même voisin.`,`Supprime chaque route avec no devant la même ligne, puis ip route 0.0.0.0 0.0.0.0 voisin. Pourquoi pas sur R-MILIEU ? Il a deux sorties différentes.`,`<code>no ip route 192.168.32.0 255.255.255.0 10.30.0.2<\/code> (×3) · <code>ip route 0.0.0.0 0.0.0.0 10.30.0._<\/code>`],
  sol:[{h:'Sur R-OUEST',c:[...ST16.O.map(r=>['no '+rl(r)[0],'']),['ip route 0.0.0.0 0.0.0.0 10.30.0.2','Tout part vers R-MILIEU.'],['end · copy running-config startup-config','']]},{h:'Sur R-EST',c:[...ST16.E.map(r=>['no '+rl(r)[0],'']),['ip route 0.0.0.0 0.0.0.0 10.30.0.5',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip route<\/code> de R-OUEST : une seule ligne S* ; PC-OUEST joint toujours PC-EST.`,
  chk:{dev:[{h:'R-OUEST',routes:ST16.O.map(([n,p,nh])=>[n,p,nh,{def:true}]),save:true},{h:'R-EST',routes:ST16.E.map(([n,p,nh])=>[n,p,nh,{def:true}]),save:true}],ping:'un ping de PC-OUEST vers PC-EST',pcsLab:'PC-OUEST : ping 192.168.33.1'}}
 ],
 pauses:[],
 memo:[{h:'Routes statiques',c:[['ip route RÉSEAU MASQUE PROCHAIN_SAUT','Une par réseau non connecté, dans chaque sens.'],['ip route 0.0.0.0 0.0.0.0 PROCHAIN_SAUT','Route par défaut : un seul voisin de sortie.'],['no ip route …','Supprimer.'],['show ip route','C connecté, S statique, S* par défaut.']]}]
});

/* ============================== LAB 17 (2 h) : VLAN, routeur, liaison série, OSPF, DHCP ============================== */
const R17H=[['s0/0/0','10.40.0.1',30,{lab:'vers le spa',dce:true}]],R17S=[['g0/0','192.168.30.254',24,{lab:'LAN Spa'}],['s0/0/0','10.40.0.2',30,{lab:'vers l’hôtel',dte:true}]];
const P17=[{name:'ACCUEIL',net:'192.168.10.0',p:24,gw:'192.168.10.254',ex:['192.168.10.1','192.168.10.10']},{name:'PERSONNEL',net:'192.168.20.0',p:24,gw:'192.168.20.254',ex:['192.168.20.1','192.168.20.10']}],
 P17S=[{name:'SPA',net:'192.168.30.0',p:24,gw:'192.168.30.254',ex:['192.168.30.1','192.168.30.10']}];
const poolSol=d=>[[`ip dhcp excluded-address ${d.ex[0]} ${d.ex[1]}`,''],[`ip dhcp pool ${d.name}`,''],[`network ${d.net} 255.255.255.0`,''],[`default-router ${d.gw}`,'']];
L.push({id:'l17',lab:true,num:17,niveau:'Grand lab 2 h : VLAN, OSPF, DHCP par serveurs',court:'Lab 17 · 2 h VLAN+OSPF+DHCP',titre:'Lab 17 (2 h) : un hôtel, son spa, VLAN, OSPF et DHCP',jour:'Lab de 2 heures',debut:'18:30',
 contexte:`<p><strong>Hôtel Bellevue<\/strong> (fictif) : à l’hôtel, l’<strong>accueil<\/strong> (VLAN 10) et le <strong>personnel<\/strong> (VLAN 20) partagent un switch, routés par R-HOTEL en router-on-a-stick. Le <strong>spa<\/strong>, dans un bâtiment voisin, a son routeur R-SPA relié par une liaison série. Les deux routeurs s’échangent leurs réseaux par <strong>OSPF<\/strong>, et chaque réseau a son serveur <strong>DHCP<\/strong> (SRV-AC, SRV-PERS, SRV-SPA), branché dans ce réseau.<\/p>
<p>VLAN 10 ACCUEIL <code>192.168.10.0/24<\/code>, VLAN 20 PERSONNEL <code>192.168.20.0/24<\/code>, spa <code>192.168.30.0/24<\/code> (passerelles .254 ; adresses .1 à .10 exclues du DHCP) ; liaison <code>10.40.0.0/30<\/code> (hôtel .1, DCE ; spa .2).<\/p>`,
 topo:`                     [R-HOTEL] S0/0/0 (DCE) .1 ===10.40.0.0/30=== .2 S0/0/0 [R-SPA] G0/0 .254
                        | G0/0 (.10 / .20)                                  |
                        | G0/1 trunk                                    [SW-SPA] (non configuré)
                     [SW-HOTEL]                                       PC-SPA1  PC-SPA2
          Fa0/1  Fa0/2   |   Fa0/11  Fa0/12                           192.168.30.0/24 (DHCP)
          PC-AC1 PC-AC2  |   PC-PE1  PC-PE2
          VLAN 10 ACCUEIL|   VLAN 20 PERSONNEL   (tous en DHCP)
          + SRV-AC (Fa0/3, VLAN 10), SRV-PERS (Fa0/13, VLAN 20), SRV-SPA (switch du spa) : serveurs DHCP`,
 steps:[
 {id:'plan',titre:'Lire le cahier des charges',min:10,notion:'Méthode ECF : plan avant la configuration',
  obj:'Vérifier que tu as compris le travail avant de câbler.',
  consigne:`<p>Construis la topologie (HWIC-2T sur les deux routeurs), puis réponds aux questions.<\/p>`,
  ind:[`Relis le contexte : qui fait la passerelle de quel réseau, quel lien porte plusieurs VLAN.`,`Masque générique d’un /30 : 255.255.255.255 − 255.255.255.252.`,`Trunk sur <b>G0/1<\/b> du switch · masque générique /30 = 0.0.0.<b>_<\/b>`],
  sol:[{h:'Réponses',c:[['Trunk : SW-HOTEL G0/1','Il porte les VLAN 10 et 20 vers le routeur.'],['/30 → 0.0.0.3','Masque générique pour OSPF.'],['3 réseaux annoncés par R-HOTEL','192.168.10.0, 192.168.20.0, 10.40.0.0/30.']]}],
  test:`Topologie construite, questions justes.`,
  chk:{quiz:[
   {q:'Quel port doit être en trunk ?',o:['Fa0/1 du switch','G0/1 du switch','S0/0/0 de R-HOTEL','G0/0 de R-SPA'],a:1,w:'le lien switch–routeur porte les deux VLAN.'},
   {q:'Masque générique d’un /30 dans OSPF ?',o:['0.0.0.255','255.255.255.252','0.0.0.3','0.0.0.4'],a:2,w:'255.255.255.255 − 255.255.255.252 = 0.0.0.3.'},
   {q:'Combien de lignes network OSPF sur R-HOTEL ?',o:['1','2','3','4'],a:2,w:'les deux VLAN et la liaison série.'},
   {q:'Qui distribue les adresses du spa ?',o:['R-HOTEL','SRV-SPA, un serveur branché dans le LAN du spa','SW-SPA','Personne'],a:1,w:'un serveur DHCP doit être dans le même réseau que ses PC : la demande DHCP (broadcast) ne traverse pas un routeur.'}]}},
 {id:'sw',titre:'Le switch de l’hôtel',min:20,notion:'VLAN, ports access, trunk (fiche VLAN)',
  obj:'Créer les VLAN, ranger les ports, faire le trunk.',
  consigne:`<p>SW-HOTEL : VLAN 10 <code>ACCUEIL<\/code> (Fa0/1-2), VLAN 20 <code>PERSONNEL<\/code> (Fa0/11-12) en access, G0/1 en trunk, sauvegarde.<\/p>`,
  ind:[`Créer, nommer, ranger les ports, puis le trunk.`,`interface range pour deux ports d’un coup.`,`<code>vlan 10<\/code> → <code>name ACCUEIL<\/code> · <code>interface range fa0/1 - 2<\/code> → <code>switchport mode access<\/code> → <code>switchport access vlan 10<\/code> · <code>interface g0/1<\/code> → <code>switchport mode trunk<\/code>`],
  sol:[{h:'Sur SW-HOTEL',c:[['hostname SW-HOTEL',''],['vlan 10',''],['name ACCUEIL',''],['vlan 20',''],['name PERSONNEL',''],['interface range fa0/1 - 2',''],['switchport mode access',''],['switchport access vlan 10',''],['interface range fa0/11 - 12',''],['switchport mode access',''],['switchport access vlan 20',''],['interface g0/1',''],['switchport mode trunk',''],['end · copy running-config startup-config','']]}],
  test:`<code>show vlan brief<\/code> et <code>show interfaces trunk<\/code> conformes.`,
  chk:{dev:[{h:'SW-HOTEL',what:'la sortie de show vlan brief et de show running-config',help:'Sur le switch : <code>show vlan brief<\/code> puis <code>show running-config<\/code>.',vlans:[[10,'ACCUEIL'],[20,'PERSONNEL']],acc:{'fa0/1':10,'fa0/2':10,'fa0/11':20,'fa0/12':20},trunk:['g0/1'],save:true}]}},
 {id:'roas',titre:'R-HOTEL : sous-interfaces',min:15,notion:'Router-on-a-stick (fiche VLAN)',
  obj:'Donner une passerelle à chaque VLAN.',
  consigne:`<p>R-HOTEL : G0/0 allumée ; G0/0.10 <code>192.168.10.254/24<\/code>, G0/0.20 <code>192.168.20.254/24<\/code>.<\/p>`,
  ind:[`Une sous-interface par VLAN.`,`Encapsulation avant l’adresse ; G0/0 sans adresse mais allumée.`,`<code>interface g0/0.10<\/code> → <code>encapsulation dot1Q 10<\/code> → <code>ip address 192.168.10.254 255.255.255.0<\/code>`],
  sol:[{h:'Sur R-HOTEL',c:[['hostname R-HOTEL',''],['interface g0/0',''],['no shutdown',''],['interface g0/0.10',''],['encapsulation dot1Q 10',''],['ip address 192.168.10.254 255.255.255.0',''],['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 192.168.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`G0/0, G0/0.10, G0/0.20 up / up.`,
  chk:{dev:[{h:'R-HOTEL',subs:{par:'g0/0',l:[[10,'192.168.10.254',24],[20,'192.168.20.254',24]]},save:true}]}},
 {id:'wan',titre:'La liaison vers le spa',min:15,notion:'Liaison série, clock rate côté DCE (cours Routeurs)',
  obj:'Relier les deux routeurs.',
  consigne:`<p>R-HOTEL S0/0/0 <code>10.40.0.1/30<\/code> (DCE, horloge 128000). R-SPA : nom <code>R-SPA<\/code>, G0/0 <code>192.168.30.254/24<\/code>, S0/0/0 <code>10.40.0.2/30<\/code>. Tout allumé, sauvegardé.<\/p>`,
  ind:[`Deux adresses du /30, l’horloge côté DCE.`,`/30 = 255.255.255.252 ; clock rate seulement sur R-HOTEL.`,`<code>interface s0/0/0<\/code> → <code>ip address 10.40.0.1 255.255.255.252<\/code> → <code>clock rate 128000<\/code> → <code>no shutdown<\/code>`],
  sol:[{h:'Sur R-HOTEL',c:[['interface s0/0/0',''],['ip address 10.40.0.1 255.255.255.252',''],['clock rate 128000',''],['no shutdown',''],['end · copy running-config startup-config','']]},IFSOL('R-SPA',R17S)],
  test:`R-HOTEL → <code>ping 10.40.0.2<\/code> répond.`,
  chk:{dev:[{h:'R-HOTEL',ifs:R17H,save:true},{h:'R-SPA',ifs:R17S,save:true}]}},
 {id:'ospf',titre:'OSPF entre l’hôtel et le spa',min:20,notion:'OSPF : network + masque générique + area 0 (cours Routeurs)',
  obj:'Faire connaître à chaque routeur les réseaux de l’autre.',
  consigne:`<p>OSPF processus 1, zone 0, sur les deux routeurs : chacun annonce tous ses réseaux (sous-interfaces comprises).<\/p>`,
  ind:[`Une ligne network par réseau branché, sous-interfaces comprises.`,`/24 → 0.0.0.255 ; /30 → 0.0.0.3 ; area 0 partout.`,`R-HOTEL : <code>router ospf 1<\/code> → <code>network 192.168.10.0 0.0.0.255 area 0<\/code> → … → <code>network 10.40.0.0 0.0.0.3 area 0<\/code>`],
  sol:[{h:'Sur R-HOTEL',c:[['router ospf 1',''],['network 192.168.10.0 0.0.0.255 area 0',''],['network 192.168.20.0 0.0.0.255 area 0',''],['network 10.40.0.0 0.0.0.3 area 0',''],['end · copy running-config startup-config','']]},{h:'Sur R-SPA',c:[['router ospf 1',''],['network 192.168.30.0 0.0.0.255 area 0',''],['network 10.40.0.0 0.0.0.3 area 0',''],['end · copy running-config startup-config','']]}],
  test:`Message « from LOADING to FULL » ; <code>show ip ospf neighbor<\/code> : FULL.`,
  chk:{dev:[{h:'R-HOTEL',ospf:[['192.168.10.0',24],['192.168.20.0',24],['10.40.0.0',30]],save:true},{h:'R-SPA',ospf:[['192.168.30.0',24],['10.40.0.0',30]],save:true}]}},
 {id:'dhcp',titre:'Un serveur DHCP par réseau',min:20,notion:'Serveur DHCP réglé dans sa fenêtre Services : pool, passerelle, première adresse, masque, nombre d’adresses (cours DHCP)',
  obj:'Distribuer les adresses dans les trois réseaux, depuis trois serveurs.',
  consigne:`<p>Ajoute trois serveurs, chacun dans le réseau qu’il sert : <strong>SRV-AC<\/strong> sur Fa0/3 de SW-HOTEL (VLAN 10, IP fixe <code>192.168.10.10<\/code>), <strong>SRV-PERS<\/strong> sur Fa0/13 (VLAN 20, IP fixe <code>192.168.20.10<\/code>), <strong>SRV-SPA<\/strong> sur le switch du spa (IP fixe <code>192.168.30.10<\/code>). Masque /24, passerelle .254 de leur réseau. Mets Fa0/3 et Fa0/13 dans le bon VLAN.<\/p><p>Sur chaque serveur : Services > DHCP, Service On, un pool : passerelle .254, adresses à partir de .11. <strong>Rien à taper sur les routeurs.<\/strong><\/p><p>Pourquoi un serveur par réseau : un PC qui cherche une adresse envoie un broadcast (un message à tout son réseau local). Le routeur ne le laisse pas passer : le serveur doit donc être dans le même réseau (le même VLAN) que les PC.<\/p>`,
  ind:[`Un serveur par réseau, branché dans ce réseau. Pour chaque pool : passerelle, première adresse, masque, nombre d’adresses.`,`Serveur › Services › DHCP › Service On, modifie « serverPool » puis Save. Sur SW-HOTEL, le port d’un serveur se règle comme celui d’un PC.`,`SW-HOTEL : <code>interface fa0/3<\/code> → <code>switchport access vlan __<\/code> · <code>interface fa0/13<\/code> → <code>switchport access vlan __<\/code> · pools : Start IP 192.168.__.___, ___ adresses`],
  sol:[{h:'Sur SW-HOTEL',c:[['interface fa0/3',''],['switchport mode access',''],['switchport access vlan 10','Port de SRV-AC.'],['interface fa0/13',''],['switchport mode access',''],['switchport access vlan 20','Port de SRV-PERS.'],['end · copy running-config startup-config','']]},
   {h:'SRV-AC (VLAN 10)',c:[['IP fixe 192.168.10.10 / 255.255.255.0 / 192.168.10.254',''],['SRV-AC > Services > DHCP : Service On',''],['Pool Name : ACCUEIL (en modifiant serverPool), puis Default Gateway : 192.168.10.254','Passerelle donnée aux PC (option 3).'],['Start IP Address : 192.168.10.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.10.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.10.11 à 192.168.10.253.']]},
   {h:'SRV-PERS (VLAN 20)',c:[['IP fixe 192.168.20.10 / 255.255.255.0 / 192.168.20.254',''],['SRV-PERS > Services > DHCP : Service On',''],['Pool Name : PERSONNEL (en modifiant serverPool), puis Default Gateway : 192.168.20.254','Passerelle donnée aux PC (option 3).'],['Start IP Address : 192.168.20.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.20.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.20.11 à 192.168.20.253.']]},
   {h:'SRV-SPA',c:[['IP fixe 192.168.30.10 / 255.255.255.0 / 192.168.30.254',''],['SRV-SPA > Services > DHCP : Service On',''],['Pool Name : SPA (en modifiant serverPool), puis Default Gateway : 192.168.30.254','Passerelle donnée aux PC (option 3).'],['Start IP Address : 192.168.30.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.30.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.30.11 à 192.168.30.253.']]}],
  test:`Un PC passé en DHCP reçoit .11 et la passerelle .254 de son réseau. Colle l’<code>ipconfig<\/code> d’un PC par réseau.`,
  chk:{dhcp:[...P17,...P17S],pcsLab:'Un PC par réseau en DHCP : ipconfig'}},
 {id:'pc',titre:'Les PC en DHCP',min:10,notion:'Client DHCP : ipconfig, 169.254',
  obj:'Passer tous les PC en DHCP et tester.',
  consigne:`<p>Passe tous les PC en DHCP. Sur un PC de chaque réseau : <code>ipconfig<\/code>, puis ping d’un PC d’un autre réseau (par exemple PC-SPA1 → PC-AC1).<\/p>`,
  ind:[`Desktop › IP Configuration › DHCP.`,`169.254.x.x = pas de réponse DHCP : serveur de ce réseau (Service On, pool), port du serveur dans le bon VLAN.`,`<code>ipconfig<\/code> → 192.168.__.11 · passerelle .254 · <code>ping<\/code> vers l’autre bâtiment`],
  sol:[{h:'Sur les PC',c:[['DHCP sur chaque PC','Adresses à partir de .11.'],['ping entre l’hôtel et le spa','Répond grâce à OSPF.']]}],
  test:`Chaque PC a une adresse à partir de .11 et joint l’autre bâtiment.`,
  chk:{dhcp:[...P17,...P17S],pcsLab:'PC : ipconfig de quelques PC, puis un ping',ping:'un ping entre l’hôtel et le spa'}},
 {id:'verif',titre:'Recette finale',min:10,notion:'show ip route (O), show ip ospf neighbor',
  obj:'Prouver que tout marche.',
  consigne:`<p>Sur R-SPA : table de routage et voisins OSPF. Explique d’où viennent les lignes O.<\/p>`,
  ind:[`Deux commandes show.`,`O = appris par OSPF, depuis R-HOTEL.`,`<code>show ip route<\/code> · <code>show ip ospf neighbor<\/code>`],
  sol:[{h:'Sur R-SPA (#)',c:[['show ip route','O 192.168.10.0/24 et O 192.168.20.0/24 via 10.40.0.1.'],['show ip ospf neighbor','R-HOTEL en FULL.']]}],
  test:`Deux lignes O vers les VLAN de l’hôtel.`,
  chk:{dev:[{h:'R-SPA',what:'la sortie de show ip route',help:'Sur R-SPA : <code>show ip route<\/code>.',rtNeed:[['O','192.168.10.0',24],['O','192.168.20.0',24],['C','192.168.30.0',24]]}]}}
 ],
 pauses:['wan'],
 memo:[{h:'Ordre de travail',c:[['1. Switch : VLAN, ports, trunk','show vlan brief.'],['2. Routeur : sous-interfaces, liaison série','show ip interface brief.'],['3. OSPF','show ip ospf neighbor, show ip route.'],['4. DHCP : un serveur par réseau (Services > DHCP)','ipconfig sur les PC.'],['5. copy running-config startup-config','Partout.']]}]
});

/* ============================== LAB 18 (2 h) : deux sites en RIP v2, NAT/PAT vers Internet ============================== */
const R18S=[['g0/0','192.168.60.254',24,{lab:'LAN siège'}],['s0/0/0','10.50.0.1',30,{lab:'vers la boutique',dce:true}],['g0/1','203.0.113.9',29,{lab:'vers le fournisseur'}]],
 R18B=[['g0/0','192.168.70.254',24,{lab:'LAN boutique'}],['s0/0/0','10.50.0.2',30,{lab:'vers le siège',dte:true}]],
 R18F=[['g0/0','203.0.113.14',29],['lo0','198.51.100.1',24,{noup:true,lab:'« Internet »'}]];
const NAT18={in:['g0/0','s0/0/0'],out:'g0/1',pat:[['192.168.60.0',24],['192.168.70.0',24]]};
L.push({id:'l18',lab:true,num:18,niveau:'Grand lab 2 h : RIP v2, NAT, PAT',court:'Lab 18 · 2 h RIP+NAT/PAT',titre:'Lab 18 (2 h) : deux sites en RIP v2 et une sortie Internet',jour:'Lab de 2 heures',debut:'18:30',
 contexte:`<p><strong>Cave Rolland<\/strong> (fictive) : le <strong>siège<\/strong> et la <strong>boutique<\/strong> sont reliés par une liaison série et s’échangent leurs réseaux par <strong>RIP v2<\/strong>. Le siège a seul l’accès Internet (bloc public <code>203.0.113.8/29<\/code> donné par le fournisseur) : tous les postes, boutique comprise, sortent par la <strong>PAT<\/strong>, et le serveur web du siège est publié par <strong>NAT statique<\/strong>.<\/p>
<p>Siège <code>192.168.60.0/24<\/code> (R-SIEGE .254, PC-S1 .1, SRV-WEB .10 publié en <code>203.0.113.10<\/code>) ; boutique <code>192.168.70.0/24<\/code> (R-BOUTIQUE .254, PC-B1 .1) ; liaison <code>10.50.0.0/30<\/code> (siège .1 DCE, boutique .2) ; R-SIEGE G0/1 <code>203.0.113.9/29<\/code> ↔ R-FAI <code>203.0.113.14/29<\/code>, « Internet » = Loopback 0 de R-FAI <code>198.51.100.1/24<\/code>.<\/p>`,
 topo:`   PC-S1 .1 ─┐                                                203.0.113.8/29
   SRV-WEB .10┼─[SW-SIEGE]── G0/0 [R-SIEGE] G0/1 .9 ═══════(croisé)═══════ .14 G0/0 [R-FAI] Lo0 198.51.100.1
              192.168.60.0/24   .254   S0/0/0 (DCE) .1
                                          ║ 10.50.0.0/30
                                       .2 S0/0/0
              PC-B1 .1 ── G0/0 .254 [R-BOUTIQUE]     192.168.70.0/24 (PC en direct, câble croisé)`,
 steps:[
 {id:'plan',titre:'Lire le cahier des charges',min:10,notion:'Adressage /29, inside / outside (cours NAT/PAT)',
  obj:'Comprendre les choix avant de configurer.',
  consigne:`<p>Construis la topologie (HWIC-2T sur R-SIEGE et R-BOUTIQUE, câbles du schéma), puis réponds aux questions.<\/p>`,
  ind:[`Un /29 = 8 adresses, dont réseau et diffusion.`,`Le trafic de la boutique entre dans R-SIEGE par la liaison série : elle est côté privé.`,`/29 : <b>6<\/b> adresses utilisables · S0/0/0 de R-SIEGE : ip nat <b>______<\/b>`],
  sol:[{h:'Réponses',c:[['/29 : 6 adresses utilisables (.9 à .14)',''],['S0/0/0 de R-SIEGE : inside','Les paquets de la boutique entrent par là avec une adresse privée.'],['Pas de RIP vers le fournisseur','On n’annonce pas son réseau privé chez le fournisseur : la sortie se fait par une route par défaut.']]}],
  test:`Topologie construite, questions justes.`,
  chk:{quiz:[
   {q:'Combien d’adresses utilisables dans 203.0.113.8/29 ?',o:['8','6','14','30'],a:1,w:'8 adresses moins le réseau (.8) et la diffusion (.15) : .9 à .14.'},
   {q:'Sur R-SIEGE, la liaison série vers la boutique est…',o:['ip nat outside','ip nat inside','sans NAT','en trunk'],a:1,w:'les paquets de la boutique y entrent avec une adresse privée : côté inside.'},
   {q:'Comment la boutique sort-elle sur Internet ?',o:['Par sa propre adresse publique','Par la PAT de R-SIEGE','Elle ne peut pas','Par RIP chez le fournisseur'],a:1,w:'elle envoie tout vers le siège (route par défaut) et R-SIEGE traduit.'},
   {q:'Pourquoi le serveur web a-t-il besoin d’une NAT statique ?',o:['Pour aller plus vite','Pour être joignable depuis Internet sur une adresse fixe','Pour le DHCP','Pour RIP'],a:1,w:'la PAT ne marche que pour les connexions ouvertes de l’intérieur.'}]}},
 {id:'intf',titre:'Interfaces des trois routeurs',min:20,notion:'Interfaces LAN, série et vers le fournisseur (cours Routeurs)',
  obj:'Adresser et allumer toutes les interfaces.',
  consigne:`<p>Noms <code>R-SIEGE<\/code>, <code>R-BOUTIQUE<\/code>, <code>R-FAI<\/code>. Configure les interfaces du schéma (horloge 128000 sur R-SIEGE S0/0/0), et la Loopback 0 de R-FAI. Sauvegarde le siège et la boutique.<\/p>`,
  ind:[`R-SIEGE a trois interfaces : LAN, série, fournisseur.`,`/29 = 255.255.255.248 ; loopback = interface virtuelle, toujours active (interface loopback 0).`,`R-SIEGE : <code>interface g0/1<\/code> → <code>ip address 203.0.113.9 255.255.255.248<\/code> → <code>no shutdown<\/code>`],
  sol:[IFSOL('R-SIEGE',R18S),IFSOL('R-BOUTIQUE',R18B),{h:'Sur R-FAI',c:[['hostname R-FAI',''],['interface g0/0',''],['ip address 203.0.113.14 255.255.255.248',''],['no shutdown',''],['interface loopback 0','Simule Internet.'],['ip address 198.51.100.1 255.255.255.0','']]}],
  test:`Tout en up / up ; R-SIEGE joint 10.50.0.2 et 203.0.113.14.`,
  chk:{dev:[{h:'R-SIEGE',ifs:R18S,save:true},{h:'R-BOUTIQUE',ifs:R18B,save:true},{h:'R-FAI',ifs:R18F}]}},
 {id:'rip',titre:'RIP v2 entre le siège et la boutique',min:20,notion:'RIP v2 (fiche Routage dynamique § 3)',
  obj:'Échanger les deux LAN par RIP, sans rien annoncer au fournisseur.',
  consigne:`<p>RIP version 2 sur R-SIEGE et R-BOUTIQUE : chacun annonce son LAN et la liaison série (pas le réseau du fournisseur), passive-interface vers le LAN, no auto-summary.<\/p>`,
  ind:[`Le réseau 203.0.113.8 ne doit pas apparaître dans RIP : on n’annonce pas ses réseaux au fournisseur.`,`network par classe : 192.168.60.0 ou 192.168.70.0, et 10.0.0.0.`,`<code>router rip<\/code> → <code>version 2<\/code> → <code>network 192.168.60.0<\/code> → <code>network 10.0.0.0<\/code> → <code>passive-interface g0/0<\/code> → <code>no auto-summary<\/code>`],
  sol:[RIPSOL('R-SIEGE','192.168.60.0'),RIPSOL('R-BOUTIQUE','192.168.70.0')],
  test:`Après ~30 s : R-BOUTIQUE a une ligne R vers 192.168.60.0.`,
  chk:{dev:[{h:'R-SIEGE',rip:['192.168.60.0','10.50.0.0'],save:true},{h:'R-BOUTIQUE',rip:['192.168.70.0','10.50.0.0'],save:true}]}},
 {id:'def',titre:'Les routes par défaut',min:15,notion:'Route par défaut (cours Routeurs)',
  obj:'Envoyer vers Internet tout ce qui n’est pas connu.',
  consigne:`<p>R-SIEGE : route par défaut vers le fournisseur (203.0.113.14). R-BOUTIQUE : route par défaut vers le siège (10.50.0.1). Sauvegarde.<\/p>`,
  ind:[`Chaque routeur n’a qu’une sortie vers Internet.`,`ip route 0.0.0.0 0.0.0.0 + l’adresse du voisin dans la bonne direction.`,`R-SIEGE : <code>ip route 0.0.0.0 0.0.0.0 203.0.113.__<\/code> · R-BOUTIQUE : <code>ip route 0.0.0.0 0.0.0.0 10.50.0._<\/code>`],
  sol:[{h:'Sur R-SIEGE',c:[['ip route 0.0.0.0 0.0.0.0 203.0.113.14','Vers le fournisseur.'],['end · copy running-config startup-config','']]},{h:'Sur R-BOUTIQUE',c:[['ip route 0.0.0.0 0.0.0.0 10.50.0.1','Vers le siège.'],['end · copy running-config startup-config','']]}],
  test:`<code>show ip route<\/code> : S* sur chacun. PC-S1 → <code>ping 198.51.100.1<\/code> échoue encore (pas de NAT : normal).`,
  chk:{dev:[{h:'R-SIEGE',routes:[['198.51.100.0',24,'203.0.113.14',{def:true}]],save:true},{h:'R-BOUTIQUE',routes:[['198.51.100.0',24,'10.50.0.1',{def:true}]],save:true}]}},
 {id:'pat',titre:'La PAT pour les deux sites',min:25,notion:'PAT : access-list, inside / outside, overload (cours NAT/PAT)',
  obj:'Faire sortir les deux LAN derrière l’adresse publique du siège.',
  guide:{role:`<p>Rappel du lab 8 : la <strong>PAT<\/strong> remplace l’adresse privée de chaque poste par l’adresse publique de G0/1, en distinguant les postes par un numéro de port. Nouveauté : la boutique arrive par la <strong>liaison série<\/strong>, qui doit donc être <em>inside<\/em> elle aussi, et son réseau doit être dans la liste.<\/p>`,
   demarche:[{h:'Sur R-SIEGE',c:[['access-list 1 permit 192.168.60.0 0.0.0.255','Le siège.'],['access-list 1 permit 192.168.70.0 0.0.0.255','La boutique.'],['interface g0/0 · ip nat inside',''],['interface s0/0/0 · ip nat inside','Le trafic de la boutique entre ici.'],['interface g0/1 · ip nat outside',''],['ip nat inside source list 1 interface g0/1 overload',''],['end · copy running-config startup-config','']]}],
   verif:[['PC-B1 : ping 198.51.100.1','Répond.'],['R-SIEGE : show ip nat translations','Inside local 192.168.70.1 → Inside global 203.0.113.9.']],doc:NAT_DOC},
  consigne:`<p>Configure la PAT sur R-SIEGE pour les deux LAN. Teste depuis PC-S1 et PC-B1 (configure-les : .1 de leur réseau, passerelle .254).<\/p>`,
  ind:[`Trois réglages : la liste (deux réseaux), inside/outside (trois interfaces), la règle overload.`,`Deux lignes dans la même access-list 1 ; inside sur G0/0 et S0/0/0.`,`<code>access-list 1 permit 192.168.70.0 0.0.0.255<\/code> · <code>interface s0/0/0<\/code> → <code>ip nat ______<\/code> · <code>ip nat inside source list 1 interface g0/1 ________<\/code>`],
  sol:[{h:'Sur R-SIEGE',c:[['access-list 1 permit 192.168.60.0 0.0.0.255',''],['access-list 1 permit 192.168.70.0 0.0.0.255',''],['interface g0/0',''],['ip nat inside',''],['interface s0/0/0',''],['ip nat inside',''],['interface g0/1',''],['ip nat outside',''],['exit',''],['ip nat inside source list 1 interface g0/1 overload',''],['end · copy running-config startup-config','']]},{h:'Sur les PC',c:[['PC-S1','192.168.60.1 / 255.255.255.0 / passerelle 192.168.60.254'],['PC-B1','192.168.70.1 / 255.255.255.0 / passerelle 192.168.70.254']]}],
  test:`PC-S1 et PC-B1 joignent 198.51.100.1.`,
  chk:{dev:[{h:'R-SIEGE',nat:NAT18,save:true}],pcs:[{n:'PC-S1',ip:'192.168.60.1',p:24,gw:'192.168.60.254'},{n:'PC-B1',ip:'192.168.70.1',p:24,gw:'192.168.70.254'}],pcsLab:'PC : ipconfig, puis ping 198.51.100.1',ping:'un ping vers 198.51.100.1',pingWhy:'Vérifie la route par défaut, inside/outside (série comprise), la liste et overload.'}},
 {id:'stat',titre:'Publier le serveur web',min:10,notion:'NAT statique (cours NAT/PAT)',
  obj:'Rendre SRV-WEB joignable sur 203.0.113.10.',
  consigne:`<p>SRV-WEB : <code>192.168.60.10/24<\/code>, passerelle .254. Sur R-SIEGE, publie-le sur <code>203.0.113.10<\/code>. Teste depuis R-FAI : <code>ping 203.0.113.10<\/code>.<\/p>`,
  ind:[`Une traduction fixe privée ↔ publique.`,`D’abord l’adresse privée, puis la publique.`,`<code>ip nat inside source static 192.168.60.10 203.0.113.__<\/code>`],
  sol:[{h:'Sur R-SIEGE',c:[['ip nat inside source static 192.168.60.10 203.0.113.10',''],['end · copy running-config startup-config','']]},{h:'Sur SRV-WEB',c:[['SRV-WEB','192.168.60.10 / 255.255.255.0 / passerelle 192.168.60.254']]}],
  test:`R-FAI → <code>ping 203.0.113.10<\/code> répond.`,
  chk:{dev:[{h:'R-SIEGE',nat:{in:['g0/0'],out:'g0/1',stat:[['192.168.60.10','203.0.113.10']]},save:true}],ping:'le ping de R-FAI vers 203.0.113.10',pcsOpt:true,pcsLab:'R-FAI : ping 203.0.113.10 (facultatif)'}},
 {id:'panne',titre:'Dépannage : la boutique n’a plus Internet',min:20,notion:'Diagnostic NAT : show ip nat translations, show running-config',
  obj:'Retrouver deux pannes à partir des symptômes.',
  consigne:`<p>Introduis ces pannes, puis oublie-les : sur R-SIEGE <code>interface s0/0/0<\/code> → <code>no ip nat inside<\/code> ; sur R-BOUTIQUE <code>no ip route 0.0.0.0 0.0.0.0 10.50.0.1<\/code>.<\/p><p>Symptôme : « au siège Internet marche, à la boutique non ; la boutique joint pourtant le siège ». Diagnostique (dans l’ordre : la boutique, puis le siège) et corrige.<\/p>`,
  ind:[`La boutique joint le siège (RIP marche). Pour Internet, il lui faut une route… et le siège doit traduire ses paquets.`,`Sur R-BOUTIQUE : show ip route (y a-t-il une S* ?). Sur R-SIEGE : show running-config, interface Serial0/0/0 (ip nat inside ?).`,`R-BOUTIQUE : <code>ip route 0.0.0.0 0.0.0.0 10.50.0.1<\/code> · R-SIEGE : <code>interface s0/0/0<\/code> → <code>ip nat inside<\/code>`],
  sol:[{h:'Sur R-BOUTIQUE',c:[['show ip route','Plus de « Gateway of last resort ».'],['ip route 0.0.0.0 0.0.0.0 10.50.0.1','']]},{h:'Sur R-SIEGE',c:[['show running-config','Serial0/0/0 sans ip nat inside : les paquets de la boutique ne sont pas traduits.'],['interface s0/0/0',''],['ip nat inside','']]}],
  test:`PC-B1 → <code>ping 198.51.100.1<\/code> répond ; <code>show ip nat translations<\/code> montre 192.168.70.1.`,
  chk:{dev:[{h:'R-BOUTIQUE',what:'la sortie de show running-config',help:'Après ta correction, sur R-BOUTIQUE : <code>show running-config<\/code>.',routes:[['198.51.100.0',24,'10.50.0.1',{def:true}]]},{h:'R-SIEGE',what:'la sortie de show running-config',help:'Après ta correction, sur R-SIEGE : <code>show running-config<\/code>.',nat:NAT18}],ping:'un ping de PC-B1 vers 198.51.100.1',pcsLab:'PC-B1 : ping 198.51.100.1'}}
 ],
 pauses:['def'],
 memo:[{h:'RIP + NAT',c:[['router rip · version 2 · network … · passive-interface g0/0 · no auto-summary','Entre les sites, jamais vers le fournisseur.'],['ip route 0.0.0.0 0.0.0.0 FOURNISSEUR','Sortie Internet du siège.'],['ip nat inside sur chaque interface par où arrive du trafic privé','LAN et liaison série.'],['access-list 1 permit … (une ligne par réseau) · ip nat inside source list 1 interface g0/1 overload','PAT.'],['ip nat inside source static PRIVÉE PUBLIQUE','Publier un serveur.']]}]
});

window.ECF_DATA.push(...L);
})();


/* Entraînement ECF : exercices « Blocs de config » et « Lire un show ». */
(()=>{
const KEY='tssr-ecf-drill';
let D={};try{D=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
D.b=D.b||{};D.s=D.s||{};D.n=D.n||0;D.th=D.th||'all';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1)), pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- Adressage aléatoire ---------- */
const MASK={24:'255.255.255.0',25:'255.255.255.128',26:'255.255.255.192',27:'255.255.255.224',30:'255.255.255.252'};
const WC={24:'0.0.0.255',25:'0.0.0.127',26:'0.0.0.63',27:'0.0.0.31',30:'0.0.0.3'};
function lan(cidr){const size=2**(32-cidr),t=R(1,99),b=size*R(0,256/size-1),a=i=>`192.168.${t}.${b+i}`;
  return{net:a(0),mask:MASK[cidr],wc:WC[cidr],cidr,gw:a(size-2),host:a}}
function link(){const x=R(1,99),b=4*R(0,62);return{net:`10.0.${x}.${b}`,a:`10.0.${x}.${b+1}`,b:`10.0.${x}.${b+2}`}}
const HOST=()=>pick(['R-NORD','R-SUD','R-OUEST','R-ATELIER','R-DEPOT']);
const SAVE=['copy running-config startup-config','write memory','write'];

/* ---------- Les blocs (valeurs tirées au hasard à chaque fois) ----------
   exp : commandes attendues, chacune avec le mode où elle se tape (ctx).
   « =valeur » : valeur à recopier exactement (pas d'abréviation). opt : facultative. */
const TH={base:'Base',vlan:'VLAN',rout:'Routage',serv:'DHCP et NAT',hsrp:'HSRP'};
const T=[
 {id:'rbase',th:'base',titre:'Configuration de base d’un routeur',make(){const h=HOST();return{host:'Router',start:'user',
  need:`Routeur neuf. Nom <code>${h}<\/code> ; mot de passe du mode privilégié <strong>chiffré<\/strong> « class » ; console protégée par « cisco », demandé à la connexion ; plus de recherche DNS sur les fautes de frappe ; mots de passe chiffrés dans la configuration ; configuration sauvegardée.`,
  exp:[{ctx:'global',cmd:`hostname =${h}`,host:h,note:'Nom d’hôte.'},{ctx:'global',cmd:'enable secret =class',note:'Mot de passe privilégié haché.'},{ctx:'global',cmd:'no ip domain-lookup',note:'Pas de recherche DNS.'},
   {ctx:'line:con 0',cmd:'password =cisco'},{ctx:'line:con 0',cmd:'login',note:'Sans login, le mot de passe n’est jamais demandé.'},{ctx:'line:con 0',cmd:'logging synchronous',opt:1,note:'Facultatif : confort de saisie.'},
   {ctx:'global',cmd:'service password-encryption',note:'Chiffre les mots de passe en clair.'},{ctx:'priv',cmd:SAVE,note:'Sauvegarde.'}]}}},
 {id:'vty',th:'base',titre:'Accès à distance (lignes vty)',make(){const h=HOST(),pw=pick(['telnet','admin','distant']);return{host:h,start:'priv',
  need:`Sur <code>${h}<\/code>, autorise l’accès à distance sur les lignes <strong>vty 0 à 4<\/strong> avec le mot de passe « ${pw} », demandé à la connexion, et des messages système qui ne coupent pas ta saisie.`,
  exp:[{ctx:'line:vty 0 4',cmd:`password =${pw}`},{ctx:'line:vty 0 4',cmd:'login'},{ctx:'line:vty 0 4',cmd:'logging synchronous'}]}}},
 {id:'rif',th:'base',titre:'Interfaces Ethernet et série',make(){const h=HOST(),g=R(0,1),s=R(0,1),L=lan(pick([24,25,26,27])),k=link();return{host:h,start:'priv',
  need:`Sur <code>${h}<\/code> : l’interface <strong>G0/${g}<\/strong> est la passerelle du LAN <code>${L.net}/${L.cidr}<\/code> (prends la <strong>dernière<\/strong> adresse utilisable), active. L’interface <strong>S0/0/${s}<\/strong> est côté <strong>DCE<\/strong> : adresse <code>${k.a}/30<\/code>, horloge 128000, active.`,
  exp:[{ctx:`if:g0/${g}`,cmd:`ip address ${L.gw} ${L.mask}`,note:`Dernière adresse utilisable du /${L.cidr}.`},{ctx:`if:g0/${g}`,cmd:'no shutdown',note:'Les interfaces d’un routeur sont éteintes par défaut.'},
   {ctx:`if:s0/0/${s}`,cmd:`ip address ${k.a} 255.255.255.252`},{ctx:`if:s0/0/${s}`,cmd:'clock rate 128000',note:'Côté DCE seulement.'},{ctx:`if:s0/0/${s}`,cmd:'no shutdown'}]}}},
 {id:'swmgmt',th:'base',titre:'Adresse d’administration d’un switch',make(){const h='SW-'+pick(['ACCUEIL','ETAGE1','ATELIER']),L=lan(24),ip=L.host(R(200,250));return{host:h,start:'priv',
  need:`Le switch <code>${h}<\/code> doit être administrable : adresse <code>${ip}/24<\/code> sur l’interface <strong>VLAN 1<\/strong> (active), et passerelle <code>${L.gw}<\/code> pour être joignable depuis les autres réseaux.`,
  exp:[{ctx:'if:vlan1',cmd:`ip address ${ip} 255.255.255.0`,note:'Sur un switch, l’IP se met sur l’interface VLAN.'},{ctx:'if:vlan1',cmd:'no shutdown'},{ctx:'global',cmd:`ip default-gateway ${L.gw}`,note:'Passerelle du switch.'}]}}},
 {id:'vlan',th:'vlan',titre:'Créer un VLAN et y placer des ports',make(){const n=pick([10,20,30,40,50,60]),nm=pick(['COMPTA','ATELIER','ACCUEIL','DIRECTION','LOGISTIQUE']),a=R(1,9);return{host:'SW-'+pick(['NORD','SUD','EST']),start:'priv',
  need:`Crée le VLAN <strong>${n}<\/strong> nommé <code>${nm}<\/code>, puis place les ports <strong>Fa0/${a}<\/strong> et <strong>Fa0/${a+1}<\/strong> dedans, en mode access (port par port).`,
  exp:[{ctx:`vlan:${n}`,cmd:`name =${nm}`,note:`Crée le VLAN ${n} (vlan ${n}) puis le nomme.`},{ctx:`if:fa0/${a}`,cmd:'switchport mode access'},{ctx:`if:fa0/${a}`,cmd:`switchport access vlan ${n}`},
   {ctx:`if:fa0/${a+1}`,cmd:'switchport mode access'},{ctx:`if:fa0/${a+1}`,cmd:`switchport access vlan ${n}`}]}}},
 {id:'trunk',th:'vlan',titre:'Port trunk vers le routeur',make(){const p=pick(['g0/1','g0/2','fa0/24']);return{host:'SW-'+pick(['NORD','SUD','EST']),start:'priv',
  need:`Le port <strong>${fmtIf(p)}<\/strong> relie le switch au routeur : il doit transporter <strong>tous les VLAN<\/strong>. Sauvegarde ensuite.`,
  exp:[{ctx:`if:${p}`,cmd:'switchport mode trunk',note:'Plusieurs VLAN, trames étiquetées 802.1Q.'},{ctx:'priv',cmd:SAVE}]}}},
 {id:'roas',th:'vlan',titre:'Router-on-a-stick',make(){const [n,m]=shuffle([10,20,30,40,50]).slice(0,2).sort((a,b)=>a-b),h=HOST();return{host:h,start:'priv',
  need:`Sur <code>${h}<\/code>, le port <strong>G0/0<\/strong> est relié au trunk du switch. Allume-le, puis crée les passerelles : VLAN ${n} → <code>192.168.${n}.254/24<\/code>, VLAN ${m} → <code>192.168.${m}.254/24<\/code>.`,
  exp:[{ctx:'if:g0/0',cmd:'no shutdown',note:'L’interface physique doit être allumée.'},{ctx:`if:g0/0.${n}`,cmd:`encapsulation dot1q ${n}`,note:'La sous-interface traite les trames du VLAN.'},{ctx:`if:g0/0.${n}`,cmd:`ip address 192.168.${n}.254 255.255.255.0`},
   {ctx:`if:g0/0.${m}`,cmd:`encapsulation dot1q ${m}`},{ctx:`if:g0/0.${m}`,cmd:`ip address 192.168.${m}.254 255.255.255.0`}]}}},
 {id:'static',th:'rout',titre:'Route statique et route par défaut',make(){const L=lan(pick([24,26,27])),k=link(),k2=link();return{host:HOST(),start:'priv',
  need:`Ajoute une route vers le réseau <code>${L.net}/${L.cidr}<\/code> en passant par le voisin <code>${k.b}<\/code>, puis une route par défaut vers <code>${k2.b}<\/code>.`,
  exp:[{ctx:'global',cmd:`ip route ${L.net} ${L.mask} ${k.b}`,note:'Réseau, masque (décimal), prochain saut.'},{ctx:'global',cmd:`ip route 0.0.0.0 0.0.0.0 ${k2.b}`,note:'Route par défaut (S*).'}]}}},
 {id:'rip',th:'rout',titre:'RIP version 2',make(){const t=R(1,99),k=link();return{host:HOST(),start:'priv',
  need:`Active <strong>RIP version 2<\/strong>. Le routeur a le LAN <code>192.168.${t}.0/24<\/code> sur G0/0 et la liaison <code>${k.net}/30<\/code>. Attention : RIP attend les réseaux <strong>par classe<\/strong>. Pas de mises à jour RIP vers le LAN.`,
  exp:[{ctx:'router:rip',cmd:'version 2'},{ctx:'router:rip',cmd:`network 192.168.${t}.0`,note:'Classe C : réseau /24.'},{ctx:'router:rip',cmd:'network 10.0.0.0',note:'10.x.x.x est de classe A : on déclare 10.0.0.0.'},
   {ctx:'router:rip',cmd:'passive-interface g0/0',note:'Pas de mises à jour vers le LAN.'},{ctx:'router:rip',cmd:'no auto-summary',opt:1,note:'Facultatif ici.'}]}}},
 {id:'ospf',th:'rout',titre:'OSPF zone 0',make(){const L=lan(pick([24,25,26,27])),k=link();return{host:HOST(),start:'priv',
  need:`Active <strong>OSPF processus 1, zone 0<\/strong>, en déclarant le LAN <code>${L.net}/${L.cidr}<\/code> et la liaison <code>${k.net}/30<\/code>.`,
  exp:[{ctx:'router:ospf 1',cmd:`network ${L.net} ${L.wc} area 0`,note:`Masque générique d’un /${L.cidr} : ${L.wc}.`},{ctx:'router:ospf 1',cmd:`network ${k.net} 0.0.0.3 area 0`}]}}},
 {id:'eigrp',th:'rout',titre:'EIGRP',make(){const as=pick([1,10,100]),L=lan(pick([24,25,26,27])),k=link();return{host:HOST(),start:'priv',
  need:`Active <strong>EIGRP numéro ${as}<\/strong> : déclare le LAN <code>${L.net}/${L.cidr}<\/code> et la liaison <code>${k.net}/30<\/code>, sans résumé automatique.`,
  exp:[{ctx:`router:eigrp ${as}`,cmd:`network ${L.net} ${L.wc}`,note:`Masque générique d’un /${L.cidr} : ${L.wc}.`},{ctx:`router:eigrp ${as}`,cmd:`network ${k.net} 0.0.0.3`},{ctx:`router:eigrp ${as}`,cmd:'no auto-summary'}]}}},
 {id:'eigrpdef',th:'rout',titre:'Route par défaut annoncée par EIGRP',make(){const as=pick([1,10,100]),k=link();return{host:HOST(),start:'priv',
  need:`Ce routeur est le seul relié à Internet, par le voisin <code>${k.b}<\/code>. Crée la route par défaut et fais-la annoncer aux autres routeurs par <strong>EIGRP ${as}<\/strong> (déjà configuré).`,
  exp:[{ctx:'global',cmd:`ip route 0.0.0.0 0.0.0.0 ${k.b}`},{ctx:`router:eigrp ${as}`,cmd:'redistribute static',note:'Les autres la reçoivent en D*EX.'}]}}},
 {id:'dhcp',th:'serv',titre:'Pool DHCP sur le routeur',make(){const L=lan(pick([24,25,26])),k=pick([10,20]),nm=pick(['ATELIER','BUREAUX','AGENCE','ACCUEIL']);return{host:HOST(),start:'priv',
  need:`Le routeur distribue les adresses du réseau <code>${L.net}/${L.cidr}<\/code>. Exclus les <strong>${k} premières<\/strong> adresses. Pool nommé <code>${nm}<\/code>, passerelle <code>${L.gw}<\/code>, DNS <code>${L.host(10)}<\/code>.`,
  exp:[{ctx:'global',cmd:`ip dhcp excluded-address ${L.host(1)} ${L.host(k)}`,note:'Avant le pool : adresses non distribuées.'},{ctx:'global',cmd:`ip dhcp excluded-address ${L.gw}`,opt:1,note:'Facultatif : exclure aussi la passerelle.'},
   {ctx:`dhcp:${nm.toLowerCase()}`,cmd:`network ${L.net} ${L.mask}`},{ctx:`dhcp:${nm.toLowerCase()}`,cmd:`default-router ${L.gw}`,note:'Passerelle donnée aux clients.'},{ctx:`dhcp:${nm.toLowerCase()}`,cmd:`dns-server ${L.host(10)}`}]}}},
 {id:'helper',th:'serv',titre:'Agent de relais DHCP',make(){const g=R(0,1),srv=`192.168.${R(100,199)}.10`;return{host:HOST(),start:'priv',
  need:`Le serveur DHCP <code>${srv}<\/code> est sur un autre réseau. Fais relayer les demandes des clients branchés derrière <strong>G0/${g}<\/strong>.`,
  exp:[{ctx:`if:g0/${g}`,cmd:`ip helper-address ${srv}`,note:'Sur l’interface côté clients.'}]}}},
 {id:'nat',th:'serv',titre:'NAT / PAT vers Internet',make(){const L=lan(24),out=pick(['g0/1','s0/0/1']);return{host:HOST(),start:'priv',
  need:`Le LAN <code>${L.net}/24<\/code> est sur <strong>G0/0<\/strong>. Internet est derrière <strong>${fmtIf(out)}<\/strong>. Fais sortir tout le LAN avec l’adresse de ${fmtIf(out)} (PAT), en utilisant la liste d’accès 1.`,
  exp:[{ctx:'global',cmd:`access-list 1 permit ${L.net} 0.0.0.255`,note:'Les adresses à traduire.'},{ctx:'if:g0/0',cmd:'ip nat inside',note:'Côté privé.'},{ctx:`if:${out}`,cmd:'ip nat outside',note:'Côté Internet.'},
   {ctx:'global',cmd:`ip nat inside source list 1 interface ${out} overload`,note:'overload = PAT : tous partagent la même adresse.'}]}}},
 {id:'hsrpa',th:'hsrp',titre:'HSRP : le routeur principal',make(){const g=R(0,1),t=R(1,99),gr=R(1,9),ip=`192.168.${t}.${pick([1,2,252])}`;return{host:HOST(),start:'priv',
  need:`Sur <strong>G0/${g}<\/strong> : adresse réelle <code>${ip}/24<\/code>. Groupe HSRP <strong>${gr}<\/strong>, adresse virtuelle <code>192.168.${t}.254<\/code>. Ce routeur doit être <strong>actif<\/strong> (priorité 150) et reprendre la main à son retour après une panne.`,
  exp:[{ctx:`if:g0/${g}`,cmd:`ip address ${ip} 255.255.255.0`},{ctx:`if:g0/${g}`,cmd:`standby ${gr} ip 192.168.${t}.254`,note:'Adresse virtuelle = passerelle des PC.'},{ctx:`if:g0/${g}`,cmd:`standby ${gr} priority 150`,note:'Plus que 100 (défaut) : actif.'},{ctx:`if:g0/${g}`,cmd:`standby ${gr} preempt`,note:'Reprend le rôle actif à son retour.'}]}}},
 {id:'hsrps',th:'hsrp',titre:'HSRP : le routeur de secours',make(){const g=R(0,1),t=R(1,99),gr=R(1,9),ip=`192.168.${t}.${pick([3,253])}`;return{host:HOST(),start:'priv',
  need:`Ce routeur sera le <strong>secours<\/strong> (priorité par défaut). Interface <strong>G0/${g}<\/strong> : adresse <code>${ip}/24<\/code>, groupe HSRP <strong>${gr}<\/strong>, adresse virtuelle <code>192.168.${t}.254<\/code>, interface active.`,
  exp:[{ctx:`if:g0/${g}`,cmd:`ip address ${ip} 255.255.255.0`},{ctx:`if:g0/${g}`,cmd:`standby ${gr} ip 192.168.${t}.254`,note:'Même groupe et même adresse virtuelle que le principal.'},{ctx:`if:g0/${g}`,cmd:'no shutdown'}]}}}
];

/* ---------- Lecture des commandes ---------- */
function fmtIf(c){const m=/^(fa|g|s|lo|vlan)(.*)$/.exec(c);if(!m)return c;return({fa:'Fa',g:'G',s:'S',lo:'Lo',vlan:'Vlan'})[m[1]]+m[2]}
const IFRE=/^([a-z]+)(\d[\d\/\.]*)$/;
function canonIf(str){const m=IFRE.exec(str);if(!m)return null;
  for(const[f,c] of [['fastethernet','fa'],['gigabitethernet','g'],['serial','s'],['loopback','lo'],['vlan','vlan']])if(f.startsWith(m[1]))return c+m[2];return null}
const prep=s=>s.toLowerCase().replace(/\b(fastethernet|gigabitethernet|serial|fa|gi|se|f|g|s)\s+(\d+\/[\d\/\.]*)/g,'$1$2').replace(/\b(loopback|lo)\s+(\d+)\b/g,'$1$2');
const tk=s=>prep(s).trim().split(/\s+/).filter(Boolean);
const kw=(u,e,min=1)=>u.length>=min&&e.startsWith(u);
function tokOk(u,e){if(e[0]==='=')return u===e.slice(1).toLowerCase();
  if(/\d/.test(e)){const a=canonIf(e),b=canonIf(u);return a&&b?a===b:u===e}return kw(u,e)}
const alts=c=>Array.isArray(c)?c:[c];
function match(t,c){const e=c.toLowerCase().split(' ');return t.length===e.length&&t.every((u,i)=>tokOk(u,e[i]))}
const isSub=c=>!['user','priv','global'].includes(c);
function nav(t,ctx){const conf=ctx!=='user'&&ctx!=='priv';
  if(t.length===1&&kw(t[0],'enable',2))return ctx==='user'?{ctx:'priv'}:{ctx};
  if(t.length===2&&kw(t[0],'configure',4)&&kw(t[1],'terminal'))return ctx==='priv'?{ctx:'global'}:ctx==='user'?{err:'Il faut d’abord passer en mode privilégié (enable).'}:{ctx};
  if(t.length===1&&kw(t[0],'exit',3))return{ctx:isSub(ctx)?'global':ctx==='global'?'priv':'user'};
  if(t.length===1&&t[0]==='end')return conf?{ctx:'priv'}:{ctx};
  const need=c=>conf?{ctx:c}:{err:ctx==='user'?'Il faut d’abord enable puis configure terminal.':'Il faut d’abord passer en configuration (configure terminal).'};
  if(kw(t[0],'interface',3)&&t.length>=2){if(t[1]==='range')return{err:'interface range n’est pas pris en charge ici : configure les ports un par un.'};
    const c=canonIf(t.slice(1).join(''));return c?need('if:'+c):{err:'Nom d’interface non reconnu.'}}
  if(kw(t[0],'line',2)&&t.length>=3){if(kw(t[1],'console',3)&&t[2]==='0'&&t.length===3)return need('line:con 0');if(kw(t[1],'vty',1))return need('line:vty '+t.slice(2).join(' '))}
  if(kw(t[0],'router',3)&&t.length>=2){if(kw(t[1],'rip')&&t.length===2)return need('router:rip');if(kw(t[1],'ospf',2)&&t.length===3)return need('router:ospf '+t[2]);if(kw(t[1],'eigrp',2)&&t.length===3)return need('router:eigrp '+t[2])}
  if(t[0]==='vlan'&&t.length===2&&/^\d+$/.test(t[1]))return need('vlan:'+t[1]);
  if(t[0]==='ip'&&t.length===4&&kw(t[1],'dhcp')&&kw(t[2],'pool'))return need('dhcp:'+t[3]);
  return null}
const SUB={if:'config-if',line:'config-line',router:'config-router',vlan:'config-vlan',dhcp:'dhcp-config'};
function prompt(h,c){if(c==='user')return h+'>';if(c==='priv')return h+'#';if(c==='global')return h+'(config)#';
  const k=c.split(':')[0];return `${h}(${k==='if'&&c.includes('.')?'config-subif':SUB[k]})#`}
function label(c){if(c==='priv')return 'mode privilégié (#)';if(c==='global')return 'configuration globale (config)#';
  const i=c.indexOf(':'),k=c.slice(0,i),v=c.slice(i+1);
  return k==='if'?`configuration de l’interface ${fmtIf(v)}`:k==='line'?`configuration de la ligne ${v}`:k==='router'?`configuration du routage (router ${v})`:k==='vlan'?`configuration du VLAN ${v}`:`configuration du pool DHCP ${v.toUpperCase()}`}
function enter(c){const i=c.indexOf(':'),k=c.slice(0,i),v=c.slice(i+1);
  return k==='if'?'interface '+fmtIf(v):k==='line'?(v==='con 0'?'line console 0':'line '+v):k==='router'?'router '+v:k==='vlan'?'vlan '+v:'ip dhcp pool '+v.toUpperCase()}
const show=c=>alts(c)[0].replace(/=/g,'').replace(/dot1q/,'dot1Q');

function check(ex,text){let ctx=ex.start,host=ex.host;const exp=ex.exp.map(e=>({...e,ok:false})),out=[];
  for(const raw of text.split('\n').map(s=>s.trim()).filter(Boolean)){const t=tk(raw),pr=prompt(host,ctx);let hit=null,wrong=null,auto=false;
    for(const e of exp){if(e.ok||!alts(e.cmd).some(c=>match(t,c)))continue;
      if(e.ctx===ctx){hit=e;break}if(e.ctx==='global'&&isSub(ctx)){hit=e;auto=true;break}wrong=wrong||e}
    if(hit){hit.ok=true;if(auto)ctx='global';if(hit.host)host=hit.host;out.push({pr,raw,st:'ok',msg:auto?'Accepté (IOS sort tout seul du sous-mode), mais prends l’habitude de taper exit avant.':''});continue}
    if(wrong){out.push({pr,raw,st:'ko',msg:`Bonne commande, mauvais mode : elle se tape en ${label(wrong.ctx)}.`});continue}
    const n=nav(t,ctx);if(n){if(n.err)out.push({pr,raw,st:'ko',msg:n.err});else{out.push({pr,raw,st:'nav'});ctx=n.ctx}continue}
    if(exp.some(e=>e.ok&&alts(e.cmd).some(c=>match(t,c)))){out.push({pr,raw,st:'nav',msg:'Déjà tapée.'});continue}
    if(ctx==='priv'&&(SAVE.some(c=>match(t,c))||kw(t[0],'show',2)||t[0]==='ping')){out.push({pr,raw,st:'nav',msg:'Pas demandé ici, mais sans conséquence.'});continue}
    if(t[0]==='do'&&ctx!=='user'&&ctx!=='priv'){out.push({pr,raw,st:'nav',msg:'Commande du mode privilégié lancée avec do : sans conséquence.'});continue}
    out.push({pr,raw,st:'ko',msg:'Commande non attendue ici, ou mal écrite (vérifie l’orthographe et les valeurs).'})}
  const miss=exp.filter(e=>!e.ok&&!e.opt);
  return{out,miss,ok:!miss.length&&!out.some(o=>o.st==='ko')}}
function solution(ex){let cur=ex.start;const L=[];
  for(const e of ex.exp){if(cur==='user'){L.push(['enable','Mode privilégié.']);cur='priv'}
    if(e.ctx==='priv'){if(cur!=='priv'){L.push(['end','Retour en mode privilégié.']);cur='priv'}}
    else{if(cur==='priv'){L.push(['configure terminal','Configuration globale.']);cur='global'}
      if(e.ctx==='global'&&isSub(cur)){L.push(['exit','Retour en configuration globale.']);cur='global'}
      if(isSub(e.ctx)&&cur!==e.ctx){L.push([enter(e.ctx),'']);cur=e.ctx}}
    L.push([show(e.cmd),(e.opt?'(facultatif) ':'')+(e.note||'')])}
  return L}

/* ---------- Lire un show ---------- */
const SH=[
 {id:'iib1',dev:'R1',cmd:'show ip interface brief',q:'Les PC du LAN branché sur G0/1 ne joignent plus leur passerelle. Que fais-tu ?',
  out:`Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.10.254  YES manual up                    up
GigabitEthernet0/1     192.168.20.254  YES manual administratively down down
Serial0/0/0            10.0.0.1        YES manual up                    up
Serial0/0/1            unassigned      YES unset  administratively down down`,
  o:['interface g0/1 puis no shutdown : l’interface a été éteinte','Changer l’adresse IP de G0/1','Remplacer le câble de G0/1','Ajouter une route vers 192.168.20.0'],
  e:'« administratively down » = l’interface a été désactivée par la commande shutdown (ou jamais activée). Un problème de câble donnerait « down » sans « administratively ». S0/0/1 est aussi éteinte, mais elle n’est pas utilisée (unassigned).'},
 {id:'iib2',dev:'R2',cmd:'show ip interface brief',q:'La liaison série vers R3 ne fonctionne pas. Que vérifies-tu en premier ?',
  out:`Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     172.16.1.254    YES manual up                    up
Serial0/0/0            10.0.0.5        YES manual up                    down`,
  o:['Le clock rate côté DCE et l’état de l’interface en face (R3)','Le masque de G0/0','La table de routage de R2','La configuration DHCP'],
  e:'up / down : la couche physique est là (câble branché), mais le protocole ne monte pas. Causes classiques : pas de clock rate côté DCE, ou l’interface de R3 est éteinte.'},
 {id:'vlan1',dev:'SW1',cmd:'show vlan brief',q:'Le PC branché sur Fa0/5 doit être dans PRODUCTION. Il ne joint pas ses collègues. Pourquoi ?',
  out:`VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/3, Fa0/4, Fa0/5, Fa0/7
                                                Fa0/8, Fa0/9, Fa0/10, Fa0/11
10   ADMIN                            active    Fa0/1, Fa0/2
20   PRODUCTION                       active    Fa0/6
1002 fddi-default                     active
1003 token-ring-default               active
1004 fddinet-default                  active
1005 trnet-default                    active`,
  o:['Fa0/5 est resté dans le VLAN 1 : switchport access vlan 20 sur Fa0/5','Le VLAN 20 n’existe pas','Fa0/5 est un port trunk','Le VLAN 20 est éteint'],
  e:'Fa0/5 apparaît dans la ligne du VLAN 1 (default). Le VLAN 20 existe bien (Fa0/6 y est). Il faut placer Fa0/5 en access dans le VLAN 20.'},
 {id:'vlan2',dev:'SW1',cmd:'show vlan brief',q:'Le port G0/1, relié au routeur, n’apparaît dans aucune ligne. Est-ce normal ?',
  out:`VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/7, Fa0/8, Fa0/9, Fa0/10
10   ADMIN                            active    Fa0/1, Fa0/2
20   PRODUCTION                       active    Fa0/11, Fa0/12
30   COMMERCIAL                       active    Fa0/21, Fa0/22`,
  o:['Oui : c’est un port trunk, show vlan brief ne liste que les ports access','Non : le port est éteint','Non : il faut le mettre dans le VLAN 1','Non : le VLAN natif est mal configuré'],
  e:'Un port trunk appartient à tous les VLAN : il n’est pas listé par show vlan brief. Pour le voir : show interfaces trunk (hors cours).'},
 {id:'rt1',dev:'R2',cmd:'show ip route',q:'Comment R2 a-t-il appris le réseau 192.168.30.0/24, et à quelle distance ?',
  out:`Gateway of last resort is not set

      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.0.0.0/30 is directly connected, Serial0/0/0
L        10.0.0.2/32 is directly connected, Serial0/0/0
      192.168.20.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.20.0/24 is directly connected, GigabitEthernet0/0
L        192.168.20.254/32 is directly connected, GigabitEthernet0/0
R     192.168.30.0/24 [120/1] via 10.0.0.1, 00:00:12, Serial0/0/0`,
  o:['Par RIP, à 1 saut, via 10.0.0.1','Par une route statique','Il est directement connecté','Par OSPF, coût 120'],
  e:'R = RIP. Entre crochets : [distance administrative / métrique] = [120/1] : RIP (120), 1 saut. C = directement connecté, L = adresse de l’interface elle-même.'},
 {id:'rt2',dev:'R2',cmd:'show ip route',q:'Par où part un paquet destiné à 8.8.8.8 ?',
  out:`Gateway of last resort is 10.0.0.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 10.0.0.1
      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.0.0.0/30 is directly connected, Serial0/0/0
L        10.0.0.2/32 is directly connected, Serial0/0/0
      192.168.20.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.20.0/24 is directly connected, GigabitEthernet0/0
L        192.168.20.254/32 is directly connected, GigabitEthernet0/0`,
  o:['Vers 10.0.0.1, par la route par défaut (S*)','Il est rejeté : aucune route vers 8.8.8.8','Vers G0/0','Vers 192.168.20.254'],
  e:'S* = route statique par défaut (0.0.0.0/0). Tout ce qui n’a pas de route plus précise part vers 10.0.0.1 (« Gateway of last resort »).'},
 {id:'rt3',dev:'R1',cmd:'show ip route',q:'Un PC du LAN de R1 ne joint pas 192.168.30.5 (LAN de R3). D’après cette table, quel est le problème ?',
  out:`Gateway of last resort is not set

      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.0.0.0/30 is directly connected, Serial0/0/0
L        10.0.0.1/32 is directly connected, Serial0/0/0
      192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.10.0/24 is directly connected, GigabitEthernet0/0
L        192.168.10.254/32 is directly connected, GigabitEthernet0/0
O     192.168.20.0/24 [110/65] via 10.0.0.2, 00:03:10, Serial0/0/0`,
  o:['R1 ne connaît pas 192.168.30.0 : ce réseau n’est pas annoncé (ligne network manquante sur R3) ou la liaison vers R3 est coupée','Le PC a une mauvaise passerelle','OSPF n’est pas actif sur R1','Le masque de G0/0 est faux'],
  e:'Aucune ligne pour 192.168.30.0/24 : R1 ne sait pas où l’envoyer. OSPF fonctionne sur R1 (il a appris 192.168.20.0 en O). On cherche donc du côté de R3 : network manquant, numéro de zone, liaison éteinte.'},
 {id:'rt4',dev:'R1',cmd:'show ip route',q:'Que signifie la première ligne ?',
  out:`Gateway of last resort is 10.1.1.2 to network 0.0.0.0

D*EX  0.0.0.0/0 [170/2681856] via 10.1.1.2, 00:01:05, Serial0/0/0
      10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks
C        10.1.1.0/30 is directly connected, Serial0/0/0
L        10.1.1.1/32 is directly connected, Serial0/0/0
D        10.2.2.0/30 [90/2681856] via 10.1.1.2, 00:01:05, Serial0/0/0`,
  o:['Une route par défaut reçue par EIGRP, venant d’une route statique redistribuée sur un autre routeur','Une route statique tapée sur R1','Une route OSPF externe','Une route directement connectée'],
  e:'D = EIGRP, * = route par défaut, EX = externe (redistribuée avec redistribute static). Distance administrative 170 pour l’EIGRP externe, 90 pour l’EIGRP interne (ligne D en dessous).'},
 {id:'eig1',dev:'R1',cmd:'show ip eigrp neighbors',q:'R1 est relié à R2 et à R3, mais n’a qu’un voisin. Sur R3, tu lis « router eigrp 10 ». Quelle est la cause ?',
  out:`IP-EIGRP neighbors for process 1
H   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq
                                   (sec)          (ms)        Cnt  Num
0   10.1.1.2        Se0/0/0        13   00:05:21  40     240   0   12`,
  o:['R3 n’utilise pas le même numéro EIGRP (10 au lieu de 1)','R3 n’a pas de no auto-summary','R3 a une priorité trop basse','EIGRP ne gère que deux voisins'],
  e:'Le numéro de router eigrp doit être le même sur tous les routeurs : process 1 sur R1, 10 sur R3, donc pas de voisinage. Corrige R3 : no router eigrp 10, puis router eigrp 1 et ses network.'},
 {id:'hs1',dev:'R1',cmd:'show standby brief',q:'R1 (priorité 150) vient de revenir après une panne. Pourquoi reste-t-il en Standby ?',
  out:`                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/1       1    150   Standby 192.168.1.3     local           192.168.1.254`,
  o:['Il n’a pas standby 1 preempt (pas de P dans la colonne)','Sa priorité est trop basse','L’adresse virtuelle est fausse','R3 est en panne'],
  e:'La colonne P est vide : preempt n’est pas configuré. Sans preempt, un routeur qui revient ne reprend pas le rôle actif, même avec une priorité plus haute.'},
 {id:'hs2',dev:'R3',cmd:'show standby brief',q:'Quelle passerelle dois-tu donner aux PC de ce LAN ?',
  out:`                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/1       1    100   Active  local           192.168.1.1     192.168.1.254`,
  o:['192.168.1.254, l’adresse virtuelle','192.168.1.1, l’adresse de R1','L’adresse réelle de R3','Les deux : 192.168.1.1 et l’adresse de R3'],
  e:'Les PC utilisent toujours l’adresse virtuelle : elle reste la même quel que soit le routeur actif. Ici R3 est actif (« local ») et R1 (192.168.1.1) est en secours.'},
 {id:'nat1',dev:'R1',cmd:'show ip nat translations',q:'Que montre cette table ?',
  out:`Pro  Inside global       Inside local        Outside local       Outside global
icmp 203.0.113.1:5       192.168.1.10:5      198.51.100.1:5      198.51.100.1:5
icmp 203.0.113.1:6       192.168.1.11:6      198.51.100.1:6      198.51.100.1:6`,
  o:['Deux PC privés sortent avec la même adresse publique 203.0.113.1, distingués par un numéro (PAT)','Deux routes statiques','Deux baux DHCP','Une NAT statique 1 vers 1'],
  e:'Inside local = adresse privée du PC ; Inside global = adresse publique après traduction. La même Inside global pour deux PC, avec des numéros différents : c’est la PAT (overload).'},
 {id:'nat2',dev:'R1',cmd:'show running-config (extrait)',q:'La table NAT reste vide et les PC n’ont pas Internet. Où est l’erreur ?',
  out:`interface GigabitEthernet0/0
 ip address 192.168.1.254 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/1
 ip address 203.0.113.1 255.255.255.252
 ip nat inside
!
ip nat inside source list 1 interface GigabitEthernet0/1 overload
!
access-list 1 permit 192.168.1.0 0.0.0.255`,
  o:['G0/1 doit être en ip nat outside, pas inside','L’access-list doit utiliser le masque normal','Il manque une route vers 192.168.1.0','overload est en trop'],
  e:'Il faut un côté inside (LAN) et un côté outside (Internet). Ici les deux interfaces sont inside : le routeur ne traduit rien. Correction : interface g0/1, puis ip nat outside.'},
 {id:'dh1',dev:'R1',cmd:'show ip dhcp binding',q:'Le pool distribue 192.168.10.0/24. Pourquoi le premier client a-t-il reçu .21 ?',
  out:`IP address       Client-ID/              Lease expiration        Type
                 Hardware address
192.168.10.21    0001.6345.A2B1           --                     Automatic
192.168.10.22    0060.2F84.1C07           --                     Automatic`,
  o:['Les adresses .1 à .20 sont exclues (ip dhcp excluded-address)','Le pool commence toujours à .21','Les .1 à .20 sont déjà distribuées','Le masque du pool est faux'],
  e:'Les exclusions retirent une plage du pool (serveurs, imprimantes…). Le routeur distribue ensuite la première adresse libre après la plage exclue.'},
 {id:'pc1',dev:'PC-A1',cmd:'ipconfig',q:'Le PC est configuré en DHCP. Que t’apprend cet affichage ?',
  out:`FastEthernet0 Connection:(default port)

   Connection-specific DNS Suffix..:
   Link-local IPv6 Address.........: FE80::2E0:F7FF:FE4B:1A2C
   IPv4 Address....................: 169.254.26.44
   Subnet Mask.....................: 255.255.0.0
   Default Gateway.................: 0.0.0.0`,
  o:['Aucun serveur DHCP n’a répondu (adresse APIPA 169.254) : vérifier le serveur DHCP de son réseau ou le lien','Le DHCP fonctionne, l’adresse est normale','Le masque est trop petit','La passerelle est en panne'],
  e:'169.254.x.x (APIPA) : le PC s’est donné une adresse lui-même faute de réponse DHCP. Causes : serveur DHCP éteint ou sans pool pour ce réseau, serveur dans un autre réseau, port dans le mauvais VLAN, lien coupé.'},
 {id:'pc2',dev:'PC-B2',cmd:'ipconfig',q:'Le PC joint ses voisins mais aucun autre réseau. La passerelle du LAN est 192.168.5.254/24. Pourquoi ?',
  out:`FastEthernet0 Connection:(default port)

   Connection-specific DNS Suffix..:
   IPv4 Address....................: 192.168.5.23
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 192.168.5.245`,
  o:['La passerelle est fausse (.245 au lieu de .254)','Le masque est faux','L’adresse IP est en dehors du réseau','Il manque le DNS'],
  e:'Adresse et masque sont corrects (il joint ses voisins). Pour sortir du réseau, il envoie au routeur : avec une passerelle fausse, les paquets ne partent jamais vers les autres réseaux.'}
];

/* ---------- Choix de l'exercice : les ratés reviennent 3 exercices plus tard ---------- */
function choose(pool,st){D.n=D.n||0;const due=pool.filter(x=>st[x.id]&&st[x.id].due!=null&&st[x.id].due<=D.n);if(due.length)return pick(due);
  const seen=x=>st[x.id]?st[x.id].ok+st[x.id].ko:0,m=Math.min(...pool.map(seen));return pick(pool.filter(x=>seen(x)===m))}
function record(st,id,ok){D.n++;try{window.TSSRRes&&TSSRRes(ok,'ex:'+id)}catch(e){}const o=st[id]||(st[id]={ok:0,ko:0});if(ok){o.ok++;delete o.due}else{o.ko++;o.due=D.n+3}save()}
const stat=st=>{const v=Object.values(st);return{ok:v.reduce((a,o)=>a+o.ok,0),n:v.reduce((a,o)=>a+o.ok+o.ko,0)}};

const css=document.createElement('style');css.textContent=`
#atelier .dr-ta{width:100%;min-height:200px;font:15px/1.6 var(--f-mono);background:var(--sunk);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;resize:vertical}
#atelier .dr-ta:focus{outline:2px solid var(--fg);outline-offset:1px}
#atelier .dr-start{font:600 14px var(--f-mono)}
#atelier .dr-res{display:flex;flex-direction:column;gap:4px;font:14px/1.5 var(--f-mono)}
#atelier .dr-l{padding:4px 8px;border-radius:6px;border:1px solid transparent;overflow-wrap:anywhere}
#atelier .dr-l .p{color:var(--muted)}
#atelier .dr-l.ok{border-color:var(--fg)}#atelier .dr-l.ok::before{content:"✓ ";font-weight:700}
#atelier .dr-l.ko{border:1px dashed var(--fg)}#atelier .dr-l.ko::before{content:"✗ ";font-weight:700}
#atelier .dr-l .m{display:block;font:13px/1.45 var(--f-ui);color:var(--muted);margin-top:2px}
#atelier .dr-verdict{font-weight:700;font-size:16px;margin:0}
#atelier .dr-miss{margin:0;padding-left:20px}
#atelier .dr-out{margin:0;font:12.5px/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:10px 12px;overflow-x:auto;white-space:pre}
#atelier .dr-opts{display:flex;flex-direction:column;gap:8px}
#atelier .dr-opt{text-align:left;font:15px/1.45 var(--f-ui);padding:11px 14px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer}
#atelier .dr-opt:disabled{cursor:default}
#atelier .dr-opt.good{border:2px solid var(--fg);font-weight:600}#atelier .dr-opt.good::after{content:"  ✓"}
#atelier .dr-opt.bad{border:2px dashed var(--fg)}#atelier .dr-opt.bad::after{content:"  ✗"}
@media (min-width:1024px){#atelier .dr-out{font-size:13.5px}}`;
document.head.appendChild(css);

let cur={b:null,s:null};
function renderBlocs(el){
  const pool=T.filter(x=>D.th==='all'||x.th===D.th);
  if(!cur.b||!pool.includes(cur.b.tpl)){const tpl=choose(pool,D.b);cur.b={tpl,ex:tpl.make(),tried:false,res:null,sol:false,text:''}}
  const c=cur.b,ex=c.ex,st=stat(D.b);
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Blocs de config · tape tout le bloc de mémoire<\/span>
   <div class="chips" id="drTh">${[['all','Tout'],...Object.entries(TH)].map(([k,n])=>`<button class="chip" data-v="${k}" aria-pressed="${D.th===k}">${n}<\/button>`).join('')}<\/div>
   <h2 style="margin:0;font-size:20px">${esc(c.tpl.titre)}<\/h2>
   <div class="ecf-cons"><p>${ex.need}<\/p><\/div>${blocSch(ex,c.tpl)}
   <p class="ecf-msg">Tu pars de <span class="dr-start">${esc(prompt(ex.host,ex.start))}<\/span>. Une commande par ligne, comme dans le terminal, y compris les changements de mode (enable, configure terminal, interface…, exit). Les abréviations sont acceptées.<\/p>
   <textarea class="dr-ta" id="drIn" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="enable&#10;configure terminal&#10;…">${esc(c.text)}<\/textarea>
   <div class="actions"><button class="btn primary" data-d="check">Vérifier<\/button><button class="btn" data-d="sol">Voir la correction<\/button><button class="btn" data-d="next">Autre bloc<\/button><\/div>
   <div id="drRes">${c.res?resHTML(c.res):''}${c.sol?solHTML(ex):''}<\/div>
   <p class="ecf-msg">Réussis du premier coup : ${st.ok} sur ${st.n}. Les blocs ratés reviennent un peu plus tard, avec d’autres valeurs.<\/p><\/div>`;
  el.querySelectorAll('#drTh .chip').forEach(b=>b.onclick=()=>{D.th=b.dataset.v;save();cur.b=null;renderBlocs(el)});
  const ta=el.querySelector('#drIn');ta.oninput=()=>{c.text=ta.value};
  el.querySelector('[data-d="check"]').onclick=()=>{c.text=ta.value;if(!c.text.trim())return;c.res=check(ex,c.text);
    if(!c.tried&&!c.sol){c.tried=true;record(D.b,c.tpl.id,c.res.ok)}else if(c.res.ok&&!c.sol){try{window.TSSRRes&&TSSRRes(true,'ex:'+c.tpl.id)}catch(e){}}renderBlocs(el);el.querySelector('#drRes').scrollIntoView({block:'nearest',behavior:'smooth'})};
  el.querySelector('[data-d="sol"]').onclick=()=>{if(!c.tried){c.tried=true;record(D.b,c.tpl.id,false)}c.sol=true;renderBlocs(el);el.querySelector('#drRes').scrollIntoView({block:'nearest',behavior:'smooth'})};
  el.querySelector('[data-d="next"]').onclick=()=>{cur.b=null;renderBlocs(el);el.scrollIntoView({block:'start'})};
}
function resHTML(r){
  const lines=r.out.map(o=>`<div class="dr-l ${o.st==='nav'?'':o.st}"><span class="p">${esc(o.pr)}<\/span> ${esc(o.raw)}${o.msg?`<span class="m">${esc(o.msg)}<\/span>`:''}<\/div>`).join('');
  const miss=r.miss.length?`<p style="margin:8px 0 4px">Il manque ${r.miss.length} commande${r.miss.length>1?'s':''} :<\/p><ul class="dr-miss">${Object.entries(r.miss.reduce((a,e)=>(a[e.ctx]=(a[e.ctx]||0)+1,a),{})).map(([c,n])=>`<li>${n} en ${esc(label(c))}<\/li>`).join('')}<\/ul>`:'';
  return `<p class="ecf-lab" style="margin-top:6px">Ta saisie, avec l’invite de chaque ligne<\/p><div class="dr-res">${lines}<\/div>${miss}
  <p class="dr-verdict" style="margin-top:8px">${r.ok?'✓ Bloc correct.':'✗ Pas encore : corrige et vérifie à nouveau, ou regarde la correction.'}<\/p>`}
function solHTML(ex){return `<div class="ecf-sol" style="margin-top:10px"><p class="ecf-lab" style="margin:0">Correction (une solution possible)<\/p>
  <ul class="ecf-cmds">${solution(ex).map(([c,e])=>`<li><span class="c">${esc(c)}<\/span>${e?`<span class="e">${esc(e)}<\/span>`:''}<\/li>`).join('')}<\/ul><\/div>`}

function renderShow(el){
  if(!cur.s){const it=choose(SH,D.s);cur.s={it,o:shuffle(it.o.map((t,i)=>({t,i}))),ans:null}}
  const c=cur.s,it=c.it,st=stat(D.s);
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Lire un show · ${esc(it.dev)}<\/span>
   ${NSVG(SCH[it.id])}<p style="margin:0"><code>${esc(it.dev)}# ${esc(it.cmd)}<\/code><\/p>
   <pre class="dr-out">${esc(it.out)}<\/pre>
   <p style="margin:0;font-weight:600">${esc(it.q)}<\/p>
   <div class="dr-opts">${c.o.map((x,k)=>`<button class="dr-opt ${c.ans!=null?(x.i===0?'good':k===c.ans?'bad':''):''}" data-k="${k}" ${c.ans!=null?'disabled':''}>${esc(x.t)}<\/button>`).join('')}<\/div>
   ${c.ans!=null?`<div class="ecf-test"><strong>${c.o[c.ans].i===0?'✓ Exact.':'✗ Non.'}<\/strong> ${esc(it.e)}<\/div><div class="actions"><button class="btn primary" data-d="next">Sortie suivante<\/button><\/div>`:''}
   <p class="ecf-msg">Bonnes réponses : ${st.ok} sur ${st.n}. Les sorties ratées reviennent un peu plus tard.<\/p><\/div>`;
  el.querySelectorAll('.dr-opt').forEach(b=>b.onclick=()=>{if(c.ans!=null)return;c.ans=+b.dataset.k;record(D.s,it.id,c.o[c.ans].i===0);renderShow(el)});
  const n=el.querySelector('[data-d="next"]');if(n)n.onclick=()=>{cur.s=null;renderShow(el);el.scrollIntoView({block:'start'})};
}

/* ---------- Dans quel mode ? ---------- */
const MODES=[['priv','R1#','Privilégié'],['global','R1(config)#','Config. globale'],['if','R1(config-if)#','Interface'],['sub','R1(config-subif)#','Sous-interface'],['line','R1(config-line)#','Ligne (console/vty)'],['router','R1(config-router)#','Protocole de routage'],['vlan','SW(config-vlan)#','VLAN'],['dhcp','R1(dhcp-config)#','Pool DHCP']];
const MQ=[
 ['configure terminal','','priv','On entre en configuration depuis le mode privilégié.'],
 ['copy running-config startup-config','','priv','Sauvegarde : mode privilégié. En configuration, il faut la préfixer de do.'],
 ['show ip interface brief','','priv','Les show se tapent en mode privilégié (ou avec do devant en configuration).'],
 ['show vlan brief','','priv','Un show : mode privilégié.'],
 ['ping 192.168.1.1','','priv','ping marche aussi en mode utilisateur, mais on le lance d’habitude depuis le mode privilégié.'],
 ['clear ip nat translation *','','priv','Vider la table NAT est une action d’exploitation : mode privilégié.'],
 ['hostname R-NORD','','global','Le nom de l’équipement concerne tout le routeur : configuration globale.'],
 ['enable secret class','','global','Le mot de passe enable protège l’accès au mode privilégié : configuration globale.'],
 ['service password-encryption','','global','Option générale de l’équipement : configuration globale.'],
 ['banner motd #Accès réservé#','','global','La bannière concerne tout l’équipement : configuration globale.'],
 ['ip route 0.0.0.0 0.0.0.0 10.0.0.2','','global','Les routes statiques se tapent en configuration globale.'],
 ['ip default-gateway 192.168.1.254','sur un switch','global','La passerelle du switch (pour l’administrer à distance) : configuration globale.'],
 ['access-list 1 permit 192.168.40.0 0.0.0.255','','global','Les ACL standard numérotées se créent en configuration globale.'],
 ['ip nat inside source list 1 interface g0/1 overload','','global','La règle de NAT est globale ; seuls ip nat inside/outside vont sur les interfaces.'],
 ['ip dhcp excluded-address 192.168.40.1 192.168.40.10','','global','Les exclusions se tapent en configuration globale, avant ou après le pool, jamais dedans.'],
 ['ip dhcp pool LAN','','global','Crée le pool et fait entrer en (dhcp-config)#.'],
 ['router ospf 1','','global','Active le protocole et fait entrer en (config-router)#.'],
 ['line vty 0 4','','global','Fait entrer en (config-line)# pour les accès Telnet/SSH.'],
 ['vlan 30','sur un switch','global','Crée le VLAN et fait entrer en (config-vlan)#.'],
 ['interface range fa0/1 - 10','','global','Sélectionne plusieurs ports d’un coup depuis la configuration globale.'],
 ['ip domain-name entreprise.local','','global','Prérequis du SSH : configuration globale.'],
 ['crypto key generate rsa','','global','Génération des clés SSH : configuration globale.'],
 ['username admin secret Pa55','','global','Les comptes locaux se créent en configuration globale.'],
 ['no shutdown','','if','Allume une interface : configuration de l’interface.'],
 ['ip address 10.0.0.1 255.255.255.252','sur S0/0/0','if','Une adresse IP se met sur l’interface elle-même.'],
 ['clock rate 128000','sur le côté DCE du câble série','if','Horloge du lien série : configuration de l’interface série.'],
 ['switchport mode access','','if','Mode du port : configuration de l’interface du switch.'],
 ['switchport access vlan 20','','if','Affectation du port à un VLAN : configuration de l’interface.'],
 ['switchport mode trunk','','if','Port trunk : configuration de l’interface.'],
 ['switchport trunk allowed vlan 10,20,30','','if','Liste des VLAN du trunk : configuration de l’interface trunk.'],
 ['ip helper-address 192.168.99.10','sur l’interface côté PC','if','Le relais DHCP se met sur l’interface qui reçoit les demandes des PC.'],
 ['ip nat inside','sur G0/0 (LAN)','if','Le côté NAT se déclare sur chaque interface.'],
 ['spanning-tree portfast','','if','Option du port : configuration de l’interface.'],
 ['description Lien vers R-SUD','','if','Une description se met sur l’interface.'],
 ['encapsulation dot1Q 10','','sub','L’étiquette VLAN se met sur la sous-interface (G0/0.10) : invite (config-subif)#.'],
 ['ip address 192.168.10.254 255.255.255.0','sur G0/0.10','sub','Sur une sous-interface, l’invite est (config-subif)#.'],
 ['standby 1 ip 172.18.10.254','sur G0/0.10','sub','HSRP se configure sur l’interface (ou la sous-interface) du LAN.'],
 ['password cisco','sous line console 0','line','Mot de passe de la ligne : configuration de ligne.'],
 ['login','','line','Demande le mot de passe de la ligne : configuration de ligne.'],
 ['logging synchronous','','line','Option d’affichage de la ligne : configuration de ligne.'],
 ['transport input ssh','','line','Choix du protocole d’accès à distance : sous line vty.'],
 ['exec-timeout 5 0','','line','Déconnexion après inactivité : configuration de ligne.'],
 ['network 192.168.1.0 0.0.0.255 area 0','','router','Annonce OSPF : sous router ospf.'],
 ['version 2','sous RIP','router','Version du RIP : sous router rip.'],
 ['no auto-summary','','router','Option du protocole (RIP ou EIGRP) : sous router.'],
 ['passive-interface g0/0','','router','N’envoie plus les messages du protocole sur le LAN : sous router.'],
 ['redistribute static','','router','Annonce les routes statiques via le protocole : sous router.'],
 ['default-information originate','','router','Annonce la route par défaut (RIP, OSPF) : sous router.'],
 ['router-id 1.1.1.1','','router','Identifiant OSPF : sous router ospf.'],
 ['name COMMERCIAL','','vlan','Le nom d’un VLAN se donne après vlan 30, en (config-vlan)#.'],
 ['network 192.168.40.0 255.255.255.0','dans le pool DHCP','dhcp','Dans un pool DHCP, network prend le masque normal (pas de wildcard).'],
 ['default-router 192.168.40.254','','dhcp','La passerelle donnée aux PC : dans le pool.'],
 ['dns-server 8.8.8.8','','dhcp','Le DNS donné aux PC : dans le pool.']
].map(([c,w,m,e],i)=>({id:'m'+i,c,w,m,e}));

function renderMode(el){
  if(!cur.m){cur.m={it:choose(MQ,D.m),ans:null}}
  const c=cur.m,it=c.it,st=stat(D.m);D.ms=D.ms||0;
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Dans quel mode ? · réponds vite, au réflexe<\/span>
   <p class="dr-cmd">${esc(it.c)}<\/p>${it.w?`<p class="ecf-msg" style="margin:0">(${esc(it.w)})<\/p>`:''}
   <div class="dr-opts dr-grid">${MODES.map(([k,p,n])=>`<button class="dr-opt ${c.ans?(k===it.m?'good':k===c.ans?'bad':''):''}" data-k="${k}" ${c.ans?'disabled':''}><code>${esc(p)}<\/code><br><span class="ecf-msg">${n}<\/span><\/button>`).join('')}<\/div>
   ${c.ans?`<div class="ecf-test"><strong>${c.ans===it.m?'✓ Exact.':'✗ Non.'}<\/strong> ${esc(it.e)}<\/div><div class="actions"><button class="btn primary" data-d="next">Suivante<\/button><\/div>`:''}
   <p class="ecf-msg">Bonnes réponses : ${st.ok} sur ${st.n} · série en cours : ${D.ms}. Les commandes ratées reviennent un peu plus tard.<\/p><\/div>`;
  el.querySelectorAll('.dr-opt').forEach(b=>b.onclick=()=>{if(c.ans)return;c.ans=b.dataset.k;const ok=c.ans===it.m;D.ms=ok?D.ms+1:0;record(D.m,it.id,ok);renderMode(el);const n=el.querySelector('[data-d="next"]');n&&n.focus({preventScroll:true})});
  const n=el.querySelector('[data-d="next"]');if(n)n.onclick=()=>{cur.m=null;renderMode(el)};
}

/* ---------- Trouve l'erreur ---------- */
const ER=[
 {id:'e1',ctx:'Le port Fa0/5 doit être dans le VLAN 30 (Commercial).',l:['SW(config)# vlan 30','SW(config-vlan)# name COMMERCIAL','SW(config-vlan)# exit','SW(config)# interface fa0/5','SW(config-if)# switchport mode access','SW(config-if)# switchport access vlan 3'],b:5,fix:'switchport access vlan 30',e:'Faute de frappe sur le numéro : le port part dans un VLAN 3 créé automatiquement, isolé de tout le monde.'},
 {id:'e2',ctx:'Sous-interface du VLAN 10, passerelle 192.168.10.254/24.',l:['R1(config)# interface g0/0.10','R1(config-subif)# encapsulation dot1Q 20','R1(config-subif)# ip address 192.168.10.254 255.255.255.0','R1(config-subif)# exit','R1(config)# interface g0/0','R1(config-if)# no shutdown'],b:1,fix:'encapsulation dot1Q 10',e:'L’étiquette doit être le numéro du VLAN servi. Avec 20, la passerelle du VLAN 10 écoute les trames du VLAN 20.'},
 {id:'e3',ctx:'Fa0/24 relie le switch au routeur (router-on-a-stick, VLAN 10, 20, 30).',l:['SW(config)# interface fa0/24','SW(config-if)# switchport mode access','SW(config-if)# no shutdown'],b:1,fix:'switchport mode trunk',e:'Vers un router-on-a-stick, le port doit être en trunk pour transporter plusieurs VLAN étiquetés.'},
 {id:'e4',ctx:'Annoncer le LAN 192.168.1.0/24 en OSPF.',l:['R1(config)# router ospf 1','R1(config-router)# network 192.168.1.0 255.255.255.0 area 0','R1(config-router)# network 10.0.0.0 0.0.0.3 area 0'],b:1,fix:'network 192.168.1.0 0.0.0.255 area 0',e:'OSPF (comme EIGRP et les ACL) attend un masque générique (wildcard), pas le masque normal.'},
 {id:'e5',ctx:'R1 S0/0/0 = 10.0.0.1/30, R2 S0/0/0 = 10.0.0.2/30. Le LAN de R2 est 192.168.20.0/24.',l:['R1(config)# interface s0/0/0','R1(config-if)# ip address 10.0.0.1 255.255.255.252','R1(config-if)# no shutdown','R1(config-if)# exit','R1(config)# ip route 192.168.20.0 255.255.255.0 10.0.0.1'],b:4,fix:'ip route 192.168.20.0 255.255.255.0 10.0.0.2',e:'Le saut suivant est l’adresse du VOISIN (R2), pas la sienne.'},
 {id:'e6',ctx:'Le LAN des PC est derrière G0/0, passerelle 192.168.40.254/24.',l:['R1(config)# ip dhcp excluded-address 192.168.40.250 192.168.40.254','R1(config)# ip dhcp pool LAN','R1(dhcp-config)# network 192.168.40.0 255.255.255.0','R1(dhcp-config)# default-router 192.168.40.1','R1(dhcp-config)# dns-server 8.8.8.8'],b:3,fix:'default-router 192.168.40.254',e:'default-router doit être l’adresse réelle du routeur sur ce LAN. Ici les PC reçoivent une passerelle qui n’existe pas.'},
 {id:'e7',ctx:'Les PC sont derrière G0/0, le serveur DHCP 192.168.99.10 est derrière G0/1.',l:['R1(config)# interface g0/1','R1(config-if)# ip helper-address 192.168.99.10','R1(config-if)# exit'],b:0,fix:'interface g0/0',e:'Le relais se met sur l’interface qui REÇOIT les demandes des PC (côté clients), pas côté serveur.'},
 {id:'e8',ctx:'NAT/PAT : le LAN est sur G0/0, Internet sur G0/1.',l:['R1(config)# access-list 1 permit 192.168.40.0 0.0.0.255','R1(config)# interface g0/0','R1(config-if)# ip nat outside','R1(config-if)# interface g0/1','R1(config-if)# ip nat outside','R1(config-if)# exit','R1(config)# ip nat inside source list 1 interface g0/1 overload'],b:2,fix:'ip nat inside',e:'Le LAN est le côté inside. Sans interface inside, rien n’est traduit.'},
 {id:'e9',ctx:'NAT/PAT du LAN 192.168.40.0/24 vers G0/1.',l:['R1(config)# access-list 1 permit 192.168.40.0 255.255.255.0','R1(config)# interface g0/0','R1(config-if)# ip nat inside','R1(config-if)# interface g0/1','R1(config-if)# ip nat outside','R1(config-if)# exit','R1(config)# ip nat inside source list 1 interface g0/1 overload'],b:0,fix:'access-list 1 permit 192.168.40.0 0.0.0.255',e:'Une ACL prend un masque générique. Avec 255.255.255.0, elle ne désigne pas le bon réseau.'},
 {id:'e10',ctx:'NAT/PAT : LAN sur G0/0, Internet sur G0/1.',l:['R1(config)# access-list 1 permit 192.168.40.0 0.0.0.255','R1(config)# interface g0/0','R1(config-if)# ip nat inside','R1(config-if)# interface g0/1','R1(config-if)# ip nat outside','R1(config-if)# exit','R1(config)# ip nat inside source list 1 interface g0/0 overload'],b:6,fix:'ip nat inside source list 1 interface g0/1 overload',e:'On emprunte l’adresse publique : celle de l’interface outside (G0/1), pas celle du LAN.'},
 {id:'e11',ctx:'Lien série en /30 entre R1 (10.0.0.1) et R2 (10.0.0.2).',l:['R1(config)# interface s0/0/0','R1(config-if)# ip address 10.0.0.1 255.255.255.252','R1(config-if)# clock rate 128000','R1(config-if)# no shutdown','R2(config)# interface s0/0/0','R2(config-if)# ip address 10.0.0.2 255.255.255.0','R2(config-if)# no shutdown'],b:5,fix:'ip address 10.0.0.2 255.255.255.252',e:'Les deux bouts d’un lien doivent avoir le même masque (/30 = 255.255.255.252).'},
 {id:'e12',ctx:'HSRP : R1 a l’adresse réelle .252, R2 la .253, la passerelle virtuelle des PC est .254.',l:['R1(config)# interface g0/0.10','R1(config-subif)# ip address 172.18.10.252 255.255.255.0','R1(config-subif)# standby 1 ip 172.18.10.252','R1(config-subif)# standby 1 priority 150','R1(config-subif)# standby 1 preempt'],b:2,fix:'standby 1 ip 172.18.10.254',e:'L’adresse virtuelle est une adresse à part (.254), jamais l’adresse réelle d’un des routeurs.'},
 {id:'e13',ctx:'HSRP entre R1 et R2 sur le même LAN.',l:['R1(config-if)# standby 1 ip 192.168.1.254','R1(config-if)# standby 1 priority 150','R1(config-if)# standby 1 preempt','R2(config-if)# standby 2 ip 192.168.1.254'],b:3,fix:'standby 1 ip 192.168.1.254',e:'Les deux routeurs doivent être dans le même groupe HSRP. Avec 1 et 2, chacun se croit seul et actif.'},
 {id:'e14',ctx:'Administrer le switch depuis le VLAN 10 (192.168.10.0/24, passerelle 192.168.10.254).',l:['SW(config)# interface vlan 10','SW(config-if)# ip address 192.168.10.2 255.255.255.0','SW(config-if)# no shutdown','SW(config-if)# exit','SW(config)# ip default-gateway 192.168.1.254'],b:4,fix:'ip default-gateway 192.168.10.254',e:'La passerelle doit être dans le même réseau que l’adresse du switch.'},
 {id:'e15',ctx:'Autoriser l’accès Telnet avec le mot de passe cisco.',l:['R1(config)# line console 0','R1(config-line)# password cisco','R1(config-line)# login'],b:0,fix:'line vty 0 4',e:'Telnet et SSH passent par les lignes vty, pas par la console.'},
 {id:'e16',ctx:'EIGRP entre R1 et R2 (système autonome 1).',l:['R1(config)# router eigrp 1','R1(config-router)# network 10.0.0.0 0.0.0.3','R1(config-router)# no auto-summary','R2(config)# router eigrp 10','R2(config-router)# network 10.0.0.0 0.0.0.3','R2(config-router)# no auto-summary'],b:3,fix:'router eigrp 1',e:'En EIGRP, le numéro (AS) doit être le même des deux côtés, sinon pas de voisinage.'},
 {id:'e17',ctx:'Le trunk doit transporter les VLAN 10, 20 et 30.',l:['SW(config)# interface g0/1','SW(config-if)# switchport mode trunk','SW(config-if)# switchport trunk allowed vlan 10,20'],b:2,fix:'switchport trunk allowed vlan 10,20,30',e:'Le VLAN 30 n’est pas autorisé : ses PC ne joignent plus le routeur.'},
 {id:'e18',ctx:'PC du VLAN 20 (réseau 192.168.20.0/24, passerelle .254).',l:['Adresse IP : 192.168.20.5','Masque : 255.255.255.0','Passerelle : 192.168.10.254','DNS : 8.8.8.8'],b:2,fix:'Passerelle : 192.168.20.254',e:'La passerelle doit être dans le réseau du PC. Le PC joint son VLAN mais pas les autres.'},
 {id:'e19',ctx:'OSPF en une seule zone (area 0) entre R1 et R2.',l:['R1(config)# router ospf 1','R1(config-router)# network 10.0.0.0 0.0.0.3 area 0','R2(config)# router ospf 1','R2(config-router)# network 10.0.0.0 0.0.0.3 area 1'],b:3,fix:'network 10.0.0.0 0.0.0.3 area 0',e:'Les deux bouts du lien doivent être dans la même zone, sinon pas de voisinage. (Le numéro de processus, lui, peut différer.)'},
 {id:'e20',ctx:'Le LAN de R2 est 192.168.20.64/26. Route statique sur R1 (voisin 10.0.0.2).',l:['R1(config)# ip route 192.168.20.64 255.255.255.0 10.0.0.2'],b:0,fix:'ip route 192.168.20.64 255.255.255.192 10.0.0.2',e:'Le masque doit être celui du réseau visé : /26 = 255.255.255.192.'},
 {id:'e21',ctx:'Pool DHCP pour 192.168.40.0/24.',l:['R1(config)# ip dhcp pool LAN','R1(dhcp-config)# network 192.168.40.0 0.0.0.255','R1(dhcp-config)# default-router 192.168.40.254'],b:1,fix:'network 192.168.40.0 255.255.255.0',e:'Piège inverse : dans un pool DHCP, network prend le masque NORMAL, pas un wildcard.'},
 {id:'e22',ctx:'Sous-interface du VLAN 20 (192.168.20.0/24, passerelle .254).',l:['R1(config)# interface g0/0.20','R1(config-subif)# encapsulation dot1Q 20','R1(config-subif)# ip address 192.168.20.254 255.255.255.0','R1(config-subif)# no shutdown','R1(config-subif)# exit','R1(config)# interface g0/0','R1(config-if)# shutdown'],b:6,fix:'no shutdown',e:'Si l’interface physique est éteinte, toutes ses sous-interfaces le sont aussi.'}
];

function renderErr(el){
  if(!cur.e){cur.e={it:choose(ER,D.e),ans:null}}
  const c=cur.e,it=c.it,st=stat(D.e),done=c.ans!=null;
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Trouve l’erreur · une seule ligne est fausse<\/span>
   <div class="ecf-cons"><p>${esc(it.ctx)}<\/p><\/div>${NSVG(SCH[it.id])}
   <p class="ecf-msg" style="margin:0">Touche la ligne fausse.<\/p>
   <div class="dr-res">${it.l.map((x,k)=>`<button class="dr-l dr-pick ${done?(k===it.b?'ok':k===c.ans?'ko':''):''}" data-k="${k}" ${done?'disabled':''}>${esc(x)}<\/button>`).join('')}<\/div>
   ${done?`<div class="ecf-test"><strong>${c.ans===it.b?'✓ Trouvé.':'✗ Non, c’est la ligne marquée ✓.'}<\/strong> ${esc(it.e)}<br>Correction : <code>${esc(it.fix)}<\/code><\/div><div class="actions"><button class="btn primary" data-d="next">Suivante<\/button><\/div>`:''}
   <p class="ecf-msg">Trouvées : ${st.ok} sur ${st.n}. Les ratées reviennent un peu plus tard.<\/p><\/div>`;
  el.querySelectorAll('.dr-pick').forEach(b=>b.onclick=()=>{if(c.ans!=null)return;c.ans=+b.dataset.k;record(D.e,it.id,c.ans===it.b);renderErr(el)});
  const n=el.querySelector('[data-d="next"]');if(n)n.onclick=()=>{cur.e=null;renderErr(el);el.scrollIntoView({block:'start'})};
}

/* ---------- Calcul rapide (séries chronométrées de 10) ---------- */
const n2ip=n=>[24,16,8,0].map(s=>Math.floor(n/2**s)%256).join('.');
const ip2n=s=>s.split('.').reduce((a,o)=>a*256+(+o),0);
const cMask=c=>n2ip(2**32-2**(32-c));
const CT={net:'Adresse réseau',bc:'Broadcast',first:'Première adresse utilisable',last:'Dernière adresse utilisable',mask:'Masque à partir du /',cidr:'/ à partir du masque',wc:'Masque générique',hosts:'Nombre d’hôtes',need:'Masque pour N hôtes',same:'Même réseau ?'};
function randIp(){return pick([()=>`192.168.${R(0,255)}.${R(1,254)}`,()=>`172.${R(16,31)}.${R(0,255)}.${R(1,254)}`,()=>`10.${R(0,255)}.${R(0,255)}.${R(1,254)}`])()}
function blkTxt(ip,c){const o=Math.min(3,Math.floor(c/8)),m=+cMask(c).split('.')[o],b=256-m,v=+ip.split('.')[o],lo=v-v%b;
  return `/${c} = ${cMask(c)} : octet n°${o+1}, bloc de 256 − ${m} = ${b}. ${v} est dans le bloc ${lo}–${lo+b-1}.`}
function mkCalc(){const ty=pick(Object.keys(CT));
  if(['net','bc','first','last'].includes(ty)){const c=ty==='net'||ty==='bc'?R(19,30):R(20,30),ip=randIp(),sz=2**(32-c),net=ip2n(ip)-ip2n(ip)%sz;
    const v={net:net,bc:net+sz-1,first:net+1,last:net+sz-2}[ty];
    return{ty,q:`${CT[ty]} de ${ip}/${c} ?`,a:[n2ip(v)],show:n2ip(v),e:blkTxt(ip,c)+' '+({net:'Réseau = début du bloc.',bc:'Broadcast = fin du bloc.',first:'Première = réseau + 1.',last:'Dernière = broadcast − 1.'})[ty]}}
  if(ty==='mask'){const c=R(17,30);return{ty,q:`Masque décimal du /${c} ?`,a:[cMask(c)],show:cMask(c),e:`${c} bits à 1. Valeurs d’un octet : 128, 192, 224, 240, 248, 252, 254, 255.`}}
  if(ty==='cidr'){const c=R(17,30);return{ty,q:`${cMask(c)} = / combien ?`,a:[''+c],show:'/'+c,e:`On compte les bits à 1 : 255 = 8 bits, 128=1, 192=2, 224=3, 240=4, 248=5, 252=6, 254=7.`}}
  if(ty==='wc'){const c=R(20,30),m=cMask(c),w=m.split('.').map(x=>255-x).join('.');return{ty,q:`Masque générique (wildcard) de ${m} ?`,a:[w],show:w,e:'255 − chaque octet du masque.'}}
  if(ty==='hosts'){const c=R(20,30),h=2**(32-c)-2;return{ty,q:`Combien d’adresses utilisables dans un /${c} ?`,a:[''+h],show:''+h,e:`2^(32 − ${c}) − 2 = ${2**(32-c)} − 2 (on retire réseau et broadcast).`}}
  if(ty==='need'){const n=pick([2,5,10,14,20,25,30,40,50,60,62,70,100,120,126,150,200,250,300,500,1000]);let c=30;while(2**(32-c)-2<n)c--;
    return{ty,q:`Plus petit masque pour ${n} hôtes ? (en / ou en décimal)`,a:[''+c,cMask(c)],show:`/${c} (${cMask(c)})`,e:`/${c} donne ${2**(32-c)-2} hôtes${c<30?`, /${c+1} n’en donne que ${2**(31-c)-2}`:''}.`}}
  const c=R(25,29),sz=2**(32-c),base=ip2n(`192.168.${R(1,254)}.0`),i1=R(0,256/sz-1),same=Math.random()<.5,i2=same?i1:(i1+(Math.random()<.5?1:-1)+256/sz)%(256/sz);
  const a=n2ip(base+i1*sz+R(1,sz-2)),b=n2ip(base+i2*sz+R(1,sz-2));
  return{ty,q:`${a} et ${b} en /${c} : même réseau ?`,yn:true,a:[same?'oui':'non'],show:same?'Oui':'Non',e:blkTxt(a,c)+` Pour ${b} : `+blkTxt(b,c).split('. ').slice(1).join('. ')}}
const normA=s=>s.trim().toLowerCase().replace(/,/g,'.').replace(/^\//,'').replace(/\s+/g,'');
function renderCalc(el){
  D.c=D.c||{best:null,ty:{}};
  if(!cur.c)cur.c={i:0,ok:0,ms:0,q:mkCalc(),ans:null,t0:0,log:[]};
  const c=cur.c;
  if(c.i>=10){const bt=D.c.best;const weak=Object.entries(D.c.ty).filter(([,v])=>v.ko).sort((x,y)=>y[1].ko/(y[1].ok+y[1].ko)-x[1].ko/(x[1].ok+x[1].ko)).slice(0,3);
    el.innerHTML=`<div class="card"><span class="eyebrow">Calcul rapide · série terminée<\/span>
     <h2 style="margin:0;font-size:22px">${c.ok}/10 en ${fmtT(c.ms)}<\/h2>
     <p class="ecf-msg" style="margin:0">Soit ${Math.round(c.ms/10000)} s par question. Meilleur temps (à 8/10 ou plus) : ${bt?fmtT(bt):'pas encore'}${c.newBest?' · nouveau record':''}.<\/p>
     ${c.log.filter(x=>!x.ok).length?`<p class="ecf-lab">Tes erreurs de cette série<\/p><ul>${c.log.filter(x=>!x.ok).map(x=>`<li>${esc(x.q)}<br><span class="ecf-msg">Réponse : ${esc(x.show)} (tu as mis « ${esc(x.u)} »)<\/span><\/li>`).join('')}<\/ul>`:''}
     ${weak.length?`<p class="ecf-lab">Les types de calcul où tu te trompes le plus (toutes séries)<\/p><ul>${weak.map(([k,v])=>`<li>${CT[k]} : ${v.ko} erreur${v.ko>1?'s':''} sur ${v.ok+v.ko}<\/li>`).join('')}<\/ul>`:''}
     <div class="actions"><button class="btn primary" data-d="again">Nouvelle série<\/button><\/div><\/div>`;
    el.querySelector('[data-d="again"]').onclick=()=>{cur.c=null;renderCalc(el)};return}
  const q=c.q,done=c.ans!=null;
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Calcul rapide · question ${c.i+1}/10 · ${CT[q.ty]}<\/span>
   <p class="dr-cmd" style="font-family:var(--f-ui)">${esc(q.q)}<\/p>
   ${q.yn?`<div class="actions">${['oui','non'].map(v=>`<button class="btn ${done&&q.a[0]===v?'primary':''}" data-yn="${v}" ${done?'disabled':''}>${v==='oui'?'Oui':'Non'}<\/button>`).join('')}<\/div>`
     :`<form id="drCf" class="actions" style="margin:0"><input id="drCi" class="dr-ta" style="min-height:0;width:auto;flex:1;min-width:180px" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="decimal" value="${done?esc(c.ans):''}" ${done?'disabled':''}><button class="btn primary" ${done?'disabled':''}>Valider<\/button><\/form>`}
   ${done?`<div class="ecf-test"><strong>${c.good?'✓ Exact.':'✗ Non : '+esc(q.show)+'.'}<\/strong> ${esc(q.e)}<\/div><div class="actions"><button class="btn primary" data-d="next">${c.i===9?'Voir le résultat':'Suivante'}<\/button><\/div>`:''}
   <p class="ecf-msg">${c.ok} bonne${c.ok>1?'s':''} réponse${c.ok>1?'s':''} · le chrono ne compte que le temps de réflexion, pas la lecture des explications.<\/p><\/div>`;
  const answer=u=>{if(c.ans!=null||!u.trim())return;c.ms+=Date.now()-c.t0;c.ans=u;c.good=q.a.some(a=>normA(a)===normA(u));if(c.good)c.ok++;try{window.TSSRRes&&TSSRRes(c.good,'calc:'+q.q)}catch(e){}
    const t=D.c.ty[q.ty]||(D.c.ty[q.ty]={ok:0,ko:0});c.good?t.ok++:t.ko++;c.log.push({q:q.q,show:q.show,u,ok:c.good});save();renderCalc(el);el.querySelector('[data-d="next"]').focus({preventScroll:true})};
  if(!done){c.t0=Date.now();const f=el.querySelector('#drCf');if(f){f.onsubmit=ev=>{ev.preventDefault();answer(el.querySelector('#drCi').value)};el.querySelector('#drCi').focus({preventScroll:true})}
    el.querySelectorAll('[data-yn]').forEach(b=>b.onclick=()=>answer(b.dataset.yn))}
  const n=el.querySelector('[data-d="next"]');if(n)n.onclick=()=>{c.i++;c.ans=null;c.q=mkCalc();
    if(c.i>=10&&c.ok>=8&&(!D.c.best||c.ms<D.c.best)){D.c.best=c.ms;c.newBest=true;save()}renderCalc(el)};
}
const fmtT=ms=>{const s=Math.round(ms/1000);return s>=60?`${Math.floor(s/60)} min ${String(s%60).padStart(2,'0')} s`:`${s} s`};

const css2=document.createElement('style');css2.textContent=`
#atelier .dr-cmd{margin:4px 0 0;font:600 19px/1.4 var(--f-mono);overflow-wrap:anywhere}
#atelier .dr-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#atelier .dr-grid .dr-opt{padding:9px 10px}#atelier .dr-grid code{font-size:13px;overflow-wrap:anywhere}
#atelier .dr-pick{text-align:left;font:14px/1.5 var(--f-mono);background:var(--surface);color:var(--fg);border:1px solid var(--line);cursor:pointer}
#atelier .dr-pick:disabled{cursor:default}
#atelier .dr-pick.ok{border:2px solid var(--fg);font-weight:600}#atelier .dr-pick.ko{border:2px dashed var(--fg)}`;
document.head.appendChild(css2);
D.m=D.m||{};D.e=D.e||{};


/* ---------- Schémas des exercices (16/12/2026, demande de Dimitri : « des schémas pour mieux voir ce qui est demandé ») ----------
   Dessin original en SVG (aucune image de logiciel de simulation). Le schéma montre le réseau décrit par la question, jamais la réponse.
   Spec : {n:[[id, colonne, ligne, type r|s|p|v|i, [lignes de texte]]], l:[[a, b, {a: texte côté a, b: texte côté b, m: texte au milieu, k: 'ser'|'trunk'}]]} */
const NSW=176,NSH=124;
function nsIcon(t,x,y){const s='stroke="currentColor" stroke-width="1.6" fill="var(--surface)"';
  if(t==='r')return`<circle cx="${x}" cy="${y}" r="17" ${s}/><path d="M${x-9} ${y-4}h18m-4-4 4 4-4 4M${x+9} ${y+5}h-18m4-4-4 4 4 4" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
  if(t==='s')return`<rect x="${x-22}" y="${y-12}" width="44" height="24" rx="4" ${s}/><path d="M${x-13} ${y-4}h22m-4-3 4 3-4 3M${x+13} ${y+5}h-22m4-3-4 3 4 3" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  if(t==='p')return`<rect x="${x-24}" y="${y-14}" width="22" height="16" rx="2" ${s}/><path d="M${x-17} ${y+6}h8" stroke="currentColor" stroke-width="1.6"/><rect x="${x+2}" y="${y-14}" width="22" height="16" rx="2" ${s}/><path d="M${x+9} ${y+6}h8" stroke="currentColor" stroke-width="1.6"/>`;
  if(t==='v')return`<rect x="${x-11}" y="${y-18}" width="22" height="36" rx="3" ${s}/><path d="M${x-6} ${y-10}h12M${x-6} ${y-4}h12M${x-6} ${y+2}h12" stroke="currentColor" stroke-width="1.3"/>`;
  return`<path d="M${x-22} ${y+10}a10 10 0 0 1 2-19a13 13 0 0 1 24-4a10 10 0 0 1 18 8a8 8 0 0 1-2 15z" ${s}/>`}
function nsText(x,y,s,b,anc){return`<text x="${Math.round(x)}" y="${Math.round(y)}" text-anchor="${anc||'middle'}"${b?' font-weight="700"':''}>${esc(s)}<\/text>`}
function NSVG(sp){if(!sp||!sp.n||!sp.n.length)return'';const CW=sp.w||NSW,RH=sp.h||NSH,P={},NL={};let C=0,Rw=0;sp.n.forEach(([id,c,r,t,ls])=>{P[id]=[c*CW+CW/2,r*RH+46];NL[id]=(ls||[]).length;C=Math.max(C,c+1);Rw=Math.max(Rw,r+1)});
  const W=C*CW,H=Rw*RH+6;let L='',T='';
  (sp.l||[]).forEach(([a,b,o])=>{o=o||{};const A=P[a],B=P[b];if(!A||!B)return;const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,nx=-uy,ny=ux;
    if(o.k==='ser'){const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,z=7;L+=`<path d="M${A[0]} ${A[1]}L${mx-ux*10} ${my-uy*10}L${mx-ux*3+nx*z} ${my-uy*3+ny*z}L${mx+ux*3-nx*z} ${my+uy*3-ny*z}L${mx+ux*10} ${my+uy*10}L${B[0]} ${B[1]}" fill="none" stroke="currentColor" stroke-width="2"/>`}
    else L+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="currentColor" stroke-width="${o.k==='trunk'?4.5:2}"/>`;
    /* étiquette d'extrémité : à côté du port, sans chevaucher l'icône ni le nom de l'appareil */
    const lab=(s,Q,id,vx,vy)=>{if(!s)return;
      if(Math.abs(vx)>.7)T+=nsText(Q[0]+vx*24,Q[1]-7+vy*24,s,0,vx>0?'start':'end');
      else if(Math.abs(vy)>.7)T+=nsText(Q[0]+7,vy>0?Q[1]+33+14*NL[id]+6:Q[1]-24,s,0,'start');
      else{const t=.32;T+=nsText(Q[0]+vx*d*t+6,Q[1]+vy*d*t,s,0,'start')}};
    lab(o.a,A,a,ux,uy);lab(o.b,B,b,-ux,-uy);
    if(o.m){const w=o.m.length*6.6+10,vt=Math.abs(uy)>.7,x=A[0]+dx/2-(vt?w/2+10:0),y=A[1]+dy/2+(vt?0:16);T+=`<rect x="${x-w/2}" y="${y-11}" width="${w}" height="15" rx="4" fill="var(--surface)" stroke="var(--line)"/>`+nsText(x,y,o.m)}});
  sp.n.forEach(([id,c,r,t,lines])=>{const[x,y]=P[id];L+=nsIcon(t,x,y);(lines||[]).forEach((s,i)=>{T+=nsText(x,y+33+i*14,s,i===0)})});
  const pw=Math.round(W*(sp.z||.86)),mob=W>380;
  return`<figure class="ns-fig${mob?' ns-m':''}"><figcaption>${sp.cap||'Schéma du réseau'}<\/figcaption><div class="ns-full"><svg class="ns" viewBox="0 0 ${W} ${H}" role="img" aria-label="Schéma du réseau" data-w="${W}" style="width:${pw}px;max-width:none;height:auto">${L}${T}<\/svg><\/div>${mob?nsMob(sp,P,W,H):''}
   <div class="ns-bar"><button type="button" class="btn ns-zoom" data-nszoom>🔍 Voir en grand<\/button><\/div><p class="ns-leg">${pw>330?'<span class="ns-sw">Fais glisser le schéma sur le côté pour tout voir. <\/span>':''}Trait simple = câble Ethernet · trait épais = trunk · zigzag = liaison série<\/p><\/figure>`}
/* Sur téléphone (16/12/2026, « je vois pas les étiquettes correctement ») : le grand schéma dépasse l'écran. On montre à la place
   1) une vue d'ensemble qui tient dans la largeur (icônes et noms seulement, en gros), 2) chaque liaison dessinée à part, avec ses ports et adresses lisibles. */
function nsLinkSvg(A,B,k){const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,nx=-uy,ny=ux;
  if(k==='ser'){const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,z=7;return`<path d="M${A[0]} ${A[1]}L${mx-ux*10} ${my-uy*10}L${mx-ux*3+nx*z} ${my-uy*3+ny*z}L${mx+ux*3-nx*z} ${my+uy*3-ny*z}L${mx+ux*10} ${my+uy*10}L${B[0]} ${B[1]}" fill="none" stroke="currentColor" stroke-width="2"/>`}
  return`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="currentColor" stroke-width="${k==='trunk'?4.5:2}"/>`}
/* nom court pour la vue d'ensemble : « VLAN 20 PRODUCTION » → « VLAN 20 », « SRV-DNS 192.168.10.10 » → « SRV-DNS » */
function nsShort(s){s=String(s).replace(/[«»]/g,'').replace(/\(.*?\)/g,'').trim();if(s.length<=11)return s;let r='';for(const w of s.split(/\s+/)){if((r+' '+w).trim().length>11)break;r=(r+' '+w).trim()}return(r||s.slice(0,11)).replace(/[,;]$/,'')}
function nsMob(sp,P,W,H){const N={};sp.n.forEach(n=>N[n[0]]=n);
  const sc=Math.min(1,300/W),fs=Math.min(26,Math.round(12/sc));let ov='';
  (sp.l||[]).forEach(([a,b,o])=>{if(P[a]&&P[b])ov+=nsLinkSvg(P[a],P[b],(o||{}).k)});
  sp.n.forEach(([id,c,r,t,ls])=>{const[x,y]=P[id];const nm=nsShort((ls||[''])[0]),tw=nm.length*fs*.62,an=x-tw/2<4?'start':x+tw/2>W-4?'end':'middle',tx=an==='start'?4:an==='end'?W-4:x;
    ov+=`<g transform="translate(${x} ${y}) scale(${Math.min(1.8,1/sc/1.15)}) translate(${-x} ${-y})">${nsIcon(t,x,y)}<\/g>`+`<text x="${tx}" y="${y+Math.round(22/sc)+fs*.35}" text-anchor="${an}" font-weight="700" font-size="${fs}">${esc(nm)}<\/text>`});
  const one=([a,b,o],i)=>{o=o||{};const A=N[a],B=N[b];if(!A||!B)return'';const xa=90,xb=270,y=48;const nl=Math.max((A[4]||[]).length,(B[4]||[]).length);
    let s=nsLinkSvg([xa,y],[xb,y],o.k)+nsIcon(A[3],xa,y)+nsIcon(B[3],xb,y);
    if(o.a)s+=nsText(xa,y-26,o.a,0);if(o.b)s+=nsText(xb,y-26,o.b,0);if(o.m)s+=nsText(180,y+20,o.m,0);
    (A[4]||[]).forEach((t,j)=>{s+=nsText(xa,y+33+j*14+(o.m?8:0),t,j===0)});(B[4]||[]).forEach((t,j)=>{s+=nsText(xb,y+33+j*14+(o.m?8:0),t,j===0)});
    const h=y+33+nl*14+(o.m?8:0);return`<li><svg class="ns ns-one" viewBox="0 0 360 ${h}" role="img" aria-label="Liaison ${i+1}">${s}<\/svg><\/li>`};
  return`<div class="ns-mob"><svg class="ns ns-ov" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vue d’ensemble du réseau">${ov}<\/svg>
   <p class="ns-lt">Les liaisons, une par une (ports et adresses) :<\/p><ol class="ns-ls">${(sp.l||[]).map(one).join('')}<\/ol><\/div>`}
/* Schémas des labs et séances (16/12/2026, « ajoute aussi des schémas dans les labs ») : mêmes données que la topologie texte et le contexte, aucune adresse à calculer n'est donnée */
const LW={w:224,h:130};
const LSCH={
 s1:{n:[['r',1,0,'r',['R-VASSEUR']],['rs',2,0,'r',['R-SECOURS','(étape 8, HSRP)']],['sw',1,1,'s',['SW-VASSEUR']],['a',0,2,'p',['VLAN 10 Admin','PC-ADM1, PC-ADM2']],['b',1,2,'p',['VLAN 20 Prod','PC-PROD1, PC-PROD2']],['c',2,2,'p',['VLAN 30 Commercial','PC-COM1, PC-COM2']]],
  l:[['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['rs','sw',{a:'G0/0 et G0/1'}],['sw','a',{b:'Fa0/1, Fa0/2'}],['sw','b',{b:'Fa0/11, Fa0/12'}],['sw','c',{b:'Fa0/21, Fa0/22'}]]},
 s2:{n:[['ps',0,0,'p',['PC-S1, PC-S2','SRV-DNS']],['pe',2,0,'p',['PC-E1, PC-E2','SRV-E']],['ss',0,1,'s',['SW-SIEGE']],['fai',1,1,'r',['R-FAI (étape 13)','Lo0 = « Internet »']],['se',2,1,'s',['SW-ENTREPOT']],
   ['rs',0,2,'r',['R-SIEGE']],['re',2,2,'r',['R-ENTREPOT']],['ra',0,3,'r',['R-AGENCE']],['sa',1,3,'s',['SW-AGENCE']],['pa',2,3,'p',['PC-A1, PC-A2','SRV-A']]],
  l:[['ps','ss'],['pe','se'],['ss','rs',{b:'G0/0'}],['se','re',{b:'G0/0'}],['rs','re',{a:'S0/0/0',b:'S0/0/0',k:'ser'}],['rs','fai',{m:'G0/1 – G0/0'}],['rs','ra',{a:'S0/0/1',b:'S0/0/0',k:'ser'}],['ra','sa',{a:'G0/0'}],['sa','pa']]},
 l1:{n:[['r',1,0,'r',['R-LEMAIRE']],['a',0,1,'s',['SW-A']],['b',2,1,'s',['SW-B']],['pa',0,2,'p',['PC-A1, PC-A2','192.168.1.0/24 (accueil)']],['pb',2,2,'p',['PC-B1, PC-B2','192.168.2.0/24 (bureaux)']]],
  l:[['r','a',{a:'G0/0',b:'G0/1'}],['r','b',{a:'G0/1',b:'G0/1'}],['a','pa',{a:'Fa0/1, Fa0/2'}],['b','pb',{a:'Fa0/1, Fa0/2'}]]},
 l2:{n:[['r',1,0,'r',['R-PETIT']],['sw',1,1,'s',['SW-PETIT','VLAN 1 : 192.168.10.2']],['a',0,2,'p',['PC-CAISSE','192.168.10.1']],['b',2,2,'p',['PC-BUREAU','192.168.10.11']]],
  l:[['r','sw',{a:'G0/0',b:'G0/1'}],['sw','a',{a:'Fa0/1'}],['sw','b',{a:'Fa0/2'}]]},
 l3:{n:[['r',1,0,'r',['R-ROUSSEAU','G0/0.10 et G0/0.20']],['sw',1,1,'s',['SW-ROUSSEAU']],['a',0,2,'p',['VLAN 10 ATELIER','PC-AT1, PC-AT2','192.168.10.0/24']],['b',2,2,'p',['VLAN 20 BUREAU','PC-BU1, PC-BU2','192.168.20.0/24']]],
  l:[['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['sw','a',{a:'Fa0/1, Fa0/2'}],['sw','b',{a:'Fa0/11, Fa0/12'}]]},
 l4:{n:[['r',0,0,'r',['R-COLLEGE']],['s1',0,1,'s',['SW-RDC']],['s2',2,1,'s',['SW-ETAGE']],['p1',0,2,'p',['PC-PROF1 (VLAN 10) .10.1','PC-ELEVE1 (VLAN 20) .20.1']],['p2',2,2,'p',['PC-PROF2 (VLAN 10) .10.2','PC-ELEVE2 (VLAN 20) .20.2']]],
  l:[['r','s1',{a:'G0/0',b:'G0/2 (trunk)',k:'trunk'}],['s1','s2',{a:'G0/1',b:'G0/1',m:'trunk',k:'trunk'}],['s1','p1',{a:'Fa0/1, Fa0/2'}],['s2','p2',{a:'Fa0/1, Fa0/2'}]],cap:'Schéma du réseau · VLAN 10 PROFS 10.10.10.0/24 · VLAN 20 ELEVES 10.10.20.0/24'},
 l5:{n:[['rc',0,0,'r',['R-CENTRE']],['ra',1,0,'r',['R-ANNEXE']],['pc',0,1,'p',['PC-CENTRE','192.168.1.1']],['pa',1,1,'p',['PC-ANNEXE','192.168.2.1']]],
  l:[['rc','ra',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.0.0.0/30',k:'ser'}],['rc','pc',{a:'G0/0 .254'}],['ra','pa',{a:'G0/0 .254'}]]},
 l6:{n:[['re',0,0,'r',['R-ECOLE']],['rm',1,0,'r',['R-MAIRIE']],['rd',2,0,'r',['R-MEDIA']],['pe',0,1,'p',['PC-ECOLE','172.16.2.1']],['pm',1,1,'p',['PC-MAIRIE','172.16.1.1']],['pd',2,1,'p',['PC-MEDIA','172.16.3.1']]],
  l:[['re','rm',{a:'S0/0/0 .2',b:'S0/0/0 (DCE) .1',m:'10.1.1.0/30',k:'ser'}],['rm','rd',{a:'S0/0/1 (DCE) .5',b:'S0/0/0 .6',m:'10.1.1.4/30',k:'ser'}],['re','pe',{a:'G0/0 .254'}],['rm','pm',{a:'G0/0 .254'}],['rd','pd',{a:'G0/0 .254'}]]},
 l7:{n:[['r',1,0,'r',['R-CLINIQUE','G0/0.10 et G0/0.20']],['sw',1,1,'s',['SW-CLINIQUE']],['a',0,2,'p',['VLAN 10 SOIGNANTS','PC-S1, PC-S2 (DHCP)']],['sa',0,1,'v',['SRV-DNS 192.168.10.10','serveur DHCP · Fa0/3']],['b',2,2,'p',['VLAN 20 ACCUEIL','PC-A1, PC-A2 (DHCP)']],['sb',2,1,'v',['SRV-ACC 192.168.20.10','serveur DHCP · Fa0/13']]],
  l:[['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['sw','a',{a:'Fa0/1, Fa0/2'}],['sw','b',{a:'Fa0/11, Fa0/12'}],['sw','sa'],['sw','sb']]},
 l8:{n:[['p',0,0,'p',['PC1 .1, PC2 .2','SRV-WEB .10 (public .3)']],['sw',0,1,'s',['SW-HORIZON','192.168.50.0/24']],['r',1,1,'r',['R-HORIZON']],['f',2,1,'r',['R-FAI']],['i',2,0,'i',['« Internet »','Lo0 198.51.100.1']]],
  l:[['p','sw'],['sw','r',{b:'G0/0 .254'}],['r','f',{a:'G0/1 .1',b:'G0/0 .6',m:'203.0.113.0/29'}],['f','i']]},
 l9:{n:[['a',0,0,'r',['R-PRINCIPAL','.252']],['b',2,0,'r',['R-SECOURS','.253']],['sw',1,1,'s',['SW-ARNAUD']],['p',1,2,'p',['PC1 .1, PC2 .2','passerelle virtuelle .254']]],
  l:[['a','sw',{a:'G0/0',b:'Fa0/23'}],['b','sw',{a:'G0/0',b:'Fa0/24'}],['sw','p',{a:'Fa0/1, Fa0/2'}]],cap:'Schéma du réseau · 192.168.30.0/24 · HSRP groupe 1'},
 l10:{n:[['r',0,0,'r',['R-LEROY','G0/0.10 / G0/0.20']],['d',2,0,'r',['R-DEPOT']],['pd',2,1,'p',['PC-DEPOT','192.168.30.1']],['sw',0,1,'s',['SW-LEROY']],['a',0,2,'p',['VLAN 10 BUREAU','PC-BU1 .10.1, PC-BU2 .10.2']],['b',1,2,'p',['VLAN 20 QUAI','PC-QU1 .20.1, PC-QU2 .20.2']]],
  l:[['r','d',{a:'G0/1 .1',b:'G0/1 .2',m:'10.0.0.0/30'}],['d','pd',{a:'G0/0 .254'}],['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['sw','a',{a:'Fa0/1, Fa0/2'}],['sw','b',{b:'Fa0/11, Fa0/12'}]]},
 l11:{n:[['ps',0,0,'p',['PC-SIEGE','(100 postes)']],['ss',0,1,'s',['SW']],['rs',1,1,'r',['R-SIEGE']],['rd',2,1,'r',['R-DEPOT']],['sd',3,1,'s',['SW']],['pd',3,0,'p',['PC-DEPOT','(50 postes)']]],
  l:[['ps','ss'],['ss','rs',{b:'G0/0'}],['rs','rd',{a:'S0/0/0 (DCE)',b:'S0/0/0',m:'liaison /30',k:'ser'}],['rd','sd',{a:'G0/0'}],['sd','pd']],cap:'Schéma du réseau · bloc 10.50.0.0/24 à découper (à toi de calculer)'},
 l12:{n:[['i',0,0,'i',['« Internet »','Lo0 209.165.200.225/27']],['rd',1,0,'r',['R-DIRECTION']],['pd',1,1,'p',['PC-DIR','192.168.1.1']],['rs',0,1,'r',['R-SILO']],['rm',2,1,'r',['R-MAGASIN']],['ps',0,2,'p',['PC-SILO','192.168.2.1']],['pm',2,2,'p',['PC-MAG','192.168.3.1']]],
  l:[['rd','i'],['rd','pd',{a:'G0/0 .254'}],['rd','rs',{a:'S0/0/0 (DCE)',b:'S0/0/0',m:'10.1.1.0/30',k:'ser'}],['rd','rm',{a:'S0/0/1 (DCE)',b:'S0/0/0',m:'10.1.1.4/30',k:'ser'}],['rs','ps',{a:'G0/0 .254'}],['rm','pm',{a:'G0/0 .254'}]],cap:'Schéma du réseau · EIGRP AS 10'},
 l13:{n:[['ps',0,0,'p',['PC-SIEGE1, PC-SIEGE2','SRV-DNS .5']],['ss',0,1,'s',['SW']],['rs',1,1,'r',['R-SIEGE','(serveur DHCP)']],['rc',2,1,'r',['R-CAVE','(agent de relais)']],['sc',3,1,'s',['SW']],['pc',3,0,'p',['PC-CAVE1, PC-CAVE2','(DHCP)']]],
  l:[['ps','ss'],['ss','rs',{b:'G0/0 .254'}],['rs','rc',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.0.0.0/30',k:'ser'}],['rc','sc',{a:'G0/0 .254'}],['sc','pc']],cap:'Schéma du réseau · hors cours · siège 192.168.10.0/24 · cave 192.168.20.0/24'},
 l14:{n:[['sv',0,0,'v',['SRV-INTERNET','198.51.100.20']],['f',1,0,'r',['R-FAI']],['r',1,1,'r',['R-KERLANN','G0/0.10 et G0/0.20']],['sw',1,2,'s',['SW-KERLANN']],['a',0,3,'p',['VLAN 10 BUREAUX','PC-BUR1, PC-BUR2','+ SRV-BUR .5 (Fa0/3)']],['b',2,3,'p',['VLAN 20 PRODUCTION','PC-PROD1, PC-PROD2','+ SRV-PROD .5 (Fa0/13)']]],
  l:[['f','sv',{a:'G0/0'}],['f','r',{a:'G0/1 203.0.113.9',b:'G0/1 203.0.113.10'}],['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['sw','a',{a:'Fa0/1, Fa0/2'}],['sw','b',{a:'Fa0/11, Fa0/12'}]]},
 l15:{n:[['rn',0,0,'r',['R-NORD']],['rc',1,0,'r',['R-CENTRE']],['rs',2,0,'r',['R-SUD']],['pn',0,1,'p',['PC-NORD','192.168.11.1']],['pc',1,1,'p',['PC-CENTRE','192.168.12.1']],['ps',2,1,'p',['PC-SUD','192.168.13.1']]],
  l:[['rn','rc',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.11.0.0/30',k:'ser'}],['rc','rs',{a:'S0/0/1 (DCE) .5',b:'S0/0/0 .6',m:'10.11.0.4/30',k:'ser'}],['rn','pn',{a:'G0/0 .254'}],['rc','pc',{a:'G0/0 .254'}],['rs','ps',{a:'G0/0 .254'}]],cap:'Schéma du réseau · RIP v2'},
 l16:{n:[['ro',0,0,'r',['R-OUEST']],['rm',1,0,'r',['R-MILIEU']],['re',2,0,'r',['R-EST']],['po',0,1,'p',['PC-OUEST','192.168.31.1']],['pm',1,1,'p',['PC-MILIEU','192.168.32.1']],['pe',2,1,'p',['PC-EST','192.168.33.1']]],
  l:[['ro','rm',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.30.0.0/30',k:'ser'}],['rm','re',{a:'S0/0/1 (DCE) .5',b:'S0/0/0 .6',m:'10.30.0.4/30',k:'ser'}],['ro','po',{a:'G0/0 .254'}],['rm','pm',{a:'G0/0 .254'}],['re','pe',{a:'G0/0 .254'}]],cap:'Schéma du réseau · routes statiques'},
 l17:{n:[['rh',0,0,'r',['R-HOTEL','G0/0.10 / G0/0.20']],['rs',2,0,'r',['R-SPA']],['sh',0,1,'s',['SW-HOTEL']],['ss',2,1,'s',['SW-SPA']],['a',0,2,'p',['VLAN 10 ACCUEIL','PC-AC1, PC-AC2','+ SRV-AC (Fa0/3)']],['b',1,2,'p',['VLAN 20 PERSONNEL','PC-PE1, PC-PE2','+ SRV-PERS (Fa0/13)']],['c',2,2,'p',['PC-SPA1, PC-SPA2','+ SRV-SPA','192.168.30.0/24']]],
  l:[['rh','rs',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.40.0.0/30',k:'ser'}],['rh','sh',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['rs','ss',{a:'G0/0 .254'}],['sh','a',{a:'Fa0/1, Fa0/2'}],['sh','b',{b:'Fa0/11, Fa0/12'}],['ss','c']],cap:'Schéma du réseau · OSPF · tous les PC en DHCP'},
 l18:{n:[['p',0,0,'p',['PC-S1 .1','SRV-WEB .10 (public .10)']],['sw',0,1,'s',['SW-SIEGE','192.168.60.0/24']],['rs',1,1,'r',['R-SIEGE']],['f',2,1,'r',['R-FAI']],['i',2,0,'i',['« Internet »','Lo0 198.51.100.1']],['rb',1,2,'r',['R-BOUTIQUE']],['pb',0,2,'p',['PC-B1 .1','192.168.70.0/24']]],
  l:[['p','sw'],['sw','rs',{b:'G0/0 .254'}],['rs','f',{a:'G0/1 .9',b:'G0/0 .14',m:'203.0.113.8/29'}],['f','i'],['rs','rb',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.50.0.0/30',k:'ser'}],['rb','pb',{a:'G0/0 .254'}]],cap:'Schéma du réseau · RIP v2 · NAT/PAT'}
};
Object.values(LSCH).forEach(s=>{s.w=s.w||LW.w;s.h=s.h||LW.h;s.z=1});
/* Schémas des QCM qui décrivent un réseau (16/12/2026, « ajoute aussi des schémas dans les QCM sur les routeurs ») : clé = début exact de la question. Le schéma ne donne jamais la bonne réponse. */
const QS_STAT={n:[['p1',0,0,'p',['PC1','192.168.1.0/24']],['r1',1,0,'r',['R1']],['r2',2,0,'r',['R2']],['p2',3,0,'p',['PC2','192.168.2.0/24']]],l:[['p1','r1'],['r1','r2'],['r2','p2']]};
/* TP Cisco 2.4.3.4 (HSRP et GLBP) : seuls les éléments cités dans les questions (PC-A, S1, R1 192.168.1.1, R3, G0/1, adresse virtuelle) */
const QS_HSRP={n:[['pc',0,0,'p',['PC-A']],['s1',1,0,'s',['S1']],['r1',2,0,'r',['R1','192.168.1.1']],['s3',1,1,'s',['S3']],['r3',2,1,'r',['R3']],['i',3,0,'i',['Internet']]],
  l:[['pc','s1'],['s1','r1',{b:'G0/1'}],['s1','s3'],['s3','r3',{b:'G0/1'}],['r1','i'],['r3','i']],cap:'Schéma simplifié du TP · LAN 192.168.1.0/24 · passerelle virtuelle 192.168.1.254'};
const QS_EIG={n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['Voisin','10.1.1.2']]],l:[['r1','r2',{a:'Serial0/0/0',m:'liaison série',k:'ser'}]],w:220};
const QSCH=[
 ['Exemple du cours : PC1 (192.168.1.0/24) derrière R1',QS_STAT],['Pourquoi R1 connaît-il déjà 192.168.1.0/24',QS_STAT],
 ['Dans le TP, avant HSRP, PC-A',QS_HSRP],['Que fait la commande standby 1 ip 192.168.1.254',QS_HSRP],['Dans le TP, pourquoi R1 devient-il',QS_HSRP],['À quoi sert standby 1 preempt',QS_HSRP],['Avec GLBP en round-robin',QS_HSRP],
 ['Deux routeurs EIGRP reliés directement',{n:[['r1',0,0,'r',['R1','EIGRP']],['r2',1,0,'r',['R2','EIGRP']]],l:[['r1','r2',{m:'reliés directement'}]]}],
 ['Que signifie la ligne « D*EX',{n:[['r1',0,0,'r',['Ce routeur']],['r2',1,0,'r',['Voisin EIGRP','10.1.1.2']],['i',2,0,'i',['Internet']]],l:[['r1','r2'],['r2','i']]}],
 ['Que signifie le message « %DUAL-5-NBRCHANGE',QS_EIG],
 ['Exemple Cisco : le PC 10.1.1.1',{n:[['pc',0,0,'p',['PC','10.1.1.1']],['r',1,0,'r',['Routeur NAT']],['i',2,0,'i',['Internet']],['sv',3,0,'v',['Serveur','170.1.1.1']]],l:[['pc','r',{m:'inside'}],['r','i',{m:'outside'}],['i','sv']]}],
  ['Deux PC sont branchés sur le même switch, l\'un dans le VLAN 10',{n:[['a',0,0,'p',['PC','VLAN 10']],['sw',1,0,'s',['Switch']],['b',2,0,'p',['PC','VLAN 20']]],l:[['a','sw'],['sw','b']]}],
 ['Quelle différence entre un port d\'accès et un port de liaison',{n:[['a',0,1,'p',['PC VLAN 10']],['s1',0,0,'s',['Switch 1']],['s2',1,0,'s',['Switch 2']],['b',1,1,'p',['PC VLAN 10']]],l:[['a','s1',{b:'port d’accès'}],['s1','s2',{m:'trunk',k:'trunk'}],['s2','b',{a:'port d’accès'}]],w:200}]
];
window.ECF_QSCH=q=>{if(!q)return'';const f=QSCH.find(([k])=>q.startsWith(k));return f?NSVG(f[1]):''};
/* Plein écran d'un schéma (16/12/2026, « je dois mieux voir les schémas ») : copie du SVG dans un calque, boutons − / +, défilement dans les deux sens. */
window.NS_ZOOM=svg=>{if(!svg)return;let o=document.getElementById('nsZoom');
  if(!o){o=document.createElement('div');o.id='nsZoom';o.className='ns-zl';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Schéma en grand');
    o.innerHTML='<div class="ns-zh"><b>Schéma du réseau<\/b><span><button type="button" class="btn" data-z="-" aria-label="Réduire">−<\/button><button type="button" class="btn" data-z="+" aria-label="Agrandir">+<\/button><button type="button" class="btn primary" data-z="x">Fermer ✕<\/button><\/span><\/div><div class="ns-zb"><\/div><p class="ns-zt">Fais glisser pour te déplacer. Tourne ton téléphone pour voir plus large.<\/p>';
    document.body.appendChild(o);
    o.addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;const z=b.dataset.z;if(z==='x'){o.hidden=true;document.body.classList.remove('ns-open');return}
      o._k=Math.max(.5,Math.min(3,(o._k||1)+(z==='+'?.25:-.25)));o.querySelector('svg').style.width=Math.round(o._w*o._k)+'px'});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!o.hidden){o.hidden=true;document.body.classList.remove('ns-open')}})}
  const c=svg.cloneNode(true),W=+svg.dataset.w||svg.viewBox.baseVal.width;o._w=W;o._k=Math.max(1,Math.min(1.6,(innerWidth-24)/W));
  c.style.width=Math.round(W*o._k)+'px';c.style.maxWidth='none';const b=o.querySelector('.ns-zb');b.innerHTML='';b.appendChild(c);
  const fg=svg.closest('figure'),cap=fg&&fg.querySelector('figcaption');o.querySelector('.ns-zh b').textContent=cap?cap.textContent:'Schéma du réseau';
  o.hidden=false;document.body.classList.add('ns-open');b.scrollLeft=0;b.scrollTop=0;o.querySelector('[data-z="x"]').focus({preventScroll:true})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-nszoom]');if(!b)return;const f=b.closest('figure');NS_ZOOM(f&&f.querySelector('svg.ns'))});
window.ECF_LABSCH=id=>LSCH[id]?NSVG(LSCH[id]):'';
const SCH={
 iib1:{n:[['la',0,0,'p',['PC du LAN','G0/0']],['r1',1,0,'r',['R1']],['vo',2,0,'r',['Routeur voisin']],['lb',1,1,'p',['PC du LAN','branché sur G0/1']]],
  l:[['la','r1',{b:'G0/0 .10.254'}],['r1','vo',{a:'S0/0/0 10.0.0.1',k:'ser'}],['r1','lb',{a:'G0/1 .20.254'}]]},
 iib2:{n:[['l',0,0,'p',['PC du LAN']],['r2',1,0,'r',['R2']],['r3',2,0,'r',['R3']]],l:[['l','r2',{b:'G0/0 172.16.1.254'}],['r2','r3',{a:'S0/0/0 10.0.0.5',k:'ser',m:'liaison série'}]]},
 vlan1:{n:[['a',0,0,'p',['VLAN 10 ADMIN','Fa0/1, Fa0/2']],['sw',1,0,'s',['SW1']],['p',2,0,'p',['VLAN 20 PRODUCTION','Fa0/6']],['x',1,1,'p',['Le PC de Fa0/5','doit être dans PRODUCTION']]],
  l:[['a','sw'],['sw','p'],['sw','x',{b:'Fa0/5'}]]},
 vlan2:{n:[['r',1,0,'r',['Routeur']],['sw',1,1,'s',['SW1']],['a',0,1,'p',['VLAN 10 ADMIN','Fa0/1, Fa0/2']],['p',2,1,'p',['VLAN 20 PRODUCTION','Fa0/11, Fa0/12']],['c',1,2,'p',['VLAN 30 COMMERCIAL','Fa0/21, Fa0/22']]],
  l:[['sw','r',{a:'G0/1'}],['a','sw'],['sw','p'],['sw','c']]},
 rt1:{n:[['l2',0,0,'p',['LAN de R2','192.168.20.0/24']],['r2',1,0,'r',['R2']],['vo',2,0,'r',['Voisin']],['l3',3,0,'p',['LAN','192.168.30.0/24']]],
  l:[['l2','r2',{b:'G0/0 .254'}],['r2','vo',{a:'S0/0/0 .2',b:'.1',m:'10.0.0.0/30',k:'ser'}],['vo','l3']]},
 rt2:{n:[['l2',0,0,'p',['LAN de R2','192.168.20.0/24']],['r2',1,0,'r',['R2']],['vo',2,0,'r',['Voisin']],['in',3,0,'i',['Internet','(8.8.8.8)']]],
  l:[['l2','r2',{b:'G0/0 .254'}],['r2','vo',{a:'S0/0/0 .2',b:'.1',m:'10.0.0.0/30',k:'ser'}],['vo','in']]},
 rt3:{n:[['l1',0,0,'p',['LAN de R1','192.168.10.0/24']],['r1',1,0,'r',['R1']],['r2',2,0,'r',['R2']],['r3',3,0,'r',['R3']],['l2',2,1,'p',['LAN de R2','192.168.20.0/24']],['l3',3,1,'p',['LAN de R3','192.168.30.0/24']]],
  l:[['l1','r1',{b:'G0/0 .254'}],['r1','r2',{a:'S0/0/0 .1',b:'.2',m:'10.0.0.0/30',k:'ser'}],['r2','r3'],['r2','l2'],['r3','l3']]},
 rt4:{n:[['r1',0,0,'r',['R1']],['vo',1,0,'r',['Voisin']],['au',2,0,'r',['Autre routeur']],['in',3,0,'i',['Internet']]],
  l:[['r1','vo',{a:'S0/0/0 .1',b:'.2',m:'10.1.1.0/30',k:'ser'}],['vo','au',{m:'10.2.2.0/30'}],['au','in']]},
 eig1:{n:[['r1',1,0,'r',['R1','router eigrp 1']],['r2',2,0,'r',['R2']],['r3',0,0,'r',['R3','router eigrp 10']]],
  l:[['r1','r2',{a:'Se0/0/0',b:'10.1.1.2',k:'ser'}],['r3','r1']]},
 hs1:{n:[['r1',0,0,'r',['R1','priorité 150']],['r3',2,0,'r',['R3','192.168.1.3']],['sw',1,1,'s',['Switch']],['pc',1,2,'p',['PC du LAN','192.168.1.0/24']]],
  l:[['r1','sw',{a:'Gi0/1'}],['r3','sw'],['sw','pc',{m:'virtuelle 192.168.1.254'}]]},
 hs2:{n:[['r1',0,0,'r',['R1','192.168.1.1']],['r3',2,0,'r',['R3']],['sw',1,1,'s',['Switch']],['pc',1,2,'p',['PC du LAN','192.168.1.0/24']]],
  l:[['r1','sw'],['r3','sw',{a:'Gi0/1'}],['sw','pc',{m:'virtuelle 192.168.1.254'}]]},
 nat1:{n:[['pc',0,0,'p',['PC 192.168.1.10','PC 192.168.1.11']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']],['sv',3,0,'v',['198.51.100.1']]],
  l:[['pc','r1'],['r1','in',{a:'203.0.113.1'}],['in','sv']]},
 nat2:{n:[['pc',0,0,'p',['LAN','192.168.1.0/24']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']]],
  l:[['pc','r1',{b:'G0/0 .254'}],['r1','in',{a:'G0/1 203.0.113.1/30'}]]},
 pc1:{n:[['pc',0,0,'p',['PC-A1','en DHCP']],['sw',1,0,'s',['Switch']],['sv',2,0,'v',['Serveur DHCP','du réseau']]],l:[['pc','sw'],['sw','sv']]},
 pc2:{n:[['pc',0,0,'p',['PC-B2','192.168.5.23/24']],['sw',1,0,'s',['Switch']],['r',2,0,'r',['Routeur','192.168.5.254']],['o',3,0,'i',['Autres réseaux']]],l:[['pc','sw'],['sw','r'],['r','o']]},
 e1:{n:[['sw',0,0,'s',['SW']],['pc',1,0,'p',['PC du Commercial','VLAN 30']]],l:[['sw','pc',{a:'Fa0/5'}]]},
 e2:{n:[['r1',0,0,'r',['R1','G0/0.10 = 192.168.10.254/24']],['sw',1,0,'s',['Switch']],['pc',2,0,'p',['PC du VLAN 10','192.168.10.0/24']]],l:[['r1','sw',{a:'G0/0',k:'trunk'}],['sw','pc']]},
 e3:{n:[['r1',1,0,'r',['R1 (router-on-a-stick)']],['sw',1,1,'s',['SW']],['a',0,2,'p',['VLAN 10']],['b',1,2,'p',['VLAN 20']],['c',2,2,'p',['VLAN 30']]],l:[['sw','r1',{a:'Fa0/24'}],['sw','a'],['sw','b'],['sw','c']]},
 e4:{n:[['pc',0,0,'p',['LAN','192.168.1.0/24']],['r1',1,0,'r',['R1','OSPF zone 0']],['r2',2,0,'r',['Voisin OSPF']]],l:[['pc','r1'],['r1','r2',{m:'10.0.0.0/30'}]]},
 e5:{n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['R2']],['l2',2,0,'p',['LAN de R2','192.168.20.0/24']]],l:[['r1','r2',{a:'S0/0/0 .1',b:'S0/0/0 .2',m:'10.0.0.0/30',k:'ser'}],['r2','l2']]},
 e8:{n:[['pc',0,0,'p',['LAN','192.168.40.0/24']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']]],l:[['pc','r1',{b:'G0/0'}],['r1','in',{a:'G0/1'}]]},
 e9:{n:[['pc',0,0,'p',['LAN','192.168.40.0/24']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']]],l:[['pc','r1',{b:'G0/0'}],['r1','in',{a:'G0/1'}]]},
 e10:{n:[['pc',0,0,'p',['LAN','192.168.40.0/24']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']]],l:[['pc','r1',{b:'G0/0'}],['r1','in',{a:'G0/1'}]]},
 e11:{n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['R2']]],l:[['r1','r2',{a:'S0/0/0 10.0.0.1',b:'S0/0/0 10.0.0.2',m:'liaison /30',k:'ser'}]],w:230},
 e12:{n:[['r1',0,0,'r',['R1','172.18.10.252']],['r2',2,0,'r',['R2','172.18.10.253']],['sw',1,1,'s',['Switch']],['pc',1,2,'p',['PC du VLAN 10','passerelle 172.18.10.254']]],l:[['r1','sw',{a:'G0/0.10'}],['r2','sw'],['sw','pc']]},
 e13:{n:[['r1',0,0,'r',['R1']],['r2',2,0,'r',['R2']],['sw',1,1,'s',['Switch']],['pc',1,2,'p',['PC du LAN','passerelle 192.168.1.254']]],l:[['r1','sw'],['r2','sw'],['sw','pc']]},
 e14:{n:[['pc',0,0,'p',['PC d’administration','VLAN 10']],['sw',1,0,'s',['SW','interface vlan 10']],['r',2,0,'r',['Routeur','192.168.10.254']]],l:[['pc','sw'],['sw','r',{m:'192.168.10.0/24'}]]},
 e15:{n:[['pc',0,0,'p',['PC d’administration']],['r1',1,0,'r',['R1']]],l:[['pc','r1',{m:'Telnet par le réseau'}]]},
 e16:{n:[['r1',0,0,'r',['R1','EIGRP AS 1']],['r2',1,0,'r',['R2','EIGRP AS 1']]],l:[['r1','r2',{m:'10.0.0.0/30'}]]},
 e17:{n:[['r',1,0,'r',['Routeur']],['sw',1,1,'s',['SW']],['a',0,2,'p',['VLAN 10']],['b',1,2,'p',['VLAN 20']],['c',2,2,'p',['VLAN 30']]],l:[['sw','r',{a:'G0/1',k:'trunk'}],['sw','a'],['sw','b'],['sw','c']]},
 e18:{n:[['pc',0,0,'p',['PC du VLAN 20','192.168.20.5/24']],['sw',1,0,'s',['Switch']],['r',2,0,'r',['Routeur','VLAN 10 : .10.254','VLAN 20 : .20.254']]],l:[['pc','sw'],['sw','r',{k:'trunk'}]]},
 e19:{n:[['r1',0,0,'r',['R1','OSPF zone 0']],['r2',1,0,'r',['R2','OSPF zone 0']]],l:[['r1','r2',{m:'10.0.0.0/30'}]]},
 e20:{n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['R2']],['l2',2,0,'p',['LAN de R2','192.168.20.64/26']]],l:[['r1','r2',{b:'10.0.0.2'}],['r2','l2']]},
 e22:{n:[['r1',0,0,'r',['R1','G0/0.20 = 192.168.20.254/24']],['sw',1,0,'s',['Switch']],['pc',2,0,'p',['PC du VLAN 20','192.168.20.0/24']]],l:[['r1','sw',{a:'G0/0',k:'trunk'}],['sw','pc']]}
};
/* Blocs de config : schéma construit à partir de la consigne (réseaux en <code>) et des commandes attendues */
const nsIfN=s=>s.replace(/^g(?=\d)/,'G').replace(/^fa/,'Fa').replace(/^s(?=\d)/,'S').replace(/^vlan/,'VLAN ');
function nsMask(m){return m.split('.').reduce((a,o)=>a+((+o).toString(2).match(/1/g)||[]).length,0)}
function nsNet(ip,m){const a=ip.split('.').map(Number),b=m.split('.').map(Number);return a.map((x,i)=>x&b[i]).join('.')}
function blocSch(ex,tpl){const id=tpl.id;if(['rbase','vty'].includes(id))return'';
  const I={},R=[];let gw=null;const NET=[...(ex.need||'').matchAll(/<code>(\d+\.\d+\.\d+\.\d+)\/(\d+)<\/code>/g)].map(m=>[m[1],+m[2]]);
  ex.exp.forEach(e=>{const[k,v]=e.ctx.split(':'),c=String(e.cmd).replace(/=/g,'');let m;
    if(k==='if'){const o=I[v]||(I[v]={});if(m=c.match(/^ip address (\S+) (\S+)/)){o.ip=m[1];o.m=m[2]}if(/^clock rate/.test(c))o.dce=1;if(m=c.match(/^encapsulation dot1q (\d+)/i))o.v=m[1];
      if(m=c.match(/^ip nat (inside|outside)/))o.nat=m[1];if(m=c.match(/^standby \d+ ip (\S+)/))o.vip=m[1];if(m=c.match(/^switchport access vlan (\d+)/))o.acc=m[1];if(/^switchport mode trunk/.test(c))o.tr=1}
    if(k==='global'){if(m=c.match(/^ip route (\S+) (\S+) (\S+)/))R.push(m.slice(1));if(m=c.match(/^ip default-gateway (\S+)/))gw=m[1]}});
  const isSw=/^SW/i.test(ex.host),me=ex.host,n=[],l=[],slots=[[0,0],[2,0],[1,1],[2,1],[0,1]];let si=0;const slot=()=>slots[si++]||[3,si];
  n.push(['me',1,0,isSw?'s':'r',[me]]);
  if(isSw){Object.entries(I).forEach(([p,o],i)=>{const[c,r]=slot();if(p.startsWith('vlan')){n[0][4].push('VLAN 1 : '+o.ip+'/'+nsMask(o.m));return}
      if(o.tr){n.push(['x'+i,c,r,'r',['Routeur']]);l.push(['me','x'+i,{a:nsIfN(p),k:'trunk'}])}else{n.push(['x'+i,c,r,'p',['PC',o.acc?'VLAN '+o.acc:'']]);l.push(['me','x'+i,{a:nsIfN(p)}])}});
    if(gw){const[c,r]=slot();n.push(['gw',c,r,'r',['Routeur',gw]]);l.push(['me','gw'])}}
  else{const subs=Object.entries(I).filter(([p])=>p.includes('.'));
    if(subs.length){const ph=subs[0][0].split('.')[0];n.push(['sw',2,0,'s',['Switch']]);l.push(['me','sw',{a:nsIfN(ph),k:'trunk'}]);
      subs.forEach(([p,o],i)=>{n.push(['v'+i,1+i*2,1,'p',['VLAN '+o.v,o.ip?nsNet(o.ip,o.m)+'/'+nsMask(o.m):'']]);l.push(['sw','v'+i])})}
    Object.entries(I).filter(([p,o])=>!p.includes('.')&&!(subs.length&&p===subs[0][0].split('.')[0])).forEach(([p,o],i)=>{const[c,r]=slot(),idn='i'+i,cidr=o.m?nsMask(o.m):null;
      if(o.nat==='outside'){n.push([idn,c,r,'i',['Internet']]);l.push(['me',idn,{a:nsIfN(p),k:p.startsWith('s')?'ser':''}]);return}
      if(p.startsWith('s')||cidr===30){n.push([idn,c,r,'r',['Voisin']]);l.push(['me',idn,{a:nsIfN(p)+(o.ip?' '+o.ip:''),m:o.ip?nsNet(o.ip,o.m)+'/'+cidr:'',k:p.startsWith('s')?'ser':''}]);return}
      if(o.vip){n.push([idn,c,r,'p',['PC du LAN','passerelle '+o.vip]]);l.push(['me',idn,{a:nsIfN(p)+' '+o.ip}]);const[c2,r2]=slot();n.push(['ha',c2,r2,'r',['Autre routeur HSRP']]);l.push(['ha',idn]);return}
      const lan=o.ip?nsNet(o.ip,o.m)+'/'+cidr:(NET.find(x=>x[1]<30)||[]).join('/');n.push([idn,c,r,'p',['LAN',lan]]);l.push(['me',idn,{a:nsIfN(p)+(o.ip?' '+o.ip.split('.').slice(-1)[0].replace(/^/,'.'):'')}])});
    R.forEach(([net,m,nh],i)=>{const[c,r]=slot(),def=net==='0.0.0.0';n.push(['n'+i,c,r,'r',['Voisin',nh]]);l.push(['me','n'+i]);
      const nc=c+(c===0?0:1),nr=c===0?r+1:r;n.push(['d'+i,nc===c&&nr===r?c+1:nc,nr,def?'i':'p',[def?'Internet (route par défaut)':'LAN',def?'':net+'/'+nsMask(m)]]);l.push(['n'+i,'d'+i])});
    if(!Object.keys(I).length&&!R.length&&NET.length){NET.forEach(([a,c],i)=>{const[cc,r]=slot();if(c===30){n.push(['k'+i,cc,r,'r',['Voisin']]);l.push(['me','k'+i,{m:a+'/30'}])}else{n.push(['k'+i,cc,r,'p',['LAN',a+'/'+c]]);l.push(['me','k'+i])}})}}
  if(n.length<2)return'';
  /* décale tout si une colonne négative a été utilisée */
  const minC=Math.min(...n.map(x=>x[1]));if(minC<0)n.forEach(x=>x[1]-=minC);
  blocSch.last={n,l};return NSVG({n,l})}
const css3=document.createElement('style');css3.textContent=`
.ns-fig{margin:8px 0;border:1px solid var(--line);border-radius:10px;padding:8px 10px;overflow-x:auto;background:var(--surface)}.ns-fig figcaption{font-size:12.5px;color:var(--muted);margin-bottom:2px}svg.ns{display:block;margin:0 auto;color:var(--fg);font:12.5px var(--f-ui)}svg.ns text{fill:currentColor;paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round}.ns-leg{margin:2px 0 0;font-size:12px;color:var(--muted)}.ns-mob{display:none}.ns-ov{width:100%;max-width:100%!important;height:auto}.ns-lt{margin:10px 0 4px;font-size:13px;font-weight:600}.ns-ls{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.ns-ls li{border-top:1px solid var(--line);padding-top:6px}.ns-one{width:100%;max-width:400px!important;height:auto}@media(max-width:699px){.ns-m .ns-full{display:none}.ns-m .ns-mob{display:block}.ns-m .ns-sw{display:none}}.ns-bar{display:flex;justify-content:flex-end;margin-top:4px}.ns-zoom{font-size:14px;padding:6px 12px}.ns-zl{position:fixed;inset:0;z-index:2000;background:var(--bg);display:flex;flex-direction:column}.ns-zl[hidden]{display:none}.ns-zh{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line);flex-wrap:wrap}.ns-zh b{font-size:14px}.ns-zh span{display:flex;gap:6px}.ns-zh .btn{min-width:44px}.ns-zb{flex:1;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch;background:var(--surface)}.ns-zb svg{display:block;margin:0 auto;color:var(--fg);font:12.5px var(--f-ui)}.ns-zt{margin:0;padding:8px 12px;font-size:13px;color:var(--muted);border-top:1px solid var(--line)}body.ns-open{overflow:hidden}body.ns-open #runBar{display:none}@media(min-width:700px){.ns-sw{display:none}}
#atelier .ns-fig{margin:4px 0;border:1px solid var(--line);border-radius:10px;padding:8px 10px;overflow-x:auto}
#atelier .ns-fig figcaption{font-size:12.5px;color:var(--muted);margin-bottom:2px}
#atelier svg.ns{display:block;margin:0 auto;color:var(--fg);font:12.5px var(--f-ui)}@media(min-width:700px){#atelier .ns-sw{display:none}}#atelier svg.ns text{fill:currentColor;paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round}#atelier .ns-fig{background:var(--surface)}
#atelier .ns-leg{margin:2px 0 0;font-size:12px;color:var(--muted)}`;
document.head.appendChild(css3);

/* DHCP tapé dans un routeur (ip dhcp pool, ip helper-address) : pas vu en cours, Dimitri le fait dans la fenêtre d'un serveur (15/12/2026) → retiré des tirages */
{const rtrDhcp=x=>/ip dhcp|helper|dhcp-config|show ip dhcp|"dhcp"/.test(JSON.stringify(x));
 const drop=a=>{for(let i=a.length-1;i>=0;i--)if(rtrDhcp(a[i]))a.splice(i,1)};
 drop(T);drop(SH);drop(MQ);drop(ER);const mi=MODES.findIndex(m=>m[0]==='dhcp');if(mi>=0)MODES.splice(mi,1);}
window.ECF_DRILLS={_sch:SCH,_NSVG:NSVG,_blocSch:blocSch,modes:{blocs:'Blocs de config',show:'Lire un show',mode:'Dans quel mode ?',err:'Trouve l’erreur',calc:'Calcul rapide'},render(el,m){({blocs:renderBlocs,show:renderShow,mode:renderMode,err:renderErr,calc:renderCalc})[m](el)},_mk:mkCalc,_ER:ER,_check:check,_T:T,_sol:solution};
})();

/* Atelier ECF · « Vérifier ma réponse » : Dimitri colle ce qu'il a fait dans Packet Tracer
   (show running-config, commandes tapées, show vlan brief, show ip interface brief, show ip route,
   ipconfig, ping…) ou remplit son plan d'adressage ; l'appli dit ce qui est juste, ce qui est faux, pourquoi,
   et quoi taper. Réponses gardées dans « tssr-ecf-rep » (pas dans le transfert : les configurations collées sont longues). */
(()=>{
const KEY='tssr-ecf-rep';
let R={};try{R=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
if(!R.a)R.a={};if(!R.p)R.p={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(R))}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cap=s=>s.charAt(0)+s.slice(1).toLowerCase();

/* ---------- adresses IPv4 (nombres entiers, sans opérateurs binaires) ---------- */
const T32=4294967296;
const ipN=s=>{const m=/^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*$/.exec(String(s==null?'':s));if(!m)return null;const a=m.slice(1).map(Number);if(a.some(x=>x>255))return null;return a[0]*16777216+a[1]*65536+a[2]*256+a[3]};
const ipS=n=>[Math.floor(n/16777216)%256,Math.floor(n/65536)%256,Math.floor(n/256)%256,n%256].join('.');
const pm=p=>p<=0?0:T32-2**(32-p);
const mp=m=>{if(m==null)return null;for(let p=0;p<=32;p++)if(pm(p)===m)return p;return null};
const wp=w=>w==null?null:mp(T32-1-w);
const pMask=s=>{s=String(s==null?'':s).trim();const m=/^\/?\s*(\d{1,2})$/.exec(s);if(m)return +m[1]<=32?+m[1]:null;return mp(ipN(s))};
const netOf=(ip,p)=>ip-ip%2**(32-p);
const bcOf=(n,p)=>n+2**(32-p)-1;
const inS=(ip,S)=>ip!=null&&!!S&&netOf(ip,S.p)===S.net;
const hostOk=(ip,S)=>inS(ip,S)&&ip!==S.net&&ip!==bcOf(S.net,S.p);
const cidr=S=>ipS(S.net)+'/'+S.p, mS=p=>ipS(pm(p)), wS=p=>ipS(T32-1-pm(p));
const overlap=(a,b)=>{const p=Math.min(a.p,b.p);return netOf(a.net,p)===netOf(b.net,p)};
const HALF=2147483648;

/* ---------- plans par défaut (ceux des exemples corrigés) ---------- */
const ip=ipN;
const P1D={v:[[10,'ADMINISTRATION'],[20,'PRODUCTION'],[30,'COMMERCIAL']].map(([id,nom])=>({id,nom,net:ip(`172.18.${id}.0`),p:24,gw:ip(`172.18.${id}.254`),pc:[ip(`172.18.${id}.1`),ip(`172.18.${id}.2`)]}))};
const P2D={L:{S:{net:ip('192.168.40.0'),p:25,gw:ip('192.168.40.126')},E:{net:ip('192.168.40.128'),p:26,gw:ip('192.168.40.190')},A:{net:ip('192.168.40.192'),p:27,gw:ip('192.168.40.222')}},
 K:{SE:{net:ip('192.168.40.224'),p:30,s:ip('192.168.40.225'),o:ip('192.168.40.226')},SA:{net:ip('192.168.40.228'),p:30,s:ip('192.168.40.229'),o:ip('192.168.40.230')}},dns:ip('192.168.40.10')};
const plan=sid=>sid==='s1'?(R.p.s1||P1D):(R.p.s2||P2D);
const PORTS={10:['fa0/1','fa0/2'],20:['fa0/11','fa0/12'],30:['fa0/21','fa0/22']};
const PCN={10:'PC-ADM',20:'PC-PROD',30:'PC-COM'};
const SITE={S:'Siège',E:'Entrepôt',A:'Agence'};
const POOLN={S:'SIEGE',E:'ENTREPOT',A:'AGENCE'};

/* ---------- lecture d'un texte collé : configuration, sorties show, PC ---------- */
const P=(u,w,min)=>{if(!u)return false;min=min||2;return u.length>=Math.min(min,w.length)&&w.startsWith(u)};
const IFK={f:'fa',g:'g',s:'s',l:'lo',v:'vlan',e:'e'};
function canonIf(x){x=String(x||'').toLowerCase().replace(/\s+/g,'');const m=/^(fastethernet|fastether|fast|fa|f|gigabitethernet|gigabit|gig|gi|g|serial|ser|se|s|loopback|loop|lo|vlan|vl|ethernet|eth|e)(\d+(?:\/\d+)*(?:\.\d+)?)$/.exec(x);return m?IFK[m[1][0]]+m[2]:null}
const IFN={fa:'Fa',g:'G',s:'S',lo:'Loopback',vlan:'Vlan',e:'E'};
const fIf=c=>{const m=/^(fa|g|s|lo|vlan|e)(.*)$/.exec(c||'');return m?IFN[m[1]]+m[2]:c};
function expandRange(x){const out=[];String(x).toLowerCase().replace(/\s+/g,'').split(',').forEach(p=>{const m=/^([a-z]+)(\d+\/(?:\d+\/)?)(\d+)(?:-(?:[a-z]+\d+\/(?:\d+\/)?)?(\d+))?$/.exec(p);if(!m)return;const a=+m[3],b=m[4]!=null?+m[4]:a;for(let i=a;i<=b&&i-a<48;i++){const c=canonIf(m[1]+m[2]+i);if(c)out.push(c)}});return out}
const ports=x=>String(x).split(/[,\s]+/).map(canonIf).filter(Boolean);
function isGlobal(t){const f=t[0];
 if([['hostname',3],['enable',2],['service',3],['banner',3],['copy',2],['write',3],['access-list',3],['username',3],['version',4],['spanning-tree',4]].some(([w,n])=>P(f,w,n)))return true;
 const u=f==='no'?t.slice(1):t,g=u[0]||'';
 if(f==='no'&&(P(g,'router',3)||P(g,'vlan',2)&&/^\d/.test(u[1]||'')||P(g,'interface',3)||P(g,'access-list',3)||P(g,'service',3)||P(g,'banner',3)||P(g,'hostname',3)))return true;
 if(g==='ip'){const h=u[1]||'';
  if(P(h,'route',3)||P(h,'domain-lookup',3)||P(h,'domain',3)||P(h,'default-gateway',3)||P(h,'name-server',3)||P(h,'routing',4)||P(h,'cef',3)||P(h,'ssh',3)||P(h,'http',3)||P(h,'dhcp',2))return true;
  if(P(h,'nat',2)&&u[3]&&P(u[3],'source',2))return true}
 return false}
const IP='\\d{1,3}(?:\\.\\d{1,3}){3}';
const RE={
 vb:/^(\d{1,4})\s+(\S+)\s+(active|act\/unsup|act\/lshut|suspended|sus\/lshut)\b\s*(.*)$/i,
 vbc:/^(?:(?:fa|gi|gig|po|eth?)\d[\d\/]*\s*,?\s*)+$/i,
 ib:new RegExp('^(\\S+)\\s+('+IP+'|unassigned)\\s+(?:YES|NO)\\s+\\S+\\s+(administratively down|up|down)\\s+(up|down)\\s*$','i'),
 rt:new RegExp('^(C|L|S\\*?|R\\*?|O(?:\\s?\\*?(?:IA|E1|E2))?\\*?|D\\*?(?:\\s?EX)?)\\s+('+IP+')(?:\\/(\\d{1,2}))?\\s+(?:\\[(\\d+)\\/(\\d+)\\]\\s+via\\s+('+IP+')(?:,.*?,\\s*(\\S+))?|is directly connected,?\\s*(\\S+)?)'),
 man:new RegExp('^('+IP+')\\s*[ /]\\s*('+IP+'|\\/?\\d{1,2})\\s*[ /]\\s*(?:passerelle\\s*:?\\s*|gw\\s*:?\\s*)?('+IP+')$','i'),
 sb:/^(gi|fa|se|g|f|s)\S*\s+(\d+)\s+(\d+)\s+(P\s+)?(active|standby|speak|init|listen)\b/i,
 eig:new RegExp('^\\d+\\s+('+IP+')\\s+(?:se|gi|fa|g|s)\\S*','i')
};
function parse(text){
 const C={host:null,ph:null,g:[],ifs:{},rtr:{},ln:{},pool:{},vl:{},vb:null,ib:{},rt:[],pc:[],ping:[],nat:[],ctl:{},sb:[],eig:[],full:0,saved:false,run:false,banner:false,cfg:false};
 const lines=String(text||'').replace(/\r/g,'').replace(/\s*--More--\s*/g,' ').split('\n');
 let ctx=null,ban=null,pc=null,pg=null,vbLast=null,ctl=null,wait=null;
 const ifo=c=>C.ifs[c]||(C.ifs[c]={l:[]});
 for(let k=0;k<lines.length;k++){
  const raw=lines[k];
  if(ban){if(raw.includes(ban))ban=null;continue}
  let s=raw.trim();if(!s)continue;
  let ind=/^[ \t]/.test(raw),m;
  if(s==='!'){ctx=null;C.run=true;continue}
  if((m=/^[A-Za-z]:\\>\s*(.*)$/.exec(s))){s=m[1];ind=false;if(!s)continue}
  else if((m=/^([A-Za-z][\w.\-]*)(?:\((?:config[\w\-]*)\))?[#>]\s*(.*)$/.exec(s))){C.ph=m[1];s=m[2];ind=false;if(!s)continue}
  /* sorties des commandes (switch, routeur, PC) */
  if(/^(Current configuration|Building configuration)/i.test(s)){C.run=true;continue}
  if(/^\[OK\]/.test(s)||/^Destination filename/i.test(s)||/^Using \d+ (?:out of \d+ )?bytes/i.test(s)){C.saved=true;continue}
  if(vbLast&&ind&&RE.vbc.test(s)){vbLast.ports.push(...ports(s));continue}
  vbLast=null;
  if((m=RE.vb.exec(s))){C.vb=C.vb||{};vbLast=C.vb[+m[1]]={name:m[2],ports:ports(m[4]||'')};continue}
  if((m=RE.ib.exec(s))){const c=canonIf(m[1]);if(c)C.ib[c]={ip:ipN(m[2]),st:m[3].toLowerCase(),pr:m[4].toLowerCase()};continue}
  if((m=RE.rt.exec(s))){C.rt.push({code:m[1].replace(/\s/g,''),net:ipN(m[2]),p:m[3]!=null?+m[3]:null,via:m[6]?ipN(m[6]):null,ifc:canonIf(m[7]||m[8]||'')});continue}
  if((m=/^Interface (Serial\S+)/.exec(s))&&/Hardware is/i.test(lines[k+1]||'')){ctl=canonIf(m[1]);continue}
  if(ctl&&(m=/^(DCE|DTE) V\.35/i.exec(s))){C.ctl[ctl]={t:m[1].toUpperCase(),clk:/clock rate \d+/i.test(s)};continue}
  if(/^\S+ Connection:/.test(s)){pc=null;wait=null;continue}
  if((m=/^(?:Autoconfiguration )?(?:IPv4 Address|IP Address|IP-Address|Adresse IPv4)[\s.]*:\s*(\S*)/i.exec(s))){pc={ip:ipN(m[1].replace(/\(.*$/,'')),mask:null,gw:null,dns:null};C.pc.push(pc);wait=null;continue}
  if(pc&&(m=/^(?:Subnet Mask|Masque de sous-r[ée]seau)[\s.]*:\s*(\S*)/i.exec(s))){pc.mask=ipN(m[1]);continue}
  if(pc&&(m=/^(?:Default Gateway|Passerelle par d[ée]faut)[\s.]*:\s*(\S*)/i.exec(s))){const v=ipN(m[1]);if(v!=null)pc.gw=v;else wait='gw';continue}
  if(pc&&(m=/^(?:DNS Servers?|Serveurs? DNS)[\s.]*:\s*(\S*)/i.exec(s))){const v=ipN(m[1]);if(v!=null)pc.dns=v;else wait='dns';continue}
  if(wait&&pc&&ipN(s)!=null){pc[wait]=ipN(s);wait=null;continue}
  wait=null;
  if((m=RE.man.exec(s))){const p=pMask(m[2]);pc={ip:ipN(m[1]),mask:p!=null?pm(p):null,gw:ipN(m[3]),dns:null,man:true};C.pc.push(pc);continue}
  if((m=/^(?:Pinging|Envoi d.une requ[êe]te .Ping.)\s+(\S+)/i.exec(s))){pg={dst:ipN(m[1]),ok:0,ko:0,src:pc?pc.ip:null};C.ping.push(pg);continue}
  if((m=/^Sending \d+, \d+-byte ICMP Echos to (\S+?),/i.exec(s))){pg={dst:ipN(m[1]),ok:0,ko:0,src:null,rt:true};C.ping.push(pg);continue}
  if(pg&&/^(?:Reply from|R[ée]ponse de)/i.test(s)){if(/unreachable|expired/i.test(s))pg.ko++;else pg.ok++;continue}
  if(pg&&/^(Request timed out|Destination host unreachable|D[ée]lai d.attente|Impossible de joindre)/i.test(s)){pg.ko++;continue}
  if(pg&&(m=/^Success rate is (\d+) percent/i.exec(s))){const r=+m[1];pg.ok=r>0?1:0;pg.ko=r<100?1:0;continue}
  if(/^(Packets:|Paquets\s*:|Statistiques Ping|Configuration IP de Windows|Carte Ethernet|Adresse physique|DHCP activ|Serveur DHCP|Ping statistics|Approximate round trip|Minimum =|Type escape sequence)/i.test(s)||/^[!.U]{2,}$/.test(s))continue;
  if(/^(icmp|tcp|udp|---)\s+\d/i.test(s)){C.nat.push((s.match(new RegExp(IP,'g'))||[]).map(ipN));continue}
  if(/\bFULL\//.test(s)){C.full++;continue}
  if((m=RE.sb.exec(s))){C.sb.push({grp:+m[2],pri:+m[3],pre:!!m[4],st:m[5].toLowerCase()});continue}
  if((m=RE.eig.exec(s))){C.eig.push(ipN(m[1]));continue}
  /* commandes */
  let t=s.split(/\s+/),tl=t.map(x=>x.toLowerCase());const f=tl[0];
  if(f==='do'){if(/^(wr|write|copy)/.test(tl[1]||''))C.saved=true;continue}
  if(tl.length>1&&(f==='sh'||P(f,'show',3))||P(f,'ping',4)||P(f,'ipconfig',4)||P(f,'tracert',4)||P(f,'terminal',3)||(tl.length===1&&(P(f,'enable',2)||P(f,'disable',4)||P(f,'configure',4)))||(P(f,'configure',4)&&tl.length===2))continue;
  if(f==='end'||P(f,'exit',3)){ctx=null;continue}
  const L={t:tl,r:t};
  if(P(f,'interface',3)&&tl[1]){C.cfg=true;if(P(tl[1],'range',2)){const a=expandRange(t.slice(2).join(''));a.forEach(ifo);ctx={k:'if',a}}else{const c=canonIf(t.slice(1).join(''));if(c){ifo(c);ctx={k:'if',a:[c]}}else ctx=null}continue}
  if(P(f,'router',3)&&tl[1]){C.cfg=true;const p=P(tl[1],'rip',2)?'rip':P(tl[1],'ospf',2)?'ospf':P(tl[1],'eigrp',2)?'eigrp':tl[1];const key=p==='rip'?'rip':p+' '+(tl[2]||'');C.rtr[key]=C.rtr[key]||[];ctx={k:'rtr',key};continue}
  if(P(f,'line',2)&&tl[1]&&/^(c|v|a)/.test(tl[1])){C.cfg=true;const key=tl[1][0]==='c'?'con':tl[1][0]==='v'?'vty':'aux';C.ln[key]=C.ln[key]||[];ctx={k:'ln',key};continue}
  if(f==='ip'&&P(tl[1],'dhcp',2)&&P(tl[2],'pool',2)&&t[3]){C.cfg=true;const key=t[3].toUpperCase();C.pool[key]=C.pool[key]||{name:t[3],l:[]};ctx={k:'pool',key};continue}
  if(P(f,'vlan',2)&&tl.length===2&&/^\d+$/.test(tl[1])){C.cfg=true;const id=+tl[1];C.vl[id]=C.vl[id]||{name:null};ctx={k:'vlan',id};continue}
  if(P(f,'banner',3)){C.cfg=true;C.banner=true;const w=tl[1]||'',i=s.toLowerCase().indexOf(w);const rest=s.slice(i+w.length).trim();const d=rest.startsWith('^C')?'^C':rest[0];if(d&&rest.slice(d.length).indexOf(d)<0)ban=d;ctx=null;continue}
  if(P(f,'hostname',3)){C.cfg=true;C.host=t[1]||null;ctx=null;continue}
  if(P(f,'copy',2)&&tl[1]&&P(tl[1],'running-config',3)||f==='wr'||P(f,'write',3)){C.saved=true;continue}
  if(!/^[a-z]/.test(f))continue;
  if(ctx&&(ind||!isGlobal(tl)||(ctx.k==='rtr'&&P(f,'version',3)&&/^[12]$/.test(tl[1]||'')))){C.cfg=true;
   if(ctx.k==='if')ctx.a.forEach(c=>C.ifs[c].l.push(L));
   else if(ctx.k==='rtr')C.rtr[ctx.key].push(L);
   else if(ctx.k==='ln')C.ln[ctx.key].push(L);
   else if(ctx.k==='pool')C.pool[ctx.key].l.push(L);
   else if(ctx.k==='vlan'&&P(f,'name',2))C.vl[ctx.id].name=t[1]||null;
   continue}
  ctx=null;
  if(isGlobal(tl)){C.cfg=true;C.g.push(L)}
 }
 C.host=C.host||C.ph;
 return C}

/* ---------- accès à la configuration lue ---------- */
const mt=(t,pat)=>{const e=pat.split(' ');return t.length>=e.length&&e.every((w,i)=>w==='*'||(/^[\d.]+$/.test(w)?t[i]===w:P(t[i],w)))};
const fnd=(ls,pat)=>(ls||[]).filter(L=>mt(L.t,pat));
const last=(ls,pat)=>{const a=fnd(ls,pat);return a[a.length-1]||null};
const IFL=(C,c)=>C.ifs[c]?C.ifs[c].l:[];
function ifAddr(C,c){const L=IFL(C,c).filter(L=>L.t[0]==='ip'&&mt(L.t,'ip address')&&ipN(L.t[2])!=null).pop();if(L)return{ip:ipN(L.t[2]),p:pMask(L.t[3])};const b=C.ib[c];if(b&&b.ip!=null)return{ip:b.ip,p:null};return null}
function ifState(C,c,sw){const b=C.ib[c];if(b)return b.st==='up'&&b.pr==='up'?'up':b.st.startsWith('adm')?'shut':'down';
 let st=null;IFL(C,c).forEach(L=>{if(L.t.length===1&&P(L.t[0],'shutdown',2))st='shut';else if(L.t[0]==='no'&&L.t.length===2&&P(L.t[1],'shutdown',2))st='up'});
 if(st)return st;if(sw||(C.ifs[c]&&C.run))return 'up';return null}
function routesOf(C){let a=[];C.g.forEach(L=>{const no=L.t[0]==='no',t=no?L.t.slice(1):L.t;if(t[0]!=='ip'||!mt(t,'ip route'))return;const n=ipN(t[2]),m=ipN(t[3]);
  if(no){a=a.filter(x=>!(x.net===n&&x.mask===m));return}
  const nh=ipN(t[4]);a.push({net:n,mask:m,p:mp(m),nh,ifc:nh==null?(canonIf(t[4]||'')||canonIf((t[4]||'')+(t[5]||''))):null,raw:L.r.join(' ')})});
 C.rt.filter(x=>/^S/.test(x.code)).forEach(x=>{if(!a.some(y=>y.net===x.net&&y.p===x.p))a.push({net:x.net,mask:x.p!=null?pm(x.p):null,p:x.p,nh:x.via,ifc:x.ifc,raw:'S '+ipS(x.net)+'/'+x.p})});
 return a}

/* ---------- résultats : ✓ juste, ✗ faux, ? à compléter ---------- */
const OK=(t,w)=>({s:1,t,w:w||''}), KO=(t,w,fix)=>({s:0,t,w,fix}), NC=(t,w,req)=>({s:2,t,w,req:!!req});
const H_CFG='Packet Tracer : clic sur l’équipement › onglet <b>CLI<\/b> › en mode privilégié (#), tape <code>show running-config<\/code> (Espace pour passer les « --More-- »). Sélectionne le texte, copie (Ctrl+C), colle ici. Les commandes que tu as tapées marchent aussi.';
const H_PC='PC › Desktop › <b>Command Prompt<\/b> : tape <code>ipconfig<\/code> puis tes <code>ping<\/code>, copie le texte et colle-le ici (plusieurs PC à la suite, c’est possible). Sans copier-coller : une ligne par PC, <code>IP / masque / passerelle<\/code>.';
const needC=C=>C.cfg?null:[NC('Configuration introuvable','Je ne reconnais aucune commande de configuration. Colle la sortie complète de show running-config, ou les commandes que tu as tapées.',true)];
function cHost(C,want){const h=C.host;
 if(!h)return KO(`Nom d’hôte ${want}`,'Je ne trouve ni la commande hostname ni l’invite avec le nom.',`hostname ${want}`);
 if(h===want)return OK(`Nom d’hôte ${want}`);
 if(h.toLowerCase()===want.toLowerCase())return KO(`Nom d’hôte « ${h} »`,`Presque : écris exactement « ${want} » (majuscules comprises), comme dans la consigne.`,`hostname ${want}`);
 return KO(`Nom d’hôte « ${h} » au lieu de « ${want} »`,'Le jury lit le nom dans l’invite : il doit être celui de la consigne. (As-tu collé la configuration du bon équipement ?)',`hostname ${want}`)}
const saveItem=C=>C.saved?OK('Configuration sauvegardée'):NC('Sauvegarde','La sauvegarde ne se voit pas dans show running-config. Tape copy running-config startup-config ; pour la prouver, colle aussi show startup-config.');
function cBase(C,host,o){o=o||{};const it=[cHost(C,host)];
 const sec=last(C.g,'enable secret'),pw=last(C.g,'enable password');
 if(sec){const v=sec.r[2]||'';if(/^[4589]$/.test(v)&&sec.r[3])it.push(OK('enable secret','Haché dans la configuration (on ne lit plus « class ») : c’est normal.'));else if(v==='class')it.push(OK('enable secret class'));else it.push(KO(`enable secret « ${v} »`,'Le mot de passe demandé est « class ».','enable secret class'))}
 else if(pw)it.push(KO('enable password au lieu de enable secret','enable password n’est pas haché : la consigne demande un mot de passe chiffré, donc enable secret.','enable secret class'));
 else it.push(KO('Mot de passe du mode privilégié','Je ne trouve pas enable secret.','enable secret class'));
 const con=C.ln.con;
 if(!con)it.push(KO('Mot de passe console','Je ne trouve pas la section line console 0.','line console 0 · password cisco · login'));
 else{const p=last(con,'password');
  if(!p)it.push(KO('Mot de passe console','Dans line console 0, il manque password.','password cisco'));
  else if(p.r[1]==='7'&&p.r[2])it.push(OK('Mot de passe console','Chiffré (type 7) grâce à service password-encryption.'));
  else if(p.r[1]==='cisco')it.push(OK('Mot de passe console cisco'));
  else it.push(KO(`Mot de passe console « ${p.r[1]||''} »`,'La consigne demande « cisco ».','password cisco'));
  if(con.some(L=>L.t.length===1&&P(L.t[0],'login',3)))it.push(OK('login sur la console'));
  else if(fnd(con,'login local').length)it.push(KO('login local au lieu de login','login local demande un compte (username) au lieu du mot de passe de la ligne. Ici : login seul.','login'));
  else it.push(KO('login sur la console','Sans login, le mot de passe n’est jamais demandé à la connexion.','login'))}
 it.push(fnd(C.g,'no ip domain-lookup').length?OK('no ip domain-lookup'):KO('Pas de recherche DNS','Il manque no ip domain-lookup : chaque faute de frappe bloque la console quelques secondes (« Translating… »).','no ip domain-lookup'));
 it.push(fnd(C.g,'service password-encryption').length?OK('service password-encryption'):KO('Mots de passe chiffrés','Il manque service password-encryption : le mot de passe console reste lisible dans la configuration.','service password-encryption'));
 if(o.banner)it.push(C.banner?OK('Bannière (bonus)'):NC('Bannière (bonus)','Pas de banner motd : pas grave, c’est un bonus.'));
 it.push(saveItem(C));return it}

/* ---------- séance 1 : VLAN, PC, router-on-a-stick, HSRP ---------- */
function cVlans(C,pl){return pl.v.map(v=>{const nom=(P1D.v.find(x=>x.id===v.id)||v).nom;const src=C.vb&&C.vb[v.id]?C.vb[v.id]:C.vl[v.id];
 if(!src){if(!C.vb)return NC(`VLAN ${v.id} ${nom}`,'Sur un switch 2960, les VLAN n’apparaissent pas dans show running-config (ils sont rangés à part, dans vlan.dat) : colle aussi la sortie de show vlan brief.',true);
  return KO(`VLAN ${v.id} ${nom}`,'Ce VLAN n’existe pas sur le switch.',`vlan ${v.id} · name ${nom}`)}
 if(!src.name||/^VLAN0*\d+$/i.test(src.name))return KO(`VLAN ${v.id} sans nom`,`Il a le nom par défaut : donne-lui le nom ${nom}.`,`vlan ${v.id} · name ${nom}`);
 if(src.name.toUpperCase()!==nom)return KO(`VLAN ${v.id} nommé « ${src.name} »`,`La consigne demande le nom ${nom}.`,`vlan ${v.id} · name ${nom}`);
 return OK(`VLAN ${v.id} ${nom}`)})}
function portVlan(C,c){if(C.vb){for(const id in C.vb)if(C.vb[id].ports.includes(c))return{v:+id};return{v:null}}
 const a=last(IFL(C,c),'switchport access vlan');if(a)return{v:+a.t[3]};if(C.ifs[c]||C.run)return{v:1};return null}
function cPorts(C,pl,only){const it=[];for(const v of pl.v)for(const c of PORTS[v.id]){if(only&&c!==only)continue;const lab=`${fIf(c)} → VLAN ${v.id}`,pv=portVlan(C,c),fix=`interface ${c} · switchport mode access · switchport access vlan ${v.id}`;
 const mode=last(IFL(C,c),'switchport mode'),trunk=mode&&P(mode.t[2],'trunk',1);
 if(!pv){it.push(NC(lab,'Je ne vois pas ce port : colle show vlan brief (ou show running-config du switch).',true));continue}
 if(trunk){it.push(KO(lab,'Ce port est en mode trunk : un PC se branche sur un port access.',fix));continue}
 if(pv.v===v.id){if(C.ifs[c]&&C.ifs[c].l.length&&!mode)it.push(KO(lab+' : mode access manquant','Le port est dans le bon VLAN, mais sans switchport mode access il reste en mode « dynamique » et pourrait devenir un trunk.',`interface ${c} · switchport mode access`));else it.push(OK(lab));continue}
 if(pv.v==null)it.push(KO(lab,'Ce port n’apparaît dans aucun VLAN de show vlan brief (trunk ou éteint ?).',fix));
 else if(pv.v===1)it.push(KO(lab,'Le port est encore dans le VLAN 1 (default) : il n’a pas été affecté.',fix));
 else it.push(KO(`${fIf(c)} est dans le VLAN ${pv.v}`,`Il doit être dans le VLAN ${v.id} : son PC se retrouve coupé de son service.`,`interface ${c} · switchport access vlan ${v.id}`))}
 return it}
const vlanOf=(pl,x)=>pl.v.find(v=>inS(x,v));
function cPCs(C,pl,want){const it=[];const pcs=C.pc.filter(p=>p.ip);
 if(!pcs.length)return[NC('Configuration IP des PC','Je ne trouve aucune adresse : colle la sortie de ipconfig (ou une ligne « IP / masque / passerelle » par PC).',true)];
 const seen={};
 pcs.forEach(p=>{const lab=`PC ${ipS(p.ip)}`;
  if(ipS(p.ip).startsWith('169.254.')){it.push(KO(lab,'Adresse automatique 169.254.x.x (APIPA) : le PC n’a pas d’IP fixe (ou aucune réponse DHCP). IP Configuration › Static, puis saisis l’adresse.'));return}
  const v=vlanOf(pl,p.ip);if(!v){it.push(KO(lab,'Cette adresse n’est dans aucun réseau de ton plan d’adressage.'));return}
  const sub=[];
  if(seen[p.ip])sub.push('adresse déjà utilisée par un autre PC (conflit)');seen[p.ip]=1;
  if(p.ip===v.net||p.ip===bcOf(v.net,v.p))sub.push('adresse réseau ou broadcast : interdite pour un équipement');
  if(p.ip===v.gw)sub.push('c’est l’adresse de la passerelle (le routeur)');
  if(p.mask==null)sub.push('masque non trouvé');else if(mp(p.mask)!==v.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(v.p)}`);
  if(p.gw==null)sub.push(`pas de passerelle (attendu ${ipS(v.gw)})`);else if(p.gw!==v.gw)sub.push(`passerelle ${ipS(p.gw)} au lieu de ${ipS(v.gw)}${inS(p.gw,v)?'':' : elle n’est même pas dans le réseau du PC'}`);
  it.push(sub.length?KO(`${lab} (VLAN ${v.id})`,sub.join(' ; ')+'.','Desktop › IP Configuration › Static'):OK(`${lab} · VLAN ${v.id} · masque et passerelle justes`))});
 if(want&&pcs.length<want)it.push(NC(`${pcs.length} PC vérifié${pcs.length>1?'s':''} sur ${want}`,'Colle aussi ipconfig des autres PC pour tout vérifier.'));
 return it}
function cPings(C,pl,mode){const it=[];C.ping.filter(g=>g.dst!=null).forEach(g=>{const vd=vlanOf(pl,g.dst),vs=g.src!=null?vlanOf(pl,g.src):null,good=g.ok>0;
 const lab=`ping ${ipS(g.dst)}${g.src!=null?' depuis '+ipS(g.src):''}`,same=vd&&vs?vd===vs:null;
 if(mode==='pc'&&same===false){it.push(good?OK(lab+' : réponse','Entre deux VLAN, ça répond déjà : ton routeur est donc déjà configuré.'):OK(lab+' : échec attendu','Entre deux VLAN, rien ne passe tant que le routeur n’est pas configuré : c’est normal ici.'));return}
 if(good){it.push(OK(lab+' : réponse'));return}
 it.push(KO(lab+' : pas de réponse',same===true?'Même VLAN : vérifie le VLAN des deux ports sur le switch, puis l’adresse et le masque des deux PC.':mode==='pc'?'Si les deux PC sont dans le même VLAN, ce ping doit répondre. Colle aussi ipconfig du PC qui envoie, juste avant ses pings, pour que je sache d’où il part.':'Entre VLAN : vérifie la passerelle du PC, le trunk du switch (G0/1) et les sous-interfaces du routeur. Le 1er paquet peut se perdre (résolution ARP) : relance le ping.'))});
 return it}
function g00(C){const st=ifState(C,'g0/0');const it=[];
 if(st==='up')it.push(OK('G0/0 active (up)'));
 else if(st==='down')it.push(KO('G0/0 : up / down','Allumée, mais rien au bout : vérifie le câble vers le switch (G0/1).'));
 else it.push(KO('G0/0 éteinte',st==='shut'?'Elle est en shutdown (administratively down).':'Je ne vois pas no shutdown : les interfaces d’un routeur sont éteintes par défaut.','interface g0/0 · no shutdown'));
 return it}
function subFor(C,id){const cand=Object.keys(C.ifs).concat(Object.keys(C.ib)).filter(c=>/^g0\/0\.\d+$/.test(c));const c=cand.find(c=>{const e=last(IFL(C,c),'encapsulation dot1q');return e&&+e.t[2]===id});return c||(C.ifs['g0/0.'+id]||C.ib['g0/0.'+id]?'g0/0.'+id:null)}
function cSub(C,v){const c=subFor(C,v.id),fix=`interface g0/0.${v.id} · encapsulation dot1Q ${v.id} · ip address ${ipS(v.gw)} ${mS(v.p)}`;
 if(!c)return[KO(`Sous-interface du VLAN ${v.id}`,`Je ne trouve pas G0/0.${v.id}.`,fix)];
 const it=[],e=last(IFL(C,c),'encapsulation dot1q');
 if(C.ifs[c]){if(!e)it.push(KO(`${fIf(c)} : encapsulation`,`Il manque encapsulation dot1Q ${v.id} : sans elle, la sous-interface ne sait pas quel VLAN elle traite (et IOS refuse son adresse IP).`,`encapsulation dot1Q ${v.id}`));
  else if(+e.t[2]!==v.id)it.push(KO(`${fIf(c)} : dot1Q ${e.t[2]}`,`Le numéro après dot1Q doit être celui du VLAN (${v.id}) : c’est l’étiquette des trames de ce VLAN sur le trunk.`,`encapsulation dot1Q ${v.id}`));
  else it.push(OK(`${fIf(c)} : encapsulation dot1Q ${v.id}`))}
 const a=ifAddr(C,c);
 if(!a)it.push(KO(`${fIf(c)} : adresse IP`,`Il manque l’adresse de passerelle du VLAN ${v.id}.`,`ip address ${ipS(v.gw)} ${mS(v.p)}`));
 else if(a.ip!==v.gw)it.push(KO(`${fIf(c)} : ${ipS(a.ip)}`,`Elle doit être la passerelle des PC du VLAN ${v.id} : ${ipS(v.gw)}${inS(a.ip,v)?'':' (cette adresse n’est même pas dans le réseau du VLAN)'}.`,`ip address ${ipS(v.gw)} ${mS(v.p)}`));
 else if(a.p!=null&&a.p!==v.p)it.push(KO(`${fIf(c)} : masque ${mS(a.p)}`,`Il doit être ${mS(v.p)}, le même que celui des PC du VLAN.`,`ip address ${ipS(v.gw)} ${mS(v.p)}`));
 else it.push(OK(`${fIf(c)} : ${ipS(v.gw)}${a.p!=null?' '+mS(a.p):''}`));
 const b=C.ib[c];if(b&&!(b.st==='up'&&b.pr==='up'))it.push(KO(`${fIf(c)} : ${b.st} / ${b.pr}`,'La sous-interface suit l’état de G0/0 : allume G0/0 (no shutdown) et vérifie le trunk côté switch.'));
 return it}
function cTrunk(C){const mode=last(IFL(C,'g0/1'),'switchport mode');
 if(mode&&P(mode.t[2],'trunk',1))return OK('G0/1 en mode trunk');
 if(C.vb){for(const id in C.vb)if(C.vb[id].ports.includes('g0/1'))return KO(`G0/1 en access (VLAN ${id})`,'Un port access ne transporte qu’un seul VLAN : le lien vers le routeur doit être un trunk.','interface g0/1 · switchport mode trunk');
  if(!C.cfg)return OK('G0/1 absent de show vlan brief : c’est bien un trunk')}
 return KO('G0/1 en mode trunk','Je ne vois pas switchport mode trunk sur G0/1 : le lien vers le routeur doit transporter les trois VLAN.','interface g0/1 · switchport mode trunk')}
function stby(C,c){const o={};IFL(C,c).forEach(L=>{if(!P(L.t[0],'standby',4))return;const num=/^\d+$/.test(L.t[1]||''),g=num?+L.t[1]:0,k=num?2:1,x=o[g]||(o[g]={}),w=L.t[k];
 if(P(w,'ip',2))x.ip=ipN(L.t[k+1]);else if(P(w,'priority',2))x.pri=+L.t[k+1];else if(P(w,'preempt',2))x.pre=true});return o}
function cHsrp(CV,CS,v,G,rsIf,tag){const it=[],virt=v.gw,r2=ipS(netOf(v.gw,v.p)+252),r3=ipS(netOf(v.gw,v.p)+253);let rvIp=null,rvPri=null;
 if(CV&&CV.cfg){const c=subFor(CV,v.id);
  if(!c)it.push(KO(`R-VASSEUR : sous-interface du VLAN ${v.id}`,`Je ne trouve pas G0/0.${v.id}.`));
  else{const a=ifAddr(CV,c),sb=stby(CV,c),x=sb[G];
   if(!a)it.push(KO(`R-VASSEUR ${fIf(c)} : adresse réelle`,'Pas d’adresse IP.',`ip address ${r2} ${mS(v.p)}`));
   else if(a.ip===virt)it.push(KO(`R-VASSEUR ${fIf(c)} garde ${ipS(virt)}`,'Cette adresse devient l’adresse virtuelle (partagée) : le routeur doit prendre une autre adresse réelle.',`ip address ${r2} ${mS(v.p)}`));
   else if(!hostOk(a.ip,v))it.push(KO(`R-VASSEUR ${fIf(c)} : ${ipS(a.ip)}`,`Hors du réseau du VLAN ${v.id} (${cidr(v)}).`,`ip address ${r2} ${mS(v.p)}`));
   else{rvIp=a.ip;it.push(OK(`R-VASSEUR ${fIf(c)} : adresse réelle ${ipS(a.ip)}`))}
   if(!x){const gs=Object.keys(sb).map(Number),g2=gs.find(g=>sb[g].ip===virt);
    it.push(KO(`R-VASSEUR : groupe HSRP ${G}`,g2!=null?`Tu as utilisé le groupe ${g2} : la consigne demande le groupe ${G} pour le VLAN ${v.id} (et le même numéro sur les deux routeurs).`:`Aucune commande standby ${G} sur ${fIf(c)}.`,`standby ${G} ip ${ipS(virt)} · standby ${G} priority 150 · standby ${G} preempt`))}
   else{it.push(x.ip===virt?OK(`R-VASSEUR : standby ${G} ip ${ipS(virt)}`):KO(`R-VASSEUR : standby ${G} ip ${x.ip!=null?ipS(x.ip):'?'}`,`L’adresse virtuelle doit être la passerelle des PC (${ipS(virt)}) : ainsi les PC n’ont rien à changer.`,`standby ${G} ip ${ipS(virt)}`));
    rvPri=x.pri==null?100:x.pri;
    it.push(rvPri>100?OK(`R-VASSEUR : priorité ${rvPri}`):KO(`R-VASSEUR : priorité ${rvPri}${x.pri==null?' (par défaut)':''}`,'Elle doit être plus haute que 100 (valeur par défaut de R-SECOURS) pour que R-VASSEUR soit le routeur actif.',`standby ${G} priority 150`));
    it.push(x.pre?OK(`R-VASSEUR : standby ${G} preempt`):KO(`R-VASSEUR : preempt manquant`,'Sans preempt, R-VASSEUR ne reprend pas le rôle actif quand il revient après une panne.',`standby ${G} preempt`))}}}
 if(CS&&CS.cfg){const a=ifAddr(CS,rsIf),sb=stby(CS,rsIf),x=sb[G];
  if(!a)it.push(KO(`R-SECOURS ${fIf(rsIf)} : adresse`,'Pas d’adresse IP sur cette interface.',`interface ${rsIf} · ip address ${r3} ${mS(v.p)}`));
  else if(a.ip===virt)it.push(KO(`R-SECOURS ${fIf(rsIf)} : ${ipS(a.ip)}`,'C’est l’adresse virtuelle : chaque routeur a sa propre adresse réelle.',`ip address ${r3} ${mS(v.p)}`));
  else if(!hostOk(a.ip,v))it.push(KO(`R-SECOURS ${fIf(rsIf)} : ${ipS(a.ip)}`,`Hors du réseau du VLAN ${v.id} (${cidr(v)}).`,`ip address ${r3} ${mS(v.p)}`));
  else if(a.ip===rvIp)it.push(KO(`R-SECOURS ${fIf(rsIf)} : ${ipS(a.ip)}`,'Même adresse que R-VASSEUR : conflit.',`ip address ${r3} ${mS(v.p)}`));
  else it.push(OK(`R-SECOURS ${fIf(rsIf)} : adresse réelle ${ipS(a.ip)}`));
  if(!x)it.push(KO(`R-SECOURS : groupe HSRP ${G}`,`Aucune commande standby ${G} sur ${fIf(rsIf)} (le numéro de groupe doit être le même que sur R-VASSEUR).`,`standby ${G} ip ${ipS(virt)}`));
  else{it.push(x.ip===virt?OK(`R-SECOURS : standby ${G} ip ${ipS(virt)}`):KO(`R-SECOURS : standby ${G} ip ${x.ip!=null?ipS(x.ip):'?'}`,`Même adresse virtuelle que R-VASSEUR : ${ipS(virt)}.`,`standby ${G} ip ${ipS(virt)}`));
   const pr=x.pri==null?100:x.pri;if(rvPri!=null&&pr>=rvPri)it.push(KO(`R-SECOURS : priorité ${pr}`,'Elle doit rester plus basse que celle de R-VASSEUR, sinon c’est R-SECOURS qui devient actif.',`no standby ${G} priority`))}
  const st=ifState(CS,rsIf);it.push(st==='up'?OK(`R-SECOURS ${fIf(rsIf)} active`):KO(`R-SECOURS ${fIf(rsIf)} éteinte`,'Je ne vois pas no shutdown : les interfaces d’un routeur sont éteintes par défaut.',`interface ${rsIf} · no shutdown`))}
 return it}

/* ---------- séance 2 : interfaces, routage, DHCP, NAT ---------- */
const RT={S:{h:'R-SIEGE',k:'S',ifs:[['g0/0','L','S'],['s0/0/0','K','SE','s'],['s0/0/1','K','SA','s']]},E:{h:'R-ENTREPOT',k:'E',ifs:[['g0/0','L','E'],['s0/0/0','K','SE','o']]},A:{h:'R-AGENCE',k:'A',ifs:[['g0/0','L','A'],['s0/0/0','K','SA','o']]}};
const rIfs=(pl,r)=>r.ifs.map(([c,t,n,side])=>{const S=t==='L'?pl.L[n]:pl.K[n];return{c,net:S.net,p:S.p,ip:t==='L'?S.gw:S[side],lab:t==='L'?`LAN ${SITE[n]}`:`liaison ${n==='SE'?'Siège–Entrepôt':'Siège–Agence'}`}});
function cIfs2(C,r,pl){const it=[cHost(C,r.h)];rIfs(pl,r).forEach(x=>{const a=ifAddr(C,x.c),lab=`${fIf(x.c)} (${x.lab})`,S={net:x.net,p:x.p},fix=`interface ${x.c} · ip address ${ipS(x.ip)} ${mS(x.p)}`;
 if(!a)it.push(KO(lab,'Pas d’adresse IP sur cette interface.',fix));
 else if(a.p!=null&&a.p!==x.p)it.push(KO(`${lab} : masque ${mS(a.p)}`,`Il doit être ${mS(x.p)} (/${x.p}), celui de ce réseau dans ton plan.`,fix));
 else if(a.ip===x.ip)it.push(OK(`${lab} : ${ipS(a.ip)}${a.p!=null?' '+mS(a.p):''}`));
 else if(hostOk(a.ip,S))it.push(OK(`${lab} : ${ipS(a.ip)}`,`Adresse valable, mais ton plan prévoyait ${ipS(x.ip)} : garde le plan et la configuration identiques.`));
 else it.push(KO(`${lab} : ${ipS(a.ip)}`,`Elle n’est pas utilisable dans ${cidr(S)} (hors du réseau, ou adresse réseau / broadcast). Attendu : ${ipS(x.ip)}.`,fix));
 const st=ifState(C,x.c);
 if(st==='up')it.push(OK(`${fIf(x.c)} active (up)`));
 else if(st==='down')it.push(KO(`${fIf(x.c)} : up / down`,x.c[0]==='s'?'Allumée, mais la liaison ne monte pas : vérifie le câble série, et le clock rate côté DCE (R-SIEGE).':'Allumée, mais rien au bout : vérifie le câble vers le switch.'));
 else it.push(KO(`${fIf(x.c)} éteinte`,st==='shut'?'Elle est en shutdown (administratively down).':'Je ne vois pas no shutdown : les interfaces d’un routeur sont éteintes par défaut.',`interface ${x.c} · no shutdown`))});
 if(r.k==='S')['s0/0/0','s0/0/1'].forEach(c=>{const b=C.ib[c];
  if(fnd(IFL(C,c),'clock rate').length||(C.ctl[c]&&C.ctl[c].clk)||(b&&b.st==='up'&&b.pr==='up'))it.push(OK(`${fIf(c)} : horloge (clock rate) côté DCE`));
  else it.push(KO(`${fIf(c)} : clock rate`,'R-SIEGE est côté DCE : c’est lui qui fournit l’horloge de la liaison série. Sans clock rate, la liaison reste up / down.',`interface ${c} · clock rate 128000`))});
 else if(fnd(IFL(C,'s0/0/0'),'clock rate').length)it.push(KO('clock rate sur un côté DTE',`${r.h} est côté DTE : IOS refuse cette commande (« This command applies only to DCE interfaces »). L’horloge se règle sur R-SIEGE.`));
 return it}
function cPC2(C,pl,o){o=o||{};const it=[];const pcs=C.pc.filter(p=>p.ip);
 if(!pcs.length)return[NC('Configuration IP','Je ne trouve aucune adresse : colle la sortie de ipconfig (ou une ligne « IP / masque / passerelle » par PC).',true)];
 const sites={};
 pcs.forEach(p=>{const lab=`${o.name||'PC'} ${ipS(p.ip)}`;
  if(ipS(p.ip).startsWith('169.254.')){it.push(KO(lab,'Adresse 169.254.x.x (APIPA) : le PC n’a reçu aucune réponse DHCP. Vérifie le serveur DHCP de son site (Services > DHCP : Service On, Start IP et masque dans le LAN du site), puis ipconfig /renew.'));return}
  const k=Object.keys(pl.L).find(k=>inS(p.ip,pl.L[k]));if(!k){it.push(KO(lab,'Cette adresse n’est dans aucun LAN de ton plan.'));return}
  const S=pl.L[k],sub=[];sites[k]=1;
  if(o.only&&o.only!==k)return;
  if(p.ip===S.net||p.ip===bcOf(S.net,S.p))sub.push('adresse réseau ou broadcast');
  if(p.ip===S.gw)sub.push('c’est l’adresse du routeur');
  if(o.dhcp&&p.ip<=S.net+20)sub.push('adresse dans la plage exclue : elle ne vient pas du DHCP (le PC est-il encore en IP fixe ?)');
  if(o.ip!=null&&p.ip!==o.ip)sub.push(`ton plan prévoit ${ipS(o.ip)}`);
  if(p.mask==null)sub.push('masque non trouvé');else if(mp(p.mask)!==S.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(S.p)}${mp(p.mask)<S.p?' : le PC croit que des adresses d’autres sites sont « chez lui » et ne passe plus par la passerelle pour elles':' : son réseau est trop petit, la passerelle risque d’en sortir'}`);
  if(p.gw==null)sub.push(`pas de passerelle (attendu ${ipS(S.gw)})`);else if(p.gw!==S.gw)sub.push(`passerelle ${ipS(p.gw)} au lieu de ${ipS(S.gw)}`);
  if(o.dns&&p.dns!=null&&p.dns!==pl.dns)sub.push(`DNS ${ipS(p.dns)} au lieu de ${ipS(pl.dns)}`);
  it.push(sub.length?KO(`${lab} (${SITE[k]})`,sub.join(' ; ')+'.'):OK(`${lab} · ${SITE[k]} · masque et passerelle${o.dns&&p.dns!=null?', DNS':''} justes`));
  if(o.dns&&p.dns==null)it.push(NC(`${lab} : DNS`,'Je ne vois pas le serveur DNS : tape ipconfig /all.'))});
 if(o.all){const miss=['S','E','A'].filter(k=>!sites[k]);if(miss.length)it.push(NC('Un PC par site',`Il manque : ${miss.map(k=>SITE[k]).join(', ')}.`))}
 return it}
function cPing2(C,why){return C.ping.filter(g=>g.dst!=null).map(g=>g.ok>0?OK(`ping ${ipS(g.dst)} : réponse`):KO(`ping ${ipS(g.dst)} : pas de réponse`,why||'Vérifie la passerelle du PC, puis la table de routage des routeurs (show ip route) dans les deux sens.'))}
const peer=(pl,r,d)=>r.k==='S'?(d==='E'?{nh:pl.K.SE.o,ifc:'s0/0/0'}:{nh:pl.K.SA.o,ifc:'s0/0/1'}):(r.k==='E'?{nh:pl.K.SE.s,ifc:'s0/0/0'}:{nh:pl.K.SA.s,ifc:'s0/0/0'});
function cStatic(C,r,pl){const it=[cHost(C,r.h)],rs=routesOf(C),own=rIfs(pl,r).map(x=>x.ip);
 if(!rs.length&&!C.rt.length)return it.concat([KO('Routes statiques','Je ne trouve aucune commande ip route.',r.k==='S'?`ip route ${ipS(pl.L.E.net)} ${mS(pl.L.E.p)} ${ipS(pl.K.SE.o)}`:`ip route 0.0.0.0 0.0.0.0 ${ipS(peer(pl,r).nh)}`)]);
 rs.forEach(x=>{if(x.p==null)it.push(KO(x.raw,x.mask!=null&&x.mask<HALF?'Le 2e nombre doit être le masque de sous-réseau (255.255.255.x), pas un masque générique.':'Masque illisible.'));
  else if(x.net!=null&&netOf(x.net,x.p)!==x.net)it.push(KO(x.raw,`IOS la refuse (« Inconsistent address and mask ») : avec ce masque, l’adresse réseau est ${ipS(netOf(x.net,x.p))}.`))});
 const good=rs.filter(x=>x.p!=null&&x.net!=null&&netOf(x.net,x.p)===x.net&&!(r.k==='S'&&x.p===0&&(x.nh===ipN('203.0.113.2')||x.ifc==='g0/1')));
 Object.keys(pl.L).filter(k=>k!==r.k).forEach(k=>{const D=pl.L[k],e=peer(pl,r,k),lab=`Route vers le LAN ${SITE[k]}`;
  const b=good.filter(x=>x.p<=D.p&&netOf(D.net,x.p)===x.net).sort((a,c)=>c.p-a.p)[0];
  if(!b){it.push(KO(lab,'Aucune route ne couvre ce réseau : le routeur ne sait pas où envoyer ces paquets.',r.k==='S'?`ip route ${ipS(D.net)} ${mS(D.p)} ${ipS(e.nh)}`:`ip route 0.0.0.0 0.0.0.0 ${ipS(e.nh)}`));return}
  const via=b.nh!=null?ipS(b.nh):fIf(b.ifc);
  if(b.nh===e.nh||b.ifc===e.ifc)it.push(OK(`${lab} : via ${via}${b.p===0?' (route par défaut)':''}`));
  else if(own.includes(b.nh))it.push(KO(`${lab} : via ${via}`,'C’est l’adresse de ce routeur lui-même : il faut l’adresse du voisin, de l’autre côté de la liaison.',`ip route ${b.p===0?'0.0.0.0 0.0.0.0':ipS(D.net)+' '+mS(D.p)} ${ipS(e.nh)}`));
  else it.push(KO(`${lab} : via ${via}`,`Le prochain saut doit être le routeur voisin sur la liaison qui mène à ce réseau : ${ipS(e.nh)}.`,`ip route ${b.p===0?'0.0.0.0 0.0.0.0':ipS(D.net)+' '+mS(D.p)} ${ipS(e.nh)}`))});
 if(r.k!=='S'&&!good.some(x=>x.p===0)){const K=r.k==='E'?pl.K.SA:pl.K.SE;if(!good.some(x=>x.p<=K.p&&netOf(K.net,x.p)===x.net))it.push(NC('Liaison de l’autre site',`Ça marche entre PC, mais sans route vers ${cidr(K)} certains pings depuis ce routeur n’auront pas de retour. Une route par défaut règle tout.`))}
 return it}
function rtInfo(C,code,nom){const n=C.rt.filter(x=>x.code[0]===code).length;if(n)return[OK(`${n} route${n>1?'s':''} ${code} apprise${n>1?'s':''} par ${nom}`)];if(C.rt.length)return[NC(`Aucune route ${code}`,`Ta table de routage ne montre pas encore de route ${nom} : attends quelques secondes et relance show ip route.`)];return[]}
function cRip(C,r){const it=[cHost(C,r.h)],st=routesOf(C).filter(x=>!(x.net===0&&x.p===0&&r.k==='S'&&x.nh===ipN('203.0.113.2')));
 it.push(st.length?KO(`Route${st.length>1?'s':''} statique${st.length>1?'s':''} encore présente${st.length>1?'s':''}`,'Avec une distance administrative de 1, une route statique passe avant RIP (120) : RIP ne servirait à rien.',st.map(x=>'no '+x.raw.replace(/^S /,'ip route ')).join(' · ')):OK('Plus aucune route statique'));
 const rip=C.rtr.rip;if(!rip)return it.concat([KO('router rip','Je ne trouve pas la section router rip.','router rip · version 2 · network 192.168.40.0')]);
 it.push(fnd(rip,'version 2').length?OK('version 2'):KO('version 2 manquante','RIP version 1 n’envoie pas les masques : avec des sous-réseaux de tailles différentes (VLSM), les routes seraient fausses.','version 2'));
 const nets=fnd(rip,'network').map(L=>ipN(L.t[1])).filter(x=>x!=null),cl=ipN('192.168.40.0');
 it.push(nets.some(n=>netOf(n,24)===cl)?OK('network 192.168.40.0',nets.some(n=>n!==cl)?'IOS le transforme en 192.168.40.0 : RIP raisonne par classe.':''):KO('network 192.168.40.0','RIP doit annoncer le réseau de classe C qui contient toutes tes interfaces.','network 192.168.40.0'));
 const pas=fnd(rip,'passive-interface').map(L=>canonIf(L.t.slice(1).join('')));
 if(pas.includes('g0/0'))it.push(OK('passive-interface g0/0 (facultatif)'));
 const bad=pas.filter(c=>c&&c[0]==='s');if(bad.length)it.push(KO(`passive-interface ${bad.map(fIf).join(', ')}`,'Une liaison série mène à un autre routeur : en passive, RIP n’y envoie plus rien et les routeurs ne s’échangent plus leurs routes.',`no passive-interface ${bad[0]}`));
 return it.concat(rtInfo(C,'R','RIP'))}
function stmts(L){return fnd(L,'network').map(x=>({n:ipN(x.t[1]),w:x.t[2]!=null?ipN(x.t[2]):null,area:x.t[4],raw:x.r.join(' ')}))}
function cOspf(C,r,pl){const it=[cHost(C,r.h)];if(C.rtr.rip)it.push(KO('RIP encore présent','La consigne demande de remplacer RIP par OSPF : retire-le.','no router rip'));
 const k=Object.keys(C.rtr).find(x=>x.startsWith('ospf'));if(!k)return it.concat([KO('router ospf','Je ne trouve pas router ospf.','router ospf 1')]);
 it.push(OK(`router ${k}`));const st=stmts(C.rtr[k]);
 st.forEach(x=>{if(x.w!=null&&x.w>=HALF)it.push(KO(x.raw,'OSPF attend un masque générique (wildcard) : l’inverse du masque, 0.0.0.x, pas 255.255.255.x.'))});
 rIfs(pl,r).forEach(x=>{const s=st.find(y=>y.n!=null&&y.w!=null&&y.w<HALF&&wp(y.w)!=null&&netOf(x.ip,wp(y.w))===netOf(y.n,wp(y.w))),fix=`network ${ipS(x.net)} ${wS(x.p)} area 0`;
  if(!s)it.push(KO(`${x.lab} annoncé`,'Aucune ligne network ne couvre ce réseau : OSPF ne l’annonce pas (et ne cherche pas de voisin sur cette interface).',fix));
  else if(s.area!=='0'&&s.area!=='0.0.0.0')it.push(KO(`${x.lab} : area ${s.area||'?'}`,'Tous les routeurs sont dans la zone 0 : avec une autre zone, ils ne deviennent pas voisins sur ce lien.',fix));
  else it.push(OK(`${x.lab} : ${s.raw}`))});
 if(C.full)it.push(OK(`${C.full} voisin${C.full>1?'s':''} OSPF en FULL`));
 return it.concat(rtInfo(C,'O','OSPF'))}
function cEigrp(C,r,pl,asAll){const it=[cHost(C,r.h)];
 if(Object.keys(C.rtr).some(x=>x.startsWith('ospf')))it.push(KO('OSPF encore présent','La consigne demande de remplacer OSPF par EIGRP : retire-le.','no router ospf 1'));
 const k=Object.keys(C.rtr).find(x=>x.startsWith('eigrp'));if(!k)return it.concat([KO('router eigrp','Je ne trouve pas router eigrp.','router eigrp 1')]);
 const as=k.split(' ')[1],oth=asAll.filter(a=>a&&a!==as);
 it.push(oth.length?KO(`router eigrp ${as}`,`Un autre routeur utilise le numéro ${oth[0]} : avec des numéros différents, les routeurs ne deviennent jamais voisins.`,`router eigrp ${oth[0]}`):OK(`router eigrp ${as}`));
 const st=stmts(C.rtr[k]).map(y=>y.w!=null&&y.w>=HALF?{...y,w:T32-1-y.w,conv:true}:y);
 st.filter(y=>y.conv).forEach(y=>it.push(OK(y.raw,'Tu as mis le masque : IOS le convertit en masque générique. À l’ECF, écris directement le masque générique (0.0.0.x).')));
 rIfs(pl,r).forEach(x=>{const s=st.find(y=>{if(y.n==null)return false;if(y.w==null)return netOf(x.ip,24)===netOf(y.n,24);const p=wp(y.w);return p!=null&&netOf(x.ip,p)===netOf(y.n,p)});
  it.push(s?OK(`${x.lab} : ${s.raw}`):KO(`${x.lab} annoncé`,'Aucune ligne network ne couvre ce réseau : EIGRP ne l’annonce pas.',`network ${ipS(x.net)} ${wS(x.p)}`))});
 const L=C.rtr[k];
 if(fnd(L,'no auto-summary').length)it.push(OK('no auto-summary'));
 else if(L.some(x=>x.t.length===1&&P(x.t[0],'auto-summary',4)))it.push(KO('auto-summary actif','Le résumé automatique annonce 192.168.40.0/24 entier au lieu de tes sous-réseaux.','no auto-summary'));
 else it.push(C.run?NC('no auto-summary','Je ne la vois pas : tape-la quand même, comme dans ta doc (selon la version d’IOS, le résumé automatique peut être actif par défaut).'):KO('no auto-summary manquant','À faire sur chaque routeur, comme dans ta doc.','no auto-summary'));
 if(C.eig.length)it.push(OK(`${C.eig.length} voisin${C.eig.length>1?'s':''} EIGRP`));
 return it.concat(rtInfo(C,'D','EIGRP'))}
function cDhcp(C,r,pl){const it=[cHost(C,r.h)],S=pl.L[r.k],helper=fnd(IFL(C,'g0/0'),'ip helper-address'),pools=Object.values(C.pool);
 if(helper.length&&r.k!=='S'){it.push(OK(`Bonus : agent de relais vers ${helper[0].t[2]}`));if(pools.length)it.push(KO('Pool encore présent sur le routeur','Avec un serveur DHCP central, supprime le pool du routeur : sinon deux serveurs répondent au même client.',`no ip dhcp pool ${pools[0].name}`));return it}
 const ex=fnd(C.g,'ip dhcp excluded-address').filter(L=>L.t[0]==='ip').map(L=>[ipN(L.t[3]),L.t[4]!=null?ipN(L.t[4]):ipN(L.t[3])]).filter(x=>x[0]!=null);
 const isEx=x=>ex.some(([a,b])=>x>=a&&x<=(b==null?a:b));
 const miss=[];for(let i=1;i<=20;i++)if(!isEx(S.net+i))miss.push(S.net+i);
 const fx=`ip dhcp excluded-address ${ipS(S.net+1)} ${ipS(S.net+20)}`;
 it.push(!ex.length?KO('Adresses exclues','Aucune commande ip dhcp excluded-address : le routeur pourrait distribuer l’adresse d’un serveur ou d’une imprimante.',fx):miss.length?KO('20 premières adresses exclues',`Pas exclues : ${miss.length>3?`${ipS(miss[0])} … ${ipS(miss[miss.length-1])} (${miss.length} adresses)`:miss.map(ipS).join(', ')}.`,fx):OK(`${ipS(S.net+1)} à ${ipS(S.net+20)} exclues`));
 it.push(isEx(S.gw)?OK(`Passerelle ${ipS(S.gw)} exclue`):KO(`Passerelle ${ipS(S.gw)} exclue`,'L’adresse du routeur doit être exclue, sinon le DHCP pourrait la donner à un PC (conflit d’adresse).',`ip dhcp excluded-address ${ipS(S.gw)}`));
 if(!pools.length)return it.concat([KO('Pool DHCP','Aucun ip dhcp pool sur ce routeur.',`ip dhcp pool ${POOLN[r.k]} · network ${ipS(S.net)} ${mS(S.p)} · default-router ${ipS(S.gw)} · dns-server ${ipS(pl.dns)}`)]);
 const pv=pools.map(pp=>{const n=last(pp.l,'network'),d=last(pp.l,'default-router'),s=last(pp.l,'dns-server');return{nm:pp.name,n:n?ipN(n.t[1]):null,p:n?pMask(n.t[2]):null,d:d?ipN(d.t[1]):null,s:s?ipN(s.t[1]):null}});
 const Q=pv.find(x=>x.n===S.net)||pv[0];
 if(Q.n==null)it.push(KO(`Pool ${Q.nm} : network`,'Il manque la ligne network (le réseau à distribuer).',`network ${ipS(S.net)} ${mS(S.p)}`));
 else if(Q.n!==S.net||Q.p!==S.p)it.push(KO(`Pool ${Q.nm} : network ${ipS(Q.n)}${Q.p!=null?' '+mS(Q.p):''}`,`Le pool doit correspondre au réseau de G0/0 (${cidr(S)}) : sinon le routeur ne répond pas aux clients de ce LAN.`,`network ${ipS(S.net)} ${mS(S.p)}`));
 else it.push(OK(`Pool ${Q.nm} : network ${ipS(S.net)} ${mS(S.p)}`));
 it.push(Q.d===S.gw?OK(`default-router ${ipS(S.gw)}`):KO(Q.d==null?'default-router manquant':`default-router ${ipS(Q.d)}`,`Les clients doivent recevoir la passerelle de leur site, ${ipS(S.gw)} (option 3) : sinon ils ne sortent pas de leur réseau.`,`default-router ${ipS(S.gw)}`));
 it.push(Q.s===pl.dns?OK(`dns-server ${ipS(pl.dns)}`):KO(Q.s==null?'dns-server manquant':`dns-server ${ipS(Q.s)}`,`Le serveur DNS de l’entreprise est ${ipS(pl.dns)} (option 6).`,`dns-server ${ipS(pl.dns)}`));
 return it}
function cNat(C,pl){const it=[],pub=ipN('203.0.113.1'),fai=ipN('203.0.113.2');
 const a=ifAddr(C,'g0/1');
 it.push(a&&a.ip===pub?OK('G0/1 : 203.0.113.1 (adresse publique)'):KO('G0/1 : adresse publique',a?`${ipS(a.ip)} au lieu de 203.0.113.1.`:'Pas d’adresse sur G0/1.','interface g0/1 · ip address 203.0.113.1 255.255.255.252 · no shutdown'));
 const def=routesOf(C).find(x=>x.net===0&&x.p===0);
 it.push(def&&(def.nh===fai||def.ifc==='g0/1')?OK('Route par défaut vers 203.0.113.2'):KO('Route par défaut vers le fournisseur','Sans elle, R-SIEGE ne sait pas où envoyer les paquets destinés à Internet.','ip route 0.0.0.0 0.0.0.0 203.0.113.2'));
 const ek=Object.keys(C.rtr).find(x=>x.startsWith('eigrp'));
 it.push(ek&&fnd(C.rtr[ek],'redistribute static').length?OK('redistribute static'):KO('redistribute static','Sans elle, R-ENTREPOT et R-AGENCE ne reçoivent pas la route par défaut : leurs paquets vers Internet s’arrêtent chez eux.','router eigrp 1 · redistribute static'));
 const n=fnd(C.g,'ip nat inside source').filter(L=>L.t[0]==='ip').pop();let list='1';
 if(!n)it.push(KO('Règle ip nat inside source','Il manque la règle qui traduit les adresses.','ip nat inside source list 1 interface g0/1 overload'));
 else{const li=n.t.findIndex(x=>P(x,'list',2));if(li>0)list=n.t[li+1];const ii=n.t.findIndex(x=>P(x,'interface',3)),ifc=ii>0?canonIf(n.t.slice(ii+1).filter(x=>!P(x,'overload',2)).join('')):null;
  if(ifc!=='g0/1')it.push(KO('Traduction vers G0/1','La règle doit utiliser l’adresse de l’interface côté Internet : interface g0/1.',`ip nat inside source list ${list} interface g0/1 overload`));
  it.push(n.t.some(x=>P(x,'overload',2))?OK(`PAT : list ${list} … overload`):KO('overload manquant','Sans overload, une seule adresse privée est traduite à la fois. La PAT (overload) fait partager l’adresse publique à tous les postes, grâce aux ports.',`ip nat inside source list ${list} interface g0/1 overload`))}
 const acl=fnd(C.g,'access-list').filter(L=>L.t[0]==='access-list'&&L.t[1]===list);
 const perm=acl.filter(L=>P(L.t[2],'permit',2)).map(L=>L.t[3]==='any'?{n:0,w:T32-1,raw:L.r.join(' ')}:P(L.t[3],'host',2)?{n:ipN(L.t[4]),w:0,raw:L.r.join(' ')}:{n:ipN(L.t[3]),w:L.t[4]!=null?ipN(L.t[4]):0,raw:L.r.join(' ')});
 if(!acl.length)it.push(KO(`access-list ${list}`,`La règle NAT utilise la liste ${list}, mais je ne trouve aucune ligne access-list ${list}.`,`access-list ${list} permit ${ipS(pl.L.S.net)} ${wS(pl.L.S.p)}`));
 perm.filter(x=>x.w>=HALF&&x.w!==T32-1).forEach(x=>it.push(KO(x.raw,'Une liste de contrôle d’accès prend un masque générique (0.0.0.x), pas le masque de sous-réseau.')));
 ['S','E','A'].forEach(k=>{const S=pl.L[k],ok=perm.some(x=>{if(x.n==null||(x.w>=HALF&&x.w!==T32-1))return false;const p=wp(x.w);return p!=null&&p<=S.p&&netOf(S.net,p)===netOf(x.n,p)});
  it.push(ok?OK(`LAN ${SITE[k]} dans la liste ${list}`):KO(`LAN ${SITE[k]} dans la liste ${list}`,'Ses adresses ne sont pas dans la liste : elles ne seront pas traduites, donc pas de sortie vers Internet.',`access-list ${list} permit ${ipS(S.net)} ${wS(S.p)}`))});
 const io=c=>{const L=IFL(C,c).filter(L=>L.t[0]==='ip'&&P(L.t[1],'nat',2)&&L.t.length===3).pop();return L?(P(L.t[2],'inside',2)?'inside':P(L.t[2],'outside',2)?'outside':null):null};
 [['g0/0','inside','LAN Siège'],['s0/0/0','inside','trafic de l’Entrepôt'],['s0/0/1','inside','trafic de l’Agence'],['g0/1','outside','côté Internet']].forEach(([c,w,l])=>{const v=io(c);
  it.push(v===w?OK(`${fIf(c)} : ip nat ${w} (${l})`):KO(`${fIf(c)} : ip nat ${w}`,v?`Elle est marquée « ${v} » : c’est l’inverse. Inside = côté réseau privé, outside = côté Internet.`:(w==='inside'?`Le ${l} entre dans R-SIEGE par cette interface : elle doit être marquée inside.`:'L’interface vers le fournisseur doit être marquée outside.'),`interface ${c} · ip nat ${w}`))});
 return it}

/* ---------- plans d'adressage (formulaires) ---------- */
function readNet(f,k){const raw=(f[k+'net']||'').trim(),mm=/^(.*?)\s*\/\s*(\d{1,2})$/.exec(raw);let n=ipN(mm?mm[1]:raw),p=pMask(f[k+'mask']||'');if(p==null&&mm&&!(f[k+'mask']||'').trim())p=+mm[2];return{raw,n,p,mraw:(f[k+'mask']||'').trim()}}
function netItems(x,lab,inBlock,blockTxt){const it=[];
 if(!x.raw){it.push(KO(`${lab} : réseau`,'Case vide.'));return{it}}
 if(x.n==null){it.push(KO(`Réseau « ${x.raw} »`,'Adresse illisible : écris 4 nombres de 0 à 255 séparés par des points.'));return{it}}
 if(x.p==null){it.push(KO('Masque',x.mraw?`« ${x.mraw} » n’est pas un masque valide (exemples : 255.255.255.0 ou /24).`:'Case vide.'));return{it}}
 if(!inBlock(x)){it.push(KO(`${ipS(x.n)}/${x.p}`,`Ce réseau sort du bloc ${blockTxt} donné dans la consigne.`));return{it}}
 if(netOf(x.n,x.p)!==x.n){it.push(KO(`Réseau ${ipS(x.n)}/${x.p}`,`Ce n’est pas une adresse réseau : avec le masque /${x.p}, le réseau qui contient cette adresse commence à ${ipS(netOf(x.n,x.p))}.`));return{it}}
 return{it,S:{net:x.n,p:x.p}}}
function addrItem(x,raw,l,S){if(!raw)return KO(l,'Case vide.');if(x==null)return KO(`${l} « ${raw} »`,'Adresse illisible.');
 if(!inS(x,S))return KO(`${l} ${ipS(x)}`,`Elle n’est pas dans ${cidr(S)} : avec le masque ${mS(S.p)}, elle appartient au réseau ${ipS(netOf(x,S.p))}/${S.p}.`);
 if(x===S.net)return KO(`${l} ${ipS(x)}`,'C’est l’adresse réseau : elle désigne le réseau lui-même, on ne la donne à aucun équipement.');
 if(x===bcOf(S.net,S.p))return KO(`${l} ${ipS(x)}`,'C’est l’adresse de broadcast (envoi à tout le réseau) : interdite pour un équipement.');
 return OK(`${l} ${ipS(x)}`)}
function dupItems(all){const seen={},it=[];all.forEach(([x,l])=>{if(x==null)return;if(seen[x])it.push(KO(`${ipS(x)} en double`,`Elle est donnée à ${seen[x]} et à ${l} : deux équipements ne peuvent pas avoir la même adresse.`));else seen[x]=l});return it}
function vP1(f){const G=[],V=[],all=[];let bad=false;const B=ipN('172.18.0.0');
 P1D.v.forEach(v=>{const k='v'+v.id,x=readNet(f,k),r=netItems(x,'VLAN '+v.id,y=>y.p>=16&&netOf(y.n,16)===B,'172.18.0.0/16'),it=r.it,h=`VLAN ${v.id} · ${cap(v.nom)}`;
  if(!r.S){bad=true;G.push({h,items:it});return}const S=r.S;
  it.push(OK(`Réseau ${cidr(S)} · masque ${mS(S.p)}`,`${2**(32-S.p)-2} adresses utilisables, de ${ipS(S.net+1)} à ${ipS(bcOf(S.net,S.p)-1)}.`));
  const val=[['gw','Passerelle'],['pc1',PCN[v.id]+'1'],['pc2',PCN[v.id]+'2']].map(([q,l])=>{const raw=(f[k+q]||'').trim(),a=ipN(raw);all.push([a,l]);return{a,i:addrItem(a,raw,l,S)}});
  it.push(...val.map(y=>y.i));
  if(val.every(y=>y.i.s===1))V.push({id:v.id,nom:v.nom,net:S.net,p:S.p,gw:val[0].a,pc:[val[1].a,val[2].a]});else bad=true;
  G.push({h,items:it})});
 const gi=dupItems(all);
 for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)if(overlap(V[i],V[j]))gi.push(KO(`VLAN ${V[i].id} et VLAN ${V[j].id} se chevauchent`,`${cidr(V[i])} et ${cidr(V[j])} ont des adresses en commun : chaque VLAN doit avoir son propre sous-réseau.`));
 if(V.length===3){gi.push(new Set(V.map(x=>x.p)).size>1?NC('Masques différents','Ça peut fonctionner, mais ton cours recommande le même masque partout : plus simple à retenir et à dépanner.'):OK(`Même masque partout (${mS(V[0].p)})`));
  gi.push(new Set(V.map(x=>x.gw-x.net)).size===1?OK('Même règle de passerelle dans chaque VLAN'):NC('Règle de passerelle','Les passerelles ne suivent pas la même règle (par exemple toujours .254) : ça marche, mais une règle unique évite les erreurs.'))}
 if(gi.length)G.push({h:'Le plan dans son ensemble',items:gi});
 return{groups:G,plan:!bad&&V.length===3&&!gi.some(x=>x.s===0)?{v:V}:null}}
const NEED={LS:100,LE:50,LA:20,SE:2,SA:2},ROWL={LS:'LAN Siège',LE:'LAN Entrepôt',LA:'LAN Agence',SE:'Liaison Siège–Entrepôt',SA:'Liaison Siège–Agence'};
const AT2=[['aSg','R-SIEGE G0/0','LS'],['aDNS','SRV-DNS','LS'],['aEg','R-ENTREPOT G0/0','LE'],['aAg','R-AGENCE G0/0','LA'],['aSs0','R-SIEGE S0/0/0','SE'],['aEs0','R-ENTREPOT S0/0/0','SE'],['aSs1','R-SIEGE S0/0/1','SA'],['aAs0','R-AGENCE S0/0/0','SA']];
const ideal=n=>{let h=2;while(2**h-2<n)h++;return 32-h};
function vP2(f){const G=[],S={},all=[];let bad=false;const B=ipN('192.168.40.0');
 Object.keys(NEED).forEach(k=>{const x=readNet(f,k),r=netItems(x,ROWL[k],y=>y.p>=24&&netOf(y.n,24)===B,'192.168.40.0/24'),it=r.it,h=`${ROWL[k]} (${NEED[k]===2?'2 routeurs':NEED[k]+' postes'})`;
  if(!r.S){bad=true;G.push({h,items:it});return}const N=r.S,hosts=2**(32-N.p)-2,id=ideal(NEED[k]);
  if(hosts<NEED[k]){it.push(KO(`${cidr(N)} trop petit`,`Un /${N.p} n’offre que ${hosts} adresses utilisables pour ${NEED[k]} besoins. Il faut au moins un /${id} (${2**(32-id)-2} adresses).`));bad=true}
  else{it.push(OK(`${cidr(N)} · ${mS(N.p)} · ${hosts} adresses utilisables`));if(N.p<id)it.push(NC('Taille',`Ça marche, mais un /${id} (${2**(32-id)-2} adresses) suffisait : tu gaspilles des adresses du /24.`))}
  const bc=bcOf(N.net,N.p);
  [['first','1re utilisable',N.net+1,'adresse réseau + 1'],['last','Dernière utilisable',bc-1,'broadcast − 1'],['bc','Broadcast',bc,`adresse réseau + taille du bloc (${2**(32-N.p)}) − 1`]].forEach(([q,l,e,how])=>{const raw=(f[k+q]||'').trim(),a=ipN(raw);
   if(!raw){it.push(KO(l,'Case vide.'));bad=true}else if(a!==e){it.push(KO(`${l} ${raw}`,`C’est ${ipS(e)} : ${how}.`));bad=true}else it.push(OK(`${l} ${ipS(e)}`))});
  S[k]=N;G.push({h,items:it})});
 const gi=[],ks=Object.keys(S);
 for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++)if(overlap(S[ks[i]],S[ks[j]]))gi.push(KO(`${ROWL[ks[i]]} et ${ROWL[ks[j]]} se chevauchent`,`${cidr(S[ks[i]])} et ${cidr(S[ks[j]])} ont des adresses en commun. Méthode VLSM : place les réseaux du plus grand au plus petit, chacun juste après le broadcast du précédent.`));
 if(S.SE&&S.SA)gi.push(S.SE.p===30||S.SA.p===30?OK('Liaisons point à point en /30'):KO('Liaisons en /30','Une liaison entre deux routeurs n’a besoin que de 2 adresses : un /30 (4 adresses dont 2 utilisables). La consigne en demande au moins une.'));
 const at=AT2.map(([q,l,row])=>{const raw=(f[q]||'').trim(),a=ipN(raw);all.push([a,l]);if(!S[row]){bad=true;return KO(l,`Corrige d’abord le réseau « ${ROWL[row]} ».`)}const i=addrItem(a,raw,l,S[row]);if(i.s===1)i.t+=` (${ROWL[row]})`;else bad=true;return i});
 G.push({h:'Adresses attribuées',items:at});
 gi.push(...dupItems(all));
 if(gi.length)G.push({h:'Le plan dans son ensemble',items:gi});
 if(bad||gi.some(x=>x.s===0))return{groups:G,plan:null};
 const A=q=>ipN(f[q]);
 return{groups:G,plan:{L:{S:{...S.LS,gw:A('aSg')},E:{...S.LE,gw:A('aEg')},A:{...S.LA,gw:A('aAg')}},K:{SE:{...S.SE,s:A('aSs0'),o:A('aEs0')},SA:{...S.SA,s:A('aSs1'),o:A('aAs0')}},dns:A('aDNS')}}}

/* ---------- les étapes ---------- */
const cfg=(id,lab,what,help)=>({id,lab,what:what||'la sortie de show running-config de '+lab,help:help||H_CFG});
const pcb=(id,lab,opt)=>({id,lab:lab||'PC (ipconfig et ping)',what:'la sortie de ipconfig (et de tes ping)',help:H_PC,opt:!!opt});
const H_VB='Sur le switch (#) : tape <code>show vlan brief<\/code>, puis <code>show running-config<\/code>. Copie les deux sorties et colle-les ici, l’une après l’autre.';
const H_IB='Tape <code>show ip interface brief<\/code> (et <code>show running-config<\/code> si tu veux plus de détails), copie et colle ici.';
const SPEC={
'cab':{intro:'Réponds aux questions de contrôle sur ton câblage.',quiz:[
 {q:'Quel câble entre un PC et le switch ?',o:['Copper Cross-Over (croisé)','Copper Straight-Through (droit)','Console','Serial DCE'],a:1,w:'deux équipements de types différents (PC et switch) se relient avec un câble droit.'},
 {q:'Quel câble entre le switch (G0/1) et le routeur (G0/0) ?',o:['Copper Straight-Through (droit)','Copper Cross-Over (croisé)','Fiber','Serial DTE'],a:0,w:'switch et routeur sont de types différents : câble droit.'},
 {q:'Sur quel port du switch se branche PC-PROD2 ?',o:['Fa0/2','Fa0/22','Fa0/12','G0/1'],a:2,w:'Production = ports Fa0/11 et Fa0/12 (voir le schéma).'},
 {q:'Juste après le câblage, le voyant côté routeur reste rouge. Pourquoi ?',o:['Le câble n’est pas le bon','Les interfaces d’un routeur sont éteintes par défaut','Le VLAN n’existe pas encore','Il manque le mot de passe console'],a:1,w:'il faudra un no shutdown sur G0/0 (étape 6).'}]},
'swbase':{boxes:[cfg('sw','SW-VASSEUR')],run:(X,box)=>box('sw','SW-VASSEUR',C=>needC(C)||cBase(C,'SW-VASSEUR',{banner:true}))},
'vlan':{boxes:[cfg('sw','SW-VASSEUR','la sortie de show vlan brief et de show running-config',H_VB)],run:(X,box)=>box('sw','SW-VASSEUR',C=>!C.cfg&&!C.vb?needC(C):[...cVlans(C,X.pl),...cPorts(C,X.pl),saveItem(C)])},
'pc':{boxes:[pcb('pcs','Les 6 PC (ipconfig, puis tes ping)')],run:(X,box)=>box('pcs','PC',C=>{const a=cPCs(C,X.pl,6);a.push(...cPings(C,X.pl,'pc'));if(!C.ping.length)a.push(NC('Tests ping','Ajoute au moins un ping entre deux PC du même VLAN (la sortie complète, avec « Pinging… »).',true));return a})},
'rbase':{boxes:[cfg('r','R-VASSEUR')],run:(X,box)=>box('r','R-VASSEUR',C=>{const n=needC(C);if(n)return n;const a=cBase(C,'R-VASSEUR');a.splice(a.length-1,0,...g00(C));
  const ad=ifAddr(C,'g0/0');if(ad)a.push(KO(`G0/0 a l’adresse ${ipS(ad.ip)}`,'L’interface physique ne porte pas d’adresse : à l’étape suivante, les passerelles vont sur les sous-interfaces G0/0.10, .20, .30.','interface g0/0 · no ip address'));return a})},
'intervlan':{boxes:[cfg('sw','SW-VASSEUR'),cfg('r','R-VASSEUR'),pcb('pcs','PC : ping entre VLAN',true)],run:(X,box)=>{
  box('sw','SW-VASSEUR',C=>!C.cfg&&!C.vb?needC(C):[cTrunk(C),saveItem(C)]);
  box('r','R-VASSEUR',C=>{if(!C.cfg&&!Object.keys(C.ib).length)return needC(C);const a=[...g00(C)];X.pl.v.forEach(v=>a.push(...cSub(C,v)));a.push(saveItem(C));return a});
  box('pcs','PC',C=>{const a=cPings(C,X.pl,'all');return a.length?a:[NC('Pings','Je ne trouve aucun ping (colle la sortie complète, avec « Pinging… »).')]})}},
'hsrp':{intro:'Colle la configuration des deux routeurs : je vérifie le VLAN 10 (partie guidée) et le VLAN 20 (à toi de jouer).',boxes:[cfg('rv','R-VASSEUR'),cfg('rs','R-SECOURS')],run:(X,box,G)=>{
  const CV=X.B.rv,CS=X.B.rs;
  box('rv','R-VASSEUR',C=>needC(C)||[cHost(C,'R-VASSEUR')]);box('rs','R-SECOURS',C=>needC(C)||[cHost(C,'R-SECOURS')]);
  const v10=X.pl.v.find(v=>v.id===10),v20=X.pl.v.find(v=>v.id===20);
  if(CV||CS){G.push({h:'VLAN 10 · groupe 1 (partie guidée)',items:cHsrp(CV,CS,v10,1,'g0/0')});G.push({h:'VLAN 20 · groupe 2 (à toi de jouer)',items:cHsrp(CV,CS,v20,2,'g0/1')})}}},
'verif':{boxes:[cfg('sw','SW-VASSEUR : show vlan brief','la sortie de show vlan brief','Sur le switch : <code>show vlan brief<\/code>, copie et colle ici.'),cfg('r','R-VASSEUR : show ip interface brief et show startup-config','la sortie de show ip interface brief',`Sur le routeur : <code>show ip interface brief<\/code> puis <code>show startup-config<\/code>, copie et colle ici.`),pcb('pcs','PC : ping vers les autres VLAN')],run:(X,box)=>{
  box('sw','SW-VASSEUR',C=>C.vb?[...cPorts(C,X.pl),cTrunk(C)]:[NC('show vlan brief','Je ne reconnais pas la sortie de show vlan brief.',true)]);
  box('r','R-VASSEUR',C=>{if(!Object.keys(C.ib).length)return[NC('show ip interface brief','Je ne reconnais pas la sortie de show ip interface brief.',true)];const a=[];
   const b=C.ib['g0/0'];a.push(b&&b.st==='up'&&b.pr==='up'?OK('G0/0 up / up'):KO(`G0/0 ${b?b.st+' / '+b.pr:'absente'}`,'L’interface vers le switch doit être up / up.','interface g0/0 · no shutdown'));
   X.pl.v.forEach(v=>{const c=Object.keys(C.ib).find(c=>/^g0\/0\.\d+$/.test(c)&&inS(C.ib[c].ip,v));if(!c){a.push(KO(`Sous-interface du VLAN ${v.id}`,`Aucune ligne G0/0.x avec une adresse de ${cidr(v)}.`));return}const y=C.ib[c];
    a.push(y.st==='up'&&y.pr==='up'?OK(`${fIf(c)} up / up · ${ipS(y.ip)}`,y.ip===v.gw?'':'Adresse réelle différente de la passerelle : normal si tu as fait HSRP (la passerelle est alors virtuelle).'):KO(`${fIf(c)} ${y.st} / ${y.pr}`,'Elle doit être up / up : vérifie G0/0 et le trunk.'))});
   a.push(C.saved?OK('show startup-config : la sauvegarde existe'):NC('show startup-config','Colle aussi la sortie de show startup-config pour prouver la sauvegarde.',true));return a});
  box('pcs','PC',C=>{const a=cPings(C,X.pl,'all');return a.length?a:[NC('Pings','Je ne trouve aucun ping (colle la sortie complète, avec « Pinging… »).',true)]})}},
'p1':{boxes:[cfg('sw','SW-VASSEUR : show vlan brief (après ta correction)','la sortie de show vlan brief','Après ta correction, sur le switch : <code>show vlan brief<\/code>, copie et colle ici.')],run:(X,box)=>box('sw','SW-VASSEUR',C=>!C.cfg&&!C.vb?needC(C):cPorts(C,X.pl))},
'p2':{boxes:[cfg('dev','show ip interface brief (après ta correction)','la sortie de show ip interface brief',H_IB)],run:(X,box)=>{const c=['g0/0','fa0/12','g0/1'][X.vi]||'g0/0',dev=X.vi===0?'R-VASSEUR':'SW-VASSEUR';
  box('dev',dev,C=>{if(!C.cfg&&!Object.keys(C.ib).length)return needC(C);const st=ifState(C,c,X.vi!==0);const a=[st==='up'?OK(`${fIf(c)} up / up`):KO(`${fIf(c)} ${st==='shut'?'administratively down':st==='down'?'up / down':'pas trouvée'}`,st==='shut'?'Elle est toujours éteinte par la commande shutdown.':'Colle la sortie de show ip interface brief de '+dev+'.',`interface ${c} · no shutdown`)];
   Object.keys(C.ib).filter(k=>k!==c&&C.ib[k].st.startsWith('adm')&&(k==='g0/0'||k==='g0/1'||/^fa0\/(1|2|11|12|21|22)$/.test(k))).forEach(k=>a.push(KO(`${fIf(k)} administratively down`,'Cette interface utilisée est éteinte aussi.',`interface ${k} · no shutdown`)));return a})}},
'p3':{boxes:[pcb('pc','Le PC touché : ipconfig (après ta correction)')],run:(X,box)=>{const v=X.pl.v[X.vi]||X.pl.v[0];box('pc','PC',C=>{const a=cPCs(C,{v:[v]});a.push(...cPings(C,X.pl,'all'));return a})}},
'topo':{intro:'Réponds aux questions, puis colle ce que montrent R-SIEGE et le serveur.',quiz:[
 {q:'Quel module ajouter au 1941 pour avoir des ports série ?',o:['HWIC-4ESW','HWIC-2T','WIC-1ENET','NM-1FE-TX'],a:1,w:'2T = 2 ports série (Serial0/0/0 et Serial0/0/1).'},
 {q:'Avant de glisser le module dans le routeur…',o:['on éteint le routeur (interrupteur)','on tape no shutdown','on supprime la configuration','rien de spécial'],a:0,w:'Packet Tracer refuse le module si le routeur est allumé.'},
 {q:'Pour que R-SIEGE soit côté DCE avec le câble « Serial DCE »…',o:['on clique d’abord sur R-ENTREPOT','peu importe l’ordre','on clique d’abord sur R-SIEGE','on tape clock rate avant de câbler'],a:2,w:'le premier équipement cliqué devient le côté DCE (celui qui fournit l’horloge).'},
 {q:'Quel câble entre R-SIEGE G0/0 et SW-SIEGE ?',o:['Copper Cross-Over','Serial DTE','Console','Copper Straight-Through'],a:3,w:'routeur et switch sont de types différents : câble droit.'}],
 boxes:[cfg('ctl','R-SIEGE : show controllers s0/0/0 et s0/0/1','la sortie de show controllers','Sur R-SIEGE (#) : <code>show controllers s0/0/0<\/code> puis <code>show controllers s0/0/1<\/code> ; copie les deux premières lignes de chaque sortie (« Interface Serial0/0/0 », « Hardware is… », « DCE V.35… »).'),pcb('srv','SRV-DNS : ipconfig')],
 run:(X,box)=>{box('ctl','R-SIEGE',C=>['s0/0/0','s0/0/1'].map(c=>{const t=C.ctl[c];return !t?NC(`${fIf(c)} : DCE ?`,'Je ne trouve pas la ligne « DCE V.35 » ou « DTE V.35 » de cette interface.',true):t.t==='DCE'?OK(`${fIf(c)} côté DCE`):KO(`${fIf(c)} côté DTE`,'R-SIEGE doit fournir l’horloge : supprime ce câble et refais-le avec « Serial DCE » en cliquant d’abord sur R-SIEGE.')}));
  box('srv','SRV-DNS',C=>{const S=X.pl.L.S,a=cPC2(C,X.pl,{name:'SRV-DNS',ip:X.pl.dns});return a})}},
'intf':{boxes:[cfg('rS','R-SIEGE'),cfg('rE','R-ENTREPOT'),cfg('rA','R-AGENCE'),pcb('pcs','PC de test : ipconfig',true)],run:(X,box)=>{
  ['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>needC(C)&&!Object.keys(C.ib).length?needC(C):[...cIfs2(C,RT[k],X.pl),saveItem(C)]));
  box('pcs','PC de test',C=>[...cPC2(C,X.pl,{all:true}),...cPing2(C)])}},
'static':{boxes:[cfg('rS','R-SIEGE','la sortie de show running-config (ou show ip route)'),cfg('rE','R-ENTREPOT','la sortie de show running-config (ou show ip route)'),cfg('rA','R-AGENCE','la sortie de show running-config (ou show ip route)'),pcb('pcs','PC : ping entre sites',true)],run:(X,box)=>{
  ['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>!C.cfg&&!C.rt.length?needC(C):cStatic(C,RT[k],X.pl)));box('pcs','PC',C=>{const a=cPing2(C);return a.length?a:[NC('Pings','Je ne trouve aucun ping.')]})}},
'rip':{boxes:[cfg('rS','R-SIEGE'),cfg('rE','R-ENTREPOT'),cfg('rA','R-AGENCE')],run:(X,box)=>['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>needC(C)||cRip(C,RT[k])))},
'ospf':{boxes:[cfg('rS','R-SIEGE'),cfg('rE','R-ENTREPOT'),cfg('rA','R-AGENCE')],run:(X,box)=>['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>needC(C)||cOspf(C,RT[k],X.pl)))},
'eigrp':{intro:'R-AGENCE est la partie « à toi de jouer » ; colle aussi R-SIEGE et R-ENTREPOT pour vérifier la partie guidée.',boxes:[cfg('rS','R-SIEGE'),cfg('rE','R-ENTREPOT'),cfg('rA','R-AGENCE')],run:(X,box)=>{
  const as=['S','E','A'].map(k=>{const C=X.B['r'+k];const kk=C&&Object.keys(C.rtr).find(x=>x.startsWith('eigrp'));return kk?kk.split(' ')[1]:null});
  ['S','E','A'].forEach(k=>box('r'+k,RT[k].h,C=>needC(C)||cEigrp(C,RT[k],X.pl,as)))}},
'dhcp':{intro:'Le réglage du serveur ne se voit pas dans un show : on vérifie ce que les PC ont reçu.',boxes:[pcb('pcs','Un PC par site en DHCP : ipconfig /all')],run:(X,box)=>box('pcs','PC',C=>cPC2(C,X.pl,{dhcp:true,dns:true,all:true}))},
'client':{boxes:[pcb('pcs','Un PC par site : ipconfig /all, puis ping')],run:(X,box)=>box('pcs','PC',C=>{const a=cPC2(C,X.pl,{dhcp:true,dns:true,all:true});const p=cPing2(C,'Vérifie la passerelle reçue (ipconfig /all) et les routes EIGRP des routeurs.');return a.concat(p.length?p:[NC('Pings','Ajoute un ping vers un PC d’un autre site et vers le serveur DNS.',true)])})},
'q1':{boxes:[cfg('rs','R-SIEGE : show ip route','la sortie de show ip route','Sur R-SIEGE : <code>show ip route<\/code>, copie et colle ici.',),cfg('rx','Le routeur du site touché : show running-config')],run:(X,box,G)=>{const k=X.vi===1?'E':'A',D=X.pl.L[k];
  if(!X.B.rs&&!X.B.rx){G.push({h:'',items:[NC('Rien à vérifier','Colle au moins show ip route de R-SIEGE, ou la configuration du routeur du site touché.',true)]});return}
  if(X.B.rs)G.push({h:'R-SIEGE',items:[X.B.rs.rt.some(x=>x.code[0]==='D'&&x.net===D.net)?OK(`Route D vers le LAN ${SITE[k]} (${cidr(D)})`):KO(`Route vers le LAN ${SITE[k]}`,`Pas de ligne D pour ${cidr(D)} : ce LAN n’est toujours pas annoncé par ${RT[k].h}.`,`${RT[k].h} : router eigrp 1 · network ${ipS(D.net)} ${wS(D.p)}`)]});
  if(X.B.rx)G.push({h:RT[k].h,items:needC(X.B.rx)||cEigrp(X.B.rx,RT[k],X.pl,[])})}},
'q2':{boxes:[pcb('pc','Le PC du site : ipconfig /all (après /renew)')],run:(X,box)=>{const k=X.vi===1?'E':'A';
  box('pc','PC',C=>cPC2(C,X.pl,{dhcp:true,only:k}))}},
'q3':{boxes:[pcb('pc','Le PC touché : ipconfig (après ta correction), puis ping')],run:(X,box)=>{const k=X.vi===1?'E':'A';box('pc','PC',C=>[...cPC2(C,X.pl,{only:k}),...cPing2(C)])}},
'nat':{boxes:[cfg('r','R-SIEGE'),{id:'tr',lab:'PC : ping 198.51.100.1, puis R-SIEGE : show ip nat translations',what:'',opt:true,help:'Depuis un PC de l’Entrepôt et un PC de l’Agence : <code>ping 198.51.100.1<\/code>. Juste après, sur R-SIEGE : <code>show ip nat translations<\/code>. Colle le tout ici.'}],run:(X,box)=>{
  box('r','R-SIEGE',C=>needC(C)||[cHost(C,'R-SIEGE'),...cNat(C,X.pl)]);
  box('tr','Pings et traductions',C=>{const a=C.ping.filter(g=>g.dst!=null).map(g=>g.ok?OK(`ping ${ipS(g.dst)} : réponse`):KO(`ping ${ipS(g.dst)} : pas de réponse`,'Vérifie la liste d’accès, ip nat inside sur les liaisons série et la route par défaut annoncée (D*EX).'));
   const loc=[].concat(...C.nat).filter(x=>x!=null);['E','A'].forEach(k=>{if(C.nat.length)a.push(loc.some(x=>inS(x,X.pl.L[k]))?OK(`Une adresse de l’${SITE[k]} est traduite`):NC(`Pas de traduction pour l’${SITE[k]}`,'Fais un ping depuis un PC de ce site juste avant show ip nat translations (les entrées s’effacent vite).'))});
   return a.length?a:[NC('Rien de reconnu','Je ne trouve ni ping ni ligne de show ip nat translations.')]})}}
};
SPEC.plan={form:'p1',intro:'Recopie ton tableau (fait sur papier). Chaque adresse est vérifiée, et ton plan est ensuite utilisé pour vérifier les étapes suivantes.'};
SPEC.decoup={form:'p2',intro:'Recopie ton découpage. Masque : 255.255.255.x ou /xx. Chaque calcul est vérifié, et ton plan sert ensuite pour les étapes suivantes.'};
/* ---------- labs 11 à 14 (exos.js) : contrôles décrits dans les données (step.v), forme {b:[boîtes], quiz} ---------- */
const nTok=w=>{const c=/^[a-z]/.test(w)&&/\d/.test(w)?canonIf(w):null;return c||w};
const mt2=(t,pat)=>{const T=t.map(nTok),e=pat.toLowerCase().split(' ').map(nTok);return T.length>=e.length&&e.every((w,i)=>w==='*'||(/^[\d.\/]+$/.test(w)?T[i]===w:P(T[i],w,1)))};
function rKey(C,r){if(r==='ospf')return Object.keys(C.rtr).find(x=>x.startsWith('ospf'));return C.rtr[r]?r:null}
function ctxL(C,c){if(c==='g')return C.g;const i=c.indexOf(':'),k=c.slice(0,i),v=c.slice(i+1);
 if(k==='if')return IFL(C,canonIf(v));if(k==='rtr'){const kk=rKey(C,v);return kk?C.rtr[kk]:[]}if(k==='ln')return C.ln[v]||[];if(k==='pool'){const p=C.pool[v.toUpperCase()];return p?p.l:[]}return[]}
function ctxFix(c){if(c==='g')return'';const i=c.indexOf(':'),k=c.slice(0,i),v=c.slice(i+1);
 return k==='if'?`interface ${v} · `:k==='rtr'?`router ${v==='ospf'?'ospf 1':v} · `:k==='ln'?(v==='con'?'line console 0 · ':'line vty 0 4 · '):k==='pool'?`ip dhcp pool ${v} · `:''}
const clsP=a=>a<2147483648?8:a<3221225472?16:24;
const wild=c=>c.w!=null?` ${c.w}`:'';
function xPorts(C,c){return c.p.map(pp=>{const pc=canonIf(pp),lab=`${fIf(pc)} → VLAN ${c.id}`,pv=portVlan(C,pc),mode=last(IFL(C,pc),'switchport mode'),trunk=mode&&P(mode.t[2],'trunk',1),fix=`interface ${pc} · switchport mode access · switchport access vlan ${c.id}`;
 if(!pv)return NC(lab,'Je ne vois pas ce port : colle show vlan brief (ou show running-config du switch).',true);
 if(trunk)return KO(lab,'Ce port est en mode trunk : un PC se branche sur un port access.',fix);
 if(pv.v===c.id)return C.ifs[pc]&&C.ifs[pc].l.length&&!mode?KO(lab+' : mode access manquant','Le port est dans le bon VLAN, mais sans switchport mode access il reste en mode « dynamique » et pourrait devenir un trunk.',`interface ${pc} · switchport mode access`):OK(lab);
 if(pv.v==null)return KO(lab,'Ce port n’apparaît dans aucun VLAN de show vlan brief (trunk ou éteint ?).',fix);
 if(pv.v===1)return KO(lab,'Le port est encore dans le VLAN 1 (default) : il n’a pas été affecté.',fix);
 return KO(`${fIf(pc)} est dans le VLAN ${pv.v}`,`Il doit être dans le VLAN ${c.id} : son PC se retrouve coupé de son service.`,`interface ${pc} · switchport access vlan ${c.id}`)})}
function xVlan(C,c){const src=C.vb&&C.vb[c.id]?C.vb[c.id]:C.vl[c.id],fix=`vlan ${c.id} · name ${c.n}`,lab=`VLAN ${c.id} ${c.n}`;
 if(!src)return C.vb?KO(lab,'Ce VLAN n’existe pas sur ce switch'+(c.w?` : ${c.w}`:'.'),fix):NC(lab,'Sur un switch 2960, les VLAN ne sont pas dans show running-config (ils sont rangés à part, dans vlan.dat) : colle aussi show vlan brief.',true);
 if(!src.name||/^VLAN0*\d+$/i.test(src.name))return KO(`VLAN ${c.id} sans nom`,`Il a le nom par défaut : donne-lui le nom ${c.n}.`,fix);
 if(src.name.toUpperCase()!==c.n.toUpperCase())return KO(`VLAN ${c.id} nommé « ${src.name} »`,`La consigne demande le nom ${c.n}.`,fix);
 return OK(lab)}
function xTrunk(C,c){const ic=canonIf(c.i),mode=last(IFL(C,ic),'switchport mode'),fix=`interface ${ic} · switchport mode trunk`;
 if(mode&&P(mode.t[2],'trunk',1))return OK(`${fIf(ic)} en mode trunk`);
 if(mode)return KO(`${fIf(ic)} en mode ${mode.t[2]}`,'Un port access ne transporte qu’un seul VLAN : ce lien doit être un trunk'+(c.w?` (${c.w})`:'.'),fix);
 if(C.vb){for(const id in C.vb)if(C.vb[id].ports.includes(ic))return KO(`${fIf(ic)} en access (VLAN ${id})`,'Un port access ne transporte qu’un seul VLAN : ce lien doit être un trunk.',fix);
  if(!C.cfg)return OK(`${fIf(ic)} absent de show vlan brief : c’est bien un trunk`)}
 return KO(`${fIf(ic)} en mode trunk`,`Je ne vois pas switchport mode trunk sur ${fIf(ic)}`+(c.w?` : ${c.w}`:'.'),fix)}
function xIp(C,c){const ic=canonIf(c.i),a=ifAddr(C,ic),want=ipN(c.a),p=pMask(c.m),fix=`interface ${ic} · ip address ${c.a} ${c.m}`,lab=fIf(ic)+(c.lab?` (${c.lab})`:'');
 if(!a)return KO(`${lab} : adresse IP`,'Pas d’adresse IP sur cette interface.',fix);
 if(a.ip!==want)return KO(`${lab} : ${ipS(a.ip)}`,`L’adresse attendue est ${c.a}${a.ip!=null&&p!=null&&netOf(a.ip,p)!==netOf(want,p)?' : ton adresse n’est même pas dans le bon réseau':''}.`,fix);
 if(a.p!=null&&a.p!==p)return KO(`${lab} : masque ${mS(a.p)}`,`Le masque attendu est ${c.m} (/${p}) : tous les équipements d’un même réseau ont le même masque.`,fix);
 return OK(`${lab} : ${c.a}${a.p!=null?' '+mS(a.p):''}`)}
function xUp(C,c){const ic=canonIf(c.i),st=ifState(C,ic,!!c.sw),fix=`interface ${ic} · no shutdown`;
 if(st==='up')return OK(`${fIf(ic)} active`);
 if(st==='down')return KO(`${fIf(ic)} : up / down`,'Allumée, mais le lien en face ne répond pas : vérifie le câble et l’interface de l’autre côté'+(/^s/.test(ic)?' (et clock rate côté DCE).':'.'));
 return KO(`${fIf(ic)} éteinte`,st==='shut'?'Elle est en shutdown (administratively down).':'Je ne vois pas no shutdown : les interfaces d’un routeur (et l’interface VLAN d’un switch) sont éteintes par défaut.',fix)}
function xSub(C,c){const par=canonIf(c.i),gw=ipN(c.a),p=pMask(c.m),S={net:netOf(gw,p),p},fix=`interface ${par}.${c.id} · encapsulation dot1Q ${c.id} · ip address ${c.a} ${c.m}`;
 const cand=Object.keys(C.ifs).concat(Object.keys(C.ib)).filter(k=>k.startsWith(par+'.'));
 const sc=cand.find(k=>{const e=last(IFL(C,k),'encapsulation dot1q');return e&&+e.t[2]===c.id})||(C.ifs[par+'.'+c.id]||C.ib[par+'.'+c.id]?par+'.'+c.id:null);
 if(!sc)return[KO(`Sous-interface du VLAN ${c.id}`,`Je ne trouve pas ${fIf(par)}.${c.id}.`,fix)];
 const it=[],e=last(IFL(C,sc),'encapsulation dot1q');
 if(C.ifs[sc]){if(!e)it.push(KO(`${fIf(sc)} : encapsulation`,`Il manque encapsulation dot1Q ${c.id} : sans elle, la sous-interface ne sait pas quel VLAN elle traite (et IOS refuse son adresse IP).`,`encapsulation dot1Q ${c.id}`));
  else if(+e.t[2]!==c.id)it.push(KO(`${fIf(sc)} : dot1Q ${e.t[2]}`,`Le numéro après dot1Q doit être celui du VLAN (${c.id}) : c’est l’étiquette des trames de ce VLAN sur le trunk.`,`encapsulation dot1Q ${c.id}`));
  else it.push(OK(`${fIf(sc)} : encapsulation dot1Q ${c.id}`))}
 const a=ifAddr(C,sc);
 if(!a)it.push(KO(`${fIf(sc)} : adresse IP`,`Il manque l’adresse de passerelle du VLAN ${c.id}.`,`ip address ${c.a} ${c.m}`));
 else if(a.ip!==gw)it.push(KO(`${fIf(sc)} : ${ipS(a.ip)}`,`Elle doit être la passerelle des PC du VLAN ${c.id} : ${c.a}${inS(a.ip,S)?'':' (ton adresse n’est même pas dans le réseau du VLAN)'}.`,`ip address ${c.a} ${c.m}`));
 else if(a.p!=null&&a.p!==p)it.push(KO(`${fIf(sc)} : masque ${mS(a.p)}`,`Il doit être ${c.m}, le même que celui des PC du VLAN.`,`ip address ${c.a} ${c.m}`));
 else it.push(OK(`${fIf(sc)} : ${c.a}${a.p!=null?' '+mS(a.p):''}`));
 const b=C.ib[sc];if(b&&!(b.st==='up'&&b.pr==='up'))it.push(KO(`${fIf(sc)} : ${b.st} / ${b.pr}`,`La sous-interface suit l’état de ${fIf(par)} : allume-la (no shutdown) et vérifie le trunk côté switch.`));
 return it}
function xLine(C,c){const L=ctxL(C,c.c),pats=[].concat(c.p),hit=L.find(x=>pats.some(pt=>mt2(x.t,pt))),lab=c.lab||pats[0];
 if(c.no)return hit?KO(c.lab||`« ${hit.r.join(' ')} » à retirer`,c.w||'Cette ligne ne doit pas être là.',c.fix||(ctxFix(c.c)+'no '+hit.r.join(' '))):OK(c.okl||`Pas de « ${pats[0]} »`);
 return hit?OK(lab,c.ok||''):KO(lab,c.w||'Ligne absente.',c.fix||(ctxFix(c.c)+pats[0]))}
function xCover(C,c){const lab=c.lab||`Réseau ${c.n} annoncé`,proto=c.r.split(' ')[0],fix=c.fix||`router ${c.r==='ospf'?'ospf 1':c.r} · network ${c.n}${wild(c)}${proto==='ospf'?' area '+(c.area||'0'):''}`;
 let k=rKey(C,c.r);
 if(!k){const o=Object.keys(C.rtr).find(x=>x.startsWith(proto+' '));
  if(o&&proto==='eigrp')return[KO(`router ${o} au lieu de router ${c.r}`,`Le numéro d’AS doit être le même sur tous les routeurs (${c.r.split(' ')[1]}) : sinon ils ne deviennent jamais voisins.`,`no router ${o} · router ${c.r}`)];
  return[KO(`router ${c.r==='ospf'?'ospf':c.r}`,`Je ne trouve pas la section router ${c.r==='ospf'?'ospf':c.r}.`,`router ${c.r==='ospf'?'ospf 1':c.r}`)]}
 const ipA=ipN(c.a),st=stmts(C.rtr[k]),it=[];
 const s=st.find(y=>{if(y.n==null)return false;let w=y.w;if(proto==='eigrp'&&w!=null&&w>=HALF)w=T32-1-w;
  if(proto==='rip'||w==null){const p=clsP(ipA);return netOf(ipA,p)===netOf(y.n,p)}
  if(w>=HALF)return false;const p=wp(w);return p!=null&&netOf(ipA,p)===netOf(y.n,p)});
 if(proto==='ospf')st.filter(y=>y.w!=null&&y.w>=HALF).forEach(y=>it.push(KO(y.raw,'OSPF attend un masque générique (wildcard) : l’inverse du masque, 0.0.0.x, pas 255.255.255.x.',fix)));
 if(!s)it.push(KO(lab,`Aucune ligne network ne couvre ${c.a} : ${proto.toUpperCase()} n’annonce pas ce réseau (et ne cherche pas de voisin sur cette interface).`,fix));
 else if(proto==='ospf'&&s.area!==(c.area||'0')&&s.area!=='0.0.0.0')it.push(KO(`${lab} : area ${s.area||'?'}`,'Tous les routeurs sont dans la zone 0 : avec une autre zone, ils ne deviennent pas voisins sur ce lien.',fix));
 else it.push(OK(`${lab} : ${s.raw}`));
 return it}
function xRoute(C,c){const rs=routesOf(C),N=ipN(c.n),M=ipN(c.m),lab=c.lab||`Route ${c.n} ${c.m}`,fix=`ip route ${c.n} ${c.m} ${c.nh||c.ifc}`;
 const r=rs.find(x=>x.net===N&&(x.mask===M||x.p===mp(M)));
 if(!r){const near=rs.find(x=>x.net===N);return KO(lab,near?`Tu as une route vers ${c.n} mais avec le masque ${near.mask!=null?ipS(near.mask):'?'} : il doit être ${c.m}.`:(c.w||'Route absente : ce routeur ne sait pas où envoyer les paquets vers ce réseau.'),fix)}
 if(c.nh&&r.nh!==ipN(c.nh)&&!(c.ifc&&r.ifc===canonIf(c.ifc)))return KO(`${lab} via ${r.nh!=null?ipS(r.nh):fIf(r.ifc)}`,`Le prochain saut doit être ${c.nh} : l’adresse du routeur voisin, sur le réseau qui vous relie (pas ta propre adresse, ni un réseau lointain).`,fix);
 if(!c.nh&&c.ifc&&r.ifc!==canonIf(c.ifc)&&r.nh==null)return KO(`${lab} via ${fIf(r.ifc)}`,`La sortie doit être ${fIf(canonIf(c.ifc))}.`,fix);
 return OK(`${lab} via ${r.nh!=null?ipS(r.nh):fIf(r.ifc)}`)}
function xRt(C,c){const lab=c.lab||`Route ${c.code} vers ${c.n}`;
 if(!C.rt.length)return NC(lab,'Colle aussi show ip route pour que je vérifie la table de routage (facultatif).');
 const h=C.rt.find(x=>x.code[0]===c.code[0]&&x.net===ipN(c.n));return h?OK(lab):KO(lab,c.w||`Pas de ligne ${c.code} pour ${c.n} dans show ip route : ce réseau n’est pas (encore) appris. Attends quelques secondes et relance, puis vérifie les lignes network des routeurs.`)}
function xNbr(C,c){const n=c.p==='eigrp'?C.eig.length:C.full,lab=`${c.n} voisin${c.n>1?'s':''} ${c.p==='eigrp'?'EIGRP':'OSPF'}`;
 if(!n)return NC(lab,`Colle aussi ${c.p==='eigrp'?'show ip eigrp neighbors':'show ip ospf neighbor'} pour vérifier les voisins (facultatif).`);
 return n>=c.n?OK(`${n} voisin${n>1?'s':''} ${c.p==='eigrp'?'EIGRP':'OSPF (FULL)'}`):KO(`${n} voisin${n>1?'s':''} sur ${c.n}`,'Il manque un voisin : vérifie les lignes network des deux côtés du lien'+(c.p==='eigrp'?', le même numéro d’AS':', la même zone')+', et que l’interface est up / up.')}
function xSb(C,c){const ic=canonIf(c.i),x=stby(C,ic)[c.g],fx=`interface ${ic} · standby ${c.g} ip ${c.ip}`,it=[];
 if(!x){const sb=stby(C,ic),g2=Object.keys(sb).find(g=>sb[g].ip===ipN(c.ip));return[KO(`HSRP groupe ${c.g} sur ${fIf(ic)}`,g2!=null?`Tu as utilisé le groupe ${g2} : la consigne demande le groupe ${c.g} (le même numéro sur les deux routeurs).`:`Aucune commande standby ${c.g} sur ${fIf(ic)}.`,fx)]}
 it.push(x.ip===ipN(c.ip)?OK(`standby ${c.g} ip ${c.ip}`):KO(`standby ${c.g} ip ${x.ip!=null?ipS(x.ip):'?'}`,`L’adresse virtuelle doit être ${c.ip} (la passerelle des PC), la même sur les deux routeurs.`,fx));
 if(c.pri!=null){const pr=x.pri==null?100:x.pri;it.push(c.pri>100?(pr>100?OK(`Priorité ${pr}`):KO(`Priorité ${pr}${x.pri==null?' (par défaut)':''}`,'Elle doit être plus haute que 100 (valeur par défaut de l’autre routeur) pour que ce routeur soit actif.',`standby ${c.g} priority ${c.pri}`)):(pr<=100?OK(`Priorité ${pr}${x.pri==null?' (par défaut)':''}`):KO(`Priorité ${pr}`,'Ce routeur est le secours : sa priorité doit rester plus basse que celle du routeur principal.',`no standby ${c.g} priority`)))}
 if(c.pre)it.push(x.pre?OK(`standby ${c.g} preempt`):KO('preempt manquant','Sans preempt, ce routeur ne reprend pas le rôle actif quand il revient après une panne.',`standby ${c.g} preempt`));
 if(c.st&&C.sb.length){const b=C.sb.find(y=>y.grp===c.g);if(b)it.push(b.st===c.st?OK(`show standby brief : ${b.st}`):KO(`show standby brief : ${b.st}`,`Ce routeur devrait être ${c.st==='active'?'actif (Active)':'en secours (Standby)'} : vérifie les priorités et preempt.`))}
 return it}
function xPool(C,c){const pools=Object.values(C.pool),it=[],fix=`ip dhcp pool ${c.name} · network ${c.net} ${c.m} · default-router ${c.gw}${c.dns?' · dns-server '+c.dns:''}`;
 if(!pools.length)return[KO(`Pool DHCP ${c.name}`,'Aucun ip dhcp pool dans ce que tu as collé.',fix)];
 const pv=pools.map(pp=>{const n=last(pp.l,'network'),d=last(pp.l,'default-router'),s=last(pp.l,'dns-server');return{nm:pp.name,n:n?ipN(n.t[1]):null,p:n?pMask(n.t[2]):null,d:d?ipN(d.t[1]):null,s:s?ipN(s.t[1]):null}});
 const N=ipN(c.net),p=pMask(c.m),Q=pv.find(x=>x.n===N)||pv.find(x=>x.nm.toUpperCase()===c.name.toUpperCase());
 if(!Q)return[KO(`Pool pour ${c.net}`,`Aucun pool ne distribue le réseau ${c.net}.`,fix)];
 if(Q.n==null)it.push(KO(`Pool ${Q.nm} : network`,'Il manque la ligne network (le réseau à distribuer).',`network ${c.net} ${c.m}`));
 else if(Q.n!==N||Q.p!==p)it.push(KO(`Pool ${Q.nm} : network ${ipS(Q.n)}${Q.p!=null?' '+mS(Q.p):''}`,`Le pool doit correspondre au réseau ${c.net} ${c.m} : sinon le serveur ne répond pas aux clients de ce LAN.`,`network ${c.net} ${c.m}`));
 else it.push(OK(`Pool ${Q.nm} : network ${c.net} ${c.m}`));
 it.push(Q.d===ipN(c.gw)?OK(`default-router ${c.gw}`):KO(Q.d==null?'default-router manquant':`default-router ${ipS(Q.d)}`,`Les clients doivent recevoir leur passerelle, ${c.gw} (option 3) : sinon ils ne sortent pas de leur réseau.`,`default-router ${c.gw}`));
 if(c.dns)it.push(Q.s===ipN(c.dns)?OK(`dns-server ${c.dns}`):KO(Q.s==null?'dns-server manquant':`dns-server ${ipS(Q.s)}`,`Le serveur DNS à donner est ${c.dns} (option 6).`,`dns-server ${c.dns}`));
 return it}
function xExcl(C,c){const ex=fnd(C.g,'ip dhcp excluded-address').filter(L=>L.t[0]==='ip').map(L=>[ipN(L.t[3]),L.t[4]!=null?ipN(L.t[4]):ipN(L.t[3])]).filter(x=>x[0]!=null);
 const a=ipN(c.a),b=ipN(c.b||c.a),miss=[];for(let x=a;x<=b;x++)if(!ex.some(([u,v])=>x>=u&&x<=v))miss.push(x);
 const lab=c.lab||(c.b?`${c.a} à ${c.b} exclues`:`${c.a} exclue`),fix=`ip dhcp excluded-address ${c.a}${c.b?' '+c.b:''}`;
 return !miss.length?OK(lab):KO(lab,(!ex.length?'Aucune commande ip dhcp excluded-address.':`Pas exclue${miss.length>1?'s':''} : ${miss.length>3?`${ipS(miss[0])} … ${ipS(miss[miss.length-1])} (${miss.length} adresses)`:miss.map(ipS).join(', ')}.`)+' '+(c.w||'Le serveur pourrait distribuer ces adresses déjà prises (conflit d’adresse).'),fix)}
function xAcl(C,c){const acl=fnd(C.g,'access-list').filter(L=>L.t[0]==='access-list'&&L.t[1]===String(c.l));const fix=`access-list ${c.l} permit ${c.n} ${c.w}`;
 if(!acl.length)return KO(`access-list ${c.l}`,`Je ne trouve aucune ligne access-list ${c.l}${c.why?' : '+c.why:'.'}`,fix);
 const perm=acl.filter(L=>P(L.t[2],'permit',2)).map(L=>L.t[3]==='any'?{n:0,w:T32-1}:P(L.t[3],'host',2)?{n:ipN(L.t[4]),w:0}:{n:ipN(L.t[3]),w:L.t[4]!=null?ipN(L.t[4]):0});
 if(perm.some(x=>x.w>=HALF&&x.w!==T32-1))return KO(`access-list ${c.l} : masque`,'Une liste de contrôle d’accès prend un masque générique (0.0.0.x), pas le masque de sous-réseau.',fix);
 const S={net:ipN(c.n),p:wp(ipN(c.w))},ok=perm.some(x=>{const p=wp(x.w);return x.n!=null&&p!=null&&p<=S.p&&netOf(S.net,p)===netOf(x.n,p)});
 return ok?OK(`access-list ${c.l} autorise ${c.n}/${S.p}`):KO(`access-list ${c.l} : ${c.n}/${S.p} absent`,'Ces adresses ne sont pas autorisées par la liste : elles ne seront pas traduites.',fix)}
function xPCs(C,c){const L=(c.L||[]).map(([n,ip,m,gw])=>({n,ip:ipN(ip),p:pMask(m),gw:ipN(gw)})),D=(c.dh||[]).map(([n,net,m,gw,dns])=>({n,S:{net:ipN(net),p:pMask(m)},gw:ipN(gw),dns:dns?ipN(dns):null}));
 const pcs=C.pc.filter(p=>p.ip!=null);if(!pcs.length)return[NC('Configuration IP des PC','Je ne trouve aucune adresse : colle la sortie de ipconfig (ou une ligne « IP / masque / passerelle » par PC).',true)];
 const it=[],seen={};
 pcs.forEach(p=>{const lab=`PC ${ipS(p.ip)}`;
  if(ipS(p.ip).startsWith('169.254.')){it.push(KO(lab+' (169.254.x.x)',D.length?'Adresse APIPA : le PC n’a reçu aucune réponse DHCP. Vérifie le pool (network), l’agent de relais (ip helper-address) et que le PC est bien en mode DHCP, puis ipconfig /renew.':'Adresse automatique (APIPA) : le PC n’a pas d’IP fixe. IP Configuration › Static, puis saisis l’adresse.'));return}
  if(seen[p.ip])return;seen[p.ip]=1;const sub=[];
  const e=L.find(x=>x.ip===p.ip),d=!e&&D.find(x=>inS(p.ip,x.S));
  if(e){if(p.mask==null)sub.push('masque non trouvé');else if(mp(p.mask)!==e.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(e.p)}`);
   if(p.gw==null)sub.push(`pas de passerelle (attendu ${ipS(e.gw)})`);else if(p.gw!==e.gw)sub.push(`passerelle ${ipS(p.gw)} au lieu de ${ipS(e.gw)}`);
   it.push(sub.length?KO(`${e.n} (${ipS(p.ip)})`,sub.join(' ; ')+'.','Desktop › IP Configuration › Static'):OK(`${e.n} : ${ipS(p.ip)}, masque et passerelle justes`));return}
  if(d&&d.dns===p.ip){it.push(OK(`${ipS(p.ip)} : le serveur DNS (adresse fixe)`));return}
  if(d){if(p.mask==null||mp(p.mask)!==d.S.p)sub.push(`masque ${p.mask!=null?ipS(p.mask):'?'} au lieu de ${mS(d.S.p)}`);
   if(p.gw!==d.gw)sub.push(p.gw==null?`pas de passerelle (attendu ${ipS(d.gw)}) : vérifie default-router dans le pool`:`passerelle ${ipS(p.gw)} au lieu de ${ipS(d.gw)} : vérifie default-router dans le pool`);
   if(d.dns!=null&&!p.man&&p.dns!==d.dns)sub.push(p.dns==null?`DNS absent (attendu ${ipS(d.dns)}) : utilise ipconfig /all, et vérifie dns-server dans le pool`:`DNS ${ipS(p.dns)} au lieu de ${ipS(d.dns)}`);
   it.push(sub.length?KO(`${d.n} (${ipS(p.ip)})`,sub.join(' ; ')+'.'):OK(`${d.n} : ${ipS(p.ip)} reçue par DHCP, passerelle${d.dns!=null&&!p.man?' et DNS':''} justes`));return}
  const near=L.filter(x=>netOf(x.ip,x.p)===netOf(p.ip,x.p));
  it.push(KO(lab,near.length?`Cette adresse n’est pas dans le plan. Sur ce réseau : ${near.map(x=>`${x.n} = ${ipS(x.ip)}`).join(', ')}.`:'Cette adresse n’est dans aucun réseau de la consigne.','Desktop › IP Configuration'))});
 const want=L.length+D.length;if(c.all!==false&&pcs.length<want)it.push(NC(`${pcs.length} PC vérifié${pcs.length>1?'s':''} sur ${want}`,'Colle aussi ipconfig des autres PC pour tout vérifier.'));
 return it}
function xPing(C,c){const d=ipN(c.d),g=C.ping.filter(x=>x.dst===d&&(c.s==null||x.src==null||x.src===ipN(c.s))),lab=c.lab||`ping ${c.d}`;
 if(!g.length)return NC(lab,c.need?`Ajoute ce test : ping ${c.d} (colle la sortie complète, avec la ligne du début).`:'Pas trouvé dans ce que tu as collé (facultatif).',!!c.need);
 const good=g.some(x=>x.ok>0);
 if(c.x===false)return good?KO(lab+' : répond',c.w||'Ce ping ne devrait pas répondre ici.'):OK(lab+' : échec attendu',c.ok||'');
 return good?OK(lab+' : réponse'):KO(lab+' : pas de réponse',c.w||'Vérifie dans l’ordre : l’adresse, le masque et la passerelle du PC, puis les interfaces et les routes des routeurs. Le 1er paquet peut se perdre (ARP) : relance le ping.')}
function xChk(C,c,dev){switch(c.k){
 case 'host':return[cHost(C,c.v||dev)];case 'base':return cBase(C,c.v||dev,{});case 'saved':return[saveItem(C)];
 case 'vlan':return[xVlan(C,c)];case 'acc':return xPorts(C,c);case 'trunk':return[xTrunk(C,c)];
 case 'ip':return[xIp(C,c)];case 'up':return[xUp(C,c)];case 'sub':return xSub(C,c);case 'line':return[xLine(C,c)];
 case 'cover':return xCover(C,c);case 'route':return[xRoute(C,c)];case 'rt':return[xRt(C,c)];case 'nbr':return[xNbr(C,c)];
 case 'sb':return xSb(C,c);case 'pool':return xPool(C,c);case 'excl':return[xExcl(C,c)];case 'acl':return[xAcl(C,c)];
 case 'pcs':return xPCs(C,c);case 'ping':return[xPing(C,c)];}return[]}
const XK={cfg:[null,null],vb:['la sortie de show vlan brief et de show running-config',H_VB],ib:['la sortie de show ip interface brief',H_IB],
 rt:['la sortie de show ip route','Sur le routeur (#) : <code>show ip route<\/code>, copie et colle ici (tu peux ajouter show running-config).'],
 sb:['la sortie de show standby brief et de show running-config','Sur le routeur (#) : <code>show standby brief<\/code> puis <code>show running-config<\/code>, copie et colle ici.'],
 nat:['la sortie de show ip nat translations (et de show running-config)','Fais d’abord le ping demandé depuis le PC, puis tout de suite sur le routeur (#) : <code>show ip nat translations<\/code>. Ajoute <code>show running-config<\/code>.']};
const XS={};
function xSpec(sid,id,vi){const D=(window.ECF_DATA||[]).find(x=>x.id===sid),st=D&&D.steps.find(x=>x.id===id),pv=st&&st.pannes&&st.pannes[vi||0]&&st.pannes[vi||0].v,k=sid+':'+id+(pv?':'+(vi||0):'');if(k in XS)return XS[k];const v=pv||(st&&st.v);if(!v)return XS[k]=null;
 const boxes=(v.b||[]).map(b=>b.t==='pc'?Object.assign(pcb(b.id,b.lab,b.opt),{c:b.c}):Object.assign(cfg(b.id,b.lab||b.dev,b.what||(XK[b.t||'cfg']||[])[0]||undefined,b.help||(XK[b.t||'cfg']||[])[1]||undefined),{c:b.c,dev:b.dev,opt:!!b.opt}));
 return XS[k]={intro:v.intro,quiz:v.quiz,boxes,run:(X,box)=>boxes.forEach(b=>box(b.id,b.dev||(b.lab||'PC'),C=>{
  if(b.dev&&!C.cfg&&!C.vb&&!Object.keys(C.ib).length&&!C.rt.length&&!C.sb.length&&!C.nat.length&&!C.ping.length)return needC(C);
  const seen={},out=[];b.c.forEach(ch=>xChk(C,ch,b.dev).forEach(r=>{if(!seen[r.t]){seen[r.t]=1;out.push(r)}}));return out}))}}
const xHas=(sid,id)=>{const D=(window.ECF_DATA||[]).find(x=>x.id===sid),st=D&&D.steps.find(x=>x.id===id);return !!(st&&(st.v||(st.pannes&&st.pannes.some(p=>p.v))))};
const specOf=(sid,id,vi)=>xHas(sid,id)?xSpec(sid,id,vi):/^l\d/.test(sid)?labSpec(sid,id):specS(sid,id);
const labSpec=(sid,id)=>{const s=(window.ECF_DATA||[]).find(x=>x.id===sid),st=s&&s.steps.find(x=>x.id===id);return st&&st.chk?(st._spec||(st._spec=genSpec(st))):null};
const specS=(sid,id)=>SPEC[(sid==='s2'&&id==='nat')?'nat':id]&&((sid==='s1')===['plan','cab','swbase','vlan','pc','rbase','intervlan','hsrp','verif','p1','p2','p3'].includes(id))?SPEC[id]:null;

/* ---------- labs d'1 heure : vérification générique, décrite dans data_labs.js (champ chk de chaque étape) ----------
   chk = {intro, quiz, dev:[{h, what, help, opt, base, vty, ifs, svi, vlans, acc, trunk, subs, routes, rip, ospf, eigrp,
          dhcp, nat, hsrp, sb, rtNeed, state, save}], pcs:[{n,ip,p,gw}] | dhcp:[{net,p,gw,dns,ex}], pcsLab, pcsOpt, ping, pingWhy} */
const G_=x=>typeof x==='string'?ipN(x):x;
function gIfs(C,ifs){const it=[];(ifs||[]).forEach(([c,ip,p,o])=>{o=o||{};const want=G_(ip),S={net:netOf(want,p),p},a=ifAddr(C,c),lab=`${fIf(c)}${o.lab?' ('+o.lab+')':''}`,fix=`interface ${c} · ip address ${ipS(want)} ${mS(p)}`;
  if(!a)it.push(KO(`${lab} : adresse IP`,'Pas d’adresse IP sur cette interface.',fix));
  else if(a.p!=null&&a.p!==p)it.push(KO(`${lab} : masque ${mS(a.p)}`,`Il doit être ${mS(p)} (/${p}), comme dans la consigne.`,fix));
  else if(a.ip===want)it.push(OK(`${lab} : ${ipS(a.ip)}${a.p!=null?' '+mS(a.p):''}`));
  else it.push(KO(`${lab} : ${ipS(a.ip)}`,`La consigne demande ${ipS(want)}${hostOk(a.ip,S)?' (ton adresse est dans le bon réseau, mais les PC et l’autre routeur attendent celle-là)':' : ton adresse n’est même pas dans le bon réseau'}.`,fix));
  if(o.noup)return;const st=ifState(C,c);
  if(st==='up')it.push(OK(`${fIf(c)} active (up)`));
  else if(st==='down')it.push(KO(`${fIf(c)} : up / down`,c[0]==='s'?'Allumée, mais la liaison ne monte pas : câble série, et clock rate côté DCE.':'Allumée, mais rien au bout : vérifie le câble.'));
  else it.push(KO(`${fIf(c)} éteinte`,st==='shut'?'Elle est en shutdown (administratively down).':'Je ne vois pas no shutdown : les interfaces d’un routeur sont éteintes par défaut.',`interface ${c} · no shutdown`));
  if(o.dce){const b=C.ib[c];it.push(fnd(IFL(C,c),'clock rate').length||(C.ctl[c]&&C.ctl[c].clk)||(b&&b.st==='up'&&b.pr==='up')?OK(`${fIf(c)} : clock rate (côté DCE)`):KO(`${fIf(c)} : clock rate`,'Ce routeur est côté DCE : c’est lui qui donne l’horloge de la liaison série. Sans clock rate, elle reste up / down.',`interface ${c} · clock rate 128000`))}
  if(o.dte&&fnd(IFL(C,c),'clock rate').length)it.push(KO(`${fIf(c)} : clock rate côté DTE`,'Ce routeur est côté DTE : IOS refuse la commande (« This command applies only to DCE interfaces »).'))});return it}
function gVlans(C,vl){return(vl||[]).map(([id,nom])=>{const src=C.vb&&C.vb[id]?C.vb[id]:C.vl[id];
  if(!src)return C.vb?KO(`VLAN ${id} ${nom}`,'Ce VLAN n’existe pas sur ce switch.',`vlan ${id} · name ${nom}`):NC(`VLAN ${id} ${nom}`,'Sur un 2960, les VLAN ne sont pas dans show running-config : colle aussi show vlan brief.',true);
  if(!src.name||/^VLAN0*\d+$/i.test(src.name))return KO(`VLAN ${id} sans nom`,`Donne-lui le nom ${nom}.`,`vlan ${id} · name ${nom}`);
  if(src.name.toUpperCase()!==nom.toUpperCase())return KO(`VLAN ${id} nommé « ${src.name} »`,`La consigne demande ${nom}.`,`vlan ${id} · name ${nom}`);
  return OK(`VLAN ${id} ${nom}`)})}
function gAcc(C,acc){const it=[];Object.keys(acc||{}).forEach(c=>{const v=acc[c],lab=`${fIf(c)} → VLAN ${v}`,pv=portVlan(C,c),mode=last(IFL(C,c),'switchport mode'),fix=`interface ${c} · switchport mode access · switchport access vlan ${v}`;
  if(!pv)it.push(NC(lab,'Je ne vois pas ce port : colle show vlan brief.',true));
  else if(mode&&P(mode.t[2],'trunk',1))it.push(KO(lab,'Ce port est en trunk : un PC se branche sur un port access.',fix));
  else if(pv.v===v)it.push(C.ifs[c]&&C.ifs[c].l.length&&!mode?KO(lab+' : mode access manquant','Bon VLAN, mais sans switchport mode access le port reste « dynamique ».',`interface ${c} · switchport mode access`):OK(lab));
  else if(pv.v===1)it.push(KO(lab,'Le port est encore dans le VLAN 1 (default).',fix));
  else if(pv.v==null)it.push(KO(lab,'Ce port n’apparaît dans aucun VLAN de show vlan brief (trunk ou éteint ?).',fix));
  else it.push(KO(`${fIf(c)} est dans le VLAN ${pv.v}`,`Il doit être dans le VLAN ${v}.`,`interface ${c} · switchport access vlan ${v}`))});return it}
function gTrunk(C,c){const mode=last(IFL(C,c),'switchport mode');
  if(mode&&P(mode.t[2],'trunk',1))return OK(`${fIf(c)} en mode trunk`);
  if(C.vb){for(const id in C.vb)if(C.vb[id].ports.includes(c))return KO(`${fIf(c)} en access (VLAN ${id})`,'Un port access ne transporte qu’un VLAN : ce lien doit être un trunk.',`interface ${c} · switchport mode trunk`);if(!C.cfg)return OK(`${fIf(c)} absent de show vlan brief : c’est un trunk`)}
  return KO(`${fIf(c)} en mode trunk`,`Je ne vois pas switchport mode trunk sur ${fIf(c)}.`,`interface ${c} · switchport mode trunk`)}
function gSvi(C,o){const it=[],c='vlan'+(o.vlan||1),a=ifAddr(C,c),want=G_(o.ip),fix=`interface vlan ${o.vlan||1} · ip address ${ipS(want)} ${mS(o.p)} · no shutdown`;
  it.push(!a?KO(`Interface VLAN ${o.vlan||1} : adresse`,'Le switch n’a pas d’adresse de gestion.',fix):a.ip!==want||(a.p!=null&&a.p!==o.p)?KO(`Interface VLAN ${o.vlan||1} : ${ipS(a.ip)}${a.p!=null?' '+mS(a.p):''}`,`La consigne demande ${ipS(want)} ${mS(o.p)}.`,fix):OK(`Interface VLAN ${o.vlan||1} : ${ipS(want)}`));
  const st=ifState(C,c,false);it.push(st==='up'||(st==null&&C.run)?OK(`Interface VLAN ${o.vlan||1} active`):KO(`Interface VLAN ${o.vlan||1} éteinte`,'L’interface VLAN d’un switch est éteinte par défaut : no shutdown.',`interface vlan ${o.vlan||1} · no shutdown`));
  const g=last(C.g,'ip default-gateway'),gw=G_(o.gw);it.push(g&&ipN(g.t[2])===gw?OK(`ip default-gateway ${ipS(gw)}`):KO('Passerelle du switch',g?`${g.t[2]} au lieu de ${ipS(gw)}.`:'Sans ip default-gateway, le switch ne peut pas répondre à un poste d’un autre réseau.',`ip default-gateway ${ipS(gw)}`));return it}
function gVty(C){const v=C.ln.vty;if(!v)return[KO('Lignes VTY (accès à distance)','Je ne trouve pas line vty.','line vty 0 15 · password cisco · login')];const p=last(v,'password');
  return[p?OK('Mot de passe VTY'):KO('Mot de passe VTY','Dans line vty, il manque password.','password cisco'),v.some(L=>L.t.length===1&&P(L.t[0],'login',3))?OK('login sur les lignes VTY'):KO('login sur les lignes VTY','Sans login, le mot de passe n’est pas demandé (et sans mot de passe, Telnet est refusé).','login')]}
function gSubs(C,o){const par=o.par||'g0/0',it=[],st=ifState(C,par);
  it.push(st==='up'?OK(`${fIf(par)} active`):KO(`${fIf(par)} éteinte`,'Les sous-interfaces suivent l’état de l’interface physique : no shutdown sur elle.',`interface ${par} · no shutdown`));
  o.l.forEach(([id,ip,p])=>{const want=G_(ip),v={id,gw:want,net:netOf(want,p),p};
   const cand=Object.keys(C.ifs).concat(Object.keys(C.ib)).filter(c=>c.startsWith(par+'.'));const c=cand.find(c=>{const e=last(IFL(C,c),'encapsulation dot1q');return e&&+e.t[2]===id})||(C.ifs[par+'.'+id]||C.ib[par+'.'+id]?par+'.'+id:null);
   const fix=`interface ${par}.${id} · encapsulation dot1Q ${id} · ip address ${ipS(want)} ${mS(p)}`;
   if(!c){it.push(KO(`Sous-interface du VLAN ${id}`,`Je ne trouve pas ${fIf(par)}.${id} (ni de sous-interface en dot1Q ${id}).`,fix));return}
   const e=last(IFL(C,c),'encapsulation dot1q');
   if(C.ifs[c])it.push(!e?KO(`${fIf(c)} : encapsulation`,`Il manque encapsulation dot1Q ${id}.`,`encapsulation dot1Q ${id}`):+e.t[2]!==id?KO(`${fIf(c)} : dot1Q ${e.t[2]}`,`Le numéro après dot1Q doit être celui du VLAN (${id}).`,`encapsulation dot1Q ${id}`):OK(`${fIf(c)} : encapsulation dot1Q ${id}`));
   const a=ifAddr(C,c);it.push(!a?KO(`${fIf(c)} : adresse`,`Il manque l’adresse de passerelle du VLAN ${id}.`,`ip address ${ipS(want)} ${mS(p)}`):a.ip!==want||(a.p!=null&&a.p!==p)?KO(`${fIf(c)} : ${ipS(a.ip)}${a.p!=null?' '+mS(a.p):''}`,`Elle doit être ${ipS(want)} ${mS(p)}, la passerelle des PC du VLAN ${id}.`,`ip address ${ipS(want)} ${mS(p)}`):OK(`${fIf(c)} : ${ipS(want)}`))});return it}
function gRoutes(C,list){const rs=routesOf(C),it=[];if(!rs.length&&!C.rt.length)return[KO('Routes statiques','Je ne trouve aucune commande ip route.',list.map(([n,p,nh])=>`ip route ${n} ${mS(p)} ${nh}`).join(' · '))];
  rs.filter(x=>x.p!=null&&x.net!=null&&netOf(x.net,x.p)!==x.net).forEach(x=>it.push(KO(x.raw,`IOS la refuse (« Inconsistent address and mask ») : le réseau est ${ipS(netOf(x.net,x.p))}.`)));
  const good=rs.filter(x=>x.p!=null&&x.net!=null&&netOf(x.net,x.p)===x.net);
  list.forEach(([n,p,nh,o])=>{o=o||{};const D={net:G_(n),p},NH=G_(nh),lab=`Route vers ${cidr(D)}`,fix=o.def?`ip route 0.0.0.0 0.0.0.0 ${nh}`:`ip route ${ipS(D.net)} ${mS(p)} ${nh}`;
   const b=good.filter(x=>x.p<=p&&netOf(D.net,x.p)===x.net).sort((a,c)=>c.p-a.p)[0];
   if(!b){it.push(KO(lab,'Aucune route ne couvre ce réseau : le routeur ne sait pas où envoyer ces paquets.',fix));return}
   if(o.def&&b.p!==0){it.push(KO(`${lab} : route précise`,'La consigne demande une route par défaut (0.0.0.0 0.0.0.0) à la place.',fix));return}
   const via=b.nh!=null?ipS(b.nh):fIf(b.ifc);
   it.push(b.nh===NH||(o.ifc&&b.ifc===o.ifc)?OK(`${lab} : via ${via}${b.p===0?' (route par défaut)':''}`):KO(`${lab} : via ${via}`,`Le prochain saut doit être l’adresse du routeur voisin, de l’autre côté de la liaison : ${nh}.`,fix))});return it}
function gNets(C,kind,nets){const k=Object.keys(C.rtr).find(x=>x.startsWith(kind));const it=[];
  if(!k)return[KO(`router ${kind}`,`Je ne trouve pas router ${kind}.`,kind==='ospf'?'router ospf 1':`router eigrp ${nets.as||1}`)];
  if(kind==='eigrp'&&nets.as&&k.split(' ')[1]!==String(nets.as))it.push(KO(k,`La consigne demande le numéro ${nets.as} : avec des numéros différents, les routeurs ne deviennent pas voisins.`,`router eigrp ${nets.as}`));else it.push(OK(`router ${k}`));
  const st=stmts(C.rtr[k]).map(y=>kind==='eigrp'&&y.w!=null&&y.w>=HALF?{...y,w:T32-1-y.w}:y);
  if(kind==='ospf')st.filter(y=>y.w!=null&&y.w>=HALF).forEach(y=>it.push(KO(y.raw,'OSPF attend un masque générique (0.0.0.x), pas 255.255.255.x.')));
  (nets.l||nets).forEach(([n,p])=>{const N=G_(n),s=st.find(y=>{if(y.n==null)return false;if(y.w==null)return kind!=='ospf'&&netOf(N,24)===netOf(y.n,24);if(y.w>=HALF)return false;const q=wp(y.w);return q!=null&&q<=p&&netOf(N,q)===netOf(y.n,q)}),fix=`network ${ipS(N)} ${wS(p)}${kind==='ospf'?' area 0':''}`,lab=`${ipS(N)}/${p} annoncé`;
   if(!s)it.push(KO(lab,'Aucune ligne network ne couvre ce réseau.',fix));else if(kind==='ospf'&&s.area!=='0'&&s.area!=='0.0.0.0')it.push(KO(`${lab} : area ${s.area||'?'}`,'Tous les routeurs sont dans la zone 0.',fix));else it.push(OK(`${lab} : ${s.raw}`))});
  if(kind==='eigrp'){const L=C.rtr[k];it.push(fnd(L,'no auto-summary').length?OK('no auto-summary'):C.run?NC('no auto-summary','Je ne la vois pas : tape-la quand même.'):KO('no auto-summary manquant','Sans elle, EIGRP peut résumer tes sous-réseaux en un seul réseau de classe.','no auto-summary'))}
  return it}
function gRip(C,nets){const rip=C.rtr.rip;if(!rip)return[KO('router rip','Je ne trouve pas router rip.','router rip · version 2 · network '+nets[0])];const it=[];
  it.push(fnd(rip,'version 2').length?OK('version 2'):KO('version 2 manquante','RIP v1 n’envoie pas les masques.','version 2'));
  const have=fnd(rip,'network').map(L=>ipN(L.t[1])).filter(x=>x!=null);
  nets.forEach(n=>{const N=G_(n),cl=netOf(N,N<HALF?8:N<3221225472?16:24);it.push(have.some(h=>netOf(h,N<HALF?8:N<3221225472?16:24)===cl)?OK(`network ${ipS(cl)}`):KO(`network ${ipS(cl)}`,'RIP annonce les réseaux par classe : ce réseau n’est pas annoncé.',`network ${ipS(cl)}`))});
  const bad=fnd(rip,'passive-interface').map(L=>canonIf(L.t.slice(1).join(''))).filter(c=>c&&c[0]==='s');if(bad.length)it.push(KO(`passive-interface ${fIf(bad[0])}`,'En passive, RIP n’envoie plus rien vers l’autre routeur.',`no passive-interface ${bad[0]}`));
  return it}
function gDhcp(C,list){const it=[],pools=Object.values(C.pool);
  const ex=fnd(C.g,'ip dhcp excluded-address').filter(L=>L.t[0]==='ip').map(L=>[ipN(L.t[3]),L.t[4]!=null?ipN(L.t[4]):ipN(L.t[3])]).filter(x=>x[0]!=null);const isEx=x=>ex.some(([a,b])=>x>=a&&x<=b);
  list.forEach(d=>{const N=G_(d.net),gw=G_(d.gw),dns=d.dns?G_(d.dns):null,S={net:N,p:d.p};
   if(d.ex){const a=G_(d.ex[0]),b=G_(d.ex[1]),miss=[];for(let x=a;x<=b;x++)if(!isEx(x))miss.push(x);it.push(miss.length?KO(`${ipS(a)} à ${ipS(b)} exclues`,`Pas exclues : ${miss.length>3?ipS(miss[0])+' … '+ipS(miss[miss.length-1]):miss.map(ipS).join(', ')}.`,`ip dhcp excluded-address ${ipS(a)} ${ipS(b)}`):OK(`${ipS(a)} à ${ipS(b)} exclues`))}
   const pv=pools.map(pp=>{const n=last(pp.l,'network'),r=last(pp.l,'default-router'),s=last(pp.l,'dns-server');return{nm:pp.name,n:n?ipN(n.t[1]):null,p:n?pMask(n.t[2]):null,r:r?ipN(r.t[1]):null,s:s?ipN(s.t[1]):null}});
   const Q=pv.find(x=>x.n===N)||pv.find(x=>x.n!=null&&inS(x.n,S))||(d.name&&pv.find(x=>x.nm.toUpperCase()===d.name.toUpperCase()));
   const fixAll=`ip dhcp pool ${d.name||'NOM'} · network ${ipS(N)} ${mS(d.p)} · default-router ${ipS(gw)}${dns?' · dns-server '+ipS(dns):''}`;
   if(!Q){it.push(KO(`Pool pour ${cidr(S)}`,pools.length?'Aucun pool ne distribue ce réseau.':'Aucun ip dhcp pool sur ce routeur.',fixAll));return}
   it.push(Q.n===N&&Q.p===d.p?OK(`Pool ${Q.nm} : network ${cidr(S)}`):KO(`Pool ${Q.nm} : network`,`Le pool doit être network ${ipS(N)} ${mS(d.p)} (le réseau de l’interface du routeur).`,`network ${ipS(N)} ${mS(d.p)}`));
   it.push(Q.r===gw?OK(`default-router ${ipS(gw)}`):KO(Q.r==null?`Pool ${Q.nm} : default-router manquant`:`Pool ${Q.nm} : default-router ${ipS(Q.r)}`,`Les clients doivent recevoir leur passerelle : ${ipS(gw)}.`,`default-router ${ipS(gw)}`));
   if(dns)it.push(Q.s===dns?OK(`dns-server ${ipS(dns)}`):KO(Q.s==null?`Pool ${Q.nm} : dns-server manquant`:`Pool ${Q.nm} : dns-server ${ipS(Q.s)}`,`Le serveur DNS demandé est ${ipS(dns)}.`,`dns-server ${ipS(dns)}`))});return it}
function gNat(C,o){const it=[],io=c=>{const L=IFL(C,c).filter(L=>L.t[0]==='ip'&&P(L.t[1],'nat',2)&&L.t.length===3).pop();return L?(P(L.t[2],'inside',2)?'inside':P(L.t[2],'outside',2)?'outside':null):null};
  (o.in||[]).concat(o.out?[o.out]:[]).forEach(c=>{const w=c===o.out?'outside':'inside',v=io(c);it.push(v===w?OK(`${fIf(c)} : ip nat ${w}`):KO(`${fIf(c)} : ip nat ${w}`,v?`Marquée « ${v} » : c’est l’inverse (inside = côté privé, outside = côté Internet).`:w==='inside'?'Le réseau privé arrive par cette interface : marque-la inside.':'L’interface vers le fournisseur doit être marquée outside.',`interface ${c} · ip nat ${w}`))});
  const gl=fnd(C.g,'ip nat inside source').filter(L=>L.t[0]==='ip');
  (o.stat||[]).forEach(([l,g])=>{const L=gl.find(x=>P(x.t[4]||'','static',2)&&ipN(x.t[5])===G_(l)),fix=`ip nat inside source static ${l} ${g}`;
   it.push(!L?KO(`NAT statique ${l} → ${g}`,'Il manque la traduction fixe de ce serveur.',fix):ipN(L.t[6])!==G_(g)?KO(`NAT statique ${l} → ${L.t[6]}`,`L’adresse publique demandée est ${g}.`,fix):OK(`NAT statique ${l} → ${g}`))});
  if(o.pat){const n=gl.find(x=>x.t.some(y=>P(y,'list',2)));let list='1';
   if(!n)it.push(KO('Règle PAT (ip nat inside source list)','Il manque la règle qui traduit les postes.',`ip nat inside source list 1 interface ${o.out} overload`));
   else{const li=n.t.findIndex(x=>P(x,'list',2));list=n.t[li+1];const ii=n.t.findIndex(x=>P(x,'interface',3)),ifc=ii>0?canonIf(n.t.slice(ii+1).filter(x=>!P(x,'overload',2)).join('')):null;
    if(ifc!==o.out)it.push(KO('Traduction vers l’interface publique',`La règle doit utiliser l’adresse de ${fIf(o.out)} (interface ${o.out}).`,`ip nat inside source list ${list} interface ${o.out} overload`));
    it.push(n.t.some(x=>P(x,'overload',2))?OK(`PAT : list ${list} interface ${fIf(o.out)} overload`):KO('overload manquant','Sans overload, une seule adresse privée à la fois : la PAT partage l’adresse publique grâce aux ports.',`ip nat inside source list ${list} interface ${o.out} overload`))}
   const perm=fnd(C.g,'access-list').filter(L=>L.t[0]==='access-list'&&L.t[1]===list&&P(L.t[2],'permit',2)).map(L=>L.t[3]==='any'?{n:0,w:T32-1}:{n:ipN(L.t[3]),w:L.t[4]!=null?ipN(L.t[4]):0});
   o.pat.forEach(([nn,p])=>{const N=G_(nn),ok=perm.some(x=>x.n!=null&&(x.w<HALF||x.w===T32-1)&&wp(x.w)!=null&&wp(x.w)<=p&&netOf(N,wp(x.w))===netOf(x.n,wp(x.w)));
    perm.filter(x=>x.w>=HALF&&x.w!==T32-1).length&&!it.some(i=>i.t==='Masque de l’access-list')&&it.push(KO('Masque de l’access-list','Une access-list prend un masque générique (0.0.0.x), pas le masque de sous-réseau.'));
    it.push(ok?OK(`${ipS(N)}/${p} dans la liste ${list}`):KO(`${ipS(N)}/${p} dans la liste ${list}`,'Ces adresses ne sont pas dans la liste : elles ne sont pas traduites.',`access-list ${list} permit ${ipS(N)} ${wS(p)}`))})}
  return it}
function gHsrp(C,o){const it=[],sb=stby(C,o.c),x=sb[o.g],vip=G_(o.vip);
  if(!x){const g2=Object.keys(sb).find(g=>sb[g].ip===vip);return[KO(`standby ${o.g} sur ${fIf(o.c)}`,g2!=null?`Tu as utilisé le groupe ${g2} : il faut le groupe ${o.g}, le même sur les deux routeurs.`:`Aucune commande standby ${o.g} sur ${fIf(o.c)}.`,`interface ${o.c} · standby ${o.g} ip ${ipS(vip)}${o.act?` · standby ${o.g} priority 150 · standby ${o.g} preempt`:''}`)]}
  it.push(x.ip===vip?OK(`standby ${o.g} ip ${ipS(vip)}`):KO(`standby ${o.g} ip ${x.ip!=null?ipS(x.ip):'?'}`,`L’adresse virtuelle doit être la passerelle des PC : ${ipS(vip)}.`,`standby ${o.g} ip ${ipS(vip)}`));
  const pr=x.pri==null?100:x.pri;
  if(o.act){it.push(pr>100?OK(`priorité ${pr}`):KO(`priorité ${pr}${x.pri==null?' (par défaut)':''}`,'Plus haute que 100 (valeur par défaut de l’autre routeur), pour être le routeur actif.',`standby ${o.g} priority 150`));it.push(x.pre?OK(`standby ${o.g} preempt`):KO('preempt manquant','Sans preempt, ce routeur ne reprend pas le rôle actif quand il revient après une panne.',`standby ${o.g} preempt`))}
  else if(pr>100)it.push(KO(`priorité ${pr}`,'Le routeur de secours doit garder une priorité plus basse que le routeur principal.',`no standby ${o.g} priority`));
  return it}
function gState(C,list){return list.map(([c,w])=>{const st=ifState(C,c,/^(fa|g0\/[12])/.test(c)&&!C.ifs[c]);return st===w||(w==='up'&&st==null&&C.run)?OK(`${fIf(c)} ${w==='up'?'up':'éteinte'}`):KO(`${fIf(c)} : ${st==='shut'?'administratively down':st==='down'?'up / down':'état inconnu'}`,w==='up'?'Elle doit être active.':'Elle doit être éteinte (shutdown).',`interface ${c} · ${w==='up'?'no ':''}shutdown`)})}
function gRt(C,need){if(!C.rt.length)return[NC('show ip route','Colle aussi la sortie de show ip route pour que je vérifie les routes apprises.',true)];
  return need.map(([code,n,p])=>{const N=G_(n),r=C.rt.find(x=>x.code[0]===code[0]&&x.net===N&&(x.p==null||x.p===p));return r?OK(`Route ${code} vers ${ipS(N)}/${p}`):KO(`Route ${code} vers ${ipS(N)}/${p}`,code==='C'?'Réseau directement connecté absent : l’interface est-elle active ?':`Le routeur n’a pas appris ce réseau${code==='O'?' par OSPF':code==='R'?' par RIP':code==='D'?' par EIGRP':''}. Vérifie les lignes network et les voisins.`)})}
function gSb(C,o){const r=C.sb.find(x=>x.grp===o.g);if(!r)return[NC('show standby brief','Colle la sortie de show standby brief.',true)];return[r.st===o.st?OK(`show standby : ${r.st === 'active'?'Active':'Standby'} (groupe ${o.g})`):KO(`show standby : ${r.st}`,`Ce routeur devrait être ${o.st==='active'?'Active':'Standby'}.${o.st==='active'?' Priorité plus haute et preempt ?':''}`)]}
function chkDev(C,d){if(!C.cfg&&!Object.keys(C.ib).length&&!C.vb&&!C.rt.length&&!C.sb.length&&!Object.keys(C.ctl).length)return needC(C);
  let it=[];if(d.base){const b=cBase(C,d.h);it=b.slice(0,b.length-1)}else if(C.host||C.cfg)it.push(cHost(C,d.h));
  if(d.vty)it.push(...gVty(C));
  if(d.ifs)it.push(...gIfs(C,d.ifs));
  if(d.svi)it.push(...gSvi(C,d.svi));
  if(d.vlans)it.push(...gVlans(C,d.vlans));
  if(d.acc)it.push(...gAcc(C,d.acc));
  if(d.trunk)d.trunk.forEach(c=>it.push(gTrunk(C,c)));
  if(d.subs)it.push(...gSubs(C,d.subs));
  if(d.routes)it.push(...gRoutes(C,d.routes));
  if(d.rip)it.push(...gRip(C,d.rip));
  if(d.ospf)it.push(...gNets(C,'ospf',d.ospf));
  if(d.eigrp)it.push(...gNets(C,'eigrp',d.eigrp));
  if(d.dhcp)it.push(...gDhcp(C,d.dhcp));
  if(d.nat)it.push(...gNat(C,d.nat));
  if(d.hsrp)it.push(...gHsrp(C,d.hsrp));
  if(d.state)it.push(...gState(C,d.state));
  if(d.rtNeed)it.push(...gRt(C,d.rtNeed));
  if(d.sb)it.push(...gSb(C,d.sb));
  if(d.save)it.push(saveItem(C));
  return it}
function chkPCs(C,k){const it=[],pcs=C.pc.filter(p=>p.ip);
  if(k.pcs||k.dhcp){if(!pcs.length)it.push(NC('Configuration IP des PC','Colle la sortie de ipconfig (ou une ligne « IP / masque / passerelle » par PC).',!k.pingOnly));
   pcs.forEach(p=>{const lab=`PC ${ipS(p.ip)}`;
    if(ipS(p.ip).startsWith('169.254.')){it.push(KO(lab,k.dhcp?'Adresse 169.254.x.x : le PC n’a reçu aucune réponse DHCP. Vérifie le pool et ip dhcp excluded-address, puis ipconfig /renew.':'Adresse automatique 169.254.x.x : mets une IP fixe (IP Configuration › Static).'));return}
    if(k.dhcp){const d=k.dhcp.find(d=>inS(p.ip,{net:G_(d.net),p:d.p}));if(!d){it.push(KO(lab,'Cette adresse n’est dans aucun réseau distribué par le DHCP : le PC est-il en DHCP ?'));return}
     const sub=[],ex=d.ex?[G_(d.ex[0]),G_(d.ex[1])]:null;if(ex&&p.ip>=ex[0]&&p.ip<=ex[1])sub.push('adresse dans la plage exclue : elle ne vient pas du DHCP (PC encore en IP fixe ?)');
     if(p.mask!=null&&mp(p.mask)!==d.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(d.p)}`);if(p.gw!==G_(d.gw))sub.push(`passerelle ${p.gw!=null?ipS(p.gw):'absente'} au lieu de ${d.gw}`);if(d.dns&&p.dns!=null&&p.dns!==G_(d.dns))sub.push(`DNS ${ipS(p.dns)} au lieu de ${d.dns}`);
     it.push(sub.length?KO(lab,sub.join(' ; ')+'.'):OK(`${lab} : reçue du DHCP, passerelle${d.dns&&p.dns!=null?' et DNS':''} justes`));if(d.dns&&p.dns==null)it.push(NC(`${lab} : DNS`,'Tape ipconfig /all pour voir le serveur DNS.'));return}
    const e=k.pcs.find(x=>G_(x.ip)===p.ip)||k.pcs.find(x=>inS(p.ip,{net:netOf(G_(x.ip),x.p),p:x.p}));
    if(!e){it.push(KO(lab,'Cette adresse n’est dans aucun réseau de la consigne.'));return}
    const sub=[];if(G_(e.ip)!==p.ip)sub.push(`la consigne donne ${e.ip} à ${e.n}`);if(p.mask==null)sub.push('masque non trouvé');else if(mp(p.mask)!==e.p)sub.push(`masque ${ipS(p.mask)} au lieu de ${mS(e.p)}`);
    if(p.gw==null)sub.push(`pas de passerelle (attendu ${e.gw})`);else if(p.gw!==G_(e.gw))sub.push(`passerelle ${ipS(p.gw)} au lieu de ${e.gw}`);
    it.push(sub.length?KO(`${lab} (${e.n})`,sub.join(' ; ')+'.','Desktop › IP Configuration › Static'):OK(`${e.n} ${ipS(p.ip)} : masque et passerelle justes`))});
   const want=(k.pcs||[]).length;if(want&&pcs.length&&pcs.length<want)it.push(NC(`${pcs.length} PC vérifié${pcs.length>1?'s':''} sur ${want}`,'Colle aussi ipconfig des autres PC.'))}
  C.ping.filter(g=>g.dst!=null).forEach(g=>it.push(g.ok>0?OK(`ping ${ipS(g.dst)} : réponse`):KO(`ping ${ipS(g.dst)} : pas de réponse`,k.pingWhy||'Vérifie dans l’ordre : adresse et passerelle du PC, état des interfaces (show ip interface brief), puis les routes. Le 1er paquet peut se perdre (ARP) : relance.')));
  if(k.ping&&!C.ping.length)it.push(NC('Tests ping',`Ajoute ${k.ping} (la sortie complète, avec « Pinging… »).`,true));
  return it}
function genSpec(st){const k=st.chk;if(!k)return null;const boxes=(k.dev||[]).map(d=>Object.assign(cfg('d_'+d.h,d.lab||d.h,d.what,d.help),{opt:!!d.opt}));
  if(k.pcs||k.dhcp||k.ping)boxes.push(pcb('pcs',k.pcsLab||'PC : ipconfig, puis tes ping',k.pcsOpt));
  return{intro:k.intro,quiz:k.quiz,boxes,run:(X,box)=>{(k.dev||[]).forEach(d=>box('d_'+d.h,d.lab||d.h,C=>chkDev(C,d)));if(k.pcs||k.dhcp||k.ping)box('pcs','PC',C=>chkPCs(C,k))}}}

/* ---------- moteur : lit les réponses, lance les contrôles ---------- */
function run(sid,step,vi){const sp=specOf(sid,step.id,vi),A=R.a[sid+':'+step.id]||{},pl=plan(sid),B={},G=[];
 (sp.boxes||[]).forEach(b=>{const t=(A.b||{})[b.id];B[b.id]=t&&t.trim()?parse(t):null});
 const X={B,A,pl,vi:vi||0};let newPlan=null;
 if(sp.form){const r=(sp.form==='p1'?vP1:vP2)(A.f||{});G.push(...r.groups);newPlan=r.plan}
 if(sp.quiz)G.push({h:'Questions de contrôle',items:sp.quiz.map((q,i)=>{const c=(A.q||{})[i];return c==null?NC(q.q,'Pas encore répondu.',true):+c===q.a?OK(q.q,`${q.o[q.a]} : ${q.w}`):KO(q.q,`Tu as choisi « ${q.o[c]} ». Bonne réponse : ${q.o[q.a]} : ${q.w}`)})});
 const box=(id,h,fn)=>{const b=sp.boxes.find(x=>x.id===id),C=B[id];if(!C){if(!b.opt)G.push({h,items:[NC('Case vide',`Colle ici ${b.what||'ta réponse'} pour que je vérifie.`,true)]});return}G.push({h,items:fn(C)})};
 if(sp.run)sp.run(X,box,G);
 const items=G.reduce((a,g)=>a.concat(g.items),[]);
 const ok=items.some(x=>x.s===1)&&!items.some(x=>x.s===0||(x.s===2&&x.req));
 return{groups:G,ok,plan:newPlan,own:!!R.p[sid]}}

/* ---------- exemples de ce qu'il faut coller (autre réseau : ne donne pas la réponse) ---------- */
const EXS={
run:`R-EXEMPLE#show running-config
Building configuration...
!
hostname R-EXEMPLE
!
enable secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0
!
interface GigabitEthernet0/0
 ip address 10.5.5.254 255.255.255.0
 duplex auto
!
interface Serial0/0/0
 ip address 10.9.9.1 255.255.255.252
 clock rate 128000
!
line con 0
 password 7 0822455D0A16
 login
!
end`,
vlan:`SW-EXEMPLE#show vlan brief

VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/3, Fa0/4, Fa0/5, Fa0/6
50   COMPTA                           active    Fa0/1, Fa0/2
1002 fddi-default                     active

SW-EXEMPLE#show running-config
Building configuration...
!
hostname SW-EXEMPLE
!
interface FastEthernet0/1
 switchport access vlan 50
 switchport mode access
!
end`,
ib:`R-EXEMPLE#show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     10.5.5.254      YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  administratively down down
Serial0/0/0            10.9.9.1        YES manual up                    up`,
route:`R-EXEMPLE#show ip route
Gateway of last resort is not set

     10.0.0.0/8 is variably subnetted, 4 subnets, 3 masks
C       10.5.5.0/24 is directly connected, GigabitEthernet0/0
L       10.5.5.254/32 is directly connected, GigabitEthernet0/0
C       10.9.9.0/30 is directly connected, Serial0/0/0
S       10.6.6.0/24 [1/0] via 10.9.9.2`,
ctl:`R-EXEMPLE#show controllers s0/0/0
Interface Serial0/0/0
Hardware is PowerQUICC MPC860
DCE V.35, clock rate 128000`,
pc:`C:\\>ipconfig

FastEthernet0 Connection:(default port)

   Link-local IPv6 Address.........: FE80::201:42FF:FE5A:1
   IPv4 Address....................: 10.5.5.1
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.5.5.254

C:\\>ping 10.5.5.2

Pinging 10.5.5.2 with 32 bytes of data:

Reply from 10.5.5.2: bytes=32 time<1ms TTL=128
Reply from 10.5.5.2: bytes=32 time<1ms TTL=128

(sans copier-coller, une ligne par PC : 10.5.5.1 / 255.255.255.0 / 10.5.5.254)`,
nat:`C:\\>ping 198.51.100.1

Pinging 198.51.100.1 with 32 bytes of data:

Reply from 198.51.100.1: bytes=32 time=2ms TTL=126

R-EXEMPLE#show ip nat translations
Pro  Inside global     Inside local       Outside local      Outside global
icmp 203.0.113.9:1     10.5.5.1:1         198.51.100.1:1     198.51.100.1:1`};
function exKind(b){if(b.id==='tr'||/nat translations/.test(b.what||''))return 'nat';if(/^(pcs?|srv)$/.test(b.id))return 'pc';const w=b.what||'';
 return /vlan brief/.test(w)?'vlan':/interface brief/.test(w)?'ib':/show ip route/.test(w)&&!/running/.test(w)?'route':/controllers/.test(w)?'ctl':'run'}
const exHTML=b=>`<details class="ecf-exm"><summary>Voir un exemple de ce qu’il faut coller<\/summary><pre>${esc(EXS[exKind(b)])}<\/pre><p class="ecf-msg">Exemple sur un autre réseau (adresses 10.x) : il montre la forme, ne recopie pas ces valeurs.<\/p><\/details>`;

/* ---------- affichage ---------- */
const css=document.createElement('style');
css.textContent=`
#atelier .ecf-vf{border:2px solid var(--fg);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
#atelier .ecf-vf .ecf-lab{margin:0}
#atelier .ecf-vbox{display:flex;flex-direction:column;gap:4px}
#atelier .ecf-vbox b.l{font-size:15px}
#atelier .ecf-vbox .h{font-size:13.5px;color:var(--muted);line-height:1.5}
#atelier .ecf-vbox code,#atelier .ecf-res code{font-family:var(--f-mono);font-size:.92em;background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:0 5px;overflow-wrap:anywhere}
#atelier .ecf-vf textarea{width:100%;box-sizing:border-box;min-height:120px;font:13px/1.45 var(--f-mono);padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--sunk);color:var(--fg);resize:vertical}
#atelier .ecf-fs{border:1px solid var(--line);border-radius:8px;padding:8px 10px 10px;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;min-width:0}
#atelier .ecf-fs legend{font-weight:600;font-size:14px;padding:0 4px}
#atelier .ecf-fs input[type=text]{font-size:15px;padding:8px 9px}
#atelier .ecf-quiz{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:0;min-width:0}
#atelier .ecf-quiz legend{font-weight:600;font-size:14.5px;padding:0 4px}
#atelier .ecf-quiz label{flex-direction:row;align-items:center;gap:8px;font-size:15px;color:var(--fg);padding:4px 0;cursor:pointer}
#atelier .ecf-exm summary{cursor:pointer;font-size:13.5px;color:var(--muted)}
#atelier .ecf-exm pre{margin:6px 0;font:12.5px/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:8px 10px;overflow-x:auto;white-space:pre}
#atelier .ecf-res{display:flex;flex-direction:column;gap:8px}
#atelier .ecf-res h5{margin:6px 0 0;font-size:14.5px}
#atelier .ecf-res ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
#atelier .ecf-res li{display:flex;gap:10px;align-items:flex-start;border-radius:8px;padding:7px 10px;line-height:1.45;font-size:14.5px;overflow-wrap:anywhere}
#atelier .ecf-res li .m{font:700 16px var(--f-mono);flex:none;width:16px;text-align:center}
#atelier .ecf-res li.ok{border:2px solid var(--fg)}
#atelier .ecf-res li.ko{border:2px dashed var(--fg);background:var(--sunk)}
#atelier .ecf-res li.nc{border:1px dotted var(--muted);color:var(--fg)}
#atelier .ecf-res li .fx{display:inline-block;margin-top:3px}
#atelier .ecf-sum{margin:0;font-weight:700;font-size:16px;border-radius:8px;padding:8px 12px}
#atelier .ecf-sum.ok{border:2px solid var(--fg)}
#atelier .ecf-sum.ko{border:2px dashed var(--fg)}
#atelier .vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
#atelier .ecf-res li.ok,#atelier .ecf-sum.ok{border-color:var(--ok);background:var(--okbg)}
#atelier .ecf-res li.ko,#atelier .ecf-sum.ko{border-color:var(--ko)}
`;
document.head.appendChild(css);
function formHTML(kind,f){const inp=(k,lab,ph)=>`<label><span>${lab}<\/span><input type="text" data-f="${k}" value="${esc(f[k]||'')}" placeholder="${esc(ph||'')}" autocomplete="off" autocapitalize="off" spellcheck="false"><\/label>`;
 if(kind==='p1')return P1D.v.map(v=>`<fieldset class="ecf-fs"><legend>VLAN ${v.id} · ${cap(v.nom)}<\/legend>${inp(`v${v.id}net`,'Réseau','172.18.x.x')}${inp(`v${v.id}mask`,'Masque','255.255.x.x ou /xx')}${inp(`v${v.id}gw`,'Passerelle (routeur)')}${inp(`v${v.id}pc1`,PCN[v.id]+'1')}${inp(`v${v.id}pc2`,PCN[v.id]+'2')}<\/fieldset>`).join('');
 return Object.keys(NEED).map(k=>`<fieldset class="ecf-fs"><legend>${ROWL[k]}${NEED[k]>2?` (${NEED[k]} postes)`:''}<\/legend>${inp(k+'net','Réseau','192.168.40.x')}${inp(k+'mask','Masque','255.255.255.x ou /xx')}${inp(k+'first','1re utilisable')}${inp(k+'last','Dernière utilisable')}${inp(k+'bc','Broadcast')}<\/fieldset>`).join('')+
  `<fieldset class="ecf-fs"><legend>Adresses attribuées<\/legend>${AT2.map(([k,l])=>inp(k,l)).join('')}<\/fieldset>`}
function quizHTML(key,qs,ans){return qs.map((q,i)=>`<fieldset class="ecf-quiz"><legend>${i+1}. ${esc(q.q)}<\/legend>${q.o.map((o,j)=>`<label><input type="radio" name="vq-${esc(key)}-${i}" data-q="${i}" value="${j}" ${+ans[i]===j&&ans[i]!=null?'checked':''}> ${esc(o)}<\/label>`).join('')}<\/fieldset>`).join('')}
function resHTML(r){const all=r.groups.reduce((a,g)=>a.concat(g.items),[]),n=[0,1,2].map(s=>all.filter(x=>x.s===s).length);
 const lab=['Erreur','Juste','À compléter'],cls=['ko','ok','nc'],mk=['✗','✓','?'];
 return `<div class="ecf-res" role="status"><p class="ecf-sum ${r.ok?'ok':'ko'}">${r.ok?'✓ Tout est juste':'✗ Pas encore'} · ${n[1]} juste${n[1]>1?'s':''}${n[0]?` · ${n[0]} erreur${n[0]>1?'s':''}`:''}${n[2]?` · ${n[2]} à compléter`:''}<\/p>
 ${r.groups.map(g=>`${g.h?`<h5>${esc(g.h)}<\/h5>`:''}<ul>${g.items.map(x=>`<li class="${cls[x.s]}"><span class="m" aria-hidden="true">${mk[x.s]}<\/span><span><span class="vh">${lab[x.s]} : <\/span><b>${esc(x.t)}<\/b>${x.w?`<br>${esc(x.w)}`:''}${x.fix?`<br><span class="fx">À taper : <code>${esc(x.fix)}<\/code><\/span>`:''}<\/span><\/li>`).join('')}<\/ul>`).join('')}
 ${r.note?`<p class="ecf-msg">${r.note}<\/p>`:''}<\/div>`}
function html(sid,step,vi,ex){const sp=specOf(sid,step.id,vi);if(!sp)return'';const key=sid+':'+step.id,A=R.a[key]||{};const r=A.done&&!ex?run(sid,step,vi):null;
 if(r&&sp.form)r.note=r.plan?'Plan enregistré : les étapes suivantes sont vérifiées avec <strong>ton<\/strong> plan.':(R.p[sid]?'Ce plan a des erreurs : les étapes suivantes restent vérifiées avec ton dernier plan juste.':'Ce plan a des erreurs : en attendant, les étapes suivantes sont vérifiées avec le plan de l’exemple.');
 const usesPlan=!sp.form&&!sp.quiz||sp.boxes;
 const pnote=sid[0]==='s'&&usesPlan&&!sp.form&&step.id!=='cab'&&step.id!=='swbase'?`<p class="ecf-msg">${R.p[sid]?'Vérifié avec ton plan d’adressage (étape 1).':'Vérifié avec le plan de l’exemple corrigé : valide ton plan à l’étape 1 pour que j’utilise le tien.'}<\/p>`:'';
 return `<div class="ecf-vf"><p class="ecf-lab">Vérifier ma réponse<\/p><p class="ecf-msg" style="margin:0">${sp.intro||'Colle ce que tu as fait dans Packet Tracer : je te dis ce qui est juste, ce qui est faux, pourquoi, et quoi taper.'}<\/p>
 ${sp.form?formHTML(sp.form,A.f||{}):''}${sp.quiz?quizHTML(key,sp.quiz,A.q||{}):''}
 ${(sp.boxes||[]).map(b=>`<div class="ecf-vbox"><b class="l">${esc(b.lab)}${b.opt?' <em class="ecf-msg">(facultatif)<\/em>':''}<\/b><span class="h">${b.help}<\/span>${exHTML(b)}<textarea data-box="${b.id}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${esc(b.lab)}" placeholder="Colle ici…">${esc((A.b||{})[b.id]||'')}<\/textarea><\/div>`).join('')}
 ${pnote}<div class="ecf-hbtns"><button class="btn primary" data-a="vf">Vérifier ma réponse<\/button>${A.done||Object.keys(A.b||{}).length||Object.keys(A.f||{}).length?'<button class="btn" data-a="vfclr">Effacer<\/button>':''}<\/div>
 ${r?resHTML(r):''}${ex&&A.done?`<p class="ecf-sum" role="status">✓ Réponse enregistrée${A.n>1?` (${A.n} fois)`:''} · mode examen : le corrigé s’affiche quand tu termines l’examen.<\/p>`:''}<\/div>`}
function collect(card){const A={b:{},f:{},q:{}};card.querySelectorAll('.ecf-vf [data-box]').forEach(t=>A.b[t.dataset.box]=t.value);card.querySelectorAll('.ecf-vf [data-f]').forEach(t=>A.f[t.dataset.f]=t.value);card.querySelectorAll('.ecf-vf input[data-q]:checked').forEach(x=>A.q[x.dataset.q]=+x.value);return A}
const meta=o=>({n:o.n||0,okAt:o.okAt||0});
function keep(sid,id,card){const k=sid+':'+id,A=Object.assign(collect(card),meta(R.a[k]||{}));A.done=0;R.a[k]=A;save()}
function check(sid,step,vi,card,ex){const k=sid+':'+step.id,A=Object.assign(collect(card),meta(R.a[k]||{}));A.done=1;A.n++;R.a[k]=A;const r=run(sid,step,vi);if(r.ok&&!A.okAt)A.okAt=A.n;if(!ex)try{window.TSSRRes&&TSSRRes(!!r.ok,'lab:'+k)}catch(e){}if(r.plan&&r.ok)R.p[sid]=r.plan;save();if(!ex)toCarnet(sid,step,r);return r}
/* Erreurs vers le Carnet d'erreurs (errAdd du fragment) : une entrée par ✗, regroupée si elle revient. */
function toCarnet(sid,step,r){if(typeof window.TSSRErrAdd!=='function')return;const D=(window.ECF_DATA||[]).find(x=>x.id===sid);if(!D)return;const i=D.steps.findIndex(x=>x.id===step.id);
 r.groups.forEach(g=>g.items.filter(x=>x.s===0).forEach(x=>{try{window.TSSRErrAdd({k:'ecf',lab:sid+':'+step.id,cmd:(g.h&&!x.t.startsWith(g.h)&&!(g.h==='PC'&&/^PC /.test(x.t))?g.h+' · ':'')+x.t,tip:x.w||'',fix:x.fix||'',ln:D.court,lt:`Étape ${i+1} · ${step.titre}`})}catch(e){}}))}
/* Fin d'examen : chaque étape répondue est corrigée, ses erreurs vont au carnet. Renvoie {id: résultat}. */
function grade(sid,steps,pv){const out={};steps.forEach(st=>{const A=R.a[sid+':'+st.id];if(!specOf(sid,st.id,pv[st.id]||0)||!A||!A.done)return;const r=run(sid,st,pv[st.id]||0);out[st.id]=r;toCarnet(sid,st,r)});return out}
const stat=(sid,id)=>{const A=R.a[sid+':'+id]||{};return{n:A.n||0,okAt:A.okAt||0}};
function clear(sid,id){delete R.a[sid+':'+id];save()}
window.ECF_VERIF={has:(sid,id)=>!!specOf(sid,id),html,check,keep,clear,grade,stat,_parse:parse,_run:run,_R:()=>R,_set:(k,A)=>{R.a[k]=A;save()}};
})();

/* Entraînement ECF : affichage, indices, solution, suivi. Rendu dans <section id="atelier">. */
(()=>{
const DATA=window.ECF_DATA, KEY='tssr-ecf', root=document.getElementById('atelier');
if(!root||!DATA)return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};
ST.cur=ST.cur||'s1';
const sess=()=>DATA.find(s=>s.id===ST.cur)||DATA[0];
const ss=s=>ST[s.id]||(ST[s.id]={st:{},fin:false,pv:{}});
const sst=(s,id)=>{const o=ss(s).st;return o[id]||(o[id]={h:0,sol:false,ok:false})};
const exMin=s=>s.lab?s.steps.reduce((a,x)=>a+x.min,0):210; /* mode examen : 3 h 30 pour une séance, la somme des étapes pour un lab */
const exLbl=s=>{const m=exMin(s);return Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')};
const LABS=DATA.filter(x=>x.lab);
const labDone=s=>{const o=ST[s.id];return !!(o&&(o.fin||s.steps.every(x=>o.st[x.id]&&o.st[x.id].ok)))};
const exOn=s=>{const e=ss(s).ex;return !!(e&&!e.end)};
const dur=ms=>{const m=Math.max(0,Math.round(ms/60000));return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const mn=ms=>Math.round((ms||0)/60000);
const variant=(s,step)=>{const p=ss(s).pv;if(p[step.id]==null){p[step.id]=Math.floor(Math.random()*step.pannes.length);save()}return step.pannes[p[step.id]]};

/* styles propres à la page (préfixe ecf-) */
const css=document.createElement('style');
css.textContent=`
#atelier .ecf-head h2{font-size:21px;margin:0}
#atelier .ecf-labs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin-top:10px}
#atelier .ecf-lab-c{display:flex;flex-direction:column;gap:6px;text-align:left;font:inherit;color:inherit;cursor:pointer;margin:0;border:1px dashed var(--line,#999)}
#atelier .ecf-lab-c.done{border:2px solid var(--ok,var(--fg))}
#atelier .ecf-lab-c.next{border:2px solid var(--accent,var(--fg))}
#atelier .ecf-head p{margin:0;line-height:1.55}
#atelier .ecf-topo{margin:0;font:12.5px/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:10px 12px;overflow-x:auto;white-space:pre}
#atelier .ecf-t{border-collapse:collapse;width:100%;font-size:14px}
#atelier .ecf-t th,#atelier .ecf-t td{border-top:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
#atelier .ecf-t th{color:var(--muted);font-weight:500}
#atelier .ecf-wrapt{overflow-x:auto}
#atelier .ecf-plan td:first-child{font-family:var(--f-mono);white-space:nowrap}
#atelier .ecf-plan tr.pause td{color:var(--muted);font-style:italic}
#atelier .ecf-prog{display:flex;gap:12px;flex-wrap:wrap;align-items:center;font-size:14px;color:var(--muted)}
#atelier .ecf-pbar{flex:1;min-width:140px;height:8px;border:1px solid var(--fg);border-radius:4px}
#atelier .ecf-pbar i{display:block;height:100%;background:var(--fg)}
#atelier .ecf-step{padding:0;gap:0}
#atelier .ecf-step>summary{list-style:none;cursor:pointer;padding:14px 16px;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}
#atelier .ecf-step>summary::-webkit-details-marker{display:none}
#atelier .ecf-step>summary::before{content:"▸";color:var(--muted)}
#atelier .ecf-step[open]>summary::before{content:"▾"}
#atelier .ecf-num{font:600 13px var(--f-mono);color:var(--muted)}
#atelier .ecf-tt{font-weight:600;font-size:16px;flex:1;min-width:200px}
#atelier .ecf-badge{font:500 12px var(--f-mono);border:1px solid var(--line);border-radius:999px;padding:1px 9px;white-space:nowrap;color:var(--muted)}
#atelier .ecf-badge.ok{border:2px solid var(--fg);color:var(--fg);font-weight:700}
#atelier .ecf-badge.sol{border-style:dashed;color:var(--fg)}
#atelier .ecf-body{padding:0 16px 16px;display:flex;flex-direction:column;gap:12px}
#atelier .ecf-lab{font:600 11px var(--f-ui);text-transform:uppercase;letter-spacing:.8px;color:var(--muted);margin:0 0 4px}
#atelier .ecf-obj{margin:0;font-size:16px}
#atelier .ecf-cons{border-left:3px solid var(--fg);padding:2px 0 2px 12px}
#atelier .ecf-cons p{margin:0 0 6px;line-height:1.55}#atelier .ecf-cons p:last-child{margin:0}
#atelier .ecf-bonus{border:1px dashed var(--fg);border-radius:8px;padding:6px 10px;font-size:14px}
#atelier .ecf-bonus::before{content:"BONUS · ";font-weight:700;letter-spacing:.5px}
#atelier .ecf-inj{border:2px dashed var(--fg);border-radius:10px;padding:0}
#atelier .ecf-inj summary{cursor:pointer;padding:10px 14px;font-weight:600}
#atelier .ecf-inj div{padding:0 14px 12px;line-height:1.55}
#atelier .ecf-hints{display:flex;flex-direction:column;gap:8px}
#atelier .ecf-hbtns{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#atelier .ecf-hbtns .btn:disabled,#atelier .ecf-solbtn:disabled{opacity:.45;cursor:not-allowed}
#atelier .ecf-cnt{font:13px var(--f-mono);color:var(--muted);margin-left:auto}
#atelier .ecf-hint{border:1px dashed var(--line);border-radius:8px;padding:10px 12px;line-height:1.55;background:var(--sunk)}
#atelier .ecf-hint b.n{font-weight:700;margin-right:6px}
#atelier .ecf-hint code,#atelier .ecf-cons code,#atelier .ecf-test code,#atelier .ecf-inj code,#atelier .ecf-sol code,#atelier .ecf-memo code{font-family:var(--f-mono);font-size:.92em;background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:0 5px;overflow-wrap:anywhere}
#atelier .ecf-sol{border:2px solid var(--fg);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
#atelier .ecf-sol h4,#atelier .ecf-memo h4{margin:0;font-size:14px}
#atelier .ecf-cmds{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
#atelier .ecf-cmds li{display:grid;grid-template-columns:minmax(0,1fr);gap:1px}
#atelier .ecf-cmds .c{font:600 14px var(--f-mono);overflow-wrap:anywhere}
#atelier .ecf-cmds .e{font-size:14px;color:var(--muted)}
#atelier .ecf-crit{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:4px}
#atelier .ecf-test{background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:10px 12px;line-height:1.55}
#atelier label.ecf-done{flex-direction:row;align-items:center;gap:10px;font-size:16px;color:var(--fg);font-weight:600;cursor:pointer;border:1px solid var(--line);border-radius:8px;padding:10px 12px;align-self:flex-start}
#atelier label.ecf-done input{width:22px;height:22px;accent-color:var(--accent);margin:0}
#atelier .ecf-end h3{margin:0;font-size:18px}
#atelier .ecf-nav{justify-content:space-between;border-top:1px solid var(--line);padding-top:12px;margin-top:4px}#atelier .ecf-schb{display:flex;justify-content:flex-end}
#atelier .ecf-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
#atelier .ecf-stats div{border:1px solid var(--line);border-radius:8px;padding:10px 12px}
#atelier .ecf-stats b{display:block;font:600 24px var(--f-mono)}
#atelier .ecf-stats span{font-size:13px;color:var(--muted)}
#atelier .ecf-memo{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
#atelier .ecf-memo section{display:block;border:1px solid var(--line);border-radius:8px;padding:10px 12px}
#atelier .ecf-memo ul{margin:6px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px;font-size:14px}
#atelier .ecf-memo li span{color:var(--muted)}
#atelier .ecf-guide{border:1px solid var(--fg);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
#atelier .ecf-guide h4{margin:0;font-size:15px}
#atelier .ecf-guide p{margin:0 0 6px;line-height:1.55}
#atelier .ecf-guide .ecf-cmds{border-left:3px solid var(--line);padding-left:10px}
#atelier .ecf-doc{font-size:13px;color:var(--muted);line-height:1.5;border-top:1px solid var(--line);padding-top:8px}
#atelier .ecf-doc a{color:inherit}
#atelier .ecf-badge.g{color:var(--fg);border-color:var(--fg)}
#atelier .ecf-exam{border:2px solid var(--fg);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
#atelier .ecf-exam b.t{font:700 22px var(--f-mono)}
#atelier .ecf-exam.over b.t{text-decoration:underline wavy}
#atelier .ecf-lock{color:var(--muted);font-style:italic;margin:0}
#atelier .ecf-msg{font-size:14px;color:var(--muted);margin:0}
@media (min-width:1024px){#atelier .ecf-tt{font-size:18px}#atelier .ecf-cmds .c{font-size:15px}#atelier .ecf-topo{font-size:13.5px}}
@media print{#atelier .ecf-step:not([open]){display:none}}
`;
document.head.appendChild(css);

/* planning : étapes enchaînées depuis l'heure de début, pause de 15 min après les étapes marquées */
const toMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const hhmm=m=>String(Math.floor(m/60)).padStart(2,'0')+'h'+String(m%60).padStart(2,'0');
function planning(s){let t=toMin(s.debut);const rows=[];
  s.steps.forEach((st,i)=>{rows.push(`<tr><td>${hhmm(t)} – ${hhmm(t+st.min)}<\/td><td>${i+1}. ${esc(st.titre)}${st.skip?' <em>(facultative)<\/em>':''}${st.bonus&&!st.guide?' <em>(bonus inclus)<\/em>':''}<\/td><\/tr>`);t+=st.min;
    if(s.pauses.includes(st.id)){rows.push(`<tr class="pause"><td>${hhmm(t)} – ${hhmm(t+15)}<\/td><td>Pause (15 min) : lève-toi, bois, ne regarde pas l’écran<\/td><\/tr>`);t+=15}});
  const sk=s.steps.map((x,i)=>x.skip?`étape ${i+1} (${esc(x.skip)})`:'').filter(Boolean);
  return{html:`<div class="ecf-wrapt"><table class="ecf-t ecf-plan">${rows.join('')}<\/table><\/div>${sk.length?`<p class="ecf-msg" style="margin-top:8px"><strong>Si tu manques de temps<\/strong>, saute dans cet ordre : ${sk.join(' ; ')}. Garde les parties guidées : ce sont les notions qui ne sont pas dans tes cours.<\/p>`:''}`,fin:hhmm(t)}}

function guideHTML(g){
  return `<div class="ecf-guide">
   <div><h4>1. À quoi ça sert<\/h4>${g.role}<\/div>
   <div><h4>2. Pas à pas : tape chaque commande en même temps dans Packet Tracer<\/h4>${g.demarche.map(b=>`<p class="ecf-lab" style="margin-top:10px">${esc(b.h)}<\/p>${cmdList(b.c)}`).join('')}<\/div>
   <div><h4>3. Vérification : ce que tu dois voir<\/h4>${cmdList(g.verif)}<\/div>
   <div class="ecf-doc">${g.doc}<\/div><\/div>`}

function cmdList(c){return `<ul class="ecf-cmds">${c.map(([x,e])=>`<li><span class="c">${esc(x)}<\/span>${e?`<span class="e">${esc(e)}<\/span>`:''}<\/li>`).join('')}<\/ul>`}

function solHTML(s,step){
  if(step.type==='plan')return `<h4>Exemple corrigé<\/h4><div class="ecf-wrapt">${step.exemple}<\/div><h4>Ta réponse est correcte si…<\/h4><ul class="ecf-crit">${step.criteres.map(c=>`<li>${esc(c)}<\/li>`).join('')}<\/ul><p class="ecf-msg">Plusieurs réponses sont possibles : compare la tienne aux critères, pas seulement à l’exemple.<\/p>`;
  if(step.panne){const v=variant(s,step);return `<p style="margin:0">${esc(step.solIntro)}<\/p><h4>Ta panne : ${v.inj.replace(/<code>/g,'').replace(/<\/code>/g,'')}<\/h4><h4>Correction<\/h4>${cmdList(v.fix)}`}
  return step.sol.map(b=>`<h4>${esc(b.h)}<\/h4>${cmdList(b.c)}`).join('');
}

function stepHTML(s,step,i,openId){
  const o=sst(s,step.id), H=step.ind, ex=exOn(s);
  const badges=[`<span class="ecf-badge">${step.min} min<\/span>`,`<span class="ecf-badge">Indices ${o.h}/3<\/span>`];
  if(step.guide)badges.unshift('<span class="ecf-badge g">Guidé<\/span>');
  if(step.skip)badges.push('<span class="ecf-badge">Facultative<\/span>');
  if(o.sol)badges.push('<span class="ecf-badge sol">Solution vue<\/span>');
  if(o.ok)badges.push('<span class="ecf-badge ok">✓ Réussie<\/span>');
  if(mn(o.t))badges.push(`<span class="ecf-badge ecf-tm${mn(o.t)>step.min*1.5?' sol':''}">⏱ ${mn(o.t)} min<\/span>`);
  const hints=H.slice(0,o.h).map((h,k)=>`<div class="ecf-hint"><b class="n">Indice ${k+1}${k===0?' · piste':k===1?' · méthode':' · structure à compléter'}<\/b>${h}<\/div>`).join('');
  const next=o.h<3?`<button class="btn ecf-hbtn" data-a="hint">Ouvrir l’indice ${o.h+1}<\/button>`:'';
  const solBtn=o.sol?'':`<button class="btn ecf-solbtn" data-a="sol" ${o.h<3?'disabled title="Ouvre d’abord les 3 indices"':''}>${o.h<3?`Solution (ouvre d’abord les ${3-o.h} indice${3-o.h>1?'s':''} restant${3-o.h>1?'s':''})`:'Voir la solution'}<\/button>`;
  const inj=step.panne?`<details class="ecf-inj"><summary>Panne à introduire (lis-la, applique-la, puis referme ce cadre)<\/summary><div>${variant(s,step).inj}<\/div><\/details>`:'';
  return `<details class="card ecf-step" data-id="${step.id}" ${step.id===openId?'open':''}>
  <summary><span class="ecf-num">Étape ${i+1}<\/span><span class="ecf-tt">${esc(step.titre)}<\/span>${badges.join('')}<\/summary>
  <div class="ecf-body">
   ${window.ECF_LABSCH&&ECF_LABSCH(s.id)?'<div class="ecf-schb"><button type="button" class="btn" data-a="sch">🗺 Revoir le schéma du réseau<\/button><\/div>':''}
   <div><p class="ecf-lab">Objectif<\/p><p class="ecf-obj">${esc(step.obj)} <span class="ecf-msg">(temps conseillé : ${step.min} min)<\/span><\/p><\/div>
   ${step.bonus?`<div class="ecf-bonus">${esc(step.bonus)}<\/div>`:''}
   ${step.guide?guideHTML(step.guide):''}
   <div><p class="ecf-lab">${step.guide?'4. À toi de jouer (seul, avec les indices si besoin)':'Consigne'}<\/p><div class="ecf-cons">${step.consigne}<\/div><\/div>
   ${inj}
   ${ex?'<p class="ecf-lock">Mode examen : pas d’indice ni de solution, comme le jour de l’ECF.<\/p>':`<div class="ecf-hints"><p class="ecf-lab">Indices (dans l’ordre)<\/p>${hints}
    <div class="ecf-hbtns">${next}${solBtn}<span class="ecf-cnt">${o.h}/3 indice${o.h>1?'s':''} ouvert${o.h>1?'s':''}<\/span><\/div><\/div>`}
   ${o.sol?`<div class="ecf-sol"><p class="ecf-lab" style="margin:0">Solution<\/p>${solHTML(s,step)}<\/div>`:''}
   <div><p class="ecf-lab">Test de validation<\/p><div class="ecf-test">${step.test}<\/div><\/div>
   ${window.ECF_VERIF&&ECF_VERIF.has(s.id,step.id)?ECF_VERIF.html(s.id,step,ss(s).pv[step.id]||0,ex):''}
   ${ex?'':`<label class="ecf-done"><input type="checkbox" data-a="ok" ${o.ok?'checked':''}> Étape réussie<\/label>`}
   <div class="actions ecf-nav">${i>0?'<button type="button" class="btn" data-a="prevstep">← Étape précédente<\/button>':''}<button type="button" class="btn primary" data-a="nextstep">${i+1<s.steps.length?`Étape suivante (${i+2}/${s.steps.length}) →`:(s.lab?'Fin du lab ↓':'Fin de séance ↓')}<\/button><\/div>
  <\/div><\/details>`;
}

function firstHTML(s){const V=window.ECF_VERIF;if(!V)return'';
  const L=s.steps.map((st,i)=>({i:i+1,st,v:V.has(s.id,st.id)?V.stat(s.id,st.id):null})).filter(x=>x.v&&x.v.n);
  if(!L.length)return'';
  const f1=L.filter(x=>x.v.okAt===1),f2=L.filter(x=>x.v.okAt>1),f0=L.filter(x=>!x.v.okAt);
  const li=a=>a.map(x=>`<li>Étape ${x.i} · ${esc(x.st.titre)}${x.v.okAt>1?` (juste au ${x.v.okAt}e essai)`:!x.v.okAt?` (${x.v.n} vérification${x.v.n>1?'s':''})`:''}<\/li>`).join('');
  return `<h3>« Vérifier ma réponse » : juste du premier coup ?<\/h3>
  <div class="ecf-stats"><div><b>${f1.length}<\/b><span>justes du 1er coup<\/span><\/div><div><b>${f2.length}<\/b><span>justes après plusieurs essais<\/span><\/div><div><b>${f0.length}<\/b><span>pas encore justes<\/span><\/div><\/div>
  ${f1.length?`<details><summary>Justes du 1er coup (${f1.length})<\/summary><ul>${li(f1)}<\/ul><\/details>`:''}
  ${f2.length?`<details open><summary>Justes après plusieurs essais (${f2.length}) : à refaire<\/summary><ul>${li(f2)}<\/ul><\/details>`:''}
  ${f0.length?`<details open><summary>Pas encore justes (${f0.length})<\/summary><ul>${li(f0)}<\/ul><\/details>`:''}
  <p class="ecf-msg">Le jour de l’ECF, tu n’as qu’un essai : refais en priorité les étapes qui n’étaient pas justes du premier coup. Tes erreurs sont dans le Carnet d’erreurs (sur PC).<\/p>`}
function timeHTML(s){const L=s.steps.map((st,i)=>({i:i+1,st,t:mn(sst(s,st.id).t)})).filter(x=>x.t);if(!L.length)return'';
  const tot=L.reduce((a,x)=>a+x.t,0),slow=L.filter(x=>x.t>x.st.min*1.5);
  return `<h3>Ton temps par étape<\/h3><div class="ecf-wrapt"><table class="ecf-t"><tr><th>Étape<\/th><th>Ton temps<\/th><th>Conseillé<\/th><\/tr>${L.map(x=>`<tr><td>${x.i} · ${esc(x.st.titre)}<\/td><td>${x.t>x.st.min*1.5?'<strong>⚠ ':''}${x.t} min${x.t>x.st.min*1.5?'<\/strong>':''}<\/td><td>${x.st.min} min<\/td><\/tr>`).join('')}<tr><td><strong>Total<\/strong><\/td><td><strong>${dur(tot*60000)}<\/strong><\/td><td>${dur(s.steps.reduce((a,x)=>a+x.min,0)*60000)}<\/td><\/tr><\/table><\/div>
  <p class="ecf-msg">${slow.length?`Tu perds du temps sur : ${slow.map(x=>'étape '+x.i).join(', ')} (plus de 1,5 fois le temps conseillé). Refais-les en te chronométrant.`:'Tu tiens les temps conseillés : bien.'} Le temps compte seulement quand l’étape est ouverte, la page affichée et que tu as fait quelque chose dans les 5 dernières minutes.<\/p>`}
function examHTML(s){const e=ss(s).ex;if(!e||!e.end)return'';const t=e.end-e.t0,ok=s.steps.filter(x=>sst(s,x.id).ok).length;
  return `<div class="ecf-exam"><b>🎓 Examen terminé en ${dur(t)}${t>exMin(s)*60000?` (${dur(t-exMin(s)*60000)} de plus que les ${exLbl(s)})`:''}<\/b><span>${ok}/${s.steps.length} étapes justes au corrigé. Le corrigé de chaque étape est affiché dans l’étape (ouvre-la).<\/span><\/div>`}
function bilanHTML(s){
  const cat={sans:[],ind:[],sol:[],non:[]};
  s.steps.forEach((st,i)=>{const o=sst(s,st.id),x={i:i+1,st,o};
    if(!o.ok)cat.non.push(x);else if(o.sol)cat.sol.push(x);else if(o.h>0)cat.ind.push(x);else cat.sans.push(x)});
  const li=a=>a.map(x=>`<li>Étape ${x.i} · ${esc(x.st.titre)}${x.o.h&&!x.o.sol?` (${x.o.h} indice${x.o.h>1?'s':''})`:''}<\/li>`).join('');
  const work=[...cat.sol,...cat.non,...cat.ind.filter(x=>x.o.h>=2)];
  return `${examHTML(s)}<div class="ecf-stats"><div><b>${cat.sans.length}<\/b><span>réussies sans indice<\/span><\/div><div><b>${cat.ind.length}<\/b><span>réussies avec indices<\/span><\/div><div><b>${cat.sol.length}<\/b><span>avec la solution<\/span><\/div><div><b>${cat.non.length}<\/b><span>non validées<\/span><\/div><\/div>
  ${cat.sans.length?`<details><summary>Réussies sans indice (${cat.sans.length})<\/summary><ul>${li(cat.sans)}<\/ul><\/details>`:''}
  ${cat.ind.length?`<details><summary>Réussies avec indices (${cat.ind.length})<\/summary><ul>${li(cat.ind)}<\/ul><\/details>`:''}
  ${cat.sol.length?`<details open><summary>Avec la solution (${cat.sol.length})<\/summary><ul>${li(cat.sol)}<\/ul><\/details>`:''}
  ${cat.non.length?`<details open><summary>Non validées (${cat.non.length})<\/summary><ul>${li(cat.non)}<\/ul><\/details>`:''}
  <h3>Ce qu’il faut retravailler avant jeudi<\/h3>
  ${work.length?`<ul>${work.map(x=>`<li><strong>${esc(x.st.notion)}<\/strong><br><span class="ecf-msg">Étape ${x.i} : ${x.o.sol?'solution consultée':!x.o.ok?'non validée':x.o.h+' indices'} → refais-la de zéro sans aide, puis chronomètre-toi.<\/span><\/li>`).join('')}<\/ul>`:'<p>Rien de bloquant : toutes les étapes sont validées avec au plus un indice. Refais la séance en visant zéro indice et moins de temps.<\/p>'}
  ${firstHTML(s)}${timeHTML(s)}`;
}

function exHead(s){const e=ss(s).ex;
  if(e&&!e.end)return `<div class="ecf-exam" id="ecfEx"><span>🎓 <b>Mode examen<\/b> · temps écoulé<\/span><b class="t" id="ecfExT">0 h 00<\/b><span>sur ${exLbl(s)}. Pas d’indice, pas de solution, et « Vérifier ma réponse » enregistre sans corriger. Le corrigé complet s’affiche quand tu termines l’examen (en bas de la page).<\/span><\/div>`;
  if(e&&e.end)return '';
  return `<details><summary>🎓 Mode examen (comme le jour de l’ECF)<\/summary><p class="ecf-msg" style="margin:6px 0">Chrono de ${exLbl(s)}, aucun indice ni solution, et tes réponses ne sont corrigées qu’à la fin. Ça efface ce que tu as fait dans cette séance.<\/p><div class="actions"><button class="btn primary" data-a="exam">Lancer le mode examen<\/button><\/div><\/details>`}
let exTimer=null;
function exTick(){const s=sess(),e=ss(s).ex,el=root.querySelector('#ecfExT');if(!el||!e||e.end){clearInterval(exTimer);exTimer=null;return}
  const t=Date.now()-e.t0;el.textContent=dur(t);root.querySelector('#ecfEx').classList.toggle('over',t>exMin(s)*60000);if(t>exMin(s)*60000)el.textContent+=' · temps dépassé'}
const DR=window.ECF_DRILLS;
/* liste des labs d'1 heure : un par soir, dans l'ordre, chacun avec sa topologie */
const nextLab=()=>LABS.find(l=>!l.hc&&!labDone(l))||LABS[0];
function labsHTML(){const nx=nextLab(),nd=LABS.filter(labDone).length;
  return `<div class="card ecf-head"><span class="eyebrow">Packet Tracer · 1 h à 2 h par soir<\/span><h2>Labs Packet Tracer (1 h à 2 h)<\/h2><p>${LABS.length} labs, un par soir, chacun sur une topologie différente : un routeur, un switch et un routeur, des VLAN, deux sites, OSPF, DHCP, NAT et PAT guidés, HSRP, un dépannage complet, puis VLSM et routes statiques, EIGRP, DHCP avec agent de relais, un mini-ECF, RIP v2, toutes les routes statiques à la main, et deux grands labs de 2 h (VLAN + OSPF + DHCP ; RIP v2 + NAT/PAT). Même méthode que les séances : indices en 3 temps, solution, « Vérifier ma réponse », bilan. Le mode examen dure le temps du lab (1 h ou 2 h).<\/p><div class="ecf-prog"><span>${nd}/${LABS.length} labs terminés<\/span><span class="ecf-pbar"><i style="width:${100*nd/LABS.length}%"><\/i><\/span><\/div><\/div>
  <div class="ecf-labs">${LABS.map(l=>{const o=ST[l.id],ok=l.steps.filter(x=>o&&o.st[x.id]&&o.st[x.id].ok).length,d=labDone(l);
   return `<button class="card ecf-lab-c${d?' done':''}${l===nx?' next':''}" data-lab="${l.id}"><span class="eyebrow">Lab ${l.num} · ${esc(l.niveau)}<\/span><strong>${esc(l.titre.replace(/^Lab \d+ : /,''))}<\/strong><span class="ecf-msg">${d?'✓ Terminé':ok?`${ok}/${l.steps.length} étapes réussies`:'Pas commencé'}${l===nx&&!d?' · ▶ à faire ce soir':''}<\/span><\/button>`}).join('')}<\/div>`}
const chipsHTML=cur=>`<div class="chips" id="ecfSess">${DATA.filter(x=>!x.lab).map(x=>[x.id,x.court]).concat(LABS.length?[['labs','🧪 Labs (1 h à 2 h)']]:[]).concat(DR?Object.entries(DR.modes):[]).map(([id,n])=>`<button class="chip" data-v="${id}" aria-pressed="${id===cur||(id==='labs'&&LABS.some(l=>l.id===cur))}">${esc(n)}<\/button>`).join('')}<\/div>`;
function render(keepOpen){
  if(DR&&DR.modes[ST.cur]){root.innerHTML=chipsHTML(ST.cur)+'<div id="ecfDrill"><\/div><p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »).<\/p>';
    bind();DR.render(root.querySelector('#ecfDrill'),ST.cur);return}
  if(ST.cur==='labs'){root.innerHTML=chipsHTML('labs')+labsHTML()+'<p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »). Les entreprises et les scénarios sont fictifs.<\/p>';bind();
    root.querySelectorAll('[data-lab]').forEach(b=>b.onclick=()=>{ST.cur=b.dataset.lab;save();render();root.scrollIntoView({block:'start'})});return}
  const s=sess(), st=ss(s), pl=planning(s);
  const nOk=s.steps.filter(x=>sst(s,x.id).ok).length, nH=s.steps.reduce((a,x)=>a+sst(s,x.id).h,0);
  const openId=keepOpen!==undefined?keepOpen:(s.steps.find(x=>!sst(s,x.id).ok)||{}).id;
  const all=nOk===s.steps.length;
  root.innerHTML=`
  ${chipsHTML(s.id)}
  ${s.lab?'<div class="actions" style="margin:0 0 10px"><button class="btn" data-lab-back>← Tous les labs<\/button><\/div>':''}
  <div class="card ecf-head">
   <span class="eyebrow">${s.lab?`Lab ${s.num}/${LABS.length} · Packet Tracer · ${esc(s.niveau)} · ${exLbl(s)}`:`Entraînement ECF · Packet Tracer · ${esc(s.jour)}`}<\/span>
   <h2>${esc(s.titre)}<\/h2>${s.contexte}
   <div class="actions" style="margin:0"><button type="button" class="btn" data-a="pop">↗ Construire ce réseau dans le simulateur (autre page)<\/button><\/div>
   ${(window.ECF_LABSCH&&ECF_LABSCH(s.id))?ECF_LABSCH(s.id)+`<details><summary>Le même schéma en texte<\/summary><pre class="ecf-topo">${esc(s.topo)}<\/pre><\/details>`:`<pre class="ecf-topo">${esc(s.topo)}<\/pre>`}
   <details open><summary>Planning ${s.lab?'de la soirée':'de la matinée'} (${hhmm(toMin(s.debut))} – ${pl.fin})<\/summary>${pl.html}<\/details>
   ${exHead(s)}
   <div class="ecf-prog"><span>${nOk}/${s.steps.length} étapes réussies · ${nH} indice${nH>1?'s':''} ouvert${nH>1?'s':''}<\/span><span class="ecf-pbar"><i style="width:${100*nOk/s.steps.length}%"><\/i><\/span><\/div>
  <\/div>
  ${s.steps.map((x,i)=>stepHTML(s,x,i,openId)).join('')}
  <div class="card ecf-end">
   <h3>${s.lab?'Fin du lab':'Fin de séance'}<\/h3>
   ${st.fin?bilanHTML(s):exOn(s)?`<p class="ecf-lock">Quand tu as fini (ou au bout des ${exLbl(s)}), termine l’examen : chaque étape sera corrigée et tes erreurs iront dans le Carnet d’erreurs.<\/p><div class="actions"><button class="btn primary" data-a="fin">Terminer l’examen et voir le corrigé<\/button><\/div>`:`<p class="ecf-lock">Le bilan et la fiche mémo des commandes s’ouvrent en fin de séance : quand toutes les étapes sont cochées « réussie », ou si tu termines la séance toi-même.<\/p><div class="actions"><button class="btn primary" data-a="fin">${all?'Voir mon bilan':'Terminer la séance maintenant'}<\/button><\/div>`}
   ${st.fin?`<h3>Fiche mémo des commandes<\/h3><div class="ecf-memo">${s.memo.map(b=>`<section><h4>${esc(b.h)}<\/h4><ul>${b.c.map(([c,e])=>`<li><code>${esc(c)}<\/code><br><span>${esc(e)}<\/span><\/li>`).join('')}<\/ul><\/section>`).join('')}<\/div>`:''}
   <div class="actions">${s.lab&&LABS[LABS.findIndex(x=>x.id===s.id)+1]?`<button class="btn primary" data-a="nextlab">Lab suivant (${esc(LABS[LABS.findIndex(x=>x.id===s.id)+1].court||'')}) →<\/button>`:''}<button class="btn" data-a="reset">${s.lab?'Recommencer ce lab':'Recommencer la séance'}<\/button><\/div>
   <p class="ecf-msg" id="ecfMsg"><\/p>
  <\/div>
  <p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »). Les entreprises et les scénarios sont fictifs.<\/p>`;
  bind();
  clearInterval(exTimer);exTimer=null;if(exOn(s)){exTick();exTimer=setInterval(exTick,15000)}
}

let lastAct=Date.now(),lastOpen=null,tTick=null;
function timeTick(){if(root.hidden||document.hidden||Date.now()-lastAct>300000)return;const s=sess();if(!s||!s.steps)return;
  const open=[...root.querySelectorAll('.ecf-step[open]')].map(c=>c.dataset.id);if(!open.length)return;
  const id=open.includes(lastOpen)?lastOpen:open[0],o=sst(s,id),m0=mn(o.t);o.t=(o.t||0)+20000;save();
  if(mn(o.t)!==m0){const c=root.querySelector(`.ecf-step[data-id="${id}"] .ecf-tm`);if(c)c.textContent=`⏱ ${mn(o.t)} min`}}
['click','keydown','input','scroll'].forEach(ev=>root.addEventListener(ev,()=>{lastAct=Date.now()},{passive:true,capture:true}));
root.addEventListener('toggle',e=>{const c=e.target;if(c.classList&&c.classList.contains('ecf-step')&&c.open){lastOpen=c.dataset.id;lastAct=Date.now()}},true);
if(!tTick)tTick=setInterval(timeTick,20000);
let armFin=false, armReset=false;
function bind(){
  keepDraft();
  const bk=root.querySelector('[data-lab-back]');if(bk)bk.onclick=()=>{ST.cur='labs';save();render();root.scrollIntoView({block:'start'})};
  root.querySelectorAll('#ecfSess .chip').forEach(b=>b.onclick=()=>{ST.cur=b.dataset.v;save();armFin=armReset=false;render();root.scrollIntoView({block:'start'})});
  root.querySelectorAll('[data-a]').forEach(el=>{
    const a=el.dataset.a, card=el.closest('.ecf-step'), s=sess();
    if(a==='ok'){el.onchange=()=>{const o=sst(s,card.dataset.id);o.ok=el.checked;
      if(s.steps.every(x=>sst(s,x.id).ok))ss(s).fin=true;save();
      const idx=s.steps.findIndex(x=>x.id===card.dataset.id), nx=s.steps.slice(idx+1).find(x=>!sst(s,x.id).ok);
      render(el.checked?(nx||{}).id:card.dataset.id);
      if(el.checked&&nx){const c=root.querySelector(`.ecf-step[data-id="${nx.id}"]`);c&&c.scrollIntoView({block:'start',behavior:'smooth'})}};return}
    if(a==='vf'||a==='vfclr'){el.onclick=()=>{const V=window.ECF_VERIF,id=card.dataset.id,step=s.steps.find(x=>x.id===id);
      if(a==='vfclr'){V.clear(s.id,id);render(id);return}
      const ex=exOn(s),r=V.check(s.id,step,ss(s).pv[id]||0,card,ex);if(!ex&&r.ok){sst(s,id).ok=true;if(s.steps.every(x=>sst(s,x.id).ok))ss(s).fin=true;save()}
      render(id);focusIn(id,'.ecf-res')};return}
    el.onclick=()=>{
      if(a==='pop'){window.SIMU_POPOUT&&SIMU_POPOUT();return}
      if(a==='sch'){window.NS_ZOOM&&NS_ZOOM(root.querySelector('.ecf-head svg.ns'));return}
      if(a==='nextstep'||a==='prevstep'){const k=s.steps.findIndex(x=>x.id===card.dataset.id)+(a==='nextstep'?1:-1),nx=s.steps[k];
        if(!nx){render(null);root.querySelector('.ecf-end').scrollIntoView({block:'start',behavior:'smooth'});return}
        render(nx.id);const c=root.querySelector(`.ecf-step[data-id="${nx.id}"]`);c&&c.scrollIntoView({block:'start',behavior:'smooth'});return}
      if(a==='nextlab'){const k=LABS.findIndex(x=>x.id===s.id),nx=LABS[k+1];if(nx){ST.cur=nx.id;save();render();root.scrollIntoView({block:'start'})}return}
      if(a==='hint'){const o=sst(s,card.dataset.id);if(o.h<3){o.h++;save()}render(card.dataset.id);focusIn(card.dataset.id,'.ecf-hint:last-of-type')}
      else if(a==='sol'){const o=sst(s,card.dataset.id);if(o.h<3)return;o.sol=true;save();render(card.dataset.id);focusIn(card.dataset.id,'.ecf-sol')}
      else if(a==='exam'){if(!armReset){armReset=true;el.textContent='Confirmer : effacer cette séance et lancer le chrono';return}
        armReset=false;ST[s.id]={st:{},fin:false,pv:{},ex:{t0:Date.now()}};if(window.ECF_VERIF)s.steps.forEach(x=>ECF_VERIF.clear(s.id,x.id));save();render();root.scrollIntoView({block:'start'})}
      else if(a==='fin'&&exOn(s)){if(!armFin){armFin=true;el.textContent='Confirmer : terminer l’examen';root.querySelector('#ecfMsg').textContent='Tu ne pourras plus modifier tes réponses de cet examen.';return}
        armFin=false;const e=ss(s).ex;e.end=Date.now();const res=window.ECF_VERIF?ECF_VERIF.grade(s.id,s.steps,ss(s).pv):{};
        s.steps.forEach(x=>{sst(s,x.id).ok=!!(res[x.id]&&res[x.id].ok)});ss(s).fin=true;save();render(null);root.querySelector('.ecf-end').scrollIntoView({block:'start'})}
      else if(a==='fin'){const all=s.steps.every(x=>sst(s,x.id).ok);
        if(!all&&!armFin){armFin=true;el.textContent='Confirmer : terminer sans tout valider';root.querySelector('#ecfMsg').textContent='Les étapes non cochées compteront comme « non validées » dans le bilan.';return}
        armFin=false;ss(s).fin=true;save();render(null);root.querySelector('.ecf-end').scrollIntoView({block:'start'})}
      else if(a==='reset'){if(!armReset){armReset=true;el.textContent='Confirmer : effacer cette séance';root.querySelector('#ecfMsg').textContent='Indices, solutions, cases cochées et pannes tirées de cette séance seront effacés.';return}
        armReset=false;ST[s.id]={st:{},fin:false,pv:{}};save();if(window.ECF_VERIF)s.steps.forEach(x=>ECF_VERIF.clear(s.id,x.id));render();root.scrollIntoView({block:'start'})}
    }});
}
function keepDraft(){root.querySelectorAll('.ecf-step .ecf-vf').forEach(v=>{const card=v.closest('.ecf-step'),s=sess();let t;v.oninput=v.onchange=()=>{clearTimeout(t);t=setTimeout(()=>window.ECF_VERIF.keep(s.id,card.dataset.id,card),400)}})}
function focusIn(id,sel){const c=root.querySelector(`.ecf-step[data-id="${id}"] ${sel}`);if(c)c.scrollIntoView({block:'nearest',behavior:'smooth'})}

/* Rendu au premier affichage de la rubrique (tab('atelier') appelle ECF_RENDER), pas au chargement de la page. */
window.ECF_RENDER=()=>render();
/* Compte à rebours jusqu'à l'ECF (jeudi 17/12/2026) : quoi faire chaque jour, pour la carte de l'accueil. */
const ECF_DAY='2026-12-17';
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const PROG={
 '2026-12-11':{h:'Ce soir : échauffement',t:'Un exercice court de l’Atelier : « Blocs de config » (20 min), puis « Calcul rapide » (10 min). Demain matin, la séance 1.',go:'blocs'},
 '2026-12-12':{h:'Aujourd’hui : séance 1 (3 h 30)',t:'Switch, VLAN, routeur, HSRP guidé, dans Packet Tracer. Vérifie chaque étape avec « Vérifier ma réponse ».',go:'s1'},
 '2026-12-13':{h:'Aujourd’hui : séance 2 (3 h 30)',t:'Sous-réseaux, routage statique, RIP, OSPF, EIGRP guidé, DHCP, NAT guidé.',go:'s2'},
 '2026-12-14':{h:'Ce soir : séance 1 en mode examen',t:'Refais la séance 1 de zéro, en mode examen : chrono, sans indice, corrigé à la fin.',go:'s1',ex:1},
 '2026-12-15':{h:'Ce soir (mardi) : en conditions d’examen, environ 1 h 45',t:'L’ECF porte sur toute la formation : on se teste au lieu de relire, puis on corrige ses erreurs.',go:'next',
   L:[[45,'Examen blanc sur toute la formation','exam'],[40,'Mission S8 « Journée de technicien » en 🎓 mode examen','s8'],[20,'Vider ta 🎯 Fiche J-1','j1']]},
 '2026-12-16':{h:'Aujourd’hui : une journée complète pour tout revoir (8 h 30 → 17 h 20)',t:'Fais les étapes dans l’ordre. Chaque lab et chaque exercice a ses indices (en 3 temps) puis sa solution : essaie d’abord seul, ouvre un indice si tu bloques plus de 5 minutes, regarde la solution si tu bloques encore, puis refais l’étape sans aide. Coche ○ quand c’est fait. Ce soir : repos, pas de révision.',go:'next',
   L:[[15,'Révisions du jour : À revoir','rev','Les questions que l’appli te repose aujourd’hui. Lis bien l’explication de chaque erreur.','8 h 30'],
    [10,'Lire la 🧭 Méthode ECF (en haut de la Fiche J-1)','j1','L’ordre de configuration, les vérifications et les 10 pièges : tu vas les appliquer toute la journée.','8 h 45'],
    [15,'QCM Routeurs (avec schémas)','quiz:Routeurs','Pas de découpage réseau à l’ECF (16/12/2026) : à la place, les routeurs. Routes statiques, table de routage, interfaces. Bouton Indice si tu hésites.','8 h 55'],
    [10,'Dans quel mode ?','mode','Pour chaque commande, trouve l’invite où on la tape (Switch>, Switch#, Switch(config)#…).','9 h 10'],
    [60,'Lab 3 : deux VLAN et un routeur (router-on-a-stick)','l3','Dans Packet Tracer : VLAN, trunk, sous-interfaces, PC. Après chaque étape, colle ton show dans « Vérifier ma réponse ».','9 h 20'],
    [10,'Pause : lève-toi, bois de l’eau','','','10 h 20'],
    [60,'Lab 5 : deux sites, une liaison série, des routes statiques','l5','Clock rate côté DCE, puis une route sur CHAQUE routeur (aller et retour). Teste avec ping et show ip route.','10 h 30'],
    [45,'Lab 7 : un serveur DHCP dans chaque VLAN','l7','Serveur > Services > DHCP : Service On, passerelle, DNS, première adresse, masque, nombre, Save. Vérifie avec ipconfig /all sur les PC.','11 h 30'],
    [60,'Pause déjeuner (sans écran si possible)','','','12 h 15'],
    [60,'Lab 8 : NAT statique et PAT, pas à pas','l8','ip nat inside côté LAN, ip nat outside côté Internet, access-list, overload. Vérifie avec show ip nat translations après un ping.','13 h 15'],
    [20,'Trouve l’erreur','err','Des configurations fausses : trouve la ligne qui coince. C’est l’entraînement au dépannage de l’ECF.','14 h 15'],
    [15,'Lire un show','show','Lis une sortie (show ip route, show vlan brief…) et réponds. C’est ce que tu feras pour vérifier ton travail.','14 h 35'],
    [10,'Pause','','','14 h 50'],
    [30,'Mission Windows S8 « Journée de technicien »','s8','Serveur : IP fixe, DHCP, DNS, compte, droits NTFS, partage. Chaque tâche a un indice en 2 temps et « Montre-moi comment ».','15 h 00'],
    [30,'Examen blanc sur toute la formation','exam','Hardware, OSI, câblage, Windows, Linux, réseaux… Après la note, lis la correction de chaque erreur.','15 h 30'],
    [15,'QCM ITIL (ton nouveau cours)','quiz:ITIL et support','Définition, roue PDCA, 4 dimensions. Bouton Indice si tu hésites.','16 h 00'],
    [15,'QCM Linux','quiz:Linux','Commandes, droits rwx, arborescence. Bouton Indice si tu hésites.','16 h 15'],
    [15,'Blocs de config','blocs','Écris de mémoire la configuration demandée (switch, VLAN, routeur…). Le correcteur suit le mode IOS ligne par ligne et explique chaque erreur.','16 h 30'],
    [20,'🎯 Fiche J-1 : tes erreurs de la journée','j1','Refais chaque point raté aujourd’hui. Juste = acquis. Ensuite tu as fini : pas de révision ce soir.','16 h 50']]},
 '2026-12-17':{h:'C’est aujourd’hui !',t:'Pendant l’épreuve : lis tout le sujet avant de commencer, fais d’abord ce que tu sais faire, teste après chaque étape (ping, ipconfig /all, nslookup, show), note ce que tu fais au fur et à mesure (traçabilité), sauvegarde.',go:'next',
   L:[[10,'10 min maximum : relire ta 🎯 Fiche J-1, rien de nouveau','j1']]}};
/* Plan des derniers jours (15/12/2026, demande de Dimitri : « mets ce plan dans l'appli ») : étapes cochées à la main, clé tssr-ecf-plan {date:{i:1}}. */
const PK='tssr-ecf-plan';const pGet=()=>{try{return JSON.parse(localStorage.getItem(PK)||'{}')||{}}catch(e){return{}}};
window.ECF_TICK=i=>{const o=pGet(),t=ymd(new Date());o[t]=o[t]||{};o[t][i]=o[t][i]?0:1;try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}};
window.ECF_RESET=()=>{const o=pGet();delete o[ymd(new Date())];try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}};
window.ECF_SET=(i,v)=>{const o=pGet(),t=ymd(new Date());o[t]=o[t]||{};o[t][i]=v?1:0;try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}};
window.ECF_STEP=go=>{const nav=(t,qm)=>{const b=document.querySelector(`#sideNav button[data-tab="${t}"]`+(qm?`[data-qm="${qm}"]`:''));b&&b.click()};
  if(go==='exam'||go==='rev'||go==='oral')return nav('quiz',go);
  if(go==='j1')return nav('j1');
  if(go.startsWith('quiz:'))return window.goQuiz&&goQuiz(go.slice(5),'qcm');
  if(go.startsWith('win:')){nav('drt');return setTimeout(()=>{window.WINSIM_OPEN&&WINSIM_OPEN(go.slice(4))},50)}
  if(go==='s8'){nav('drt');return setTimeout(()=>{window.WINSIM_OPEN&&WINSIM_OPEN('s8')},50)}
  return ECF_GO(go)};
window.ECF_TODAY=()=>{const d=new Date(),t=ymd(d),n=Math.round((new Date(ECF_DAY+'T12:00')-new Date(t+'T12:00'))/86400000);if(n<0||n>14)return null;
  const p=PROG[t]||{h:'Avant l’ECF',t:'Fais les 2 séances de l’Atelier ECF, puis refais-les en mode examen.',go:'s1'};let prog='';
  const sid=p.go==='s1'||p.go==='s2'?p.go:null;if(sid){const s=DATA.find(x=>x.id===sid),ok=s.steps.filter(x=>sst(s,x.id).ok).length,e=ss(s).ex;prog=`${s.court} : ${ok}/${s.steps.length} étapes réussies${e&&!e.end?' · examen en cours':e&&e.end?' · examen terminé':''}`}
  if(p.L){const d=pGet()[t]||{},L=p.L.map(([m,l,g,dt,hr],i)=>({m,l,g,d:dt,hr,ok:!!d[i]})),nx=L.find(x=>!x.ok&&x.g);
   return{n,h:p.h,t:p.t,prog:`${L.filter(x=>x.ok).length}/${L.length} étapes faites`,L,go:nx?nx.g:null,btn:nx?'▶ Étape suivante : '+nx.l:''}}
  return{n,h:p.h,t:p.t,prog,go:p.go,ex:!!p.ex,btn:p.go==='carnet'?'Ouvrir le carnet d’erreurs':sid?(p.ex?`Ouvrir la ${sid==='s1'?'séance 1':'séance 2'} (mode examen)`:`Ouvrir la ${sid==='s1'?'séance 1':'séance 2'}`):'Ouvrir l’exercice'}};
window.ECF_LAB=()=>{if(!LABS.length)return null;const l=nextLab(),nd=LABS.filter(labDone).length,o=ST[l.id],ok=l.steps.filter(x=>o&&o.st[x.id]&&o.st[x.id].ok).length;
  return{id:l.id,h:`Lab du soir · ${nd}/${LABS.length} terminés`,dur:exLbl(l),t:l.titre,niv:l.niveau,prog:ok?`${ok}/${l.steps.length} étapes réussies`:'',btn:ok?'Reprendre ce lab':'Lancer le lab'}};
window.ECF_GO=go=>{if(['exam','rev','oral','j1','s8'].includes(go)||/:/.test(go))return ECF_STEP(go);const nav=t=>{const b=document.querySelector(`#sideNav button[data-tab="${t}"]`);b&&b.click()};
  if(go==='carnet'&&matchMedia('(min-width:1000px)').matches)return nav('carnet');
  ST.cur=go==='carnet'?'s1':go;save();nav('atelier');render();root.scrollIntoView({block:'start'})};
if(window.homeRender){const h=document.getElementById('home');if(h&&!h.hidden)try{homeRender()}catch(e){}}
window.ECF_OPEN=(sid,id)=>{if(!DATA.some(x=>x.id===sid))return;ST.cur=sid;save();render(id);const c=root.querySelector(`.ecf-step[data-id="${id}"]`);c&&setTimeout(()=>c.scrollIntoView({block:'start'}),60)};
if(!root.hidden)render();
})();

/*ATELIER_FIN*/
