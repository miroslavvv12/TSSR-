/* Fiches 1/4 : modes, base, sécurisation, sauvegarde, interfaces */

F({id:'modes-cli', c:'modes', d:'both', t:'Les modes CLI et comment passer de l\'un à l\'autre',
k:'mode utilisateur privilegie configuration globale prompt invite enable exit end ctrl+z naviguer niveau',
b:'Comprendre dans quel mode on est (d\'après l\'invite) et comment monter ou descendre entre les modes de l\'IOS.',
m:['ue','pe','gc','if'],
s:[['ue','enable','Passe du mode utilisateur (>) au mode privilégié (#).'],
['pe','disable','Redescend au mode utilisateur.'],
['pe','configure terminal','Entre en configuration globale. Abrégé : conf t.'],
['gc','interface <type><numéro>','Entre dans un sous-mode (ici interface). Idem : line, vlan, router…'],
['if','exit','Remonte d\'un seul niveau.'],
['if','end','Revient directement au mode privilégié (équivaut à Ctrl+Z).'],
['gc','do <commande exec>','Lance une commande du mode privilégié sans quitter la config (ex. do show ip int brief).']],
ex:`Switch> enable
Switch# configure terminal
Switch(config)# interface fastEthernet 0/1
Switch(config-if)# exit
Switch(config)# end
Switch# disable
Switch>`,
v:['show privilege'],
pg:['Une commande refusée avec « % Invalid input detected » vient souvent du mauvais mode : regarder l\'invite.','« exit » en mode privilégié ferme la session (déconnexion), il ne redescend pas en mode utilisateur.','Les commandes show ne marchent pas en mode config sans le préfixe do.'],
no:'Pas de forme no : on change de mode avec exit, end ou disable.',
see:['aide-cli','base-switch']});

F({id:'aide-cli', c:'modes', d:'both', t:'Aide, raccourcis et confort de la CLI',
k:'point interrogation ? tab tabulation completion historique fleche raccourci abreviation ctrl+shift+6 annuler interrompre terminal length history',
b:'Gagner du temps et éviter les blocages : aide contextuelle, complétion, historique, interruption d\'une commande.',
m:['pe','gc','line'],
s:[['pe','?','Liste les commandes disponibles dans le mode courant.'],
['pe','sh?','Liste les commandes commençant par « sh ».'],
['pe','show ?','Liste les arguments possibles après « show ».'],
['pe','<début de mot> + Tab','Complète le mot-clé (ex. conf + Tab → configure).'],
['pe','Ctrl+Shift+6','Interrompt un ping, un traceroute ou une résolution DNS en cours.'],
['pe','terminal length 0','Affiche tout sans pause « --More-- » (pour la session).'],
['pe','terminal history size <0-256>','Taille de l\'historique (flèche haut / Ctrl+P).'],
['line','logging synchronous','Les messages console ne coupent plus la ligne en cours de frappe.']],
ex:`R1# show ip ?
R1# conf t
R1(config)# line console 0
R1(config-line)# logging synchronous
R1(config-line)# exec-timeout 10 0`,
v:['show history','show terminal'],
pg:['Les abréviations doivent être non ambiguës : « s » ne suffit pas (show, setup…), « sh » oui.','Une faute de frappe en mode privilégié est prise pour un nom d\'hôte : le routeur cherche un DNS et bloque ~30 s. Voir no ip domain-lookup.'],
no:'no logging synchronous / terminal no length',
see:['no-domain-lookup','filtrer-show','modes-cli'],
pr:["modes-cli"],
prw:{"modes-cli": "L'aide « ? » ne propose que les commandes du mode où tu es : sache d'abord lire l'invite."}});

