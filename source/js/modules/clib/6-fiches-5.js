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
see:['err-disabled','bpduguard'],
pr:["err-disabled"],
prw:{"err-disabled": "L'action shutdown met le port en err-disabled : sache le réactiver."}});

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
see:['securiser-acces','loopback'],
pr:["loopback"],
prw:{"loopback": "Une loopback fait une bonne interface source : elle reste joignable si une interface tombe."}});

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
see:['gre','ospf-mtu'],
pr:["etat-interfaces"],
prw:{"etat-interfaces": "show interfaces affiche le MTU actuel : compare les deux côtés du lien."}});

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
see:['no-domain-lookup'],
pr:["no-domain-lookup", "ping-traceroute"],
prw:{"no-domain-lookup": "La résolution doit rester active : pas de no ip domain-lookup.", "ping-traceroute": "Le serveur DNS doit être joignable."}});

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
see:['debug','show-essentiels'],
pr:["show-essentiels"],
prw:{"show-essentiels": "Mêmes commandes show, en mode privilégié."}});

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
see:['boot-ios'],
pr:["copy-run-start"],
prw:{"copy-run-start": "Le package ne devient actif qu'après reload : sauvegarde la configuration avant."}});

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
see:['qos-switch','qos-police-shape'],
pr:["acl-etendue"],
prw:{"acl-etendue": "Une class-map reconnaît souvent le trafic avec une ACL étendue (match access-group)."}});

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
see:['asa-acl','asa-dmz','asa-gestion'],
pr:["nat-pat", "route-defaut"],
prw:{"nat-pat": "L'ASA fait sortir le LAN avec du PAT, même principe que sur un routeur.", "route-defaut": "Même route par défaut vers le FAI, avec le mot-clé route au lieu de ip route."}});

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
see:['wlc-aireos','wlc-ap-join'],
pr:["wlc-ap-join"],
prw:{"wlc-ap-join": "Les AP doivent d'abord être joints au contrôleur pour diffuser le SSID."}});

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

// Questions « Pourquoi ? » posées avant de taper les commandes (fiche, scénario, quiz).
// Y(idFiche, [[question, bonne réponse, mauvaise 1, mauvaise 2, mauvaise 3, explication], ...])
Y("vlan-creer",[
 ["À quoi sert un VLAN ?","Découper un switch en plusieurs réseaux séparés (domaines de broadcast)","Augmenter le débit des ports","Relier deux sites distants par Internet","Donner une adresse IP aux PC","Chaque VLAN est un domaine de broadcast à part : les PC de VLAN différents ne se voient pas sans routeur. On sépare ainsi les services (Compta, RH…), on limite les broadcasts et on renforce la sécurité."]]);
Y("port-access",[
 ["Un PC est dans le VLAN 10, un autre dans le VLAN 20, sur le même switch. Peuvent-ils se pinguer directement ?","Non : il faut un routeur ou un switch de niveau 3 (routage inter-VLAN)","Oui, ils sont sur le même switch","Oui, si leurs ports sont en mode trunk","Seulement si les deux VLAN ont le même nom","Deux VLAN = deux réseaux IP différents. Pour passer de l'un à l'autre, il faut router : router-on-a-stick ou SVI sur un switch de niveau 3."],
 ["Pourquoi taper switchport mode access avant switchport access vlan ?","Pour forcer le port en accès et couper la négociation DTP : il ne deviendra jamais trunk","Sans elle, le VLAN n'est pas créé","Pour donner une adresse IP au port","Pour activer le port","Un port en mode dynamique peut négocier un trunk avec l'équipement d'en face (DTP). Le forcer en accès est plus sûr et plus prévisible."]]);
Y("trunk",[
 ["À quoi sert un trunk ?","Faire passer plusieurs VLAN sur un seul câble (entre switchs ou vers un routeur)","Relier un PC à un VLAN","Additionner la bande passante de plusieurs câbles","Bloquer les boucles réseau","Le trunk 802.1Q ajoute à chaque trame une étiquette avec le numéro de VLAN, pour que l'équipement d'en face sache à quel VLAN elle appartient. Additionner des câbles, c'est EtherChannel."],
 ["Que contient l'étiquette 802.1Q ajoutée sur un trunk ?","Le numéro du VLAN de la trame","L'adresse IP de destination","Un chiffrement de la trame","La priorité Spanning Tree du switch","4 octets insérés dans la trame Ethernet, dont 12 bits pour le VLAN (1 à 4094). Le switch les retire avant d'envoyer la trame à un PC."]]);
