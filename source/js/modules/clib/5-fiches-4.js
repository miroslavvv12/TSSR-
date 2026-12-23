/* Fiches 4/4 : IPv6, AAA, supervision, vérification, maintenance, WAN */
F({id:'ipv6-routage', c:'ipv6', d:'r', t:'Activer le routage IPv6',
k:'ipv6 unicast-routing activer routage ipv6 ra router advertisement',
b:'Autoriser le routeur à router l\'IPv6 et à envoyer des annonces RA (nécessaires au SLAAC).',
m:['gc'],
s:[['gc','ipv6 unicast-routing','Active le routage IPv6 et l\'envoi de RA.']],
ex:`R1(config)# ipv6 unicast-routing`,
v:['show running-config | include ipv6 unicast','show ipv6 interface g0/0'],
pg:['Sans cette commande, le routeur a des adresses IPv6 mais ne route pas et n\'envoie pas de RA : les postes ne s\'autoconfigurent pas.'],
no:'no ipv6 unicast-routing',
see:['ipv6-adresse','slaac','ipv6-route'],
pr:["modes-cli"],
prw:{"modes-cli": "ipv6 unicast-routing se tape en configuration globale."}});

F({id:'ipv6-adresse', c:'ipv6', d:'both', t:'Adresser une interface en IPv6',
k:'ipv6 address adresse globale link-local lien local fe80 eui-64 prefixe /64 ipv6 enable',
b:'Donner une adresse IPv6 globale et/ou link-local à une interface.',
m:['if'],
s:[['if','ipv6 address <adresse>/<préfixe>','Adresse globale (ex. 2001:db8:acad:1::1/64).'],
['if','ipv6 address <préfixe>/64 eui-64','Partie hôte calculée depuis la MAC.'],
['if','ipv6 address fe80::<x> link-local','Link-local manuelle (plus lisible).'],
['if','ipv6 enable','Seulement une link-local automatique.']],
ex:`R1(config)# interface g0/0
R1(config-if)# ipv6 address 2001:db8:acad:1::1/64
R1(config-if)# ipv6 address fe80::1 link-local
R1(config-if)# no shutdown`,
pr:['ipv6-routage'],
v:['show ipv6 interface brief','show ipv6 interface g0/0','ping ipv6 2001:db8:acad:1::10'],
pg:['Une interface peut avoir plusieurs adresses IPv6 : « ipv6 address » AJOUTE, il ne remplace pas (utiliser no ipv6 address <ancienne>).','Switch 2960 : il faut d\'abord sdm prefer dual-ipv4-and-ipv6 default puis reload pour avoir l\'IPv6 sur une SVI.'],
no:'no ipv6 address 2001:db8:acad:1::1/64',
see:['slaac','dhcpv6','ospfv3']});

F({id:'slaac', c:'ipv6', d:'both', t:'SLAAC : autoconfiguration IPv6',
k:'slaac autoconfiguration stateless address autoconfig ra annonce routeur ipv6 automatique',
b:'Les hôtes construisent eux-mêmes leur adresse à partir du préfixe annoncé par le routeur (RA).',
m:['gc','if'],
s:[['gc','ipv6 unicast-routing','Le routeur envoie des RA sur ses interfaces IPv6.'],
['if','ipv6 address autoconfig','Une interface Cisco se configure elle-même par SLAAC (client).'],
['if','ipv6 nd ra suppress','Arrêter les RA sur une interface.']],
ex:`R1(config)# ipv6 unicast-routing
R1(config)# interface g0/0
R1(config-if)# ipv6 address 2001:db8:acad:1::1/64

R2(config)# interface g0/1
R2(config-if)# ipv6 address autoconfig`,
pr:['ipv6-routage','ipv6-adresse'],
v:['show ipv6 interface g0/0','ipconfig  (Windows : adresse 2001:db8:acad:1:…)','show ipv6 routers'],
pg:['Le préfixe doit être un /64 pour SLAAC.','Le DNS n\'est pas fourni par SLAAC seul : ajouter DHCPv6 stateless (ou RDNSS).'],
no:'no ipv6 address autoconfig',
see:['dhcpv6']});

