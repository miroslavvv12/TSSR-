/* Fiches 2/4 : VLAN, trunks, VTP, EtherChannel, STP, sécurité des ports, inter-VLAN */
F({id:'vlan-creer', c:'vlan', d:'sw', t:'Créer et nommer un VLAN',
k:'creer vlan nommer name reseau virtuel segmenter domaine diffusion broadcast',
b:'Créer un VLAN dans la base du switch et lui donner un nom.',
m:['gc','vlan'],
s:[['gc','vlan <id>','Crée le VLAN (1-4094 ; 1002-1005 réservés) et entre dans son mode.'],
['vlan','name <nom>','Nom lisible (sans espace).'],
['gc','vlan 10,20,30','Crée plusieurs VLAN d\'un coup.']],
ex:`SW1(config)# vlan 10
SW1(config-vlan)# name COMPTA
SW1(config-vlan)# vlan 20
SW1(config-vlan)# name RH
SW1(config-vlan)# exit`,
v:['show vlan brief','show vlan id 10'],
pg:['Le VLAN est réellement créé à la sortie du mode (exit ou changement de mode) sur certains IOS.','Les VLAN sont stockés dans flash:vlan.dat (pas dans la startup-config, sauf en VTP transparent).','En VTP client, impossible de créer un VLAN.'],
no:'no vlan 10 (les ports qui y étaient deviennent inactifs : les réaffecter)',
see:['port-access','trunk','vtp','vlan-supprimer'],
pr:["base-switch"],
prw:{"base-switch": "Le switch doit avoir sa configuration de base (nom, accès protégés)."}});

F({id:'port-access', c:'vlan', d:'sw', t:'Affecter un port à un VLAN (mode access)',
k:'affecter port vlan access switchport mode access switchport access vlan assigner mettre un port dans un vlan poste pc',
b:'Rattacher un port (poste, imprimante…) à un seul VLAN.',
m:['if'],
s:[['if','switchport mode access','Force le port en accès (désactive la négociation trunk DTP).'],
['if','switchport access vlan <id>','VLAN du port (le crée s\'il n\'existe pas).']],
ex:`SW1(config)# interface range fastEthernet 0/1 - 10
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10`,
pr:['vlan-creer'],
v:['show vlan brief','show interfaces f0/1 switchport'],
pg:['Un port trunk n\'apparaît pas dans show vlan brief : c\'est normal.','Si le VLAN est supprimé, le port reste affecté à un VLAN inexistant et ne transmet plus.','Sans « switchport mode access », le port reste en dynamic auto et peut devenir trunk.'],
no:'no switchport access vlan (retour au VLAN 1)',
see:['voice-vlan','port-security','ports-inutilises']});

F({id:'voice-vlan', c:'vlan', d:'sw', t:'VLAN voix (téléphone IP)',
k:'voix voice vlan telephone ip voip qos cos poste telephonique',
b:'Sur un port qui relie un téléphone IP et un PC derrière lui : données dans un VLAN, voix dans un autre.',
m:['if'],
s:[['if','switchport mode access','Port d\'accès.'],
['if','switchport access vlan <data>','VLAN données (PC).'],
['if','switchport voice vlan <voix>','VLAN voix (annoncé au téléphone par CDP).'],
['if','mls qos trust cos','Faire confiance au marquage QoS du téléphone (selon modèle).']],
ex:`SW1(config)# interface fastEthernet 0/5
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# switchport voice vlan 150
SW1(config-if)# mls qos trust cos`,
pr:['vlan-creer'],
v:['show interfaces f0/5 switchport','show vlan brief'],
pg:['Le téléphone apprend le VLAN voix par CDP (ou LLDP-MED) : ne pas désactiver CDP sur ces ports.'],
no:'no switchport voice vlan',
see:['port-access','cdp']});

F({id:'vlan-supprimer', c:'vlan', d:'sw', t:'Supprimer un VLAN ou toute la base VLAN',
k:'supprimer vlan effacer delete vlan.dat retirer',
b:'Retirer un VLAN, ou effacer la base complète.',
m:['gc','pe'],
s:[['gc','no vlan <id>','Supprime un VLAN.'],
['pe','delete flash:vlan.dat','Supprime toute la base VLAN (après reload).']],
ex:`SW1(config)# interface range f0/1 - 10
SW1(config-if-range)# switchport access vlan 1
SW1(config-if-range)# exit
SW1(config)# no vlan 10`,
v:['show vlan brief'],
pg:['Réaffecter les ports AVANT de supprimer le VLAN, sinon ils deviennent inactifs.','Le VLAN 1 et les VLAN 1002-1005 ne se suppriment pas.'],
no:'vlan <id> pour le recréer',
see:['vlan-creer','effacer-config'],
pr:["port-access"],
prw:{"port-access": "Réaffecte les ports du VLAN AVANT de le supprimer, sinon ils deviennent inactifs."}});