F({id:'base-switch', c:'base', d:'sw', t:'Configuration de base d\'un commutateur (procédure complète)',
k:'configurer un switch commutateur initial premier demarrage base checklist procedure 2960 nouveau',
b:'Séquence type à appliquer sur un switch neuf : nom, sécurisation des accès, adresse de gestion, passerelle, sauvegarde.',
m:['gc','line','if'],
s:[['pe','configure terminal','Entrer en configuration globale.'],
['gc','hostname <nom>','Nommer le switch.'],
['gc','no ip domain-lookup','Pas de résolution DNS sur les fautes de frappe.'],
['gc','enable secret <mdp>','Protéger le mode privilégié (haché).'],
['gc','service password-encryption','Chiffrer les mots de passe en clair de la config.'],
['gc','banner motd #<texte>#','Message d\'avertissement légal.'],
['line','line console 0 / password / login','Protéger la console.'],
['line','line vty 0 15 / password / login','Protéger les accès distants.'],
['if','interface vlan 1 / ip address / no shutdown','Adresse IP de gestion (SVI).'],
['gc','ip default-gateway <ip>','Passerelle pour joindre le switch depuis un autre réseau.'],
['pe','copy running-config startup-config','Sauvegarder.']],
ex:`Switch> enable
Switch# configure terminal
Switch(config)# hostname SW1
SW1(config)# no ip domain-lookup
SW1(config)# enable secret Cl4ss3!
SW1(config)# service password-encryption
SW1(config)# banner motd #Acces reserve au personnel autorise#
SW1(config)# line console 0
SW1(config-line)# password Cons0le!
SW1(config-line)# login
SW1(config-line)# logging synchronous
SW1(config-line)# exec-timeout 5 0
SW1(config-line)# line vty 0 15
SW1(config-line)# password Vty!2026
SW1(config-line)# login
SW1(config-line)# exit
SW1(config)# interface vlan 1
SW1(config-if)# ip address 192.168.1.2 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# ip default-gateway 192.168.1.254
SW1(config)# end
SW1# copy running-config startup-config`,
pr:['modes-cli'],
v:['show running-config','show ip interface brief','show interfaces vlan 1'],
pg:['En production, gérer le switch dans un VLAN dédié plutôt que le VLAN 1 (voir VLAN de gestion).','Sans « login » sous la ligne, le mot de passe n\'est pas demandé.','Ne pas oublier la sauvegarde : un reload efface tout ce qui n\'est pas dans la startup-config.','Pour un accès distant propre, préférer SSH à Telnet.'],
no:'Chaque commande s\'annule avec no devant (no hostname, no enable secret…). Tout effacer : erase startup-config + reload.',
see:['svi-gestion','ssh','securiser-acces','copy-run-start']});

F({id:'base-routeur', c:'base', d:'r', t:'Configuration de base d\'un routeur (procédure complète)',
k:'configurer un routeur initial premier demarrage base checklist procedure isr 1941 4321',
b:'Séquence type sur un routeur : nom, sécurisation, adresses des interfaces, activation, sauvegarde.',
m:['gc','line','if'],
s:[['gc','hostname <nom>','Nommer le routeur.'],
['gc','enable secret <mdp>','Protéger le mode privilégié.'],
['line','line console 0 / line vty 0 4','Protéger console et accès distants.'],
['if','interface <int> / ip address <ip> <masque>','Adresser chaque interface.'],
['if','no shutdown','Les interfaces de routeur sont éteintes par défaut.'],
['pe','copy running-config startup-config','Sauvegarder.']],
ex:`Router(config)# hostname R1
R1(config)# no ip domain-lookup
R1(config)# enable secret Cl4ss3!
R1(config)# service password-encryption
R1(config)# banner motd #Acces reserve#
R1(config)# line console 0
R1(config-line)# password Cons0le!
R1(config-line)# login
R1(config-line)# line vty 0 4
R1(config-line)# password Vty!2026
R1(config-line)# login
R1(config-line)# exit
R1(config)# interface gigabitEthernet 0/0
R1(config-if)# description LAN utilisateurs
R1(config-if)# ip address 192.168.1.254 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# end
R1# copy running-config startup-config`,
pr:['modes-cli'],
v:['show ip interface brief','show running-config','show ip route'],
pg:['Oublier « no shutdown » : l\'interface reste administratively down.','Selon le modèle, il y a 5 (0 4) ou 16 (0 15) lignes VTY : « line vty 0 ? » le dit.'],
no:'no + commande, ou erase startup-config + reload pour repartir à zéro.',
see:['ip-interface-routeur','route-statique','ssh']});