F({id:'dhcpv6', c:'ipv6', d:'r', t:'DHCPv6 stateless et stateful',
k:'dhcpv6 dhcp ipv6 stateless stateful pool other-config-flag managed-config-flag m flag o flag dns ipv6 relais',
b:'Fournir le DNS (stateless) ou les adresses complètes (stateful) aux clients IPv6.',
m:['gc','dhcp6','if'],
s:[['gc','ipv6 dhcp pool <nom>','Crée le pool.'],
['dhcp6','dns-server <ipv6> / domain-name <dom>','Options.'],
['dhcp6','address prefix <préfixe>/64','Stateful uniquement : adresses distribuées.'],
['if','ipv6 dhcp server <nom>','Lie le pool à l\'interface.'],
['if','ipv6 nd other-config-flag','Flag O = stateless (SLAAC + infos DHCPv6).'],
['if','ipv6 nd managed-config-flag','Flag M = stateful (adresse via DHCPv6).'],
['if','ipv6 dhcp relay destination <ipv6-serveur>','Relais DHCPv6.']],
ex:`R1(config)# ipv6 dhcp pool STATELESS
R1(config-dhcpv6)# dns-server 2001:db8:acad:1::53
R1(config-dhcpv6)# domain-name tssr.lan
R1(config-dhcpv6)# exit
R1(config)# interface g0/0
R1(config-if)# ipv6 nd other-config-flag
R1(config-if)# ipv6 dhcp server STATELESS`,
pr:['ipv6-adresse','slaac'],
v:['show ipv6 dhcp pool','show ipv6 dhcp binding','show ipv6 dhcp interface'],
pg:['En stateful, ajouter ipv6 nd prefix default no-autoconfig pour empêcher les postes de faire AUSSI du SLAAC.','La passerelle n\'est jamais donnée par DHCPv6 : elle vient toujours du RA.'],
no:'no ipv6 dhcp pool STATELESS / no ipv6 nd other-config-flag',
see:['slaac','dhcp-serveur']});

F({id:'ipv6-route', c:'ipv6', d:'r', t:'Routes statiques IPv6',
k:'route statique ipv6 route par defaut ::/0 next hop link-local',
b:'Routes manuelles et route par défaut en IPv6.',
m:['gc'],
s:[['gc','ipv6 route <préfixe>/<lg> <next-hop>','Via une adresse globale.'],
['gc','ipv6 route <préfixe>/<lg> <interface> <fe80::x>','Via une link-local : l\'interface est obligatoire.'],
['gc','ipv6 route ::/0 <next-hop>','Route par défaut.']],
ex:`R1(config)# ipv6 route 2001:db8:acad:2::/64 2001:db8:acad:12::2
R1(config)# ipv6 route ::/0 g0/1 fe80::2`,
pr:['ipv6-routage'],
v:['show ipv6 route','show ipv6 route static','traceroute ipv6 2001:db8:acad:2::1'],
pg:['Next-hop link-local sans interface : refusé.'],
no:'no ipv6 route 2001:db8:acad:2::/64 2001:db8:acad:12::2',
see:['route-statique','ospfv3']});

F({id:'ospfv3', c:'ipv6', d:'r', t:'OSPFv3 pour IPv6',
k:'ospfv3 ospf ipv6 router ospf ipv6 ospf area routage dynamique ipv6',
b:'Routage dynamique OSPF pour IPv6, activé par interface.',
m:['gc','rtr6','if'],
s:[['gc','ipv6 router ospf <process>','Processus OSPFv3.'],
['rtr6','router-id <a.b.c.d>','OBLIGATOIRE si le routeur n\'a aucune adresse IPv4.'],
['if','ipv6 ospf <process> area <n>','Active OSPFv3 sur l\'interface (pas de commande network).'],
['rtr6','passive-interface <int>','Interface passive.'],
['rtr6','default-information originate','Diffuse ::/0.']],
ex:`R1(config)# ipv6 unicast-routing
R1(config)# ipv6 router ospf 10
R1(config-rtr)# router-id 1.1.1.1
R1(config-rtr)# passive-interface g0/0
R1(config-rtr)# exit
R1(config)# interface g0/0
R1(config-if)# ipv6 ospf 10 area 0
R1(config-if)# interface g0/1
R1(config-if)# ipv6 ospf 10 area 0`,
pr:['ipv6-routage','ipv6-adresse'],
v:['show ipv6 ospf neighbor','show ipv6 route ospf','show ipv6 protocols','show ipv6 ospf interface brief'],
pg:['« %OSPFv3: Router process 10 is not running, please configure a router-id » : router-id manquant.','Les voisins communiquent avec leurs adresses link-local.'],
no:'no ipv6 router ospf 10',
see:['ospf-base','ipv6-route']});

F({id:'acl-ipv6', c:'ipv6', d:'r', t:'ACL IPv6 (ipv6 traffic-filter)',
k:'acl ipv6 access-list traffic-filter filtrer ipv6 nd icmp',
b:'Filtrer le trafic IPv6 (ACL toujours nommées, toujours « étendues »).',
m:['gc','acl6','if'],
s:[['gc','ipv6 access-list <NOM>','Crée l\'ACL.'],
['acl6','{permit | deny} <protocole> <source/préfixe> <dest/préfixe> [eq <port>]','Règle.'],
['if','ipv6 traffic-filter <NOM> {in | out}','Applique (pas ip access-group).']],
ex:`R1(config)# ipv6 access-list BLOQUE-LAB
R1(config-ipv6-acl)# deny ipv6 2001:db8:acad:10::/64 2001:db8:acad:1::/64
R1(config-ipv6-acl)# permit ipv6 any any
R1(config-ipv6-acl)# exit
R1(config)# interface g0/0
R1(config-if)# ipv6 traffic-filter BLOQUE-LAB in`,
pr:['ipv6-adresse'],
v:['show ipv6 access-list','show ipv6 interface g0/0'],
pg:['Les messages ND (NS/NA) sont permis implicitement avant le deny final ; un « deny ipv6 any any » explicite les bloque.'],
no:'no ipv6 traffic-filter BLOQUE-LAB in / no ipv6 access-list BLOQUE-LAB',
see:['acl-etendue']});