F({id:'trunk', c:'trunk', d:'sw', t:'Configurer un trunk 802.1Q',
k:'trunk tronc 802.1q dot1q liaison inter switch transporter plusieurs vlan switchport mode trunk encapsulation uplink',
b:'Faire passer plusieurs VLAN sur un seul lien (switch–switch, switch–routeur, switch–serveur de virtualisation).',
m:['if'],
s:[['if','switchport trunk encapsulation dot1q','Seulement sur les switchs qui supportent aussi ISL (3560, 3650…). Inutile/absent sur 2960.'],
['if','switchport mode trunk','Force le port en trunk.'],
['if','switchport trunk native vlan <id>','VLAN non étiqueté (1 par défaut).'],
['if','switchport trunk allowed vlan <liste>','VLAN autorisés sur le trunk.'],
['if','switchport nonegotiate','Coupe DTP (bonne pratique).']],
ex:`SW1(config)# interface gigabitEthernet 0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# switchport nonegotiate`,
pr:['vlan-creer'],
v:['show interfaces trunk','show interfaces g0/1 switchport'],
pg:['« Command rejected: An interface whose trunk encapsulation is Auto… » : taper d\'abord switchport trunk encapsulation dot1q.','VLAN natif différent des deux côtés → message CDP « Native VLAN mismatch » et fuite de trafic entre VLAN.','Un VLAN doit exister sur chaque switch pour transiter sur le trunk (colonne « allowed and active »).'],
no:'no switchport mode trunk / no switchport trunk native vlan / switchport trunk allowed vlan all',
see:['trunk-allowed','dtp','roas','etherchannel-lacp']});

F({id:'trunk-allowed', c:'trunk', d:'sw', t:'VLAN autorisés et VLAN natif d\'un trunk',
k:'allowed vlan add remove except none native vlan natif elaguer pruning filtrer vlan trunk',
b:'Limiter les VLAN transportés sur un trunk et changer le VLAN natif.',
m:['if'],
s:[['if','switchport trunk allowed vlan 10,20','Remplace la liste.'],
['if','switchport trunk allowed vlan add 30','Ajoute à la liste.'],
['if','switchport trunk allowed vlan remove 20','Retire de la liste.'],
['if','switchport trunk allowed vlan except 50','Tous sauf 50.'],
['if','switchport trunk native vlan 99','VLAN natif (non étiqueté).']],
ex:`SW1(config)# interface g0/1
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# switchport trunk allowed vlan add 30`,
pr:['trunk'],
v:['show interfaces trunk'],
pg:['Oublier « add » écrase toute la liste : le trafic des autres VLAN est coupé.','Le VLAN natif doit être identique des deux côtés et, idéalement, un VLAN inutilisé.'],
no:'switchport trunk allowed vlan all / no switchport trunk native vlan',
see:['trunk','vlan-natif-securite']});

F({id:'vlan-natif-securite', c:'trunk', d:'sw', t:'Sécuriser le VLAN natif (VLAN hopping)',
k:'vlan hopping double tagging double etiquetage natif securite trunk vlan dot1q tag native',
b:'Se protéger du VLAN hopping : VLAN natif dédié inutilisé, DTP coupé, éventuellement étiquetage du natif.',
m:['gc','if'],
s:[['if','switchport trunk native vlan 999','VLAN natif inutilisé.'],
['if','switchport nonegotiate','Pas de trunk négocié par un attaquant.'],
['gc','vlan dot1q tag native','Étiquette aussi le VLAN natif (selon plateforme).']],
ex:`SW1(config)# vlan 999
SW1(config-vlan)# name NATIF_INUTILISE
SW1(config-vlan)# exit
SW1(config)# interface g0/1
SW1(config-if)# switchport trunk native vlan 999
SW1(config-if)# switchport nonegotiate`,
pr:['trunk'],
v:['show interfaces trunk','show interfaces g0/1 switchport'],
pg:['Modifier le natif d\'un seul côté : mismatch immédiat.'],
no:'no switchport trunk native vlan',
see:['dtp','ports-inutilises']});