F({id:'hostname', c:'base', d:'both', t:'Nommer l\'équipement (hostname)',
k:'nom nom d\'hote renommer appareil nommer identifier',
b:'Donner un nom à l\'équipement ; il apparaît dans l\'invite et sert à générer les clés SSH.',
m:['gc'],
s:[['gc','hostname <nom>','Nom sans espace, commence par une lettre, 63 caractères max.']],
ex:`Switch(config)# hostname SW-COMPTA
SW-COMPTA(config)#`,
pr:['modes-cli'],
v:['show running-config | include hostname'],
pg:['Pas d\'espace dans le nom (utiliser - ou _).','Les clés RSA (SSH) exigent un hostname différent du nom par défaut.'],
no:'no hostname (revient à Switch / Router)',
see:['base-switch','ssh']});

F({id:'enable-secret', c:'base', d:'both', t:'Mot de passe du mode privilégié (enable secret)',
k:'mot de passe enable secret password privilegie proteger mdp hash md5 scrypt type 5 8 9',
b:'Exiger un mot de passe pour passer en mode privilégié (#). « secret » le stocke haché.',
m:['gc'],
s:[['gc','enable secret <mdp>','Mot de passe haché (type 5 MD5, ou 8/9 selon l\'IOS). À utiliser.'],
['gc','enable algorithm-type scrypt secret <mdp>','Hachage fort type 9 (IOS récents).'],
['gc','enable password <mdp>','Ancienne méthode, stockée en clair. À éviter.']],
ex:`SW1(config)# enable secret Cl4ss3!
SW1(config)# end
SW1# disable
SW1> enable
Password:`,
pr:['modes-cli'],
v:['show running-config | include enable'],
pg:['Si enable secret et enable password existent tous les deux, seul enable secret est utilisé.','Sans mot de passe enable, l\'accès Telnet/SSH au mode privilégié est refusé (« % No password set »).'],
no:'no enable secret',
see:['service-password-encryption','console-password','securiser-acces']});

F({id:'console-password', c:'base', d:'both', t:'Protéger le port console (line console 0)',
k:'console mot de passe line con login exec-timeout logging synchronous cable bleu rj45 usb',
b:'Demander un mot de passe à quiconque se branche sur le port console, et déconnecter après inactivité.',
m:['line'],
s:[['gc','line console 0','Entre dans la configuration de la ligne console.'],
['line','password <mdp>','Définit le mot de passe de la ligne.'],
['line','login','Active la demande du mot de passe (ou login local pour les comptes utilisateurs).'],
['line','exec-timeout <min> <sec>','Déconnexion après inactivité (0 0 = jamais : à éviter).'],
['line','logging synchronous','Les messages ne coupent pas la saisie.']],
ex:`SW1(config)# line console 0
SW1(config-line)# password Cons0le!
SW1(config-line)# login
SW1(config-line)# exec-timeout 5 0
SW1(config-line)# logging synchronous`,
pr:['modes-cli'],
v:['show running-config | section line con'],
pg:['« password » sans « login » ne protège rien.','« login local » ignore le mot de passe de ligne et utilise les comptes username.'],
no:'no password / no login',
see:['vty-telnet','utilisateur-local','service-password-encryption']});

F({id:'vty-telnet', c:'base', d:'both', t:'Accès distant Telnet (lignes VTY)',
k:'telnet vty acces distant a distance mot de passe line vty 0 15 0 4 transport input',
b:'Autoriser l\'administration à distance via Telnet avec un mot de passe (Telnet circule en clair : préférer SSH).',
m:['line'],
s:[['gc','line vty 0 15','Les 16 lignes virtuelles (0 4 sur beaucoup de routeurs).'],
['line','password <mdp>','Mot de passe de connexion.'],
['line','login','Demande le mot de passe.'],
['line','transport input telnet','Protocoles acceptés : telnet, ssh, all, none.']],
ex:`SW1(config)# line vty 0 15
SW1(config-line)# password Vty!2026
SW1(config-line)# login
SW1(config-line)# transport input telnet
SW1(config-line)# exec-timeout 5 0`,
pr:['svi-gestion','enable-secret'],
v:['show running-config | section line vty','show users','telnet 192.168.1.2  (depuis un autre équipement)'],
pg:['Sans mot de passe sur les VTY, la connexion est refusée (« Password required, but none set »).','Sans enable secret, on ne peut pas passer en mode privilégié à distance.','Un switch a besoin d\'une IP de gestion (SVI) et d\'une passerelle pour être joint.'],
no:'no password / no login / transport input none',
see:['ssh','acl-vty']});