F({id:'aaa-local', c:'aaa', d:'both', t:'AAA avec base locale',
k:'aaa new-model authentication login default local method list liste methodes authentification',
b:'Activer le cadre AAA et authentifier les connexions avec les comptes locaux (base pour RADIUS/TACACS+).',
m:['gc','line'],
s:[['gc','aaa new-model','Active AAA (change immédiatement le comportement des lignes).'],
['gc','aaa authentication login default local','Liste par défaut : comptes locaux.'],
['gc','aaa authentication login <LISTE> local','Liste nommée.'],
['line','login authentication <LISTE>','Applique une liste nommée à une ligne.']],
ex:`R1(config)# username admin privilege 15 secret Adm1n!2026
R1(config)# aaa new-model
R1(config)# aaa authentication login default local
R1(config)# aaa authentication login CONSOLE local
R1(config)# line console 0
R1(config-line)# login authentication CONSOLE`,
pr:['utilisateur-local'],
v:['show running-config | include aaa','debug aaa authentication'],
pg:['Créer un compte local AVANT aaa new-model, sinon risque de s\'enfermer dehors (VTY).','Avec AAA, les commandes « login » et « password » des lignes ne servent plus.'],
no:'no aaa new-model',
see:['radius','dot1x']});

F({id:'radius', c:'aaa', d:'both', t:'AAA avec RADIUS ou TACACS+',
k:'radius tacacs serveur authentification centralisee nps ise aaa group key secret partage',
b:'Authentifier les administrateurs auprès d\'un serveur central (NPS Windows, ISE…), avec la base locale en secours.',
m:['gc','radius'],
s:[['gc','radius server <NOM>','Déclare le serveur (syntaxe moderne).'],
['radius','address ipv4 <ip> auth-port 1812 acct-port 1813','Adresse et ports.'],
['radius','key <secret>','Secret partagé (identique sur le serveur).'],
['gc','aaa authentication login default group radius local','RADIUS, puis local si le serveur ne répond pas.'],
['gc','aaa authorization exec default group radius local','Autorisation (niveau de privilège).'],
['gc','tacacs server <NOM> / address ipv4 / key','Équivalent TACACS+ (group tacacs+).'],
['gc','radius-server host <ip> key <secret>','Ancienne syntaxe (Packet Tracer, vieux IOS).']],
ex:`R1(config)# aaa new-model
R1(config)# radius server NPS1
R1(config-radius-server)# address ipv4 192.168.1.20 auth-port 1812 acct-port 1813
R1(config-radius-server)# key Rad!usS3cret
R1(config-radius-server)# exit
R1(config)# aaa authentication login default group radius local
R1(config)# aaa authorization exec default group radius local`,
pr:['aaa-local'],
v:['show aaa servers','test aaa group radius admin MotDePasse legacy','debug radius'],
pg:['« local » en fin de liste ne sert QUE si le serveur est injoignable, pas si l\'utilisateur est refusé.','Le routeur doit être déclaré comme client RADIUS sur le serveur, avec le même secret.'],
no:'no radius server NPS1 / no aaa authentication login default',
see:['aaa-local','dot1x']});

F({id:'dot1x', c:'aaa', d:'sw', t:'802.1X sur les ports d\'un switch',
k:'802.1x dot1x authentification port nac radius supplicant authenticator controle acces reseau',
b:'Exiger qu\'un poste s\'authentifie (via RADIUS) avant d\'avoir accès au réseau.',
m:['gc','if'],
s:[['gc','aaa authentication dot1x default group radius','Méthode 802.1X.'],
['gc','dot1x system-auth-control','Active 802.1X globalement.'],
['if','authentication port-control auto','Port contrôlé.'],
['if','dot1x pae authenticator','Le switch joue l\'authentificateur.']],
ex:`SW1(config)# aaa new-model
SW1(config)# aaa authentication dot1x default group radius
SW1(config)# dot1x system-auth-control
SW1(config)# interface f0/1
SW1(config-if)# switchport mode access
SW1(config-if)# authentication port-control auto
SW1(config-if)# dot1x pae authenticator`,
pr:['radius','port-access'],
v:['show dot1x all','show authentication sessions'],
pg:['Le poste doit avoir le service d\'authentification filaire activé (Windows : Wired AutoConfig).'],
no:'no authentication port-control auto',
see:['radius']});