F({id:'dtp', c:'trunk', d:'sw', t:'DTP : négociation automatique des trunks',
k:'dtp dynamic auto desirable negociation trunk nonegotiate dynamic trunking protocol',
b:'Comprendre et contrôler la négociation automatique access/trunk entre switchs Cisco.',
m:['if'],
s:[['if','switchport mode dynamic auto','Devient trunk seulement si l\'autre côté le demande (défaut sur 2960).'],
['if','switchport mode dynamic desirable','Demande activement le trunk.'],
['if','switchport nonegotiate','Ne pas envoyer de trames DTP (port en access ou trunk forcé).']],
p:[['Résultat','auto+auto = access ; auto+desirable = trunk ; desirable+desirable = trunk ; trunk+auto/desirable = trunk ; access+trunk = problème.']],
ex:`SW1(config)# interface g0/2
SW1(config-if)# switchport mode dynamic desirable`,
v:['show dtp interface g0/2','show interfaces g0/2 switchport  (Administrative / Operational Mode)'],
pg:['Deux ports en dynamic auto restent en access : le trunk ne monte jamais.','Bonne pratique : forcer access ou trunk et ajouter switchport nonegotiate.'],
no:'switchport mode access ou switchport mode trunk',
see:['trunk','vlan-natif-securite'],
pr:["trunk"],
prw:{"trunk": "DTP négocie un trunk : comprends d'abord ce qu'est un trunk et comment le forcer."}});

F({id:'vtp', c:'trunk', d:'sw', t:'VTP : propager les VLAN entre switchs',
k:'vtp vlan trunking protocol serveur client transparent domaine domain revision propager synchroniser vlan',
b:'Diffuser automatiquement la liste des VLAN d\'un switch serveur vers les switchs clients via les trunks.',
m:['gc'],
s:[['gc','vtp domain <nom>','Domaine VTP (sensible à la casse, identique partout).'],
['gc','vtp mode {server | client | transparent | off}','Rôle du switch.'],
['gc','vtp password <mdp>','Mot de passe identique sur tous les switchs.'],
['gc','vtp version {1 | 2 | 3}','Version (identique).'],
['gc','vtp pruning','Ne propage le trafic d\'un VLAN que là où il est utilisé.']],
ex:`SW1(config)# vtp domain TSSR
SW1(config)# vtp mode server
SW1(config)# vtp password Vtp!2026
SW1(config)# vtp version 2

SW2(config)# vtp domain TSSR
SW2(config)# vtp mode client
SW2(config)# vtp password Vtp!2026`,
pr:['trunk'],
v:['show vtp status','show vtp password','show vlan brief'],
pg:['VTP ne passe que par des trunks.','Un switch ajouté avec un numéro de révision plus élevé peut ÉCRASER les VLAN de tout le domaine. Avant de l\'insérer : passer en transparent puis revenir (remet la révision à 0).','En transparent, le switch garde ses VLAN localement et relaie les annonces (v2).'],
no:'vtp mode transparent (ou off) ; no vtp password',
see:['vlan-creer','trunk']});

F({id:'etherchannel-lacp', c:'etherchannel', d:'sw', t:'EtherChannel LACP (agrégation de liens)',
k:'etherchannel lacp agregation de liens port-channel channel-group active passive 802.3ad bonding teaming',
b:'Regrouper 2 à 8 liens physiques en un lien logique (débit cumulé, redondance, pas de blocage STP). LACP = standard IEEE.',
m:['ifr','if'],
s:[['ifr','interface range <ports>','Les ports membres (mêmes vitesse, duplex, mode, VLAN).'],
['ifr','channel-group <n> mode active','LACP actif (négocie). passive = attend.'],
['gc','interface port-channel <n>','Interface logique créée automatiquement.'],
['if','switchport mode trunk','Configurer le trunk sur le port-channel.']],
p:[['Combinaisons LACP','active+active ou active+passive = OK ; passive+passive = pas de canal.']],
ex:`SW1(config)# interface range g0/1 - 2
SW1(config-if-range)# shutdown
SW1(config-if-range)# channel-group 1 mode active
SW1(config-if-range)# no shutdown
SW1(config-if-range)# exit
SW1(config)# interface port-channel 1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk allowed vlan 10,20,99`,
pr:['trunk'],
v:['show etherchannel summary','show etherchannel port-channel','show interfaces port-channel 1','show lacp neighbor'],
pg:['Dans show etherchannel summary : (SU) = OK ; (P) membre actif ; (s)/(I)/(D) = membre suspendu, isolé ou down.','Tous les membres doivent avoir les mêmes paramètres (vitesse, duplex, mode, VLAN natif, allowed).','Éteindre les ports pendant la config évite qu\'STP ou err-disable ne s\'en mêlent.'],
no:'no channel-group (sur les ports) puis no interface port-channel 1',
see:['etherchannel-pagp','etherchannel-loadbalance','stp-mode']});