F({id:'service-password-encryption', c:'base', d:'both', t:'Chiffrer les mots de passe (service password-encryption)',
k:'chiffrer crypter mots de passe clair type 7 service password encryption masquer',
b:'Rendre illisibles (type 7) les mots de passe stockés en clair dans la configuration (console, VTY, enable password, username password).',
m:['gc'],
s:[['gc','service password-encryption','Chiffre tous les mots de passe en clair, actuels et futurs.']],
ex:`SW1(config)# service password-encryption
SW1(config)# do show running-config | section line
 password 7 0822455D0A16`,
pr:['console-password'],
v:['show running-config | include password'],
pg:['Le type 7 est réversible en quelques secondes : c\'est un masque visuel, pas une vraie sécurité.','« no service password-encryption » ne remet pas les mots de passe en clair : il arrête seulement de chiffrer les nouveaux.'],
no:'no service password-encryption',
see:['enable-secret','utilisateur-local','securiser-acces']});

F({id:'banner', c:'base', d:'both', t:'Bannière d\'avertissement (banner motd)',
k:'banniere message accueil avertissement legal motd login exec texte',
b:'Afficher un message avant la connexion (avertissement juridique : accès réservé).',
m:['gc'],
s:[['gc','banner motd <délimiteur><texte><délimiteur>','Message of the day, affiché à toute connexion.'],
['gc','banner login #<texte>#','Affiché juste avant l\'invite de login.'],
['gc','banner exec #<texte>#','Affiché après une connexion réussie.']],
p:[['<délimiteur>','Caractère absent du texte (# ou $). Le texte peut tenir sur plusieurs lignes.']],
ex:`SW1(config)# banner motd #
Acces reserve au personnel autorise.
Toute connexion est journalisee.
#`,
v:['show banner motd','show running-config | begin banner'],
pg:['Si le délimiteur apparaît dans le texte, la bannière est coupée.','Éviter « Bienvenue » : juridiquement, cela peut passer pour une invitation.'],
no:'no banner motd',
see:['base-switch'],
pr:["modes-cli"],
prw:{"modes-cli": "banner motd se tape en configuration globale (invite (config)#)."}});

F({id:'no-domain-lookup', c:'base', d:'both', t:'Désactiver la résolution DNS (no ip domain-lookup)',
k:'dns resolution translating blocage faute frappe domain lookup attente',
b:'Éviter que l\'IOS cherche un serveur DNS à chaque faute de frappe (blocage « Translating… »).',
m:['gc'],
s:[['gc','no ip domain-lookup','Désactive la résolution de noms (IOS récents : no ip domain lookup).']],
ex:`R1(config)# no ip domain-lookup`,
v:['show running-config | include domain'],
pg:['Si on veut utiliser des noms (ping serveur.lan), garder la résolution et définir ip name-server.'],
no:'ip domain-lookup',
see:['aide-cli','base-switch'],
pr:["modes-cli"],
prw:{"modes-cli": "Se tape en configuration globale (invite (config)#)."}});

F({id:'utilisateur-local', c:'securite-acces', d:'both', t:'Comptes utilisateurs locaux (username)',
k:'utilisateur compte user username login local privilege secret identifiant',
b:'Créer des comptes nom + mot de passe stockés sur l\'équipement, utilisés par login local, SSH ou AAA.',
m:['gc','line'],
s:[['gc','username <nom> privilege <0-15> secret <mdp>','Compte avec mot de passe haché. privilege 15 = arrive directement en #.'],
['gc','username <nom> algorithm-type scrypt secret <mdp>','Hachage fort (type 9) sur IOS récents.'],
['line','login local','La ligne demande nom + mot de passe des comptes locaux.']],
ex:`R1(config)# username admin privilege 15 secret Adm1n!2026
R1(config)# username stagiaire secret Stag!2026
R1(config)# line console 0
R1(config-line)# login local`,
v:['show running-config | include username','show users'],
pg:['« username x password y » stocke en clair (type 0/7) : utiliser secret.','Après « login local », le mot de passe de ligne n\'est plus utilisé.','Avec aaa new-model, c\'est AAA qui décide (login local n\'est plus pris en compte).'],
no:'no username <nom>',
see:['ssh','aaa-local','console-password'],
pr:["modes-cli", "vty-telnet"],
prw:{"modes-cli": "username se tape en configuration globale, login local sur les lignes (config-line).", "vty-telnet": "Après login local, le mot de passe de ligne n'est plus utilisé : sache d'abord configurer les lignes."}});

