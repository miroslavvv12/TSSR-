/* Fiches 3/4 : routage statique, OSPF, EIGRP, RIP, DHCP, NAT, ACL, FHRP */
F({id:'route-statique', c:'routage', d:'r', t:'Route statique IPv4',
k:'route statique static ip route chemin manuel next hop saut suivant interface sortie',
b:'Indiquer manuellement au routeur par où joindre un réseau distant.',
m:['gc'],
s:[['gc','ip route <réseau> <masque> <next-hop>','Via l\'IP du routeur voisin (recommandé sur Ethernet).'],
['gc','ip route <réseau> <masque> <interface-sortie>','Via une interface (point à point / série).'],
['gc','ip route <réseau> <masque> <interface> <next-hop>','Entièrement spécifiée.']],
p:[['<réseau> <masque>','Réseau de destination (adresse de réseau, pas d\'hôte).'],['<next-hop>','IP du voisin, dans un réseau directement connecté.']],
ex:`R1(config)# ip route 192.168.20.0 255.255.255.0 10.0.12.2
R1(config)# ip route 172.16.0.0 255.255.0.0 serial 0/0/0`,
pr:['ip-interface-routeur'],
v:['show ip route static','show ip route 192.168.20.0','ping 192.168.20.1','traceroute 192.168.20.1'],
pg:['Penser au RETOUR : le routeur d\'en face doit aussi connaître la route vers votre réseau.','Le next-hop doit être joignable, sinon la route n\'apparaît pas dans la table.','Route vers interface Ethernet sans next-hop = ARP pour chaque destination (proxy-ARP) : à éviter.'],
no:'no ip route 192.168.20.0 255.255.255.0 10.0.12.2',
see:['route-defaut','route-flottante','ipv6-route']});

F({id:'route-defaut', c:'routage', d:'r', t:'Route par défaut (0.0.0.0/0)',
k:'route par defaut default gateway passerelle internet 0.0.0.0 quad zero sortie fai',
b:'Envoyer tout ce qui n\'est pas dans la table vers un routeur de sortie (souvent Internet).',
m:['gc'],
s:[['gc','ip route 0.0.0.0 0.0.0.0 <next-hop>','Route par défaut.'],
['gc','ip route 0.0.0.0 0.0.0.0 <interface>','Par interface de sortie.']],
ex:`R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1`,
pr:['ip-interface-routeur'],
v:['show ip route  (Gateway of last resort is 203.0.113.1)','show ip route 0.0.0.0'],
pg:['Sur un switch L2, c\'est ip default-gateway, pas ip route.','Pour la diffuser en OSPF/RIP/EIGRP : default-information originate (ou redistribute static).'],
no:'no ip route 0.0.0.0 0.0.0.0 203.0.113.1',
see:['route-statique','ospf-default','svi-gestion']});

F({id:'route-flottante', c:'routage', d:'r', t:'Route statique flottante (secours)',
k:'route flottante floating secours backup distance administrative ad redondance',
b:'Route de secours qui n\'entre dans la table que si la route principale disparaît, grâce à une distance administrative plus élevée.',
m:['gc'],
s:[['gc','ip route <réseau> <masque> <next-hop> <AD>','AD supérieure à celle de la route principale.']],
p:[['AD par défaut','connecté 0, statique 1, EIGRP 90, OSPF 110, RIP 120, EIGRP externe 170.']],
ex:`R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1(config)# ip route 0.0.0.0 0.0.0.0 198.51.100.1 5`,
pr:['route-statique'],
v:['show ip route static','show running-config | include ip route'],
pg:['La route flottante n\'est pas visible dans show ip route tant que la principale est active : c\'est normal.','Pour secourir une route OSPF, l\'AD doit dépasser 110.'],
no:'no ip route … <AD>',
see:['route-defaut','hsrp']});