F({id:'etherchannel-pagp', c:'etherchannel', d:'sw', t:'EtherChannel PAgP ou statique (mode on)',
k:'pagp desirable auto etherchannel statique mode on cisco proprietaire channel-group',
b:'Agrégation avec le protocole Cisco PAgP, ou sans protocole (on).',
m:['ifr'],
s:[['ifr','channel-group <n> mode desirable','PAgP actif.'],
['ifr','channel-group <n> mode auto','PAgP passif.'],
['ifr','channel-group <n> mode on','Statique, sans négociation (les 2 côtés en on).']],
p:[['Combinaisons','desirable+desirable / desirable+auto = OK ; auto+auto = rien ; on+on = OK ; on + LACP/PAgP = non.']],
ex:`SW1(config)# interface range f0/23 - 24
SW1(config-if-range)# channel-group 2 mode desirable
SW1(config-if-range)# exit
SW1(config)# interface port-channel 2
SW1(config-if)# switchport mode trunk`,
v:['show etherchannel summary','show pagp neighbor'],
pg:['On ne mélange pas les protocoles : LACP d\'un côté, PAgP de l\'autre = pas de canal.','Mode on sans le même réglage en face = boucle possible.'],
no:'no channel-group',
see:['etherchannel-lacp'],
pr:["speed-duplex", "interface-range"],
prw:{"speed-duplex": "Les ports d'un même canal doivent avoir la même vitesse et le même duplex.", "interface-range": "On configure tous les ports membres d'un coup."}});

F({id:'etherchannel-loadbalance', c:'etherchannel', d:'sw', t:'Répartition de charge EtherChannel',
k:'load-balance repartition charge port-channel src-dst-ip src-mac hash',
b:'Choisir le critère de répartition du trafic entre les liens du canal.',
m:['gc'],
s:[['gc','port-channel load-balance <méthode>','src-mac, dst-mac, src-dst-mac, src-ip, dst-ip, src-dst-ip…']],
ex:`SW1(config)# port-channel load-balance src-dst-ip`,
pr:['etherchannel-lacp'],
v:['show etherchannel load-balance'],
pg:['Un seul flux n\'utilise qu\'un lien : on ne double pas le débit d\'un transfert unique.'],
no:'no port-channel load-balance',
see:['etherchannel-lacp']});

F({id:'stp-mode', c:'stp', d:'sw', t:'Mode Spanning Tree (PVST+, Rapid PVST+)',
k:'spanning tree stp rstp rapid pvst mode boucle convergence 802.1w mst',
b:'Choisir la version de Spanning Tree qui empêche les boucles de niveau 2 ; Rapid PVST+ converge en quelques secondes.',
m:['gc'],
s:[['gc','spanning-tree mode rapid-pvst','RSTP par VLAN (recommandé).'],
['gc','spanning-tree mode pvst','STP classique par VLAN (défaut).'],
['gc','spanning-tree mode mst','MSTP (instances regroupant des VLAN).']],
ex:`SW1(config)# spanning-tree mode rapid-pvst`,
v:['show spanning-tree','show spanning-tree summary','show spanning-tree vlan 10'],
pg:['Ne jamais désactiver STP (no spanning-tree vlan) sur un réseau avec redondance : tempête de broadcast garantie.','Rôles de ports : Root, Designated, Alternate/Backup (bloqué).'],
no:'spanning-tree mode pvst',
see:['stp-root','portfast','bpduguard','stp-cout'],
pr:["trunk"],
prw:{"trunk": "STP protège les liens redondants entre switchs, en général des trunks."}});

