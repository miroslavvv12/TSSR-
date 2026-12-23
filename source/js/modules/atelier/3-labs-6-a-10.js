/* Labs d'1 heure (6 à 10). Même format que labs1.js. Entreprises fictives. */
(()=>{
const L=[];
const NAT_DOC=`La notion de NAT/PAT (Inside Local / Inside Global) est dans ton cours NAT/PAT ; les commandes Cisco (<code>ip nat inside</code>, <code>ip nat outside</code>, <code>ip nat inside source static</code>, <code>ip nat inside source list … interface … overload</code>, <code>show ip nat translations</code>) viennent de la documentation Cisco officielle, guide « Configuring NAT for IP Address Conservation ».`;

/* ============================== LAB 6 : trois routeurs, OSPF ============================== */
const L6IF={M:[['g0/0','172.16.1.254',24,{lab:'LAN Mairie'}],['s0/0/0','10.1.1.1',30,{lab:'vers l’école',dce:true}],['s0/0/1','10.1.1.5',30,{lab:'vers la médiathèque',dce:true}]],
 E:[['g0/0','172.16.2.254',24,{lab:'LAN École'}],['s0/0/0','10.1.1.2',30,{lab:'vers la mairie',dte:true}]],
 B:[['g0/0','172.16.3.254',24,{lab:'LAN Médiathèque'}],['s0/0/0','10.1.1.6',30,{lab:'vers la mairie',dte:true}]]};
L.push({id:'l6',lab:true,num:6,niveau:'3 routeurs',court:'Lab 6 · OSPF',titre:'Lab 6 : trois sites reliés par OSPF',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Mairie de Bellerive</strong> (fictive) : la mairie est reliée à l’<strong>école</strong> et à la <strong>médiathèque</strong> par deux liaisons série. Plutôt que d’écrire des routes à la main, les routeurs s’échangent leurs réseaux avec <strong>OSPF</strong> (zone 0).</p>
<p>LAN : mairie <code>172.16.1.0/24</code>, école <code>172.16.2.0/24</code>, médiathèque <code>172.16.3.0/24</code> (routeurs en .254, un PC en .1). Liaisons : mairie–école <code>10.1.1.0/30</code> (mairie .1, DCE), mairie–médiathèque <code>10.1.1.4/30</code> (mairie .5, DCE). Les routeurs ont déjà un module HWIC-2T.</p>`,
 topo:`  PC-ECOLE --[R-ECOLE] S0/0/0 ===10.1.1.0/30=== S0/0/0 (DCE) [R-MAIRIE] S0/0/1 (DCE) ===10.1.1.4/30=== S0/0/0 [R-MEDIA]-- PC-MEDIA
  172.16.2.1    G0/0 .254   .2                  .1     G0/0 .254    .5                     .6   G0/0 .254   172.16.3.1
                                                         |
                                                     PC-MAIRIE 172.16.1.1
  (PC branchés directement sur G0/0, câble croisé)`,
 steps:[
 {id:'intf',titre:'Interfaces des trois routeurs',min:20,notion:'Interfaces LAN et série, /30, clock rate (cours Routeurs)',
  obj:'Adresser et allumer toutes les interfaces.',
  consigne:`<p>Câble selon le schéma (R-MAIRIE côté DCE sur ses deux liaisons). Noms <code>R-MAIRIE</code>, <code>R-ECOLE</code>, <code>R-MEDIA</code>. Configure toutes les interfaces du schéma, horloge 128000 sur les côtés DCE, et allume-les.</p>`,
  ind:[`Chaque liaison /30 a 2 adresses utilisables : .1/.2 pour la première, .5/.6 pour la seconde. La mairie, côté DCE, donne l’horloge sur ses deux interfaces série.`,`Fais un routeur à la fois. Masque /30 = 255.255.255.252, /24 = 255.255.255.0. clock rate seulement sur R-MAIRIE.`,`R-MAIRIE : <code>interface s0/0/1</code> → <code>ip address 10.1.1.5 255.255.255.252</code> → <code>clock rate 128000</code> → <code>no shutdown</code>`],
  sol:[{h:'Sur R-MAIRIE',c:[['hostname R-MAIRIE',''],['interface g0/0',''],['ip address 172.16.1.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.1.1.1 255.255.255.252',''],['clock rate 128000','Côté DCE.'],['no shutdown',''],['interface s0/0/1',''],['ip address 10.1.1.5 255.255.255.252',''],['clock rate 128000',''],['no shutdown',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-ECOLE',c:[['hostname R-ECOLE',''],['interface g0/0',''],['ip address 172.16.2.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.1.1.2 255.255.255.252',''],['no shutdown',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-MEDIA',c:[['hostname R-MEDIA',''],['interface g0/0',''],['ip address 172.16.3.254 255.255.255.0',''],['no shutdown',''],['interface s0/0/0',''],['ip address 10.1.1.6 255.255.255.252',''],['no shutdown',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip interface brief</code> : tout en up / up. Depuis R-MAIRIE, <code>ping 10.1.1.2</code> et <code>ping 10.1.1.6</code> répondent.`,
  chk:{dev:[{h:'R-MAIRIE',ifs:L6IF.M,save:true},{h:'R-ECOLE',ifs:L6IF.E,save:true},{h:'R-MEDIA',ifs:L6IF.B,save:true}]}},
 {id:'ospf',titre:'OSPF dans la zone 0',min:20,notion:'OSPF : router ospf, network + masque générique + area 0 (cours Routeurs)',
  obj:'Faire annoncer par chaque routeur tous ses réseaux.',
  consigne:`<p>Sur chaque routeur, active OSPF (processus 1) et annonce chacun de ses réseaux (LAN et liaisons) dans la zone 0.</p>`,
  ind:[`OSPF annonce les réseaux des interfaces que tu « inclus » avec des lignes network. Une ligne par réseau branché sur le routeur, toutes dans la même zone.`,`La ligne network prend le réseau, son masque générique (l’inverse du masque : /24 → 0.0.0.255, /30 → 0.0.0.3) et la zone. Le numéro de processus est local (1 partout, c’est plus simple).`,`<code>router ospf 1</code> → <code>network 172.16.1.0 0.0.0.___ area 0</code> → <code>network 10.1.1.0 0.0.0._ area 0</code> …`],
  sol:[{h:'Sur R-MAIRIE',c:[['router ospf 1',''],['network 172.16.1.0 0.0.0.255 area 0','Son LAN.'],['network 10.1.1.0 0.0.0.3 area 0','Liaison école.'],['network 10.1.1.4 0.0.0.3 area 0','Liaison médiathèque.'],['end · copy running-config startup-config','']]},
   {h:'Sur R-ECOLE',c:[['router ospf 1',''],['network 172.16.2.0 0.0.0.255 area 0',''],['network 10.1.1.0 0.0.0.3 area 0',''],['end · copy running-config startup-config','']]},
   {h:'Sur R-MEDIA',c:[['router ospf 1',''],['network 172.16.3.0 0.0.0.255 area 0',''],['network 10.1.1.4 0.0.0.3 area 0',''],['end · copy running-config startup-config','']]}],
  test:`Messages « Nbr … from LOADING to FULL » sur la console ; <code>show ip ospf neighbor</code> : voisins en FULL.`,
  chk:{dev:[{h:'R-MAIRIE',ospf:[['172.16.1.0',24],['10.1.1.0',30],['10.1.1.4',30]],save:true},{h:'R-ECOLE',ospf:[['172.16.2.0',24],['10.1.1.0',30]],save:true},{h:'R-MEDIA',ospf:[['172.16.3.0',24],['10.1.1.4',30]],save:true}]}},
 {id:'pc',titre:'PC et tests de bout en bout',min:10,notion:'Passerelle, ping entre sites',
  obj:'Vérifier que les trois sites communiquent.',
  consigne:`<p>IP fixes : PC-MAIRIE <code>172.16.1.1</code>, PC-ECOLE <code>172.16.2.1</code>, PC-MEDIA <code>172.16.3.1</code>, /24, passerelle .254. Teste PC-ECOLE → PC-MEDIA (il traverse la mairie).</p>`,
  ind:[`Chaque PC a pour passerelle le routeur de son site.`,`Si le ping échoue : sur R-ECOLE, la table de routage contient-elle une ligne O vers 172.16.3.0 ?`,`PC-ECOLE : 172.16.2.1 / 255.255.255.0 / passerelle 172.16.2.<b>___</b>`],
  sol:[{h:'Sur les PC',c:[['PC-MAIRIE','172.16.1.1 / 255.255.255.0 / passerelle 172.16.1.254'],['PC-ECOLE','172.16.2.1 / 255.255.255.0 / passerelle 172.16.2.254'],['PC-MEDIA','172.16.3.1 / 255.255.255.0 / passerelle 172.16.3.254']]}],
  test:`PC-ECOLE → <code>ping 172.16.3.1</code> répond ; <code>tracert 172.16.3.1</code> passe par 10.1.1.1.`,
  chk:{pcs:[{n:'PC-MAIRIE',ip:'172.16.1.1',p:24,gw:'172.16.1.254'},{n:'PC-ECOLE',ip:'172.16.2.1',p:24,gw:'172.16.2.254'},{n:'PC-MEDIA',ip:'172.16.3.1',p:24,gw:'172.16.3.254'}],ping:'un ping de l’école vers la médiathèque',pingWhy:'Regarde show ip route sur chaque routeur : il faut des lignes O vers les LAN des autres sites.'}},
 {id:'verif',titre:'Vérifier OSPF comme devant le jury',min:10,notion:'show ip route (O, DA 110), show ip ospf neighbor',
  obj:'Lire la table de routage et les voisins.',
  consigne:`<p>Sur R-ECOLE, affiche la table de routage et les voisins OSPF. Explique : que veut dire « O », et que représentent les deux nombres entre crochets ?</p>`,
  ind:[`Deux commandes show : les routes, et les voisins du protocole.`,`Dans la table, O = appris par OSPF ; entre crochets : [distance administrative / métrique (coût)].`,`<code>show ip route</code> · <code>show ip ospf ________</code>`],
  sol:[{h:'Sur R-ECOLE (#)',c:[['show ip route','O 172.16.1.0/24 et O 172.16.3.0/24 [110/x] via 10.1.1.1 : appris par OSPF ; 110 = distance administrative d’OSPF, x = coût.'],['show ip ospf neighbor','Un voisin (R-MAIRIE) en FULL.']]}],
  test:`Deux routes O vers les autres LAN, et un voisin FULL.`,
  chk:{dev:[{h:'R-ECOLE',what:'la sortie de show ip route',help:'Sur R-ECOLE : <code>show ip route</code> (et <code>show ip ospf neighbor</code>).',rtNeed:[['O','172.16.1.0',24],['O','172.16.3.0',24],['C','172.16.2.0',24]]}]}}
 ],
 pauses:[],
 memo:[{h:'OSPF',c:[['router ospf 1','Processus local.'],['network RÉSEAU MASQUE_GÉNÉRIQUE area 0','Une ligne par réseau du routeur.'],['/24 → 0.0.0.255 · /30 → 0.0.0.3','Masque générique = 255.255.255.255 − masque.'],['show ip ospf neighbor · show ip route','FULL ; routes O [110/coût].']]}]
});