Y("trunk-allowed",[
 ["Qu'est-ce que le VLAN natif d'un trunk ?","Le VLAN dont les trames passent sans étiquette (VLAN 1 par défaut)","Le VLAN de gestion du switch","Le seul VLAN autorisé sur le trunk","Le premier VLAN créé","Il doit être le même des deux côtés : sinon CDP signale un « native VLAN mismatch » et des trames passent d'un VLAN à l'autre."],
 ["Pourquoi taper switchport trunk allowed vlan add 30 plutôt que switchport trunk allowed vlan 30 ?","Sans add, la liste est remplacée : seul le VLAN 30 resterait autorisé","add crée le VLAN 30 s'il n'existe pas","C'est pareil, add est facultatif","add active le trunk","Erreur classique qui coupe tous les autres VLAN du trunk. Vérifie toujours avec show interfaces trunk."]]);
Y("vlan-natif-securite",[
 ["Pourquoi mettre le VLAN natif sur un VLAN inutilisé (ex. 999) ?","Pour empêcher le saut de VLAN (VLAN hopping) par double étiquette","Pour que le trunk monte plus vite","Parce que le VLAN 1 ne peut pas être natif","Pour économiser des adresses IP","Une trame à deux étiquettes, envoyée depuis le VLAN natif, peut sauter dans un autre VLAN. Avec un VLAN natif vide, l'attaque ne mène nulle part."]]);
Y("dtp",[
 ["Pourquoi couper DTP (switchport nonegotiate) sur les trunks ?","Pour qu'un équipement pirate ne puisse pas négocier un trunk et accéder à tous les VLAN","Pour augmenter le débit","Parce que DTP bloque le ping","Pour activer 802.1Q","DTP négocie les trunks tout seul. Un attaquant peut s'en servir (switch spoofing). On fixe les modes à la main : access, ou trunk + nonegotiate."]]);
Y("vtp",[
 ["Quel est le grand danger de VTP ?","Un switch branché avec un numéro de révision plus élevé peut effacer les VLAN de tout le domaine","Il ralentit les trunks","Il désactive Spanning Tree","Il supprime les adresses IP","Le switch qui a la révision la plus haute impose sa base VLAN. Remets la révision à zéro (passage en mode transparent puis retour) avant de brancher un switch."]]);
Y("etherchannel-lacp",[
 ["À quoi sert un EtherChannel ?","Regrouper plusieurs câbles en un seul lien logique : plus de débit, de la redondance, sans blocage STP","Faire passer plusieurs VLAN sur un câble","Relier deux sites par VPN","Choisir le pont racine","Sans EtherChannel, Spanning Tree bloquerait les câbles en double entre deux switchs. Regroupés, ils comptent pour un seul lien et transportent tous du trafic."],
 ["LACP : quelle combinaison de modes forme le canal ?","active d'un côté, active ou passive de l'autre","passive des deux côtés","on d'un côté, active de l'autre","desirable d'un côté, active de l'autre","Il faut au moins un côté qui propose (active) : passive–passive, personne ne commence. desirable et auto, c'est PAgP (Cisco) ; on ne négocie rien. LACP est le standard 802.3ad."],
 ["Que doivent avoir en commun les ports d'un EtherChannel ?","Même vitesse, même duplex, même mode (accès ou trunk) et mêmes VLAN","La même adresse IP","Le même numéro de port des deux côtés","La même adresse MAC","Un seul port différent et il est suspendu du canal. Configure tous les ports d'un coup (interface range) pour éviter les écarts."]]);
Y("stp-mode",[
 ["Pourquoi le Spanning Tree existe-t-il ?","Pour bloquer les chemins en double et éviter les boucles (tempêtes de broadcast)","Pour partager la charge sur tous les liens","Pour router entre VLAN","Pour chiffrer les trames","Avec deux chemins entre switchs, un broadcast tournerait sans fin et saturerait le réseau. STP garde un seul chemin actif et réactive un lien bloqué si l'actif tombe."],
 ["Qu'apporte Rapid PVST+ par rapport à PVST+ ?","Une convergence bien plus rapide (quelques secondes au lieu de 30 à 50)","Le partage de charge sur tous les liens","Un seul arbre pour tous les VLAN","Plus aucun port bloqué","RSTP (802.1w) négocie directement avec le voisin au lieu d'attendre les temporisations listening et learning."]]);
