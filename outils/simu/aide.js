/* Simulateur réseau — aide : fiches « je veux faire… → commandes, mode, exemple, mots définis », et recherche tolérante.
   Les commandes Cisco sont celles des cours (Routeurs, VLAN, DHCP, NAT/PAT) et de la documentation Cisco ; HSRP est hors cours (hc:1).
   Champ dispo : étape du simulateur où la commande devient utilisable (1 = maintenant). */
(function(G){
const S=G.SIMU=G.SIMU||{};
const DEF={
 'SSH':'Secure Shell : accès à distance en ligne de commande, chiffré (port TCP 22). Remplace Telnet, qui envoie tout en clair. Hors cours : vérifié sur la documentation Cisco.',
 'Telnet':'Accès à distance en ligne de commande (port TCP 23), sans chiffrement : un mot de passe tapé peut être lu par quelqu’un qui écoute le réseau.',
 'err-disabled':'État d’un port de switch coupé automatiquement pour se protéger (port-security, BPDU Guard). Il reste coupé jusqu’à shutdown puis no shutdown.',
 'adresse IP':'Numéro qui identifie un appareil dans un réseau, écrit en 4 nombres de 0 à 255 (ex. 192.168.1.10). Deux appareils d’un même réseau ne doivent jamais avoir la même.',
 'masque':'Il indique quelle partie de l’adresse IP désigne le réseau et quelle partie désigne l’appareil. 255.255.255.0 (/24) : les 3 premiers nombres sont le réseau.',
 'passerelle':'L’adresse du routeur de ton réseau. Un PC lui envoie tout ce qui est destiné à un autre réseau ; sans passerelle, il ne sort pas de son réseau.',
 'DNS':'Service qui traduit un nom (www.exemple.fr) en adresse IP. Le PC connaît l’adresse du serveur DNS à interroger.',
 'ping':'Test qui envoie un message ICMP « écho » et attend la réponse. « Reply from » = l’autre répond ; « Request timed out » = pas de réponse dans le temps imparti.',
 'NAT':'Traduction d’adresses : le routeur remplace l’adresse privée d’un poste par une adresse publique quand il sort sur Internet, et fait l’inverse pour la réponse.',
 'PAT':'NAT avec surcharge (overload) : tous les postes partagent une seule adresse publique ; le routeur les distingue par un numéro de port.',
 'ACL':'Liste de contrôle d’accès : des lignes « permit » (autoriser) ou « deny » (refuser) lues dans l’ordre, appliquées sur une interface du routeur, en entrée (in) ou en sortie (out). Tout ce qui ne correspond à aucune ligne est refusé.',
 'port':'Numéro qui désigne un service sur une machine : 80 = web (HTTP), 23 = telnet, 22 = SSH, 53 = DNS.',
 'ICMP':'Protocole de messages de contrôle d’IP : écho (ping), réponse, « destination injoignable », « durée de vie dépassée » (utilisé par tracert).',
 'ARP':'Protocole qui trouve l’adresse MAC correspondant à une adresse IP du même réseau : le PC demande à tout le monde « qui a 192.168.1.2 ? », le bon appareil répond.',
 'adresse MAC':'Adresse physique gravée dans la carte réseau (ex. 00e0.f712.3a4b). Elle sert à livrer les trames à l’intérieur d’un même réseau local.',
 'table MAC':'Liste tenue par un switch : quelle adresse MAC se trouve derrière quel port. Il l’apprend en lisant l’adresse source de chaque trame reçue.',
 'trame':'Le « colis » qui circule sur un câble Ethernet : adresse MAC destination, adresse MAC source, puis le contenu (un paquet IP, une demande ARP…).',
 'diffusion':'Envoi à tous les appareils du réseau local (adresse MAC ffff.ffff.ffff). Les demandes ARP sont des diffusions.',
 'switch':'Équipement qui relie les appareils d’un réseau local et envoie chaque trame seulement vers le port où se trouve le destinataire (grâce à sa table MAC).',
 'routeur':'Équipement qui relie des réseaux différents et choisit par où envoyer chaque paquet grâce à sa table de routage.',
 'TTL':'Durée de vie d’un paquet : chaque routeur la diminue de 1 ; à 0, le paquet est détruit. Ça évite qu’un paquet tourne en rond pour toujours.',
 'VLAN':'Réseau local virtuel : on découpe un switch en plusieurs réseaux séparés. Deux ports de VLAN différents ne communiquent pas sans routeur.',
 'trunk':'Lien entre deux switchs (ou switch–routeur) qui transporte plusieurs VLAN ; chaque trame porte l’étiquette de son VLAN (norme 802.1Q).',
 'port access':'Port de switch qui appartient à un seul VLAN ; on y branche un PC, une imprimante…',
 'mode privilégié':'Mode d’administration d’un équipement Cisco (invite #), où l’on peut tout afficher et passer en configuration. On y entre avec enable.',
 'configuration globale':'Mode (config)# où l’on modifie la configuration de tout l’équipement. On y entre avec configure terminal depuis le mode privilégié.',
 'route statique':'Route écrite à la main : « pour aller vers tel réseau, passe par tel voisin ». Il en faut une dans chaque sens.',
 'route par défaut':'Route 0.0.0.0 0.0.0.0 : utilisée pour toutes les destinations inconnues, quand il n’y a qu’une sortie.',
 'RIP':'Protocole de routage dynamique : les routeurs s’échangent leurs réseaux toutes les 30 s et choisissent le chemin avec le moins de routeurs (sauts). La version 2 envoie les masques.',
 'OSPF':'Protocole de routage dynamique : chaque routeur connaît la carte complète du réseau et calcule le chemin le moins coûteux (le plus rapide).',
 'masque générique':'L’inverse du masque (255.255.255.255 − masque) : 0.0.0.255 pour un /24. OSPF et les listes d’accès l’utilisent.',
 'DHCP':'Service qui donne automatiquement aux PC leur adresse IP, leur masque, leur passerelle et leur DNS. Étapes : Discover, Offer, Request, Ack (DORA).',
 'relais DHCP':'Un routeur qui fait suivre les demandes DHCP d’un réseau vers un serveur DHCP placé dans un autre réseau (commande ip helper-address).',
 'HSRP':'Protocole Cisco de passerelle de secours : deux routeurs partagent une adresse virtuelle ; si le routeur actif tombe, l’autre prend le relais.',
 'STP':'Protocole qui empêche les boucles entre switchs en bloquant certains ports ; sans lui, une trame diffusée tournerait en rond indéfiniment.',
 'sous-interface':'Interface virtuelle créée sur une interface physique de routeur (g0/0.10), une par VLAN, pour le routage inter-VLAN (router-on-a-stick).',
 'SVI':'Interface virtuelle de VLAN sur un switch (interface vlan 10) : adresse de gestion, ou passerelle du VLAN sur un switch multicouche.'
};
/* m = mots-clés (formulations possibles), mode = où taper, c = [commande, explication], ex = exemple complet, w = mots définis */
const A=[
 {id:'pcip',t:'Donner une adresse IP à un PC',m:'mettre adresse ip pc poste configurer ip fixe statique masque passerelle',mode:'Fenêtre du PC › onglet « Configuration IP »',dispo:1,
  c:[['Adresse IP','L’adresse du PC dans son réseau.'],['Masque','255.255.255.0 pour un /24.'],['Passerelle','L’adresse du routeur du réseau (laisser vide s’il n’y a pas de routeur).']],ex:'PC1 : 192.168.1.1 / 255.255.255.0 / passerelle 192.168.1.254',w:['adresse IP','masque','passerelle']},
 {id:'ipconfig',t:'Voir la configuration IP d’un PC',m:'voir ip pc ipconfig configuration adresse afficher carte reseau',mode:'PC › Invite de commandes (C:\\>)',dispo:1,
  c:[['ipconfig','Adresse IP, masque et passerelle.'],['ipconfig /all','En plus : nom, adresse MAC, DHCP, serveur DNS.']],ex:'C:\\> ipconfig /all',w:['adresse MAC','DNS']},
 {id:'ping',t:'Tester la communication (ping)',m:'ping tester test joindre communication connectivite repond pinguer',mode:'PC › Invite de commandes (C:\\>), ou mode # d’un switch/routeur',dispo:1,
  c:[['ping 192.168.1.2','Envoie 4 échos et affiche les réponses.']],ex:'C:\\> ping 192.168.1.2 → « Reply from 192.168.1.2 » = ça marche ; « Request timed out » = pas de réponse.',w:['ping','ICMP']},
 {id:'tracert',t:'Voir le chemin d’un paquet (tracert)',m:'tracert traceroute chemin route sauts routeurs traverses',mode:'PC › Invite de commandes (tracert) ; switch/routeur › mode # (traceroute)',dispo:1,
  c:[['tracert 192.168.2.1','Liste chaque routeur traversé jusqu’à la destination.']],ex:'C:\\> tracert 192.168.2.1',w:['TTL']},
 {id:'arp',t:'Voir ou vider la table ARP d’un PC',m:'arp table arp adresse mac correspondance ip vider effacer',mode:'PC › Invite de commandes (C:\\>)',dispo:1,
  c:[['arp -a','Affiche les correspondances IP → MAC connues.'],['arp -d','Vide la table ARP.']],ex:'C:\\> arp -a',w:['ARP','adresse MAC']},
 {id:'cable',t:'Relier deux appareils avec un câble',m:'cable cabler relier brancher connecter lien port',mode:'Simulateur › bouton « Câble »',dispo:1,
  c:[['Câble','Touche le 1er appareil, choisis le port, puis le 2e appareil et son port.']],ex:'PC1 Fa0 ↔ Switch1 Fa0/1. Voyant vert = lien actif ; rouge = un côté est éteint.',w:['switch']},
 {id:'mactable',t:'Voir la table MAC d’un switch',m:'table mac adresse mac switch apprentissage show mac address-table',mode:'Switch › mode # (ou fenêtre du switch à l’étape 1)',dispo:1,
  c:[['show mac address-table','Liste les MAC apprises et le port de chacune.']],ex:'Switch# show mac address-table',w:['table MAC','trame','diffusion']},
 {id:'enable',t:'Passer en mode privilégié puis en configuration',m:'enable mode privilegie configure terminal conf t config mode configuration',mode:'Switch/routeur : > puis #',dispo:2,
  c:[['enable','Mode utilisateur (>) → mode privilégié (#).'],['configure terminal','Mode privilégié (#) → configuration globale (config)#.'],['exit / end','Remonte d’un mode / revient directement au mode #.']],ex:'Switch> enable\nSwitch# configure terminal\nSwitch(config)#',w:['mode privilégié','configuration globale']},
 {id:'hostname',t:'Nommer un switch ou un routeur',m:'hostname nom nommer renommer equipement',mode:'(config)#',dispo:2,c:[['hostname SW1','Change le nom (et l’invite).']],ex:'Switch(config)# hostname SW1\nSW1(config)#',w:[]},
 {id:'ifip',t:'Mettre une adresse IP sur un port de routeur',m:'mettre ip port interface routeur adresse ip address no shutdown allumer',mode:'(config-if)#',dispo:3,
  c:[['interface g0/0','Entre dans la configuration du port.'],['ip address 192.168.1.254 255.255.255.0','Adresse et masque (en notation complète).'],['no shutdown','Allume le port (éteint par défaut sur un routeur).']],ex:'R1(config)# interface g0/0\nR1(config-if)# ip address 192.168.1.254 255.255.255.0\nR1(config-if)# no shutdown',w:['routeur','adresse IP','masque']},
 {id:'shut',t:'Éteindre ou rallumer un port',m:'shutdown no shutdown eteindre allumer desactiver activer port interface',mode:'(config-if)#',dispo:2,c:[['shutdown','Éteint le port (administratively down).'],['no shutdown','Le rallume.']],ex:'SW1(config)# interface fa0/5\nSW1(config-if)# shutdown',w:[]},
 {id:'save',t:'Sauvegarder la configuration',m:'sauvegarder enregistrer copy running-config startup-config write memory wr',mode:'#',dispo:2,c:[['copy running-config startup-config','La config en cours devient celle du démarrage.'],['write memory','Même effet (forme courte).']],ex:'SW1# copy running-config startup-config',w:[]},
 {id:'sipb',t:'Voir l’état des ports (show ip interface brief)',m:'etat ports interfaces up down show ip interface brief sh ip int br',mode:'#',dispo:2,c:[['show ip interface brief','Chaque port : adresse, état (up/down/administratively down).']],ex:'R1# show ip interface brief',w:[]},
 {id:'vlan',t:'Créer un VLAN',m:'creer vlan nommer name nouveau vlan',mode:'(config)# puis (config-vlan)#',dispo:2,c:[['vlan 10','Crée le VLAN 10 et entre dans son mode.'],['name COMPTA','Lui donne un nom.']],ex:'SW1(config)# vlan 10\nSW1(config-vlan)# name COMPTA',w:['VLAN']},
 {id:'access',t:'Mettre un port dans un VLAN',m:'port vlan access switchport mode access switchport access vlan affecter mettre',mode:'(config-if)#',dispo:2,
  c:[['interface fa0/1','Le port du PC.'],['switchport mode access','Port pour un seul VLAN.'],['switchport access vlan 10','Le VLAN de ce port.']],ex:'SW1(config)# interface range fa0/1 - 5\nSW1(config-if-range)# switchport mode access\nSW1(config-if-range)# switchport access vlan 10',w:['port access','VLAN']},
 {id:'svlan',t:'Voir les VLAN et leurs ports',m:'voir vlan show vlan brief liste vlan ports',mode:'#',dispo:2,c:[['show vlan brief','Chaque VLAN, son nom et ses ports access.']],ex:'SW1# show vlan brief',w:['VLAN']},
 {id:'trunk',t:'Faire un trunk entre deux switchs',m:'trunk switchport mode trunk lien entre switchs allowed vlan native 802.1q',mode:'(config-if)#',dispo:2,
  c:[['switchport mode trunk','Le port transporte plusieurs VLAN.'],['switchport trunk allowed vlan 10,20','Facultatif : limite les VLAN autorisés.'],['show interfaces trunk','Vérifie les trunks (en mode #).']],ex:'SW1(config)# interface g0/1\nSW1(config-if)# switchport mode trunk',w:['trunk','VLAN']},
 {id:'roas',t:'Routage inter-VLAN (router-on-a-stick)',m:'inter vlan intervlan router on a stick sous interface encapsulation dot1q',mode:'Routeur : (config-subif)#',dispo:3,
  c:[['interface g0/0.10','Sous-interface pour le VLAN 10.'],['encapsulation dot1Q 10','Elle traite les trames étiquetées VLAN 10 (avant l’adresse).'],['ip address 192.168.10.254 255.255.255.0','Passerelle du VLAN 10.']],ex:'R1(config)# interface g0/0\nR1(config-if)# no shutdown\nR1(config-if)# interface g0/0.10\nR1(config-subif)# encapsulation dot1Q 10\nR1(config-subif)# ip address 192.168.10.254 255.255.255.0',w:['sous-interface','trunk']},
 {id:'svi',t:'Routage inter-VLAN sur switch multicouche (SVI)',m:'svi interface vlan ip routing switch multicouche niveau 3',mode:'(config)# et (config-if)#',dispo:3,
  c:[['ip routing','Active le routage sur le switch multicouche.'],['interface vlan 10','Interface virtuelle du VLAN 10.'],['ip address 192.168.10.254 255.255.255.0','Passerelle du VLAN 10.']],ex:'MLS(config)# ip routing\nMLS(config)# interface vlan 10\nMLS(config-if)# ip address 192.168.10.254 255.255.255.0\nMLS(config-if)# no shutdown',w:['SVI']},
 {id:'static',t:'Ajouter une route statique',m:'route statique ip route ajouter route manuelle routage statique',mode:'(config)#',dispo:3,c:[['ip route 192.168.2.0 255.255.255.0 10.0.0.2','Réseau, masque, adresse du routeur voisin.']],ex:'R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.0.2',w:['route statique']},
 {id:'default',t:'Ajouter une route par défaut',m:'route par defaut 0.0.0.0 sortie internet gateway of last resort',mode:'(config)#',dispo:3,c:[['ip route 0.0.0.0 0.0.0.0 10.0.0.1','Tout ce qui est inconnu part vers ce voisin.']],ex:'R2(config)# ip route 0.0.0.0 0.0.0.0 10.0.0.1',w:['route par défaut']},
 {id:'sroute',t:'Voir la table de routage',m:'voir table routage show ip route routes',mode:'#',dispo:3,c:[['show ip route','C = connecté, S = statique, R = RIP, O = OSPF ; S* = route par défaut.']],ex:'R1# show ip route',w:['routeur']},
 {id:'rip',t:'Activer RIP version 2',m:'rip activer rip v2 router rip version 2 network no auto-summary passive-interface',mode:'(config-router)#',dispo:3,
  c:[['router rip','Mode de configuration RIP.'],['version 2','RIP v2 (envoie les masques).'],['network 192.168.1.0','Annonce un réseau (par classe, sans masque).'],['no auto-summary','Pas de résumé automatique.'],['passive-interface g0/0','N’envoie pas de mises à jour vers le LAN.']],ex:'R1(config)# router rip\nR1(config-router)# version 2\nR1(config-router)# network 192.168.1.0\nR1(config-router)# network 10.0.0.0\nR1(config-router)# no auto-summary',w:['RIP']},
 {id:'ospf',t:'Activer OSPF',m:'ospf activer router ospf network area zone router-id voisins',mode:'(config-router)#',dispo:4,
  c:[['router ospf 1','Processus OSPF n° 1 (numéro local).'],['network 192.168.1.0 0.0.0.255 area 0','Réseau, masque générique, zone.'],['router-id 1.1.1.1','Facultatif : identifiant du routeur.'],['show ip ospf neighbor','Voisins (en mode #).']],ex:'R1(config)# router ospf 1\nR1(config-router)# network 192.168.1.0 0.0.0.255 area 0\nR1(config-router)# network 10.0.0.0 0.0.0.3 area 0',w:['OSPF','masque générique']},
 {id:'dhcp',t:'Créer un serveur DHCP sur un routeur',m:'dhcp serveur pool ip dhcp pool default-router dns-server excluded-address distribuer adresses',mode:'(config)# puis (dhcp-config)#',dispo:4,
  c:[['ip dhcp excluded-address 192.168.1.1 192.168.1.10','Adresses à ne jamais distribuer.'],['ip dhcp pool LAN','Crée le pool.'],['network 192.168.1.0 255.255.255.0','Réseau distribué.'],['default-router 192.168.1.254','Passerelle donnée aux PC.'],['dns-server 192.168.1.10','DNS donné aux PC.']],ex:'R1(config)# ip dhcp excluded-address 192.168.1.1 192.168.1.10\nR1(config)# ip dhcp pool LAN\nR1(dhcp-config)# network 192.168.1.0 255.255.255.0\nR1(dhcp-config)# default-router 192.168.1.254',w:['DHCP']},
 {id:'relay',t:'Relais DHCP (ip helper-address)',m:'relais dhcp helper address ip helper-address serveur dhcp autre reseau',mode:'(config-if)# sur l’interface côté clients',dispo:4,c:[['ip helper-address 10.0.0.10','Fait suivre les demandes DHCP vers ce serveur.']],ex:'R1(config)# interface g0/1\nR1(config-if)# ip helper-address 10.0.0.10',w:['relais DHCP','DHCP']},
 {id:'hsrp',t:'Passerelle de secours HSRP',m:'hsrp standby passerelle secours virtuelle priority preempt redondance',mode:'(config-if)#',dispo:5,hc:1,
  c:[['standby 1 ip 192.168.1.254','Adresse virtuelle du groupe 1 (passerelle des PC).'],['standby 1 priority 150','Priorité (100 par défaut) : la plus haute devient active.'],['standby 1 preempt','Reprend le rôle actif après une panne.'],['show standby brief','État Active / Standby (en mode #).']],ex:'R1(config)# interface g0/0\nR1(config-if)# standby 1 ip 192.168.1.254\nR1(config-if)# standby 1 priority 150\nR1(config-if)# standby 1 preempt',w:['HSRP']},
 {id:'pat',t:'Faire sortir le LAN sur Internet (PAT)',m:'nat pat overload internet sortir adresse publique privee traduction inside outside',mode:'(config)# et (config-if)#',dispo:9,
  c:[['ip nat inside','Sur l’interface côté LAN.'],['ip nat outside','Sur l’interface côté Internet.'],['access-list 1 permit 192.168.10.0 0.0.0.255','Les adresses privées qui ont le droit d’être traduites.'],['ip nat inside source list 1 interface g0/1 overload','PAT : tous les postes sortent avec l’adresse de G0/1.'],['show ip nat translations','Les traductions en cours (en mode #).']],
  ex:'R1(config)# interface g0/0\nR1(config-if)# ip nat inside\nR1(config-if)# interface g0/1\nR1(config-if)# ip nat outside\nR1(config-if)# exit\nR1(config)# access-list 1 permit 192.168.10.0 0.0.0.255\nR1(config)# ip nat inside source list 1 interface g0/1 overload',w:['NAT','PAT']},
 {id:'natst',t:'Publier un serveur interne (NAT statique)',m:'nat statique static serveur publier joindre depuis internet adresse publique fixe',mode:'(config)#',dispo:9,
  c:[['ip nat inside source static 192.168.10.100 203.0.113.5','Le serveur 192.168.10.100 est joignable depuis Internet par 203.0.113.5.']],ex:'R1(config)# ip nat inside source static 192.168.10.100 203.0.113.5',w:['NAT']},
 {id:'natpool',t:'NAT dynamique avec un pool d’adresses',m:'nat dynamique pool plage adresses publiques netmask',mode:'(config)#',dispo:9,
  c:[['ip nat pool PUB 203.0.113.20 203.0.113.22 netmask 255.255.255.248','Les adresses publiques disponibles.'],['ip nat inside source list 1 pool PUB','Chaque poste prend une adresse du pool (ajoute overload pour la partager).']],ex:'R1(config)# ip nat pool PUB 203.0.113.20 203.0.113.22 netmask 255.255.255.248\nR1(config)# ip nat inside source list 1 pool PUB',w:['NAT']},
 {id:'aclstd',t:'Bloquer un poste ou un réseau (ACL standard)',m:'acl access-list standard bloquer interdire refuser autoriser filtrer source deny permit access-group',mode:'(config)# et (config-if)#',dispo:9,hc:1,
  c:[['access-list 10 deny host 192.168.10.11','Refuse ce poste.'],['access-list 10 permit any','Autorise tous les autres (sinon : refus implicite).'],['ip access-group 10 out','Applique l’ACL sur l’interface (près de la destination).'],['show access-lists','Les lignes et leurs compteurs (en mode #).']],
  ex:'R1(config)# access-list 10 deny host 192.168.10.11\nR1(config)# access-list 10 permit any\nR1(config)# interface g0/1\nR1(config-if)# ip access-group 10 out',w:['ACL','masque générique']},
 {id:'aclext',t:'Filtrer un service (ACL étendue : web, ping…)',m:'acl etendue extended tcp udp icmp port 80 www web telnet ping bloquer service eq',mode:'(config)# et (config-if)#',dispo:9,hc:1,
  c:[['access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq www','Le LAN peut ouvrir le site web du serveur.'],['access-list 110 deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10','… mais pas le pinger.'],['access-list 110 permit ip any any','Tout le reste passe.'],['ip access-group 110 in','Sur l’interface côté PC (près de la source).']],
  ex:'R1(config)# access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq www\nR1(config)# access-list 110 deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10\nR1(config)# access-list 110 permit ip any any\nR1(config)# interface g0/0\nR1(config-if)# ip access-group 110 in',w:['ACL']},
 {id:'curl',t:'Tester un site web depuis un PC',m:'web site http curl navigateur page port 80 tester serveur',mode:'PC › Invite de commandes (C:\\>)',dispo:9,
  c:[['curl http://192.168.20.10','Demande la page web : la page s’affiche, ou « Couldn’t connect to server ».']],ex:'C:\\> curl http://192.168.20.10',w:['port']},
 {id:'ssh',t:'Activer SSH sur un routeur ou un switch (hors cours)',m:'ssh distance securise chiffre crypto rsa cle username login local vty transport',mode:'(config)# puis (config-line)#',dispo:13,
  c:[['hostname R1','Un nom autre que Router / Switch.'],['ip domain-name tssr.lan','Le domaine : il nomme la clé avec le hostname.'],['crypto key generate rsa','Crée la clé (réponds 1024) : SSH démarre.'],['ip ssh version 2','Seulement la version sûre.'],['username admin secret MotDePasse','Un compte local.'],['line vty 0 4','Les lignes d’accès à distance.'],['login local','Vérifie avec les comptes locaux.'],['transport input ssh','Refuse Telnet.']],
  ex:'R1(config)# ip domain-name tssr.lan\nR1(config)# crypto key generate rsa\nHow many bits in the modulus [512]: 1024\nR1(config)# username admin secret Adm1n!\nR1(config)# line vty 0 4\nR1(config-line)# login local\nR1(config-line)# transport input ssh',w:['SSH']},
 {id:'telnet',t:'Se connecter à distance depuis un PC (Telnet / SSH)',m:'telnet ssh connexion distance pc administrer session',mode:'PC › Invite de commandes (C:\\>)',dispo:13,
  c:[['telnet 192.168.1.1','Session Telnet (en clair) : mot de passe de la ligne vty.'],['ssh -l admin 192.168.1.1','Session SSH (chiffrée) avec le compte admin.'],['exit','Ferme la session et revient au PC.']],ex:'C:\\> ssh -l admin 192.168.1.1\nPassword:\nR1>',w:['SSH','Telnet']},
 {id:'portsec',t:'Limiter les adresses MAC d’un port (port-security, hors cours)',m:'port security securite mac sticky violation shutdown err-disabled switch',mode:'(config-if)#',dispo:13,
  c:[['switchport mode access','Obligatoire avant port-security.'],['switchport port-security','Active la protection (1 adresse par défaut).'],['switchport port-security maximum 2','Nombre d’adresses autorisées.'],['switchport port-security mac-address sticky','Retient les adresses apprises dans la config.'],['switchport port-security violation restrict','Jette et signale au lieu de couper (shutdown = défaut).'],['show port-security interface fa0/1','État du port, nombre de violations.']],
  ex:'SW1(config)# interface fa0/1\nSW1(config-if)# switchport mode access\nSW1(config-if)# switchport port-security\nSW1(config-if)# switchport port-security mac-address sticky',w:['err-disabled']},
 {id:'stp',t:'Voir le Spanning Tree (STP)',m:'stp spanning tree boucle pont racine port bloque',mode:'#',dispo:5,c:[['show spanning-tree','Pont racine, rôle et état de chaque port.']],ex:'SW1# show spanning-tree',w:['STP']},
 {id:'mask',t:'Comprendre un masque (/24, /26…)',m:'masque sous reseau cidr calcul /24 /26 /30 255.255.255.0',mode:'Notion',dispo:1,
  c:[['/24 = 255.255.255.0','256 adresses, 254 utilisables.'],['/26 = 255.255.255.192','64 adresses, 62 utilisables.'],['/30 = 255.255.255.252','4 adresses, 2 utilisables (liaison entre 2 routeurs).']],ex:'192.168.1.10/24 : réseau 192.168.1.0, diffusion 192.168.1.255. Deux PC communiquent directement seulement s’ils sont dans le même réseau.',w:['masque','adresse IP']},
 {id:'samenet',t:'Pourquoi mes deux PC ne se pinguent pas ?',m:'ping marche pas echec request timed out pc ne communiquent pas depanner panne',mode:'Méthode',dispo:1,
  c:[['1. Câble','Le lien est-il vert ?'],['2. Adresses','Même réseau (même début d’adresse avec le même masque) ?'],['3. Masques','Le même masque des deux côtés ?'],['4. Autre réseau','Il faut une passerelle (routeur) sur chaque PC.'],['5. arp -a','Le PC a-t-il appris l’adresse MAC de l’autre ?']],ex:'PC1 192.168.1.1/24 et PC2 192.168.2.1/24 : réseaux différents → sans routeur, pas de communication.',w:['ping','masque','passerelle','ARP']}
];
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9./ -]/g,' ').replace(/\s+/g,' ').trim();
/* forme « simplifiée » : lettres doublées réduites, e/s finaux retirés (vlane → vlan, stattique → statique) */
const simp=w=>w.replace(/(.)\1+/g,'$1').replace(/(es|e|s)$/,'');
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
const STOP=new Set(['le','la','les','un','une','des','de','du','d','l','sur','dans','a','au','aux','et','en','pour','mon','ma','mes','je','veux','comment','faire','avec','est','ce','que','qui','quoi','il','y','on']);
const idx=A.map(e=>({e,words:[...new Set(norm(e.t+' '+e.m+' '+e.c.map(x=>x[0]).join(' ')).split(' '))].filter(w=>w.length>1)}));
function score(q,it){let s=0,hit=0;const ws=norm(q).split(' ').filter(w=>w&&!STOP.has(w));if(!ws.length)return 0;
 for(const w of ws){let best=0;const sw=simp(w);
  for(const x of it.words){if(x===w)best=Math.max(best,3);else if(x.startsWith(w)&&w.length>=2)best=Math.max(best,2.2);else if(simp(x)===sw&&sw.length>=3)best=Math.max(best,2.6);
   else if(w.length>=4&&x.length>=4){const L=lev(sw,simp(x));if(L<=1||(L<=2&&w.length>=7))best=Math.max(best,L<=1?2:1.4)}}
  if(best)hit++;s+=best}
 return hit?s*(hit/ws.length):0}
S.aide={A,DEF,norm,search(q,n=8){return idx.map(it=>({e:it.e,s:score(q,it)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>x.e)}};
})(typeof window!=='undefined'?window:globalThis);