F({id:'ospf-base', c:'ospf', d:'r', t:'OSPF monozone : configuration de base',
k:'configurer ospf open shortest path first area zone 0 network wildcard router-id routage dynamique etat de liens',
b:'Activer OSPFv2 et annoncer les réseaux pour que les routeurs échangent automatiquement leurs routes.',
m:['gc','rtr'],
s:[['gc','router ospf <process-id>','Lance OSPF (numéro local, peut différer entre routeurs).'],
['rtr','router-id <a.b.c.d>','Identifiant unique du routeur.'],
['rtr','network <réseau> <wildcard> area <n>','Active OSPF sur les interfaces dont l\'IP correspond.'],
['rtr','passive-interface <int>','N\'envoie pas de Hello vers le LAN (réseau toujours annoncé).']],
p:[['<wildcard>','Inverse du masque : 255.255.255.0 → 0.0.0.255 ; /30 → 0.0.0.3.'],['area','Zone : 0 = backbone (obligatoire en multizone).']],
ex:`R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 192.168.1.0 0.0.0.255 area 0
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1(config-router)# passive-interface g0/0`,
pr:['ip-interface-routeur'],
v:['show ip ospf neighbor','show ip protocols','show ip route ospf','show ip ospf interface brief','show ip ospf database'],
pg:['Voisinage bloqué : zone, masque, Hello/Dead, authentification ou type de réseau différents.','Router-ID en double = adjacences instables. Changer le RID exige clear ip ospf process.','Masque à la place du wildcard (255.255.255.0) : OSPF ne s\'active pas où on croit.'],
no:'no router ospf 1 / no network … area 0',
see:['ospf-interface','ospf-default','ospf-cout','ospf-dr','ospfv3']});

F({id:'ospf-interface', c:'ospf', d:'r', t:'OSPF activé par interface (ip ospf area)',
k:'ip ospf 1 area 0 interface activer ospf sans network point-to-point type reseau',
b:'Activer OSPF directement sur une interface (alternative à network) et régler le type de réseau.',
m:['if'],
s:[['if','ip ospf <process-id> area <n>','Active OSPF sur cette interface.'],
['if','ip ospf network point-to-point','Lien entre 2 routeurs : pas d\'élection DR/BDR, adjacence plus rapide.']],
ex:`R1(config)# interface g0/1
R1(config-if)# ip ospf 1 area 0
R1(config-if)# ip ospf network point-to-point`,
pr:['ospf-base'],
v:['show ip ospf interface g0/1','show ip ospf interface brief'],
pg:['Le type de réseau doit être cohérent des deux côtés, sinon routes absentes ou voisinage incomplet.'],
no:'no ip ospf 1 area 0',
see:['ospf-base','ospf-timers']});

F({id:'ospf-default', c:'ospf', d:'r', t:'Diffuser une route par défaut dans OSPF',
k:'default-information originate route par defaut ospf propager internet asbr',
b:'Le routeur de bordure annonce sa route par défaut à tous les routeurs OSPF.',
m:['rtr'],
s:[['rtr','default-information originate','Annonce 0.0.0.0/0 si le routeur en possède une.'],
['rtr','default-information originate always','Annonce même sans route par défaut locale.']],
ex:`R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
R1(config)# router ospf 1
R1(config-router)# default-information originate`,
pr:['ospf-base','route-defaut'],
v:['show ip route  (sur les autres routeurs : O*E2 0.0.0.0/0)'],
pg:['Sans route par défaut locale (et sans always), rien n\'est annoncé.'],
no:'no default-information originate',
see:['route-defaut','nat-pat']});

F({id:'ospf-cout', c:'ospf', d:'r', t:'Coût OSPF et bande passante de référence',
k:'cout cost ospf bande passante reference auto-cost reference-bandwidth bandwidth metrique',
b:'Ajuster la métrique OSPF pour que les liens rapides soient préférés.',
m:['rtr','if'],
s:[['rtr','auto-cost reference-bandwidth <Mbps>','Référence (100 par défaut : FastEth et GigaEth ont alors le même coût 1).'],
['if','ip ospf cost <1-65535>','Coût forcé sur l\'interface.'],
['if','bandwidth <kbps>','Bande passante déclarée (influence le coût, pas le débit réel).']],
ex:`R1(config)# router ospf 1
R1(config-router)# auto-cost reference-bandwidth 10000
R1(config-router)# interface g0/1
R1(config-if)# ip ospf cost 20`,
pr:['ospf-base'],
v:['show ip ospf interface g0/1  (Cost)','show ip route ospf'],
pg:['Régler la même reference-bandwidth sur tous les routeurs.','Coût = référence / bande passante.'],
no:'no auto-cost reference-bandwidth / no ip ospf cost',
see:['ospf-base']});

F({id:'ospf-dr', c:'ospf', d:'r', t:'Élection DR/BDR OSPF (priorité)',
k:'dr bdr designated router priorite election ospf priority drother multiacces',
b:'Choisir quel routeur devient DR sur un segment Ethernet partagé.',
m:['if'],
s:[['if','ip ospf priority <0-255>','Plus haute = DR. 0 = ne participe jamais.'],
['pe','clear ip ospf process','Relance OSPF pour forcer une nouvelle élection.']],
ex:`R1(config)# interface g0/0
R1(config-if)# ip ospf priority 255
R1# clear ip ospf process
Reset ALL OSPF processes? [no]: yes`,
pr:['ospf-base'],
v:['show ip ospf interface g0/0','show ip ospf neighbor  (FULL/DR, FULL/BDR, 2WAY/DROTHER)'],
pg:['L\'élection n\'est pas préemptive : changer la priorité ne change rien tant qu\'on ne relance pas OSPF.','À priorité égale, le Router-ID le plus élevé gagne.'],
no:'no ip ospf priority',
see:['ospf-interface']});