F({id:'cdp', c:'supervision', d:'both', t:'CDP : découvrir les voisins Cisco',
k:'cdp cisco discovery protocol voisins neighbors decouverte topologie',
b:'Voir les équipements Cisco directement connectés (nom, modèle, port, IP).',
m:['pe','gc','if'],
s:[['pe','show cdp neighbors','Liste des voisins.'],
['pe','show cdp neighbors detail','Avec IP, version IOS, VLAN natif.'],
['gc','no cdp run','Désactive CDP partout.'],
['if','no cdp enable','Désactive sur un port (ex. vers Internet).']],
ex:`R1# show cdp neighbors
Device ID   Local Intrfce   Holdtme   Capability   Platform   Port ID
SW1         Gig 0/0         152       S I          WS-C2960   Gig 0/1`,
v:['show cdp','show cdp interface'],
pg:['CDP divulgue des infos : le couper vers l\'extérieur et les ports utilisateurs (sauf téléphones IP).'],
no:'cdp run / cdp enable',
see:['lldp','voice-vlan'],
pr:["etat-interfaces"],
prw:{"etat-interfaces": "CDP ne voit les voisins que sur les interfaces actives (up/up)."}});

F({id:'lldp', c:'supervision', d:'both', t:'LLDP : découverte standard des voisins',
k:'lldp link layer discovery protocol 802.1ab voisins multi constructeur',
b:'Équivalent standard de CDP, utile avec des équipements d\'autres marques.',
m:['gc','if','pe'],
s:[['gc','lldp run','Active LLDP (désactivé par défaut).'],
['if','no lldp transmit / no lldp receive','Par port et par sens.'],
['pe','show lldp neighbors [detail]','Voisins.']],
ex:`SW1(config)# lldp run
SW1# show lldp neighbors`,
v:['show lldp','show lldp neighbors detail'],
pg:['Les infos apparaissent après le premier envoi (30 s par défaut).'],
no:'no lldp run',
see:['cdp'],
pr:["cdp"],
prw:{"cdp": "Même principe que CDP, en version standard (toutes marques)."}});

F({id:'ntp', c:'supervision', d:'both', t:'NTP et horloge',
k:'ntp heure horloge clock date synchroniser temps fuseau timezone ete summer-time ntp server master',
b:'Synchroniser l\'heure (indispensable pour les logs, les certificats, l\'AAA).',
m:['pe','gc'],
s:[['pe','clock set <hh:mm:ss> <jour> <mois> <année>','Réglage manuel.'],
['gc','clock timezone CET 1','Fuseau horaire.'],
['gc','clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00','Heure d\'été.'],
['gc','ntp server <ip>','Serveur de temps.'],
['gc','ntp master <strate>','Faire de l\'équipement un serveur NTP.'],
['gc','ntp update-calendar','Mettre à jour l\'horloge matérielle.']],
ex:`R1# clock set 14:30:00 4 December 2026
R1(config)# clock timezone CET 1
R1(config)# clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00
R1(config)# ntp server 192.168.1.10

SW1(config)# ntp server 192.168.1.254`,
v:['show clock detail','show ntp status','show ntp associations'],
pg:['La synchronisation peut prendre plusieurs minutes (« Clock is unsynchronized »).','clock set se tape en mode privilégié, pas en config.'],
no:'no ntp server 192.168.1.10',
see:['syslog'],
pr:["ping-traceroute"],
prw:{"ping-traceroute": "Le serveur NTP doit être joignable : teste-le d'abord avec ping."}});

F({id:'syslog', c:'supervision', d:'both', t:'Syslog : journaux locaux et serveur',
k:'syslog logs journal journalisation logging host trap niveau severite timestamps horodatage',
b:'Horodater les messages et les envoyer vers un serveur Syslog.',
m:['gc'],
s:[['gc','service timestamps log datetime msec','Horodatage précis.'],
['gc','logging host <ip>','Serveur Syslog (ou logging <ip>).'],
['gc','logging trap <niveau>','Niveau max envoyé (0 emergencies … 7 debugging ; défaut 6).'],
['gc','logging buffered <taille> [niveau]','Garder les logs en RAM.'],
['gc','logging source-interface <int>','IP source des messages.']],
p:[['Niveaux','0 emergencies, 1 alerts, 2 critical, 3 errors, 4 warnings, 5 notifications, 6 informational, 7 debugging.']],
ex:`R1(config)# service timestamps log datetime msec
R1(config)# logging buffered 16384 informational
R1(config)# logging host 192.168.1.50
R1(config)# logging trap warnings`,
pr:['ntp'],
v:['show logging'],
pg:['Sans NTP, les horodatages sont faux et les logs inexploitables.','logging trap warnings envoie les niveaux 0 à 4.'],
no:'no logging host 192.168.1.50',
see:['ntp','snmp']});

