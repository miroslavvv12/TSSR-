/* =========================================================
   2. COMMANDES
   ========================================================= */
const CATS={cisco:{n:'Cisco IOS',ps:'R1#'},cmd:{n:'Windows (cmd)',ps:'C:\\>'},ps:{n:'PowerShell',ps:'PS C:\\>'},ad:{n:'Comptes & AD',ps:'PS C:\\>'},linux:{n:'Linux',ps:'$'}};
// [catégorie, question, réponses acceptées, explication, invite de commande éventuelle, 1 = hors cours (vérifié sur learn.microsoft.com)]
const CMDS=[
 ['cisco','Passer du mode utilisateur au mode privilégié.',['enable'],'Le prompt passe de R1> à R1#.','R1>'],
 ['cisco','Entrer en mode de configuration globale.',['configure terminal'],'Abrégé en « conf t ». Le prompt devient R1(config)#.'],
 ['cisco','Afficher la table de routage.',['show ip route'],'C = directement connecté, S = statique, R = RIP, O = OSPF, * = route par défaut.'],
 ['cisco','Afficher un résumé des interfaces avec leur IP et leur état.',['show ip interface brief'],'Abrégé « sh ip int br ». Colonnes Status / Protocol : up/up = interface fonctionnelle.'],
 ['cisco','Afficher la configuration en cours (en RAM).',['show running-config'],'Abrégé « sh run ».'],
 ['cisco','Sauvegarder la configuration pour qu\'elle survive au redémarrage.',['copy running-config startup-config','write memory','write'],'running-config (RAM) → startup-config (NVRAM). « wr » marche aussi.'],
 ['cisco','Nommer le routeur « R1 ».',['hostname R1'],'En mode configuration globale.','R1(config)#'],
 ['cisco','Activer l\'interface sur laquelle tu es positionné.',['no shutdown'],'Les interfaces de routeur sont éteintes par défaut.','R1(config-if)#'],
 ['cisco','Donner l\'adresse 192.168.1.1/24 à l\'interface.',['ip address 192.168.1.1 255.255.255.0'],'Cisco attend le masque en décimal, pas en /24.','R1(config-if)#'],
 ['cisco','Créer une route statique vers 10.0.0.0/8 en passant par 192.168.1.254.',['ip route 10.0.0.0 255.0.0.0 192.168.1.254'],'Syntaxe : ip route <réseau> <masque> <passerelle suivante ou interface de sortie>.','R1(config)#'],
 ['cisco','Créer une route par défaut vers 192.168.1.254.',['ip route 0.0.0.0 0.0.0.0 192.168.1.254'],'0.0.0.0/0 = « tout le reste ». Elle apparaît avec S* dans la table.','R1(config)#'],
 ['cisco','Protéger le mode privilégié par le mot de passe chiffré « cisco ».',['enable secret cisco'],'« enable secret » est haché, contrairement à « enable password ».','R1(config)#'],
 ['cisco','Chiffrer tous les mots de passe affichés en clair dans la configuration.',['service password-encryption'],'Chiffrement faible (type 7), mais évite la lecture par-dessus l\'épaule.','R1(config)#'],
 ['cisco','Empêcher le routeur de chercher un serveur DNS quand tu tapes une commande inconnue.',['no ip domain-lookup'],'Évite l\'attente « Translating… » après une faute de frappe.','R1(config)#'],
 ['cisco','Relayer les requêtes DHCP de ce réseau vers le serveur 192.168.10.5.',['ip helper-address 192.168.10.5'],'Sur l\'interface côté clients. Le broadcast DHCP ne traverse pas un routeur sans relais.','R1(config-if)#'],
 ['cisco','Afficher la liste des VLAN du switch et leurs ports.',['show vlan brief'],'Abrégé « sh vlan br ».','SW1#'],
 ['cisco','Créer le VLAN 10.',['vlan 10'],'Ensuite « name COMPTA » pour le nommer.','SW1(config)#'],
 ['cisco','Mettre le port en mode accès.',['switchport mode access'],'Un port d\'accès appartient à un seul VLAN (poste, imprimante…).','SW1(config-if)#'],
 ['cisco','Affecter le port au VLAN 10.',['switchport access vlan 10'],'Le port doit être en mode access.','SW1(config-if)#'],
 ['cisco','Configurer le port en trunk.',['switchport mode trunk'],'Un trunk transporte plusieurs VLAN (étiquettes 802.1Q) entre switchs ou vers un routeur.','SW1(config-if)#'],
 ['cisco','Afficher la table d\'adresses MAC du switch.',['show mac address-table'],'Associe chaque MAC apprise à un port et un VLAN.','SW1#'],
 ['cisco','Voir les équipements Cisco voisins directement connectés.',['show cdp neighbors'],'CDP = protocole de découverte Cisco (couche 2).'],
 ['cisco','Afficher la version d\'IOS et la durée de fonctionnement.',['show version'],'Abrégé « sh ver ».'],
 // Cours Les routeurs : exemple R1 (10.0.0.1) - R2 (10.0.0.2), réseaux 192.168.1.0/24 et 192.168.2.0/24
 ['cisco','Sur R1, ajouter la route statique vers 192.168.2.0/24 en passant par R2 (10.0.0.2).',['ip route 192.168.2.0 255.255.255.0 10.0.0.2'],'Exemple de ton cours : R1 ne connaît pas nativement 192.168.2.0/24.','R1(config)#'],
 ['cisco','Sur R2, ajouter la route statique de retour vers 192.168.1.0/24 en passant par R1 (10.0.0.1).',['ip route 192.168.1.0 255.255.255.0 10.0.0.1'],'Sans cette 2e route, la réponse de PC2 ne revient pas : il y a 2 routes à ajouter.','R2(config)#'],
 ['cisco','Activer le protocole de routage RIP.',['router rip'],'Le prompt devient R1(config-router)#.','R1(config)#'],
 ['cisco','Passer RIP en version 2 (prise en charge du CIDR).',['version 2'],'La version 1 ne gère que les masques par classe (/8, /16, /24).','R1(config-router)#'],
 ['cisco','Annoncer le réseau 192.168.1.0 dans RIP.',['network 192.168.1.0'],'On déclare chaque réseau directement connecté que RIP doit annoncer.','R1(config-router)#',2],
 // Fiches « configuration de base d'un switch / d'un routeur »
 ['cisco','Entrer dans l\'interface VLAN 1 du switch, pour lui donner son adresse de gestion.',['interface vlan 1'],'Cette adresse sert seulement à joindre le switch (ping, telnet) et à l\'administrer. Pense au no shutdown.','S1(config)#'],
 ['cisco','Indiquer au switch sa passerelle par défaut : le routeur 192.168.1.1.',['ip default-gateway 192.168.1.1'],'La passerelle d\'un switch = l\'adresse du routeur de son réseau.','S1(config)#'],
 ['cisco','Entrer dans la configuration de la ligne console.',['line console 0'],'Le prompt devient (config-line)#.','R1(config)#'],
 ['cisco','Sur cette ligne, définir le mot de passe « cisco ».',['password cisco'],'Il ne sera demandé qu\'avec la commande login.','R1(config-line)#'],
 ['cisco','Faire demander le mot de passe de la ligne.',['login'],'Sans login, le mot de passe de la ligne n\'est jamais demandé.','R1(config-line)#'],
 ['cisco','Empêcher les messages du système de couper ce que tu tapes.',['logging synchronous'],'À mettre sur la ligne console et sur les lignes vty.','R1(config-line)#'],
 ['cisco','Entrer dans les 16 lignes d\'accès à distance d\'un switch 2960.',['line vty 0 15'],'Sur un routeur, c\'est line vty 0 4 (5 connexions).','S1(config)#'],
 ['cisco','Entrer dans les 5 lignes d\'accès à distance d\'un routeur.',['line vty 0 4'],'Sur un switch 2960, c\'est line vty 0 15.','R1(config)#'],
 ['cisco','Sur l\'interface série côté DCE, régler l\'horloge à 128000.',['clock rate 128000'],'Seulement côté DCE. Jamais sur un switch.','R1(config-if)#'],
 ['cisco','Vérifier de quel côté (DCE ou DTE) est le câble de l\'interface série S0/0/0.',['show controllers s0/0/0','show controllers serial0/0/0'],'La ligne « DCE V.35 » indique le côté qui doit donner l\'horloge (clock rate).','R1#'],
 // VLAN et NAT/PAT : hors cours (2 = syntaxe Cisco IOS)
 ['cisco','Nommer le VLAN 10 « COMPTA ».',['name compta'],'On est dans le VLAN après la commande « vlan 10 ». Puis exit.','SW1(config-vlan)#'],
 ['cisco','N\'autoriser que les VLAN 10 et 20 sur ce trunk.',['switchport trunk allowed vlan 10,20'],'Par défaut, un trunk laisse passer tous les VLAN. Exemple du cours : switchport trunk allowed vlan 1,5,11,1002-1005.','SW1(config-if)#'],
 ['cisco','Mettre le VLAN 99 comme VLAN natif de ce trunk.',['switchport trunk native vlan 99'],'Le VLAN natif circule sans étiquette sur le trunk ; il doit être le même des deux côtés.','SW1(config-if)#'],
 ['cisco','Sur ce port trunk, choisir l\'encapsulation 802.1Q.',['switchport trunk encapsulation dot1q'],'Vu dans ton cours, avant switchport mode trunk. Sur les switchs récents, seul 802.1Q existe et la commande peut être refusée.','SW1(config-if)#'],
 ['cisco','Désactiver la négociation automatique du trunk sur ce port.',['switchport nonegotiate'],'Le port reste trunk sans négocier avec le voisin (exemple de ton cours).','SW1(config-if)#'],
 ['cisco','Mettre le VLAN 20 comme VLAN voix sur ce port (téléphone IP + PC).',['switchport voice vlan 20'],'Le port reste en access pour le PC (VLAN data) et ajoute le VLAN voix pour le téléphone.','SW1(config-if)#',2],
 ['cisco','Créer le domaine VTP nommé TEST.',['vtp domain test'],'Réponse du switch : Changing VTP domain name from NULL to TEST.','SW1(config)#'],
 ['cisco','Passer le switch en mode VTP serveur.',['vtp mode server'],'Les autres modes : vtp mode client, vtp mode transparent.','SW1(config)#'],
 ['cisco','Passer le switch en mode VTP client.',['vtp mode client'],'Il reçoit les VLAN du serveur et ne peut pas en créer.','SW1(config)#'],
 ['cisco','Passer le switch en mode VTP transparent (maquette).',['vtp mode transparent'],'Il modifie ses VLAN en local et ne les propage pas.','SW1(config)#'],
 ['cisco','Mettre le mot de passe VTP cisco123.',['vtp password cisco123'],'Réponse : Setting device VLAN database password to cisco123.','SW1(config)#'],
 ['cisco','Activer la version 2 de VTP.',['vtp version 2'],'À faire sur tous les switchs : la version doit être la même dans le domaine.','SW1(config)#'],
 ['cisco','Afficher l\'état VTP (domaine, mode, numéro de révision).',['show vtp status'],'Abrégé « sh vtp st ». Regarde VTP Operating Mode et Configuration Revision.','SW1#'],
 ['cisco','Créer la sous-interface G0/0.10 (router-on-a-stick).',['interface g0/0.10','interface gigabitethernet0/0.10'],'Une sous-interface par VLAN, sur le lien trunk vers le switch.','R1(config)#',2],
 ['cisco','Sur cette sous-interface, étiqueter le trafic avec le VLAN 10.',['encapsulation dot1q 10'],'Puis ip address 192.168.10.254 255.255.255.0 : c\'est la passerelle du VLAN 10.','R1(config-subif)#',2],
 ['cisco','Déclarer l\'interface comme côté réseau local pour la NAT.',['ip nat inside'],'Côté Internet : ip nat outside.','R1(config-if)#',2],
 ['cisco','Déclarer l\'interface comme côté Internet pour la NAT.',['ip nat outside'],'','R1(config-if)#',2],
 ['cisco','Autoriser le réseau 192.168.1.0/24 dans la liste d\'accès 1 (les postes à traduire).',['access-list 1 permit 192.168.1.0 0.0.0.255'],'Cisco attend un masque inversé (wildcard) : 0.0.0.255 pour un /24.','R1(config)#',2],
 ['cisco','Activer la PAT : traduire la liste 1 avec l\'adresse de G0/1, en partageant cette adresse.',['ip nat inside source list 1 interface g0/1 overload','ip nat inside source list 1 interface gigabitethernet0/1 overload'],'« overload » = la PAT de ton cours : plusieurs postes, une seule adresse publique, distingués par le port source externe.','R1(config)#',2],
 ['cisco','NAT statique : 192.168.1.10 est toujours vu comme 203.0.113.10.',['ip nat inside source static 192.168.1.10 203.0.113.10'],'Utile pour un serveur joignable depuis Internet.','R1(config)#',2],
 ['cisco','Redirection de port : ce qui arrive sur 203.0.113.5 port TCP 80 va vers 192.168.1.10 port 80.',['ip nat inside source static tcp 192.168.1.10 80 203.0.113.5 80'],'C\'est l\'exemple du serveur web derrière la box de ton cours. Ordre : adresse et port internes, puis adresse et port publics.','R1(config)#',2],
 ['cisco','Afficher les traductions NAT en cours.',['show ip nat translations'],'Colonnes Inside local (adresse privée) et Inside global (adresse publique).','R1#',2],
 ['cmd','Afficher la configuration IP complète (MAC, DNS, DHCP, bail…).',['ipconfig /all'],'Sans /all, on ne voit que IP, masque et passerelle.'],
 ['cmd','Vider le cache DNS du poste.',['ipconfig /flushdns'],'Utile après une modification d\'enregistrement DNS.'],
 ['cmd','Afficher le cache DNS du poste.',['ipconfig /displaydns'],''],
 ['cmd','Libérer le bail DHCP.',['ipconfig /release'],'Le poste rend son adresse au serveur.'],
 ['cmd','Demander un nouveau bail DHCP.',['ipconfig /renew'],'Déclenche un échange DHCP avec le serveur.'],
 ['cmd','Interroger le DNS pour connaître l\'IP de www.exemple.fr.',['nslookup www.exemple.fr'],'Indique aussi quel serveur DNS a répondu.'],
 ['cmd','Afficher le chemin (les routeurs traversés) jusqu\'à 8.8.8.8.',['tracert 8.8.8.8'],'Sous Linux : traceroute.'],
 ['cmd','Pinguer 8.8.8.8 en continu jusqu\'à Ctrl+C.',['ping -t 8.8.8.8','ping 8.8.8.8 -t'],'Par défaut, Windows n\'envoie que 4 requêtes.'],
 ['cmd','Afficher la table de routage du poste Windows.',['route print','netstat -r'],''],
 ['cmd','Afficher la table ARP (correspondances IP ↔ MAC).',['arp -a'],''],
 ['cmd','Lister les connexions et les ports en écoute en numérique, avec le PID.',['netstat -ano','netstat -aon'],'-a toutes, -n numérique, -o PID du processus.'],
 ['ad','Forcer l\'application immédiate des stratégies de groupe (GPO) sur le poste.',['gpupdate /force'],'Sinon, les GPO se rafraîchissent toutes les 90 minutes environ.','C:\\>',1],
 ['ad','Afficher les GPO appliquées à l\'utilisateur et à l\'ordinateur.',['gpresult /r'],'gpresult /h rapport.html pour un rapport détaillé.','C:\\>',1],
 ['ad','Ouvrir la console « Utilisateurs et ordinateurs Active Directory ».',['dsa.msc'],'Dans Exécuter (Win+R) ou en ligne de commande.','C:\\>',1],
 ['ad','Ouvrir la console de gestion des stratégies de groupe.',['gpmc.msc'],'','C:\\>',1],
 ['cmd','Ouvrir la console DHCP.',['dhcpmgmt.msc'],''],
 ['cmd','Ouvrir la console DNS.',['dnsmgmt.msc'],''],
 ['cmd','Ouvrir l\'observateur d\'événements.',['eventvwr.msc','eventvwr'],'Journaux Système, Application, Sécurité.'],
 ['cmd','Ouvrir la console des services.',['services.msc'],''],
 ['ps','Afficher la configuration IP des cartes réseau.',['get-netipconfiguration','get-netipaddress','gip'],'Équivalent PowerShell de ipconfig.'],
 ['ps','Tester si le port 443 répond sur le serveur SRV01.',['test-netconnection srv01 -port 443','tnc srv01 -port 443','test-netconnection -computername srv01 -port 443'],'Pratique pour vérifier qu\'un pare-feu laisse passer un service.'],
 ['ps','Lister les services et leur état.',['get-service'],''],
 ['ps','Redémarrer le service « Spooler ».',['restart-service spooler','restart-service -name spooler'],'Spooler = service d\'impression.'],
 ['ad','Afficher le compte AD de l\'utilisateur jdupont.',['get-aduser jdupont'],'Ajoute -Properties * pour voir toutes ses propriétés.','',1],
 ['ad','Créer l\'unité d\'organisation (OU) « Compta ».',['new-adorganizationalunit -name compta'],'Une OU sert à ranger les objets et à leur appliquer des GPO.','',1],
 ['ad','Installer le rôle AD DS (Services de domaine Active Directory), avec ses consoles.',['install-windowsfeature ad-domain-services -includemanagementtools'],'Sans -IncludeManagementTools, les consoles (dsa.msc…) ne sont pas installées. Le serveur n\'est pas encore contrôleur de domaine : il faut ensuite le promouvoir.','',1],
 ['ps','Renommer l\'ordinateur en SRV01.',['rename-computer -newname srv01','rename-computer srv01'],'Un redémarrage est nécessaire.'],
 ['ad','Joindre l\'ordinateur au domaine tssr.local.',['add-computer -domainname tssr.local'],'Demande un compte autorisé à joindre le domaine, puis un redémarrage.','',1],
 ['ps','Redémarrer l\'ordinateur.',['restart-computer'],''],
 ['ps','Obtenir l\'aide de la cmdlet Get-Service.',['get-help get-service','help get-service','get-service -?'],''],
 ['linux','Afficher les adresses IP des interfaces.',['ip a','ip addr','ip address','ip addr show','ip address show','ifconfig'],'ifconfig est l\'ancienne commande (net-tools).'],
 ['linux','Afficher la table de routage.',['ip route','ip r','ip route show','route -n'],''],
 ['linux','Afficher le dossier courant.',['pwd'],'print working directory.'],
 ['linux','Donner les droits 755 au fichier script.sh.',['chmod 755 script.sh','chmod u=rwx,go=rx script.sh'],'7 = rwx (propriétaire), 5 = r-x (groupe), 5 = r-x (autres).'],
 ['linux','Donner le fichier rapport.txt à l\'utilisateur jdupont et au groupe compta.',['chown jdupont:compta rapport.txt','chown jdupont.compta rapport.txt'],''],
 ['linux','Installer le paquet openssh-server sur Debian.',['apt install openssh-server','apt-get install openssh-server','sudo apt install openssh-server','sudo apt-get install openssh-server'],'Commence par apt update.'],
 ['linux','Voir l\'état du service ssh.',['systemctl status ssh','sudo systemctl status ssh','service ssh status'],''],
 ['linux','Redémarrer le service ssh.',['systemctl restart ssh','sudo systemctl restart ssh','service ssh restart'],''],
 ['linux','Activer le service ssh au démarrage.',['systemctl enable ssh','sudo systemctl enable ssh'],'« enable --now » l\'active et le démarre.'],
 ['linux','Lister les ports TCP en écoute avec le processus.',['ss -tlnp','ss -ltnp','ss -tulnp','sudo ss -tlnp','sudo ss -tulnp','netstat -tlnp'],'-t TCP, -u UDP, -l écoute, -n numérique, -p processus.'],
 ['linux','Créer l\'utilisateur jdupont avec son dossier personnel.',['adduser jdupont','useradd -m jdupont','sudo adduser jdupont','sudo useradd -m jdupont'],'adduser (Debian) est interactif ; useradd -m crée le /home.'],
 ['linux','Changer le mot de passe de jdupont.',['passwd jdupont','sudo passwd jdupont'],''],
 ['linux','Interroger le DNS pour www.exemple.fr (outil détaillé).',['dig www.exemple.fr','nslookup www.exemple.fr','host www.exemple.fr'],''],
 ['linux','Chercher « error » dans /var/log/syslog.',['grep error /var/log/syslog','grep "error" /var/log/syslog','grep -i error /var/log/syslog'],'-i pour ignorer la casse. Sur Debian 12 et plus, ce fichier n\'existe pas par défaut : journalctl | grep -i error.'],
 ['linux','Suivre en direct la fin du fichier /var/log/syslog.',['tail -f /var/log/syslog','journalctl -f'],'Sur Debian 12 et plus, seul journalctl -f marche par défaut.'],
 // Comptes locaux : TP « Commandes MS-DOS » et « Utilisateurs et groupes locaux »
 ['ad','Créer l\'utilisateur local Alice avec le mot de passe P@ss2026.',['net user alice P@ss2026 /add'],'Vu dans ton TP MS-DOS. net user gère les comptes de la base locale (SAM).','C:\\>'],
 ['ad','Ajouter Alice au groupe local Administrateurs.',['net localgroup administrateurs alice /add'],'Sur un Windows en anglais, le groupe s\'appelle Administrators.','C:\\>'],
 // EIGRP : syntaxe Cisco IOS standard (hors cours), vérifiée dans le simulateur
 ['cisco','Activer EIGRP dans le système autonome (AS) 10.',['router eigrp 10'],'Le numéro d\'AS doit être le même sur tous les routeurs, sinon ils ne deviennent jamais voisins. Le prompt devient R1(config-router)#.','R1(config)#',2],
 ['cisco','Dans EIGRP, annoncer le réseau 10.1.1.0/30 avec son masque générique.',['network 10.1.1.0 0.0.0.3'],'Masque générique = 255 − chaque octet du masque : 255.255.255.252 → 0.0.0.3.','R1(config-router)#',2],
 ['cisco','Dans EIGRP, annoncer le réseau 192.168.1.0/24 avec son masque générique.',['network 192.168.1.0 0.0.0.255'],'/24 = 255.255.255.0 → masque générique 0.0.0.255.','R1(config-router)#',2],
 ['cisco','Dans EIGRP, annoncer le réseau 172.16.10.0/25 avec son masque générique.',['network 172.16.10.0 0.0.0.127'],'/25 = 255.255.255.128 → 255 − 128 = 127 → 0.0.0.127.','R1(config-router)#',2],
 ['cisco','Désactiver le résumé automatique par classe dans EIGRP.',['no auto-summary'],'Chaque sous-réseau est alors annoncé avec son vrai masque.','R1(config-router)#',2],
 ['cisco','Afficher les voisins EIGRP.',['show ip eigrp neighbors'],'Chaque ligne = un voisin : son adresse et l\'interface par laquelle on le joint.','R1#',2],
 ['cisco','Afficher seulement les routes apprises par EIGRP.',['show ip route eigrp'],'Lettre D (distance 90) ; D EX ou D*EX pour les routes externes (distance 170).','R1#',2],
 ['cisco','Rendre l\'interface G0/1 (côté PC) passive dans EIGRP.',['passive-interface g0/1','passive-interface gigabitethernet0/1'],'Plus de Hello sur cette interface, mais son réseau reste annoncé. Jamais vers un autre routeur.','R1(config-router)#',2],
 ['cisco','Créer l\'interface loopback 1.',['interface loopback 1','interface loopback1','interface lo1','int lo1','int loopback 1'],'Interface virtuelle, toujours allumée. Le prompt devient R1(config-if)#.','R1(config)#',2],
 ['cisco','Créer une route par défaut qui sort par l\'interface Loopback1.',['ip route 0.0.0.0 0.0.0.0 loopback1','ip route 0.0.0.0 0.0.0.0 lo1'],'0.0.0.0 0.0.0.0 = toutes les destinations. Elle apparaît en S* dans la table.','R1(config)#',2],
 ['cisco','Faire annoncer par EIGRP les routes statiques du routeur (dont la route par défaut).',['redistribute static'],'Les autres routeurs la reçoivent en D*EX : D = EIGRP, * = par défaut, EX = externe (distance 170).','R1(config-router)#',2],
 // HSRP et GLBP : TP 2.4.3.4 « Configuration des protocoles HSRP et GLBP » (p. 5-8)
 ['cisco','HSRP : créer le groupe 1 avec l\'adresse IP virtuelle 192.168.1.254.',['standby 1 ip 192.168.1.254'],'Sur l\'interface côté LAN (G0/1). Même groupe et même adresse sur tous les routeurs du groupe.','R1(config-if)#'],
 ['cisco','HSRP : donner la priorité 150 à ce routeur dans le groupe 1.',['standby 1 priority 150'],'Par défaut 100. La plus haute priorité devient le routeur actif.','R1(config-if)#'],
 ['cisco','HSRP : permettre à ce routeur de reprendre la place d\'actif quand il revient (groupe 1).',['standby 1 preempt'],'Sans preempt, le routeur de secours resterait actif.','R1(config-if)#'],
 ['cisco','Afficher le résumé de l\'état HSRP (une ligne par groupe).',['show standby brief'],'Colonnes : priorité, P (preempt), état Active/Standby, routeur actif, de secours, adresse virtuelle.','R1#'],
 ['cisco','Supprimer le groupe HSRP 1 de l\'interface.',['no standby 1'],'Utilisé dans le TP avant de passer à GLBP.','R1(config-if)#'],
 ['cisco','GLBP : créer le groupe 1 avec l\'adresse IP virtuelle 192.168.1.254.',['glbp 1 ip 192.168.1.254'],'Sur l\'interface côté LAN, sur chaque routeur du groupe.','R1(config-if)#'],
 ['cisco','GLBP : partager la charge à tour de rôle (groupe 1).',['glbp 1 load-balancing round-robin'],'L\'AVG donne à tour de rôle la MAC virtuelle de chaque routeur (0007.b400.0101, 0102…).','R1(config-if)#'],
 ['cisco','Afficher le résumé de l\'état GLBP.',['show glbp brief'],'Une ligne pour l\'AVG (Fwd -), puis une par forwarder avec sa MAC virtuelle.','R1#'],
 ['ad','Désactiver le compte local Alice.',['net user alice /active:no'],'/active:yes pour le réactiver.','C:\\>'],
 ['ad','Supprimer le compte local Alice.',['net user alice /delete'],'','C:\\>'],
 ['ad','Créer le groupe local TSSR.',['net localgroup tssr /add'],'','C:\\>'],
 ['ad','Afficher le nom de l\'utilisateur connecté (domaine\\utilisateur).',['whoami'],'','C:\\>'],
 ['ad','Afficher les groupes dont fait partie l\'utilisateur connecté.',['whoami /groups'],'Pratique pour vérifier un problème de droits (groupe manquant).','C:\\>',1],
 ['ad','Ouvrir la console « Utilisateurs et groupes locaux ».',['lusrmgr.msc'],'Aussi dans Gestion de l\'ordinateur. N\'existe pas sur un contrôleur de domaine.','C:\\>',1],
 // Active Directory : hors cours, syntaxe vérifiée sur learn.microsoft.com
 ['ad','Promouvoir le serveur en créant une nouvelle forêt nommée tssr.local.',['install-addsforest -domainname tssr.local'],'Le serveur devient le premier contrôleur de domaine. Il demande le mot de passe DSRM (mode restauration) et installe le DNS par défaut.','',1],
 ['ad','Créer l\'utilisateur AD jdupont.',['new-aduser -name jdupont','new-aduser -name jdupont -samaccountname jdupont'],'Le compte est créé désactivé s\'il n\'a pas de mot de passe : ajoute -AccountPassword et -Enabled $true.','',1],
 ['ad','Afficher toutes les propriétés du compte AD jdupont.',['get-aduser jdupont -properties *'],'Sans -Properties, on ne voit qu\'une dizaine de propriétés de base.','',1],
 ['ad','Lister tous les utilisateurs du domaine.',['get-aduser -filter *'],'-Filter est obligatoire quand on ne donne pas d\'identité.','',1],
 ['ad','Lister tous les ordinateurs du domaine.',['get-adcomputer -filter *'],'','',1],
 ['ad','Créer le groupe global GG_Compta.',['new-adgroup -name gg_compta -groupscope global'],'-GroupScope est obligatoire : DomainLocal, Global ou Universal.','',1],
 ['ad','Ajouter jdupont au groupe GG_Compta.',['add-adgroupmember -identity gg_compta -members jdupont'],'-Identity = le groupe, -Members = qui on ajoute.','',1],
 ['ad','Lister les membres du groupe GG_Compta.',['get-adgroupmember gg_compta'],'','',1],
 ['ad','Désactiver le compte AD jdupont.',['disable-adaccount jdupont'],'Enable-ADAccount pour le réactiver.','',1],
 ['ad','Déverrouiller le compte AD jdupont (trop d\'essais de mot de passe).',['unlock-adaccount jdupont'],'Un compte verrouillé n\'est pas désactivé : il a dépassé le nombre d\'essais autorisé par la stratégie de mot de passe.','',1],
 ['ad','Trouver tous les comptes verrouillés du domaine.',['search-adaccount -lockedout'],'Ajoute -UsersOnly pour ne voir que les utilisateurs.','',1],
 ['ad','Réinitialiser le mot de passe de jdupont (il te sera demandé).',['set-adaccountpassword jdupont -reset'],'-Reset réinitialise sans connaître l\'ancien mot de passe.','',1],
 ['ad','Obliger jdupont à changer son mot de passe à la prochaine connexion.',['set-aduser jdupont -changepasswordatlogon $true'],'Bonne pratique après une réinitialisation par le support.','',1],
];
const norm=(s,cat)=>{s=s.trim().toLowerCase().replace(/["']/g,'').replace(/\s+/g,' ');if(cat==='cmd')s=s.replace(/\s*\/\s*/g,' /').replace(/^(\S+) \//,'$1 /');return s};
// PowerShell : l'ordre des paramètres ne compte pas, et « Cmdlet x » vaut « Cmdlet -Identity x ».
const PS_POS={'new-aduser':['-name'],'new-adgroup':['-name'],'new-adorganizationalunit':['-name'],'get-aduser':['-identity'],'set-aduser':['-identity'],
 'disable-adaccount':['-identity'],'enable-adaccount':['-identity'],'unlock-adaccount':['-identity'],'set-adaccountpassword':['-identity'],'get-adcomputer':['-identity'],
 'get-adgroupmember':['-identity'],'add-adgroupmember':['-identity','-members'],'add-computer':['-domainname'],'install-windowsfeature':['-name'],
 'restart-service':['-name'],'get-service':['-name'],'test-netconnection':['-computername'],'get-help':['-name'],'rename-computer':['-newname']};
const PS_ALIAS={'add-windowsfeature':'install-windowsfeature','tnc':'test-netconnection','help':'get-help'};
const PS_SWITCH=new Set(['-reset','-lockedout','-includemanagementtools','-usersonly','-force','-installdns']);
function psCanon(s){
  const t=s.trim().toLowerCase().replace(/["']/g,'').replace(/\s+/g,' ').split(' ');
  const cmd=PS_ALIAS[t[0]]||t[0],named={},pos=[];
  for(let k=1;k<t.length;k++){
    if(t[k].startsWith('-')&&t[k].length>1){const m=t[k].match(/^(-[^:]+):(.+)$/);
      if(m)named[m[1]]=m[2];else if(PS_SWITCH.has(t[k])||k+1>=t.length||t[k+1].startsWith('-'))named[t[k]]='$true';else{named[t[k]]=t[k+1];k++}}
    else pos.push(t[k]);
  }
  (PS_POS[cmd]||[]).forEach((p,k)=>{if(pos[0]!==undefined&&named[p]===undefined)named[p]=pos.shift()});
  return cmd+' '+pos.join(' ')+' '+Object.keys(named).sort().map(k=>k+'='+named[k]).join(' ');
}
const isPs=s=>/^[a-z]+-[a-z]+/i.test(s.trim());
const VAL_KW=new Set(['hostname','name','password','secret','description','domain','domain-name','username','motd','pool']);
// g0/1, gi0/1, gigabitethernet0/1 → gi0/1 ; f0/1, fa0/1, fastethernet0/1 → fa0/1 ; s0/0/0, se0/0/0, serial0/0/0 → se0/0/0
const ifTok=t=>{const m=t.match(/^([a-z]+)(\d[\d\/.]*)$/);if(!m)return t;const p=m[1];
  if('gigabitethernet'.startsWith(p))return 'gi'+m[2];if('fastethernet'.startsWith(p))return 'fa'+m[2];if('serial'.startsWith(p))return 'se'+m[2];return t};
function matches(input,ans,cat){
  if((cat==='ps'||cat==='ad')&&isPs(ans))return psCanon(input)===psCanon(ans);
  if(cat==='ad')cat='cmd';
  const a=norm(input,cat),b=norm(ans,cat);if(a===b)return true;
  if(cat!=='cisco')return false;
  const x=a.split(' ').map(ifTok),y=b.split(' ').map(ifTok);
  if(x.length!==y.length)return false;
  // mots-clés abrégeables (conf t, sh run) ; les valeurs (nom, mot de passe, description…) doivent être tapées en entier
  return x.every((t,i)=>/^[a-z-]+$/.test(y[i])&&!VAL_KW.has(y[i-1])?y[i].startsWith(t):t===y[i]);
}