F({id:'ospf-timers', c:'ospf', d:'r', t:'Timers et authentification OSPF',
k:'hello dead interval timers authentification md5 message-digest ospf securiser voisins',
b:'Modifier Hello/Dead et sécuriser les échanges entre voisins OSPF.',
m:['if'],
s:[['if','ip ospf hello-interval <s>','10 s par défaut sur Ethernet.'],
['if','ip ospf dead-interval <s>','4 × Hello par défaut (40 s).'],
['if','ip ospf authentication message-digest','Active l\'authentification MD5.'],
['if','ip ospf message-digest-key <id> md5 <clé>','Clé partagée.']],
ex:`R1(config)# interface g0/1
R1(config-if)# ip ospf hello-interval 5
R1(config-if)# ip ospf dead-interval 20
R1(config-if)# ip ospf authentication message-digest
R1(config-if)# ip ospf message-digest-key 1 md5 Osp!Key`,
pr:['ospf-base'],
v:['show ip ospf interface g0/1','show ip ospf neighbor'],
pg:['Hello/Dead doivent être identiques des deux côtés, sinon pas de voisinage.','Même id et même clé des deux côtés.'],
no:'no ip ospf hello-interval / no ip ospf authentication',
see:['ospf-base']});

F({id:'eigrp', c:'eigrp', d:'r', t:'EIGRP : configuration de base',
k:'configurer eigrp enhanced interior gateway routing protocol as systeme autonome network wildcard no auto-summary cisco',
b:'Activer EIGRP (protocole Cisco à vecteur de distance avancé) et annoncer les réseaux.',
m:['gc','rtr'],
s:[['gc','router eigrp <AS>','Numéro de système autonome : IDENTIQUE sur tous les routeurs.'],
['rtr','eigrp router-id <a.b.c.d>','Identifiant du routeur.'],
['rtr','network <réseau> [<wildcard>]','Interfaces participantes.'],
['rtr','no auto-summary','Désactive le résumé classful (déjà par défaut sur IOS 15+).'],
['rtr','passive-interface <int>','Pas de Hello vers le LAN.']],
ex:`R1(config)# router eigrp 100
R1(config-router)# eigrp router-id 1.1.1.1
R1(config-router)# network 192.168.1.0 0.0.0.255
R1(config-router)# network 10.0.12.0 0.0.0.3
R1(config-router)# no auto-summary
R1(config-router)# passive-interface g0/0`,
pr:['ip-interface-routeur'],
v:['show ip eigrp neighbors','show ip eigrp topology','show ip route eigrp','show ip protocols','show ip eigrp interfaces'],
pg:['AS différent entre routeurs = aucun voisinage.','Les valeurs K doivent être identiques.','Routes EIGRP : D (interne, AD 90) et D EX (externe, AD 170).'],
no:'no router eigrp 100',
see:['eigrp-avance','ospf-base']});

F({id:'eigrp-avance', c:'eigrp', d:'r', t:'EIGRP : résumé, route par défaut, partage de charge',
k:'eigrp summary address resume variance bandwidth delay redistribute static route par defaut',
b:'Résumer des routes, diffuser une route par défaut et répartir la charge sur des chemins inégaux.',
m:['if','rtr'],
s:[['if','ip summary-address eigrp <AS> <réseau> <masque>','Annonce un résumé sur cette interface.'],
['rtr','redistribute static','Diffuse les routes statiques (dont la route par défaut).'],
['rtr','variance <n>','Partage de charge sur chemins de coût inégal.'],
['if','bandwidth <kbps> / delay <dizaines de µs>','Influencent la métrique.']],
ex:`R1(config)# interface g0/1
R1(config-if)# ip summary-address eigrp 100 192.168.0.0 255.255.252.0
R1(config-if)# router eigrp 100
R1(config-router)# redistribute static`,
pr:['eigrp'],
v:['show ip route eigrp','show ip eigrp topology all-links'],
pg:['La métrique EIGRP utilise par défaut bande passante minimale et délai cumulé.'],
no:'no ip summary-address eigrp … / no redistribute static',
see:['eigrp']});

