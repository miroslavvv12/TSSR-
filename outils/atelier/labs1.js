/* Labs d'1 heure (1 à 5) : un lab Packet Tracer par jour, même format que les séances (indices en 3 temps, solution,
   « Vérifier ma réponse » décrit par chk). Ajoutés à window.ECF_DATA avec lab:true. Entreprises fictives. */
(()=>{
const PW='Mot de passe enable : <code>class</code> ; mot de passe console : <code>cisco</code>.';
const BASE_IND=n=>[
 `Cinq choses à régler : le nom, le mot de passe du mode privilégié (chiffré), la console (mot de passe + demande à la connexion), la recherche DNS sur les fautes de frappe, le chiffrement des mots de passe. Puis la sauvegarde.`,
 `Tout se fait en mode configuration globale <code>(config)#</code>, sauf la console qui a son propre mode (line). « Chiffré » = secret, pas password. La sauvegarde se fait en mode privilégié (#).`,
 `<code>hostname ${n}</code> · <code>enable ______ class</code> · <code>line console 0</code> → <code>password cisco</code> → <code>_____</code> · <code>no ip domain-______</code> · <code>service password-__________</code> · <code>copy running-config ______-config</code>`];
const BASE_SOL=n=>[{h:`Sur ${n}`,c:[
 ['enable · configure terminal','Mode privilégié puis configuration globale.'],
 [`hostname ${n}`,'Nom d’hôte : il apparaît dans l’invite.'],
 ['enable secret class','Mot de passe du mode privilégié, haché dans la configuration.'],
 ['line console 0',''],['password cisco',''],['login','Demande le mot de passe à la connexion.'],['exit',''],
 ['no ip domain-lookup','Une faute de frappe ne bloque plus la console (« Translating… »).'],
 ['service password-encryption','Chiffre les mots de passe encore lisibles (console).'],
 ['end · copy running-config startup-config','Sauvegarde : la configuration survit à un redémarrage.']]}];
const BASE_TEST=`Sors de la console (exit) et rentre : le mot de passe <code>cisco</code> est demandé. <code>enable</code> demande <code>class</code>. Dans <code>show running-config</code>, plus aucun mot de passe en clair.`;
const L=[];

/* ============================== LAB 1 : un routeur, deux réseaux ============================== */
L.push({id:'l1',lab:true,num:1,niveau:'Routeur',court:'Lab 1 · Un routeur',titre:'Lab 1 : un routeur, deux réseaux',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Cabinet Lemaire</strong> (fictif) a deux salles : l’<strong>accueil</strong> et les <strong>bureaux</strong>. Chaque salle a son petit switch (non configuré) et son réseau. Un routeur Cisco 1941 relie les deux réseaux.</p>
<p>Plan d’adressage imposé : accueil <code>192.168.1.0/24</code>, bureaux <code>192.168.2.0/24</code> ; le routeur prend <code>.254</code> dans chaque réseau, les PC <code>.1</code> et <code>.2</code>. ${PW}</p>`,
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
  consigne:`<p>Place un routeur 1941, deux switchs 2960 et quatre PC. Câble chaque PC sur Fa0/1 ou Fa0/2 de son switch, et le port G0/1 de chaque switch sur le routeur (SW-A → G0/0, SW-B → G0/1). Nomme les équipements comme sur le schéma. Puis réponds aux questions.</p>`,
  ind:[`PC–switch et switch–routeur : des équipements de types différents. Quel câble cuivre ?`,`Prends le câble toi-même (pas l’éclair « automatique ») : tu choisis ainsi le port à chaque bout.`,`Copper <b>________</b>-<b>_______</b> · SW-A G0/1 → R <b>G0/_</b> · SW-B G0/1 → R <b>G0/_</b>`],
  sol:[{h:'Dans Packet Tracer',c:[['Câble Copper Straight-Through partout','Câble droit : équipements de types différents.'],['SW-A G0/1 → R-LEMAIRE G0/0 ; SW-B G0/1 → R-LEMAIRE G0/1',''],['Config > Display Name : R-LEMAIRE, SW-A, SW-B, PC-A1…','']]}],
  test:`Les voyants PC–switch passent au vert. Côté routeur, ils restent rouges : normal, ses interfaces sont éteintes par défaut.`,
  chk:{quiz:[
   {q:'Quel câble entre un PC et un switch ?',o:['Croisé (Cross-Over)','Droit (Straight-Through)','Console','Série'],a:1,w:'deux équipements de types différents : câble droit.'},
   {q:'Sur quel port du routeur arrive le switch des bureaux ?',o:['G0/0','Fa0/1','G0/1','S0/0/0'],a:2,w:'SW-B (bureaux) → G0/1, voir le schéma.'},
   {q:'Les voyants côté routeur restent rouges. Pourquoi ?',o:['Mauvais câble','Interfaces du routeur éteintes par défaut','Switch non configuré','Il manque un VLAN'],a:1,w:'il faudra un no shutdown sur chaque interface.'}]}},
 {id:'base',titre:'Configuration de base du routeur',min:15,notion:'Configuration de base Cisco (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Nommer et sécuriser le routeur, puis sauvegarder.',
  consigne:`<p>Sur le routeur : nom <code>R-LEMAIRE</code>, mot de passe chiffré du mode privilégié <code>class</code>, mot de passe <code>cisco</code> demandé sur la console, plus de recherche DNS sur les fautes de frappe, mots de passe chiffrés, sauvegarde.</p>`,
  ind:BASE_IND('R-LEMAIRE'),sol:BASE_SOL('R-LEMAIRE'),test:BASE_TEST,
  chk:{dev:[{h:'R-LEMAIRE',base:true,save:true}]}},
 {id:'intf',titre:'Les deux interfaces du routeur',min:12,notion:'Interface de routeur : une adresse par réseau, passerelle des PC (cours Routeurs)',
  obj:'Donner au routeur une adresse dans chaque réseau et allumer ses interfaces.',
  consigne:`<p>Configure G0/0 (accueil) et G0/1 (bureaux) avec l’adresse <code>.254</code> de leur réseau, masque /24, et allume-les.</p>`,
  ind:[`Le routeur a une « patte » dans chaque réseau : chaque interface prend une adresse du réseau qui y est branché. Et un routeur Cisco a ses interfaces éteintes au départ.`,`Entre dans chaque interface (mode config-if), donne l’adresse et le masque en notation complète (255.255.255.x), puis rallume-la.`,`<code>interface g0/_</code> → <code>ip address 192.168.__.254 255.255.255.___</code> → <code>no ________</code> (×2)`],
  sol:[{h:'Sur R-LEMAIRE (configure terminal)',c:[['interface g0/0','Côté accueil.'],['ip address 192.168.1.254 255.255.255.0',''],['no shutdown','Allume l’interface.'],['interface g0/1','Côté bureaux.'],['ip address 192.168.2.254 255.255.255.0',''],['no shutdown',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief</code> : G0/0 et G0/1 en <strong>up / up</strong> avec leur adresse.`,
  chk:{dev:[{h:'R-LEMAIRE',ifs:[['g0/0','192.168.1.254',24,{lab:'accueil'}],['g0/1','192.168.2.254',24,{lab:'bureaux'}]],save:true}]}},
 {id:'pc',titre:'Adresses des PC et tests',min:10,notion:'Passerelle par défaut d’un poste (cours Initiation aux réseaux)',
  obj:'Configurer les 4 PC et tester les deux réseaux.',
  consigne:`<p>Donne une IP fixe aux 4 PC (.1 et .2 de leur réseau, masque /24, passerelle = le routeur). Teste : PC-A1 → PC-A2, puis PC-A1 → PC-B1.</p>`,
  ind:[`Un PC parle directement aux PC de son réseau ; pour l’autre réseau, il passe par sa passerelle. Laquelle, pour l’accueil ? pour les bureaux ?`,`Desktop › IP Configuration › Static. La passerelle de chaque PC est l’adresse du routeur dans SON réseau.`,`PC-A1 : 192.168.1.1 / 255.255.255.0 / passerelle 192.168.1.<b>___</b> · PC-B1 : 192.168.2.1 / … / passerelle 192.168.<b>_</b>.254`],
  sol:[{h:'Sur les PC (Desktop › IP Configuration)',c:[['PC-A1','192.168.1.1 / 255.255.255.0 / passerelle 192.168.1.254'],['PC-A2','192.168.1.2 / 255.255.255.0 / passerelle 192.168.1.254'],['PC-B1','192.168.2.1 / 255.255.255.0 / passerelle 192.168.2.254'],['PC-B2','192.168.2.2 / 255.255.255.0 / passerelle 192.168.2.254']]}],
  test:`PC-A1 → <code>ping 192.168.1.2</code> et <code>ping 192.168.2.1</code> répondent (le tout premier paquet peut se perdre : résolution ARP).`,
  chk:{pcs:[{n:'PC-A1',ip:'192.168.1.1',p:24,gw:'192.168.1.254'},{n:'PC-A2',ip:'192.168.1.2',p:24,gw:'192.168.1.254'},{n:'PC-B1',ip:'192.168.2.1',p:24,gw:'192.168.2.254'},{n:'PC-B2',ip:'192.168.2.2',p:24,gw:'192.168.2.254'}],ping:'un ping vers l’autre réseau',pingWhy:'Vers l’autre réseau : vérifie la passerelle du PC, puis que les 2 interfaces du routeur sont up / up.'}},
 {id:'verif',titre:'Vérifications et recette',min:15,notion:'Table de routage : réseaux directement connectés (C) (cours Routeurs)',
  obj:'Prouver que tout marche, comme devant le jury.',
  consigne:`<p>Sur le routeur, affiche l’état des interfaces et la table de routage, puis vérifie la sauvegarde. Explique à voix haute pourquoi le routeur connaît les deux réseaux sans aucune route ajoutée.</p>`,
  ind:[`Deux commandes « show » : une pour l’état des interfaces, une pour les routes. Et une pour la configuration sauvegardée.`,`Dans la table de routage, cherche les lignes qui commencent par C : ce sont les réseaux branchés directement sur le routeur.`,`<code>show ip interface ______</code> · <code>show ip _____</code> · <code>show ________-config</code>`],
  sol:[{h:'Sur R-LEMAIRE (#)',c:[['show ip interface brief','G0/0 et G0/1 up / up.'],['show ip route','C 192.168.1.0/24 et C 192.168.2.0/24 : réseaux directement connectés, appris dès que l’interface est active.'],['show startup-config','La configuration sauvegardée existe.']]}],
  test:`Deux lignes C dans <code>show ip route</code>, et <code>show startup-config</code> affiche ta configuration.`,
  chk:{dev:[{h:'R-LEMAIRE',what:'la sortie de show ip interface brief, show ip route et show startup-config',help:'Sur le routeur (#) : <code>show ip interface brief</code>, <code>show ip route</code>, puis <code>show startup-config</code> ; copie le tout et colle ici.',state:[['g0/0','up'],['g0/1','up']],rtNeed:[['C','192.168.1.0',24],['C','192.168.2.0',24]],save:true}]}}
 ],
 pauses:[],
 memo:[{h:'Routeur',c:[['interface g0/0 · ip address A.B.C.D MASQUE · no shutdown','Une adresse par réseau, interface allumée.'],['show ip interface brief','up / up = active.'],['show ip route','C = directement connecté.']]},{h:'Base',c:[['hostname · enable secret · line console 0 (password, login)','Sécurité minimale.'],['no ip domain-lookup · service password-encryption',''],['copy running-config startup-config','Sauvegarde.']]}]
});