F({id:'ssh', c:'securite-acces', d:'both', t:'Configurer SSH (accès distant sécurisé)',
k:'ssh acces distant securise chiffre crypto key generate rsa domain-name vty transport input ssh version 2 putty',
b:'Remplacer Telnet par SSH : connexion chiffrée avec compte utilisateur.',
m:['gc','line'],
s:[['gc','hostname <nom>','Obligatoire (pas le nom par défaut).'],
['gc','ip domain-name <domaine>','Obligatoire pour générer les clés.'],
['gc','crypto key generate rsa general-keys modulus 2048','Génère la paire de clés (≥ 768 bits pour SSHv2 ; 2048 conseillé).'],
['gc','username <nom> privilege 15 secret <mdp>','Compte de connexion.'],
['gc','ip ssh version 2','Forcer SSHv2.'],
['line','line vty 0 15','Lignes d\'accès distant.'],
['line','transport input ssh','Refuser Telnet.'],
['line','login local','Authentifier avec les comptes locaux.']],
ex:`SW1(config)# hostname SW1
SW1(config)# ip domain-name tssr.lan
SW1(config)# crypto key generate rsa general-keys modulus 2048
SW1(config)# username admin privilege 15 secret Adm1n!2026
SW1(config)# ip ssh version 2
SW1(config)# ip ssh time-out 60
SW1(config)# ip ssh authentication-retries 3
SW1(config)# line vty 0 15
SW1(config-line)# transport input ssh
SW1(config-line)# login local
SW1(config-line)# exec-timeout 5 0`,
pr:['hostname','svi-gestion','utilisateur-local'],
v:['show ip ssh','show ssh','show crypto key mypubkey rsa','ssh -l admin 192.168.1.2  (depuis un autre Cisco)'],
pg:['« ip ssh version 2 » est refusé tant que les clés RSA n\'existent pas ou font moins de 768 bits.','Oublier « login local » : SSH demande un utilisateur qui n\'est jamais vérifié et la connexion échoue.','Sur certains IOS la commande s\'écrit ip domain name (sans tiret).'],
no:'crypto key zeroize rsa (supprime les clés et désactive SSH) / transport input telnet',
see:['vty-telnet','acl-vty','securiser-acces','aaa-local']});

F({id:'securiser-acces', c:'securite-acces', d:'both', t:'Durcir les accès (longueur mini, anti-brute-force, timeout)',
k:'securiser securisation durcir hardening login block-for security passwords min-length tentatives bruteforce exec-timeout',
b:'Imposer des mots de passe longs, bloquer les tentatives répétées et fermer les sessions inactives.',
m:['gc','line'],
s:[['gc','security passwords min-length <1-16>','Longueur minimale des nouveaux mots de passe.'],
['gc','login block-for <s> attempts <n> within <s>','Bloque les connexions après n échecs dans la fenêtre.'],
['gc','login on-failure log','Journalise les échecs.'],
['line','exec-timeout <min> <sec>','Ferme la session inactive.']],
ex:`R1(config)# security passwords min-length 10
R1(config)# login block-for 120 attempts 3 within 60
R1(config)# login on-failure log
R1(config)# line vty 0 4
R1(config-line)# exec-timeout 5 0`,
pr:['ssh'],
v:['show login','show login failures'],
pg:['Pendant le blocage (quiet mode), même l\'admin est bloqué, sauf IP autorisées par login quiet-mode access-class.'],
no:'no security passwords min-length / no login block-for',
see:['ssh','acl-vty','ports-inutilises']});