F({id:'rip', c:'rip', d:'r', t:'RIP version 2',
k:'configurer rip ripv2 routing information protocol version 2 vecteur distance sauts hop network classful',
b:'Routage dynamique simple à vecteur de distance (métrique en sauts, 15 max).',
m:['gc','rtr'],
s:[['gc','router rip','Lance RIP.'],
['rtr','version 2','RIPv2 (masques, multicast 224.0.0.9).'],
['rtr','network <réseau-classful>','Réseau en notation classful, sans masque.'],
['rtr','no auto-summary','Pas de résumé aux frontières de classe.'],
['rtr','passive-interface <int>','Pas d\'annonces vers le LAN.'],
['rtr','default-information originate','Diffuse la route par défaut.']],
ex:`R1(config)# router rip
R1(config-router)# version 2
R1(config-router)# network 192.168.1.0
R1(config-router)# network 10.0.0.0
R1(config-router)# no auto-summary
R1(config-router)# passive-interface g0/0`,
pr:['ip-interface-routeur'],
v:['show ip route rip','show ip protocols','show ip rip database','debug ip rip'],
pg:['network attend le réseau classful : 10.0.12.0 devient 10.0.0.0.','Oublier version 2 : RIPv1 n\'envoie pas les masques (sous-réseaux mal gérés).'],
no:'no router rip',
see:['ospf-base','ipv6-route']});

F({id:'dhcp-serveur', c:'dhcp', d:'r', t:'Serveur DHCP IPv4 sur un routeur ou switch',
k:'dhcp serveur pool attribution automatique adresse ip excluded-address default-router dns-server bail lease distribuer',
b:'Distribuer automatiquement adresse, masque, passerelle et DNS aux postes.',
m:['gc','dhcp'],
s:[['gc','ip dhcp excluded-address <début> [<fin>]','Adresses à ne pas distribuer (passerelle, serveurs). AVANT le pool.'],
['gc','ip dhcp pool <nom>','Crée le pool.'],
['dhcp','network <réseau> <masque>','Plage distribuée (ou /préfixe).'],
['dhcp','default-router <ip>','Passerelle.'],
['dhcp','dns-server <ip> [<ip2>]','Serveurs DNS.'],
['dhcp','domain-name <domaine>','Suffixe DNS.'],
['dhcp','lease <jours> [<heures>]','Durée du bail (1 jour par défaut).']],
ex:`R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.20
R1(config)# ip dhcp excluded-address 192.168.10.254
R1(config)# ip dhcp pool VLAN10
R1(dhcp-config)# network 192.168.10.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.10.254
R1(dhcp-config)# dns-server 192.168.1.10 8.8.8.8
R1(dhcp-config)# domain-name tssr.lan
R1(dhcp-config)# lease 7`,
pr:['ip-interface-routeur'],
v:['show ip dhcp binding','show ip dhcp pool','show ip dhcp conflict','show ip dhcp server statistics','ipconfig /renew  (sur le PC)'],
pg:['Oublier d\'exclure la passerelle : conflit d\'adresse.','Le routeur doit avoir une interface dans le réseau du pool (ou recevoir les requêtes via un relais).','Conflits détectés : clear ip dhcp conflict *.','Service désactivé ? vérifier que no service dhcp n\'est pas présent.'],
no:'no ip dhcp pool VLAN10 / no ip dhcp excluded-address …',
see:['dhcp-relais','dhcp-client','dhcp-snooping','dhcpv6']});

F({id:'dhcp-relais', c:'dhcp', d:'r', t:'Relais DHCP (ip helper-address)',
k:'relais dhcp relay helper address helper-address serveur distant autre reseau windows server',
b:'Transmettre les requêtes DHCP (broadcast) d\'un réseau vers un serveur DHCP situé dans un autre réseau.',
m:['if'],
s:[['if','ip helper-address <ip-serveur>','Sur l\'interface qui reçoit les clients (passerelle du VLAN).']],
ex:`R1(config)# interface g0/0.20
R1(config-subif)# ip helper-address 192.168.1.10

DSW1(config)# interface vlan 20
DSW1(config-if)# ip helper-address 192.168.1.10`,
pr:['dhcp-serveur','roas'],
v:['show running-config interface g0/0.20','show ip interface g0/0.20 | include Helper','debug ip dhcp server packet'],
pg:['La commande va sur l\'interface CÔTÉ CLIENTS, pas côté serveur.','Le serveur doit avoir une étendue pour ce réseau et une route de retour.','helper-address relaie aussi d\'autres ports UDP (DNS, TFTP, NetBIOS…).'],
no:'no ip helper-address 192.168.1.10',
see:['dhcp-serveur','dhcp-snooping']});

