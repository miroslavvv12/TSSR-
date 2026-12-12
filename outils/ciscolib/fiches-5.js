/* Fiches 5/5 : compléments (OSPF multizone, EIGRP nommé, MST, IP SLA, QoS, BGP, ASA, WLC, administration avancée) */

F({id:'ospf-multizone', c:'ospf', d:'r', t:'OSPF multizone (ABR, résumé, zone stub)',
k:'ospf multizone multi area zones abr asbr area range summary-address stub totally stubby no-summary o ia',
b:'Découper le domaine OSPF en zones reliées à la zone 0 par des ABR, résumer les routes entre zones et alléger les zones terminales (stub).',
m:['rtr'],
s:[['rtr','network <réseau> <wildcard> area <n>','Sur l\'ABR : une partie des interfaces en zone 0, l\'autre en zone n.'],
['rtr','area <n> range <réseau> <masque>','ABR : annonce un résumé des réseaux de la zone n.'],
['rtr','summary-address <réseau> <masque>','ASBR : résumé des routes redistribuées.'],
['rtr','area <n> stub','Zone stub : pas de routes externes (sur TOUS les routeurs de la zone).'],
['rtr','area <n> stub no-summary','Totally stubby : sur l\'ABR seulement, ne laisse passer qu\'une route par défaut.']],
ex:`ABR(config)# router ospf 1
ABR(config-router)# router-id 2.2.2.2
ABR(config-router)# network 10.0.0.0 0.0.0.3 area 0
ABR(config-router)# network 172.16.0.0 0.0.3.255 area 1
ABR(config-router)# area 1 range 172.16.0.0 255.255.252.0
ABR(config-router)# area 1 stub no-summary

R3(config)# router ospf 1
R3(config-router)# network 172.16.0.0 0.0.3.255 area 1
R3(config-router)# area 1 stub`,
pr:['ospf-base'],
v:['show ip ospf neighbor','show ip route ospf  (O IA = inter-zone, O E2 = externe)','show ip ospf border-routers','show ip ospf database summary'],
pg:['Toute zone doit toucher la zone 0 (sinon virtual-link).','Le drapeau stub doit être identique sur tous les routeurs de la zone, sinon pas d\'adjacence.','La zone 0 ne peut pas être stub.'],
no:'no area 1 range … / no area 1 stub',
see:['ospf-base','ospf-default']});

F({id:'ospf-mtu', c:'ospf', d:'r', t:'Voisins OSPF bloqués : MTU et autres causes',
k:'ospf voisin bloque exstart exchange mtu ignore mismatch adjacence ne monte pas depanner ospf',
b:'Diagnostiquer un voisinage OSPF qui reste bloqué (INIT, EXSTART, EXCHANGE) ou n\'apparaît pas.',
m:['if','pe'],
s:[['pe','show ip ospf neighbor','État du voisin : FULL attendu (2WAY normal entre DROTHER).'],
['pe','show ip ospf interface <int>','Zone, timers, type de réseau, coût.'],
['pe','debug ip ospf adj','Montre la cause exacte (mismatch…).'],
['if','ip ospf mtu-ignore','Contourne un MTU différent (mieux : corriger le MTU).']],
ex:`R1# show ip ospf neighbor
Neighbor ID  Pri  State           Dead Time  Address    Interface
2.2.2.2        1  EXSTART/DR      00:00:36   10.0.12.2  Gi0/1
R1(config)# interface g0/1
R1(config-if)# ip ospf mtu-ignore`,
pr:['ospf-base'],
v:['show ip ospf neighbor','show interfaces g0/1 | include MTU'],
pg:['Bloqué en EXSTART/EXCHANGE : presque toujours un MTU différent.','Aucun voisin : zone, sous-réseau/masque, Hello/Dead, authentification, interface passive, ACL qui bloque 224.0.0.5.','Router-ID identiques : adjacences qui tombent en boucle.'],
no:'no ip ospf mtu-ignore',
see:['ospf-timers','debug']});

F({id:'eigrp-nomme', c:'eigrp', d:'r', t:'EIGRP en mode nommé (named mode)',
k:'eigrp named mode nomme address-family af-interface topology base nouvelle syntaxe',
b:'Configurer EIGRP avec la syntaxe moderne, où tout est regroupé sous un seul processus nommé.',
m:['gc','rtr','af'],
s:[['gc','router eigrp <NOM>','Processus nommé (le nom est local).'],
['rtr','address-family ipv4 unicast autonomous-system <AS>','L\'AS doit être le même chez les voisins.'],
['af','network <réseau> <wildcard>','Interfaces participantes.'],
['af','eigrp router-id <a.b.c.d>','Identifiant.'],
['af','af-interface default / passive-interface','Toutes les interfaces passives par défaut.'],
['af','af-interface <int> / no passive-interface','Réactive les Hello sur un lien.'],
['af','topology base / variance 2 / redistribute static','Options de table (sous-mode topology).']],
ex:`R1(config)# router eigrp TSSR
R1(config-router)# address-family ipv4 unicast autonomous-system 100
R1(config-router-af)# eigrp router-id 1.1.1.1
R1(config-router-af)# network 10.0.0.0 0.255.255.255
R1(config-router-af)# af-interface default
R1(config-router-af-interface)# passive-interface
R1(config-router-af-interface)# exit-af-interface
R1(config-router-af)# af-interface g0/1
R1(config-router-af-interface)# no passive-interface
R1(config-router-af-interface)# exit-af-interface
R1(config-router-af)# topology base
R1(config-router-af-topology)# redistribute static
R1(config-router-af-topology)# exit-af-topology`,
pr:['eigrp'],
v:['show eigrp address-family ipv4 neighbors','show ip route eigrp','show ip protocols'],
pg:['Un routeur en mode nommé et un autre en mode classique se voient s\'ils ont le même AS.','Absent de Packet Tracer sur certains modèles.'],
no:'no router eigrp TSSR',
see:['eigrp','eigrp-avance']});