Y("stp-root",[
 ["Comment est élu le pont racine ?","Le switch au plus petit Bridge ID (priorité, puis adresse MAC)","Le switch à la plus grande priorité","Le switch le plus récent","Le switch qui a le plus de ports","Priorité par défaut 32768 (+ numéro du VLAN). Sans réglage, c'est la plus petite MAC qui gagne, souvent le plus vieux switch. On choisit donc la racine soi-même : spanning-tree vlan 10 root primary ou priority 4096."]]);
Y("portfast",[
 ["Pourquoi activer PortFast sur les ports des PC ?","Le port passe tout de suite en transmission au lieu d'attendre une trentaine de secondes : le PC obtient son DHCP à temps","Pour augmenter le débit du port","Pour bloquer les boucles","Pour en faire un trunk","Seulement vers des postes : vers un switch, PortFast pourrait créer une boucle. On l'associe à BPDU Guard."]]);
Y("bpduguard",[
 ["Que fait BPDU Guard si quelqu'un branche un switch sur un port PortFast ?","Il coupe le port (err-disabled) dès qu'un BPDU arrive","Il passe le port en trunk","Le switch pirate devient pont racine","Rien, il l'ignore","Un PC n'envoie jamais de BPDU. Un BPDU sur un port de poste veut dire switch non autorisé ou boucle : le port reste coupé jusqu'à ce qu'on intervienne."]]);
Y("port-security",[
 ["À quoi sert port-security ?","Limiter et fixer les adresses MAC autorisées sur un port d'accès","Chiffrer le trafic du port","Bloquer des adresses IP","Empêcher les boucles","On évite qu'un intrus branche son PC (ou un switch) sur une prise. sticky retient la première MAC vue et l'écrit dans la configuration."],
 ["Violation en mode shutdown (par défaut) : que se passe-t-il ?","Le port passe en err-disabled : plus rien ne passe jusqu'à shutdown puis no shutdown","Seules les trames de l'intrus sont jetées, sans alerte","Le switch redémarre","Le port change de VLAN","restrict jette les trames de l'intrus et journalise ; protect les jette sans rien dire ; shutdown coupe le port."]]);
Y("err-disabled",[
 ["Un port est err-disabled. Comment le réactiver, une fois la cause corrigée ?","shutdown puis no shutdown sur l'interface","no switchport port-security","Un reload est obligatoire","clear mac address-table suffit","Le port reste coupé tant qu'on ne le relance pas. Corrige d'abord la cause (show interfaces status err-disabled, show port-security interface), sinon il retombe aussitôt."]]);
Y("ports-inutilises",[
 ["Pourquoi éteindre les ports inutilisés et les mettre dans un VLAN vide ?","Pour qu'une prise libre ne donne pas accès au réseau","Seulement pour économiser de l'électricité","Parce que Spanning Tree l'exige","Pour libérer des adresses MAC","Bonne pratique de durcissement : shutdown, plus switchport access vlan 999 (un VLAN « parking » sans routage)."]]);
Y("dhcp-snooping",[
 ["Contre quoi protège DHCP Snooping ?","Un faux serveur DHCP branché sur le réseau, qui donnerait une fausse passerelle","Les boucles Spanning Tree","Les mots de passe faibles","Le saut de VLAN","Seuls les ports « trust » (vers le vrai serveur ou le routeur) peuvent envoyer des réponses DHCP. Celles qui arrivent sur les autres ports sont jetées."]]);