F({id:'stp-root', c:'stp', d:'sw', t:'Choisir le pont racine (root bridge)',
k:'root bridge pont racine priorite priority primary secondary election stp 4096 32768',
b:'Forcer quel switch devient racine STP pour chaque VLAN (normalement le cœur / distribution).',
m:['gc'],
s:[['gc','spanning-tree vlan <liste> root primary','Règle la priorité pour devenir racine (24576 ou moins).'],
['gc','spanning-tree vlan <liste> root secondary','Racine de secours (28672).'],
['gc','spanning-tree vlan <liste> priority <0-61440>','Valeur manuelle, multiple de 4096.']],
ex:`SW1(config)# spanning-tree vlan 10,20 root primary
SW2(config)# spanning-tree vlan 10,20 root secondary
SW3(config)# spanning-tree vlan 30 priority 4096`,
pr:['stp-mode'],
v:['show spanning-tree vlan 10  (« This bridge is the root »)','show spanning-tree root'],
pg:['La priorité affichée = priorité + n° de VLAN (sys-id-ext) : 32768 + 10 = 32778.','À priorité égale, la plus petite adresse MAC gagne (souvent le plus vieux switch).','Si la racine est sur la même machine que la passerelle HSRP active, le trafic est optimal.'],
no:'no spanning-tree vlan 10 priority / no spanning-tree vlan 10 root',
see:['stp-cout','root-guard']});

F({id:'stp-cout', c:'stp', d:'sw', t:'Coût et priorité de port STP',
k:'cout cost port-priority priorite port stp chemin choisir lien bloque',
b:'Influencer quel lien est bloqué ou choisi vers la racine.',
m:['if'],
s:[['if','spanning-tree vlan <id> cost <valeur>','Coût du port (plus bas = préféré).'],
['if','spanning-tree vlan <id> port-priority <0-240>','Priorité du port, multiple de 16 (128 par défaut).'],
['gc','spanning-tree pathcost method long','Coûts 32 bits pour les liens rapides.']],
ex:`SW2(config)# interface g0/2
SW2(config-if)# spanning-tree vlan 10 cost 4`,
pr:['stp-root'],
v:['show spanning-tree interface g0/2 detail','show spanning-tree vlan 10'],
pg:['Coûts courts par défaut : 10 Mb = 100, 100 Mb = 19, 1 Gb = 4, 10 Gb = 2.'],
no:'no spanning-tree vlan 10 cost',
see:['stp-root']});

F({id:'portfast', c:'stp', d:'sw', t:'PortFast (ports vers les postes)',
k:'portfast port fast edge acces rapide dhcp timeout listening learning 30 secondes',
b:'Passer immédiatement un port d\'accès en forwarding (sans 30 s d\'attente STP) : utile pour DHCP et PXE.',
m:['if','gc'],
s:[['if','spanning-tree portfast','Sur un port d\'accès vers un poste.'],
['gc','spanning-tree portfast default','Tous les ports access du switch (IOS récents : spanning-tree portfast edge default).'],
['if','spanning-tree portfast trunk','Trunk vers un serveur / hyperviseur.']],
ex:`SW1(config)# interface range f0/1 - 20
SW1(config-if-range)# spanning-tree portfast
SW1(config-if-range)# spanning-tree bpduguard enable`,
pr:['port-access'],
v:['show spanning-tree interface f0/1 portfast','show running-config interface f0/1'],
pg:['Jamais de PortFast vers un switch ou un hub : risque de boucle. Toujours l\'associer à BPDU Guard.'],
no:'no spanning-tree portfast',
see:['bpduguard','stp-mode']});

F({id:'bpduguard', c:'stp', d:'sw', t:'BPDU Guard',
k:'bpdu guard bpduguard protection switch pirate err-disable boucle securite stp',
b:'Désactiver (err-disabled) un port PortFast qui reçoit un BPDU, c\'est-à-dire si quelqu\'un y branche un switch.',
m:['if','gc'],
s:[['if','spanning-tree bpduguard enable','Sur le port.'],
['gc','spanning-tree portfast bpduguard default','Sur tous les ports PortFast (edge).']],
ex:`SW1(config)# spanning-tree portfast bpduguard default
SW1(config)# interface f0/5
SW1(config-if)# spanning-tree bpduguard enable`,
pr:['portfast'],
v:['show spanning-tree summary  (BPDU Guard Default)','show interfaces status err-disabled'],
pg:['Un port coupé par BPDU Guard reste err-disabled : shutdown puis no shutdown (ou errdisable recovery).'],
no:'spanning-tree bpduguard disable',
see:['err-disabled','root-guard']});