F({id:'snmp', c:'supervision', d:'both', t:'SNMP (v2c et v3)',
k:'snmp supervision monitoring community communaute traps zabbix prtg centreon v3 v2c',
b:'Permettre à un outil de supervision de lire l\'état de l\'équipement et recevoir des alertes (traps).',
m:['gc'],
s:[['gc','snmp-server community <chaîne> ro [<acl>]','v2c lecture seule (rw = écriture : à éviter).'],
['gc','snmp-server location <texte> / contact <texte>','Infos d\'inventaire.'],
['gc','snmp-server host <ip> version 2c <chaîne>','Destination des traps.'],
['gc','snmp-server enable traps','Active l\'envoi des traps.'],
['gc','snmp-server group <G> v3 priv','v3 : groupe avec chiffrement.'],
['gc','snmp-server user <U> <G> v3 auth sha <mdp> priv aes 128 <mdp>','v3 : utilisateur.']],
ex:`R1(config)# access-list 20 permit host 192.168.1.50
R1(config)# snmp-server community Sup3rv1s ro 20
R1(config)# snmp-server location Salle serveur Bat A
R1(config)# snmp-server contact admin@tssr.lan
R1(config)# snmp-server host 192.168.1.50 version 2c Sup3rv1s
R1(config)# snmp-server enable traps`,
v:['show snmp','show snmp community','show snmp user'],
pg:['Ne jamais garder « public » / « private ».','v2c circule en clair : SNMPv3 authPriv en production.'],
no:'no snmp-server community Sup3rv1s',
see:['syslog'],
pr:["acl-standard", "ntp"],
prw:{"acl-standard": "Une ACL standard limite les postes autorisés à interroger l'équipement.", "ntp": "Une heure juste rend les alertes (traps) exploitables."}});

F({id:'show-essentiels', c:'verification', d:'both', t:'Les commandes show essentielles',
k:'show verifier afficher controler running-config version ip route mac address-table vlan brief interfaces trunk protocols commandes de verification',
b:'Les vérifications à connaître par cœur, par thème.',
m:['pe'],
s:[['pe','show running-config','Configuration active.'],
['pe','show startup-config','Configuration sauvegardée.'],
['pe','show version','IOS, uptime, mémoire, registre de config, modèle.'],
['pe','show ip interface brief','Interfaces, IP, états.'],
['pe','show ip route','Table de routage (C, L, S, O, D, R…).'],
['pe','show ip protocols','Protocoles de routage actifs et réseaux annoncés.'],
['pe','show vlan brief','VLAN et ports access.'],
['pe','show interfaces trunk','Trunks, VLAN natifs, VLAN autorisés.'],
['pe','show mac address-table','Table MAC du switch.'],
['pe','show ip arp','Table ARP.'],
['pe','show spanning-tree','STP : racine, rôles, états.'],
['pe','show etherchannel summary','État des agrégats.'],
['pe','show cdp neighbors','Voisins Cisco.'],
['pe','show flash: / show boot','Fichiers et image de démarrage.']],
ex:`R1# show ip route
Codes: L - local, C - connected, S - static, O - OSPF, D - EIGRP, R - RIP
Gateway of last resort is 203.0.113.1 to network 0.0.0.0
S*    0.0.0.0/0 [1/0] via 203.0.113.1
C     192.168.1.0/24 is directly connected, GigabitEthernet0/0
L     192.168.1.254/32 is directly connected, GigabitEthernet0/0
O     192.168.20.0/24 [110/2] via 10.0.12.2, 00:05:12, GigabitEthernet0/1`,
v:['show ?'],
pg:['[110/2] = [distance administrative / métrique].','En mode config, préfixer avec do.'],
no:'Commandes de lecture.',
see:['filtrer-show','etat-interfaces','depannage-methode'],
pr:["modes-cli"],
prw:{"modes-cli": "show se tape en mode privilégié (#), ou avec do devant en configuration."}});

F({id:'filtrer-show', c:'verification', d:'both', t:'Filtrer l\'affichage (| include, section, begin)',
k:'filtrer pipe include exclude section begin grep rechercher dans la config sortie',
b:'Ne garder que les lignes utiles d\'un show.',
m:['pe'],
s:[['pe','show <…> | include <texte>','Lignes contenant le texte.'],
['pe','show <…> | exclude <texte>','Lignes ne le contenant pas.'],
['pe','show running-config | section <mot>','Bloc complet (ex. router ospf, line vty).'],
['pe','show <…> | begin <texte>','À partir de la première occurrence.'],
['pe','show running-config interface <int>','Config d\'une seule interface.']],
ex:`SW1# show running-config | section line vty
SW1# show ip interface brief | include up
SW1# show running-config | include hostname|enable`,
v:['show running-config | ?'],
pg:['Le filtre est sensible à la casse.','| permet des expressions régulières (a|b = a ou b).'],
no:'Commandes de lecture.',
see:['show-essentiels','aide-cli'],
pr:["show-essentiels"],
prw:{"show-essentiels": "On filtre la sortie d'une commande show : connais d'abord les show utiles."}});