Y("roas",[
 ["Router-on-a-stick : pourquoi une sous-interface par VLAN ?","Chaque sous-interface est la passerelle d'un VLAN et reconnaît son étiquette 802.1Q","Pour avoir plus de débit","Parce qu'une interface physique ne peut pas avoir d'adresse IP","Pour créer les VLAN sur le routeur","Le câble vers le switch est un trunk. encapsulation dot1q 10 dit à la sous-interface quelles trames sont les siennes ; son adresse IP sert de passerelle aux PC du VLAN 10."],
 ["Le port du switch relié au routeur (router-on-a-stick) doit être en mode…","trunk","accès, dans le VLAN 1","accès, dans le VLAN 10","éteint","Il transporte tous les VLAN jusqu'au routeur. En mode accès, un seul VLAN arriverait au routeur."],
 ["Les sous-interfaces sont bien configurées, mais rien ne passe. Que vérifier sur le routeur ?","Que l'interface physique (G0/0) est allumée : no shutdown","Que les sous-interfaces ont un no shutdown chacune","Que le routeur a ip routing","Que le VLAN existe sur le routeur","Les sous-interfaces dépendent de l'interface physique : si G0/0 est éteinte, toutes ses sous-interfaces sont down. Un routeur a ses interfaces éteintes par défaut."]]);
Y("svi-l3",[
 ["À quoi sert ip routing sur un switch de niveau 3 ?","À activer le routage entre ses interfaces VLAN (SVI)","À créer les VLAN","À activer les trunks","À donner une adresse de gestion","Sans ip routing, le switch de niveau 3 se comporte comme un switch de niveau 2 : ses SVI ont une adresse mais ne routent pas entre elles."]]);
Y("route-statique",[
 ["Une route statique est en place, mais le ping échoue. Cause la plus probable ?","Il manque la route de retour sur l'autre routeur","Le masque doit être écrit en masque générique","Il faut redémarrer le routeur","Spanning Tree bloque le ping","Un ping fait l'aller ET le retour : chaque routeur doit connaître le réseau de destination et celui de la source."],
 ["Dans ip route 192.168.2.0 255.255.255.0 10.0.0.2, que représente 10.0.0.2 ?","Le prochain saut : l'adresse du routeur voisin, sur un lien direct","L'adresse du PC de destination","L'adresse de ce routeur","Un masque générique","Le prochain saut doit être joignable directement (dans le réseau d'une de tes interfaces), sinon la route n'entre pas dans la table."]]);
Y("route-defaut",[
 ["À quoi sert une route par défaut (0.0.0.0 0.0.0.0) ?","Envoyer vers un voisin (souvent le FAI) tout ce qui ne correspond à aucune autre route","Bloquer les réseaux inconnus","Remplacer toutes les routes statiques","Donner une passerelle aux PC","C'est la route la moins précise (/0) : elle ne sert que si aucune route plus précise ne correspond. Elle apparaît en S* dans show ip route."]]);
Y("route-flottante",[
 ["Pourquoi donner une distance administrative plus grande (ex. 10) à une route statique de secours ?","Pour qu'elle ne s'installe que si la route principale disparaît","Pour qu'elle passe en priorité","Pour la chiffrer","Pour la partager avec OSPF","Plus la distance est petite, plus la route est préférée (statique 1, EIGRP 90, OSPF 110). La route flottante reste en réserve."]]);
Y("ospf-base",[
 ["Dans network 10.0.0.0 0.0.0.3 area 0, que veut dire 0.0.0.3 ?","Un masque générique (wildcard) : 0 = bit vérifié, 1 = bit libre ; ici un /30","Le numéro de la zone","Le coût du lien","Le masque /3","On le calcule en faisant 255 moins chaque octet du masque : 255.255.255.252 donne 0.0.0.3."],
 ["Deux routeurs OSPF ne deviennent pas voisins. Laquelle de ces causes peut l'expliquer ?","Leurs interfaces sur ce lien ne sont pas dans la même zone","Ils n'ont pas le même numéro de processus (router ospf 1 / router ospf 2)","Ils ont des router-id différents","Ils ont des adresses IP différentes","Le numéro de processus est local et peut différer. Doivent correspondre : zone, sous-réseau, temporisations Hello/Dead, authentification, MTU ; et l'interface ne doit pas être passive. Les router-id, eux, doivent être différents."],
 ["Pourquoi rendre passive l'interface côté PC ?","Pour ne plus envoyer de Hello vers les PC tout en continuant d'annoncer ce réseau","Pour éteindre l'interface","Pour ne plus annoncer ce réseau","Pour la mettre dans la zone 0","Pas de routeur côté PC : inutile (et risqué) d'y chercher des voisins. Mais jamais passive sur un lien entre routeurs, sinon plus de voisin."]]);