/* ============================== LAB 2 : switch administrable + routeur ============================== */
L.push({id:'l2',lab:true,num:2,niveau:'Switch et routeur',court:'Lab 2 · Switch + routeur',titre:'Lab 2 : un switch administrable et un routeur',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Boulangerie Petit</strong> (fictive) : un switch 2960 et un routeur 1941. Le switch doit être <strong>administrable à distance</strong> : il lui faut une adresse IP (sur l’interface VLAN 1), une passerelle et un mot de passe pour les connexions Telnet.</p>
<p>Réseau : <code>192.168.10.0/24</code>. Routeur <code>.254</code>, switch <code>.2</code>, PC-CAISSE <code>.1</code>, PC-BUREAU <code>.11</code>. ${PW}</p>`,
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
  consigne:`<p>Câble le tout (câbles droits : PC → Fa0/1 et Fa0/2, switch G0/1 → routeur G0/0). Sur le switch : nom <code>SW-PETIT</code>, enable secret <code>class</code>, console <code>cisco</code> avec login, pas de recherche DNS, mots de passe chiffrés, sauvegarde.</p>`,
  ind:BASE_IND('SW-PETIT'),sol:BASE_SOL('SW-PETIT'),test:BASE_TEST,
  chk:{dev:[{h:'SW-PETIT',base:true,save:true}]}},
 {id:'svi',titre:'Adresse de gestion et accès Telnet du switch',min:12,notion:'Interface VLAN 1 (SVI), ip default-gateway, lignes VTY (doc « Configuration de base d’un switch »)',
  obj:'Rendre le switch joignable et administrable à distance.',
  consigne:`<p>Donne au switch l’adresse <code>192.168.10.2/24</code> sur l’interface VLAN 1 et la passerelle <code>192.168.10.254</code>. Protège les connexions à distance (lignes VTY 0 à 15) par le mot de passe <code>cisco</code>, demandé à la connexion.</p>`,
  ind:[`Un switch n’a pas d’adresse sur ses ports : on la met sur une interface virtuelle, celle du VLAN 1. Comme un PC, il a aussi besoin d’une passerelle pour répondre à un autre réseau.`,`L’interface VLAN 1 se règle comme une interface de routeur (adresse, masque, et elle est éteinte au départ). La passerelle est une commande globale. Les lignes VTY se règlent comme la console.`,`<code>interface vlan _</code> → <code>ip address 192.168.10.2 255.255.255.0</code> → <code>no shutdown</code> · <code>ip default-________ 192.168.10.254</code> · <code>line vty 0 15</code> → <code>password cisco</code> → <code>login</code>`],
  sol:[{h:'Sur SW-PETIT (configure terminal)',c:[['interface vlan 1','Interface virtuelle de gestion.'],['ip address 192.168.10.2 255.255.255.0',''],['no shutdown','Elle est éteinte par défaut.'],['exit',''],['ip default-gateway 192.168.10.254','Passerelle du switch (il ne route pas).'],['line vty 0 15','Les 16 lignes de connexion à distance (Telnet).'],['password cisco',''],['login',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief</code> : Vlan1 en up / up (elle passe up dès qu’un port du VLAN 1 est actif).`,
  chk:{dev:[{h:'SW-PETIT',svi:{vlan:1,ip:'192.168.10.2',p:24,gw:'192.168.10.254'},vty:true,save:true}]}},
 {id:'rbase',titre:'Le routeur : base et interface',min:15,notion:'Configuration de base d’un routeur, interface LAN (cours Routeurs)',
  obj:'Configurer le routeur, passerelle du réseau.',
  consigne:`<p>Sur le routeur : nom <code>R-PETIT</code>, enable secret <code>class</code>, console <code>cisco</code> avec login, pas de recherche DNS, mots de passe chiffrés ; G0/0 en <code>192.168.10.254/24</code>, allumée ; sauvegarde.</p>`,
  ind:[`C’est la même configuration de base que le switch, plus une interface : celle qui va vers le switch.`,`Fais d’abord la base (comme sur le switch), puis entre dans G0/0 : adresse, masque complet, et rallume-la.`,`… base … · <code>interface g0/0</code> → <code>ip address 192.168.10.254 255.255.255.0</code> → <code>no ________</code>`],
  sol:[...BASE_SOL('R-PETIT').map(b=>({h:b.h,c:b.c.slice(0,-1)})),{h:'Sur R-PETIT : interface',c:[['interface g0/0',''],['ip address 192.168.10.254 255.255.255.0',''],['no shutdown',''],['end · copy running-config startup-config','']]}],
  test:`Le voyant routeur–switch passe au vert ; <code>show ip interface brief</code> : G0/0 up / up.`,
  chk:{dev:[{h:'R-PETIT',base:true,ifs:[['g0/0','192.168.10.254',24]],save:true}]}},
 {id:'pc',titre:'Les PC et le test Telnet',min:8,notion:'IP fixe d’un poste, Telnet (cours Initiation aux réseaux)',
  obj:'Configurer les PC et administrer le switch depuis un PC.',
  consigne:`<p>IP fixes : PC-CAISSE <code>.1</code>, PC-BUREAU <code>.11</code>, masque /24, passerelle le routeur. Depuis PC-BUREAU : ping du switch, ping du routeur, puis <code>telnet 192.168.10.2</code> (mot de passe <code>cisco</code>).</p>`,
  ind:[`Tous les équipements sont dans le même réseau : passerelle = le routeur.`,`Desktop › IP Configuration pour l’adresse ; Desktop › Command Prompt pour ping et telnet.`,`PC-BUREAU : 192.168.10.11 / 255.255.255.0 / passerelle 192.168.10.<b>___</b> · <code>ping 192.168.10.2</code> · <code>telnet 192.168.10.2</code>`],
  sol:[{h:'Sur les PC',c:[['PC-CAISSE','192.168.10.1 / 255.255.255.0 / passerelle 192.168.10.254'],['PC-BUREAU','192.168.10.11 / 255.255.255.0 / passerelle 192.168.10.254'],['PC-BUREAU > Command Prompt : telnet 192.168.10.2','« Password: » → cisco, puis l’invite SW-PETIT> : tu administres le switch à distance.']]}],
  test:`Les pings vers .2 et .254 répondent ; Telnet affiche l’invite <code>SW-PETIT&gt;</code>.`,
  chk:{pcs:[{n:'PC-CAISSE',ip:'192.168.10.1',p:24,gw:'192.168.10.254'},{n:'PC-BUREAU',ip:'192.168.10.11',p:24,gw:'192.168.10.254'}],ping:'un ping vers le switch (192.168.10.2)',pingWhy:'Vers le switch : son interface VLAN 1 a-t-elle l’adresse et no shutdown ? Vers le routeur : G0/0 up ?'}},
 {id:'verif',titre:'Vérifications et sauvegarde',min:10,notion:'show ip interface brief sur switch et routeur',
  obj:'Vérifier les deux équipements comme devant le jury.',
  consigne:`<p>Affiche l’état des interfaces du switch et du routeur, et vérifie que les deux configurations sont sauvegardées.</p>`,
  ind:[`Une même commande résume l’état des interfaces sur les deux équipements.`,`Sur le switch, regarde la ligne Vlan1 ; sur le routeur, la ligne GigabitEthernet0/0. Puis la configuration sauvegardée.`,`<code>show ip interface brief</code> · <code>show startup-config</code> (sur chacun)`],
  sol:[{h:'Sur SW-PETIT et R-PETIT (#)',c:[['show ip interface brief','SW : Vlan1 192.168.10.2 up / up ; R : G0/0 192.168.10.254 up / up.'],['show startup-config','Configuration sauvegardée.']]}],
  test:`Vlan1 et G0/0 up / up, et une startup-config sur les deux.`,
  chk:{dev:[{h:'SW-PETIT',what:'la sortie de show ip interface brief et show startup-config',help:'Sur le switch : <code>show ip interface brief</code> puis <code>show startup-config</code>.',state:[['vlan1','up']],save:true},{h:'R-PETIT',what:'la sortie de show ip interface brief et show startup-config',help:'Sur le routeur : <code>show ip interface brief</code> puis <code>show startup-config</code>.',state:[['g0/0','up']],save:true}]}}
 ],
 pauses:[],
 memo:[{h:'Switch administrable',c:[['interface vlan 1 · ip address … · no shutdown','Adresse de gestion.'],['ip default-gateway A.B.C.D','Passerelle du switch.'],['line vty 0 15 · password · login','Accès Telnet protégé.']]},{h:'Base',c:[['hostname · enable secret · line console 0','Sécurité minimale.'],['copy running-config startup-config','Sauvegarde.']]}]
});