F({id:'mst', c:'stp', d:'sw', t:'MST : regrouper les VLAN en instances',
k:'mst mstp multiple spanning tree instance region revision 802.1s',
b:'Faire tourner une instance Spanning Tree par groupe de VLAN au lieu d\'une par VLAN.',
m:['gc','mst'],
s:[['gc','spanning-tree mst configuration','Entre dans la configuration de région.'],
['mst','name <région> / revision <n>','Identiques sur tous les switchs de la région.'],
['mst','instance <id> vlan <liste>','Association VLAN → instance.'],
['gc','spanning-tree mode mst','Active MST.'],
['gc','spanning-tree mst <id> root primary','Racine d\'une instance.']],
ex:`SW1(config)# spanning-tree mst configuration
SW1(config-mst)# name TSSR
SW1(config-mst)# revision 1
SW1(config-mst)# instance 1 vlan 10,20
SW1(config-mst)# instance 2 vlan 30,40
SW1(config-mst)# exit
SW1(config)# spanning-tree mode mst
SW1(config)# spanning-tree mst 1 root primary
SW1(config)# spanning-tree mst 2 root secondary`,
pr:['stp-mode'],
v:['show spanning-tree mst configuration','show spanning-tree mst'],
pg:['Nom, révision et table d\'instances doivent être STRICTEMENT identiques, sinon les switchs sont dans des régions différentes.'],
no:'spanning-tree mode rapid-pvst / no instance 1',
see:['stp-mode','stp-root']});

F({id:'etherchannel-l3', c:'etherchannel', d:'sw', t:'EtherChannel de niveau 3 (routé)',
k:'etherchannel niveau 3 l3 routed port-channel no switchport ip address agregation routee',
b:'Agréger des liens entre deux switchs L3 (ou un switch et un routeur) avec une adresse IP sur le port-channel.',
m:['gc','if','ifr'],
s:[['gc','interface port-channel <n> / no switchport','Crée le port-channel en mode routé.'],
['if','ip address <ip> <masque>','IP sur le port-channel.'],
['ifr','no switchport','Les membres aussi en routé.'],
['ifr','channel-group <n> mode active','Ajout au canal.']],
ex:`DSW1(config)# interface port-channel 1
DSW1(config-if)# no switchport
DSW1(config-if)# ip address 10.0.0.1 255.255.255.252
DSW1(config-if)# interface range g1/0/1 - 2
DSW1(config-if-range)# no switchport
DSW1(config-if-range)# channel-group 1 mode active`,
pr:['etherchannel-lacp','svi-l3'],
v:['show etherchannel summary  (RU = routé et actif)','show ip interface brief'],
pg:['Mélanger membres routés et commutés : canal refusé (S au lieu de R).'],
no:'no interface port-channel 1',
see:['etherchannel-lacp']});

F({id:'storm-control', c:'securite-ports', d:'sw', t:'Storm control (tempêtes de broadcast)',
k:'storm control tempete broadcast multicast unicast limiter seuil level',
b:'Limiter le trafic broadcast/multicast sur un port pour qu\'une boucle ou une carte folle ne sature pas le réseau.',
m:['if'],
s:[['if','storm-control broadcast level <montée> [<descente>]','Seuil en % de la bande passante.'],
['if','storm-control multicast level <%>','Idem pour le multicast.'],
['if','storm-control action {shutdown | trap}','Par défaut le trafic excédentaire est seulement jeté.']],
ex:`SW1(config)# interface range f0/1 - 24
SW1(config-if-range)# storm-control broadcast level 20 10
SW1(config-if-range)# storm-control action trap`,
v:['show storm-control broadcast'],
pg:['action shutdown met le port en err-disabled.'],
no:'no storm-control broadcast level',
pr:["err-disabled"],
prw:{"err-disabled": "L'action shutdown met le port en err-disabled : sache le réactiver."},
see:['err-disabled','bpduguard']});

F({id:'ip-source-guard', c:'securite-ports', d:'sw', t:'IP Source Guard et MAC statique',
k:'ip source guard verify source usurpation ip spoofing mac statique mac address-table static',
b:'Bloquer sur un port tout trafic dont l\'IP source ne correspond pas au bail DHCP ; ou figer une MAC sur un port.',
m:['if','gc'],
s:[['if','ip verify source','Filtre les IP non présentes dans la table DHCP Snooping.'],
['gc','mac address-table static <mac> vlan <id> interface <int>','Entrée MAC permanente.']],
ex:`SW1(config)# interface f0/5
SW1(config-if)# ip verify source
SW1(config-if)# exit
SW1(config)# mac address-table static 0050.56aa.bb01 vlan 10 interface f0/7`,
pr:['dhcp-snooping'],
v:['show ip verify source','show mac address-table static'],
pg:['Sans DHCP Snooping actif, IP Source Guard bloque tout.','Un poste en IP fixe nécessite une entrée ip source binding.'],
no:'no ip verify source / no mac address-table static …',
see:['dhcp-snooping','dai','port-security']});

F({id:'ip-sla', c:'routage', d:'r', t:'Basculer de FAI avec IP SLA et track',
k:'ip sla track suivi basculement failover fai secours route par defaut icmp echo reachability',
b:'Tester en continu l\'accès Internet par le lien principal et basculer automatiquement sur le lien de secours en cas de panne.',
m:['gc','ipsla'],
s:[['gc','ip sla <n>','Crée la sonde.'],
['ipsla','icmp-echo <ip-cible> source-interface <int>','Ping périodique vers une IP fiable.'],
['ipsla','frequency <s>','Intervalle (60 s par défaut).'],
['gc','ip sla schedule <n> life forever start-time now','Démarre la sonde.'],
['gc','track <n> ip sla <n> reachability','Objet suivi.'],
['gc','ip route 0.0.0.0 0.0.0.0 <fai1> track <n>','Route principale liée au suivi.'],
['gc','ip route 0.0.0.0 0.0.0.0 <fai2> <AD>','Route de secours flottante.']],
ex:`R1(config)# ip sla 1
R1(config-ip-sla)# icmp-echo 8.8.8.8 source-interface g0/1
R1(config-ip-sla-echo)# frequency 10
R1(config-ip-sla-echo)# exit
R1(config)# ip sla schedule 1 life forever start-time now
R1(config)# track 1 ip sla 1 reachability
R1(config-track)# exit
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1 track 1
R1(config)# ip route 0.0.0.0 0.0.0.0 198.51.100.1 10`,
pr:['route-flottante'],
v:['show ip sla statistics','show track 1','show ip route static'],
pg:['Une sonde non planifiée (schedule) ne fait rien.','Ajouter une route hôte vers la cible via FAI1, sinon la sonde peut passer par FAI2 et le suivi ne retombe jamais.'],
no:'no ip sla 1 / no track 1',
see:['route-flottante','hsrp']});