F({id:'ping-traceroute', c:'verification', d:'both', t:'Ping, ping étendu, traceroute',
k:'ping traceroute tracert test connectivite joignable echo source repeat etendu extended',
b:'Tester la connectivité et trouver où elle s\'arrête.',
m:['pe','ue'],
s:[['pe','ping <ip>','5 échos. ! = réponse, . = délai dépassé, U = injoignable.'],
['pe','ping <ip> source <int> repeat <n> size <octets>','Ping avec IP source choisie.'],
['pe','ping','Sans argument : ping étendu interactif.'],
['pe','traceroute <ip>','Liste les routeurs traversés.'],
['pe','ping ipv6 <adresse>','Test IPv6.']],
ex:`R1# ping 192.168.20.1 source g0/0 repeat 100
Type escape sequence to abort.
Sending 100, 100-byte ICMP Echos to 192.168.20.1
!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
Success rate is 100 percent (100/100)`,
v:['show ip route <destination>'],
pg:['Premier ping « .!!!! » = délai de résolution ARP : normal.','Un ping depuis le routeur part de l\'interface de sortie : utiliser source pour tester le retour vers un LAN.','Ctrl+Shift+6 interrompt.'],
no:'—',
see:['depannage-methode','debug'],
pr:["ip-interface-routeur", "svi-gestion"],
prw:{"ip-interface-routeur": "Il faut des interfaces adressées et actives pour tester.", "svi-gestion": "Sur un switch, c'est l'adresse de gestion (SVI) qui permet de pinguer."}});

F({id:'debug', c:'verification', d:'both', t:'Debug : voir les événements en temps réel',
k:'debug undebug all terminal monitor depanner temps reel trace evenements',
b:'Afficher en direct ce que fait un protocole (à utiliser avec prudence).',
m:['pe'],
s:[['pe','debug <protocole>','Ex. debug ip ospf adj, debug ip dhcp server events, debug ip nat.'],
['pe','undebug all','Arrête tous les debugs (ou no debug all).'],
['pe','terminal monitor','Afficher les debugs dans une session SSH/Telnet.'],
['pe','show debugging','Debugs actifs.']],
ex:`R1# terminal monitor
R1# debug ip ospf adj
R1# undebug all
All possible debugging has been turned off`,
v:['show debugging'],
pg:['Sur un équipement chargé, un debug verbeux (debug all, debug ip packet) peut le saturer.','Taper « u all » d\'avance pour couper vite.'],
no:'undebug all / terminal no monitor',
see:['ping-traceroute','syslog'],
pr:["show-essentiels"],
prw:{"show-essentiels": "Essaie d'abord les show : un debug charge l'équipement."}});

F({id:'mac-arp', c:'verification', d:'both', t:'Tables MAC et ARP',
k:'mac address-table arp table cam trouver un poste localiser apprendre vider clear',
b:'Localiser un poste (sur quel port, quelle IP) et vider les tables.',
m:['pe'],
s:[['pe','show mac address-table [dynamic] [interface <int>] [vlan <id>]','Table MAC du switch.'],
['pe','show mac address-table address <mac>','Sur quel port est cette MAC.'],
['pe','clear mac address-table dynamic','Vide les entrées dynamiques.'],
['pe','show ip arp / show arp','Correspondances IP ↔ MAC.'],
['pe','clear arp-cache','Vide le cache ARP.']],
ex:`SW1# show mac address-table address 0050.7966.6800
          Mac Address Table
Vlan    Mac Address       Type        Ports
  10    0050.7966.6800    DYNAMIC     Fa0/3`,
v:['show mac address-table count'],
pg:['Une MAC vue sur un trunk = le poste est derrière un autre switch : suivre CDP.','Les entrées vieillissent après 300 s par défaut.'],
no:'—',
see:['port-security','cdp'],
pr:["ping-traceroute"],
prw:{"ping-traceroute": "Les tables se remplissent quand du trafic passe : un ping suffit à les alimenter."}});