F({id:'root-guard', c:'stp', d:'sw', t:'Root Guard, Loop Guard, BPDU Filter',
k:'root guard loop guard bpdufilter protection racine stp inconsistent',
b:'Empêcher un switch en aval de devenir racine (Root Guard) ou un port bloqué de passer en forwarding par perte de BPDU (Loop Guard).',
m:['if','gc'],
s:[['if','spanning-tree guard root','Port vers l\'aval : refuse un BPDU supérieur (root-inconsistent).'],
['if','spanning-tree guard loop','Sur ports bloqués/racine : loop-inconsistent si les BPDU cessent.'],
['gc','spanning-tree loopguard default','Loop Guard partout.'],
['if','spanning-tree bpdufilter enable','N\'envoie ni ne traite les BPDU (dangereux).']],
ex:`SW1(config)# interface g0/3
SW1(config-if)# spanning-tree guard root`,
pr:['stp-root'],
v:['show spanning-tree inconsistentports'],
pg:['Root Guard se lève tout seul quand les BPDU supérieurs cessent (pas d\'err-disable).','BPDU Filter désactive en pratique STP sur le port.'],
no:'no spanning-tree guard',
see:['bpduguard']});

F({id:'port-security', c:'securite-ports', d:'sw', t:'Port-security (limiter les adresses MAC)',
k:'port security securite port mac adresse sticky maximum violation shutdown restrict protect limiter',
b:'Limiter le nombre d\'adresses MAC sur un port d\'accès et réagir en cas de violation.',
m:['if'],
s:[['if','switchport mode access','Obligatoire : refusé sur un port en dynamic.'],
['if','switchport port-security','Active la fonction (sans elle, les autres lignes ne font rien).'],
['if','switchport port-security maximum <n>','Nombre de MAC autorisées (1 par défaut).'],
['if','switchport port-security mac-address sticky','Apprend les MAC et les écrit dans la running-config.'],
['if','switchport port-security mac-address <mac>','MAC statique (format xxxx.xxxx.xxxx).'],
['if','switchport port-security violation {shutdown | restrict | protect}','shutdown (défaut) = err-disabled ; restrict = jette + log + compteur ; protect = jette en silence.'],
['if','switchport port-security aging time <min>','Durée de vie des MAC apprises.']],
ex:`SW1(config)# interface fastEthernet 0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 2
SW1(config-if)# switchport port-security mac-address sticky
SW1(config-if)# switchport port-security violation restrict`,
pr:['port-access'],
v:['show port-security','show port-security interface f0/1','show port-security address'],
pg:['Oublier « switchport port-security » seul : rien n\'est actif.','Les MAC sticky ne survivent au reload que si on sauvegarde la config.','Après violation en shutdown : shutdown / no shutdown pour réactiver le port.'],
no:'no switchport port-security (et clear port-security sticky interface f0/1)',
see:['err-disabled','dhcp-snooping','ports-inutilises']});

F({id:'err-disabled', c:'securite-ports', d:'sw', t:'Port err-disabled : diagnostiquer et réactiver',
k:'err-disabled errdisable recovery port bloque desactive rearmer reactiver violation psecure bpduguard',
b:'Remettre en service un port désactivé automatiquement (port-security, BPDU Guard, EtherChannel…).',
m:['if','gc'],
s:[['pe','show interfaces status err-disabled','Liste les ports bloqués et la raison.'],
['if','shutdown puis no shutdown','Réactivation manuelle (après avoir supprimé la cause).'],
['gc','errdisable recovery cause <cause>','Réactivation automatique (psecure-violation, bpduguard…).'],
['gc','errdisable recovery interval <s>','Délai avant réactivation (300 s par défaut).']],
ex:`SW1# show interfaces status err-disabled
Port   Name  Status        Reason
Fa0/1        err-disabled  psecure-violation
SW1# configure terminal
SW1(config)# interface f0/1
SW1(config-if)# shutdown
SW1(config-if)# no shutdown`,
v:['show errdisable recovery','show interfaces status'],
pg:['Si la cause est toujours là (même PC pirate), le port retombe aussitôt.'],
no:'no errdisable recovery cause <cause>',
see:['port-security','bpduguard'],
pr:["etat-interfaces", "port-security"],
prw:{"etat-interfaces": "Repère d'abord le port en err-disabled (show interfaces status).", "port-security": "Cause la plus fréquente : une violation de port-security ; sache la reconnaître."}});

F({id:'ports-inutilises', c:'securite-ports', d:'sw', t:'Sécuriser les ports inutilisés',
k:'ports inutilises non utilises eteindre shutdown vlan parking blackhole securiser switch',
b:'Éteindre les ports libres et les mettre dans un VLAN « poubelle » pour qu\'un branchement sauvage ne donne aucun accès.',
m:['ifr'],
s:[['ifr','switchport mode access','Pas de trunk possible.'],
['ifr','switchport access vlan <vlan-parking>','VLAN inutilisé.'],
['ifr','shutdown','Port éteint.']],
ex:`SW1(config)# vlan 666
SW1(config-vlan)# name PARKING
SW1(config-vlan)# exit
SW1(config)# interface range f0/13 - 24
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 666
SW1(config-if-range)# shutdown`,
v:['show interfaces status','show vlan brief'],
pg:['Ne pas utiliser le VLAN 1 comme parking : c\'est le VLAN par défaut de tout.'],
no:'no shutdown + switchport access vlan <bon vlan>',
see:['port-security','vlan-natif-securite'],
pr:["vlan-creer", "interface-range"],
prw:{"vlan-creer": "Crée d'abord le VLAN « parking » où ranger les ports libres (pas le VLAN 1).", "interface-range": "Pour traiter tous les ports libres d'un coup."}});

