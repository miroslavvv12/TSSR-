window.CLIB=(function(){
const WHY={};
const FI=(()=>{const L=[],F=o=>L.push(o),Y=(id,a)=>{WHY[id]=a};
/*CISCOLIB_DEBUT*/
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

/*CISCOLIB_FIN*/
return L})();
const g=id=>document.getElementById(id);
const MODES={
 ue:{n:'Mode utilisateur (User EXEC)',p:'Switch>',e:'connexion console, Telnet ou SSH',from:null},
 pe:{n:'Mode privilégié (Privileged EXEC)',p:'Switch#',e:'enable',from:'ue'},
 gc:{n:'Configuration globale',p:'Switch(config)#',e:'configure terminal',from:'pe'},
 if:{n:'Configuration d\'interface',p:'(config-if)#',e:'interface g0/1  (ou interface vlan 10)',from:'gc'},
 ifr:{n:'Plage d\'interfaces',p:'(config-if-range)#',e:'interface range f0/1 - 24',from:'gc'},
 sif:{n:'Sous-interface',p:'(config-subif)#',e:'interface g0/0.10',from:'gc'},
 line:{n:'Configuration de ligne',p:'(config-line)#',e:'line console 0  ou  line vty 0 15',from:'gc'},
 vlan:{n:'Configuration de VLAN',p:'(config-vlan)#',e:'vlan 10',from:'gc'},
 rtr:{n:'Protocole de routage',p:'(config-router)#',e:'router ospf 1 / router eigrp 100 / router rip',from:'gc'},
 rtr6:{n:'OSPFv3',p:'(config-rtr)#',e:'ipv6 router ospf 10',from:'gc'},
 dhcp:{n:'Pool DHCP',p:'(dhcp-config)#',e:'ip dhcp pool NOM',from:'gc'},
 dhcp6:{n:'Pool DHCPv6',p:'(config-dhcpv6)#',e:'ipv6 dhcp pool NOM',from:'gc'},
 nacl:{n:'ACL nommée',p:'(config-std-nacl)# / (config-ext-nacl)#',e:'ip access-list standard|extended NOM',from:'gc'},
 acl6:{n:'ACL IPv6',p:'(config-ipv6-acl)#',e:'ipv6 access-list NOM',from:'gc'},
 radius:{n:'Serveur RADIUS',p:'(config-radius-server)#',e:'radius server NOM',from:'gc'},
 rommon:{n:'ROMMON / chargeur de démarrage',p:'rommon 1 >  ou  switch:',e:'interrompre le démarrage (Ctrl+Pause, ou bouton Mode sur un switch)',from:null},
 af:{n:'Address-family EIGRP nommé',p:'(config-router-af)#',e:'address-family ipv4 unicast autonomous-system 100',from:'rtr'},
 mst:{n:'Région MST',p:'(config-mst)#',e:'spanning-tree mst configuration',from:'gc'},
 ipsla:{n:'Sonde IP SLA',p:'(config-ip-sla)#',e:'ip sla 1',from:'gc'},
 cmap:{n:'Class-map (QoS)',p:'(config-cmap)#',e:'class-map match-any NOM',from:'gc'},
 pmap:{n:'Policy-map',p:'(config-pmap)#',e:'policy-map NOM',from:'gc'},
 pmapc:{n:'Classe d\'une policy-map',p:'(config-pmap-c)#',e:'class NOM',from:'pmap'},
 asa:{n:'ASA : configuration globale',p:'ciscoasa(config)#',e:'enable puis configure terminal (sur l\'ASA)',from:null},
 asaif:{n:'ASA : interface',p:'ciscoasa(config-if)#',e:'interface g1/1',from:'asa'},
 asaobj:{n:'ASA : objet réseau',p:'(config-network-object)#',e:'object network NOM',from:'asa'},
 wlc:{n:'Contrôleur AireOS',p:'(Cisco Controller) >',e:'connexion console ou SSH au contrôleur',from:null},
 wlan9800:{n:'WLAN (Catalyst 9800)',p:'(config-wlan)#',e:'wlan PROFIL 1 SSID',from:'gc'}
};
const DEV={sw:'Commutateur',r:'Routeur',both:'Routeur et commutateur',asa:'Pare-feu ASA',wlc:'Contrôleur Wi-Fi'};
const CATS=[['modes','Modes CLI'],['base','Config de base'],['securite-acces','SSH & comptes'],['sauvegarde','Sauvegarde'],['interfaces','Interfaces'],['vlan','VLAN'],['trunk','Trunk, DTP, VTP'],['etherchannel','EtherChannel'],['stp','Spanning Tree'],['securite-ports','Sécurité des ports'],['intervlan','Inter-VLAN'],['routage','Routage statique'],['ospf','OSPF'],['eigrp','EIGRP'],['rip','RIP'],['bgp','BGP'],['dhcp','DHCP'],['nat','NAT / PAT'],['acl','ACL'],['fhrp','HSRP / GLBP / VRRP'],['ipv6','IPv6'],['qos','QoS'],['aaa','AAA / RADIUS'],['supervision','CDP, NTP, Syslog, SNMP'],['verification','Vérif. & dépannage'],['maintenance','IOS & récupération'],['wan','WAN'],['asa','Pare-feu ASA'],['wlc','Wi-Fi (WLC)']];
const CN=Object.fromEntries(CATS),BY=Object.fromEntries(FI.map(f=>[f.id,f]));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>' '+String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9.:/#*+]+/g,' ').replace(/\s+/g,' ').trim()+' ';
const ABBR=[['int','interface'],['conf t','configure terminal'],['sh','show'],['run','running config'],['start','startup config'],['br','brief'],['wr','write memory'],['no shut','no shutdown'],['g0','gigabitethernet 0'],['f0','fastethernet 0']];
const expand=n=>{let x=n;for(const[a,b]of ABBR)x=x.split(' '+a+' ').join(' '+b+' ');return x};
const SYN=[['commutateur','switch','sw','catalyst'],['routeur','router','rtr'],['motdepasse','mot de passe','mots de passe','password','secret','mdp'],['sauvegarder','sauvegarde','enregistrer','save','backup','copy run','write','wr'],['adresse','address','adressage','ip'],['passerelle','gateway','default gateway'],['interface','port','int','ports','interfaces'],['nommer','nom','hostname','renommer'],['chiffrer','crypter','chiffrement','encryption','encrypt','chiffre'],['banniere','banner','motd'],['distance','ssh','telnet','vty','distant'],['vlan','vlans','reseau virtuel'],['trunk','tronc','802.1q','dot1q','trunks'],['agregation','etherchannel','port channel','lacp','pagp','bonding','agreger'],['spanning','stp','rstp','boucle','boucles','spanning tree'],['securite','securiser','security','protection','proteger','durcir'],['nat','pat','translation','traduction','overload'],['acl','access list','liste d acces','filtrage','filtrer','pare feu','firewall','access group'],['routage','routing','route','routes'],['defaut','default'],['statique','static'],['dhcp','attribution automatique','bail'],['relais','relay','helper'],['redondance','fhrp','hsrp','glbp','vrrp','passerelle virtuelle','haute disponibilite'],['voisin','voisins','neighbor','neighbors','cdp','lldp'],['heure','horloge','ntp','clock','date'],['journal','logs','log','syslog','logging','journalisation'],['supervision','snmp','monitoring'],['verifier','verification','show','afficher','controler','voir'],['depannage','troubleshooting','debug','diagnostic','probleme','panne','depanner'],['effacer','supprimer','reset','erase','delete','reinitialiser','usine','remise a zero'],['recuperation','perdu','oublie','recovery','rommon','recuperer'],['demarrage','boot','ios','firmware','image'],['utilisateur','user','username','compte','comptes'],['cle','key','rsa','crypto'],['desactiver','eteindre','shutdown','couper'],['allumer','no shutdown','activer interface'],['ipv6','v6'],['ipv4','v4'],['gestion','management','administration','administrer'],['ospf','open shortest path first'],['eigrp','enhanced interior'],['autoconfiguration','slaac','autoconfig'],['racine','root'],['inter vlan','intervlan','router on a stick','roas','sous interface','subinterface'],['parefeu','asa','pare feu','firewall'],['wifi','wi fi','sans fil','wlc','wlan','ssid','borne'],['qos','qualite de service','priorite','prioriser'],['bgp','fai','isp'],['basculement','failover','secours','backup']];
const SMAP=new Map();for(const gr of SYN)for(const w of gr)SMAP.set(w,gr);
const STOP=new Set('le la les l de du des d un une en et ou a au aux pour sur par avec dans comment faire je j veux on est ce cet cette quel quelle quelles quels commande commandes cisco qui que son sa ses mon ma mes the to how of'.split(' '));
const WEAK=new Set('configurer configuration config conf parametrer parametrage mettre place creer ajouter definir activer utiliser installer lancer'.split(' '));
const PHRASES=[['mots de passe','motdepasse'],['mot de passe','motdepasse'],['liste d acces','acl'],['par defaut','defaut'],['pont racine','racine'],['router on a stick','roas'],['spanning tree','stp'],['port channel','etherchannel'],['access list','acl']];
const IDX=FI.map(f=>{const cmds=(f.s||[]).map(x=>x[1]).concat(f.v||[],[f.no||'']).join(' | ');
 return {f,T:norm(f.t),C:norm(cmds),S:'|'+(f.s||[]).map(x=>norm(x[1].replace(/<[^>]*>|\[[^\]]*\]/g,' '))).join('|')+'|',N:norm(CN[f.c]),E:norm(f.ex),K:norm(f.k+' '+(CN[f.c]||'')),B:norm([f.b,(f.pg||[]).join(' '),(f.s||[]).map(x=>x[2]).join(' '),(f.p||[]).map(x=>x.join(' ')).join(' '),f.ex].join(' '))}});
function tokens(q){let n=' '+norm(q)+' ';for(const[a,b]of PHRASES)n=n.split(' '+a+' ').join(' '+b+' ');return n.split(/[\s,;!?()"]+/).filter(t=>t&&!STOP.has(t))}
function alts(t){const s=new Set([t]);const gr=SMAP.get(t)||(t.length>4&&t.endsWith('s')?SMAP.get(t.slice(0,-1)):null);if(gr)gr.forEach(x=>s.add(x));if(t.length>4&&t.endsWith('s'))s.add(t.slice(0,-1));return[...s].filter(x=>x!=='motdepasse')}
function search(q){const toks=tokens(q);if(!toks.length)return{res:[],loose:false};
 const strong=toks.filter(t=>!WEAK.has(t)),req=strong.length?strong:toks,qn=norm(q).trim(),qe=expand(norm(q)).trim();
 const has=(h,a)=>a.length<=3?h.includes(' '+a):h.includes(a);
 const sc=IDX.map(x=>{let s=0,hit=0;
  for(const t of toks){let best=0;for(const a of alts(t)){const w=(has(x.T,a)?10:0)||(has(x.C,a)?8:0)||(has(x.K,a)?6:0)||(has(x.B,a)?2:0);const bo=(x.T.includes(' '+a)?1:0)+(x.N.includes(' '+a)?5:0);best=Math.max(best,w?w+bo:0)}
   s+=WEAK.has(t)?best*.2:best;if(best&&req.includes(t))hit++}
  for(const p of new Set([qn,qe])){if(p.length<3)continue;if(x.C.includes(p))s+=30;if(x.T.includes(p))s+=20;if(x.E.includes(p))s+=6;if(x.K.includes(p))s+=6;if(x.S.includes('| '+p+' |'))s+=25;s+=3*x.S.split('|').filter(c=>c.trim().startsWith(p+' ')).length}
  return{f:x.f,sc:s,all:hit===req.length}}).filter(r=>r.sc>0);
 let res=sc.filter(r=>r.all),loose=false;if(!res.length){res=sc;loose=true}
 res.sort((a,b)=>b.sc-a.sc);return{res:res.slice(0,60).map(r=>r.f),loose}}
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let FAV=load('tssr2-ciscolib-fav',[]);addEventListener('storage',e=>{if(e.key==='tssr2-ciscolib-fav'&&e.newValue){FAV=load(e.key,FAV);renderCats();renderList()}});const st={cat:'all',q:'',cur:null};
/* ----- Bibliothèque ----- */
const EXS=['configurer un commutateur','adresse IP interface commutateur','configurer OSPF','ip address','service password-encryption','mot de passe console','trunk','NAT overload','HSRP'];
g('clEx').innerHTML=EXS.map(e=>`<button class="chip" data-q="${esc(e)}">${esc(e)}</button>`).join('');
g('clCount').textContent=FI.length+' fiches';
function renderCats(){const cnt={};FI.forEach(f=>cnt[f.c]=(cnt[f.c]||0)+1);
 g('clCat').innerHTML=`<option value="all">Toutes les catégories (${FI.length})</option><option value="fav">Mes favoris (${FAV.length})</option>`+CATS.filter(c=>cnt[c[0]]).map(c=>`<option value="${c[0]}">${esc(c[1])} (${cnt[c[0]]})</option>`).join('');
 g('clCat').value=st.cat}
const item=f=>{const c1=f.s&&f.s[0]?f.s[0][1]:'';return `<button class="cl-it" data-f="${f.id}"><b>${FAV.includes(f.id)?'<span class="cl-fv">'+svgI('star')+'</span>':''}${esc(f.t)}</b><code>${esc(c1)}</code></button>`};
const grp=L=>`<div class="cl-g">${L.map(item).join('')}</div>`;
function renderList(){let h='';
 if(st.q.trim()){const{res,loose}=search(st.q);
  h+=`<p class="cl-info">${res.length?(loose?'Pas de correspondance complète : résultats approchants.':res.length+' résultat'+(res.length>1?'s':'')):'Aucun résultat. Essaie un autre mot (le nom de la commande, ou « vlan », « ssh », « dhcp »).'}</p>`+grp(res)}
 else if(st.cat==='fav'){const l=FAV.map(id=>BY[id]).filter(Boolean);h+=l.length?grp(l):'<p class="cl-info">Aucun favori. Ouvre une fiche, puis clique sur l\'étoile pour l\'ajouter (gardé sur cet appareil).</p>'}
 else for(const[k,l]of CATS){if(st.cat!=='all'&&st.cat!==k)continue;const fs=FI.filter(f=>f.c===k);if(!fs.length)continue;h+=`<div class="cl-gr"><h3 class="labh">${typo(esc(l))}<small>${fs.length} fiche${fs.length>1?'s':''}</small></h3>${grp(fs)}</div>`}
 g('clList').innerHTML=h}
function modeBlock(f){const ms=f.m||[];const chain=k=>{const a=[];let m=k;while(m&&MODES[m]){a.unshift(m);m=MODES[m].from}return a};
 return `<div class="cl-mode"><b>Mode${ms.length>1?'s':''} requis</b>`+ms.map(k=>{const M=MODES[k];if(!M)return'';const path=chain(k).filter(x=>x!=='ue').map(x=>`<kbd>${esc(MODES[x].e)}</kbd>`).join(' → ');
  return `<div class="cl-mrow"><code>${esc(M.p)}</code><span>${esc(M.n)}${path?' · y entrer : '+path:' · '+esc(M.e)}</span></div>`}).join('')+'</div>'}
const PROMPT=/^(\s*)((?:[A-Za-z][\w.\-]*(?:\([\w\-]+\))?[#>])|rommon \d+ >|switch:|\(Cisco Controller\) >)\s?(.*)$/;
const exHTML=ex=>String(ex||'').split('\n').map(l=>{const m=l.match(PROMPT);return m?`<span class="pr">${esc(m[1]+m[2])} </span><span class="cmd">${esc(m[3])}</span>`:`<span class="out">${esc(l)}</span>`}).join('\n');
const exCopy=ex=>{const out=[];for(const l of String(ex||'').split('\n')){const m=l.match(PROMPT);if(m&&m[3].trim())out.push(m[3])}return out.length?out.join('\n'):ex};
const link=(id,req)=>BY[id]?`<button class="${req?'req':''}" data-f="${id}">${req?'↳ ':''}${esc(BY[id].t)}</button>`:'';
function renderDet(){const f=BY[st.cur];if(!f)return;const fav=FAV.includes(f.id);
 const prac=f.ex&&!['asa','wlc'].includes(f.c)&&!['asa','wlc'].includes(f.d),cp=(k,t)=>`<button class="btn mini cl-cp" data-cp="${k}">${t||'Copier'}</button>`;
 let A='',C='';
 if(WHY[f.id])A+=`<div class="card"><h3>Avant les commandes : pourquoi ?</h3><div id="clWhyF"></div></div>`;
 if(f.id==='modes-cli')A+=`<div class="card"><h3>Tous les modes</h3><div>`+Object.values(MODES).map(M=>`<div class="cl-sl"><div class="cm">${esc(M.p)}</div><div class="ds">${esc(M.n)} · ${esc(M.e)}</div></div>`).join('')+'</div></div>';
 if(f.s&&f.s.length)A+=`<div class="card"><h3>Syntaxe</h3><div>`+f.s.map((x,i)=>`<div class="cl-sl"><div class="cm"><span class="pm">${esc(MODES[x[0]]?.p||'')}</span>${esc(x[1])}</div>${cp('s'+i)}<div class="ds">${esc(x[2])}</div></div>`).join('')+'</div>'+(f.p&&f.p.length?`<h4>Paramètres</h4><div class="tabw"><table class="tabl">${f.p.map(r=>`<tr><td><code>${esc(r[0])}</code></td><td>${typo(esc(r[1]))}</td></tr>`).join('')}</table></div>`:'')+'</div>';
 if(f.ex)A+=`<div class="card"><div class="bar"><h3>Exemple</h3>${cp('ex','Copier les commandes')}</div><pre class="cl-pre">${exHTML(f.ex)}</pre></div>`;
 if(f.v&&f.v.length)A+=`<div class="card"><h3>Vérifier</h3><div>${f.v.map((v,i)=>`<div class="cl-sl"><div class="cm">${esc(v)}</div>${cp('v'+i)}</div>`).join('')}</div></div>`;
 C+=`<div class="card">${modeBlock(f)}${f.pr&&f.pr.length?`<h4>À faire avant</h4><div class="cl-links">${f.pr.map(id=>link(id)+(f.prw&&f.prw[id]?`<p>${typo(esc(f.prw[id]))}</p>`:'')).join('')}</div>`:''}${f.no?`<h4>Pour annuler</h4><p><code>${esc(f.no)}</code></p>`:''}</div>`;
 if(f.pg&&f.pg.length)C+=`<div class="card"><h3>Pièges fréquents</h3><ul class="cl-pg">${f.pg.map(p=>`<li>${typo(esc(p))}</li>`).join('')}</ul></div>`;
 const see=(f.see||[]).filter(id=>BY[id]),used=FI.filter(x=>(x.pr||[]).includes(f.id)&&!see.includes(x.id)).map(x=>x.id);
 if(see.length||used.length)C+=`<div class="card"><h3>Voir aussi</h3><div class="cl-links">${see.concat(used).map(id=>link(id)).join('')}</div></div>`;
 g('clDet').innerHTML=`<div class="bar"><button class="btn mini" data-back="1">${svgI('left')}Toutes les fiches</button><div class="actions">${prac?`<button class="btn mini" data-prac="1">${svgI('term')}Pratiquer dans le terminal</button>`:''}<button class="btn mini cl-star" data-fav="${f.id}" aria-pressed="${fav}">${svgI('star')}${fav?'Dans mes favoris':'Ajouter aux favoris'}</button></div></div>
<div class="cl-dh"><span class="eyebrow">${esc(CN[f.c]||'')} · ${esc(DEV[f.d]||DEV.both)}</span><h2 class="ptitle">${typo(esc(f.t))}</h2><p>${typo(esc(f.b))}</p></div>
<div class="cl-dg"><div class="exo">${A}</div><div class="exo">${C}</div></div>
<p class="src">Syntaxe IOS 15 (Catalyst 2960/3560, ISR 1900/4000) ; elle peut varier selon le modèle et la version. Ces fiches sont des notions générales (hors cours), à comparer avec tes cours.</p>`;
 if(WHY[f.id]){const L=WHY[f.id],go=k=>whyBox(g('clWhyF'),L[k],k+1<L.length?()=>go(k+1):null,'Question suivante');go(0)}}
function open(id){if(!BY[id])return;setView('lib');st.cur=id;renderDet();g('clListV').hidden=true;g('clDet').hidden=false;vHaut()}
function back(){g('clDet').hidden=true;g('clListV').hidden=false;const a=g('clList').querySelector(`[data-f="${st.cur}"]`);if(a)a.scrollIntoView({block:'center'})}
function cpText(k){const f=BY[st.cur];if(!f)return'';if(k==='ex')return exCopy(f.ex);if(k[0]==='s')return f.s[+k.slice(1)][1];if(k[0]==='v')return f.v[+k.slice(1)].replace(/\s{2,}\(.*\)$/,'');return''}
async function copy(b,txt){let ok=false;try{await navigator.clipboard.writeText(txt);ok=true}catch(e){try{const t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();ok=document.execCommand('copy');t.remove()}catch(e2){}}
 const o=b.textContent;b.textContent=ok?'Copié':'Échec';b.classList.add('ok');setTimeout(()=>{b.textContent=o;b.classList.remove('ok')},1300)}
let tm;g('clQ').addEventListener('input',e=>{clearTimeout(tm);tm=setTimeout(()=>{st.q=e.target.value;if(st.q){st.cat='all';g('clCat').value='all'}back();renderList()},90)});
g('clQ').addEventListener('keydown',e=>{if(e.key==='Enter'){const fst=g('clList').querySelector('.cl-it');if(fst)open(fst.dataset.f);e.target.blur()}});
g('clCat').onchange=e=>{st.cat=e.target.value;st.q='';g('clQ').value='';renderList()};
g('clib').addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!g('clib').contains(t))return;
 if(t.dataset.q){g('clQ').value=t.dataset.q;st.q=t.dataset.q;st.cat='all';g('clCat').value='all';renderList();return}
 if(t.dataset.f){open(t.dataset.f);return}
 if(t.dataset.fav){const id=t.dataset.fav;FAV=FAV.includes(id)?FAV.filter(x=>x!==id):FAV.concat(id);store('tssr2-ciscolib-fav',FAV);renderCats();renderList();renderDet();return}
 if(t.dataset.cp){copy(t,cpText(t.dataset.cp));return}
 if(t.dataset.back){back();return}
 if(t.dataset.prac){practice(BY[st.cur]);return}
 if(t.dataset.v&&t.parentElement.id==='clView'){setView(t.dataset.v);return}});
/* ----- Cartes mémoire et quiz ----- */
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const LINES=[];FI.forEach(f=>(f.s||[]).forEach((s,i)=>{if(!/^[(?]|Ctrl|^</.test(s[1]))LINES.push({id:f.id+'#'+i,f,c:s[1],d:s[2],m:s[0]})}));
function closeAt(s,i,o,c){let n=0;for(let j=i;j<s.length;j++){if(s[j]===o)n++;else if(s[j]===c&&!--n)return j}return -1}
function splitTop(s){const out=[];let n=0,cur='';for(const ch of s){if('{['.includes(ch))n++;if('}]'.includes(ch))n--;if(ch==='|'&&!n){out.push(cur);cur=''}else cur+=ch}out.push(cur);return out}
function kw(w,first){if(!/^[a-z][a-z\-]*$/i.test(w)||w.length<=2)return reEsc(w);const k=first?2:1;let r='';for(let i=w.length-1;i>=k;i--)r='(?:'+reEsc(w[i])+r+')?';return reEsc(w.slice(0,k))+r}
function seqRe(s,top){const U=[];let i=0;s=s.trim();
 while(i<s.length){const ch=s[i];if(ch===' '){i++;continue}
  if(ch==='{'){const j=closeAt(s,i,'{','}');if(j<0)throw 0;U.push({re:'(?:'+splitTop(s.slice(i+1,j)).map(a=>seqRe(a)).join('|')+')'});i=j+1;continue}
  if(ch==='['){const j=closeAt(s,i,'[',']');if(j<0)throw 0;U.push({re:'(?:'+splitTop(s.slice(i+1,j)).map(a=>seqRe(a)).join('|')+')',opt:true});i=j+1;continue}
  let j=i,inPh=false;while(j<s.length&&(inPh||!' {['.includes(s[j]))){if(s[j]==='<')inPh=true;else if(s[j]==='>')inPh=false;j++}
  const w=s.slice(i,j);if(w==='|')throw 0;
  if(/^<[^>]+>$/.test(w))U.push({re:'\\S+',ph:w.slice(1,-1)});
  else if(w.includes('<'))U.push({re:w.split(/(<[^>]+>)/).map(p=>p.startsWith('<')?(/texte/.test(p)?'.+?':'\\S+?'):reEsc(p)).join('')});
  else U.push({re:kw(w,top&&!U.length)});i=j}
 const last=U[U.length-1];if(top&&last&&last.ph&&/texte|description|délimiteur|commande/.test(last.ph))last.re='.+';
 let r='';for(const u of U){if(u.opt)r+=r?'(?:\\s+'+u.re+')?':'(?:'+u.re+'\\s+)?';else r+=(r&&!r.endsWith('\\s+)?')?'\\s+':'')+u.re}return r}
const QZ=[];for(const L of LINES){if(/…|\.\.\.|\/ | \/|\bpuis\b|\bou\b|\+|\(|,/.test(L.c))continue;if(/\|/.test(L.c.replace(/\{[^}]*\}|\[[^\]]*\]/g,'')))continue;
 try{L.rx=new RegExp('^\\s*'+seqRe(L.c,true)+'\\s*$','i');QZ.push(L)}catch(e){}}
/* ----- Lien avec le simulateur Cisco ----- */
// Fiche la plus proche d'une commande tapée (même début de mots, abréviations comprises), pour le lien « Revoir la fiche » des labs.
// App : 'r' (routeur) ou 'sw' (switch) écarte les fiches de l'autre appareil.
function match(raw,app){const va=f=>!app||!f.d||f.d==='both'||f.d===app,w=String(raw||'').trim().replace(/^(do|no)\s+/i,'').split(/\s+/).filter(Boolean);if(!w.length)return null;const juste=QZ.find(L=>va(L.f)&&L.rx.test(w.join(' ')));if(juste)return{id:juste.f.id,t:juste.f.t,c:juste.c};let best=null,bs=0;
 for(const L of LINES){if(!va(L.f))continue;const lw=L.c.replace(/^no\s+/,'').split(/\s+/);let k=0;
  while(k<w.length&&k<lw.length&&/^[a-z][\w\-]*$/i.test(lw[k])&&w[k].length>=(k?1:2)&&lw[k].toLowerCase().startsWith(w[k].toLowerCase()))k++;
  let pc=0;if(k<w.length&&k<lw.length){const a=w[k].toLowerCase(),b=lw[k].toLowerCase();while(pc<a.length&&a[pc]===b[pc])pc++}
  const sc=k*100+pc*10-lw.length;if(k&&sc>bs){bs=sc;best={L,k,pc}}}
 return best&&(best.k>=Math.min(2,w.length)||best.pc>=3)?{id:best.L.f.id,t:best.L.f.t,c:best.L.c}:null}
function practice(f){if(!f)return;if(!window.CiscoUI)return Mod.quand('labs',()=>practice(f));const cmds=exCopy(f.ex).split('\n').slice(0,10).join('\n');
 const nav=document.querySelector('#sideNav button[data-tab="cisco"]');if(nav)nav.click();
 CiscoUI.practice(`Fiche « ${f.t} ». Essaie ces commandes ici (bac à sable vierge, adapte les noms d'interfaces) :\n${cmds}`,f.d==='sw'?'SW1':'R1')}
/* ----- Scénarios : refaire l'exemple d'une fiche commande par commande ----- */
const normIf=s=>s.replace(/\b(gigabitethernet|gigabit|gig|gi|g)\s*(?=\d)/ig,'g').replace(/\b(fastethernet|fast|fa|f)\s*(?=\d)/ig,'f').replace(/\b(serial|ser|se|s)\s*(?=\d)/ig,'s');
const NAV=[[/^en(a(b(le?)?)?)?$/i,'Passe en mode privilégié.'],[/^conf(i(g(u(re?)?)?)?)?\s+t(e(r(m(i(n(al?)?)?)?)?)?)?$/i,'Entre en configuration globale.'],[/^end$/i,'Reviens directement en mode privilégié.'],[/^exit$/i,"Quitte le mode actuel (remonte d'un niveau)."],[/^(wr(i(te?)?)?(\s+mem(o(ry?)?)?)?|copy\s+run\S*\s+start\S*)$/i,'Enregistre la configuration (running → startup).']];
const rxOf=c=>{try{return new RegExp('^\\s*'+seqRe(c,true)+'\\s*$','i')}catch(e){return null}};
function stepOf(f,p,c){const lit=rxOf(normIf(c)),acc=[],own=LINES.filter(l=>l.f===f);
 const cand=own.concat(LINES.filter(l=>l.f!==f));let d='',lid=null,m;
 if(m=/^int(?:e(?:r(?:f(?:a(?:ce?)?)?)?)?)?\s+(range\s+)?(.+)$/i.exec(c))d=(m[1]?"Sélectionne la plage d'interfaces ":"Entre dans l'interface ")+m[2]+'.';
 else if(m=/^line\s+(con\S*|vty)\s+(.+)$/i.exec(c))d='Entre dans la ligne '+m[1]+' '+m[2]+'.';
 if(d)for(const L of own)if((L.rx===undefined?(L.rx=rxOf(L.c)):L.rx)&&L.rx.test(c)){lid=L.id;acc.push(L.rx);break}
 if(!d)for(const L of cand){if(L.rx===undefined)L.rx=rxOf(L.c);if(L.rx&&L.rx.test(c)){d=L.d;lid=L.id;acc.push(L.rx);break}}
 if(!d)for(const v of f.v||[]){const m=/^(.*?)(?:\s{2,}\((.*)\))?$/.exec(v),r=rxOf(m[1]);if(r&&r.test(c)){d=m[2]?'Vérifie : '+m[2]+'.':'Vérifie le résultat.';acc.push(r);break}}
 if(!d)for(const[r,t]of NAV)if(r.test(c)){d=t;break}
 if(d&&acc.length&&!/^Entre dans/.test(d)){if(d.length<30||/^Ex\./.test(d))d=d.replace(/\.?$/,'')+` (commande qui commence par « ${c.split(' ')[0]} »).`;
  const vals=c.split(/\s+/).slice(1).filter(w=>/\d/.test(w)||/^[A-Z][A-Z0-9_\-]+$/.test(w)||/^".*"$/.test(w)).filter(w=>!d.includes(w));
  if(vals.length)d+=' Valeurs de l\'exemple : '+vals.join(', ')+'.'}
 return{p,c,d,lid,acc,lit}}
const SC=[];for(const f of FI){if(!f.ex||/\.\.\.|…|Ctrl|\?\s*$/m.test(f.ex))continue;const st=[];let ok=true;
 for(const l of f.ex.split('\n')){const m=l.match(PROMPT);if(!m||!m[3].trim())continue;if(/^(C:|PC)/i.test(m[2])){ok=false;break}const s=stepOf(f,m[2],m[3].trim());if(!s.d||!s.lit){ok=false;break}st.push(s)}
 if(ok&&st.length>=3&&st.length<=14)SC.push({f,st})}
let scCur=null,scI=0,scMiss=false,scHint=0,scHelp=0;
function scPick(){const c=g('clScCat').value,pool=SC.filter(x=>!c||x.f.c===c);let n=pool[Math.floor(Math.random()*pool.length)];if(pool.length>1)while(n===scCur)n=pool[Math.floor(Math.random()*pool.length)];
 scCur=n;scI=0;scHelp=0;g('clScLog').innerHTML='';g('clScT').textContent=n.f.t;g('clScB').textContent='Objectif : '+n.f.b;
 const W=WHY[n.f.id];if(W){g('clScForm').hidden=true;g('clScP').textContent='';g('clScFb').textContent='';g('clScStep').textContent='0/'+n.st.length;whyBox(g('clScD'),W[Math.floor(Math.random()*W.length)],scStep,'Je passe aux commandes →')}else scStep()}
function scStep(){const S=scCur.st[scI];g('clScStep').textContent=scI+'/'+scCur.st.length;g('clScDone').textContent=QS.sc||0;scMiss=false;scHint=0;g('clScFb').className='cl-fb';g('clScFb').textContent='';g('clScIn').value='';
 if(!S){g('clScD').innerHTML='';g('clScP').textContent='';g('clScForm').hidden=true;if(!scHelp){QS.sc=(QS.sc||0)+1;qzScore()}g('clScDone').textContent=QS.sc||0;
  g('clScFb').className='cl-fb good';g('clScFb').innerHTML=(scHelp?`Scénario terminé, avec la réponse à ${scHelp} étape${scHelp>1?'s':''}. Refais-le plus tard sans aide pour qu'il compte. `:'Scénario réussi sans aide. ')+`<button class="link" data-f="${scCur.f.id}">Revoir la fiche</button>`;return}
 g('clScForm').hidden=false;g('clScD').innerHTML=`<b>Étape ${scI+1}.</b> ${esc(S.d)}`;g('clScP').textContent=S.p}
function scLog(c,ok){g('clScLog').innerHTML+=`<span class="pr">${esc(scCur.st[scI].p)} </span><span class="${ok?'ok':''}">${esc(c)}</span>\n`}
g('clScForm').addEventListener('submit',e=>{e.preventDefault();if(!scCur)return;const S=scCur.st[scI],v=g('clScIn').value.trim();if(!S||!v)return;
 if(S.acc.some(r=>r.test(v))||S.lit.test(normIf(v))){if(!scMiss&&S.lid)errOk(S.lid);scLog(v,true);scI++;scStep();return}
 if(!scMiss){scMiss=true;if(S.lid)errAdd(S.lid)}g('clScFb').className='cl-fb bad';g('clScFb').textContent='✗ Pas encore. Regarde le mode dans l\'invite, puis réessaie (ou demande un indice).'});
g('clScHint').onclick=()=>{const S=scCur&&scCur.st[scI];if(!S)return;scHint++;const w=S.c.split(' ');g('clScFb').className='cl-fb';g('clScFb').innerHTML=scHint<2?`Commence par <code>${esc(w[0])}</code>, ${w.length} élément${w.length>1?'s':''}.`:`Début : <code>${esc(w.slice(0,Math.ceil(w.length/2)).join(' '))} …</code>`};
g('clScShow').onclick=()=>{const S=scCur&&scCur.st[scI];if(!S)return;scHelp++;if(!scMiss&&S.lid)errAdd(S.lid);scLog(S.c,false);scI++;scStep();if(scCur.st[scI]){g('clScFb').className='cl-fb';g('clScFb').innerHTML=`Commande de l'exemple : <code>${esc(S.c)}</code>`}};
g('clScNext').onclick=()=>{scPick();g('clScIn').focus({preventScroll:true})};
g('clScCat').onchange=scPick;
/* ----- Mélange : 8 questions de thèmes différents à la suite (pratique entrelacée) ----- */
const MIXC=['vlan','trunk','stp','etherchannel','securite-ports','intervlan','routage','ospf','eigrp','dhcp','nat','acl','fhrp','base','securite-acces'];
let MX=null;
function mixNew(){const cats=shuffle(MIXC.filter(c=>QZ.some(l=>l.f.c===c)||FI.some(f=>f.c===c&&WHY[f.id]))),items=[];
 for(const c of cats){if(items.length>=8)break;const wf=FI.filter(f=>f.c===c&&WHY[f.id]),ql=QZ.filter(l=>l.f.c===c),er=ql.filter(l=>ERR[l.id]);
  if(wf.length&&(!ql.length||Math.random()<.45)){const f=wf[Math.floor(Math.random()*wf.length)],W=WHY[f.id];items.push({c,t:'why',it:W[Math.floor(Math.random()*W.length)]})}
  else if(ql.length){const p=er.length&&Math.random()<.6?er:ql;items.push({c,t:'cmd',L:p[Math.floor(Math.random()*p.length)]})}}
 MX={items,i:0,ok:0};mixShow()}
function mixShow(){const n=MX.items.length,box=g('clMxBox');g('clMxN').textContent=Math.min(MX.i,n)+'/'+n;g('clMxOk').textContent=MX.ok;g('clMxBar').style.width=(MX.i/n*100)+'%';
 if(MX.i>=n){g('clMxInfo').textContent='';box.innerHTML=`<div class="cl-term"><div class="qq">Série terminée : ${MX.ok} sur ${n}</div><div class="qd">Refais une série demain : avec le mélange, les progrès se voient au bout de quelques jours.</div><div class="actions"><button class="btn primary" type="button" id="clMxAgain">Nouvelle série</button></div></div>`;g('clMxAgain').onclick=mixNew;return}
 const x=MX.items[MX.i],next=()=>{MX.i++;if(typeof planCount==='function')planCount('mix');mixShow()};
 g('clMxInfo').textContent='Thème : '+(CN[x.c]||x.c);
 if(x.t==='why'){whyBox(box,x.it,next,'Suivante',ok=>{if(ok)MX.ok++;g('clMxOk').textContent=MX.ok});return}
 const L=x.L,p=MODES[L.m]?.p||'#';let miss=false,done=false;
 box.innerHTML=`<div class="cl-term"><div class="qq">${typo(esc(L.d))}</div><div class="qd">Fiche : ${esc(L.f.t)}</div><form class="cl-tline"><span>${esc(/^\(/.test(p)&&!/Cisco/.test(p)?'R1'+p:p)}</span><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Tape la commande"></form><div class="cl-fb" aria-live="polite"></div><div class="actions"><button class="btn" type="button" data-a="show">Voir la réponse</button><button class="btn primary" type="button" data-a="next" hidden>Suivante →</button></div></div>`;
 const inp=box.querySelector('input'),fb=box.querySelector('.cl-fb'),nb=box.querySelector('[data-a=next]'),sb=box.querySelector('[data-a=show]'),fin=()=>{done=true;nb.hidden=false;sb.hidden=true;nb.focus({preventScroll:true})};
 box.querySelector('form').onsubmit=e=>{e.preventDefault();if(done){next();return}const v=inp.value.trim();if(!v)return;
  if(L.rx.test(v)){if(!miss){MX.ok++;errOk(L.id)}fb.className='cl-fb good';fb.innerHTML=`✓ Juste : <code>${esc(L.c)}</code>`;fin()}
  else{if(!miss){miss=true;errAdd(L.id)}fb.className='cl-fb bad';fb.textContent='✗ Pas encore. Réessaie, ou regarde la réponse.'}g('clMxOk').textContent=MX.ok};
 sb.onclick=()=>{if(!miss){miss=true;errAdd(L.id)}fb.className='cl-fb';fb.innerHTML=`Réponse : <code>${esc(L.c)}</code>`;fin()};
 nb.onclick=next;if(matchMedia('(pointer:fine)').matches)inp.focus({preventScroll:true})}
function catOpts(sel,list){const cnt={};list.forEach(x=>cnt[x.f.c]=(cnt[x.f.c]||0)+1);
 sel.innerHTML=`<option value="">Tous les thèmes (${list.length})</option><option value="err">Mes erreurs (${list.filter(x=>ERR[x.id]).length})</option>`+CATS.filter(c=>cnt[c[0]]).map(c=>`<option value="${c[0]}">${esc(c[1])} (${cnt[c[0]]})</option>`).join('')}
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* Question « Pourquoi ? » (QCM à 4 choix) avant de taper les commandes. it = [question, bonne, fausse, fausse, fausse, explication] */
function whyBox(el,it,done,label,onAns){const opts=shuffle(it.slice(1,5));let answered=false;
 el.className=el.className.replace(/\b(good|bad)\b/g,'').trim();
 el.innerHTML=`<div class="cl-why"><div class="lab">Pourquoi ?</div><b>${typo(esc(it[0]))}</b>${opts.map((o,k)=>`<button class="cl-opt" type="button" data-k="${k}">${esc(o)}</button>`).join('')}<div class="cl-wfb" aria-live="polite"></div></div>`;
 el.querySelectorAll('.cl-opt').forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const ok=opts[+b.dataset.k]===it[1];
  el.querySelectorAll('.cl-opt').forEach(x=>{if(opts[+x.dataset.k]===it[1])x.classList.add('good')});if(!ok)b.classList.add('bad');
  if(onAns)onAns(ok);QS.wok=(QS.wok||0)+(ok?1:0);QS.wno=(QS.wno||0)+(ok?0:1);qzScore();
  const fb=el.querySelector('.cl-wfb');fb.innerHTML=`${ok?'✓ Juste.':'✗ Faux.'} ${esc(it[5])}`+(done?`<div><button class="btn primary" type="button">${esc(label||'Continuer →')}</button></div>`:'');
  if(done)fb.querySelector('button').onclick=done})}/* Répétition espacée : chaque carte a un niveau b (0 à 5) et une date de retour d. « Je sais » la fait monter d'un niveau
   (retour dans 1, 3, 7, 21 puis 60 jours), « À revoir » la remet au niveau 0 et la fait revenir dans quelques cartes. */
const IV=[1,3,7,21,60],DAY=864e5,MAXB=IV.length;
let SR=(()=>{const v=load('tssr2-ciscolib-cartes',{});if(Array.isArray(v)){const o={},d=Date.now()+DAY;v.forEach(id=>o[id]={b:1,d});return o}return v&&typeof v==='object'?v:{}})(),fcQ=[],fcBack=false;
let ERR=load('tssr2-ciscolib-erreurs',{});PROG.partage('tssr2-ciscolib-cartes',SR);PROG.partage('tssr2-ciscolib-erreurs',ERR,[],()=>{setTimeout(refreshErr,0)});
const errN=()=>Object.keys(ERR).length;
function errAdd(id){ERR[id]=Math.min((ERR[id]||0)+1,2);store('tssr2-ciscolib-erreurs',ERR);refreshErr()}
function errOk(id){if(!ERR[id])return;if(--ERR[id]<=0)delete ERR[id];store('tssr2-ciscolib-erreurs',ERR);refreshErr()}
const due=l=>{const r=SR[l.id];return !r||r.d<=Date.now()};
const fcDeck=()=>{const c=g('clFcCat').value;return LINES.filter(l=>c==='err'?ERR[l.id]:(!c||l.f.c===c))};
const inDays=t=>{const n=Math.max(1,Math.round((t-Date.now())/DAY));return n===1?'demain':'dans '+n+' jours'};
function fcBuild(){const d=fcDeck().filter(due);fcQ=shuffle(d.filter(l=>SR[l.id])).concat(shuffle(d.filter(l=>!SR[l.id])));fcBack=false;fcShow()}
function fcShow(){const deck=fcDeck(),mast=deck.filter(l=>SR[l.id]&&SR[l.id].b>=3).length;
 g('clFcKnown').textContent=mast;g('clFcLeft').textContent=fcQ.length;g('clFcBar').style.width=(deck.length?mast/deck.length*100:0)+'%';
 const L=fcQ[0],card=g('clCard');card.classList.toggle('back',fcBack);
 if(!L){const nx=deck.map(l=>SR[l.id]?.d).filter(Boolean).sort((a,b)=>a-b)[0];
  card.innerHTML=deck.length?`<div class="big">Rien à revoir pour l'instant</div><div class="sm">${nx?'Prochaine carte de ce thème '+inDays(nx)+'.':''} Les cartes reviennent quand tu commences à les oublier : c'est ce qui aide à les retenir.</div>`:'<div class="big">Aucune carte ici</div><div class="sm">Pas encore d\'erreur enregistrée au quiz. Choisis un autre thème.</div>';return}
 const r=SR[L.id],mode=esc(MODES[L.m]?.p||''),dir=g('clFcDir').value,cmd=`<div class="big mono">${esc(L.c)}</div>`,role=`<div class="big">${esc(L.d)}</div>`;
 const lvl=r?`Niveau ${r.b}/${MAXB}`:'Nouvelle carte';
 card.innerHTML=`<div class="lab">${esc(L.f.t)} · ${lvl}</div>`+(fcBack?(dir==='tc'?cmd:role)+`<div class="sm">Mode : ${mode} · « Je sais » : retour ${inDays(Date.now()+IV[Math.min(r?r.b:0,MAXB-1)]*DAY)}</div>`:(dir==='tc'?role:cmd)+'<div class="sm">Touche pour retourner</div>')}
const fcFlip=()=>{fcBack=!fcBack;fcShow()};
g('clCard').addEventListener('click',fcFlip);g('clCard').addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();fcFlip()}});
g('clFcFlip').onclick=fcFlip;
g('clFcAgain').onclick=()=>{if(!fcQ.length)return;const L=fcQ.shift();SR[L.id]={b:0,d:Date.now()};store('tssr2-ciscolib-cartes',SR);errAdd(L.id);fcQ.splice(Math.min(3,fcQ.length),0,L);fcBack=false;fcShow()};
g('clFcGot').onclick=()=>{if(!fcQ.length)return;const L=fcQ.shift(),b=Math.min((SR[L.id]?.b||0)+1,MAXB);SR[L.id]={b,d:Date.now()+IV[b-1]*DAY};store('tssr2-ciscolib-cartes',SR);errOk(L.id);fcBack=false;fcShow()};
g('clFcReset').onclick=()=>{fcDeck().forEach(l=>delete SR[l.id]);store('tssr2-ciscolib-cartes',SR);fcBuild()};
g('clFcCat').onchange=fcBuild;g('clFcDir').onchange=()=>{fcBack=false;fcShow()};
let QS=load('tssr2-ciscolib-quiz',{ok:0,no:0,st:0}),qzCur=null,qzDone=false,qzMiss=false;PROG.partage('tssr2-ciscolib-quiz',QS);
function qzScore(){g('clQzOk').textContent=QS.ok;g('clQzNo').textContent=QS.no;store('tssr2-ciscolib-quiz',QS)}
function qzNext(){g('clQzForm').hidden=false;const c=g('clQzCat').value,pool=QZ.filter(l=>c==='err'?ERR[l.id]:(!c||l.f.c===c));qzMiss=false;
 if(!pool.length){qzCur=null;g('clQzQ').textContent='Aucune erreur à revoir';g('clQzD').textContent='Les commandes ratées au quiz ou marquées « À revoir » en cartes arrivent ici. Une bonne réponse du premier coup les retire.';g('clQzIn').value='';g('clQzFb').textContent='';qzScore();return}
 let n=pool[Math.floor(Math.random()*pool.length)];
 if(pool.length>1)while(n===qzCur)n=pool[Math.floor(Math.random()*pool.length)];
 qzCur=n;qzDone=false;g('clQzQ').textContent=n.d;g('clQzD').textContent='Fiche : '+n.f.t;
 const p=MODES[n.m]?.p||'#';g('clQzP').textContent=/^\(/.test(p)&&!/Cisco/.test(p)?'R1'+p:p;
 g('clQzIn').value='';g('clQzFb').className='cl-fb';g('clQzFb').textContent='';qzScore();
 const W=WHY[n.f.id];if(W&&Math.random()<.35){g('clQzForm').hidden=true;whyBox(g('clQzFb'),W[Math.floor(Math.random()*W.length)],()=>{g('clQzForm').hidden=false;g('clQzFb').innerHTML='';g('clQzIn').focus({preventScroll:true})},'Je tape la commande →')}}
g('clQzForm').addEventListener('submit',e=>{e.preventDefault();if(!qzCur)return;const v=g('clQzIn').value.trim();if(!v)return;
 if(qzDone){qzNext();return}const fb=g('clQzFb');
 if(qzCur.rx.test(v)){QS.ok++;QS.st++;qzDone=true;if(!qzMiss)errOk(qzCur.id);fb.className='cl-fb good';fb.innerHTML=`✓ Juste. Syntaxe : <code>${esc(qzCur.c)}</code>. Entrée pour la suivante.`}
 else{QS.no++;QS.st=0;if(!qzMiss){qzMiss=true;errAdd(qzCur.id)}fb.className='cl-fb bad';fb.innerHTML='✗ Pas encore. Réessaie, ou demande un indice.'}qzScore()});
g('clQzHint').onclick=()=>{if(!qzCur)return;const w=qzCur.c.split(' ');g('clQzFb').className='cl-fb';g('clQzFb').innerHTML=`Commence par <code>${esc(w[0])}</code>, ${w.length} élément${w.length>1?'s':''}.`};
g('clQzShow').onclick=()=>{if(!qzCur)return;if(!qzDone){QS.st=0;qzScore();if(!qzMiss){qzMiss=true;errAdd(qzCur.id)}}qzDone=true;g('clQzFb').className='cl-fb';g('clQzFb').innerHTML=`Réponse : <code>${esc(qzCur.c)}</code> · <button class="link" data-f="${qzCur.f.id}">ouvrir la fiche</button>`};
g('clQzNext').onclick=()=>{qzNext();g('clQzIn').focus({preventScroll:true})};
g('clQzCat').onchange=qzNext;
function refreshErr(){for(const[id,l]of[['clFcCat',LINES],['clQzCat',QZ]]){const s=g(id),v=s.value;catOpts(s,l);s.value=v}}
refreshErr();
{const cnt={};SC.forEach(x=>cnt[x.f.c]=(cnt[x.f.c]||0)+1);g('clScCat').innerHTML=`<option value="">Tous les thèmes (${SC.length})</option>`+CATS.filter(c=>cnt[c[0]]).map(c=>`<option value="${c[0]}">${esc(c[1])} (${cnt[c[0]]})</option>`).join('')}
function setView(v){document.querySelectorAll('#clView button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));
 g('clLib').hidden=v!=='lib';g('clCartes').hidden=v!=='cartes';g('clQuiz').hidden=v!=='quiz';g('clScen').hidden=v!=='scen';g('clMix').hidden=v!=='mix';if(v==='mix'&&!MX)mixNew();if(v==='scen'&&!scCur)scPick();
 if(v==='cartes'&&!fcQ.length)fcBuild();if(v==='quiz'&&!qzCur)qzNext()}
renderCats();renderList();
return{get ouverte(){return g('clDet').hidden||g('clLib').hidden?'':st.cur},F:FI,CN,BY,WHY,MODES,open,match,view:setView,search:q=>search(q).res,sur:q=>{const r=search(q);return r.loose?[]:r.res},count:FI.length,scen:SC.length,why:Object.keys(WHY).length,whyBad:Object.keys(WHY).filter(id=>!BY[id])};
})();