/* ============================== LAB 7 : DHCP pour deux VLAN ============================== */
L.push({id:'l7',lab:true,num:7,niveau:'VLAN, routeur et DHCP',court:'Lab 7 · DHCP',titre:'Lab 7 : un serveur DHCP dans chaque VLAN',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Clinique des Tilleuls</strong> (fictive) : les <strong>soignants</strong> (VLAN 10) et l’<strong>accueil</strong> (VLAN 20). Les PC ne doivent plus être configurés à la main : ils reçoivent leur adresse par <strong>DHCP</strong>, d’un serveur placé dans leur VLAN. Un serveur DNS (IP fixe) est dans le VLAN 10.</p>
<p>VLAN 10 SOIGNANTS <code>192.168.10.0/24</code>, VLAN 20 ACCUEIL <code>192.168.20.0/24</code> ; passerelles .254 ; SRV-DNS <code>192.168.10.10</code> ; adresses .1 à .10 de chaque réseau réservées (jamais distribuées).</p>`,
 topo:`        [R-CLINIQUE] 1941
             | G0/0 (.10 et .20)
             | G0/1 trunk
        [SW-CLINIQUE] 2960
   Fa0/1   Fa0/2   Fa0/3     |  Fa0/11   Fa0/12   Fa0/13
   PC-S1   PC-S2   SRV-DNS   |  PC-A1    PC-A2    SRV-ACC
   VLAN 10 SOIGNANTS (DHCP)  |  VLAN 20 ACCUEIL (DHCP)
   SRV-DNS 192.168.10.10 et SRV-ACC 192.168.20.10 (fixes, serveurs DHCP)`,
 steps:[
 {id:'sw',titre:'Le switch : VLAN, ports et trunk',min:15,notion:'VLAN, ports access, trunk (fiche VLAN)',
  obj:'Préparer le switch.',
  consigne:`<p>Câble selon le schéma. Switch <code>SW-CLINIQUE</code> : VLAN 10 <code>SOIGNANTS</code> (Fa0/1, Fa0/2, Fa0/3) et VLAN 20 <code>ACCUEIL</code> (Fa0/11, Fa0/12), en access ; G0/1 en trunk.</p>`,
  ind:[`Comme au lab 3, avec un port de plus dans le VLAN 10 pour le serveur.`,`interface range permet de régler Fa0/1 à Fa0/3 d’un coup.`,`<code>interface range fa0/1 - 3</code> → <code>switchport mode access</code> → <code>switchport access vlan 10</code> · <code>interface g0/1</code> → <code>switchport mode trunk</code>`],
  sol:[{h:'Sur SW-CLINIQUE',c:[['hostname SW-CLINIQUE',''],['vlan 10',''],['name SOIGNANTS',''],['vlan 20',''],['name ACCUEIL',''],['interface range fa0/1 - 3',''],['switchport mode access',''],['switchport access vlan 10',''],['interface range fa0/11 - 12',''],['switchport mode access',''],['switchport access vlan 20',''],['interface g0/1',''],['switchport mode trunk',''],['end · copy running-config startup-config','']]}],
  test:`<code>show vlan brief</code> et <code>show interfaces trunk</code> conformes au schéma.`,
  chk:{dev:[{h:'SW-CLINIQUE',what:'la sortie de show vlan brief et de show running-config',help:'Sur le switch : <code>show vlan brief</code> puis <code>show running-config</code>.',vlans:[[10,'SOIGNANTS'],[20,'ACCUEIL']],acc:{'fa0/1':10,'fa0/2':10,'fa0/3':10,'fa0/11':20,'fa0/12':20},trunk:['g0/1'],save:true}]}},
 {id:'roas',titre:'Le routeur : sous-interfaces',min:10,notion:'Router-on-a-stick (fiche VLAN)',
  obj:'Donner une passerelle à chaque VLAN.',
  consigne:`<p>Routeur <code>R-CLINIQUE</code> : G0/0 allumée ; G0/0.10 <code>192.168.10.254/24</code>, G0/0.20 <code>192.168.20.254/24</code>.</p>`,
  ind:[`Une sous-interface par VLAN, avec l’étiquette du VLAN et la passerelle.`,`Encapsulation avant l’adresse ; G0/0 allumée.`,`<code>interface g0/0.20</code> → <code>encapsulation dot1Q 20</code> → <code>ip address 192.168.20.254 255.255.255.0</code>`],
  sol:[{h:'Sur R-CLINIQUE',c:[['hostname R-CLINIQUE',''],['interface g0/0',''],['no shutdown',''],['interface g0/0.10',''],['encapsulation dot1Q 10',''],['ip address 192.168.10.254 255.255.255.0',''],['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 192.168.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`G0/0.10 et G0/0.20 up / up.`,
  chk:{dev:[{h:'R-CLINIQUE',subs:{par:'g0/0',l:[[10,'192.168.10.254',24],[20,'192.168.20.254',24]]},save:true}]}},
 {id:'dhcp',titre:'Un serveur DHCP par VLAN',min:20,notion:'Serveur DHCP réglé dans sa fenêtre Services : pool, passerelle (option 3), DNS (option 6), première adresse, masque, nombre d’adresses (cours DHCP)',
  obj:'Faire distribuer une adresse, une passerelle et un DNS à chaque VLAN, depuis un serveur placé dans ce VLAN.',
  consigne:`<p>Donne au serveur SRV-DNS son IP fixe <code>192.168.10.10/24</code> (passerelle .254). Il sera aussi le serveur DHCP du VLAN 10. Ajoute <strong>SRV-ACC</strong> sur Fa0/13 du switch (port en access VLAN 20), IP fixe <code>192.168.20.10/24</code>, passerelle .254 : c’est le serveur DHCP du VLAN 20.</p><p>Sur chaque serveur : Services > DHCP, Service On, un pool pour son VLAN : passerelle .254, DNS 192.168.10.10, adresses à partir de .11 (les .1 à .10 restent pour les IP fixes). <strong>Rien à taper sur le routeur.</strong></p><p>Pourquoi un serveur par réseau : un PC qui cherche une adresse envoie un broadcast (un message à tout son réseau local). Le routeur ne le laisse pas passer : le serveur doit donc être dans le même réseau (le même VLAN) que les PC.</p>`,
  ind:[`Un serveur par VLAN, chacun dans le VLAN qu’il sert. Pour chaque pool : passerelle, DNS, première adresse, masque, nombre d’adresses.`,`Serveur › Services › DHCP (à gauche) › Service On. Modifie « serverPool » : Default Gateway, DNS Server, Start IP Address, Subnet Mask, Maximum Number of Users, puis Save.`,`SRV-DNS : Start IP 192.168.10.___, masque 255.255.255.___, ___ adresses (jusqu’à .253). SRV-ACC : Start IP 192.168.20.___. Switch : <code>interface fa0/13</code> → <code>switchport access vlan __</code>`],
  sol:[{h:'Sur SW-CLINIQUE',c:[['interface fa0/13',''],['switchport mode access',''],['switchport access vlan 20','Le port de SRV-ACC dans le VLAN 20.'],['end · copy running-config startup-config','']]},
   {h:'SRV-DNS (VLAN 10)',c:[['Desktop › IP Configuration : 192.168.10.10 / 255.255.255.0 / 192.168.10.254','IP fixe.'],['SRV-DNS > Services > DHCP : Service On',''],['Pool Name : SOIGNANTS (en modifiant serverPool), puis Default Gateway : 192.168.10.254','Passerelle donnée aux PC (option 3).'],['DNS Server : 192.168.10.10','Serveur DNS donné aux PC (option 6).'],['Start IP Address : 192.168.10.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.10.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.10.11 à 192.168.10.253.']]},
   {h:'SRV-ACC (VLAN 20)',c:[['Desktop › IP Configuration : 192.168.20.10 / 255.255.255.0 / 192.168.20.254','IP fixe.'],['SRV-ACC > Services > DHCP : Service On',''],['Pool Name : ACCUEIL (en modifiant serverPool), puis Default Gateway : 192.168.20.254','Passerelle donnée aux PC (option 3).'],['DNS Server : 192.168.10.10','Serveur DNS donné aux PC (option 6).'],['Start IP Address : 192.168.20.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.20.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.20.11 à 192.168.20.253.']]}],
  test:`Un PC de chaque VLAN passé en DHCP reçoit .11, la passerelle .254 de son VLAN et le DNS 192.168.10.10. Le réglage des serveurs ne se voit pas dans un show : colle l’<code>ipconfig /all</code> des PC.`,
  chk:{dhcp:[{net:'192.168.10.0',p:24,gw:'192.168.10.254',dns:'192.168.10.10',ex:['192.168.10.1','192.168.10.10']},{net:'192.168.20.0',p:24,gw:'192.168.20.254',dns:'192.168.10.10',ex:['192.168.20.1','192.168.20.10']}],pcsLab:'Un PC de chaque VLAN en DHCP : ipconfig /all'}},
 {id:'pc',titre:'Les PC en DHCP',min:15,notion:'Client DHCP : ipconfig /all, /renew, APIPA 169.254 (cours DHCP)',
  obj:'Passer les PC en DHCP et vérifier ce qu’ils reçoivent.',
  consigne:`<p>Passe les 4 PC en DHCP. Sur un PC de chaque VLAN : <code>ipconfig /all</code>, puis ping du serveur DNS (192.168.10.10) et d’un PC de l’autre VLAN.</p>`,
  ind:[`Un PC en DHCP demande tout seul : adresse, masque, passerelle, DNS.`,`Desktop › IP Configuration › DHCP. Si l’adresse commence par 169.254, aucun serveur n’a répondu : vérifie le serveur DHCP de son VLAN (Service On, pool) et le port du serveur.`,`<code>ipconfig /all</code> → IPv4 192.168.__.11 et plus, passerelle .254, DNS 192.168.10.10 · <code>ping 192.168.10.10</code>`],
  sol:[{h:'Sur les PC',c:[['Desktop › IP Configuration › DHCP','« DHCP request successful ».'],['Command Prompt : ipconfig /all','Adresse à partir de .11, passerelle .254 de son VLAN, DNS 192.168.10.10.'],['ping 192.168.10.10','Le serveur répond (depuis les deux VLAN).']]}],
  test:`Les PC ont une adresse à partir de .11, la bonne passerelle et le DNS ; les pings répondent.`,
  chk:{dhcp:[{net:'192.168.10.0',p:24,gw:'192.168.10.254',dns:'192.168.10.10',ex:['192.168.10.1','192.168.10.10']},{net:'192.168.20.0',p:24,gw:'192.168.20.254',dns:'192.168.10.10',ex:['192.168.20.1','192.168.20.10']}],pcsLab:'PC : ipconfig /all, puis ping',ping:'un ping vers le serveur DNS'}}
 ],
 pauses:[],
 memo:[{h:'DHCP (serveur)',c:[['Serveur › Services › DHCP : Service On','Active le service.'],['Default Gateway · DNS Server · Start IP Address · Subnet Mask · Maximum Number of Users · Save','Un pool par réseau.'],['Un serveur dans chaque VLAN','Le broadcast DHCP ne traverse pas le routeur.']]},{h:'Client',c:[['ipconfig /all · /release · /renew','Voir, rendre, redemander.'],['169.254.x.x','Aucun serveur DHCP n’a répondu.']]}]
});

/* ============================== LAB 8 : NAT statique et PAT (guidé) ============================== */
const L8R={ifs:[['g0/0','192.168.50.254',24,{lab:'LAN'}],['g0/1','203.0.113.1',29,{lab:'vers le fournisseur'}]]};
L.push({id:'l8',lab:true,num:8,niveau:'NAT et PAT (guidé)',court:'Lab 8 · NAT + PAT guidé',titre:'Lab 8 : NAT statique et PAT, pas à pas',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Agence Horizon Voyages</strong> (fictive) a un réseau privé <code>192.168.50.0/24</code> : deux PC et un serveur web <strong>SRV-WEB</strong> (<code>192.168.50.10</code>). Son fournisseur d’accès lui donne le petit bloc public <code>203.0.113.0/29</code>.</p>
<p>Objectifs : 1) les PC sortent sur Internet en partageant l’adresse publique du routeur (<strong>PAT</strong>) ; 2) le serveur web est joignable depuis Internet sur une adresse publique fixe, <code>203.0.113.3</code> (<strong>NAT statique</strong>). « Internet » est simulé par le routeur du fournisseur R-FAI et son interface Loopback 0 (<code>198.51.100.1</code>). Ces plages sont réservées aux exemples de documentation.</p>`,
 topo:`  PC1 .1 ─┐                                         203.0.113.0/29
  PC2 .2 ─┼─ [SW-HORIZON] ── G0/0 [R-HORIZON] G0/1 ══════════════ G0/0 [R-FAI]  Lo0 198.51.100.1
  SRV-WEB ┘   192.168.50.0/24   .254           .1        (croisé)  .6          (« Internet »)
  .10                                    publique du serveur : .3`,
 steps:[
 {id:'prep',titre:'Préparer le réseau et « Internet »',min:12,notion:'Adresses privées / publiques, route par défaut (cours NAT/PAT, cours Routeurs)',
  obj:'Construire la topologie et donner au routeur sa sortie vers le fournisseur.',
  guide:{
   role:`<p>Les adresses <code>192.168.x.x</code> sont <strong>privées</strong> : elles ne sont jamais routées sur Internet. Pour sortir, le routeur de l’agence devra remplacer l’adresse privée par une adresse <strong>publique</strong> : c’est la <strong>NAT</strong> (traduction d’adresses). Avant cela, on construit le réseau et la sortie vers le fournisseur.</p>`,
   demarche:[
    {h:'Dans Packet Tracer',c:[['1 routeur 2911 (R-HORIZON), 1 routeur 1941 (R-FAI), 1 switch 2960, 2 PC, 1 serveur (SRV-WEB)','Le 2911 a 3 ports G0/0, G0/1 et G0/2 : le dernier servira à la fin du lab. Le 1941 n’en a que 2.'],['Câbles droits : PC, serveur et R-HORIZON G0/0 sur le switch',''],['Câble croisé : R-HORIZON G0/1 → R-FAI G0/0','Routeur à routeur en cuivre.']]},
    {h:'Sur R-FAI (le fournisseur)',c:[['enable · configure terminal · hostname R-FAI',''],['interface g0/0',''],['ip address 203.0.113.6 255.255.255.248','Le /29 du client : 8 adresses (.0 à .7), 6 utilisables.'],['no shutdown',''],['interface loopback 0','Interface virtuelle, toujours active.'],['ip address 198.51.100.1 255.255.255.0','Simule un serveur sur Internet. R-FAI ne connaît pas 192.168.50.0 : comme sur Internet.']]},
    {h:'Sur R-HORIZON',c:[['hostname R-HORIZON',''],['interface g0/0',''],['ip address 192.168.50.254 255.255.255.0',''],['no shutdown',''],['interface g0/1',''],['ip address 203.0.113.1 255.255.255.248','Adresse publique du routeur.'],['no shutdown',''],['exit',''],['ip route 0.0.0.0 0.0.0.0 203.0.113.6','Route par défaut : tout le reste part vers le fournisseur.']]},
    {h:'Sur les PC et le serveur',c:[['PC1','192.168.50.1 / 255.255.255.0 / passerelle 192.168.50.254'],['PC2','192.168.50.2 / 255.255.255.0 / passerelle 192.168.50.254'],['SRV-WEB','192.168.50.10 / 255.255.255.0 / passerelle 192.168.50.254 (Services › HTTP : On)']]}],
   verif:[['PC1 : ping 192.168.50.254','La passerelle répond.'],['PC1 : ping 198.51.100.1','Échec : le paquet arrive chez R-FAI avec une source privée, et R-FAI ne sait pas lui répondre. C’est ce que la NAT va régler.']],
   doc:NAT_DOC},
  consigne:`<p>Fais la démarche ci-dessus, puis vérifie ta configuration avec « Vérifier ma réponse ».</p>`,
  ind:[`Trois blocs : les câbles, les adresses des deux routeurs, la route par défaut de R-HORIZON.`,`Un /29 s’écrit 255.255.255.248. La route par défaut part vers l’adresse de R-FAI.`,`<code>ip route 0.0.0.0 0.0.0.0 203.0.113._</code>`],
  sol:[{h:'Sur R-HORIZON',c:[['hostname R-HORIZON',''],['interface g0/0 · ip address 192.168.50.254 255.255.255.0 · no shutdown',''],['interface g0/1 · ip address 203.0.113.1 255.255.255.248 · no shutdown',''],['ip route 0.0.0.0 0.0.0.0 203.0.113.6','']]},{h:'Sur R-FAI',c:[['hostname R-FAI',''],['interface g0/0 · ip address 203.0.113.6 255.255.255.248 · no shutdown',''],['interface loopback 0 · ip address 198.51.100.1 255.255.255.0','']]}],
  test:`R-HORIZON → <code>ping 203.0.113.6</code> répond ; PC1 → <code>ping 198.51.100.1</code> échoue (normal avant la NAT).`,
  chk:{dev:[{h:'R-HORIZON',ifs:L8R.ifs,routes:[['198.51.100.0',24,'203.0.113.6',{def:true}]]},{h:'R-FAI',ifs:[['g0/0','203.0.113.6',29],['lo0','198.51.100.1',24,{noup:true,lab:'« Internet »'}]]}]}},
 {id:'pat',titre:'PAT guidé : les PC sortent sur Internet',min:18,notion:'PAT (overload) : plusieurs postes, une adresse publique, distingués par les ports (cours NAT/PAT)',
  obj:'Faire partager l’adresse publique du routeur à tous les postes.',
  guide:{
   role:`<p>La <strong>PAT</strong> (traduction d’adresse et de port, mot-clé <code>overload</code>) remplace l’adresse source privée de chaque paquet par l’adresse publique du routeur, et garde l’association dans une table : <strong>Inside local</strong> (l’adresse privée du PC) → <strong>Inside global</strong> (l’adresse publique, avec un numéro de port pour distinguer les postes). C’est ce que fait ta box à la maison.</p><p>Il faut dire au routeur 3 choses : quelles interfaces sont côté privé (<em>inside</em>) et côté Internet (<em>outside</em>), quelles adresses traduire (une liste d’accès), et en quelle adresse les traduire.</p>`,
   demarche:[{h:'Sur R-HORIZON (configure terminal)',c:[
    ['access-list 1 permit 192.168.50.0 0.0.0.255','Liste des adresses à traduire : tout le LAN (masque générique, comme pour OSPF).'],
    ['interface g0/0',''],['ip nat inside','Côté réseau privé.'],
    ['interface g0/1',''],['ip nat outside','Côté Internet.'],['exit',''],
    ['ip nat inside source list 1 interface g0/1 overload','« Traduis les sources de la liste 1 en l’adresse de G0/1, en partageant (overload) ». '],
    ['end · copy running-config startup-config','']]}],
   verif:[['PC1 puis PC2 : ping 198.51.100.1','Ça répond.'],['R-HORIZON : show ip nat translations','Juste après les pings : lignes icmp, Inside global 203.0.113.1:x et Inside local 192.168.50.1:x / .2:x. Même adresse publique pour les deux PC, ports différents.']],
   doc:NAT_DOC},
  consigne:`<p><strong>À toi de jouer :</strong> après la démarche, fais pinguer 198.51.100.1 par PC1 et PC2, puis affiche la table de traduction. Explique à voix haute la différence entre Inside local et Inside global.</p>`,
  ind:[`Trois réglages : inside/outside sur les interfaces, la liste des adresses, la règle de traduction.`,`La liste d’accès prend un masque générique (0.0.0.255 pour un /24). La règle utilise l’interface G0/1 et le mot overload.`,`<code>access-list 1 permit 192.168.50.0 0.0.0.___</code> · <code>ip nat ______</code> / <code>ip nat _______</code> · <code>ip nat inside source list 1 interface g0/1 ________</code>`],
  sol:[{h:'Sur R-HORIZON',c:[['access-list 1 permit 192.168.50.0 0.0.0.255',''],['interface g0/0',''],['ip nat inside',''],['interface g0/1',''],['ip nat outside',''],['exit',''],['ip nat inside source list 1 interface g0/1 overload',''],['end · copy running-config startup-config','']]}],
  test:`Les pings vers 198.51.100.1 répondent ; <code>show ip nat translations</code> montre 203.0.113.1 comme Inside global pour les deux PC.`,
  chk:{dev:[{h:'R-HORIZON',nat:{in:['g0/0'],out:'g0/1',pat:[['192.168.50.0',24]]},save:true}],ping:'un ping de PC1 vers 198.51.100.1',pcsLab:'PC : ping 198.51.100.1',pingWhy:'Vérifie ip nat inside / outside, la liste 1 et la règle overload, puis la route par défaut.'}},
 {id:'stat',titre:'NAT statique guidé : publier le serveur web',min:15,notion:'NAT statique : une adresse privée ↔ une adresse publique fixe (cours NAT/PAT)',
  obj:'Rendre SRV-WEB joignable depuis Internet sur 203.0.113.3.',
  guide:{
   role:`<p>La PAT ne marche que dans un sens : un PC de l’agence ouvre la connexion. Pour qu’un client sur Internet puisse joindre le <strong>serveur</strong>, il lui faut une adresse publique <strong>fixe</strong>, toujours associée à la même adresse privée : c’est la <strong>NAT statique</strong>. Ici : <code>192.168.50.10</code> (Inside local) ↔ <code>203.0.113.3</code> (Inside global). Le routeur répond à la place du serveur pour l’adresse 203.0.113.3 sur le réseau du fournisseur.</p>`,
   demarche:[{h:'Sur R-HORIZON (configure terminal)',c:[
    ['ip nat inside source static 192.168.50.10 203.0.113.3','Association fixe, dans les deux sens. Les interfaces inside / outside sont déjà marquées.'],
    ['end · copy running-config startup-config','']]}],
   verif:[['R-FAI : ping 203.0.113.3','Ça répond : c’est le serveur, traduit par R-HORIZON.'],['Pour le fun : sur R-FAI il n’y a pas de navigateur, mais un PC branché côté fournisseur pourrait ouvrir http://203.0.113.3',''],['R-HORIZON : show ip nat translations','Une ligne fixe « --- 203.0.113.3 192.168.50.10 --- --- » (toujours présente), plus les lignes du ping.']],
   doc:NAT_DOC},
  consigne:`<p><strong>À toi de jouer :</strong> après la démarche, depuis R-FAI, <code>ping 203.0.113.3</code>, puis affiche la table de traduction de R-HORIZON. Pourquoi la ligne du serveur reste-t-elle même sans trafic ?</p>`,
  ind:[`Une seule commande : elle associe l’adresse privée du serveur à son adresse publique.`,`Mode configuration globale ; d’abord l’adresse privée (inside local), puis la publique (inside global).`,`<code>ip nat inside source ______ 192.168.50.10 203.0.113._</code>`],
  sol:[{h:'Sur R-HORIZON',c:[['ip nat inside source static 192.168.50.10 203.0.113.3','Traduction fixe du serveur.'],['end · copy running-config startup-config','']]}],
  test:`R-FAI → <code>ping 203.0.113.3</code> répond ; la ligne statique apparaît dans <code>show ip nat translations</code>.`,
  chk:{dev:[{h:'R-HORIZON',nat:{in:['g0/0'],out:'g0/1',stat:[['192.168.50.10','203.0.113.3']]},save:true}],ping:'le ping de R-FAI vers 203.0.113.3',pcsOpt:true,pcsLab:'R-FAI : ping 203.0.113.3 (facultatif)'}},
 {id:'toi',titre:'À toi de jouer : un 2e serveur et un 2e réseau',min:15,notion:'NAT statique et liste d’accès de la PAT',
  obj:'Appliquer seul ce que tu viens de faire.',
  consigne:`<p>L’agence ajoute : 1) un serveur de messagerie <strong>SRV-MAIL</strong> en <code>192.168.50.11</code>, à publier sur <code>203.0.113.4</code> ; 2) un réseau Wi-Fi invités <code>192.168.60.0/24</code> (sur G0/2 du routeur, en .254), qui doit sortir sur Internet par la même PAT. Configure R-HORIZON (et le serveur).</p>`,
  ind:[`Deux ajouts : une 2e traduction fixe, et un 2e réseau dans la liste des adresses traduites. Le nouveau réseau arrive par une nouvelle interface : de quel côté est-elle ?`,`Ajoute une ligne à la même liste d’accès 1 ; la règle PAT ne change pas. G0/2 reçoit son adresse, no shutdown et ip nat inside.`,`<code>ip nat inside source static 192.168.50.11 203.0.113._</code> · <code>access-list 1 permit 192.168.60.0 0.0.0.255</code> · <code>interface g0/2</code> → <code>ip address 192.168.60.254 255.255.255.0</code> → <code>ip nat ______</code> → <code>no shutdown</code>`],
  sol:[{h:'Sur R-HORIZON',c:[['ip nat inside source static 192.168.50.11 203.0.113.4','Publie SRV-MAIL.'],['access-list 1 permit 192.168.60.0 0.0.0.255','Le réseau invités sera traduit aussi.'],['interface g0/2',''],['ip address 192.168.60.254 255.255.255.0',''],['ip nat inside','Côté privé.'],['no shutdown',''],['end · copy running-config startup-config','']]},{h:'Sur SRV-MAIL',c:[['IP Configuration','192.168.50.11 / 255.255.255.0 / passerelle 192.168.50.254']]}],
  test:`R-FAI → <code>ping 203.0.113.4</code> répond ; un PC branché sur G0/2 (192.168.60.1, passerelle .254) joint 198.51.100.1.`,
  chk:{dev:[{h:'R-HORIZON',ifs:[['g0/2','192.168.60.254',24,{lab:'réseau invités'}]],nat:{in:['g0/0','g0/2'],out:'g0/1',stat:[['192.168.50.10','203.0.113.3'],['192.168.50.11','203.0.113.4']],pat:[['192.168.50.0',24],['192.168.60.0',24]]},save:true}]}}
 ],
 pauses:[],
 memo:[{h:'NAT / PAT',c:[['ip nat inside / ip nat outside','Sur l’interface côté privé / côté Internet.'],['access-list 1 permit RÉSEAU MASQUE_GÉNÉRIQUE','Adresses à traduire (PAT).'],['ip nat inside source list 1 interface g0/1 overload','PAT : tous derrière l’adresse de G0/1.'],['ip nat inside source static PRIVÉE PUBLIQUE','NAT statique : publier un serveur.'],['show ip nat translations','Inside local → Inside global.']]}]
});