F({id:'route-null0', c:'routage', d:'r', t:'Route d\'hôte et route vers Null0',
k:'route hote /32 null0 null 0 trou noir blackhole jeter route discard resume',
b:'Router une seule adresse, ou jeter volontairement le trafic d\'un réseau (protection des résumés, blocage).',
m:['gc'],
s:[['gc','ip route <ip> 255.255.255.255 <next-hop>','Route vers un seul hôte (/32).'],
['gc','ip route <réseau> <masque> null0','Le trafic vers ce réseau est jeté.']],
ex:`R1(config)# ip route 8.8.8.8 255.255.255.255 203.0.113.1
R1(config)# ip route 192.168.0.0 255.255.0.0 null0`,
pr:['route-statique'],
v:['show ip route static'],
pg:['Une route plus précise l\'emporte toujours sur le résumé vers Null0 (règle du plus long préfixe).'],
no:'no ip route 192.168.0.0 255.255.0.0 null0',
see:['route-statique','ip-sla']});

F({id:'hsrp-partage', c:'fhrp', d:'r', t:'HSRP : partager la charge avec deux groupes',
k:'hsrp partage charge deux groupes vlan actif different load sharing',
b:'Rendre R1 actif pour un VLAN et R2 actif pour l\'autre, pour que les deux routeurs travaillent.',
m:['sif','if'],
s:[['sif','standby <g1> ip <vip1> / priority 110 / preempt','R1 prioritaire sur le VLAN 10.'],
['sif','standby <g2> ip <vip2>','R1 standby sur le VLAN 20 (priorité 100).']],
ex:`R1(config)# interface g0/0.10
R1(config-subif)# standby 10 ip 192.168.10.254
R1(config-subif)# standby 10 priority 110
R1(config-subif)# standby 10 preempt
R1(config-subif)# interface g0/0.20
R1(config-subif)# standby 20 ip 192.168.20.254

R2(config)# interface g0/0.20
R2(config-subif)# standby 20 ip 192.168.20.254
R2(config-subif)# standby 20 priority 110
R2(config-subif)# standby 20 preempt
R2(config-subif)# interface g0/0.10
R2(config-subif)# standby 10 ip 192.168.10.254`,
pr:['hsrp','roas'],
v:['show standby brief'],
pg:['Aligner la racine STP de chaque VLAN avec le routeur HSRP actif du même VLAN.'],
no:'no standby 10 / no standby 20',
see:['hsrp','glbp']});

F({id:'privilege', c:'securite-acces', d:'both', t:'Compte à droits limités (niveaux de privilège)',
k:'privilege niveau level helpdesk support compte limite droits restreints lecture seule',
b:'Donner à un technicien de support un accès limité à quelques commandes.',
m:['gc'],
s:[['gc','privilege exec level <n> <commande>','Rend la commande disponible au niveau n (et au-dessus).'],
['gc','username <nom> privilege <n> secret <mdp>','Compte qui arrive au niveau n.'],
['gc','enable secret level <n> <mdp>','Mot de passe pour « enable n ».']],
ex:`R1(config)# privilege exec level 5 ping
R1(config)# privilege exec level 5 traceroute
R1(config)# privilege exec level 5 clear counters
R1(config)# username support privilege 5 secret Supp0rt!2026`,
pr:['utilisateur-local'],
v:['show privilege','show running-config | include privilege'],
pg:['Niveau 1 = utilisateur, 15 = tout ; 2 à 14 sont vides au départ.','« show running-config » à un niveau bas n\'affiche que ce que l\'utilisateur peut configurer : la sortie paraît presque vide.'],
no:'no privilege exec level 5 ping',
see:['utilisateur-local','aaa-local']});

F({id:'services-inutiles', c:'securite-acces', d:'both', t:'Couper les services inutiles et fixer l\'interface source',
k:'ip http server desactiver serveur web service inutile source-interface ssh source ntp source logging source durcissement',
b:'Désactiver le serveur web intégré et choisir l\'interface dont l\'IP sert de source aux flux d\'administration.',
m:['gc'],
s:[['gc','no ip http server','Coupe le serveur web HTTP.'],
['gc','no ip http secure-server','Coupe HTTPS (si aucune interface web n\'est utilisée).'],
['gc','ip ssh source-interface <int>','Source des connexions SSH sortantes.'],
['gc','logging source-interface <int> / ntp source <int> / ip tftp source-interface <int>','Idem pour Syslog, NTP, TFTP.']],
ex:`R1(config)# no ip http server
R1(config)# no ip http secure-server
R1(config)# logging source-interface loopback 0
R1(config)# ntp source loopback 0`,
v:['show running-config | include http|source'],
pg:['Utiliser une loopback comme source : elle reste joignable même si une interface tombe.'],
no:'ip http server',
pr:["loopback"],
prw:{"loopback": "Une loopback fait une bonne interface source : elle reste joignable si une interface tombe."},
see:['securiser-acces','loopback']});

F({id:'archive', c:'sauvegarde', d:'both', t:'Archive de configuration et retour arrière',
k:'archive configure replace rollback retour arriere comparer configuration differences non sauvegarde revert',
b:'Garder automatiquement des versions de la configuration, les comparer et revenir à une version précédente.',
m:['gc','pe'],
s:[['gc','archive','Entre dans la configuration d\'archive.'],
['gc','path flash:<préfixe> / maximum <n> / write-memory','Une copie à chaque sauvegarde (sous-mode archive).'],
['pe','show archive','Liste des versions.'],
['pe','show archive config differences nvram:startup-config system:running-config','Ce qui n\'est pas sauvegardé.'],
['pe','configure replace flash:<fichier>','Remplace toute la running-config par cette version.'],
['pe','configure terminal revert timer <min> / configure confirm','Annulation automatique si on ne confirme pas.']],
ex:`R1(config)# archive
R1(config-archive)# path flash:sauvegarde
R1(config-archive)# maximum 5
R1(config-archive)# write-memory
R1(config-archive)# end
R1# show archive config differences nvram:startup-config system:running-config`,
pr:['copy-run-start'],
v:['show archive'],
pg:['Pour une modif risquée à distance sans archive : reload in 10 avant, reload cancel après.'],
no:'no archive',
see:['copy-tftp','boot-ios']});