Y("ospf-default",[
 ["À quoi sert default-information originate ?","Diffuser à tous les routeurs OSPF la route par défaut du routeur de sortie","Créer une route par défaut sur ce routeur","Annoncer tous les réseaux connectés","Remettre OSPF à zéro","Le routeur doit déjà avoir sa route par défaut (ip route 0.0.0.0 0.0.0.0 …). Les autres la voient en O*E2."]]);
Y("ospf-dr",[
 ["Pourquoi OSPF élit-il un DR sur un réseau Ethernet ?","Pour limiter les échanges : chacun se synchronise avec le DR au lieu de tous les autres","Pour choisir la route par défaut","Pour bloquer les boucles","Pour chiffrer les mises à jour","La plus grande priorité d'interface gagne (1 par défaut), puis le plus grand router-id. Priorité 0 = jamais DR. L'élection n'est pas préemptive."]]);
Y("ospf-cout",[
 ["Pourquoi changer auto-cost reference-bandwidth ?","Avec la valeur par défaut (100 Mbit/s), FastEthernet, Gigabit et 10 Gigabit ont tous le coût 1","Pour accélérer la convergence","Pour augmenter le débit","Pour changer de zone","Coût = référence ÷ bande passante. Avec une référence de 10000 (10 Gbit/s), OSPF distingue les liens rapides. À régler pareil sur tous les routeurs."]]);
Y("eigrp",[
 ["Deux routeurs EIGRP ne deviennent pas voisins. Que vérifier en premier ?","Le numéro d'AS (router eigrp 100) : il doit être identique","Le router-id, qui doit être identique","La zone, qui doit être 0","La distance administrative","Contrairement au numéro de processus OSPF, l'AS EIGRP doit être le même partout. Vérifie aussi les lignes network et les interfaces passives (show ip protocols)."],
 ["Pourquoi no auto-summary en EIGRP (sur les anciens IOS) ?","Pour éviter le résumé automatique aux frontières de classe, qui casse les réseaux discontinus","Pour activer EIGRP","Pour couper les voisins","Pour chiffrer les annonces","Avec auto-summary, 10.1.0.0/16 et 10.2.0.0/16 séparés par un autre réseau seraient tous deux annoncés en 10.0.0.0/8 : routes contradictoires."]]);
Y("rip",[
 ["Pourquoi version 2 et no auto-summary en RIP ?","La v2 envoie les masques (VLSM) ; no auto-summary évite le résumé aux frontières de classe","La v2 permet plus de 15 sauts","La v2 utilise la bande passante comme métrique","La v1 n'existe pas sur Cisco","RIP reste limité à 15 sauts et ne compte que les sauts, pas la bande passante."]]);
Y("dhcp-serveur",[
 ["Pourquoi exclure des adresses (ip dhcp excluded-address) ?","Pour que le DHCP ne distribue pas les adresses fixes : routeur, serveurs, imprimantes","Pour bloquer certains PC","Parce que le pool ne marche pas sans","Pour réserver des adresses publiques","Sinon un PC pourrait recevoir l'adresse de la passerelle : conflit d'adresses."],
 ["Que transmet default-router dans un pool DHCP ?","La passerelle par défaut que recevront les PC","L'adresse du serveur DHCP","La route par défaut du routeur","Le serveur DNS","Une erreur ici et les PC ont bien une adresse, mais ne sortent pas de leur réseau."]]);
Y("dhcp-relais",[
 ["Pourquoi un relais DHCP (ip helper-address) ?","La demande DHCP est un broadcast : le routeur ne la laisse pas passer, le relais la transmet au serveur","Pour remplacer le serveur DHCP","Pour accélérer le DHCP","Pour chiffrer les baux","Le helper se met sur l'interface côté clients (là où arrive le broadcast) et contient l'adresse du serveur."]]);
