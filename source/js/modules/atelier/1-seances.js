/* Séances de l’Atelier Packet Tracer (scénarios fictifs). DHCP : toujours un serveur dans le réseau des PC. */
window.ECF_DATA = [
/* =====================================================================
   SÉANCE 1 : switch, VLAN, routeur
   ===================================================================== */
{
 id:'s1', court:'Séance 1', titre:'Séance 1 : switch, VLAN et routeur', debut:'09:00',
 contexte:`<p><strong>Imprimerie Vasseur</strong> (entreprise fictive) occupe un seul bâtiment. Tout le câblage arrive sur un switch Cisco 2960, relié à un routeur Cisco 1941. Trois services doivent être séparés : <strong>Administration</strong> (VLAN 10), <strong>Production</strong> (VLAN 20) et <strong>Commercial</strong> (VLAN 30). Ils doivent quand même pouvoir communiquer entre eux en passant par le routeur.</p>
<p>Adresses disponibles : le bloc <code>172.18.0.0/16</code>. Mot de passe enable : <code>class</code> ; mot de passe console : <code>cisco</code>.</p>`,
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
  consigne:`<p>À partir du bloc <code>172.18.0.0/16</code>, propose un plan d’adressage pour les trois VLAN. Pour chaque VLAN, donne : l’adresse réseau et le masque, l’adresse de la passerelle (sous-interface du routeur), l’adresse IP et le masque de chacun des deux PC.</p><p>Fais le tableau sur papier, sans ouvrir Packet Tracer.</p>`,
  ind:[
   `Ton cours recommande trois choses : un sous-réseau par VLAN, la continuité des adresses, et pas de masques variables.`,
   `Découpe le /16 en /24 : chaque VLAN prend un 3<sup>e</sup> octet différent. Choisis une règle facile à retenir pour le 3<sup>e</sup> octet et pour la passerelle, et applique-la partout.`,
   `Une ligne du tableau a cette forme : VLAN 10 · réseau 172.18.<b>__</b>.0 / 255.255.255.<b>__</b> · passerelle 172.18.<b>__</b>.<b>___</b> · PC-ADM1 172.18.<b>__</b>.<b>__</b>`
  ],
  exemple:`<table class="ecf-t"><tr><th>VLAN</th><th>Réseau</th><th>Passerelle (routeur)</th><th>PC 1</th><th>PC 2</th></tr>
<tr><td>10 Administration</td><td>172.18.10.0/24</td><td>172.18.10.254 (G0/0.10)</td><td>PC-ADM1 172.18.10.1</td><td>PC-ADM2 172.18.10.2</td></tr>
<tr><td>20 Production</td><td>172.18.20.0/24</td><td>172.18.20.254 (G0/0.20)</td><td>PC-PROD1 172.18.20.1</td><td>PC-PROD2 172.18.20.2</td></tr>
<tr><td>30 Commercial</td><td>172.18.30.0/24</td><td>172.18.30.254 (G0/0.30)</td><td>PC-COM1 172.18.30.1</td><td>PC-COM2 172.18.30.2</td></tr></table>
<p>Masque partout : 255.255.255.0. Règle choisie ici : 3<sup>e</sup> octet = numéro du VLAN, routeur en .254 (comme dans ton cours).</p>`,
  criteres:['Un sous-réseau différent par VLAN, sans chevauchement entre eux.','Le même masque pour tous les postes d’un VLAN (ici le même partout, comme le recommande ton cours).','La passerelle de chaque PC appartient au même réseau que lui, et c’est l’adresse de la sous-interface du routeur de ce VLAN.','Aucune adresse en double, ni adresse réseau, ni adresse de broadcast donnée à un équipement.','Une règle cohérente (par exemple 3e octet = n° de VLAN), appliquée partout.'],
  test:`Relis ton tableau avec les critères de la solution. Pour chaque PC, vérifie : (adresse du PC) ET (masque) = adresse réseau de son VLAN, et la passerelle donne le même résultat.`},

 {id:'cab', titre:'Placement des équipements et câblage', min:10,
  notion:'Câblage Packet Tracer : types de câbles et ports (fiche Câblage réseau)',
  obj:'Construire la topologie dans Packet Tracer avec les bons câbles sur les bons ports.',
  consigne:`<p>Place un routeur <strong>1941</strong>, un switch <strong>2960-24TT</strong> et six PC. Nomme les équipements comme sur le schéma (nom affiché et nom d’hôte plus tard). Câble chaque PC sur le port indiqué, et le port <strong>G0/1</strong> du switch sur le port <strong>G0/0</strong> du routeur.</p>`,
  ind:[
   `PC → switch et switch → routeur relient des équipements de types différents : quel type de câble cuivre ?`,
   `Évite « Automatically Choose Connection Type » (l’éclair) : il choisit les ports à ta place. Prends le câble toi-même, puis clique sur l’équipement et choisis le port dans la liste.`,
   `Câble : Copper <b>________</b>-<b>_______</b>. Côté PC : port <b>_____________</b>. Côté switch : <b>Fa0/__</b>. Lien vers le routeur : switch <b>G0/_</b> → routeur <b>G0/_</b>.`
  ],
  sol:[{h:'Dans Packet Tracer',c:[
   ['Câble « Copper Straight-Through »','Câble droit : il relie deux équipements différents (PC–switch, switch–routeur).'],
   ['PC FastEthernet0 → SW Fa0/1, Fa0/2, Fa0/11, Fa0/12, Fa0/21, Fa0/22','Chaque PC sur le port prévu dans le plan (2 ports par service).'],
   ['SW GigabitEthernet0/1 → R GigabitEthernet0/0','Ce lien deviendra le trunk vers le routeur.'],
   ['Config > Display Name : R-VASSEUR, SW-VASSEUR, PC-ADM1…','Le nom affiché sur le schéma (le hostname se règle plus tard en CLI).']]}],
  test:`Survole chaque câble : les ports affichés correspondent au schéma. Côté PC–switch, les voyants passent au vert (après quelques secondes d’orange). Côté routeur, le voyant reste <strong>rouge</strong> : normal, les interfaces d’un routeur sont éteintes par défaut.`},

 {id:'swbase', titre:'Configuration de base du switch', min:20,
  bonus:'La bannière (banner motd) n’est pas dans tes cours : partie bonus.',
  notion:'Configuration de base Cisco : hostname, enable secret, console, sauvegarde (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Sécuriser l’accès au switch, le nommer et sauvegarder sa configuration.',
  consigne:`<p>Sur le switch : nom d’hôte <code>SW-VASSEUR</code> ; mot de passe chiffré du mode privilégié <code>class</code> ; mot de passe <code>cisco</code> sur la console, demandé à la connexion ; plus de recherche DNS sur les fautes de frappe ; mots de passe chiffrés dans la configuration ; une bannière d’avertissement (<em>bonus</em>) ; configuration sauvegardée.</p>`,
  ind:[
   `Pense à l’ordre : d’abord le mode privilégié, puis le mode de configuration globale ; la console a son propre sous-mode (line).`,
   `Les mêmes commandes que dans ton bloc « Configuration de base d’un routeur Cisco », sans la partie interfaces. La bannière se tape en configuration globale, entre deux caractères délimiteurs identiques.`,
   `<code>hostname ________</code> · <code>enable ______ class</code> · <code>line ________ 0</code> → <code>password cisco</code> + <code>_____</code> · <code>no ip ______-lookup</code> · <code>service __________-encryption</code> · <code>banner ____ #texte#</code> · <code>copy ___________ ___________</code>`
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
  test:`Tape <code>exit</code> jusqu’à quitter la console, puis appuie sur Entrée : la bannière s’affiche et le mot de passe <code>cisco</code> est demandé. Puis <code>enable</code> demande <code>class</code>. Dans <code>show running-config</code> : <code>enable secret 5 …</code> et <code>password 7 …</code> (plus rien en clair).`},

 {id:'vlan', titre:'Création des VLAN et ports en mode access', min:20,
  notion:'VLAN : créer, nommer, affecter un port access (fiche VLAN, partie 2 § 2)',
  obj:'Créer les trois VLAN et placer chaque port de PC dans le bon VLAN.',
  consigne:`<p>Crée les VLAN 10 <code>ADMINISTRATION</code>, 20 <code>PRODUCTION</code> et 30 <code>COMMERCIAL</code>. Configure les six ports des PC en mode access, chacun dans le VLAN de son service (voir le schéma). Sauvegarde.</p>`,
  ind:[
   `Deux actions distinctes : créer le VLAN (et le nommer), puis dire à chaque port qu’il est un port access et à quel VLAN il appartient.`,
   `La création se fait en configuration globale (sous-mode config-vlan). L’affectation se fait port par port, en configuration d’interface. Vérifie avec la commande qui liste les VLAN et leurs ports.`,
   `<code>vlan __</code> → <code>name ______________</code> → <code>exit</code> · <code>interface fa0/__</code> → <code>switchport mode ______</code> → <code>switchport ______ vlan __</code>`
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
   ['interface range fa0/11 - 12','Règle les deux ports de la Production d’un seul coup.'],
   ['switchport mode access',''],
   ['switchport access vlan 20',''],
   ['interface range fa0/21 - 22','Même chose pour le Commercial.'],
   ['switchport mode access',''],
   ['switchport access vlan 30',''],
   ['end','Revient en mode privilégié.'],
   ['copy running-config startup-config','Sauvegarde.'],
   ['interface range fa0/11 - 12','Bonus (hors cours) : configure plusieurs ports d’un coup.']]}],
  test:`<code>show vlan brief</code> : ADMINISTRATION avec Fa0/1, Fa0/2 ; PRODUCTION avec Fa0/11, Fa0/12 ; COMMERCIAL avec Fa0/21, Fa0/22. Ces six ports ne doivent plus apparaître dans le VLAN 1 (default).`},

 {id:'pc', titre:'IP fixes des PC et tests dans chaque VLAN', min:10,
  notion:'Adressage des postes et passerelle par défaut (fiche VLAN § 6, Packet Tracer > IP Configuration)',
  obj:'Configurer les six PC et prouver que chaque VLAN fonctionne seul.',
  consigne:`<p>Donne à chaque PC l’adresse, le masque et la passerelle de ton plan d’adressage. Prouve que les deux PC d’un même VLAN se joignent, et note ce qui se passe entre deux VLAN différents.</p>`,
  ind:[
   `Le routeur n’est pas encore configuré : que devrait-il se passer entre deux VLAN à ce stade ?`,
   `Sur chaque PC : onglet Desktop, IP Configuration, mode Static. Puis Desktop, Command Prompt pour les tests.`,
   `IPv4 Address <b>172.18.__.__</b> · Subnet Mask <b>255.255.255.___</b> · Default Gateway <b>172.18.__.___</b> · test : <code>ping 172.18.__.__</code>`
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
  consigne:`<p>Sur le routeur : nom d’hôte <code>R-VASSEUR</code>, mot de passe enable chiffré <code>class</code>, mot de passe console <code>cisco</code> demandé à la connexion, pas de recherche DNS, mots de passe chiffrés. Active l’interface <code>G0/0</code> reliée au switch (elle ne porte pas d’adresse IP : les adresses iront sur les sous-interfaces à l’étape suivante). Sauvegarde.</p>`,
  ind:[
   `Le voyant rouge de l’étape 2 te dit déjà ce qu’il manque sur G0/0.`,
   `Reprends ton bloc de configuration de base du routeur. Pour l’interface : mode configuration d’interface, puis la commande qui l’allume.`,
   `<code>hostname _________</code> · <code>enable secret _____</code> · <code>line console 0</code> → <code>password _____</code> + <code>login</code> · <code>interface g0/_</code> → <code>no ________</code> · <code>copy run start</code>`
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
  test:`<code>show ip interface brief</code> : G0/0 en <strong>up / up</strong> (adresse « unassigned », c’est normal ici). Le voyant du lien switch–routeur passe au vert.`},

 {id:'intervlan', titre:'Communication entre VLAN (router-on-a-stick)', min:20,
  notion:'Routage inter-VLAN : trunk + sous-interfaces 802.1Q (fiche VLAN, partie 2 § 3 et § 4)',
  obj:'Faire communiquer les trois VLAN en passant par le routeur.',
  consigne:`<p>Le lien switch–routeur doit transporter les trois VLAN. Configure-le côté switch, puis crée côté routeur ce qu’il faut pour que le routeur ait une adresse (la passerelle) dans chaque VLAN. Sauvegarde les deux équipements.</p>`,
  ind:[
   `Un seul câble, trois VLAN : quel type de port transporte plusieurs VLAN ? Et sur le routeur, comment avoir trois adresses sur une seule interface physique ?`,
   `Côté switch : mode trunk sur G0/1. Côté routeur : une sous-interface par VLAN (G0/0.10, .20, .30) avec l’encapsulation 802.1Q et l’adresse de passerelle du plan.`,
   `Switch : <code>interface g0/1</code> → <code>switchport mode _____</code>. Routeur : <code>interface g0/0.__</code> → <code>encapsulation ______ __</code> → <code>ip address 172.18.__.___ 255.255.255.0</code>`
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
  test:`Depuis PC-ADM1 : <code>ping 172.18.10.254</code> (sa passerelle), puis <code>ping 172.18.20.1</code> et <code>ping 172.18.30.1</code> : Reply. Le premier paquet peut se perdre (le temps de la résolution ARP), relance si besoin.`},

 {id:'hsrp', titre:'HSRP guidé : une passerelle de secours', min:35,
  notion:'HSRP : passerelle virtuelle partagée, priorité, preempt (ton TP 2.4.3.4 HSRP et GLBP)',
  obj:'Ajouter un second routeur qui reprend la passerelle si R-VASSEUR tombe.',
  guide:{
   role:`<p>Un PC ne connaît qu’<strong>une seule passerelle</strong>. Si R-VASSEUR tombe, tous les postes perdent l’accès aux autres services, même si un autre routeur est branché sur le switch. HSRP fait partager à deux routeurs une <strong>adresse IP virtuelle</strong> (et une adresse MAC virtuelle) : le routeur <em>actif</em> répond à sa place, l’autre reste en <em>secours</em> et prend le relais s’il n’entend plus le premier.</p>
<p>Exemple : l’Imprimerie Vasseur ajoute un routeur <strong>R-SECOURS</strong>. Les PC de l’Administration gardent la passerelle <code>172.18.10.254</code>, qui devient virtuelle : R-VASSEUR prend l’adresse réelle .252 et R-SECOURS la .253. Les PC n’ont rien à changer.</p>`,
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
   doc:`Notion vue dans ton TP 2.4.3.4 (HSRP et GLBP), pas dans les cours du dépôt. Commandes vérifiées dans la documentation Cisco officielle : guide « Configuring HSRP » (<code>standby … ip</code>, <code>standby … priority</code>, <code>standby … preempt</code>, priorité par défaut 100) et référence des commandes IP Application Services (<code>show standby brief</code>, colonne P = preempt). <a href="https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ntw-servs/b-network-services/m_fhp-hsrp-0.html" target="_blank" rel="noopener">Guide HSRP</a> · <a href="https://www.cisco.com/c/en/us/td/docs/ios/ipapp/command/reference/iap_s4.html" target="_blank" rel="noopener">show standby</a>`},
  consigne:`<p>Fais la même chose seul pour le <strong>VLAN 20</strong> (Production) : la passerelle <code>172.18.20.254</code> devient virtuelle, dans le groupe HSRP <strong>2</strong>. R-VASSEUR (adresse réelle .252) est le routeur actif, et reprend la main à son retour. R-SECOURS (interface G0/1, adresse .253) est le secours. Refais ensuite le test de bascule depuis PC-PROD1.</p>`,
  ind:[
   `Même démarche que pour le VLAN 10 : d’abord libérer l’adresse .254 sur R-VASSEUR, puis les trois réglages HSRP ; R-SECOURS a une adresse réelle et la même adresse virtuelle.`,
   `Sur R-VASSEUR, tout se passe sur la sous-interface G0/0.20. Sur R-SECOURS, sur G0/1 (reliée à Fa0/20, déjà dans le VLAN 20), sans oublier de l’allumer. Un numéro de groupe HSRP différent par VLAN.`,
   `R-VASSEUR : <code>interface g0/0.__</code> → <code>ip address 172.18.20.___ 255.255.255.0</code> → <code>standby _ ip 172.18.20.___</code> → <code>standby _ priority ___</code> → <code>standby _ _______</code> · R-SECOURS : <code>interface g0/_</code> → <code>ip address 172.18.20.___ 255.255.255.0</code> → <code>standby _ ip 172.18.20.___</code> → <code>no ________</code>`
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
  test:`<code>show standby brief</code> : deux lignes sur chaque routeur (groupes 1 et 2), R-VASSEUR <strong>Active</strong> pour les deux. Depuis PC-PROD1, <code>ping -t 172.18.20.254</code> puis <code>shutdown</code> sur G0/0 de R-VASSEUR : quelques pertes, puis les réponses reprennent. Bonus : pendant la panne, PC-ADM1 joint toujours PC-PROD1, en passant par R-SECOURS. Termine par <code>no shutdown</code> sur R-VASSEUR.`},

 {id:'verif', titre:'Vérifications et recette', min:10,
  bonus:'show interfaces trunk n’est pas dans tes cours : bonus.',
  notion:'Commandes de vérification : show vlan brief, show ip interface brief, show running-config',
  obj:'Prouver, commande par commande, que toute l’installation est conforme.',
  consigne:`<p>Comme devant le jury : montre avec les commandes de vérification que (1) les ports sont dans les bons VLAN, (2) les interfaces du routeur sont actives avec les bonnes adresses, (3) la configuration est sauvegardée, (4) tous les PC se joignent.</p>`,
  ind:[
   `Quatre preuves, donc au moins quatre commandes : une par équipement et par sujet, plus les pings.`,
   `Côté switch : la liste des VLAN. Côté routeur : le résumé des interfaces. Sur les deux : la configuration en cours. Puis un ping de chaque PC vers un PC de chaque autre VLAN.`,
   `<code>show vlan _____</code> · <code>show ip interface _____</code> · <code>show ___________</code> · <code>ping 172.18.__.__</code>`
  ],
  sol:[{h:'Commandes de vérification',c:[
   ['show vlan brief  (switch)','Les 6 ports dans les bons VLAN ; G0/1 n’y figure pas (c’est un trunk).'],
   ['show ip interface brief  (routeur)','G0/0, G0/0.10, G0/0.20, G0/0.30 en up/up avec les bonnes adresses.'],
   ['show running-config  (les deux)','Hostname, enable secret, sous-interfaces, trunk : tout est présent.'],
   ['show startup-config','Identique à la running-config : la sauvegarde est faite.'],
   ['ping depuis chaque PC vers un PC de chaque autre VLAN','Tout répond : la communication entre VLAN fonctionne.'],
   ['show interfaces trunk  (switch)','Bonus : G0/1 en mode trunk, VLAN autorisés 1-4094.']]}],
  test:`Tu as vu, dans l’ordre : les bons VLAN dans <code>show vlan brief</code>, 4 lignes up/up dans <code>show ip interface brief</code>, une startup-config identique, et 100 % de pings réussis entre VLAN.`},

 {id:'p1', titre:'Dépannage 1 : un port dans le mauvais VLAN', min:8, panne:true,
  notion:'Diagnostic VLAN : show vlan brief, switchport access vlan',
  obj:'Retrouver et corriger un port placé dans le mauvais VLAN, en partant du symptôme.',
  pannes:[
   {inj:'Sur SW-VASSEUR : <code>interface fa0/22</code> puis <code>switchport access vlan 20</code> (PC-COM2 passe dans le VLAN Production).', fix:[['interface fa0/22','Port de PC-COM2.'],['switchport access vlan 30','Le remet dans le VLAN Commercial.']]},
   {inj:'Sur SW-VASSEUR : <code>interface fa0/2</code> puis <code>switchport access vlan 30</code> (PC-ADM2 passe dans le VLAN Commercial).', fix:[['interface fa0/2','Port de PC-ADM2.'],['switchport access vlan 10','Le remet dans le VLAN Administration.']]},
   {inj:'Sur SW-VASSEUR : <code>interface fa0/11</code> puis <code>switchport access vlan 10</code> (PC-PROD1 passe dans le VLAN Administration).', fix:[['interface fa0/11','Port de PC-PROD1.'],['switchport access vlan 20','Le remet dans le VLAN Production.']]}],
  consigne:`<p>Ouvre « Panne à introduire », applique-la, puis referme-la. Ensuite, joue le technicien : un utilisateur appelle, « mon PC ne joint plus personne, même pas son collègue d’à côté ». Trouve le poste touché par des pings, puis la cause avec les commandes de diagnostic, et corrige.</p>`,
  ind:[
   `Son adresse IP est restée la même : si ce poste ne joint ni sa passerelle ni son voisin du même service, le problème est entre le PC et le reste de son VLAN.`,
   `Vérifie d’abord le PC (ipconfig), puis le switch : quelle commande montre dans quel VLAN est chaque port ?`,
   `<code>show vlan _____</code> → repère le port dans la mauvaise ligne → <code>interface fa0/__</code> → <code>switchport access vlan __</code>`
  ],
  solIntro:'Méthode : ipconfig sur le PC (adresse correcte) → show vlan brief sur le switch → le port apparaît dans un autre VLAN → correction.',
  test:`<code>show vlan brief</code> montre à nouveau le port dans le VLAN de son service, et le PC touché joint sa passerelle et son voisin.`},

 {id:'p2', titre:'Dépannage 2 : une interface éteinte', min:8, panne:true, skip:'dépannage 2',
  notion:'Diagnostic d’interface : administratively down, no shutdown',
  obj:'Retrouver et rallumer une interface désactivée.',
  pannes:[
   {inj:'Sur R-VASSEUR : <code>interface g0/0</code> puis <code>shutdown</code>.', fix:[['interface g0/0','Interface physique vers le switch.'],['no shutdown','La rallume : les 3 sous-interfaces repassent up.']], sympt:'Plus aucun ping entre VLAN ; dans un même VLAN, tout marche.'},
   {inj:'Sur SW-VASSEUR : <code>interface fa0/12</code> puis <code>shutdown</code>.', fix:[['interface fa0/12','Port de PC-PROD2.'],['no shutdown','Le rallume.']]},
   {inj:'Sur SW-VASSEUR : <code>interface g0/1</code> puis <code>shutdown</code>.', fix:[['interface g0/1','Trunk vers le routeur.'],['no shutdown','Le rallume.']]}],
  consigne:`<p>Introduis la panne, referme le cadre, puis diagnostique en partant des symptômes : teste d’abord dans un même VLAN, puis entre VLAN, pour savoir quelle partie du réseau est touchée.</p>`,
  ind:[
   `Regarde les voyants sur le schéma : un lien rouge est un bon indice. Et compare : qu’est-ce qui marche encore, qu’est-ce qui ne marche plus ?`,
   `Sur le routeur et sur le switch, la commande qui résume l’état de chaque interface. Cherche un état particulier dans la colonne Status.`,
   `<code>show ip interface brief</code> → cherche « ______________ down » → <code>interface ____</code> → <code>no ________</code>`
  ],
  solIntro:'Méthode : pings pour délimiter la zone → show ip interface brief → une ligne en « administratively down » = commande shutdown → no shutdown.',
  test:`La ligne de l’interface repasse en <strong>up / up</strong> dans <code>show ip interface brief</code>, et tous les pings répondent à nouveau.`},

 {id:'p3', titre:'Dépannage 3 : mauvaise passerelle sur un PC', min:9, panne:true, skip:'dépannage 3',
  notion:'Passerelle par défaut d’un poste : dans le réseau du poste, = sous-interface du routeur',
  obj:'Trouver le poste qui a une mauvaise passerelle et la corriger.',
  pannes:[
   {inj:'Sur PC-ADM2 : passerelle <code>172.18.20.254</code> au lieu de 172.18.10.254.', fix:[['PC-ADM2 > Desktop > IP Configuration','Default Gateway : 172.18.10.254.']]},
   {inj:'Sur PC-PROD1 : passerelle <code>172.18.20.1</code> (l’adresse de son propre PC… ou d’un collègue).', fix:[['PC-PROD1 > Desktop > IP Configuration','Default Gateway : 172.18.20.254.']]},
   {inj:'Sur PC-COM2 : passerelle <code>172.18.30.25</code> (faute de frappe).', fix:[['PC-COM2 > Desktop > IP Configuration','Default Gateway : 172.18.30.254.']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Un utilisateur se plaint : « je vois mes collègues de service, mais pas ceux des autres services ». Les autres postes de son service n’ont aucun problème. Trouve et corrige.</p>`,
  ind:[
   `Un seul poste est touché et son VLAN fonctionne : le switch et le routeur sont innocents. Le problème est sur le poste.`,
   `Sur le PC, la commande qui affiche sa configuration IP. Compare chaque valeur avec le plan d’adressage.`,
   `<code>ipconfig</code> → ligne « Default Gateway » : elle doit valoir 172.18.__.___ (la sous-interface G0/0.__ du routeur)`
  ],
  solIntro:'Méthode : ping vers son voisin (OK) et vers un autre VLAN (échec) → ipconfig → passerelle différente de l’adresse du routeur dans ce VLAN → correction dans IP Configuration.',
  test:`<code>ipconfig</code> affiche la bonne passerelle, et le poste joint un PC de chaque autre VLAN.`}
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
 id:'s2', court:'Séance 2', titre:'Séance 2 : 3 sites, routage et DHCP', debut:'09:00',
 contexte:`<p><strong>Transports Morel</strong> (entreprise fictive) a trois sites : le <strong>Siège</strong> (100 postes prévus), l’<strong>Entrepôt</strong> (50 postes) et l’<strong>Agence</strong> (20 postes). Chaque site a un routeur Cisco 1941 et un switch 2960. Le routeur du Siège est relié aux deux autres par des liaisons série. Un serveur DNS est installé au Siège, et chaque site a un serveur pour le DHCP.</p>
<p>Adresses disponibles : le seul bloc <code>192.168.40.0/24</code>, pour les 3 LAN et les 2 liaisons. Mot de passe enable : <code>class</code>.</p>`,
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
  consigne:`<p>À partir de <code>192.168.40.0/24</code>, découpe des sous-réseaux pour : le LAN du Siège (100 hôtes), le LAN de l’Entrepôt (50 hôtes), le LAN de l’Agence (20 hôtes), la liaison Siège–Entrepôt et la liaison Siège–Agence (au moins une en /30).</p><p>Pour chacun : adresse réseau, masque (/xx et décimal), première et dernière adresse utilisable, broadcast. Puis attribue les adresses des interfaces des routeurs et celle du serveur DNS.</p>`,
  ind:[
   `Pour chaque besoin, cherche la plus petite puissance de 2 telle que 2<sup>h</sup> − 2 ≥ nombre d’hôtes. Une liaison entre deux routeurs compte pour 2 hôtes.`,
   `Méthode VLSM : classe les besoins du plus grand au plus petit, et place-les l’un après l’autre à partir de 192.168.40.0. Chaque réseau commence juste après le broadcast du précédent.`,
   `100 hôtes → /<b>__</b> (<b>___</b> adresses) · 50 → /<b>__</b> · 20 → /<b>__</b> · liaison → /<b>__</b> (4 adresses). Siège : 192.168.40.0/__ → broadcast 192.168.40.___ ; Entrepôt commence à 192.168.40.___`
  ],
  exemple:`<table class="ecf-t"><tr><th>Réseau</th><th>Adresse / masque</th><th>Utilisables</th><th>Broadcast</th><th>Attribution</th></tr>
<tr><td>LAN Siège (100)</td><td>192.168.40.0/25 · 255.255.255.128</td><td>.1 à .126</td><td>.127</td><td>R-SIEGE G0/0 = .126 · SRV-DNS = .10</td></tr>
<tr><td>LAN Entrepôt (50)</td><td>192.168.40.128/26 · 255.255.255.192</td><td>.129 à .190</td><td>.191</td><td>R-ENTREPOT G0/0 = .190 · SRV-E = .130</td></tr>
<tr><td>LAN Agence (20)</td><td>192.168.40.192/27 · 255.255.255.224</td><td>.193 à .222</td><td>.223</td><td>R-AGENCE G0/0 = .222 · SRV-A = .194</td></tr>
<tr><td>Siège–Entrepôt</td><td>192.168.40.224/30 · 255.255.255.252</td><td>.225 à .226</td><td>.227</td><td>R-SIEGE S0/0/0 = .225 · R-ENTREPOT S0/0/0 = .226</td></tr>
<tr><td>Siège–Agence</td><td>192.168.40.228/30 · 255.255.255.252</td><td>.229 à .230</td><td>.231</td><td>R-SIEGE S0/0/1 = .229 · R-AGENCE S0/0/0 = .230</td></tr></table>
<p>Il reste 192.168.40.232 à .255 pour de futures liaisons. Passerelles : dernière adresse utilisable de chaque LAN.</p>`,
  criteres:['Chaque LAN a assez d’adresses : /25 (126) ≥ 100, /26 (62) ≥ 50, /27 (30) ≥ 20. Un masque plus grand marche aussi, mais gaspille.','Les liaisons point à point sont en /30 (2 adresses utilisables), au moins une.','Aucun chevauchement : chaque réseau commence sur un multiple de sa taille (0, 128, 192, 224, 228…) après la fin du précédent.','Tout tient dans 192.168.40.0/24.','Les deux extrémités d’une liaison sont dans le même /30, et chaque passerelle est dans le LAN de son site.','Ni adresse réseau ni broadcast attribuée à un équipement.'],
  test:`Pour chaque réseau, vérifie : adresse réseau = multiple de sa taille ; broadcast = réseau + taille − 1 ; le réseau suivant commence à broadcast + 1. Contrôle express dans l’onglet Sous-réseaux de l’appli si tu as un doute.`},

 {id:'topo', titre:'Construction de la topologie', min:15,
  notion:'Module série HWIC-2T, câbles série DCE/DTE, câble droit',
  obj:'Construire les 3 sites dans Packet Tracer avec les liaisons série.',
  consigne:`<p>Place 3 routeurs 1941, 3 switchs 2960, 2 PC et un serveur par site (SRV-DNS au Siège, SRV-E à l’Entrepôt, SRV-A à l’Agence). Ajoute ce qu’il faut aux routeurs pour avoir des ports série, puis câble les LAN et les deux liaisons série comme sur le schéma. Le Siège doit être côté <strong>DCE</strong> sur les deux liaisons. Donne une IP fixe au serveur (192.168.40.10/25, passerelle .126) et active son service DNS.</p>`,
  ind:[
   `Un 1941 n’a que deux ports Gigabit : il lui faut une carte pour les liaisons série. Et une liaison série a un côté qui fournit l’horloge.`,
   `Onglet Physical du routeur : éteins-le, glisse le module HWIC-2T dans un emplacement, rallume-le. Pour les liaisons, le câble « Serial DCE » : le premier routeur cliqué devient le côté DCE.`,
   `Module : <b>HWIC-__</b> (interrupteur sur <b>___</b> avant de l’insérer). Câble : Serial <b>___</b>, en commençant par <b>R-_____</b>. LAN : Copper <b>Straight-_______</b>. Serveur : Services > <b>___</b> > On.`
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
  test:`Survole un câble série : le côté R-SIEGE porte l’icône d’horloge (DCE). <code>show controllers s0/0/0</code> sur R-SIEGE indique « DCE ». Les PC et le serveur ont un lien vert vers leur switch.`},

 {id:'intf', titre:'Configuration des interfaces des routeurs', min:15,
  notion:'Interfaces Ethernet et série, clock rate côté DCE (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Donner leurs adresses aux interfaces et activer les liaisons.',
  consigne:`<p>Sur chaque routeur : nom d’hôte, adresse IP de l’interface LAN et des interfaces série selon ton plan, horloge sur les interfaces côté DCE, interfaces actives. Donne aussi une IP fixe provisoire au PC n°1 de chaque site (adresse libre de son LAN, avec la passerelle du site) pour pouvoir tester le routage.</p>`,
  ind:[
   `Trois choses par interface : l’adresse, l’activation et, seulement côté DCE, l’horloge.`,
   `Configuration d’interface, masque en décimal (pas en /xx). L’horloge se règle uniquement sur S0/0/0 et S0/0/1 de R-SIEGE.`,
   `<code>interface s0/0/_</code> → <code>ip address 192.168.40.___ 255.255.255.___</code> → <code>clock rate ______</code> → <code>no ________</code>`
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
  test:`<code>show ip interface brief</code> sur chaque routeur : G0/0 et les interfaces série en <strong>up / up</strong>. Depuis R-SIEGE : <code>ping 192.168.40.226</code> et <code>ping 192.168.40.230</code> répondent (réseaux directement connectés).`},

 {id:'static', titre:'Routage statique', min:15,
  notion:'Routes statiques et route par défaut, lecture de show ip route (cours Les routeurs)',
  obj:'Rendre tous les LAN joignables avec des routes statiques.',
  consigne:`<p>Ajoute les routes nécessaires pour que chaque LAN joigne les deux autres. Le Siège connaît le détail des sites ; les deux autres routeurs n’ont qu’une seule sortie possible. Vérifie avec la table de routage et des pings entre PC de sites différents.</p>`,
  ind:[
   `Pour chaque routeur, liste les réseaux qu’il ne connaît pas (ceux qui n’ont pas de « C » dans sa table). Et n’oublie pas le chemin du retour.`,
   `R-SIEGE : une route statique par LAN distant, vers le routeur voisin. R-ENTREPOT et R-AGENCE : tout passe par le Siège, donc une seule route par défaut suffit.`,
   `<code>ip route 192.168.40.___ 255.255.255.___ 192.168.40.___</code> · route par défaut : <code>ip route _._._._ _._._._ 192.168.40.___</code>`
  ],
  sol:[{h:'R-SIEGE (configure terminal)',c:[
   ['ip route 192.168.40.128 255.255.255.192 192.168.40.226','LAN Entrepôt, via R-ENTREPOT.'],
   ['ip route 192.168.40.192 255.255.255.224 192.168.40.230','LAN Agence, via R-AGENCE.']]},
   {h:'R-ENTREPOT',c:[['ip route 0.0.0.0 0.0.0.0 192.168.40.225','Route par défaut : tout le reste part vers R-SIEGE.']]},
   {h:'R-AGENCE',c:[['ip route 0.0.0.0 0.0.0.0 192.168.40.229','Route par défaut vers R-SIEGE.']]},
   {h:'Variante acceptée',c:[['ip route 192.168.40.0 255.255.255.128 192.168.40.225 (etc.)','Des routes précises sur les sites marchent aussi, à condition d’y ajouter aussi la liaison distante (sinon certains pings depuis les routeurs n’ont pas de retour).']]}],
  test:`<code>show ip route</code> : sur R-SIEGE, deux lignes <code>S</code> ; sur les autres, une ligne <code>S*</code> (0.0.0.0/0). Depuis PC-E1 : <code>ping 192.168.40.210</code> (PC-A1) et <code>ping 192.168.40.50</code> (PC-S1) répondent.`},

 {id:'rip', titre:'Suppression des routes statiques, puis RIP v2', min:10,
  notion:'RIP v2 : router rip, version 2, network ; distance administrative (fiche Routage dynamique § 3 et § 7)',
  obj:'Remplacer le routage statique par RIP version 2.',
  consigne:`<p>Supprime toutes les routes statiques et vérifie qu’elles ont disparu. Configure ensuite RIP version 2 sur les trois routeurs, pour qu’ils s’échangent tous les réseaux. Empêche l’envoi de mises à jour RIP vers les LAN (facultatif, vu en cours).</p>`,
  ind:[
   `Pourquoi supprimer d’abord les statiques ? Pense à la distance administrative : statique 1, RIP 120.`,
   `Une route se supprime en retapant exactement la même commande précédée de « no ». Puis, sur chaque routeur : le mode de configuration RIP, la version, et les réseaux à annoncer.`,
   `<code>no ip route …</code> · <code>router ___</code> → <code>version _</code> → <code>network 192.168.40._</code> → <code>passive-interface g0/_</code>`
  ],
  sol:[{h:'Sur R-SIEGE : retirer les routes statiques',c:[
   ['no ip route 192.168.40.128 255.255.255.192 192.168.40.226','Retire la route vers l’Entrepôt.'],
   ['no ip route 192.168.40.192 255.255.255.224 192.168.40.230','Retire la route vers l’Agence.']]},
   {h:'Sur R-ENTREPOT',c:[['no ip route 0.0.0.0 0.0.0.0 192.168.40.225','Retire sa route par défaut.']]},
   {h:'Sur R-AGENCE',c:[['no ip route 0.0.0.0 0.0.0.0 192.168.40.229','Retire sa route par défaut.']]},
   {h:'Sur chacun des 3 routeurs',c:[
   ['router rip','Mode de configuration RIP (config-router).'],
   ['version 2','RIPv2 : envoie les masques (classless), donc gère le VLSM.'],
   ['network 192.168.40.0','RIP attend le réseau « par classe » : toutes tes interfaces sont dans 192.168.40.0, une seule ligne suffit (IOS convertit d’ailleurs 192.168.40.128 en 192.168.40.0).'],
   ['passive-interface g0/0','Facultatif (cours) : pas de mises à jour RIP envoyées vers le LAN.'],
   ['no auto-summary','Complément : désactive le résumé automatique (sans effet ici, tout est dans le même réseau de classe C).']]}],
  test:`Après la suppression, <code>show ip route</code> n’a plus de <code>S</code> et les pings entre sites échouent. Après RIP (attends ~30 s) : lignes <code>R … [120/1]</code> ou <code>[120/2]</code>, <code>show ip protocols</code> montre RIP version 2, et les pings entre PC de sites différents répondent.`},

 {id:'ospf', titre:'Remplacement de RIP v2 par OSPF', min:15,
  bonus:'Les commandes OSPF sont un complément Cisco de ta fiche (ton cours donne la notion, pas la syntaxe).',
  notion:'OSPF : router ospf, network + masque générique + area ; comparaison RIP/OSPF (fiche Routage dynamique § 6 et § 7)',
  obj:'Passer de RIP à OSPF et comparer les deux tables de routage.',
  consigne:`<p>Avant de toucher à quoi que ce soit, note la table de routage de R-ENTREPOT. Retire RIP des trois routeurs, puis configure OSPF (processus 1, zone 0) en déclarant chaque réseau directement connecté. Compare ensuite la nouvelle table de R-ENTREPOT à l’ancienne : code, distance administrative, métrique.</p>`,
  ind:[
   `OSPF ne prend pas le masque normal dans la commande network, mais son inverse.`,
   `Retire RIP en une commande (no devant le mode). Puis router ospf 1, et une ligne network par réseau connecté au routeur : adresse réseau, masque générique (255.255.255.255 − masque), area 0.`,
   `<code>no router ___</code> · <code>router ospf _</code> → <code>network 192.168.40.___ 0.0.0.___ area _</code> (/25 → 0.0.0.___ ; /26 → 0.0.0.__ ; /27 → 0.0.0.__ ; /30 → 0.0.0._)`
  ],
  sol:[{h:'Sur chacun des 3 routeurs',c:[['no router rip','Supprime toute la configuration RIP.']]},
   {h:'Sur R-SIEGE',c:[
   ['router ospf 1','Démarre OSPF (1 = numéro de processus local).'],
   ['network 192.168.40.0 0.0.0.127 area 0','LAN Siège (/25).'],
   ['network 192.168.40.224 0.0.0.3 area 0','Liaison vers l’Entrepôt (/30).'],
   ['network 192.168.40.228 0.0.0.3 area 0','Liaison vers l’Agence (/30).']]},
   {h:'Sur R-ENTREPOT',c:[['router ospf 1',''],['network 192.168.40.128 0.0.0.63 area 0','LAN Entrepôt (/26).'],['network 192.168.40.224 0.0.0.3 area 0','Liaison vers le Siège.']]},
   {h:'Sur R-AGENCE',c:[['router ospf 1',''],['network 192.168.40.192 0.0.0.31 area 0','LAN Agence (/27).'],['network 192.168.40.228 0.0.0.3 area 0','Liaison vers le Siège.']]}],
  test:`<code>show ip ospf neighbor</code> : voisin(s) en état <strong>FULL</strong>. <code>show ip route</code> sur R-ENTREPOT : les <code>R … [120/x]</code> sont devenus <code>O … [110/x]</code>. Distance administrative 110 au lieu de 120 ; métrique = coût (par exemple 65 vers le LAN Siège sur une liaison série par défaut) au lieu du nombre de sauts. Les pings entre sites répondent.`},

 {id:'eigrp', titre:'EIGRP guidé : remplacer OSPF', min:25,
  notion:'EIGRP : router eigrp, network + masque générique, no auto-summary, show ip eigrp neighbors (ta doc « Configuration EIGRP Cisco »)',
  obj:'Remplacer OSPF par EIGRP sur les trois routeurs et comparer les tables de routage.',
  guide:{
   role:`<p>EIGRP est un protocole de routage dynamique de Cisco, classé « hybride » dans ta fiche. Comme avec OSPF, les routeurs deviennent <strong>voisins</strong> et s’échangent leurs réseaux, mais sans notion de zone. Sa distance administrative est <strong>90</strong> (OSPF 110, RIP 120). Il calcule une métrique à partir de la bande passante et du délai des liaisons.</p>
<p>Exemple : Transports Morel passe tout son réseau en EIGRP, avec le numéro 1 sur les trois routeurs. Tu configures ici R-SIEGE et R-ENTREPOT avec moi ; R-AGENCE sera pour toi.</p>`,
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
   doc:`Notion vue dans ta doc « Configuration EIGRP Cisco » et ton TP, pas dans les cours du dépôt. Commandes vérifiées dans la documentation Cisco officielle : guide de configuration EIGRP (<code>router eigrp</code>, <code>network</code> avec masque générique, <code>no auto-summary</code>) et référence des commandes EIGRP (<code>show ip eigrp neighbors</code>). <a href="https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ip-routing/b-ip-routing/m_ire-enhanced-igrp.html" target="_blank" rel="noopener">Guide EIGRP</a> · <a href="https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/iproute_eigrp/command/ire-cr-book/ire-s1.html" target="_blank" rel="noopener">Commandes show</a>`},
  consigne:`<p>Configure seul EIGRP sur <strong>R-AGENCE</strong>, pour que les trois sites se joignent à nouveau. Puis compare la table de routage de R-ENTREPOT avec celle que tu as notée au début de l’étape : code de la route, distance administrative et métrique.</p>`,
  ind:[
   `Quel numéro EIGRP utilisent déjà les deux autres routeurs ? Et quels réseaux sont directement connectés à R-AGENCE ?`,
   `Le mode EIGRP, puis une ligne network par réseau connecté (le LAN /27 et la liaison /30) avec le masque générique (255 − chaque octet du masque), puis la désactivation du résumé automatique.`,
   `<code>router eigrp _</code> → <code>network 192.168.40.___ 0.0.0.__</code> → <code>network 192.168.40.___ 0.0.0._</code> → <code>no ____-_______</code>`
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
  test:`<code>show ip eigrp neighbors</code> sur R-SIEGE : <strong>2 voisins</strong> (192.168.40.226 et 192.168.40.230). <code>show ip route</code> sur R-ENTREPOT : des lignes <code>D</code> pour le LAN Siège, le LAN Agence et la liaison 192.168.40.228/30. Un PC de l’Entrepôt joint un PC de l’Agence.`},

 {id:'dhcp', titre:'DHCP : un serveur par site', min:15,
  notion:'Serveur DHCP réglé dans sa fenêtre Services : nom du pool, passerelle (option 3), DNS (option 6), première adresse, masque, nombre d’adresses. Le serveur est dans le même réseau que ses PC (fiches DHCP).',
  obj:'Faire distribuer automatiquement les adresses de chaque site, depuis un serveur.',
  consigne:`<p>Chaque site a son serveur DHCP, branché dans son LAN : <strong>SRV-DNS</strong> au Siège, <strong>SRV-E</strong> à l’Entrepôt, <strong>SRV-A</strong> à l’Agence. Sur chacun : onglet Services, DHCP, active le service et règle un pool pour le LAN du site.</p><p>Garde les 20 premières adresses de chaque LAN pour les équipements à IP fixe : la première adresse distribuée est la 21e. Les clients reçoivent la passerelle de leur site et le DNS du Siège (192.168.40.10). <strong>Rien à taper sur les routeurs.</strong></p><p>Pourquoi un serveur par site : un PC qui cherche une adresse envoie un broadcast (un message à tout le réseau local). Un routeur ne laisse pas passer les broadcasts, donc le serveur doit être dans le même LAN que les PC.</p>`,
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
  test:`Passe un PC de chaque site en DHCP (Desktop > IP Configuration > DHCP) : il reçoit la 1re adresse de son pool (.21, .149 ou .213), sa passerelle et le DNS 192.168.40.10. Colle son <code>ipconfig /all</code> ci-dessous.`},

 {id:'client', titre:'Vérification sur les PC', min:5,
  notion:'ipconfig, /all, /release, /renew ; échange DHCP (fiche DHCP débutants)',
  obj:'Prouver que chaque PC reçoit une configuration complète et correcte.',
  consigne:`<p>Passe tous les PC en DHCP (y compris les PC de test de l’étape 3). Sur un PC par site, montre l’adresse obtenue, la passerelle et le DNS, puis fais rendre et redemander le bail. Termine par un ping vers un PC d’un autre site et vers le serveur DNS.</p>`,
  ind:[
   `Une adresse en 169.254.x.x veut dire que le PC n’a reçu aucune réponse DHCP.`,
   `Desktop > IP Configuration > DHCP. Puis Desktop > Command Prompt : la commande qui affiche tout, puis celle qui rend le bail, puis celle qui en demande un nouveau.`,
   `<code>ipconfig /___</code> · <code>ipconfig /_______</code> · <code>ipconfig /_____</code>`
  ],
  sol:[{h:'Sur un PC par site',c:[
   ['IP Configuration > DHCP','Le PC demande une adresse (« DHCP request successful »).'],
   ['ipconfig /all','Adresse dans le pool (au-delà des exclusions), masque, passerelle et DNS 192.168.40.10.'],
   ['ipconfig /release','Le PC rend son adresse (0.0.0.0).'],
   ['ipconfig /renew','Nouveau bail : Discover, Offer, Request, Ack.'],
   ['ping 192.168.40.10','Le serveur DNS du Siège répond.']]},
   {h:'Si un PC reste en 169.254.x.x',c:[['Serveur de son site > Services > DHCP','Service sur On ? Start IP et masque dans le LAN du site ? Puis Save et ipconfig /renew.']]}],
  test:`Exemple attendu à l’Agence : adresse ≥ 192.168.40.213, masque 255.255.255.224, passerelle 192.168.40.222, DNS 192.168.40.10. Après <code>/release</code> puis <code>/renew</code>, le PC retrouve une adresse du pool, et le ping vers un autre site répond.`},

 {id:'q1', titre:'Dépannage 1 : une route manquante', min:6, panne:true,
  notion:'Diagnostic de routage : show ip route, show ip protocols, réseaux annoncés',
  obj:'Retrouver le réseau qui n’est plus annoncé et le rétablir.',
  pannes:[
   {inj:'Sur R-AGENCE : <code>router eigrp 1</code> puis <code>no network 192.168.40.192 0.0.0.31</code>.', fix:[['R-AGENCE : router eigrp 1','Mode EIGRP.'],['network 192.168.40.192 0.0.0.31','Annonce à nouveau le LAN Agence.']]},
   {inj:'Sur R-ENTREPOT : <code>router eigrp 1</code> puis <code>no network 192.168.40.128 0.0.0.63</code>.', fix:[['R-ENTREPOT : router eigrp 1',''],['network 192.168.40.128 0.0.0.63','Annonce à nouveau le LAN Entrepôt.']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Symptôme : les PC d’un site obtiennent bien leur adresse DHCP, mais ne joignent plus aucun autre site. Trouve le routeur fautif et corrige.</p>`,
  ind:[
   `Le DHCP marche : le LAN du site est sain. Le problème est entre les sites. Où vérifies-tu que les autres routeurs connaissent ce LAN ?`,
   `Regarde la table de routage d’un autre routeur : une ligne D manque. Puis, sur le routeur du site touché, regarde quels réseaux il annonce.`,
   `<code>show ip route</code> (sur R-SIEGE) → <code>show ip protocols</code> ou <code>show running-config</code> (sur le routeur du site) → <code>router eigrp 1</code> → <code>network ___.___.___.___ 0.0.0.__</code>`
  ],
  solIntro:'Méthode : ping vers la passerelle (OK) puis vers un autre site (échec) → show ip route sur R-SIEGE : le LAN du site n’y est plus → show ip protocols sur le routeur du site → la ligne network manque → on la rajoute.',
  test:`La ligne <code>D</code> du LAN réapparaît dans <code>show ip route</code> de R-SIEGE, et les PC du site rejoignent les autres sites.`},

 {id:'q2', titre:'Dépannage 2 : un serveur DHCP mal réglé', min:6, panne:true, skip:'dépannage 2',
  notion:'Diagnostic DHCP : adresse 169.254 (APIPA = aucune réponse), passerelle reçue fausse, fenêtre DHCP du serveur',
  obj:'Trouver l’erreur sur le serveur DHCP d’un site et la corriger.',
  pannes:[
   {inj:'Sur SRV-A : Services > DHCP, Default Gateway = <code>192.168.40.1</code>, puis Save. Ensuite, <code>ipconfig /release</code> et <code>/renew</code> sur PC-A1.', fix:[['SRV-A > Services > DHCP : Default Gateway 192.168.40.222, Save','Remet la bonne passerelle dans le pool.'],['PC-A1 : ipconfig /release puis ipconfig /renew','Le PC reprend une adresse avec la bonne passerelle.']]},
   {inj:'Sur SRV-E : Services > DHCP, Service = <code>Off</code>. Ensuite, <code>ipconfig /release</code> et <code>/renew</code> sur PC-E1.', fix:[['SRV-E > Services > DHCP : Service On','Le serveur répond de nouveau.'],['PC-E1 : ipconfig /renew','Le PC obtient une adresse du pool (.149 ou plus).']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Un utilisateur du site signale qu’il n’a « plus Internet » après un redémarrage. Diagnostique depuis son PC, puis sur le serveur DHCP de son site.</p>`,
  ind:[
   `Regarde ce que le PC a reçu : une adresse du pool, une 169.254.x.x (aucune réponse du serveur), une bonne passerelle ?`,
   `Ouvre le serveur DHCP du site (Services > DHCP) et compare avec ton plan : service actif, passerelle, première adresse, masque.`,
   `<code>ipconfig /all</code> (PC) → serveur du site > Services > DHCP → corriger (Service On, ou Default Gateway) → Save → <code>ipconfig /renew</code>`
  ],
  solIntro:'Méthode : ipconfig /all sur le PC (169.254 = le serveur ne répond pas ; adresse OK mais passerelle fausse = pool mal réglé) → fenêtre DHCP du serveur du site → corriger, Save → ipconfig /renew.',
  test:`Après <code>ipconfig /renew</code>, le PC a une adresse du bon réseau et la bonne passerelle ; il joint un autre site.`},

 {id:'q3', titre:'Dépannage 3 : une erreur de masque', min:6, panne:true, skip:'dépannage 3',
  notion:'Masque de sous-réseau : un mauvais masque fausse le calcul « local ou distant »',
  obj:'Trouver un poste dont le masque est faux, et expliquer le symptôme.',
  pannes:[
   {inj:'Sur PC-A2 : IP fixe 192.168.40.202, masque <code>255.255.255.0</code>, passerelle 192.168.40.222.', fix:[['PC-A2 > IP Configuration > DHCP (ou masque 255.255.255.224)','Avec /24, le PC croit que tout 192.168.40.x est local : il ne passe plus par la passerelle pour les autres sites.']], sympt:''},
   {inj:'Sur PC-E2 : IP fixe 192.168.40.140, masque <code>255.255.255.240</code>, passerelle 192.168.40.190.', fix:[['PC-E2 > IP Configuration > DHCP (ou masque 255.255.255.192)','Avec /28, le PC est dans 192.168.40.128–143 : sa passerelle .190 n’est plus dans son réseau.']]}],
  consigne:`<p>Introduis la panne, referme le cadre. Le poste a une adresse IP qui semble correcte, mais certaines destinations ne répondent pas. Trouve la cause, explique pourquoi elle donne ce symptôme, et corrige.</p>`,
  ind:[
   `Teste dans l’ordre : sa passerelle, un PC de son site, un PC d’un autre site. Note exactement ce qui répond et ce qui ne répond pas.`,
   `Sur le PC, compare chaque valeur de ipconfig à ton plan. Calcule le réseau du PC avec SON masque : la destination est-elle « locale » ou « distante » pour lui ? Et la passerelle est-elle dans son réseau ?`,
   `<code>ipconfig</code> → Subnet Mask attendu à ce site : 255.255.255.___ → correction : repasser en <b>____</b> ou corriger le masque`
  ],
  solIntro:'Méthode : pings en escalier (passerelle, site, autre site) → ipconfig → masque différent du plan → calcul du réseau avec ce masque → correction.',
  test:`<code>ipconfig</code> montre le masque du site, et le poste joint sa passerelle, son site et les autres sites.`},

 {id:'nat', titre:'NAT guidé : sortir vers Internet (PAT)', min:27,
  notion:'NAT/PAT : ip nat inside / outside, ip nat inside source list … overload, show ip nat translations (cours NAT/PAT pour la notion)',
  obj:'Donner l’accès à « Internet » aux trois sites avec une seule adresse publique.',
  guide:{
   role:`<p>Les adresses 192.168.x.x sont <strong>privées</strong> : elles ne circulent pas sur Internet. Le routeur de sortie remplace l’adresse source privée de chaque paquet par son adresse publique, et garde l’association dans sa table (Inside Local → Inside Global, comme dans ton cours). Avec la <strong>PAT</strong> (mot-clé <code>overload</code>), tous les postes partagent la même adresse publique, distingués par les ports : c’est ce que fait ta box.</p>
<p>Exemple : le fournisseur d’accès de Transports Morel lui attribue l’adresse publique <code>203.0.113.1/30</code> sur une liaison vers son routeur R-FAI. Le « serveur Internet » est simulé par l’interface Loopback 0 de R-FAI : <code>198.51.100.1</code>. (Ces deux plages sont réservées aux exemples de documentation.)</p>`,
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
   doc:`La notion de NAT/PAT est dans ton cours (Inside Local / Inside Global) ; les commandes Cisco n’y sont pas : elles viennent de ton TP NAT et ont été vérifiées dans la documentation Cisco officielle, guide « Configuring NAT for IP Address Conservation » (<code>ip nat inside</code>, <code>ip nat outside</code>, <code>ip nat inside source list … interface … overload</code>, <code>show ip nat translations</code>). <a href="https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ip-addressing/b-ip-addressing/m_iadnat-addr-consv-xe.html" target="_blank" rel="noopener">Guide NAT</a>`},
  consigne:`<p>Les PC de l’<strong>Entrepôt</strong> et de l’<strong>Agence</strong> n’ont toujours pas accès à « Internet ». Sans toucher à ce qui fonctionne, complète la configuration de R-SIEGE pour qu’ils sortent aussi, avec la même adresse publique.</p>`,
  ind:[
   `Deux questions : leurs adresses font-elles partie de la liste des adresses à traduire ? Et par quelles interfaces leurs paquets entrent-ils dans R-SIEGE ?`,
   `Ajoute leurs deux réseaux à la liste 1 (une ligne par réseau, avec le masque générique), et marque comme « inside » les interfaces par lesquelles arrive leur trafic : les liaisons série. La commande ip nat inside source ne change pas.`,
   `<code>access-list 1 permit 192.168.40.___ 0.0.0.__</code> (×2) · <code>interface s0/0/_</code> → <code>ip nat ______</code> (×2)`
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
  test:`Depuis un PC de l’Entrepôt et un PC de l’Agence : <code>ping 198.51.100.1</code> répond. Juste après, <code>show ip nat translations</code> sur R-SIEGE montre des Inside local en 192.168.40.1xx et 192.168.40.2xx, tous traduits en la même Inside global 203.0.113.1.`}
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