F({id:'dhcp-reservation', c:'dhcp', d:'r', t:'Réservation DHCP (adresse fixe pour une imprimante)',
k:'reservation dhcp adresse fixe imprimante host client-identifier hardware-address manuel binding option 150 telephone',
b:'Donner toujours la même adresse à un équipement identifié par sa MAC.',
m:['gc','dhcp'],
s:[['gc','ip dhcp pool <NOM>','Un pool dédié par réservation.'],
['dhcp','host <ip> <masque>','Adresse réservée.'],
['dhcp','client-identifier 01<mac>','Identifiant client (01 + MAC, courant pour Windows).'],
['dhcp','hardware-address <mac>','Alternative selon le client.'],
['dhcp','option 150 ip <ip-tftp>','Option utile aux téléphones IP Cisco.']],
ex:`R1(config)# ip dhcp pool IMPRIMANTE
R1(dhcp-config)# host 192.168.10.50 255.255.255.0
R1(dhcp-config)# client-identifier 0100.5056.aabb.01
R1(dhcp-config)# default-router 192.168.10.254
R1(dhcp-config)# dns-server 192.168.1.10`,
pr:['dhcp-serveur'],
v:['show ip dhcp binding'],
pg:['Si le client envoie un identifiant différent, la réservation est ignorée : regarder show ip dhcp binding pour l\'ID réel.'],
no:'no ip dhcp pool IMPRIMANTE',
see:['dhcp-serveur']});

F({id:'mtu', c:'interfaces', d:'both', t:'MTU d\'une interface',
k:'mtu taille paquet fragmentation jumbo ip mtu system mtu adjust-mss',
b:'Ajuster la taille maximale des paquets (tunnels, liens VPN, trames jumbo).',
m:['if','gc'],
s:[['if','ip mtu <octets>','MTU IP de l\'interface (routeur).'],
['if','ip tcp adjust-mss <octets>','Réduit la taille des segments TCP (tunnels).'],
['gc','system mtu <octets>','Switch : MTU global (reload nécessaire sur 2960/3560).']],
ex:`R1(config)# interface tunnel 0
R1(config-if)# ip mtu 1400
R1(config-if)# ip tcp adjust-mss 1360`,
v:['show interfaces g0/1 | include MTU','ping 10.0.0.2 size 1500 df-bit'],
pg:['MTU différent des deux côtés : OSPF bloqué en EXSTART.'],
no:'no ip mtu',
pr:["etat-interfaces"],
prw:{"etat-interfaces": "show interfaces affiche le MTU actuel : compare les deux côtés du lien."},
see:['gre','ospf-mtu']});

F({id:'dns-client', c:'base', d:'both', t:'Utiliser un serveur DNS (ip name-server)',
k:'dns serveur resolution nom ip name-server domain lookup ping nom',
b:'Permettre à l\'équipement de résoudre des noms (ping serveur.tssr.lan).',
m:['gc'],
s:[['gc','ip domain-lookup','Réactive la résolution.'],
['gc','ip name-server <ip>','Serveur DNS (jusqu\'à 6).'],
['gc','ip domain-name <domaine>','Suffixe ajouté aux noms courts.'],
['gc','ip host <nom> <ip>','Entrée statique locale.']],
ex:`R1(config)# ip domain-lookup
R1(config)# ip name-server 192.168.1.10
R1(config)# ip domain-name tssr.lan
R1(config)# ip host SRV-FICHIERS 192.168.1.20`,
v:['show hosts','ping srv-fichiers'],
pg:['Avec la résolution active, une faute de frappe bloque ~30 s : garder logging synchronous et Ctrl+Shift+6.'],
no:'no ip name-server 192.168.1.10',
pr:["no-domain-lookup", "ping-traceroute"],
prw:{"no-domain-lookup": "La résolution doit rester active : pas de no ip domain-lookup.", "ping-traceroute": "Le serveur DNS doit être joignable."},
see:['no-domain-lookup']});

F({id:'cpu-memoire', c:'verification', d:'both', t:'CPU, mémoire, matériel (show processes, inventory, tech-support)',
k:'cpu processeur charge lent memoire show processes cpu sorted history inventory numero de serie tech-support',
b:'Vérifier la charge de l\'équipement, son matériel et collecter un diagnostic complet.',
m:['pe'],
s:[['pe','show processes cpu sorted','Processus les plus gourmands.'],
['pe','show processes cpu history','Graphique des 60 s / 60 min / 72 h.'],
['pe','show processes memory sorted','Mémoire par processus.'],
['pe','show inventory','Modules et numéros de série.'],
['pe','show tech-support | redirect flash:tech.txt','Diagnostic complet enregistré dans un fichier.']],
ex:`R1# show processes cpu sorted | exclude 0.00
CPU utilization for five seconds: 87%/62%; one minute: 80%; five minutes: 75%`,
v:['show version','show environment'],
pg:['87%/62% : le 2e chiffre est la part due aux interruptions (trafic traité par le CPU).','Un debug actif est une cause classique de CPU élevé.'],
no:'—',
pr:["show-essentiels"],
prw:{"show-essentiels": "Mêmes commandes show, en mode privilégié."},
see:['debug','show-essentiels']});

F({id:'licence', c:'maintenance', d:'r', t:'Licences IOS (technology package)',
k:'licence license securityk9 technology package boot module activer fonctions vpn',
b:'Afficher et activer un package de licence (ex. securityk9 pour le VPN sur un ISR).',
m:['pe','gc'],
s:[['pe','show license [summary | all]','État des licences.'],
['pe','show version | include License','Package actif.'],
['gc','license boot module <modèle> technology-package <package>','ISR G2 (1900/2900) : active au prochain reload.'],
['gc','license boot level <niveau>','ISR 4000 (IOS-XE).']],
ex:`R1(config)# license boot module c1900 technology-package securityk9
ACCEPT? [yes/no]: yes
R1(config)# end
R1# copy running-config startup-config
R1# reload`,
v:['show license','show version'],
pg:['Le package ne devient actif qu\'après reload.'],
no:'no license boot module c1900 technology-package securityk9',
pr:["copy-run-start"],
prw:{"copy-run-start": "Le package ne devient actif qu'après reload : sauvegarde la configuration avant."},
see:['boot-ios']});

