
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
 contexte:`<p><strong>Transports Morel<\/strong> (entreprise fictive) a trois sites : le <strong>Siège<\/strong> (100 postes prévus), l’<strong>Entrepôt<\/strong> (50 postes) et l’<strong>Agence<\/strong> (20 postes). Chaque site a un routeur Cisco 1941 et un switch 2960. Le routeur du Siège est relié aux deux autres par des liaisons série. Un serveur DNS est installé au Siège.<\/p>
<p>Adresses disponibles : le seul bloc <code>192.168.40.0/24<\/code>, pour les 3 LAN et les 2 liaisons. Mot de passe enable : <code>class<\/code>.<\/p>`,
 topo:`   PC-S1  PC-S2  SRV-DNS          PC-E1  PC-E2
       \\   |   /                    \\   /
       [SW-SIEGE]                   [SW-ENTREPOT]
           | G0/0                        | G0/0
       [R-SIEGE] S0/0/0 ========= S0/0/0 [R-ENTREPOT]
           | S0/0/1
           |
           | S0/0/0
       [R-AGENCE] G0/0 --- [SW-AGENCE] --- PC-A1  PC-A2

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
<tr><td>LAN Entrepôt (50)<\/td><td>192.168.40.128/26 · 255.255.255.192<\/td><td>.129 à .190<\/td><td>.191<\/td><td>R-ENTREPOT G0/0 = .190<\/td><\/tr>
<tr><td>LAN Agence (20)<\/td><td>192.168.40.192/27 · 255.255.255.224<\/td><td>.193 à .222<\/td><td>.223<\/td><td>R-AGENCE G0/0 = .222<\/td><\/tr>
<tr><td>Siège–Entrepôt<\/td><td>192.168.40.224/30 · 255.255.255.252<\/td><td>.225 à .226<\/td><td>.227<\/td><td>R-SIEGE S0/0/0 = .225 · R-ENTREPOT S0/0/0 = .226<\/td><\/tr>
<tr><td>Siège–Agence<\/td><td>192.168.40.228/30 · 255.255.255.252<\/td><td>.229 à .230<\/td><td>.231<\/td><td>R-SIEGE S0/0/1 = .229 · R-AGENCE S0/0/0 = .230<\/td><\/tr><\/table>
<p>Il reste 192.168.40.232 à .255 pour de futures liaisons. Passerelles : dernière adresse utilisable de chaque LAN.<\/p>`,
  criteres:['Chaque LAN a assez d’adresses : /25 (126) ≥ 100, /26 (62) ≥ 50, /27 (30) ≥ 20. Un masque plus grand marche aussi, mais gaspille.','Les liaisons point à point sont en /30 (2 adresses utilisables), au moins une.','Aucun chevauchement : chaque réseau commence sur un multiple de sa taille (0, 128, 192, 224, 228…) après la fin du précédent.','Tout tient dans 192.168.40.0/24.','Les deux extrémités d’une liaison sont dans le même /30, et chaque passerelle est dans le LAN de son site.','Ni adresse réseau ni broadcast attribuée à un équipement.'],
  test:`Pour chaque réseau, vérifie : adresse réseau = multiple de sa taille ; broadcast = réseau + taille − 1 ; le réseau suivant commence à broadcast + 1. Contrôle express dans l’onglet Sous-réseaux de l’appli si tu as un doute.`},

 {id:'topo', titre:'Construction de la topologie', min:15,
  notion:'Module série HWIC-2T, câbles série DCE/DTE, câble droit',
  obj:'Construire les 3 sites dans Packet Tracer avec les liaisons série.',
  consigne:`<p>Place 3 routeurs 1941, 3 switchs 2960, 2 PC par site et un serveur au Siège. Ajoute ce qu’il faut aux routeurs pour avoir des ports série, puis câble les LAN et les deux liaisons série comme sur le schéma. Le Siège doit être côté <strong>DCE<\/strong> sur les deux liaisons. Donne une IP fixe au serveur (192.168.40.10/25, passerelle .126) et active son service DNS.<\/p>`,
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
   ['SRV-DNS > Services > DNS : On, ajouter un enregistrement A (ex. intranet → 192.168.40.10)','Le serveur répondra aux requêtes DNS.']]}],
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

 {id:'dhcp', titre:'DHCP : un pool par site', min:15,
  bonus:'Variante bonus : un seul serveur DHCP au Siège et ip helper-address sur les autres routeurs (la notion d’agent de relais est dans ton cours, la commande Cisco non).',
  notion:'DHCP sur routeur Cisco : exclusions, pool, passerelle (option 3), DNS (option 6) ; agent de relais (fiches DHCP)',
  obj:'Faire distribuer automatiquement les adresses de chaque site.',
  consigne:`<p>Chaque routeur distribue les adresses de son LAN. Réserve les 20 premières adresses de chaque LAN et l’adresse de la passerelle pour les équipements à IP fixe. Les clients doivent recevoir leur passerelle et le serveur DNS du Siège (192.168.40.10).<\/p><p><em>Bonus :<\/em> refais-le avec un seul serveur DHCP, SRV-DNS, qui sert les trois sites.<\/p>`,
  ind:[
   `Trois choses par site : ce qu’on ne distribue pas, le réseau à distribuer, et les options (passerelle, DNS). Les exclusions se déclarent avant le pool.`,
   `En configuration globale : les plages exclues. Puis un pool nommé par site, avec son réseau, son routeur par défaut et son serveur DNS (sous-mode dhcp-config).`,
   `<code>ip dhcp excluded-address 192.168.40.___ 192.168.40.___<\/code> · <code>ip dhcp pool ______<\/code> → <code>network 192.168.40.___ 255.255.255.___<\/code> → <code>default-______ 192.168.40.___<\/code> → <code>dns-______ 192.168.40.10<\/code>`
  ],
  sol:[{h:'R-SIEGE',c:[
   ['ip dhcp excluded-address 192.168.40.1 192.168.40.20','Ne distribue pas .1 à .20 (serveur, imprimantes…).'],
   ['ip dhcp excluded-address 192.168.40.126','Ne distribue pas la passerelle.'],
   ['ip dhcp pool SIEGE','Crée le pool (invite dhcp-config).'],
   ['network 192.168.40.0 255.255.255.128','Le réseau distribué.'],
   ['default-router 192.168.40.126','Passerelle donnée aux clients (option 3).'],
   ['dns-server 192.168.40.10','Serveur DNS donné aux clients (option 6).']]},
   {h:'R-ENTREPOT',c:[
   ['ip dhcp excluded-address 192.168.40.129 192.168.40.148','20 premières adresses.'],
   ['ip dhcp excluded-address 192.168.40.190','La passerelle.'],
   ['ip dhcp pool ENTREPOT · network 192.168.40.128 255.255.255.192',''],
   ['default-router 192.168.40.190 · dns-server 192.168.40.10','']]},
   {h:'R-AGENCE',c:[
   ['ip dhcp excluded-address 192.168.40.193 192.168.40.212','20 premières adresses.'],
   ['ip dhcp excluded-address 192.168.40.222','La passerelle.'],
   ['ip dhcp pool AGENCE · network 192.168.40.192 255.255.255.224',''],
   ['default-router 192.168.40.222 · dns-server 192.168.40.10','']]},
   {h:'Bonus : serveur DHCP unique au Siège',c:[
   ['SRV-DNS > Services > DHCP : un pool par site (Default Gateway, DNS Server, Start IP, Subnet Mask)','Le serveur porte les trois étendues.'],
   ['R-ENTREPOT et R-AGENCE : interface g0/0 · ip helper-address 192.168.40.10','Agent de relais : le routeur transmet les broadcasts DHCP du LAN au serveur.'],
   ['no ip dhcp pool ENTREPOT (et AGENCE) sur les routeurs','Sinon deux serveurs répondent au même client.']]},
   {h:'Sur chaque routeur, à la fin',c:[['copy running-config startup-config','']]}],
  test:`Sur chaque routeur, <code>show running-config<\/code> montre les exclusions et le pool. Après l’étape 9, <code>show ip dhcp binding<\/code> liste les adresses distribuées.`},

 {id:'client', titre:'Vérification sur les PC', min:5,
  notion:'ipconfig, /all, /release, /renew ; échange DHCP (fiche DHCP débutants)',
  obj:'Prouver que chaque PC reçoit une configuration complète et correcte.',
  consigne:`<p>Passe tous les PC en DHCP (y compris les PC de test de l’étape 3). Sur un PC par site, montre l’adresse obtenue, la passerelle et le DNS, puis fais rendre et redemander le bail. Termine par un ping vers un PC d’un autre site et vers le serveur DNS.<\/p>`,
  ind:[
   `Une adresse en 169.254.x.x veut dire que le PC n’a reçu aucune réponse DHCP.`,
   `Desktop > IP Configuration > DHCP. Puis Desktop > Command Prompt : la commande qui affiche tout, puis celle qui rend le bail, puis celle qui en demande un nouveau.`,
   `<code>ipconfig /___<\/code> · <code>ipconfig /_______<\/code> · <code>ipconfig /_____<\/code> · sur le routeur : <code>show ip dhcp _______<\/code>`
  ],
  sol:[{h:'Sur un PC par site',c:[
   ['IP Configuration > DHCP','Le PC demande une adresse (« DHCP request successful »).'],
   ['ipconfig /all','Adresse dans le pool (au-delà des exclusions), masque, passerelle et DNS 192.168.40.10.'],
   ['ipconfig /release','Le PC rend son adresse (0.0.0.0).'],
   ['ipconfig /renew','Nouveau bail : Discover, Offer, Request, Ack.'],
   ['ping 192.168.40.10','Le serveur DNS du Siège répond.']]},
   {h:'Sur les routeurs',c:[['show ip dhcp binding','Liste des adresses distribuées et des adresses MAC des clients.']]}],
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

 {id:'q2', titre:'Dépannage 2 : un pool DHCP mal configuré', min:6, panne:true, skip:'dépannage 2',
  notion:'Diagnostic DHCP : APIPA 169.254, option routeur, show ip dhcp binding',
  obj:'Trouver l’erreur dans un pool DHCP et la corriger.',
  pannes:[
   {inj:'Sur R-AGENCE : <code>ip dhcp pool AGENCE<\/code> puis <code>default-router 192.168.40.1<\/code>. Ensuite, <code>ipconfig /release<\/code> et <code>/renew<\/code> sur PC-A1.', fix:[['ip dhcp pool AGENCE',''],['default-router 192.168.40.222','Remet la bonne passerelle.'],['PC-A1 : ipconfig /release puis ipconfig /renew','Le client reprend un bail avec la bonne option.']]},
   {inj:'Sur R-ENTREPOT : <code>ip dhcp pool ENTREPOT<\/code> puis <code>network 192.168.40.0 255.255.255.192<\/code>. Ensuite, <code>ipconfig /release<\/code> et <code>/renew<\/code> sur PC-E1.', fix:[['ip dhcp pool ENTREPOT',''],['network 192.168.40.128 255.255.255.192','Le pool doit correspondre au réseau de G0/0, sinon le routeur ne répond pas aux clients de ce LAN.'],['PC-E1 : ipconfig /renew','Le client obtient une adresse.']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Un utilisateur du site signale qu’il n’a « plus Internet » après un redémarrage. Diagnostique depuis son PC, puis sur le routeur du site.<\/p>`,
  ind:[
   `Regarde ce que le PC a reçu : a-t-il une adresse du pool, une 169.254.x.x, une bonne passerelle ?`,
   `Compare les valeurs du pool sur le routeur avec ton plan d’adressage : réseau, masque, passerelle. Le pool doit correspondre au réseau de l’interface G0/0.`,
   `<code>ipconfig /all<\/code> (PC) → <code>show running-config<\/code> (routeur, partie ip dhcp pool) → <code>ip dhcp pool ______<\/code> → corriger <code>network<\/code> ou <code>default-router<\/code> → <code>ipconfig /renew<\/code>`
  ],
  solIntro:'Méthode : ipconfig /all sur le PC (169.254 = pas de réponse DHCP ; adresse OK mais passerelle fausse = option routeur erronée) → show running-config sur le routeur → corriger le pool → ipconfig /renew.',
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
  {h:'DHCP',c:[['ip dhcp excluded-address DÉBUT FIN','Adresses non distribuées (avant le pool).'],['ip dhcp pool NOM · network · default-router · dns-server','Pool d’un site.'],['ip helper-address IP_SERVEUR','Bonus : agent de relais sur l’interface LAN.'],['show ip dhcp binding','Baux distribués.']]},
  {h:'Vérifier et dépanner',c:[['show ip route / show ip protocols','Routes et protocole actif.'],['show ip interface brief','État des interfaces.'],['ipconfig /all · /release · /renew','Côté PC.'],['169.254.x.x','Aucune réponse DHCP reçue.']]}
 ]
}
];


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
  o:['Aucun serveur DHCP n’a répondu (adresse APIPA 169.254) : vérifier le pool, le relais ou le lien','Le DHCP fonctionne, l’adresse est normale','Le masque est trop petit','La passerelle est en panne'],
  e:'169.254.x.x (APIPA) : le PC s’est donné une adresse lui-même faute de réponse DHCP. Causes : pas de pool pour ce réseau, pas d’ip helper-address si le serveur est ailleurs, port dans le mauvais VLAN, lien coupé.'},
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
function record(st,id,ok){D.n++;const o=st[id]||(st[id]={ok:0,ko:0});if(ok){o.ok++;delete o.due}else{o.ko++;o.due=D.n+3}save()}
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
   <div class="ecf-cons"><p>${ex.need}<\/p><\/div>
   <p class="ecf-msg">Tu pars de <span class="dr-start">${esc(prompt(ex.host,ex.start))}<\/span>. Une commande par ligne, comme dans le terminal, y compris les changements de mode (enable, configure terminal, interface…, exit). Les abréviations sont acceptées.<\/p>
   <textarea class="dr-ta" id="drIn" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="enable&#10;configure terminal&#10;…">${esc(c.text)}<\/textarea>
   <div class="actions"><button class="btn primary" data-d="check">Vérifier<\/button><button class="btn" data-d="sol">Voir la correction<\/button><button class="btn" data-d="next">Autre bloc<\/button><\/div>
   <div id="drRes">${c.res?resHTML(c.res):''}${c.sol?solHTML(ex):''}<\/div>
   <p class="ecf-msg">Réussis du premier coup : ${st.ok} sur ${st.n}. Les blocs ratés reviennent un peu plus tard, avec d’autres valeurs.<\/p><\/div>`;
  el.querySelectorAll('#drTh .chip').forEach(b=>b.onclick=()=>{D.th=b.dataset.v;save();cur.b=null;renderBlocs(el)});
  const ta=el.querySelector('#drIn');ta.oninput=()=>{c.text=ta.value};
  el.querySelector('[data-d="check"]').onclick=()=>{c.text=ta.value;if(!c.text.trim())return;c.res=check(ex,c.text);
    if(!c.tried&&!c.sol){c.tried=true;record(D.b,c.tpl.id,c.res.ok)}renderBlocs(el);el.querySelector('#drRes').scrollIntoView({block:'nearest',behavior:'smooth'})};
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
   <p style="margin:0"><code>${esc(it.dev)}# ${esc(it.cmd)}<\/code><\/p>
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
   <div class="ecf-cons"><p>${esc(it.ctx)}<\/p><\/div>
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
  const answer=u=>{if(c.ans!=null||!u.trim())return;c.ms+=Date.now()-c.t0;c.ans=u;c.good=q.a.some(a=>normA(a)===normA(u));if(c.good)c.ok++;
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

window.ECF_DRILLS={modes:{blocs:'Blocs de config',show:'Lire un show',mode:'Dans quel mode ?',err:'Trouve l’erreur',calc:'Calcul rapide'},render(el,m){({blocs:renderBlocs,show:renderShow,mode:renderMode,err:renderErr,calc:renderCalc})[m](el)},_mk:mkCalc,_ER:ER,_check:check,_T:T,_sol:solution};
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
const variant=(s,step)=>{const p=ss(s).pv;if(p[step.id]==null){p[step.id]=Math.floor(Math.random()*step.pannes.length);save()}return step.pannes[p[step.id]]};

/* styles propres à la page (préfixe ecf-) */
const css=document.createElement('style');
css.textContent=`
#atelier .ecf-head h2{font-size:21px;margin:0}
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
  const o=sst(s,step.id), H=step.ind;
  const badges=[`<span class="ecf-badge">${step.min} min<\/span>`,`<span class="ecf-badge">Indices ${o.h}/3<\/span>`];
  if(step.guide)badges.unshift('<span class="ecf-badge g">Guidé<\/span>');
  if(step.skip)badges.push('<span class="ecf-badge">Facultative<\/span>');
  if(o.sol)badges.push('<span class="ecf-badge sol">Solution vue<\/span>');
  if(o.ok)badges.push('<span class="ecf-badge ok">✓ Réussie<\/span>');
  const hints=H.slice(0,o.h).map((h,k)=>`<div class="ecf-hint"><b class="n">Indice ${k+1}${k===0?' · piste':k===1?' · méthode':' · structure à compléter'}<\/b>${h}<\/div>`).join('');
  const next=o.h<3?`<button class="btn ecf-hbtn" data-a="hint">Ouvrir l’indice ${o.h+1}<\/button>`:'';
  const solBtn=o.sol?'':`<button class="btn ecf-solbtn" data-a="sol" ${o.h<3?'disabled title="Ouvre d’abord les 3 indices"':''}>${o.h<3?`Solution (ouvre d’abord les ${3-o.h} indice${3-o.h>1?'s':''} restant${3-o.h>1?'s':''})`:'Voir la solution'}<\/button>`;
  const inj=step.panne?`<details class="ecf-inj"><summary>Panne à introduire (lis-la, applique-la, puis referme ce cadre)<\/summary><div>${variant(s,step).inj}<\/div><\/details>`:'';
  return `<details class="card ecf-step" data-id="${step.id}" ${step.id===openId?'open':''}>
  <summary><span class="ecf-num">Étape ${i+1}<\/span><span class="ecf-tt">${esc(step.titre)}<\/span>${badges.join('')}<\/summary>
  <div class="ecf-body">
   <div><p class="ecf-lab">Objectif<\/p><p class="ecf-obj">${esc(step.obj)} <span class="ecf-msg">(temps conseillé : ${step.min} min)<\/span><\/p><\/div>
   ${step.bonus?`<div class="ecf-bonus">${esc(step.bonus)}<\/div>`:''}
   ${step.guide?guideHTML(step.guide):''}
   <div><p class="ecf-lab">${step.guide?'4. À toi de jouer (seul, avec les indices si besoin)':'Consigne'}<\/p><div class="ecf-cons">${step.consigne}<\/div><\/div>
   ${inj}
   <div class="ecf-hints"><p class="ecf-lab">Indices (dans l’ordre)<\/p>${hints}
    <div class="ecf-hbtns">${next}${solBtn}<span class="ecf-cnt">${o.h}/3 indice${o.h>1?'s':''} ouvert${o.h>1?'s':''}<\/span><\/div><\/div>
   ${o.sol?`<div class="ecf-sol"><p class="ecf-lab" style="margin:0">Solution<\/p>${solHTML(s,step)}<\/div>`:''}
   <div><p class="ecf-lab">Test de validation<\/p><div class="ecf-test">${step.test}<\/div><\/div>
   <label class="ecf-done"><input type="checkbox" data-a="ok" ${o.ok?'checked':''}> Étape réussie<\/label>
  <\/div><\/details>`;
}

function bilanHTML(s){
  const cat={sans:[],ind:[],sol:[],non:[]};
  s.steps.forEach((st,i)=>{const o=sst(s,st.id),x={i:i+1,st,o};
    if(!o.ok)cat.non.push(x);else if(o.sol)cat.sol.push(x);else if(o.h>0)cat.ind.push(x);else cat.sans.push(x)});
  const li=a=>a.map(x=>`<li>Étape ${x.i} · ${esc(x.st.titre)}${x.o.h&&!x.o.sol?` (${x.o.h} indice${x.o.h>1?'s':''})`:''}<\/li>`).join('');
  const work=[...cat.sol,...cat.non,...cat.ind.filter(x=>x.o.h>=2)];
  return `<div class="ecf-stats"><div><b>${cat.sans.length}<\/b><span>réussies sans indice<\/span><\/div><div><b>${cat.ind.length}<\/b><span>réussies avec indices<\/span><\/div><div><b>${cat.sol.length}<\/b><span>avec la solution<\/span><\/div><div><b>${cat.non.length}<\/b><span>non validées<\/span><\/div><\/div>
  ${cat.sans.length?`<details><summary>Réussies sans indice (${cat.sans.length})<\/summary><ul>${li(cat.sans)}<\/ul><\/details>`:''}
  ${cat.ind.length?`<details><summary>Réussies avec indices (${cat.ind.length})<\/summary><ul>${li(cat.ind)}<\/ul><\/details>`:''}
  ${cat.sol.length?`<details open><summary>Avec la solution (${cat.sol.length})<\/summary><ul>${li(cat.sol)}<\/ul><\/details>`:''}
  ${cat.non.length?`<details open><summary>Non validées (${cat.non.length})<\/summary><ul>${li(cat.non)}<\/ul><\/details>`:''}
  <h3>Ce qu’il faut retravailler avant jeudi<\/h3>
  ${work.length?`<ul>${work.map(x=>`<li><strong>${esc(x.st.notion)}<\/strong><br><span class="ecf-msg">Étape ${x.i} : ${x.o.sol?'solution consultée':!x.o.ok?'non validée':x.o.h+' indices'} → refais-la de zéro sans aide, puis chronomètre-toi.<\/span><\/li>`).join('')}<\/ul>`:'<p>Rien de bloquant : toutes les étapes sont validées avec au plus un indice. Refais la séance en visant zéro indice et moins de temps.<\/p>'}`;
}

const DR=window.ECF_DRILLS;
const chipsHTML=cur=>`<div class="chips" id="ecfSess">${DATA.map(x=>[x.id,x.court]).concat(DR?Object.entries(DR.modes):[]).map(([id,n])=>`<button class="chip" data-v="${id}" aria-pressed="${id===cur}">${esc(n)}<\/button>`).join('')}<\/div>`;
function render(keepOpen){
  if(DR&&DR.modes[ST.cur]){root.innerHTML=chipsHTML(ST.cur)+'<div id="ecfDrill"><\/div><p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »).<\/p>';
    bind();DR.render(root.querySelector('#ecfDrill'),ST.cur);return}
  const s=sess(), st=ss(s), pl=planning(s);
  const nOk=s.steps.filter(x=>sst(s,x.id).ok).length, nH=s.steps.reduce((a,x)=>a+sst(s,x.id).h,0);
  const openId=keepOpen!==undefined?keepOpen:(s.steps.find(x=>!sst(s,x.id).ok)||{}).id;
  const all=nOk===s.steps.length;
  root.innerHTML=`
  ${chipsHTML(s.id)}
  <div class="card ecf-head">
   <span class="eyebrow">Entraînement ECF · Packet Tracer · ${esc(s.jour)}<\/span>
   <h2>${esc(s.titre)}<\/h2>${s.contexte}
   <pre class="ecf-topo">${esc(s.topo)}<\/pre>
   <details open><summary>Planning de la matinée (${hhmm(toMin(s.debut))} – ${pl.fin})<\/summary>${pl.html}<\/details>
   <div class="ecf-prog"><span>${nOk}/${s.steps.length} étapes réussies · ${nH} indice${nH>1?'s':''} ouvert${nH>1?'s':''}<\/span><span class="ecf-pbar"><i style="width:${100*nOk/s.steps.length}%"><\/i><\/span><\/div>
  <\/div>
  ${s.steps.map((x,i)=>stepHTML(s,x,i,openId)).join('')}
  <div class="card ecf-end">
   <h3>Fin de séance<\/h3>
   ${st.fin?bilanHTML(s):`<p class="ecf-lock">Le bilan et la fiche mémo des commandes s’ouvrent en fin de séance : quand toutes les étapes sont cochées « réussie », ou si tu termines la séance toi-même.<\/p><div class="actions"><button class="btn primary" data-a="fin">${all?'Voir mon bilan':'Terminer la séance maintenant'}<\/button><\/div>`}
   ${st.fin?`<h3>Fiche mémo des commandes<\/h3><div class="ecf-memo">${s.memo.map(b=>`<section><h4>${esc(b.h)}<\/h4><ul>${b.c.map(([c,e])=>`<li><code>${esc(c)}<\/code><br><span>${esc(e)}<\/span><\/li>`).join('')}<\/ul><\/section>`).join('')}<\/div>`:''}
   <div class="actions"><button class="btn" data-a="reset">Recommencer la séance<\/button><\/div>
   <p class="ecf-msg" id="ecfMsg"><\/p>
  <\/div>
  <p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »). Les entreprises et les scénarios sont fictifs.<\/p>`;
  bind();
}

let armFin=false, armReset=false;
function bind(){
  root.querySelectorAll('#ecfSess .chip').forEach(b=>b.onclick=()=>{ST.cur=b.dataset.v;save();armFin=armReset=false;render();root.scrollIntoView({block:'start'})});
  root.querySelectorAll('[data-a]').forEach(el=>{
    const a=el.dataset.a, card=el.closest('.ecf-step'), s=sess();
    if(a==='ok'){el.onchange=()=>{const o=sst(s,card.dataset.id);o.ok=el.checked;
      if(s.steps.every(x=>sst(s,x.id).ok))ss(s).fin=true;save();
      const idx=s.steps.findIndex(x=>x.id===card.dataset.id), nx=s.steps.slice(idx+1).find(x=>!sst(s,x.id).ok);
      render(el.checked?(nx||{}).id:card.dataset.id);
      if(el.checked&&nx){const c=root.querySelector(`.ecf-step[data-id="${nx.id}"]`);c&&c.scrollIntoView({block:'start',behavior:'smooth'})}};return}
    el.onclick=()=>{
      if(a==='hint'){const o=sst(s,card.dataset.id);if(o.h<3){o.h++;save()}render(card.dataset.id);focusIn(card.dataset.id,'.ecf-hint:last-of-type')}
      else if(a==='sol'){const o=sst(s,card.dataset.id);if(o.h<3)return;o.sol=true;save();render(card.dataset.id);focusIn(card.dataset.id,'.ecf-sol')}
      else if(a==='fin'){const all=s.steps.every(x=>sst(s,x.id).ok);
        if(!all&&!armFin){armFin=true;el.textContent='Confirmer : terminer sans tout valider';root.querySelector('#ecfMsg').textContent='Les étapes non cochées compteront comme « non validées » dans le bilan.';return}
        armFin=false;ss(s).fin=true;save();render(null);root.querySelector('.ecf-end').scrollIntoView({block:'start'})}
      else if(a==='reset'){if(!armReset){armReset=true;el.textContent='Confirmer : effacer cette séance';root.querySelector('#ecfMsg').textContent='Indices, solutions, cases cochées et pannes tirées de cette séance seront effacés.';return}
        armReset=false;ST[s.id]={st:{},fin:false,pv:{}};save();render();root.scrollIntoView({block:'start'})}
    }});
}
function focusIn(id,sel){const c=root.querySelector(`.ecf-step[data-id="${id}"] ${sel}`);if(c)c.scrollIntoView({block:'nearest',behavior:'smooth'})}

/* Rendu au premier affichage de la rubrique (tab('atelier') appelle ECF_RENDER), pas au chargement de la page. */
window.ECF_RENDER=()=>render();
if(!root.hidden)render();
})();

/*ATELIER_FIN*/