F({id:'dhcp-client', c:'dhcp', d:'both', t:'Interface cliente DHCP (ip address dhcp)',
k:'client dhcp ip address dhcp obtenir adresse automatiquement box fai wan',
b:'Faire obtenir automatiquement son adresse à une interface (WAN vers une box, SVI de switch).',
m:['if'],
s:[['if','ip address dhcp','Demande une adresse au serveur DHCP du réseau.']],
ex:`R1(config)# interface g0/1
R1(config-if)# ip address dhcp
R1(config-if)# no shutdown`,
v:['show ip interface brief  (Method DHCP)','show dhcp lease'],
pg:['La route par défaut reçue est installée avec une AD de 254.'],
no:'no ip address dhcp',
see:['dhcp-serveur','nat-pat'],
pr:["ip-interface-routeur"],
prw:{"ip-interface-routeur": "Même mode interface que pour une adresse fixe ; pense au no shutdown."}});

F({id:'nat-statique', c:'nat', d:'r', t:'NAT statique et redirection de port',
k:'nat statique static translation adresse publique serveur redirection port forwarding publier serveur web',
b:'Associer en permanence une adresse privée à une adresse publique (serveur joignable depuis Internet).',
m:['if','gc'],
s:[['if','ip nat inside','Sur l\'interface côté LAN.'],
['if','ip nat outside','Sur l\'interface côté Internet.'],
['gc','ip nat inside source static <ip-privée> <ip-publique>','Traduction 1 pour 1.'],
['gc','ip nat inside source static tcp <ip-privée> <port> <ip-publique> <port>','Redirection d\'un port.']],
ex:`R1(config)# interface g0/0
R1(config-if)# ip nat inside
R1(config-if)# interface g0/1
R1(config-if)# ip nat outside
R1(config-if)# exit
R1(config)# ip nat inside source static 192.168.1.10 203.0.113.10
R1(config)# ip nat inside source static tcp 192.168.1.20 80 203.0.113.2 8080`,
pr:['ip-interface-routeur'],
v:['show ip nat translations','show ip nat statistics'],
pg:['Inverser inside et outside : aucune traduction.','L\'adresse publique doit être routée vers votre routeur.'],
no:'no ip nat inside source static 192.168.1.10 203.0.113.10',
see:['nat-pat','nat-dynamique']});

F({id:'nat-dynamique', c:'nat', d:'r', t:'NAT dynamique avec pool',
k:'nat dynamique pool adresses publiques ip nat pool access-list traduction',
b:'Traduire les adresses privées vers un ensemble d\'adresses publiques, attribuées à la demande.',
m:['gc','if'],
s:[['gc','ip nat pool <nom> <ip-début> <ip-fin> netmask <masque>','Plage publique.'],
['gc','access-list <n> permit <réseau> <wildcard>','Adresses internes autorisées à être traduites.'],
['gc','ip nat inside source list <n> pool <nom>','Lie l\'ACL au pool.'],
['if','ip nat inside / ip nat outside','Côtés.']],
ex:`R1(config)# ip nat pool PUBLIC 203.0.113.10 203.0.113.14 netmask 255.255.255.248
R1(config)# access-list 1 permit 192.168.1.0 0.0.0.255
R1(config)# ip nat inside source list 1 pool PUBLIC
R1(config)# interface g0/0
R1(config-if)# ip nat inside
R1(config-if)# interface g0/1
R1(config-if)# ip nat outside`,
pr:['acl-standard'],
v:['show ip nat translations','show ip nat statistics','debug ip nat'],
pg:['Pool épuisé : les hôtes suivants ne sortent plus (ajouter overload pour du PAT sur le pool).'],
no:'no ip nat inside source list 1 pool PUBLIC (clear ip nat translation * avant)',
see:['nat-pat']});

F({id:'nat-pat', c:'nat', d:'r', t:'PAT / NAT overload (partage d\'une IP publique)',
k:'pat nat overload surcharge partage adresse publique internet sortie masquerade port address translation configurer nat',
b:'Faire sortir tout le LAN sur Internet avec l\'unique adresse publique de l\'interface WAN (cas classique d\'une box).',
m:['gc','if'],
s:[['gc','access-list <n> permit <réseau> <wildcard>','Réseaux internes à traduire.'],
['gc','ip nat inside source list <n> interface <int-wan> overload','PAT sur l\'IP de l\'interface.'],
['if','ip nat inside','Interfaces LAN (y compris sous-interfaces).'],
['if','ip nat outside','Interface WAN.']],
ex:`R1(config)# access-list 1 permit 192.168.0.0 0.0.255.255
R1(config)# ip nat inside source list 1 interface g0/1 overload
R1(config)# interface g0/0
R1(config-if)# ip nat inside
R1(config-if)# interface g0/1
R1(config-if)# ip nat outside
R1(config-if)# exit
R1(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1`,
pr:['acl-standard','route-defaut'],
v:['show ip nat translations','show ip nat statistics','clear ip nat translation *'],
pg:['Oublier ip nat inside sur chaque sous-interface/SVI LAN.','L\'ACL doit couvrir tous les réseaux internes (un VLAN oublié ne sort pas).','Sans route par défaut, les paquets traduits ne partent nulle part.'],
no:'no ip nat inside source list 1 interface g0/1 overload',
see:['nat-statique','nat-dynamique','ospf-default']});