F({id:'iosxe-install', c:'maintenance', d:'both', t:'Mettre à jour IOS-XE en mode install',
k:'ios xe install mode add activate commit packages.conf catalyst 9000 isr 4000 upgrade',
b:'Mettre à jour un équipement IOS-XE récent (Catalyst 9000, ISR 4000) en mode install.',
m:['pe'],
s:[['pe','install add file flash:<image.bin> activate commit','Extrait, active et valide en une fois (reload automatique).'],
['pe','install remove inactive','Supprime les anciens packages.'],
['pe','show install summary','État des packages.']],
ex:`SW1# copy tftp: flash:
SW1# install add file flash:cat9k_iosxe.17.12.04.SPA.bin activate commit
SW1# show install summary`,
pr:['copy-tftp'],
v:['show version | include Installation mode','show install summary'],
pg:['En mode install, le démarrage se fait sur flash:packages.conf, pas sur le .bin.'],
no:'install rollback to committed',
see:['ios-mise-a-jour']});

/* ----- QoS ----- */
F({id:'qos-mqc', c:'qos', d:'r', t:'QoS : prioriser la voix (class-map, policy-map)',
k:'qos qualite de service mqc class-map policy-map service-policy priority bandwidth dscp ef voix prioriser llq',
b:'Classer le trafic, définir un traitement par classe (priorité, bande passante garantie) et l\'appliquer à une interface.',
m:['gc','cmap','pmap','pmapc','if'],
s:[['gc','class-map match-any <CLASSE>','Définit une classe.'],
['cmap','match dscp <valeur> | match access-group name <ACL> | match protocol <p>','Critère.'],
['gc','policy-map <POLITIQUE>','Politique.'],
['pmap','class <CLASSE>','Traitement d\'une classe.'],
['pmapc','priority percent <%>','File prioritaire (voix).'],
['pmapc','bandwidth percent <%>','Bande passante garantie.'],
['pmapc','fair-queue','Sous class class-default.'],
['if','service-policy output <POLITIQUE>','Applique (en sortie sur le lien WAN).']],
ex:`R1(config)# class-map match-any VOIX
R1(config-cmap)# match dscp ef
R1(config-cmap)# class-map match-any GESTION
R1(config-cmap)# match dscp cs2
R1(config-cmap)# exit
R1(config)# policy-map WAN-SORTIE
R1(config-pmap)# class VOIX
R1(config-pmap-c)# priority percent 30
R1(config-pmap-c)# class GESTION
R1(config-pmap-c)# bandwidth percent 10
R1(config-pmap-c)# class class-default
R1(config-pmap-c)# fair-queue
R1(config-pmap-c)# exit
R1(config-pmap)# exit
R1(config)# interface g0/1
R1(config-if)# service-policy output WAN-SORTIE`,
v:['show policy-map interface g0/1','show class-map','show policy-map'],
pg:['La QoS n\'agit qu\'en cas de congestion (file pleine).','Les noms de classes sont sensibles à la casse.','La voix utilise DSCP EF (46), la signalisation CS3.'],
no:'no service-policy output WAN-SORTIE / no policy-map … / no class-map …',
pr:["acl-etendue"],
prw:{"acl-etendue": "Une class-map reconnaît souvent le trafic avec une ACL étendue (match access-group)."},
see:['qos-switch','qos-police-shape']});

F({id:'qos-switch', c:'qos', d:'sw', t:'QoS sur switch : faire confiance au téléphone',
k:'mls qos trust cos dscp auto qos voip cisco-phone confiance marquage switch telephone',
b:'Sur le port d\'accès, conserver le marquage QoS posé par un téléphone IP (et seulement par lui).',
m:['gc','if'],
s:[['gc','mls qos','Active la QoS (2960/3560 : sans elle, tout est en confiance).'],
['if','mls qos trust {cos | dscp}','Fait confiance au marquage reçu.'],
['if','mls qos trust device cisco-phone','Seulement si un téléphone Cisco est détecté (CDP).'],
['if','auto qos voip cisco-phone','Configuration automatique complète.']],
ex:`SW1(config)# mls qos
SW1(config)# interface f0/5
SW1(config-if)# switchport voice vlan 150
SW1(config-if)# mls qos trust device cisco-phone
SW1(config-if)# mls qos trust cos`,
pr:['voice-vlan'],
v:['show mls qos','show mls qos interface f0/5'],
pg:['Après « mls qos », les ports sans trust remettent les marquages à 0.'],
no:'no mls qos trust / no mls qos',
see:['voice-vlan','qos-mqc']});

F({id:'qos-police-shape', c:'qos', d:'r', t:'QoS : limiter (police) et lisser (shape) un débit',
k:'police policing shape shaping limiter debit invite guest cir rate limit lisser fai',
b:'Plafonner un débit en jetant l\'excédent (police) ou en le retardant pour coller au débit du FAI (shape).',
m:['pmapc','if'],
s:[['pmapc','police cir <bps> conform-action transmit exceed-action drop','Plafond strict.'],
['pmapc','shape average <bps>','Lissage (souvent sous class-default, avec une politique enfant).'],
['pmapc','service-policy <ENFANT>','Politique imbriquée (voix prioritaire dans le débit lissé).']],
ex:`R1(config)# policy-map INVITES
R1(config-pmap)# class class-default
R1(config-pmap-c)# police cir 10000000 conform-action transmit exceed-action drop
R1(config-pmap-c)# exit
R1(config-pmap)# exit
R1(config)# interface g0/0.30
R1(config-subif)# service-policy input INVITES

R1(config)# policy-map LISSAGE-FAI
R1(config-pmap)# class class-default
R1(config-pmap-c)# shape average 50000000
R1(config-pmap-c)# service-policy WAN-SORTIE`,
pr:['qos-mqc'],
v:['show policy-map interface g0/0.30'],
pg:['Police jette (TCP ralentit brutalement) ; shape met en file (plus doux, mais ajoute du délai).','Shape ne s\'applique qu\'en sortie.'],
no:'no service-policy input INVITES',
see:['qos-mqc']});