F({id:'depannage-methode', c:'verification', d:'both', t:'Méthode de dépannage couche par couche',
k:'depannage troubleshooting methode panne diagnostic ca marche pas probleme reseau osi',
b:'Ordre de vérification quand « ça ne passe pas ».',
m:['pe'],
s:[['pe','show ip interface brief','1. Physique : up/up ? administratively down ?'],
['pe','show interfaces status / show vlan brief','2. Bon VLAN ? port err-disabled ?'],
['pe','show interfaces trunk','3. Trunk monté, VLAN autorisé et actif ?'],
['pe','show ip interface / show running-config interface','4. Bonne IP, bon masque, bonne passerelle ?'],
['pe','show ip route','5. Route vers la destination ET route de retour ?'],
['pe','show access-lists / show ip nat translations','6. Une ACL ou le NAT bloque-t-il ?'],
['pe','ping / traceroute','7. Où le trafic s\'arrête-t-il ?']],
ex:`R1# show ip interface brief
R1# show ip route 192.168.20.0
R1# ping 192.168.20.1 source g0/0
R1# traceroute 192.168.20.1`,
v:['show logging'],
pg:['Toujours penser au chemin retour.','Côté PC : ipconfig /all, passerelle et masque.'],
no:'—',
see:['etat-interfaces','show-essentiels','ping-traceroute'],
pr:["etat-interfaces", "show-essentiels", "ping-traceroute"],
prw:{"etat-interfaces": "Couche 1-2 : savoir lire l'état des interfaces.", "show-essentiels": "Couche 3 : routes, adresses, protocoles.", "ping-traceroute": "Tester et trouver où ça s'arrête."}});

F({id:'recuperation-mdp-routeur', c:'maintenance', d:'r', t:'Récupération de mot de passe (routeur)',
k:'recuperation mot de passe oublie perdu password recovery rommon confreg 0x2142 0x2102 break registre',
b:'Reprendre la main sur un routeur dont on a perdu le mot de passe, sans perdre sa configuration.',
m:['rommon','pe','gc'],
s:[['rommon','(interrompre le démarrage)','Ctrl+Pause (ou Break) dans les 60 s → invite rommon.'],
['rommon','confreg 0x2142','Ignorer la startup-config au prochain démarrage.'],
['rommon','reset','Redémarre (répondre no au setup).'],
['pe','copy startup-config running-config','Récupère l\'ancienne config.'],
['gc','enable secret <nouveau>','Nouveau mot de passe (et lignes si besoin).'],
['gc','config-register 0x2102','Remet le registre normal.'],
['pe','copy running-config startup-config','Sauvegarde.']],
ex:`rommon 1 > confreg 0x2142
rommon 2 > reset
...
Would you like to enter the initial configuration dialog? [yes/no]: no
Router> enable
Router# copy startup-config running-config
R1# configure terminal
R1(config)# enable secret N0uv3au!
R1(config)# config-register 0x2102
R1(config)# end
R1# copy running-config startup-config
R1# reload`,
v:['show version | include register'],
pg:['Après copy start run, les interfaces sont souvent shutdown : faire no shutdown.','Oublier config-register 0x2102 : au prochain reload, la config est encore ignorée.','Nécessite un accès physique (console).'],
no:'config-register 0x2102',
see:['recuperation-mdp-switch','boot-ios'],
pr:["boot-ios"],
prw:{"boot-ios": "La méthode change le registre de configuration (0x2142 puis retour à 0x2102) : comprends son rôle."}});

F({id:'recuperation-mdp-switch', c:'maintenance', d:'sw', t:'Récupération de mot de passe (switch 2960)',
k:'recuperation mot de passe switch oublie bouton mode flash_init config.text rename',
b:'Reprendre la main sur un switch Catalyst en contournant config.text.',
m:['rommon','pe'],
s:[['rommon','(bouton Mode à la mise sous tension)','Maintenir ~15 s jusqu\'à l\'invite switch:.'],
['rommon','flash_init','Initialise la flash.'],
['rommon','rename flash:config.text flash:config.old','Cache la config.'],
['rommon','boot','Démarre sans config.'],
['pe','rename flash:config.old flash:config.text','Remet le fichier.'],
['pe','copy flash:config.text system:running-config','Recharge la config.'],
['gc','enable secret <nouveau>','Puis sauvegarder.']],
ex:`switch: flash_init
switch: rename flash:config.text flash:config.old
switch: boot
Switch> enable
Switch# rename flash:config.old flash:config.text
Switch# copy flash:config.text system:running-config
SW1# configure terminal
SW1(config)# enable secret N0uv3au!
SW1(config)# end
SW1# copy running-config startup-config`,
v:['dir flash:'],
pg:['Les noms de fichiers varient selon modèle : faire dir flash: d\'abord.'],
no:'—',
see:['recuperation-mdp-routeur'],
pr:["copy-run-start"],
prw:{"copy-run-start": "À la fin, il faut recharger puis réécrire la configuration sauvegardée."}});

