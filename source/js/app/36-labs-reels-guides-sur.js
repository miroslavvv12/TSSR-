/* ---------- Labs réels guidés sur machines virtuelles ----------
   Données : outils/vmlabs/labs.js (VMLABS, VM_PLAN, VM_ERR), injectées par build_entrainement.py entre les marqueurs VMLABS (début et fin).
   On fait les manipulations sur ses propres VM ; pour vérifier, on colle la sortie d'une commande de contrôle,
   comparée à des expressions régulières sur les valeurs (pas sur les libellés, qui dépendent de la langue de Windows).
   État : S.vm[id] = {ok:{n° étape:1}, done: jour, d: jour de la dernière activité}. */
/*VMLABS_DEBUT*/
/* Labs réels guidés sur machines virtuelles (rubrique « Labs sur VM »).
   Notions générales (pas dans les cours que j'ai pu lire), vérifiées dans la documentation officielle :
   Microsoft Learn (cmdlets PowerShell, wbadmin, icacls), manuel VirtualBox (Oracle), documentation Debian.
   Chaque étape : t = titre, sur = machine, faire = chemin dans les menus, ps = commandes (commentées),
   ind = indice 1 (rappel sans la commande), v = vérification {cmd, chk:[[regex, explication si absent]], ok},
   man = 1 si la vérification se fait à l'œil (bouton « Fait ✓ »), err = [[symptôme, cause et correction]]. */
