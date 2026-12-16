
/* NAT / PAT pas à pas (outils/natguide/ : data.js, app.js). Injecté par build_entrainement.py. */
/*NATG_DEBUT*/
/* NAT / PAT pas à pas : contenu du module (rendu par outils/natguide/app.js dans <section id="natg">).
   Notions : Cours NAT/PAT (types de translation p. 5-7, PAT et redirection de port p. 8-10, table Inside Local / Inside Global).
   Commandes Cisco : notions générales (hors cours), vérifiées dans le guide Cisco « IP Addressing: NAT Configuration Guide ».
   Types de questions :
   q = QCM {q, o:[bonne, fausse×3], e, x:[pourquoi chaque fausse], h1, pre (sortie ou config affichée)}
   c = une commande à taper {q, mode (invite), a:[réponses acceptées], e, h1, pg:[[regex, explication d'une erreur fréquente]], ctx (commandes pour arriver dans le mode, pour le test)}
   v = une valeur à écrire {q, a:[...], e, h1, pg}
   b = plusieurs commandes {q, mode, sol:[lignes], ck:[[ce qui est vérifié, d => vrai/faux, pourquoi si faux, à taper]], e, h1} : les lignes sont jouées dans le simulateur Cisco, puis on lit la configuration obtenue.
   Chaque question a son champ s (source). */
(function(){
const COURS='Cours NAT/PAT', CTYPES=COURS+', p. 5-7', CPAT=COURS+', p. 8-10';
const HC="Notion générale (pas dans les cours que j'ai pu lire) : commande Cisco vérifiée dans le guide Cisco « IP Addressing: NAT Configuration Guide »";
const R1="R1 : G0/0 = 192.168.1.254/24 (réseau local) · G0/1 = 203.0.113.2/24 (vers le FAI) · route par défaut vers 203.0.113.1";

/* outils pour les vérifications des questions « b » (d = routeur R1 du simulateur) */
const ip=s=>s.split('.').reduce((a,b)=>a*256+(+b),0);
const ifn=(d,n)=>d.ifs[n]||{};
const acl=(d,n)=>((d.acls[n]||{rules:[]}).rules||[]).filter(r=>r.remark==null);
const aclOk=(d,n,net,w)=>acl(d,n).some(r=>r.act==='permit'&&r.src&&!r.src.any&&r.src.ip===ip(net)&&r.src.w===ip(w));
const CK_IN=['G0/0 est déclarée inside (côté réseau local)',d=>ifn(d,'GigabitEthernet0/0').nat==='inside',"G0/0 est l'interface du réseau local : c'est par elle qu'arrivent les paquets à traduire. Entre dans l'interface, puis tape ip nat inside.",'interface g0/0 puis ip nat inside'];
const CK_OUT=['G0/1 est déclarée outside (côté Internet)',d=>ifn(d,'GigabitEthernet0/1').nat==='outside',"Sans interface outside, le routeur ne traduit rien : il traduit seulement ce qui passe d'une interface inside à une interface outside.",'interface g0/1 puis ip nat outside'];
const CK_ACL=['L’ACL 1 autorise 192.168.1.0 avec le masque générique 0.0.0.255',d=>aclOk(d,'1','192.168.1.0','0.0.0.255'),"L'ACL dit quelles adresses ont le droit d'être traduites. Une ACL utilise le masque générique (l'inverse du masque) : pour un /24, c'est 0.0.0.255, pas 255.255.255.0.",'access-list 1 permit 192.168.1.0 0.0.0.255'];

window.NATG_DATA={
src:`Notions : ton <b>cours NAT/PAT<\/b> (types de translation p. 5-7, PAT et redirection de port p. 8-10, table Inside Local / Inside Global). Les commandes Cisco ne sont pas dans le cours : ce sont des notions générales, vérifiées dans la documentation officielle Cisco, <a href="https://www.cisco.com/c/en/us/td/docs/routers/ios/config/17-x/ip-addressing/b-ip-addressing/m_iadnat-addr-consv-xe.html" target="_blank" rel="noopener">guide NAT de Cisco<\/a>. Les étapes Packet Tracer utilisent les menus du logiciel (Desktop, mode Simulation).`,
chap:[
/* ------------------------------------------------------------------ */
{id:'base',ic:'💡',titre:'Comprendre la NAT',min:15,
 notion:`<p>Chez toi ou en entreprise, les postes ont des <b>adresses privées<\/b> (par exemple 192.168.1.10). Internet ne transporte que des <b>adresses publiques<\/b>. Le routeur qui relie le réseau privé à Internet remplace donc l'adresse privée du poste par une adresse publique quand le paquet sort, et fait l'inverse quand la réponse revient. C'est la <b>NAT<\/b>.<\/p>
<p>Ton cours cite 3 types de translation, et chacun correspond à une façon de configurer un routeur Cisco. Ce module les fait <b>un par un<\/b> :<\/p>
<table class="ng-t"><tr><th>Cours<\/th><th>Nom sur Cisco<\/th><th>À quoi ça sert<\/th><\/tr>
<tr><td>1 privée → 1 publique<\/td><td>NAT statique<\/td><td>Rendre un serveur joignable depuis Internet, toujours à la même adresse.<\/td><\/tr>
<tr><td>n privées → m publiques<\/td><td>NAT dynamique (pool)<\/td><td>Prêter une adresse d'une liste (le pool) à chaque poste qui sort.<\/td><\/tr>
<tr><td>n privées → 1 publique<\/td><td>PAT (overload)<\/td><td>Faire sortir tout le monde avec une seule adresse, comme une box.<\/td><\/tr><\/table>`,
 mots:[
  ['Adresse privée',"Adresse réservée aux réseaux internes (par exemple 192.168.x.x). Elle est valable seulement dans le réseau privé : Internet ne la transporte pas."],
  ['Adresse publique',"Adresse unique sur Internet, fournie par le FAI (fournisseur d'accès à Internet). C'est elle que les serveurs d'Internet voient et à qui ils répondent."],
  ['NAT (Network Address Translation)',"Traduction d'adresses réseau : le routeur remplace une adresse par une autre dans les paquets qui le traversent. Elle économise les adresses publiques et cache le réseau privé."],
  ['PAT (Port Address Translation)',"NAT qui change aussi le numéro de port source. Grâce au port, plusieurs postes peuvent partager la même adresse publique sans que les réponses se mélangent."],
  ['Table de translation',"Mémoire du routeur où il note chaque traduction : quelle adresse privée correspond à quelle adresse publique (et quels ports). C'est grâce à elle qu'il renvoie la réponse au bon poste."],
  ['Inside local / Inside global',"Vocabulaire Cisco de ton cours. Inside local = l'adresse privée du poste dans le réseau (ex. 192.168.1.10). Inside global = l'adresse publique qui le représente sur Internet (ex. 203.0.113.2)."],
  ['Inside / outside',"Les deux côtés du routeur pour la NAT. Inside = interface côté réseau privé ; outside = interface côté Internet. Le routeur traduit ce qui passe de l'un à l'autre."]],
 qs:[
  {id:'b1',k:'q',s:COURS,q:"PC1 (192.168.1.10) pingue un serveur d'Internet, sans NAT sur le routeur. Le ping échoue. Pourquoi ?",
   o:["Le serveur doit répondre à 192.168.1.10, une adresse privée qu'Internet ne sait pas acheminer","Le câble entre PC1 et le switch est forcément mal branché","Un ping ne peut jamais sortir d'un réseau local","Il manque une adresse MAC publique au PC"],
   e:"La demande peut partir, mais la réponse est adressée à une adresse privée : aucun routeur d'Internet ne sait où l'envoyer. La NAT remplace l'adresse privée par une adresse publique à laquelle on sait répondre.",
   x:["Le câble n'est pas en cause : le PC joint bien sa passerelle. Le problème vient de l'adresse source privée.","Un ping sort très bien d'un réseau local, à condition que la réponse puisse revenir.","Les adresses MAC servent seulement dans un même réseau local ; elles ne voyagent pas sur Internet."],
   h1:"Pense au trajet retour : à quelle adresse le serveur d'Internet doit-il répondre ?"},
  {id:'b2',k:'q',s:COURS,q:"Où active-t-on la NAT ?",
   o:["Sur le routeur qui relie le réseau privé au réseau public (ou le pare-feu, le proxy)","Sur chaque PC du réseau local","Sur le switch qui relie les PC","Sur le serveur DNS"],
   e:"Il faut un traducteur d'adresses entre le réseau privé et Internet : c'est le routeur de sortie (ton cours cite aussi le pare-feu et le proxy).",
   x:["Les PC envoient avec leur adresse privée : ils ne traduisent rien.","Un switch relie les postes d'un même réseau ; il ne change pas les adresses IP.","Le DNS traduit des noms en adresses, pas des adresses privées en adresses publiques."],
   h1:"Quel appareil se trouve à la frontière entre ton réseau et Internet ?"},
  {id:'b3',k:'q',s:COURS,q:"Dans la table NAT d'un routeur Cisco, que désigne « Inside local » ?",
   o:["L'adresse privée du poste, à l'intérieur du réseau","L'adresse publique qui représente le poste sur Internet","L'adresse du serveur visité sur Internet","L'adresse de la passerelle du poste"],
   e:"Inside local = l'adresse du poste « vue de l'intérieur », donc son adresse privée (ex. 192.168.1.10). Inside global = l'adresse publique qui le représente dehors.",
   x:["Ça, c'est l'Inside global.","Le serveur visité est la destination ; Cisco l'appelle Outside (local ou global).","La passerelle n'apparaît pas comme Inside local : seule l'adresse du poste traduit y figure."],
   h1:"Inside = le poste de ton réseau. Local = l'adresse qu'il a chez lui."},
  {id:'b4',k:'q',s:CTYPES,q:"Une box : tous les appareils de la maison sortent sur Internet avec une seule adresse publique. Quel type de translation du cours est-ce ?",
   o:["n adresses privées → 1 adresse publique","1 adresse privée → 1 adresse publique","n adresses privées → m adresses publiques","Aucune translation : la box route simplement"],
   e:"Plusieurs appareils, une seule adresse publique : n → 1. Ton cours l'appelle NAT dynamique ; sur Cisco, on la configure avec overload, c'est la PAT.",
   x:["1 → 1, c'est la NAT statique : une adresse publique réservée à un seul appareil.","n → m suppose plusieurs adresses publiques (un pool) ; une box n'en a qu'une.","Sans translation, les réponses ne pourraient pas revenir vers les adresses privées."],
   h1:"Compte : combien d'appareils, combien d'adresses publiques ?"},
  {id:'b5',k:'q',s:CTYPES,q:"Tu veux que ton serveur web interne soit toujours joignable depuis Internet par la même adresse publique. Quel type choisis-tu ?",
   o:["1 privée → 1 publique (NAT statique)","n privées → 1 publique (PAT)","n privées → m publiques (pool)","Aucun : un serveur interne ne peut jamais être joint"],
   e:"Une traduction fixe, écrite à l'avance, garantit que la même adresse publique mène toujours au serveur : c'est la NAT statique.",
   x:["La PAT sert à faire sortir les postes ; elle n'ouvre pas de connexion entrante (sauf redirection de port).","Avec un pool, l'adresse publique change selon qui sort en premier : le serveur n'aurait pas d'adresse fixe.","C'est possible, justement avec une NAT statique ou une redirection de port."],
   h1:"« Toujours la même adresse » : la traduction doit-elle être fixe ou changer ?"},
  {id:'b6',k:'q',s:CPAT,q:"Avec la NAT dynamique seule (sans redirection), quelqu'un sur Internet peut-il ouvrir une connexion vers un PC de ton réseau ?",
   o:["Non : la table est vide tant que le PC n'est pas sorti, c'est une protection par défaut","Oui, toujours, car le PC a une adresse publique","Oui, si le PC a un pare-feu","Seulement le dimanche, quand les traductions sont effacées"],
   e:"Le routeur ne sait à quel poste envoyer un paquet entrant que s'il a déjà une traduction dans sa table. Une connexion qui vient de l'extérieur ne trouve rien : elle est rejetée. Pour ouvrir un service, il faut une NAT statique ou une redirection de port.",
   x:["Le PC n'a pas d'adresse publique à lui : il partage celle du routeur, seulement quand il sort.","Le pare-feu du PC ne change rien : le paquet n'arrive même pas jusqu'au PC.","Les traductions s'effacent au bout de quelques minutes d'inactivité, pas un jour précis."],
   h1:"Au départ, que contient la table de translation dynamique ?"}],
 learn:["Une adresse privée ne passe pas sur Internet : le routeur la remplace par une adresse publique.","Inside local = adresse privée du poste ; Inside global = adresse publique qui le représente.","3 types : 1 → 1 (statique), n → m (pool), n → 1 (PAT / overload)."]},
/* ------------------------------------------------------------------ */
{id:'stat',ic:'📌',titre:'NAT statique (1 → 1)',min:20,
 notion:`<p>La <b>NAT statique<\/b> associe <b>une<\/b> adresse privée à <b>une<\/b> adresse publique, de façon permanente. On l'écrit à l'avance : la traduction est dans la table même si personne n'a encore rien envoyé. Elle sert à <b>publier un serveur<\/b> : depuis Internet, on joint 203.0.113.10 et le routeur transmet au serveur 192.168.1.100.<\/p>
<p>Configuration en 2 temps : 1) dire au routeur quelle interface est côté réseau privé (<code>inside<\/code>) et laquelle est côté Internet (<code>outside<\/code>) ; 2) écrire la correspondance.<\/p>`,
 schema:`   SRV 192.168.1.100 ─┐
   PC1 192.168.1.10  ─┼ [SW1] ── G0/0 [ R1 ] G0/1 ───── [ FAI ] ── Internet
                      │         inside .254   outside 203.0.113.2/24
   Depuis Internet : 203.0.113.10  →  R1 traduit  →  192.168.1.100`,
 mots:[
  ['NAT statique',"Traduction fixe d'une adresse privée vers une adresse publique, écrite dans la configuration. Elle marche dans les deux sens : le serveur peut sortir et être joint depuis Internet."],
  ['Mode de configuration globale',"Mode du routeur où l'invite est R1(config)#. On y arrive par enable puis configure terminal. Les règles NAT s'y tapent."],
  ['Mode interface',"Mode où l'invite est R1(config-if)#, après interface g0/0 par exemple. Les commandes ip nat inside et ip nat outside s'y tapent, car elles concernent une interface précise."],
  ['Redirection de port',"Variante de la NAT statique : on ne traduit qu'un port (par exemple TCP 80, le web) vers un serveur interne. Ton cours la décrit avec une box qui héberge un site web."]],
 cmds:[['interface g0/0 → ip nat inside','R1(config-if)#',"G0/0 est côté réseau privé."],['interface g0/1 → ip nat outside','R1(config-if)#',"G0/1 est côté Internet."],['ip nat inside source static 192.168.1.100 203.0.113.10','R1(config)#',"Le serveur 192.168.1.100 est toujours traduit en 203.0.113.10 (adresse privée d'abord, puis publique)."],['ip nat inside source static tcp 192.168.1.100 80 203.0.113.2 80','R1(config)#',"Redirection de port : seul le web (TCP 80) arrivant sur 203.0.113.2 va au serveur."],['show ip nat translations','R1#',"Affiche la table : la ligne statique est là en permanence."]],
 qs:[
  {id:'s1',k:'b',s:HC,q:"Sur R1 (déjà en configuration globale), déclare G0/0 côté réseau local et G0/1 côté Internet. Une commande par ligne.",mode:'R1(config)#',
   sol:['interface g0/0','ip nat inside','interface g0/1','ip nat outside'],ck:[CK_IN,CK_OUT],
   e:"On entre dans chaque interface (interface g0/0), puis on dit de quel côté elle est. La commande interface fait passer en mode interface : pas besoin de exit pour passer à l'autre interface.",
   h1:"Il faut 2 commandes par interface : une pour y entrer, une pour dire son côté (inside ou outside)."},
  {id:'s2',k:'c',s:HC,q:"Publie le serveur : 192.168.1.100 doit toujours être traduit en 203.0.113.10.",mode:'R1(config)#',
   a:['ip nat inside source static 192.168.1.100 203.0.113.10'],
   pg:[[/static\s+203\.0\.113\.10\s+192\.168\.1\.100/,"Tu as inversé les deux adresses : on écrit d'abord l'adresse privée (inside local), puis l'adresse publique (inside global)."],[/^ip nat outside/,"La règle part de l'intérieur : c'est ip nat inside source, car on traduit l'adresse source des paquets qui viennent du réseau privé."],[/^ip nat inside static/,"Il manque le mot source : on traduit l'adresse source des paquets qui sortent."]],
   e:"ip nat inside source static ADRESSE-PRIVÉE ADRESSE-PUBLIQUE, en configuration globale. « inside source » = on traduit l'adresse source des paquets venant de l'intérieur.",
   h1:"La commande commence par ip nat inside source, puis le mot qui veut dire « fixe », puis les deux adresses dans l'ordre privée → publique."},
  {id:'s3',k:'q',s:HC,q:"Dans quel mode tapes-tu ip nat inside source static … ?",
   o:["Configuration globale : R1(config)#","Mode interface : R1(config-if)#","Mode privilégié : R1#","Mode utilisateur : R1>"],
   e:"La règle concerne tout le routeur, pas une interface : elle se tape en configuration globale (enable, puis configure terminal).",
   x:["Le mode interface sert à ip nat inside / ip nat outside, qui concernent une seule interface.","En mode privilégié, on affiche (show) et on sauvegarde, mais on ne configure pas.","Le mode utilisateur ne permet presque rien : ni configurer, ni voir la configuration."],
   h1:"La règle s'applique à une interface précise, ou au routeur entier ?"},
  {id:'s4',k:'q',s:COURS,pre:`R1# show ip nat translations
Pro  Inside global      Inside local       Outside local      Outside global
---  203.0.113.10       192.168.1.100      ---                ---`,
   q:"Quelle adresse un client d'Internet doit-il utiliser pour joindre le serveur ?",
   o:["203.0.113.10","192.168.1.100","203.0.113.2","192.168.1.254"],
   e:"Inside global = l'adresse publique qui représente le serveur sur Internet. Le client vise 203.0.113.10, R1 traduit vers 192.168.1.100 (Inside local).",
   x:["C'est l'adresse privée (Inside local) : Internet ne sait pas l'acheminer.","C'est l'adresse de l'interface G0/1 de R1, pas celle réservée au serveur.","C'est la passerelle du réseau local, une adresse privée."],
   h1:"Global = public, local = privé. Le client est sur Internet."},
  {id:'s5',k:'q',s:CPAT,q:"Le serveur répond au client d'Internet. Quand la réponse arrive chez le client, quelle est son adresse source ?",
   o:["203.0.113.10, l'adresse publique","192.168.1.100, l'adresse privée du serveur","L'adresse du client lui-même","Aucune : la réponse n'a pas d'adresse source"],
   e:"À la sortie, R1 remplace l'adresse privée du serveur par l'adresse publique. Le client ne voit jamais l'adresse privée.",
   x:["R1 l'a remplacée en sortant : sinon le client ne reconnaîtrait pas la réponse.","L'adresse du client est la destination de la réponse, pas sa source.","Tout paquet IP a une adresse source et une adresse destination."],
   h1:"La traduction marche dans les deux sens : que fait R1 au paquet qui sort ?"},
  {id:'s6',k:'c',s:HC+". Redirection de port : "+CPAT,q:"Le FAI ne t'a donné qu'une adresse publique : 203.0.113.2 (celle de G0/1). Publie seulement le site web (TCP, port 80) du serveur 192.168.1.100.",mode:'R1(config)#',
   a:['ip nat inside source static tcp 192.168.1.100 80 203.0.113.2 80'],
   pg:[[/static\s+tcp\s+203\.0\.113\.2/,"Ordre inversé : d'abord l'adresse privée et son port, puis l'adresse publique et son port."],[/static\s+192\.168/,"Il manque le protocole : pour une redirection de port, on écrit tcp (ou udp) juste après static."],[/static\s+udp/,"Le web (HTTP) utilise TCP, pas UDP."]],
   e:"Avec tcp et les ports, seul le trafic web arrivant sur 203.0.113.2:80 va au serveur ; l'adresse 203.0.113.2 reste utilisable pour le reste (la PAT des postes, par exemple).",
   h1:"Même commande que la NAT statique, avec le protocole après static et un port après chaque adresse."},
  {id:'s7',k:'c',s:HC,q:"Affiche la table des traductions pour vérifier.",mode:'R1#',a:['show ip nat translations'],
   e:"En mode privilégié. En configuration, on peut mettre do devant : do show ip nat translations.",
   h1:"Une commande show, suivie de ip nat, puis du mot anglais qui veut dire « traductions »."}],
 lab:{id:'nat',t:"Lab Cisco « NAT et PAT » : tâches 7 et 8 (NAT statique du serveur, puis curl depuis Internet)"},
 learn:["ip nat inside sur l'interface du réseau local, ip nat outside sur celle d'Internet (mode interface).","ip nat inside source static PRIVÉE PUBLIQUE en configuration globale : privée d'abord.","Redirection de port : ip nat inside source static tcp PRIVÉE 80 PUBLIQUE 80."]},
/* ------------------------------------------------------------------ */
{id:'dyn',ic:'🔄',titre:'NAT dynamique avec un pool (n → m)',min:25,
 notion:`<p>La <b>NAT dynamique<\/b> prête une adresse publique, prise dans une liste appelée <b>pool<\/b>, à chaque poste qui sort. Rien n'est écrit à l'avance : la table est <b>vide au départ<\/b> et se remplit quand les postes sortent (exemple Cisco de ton cours : pool 200.1.1.1 à 200.1.1.5).<\/p>
<p>Il faut dire au routeur <b>qui<\/b> a le droit d'être traduit : c'est le rôle d'une <b>ACL<\/b>. Puis on crée le pool et on relie les deux. S'il y a plus de postes que d'adresses dans le pool, les derniers <b>ne sortent pas<\/b> tant qu'une adresse n'est pas libérée.<\/p>
<p>Ordre : 1) inside / outside (comme avant) ; 2) <code>access-list<\/code> ; 3) <code>ip nat pool<\/code> ; 4) <code>ip nat inside source list … pool …<\/code>.<\/p>`,
 schema:`   PC1 192.168.1.10 ─┐
   PC2 192.168.1.20 ─┼ [SW1] ── G0/0 [ R1 ] G0/1 ───── [ FAI ] ── Internet
   PC3 192.168.1.30 ─┘         inside .254   outside 203.0.113.2/24
   Pool PUBLIC : 203.0.113.10 à 203.0.113.14 (5 adresses publiques)`,
 mots:[
  ['ACL (liste de contrôle d’accès)',"Liste de règles permit / deny que le routeur lit dans l'ordre. Pour la NAT, une ACL standard (numéro 1 à 99) sert juste à désigner les adresses sources à traduire."],
  ['Masque générique (wildcard)',"Masque utilisé dans les ACL : c'est l'inverse du masque de sous-réseau (255 − chaque octet). Un 0 veut dire « ce bit doit correspondre », un 1 « peu importe ». Pour un /24 : 0.0.0.255."],
  ['Pool NAT',"Liste d'adresses publiques consécutives que le routeur peut prêter. On donne un nom, la première et la dernière adresse, et le masque du réseau public (netmask)."],
  ['Pool épuisé',"Toutes les adresses du pool sont prêtées : le poste suivant ne peut pas sortir. Les traductions s'effacent après un moment sans trafic, ou avec clear ip nat translation *."]],
 cmds:[['access-list 1 permit 192.168.1.0 0.0.0.255','R1(config)#',"Les adresses 192.168.1.x peuvent être traduites."],['ip nat pool PUBLIC 203.0.113.10 203.0.113.14 netmask 255.255.255.0','R1(config)#',"Le pool nommé PUBLIC contient les adresses .10 à .14."],['ip nat inside source list 1 pool PUBLIC','R1(config)#',"Ce que l'ACL 1 autorise est traduit avec une adresse du pool PUBLIC."],['show ip nat translations','R1#',"Une ligne par poste : Inside local → Inside global."],['show ip nat statistics','R1#',"Interfaces inside / outside, et combien d'adresses du pool sont prêtées."],['clear ip nat translation *','R1#',"Vide les traductions dynamiques (les statiques restent)."]],
 qs:[
  {id:'d1',k:'v',s:"Notion générale (pas dans les cours que j'ai pu lire) : masque générique",q:"Quel masque générique écris-tu dans l'ACL pour le réseau 192.168.1.0/24 ?",a:['0.0.0.255'],ph:'0.0.0.0',
   pg:[[/^255\.255\.255\.0$/,"C'est le masque de sous-réseau. L'ACL veut l'inverse : 255 − 255 = 0, 255 − 0 = 255, donc 0.0.0.255."]],
   e:"Masque /24 = 255.255.255.0. On fait 255 moins chaque octet : 0.0.0.255.",
   h1:"Écris le masque du /24, puis fais 255 moins chaque octet."},
  {id:'d2',k:'v',s:"Notion générale (pas dans les cours que j'ai pu lire) : masque générique",q:"Et pour le réseau 192.168.1.0/26 ?",a:['0.0.0.63'],ph:'0.0.0.0',
   pg:[[/^255\.255\.255\.192$/,"C'est le masque de sous-réseau du /26. L'inverse : 255 − 192 = 63, donc 0.0.0.63."],[/^0\.0\.0\.64$/,"Presque : un /26 contient 64 adresses, mais le masque générique s'arrête à 63 (255 − 192)."]],
   e:"/26 = 255.255.255.192. 255 − 192 = 63 : masque générique 0.0.0.63.",
   h1:"Un /26 = 255.255.255.192. Fais 255 moins le dernier octet."},
  {id:'d3',k:'c',s:HC,q:"Crée l'ACL 1 qui autorise le réseau 192.168.1.0/24 à être traduit.",mode:'R1(config)#',a:['access-list 1 permit 192.168.1.0 0.0.0.255'],
   pg:[[/255\.255\.255\.0\s*$/,"Tu as écrit le masque de sous-réseau. Dans une ACL, c'est le masque générique : 0.0.0.255."],[/deny/,"deny refuserait ces adresses : il faut permit pour qu'elles soient traduites."]],
   e:"access-list NUMÉRO permit RÉSEAU MASQUE-GÉNÉRIQUE, en configuration globale. Le numéro (1) sera repris dans la règle NAT.",
   h1:"access-list, son numéro, le mot qui veut dire « autoriser », puis le réseau et son masque générique."},
  {id:'d4',k:'c',s:HC,q:"Crée le pool PUBLIC avec les adresses 203.0.113.10 à 203.0.113.14 (réseau public en /24).",mode:'R1(config)#',
   a:['ip nat pool PUBLIC 203.0.113.10 203.0.113.14 netmask 255.255.255.0','ip nat pool PUBLIC 203.0.113.10 203.0.113.14 prefix-length 24'],
   pg:[[/netmask\s+0\.0\.0\.255/,"Ici, c'est un vrai masque de sous-réseau (netmask), pas un masque générique : 255.255.255.0."],[/pool\s+PUBLIC\s+203\.0\.113\.14\s+203\.0\.113\.10/,"Ordre inversé : la première adresse, puis la dernière."],[/pool\s+public\s/i,"Attention aux majuscules : le nom du pool doit être écrit exactement pareil partout (ici PUBLIC)."]],
   e:"ip nat pool NOM PREMIÈRE DERNIÈRE netmask MASQUE. Le netmask est le masque du réseau public où se trouvent ces adresses (on peut aussi écrire prefix-length 24).",
   h1:"ip nat pool, le nom, la première adresse, la dernière, puis le mot netmask et le masque du /24."},
  {id:'d5',k:'c',s:HC,q:"Relie l'ACL 1 au pool PUBLIC (NAT dynamique, sans overload).",mode:'R1(config)#',a:['ip nat inside source list 1 pool PUBLIC'],
   pg:[[/overload/,"La question demande la NAT dynamique simple : sans overload, chaque poste a sa propre adresse du pool. Overload, ce sera la PAT (partie suivante)."],[/interface/,"Ici on utilise le pool, pas l'adresse d'une interface : on écrit pool PUBLIC."],[/list\s+(?!1\b)\d+/,"Le numéro doit être celui de ton ACL : 1."]],
   e:"ip nat inside source list N pool NOM : les sources autorisées par l'ACL N reçoivent une adresse du pool.",
   h1:"Même début que la NAT statique (ip nat inside source), puis list et le numéro de l'ACL, puis pool et le nom."},
  {id:'d6',k:'q',s:CTYPES,q:"Le pool contient 5 adresses, sans overload. 8 PC veulent aller sur Internet en même temps. Que se passe-t-il ?",
   o:["5 PC sortent ; les 3 autres attendent qu'une adresse du pool se libère","Les 8 PC sortent, le routeur partage les adresses","Aucun PC ne sort, le routeur refuse tout","Le routeur ajoute 3 adresses au pool tout seul"],
   e:"Sans overload, chaque poste occupe une adresse du pool. Quand elles sont toutes prêtées, le poste suivant n'a plus d'adresse : ses paquets ne sont pas traduits. C'est pour ça qu'on ajoute souvent overload.",
   x:["Partager une adresse entre plusieurs postes, c'est la PAT : il faudrait le mot overload.","Les 5 premiers ont bien une adresse : ils sortent normalement.","Le pool contient seulement les adresses que tu as écrites ; le routeur n'en invente pas."],
   h1:"Sans overload, combien de postes par adresse publique ?"},
  {id:'d7',k:'q',s:COURS,pre:`R1# show ip nat translations
Pro  Inside global      Inside local       Outside local      Outside global
---  203.0.113.10       192.168.1.10       ---                ---
---  203.0.113.11       192.168.1.20       ---                ---`,
   q:"Avec quelle adresse publique PC2 (192.168.1.20) sort-il ?",o:["203.0.113.11","203.0.113.10","192.168.1.20","203.0.113.2"],
   e:"On cherche 192.168.1.20 dans la colonne Inside local : en face, l'Inside global est 203.0.113.11.",
   x:["203.0.113.10 est prêtée à PC1 (192.168.1.10).","C'est l'adresse privée de PC2 (Inside local), pas celle qu'il utilise dehors.","C'est l'adresse de G0/1 : avec un pool sans overload, les postes ne l'utilisent pas."],
   h1:"Cherche l'adresse du PC dans la colonne Inside local, lis la colonne Inside global."},
  {id:'d8',k:'q',s:HC,q:"Dans cette configuration, à quoi sert la ligne access-list 1 permit 192.168.1.0 0.0.0.255 ?",
   o:["Elle désigne les adresses sources qui ont le droit d'être traduites","Elle bloque l'accès à Internet pour 192.168.1.0","Elle donne une adresse IP aux PC","Elle crée la route par défaut"],
   e:"Pour la NAT, l'ACL ne filtre pas le trafic : elle sert de liste « qui est concerné ». La règle ip nat inside source list 1 … la lit.",
   x:["Elle n'est appliquée sur aucune interface (pas de ip access-group) : elle ne bloque rien.","Distribuer des adresses, c'est le rôle du DHCP.","La route par défaut, c'est ip route 0.0.0.0 0.0.0.0 …"],
   h1:"Quelle commande NAT contient le mot list suivi d'un numéro ?"},
  {id:'d9',k:'c',s:HC,q:"Tu veux voir combien d'adresses du pool sont déjà prêtées. Quelle commande ?",mode:'R1#',a:['show ip nat statistics'],
   pg:[[/translations/,"show ip nat translations montre les traductions une par une ; la commande qui fait le total (et l'état du pool), c'est celle des statistiques."]],
   e:"show ip nat statistics : nombre de traductions, interfaces inside / outside, et pour chaque pool « total addresses » et « allocated ».",
   h1:"show ip nat, puis le mot anglais pour « statistiques »."}],
 lab:{id:'natdyn',t:"Lab Cisco « NAT dynamique avec un pool » : pool de 2 adresses pour 3 PC, puis overload"},
 learn:["L'ACL désigne qui est traduit (masque générique : 0.0.0.255 pour un /24).","ip nat pool NOM PREMIÈRE DERNIÈRE netmask MASQUE, puis ip nat inside source list 1 pool NOM.","Pool épuisé = les postes en trop ne sortent pas ; show ip nat statistics montre ce qui est prêté."]},
/* ------------------------------------------------------------------ */
{id:'pat',ic:'🔀',titre:'PAT : overload (n → 1)',min:20,
 notion:`<p>La <b>PAT<\/b> fait sortir <b>tous<\/b> les postes avec <b>une seule<\/b> adresse publique, souvent celle de l'interface du routeur côté Internet. Pour ne pas mélanger les réponses, le routeur change aussi le <b>port source<\/b> et note dans sa table quel port correspond à quel poste (ton cours : « changer le port source externe »).<\/p>
<p>Sur Cisco, c'est le mot <code>overload<\/code> (« surcharger » : plusieurs postes sur la même adresse). C'est ce que fait une box chez toi, et ce qu'on te demandera le plus souvent.<\/p>`,
 schema:`   PC1 192.168.1.10:49152 ─┐                                    sur Internet :
   PC2 192.168.1.20:49152 ─┼─ G0/0 [ R1 ] G0/1 ──  203.0.113.2:1024 (PC1)
                           │                       203.0.113.2:1025 (PC2)
   Une seule adresse publique ; le port fait la différence.`,
 mots:[
  ['Port',"Numéro (0 à 65535) qui désigne une application ou une connexion sur un appareil. Le port source est choisi par le client ; le port destination indique le service (80 = web)."],
  ['overload',"Mot ajouté à la fin de la règle NAT. Il autorise plusieurs postes à partager la même adresse publique : le routeur les distingue par le port. Sans lui, une adresse = un seul poste à la fois."]],
 cmds:[['ip nat inside source list 1 interface g0/1 overload','R1(config)#',"Tous les postes de l'ACL 1 sortent avec l'adresse de G0/1 (cas le plus courant)."],['ip nat inside source list 1 pool PUBLIC overload','R1(config)#',"Variante : PAT sur les adresses d'un pool."],['show ip nat translations','R1#',"Les lignes montrent adresse:port pour chaque connexion."]],
 qs:[
  {id:'p1',k:'q',s:CPAT,q:"PC1 et PC2 sortent avec la même adresse publique 203.0.113.2. Comment R1 sait-il à qui rendre chaque réponse ?",
   o:["Par le numéro de port, noté dans sa table de translation","Par l'adresse MAC des PC, visible depuis Internet","Il envoie chaque réponse aux deux PC","Par le nom des PC dans le DNS"],
   e:"Avec la PAT, R1 donne à chaque connexion un port source différent et note « port 1024 = PC1, port 1025 = PC2 ». La réponse revient sur ce port, R1 retrouve le bon poste.",
   x:["Les adresses MAC ne sortent pas du réseau local.","Envoyer aux deux serait faux et dangereux : chaque réponse va au seul poste qui a demandé.","Le DNS traduit des noms ; il ne sert pas à la NAT."],
   h1:"Que veut dire le P de PAT ?"},
  {id:'p2',k:'c',s:HC,q:"Active la PAT : tous les postes de l'ACL 1 sortent avec l'adresse de G0/1.",mode:'R1(config)#',
   a:['ip nat inside source list 1 interface g0/1 overload'],
   pg:[[/interface\s+\S+\s*$/,"Il manque overload à la fin : sans lui, un seul poste à la fois peut utiliser l'adresse de G0/1."],[/interface\s+g\S*0\/0/i,"G0/0 est l'interface du réseau local (inside) ; l'adresse publique est celle de G0/1."],[/pool/,"Ici on utilise l'adresse d'une interface : interface g0/1, pas un pool."]],
   e:"ip nat inside source list 1 interface g0/1 overload : les sources de l'ACL 1 sont traduites en l'adresse de G0/1, et overload permet de la partager grâce aux ports.",
   h1:"Comme la NAT dynamique, mais avec interface et le nom de l'interface Internet au lieu du pool, et le mot qui permet le partage à la fin."},
  {id:'p3',k:'b',s:HC,q:"Configure toute la PAT sur R1 (déjà en configuration globale) : interfaces inside / outside, ACL 1 pour 192.168.1.0/24, règle avec overload sur G0/1.",mode:'R1(config)#',
   sol:['interface g0/0','ip nat inside','interface g0/1','ip nat outside','exit','access-list 1 permit 192.168.1.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload'],
   ck:[CK_IN,CK_OUT,CK_ACL,['La règle traduit l’ACL 1 en l’adresse de G0/1 avec overload',d=>d.nat.dyn.some(r=>r.acl==='1'&&r.ifn==='GigabitEthernet0/1'&&r.overload),"La règle doit reprendre le numéro de l'ACL (1), l'interface Internet (G0/1) et finir par overload. Elle se tape en configuration globale : fais exit après les interfaces.",'ip nat inside source list 1 interface g0/1 overload']],
   e:"Les 3 morceaux : 1) les côtés (mode interface) ; 2) l'ACL ; 3) la règle. exit ramène en configuration globale avant l'ACL et la règle.",
   h1:"Reprends les 3 étapes : inside / outside, access-list, puis ip nat inside source list … overload."},
  {id:'p4',k:'q',s:HC,q:"Quelqu'un a tapé ip nat inside source list 1 interface g0/1, sans overload. Que constate-t-on ?",
   o:["Un seul poste à la fois peut sortir avec l'adresse de G0/1","Tous les postes sortent normalement","Le routeur refuse la commande","Les postes sortent avec leur adresse privée"],
   e:"Sans overload, l'adresse de G0/1 est prêtée à un seul poste (comme un pool d'une adresse). Les autres attendent. Le mot overload change tout.",
   x:["Il faudrait overload pour que tous partagent l'adresse.","La commande est valide ; c'est son effet qui ne convient pas.","Sans traduction, le paquet ne repart pas vers Internet avec l'adresse privée : il n'est pas traduit, donc la réponse ne revient pas."],
   h1:"Sans overload, combien de postes par adresse ?"},
  {id:'p5',k:'q',s:CPAT,pre:`R1# show ip nat translations
Pro  Inside global        Inside local          Outside local        Outside global
tcp  203.0.113.2:1024     192.168.1.10:49152    198.51.100.10:80     198.51.100.10:80
tcp  203.0.113.2:1025     192.168.1.20:49152    198.51.100.10:80     198.51.100.10:80`,
   q:"Une réponse du serveur arrive sur 203.0.113.2, port 1025. À quel poste R1 la donne-t-il ?",
   o:["192.168.1.20 (port 49152)","192.168.1.10 (port 49152)","Aux deux postes","À 198.51.100.10"],
   e:"On cherche 203.0.113.2:1025 dans la colonne Inside global : en face, Inside local = 192.168.1.20:49152. Les deux PC ont choisi le même port source (49152) : c'est R1 qui a mis des ports différents dehors.",
   x:["192.168.1.10 correspond au port 1024.","Chaque réponse va à un seul poste, celui de la ligne trouvée.","198.51.100.10 est le serveur qui envoie la réponse (Outside)."],
   h1:"Cherche adresse:port dans la colonne Inside global."},
  {id:'p6',k:'c',s:HC,q:"Variante : fais de la PAT sur les adresses du pool PUBLIC (ACL 1).",mode:'R1(config)#',a:['ip nat inside source list 1 pool PUBLIC overload'],
   pg:[[/pool\s+PUBLIC\s*$/,"Il manque overload : sans lui, c'est la NAT dynamique simple (une adresse du pool par poste)."]],
   e:"Même règle que la NAT dynamique, avec overload à la fin : les postes partagent les adresses du pool grâce aux ports.",
   h1:"Reprends la règle de la NAT dynamique et ajoute le mot de la PAT à la fin."},
  {id:'p7',k:'q',s:CTYPES,q:"Pour faire sortir 50 PC avec la seule adresse publique fournie par le FAI, que choisis-tu ?",
   o:["La PAT : ip nat inside source list 1 interface g0/1 overload","Une NAT statique par PC","Un pool d'une adresse, sans overload","Rien : 50 PC ne peuvent pas sortir avec une adresse"],
   e:"Une seule adresse pour beaucoup de postes : n → 1, la PAT. C'est la configuration la plus courante en entreprise et à la maison.",
   x:["Il faudrait 50 adresses publiques, et une statique ne sert qu'à un poste.","Sans overload, un seul PC à la fois sortirait.","Avec la PAT, si : les ports font la différence."],
   h1:"n privées → 1 publique : quel mot Cisco ?"}],
 lab:{id:'nat',t:"Lab Cisco « NAT et PAT » : PAT pour les postes, puis NAT statique du serveur"},
 learn:["overload = PAT : tous les postes partagent une adresse, le port fait la différence.","ip nat inside source list 1 interface g0/1 overload (le plus courant).","Sans overload : une adresse = un poste à la fois."]},
/* ------------------------------------------------------------------ */
{id:'pt',ic:'🖥️',titre:'Dans Packet Tracer, pas à pas',min:60,
 notion:`<p>Tu vas construire la petite entreprise dans <b>Packet Tracer<\/b>, puis faire les 3 types de NAT l'un après l'autre et <b>voir<\/b> l'adresse changer en mode Simulation. Coche chaque étape quand elle est faite. À la fin, colle ta configuration : l'appli la vérifie.<\/p>`,
 schema:`   PC0 192.168.10.10 ─┐
   PC1 192.168.10.11 ─┼ [Switch0 2960] ── G0/0 [ R1 ] G0/1 ────── G0/1 [ FAI ] G0/0 ── Server-Internet
   Server0 (web)     ─┘                  .254     203.0.113.2/24   .1        .1     198.51.100.10/24
       192.168.10.100                                                                   passerelle .1
   Le FAI ne connaît PAS 192.168.10.0 : sans NAT, les réponses ne reviennent pas.`,
 mots:[
  ['Packet Tracer',"Logiciel de Cisco qui simule des réseaux : on pose des appareils, on les câble, et on les configure comme des vrais (même invite IOS)."],
  ['Mode Simulation',"Mode de Packet Tracer (onglet en bas à droite, à côté de Realtime) qui montre les paquets un par un sous forme d'enveloppes. En cliquant sur une enveloppe, on voit ses adresses à l'entrée et à la sortie de chaque appareil."],
  ['Câble droit / croisé',"Copper Straight-Through (droit) relie des appareils différents (PC–switch, switch–routeur). Copper Cross-Over (croisé) relie deux appareils du même type (routeur–routeur). L'éclair « choix automatique » choisit pour toi."]],
 steps:[
  {t:"Poser les appareils",d:"Pose 2 routeurs (1941 ou 2911, ils ont G0/0 et G0/1), 1 switch 2960, 2 PC et 2 serveurs. Renomme-les (clic sur l'appareil → onglet Config → Display Name) : R1, FAI, Switch0, PC0, PC1, Server0, Server-Internet."},
  {t:"Câbler",d:"Câble droit : PC0 → Fa0/1, PC1 → Fa0/2, Server0 → Fa0/3 du switch ; switch G0/1 → R1 G0/0. Câble croisé : R1 G0/1 → FAI G0/1. Câble droit : FAI G0/0 → Server-Internet. Les points restent rouges sur les routeurs tant que les interfaces sont éteintes (normal)."},
  {t:"Adresser les PC et les serveurs",d:"Sur chaque poste : Desktop → IP Configuration, choix Static. PC0 192.168.10.10, PC1 192.168.10.11, Server0 192.168.10.100 : masque 255.255.255.0, passerelle 192.168.10.254. Server-Internet : 198.51.100.10 / 255.255.255.0, passerelle 198.51.100.1. Sur Server0, onglet Services → HTTP : laisse On (c'est le site à publier)."},
  {t:"Configurer R1 (sans NAT)",d:"Onglet CLI de R1 (réponds no à la question du dialogue de configuration initiale).",c:[['enable',"Mode privilégié."],['configure terminal',"Configuration globale."],['hostname R1',"Nom du routeur."],['interface g0/0',"Interface du réseau local."],['ip address 192.168.10.254 255.255.255.0',"Passerelle des postes."],['no shutdown',"Allume l'interface."],['interface g0/1',"Interface vers le FAI."],['ip address 203.0.113.2 255.255.255.0',"Adresse publique de R1."],['no shutdown',''],['exit',"Retour en configuration globale."],['ip route 0.0.0.0 0.0.0.0 203.0.113.1',"Route par défaut : tout ce qui n'est pas local part vers le FAI."]]},
  {t:"Configurer le FAI",d:"Le FAI ne reçoit AUCUNE route vers 192.168.10.0 : c'est voulu.",c:[['enable',''],['configure terminal',''],['hostname FAI',''],['interface g0/1',''],['ip address 203.0.113.1 255.255.255.0',"Côté R1."],['no shutdown',''],['interface g0/0',''],['ip address 198.51.100.1 255.255.255.0',"Passerelle de Server-Internet."],['no shutdown','']]},
  {t:"Tester sans NAT : ça doit échouer",d:"Sur PC0 : Desktop → Command Prompt → ping 198.51.100.10. Résultat attendu : « Request timed out ». La demande arrive au serveur, mais le FAI ne sait pas renvoyer la réponse vers 192.168.10.10 (adresse privée). C'est exactement le problème que règle la NAT."},
  {t:"NAT statique : publier Server0",d:"Sur R1. Puis, sur Server-Internet : Desktop → Web Browser → http://203.0.113.10 : la page de Server0 s'affiche.",c:[['interface g0/0',''],['ip nat inside',"Côté réseau privé."],['interface g0/1',''],['ip nat outside',"Côté Internet."],['exit',''],['ip nat inside source static 192.168.10.100 203.0.113.10',"Server0 est toujours vu comme 203.0.113.10."],['do show ip nat translations',"Une ligne --- 203.0.113.10 192.168.10.100 : elle est là même sans trafic."]]},
  {t:"NAT dynamique : un pool de 2 adresses",d:"Sur R1. Puis pingue 198.51.100.10 depuis PC0, puis PC1 : les deux répondent (le 1er ping peut perdre une réponse pendant l'ARP, c'est normal).",c:[['access-list 1 permit 192.168.10.0 0.0.0.255',"Les postes du LAN peuvent être traduits."],['ip nat pool PUBLIC 203.0.113.20 203.0.113.21 netmask 255.255.255.0',"2 adresses publiques à prêter."],['ip nat inside source list 1 pool PUBLIC',"NAT dynamique, sans overload."],['do show ip nat translations',"PC0 → 203.0.113.20, PC1 → 203.0.113.21."]]},
  {t:"PAT : tout le monde derrière G0/1",d:"On remplace la règle du pool par la PAT. Le clear vide d'abord la table : sans lui, le routeur peut refuser de retirer une règle en cours d'utilisation (« Dynamic mapping in use »). Puis pingue depuis PC0 et PC1.",c:[['do clear ip nat translation *',"Vide les traductions dynamiques en cours."],['no ip nat inside source list 1 pool PUBLIC',"Retire la règle du pool."],['ip nat inside source list 1 interface g0/1 overload',"PAT : tous sortent avec 203.0.113.2."],['do show ip nat translations',"Des lignes icmp 203.0.113.2:N pour les deux PC : même adresse, numéros différents."]]},
  {t:"Voir la traduction en mode Simulation",d:"Clique sur l'onglet Simulation (en bas à droite). Dans Edit Filters, garde seulement ICMP. Sur PC0, lance ping 198.51.100.10, puis clique sur Capture/Forward jusqu'à ce que l'enveloppe soit sur R1. Clique sur l'enveloppe : compare « Inbound PDU Details » (source 192.168.10.10) et « Outbound PDU Details » (source 203.0.113.2). Tu vois la NAT au travail. Reviens en Realtime pour finir."},
  {t:"Sauvegarder et vérifier",d:"Sur R1 : copy running-config startup-config. Puis show running-config et show ip nat translations : colle-les dans les cases en bas de la page pour la vérification automatique."}],
 qs:[
  {id:'t1',k:'q',s:CPAT,q:"À l'étape 6 (sans NAT), où le ping se perd-il ?",
   o:["Au retour : le FAI ne sait pas où envoyer la réponse destinée à 192.168.10.10","À l'aller, sur le switch","Sur PC0, qui n'a pas de passerelle","Sur Server-Internet, qui refuse les pings"],
   e:"L'aller fonctionne (R1 a sa route par défaut). Le serveur répond à 192.168.10.10 ; le FAI n'a aucune route vers ce réseau privé et jette la réponse.",
   x:["Le switch transmet normalement dans le réseau local.","PC0 a bien la passerelle 192.168.10.254 (étape 3).","Server-Internet répond aux pings ; c'est sa réponse qui se perd."],
   h1:"Le FAI connaît-il le réseau 192.168.10.0 ?"},
  {id:'t2',k:'q',s:HC,q:"En mode Simulation, sur R1, quelle adresse source vois-tu dans « Outbound PDU Details » du ping de PC0 (après la PAT) ?",
   o:["203.0.113.2","192.168.10.10","192.168.10.254","198.51.100.10"],
   e:"En sortant par G0/1 (outside), R1 a remplacé la source privée 192.168.10.10 par l'adresse de G0/1, 203.0.113.2.",
   x:["C'est la source à l'entrée de R1 (Inbound), avant la traduction.","C'est l'adresse de G0/0 de R1 ; elle n'est pas la source du ping.","C'est la destination du ping."],
   h1:"Avec la PAT sur G0/1, quelle adresse publique les postes utilisent-ils ?"},
  {id:'t3',k:'c',s:HC,q:"Dans Packet Tracer, R1 refuse de retirer la règle du pool : « %Dynamic mapping in use ». Quelle commande vide d'abord les traductions dynamiques ?",mode:'R1#',a:['clear ip nat translation *'],
   pg:[[/translations/,"Ici, c'est translation au singulier, suivi de l'étoile (= toutes)."],[/translation\s*$/,"Il manque l'étoile * à la fin : elle veut dire « toutes les traductions »."]],
   e:"clear ip nat translation * efface toutes les traductions dynamiques (les statiques restent). La règle n'est plus « en cours d'utilisation », on peut la retirer.",
   h1:"Le verbe anglais « effacer », puis ip nat translation, puis le symbole qui veut dire « tout »."}],
 verif:true,
 learn:["Sans NAT, l'aller passe mais le retour se perd chez le FAI.","Statique pour le serveur, pool ou PAT pour les postes ; show ip nat translations pour voir.","En mode Simulation, Inbound / Outbound PDU Details montrent l'adresse avant et après la traduction."]},
/* ------------------------------------------------------------------ */
{id:'dep',ic:'🔧',titre:'Dépannage : trouve l’erreur',min:20,
 notion:`<p>Quand la NAT ne marche pas, vérifie toujours dans cet ordre : <b>1)<\/b> les côtés (<code>ip nat inside<\/code> / <code>ip nat outside<\/code> sur les bonnes interfaces) ; <b>2)<\/b> l'ACL (bon réseau, <b>masque générique<\/b>) ; <b>3)<\/b> la règle (même numéro d'ACL, bon pool ou bonne interface, <code>overload<\/code>) ; <b>4)<\/b> la route par défaut. Outils : <code>show running-config<\/code>, <code>show ip nat translations<\/code>, <code>show ip nat statistics<\/code>.<\/p>`,
 mots:[['Symptôme',"Ce que l'utilisateur constate (« Internet ne marche pas »). On part du symptôme, on teste, on trouve la cause, on corrige, puis on vérifie que le symptôme a disparu."]],
 qs:[
  {id:'e1',k:'q',s:HC,pre:`interface GigabitEthernet0/0
 ip address 192.168.1.254 255.255.255.0
 ip nat inside
interface GigabitEthernet0/1
 ip address 203.0.113.2 255.255.255.0
 ip nat outside
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat inside source list 2 interface GigabitEthernet0/1 overload`,
   q:"Aucun PC ne sort sur Internet. Où est l'erreur ?",
   o:["La règle utilise l'ACL 2, mais l'ACL créée est la 1","Il faut 255.255.255.0 dans l'ACL","overload est en trop","G0/1 devrait être inside"],
   e:"La règle lit l'ACL 2, qui n'existe pas : personne n'est traduit. Corrige : ip nat inside source list 1 interface g0/1 overload (et retire l'ancienne avec no).",
   x:["L'ACL a justement le bon masque générique (0.0.0.255).","overload est nécessaire pour que tous les PC partagent l'adresse.","G0/1 est côté Internet : outside est juste."],
   h1:"Compare le numéro après access-list et le numéro après list."},
  {id:'e2',k:'q',s:HC,pre:`access-list 1 permit 192.168.1.0 255.255.255.0
ip nat inside source list 1 interface GigabitEthernet0/1 overload`,
   q:"Les côtés inside / outside sont justes, mais les PC ne sortent pas. Pourquoi ?",
   o:["L'ACL utilise le masque de sous-réseau au lieu du masque générique 0.0.0.255","Il manque le mot pool","L'ACL devrait être la 100","overload ne marche qu'avec un pool"],
   e:"Dans une ACL, 255.255.255.0 veut dire « peu importe les 3 premiers octets, le dernier doit être 0 » : ça ne correspond pas aux PC. Il faut access-list 1 permit 192.168.1.0 0.0.0.255.",
   x:["Avec interface … overload, on n'utilise pas de pool.","Une ACL standard 1 à 99 suffit pour désigner des sources.","overload marche avec une interface ou un pool."],
   h1:"Masque de sous-réseau ou masque générique : lequel va dans une ACL ?"},
  {id:'e3',k:'q',s:HC,pre:`interface GigabitEthernet0/0
 ip address 192.168.1.254 255.255.255.0
 ip nat outside
interface GigabitEthernet0/1
 ip address 203.0.113.2 255.255.255.0
 ip nat inside`,
   q:"Que faut-il corriger ?",
   o:["Inverser : G0/0 (réseau local) en inside, G0/1 (Internet) en outside","Rien, l'ordre n'a pas d'importance","Mettre inside sur les deux interfaces","Supprimer les adresses IP"],
   e:"Les côtés sont inversés : le routeur croit que l'intérieur est du côté du FAI. Sur G0/0 : ip nat inside ; sur G0/1 : ip nat outside.",
   x:["Si : le routeur traduit les sources qui vont d'inside vers outside.","Il faut au moins une interface outside, sinon rien n'est traduit.","Les adresses sont justes ; ce sont les rôles NAT qui sont inversés."],
   h1:"Laquelle de ces interfaces est du côté du réseau local (192.168.1.x) ?"},
  {id:'e4',k:'q',s:HC,pre:`ip nat inside source list 1 interface GigabitEthernet0/1`,
   q:"Le premier PC sort, mais les autres n'ont plus Internet tant qu'il navigue. Pourquoi ?",
   o:["Il manque overload : l'adresse de G0/1 n'est prêtée qu'à un poste à la fois","L'ACL 1 n'autorise qu'un PC","G0/1 est éteinte","Il faut redémarrer le routeur"],
   e:"Sans overload, une adresse = un poste. Ajoute overload : ip nat inside source list 1 interface g0/1 overload.",
   x:["Si un PC sort, l'ACL l'autorise ; les autres sont dans le même réseau.","Si G0/1 était éteinte, personne ne sortirait.","Redémarrer ne change pas la règle."],
   h1:"Quel mot permet à plusieurs postes de partager une adresse ?"},
  {id:'e5',k:'q',s:HC,pre:`ip nat pool INTERNET 203.0.113.10 203.0.113.14 netmask 255.255.255.0
ip nat inside source list 1 pool PUBLIC`,
   q:"La NAT dynamique ne traduit rien. Où est l'erreur ?",
   o:["La règle appelle le pool PUBLIC, mais le pool créé s'appelle INTERNET","Le netmask devrait être 0.0.0.255","Le pool doit commencer à .1","Il faut overload dans ip nat pool"],
   e:"Le nom du pool doit être exactement le même dans les deux commandes. Corrige la règle (ip nat inside source list 1 pool INTERNET) ou renomme le pool.",
   x:["netmask attend un vrai masque de sous-réseau : 255.255.255.0 est juste.","Un pool peut commencer à n'importe quelle adresse du réseau public.","overload se met à la fin de la règle ip nat inside source, pas dans ip nat pool."],
   h1:"Compare le nom après ip nat pool et le nom après pool dans la règle."},
  {id:'e6',k:'q',s:HC,pre:`interface GigabitEthernet0/0
 ip nat inside
interface GigabitEthernet0/1
 ip nat outside
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat inside source list 1 interface GigabitEthernet0/1 overload
! show ip route : aucune ligne « S* 0.0.0.0/0 »`,
   q:"La NAT est juste, mais aucun paquet ne part vers Internet. Que manque-t-il ?",
   o:["La route par défaut vers le FAI : ip route 0.0.0.0 0.0.0.0 203.0.113.1","Une deuxième ACL","Le mot overload","ip nat outside sur G0/0"],
   e:"La NAT traduit, mais c'est le routage qui envoie le paquet. Sans route vers Internet, R1 jette les paquets avant même de les traduire.",
   x:["Une seule ACL suffit.","overload est déjà là.","G0/0 est côté réseau local : inside est juste."],
   h1:"La NAT change les adresses ; qui décide par où le paquet part ?"},
  {id:'e7',k:'q',s:HC,pre:`ip nat inside source static 203.0.113.10 192.168.1.100`,
   q:"Depuis Internet, http://203.0.113.10 ne répond pas. Quel est le problème ?",
   o:["Les adresses sont inversées : d'abord la privée 192.168.1.100, puis la publique 203.0.113.10","Il faut ajouter overload","Il faut une ACL pour la NAT statique","Le serveur doit avoir une adresse publique"],
   e:"ip nat inside source static PRIVÉE PUBLIQUE. Ici, le routeur croit que 203.0.113.10 est à l'intérieur. Retire la ligne avec no, puis tape ip nat inside source static 192.168.1.100 203.0.113.10.",
   x:["overload ne s'utilise pas avec une NAT statique.","La NAT statique n'utilise pas d'ACL.","Justement non : la NAT statique permet de garder son adresse privée."],
   h1:"Dans quel ordre écrit-on les deux adresses d'une NAT statique ?"}],
 learn:["Ordre de vérification : côtés, ACL (masque générique), règle (numéro, nom, overload), route par défaut.","Même numéro d'ACL et même nom de pool partout.","show running-config, show ip nat translations et show ip nat statistics pour trouver."]}
],
/* Fiche finale « À retenir » */
fiche:[
 ['Les côtés (mode interface)','interface g0/0 → ip nat inside · interface g0/1 → ip nat outside'],
 ['NAT statique (1 → 1)','ip nat inside source static 192.168.1.100 203.0.113.10'],
 ['Redirection de port','ip nat inside source static tcp 192.168.1.100 80 203.0.113.2 80'],
 ['NAT dynamique (n → m)','access-list 1 permit 192.168.1.0 0.0.0.255 · ip nat pool PUBLIC 203.0.113.10 203.0.113.14 netmask 255.255.255.0 · ip nat inside source list 1 pool PUBLIC'],
 ['PAT (n → 1)','ip nat inside source list 1 interface g0/1 overload'],
 ['Vérifier','show ip nat translations · show ip nat statistics · clear ip nat translation *']],
/* Plan de l'étape Packet Tracer, pour vérifier ce qu'on colle */
pt:{lan:'192.168.10.0',lanIf:'192.168.10.254',wan:'203.0.113.2',fai:'203.0.113.1',srv:'192.168.10.100',srvPub:'203.0.113.10'},
R1
};
})();

/* NAT / PAT pas à pas : affichage, correction sous chaque question, indices en 2 temps, vérification de ce qu'on colle (Packet Tracer).
   Données : window.NATG_DATA (outils/natguide/data.js). Rendu dans <section id="natg"> au premier affichage (tab('natg') → NATG_RENDER()).
   État : localStorage 'tssr-natg' = {open: partie ouverte, q:{id:{n: essais, ok: 1 si juste, f: juste du 1er coup, h: indices vus, v: dernière réponse}}, st:{"pt:i":1}, run, tr}.
   Fonctions de correction exposées pour les tests Node : window.NATG = {cmdCheck, valCheck, checkRun, checkTr, runBloc}. */
(function(){
const D=window.NATG_DATA;if(!D)return;
const KEY='tssr-natg';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
ST.q=ST.q||{};ST.st=ST.st||{};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};
const qs=()=>D.chap.flatMap(c=>c.qs.map(q=>Object.assign({c},q)));
const qst=id=>ST.q[id]||(ST.q[id]={n:0,ok:0,h:0});

/* ---------- Correction d'une commande Cisco ---------- */
const IFT={g:'gigabitethernet',f:'fastethernet',s:'serial',lo:'loopback'};
function ifNorm(t){const m=/^([a-z]+)\s*(\d[\d\/.]*)$/i.exec(t||'');if(!m)return null;const l=m[1].toLowerCase();
  for(const [k,full] of Object.entries(IFT)){if(full.startsWith(l)&&l.startsWith(k==='lo'?'lo':k))return k+m[2]}return null}
const isIf=t=>/^(g|f|s|lo)\d/i.test(t);
const isKw=t=>/^[a-z][a-z-]*$/.test(t);
function toks(s,exp){let t=String(s||'').trim().split(/\s+/).filter(Boolean);
  if(t[0]&&t[0].toLowerCase()==='do'&&!(exp||'').startsWith('do '))t=t.slice(1);
  const r=[];for(let i=0;i<t.length;i++){if(/^[a-z]+$/i.test(t[i])&&t[i+1]&&/^\d/.test(t[i+1])&&ifNorm(t[i]+t[i+1])){r.push(t[i]+t[i+1]);i++}else r.push(t[i])}return r}
function tokEq(e,g){if(g==null)return 0;if(isIf(e))return ifNorm(g)===ifNorm(e)?1:0;
  if(isKw(e)){const l=g.toLowerCase();return l.length>=Math.min(e.length,2)&&e.startsWith(l)?1:0}
  if(g===e)return 1;if(g.toLowerCase()===e.toLowerCase())return 2;return 0}
/* renvoie {ok, i (1er mot faux), exp, got, casse} pour la réponse la plus proche */
function cmdCheck(user,answers){let best=null;
  for(const a of answers){const E=a.split(/\s+/),G=toks(user,a);let i=0,casse=false;
    for(;i<Math.max(E.length,G.length);i++){const r=tokEq(E[i]||'',G[i]);if(E[i]==null||!r)break;if(r===2)casse=true}
    const ok=i>=E.length&&G.length===E.length&&!casse;const res={ok,i,exp:E[i],got:G[i],casse,a,len:E.length,glen:G.length};
    if(ok)return res;if(!best||i>best.i)best=res}
  return best}
function cmdWhy(r){if(r.casse&&r.i>=r.len)return"Attention aux majuscules : un nom (pool, nom d'hôte…) doit être écrit exactement pareil partout.";
  if(r.got==null)return`Ta commande s'arrête trop tôt : il manque la suite à partir du mot n° ${r.i+1}.`;
  if(r.exp==null)return`Il y a des mots en trop à partir de « ${r.got} ».`;
  return`Le mot n° ${r.i+1} ne va pas : tu as écrit « ${r.got} ».`}
const valCheck=(user,answers)=>answers.some(a=>String(user||'').trim().replace(/\s+/g,' ')===a);

/* ---------- Question « b » : les lignes sont jouées dans le simulateur Cisco ---------- */
function runBloc(text,q){const S=typeof CiscoSim!=='undefined'?CiscoSim:(window.CiscoSim||null);if(!S)return null;
  const N=S.mkNet([S.R('R1')],[]);S.preset(N,'R1',['conf t','hostname R1','int g0/0','ip address 192.168.1.254 255.255.255.0','no shut','int g0/1','ip address 203.0.113.2 255.255.255.0','no shut','exit','ip route 0.0.0.0 0.0.0.0 203.0.113.1','end']);
  const d=N.devs.R1;S.exec(N,'R1','enable');if(/config\)#$/.test(q.mode))S.exec(N,'R1','configure terminal');
  const lines=String(text||'').split('\n').map(x=>x.trim()).filter(x=>x&&!x.startsWith('!'));
  const L=lines.map(l=>{const p=S.prompt(d,N);let o='';try{o=(S.exec(N,'R1',l)||{}).out||''}catch(e){o='% Erreur'}o=String(o);const bad=/^\s*%/m.test(o);return{p,l,o:bad?(o.split('\n').find(x=>/^\s*%/.test(x))||o).trim():o,bad}});
  const C=q.ck.map(([t,f,w,fix])=>{let ok=false;try{ok=!!f(d)}catch(e){}return{t,ok,w,fix}});
  return{L,C,ok:lines.length>0&&C.every(x=>x.ok)&&!L.some(x=>x.bad)}}

/* ---------- Vérification de ce qu'on colle (étape Packet Tracer) ---------- */
const ipRe=/^\d{1,3}(\.\d{1,3}){3}$/;
function parseRun(t){const R={ifs:{},acl:{},pools:{},dyn:[],st:[],routes:[],any:false};let cur=null;
  for(const raw of String(t||'').split(/\r?\n/)){const l=raw.replace(/\s+$/,''),s=l.trim();let m;
    if(!s||s==='!')continue;
    if((m=/^interface\s+(\S+)/i.exec(s))){cur=R.ifs[m[1]]={n:m[1],ip:null,nat:null};R.any=true;continue}
    if(/^\s/.test(l)&&cur){if((m=/^ip address (\S+) (\S+)/i.exec(s)))cur.ip=m[1];else if((m=/^ip nat (inside|outside)$/i.exec(s)))cur.nat=m[1].toLowerCase();continue}
    cur=null;
    if((m=/^access-list (\d+) (permit|deny) (\S+)(?: (\S+))?/i.exec(s))){(R.acl[m[1]]=R.acl[m[1]]||[]).push({act:m[2].toLowerCase(),net:m[3],w:m[4]||null});R.any=true}
    else if((m=/^ip nat pool (\S+) (\S+) (\S+) (?:netmask (\S+)|prefix-length (\d+))/i.exec(s))){R.pools[m[1]]={a:m[2],b:m[3],mask:m[4]||null,pl:m[5]||null};R.any=true}
    else if((m=/^ip nat inside source list (\S+) (?:interface (\S+)|pool (\S+))( overload)?/i.exec(s))){R.dyn.push({acl:m[1],ifn:m[2]||null,pool:m[3]||null,ov:!!m[4]});R.any=true}
    else if((m=/^ip nat inside source static (?:(tcp|udp) )?(\S+) (?:(\d+) )?(\S+)/i.exec(s))){R.st.push({p:m[1]||null,l:m[2],g:m[4]});R.any=true}
    else if((m=/^ip route 0\.0\.0\.0 0\.0\.0\.0 (\S+)/i.exec(s))){R.routes.push(m[1]);R.any=true}}
  return R}
const in24=(a,net)=>a&&a.split('.').slice(0,3).join('.')===net.split('.').slice(0,3).join('.');
function checkRun(text,P){P=P||D.pt;const R=parseRun(text),I=[];const add=(s,t,w,fix)=>I.push({s,t,w:w||'',fix:fix||''});
  if(!R.any)return{unk:true,I:[{s:2,t:"Je ne reconnais pas un show running-config",w:"Sur R1, en mode privilégié (R1#), tape show running-config, appuie sur Espace jusqu'à la fin, puis copie tout le texte et colle-le ici."}]};
  const ifs=Object.values(R.ifs),lan=ifs.find(i=>in24(i.ip,P.lan)),wan=ifs.find(i=>i.ip===P.wan);
  if(!lan)add(2,"Interface du réseau local "+P.lanIf+" introuvable","Vérifie l'étape 4 : interface g0/0, ip address "+P.lanIf+" 255.255.255.0.",'ip address '+P.lanIf+' 255.255.255.0');
  else if(lan.nat==='inside')add(1,lan.n+" (réseau local) est inside");
  else add(0,lan.n+" (réseau local) n'est pas inside",lan.nat==='outside'?"Les côtés sont inversés : l'interface du réseau local doit être inside.":"Sans ip nat inside sur l'interface du réseau local, les paquets des postes ne sont pas traduits.",'interface '+lan.n+' → ip nat inside');
  if(!wan)add(2,"Interface vers le FAI ("+P.wan+") introuvable","Vérifie l'étape 4 : interface g0/1, ip address "+P.wan+" 255.255.255.0.",'ip address '+P.wan+' 255.255.255.0');
  else if(wan.nat==='outside')add(1,wan.n+" (vers le FAI) est outside");
  else add(0,wan.n+" (vers le FAI) n'est pas outside",wan.nat==='inside'?"Les côtés sont inversés : l'interface vers Internet doit être outside.":"Sans interface outside, le routeur ne traduit rien.",'interface '+wan.n+' → ip nat outside');
  if(R.routes.some(r=>r===P.fai||/^g/i.test(r)))add(1,"Route par défaut vers le FAI");
  else add(0,"Pas de route par défaut vers le FAI","La NAT change les adresses, mais c'est la route qui envoie les paquets vers Internet.",'ip route 0.0.0.0 0.0.0.0 '+P.fai);
  const st=R.st.find(x=>!x.p&&x.l===P.srv&&x.g===P.srvPub),rev=R.st.find(x=>x.l===P.srvPub&&x.g===P.srv);
  if(st)add(1,"NAT statique : "+P.srv+" → "+P.srvPub);
  else if(rev)add(0,"NAT statique : adresses inversées","On écrit d'abord l'adresse privée, puis l'adresse publique.",'ip nat inside source static '+P.srv+' '+P.srvPub);
  else add(0,"NAT statique de Server0 absente","C'est l'étape 7 : elle publie le serveur web sur Internet.",'ip nat inside source static '+P.srv+' '+P.srvPub);
  const r=R.dyn[R.dyn.length-1];
  if(!r)add(0,"Aucune règle ip nat inside source list","C'est elle qui fait sortir les postes (étapes 8 et 9).",'ip nat inside source list 1 interface g0/1 overload');
  else{const A=R.acl[r.acl];
    if(!A)add(0,"La règle utilise l'ACL "+r.acl+", qui n'existe pas","Le numéro après list doit être celui de ton access-list."+(Object.keys(R.acl).length?" Tu as créé : "+Object.keys(R.acl).join(', ')+'.':''),'access-list '+r.acl+' permit '+P.lan+' 0.0.0.255');
    else{const ok=A.some(x=>x.act==='permit'&&x.net===P.lan&&x.w==='0.0.0.255'),mask=A.some(x=>x.net===P.lan&&x.w==='255.255.255.0');
      if(ok)add(1,"ACL "+r.acl+" : "+P.lan+" 0.0.0.255");
      else add(0,"ACL "+r.acl+" ne désigne pas le réseau local",mask?"Tu as mis le masque de sous-réseau : dans une ACL, c'est le masque générique 0.0.0.255.":"L'ACL doit autoriser "+P.lan+" avec le masque générique 0.0.0.255.",'access-list '+r.acl+' permit '+P.lan+' 0.0.0.255')}
    if(r.pool){const p=R.pools[r.pool];
      if(!p)add(0,"La règle appelle le pool "+r.pool+", qui n'existe pas","Le nom doit être exactement le même (majuscules comprises)."+(Object.keys(R.pools).length?" Pool créé : "+Object.keys(R.pools).join(', ')+'.':''),'ip nat pool '+r.pool+' 203.0.113.20 203.0.113.21 netmask 255.255.255.0');
      else if(p.mask&&p.mask!=='255.255.255.0')add(0,"Pool "+r.pool+" : netmask "+p.mask,"netmask attend le masque de sous-réseau du réseau public : 255.255.255.0.",'ip nat pool '+r.pool+' '+p.a+' '+p.b+' netmask 255.255.255.0');
      else add(1,"Pool "+r.pool+" : "+p.a+" à "+p.b);
      add(2,"Tu en es à la NAT dynamique (étape 8)","Pour finir, l'étape 9 remplace cette règle par la PAT sur G0/1 (avec overload).",'ip nat inside source list '+r.acl+' interface g0/1 overload')}
    else{const good=wan&&ifNorm(r.ifn.replace(/^GigabitEthernet/i,'g').replace(/^FastEthernet/i,'f'))===ifNorm(wan.n.replace(/^GigabitEthernet/i,'g').replace(/^FastEthernet/i,'f'));
      if(!good)add(0,"La règle utilise "+r.ifn+", pas l'interface vers le FAI","L'adresse publique est celle de l'interface outside (G0/1).",'ip nat inside source list '+r.acl+' interface g0/1 overload');
      else if(!r.ov)add(0,"PAT sans overload","Sans overload, un seul poste à la fois peut sortir.",'ip nat inside source list '+r.acl+' interface '+r.ifn+' overload');
      else add(1,"PAT : list "+r.acl+" interface "+r.ifn+" overload")}}
  return{I,ok:I.every(x=>x.s===1)}}
function checkTr(text,P){P=P||D.pt;const I=[];const rows=String(text||'').split(/\r?\n/).map(l=>l.trim().split(/\s+/)).filter(t=>t.length>=3&&/^(icmp|tcp|udp|---)$/i.test(t[0]));
  if(!rows.length)return{unk:true,I:[{s:2,t:"Je ne reconnais pas un show ip nat translations",w:"Sur R1 (R1#), tape show ip nat translations juste après un ping depuis PC0, puis colle le résultat."}]};
  const ip=x=>(x||'').split(':')[0];
  const st=rows.find(t=>ip(t[1])===P.srvPub&&ip(t[2])===P.srv);
  st?I.push({s:1,t:"Ligne statique : "+P.srvPub+" ↔ "+P.srv}):I.push({s:0,t:"Pas de ligne pour Server0",w:"La NAT statique (étape 7) ajoute une ligne permanente --- "+P.srvPub+" "+P.srv+".",fix:'ip nat inside source static '+P.srv+' '+P.srvPub});
  const dyn=rows.filter(t=>in24(ip(t[2]),P.lan)&&ip(t[2])!==P.srv);
  if(!dyn.length)I.push({s:2,t:"Aucune traduction pour PC0 ou PC1",w:"Les traductions dynamiques s'effacent au bout d'un moment : fais un ping depuis PC0 vers 198.51.100.10, puis retape la commande tout de suite."});
  else{const pat=dyn.filter(t=>ip(t[1])===P.wan),bad=dyn.filter(t=>!in24(ip(t[1]),P.wan));
    if(bad.length)I.push({s:0,t:"Inside global inattendue : "+bad[0][1],w:"L'Inside global doit être une adresse publique 203.0.113.x."});
    else if(pat.length)I.push({s:1,t:"PAT : "+[...new Set(pat.map(t=>ip(t[2])))].join(', ')+" sortent avec "+P.wan+" (ports différents)"});
    else I.push({s:1,t:"NAT dynamique : "+dyn.map(t=>ip(t[2])+' → '+ip(t[1])).join(', ')})}
  return{I,ok:I.every(x=>x.s===1)}}
window.NATG={cmdCheck,valCheck,checkRun,checkTr,runBloc,parseRun,ifNorm};
if(typeof document==='undefined')return;
const root=document.getElementById('natg');if(!root)return;

/* ---------- Styles (préfixe ng-) ---------- */
const css=document.createElement('style');
css.textContent=`
#natg{display:flex;flex-direction:column;gap:14px}
#natg .ng-head h2{margin:0;font-size:21px}#natg .ng-head p{margin:0;line-height:1.55}
#natg .ng-pills{display:flex;gap:6px;flex-wrap:wrap}
#natg .ng-pill{font:500 14px var(--f-ui);padding:7px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer}
#natg .ng-pill.on{border:2px solid var(--accent,var(--fg));font-weight:700}
#natg .ng-pill.ok::after{content:" ✓";font-weight:700}
#natg .ng-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14px;color:var(--muted)}
#natg .ng-track{flex:1;min-width:120px;height:8px;border:1px solid var(--fg);border-radius:4px}#natg .ng-track i{display:block;height:100%;background:var(--accent,var(--fg))}
#natg .ng-pre{margin:0;font:12.5px/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:10px 12px;overflow-x:auto;white-space:pre}
#natg .ng-wrap{overflow-x:auto}
#natg .ng-t{border-collapse:collapse;width:100%;font-size:14px}
#natg .ng-t th,#natg .ng-t td{border-top:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
#natg .ng-t th{color:var(--muted);font-weight:500}
#natg .ng-t code,#natg .ng-cor code,#natg .ng-step code{font-family:var(--f-mono);font-size:.92em;overflow-wrap:anywhere}
#natg .ng-mots{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;line-height:1.5}
#natg details>summary{cursor:pointer;font-weight:600}
#natg .ng-q{display:flex;flex-direction:column;gap:10px}
#natg .ng-qh{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
#natg .ng-num{font:600 13px var(--f-mono);color:var(--muted)}
#natg .ng-qt{font-weight:600;font-size:16px;line-height:1.45;flex:1;min-width:200px}
#natg .ng-badge{font:500 12px var(--f-mono);border:1px solid var(--line);border-radius:999px;padding:1px 9px;color:var(--muted);white-space:nowrap}
#natg .ng-badge.ok{border:2px solid var(--fg);color:var(--fg);font-weight:700}
#natg .ng-badge.ko{border:2px dashed var(--fg);color:var(--fg)}
#natg .ng-opts{display:flex;flex-direction:column;gap:8px}
#natg .ng-opt{text-align:left;font:15px/1.45 var(--f-ui);padding:11px 14px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer}
#natg .ng-opt:disabled{cursor:default}
#natg .ng-opt.good{border:2px solid var(--fg);font-weight:600}#natg .ng-opt.good::after{content:"  ✓"}
#natg .ng-opt.bad{border:2px dashed var(--fg)}#natg .ng-opt.bad::after{content:"  ✗"}
#natg .ng-opt.out{opacity:.45;text-decoration:line-through}
#natg .ng-in{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#natg .ng-in .p{font:600 14px var(--f-mono);color:var(--muted)}
#natg .ng-in input{flex:1;min-width:180px;font:15px var(--f-mono);padding:9px 10px;border-radius:8px;border:1px solid var(--line);background:var(--sunk);color:var(--fg)}
#natg textarea{width:100%;box-sizing:border-box;min-height:140px;font:14px/1.5 var(--f-mono);background:var(--sunk);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;resize:vertical}
#natg .ng-acts{display:flex;gap:8px;flex-wrap:wrap}
#natg .ng-hint{margin:0;padding:8px 12px;border-left:3px solid var(--accent,var(--fg));background:var(--sunk);border-radius:0 8px 8px 0;line-height:1.5}
#natg .ng-cor{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:8px;line-height:1.5}
#natg .ng-cor.ok{border:2px solid var(--fg)}#natg .ng-cor.ko{border:2px dashed var(--fg)}
#natg .ng-cor p{margin:0}#natg .ng-cor ul{margin:0;padding-left:18px}
#natg .ng-v{font-weight:700;font-size:16px}
#natg .ng-lines{display:flex;flex-direction:column;gap:3px;font:13.5px/1.45 var(--f-mono)}
#natg .ng-l{padding:3px 8px;border-radius:6px;border:1px solid transparent;overflow-wrap:anywhere}
#natg .ng-l.ok::before{content:"✓ ";font-weight:700}#natg .ng-l.ko{border:1px dashed var(--fg)}#natg .ng-l.ko::before{content:"✗ ";font-weight:700}#natg .ng-l.un::before{content:"? ";font-weight:700}
#natg .ng-l .m{display:block;font:13px/1.45 var(--f-ui);color:var(--muted)}
#natg .ng-steps{margin:0;padding-left:0;list-style:none;display:flex;flex-direction:column;gap:10px}
#natg .ng-step{border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
#natg .ng-step.done{border:2px solid var(--fg)}
#natg .ng-step label{display:flex;gap:8px;align-items:baseline;font-weight:600;cursor:pointer}
#natg .ng-step p{margin:0;line-height:1.5}
#natg .ng-learn{margin:0;padding-left:18px;line-height:1.55}
@media (max-width:600px){#natg .ng-qt{font-size:15px}#natg .ng-pre{font-size:11.5px}}`;
document.head.appendChild(css);

/* ---------- Rendu ---------- */
const order={};const shuf=q=>{if(!order[q.id]){const a=q.o.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}order[q.id]=a}return order[q.id]};
const chapDone=c=>c.qs.every(q=>qst(q.id).ok);
const live={};/* état d'affichage des questions : {id:{res, hint, out:[]}} */
function header(){const all=qs(),ok=all.filter(q=>qst(q.id).ok).length,f=all.filter(q=>qst(q.id).f).length,tried=all.filter(q=>qst(q.id).n&&!qst(q.id).ok).length;
  const cur=ST.open||'base';
  return`<div class="card ng-head"><h2>🔁 NAT / PAT pas à pas<\/h2>
  <p>Les 3 types de NAT de ton cours, un par un : d'abord la notion, puis les commandes Cisco, puis des questions corrigées tout de suite. On finit dans Packet Tracer et par un dépannage.<\/p>
  <div class="ng-bar"><span>${ok}/${all.length} questions justes<\/span><span class="ng-track" aria-hidden="true"><i style="width:${Math.round(100*ok/all.length)}%"><\/i><\/span><\/div>
  <p class="empty" style="margin:0;font-size:13.5px">Juste du 1er coup : ${f} · après plusieurs essais : ${ok-f} · pas encore juste : ${tried}<\/p>
  <div class="ng-pills" role="tablist">${D.chap.map((c,i)=>`<button class="ng-pill${c.id===cur?' on':''}${chapDone(c)?' ok':''}" data-ch="${c.id}">${c.ic} ${i+1}. ${esc(c.titre)}<\/button>`).join('')}<button class="ng-pill${cur==='fiche'?' on':''}" data-ch="fiche">📋 À retenir<\/button><\/div><\/div>`}
function qHtml(q,i){const s=qst(q.id),L=live[q.id]||{},badge=s.ok?(s.f?'<span class="ng-badge ok">✓ juste du 1er coup<\/span>':'<span class="ng-badge ok">✓ juste<\/span>'):s.n?'<span class="ng-badge ko">✗ à refaire<\/span>':'';
  let body='';
  if(q.pre)body+=`<pre class="ng-pre">${esc(q.pre)}<\/pre>`;
  if(q.k==='q'){const o=shuf(q),done=!!L.res;
    body+=`<div class="ng-opts">${o.map(k=>{let c='';if(done){if(k===0)c=' good';else if(L.pick===k)c=' bad'}else if((L.out||[]).includes(k))c=' out';
      return`<button class="ng-opt${c}" data-o="${k}"${done||(L.out||[]).includes(k)?' disabled':''}>${esc(q.o[k])}<\/button>`}).join('')}<\/div>`}
  else if(q.k==='b')body+=`<div class="ng-in"><span class="p">${esc(q.mode)}<\/span><\/div><textarea data-ta="${q.id}" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Une commande par ligne">${esc(L.v||'')}<\/textarea>`;
  else body+=`<div class="ng-in">${q.mode?`<span class="p">${esc(q.mode)}<\/span>`:''}<input data-in="${q.id}" value="${esc(L.v||'')}" placeholder="${esc(q.ph||'Tape ta réponse')}" spellcheck="false" autocapitalize="off" autocomplete="off" enterkeyhint="done"><\/div>`;
  const hint=L.hint?`<p class="ng-hint">💡 ${esc(q.h1)}<\/p>${L.hint>1&&q.k!=='q'?`<p class="ng-hint">🔑 ${q.k==='b'?'À taper :':'Réponse :'} <code>${esc(q.k==='b'?q.sol.join(' ⏎ '):q.a[0])}<\/code><br>${esc(q.e)}<\/p>`:''}${L.hint>1&&q.k==='q'?'<p class="ng-hint">🔑 Deux mauvaises réponses sont barrées.<\/p>':''}`:'';
  const acts=L.res?`<div class="ng-acts">${L.res.ok?'':`<button class="btn" data-retry="${q.id}">Réessayer<\/button>`}<\/div>`
    :`<div class="ng-acts">${q.k!=='q'?`<button class="btn primary" data-ok="${q.id}">Vérifier<\/button>`:''}<button class="btn" data-hint="${q.id}">${L.hint?(L.hint>1?'Indice 2 vu':'Indice 2'):'Indice'}<\/button><button class="btn" data-idk="${q.id}">Je ne sais pas<\/button><\/div>`;
  return`<div class="card ng-q" id="ngq-${q.id}"><div class="ng-qh"><span class="ng-num">Q${i+1}<\/span><span class="ng-qt">${esc(q.q)}<\/span>${badge}<\/div>${body}${hint}${acts}${L.res?corr(q,L):''}<p class="empty" style="margin:0;font-size:12.5px">Source : ${esc(q.s)}<\/p><\/div>`}
function corr(q,L){const r=L.res,ok=r.ok;let h=`<div class="ng-cor ${ok?'ok':'ko'}" role="status"><span class="ng-v">${ok?'✓ Juste !':r.idk?'✗ Pas grave, voici la réponse':'✗ Pas tout à fait'}<\/span>`;
  if(q.k==='q'){if(!ok&&L.pick!=null)h+=`<p><b>Ta réponse :<\/b> ${esc(q.o[L.pick])}<br>Pourquoi c'est faux : ${esc(q.x[L.pick-1])}<\/p>`;
    h+=`<p><b>Bonne réponse :<\/b> ${esc(q.o[0])}<\/p><p>${esc(q.e)}<\/p><details><summary>Pourquoi les autres réponses sont fausses<\/summary><ul>${q.x.map((x,k)=>`<li><i>${esc(q.o[k+1])}<\/i> : ${esc(x)}<\/li>`).join('')}<\/ul><\/details>`}
  else if(q.k==='b'){if(r.L&&r.L.length)h+=`<div class="ng-lines">${r.L.map(x=>`<div class="ng-l ${x.bad?'ko':'ok'}"><span style="color:var(--muted)">${esc(x.p)}<\/span>${esc(x.l)}${x.bad?`<span class="m">Le routeur refuse : ${esc(x.o.replace(/\.$/,''))}. Vérifie l'orthographe et le mode (l'invite à gauche).<\/span>`:''}<\/div>`).join('')}<\/div>`;
    if(r.C)h+=`<p><b>Ce que j'ai vérifié dans la configuration obtenue :<\/b><\/p><div class="ng-lines">${r.C.map(c=>`<div class="ng-l ${c.ok?'ok':'ko'}">${esc(c.t)}${c.ok?'':`<span class="m">${esc(c.w)}<br>À taper : <code>${esc(c.fix)}<\/code><\/span>`}<\/div>`).join('')}<\/div>`;
    h+=`<p><b>Une solution :<\/b><\/p><pre class="ng-pre">${esc(q.sol.map(l=>(/^interface|^exit/.test(l)?'':' ')+l).join('\n'))}<\/pre><p>${esc(q.e)}<\/p>`}
  else{if(!ok&&!r.idk){const pg=(q.pg||[]).find(([re])=>re.test(String(L.v||'').trim().replace(/\s+/g,' ')));
      h+=`<p><b>Ta réponse :<\/b> <code>${esc(L.v)}<\/code><\/p><p>Pourquoi : ${esc(pg?pg[1]:q.k==='c'&&r.c?cmdWhy(r.c):"Ce n'est pas la valeur attendue.")}<\/p>`}
    h+=`<p><b>Bonne réponse :<\/b> <code>${esc(q.a[0])}<\/code>${q.mode?` <span class="empty">(à l'invite ${esc(q.mode)})<\/span>`:''}<\/p>${q.a.length>1?`<p class="empty" style="font-size:13px">Accepté aussi : ${q.a.slice(1).map(x=>`<code>${esc(x)}<\/code>`).join(' · ')}<\/p>`:''}<p>${esc(q.e)}<\/p>${q.k==='c'?'<p class="empty" style="font-size:13px">Les abréviations sont acceptées (int, g0/1, sh…), comme sur un vrai routeur.<\/p>':''}`}
  return h+'<\/div>'}
function chapHtml(c){const i=D.chap.indexOf(c);let h=`<div class="card"><span class="eyebrow">Partie ${i+1} · environ ${c.min} min<\/span><h3 style="margin:0">${c.ic} ${esc(c.titre)}<\/h3>${c.notion}
  ${c.schema?`<pre class="ng-pre">${esc(c.schema)}<\/pre>`:''}
  <details open><summary>Les mots à connaître<\/summary><ul class="ng-mots">${c.mots.map(([t,d])=>`<li><b>${esc(t)}<\/b> : ${esc(d)}<\/li>`).join('')}<\/ul><\/details>
  ${c.cmds?`<details open><summary>Les commandes<\/summary><div class="ng-wrap"><table class="ng-t"><tr><th>Commande<\/th><th>Invite (mode)<\/th><th>Ce qu'elle fait<\/th><\/tr>${c.cmds.map(([k,m,d])=>`<tr><td><code>${esc(k)}<\/code><\/td><td><code>${esc(m)}<\/code><\/td><td>${esc(d)}<\/td><\/tr>`).join('')}<\/table><\/div><\/details>`:''}<\/div>`;
  if(c.steps)h+=`<div class="card"><h3 style="margin:0">Les étapes dans Packet Tracer<\/h3><ol class="ng-steps">${c.steps.map((s,k)=>{const dn=!!ST.st[c.id+':'+k];
    return`<li class="ng-step${dn?' done':''}"><label><input type="checkbox" data-st="${c.id}:${k}"${dn?' checked':''}> ${k+1}. ${esc(s.t)}<\/label><p>${esc(s.d)}<\/p>${s.c?`<div class="ng-wrap"><table class="ng-t">${s.c.map(([k2,d2])=>`<tr><td><code>${esc(k2)}<\/code><\/td><td>${esc(d2)}<\/td><\/tr>`).join('')}<\/table><\/div>`:''}<\/li>`}).join('')}<\/ol><\/div>`;
  h+=`<h3 style="margin:4px 0 0">Questions (${c.qs.length})<\/h3>`+c.qs.map((q,k)=>qHtml(q,k)).join('');
  if(c.verif)h+=verifHtml();
  h+=`<div class="card"><h3 style="margin:0">✅ Ce que tu as appris<\/h3><ul class="ng-learn">${c.learn.map(x=>`<li>${esc(x)}<\/li>`).join('')}<\/ul>
   <div class="ng-acts">${c.lab?`<button class="btn" data-lab="${c.lab.id}">🔌 Pratiquer dans le simulateur<\/button>`:''}${D.chap[i+1]?`<button class="btn primary" data-ch="${D.chap[i+1].id}">Partie suivante : ${esc(D.chap[i+1].titre)} →<\/button>`:`<button class="btn primary" data-ch="fiche">📋 Voir la fiche à retenir →<\/button>`}<\/div>
   ${c.lab?`<p class="empty" style="margin:0;font-size:13px">${esc(c.lab.t)}<\/p>`:''}<\/div>`;
  return h}
const EX_RUN=`interface GigabitEthernet0/0
 ip address 10.20.0.254 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/1
 ip address 198.18.0.2 255.255.255.0
 ip nat outside
!
ip nat inside source list 5 interface GigabitEthernet0/1 overload
ip nat inside source static 10.20.0.50 198.18.0.50
ip route 0.0.0.0 0.0.0.0 198.18.0.1
!
access-list 5 permit 10.20.0.0 0.0.0.255`;
const EX_TR=`Pro  Inside global      Inside local       Outside local      Outside global
icmp 198.18.0.2:3       10.20.0.11:3       192.0.2.10:3       192.0.2.10:3
---  198.18.0.50        10.20.0.50         ---                ---`;
function verifHtml(){const box=(k,t,ex,res)=>`<div class="card ng-q"><h3 style="margin:0">${t}<\/h3><textarea data-pv="${k}" spellcheck="false" autocapitalize="off" placeholder="Colle ici">${esc(ST[k]||'')}<\/textarea>
  <div class="ng-acts"><button class="btn primary" data-pvc="${k}">Vérifier ma réponse<\/button><\/div>
  <details><summary>Voir un exemple de ce qu'il faut coller<\/summary><p class="empty" style="margin:4px 0;font-size:13px">Sur un autre réseau (10.20.0.x), pour ne pas te donner la réponse : c'est la forme qui compte.<\/p><pre class="ng-pre">${esc(ex)}<\/pre><\/details>${res||''}<\/div>`;
  const rv=k=>{const t=ST[k];if(!t||!live['pv:'+k])return'';const r=k==='run'?checkRun(t):checkTr(t);
    return`<div class="ng-cor ${r.ok?'ok':'ko'}"><span class="ng-v">${r.ok?'✓ Tout est juste !':r.unk?'? Je ne peux pas lire ce texte':'Voici ce que j’ai trouvé'}<\/span><div class="ng-lines">${r.I.map(x=>`<div class="ng-l ${x.s===1?'ok':x.s===0?'ko':'un'}">${esc(x.t)}${x.w?`<span class="m">${esc(x.w)}${x.fix?`<br>À taper : <code>${esc(x.fix)}<\/code>`:''}<\/span>`:''}<\/div>`).join('')}<\/div><\/div>`};
  return`<h3 style="margin:4px 0 0">Vérifier ce que tu as fait<\/h3>`+box('run','1. Colle le show running-config de R1',EX_RUN,rv('run'))+box('tr','2. Colle le show ip nat translations de R1 (juste après un ping de PC0)',EX_TR,rv('tr'))}
function ficheHtml(){return`<div class="card"><h3 style="margin:0">📋 NAT / PAT : à retenir<\/h3><div class="ng-wrap"><table class="ng-t">${D.fiche.map(([t,c])=>`<tr><th>${esc(t)}<\/th><td>${c.split(' · ').map(x=>`<code>${esc(x)}<\/code>`).join('<br>')}<\/td><\/tr>`).join('')}<\/table><\/div>
  <p style="margin:0;line-height:1.55">Vocabulaire du cours : <b>Inside local<\/b> = adresse privée du poste ; <b>Inside global<\/b> = adresse publique qui le représente. 1 → 1 = statique ; n → m = pool ; n → 1 = PAT (overload).<\/p>
  <p style="margin:0;line-height:1.55">Dépannage : côtés inside / outside → ACL (masque générique) → règle (même numéro, même nom de pool, overload) → route par défaut.<\/p>
  <div class="ng-acts"><button class="btn" data-goq="1">📝 QCM du cours sur NAT / PAT<\/button><button class="btn" data-lab="nat">🔌 Lab « NAT et PAT »<\/button><button class="btn" data-lab="natdyn">🔌 Lab « NAT dynamique avec un pool »<\/button><button class="btn" data-print="1">🖨️ Imprimer<\/button><\/div><\/div>
  <div class="card"><p class="empty" style="margin:0;font-size:13px;line-height:1.5">${D.src}<\/p><\/div>`}
function render(){const cur=ST.open||'base',c=D.chap.find(x=>x.id===cur);
  root.innerHTML=header()+(c?chapHtml(c):ficheHtml());wire()}

/* ---------- Réponses ---------- */
function record(q,ok,why,given){const s=qst(q.id),first=!s.n&&!s.ok,was=!!s.ok;s.n++;
  if(ok&&!s.ok){s.ok=1;if(first&&!s.h)s.f=1}
  if(first){try{if(typeof tally==='function')tally('natg',ok,q.id)}catch(e){}}else if(ok&&!was){try{window.TSSRRes&&TSSRRes(true,'natg:'+q.id)}catch(e){}}
  if(!ok){try{window.TSSRErrAdd&&window.TSSRErrAdd({k:'nat',lab:q.id,cmd:q.q,tip:(given?'Ta réponse : '+given+'. ':'')+(why||q.e),fix:q.k==='q'?q.o[0]:q.k==='b'?q.sol.join(' ⏎ '):q.a[0],ln:'NAT / PAT pas à pas',lt:q.c.titre})}catch(e){}}
  save()}
function answer(q,val){const L=live[q.id]=live[q.id]||{};
  if(q.k==='q'){L.pick=val;const ok=val===0;L.res={ok};record(q,ok,ok?'':q.x[val-1],q.o[val])}
  else if(q.k==='b'){L.v=val;const r=runBloc(val,q);if(!r){L.res={ok:false,L:[],C:null};return}L.res=r;record(q,r.ok,r.C.filter(x=>!x.ok).map(x=>x.w).join(' '),'')}
  else{L.v=val;let ok,c=null;if(q.k==='c'){c=cmdCheck(val,q.a);ok=c.ok}else ok=valCheck(val,q.a);L.res={ok,c};
    const pg=(q.pg||[]).find(([re])=>re.test(String(val||'').trim().replace(/\s+/g,' ')));record(q,ok,pg?pg[1]:(c?cmdWhy(c):''),val)}
  render();const e=document.getElementById('ngq-'+q.id);e&&e.querySelector('.ng-cor')&&e.querySelector('.ng-cor').scrollIntoView({block:'nearest'})}
function wire(){const Q=Object.fromEntries(qs().map(q=>[q.id,q]));
  root.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{ST.open=b.dataset.ch;save();render();root.scrollIntoView({block:'start'})});
  root.querySelectorAll('.ng-q [data-o]').forEach(b=>b.onclick=()=>{const id=b.closest('.ng-q').id.slice(4);answer(Q[id],+b.dataset.o)});
  root.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{const q=Q[b.dataset.ok],el=root.querySelector(`[data-in="${q.id}"],[data-ta="${q.id}"]`),v=el?el.value:'';if(!v.trim()){el&&el.focus();return}answer(q,v)});
  root.querySelectorAll('[data-in]').forEach(i=>{i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();root.querySelector(`[data-ok="${i.dataset.in}"]`).click()}};i.oninput=()=>{(live[i.dataset.in]=live[i.dataset.in]||{}).v=i.value}});
  root.querySelectorAll('[data-ta]').forEach(t=>t.oninput=()=>{(live[t.dataset.ta]=live[t.dataset.ta]||{}).v=t.value});
  root.querySelectorAll('[data-hint]').forEach(b=>b.onclick=()=>{const q=Q[b.dataset.hint],L=live[q.id]=live[q.id]||{};if((L.hint||0)>=2)return;L.hint=(L.hint||0)+1;qst(q.id).h=1;save();
    if(L.hint===2&&q.k==='q'){const w=shuf(q).filter(k=>k!==0);L.out=w.slice(0,2)}render();const e=document.getElementById('ngq-'+q.id);e&&e.scrollIntoView({block:'nearest'})});
  root.querySelectorAll('[data-idk]').forEach(b=>b.onclick=()=>{const q=Q[b.dataset.idk],L=live[q.id]=live[q.id]||{};L.res={ok:false,idk:true};if(q.k==='b')L.res.L=[];record(q,false,'',"je ne sais pas");render()});
  root.querySelectorAll('[data-retry]').forEach(b=>b.onclick=()=>{const L=live[b.dataset.retry]||{};delete L.res;delete L.pick;if(Q[b.dataset.retry].k!=='b')L.v='';render();const i=root.querySelector(`[data-in="${b.dataset.retry}"],[data-ta="${b.dataset.retry}"]`);i&&i.focus()});
  root.querySelectorAll('[data-st]').forEach(c=>c.onchange=()=>{if(c.checked)ST.st[c.dataset.st]=1;else delete ST.st[c.dataset.st];save();c.closest('.ng-step').classList.toggle('done',c.checked)});
  root.querySelectorAll('[data-pv]').forEach(t=>t.oninput=()=>{ST[t.dataset.pv]=t.value;save()});
  root.querySelectorAll('[data-pvc]').forEach(b=>b.onclick=()=>{const k=b.dataset.pvc;ST[k]=root.querySelector(`[data-pv="${k}"]`).value;save();live['pv:'+k]=1;const r=k==='run'?checkRun(ST[k]):checkTr(ST[k]);
    try{if(typeof tally==='function'&&!r.unk)tally('natg',r.ok,'pv:'+k)}catch(e){}
    if(!r.unk)r.I.filter(x=>x.s===0).forEach(x=>{try{window.TSSRErrAdd&&window.TSSRErrAdd({k:'nat',lab:'pt',cmd:x.t,tip:x.w,fix:x.fix,ln:'NAT / PAT pas à pas',lt:'Dans Packet Tracer'})}catch(e){}});
    render();const e=root.querySelector(`[data-pv="${k}"]`);e&&e.closest('.ng-q').querySelector('.ng-cor')&&e.closest('.ng-q').querySelector('.ng-cor').scrollIntoView({block:'nearest'})});
  root.querySelectorAll('[data-lab]').forEach(b=>b.onclick=()=>{const m=document.querySelector('#sideNav button[data-tab="cisco"]');if(!m)return;m.click();setTimeout(()=>{const s=document.querySelector(`#ciLabs .sc[data-v="${b.dataset.lab}"]`);s&&s.click()},60)});
  root.querySelectorAll('[data-goq]').forEach(b=>b.onclick=()=>{try{goQuiz('NAT / PAT','qcm')}catch(e){}});
  root.querySelectorAll('[data-print]').forEach(b=>b.onclick=()=>window.print())}
window.NATG_RENDER=render;
if(!root.hidden)render();
window.NATG_OPEN=id=>{const c=id==='pt'?D.chap.find(x=>x.id==='pt'):D.chap.find(x=>x.qs.some(q=>q.id===id));if(!c)return;ST.open=c.id;save();render();setTimeout(()=>{const e=document.getElementById('ngq-'+id)||root.querySelector('[data-pv]');e&&e.scrollIntoView({block:'center'})},30)};
})();

/* 🪟 Windows simulé pour s'entraîner « en vrai » (demande de Dimitri du 15/12/2026 : « des fenêtres qui s'ouvrent pour créer des
   utilisateurs, leur donner ou enlever les droits »). Dessiné pour l'appli (aucune image Microsoft) ; textes proches de Windows 11 en français.
   Fenêtres : Gestion de l'ordinateur (Utilisateurs et groupes locaux), Explorateur (Propriétés > Sécurité, Modifier, Avancé : héritage et
   Accès effectif ; Partage avancé), Gestion des disques (initialiser MBR / GPT, nouveau volume simple, supprimer).
   Règles NTFS du cours : cumul, refus prioritaire, explicite avant hérité, aucune ACE = refus ; réseau = le plus restrictif.
   Simplifications : les modifications s'appliquent tout de suite (pas de bouton Appliquer), pas de CRÉATEUR PROPRIÉTAIRE, pas de fichiers.
   Missions (TP MDM-GA) vérifiées en direct. État : localStorage 'tssr-drt-win' = {m: mission, W: poste, ok:{mission:1}, h:{tâche:niveau}}.
   window.WINSIM = {mount, eff, M (missions), base} */
(function(){
const KEY='tssr-drt-win';
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}ST.ok=ST.ok||{};ST.h=ST.h||{};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const low=s=>String(s||'').trim().toLowerCase();

/* ---------- autorisations NTFS ---------- */
const P=['CT','M','LE','AC','L','E'];
const PN={CT:'Contrôle total',M:'Modification',LE:'Lecture et exécution',AC:'Affichage du contenu du dossier',L:'Lecture',E:'Écriture'};
const IMP={CT:['M','LE','AC','L','E'],M:['LE','AC','L','E'],LE:['AC','L'],AC:[],L:[],E:[]};
const tick=(s,p)=>[...new Set([...s,p,...IMP[p]])];
const untick=(s,p)=>s.filter(x=>x!==p&&!IMP[x].includes(p));
const lvl=s=>!s||!s.length?'':s.includes('CT')?'Contrôle total':s.includes('M')?'Modification':s.includes('LE')&&s.includes('E')?'Lecture et exécution, Écriture':s.includes('LE')?'Lecture et exécution':s.includes('L')&&s.includes('E')?'Lecture, Écriture':s.includes('E')?'Écriture':s.includes('L')?'Lecture':'Spéciales';
const SP=['CT','M','L'],SPN={CT:'Contrôle total',M:'Modifier',L:'Lecture'},SIMP={CT:['M','L'],M:['L'],L:[]};
const SPEC=['Système','Utilisateurs authentifiés','Tout le monde'];
const ACT={lire:'L',ecrire:'E',suppr:'M',perm:'CT'},ACTN={lire:'lire',ecrire:'écrire',suppr:'supprimer',perm:'changer les autorisations'};

/* ---------- le poste ---------- */
function base(){return{
 users:{technicien:{fn:'Technicien',dis:0},Administrateur:{fn:'',dis:1,b:1},'Invité':{fn:'',dis:1,b:1}},
 groups:{Administrateurs:{d:'Les membres du groupe Administrateurs disposent d’un accès complet',m:['Administrateur','technicien'],b:1},Utilisateurs:{d:'Les utilisateurs ne peuvent pas effectuer de modifications à l’échelle du système',m:['technicien'],b:1},'Invités':{d:'Accès limité, comme les utilisateurs',m:['Invité'],b:1}},
 disks:[{n:0,size:60,st:'GPT',parts:[{hid:'Partition du système EFI',size:0.1},{l:'C',name:'system',fs:'NTFS',size:59,sys:1},{hid:'Partition de récupération',size:0.9}]},{n:1,size:200,st:null,parts:[]}],
 fs:{'C:\\':{vol:1,sys:1,acl:[],inh:0}}}}
const rootAcl=()=>[{w:'Administrateurs',a:tick([],'CT'),d:[]},{w:'Système',a:tick([],'CT'),d:[]},{w:'Utilisateurs authentifiés',a:tick([],'M'),d:[]},{w:'Utilisateurs',a:tick([],'LE'),d:[]}];
function addUsers(W){for(const u of ['professeur','eleve'])W.users[u]={fn:'',dis:0};W.groups.Utilisateurs.m.push('professeur','eleve');
 W.groups.GRP_Professeurs={d:'',m:['professeur']};W.groups.GRP_Eleves={d:'',m:['eleve']};return W}
function addVol(W,dn,l,name,size,fs){const d=W.disks[dn];d.parts.push({l,name,fs,size});W.fs[l+':\\']={vol:1,fs,acl:fs==='NTFS'?rootAcl():null,inh:0};return W}
function addDisk(W){W.disks[1].st='GPT';addVol(W,1,'D','data',100,'NTFS');addVol(W,1,'E','sauvegarde',100,'NTFS');return W}
const MXE={Commun:{P:'M',E:'L'},Professeurs:{P:'M',E:null},Eleves:{P:'M',E:'M'}};
function addMatrix(W){for(const [f,r] of Object.entries(MXE)){const acl=[{w:'Administrateurs',a:tick([],'CT'),d:[]},{w:'Système',a:tick([],'CT'),d:[]},{w:'GRP_Professeurs',a:tick([],r.P),d:[]}];
  if(r.E)acl.push({w:'GRP_Eleves',a:tick([],r.E==='L'?'LE':r.E),d:[]});W.fs['D:\\'+f]={acl,inh:0}}
 W.fs['E:\\'].acl=[{w:'Administrateurs',a:tick([],'CT'),d:[]},{w:'Système',a:tick([],'CT'),d:[]}];return W}

const par=p=>{if(/^[A-Z]:\\$/.test(p))return null;const i=p.lastIndexOf('\\');const q=p.slice(0,i);return /^[A-Z]:$/.test(q)?q+'\\':q};
const nm=p=>/^[A-Z]:\\$/.test(p)?p:p.slice(p.lastIndexOf('\\')+1);
/* ACL complète d'un objet : lignes explicites (g = 0) puis lignes héritées, génération par génération (g = 1 parent, 2 grand-parent…).
   fl = drapeaux d'héritage (icacls) : absent = (OI)(CI) ; un dossier hérite d'une ligne qui a (CI), un fichier d'une ligne qui a (OI) ;
   '' = « ce dossier seulement » (pas transmis). Les dossiers intermédiaires transmettent toujours (pas de NP dans le simulateur). */
function chainAcl(W,p,g){const f=W.fs[p];if(!f||!f.acl)return[];let r=f.acl.map(a=>({...a,g,from:g?p:null}));
 if(f.inh&&par(p))r=r.concat(chainAcl(W,par(p),g+1));return r}
const flOk=(fl,file)=>fl==null||(file?/\(OI\)/.test(fl):/\(CI\)/.test(fl));
function aclFull(W,p){const f=W.fs[p];if(!f||!f.acl)return[];return chainAcl(W,p,0).filter(a=>a.g===0||flOk(a.fl,f.file)).map(a=>({...a,h:a.g?1:0}))}
function princ(W,u){const r=[u,'Tout le monde','Utilisateurs authentifiés'];let ch=1;while(ch){ch=0;for(const [g,o] of Object.entries(W.groups))if(!r.includes(g)&&o.m.some(x=>r.includes(x))){r.push(g);ch=1}}return r} /* groupes imbriqués (AGDLP) */
/* droit effectif d'un compte : pour chaque autorisation, refus explicite > autorisation explicite > refus hérité > autorisation héritée */
/* ordre de Windows : lignes explicites (refus puis autorisation), puis héritées du parent (refus puis autorisation), puis du grand-parent… */
function decide(W,u,p,perm){const pr=princ(W,u),A=aclFull(W,p).filter(a=>pr.includes(a.w)),G=[...new Set(A.map(a=>a.g))].sort((x,y)=>x-y);
 for(const g of G)for(const k of ['d','a']){const a=A.find(x=>x.g===g&&x[k].includes(perm));if(a)return{ok:k==='a',a}}return{ok:false,a:null}}
function eff(W,u,p){const o={};for(const x of P)o[x]=decide(W,u,p,x).ok;return o}
function effSh(W,u,p){const s=W.fs[p]&&W.fs[p].sh;if(!s)return null;const pr=princ(W,u),A=s.acl.filter(a=>pr.includes(a.w)),o={};
 for(const x of SP){o[x]=!A.some(a=>a.d.includes(x))&&A.some(a=>a.a.includes(x))}return o}
const can=(W,u,p,act)=>{const f=W.fs[p];if(!f)return false;if(!f.acl)return act!=='perm';return decide(W,u,p,ACT[act]).ok};
const canNet=(W,u,p,act)=>{const s=effSh(W,u,p);if(!s)return false;const need={lire:'L',ecrire:'M',suppr:'M',perm:'CT'}[act];return s[need]&&can(W,u,p,act)};
const aceTxt=a=>`${a.k==='d'?'Refuser':'Autoriser'} pour <b>${esc(a.w)}<\/b> ${a.h?`(hérité de ${esc(a.from)})`:'(explicite)'}`;
function why(W,u,p,act){const r=decide(W,u,p,ACT[act]);if(!r.a)return'aucune ligne ne lui donne ce droit';
 return`la ligne qui décide : ${r.ok?'Autoriser':'Refuser'} ${esc(lvl(r.ok?r.a.a:r.a.d))} pour <b>${esc(r.a.w)}<\/b> ${r.a.h?`(héritée de ${esc(r.a.from)})`:'(explicite)'}`}

/* ---------- missions ---------- */
const U=(W,n)=>W.users[Object.keys(W.users).find(k=>low(k)===low(n))];
const Un=(W,n)=>Object.keys(W.users).find(k=>low(k)===low(n));
const G=(W,n)=>W.groups[Object.keys(W.groups).find(k=>low(k)===low(n))];
const inG=(W,u,g)=>{const x=G(W,g),k=Un(W,u);return !!(x&&k&&x.m.includes(k))};
const vol=(W,l)=>{for(const d of W.disks)for(const p of d.parts)if(p.l===l)return{...p,disk:d.n};return null};
const fold=(W,p)=>Object.keys(W.fs).find(k=>low(k)===low(p));
const R=(ok,msg)=>({ok,msg});
function chkFolder(W,f){const p=fold(W,'D:\\'+f);if(!p)return R(0,`Le dossier D:\\${f} n’existe pas encore.`);const r=MXE[f];
 const direct=W.fs[p].acl.find(a=>['professeur','eleve'].includes(low(a.w)));if(direct)return R(0,`Tu as donné un droit directement au compte <b>${esc(direct.w)}<\/b> : donne-le à son groupe.`);
 if(!can(W,'technicien',p,'perm'))return R(0,'Administrateurs doit garder le contrôle total.');
 const exp={professeur:r.P,eleve:r.E};
 for(const u of ['professeur','eleve'])for(const act of ['lire','ecrire','suppr']){const want=exp[u]==='M'||(exp[u]==='L'&&act==='lire');const got=can(W,u,p,act);
  if(want!==got)return R(0,`<b>${u}<\/b> ${got?'peut':'ne peut pas'} ${ACTN[act]} dans ${esc(p)} alors qu’il ${want?'devrait':'ne devrait pas'} : ${why(W,u,p,act)}.`)}
 return R(1,'')}
const fullW=()=>addMatrix(addDisk(addUsers(base())));
const MISS=[
 {id:'m1',t:'1 · Les comptes et les groupes',ctx:'Le poste MDM-GA vient d’être installé. Seul le compte technicien existe. Crée les comptes des professeurs et des élèves, puis range-les dans des groupes.',
  start:()=>base(),open:['cm'],
  tasks:[
   ['Crée le compte <b>professeur<\/b> (compte actif)',W=>U(W,'professeur')&&!U(W,'professeur').dis?R(1):R(0,U(W,'professeur')?'Le compte est désactivé : décoche « Le compte est désactivé » dans ses propriétés.':''),'Les comptes se créent dans Gestion de l’ordinateur > Utilisateurs et groupes locaux > Utilisateurs.','Clique « Nouvel utilisateur… », tape professeur dans « Nom d’utilisateur », un mot de passe deux fois, puis Créer.'],
   ['Crée le compte <b>eleve<\/b> (compte actif)',W=>U(W,'eleve')&&!U(W,'eleve').dis?R(1):R(0,U(W,'eleve')?'Le compte est désactivé.':''),'Même méthode que pour professeur.','Nouvel utilisateur… → eleve → mot de passe → Créer.'],
   ['Crée les groupes <b>GRP_Professeurs<\/b> et <b>GRP_Eleves<\/b>',W=>G(W,'GRP_Professeurs')&&G(W,'GRP_Eleves')?R(1):R(0),'Les groupes se créent dans le dossier Groupes, à gauche.','Groupes → « Nouveau groupe… » → nom du groupe → Créer (deux fois).'],
   ['Mets professeur dans GRP_Professeurs et eleve dans GRP_Eleves',W=>{if(!inG(W,'professeur','GRP_Professeurs'))return R(0,'professeur n’est pas encore membre de GRP_Professeurs.');if(!inG(W,'eleve','GRP_Eleves'))return R(0,'eleve n’est pas encore membre de GRP_Eleves.');if(inG(W,'eleve','GRP_Professeurs')||inG(W,'professeur','GRP_Eleves'))return R(0,'Un compte est dans le groupe de l’autre : retire-le (moindre privilège).');return R(1)},'Un groupe a une liste de membres. On peut l’ouvrir (double-clic) ou passer par l’onglet « Membre de » du compte.','Double-clic sur GRP_Professeurs → Ajouter… → tape professeur → Vérifier les noms → OK. Pareil pour eleve et GRP_Eleves.'],
   ['Aucun des deux n’est administrateur',W=>inG(W,'professeur','Administrateurs')||inG(W,'eleve','Administrateurs')?R(0,'Retire-le du groupe Administrateurs : ce sont des comptes standard.'):(U(W,'professeur')&&U(W,'eleve')?R(1):R(0)),'Un compte standard est seulement dans Utilisateurs.','Ouvre le groupe Administrateurs : il ne doit contenir que Administrateur et technicien.']],
  fin:'Les droits se donneront aux groupes : pour un nouveau professeur, il suffira de l’ajouter à GRP_Professeurs.'},
 {id:'m2',t:'2 · Le disque de données',ctx:'Un 2e disque de 200 Go a été ajouté au poste. Prépare-le comme dans le TP : une partition « data » (D:) pour les données et une partition « sauvegarde » (E:).',
  start:()=>addUsers(base()),open:['dk'],
  tasks:[
   ['Initialise le disque 1 en <b>GPT<\/b>',W=>W.disks[1].st==='GPT'?R(1):R(0,W.disks[1].st==='MBR'?'Il est en MBR. Le poste démarre en UEFI : on choisit GPT (supprime les volumes, puis clic sur le disque → Convertir en disque GPT).':''),'Un disque neuf doit d’abord être initialisé : on choisit le schéma de partition.','Gestion des disques → clic sur « Disque 1 » → Initialiser le disque → GPT → OK.'],
   ['Crée <b>D:<\/b> nommé « data », NTFS, 100 Go',W=>{const v=vol(W,'D');if(!v)return R(0);if(v.disk!==1)return R(0,'D: doit être sur le disque 1.');if(v.fs!=='NTFS')return R(0,`D: est en ${v.fs} : il faut NTFS pour les droits.`);if(low(v.name)!=='data')return R(0,'Le nom de volume doit être « data ».');if(Math.abs(v.size-100)>1)return R(0,`D: fait ${v.size} Go au lieu de 100.`);return R(1)},'L’espace « Non alloué » du disque sert à créer des volumes.','Clic sur « Non alloué » → Nouveau volume simple… → 100 Go, lettre D, NTFS, nom data → Terminer.'],
   ['Crée <b>E:<\/b> nommé « sauvegarde », NTFS, 100 Go',W=>{const v=vol(W,'E');if(!v)return R(0);if(v.disk!==1)return R(0,'E: doit être sur le disque 1.');if(v.fs!=='NTFS')return R(0,`E: est en ${v.fs}.`);if(low(v.name)!=='sauvegarde')return R(0,'Le nom de volume doit être « sauvegarde ».');if(Math.abs(v.size-100)>1)return R(0,`E: fait ${v.size} Go au lieu de 100.`);return R(1)},'Même méthode avec le reste de l’espace.','Non alloué → Nouveau volume simple… → 100 Go, lettre E, NTFS, sauvegarde.']],
  fin:'Attention : D: et E: sont sur le même disque. Si le disque 1 tombe en panne, tu perds les données ET les sauvegardes (règle 3-2-1).'},
 {id:'m3',t:'3 · Les droits NTFS (matrice du TP)',ctx:'Sur D:, crée les dossiers Commun, Professeurs et Eleves, puis règle les droits : Commun (profs Modification, élèves Lecture), Professeurs (profs Modification, élèves aucun accès), Eleves (profs et élèves Modification). Administrateurs garde le contrôle total.',
  start:()=>addDisk(addUsers(base())),open:['ex'],
  tasks:[
   ['D:\\Commun : profs Modification, élèves Lecture',W=>chkFolder(W,'Commun'),'Un nouveau dossier hérite des droits de D:\\ : Utilisateurs authentifiés y a Modification, donc les élèves pourraient écrire partout.','Propriétés de Commun → Sécurité → Avancé → Désactiver l’héritage → Convertir. Puis Modifier… : supprime Utilisateurs et Utilisateurs authentifiés, ajoute GRP_Professeurs (coche Modification) et GRP_Eleves (Lecture et exécution).'],
   ['D:\\Professeurs : profs Modification, élèves aucun accès',W=>chkFolder(W,'Professeurs'),'« Aucun accès » = aucune ligne pour les élèves (pas de Refuser).','Comme Commun, mais sans ajouter GRP_Eleves.'],
   ['D:\\Eleves : profs et élèves Modification',W=>chkFolder(W,'Eleves'),'Les deux groupes ont besoin de créer et de supprimer.','Comme Commun, avec Modification pour GRP_Professeurs et pour GRP_Eleves.']],
  fin:'Vérifie avec Avancé > Accès effectif : c’est ce que le jury demande pour prouver que les droits sont bons.'},
 {id:'m4',t:'4 · Protéger E: (sauvegardes)',ctx:'Seuls les administrateurs et le Système doivent accéder aux sauvegardes. professeur et eleve ne doivent même pas pouvoir lire E:\\.',
  start:()=>{const W=addMatrix(addDisk(addUsers(base())));W.fs['E:\\'].acl=rootAcl();return W},open:['ex'],
  tasks:[
   ['professeur et eleve n’ont aucun accès à E:\\',W=>{for(const u of ['professeur','eleve'])if(can(W,u,'E:\\','lire'))return R(0,`<b>${u}<\/b> peut encore lire E:\\ : ${why(W,u,'E:\\','lire')}.`);return R(1)},'Sur la racine d’un volume, les droits sont explicites (pas d’héritage). Quels groupes contiennent professeur et eleve ?','E: → Propriétés → Sécurité → Modifier… → supprime Utilisateurs et Utilisateurs authentifiés.'],
   ['Administrateurs et Système gardent le contrôle total',W=>{const a=(W.fs['E:\\'].acl||[]);return a.some(x=>x.w==='Administrateurs'&&x.a.includes('CT')&&!x.d.length)&&a.some(x=>x.w==='Système'&&x.a.includes('CT')&&!x.d.length)?R(1):R(0,'Il manque Administrateurs ou Système en Contrôle total (Système fait les sauvegardes).')},'Ne supprime pas les lignes des administrateurs.','Les lignes Administrateurs et Système doivent rester en Contrôle total.'],
   ['Sans aucun Refuser',W=>(W.fs['E:\\'].acl||[]).some(x=>x.d.length)?R(0,'Retire les Refuser : sans ligne, l’accès est déjà refusé. Un Refuser sur Utilisateurs bloquerait aussi technicien (il est dans Utilisateurs).'):R(1),'Aucune ligne = accès refusé.','Décoche toutes les cases de la colonne Refuser.']],
  fin:'Masquer E: dans l’Explorateur ne protège rien : ce sont ces droits NTFS qui protègent.'},
 {id:'m5',t:'5 · Dépannage : « les élèves ne peuvent pas enregistrer »',ctx:'Ticket : « Depuis ce matin, les élèves ne peuvent plus enregistrer leurs fichiers dans D:\\Eleves. » Trouve la cause avec Accès effectif et répare, sans donner plus de droits que la matrice.',
  start:()=>{const W=addMatrix(addDisk(addUsers(base())));const f=Math.floor(Math.random()*3);ST.fault=f;
   if(f===0)W.fs['D:\\Eleves'].acl.push({w:'Utilisateurs',a:[],d:['E']});
   else if(f===1)W.groups.GRP_Eleves.m=[];
   else W.fs['D:\\Eleves'].acl.find(a=>a.w==='GRP_Eleves').a=tick([],'LE');return W},open:['ex'],
  tasks:[['eleve peut lire, écrire et supprimer dans D:\\Eleves',W=>{for(const act of ['lire','ecrire','suppr'])if(!can(W,'eleve','D:\\Eleves',act))return R(0,`eleve ne peut toujours pas ${ACTN[act]} : ${why(W,'eleve','D:\\Eleves',act)}.`);return R(1)},'Commence par Avancé > Accès effectif pour eleve : quelle case manque ? Puis regarde les lignes de l’ACL et les groupes du compte.','Cause possible : un Refuser Écriture sur Utilisateurs, eleve sorti de GRP_Eleves, ou GRP_Eleves en lecture seule.'],
   ['La matrice reste respectée partout',W=>{for(const f of Object.keys(MXE)){const r=chkFolder(W,f);if(!r.ok)return r}return R(1)},'Ne répare pas en donnant Contrôle total ou des droits à Tout le monde.','Les 3 dossiers doivent rester comme dans la matrice.']],
  fin:'Méthode : symptôme → Accès effectif → ligne qui décide → correction → nouveau test. Note-le dans ta fiche d’intervention.'},
 {id:'m6',t:'6 · Partager Commun sur le réseau',ctx:'Partage D:\\Commun sous le nom « Commun ». Sur le partage : Tout le monde retiré, GRP_Professeurs et GRP_Eleves en Modifier. Par le réseau, c’est le plus restrictif entre partage et NTFS qui s’applique.',
  start:()=>addMatrix(addDisk(addUsers(base()))),open:['ex'],
  tasks:[
   ['D:\\Commun est partagé sous le nom « Commun »',W=>{const s=W.fs['D:\\Commun'].sh;return s&&s.name==='Commun'?R(1):R(0,s?'Le nom du partage doit être « Commun ».':'')},'Le partage se règle dans Propriétés > onglet Partage.','Propriétés de Commun → Partage → Partage avancé… → coche « Partager ce dossier », nom Commun.'],
   ['Partage : Tout le monde retiré, les deux groupes en Modifier',W=>{const s=W.fs['D:\\Commun'].sh;if(!s)return R(0);if(s.acl.some(a=>a.w==='Tout le monde'))return R(0,'Tout le monde est encore dans les autorisations du partage.');for(const g of ['GRP_Professeurs','GRP_Eleves']){const a=s.acl.find(x=>x.w===g);if(!a||!a.a.includes('M')||a.d.length)return R(0,`${g} doit avoir Modifier (Autoriser) sur le partage.`)}return R(1)},'Partage avancé… → Autorisations.','Supprime Tout le monde, Ajouter… GRP_Professeurs et GRP_Eleves, coche Modifier.'],
   ['Résultat réseau : professeur écrit, eleve lit seulement',W=>{if(!W.fs['D:\\Commun'].sh)return R(0);if(!canNet(W,'professeur','D:\\Commun','ecrire'))return R(0,'professeur ne peut pas écrire par le réseau.');if(!canNet(W,'eleve','D:\\Commun','lire'))return R(0,'eleve ne peut pas lire par le réseau.');if(canNet(W,'eleve','D:\\Commun','ecrire'))return R(0,'eleve peut écrire par le réseau : vérifie ses droits NTFS (Lecture).');return R(1)},'Partage Modifier + NTFS Lecture = Lecture pour les élèves.','Rien à faire de plus si les droits NTFS de la mission 3 sont en place.']],
  fin:'Les élèves ont Modifier sur le partage mais Lecture en NTFS : par le réseau, ils n’ont que Lecture (le plus restrictif).'},
 {id:'m7',t:'7 · Copier ou déplacer : que deviennent les droits ?',ctx:'Fais les manipulations dans l’Explorateur (Copier / Couper puis Coller) et observe les droits avec Avancé > Accès effectif. Règle du cours : déplacer dans la même partition = droits gardés ; copier, ou changer de partition = droits du dossier de destination.',
  start:()=>{const W=fullW();W.fs['D:\\Professeurs\\Sujet_controle.txt']={file:1,acl:[],inh:1};W.fs['D:\\Eleves\\Expose.txt']={file:1,acl:[],inh:1};return W},open:['ex'],
  tasks:[
   ['<b>Copie<\/b> D:\\Professeurs\\Sujet_controle.txt dans D:\\Eleves',W=>{const c=fold(W,'D:\\Eleves\\Sujet_controle.txt');if(!c)return R(0);if(!fold(W,'D:\\Professeurs\\Sujet_controle.txt'))return R(0,'L’original a disparu : il fallait Copier, pas Couper.');return can(W,'eleve',c,'ecrire')?R(1):R(0,'La copie devrait hériter de D:\\Eleves (élèves en Modification).')},'Copier = un nouveau fichier est créé dans la destination.','Sélectionne Sujet_controle.txt → 📋 Copier → ouvre D:\\Eleves → 📌 Coller. Puis Accès effectif de eleve sur la copie : il peut la modifier (droits de D:\\Eleves).'],
   ['<b>Déplace<\/b> D:\\Eleves\\Expose.txt dans D:\\Commun (même partition)',W=>{const c=fold(W,'D:\\Commun\\Expose.txt');if(!c)return R(0);if(fold(W,'D:\\Eleves\\Expose.txt'))return R(0,'Il est encore dans D:\\Eleves : il fallait Couper.');return can(W,'eleve',c,'ecrire')||W.ok7?(W.ok7=1,R(1)):R(0,'Après un déplacement dans la même partition, eleve devait garder Modification.')},'Déplacer dans la même partition : le fichier garde ses droits d’origine.','Sélectionne Expose.txt → ✂ Couper → ouvre D:\\Commun → 📌 Coller. Accès effectif de eleve : il peut encore le modifier, alors que Commun ne donne que Lecture aux élèves !'],
   ['Copie D:\\Commun\\Expose.txt sur <b>E:\\<\/b> (autre partition)',W=>{const c=fold(W,'E:\\Expose.txt');if(!c)return R(0);return can(W,'eleve',c,'lire')?R(0,'eleve ne devrait rien pouvoir faire sur E:.'):R(1)},'Autre partition : le fichier prend les droits de la destination.','Copier → ouvre E:\\ → Coller. Sur E:, seuls Administrateurs et Système ont accès.'],
   ['Remets D:\\Commun\\Expose.txt aux droits de Commun (eleve : lecture seule)',W=>{const c=fold(W,'D:\\Commun\\Expose.txt');if(!c)return R(0);if(can(W,'eleve',c,'ecrire'))return R(0,`eleve peut encore le modifier : ${why(W,'eleve',c,'ecrire')}.`);if(!can(W,'eleve',c,'lire'))return R(0,'eleve doit pouvoir le lire.');if(!can(W,'professeur',c,'ecrire'))return R(0,'professeur doit pouvoir le modifier.');return R(1)},'Le fichier déplacé a gardé ses anciens droits. Il faut qu’il hérite de nouveau de Commun.','Propriétés du fichier → Sécurité → Avancé → Activer l’héritage, puis Modifier… et supprime ses lignes explicites. Ou, sur Commun : Avancé → « Remplacer toutes les entrées d’autorisation des objets enfants… ».']],
  fin:'Copier ou changer de partition = droits de la destination. Déplacer dans la même partition = droits gardés : c’est un piège classique.'},
 {id:'m8',t:'8 · Un droit sur un fichier',ctx:'Dans D:\\Eleves, le fichier Consignes.txt doit être en lecture seule pour les élèves (les profs le modifient). Le reste de D:\\Eleves ne change pas.',
  start:()=>{const W=fullW();W.fs['D:\\Eleves\\Consignes.txt']={file:1,acl:[],inh:1};W.fs['D:\\Eleves\\Travail.txt']={file:1,acl:[],inh:1};return W},open:['ex'],
  tasks:[
   ['eleve peut lire Consignes.txt mais pas le modifier',W=>{const c='D:\\Eleves\\Consignes.txt';if(!W.fs[c])return R(0,'Consignes.txt a été supprimé.');if(!can(W,'eleve',c,'lire'))return R(0,'eleve doit pouvoir le lire.');if(can(W,'eleve',c,'ecrire'))return R(0,`eleve peut encore le modifier : ${why(W,'eleve',c,'ecrire')}.`);return R(1)},'Un droit explicite sur le fichier l’emporte sur le droit hérité du dossier.','Propriétés de Consignes.txt → Sécurité → Modifier… → GRP_Eleves → coche Refuser Écriture (explicite, sur ce seul fichier). Autre solution : Avancé → Désactiver l’héritage → Convertir, puis GRP_Eleves en Lecture et exécution.'],
   ['professeur peut toujours le modifier',W=>can(W,'professeur','D:\\Eleves\\Consignes.txt','ecrire')?R(1):R(0,`professeur ne peut plus le modifier : ${why(W,'professeur','D:\\Eleves\\Consignes.txt','ecrire')}.`),'Ne touche pas à GRP_Professeurs.','Si tu as mis Refuser sur un groupe dont professeur fait partie (Utilisateurs…), il est bloqué aussi.'],
   ['Le dossier D:\\Eleves et Travail.txt ne changent pas',W=>{const r=chkFolder(W,'Eleves');if(!r.ok)return r;return can(W,'eleve','D:\\Eleves\\Travail.txt','ecrire')?R(1):R(0,'eleve doit pouvoir modifier Travail.txt.')},'Agis seulement sur le fichier, pas sur le dossier.','Les droits du dossier restent Modification pour les deux groupes.']],
  fin:'Le droit explicite sur le fichier l’emporte sur celui hérité du dossier. Ici, un Refuser ciblé sur un seul fichier est acceptable.'},
 {id:'m9',t:'9 · Sous-dossier et propriétaire',ctx:'Un stagiaire a « bricolé » D:\\Commun\\Archives : héritage coupé, GRP_Eleves en Contrôle total, et eleve est devenu propriétaire. Remets Archives comme Commun.',
  start:()=>{const W=fullW();W.fs['D:\\Commun\\Archives']={acl:[{w:'Administrateurs',a:tick([],'CT'),d:[]},{w:'GRP_Eleves',a:tick([],'CT'),d:[]}],inh:0,own:'eleve'};W.fs['D:\\Commun\\Archives\\2025.txt']={file:1,acl:[],inh:1};return W},open:['ex'],
  tasks:[
   ['Archives hérite de nouveau de Commun : eleve en lecture seule',W=>{const c='D:\\Commun\\Archives';if(!W.fs[c])return R(0,'Archives a été supprimé.');if(can(W,'eleve',c,'ecrire'))return R(0,`eleve peut encore écrire : ${why(W,'eleve',c,'ecrire')}.`);if(!can(W,'eleve',c,'lire'))return R(0,'eleve doit pouvoir lire.');if(!W.fs[c].inh)return R(0,'L’héritage est encore désactivé sur Archives.');return can(W,'professeur',c,'ecrire')?R(1):R(0,'professeur doit pouvoir écrire.')},'Deux choses : réactiver l’héritage et retirer les droits explicites.','Archives → Propriétés → Sécurité → Avancé → Activer l’héritage ; puis Modifier… → supprime GRP_Eleves. Ou sur Commun → Avancé → « Remplacer toutes les entrées… des objets enfants ».'],
   ['Le propriétaire d’Archives est Administrateurs',W=>{const o=W.fs['D:\\Commun\\Archives'];return o&&(o.own||'Administrateurs')==='Administrateurs'?R(1):R(0,o?`Le propriétaire est ${esc(o.own)} : il pourrait toujours changer les autorisations.`:'')},'Le propriétaire d’un objet peut toujours modifier ses autorisations.','Archives → Propriétés → Sécurité → Avancé → Propriétaire : Modifier → Administrateurs → OK.']],
  fin:'Héritage réactivé, droits explicites retirés, propriétaire remis : Archives suit de nouveau Commun.'},
 {id:'sb',t:'🧪 Bac à sable',ctx:'Poste avec professeur, eleve, leurs groupes, D: et E:. Fais ce que tu veux, rien n’est vérifié. Utilise Accès effectif pour voir le résultat.',start:()=>addDisk(addUsers(base())),open:['cm','ex'],tasks:[],fin:''}];

/* ---------- interface ---------- */
const EXT_ACTS=[];let CB=null,W=null,M=null,wins=[],zc=10,root=null,flash='';
const mis=()=>MISS.find(x=>x.id===ST.m)||MISS[0];
function load(){M=mis();W=ST.W||M.start();ST.W=W}
function reset(){M=mis();ST.W=W=M.start();wins=[];for(const k of M.open)openW(k);save()}
function openW(k,data={}){const ex=wins.find(w=>w.k===k&&JSON.stringify(w.d)===JSON.stringify(data));if(ex){ex.z=++zc;return ex}
 const n=wins.length,w={id:'w'+Date.now()+Math.random().toString(36).slice(2,6),k,d:data,x:20+n*26,y:16+n*22,z:++zc};wins.push(w);return w}
const close=id=>{wins=wins.filter(w=>w.id!==id)};
function msg(t,x){openW('msg',{t,x})}
function changed(){save();render()}

const chk=(on,dis,act,extra='')=>`<input type="checkbox"${on?' checked':''}${dis?' disabled':''}${act?` data-act="${act}"`:''}${extra}>`;
const btn=(l,act,extra='')=>`<button class="ws-b" data-act="${act}"${extra}>${l}<\/button>`;
function merged(p){const m={};for(const a of aclFull(W,p)){const o=m[a.w]||(m[a.w]={ea:[],ed:[],ia:[],id:[],h:0,ex:0});if(a.h){o.ia.push(...a.a);o.id.push(...a.d);o.h=1}else{o.ea.push(...a.a);o.ed.push(...a.d);o.ex=1}}return m}
const icon=w=>W.users[w]?'👤':SPEC.includes(w)?'👥':'👥';

const VIEWS={
 cm(w){const node=w.d.n||'u',sel=w.d.s;const rows=node==='u'?Object.entries(W.users).map(([k,o])=>`<tr class="${sel===k?'sel':''}" data-act="sel" data-v="${esc(k)}"><td>${o.dis?'⛔':'👤'} ${esc(k)}<\/td><td>${esc(o.fn)}<\/td><td>${o.b?(k==='Administrateur'?'Compte d’utilisateur d’administration':'Compte d’utilisateur invité'):''}<\/td><\/tr>`).join('')
  :Object.entries(W.groups).map(([k,o])=>`<tr class="${sel===k?'sel':''}" data-act="sel" data-v="${esc(k)}"><td>👥 ${esc(k)}<\/td><td>${esc(o.d)}<\/td><td><\/td><\/tr>`).join('');
  return{t:'Gestion de l’ordinateur',w:600,b:`<div class="ws-path">Gestion de l’ordinateur (local) › Outils système › Utilisateurs et groupes locaux › <b>${node==='u'?'Utilisateurs':'Groupes'}<\/b><\/div>
  <div class="ws-split"><div class="ws-tree"><div>🖥 Utilisateurs et groupes locaux<\/div><div class="ws-ti${node==='u'?' on':''}" data-act="node" data-v="u">📁 Utilisateurs<\/div><div class="ws-ti${node==='g'?' on':''}" data-act="node" data-v="g">📁 Groupes<\/div><\/div>
  <div class="ws-main"><table class="ws-tab"><tr><th>Nom<\/th><th>${node==='u'?'Nom complet':'Description'}<\/th><th>${node==='u'?'Description':''}<\/th><\/tr>${rows}<\/table>
  <div class="ws-acts">${node==='u'?btn('Nouvel utilisateur…','newu'):btn('Nouveau groupe…','newg')} ${sel?btn('Propriétés','prop')+' '+btn('Supprimer','del'):''}<\/div><p class="ws-tip">Double-clic sur une ligne = Propriétés.<\/p><\/div><\/div>`}},
 newu(){return{t:'Nouvel utilisateur',w:380,dlg:1,b:`<label>Nom d’utilisateur :<input data-f="n"><\/label><label>Nom complet :<input data-f="fn"><\/label><label>Description :<input data-f="ds"><\/label><label>Mot de passe :<input type="password" data-f="p1"><\/label><label>Confirmer le mot de passe :<input type="password" data-f="p2"><\/label>
  <label class="ws-c">${chk(1,0,'','data-f="chg"')} L’utilisateur doit changer le mot de passe à la prochaine ouverture de session<\/label><label class="ws-c">${chk(0,0,'','data-f="dis"')} Le compte est désactivé<\/label><div class="ws-acts r">${btn('Créer','mku')} ${btn('Fermer','x')}<\/div>`}},
 newg(w){const m=w.d.m||[];return{t:'Nouveau groupe',w:380,dlg:1,b:`<label>Nom du groupe :<input data-f="n" value="${esc(w.d.n||'')}"><\/label><label>Description :<input data-f="ds" value="${esc(w.d.ds||'')}"><\/label><div>Membres :<\/div><div class="ws-list">${m.map(x=>`<div class="${w.d.s===x?'sel':''}" data-act="sel" data-v="${esc(x)}">👤 ${esc(x)}<\/div>`).join('')}<\/div>
  <div class="ws-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmm')}<\/div><div class="ws-acts r">${btn('Créer','mkg')} ${btn('Fermer','x')}<\/div>`}},
 uprop(w){const u=w.d.u,o=W.users[u];if(!o)return null;const tab=w.d.tab||'gen';const gs=Object.keys(W.groups).filter(g=>W.groups[g].m.includes(u));
  return{t:`Propriétés de : ${u}`,w:400,dlg:1,b:`<div class="ws-tabs"><span class="${tab==='gen'?'on':''}" data-act="tab" data-v="gen">Général<\/span><span class="${tab==='mem'?'on':''}" data-act="tab" data-v="mem">Membre de<\/span><\/div>
  ${tab==='gen'?`<p><b>👤 ${esc(u)}<\/b><\/p><label>Nom complet :<input data-f="fn" value="${esc(o.fn)}" data-act="fn"><\/label><label class="ws-c">${chk(o.dis,0,'dis')} Le compte est désactivé<\/label>`
   :`<div>Membre de :<\/div><div class="ws-list">${gs.map(g=>`<div class="${w.d.s===g?'sel':''}" data-act="sel" data-v="${esc(g)}">👥 ${esc(g)}<\/div>`).join('')}<\/div><div class="ws-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmg')}<\/div>`}
  <div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 gprop(w){const g=w.d.g,o=W.groups[g];if(!o)return null;return{t:`Propriétés de : ${g}`,w:400,dlg:1,b:`<p><b>👥 ${esc(g)}<\/b><\/p><label>Description :<input value="${esc(o.d)}" data-act="gd"><\/label><div>Membres :<\/div>
  <div class="ws-list">${o.m.map(x=>`<div class="${w.d.s===x?'sel':''}" data-act="sel" data-v="${esc(x)}">👤 ${esc(x)}<\/div>`).join('')}<\/div><div class="ws-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmm')}<\/div><div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 pick(w){return{t:w.d.g?'Sélectionnez des groupes':'Sélectionnez des utilisateurs ou des groupes',w:420,dlg:1,b:`<div>Sélectionnez le type de cet objet :<\/div><div class="ws-ro">${w.d.g?'Groupes':w.d.u?'Utilisateurs':'Utilisateurs, Groupes ou Principaux de sécurité intégrés'}<\/div><div>À partir de cet emplacement :<\/div><div class="ws-ro">MDM-GA<\/div>
  <label>Entrez les noms des objets à sélectionner :<input data-f="n" value="${esc(w.d.v||'')}"${w.d.okn?' class="ok"':''}><\/label><div class="ws-acts r">${btn('Vérifier les noms','chkn')} ${btn('OK','pickok')} ${btn('Annuler','x')}<\/div>`}},
 ex(w){const p=w.d.p||'';const sel=w.d.s;let items;
  if(!p)items=W.disks.flatMap(d=>d.parts.filter(x=>x.l)).map(v=>({k:v.l+':\\',l:`💽 ${v.name||'Disque local'} (${v.l}:)`,s:`${v.size} Go · ${v.fs}`}));
  else items=Object.keys(W.fs).filter(k=>par(k)===p).sort().map(k=>({k,l:(W.fs[k].file?'📄 ':'📁 ')+nm(k),s:W.fs[k].file?'Document texte':'Dossier de fichiers'}));
  return{t:p?nm(p)==p?p:nm(p):'Ce PC',w:520,b:`<div class="ws-path">${p?btn('↑','up')+' ':''}${esc(p?'Ce PC › '+p:'Ce PC')}<\/div>
  <div class="ws-acts">${p&&!(W.fs[p]&&W.fs[p].sys)?btn('📁 Nouveau dossier','newf')+' '+btn('📄 Nouveau fichier texte','newfile'):''} ${sel&&W.fs[sel]&&!W.fs[sel].file&&!W.fs[sel].sys?btn('📂 Ouvrir','open')+' ':''}${sel?btn('Propriétés','fprop'):''} ${sel&&p?btn('📋 Copier','copy')+' '+btn('✂ Couper','cut')+' '+btn('🗑 Supprimer','delf'):''} ${CB&&p&&!(W.fs[p]&&W.fs[p].sys)?btn(`📌 Coller (${esc(nm(CB.p))})`,'paste'):''} ${p?btn('Propriétés de ce dossier','fpropcur'):''}<\/div>
  <div class="ws-grid">${items.map(i=>`<div class="ws-it${sel===i.k?' sel':''}" data-act="sel" data-v="${esc(i.k)}"><div>${esc(i.l)}<\/div><small>${esc(i.s)}<\/small><\/div>`).join('')||'<p class="ws-tip">Ce dossier est vide.<\/p>'}<\/div><p class="ws-tip">Clic = sélectionner · double-clic (ou 📂 Ouvrir) = ouvrir.<\/p>`}},
 newf(w){return{t:w.d.f?'Nouveau document texte':'Nouveau dossier',w:320,dlg:1,b:`<label>Nom ${w.d.f?'du fichier':'du dossier'} :<input data-f="n" value="${w.d.f?'Nouveau document texte.txt':'Nouveau dossier'}"><\/label><div class="ws-acts r">${btn('OK','mkf')} ${btn('Annuler','x')}<\/div>`}},
 fprop(w){const p=w.d.p,f=W.fs[p];if(!f)return null;const tab=w.d.tab||'sec';const m=merged(p),sel=w.d.s&&m[w.d.s]?w.d.s:Object.keys(m)[0];
  const sec=!f.acl?`<p>Ce volume est en <b>${esc(f.fs)}<\/b> : il n’y a pas d’onglet Sécurité (pas de droits NTFS).<\/p>`:f.sys?`<p>Disque système : non modifiable dans cet exercice.<\/p>`
   :`<div>Nom de l’objet : ${esc(p)}<\/div><div>Noms de groupes ou d’utilisateurs :<\/div><div class="ws-list">${Object.keys(m).map(x=>`<div class="${sel===x?'sel':''}" data-act="sel" data-v="${esc(x)}">${icon(x)} ${esc(x)}<\/div>`).join('')}<\/div>
   <div class="ws-acts">Pour modifier les autorisations, cliquez sur Modifier. ${btn('Modifier…','fedit')}<\/div>${sel?permTab(m[sel],sel,true):''}
   <div class="ws-acts">Pour les autorisations spéciales et les paramètres avancés, cliquez sur Avancé. ${btn('Avancé','adv')}<\/div>`;
  const sh=f.sh;const part=`<p><b>Partage de fichiers et de dossiers en réseau<\/b><\/p><p>📁 ${esc(nm(p))} — ${sh?`Partagé · Chemin réseau : \\\\MDM-GA\\${esc(sh.name)}`:'Non partagé'}<\/p><div class="ws-acts">${btn('Partage avancé…','share')}<\/div>`;
  return{t:`Propriétés de : ${nm(p)}`,w:420,dlg:1,b:`<div class="ws-tabs"><span>Général<\/span><span class="${tab==='part'?'on':''}" data-act="tab" data-v="part">Partage<\/span><span class="${tab==='sec'?'on':''}" data-act="tab" data-v="sec">Sécurité<\/span><\/div>${tab==='sec'?sec:part}<div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 fedit(w){const p=w.d.p,m=merged(p),sel=w.d.s&&m[w.d.s]?w.d.s:Object.keys(m)[0];
  return{t:`Autorisations pour ${nm(p)}`,w:420,dlg:1,b:`<div>Nom de l’objet : ${esc(p)}<\/div><div>Noms de groupes ou d’utilisateurs :<\/div><div class="ws-list">${Object.keys(m).map(x=>`<div class="${sel===x?'sel':''}" data-act="sel" data-v="${esc(x)}">${icon(x)} ${esc(x)}<\/div>`).join('')}<\/div>
  <div class="ws-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmace')}<\/div>${sel?permTab(m[sel],sel,false):''}<div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 adv(w){const p=w.d.p,f=W.fs[p],tab=w.d.tab||'perm';const A=aclFull(W,p);const rows=[];for(const a of A){if(a.d.length)rows.push(['Refuser',a,a.d]);if(a.a.length)rows.push(['Autoriser',a,a.a])}
  let body;if(tab==='perm')body=`<div class="ws-acts">Propriétaire : <b>${esc(f.own||'Administrateurs')}<\/b> ${btn('Modifier','own')}<\/div><p class="ws-tip">Le propriétaire peut toujours changer les autorisations. « Contrôle total » permet de prendre possession.<\/p><table class="ws-tab"><tr><th>Type<\/th><th>Principal<\/th><th>Accès<\/th><th>Hérité de<\/th><th>S’applique à<\/th><\/tr>${rows.map(([t,a,s])=>`<tr><td>${t}<\/td><td>${icon(a.w)} ${esc(a.w)}<\/td><td>${esc(lvl(s))}<\/td><td>${a.h?esc(a.from):'Aucun'}<\/td><td>${f.file?'Ce fichier seulement':a.fl==null?'Ce dossier, les sous-dossiers et les fichiers':a.fl==='(CI)'?'Ce dossier et les sous-dossiers':a.fl==='(OI)'?'Ce dossier et les fichiers':'Ce dossier seulement'}<\/td><\/tr>`).join('')}<\/table>
   <div class="ws-acts">${par(p)?(f.inh?btn('Désactiver l’héritage','noinh'):btn('Activer l’héritage','inh')):'<span class="ws-tip">Racine d’un volume : pas de dossier parent, donc pas d’héritage.<\/span>'}<\/div>${f.file?'':`<div class="ws-acts">${btn('☐ Remplacer toutes les entrées d’autorisation des objets enfants par des entrées d’autorisation pouvant être héritées de cet objet','repl')}<\/div>`}`;
  else{const u=w.d.u;const e=u?eff(W,u,p):null;body=`<p>L’accès effectif indique ce qu’un compte peut réellement faire, en additionnant ses droits et ceux de ses groupes.<\/p><label>Utilisateur/groupe : <select data-f="u"><option value="">— choisir —<\/option>${Object.keys(W.users).map(x=>`<option${x===u?' selected':''}>${esc(x)}<\/option>`).join('')}<\/select><\/label> ${btn('Afficher l’accès effectif','showeff')}
   ${e?`<table class="ws-tab"><tr><th>Accès effectif<\/th><th>Autorisation<\/th><th>Accès limité par<\/th><\/tr>${P.map(x=>{const r=decide(W,u,p,x);return`<tr><td class="${e[x]?'y':'n'}">${e[x]?'✔':'✖'}<\/td><td>${PN[x]}<\/td><td>${e[x]?'':r.a?`Refuser pour ${esc(r.a.w)}`:'Aucune autorisation'}<\/td><\/tr>`}).join('')}<\/table>`:''}`}
  return{t:`Paramètres de sécurité avancés pour ${nm(p)}`,w:600,dlg:1,b:`<div>Nom : ${esc(p)}<\/div><div class="ws-tabs"><span class="${tab==='perm'?'on':''}" data-act="tab" data-v="perm">Autorisations<\/span><span class="${tab==='eff'?'on':''}" data-act="tab" data-v="eff">Accès effectif<\/span><\/div>${body}<div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 noinh(w){return{t:'Bloquer l’héritage',w:440,dlg:1,b:`<p>Que voulez-vous faire des autorisations héritées actuelles ?<\/p><p>Vous êtes sur le point de bloquer les autorisations pouvant être héritées sur cet objet, ce qui signifie que les autorisations pouvant être héritées d’un objet parent ne seront plus appliquées à cet objet.<\/p>
  <div class="ws-acts col">${btn('→ Convertir les autorisations héritées en autorisations explicites sur cet objet.','inhconv')}${btn('→ Supprimer toutes les autorisations héritées de cet objet.','inhdel')}<\/div><div class="ws-acts r">${btn('Annuler','x')}<\/div>`}},
 share(w){const p=w.d.p,f=W.fs[p];return{t:'Partage avancé',w:380,dlg:1,b:`<label class="ws-c">${chk(!!f.sh,0,'shon')} Partager ce dossier<\/label>${f.sh?`<label>Nom du partage :<input value="${esc(f.sh.name)}" data-act="shname"><\/label><div class="ws-acts">${btn('Autorisations','shperm')}<\/div>`:''}<div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 shperm(w){const p=w.d.p,s=W.fs[p].sh;if(!s)return null;const sel=w.d.s&&s.acl.find(a=>a.w===w.d.s)?w.d.s:(s.acl[0]||{}).w;const a=s.acl.find(x=>x.w===sel);
  return{t:`Autorisations pour ${s.name}`,w:380,dlg:1,b:`<div>Autorisations du partage<\/div><div>Noms de groupes ou d’utilisateurs :<\/div><div class="ws-list">${s.acl.map(x=>`<div class="${sel===x.w?'sel':''}" data-act="sel" data-v="${esc(x.w)}">${icon(x.w)} ${esc(x.w)}<\/div>`).join('')}<\/div><div class="ws-acts">${btn('Ajouter…','pick')} ${btn('Supprimer','rmsh')}<\/div>
  ${a?`<table class="ws-tab"><tr><th>Autorisations pour ${esc(sel)}<\/th><th>Autoriser<\/th><th>Refuser<\/th><\/tr>${SP.map(x=>`<tr><td>${SPN[x]}<\/td><td>${chk(a.a.includes(x),0,'shck',` data-p="${x}" data-k="a"`)}<\/td><td>${chk(a.d.includes(x),0,'shck',` data-p="${x}" data-k="d"`)}<\/td><\/tr>`).join('')}<\/table>`:''}<div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 dk(w){const sel=w.d.s||'';const used=d=>d.parts.reduce((a,x)=>a+x.size,0);
  const rows=W.disks.map(d=>{const free=+(d.size-used(d)).toFixed(1);return`<div class="ws-disk"><div class="ws-dl${sel==='d'+d.n?' sel':''}" data-act="sel" data-v="d${d.n}"><b>Disque ${d.n}<\/b><br>${d.st?'De base':'Inconnu'}<br>${d.size} Go<br>${d.st?'En ligne':'Non initialisé'}${d.st?'<br>'+d.st:''}<\/div>
   <div class="ws-parts">${d.parts.map((x,i)=>`<div class="ws-p${x.hid?' hid':''}${sel===`p${d.n}:${i}`?' sel':''}" style="flex:${Math.max(x.size,18)}" data-act="sel" data-v="p${d.n}:${i}">${x.hid?esc(x.hid):`<b>${esc(x.name||'')} (${x.l}:)<\/b><br>${x.size} Go ${esc(x.fs)}<br>Sain${x.sys?' (Démarrer)':''}`}<\/div>`).join('')}${d.st&&free>0.05?`<div class="ws-p un${sel==='u'+d.n?' sel':''}" style="flex:${Math.max(free,18)}" data-act="sel" data-v="u${d.n}">${free} Go<br>Non alloué<\/div>`:''}${!d.st?`<div class="ws-p un" style="flex:1">${d.size} Go<br>Non alloué<\/div>`:''}<\/div><\/div>`}).join('');
  let acts='';if(sel[0]==='d'){const d=W.disks[+sel.slice(1)];acts=!d.st?btn('Initialiser le disque','init'):(!d.parts.length?btn(d.st==='GPT'?'Convertir en disque MBR':'Convertir en disque GPT','conv'):'<span class="ws-tip">Pour convertir le disque, supprime d’abord ses volumes.<\/span>')}
  else if(sel[0]==='u')acts=btn('Nouveau volume simple…','vol');else if(sel[0]==='p'){const [dn,i]=sel.slice(1).split(':').map(Number),x=W.disks[dn].parts[i];acts=x.sys||x.hid?'<span class="ws-tip">Partition du système : on n’y touche pas.<\/span>':btn('Supprimer le volume…','delvol')}
  return{t:'Gestion des disques',w:640,b:`<div class="ws-acts">${acts||'<span class="ws-tip">Clique sur un disque (à gauche) ou sur une zone.<\/span>'}<\/div>${rows}`}},
 init(w){return{t:'Initialiser le disque',w:380,dlg:1,b:`<p>Vous devez initialiser un disque avant que le Gestionnaire de disques logiques puisse y accéder.<\/p><p>Sélectionner des disques : ☑ Disque ${w.d.n}<\/p><p>Utiliser le style de partition suivant pour les disques sélectionnés :<\/p><label class="ws-c"><input type="radio" name="st" value="MBR" data-f="st"> MBR (Master Boot Record)<\/label><label class="ws-c"><input type="radio" name="st" value="GPT" data-f="st" checked> GPT (GUID Partition Table)<\/label><div class="ws-acts r">${btn('OK','initok')} ${btn('Annuler','x')}<\/div>`}},
 vol(w){const d=W.disks[w.d.n],free=+(d.size-d.parts.reduce((a,x)=>a+x.size,0)).toFixed(1);const used=Object.keys(W.fs).filter(k=>/^[A-Z]:\\$/.test(k)).map(k=>k[0]);const L='DEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(x=>!used.includes(x));
  return{t:'Assistant Création d’un volume simple',w:420,dlg:1,b:`<label>Taille du volume simple (Go) : <small>max ${free}<\/small><input type="number" data-f="s" value="${free}" min="1" max="${free}" step="1"><\/label><label>Attribuer la lettre de lecteur suivante :<select data-f="l">${L.map(x=>`<option>${x}<\/option>`).join('')}<\/select><\/label>
  <label>Système de fichiers :<select data-f="fs"><option>NTFS<\/option><option>FAT32<\/option><option>exFAT<\/option><\/select><\/label><label>Nom de volume :<input data-f="n" value="Nouveau nom"><\/label><label class="ws-c">${chk(1,0,'','data-f="q"')} Effectuer un formatage rapide<\/label><div class="ws-acts r">${btn('Terminer','volok')} ${btn('Annuler','x')}<\/div>`}},
 msg(w){return{t:w.d.t,w:380,dlg:1,b:`<p>${w.d.x}<\/p><div class="ws-acts r">${btn('OK','x')}<\/div>`}}};
function permTab(o,who,ro){const row=x=>{const ia=o.ia.includes(x),id=o.id.includes(x),ea=o.ea.includes(x),ed=o.ed.includes(x);
  return`<tr><td>${PN[x]}<\/td><td>${chk(ea||ia,ro||(ia&&!ea),ro?'':'ace',` data-p="${x}" data-k="a"`)}<\/td><td>${chk(ed||id,ro||(id&&!ed),ro?'':'ace',` data-p="${x}" data-k="d"`)}<\/td><\/tr>`};
 return`<table class="ws-tab"><tr><th>Autorisations pour ${esc(who)}<\/th><th>Autoriser<\/th><th>Refuser<\/th><\/tr>${P.map(row).join('')}<\/table>${o.h&&!ro?'<p class="ws-tip">Cases grisées = héritées du dossier parent.<\/p>':''}`}

/* ---------- copier / déplacer (cours : même partition = droits gardés ; copie ou autre partition = droits de la destination ; FAT32 = plus de droits) ---------- */
function paste(dst){if(!CB)return;const src=CB.p;if(!W.fs[src]){CB=null;return msg('Coller','L’élément n’existe plus.')}
 const base=/\\$/.test(dst)?dst:dst+'\\',top=base+nm(src);
 if(dst===src||dst.startsWith(src+'\\'))return msg('Interrompre l’action','Le dossier de destination est un sous-dossier du dossier source.');
 if(fold(W,top))return msg('Remplacer ou ignorer les fichiers',`La destination contient déjà un élément nommé « ${esc(nm(src))} ».`);
 const keys=Object.keys(W.fs).filter(x=>x===src||x.startsWith(src+'\\')),same=src[0]===dst[0],ntfs=!!W.fs[dst[0]+':\\'].acl,move=CB.cut&&same;
 const snap=move&&ntfs?(()=>{const m={};for(const a of aclFull(W,src)){const e=m[a.w]||(m[a.w]={w:a.w,a:[],d:[]});for(const x of a.a)e.a=tick(e.a,x);for(const x of a.d)e.d=tick(e.d,x)}return Object.values(m)})():null;
 const add={};for(const k of keys){const o=W.fs[k],nk=top+k.slice(src.length);
  add[nk]=move?{...clone(o)}:{file:o.file,acl:ntfs?[]:null,inh:1};if(move&&k===src){add[nk].acl=snap;add[nk].inh=0}}
 if(CB.cut)for(const k of keys)delete W.fs[k];Object.assign(W.fs,add);
 flash=!ntfs?`${CB.cut?'Déplacé':'Copié'} vers un volume FAT32 : il n’a plus aucun droit NTFS.`:move?'Déplacé dans le même volume : il garde ses autorisations d’origine (ici elles apparaissent comme explicites).':`${CB.cut?'Déplacé vers un autre volume (= copie puis suppression)':'Copié'} : il prend les autorisations du dossier de destination (héritage).`;
 if(CB.cut)CB=null}

/* ---------- actions ---------- */
const val=(el,f)=>{const i=el.querySelector(`[data-f="${f}"]`);return !i?'':i.type==='checkbox'?i.checked:i.type==='radio'?(el.querySelector(`[data-f="${f}"]:checked`)||{}).value:i.value};
const nameOk=n=>/^[^"\/\\\[\]:;|=,+*?<>@]+$/.test(n);
function resolve(n){n=low(n);for(const k of [...Object.keys(W.users),...Object.keys(W.groups),...SPEC])if(low(k)===n)return k;return null}
function pickDone(w,name){const t=wins.find(x=>x.id===w.d.t);if(!t)return;const k=t.k,d=t.d;
 if(k==='newg'){if(!W.users[name])return msg('Groupes locaux','Seuls des comptes d’utilisateurs peuvent être ajoutés ici.'),0;d.m=[...new Set([...(d.m||[]),name])]}
 else if(k==='gprop'){if(!W.users[name])return msg('Groupes locaux','Un groupe local ne peut contenir ici que des comptes d’utilisateurs.'),0;const g=W.groups[d.g];if(g.m.includes(name))return msg('Groupes locaux',`${esc(name)} est déjà membre de ${esc(d.g)}.`),0;g.m.push(name)}
 else if(k==='uprop'){if(!W.groups[name])return msg('Sélectionnez des groupes','Choisis un groupe.'),0;const g=W.groups[name];if(!g.m.includes(d.u))g.m.push(d.u)}
 else if(k==='fedit'){const f=W.fs[d.p];if(!f.acl.find(a=>a.w===name))f.acl.push({w:name,a:tick([],'LE'),d:[]});d.s=name}
 else if(k==='adv'){W.fs[d.p].own=name;flash=`Propriétaire de ${nm(d.p)} : ${name}.`}
 else if(k==='shperm'){const s=W.fs[d.p].sh;if(!s.acl.find(a=>a.w===name))s.acl.push({w:name,a:['L'],d:[]});d.s=name}
 return 1}
function act(w,a,el,v,box){act0(w,a,el,v,box);changed()}
function act0(w,a,el,v,box){const d=w.d;
 switch(a){
 case 'x':close(w.id);break;
 case 'node':d.n=v;d.s=null;break;
 case 'tab':d.tab=v;break;
 case 'sel':{const now=Date.now(),dbl=d.s===v&&w.lastSel&&now-w.lastSel<500&&(w.k==='cm'||w.k==='ex');d.s=v;w.lastSel=dbl?0:now;if(dbl)return act(w,'open',el,v,box);break}
 case 'open':if(w.k==='cm'&&d.s){if(d.n==='g')openW('gprop',{g:d.s});else openW('uprop',{u:d.s})}
  else if(w.k==='ex'&&d.s){if(W.fs[d.s]&&!W.fs[d.s].sys&&!W.fs[d.s].file){d.p=d.s;d.s=null}}break;
 case 'prop':if(d.n==='g')openW('gprop',{g:d.s});else openW('uprop',{u:d.s});break;
 case 'del':{const k=d.s;if(d.n!=='g'){if(W.users[k].b||k==='technicien')return msg('Utilisateurs et groupes locaux','Dans cet exercice, on ne supprime pas ce compte.');delete W.users[k];for(const g of Object.values(W.groups))g.m=g.m.filter(x=>x!==k)}else{if(W.groups[k].b)return msg('Utilisateurs et groupes locaux','On ne supprime pas un groupe intégré.');delete W.groups[k]}d.s=null;break}
 case 'newu':openW('newu');break;case 'newg':openW('newg',{m:[]});break;
 case 'mku':{const n=val(box,'n').trim(),p1=val(box,'p1'),p2=val(box,'p2');
  if(!n)return msg('Nouvel utilisateur','Entre un nom d’utilisateur.');if(!nameOk(n))return msg('Nouvel utilisateur',`Le nom ${esc(n)} contient des caractères interdits.`);
  if(resolve(n))return msg('Utilisateurs et groupes locaux',`Le compte ${esc(n)} existe déjà.`);if(p1!==p2)return msg('Utilisateurs et groupes locaux','Les mots de passe ne correspondent pas.');
  W.users[n]={fn:val(box,'fn'),dis:val(box,'dis')?1:0};W.groups.Utilisateurs.m.push(n);flash=`✓ Compte ${n} créé. Il est automatiquement membre de Utilisateurs.`;box.querySelectorAll('input:not([type=checkbox])').forEach(i=>i.value='');break}
 case 'mkg':{const n=val(box,'n').trim();if(!n)return msg('Nouveau groupe','Entre un nom de groupe.');if(!nameOk(n))return msg('Nouveau groupe','Le nom contient des caractères interdits.');if(resolve(n))return msg('Utilisateurs et groupes locaux',`Le groupe ${esc(n)} existe déjà.`);
  W.groups[n]={d:val(box,'ds'),m:d.m||[]};close(w.id);flash=`✓ Groupe ${n} créé.`;break}
 case 'pick':openW('pick',{t:w.id,g:w.k==='uprop',u:w.k==='gprop'||w.k==='newg'});break;
 case 'chkn':case 'pickok':{const n=val(box,'n').trim(),k=resolve(n);d.v=k||n;if(!k){d.okn=0;return msg('Nom introuvable',`Un objet (Utilisateur, Groupe ou Principal de sécurité intégré) nommé « ${esc(n)} » est introuvable. Vérifie l’orthographe.`)}
  d.okn=1;if(a==='pickok'){if(pickDone(w,k))close(w.id)}break}
 case 'rmm':{if(!d.s)break;if(w.k==='newg')d.m=d.m.filter(x=>x!==d.s);else W.groups[d.g].m=W.groups[d.g].m.filter(x=>x!==d.s);d.s=null;break}
 case 'rmg':{if(!d.s)break;W.groups[d.s].m=W.groups[d.s].m.filter(x=>x!==d.u);d.s=null;break}
 case 'dis':W.users[d.u].dis=el.checked?1:0;break;
 case 'fn':W.users[d.u].fn=el.value;break;case 'gd':W.groups[d.g].d=el.value;break;
 case 'up':d.p=par(d.p)||'';d.s=null;break;
 case 'newf':openW('newf',{p:d.p});break;
 case 'mkf':{const n=val(box,'n').trim();if(!n||/[\\/:*?"<>|]/.test(n))return msg('Nouveau dossier','Un nom de fichier ne peut pas contenir les caractères suivants : \\ / : * ? " < > |');
  const p=(/\\$/.test(d.p)?d.p:d.p+'\\')+n;if(fold(W,p))return msg('Nouveau dossier','Ce dossier existe déjà.');W.fs[p]={acl:W.fs[d.p].acl?[]:null,inh:1,file:d.f?1:0};close(w.id);break}
 case 'newfile':openW('newf',{p:d.p,f:1});break;
 case 'copy':case 'cut':CB={p:d.s,cut:a==='cut'};flash=`${a==='cut'?'✂ Coupé':'📋 Copié'} : ${nm(d.s)}. Ouvre le dossier de destination puis « Coller ».`;break;
 case 'paste':paste(d.p);break;
 case 'delf':{const k=d.s;for(const x of Object.keys(W.fs))if(x===k||x.startsWith(k+'\\'))delete W.fs[x];d.s=null;break}
 case 'own':openW('pick',{t:w.id});break;
 case 'repl':{const kids=Object.keys(W.fs).filter(x=>x.startsWith(/\\$/.test(d.p)?d.p:d.p+'\\')&&x!==d.p);for(const x of kids){W.fs[x].acl=W.fs[x].acl?[]:null;W.fs[x].inh=1}flash=`✓ ${kids.length} sous-dossier(s) ou fichier(s) : droits explicites retirés, ils héritent de nouveau de ${d.p}.`;break}
 case 'fprop':openW('fprop',{p:d.s});break;case 'fpropcur':openW('fprop',{p:d.p});break;
 case 'fedit':openW('fedit',{p:d.p,s:d.s});break;case 'adv':openW('adv',{p:d.p});break;
 case 'ace':{const f=W.fs[d.p],m=merged(d.p),who=d.s&&m[d.s]?d.s:Object.keys(m)[0],p=el.dataset.p,k=el.dataset.k,o=k==='a'?'d':'a';
  let e=f.acl.find(x=>x.w===who);if(!e){e={w:who,a:[],d:[]};f.acl.push(e)}
  if(el.checked){e[k]=tick(e[k],p);e[o]=e[o].filter(x=>!e[k].includes(x))}else e[k]=untick(e[k],p);
  if(!e.a.length&&!e.d.length)f.acl=f.acl.filter(x=>x!==e);
  if(k==='d'&&el.checked&&who==='Tout le monde')flash='⚠ Refuser pour Tout le monde bloque aussi les administrateurs : à éviter (cours).';
  else if(k==='d'&&el.checked)flash='ℹ Un Refuser l’emporte sur toutes les autorisations. Souvent, il suffit de ne pas donner le droit.';break}
 case 'rmace':{const f=W.fs[d.p],m=merged(d.p),who=d.s&&m[d.s]?d.s:Object.keys(m)[0];if(!who)break;
  if(m[who].h)return msg('Sécurité de Windows',`Vous ne pouvez pas supprimer ${esc(who)}, car cet objet hérite des autorisations de son parent. Pour supprimer ${esc(who)}, vous devez empêcher cet objet d’hériter des autorisations. Désactivez l’option d’héritage des autorisations, puis réessayez de supprimer ${esc(who)}.`);
  f.acl=f.acl.filter(x=>x.w!==who);d.s=null;break}
 case 'noinh':openW('noinh',{p:d.p});break;
 case 'inh':W.fs[d.p].inh=1;break;
 case 'inhconv':case 'inhdel':{const f=W.fs[d.p];if(a==='inhconv'){const inh=aclFull(W,d.p).filter(x=>x.h);for(const i of inh){let e=f.acl.find(x=>x.w===i.w);if(!e){e={w:i.w,a:[],d:[]};f.acl.push(e)}for(const p of i.a)e.a=tick(e.a,p);for(const p of i.d)e.d=tick(e.d,p)}}
  f.inh=0;close(w.id);flash=a==='inhconv'?'✓ Héritage désactivé : les droits hérités sont devenus explicites, tu peux maintenant les modifier ou les supprimer.':'✓ Héritage désactivé et droits hérités supprimés. Attention : s’il ne reste aucune ligne, plus personne n’a accès.';break}
 case 'showeff':d.u=val(box,'u');break;
 case 'share':openW('share',{p:d.p});break;
 case 'shon':{const f=W.fs[d.p];f.sh=el.checked?{name:nm(d.p),acl:[{w:'Tout le monde',a:['L'],d:[]}]}:null;break}
 case 'shname':W.fs[d.p].sh.name=el.value.trim();break;
 case 'shperm':openW('shperm',{p:d.p});break;
 case 'shck':{const s=W.fs[d.p].sh,a2=s.acl.find(x=>x.w===(d.s||s.acl[0].w)),p=el.dataset.p,k=el.dataset.k,o=k==='a'?'d':'a';
  if(el.checked){a2[k]=[...new Set([...a2[k],p,...SIMP[p]])];a2[o]=a2[o].filter(x=>!a2[k].includes(x))}else a2[k]=a2[k].filter(x=>x!==p&&!SIMP[x].includes(p));break}
 case 'rmsh':{const s=W.fs[d.p].sh;s.acl=s.acl.filter(x=>x.w!==(d.s||(s.acl[0]||{}).w));d.s=null;break}
 case 'init':openW('init',{n:+d.s.slice(1)});break;
 case 'initok':W.disks[d.n].st=val(box,'st')||'GPT';close(w.id);break;
 case 'conv':{const x=W.disks[+d.s.slice(1)];x.st=x.st==='GPT'?'MBR':'GPT';break}
 case 'vol':openW('vol',{n:+d.s.slice(1)});break;
 case 'volok':{const dk=W.disks[d.n],free=dk.size-dk.parts.reduce((s,x)=>s+x.size,0),s=+val(box,'s'),l=val(box,'l'),fs=val(box,'fs'),n=val(box,'n').trim();
  if(!(s>0)||s>free+0.05)return msg('Assistant Création d’un volume simple',`La taille doit être comprise entre 1 et ${+free.toFixed(1)} Go.`);
  if(fs==='FAT32'&&s>32)return msg('Assistant Création d’un volume simple','Gestion des disques ne propose pas FAT32 au-delà de 32 Go. Choisis NTFS (et FAT32 limite chaque fichier à 4 Go).');
  if(dk.st==='MBR'&&dk.parts.length>=4)return msg('Gestion des disques','MBR : 4 partitions principales au maximum (ou 3 + 1 étendue).');
  addVol(W,d.n,l,n,+s.toFixed(1),fs);close(w.id);for(const x of wins)if(x.k==='dk')x.d.s='';flash=`✓ Volume ${l}: créé (${fs}).`;break}
 default:for(const f of EXT_ACTS)if(f(w,a,el,v,box,d))break;break;
 case 'delvol':{const [dn,i]=d.s.slice(1).split(':').map(Number),x=W.disks[dn].parts[i];W.disks[dn].parts.splice(i,1);for(const k of Object.keys(W.fs))if(k.startsWith(x.l+':'))delete W.fs[k];d.s=null;flash=`Volume ${x.l}: supprimé (toutes ses données sont perdues).`;break}
 }
}

/* ---------- rendu ---------- */
const strip=x=>String(x).replace(/<[^>]+>/g,'');
function errLog(i,why){try{const t=M.tasks[i];window.TSSRErrAdd&&window.TSSRErrAdd({k:'win',lab:M.id,cmd:strip(t[0]),tip:(why?strip(why)+' ':'')+t[2],fix:t[3],lt:M.t})}catch(_){}}
function exEnd(){const res=M.tasks.map(t=>t[1](W)),ok=res.filter(r=>r.ok).length,min=Math.max(1,Math.round((Date.now()-ST.ex.t0)/60000));
 ST.exr=ST.exr||{};ST.exr[M.id]={ok,n:res.length,min,fresh:1,d:Date.now()};ST.ex=null;res.forEach((r,i)=>{if(!r.ok)errLog(i,r.msg)});
 if(ok===res.length)ST.ok[M.id]=1;save();try{if(typeof tally==='function')tally('drt',ok===res.length)}catch(_){}
 flash=`Examen terminé : ${ok}/${res.length} tâches justes en ${min} min.${ok<res.length?' Les tâches fausses sont dans ton Carnet d’erreurs (sur PC), avec la solution ci-dessous.':''}`}
let exArm=0;
/* 📝 Fiche d'intervention (15/12/2026, demande de Dimitri) : rédigée après la mission (traçabilité de l'ECF), comparée à une fiche modèle.
   ST.fi[mission] = texte, ST.fic[mission] = 1 quand comparée. Points cherchés par mots-clés (minuscules, sans accents). */
const fold2=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const FIP=[['La demande (qui demande quoi)',['demande','ticket','besoin','service','utilisateur','souhait']],
 ['Ce que tu as fait (les actions)',['install','configur','cree','ajout','modifi','attribu','renomm','active','retire','desactiv','partag','donne']],
 ['Les tests réalisés',['ping','ipconfig','nslookup','test','verifi','acces effectif','icacls','connect']],
 ['Le résultat des tests',['reussi','ok','fonctionne','repond','recu','obtenu','succes','conforme','marche']],
 ['La clôture (utilisateur prévenu, ticket fermé)',['inform','prevenu','clotur','clos','ferme','resolu','valide']]];
const FIC=['La cause trouvée',['cause','origine','parce que','car ','du a','venait','probleme','panne']];
const isDep=()=>/panne|D[ée]pannage|ticket de CLI/i.test(M.t+M.ctx);
function fiKeys(){const k=new Set();for(const t of M.tasks)for(const m of String(t[0]).matchAll(/<b>([^<]+)<\/b>/g))k.add(m[1].trim());return[...k].slice(0,8)}
function fiModel(){const L=M.tasks.map((t,i)=>`${i+1}. ${strip(t[0])}`);
 return`Demande : ${strip(M.ctx).split(/(?<=\.)\s/)[0]}\n${isDep()?'Cause : (ce que tu as trouvé sur le serveur ou le poste, ex. « étendue DHCP désactivée »).\n':''}Actions réalisées :\n${L.join('\n')}\nTests : vérification après chaque étape (ex. ipconfig /all, nslookup, Accès effectif ou icacls), puis test final depuis le poste de l’utilisateur.\nRésultat : tous les tests sont réussis, le besoin est couvert.\nClôture : utilisateur informé, ticket clos.\n${M.fin?'À retenir : '+strip(M.fin):''}`}
function fiHtml(){ST.fi=ST.fi||{};ST.fic=ST.fic||{};const txt=ST.fi[M.id]||'',cmp=ST.fic[M.id];let res='';
 if(cmp){const f=fold2(txt),P=isDep()?[FIP[0],FIC,...FIP.slice(1)]:FIP,K=fiKeys(),kok=K.filter(k=>f.includes(fold2(k)));
  const rows=P.map(([l,ws])=>{const ok=ws.some(w=>f.includes(w));return`<li class="${ok?'ok':'ko'}"><b class="ws-st">${ok?'✓':'✗'}<\/b> ${esc(l)}${ok?'':' : manque'}<\/li>`}).join('');
  res=`<ol class="ws-tasks">${rows}<\/ol>${K.length?`<p class="ws-tip">Mots de la mission que tu as cités : <b>${kok.length}/${K.length}<\/b>${K.length>kok.length?` (il manque : ${K.filter(k=>!kok.includes(k)).map(esc).join(', ')})`:''}<\/p>`:''}
  <details><summary>📄 Fiche modèle<\/summary><pre class="ws-fim">${esc(fiModel())}<\/pre><\/details>`}
 return`<div class="ws-fi"><b>📝 Ta fiche d’intervention<\/b> <span class="ws-tip">(la traçabilité demandée à l’ECF)<\/span>
 <p class="ws-tip">Écris comme pour clôturer le ticket : la demande${isDep()?', la cause':''}, ce que tu as fait, les tests et leurs résultats, la clôture.<\/p>
 <textarea data-fi rows="7" placeholder="Demande : …&#10;Actions : …&#10;Tests : …&#10;Résultat : …&#10;Clôture : …">${esc(txt)}<\/textarea>
 <div class="ws-acts"><button class="btn" data-fic>${cmp?'Recomparer':'Comparer avec la fiche modèle'}<\/button><\/div>${res}<\/div>`}
function missionHtml(){const ex=ST.ex&&ST.ex.id===M.id;const res=M.tasks.map(t=>t[1](W));const done=!ex&&M.tasks.length&&res.every(r=>r.ok);const xr=ST.exr&&ST.exr[M.id];
 if(ex)return`<div class="card ws-mis"><p class="ws-exb">🎓 <b>Mode examen<\/b> · ${esc(M.t)} · ⏱ ${Math.round((Date.now()-ST.ex.t0)/60000)} min · ni indice, ni coche : tout est corrigé à la fin.<\/p>
 <p>${esc(M.ctx)}<\/p><ol class="ws-tasks">${M.tasks.map(t=>`<li class="ko"><b class="ws-st">•<\/b> ${t[0]}<\/li>`).join('')}<\/ol>
 <div class="ws-acts"><button class="btn" data-exend>✅ Terminer et corriger<\/button><\/div>${flash?`<p class="ws-flash">${esc(flash)}<\/p>`:''}
 <\/div>`;
 if(done&&!ST.ok[M.id]){ST.ok[M.id]=1;save();try{if(typeof tally==='function')tally('drt',true)}catch(_){}}
 const cur=res.findIndex(r=>!r.ok);
 return`<div class="card ws-mis"><div class="ws-mtop"><select data-mis>${[['Poste MDM-GA (droits, disques)',MISS.filter(m=>!m.srv)],['Serveurs (DHCP, DNS)',MISS.filter(m=>m.srv&&!m.later)],['Plus tard : Active Directory (pas encore vu en cours)',MISS.filter(m=>m.later)]].filter(g=>g[1].length).map(([g,L])=>`<optgroup label="${g}">${L.map(m=>`<option value="${m.id}"${m.id===M.id?' selected':''}>${ST.ok[m.id]?'✓ ':''}${esc(m.t)}<\/option>`).join('')}<\/optgroup>`).join('')}<\/select> <button class="btn" data-reset>↺ Recommencer<\/button> <button class="btn" data-exgo>${exArm?'Confirmer : la mission repart de zéro':'🎓 Mode examen'}<\/button><\/div>
 ${xr?`<p class="ws-tip">Dernier examen sur cette mission : <b>${xr.ok}/${xr.n}<\/b> en ${xr.min} min.<\/p>`:''}
 <p>${esc(M.ctx)}<\/p>${M.tasks.length?`<ol class="ws-tasks">${M.tasks.map((t,i)=>{const r=res[i],h=ST.h[M.id+i]||0;return`<li class="${r.ok?'ok':'ko'}"><b class="ws-st">${r.ok?'✓':'○'}<\/b> ${t[0]}${!r.ok&&r.msg?`<div class="ws-why">✗ ${r.msg}<\/div>`:''}
  ${!r.ok&&xr&&xr.fresh?`<div class="ws-hint"><p>🔑 ${esc(t[3])}<\/p><\/div>`:''}${!r.ok&&i===cur&&!(xr&&xr.fresh)?`<div class="ws-hint">${h>=1?`<p>💡 ${esc(t[2])}<\/p>`:''}${h>=2?`<p>🔑 ${esc(t[3])}<\/p>`:''}${h<2?`<button class="btn" data-hint="${i}">${h?'Montre-moi comment':'Indice'}<\/button>`:''}<\/div>`:''}<\/li>`}).join('')}<\/ol>`:''}
 ${done?`<p class="ws-done">🎉 <b>Mission réussie !<\/b> ${esc(M.fin)}<\/p>`:''}${M.tasks.length&&(done||xr&&xr.fresh)?fiHtml():''}${flash?`<p class="ws-flash">${esc(flash)}<\/p>`:''}
 ${vmHtml()}<\/div>`}
/* « Fais-le en vrai » : mission → lab sur VM (VMLABS, onglet 🖥️ Labs sur VM) */
const VMMAP={s1:['srv'],s2:['dhcp'],s3:['dhcp'],s6:['dhcp'],s5:['ad','client'],s7:['ou','share']};
function vmHtml(){const L=(VMMAP[M.id]||[]).map(id=>{const V=window.VM_LABS?VM_LABS():[],i=V.findIndex(x=>x.id===id);return i<0?null:[id,`Lab ${i+1} : ${V[i].titre}`]}).filter(Boolean);if(!L.length||!window.VM_OPEN)return'';
 return`<div class="ws-vm"><b>🖥️ Fais-le en vrai<\/b> sur tes machines virtuelles (VirtualBox), même plan d’adresses : ${L.map(([id,t])=>`<button class="btn" data-vmgo="${id}">${esc(t)}<\/button>`).join(' ')}
 ${(VMMAP[M.id]||[]).includes('dhcp')?'<p class="ws-tip">Ce lab est écrit pour un serveur déjà dans un domaine : tant que tu n’as pas vu Active Directory, saute l’étape « Autoriser le serveur DHCP dans Active Directory » (sans domaine, un serveur DHCP n’a pas besoin d’être autorisé) avec « je confirme que c’est fait ».<\/p>':''}
 <p class="ws-tip">Pas encore de VM ? Commence par <a href="#" data-vmgo="prep">Lab 1 : préparer ton labo<\/a>.<\/p><\/div>`}
function render(){if(!root)return;const sc=root.querySelector('.ws-desk');const top=sc?sc.scrollTop:0;
 const ws=wins.map(w=>{const v=VIEWS[w.k](w);if(!v){close(w.id);return''}return`<div class="ws-win${v.dlg?' dlg':''}" data-w="${w.id}" style="left:${w.x}px;top:${w.y}px;z-index:${w.z};width:${v.w}px"><div class="ws-tb"><span>${esc(v.t)}<\/span><button class="ws-cl" data-act="x" aria-label="Fermer">✕<\/button><\/div><div class="ws-body">${v.b}<\/div><\/div>`}).join('');
 const res=M.tasks.map(t=>t[1](W)),ci=res.findIndex(r=>!r.ok),exm=ST.ex&&ST.ex.id===M.id,full=document.body.classList.contains('wsfull');
 const bar=`<div class="ws-bar">${exm||ci<0?'':`<div class="ws-cur">▶ <b>Tâche ${ci+1}/${M.tasks.length}<\/b> : ${M.tasks[ci][0]}<\/div>`}<div class="ws-open">${(M.btns||[['cm','🖥 Gestion de l’ordinateur'],['ex','📁 Explorateur'],['dk','💽 Gestion des disques'],['acmd','⌨ Invite de commandes (admin)']]).map(([k,l])=>`<button class="btn" data-o="${k}">${l}<\/button>`).join('')}<span class="ws-sp"><\/span><button class="btn" data-arr title="Remettre les fenêtres en cascade">🗗 Ranger<\/button><button class="btn" data-full>${full?'✕ Quitter le plein écran':'⛶ Plein écran'}<\/button><\/div><\/div>`;
 root.innerHTML=`<div class="ws-lay"><aside class="ws-side">${missionHtml()}<\/aside><div class="ws-main2">${bar}<div class="ws-desk">${ws||'<p class="ws-empty">Ouvre une fenêtre avec les boutons au-dessus.<\/p>'}<\/div><\/div><\/div>`;
 const d2=root.querySelector('.ws-desk');if(d2)d2.scrollTop=top;flash=''}
function wire(){root.onclick=e=>{const t=e.target;
  if(t.closest('[data-o]')){const w=openW(t.closest('[data-o]').dataset.o);w.z=++zc;render();return}
  const vg=t.closest('[data-vmgo]');if(vg){e.preventDefault();window.VM_OPEN&&VM_OPEN(vg.dataset.vmgo);return}
  if(t.closest('[data-fic]')){ST.fic=ST.fic||{};ST.fic[M.id]=1;save();render();return}
  if(t.closest('[data-full]')){wsFull(!document.body.classList.contains('wsfull'));return}
  if(t.closest('[data-arr]')){wins.sort((a,b)=>a.z-b.z).forEach((w,i)=>{w.x=12+i*26;w.y=10+i*24});render();return}
  if(t.closest('[data-reset]')){reset();if(ST.exr&&ST.exr[M.id])ST.exr[M.id].fresh=0;save();render();return}
  if(t.closest('[data-exgo]')){if(!exArm){exArm=1;render();return}exArm=0;reset();ST.ex={id:M.id,t0:Date.now()};save();render();return}
  if(t.closest('[data-exend]')){exEnd();render();return}
  const hb=t.closest('[data-hint]');if(hb){const k=M.id+hb.dataset.hint;ST.h[k]=(ST.h[k]||0)+1;if(ST.h[k]===2)errLog(+hb.dataset.hint,(M.tasks[+hb.dataset.hint][1](W)||{}).msg);save();render();return}
  const winEl=t.closest('.ws-win');if(!winEl)return;const w=wins.find(x=>x.id===winEl.dataset.w);if(!w)return;
  if(w.z!==zc){w.z=++zc;winEl.style.zIndex=w.z}
  const a=t.closest('[data-act]');if(!a||a.tagName==='INPUT'&&a.type!=='checkbox'||a.tagName==='SELECT')return;
  act(w,a.dataset.act,a,a.dataset.v,winEl)};
 /* double-clic : géré dans case 'sel' (2 appuis en moins de 0,5 s), pour que ça marche aussi au doigt sur iPhone */
 root.oninput=e=>{if(e.target.matches('[data-fi]')){ST.fi=ST.fi||{};ST.fi[M.id]=e.target.value;save()}};
 root.onchange=e=>{const t=e.target;if(t.matches('[data-mis]')){if(ST.ex&&ST.ex.id!==t.value)ST.ex=null;exArm=0;ST.m=t.value;ST.W=null;load();wins=[];for(const k of M.open)openW(k);save();render();return}
  const winEl=t.closest('.ws-win');if(!winEl||!t.dataset.act||t.type==='checkbox')return;const w=wins.find(x=>x.id===winEl.dataset.w);if(w)act(w,t.dataset.act,t,t.value,winEl)};
 root.onkeydown=e=>{if(e.key!=='Enter')return;const winEl=e.target.closest('.ws-win');if(!winEl||e.target.tagName!=='INPUT')return;const b=winEl.querySelector('[data-enter]')||winEl.querySelector('.ws-acts.r .ws-b');if(b){e.preventDefault();b.click()}};
 root.onpointerdown=e=>{const tb=e.target.closest('.ws-tb');if(!tb||e.target.closest('button'))return;const winEl=tb.parentElement,w=wins.find(x=>x.id===winEl.dataset.w);if(!w)return;
  w.z=++zc;winEl.style.zIndex=w.z;const sx=e.clientX-w.x,sy=e.clientY-w.y;tb.setPointerCapture(e.pointerId);
  tb.onpointermove=ev=>{w.x=Math.max(0,ev.clientX-sx);w.y=Math.max(0,ev.clientY-sy);winEl.style.left=w.x+'px';winEl.style.top=w.y+'px'};tb.onpointerup=()=>{tb.onpointermove=null;tb.onpointerup=null}}}
function wsFull(on){document.body.classList.toggle('wsfull',on);render();if(on)window.scrollTo({top:0})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('wsfull')&&!e.target.closest('.ws-win'))wsFull(false)});
function css(){if(document.getElementById('wsCss'))return;const s=document.createElement('style');s.id='wsCss';s.textContent=`
.ws-mis .ws-mtop{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.ws-mis select{max-width:100%;font-size:1em;padding:4px}
.ws-tasks{padding-left:22px}.ws-tasks>li{margin:6px 0;padding:6px 8px;border-radius:8px}.ws-tasks>li.ok{border:2px solid var(--ok)}.ws-tasks>li.ko{border:1.5px dashed var(--line)}
.ws-st{display:inline-block;width:1.2em}.ws-why{margin:4px 0 0;font-size:.93em}.ws-hint p{margin:4px 0}.ws-done{border:2px solid var(--ok);border-radius:8px;padding:8px}.ws-flash{border-left:4px solid var(--accent);padding:4px 8px}.ws-vm{border:1.5px solid var(--line);border-radius:8px;padding:6px 8px;margin-top:8px}.ws-vm .btn{margin:3px 0}.ws-fi{border:1.5px solid var(--line);border-radius:8px;padding:8px;margin-top:8px}.ws-fi textarea{width:100%;box-sizing:border-box;font:inherit;padding:6px;border-radius:6px}.ws-fim{white-space:pre-wrap;font:12px/1.4 Consolas,monospace;margin:4px 0}.ws-exb{border:2px dashed var(--accent);border-radius:8px;padding:6px 8px}
.ws-open{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.ws-sp{flex:1}
#drtWin{container-type:inline-size}#drtWin .btn{padding:4px 10px;font-size:.88em;min-height:0}.ws-mtop select{flex:1 1 220px}.ws-tasks{margin:8px 0}.ws-tasks>li{font-size:.95em}
.ws-mis{margin-bottom:0}.ws-mis>p{font-size:.95em}
.ws-desk{isolation:isolate}.ws-bar{position:sticky;top:0;z-index:20;background:var(--bg,#fff);padding:6px 0;display:flex;flex-direction:column;gap:6px}
.ws-cur{font-size:.92em;border-left:4px solid var(--accent);padding:4px 8px;background:var(--surface)}
@container (max-width:859px){.ws-open{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px}.ws-open .btn{flex:none;white-space:nowrap}.ws-sp{display:none}}
@container (min-width:860px){.ws-lay{display:grid;grid-template-columns:minmax(300px,34%) 1fr;gap:12px;align-items:start}
 .ws-side{position:sticky;top:8px;max-height:calc(100vh - 16px);overflow:auto}.ws-side .card{margin:0}
 .ws-cur{display:none}.ws-desk{height:calc(100vh - 90px);min-height:520px;margin-top:0}}
body.wsfull{padding-left:0!important}body.wsfull :is(.side,.scrim,header,main > .wrap > .foot){display:none!important}
body.wsfull .wrap{max-width:none!important}body.wsfull main{padding-top:8px}body.wsfull #drt>.card:first-child{display:none}
.ws-desk{position:relative;height:620px;overflow:auto;border-radius:12px;margin-top:10px;background:linear-gradient(135deg,#1f4e79,#3a7cb8 60%,#5aa0d8);color-scheme:light}
.ws-empty{color:#fff;padding:20px}
.ws-win{position:absolute;background:#f3f3f3;color:#1b1b1b;border:1px solid #8a8a8a;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.35);font:13px/1.35 "Segoe UI",system-ui,sans-serif;max-width:calc(100% - 8px)}
.ws-tb{display:flex;justify-content:space-between;align-items:center;padding:6px 8px 6px 12px;background:#fff;border-radius:8px 8px 0 0;cursor:move;touch-action:none;user-select:none;font-weight:600}
.ws-cl{border:0;background:none;font-size:14px;cursor:pointer;padding:2px 8px;color:#1b1b1b}.ws-cl:hover{background:#c42b1c;color:#fff}
.ws-body{padding:10px 12px;max-height:520px;overflow:auto}.ws-body label{display:block;margin:6px 0}.ws-body label input:not([type=checkbox]):not([type=radio]),.ws-body label select{display:block;width:100%;box-sizing:border-box;padding:4px;border:1px solid #8a8a8a;border-radius:4px;background:#fff;color:#1b1b1b;font:inherit}
.ws-body input.ok{text-decoration:underline}.ws-c{display:flex!important;gap:6px;align-items:flex-start}
.ws-b{background:#fdfdfd;color:#1b1b1b;border:1px solid #8a8a8a;border-radius:4px;padding:4px 12px;font:inherit;cursor:pointer;margin:2px 0}.ws-b:hover{background:#e5f1fb;border-color:#0067c0}
.ws-acts{margin:8px 0;display:flex;gap:6px;flex-wrap:wrap;align-items:center}.ws-acts.r{justify-content:flex-end}.ws-acts.col{flex-direction:column;align-items:stretch}.ws-acts.col .ws-b{text-align:left}
.ws-tab{border-collapse:collapse;width:100%;margin:6px 0;background:#fff}.ws-tab th,.ws-tab td{border:1px solid #d0d0d0;padding:3px 6px;text-align:left}.ws-tab tr.sel td,.ws-list .sel,.ws-it.sel,.ws-ti.on,.ws-dl.sel,.ws-p.sel{background:#cce4f7;outline:1px solid #0067c0}
.ws-tab tr[data-act]{cursor:pointer}.ws-tab td.y{font-weight:700}.ws-tab td.n{opacity:.7}
.ws-list{background:#fff;border:1px solid #8a8a8a;min-height:70px;max-height:140px;overflow:auto;margin:4px 0}.ws-list>div{padding:3px 6px;cursor:pointer}
.ws-path{background:#fff;border:1px solid #d0d0d0;padding:4px 6px;border-radius:4px;margin-bottom:6px}
.ws-split{display:flex;gap:8px}.ws-tree{min-width:150px;background:#fff;border:1px solid #d0d0d0;padding:4px}.ws-ti{padding:3px 6px 3px 16px;cursor:pointer}.ws-main{flex:1;min-width:0}
.ws-grid{display:flex;flex-wrap:wrap;gap:6px}.ws-it{background:#fff;border:1px solid #d0d0d0;border-radius:4px;padding:6px 10px;cursor:pointer;min-width:130px}.ws-it small{opacity:.7}
.ws-tabs{display:flex;gap:2px;border-bottom:1px solid #8a8a8a;margin:6px 0}.ws-tabs span{padding:4px 10px;border:1px solid transparent;cursor:pointer}.ws-tabs span.on{border-color:#8a8a8a #8a8a8a #f3f3f3;background:#f3f3f3;margin-bottom:-1px;font-weight:600}
.ws-ro{background:#fff;border:1px solid #d0d0d0;padding:3px 6px;margin:2px 0 6px}.ws-tip{font-size:.9em;opacity:.75}
.ws-disk{display:flex;gap:4px;margin:6px 0}.ws-dl{width:110px;flex:none;background:#e6e6e6;border:1px solid #8a8a8a;padding:4px 6px;cursor:pointer;font-size:12px}
.ws-parts{flex:1;display:flex;gap:2px;min-width:0}.ws-p{background:#fff;border:1px solid #8a8a8a;border-top:8px solid #1f5fa8;padding:4px;font-size:12px;cursor:pointer;min-width:0;overflow:hidden}.ws-p.hid{border-top-color:#777;font-size:11px}.ws-p.un{border-top-color:#222;background:repeating-linear-gradient(45deg,#fff,#fff 6px,#eee 6px,#eee 12px)}
@media (max-width:700px){.ws-desk{height:auto;min-height:520px}.ws-win{position:relative;left:0!important;top:0!important;width:auto!important;max-width:none;margin:6px}.ws-split{flex-direction:column}.ws-body{max-height:none}}`;document.head.appendChild(s)}
function mount(el){root=el;css();if(!W){load();if(!wins.length)for(const k of M.open)openW(k)}wire();render()}
window.WINSIM_OPEN=id=>{if(ST.m!==id){ST.m=id;ST.W=null;W=null;wins=[];ST.ex=null;save()}try{const b=document.querySelector('#drt [data-ty="win"]');if(b)b.click()}catch(_){}};
window.WINSIM_EXT={aclFull,par,nm,tick,IMP,base,addDisk,rootAcl,tick,can,canNet,why,princ,fold,VIEWS,MISS,EXT_ACTS,openW,close,msg,btn,chk,esc,low,clone,R,val,flash:t=>{flash=t},W:()=>W,wins:()=>wins,M:()=>M,ST:()=>ST,save};
window.WINSIM={mount,eff,can,canNet,decide,M:MISS,base,addUsers,addDisk,addMatrix,get W(){return W},set W(x){W=x}};
})();

/* 🗄 Serveurs Windows simulés (demande de Dimitri du 15/12/2026 : « un entraînement pour mettre en place des serveurs » ; choix : DHCP, DNS et AD).
   Extension de winsim.js (window.WINSIM_EXT) : Gestionnaire de serveur (nom, IPv4, ajout de rôles, promotion AD DS), console DHCP (étendue,
   exclusions, réservations, baux, options 003 / 006 / 015, activation, autorisation dans AD), Gestionnaire DNS (zones directes et inversées,
   A, CNAME, MX, PTR, redirecteurs), Utilisateurs et ordinateurs Active Directory (UO, utilisateurs, groupes, membres), et le poste CLI-W11
   (Invite de commandes en anglais : ipconfig [/all|/release|/renew|/flushdns], nslookup, ping, hostname ; Propriétés système : jonction au domaine).
   DHCP et DNS : cours DHCP et DNS. Active Directory : hors cours (Microsoft Learn), signalé dans les missions.
   Simplifications : un seul réseau 192.168.10.0/24, pas d'Internet (noms externes non résolus), redémarrages instantanés. */
(function(){
const X=window.WINSIM_EXT;if(!X)return;
const {VIEWS,MISS,EXT_ACTS,openW,close,msg,btn,chk,esc,low,clone,R,val}=X;
const Wany=()=>X.W();
const Wf=()=>X.W();

/* ---------- adresses IP ---------- */
const n=ip=>{const p=String(ip||'').trim().split('.');if(p.length!==4||p.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return null;return p.reduce((a,x)=>a*256+ +x,0)};
const s=x=>[Math.floor(x/16777216)%256,Math.floor(x/65536)%256,Math.floor(x/256)%256,x%256].join('.');
const mlen=m=>{const x=n(m);if(x==null)return -1;const b=x.toString(2).padStart(32,'0');return /^1*0*$/.test(b)?b.indexOf('0')<0?32:b.indexOf('0'):-1};
const lmask=l=>s(l?(2**32-2**(32-l)):0);
const net=(ip,m)=>{const l=mlen(m),x=n(ip);return x==null||l<0?null:Math.floor(x/2**(32-l))*2**(32-l)};
const LAN='192.168.10.0',HOSTS={'192.168.10.20':'SRV-LNX','192.168.10.254':'routeur'};
const macN=m=>String(m||'').toUpperCase().replace(/[^0-9A-F]/g,'');

/* ---------- état ---------- */
function srv0(){return{name:'WIN-K7Q2P9M',ipm:'dhcp',ip:'',mask:'',gw:'',dns:['',''],roles:{},dhcp:{auth:0,sc:[]},dnsd:{z:[],fwd:[]},ad:null}}
function cli0(){return{name:'CLI-W11',mac:'08-00-27-4A-1C-3E',ip:'',mask:'',gw:'',dns:[],sfx:'',dom:'',srvd:'',out:[],fr:'',ok:{}}}
const W0=()=>({srv:srv0(),cli:cli0(),users:{},groups:{},fs:{},disks:[]});
const sIP=S=>S.ipm==='static'&&n(S.ip)!=null?S.ip:'169.254.41.7';
function solS1(W){Object.assign(W.srv,{name:'SRV-DC1',ipm:'static',ip:'192.168.10.10',mask:'255.255.255.0',gw:'192.168.10.254',dns:['127.0.0.1','']});return W}
function solS2(W){W.srv.roles.dhcp=1;W.srv.dhcp.sc=[{n:'LAN',s:'192.168.10.50',e:'192.168.10.200',mask:'255.255.255.0',ex:[['192.168.10.50','192.168.10.59']],res:[],lease:8,opt:{3:'192.168.10.254',6:['192.168.10.10'],15:'tssr.lan'},on:1,bx:[]}];return W}
function solS4(W){const d=W.srv.dnsd;W.srv.roles.dns=1;d.z=[{n:'tssr.lan',rev:0,r:[{n:'srv-dc1',t:'A',v:'192.168.10.10'},{n:'srv-lnx',t:'A',v:'192.168.10.20'},{n:'intranet',t:'CNAME',v:'srv-lnx.tssr.lan'}]},{n:'10.168.192.in-addr.arpa',rev:1,r:[{n:'10',t:'PTR',v:'srv-dc1.tssr.lan'},{n:'20',t:'PTR',v:'srv-lnx.tssr.lan'}]}];return W}
function lease(W){const r=dhcpFor(W);if(r.ok)applyLease(W,r);return W}

/* ---------- DHCP : ce que le serveur répond (cours : DORA, étendue, exclusions, réservation, bail, options) ---------- */
function dhcpFor(W){const S=W.srv,c=W.cli;
 if(!S.roles.dhcp)return{ok:0,why:'Le rôle Serveur DHCP n’est pas installé sur le serveur.'};
 if(S.ipm!=='static')return{ok:0,why:'Le serveur n’a pas d’adresse IP fixe : le service DHCP ne peut pas servir ce réseau.'};
 if(S.ad&&!S.dhcp.auth)return{ok:0,why:'Le serveur est dans un domaine mais n’est pas autorisé dans Active Directory : le service DHCP ne répond pas (hors cours).'};
 const sc=S.dhcp.sc.find(x=>x.on&&net(x.s,x.mask)===net(S.ip,S.mask));
 if(!sc)return{ok:0,why:S.dhcp.sc.some(x=>!x.on)?'L’étendue existe mais elle n’est pas activée.':'Aucune étendue pour le réseau du serveur (192.168.10.0/24).'};
 const m=macN(c.mac),rs=sc.res.find(x=>macN(x.mac)===m);let ip=rs&&rs.ip;
 if(!ip){const old=sc.bx.find(x=>macN(x.mac)===m);if(old)ip=old.ip}
 if(!ip){const busy=new Set([...sc.res.map(x=>x.ip),...sc.bx.map(x=>x.ip),sIP(S),S.gw,...Object.keys(HOSTS)]);
  for(let x=n(sc.s);x<=n(sc.e);x++){const a=s(x);if(busy.has(a)||sc.ex.some(([b,e])=>x>=n(b)&&x<=n(e)))continue;ip=a;break}}
 if(!ip)return{ok:0,why:'Plus aucune adresse libre dans l’étendue (exclusions et réservations comprises).'};
 return{ok:1,sc,ip,rs}}
function applyLease(W,r){const c=W.cli,sc=r.sc;sc.bx=sc.bx.filter(x=>macN(x.mac)!==macN(c.mac));sc.bx.push({ip:r.ip,mac:c.mac,n:c.name+(c.dom?'.'+c.dom:''),res:!!r.rs});
 Object.assign(c,{ip:r.ip,mask:sc.mask,gw:sc.opt[3]||'',dns:(sc.opt[6]||[]).slice(),sfx:sc.opt[15]||'',srvd:sIP(W.srv)})}

/* ---------- DNS (cours : zones, A, CNAME, MX, PTR, résolution inverse, faire autorité) ---------- */
const fq=x=>low(x).replace(/\.$/,'');
function zoneOf(S,name){let best=null;for(const z of S.dnsd.z){const zn=low(z.n);if(name===zn||name.endsWith('.'+zn))if(!best||zn.length>best.n.length)best=z}return best}
function lookup(W,server,q,depth=0){const S=W.srv;
 if(!server)return{err:'noserver'};if(server!==sIP(S)&&server!=='127.0.0.1')return{err:'timeout'};if(!S.roles.dns)return{err:'timeout'};
 let name=fq(q),rev=false;if(n(name)!=null){rev=true;name=name.split('.').reverse().join('.')+'.in-addr.arpa'}
 const z=zoneOf(S,name);if(!z)return{err:'ext',name};
 const lab=name===low(z.n)?'':name.slice(0,-(z.n.length+1));
 const rr=z.r.filter(x=>low(x.n)===lab);
 if(rev){const p=rr.find(x=>x.t==='PTR');return p?{rev:1,name:fq(p.v),q:fq(q)}:{err:'nx',name:q}}
 const a=rr.filter(x=>x.t==='A');if(a.length)return{name,ips:a.map(x=>x.v)};
 const c=rr.find(x=>x.t==='CNAME');if(c&&depth<5){const t=lookup(W,server,c.v,depth+1);if(t.err)return t;return{...t,alias:[name,...(t.alias||[])]}}
 return{err:'nx',name}}
function srvName(W,server){const r=lookup(W,server,server==='127.0.0.1'?sIP(W.srv):server);return r.rev?r.name:'UnKnown'}

/* ---------- invite de commandes du poste (en anglais, comme le reste des simulateurs) ---------- */
const sfxName=(W,q)=>{const c=W.cli,x=fq(q);if(n(x)!=null||x.includes('.'))return x;const suf=c.dom||c.sfx;return suf?x+'.'+suf:x};
function ipcShort(c){return['','Windows IP Configuration','','Ethernet adapter Ethernet:','',`   Connection-specific DNS Suffix  . : ${c.sfx||''}`,
 c.ip.startsWith('169.254')?`   Autoconfiguration IPv4 Address. . : ${c.ip}`:`   IPv4 Address. . . . . . . . . . . : ${c.ip||'0.0.0.0'}`,`   Subnet Mask . . . . . . . . . . . : ${c.ip?c.mask||'255.255.0.0':'0.0.0.0'}`,`   Default Gateway . . . . . . . . . : ${c.gw||''}`]}
function run(W,line){const c=W.cli,o=[`C:\\Users\\eleve>${line}`];let fr='';const t=line.trim(),[cmd,...a]=t.split(/\s+/),arg=a.join(' '),lc=low(cmd);
 if(!t){}
 else if(lc==='cls'){c.out=[];return}
 else if(lc==='hostname')o.push(c.name);
 else if(lc==='ipconfig'){const sw=low(a[0]||'');
  if(!sw){o.push(...ipcShort(c));fr='ipconfig : adresse, masque et passerelle de la carte réseau.'}
  else if(sw==='/all'){o.push('','Windows IP Configuration','',`   Host Name . . . . . . . . . . . . : ${c.name}`,`   Primary Dns Suffix  . . . . . . . : ${c.dom||''}`,'','Ethernet adapter Ethernet:','',`   Connection-specific DNS Suffix  . : ${c.sfx||''}`,`   Physical Address. . . . . . . . . : ${c.mac}`,'   DHCP Enabled. . . . . . . . . . . : Yes',
   c.ip.startsWith('169.254')?`   Autoconfiguration IPv4 Address. . : ${c.ip}(Preferred)`:`   IPv4 Address. . . . . . . . . . . : ${c.ip||'0.0.0.0'}(Preferred)`,`   Subnet Mask . . . . . . . . . . . : ${c.mask||(c.ip?'255.255.0.0':'0.0.0.0')}`,`   Default Gateway . . . . . . . . . : ${c.gw||''}`,...(c.ip&&!c.ip.startsWith('169.254')?[`   DHCP Server . . . . . . . . . . . : ${c.srvd}`]:[]),`   DNS Servers . . . . . . . . . . . : ${(c.dns||[]).join('\n                                       ')}`);
   fr='/all : tout le détail. Regarde « DHCP Server » (qui t’a donné l’adresse) et « DNS Servers » (à qui tu demandes les noms).'}
  else if(sw==='/release'){const sc=W.srv.dhcp.sc.find(x=>x.bx.some(b=>macN(b.mac)===macN(c.mac)));if(sc)sc.bx=sc.bx.filter(b=>macN(b.mac)!==macN(c.mac));Object.assign(c,{ip:'',mask:'',gw:'',dns:[],sfx:'',srvd:''});o.push(...ipcShort(c));fr='/release : le poste rend son bail au serveur DHCP. Il n’a plus d’adresse.'}
  else if(sw==='/renew'){const r=dhcpFor(W);if(r.ok){applyLease(W,r);o.push(...ipcShort(c));c.ok.renew=1;fr=`Échange DHCP réussi (Discover, Offer, Request, Ack) : le serveur ${sIP(W.srv)} a donné ${r.ip}${r.rs?' (réservation)':''}, avec la passerelle et le DNS de ses options.`}
   else{Object.assign(c,{ip:'169.254.88.14',mask:'255.255.0.0',gw:'',dns:[],sfx:'',srvd:''});o.push('','Windows IP Configuration','','An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.');fr=`Aucun serveur DHCP n’a répondu : le poste prend une adresse APIPA en 169.254. Cause côté serveur : ${r.why}`}}
  else if(sw==='/flushdns'){o.push('','Windows IP Configuration','','Successfully flushed the DNS Resolver Cache.');fr='Le cache DNS du poste est vidé.'}
  else o.push('','Error: unrecognized or incomplete command line.')}
 else if(lc==='nslookup'){if(!arg){o.push('(tape : nslookup nom ou nslookup adresse)')}else{const sv=(c.dns||[])[0],q=sfxName(W,arg);
  if(!sv){o.push('*** Default servers are not available','Server:  UnKnown','Address:  127.0.0.1','',`*** UnKnown can't find ${arg}: No response from server`);fr='Le poste n’a aucun serveur DNS configuré (option 006 du DHCP, ou carte réseau).'}
  else{const r=lookup(W,sv,q);if(r.err==='timeout'){o.push('DNS request timed out.','    timeout was 2 seconds.','Server:  UnKnown',`Address:  ${sv}`,'','DNS request timed out.','    timeout was 2 seconds.','*** Request to UnKnown timed-out');fr=`Le serveur DNS ${sv} ne répond pas : ${sv===sIP(W.srv)?'le rôle Serveur DNS n’est pas installé':'ce n’est pas ton serveur DNS (vérifie l’option 006 ou la carte réseau du poste)'}.`}
   else{const sn=srvName(W,sv);o.push(`Server:  ${sn}`,`Address:  ${sv}`,'');
    if(r.err==='nx'){o.push(`*** ${sn} can't find ${arg}: Non-existent domain`);fr=`Le serveur DNS fait autorité pour la zone mais n’a pas d’enregistrement « ${esc(r.name)} ».`}
    else if(r.err==='ext'){o.push(`*** ${sn} can't find ${arg}: Server failed`);fr='Aucune de tes zones ne contient ce nom. (Le simulateur n’a pas Internet : les noms extérieurs ne sont pas résolus.)'}
    else if(r.rev){o.push(`Name:    ${r.name}`,`Address:  ${arg}`);c.ok['ns:'+fq(arg)]=1;fr='Résolution inverse : l’enregistrement PTR de la zone inversée a donné le nom.'}
    else{o.push(`Name:    ${r.name}`,`${r.ips.length>1?'Addresses':'Address'}:  ${r.ips.join('\n          ')}`,...(r.alias?[`Aliases:  ${r.alias.join('\n          ')}`]:[]));c.ok['ns:'+q]=1;fr=r.alias?'Le nom demandé est un alias (CNAME) : le serveur a suivi l’alias jusqu’à l’enregistrement A.':'Enregistrement A trouvé : le nom est traduit en adresse IP.'}}}}}
 else if(lc==='ping'){if(!arg)o.push('Usage: ping target_name');else{let ip=arg,nm2='';if(n(arg)==null){const sv=(c.dns||[])[0],q=sfxName(W,arg),r=sv?lookup(W,sv,q):{err:1};if(r.err||r.rev){o.push(`Ping request could not find host ${arg}. Please check the name and try again.`);fr='Le nom n’a pas pu être traduit en adresse IP (DNS).';ip=null}else{ip=r.ips[0];nm2=r.name}}
  if(ip){const up=c.ip&&!c.ip.startsWith('169.254')&&net(ip,c.mask)===net(c.ip,c.mask)&&(HOSTS[ip]||ip===sIP(W.srv)||ip===c.ip);
   o.push('',`Pinging ${nm2?nm2+' ['+ip+']':ip} with 32 bytes of data:`);for(let i=0;i<4;i++)o.push(up?`Reply from ${ip}: bytes=32 time<1ms TTL=128`:'Request timed out.');o.push('',`Ping statistics for ${ip}:`,`    Packets: Sent = 4, Received = ${up?4:0}, Lost = ${up?0:4} (${up?0:100}% loss),`);fr=up?'L’hôte répond.':'Pas de réponse : adresse du poste (APIPA ?), réseau différent, ou hôte inexistant.'}}}
 else{o.push(`'${cmd}' is not recognized as an internal or external command,`,'operable program or batch file.');fr='Commandes disponibles ici : ipconfig, ipconfig /all, ipconfig /release, ipconfig /renew, ipconfig /flushdns, nslookup, ping, hostname, cls.'}
 c.out=[...(c.out||[]),...o,''].slice(-300);c.fr=fr}

/* ---------- Active Directory (hors cours) ---------- */
function adNew(dom,pw){return{dom,nb:dom.split('.')[0].toUpperCase().slice(0,15),ous:[],o:[{t:'u',n:'Administrateur',c:'Users',l:'Administrateur'},{t:'u',n:'Invité',c:'Users',l:'Invité',dis:1},{t:'g',n:'Admins du domaine',c:'Users',sc:'Globale',m:['Administrateur']},{t:'g',n:'Utilisateurs du domaine',c:'Users',sc:'Globale',m:['Administrateur']},{t:'g',n:'Ordinateurs du domaine',c:'Users',sc:'Globale',m:[]},{t:'c',n:'SRV-DC1',c:'Domain Controllers'}],pw}}
const CONT=['Builtin','Computers','Domain Controllers','Users'];
function promote(W,dom,pw){const S=W.srv;S.ad=adNew(dom,pw);S.ad.o.find(x=>x.t==='c').n=S.name;S.roles.dns=1;S.dns=['127.0.0.1',''];
 if(!S.dnsd.z.find(z=>low(z.n)===low(dom)))S.dnsd.z.push({n:dom,rev:0,ad:1,r:[{n:'',t:'A',v:sIP(S)},{n:low(S.name),t:'A',v:sIP(S)}]})}

/* AD → comptes et groupes vus par les fenêtres de droits (Sélectionnez des utilisateurs ou des groupes) : mission AGDLP */
function syncAD(W){const A=W.srv.ad;if(!A)return W;for(const k of Object.keys(W.users))if(W.users[k].ad)delete W.users[k];for(const k of Object.keys(W.groups))if(W.groups[k].ad)delete W.groups[k];
 for(const u of A.o.filter(x=>x.t==='u'&&x.l&&!['Administrateur','Invité'].includes(x.n)))W.users[u.l]={fn:u.n,dis:u.dis||0,ad:1};
 for(const g of A.o.filter(x=>x.t==='g'&&!W.groups[x.n]))W.groups[g.n]={d:`Groupe de sécurité du domaine – ${g.sc}`,m:g.m.map(n=>{const u=A.o.find(x=>x.t==='u'&&x.n===n);return u&&u.l?u.l:n}),ad:1};return W}
function solS5(W){W.srv.roles.adds=1;promote(W,'tssr.lan','Azerty123!');W.srv.dhcp.auth=1;const A=W.srv.ad;A.ous.push('Compta');
 A.o.push({t:'u',n:'Julie Martin',c:'Compta',l:'j.martin'},{t:'u',n:'Paul Durand',c:'Users',l:'p.durand'},{t:'g',n:'GG_Compta',c:'Compta',sc:'Globale',m:['Julie Martin']});
 A.o.find(x=>x.n==='Utilisateurs du domaine').m.push('Julie Martin','Paul Durand');W.cli.dom='tssr.lan';return W}

/* ---------- vues ---------- */
const tree=(items,cur)=>`<div class="ws-tree">${items.map(([k,l,ind])=>`<div class="ws-ti${cur===k?' on':''}" style="padding-left:${6+(ind||0)*14}px" data-act="node" data-v="${esc(k)}">${l}<\/div>`).join('')}<\/div>`;
const tab=(head,rows)=>`<table class="ws-tab"><tr>${head.map(h=>`<th>${h}<\/th>`).join('')}<\/tr>${rows.join('')||`<tr><td colspan="${head.length}"><i>Aucun élément.<\/i><\/td><\/tr>`}<\/table>`;
const rowSel=(d,k,cells)=>`<tr class="${d.s===k?'sel':''}" data-act="sel" data-v="${esc(k)}">${cells.map(c=>`<td>${c}<\/td>`).join('')}<\/tr>`;
const ROLEN={dhcp:'Serveur DHCP',dns:'Serveur DNS',adds:'Services AD DS (hors cours)'};
Object.assign(VIEWS,{
 sm(w){const W=Wf(),S=W.srv,d=w.d,node=d.n||'local';const tools=[S.roles.dhcp&&['dhcp','DHCP'],S.roles.dns&&['dns','DNS'],S.ad&&['aduc','Utilisateurs et ordinateurs Active Directory']].filter(Boolean);
  const body=node==='local'?`<table class="ws-tab"><tr><td>Nom de l’ordinateur<\/td><td><span class="ws-a" data-act="ren">${esc(S.name)}<\/span><\/td><\/tr><tr><td>${S.ad?'Domaine':'Groupe de travail'}<\/td><td>${S.ad?esc(S.ad.dom):'WORKGROUP'}<\/td><\/tr><tr><td>Ethernet<\/td><td><span class="ws-a" data-act="ipv4">${S.ipm==='static'?esc(S.ip)+', IPv6 activé':'Adresse IPv4 attribuée par DHCP, IPv6 activé'}<\/span><\/td><\/tr><tr><td>Système d’exploitation<\/td><td>Microsoft Windows Server 2022 Standard<\/td><\/tr><\/table><p class="ws-tip">Clique sur une valeur bleue pour la modifier.<\/p>`
   :`<p><b>Rôles installés :<\/b> ${Object.keys(S.roles).filter(k=>S.roles[k]).map(k=>ROLEN[k]).join(', ')||'aucun'}<\/p>`;
  return{t:'Gestionnaire de serveur',w:620,b:`<div class="ws-acts">${btn('Gérer ▸ Ajouter des rôles et fonctionnalités','roles')} ${tools.map(([k,l])=>btn('Outils ▸ '+l,'tool',` data-v="${k}"`)).join(' ')}<\/div>
  ${S.roles.adds&&!S.ad?`<div class="ws-flash">⚠ Configuration post-déploiement requise pour les Services AD DS. ${btn('Promouvoir ce serveur en contrôleur de domaine','promo')}<\/div>`:''}
  ${S.ad&&S.roles.dhcp&&!S.dhcp.auth?`<div class="ws-flash">⚠ DHCP : le serveur n’est pas autorisé dans Active Directory (console DHCP → clic sur le serveur → Autoriser).<\/div>`:''}
  <div class="ws-split">${tree([['dash','▦ Tableau de bord'],['local','🖥 Serveur local'],['all','🗄 Tous les serveurs']],node)}<div class="ws-main"><div class="ws-path">${node==='local'?'Serveur local › Propriétés':'Tableau de bord'}<\/div>${body}<\/div><\/div>`}},
 ren(){const S=Wf().srv;return{t:'Modifications du nom ou du domaine de l’ordinateur',w:380,dlg:1,b:`<label>Nom de l’ordinateur :<input data-f="n" value="${esc(S.name)}"><\/label><p class="ws-tip">Nom complet : ${esc(S.name)}${S.ad?'.'+esc(S.ad.dom):''}<\/p><div class="ws-acts r">${btn('OK','renok')} ${btn('Annuler','x')}<\/div>`}},
 ipv4(w){const T=w.d.cli?Wf().cli:Wf().srv;const st=T.ipm==='static';return{t:'Propriétés de : Protocole Internet version 4 (TCP/IPv4)',w:400,dlg:1,b:`<label class="ws-c"><input type="radio" name="im" value="dhcp" data-f="im"${st?'':' checked'}> Obtenir une adresse IP automatiquement<\/label><label class="ws-c"><input type="radio" name="im" value="static" data-f="im"${st?' checked':''}> Utiliser l’adresse IP suivante :<\/label>
  <label>Adresse IP :<input data-f="ip" value="${esc(T.ip||'')}"><\/label><label>Masque de sous-réseau :<input data-f="m" value="${esc(T.mask||'')}"><\/label><label>Passerelle par défaut :<input data-f="g" value="${esc(T.gw||'')}"><\/label>
  <p><b>Utiliser l’adresse de serveur DNS suivante :<\/b><\/p><label>Serveur DNS préféré :<input data-f="d1" value="${esc((T.dns||[])[0]||'')}"><\/label><label>Serveur DNS auxiliaire :<input data-f="d2" value="${esc((T.dns||[])[1]||'')}"><\/label><div class="ws-acts r">${btn('OK','ipok')} ${btn('Annuler','x')}<\/div>`}},
 roles(){const S=Wf().srv;return{t:'Assistant Ajout de rôles et de fonctionnalités',w:440,dlg:1,b:`<p>Serveur de destination : <b>${esc(S.name)}<\/b><\/p><p><b>Rôles de serveurs<\/b><\/p>${Object.entries(ROLEN).map(([k,l])=>`<label class="ws-c">${chk(S.roles[k],S.roles[k],'',` data-f="r_${k}"`)} ${l}${S.roles[k]?' (installé)':''}<\/label>`).join('')}
  ${S.ipm!=='static'?'<p class="ws-flash">⚠ Validation : cet ordinateur n’a pas d’adresse IP statique. Un serveur DHCP, DNS ou contrôleur de domaine doit avoir une adresse fixe.<\/p>':''}<div class="ws-acts r">${btn('Installer','rolesok')} ${btn('Annuler','x')}<\/div>`}},
 promo(){return{t:'Assistant Configuration des services de domaine Active Directory',w:440,dlg:1,b:`<p><b>Configuration de déploiement<\/b> <span class="ws-tip">(hors cours)<\/span><\/p><label class="ws-c"><input type="radio" checked disabled> Ajouter une nouvelle forêt<\/label><label>Nom de domaine racine :<input data-f="dom" placeholder="tssr.lan"><\/label>
  <p><b>Options du contrôleur de domaine<\/b> : ☑ Serveur DNS · ☑ Catalogue global<\/p><label>Mot de passe du mode de restauration des services d’annuaire (DSRM) :<input type="password" data-f="p1"><\/label><label>Confirmer le mot de passe :<input type="password" data-f="p2"><\/label><div class="ws-acts r">${btn('Installer','promook')} ${btn('Annuler','x')}<\/div>`}},
 dhcp(w){const W=Wf(),S=W.srv,d=w.d,node=d.n||'v4';const sn=low(S.name)+(S.ad?'.'+S.ad.dom:'');const it=[['srv',`🗄 ${esc(sn)}${S.ad&&!S.dhcp.auth?' 🔻':''}`,0],['v4','📁 IPv4',1]];
  S.dhcp.sc.forEach((c,i)=>{it.push([`s${i}`,`${c.on?'📂':'⛔'} Étendue [${esc(net(c.s,c.mask)!=null?s(net(c.s,c.mask)):'?')}] ${esc(c.n)}`,2]);for(const [k,l] of [['pool','Pool d’adresses'],['baux','Baux d’adresses'],['res','Réservations'],['opt','Options d’étendue']])it.push([`s${i}:${k}`,'📄 '+l,3])});
  const m=/^s(\d+)(?::(\w+))?$/.exec(node),sc=m&&S.dhcp.sc[+m[1]],sub=m&&m[2];let main='',acts='';
  if(node==='srv'){main=`<p>Serveur DHCP ${esc(sn)}.<\/p>${S.ad?`<p>État : <b>${S.dhcp.auth?'autorisé':'non autorisé'}<\/b> dans Active Directory.<\/p>`:'<p>Serveur hors domaine : pas d’autorisation nécessaire.<\/p>'}`;if(S.ad&&!S.dhcp.auth)acts=btn('Autoriser','auth')}
  else if(node==='v4'){main=tab(['Étendue','État'],S.dhcp.sc.map((c,i)=>`<tr><td>[${esc(s(net(c.s,c.mask)||0))}] ${esc(c.n)}<\/td><td>${c.on?'Active':'Inactive'}<\/td><\/tr>`));acts=btn('Nouvelle étendue…','newsc')}
  else if(sc&&!sub){main=`<p>Plage : ${esc(sc.s)} → ${esc(sc.e)} · masque ${esc(sc.mask)} · bail ${sc.lease} jour(s) · <b>${sc.on?'Active':'Inactive'}<\/b><\/p>`;acts=btn(sc.on?'Désactiver':'Activer','scon')+' '+btn('Propriétés (durée du bail)','scprop')+' '+btn('Supprimer l’étendue','scdel')}
  else if(sub==='pool'){main=tab(['Adresse IP de début','Adresse IP de fin','Description'],[`<tr><td>${esc(sc.s)}<\/td><td>${esc(sc.e)}<\/td><td>Plage d’adresses pour la distribution<\/td><\/tr>`,...sc.ex.map((x,j)=>rowSel(d,'x'+j,[esc(x[0]),esc(x[1]),'Adresses exclues de la distribution']))]);acts=btn('Nouvelle plage d’exclusion…','newex')+(d.s&&d.s[0]==='x'?' '+btn('Supprimer','exdel'):'')}
  else if(sub==='baux'){main=tab(['Adresse IP du client','Nom','Adresse MAC','Type'],sc.bx.map(b=>`<tr><td>${esc(b.ip)}<\/td><td>${esc(b.n)}<\/td><td>${esc(b.mac)}<\/td><td>${b.res?'Réservation (active)':'DHCP'}<\/td><\/tr>`))+'<p class="ws-tip">Un bail apparaît quand un poste a reçu une adresse (ipconfig /renew sur CLI-W11).<\/p>'}
  else if(sub==='res'){main=tab(['Nom','Adresse IP','Adresse MAC'],sc.res.map((x,j)=>rowSel(d,'r'+j,[esc(x.n),esc(x.ip),esc(x.mac)])));acts=btn('Nouvelle réservation…','newres')+(d.s&&d.s[0]==='r'?' '+btn('Supprimer','resdel'):'')}
  else if(sub==='opt'){main=tab(['Nom de l’option','Valeur'],[[3,'003 Routeur',sc.opt[3]],[6,'006 Serveurs DNS',(sc.opt[6]||[]).join(', ')],[15,'015 Nom de domaine DNS',sc.opt[15]]].filter(x=>x[2]).map(x=>`<tr><td>${x[1]}<\/td><td>${esc(x[2])}<\/td><\/tr>`));acts=btn('Configurer les options…','opts')}
  return{t:'DHCP',w:640,b:`<div class="ws-split">${tree(it,node)}<div class="ws-main"><div class="ws-acts">${acts}<\/div>${main}<\/div><\/div>`}},
 newsc(){return{t:'Assistant Nouvelle étendue',w:460,dlg:1,b:`<label>Nom :<input data-f="n" value="LAN"><\/label><p><b>Plage d’adresses IP<\/b><\/p><label>Adresse IP de début :<input data-f="s"><\/label><label>Adresse IP de fin :<input data-f="e"><\/label><label>Longueur :<input type="number" data-f="l" value="24" min="8" max="30"><\/label>
  <p><b>Ajout d’exclusions<\/b> (facultatif)<\/p><label>Adresse IP de début :<input data-f="xs"><\/label><label>Adresse IP de fin :<input data-f="xe"><\/label><label>Durée du bail (jours) :<input type="number" data-f="b" value="8" min="0"><\/label>
  <p><b>Options DHCP<\/b><\/p><label>Routeur (passerelle par défaut) :<input data-f="o3"><\/label><label>Domaine parent :<input data-f="o15"><\/label><label>Serveurs DNS (séparés par des virgules) :<input data-f="o6"><\/label>
  <label class="ws-c"><input type="radio" name="act" value="1" data-f="on" checked> Oui, je veux activer cette étendue maintenant<\/label><label class="ws-c"><input type="radio" name="act" value="0" data-f="on"> Non, j’activerai cette étendue ultérieurement<\/label><div class="ws-acts r">${btn('Terminer','newscok')} ${btn('Annuler','x')}<\/div>`}},
 newex(){return{t:'Ajouter une exclusion',w:340,dlg:1,b:`<label>Adresse IP de début :<input data-f="s"><\/label><label>Adresse IP de fin :<input data-f="e"><\/label><div class="ws-acts r">${btn('Ajouter','newexok')} ${btn('Fermer','x')}<\/div>`}},
 newres(){return{t:'Nouvelle réservation',w:360,dlg:1,b:`<label>Nom de réservation :<input data-f="n"><\/label><label>Adresse IP :<input data-f="ip"><\/label><label>Adresse MAC :<input data-f="mac" placeholder="08-00-27-…"><\/label><label>Description :<input data-f="ds"><\/label><div class="ws-acts r">${btn('Ajouter','newresok')} ${btn('Fermer','x')}<\/div>`}},
 opts(w){const sc=Wf().srv.dhcp.sc[w.d.i];return{t:'Options d’étendue',w:380,dlg:1,b:`<label>003 Routeur :<input data-f="o3" value="${esc(sc.opt[3]||'')}"><\/label><label>006 Serveurs DNS (virgules) :<input data-f="o6" value="${esc((sc.opt[6]||[]).join(', '))}"><\/label><label>015 Nom de domaine DNS :<input data-f="o15" value="${esc(sc.opt[15]||'')}"><\/label><div class="ws-acts r">${btn('OK','optsok')} ${btn('Annuler','x')}<\/div>`}},
 scprop(w){const sc=Wf().srv.dhcp.sc[w.d.i];return{t:`Propriétés de l’étendue ${sc.n}`,w:340,dlg:1,b:`<label>Durée du bail (jours) :<input type="number" data-f="b" value="${sc.lease}" min="0"><\/label><div class="ws-acts r">${btn('OK','scpropok')} ${btn('Annuler','x')}<\/div>`}},
 dns(w){const W=Wf(),S=W.srv,d=w.d,node=d.n||'fwd';const it=[['srv',`🗄 ${esc(S.name)}`,0],['fwd','📁 Zones de recherche directes',1],...S.dnsd.z.filter(z=>!z.rev).map(z=>['z:'+z.n,'📂 '+esc(z.n),2]),['rev','📁 Zones de recherche inversée',1],...S.dnsd.z.filter(z=>z.rev).map(z=>['z:'+z.n,'📂 '+esc(z.n),2])];
  const z=node.startsWith('z:')&&S.dnsd.z.find(x=>x.n===node.slice(2));let main='',acts='';
  if(node==='srv'){main=`<p>Redirecteurs : ${S.dnsd.fwd.map(esc).join(', ')||'aucun (indications de racine utilisées)'}<\/p>`;acts=btn('Propriétés ▸ Redirecteurs…','fwdd')}
  else if(node==='fwd'||node==='rev'){main=tab(['Nom','Type'],S.dnsd.z.filter(x=>!!x.rev===(node==='rev')).map(x=>`<tr><td>${esc(x.n)}<\/td><td>${x.ad?'Intégrée à Active Directory principale':'Principale standard'}<\/td><\/tr>`));acts=btn('Nouvelle zone…','newz',` data-v="${node}"`)}
  else if(z){main=tab(['Nom','Type','Données'],[`<tr><td>(identique au dossier parent)<\/td><td>Source de nom (SOA)<\/td><td>[1], ${esc(low(S.name))}.${esc(S.ad?S.ad.dom:'')}<\/td><\/tr>`,`<tr><td>(identique au dossier parent)<\/td><td>Serveur de noms (NS)<\/td><td>${esc(low(S.name))}.<\/td><\/tr>`,...z.r.map((r,j)=>rowSel(d,'r'+j,[esc(r.n||'(identique au dossier parent)'),{A:'Hôte (A)',CNAME:'Alias (CNAME)',MX:'Serveur de messagerie (MX)',PTR:'Pointeur (PTR)'}[r.t],esc((r.t==='MX'?`[${r.p||10}] `:'')+r.v)]))]);
   acts=(z.rev?btn('Nouveau pointeur (PTR)…','rec',' data-v="PTR"'):btn('Nouvel hôte (A ou AAAA)…','rec',' data-v="A"')+' '+btn('Nouvel alias (CNAME)…','rec',' data-v="CNAME"')+' '+btn('Nouveau serveur de messagerie (MX)…','rec',' data-v="MX"'))+(d.s?' '+btn('Supprimer l’enregistrement','recdel'):'')+' '+btn('Supprimer la zone','zdel')}
  return{t:'Gestionnaire DNS',w:640,b:`<div class="ws-split">${tree(it,node)}<div class="ws-main"><div class="ws-acts">${acts}<\/div>${main}<\/div><\/div>`}},
 newz(w){const rev=w.d.v==='rev',ad=!!Wf().srv.ad;return{t:'Assistant Nouvelle zone',w:420,dlg:1,b:`<p>Type de zone : <label class="ws-c"><input type="radio" checked disabled> Zone principale<\/label><\/p>${ad?`<label class="ws-c">${chk(1,0,'',' data-f="ad"')} Enregistrer la zone dans Active Directory<\/label>`:''}
  ${rev?`<p>Zone de recherche inversée IPv4.<\/p><label>ID réseau (premiers octets de l’adresse) :<input data-f="id" placeholder="192.168.10"><\/label>`:`<label>Nom de la zone :<input data-f="n" placeholder="tssr.lan"><\/label>`}<div class="ws-acts r">${btn('Terminer','newzok')} ${btn('Annuler','x')}<\/div>`}},
 rec(w){const t=w.d.t,z=w.d.z;const F={A:`<label>Nom (utilise le domaine parent si ce champ est vide) :<input data-f="n"><\/label><p class="ws-tip">Nom de domaine pleinement qualifié : …${esc(z)}<\/p><label>Adresse IP :<input data-f="v"><\/label><label class="ws-c">${chk(0,0,'',' data-f="ptr"')} Créer un pointeur d’enregistrement PTR associé<\/label>`,
  CNAME:`<label>Nom de l’alias :<input data-f="n"><\/label><label>Nom de domaine pleinement qualifié (FQDN) pour l’hôte de destination :<input data-f="v" placeholder="srv-lnx.${esc(z)}"><\/label>`,
  MX:`<label>Hôte ou domaine enfant (vide = domaine parent) :<input data-f="n"><\/label><label>FQDN du serveur de messagerie :<input data-f="v"><\/label><label>Priorité du serveur de messagerie :<input type="number" data-f="p" value="10"><\/label>`,
  PTR:`<label>Adresse IP de l’hôte (dernier octet) :<input data-f="n" placeholder="20"><\/label><p class="ws-tip">Zone : ${esc(z)}<\/p><label>Nom de l’hôte (FQDN) :<input data-f="v" placeholder="srv-lnx.tssr.lan"><\/label>`}[t];
  return{t:{A:'Nouvel hôte',CNAME:'Nouvel enregistrement de ressource : Alias (CNAME)',MX:'Nouvel enregistrement de ressource : Serveur de messagerie (MX)',PTR:'Nouvel enregistrement de ressource : Pointeur (PTR)'}[t],w:420,dlg:1,b:F+`<div class="ws-acts r">${btn(t==='A'?'Ajouter un hôte':'OK','recok')} ${btn('Fermer','x')}<\/div>`}},
 fwdd(){const f=Wf().srv.dnsd.fwd;return{t:'Propriétés du serveur DNS : Redirecteurs',w:380,dlg:1,b:`<p>Les redirecteurs sont des serveurs DNS à qui ce serveur transmet les requêtes qu’il ne peut pas résoudre (noms extérieurs).<\/p><div class="ws-list">${f.map((x,i)=>`<div>${esc(x)} ${btn('✕','fwdrm',` data-v="${i}"`)}<\/div>`).join('')}<\/div><label>Adresse IP :<input data-f="ip"><\/label><div class="ws-acts r">${btn('Ajouter','fwdadd')} ${btn('OK','x')}<\/div>`}},
 aduc(w){const A=Wf().srv.ad;if(!A)return null;const d=w.d,node=d.n==null?'Users':d.n;const it=[['',`🌐 ${esc(A.dom)}`,0],...CONT.map(c=>[c,'📁 '+c,1]),...A.ous.slice().sort().map(o=>[o,'🗂 '+esc(o.split('/').pop()),o.split('/').length])];
  const objs=A.o.filter(x=>x.c===node);const sub=A.ous.filter(o=>o.split('/').slice(0,-1).join('/')===node&&o!==node);
  const ic={u:'👤',g:'👥',c:'🖥'},ty={u:'Utilisateur',g:x=>`Groupe de sécurité - ${x.sc}`,c:'Ordinateur'};
  const rows=[...sub.map(o=>`<tr><td>🗂 ${esc(o.split('/').pop())}<\/td><td>Unité d’organisation<\/td><td><\/td><\/tr>`),...objs.map(x=>rowSel(d,x.n,[`${ic[x.t]} ${esc(x.n)}${x.dis?' ⛔':''}`,typeof ty[x.t]==='function'?ty[x.t](x):ty[x.t],esc(x.l||'')]))];
  const canNew=node!=='Builtin'&&node!=='Domain Controllers',canOU=node===''||A.ous.includes(node);const so=d.s&&A.o.find(x=>x.n===d.s&&x.c===node);
  return{t:'Utilisateurs et ordinateurs Active Directory',w:640,b:`<div class="ws-acts">${canNew?btn('Nouveau ▸ Utilisateur','adu')+' '+btn('Nouveau ▸ Groupe','adg'):''} ${canOU?btn('Nouveau ▸ Unité d’organisation','ado'):''} ${so&&so.t==='g'?btn('Propriétés (membres)','adgp'):''} ${so&&so.t!=='c'&&!['Administrateur','Invité','Admins du domaine','Utilisateurs du domaine','Ordinateurs du domaine'].includes(so.n)?btn('Supprimer','addel'):''}<\/div>
  <div class="ws-split">${tree(it,node)}<div class="ws-main"><div class="ws-path">${esc(A.dom)}${node?' / '+esc(node):''}<\/div>${tab(['Nom','Type','Nom d’ouverture de session'],rows)}<p class="ws-tip">Hors cours (vérifié sur Microsoft Learn).<\/p><\/div><\/div>`}},
 adu(w){return{t:`Nouvel objet - Utilisateur (dans ${w.d.c||'le domaine'})`,w:400,dlg:1,b:`<label>Prénom :<input data-f="pn"><\/label><label>Nom :<input data-f="nm"><\/label><label>Nom d’ouverture de session de l’utilisateur :<input data-f="l" placeholder="j.martin"><\/label><label>Mot de passe :<input type="password" data-f="p1"><\/label><label>Confirmer le mot de passe :<input type="password" data-f="p2"><\/label><label class="ws-c">${chk(1,0,'',' data-f="chg"')} L’utilisateur doit changer le mot de passe à la prochaine ouverture de session<\/label><label class="ws-c">${chk(0,0,'',' data-f="dis"')} Le compte est désactivé<\/label><div class="ws-acts r">${btn('Terminer','aduok')} ${btn('Annuler','x')}<\/div>`}},
 adg(w){return{t:`Nouvel objet - Groupe (dans ${w.d.c||'le domaine'})`,w:380,dlg:1,b:`<label>Nom du groupe :<input data-f="n"><\/label><p>Étendue du groupe :<\/p>${['Domaine local','Globale','Universelle'].map((x,i)=>`<label class="ws-c"><input type="radio" name="sc" value="${x}" data-f="sc"${i===1?' checked':''}> ${x}<\/label>`).join('')}<p>Type de groupe :<\/p><label class="ws-c"><input type="radio" name="ty" value="sec" data-f="ty" checked> Sécurité<\/label><label class="ws-c"><input type="radio" name="ty" value="dist" data-f="ty"> Distribution<\/label><div class="ws-acts r">${btn('OK','adgok')} ${btn('Annuler','x')}<\/div>`}},
 ado(w){return{t:`Nouvel objet - Unité d’organisation (dans ${w.d.c||'le domaine'})`,w:380,dlg:1,b:`<label>Nom :<input data-f="n"><\/label><label class="ws-c">${chk(1,0,'',' data-f="pr"')} Protéger le conteneur contre une suppression accidentelle<\/label><div class="ws-acts r">${btn('OK','adook')} ${btn('Annuler','x')}<\/div>`}},
 adgp(w){const A=Wf().srv.ad,g=A&&A.o.find(x=>x.t==='g'&&x.n===w.d.g);if(!g)return null;return{t:`Propriétés de : ${g.n}`,w:400,dlg:1,b:`<p>Membres :<\/p><div class="ws-list">${g.m.map(x=>`<div class="${w.d.s===x?'sel':''}" data-act="sel" data-v="${esc(x)}">👤 ${esc(x)}<\/div>`).join('')}<\/div><label>Entrez le nom ou le nom d’ouverture de session :<input data-f="n"><\/label><div class="ws-acts">${btn('Ajouter','adgadd',' data-enter')} ${btn('Supprimer','adgrm')}<\/div><div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 cmd(){const c=Wf().cli;return{t:`Invite de commandes — ${c.name}`,w:600,b:`<pre class="ws-term">${esc((c.out||[]).join('\n'))}C:\\Users\\eleve&gt;<\/pre><div class="ws-acts"><input data-f="c" class="ws-cmd" placeholder="ex. ipconfig /renew" autocomplete="off" spellcheck="false"> ${btn('Entrée','cmdrun',' data-enter')}<\/div>${c.fr?`<p class="ws-fr">🇫🇷 ${esc(c.fr)}<\/p>`:''}<p class="ws-tip">ipconfig · ipconfig /all · ipconfig /release · ipconfig /renew · nslookup nom · ping nom · cls<\/p>`}},
 sys(){const c=Wf().cli;return{t:`Propriétés système — ${c.name}`,w:400,dlg:1,b:`<p>Nom complet de l’ordinateur : <b>${esc(c.name)}${c.dom?'.'+esc(c.dom):''}<\/b><\/p><p>${c.dom?'Domaine : <b>'+esc(c.dom)+'<\/b>':'Groupe de travail : <b>WORKGROUP<\/b>'}<\/p><p>Pour renommer cet ordinateur ou changer son domaine ou son groupe de travail, cliquez sur Modifier.<\/p><div class="ws-acts">${btn('Modifier…','join')} ${btn('Carte réseau (IPv4)…','cliip')}<\/div><div class="ws-acts r">${btn('OK','x')}<\/div>`}},
 join(){const c=Wf().cli;return{t:'Modification du nom ou du domaine de l’ordinateur',w:380,dlg:1,b:`<p>Membre d’un :<\/p><label class="ws-c"><input type="radio" name="m" value="d" data-f="m"${c.dom?' checked':''}> Domaine :<\/label><input data-f="dom" value="${esc(c.dom||'')}" style="width:100%"><label class="ws-c"><input type="radio" name="m" value="w" data-f="m"${c.dom?'':' checked'}> Groupe de travail : WORKGROUP<\/label><div class="ws-acts r">${btn('OK','joinok')} ${btn('Annuler','x')}<\/div>`}},
 cred(w){return{t:'Sécurité Windows',w:360,dlg:1,b:`<p>Modification du nom ou du domaine de l’ordinateur<\/p><p>Entrez le nom et le mot de passe d’un compte autorisé à joindre le domaine.<\/p><label>Nom d’utilisateur :<input data-f="u" value="Administrateur"><\/label><label>Mot de passe :<input type="password" data-f="p"><\/label><div class="ws-acts r">${btn('OK','credok')} ${btn('Annuler','x')}<\/div>`}}});

/* ---------- actions ---------- */
const bad=(t,x)=>{msg(t,x);return true};
const ipOk=x=>n(x)!=null;
const handler=(w,a,el,v,box,d)=>{const W=Wf();if(!W||!W.srv)return false;const S=W.srv,c=W.cli;
 switch(a){
 case 'tool':openW(v);return true;
 case 'ren':openW('ren');return true;
 case 'renok':{const x=val(box,'n').trim();if(!x||x.length>15||!/^[A-Za-z0-9-]+$/.test(x)||/^\d+$/.test(x))return bad('Modifications du nom','Le nom doit faire 15 caractères au plus, avec des lettres, des chiffres et des tirets seulement.');
  if(S.ad)return bad('Modifications du nom','Dans cet exercice, on ne renomme pas un contrôleur de domaine.');S.name=x.toUpperCase();close(w.id);X.flash(`✓ Ordinateur renommé ${S.name} (le serveur a redémarré).`);return true}
 case 'ipv4':openW('ipv4');return true;case 'cliip':openW('ipv4',{cli:1});return true;
 case 'ipok':{const T=d.cli?c:S;const im=val(box,'im');if(im==='dhcp'){if(d.cli){T.ipm='dhcp';close(w.id);X.flash('Le poste est en DHCP : tape ipconfig /renew dans son invite de commandes.');return true}
   Object.assign(T,{ipm:'dhcp',ip:'',mask:'',gw:'',dns:['','']});close(w.id);return true}
  const ip=val(box,'ip').trim(),m=val(box,'m').trim(),g=val(box,'g').trim(),d1=val(box,'d1').trim(),d2=val(box,'d2').trim();
  if(!ipOk(ip))return bad('Erreur TCP/IP',`L’adresse IP « ${esc(ip)} » n’est pas valide.`);if(mlen(m)<1)return bad('Erreur TCP/IP','Le masque de sous-réseau n’est pas valide.');
  if(g&&(!ipOk(g)||net(g,m)!==net(ip,m)))return bad('Erreur TCP/IP','La passerelle par défaut n’est pas sur le même réseau que l’adresse IP.');
  for(const x of [d1,d2])if(x&&!ipOk(x))return bad('Erreur TCP/IP',`L’adresse du serveur DNS « ${esc(x)} » n’est pas valide.`);
  Object.assign(T,{ipm:'static',ip,mask:m,gw:g,dns:[d1,d2].filter(Boolean)});if(!d.cli)T.dns=[d1,d2];close(w.id);return true}
 case 'roles':openW('roles');return true;
 case 'rolesok':{let k=0;for(const r of Object.keys(ROLEN))if(val(box,'r_'+r)&&!S.roles[r]){S.roles[r]=1;k++}close(w.id);X.flash(k?`✓ Installation réussie sur ${S.name}.${S.roles.adds&&!S.ad?' Il reste à promouvoir le serveur en contrôleur de domaine (lien dans le Gestionnaire de serveur).':''}`:'Aucun nouveau rôle choisi.');return true}
 case 'promo':openW('promo');return true;
 case 'promook':{const dom=low(val(box,'dom').trim()),p1=val(box,'p1'),p2=val(box,'p2');
  if(!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dom))return bad('Configuration AD DS','Nom de domaine racine non valide : il faut un nom avec un point, par exemple tssr.lan.');
  if(p1!==p2)return bad('Configuration AD DS','Les mots de passe ne correspondent pas.');if(p1.length<8||!/[A-Z]/.test(p1)||!/[a-z]/.test(p1)||!/[0-9\W]/.test(p1))return bad('Configuration AD DS','Le mot de passe ne répond pas aux exigences de complexité (8 caractères, majuscules, minuscules, chiffres ou symboles).');
  if(S.ipm!=='static')return bad('Configuration AD DS','Vérification de la configuration requise : le serveur doit avoir une adresse IP statique.');
  promote(W,dom,p1);close(w.id);X.flash(`✓ Le serveur est devenu contrôleur du domaine ${dom} (il a redémarré). Le rôle DNS a été ajouté avec la zone ${dom}.`);return true}
 case 'auth':S.dhcp.auth=1;X.flash('✓ Serveur DHCP autorisé dans Active Directory.');return true;
 case 'newsc':openW('newsc');return true;
 case 'newscok':{const st=val(box,'s').trim(),en=val(box,'e').trim(),l=+val(box,'l'),m=lmask(l);
  if(!ipOk(st)||!ipOk(en))return bad('Assistant Nouvelle étendue','L’adresse IP de début ou de fin n’est pas valide.');if(!(l>=8&&l<=30))return bad('Assistant Nouvelle étendue','Longueur de masque non valide.');
  if(n(st)>n(en))return bad('Assistant Nouvelle étendue','L’adresse de début doit être plus petite que l’adresse de fin.');if(net(st,m)!==net(en,m))return bad('Assistant Nouvelle étendue','Les adresses de début et de fin ne sont pas dans le même sous-réseau.');
  const xs=val(box,'xs').trim(),xe=val(box,'xe').trim()||xs,ex=[];if(xs){if(!ipOk(xs)||!ipOk(xe)||n(xs)<n(st)||n(xe)>n(en)||n(xs)>n(xe))return bad('Assistant Nouvelle étendue','La plage d’exclusion doit être dans la plage de l’étendue.');ex.push([xs,xe])}
  const o3=val(box,'o3').trim(),o6=val(box,'o6').split(/[,\s;]+/).filter(Boolean),o15=val(box,'o15').trim();if(o3&&!ipOk(o3))return bad('Assistant Nouvelle étendue','Adresse du routeur non valide.');for(const x of o6)if(!ipOk(x))return bad('Assistant Nouvelle étendue',`Adresse DNS non valide : ${esc(x)}.`);
  if(S.dhcp.sc.some(x=>net(x.s,x.mask)===net(st,m)))return bad('DHCP','Une étendue existe déjà pour ce réseau.');
  S.dhcp.sc.push({n:val(box,'n').trim()||'Étendue',s:st,e:en,mask:m,ex,res:[],lease:+val(box,'b')||8,opt:{3:o3,6:o6,15:o15},on:val(box,'on')==='1'?1:0,bx:[]});close(w.id);X.flash('✓ Étendue créée.');return true}
 case 'scon':{const sc=S.dhcp.sc[+/^s(\d+)/.exec(d.n)[1]];sc.on=sc.on?0:1;return true}
 case 'scdel':S.dhcp.sc.splice(+/^s(\d+)/.exec(d.n)[1],1);d.n='v4';return true;
 case 'scprop':openW('scprop',{i:+/^s(\d+)/.exec(d.n)[1]});return true;
 case 'scpropok':S.dhcp.sc[d.i].lease=+val(box,'b');close(w.id);return true;
 case 'newex':openW('newex',{i:+/^s(\d+)/.exec(d.n)[1]});return true;
 case 'newexok':{const sc=S.dhcp.sc[d.i],a1=val(box,'s').trim(),a2=val(box,'e').trim()||a1;if(!ipOk(a1)||!ipOk(a2)||n(a1)>n(a2)||n(a1)<n(sc.s)||n(a2)>n(sc.e))return bad('Ajouter une exclusion','La plage d’exclusion doit être dans la plage de l’étendue.');sc.ex.push([a1,a2]);box.querySelectorAll('input').forEach(i=>i.value='');X.flash(`✓ Exclusion ${a1} → ${a2} ajoutée.`);return true}
 case 'exdel':{const sc=S.dhcp.sc[+/^s(\d+)/.exec(d.n)[1]];sc.ex.splice(+d.s.slice(1),1);d.s=null;return true}
 case 'newres':openW('newres',{i:+/^s(\d+)/.exec(d.n)[1]});return true;
 case 'newresok':{const sc=S.dhcp.sc[d.i],nm=val(box,'n').trim(),ip=val(box,'ip').trim(),mac=val(box,'mac').trim();
  if(!nm)return bad('Nouvelle réservation','Entre un nom de réservation.');if(!ipOk(ip)||net(ip,sc.mask)!==net(sc.s,sc.mask))return bad('Nouvelle réservation','L’adresse IP n’est pas dans le sous-réseau de l’étendue.');
  if(macN(mac).length!==12)return bad('Nouvelle réservation','L’adresse MAC doit avoir 12 chiffres hexadécimaux (ex. 08-00-27-4A-1C-3E).');if(sc.res.some(x=>x.ip===ip||macN(x.mac)===macN(mac)))return bad('Nouvelle réservation','Cette adresse IP ou cette adresse MAC est déjà réservée.');
  sc.res.push({n:nm,ip,mac:macN(mac).match(/../g).join('-')});close(w.id);X.flash('✓ Réservation ajoutée. Sur le poste : ipconfig /release puis ipconfig /renew.');return true}
 case 'resdel':{const sc=S.dhcp.sc[+/^s(\d+)/.exec(d.n)[1]];sc.res.splice(+d.s.slice(1),1);d.s=null;return true}
 case 'opts':openW('opts',{i:+/^s(\d+)/.exec(d.n)[1]});return true;
 case 'optsok':{const sc=S.dhcp.sc[d.i],o3=val(box,'o3').trim(),o6=val(box,'o6').split(/[,\s;]+/).filter(Boolean),o15=val(box,'o15').trim();if(o3&&!ipOk(o3))return bad('Options','Adresse du routeur non valide.');for(const x of o6)if(!ipOk(x))return bad('Options',`Adresse DNS non valide : ${esc(x)}.`);
  sc.opt={3:o3,6:o6,15:o15};close(w.id);X.flash('✓ Options enregistrées. Les postes les reçoivent à leur prochain bail (ipconfig /renew).');return true}
 case 'newz':openW('newz',{v});return true;
 case 'newzok':{let zn;if(d.v==='rev'){const id=val(box,'id').trim().split('.').filter(Boolean);if(!id.length||id.length>3||id.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return bad('Assistant Nouvelle zone','ID réseau non valide (ex. 192.168.10).');zn=id.reverse().join('.')+'.in-addr.arpa'}
  else{zn=low(val(box,'n').trim()).replace(/\.$/,'');if(!/^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(zn))return bad('Assistant Nouvelle zone','Nom de zone non valide.')}
  if(S.dnsd.z.some(z=>low(z.n)===zn))return bad('Assistant Nouvelle zone','Cette zone existe déjà.');S.dnsd.z.push({n:zn,rev:d.v==='rev'?1:0,ad:val(box,'ad')?1:0,r:[]});close(w.id);X.flash(`✓ Zone ${zn} créée.`);return true}
 case 'rec':openW('rec',{t:v,z:d.n.slice(2)});return true;
 case 'recok':{const z=S.dnsd.z.find(x=>x.n===d.z);if(!z)return true;const nm=low(val(box,'n').trim()),vv=val(box,'v').trim();
  if(d.t==='A'){if(nm&&!/^[a-z0-9-]+$/.test(nm))return bad('Nouvel hôte','Nom non valide (lettres, chiffres, tirets ; pas de point, la zone est ajoutée toute seule).');if(!ipOk(vv))return bad('Nouvel hôte','Adresse IP non valide.');
   z.r.push({n:nm,t:'A',v:vv});let extra='';if(val(box,'ptr')){const p=vv.split('.'),rz=S.dnsd.z.find(x=>x.rev&&low(x.n)===p.slice(0,3).reverse().join('.')+'.in-addr.arpa');if(rz){rz.r.push({n:p[3],t:'PTR',v:(nm?nm+'.':'')+z.n});extra=' et son PTR'}else return bad('Nouvel hôte','L’enregistrement A a été créé, mais pas le pointeur PTR : la zone de recherche inversée n’existe pas encore. Crée-la d’abord.')}
   box.querySelectorAll('input:not([type=checkbox])').forEach(i=>i.value='');X.flash(`✓ L’enregistrement d’hôte ${nm?nm+'.':''}${z.n}${extra} a été créé.`);return true}
  if(d.t==='CNAME'){if(!/^[a-z0-9-]+$/.test(nm))return bad('Alias (CNAME)','Nom de l’alias non valide.');if(!/^[a-z0-9.-]+$/i.test(vv)||!vv.includes('.'))return bad('Alias (CNAME)','Il faut le nom complet (FQDN) de l’hôte de destination, par exemple srv-lnx.tssr.lan.');if(z.r.some(r=>low(r.n)===nm))return bad('Alias (CNAME)','Un enregistrement porte déjà ce nom.');z.r.push({n:nm,t:'CNAME',v:low(vv).replace(/\.$/,'')})}
  if(d.t==='MX'){if(!vv.includes('.'))return bad('Serveur de messagerie (MX)','Il faut le FQDN du serveur de messagerie.');z.r.push({n:nm,t:'MX',v:low(vv),p:+val(box,'p')||10})}
  if(d.t==='PTR'){if(!/^\d{1,3}$/.test(nm)||+nm>255)return bad('Pointeur (PTR)','Indique le dernier octet de l’adresse (ex. 20).');if(!vv.includes('.'))return bad('Pointeur (PTR)','Il faut le nom complet (FQDN) de l’hôte.');z.r.push({n:nm,t:'PTR',v:low(vv).replace(/\.$/,'')})}
  close(w.id);return true}
 case 'recdel':{const z=S.dnsd.z.find(x=>x.n===d.n.slice(2));z.r.splice(+d.s.slice(1),1);d.s=null;return true}
 case 'zdel':S.dnsd.z=S.dnsd.z.filter(x=>x.n!==d.n.slice(2));d.n='fwd';return true;
 case 'fwdd':openW('fwdd');return true;
 case 'fwdadd':{const ip=val(box,'ip').trim();if(!ipOk(ip))return bad('Redirecteurs','Adresse IP non valide.');S.dnsd.fwd.push(ip);return true}
 case 'fwdrm':S.dnsd.fwd.splice(+v,1);return true;
 case 'adu':openW('adu',{c:d.n==null?'Users':d.n});return true;case 'adg':openW('adg',{c:d.n==null?'Users':d.n});return true;case 'ado':openW('ado',{c:d.n||''});return true;
 case 'aduok':{const A=S.ad,pn=val(box,'pn').trim(),nm=val(box,'nm').trim(),l=val(box,'l').trim(),p1=val(box,'p1'),p2=val(box,'p2'),full=(pn+' '+nm).trim();
  if(!full||!l)return bad('Nouvel objet - Utilisateur','Le nom complet et le nom d’ouverture de session sont obligatoires.');if(A.o.some(x=>low(x.l)===low(l)||(x.c===d.c&&low(x.n)===low(full))))return bad('Active Directory','Ce nom d’ouverture de session (ou ce nom) existe déjà.');
  if(p1!==p2)return bad('Active Directory','Les mots de passe ne correspondent pas.');if(p1.length<7||!/[A-Z]/.test(p1)||!/[0-9\W]/.test(p1))return bad('Active Directory','Le mot de passe ne répond pas aux exigences de complexité du domaine.');
  A.o.push({t:'u',n:full,c:d.c,l,dis:val(box,'dis')?1:0});A.o.find(x=>x.n==='Utilisateurs du domaine').m.push(full);close(w.id);X.flash(`✓ Utilisateur ${full} (${l}) créé dans ${d.c||A.dom}.`);return true}
 case 'adgok':{const A=S.ad,nm=val(box,'n').trim();if(!nm)return bad('Nouvel objet - Groupe','Entre un nom de groupe.');if(A.o.some(x=>low(x.n)===low(nm)))return bad('Active Directory','Un objet porte déjà ce nom.');A.o.push({t:'g',n:nm,c:d.c,sc:val(box,'sc')||'Globale',ty:val(box,'ty'),m:[]});close(w.id);return true}
 case 'adook':{const A=S.ad,nm=val(box,'n').trim();if(!nm||/[\/\\,+"<>;=#]/.test(nm))return bad('Nouvel objet - Unité d’organisation','Nom non valide.');const p=(d.c?d.c+'/':'')+nm;if(A.ous.includes(p)||CONT.includes(p))return bad('Active Directory','Cette unité d’organisation existe déjà.');A.ous.push(p);close(w.id);return true}
 case 'adgp':openW('adgp',{g:d.s});return true;
 case 'adgadd':{const A=S.ad,g=A.o.find(x=>x.t==='g'&&x.n===d.g),q=low(val(box,'n').trim());const o=A.o.find(x=>(x.t==='u'||x.t==='g')&&(low(x.n)===q||low(x.l||'')===q));
  if(!o)return bad('Nom introuvable',`Un objet nommé « ${esc(val(box,'n'))} » est introuvable dans le domaine.`);if(o===g)return bad('Active Directory','Un groupe ne peut pas être membre de lui-même.');if(!g.m.includes(o.n))g.m.push(o.n);return true}
 case 'adgrm':{const g=S.ad.o.find(x=>x.t==='g'&&x.n===d.g);g.m=g.m.filter(x=>x!==d.s);d.s=null;return true}
 case 'addel':{const A=S.ad;A.o=A.o.filter(x=>!(x.n===d.s&&x.c===d.n));for(const g of A.o)if(g.m)g.m=g.m.filter(x=>x!==d.s);d.s=null;return true}
 case 'cmdrun':{const line=val(box,'c');run(W,line);setTimeout(()=>{const i=document.querySelector(`.ws-win[data-w="${w.id}"] [data-f="c"]`);if(i){i.focus();const t=document.querySelector(`.ws-win[data-w="${w.id}"] .ws-term`);if(t)t.scrollTop=t.scrollHeight}},0);return true}
 case 'join':openW('join');return true;
 case 'joinok':{if(val(box,'m')==='w'){if(c.dom){c.dom='';X.flash('Le poste a quitté le domaine (redémarrage).')}close(w.id);return true}
  const dom=low(val(box,'dom').trim());if(!dom)return bad('Modification du nom','Entre le nom du domaine.');
  const sv=(c.dns||[])[0],r=sv?lookup(W,sv,dom):{err:1};
  if(!S.ad||low(S.ad.dom)!==dom||r.err)return bad('Modification du nom ou du domaine de l’ordinateur',`Impossible de contacter un contrôleur de domaine Active Directory (AD DC) pour le domaine « ${esc(dom)} ».<br><br><i>Pourquoi : ${!S.ad||low(S.ad.dom)!==dom?'ce domaine n’existe pas (vérifie l’orthographe ou la promotion du serveur).':!sv?'le poste n’a pas de serveur DNS.':'le serveur DNS du poste ('+esc(sv)+') ne connaît pas ce domaine : le poste doit utiliser le DNS du contrôleur de domaine.'}<\/i>`);
  close(w.id);openW('cred',{dom});return true}
 case 'credok':{const u=low(val(box,'u').trim()).replace(/^.*\\/,''),p=val(box,'p');if(u!=='administrateur'||p!==S.ad.pw)return bad('Sécurité Windows','Le nom d’utilisateur ou le mot de passe est incorrect. (Ici : Administrateur et le mot de passe choisi à la promotion du serveur.)');
  c.dom=S.ad.dom;if(!S.ad.o.some(x=>x.t==='c'&&x.n===c.name))S.ad.o.push({t:'c',n:c.name,c:'Computers'});close(w.id);msg('Modification du nom ou du domaine de l’ordinateur',`Bienvenue dans le domaine ${esc(c.dom)}.<br><br>Vous devez redémarrer cet ordinateur pour que les modifications prennent effet. (Le poste a redémarré.)`);return true}
 }return false};
EXT_ACTS.push((...x)=>{const r=handler(...x);if(r){const W=Wf();if(W&&W.srv&&W.srv.ad&&W.disks.length)syncAD(W)}return r});


/* ---------- ⌨ Invite de commandes (admin) + icacls (15/12/2026, demande de Dimitri : « les droits avec icacls ») ----------
   Sorties en anglais (comme un Windows en anglais : BUILTIN\Administrators…), explication en français dessous.
   Modèle : ACL de winsim (CT M LE AC L E). Codes icacls : F = CT, M = M, RX = LE, R = L, W = E. (OI)(CI) = s'applique aux fichiers et sous-dossiers ;
   drapeaux gardés dans la ligne (fl) : sans (CI) les sous-dossiers n'en héritent pas, sans (OI) les fichiers n'en héritent pas (calculé par aclFull de winsim ; NP et IO non gérés). */
const ENB={'Administrateurs':'BUILTIN\\Administrators','Utilisateurs':'BUILTIN\\Users','Invités':'BUILTIN\\Guests','Système':'NT AUTHORITY\\SYSTEM','Utilisateurs authentifiés':'NT AUTHORITY\\Authenticated Users','Tout le monde':'Everyone'};
const ENR={administrators:'Administrateurs',users:'Utilisateurs',guests:'Invités',system:'Système','authenticated users':'Utilisateurs authentifiés',everyone:'Tout le monde'};
const host=W=>W.srv?W.srv.name:'PC-MDM';
function who(W,n){const x=W.users[n]||W.groups[n];if(ENB[n])return ENB[n];return(x&&x.ad&&W.srv&&W.srv.ad?W.srv.ad.nb:host(W))+'\\'+n}
function pname(W,raw){let n=raw.replace(/^"|"$/g,'').trim();n=n.replace(/^(builtin|nt authority|autorite nt|[a-z0-9-]+)\\/i,'');const l=low(n);
 if(ENR[l])return ENR[l];for(const k of [...Object.keys(W.users),...Object.keys(W.groups),'Système','Utilisateurs authentifiés','Tout le monde'])if(low(k)===l)return k;return null}
function rc(a){if(a.includes('CT'))return'F';if(a.includes('M'))return'M';const p=[];if(a.includes('LE'))p.push('RX');else if(a.includes('L'))p.push('R');else if(a.includes('AC'))p.push('RX');if(a.includes('E'))p.push('W');return p.join(',')}
function normP(W,raw){let p=raw.replace(/^"|"$/g,'').replace(/\//g,'\\').trim();if(/^[a-z]:$/i.test(p))p+='\\';if(!/^[a-z]:\\$/i.test(p))p=p.replace(/\\+$/,'');p=p[0].toUpperCase()+p.slice(1);return X.fold(W,p)||null}
function aclLines(W,p){const f=W.fs[p],dir=!f.file,L=[];
 for(const x of X.aclFull(W,p)){const fl=dir?(x.fl==null?'(OI)(CI)':x.fl):'',pre=(x.h?'(I)':'')+fl,nmx=who(W,x.w);
  if(x.d&&x.d.length)L.push(`${nmx}:${pre}(DENY)(${rc(x.d)})`);if(x.a&&x.a.length)L.push(`${nmx}:${pre}(${rc(x.a)})`)}return L}
function perm(spec){let fl=[],m;const re=/\((OI|CI|IO|NP|I)\)/gi;while((m=re.exec(spec)))fl.push(m[1].toUpperCase());let r=spec.replace(re,'').replace(/[()]/g,'').toUpperCase();if(!r)return null;
 const K={F:'CT',M:'M',RX:'LE',R:'L',W:'E'};let a=[];for(const t of r.split(',')){const k=K[t.trim()];if(!k)return null;a=X.tick(a,k)}return{a,fl:(fl.includes('OI')?'(OI)':'')+(fl.includes('CI')?'(CI)':''),np:fl.includes('NP')||fl.includes('IO')}}
function icacls(W,args,o){const ok1='Successfully processed 1 files; Failed processing 0 files',ko1='Successfully processed 0 files; Failed processing 1 files';
 if(!args.length){o.push('ICACLS name /save aclfile [/T] [/C] [/L] [/Q]','ICACLS name [/grant[:r] Sid:perm[...]] [/deny Sid:perm [...]] [/remove[:g|:d]] Sid[...]] [/inheritance:e|d|r] [/reset]','','    perm is a permission mask: F (full access), M (modify access), RX (read and execute access), R (read-only access), W (write-only access)','    (OI) object inherit, (CI) container inherit');return'Tape icacls suivi d’un dossier, par exemple : icacls D:\\Compta'}
 const p=normP(W,args[0]);if(!p){o.push(`${args[0]}: The system cannot find the file specified.`,ko1);return'Ce dossier n’existe pas. Vérifie le chemin (ex. D:\\Compta). Tu peux le créer avec mkdir D:\\Compta.'}
 const f=W.fs[p];if(!f.acl){o.push(`${p}: The request is not supported.`,ko1);return'Ce volume est en FAT32 : il n’a pas de droits NTFS, icacls ne peut rien y faire. (Message simplifié dans le simulateur.)'}
 if(args.length===1){const L=aclLines(W,p),pad=' '.repeat(p.length+1);o.push(...(L.length?L.map((l,i)=>(i?pad:p+' ')+l):[p+' ']),'',ok1);
  return(L.length?'Chaque ligne = un compte et ses droits. (I) = hérité du dossier parent ; (OI)(CI) = s’applique aussi aux fichiers et sous-dossiers ; F = Contrôle total, M = Modification, RX = Lecture et exécution, R = Lecture, W = Écriture ; (DENY) = Refuser. BUILTIN\\Administrators = Administrateurs, BUILTIN\\Users = Utilisateurs, NT AUTHORITY\\Authenticated Users = Utilisateurs authentifiés, Everyone = Tout le monde.':'Aucune ligne : plus personne n’a accès à ce dossier (même pas les administrateurs).')}
 let i=1,fr=[];const bad=x=>{o.push(`Invalid parameter "${x}"`);return'Paramètre non reconnu. Formes : /grant nom:(OI)(CI)M, /grant:r, /deny, /remove nom, /inheritance:d|r|e, /reset.'};
 while(i<args.length){const sw=low(args[i]);
  if(sw==='/grant'||sw==='/grant:r'||sw==='/deny'){const sp=args[i+1];if(!sp)return bad(args[i]);const c=sp.lastIndexOf(':');if(c<1)return bad(sp);const nm0=sp.slice(0,c),pm=perm(sp.slice(c+1));
    if(!pm){o.push(`Invalid parameter "${sp}"`);return`Droit « ${sp.slice(c+1)} » non reconnu : F, M, RX, R ou W, par exemple ${nm0}:(OI)(CI)M.`}
    const k=pname(W,nm0);if(!k){o.push(`${nm0.replace(/"/g,'')}: No mapping between account names and security IDs was done.`,ko1);return`Le compte ou groupe « ${esc(nm0.replace(/"/g,''))} » n’existe pas. Vérifie l’orthographe (crée-le d’abord dans Gestion de l’ordinateur).`}
    let e=f.acl.find(x=>x.w===k);if(!e){e={w:k,a:[],d:[]};f.acl.push(e)}
    if(sw==='/deny'){for(const x of pm.a)e.d=X.tick(e.d,x);fr.push(`Refuser ${rc(pm.a)} pour ${k}`)}else{e.a=sw==='/grant:r'?pm.a.slice():[...new Set([...e.a,...pm.a])];fr.push(`${sw==='/grant:r'?'Remplacé par':'Ajouté'} ${rc(e.a)} pour ${k}`)}
    if(!f.file){if(pm.fl==='(OI)(CI)')delete e.fl;else{e.fl=pm.fl;fr.push(pm.fl?`⚠ avec seulement ${pm.fl}, le droit passe ${pm.fl==='(CI)'?'aux sous-dossiers mais pas aux fichiers':'aux fichiers mais pas aux sous-dossiers'} : en général, mets (OI)(CI) sur un dossier`:'⚠ sans (OI)(CI), le droit ne vaut que pour le dossier lui-même, pas pour ce qu’il contient : mets toujours (OI)(CI) sur un dossier')}if(pm.np)fr.push('(NP) et (IO) ne sont pas gérés par le simulateur : ignorés')}
    i+=2;continue}
  if(sw.startsWith('/remove')){const nm0=args[i+1];if(!nm0)return bad(args[i]);const k=pname(W,nm0);if(!k){o.push(`${nm0.replace(/"/g,'')}: No mapping between account names and security IDs was done.`,ko1);return'Compte ou groupe introuvable.'}
    const e=f.acl.find(x=>x.w===k);if(e){if(sw==='/remove:g')e.a=[];else if(sw==='/remove:d')e.d=[];else{e.a=[];e.d=[]}if(!e.a.length&&!e.d.length)f.acl=f.acl.filter(x=>x!==e)}
    fr.push(e?`Lignes explicites de ${k} retirées`:`${k} n’avait pas de ligne explicite (une ligne héritée ne se retire pas : coupe d’abord l’héritage)`);i+=2;continue}
  if(sw==='/inheritance:d'){if(f.inh){for(const x of X.aclFull(W,p).filter(x=>x.h)){let e=f.acl.find(y=>y.w===x.w);if(!e){e={w:x.w,a:[],d:[]};f.acl.push(e)}for(const q of x.a)e.a=X.tick(e.a,q);for(const q of x.d)e.d=X.tick(e.d,q)}}f.inh=0;fr.push('Héritage désactivé : les droits hérités ont été copiés en droits explicites (comme « Convertir »)');i++;continue}
  if(sw==='/inheritance:r'){f.inh=0;fr.push('Héritage désactivé et droits hérités supprimés (comme « Supprimer »)');i++;continue}
  if(sw==='/inheritance:e'){f.inh=1;fr.push('Héritage réactivé');i++;continue}
  if(sw==='/reset'){f.acl=[];f.inh=1;fr.push('Droits remis par défaut : plus de droits explicites, héritage réactivé');i++;continue}
  if(sw==='/t'||sw==='/c'||sw==='/q'){i++;continue}
  return bad(args[i])}
 o.push(`processed file: ${p}`,ok1);return fr.join(' · ')+'. Vérifie avec : icacls '+p}
function arun(W,line){const A=W.acmd=W.acmd||{out:[],fr:''},o=[`C:\\Windows\\system32>${line}`];const t=line.trim(),tok=(t.match(/(?:"[^"]*"|\S)+/g)||[]),cmd=low(tok[0]||''),args=tok.slice(1);let fr='';
 if(!t){}else if(cmd==='cls'){A.out=[];A.fr='';return}
 else if(cmd==='hostname')o.push(host(W));
 else if(cmd==='icacls')fr=icacls(W,args,o);
 else if(cmd==='mkdir'||cmd==='md'){const raw=(args[0]||'').replace(/"/g,'').replace(/\//g,'\\').replace(/\\+$/,''),i=raw.lastIndexOf('\\'),par=X.fold(W,i===2?raw.slice(0,3):raw.slice(0,i)),nm=raw.slice(i+1);
  if(!raw||!par||!nm){o.push('The system cannot find the path specified.');fr='Le dossier parent n’existe pas (ex. mkdir D:\\Compta).'}else{const q=(par.endsWith('\\')?par:par+'\\')+nm;if(X.fold(W,q)){o.push(`A subdirectory or file ${raw} already exists.`);fr='Ce dossier existe déjà.'}else{W.fs[q]={acl:W.fs[par].acl?[]:null,inh:1,file:0};fr=`Dossier ${q} créé : il hérite des droits de ${par}. Regarde-les avec icacls ${q}.`}}}
 else{o.push(`'${tok[0]}' is not recognized as an internal or external command,`,'operable program or batch file.');fr='Ici : icacls, mkdir, hostname, cls.'}
 A.out=[...A.out,...o,''].slice(-300);A.fr=fr}
VIEWS.acmd=()=>{const W=Wany(),A=W.acmd||{out:[],fr:''};return{t:`Administrateur : Invite de commandes — ${host(W)}`,w:620,b:`<pre class="ws-term">${esc(A.out.join('\n'))}C:\\Windows\\system32&gt;<\/pre><div class="ws-acts"><input data-f="c" class="ws-cmd" placeholder="ex. icacls D:\\Compta" autocomplete="off" spellcheck="false"> ${btn('Entrée','acmdrun',' data-enter')}<\/div>${A.fr?`<p class="ws-fr">🇫🇷 ${esc(A.fr)}<\/p>`:''}<p class="ws-tip">icacls D:\\Dossier · /grant nom:(OI)(CI)M · /grant:r · /deny nom:(OI)(CI)W · /remove nom · /inheritance:d · /inheritance:r · /reset · mkdir · cls<\/p>`}};
EXT_ACTS.push((w,a,el,v,box)=>{if(a!=='acmdrun')return false;const W=Wany();arun(W,val(box,'c'));setTimeout(()=>{const i=document.querySelector(`.ws-win[data-w="${w.id}"] [data-f="c"]`);if(i){i.focus();const t=document.querySelector(`.ws-win[data-w="${w.id}"] .ws-term`);if(t)t.scrollTop=t.scrollHeight}},0);return true});

/* ---------- missions ---------- */
const hasZ=(W,z)=>W.srv.dnsd.z.find(x=>low(x.n)===z);
const rec=(W,z,nm,t,v)=>{const Z=hasZ(W,z);return Z&&Z.r.some(r=>low(r.n)===nm&&r.t===t&&(!v||low(r.v).replace(/\.$/,'')===v))};
const scOf=W=>W.srv.dhcp.sc.find(x=>net(x.s,x.mask)===n(LAN));
const B=[['sm','🗄 Gestionnaire de serveur'],['cmd','💻 Invite de commandes (CLI-W11)'],['sys','⚙ Propriétés système (CLI-W11)']];
const T_S1=[
 ['Renomme le serveur <b>SRV-DC1<\/b>',W=>W.srv.name==='SRV-DC1'?R(1):R(0),'Le nom se change dans Gestionnaire de serveur > Serveur local.','Serveur local → clic sur le nom bleu → tape SRV-DC1 → OK.'],
 ['Adresse IP fixe 192.168.10.10/24, passerelle 192.168.10.254',W=>{const S=W.srv;if(S.ipm!=='static')return R(0,'Le serveur est encore en DHCP : un serveur doit avoir une adresse fixe.');if(S.ip!=='192.168.10.10')return R(0,`Adresse ${esc(S.ip)} au lieu de 192.168.10.10.`);if(mlen(S.mask)!==24)return R(0,'Le masque doit être 255.255.255.0 (/24).');if(S.gw!=='192.168.10.254')return R(0,'La passerelle doit être 192.168.10.254.');return R(1)},'Serveur local > Ethernet : Propriétés IPv4.','Clic sur la ligne Ethernet bleue → « Utiliser l’adresse IP suivante » → 192.168.10.10, 255.255.255.0, 192.168.10.254.'],
 ['DNS préféré : le serveur lui-même (127.0.0.1 ou 192.168.10.10)',W=>['127.0.0.1','192.168.10.10'].includes(W.srv.dns[0])?R(1):R(0,W.srv.dns[0]?`DNS préféré : ${esc(W.srv.dns[0])}.`:''),'Le futur serveur DNS doit s’interroger lui-même.','Même fenêtre IPv4 : Serveur DNS préféré = 127.0.0.1.']];
MISS.push(
 {id:'s1',srv:1,t:'S1 · Préparer le serveur',ctx:'Un Windows Server 2022 vient d’être installé (nom automatique, adresse par DHCP). Avant d’installer des rôles, donne-lui un nom et une adresse fixe. Plan : réseau 192.168.10.0/24, serveur .10, routeur .254.',start:()=>W0(),open:['sm'],btns:B,tasks:T_S1,fin:'Un serveur a toujours une adresse fixe : les postes doivent le retrouver à la même adresse (cours DHCP).'},
 {id:'s2',srv:1,t:'S2 · Serveur DHCP',ctx:'Installe le rôle Serveur DHCP et crée l’étendue « LAN » : de 192.168.10.50 à 192.168.10.200 (/24), en excluant .50 à .59 (imprimantes), bail de 8 jours, options : routeur 192.168.10.254, DNS 192.168.10.10, domaine tssr.lan. Puis teste depuis CLI-W11.',
  start:()=>solS1(W0()),open:['sm','cmd'],btns:B,tasks:[
  ['Installe le rôle <b>Serveur DHCP<\/b>',W=>W.srv.roles.dhcp?R(1):R(0),'Les rôles s’ajoutent avec l’assistant du Gestionnaire de serveur.','Gérer ▸ Ajouter des rôles et fonctionnalités → coche Serveur DHCP → Installer.'],
  ['Étendue 192.168.10.50 → 192.168.10.200 /24, exclusion .50 à .59, bail 8 jours',W=>{const sc=scOf(W);if(!sc)return R(0,W.srv.dhcp.sc.length?'L’étendue n’est pas sur le réseau 192.168.10.0/24.':'');if(sc.s!=='192.168.10.50'||sc.e!=='192.168.10.200')return R(0,`Plage ${esc(sc.s)} → ${esc(sc.e)} au lieu de .50 → .200.`);if(mlen(sc.mask)!==24)return R(0,'Longueur 24 attendue.');if(!sc.ex.some(([a,b])=>a==='192.168.10.50'&&b==='192.168.10.59'))return R(0,'Il manque l’exclusion 192.168.10.50 → 192.168.10.59 (Pool d’adresses).');if(sc.lease!==8)return R(0,`Bail de ${sc.lease} jour(s) au lieu de 8.`);return R(1)},'Une étendue = la plage d’adresses que le serveur peut distribuer. Une exclusion = des adresses de la plage qu’il ne donne pas.','Outils ▸ DHCP → IPv4 → Nouvelle étendue… → début .50, fin .200, longueur 24, exclusion .50 → .59, bail 8.'],
  ['Options 003 routeur, 006 DNS, 015 domaine',W=>{const sc=scOf(W);if(!sc)return R(0);const o=sc.opt;if(o[3]!=='192.168.10.254')return R(0,'Option 003 (routeur) : 192.168.10.254.');if(!(o[6]||[]).includes('192.168.10.10'))return R(0,'Option 006 (DNS) : 192.168.10.10.');if(low(o[15])!=='tssr.lan')return R(0,'Option 015 (nom de domaine) : tssr.lan.');return R(1)},'Le DHCP envoie aussi la passerelle et le DNS (cours : « d’autres informations sur le réseau »).','Dans l’assistant, ou dans « Options d’étendue » → Configurer les options.'],
  ['L’étendue est <b>active<\/b>',W=>{const sc=scOf(W);return sc&&sc.on?R(1):R(0,sc?'L’étendue est inactive : clic sur l’étendue → Activer.':'')},'Une étendue inactive ne distribue rien.','Clic sur l’étendue → Activer.'],
  ['Sur CLI-W11 : <code>ipconfig /renew<\/code> donne une adresse de l’étendue (pas une exclue)',W=>{const c=W.cli,x=n(c.ip);if(!c.ok.renew||x==null||c.ip.startsWith('169.254'))return R(0,c.ip.startsWith('169.254')?'Le poste a une adresse APIPA (169.254) : aucun serveur DHCP n’a répondu.':'');if(x<n('192.168.10.60')||x>n('192.168.10.200'))return R(0,`Le poste a ${esc(c.ip)} : hors de la plage distribuable.`);return R(1)},'Le poste demande une adresse avec Discover, Offer, Request, Ack.','Ouvre l’invite de commandes de CLI-W11 → ipconfig /renew, puis ipconfig /all pour voir le serveur DHCP et le DNS reçus.']],
  fin:'Regarde « Baux d’adresses » dans la console DHCP : le bail de CLI-W11 y apparaît, avec son adresse MAC.'},
 {id:'s3',srv:1,t:'S3 · Réservation DHCP',ctx:'Le poste CLI-W11 doit toujours recevoir 192.168.10.150. Trouve son adresse MAC, crée une réservation, puis vérifie depuis le poste.',
  start:()=>lease(solS2(solS1(W0()))),open:['cmd'],btns:[['dhcp','📋 Console DHCP'],...B],tasks:[
  ['Réservation 192.168.10.150 pour la MAC de CLI-W11',W=>{const sc=scOf(W);const r=sc&&sc.res.find(x=>macN(x.mac)===macN(W.cli.mac));if(!r)return R(0,sc&&sc.res.length?'La réservation n’a pas la bonne adresse MAC (regarde ipconfig /all sur le poste).':'');return r.ip==='192.168.10.150'?R(1):R(0,`La réservation donne ${esc(r.ip)} au lieu de 192.168.10.150.`)},'Une réservation = l’association d’une adresse MAC à une adresse IP (cours). La MAC se lit avec ipconfig /all (Physical Address).','Console DHCP → étendue → Réservations → Nouvelle réservation… → nom CLI-W11, IP 192.168.10.150, MAC du poste.'],
  ['Le poste a reçu 192.168.10.150',W=>W.cli.ip==='192.168.10.150'?R(1):R(0,W.cli.ip?`Le poste a encore ${esc(W.cli.ip)} : il garde son bail tant qu’il ne le redemande pas.`:''),'Le poste doit refaire une demande au serveur.','ipconfig /release puis ipconfig /renew.']],
  fin:'Dans « Baux d’adresses », le bail apparaît comme « Réservation (active) ».'},
 {id:'s4',srv:1,t:'S4 · Serveur DNS',ctx:'Installe le rôle Serveur DNS. Crée la zone directe tssr.lan avec srv-dc1 (.10), srv-lnx (.20) et l’alias intranet → srv-lnx ; puis la zone inversée 192.168.10 avec les PTR. Teste avec nslookup depuis CLI-W11 (il reçoit déjà le DNS .10 par DHCP).',
  start:()=>lease(solS2(solS1(W0()))),open:['sm','cmd'],btns:[['dns','🔤 Gestionnaire DNS'],...B],tasks:[
  ['Installe le rôle <b>Serveur DNS<\/b>',W=>W.srv.roles.dns?R(1):R(0),'Même assistant que pour DHCP.','Gérer ▸ Ajouter des rôles et fonctionnalités → Serveur DNS → Installer.'],
  ['Zone de recherche directe <b>tssr.lan<\/b> avec srv-dc1 → .10 et srv-lnx → .20 (A)',W=>{if(!hasZ(W,'tssr.lan'))return R(0);for(const [h,ip] of [['srv-dc1','192.168.10.10'],['srv-lnx','192.168.10.20']])if(!rec(W,'tssr.lan',h,'A',ip))return R(0,`Il manque l’hôte (A) ${h} → ${ip}.`);return R(1)},'Une zone = les noms dont ce serveur fait autorité. L’enregistrement A relie un nom à une adresse IPv4 (cours).','Outils ▸ DNS → Zones de recherche directes → Nouvelle zone… → tssr.lan ; puis clic sur la zone → Nouvel hôte (A).'],
  ['Alias <b>intranet<\/b> → srv-lnx.tssr.lan (CNAME)',W=>rec(W,'tssr.lan','intranet','CNAME','srv-lnx.tssr.lan')?R(1):R(0),'CNAME = un nom qui est l’alias d’un autre nom.','Zone tssr.lan → Nouvel alias (CNAME)… → intranet → srv-lnx.tssr.lan.'],
  ['Zone inversée 192.168.10 avec les PTR de .10 et .20',W=>{const z='10.168.192.in-addr.arpa';if(!hasZ(W,z))return R(0,W.srv.dnsd.z.some(x=>x.rev)?'La zone inversée doit être 10.168.192.in-addr.arpa (ID réseau 192.168.10).':'');for(const [o,h] of [['10','srv-dc1.tssr.lan'],['20','srv-lnx.tssr.lan']])if(!rec(W,z,o,'PTR',h))return R(0,`Il manque le PTR ${o} → ${h}.`);return R(1)},'PTR = associer une adresse IP à un nom (résolution inverse).','Zones de recherche inversée → Nouvelle zone… → ID réseau 192.168.10 ; puis Nouveau pointeur (PTR) pour 10 et 20. Astuce : la case « Créer un pointeur PTR associé » quand tu crées un hôte.'],
  ['Sur CLI-W11 : <code>nslookup intranet.tssr.lan<\/code> et <code>nslookup 192.168.10.20<\/code> réussissent',W=>{const o=W.cli.ok;if(!o['ns:intranet.tssr.lan'])return R(0,o['ns:192.168.10.20']?'Reste nslookup intranet.tssr.lan.':'');if(!o['ns:192.168.10.20'])return R(0,'Reste nslookup 192.168.10.20 (résolution inverse).');return R(1)},'Teste depuis le poste, comme un utilisateur.','Invite de commandes de CLI-W11 → nslookup intranet.tssr.lan puis nslookup 192.168.10.20.']],
  fin:'nslookup montre « Aliases » pour intranet : le serveur a suivi le CNAME jusqu’à l’enregistrement A de srv-lnx.'},
 {id:'s5',srv:1,later:1,t:'S5 · Active Directory (hors cours)',ctx:'Hors cours (vérifié sur Microsoft Learn). Crée le domaine tssr.lan sur SRV-DC1, une unité d’organisation Compta avec l’utilisatrice Julie Martin (j.martin) et le groupe global GG_Compta, puis joins CLI-W11 au domaine.',
  start:()=>lease(solS2(solS1(W0()))),open:['sm'],btns:[['aduc','👥 Utilisateurs et ordinateurs AD'],['dhcp','📋 Console DHCP'],...B],tasks:[
  ['Installe <b>Services AD DS<\/b> et promeus le serveur : nouvelle forêt <b>tssr.lan<\/b>',W=>W.srv.ad&&W.srv.ad.dom==='tssr.lan'?R(1):R(0,W.srv.ad?`Le domaine s’appelle ${esc(W.srv.ad.dom)}.`:W.srv.roles.adds?'Le rôle est installé : il reste à promouvoir le serveur (lien jaune dans le Gestionnaire de serveur).':''),'Un contrôleur de domaine = un serveur qui héberge Active Directory. Il faut d’abord le rôle, puis la promotion.','Gérer ▸ Ajouter des rôles → Services AD DS → Installer ; puis « Promouvoir ce serveur… » → Ajouter une nouvelle forêt → tssr.lan → mot de passe DSRM complexe.'],
  ['Le serveur DHCP est autorisé dans AD',W=>W.srv.ad&&W.srv.dhcp.auth?R(1):R(0,W.srv.ad?'Depuis la promotion, le DHCP doit être autorisé, sinon il ne distribue plus rien.':''),'Dans un domaine, un serveur DHCP non autorisé ne répond pas (protection contre les serveurs DHCP pirates).','Console DHCP → clic sur le nom du serveur → Autoriser.'],
  ['Unité d’organisation <b>Compta<\/b> à la racine du domaine',W=>W.srv.ad&&W.srv.ad.ous.includes('Compta')?R(1):R(0),'Une UO range les objets pour leur appliquer des GPO et déléguer leur gestion.','Utilisateurs et ordinateurs AD → clic sur tssr.lan → Nouveau ▸ Unité d’organisation → Compta.'],
  ['Utilisatrice <b>Julie Martin<\/b> (j.martin) dans Compta',W=>{const A=W.srv.ad;const u=A&&A.o.find(x=>x.t==='u'&&low(x.l)==='j.martin');if(!u)return R(0);return u.c==='Compta'?R(1):R(0,`j.martin est dans ${esc(u.c||'la racine')} au lieu de Compta.`)},'Crée l’utilisateur dans l’UO, pas dans Users.','Clic sur Compta → Nouveau ▸ Utilisateur → Julie / Martin / j.martin → mot de passe complexe.'],
  ['Groupe global <b>GG_Compta<\/b> dans Compta, avec Julie Martin',W=>{const A=W.srv.ad;const g=A&&A.o.find(x=>x.t==='g'&&low(x.n)==='gg_compta');if(!g)return R(0);if(g.sc!=='Globale')return R(0,`Étendue ${esc(g.sc)} : il faut Globale (méthode AGDLP : les comptes vont dans des groupes globaux).`);if(g.c!=='Compta')return R(0,'Le groupe doit être dans l’UO Compta.');return g.m.includes('Julie Martin')?R(1):R(0,'Julie Martin n’est pas membre de GG_Compta.')},'AGDLP : comptes → groupes Globaux → groupes Domaine Local → autorisations.','Compta → Nouveau ▸ Groupe → GG_Compta, Globale, Sécurité ; puis Propriétés (membres) → j.martin → Ajouter.'],
  ['CLI-W11 est membre du domaine tssr.lan',W=>W.cli.dom==='tssr.lan'?R(1):R(0),'Pour trouver le contrôleur de domaine, le poste utilise le DNS : son DNS doit être SRV-DC1.','Propriétés système (CLI-W11) → Modifier… → Domaine : tssr.lan → Administrateur + mot de passe choisi à la promotion. Si « impossible de contacter un contrôleur » : ipconfig /all, regarde DNS Servers.']],
  fin:'Le poste apparaît dans le conteneur Computers. Les droits NTFS se donneront maintenant à GG_Compta (via un groupe domaine local, AGDLP).'},
 {id:'s6',srv:1,t:'S6 · Dépannage : « je n’arrive pas sur l’intranet »',ctx:'Ticket de CLI-W11 : « Je n’arrive pas à ouvrir intranet.tssr.lan ». Diagnostique depuis le poste (ipconfig /all, nslookup), trouve la cause sur le serveur, répare, puis reteste.',
  start:()=>{const W=lease(solS4(solS2(solS1(W0()))));const f=Math.floor(Math.random()*4);const sc=W.srv.dhcp.sc[0];W.cli.ok={};
   if(f===0){sc.on=0;Object.assign(W.cli,{ip:'169.254.88.14',mask:'255.255.0.0',gw:'',dns:[],sfx:''});sc.bx=[]}
   else if(f===1){sc.opt[6]=['192.168.10.1'];lease(W)}
   else if(f===2){W.srv.dnsd.z[0].r=W.srv.dnsd.z[0].r.filter(r=>r.n!=='srv-lnx')}
   else{sc.ex=[['192.168.10.50','192.168.10.200']];sc.bx=[];Object.assign(W.cli,{ip:'169.254.88.14',mask:'255.255.0.0',gw:'',dns:[],sfx:''})}
   return W},open:['cmd'],btns:[['dhcp','📋 Console DHCP'],['dns','🔤 Gestionnaire DNS'],...B],tasks:[
  ['Le poste reçoit une adresse DHCP valide (<code>ipconfig /renew<\/code>)',W=>{const c=W.cli;if(c.ip.startsWith('169.254')||!c.ip)return R(0,'Le poste n’a pas d’adresse valide.');return R(1)},'169.254.x.x = APIPA : aucun serveur DHCP n’a répondu. Regarde l’état de l’étendue et ses exclusions.','Console DHCP : étendue active ? Pool d’adresses : une exclusion couvre-t-elle toute la plage ? Répare puis ipconfig /renew.'],
  ['Le poste utilise le bon DNS (192.168.10.10)',W=>(W.cli.dns||[])[0]==='192.168.10.10'?R(1):R(0,W.cli.dns&&W.cli.dns[0]?`Le poste interroge ${esc(W.cli.dns[0])}.`:''),'Le serveur DNS du poste vient de l’option 006 du DHCP.','Options d’étendue → 006 = 192.168.10.10, puis ipconfig /renew sur le poste.'],
  ['<code>nslookup intranet.tssr.lan<\/code> réussit depuis le poste',W=>{const r=lookup(W,(W.cli.dns||[])[0],'intranet.tssr.lan');if(r.err)return R(0,'Le nom ne se résout toujours pas.');return W.cli.ok['ns:intranet.tssr.lan']?R(1):R(0,'Côté serveur c’est réparé : reteste avec nslookup sur le poste.')},'intranet est un alias de srv-lnx : il faut aussi l’enregistrement A de srv-lnx.','Gestionnaire DNS → tssr.lan : srv-lnx (A) → 192.168.10.20 existe-t-il ?']],
  fin:'Méthode : symptôme → tests sur le poste (ipconfig /all, nslookup) → cause sur le serveur → correction → nouveau test. Écris-le dans ta fiche d’intervention.'});
const X2=X;
function s7start(){const W=solS5(lease(solS2(solS1(W0()))));const b=X2.base();Object.assign(W,{users:{Administrateur:b.users.Administrateur},groups:b.groups,disks:b.disks,fs:b.fs});
 W.groups.Administrateurs.m=['Administrateur'];W.groups.Utilisateurs.m=[];X2.addDisk(W);W.fs['D:\\Compta']={acl:[],inh:1};return syncAD(W)}
const PC='D:\\Compta',adG=(W,n)=>W.srv.ad&&W.srv.ad.o.find(x=>x.t==='g'&&low(x.n)===low(n));
MISS.push({id:'s7',srv:1,later:1,t:'S7 · AGDLP : droits du dossier Compta (hors cours)',ctx:'Le domaine tssr.lan existe (S5 faite). Sur SRV-DC1, le dossier D:\\Compta doit être modifiable par les comptables (groupe GG_Compta) et invisible pour les autres (ex. Paul Durand, p.durand), en local comme par le réseau. Applique la méthode AGDLP : les comptes dans un groupe Global, ce groupe dans un groupe Domaine Local, et les autorisations seulement au groupe Domaine Local. Hors cours (Microsoft Learn), mais les règles NTFS et partage sont celles de ton cours.',
 start:s7start,open:['aduc','ex'],btns:[['aduc','👥 Utilisateurs et ordinateurs AD'],['ex','📁 Explorateur (SRV-DC1)'],['acmd','⌨ Invite de commandes (admin)'],['sm','🗄 Gestionnaire de serveur']],tasks:[
 ['Groupe <b>DL_Compta_M<\/b>, étendue <b>Domaine local<\/b>',W=>{const g=adG(W,'DL_Compta_M');if(!g)return R(0);return g.sc==='Domaine local'?R(1):R(0,`Étendue ${esc(g.sc)} : il faut Domaine local (c’est lui qui reçoit les autorisations).`)},'Le « DL » de AGDLP : un groupe Domaine local par type d’accès (M = Modification).','Utilisateurs et ordinateurs AD → clic sur Compta → Nouveau ▸ Groupe → DL_Compta_M, étendue Domaine local, type Sécurité.'],
 ['<b>GG_Compta<\/b> est membre de DL_Compta_M',W=>{const g=adG(W,'DL_Compta_M');return g&&g.m.includes('GG_Compta')?R(1):R(0,g&&g.m.length?'DL_Compta_M doit contenir le groupe GG_Compta (pas les comptes directement).':'')},'A → G → DL : on met le groupe global dans le groupe domaine local, pas les comptes.','Clic sur DL_Compta_M → Propriétés (membres) → GG_Compta → Ajouter.'],
 ['NTFS de D:\\Compta : DL_Compta_M en <b>Modification<\/b>, et plus aucun accès pour les autres',W=>{const f=W.fs[PC];if(!f)return R(0,'Le dossier D:\\Compta n’existe plus.');const L=f.acl||[];
   if(L.some(a=>['j.martin','GG_Compta'].includes(a.w)))return R(0,'Une ligne donne les droits à j.martin ou GG_Compta directement : en AGDLP, seulement au groupe Domaine local.');
   const a=L.find(x=>x.w==='DL_Compta_M');if(!a||!a.a.includes('M')||a.a.includes('CT'))return R(0,'DL_Compta_M doit avoir Modification (pas Contrôle total).');
   if(!X2.can(W,'j.martin',PC,'ecrire'))return R(0,'j.martin ne peut pas encore écrire : '+X2.why(W,'j.martin',PC,'ecrire')+'.');
   if(X2.can(W,'p.durand',PC,'lire'))return R(0,'p.durand peut encore lire : '+X2.why(W,'p.durand',PC,'lire')+'. Désactive l’héritage puis retire les lignes Utilisateurs.');return R(1)},
  'Le dossier hérite de D:\\ (Utilisateurs authentifiés Modification, Utilisateurs Lecture) : tout le monde y entre. Il faut couper l’héritage.','Explorateur → D: → Compta → Propriétés → Sécurité → Avancé → Désactiver l’héritage → Convertir ; retire Utilisateurs et Utilisateurs authentifiés ; Modifier… → Ajouter DL_Compta_M → coche Modification.'],
 ['Partage <b>Compta<\/b> : Tout le monde retiré, DL_Compta_M en Modifier',W=>{const f=W.fs[PC];if(!f||!f.sh)return R(0);if(f.sh.acl.some(a=>a.w==='Tout le monde'))return R(0,'Tout le monde est encore dans les autorisations du partage.');
   if(!X2.canNet(W,'j.martin',PC,'ecrire'))return R(0,'Par le réseau, j.martin ne peut pas modifier : le partage doit donner Modifier à DL_Compta_M.');if(X2.canNet(W,'p.durand',PC,'lire'))return R(0,'Par le réseau, p.durand entre encore.');return R(1)},'Par le réseau, partage ET NTFS s’appliquent : le plus restrictif gagne (cours).','Propriétés → Partage → Partage avancé → Partager ce dossier → Autorisations → retire Tout le monde → Ajouter DL_Compta_M → Modifier.'],
 ['Nouvelle comptable <b>Lucie Petit<\/b> (l.petit) dans Compta, qui a accès <b>sans toucher aux droits du dossier<\/b>',W=>{const A=W.srv.ad,u=A&&A.o.find(x=>x.t==='u'&&low(x.l)==='l.petit');if(!u)return R(0);if(u.c!=='Compta')return R(0,'l.petit doit être dans l’UO Compta.');
   if(!X2.canNet(W,'l.petit',PC,'ecrire'))return R(0,'l.petit ne peut pas encore modifier par le réseau : ajoute-la au bon groupe (pas au dossier).');if((W.fs[PC].acl||[]).some(a=>a.w==='l.petit'))return R(0,'Tu as ajouté l.petit dans les droits du dossier : il suffisait de l’ajouter à GG_Compta.');return R(1)},'C’est tout l’intérêt d’AGDLP : un nouveau collègue = une adhésion à un groupe.','Compta → Nouveau ▸ Utilisateur → Lucie / Petit / l.petit ; puis GG_Compta → Propriétés (membres) → l.petit → Ajouter.']],
 fin:'Chaîne complète : l.petit → GG_Compta (Global) → DL_Compta_M (Domaine local) → Modification sur D:\\Compta. Les droits du dossier n’ont plus jamais à changer.'});
/* S8 « Journée de technicien » (15/12/2026, demande de Dimitri) : un ticket qui enchaîne serveur, DHCP, DNS, comptes et groupes locaux, NTFS, partage, test depuis le poste.
   Sans Active Directory (pas encore vu en cours) : comptes et groupe locaux du serveur. Valeurs différentes de S1 à S4 pour ne pas refaire de mémoire. */
function s8start(){const W=W0(),b=X2.base();Object.assign(W,{users:b.users,groups:b.groups,disks:b.disks,fs:b.fs});X2.addDisk(W);
 W.users.stagiaire={fn:'Stagiaire',dis:0};W.groups.Utilisateurs.m.push('stagiaire');return W}
const P8='D:\\Compta',fd8=W=>X2.fold(W,P8),G8=W=>W.groups[Object.keys(W.groups).find(k=>low(k)==='g_compta')],U8=W=>Object.keys(W.users).find(k=>low(k)==='compta1');
MISS.push({id:'s8',srv:1,t:'S8 · Journée de technicien (tout enchaîné)',ctx:'Ticket : « Le service Compta arrive lundi. Prépare le serveur : nom SRV-DC1, adresse 192.168.10.10/24, passerelle .254, DNS lui-même. DHCP : étendue « Compta » de 192.168.10.100 à 192.168.10.199, bail 4 jours, options routeur .254, DNS .10, domaine tssr.lan. DNS : zone tssr.lan avec srv-dc1 (.10) et l’alias fichiers → srv-dc1. Crée le compte compta1 et le groupe G_Compta. Dossier D:\\Compta modifiable par G_Compta seulement (stagiaire ne doit rien voir), partagé sous le nom Compta. Vérifie depuis CLI-W11. » Conseil : fais-la en 🎓 mode examen (45 min), comme à l’ECF.',
 start:s8start,open:['sm'],btns:[['sm','🗄 Gestionnaire de serveur'],['cm','🖥 Gestion de l’ordinateur'],['ex','📁 Explorateur'],['acmd','⌨ Invite de commandes (admin, SRV-DC1)'],['cmd','💻 Invite de commandes (CLI-W11)']],tasks:[
 ...T_S1,
 ['DHCP : étendue 192.168.10.100 → .199 /24, bail 4 jours, active',W=>{if(!W.srv.roles.dhcp)return R(0,'Le rôle Serveur DHCP n’est pas installé.');const sc=scOf(W);if(!sc)return R(0);if(sc.s!=='192.168.10.100'||sc.e!=='192.168.10.199')return R(0,`Plage ${esc(sc.s)} → ${esc(sc.e)} au lieu de .100 → .199.`);if(mlen(sc.mask)!==24)return R(0,'Longueur 24 attendue.');if(sc.lease!==4)return R(0,`Bail de ${sc.lease} jour(s) au lieu de 4.`);return sc.on?R(1):R(0,'L’étendue est inactive.')},'Rôle DHCP, puis une étendue = la plage distribuée.','Gérer ▸ Ajouter des rôles → Serveur DHCP ; Outils ▸ DHCP → IPv4 → Nouvelle étendue… → .100, .199, 24, bail 4, active.'],
 ['DHCP : options 003 routeur, 006 DNS, 015 domaine',W=>{const sc=scOf(W);if(!sc)return R(0);const o=sc.opt;if(o[3]!=='192.168.10.254')return R(0,'003 = 192.168.10.254.');if(!(o[6]||[]).includes('192.168.10.10'))return R(0,'006 = 192.168.10.10.');return low(o[15])==='tssr.lan'?R(1):R(0,'015 = tssr.lan.')},'Les options donnent aux postes la passerelle, le DNS et le domaine.','Dans l’assistant, ou Options d’étendue → Configurer les options.'],
 ['DNS : zone tssr.lan, srv-dc1 → .10 (A) et alias <b>fichiers<\/b> → srv-dc1 (CNAME)',W=>{if(!W.srv.roles.dns)return R(0,'Le rôle Serveur DNS n’est pas installé.');if(!hasZ(W,'tssr.lan'))return R(0,'Il manque la zone de recherche directe tssr.lan.');if(!rec(W,'tssr.lan','srv-dc1','A','192.168.10.10'))return R(0,'Il manque l’hôte (A) srv-dc1 → 192.168.10.10.');return rec(W,'tssr.lan','fichiers','CNAME','srv-dc1.tssr.lan')?R(1):R(0,'Il manque l’alias (CNAME) fichiers → srv-dc1.tssr.lan.')},'A = nom → adresse ; CNAME = un nom qui en désigne un autre.','Rôle Serveur DNS ; Outils ▸ DNS → Nouvelle zone tssr.lan → Nouvel hôte srv-dc1 → Nouvel alias fichiers → srv-dc1.tssr.lan.'],
 ['Compte <b>compta1<\/b> (actif) membre du groupe <b>G_Compta<\/b>',W=>{const u=U8(W),g=G8(W);if(!u)return R(0);if(W.users[u].dis)return R(0,'Le compte compta1 est désactivé.');if(!g)return R(0,'Le groupe G_Compta n’existe pas.');return g.m.includes(u)?R(1):R(0,'compta1 n’est pas membre de G_Compta.')},'Comptes et groupes locaux : Gestion de l’ordinateur.','Gestion de l’ordinateur → Utilisateurs → Nouvel utilisateur compta1 ; Groupes → Nouveau groupe G_Compta → Ajouter compta1.'],
 ['NTFS de D:\\Compta : G_Compta en Modification, stagiaire sans accès',W=>{const p=fd8(W);if(!p)return R(0,'Le dossier D:\\Compta n’existe pas encore.');const u=U8(W);if(!u||!G8(W))return R(0,'Crée d’abord compta1 et G_Compta.');
   const a=(W.fs[p].acl||[]).find(x=>low(x.w)==='g_compta');if(!a||!a.a.includes('M')||a.a.includes('CT'))return R(0,'G_Compta doit avoir Modification (pas Contrôle total).');
   if(!X2.can(W,u,p,'ecrire'))return R(0,'compta1 ne peut pas écrire : '+X2.why(W,u,p,'ecrire')+'.');if(X2.can(W,'stagiaire',p,'lire'))return R(0,'stagiaire peut encore lire : '+X2.why(W,'stagiaire',p,'lire')+'.');return R(1)},
  'Le dossier hérite de D:\\ (Utilisateurs authentifiés, Utilisateurs) : il faut couper l’héritage et retirer ces lignes.','Explorateur → D: → Nouveau dossier Compta → Propriétés → Sécurité → Avancé → Désactiver l’héritage → Convertir ; retire Utilisateurs et Utilisateurs authentifiés ; Modifier… → Ajouter G_Compta → Modification. En ligne de commande (invite admin) : icacls D:\\Compta /inheritance:d, puis /remove Users, /remove "Authenticated Users", puis /grant G_Compta:(OI)(CI)M.'],
 ['Partage <b>Compta<\/b> : Tout le monde retiré, G_Compta en Modifier',W=>{const p=fd8(W),u=U8(W);if(!p||!W.fs[p].sh)return R(0);const sh=W.fs[p].sh;if(low(sh.name)!=='compta')return R(0,`Le partage s’appelle « ${esc(sh.name)} » au lieu de Compta.`);if(sh.acl.some(a=>a.w==='Tout le monde'))return R(0,'Tout le monde est encore dans les autorisations du partage.');
   if(!u||!X2.canNet(W,u,p,'ecrire'))return R(0,'Par le réseau, compta1 ne peut pas modifier : G_Compta doit avoir Modifier sur le partage.');return R(1)},'Par le réseau : partage ET NTFS, le plus restrictif gagne.','Propriétés → Partage → Partage avancé → Partager ce dossier → Autorisations → retire Tout le monde → Ajouter G_Compta → Modifier.'],
 ['Sur CLI-W11 : <code>ipconfig /renew<\/code> donne une adresse .100 à .199, puis <code>nslookup fichiers.tssr.lan<\/code> réussit',W=>{const c=W.cli,x=n(c.ip);if(!c.ok.renew||x==null||c.ip.startsWith('169.254')||x<n('192.168.10.100')||x>n('192.168.10.199'))return R(0,c.ip&&c.ip.startsWith('169.254')?'Le poste a une adresse APIPA (169.254) : aucun serveur DHCP n’a répondu.':'');return c.ok['ns:fichiers.tssr.lan']?R(1):R(0,'Adresse reçue : reste nslookup fichiers.tssr.lan.')},'On termine toujours par un test côté utilisateur.','Invite de commandes de CLI-W11 → ipconfig /renew → ipconfig /all (regarde DHCP Server et DNS Servers) → nslookup fichiers.tssr.lan.']],
 fin:'Tout le ticket est fait. Note dans ta fiche d’intervention : demande, actions (rôles, étendue, zone, comptes, droits, partage), tests réalisés et leurs résultats.'});
window.SRVSIM={arun,icacls,s8start,syncAD,solS5,s7start,dhcpFor,lookup,run,promote,W0,solS1,solS2,solS4,lease};
const st=document.createElement('style');st.textContent=`.ws-term{background:#0c0c0c;color:#ccc;font:12px/1.35 Consolas,monospace;padding:8px;height:260px;overflow:auto;margin:0;white-space:pre-wrap}.ws-cmd{flex:1;min-width:200px;font:13px Consolas,monospace;padding:4px;color:light-dark(#0b5fc4,#0b5fc4);font-weight:700}.ws-fr{border-left:4px solid #0067c0;padding:4px 8px;background:#fff}.ws-a{color:#0067c0;text-decoration:underline;cursor:pointer}`;document.head.appendChild(st);
})();

/* 🔐 Utilisateurs, groupes, droits NTFS, partages et disques — exercices générés (demande de Dimitri du 15/12/2026).
   Règles tirées uniquement des cours « Droits NTFS et partage » (fiche et fiches de révision) et « Le partitionnement ».
   5 types : droit effectif NTFS (cumul, refus, explicite/hérité, aucune ACE), partage + NTFS (réseau / local), copier / déplacer,
   construire les droits d'un dossier (groupes, moindre privilège), disques (MBR / GPT, BIOS / UEFI, FAT32).
   Chaque question : ✓ JUSTE ou ✗ FAUX, la bonne réponse et le raisonnement pas à pas.
   Rendu dans <section id="drt"> par tab('drt') → DROITS_RENDER(). État : localStorage 'tssr-droits' = {ty: type ouvert, s:{type:{ok,n}}}.
   window.DROITS = {gen, eff} pour les tests. */
(function(){
const KEY='tssr-droits';
let ST={};try{ST=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}ST.s=ST.s||{};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ST))}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=a=>a[Math.floor(Math.random()*a.length)],RI=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const USERS=['Julie','Karim','Sophie','Lucas','Emma','Hugo','Inès','Thomas'];
const GRPS=['GRP_Compta','GRP_RH','GRP_Direction','GRP_Commerciaux','GRP_Projets','GRP_Stagiaires'];
const DOSS=['Compta','RH','Projets','Commun','Direction','Ventes'];

/* autorisations NTFS standard et ce qu'elles permettent (cours : 6 autorisations standard ; Contrôle total = Modifier + changer les
   autorisations + prendre possession) */
const ACT={lire:'lire (ouvrir) les fichiers',ecrire:'créer ou modifier des fichiers',suppr:'supprimer des fichiers',perm:'changer les autorisations'};
const LV={'Lecture':['lire'],'Écriture':['ecrire'],'Lecture et exécution':['lire'],'Modification':['lire','ecrire','suppr'],'Contrôle total':['lire','ecrire','suppr','perm']};
/* partage : 3 niveaux (cours) */
const SH={'Lecture':['lire'],'Modification':['lire','ecrire','suppr'],'Contrôle total':['lire','ecrire','suppr','perm']};
const ON='Oui',NO='Non';

/* droit effectif d'un utilisateur pour une action : ordre du cours = le refus l'emporte sur l'autorisation, l'explicite sur l'hérité.
   ACE : {w: compte ou groupe, d: 1 = Refuser, l: niveau, h: 1 = hérité} ; mem = comptes qui représentent l'utilisateur */
function eff(acl,mem,a){const A=acl.filter(e=>mem.includes(e.w)&&LV[e.l].includes(a));
 const f=(d,h)=>A.find(e=>!!e.d===d&&!!e.h===h);
 const r=f(true,false)||f(false,false)||f(true,true)||f(false,true);
 return r?{ok:!r.d,by:r}:{ok:false,by:null}}
const aceTxt=e=>`${e.d?'<b class="dr-no">Refuser<\/b>':'Autoriser'} ${esc(e.l)} pour <b>${esc(e.w)}<\/b>${e.h?' <i>(hérité du dossier parent)<\/i>':' <i>(explicite)<\/i>'}`;

/* ---------- 1. Droit effectif NTFS ---------- */
function gEff(){const u=R(USERS),G=shuf(GRPS),g1=G[0],g2=G[1],other=G[2],mem=[u,g1,g2],d=R(DOSS);
 const mode=R(['cumul','refus','aucune','herit','cumul','refus']);const acl=[];
 const lvA=['Lecture','Lecture et exécution','Modification','Écriture'];
 if(mode==='cumul'){acl.push({w:g1,l:R(['Lecture','Lecture et exécution'])},{w:g2,l:'Écriture'});if(Math.random()<.5)acl.push({w:other,l:'Contrôle total'})}
 else if(mode==='refus'){acl.push({w:g1,l:'Modification'},{w:g2,d:1,l:R(['Écriture','Modification'])});if(Math.random()<.5)acl.push({w:u,l:'Lecture'})}
 else if(mode==='aucune'){acl.push({w:other,l:R(lvA)},{w:G[3],l:'Contrôle total'})}
 else{acl.push({w:g1,d:1,l:'Écriture',h:1},{w:u,l:'Modification'},{w:g2,l:'Lecture',h:1})}
 const acts=['lire','ecrire','suppr'];
 const qs=acts.map(a=>{const r=eff(acl,mem,a);return{q:`Est-ce que ${u} peut ${ACT[a]} dans ${d} ?`,o:[ON,NO],a:r.ok?0:1,
  why:r.by?`Pour « ${ACT[a]} », la ligne qui décide est : ${aceTxt(r.by)}. ${r.by.d?'Un refus l’emporte sur les autorisations.':''}${!r.by.d&&acl.some(e=>e.d&&e.h&&mem.includes(e.w)&&LV[e.l].includes(a))?' Le refus hérité ne compte pas : l’explicite l’emporte sur l’hérité.':''}`
   :`Aucune ligne de l’ACL ne donne ce droit à ${u} ni à ses groupes${acl.some(e=>!mem.includes(e.w))?' (les autres lignes concernent des groupes dont il n’est pas membre)':''}. Sans ACE, Windows refuse l’accès : absence de droit = interdiction.`}});
 return{ty:'eff',t:'Droit effectif NTFS',ctx:`<p><b>${u}<\/b> est membre de <b>${g1}<\/b> et de <b>${g2}<\/b>.<\/p><p>Onglet Sécurité du dossier <b>D:\\${d}<\/b> (ACL) :<\/p><ul class="dr-acl">${shuf(acl).map(e=>`<li>${aceTxt(e)}<\/li>`).join('')}<\/ul>`,qs,
  rule:'Règle du cumul : droits du compte + droits de ses groupes. Exception : un Refuser l’emporte sur tout. L’explicite l’emporte sur l’hérité. Aucune ACE = accès refusé.'}}

/* ---------- 2. Partage + NTFS ---------- */
function gShare(){const u=R(USERS),g=R(GRPS),d=R(DOSS),srv=R(['SRV-FIC','SRV01','SRV-DATA']);
 const nt=R(['Lecture','Modification','Contrôle total','Lecture et exécution']),sh=R(['Lecture','Modification','Contrôle total']);
 const qs=[];
 for(const a of shuf(['lire','ecrire','suppr']).slice(0,2)){const okN=LV[nt].includes(a),okS=SH[sh].includes(a),ok=okN&&okS;
  qs.push({q:`Par le réseau (<code>\\\\${srv}\\${d}<\/code>) : est-ce que ${u} peut ${ACT[a]} ?`,o:[ON,NO],a:ok?0:1,why:`Par le réseau, il faut les DEUX : partage ${sh} → ${okS?'oui':'non'} ; NTFS ${nt} → ${okN?'oui':'non'}. C’est le plus restrictif qui s’applique, donc ${ok?'oui':'non'}.`})}
 const a='ecrire',okN=LV[nt].includes(a);
 qs.push({q:`Connecté directement sur ${srv} (en local), est-ce que ${u} peut ${ACT[a]} dans D:\\${d} ?`,o:[ON,NO],a:okN?0:1,why:`En local, le partage ne compte pas : seules les permissions NTFS s’appliquent. NTFS ${nt} → ${okN?'oui':'non'}.`});
 const lvs=['Lecture','Modification','Contrôle total'],rank=l=>l==='Lecture'||l==='Lecture et exécution'?0:l==='Modification'?1:2,m=Math.min(rank(nt),rank(sh));
 qs.push({q:`Quel droit effectif ${u} a-t-il par le réseau ?`,o:lvs,a:m,why:`Le plus restrictif entre partage (${sh}) et NTFS (${nt}) : <b>${lvs[m]}<\/b>.`});
 return{ty:'share',t:'Partage + NTFS',ctx:`<p><b>${u}<\/b> est membre de <b>${g}<\/b>. Le dossier <b>D:\\${d}<\/b> de ${srv} est partagé.<\/p><ul class="dr-acl"><li>Partage : <b>${g}<\/b> → ${sh}<\/li><li>NTFS : <b>${g}<\/b> → ${nt}<\/li><\/ul>`,qs,
  rule:'Par le réseau : le droit le plus restrictif entre le partage et NTFS. En local : seulement NTFS. Partage : 3 niveaux (Lecture, Modification, Contrôle total).'}}

/* ---------- 3. Copier / déplacer ---------- */
function gMove(){const u=R(USERS),[d1,d2]=shuf(DOSS),f=R(['Rapport.docx','Budget.xlsx','Planning.pdf','Contrat.docx']);
 const [lv1,lv2]=shuf(['Lecture','Modification','Contrôle total']).slice(0,2);
 const op=R([['déplace',`D:\\${d2}`,'même partition NTFS','keep'],['copie',`D:\\${d2}`,'même partition NTFS','dest'],['déplace',`E:\\${d2}`,'autre partition NTFS','dest'],['copie',`E:\\${d2}`,'autre partition NTFS','dest'],['copie','F:\\ (clé USB en FAT32)','partition FAT32','none']]);
 const O=['Il garde ses droits d’origine','Il prend les droits du dossier de destination','Il perd ses droits NTFS (FAT32 n’en a pas)'],k={keep:0,dest:1,none:2}[op[3]];
 const qs=[{q:`Que deviennent les droits NTFS de ${f} ?`,o:O,a:k,why:{keep:'Seul un déplacement dans la même partition NTFS conserve les droits.',dest:'Toute copie, et tout déplacement vers une autre partition NTFS, fait hériter le fichier des droits du dossier de destination.',none:'Vers une partition non NTFS (FAT32), les autorisations NTFS sont supprimées.'}[op[3]]}];
 if(op[3]!=='none'){const lv=op[3]==='keep'?lv1:lv2,ok=LV[lv].includes('ecrire');
  qs.push({q:`Ensuite, est-ce que ${u} peut modifier ${f} ?`,o:[ON,NO],a:ok?0:1,why:`Le fichier a maintenant les droits ${op[3]==='keep'?'d’origine':'de la destination'} : ${u} y a ${lv}, ${ok?'qui permet de modifier':'qui ne permet pas de modifier'}.`})}
 return{ty:'move',t:'Copier / déplacer',ctx:`<p><b>${f}<\/b> est dans <b>D:\\${d1}<\/b> (NTFS), où <b>${u}<\/b> a <b>${lv1}<\/b> (droit explicite sur le fichier, venu de ${d1}).<\/p>${op[3]==='none'?`<p><b>${op[1]}<\/b> : FAT32 n’a pas d’onglet Sécurité.<\/p>`:`<p>Dans <b>${op[1]}<\/b>, ${u} a <b>${lv2}<\/b>.<\/p>`}<p>On ${op[0]} le fichier vers <b>${op[1]}<\/b> (${op[2]}).<\/p>`,qs,
  rule:'Déplacer dans la même partition NTFS : droits conservés. Copier, ou déplacer vers une autre partition NTFS : droits du dossier de destination. Vers FAT32 : droits NTFS supprimés.'}}

/* ---------- 4. Construire les droits d'un dossier (groupes, moindre privilège) ---------- */
function gBuild(){const d=R(['Compta','RH','Ventes','Projets']),[gw,gr,gn]=shuf(GRPS.filter(g=>!g.endsWith(d))).slice(0,3);const own='GRP_'+d;
 const O=['Pas de ligne','Lecture','Modification','Contrôle total','Refuser'];
 const qs=[
  {q:`<b>${own}<\/b> doit créer, modifier et supprimer ses fichiers.`,o:O,a:2,why:'Modification : lire, créer, modifier, supprimer. Pas Contrôle total : ils n’ont pas à changer les autorisations (moindre privilège).'},
  {q:`<b>${gr}<\/b> doit seulement consulter les fichiers.`,o:O,a:1,why:'Lecture : ne donner que ce qui est strictement nécessaire (moindre privilège).'},
  {q:`<b>${gn}<\/b> ne doit pas accéder au dossier.`,o:O,a:0,why:'Pas de ligne : sans ACE, Windows refuse déjà l’accès. On évite les « Refuser » (bonne pratique : peu de refus explicites).'},
  {q:'<b>Administrateurs<\/b>',o:O,a:3,why:'Les administrateurs gardent toujours le contrôle total sur les données (bonne pratique du cours).'},
  {q:'<b>Tout le monde<\/b> (ligne présente par défaut)',o:O,a:0,why:'On retire Tout le monde. Surtout pas « Refuser » : Tout le monde contient aussi les administrateurs, ils seraient bloqués.'},
  {q:'Niveau de <b>partage<\/b> à mettre pour ces groupes',o:['Lecture','Modification','Contrôle total'],a:1,why:'En général : Modification sur le partage, puis les droits fins se règlent en NTFS (c’est le plus restrictif qui s’applique par le réseau).'}];
 return{ty:'build',t:'Construire les droits d’un dossier',ctx:`<p>Tu crées le dossier partagé <b>D:\\${d}<\/b>. Choisis la ligne NTFS de chaque groupe. Les droits se donnent à des <b>groupes<\/b>, jamais à des comptes un par un.<\/p>`,qs,
  rule:'Donner les droits à des groupes, puis gérer leurs membres. Moindre privilège. Peu de refus explicites, jamais Refuser à Tout le monde. Administrateurs en contrôle total.'}}

/* ---------- 5. Disques et partitions ---------- */
function gDisk(){const k=R(['prim','size','fat','gpt','boot','active']);let ctx,qs;
 if(k==='prim'){const n=R([3,4]),ext=n===3&&Math.random()<.5;
  ctx=`<p>Un disque <b>MBR<\/b> a déjà <b>${n}<\/b> partitions${ext?' : 2 primaires et 1 étendue':' primaires'}. Tu veux une partition de plus.<\/p>`;
  const O=['Créer une partition primaire de plus','Créer un lecteur logique dans la partition étendue','Impossible sans changer de schéma de partition (ou supprimer une partition)'];
  const a=n===4?2:ext?1:0;
  qs=[{q:'Que peux-tu faire ?',o:O,a,why:a===2?'MBR : 4 primaires maximum (ou 3 primaires + 1 étendue). Avec 4 primaires, plus de place : il faut supprimer une partition ou passer en GPT.':a===1?'Une partition étendue contient des lecteurs logiques, en nombre non limité.':'Avec 3 partitions primaires, il reste une place : 4 primaires au maximum en MBR.'}]}
 else if(k==='size'){const to=R([1,2,3,4,6]),fw=R(['BIOS traditionnel','UEFI']);
  ctx=`<p>Un PC avec un <b>${fw}<\/b> reçoit un disque système neuf de <b>${to} To<\/b>.<\/p>`;
  const big=to>2.2,uefi=fw==='UEFI';
  qs=[{q:'Quel schéma de partition choisir ?',o:['MBR','GPT'],a:uefi?1:0,why:uefi?'Un système UEFI ne démarre que sur un disque GPT.':'Un BIOS traditionnel ne démarre pas sur un disque GPT (GPT = standard UEFI) : MBR.'},
   {q:`Tout l’espace (${to} To) sera-t-il utilisable ?`,o:[ON,NO],a:(uefi||!big)?0:1,why:uefi?'GPT gère plus de 2 To.':big?'MBR gère des disques jusqu’à 2,2 To : le reste est perdu. Le GPT lèverait la limite, mais un BIOS ne démarre pas dessus.':'Le disque fait moins de 2,2 To : le MBR suffit.'}]}
 else if(k==='fat'){const go=R([2,3,5,6,8]),fs=R(['FAT32','NTFS']);
  ctx=`<p>Tu copies une image ISO de <b>${go} Go<\/b> sur une clé USB formatée en <b>${fs}<\/b>.<\/p>`;
  const ok=fs==='NTFS'||go<4;
  qs=[{q:'La copie réussit-elle ?',o:[ON,NO],a:ok?0:1,why:fs==='NTFS'?'NTFS n’a pas la limite de 4 Go par fichier.':go<4?'Le fichier fait moins de 4 Go : FAT32 l’accepte.':'FAT32 limite la taille d’un fichier à 4 Go : il faut formater autrement (NTFS par exemple).'}]}
 else if(k==='gpt'){const n=R([5,8,12,20,130]);
  ctx=`<p>Sur un disque de données <b>GPT<\/b> sous Windows, tu veux <b>${n}<\/b> partitions.<\/p>`;
  qs=[{q:'Est-ce possible ?',o:[ON,NO],a:n<=128?0:1,why:`GPT sous Windows : jusqu’à 128 partitions. ${n<=128?'':'130 dépasse la limite.'}`},
   {q:'Quel avantage de sécurité le GPT a-t-il sur le MBR ?',o:['Sa table est répliquée et protégée par un contrôle CRC','Il chiffre le disque','Il empêche les virus de démarrer'],a:0,why:'Avec le MBR, si la table de partitions est corrompue, rien ne peut être fait.'}]}
 else if(k==='boot'){ctx=`<p>Ton disque contient <b>C:<\/b> (Windows) et <b>D:<\/b> (données) sur le même disque physique. Le disque tombe en panne.<\/p>`;
  qs=[{q:'Que deviennent C: et D: ?',o:['Toutes les deux sont perdues','Seule C: est perdue','Seule D: est perdue'],a:0,why:'Une panne de disque fait perdre toutes ses partitions. Mieux : système et données sur des disques physiques distincts.'},
   {q:'Pourquoi sépare-t-on quand même système et données ?',o:['Les logiciels se réinstallent, les données perdues le sont à jamais','Pour aller plus vite','Parce que Windows l’exige'],a:0,why:'On peut réinstaller Windows sans toucher à D:.'}]}
 else{ctx='<p>Un disque MBR contient trois partitions primaires avec chacune un système d’exploitation.<\/p>';
  qs=[{q:'Combien de partitions actives peut-il y avoir ?',o:['1','2','3'],a:0,why:'Un disque ne peut contenir qu’une seule partition active : celle du système chargé par défaut au démarrage.'},
   {q:'Combien d’octets fait le MBR ?',o:['512 octets','4 Ko','1 Mo'],a:0,why:'Le MBR est le premier secteur du disque (512 octets) : table des partitions + routine d’amorçage.'}]}
 return{ty:'disk',t:'Disques et partitions',ctx,qs,rule:'MBR : 4 primaires (ou 3 + 1 étendue avec des lecteurs logiques), 2,2 To max, BIOS. GPT : 128 partitions sous Windows, plus de 2 To, CRC, UEFI. FAT32 : 4 Go max par fichier.'}}


/* ---------- 6. Ton TP MDM-GA (demande du 15/12/2026 : « prends exemple sur le TP MDM-GA ») ----------
   Poste du TP : comptes technicien (Administrateurs), professeur (Utilisateurs + GRP_Professeurs), eleve (Utilisateurs + GRP_Eleves) ;
   disque 0 = C: (système), disque 1 = D: data + E: sauvegarde ; matrice des droits NTFS de l'annexe B du livrable. */
const MX={'D:\\Commun':{P:'Modification',E:'Lecture'},'D:\\Professeurs':{P:'Modification',E:null},'D:\\Eleves':{P:'Modification',E:'Modification'},'E:\\ (sauvegarde)':{P:null,E:null}};
const MXC=`<table class="dr-mx"><tr><th>Dossier<\/th><th>Administrateurs<\/th><th>GRP_Professeurs<\/th><th>GRP_Eleves<\/th><\/tr>${Object.entries(MX).map(([d,r])=>`<tr><td><b>${esc(d)}<\/b><\/td><td>Contrôle total<\/td><td>${r.P||'—'}<\/td><td>${r.E||'—'}<\/td><\/tr>`).join('')}<\/table><p class="muted">— = pas de ligne (aucun accès).<\/p>`;
const MDMQ=[
 ()=>{const who=R(['professeur','eleve']),k=who==='professeur'?'P':'E',d=R(Object.keys(MX)),a=R(['lire','ecrire','suppr']),lv=MX[d][k],ok=!!lv&&LV[lv].includes(a);
  return{q:`Le compte <b>${who}<\/b> peut-il ${ACT[a]} dans <b>${esc(d)}<\/b> ?`,o:[ON,NO],a:ok?0:1,why:lv?`${who} est membre de GRP_${who==='eleve'?'Eleves':'Professeurs'}, qui a <b>${lv}<\/b> sur ${esc(d)} : ${ok?'ce droit le permet':'ce droit ne le permet pas'}.`:`GRP_${who==='eleve'?'Eleves':'Professeurs'} n’a aucune ligne sur ${esc(d)} : sans ACE, Windows refuse l’accès.`}},
 ()=>({q:'Pour que <b>eleve<\/b> n’ait « aucun accès » à D:\\Professeurs, que mets-tu pour GRP_Eleves ?',o:['Pas de ligne','Refuser Contrôle total','Refuser Lecture'],a:0,why:'Sans ligne, l’accès est déjà refusé. On évite les Refuser (bonne pratique : peu de refus explicites).'}),
 ()=>({q:'Le lecteur E: est masqué dans l’Explorateur. eleve tape <code>E:\\<\/code> dans la barre d’adresse. Que se passe-t-il ?',o:['« Accès refusé » grâce aux droits NTFS','Rien : le masquage suffit à protéger E:','Il voit les sauvegardes, car le masquage ne protège pas et les droits non plus'],a:0,why:'Masquer n’est pas protéger : le masquage évite seulement la curiosité. C’est NTFS (héritage supprimé, seuls Administrateurs et Système) qui refuse l’accès.'}),
 ()=>({q:'Sur E:, tu as supprimé l’héritage et retiré Utilisateurs et Utilisateurs authentifiés. Pourquoi professeur n’y a-t-il plus accès ?',o:['Plus aucune ligne ne le concerne : sans ACE, accès refusé','Un Refuser a été ajouté automatiquement','Parce que E: est masqué'],a:0,why:'professeur est membre d’Utilisateurs : en retirant ce groupe, il ne reste que Administrateurs et Système. Aucune ACE pour lui = accès refusé.'}),
 ()=>({q:'Comment vérifier ce que <b>eleve<\/b> peut vraiment faire sur un dossier, sans se connecter avec son compte ?',o:['Sécurité > Avancé > onglet Accès effectif','Propriétés > Général','Gestion des disques'],a:0,why:'L’onglet Accès effectif calcule le droit final d’un compte (ses droits + ceux de ses groupes).'}),
 ()=>({q:'Un nouveau professeur arrive. Comment lui donner les bons droits sur D: ?',o:['L’ajouter au groupe GRP_Professeurs','Ajouter son compte dans l’onglet Sécurité de chaque dossier','Le mettre dans Administrateurs'],a:0,why:'Les droits sont donnés aux groupes, puis on gère les membres : un seul geste, et rien à oublier dans les dossiers.'}),
 ()=>{const c=R([['copie','D:\\Professeurs','D:\\Eleves','dest',true],['déplace','D:\\Professeurs','D:\\Eleves','keep',false],['déplace','D:\\Eleves','E:\\ (sauvegarde)','dest',false],['copie','D:\\Commun','D:\\Eleves','dest',true]]);
  const why=c[3]==='keep'?`Déplacement dans la même partition (D:) : le fichier garde ses droits d’origine (ceux de ${esc(c[1])}), où GRP_Eleves ${MX[c[1]].E?'a '+MX[c[1]].E:'n’a aucune ligne'}.`
   :`${c[0]==='copie'?'Une copie':'Un déplacement vers une autre partition (E: est une autre partition, même si elle est sur le même disque 1)'} : le fichier prend les droits de ${esc(c[2])}, où GRP_Eleves ${MX[c[2]].E?'a '+MX[c[2]].E:'n’a aucune ligne'}.`;
  return{q:`technicien ${c[0]} <b>Planning.odt<\/b> de <b>${esc(c[1])}<\/b> vers <b>${esc(c[2])}<\/b>. Ensuite, eleve peut-il modifier ce fichier ?`,o:[ON,NO],a:c[4]?0:1,why}},
 ()=>({q:'Le <b>disque 1<\/b> tombe en panne. Que perds-tu ?',o:['D: (les données) et E: (les sauvegardes)','Seulement D:','Seulement E:'],a:0,why:'Une panne de disque fait perdre toutes ses partitions. Données et sauvegardes sur le même disque : c’est la limite du TP (règle 3-2-1 : 3 copies, 2 supports, 1 hors du site).'}),
 ()=>({q:'Sur le disque 0, Windows a créé des petites partitions sans lettre (EFI, réservée, récupération). Peut-on les supprimer pour gagner de la place ?',o:['Non : elles sont indispensables au démarrage','Oui, elles ne servent à rien','Oui, si on les formate en FAT32'],a:0,why:'Elles servent au démarrage UEFI et à la récupération. C: reste la seule partition visible du disque système.'}),
 ()=>({q:'Le poste démarre en UEFI. Quel schéma de partition a le disque 0 ?',o:['GPT','MBR'],a:0,why:'Un système UEFI démarre sur un disque GPT (la partition EFI le montre).'}),
 ()=>({q:'Pourquoi le compte <b>Administrateur<\/b> intégré est-il désactivé ?',o:['Son nom est connu de tous, donc attaqué en priorité','Il ne peut pas installer de logiciels','Il n’a pas accès à D:'],a:0,why:'On utilise un compte d’administration au nom personnalisé (technicien) et on désactive Administrateur et Invité.'}),
 ()=>({q:'Verrouillage après 3 essais pendant 120 min. Un élève se trompe 3 fois sur le compte partagé <b>eleve<\/b>. Conséquence ?',o:['Tous les élèves sont bloqués 2 heures','Seul cet élève est bloqué','Rien, le compteur repart à zéro'],a:0,why:'Le compte est partagé : le bloquer bloque tout le monde (déni de service). D’où la recommandation de comptes individuels.'}),
 ()=>({q:'professeur et eleve sont des comptes de quel type ?',o:['Standard','Administrateur','Invité'],a:0,why:'Moindre privilège : seuls les comptes de maintenance sont administrateurs (technicien).'})];
function gMdm(){const qs=shuf(MDMQ).slice(0,4).map(f=>f());
 if(Math.random()<.6)qs.unshift(MDMQ[0]());
 return{ty:'mdm',t:'Ton TP MDM-GA',ctx:`<p>Poste <b>MDM-GA<\/b> (Windows 11 Pro, comptes locaux).<\/p><ul class="dr-acl"><li><b>technicien<\/b> : Administrateurs<\/li><li><b>professeur<\/b> : Utilisateurs + GRP_Professeurs (standard)<\/li><li><b>eleve<\/b> : Utilisateurs + GRP_Eleves (standard, compte partagé)<\/li><li>Disque 0 : C: système · Disque 1 : D: data + E: sauvegarde (masqué)<\/li><\/ul>${MXC}`,qs,
  rule:'Droits aux groupes, moindre privilège, aucun accès = pas de ligne. Masquer n’est pas protéger : c’est NTFS qui protège. Copier ou changer de partition = droits de la destination. Panne d’un disque = toutes ses partitions perdues.'}}
const GEN={eff:gEff,share:gShare,move:gMove,build:gBuild,disk:gDisk,mdm:gMdm};
const TY=[['win','🪟 En vrai : fenêtres Windows','Créer des comptes, des groupes, donner ou retirer des droits, créer des volumes'],['eff','👤 Droit effectif NTFS','Utilisateur, groupes, refus, hérité'],['share','🌐 Partage + NTFS','Réseau ou local'],['move','📦 Copier / déplacer','Que deviennent les droits ?'],['build','🧱 Construire les droits','Groupes et moindre privilège'],['disk','💽 Disques','MBR, GPT, FAT32'],['mdm','🏫 Ton TP MDM-GA','Les comptes, groupes et disques de ton poste'],['mix','🎲 Mélange','Un peu de tout']];
const NOT={
 eff:[['ACL','La liste des accès d’un dossier ou d’un fichier (onglet Sécurité).'],['ACE','Une ligne de l’ACL : un utilisateur, un groupe ou un ordinateur, avec Autoriser ou Refuser.'],['Hérité','Un droit qui vient du dossier parent. Par défaut, sous-dossiers et fichiers héritent du parent.'],['Droit effectif','Ce que l’utilisateur peut vraiment faire, une fois tout additionné (onglet Accès effectif dans Sécurité > Avancé).']],
 share:[['Partage','Rend un dossier accessible par le réseau, avec 3 niveaux : Lecture, Modification, Contrôle total.'],['UNC','Le chemin réseau : \\\\SERVEUR\\PARTAGE.'],['NTFS','Le système de fichiers de Windows, qui porte les droits fins sur chaque dossier et fichier.']],
 move:[['Partition','Une séparation logique dans un disque (C:, D:…). Deux lettres peuvent être sur le même disque.'],['FAT32','Un ancien système de fichiers, sans droits NTFS, limité à 4 Go par fichier.']],
 build:[['Moindre privilège','Ne donner que les droits strictement nécessaires au travail.'],['Groupe','Un ensemble de comptes. On donne les droits au groupe, puis on gère ses membres (ex. GRP_Compta).'],['Tout le monde','Groupe qui contient tous les comptes, administrateurs compris.']],
 mdm:[['Accès effectif','Onglet de Sécurité > Avancé qui calcule le droit final d’un compte.'],['Héritage','Les droits qui descendent du dossier parent. Le supprimer permet de repartir d’une liste propre.'],['Compte standard','Compte sans droits d’administration : il ne peut pas installer ni changer les réglages du poste.']],
 disk:[['MBR','Premier secteur du disque (512 octets) : table des partitions + amorçage. Va avec le BIOS.'],['GPT','Table de partitions du standard UEFI : 128 partitions sous Windows, plus de 2 To.'],['Partition étendue','Partition MBR qui contient des lecteurs logiques (nombre non limité).']]};

let cur=null,ans={},done=false;
function stat(ty){return ST.s[ty]||(ST.s[ty]={ok:0,n:0})}
function next(){const ty=ST.ty||'eff';if(ty==='win'){cur=null;draw();return}const t=ty==='mix'?R(Object.keys(GEN)):ty;cur=GEN[t]();
 /* réponses mélangées pour les QCM en phrases (sinon la bonne serait toujours en 1er) */
 cur.qs.forEach(q=>{if((cur.ty==='disk'||cur.ty==='mdm')&&q.o.length>=2&&q.o[0]!==ON&&!/^Créer une partition primaire/.test(q.o[0])){const good=q.o[q.a];q.o=shuf(q.o);q.a=q.o.indexOf(good)}});
 ans={};done=false;draw()}
function draw(){const E=document.getElementById('drt');if(!E)return;const ty=ST.ty||'eff',tt=cur?cur.ty:ty;
 const tot=Object.values(ST.s).reduce((a,s)=>[a[0]+s.ok,a[1]+s.n],[0,0]);
 const HEAD=ty==='win'?`<div class="card dr-slim"><div class="dr-ty"><b>🔐<\/b> ${TY.map(([k,l,s])=>`<button class="chip${k===ty?' on':''}" data-ty="${k}" title="${esc(s)}">${l}<\/button>`).join('')}<\/div><\/div>`:`<div class="card"><h2>🔐 Utilisateurs, groupes, droits et disques<\/h2><p class="muted">Exercices tirés au hasard à partir de tes cours « Droits NTFS et partage » et « Le partitionnement ». Chaque réponse est corrigée : ✓ JUSTE ou ✗ FAUX, avec la règle.${tot[1]?` · Exercices réussis : ${tot[0]}/${tot[1]}`:''}<\/p>
  <div class="dr-ty">${TY.map(([k,l,s])=>{const st=ST.s[k];return`<button class="chip${k===ty?' on':''}" data-ty="${k}" title="${esc(s)}">${l}${st&&st.n?` <small>${st.ok}/${st.n}<\/small>`:''}<\/button>`}).join('')}<\/div><\/div>`;
 if(ty==='win'){E.innerHTML=HEAD+'<div id="drtWin"><\/div>';if(window.WINSIM)WINSIM.mount(document.getElementById('drtWin'))}else E.innerHTML=HEAD+`
 <details class="card dr-not"><summary>📘 Les mots et les règles<\/summary><dl>${(NOT[tt]||[]).map(([a,b])=>`<dt>${esc(a)}<\/dt><dd>${esc(b)}<\/dd>`).join('')}<\/dl><p><b>Règle :<\/b> ${cur?esc(cur.rule):''}<\/p><\/details>
 <div class="card dr-ex"><span class="eyebrow">${esc(cur.t)}<\/span>${cur.ctx}
  <ol class="dr-qs">${cur.qs.map((q,i)=>{const g=ans[i],ok=g===q.a;return`<li class="${done?(ok?'ok':'ko'):''}"><p>${q.q}<\/p><div class="dr-o">${q.o.map((o,j)=>`<button class="chip${g===j?' on':''}${done&&j===q.a?' good':''}" data-q="${i}" data-o="${j}"${done?' disabled':''}>${esc(o)}<\/button>`).join('')}<\/div>
   ${done?`<p class="dr-v ${ok?'ok':'ko'}"><b class="dr-b ${ok?'ok':'ko'}">${ok?'✓ JUSTE':'✗ FAUX'}<\/b> ${ok?'':`Bonne réponse : <b>${esc(q.o[q.a])}<\/b>. `}${q.why}<\/p>`:''}<\/li>`}).join('')}<\/ol>
  <div class="actions">${done?`<button class="btn primary" data-nx>Exercice suivant →<\/button>`:`<button class="btn primary" data-ck${Object.keys(ans).length<cur.qs.length?' disabled':''}>Valider<\/button><span class="muted">${Object.keys(ans).length}/${cur.qs.length} réponses<\/span>`}<\/div>
  ${done?`<p class="dr-sum">${cur.qs.every((q,i)=>ans[i]===q.a)?'🎉 Tout est juste !':`${cur.qs.filter((q,i)=>ans[i]===q.a).length}/${cur.qs.length} juste(s). Relis la règle :`} <i>${esc(cur.rule)}<\/i><\/p>`:''}<\/div>`;
 E.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ty){ST.ty=b.dataset.ty;save();next();return}
  if(b.dataset.q!=null&&!done){ans[+b.dataset.q]=+b.dataset.o;draw();return}
  if(b.hasAttribute('data-ck')){done=true;const ok=cur.qs.every((q,i)=>ans[i]===q.a);const s=stat(cur.ty);s.n++;if(ok)s.ok++;save();
   try{if(typeof tally==='function')tally('drt',ok)}catch(_){}draw();return}
  if(b.hasAttribute('data-nx')){next();window.scrollTo({top:E.offsetTop-10,behavior:'smooth'})}}}
function css(){if(document.getElementById('drtCss'))return;const s=document.createElement('style');s.id='drtCss';s.textContent=`
#drt .dr-ty{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}#drt .dr-slim{padding:8px 10px}#drt .dr-slim .dr-ty{margin:0}#drt .dr-slim .chip{padding:3px 9px;font-size:.88em}#drt .chip.on{outline:2px solid var(--accent);font-weight:700}
#drt .dr-acl{margin:6px 0 10px;padding-left:20px;font-family:var(--f-mono,monospace);font-size:.95em}#drt .dr-acl li{margin:3px 0}#drt .dr-no{text-decoration:underline}
#drt .dr-qs{padding-left:20px}#drt .dr-qs>li{margin:12px 0;padding:8px 10px;border-radius:10px;border:1.5px solid var(--line)}#drt .dr-qs>li.ok{border:2px solid var(--ok)}#drt .dr-qs>li.ko{border:2px dashed var(--ko)}
#drt .dr-o{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#drt .chip.good{outline:2px solid var(--ok)}
#drt .dr-b{display:inline-block;padding:1px 8px;border-radius:6px;font-weight:800;margin-right:4px}#drt .dr-b.ok{border:2px solid var(--ok)}#drt .dr-b.ko{border:2px dashed var(--ko)}
#drt .dr-v{margin:6px 0 0}#drt .dr-sum{margin-top:10px}#drt .dr-mx{border-collapse:collapse;margin:6px 0;font-size:.92em}#drt .dr-mx th,#drt .dr-mx td{border:1px solid var(--line);padding:3px 7px;text-align:left}#drt .dr-not dt{font-weight:700;margin-top:6px}#drt .dr-not dd{margin:0 0 4px 0}`;document.head.appendChild(s)}
window.DROITS_RENDER=()=>{css();if(!cur)next();else draw()};
window.DROITS={gen:GEN,eff,LV,SH};
})();

/*NATG_FIN*/