F({id:'acl-standard', c:'acl', d:'r', t:'ACL standard numérotée (1-99)',
k:'acl standard access-list liste de controle d acces filtrer source wildcard 1-99 deny permit host any',
b:'Filtrer le trafic selon la seule adresse SOURCE.',
m:['gc'],
s:[['gc','access-list <1-99> {permit | deny} <source> <wildcard>','Règle sur un réseau.'],
['gc','access-list <n> {permit | deny} host <ip>','Un seul hôte (= ip 0.0.0.0).'],
['gc','access-list <n> {permit | deny} any','Tout le monde.'],
['gc','access-list <n> remark <texte>','Commentaire.']],
ex:`R1(config)# access-list 10 remark Bloquer le PC stagiaire
R1(config)# access-list 10 deny host 192.168.10.50
R1(config)# access-list 10 permit 192.168.10.0 0.0.0.255
R1(config)# access-list 10 permit any
R1(config)# interface g0/1
R1(config-if)# ip access-group 10 out`,
v:['show access-lists','show ip interface g0/1  (Outgoing access list is 10)'],
pg:['Deny implicite à la fin : sans permit, tout est bloqué.','Ordre de lecture de haut en bas, la première correspondance gagne : le plus précis en premier.','Placer une ACL standard au plus PRÈS DE LA DESTINATION.','Une ACL n\'agit qu\'une fois appliquée (ip access-group ou access-class).'],
no:'no access-list 10 (supprime TOUTE l\'ACL)',
see:['acl-appliquer','acl-etendue','acl-nommee','acl-vty'],
pr:["ip-interface-routeur"],
prw:{"ip-interface-routeur": "Connais les réseaux derrière chaque interface pour choisir où placer l'ACL (près de la destination)."}});

F({id:'acl-etendue', c:'acl', d:'r', t:'ACL étendue numérotée (100-199)',
k:'acl etendue extended access-list 100 199 protocole port tcp udp icmp eq destination source filtrer web http',
b:'Filtrer selon source, destination, protocole et port.',
m:['gc'],
s:[['gc','access-list <100-199> {permit | deny} <protocole> <source> <wc> <destination> <wc> [eq <port>]','Règle complète.']],
p:[['<protocole>','ip, tcp, udp, icmp, ospf, eigrp…'],['eq / gt / lt / neq / range','Opérateurs de port : eq 80 ou eq www, eq 443, eq 22, eq domain (53).'],['established','tcp : laisse passer les retours de sessions ouvertes de l\'intérieur.']],
ex:`R1(config)# access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.1.10 eq 80
R1(config)# access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.1.10 eq 443
R1(config)# access-list 110 deny ip 192.168.10.0 0.0.0.255 192.168.1.0 0.0.0.255
R1(config)# access-list 110 permit ip any any
R1(config)# interface g0/0.10
R1(config-subif)# ip access-group 110 in`,
v:['show access-lists 110  (compteurs « matches »)','show ip interface g0/0.10'],
pg:['Placer une ACL étendue au plus PRÈS DE LA SOURCE.','Ne pas oublier les flux de retour et les protocoles d\'infrastructure (DHCP, DNS, OSPF…).','Le port se place après l\'adresse à laquelle il s\'applique (source ou destination).'],
no:'no access-list 110',
see:['acl-nommee','acl-appliquer','acl-modifier'],
pr:["acl-standard"],
prw:{"acl-standard": "Mêmes règles (lecture de haut en bas, deny implicite, masque générique), avec destination et ports en plus."}});