var VM_PLAN = {
  reseau: 'Réseau interne VirtualBox « tssr-lan » : 192.168.10.0/24, isolé d\'Internet (comme le réseau d\'une petite entreprise).',
  domaine: 'Domaine Active Directory : tssr.lan (nom court NetBIOS : TSSR).',
  machines: [
    ['SRV-DC1', 'Windows Server 2025 (Expérience de bureau)', '192.168.10.10/24 (fixe), DNS 127.0.0.1', 'Contrôleur de domaine, DNS, DHCP, partage de fichiers, sauvegarde', '4 Go de RAM, 2 processeurs, disque 60 Go'],
    ['CLI-W11', 'Windows 11 Entreprise (évaluation)', 'Automatique (DHCP) : 192.168.10.100 à 200', 'Poste d\'un utilisateur du domaine', '4 Go de RAM, 2 processeurs, disque 64 Go'],
    ['SRV-LNX', 'Debian 13 sans interface graphique', '192.168.10.20/24 (fixe)', 'Serveur Linux administré à distance par SSH', '1 Go de RAM, 1 processeur, disque 20 Go']
  ]
};
var VM_HC = 'Notion générale (pas dans les cours que j\'ai pu lire)';
var VM_ERR = [
  [/n'est pas reconnu|is not recognized|CommandNotFoundException|command not found|commande introuvable/i, 'La commande est inconnue sur cette machine. Trois causes possibles : une faute de frappe ; le rôle ou l\'outil n\'est pas encore installé (par exemple le module Active Directory n\'existe qu\'après l\'installation du rôle) ; ou tu es sur la mauvaise machine virtuelle. Vérifie le nom de la VM dans la barre de titre.'],
  [/acc[eè]s refus[eé]|access is denied|permission non accord[ée]e|permission denied|UnauthorizedAccess/i, 'Accès refusé : la commande demande des droits d\'administrateur. Sous Windows, ferme PowerShell puis clic droit sur PowerShell → « Exécuter en tant qu\'administrateur ». Sous Linux, ajoute sudo devant la commande (ou passe en root avec su -).'],
  [/ObjectNotFound|impossible de trouver|cannot find|introuvable|n'existe pas|does not exist/i, 'Objet introuvable : le nom tapé ne correspond à rien (utilisateur, groupe, unité d\'organisation, dossier ou carte réseau). Vérifie l\'orthographe exacte, les guillemets et le chemin « OU=…,DC=tssr,DC=lan ».'],
  [/ne r[ée]pond pas aux sp[ée]cifications|does not meet the length, complexity/i, 'Mot de passe refusé : la stratégie du domaine exige au moins 7 caractères et 3 types parmi majuscules, minuscules, chiffres et symboles (ex. Tssr2026!).']
];
var VMLABS = [
{ id: 'prep', titre: 'Préparer ton labo dans VirtualBox', bloc: 1, duree: '1 h (hors téléchargements)', vms: 'Ton PC (l\'hôte)',
  but: 'Installer VirtualBox, télécharger les systèmes d\'évaluation gratuits et créer les 3 machines virtuelles branchées sur un même réseau isolé.',
  notion: { quoi: 'Un labo virtuel, c\'est plusieurs ordinateurs simulés qui tournent dans ton PC. Tu peux tout casser sans risque, revenir en arrière avec un instantané, et refaire les manipulations de l\'examen autant de fois que tu veux.',
    mots: [['Hyperviseur', 'Logiciel qui fait tourner des machines virtuelles en partageant le processeur, la mémoire et le disque du PC. VirtualBox est un hyperviseur gratuit de type 2 : il s\'installe sur Windows comme une application.'],
      ['Hôte et invité', 'L\'hôte est ton vrai PC. Un invité est une machine virtuelle qui tourne dedans, avec son propre système (Windows Server, Windows 11, Debian).'],
      ['Réseau interne', 'Mode réseau de VirtualBox où les VM branchées sur le même nom de réseau (ici « tssr-lan ») se voient entre elles, mais pas Internet ni ton PC. C\'est un petit réseau d\'entreprise isolé : aucun risque pour ta box.'],
      ['ISO', 'Fichier image d\'un DVD d\'installation. On le « met dans le lecteur » de la VM pour installer le système.'],
      ['Instantané (snapshot)', 'Photo de l\'état d\'une VM à un instant. Si une manipulation casse tout, on revient à l\'instantané en quelques secondes.']] },
  etapes: [
    { t: 'Installer VirtualBox et télécharger les ISO', sur: 'Ton PC',
      faire: ['Installe VirtualBox (site officiel virtualbox.org, version 7.x pour Windows).', 'Télécharge l\'ISO d\'évaluation de Windows Server 2025 (Microsoft Evaluation Center, gratuit 180 jours).', 'Télécharge l\'ISO d\'évaluation de Windows 11 Entreprise (Microsoft Evaluation Center) : la version Famille ne peut pas rejoindre un domaine.', 'Télécharge l\'ISO « netinst » de Debian 13 (debian.org).', 'Vérifie la place : il faut environ 150 Go libres et idéalement 16 Go de RAM sur ton PC.'],
      ind: 'Tout est gratuit et légal : ce sont des versions d\'évaluation. Range les 3 fichiers .iso dans un même dossier, par exemple Documents\\ISO.',
      man: 1,
      err: [['VirtualBox affiche une erreur VT-x / AMD-V au démarrage d\'une VM', 'La virtualisation du processeur est désactivée dans le BIOS/UEFI du PC. Redémarre, entre dans le BIOS (souvent F2 ou Suppr) et active « Intel VT-x » ou « SVM / AMD-V ».'],
        ['Les VM sont très lentes ou ne démarrent pas alors que Hyper-V est activé', 'Hyper-V et VirtualBox se gênent. Soit tu utilises Hyper-V à la place, soit tu désactives Hyper-V (Fonctionnalités de Windows).']] },
    { t: 'Créer les 3 machines virtuelles', sur: 'Ton PC (VirtualBox)',
      faire: ['VirtualBox → Nouvelle → Nom : SRV-DC1, ISO de Windows Server 2025, coche « Ignorer l\'installation sans assistance », 4096 Mo de RAM, 2 processeurs, disque de 60 Go.', 'Nouvelle → CLI-W11, ISO de Windows 11, 4096 Mo, 2 processeurs, 64 Go (VirtualBox 7 active tout seul l\'EFI et la puce TPM exigées par Windows 11).', 'Nouvelle → SRV-LNX, ISO Debian, 1024 Mo, 1 processeur, 20 Go.'],
      ps: '# Dans PowerShell sur ton PC (pas dans une VM) : liste les VM créées\n& "C:\\Program Files\\Oracle\\VirtualBox\\VBoxManage.exe" list vms',
      ind: 'Les noms doivent être exactement SRV-DC1, CLI-W11 et SRV-LNX : les labs suivants s\'en servent.',
      v: { cmd: '& "C:\\Program Files\\Oracle\\VirtualBox\\VBoxManage.exe" list vms', ok: 'Les 3 lignes "SRV-DC1", "CLI-W11" et "SRV-LNX" apparaissent.',
        chk: [[/"SRV-DC1"/i, 'La VM SRV-DC1 n\'apparaît pas : vérifie son nom dans VirtualBox (clic droit → Paramètres → Général).'], [/"CLI-W11"/i, 'La VM CLI-W11 n\'apparaît pas.'], [/"SRV-LNX"/i, 'La VM SRV-LNX n\'apparaît pas.']] },
      err: [['« VBoxManage.exe n\'est pas reconnu »', 'Le chemin est différent si VirtualBox est installé ailleurs. Garde le & et les guillemets, et adapte le dossier.']] },
    { t: 'Brancher les 3 VM sur le réseau interne « tssr-lan »', sur: 'Ton PC (VirtualBox)',
      faire: ['Pour chaque VM : Paramètres → Réseau → Carte 1 → Mode d\'accès réseau : « Réseau interne », Nom : tssr-lan.', 'Exception utile : pour SRV-LNX, laisse d\'abord la carte en « NAT » pendant l\'installation de Debian (il télécharge des paquets), tu la passeras en tssr-lan au lab 9.'],
      ps: '# Même chose en ligne de commande (VM éteintes)\n$vb = "C:\\Program Files\\Oracle\\VirtualBox\\VBoxManage.exe"\n# --nic1 intnet = carte 1 en réseau interne ; --intnet1 = nom du réseau\n& $vb modifyvm "SRV-DC1" --nic1 intnet --intnet1 "tssr-lan"\n& $vb modifyvm "CLI-W11" --nic1 intnet --intnet1 "tssr-lan"',
      ind: 'Le nom du réseau interne doit être identique sur chaque VM, à la lettre près : deux noms différents = deux réseaux séparés.',
      v: { cmd: '& "C:\\Program Files\\Oracle\\VirtualBox\\VBoxManage.exe" showvminfo "SRV-DC1" --machinereadable | Select-String "nic1=|intnet1="', ok: 'nic1="intnet" et intnet1="tssr-lan".',
        chk: [[/nic1="intnet"/i, 'La carte 1 de SRV-DC1 n\'est pas en « Réseau interne ».'], [/intnet1="tssr-lan"/i, 'Le nom du réseau interne n\'est pas « tssr-lan » (attention aux majuscules, espaces et tirets).']] },
      err: [['modifyvm refuse : « machine is locked » / VM verrouillée', 'La VM est allumée. Éteins-la complètement (pas en veille) puis recommence.']] },
    { t: 'Installer Windows Server 2025 sur SRV-DC1 et prendre un instantané', sur: 'SRV-DC1',
      faire: ['Démarre SRV-DC1 → langue Français → « Installer Windows Server » → choisis « Windows Server 2025 Standard Evaluation (Expérience de bureau) ».', 'À la fin, donne un mot de passe complexe au compte Administrateur (ex. Tssr2026!) et note-le.', 'Une fois sur le bureau : menu Périphériques → « Insérer l\'image CD des Additions invité » puis installe-les (meilleur affichage et souris fluide).', 'VM éteinte : Instantanés → Prendre « 0 - Installation propre ».'],
      ind: 'Choisis bien la version avec « Expérience de bureau » : l\'autre (Server Core) n\'a pas d\'interface graphique.',
      man: 1,
      err: [['Pas d\'interface graphique après l\'installation, seulement une fenêtre noire', 'Tu as installé la version Server Core. Réinstalle en choisissant « (Expérience de bureau) ».']] }
  ],
  recap: ['Un hyperviseur (VirtualBox) fait tourner plusieurs ordinateurs virtuels dans ton PC.', 'Le mode « Réseau interne » crée un réseau isolé : les VM se parlent entre elles, sans toucher à ton vrai réseau.', 'Un instantané permet de revenir en arrière après une erreur : prends-en un avant chaque lab.'],
  src: [['VirtualBox : Internal Networking (manuel Oracle)', 'https://docs.oracle.com/en/virtualization/virtualbox/6.0/user/network_internal.html'], ['VBoxManage modifyvm (manuel Oracle)', 'https://docs.oracle.com/en/virtualization/virtualbox/7.2/user/vboxmanage.html'], ['Évaluation gratuite de Windows Server 2025, 180 jours (Microsoft)', 'https://www.microsoft.com/evalcenter/evaluate-windows-server-2025'], ['Installer Windows Server (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/get-started/install-windows-server']] },

{ id: 'srv', titre: 'Nommer le serveur et lui donner une adresse IP fixe', bloc: 1, duree: '30 min', vms: 'SRV-DC1',
  but: 'Préparer SRV-DC1 comme un vrai serveur : un nom clair et une adresse IP qui ne change jamais.',
  notion: { quoi: 'Un serveur doit toujours être joignable au même endroit : les postes l\'appellent par son nom et son adresse. On lui donne donc une adresse IP fixe (statique), pas une adresse reçue par DHCP qui pourrait changer.',
    mots: [['Adresse IP statique', 'Adresse saisie à la main, qui ne change pas. On l\'utilise pour les serveurs, imprimantes et équipements réseau.'],
      ['Longueur de préfixe', 'Nombre de bits à 1 du masque. /24 = 255.255.255.0 : les 3 premiers nombres de l\'adresse désignent le réseau (192.168.10), le dernier la machine.'],
      ['Serveur DNS préféré', 'Adresse du serveur que la machine interroge pour traduire un nom (srv-dc1.tssr.lan) en adresse IP. Sur le futur contrôleur de domaine, ce sera lui-même : 127.0.0.1 (adresse de bouclage, « moi-même »).'],
      ['Alias d\'interface', 'Nom de la carte réseau dans Windows, souvent « Ethernet ». Les commandes PowerShell en ont besoin pour savoir quelle carte configurer.']] },
  etapes: [
    { t: 'Renommer le serveur en SRV-DC1', sur: 'SRV-DC1',
      faire: ['Gestionnaire de serveur → Serveur local → clic sur le nom de l\'ordinateur (WIN-…) → Modifier → Nom : SRV-DC1 → OK → Redémarrer.'],
      ps: '# PowerShell en administrateur sur SRV-DC1\n# Change le nom de l\'ordinateur (pris en compte au redémarrage)\nRename-Computer -NewName SRV-DC1\n# Redémarre maintenant\nRestart-Computer',
      ind: 'Le changement de nom d\'un ordinateur Windows n\'est effectif qu\'après un redémarrage.',
      v: { cmd: 'hostname', ok: 'SRV-DC1', chk: [[/\bSRV-DC1\b/i, 'Le nom affiché n\'est pas SRV-DC1. As-tu redémarré après le changement de nom ?']] },
      err: [['hostname affiche encore WIN-XXXX', 'Le serveur n\'a pas redémarré. Lance Restart-Computer puis revérifie.']] },
    { t: 'Donner l\'adresse 192.168.10.10/24 et le DNS 127.0.0.1', sur: 'SRV-DC1',
      faire: ['Touche Windows + R → tape ncpa.cpl → Entrée → clic droit sur Ethernet → Propriétés → « Protocole Internet version 4 (TCP/IPv4) » → Propriétés.', 'Utiliser l\'adresse IP suivante : 192.168.10.10, masque 255.255.255.0, passerelle vide (réseau isolé).', 'Serveur DNS préféré : 127.0.0.1 → OK.'],
      ps: '# Repère le nom exact de la carte réseau (colonne Name)\nGet-NetAdapter\n# Adresse fixe 192.168.10.10 avec un masque /24 sur la carte « Ethernet »\nNew-NetIPAddress -InterfaceAlias "Ethernet" -IPAddress 192.168.10.10 -PrefixLength 24 -AddressFamily IPv4\n# Le serveur sera son propre serveur DNS\nSet-DnsClientServerAddress -InterfaceAlias "Ethernet" -ServerAddresses 127.0.0.1',
      ind: 'Il faut 3 informations : l\'adresse, le masque (ou préfixe /24) et le serveur DNS. La passerelle reste vide sur un réseau isolé.',
      v: { cmd: 'Get-NetIPAddress -AddressFamily IPv4 | Format-List IPAddress,PrefixLength,PrefixOrigin; Get-DnsClientServerAddress -AddressFamily IPv4 | Format-List ServerAddresses',
        ok: 'IPAddress : 192.168.10.10, PrefixLength : 24, PrefixOrigin : Manual, ServerAddresses : {127.0.0.1}',
        chk: [[/IPAddress\s*:\s*192\.168\.10\.10\b/i, 'L\'adresse 192.168.10.10 n\'est pas configurée. Vérifie le nom de la carte (Get-NetAdapter) dans -InterfaceAlias.'], [/192\.168\.10\.10[\s\S]{0,80}?PrefixLength\s*:\s*24\b/i, 'Le préfixe n\'est pas /24 (masque 255.255.255.0).'], [/PrefixOrigin\s*:\s*Manual/i, 'L\'adresse n\'est pas fixe (PrefixOrigin doit valoir Manual, pas Dhcp).'], [/ServerAddresses\s*:\s*\{?127\.0\.0\.1/i, 'Le serveur DNS n\'est pas 127.0.0.1.']] },
      err: [['« Instance MSFT_NetIPAddress already exists » / l\'objet existe déjà', 'Une adresse est déjà posée sur la carte. Retire-la : Remove-NetIPAddress -InterfaceAlias "Ethernet" -IPAddress <ancienne> puis recommence.'],
        ['Adresse en 169.254.x.x', 'C\'est une adresse automatique de secours (APIPA) : aucune adresse fixe n\'a été posée et il n\'y a pas encore de DHCP. Refais l\'étape.']] }
  ],
  recap: ['Un serveur a un nom explicite et une adresse IP statique.', 'Rename-Computer puis Restart-Computer pour le nom ; New-NetIPAddress et Set-DnsClientServerAddress pour l\'adresse et le DNS.', 'Vérifications : hostname, Get-NetIPAddress, Get-DnsClientServerAddress (ou ipconfig /all).'],
  src: [['Configurer une adresse IP statique (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/networking/core-network-guide/core-network-guide'], ['New-NetIPAddress (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/nettcpip/new-netipaddress'], ['Deploy DHCP Using Windows PowerShell : renommer et adresse fixe (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/networking/technologies/dhcp/dhcp-deploy-wps']] },

{ id: 'ad', titre: 'Créer le domaine Active Directory tssr.lan', bloc: 1, duree: '45 min', vms: 'SRV-DC1',
  but: 'Transformer SRV-DC1 en contrôleur de domaine : il gérera les comptes et les ordinateurs de toute l\'entreprise.',
  notion: { quoi: 'Active Directory (AD) est l\'annuaire de Windows : une base qui contient les utilisateurs, les groupes et les ordinateurs d\'une entreprise. Un seul compte permet alors de se connecter sur n\'importe quel poste, et l\'administrateur gère tout depuis le serveur.',
    mots: [['AD DS', 'Active Directory Domain Services : le rôle Windows Server qui fournit l\'annuaire.'],
      ['Domaine', 'Ensemble d\'utilisateurs et d\'ordinateurs gérés par le même annuaire, avec un nom DNS (ici tssr.lan).'],
      ['Forêt', 'Le plus haut niveau d\'Active Directory : un ou plusieurs domaines. Créer le premier domaine crée aussi la forêt.'],
      ['Contrôleur de domaine (DC)', 'Serveur qui héberge l\'annuaire et vérifie les mots de passe à chaque connexion.'],
      ['Promotion', 'Le fait de transformer un serveur en contrôleur de domaine.'],
      ['Mot de passe DSRM', 'Mot de passe du mode de restauration des services d\'annuaire : sert à réparer l\'annuaire en cas de panne. À noter précieusement.']] },
  etapes: [
    { t: 'Installer le rôle AD DS', sur: 'SRV-DC1',
      faire: ['Gestionnaire de serveur → Gérer → Ajouter des rôles et fonctionnalités → Suivant jusqu\'à Rôles → coche « Services AD DS » → Ajouter des fonctionnalités → Suivant → Installer.'],
      ps: '# Installe le rôle AD DS et ses outils d\'administration (console, module PowerShell)\nInstall-WindowsFeature -Name AD-Domain-Services -IncludeManagementTools',
      ind: 'Installer le rôle ne crée pas encore le domaine : c\'est l\'étape suivante (la promotion).',
      v: { cmd: 'Get-WindowsFeature AD-Domain-Services | Format-List Name,InstallState', ok: 'InstallState : Installed',
        chk: [[/InstallState\s*:\s*Installed/i, 'Le rôle n\'est pas installé (InstallState doit valoir Installed).']] },
      err: [] },
    { t: 'Promouvoir le serveur : nouvelle forêt tssr.lan', sur: 'SRV-DC1',
      faire: ['Drapeau jaune du Gestionnaire de serveur → « Promouvoir ce serveur en contrôleur de domaine ».', 'Ajouter une nouvelle forêt → Nom de domaine racine : tssr.lan → Suivant.', 'Laisse les niveaux fonctionnels par défaut, coche Serveur DNS, saisis le mot de passe DSRM → Suivant (ignore l\'avertissement sur la délégation DNS) → Nom NetBIOS : TSSR → Installer. Le serveur redémarre seul.'],
      ps: '# Crée la forêt et le domaine tssr.lan (DNS installé par défaut)\n# Le mot de passe DSRM est demandé deux fois, en masqué\nInstall-ADDSForest -DomainName tssr.lan -DomainNetbiosName TSSR\n# Réponds O (Oui) : le serveur redémarre à la fin',
      ind: 'Après le redémarrage, connecte-toi en TSSR\\Administrateur (même mot de passe qu\'avant) : le compte local est devenu le compte du domaine.',
      v: { cmd: 'Get-ADDomain | Format-List DNSRoot,NetBIOSName; Get-Service NTDS,DNS | Format-Table Name,Status',
        ok: 'DNSRoot : tssr.lan, NetBIOSName : TSSR, services NTDS et DNS Running',
        chk: [[/DNSRoot\s*:\s*tssr\.lan/i, 'Le domaine tssr.lan n\'existe pas (ou la commande a été lancée avant la fin de la promotion).'], [/NetBIOSName\s*:\s*TSSR\b/i, 'Le nom NetBIOS n\'est pas TSSR.'], [/NTDS\s+Running/i, 'Le service de l\'annuaire (NTDS) ne tourne pas.'], [/DNS\s+Running/i, 'Le service DNS ne tourne pas.']] },
      err: [['Avertissement « Impossible de créer une délégation pour ce serveur DNS »', 'Normal sur un réseau isolé : il n\'existe pas de zone parente « lan ». Ignore-le.'],
        ['Échec des vérifications : l\'adresse IP est dynamique', 'Le lab 2 n\'est pas fini : le contrôleur de domaine doit avoir une adresse IP fixe.'],
        ['Le mot de passe Administrateur local est refusé', 'Le compte Administrateur local doit avoir un mot de passe complexe avant la promotion (net user Administrateur * pour le changer).']] },
    { t: 'Vérifier que le DNS du domaine répond', sur: 'SRV-DC1',
      faire: ['Outils → DNS → SRV-DC1 → Zones de recherche directes → tssr.lan : un enregistrement (A) srv-dc1 → 192.168.10.10 doit exister.'],
      ps: '# Demande au DNS l\'adresse du serveur\nResolve-DnsName srv-dc1.tssr.lan',
      ind: 'Sans DNS, aucun poste ne trouve le domaine : c\'est la 1re chose à tester en cas de problème d\'Active Directory.',
      v: { cmd: 'Resolve-DnsName srv-dc1.tssr.lan', ok: 'Une ligne srv-dc1.tssr.lan … A … 192.168.10.10',
        chk: [[/srv-dc1\.tssr\.lan/i, 'Le nom srv-dc1.tssr.lan n\'est pas résolu.'], [/192\.168\.10\.10\b/, 'Le nom ne donne pas l\'adresse 192.168.10.10.']] },
      err: [['« Nom DNS inexistant »', 'Le DNS du serveur ne pointe pas sur lui-même. Vérifie Get-DnsClientServerAddress : 127.0.0.1 ou 192.168.10.10.']] }
  ],
  recap: ['Install-WindowsFeature AD-Domain-Services installe le rôle ; Install-ADDSForest crée la forêt, le domaine et le DNS.', 'Le 1er contrôleur de domaine utilise son propre DNS (127.0.0.1).', 'Vérifications : Get-ADDomain, services NTDS et DNS, Resolve-DnsName.'],
  src: [['Install-ADDSForest (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/addsdeployment/install-addsforest'], ['Install a New Active Directory Forest (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/identity/ad-ds/deploy/install-a-new-windows-server-2012-active-directory-forest--level-200-']] },

{ id: 'ou', titre: 'Unités d\'organisation, utilisateurs et groupes', bloc: 1, duree: '45 min', vms: 'SRV-DC1',
  but: 'Ranger l\'annuaire comme une entreprise : un dossier par service, des comptes pour Alice (Compta) et Bob (Informatique), des groupes pour donner les droits.',
  notion: { quoi: 'On ne donne jamais de droits directement à une personne : on met les personnes dans des groupes, et on donne les droits aux groupes. Quand quelqu\'un change de service, on change juste ses groupes.',
    mots: [['Unité d\'organisation (OU)', 'Dossier de l\'annuaire où l\'on range utilisateurs, groupes et ordinateurs (ex. un par service). On peut y appliquer des stratégies de groupe (GPO).'],
      ['Nom distinctif (DN)', 'Chemin complet d\'un objet dans l\'annuaire, du plus précis au plus général : OU=Compta,DC=tssr,DC=lan.'],
      ['Groupe global (GG)', 'Groupe qui rassemble des utilisateurs du domaine, en général par service ou par métier (GG_Compta).'],
      ['Groupe de domaine local (DL)', 'Groupe qui reçoit une permission sur une ressource (DL_Compta_M = « modifier le partage Compta »). On y met des groupes globaux.'],
      ['AGDLP', 'Méthode classique : les comptes (Accounts) vont dans des groupes Globaux, mis dans des groupes de Domaine Local, qui reçoivent les Permissions.'],
      ['SamAccountName', 'Identifiant de connexion court (alice.martin), utilisé dans TSSR\\alice.martin.']] },
  etapes: [
    { t: 'Créer les OU Compta et Informatique', sur: 'SRV-DC1',
      faire: ['Outils → Utilisateurs et ordinateurs Active Directory → clic droit tssr.lan → Nouveau → Unité d\'organisation → Compta. Même chose pour Informatique.'],
      ps: '# Une OU par service, à la racine du domaine tssr.lan\nNew-ADOrganizationalUnit -Name "Compta" -Path "DC=tssr,DC=lan"\nNew-ADOrganizationalUnit -Name "Informatique" -Path "DC=tssr,DC=lan"',
      ind: 'Le chemin de la racine du domaine tssr.lan s\'écrit DC=tssr,DC=lan (un DC par morceau du nom).',
      v: { cmd: 'Get-ADOrganizationalUnit -Filter * | Format-Table Name,DistinguishedName',
        ok: 'OU=Compta,DC=tssr,DC=lan et OU=Informatique,DC=tssr,DC=lan',
        chk: [[/OU=Compta,DC=tssr,DC=lan/i, 'L\'OU Compta n\'est pas à la racine de tssr.lan.'], [/OU=Informatique,DC=tssr,DC=lan/i, 'L\'OU Informatique n\'est pas à la racine de tssr.lan.']] },
      err: [['« An attempt was made to add an object to the directory with a name that is already in use »', 'L\'OU existe déjà : rien à refaire.']] },
    { t: 'Créer Alice (Compta) et Bob (Informatique)', sur: 'SRV-DC1',
      faire: ['Clic droit sur l\'OU Compta → Nouveau → Utilisateur → Prénom Alice, Nom Martin, Nom d\'ouverture de session alice.martin → mot de passe (ex. Tssr2026!), décoche « doit changer le mot de passe » pour le lab → Terminer.', 'Même chose dans Informatique : Bob Durand, bob.durand.'],
      ps: '# Le mot de passe est demandé en masqué (Read-Host -AsSecureString)\n$mdp = Read-Host -AsSecureString "Mot de passe des comptes"\n# -Enabled $true : le compte est actif dès sa création\nNew-ADUser -Name "Alice Martin" -GivenName Alice -Surname Martin -SamAccountName alice.martin -UserPrincipalName alice.martin@tssr.lan -Path "OU=Compta,DC=tssr,DC=lan" -AccountPassword $mdp -Enabled $true\nNew-ADUser -Name "Bob Durand" -GivenName Bob -Surname Durand -SamAccountName bob.durand -UserPrincipalName bob.durand@tssr.lan -Path "OU=Informatique,DC=tssr,DC=lan" -AccountPassword $mdp -Enabled $true',
      ind: 'Sans mot de passe ou sans -Enabled $true, le compte est créé mais désactivé.',
      v: { cmd: 'Get-ADUser -Filter * -SearchBase "DC=tssr,DC=lan" | Where-Object { $_.DistinguishedName -like "*OU=*" } | Format-List SamAccountName,Enabled,DistinguishedName',
        ok: 'SamAccountName : alice.martin, Enabled : True, DistinguishedName : CN=Alice Martin,OU=Compta,… (et de même pour bob.durand dans Informatique)',
        chk: [[/alice\.martin\s+Enabled\s*:\s*True\s+DistinguishedName\s*:\s*CN=[^\n]*OU=Compta,DC=tssr,DC=lan/i, 'alice.martin manque, est désactivée (Enabled False) ou n\'est pas dans l\'OU Compta.'], [/bob\.durand\s+Enabled\s*:\s*True\s+DistinguishedName\s*:\s*CN=[^\n]*OU=Informatique,DC=tssr,DC=lan/i, 'bob.durand manque, est désactivé ou n\'est pas dans l\'OU Informatique.']] },
      err: [['Enabled False', 'Le compte est désactivé : Enable-ADAccount alice.martin (il faut d\'abord un mot de passe conforme).']] },
    { t: 'Créer les groupes et appliquer AGDLP', sur: 'SRV-DC1',
      faire: ['Clic droit sur Compta → Nouveau → Groupe → GG_Compta, étendue Globale, type Sécurité. Dans Informatique : GG_Informatique (Globale).', 'Dans Compta : DL_Compta_M, étendue Domaine local, type Sécurité.', 'Ouvre GG_Compta → Membres → Ajouter alice.martin ; GG_Informatique → bob.durand ; DL_Compta_M → GG_Compta.'],
      ps: '# Groupes globaux = les personnes, par service\nNew-ADGroup -Name GG_Compta -GroupScope Global -GroupCategory Security -Path "OU=Compta,DC=tssr,DC=lan"\nNew-ADGroup -Name GG_Informatique -GroupScope Global -GroupCategory Security -Path "OU=Informatique,DC=tssr,DC=lan"\n# Groupe de domaine local = la permission « modifier » sur le futur partage Compta\nNew-ADGroup -Name DL_Compta_M -GroupScope DomainLocal -GroupCategory Security -Path "OU=Compta,DC=tssr,DC=lan"\n# A → G → DL\nAdd-ADGroupMember -Identity GG_Compta -Members alice.martin\nAdd-ADGroupMember -Identity GG_Informatique -Members bob.durand\nAdd-ADGroupMember -Identity DL_Compta_M -Members GG_Compta',
      ind: 'Ordre AGDLP : l\'utilisateur entre dans le groupe global, le groupe global entre dans le groupe de domaine local. Jamais l\'inverse.',
      v: { cmd: 'Get-ADGroupMember GG_Compta | Format-Table SamAccountName; Get-ADGroupMember DL_Compta_M | Format-Table SamAccountName; Get-ADGroup -Filter "Name -like \'*_*\'" | Format-Table Name,GroupScope',
        ok: 'alice.martin dans GG_Compta ; GG_Compta dans DL_Compta_M ; DL_Compta_M DomainLocal, GG_ Global',
        chk: [[/alice\.martin/i, 'alice.martin n\'est pas membre de GG_Compta.'], [/^\s*GG_Compta\s*$/im, 'GG_Compta n\'est pas membre de DL_Compta_M.'], [/DL_Compta_M\s+DomainLocal/i, 'DL_Compta_M n\'existe pas ou n\'a pas l\'étendue Domaine local.'], [/GG_Compta\s+Global/i, 'GG_Compta n\'existe pas ou n\'est pas global.'], [/GG_Informatique\s+Global/i, 'GG_Informatique n\'existe pas ou n\'est pas global.']] },
      err: [['Impossible d\'ajouter GG_Compta dans DL_Compta_M', 'Vérifie les étendues : un groupe global peut entrer dans un domaine local, pas l\'inverse.']] }
  ],
  recap: ['Les OU rangent l\'annuaire (et servent à appliquer les GPO).', 'AGDLP : comptes → groupes globaux → groupes de domaine local → permissions.', 'Commandes : New-ADOrganizationalUnit, New-ADUser, New-ADGroup, Add-ADGroupMember ; vérification Get-ADUser, Get-ADGroupMember.'],
  src: [['New-ADOrganizationalUnit (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/activedirectory/new-adorganizationalunit'], ['New-ADUser (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/activedirectory/new-aduser'], ['New-ADGroup (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/activedirectory/new-adgroup'], ['Add-ADGroupMember (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/activedirectory/add-adgroupmember']] },

{ id: 'dhcp', titre: 'Installer et configurer le serveur DHCP', bloc: 1, duree: '40 min', vms: 'SRV-DC1',
  but: 'Que chaque poste reçoive tout seul une adresse, le serveur DNS et le nom du domaine.',
  notion: { quoi: 'Le DHCP distribue automatiquement la configuration réseau aux postes. Dans un domaine, un serveur DHCP Windows doit être « autorisé » dans Active Directory, sinon il refuse de distribuer des adresses (sécurité contre les faux serveurs DHCP).',
    mots: [['Étendue (scope)', 'Plage d\'adresses que le serveur peut distribuer (ici 192.168.10.100 à 200) avec son masque.'],
      ['Bail', 'Durée pendant laquelle un poste garde l\'adresse reçue (8 jours par défaut sous Windows).'],
      ['Options DHCP', 'Informations données en plus de l\'adresse : option 3 = routeur (passerelle), 6 = serveurs DNS, 15 = nom de domaine DNS.'],
      ['Autorisation dans AD', 'Inscription du serveur DHCP dans l\'annuaire : seul un serveur autorisé distribue des adresses dans le domaine.']] },
  etapes: [
    { t: 'Installer le rôle DHCP', sur: 'SRV-DC1',
      faire: ['Ajouter des rôles et fonctionnalités → coche « Serveur DHCP » → Installer.', 'Clique ensuite sur le drapeau jaune → « Terminer la configuration DHCP » → Valider (cela crée les groupes de sécurité DHCP).'],
      ps: '# Installe le rôle DHCP et sa console\nInstall-WindowsFeature DHCP -IncludeManagementTools\n# Crée les groupes locaux « Administrateurs DHCP » et « Utilisateurs DHCP »\nnetsh dhcp add securitygroups\nRestart-Service dhcpserver',
      ind: 'Comme pour AD DS : installer le rôle ne suffit pas, il faut ensuite le configurer.',
      v: { cmd: 'Get-WindowsFeature DHCP | Format-List Name,InstallState; Get-Service DHCPServer | Format-Table Name,Status',
        ok: 'InstallState : Installed et DHCPServer Running',
        chk: [[/InstallState\s*:\s*Installed/i, 'Le rôle DHCP n\'est pas installé.'], [/DHCPServer\s+Running/i, 'Le service DHCPServer ne tourne pas.']] },
      err: [] },
    { t: 'Autoriser le serveur DHCP dans Active Directory', sur: 'SRV-DC1',
      faire: ['Outils → DHCP → clic droit sur srv-dc1.tssr.lan → Autoriser → actualiser (F5) : les icônes IPv4 deviennent vertes.'],
      ps: '# Inscrit ce serveur DHCP dans l\'annuaire\nAdd-DhcpServerInDC -DnsName srv-dc1.tssr.lan -IPAddress 192.168.10.10',
      ind: 'Un serveur DHCP non autorisé dans un domaine reste muet, même avec une étendue active.',
      v: { cmd: 'Get-DhcpServerInDC', ok: '192.168.10.10   srv-dc1.tssr.lan',
        chk: [[/192\.168\.10\.10\s+srv-dc1\.tssr\.lan/i, 'Le serveur n\'apparaît pas dans la liste des serveurs DHCP autorisés.']] },
      err: [['Accès refusé à l\'autorisation', 'Il faut être Admin du domaine : connecte-toi en TSSR\\Administrateur.']] },
    { t: 'Créer l\'étendue et ses options', sur: 'SRV-DC1',
      faire: ['Console DHCP → IPv4 → Nouvelle étendue → Nom LAN TSSR → plage 192.168.10.100 à 192.168.10.200, masque 255.255.255.0.', 'Options : routeur 192.168.10.254 (adresse réservée au futur routeur), domaine parent tssr.lan, serveur DNS 192.168.10.10 → Activer l\'étendue.'],
      ps: '# Plage distribuée et masque ; l\'étendue s\'appelle 192.168.10.0\nAdd-DhcpServerv4Scope -Name "LAN TSSR" -StartRange 192.168.10.100 -EndRange 192.168.10.200 -SubnetMask 255.255.255.0\n# Options 3 (routeur), 6 (DNS) et 15 (domaine) pour cette étendue\nSet-DhcpServerv4OptionValue -ScopeId 192.168.10.0 -Router 192.168.10.254 -DnsServer 192.168.10.10 -DnsDomain tssr.lan',
      ind: 'L\'identifiant d\'une étendue est l\'adresse du réseau (192.168.10.0), pas la première adresse distribuée.',
      v: { cmd: 'Get-DhcpServerv4Scope | Format-List ScopeId,StartRange,EndRange,State; Get-DhcpServerv4OptionValue -ScopeId 192.168.10.0 | Format-Table OptionId,Value',
        ok: 'ScopeId 192.168.10.0, 100 à 200, State Active ; options 3, 6 et 15',
        chk: [[/StartRange\s*:\s*192\.168\.10\.100/i, 'Le début de plage n\'est pas 192.168.10.100.'], [/EndRange\s*:\s*192\.168\.10\.200/i, 'La fin de plage n\'est pas 192.168.10.200.'], [/State\s*:\s*Active/i, 'L\'étendue n\'est pas activée (State Inactive) : Set-DhcpServerv4Scope -ScopeId 192.168.10.0 -State Active.'], [/^\s*3\s+\{?192\.168\.10\.254/m, 'Option 3 (routeur) absente.'], [/^\s*6\s+\{?192\.168\.10\.10\b/m, 'Option 6 (serveur DNS) absente.'], [/^\s*15\s+\{?tssr\.lan/m, 'Option 15 (nom de domaine) absente.']] },
      err: [['Set-DhcpServerv4OptionValue refuse le serveur DNS « n\'est pas un serveur DNS valide »', 'La commande teste le serveur DNS. Vérifie que le service DNS tourne, ou ajoute -Force pour ne pas tester.']] }
  ],
  recap: ['DHCP : rôle installé, serveur autorisé dans AD, étendue créée et activée, options 3, 6 et 15.', 'Vérifications : Get-DhcpServerInDC, Get-DhcpServerv4Scope, Get-DhcpServerv4OptionValue ; côté poste : ipconfig /all.'],
  src: [['Deploy DHCP Using Windows PowerShell (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/networking/technologies/dhcp/dhcp-deploy-wps'], ['Quickstart: Install and configure DHCP Server (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/networking/technologies/dhcp/quickstart-install-configure-dhcp-server'], ['Add-DhcpServerInDC (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/dhcpserver/add-dhcpserverindc'], ['Set-DhcpServerv4OptionValue (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/dhcpserver/set-dhcpserverv4optionvalue']] },

{ id: 'client', titre: 'Joindre le poste Windows 11 au domaine', bloc: 0, duree: '45 min', vms: 'CLI-W11 (et SRV-DC1 allumé)',
  but: 'Installer le poste d\'Alice, vérifier qu\'il reçoit son adresse du DHCP, le joindre au domaine et ouvrir une session avec le compte d\'Alice.',
  notion: { quoi: 'Un poste « joint au domaine » fait confiance au contrôleur de domaine : n\'importe quel compte de l\'annuaire peut s\'y connecter, et les GPO s\'y appliquent. C\'est le quotidien du support utilisateurs.',
    mots: [['Jonction au domaine', 'Inscription d\'un ordinateur dans l\'annuaire. Il faut un compte autorisé (Admin du domaine) et un redémarrage.'],
      ['Compte d\'ordinateur', 'Objet créé dans l\'annuaire pour chaque poste joint (rangé par défaut dans le conteneur Computers).'],
      ['ipconfig /all', 'Commande qui affiche toute la configuration réseau : adresse, masque, passerelle, DNS, serveur DHCP, bail.'],
      ['Compte local / compte du domaine', 'Le compte local n\'existe que sur le poste ; le compte du domaine (TSSR\\alice.martin) marche sur tous les postes du domaine.']] },
  etapes: [
    { t: 'Installer Windows 11 et le renommer CLI-W11', sur: 'CLI-W11',
      faire: ['Installe Windows 11 Entreprise. Sans Internet, l\'installation propose un compte local : crée « support » avec un mot de passe.', 'Paramètres → Système → Informations système → Renommer ce PC → CLI-W11 → Redémarrer.'],
      ps: '# PowerShell en administrateur sur CLI-W11\nRename-Computer -NewName CLI-W11 -Restart',
      ind: 'Même méthode que pour le serveur au lab 2.',
      v: { cmd: 'hostname', ok: 'CLI-W11', chk: [[/\bCLI-W11\b/i, 'Le nom n\'est pas CLI-W11 : as-tu redémarré ?']] },
      err: [['L\'installation exige un compte Microsoft et Internet', 'Prends bien l\'édition Entreprise d\'évaluation ; sinon débranche le réseau pendant l\'installation pour obtenir l\'option du compte local.']] },
    { t: 'Vérifier l\'adresse reçue par DHCP', sur: 'CLI-W11',
      faire: ['Laisse la carte réseau en automatique (c\'est le réglage par défaut).', 'Invite de commandes → ipconfig /all.'],
      ps: '# Redemande une adresse au serveur DHCP si besoin\nipconfig /renew\n# Affiche toute la configuration réseau\nipconfig /all',
      ind: 'Tu dois retrouver les 3 options configurées au lab 5.',
      v: { cmd: 'ipconfig /all', ok: 'Adresse 192.168.10.1xx, serveur DNS 192.168.10.10, suffixe tssr.lan, serveur DHCP 192.168.10.10',
        chk: [[/192\.168\.10\.(1\d\d|200)\b/, 'Pas d\'adresse 192.168.10.100 à 200 : le DHCP ne répond pas (VM sur tssr-lan ? étendue active ? serveur autorisé ?).'], [/tssr\.lan/i, 'Le suffixe DNS tssr.lan (option 15) n\'est pas reçu.'], [/(DNS|Serveurs DNS)[^\n]*192\.168\.10\.10\b/i, 'Le serveur DNS 192.168.10.10 (option 6) n\'est pas reçu.']] },
      err: [['Adresse en 169.254.x.x', 'Aucun serveur DHCP n\'a répondu. Vérifie : même réseau interne tssr-lan, SRV-DC1 allumé, étendue active, serveur autorisé. Puis ipconfig /renew.']] },
    { t: 'Joindre le domaine tssr.lan', sur: 'CLI-W11',
      faire: ['Touche Windows + R → sysdm.cpl → Modifier → Membre d\'un domaine : tssr.lan → OK.', 'Identifiants : Administrateur et son mot de passe → « Bienvenue dans le domaine tssr.lan » → Redémarrer.'],
      ps: '# Joint le poste au domaine (identifiants d\'un Admin du domaine demandés) puis redémarre\nAdd-Computer -DomainName tssr.lan -Restart',
      ind: 'Le poste trouve le domaine grâce au DNS : s\'il échoue, c\'est presque toujours le serveur DNS du poste qui est faux.',
      v: { cmd: '(Get-CimInstance Win32_ComputerSystem).Domain', ok: 'tssr.lan',
        chk: [[/^\s*tssr\.lan\s*$/im, 'Le poste n\'est pas dans le domaine tssr.lan (WORKGROUP = groupe de travail).']] },
      err: [['« Impossible de contacter un contrôleur de domaine Active Directory pour le domaine tssr.lan »', 'Problème de DNS : ipconfig /all doit montrer 192.168.10.10 comme serveur DNS. Teste nslookup tssr.lan.'],
        ['Le nom de compte ou le mot de passe est incorrect', 'Utilise TSSR\\Administrateur (le compte du domaine).']] },
    { t: 'Ouvrir une session en tant qu\'Alice', sur: 'CLI-W11',
      faire: ['Écran de connexion → Autre utilisateur → TSSR\\alice.martin et son mot de passe.', 'Puis, sur SRV-DC1 : Utilisateurs et ordinateurs Active Directory → Computers : CLI-W11 apparaît.'],
      ps: '# Sur CLI-W11, session d\'Alice : qui suis-je ?\nwhoami',
      ind: 'Pour un compte du domaine, on écrit DOMAINE\\identifiant (ou identifiant@tssr.lan).',
      v: { cmd: 'whoami', ok: 'tssr\\alice.martin', chk: [[/tssr\\alice\.martin/i, 'La session ouverte n\'est pas celle d\'alice.martin du domaine TSSR.']] },
      err: [['« Le nom d\'utilisateur ou le mot de passe est incorrect »', 'Vérifie le domaine (TSSR\\), le mot de passe, et que le compte est activé (lab 4).']] }
  ],
  recap: ['Le poste reçoit sa configuration du DHCP (ipconfig /all pour vérifier).', 'La jonction au domaine dépend du DNS : le poste doit interroger 192.168.10.10.', 'Add-Computer -DomainName pour joindre ; whoami pour vérifier qui est connecté.'],
  src: [['Add-Computer (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/add-computer'], ['Rename-Computer (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/microsoft.powershell.management/rename-computer']] },

{ id: 'share', titre: 'Partage de fichiers et droits NTFS', bloc: 1, duree: '45 min', vms: 'SRV-DC1 puis CLI-W11',
  but: 'Créer le dossier partagé du service Compta : Alice peut modifier, Bob (Informatique) peut tout gérer, les autres n\'entrent pas.',
  notion: { quoi: 'Un dossier partagé a deux couches de droits : les autorisations du partage (accès par le réseau) et les autorisations NTFS (sur le disque). La plus restrictive des deux l\'emporte.',
    mots: [['Partage SMB', 'Dossier rendu accessible par le réseau, à l\'adresse \\\\SRV-DC1\\Compta (chemin UNC).'],
      ['Autorisations NTFS', 'Droits sur les fichiers et dossiers du disque : Contrôle total (F), Modification (M), Lecture et exécution (RX), Lecture (R), Écriture (W).'],
      ['Héritage', 'Un sous-dossier reçoit automatiquement les droits de son dossier parent. On peut le couper pour mettre des droits propres.'],
      ['(OI)(CI)', 'Dans icacls : (OI) = s\'applique aux fichiers, (CI) = aux sous-dossiers. (OI)(CI) = ce dossier, ses sous-dossiers et ses fichiers.'],
      ['icacls', 'Commande Windows qui affiche et modifie les autorisations NTFS.']] },
  etapes: [
    { t: 'Créer le dossier et le partage Compta', sur: 'SRV-DC1',
      faire: ['Explorateur → C:\\ → nouveau dossier Partages → dedans, dossier Compta.', 'Clic droit sur Compta → Propriétés → Partage → Partage avancé → Partager ce dossier → Autorisations : retire « Tout le monde », ajoute DL_Compta_M (Modifier) et GG_Informatique (Contrôle total).'],
      ps: '# Crée le dossier (et Partages s\'il n\'existe pas)\nNew-Item -ItemType Directory -Path C:\\Partages\\Compta\n# Partage « Compta » : modifier pour DL_Compta_M, contrôle total pour GG_Informatique\nNew-SmbShare -Name Compta -Path C:\\Partages\\Compta -ChangeAccess "TSSR\\DL_Compta_M" -FullAccess "TSSR\\GG_Informatique"',
      ind: 'Le droit du partage se donne au groupe de domaine local (le « DL » d\'AGDLP).',
      v: { cmd: 'Get-SmbShareAccess Compta | Format-Table AccountName,AccessControlType,AccessRight',
        ok: 'TSSR\\DL_Compta_M Allow Change et TSSR\\GG_Informatique Allow Full',
        chk: [[/TSSR\\DL_Compta_M\s+Allow\s+Change/i, 'DL_Compta_M n\'a pas le droit Modifier (Change) sur le partage.'], [/TSSR\\GG_Informatique\s+Allow\s+Full/i, 'GG_Informatique n\'a pas le Contrôle total (Full) sur le partage.']] },
      err: [['« No mapping between account names and security IDs » / mappage impossible', 'Nom de groupe inconnu : vérifie l\'orthographe et le préfixe TSSR\\ (lab 4).']] },
    { t: 'Poser les droits NTFS avec icacls', sur: 'SRV-DC1',
      faire: ['Clic droit sur Compta → Propriétés → Sécurité → Avancé → Désactiver l\'héritage → « Convertir en autorisations explicites ».', 'Supprime « Utilisateurs (SRV-DC1\\Utilisateurs) ». Ajoute DL_Compta_M : Modification ; GG_Informatique : Contrôle total.'],
      ps: '# Coupe l\'héritage en gardant une copie des droits actuels (d = copier)\nicacls C:\\Partages\\Compta /inheritance:d\n# Retire le groupe Utilisateurs (son identifiant fixe S-1-5-32-545, valable en français comme en anglais)\nicacls C:\\Partages\\Compta /remove "*S-1-5-32-545"\n# Modification pour le service Compta, contrôle total pour l\'informatique, hérités par tout le contenu\nicacls C:\\Partages\\Compta /grant "TSSR\\DL_Compta_M:(OI)(CI)M"\nicacls C:\\Partages\\Compta /grant "TSSR\\GG_Informatique:(OI)(CI)F"',
      ind: 'Les deux couches doivent autoriser : partage (étape 1) ET NTFS (cette étape).',
      v: { cmd: 'icacls C:\\Partages\\Compta', ok: 'TSSR\\DL_Compta_M:(OI)(CI)(M) et TSSR\\GG_Informatique:(OI)(CI)(F), plus de BUILTIN\\Utilisateurs',
        chk: [[/TSSR\\DL_Compta_M:\(OI\)\(CI\)\(M\)/i, 'DL_Compta_M n\'a pas Modification (M) héritée par les fichiers et sous-dossiers.'], [/TSSR\\GG_Informatique:\(OI\)\(CI\)\(F\)/i, 'GG_Informatique n\'a pas le Contrôle total (F) hérité.'], [/^(?![\s\S]*(BUILTIN|AUTORITE NT)\\(Utilisateurs|Users):)/i, 'Le groupe Utilisateurs a encore des droits : tout le monde pourrait lire le dossier.']] },
      err: [['Le groupe Utilisateurs revient avec (I) devant', 'L\'héritage n\'est pas coupé : (I) = droit hérité. Lance d\'abord /inheritance:d.']] },
    { t: 'Tester depuis le poste : Alice oui, Bob oui, un autre compte non', sur: 'CLI-W11',
      faire: ['Session d\'Alice : Explorateur → \\\\SRV-DC1\\Compta → crée un fichier test-alice.txt : ça marche.', 'Crée sur SRV-DC1 un 3e compte (ex. claire.petit dans Informatique, sans groupe) et essaie avec lui : accès refusé.'],
      ps: '# Dans la session d\'Alice sur CLI-W11\nNew-Item -Path \\\\SRV-DC1\\Compta\\test-alice.txt -ItemType File\nGet-ChildItem \\\\SRV-DC1\\Compta',
      ind: 'Les groupes d\'un utilisateur sont lus à l\'ouverture de session : après un changement de groupe, il faut se déconnecter puis se reconnecter.',
      v: { cmd: 'Get-ChildItem \\\\SRV-DC1\\Compta', ok: 'test-alice.txt apparaît', chk: [[/test-alice\.txt/i, 'Le fichier test-alice.txt n\'apparaît pas dans le partage.']] },
      err: [['Alice a « Accès refusé » alors que tout semble bon', 'Elle était connectée avant d\'être ajoutée au groupe : déconnexion puis reconnexion. Vérifie aussi whoami /groups.']] }
  ],
  recap: ['Partage = accès réseau ; NTFS = accès disque ; le plus restrictif gagne.', 'New-SmbShare et Get-SmbShareAccess pour le partage ; icacls pour NTFS : (OI)(CI) = hérité par tout le contenu, M = modification, F = contrôle total.', 'Toujours tester avec un vrai compte utilisateur, pas avec l\'administrateur.'],
  src: [['New-SmbShare (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/smbshare/new-smbshare'], ['icacls (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/administration/windows-commands/icacls'], ['cacls : signification de (OI)(CI) (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/administration/windows-commands/cacls']] },

{ id: 'gpo', titre: 'Stratégie de groupe (GPO) pour le service Compta', bloc: 1, duree: '40 min', vms: 'SRV-DC1 puis CLI-W11',
  but: 'Interdire le Panneau de configuration aux utilisateurs de la Compta, et vérifier que la règle s\'applique sur le poste d\'Alice.',
  notion: { quoi: 'Une GPO est un paquet de réglages que le contrôleur de domaine impose aux ordinateurs ou aux utilisateurs. On la crée une fois, on la lie à une OU, et elle s\'applique à tous les objets de cette OU.',
    mots: [['GPO', 'Group Policy Object : objet de stratégie de groupe, un ensemble de paramètres appliqués automatiquement.'],
      ['Lier une GPO', 'Attacher la GPO à un site, un domaine ou une OU : elle ne s\'applique qu\'aux objets qui s\'y trouvent.'],
      ['Configuration utilisateur / ordinateur', 'Partie utilisateur = suit la personne (s\'applique si le compte est dans l\'OU) ; partie ordinateur = suit la machine.'],
      ['gpupdate /force', 'Commande qui force le poste à relire tout de suite les GPO (sinon environ toutes les 90 minutes).'],
      ['gpresult /r', 'Commande qui affiche les GPO réellement appliquées à l\'ordinateur et à l\'utilisateur connecté.']] },
  etapes: [
    { t: 'Créer la GPO et la lier à l\'OU Compta', sur: 'SRV-DC1',
      faire: ['Outils → Gestion de stratégie de groupe → Forêt → Domaines → tssr.lan → clic droit sur l\'OU Compta → « Créer un objet GPO dans ce domaine, et le lier ici » → GPO_Compta_SansPanneau.'],
      ps: '# Crée la GPO puis la lie à l\'OU Compta (le | passe la GPO à la commande suivante)\nNew-GPO -Name "GPO_Compta_SansPanneau" | New-GPLink -Target "OU=Compta,DC=tssr,DC=lan" -LinkEnabled Yes',
      ind: 'Une GPO non liée ne fait rien. Elle s\'applique aux objets de l\'OU où elle est liée.',
      v: { cmd: '(Get-GPInheritance -Target "OU=Compta,DC=tssr,DC=lan").GpoLinks | Format-Table DisplayName,Enabled',
        ok: 'GPO_Compta_SansPanneau True', chk: [[/GPO_Compta_SansPanneau\s+True/i, 'La GPO n\'est pas liée (ou lien désactivé) sur l\'OU Compta.']] },
      err: [] },
    { t: 'Régler « Interdire l\'accès au Panneau de configuration »', sur: 'SRV-DC1',
      faire: ['Clic droit sur la GPO → Modifier → Configuration utilisateur → Stratégies → Modèles d\'administration → Panneau de configuration → « Interdire l\'accès au Panneau de configuration et à l\'application Paramètres du PC » → Activé.'],
      ps: '# Même réglage par la clé de registre qu\'il écrit (partie Utilisateur car HKCU)\nSet-GPRegistryValue -Name "GPO_Compta_SansPanneau" -Key "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer" -ValueName NoControlPanel -Type DWord -Value 1',
      ind: 'Le réglage est dans la partie Utilisateur : il suivra Alice sur n\'importe quel poste du domaine.',
      v: { cmd: 'Get-GPRegistryValue -Name "GPO_Compta_SansPanneau" -Key "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Policies\\Explorer" | Format-Table ValueName,Value',
        ok: 'NoControlPanel 1', chk: [[/NoControlPanel\s+1\b/i, 'Le paramètre NoControlPanel = 1 n\'est pas dans la GPO.']] },
      err: [['Get-GPRegistryValue ne trouve rien après un réglage par la console', 'Normal si tu as cliqué un autre paramètre : vérifie le chemin exact dans Modèles d\'administration → Panneau de configuration.']] },
    { t: 'Appliquer et vérifier sur le poste d\'Alice', sur: 'CLI-W11',
      faire: ['Session d\'Alice → invite de commandes → gpupdate /force, puis déconnexion et reconnexion.', 'Essaie d\'ouvrir le Panneau de configuration : un message indique que l\'opération est annulée par des restrictions.'],
      ps: '# Relit les GPO maintenant\ngpupdate /force\n# Liste les GPO appliquées (partie utilisateur)\ngpresult /r /scope user',
      ind: 'Si la GPO n\'apparaît pas, vérifie dans quelle OU est le compte d\'Alice : la GPO est liée à Compta.',
      v: { cmd: 'gpresult /r /scope user', ok: 'GPO_Compta_SansPanneau dans la liste des objets de stratégie appliqués',
        chk: [[/GPO_Compta_SansPanneau/i, 'La GPO n\'apparaît pas dans gpresult : gpupdate /force puis déconnexion/reconnexion ; Alice est-elle bien dans l\'OU Compta ?']] },
      err: [['La GPO est listée comme « Refusé (Étendue vide) »', 'La GPO ne contient aucun paramètre de la partie Utilisateur : refais l\'étape 2.']] }
  ],
  recap: ['GPO = réglages imposés ; on la lie à une OU.', 'New-GPO | New-GPLink, Set-GPRegistryValue ; côté poste gpupdate /force et gpresult /r.', 'Partie Utilisateur : s\'applique selon l\'OU du compte ; partie Ordinateur : selon l\'OU de la machine.'],
  src: [['New-GPLink (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/grouppolicy/new-gplink'], ['Set-GPRegistryValue (Microsoft Learn)', 'https://learn.microsoft.com/powershell/module/grouppolicy/set-gpregistryvalue'], ['gpresult (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/administration/windows-commands/gpresult']] },

{ id: 'lnx', titre: 'Serveur Debian administré par SSH', bloc: 1, duree: '1 h', vms: 'SRV-LNX puis CLI-W11',
  but: 'Installer un serveur Debian sans interface graphique, lui donner l\'adresse 192.168.10.20 et l\'administrer à distance depuis le poste Windows.',
  notion: { quoi: 'La plupart des serveurs Linux n\'ont pas d\'écran : on les administre à distance par SSH, une connexion chiffrée en ligne de commande.',
    mots: [['SSH', 'Secure Shell : protocole de connexion à distance chiffrée, port TCP 22. Remplace Telnet, qui envoie tout en clair.'],
      ['OpenSSH', 'Logiciel SSH libre. Le serveur (openssh-server) tourne sur Debian ; le client (ssh) est déjà installé dans Windows 11.'],
      ['/etc/network/interfaces', 'Fichier de configuration réseau classique de Debian (sans interface graphique).'],
      ['systemctl', 'Commande qui gère les services de Linux (démarrer, arrêter, voir l\'état). Sur Debian, le service SSH s\'appelle ssh.'],
      ['sudo / su -', 'sudo lance une commande en administrateur (root) ; su - ouvre une session root avec son mot de passe.']] },
  etapes: [
    { t: 'Installer Debian avec le serveur SSH', sur: 'SRV-LNX (carte réseau en NAT)',
      faire: ['Démarre SRV-LNX sur l\'ISO netinst → Install → Français → nom de machine srv-lnx, domaine tssr.lan.', 'Mot de passe root, puis un utilisateur « dimitri ».', 'Sélection des logiciels : décoche « environnement de bureau », coche « serveur SSH » et « utilitaires usuels du système ».'],
      ind: 'La carte reste en NAT pendant l\'installation : Debian télécharge des paquets sur Internet.',
      v: { cmd: 'hostname; systemctl is-active ssh', ok: 'srv-lnx puis active', chk: [[/srv-lnx/i, 'Le nom de la machine n\'est pas srv-lnx.'], [/^\s*active\s*$/m, 'Le service ssh n\'est pas actif : sudo apt install openssh-server (avec la carte en NAT) puis sudo systemctl enable --now ssh.']] },
      err: [['« sudo : commande introuvable »', 'Si tu as donné un mot de passe root à l\'installation, sudo n\'est pas installé : utilise su - (mot de passe root).']] },
    { t: 'Passer sur tssr-lan avec l\'adresse 192.168.10.20', sur: 'SRV-LNX',
      faire: ['Éteins la VM → Paramètres → Réseau → Réseau interne « tssr-lan » → redémarre.', 'Repère le nom de la carte : ip link (souvent enp0s3).', 'En root, modifie /etc/network/interfaces : remplace « iface enp0s3 inet dhcp » par les lignes ci-dessous, puis redémarre le réseau.'],
      ps: '# Contenu à mettre dans /etc/network/interfaces (nano /etc/network/interfaces)\nauto enp0s3\niface enp0s3 inet static\n    address 192.168.10.20/24\n# Puis applique (en root)\nsystemctl restart networking\n# Vérifie\nip -4 addr',
      ind: 'Le nom de la carte dans le fichier doit être exactement celui donné par ip link.',
      v: { cmd: 'ip -4 addr', ok: 'inet 192.168.10.20/24', chk: [[/inet 192\.168\.10\.20\/24/, 'L\'adresse 192.168.10.20/24 n\'est pas posée : vérifie le nom de la carte dans le fichier et relance systemctl restart networking.']] },
      err: [['systemctl restart networking échoue', 'Erreur de frappe dans le fichier : journalctl -xeu networking montre la ligne fautive.']] },
    { t: 'Se connecter en SSH depuis le poste Windows', sur: 'CLI-W11',
      faire: ['Sur CLI-W11, ouvre PowerShell (même en session d\'Alice).', 'ssh dimitri@192.168.10.20 → réponds yes à la question sur l\'empreinte → mot de passe de dimitri.', 'Une fois connecté : hostname puis who.'],
      ps: '# Connexion SSH : utilisateur@adresse\nssh dimitri@192.168.10.20\n# Sur le serveur, à distance :\nhostname\nwho',
      ind: 'La 1re connexion demande de valider l\'empreinte du serveur : c\'est la carte d\'identité du serveur, mémorisée ensuite.',
      v: { cmd: 'who', ok: 'dimitri … pts/0 … (192.168.10.1xx)', chk: [[/dimitri\s+pts\/\d+/i, 'Aucune session SSH de dimitri (les sessions SSH apparaissent en pts/0, pts/1…).'], [/192\.168\.10\.(1\d\d|200)/, 'La session ne vient pas du poste CLI-W11 (adresse 192.168.10.1xx).']] },
      err: [['« Connection timed out »', 'Les deux VM ne sont pas sur le même réseau interne, ou l\'adresse de SRV-LNX est fausse. Teste ping 192.168.10.20.'], ['« Connection refused »', 'La machine répond mais le service ssh est arrêté : sudo systemctl start ssh.']] }
  ],
  recap: ['Debian serveur : configuration réseau dans /etc/network/interfaces, appliquée par systemctl restart networking.', 'SSH (port 22) = administration à distance chiffrée ; systemctl status ssh pour l\'état du service.', 'Depuis Windows 11 : ssh utilisateur@adresse.'],
  src: [['Debian : NetworkConfiguration (wiki Debian)', 'https://wiki.debian.org/NetworkConfiguration'], ['Debian : SSH (wiki Debian)', 'https://wiki.debian.org/SSH'], ['OpenSSH pour Windows (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/administration/openssh/openssh_overview']] },

{ id: 'backup', titre: 'Sauvegarder et restaurer avec Windows Server Backup', bloc: 2, duree: '45 min', vms: 'SRV-DC1',
  but: 'Sauvegarder le dossier Compta sur un 2e disque, supprimer un fichier puis le restaurer : un PRA en miniature.',
  notion: { quoi: 'Une sauvegarde ne vaut que si on sait la restaurer. On sauvegarde sur un autre disque que les données, puis on teste la restauration d\'un fichier.',
    mots: [['Windows Server Backup', 'Fonctionnalité de Windows Server pour sauvegarder et restaurer des fichiers, des volumes ou tout le serveur. wbadmin est sa commande.'],
      ['Cible de sauvegarde', 'Endroit où est écrite la sauvegarde : un autre disque (E:) ou un partage réseau, jamais le disque sauvegardé.'],
      ['Version', 'Chaque sauvegarde porte un identifiant de date et heure (MM/JJ/AAAA-HH:MM) utilisé pour la restauration.'],
      ['Restauration', 'Remise en place de données à partir d\'une sauvegarde.'],
      ['Règle 3-2-1', 'Bonne pratique : 3 copies des données, sur 2 supports différents, dont 1 hors site.']] },
  etapes: [
    { t: 'Ajouter un 2e disque E: et installer la fonctionnalité', sur: 'SRV-DC1',
      faire: ['VM éteinte : Paramètres → Stockage → contrôleur SATA → Ajouter un disque dur → Créer, 20 Go.', 'Démarre → clic droit sur Démarrer → Gestion des disques → initialise le disque (GPT) → Nouveau volume simple → lettre E, NTFS.', 'Ajouter des rôles et fonctionnalités → Fonctionnalités → coche « Sauvegarde Windows Server ».'],
      ps: '# Installe la fonctionnalité de sauvegarde et la commande wbadmin\nInstall-WindowsFeature Windows-Server-Backup',
      ind: 'La sauvegarde doit aller sur un autre disque que celui des données.',
      v: { cmd: 'Get-WindowsFeature Windows-Server-Backup | Format-List InstallState; Get-Volume -DriveLetter E | Format-List DriveLetter,FileSystem',
        ok: 'InstallState : Installed, DriveLetter : E, FileSystem : NTFS',
        chk: [[/InstallState\s*:\s*Installed/i, 'La fonctionnalité Sauvegarde Windows Server n\'est pas installée.'], [/DriveLetter\s*:\s*E/i, 'Pas de volume E: (Gestion des disques : initialiser puis Nouveau volume simple).'], [/FileSystem\s*:\s*NTFS/i, 'Le volume E: n\'est pas formaté en NTFS.']] },
      err: [] },
    { t: 'Lancer une sauvegarde du dossier Partages', sur: 'SRV-DC1',
      faire: ['Outils → Sauvegarde Windows Server → Sauvegarde locale → Sauvegarde unique → Différentes options → Personnalisé → Ajouter des éléments → C:\\Partages → Lecteurs locaux → E: → Sauvegarde.'],
      ps: '# Sauvegarde unique de C:\\Partages vers E: (-quiet : sans question)\nwbadmin start backup -backupTarget:E: -include:C:\\Partages -quiet\n# Liste les sauvegardes disponibles et leur identifiant de version\nwbadmin get versions',
      ind: 'Note l\'identifiant de version affiché (date-heure) : il sert à restaurer.',
      v: { cmd: 'wbadmin get versions', ok: 'Une version au format MM/JJ/AAAA-HH:MM sur E:',
        chk: [[/\d{2}\/\d{2}\/\d{4}-\d{2}:\d{2}/, 'Aucune version de sauvegarde : relance wbadmin start backup et attends la fin.'], [/E:/i, 'La sauvegarde n\'est pas sur E:.']] },
      err: [['« Le volume E: ne peut pas être utilisé : il est inclus dans la sauvegarde »', 'La cible ne doit pas faire partie des éléments sauvegardés.']] },
    { t: 'Supprimer un fichier puis le restaurer', sur: 'SRV-DC1',
      faire: ['Supprime C:\\Partages\\Compta\\test-alice.txt (créé au lab 7).', 'Sauvegarde Windows Server → Récupérer → Ce serveur → choisis la date → Fichiers et dossiers → coche test-alice.txt → Emplacement d\'origine → Récupérer.'],
      ps: '# Remplace la version par celle affichée par wbadmin get versions\nwbadmin start recovery -version:12/08/2026-19:05 -itemType:File -items:C:\\Partages\\Compta\\test-alice.txt -quiet\n# Vérifie\nGet-ChildItem C:\\Partages\\Compta',
      ind: 'La restauration d\'un fichier précis se fait avec -itemType:File et le chemin complet du fichier.',
      v: { cmd: 'Get-ChildItem C:\\Partages\\Compta', ok: 'test-alice.txt est revenu', chk: [[/test-alice\.txt/i, 'Le fichier n\'est pas revenu : vérifie la version et le chemin du fichier dans la commande.']] },
      err: [['« La version de sauvegarde spécifiée est introuvable »', 'Copie exactement l\'identifiant de wbadmin get versions (format MM/JJ/AAAA-HH:MM, heure sur 24 h).']] }
  ],
  recap: ['Sauvegarde = autre support ; wbadmin start backup -backupTarget -include.', 'wbadmin get versions donne l\'identifiant de chaque sauvegarde ; wbadmin start recovery restaure.', 'Toujours tester une restauration : une sauvegarde jamais testée n\'est pas une sauvegarde fiable.'],
  src: [['wbadmin start backup (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/administration/windows-commands/wbadmin-start-backup'], ['wbadmin get versions (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/administration/windows-commands/wbadmin-get-versions'], ['wbadmin start recovery (Microsoft Learn)', 'https://learn.microsoft.com/windows-server/administration/windows-commands/wbadmin-start-recovery']] }
];
if (typeof module !== 'undefined') module.exports = { VMLABS: VMLABS, VM_PLAN: VM_PLAN, VM_ERR: VM_ERR };

/*VMLABS_FIN*/
S.vm=S.vm||{};let vmCur=null;
const vmSt=id=>S.vm[id]||(S.vm[id]={ok:{}});
const vmN=l=>{const o=(S.vm[l.id]||{}).ok||{};return l.etapes.filter((_,i)=>o[i]).length};
function vmCheck(st,txt){const res=st.v.chk.map(([r,m])=>[r.test(txt),m]);const pass=!!txt.trim()&&res.every(x=>x[0]);
  return {pass,res,glob:pass?[]:VM_ERR.filter(([r])=>r.test(txt)).map(x=>x[1])}}
function vmMark(l,i){const st=vmSt(l.id);if(st.ok[i])return;st.ok[i]=1;st.d=today();if(vmN(l)===l.etapes.length&&!st.done){st.done=today();PREUVE('vm',l.id,st.h||0)}tally('vm',true);save()}
/* Pour les missions Windows : « Fais-le en vrai » ouvre le lab sur VM correspondant */
window.VM_LABS=()=>VMLABS;window.VM_OPEN=id=>{vmCur=id;$('#navPages button[data-tab="vm"]').click()};
function vmRender(){const B=$('#vmBody');if(!B||typeof VMLABS==='undefined')return;
  if(vmCur){const l=VMLABS.find(x=>x.id===vmCur);if(l)return vmLab(B,l);vmCur=null}
  const started=VMLABS.some(l=>vmN(l));
  B.innerHTML=LabUI.tete('Labs sur machines virtuelles','Tu travailles sur de vraies machines installées sur ton PC, comme à l\'examen. Chaque étape se vérifie : tu lances une commande de contrôle sur ta VM, tu colles le résultat ici, et l\'appli te dit ce qui manque.','vmNb','Labs réussis')+`
   <details class="card pas" ${started?'':'open'}><summary><span class="exn">${svgI('map')}</span><span>Le plan de ton labo<small>${VM_PLAN.machines.length} machines, un seul réseau</small></span></summary><div class="pasc">
    <p>${typo(esc(VM_PLAN.reseau))}<br>${esc(VM_PLAN.domaine)}</p>
    <div class="ptab"><table class="vmplan"><thead><tr><th>Machine</th><th>Système</th><th>Adresse</th><th>Rôle</th><th>Ressources</th></tr></thead><tbody>${VM_PLAN.machines.map(m=>`<tr>${m.map(c=>`<td>${typo(esc(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="empty">Prends un instantané de chaque VM avant chaque lab (VirtualBox, menu Instantanés). En cas d'erreur, tu reviens en arrière en quelques secondes.</p></div></details>
   <div class="lbox" id="vmL"></div>
   <p class="foot">Les labs s'enchaînent et construisent ensemble le réseau d'une petite entreprise : fais-les dans l'ordre. Contenu hors cours, vérifié dans la documentation officielle (Microsoft Learn, manuel VirtualBox, wiki Debian).</p>`;
  LabUI.prog('vmNb',VMLABS.filter(l=>(S.vm[l.id]||{}).done).length,VMLABS.length);
  LabUI.liste($('#vmL'),'vm',VMLABS.map((l,i)=>{const n=vmN(l),st=S.vm[l.id]||{};return{at:`data-vm="${l.id}"`,n:i+1,t:l.titre,st:st.done?'ok':n?'run':'',p:n/l.etapes.length,m:(st.done?'Réussi · ':n?`${n} étape${n>1?'s':''} sur ${l.etapes.length} · `:'')+esc(l.duree)+' · '+esc(l.vms)}}));
  $$('#vmL [data-vm]').forEach(b=>b.onclick=()=>{vmCur=b.dataset.vm;vmRender();vHaut()})}
function vmLab(B,l){const idx=VMLABS.indexOf(l),st=vmSt(l.id),n=vmN(l),T=l.etapes.length,cur=l.etapes.findIndex((_,i)=>!st.ok[i]),lnx=s=>/SRV-LNX/.test(s);
  const num=i=>`<span class="exn${st.ok[i]?' ok':''}">${st.ok[i]?svgI('check'):i+1}</span>`,code=(t,k,lab)=>`<div class="cmdb"><pre>${esc(t)}</pre><button class="tb" data-cp="${k}" title="${lab}">${svgI('copy')}Copier</button></div>`;
  B.innerHTML=`<div class="bar"><button class="btn mini" id="vmBack">${svgI('left')}Tous les labs sur VM</button><span class="score">${n} étape${n>1?'s':''} sur ${T}</span></div>
  <div class="exog etroit"><div class="exol"><div class="card"><span class="eyebrow">Lab ${idx+1} · Bloc ${l.bloc+1}, ${esc(TITRE.blocs[l.bloc].court)}</span><h2 class="ptitle">${typo(esc(l.titre))}</h2><p>${typo(esc(l.but))}</p>
     <span class="track" aria-hidden="true"><i style="width:${Math.round(100*n/T)}%"></i></span>
     <nav class="exnv" aria-label="Étapes du lab">${l.etapes.map((e,i)=>`<button data-go="${i}"${i===cur?' class="cur"':''}>${num(i)}<span>${esc(e.t)}<small>${typo(esc(e.sur))}</small></span></button>`).join('')}</nav>
     <p class="empty">Durée : ${esc(l.duree)}. Machines : ${esc(l.vms)}. Lab hors cours.</p></div></div>
   <div class="exor"><details class="card pas" ${n?'':'open'}><summary><span class="exn">${svgI('book')}</span><span>La notion de ce lab<small>À lire avant de commencer</small></span></summary><div class="pasc"><p>${typo(esc(l.notion.quoi))}</p>
      <h4>Les mots à connaître</h4><dl class="solex">${l.notion.mots.map(([t,d])=>`<dt>${typo(esc(t))}</dt><dd>${typo(esc(d))}</dd>`).join('')}</dl></div></details>
    ${l.etapes.map((e,i)=>{const ok=!!st.ok[i];return `<details class="card pas vmstep${ok?' done':''}" data-i="${i}" ${i===cur?'open':''}><summary>${num(i)}<span>${esc(e.t)}<small>Sur ${esc(e.sur)}</small></span></summary><div class="pasc">
      <h4>À faire</h4><ol>${e.faire.map(x=>`<li>${typo(esc(x))}</li>`).join('')}</ol>
      <div class="actions"><button class="btn mini" data-h1>${svgI('bulb')}Indice</button>${e.ps?`<button class="btn mini" data-h2>${svgI('term')}La méthode en ligne de commande</button>`:''}</div>
      <div class="sofb" data-b1 hidden><p><b>Rappel.</b> ${esc(e.ind)}</p></div>
      ${e.ps?`<div class="sofb" data-b2 hidden><p><b>Où la taper :</b> ${lnx(e.sur)?'dans le terminal de la machine (en root, ou avec sudo devant)':/Ton PC/.test(e.sur)?'PowerShell sur ton PC (pas dans une VM)':'PowerShell lancé en administrateur (clic droit, puis Exécuter en tant qu\'administrateur)'} sur ${esc(e.sur)}. Les lignes qui commencent par # expliquent la ligne qui suit : inutile de les taper.</p>${code(e.ps,'ps','Copier la méthode')}</div>`:''}
      <h4>Vérifier mon travail</h4>
      ${e.v?`<p>1. Sur <b>${typo(esc(e.sur.replace(/ \(.*\)/,'')))}</b>, lance cette commande de contrôle :</p>${code(e.v.cmd,'v','Copier la commande de contrôle')}
       <p>2. Sélectionne tout ce qu'elle affiche, copie, et colle ici :</p>
       <textarea class="oqin" data-out aria-label="Résultat de la commande de contrôle" placeholder="Colle ici le résultat de la commande…" spellcheck="false">${esc((st.o||{})[i]||'')}</textarea>
       <div class="actions"><button class="btn primary" data-chk>Vérifier</button><button class="link" data-man>Je ne peux pas coller le résultat : je confirme que c'est fait</button></div>
       <div class="vmres" aria-live="polite"></div><p class="empty">Résultat attendu : ${esc(e.v.ok)}</p>`
      :`<p>Cette étape se vérifie à l'œil : relis la liste ci-dessus, puis confirme.</p><div class="actions"><button class="btn primary" data-man>${svgI('check')}${ok?'Fait':'C\'est fait'}</button></div>`}
      ${e.err&&e.err.length?`<details class="vmerr"><summary>Erreurs fréquentes (${e.err.length})</summary><dl class="solex">${e.err.map(([a,b])=>`<dt>${typo(esc(a))}</dt><dd>${typo(esc(b))}</dd>`).join('')}</dl></details>`:''}
     </div></details>`}).join('')}
    ${st.done?`<div class="card exfin"><h3>Lab réussi</h3><h4>Ce que tu as appris</h4><ul>${l.recap.map(x=>`<li>${typo(esc(x))}</li>`).join('')}</ul>
      <p class="empty">À l'oral, raconte-le dans l'ordre : contexte, action, vérification. Ce lab peut nourrir ton dossier professionnel, en précisant qu'il s'agit d'un labo d'entraînement.</p>
      <div class="actions">${VMLABS[idx+1]?`<button class="btn primary" id="vmNext">Lab suivant${svgI('right')}</button>`:''}<button class="btn" id="vmDp">${svgI('folder')}Ajouter à mon dossier professionnel</button></div><p class="empty" id="vmDpMsg"></p></div>`:''}
    <details class="card pas"><summary><span class="exn">${svgI('doc')}</span><span>Sources<small>${l.src.length} documentations officielles</small></span></summary><div class="pasc"><ul>${l.src.map(([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul></div></details></div></div>`;
  $('#vmBack').onclick=()=>{vmCur=null;vmRender();vHaut()};
  $$('#vmBody [data-go]').forEach(b=>b.onclick=()=>{const d=B.querySelector(`.vmstep[data-i="${b.dataset.go}"]`);d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'})});
  $$('#vmBody .vmstep').forEach(D=>{const i=+D.dataset.i,e=l.etapes[i],q=x=>D.querySelector(x);
    const aide=k=>{if(!st.done&&(st.h||0)<k){st.h=k;save()}};
    q('[data-h1]').onclick=()=>{aide(1);q('[data-b1]').hidden=false};
    if(q('[data-h2]'))q('[data-h2]').onclick=()=>{aide(2);q('[data-b1]').hidden=false;q('[data-b2]').hidden=false};
    D.querySelectorAll('[data-cp]').forEach(b=>b.onclick=async()=>{const t=b.dataset.cp==='ps'?e.ps:e.v.cmd;let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(x){}if(ok)b.innerHTML=svgI('check')+'Copié';else toast('Copie impossible ici : sélectionne le texte à la main.')});
    const done=()=>{vmMark(l,i);const sc=vY();vmRender();vHaut(sc);toast(vmSt(l.id).done&&vmN(l)===l.etapes.length?'Lab terminé : toutes les étapes sont validées.':'Étape validée')};
    const ta=q('[data-out]');
    if(ta){ta.oninput=()=>{const o=st.o||(st.o={});o[i]=ta.value.slice(0,4000);save()};
      q('[data-chk]').onclick=()=>{const r=vmCheck(e,ta.value),R=q('.vmres');
        if(!ta.value.trim()){R.innerHTML='<p class="ko">Rien n\'est collé. Lance la commande de contrôle sur ta VM, sélectionne le résultat, copie (Ctrl+C) et colle-le ici (Ctrl+V).</p>';return}
        R.innerHTML=r.res.map(([ok,m])=>ok?'':`<p class="ko">${typo(esc(m))}</p>`).join('')+r.glob.map(m=>`<p class="info">${typo(esc(m))}</p>`).join('')+(r.pass?'<p class="ok">Tout est bon : étape validée.</p>':`<p class="info">${r.res.filter(x=>x[0]).length} point${r.res.filter(x=>x[0]).length>1?'s':''} vérifié${r.res.filter(x=>x[0]).length>1?'s':''} sur ${r.res.length}. Corrige, relance la commande de contrôle et recolle le résultat. Besoin d'aide ? Ouvre « Indice », puis « La méthode en ligne de commande ».</p>`);
        if(r.pass)setTimeout(done,700)}}
    const man=q('[data-man]');if(man)man.onclick=()=>{if(st.ok[i])return;if(e.v&&!man.dataset.arm){man.dataset.arm=1;man.textContent='Confirmer : l\'étape est faite et vérifiée sur ma VM';return}done()}});
  if($('#vmDp'))$('#vmDp').onclick=()=>{S.dp=S.dp||[];if(S.dp.some(x=>x.vm===l.id)){$('#vmDpMsg').textContent='Déjà dans ton dossier professionnel (page « Dossier pro »).';return}
    S.dp.push({id:'dp'+Date.now(),vm:l.id,b:l.bloc,titre:'Labo d\'entraînement · '+l.titre,
      taches:`Objectif : ${l.but}\n`+l.etapes.map(e=>`- ${e.t} (${e.sur})`).join('\n')+'\n- Vérification de chaque étape par une commande de contrôle.',
      moyens:`Machines virtuelles VirtualBox (${l.vms}), ${/SRV-LNX/.test(l.vms)?'Debian, terminal, SSH':'Windows Server 2025, consoles d\'administration, PowerShell'}, documentation officielle.`,
      avec:'Seul, en autoformation (labo personnel).',contexte:'Labo d\'entraînement sur machines virtuelles pendant la formation TSSR.',infos:'',d:new Date().toISOString().slice(0,10)});
    save();$('#vmDpMsg').textContent='Ajouté : complète-le dans « Dossier pro » (le jury attend surtout ton travail réel en entreprise).'};
  if($('#vmNext'))$('#vmNext').onclick=()=>{vmCur=VMLABS[idx+1].id;vmRender();vHaut()}}
function dpRender(){const B=$('#dpBody'),plein=e=>DP_R.filter(([k],j)=>j<4&&(e[k]||'').trim()).length;
  if(dpCur){const e=S.dp.find(x=>x.id===dpCur);if(!e){dpCur=null;return dpRender()}
    B.innerHTML=`<div class="exob"><button class="btn mini" id="dpBack">${svgI('left')}Tous mes exemples</button><span class="empty" id="dpSaved">Enregistré automatiquement sur cet appareil.</span></div>
    ${e.sim?`<div class="dpsim">${svgI('info')}<div><b>Simulation</b><p>Cet exercice s'est passé dans une situation inventée. L'étiquette reste, et le texte copié commence par elle. Sers-t'en pour apprendre à décrire ton travail, pas comme une expérience.</p></div></div>`:''}
    <div class="card dpform"><span class="eyebrow">${e.sim?'Simulation · ':''}Bloc ${e.b+1} · ${esc(TITRE.blocs[e.b].n)}</span>
     <label><b>Titre de l'exemple</b><span>Ex. : « Mise en place d'un switch pour le service Compta »</span><input type="text" data-k="titre" value="${esc(e.titre||'')}"></label>
     <label><b>Bloc du titre</b><select data-k="b">${TITRE.blocs.map((b,i)=>`<option value="${i}" ${i===e.b?'selected':''}>Bloc ${i+1} · ${esc(b.n)}</option>`).join('')}</select></label>
     ${DP_R.map(([k,l,h])=>`<label><b>${typo(esc(l))}</b><span>${esc(h)}</span><textarea class="oqin" data-k="${k}">${esc(e[k]||'')}</textarea></label>`).join('')}
     <div class="actions"><button class="btn primary" id="dpCopy">${svgI('copy')}Copier cet exemple</button><button class="btn" id="dpDel">Supprimer</button></div></div>${e.sim?`<div class="card"><h3>Pour en faire un vrai exemple</h3><p>Refais cette intervention sur du vrai matériel : en stage, en TP ou sur tes machines virtuelles. Puis écris un nouvel exemple avec tes gestes, ton lieu, tes dates et les personnes présentes.</p><div class="actions"><button class="btn" id="dpReel">${svgI('plus')}Écrire l'exemple réel</button></div></div>`:''}`;
    if($('#dpReel'))$('#dpReel').onclick=()=>{dpCur=dpNeuf(e.b,{titre:e.titre});dpRender();vHaut()};
    $('#dpBack').onclick=()=>{dpCur=null;dpRender();vHaut()};
    $$('#dpBody [data-k]').forEach(f=>f.oninput=f.onchange=()=>{const k=f.dataset.k;e[k]=k==='b'?+f.value:f.value;if(e.sim)e.mod=1;else e.d=new Date().toISOString().slice(0,10);save();if(k==='b')$('#dpBody .eyebrow').textContent=`${e.sim?'Simulation · ':''}Bloc ${e.b+1} · ${TITRE.blocs[e.b].n}`});
    $('#dpCopy').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(dpText(e));ok=true}catch(x){}toast(ok?e.sim?'Copié, avec l\'étiquette « simulation ».':'Copié : colle-le dans le modèle officiel de ton dossier.':'Copie impossible ici : sélectionne le texte à la main.')};
    let arm=false;$('#dpDel').onclick=()=>{if(!arm){arm=true;$('#dpDel').textContent='Confirmer la suppression';return}S.dp=S.dp.filter(x=>x!==e);save();dpCur=null;dpRender()};return}
  if(!Mod.pret('labs'))Mod.quand('labs',()=>{if(S.pref.tab==='dp'&&!dpCur)dpRender()},()=>{});
  const ideas=dpIdeas(),reels=S.dp.filter(e=>!e.sim),sims=S.dp.filter(e=>e.sim).sort((a,b)=>a.b-b.b||(a.d<b.d?1:-1));
  B.innerHTML=LabUI.tete('Mon dossier professionnel','Le dossier professionnel (DP) fait partie du titre : tu y décris des exemples réels de ton travail pour chaque bloc. Le jury le lit et en parle avec toi à l\'entretien final. Écris au « je » et appuie-toi sur tes propres réalisations (stage, entreprise).')
   +`<div class="tib">${TITRE.blocs.map((b,i)=>{const L=reels.filter(e=>e.b===i);return `<div class="card"><div class="bar"><span class="eyebrow">Bloc ${i+1}</span><span class="src">${b.code}</span></div><h3>${typo(esc(b.n))}</h3>
     ${L.length?`<div class="dpl">${L.map(e=>`<button data-open="${esc(e.id)}"><b>${typo(esc(e.titre||'(sans titre)'))}</b><small>${plein(e)} rubrique${plein(e)>1?'s':''} sur 4${e.d?` · ${esc(String(e.d)).split('-').reverse().join('/')}`:''}</small></button>`).join('')}</div>`:'<p class="empty">Aucun exemple pour l\'instant.</p>'}
     <div class="actions"><button class="btn mini${L.length?'':' primary'}" data-new="${i}">${svgI('plus')}Nouvel exemple</button></div></div>`}).join('')}</div>
   <p class="empty">Chaque exemple suit les 5 rubriques du modèle officiel. Prépare-les ici, puis copie-les dans le modèle remis par ton centre de formation (vérifie avec lui la version à utiliser).</p>
   ${reels.length?`<div class="actions"><button class="btn" id="dpAll">${svgI('copy')}Copier tout mon dossier</button><button class="btn" id="dpDl">${svgI('dl')}Télécharger (.txt)</button></div>`:''}
   <div class="card" id="dpSims"><h3>Brouillons de simulation</h3><p>Chaque intervention réussie dans « L'entreprise », avec au moins 10 sur 20, arrive ici : ce que tu as testé, changé et écrit. Ils t'entraînent à raconter ton travail. Ils restent à part de ton dossier.</p>
    ${sims.length?`<div class="dpl">${sims.map(e=>`<button data-open="${esc(e.id)}"><b>${typo(esc(e.titre||'(sans titre)'))}</b><small>Simulation · bloc ${e.b+1}${e.d?` · ${esc(String(e.d)).split('-').reverse().join('/')}`:''}${e.mod?' · retouché par toi':''}</small></button>`).join('')}</div>`:'<p class="empty">Aucun pour l\'instant.</p><div class="actions"><button class="btn mini" id="dpPme">Ouvrir L\'entreprise</button></div>'}</div>
   <div class="card"><h3>Des idées pour démarrer</h3>
    ${ideas.length?`<p>Tirées des labs et des dépannages réussis dans l'appli. Ce sont aussi des simulations : le brouillon créé rejoint la liste du dessus.</p>
     <div class="dpi">${ideas.map((x,j)=>`<div><span>${esc(x.t)}<small>Bloc ${x.b+1}</small></span><button class="btn mini" data-idea="${j}">Partir de cette idée</button></div>`).join('')}</div>`
     :'<p class="empty">Réussis des labs Cisco ou Linux, ou des scénarios de dépannage : ils apparaîtront ici comme idées de départ.</p>'}</div>`;
  const mk=(b,o)=>{dpCur=o?dpSim(Object.assign({b,avec:'Personne : exercice fait seul dans l\'appli.',contexte:'Exercice de l\'application Entraînement TSSR, fait seul.'},o)):dpNeuf(b);dpRender();vHaut()};
  if($('#dpPme'))$('#dpPme').onclick=()=>navBtn('pme').click();
  $$('#dpBody [data-new]').forEach(b=>b.onclick=()=>mk(+b.dataset.new));
  $$('#dpBody [data-open]').forEach(b=>b.onclick=()=>{dpCur=b.dataset.open;dpRender();vHaut()});
  $$('#dpBody [data-idea]').forEach(b=>b.onclick=()=>{const x=ideas[+b.dataset.idea];mk(x.b,{sim:'idee:'+x.t,titre:x.t.replace(/^[^·]+· /,''),taches:x.taches,moyens:x.moyens})});
  const all=()=>reels.slice().sort((a,b)=>a.b-b.b).map(dpText).join('\n————————————\n\n');
  if($('#dpAll'))$('#dpAll').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(all());ok=true}catch(x){}toast(ok?'Tout est copié.':'Copie impossible ici : utilise « Télécharger ».')};
  if($('#dpDl'))$('#dpDl').onclick=async()=>{const st=await tssrDownload('dossier-professionnel-tssr.txt',all());if(st!=='saved')toast(tssrDlMsg(st,''))};
}