/* ============================== LAB 9 : HSRP ============================== */
L.push({id:'l9',lab:true,num:9,niveau:'2 routeurs, HSRP (guidé)',court:'Lab 9 · HSRP',titre:'Lab 9 : une passerelle de secours avec HSRP',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Cabinet Arnaud</strong> (fictif) ne veut plus perdre le réseau quand son routeur tombe. Deux routeurs partagent une <strong>passerelle virtuelle</strong> <code>192.168.30.254</code> : si le principal tombe, le secours prend le relais sans toucher aux PC.</p>
<p>Réseau <code>192.168.30.0/24</code> : R-PRINCIPAL <code>.252</code>, R-SECOURS <code>.253</code>, passerelle virtuelle <code>.254</code> (groupe HSRP 1), PC <code>.1</code> et <code>.2</code>.</p>`,
 topo:`   [R-PRINCIPAL] .252        [R-SECOURS] .253
         G0/0 |                   | G0/0
        Fa0/23|                   |Fa0/24
              +---[SW-ARNAUD]-----+       passerelle virtuelle : 192.168.30.254
                  Fa0/1   Fa0/2
                  PC1 .1  PC2 .2`,
 steps:[
 {id:'intf',titre:'Les deux routeurs et les PC',min:12,notion:'Interfaces LAN, passerelle des PC',
  obj:'Mettre en place le réseau de base.',
  consigne:`<p>Câble selon le schéma (câbles droits). R-PRINCIPAL G0/0 <code>192.168.30.252/24</code>, R-SECOURS G0/0 <code>192.168.30.253/24</code>, allumées. PC1 <code>.1</code> et PC2 <code>.2</code>, /24, passerelle <code>192.168.30.254</code> (elle ne répond pas encore : normal).</p>`,
  ind:[`Chaque routeur a sa propre adresse réelle ; les PC, eux, utiliseront l’adresse virtuelle comme passerelle.`,`Configure chaque G0/0 (adresse, no shutdown) et nomme les routeurs.`,`<code>interface g0/0</code> → <code>ip address 192.168.30.25_ 255.255.255.0</code> → <code>no shutdown</code>`],
  sol:[{h:'Sur R-PRINCIPAL',c:[['hostname R-PRINCIPAL',''],['interface g0/0',''],['ip address 192.168.30.252 255.255.255.0',''],['no shutdown','']]},{h:'Sur R-SECOURS',c:[['hostname R-SECOURS',''],['interface g0/0',''],['ip address 192.168.30.253 255.255.255.0',''],['no shutdown','']]},{h:'Sur les PC',c:[['PC1','192.168.30.1 / 255.255.255.0 / passerelle 192.168.30.254'],['PC2','192.168.30.2 / 255.255.255.0 / passerelle 192.168.30.254']]}],
  test:`PC1 → <code>ping 192.168.30.252</code> et <code>.253</code> répondent ; <code>ping 192.168.30.254</code> échoue (pas encore de HSRP).`,
  chk:{dev:[{h:'R-PRINCIPAL',ifs:[['g0/0','192.168.30.252',24]]},{h:'R-SECOURS',ifs:[['g0/0','192.168.30.253',24]]}],pcs:[{n:'PC1',ip:'192.168.30.1',p:24,gw:'192.168.30.254'},{n:'PC2',ip:'192.168.30.2',p:24,gw:'192.168.30.254'}],pcsOpt:true}},
 {id:'hsrp',titre:'HSRP guidé',min:20,notion:'HSRP : groupe, adresse virtuelle, priorité, preempt (TP 2.4.3.4)',
  obj:'Créer la passerelle virtuelle partagée par les deux routeurs.',
  guide:{
   role:`<p><strong>HSRP</strong> fait travailler deux routeurs en équipe : un <strong>actif</strong> répond pour l’adresse virtuelle (192.168.30.254), l’autre est en <strong>veille</strong> (standby) et surveille. Si l’actif tombe, le standby devient actif en quelques secondes. Le routeur actif est celui qui a la plus haute <strong>priorité</strong> (100 par défaut) ; avec <strong>preempt</strong>, il reprend sa place quand il revient.</p>`,
   demarche:[{h:'Sur R-PRINCIPAL (configure terminal)',c:[
    ['interface g0/0',''],['standby 1 ip 192.168.30.254','Groupe 1, adresse virtuelle = passerelle des PC.'],['standby 1 priority 150','Plus haute que 100 : il sera actif.'],['standby 1 preempt','Reprend le rôle actif après une panne.'],['end · copy running-config startup-config','']]}],
   verif:[['R-PRINCIPAL : show standby brief','State Active, Virtual IP 192.168.30.254.'],['PC1 : ping 192.168.30.254','La passerelle virtuelle répond.']],
   doc:`Commandes du TP 2.4.3.4 « Configuration des protocoles HSRP et GLBP » (partie 2), vérifiées sur la documentation Cisco (guide « Configuring HSRP »).`},
  consigne:`<p><strong>À toi de jouer :</strong> configure R-SECOURS dans le même groupe HSRP, avec la même adresse virtuelle et la priorité par défaut.</p>`,
  ind:[`Même groupe, même adresse virtuelle : sinon les deux routeurs ne travaillent pas ensemble.`,`Une seule commande suffit sur R-SECOURS (sa priorité reste 100 par défaut, donc il sera standby).`,`<code>interface g0/0</code> → <code>standby _ ip 192.168.30.254</code>`],
  sol:[{h:'Sur R-PRINCIPAL',c:[['interface g0/0',''],['standby 1 ip 192.168.30.254',''],['standby 1 priority 150',''],['standby 1 preempt',''],['end · copy running-config startup-config','']]},{h:'Sur R-SECOURS',c:[['interface g0/0',''],['standby 1 ip 192.168.30.254','Même groupe, même adresse virtuelle ; priorité 100 par défaut.'],['end · copy running-config startup-config','']]}],
  test:`<code>show standby brief</code> : R-PRINCIPAL Active, R-SECOURS Standby.`,
  chk:{dev:[{h:'R-PRINCIPAL',hsrp:{c:'g0/0',g:1,vip:'192.168.30.254',act:true},save:true},{h:'R-SECOURS',hsrp:{c:'g0/0',g:1,vip:'192.168.30.254'},save:true}]}},
 {id:'ping',titre:'Les PC utilisent la passerelle virtuelle',min:8,notion:'Passerelle virtuelle',
  obj:'Vérifier que les PC joignent la passerelle virtuelle.',
  consigne:`<p>Depuis PC1 : <code>ping 192.168.30.254</code>, puis <code>arp -a</code>. Quelle adresse MAC voit-il pour la passerelle ?</p>`,
  ind:[`La passerelle n’est plus un routeur précis mais une adresse partagée.`,`arp -a affiche les correspondances IP ↔ MAC connues du PC.`,`MAC virtuelle HSRP : <code>0000.0c07.ac__</code> (__ = numéro du groupe en hexadécimal)`],
  sol:[{h:'Sur PC1',c:[['ping 192.168.30.254','Répond.'],['arp -a','192.168.30.254 → 0000.0c07.ac01 : la MAC virtuelle du groupe 1, portée par le routeur actif.']]}],
  test:`Le ping répond ; la MAC de .254 est 0000.0c07.ac01.`,
  chk:{ping:'un ping vers 192.168.30.254',pcsLab:'PC1 : ping 192.168.30.254'}},
 {id:'panne',titre:'Test de panne : le principal tombe',min:15,notion:'Bascule HSRP',
  obj:'Prouver que la passerelle survit à la panne du routeur principal.',
  consigne:`<p>Lance <code>ping -t 192.168.30.254</code> sur PC1 (ou plusieurs pings). Éteins l’interface G0/0 de R-PRINCIPAL. Observe les pings, puis affiche l’état HSRP de R-SECOURS.</p>`,
  ind:[`On simule la panne en éteignant l’interface du principal.`,`Sur R-SECOURS, la commande qui résume l’état HSRP doit montrer qu’il est devenu actif.`,`R-PRINCIPAL : <code>interface g0/0</code> → <code>________</code> · R-SECOURS : <code>show standby ______</code>`],
  sol:[{h:'Sur R-PRINCIPAL',c:[['interface g0/0',''],['shutdown','Simule la panne.']]},{h:'Sur R-SECOURS',c:[['show standby brief','State : Active (message %HSRP-6-STATECHANGE … Standby -> Active).']]},{h:'Sur PC1',c:[['ping 192.168.30.254','Un ou deux paquets perdus pendant la bascule, puis ça répond à nouveau.']]}],
  test:`R-SECOURS passe Active ; les pings reprennent après 1 ou 2 pertes.`,
  chk:{dev:[{h:'R-SECOURS',what:'la sortie de show standby brief',help:'Sur R-SECOURS : <code>show standby brief</code>.',sb:{g:1,st:'active'}},{h:'R-PRINCIPAL',what:'la sortie de show ip interface brief',help:'Sur R-PRINCIPAL : <code>show ip interface brief</code>.',state:[['g0/0','shut']]}]}},
 {id:'retour',titre:'Retour du principal (preempt)',min:5,notion:'preempt',
  obj:'Vérifier que le principal reprend sa place.',
  consigne:`<p>Rallume G0/0 de R-PRINCIPAL et attends quelques secondes. Qui est actif ? Pourquoi ?</p>`,
  ind:[`Le principal a une priorité plus haute… mais cela suffit-il pour reprendre la place ?`,`C’est preempt qui l’autorise à reprendre le rôle actif.`,`<code>no shutdown</code> · <code>show standby brief</code> sur R-PRINCIPAL → Active`],
  sol:[{h:'Sur R-PRINCIPAL',c:[['interface g0/0 · no shutdown',''],['show standby brief','Active à nouveau, grâce à priority 150 + preempt.']]}],
  test:`R-PRINCIPAL redevient Active, R-SECOURS Standby.`,
  chk:{dev:[{h:'R-PRINCIPAL',what:'la sortie de show standby brief',help:'Sur R-PRINCIPAL : <code>show standby brief</code>.',sb:{g:1,st:'active'}}]}}
 ],
 pauses:[],
 memo:[{h:'HSRP',c:[['standby 1 ip ADRESSE_VIRTUELLE','Même groupe et même adresse sur les deux routeurs.'],['standby 1 priority 150 · standby 1 preempt','Sur le principal.'],['show standby brief','Active / Standby.'],['Passerelle des PC = adresse virtuelle','MAC 0000.0c07.acXX.']]}]
});

/* ============================== LAB 10 : dépannage complet ============================== */
const L10SW=`enable
configure terminal
hostname SW-LEROY
vlan 10
 name BUREAU
vlan 20
 name QUAI
interface range fa0/1 - 2
 switchport mode access
 switchport access vlan 10
interface fa0/11
 switchport mode access
 switchport access vlan 20
interface fa0/12
 switchport mode access
 switchport access vlan 10
interface g0/1
 switchport mode trunk
end`;
const L10R1=`enable
configure terminal
hostname R-LEROY
interface g0/0
 no shutdown
interface g0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.254 255.255.255.0
interface g0/0.20
 encapsulation dot1Q 2
 ip address 192.168.20.254 255.255.255.0
interface g0/1
 ip address 10.0.0.1 255.255.255.252
 shutdown
exit
ip route 192.168.30.0 255.255.255.0 10.0.0.2
end`;
const L10R2=`enable
configure terminal
hostname R-DEPOT
interface g0/0
 ip address 192.168.30.254 255.255.255.0
 no shutdown
interface g0/1
 ip address 10.0.0.2 255.255.255.252
 no shutdown
exit
ip route 192.168.10.0 255.255.255.0 10.0.0.1
ip route 192.168.20.0 255.255.255.0 10.0.0.5
end`;
const pre=t=>`<pre class="ecf-topo">${t}</pre>`;
L.push({id:'l10',lab:true,num:10,niveau:'Dépannage complet',court:'Lab 10 · Dépannage',titre:'Lab 10 : cinq pannes à retrouver',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Transports Leroy</strong> (fictifs) : un siège avec deux VLAN (BUREAU 10, QUAI 20) en router-on-a-stick, relié à un <strong>dépôt</strong> par un câble entre routeurs. Un technicien pressé a tout configuré… avec <strong>cinq erreurs</strong>. Tu charges sa configuration, puis tu joues le technicien qui répare, symptôme par symptôme.</p>
<p>Plan : VLAN 10 <code>192.168.10.0/24</code>, VLAN 20 <code>192.168.20.0/24</code>, dépôt <code>192.168.30.0/24</code> (passerelles .254) ; liaison R-LEROY G0/1 <code>10.0.0.1/30</code> ↔ R-DEPOT G0/1 <code>10.0.0.2/30</code>.</p>`,
 topo:`        [R-LEROY] G0/1 .1 ===10.0.0.0/30 (croisé)=== .2 G0/1 [R-DEPOT] G0/0 .254 --- PC-DEPOT 192.168.30.1
           | G0/0 (.10 / .20)                                         (câble croisé, en direct)
           | G0/1 trunk
        [SW-LEROY]
   Fa0/1   Fa0/2  |  Fa0/11   Fa0/12
   PC-BU1  PC-BU2 |  PC-QU1   PC-QU2
   .10.1   .10.2  |  .20.1    .20.2      (passerelles .254)`,
 steps:[
 {id:'charge',titre:'Charger la configuration de départ',min:10,notion:'Méthode de dépannage : du plus proche au plus loin (cours Initiation aux réseaux)',
  obj:'Mettre en place le réseau « cassé ».',
  consigne:`<p>Construis la topologie et câble-la. Dans le CLI de chaque équipement, colle le script correspondant (copie le bloc, puis clic droit › coller ou Ctrl+V dans le CLI). Configure les PC avec les adresses du schéma, sauf <strong>PC-DEPOT</strong> : passerelle <code>192.168.30.25</code> (c’est la 5<sup>e</sup> erreur, faite exprès). Ne lis pas les scripts en détail : les erreurs y sont cachées. Puis réponds aux questions de méthode.</p>
<p><strong>SW-LEROY</strong></p>${pre(L10SW)}<p><strong>R-LEROY</strong></p>${pre(L10R1)}<p><strong>R-DEPOT</strong></p>${pre(L10R2)}`,
  ind:[`Le CLI accepte un collage de plusieurs lignes : elles s’exécutent comme si tu les tapais.`,`Colle chaque script en mode utilisateur (Router&gt; ou Switch&gt;) : il commence par enable.`,`Ordre conseillé : switch, R-LEROY, R-DEPOT, puis les PC.`],
  sol:[{h:'Méthode',c:[['Couche par couche, du plus proche au plus loin','Câbles et voyants → interfaces (up/up) → VLAN et trunk → adresses et passerelles → routes.'],['Un test à la fois, et noter le résultat','Ping de la passerelle, puis du même réseau, puis d’un autre réseau.']]}],
  test:`Les trois équipements ont leur nom d’hôte ; les PC ont leur adresse.`,
  chk:{quiz:[
   {q:'Un PC ne joint rien. Premier test logique ?',o:['Ping d’un serveur distant','Ping de sa propre passerelle','Redémarrer le routeur','Changer le câble'],a:1,w:'on commence au plus proche : si la passerelle ne répond pas, inutile de chercher plus loin.'},
   {q:'Deux PC du même VLAN ne se joignent pas. Où chercher en premier ?',o:['Les routes du routeur','Le VLAN des ports sur le switch','Le NAT','Le DNS'],a:1,w:'dans un même VLAN, le routeur ne sert pas : c’est le switch (VLAN des ports) et les adresses.'},
   {q:'Quelle commande montre « administratively down » ?',o:['show vlan brief','show ip interface brief','show ip route','ipconfig'],a:1,w:'show ip interface brief résume l’état de chaque interface.'}]}},
 {id:'p1',titre:'Panne 1 : « PC-QU2 ne joint pas son collègue »',min:10,notion:'Diagnostic VLAN : show vlan brief',
  obj:'Corriger la panne du quai.',
  consigne:`<p>Symptôme : PC-QU2 ne joint pas PC-QU1 (même service, même réseau). Trouve et corrige.</p>`,
  ind:[`Même réseau, même service : le routeur n’intervient pas. Reste le switch.`,`Regarde dans quel VLAN est chaque port des PC du quai.`,`<code>show vlan brief</code> → <code>interface fa0/12</code> → <code>switchport access vlan __</code>`],
  sol:[{h:'Sur SW-LEROY',c:[['show vlan brief','Fa0/12 est dans le VLAN 10 au lieu du 20.'],['interface fa0/12',''],['switchport access vlan 20','']]}],
  test:`PC-QU2 → <code>ping 192.168.20.1</code> répond.`,
  chk:{dev:[{h:'SW-LEROY',what:'la sortie de show vlan brief',help:'Après ta correction : <code>show vlan brief</code>.',acc:{'fa0/1':10,'fa0/2':10,'fa0/11':20,'fa0/12':20}}]}},
 {id:'p2',titre:'Panne 2 : « le quai ne joint pas sa passerelle »',min:10,notion:'Sous-interface : encapsulation dot1Q',
  obj:'Corriger la passerelle du VLAN 20.',
  consigne:`<p>Symptôme : les PC du quai joignent leurs collègues, mais pas 192.168.20.254. Le bureau, lui, joint sa passerelle.</p>`,
  ind:[`Un seul VLAN touché, et le switch marche (panne 1 réglée) : regarde la sous-interface de ce VLAN sur le routeur.`,`L’état peut être up / up et la configuration fausse : lis la configuration de G0/0.20.`,`<code>show running-config</code> (partie interface GigabitEthernet0/0.20) → <code>encapsulation dot1Q __</code>`],
  sol:[{h:'Sur R-LEROY',c:[['show running-config','G0/0.20 : encapsulation dot1Q 2 au lieu de 20.'],['interface g0/0.20',''],['encapsulation dot1Q 20','IOS peut retirer l’adresse quand l’encapsulation change : vérifie-la et retape-la si besoin.'],['ip address 192.168.20.254 255.255.255.0','']]}],
  test:`PC-QU1 → <code>ping 192.168.20.254</code> et <code>ping 192.168.10.1</code> répondent.`,
  chk:{dev:[{h:'R-LEROY',subs:{par:'g0/0',l:[[10,'192.168.10.254',24],[20,'192.168.20.254',24]]}}]}},
 {id:'p3',titre:'Panne 3 : « personne ne joint le dépôt »',min:10,notion:'Interface éteinte : administratively down',
  obj:'Rétablir la liaison vers le dépôt.',
  consigne:`<p>Symptôme : aucun PC du siège ne joint le dépôt, et depuis R-LEROY <code>ping 10.0.0.2</code> échoue.</p>`,
  ind:[`Le routeur ne joint même pas son voisin direct : le problème est sur la liaison elle-même.`,`Regarde l’état des interfaces de R-LEROY.`,`<code>show ip interface brief</code> → G0/1 « administratively down » → <code>no ________</code>`],
  sol:[{h:'Sur R-LEROY',c:[['show ip interface brief','G0/1 : administratively down.'],['interface g0/1',''],['no shutdown','']]}],
  test:`R-LEROY → <code>ping 10.0.0.2</code> répond.`,
  chk:{dev:[{h:'R-LEROY',what:'la sortie de show ip interface brief',help:'Après ta correction : <code>show ip interface brief</code>.',state:[['g0/1','up']]}]}},
 {id:'p4',titre:'Panne 4 : « le bureau joint le dépôt, pas le quai »',min:10,notion:'Route statique : prochain saut',
  obj:'Corriger la route retour.',
  consigne:`<p>Symptôme : PC-BU1 joint PC-DEPOT (passerelle de PC-DEPOT mise à part, voir panne 5), mais pas PC-QU1. Indice : pense au chemin <em>retour</em>.</p>`,
  ind:[`L’aller marche (le siège connaît le dépôt). C’est le retour, depuis R-DEPOT vers le quai, qui coince.`,`Regarde les routes de R-DEPOT : le prochain saut vers 192.168.20.0 est-il bien l’adresse de R-LEROY sur la liaison ?`,`<code>show ip route</code> / <code>show running-config</code> · <code>no ip route 192.168.20.0 255.255.255.0 10.0.0.5</code> · <code>ip route 192.168.20.0 255.255.255.0 10.0.0._</code>`],
  sol:[{h:'Sur R-DEPOT',c:[['show running-config','ip route 192.168.20.0 … 10.0.0.5 : ce voisin n’existe pas.'],['no ip route 192.168.20.0 255.255.255.0 10.0.0.5',''],['ip route 192.168.20.0 255.255.255.0 10.0.0.1','']]}],
  test:`Depuis R-DEPOT, <code>ping 192.168.20.254</code> répond.`,
  chk:{dev:[{h:'R-DEPOT',routes:[['192.168.10.0',24,'10.0.0.1'],['192.168.20.0',24,'10.0.0.1']]}]}},
 {id:'p5',titre:'Panne 5 : « PC-DEPOT ne sort pas de son réseau »',min:10,notion:'Passerelle d’un poste',
  obj:'Corriger le poste du dépôt, puis sauvegarder.',
  consigne:`<p>Symptôme : PC-DEPOT joint son routeur (192.168.30.254) mais aucun autre réseau. Corrige, teste tout, puis sauvegarde les trois équipements.</p>`,
  ind:[`Il joint son routeur mais ne sort pas : à qui envoie-t-il les paquets destinés aux autres réseaux ?`,`Compare la passerelle de ipconfig à l’adresse du routeur.`,`<code>ipconfig</code> → Default Gateway 192.168.30.<b>___</b> · puis <code>copy running-config startup-config</code> sur les 3 équipements`],
  sol:[{h:'Sur PC-DEPOT',c:[['Desktop › IP Configuration','192.168.30.1 / 255.255.255.0 / passerelle 192.168.30.254']]},{h:'Sur les 3 équipements',c:[['copy running-config startup-config','']]}],
  test:`PC-DEPOT joint PC-BU1 et PC-QU1.`,
  chk:{pcs:[{n:'PC-DEPOT',ip:'192.168.30.1',p:24,gw:'192.168.30.254'}],ping:'un ping de PC-DEPOT vers un PC du siège',pcsLab:'PC-DEPOT : ipconfig, puis ping'}}
 ],
 pauses:[],
 memo:[{h:'Méthode',c:[['Du plus proche au plus loin','Passerelle → même réseau → autre réseau.'],['show vlan brief','VLAN des ports.'],['show ip interface brief','administratively down = shutdown.'],['show running-config','Encapsulation, routes, adresses.'],['ipconfig','Adresse, masque, passerelle du poste.']]}]
});

window.ECF_DATA.push(...L);
})();