Y("nat-pat",[
 ["Que permet la PAT (NAT overload) ?","Faire sortir tout le LAN avec une seule adresse publique, en distinguant les connexions par le numéro de port","Donner une adresse publique fixe à chaque PC","Publier un serveur web","Bloquer Internet","C'est ce que fait une box. ip nat inside / outside sur les bonnes interfaces, une ACL qui désigne le LAN, puis ip nat inside source list … interface … overload."],
 ["Que se passe-t-il si on oublie ip nat inside sur l'interface LAN ?","Aucune traduction : les paquets sortent avec leur adresse privée et la réponse ne revient pas","Rien, c'est facultatif","Le routeur redémarre","Seul le ping marche","Le routeur ne traduit que ce qui passe d'une interface inside à une interface outside. Vérifie avec show ip nat translations."]]);
Y("nat-statique",[
 ["Pourquoi une NAT statique pour un serveur web interne ?","Pour que les clients d'Internet le joignent toujours à la même adresse publique","Pour économiser des adresses publiques","Pour qu'il sorte plus vite sur Internet","Pour bloquer les attaques","La PAT ne laisse passer que les connexions parties de l'intérieur. Une traduction fixe (ou une redirection de port) rend le serveur joignable de l'extérieur."]]);
Y("acl-standard",[
 ["Où placer une ACL standard ?","Près de la destination","Près de la source","Sur le switch","N'importe où, c'est pareil","Elle ne regarde que l'adresse source : placée près de la source, elle couperait aussi l'accès à tout le reste. L'ACL étendue (source, destination, port) se place près de la source."],
 ["Une ACL ne contient que deny host 192.168.1.20. Que devient le reste du trafic ?","Il est bloqué aussi, à cause du deny any implicite à la fin","Il passe","Seul le ping passe","L'ACL est ignorée","Chaque ACL finit par un « deny any » invisible. Il faut une ligne permit pour ce qui doit passer."]]);
Y("acl-etendue",[
 ["Pourquoi l'ordre des lignes d'une ACL compte-t-il ?","Le routeur s'arrête à la première ligne qui correspond","Le routeur lit les lignes de bas en haut","Les deny passent toujours avant les permit","L'ordre n'a pas d'importance","Mets les règles les plus précises en premier (deny host …) et les plus générales à la fin (permit any)."]]);
Y("acl-appliquer",[
 ["ip access-group 10 in sur G0/0 : quel trafic est filtré ?","Celui qui entre dans le routeur par G0/0","Celui qui sort par G0/0","Tout le trafic du routeur","Seulement le trafic envoyé par le routeur lui-même","in et out se voient depuis le routeur. Une ACL d'interface ne filtre pas les paquets créés par le routeur lui-même."]]);
Y("acl-vty",[
 ["Pour limiter l'accès SSH au routeur, pourquoi access-class sur les lignes VTY plutôt qu'une ACL sur chaque interface ?","access-class filtre les connexions d'administration, quelle que soit l'interface d'arrivée","access-group ne marche pas en SSH","access-class chiffre la connexion","C'est la même chose","Une seule ligne protège l'accès à toutes les adresses du routeur."]]);
Y("hsrp",[
 ["Quel problème résout HSRP ?","Un PC n'a qu'une passerelle : HSRP lui donne une passerelle virtuelle, reprise par un routeur de secours si l'actif tombe","Il répartit la charge entre tous les routeurs","Il remplace le routage dynamique","Il bloque les boucles entre routeurs","Les PC utilisent l'adresse virtuelle comme passerelle. Le routeur actif y répond ; le standby prend le relais quand il n'entend plus ses Hello (hold time 10 s)."],
 ["R1 a la priorité 150, R3 la priorité 100. R1 tombe, puis revient. Qui est actif ?","R3, sauf si R1 a standby preempt","R1, toujours","Les deux","Aucun des deux","Sans preempt, le routeur actif garde sa place même si un meilleur revient. preempt rend la main au routeur de plus haute priorité."],
 ["Quelle passerelle mettre sur les PC avec HSRP ?","L'adresse IP virtuelle du groupe","L'adresse réelle du routeur actif","L'adresse du routeur standby","Aucune : HSRP la donne tout seul","Un PC qui garde l'adresse réelle d'un routeur perd tout quand ce routeur tombe : la redondance ne lui sert à rien."]]);