/* ============================== LAB 3 : VLAN et router-on-a-stick ============================== */
const L3D={10:['fa0/1','fa0/2'],20:['fa0/11','fa0/12']};
L.push({id:'l3',lab:true,num:3,niveau:'VLAN et routeur',court:'Lab 3 · VLAN + routeur',titre:'Lab 3 : deux VLAN et un routeur (router-on-a-stick)',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Garage Rousseau</strong> (fictif) : l’<strong>atelier</strong> (VLAN 10) et le <strong>bureau</strong> (VLAN 20) partagent le même switch, mais doivent être séparés. Ils communiquent par le routeur, relié au switch par un seul câble (trunk).</p>
<p>VLAN 10 ATELIER : <code>192.168.10.0/24</code> ; VLAN 20 BUREAU : <code>192.168.20.0/24</code>. Passerelles en <code>.254</code> (sous-interfaces G0/0.10 et G0/0.20), PC en <code>.1</code> et <code>.2</code>.</p>`,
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
  consigne:`<p>Câble (PC sur les ports du schéma, switch G0/1 → routeur G0/0). Sur le switch, nom <code>SW-ROUSSEAU</code> ; crée le VLAN 10 <code>ATELIER</code> et le VLAN 20 <code>BUREAU</code> ; mets Fa0/1-2 dans le VLAN 10 et Fa0/11-12 dans le VLAN 20, en mode access.</p>`,
  ind:[`Un VLAN se crée et se nomme ; puis chaque port de PC est mis en mode « access » dans un seul VLAN.`,`Pour régler deux ports d’un coup : interface range. Vérifie ensuite avec la commande qui liste les VLAN et leurs ports.`,`<code>vlan 10</code> → <code>name ATELIER</code> · <code>interface range fa0/1 - 2</code> → <code>switchport mode ______</code> → <code>switchport access vlan __</code> · <code>show vlan brief</code>`],
  sol:[{h:'Sur SW-ROUSSEAU (configure terminal)',c:[['hostname SW-ROUSSEAU',''],['vlan 10',''],['name ATELIER',''],['vlan 20',''],['name BUREAU',''],['interface range fa0/1 - 2',''],['switchport mode access','Port pour un poste.'],['switchport access vlan 10',''],['interface range fa0/11 - 12',''],['switchport mode access',''],['switchport access vlan 20',''],['end · copy running-config startup-config','']]}],
  test:`<code>show vlan brief</code> : Fa0/1-2 sur la ligne 10 ATELIER, Fa0/11-12 sur la ligne 20 BUREAU.`,
  chk:{dev:[{h:'SW-ROUSSEAU',what:'la sortie de show vlan brief et de show running-config',help:'Sur le switch : <code>show vlan brief</code> puis <code>show running-config</code>.',vlans:[[10,'ATELIER'],[20,'BUREAU']],acc:{'fa0/1':10,'fa0/2':10,'fa0/11':20,'fa0/12':20},save:true}]}},
 {id:'trunk',titre:'Le trunk vers le routeur',min:5,notion:'Trunk 802.1Q (fiche VLAN)',
  obj:'Faire passer les deux VLAN sur le câble vers le routeur.',
  consigne:`<p>Passe le port G0/1 du switch en mode trunk.</p>`,
  ind:[`Un port access ne porte qu’un VLAN. Le lien vers le routeur doit porter les deux.`,`Une seule commande sur l’interface G0/1 du switch.`,`<code>interface g0/1</code> → <code>switchport mode _____</code>`],
  sol:[{h:'Sur SW-ROUSSEAU',c:[['interface g0/1',''],['switchport mode trunk','Les trames portent l’étiquette de leur VLAN (802.1Q).'],['end · copy running-config startup-config','']]}],
  test:`<code>show interfaces trunk</code> : G0/1 en trunking, VLAN 10 et 20 autorisés.`,
  chk:{dev:[{h:'SW-ROUSSEAU',trunk:['g0/1'],save:true}]}},
 {id:'roas',titre:'Les sous-interfaces du routeur',min:15,notion:'Router-on-a-stick : sous-interfaces, encapsulation dot1Q (fiche VLAN)',
  obj:'Donner une passerelle à chaque VLAN sur une seule interface physique.',
  consigne:`<p>Sur le routeur, nom <code>R-ROUSSEAU</code> : allume G0/0 (sans adresse), puis crée G0/0.10 (VLAN 10, <code>192.168.10.254/24</code>) et G0/0.20 (VLAN 20, <code>192.168.20.254/24</code>).</p>`,
  ind:[`Une sous-interface par VLAN, sur la même interface physique. Chacune doit savoir quelle étiquette de VLAN elle traite, et porte la passerelle de ce VLAN.`,`L’interface physique est seulement allumée. Dans chaque sous-interface : d’abord l’encapsulation (sinon IOS refuse l’adresse), puis l’adresse.`,`<code>interface g0/0</code> → <code>no shutdown</code> · <code>interface g0/0.10</code> → <code>encapsulation dot1Q __</code> → <code>ip address 192.168.10.254 255.255.255.0</code> (idem pour .20)`],
  sol:[{h:'Sur R-ROUSSEAU (configure terminal)',c:[['hostname R-ROUSSEAU',''],['interface g0/0',''],['no shutdown','Les sous-interfaces suivent son état.'],['interface g0/0.10',''],['encapsulation dot1Q 10','Traite les trames étiquetées VLAN 10.'],['ip address 192.168.10.254 255.255.255.0','Passerelle du VLAN 10.'],['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 192.168.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief</code> : G0/0, G0/0.10 et G0/0.20 en up / up.`,
  chk:{dev:[{h:'R-ROUSSEAU',subs:{par:'g0/0',l:[[10,'192.168.10.254',24],[20,'192.168.20.254',24]]},save:true}]}},
 {id:'pc',titre:'PC et tests entre VLAN',min:10,notion:'Routage inter-VLAN',
  obj:'Configurer les PC et vérifier que les VLAN communiquent par le routeur.',
  consigne:`<p>IP fixes des 4 PC (.1 et .2 de leur VLAN, /24, passerelle .254 de leur VLAN). Teste PC-AT1 → PC-AT2 (même VLAN) puis PC-AT1 → PC-BU1 (autre VLAN).</p>`,
  ind:[`La passerelle de chaque PC est la sous-interface du routeur de SON VLAN.`,`Même VLAN : le switch suffit. Autre VLAN : le paquet monte au routeur par le trunk, puis redescend.`,`PC-BU1 : 192.168.20.1 / 255.255.255.0 / passerelle 192.168.<b>__</b>.254`],
  sol:[{h:'Sur les PC',c:[['PC-AT1','192.168.10.1 / 255.255.255.0 / passerelle 192.168.10.254'],['PC-AT2','192.168.10.2 / 255.255.255.0 / passerelle 192.168.10.254'],['PC-BU1','192.168.20.1 / 255.255.255.0 / passerelle 192.168.20.254'],['PC-BU2','192.168.20.2 / 255.255.255.0 / passerelle 192.168.20.254']]}],
  test:`Les deux pings répondent.`,
  chk:{pcs:[{n:'PC-AT1',ip:'192.168.10.1',p:24,gw:'192.168.10.254'},{n:'PC-AT2',ip:'192.168.10.2',p:24,gw:'192.168.10.254'},{n:'PC-BU1',ip:'192.168.20.1',p:24,gw:'192.168.20.254'},{n:'PC-BU2',ip:'192.168.20.2',p:24,gw:'192.168.20.254'}],ping:'un ping vers l’autre VLAN',pingWhy:'Entre VLAN : passerelle du PC, trunk G0/1 du switch, encapsulation et adresses des sous-interfaces.'}},
 {id:'panne',titre:'Dépannage : deux pannes',min:15,notion:'Diagnostic : show vlan brief, show ip interface brief',
  obj:'Retrouver et corriger deux pannes en partant des symptômes.',
  consigne:`<p>Introduis ces deux pannes, puis oublie-les : sur le switch <code>interface fa0/2</code> → <code>switchport access vlan 20</code> ; sur le routeur <code>interface g0/0.20</code> → <code>shutdown</code>.</p><p>Symptômes : « PC-AT2 ne joint plus son collègue PC-AT1 » et « le bureau ne joint plus sa passerelle ». Diagnostique et corrige.</p>`,
  ind:[`Deux symptômes, deux zones : le premier reste dans un VLAN (le switch), le second touche la passerelle d’un VLAN (le routeur).`,`Sur le switch, la commande qui montre le VLAN de chaque port ; sur le routeur, celle qui montre l’état de chaque interface (cherche « administratively down »).`,`<code>show vlan brief</code> → <code>interface fa0/_</code> → <code>switchport access vlan __</code> · <code>show ip interface brief</code> → <code>interface g0/0.__</code> → <code>no ________</code>`],
  sol:[{h:'Sur SW-ROUSSEAU',c:[['show vlan brief','Fa0/2 apparaît dans le VLAN 20.'],['interface fa0/2',''],['switchport access vlan 10','Retour dans le VLAN de l’atelier.']]},{h:'Sur R-ROUSSEAU',c:[['show ip interface brief','G0/0.20 : administratively down.'],['interface g0/0.20',''],['no shutdown','']]}],
  test:`PC-AT2 joint PC-AT1 ; PC-BU1 joint 192.168.20.254 et PC-AT1.`,
  chk:{dev:[{h:'SW-ROUSSEAU',what:'la sortie de show vlan brief',help:'Après ta correction, sur le switch : <code>show vlan brief</code>.',acc:{'fa0/1':10,'fa0/2':10,'fa0/11':20,'fa0/12':20}},{h:'R-ROUSSEAU',what:'la sortie de show ip interface brief',help:'Après ta correction, sur le routeur : <code>show ip interface brief</code>.',state:[['g0/0','up'],['g0/0.10','up'],['g0/0.20','up']]}]}}
 ],
 pauses:[],
 memo:[{h:'VLAN',c:[['vlan 10 · name NOM','Créer et nommer.'],['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10','Ports des PC.'],['interface g0/1 · switchport mode trunk','Lien vers le routeur.'],['show vlan brief · show interfaces trunk','Vérifier.']]},{h:'Router-on-a-stick',c:[['interface g0/0 · no shutdown','Interface physique, sans adresse.'],['interface g0/0.10 · encapsulation dot1Q 10 · ip address …','Une sous-interface par VLAN.']]}]
});