F({id:'copy-run-start', c:'sauvegarde', d:'both', t:'Sauvegarder la configuration (copy run start)',
k:'sauvegarder enregistrer save write memory copy running-config startup-config wr nvram',
b:'Copier la configuration active (RAM) dans la NVRAM pour qu\'elle survive au redémarrage.',
m:['pe'],
s:[['pe','copy running-config startup-config','Sauvegarde. Abrégé : copy run start.'],
['pe','write memory','Équivalent historique (abrégé : wr).'],
['pe','copy startup-config running-config','Fusionne la config sauvegardée dans la config active.']],
ex:`SW1# copy running-config startup-config
Destination filename [startup-config]? <Entrée>
Building configuration...
[OK]`,
v:['show startup-config','show running-config'],
pg:['La running-config est en RAM : sans sauvegarde, un reload ou une coupure efface tout.','copy start run FUSIONNE, il ne remplace pas : des lignes de la running peuvent rester.','Les VLAN d\'un switch sont dans flash:vlan.dat, pas dans la startup-config.'],
no:'erase startup-config (efface la sauvegarde)',
see:['copy-tftp','effacer-config'],
pr:["modes-cli"],
prw:{"modes-cli": "copy se tape en mode privilégié (#), pas en configuration."}});

F({id:'copy-tftp', c:'sauvegarde', d:'both', t:'Sauvegarder / restaurer via TFTP (ou USB, flash)',
k:'tftp serveur sauvegarde backup restauration restaurer exporter importer fichier configuration usb flash',
b:'Exporter la configuration vers un serveur TFTP (ou une clé USB) et la réimporter.',
m:['pe'],
s:[['pe','copy running-config tftp:','Demande l\'IP du serveur et le nom du fichier.'],
['pe','copy tftp: running-config','Restaure (fusionne) un fichier dans la config active.'],
['pe','copy running-config flash:<fichier>','Copie locale en flash.'],
['pe','copy running-config usbflash0:<fichier>','Copie sur clé USB (routeurs ISR).']],
ex:`R1# copy running-config tftp:
Address or name of remote host []? 192.168.1.50
Destination filename [r1-confg]? R1-2026-12-04.cfg
!!
1340 bytes copied`,
pr:['ip-interface-routeur','svi-gestion'],
v:['ping <ip-serveur>','dir flash:','show file systems'],
pg:['Le serveur TFTP doit être joignable (ping) et son service lancé (ex. Tftpd64, Packet Tracer : service TFTP sur un serveur).','La restauration vers running-config fusionne : pour un remplacement propre, copier vers startup-config puis reload.'],
no:'delete flash:<fichier> pour supprimer une copie locale',
see:['copy-run-start','ios-mise-a-jour']});

F({id:'effacer-config', c:'sauvegarde', d:'both', t:'Remettre à zéro (erase startup-config, vlan.dat, reload)',
k:'effacer reinitialiser reset usine factory supprimer config remise a zero erase write erase vlan.dat reload redemarrer',
b:'Effacer la configuration sauvegardée (et les VLAN d\'un switch), puis redémarrer à vide.',
m:['pe'],
s:[['pe','erase startup-config','Efface la NVRAM (équivaut à write erase).'],
['pe','delete flash:vlan.dat','Switch : efface la base VLAN.'],
['pe','reload','Redémarre. Répondre « no » à « Save? » sinon la config revient.']],
ex:`SW1# erase startup-config
Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]
SW1# delete flash:vlan.dat
Delete filename [vlan.dat]?
Delete flash:/vlan.dat? [confirm]
SW1# reload
System configuration has been modified. Save? [yes/no]: no
Proceed with reload? [confirm]`,
v:['show startup-config  (→ startup-config is not present)','show vlan brief'],
pg:['Répondre « yes » à « Save? » réécrit la config qu\'on voulait effacer.','Oublier vlan.dat : les VLAN réapparaissent au redémarrage.','Action irréversible : faire une sauvegarde TFTP avant.'],
no:'Irréversible (restaurer depuis une sauvegarde).',
see:['copy-tftp','recuperation-mdp-routeur'],
pr:["copy-tftp"],
prw:{"copy-tftp": "Action irréversible : sauvegarde la configuration ailleurs avant d'effacer."}});