F({id:'dhcp-snooping', c:'securite-ports', d:'sw', t:'DHCP Snooping (contre les faux serveurs DHCP)',
k:'dhcp snooping rogue faux serveur dhcp trust confiance binding starvation limit rate option 82',
b:'N\'accepter les réponses DHCP que sur les ports de confiance (vers le vrai serveur) et construire la table de baux utilisée par DAI.',
m:['gc','if'],
s:[['gc','ip dhcp snooping','Active la fonction globalement.'],
['gc','ip dhcp snooping vlan <liste>','VLAN surveillés.'],
['if','ip dhcp snooping trust','Port vers le serveur DHCP ou l\'uplink (les autres sont untrusted).'],
['if','ip dhcp snooping limit rate <pps>','Limite les requêtes par seconde (contre la famine DHCP).'],
['gc','no ip dhcp snooping information option','Ne pas insérer l\'option 82 (souvent nécessaire avec un serveur non Cisco ou un relais).']],
ex:`SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10,20
SW1(config)# no ip dhcp snooping information option
SW1(config)# interface g0/1
SW1(config-if)# ip dhcp snooping trust
SW1(config-if)# exit
SW1(config)# interface range f0/1 - 24
SW1(config-if-range)# ip dhcp snooping limit rate 6`,
v:['show ip dhcp snooping','show ip dhcp snooping binding'],
pg:['Oublier le trust sur l\'uplink : plus aucun client n\'obtient d\'adresse.','Option 82 ajoutée par le switch : certains serveurs refusent les requêtes (clients sans IP).'],
no:'no ip dhcp snooping',
see:['dai','dhcp-serveur','port-security'],
pr:["dhcp-serveur"],
prw:{"dhcp-serveur": "Sache où est le vrai serveur DHCP : son port (ou l'uplink) sera le seul de confiance."}});

F({id:'dai', c:'securite-ports', d:'sw', t:'Dynamic ARP Inspection (DAI)',
k:'dai arp inspection spoofing usurpation arp poisoning empoisonnement man in the middle',
b:'Rejeter les réponses ARP falsifiées en les comparant à la table DHCP Snooping.',
m:['gc','if'],
s:[['gc','ip arp inspection vlan <liste>','Active DAI sur les VLAN.'],
['if','ip arp inspection trust','Ports de confiance (uplinks).'],
['gc','ip arp inspection validate src-mac dst-mac ip','Contrôles supplémentaires.']],
ex:`SW1(config)# ip arp inspection vlan 10,20
SW1(config)# ip arp inspection validate src-mac dst-mac ip
SW1(config)# interface g0/1
SW1(config-if)# ip arp inspection trust`,
pr:['dhcp-snooping'],
v:['show ip arp inspection','show ip arp inspection vlan 10'],
pg:['Les hôtes à IP fixe n\'ont pas d\'entrée DHCP Snooping : leurs ARP sont rejetés (prévoir une ARP ACL).','Sans DHCP Snooping actif, DAI bloque tout le monde.'],
no:'no ip arp inspection vlan <liste>',
see:['dhcp-snooping']});

F({id:'span', c:'securite-ports', d:'sw', t:'Port mirroring (SPAN) pour Wireshark',
k:'span miroir mirroring monitor session capture wireshark analyser trafic sonde ids',
b:'Copier le trafic d\'un ou plusieurs ports vers un port où est branché un analyseur.',
m:['gc'],
s:[['gc','monitor session <n> source interface <int> [rx | tx | both]','Port(s) observé(s).'],
['gc','monitor session <n> source vlan <id>','Ou tout un VLAN.'],
['gc','monitor session <n> destination interface <int>','Port vers le PC Wireshark.']],
ex:`SW1(config)# monitor session 1 source interface f0/1 both
SW1(config)# monitor session 1 destination interface f0/24`,
v:['show monitor session 1'],
pg:['Le port de destination ne sert plus au trafic normal pendant la session.'],
no:'no monitor session 1',
see:['show-essentiels'],
pr:["modes-cli"],
prw:{"modes-cli": "monitor session se tape en configuration globale."}});