/* ----- BGP ----- */
F({id:'bgp-ebgp', c:'bgp', d:'r', t:'BGP : session eBGP avec un FAI',
k:'bgp ebgp border gateway protocol fai as systeme autonome neighbor remote-as network mask internet',
b:'Échanger des routes avec un fournisseur d\'accès (autre AS) et lui annoncer son préfixe public.',
m:['gc','rtr'],
s:[['gc','router bgp <AS-local>','Lance BGP.'],
['rtr','bgp router-id <a.b.c.d>','Identifiant.'],
['rtr','neighbor <ip> remote-as <AS-voisin>','AS différent = eBGP.'],
['rtr','network <préfixe> mask <masque>','Annonce un préfixe (il doit exister EXACTEMENT dans la table de routage).'],
['rtr','neighbor <ip> password <mdp>','Authentification MD5 de la session.']],
ex:`R1(config)# ip route 198.51.100.0 255.255.255.0 null0
R1(config)# router bgp 65010
R1(config-router)# bgp router-id 1.1.1.1
R1(config-router)# neighbor 203.0.113.1 remote-as 65000
R1(config-router)# neighbor 203.0.113.1 password Bgp!2026
R1(config-router)# network 198.51.100.0 mask 255.255.255.0`,
pr:['ip-interface-routeur'],
v:['show ip bgp summary  (State/PfxRcd = nombre → session établie)','show ip bgp','show ip route bgp'],
pg:['« network » n\'annonce rien si le préfixe n\'est pas dans la table de routage avec le même masque (d\'où la route vers null0).','Session bloquée en Active/Idle : IP, AS, ACL (TCP 179) ou mot de passe.','AD : eBGP 20, iBGP 200.'],
no:'no router bgp 65010 / no neighbor 203.0.113.1',
see:['bgp-ibgp','bgp-verif']});

F({id:'bgp-ibgp', c:'bgp', d:'r', t:'BGP : session iBGP entre deux routeurs de bordure',
k:'ibgp bgp interne update-source loopback next-hop-self meme as',
b:'Relier deux routeurs de bordure du même AS pour qu\'ils partagent les routes apprises de leurs FAI.',
m:['rtr'],
s:[['rtr','neighbor <ip-loopback> remote-as <même AS>','Même AS = iBGP.'],
['rtr','neighbor <ip> update-source loopback0','Session entre loopbacks (stable).'],
['rtr','neighbor <ip> next-hop-self','Remplace le next-hop externe par sa propre adresse.']],
ex:`R1(config)# router bgp 65010
R1(config-router)# neighbor 2.2.2.2 remote-as 65010
R1(config-router)# neighbor 2.2.2.2 update-source loopback0
R1(config-router)# neighbor 2.2.2.2 next-hop-self`,
pr:['bgp-ebgp','ospf-base','loopback'],
v:['show ip bgp summary','show ip bgp'],
pg:['Les loopbacks doivent être joignables via un IGP (OSPF) avant que la session monte.','Sans next-hop-self, les routes reçues ont un next-hop injoignable et ne sont pas installées.'],
no:'no neighbor 2.2.2.2',
see:['bgp-ebgp']});

F({id:'bgp-verif', c:'bgp', d:'r', t:'BGP : vérifier ce qu\'on envoie et reçoit',
k:'bgp verifier advertised-routes received-routes clear ip bgp soft summary neighbors',
b:'Contrôler l\'état des sessions et les préfixes échangés, et rafraîchir une session sans la couper.',
m:['pe','rtr'],
s:[['pe','show ip bgp summary','Une ligne par voisin.'],
['pe','show ip bgp neighbors <ip> advertised-routes','Ce qu\'on annonce.'],
['pe','show ip bgp neighbors <ip> routes','Ce qu\'on a accepté.'],
['rtr','neighbor <ip> soft-reconfiguration inbound','Nécessaire pour received-routes.'],
['pe','clear ip bgp <ip | *> soft','Réapplique les politiques sans couper la session.']],
ex:`R1# show ip bgp summary
Neighbor     V    AS MsgRcvd MsgSent  Up/Down  State/PfxRcd
203.0.113.1  4 65000    1520    1498  1d01h    3
R1# show ip bgp neighbors 203.0.113.1 advertised-routes`,
pr:['bgp-ebgp'],
v:['show ip bgp'],
pg:['clear ip bgp * (sans soft) coupe toutes les sessions.'],
no:'—',
see:['bgp-ebgp']});

/* ----- ASA ----- */
F({id:'asa-base', c:'asa', d:'asa', t:'Pare-feu ASA : interfaces et accès Internet',
k:'asa pare-feu firewall nameif security-level inside outside route nat dynamique interface pat 5506 5505',
b:'Configurer un ASA : interfaces nommées avec niveau de sécurité, route par défaut et PAT pour faire sortir le LAN.',
m:['asa','asaif','asaobj'],
s:[['asaif','nameif <nom>','Nom logique (inside, outside, dmz).'],
['asaif','security-level <0-100>','inside 100, outside 0. Du plus haut vers le plus bas : autorisé par défaut.'],
['asaif','ip address <ip> <masque> | ip address dhcp setroute','Adresse de l\'interface.'],
['asa','route outside 0.0.0.0 0.0.0.0 <passerelle>','Route par défaut (nom d\'interface, pas d\'ip route).'],
['asa','object network <NOM> / subnet <réseau> <masque>','Objet réseau.'],
['asaobj','nat (inside,outside) dynamic interface','PAT sur l\'IP de outside.']],
ex:`ciscoasa(config)# interface g1/2
ciscoasa(config-if)# nameif inside
ciscoasa(config-if)# security-level 100
ciscoasa(config-if)# ip address 192.168.1.1 255.255.255.0
ciscoasa(config-if)# no shutdown
ciscoasa(config-if)# interface g1/1
ciscoasa(config-if)# nameif outside
ciscoasa(config-if)# security-level 0
ciscoasa(config-if)# ip address 203.0.113.2 255.255.255.248
ciscoasa(config-if)# no shutdown
ciscoasa(config-if)# exit
ciscoasa(config)# route outside 0.0.0.0 0.0.0.0 203.0.113.1
ciscoasa(config)# object network LAN
ciscoasa(config-network-object)# subnet 192.168.1.0 255.255.255.0
ciscoasa(config-network-object)# nat (inside,outside) dynamic interface`,
v:['show interface ip brief','show nameif','show route','show xlate','show nat'],
pg:['Le ping de l\'intérieur vers Internet échoue tant que l\'inspection ICMP n\'est pas activée (les réponses sont bloquées).','L\'ASA utilise des masques en décimal et le mot-clé « route », pas « ip route ».','Sauvegarde : write memory.'],
no:'no nat (inside,outside) dynamic interface / no route outside …',
pr:["nat-pat", "route-defaut"],
prw:{"nat-pat": "L'ASA fait sortir le LAN avec du PAT, même principe que sur un routeur.", "route-defaut": "Même route par défaut vers le FAI, avec le mot-clé route au lieu de ip route."},
see:['asa-acl','asa-dmz','asa-gestion']});

