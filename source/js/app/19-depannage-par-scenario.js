/* =========================================================
   5. DÉPANNAGE PAR SCÉNARIO
   tests : [libellé, invite, résultat affiché, utile ?, ce que le test apprend]
   cause / fix : [texte, bonne réponse ?, explication]
   ========================================================= */
S.depBest=S.depBest||{};
const THEMES={dhcp:'DHCP',ip:'Adressage IP',dns:'DNS',cablage:'Câblage',cisco:'Cisco',droits:'Droits NTFS',linux:'Linux'};
const DEP=[
{id:'dhcp-arret',theme:'dhcp',t:"Plus de réseau pour tout le service Compta",
 user:"Depuis ce matin je n'ai plus Internet ni le serveur de fichiers. Mes collègues non plus.",who:"Marc, poste PC-COMPTA-03",
 ctx:["Réseau 192.168.10.0/24, passerelle 192.168.10.254.","Le serveur SRV-DC01 (192.168.10.5) fait AD, DNS et DHCP. Étendue : .50 à .200.","Les postes sont en DHCP. Le serveur a redémarré cette nuit pour des mises à jour."],
 tests:[
  ["ipconfig sur le poste","C:\\> ipconfig",`Carte Ethernet Ethernet :

   Suffixe DNS propre à la connexion. . . :
   Adresse d'autoconfiguration IPv4 . . . : 169.254.37.12(préféré)
   Masque de sous-réseau. . . . . . . . . : 255.255.0.0
   Passerelle par défaut. . . . . . . . . :`,true,"169.254.x.x = APIPA : le poste n'a reçu aucune réponse d'un serveur DHCP. C'est l'indice principal."],
  ["Voyants de la carte et du switch","(vérification physique)",`Voyant vert allumé sur la carte et sur le port 12 du switch.
Le câble est bien clipsé des deux côtés.`,true,"Couche 1 vérifiée : câble et port fonctionnent. On peut monter d'un cran."],
  ["État du service DHCP sur SRV-DC01","PS C:\\> Get-Service DHCPServer",`Status   Name         DisplayName
------   ----         -----------
Stopped  DHCPServer   Serveur DHCP`,true,"Le service est arrêté : il n'est pas reparti après le redémarrage de cette nuit."],
  ["nslookup www.google.fr","C:\\> nslookup www.google.fr",`DNS request timed out.
    timeout was 2 seconds.
*** Le délai de la requête a expiré.`,false,"Sans adresse IP valide, aucun test DNS ne peut marcher : le DNS est une conséquence, pas la cause."],
  ["ipconfig /flushdns","C:\\> ipconfig /flushdns",`Configuration IP de Windows

Cache de résolution DNS vidé.`,false,"Vider le cache DNS ne sert à rien quand le poste n'a même pas d'adresse IP."]],
 cause:[["Le service DHCP du serveur est arrêté.",true,"Oui : les postes en DHCP sont en APIPA, le câble est bon, et Get-Service affiche « Stopped »."],
  ["Le câble réseau du poste est défectueux.",false,"Non : les voyants sont allumés, et tout le service est touché en même temps, pas un seul poste."],
  ["Le serveur DNS est mal configuré.",false,"Non : le DNS ne distribue pas d'adresses IP. Une adresse 169.254 montre que c'est le DHCP qui ne répond pas."],
  ["La carte réseau du poste est en panne.",false,"Non : plusieurs postes ont le même problème au même moment. Une panne commune vient du centre du réseau."]],
 fix:[["Démarrer le service (Start-Service DHCPServer), le laisser en démarrage automatique, puis ipconfig /renew sur les postes.",true,"Le serveur distribue de nouveau les baux ; /renew évite d'attendre que les postes redemandent seuls."],
  ["Mettre une adresse IP fixe sur chaque poste de la Compta.",false,"Ça contourne le problème et crée un risque de conflits d'adresses avec la plage DHCP (vu dans ton TP DHCP)."],
  ["Changer le câble du poste de Marc.",false,"Le câble n'est pas en cause, et ça ne réparerait pas les autres postes."],
  ["Redémarrer tous les PC.",false,"Tant que le service DHCP est arrêté, les PC repartiront en 169.254."]],
 lesson:"On part du poste (ipconfig), on vérifie la couche 1 (câble, voyants), puis on remonte vers le service. Plusieurs postes touchés en même temps = cause commune, au centre du réseau. 169.254.x.x (APIPA) = « aucun serveur DHCP ne m'a répondu ». Après le redémarrage d'un serveur, on vérifie que ses services sont repartis.",
 src:"Exercices DHCP – corrigés (APIPA) · TP DHCP sous Windows Server"},

{id:'dhcp-relais',theme:'dhcp',t:"Le nouvel étage n'obtient pas d'adresse",
 user:"On vient d'installer les PC du 2e étage : aucun n'a de réseau. Au 1er étage, tout marche.",who:"Responsable des services généraux",
 ctx:["1er étage : VLAN 10, 192.168.10.0/24, serveur DHCP SRV-DHCP1 en 192.168.10.5.","2e étage : VLAN 20, 192.168.20.0/24, relié au 1er par le routeur R1.","Hier, tu as installé SRV-DHCP2 (192.168.20.5) pour le 2e étage, sur le port Fa0/12 du switch SW2."],
 tests:[
  ["ipconfig sur un PC du 2e étage","C:\\> ipconfig",`   Adresse d'autoconfiguration IPv4 . . . : 169.254.112.7(préféré)
   Masque de sous-réseau. . . . . . . . . : 255.255.0.0
   Passerelle par défaut. . . . . . . . . :`,true,"APIPA : la demande DHCP du poste n'a reçu aucune réponse."],
  ["Étendue dans la console DHCP de SRV-DHCP2","dhcpmgmt.msc → SRV-DHCP2 → IPv4",`Étendue [192.168.20.0] 2e étage     Active
   Plage : 192.168.20.50 – 192.168.20.200
   003 Routeur : 192.168.20.254
   Baux d'adresses : (aucun)`,true,"L'étendue est bonne et active, mais n'a aucun bail : le serveur ne reçoit jamais les demandes du 2e étage."],
  ["VLAN du switch SW2","SW2# show vlan brief",`VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/9, Fa0/10, Fa0/11, Fa0/12
                                                Gi0/2
20   ETAGE2                           active    Fa0/1, Fa0/2, Fa0/3, Fa0/4
                                                Fa0/5, Fa0/6, Fa0/7, Fa0/8`,true,"Les PC sont dans le VLAN 20. Le port du serveur, Fa0/12, est resté dans le VLAN 1."],
  ["ping 192.168.20.254 depuis le 1er étage","C:\\> ping 192.168.20.254",`Réponse de 192.168.20.254 : octets=32 temps<1ms TTL=255
Réponse de 192.168.20.254 : octets=32 temps<1ms TTL=255
(4 envoyés, 4 reçus, 0 perdu)`,false,"Le routeur répond, mais ça ne dit rien sur le DHCP du 2e étage."],
  ["État du service sur SRV-DHCP1","PS C:\\> Get-Service DHCPServer",`Status   Name         DisplayName
------   ----         -----------
Running  DHCPServer   Serveur DHCP`,false,"C'est le serveur du 1er étage, et le 1er étage reçoit ses adresses : on savait qu'il tournait."]],
 cause:[["Le serveur DHCP du 2e étage n'est pas dans le même VLAN que les postes.",true,"Oui : le Discover est un broadcast, et un broadcast reste dans son VLAN. Fa0/12 est dans le VLAN 1, les postes dans le VLAN 20 : la demande n'arrive jamais au serveur."],
  ["Il manque l'étendue du 2e étage sur le serveur.",false,"Non : la console montre l'étendue 192.168.20.0, active."],
  ["Le service DHCP est arrêté sur SRV-DHCP1.",false,"Non : le 1er étage reçoit ses adresses. Et ce n'est pas ce serveur qui sert le 2e étage."],
  ["Les câbles du 2e étage sont mal branchés.",false,"Les PC prennent une adresse APIPA : le lien physique marche, c'est le DHCP qui ne répond pas."]],
 fix:[["Sur SW2, port Fa0/12 : switchport mode access, puis switchport access vlan 20",true,"Le serveur est maintenant dans le VLAN des postes : il entend leurs demandes et répond avec son étendue."],
  ["Ajouter l'étendue 192.168.20.0 sur SRV-DHCP1.",false,"Ce serveur est dans le VLAN 10 : il n'entend pas non plus les demandes du 2e étage."],
  ["Sur R1 : ip route 192.168.20.0 255.255.255.0 192.168.10.5",false,"Ce réseau est déjà directement connecté à R1. Et une route ne fait pas passer un broadcast."],
  ["Mettre les PC du 2e étage dans le VLAN 1.",false,"Ils recevraient une adresse, mais dans le VLAN par défaut, sans passerelle : le découpage du réseau serait cassé."]],
 lesson:"Un broadcast ne sort ni de son VLAN ni de son réseau. Un serveur DHCP doit donc être dans le VLAN des postes qu'il sert. Aucun bail dans une étendue active = les demandes n'arrivent pas : vérifie d'abord le VLAN du port du serveur.",
 src:"Exercices DHCP – corrigés, question 4 (broadcast et réseaux séparés) · Cours VLAN"},

{id:'passerelle',theme:'ip',t:"Le serveur de fichiers marche, Internet non",
 user:"J'ai bien mes dossiers partagés, mais aucun site web ne s'ouvre.",who:"Julie, nouvelle arrivée, poste PC-ACCUEIL-02",
 ctx:["Réseau 192.168.1.0/24. Le routeur (accès Internet) est en 192.168.1.254.","Serveur SRV01 (fichiers + DNS) : 192.168.1.10.","Le poste de Julie a été configuré à la main par un stagiaire."],
 tests:[
  ["ipconfig /all","C:\\> ipconfig /all",`   DHCP activé. . . . . . . . . . . . . . : Non
   Adresse IPv4. . . . . . . . . . . . . .: 192.168.1.37(préféré)
   Masque de sous-réseau. . . . . . . . . : 255.255.255.0
   Passerelle par défaut. . . . . . . . . : 192.168.1.1
   Serveurs DNS. . . . . . . . . . . . . .: 192.168.1.10`,true,"La passerelle est en .1, alors que le routeur est en .254."],
  ["ping 192.168.1.10 (serveur)","C:\\> ping 192.168.1.10",`Réponse de 192.168.1.10 : octets=32 temps<1ms TTL=128
(4 envoyés, 4 reçus, 0 perdu)`,true,"Le réseau local marche : câble, adresse et masque sont bons."],
  ["ping 192.168.1.1","C:\\> ping 192.168.1.1",`Réponse de 192.168.1.37 : Impossible de joindre l'hôte de destination.
(4 envoyés, 4 reçus, 0 perdu)`,true,"Personne n'a l'adresse .1 : la passerelle configurée n'existe pas. (Les « 4 reçus » sont les messages d'erreur, pas de vraies réponses.)"],
  ["ping 192.168.1.254","C:\\> ping 192.168.1.254",`Réponse de 192.168.1.254 : octets=32 temps=1 ms TTL=64
(4 envoyés, 4 reçus, 0 perdu)`,true,"Le vrai routeur répond très bien."],
  ["ipconfig /flushdns","C:\\> ipconfig /flushdns","Cache de résolution DNS vidé.",false,"Le DNS n'est pas en cause : le poste n'a même pas de chemin vers Internet."],
  ["Redémarrer le poste","(redémarrage)","Après redémarrage : les partages marchent, Internet toujours pas.",false,"Une IP fixe mal tapée reste mal tapée après un redémarrage."]],
 cause:[["La passerelle par défaut est fausse (.1 au lieu de .254).",true,"Oui : pour sortir de son réseau, le PC envoie tout à sa passerelle. Ici, elle n'existe pas."],
  ["Le serveur DNS est mauvais.",false,"Non : SRV01 est bien le DNS du réseau. Sans passerelle, même un bon DNS ne donne pas Internet."],
  ["Le masque est faux.",false,"Non : 255.255.255.0 correspond au /24 du réseau, et le serveur local répond."],
  ["Le routeur Internet est en panne.",false,"Non : 192.168.1.254 répond, et les autres postes ont Internet."]],
 fix:[["Mettre la passerelle 192.168.1.254 (ou repasser le poste en DHCP).",true,"Le PC enverra le trafic Internet au vrai routeur. Repasser en DHCP évite aussi les fautes de frappe."],
  ["Mettre le DNS 8.8.8.8.",false,"Le DNS n'est pas le problème, et le poste ne résoudrait plus les noms internes."],
  ["Changer le masque en 255.255.0.0.",false,"La configuration deviendrait fausse, et la passerelle resterait mauvaise."],
  ["Redémarrer le routeur.",false,"Le routeur marche pour tout le monde : le problème est sur le poste."]],
 lesson:"« Je joins le réseau local mais pas l'extérieur » pointe vers la passerelle. Ordre des tests : ping 127.0.0.1, ping un voisin, ping la passerelle, ping une IP Internet, puis un nom.",
 src:"Initiation aux réseaux (passerelle par défaut) · Exercices DHCP (option 003)"},

{id:'dns',theme:'dns',t:"« Internet ne marche plus »… à moitié",
 user:"Aucun site ne s'ouvre : le navigateur dit qu'il ne trouve pas l'adresse.",who:"Paul, service commercial",
 ctx:["Réseau 192.168.1.0/24, postes en DHCP, passerelle 192.168.1.254.","L'ancien serveur SRV-OLD (192.168.1.53) a été éteint vendredi. Le nouveau DNS est SRV01 (192.168.1.10)."],
 tests:[
  ["ping 8.8.8.8","C:\\> ping 8.8.8.8",`Réponse de 8.8.8.8 : octets=32 temps=14 ms TTL=117
(4 envoyés, 4 reçus, 0 perdu)`,true,"La connexion vers Internet marche : IP, passerelle et routeur sont bons."],
  ["ping www.google.fr","C:\\> ping www.google.fr","La requête Ping n'a pas pu trouver l'hôte www.google.fr. Vérifiez le nom et essayez à nouveau.",true,"Avec une IP ça marche, avec un nom ça échoue : c'est la résolution de noms (DNS)."],
  ["nslookup www.google.fr","C:\\> nslookup www.google.fr",`DNS request timed out.
    timeout was 2 seconds.
Serveur :   UnKnown
Address:  192.168.1.53

*** Le délai de la requête sur UnKnown a expiré.`,true,"Le poste interroge 192.168.1.53 : l'ancien serveur, éteint."],
  ["Options de l'étendue DHCP","dhcpmgmt.msc → Étendue → Options d'étendue",`003 Routeur          192.168.1.254
006 Serveurs DNS     192.168.1.53
015 Nom de domaine   entreprise.local`,true,"L'option 006 donne encore l'ancien DNS à tous les postes."],
  ["tracert 8.8.8.8","C:\\> tracert 8.8.8.8",`  1    <1 ms    <1 ms    <1 ms  192.168.1.254
  2     3 ms     3 ms     3 ms  80.10.x.x
  …
  9    14 ms    14 ms    14 ms  dns.google [8.8.8.8]

Itinéraire déterminé.`,false,"On savait déjà que 8.8.8.8 répondait : le chemin n'apporte rien de plus."],
  ["Changer le câble","(remplacement du câble)","Même problème avec un câble neuf.",false,"Le ping vers 8.8.8.8 marchait : la couche 1 n'était pas en cause."]],
 cause:[["Les postes reçoivent par DHCP l'adresse d'un serveur DNS éteint.",true,"Oui : l'option 006 pointe toujours vers SRV-OLD. Les IP marchent, les noms non."],
  ["La passerelle est fausse.",false,"Non : ping 8.8.8.8 passe, donc la passerelle fait son travail."],
  ["Le cache DNS du poste est abîmé.",false,"Non : nslookup interroge directement le serveur, qui ne répond pas. Le cache n'y est pour rien."],
  ["Le site www.google.fr est en panne.",false,"Non : aucun site ne marche, et c'est le serveur DNS qui ne répond pas."]],
 fix:[["Mettre 192.168.1.10 dans l'option 006 de l'étendue, puis ipconfig /renew sur les postes.",true,"Tous les postes recevront le bon DNS à leur prochain bail ; /renew l'applique tout de suite."],
  ["ipconfig /flushdns sur chaque poste.",false,"Le poste continuerait d'interroger un serveur éteint."],
  ["Rallumer SRV-OLD pour toujours.",false,"Ça cache l'erreur de configuration et garde en service un serveur censé être retiré."],
  ["Taper 192.168.1.10 à la main sur chaque poste.",false,"Ça marcherait, mais poste par poste. La bonne correction se fait une seule fois, dans le DHCP."]],
 lesson:"IP qui répond + nom qui échoue = DNS. nslookup montre quel serveur DNS le poste interroge. Quand on retire un serveur DNS, on met à jour l'option 006 de l'étendue DHCP.",
 src:"Fiches DNS et DHCP · Exercices DHCP (options)"},

{id:'masque',theme:'ip',t:"Impossible d'imprimer à l'atelier",
 user:"Depuis qu'on a refait mon PC, je n'arrive plus à imprimer sur l'imprimante de l'atelier.",who:"Karim, atelier (réseau isolé, sans routeur)",
 ctx:["Réseau de l'atelier : 192.168.50.0/24, sans routeur ni passerelle.","Imprimante : 192.168.50.200. Les autres PC de l'atelier impriment normalement.","Le PC de Karim a été réinstallé hier, avec une IP fixe."],
 tests:[
  ["ipconfig","C:\\> ipconfig",`   Adresse IPv4. . . . . . . . . . . . . .: 192.168.50.20
   Masque de sous-réseau. . . . . . . . . : 255.255.255.128
   Passerelle par défaut. . . . . . . . . :`,true,"Masque /25 au lieu de /24 : pour ce PC, le réseau va seulement de 192.168.50.0 à 192.168.50.127."],
  ["ping 192.168.50.200","C:\\> ping 192.168.50.200",`PING : échec de la transmission. Défaillance générale.
(4 envoyés, 0 reçus, 100 % perte)`,true,"Le PC croit que .200 est dans un autre réseau ; sans passerelle, il ne sait pas où l'envoyer."],
  ["ping 192.168.50.200 depuis un autre PC","C:\\> ping 192.168.50.200   (sur PC-ATELIER-02)","Réponse de 192.168.50.200 : octets=32 temps=2 ms TTL=64",true,"L'imprimante va bien : le problème vient du PC de Karim."],
  ["ping 192.168.50.30 (voisin)","C:\\> ping 192.168.50.30","Réponse de 192.168.50.30 : octets=32 temps<1ms TTL=128",true,".30 est dans la moitié basse (.0 à .127) : il reste joignable. Le câble est bon."],
  ["Réinstaller le pilote de l'imprimante","(réinstallation du pilote)","Pilote réinstallé. L'impression échoue toujours : « Imprimante hors connexion ».",false,"Le pilote n'y peut rien : le PC n'arrive même pas à pinguer l'imprimante."],
  ["nslookup imp-atelier","C:\\> nslookup imp-atelier","*** UnKnown ne parvient pas à trouver imp-atelier : No response from server",false,"L'atelier n'a pas de DNS et on utilise l'adresse IP : le DNS n'est pas la piste."]],
 cause:[["Le masque du PC est faux : /25 au lieu de /24.",true,"Oui : avec 255.255.255.128, le réseau du PC s'arrête à .127. L'imprimante (.200) est « ailleurs » pour lui."],
  ["L'imprimante est en panne.",false,"Non : un autre PC la pingue sans problème."],
  ["Il manque une passerelle.",false,"L'atelier n'a pas de routeur. Avec le bon masque, le PC et l'imprimante sont dans le même réseau et n'en ont pas besoin."],
  ["Le câble est défectueux.",false,"Non : le voisin en .30 répond."]],
 fix:[["Remettre le masque 255.255.255.0 sur le PC.",true,"Le PC retrouve le réseau 192.168.50.0/24 et parle directement à l'imprimante."],
  ["Mettre 192.168.50.200 comme passerelle.",false,"Une imprimante n'est pas un routeur : il faut corriger le masque."],
  ["Changer l'adresse de l'imprimante en 192.168.50.100.",false,"Ça marcherait pour Karim, mais tous les autres postes perdraient l'imprimante."],
  ["Réinstaller Windows.",false,"Démesuré : une seule valeur est fausse."]],
 lesson:"Pour savoir si deux machines sont dans le même réseau, on calcule l'adresse réseau de chacune avec son masque. 192.168.50.20/25 → réseau .0 (de .0 à .127) ; .200 tombe dans le réseau .128. C'est exactement le calcul du Défi chrono.",
 src:"Initiation aux réseaux – adresses IP et masques · TP sous-réseaux (« même réseau ? »)"},

{id:'cable',theme:'cablage',t:"Plus de réseau après un changement de bureau",
 user:"J'ai changé de bureau, j'ai tout rebranché, et je n'ai plus de réseau du tout.",who:"Nadia, service RH",
 ctx:["Les postes sont en DHCP. Les prises murales arrivent à la baie de brassage de l'étage.","Les autres postes du bureau fonctionnent."],
 tests:[
  ["ipconfig","C:\\> ipconfig",`Carte Ethernet Ethernet :

   Statut du média. . . . . . . . . . . . : Média déconnecté
   Suffixe DNS propre à la connexion. . . :`,true,"« Média déconnecté » : Windows ne voit aucun signal sur la carte. Problème de couche 1."],
  ["Voyants de la carte réseau","(vérification physique)","Aucun voyant allumé sur la carte réseau du PC.",true,"Pas de lien physique : câble, prise murale ou port du switch."],
  ["ping 127.0.0.1","C:\\> ping 127.0.0.1","Réponse de 127.0.0.1 : octets=32 temps<1ms TTL=128",true,"La pile TCP/IP du PC fonctionne : le problème est en dehors du PC."],
  ["Autre câble, sur la prise d'à côté","(test par remplacement)","Voyant vert, et ipconfig donne 192.168.1.64 au bout de quelques secondes.",true,"Le test qui tranche : avec un autre câble et une autre prise, tout marche."],
  ["État du service DHCP","PS C:\\> Get-Service DHCPServer",`Status   Name         DisplayName
------   ----         -----------
Running  DHCPServer   Serveur DHCP`,false,"Sans lien physique, le PC ne peut même pas envoyer sa demande DHCP."],
  ["nslookup www.google.fr","C:\\> nslookup www.google.fr","*** Aucun serveur DNS disponible.",false,"On teste la couche 7 alors que la couche 1 ne passe pas : on commence toujours par le bas."]],
 cause:[["Problème physique (couche 1) : câble abîmé ou prise murale non brassée.",true,"Oui : « Média déconnecté », aucun voyant, et tout repart avec un autre câble sur une autre prise."],
  ["Le serveur DHCP ne répond pas.",false,"Non : on aurait une adresse 169.254, pas « Média déconnecté »."],
  ["Le pilote de la carte réseau est abîmé.",false,"Non : la pile réseau marche (127.0.0.1) et la carte fonctionne sur l'autre prise."],
  ["Le DNS est en panne.",false,"Non : le DNS est en couche 7 ; ici, même la couche 1 ne passe pas."]],
 fix:[["Tester le câble et la prise au testeur, faire brasser la prise dans la baie ou changer le câble.",true,"On répare la couche 1 : la prise n'est sans doute pas reliée au switch dans la baie de brassage."],
  ["Mettre une IP fixe au PC.",false,"Sans lien physique, aucune configuration IP ne peut marcher."],
  ["Réinstaller le pilote réseau.",false,"La carte fonctionne sur l'autre prise."],
  ["Redémarrer le serveur DHCP.",false,"Le serveur fonctionne pour les autres postes."]],
 lesson:"Méthode du modèle OSI : on commence par la couche 1. « Média déconnecté » = pas de lien physique. Adresse 169.254 = lien OK mais pas de réponse DHCP. Les deux messages ne disent pas du tout la même chose.",
 src:"Le câblage réseau (baie de brassage, recette) · Le modèle OSI"},

{id:'shutdown',theme:'cisco',t:"Un LAN coupé après une maintenance du routeur",
 user:"Depuis l'intervention sur le routeur hier soir, notre étage ne sort plus du réseau.",who:"Équipe du LAN 192.168.2.0/24",
 ctx:["Les PC du LAN 192.168.2.0/24 ont comme passerelle 192.168.2.254, l'interface G0/0 du routeur R2.","Hier soir, un technicien a modifié la configuration de R2."],
 tests:[
  ["ipconfig sur un PC","C:\\> ipconfig",`   Adresse IPv4. . . . . . . . . . . . . .: 192.168.2.13
   Masque de sous-réseau. . . . . . . . . : 255.255.255.0
   Passerelle par défaut. . . . . . . . . : 192.168.2.254`,true,"La configuration du PC est correcte."],
  ["ping 192.168.2.254","C:\\> ping 192.168.2.254",`Délai d'attente de la demande dépassé.
Délai d'attente de la demande dépassé.
(4 envoyés, 0 reçus, 100 % perte)`,true,"La passerelle ne répond pas : on va voir côté routeur."],
  ["show ip interface brief","R2# show ip interface brief",`Interface           IP-Address     OK? Method Status                Protocol
GigabitEthernet0/0  192.168.2.254  YES manual administratively down down
Serial0/3/0         12.0.0.1       YES manual up                    up
Serial0/3/1         11.0.0.2       YES manual up                    up`,true,"« administratively down » : l'interface a été éteinte par une commande shutdown."],
  ["show ip route","R2# show ip route",`Gateway of last resort is 12.0.0.2 to network 0.0.0.0

C    11.0.0.0/30 is directly connected, Serial0/3/1
C    12.0.0.0/30 is directly connected, Serial0/3/0
S*   0.0.0.0/0 [1/0] via 12.0.0.2`,true,"Le réseau 192.168.2.0 n'apparaît plus en « C » : son interface est éteinte."],
  ["show vlan brief","R2# show vlan brief","% Invalid input detected at '^' marker.",false,"show vlan est une commande de switch : elle n'existe pas sur ce routeur."],
  ["ipconfig /renew","C:\\> ipconfig /renew","Une erreur s'est produite lors du renouvellement de l'interface Ethernet : impossible de contacter votre serveur DHCP.",false,"La configuration du PC était bonne ; renouveler ne rallume pas le routeur."]],
 cause:[["L'interface G0/0 de R2 est éteinte (shutdown).",true,"Oui : « administratively down » = un administrateur a désactivé l'interface."],
  ["Le câble entre le switch et R2 est débranché.",false,"Un câble débranché donnerait « down / down », pas « administratively down »."],
  ["La route par défaut de R2 est fausse.",false,"Elle n'y est pour rien : les PC ne joignent même pas leur passerelle."],
  ["Les PC ont une mauvaise passerelle.",false,"Non : 192.168.2.254 est bien l'adresse de G0/0."]],
 fix:[["R2(config)# interface g0/0 puis no shutdown, et sauvegarder (copy run start).",true,"L'interface repasse up/up, le réseau revient en « C » dans la table, et la sauvegarde garde la correction après un redémarrage."],
  ["Redémarrer R2.",false,"Si le shutdown a été sauvegardé dans la startup-config, l'interface restera éteinte."],
  ["ip route 192.168.2.0 255.255.255.0 g0/0",false,"Un réseau directement connecté n'a pas besoin de route statique : il faut allumer l'interface."],
  ["Changer la passerelle des PC.",false,"Les PC sont bien configurés."]],
 lesson:"Sur un routeur, le premier réflexe est show ip interface brief. up/up = OK ; down/down = problème physique ; administratively down = shutdown. Après une correction : copy running-config startup-config.",
 src:"TP Initiation réseau (Cisco) · Routage"},

{id:'doublon-serie',theme:'cisco',t:"Le LAN de R4 ne sort plus",
 user:"Depuis le TP d'hier, le réseau 192.168.4.0 n'arrive à joindre aucun autre réseau.",who:"Binôme de TP, topologie R1 à R4",
 ctx:["Quatre routeurs reliés par des liaisons série en /30 (11.0.0.0, 12.0.0.0, 13.0.0.0, 14.0.0.0).","La liaison 14.0.0.0/30 relie R1 (S0/3/1) et R4 (S0/3/0). R4 a une route par défaut vers 14.0.0.2.","Configuration reprise de ton fichier « Sans titre.md »."],
 tests:[
  ["show ip interface brief sur R4","R4# show ip interface brief",`Interface           IP-Address     OK? Method Status   Protocol
GigabitEthernet0/0  192.168.4.254  YES manual up       up
Serial0/3/0         14.0.0.1       YES manual up       up
Serial0/3/1         13.0.0.2       YES manual up       up`,true,"Tout est up/up. Mais R4 a 14.0.0.1 sur S0/3/0…"],
  ["show ip interface brief sur R1","R1# show ip interface brief",`Interface           IP-Address     OK? Method Status   Protocol
GigabitEthernet0/0  192.168.1.254  YES manual up       up
Serial0/3/0         11.0.0.1       YES manual up       up
Serial0/3/1         14.0.0.1       YES manual up       up`,true,"… et R1 aussi a 14.0.0.1 en face : les deux bouts de la liaison ont la même adresse."],
  ["show ip route sur R4","R4# show ip route",`Gateway of last resort is 14.0.0.2 to network 0.0.0.0

C    13.0.0.0/30 is directly connected, Serial0/3/1
C    14.0.0.0/30 is directly connected, Serial0/3/0
C    192.168.4.0/25 is directly connected, GigabitEthernet0/0
S*   0.0.0.0/0 [1/0] via 14.0.0.2`,true,"La route par défaut envoie tout vers 14.0.0.2… une adresse que personne n'a."],
  ["ping 14.0.0.2 depuis R4","R4# ping 14.0.0.2",`Type escape sequence to abort.
Sending 5, 100-byte ICMP Echos to 14.0.0.2, timeout is 2 seconds:
.....
Success rate is 0 percent (0/5)`,true,"Le prochain saut de la route par défaut ne répond pas."],
  ["show vlan brief sur R4","R4# show vlan brief","% Invalid input detected at '^' marker.",false,"Commande de switch, inutile sur un routeur."],
  ["Recâbler la liaison série","(recâblage)","Même résultat après recâblage.",false,"up/up montrait déjà que les couches 1 et 2 allaient bien."]],
 cause:[["R1 et R4 ont la même adresse 14.0.0.1, et la route par défaut de R4 vise une adresse qui n'existe pas.",true,"Oui : erreur de copier-coller dans la config de R4. Personne n'a 14.0.0.2, donc R4 envoie tout dans le vide."],
  ["La liaison série est coupée.",false,"Non : les interfaces sont up/up des deux côtés."],
  ["Il manque une route statique sur R1.",false,"Le problème est sur R4 : son prochain saut n'existe pas."],
  ["Le masque /25 du LAN de R4 est faux.",false,"Le /25 limite le LAN à 126 hôtes, mais n'empêche pas d'en sortir."]],
 fix:[["Sur R4 : S0/3/0 en 14.0.0.2 255.255.255.252, et route par défaut vers 14.0.0.1 (R1). Puis sauvegarder.",true,"Chaque bout du /30 a sa propre adresse, et R4 envoie son trafic vers R1, qui existe."],
  ["Sur R4 : seulement changer S0/3/0 en 14.0.0.2.",false,"Incomplet : la route par défaut « via 14.0.0.2 » viserait alors R4 lui-même. Il faut aussi la refaire vers 14.0.0.1."],
  ["Sur R1 : ajouter ip route 192.168.4.0 255.255.255.128 14.0.0.2.",false,"14.0.0.2 n'existe pas, et le problème de sortie est sur R4."],
  ["Changer la liaison en /24.",false,"Un /30 suffit pour une liaison point à point ; le problème est l'adresse en double."]],
 lesson:"Sur une liaison /30, il n'y a que 2 adresses utilisables : une pour chaque routeur. Une route par défaut doit viser l'adresse du routeur d'en face. Bonus dans ton fichier : R3 porte le nom « R2 » (ligne HOSTNAME).",
 src:"Ton fichier « Sans titre.md » (config R1 à R4) · Routage · Sous-réseaux /30"},

{id:'partage',theme:'droits',t:"Lecture possible, enregistrement impossible",
 user:"J'ouvre les fichiers du dossier Compta, mais quand j'enregistre, Windows dit que l'accès est refusé.",who:"Sophie, membre du groupe GG_Compta",
 ctx:["Dossier D:\\Compta sur SRV01, partagé sous le nom \\\\SRV01\\Compta.","Le groupe GG_Compta doit pouvoir lire et modifier les fichiers."],
 tests:[
  ["Autorisations du partage","Propriétés de D:\\Compta → Partage → Partage avancé → Autorisations",`Tout le monde
   Contrôle total   ☐ Autoriser
   Modifier         ☐ Autoriser
   Lecture          ☑ Autoriser`,true,"Le partage ne donne que la Lecture, à tout le monde."],
  ["Onglet Sécurité (NTFS)","Propriétés de D:\\Compta → Sécurité",`Administrateurs    Contrôle total
SYSTEM             Contrôle total
GG_Compta          Modification`,true,"En NTFS, le groupe a bien Modification."],
  ["whoami /groups sur le poste de Sophie","C:\\> whoami /groups",`ENTREPRISE\\GG_Compta                 Groupe   Groupe obligatoire, Activé
ENTREPRISE\\Utilisateurs du domaine  Groupe   Groupe obligatoire, Activé`,true,"Sophie est bien dans GG_Compta : le problème n'est pas l'appartenance au groupe."],
  ["ping SRV01","C:\\> ping srv01","Réponse de 192.168.1.10 : octets=32 temps<1ms TTL=128",false,"Elle ouvre déjà les fichiers : on savait que le réseau marchait."],
  ["gpupdate /force","C:\\> gpupdate /force",`La mise à jour de la stratégie d'ordinateur s'est terminée sans erreur.
La mise à jour de la stratégie utilisateur s'est terminée sans erreur.`,false,"Les GPO ne changent pas les autorisations de ce dossier."]],
 cause:[["Le partage ne donne que la Lecture : par le réseau, c'est le droit le plus restrictif qui s'applique.",true,"Oui : partage = Lecture, NTFS = Modification. Par le réseau, Sophie a le plus restrictif des deux : Lecture."],
  ["Sophie n'est pas dans le groupe GG_Compta.",false,"Non : whoami /groups montre qu'elle en fait partie."],
  ["Il y a un « Refuser » en NTFS.",false,"Non : l'onglet Sécurité ne contient aucun refus."],
  ["Le fichier est ouvert par quelqu'un d'autre.",false,"Ça toucherait un seul fichier, pas tout le dossier."]],
 fix:[["Mettre le partage en Modifier pour le groupe (ou Contrôle total) et laisser le NTFS gérer finement.",true,"C'est la bonne pratique de ton cours : partage large, droits fins en NTFS. Sophie aura alors Modification."],
  ["Donner Contrôle total NTFS à Sophie.",false,"Le partage en Lecture limiterait toujours l'accès. Et on donne les droits à des groupes, pas à une personne."],
  ["Ajouter « Refuser » à Tout le monde.",false,"Refuser l'emporte sur tout : plus personne n'aurait accès, administrateurs compris."],
  ["Copier le dossier sur le poste de Sophie.",false,"Ça crée des copies différentes des mêmes fichiers : ce n'est pas une correction."]],
 lesson:"Par le réseau, les droits effectifs = le plus restrictif entre partage et NTFS : le partage agit comme un limiteur. On donne les droits à des groupes, jamais personne par personne. Refuser l'emporte sur tout.",
 src:"Droits NTFS et partage · TP Partage et droits NTFS"},

{id:'ssh',theme:'linux',t:"Connexion SSH refusée vers le serveur Debian",
 user:"PuTTY m'affiche « Connection refused » quand je me connecte à srv-web.",who:"Toi, technicien",
 ctx:["Serveur Debian srv-web : 192.168.1.40, avec openssh-server installé.","Hier, un collègue a fait une maintenance sur le serveur, qui a redémarré cette nuit."],
 tests:[
  ["ping 192.168.1.40","C:\\> ping 192.168.1.40","Réponse de 192.168.1.40 : octets=32 temps<1ms TTL=64",true,"Le serveur est allumé et joignable : le réseau va bien."],
  ["Tester le port 22","PS C:\\> Test-NetConnection 192.168.1.40 -Port 22",`ComputerName     : 192.168.1.40
RemotePort       : 22
PingSucceeded    : True
TcpTestSucceeded : False`,true,"Le serveur répond au ping, mais rien n'écoute sur le port 22."],
  ["systemctl status ssh (console du serveur)","root@srv-web:~# systemctl status ssh",`○ ssh.service - OpenBSD Secure Shell server
     Loaded: loaded (/lib/systemd/system/ssh.service; disabled; preset: enabled)
     Active: inactive (dead)`,true,"Le service est arrêté (inactive) et désactivé au démarrage (disabled)."],
  ["ss -tlnp (console du serveur)","root@srv-web:~# ss -tlnp",`State   Recv-Q  Send-Q  Local Address:Port  Peer Address:Port  Process
LISTEN  0       511     0.0.0.0:80          0.0.0.0:*          users:(("apache2",pid=612))`,true,"Seul le port 80 (Apache) est en écoute : pas de port 22."],
  ["Retaper le mot de passe","(nouvelle tentative)","Network error: Connection refused (avant même la demande d'identifiant).",false,"Le refus arrive avant l'authentification : le mot de passe n'est pas en cause."],
  ["ipconfig /flushdns","C:\\> ipconfig /flushdns","Cache de résolution DNS vidé.",false,"On se connecte par l'adresse IP : le DNS n'intervient pas."]],
 cause:[["Le service ssh est arrêté, et désactivé au démarrage.",true,"Oui : inactive (dead) + disabled. Après le redémarrage, il n'est pas reparti."],
  ["Le mot de passe est faux.",false,"Non : « Connection refused » arrive avant toute demande d'identifiant."],
  ["Le serveur est éteint.",false,"Non : il répond au ping."],
  ["Le câble du serveur est débranché.",false,"Non : le ping passe et le port 80 répond."]],
 fix:[["systemctl enable --now ssh (activer au démarrage et démarrer tout de suite).",true,"Le service démarre maintenant et repartira à chaque redémarrage."],
  ["systemctl start ssh, seulement.",false,"Ça marche jusqu'au prochain redémarrage : le service reste « disabled »."],
  ["apt install openssh-server",false,"Le paquet est déjà installé (« loaded ») : il faut démarrer et activer le service."],
  ["Redémarrer le serveur.",false,"Le service est désactivé : il ne repartira pas tout seul."]],
 lesson:"« Connection refused » = la machine répond, mais aucun programme n'écoute sur ce port. Sous Linux : systemctl status pour l'état d'un service, ss -tlnp pour les ports en écoute. start = maintenant ; enable = à chaque démarrage.",
 src:"Initiation à Linux · TP Linux en ligne de commande"},

{id:'conflit',theme:'dhcp',t:"Message « conflit d'adresse IP »",
 user:"Windows m'affiche un conflit d'adresse IP, et le réseau coupe sans arrêt.",who:"Léa, poste PC-ACCUEIL",
 ctx:["Réseau 192.168.0.0/24, étendue DHCP de .10 à .100, serveur DHCP en 192.168.0.1.","Le mois dernier, Léa a mis elle-même une adresse fixe « pour aller plus vite »."],
 tests:[
  ["ipconfig /all","C:\\> ipconfig /all",`   DHCP activé. . . . . . . . . . . . . . : Non
   Adresse IPv4. . . . . . . . . . . . . .: 192.168.0.20(Dupliquée)
   Masque de sous-réseau. . . . . . . . . : 255.255.255.0
   Passerelle par défaut. . . . . . . . . : 192.168.0.254`,true,"Adresse fixe .20, marquée en double. Or .20 est dans la plage DHCP (.10 à .100)."],
  ["Baux d'adresses dans la console DHCP","dhcpmgmt.msc → Étendue → Baux d'adresses",`192.168.0.18   PC-COMPTA-01   expire le 24/11/2026
192.168.0.20   PC-DIRECTION   expire le 25/11/2026
192.168.0.21   IMP-ACCUEIL    Réservation`,true,"Le serveur a prêté .20 à PC-DIRECTION : il ne savait pas que Léa l'utilisait."],
  ["Observateur d'événements (Système)","eventvwr.msc → Journaux Windows → Système",`Avertissement · Tcpip · ID 4199
Le système a détecté un conflit pour l'adresse IP 192.168.0.20 avec le système dont l'adresse matérielle est 00-1A-2B-3C-4D-5E.`,true,"Windows confirme : une autre machine (une autre adresse MAC) utilise la même IP."],
  ["arp -a","C:\\> arp -a",`Interface : 192.168.0.20 --- 0xc
  Adresse Internet      Adresse physique      Type
  192.168.0.1           00-15-5d-01-0a-01     dynamique
  192.168.0.254         a4-3e-51-22-90-10     dynamique`,false,"La table ARP ne montre pas le conflit : le journal système et la console DHCP sont plus parlants."],
  ["tracert 8.8.8.8","C:\\> tracert 8.8.8.8",`  1    <1 ms    <1 ms    <1 ms  192.168.0.254
  2     *        *        *     Délai d'attente de la demande dépassé.`,false,"Le chemin vers Internet ne dit rien d'un conflit dans le réseau local."]],
 cause:[["Léa a mis à la main une adresse de la plage DHCP, et le serveur l'a prêtée à un autre poste.",true,"Oui : c'est le cas 2 de ton exercice DHCP. Ça marche… jusqu'au jour où le serveur prête la même adresse."],
  ["Le serveur DHCP a deux étendues qui se chevauchent.",false,"Non : il n'y a qu'une étendue, et le poste de Léa n'est même pas en DHCP."],
  ["La carte réseau de Léa a une adresse MAC en double.",false,"Non : le journal montre une adresse MAC différente pour l'autre machine."],
  ["Le routeur est mal configuré.",false,"Non : le conflit est entre deux postes du réseau local."]],
 fix:[["Repasser le poste de Léa en DHCP (ou lui faire une réservation).",true,"Le serveur gère toutes les adresses de la plage : plus de doublon. Une réservation lui donne toujours la même adresse si besoin."],
  ["Changer l'adresse fixe de Léa en 192.168.0.50.",false,"Toujours dans la plage .10–.100 : le conflit reviendra. Une IP fixe se met hors de la plage."],
  ["Supprimer le bail de PC-DIRECTION.",false,"PC-DIRECTION redemandera une adresse et le problème reviendra."],
  ["Redémarrer le serveur DHCP.",false,"Le serveur a fait son travail correctement."]],
 lesson:"Une adresse fixe se met toujours hors de la plage DHCP. Sinon, on utilise une réservation (adresse MAC → toujours la même IP).",
 src:"Exercices DHCP – corrigés (conflit d'adresses, réservation)"}
];
let dep=null;