F({id:'roas', c:'intervlan', d:'r', t:'Routage inter-VLAN « router-on-a-stick »',
k:'router on a stick routeur sur un baton inter vlan sous-interface subinterface encapsulation dot1q 802.1q routage entre vlan',
b:'Router entre VLAN avec un seul lien trunk entre le switch et le routeur, via une sous-interface par VLAN.',
m:['if','sif'],
s:[['if','interface g0/0 + no shutdown','Activer l\'interface physique (sans IP).'],
['gc','interface g0/0.<vlan>','Sous-interface (numéro = VLAN par convention).'],
['sif','encapsulation dot1Q <vlan>','VLAN traité par la sous-interface (AVANT l\'IP).'],
['sif','encapsulation dot1Q <vlan> native','Pour le VLAN natif.'],
['sif','ip address <ip> <masque>','Passerelle des postes du VLAN.']],
ex:`R1(config)# interface g0/0
R1(config-if)# no shutdown
R1(config-if)# interface g0/0.10
R1(config-subif)# description VLAN 10 COMPTA
R1(config-subif)# encapsulation dot1Q 10
R1(config-subif)# ip address 192.168.10.254 255.255.255.0
R1(config-subif)# interface g0/0.20
R1(config-subif)# encapsulation dot1Q 20
R1(config-subif)# ip address 192.168.20.254 255.255.255.0
R1(config-subif)# interface g0/0.99
R1(config-subif)# encapsulation dot1Q 99 native
R1(config-subif)# ip address 192.168.99.254 255.255.255.0

SW1(config)# interface g0/1
SW1(config-if)# switchport mode trunk`,
pr:['trunk','vlan-creer'],
v:['show ip interface brief','show interfaces g0/0.10','show vlans  (sur le routeur)','show ip route connected'],
pg:['« % Configuring IP routing on a LAN subinterface is only allowed if… » : faire encapsulation dot1Q avant ip address.','Le port du switch vers le routeur doit être en trunk.','Oublier no shutdown sur l\'interface physique : toutes les sous-interfaces restent down.','Les postes doivent avoir pour passerelle l\'IP de la sous-interface de leur VLAN.'],
no:'no interface g0/0.10',
see:['svi-l3','dhcp-relais','trunk']});

F({id:'svi-l3', c:'intervlan', d:'sw', t:'Routage inter-VLAN sur switch de niveau 3 (SVI + ip routing)',
k:'switch niveau 3 l3 multilayer ip routing svi interface vlan routage inter vlan 3560 3650 port route no switchport',
b:'Faire router les VLAN directement par un switch multicouche : une SVI par VLAN sert de passerelle.',
m:['gc','if'],
s:[['gc','ip routing','Active le routage IPv4 (désactivé par défaut).'],
['gc','interface vlan <id>','SVI = passerelle du VLAN.'],
['if','ip address <ip> <masque>','Adresse de passerelle.'],
['if','no switchport','Sur un port physique : le transforme en port routé (vers un routeur, un FAI).'],
['gc','ip route 0.0.0.0 0.0.0.0 <next-hop>','Route par défaut vers le routeur de sortie.']],
ex:`DSW1(config)# ip routing
DSW1(config)# interface vlan 10
DSW1(config-if)# ip address 192.168.10.254 255.255.255.0
DSW1(config-if)# no shutdown
DSW1(config-if)# interface vlan 20
DSW1(config-if)# ip address 192.168.20.254 255.255.255.0
DSW1(config-if)# no shutdown
DSW1(config-if)# interface g1/0/24
DSW1(config-if)# no switchport
DSW1(config-if)# ip address 10.0.0.1 255.255.255.252
DSW1(config-if)# exit
DSW1(config)# ip route 0.0.0.0 0.0.0.0 10.0.0.2`,
pr:['vlan-creer','svi-gestion'],
v:['show ip route','show ip interface brief','show interfaces vlan 10'],
pg:['Oublier ip routing : les SVI ont des IP mais rien n\'est routé.','Une SVI n\'est up que si le VLAN existe et qu\'un port actif y appartient.','Sur un 2960 (L2), ip routing n\'existe pas (ou nécessite sdm prefer lanbase-routing + reload).'],
no:'no ip routing / no interface vlan 10 / switchport',
see:['roas','route-statique','hsrp']});