Y("glbp",[
 ["Qu'apporte GLBP par rapport à HSRP ?","Le partage de charge : plusieurs routeurs font passer le trafic en même temps","Un standard ouvert, multi-constructeurs","Le chiffrement","Une adresse virtuelle","L'AVG répond aux requêtes ARP avec, à tour de rôle, la MAC virtuelle de chaque routeur. Avec HSRP, le standby attend sans rien faire. Le standard ouvert, c'est VRRP."]]);
Y("vrrp",[
 ["Quelle est la différence principale entre VRRP et HSRP ?","VRRP est un standard (multi-constructeurs), HSRP est propre à Cisco","VRRP fait du partage de charge","VRRP n'a pas d'adresse virtuelle","HSRP est plus récent","Même principe (maître et secours, adresse virtuelle). Avec VRRP, la préemption est active par défaut."]]);
Y("ssh",[
 ["Pourquoi SSH plutôt que Telnet ?","SSH chiffre la session : identifiants et commandes ne circulent pas en clair","SSH est plus rapide","Telnet ne marche pas sur Cisco","SSH n'a pas besoin de mot de passe","Avec Telnet, une capture Wireshark montre le mot de passe en clair. SSH demande un nom de domaine, des clés RSA (768 bits au moins pour la v2), un compte local et transport input ssh."],
 ["Pourquoi faut-il ip domain-name avant crypto key generate rsa ?","Le nom de la clé est construit avec le nom d'hôte et le nom de domaine","Pour que le DNS fonctionne","Pour activer Telnet","Ce n'est pas nécessaire","Sans hostname personnalisé ni nom de domaine, l'équipement refuse de générer les clés."]]);
Y("enable-secret",[
 ["Pourquoi enable secret plutôt qu'enable password ?","enable secret est stocké haché ; enable password est en clair","enable password ne marche pas sur un switch","enable secret n'est demandé qu'une fois","C'est pareil","Si les deux existent, enable secret l'emporte."]]);
Y("service-password-encryption",[
 ["Que protège vraiment service password-encryption ?","Il évite qu'on lise les mots de passe d'un coup d'œil dans la configuration (chiffrement faible, type 7)","Il chiffre les sessions Telnet","Il remplace enable secret","Il rend les mots de passe incassables","Le type 7 se casse en quelques secondes : ça protège seulement d'un regard par-dessus l'épaule."]]);
Y("console-password",[
 ["Sous line console 0, à quoi sert login après password ?","Sans login, le mot de passe n'est jamais demandé","Il crée un compte utilisateur","Il chiffre le mot de passe","Il active SSH","login = « demande le mot de passe de la ligne » ; login local = « demande un compte username »."]]);
Y("copy-run-start",[
 ["Que se passe-t-il au redémarrage si on oublie copy running-config startup-config ?","Tout ce qui a été changé depuis la dernière sauvegarde est perdu","Rien, la sauvegarde est automatique","L'équipement ne redémarre pas","Seuls les mots de passe sont perdus","La running-config est en RAM (effacée à l'arrêt), la startup-config en NVRAM. Au démarrage, l'équipement charge la startup-config."]]);
Y("base-switch",[
 ["Pourquoi une adresse IP sur interface vlan 1 d'un switch de niveau 2 ?","Pour l'administrer à distance (SSH, ping) ; elle ne sert pas au trafic des PC","Pour router entre les VLAN","Pour que les ports fonctionnent","Pour faire du DHCP","Un switch de niveau 2 commute sans adresse IP. L'adresse de gestion et ip default-gateway servent juste à le joindre depuis un autre réseau."]]);
Y("ipv6-routage",[
 ["Pourquoi taper ipv6 unicast-routing ?","Sans elle, le routeur ne route pas l'IPv6 et n'envoie pas de Router Advertisements","Pour activer l'IPv4","Pour créer l'adresse link-local","Pour activer OSPFv2","Sans RA, les PC en SLAAC ne reçoivent ni préfixe ni passerelle."]]);
Y("slaac",[
 ["Avec SLAAC, d'où vient la passerelle par défaut du PC ?","De l'adresse link-local du routeur, apprise par les Router Advertisements","D'un serveur DHCPv6 obligatoire","De l'adresse globale du routeur, tapée à la main","Du serveur DNS","Le RA donne le préfixe /64 ; le PC fabrique son adresse et prend la link-local du routeur comme passerelle."]]);