F({id:'asa-acl', c:'asa', d:'asa', t:'ASA : ACL, access-group et inspection ICMP',
k:'asa acl access-list access-group inspect icmp ping autoriser trafic entrant global_policy',
b:'Autoriser du trafic d\'une interface de bas niveau vers un niveau plus haut, et laisser revenir les réponses aux pings.',
m:['asa','pmap','pmapc'],
s:[['asa','access-list <NOM> extended permit <proto> <source> <dest> [eq <port>]','Règle (objets ou host/any).'],
['asa','access-group <NOM> in interface <nameif>','Applique sur l\'interface.'],
['asa','policy-map global_policy / class inspection_default / inspect icmp','Laisse revenir les réponses ICMP.']],
ex:`ciscoasa(config)# policy-map global_policy
ciscoasa(config-pmap)# class inspection_default
ciscoasa(config-pmap-c)# inspect icmp
ciscoasa(config-pmap-c)# exit
ciscoasa(config-pmap)# exit
ciscoasa(config)# access-list OUTSIDE_IN extended permit tcp any object WEB eq www
ciscoasa(config)# access-group OUTSIDE_IN in interface outside`,
pr:['asa-base'],
v:['show access-list','show run access-group','show service-policy'],
pg:['Depuis ASA 8.3, l\'ACL vise l\'adresse RÉELLE (privée) du serveur, pas l\'adresse publique.','Une ACL appliquée supprime l\'autorisation implicite « haut vers bas » sur cette interface.'],
no:'no access-group OUTSIDE_IN in interface outside',
see:['asa-dmz','acl-etendue']});

F({id:'asa-dmz', c:'asa', d:'asa', t:'ASA : DMZ et publication d\'un serveur (NAT statique)',
k:'asa dmz serveur web publier nat statique static service tcp port forwarding security-level 50',
b:'Placer un serveur web dans une DMZ et le rendre joignable depuis Internet.',
m:['asaif','asaobj','asa'],
s:[['asaif','nameif dmz / security-level 50','Zone intermédiaire.'],
['asaobj','host <ip-serveur>','Objet du serveur.'],
['asaobj','nat (dmz,outside) static <ip-publique | interface> [service tcp <port> <port>]','Publication.'],
['asa','access-list … permit tcp any object <SRV> eq www','Autorisation entrante.']],
ex:`ciscoasa(config)# interface g1/3
ciscoasa(config-if)# nameif dmz
ciscoasa(config-if)# security-level 50
ciscoasa(config-if)# ip address 192.168.50.1 255.255.255.0
ciscoasa(config-if)# no shutdown
ciscoasa(config-if)# exit
ciscoasa(config)# object network WEB
ciscoasa(config-network-object)# host 192.168.50.10
ciscoasa(config-network-object)# nat (dmz,outside) static interface service tcp www www
ciscoasa(config-network-object)# exit
ciscoasa(config)# access-list OUTSIDE_IN extended permit tcp any object WEB eq www
ciscoasa(config)# access-group OUTSIDE_IN in interface outside`,
pr:['asa-base','asa-acl'],
v:['show nat detail','show xlate','packet-tracer input outside tcp 198.51.100.7 40000 203.0.113.2 80'],
pg:['Les licences de base (5505) limitent la DMZ : elle ne peut pas initier vers inside.'],
no:'no nat (dmz,outside) static interface service tcp www www',
see:['asa-acl','nat-statique']});

F({id:'asa-gestion', c:'asa', d:'asa', t:'ASA : SSH, ASDM et serveur DHCP',
k:'asa ssh asdm http server enable gestion administration dhcpd dhcp serveur asa',
b:'Autoriser l\'administration SSH/ASDM depuis le LAN et faire distribuer des adresses par l\'ASA.',
m:['asa'],
s:[['asa','username <nom> password <mdp> privilege 15','Compte local.'],
['asa','aaa authentication ssh console LOCAL','SSH avec les comptes locaux.'],
['asa','crypto key generate rsa modulus 2048','Clés SSH.'],
['asa','ssh <réseau> <masque> <nameif>','Qui peut se connecter, par quelle interface.'],
['asa','http server enable / http <réseau> <masque> <nameif>','ASDM.'],
['asa','dhcpd address <début>-<fin> <nameif> / dhcpd dns <ip> / dhcpd enable <nameif>','Serveur DHCP.']],
ex:`ciscoasa(config)# username admin password Adm1n!2026 privilege 15
ciscoasa(config)# aaa authentication ssh console LOCAL
ciscoasa(config)# crypto key generate rsa modulus 2048
ciscoasa(config)# ssh 192.168.1.0 255.255.255.0 inside
ciscoasa(config)# ssh version 2
ciscoasa(config)# dhcpd address 192.168.1.100-192.168.1.200 inside
ciscoasa(config)# dhcpd dns 8.8.8.8
ciscoasa(config)# dhcpd enable inside`,
pr:['asa-base'],
v:['show ssh sessions','show dhcpd binding','show run ssh'],
pg:['Sans la ligne « ssh <réseau> … », toute connexion SSH est refusée.'],
no:'no ssh 192.168.1.0 255.255.255.0 inside / no dhcpd enable inside',
see:['asa-base']});

F({id:'asa-depannage', c:'asa', d:'asa', t:'ASA : trouver pourquoi une connexion est bloquée',
k:'asa depannage packet-tracer show conn asp drop capture bloque connexion pourquoi',
b:'Simuler un paquet à travers l\'ASA et voir quelle règle le bloque.',
m:['asa'],
s:[['asa','packet-tracer input <nameif> <proto> <ip-src> <port-src> <ip-dst> <port-dst> [detailed]','Trace pas à pas (ROUTE, ACCESS-LIST, NAT…).'],
['asa','show conn','Connexions en cours.'],
['asa','show asp drop','Compteurs de paquets jetés et raisons.'],
['asa','capture <NOM> interface <nameif> match ip host <a> host <b>','Capture de paquets.']],
ex:`ciscoasa# packet-tracer input outside tcp 198.51.100.7 40000 203.0.113.2 80
Phase: 3
Type: ACCESS-LIST
Result: DROP
Action: drop
Drop-reason: (acl-drop) Flow is denied by configured rule`,
pr:['asa-base'],
v:['show capture <NOM>'],
pg:['« (acl-drop) » : ACL manquante ; « (no-route) » : route ; « (nat-rpf-failed) » : NAT incohérent.'],
no:'no capture <NOM>',
see:['asa-acl','depannage-methode']});

