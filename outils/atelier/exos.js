/* Atelier ECF : labs d'1 h n° 11 à 14 (VLSM + statique, EIGRP, DHCP + relais, mini-ECF), à la suite de labs1.js / labs2.js.
   Écrits d'abord comme une série de 10 (d'où le tableau X) ; seuls les 4 sujets absents des labs 1 à 10 sont gardés (choix de Dimitri, 12/12/2026).
   Même forme que les séances (data.js) ; chaque étape a en plus « v » : ce que « Vérifier ma réponse » contrôle
   (correcteur générique de verif.js). Les blocs de solution qui ont « d » sont rejoués dans le simulateur Cisco
   par outils/tests/test_exos.js (commandes séparées par « · »). */
(()=>{
const D=window.ECF_DATA;if(!D)return;
/* petits constructeurs de contrôles */
const ip=(i,a,m,lab)=>({k:'ip',i,a,m,lab}), up=(i,sw)=>({k:'up',i,sw}), ln=(c,p,o)=>Object.assign({k:'line',c,p},o||{});
const cov=(r,a,n,w,o)=>Object.assign({k:'cover',r,a,n,w},o||{}), rte=(n,m,nh,o)=>Object.assign({k:'route',n,m,nh},o||{});
const vl=(id,n)=>({k:'vlan',id,n}), acc=(p,id)=>({k:'acc',p,id}), tr=(i,w)=>({k:'trunk',i,w}), sub=(i,id,a,m)=>({k:'sub',i,id,a,m});
const png=(d,o)=>Object.assign({k:'ping',d},o||{}), rt=(code,n,o)=>Object.assign({k:'rt',code,n},o||{});
const SAVE={k:'saved'}, HOST={k:'host'}, BASE={k:'base'};
const cB=(id,dev,c,o)=>Object.assign({id,dev,c},o||{}), vB=(id,dev,c,o)=>Object.assign({id,dev,t:'vb',c},o||{});
const rB=(id,dev,c,o)=>Object.assign({id,dev,t:'rt',c},o||{}), pB=(lab,c,o)=>Object.assign({id:'pcs',t:'pc',lab,c},o||{});
const M24='255.255.255.0', M30='255.255.255.252';
const baseSol=(h,last)=>[
 ['enable · configure terminal','Mode privilégié (#), puis configuration globale (config)#.'],
 [`hostname ${h}`,'Nom d’hôte : l’invite devient '+h+'(config)#.'],
 ['enable secret class','Mot de passe du mode privilégié, haché dans la configuration.'],
 ['line console 0 · password cisco · login · exit','Mot de passe de la console, demandé à la connexion grâce à login.'],
 ['no ip domain-lookup','Une faute de frappe n’est plus prise pour un nom à chercher dans le DNS.'],
 ['service password-encryption','Chiffre les mots de passe encore en clair (console, vty).'],
 ...(last?[['end · copy running-config startup-config','Sauvegarde : la configuration survivra au redémarrage.']]:[])];

const X=[
/* =====================================================================
   1 · Switch, VLAN et accès d'administration
   ===================================================================== */
(()=>{const PCS=[['PC-COMPTA1','192.168.10.1',M24,'192.168.10.254'],['PC-COMPTA2','192.168.10.2',M24,'192.168.10.254'],['PC-RH1','192.168.20.1',M24,'192.168.20.254'],['PC-RH2','192.168.20.2',M24,'192.168.20.254'],['PC-ADMIN','192.168.99.10',M24,'192.168.99.254']];
 const PORTS=[acc(['fa0/1','fa0/2'],10),acc(['fa0/6','fa0/7'],20),acc(['fa0/24'],99)];
 return{titre:'Exo 1 : switch, VLAN et accès d’administration',
 contexte:`<p><strong>Cabinet Lemaire</strong> (fictif) : un seul switch Cisco 2960 pour la comptabilité et les ressources humaines, qui ne doivent pas se voir. Le technicien veut aussi administrer le switch à distance, depuis le poste PC-ADMIN, sur un VLAN réservé.</p>
<p>Mot de passe enable : <code>class</code> ; console et accès à distance (vty) : <code>cisco</code>. Le routeur sera ajouté plus tard : sa future adresse est en <code>.254</code> dans chaque réseau.</p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>VLAN</th><th>Ports</th><th>Réseau</th><th>Postes</th></tr>
<tr><td>10 COMPTA</td><td>Fa0/1, Fa0/2</td><td>192.168.10.0/24</td><td>PC-COMPTA1 .1, PC-COMPTA2 .2</td></tr>
<tr><td>20 RH</td><td>Fa0/6, Fa0/7</td><td>192.168.20.0/24</td><td>PC-RH1 .1, PC-RH2 .2</td></tr>
<tr><td>99 ADMIN</td><td>Fa0/24</td><td>192.168.99.0/24</td><td>PC-ADMIN .10 · switch (interface Vlan99) .2</td></tr></table></div>`,
 topo:`                 [SW-LEMAIRE]  Cisco 2960-24TT
     Fa0/1   Fa0/2  |  Fa0/6   Fa0/7  |  Fa0/24
 PC-COMPTA1 PC-COMPTA2| PC-RH1  PC-RH2 | PC-ADMIN
   VLAN 10 COMPTA     |  VLAN 20 RH    | VLAN 99 ADMIN`,
 steps:[
 {id:'base',titre:'Configuration de base du switch',min:12,
  notion:'Configuration de base Cisco : hostname, enable secret, console, sauvegarde (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Nommer et sécuriser le switch, puis sauvegarder.',
  consigne:`<p>Place le switch et les 5 PC, câble-les comme sur le schéma (câble droit). Sur le switch : nom <code>SW-LEMAIRE</code>, mot de passe enable chiffré <code>class</code>, mot de passe console <code>cisco</code> demandé à la connexion, pas de recherche DNS sur les fautes de frappe, mots de passe chiffrés dans la configuration. Sauvegarde.</p>`,
  ind:[`Six réglages, toujours les mêmes sur un équipement Cisco neuf : le nom, le mot de passe du mode privilégié, celui de la console, le DNS, le chiffrement, la sauvegarde.`,
   `Tout se fait en configuration globale, sauf la console (sous-mode line) et la sauvegarde (mode privilégié). « Chiffré » = secret, pas password.`,
   `<code>hostname ______</code> · <code>enable ______ class</code> · <code>line console 0</code> → <code>password cisco</code> → <code>_____</code> · <code>no ip ______-lookup</code> · <code>service ________-encryption</code> · <code>copy running-config ________-config</code>`],
  sol:[{h:'Sur SW-LEMAIRE',d:'SW-LEMAIRE',c:baseSol('SW-LEMAIRE',true)}],
  test:`Quitte la console (<code>exit</code>) puis Entrée : le mot de passe <code>cisco</code> est demandé, puis <code>enable</code> demande <code>class</code>. Dans <code>show running-config</code> : <code>enable secret 5 …</code> et <code>password 7 …</code>.`,
  v:{b:[cB('sw','SW-LEMAIRE',[BASE])]}},
 {id:'vlan',titre:'Créer les VLAN et affecter les ports',min:15,
  notion:'VLAN : créer, nommer, affecter un port access (fiche VLAN, partie 2 § 2)',
  obj:'Séparer la comptabilité, les RH et l’administration.',
  consigne:`<p>Crée les VLAN 10 <code>COMPTA</code>, 20 <code>RH</code> et 99 <code>ADMIN</code>. Mets chaque port de PC en mode access dans le VLAN de son service (voir le tableau). Sauvegarde.</p>`,
  ind:[`Un VLAN se crée et se nomme, puis on y range des ports. Un port de PC est un port « access » : il ne transporte qu’un VLAN.`,
   `En configuration globale : vlan + numéro, puis name. Ensuite, pour chaque port (ou une plage avec interface range) : le mode, puis le VLAN.`,
   `<code>vlan 10</code> → <code>name ______</code> · <code>interface range fa0/1 - 2</code> → <code>switchport mode ______</code> → <code>switchport ______ vlan 10</code>`],
  sol:[{h:'Sur SW-LEMAIRE (configure terminal)',d:'SW-LEMAIRE',c:[
   ['vlan 10 · name COMPTA','Crée le VLAN 10 et le nomme.'],['vlan 20 · name RH',''],['vlan 99 · name ADMIN',''],
   ['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10','Les deux postes de la comptabilité.'],
   ['interface range fa0/6 - 7 · switchport mode access · switchport access vlan 20','Les deux postes RH.'],
   ['interface fa0/24 · switchport mode access · switchport access vlan 99','Le poste d’administration.'],
   ['end · copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show vlan brief</code> : COMPTA avec Fa0/1, Fa0/2 ; RH avec Fa0/6, Fa0/7 ; ADMIN avec Fa0/24. Ces ports ne sont plus dans le VLAN 1.`,
  v:{b:[vB('sw','SW-LEMAIRE',[vl(10,'COMPTA'),vl(20,'RH'),vl(99,'ADMIN'),...PORTS,SAVE])]}},
 {id:'adm',titre:'Adresse d’administration et accès à distance',min:13,
  notion:'Interface VLAN (SVI) du switch, ip default-gateway, line vty (fiche « Configuration de base d’un switch »)',
  obj:'Donner une adresse IP au switch dans le VLAN 99 et autoriser l’accès à distance.',
  consigne:`<p>Le switch doit être joignable en <code>192.168.99.2/24</code> dans le VLAN 99, avec la passerelle <code>192.168.99.254</code> (le futur routeur). Autorise l’accès à distance sur les 16 lignes vty avec le mot de passe <code>cisco</code>. Sauvegarde.</p>`,
  ind:[`Un switch de niveau 2 n’a qu’une adresse IP, pour être administré : elle se met sur une interface virtuelle, celle du VLAN d’administration. Comme un PC, il a besoin d’une passerelle pour répondre hors de son réseau.`,
   `Interface vlan 99 : adresse + no shutdown (elle est éteinte par défaut). La passerelle du switch se règle en configuration globale. Les lignes vty 0 à 15 : mot de passe + login.`,
   `<code>interface vlan 99</code> → <code>ip address 192.168.99.2 ___.___.___.___</code> → <code>no ________</code> · <code>ip default-_______ 192.168.99.254</code> · <code>line vty 0 __</code> → <code>password cisco</code> → <code>login</code>`],
  sol:[{h:'Sur SW-LEMAIRE (configure terminal)',d:'SW-LEMAIRE',c:[
   ['interface vlan 99','Interface virtuelle du VLAN 99 (SVI).'],['ip address 192.168.99.2 255.255.255.0','Adresse d’administration du switch.'],['no shutdown','Elle est éteinte par défaut.'],['exit',''],
   ['ip default-gateway 192.168.99.254','Passerelle du switch (sa « sortie » vers les autres réseaux).'],
   ['line vty 0 15 · password cisco · login · exit','Accès à distance (Telnet) protégé par mot de passe.'],
   ['end · copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show ip interface brief</code> : Vlan99 en <strong>up / up</strong> avec 192.168.99.2 (elle passe up dès qu’un port actif du VLAN 99, Fa0/24, est branché). À l’étape suivante, PC-ADMIN fera <code>ping 192.168.99.2</code> puis <code>telnet 192.168.99.2</code>.`,
  v:{b:[cB('sw','SW-LEMAIRE',[ip('vlan99','192.168.99.2',M24,'administration'),up('vlan99'),ln('g','ip default-gateway 192.168.99.254',{w:'Sans passerelle, le switch ne peut pas répondre à un poste d’un autre réseau.'}),ln('ln:vty',['password cisco','password 7 *'],{lab:'Mot de passe vty',fix:'line vty 0 15 · password cisco'}),ln('ln:vty','login',{lab:'login sur les lignes vty',w:'Sans login, le mot de passe n’est pas demandé (et Packet Tracer refuse la connexion Telnet).',fix:'line vty 0 15 · login'}),SAVE])]}},
 {id:'pc',titre:'Adresser les PC et tester',min:12,
  notion:'Adressage des postes, ping dans un VLAN et entre VLAN (fiche VLAN § 6)',
  obj:'Prouver que chaque VLAN fonctionne seul, que les VLAN sont séparés et que le switch est joignable.',
  consigne:`<p>Configure les 5 PC (adresse, masque, passerelle du tableau). Depuis PC-COMPTA1 : ping vers PC-COMPTA2 (doit répondre) puis vers PC-RH1 (doit échouer : pas encore de routeur). Depuis PC-ADMIN : ping vers le switch, puis <code>telnet 192.168.99.2</code>.</p>`,
  ind:[`Chaque PC prend une adresse de son VLAN. La passerelle est l’adresse en .254 de son réseau, même si le routeur n’existe pas encore.`,
   `Desktop › IP Configuration › Static. Puis Desktop › Command Prompt pour les tests. Avant les pings, tape ipconfig : je saurai d’où part chaque ping.`,
   `PC-COMPTA1 : <code>192.168.10.1</code> / <code>255.255.255.0</code> / <code>192.168.10.___</code> · tests : <code>ping 192.168.10.2</code>, <code>ping 192.168.20.1</code> · PC-ADMIN : <code>ping 192.168.99.2</code>`],
  sol:[{h:'Sur chaque PC (Desktop › IP Configuration › Static)',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])},
   {h:'Tests',c:[['PC-COMPTA1 : ping 192.168.10.2','Même VLAN : réponse.'],['PC-COMPTA1 : ping 192.168.20.1','Autre VLAN : échec, c’est normal (aucun routeur).'],['PC-ADMIN : ping 192.168.99.2 · telnet 192.168.99.2','Le switch répond ; Telnet demande le mot de passe cisco.']]}],
  test:`Ping dans le VLAN : <strong>Reply</strong>. Ping vers l’autre VLAN : <strong>Request timed out</strong> (attendu). Depuis PC-ADMIN, Telnet affiche « Password: », puis l’invite <code>SW-LEMAIRE&gt;</code>.`,
  v:{b:[pB('Les PC : ipconfig, puis tes ping',[{k:'pcs',L:PCS},png('192.168.10.2',{need:1,s:'192.168.10.1',lab:'PC-COMPTA1 → PC-COMPTA2'}),png('192.168.20.1',{x:false,s:'192.168.10.1',lab:'PC-COMPTA1 → PC-RH1',ok:'Deux VLAN différents sans routeur : rien ne passe, c’est voulu.',w:'Deux VLAN différents ne devraient pas se joindre sans routeur : vérifie le VLAN des ports et les adresses.'}),png('192.168.99.2',{need:1,lab:'PC-ADMIN → switch',w:'Vérifie l’interface vlan 99 du switch (adresse, no shutdown) et que Fa0/24 est dans le VLAN 99.'})])]}},
 {id:'dep',titre:'Dépannage : un poste ne voit plus personne',min:8,panne:true,
  notion:'Diagnostic : show vlan brief, show ip interface brief, ipconfig',
  obj:'Partir du symptôme, trouver la cause, corriger.',
  pannes:[
   {inj:'Sur SW-LEMAIRE : <code>interface fa0/7</code> puis <code>switchport access vlan 10</code>.',fix:[['interface fa0/7','Port de PC-RH2.'],['switchport access vlan 20','Le remet dans le VLAN RH.']],
    v:{b:[vB('sw','SW-LEMAIRE (après correction)',[acc(['fa0/6','fa0/7'],20),acc(['fa0/1','fa0/2'],10)],{what:'la sortie de show vlan brief'})]}},
   {inj:'Sur SW-LEMAIRE : <code>interface vlan 99</code> puis <code>shutdown</code>.',fix:[['interface vlan 99','Interface d’administration.'],['no shutdown','La rallume : le switch répond à nouveau.']],
    v:{b:[cB('sw','SW-LEMAIRE (après correction)',[up('vlan99'),ip('vlan99','192.168.99.2',M24)],{what:'la sortie de show ip interface brief',help:'Sur le switch : <code>show ip interface brief</code>, copie et colle ici.'})]}},
   {inj:'Sur PC-COMPTA2 : masque <code>255.255.0.0</code> et adresse <code>192.168.20.2</code>.',fix:[['PC-COMPTA2 › IP Configuration','192.168.10.2 / 255.255.255.0 / 192.168.10.254.']],
    v:{b:[pB('PC-COMPTA2 : ipconfig, puis ping 192.168.10.1',[{k:'pcs',L:PCS,all:false},png('192.168.10.1',{need:1})])]}}],
  consigne:`<p>Ouvre « Panne à introduire », applique-la sans regarder la correction, referme le cadre. Un utilisateur appelle : « mon poste ne joint plus rien ». Trouve qui est touché par des pings, la cause par les commandes de diagnostic, corrige.</p>`,
  ind:[`Commence par le poste (ipconfig) : son adresse est-elle toujours dans son réseau ? Puis le switch : le port est-il dans le bon VLAN, l’interface est-elle allumée ?`,
   `Deux commandes du switch résument tout : la liste des ports par VLAN, et l’état de chaque interface.`,
   `<code>ipconfig</code> (PC) · <code>show vlan _____</code> · <code>show ip interface _____</code> → la ligne anormale → la commande inverse`],
  solIntro:'Méthode : ipconfig sur le poste → show vlan brief → show ip interface brief → corriger la seule chose qui diffère de la consigne.',
  test:`Le poste touché joint à nouveau son collègue du même VLAN (ou PC-ADMIN joint le switch).`}],
 memo:[{h:'Base',c:[['hostname · enable secret · line console 0 + password + login','Les réglages de départ.'],['no ip domain-lookup · service password-encryption',''],['copy running-config startup-config','Sauvegarde.']]},
  {h:'VLAN',c:[['vlan 10 · name COMPTA','Créer et nommer.'],['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10','Ports access.'],['show vlan brief','Contrôle.']]},
  {h:'Administration du switch',c:[['interface vlan 99 · ip address … · no shutdown','Adresse du switch (SVI).'],['ip default-gateway 192.168.99.254','Sa passerelle.'],['line vty 0 15 · password cisco · login','Accès Telnet.']]}]}})(),

/* =====================================================================
   2 · Routage inter-VLAN (router-on-a-stick)
   ===================================================================== */
(()=>{const PCS=[['PC-AT1','10.0.10.1',M24,'10.0.10.254'],['PC-AT2','10.0.10.2',M24,'10.0.10.254'],['PC-BUR1','10.0.20.1',M24,'10.0.20.254'],['PC-BUR2','10.0.20.2',M24,'10.0.20.254'],['PC-ACC','10.0.30.1',M24,'10.0.30.254']];
 const SUBS=[sub('g0/0',10,'10.0.10.254',M24),sub('g0/0',20,'10.0.20.254',M24),sub('g0/0',30,'10.0.30.254',M24)];
 const PORTS=[acc(['fa0/1','fa0/2'],10),acc(['fa0/11','fa0/12'],20),acc(['fa0/21'],30)];
 return{titre:'Exo 2 : faire communiquer trois VLAN (router-on-a-stick)',
 contexte:`<p><strong>Garage Duval</strong> (fictif) : l’atelier, le bureau et l’accueil sont dans trois VLAN. Ils doivent communiquer en passant par le routeur, relié au switch par un seul câble.</p>
<p>Mot de passe enable : <code>class</code>. Passerelle de chaque VLAN : l’adresse <code>.254</code>.</p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>VLAN</th><th>Ports</th><th>Réseau</th><th>Postes</th></tr>
<tr><td>10 ATELIER</td><td>Fa0/1, Fa0/2</td><td>10.0.10.0/24</td><td>PC-AT1 .1, PC-AT2 .2</td></tr>
<tr><td>20 BUREAU</td><td>Fa0/11, Fa0/12</td><td>10.0.20.0/24</td><td>PC-BUR1 .1, PC-BUR2 .2</td></tr>
<tr><td>30 ACCUEIL</td><td>Fa0/21</td><td>10.0.30.0/24</td><td>PC-ACC .1</td></tr></table></div>`,
 topo:`             [R-DUVAL]  Cisco 1941
                 | G0/0  (sous-interfaces .10 .20 .30)
                 | G0/1  (trunk)
             [SW-DUVAL]  Cisco 2960
  Fa0/1 Fa0/2 | Fa0/11  Fa0/12 | Fa0/21
 PC-AT1 PC-AT2|PC-BUR1 PC-BUR2 | PC-ACC
  VLAN 10     |   VLAN 20      | VLAN 30`,
 steps:[
 {id:'sw',titre:'Le switch : VLAN, ports access et trunk',min:15,
  notion:'VLAN et trunk 802.1Q (fiche VLAN, partie 2 § 2 et § 3)',
  obj:'Préparer le switch : trois VLAN et un lien qui les transporte tous vers le routeur.',
  consigne:`<p>Nom <code>SW-DUVAL</code>. Crée les VLAN 10 <code>ATELIER</code>, 20 <code>BUREAU</code>, 30 <code>ACCUEIL</code>, place les ports des PC, et configure <code>G0/1</code> (vers le routeur) pour qu’il transporte les trois VLAN. Sauvegarde.</p>`,
  ind:[`Un port de PC ne porte qu’un VLAN (access). Le lien vers le routeur doit porter les trois : c’est un trunk, qui étiquette chaque trame avec son numéro de VLAN.`,
   `Crée et nomme les VLAN, puis affecte les ports access. Sur G0/1, une seule commande de mode suffit.`,
   `<code>vlan 30</code> → <code>name ACCUEIL</code> · <code>interface fa0/21</code> → <code>switchport mode access</code> → <code>switchport access vlan 30</code> · <code>interface g0/1</code> → <code>switchport mode _____</code>`],
  sol:[{h:'Sur SW-DUVAL',d:'SW-DUVAL',c:[['hostname SW-DUVAL',''],['vlan 10 · name ATELIER',''],['vlan 20 · name BUREAU',''],['vlan 30 · name ACCUEIL',''],
   ['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10',''],['interface range fa0/11 - 12 · switchport mode access · switchport access vlan 20',''],['interface fa0/21 · switchport mode access · switchport access vlan 30',''],
   ['interface g0/1 · switchport mode trunk','Le lien vers le routeur transporte tous les VLAN (étiquettes 802.1Q).'],['end · copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show vlan brief</code> : les bons ports dans les bons VLAN, et G0/1 n’apparaît dans aucun VLAN (c’est le signe d’un trunk). <code>show interfaces trunk</code> (bonus) liste G0/1.`,
  v:{b:[vB('sw','SW-DUVAL',[HOST,vl(10,'ATELIER'),vl(20,'BUREAU'),vl(30,'ACCUEIL'),...PORTS,tr('g0/1'),SAVE])]}},
 {id:'rbase',titre:'Le routeur : base et interface physique',min:8,
  notion:'Configuration de base d’un routeur, no shutdown (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Nommer le routeur, le protéger et allumer l’interface vers le switch.',
  consigne:`<p>Sur le routeur : nom <code>R-DUVAL</code>, mot de passe enable chiffré <code>class</code>, pas de recherche DNS. Allume <code>G0/0</code> sans lui donner d’adresse (les adresses iront sur les sous-interfaces).</p>`,
  ind:[`Les interfaces d’un routeur sont éteintes au départ. L’interface physique ne porte pas d’adresse ici : elle ne fait que transporter les VLAN.`,
   `Configuration globale pour le nom, le secret et le DNS ; puis l’interface G0/0 et la commande qui l’allume.`,
   `<code>hostname R-DUVAL</code> · <code>enable secret class</code> · <code>no ip domain-lookup</code> · <code>interface g0/0</code> → <code>no ________</code>`],
  sol:[{h:'Sur R-DUVAL',d:'R-DUVAL',c:[['hostname R-DUVAL',''],['enable secret class',''],['no ip domain-lookup',''],['interface g0/0 · no shutdown','Allume l’interface physique : les sous-interfaces en dépendent.']]}],
  test:`<code>show ip interface brief</code> : G0/0 <strong>up / up</strong>, adresse « unassigned » (normal). Le voyant du lien passe au vert.`,
  v:{b:[cB('r','R-DUVAL',[HOST,ln('g',['enable secret class','enable secret 5 *','enable secret 4 *','enable secret 8 *','enable secret 9 *'],{lab:'enable secret',fix:'enable secret class',w:'Il faut un mot de passe chiffré : enable secret (pas enable password).'}),ln('g','no ip domain-lookup'),up('g0/0')])]}},
 {id:'sub',titre:'Les sous-interfaces : une passerelle par VLAN',min:15,
  notion:'Routage inter-VLAN : sous-interfaces 802.1Q (fiche VLAN, partie 2 § 4)',
  obj:'Donner au routeur une adresse dans chaque VLAN.',
  consigne:`<p>Crée sur <code>G0/0</code> une sous-interface par VLAN (numéro de sous-interface = numéro de VLAN), avec l’étiquette du VLAN et l’adresse de passerelle <code>.254</code> de son réseau. Sauvegarde.</p>`,
  ind:[`Une sous-interface est une interface logique sur le même câble. Elle doit savoir quel VLAN elle traite (l’étiquette 802.1Q) avant de recevoir son adresse.`,
   `Pour chaque VLAN : interface g0/0.N, puis encapsulation dot1Q N, puis ip address. L’ordre compte : IOS refuse l’adresse sans l’encapsulation.`,
   `<code>interface g0/0.20</code> → <code>encapsulation ______ 20</code> → <code>ip address 10.0.20.___ 255.255.255.0</code>`],
  sol:[{h:'Sur R-DUVAL (configure terminal)',d:'R-DUVAL',c:[
   ['interface g0/0.10 · encapsulation dot1Q 10 · ip address 10.0.10.254 255.255.255.0','Passerelle du VLAN 10.'],
   ['interface g0/0.20 · encapsulation dot1Q 20 · ip address 10.0.20.254 255.255.255.0','Passerelle du VLAN 20.'],
   ['interface g0/0.30 · encapsulation dot1Q 30 · ip address 10.0.30.254 255.255.255.0','Passerelle du VLAN 30.'],
   ['end · copy running-config startup-config','Sauvegarde.']]}],
  test:`<code>show ip interface brief</code> : G0/0.10, G0/0.20, G0/0.30 en up / up avec leurs adresses .254. <code>show ip route</code> : trois lignes C.`,
  v:{b:[cB('r','R-DUVAL',[up('g0/0'),...SUBS,SAVE])]}},
 {id:'pc',titre:'Adresser les PC et tester entre VLAN',min:12,
  notion:'Passerelle par défaut d’un poste (fiche VLAN § 6)',
  obj:'Prouver que les trois VLAN communiquent.',
  consigne:`<p>Configure les 5 PC. Depuis PC-AT1 : ping vers sa passerelle, vers PC-BUR1 et vers PC-ACC.</p>`,
  ind:[`Un PC qui veut joindre un autre réseau envoie le paquet à sa passerelle : l’adresse du routeur dans SON réseau.`,
   `IP Configuration › Static pour chaque PC. Teste d’abord la passerelle, puis les autres VLAN. Le 1er ping peut se perdre (ARP) : relance.`,
   `PC-BUR2 : <code>10.0.20.2</code> / <code>255.255.255.0</code> / <code>10.0.20.___</code> · PC-AT1 : <code>ping 10.0.10.254</code>, <code>ping 10.0.20.1</code>, <code>ping 10.0.30.1</code>`],
  sol:[{h:'Sur chaque PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])},{h:'Tests depuis PC-AT1',c:[['ping 10.0.10.254','Sa passerelle.'],['ping 10.0.20.1 · ping 10.0.30.1','Les autres VLAN, via le routeur.']]}],
  test:`Les trois pings répondent (le premier paquet peut être perdu).`,
  v:{b:[pB('Les PC : ipconfig, puis les ping de PC-AT1',[{k:'pcs',L:PCS},png('10.0.10.254',{need:1}),png('10.0.20.1',{need:1}),png('10.0.30.1',{need:1})])]}},
 {id:'dep',titre:'Dépannage : un VLAN isolé',min:10,panne:true,
  notion:'Diagnostic inter-VLAN : show vlan brief, show running-config, ipconfig',
  obj:'Retrouver ce qui coupe un VLAN des autres.',
  pannes:[
   {inj:'Sur R-DUVAL : <code>interface g0/0.20</code> puis <code>encapsulation dot1Q 21</code>.',fix:[['interface g0/0.20','Sous-interface du VLAN 20.'],['encapsulation dot1Q 20','Le numéro doit être celui du VLAN.']],
    v:{b:[cB('r','R-DUVAL (après correction)',SUBS)]}},
   {inj:'Sur SW-DUVAL : <code>interface g0/1</code> puis <code>switchport mode access</code>.',fix:[['interface g0/1','Lien vers le routeur.'],['switchport mode trunk','Il doit transporter les trois VLAN.']],
    v:{b:[vB('sw','SW-DUVAL (après correction)',[tr('g0/1')])]}},
   {inj:'Sur PC-BUR2 : passerelle <code>10.0.10.254</code>.',fix:[['PC-BUR2 › IP Configuration','Default Gateway : 10.0.20.254.']],
    v:{b:[pB('PC-BUR2 : ipconfig, puis ping 10.0.10.1',[{k:'pcs',L:PCS,all:false},png('10.0.10.1',{need:1})])]}}],
  consigne:`<p>Applique la panne, referme le cadre. Symptôme : « un poste (ou tout un service) ne joint plus les autres services ». Délimite par des pings (même VLAN ? passerelle ? autre VLAN ?), trouve, corrige.</p>`,
  ind:[`Si un poste joint son voisin mais pas sa passerelle, le problème est entre le switch et le routeur (trunk, sous-interface). S’il joint sa passerelle mais pas les autres VLAN, regarde le PC.`,
   `Commandes utiles : ipconfig (PC), show vlan brief (switch : où est G0/1 ?), show running-config sur le routeur (encapsulation).`,
   `<code>ipconfig</code> · <code>show vlan brief</code> · <code>show running-config | section interface</code> → corrige la ligne qui ne correspond pas au plan`],
  solIntro:'Méthode : ping voisin → ping passerelle → ping autre VLAN ; le premier qui échoue désigne la zone (PC, trunk ou sous-interface).',
  test:`Tous les pings entre VLAN répondent à nouveau.`}],
 memo:[{h:'Switch',c:[['vlan N · name NOM','VLAN.'],['switchport mode access · switchport access vlan N','Port de PC.'],['interface g0/1 · switchport mode trunk','Lien vers le routeur.']]},
  {h:'Routeur',c:[['interface g0/0 · no shutdown','Interface physique, sans adresse.'],['interface g0/0.N · encapsulation dot1Q N · ip address … ','Une passerelle par VLAN.']]},
  {h:'Diagnostic',c:[['show vlan brief','G0/1 absent = trunk.'],['show ip interface brief','Sous-interfaces up / up ?'],['ipconfig','Passerelle du PC.']]}]}})(),

/* =====================================================================
   3 · Deux switchs reliés par un trunk
   ===================================================================== */
(()=>{const PCS=[['PC-ACC1','192.168.10.11',M24,'192.168.10.254'],['PC-ACC2','192.168.10.12',M24,'192.168.10.254'],['PC-SOIN1','192.168.20.11',M24,'192.168.20.254'],['PC-SOIN2','192.168.20.12',M24,'192.168.20.254']];
 const VL=[vl(10,'ACCUEIL'),vl(20,'SOINS')],PO=[acc(['fa0/1'],10),acc(['fa0/11'],20)];
 return{titre:'Exo 3 : deux switchs, un trunk et le routeur',
 contexte:`<p><strong>Clinique vétérinaire Arnaud</strong> (fictive), sur deux niveaux. L’accueil (VLAN 10) et les salles de soins (VLAN 20) ont des postes au rez-de-chaussée ET à l’étage. Les deux switchs sont reliés par un seul câble ; le routeur est branché sur le switch du rez-de-chaussée.</p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>VLAN</th><th>Réseau</th><th>RDC (SW-RDC)</th><th>Étage (SW-ETAGE)</th><th>Passerelle</th></tr>
<tr><td>10 ACCUEIL</td><td>192.168.10.0/24</td><td>Fa0/1 PC-ACC1 .11</td><td>Fa0/1 PC-ACC2 .12</td><td>192.168.10.254</td></tr>
<tr><td>20 SOINS</td><td>192.168.20.0/24</td><td>Fa0/11 PC-SOIN1 .11</td><td>Fa0/11 PC-SOIN2 .12</td><td>192.168.20.254</td></tr></table></div>`,
 topo:`        [R-ARNAUD] 1941
             | G0/0
             | G0/2
         [SW-RDC] ──G0/1──────G0/1── [SW-ETAGE]
        Fa0/1  Fa0/11              Fa0/1   Fa0/11
      PC-ACC1  PC-SOIN1          PC-ACC2  PC-SOIN2
      VLAN 10  VLAN 20           VLAN 10  VLAN 20`,
 steps:[
 {id:'vlan',titre:'Les mêmes VLAN sur les deux switchs',min:14,
  notion:'VLAN sur plusieurs switchs (fiche VLAN, partie 2 § 2)',
  obj:'Créer les VLAN et placer les ports, sur chaque switch.',
  consigne:`<p>Nomme les switchs <code>SW-RDC</code> et <code>SW-ETAGE</code>. Sur <strong>chacun</strong>, crée les VLAN 10 <code>ACCUEIL</code> et 20 <code>SOINS</code>, et place Fa0/1 et Fa0/11 dans leur VLAN. Sauvegarde les deux.</p>`,
  ind:[`Chaque switch a sa propre liste de VLAN : un VLAN qui n’existe pas sur un switch n’y passe pas, même par un trunk.`,
   `Fais exactement la même configuration sur les deux switchs (seul le nom change).`,
   `Sur chaque switch : <code>vlan 10</code> → <code>name ACCUEIL</code> · <code>vlan 20</code> → <code>name SOINS</code> · <code>interface fa0/11</code> → <code>switchport mode access</code> → <code>switchport access vlan __</code>`],
  sol:['SW-RDC','SW-ETAGE'].map(h=>({h:'Sur '+h,d:h,c:[[`hostname ${h}`,''],['vlan 10 · name ACCUEIL',''],['vlan 20 · name SOINS',''],['interface fa0/1 · switchport mode access · switchport access vlan 10',''],['interface fa0/11 · switchport mode access · switchport access vlan 20',''],['end · copy running-config startup-config','']]})),
  test:`<code>show vlan brief</code> sur chaque switch : ACCUEIL avec Fa0/1, SOINS avec Fa0/11.`,
  v:{b:[vB('s1','SW-RDC',[HOST,...VL,...PO,SAVE]),vB('s2','SW-ETAGE',[HOST,...VL,...PO,SAVE])]}},
 {id:'trunk',titre:'Le trunk entre les deux switchs',min:10,
  notion:'Trunk 802.1Q entre deux switchs (fiche VLAN, partie 2 § 3)',
  obj:'Faire passer les deux VLAN d’un étage à l’autre par un seul câble.',
  consigne:`<p>Relie SW-RDC G0/1 à SW-ETAGE G0/1 (câble croisé, ou droit : les 2960 s’adaptent) et configure ce lien des deux côtés pour qu’il transporte les deux VLAN.</p>`,
  ind:[`Un seul câble pour deux VLAN : il faut étiqueter les trames.`,
   `La même commande de mode, sur G0/1, des deux côtés.`,
   `<code>interface g0/1</code> → <code>switchport mode _____</code> (sur SW-RDC et sur SW-ETAGE)`],
  sol:['SW-RDC','SW-ETAGE'].map(h=>({h:'Sur '+h,d:h,c:[['interface g0/1 · switchport mode trunk','Lien inter-switchs : il transporte tous les VLAN.'],['end · copy running-config startup-config','']]})),
  test:`<code>show interfaces trunk</code> (bonus) ou <code>show vlan brief</code> : G0/1 n’apparaît plus dans un VLAN.`,
  v:{b:[cB('s1','SW-RDC',[tr('g0/1')]),cB('s2','SW-ETAGE',[tr('g0/1')])]}},
 {id:'test1',titre:'Test d’un étage à l’autre',min:8,
  notion:'Un VLAN = un domaine de diffusion, même sur plusieurs switchs',
  obj:'Prouver qu’un même VLAN fonctionne sur les deux switchs, et que les VLAN restent séparés.',
  consigne:`<p>Configure les 4 PC. Depuis PC-ACC1 : ping vers PC-ACC2 (à l’étage, même VLAN : doit répondre) et vers PC-SOIN1 (autre VLAN, pas encore de routage : doit échouer).</p>`,
  ind:[`Deux postes du même VLAN sont dans le même réseau, quel que soit le switch : le trunk les relie.`,
   `IP Configuration › Static, puis ipconfig et les pings depuis PC-ACC1.`,
   `PC-ACC2 : <code>192.168.10.12</code> / <code>255.255.255.0</code> / <code>192.168.10.254</code> · PC-ACC1 : <code>ping 192.168.10.12</code>, <code>ping 192.168.20.11</code>`],
  sol:[{h:'Sur chaque PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])},{h:'Tests depuis PC-ACC1',c:[['ping 192.168.10.12','Réponse : le VLAN 10 traverse le trunk.'],['ping 192.168.20.11','Échec attendu : il faut un routeur entre deux VLAN.']]}],
  test:`Le ping vers PC-ACC2 répond ; celui vers PC-SOIN1 échoue (pour l’instant).`,
  v:{b:[pB('Les PC : ipconfig, puis les ping de PC-ACC1',[{k:'pcs',L:PCS},png('192.168.10.12',{need:1,s:'192.168.10.11',w:'Même VLAN sur deux switchs : vérifie le trunk G0/1 des deux côtés et que le VLAN 10 existe sur les deux switchs.'}),png('192.168.20.11',{x:false,s:'192.168.10.11',ok:'Deux VLAN, pas encore de routeur : c’est voulu.'})])]}},
 {id:'rtr',titre:'Le routeur pour relier les deux VLAN',min:16,
  notion:'Router-on-a-stick : trunk vers le routeur + sous-interfaces (fiche VLAN, partie 2 § 4)',
  obj:'Permettre aux deux VLAN de communiquer, sur les deux étages.',
  consigne:`<p>Relie R-ARNAUD G0/0 à SW-RDC G0/2. Côté switch, ce lien transporte les deux VLAN. Côté routeur (nom <code>R-ARNAUD</code>) : interface physique allumée, une sous-interface par VLAN avec la passerelle <code>.254</code>. Sauvegarde. Puis, depuis PC-ACC2 (étage), ping vers PC-SOIN1 (RDC).</p>`,
  ind:[`Même principe que l’exercice 2 ; seule différence : le lien vers le routeur part du port G0/2 du switch du rez-de-chaussée.`,
   `SW-RDC : G0/2 en trunk. R-ARNAUD : g0/0 no shutdown, puis g0/0.10 et g0/0.20 (encapsulation, puis adresse).`,
   `<code>interface g0/0.20</code> → <code>encapsulation dot1Q 20</code> → <code>ip address 192.168.20.254 255.255.255.0</code>`],
  sol:[{h:'Sur SW-RDC',d:'SW-RDC',c:[['interface g0/2 · switchport mode trunk','Lien vers le routeur.'],['end · copy running-config startup-config','']]},
   {h:'Sur R-ARNAUD',d:'R-ARNAUD',c:[['hostname R-ARNAUD',''],['interface g0/0 · no shutdown',''],['interface g0/0.10 · encapsulation dot1Q 10 · ip address 192.168.10.254 255.255.255.0',''],['interface g0/0.20 · encapsulation dot1Q 20 · ip address 192.168.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`Depuis PC-ACC2 : <code>ping 192.168.20.11</code> répond. Le paquet fait : étage → trunk → SW-RDC → trunk → routeur → retour.`,
  v:{b:[cB('s1','SW-RDC',[tr('g0/2')]),cB('r','R-ARNAUD',[HOST,up('g0/0'),sub('g0/0',10,'192.168.10.254',M24),sub('g0/0',20,'192.168.20.254',M24),SAVE]),pB('PC-ACC2 : ipconfig, puis ping 192.168.20.11',[{k:'pcs',L:PCS,all:false},png('192.168.20.11',{need:1})],{opt:true})]}},
 {id:'dep',titre:'Dépannage : l’étage ne suit plus',min:12,panne:true,
  notion:'Diagnostic sur deux switchs : show vlan brief, show interfaces trunk',
  obj:'Trouver pourquoi un poste de l’étage est isolé.',
  pannes:[
   {inj:'Sur SW-ETAGE : <code>no vlan 20</code>.',fix:[['vlan 20 · name SOINS','Recrée le VLAN : Fa0/11 y revient tout seul.']],
    v:{b:[vB('s2','SW-ETAGE (après correction)',[vl(20,'SOINS'),acc(['fa0/11'],20)],{what:'la sortie de show vlan brief'})]}},
   {inj:'Sur SW-ETAGE : <code>interface g0/1</code> puis <code>switchport mode access</code>.',fix:[['interface g0/1','Lien inter-switchs.'],['switchport mode trunk','']],
    v:{b:[cB('s2','SW-ETAGE (après correction)',[tr('g0/1')])]}},
   {inj:'Sur SW-ETAGE : <code>interface fa0/11</code> puis <code>switchport access vlan 10</code>.',fix:[['interface fa0/11','Port de PC-SOIN2.'],['switchport access vlan 20','']],
    v:{b:[vB('s2','SW-ETAGE (après correction)',[acc(['fa0/11'],20),acc(['fa0/1'],10)],{what:'la sortie de show vlan brief'})]}}],
  consigne:`<p>Applique la panne, referme le cadre. Symptôme : « un ou plusieurs postes de l’étage ne joignent plus leurs collègues du rez-de-chaussée ». Trouve et corrige.</p>`,
  ind:[`La panne est à l’étage. Compare ce que montre SW-ETAGE avec SW-RDC : VLAN présents, port des PC, état du lien G0/1.`,
   `show vlan brief sur SW-ETAGE : un VLAN manque ? un port dans le mauvais VLAN ? G0/1 apparaît dans un VLAN (donc en access) ?`,
   `<code>show vlan brief</code> → <code>vlan 20</code> / <code>switchport access vlan 20</code> / <code>switchport mode trunk</code> selon ce que tu vois`],
  solIntro:'Méthode : ping depuis l’étage → show vlan brief sur SW-ETAGE, comparé à SW-RDC → la différence est la panne.',
  test:`PC-SOIN2 joint PC-SOIN1, et PC-ACC2 joint PC-ACC1.`}],
 memo:[{h:'Plusieurs switchs',c:[['vlan N sur CHAQUE switch','Un VLAN absent ne passe pas.'],['interface g0/1 · switchport mode trunk (des deux côtés)','Lien inter-switchs.']]},
  {h:'Routeur',c:[['G0/2 du switch en trunk vers le routeur',''],['interface g0/0.N · encapsulation dot1Q N · ip address …','']]}]}})(),

/* =====================================================================
   4 · Découpage VLSM et routage statique
   ===================================================================== */
(()=>{const PCS=[['PC-SIEGE','10.50.0.1','255.255.255.128','10.50.0.126'],['PC-DEPOT','10.50.0.129','255.255.255.192','10.50.0.190']];
 const RS=[HOST,ip('g0/0','10.50.0.126','255.255.255.128','LAN Siège'),ip('s0/0/0','10.50.0.193',M30,'liaison'),ln('if:s0/0/0','clock rate *',{lab:'clock rate sur S0/0/0 (côté DCE)',w:'R-SIEGE est côté DCE : c’est lui qui donne l’horloge de la liaison série. Sans clock rate, la liaison reste down.',fix:'interface s0/0/0 · clock rate 64000'}),up('g0/0'),up('s0/0/0')];
 const RD=[HOST,ip('g0/0','10.50.0.190','255.255.255.192','LAN Dépôt'),ip('s0/0/0','10.50.0.194',M30,'liaison'),up('g0/0'),up('s0/0/0')];
 return{titre:'Exo 4 : découpage VLSM et routage statique',
 contexte:`<p><strong>Transports Mercier</strong> (fictif) : un siège (100 postes) et un dépôt (50 postes), reliés par une liaison série. Le fournisseur a donné le bloc <code>10.50.0.0/24</code>.</p>
<p>Règle : les sous-réseaux se suivent, du plus grand au plus petit ; la passerelle d’un LAN = <strong>dernière</strong> adresse utilisable ; le PC = première. R-SIEGE est côté DCE.</p>`,
 topo:`  PC-SIEGE ── [SW] ── G0/0 [R-SIEGE] S0/0/0 (DCE) ═══ S0/0/0 [R-DEPOT] G0/0 ── [SW] ── PC-DEPOT
   (100 postes)                    liaison série /30                     (50 postes)`,
 steps:[
 {id:'calc',titre:'Calculer le plan d’adressage (VLSM)',min:12,
  notion:'VLSM : sous-réseaux de tailles différentes, liaison point à point en /30 (TP Initiation réseau 2)',
  obj:'Trouver masques, réseaux, passerelles et adresses de la liaison.',
  consigne:`<p>Sur papier : pour le LAN Siège (100 postes), le LAN Dépôt (50 postes) et la liaison série (2 adresses), donne le réseau, le masque, la première et la dernière adresse utilisable et le broadcast. Réponds ensuite aux questions de « Vérifier ma réponse ».</p>`,
  ind:[`Pour chaque besoin : le plus petit bloc dont le nombre d’adresses utilisables (2<sup>n</sup> − 2) suffit. On commence par le plus grand.`,
   `100 postes → 128 adresses (126 utilisables). 50 → 64 (62). 2 → 4 (2). Chaque réseau commence juste après le broadcast du précédent.`,
   `Siège : 10.50.0.0 /<b>__</b> (masque 255.255.255.<b>___</b>) · Dépôt : 10.50.0.<b>___</b> /26 · Liaison : 10.50.0.<b>___</b> /30`],
  sol:[{h:'Plan d’adressage',c:[['LAN Siège : 10.50.0.0/25 · masque 255.255.255.128','Utilisables .1 à .126, broadcast .127. Passerelle R-SIEGE G0/0 = 10.50.0.126 ; PC-SIEGE = 10.50.0.1.'],
   ['LAN Dépôt : 10.50.0.128/26 · masque 255.255.255.192','Utilisables .129 à .190, broadcast .191. Passerelle R-DEPOT G0/0 = 10.50.0.190 ; PC-DEPOT = 10.50.0.129.'],
   ['Liaison : 10.50.0.192/30 · masque 255.255.255.252','Utilisables .193 et .194, broadcast .195. R-SIEGE S0/0/0 = .193 ; R-DEPOT S0/0/0 = .194.']]}],
  test:`Pour chaque adresse : (adresse) ET (masque) = adresse réseau de son sous-réseau, et aucun chevauchement entre les trois sous-réseaux.`,
  v:{intro:'Réponds aux questions : chacune est corrigée avec son explication.',quiz:[
   {q:'Quel masque pour le LAN Siège (100 postes) ?',o:['255.255.255.0','255.255.255.128','255.255.255.192','255.255.255.224'],a:1,w:'/25 = 128 adresses, 126 utilisables : le plus petit bloc qui suffit pour 100.'},
   {q:'Broadcast du LAN Siège 10.50.0.0/25 ?',o:['10.50.0.126','10.50.0.255','10.50.0.127','10.50.0.128'],a:2,w:'Le bloc va de .0 à .127 : .127 est la dernière adresse, le broadcast.'},
   {q:'Réseau du LAN Dépôt (juste après le Siège) ?',o:['10.50.0.128/26','10.50.0.64/26','10.50.0.127/26','10.50.0.192/26'],a:0,w:'Il commence juste après le broadcast du Siège (.127) : .128. Un /26 (62 utilisables) suffit pour 50 postes.'},
   {q:'Passerelle du LAN Dépôt (dernière utilisable) ?',o:['10.50.0.191','10.50.0.254','10.50.0.129','10.50.0.190'],a:3,w:'.128 à .191 : .191 est le broadcast, donc la dernière utilisable est .190.'},
   {q:'Adresses de la liaison série 10.50.0.192/30 ?',o:['.192 et .193','.193 et .194','.194 et .195','.193 à .198'],a:1,w:'Un /30 a 4 adresses : .192 (réseau), .193 et .194 (utilisables), .195 (broadcast).'}]}},
 {id:'intf',titre:'Câbler et adresser les deux routeurs',min:15,
  notion:'Interfaces Ethernet et série, clock rate côté DCE (doc « Configuration de base d’un routeur Cisco »)',
  obj:'Mettre en place les deux LAN et la liaison série.',
  consigne:`<p>Ajoute un module <strong>HWIC-2T</strong> à chaque 1941 (routeur éteint). Câble la liaison avec « Serial DCE » en cliquant d’abord sur R-SIEGE. Nomme les routeurs <code>R-SIEGE</code> et <code>R-DEPOT</code>, adresse G0/0 et S0/0/0 selon ton plan, horloge <code>64000</code> côté DCE, allume tout.</p>`,
  ind:[`Chaque interface : adresse + masque du plan, puis no shutdown. Sur une liaison série, le côté DCE fournit l’horloge.`,
   `R-SIEGE : g0/0 et s0/0/0 (+ clock rate). R-DEPOT : g0/0 et s0/0/0. Vérifie le côté DCE avec show controllers s0/0/0.`,
   `<code>interface s0/0/0</code> → <code>ip address 10.50.0.193 255.255.255.___</code> → <code>clock rate _____</code> → <code>no shutdown</code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['hostname R-SIEGE',''],['interface g0/0 · ip address 10.50.0.126 255.255.255.128 · no shutdown','Passerelle du LAN Siège.'],['interface s0/0/0 · ip address 10.50.0.193 255.255.255.252 · clock rate 64000 · no shutdown','Côté DCE : il donne l’horloge.']]},
   {h:'Sur R-DEPOT',d:'R-DEPOT',c:[['hostname R-DEPOT',''],['interface g0/0 · ip address 10.50.0.190 255.255.255.192 · no shutdown','Passerelle du LAN Dépôt.'],['interface s0/0/0 · ip address 10.50.0.194 255.255.255.252 · no shutdown','Côté DTE : pas de clock rate.']]}],
  test:`<code>show ip interface brief</code> sur chaque routeur : G0/0 et S0/0/0 <strong>up / up</strong>. Depuis R-SIEGE : <code>ping 10.50.0.194</code> répond.`,
  v:{b:[cB('rs','R-SIEGE',RS),cB('rd','R-DEPOT',RD)]}},
 {id:'static',titre:'Routes statiques',min:13,
  notion:'Routes statiques et route par défaut, lecture de show ip route (cours Les routeurs)',
  obj:'Apprendre à chaque routeur le réseau qu’il ne connaît pas.',
  consigne:`<p>R-SIEGE : une route statique vers le LAN Dépôt. R-DEPOT est un site « en bout de ligne » : une <strong>route par défaut</strong> vers R-SIEGE suffit. Sauvegarde les deux.</p>`,
  ind:[`Un routeur connaît seulement ses réseaux directement connectés (lignes C). Pour un réseau lointain : réseau + masque + prochain saut (l’adresse du voisin sur la liaison).`,
   `Route par défaut = réseau 0.0.0.0, masque 0.0.0.0 : « tout ce que je ne connais pas, envoie-le là ».`,
   `R-SIEGE : <code>ip route 10.50.0.128 255.255.255.___ 10.50.0.___</code> · R-DEPOT : <code>ip route 0.0.0.0 0.0.0.0 10.50.0.___</code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['ip route 10.50.0.128 255.255.255.192 10.50.0.194','Vers le LAN Dépôt, par R-DEPOT (.194).'],['end · copy running-config startup-config','']]},
   {h:'Sur R-DEPOT',d:'R-DEPOT',c:[['ip route 0.0.0.0 0.0.0.0 10.50.0.193','Route par défaut vers R-SIEGE (.193).'],['end · copy running-config startup-config','']]}],
  test:`<code>show ip route</code> : R-SIEGE a une ligne <code>S 10.50.0.128/26 [1/0] via 10.50.0.194</code> ; R-DEPOT a <code>S* 0.0.0.0/0 [1/0] via 10.50.0.193</code>.`,
  v:{b:[cB('rs','R-SIEGE',[rte('10.50.0.128','255.255.255.192','10.50.0.194',{lab:'Route vers le LAN Dépôt'}),SAVE]),cB('rd','R-DEPOT',[rte('0.0.0.0','0.0.0.0','10.50.0.193',{lab:'Route par défaut'}),SAVE])]}},
 {id:'test',titre:'Adresser les PC et tester',min:10,
  notion:'ping, lecture de show ip route',
  obj:'Prouver que les deux sites communiquent.',
  consigne:`<p>Configure PC-SIEGE et PC-DEPOT (première adresse de leur LAN, passerelle = le routeur). Ping de l’un vers l’autre. Colle aussi <code>show ip route</code> de R-SIEGE.</p>`,
  ind:[`Attention aux masques : ce ne sont pas des /24 !`,
   `PC-SIEGE : 10.50.0.1 /25 ; PC-DEPOT : 10.50.0.129 /26.`,
   `PC-DEPOT : <code>10.50.0.129</code> / <code>255.255.255.___</code> / <code>10.50.0.190</code> · <code>ping 10.50.0.1</code>`],
  sol:[{h:'Sur les PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])},{h:'Tests',c:[['PC-SIEGE : ping 10.50.0.129','Réponse.'],['R-SIEGE : show ip route','C pour ses deux réseaux, S pour le Dépôt.']]}],
  test:`Le ping traverse la liaison série. Dans show ip route de R-SIEGE : 2 lignes C et 1 ligne S.`,
  v:{b:[pB('Les PC : ipconfig, puis ping',[{k:'pcs',L:PCS},png('10.50.0.129',{need:1,s:'10.50.0.1'})]),rB('rt','R-SIEGE : show ip route',[rt('C','10.50.0.0'),rt('S','10.50.0.128')],{opt:true})]}},
 {id:'dep',titre:'Dépannage : le dépôt est coupé',min:10,panne:true,
  notion:'Diagnostic de routage : show ip interface brief, show ip route, ipconfig',
  obj:'Trouver la cause en suivant le paquet.',
  pannes:[
   {inj:'Sur R-SIEGE : <code>no ip route 10.50.0.128 255.255.255.192 10.50.0.194</code> puis <code>ip route 10.50.0.128 255.255.255.192 10.50.0.193</code>.',fix:[['no ip route 10.50.0.128 255.255.255.192 10.50.0.193','Retire la mauvaise route (prochain saut = sa propre adresse).'],['ip route 10.50.0.128 255.255.255.192 10.50.0.194','Le prochain saut est le VOISIN.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[rte('10.50.0.128','255.255.255.192','10.50.0.194'),ln('g','ip route 10.50.0.128 255.255.255.192 10.50.0.193',{no:true,lab:'Mauvaise route encore présente',w:'Retire-la : le prochain saut ne peut pas être ta propre adresse.'})])]}},
   {inj:'Sur R-SIEGE : <code>interface s0/0/0</code> puis <code>no clock rate</code>.',fix:[['interface s0/0/0','Côté DCE.'],['clock rate 64000','Sans horloge, la liaison reste down.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[RS[3],up('s0/0/0')])]}},
   {inj:'Sur PC-DEPOT : masque <code>255.255.255.0</code>.',fix:[['PC-DEPOT › IP Configuration','Masque 255.255.255.192 (/26).']],
    v:{b:[pB('PC-DEPOT : ipconfig, puis ping 10.50.0.1',[{k:'pcs',L:PCS,all:false},png('10.50.0.1',{need:1})])]}}],
  consigne:`<p>Applique la panne, referme. Symptôme : « au dépôt, plus rien ne passe vers le siège ». Suis le paquet : PC → sa passerelle → la liaison → l’autre routeur → la route retour.</p>`,
  ind:[`Avec un mauvais masque /24, PC-DEPOT croit que 10.50.0.1 est dans son propre réseau : il ne passe plus par sa passerelle.`,
   `show ip interface brief (liaison up ?), show ip route (bon prochain saut ?), show controllers s0/0/0 (horloge ?), ipconfig (masque ?).`,
   `Liaison down → <code>clock rate 64000</code> · route fausse → <code>no ip route …</code> puis la bonne · masque → IP Configuration`],
  solIntro:'Méthode : ping de proche en proche (passerelle, liaison, LAN distant), puis show ip interface brief et show ip route sur chaque routeur.',
  test:`PC-DEPOT joint PC-SIEGE.`}],
 memo:[{h:'VLSM',c:[['/25 = 126 · /26 = 62 · /27 = 30 · /30 = 2','Hôtes utilisables (2^n − 2).'],['Du plus grand au plus petit','Chaque réseau commence après le broadcast du précédent.']]},
  {h:'Routeurs',c:[['clock rate 64000','Côté DCE seulement.'],['ip route RÉSEAU MASQUE PROCHAIN_SAUT','Route statique.'],['ip route 0.0.0.0 0.0.0.0 PROCHAIN_SAUT','Route par défaut (site en bout de ligne).'],['show ip route','C = connecté, S = statique, S* = par défaut.']]}]}})(),

/* =====================================================================
   5 · OSPF sur trois routeurs
   ===================================================================== */
(()=>{const PCS=[['PC-CENTRE','172.16.1.1',M24,'172.16.1.254'],['PC-NORD','172.16.2.1',M24,'172.16.2.254'],['PC-SUD','172.16.3.1',M24,'172.16.3.254']];
 const IC=[ip('g0/0','172.16.1.254',M24,'LAN'),ip('s0/0/0','10.0.0.1',M30,'vers R-NORD'),ip('s0/0/1','10.0.0.5',M30,'vers R-SUD'),ln('if:s0/0/0','clock rate *',{lab:'clock rate sur S0/0/0 (DCE)',fix:'interface s0/0/0 · clock rate 64000'}),ln('if:s0/0/1','clock rate *',{lab:'clock rate sur S0/0/1 (DCE)',fix:'interface s0/0/1 · clock rate 64000'}),up('g0/0'),up('s0/0/0'),up('s0/0/1')];
 const IN=[ip('g0/0','172.16.2.254',M24,'LAN'),ip('s0/0/0','10.0.0.2',M30,'vers R-CENTRE'),ip('g0/1','10.0.0.9',M30,'vers R-SUD'),up('g0/0'),up('s0/0/0'),up('g0/1')];
 const IS=[ip('g0/0','172.16.3.254',M24,'LAN'),ip('s0/0/0','10.0.0.6',M30,'vers R-CENTRE'),ip('g0/1','10.0.0.10',M30,'vers R-NORD'),up('g0/0'),up('s0/0/0'),up('g0/1')];
 const o=(a,n,w,l)=>cov('ospf',a,n,w,{area:'0',lab:l});
 const OC=[o('172.16.1.254','172.16.1.0','0.0.0.255','LAN Centre'),o('10.0.0.1','10.0.0.0','0.0.0.3','Liaison Centre–Nord'),o('10.0.0.5','10.0.0.4','0.0.0.3','Liaison Centre–Sud')];
 const ON=[o('172.16.2.254','172.16.2.0','0.0.0.255','LAN Nord'),o('10.0.0.2','10.0.0.0','0.0.0.3','Liaison Centre–Nord'),o('10.0.0.9','10.0.0.8','0.0.0.3','Liaison Nord–Sud')];
 const OS=[o('172.16.3.254','172.16.3.0','0.0.0.255','LAN Sud'),o('10.0.0.6','10.0.0.4','0.0.0.3','Liaison Centre–Sud'),o('10.0.0.10','10.0.0.8','0.0.0.3','Liaison Nord–Sud')];
 const net=(n,w)=>[`network ${n} ${w} area 0`,''];
 return{titre:'Exo 5 : OSPF sur trois routeurs en triangle',
 contexte:`<p><strong>Médiathèques du Val</strong> (fictives) : trois sites reliés en triangle, pour qu’une liaison coupée ne coupe pas un site. Le routage doit s’adapter tout seul : OSPF, zone 0.</p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>Lien</th><th>Réseau</th><th>Adresses</th></tr>
<tr><td>LAN Centre / Nord / Sud (G0/0)</td><td>172.16.1.0/24 · 172.16.2.0/24 · 172.16.3.0/24</td><td>routeur .254, PC .1</td></tr>
<tr><td>R-CENTRE S0/0/0 (DCE) – R-NORD S0/0/0</td><td>10.0.0.0/30</td><td>.1 – .2</td></tr>
<tr><td>R-CENTRE S0/0/1 (DCE) – R-SUD S0/0/0</td><td>10.0.0.4/30</td><td>.5 – .6</td></tr>
<tr><td>R-NORD G0/1 – R-SUD G0/1</td><td>10.0.0.8/30</td><td>.9 – .10</td></tr></table></div>`,
 topo:`                 PC-CENTRE
                     |
                 [R-CENTRE]
          S0/0/0 (DCE)  S0/0/1 (DCE)
              /              \\
         S0/0/0              S0/0/0
       [R-NORD] G0/1 ──── G0/1 [R-SUD]
           |                    |
        PC-NORD              PC-SUD`,
 steps:[
 {id:'intf',titre:'Adresser les trois routeurs',min:18,
  notion:'Interfaces Ethernet et série, clock rate côté DCE',
  obj:'Mettre en place les 3 LAN et les 3 liaisons.',
  consigne:`<p>Module HWIC-2T sur chaque routeur. Câble selon le schéma (R-CENTRE côté DCE sur ses deux liaisons série, câble droit entre R-NORD et R-SUD). Nomme <code>R-CENTRE</code>, <code>R-NORD</code>, <code>R-SUD</code>, adresse toutes les interfaces du tableau, horloge <code>64000</code> côté DCE, allume tout. Configure les PC.</p>`,
  ind:[`9 interfaces au total : adresse + masque + no shutdown. Les deux interfaces série de R-CENTRE sont DCE : clock rate sur les deux.`,
   `Avance routeur par routeur et vérifie avec show ip interface brief avant de passer au suivant ; chaque liaison doit répondre au ping (ex. R-CENTRE : ping 10.0.0.2).`,
   `R-NORD : <code>interface g0/1</code> → <code>ip address 10.0.0.9 255.255.255.252</code> → <code>no shutdown</code>`],
  sol:[{h:'Sur R-CENTRE',d:'R-CENTRE',c:[['hostname R-CENTRE',''],['interface g0/0 · ip address 172.16.1.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.1 255.255.255.252 · clock rate 64000 · no shutdown',''],['interface s0/0/1 · ip address 10.0.0.5 255.255.255.252 · clock rate 64000 · no shutdown','']]},
   {h:'Sur R-NORD',d:'R-NORD',c:[['hostname R-NORD',''],['interface g0/0 · ip address 172.16.2.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.2 255.255.255.252 · no shutdown',''],['interface g0/1 · ip address 10.0.0.9 255.255.255.252 · no shutdown','']]},
   {h:'Sur R-SUD',d:'R-SUD',c:[['hostname R-SUD',''],['interface g0/0 · ip address 172.16.3.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.6 255.255.255.252 · no shutdown',''],['interface g0/1 · ip address 10.0.0.10 255.255.255.252 · no shutdown','']]},
   {h:'Sur les PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])}],
  test:`<code>show ip interface brief</code> : 3 lignes up / up par routeur. Chaque liaison répond au ping de bout en bout (10.0.0.2, 10.0.0.6, 10.0.0.10).`,
  v:{b:[cB('rc','R-CENTRE',[{k:'host',v:'R-CENTRE'},...IC]),cB('rn','R-NORD',[{k:'host',v:'R-NORD'},...IN]),cB('rsu','R-SUD',[{k:'host',v:'R-SUD'},...IS])]}},
 {id:'ospf',titre:'Activer OSPF',min:17,
  notion:'OSPF : router ospf, network + masque générique + area (fiche Routage dynamique § 6)',
  obj:'Faire annoncer tous les réseaux par OSPF, zone 0.',
  consigne:`<p>Sur chaque routeur : processus OSPF 1, et une ligne <code>network</code> par réseau connecté (masque générique, zone 0). Sauvegarde.</p>`,
  ind:[`OSPF n’annonce que les réseaux désignés par une ligne network, et ne cherche des voisins que sur ces interfaces.`,
   `Masque générique = 255.255.255.255 − masque : /24 → 0.0.0.255 ; /30 → 0.0.0.3. Tous dans area 0.`,
   `<code>router ospf 1</code> → <code>network 10.0.0.8 0.0.0.___ area 0</code> → <code>network 172.16.2.0 0.0.0.___ area 0</code>`],
  sol:[{h:'Sur R-CENTRE',d:'R-CENTRE',c:[['router ospf 1',''],net('172.16.1.0','0.0.0.255'),net('10.0.0.0','0.0.0.3'),net('10.0.0.4','0.0.0.3'),['end · copy running-config startup-config','']]},
   {h:'Sur R-NORD',d:'R-NORD',c:[['router ospf 1',''],net('172.16.2.0','0.0.0.255'),net('10.0.0.0','0.0.0.3'),net('10.0.0.8','0.0.0.3'),['end · copy running-config startup-config','']]},
   {h:'Sur R-SUD',d:'R-SUD',c:[['router ospf 1',''],net('172.16.3.0','0.0.0.255'),net('10.0.0.4','0.0.0.3'),net('10.0.0.8','0.0.0.3'),['end · copy running-config startup-config','']]},
   {h:'Bonus (hors cours)',c:[['passive-interface g0/0','Dans router ospf : pas d’annonces OSPF vers le LAN (aucun routeur à y trouver).']]}],
  test:`Des messages <code>%OSPF-5-ADJCHG … from LOADING to FULL</code> s’affichent quand deux voisins se trouvent.`,
  v:{b:[cB('rc','R-CENTRE',[...OC,SAVE]),cB('rn','R-NORD',[...ON,SAVE]),cB('rsu','R-SUD',[...OS,SAVE])]}},
 {id:'nbr',titre:'Vérifier voisins et routes',min:8,
  notion:'show ip ospf neighbor, show ip route (code O)',
  obj:'Prouver que chaque routeur a 2 voisins et connaît tous les réseaux.',
  consigne:`<p>Sur R-CENTRE : <code>show ip ospf neighbor</code> puis <code>show ip route</code>. Colle les deux sorties.</p>`,
  ind:[`Dans un triangle, chaque routeur a exactement deux voisins.`,
   `Voisins : état FULL. Routes apprises : lettre O dans show ip route.`,
   `<code>show ip ospf neighbor</code> (2 lignes FULL) · <code>show ip route</code> (lignes O vers 172.16.2.0, 172.16.3.0 et 10.0.0.8)`],
  sol:[{h:'Sur R-CENTRE',c:[['show ip ospf neighbor','2 voisins FULL (R-NORD et R-SUD).'],['show ip route','O 172.16.2.0/24, O 172.16.3.0/24, O 10.0.0.8/30.']]}],
  test:`2 voisins FULL ; 3 routes O.`,
  v:{b:[rB('rt','R-CENTRE : show ip ospf neighbor et show ip route',[{k:'nbr',p:'ospf',n:2},rt('O','172.16.2.0'),rt('O','172.16.3.0'),rt('O','10.0.0.8')],{what:'la sortie de show ip ospf neighbor et de show ip route',help:'Sur R-CENTRE (#) : <code>show ip ospf neighbor</code> puis <code>show ip route</code>, copie et colle ici.'})]}},
 {id:'redon',titre:'Test de redondance',min:9,
  notion:'Routage dynamique : recalcul automatique après une panne (fiche Routage dynamique § 7)',
  obj:'Voir OSPF contourner une liaison coupée.',
  consigne:`<p>PC-CENTRE : ping vers PC-NORD et PC-SUD. Puis sur R-CENTRE : <code>interface s0/0/0</code>, <code>shutdown</code>. Attends quelques secondes et refais le ping vers PC-NORD (et <code>tracert 172.16.2.1</code>) : il passe par R-SUD. Termine par <code>no shutdown</code>.</p>`,
  ind:[`Quand une liaison tombe, les voisins OSPF le voient et recalculent le meilleur chemin.`,
   `Avant la coupure, tracert passe par 10.0.0.2 ; après, par 10.0.0.6 puis 10.0.0.9.`,
   `<code>ping 172.16.2.1</code> · <code>tracert 172.16.2.1</code> · R-CENTRE : <code>interface s0/0/0</code> → <code>shutdown</code> … puis <code>no shutdown</code>`],
  sol:[{h:'Déroulé',c:[['PC-CENTRE : ping 172.16.2.1 · ping 172.16.3.1','Réponses.'],['R-CENTRE : interface s0/0/0 · shutdown','Coupe la liaison Centre–Nord.'],['PC-CENTRE : ping 172.16.2.1 · tracert 172.16.2.1','Répond encore, par R-SUD puis R-NORD.'],['R-CENTRE : interface s0/0/0 · no shutdown','Rétablit la liaison.']]}],
  test:`Pendant la coupure, le ping vers PC-NORD répond toujours et tracert montre le détour par R-SUD.`,
  v:{b:[pB('PC-CENTRE : ipconfig, puis tes ping',[{k:'pcs',L:PCS,all:false},png('172.16.2.1',{need:1,s:'172.16.1.1'}),png('172.16.3.1',{need:1,s:'172.16.1.1'})])]}},
 {id:'dep',titre:'Dépannage : un site n’est plus annoncé',min:8,panne:true,
  notion:'Diagnostic OSPF : show ip protocols, show ip ospf neighbor, show running-config',
  obj:'Trouver la ligne OSPF fautive.',
  pannes:[
   {inj:'Sur R-SUD : <code>router ospf 1</code>, <code>no network 10.0.0.4 0.0.0.3 area 0</code>, puis <code>network 10.0.0.4 0.0.0.3 area 1</code>.',fix:[['router ospf 1 · no network 10.0.0.4 0.0.0.3 area 1',''],['network 10.0.0.4 0.0.0.3 area 0','Les deux bouts d’un lien doivent être dans la même zone.']],
    v:{b:[cB('rsu','R-SUD (après correction)',OS)]}},
   {inj:'Sur R-NORD : <code>router ospf 1</code> puis <code>no network 172.16.2.0 0.0.0.255 area 0</code>.',fix:[['router ospf 1 · network 172.16.2.0 0.0.0.255 area 0','Le LAN Nord est de nouveau annoncé.']],
    v:{b:[cB('rn','R-NORD (après correction)',ON)]}},
   {inj:'Sur R-CENTRE : <code>interface s0/0/1</code> puis <code>shutdown</code>.',fix:[['interface s0/0/1 · no shutdown','Liaison Centre–Sud rallumée.']],
    v:{b:[cB('rc','R-CENTRE (après correction)',[up('s0/0/1')],{what:'la sortie de show ip interface brief',help:'Sur R-CENTRE : <code>show ip interface brief</code>, copie et colle ici.'})]}}],
  consigne:`<p>Applique la panne, referme. Symptôme : « un LAN n’est plus joignable » ou « on passe par un détour ». Compare les voisins et les routes des trois routeurs.</p>`,
  ind:[`Un voisin manque ? Regarde la zone et l’état de l’interface. Un réseau manque partout ? Le routeur qui le possède ne l’annonce plus.`,
   `show ip ospf neighbor (combien de voisins ?), show ip interface brief, show ip protocols (réseaux annoncés), show running-config | section ospf.`,
   `<code>show ip protocols</code> → la ligne network manquante ou dans la mauvaise area → <code>router ospf 1</code> → <code>network … area 0</code>`],
  solIntro:'Méthode : show ip ospf neighbor sur chaque routeur → le lien sans voisin ; show ip route → le réseau absent ; show ip protocols → la cause.',
  test:`Chaque routeur a de nouveau 2 voisins et 3 routes O.`}],
 memo:[{h:'OSPF',c:[['router ospf 1','Le numéro de processus est local.'],['network RÉSEAU MASQUE_GÉNÉRIQUE area 0','/24 → 0.0.0.255 · /30 → 0.0.0.3.'],['show ip ospf neighbor','Voisins FULL.'],['show ip route','O = appris par OSPF.'],['show ip protocols','Réseaux annoncés.']]}]}})(),

/* =====================================================================
   6 · EIGRP et route par défaut
   ===================================================================== */
(()=>{const PCS=[['PC-DIR','192.168.1.1',M24,'192.168.1.254'],['PC-SILO','192.168.2.1',M24,'192.168.2.254'],['PC-MAG','192.168.3.1',M24,'192.168.3.254']];
 const e=(a,n,w,l)=>cov('eigrp 10',a,n,w,{lab:l});
 const ED=[e('192.168.1.254','192.168.1.0','0.0.0.255','LAN Direction'),e('10.1.1.1','10.1.1.0','0.0.0.3','Liaison Direction–Silo'),e('10.1.1.5','10.1.1.4','0.0.0.3','Liaison Direction–Magasin')];
 const ES=[e('192.168.2.254','192.168.2.0','0.0.0.255','LAN Silo'),e('10.1.1.2','10.1.1.0','0.0.0.3','Liaison Direction–Silo')];
 const EM=[e('192.168.3.254','192.168.3.0','0.0.0.255','LAN Magasin'),e('10.1.1.6','10.1.1.4','0.0.0.3','Liaison Direction–Magasin')];
 const NAS=ln('rtr:eigrp 10','no auto-summary',{w:'Comme dans ta doc : sans elle, selon la version d’IOS, EIGRP résume les réseaux à leur classe.'});
 return{titre:'Exo 6 : EIGRP et route par défaut vers Internet',
 contexte:`<p><strong>Coopérative Terres d’Ouest</strong> (fictive) : la direction est reliée au silo et au magasin par deux liaisons série. La sortie Internet est à la direction ; comme dans ton TP HSRP/GLBP, Internet est simulé par une interface <strong>Loopback</strong>. Routage : EIGRP, numéro d’AS <code>10</code>.</p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>Interface</th><th>Adresse</th></tr>
<tr><td>R-DIRECTION G0/0 · R-SILO G0/0 · R-MAGASIN G0/0</td><td>192.168.1.254/24 · 192.168.2.254/24 · 192.168.3.254/24 (PC en .1)</td></tr>
<tr><td>R-DIRECTION S0/0/0 (DCE) – R-SILO S0/0/0</td><td>10.1.1.1/30 – 10.1.1.2/30</td></tr>
<tr><td>R-DIRECTION S0/0/1 (DCE) – R-MAGASIN S0/0/0</td><td>10.1.1.5/30 – 10.1.1.6/30</td></tr>
<tr><td>R-DIRECTION Loopback0 (« Internet »)</td><td>209.165.200.225/27</td></tr></table></div>`,
 topo:`                    Lo0 209.165.200.225/27 (« Internet »)
         PC-DIR ── G0/0 [R-DIRECTION]
                  S0/0/0 (DCE)    S0/0/1 (DCE)
                     |                 |
                  S0/0/0            S0/0/0
                 [R-SILO]          [R-MAGASIN]
                   G0/0              G0/0
                  PC-SILO           PC-MAG`,
 steps:[
 {id:'intf',titre:'Adresser les routeurs et la loopback',min:15,
  notion:'Interfaces, clock rate, interface Loopback (ton TP 2.4.3.4)',
  obj:'Mettre en place les liaisons, les LAN et « Internet ».',
  consigne:`<p>Modules HWIC-2T, câblage série avec R-DIRECTION côté DCE. Nomme les routeurs, adresse toutes les interfaces du tableau (horloge <code>64000</code> côté DCE), crée la Loopback0 sur R-DIRECTION. Configure les PC.</p>`,
  ind:[`Une loopback est une interface virtuelle, toujours active : pratique pour simuler un réseau sans câble.`,
   `interface loopback 0 puis ip address ; pas besoin de no shutdown. Les interfaces physiques, elles, doivent être allumées.`,
   `<code>interface loopback 0</code> → <code>ip address 209.165.200.225 255.255.255.___</code> (/27)`],
  sol:[{h:'Sur R-DIRECTION',d:'R-DIRECTION',c:[['hostname R-DIRECTION',''],['interface g0/0 · ip address 192.168.1.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.1.1.1 255.255.255.252 · clock rate 64000 · no shutdown',''],['interface s0/0/1 · ip address 10.1.1.5 255.255.255.252 · clock rate 64000 · no shutdown',''],['interface loopback 0 · ip address 209.165.200.225 255.255.255.224','« Internet » simulé (/27 = 255.255.255.224).']]},
   {h:'Sur R-SILO',d:'R-SILO',c:[['hostname R-SILO',''],['interface g0/0 · ip address 192.168.2.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.1.1.2 255.255.255.252 · no shutdown','']]},
   {h:'Sur R-MAGASIN',d:'R-MAGASIN',c:[['hostname R-MAGASIN',''],['interface g0/0 · ip address 192.168.3.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.1.1.6 255.255.255.252 · no shutdown','']]},
   {h:'Sur les PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])}],
  test:`<code>show ip interface brief</code> sur R-DIRECTION : G0/0, S0/0/0, S0/0/1 et Loopback0 up / up.`,
  v:{b:[cB('rd','R-DIRECTION',[HOST,ip('g0/0','192.168.1.254',M24,'LAN'),ip('s0/0/0','10.1.1.1',M30),ip('s0/0/1','10.1.1.5',M30),ip('lo0','209.165.200.225','255.255.255.224','« Internet »'),ln('if:s0/0/0','clock rate *',{lab:'clock rate S0/0/0 (DCE)',fix:'interface s0/0/0 · clock rate 64000'}),ln('if:s0/0/1','clock rate *',{lab:'clock rate S0/0/1 (DCE)',fix:'interface s0/0/1 · clock rate 64000'}),up('g0/0'),up('s0/0/0'),up('s0/0/1')]),
   cB('rs','R-SILO',[HOST,ip('g0/0','192.168.2.254',M24,'LAN'),ip('s0/0/0','10.1.1.2',M30),up('g0/0'),up('s0/0/0')]),cB('rm','R-MAGASIN',[HOST,ip('g0/0','192.168.3.254',M24,'LAN'),ip('s0/0/0','10.1.1.6',M30),up('g0/0'),up('s0/0/0')])]}},
 {id:'eigrp',titre:'Activer EIGRP (AS 10)',min:17,
  notion:'EIGRP : router eigrp, network + masque générique, no auto-summary (ta doc « Configuration EIGRP Cisco », TP 2.4.3.4)',
  obj:'Faire échanger les routes entre les trois routeurs.',
  consigne:`<p>Sur chaque routeur : EIGRP avec le numéro d’AS <code>10</code>, une ligne <code>network</code> (avec masque générique) par réseau connecté — <strong>sauf</strong> la loopback « Internet » —, et <code>no auto-summary</code>. Sauvegarde.</p>`,
  ind:[`Le numéro d’AS doit être le même partout : c’est lui qui fait que deux routeurs se reconnaissent comme voisins.`,
   `Comme OSPF : network + masque générique, mais sans area.`,
   `<code>router eigrp 10</code> → <code>network 192.168.2.0 0.0.0.255</code> → <code>network 10.1.1.0 0.0.0.3</code> → <code>no auto-summary</code>`],
  sol:[{h:'Sur R-DIRECTION',d:'R-DIRECTION',c:[['router eigrp 10',''],['network 192.168.1.0 0.0.0.255',''],['network 10.1.1.0 0.0.0.3',''],['network 10.1.1.4 0.0.0.3',''],['no auto-summary',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-SILO',d:'R-SILO',c:[['router eigrp 10 · network 192.168.2.0 0.0.0.255 · network 10.1.1.0 0.0.0.3 · no auto-summary',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-MAGASIN',d:'R-MAGASIN',c:[['router eigrp 10 · network 192.168.3.0 0.0.0.255 · network 10.1.1.4 0.0.0.3 · no auto-summary',''],['end · copy running-config startup-config','']]}],
  test:`Message <code>%DUAL-5-NBRCHANGE: IP-EIGRP 10: Neighbor 10.1.1.2 … is up: new adjacency</code> sur R-DIRECTION.`,
  v:{b:[cB('rd','R-DIRECTION',[...ED,NAS,SAVE]),cB('rs','R-SILO',[...ES,NAS,SAVE]),cB('rm','R-MAGASIN',[...EM,NAS,SAVE])]}},
 {id:'verif',titre:'Vérifier voisins et routes D',min:8,
  notion:'show ip eigrp neighbors, show ip route (code D, distance 90)',
  obj:'Prouver que les trois LAN sont connus partout.',
  consigne:`<p>Sur R-DIRECTION : <code>show ip eigrp neighbors</code> et <code>show ip route</code>. PC-SILO : ping vers PC-MAG.</p>`,
  ind:[`R-DIRECTION a deux voisins ; R-SILO et R-MAGASIN en ont un seul (R-DIRECTION).`,
   `Les routes EIGRP portent la lettre D et la distance administrative 90.`,
   `<code>show ip eigrp neighbors</code> → 10.1.1.2 et 10.1.1.6 · <code>show ip route</code> → D 192.168.2.0/24, D 192.168.3.0/24`],
  sol:[{h:'Sur R-DIRECTION',c:[['show ip eigrp neighbors','2 voisins.'],['show ip route','D 192.168.2.0/24 [90/…] via 10.1.1.2 ; D 192.168.3.0/24 via 10.1.1.6.']]},{h:'PC-SILO',c:[['ping 192.168.3.1','Réponse (via R-DIRECTION).']]}],
  test:`2 voisins, 2 routes D sur R-DIRECTION, ping Silo → Magasin OK.`,
  v:{b:[rB('rt','R-DIRECTION : show ip eigrp neighbors et show ip route',[{k:'nbr',p:'eigrp',n:2},rt('D','192.168.2.0'),rt('D','192.168.3.0')],{what:'la sortie de show ip eigrp neighbors et de show ip route',help:'Sur R-DIRECTION (#) : <code>show ip eigrp neighbors</code> puis <code>show ip route</code>, copie et colle ici.'}),pB('PC-SILO : ipconfig, puis ping 192.168.3.1',[{k:'pcs',L:PCS,all:false},png('192.168.3.1',{need:1})],{opt:true})]}},
 {id:'def',titre:'Route par défaut redistribuée',min:12,
  notion:'Route par défaut + redistribute static dans EIGRP (ton TP 2.4.3.4, partie 1)',
  obj:'Donner à tous les routeurs le chemin vers « Internet ».',
  consigne:`<p>Sur R-DIRECTION : une route par défaut qui sort par la Loopback0, puis fais-la annoncer par EIGRP aux autres routeurs. Vérifie sur R-SILO (<code>show ip route</code>) et teste depuis PC-SILO et PC-MAG : <code>ping 209.165.200.225</code>.</p>`,
  ind:[`Les routeurs du silo et du magasin ne connaissent pas 209.165.200.224/27. Plutôt que de leur écrire une route chacun, la direction leur « distribue » sa route par défaut.`,
   `Une route statique par défaut vers l’interface loopback 0, puis, dans router eigrp 10, la commande qui injecte les routes statiques.`,
   `<code>ip route 0.0.0.0 0.0.0.0 loopback0</code> · <code>router eigrp 10</code> → <code>redistribute ______</code> · R-SILO : <code>show ip route</code> → <code>D*EX 0.0.0.0/0</code>`],
  sol:[{h:'Sur R-DIRECTION',d:'R-DIRECTION',c:[['ip route 0.0.0.0 0.0.0.0 loopback0','Route par défaut : tout ce qui est inconnu part vers « Internet ».'],['router eigrp 10 · redistribute static','EIGRP annonce cette route statique aux voisins.'],['end · copy running-config startup-config','']]},
   {h:'Vérification',c:[['R-SILO : show ip route','D*EX 0.0.0.0/0 [170/…] via 10.1.1.1 : route externe (EX), distance 170.'],['PC-SILO : ping 209.165.200.225','Réponse.']]}],
  test:`R-SILO et R-MAGASIN ont une ligne <code>D*EX 0.0.0.0/0</code> ; les PC des trois sites joignent 209.165.200.225.`,
  v:{b:[cB('rd','R-DIRECTION',[rte('0.0.0.0','0.0.0.0',null,{ifc:'lo0',lab:'Route par défaut vers Loopback0'}),ln('rtr:eigrp 10','redistribute static',{w:'Sans elle, les autres routeurs ne reçoivent pas la route par défaut.'}),SAVE]),rB('rts','R-SILO : show ip route',[rt('D','0.0.0.0',{lab:'Route par défaut reçue par EIGRP (D*EX)'})]),pB('PC-SILO ou PC-MAG : ping 209.165.200.225',[png('209.165.200.225',{need:1})])]}},
 {id:'dep',titre:'Dépannage : un site isolé',min:8,panne:true,
  notion:'Diagnostic EIGRP : show ip eigrp neighbors, show ip protocols',
  obj:'Trouver pourquoi un routeur n’a plus de voisin ou n’annonce plus son LAN.',
  pannes:[
   {inj:'Sur R-MAGASIN : <code>no router eigrp 10</code>, puis <code>router eigrp 100</code>, <code>network 192.168.3.0 0.0.0.255</code>, <code>network 10.1.1.4 0.0.0.3</code>.',fix:[['no router eigrp 100','Mauvais numéro d’AS.'],['router eigrp 10 · network 192.168.3.0 0.0.0.255 · network 10.1.1.4 0.0.0.3 · no auto-summary','Le même AS que les voisins.']],
    v:{b:[cB('rm','R-MAGASIN (après correction)',[...EM,ln('g','router eigrp 100',{no:true,lab:'router eigrp 100 encore présent',w:'Supprime ce processus au mauvais numéro.',fix:'no router eigrp 100'})])]}},
   {inj:'Sur R-SILO : <code>router eigrp 10</code> puis <code>no network 192.168.2.0 0.0.0.255</code>.',fix:[['router eigrp 10 · network 192.168.2.0 0.0.0.255','Le LAN Silo est de nouveau annoncé.']],
    v:{b:[cB('rs','R-SILO (après correction)',ES)]}},
   {inj:'Sur R-MAGASIN : <code>router eigrp 10</code> puis <code>passive-interface s0/0/0</code>.',fix:[['router eigrp 10 · no passive-interface s0/0/0','Une interface passive n’envoie plus de « hello » : plus de voisin sur ce lien.']],
    v:{b:[cB('rm','R-MAGASIN (après correction)',[...EM,ln('rtr:eigrp 10','passive-interface s0/0/0',{no:true,lab:'passive-interface s0/0/0 encore présent',w:'Une interface passive n’établit pas de voisinage : retire-la sur la liaison vers R-DIRECTION.',fix:'router eigrp 10 · no passive-interface s0/0/0'})])]}}],
  consigne:`<p>Applique la panne, referme. Symptôme : « le silo (ou le magasin) ne joint plus les autres sites ni Internet ». Trouve et corrige.</p>`,
  ind:[`Plus de voisin : numéro d’AS différent, ou interface passive. Voisin présent mais LAN inconnu : ligne network manquante.`,
   `show ip eigrp neighbors (le voisin est-il là ?), show ip protocols (AS, réseaux annoncés, interfaces passives).`,
   `<code>show ip protocols</code> → « Routing Protocol is eigrp ___ » / « Passive Interface(s) » / « Routing for Networks »`],
  solIntro:'Méthode : show ip eigrp neighbors sur R-DIRECTION → le voisin manquant ; show ip protocols sur ce routeur → la cause.',
  test:`R-DIRECTION a de nouveau 2 voisins et les PC joignent 209.165.200.225.`}],
 memo:[{h:'EIGRP',c:[['router eigrp 10','Même AS sur tous les routeurs.'],['network RÉSEAU MASQUE_GÉNÉRIQUE','Réseaux annoncés.'],['no auto-summary','Comme dans ta doc.'],['show ip eigrp neighbors · show ip route (D = 90)','Vérifications.']]},
  {h:'Route par défaut',c:[['ip route 0.0.0.0 0.0.0.0 loopback0','Sur le routeur de sortie.'],['router eigrp 10 · redistribute static','Annoncée aux autres : D*EX (170).']]}]}})(),

/* =====================================================================
   7 · DHCP : serveur sur routeur et agent de relais
   ===================================================================== */
(()=>{const DH=[['PC du siège','192.168.10.0',M24,'192.168.10.254','192.168.10.5'],['PC de la cave','192.168.20.0',M24,'192.168.20.254','192.168.10.5']];
 const PS={k:'pool',name:'SIEGE',net:'192.168.10.0',m:M24,gw:'192.168.10.254',dns:'192.168.10.5'},PC={k:'pool',name:'CAVE',net:'192.168.20.0',m:M24,gw:'192.168.20.254',dns:'192.168.10.5'};
 const HLP=ln('if:g0/0',['ip helper-address 10.0.0.1','ip helper-address 192.168.10.254'],{lab:'Agent de relais sur G0/0 (ip helper-address)',w:'Sans relais, les demandes DHCP (diffusées) des PC de la cave s’arrêtent au routeur et n’atteignent jamais R-SIEGE.',fix:'interface g0/0 · ip helper-address 10.0.0.1'});
 return{titre:'Exo 7 : hors cours, DHCP sur routeur et agent de relais',hc:1,
 contexte:`<p><strong>Hors cours, facultatif</strong> : en cours, le DHCP se règle dans la fenêtre Services d’un serveur placé dans le réseau des PC (labs 7, 14 et 17). Ce lab montre la version Cisco tapée dans un routeur, seulement par curiosité.</p><p><strong>Fromagerie Bastide</strong> (fictive) : le siège et la cave d’affinage sont reliés par une liaison série. Un seul serveur DHCP, <strong>R-SIEGE</strong>, distribue les adresses des deux sites. Le serveur DNS de l’entreprise est <code>SRV-DNS</code>, 192.168.10.5 (adresse fixe).</p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>Réseau</th><th>Adresses</th><th>Réservé (non distribué)</th></tr>
<tr><td>LAN Siège 192.168.10.0/24</td><td>R-SIEGE G0/0 .254 · SRV-DNS .5</td><td>.1 à .20 et .254</td></tr>
<tr><td>LAN Cave 192.168.20.0/24</td><td>R-CAVE G0/0 .254</td><td>.1 à .20 et .254</td></tr>
<tr><td>Liaison 10.0.0.0/30</td><td>R-SIEGE S0/0/0 (DCE) .1 · R-CAVE S0/0/0 .2</td><td></td></tr></table></div>`,
 topo:` SRV-DNS .5 ─┐                                            ┌─ PC-CAVE1 (DHCP)
 PC-SIEGE1 ──[SW]── G0/0 [R-SIEGE] S0/0/0 (DCE) ═══ S0/0/0 [R-CAVE] G0/0 ──[SW]┤
 PC-SIEGE2 ─┘   (serveur DHCP)        10.0.0.0/30      (agent de relais)   └─ PC-CAVE2 (DHCP)`,
 steps:[
 {id:'intf',titre:'Interfaces et routes',min:14,
  notion:'Interfaces, routes statiques (cours Les routeurs)',
  obj:'Relier les deux sites.',
  consigne:`<p>Nomme <code>R-SIEGE</code> et <code>R-CAVE</code>, adresse les interfaces du tableau (horloge 64000 côté DCE). R-SIEGE : route statique vers le LAN Cave ; R-CAVE : route par défaut vers R-SIEGE. SRV-DNS : 192.168.10.5 /24, passerelle .254. Laisse les PC en DHCP.</p>`,
  ind:[`Avant le DHCP, le routage doit marcher : la réponse du serveur doit pouvoir revenir à la cave.`,
   `Même méthode que le lab 11 : interfaces, clock rate, ip route.`,
   `R-SIEGE : <code>ip route 192.168.20.0 255.255.255.0 10.0.0.2</code> · R-CAVE : <code>ip route 0.0.0.0 0.0.0.0 10.0.0.1</code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['hostname R-SIEGE',''],['interface g0/0 · ip address 192.168.10.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.1 255.255.255.252 · clock rate 64000 · no shutdown',''],['exit · ip route 192.168.20.0 255.255.255.0 10.0.0.2','Vers le LAN Cave.']]},
   {h:'Sur R-CAVE',d:'R-CAVE',c:[['hostname R-CAVE',''],['interface g0/0 · ip address 192.168.20.254 255.255.255.0 · no shutdown',''],['interface s0/0/0 · ip address 10.0.0.2 255.255.255.252 · no shutdown',''],['exit · ip route 0.0.0.0 0.0.0.0 10.0.0.1','Route par défaut vers le siège.']]},
   {h:'SRV-DNS',c:[['Desktop › IP Configuration : 192.168.10.5 / 255.255.255.0 / 192.168.10.254','Adresse fixe : un serveur ne doit pas changer d’adresse.']]}],
  test:`Depuis R-CAVE : <code>ping 192.168.10.5</code> répond.`,
  v:{b:[cB('rs','R-SIEGE',[HOST,ip('g0/0','192.168.10.254',M24),ip('s0/0/0','10.0.0.1',M30),up('g0/0'),up('s0/0/0'),rte('192.168.20.0',M24,'10.0.0.2',{lab:'Route vers le LAN Cave'})]),cB('rc','R-CAVE',[HOST,ip('g0/0','192.168.20.254',M24),ip('s0/0/0','10.0.0.2',M30),up('g0/0'),up('s0/0/0'),rte('0.0.0.0','0.0.0.0','10.0.0.1',{lab:'Route par défaut'})])]}},
 {id:'pool1',titre:'Pool DHCP du siège',min:12,
  notion:'DHCP sur routeur Cisco : exclusions, pool, passerelle (option 3), DNS (option 6) (fiches DHCP)',
  obj:'Distribuer automatiquement les adresses du LAN Siège.',
  consigne:`<p>Sur R-SIEGE : réserve 192.168.10.1 à .20 et .254, puis crée le pool <code>SIEGE</code> (réseau du LAN, passerelle, DNS 192.168.10.5). Sur PC-SIEGE1 : <code>ipconfig /renew</code>.</p>`,
  ind:[`Trois choses : ce qu’on ne distribue pas (exclusions, AVANT le pool), le réseau distribué, les options (passerelle, DNS).`,
   `Exclusions en configuration globale ; puis ip dhcp pool NOM (invite dhcp-config) avec network, default-router, dns-server.`,
   `<code>ip dhcp excluded-address 192.168.10.1 192.168.10.___</code> · <code>ip dhcp pool SIEGE</code> → <code>network …</code> → <code>default-router …</code> → <code>dns-server …</code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['ip dhcp excluded-address 192.168.10.1 192.168.10.20','Serveurs, imprimantes…'],['ip dhcp excluded-address 192.168.10.254','La passerelle.'],['ip dhcp pool SIEGE','Invite (dhcp-config)#.'],['network 192.168.10.0 255.255.255.0','Réseau distribué.'],['default-router 192.168.10.254','Option 3 : passerelle.'],['dns-server 192.168.10.5','Option 6 : DNS.']]}],
  test:`PC-SIEGE1 reçoit 192.168.10.21 (la première adresse libre), passerelle .254, DNS .5. <code>show ip dhcp binding</code> le liste.`,
  v:{b:[cB('rs','R-SIEGE',[{k:'excl',a:'192.168.10.1',b:'192.168.10.20'},{k:'excl',a:'192.168.10.254',lab:'Passerelle 192.168.10.254 exclue'},PS]),pB('PC-SIEGE1 : ipconfig /all',[{k:'pcs',dh:[DH[0]],all:false}],{opt:true})]}},
 {id:'relais',titre:'Pool de la cave et agent de relais',min:14,
  notion:'Agent de relais DHCP : le routeur transmet les demandes diffusées au serveur (fiches DHCP) ; commande ip helper-address',
  obj:'Servir aussi la cave, depuis le serveur du siège.',
  consigne:`<p>Sur R-SIEGE : réserve 192.168.20.1 à .20 et .254, crée le pool <code>CAVE</code> (passerelle 192.168.20.254, DNS 192.168.10.5). Sur R-CAVE : fais de G0/0 un agent de relais vers R-SIEGE. Sauvegarde les deux.</p>`,
  ind:[`Une demande DHCP est une diffusion : un routeur ne la transmet pas. Il faut lui dire de la relayer, en unicast, vers le serveur.`,
   `Le pool de la cave est sur R-SIEGE. Le relais se configure sur l’interface de R-CAVE qui reçoit les demandes (côté LAN Cave).`,
   `R-CAVE : <code>interface g0/0</code> → <code>ip helper-address 10.0.0.___</code>`],
  sol:[{h:'Sur R-SIEGE',d:'R-SIEGE',c:[['ip dhcp excluded-address 192.168.20.1 192.168.20.20',''],['ip dhcp excluded-address 192.168.20.254',''],['ip dhcp pool CAVE · network 192.168.20.0 255.255.255.0 · default-router 192.168.20.254 · dns-server 192.168.10.5','Passerelle = R-CAVE, pas R-SIEGE !'],['end · copy running-config startup-config','']]},
   {h:'Sur R-CAVE',d:'R-CAVE',c:[['interface g0/0 · ip helper-address 10.0.0.1','Relaie les demandes DHCP du LAN Cave vers R-SIEGE.'],['end · copy running-config startup-config','']]}],
  test:`Sur PC-CAVE1 : <code>ipconfig /renew</code> → 192.168.20.21, passerelle 192.168.20.254.`,
  v:{b:[cB('rs','R-SIEGE',[{k:'excl',a:'192.168.20.1',b:'192.168.20.20'},{k:'excl',a:'192.168.20.254',lab:'Passerelle 192.168.20.254 exclue'},PC,SAVE]),cB('rc','R-CAVE',[HLP,SAVE])]}},
 {id:'client',titre:'Vérifier sur les PC',min:10,
  notion:'ipconfig /all, /release, /renew ; échange DHCP (fiche DHCP débutants)',
  obj:'Prouver que chaque PC reçoit une configuration complète.',
  consigne:`<p>Sur les 4 PC : <code>ipconfig /renew</code> puis <code>ipconfig /all</code>. Depuis PC-CAVE1 : ping vers SRV-DNS (192.168.10.5). Sur R-SIEGE : <code>show ip dhcp binding</code>.</p>`,
  ind:[`ipconfig /all montre aussi le serveur DNS reçu.`,
   `Si un PC a 169.254.x.x : aucune réponse DHCP. Vérifie le relais, le pool et le routage.`,
   `<code>ipconfig /renew</code> → <code>ipconfig /all</code> → <code>ping 192.168.10.5</code>`],
  sol:[{h:'Résultat attendu',c:[['PC du siège : 192.168.10.21, .22 … / passerelle .254 / DNS 192.168.10.5',''],['PC de la cave : 192.168.20.21, .22 … / passerelle 192.168.20.254 / DNS 192.168.10.5',''],['R-SIEGE : show ip dhcp binding','4 baux.']]}],
  test:`Aucun PC en 169.254 ; PC-CAVE1 joint SRV-DNS.`,
  v:{b:[pB('Les PC : ipconfig /all, puis ping 192.168.10.5 depuis la cave',[{k:'pcs',dh:DH,all:false},png('192.168.10.5',{need:1})])]}},
 {id:'dep',titre:'Dépannage : la cave ne reçoit plus d’adresse',min:10,panne:true,
  notion:'Diagnostic DHCP : APIPA 169.254, ip helper-address, show ip dhcp binding',
  obj:'Trouver pourquoi les PC de la cave ont une mauvaise configuration.',
  pannes:[
   {inj:'Sur R-CAVE : <code>interface g0/0</code>, <code>no ip helper-address</code>, puis <code>ip helper-address 10.0.0.3</code>.',fix:[['interface g0/0 · no ip helper-address','Retire le mauvais relais.'],['ip helper-address 10.0.0.1','L’adresse du serveur DHCP (R-SIEGE).']],
    v:{b:[cB('rc','R-CAVE (après correction)',[HLP,ln('if:g0/0','ip helper-address 10.0.0.3',{no:true,lab:'Relais vers 10.0.0.3 encore présent',w:'Aucun serveur DHCP à cette adresse : retire la ligne.',fix:'interface g0/0 · no ip helper-address'})])]}},
   {inj:'Sur R-SIEGE : <code>ip dhcp pool CAVE</code> puis <code>default-router 192.168.10.254</code>.',fix:[['ip dhcp pool CAVE · default-router 192.168.20.254','La passerelle des PC de la cave est R-CAVE.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[PC])]}},
   {inj:'Sur R-SIEGE : <code>ip dhcp pool CAVE</code> puis <code>network 192.168.21.0 255.255.255.0</code>.',fix:[['ip dhcp pool CAVE · network 192.168.20.0 255.255.255.0','Le pool doit correspondre au réseau de la cave.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[PC])]}}],
  consigne:`<p>Applique la panne, referme. Sur PC-CAVE1 : <code>ipconfig /release</code> puis <code>/renew</code>. Symptôme : 169.254.x.x, ou une adresse mais pas d’accès au siège. Trouve et corrige.</p>`,
  ind:[`169.254 = aucune réponse : la demande n’arrive pas au serveur (relais) ou le serveur n’a pas de pool pour ce réseau. Adresse reçue mais rien ne passe : regarde la passerelle reçue.`,
   `ipconfig /all sur le PC, show running-config | section dhcp sur R-SIEGE, show running-config interface g0/0 sur R-CAVE.`,
   `Relais : <code>ip helper-address 10.0.0.1</code> · pool : <code>network 192.168.20.0 …</code> / <code>default-router 192.168.20.254</code>`],
  solIntro:'Méthode : ipconfig /all (169.254 ou mauvaise passerelle ?) → relais sur R-CAVE → pool CAVE sur R-SIEGE.',
  test:`PC-CAVE1 reçoit 192.168.20.x, passerelle 192.168.20.254, et joint SRV-DNS.`}],
 memo:[{h:'Serveur DHCP (routeur)',c:[['ip dhcp excluded-address DÉBUT FIN','Avant le pool.'],['ip dhcp pool NOM · network · default-router · dns-server','Le pool et ses options.'],['show ip dhcp binding','Baux distribués.']]},
  {h:'Relais',c:[['interface g0/0 · ip helper-address IP_SERVEUR','Sur le routeur du site sans serveur, côté LAN.']]},
  {h:'PC',c:[['ipconfig /release · /renew · /all','169.254 = pas de réponse DHCP.']]}]}})(),

/* =====================================================================
   8 · NAT statique et PAT
   ===================================================================== */
(()=>{const PCS=[['PC-AGENT1','192.168.1.10',M24,'192.168.1.254'],['PC-AGENT2','192.168.1.11',M24,'192.168.1.254'],['SRV-WEB','192.168.1.100',M24,'192.168.1.254'],['PC-INTERNET','198.51.100.10',M24,'198.51.100.254']];
 const M29='255.255.255.248';
 const IN=ln('if:g0/0','ip nat inside',{lab:'G0/0 : ip nat inside (côté LAN)',w:'L’interface côté réseau privé doit être marquée inside.',fix:'interface g0/0 · ip nat inside'}),OUT=ln('if:g0/1','ip nat outside',{lab:'G0/1 : ip nat outside (côté Internet)',w:'L’interface côté fournisseur doit être marquée outside.',fix:'interface g0/1 · ip nat outside'});
 const ACL={k:'acl',l:1,n:'192.168.1.0',w:'0.0.0.255',why:'la règle PAT utilise la liste 1'};
 const PAT=ln('g','ip nat inside source list 1 interface g0/1 overload',{lab:'Règle PAT : list 1 → adresse de G0/1, overload',w:'Il faut traduire la liste 1 vers l’adresse de l’interface G0/1, avec overload (plusieurs postes partagent une adresse grâce aux ports).'});
 const STA=ln('g','ip nat inside source static 192.168.1.100 203.0.113.5',{lab:'NAT statique 192.168.1.100 ↔ 203.0.113.5',w:'La traduction fixe du serveur : adresse privée d’abord, adresse publique ensuite.'});
 return{titre:'Exo 8 : NAT statique pour un serveur et PAT pour les postes',
 contexte:`<p><strong>Horizon Immo</strong> (fictive) : les postes doivent sortir sur Internet, et le serveur web de l’agence doit être joignable depuis Internet. Le fournisseur a attribué le bloc public <code>203.0.113.0/29</code> : <code>.1</code> = son routeur, <code>.2</code> = R-HORIZON, <code>.5</code> = adresse publique du serveur web.</p>
<p>« Internet » est simulé par R-FAI et un poste PC-INTERNET : sa configuration est donnée. R-FAI ne connaît <strong>pas</strong> les adresses privées 192.168.1.x : c’est tout l’intérêt du NAT.</p>`,
 topo:` PC-AGENT1 .10 ─┐
 PC-AGENT2 .11 ─┼─[SW]── G0/0 [R-HORIZON] G0/1 ── G0/1 [R-FAI] G0/0 ── PC-INTERNET
 SRV-WEB  .100 ─┘   192.168.1.254   203.0.113.2/29   203.0.113.1/29  198.51.100.254   198.51.100.10
     LAN 192.168.1.0/24 (privé)                       (« Internet »)`,
 steps:[
 {id:'intf',titre:'Adressage et route par défaut',min:12,
  notion:'Adresses privées / publiques, route par défaut (cours NAT/PAT, cours Les routeurs)',
  obj:'Préparer les deux routeurs et les postes.',
  consigne:`<p>Tape la configuration de R-FAI (donnée ci-dessous). Sur R-HORIZON : nom, G0/0 = 192.168.1.254/24, G0/1 = 203.0.113.2/29, route par défaut vers le fournisseur. Configure les 3 postes du LAN et PC-INTERNET.</p>
<p><strong>R-FAI (à recopier) :</strong> <code>hostname R-FAI</code> · <code>interface g0/1</code> · <code>ip address 203.0.113.1 255.255.255.248</code> · <code>no shutdown</code> · <code>interface g0/0</code> · <code>ip address 198.51.100.254 255.255.255.0</code> · <code>no shutdown</code></p>`,
  ind:[`/29 = masque 255.255.255.248 (8 adresses, 6 utilisables : .1 à .6).`,
   `R-HORIZON ne connaît pas Internet : une route par défaut vers l’adresse du fournisseur.`,
   `<code>ip route 0.0.0.0 0.0.0.0 203.0.113.___</code>`],
  sol:[{h:'Sur R-FAI (donné)',d:'R-FAI',c:[['hostname R-FAI',''],['interface g0/1 · ip address 203.0.113.1 255.255.255.248 · no shutdown',''],['interface g0/0 · ip address 198.51.100.254 255.255.255.0 · no shutdown','']]},
   {h:'Sur R-HORIZON',d:'R-HORIZON',c:[['hostname R-HORIZON',''],['interface g0/0 · ip address 192.168.1.254 255.255.255.0 · no shutdown',''],['interface g0/1 · ip address 203.0.113.2 255.255.255.248 · no shutdown',''],['exit · ip route 0.0.0.0 0.0.0.0 203.0.113.1','Tout ce qui n’est pas local part chez le fournisseur.']]},
   {h:'Postes',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])}],
  test:`R-HORIZON : <code>ping 198.51.100.10</code> répond (il utilise son adresse publique). Mais PC-AGENT1 : <code>ping 198.51.100.10</code> échoue : R-FAI ne sait pas répondre à 192.168.1.10. C’est normal : pas encore de NAT.`,
  v:{b:[cB('r','R-HORIZON',[HOST,ip('g0/0','192.168.1.254',M24,'LAN'),ip('g0/1','203.0.113.2',M29,'Internet'),up('g0/0'),up('g0/1'),rte('0.0.0.0','0.0.0.0','203.0.113.1',{lab:'Route par défaut vers le fournisseur'})]),cB('f','R-FAI',[HOST,ip('g0/1','203.0.113.1',M29),ip('g0/0','198.51.100.254',M24)],{opt:true})]}},
 {id:'io',titre:'Interfaces inside et outside',min:8,
  notion:'NAT : réseau interne (inside) et externe (outside) (cours NAT/PAT)',
  obj:'Dire au routeur quel côté est privé et quel côté est public.',
  consigne:`<p>Sur R-HORIZON, marque G0/0 comme côté interne et G0/1 comme côté externe.</p>`,
  ind:[`Le NAT ne traduit que ce qui passe de l’intérieur vers l’extérieur (et retour).`,
   `Une commande sur chaque interface.`,
   `<code>interface g0/0</code> → <code>ip nat ______</code> · <code>interface g0/1</code> → <code>ip nat _______</code>`],
  sol:[{h:'Sur R-HORIZON',d:'R-HORIZON',c:[['interface g0/0 · ip nat inside','Côté LAN privé.'],['interface g0/1 · ip nat outside','Côté Internet.']]}],
  test:`<code>show running-config</code> : <code>ip nat inside</code> sous G0/0, <code>ip nat outside</code> sous G0/1.`,
  v:{intro:'Colle la configuration et réponds à la question.',quiz:[{q:'Quelle interface est « inside » ?',o:['G0/1, vers le fournisseur','G0/0, vers le LAN privé','Les deux','Aucune : on ne marque que outside'],a:1,w:'inside = côté adresses privées (le LAN), outside = côté Internet.'}],b:[cB('r','R-HORIZON',[IN,OUT])]}},
 {id:'pat',titre:'PAT : tous les postes derrière une adresse',min:15,
  notion:'PAT (surcharge) : liste d’accès + ip nat inside source list … overload (cours NAT/PAT pour la notion)',
  obj:'Faire sortir les postes du LAN avec l’adresse publique du routeur.',
  consigne:`<p>Crée la liste d’accès standard <code>1</code> qui autorise le LAN 192.168.1.0/24, puis la règle qui traduit ces adresses vers l’adresse de G0/1, en partageant cette adresse (PAT). Teste depuis PC-AGENT1 : <code>ping 198.51.100.10</code>, puis sur le routeur <code>show ip nat translations</code>.</p>`,
  ind:[`La liste d’accès dit QUI a le droit d’être traduit ; la règle NAT dit VERS QUOI. « overload » = plusieurs postes, une seule adresse publique, distingués par les numéros de port.`,
   `Une ACL prend un masque générique (/24 → 0.0.0.255). La règle : ip nat inside source list 1 interface g0/1 overload.`,
   `<code>access-list 1 permit 192.168.1.0 0.0.0.___</code> · <code>ip nat inside source list 1 interface g0/1 ________</code>`],
  sol:[{h:'Sur R-HORIZON',d:'R-HORIZON',c:[['access-list 1 permit 192.168.1.0 0.0.0.255','Les adresses à traduire.'],['ip nat inside source list 1 interface g0/1 overload','PAT : tout le LAN sort avec 203.0.113.2.']]},
   {h:'Vérification',c:[['PC-AGENT1 : ping 198.51.100.10','Réponse.'],['R-HORIZON : show ip nat translations','icmp 203.0.113.2:1 192.168.1.10:1 … : l’adresse privée devient 203.0.113.2.']]}],
  test:`Le ping vers PC-INTERNET répond ; la table de traduction montre 192.168.1.10 traduite en 203.0.113.2.`,
  v:{b:[cB('r','R-HORIZON',[ACL,PAT]),{id:'tr',t:'nat',lab:'PC-AGENT1 : ping 198.51.100.10, puis R-HORIZON : show ip nat translations',opt:true,c:[png('198.51.100.10',{need:1,w:'Vérifie ip nat inside / outside, la liste 1 et la règle overload, puis la route par défaut.'})]}]}},
 {id:'static',titre:'NAT statique pour le serveur web',min:13,
  notion:'NAT statique : une adresse privée ↔ une adresse publique fixe (cours NAT/PAT)',
  obj:'Rendre SRV-WEB joignable depuis Internet par 203.0.113.5.',
  consigne:`<p>Crée la traduction fixe 192.168.1.100 ↔ 203.0.113.5. Depuis PC-INTERNET : <code>ping 203.0.113.5</code>, puis Desktop › Web Browser › <code>http://203.0.113.5</code>. Sauvegarde.</p>`,
  ind:[`Le PAT ne permet pas d’entrer depuis Internet : personne ne sait vers quel poste envoyer. Le NAT statique fixe une adresse publique pour UN équipement.`,
   `Une seule ligne en configuration globale : adresse locale (privée), puis adresse globale (publique).`,
   `<code>ip nat inside source static 192.168.1.___ 203.0.113.___</code>`],
  sol:[{h:'Sur R-HORIZON',d:'R-HORIZON',c:[['ip nat inside source static 192.168.1.100 203.0.113.5','SRV-WEB est publié sous 203.0.113.5.'],['end · copy running-config startup-config','']]},
   {h:'Vérification',c:[['PC-INTERNET : ping 203.0.113.5','Réponse de SRV-WEB, traduite par R-HORIZON.'],['show ip nat translations','Ligne fixe --- 203.0.113.5 192.168.1.100.']]}],
  test:`PC-INTERNET joint 203.0.113.5 et affiche la page du serveur. <code>show ip nat translations</code> contient la ligne statique.`,
  v:{b:[cB('r','R-HORIZON',[STA,SAVE]),pB('PC-INTERNET : ping 203.0.113.5',[png('203.0.113.5',{need:1,w:'Vérifie la ligne ip nat inside source static (privée puis publique), et que SRV-WEB a bien la passerelle 192.168.1.254.'})])]}},
 {id:'dep',titre:'Dépannage : plus d’accès à Internet',min:12,panne:true,
  notion:'Diagnostic NAT : show ip nat translations, show running-config, show access-lists',
  obj:'Trouver pourquoi la traduction ne se fait plus.',
  pannes:[
   {inj:'Sur R-HORIZON : <code>interface g0/0</code> puis <code>no ip nat inside</code>.',fix:[['interface g0/0 · ip nat inside','Sans inside, rien n’est traduit.']],
    v:{b:[cB('r','R-HORIZON (après correction)',[IN,OUT])]}},
   {inj:'Sur R-HORIZON : <code>no access-list 1</code> puis <code>access-list 1 permit 192.168.10.0 0.0.0.255</code>.',fix:[['no access-list 1',''],['access-list 1 permit 192.168.1.0 0.0.0.255','Le bon réseau.']],
    v:{b:[cB('r','R-HORIZON (après correction)',[ACL])]}},
   {inj:'Sur R-HORIZON : <code>no ip nat inside source static 192.168.1.100 203.0.113.5</code> puis <code>ip nat inside source static 192.168.1.10 203.0.113.5</code>.',fix:[['no ip nat inside source static 192.168.1.10 203.0.113.5',''],['ip nat inside source static 192.168.1.100 203.0.113.5','Vers le serveur, pas vers un poste.']],
    v:{b:[cB('r','R-HORIZON (après correction)',[STA,ln('g','ip nat inside source static 192.168.1.10 203.0.113.5',{no:true,lab:'Mauvaise traduction statique encore présente',w:'203.0.113.5 pointe encore vers un poste : retire cette ligne.'})])]}}],
  consigne:`<p>Applique la panne, referme. Symptômes possibles : « les postes ne vont plus sur Internet », « le site web n’est plus joignable de l’extérieur ». Trouve et corrige.</p>`,
  ind:[`La table de traduction est-elle vide après un ping ? Alors la traduction ne se déclenche plus (inside/outside, ACL). Le serveur ne répond plus ? Regarde la ligne statique.`,
   `show ip nat translations, show running-config (interfaces, règles ip nat), show access-lists.`,
   `<code>show access-lists</code> → réseau autorisé ? · <code>show running-config | include nat</code> → inside, outside, static`],
  solIntro:'Méthode : ping + show ip nat translations → rien de traduit ? interfaces inside/outside, puis ACL ; serveur injoignable ? ligne statique.',
  test:`Les postes joignent PC-INTERNET et PC-INTERNET joint 203.0.113.5.`}],
 memo:[{h:'NAT / PAT',c:[['interface LAN · ip nat inside · interface WAN · ip nat outside','Les deux côtés.'],['access-list 1 permit 192.168.1.0 0.0.0.255','Qui est traduit.'],['ip nat inside source list 1 interface g0/1 overload','PAT (tous derrière une adresse).'],['ip nat inside source static PRIVÉE PUBLIQUE','NAT statique (un serveur).'],['show ip nat translations','Traductions en cours.']]}]}})(),

/* =====================================================================
   9 · HSRP : passerelle de secours
   ===================================================================== */
(()=>{const PCS=[['PC1','192.168.1.10',M24,'192.168.1.254'],['PC2','192.168.1.11',M24,'192.168.1.254']];
 const o=(a,n,w,l)=>cov('ospf',a,n,w,{area:'0',lab:l});
 return{titre:'Exo 9 : HSRP, une passerelle qui ne tombe pas',
 contexte:`<p><strong>Laboratoire Ortega</strong> (fictif) : deux routeurs, R-A et R-B, relient le LAN à « Internet » (R-FAI, avec une Loopback 209.165.200.225 comme dans ton TP 2.4.3.4). Les PC n’ont qu’une passerelle : avec HSRP, R-A et R-B partagent l’adresse virtuelle <code>192.168.1.254</code>. R-A est le routeur actif (priorité 150, reprend la main à son retour) ; R-B est le secours. Groupe HSRP <code>1</code>.</p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>Interface</th><th>Adresse</th></tr>
<tr><td>R-A G0/0 · R-B G0/0 (LAN) · passerelle virtuelle</td><td>192.168.1.1 · 192.168.1.2 · <strong>192.168.1.254</strong></td></tr>
<tr><td>R-A G0/1 – R-FAI G0/0</td><td>10.0.1.1/30 – 10.0.1.2/30</td></tr>
<tr><td>R-B G0/1 – R-FAI G0/1</td><td>10.0.2.1/30 – 10.0.2.2/30</td></tr>
<tr><td>R-FAI Loopback0</td><td>209.165.200.225/27</td></tr></table></div>`,
 topo:`                 [R-FAI]  Lo0 209.165.200.225 (« Internet »)
              G0/0 /      \\ G0/1
            G0/1  /        \\  G0/1
             [R-A]          [R-B]
         .1 G0/0 \\          / G0/0 .2
                  \\        /
            Fa0/23 [SW-LABO] Fa0/24
              Fa0/1 |    | Fa0/2
                   PC1  PC2      passerelle : 192.168.1.254 (virtuelle)`,
 steps:[
 {id:'prep',titre:'Mise en place : adresses et OSPF (donnés)',min:12,
  notion:'Interfaces et OSPF (déjà travaillés à l’exercice 5)',
  obj:'Construire le réseau de départ ; le cœur de l’exercice est HSRP.',
  consigne:`<p>Câble selon le schéma (câbles droits vers le switch, croisés entre routeurs). Adresse les interfaces du tableau et active OSPF (zone 0) sur les trois routeurs pour tous leurs réseaux, Loopback de R-FAI comprise. PC1 et PC2 : passerelle <strong>192.168.1.254</strong> (elle ne répondra qu’après HSRP).</p>`,
  ind:[`C’est de la révision : adresse + no shutdown, puis router ospf 1 et une ligne network par réseau.`,
   `R-A et R-B annoncent le LAN 192.168.1.0/24 et leur liaison ; R-FAI annonce ses deux liaisons et 209.165.200.224/27.`,
   `R-A : <code>router ospf 1</code> → <code>network 192.168.1.0 0.0.0.255 area 0</code> → <code>network 10.0.1.0 0.0.0.3 area 0</code>`],
  sol:[{h:'Sur R-A',d:'R-A',c:[['hostname R-A',''],['interface g0/0 · ip address 192.168.1.1 255.255.255.0 · no shutdown',''],['interface g0/1 · ip address 10.0.1.1 255.255.255.252 · no shutdown',''],['router ospf 1 · network 192.168.1.0 0.0.0.255 area 0 · network 10.0.1.0 0.0.0.3 area 0','']]},
   {h:'Sur R-B',d:'R-B',c:[['hostname R-B',''],['interface g0/0 · ip address 192.168.1.2 255.255.255.0 · no shutdown',''],['interface g0/1 · ip address 10.0.2.1 255.255.255.252 · no shutdown',''],['router ospf 1 · network 192.168.1.0 0.0.0.255 area 0 · network 10.0.2.0 0.0.0.3 area 0','']]},
   {h:'Sur R-FAI',d:'R-FAI',c:[['hostname R-FAI',''],['interface g0/0 · ip address 10.0.1.2 255.255.255.252 · no shutdown',''],['interface g0/1 · ip address 10.0.2.2 255.255.255.252 · no shutdown',''],['interface loopback 0 · ip address 209.165.200.225 255.255.255.224',''],['router ospf 1 · network 10.0.1.0 0.0.0.3 area 0 · network 10.0.2.0 0.0.0.3 area 0 · network 209.165.200.224 0.0.0.31 area 0','']]},
   {h:'PC',c:PCS.map(p=>[`${p[0]} : ${p[1]} / ${p[2]} / passerelle ${p[3]}`,''])}],
  test:`R-A : <code>ping 209.165.200.225</code> répond. Depuis PC1, <code>ping 192.168.1.1</code> répond, mais <code>ping 192.168.1.254</code> échoue : l’adresse virtuelle n’existe pas encore.`,
  v:{b:[cB('ra','R-A',[HOST,ip('g0/0','192.168.1.1',M24),ip('g0/1','10.0.1.1',M30),up('g0/0'),up('g0/1'),o('192.168.1.1','192.168.1.0','0.0.0.255','LAN dans OSPF'),o('10.0.1.1','10.0.1.0','0.0.0.3','Liaison vers R-FAI dans OSPF')]),
   cB('rb','R-B',[HOST,ip('g0/0','192.168.1.2',M24),ip('g0/1','10.0.2.1',M30),up('g0/0'),up('g0/1'),o('192.168.1.2','192.168.1.0','0.0.0.255','LAN dans OSPF'),o('10.0.2.1','10.0.2.0','0.0.0.3','Liaison vers R-FAI dans OSPF')]),
   cB('rf','R-FAI',[HOST,ip('lo0','209.165.200.225','255.255.255.224'),o('209.165.200.225','209.165.200.224','0.0.0.31','« Internet » dans OSPF')],{opt:true})]}},
 {id:'hsrpa',titre:'HSRP sur R-A (routeur actif)',min:14,
  notion:'HSRP : adresse virtuelle, priorité, preempt (ton TP 2.4.3.4 HSRP et GLBP)',
  obj:'Créer la passerelle virtuelle et faire de R-A le routeur actif.',
  consigne:`<p>Sur l’interface LAN de R-A : groupe HSRP 1, adresse virtuelle 192.168.1.254, priorité 150, reprise de la main à son retour (preempt).</p>`,
  ind:[`Trois réglages HSRP, tous sur l’interface LAN, tous avec le numéro de groupe : l’adresse virtuelle, la priorité (100 par défaut), preempt.`,
   `interface g0/0, puis standby 1 … trois fois.`,
   `<code>standby 1 ip 192.168.1.254</code> · <code>standby 1 priority ___</code> · <code>standby 1 _______</code>`],
  sol:[{h:'Sur R-A',d:'R-A',c:[['interface g0/0','Interface LAN.'],['standby 1 ip 192.168.1.254','Adresse virtuelle du groupe 1 = la passerelle des PC.'],['standby 1 priority 150','Plus haute que 100 (R-B) : R-A sera actif.'],['standby 1 preempt','R-A reprend le rôle actif quand il revient.']]}],
  test:`Message <code>%HSRP-6-STATECHANGE: GigabitEthernet0/0 Grp 1 state Standby -> Active</code>. <code>show standby brief</code> : Active, Virtual IP 192.168.1.254.`,
  v:{b:[cB('ra','R-A',[{k:'sb',i:'g0/0',g:1,ip:'192.168.1.254',pri:150,pre:true,st:'active'}],{what:'la sortie de show standby brief et de show running-config',help:'Sur R-A (#) : <code>show standby brief</code> puis <code>show running-config</code>, copie et colle ici.'})]}},
 {id:'hsrpb',titre:'HSRP sur R-B (secours) et test',min:8,
  notion:'HSRP : même groupe, même adresse virtuelle ; routeur actif / en attente',
  obj:'Ajouter le routeur de secours et vérifier que la passerelle répond.',
  consigne:`<p>Sur l’interface LAN de R-B : même groupe, même adresse virtuelle, priorité par défaut. Puis depuis PC1 : <code>ping 192.168.1.254</code> et <code>ping 209.165.200.225</code>.</p>`,
  ind:[`Le secours n’a besoin que de l’adresse virtuelle, dans le même groupe.`,
   `Une seule commande standby sur R-B. show standby brief : R-B en Standby, R-A en Active.`,
   `R-B : <code>interface g0/0</code> → <code>standby 1 ip 192.168.1.254</code>`],
  sol:[{h:'Sur R-B',d:'R-B',c:[['interface g0/0 · standby 1 ip 192.168.1.254','Même groupe, même adresse virtuelle ; priorité 100 par défaut.'],['end · copy running-config startup-config','(sur R-A aussi)']]},{h:'PC1',c:[['ping 192.168.1.254 · ping 209.165.200.225','Réponses.']]}],
  test:`<code>show standby brief</code> sur R-B : <strong>Standby</strong>, Active = 192.168.1.1. PC1 joint 209.165.200.225.`,
  v:{b:[cB('rb','R-B',[{k:'sb',i:'g0/0',g:1,ip:'192.168.1.254',pri:100,st:'standby'}],{what:'la sortie de show standby brief et de show running-config',help:'Sur R-B (#) : <code>show standby brief</code> puis <code>show running-config</code>, copie et colle ici.'}),pB('PC1 : ipconfig, puis tes ping',[{k:'pcs',L:PCS,all:false},png('192.168.1.254',{need:1}),png('209.165.200.225',{need:1})])]}},
 {id:'bascule',titre:'Test de bascule',min:14,
  notion:'HSRP : bascule vers le secours, preempt au retour (ton TP 2.4.3.4)',
  obj:'Prouver que les PC gardent leur passerelle quand R-A tombe.',
  consigne:`<p>PC1 : <code>ping -t 209.165.200.225</code>. Sur R-A : <code>interface g0/0</code>, <code>shutdown</code>. Observe : quelques pertes, puis les réponses reprennent (par R-B). <code>show standby brief</code> sur R-B : Active. Puis <code>no shutdown</code> sur R-A : il redevient actif (preempt). Réponds aux questions.</p>`,
  ind:[`R-B n’entend plus R-A : il prend l’adresse virtuelle ET la MAC virtuelle. Les PC ne voient aucune différence.`,
   `Regarde show standby brief sur R-B pendant la panne, puis sur R-A après le no shutdown.`,
   `<code>ping -t …</code> (Ctrl+C pour arrêter) · <code>show standby brief</code> · <code>arp -a</code> sur PC1 : MAC 0000.0c07.ac01`],
  sol:[{h:'Ce qu’on observe',c:[['Panne de R-A','R-B passe Active (message HSRP), le ping reprend après quelques pertes.'],['Retour de R-A (preempt)','R-A redevient Active, R-B repasse Standby.'],['Sans preempt','R-A resterait en Standby à son retour, jusqu’à une panne de R-B.']]}],
  test:`Le ping vers 209.165.200.225 continue (après quelques pertes) pendant la panne de R-A.`,
  v:{intro:'Réponds aux questions, puis colle la sortie du ping de PC1 (facultatif).',quiz:[
   {q:'Avant la panne, qui répond aux paquets envoyés à 192.168.1.254 ?',o:['R-A (actif)','R-B','Les deux à tour de rôle','Le switch'],a:0,w:'Le routeur actif (priorité la plus haute) répond pour l’adresse virtuelle.'},
   {q:'Pendant la panne de R-A, que doit changer l’administrateur sur les PC ?',o:['La passerelle','Le masque','Rien','L’adresse IP'],a:2,w:'R-B prend l’adresse IP et la MAC virtuelles : les PC gardent la même passerelle.'},
   {q:'R-A revient. Grâce à quelle commande redevient-il actif ?',o:['standby 1 priority 150','standby 1 preempt','no shutdown','standby 1 ip'],a:1,w:'preempt : le routeur de plus haute priorité reprend le rôle actif dès son retour.'},
   {q:'Quelle MAC virtuelle HSRP voit PC1 dans arp -a (groupe 1) ?',o:['0007.b400.0101','0000.0c07.ac01','ffff.ffff.ffff','La MAC de R-A'],a:1,w:'HSRP version 1 : 0000.0c07.acXX, XX = numéro de groupe en hexadécimal.'}],
   b:[pB('PC1 : sortie de ping -t 209.165.200.225',[png('209.165.200.225',{need:1})],{opt:true})]}},
 {id:'dep',titre:'Dépannage : la bascule ne marche pas',min:12,panne:true,
  notion:'Diagnostic HSRP : show standby brief, groupe, priorité, passerelle des PC',
  obj:'Trouver pourquoi HSRP ne joue pas son rôle.',
  pannes:[
   {inj:'Sur R-B : <code>interface g0/0</code>, <code>no standby 1</code>, puis <code>standby 2 ip 192.168.1.254</code>.',fix:[['interface g0/0 · no standby 2',''],['standby 1 ip 192.168.1.254','Le même numéro de groupe que R-A.']],
    v:{b:[cB('rb','R-B (après correction)',[{k:'sb',i:'g0/0',g:1,ip:'192.168.1.254',pri:100},ln('if:g0/0','standby 2 ip *',{no:true,lab:'Groupe 2 encore présent',w:'Retire ce groupe : les deux routeurs doivent être dans le même groupe.',fix:'interface g0/0 · no standby 2'})])]}},
   {inj:'Sur R-A : <code>interface g0/0</code> puis <code>no standby 1 priority</code>.',fix:[['interface g0/0 · standby 1 priority 150','À priorité égale (100), c’est l’adresse IP la plus haute qui gagne : R-B (.2) devenait actif.']],
    v:{b:[cB('ra','R-A (après correction)',[{k:'sb',i:'g0/0',g:1,ip:'192.168.1.254',pri:150,pre:true}])]}},
   {inj:'Sur PC2 : passerelle <code>192.168.1.1</code>.',fix:[['PC2 › IP Configuration','Default Gateway : 192.168.1.254 (l’adresse virtuelle, pas celle de R-A).']],
    v:{b:[pB('PC2 : ipconfig',[{k:'pcs',L:PCS,all:false}])]}}],
  consigne:`<p>Applique la panne, referme. Refais le test de bascule. Symptôme : « R-B n’est jamais en secours », « ce n’est pas R-A qui est actif » ou « PC2 perd Internet quand R-A tombe ». Trouve et corrige.</p>`,
  ind:[`Un routeur HSRP qui se croit seul est « Active » des deux côtés : groupes différents. Le mauvais routeur actif : priorité. Un seul PC touché : sa passerelle.`,
   `show standby brief sur les deux routeurs (groupe, priorité, état, routeur actif), ipconfig sur les PC.`,
   `<code>show standby brief</code> → colonne Grp, Pri, State, Active · <code>ipconfig</code> → Default Gateway = 192.168.1.254 ?`],
  solIntro:'Méthode : show standby brief sur R-A et R-B, comparés ligne à ligne ; puis ipconfig sur le PC touché.',
  test:`R-A Active, R-B Standby, et PC1 comme PC2 gardent l’accès pendant la panne de R-A.`}],
 memo:[{h:'HSRP (sur l’interface LAN)',c:[['standby 1 ip IP_VIRTUELLE','Sur les deux routeurs.'],['standby 1 priority 150','Le routeur principal (100 par défaut).'],['standby 1 preempt','Reprend la main à son retour.'],['show standby brief','Active / Standby.']]},{h:'Postes',c:[['Passerelle = IP virtuelle','Jamais l’adresse réelle d’un routeur.']]}]}})(),

/* =====================================================================
   10 · Mini-ECF : tout en une heure
   ===================================================================== */
(()=>{const DH=[['PC du VLAN 10','192.168.10.0',M24,'192.168.10.254','198.51.100.20'],['PC du VLAN 20','192.168.20.0',M24,'192.168.20.254','198.51.100.20']];
 return{titre:'Exo 10 : mini-ECF, tout en une heure',
 contexte:`<p><strong>Brasserie Kerlann</strong> (fictive). Mise en situation complète, comme à l’ECF : switch, VLAN, routage inter-VLAN, DHCP par serveurs (SRV-BUR dans le VLAN 10, SRV-PROD dans le VLAN 20) et sortie Internet en PAT. Fais d’abord sans indice, en surveillant l’heure.</p>
<div class="ecf-wrapt"><table class="ecf-t"><tr><th>VLAN</th><th>Ports</th><th>Réseau</th><th>Passerelle</th><th>DHCP</th></tr>
<tr><td>10 BUREAUX</td><td>Fa0/1, Fa0/2</td><td>192.168.10.0/24</td><td>192.168.10.254</td><td>sauf .1 à .9 et .254</td></tr>
<tr><td>20 PRODUCTION</td><td>Fa0/11, Fa0/12</td><td>192.168.20.0/24</td><td>192.168.20.254</td><td>sauf .1 à .9 et .254</td></tr></table></div>
<p>Internet : R-KERLANN G0/1 = <code>203.0.113.10/30</code>, fournisseur R-FAI G0/1 = <code>203.0.113.9</code>. Serveur DNS (chez le fournisseur) : <code>198.51.100.20</code>. Mots de passe : enable <code>class</code>, console <code>cisco</code>.</p>`,
 topo:`                       [R-FAI] G0/0 ── SRV-INTERNET 198.51.100.20
                          | G0/1 203.0.113.9
                          | G0/1 203.0.113.10
                     [R-KERLANN]
                          | G0/0 (sous-interfaces .10 .20)
                          | G0/1 (trunk)
                     [SW-KERLANN]
        Fa0/1   Fa0/2     |     Fa0/11    Fa0/12
       PC-BUR1 PC-BUR2         PC-PROD1  PC-PROD2
        VLAN 10 BUREAUX         VLAN 20 PRODUCTION
        + SRV-BUR (Fa0/3, .5)    + SRV-PROD (Fa0/13, .5) : serveurs DHCP`,
 steps:[
 {id:'sw',titre:'Switch : base, VLAN et trunk',min:14,
  notion:'Configuration de base, VLAN, trunk (fiche VLAN, doc « Configuration de base »)',
  obj:'Le switch complet en moins d’un quart d’heure.',
  consigne:`<p><code>SW-KERLANN</code> : configuration de base (enable secret <code>class</code>, console <code>cisco</code> + login, no ip domain-lookup, service password-encryption), VLAN 10 <code>BUREAUX</code> et 20 <code>PRODUCTION</code>, ports access, G0/1 en trunk. Sauvegarde.</p>`,
  ind:[`Base, VLAN, ports, trunk, sauvegarde : dans cet ordre, sans rien oublier.`,
   `Tout est dans les labs 2 et 3.`,
   `<code>hostname</code> · <code>enable secret</code> · <code>line console 0</code> · <code>vlan 10</code> · <code>interface range fa0/1 - 2</code> · <code>interface g0/1</code> → <code>switchport mode trunk</code>`],
  sol:[{h:'Sur SW-KERLANN',d:'SW-KERLANN',c:[...baseSol('SW-KERLANN').slice(1),['vlan 10 · name BUREAUX',''],['vlan 20 · name PRODUCTION',''],['interface range fa0/1 - 2 · switchport mode access · switchport access vlan 10',''],['interface range fa0/11 - 12 · switchport mode access · switchport access vlan 20',''],['interface g0/1 · switchport mode trunk',''],['end · copy running-config startup-config','']]}],
  test:`<code>show vlan brief</code> : les 4 ports dans leurs VLAN, G0/1 absent (trunk).`,
  v:{b:[vB('sw','SW-KERLANN',[BASE,vl(10,'BUREAUX'),vl(20,'PRODUCTION'),acc(['fa0/1','fa0/2'],10),acc(['fa0/11','fa0/12'],20),tr('g0/1')])]}},
 {id:'ros',titre:'Routeur : sous-interfaces et sortie Internet',min:12,
  notion:'Router-on-a-stick, route par défaut (fiche VLAN § 4, cours Les routeurs)',
  obj:'Passerelles des deux VLAN et lien vers le fournisseur.',
  consigne:`<p>Tape la configuration de R-FAI donnée ci-dessous. <code>R-KERLANN</code> : G0/0 allumée, sous-interfaces .10 et .20 (passerelles .254), G0/1 = 203.0.113.10/30, route par défaut vers le fournisseur.</p>
<p><strong>R-FAI (à recopier) :</strong> <code>hostname R-FAI</code> · <code>interface g0/1</code> · <code>ip address 203.0.113.9 255.255.255.252</code> · <code>no shutdown</code> · <code>interface g0/0</code> · <code>ip address 198.51.100.254 255.255.255.0</code> · <code>no shutdown</code>. SRV-INTERNET : 198.51.100.20 /24, passerelle 198.51.100.254.</p>`,
  ind:[`Deux sous-interfaces comme au lab 3, une interface publique et une route par défaut comme au lab 8.`,
   `Encapsulation avant l’adresse ; /30 = 255.255.255.252.`,
   `<code>interface g0/0.10</code> → <code>encapsulation dot1Q 10</code> → <code>ip address 192.168.10.254 255.255.255.0</code> · <code>ip route 0.0.0.0 0.0.0.0 203.0.113.9</code>`],
  sol:[{h:'Sur R-FAI (donné)',d:'R-FAI',c:[['hostname R-FAI',''],['interface g0/1 · ip address 203.0.113.9 255.255.255.252 · no shutdown',''],['interface g0/0 · ip address 198.51.100.254 255.255.255.0 · no shutdown','']]},
   {h:'Sur R-KERLANN',d:'R-KERLANN',c:[['hostname R-KERLANN',''],['interface g0/0 · no shutdown',''],['interface g0/0.10 · encapsulation dot1Q 10 · ip address 192.168.10.254 255.255.255.0',''],['interface g0/0.20 · encapsulation dot1Q 20 · ip address 192.168.20.254 255.255.255.0',''],['interface g0/1 · ip address 203.0.113.10 255.255.255.252 · no shutdown',''],['exit · ip route 0.0.0.0 0.0.0.0 203.0.113.9','Vers le fournisseur.']]}],
  test:`<code>show ip interface brief</code> : G0/0, G0/0.10, G0/0.20, G0/1 up / up. R-KERLANN : <code>ping 198.51.100.20</code> répond.`,
  v:{b:[cB('r','R-KERLANN',[HOST,up('g0/0'),sub('g0/0',10,'192.168.10.254',M24),sub('g0/0',20,'192.168.20.254',M24),ip('g0/1','203.0.113.10',M30,'Internet'),up('g0/1'),rte('0.0.0.0','0.0.0.0','203.0.113.9',{lab:'Route par défaut'})])]}},
 {id:'dhcp',titre:'DHCP : un serveur par VLAN',min:14,
  notion:'Serveur DHCP réglé dans sa fenêtre Services : pool, passerelle (option 3), DNS (option 6), première adresse, masque, nombre d’adresses (fiches DHCP)',
  obj:'Les PC des deux VLAN reçoivent leur adresse automatiquement, d’un serveur placé dans leur VLAN.',
  consigne:`<p>Ajoute <strong>SRV-BUR</strong> sur Fa0/3 (VLAN 10, IP fixe <code>192.168.10.5/24</code>) et <strong>SRV-PROD</strong> sur Fa0/13 (VLAN 20, IP fixe <code>192.168.20.5/24</code>), passerelle .254 de leur VLAN. Mets ces deux ports dans le bon VLAN.</p><p>Sur chaque serveur : Services > DHCP, Service On, un pool : passerelle .254, DNS 198.51.100.20, adresses à partir de .10 (les .1 à .9 restent pour les IP fixes). Passe les 4 PC en DHCP. <strong>Rien à taper sur le routeur.</strong></p><p>Pourquoi un serveur par réseau : un PC qui cherche une adresse envoie un broadcast (un message à tout son réseau local). Le routeur ne le laisse pas passer : le serveur doit donc être dans le même réseau (le même VLAN) que les PC.</p>`,
  ind:[`Un serveur par VLAN, branché sur un port de ce VLAN. Pour chaque pool : passerelle, DNS, première adresse, masque, nombre d’adresses.`,
   `Switch : le port d’un serveur se règle comme celui d’un PC. Serveur › Services › DHCP › Service On, modifie « serverPool » puis Save.`,
   `<code>interface fa0/13</code> → <code>switchport access vlan __</code> · SRV-PROD : Start IP 192.168.20.___, masque 255.255.255.___, ___ adresses (jusqu’à .253)`],
  sol:[{h:'Sur SW-KERLANN',d:'SW-KERLANN',c:[['interface fa0/3 · switchport mode access · switchport access vlan 10','Port de SRV-BUR.'],['interface fa0/13 · switchport mode access · switchport access vlan 20','Port de SRV-PROD.'],['end · copy running-config startup-config','']]},
   {h:'SRV-BUR (VLAN 10)',c:[['IP fixe 192.168.10.5 / 255.255.255.0 / 192.168.10.254',''],['SRV-BUR > Services > DHCP : Service On',''],['Pool Name : BUREAUX (en modifiant serverPool), puis Default Gateway : 192.168.10.254','Passerelle donnée aux PC (option 3).'],['DNS Server : 198.51.100.20','Serveur DNS donné aux PC (option 6).'],['Start IP Address : 192.168.10.10 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.10.10 restent pour les IP fixes.'],['Maximum Number of Users : 244 · Save','De 192.168.10.10 à 192.168.10.253.']]},
   {h:'SRV-PROD (VLAN 20)',c:[['IP fixe 192.168.20.5 / 255.255.255.0 / 192.168.20.254',''],['SRV-PROD > Services > DHCP : Service On',''],['Pool Name : PRODUCTION (en modifiant serverPool), puis Default Gateway : 192.168.20.254','Passerelle donnée aux PC (option 3).'],['DNS Server : 198.51.100.20','Serveur DNS donné aux PC (option 6).'],['Start IP Address : 192.168.20.10 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.20.10 restent pour les IP fixes.'],['Maximum Number of Users : 244 · Save','De 192.168.20.10 à 192.168.20.253.']]},
   {h:'Sur les PC',c:[['Desktop › IP Configuration › DHCP','Chaque PC demande son adresse.']]}],
  test:`Chaque PC reçoit une adresse .10 ou plus de son VLAN, la bonne passerelle et le DNS. Le réglage des serveurs ne se voit pas dans un show : colle l’<code>ipconfig /all</code> des PC.`,
  v:{b:[pB('Un PC par VLAN en DHCP : ipconfig /all',[{k:'pcs',dh:DH}])]}},
 {id:'pat',titre:'PAT vers Internet',min:12,
  notion:'NAT/PAT : inside, outside, liste d’accès, overload (cours NAT/PAT)',
  obj:'Les deux VLAN sortent sur Internet avec l’adresse 203.0.113.10.',
  consigne:`<p>Sur R-KERLANN : côté interne = les deux sous-interfaces, côté externe = G0/1 ; liste d’accès 1 qui autorise les deux réseaux des VLAN ; règle PAT vers l’adresse de G0/1. Sauvegarde.</p>`,
  ind:[`Attention : ici, les adresses privées arrivent sur les SOUS-interfaces : c’est sur elles qu’on met ip nat inside.`,
   `Deux lignes access-list 1 (une par réseau), ou une seule qui couvre 192.168.0.0/16 si tu sais pourquoi.`,
   `<code>interface g0/0.10</code> → <code>ip nat inside</code> · <code>access-list 1 permit 192.168.20.0 0.0.0.255</code> · <code>ip nat inside source list 1 interface g0/1 overload</code>`],
  sol:[{h:'Sur R-KERLANN',d:'R-KERLANN',c:[['interface g0/0.10 · ip nat inside',''],['interface g0/0.20 · ip nat inside',''],['interface g0/1 · ip nat outside',''],['exit · access-list 1 permit 192.168.10.0 0.0.0.255',''],['access-list 1 permit 192.168.20.0 0.0.0.255',''],['ip nat inside source list 1 interface g0/1 overload','PAT.'],['end · copy running-config startup-config','']]}],
  test:`Un PC de chaque VLAN : <code>ping 198.51.100.20</code> répond ; <code>show ip nat translations</code> montre leurs adresses traduites en 203.0.113.10.`,
  v:{b:[cB('r','R-KERLANN',[ln('if:g0/0.10','ip nat inside',{lab:'G0/0.10 : ip nat inside',w:'Le trafic du VLAN 10 entre par cette sous-interface : elle doit être inside.'}),ln('if:g0/0.20','ip nat inside',{lab:'G0/0.20 : ip nat inside',w:'Le trafic du VLAN 20 entre par cette sous-interface : elle doit être inside.'}),ln('if:g0/1','ip nat outside',{lab:'G0/1 : ip nat outside'}),{k:'acl',l:1,n:'192.168.10.0',w:'0.0.0.255'},{k:'acl',l:1,n:'192.168.20.0',w:'0.0.0.255'},ln('g','ip nat inside source list 1 interface g0/1 overload',{lab:'Règle PAT (overload)'}),SAVE])]}},
 {id:'final',titre:'Vérification finale',min:8,
  notion:'Commandes de vérification devant le jury',
  obj:'Prouver que tout fonctionne, comme à l’ECF.',
  consigne:`<p>Sur un PC de chaque VLAN : <code>ipconfig /all</code> puis <code>ping 198.51.100.20</code>. Colle tout.</p>`,
  ind:[`Le jury veut des preuves : configuration reçue, accès Internet.`,
   `ipconfig /all (adresse, passerelle, DNS), puis le ping.`,
   `<code>ipconfig /all</code> → <code>ping 198.51.100.20</code>`],
  sol:[{h:'Résultat attendu',c:[['PC-BUR1 : 192.168.10.10 / passerelle .254 / DNS 198.51.100.20 · ping OK',''],['PC-PROD1 : 192.168.20.10 / passerelle .254 / DNS 198.51.100.20 · ping OK','']]}],
  test:`Les deux PC ont une configuration complète et joignent SRV-INTERNET.`,
  v:{b:[pB('Un PC par VLAN : ipconfig /all, puis ping 198.51.100.20',[{k:'pcs',dh:DH},png('198.51.100.20',{need:1})])]}}],
 memo:[{h:'Ordre de travail ECF',c:[['1. Switch : base, VLAN, ports, trunk','Vérifie : show vlan brief.'],['2. Routeur : sous-interfaces, WAN, route par défaut','Vérifie : show ip interface brief, ping.'],['3. DHCP : un serveur par VLAN (Services > DHCP)','Vérifie : ipconfig /all.'],['4. PAT : inside (sous-interfaces), outside, ACL, overload','Vérifie : show ip nat translations.'],['5. copy running-config startup-config partout','']]}]}})()
];
const KEEP=[[3,'VLSM et routage statique','VLSM + statique'],[5,'EIGRP et route par défaut','EIGRP'],[6,'Hors cours : DHCP tapé dans un routeur + relais','Hors cours · DHCP routeur'],[9,'Mini-ECF','Mini-ECF']];
KEEP.forEach(([i,niveau,c],k)=>{const x=X[i],num=11+k;Object.assign(x,{id:'l'+num,lab:true,num,niveau,court:`Lab ${num} · ${c}`,titre:x.titre.replace(/^Exo \d+ : /,`Lab ${num} : `),jour:'Lab d’1 heure',debut:'18:30',pauses:[]});D.push(x)});
})();
