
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
function record(q,ok,why,given){const s=qst(q.id),first=!s.n&&!s.ok;s.n++;
  if(ok&&!s.ok){s.ok=1;if(first&&!s.h)s.f=1}
  if(first){try{if(typeof tally==='function')tally('natg',ok)}catch(e){}}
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
    try{if(typeof tally==='function'&&!r.unk)tally('natg',r.ok)}catch(e){}
    if(!r.unk)r.I.filter(x=>x.s===0).forEach(x=>{try{window.TSSRErrAdd&&window.TSSRErrAdd({k:'nat',lab:'pt',cmd:x.t,tip:x.w,fix:x.fix,ln:'NAT / PAT pas à pas',lt:'Dans Packet Tracer'})}catch(e){}});
    render();const e=root.querySelector(`[data-pv="${k}"]`);e&&e.closest('.ng-q').querySelector('.ng-cor')&&e.closest('.ng-q').querySelector('.ng-cor').scrollIntoView({block:'nearest'})});
  root.querySelectorAll('[data-lab]').forEach(b=>b.onclick=()=>{const m=document.querySelector('#sideNav button[data-tab="cisco"]');if(!m)return;m.click();setTimeout(()=>{const s=document.querySelector(`#ciLabs .sc[data-v="${b.dataset.lab}"]`);s&&s.click()},60)});
  root.querySelectorAll('[data-goq]').forEach(b=>b.onclick=()=>{try{goQuiz('NAT / PAT','qcm')}catch(e){}});
  root.querySelectorAll('[data-print]').forEach(b=>b.onclick=()=>window.print())}
window.NATG_RENDER=render;
if(!root.hidden)render();
window.NATG_OPEN=id=>{const c=id==='pt'?D.chap.find(x=>x.id==='pt'):D.chap.find(x=>x.qs.some(q=>q.id===id));if(!c)return;ST.open=c.id;save();render();setTimeout(()=>{const e=document.getElementById('ngq-'+id)||root.querySelector('[data-pv]');e&&e.scrollIntoView({block:'center'})},30)};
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
 const qs=acts.map(a=>{const r=eff(acl,mem,a);return{q:`${u} peut-il ${ACT[a]} dans ${d} ?`,o:[ON,NO],a:r.ok?0:1,
  why:r.by?`Pour « ${ACT[a]} », la ligne qui décide est : ${aceTxt(r.by)}. ${r.by.d?'Un refus l’emporte sur les autorisations.':''}${!r.by.d&&acl.some(e=>e.d&&e.h&&mem.includes(e.w)&&LV[e.l].includes(a))?' Le refus hérité ne compte pas : l’explicite l’emporte sur l’hérité.':''}`
   :`Aucune ligne de l’ACL ne donne ce droit à ${u} ni à ses groupes${acl.some(e=>!mem.includes(e.w))?' (les autres lignes concernent des groupes dont il n’est pas membre)':''}. Sans ACE, Windows refuse l’accès : absence de droit = interdiction.`}});
 return{ty:'eff',t:'Droit effectif NTFS',ctx:`<p><b>${u}<\/b> est membre de <b>${g1}<\/b> et de <b>${g2}<\/b>.<\/p><p>Onglet Sécurité du dossier <b>D:\\${d}<\/b> (ACL) :<\/p><ul class="dr-acl">${shuf(acl).map(e=>`<li>${aceTxt(e)}<\/li>`).join('')}<\/ul>`,qs,
  rule:'Règle du cumul : droits du compte + droits de ses groupes. Exception : un Refuser l’emporte sur tout. L’explicite l’emporte sur l’hérité. Aucune ACE = accès refusé.'}}