F({id:'acl-nommee', c:'acl', d:'r', t:'ACL nommée (standard ou étendue)',
k:'acl nommee named ip access-list standard extended nom lisible',
b:'Créer une ACL identifiée par un nom, plus lisible et plus facile à modifier ligne par ligne.',
m:['gc','nacl'],
s:[['gc','ip access-list standard <NOM>','ACL standard nommée.'],
['gc','ip access-list extended <NOM>','ACL étendue nommée.'],
['nacl','[<séq>] {permit | deny} …','Mêmes règles que les ACL numérotées.'],
['nacl','remark <texte>','Commentaire.']],
ex:`R1(config)# ip access-list extended FILTRE-WEB
R1(config-ext-nacl)# remark Autoriser le web vers le serveur
R1(config-ext-nacl)# permit tcp 192.168.10.0 0.0.0.255 host 192.168.1.10 eq www
R1(config-ext-nacl)# permit udp any any eq domain
R1(config-ext-nacl)# deny ip any any log
R1(config-ext-nacl)# exit
R1(config)# interface g0/0
R1(config-if)# ip access-group FILTRE-WEB in`,
v:['show access-lists FILTRE-WEB','show ip access-lists'],
pg:['Le nom est sensible à la casse.','Même règles de placement que les numérotées.'],
no:'no ip access-list extended FILTRE-WEB',
see:['acl-modifier','acl-appliquer'],
pr:["acl-standard"],
prw:{"acl-standard": "Mêmes règles et même placement que les ACL numérotées."}});

F({id:'acl-appliquer', c:'acl', d:'r', t:'Appliquer une ACL à une interface (ip access-group)',
k:'appliquer acl interface ip access-group in out entree sortie sens direction',
b:'Activer une ACL sur une interface dans un sens.',
m:['if'],
s:[['if','ip access-group <n | NOM> in','Filtre ce qui ENTRE dans le routeur par cette interface.'],
['if','ip access-group <n | NOM> out','Filtre ce qui SORT par cette interface.']],
ex:`R1(config)# interface g0/0
R1(config-if)# ip access-group 110 in`,
pr:['acl-standard','acl-etendue'],
v:['show ip interface g0/0 | include access list','show running-config interface g0/0'],
pg:['Une seule ACL par interface, par sens, par protocole (IPv4/IPv6).','Appliquer une ACL vide/inexistante = tout autorisé ; une ACL avec seulement des deny = tout bloqué.','in/out se raisonne du point de vue du routeur.'],
no:'no ip access-group 110 in',
see:['acl-vty','acl-modifier']});

F({id:'acl-modifier', c:'acl', d:'r', t:'Modifier une ACL (numéros de séquence)',
k:'modifier acl inserer ligne supprimer ligne sequence resequence editer',
b:'Insérer ou supprimer une ligne d\'une ACL sans tout retaper.',
m:['gc','nacl'],
s:[['gc','ip access-list {standard | extended} <n | NOM>','Fonctionne aussi pour les ACL numérotées.'],
['nacl','<séq> {permit | deny} …','Insère à la position voulue (ex. 15 entre 10 et 20).'],
['nacl','no <séq>','Supprime une ligne.'],
['gc','ip access-list resequence <n | NOM> <début> <pas>','Renumérote.']],
ex:`R1# show access-lists 10
Standard IP access list 10
    10 deny   192.168.10.50
    20 permit 192.168.10.0, wildcard bits 0.0.0.255
R1(config)# ip access-list standard 10
R1(config-std-nacl)# 15 deny host 192.168.10.51
R1(config-std-nacl)# no 20`,
pr:['acl-standard'],
v:['show access-lists'],
pg:['« no access-list 10 permit … » en mode global supprime TOUTE l\'ACL 10, pas une ligne.'],
no:'no <séquence>',
see:['acl-nommee']});

F({id:'acl-vty', c:'acl', d:'both', t:'Restreindre l\'accès SSH/Telnet (access-class)',
k:'access-class vty restreindre administration ssh telnet acl ligne autoriser poste admin',
b:'N\'autoriser l\'administration à distance que depuis certaines adresses.',
m:['gc','line'],
s:[['gc','access-list <n> permit <réseau> <wildcard>','Adresses d\'administration.'],
['line','access-class <n> in','Sur les lignes VTY (pas ip access-group).']],
ex:`R1(config)# access-list 5 permit host 192.168.99.10
R1(config)# line vty 0 4
R1(config-line)# access-class 5 in`,
pr:['ssh','acl-standard'],
v:['show running-config | section line vty','show access-lists 5'],
pg:['Appliquer à TOUTES les lignes VTY (0 4 et 5 15 si elles existent).','Tester depuis un poste autorisé avant de fermer la session.'],
no:'no access-class 5 in',
see:['ssh','securiser-acces']});