F({id:'svi-gestion', c:'interfaces', d:'sw', t:'Adresse IP de gestion d\'un commutateur (SVI interface vlan)',
k:'adresse ip interface commutateur switch svi interface vlan gestion management administrer ip address configurer ip du switch',
b:'Donner une adresse IP à un switch de niveau 2 pour l\'administrer à distance (Telnet, SSH, ping, TFTP). L\'IP se met sur une interface virtuelle de VLAN, pas sur un port physique.',
m:['gc','if'],
s:[['gc','interface vlan <id>','Crée/ouvre l\'interface virtuelle du VLAN de gestion.'],
['if','ip address <ip> <masque>','Adresse de gestion.'],
['if','no shutdown','Active la SVI.'],
['gc','ip default-gateway <ip-routeur>','Passerelle pour répondre aux réseaux distants.']],
p:[['<id>','VLAN de gestion (1 par défaut, idéalement un VLAN dédié, ex. 99).'],['<ip-routeur>','Adresse du routeur dans le même réseau que la SVI.']],
ex:`SW1(config)# vlan 99
SW1(config-vlan)# name GESTION
SW1(config-vlan)# exit
SW1(config)# interface vlan 99
SW1(config-if)# ip address 192.168.99.2 255.255.255.0
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# ip default-gateway 192.168.99.254`,
pr:['vlan-creer'],
v:['show ip interface brief','show interfaces vlan 99','ping 192.168.99.254'],
pg:['La SVI reste down/down si le VLAN n\'existe pas ou si aucun port actif (access ou trunk) n\'y est rattaché.','Un switch de niveau 2 n\'accepte pas « ip address » sur un port physique (FastEthernet).','Sans ip default-gateway, le switch répond au réseau local mais pas aux réseaux distants.','Sur un switch L3 avec ip routing, ip default-gateway est ignorée : utiliser une route par défaut.'],
no:'no ip address / shutdown / no interface vlan 99',
see:['base-switch','svi-l3','ssh','port-access']});

F({id:'ip-interface-routeur', c:'interfaces', d:'r', t:'Adresse IP d\'une interface de routeur',
k:'adresse ip interface routeur ip address no shutdown activer gigabitethernet serial adresser',
b:'Adresser une interface physique de routeur et l\'activer.',
m:['gc','if'],
s:[['gc','interface <type> <num>','Ex. gigabitEthernet 0/0, g0/0/1, serial 0/0/0.'],
['if','ip address <ip> <masque>','Adresse IPv4 et masque en notation décimale.'],
['if','ip address <ip> <masque> secondary','Adresse supplémentaire sur la même interface.'],
['if','description <texte>','Documenter l\'interface.'],
['if','no shutdown','Activer (éteinte par défaut sur un routeur).']],
ex:`R1(config)# interface gigabitEthernet 0/1
R1(config-if)# description Lien vers R2
R1(config-if)# ip address 10.0.12.1 255.255.255.252
R1(config-if)# no shutdown`,
v:['show ip interface brief','show interfaces g0/1','show running-config interface g0/1'],
pg:['Le masque s\'écrit en décimal (255.255.255.0), pas en /24.','Deux interfaces d\'un routeur ne peuvent pas être dans le même réseau (« overlaps with »).','Liaison série en labo : le côté DCE doit avoir clock rate 64000.','up/down = câble ou autre extrémité ; administratively down = no shutdown oublié.'],
no:'no ip address / shutdown',
see:['etat-interfaces','loopback','dhcp-client','ipv6-adresse'],
pr:["modes-cli"],
prw:{"modes-cli": "interface se tape en configuration globale, puis ip address en mode interface (config-if)."}});

F({id:'loopback', c:'interfaces', d:'r', t:'Interface loopback',
k:'loopback bouclage interface virtuelle router-id lo0 toujours up',
b:'Créer une interface logique toujours active (tests, router-id OSPF, administration).',
m:['gc','if'],
s:[['gc','interface loopback <n>','Crée la loopback n.'],
['if','ip address <ip> <masque>','Souvent un /32 (255.255.255.255).']],
ex:`R1(config)# interface loopback 0
R1(config-if)# ip address 1.1.1.1 255.255.255.255`,
v:['show ip interface brief | include Loopback'],
pg:['La loopback est up dès sa création (pas de no shutdown nécessaire).','OSPF annonce une loopback en /32 sauf ip ospf network point-to-point.'],
no:'no interface loopback 0',
see:['ospf-base','ip-interface-routeur'],
pr:["ip-interface-routeur"],
prw:{"ip-interface-routeur": "Même commande ip address que sur une interface physique, sans no shutdown."}});