/* ---------- 2. Partage + NTFS ---------- */
function gShare(){const u=R(USERS),g=R(GRPS),d=R(DOSS),srv=R(['SRV-FIC','SRV01','SRV-DATA']);
 const nt=R(['Lecture','Modification','Contrôle total','Lecture et exécution']),sh=R(['Lecture','Modification','Contrôle total']);
 const qs=[];
 for(const a of shuf(['lire','ecrire','suppr']).slice(0,2)){const okN=LV[nt].includes(a),okS=SH[sh].includes(a),ok=okN&&okS;
  qs.push({q:`Par le réseau (<code>\\\\${srv}\\${d}<\/code>) : ${u} peut-il ${ACT[a]} ?`,o:[ON,NO],a:ok?0:1,why:`Par le réseau, il faut les DEUX : partage ${sh} → ${okS?'oui':'non'} ; NTFS ${nt} → ${okN?'oui':'non'}. C’est le plus restrictif qui s’applique, donc ${ok?'oui':'non'}.`})}
 const a='ecrire',okN=LV[nt].includes(a);
 qs.push({q:`Connecté directement sur ${srv} (en local), ${u} peut-il ${ACT[a]} dans D:\\${d} ?`,o:[ON,NO],a:okN?0:1,why:`En local, le partage ne compte pas : seules les permissions NTFS s’appliquent. NTFS ${nt} → ${okN?'oui':'non'}.`});
 const lvs=['Lecture','Modification','Contrôle total'],rank=l=>l==='Lecture'||l==='Lecture et exécution'?0:l==='Modification'?1:2,m=Math.min(rank(nt),rank(sh));
 qs.push({q:'Quel droit effectif a-t-il par le réseau ?',o:lvs,a:m,why:`Le plus restrictif entre partage (${sh}) et NTFS (${nt}) : <b>${lvs[m]}<\/b>.`});
 return{ty:'share',t:'Partage + NTFS',ctx:`<p><b>${u}<\/b> est membre de <b>${g}<\/b>. Le dossier <b>D:\\${d}<\/b> de ${srv} est partagé.<\/p><ul class="dr-acl"><li>Partage : <b>${g}<\/b> → ${sh}<\/li><li>NTFS : <b>${g}<\/b> → ${nt}<\/li><\/ul>`,qs,
  rule:'Par le réseau : le droit le plus restrictif entre le partage et NTFS. En local : seulement NTFS. Partage : 3 niveaux (Lecture, Modification, Contrôle total).'}}