/* ============================== LAB 4 : deux switchs, un trunk, un routeur ============================== */
L.push({id:'l4',lab:true,num:4,niveau:'2 switchs, VLAN et routeur',court:'Lab 4 · 2 switchs',titre:'Lab 4 : deux switchs reliés par un trunk',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Collège Martin</strong> (fictif) : un switch au rez-de-chaussée, un à l’étage. Les <strong>professeurs</strong> (VLAN 10) et les <strong>élèves</strong> (VLAN 20) sont présents aux deux étages. Le routeur est au rez-de-chaussée.</p>
<p>VLAN 10 PROFS : <code>10.10.10.0/24</code> ; VLAN 20 ELEVES : <code>10.10.20.0/24</code>. Passerelles <code>.254</code>.</p>`,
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
  consigne:`<p>Place le routeur, les deux switchs et les 4 PC, câble selon le schéma, puis réponds aux questions.</p>`,
  ind:[`Deux équipements du même type (switch–switch) : quel câble ?`,`En pratique les 2960 s’adaptent (auto-MDIX), mais à l’ECF on attend le câble « théorique ».`,`Switch–switch : Copper <b>_____</b>-<b>____</b> · switch–routeur : Copper <b>________</b>-<b>_______</b>`],
  sol:[{h:'Dans Packet Tracer',c:[['SW-RDC G0/1 ↔ SW-ETAGE G0/1 : Copper Cross-Over','Même type d’équipement : câble croisé.'],['SW-RDC G0/2 → R-COLLEGE G0/0 : Copper Straight-Through',''],['PC → Fa0/1 et Fa0/2 : Copper Straight-Through','']]}],
  test:`Tous les voyants entre switchs et PC passent au vert.`,
  chk:{quiz:[
   {q:'Quel câble entre deux switchs ?',o:['Droit','Croisé (Cross-Over)','Console','Série DCE'],a:1,w:'deux équipements du même type : câble croisé.'},
   {q:'Quel port de SW-RDC va vers le routeur ?',o:['G0/1','Fa0/24','G0/2','Fa0/1'],a:2,w:'G0/1 sert au lien vers SW-ETAGE, G0/2 au routeur.'},
   {q:'PC-PROF2 (étage) doit joindre PC-PROF1 (rez-de-chaussée). Par où passent ses trames ?',o:['Par le routeur','Par le trunk entre les switchs','Par aucun câble','Par le VLAN 1'],a:1,w:'même VLAN : le trunk entre switchs suffit, sans routeur.'}]}},
 {id:'vlan',titre:'Les VLAN sur les deux switchs',min:15,notion:'VLAN : à créer sur chaque switch (fiche VLAN)',
  obj:'Créer les mêmes VLAN aux deux étages et ranger les ports.',
  consigne:`<p>Sur chaque switch (noms <code>SW-RDC</code> et <code>SW-ETAGE</code>) : VLAN 10 <code>PROFS</code> et VLAN 20 <code>ELEVES</code> ; Fa0/1 en access VLAN 10, Fa0/2 en access VLAN 20.</p>`,
  ind:[`Les VLAN ne se propagent pas tout seuls : chaque switch doit les connaître.`,`Même configuration sur les deux switchs (seul le nom change). Tu peux la préparer dans un bloc-notes et la coller dans chaque CLI.`,`<code>vlan 10</code> → <code>name PROFS</code> · <code>vlan 20</code> → <code>name ELEVES</code> · <code>interface fa0/1</code> → <code>switchport mode access</code> → <code>switchport access vlan 10</code> (fa0/2 → 20)`],
  sol:['SW-RDC','SW-ETAGE'].map(n=>({h:`Sur ${n} (configure terminal)`,c:[[`hostname ${n}`,''],['vlan 10',''],['name PROFS',''],['vlan 20',''],['name ELEVES',''],['interface fa0/1',''],['switchport mode access',''],['switchport access vlan 10',''],['interface fa0/2',''],['switchport mode access',''],['switchport access vlan 20',''],['end · copy running-config startup-config','']]})),
  test:`<code>show vlan brief</code> sur chaque switch : Fa0/1 dans 10 PROFS, Fa0/2 dans 20 ELEVES.`,
  chk:{dev:['SW-RDC','SW-ETAGE'].map(h=>({h,what:'la sortie de show vlan brief et de show running-config',help:`Sur ${h} : <code>show vlan brief</code> puis <code>show running-config</code>.`,vlans:[[10,'PROFS'],[20,'ELEVES']],acc:{'fa0/1':10,'fa0/2':20},save:true}))}},
 {id:'trunk',titre:'Les trunks',min:10,notion:'Trunk entre switchs et vers le routeur (fiche VLAN)',
  obj:'Faire passer les deux VLAN entre les étages et vers le routeur.',
  consigne:`<p>Mets en trunk : sur SW-RDC, G0/1 (vers l’étage) et G0/2 (vers le routeur) ; sur SW-ETAGE, G0/1.</p>`,
  ind:[`Tout lien qui doit porter plusieurs VLAN est un trunk : entre switchs, et vers le routeur.`,`Trois ports au total, sur deux switchs.`,`SW-RDC : <code>interface range g0/1 - 2</code> → <code>switchport mode trunk</code> · SW-ETAGE : <code>interface g0/1</code> → <code>switchport mode trunk</code>`],
  sol:[{h:'Sur SW-RDC',c:[['interface range g0/1 - 2',''],['switchport mode trunk',''],['end · copy running-config startup-config','']]},{h:'Sur SW-ETAGE',c:[['interface g0/1',''],['switchport mode trunk',''],['end · copy running-config startup-config','']]}],
  test:`<code>show interfaces trunk</code> : 2 trunks sur SW-RDC, 1 sur SW-ETAGE. PC-PROF1 → <code>ping 10.10.10.2</code> répond (après l’étape PC).`,
  chk:{dev:[{h:'SW-RDC',trunk:['g0/1','g0/2'],save:true},{h:'SW-ETAGE',trunk:['g0/1'],save:true}]}},
 {id:'roas',titre:'Le routeur : sous-interfaces',min:15,notion:'Router-on-a-stick (fiche VLAN)',
  obj:'Donner une passerelle à chaque VLAN.',
  consigne:`<p>Routeur <code>R-COLLEGE</code> : allume G0/0 ; G0/0.10 en <code>10.10.10.254/24</code> (VLAN 10), G0/0.20 en <code>10.10.20.254/24</code> (VLAN 20).</p>`,
  ind:[`Comme au lab 3 : une sous-interface par VLAN, avec l’étiquette du VLAN et sa passerelle.`,`G0/0 sans adresse mais allumée ; encapsulation avant l’adresse.`,`<code>interface g0/0.10</code> → <code>encapsulation dot1Q 10</code> → <code>ip address 10.10.10.254 255.255.255.0</code>`],
  sol:[{h:'Sur R-COLLEGE (configure terminal)',c:[['hostname R-COLLEGE',''],['interface g0/0',''],['no shutdown',''],['interface g0/0.10',''],['encapsulation dot1Q 10',''],['ip address 10.10.10.254 255.255.255.0',''],['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 10.10.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief</code> : G0/0, G0/0.10, G0/0.20 up / up.`,
  chk:{dev:[{h:'R-COLLEGE',subs:{par:'g0/0',l:[[10,'10.10.10.254',24],[20,'10.10.20.254',24]]},save:true}]}},
 {id:'pc',titre:'PC et tests',min:15,notion:'Même VLAN sur deux switchs, routage inter-VLAN',
  obj:'Vérifier les deux types de communication.',
  consigne:`<p>IP fixes des 4 PC (adresses du schéma, /24, passerelle .254 de leur VLAN). Teste PC-PROF2 → PC-PROF1 (même VLAN, autre étage) puis PC-ELEVE2 → PC-PROF1 (autre VLAN).</p>`,
  ind:[`Même VLAN à l’autre étage : seul le trunk entre switchs sert. Autre VLAN : le routeur.`,`Si le premier ping échoue : trunk entre switchs ou VLAN mal créé sur un switch. Si seul le second échoue : passerelle, trunk vers le routeur, sous-interfaces.`,`PC-ELEVE2 : 10.10.20.2 / 255.255.255.0 / passerelle 10.10.<b>__</b>.254`],
  sol:[{h:'Sur les PC',c:[['PC-PROF1','10.10.10.1 / 255.255.255.0 / passerelle 10.10.10.254'],['PC-ELEVE1','10.10.20.1 / 255.255.255.0 / passerelle 10.10.20.254'],['PC-PROF2','10.10.10.2 / 255.255.255.0 / passerelle 10.10.10.254'],['PC-ELEVE2','10.10.20.2 / 255.255.255.0 / passerelle 10.10.20.254']]}],
  test:`Les deux pings répondent.`,
  chk:{pcs:[{n:'PC-PROF1',ip:'10.10.10.1',p:24,gw:'10.10.10.254'},{n:'PC-ELEVE1',ip:'10.10.20.1',p:24,gw:'10.10.20.254'},{n:'PC-PROF2',ip:'10.10.10.2',p:24,gw:'10.10.10.254'},{n:'PC-ELEVE2',ip:'10.10.20.2',p:24,gw:'10.10.20.254'}],ping:'un ping vers l’autre étage et un vers l’autre VLAN'}}
 ],
 pauses:[],
 memo:[{h:'Plusieurs switchs',c:[['Mêmes VLAN sur chaque switch','Ils ne se propagent pas seuls (sans VTP).'],['switchport mode trunk','Sur chaque lien switch–switch et switch–routeur.'],['Câble croisé','Entre deux switchs.']]},{h:'Routeur',c:[['interface g0/0.X · encapsulation dot1Q X · ip address …','Une sous-interface par VLAN.']]}]
});