/* ----- WLC ----- */
F({id:'wlc-aireos', c:'wlc', d:'wlc', t:'Contrôleur Wi-Fi AireOS : créer un WLAN WPA2-PSK',
k:'wlc wifi controleur aireos 2504 3504 wlan ssid wpa2 psk interface dynamique config wlan create',
b:'Créer un réseau sans fil sur un contrôleur AireOS en ligne de commande, rattaché à un VLAN.',
m:['wlc'],
s:[['wlc','config interface create <nom> <vlan>','Interface dynamique (VLAN des clients).'],
['wlc','config interface address dynamic-interface <nom> <ip> <masque> <passerelle>','Adresse de l\'interface.'],
['wlc','config interface port <nom> <port>','Port physique.'],
['wlc','config wlan create <id> <profil> <ssid>','Crée le WLAN (désactivé).'],
['wlc','config wlan interface <id> <nom-interface>','Rattache au VLAN.'],
['wlc','config wlan security wpa akm psk enable <id>','Mode PSK.'],
['wlc','config wlan security wpa akm psk set-key ascii <clé> <id>','Clé.'],
['wlc','config wlan enable <id>','Active.'],
['wlc','save config','Sauvegarde.']],
ex:`(Cisco Controller) >config interface create employes 20
(Cisco Controller) >config interface address dynamic-interface employes 192.168.20.5 255.255.255.0 192.168.20.254
(Cisco Controller) >config interface port employes 1
(Cisco Controller) >config wlan create 1 EMPLOYES TSSR-WIFI
(Cisco Controller) >config wlan interface 1 employes
(Cisco Controller) >config wlan security wpa akm 802.1x disable 1
(Cisco Controller) >config wlan security wpa akm psk enable 1
(Cisco Controller) >config wlan security wpa akm psk set-key ascii Wifi!2026 1
(Cisco Controller) >config wlan enable 1
(Cisco Controller) >save config`,
pr:['trunk'],
v:['show wlan summary','show interface summary','show client summary','show ap summary'],
pg:['Un WLAN doit être désactivé (config wlan disable) avant d\'en modifier la sécurité.','Le port du switch vers le WLC est un trunk qui transporte les VLAN clients.'],
no:'config wlan disable 1 / config wlan delete 1',
see:['wlc-9800','wlc-ap-join']});

F({id:'wlc-9800', c:'wlc', d:'wlc', t:'Contrôleur Catalyst 9800 : créer un WLAN',
k:'9800 wlc ios xe wlan ssid wpa2 psk policy profile tag catalyst controleur',
b:'Créer un WLAN WPA2-PSK sur un contrôleur Catalyst 9800 (IOS-XE) et le publier sur les AP.',
m:['gc','wlan9800'],
s:[['gc','wlan <profil> <id> <ssid>','Crée le WLAN.'],
['wlan9800','no security wpa akm dot1x / security wpa akm psk','Passe en PSK.'],
['wlan9800','security wpa psk set-key ascii 0 <clé>','Clé.'],
['wlan9800','no shutdown','Active.'],
['gc','wireless profile policy <POL> / vlan <id> / no shutdown','Politique (VLAN client).'],
['gc','wireless tag policy <TAG> / wlan <profil> policy <POL>','Associe WLAN et politique ; le tag s\'applique aux AP.']],
ex:`WLC(config)# wlan EMPLOYES 1 TSSR-WIFI
WLC(config-wlan)# no security wpa akm dot1x
WLC(config-wlan)# security wpa akm psk
WLC(config-wlan)# security wpa psk set-key ascii 0 Wifi!2026
WLC(config-wlan)# no shutdown
WLC(config-wlan)# exit
WLC(config)# wireless profile policy POL-EMPLOYES
WLC(config-wireless-policy)# vlan 20
WLC(config-wireless-policy)# no shutdown
WLC(config-wireless-policy)# exit
WLC(config)# wireless tag policy default-policy-tag
WLC(config-policy-tag)# wlan EMPLOYES policy POL-EMPLOYES`,
v:['show wlan summary','show ap summary','show wireless client summary'],
pg:['Sans association dans un policy tag appliqué aux AP, le SSID n\'est jamais diffusé.'],
no:'no wlan EMPLOYES',
pr:["wlc-ap-join"],
prw:{"wlc-ap-join": "Les AP doivent d'abord être joints au contrôleur pour diffuser le SSID."},
see:['wlc-aireos','wlc-ap-join']});

F({id:'wlc-ap-join', c:'wlc', d:'both', t:'Faire rejoindre le contrôleur par les AP (option 43)',
k:'ap borne point d acces rejoindre controleur join capwap option 43 dhcp cisco-capwap-controller',
b:'Indiquer aux points d\'accès l\'adresse du contrôleur via l\'option DHCP 43 (ou le DNS).',
m:['dhcp'],
s:[['dhcp','option 43 hex f104<ip-wlc-en-hex>','f1 = type, 04 = longueur (4 octets × nombre de WLC), puis l\'IP en hexadécimal.'],
['dhcp','(alternative) entrée DNS CISCO-CAPWAP-CONTROLLER.<domaine>','Les AP résolvent ce nom.']],
p:[['Exemple de calcul','WLC 192.168.1.10 → c0.a8.01.0a → option 43 hex f104.c0a8.010a']],
ex:`R1(config)# ip dhcp pool AP
R1(dhcp-config)# network 192.168.30.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.30.254
R1(dhcp-config)# option 43 hex f104.c0a8.010a`,
pr:['dhcp-serveur'],
v:['show ap summary  (sur le WLC)','show ip dhcp binding'],
pg:['AP et WLC dans le même VLAN : découverte par broadcast, l\'option 43 n\'est pas nécessaire.','Ports CAPWAP UDP 5246-5247 à autoriser dans les ACL.'],
no:'no option 43',
see:['wlc-aireos','dhcp-serveur']});