/* ---------- 3. Copier / déplacer ---------- */
function gMove(){const u=R(USERS),[d1,d2]=shuf(DOSS),f=R(['Rapport.docx','Budget.xlsx','Planning.pdf','Contrat.docx']);
 const [lv1,lv2]=shuf(['Lecture','Modification','Contrôle total']).slice(0,2);
 const op=R([['déplace',`D:\\${d2}`,'même partition NTFS','keep'],['copie',`D:\\${d2}`,'même partition NTFS','dest'],['déplace',`E:\\${d2}`,'autre partition NTFS','dest'],['copie',`E:\\${d2}`,'autre partition NTFS','dest'],['copie','F:\\ (clé USB en FAT32)','partition FAT32','none']]);
 const O=['Il garde ses droits d’origine','Il prend les droits du dossier de destination','Il perd ses droits NTFS (FAT32 n’en a pas)'],k={keep:0,dest:1,none:2}[op[3]];
 const qs=[{q:`Que deviennent les droits NTFS de ${f} ?`,o:O,a:k,why:{keep:'Seul un déplacement dans la même partition NTFS conserve les droits.',dest:'Toute copie, et tout déplacement vers une autre partition NTFS, fait hériter le fichier des droits du dossier de destination.',none:'Vers une partition non NTFS (FAT32), les autorisations NTFS sont supprimées.'}[op[3]]}];
 if(op[3]!=='none'){const lv=op[3]==='keep'?lv1:lv2,ok=LV[lv].includes('ecrire');
  qs.push({q:`Ensuite, ${u} peut-il modifier ${f} ?`,o:[ON,NO],a:ok?0:1,why:`Le fichier a maintenant les droits ${op[3]==='keep'?'d’origine':'de la destination'} : ${u} y a ${lv}, ${ok?'qui permet de modifier':'qui ne permet pas de modifier'}.`})}
 return{ty:'move',t:'Copier / déplacer',ctx:`<p><b>${f}<\/b> est dans <b>D:\\${d1}<\/b> (NTFS), où <b>${u}<\/b> a <b>${lv1}<\/b> (droit explicite sur le fichier, venu de ${d1}).<\/p><p>Dans <b>${op[1]}<\/b>, ${u} a <b>${lv2}<\/b>.<\/p><p>On ${op[0]} le fichier vers <b>${op[1]}<\/b> (${op[2]}).<\/p>`,qs,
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
const TY=[['eff','👤 Droit effectif NTFS','Utilisateur, groupes, refus, hérité'],['share','🌐 Partage + NTFS','Réseau ou local'],['move','📦 Copier / déplacer','Que deviennent les droits ?'],['build','🧱 Construire les droits','Groupes et moindre privilège'],['disk','💽 Disques','MBR, GPT, FAT32'],['mdm','🏫 Ton TP MDM-GA','Les comptes, groupes et disques de ton poste'],['mix','🎲 Mélange','Un peu de tout']];
const NOT={
 eff:[['ACL','La liste des accès d’un dossier ou d’un fichier (onglet Sécurité).'],['ACE','Une ligne de l’ACL : un utilisateur, un groupe ou un ordinateur, avec Autoriser ou Refuser.'],['Hérité','Un droit qui vient du dossier parent. Par défaut, sous-dossiers et fichiers héritent du parent.'],['Droit effectif','Ce que l’utilisateur peut vraiment faire, une fois tout additionné (onglet Accès effectif dans Sécurité > Avancé).']],
 share:[['Partage','Rend un dossier accessible par le réseau, avec 3 niveaux : Lecture, Modification, Contrôle total.'],['UNC','Le chemin réseau : \\\\SERVEUR\\PARTAGE.'],['NTFS','Le système de fichiers de Windows, qui porte les droits fins sur chaque dossier et fichier.']],
 move:[['Partition','Une séparation logique dans un disque (C:, D:…). Deux lettres peuvent être sur le même disque.'],['FAT32','Un ancien système de fichiers, sans droits NTFS, limité à 4 Go par fichier.']],
 build:[['Moindre privilège','Ne donner que les droits strictement nécessaires au travail.'],['Groupe','Un ensemble de comptes. On donne les droits au groupe, puis on gère ses membres (ex. GRP_Compta).'],['Tout le monde','Groupe qui contient tous les comptes, administrateurs compris.']],
 mdm:[['Accès effectif','Onglet de Sécurité > Avancé qui calcule le droit final d’un compte.'],['Héritage','Les droits qui descendent du dossier parent. Le supprimer permet de repartir d’une liste propre.'],['Compte standard','Compte sans droits d’administration : il ne peut pas installer ni changer les réglages du poste.']],
 disk:[['MBR','Premier secteur du disque (512 octets) : table des partitions + amorçage. Va avec le BIOS.'],['GPT','Table de partitions du standard UEFI : 128 partitions sous Windows, plus de 2 To.'],['Partition étendue','Partition MBR qui contient des lecteurs logiques (nombre non limité).']]};

let cur=null,ans={},done=false;
function stat(ty){return ST.s[ty]||(ST.s[ty]={ok:0,n:0})}
function next(){const ty=ST.ty||'eff';const t=ty==='mix'?R(Object.keys(GEN)):ty;cur=GEN[t]();
 /* réponses mélangées pour les QCM en phrases (sinon la bonne serait toujours en 1er) */
 cur.qs.forEach(q=>{if((cur.ty==='disk'||cur.ty==='mdm')&&q.o.length>=2&&q.o[0]!==ON&&!/^Créer une partition primaire/.test(q.o[0])){const good=q.o[q.a];q.o=shuf(q.o);q.a=q.o.indexOf(good)}});
 ans={};done=false;draw()}
function draw(){const E=document.getElementById('drt');if(!E)return;const ty=ST.ty||'eff',tt=cur?cur.ty:ty;
 const tot=Object.values(ST.s).reduce((a,s)=>[a[0]+s.ok,a[1]+s.n],[0,0]);
 E.innerHTML=`<div class="card"><h2>🔐 Utilisateurs, groupes, droits et disques<\/h2><p class="muted">Exercices tirés au hasard à partir de tes cours « Droits NTFS et partage » et « Le partitionnement ». Chaque réponse est corrigée : ✓ JUSTE ou ✗ FAUX, avec la règle.${tot[1]?` · Exercices réussis : ${tot[0]}/${tot[1]}`:''}<\/p>
  <div class="dr-ty">${TY.map(([k,l,s])=>{const st=ST.s[k];return`<button class="chip${k===ty?' on':''}" data-ty="${k}" title="${esc(s)}">${l}${st&&st.n?` <small>${st.ok}/${st.n}<\/small>`:''}<\/button>`}).join('')}<\/div><\/div>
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
#drt .dr-ty{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#drt .chip.on{outline:2px solid var(--accent);font-weight:700}
#drt .dr-acl{margin:6px 0 10px;padding-left:20px;font-family:var(--f-mono,monospace);font-size:.95em}#drt .dr-acl li{margin:3px 0}#drt .dr-no{text-decoration:underline}
#drt .dr-qs{padding-left:20px}#drt .dr-qs>li{margin:12px 0;padding:8px 10px;border-radius:10px;border:1.5px solid var(--line)}#drt .dr-qs>li.ok{border:2px solid var(--ok)}#drt .dr-qs>li.ko{border:2px dashed var(--ko)}
#drt .dr-o{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#drt .chip.good{outline:2px solid var(--ok)}
#drt .dr-b{display:inline-block;padding:1px 8px;border-radius:6px;font-weight:800;margin-right:4px}#drt .dr-b.ok{border:2px solid var(--ok)}#drt .dr-b.ko{border:2px dashed var(--ko)}
#drt .dr-v{margin:6px 0 0}#drt .dr-sum{margin-top:10px}#drt .dr-mx{border-collapse:collapse;margin:6px 0;font-size:.92em}#drt .dr-mx th,#drt .dr-mx td{border:1px solid var(--line);padding:3px 7px;text-align:left}#drt .dr-not dt{font-weight:700;margin-top:6px}#drt .dr-not dd{margin:0 0 4px 0}`;document.head.appendChild(s)}
window.DROITS_RENDER=()=>{css();if(!cur)next();else draw()};
window.DROITS={gen:GEN,eff,LV,SH};
})();

/*NATG_FIN*/