/* ============================== LAB 5 : deux routeurs, routage statique ============================== */
L.push({id:'l5',lab:true,num:5,niveau:'2 routeurs',court:'Lab 5 · Routage statique',titre:'Lab 5 : deux sites, une liaison série, des routes statiques',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Pharmacie Duval</strong> (fictive) : la pharmacie du <strong>centre</strong> et son <strong>annexe</strong>, reliées par une liaison série. Chaque site a son routeur 1941 (avec un module série HWIC-2T) et son réseau.</p>
<p>Centre : <code>192.168.1.0/24</code> ; annexe : <code>192.168.2.0/24</code> ; liaison : <code>10.0.0.0/30</code> (centre <code>.1</code>, côté DCE ; annexe <code>.2</code>). Routeurs en <code>.254</code> sur leur LAN, PC en <code>.1</code>.</p>`,
 topo:`  PC-CENTRE --- [R-CENTRE] S0/0/0 (DCE) ===== S0/0/0 [R-ANNEXE] --- PC-ANNEXE
  192.168.1.1    G0/0 .254      10.0.0.0/30         G0/0 .254    192.168.2.1
                       .1                     .2
  (PC branchés directement sur G0/0 avec un câble croisé)`,
 steps:[
 {id:'cab',titre:'Matériel et câblage série',min:8,notion:'Liaison série : module HWIC-2T, côté DCE (TP routage)',
  obj:'Préparer les routeurs et câbler la liaison série.',
  consigne:`<p>Ajoute un module HWIC-2T à chaque routeur. Câble la liaison série S0/0/0 – S0/0/0 avec R-CENTRE côté DCE, et chaque PC directement sur G0/0 de son routeur. Puis réponds aux questions.</p>`,
  ind:[`Le module se glisse dans un emplacement vide de l’onglet Physical, routeur éteint.`,`Avec le câble « Serial DCE », le premier équipement cliqué devient le côté DCE (celui qui donne l’horloge). PC–routeur en direct : câble croisé.`,`Physical → interrupteur OFF → glisser <b>HWIC-2T</b> → ON · câble Serial <b>DCE</b> : cliquer d’abord sur <b>R-______</b>`],
  sol:[{h:'Dans Packet Tracer',c:[['Physical : éteindre, glisser HWIC-2T dans un emplacement, rallumer','Ajoute S0/0/0 et S0/0/1.'],['Câble Serial DCE : clic sur R-CENTRE (S0/0/0) puis R-ANNEXE (S0/0/0)','R-CENTRE devient le côté DCE.'],['PC → G0/0 : Copper Cross-Over','PC et routeur en direct : câble croisé.']]}],
  test:`Survole la liaison : une horloge apparaît côté R-CENTRE (DCE).`,
  chk:{quiz:[
   {q:'Quel module donne des ports série au 1941 ?',o:['HWIC-4ESW','HWIC-2T','NM-1FE-TX','WIC-1ENET'],a:1,w:'2T = 2 ports série.'},
   {q:'Avec le câble Serial DCE, qui devient DCE ?',o:['Le 2e équipement cliqué','Le 1er équipement cliqué','Celui qui a le plus petit nom','Les deux'],a:1,w:'le premier cliqué : ici R-CENTRE.'},
   {q:'Câble entre un PC et un routeur, en direct ?',o:['Droit','Croisé','Console','Série'],a:1,w:'PC et routeur se comportent comme deux « hôtes » : câble croisé.'}]}},
 {id:'intf',titre:'Interfaces des deux routeurs',min:17,notion:'Interfaces LAN et série, clock rate côté DCE (cours Routeurs)',
  obj:'Adresser et allumer les interfaces des deux routeurs.',
  consigne:`<p>R-CENTRE : G0/0 <code>192.168.1.254/24</code>, S0/0/0 <code>10.0.0.1/30</code> avec horloge 128000. R-ANNEXE : G0/0 <code>192.168.2.254/24</code>, S0/0/0 <code>10.0.0.2/30</code>. Toutes allumées. Noms d’hôte <code>R-CENTRE</code> et <code>R-ANNEXE</code>.</p>`,
  ind:[`Chaque routeur a deux réseaux : son LAN et la liaison. Le côté DCE donne en plus l’horloge.`,`Un /30 s’écrit 255.255.255.252 (4 adresses, 2 utilisables : .1 et .2). clock rate uniquement sur R-CENTRE.`,`<code>interface s0/0/0</code> → <code>ip address 10.0.0.1 255.255.255.___</code> → <code>clock rate 128000</code> → <code>no shutdown</code>`],
  sol:[{h:'Sur R-CENTRE',c:[['hostname R-CENTRE',''],['interface g0/0',''],['ip address 192.168.1.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.0.0.1 255.255.255.252',''],['clock rate 128000','Côté DCE seulement.'],['no shutdown',''],['end · copy running-config startup-config','']]},{h:'Sur R-ANNEXE',c:[['hostname R-ANNEXE',''],['interface g0/0',''],['ip address 192.168.2.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.0.0.2 255.255.255.252',''],['no shutdown',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief</code> sur chacun : G0/0 et S0/0/0 up / up. Depuis R-CENTRE, <code>ping 10.0.0.2</code> répond.`,
  chk:{dev:[{h:'R-CENTRE',ifs:[['g0/0','192.168.1.254',24,{lab:'LAN'}],['s0/0/0','10.0.0.1',30,{lab:'liaison',dce:true}]],save:true},{h:'R-ANNEXE',ifs:[['g0/0','192.168.2.254',24,{lab:'LAN'}],['s0/0/0','10.0.0.2',30,{lab:'liaison',dte:true}]],save:true}]}},
 {id:'pc',titre:'Les PC',min:5,notion:'Passerelle par défaut',
  obj:'Configurer les deux PC.',
  consigne:`<p>PC-CENTRE <code>192.168.1.1/24</code>, PC-ANNEXE <code>192.168.2.1/24</code>, passerelle = leur routeur. Teste PC-CENTRE → PC-ANNEXE : ça échoue, pourquoi ?</p>`,
  ind:[`Chaque PC a pour passerelle le routeur de son site.`,`Le paquet arrive à R-CENTRE… qui ne connaît pas le réseau de l’annexe : il n’est pas branché sur lui.`,`PC-ANNEXE : 192.168.2.1 / 255.255.255.0 / passerelle 192.168.2.<b>___</b>`],
  sol:[{h:'Sur les PC',c:[['PC-CENTRE','192.168.1.1 / 255.255.255.0 / passerelle 192.168.1.254'],['PC-ANNEXE','192.168.2.1 / 255.255.255.0 / passerelle 192.168.2.254'],['ping 192.168.2.1 depuis PC-CENTRE','Échec : R-CENTRE n’a pas de route vers 192.168.2.0 (étape suivante).']]}],
  test:`Chaque PC joint sa passerelle ; le ping vers l’autre site échoue (normal à ce stade).`,
  chk:{pcs:[{n:'PC-CENTRE',ip:'192.168.1.1',p:24,gw:'192.168.1.254'},{n:'PC-ANNEXE',ip:'192.168.2.1',p:24,gw:'192.168.2.254'}]}},
 {id:'static',titre:'Les routes statiques',min:15,notion:'Route statique : réseau, masque, prochain saut (cours Routeurs)',
  obj:'Apprendre à chaque routeur le réseau de l’autre site.',
  consigne:`<p>Ajoute sur chaque routeur une route statique vers le LAN de l’autre site, par l’adresse du voisin sur la liaison série.</p>`,
  ind:[`Un routeur ne connaît que les réseaux branchés sur lui. Pour l’autre LAN, il faut lui dire : « pour ce réseau, envoie à tel voisin ».`,`Trois informations : le réseau de destination, son masque, et l’adresse du routeur voisin de l’autre côté de la liaison (pas la tienne). Il faut une route dans chaque sens.`,`R-CENTRE : <code>ip route 192.168.2.0 255.255.255.0 10.0.0._</code> · R-ANNEXE : <code>ip route 192.168._.0 255.255.255.0 10.0.0._</code>`],
  sol:[{h:'Sur R-CENTRE',c:[['ip route 192.168.2.0 255.255.255.0 10.0.0.2','Pour l’annexe : envoyer à R-ANNEXE.'],['end · copy running-config startup-config','']]},{h:'Sur R-ANNEXE',c:[['ip route 192.168.1.0 255.255.255.0 10.0.0.1','Pour le centre : envoyer à R-CENTRE (la route retour).'],['end · copy running-config startup-config','']]}],
  test:`PC-CENTRE → <code>ping 192.168.2.1</code> répond ; <code>show ip route</code> montre une ligne S sur chaque routeur.`,
  chk:{dev:[{h:'R-CENTRE',routes:[['192.168.2.0',24,'10.0.0.2']],save:true},{h:'R-ANNEXE',routes:[['192.168.1.0',24,'10.0.0.1']],save:true}],ping:'un ping de PC-CENTRE vers PC-ANNEXE',pcsOpt:true,pcsLab:'PC : ping vers l’autre site (facultatif)',pingWhy:'Il faut une route dans chaque sens : le retour aussi.'}},
 {id:'def',titre:'Une route par défaut à l’annexe',min:15,notion:'Route par défaut 0.0.0.0 0.0.0.0 (cours Routeurs)',
  obj:'Simplifier la configuration de l’annexe : tout ce qui n’est pas local part vers le centre.',
  consigne:`<p>L’annexe n’a qu’une sortie : le centre. Remplace sa route statique par une <strong>route par défaut</strong> vers R-CENTRE, puis vérifie la table de routage et les pings.</p>`,
  ind:[`Une route par défaut couvre « tous les réseaux » : on l’utilise quand il n’y a qu’une seule sortie.`,`Supprime l’ancienne route (même ligne précédée de no), puis ajoute la route avec 0.0.0.0 comme réseau et comme masque.`,`<code>no ip route 192.168.1.0 255.255.255.0 10.0.0.1</code> · <code>ip route 0.0.0.0 0.0.0.0 10.0.0._</code> · <code>show ip route</code> → ligne <b>S*</b>`],
  sol:[{h:'Sur R-ANNEXE',c:[['no ip route 192.168.1.0 255.255.255.0 10.0.0.1','Supprime la route précise.'],['ip route 0.0.0.0 0.0.0.0 10.0.0.1','Route par défaut : tout le reste part vers R-CENTRE.'],['end · copy running-config startup-config',''],['show ip route','S* 0.0.0.0/0 via 10.0.0.1 et « Gateway of last resort is 10.0.0.1 ».']]}],
  test:`<code>show ip route</code> de R-ANNEXE : une ligne S* ; PC-ANNEXE → <code>ping 192.168.1.1</code> répond toujours.`,
  chk:{dev:[{h:'R-ANNEXE',routes:[['192.168.1.0',24,'10.0.0.1',{def:true}]],save:true}],ping:'un ping entre les deux PC',pcsOpt:true,pcsLab:'PC : ping entre les sites (facultatif)'}}
 ],
 pauses:[],
 memo:[{h:'Liaison série',c:[['HWIC-2T, routeur éteint','Ajoute S0/0/0 et S0/0/1.'],['clock rate 128000','Côté DCE seulement.'],['/30 = 255.255.255.252','2 adresses utilisables.']]},{h:'Routes',c:[['ip route RÉSEAU MASQUE PROCHAIN_SAUT','S, une route dans chaque sens.'],['ip route 0.0.0.0 0.0.0.0 PROCHAIN_SAUT','Route par défaut, S*.'],['no ip route …','Supprimer.']]}]
});

window.ECF_DATA.push(...L);
})();