F({id:'boot-ios', c:'maintenance', d:'both', t:'Image IOS de démarrage (boot system, registre)',
k:'boot system ios image demarrage firmware flash registre config-register show version show boot',
b:'Choisir l\'image IOS chargée au démarrage et comprendre le registre de configuration.',
m:['gc','pe'],
s:[['pe','show version','Image utilisée, registre (0x2102 = normal).'],
['pe','dir flash:','Fichiers présents.'],
['gc','boot system flash:<fichier.bin>','Image à charger.'],
['gc','config-register 0x2102','Démarrage normal.'],
['pe','reload [in <min> | at <hh:mm>]','Redémarrage (éventuellement planifié).'],
['pe','reload cancel','Annule un reload planifié.']],
ex:`R1(config)# boot system flash:c1900-universalk9-mz.SPA.157-3.M8.bin
R1(config)# end
R1# copy running-config startup-config
R1# reload in 5`,
v:['show boot','show version'],
pg:['Une faute dans le nom de l\'image : le routeur prend la première image valide ou tombe en ROMMON.','« reload in 10 » avant une modif risquée à distance = filet de sécurité.'],
no:'no boot system',
see:['ios-mise-a-jour','recuperation-mdp-routeur'],
pr:["copy-tftp"],
prw:{"copy-tftp": "Garde une copie de l'IOS et de la configuration avant de changer d'image."}});

F({id:'ios-mise-a-jour', c:'maintenance', d:'both', t:'Mettre à jour l\'IOS (copy tftp flash)',
k:'mise a jour ios upgrade firmware copier image tftp flash verify md5',
b:'Copier une nouvelle image dans la flash et démarrer dessus.',
m:['pe','gc'],
s:[['pe','show flash:','Espace libre.'],
['pe','copy tftp: flash:','Demande serveur et nom de fichier.'],
['pe','verify /md5 flash:<fichier>','Contrôle d\'intégrité.'],
['gc','boot system flash:<fichier>','Démarrer sur la nouvelle image.']],
ex:`R1# copy tftp: flash:
Address or name of remote host []? 192.168.1.50
Source filename []? c1900-universalk9-mz.SPA.157-3.M8.bin
R1# verify /md5 flash:c1900-universalk9-mz.SPA.157-3.M8.bin
R1(config)# boot system flash:c1900-universalk9-mz.SPA.157-3.M8.bin`,
pr:['copy-tftp'],
v:['show version','show boot'],
pg:['Sauvegarder l\'ancienne image et la config avant.','Garder l\'ancienne image si la place le permet (retour arrière).'],
no:'delete flash:<ancienne image>',
see:['boot-ios','copy-tftp']});

F({id:'gre', c:'wan', d:'r', t:'Tunnel GRE entre deux sites',
k:'gre tunnel site a site interface tunnel source destination vpn encapsulation',
b:'Relier deux sites par un tunnel IP (non chiffré) pour y faire passer routage et trafic.',
m:['gc','if'],
s:[['gc','interface tunnel <n>','Interface tunnel.'],
['if','ip address <ip> <masque>','Réseau du tunnel.'],
['if','tunnel source <int | ip>','Interface/IP publique locale.'],
['if','tunnel destination <ip>','IP publique distante.'],
['if','tunnel mode gre ip','Mode GRE (défaut).']],
ex:`R1(config)# interface tunnel 0
R1(config-if)# ip address 172.16.0.1 255.255.255.252
R1(config-if)# tunnel source g0/1
R1(config-if)# tunnel destination 198.51.100.2
R1(config-if)# exit
R1(config)# ip route 192.168.2.0 255.255.255.0 172.16.0.2`,
pr:['route-defaut'],
v:['show interfaces tunnel 0','show ip interface brief | include Tunnel','ping 172.16.0.2'],
pg:['GRE ne chiffre pas : ajouter IPsec pour la confidentialité.','La destination du tunnel doit être joignable hors tunnel (sinon recursive routing).'],
no:'no interface tunnel 0',
see:['ppp','ospf-base']});

F({id:'ppp', c:'wan', d:'r', t:'Liaison série : PPP, CHAP, clock rate',
k:'serie serial ppp chap pap hdlc encapsulation clock rate dce dte wan',
b:'Configurer une liaison série (labos Packet Tracer) avec PPP et authentification CHAP.',
m:['gc','if'],
s:[['if','clock rate 64000','Côté DCE uniquement (show controllers serial 0/0/0).'],
['if','encapsulation ppp','PPP au lieu de HDLC (défaut Cisco).'],
['gc','username <hostname-voisin> password <mdp>','Mot de passe identique des deux côtés.'],
['if','ppp authentication chap','Active CHAP.']],
ex:`R1(config)# username R2 password Chap!2026
R1(config)# interface serial 0/0/0
R1(config-if)# ip address 10.0.12.1 255.255.255.252
R1(config-if)# clock rate 64000
R1(config-if)# encapsulation ppp
R1(config-if)# ppp authentication chap
R1(config-if)# no shutdown`,
pr:['ip-interface-routeur'],
v:['show interfaces serial 0/0/0  (LCP Open)','show controllers serial 0/0/0','debug ppp authentication'],
pg:['Le username est le hostname DU VOISIN, sensible à la casse.','Encapsulations différentes = up/down.'],
no:'encapsulation hdlc / no ppp authentication chap',
see:['gre']});