F({id:'interface-range', c:'interfaces', d:'sw', t:'Configurer plusieurs ports à la fois (interface range)',
k:'plage plusieurs interfaces ports range groupe en masse plusieurs ports',
b:'Appliquer la même configuration à une plage de ports.',
m:['gc','ifr'],
s:[['gc','interface range <type> <début> - <fin>','Plage contiguë (espaces autour du tiret).'],
['gc','interface range f0/1 - 5 , f0/10 , g0/1 - 2','Plusieurs plages séparées par des virgules.']],
ex:`SW1(config)# interface range fastEthernet 0/1 - 12
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10
SW1(config-if-range)# no shutdown`,
v:['show vlan brief','show interfaces status'],
pg:['Sur certains IOS il faut un espace avant et après le tiret.','Le type d\'interface doit être répété après chaque virgule.'],
no:'Les commandes s\'annulent avec no dans la même plage ; default interface range … remet à zéro.',
see:['port-access','ports-inutilises'],
pr:["modes-cli"],
prw:{"modes-cli": "Se tape en configuration globale ; tu passes en mode (config-if-range)."}});

F({id:'speed-duplex', c:'interfaces', d:'both', t:'Vitesse, duplex, description, auto-MDIX',
k:'vitesse speed duplex full half auto mdix description negociation debit collisions',
b:'Forcer la vitesse et le duplex d\'un port (ou laisser auto), documenter le port.',
m:['if'],
s:[['if','speed {10 | 100 | 1000 | auto}','Vitesse du port.'],
['if','duplex {full | half | auto}','Mode duplex.'],
['if','mdix auto','Détection auto câble droit/croisé (nécessite speed et duplex auto).'],
['if','description <texte>','Commentaire visible dans show interfaces.']],
ex:`SW1(config)# interface fastEthernet 0/24
SW1(config-if)# description Uplink vers SW2
SW1(config-if)# speed 100
SW1(config-if)# duplex full`,
v:['show interfaces f0/24','show interfaces status'],
pg:['Duplex forcé d\'un côté et auto de l\'autre → duplex mismatch (collisions tardives, lenteurs).','Erreurs CRC / runts en hausse : câble, duplex ou port défectueux.'],
no:'no speed / no duplex / no description (retour à auto)',
see:['etat-interfaces','etherchannel-lacp'],
pr:["etat-interfaces"],
prw:{"etat-interfaces": "Regarde d'abord le duplex et les erreurs du port (CRC, collisions) avant de forcer quoi que ce soit."}});

F({id:'etat-interfaces', c:'verification', d:'both', t:'Vérifier l\'état des interfaces',
k:'show ip interface brief show interfaces status up down administratively down etat port verifier',
b:'Lire rapidement l\'état (Status / Protocol) et les erreurs des interfaces.',
m:['pe'],
s:[['pe','show ip interface brief','Tableau IP / état de toutes les interfaces.'],
['pe','show interfaces <int>','Détail : MAC, débit, duplex, erreurs, compteurs.'],
['pe','show interfaces status','Switch : port, VLAN, duplex, vitesse, err-disabled.'],
['pe','show interfaces description','Descriptions et états.'],
['pe','clear counters <int>','Remet à zéro les compteurs d\'erreurs.']],
ex:`R1# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.1.254   YES manual up                    up
GigabitEthernet0/1     10.0.12.1       YES manual administratively down down`,
v:['show ip interface brief'],
pg:['up/up : tout va bien. administratively down : shutdown. down/down : câble, port distant, ou SVI sans port actif. up/down : souci de couche 2 (encapsulation, clock rate, keepalive).'],
no:'Commandes de lecture, pas de forme no.',
see:['show-essentiels','speed-duplex','err-disabled'],
pr:["modes-cli"],
prw:{"modes-cli": "show se tape en mode privilégié (#), ou avec do devant en configuration."}});