F({id:'hsrp', c:'fhrp', d:'r', t:'HSRP : passerelle redondante (Cisco)',
k:'hsrp hot standby router protocol redondance passerelle virtuelle standby priority preempt active standby fhrp ip virtuelle',
b:'Deux routeurs (ou switchs L3) partagent une IP de passerelle virtuelle : si l\'actif tombe, le standby prend le relais.',
m:['if'],
s:[['if','standby version 2','HSRPv2 (groupes 0-4095, IPv6). Identique des deux côtés.'],
['if','standby <groupe> ip <ip-virtuelle>','IP virtuelle = passerelle des postes.'],
['if','standby <groupe> priority <0-255>','Plus haute = actif (100 par défaut).'],
['if','standby <groupe> preempt','Reprend le rôle actif quand il revient.'],
['if','standby <groupe> track <objet> decrement <n>','Baisse la priorité si l\'objet suivi tombe.'],
['gc','track <objet> interface <int> line-protocol','Objet de suivi (interface WAN).']],
ex:`R1(config)# track 1 interface g0/1 line-protocol
R1(config)# interface g0/0
R1(config-if)# ip address 192.168.1.2 255.255.255.0
R1(config-if)# standby version 2
R1(config-if)# standby 1 ip 192.168.1.254
R1(config-if)# standby 1 priority 150
R1(config-if)# standby 1 preempt
R1(config-if)# standby 1 track 1 decrement 60

R2(config)# interface g0/0
R2(config-if)# ip address 192.168.1.3 255.255.255.0
R2(config-if)# standby version 2
R2(config-if)# standby 1 ip 192.168.1.254
R2(config-if)# standby 1 preempt`,
pr:['ip-interface-routeur'],
v:['show standby brief','show standby','show track'],
pg:['Les postes doivent avoir pour passerelle l\'IP VIRTUELLE, pas celle d\'un routeur.','Sans preempt, le routeur prioritaire qui redémarre ne redevient pas actif.','Versions différentes (v1/v2) = les deux se croient actifs.','MAC virtuelle : 0000.0c07.acXX (v1), 0000.0c9f.fXXX (v2).'],
no:'no standby 1',
see:['glbp','vrrp','svi-l3']});

F({id:'glbp', c:'fhrp', d:'r', t:'GLBP : passerelle redondante avec partage de charge',
k:'glbp gateway load balancing protocol avg avf repartition charge passerelle virtuelle fhrp',
b:'Comme HSRP, mais tous les routeurs transmettent : l\'AVG répond aux ARP avec des MAC virtuelles différentes (AVF).',
m:['if'],
s:[['if','glbp <groupe> ip <ip-virtuelle>','IP virtuelle.'],
['if','glbp <groupe> priority <n>','Élection de l\'AVG (100 par défaut).'],
['if','glbp <groupe> preempt','Préemption de l\'AVG.'],
['if','glbp <groupe> load-balancing {round-robin | weighted | host-dependent}','round-robin par défaut.'],
['if','glbp <groupe> weighting <n>','Poids pour le mode weighted.']],
ex:`R1(config)# interface g0/0
R1(config-if)# ip address 192.168.1.2 255.255.255.0
R1(config-if)# glbp 1 ip 192.168.1.254
R1(config-if)# glbp 1 priority 150
R1(config-if)# glbp 1 preempt
R1(config-if)# glbp 1 load-balancing round-robin

R2(config)# interface g0/0
R2(config-if)# ip address 192.168.1.3 255.255.255.0
R2(config-if)# glbp 1 ip 192.168.1.254`,
pr:['ip-interface-routeur'],
v:['show glbp brief','show glbp'],
pg:['Jusqu\'à 4 AVF par groupe.','Packet Tracer ne gère pas GLBP sur tous les modèles.'],
no:'no glbp 1',
see:['hsrp','vrrp']});

F({id:'vrrp', c:'fhrp', d:'r', t:'VRRP : passerelle redondante standard',
k:'vrrp virtual router redundancy protocol standard ietf master backup fhrp passerelle virtuelle',
b:'Équivalent standard (non Cisco) de HSRP : un maître, des backups, préemption active par défaut.',
m:['if'],
s:[['if','vrrp <groupe> ip <ip-virtuelle>','IP virtuelle (peut être l\'IP réelle du maître).'],
['if','vrrp <groupe> priority <1-254>','Plus haute = maître (100 par défaut).'],
['if','vrrp <groupe> preempt','Actif par défaut.'],
['gc','fhrp version vrrp v3','IOS-XE récents : puis vrrp <g> address-family ipv4 / address <ip> primary.']],
ex:`R1(config)# interface g0/0
R1(config-if)# ip address 192.168.1.2 255.255.255.0
R1(config-if)# vrrp 1 ip 192.168.1.254
R1(config-if)# vrrp 1 priority 150`,
pr:['ip-interface-routeur'],
v:['show vrrp brief','show vrrp'],
pg:['Sur IOS-XE récents, la syntaxe vrrp <g> ip n\'existe plus : passer par fhrp version vrrp v3.'],
no:'no vrrp 1',
see:['hsrp','glbp']});

