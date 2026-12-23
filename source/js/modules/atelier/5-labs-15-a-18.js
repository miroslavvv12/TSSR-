/* Labs 15 à 18 : RIP v2 (1 h), routes statiques sur 3 routeurs (1 h), puis deux grands labs de 2 h.
   Même format que labs1.js / labs2.js (vérification décrite par chk). Entreprises fictives. */
(()=>{
const L=[];
const NAT_DOC=`Notion NAT/PAT : ton cours NAT/PAT. Syntaxe Cisco (<code>ip nat inside</code> / <code>outside</code>, <code>ip nat inside source list … interface … overload</code>, <code>ip nat inside source static</code>) : documentation Cisco officielle, guide « Configuring NAT for IP Address Conservation ».`;
/* bloc de solution « interfaces d'un routeur » */
const IFSOL=(h,ifs)=>({h:`Sur ${h}`,c:[[`hostname ${h}`,''],...ifs.flatMap(([c,ip,p,o])=>[[`interface ${c}`,o&&o.lab?o.lab:''],[`ip address ${ip} ${p===24?'255.255.255.0':p===30?'255.255.255.252':'255.255.255.248'}`,''],...(o&&o.dce?[['clock rate 128000','Côté DCE seulement.']]:[]),['no shutdown','']]),['end · copy running-config startup-config','']]});
const RIPSOL=(h,lan)=>({h:`Sur ${h}`,c:[['router rip','Mode de configuration RIP.'],['version 2','RIP v2 envoie les masques.'],[`network ${lan}`,'Son LAN (réseau de classe C).'],['network 10.0.0.0','Les liaisons série : RIP prend le réseau « par classe », 10.0.0.0 couvre les deux /30.'],['passive-interface g0/0','Pas de mises à jour RIP vers le LAN (aucun routeur de ce côté).'],['no auto-summary','Désactive le résumé automatique.'],['end · copy running-config startup-config','']]});

/* ============================== LAB 15 : RIP v2 sur trois routeurs ============================== */
const R15={N:[['g0/0','192.168.11.254',24,{lab:'LAN Nord'}],['s0/0/0','10.11.0.1',30,{lab:'vers le centre',dce:true}]],
 C:[['g0/0','192.168.12.254',24,{lab:'LAN Centre'}],['s0/0/0','10.11.0.2',30,{lab:'vers le nord',dte:true}],['s0/0/1','10.11.0.5',30,{lab:'vers le sud',dce:true}]],
 S:[['g0/0','192.168.13.254',24,{lab:'LAN Sud'}],['s0/0/0','10.11.0.6',30,{lab:'vers le centre',dte:true}]]};
L.push({id:'l15',lab:true,num:15,niveau:'3 routeurs, RIP v2',court:'Lab 15 · RIP v2',titre:'Lab 15 : trois ateliers reliés par RIP v2',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Imprimerie Garnier</strong> (fictive) a trois ateliers en ligne : <strong>nord</strong>, <strong>centre</strong>, <strong>sud</strong>, reliés par deux liaisons série. Les routeurs s’échangent leurs réseaux avec <strong>RIP version 2</strong> : chaque routeur annonce ses réseaux à ses voisins, et le chemin choisi est celui qui traverse le moins de routeurs (le nombre de sauts).</p>
<p>LAN : nord <code>192.168.11.0/24</code>, centre <code>192.168.12.0/24</code>, sud <code>192.168.13.0/24</code> (routeurs en .254, un PC en .1). Liaisons : nord–centre <code>10.11.0.0/30</code> (nord .1, DCE), centre–sud <code>10.11.0.4/30</code> (centre .5, DCE). Les routeurs ont un module HWIC-2T.</p>`,
 topo:`  PC-NORD --[R-NORD] S0/0/0 (DCE) ==10.11.0.0/30== S0/0/0 [R-CENTRE] S0/0/1 (DCE) ==10.11.0.4/30== S0/0/0 [R-SUD]-- PC-SUD
  .11.1      G0/0 .254   .1                          .2        G0/0 .254   .5                         .6   G0/0 .254   .13.1
                                                                  |
                                                            PC-CENTRE 192.168.12.1
  (PC branchés directement sur G0/0, câble croisé)`,
 steps:[
 {id:'intf',titre:'Interfaces des trois routeurs',min:18,notion:'Interfaces LAN et série, /30, clock rate (cours Routeurs)',
  obj:'Adresser et allumer toutes les interfaces.',
  consigne:`<p>Câble selon le schéma (R-NORD côté DCE vers le centre, R-CENTRE côté DCE vers le sud). Noms <code>R-NORD</code>, <code>R-CENTRE</code>, <code>R-SUD</code>. Configure toutes les interfaces, horloge 128000 côté DCE, allume-les, sauvegarde.</p>`,
  ind:[`Chaque /30 a deux adresses utilisables : .1/.2 pour la 1re liaison, .5/.6 pour la 2e. R-CENTRE a trois interfaces.`,`/30 = 255.255.255.252. clock rate seulement sur les interfaces côté DCE (R-NORD S0/0/0 et R-CENTRE S0/0/1).`,`R-CENTRE : <code>interface s0/0/1</code> → <code>ip address 10.11.0.5 255.255.255.252</code> → <code>clock rate 128000</code> → <code>no shutdown</code>`],
  sol:[IFSOL('R-NORD',R15.N),IFSOL('R-CENTRE',R15.C),IFSOL('R-SUD',R15.S)],
  test:`<code>show ip interface brief</code> : tout en up / up. R-CENTRE joint <code>10.11.0.1</code> et <code>10.11.0.6</code>.`,
  chk:{dev:[{h:'R-NORD',ifs:R15.N,save:true},{h:'R-CENTRE',ifs:R15.C,save:true},{h:'R-SUD',ifs:R15.S,save:true}]}},
 {id:'rip',titre:'RIP version 2',min:15,notion:'RIP v2 : router rip, version 2, network par classe, passive-interface (fiche Routage dynamique § 3)',
  obj:'Faire annoncer par chaque routeur tous ses réseaux.',
  consigne:`<p>Sur chaque routeur : RIP version 2, annonce de tous ses réseaux, pas de mises à jour vers le LAN (passive-interface), pas de résumé automatique.</p>`,
  ind:[`RIP annonce les réseaux « par classe » : pas de masque dans la ligne network. Les deux /30 font partie du même réseau de classe A.`,`Mode config-router (router rip), puis version, une ligne network par réseau de classe, passive-interface vers le LAN, no auto-summary.`,`<code>router rip</code> → <code>version _</code> → <code>network 192.168.1_.0</code> → <code>network __.0.0.0</code> → <code>passive-interface g0/0</code> → <code>no auto-summary</code>`],
  sol:[RIPSOL('R-NORD','192.168.11.0'),RIPSOL('R-CENTRE','192.168.12.0'),RIPSOL('R-SUD','192.168.13.0')],
  test:`Attends ~30 s : <code>show ip route</code> montre des lignes <strong>R</strong> ; <code>show ip protocols</code> indique RIP version 2.`,
  chk:{dev:[{h:'R-NORD',rip:['192.168.11.0','10.11.0.0'],save:true},{h:'R-CENTRE',rip:['192.168.12.0','10.11.0.0'],save:true},{h:'R-SUD',rip:['192.168.13.0','10.11.0.0'],save:true}]}},
 {id:'pc',titre:'PC et test de bout en bout',min:7,notion:'Passerelle par défaut',
  obj:'Vérifier que le nord joint le sud.',
  consigne:`<p>PC-NORD <code>192.168.11.1</code>, PC-CENTRE <code>192.168.12.1</code>, PC-SUD <code>192.168.13.1</code>, /24, passerelle .254. Teste PC-NORD → PC-SUD.</p>`,
  ind:[`Passerelle = le routeur de son atelier.`,`Si le ping échoue : sur R-NORD, y a-t-il une ligne R vers 192.168.13.0 ?`,`PC-SUD : 192.168.13.1 / 255.255.255.0 / passerelle 192.168.13.<b>___</b>`],
  sol:[{h:'Sur les PC',c:[['PC-NORD','192.168.11.1 / 255.255.255.0 / passerelle 192.168.11.254'],['PC-CENTRE','192.168.12.1 / 255.255.255.0 / passerelle 192.168.12.254'],['PC-SUD','192.168.13.1 / 255.255.255.0 / passerelle 192.168.13.254']]}],
  test:`PC-NORD → <code>ping 192.168.13.1</code> répond.`,
  chk:{pcs:[{n:'PC-NORD',ip:'192.168.11.1',p:24,gw:'192.168.11.254'},{n:'PC-CENTRE',ip:'192.168.12.1',p:24,gw:'192.168.12.254'},{n:'PC-SUD',ip:'192.168.13.1',p:24,gw:'192.168.13.254'}],ping:'un ping du nord vers le sud',pingWhy:'Regarde show ip route sur chaque routeur : il faut des lignes R vers les LAN des autres ateliers.'}},
 {id:'verif',titre:'Lire la table de routage RIP',min:8,notion:'show ip route : R, [120/sauts] (fiche Routage dynamique § 7)',
  obj:'Expliquer les routes RIP comme devant le jury.',
  consigne:`<p>Sur R-NORD, affiche la table de routage. Explique : que veut dire <code>[120/2]</code> sur la route vers le sud ?</p>`,
  ind:[`Une seule commande show pour la table de routage.`,`R = appris par RIP ; entre crochets : distance administrative / métrique. Pour RIP, la métrique est le nombre de sauts (routeurs traversés).`,`<code>show ip route</code> → <code>R 192.168.13.0/24 [120/_] via 10.11.0.2</code>`],
  sol:[{h:'Sur R-NORD (#)',c:[['show ip route','R 192.168.12.0/24 [120/1] et R 192.168.13.0/24 [120/2] via 10.11.0.2 : 120 = distance administrative de RIP, 2 = deux routeurs à traverser.']]}],
  test:`Trois lignes R : 192.168.12.0, 192.168.13.0 et 10.11.0.4/30.`,
  chk:{quiz:[{q:'Dans [120/2], que vaut 2 ?',o:['La distance administrative','Le nombre de sauts (routeurs à traverser)','La bande passante','Le numéro de processus'],a:1,w:'pour RIP, la métrique est le nombre de sauts ; 120 est la distance administrative.'}],
   dev:[{h:'R-NORD',what:'la sortie de show ip route',help:'Sur R-NORD : <code>show ip route</code>.',rtNeed:[['R','192.168.12.0',24],['R','192.168.13.0',24],['R','10.11.0.4',30]]}]}},
 {id:'panne',titre:'Dépannage : deux pannes RIP',min:12,notion:'Diagnostic RIP : show ip protocols, show running-config',
  obj:'Retrouver deux pannes à partir des symptômes.',
  consigne:`<p>Introduis ces pannes, puis oublie-les : sur R-CENTRE <code>router rip</code> → <code>passive-interface s0/0/1</code> ; sur R-SUD <code>router rip</code> → <code>no network 192.168.13.0</code>. Attends 3 minutes (les anciennes routes RIP expirent).</p><p>Symptôme : « le sud ne joint plus personne, et plus personne ne joint le LAN sud ». Diagnostique et corrige.</p>`,
  ind:[`Deux causes possibles pour un réseau qui n’est plus appris : le routeur ne l’annonce plus, ou un routeur sur le chemin n’envoie plus ses mises à jour.`,`<code>show ip protocols</code> liste les réseaux annoncés et les interfaces passives ; compare avec la configuration attendue.`,`R-CENTRE : <code>router rip</code> → <code>no passive-interface s0/0/1</code> · R-SUD : <code>router rip</code> → <code>network 192.168.13.0</code>`],
  sol:[{h:'Sur R-CENTRE',c:[['show ip protocols','« Passive Interface(s): Serial0/0/1 » : RIP n’envoie plus rien vers le sud.'],['router rip',''],['no passive-interface s0/0/1','']]},{h:'Sur R-SUD',c:[['show ip protocols','192.168.13.0 manque dans « Routing for Networks ».'],['router rip',''],['network 192.168.13.0','']]}],
  test:`Après ~30 s, PC-NORD joint à nouveau PC-SUD.`,
  chk:{dev:[{h:'R-CENTRE',what:'la partie router rip de show running-config',help:'Après ta correction, sur R-CENTRE : <code>show running-config</code>.',rip:['192.168.12.0','10.11.0.0']},{h:'R-SUD',what:'la partie router rip de show running-config',help:'Après ta correction, sur R-SUD : <code>show running-config</code>.',rip:['192.168.13.0','10.11.0.0']}]}}
 ],
 pauses:[],
 memo:[{h:'RIP v2',c:[['router rip · version 2','Mode RIP, version 2 (masques envoyés).'],['network RÉSEAU_DE_CLASSE','Sans masque : 10.0.0.0, 172.16.0.0, 192.168.x.0.'],['passive-interface g0/0','Pas de mises à jour vers le LAN.'],['no auto-summary','Pas de résumé automatique.'],['show ip route · show ip protocols','R [120/sauts] ; réseaux annoncés, interfaces passives.']]}]
});

/* ============================== LAB 16 : routes statiques sur trois routeurs ============================== */
const R16={O:[['g0/0','192.168.31.254',24,{lab:'LAN Ouest'}],['s0/0/0','10.30.0.1',30,{lab:'vers le milieu',dce:true}]],
 M:[['g0/0','192.168.32.254',24,{lab:'LAN Milieu'}],['s0/0/0','10.30.0.2',30,{lab:'vers l’ouest',dte:true}],['s0/0/1','10.30.0.5',30,{lab:'vers l’est',dce:true}]],
 E:[['g0/0','192.168.33.254',24,{lab:'LAN Est'}],['s0/0/0','10.30.0.6',30,{lab:'vers le milieu',dte:true}]]};
const ST16={O:[['192.168.32.0',24,'10.30.0.2'],['192.168.33.0',24,'10.30.0.2'],['10.30.0.4',30,'10.30.0.2']],
 M:[['192.168.31.0',24,'10.30.0.1'],['192.168.33.0',24,'10.30.0.6']],
 E:[['192.168.31.0',24,'10.30.0.5'],['192.168.32.0',24,'10.30.0.5'],['10.30.0.0',30,'10.30.0.5']]};
const rl=([n,p,nh])=>[`ip route ${n} ${p===24?'255.255.255.0':'255.255.255.252'} ${nh}`,''];
L.push({id:'l16',lab:true,num:16,niveau:'3 routeurs, routes statiques',court:'Lab 16 · Routes statiques',titre:'Lab 16 : toutes les routes à la main sur trois routeurs',jour:'Lab d’1 heure',debut:'18:30',
 contexte:`<p><strong>Fromagerie Blanc</strong> (fictive) : trois sites en ligne, <strong>ouest</strong>, <strong>milieu</strong>, <strong>est</strong>. Pas de protocole de routage : <strong>c’est toi qui écris chaque route</strong>, dans les deux sens. Puis tu simplifies les sites du bout avec une route par défaut.</p>
<p>LAN : ouest <code>192.168.31.0/24</code>, milieu <code>192.168.32.0/24</code>, est <code>192.168.33.0/24</code> (routeurs .254, PC .1). Liaisons : ouest–milieu <code>10.30.0.0/30</code> (ouest .1, DCE), milieu–est <code>10.30.0.4/30</code> (milieu .5, DCE).</p>`,
 topo:`  PC-OUEST --[R-OUEST] S0/0/0 (DCE) ==10.30.0.0/30== S0/0/0 [R-MILIEU] S0/0/1 (DCE) ==10.30.0.4/30== S0/0/0 [R-EST]-- PC-EST
  .31.1      G0/0 .254   .1                          .2        G0/0 .254   .5                         .6  G0/0 .254  .33.1
                                                                  |
                                                            PC-MILIEU 192.168.32.1`,
 steps:[
 {id:'intf',titre:'Interfaces et PC',min:18,notion:'Interfaces LAN et série (cours Routeurs)',
  obj:'Adresser les trois routeurs et les PC.',
  consigne:`<p>Câble (R-OUEST DCE vers le milieu, R-MILIEU DCE vers l’est). Noms <code>R-OUEST</code>, <code>R-MILIEU</code>, <code>R-EST</code> ; toutes les interfaces du schéma, horloge côté DCE, allumées, sauvegardées. Configure aussi les 3 PC (.1, passerelle .254).</p>`,
  ind:[`Comme au lab 15 : deux /30, R-MILIEU a trois interfaces.`,`clock rate sur R-OUEST S0/0/0 et R-MILIEU S0/0/1.`,`<code>interface s0/0/0</code> → <code>ip address 10.30.0.1 255.255.255.252</code> → <code>clock rate 128000</code> → <code>no shutdown</code>`],
  sol:[IFSOL('R-OUEST',R16.O),IFSOL('R-MILIEU',R16.M),IFSOL('R-EST',R16.E),{h:'Sur les PC',c:[['PC-OUEST','192.168.31.1 / 255.255.255.0 / passerelle 192.168.31.254'],['PC-MILIEU','192.168.32.1 / 255.255.255.0 / passerelle 192.168.32.254'],['PC-EST','192.168.33.1 / 255.255.255.0 / passerelle 192.168.33.254']]}],
  test:`Tout en up / up ; chaque PC joint sa passerelle.`,
  chk:{dev:[{h:'R-OUEST',ifs:R16.O,save:true},{h:'R-MILIEU',ifs:R16.M,save:true},{h:'R-EST',ifs:R16.E,save:true}],pcs:[{n:'PC-OUEST',ip:'192.168.31.1',p:24,gw:'192.168.31.254'},{n:'PC-MILIEU',ip:'192.168.32.1',p:24,gw:'192.168.32.254'},{n:'PC-EST',ip:'192.168.33.1',p:24,gw:'192.168.33.254'}],pcsOpt:true,pcsLab:'PC : ipconfig (facultatif)'}},
 {id:'plan',titre:'Le plan de routage',min:7,notion:'Table de routage : réseaux connectés et réseaux distants',
  obj:'Savoir quelles routes écrire avant de taper.',
  consigne:`<p>Avant de taper, réfléchis : pour chaque routeur, quels réseaux ne sont <strong>pas</strong> branchés sur lui, et par quel voisin les joindre ? Réponds aux questions.</p>`,
  ind:[`Il y a 5 réseaux en tout (3 LAN, 2 liaisons). Un routeur connaît déjà ceux qui sont branchés sur lui.`,`Le prochain saut est toujours l’adresse du voisin sur la liaison commune.`,`R-OUEST connaît 2 réseaux ; il lui en manque <b>_</b>, tous via 10.30.0.<b>_</b>.`],
  sol:[{h:'Plan',c:[['R-OUEST : 192.168.32.0, 192.168.33.0, 10.30.0.4/30 via 10.30.0.2','3 routes.'],['R-MILIEU : 192.168.31.0 via 10.30.0.1, 192.168.33.0 via 10.30.0.6','2 routes (les deux liaisons sont connectées).'],['R-EST : 192.168.31.0, 192.168.32.0, 10.30.0.0/30 via 10.30.0.5','3 routes.']]}],
  test:`Tu sais combien de routes taper sur chaque routeur : 3, 2, 3.`,
  chk:{quiz:[
   {q:'Combien de routes statiques faut-il sur R-OUEST pour joindre tous les réseaux ?',o:['1','2','3','5'],a:2,w:'5 réseaux moins les 2 connectés : 192.168.32.0, 192.168.33.0 et 10.30.0.4/30.'},
   {q:'Prochain saut de R-OUEST vers 192.168.33.0 ?',o:['10.30.0.6','10.30.0.1','10.30.0.2','192.168.33.254'],a:2,w:'R-OUEST ne connaît que son voisin direct, R-MILIEU (10.30.0.2) ; c’est lui qui fera suivre.'},
   {q:'R-MILIEU a besoin de combien de routes ?',o:['0','2','3','4'],a:1,w:'les deux liaisons sont connectées ; il lui manque seulement les LAN ouest et est.'},
   {q:'Seules les routes de R-OUEST sont faites. PC-OUEST → PC-EST : que se passe-t-il ?',o:['Ça marche','Échec : R-EST et R-MILIEU ne savent pas renvoyer la réponse','Échec : le câble','Ça marche à moitié'],a:1,w:'il faut aussi la route retour sur chaque routeur.'}]}},
 {id:'static',titre:'Toutes les routes statiques',min:20,notion:'ip route réseau masque prochain-saut (cours Routeurs)',
  obj:'Écrire les 8 routes du plan.',
  consigne:`<p>Tape toutes les routes du plan sur les trois routeurs, sauvegarde, puis teste PC-OUEST → PC-EST.</p>`,
  ind:[`Une ligne par réseau manquant : réseau, masque, prochain saut.`,`Masque /24 = 255.255.255.0, /30 = 255.255.255.252. Le réseau est l’adresse de réseau (.0 ou .4), pas une adresse d’interface.`,`R-EST : <code>ip route 10.30.0.0 255.255.255.252 10.30.0._</code>`],
  sol:[{h:'Sur R-OUEST',c:[...ST16.O.map(rl),['end · copy running-config startup-config','']]},{h:'Sur R-MILIEU',c:[...ST16.M.map(rl),['end · copy running-config startup-config','']]},{h:'Sur R-EST',c:[...ST16.E.map(rl),['end · copy running-config startup-config','']]}],
  test:`PC-OUEST → <code>ping 192.168.33.1</code> répond ; <code>show ip route</code> montre les lignes S.`,
  chk:{dev:[{h:'R-OUEST',routes:ST16.O,save:true},{h:'R-MILIEU',routes:ST16.M,save:true},{h:'R-EST',routes:ST16.E,save:true}],ping:'un ping de PC-OUEST vers PC-EST',pcsOpt:true,pcsLab:'PC : ping ouest → est (facultatif)',pingWhy:'Il faut une route dans chaque sens, sur chaque routeur du chemin.'}},
 {id:'def',titre:'Routes par défaut aux deux bouts',min:15,notion:'Route par défaut 0.0.0.0 0.0.0.0 (cours Routeurs)',
  obj:'Remplacer les 3 routes des sites du bout par une seule route par défaut.',
  consigne:`<p>R-OUEST et R-EST n’ont qu’une sortie : R-MILIEU. Sur ces deux routeurs, supprime les 3 routes précises et remplace-les par une route par défaut. R-MILIEU garde ses routes (il a deux sorties). Teste de nouveau.</p>`,
  ind:[`Une route par défaut remplace toutes les routes qui partent vers le même voisin.`,`Supprime chaque route avec no devant la même ligne, puis ip route 0.0.0.0 0.0.0.0 voisin. Pourquoi pas sur R-MILIEU ? Il a deux sorties différentes.`,`<code>no ip route 192.168.32.0 255.255.255.0 10.30.0.2</code> (×3) · <code>ip route 0.0.0.0 0.0.0.0 10.30.0._</code>`],
  sol:[{h:'Sur R-OUEST',c:[...ST16.O.map(r=>['no '+rl(r)[0],'']),['ip route 0.0.0.0 0.0.0.0 10.30.0.2','Tout part vers R-MILIEU.'],['end · copy running-config startup-config','']]},{h:'Sur R-EST',c:[...ST16.E.map(r=>['no '+rl(r)[0],'']),['ip route 0.0.0.0 0.0.0.0 10.30.0.5',''],['end · copy running-config startup-config','']]}],
  test:`<code>show ip route</code> de R-OUEST : une seule ligne S* ; PC-OUEST joint toujours PC-EST.`,
  chk:{dev:[{h:'R-OUEST',routes:ST16.O.map(([n,p,nh])=>[n,p,nh,{def:true}]),save:true},{h:'R-EST',routes:ST16.E.map(([n,p,nh])=>[n,p,nh,{def:true}]),save:true}],ping:'un ping de PC-OUEST vers PC-EST',pcsLab:'PC-OUEST : ping 192.168.33.1'}}
 ],
 pauses:[],
 memo:[{h:'Routes statiques',c:[['ip route RÉSEAU MASQUE PROCHAIN_SAUT','Une par réseau non connecté, dans chaque sens.'],['ip route 0.0.0.0 0.0.0.0 PROCHAIN_SAUT','Route par défaut : un seul voisin de sortie.'],['no ip route …','Supprimer.'],['show ip route','C connecté, S statique, S* par défaut.']]}]
});

/* ============================== LAB 17 (2 h) : VLAN, routeur, liaison série, OSPF, DHCP ============================== */
const R17H=[['s0/0/0','10.40.0.1',30,{lab:'vers le spa',dce:true}]],R17S=[['g0/0','192.168.30.254',24,{lab:'LAN Spa'}],['s0/0/0','10.40.0.2',30,{lab:'vers l’hôtel',dte:true}]];
const P17=[{name:'ACCUEIL',net:'192.168.10.0',p:24,gw:'192.168.10.254',ex:['192.168.10.1','192.168.10.10']},{name:'PERSONNEL',net:'192.168.20.0',p:24,gw:'192.168.20.254',ex:['192.168.20.1','192.168.20.10']}],
 P17S=[{name:'SPA',net:'192.168.30.0',p:24,gw:'192.168.30.254',ex:['192.168.30.1','192.168.30.10']}];
const poolSol=d=>[[`ip dhcp excluded-address ${d.ex[0]} ${d.ex[1]}`,''],[`ip dhcp pool ${d.name}`,''],[`network ${d.net} 255.255.255.0`,''],[`default-router ${d.gw}`,'']];
L.push({id:'l17',lab:true,num:17,niveau:'Grand lab 2 h : VLAN, OSPF, DHCP par serveurs',court:'Lab 17 · 2 h VLAN+OSPF+DHCP',titre:'Lab 17 (2 h) : un hôtel, son spa, VLAN, OSPF et DHCP',jour:'Lab de 2 heures',debut:'18:30',
 contexte:`<p><strong>Hôtel Bellevue</strong> (fictif) : à l’hôtel, l’<strong>accueil</strong> (VLAN 10) et le <strong>personnel</strong> (VLAN 20) partagent un switch, routés par R-HOTEL en router-on-a-stick. Le <strong>spa</strong>, dans un bâtiment voisin, a son routeur R-SPA relié par une liaison série. Les deux routeurs s’échangent leurs réseaux par <strong>OSPF</strong>, et chaque réseau a son serveur <strong>DHCP</strong> (SRV-AC, SRV-PERS, SRV-SPA), branché dans ce réseau.</p>
<p>VLAN 10 ACCUEIL <code>192.168.10.0/24</code>, VLAN 20 PERSONNEL <code>192.168.20.0/24</code>, spa <code>192.168.30.0/24</code> (passerelles .254 ; adresses .1 à .10 exclues du DHCP) ; liaison <code>10.40.0.0/30</code> (hôtel .1, DCE ; spa .2).</p>`,
 topo:`                     [R-HOTEL] S0/0/0 (DCE) .1 ===10.40.0.0/30=== .2 S0/0/0 [R-SPA] G0/0 .254
                        | G0/0 (.10 / .20)                                  |
                        | G0/1 trunk                                    [SW-SPA] (non configuré)
                     [SW-HOTEL]                                       PC-SPA1  PC-SPA2
          Fa0/1  Fa0/2   |   Fa0/11  Fa0/12                           192.168.30.0/24 (DHCP)
          PC-AC1 PC-AC2  |   PC-PE1  PC-PE2
          VLAN 10 ACCUEIL|   VLAN 20 PERSONNEL   (tous en DHCP)
          + SRV-AC (Fa0/3, VLAN 10), SRV-PERS (Fa0/13, VLAN 20), SRV-SPA (switch du spa) : serveurs DHCP`,
 steps:[
 {id:'plan',titre:'Lire le cahier des charges',min:10,notion:'Méthode ECF : plan avant la configuration',
  obj:'Vérifier que tu as compris le travail avant de câbler.',
  consigne:`<p>Construis la topologie (HWIC-2T sur les deux routeurs), puis réponds aux questions.</p>`,
  ind:[`Relis le contexte : qui fait la passerelle de quel réseau, quel lien porte plusieurs VLAN.`,`Masque générique d’un /30 : 255.255.255.255 − 255.255.255.252.`,`Trunk sur <b>G0/1</b> du switch · masque générique /30 = 0.0.0.<b>_</b>`],
  sol:[{h:'Réponses',c:[['Trunk : SW-HOTEL G0/1','Il porte les VLAN 10 et 20 vers le routeur.'],['/30 → 0.0.0.3','Masque générique pour OSPF.'],['3 réseaux annoncés par R-HOTEL','192.168.10.0, 192.168.20.0, 10.40.0.0/30.']]}],
  test:`Topologie construite, questions justes.`,
  chk:{quiz:[
   {q:'Quel port doit être en trunk ?',o:['Fa0/1 du switch','G0/1 du switch','S0/0/0 de R-HOTEL','G0/0 de R-SPA'],a:1,w:'le lien switch–routeur porte les deux VLAN.'},
   {q:'Masque générique d’un /30 dans OSPF ?',o:['0.0.0.255','255.255.255.252','0.0.0.3','0.0.0.4'],a:2,w:'255.255.255.255 − 255.255.255.252 = 0.0.0.3.'},
   {q:'Combien de lignes network OSPF sur R-HOTEL ?',o:['1','2','3','4'],a:2,w:'les deux VLAN et la liaison série.'},
   {q:'Qui distribue les adresses du spa ?',o:['R-HOTEL','SRV-SPA, un serveur branché dans le LAN du spa','SW-SPA','Personne'],a:1,w:'un serveur DHCP doit être dans le même réseau que ses PC : la demande DHCP (broadcast) ne traverse pas un routeur.'}]}},
 {id:'sw',titre:'Le switch de l’hôtel',min:20,notion:'VLAN, ports access, trunk (fiche VLAN)',
  obj:'Créer les VLAN, ranger les ports, faire le trunk.',
  consigne:`<p>SW-HOTEL : VLAN 10 <code>ACCUEIL</code> (Fa0/1-2), VLAN 20 <code>PERSONNEL</code> (Fa0/11-12) en access, G0/1 en trunk, sauvegarde.</p>`,
  ind:[`Créer, nommer, ranger les ports, puis le trunk.`,`interface range pour deux ports d’un coup.`,`<code>vlan 10</code> → <code>name ACCUEIL</code> · <code>interface range fa0/1 - 2</code> → <code>switchport mode access</code> → <code>switchport access vlan 10</code> · <code>interface g0/1</code> → <code>switchport mode trunk</code>`],
  sol:[{h:'Sur SW-HOTEL',c:[['hostname SW-HOTEL',''],['vlan 10',''],['name ACCUEIL',''],['vlan 20',''],['name PERSONNEL',''],['interface range fa0/1 - 2',''],['switchport mode access',''],['switchport access vlan 10',''],['interface range fa0/11 - 12',''],['switchport mode access',''],['switchport access vlan 20',''],['interface g0/1',''],['switchport mode trunk',''],['end · copy running-config startup-config','']]}],
  test:`<code>show vlan brief</code> et <code>show interfaces trunk</code> conformes.`,
  chk:{dev:[{h:'SW-HOTEL',what:'la sortie de show vlan brief et de show running-config',help:'Sur le switch : <code>show vlan brief</code> puis <code>show running-config</code>.',vlans:[[10,'ACCUEIL'],[20,'PERSONNEL']],acc:{'fa0/1':10,'fa0/2':10,'fa0/11':20,'fa0/12':20},trunk:['g0/1'],save:true}]}},
 {id:'roas',titre:'R-HOTEL : sous-interfaces',min:15,notion:'Router-on-a-stick (fiche VLAN)',
  obj:'Donner une passerelle à chaque VLAN.',
  consigne:`<p>R-HOTEL : G0/0 allumée ; G0/0.10 <code>192.168.10.254/24</code>, G0/0.20 <code>192.168.20.254/24</code>.</p>`,
  ind:[`Une sous-interface par VLAN.`,`Encapsulation avant l’adresse ; G0/0 sans adresse mais allumée.`,`<code>interface g0/0.10</code> → <code>encapsulation dot1Q 10</code> → <code>ip address 192.168.10.254 255.255.255.0</code>`],
  sol:[{h:'Sur R-HOTEL',c:[['hostname R-HOTEL',''],['interface g0/0',''],['no shutdown',''],['interface g0/0.10',''],['encapsulation dot1Q 10',''],['ip address 192.168.10.254 255.255.255.0',''],['interface g0/0.20',''],['encapsulation dot1Q 20',''],['ip address 192.168.20.254 255.255.255.0',''],['end · copy running-config startup-config','']]}],
  test:`G0/0, G0/0.10, G0/0.20 up / up.`,
  chk:{dev:[{h:'R-HOTEL',subs:{par:'g0/0',l:[[10,'192.168.10.254',24],[20,'192.168.20.254',24]]},save:true}]}},
 {id:'wan',titre:'La liaison vers le spa',min:15,notion:'Liaison série, clock rate côté DCE (cours Routeurs)',
  obj:'Relier les deux routeurs.',
  consigne:`<p>R-HOTEL S0/0/0 <code>10.40.0.1/30</code> (DCE, horloge 128000). R-SPA : nom <code>R-SPA</code>, G0/0 <code>192.168.30.254/24</code>, S0/0/0 <code>10.40.0.2/30</code>. Tout allumé, sauvegardé.</p>`,
  ind:[`Deux adresses du /30, l’horloge côté DCE.`,`/30 = 255.255.255.252 ; clock rate seulement sur R-HOTEL.`,`<code>interface s0/0/0</code> → <code>ip address 10.40.0.1 255.255.255.252</code> → <code>clock rate 128000</code> → <code>no shutdown</code>`],
  sol:[{h:'Sur R-HOTEL',c:[['interface s0/0/0',''],['ip address 10.40.0.1 255.255.255.252',''],['clock rate 128000',''],['no shutdown',''],['end · copy running-config startup-config','']]},IFSOL('R-SPA',R17S)],
  test:`R-HOTEL → <code>ping 10.40.0.2</code> répond.`,
  chk:{dev:[{h:'R-HOTEL',ifs:R17H,save:true},{h:'R-SPA',ifs:R17S,save:true}]}},
 {id:'ospf',titre:'OSPF entre l’hôtel et le spa',min:20,notion:'OSPF : network + masque générique + area 0 (cours Routeurs)',
  obj:'Faire connaître à chaque routeur les réseaux de l’autre.',
  consigne:`<p>OSPF processus 1, zone 0, sur les deux routeurs : chacun annonce tous ses réseaux (sous-interfaces comprises).</p>`,
  ind:[`Une ligne network par réseau branché, sous-interfaces comprises.`,`/24 → 0.0.0.255 ; /30 → 0.0.0.3 ; area 0 partout.`,`R-HOTEL : <code>router ospf 1</code> → <code>network 192.168.10.0 0.0.0.255 area 0</code> → … → <code>network 10.40.0.0 0.0.0.3 area 0</code>`],
  sol:[{h:'Sur R-HOTEL',c:[['router ospf 1',''],['network 192.168.10.0 0.0.0.255 area 0',''],['network 192.168.20.0 0.0.0.255 area 0',''],['network 10.40.0.0 0.0.0.3 area 0',''],['end · copy running-config startup-config','']]},{h:'Sur R-SPA',c:[['router ospf 1',''],['network 192.168.30.0 0.0.0.255 area 0',''],['network 10.40.0.0 0.0.0.3 area 0',''],['end · copy running-config startup-config','']]}],
  test:`Message « from LOADING to FULL » ; <code>show ip ospf neighbor</code> : FULL.`,
  chk:{dev:[{h:'R-HOTEL',ospf:[['192.168.10.0',24],['192.168.20.0',24],['10.40.0.0',30]],save:true},{h:'R-SPA',ospf:[['192.168.30.0',24],['10.40.0.0',30]],save:true}]}},
 {id:'dhcp',titre:'Un serveur DHCP par réseau',min:20,notion:'Serveur DHCP réglé dans sa fenêtre Services : pool, passerelle, première adresse, masque, nombre d’adresses (cours DHCP)',
  obj:'Distribuer les adresses dans les trois réseaux, depuis trois serveurs.',
  consigne:`<p>Ajoute trois serveurs, chacun dans le réseau qu’il sert : <strong>SRV-AC</strong> sur Fa0/3 de SW-HOTEL (VLAN 10, IP fixe <code>192.168.10.10</code>), <strong>SRV-PERS</strong> sur Fa0/13 (VLAN 20, IP fixe <code>192.168.20.10</code>), <strong>SRV-SPA</strong> sur le switch du spa (IP fixe <code>192.168.30.10</code>). Masque /24, passerelle .254 de leur réseau. Mets Fa0/3 et Fa0/13 dans le bon VLAN.</p><p>Sur chaque serveur : Services > DHCP, Service On, un pool : passerelle .254, adresses à partir de .11. <strong>Rien à taper sur les routeurs.</strong></p><p>Pourquoi un serveur par réseau : un PC qui cherche une adresse envoie un broadcast (un message à tout son réseau local). Le routeur ne le laisse pas passer : le serveur doit donc être dans le même réseau (le même VLAN) que les PC.</p>`,
  ind:[`Un serveur par réseau, branché dans ce réseau. Pour chaque pool : passerelle, première adresse, masque, nombre d’adresses.`,`Serveur › Services › DHCP › Service On, modifie « serverPool » puis Save. Sur SW-HOTEL, le port d’un serveur se règle comme celui d’un PC.`,`SW-HOTEL : <code>interface fa0/3</code> → <code>switchport access vlan __</code> · <code>interface fa0/13</code> → <code>switchport access vlan __</code> · pools : Start IP 192.168.__.___, ___ adresses`],
  sol:[{h:'Sur SW-HOTEL',c:[['interface fa0/3',''],['switchport mode access',''],['switchport access vlan 10','Port de SRV-AC.'],['interface fa0/13',''],['switchport mode access',''],['switchport access vlan 20','Port de SRV-PERS.'],['end · copy running-config startup-config','']]},
   {h:'SRV-AC (VLAN 10)',c:[['IP fixe 192.168.10.10 / 255.255.255.0 / 192.168.10.254',''],['SRV-AC > Services > DHCP : Service On',''],['Pool Name : ACCUEIL (en modifiant serverPool), puis Default Gateway : 192.168.10.254','Passerelle donnée aux PC (option 3).'],['Start IP Address : 192.168.10.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.10.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.10.11 à 192.168.10.253.']]},
   {h:'SRV-PERS (VLAN 20)',c:[['IP fixe 192.168.20.10 / 255.255.255.0 / 192.168.20.254',''],['SRV-PERS > Services > DHCP : Service On',''],['Pool Name : PERSONNEL (en modifiant serverPool), puis Default Gateway : 192.168.20.254','Passerelle donnée aux PC (option 3).'],['Start IP Address : 192.168.20.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.20.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.20.11 à 192.168.20.253.']]},
   {h:'SRV-SPA',c:[['IP fixe 192.168.30.10 / 255.255.255.0 / 192.168.30.254',''],['SRV-SPA > Services > DHCP : Service On',''],['Pool Name : SPA (en modifiant serverPool), puis Default Gateway : 192.168.30.254','Passerelle donnée aux PC (option 3).'],['Start IP Address : 192.168.30.11 · Subnet Mask : 255.255.255.0','Les adresses avant 192.168.30.11 restent pour les IP fixes.'],['Maximum Number of Users : 243 · Save','De 192.168.30.11 à 192.168.30.253.']]}],
  test:`Un PC passé en DHCP reçoit .11 et la passerelle .254 de son réseau. Colle l’<code>ipconfig</code> d’un PC par réseau.`,
  chk:{dhcp:[...P17,...P17S],pcsLab:'Un PC par réseau en DHCP : ipconfig'}},
 {id:'pc',titre:'Les PC en DHCP',min:10,notion:'Client DHCP : ipconfig, 169.254',
  obj:'Passer tous les PC en DHCP et tester.',
  consigne:`<p>Passe tous les PC en DHCP. Sur un PC de chaque réseau : <code>ipconfig</code>, puis ping d’un PC d’un autre réseau (par exemple PC-SPA1 → PC-AC1).</p>`,
  ind:[`Desktop › IP Configuration › DHCP.`,`169.254.x.x = pas de réponse DHCP : serveur de ce réseau (Service On, pool), port du serveur dans le bon VLAN.`,`<code>ipconfig</code> → 192.168.__.11 · passerelle .254 · <code>ping</code> vers l’autre bâtiment`],
  sol:[{h:'Sur les PC',c:[['DHCP sur chaque PC','Adresses à partir de .11.'],['ping entre l’hôtel et le spa','Répond grâce à OSPF.']]}],
  test:`Chaque PC a une adresse à partir de .11 et joint l’autre bâtiment.`,
  chk:{dhcp:[...P17,...P17S],pcsLab:'PC : ipconfig de quelques PC, puis un ping',ping:'un ping entre l’hôtel et le spa'}},
 {id:'verif',titre:'Recette finale',min:10,notion:'show ip route (O), show ip ospf neighbor',
  obj:'Prouver que tout marche.',
  consigne:`<p>Sur R-SPA : table de routage et voisins OSPF. Explique d’où viennent les lignes O.</p>`,
  ind:[`Deux commandes show.`,`O = appris par OSPF, depuis R-HOTEL.`,`<code>show ip route</code> · <code>show ip ospf neighbor</code>`],
  sol:[{h:'Sur R-SPA (#)',c:[['show ip route','O 192.168.10.0/24 et O 192.168.20.0/24 via 10.40.0.1.'],['show ip ospf neighbor','R-HOTEL en FULL.']]}],
  test:`Deux lignes O vers les VLAN de l’hôtel.`,
  chk:{dev:[{h:'R-SPA',what:'la sortie de show ip route',help:'Sur R-SPA : <code>show ip route</code>.',rtNeed:[['O','192.168.10.0',24],['O','192.168.20.0',24],['C','192.168.30.0',24]]}]}}
 ],
 pauses:['wan'],
 memo:[{h:'Ordre de travail',c:[['1. Switch : VLAN, ports, trunk','show vlan brief.'],['2. Routeur : sous-interfaces, liaison série','show ip interface brief.'],['3. OSPF','show ip ospf neighbor, show ip route.'],['4. DHCP : un serveur par réseau (Services > DHCP)','ipconfig sur les PC.'],['5. copy running-config startup-config','Partout.']]}]
});

/* ============================== LAB 18 (2 h) : deux sites en RIP v2, NAT/PAT vers Internet ============================== */
const R18S=[['g0/0','192.168.60.254',24,{lab:'LAN siège'}],['s0/0/0','10.50.0.1',30,{lab:'vers la boutique',dce:true}],['g0/1','203.0.113.9',29,{lab:'vers le fournisseur'}]],
 R18B=[['g0/0','192.168.70.254',24,{lab:'LAN boutique'}],['s0/0/0','10.50.0.2',30,{lab:'vers le siège',dte:true}]],
 R18F=[['g0/0','203.0.113.14',29],['lo0','198.51.100.1',24,{noup:true,lab:'« Internet »'}]];
const NAT18={in:['g0/0','s0/0/0'],out:'g0/1',pat:[['192.168.60.0',24],['192.168.70.0',24]]};
L.push({id:'l18',lab:true,num:18,niveau:'Grand lab 2 h : RIP v2, NAT, PAT',court:'Lab 18 · 2 h RIP+NAT/PAT',titre:'Lab 18 (2 h) : deux sites en RIP v2 et une sortie Internet',jour:'Lab de 2 heures',debut:'18:30',
 contexte:`<p><strong>Cave Rolland</strong> (fictive) : le <strong>siège</strong> et la <strong>boutique</strong> sont reliés par une liaison série et s’échangent leurs réseaux par <strong>RIP v2</strong>. Le siège a seul l’accès Internet (bloc public <code>203.0.113.8/29</code> donné par le fournisseur) : tous les postes, boutique comprise, sortent par la <strong>PAT</strong>, et le serveur web du siège est publié par <strong>NAT statique</strong>.</p>
<p>Siège <code>192.168.60.0/24</code> (R-SIEGE .254, PC-S1 .1, SRV-WEB .10 publié en <code>203.0.113.10</code>) ; boutique <code>192.168.70.0/24</code> (R-BOUTIQUE .254, PC-B1 .1) ; liaison <code>10.50.0.0/30</code> (siège .1 DCE, boutique .2) ; R-SIEGE G0/1 <code>203.0.113.9/29</code> ↔ R-FAI <code>203.0.113.14/29</code>, « Internet » = Loopback 0 de R-FAI <code>198.51.100.1/24</code>.</p>`,
 topo:`   PC-S1 .1 ─┐                                                203.0.113.8/29
   SRV-WEB .10┼─[SW-SIEGE]── G0/0 [R-SIEGE] G0/1 .9 ═══════(croisé)═══════ .14 G0/0 [R-FAI] Lo0 198.51.100.1
              192.168.60.0/24   .254   S0/0/0 (DCE) .1
                                          ║ 10.50.0.0/30
                                       .2 S0/0/0
              PC-B1 .1 ── G0/0 .254 [R-BOUTIQUE]     192.168.70.0/24 (PC en direct, câble croisé)`,
 steps:[
 {id:'plan',titre:'Lire le cahier des charges',min:10,notion:'Adressage /29, inside / outside (cours NAT/PAT)',
  obj:'Comprendre les choix avant de configurer.',
  consigne:`<p>Construis la topologie (HWIC-2T sur R-SIEGE et R-BOUTIQUE, câbles du schéma), puis réponds aux questions.</p>`,
  ind:[`Un /29 = 8 adresses, dont réseau et diffusion.`,`Le trafic de la boutique entre dans R-SIEGE par la liaison série : elle est côté privé.`,`/29 : <b>6</b> adresses utilisables · S0/0/0 de R-SIEGE : ip nat <b>______</b>`],
  sol:[{h:'Réponses',c:[['/29 : 6 adresses utilisables (.9 à .14)',''],['S0/0/0 de R-SIEGE : inside','Les paquets de la boutique entrent par là avec une adresse privée.'],['Pas de RIP vers le fournisseur','On n’annonce pas son réseau privé chez le fournisseur : la sortie se fait par une route par défaut.']]}],
  test:`Topologie construite, questions justes.`,
  chk:{quiz:[
   {q:'Combien d’adresses utilisables dans 203.0.113.8/29 ?',o:['8','6','14','30'],a:1,w:'8 adresses moins le réseau (.8) et la diffusion (.15) : .9 à .14.'},
   {q:'Sur R-SIEGE, la liaison série vers la boutique est…',o:['ip nat outside','ip nat inside','sans NAT','en trunk'],a:1,w:'les paquets de la boutique y entrent avec une adresse privée : côté inside.'},
   {q:'Comment la boutique sort-elle sur Internet ?',o:['Par sa propre adresse publique','Par la PAT de R-SIEGE','Elle ne peut pas','Par RIP chez le fournisseur'],a:1,w:'elle envoie tout vers le siège (route par défaut) et R-SIEGE traduit.'},
   {q:'Pourquoi le serveur web a-t-il besoin d’une NAT statique ?',o:['Pour aller plus vite','Pour être joignable depuis Internet sur une adresse fixe','Pour le DHCP','Pour RIP'],a:1,w:'la PAT ne marche que pour les connexions ouvertes de l’intérieur.'}]}},
 {id:'intf',titre:'Interfaces des trois routeurs',min:20,notion:'Interfaces LAN, série et vers le fournisseur (cours Routeurs)',
  obj:'Adresser et allumer toutes les interfaces.',
  consigne:`<p>Noms <code>R-SIEGE</code>, <code>R-BOUTIQUE</code>, <code>R-FAI</code>. Configure les interfaces du schéma (horloge 128000 sur R-SIEGE S0/0/0), et la Loopback 0 de R-FAI. Sauvegarde le siège et la boutique.</p>`,
  ind:[`R-SIEGE a trois interfaces : LAN, série, fournisseur.`,`/29 = 255.255.255.248 ; loopback = interface virtuelle, toujours active (interface loopback 0).`,`R-SIEGE : <code>interface g0/1</code> → <code>ip address 203.0.113.9 255.255.255.248</code> → <code>no shutdown</code>`],
  sol:[IFSOL('R-SIEGE',R18S),IFSOL('R-BOUTIQUE',R18B),{h:'Sur R-FAI',c:[['hostname R-FAI',''],['interface g0/0',''],['ip address 203.0.113.14 255.255.255.248',''],['no shutdown',''],['interface loopback 0','Simule Internet.'],['ip address 198.51.100.1 255.255.255.0','']]}],
  test:`Tout en up / up ; R-SIEGE joint 10.50.0.2 et 203.0.113.14.`,
  chk:{dev:[{h:'R-SIEGE',ifs:R18S,save:true},{h:'R-BOUTIQUE',ifs:R18B,save:true},{h:'R-FAI',ifs:R18F}]}},
 {id:'rip',titre:'RIP v2 entre le siège et la boutique',min:20,notion:'RIP v2 (fiche Routage dynamique § 3)',
  obj:'Échanger les deux LAN par RIP, sans rien annoncer au fournisseur.',
  consigne:`<p>RIP version 2 sur R-SIEGE et R-BOUTIQUE : chacun annonce son LAN et la liaison série (pas le réseau du fournisseur), passive-interface vers le LAN, no auto-summary.</p>`,
  ind:[`Le réseau 203.0.113.8 ne doit pas apparaître dans RIP : on n’annonce pas ses réseaux au fournisseur.`,`network par classe : 192.168.60.0 ou 192.168.70.0, et 10.0.0.0.`,`<code>router rip</code> → <code>version 2</code> → <code>network 192.168.60.0</code> → <code>network 10.0.0.0</code> → <code>passive-interface g0/0</code> → <code>no auto-summary</code>`],
  sol:[RIPSOL('R-SIEGE','192.168.60.0'),RIPSOL('R-BOUTIQUE','192.168.70.0')],
  test:`Après ~30 s : R-BOUTIQUE a une ligne R vers 192.168.60.0.`,
  chk:{dev:[{h:'R-SIEGE',rip:['192.168.60.0','10.50.0.0'],save:true},{h:'R-BOUTIQUE',rip:['192.168.70.0','10.50.0.0'],save:true}]}},
 {id:'def',titre:'Les routes par défaut',min:15,notion:'Route par défaut (cours Routeurs)',
  obj:'Envoyer vers Internet tout ce qui n’est pas connu.',
  consigne:`<p>R-SIEGE : route par défaut vers le fournisseur (203.0.113.14). R-BOUTIQUE : route par défaut vers le siège (10.50.0.1). Sauvegarde.</p>`,
  ind:[`Chaque routeur n’a qu’une sortie vers Internet.`,`ip route 0.0.0.0 0.0.0.0 + l’adresse du voisin dans la bonne direction.`,`R-SIEGE : <code>ip route 0.0.0.0 0.0.0.0 203.0.113.__</code> · R-BOUTIQUE : <code>ip route 0.0.0.0 0.0.0.0 10.50.0._</code>`],
  sol:[{h:'Sur R-SIEGE',c:[['ip route 0.0.0.0 0.0.0.0 203.0.113.14','Vers le fournisseur.'],['end · copy running-config startup-config','']]},{h:'Sur R-BOUTIQUE',c:[['ip route 0.0.0.0 0.0.0.0 10.50.0.1','Vers le siège.'],['end · copy running-config startup-config','']]}],
  test:`<code>show ip route</code> : S* sur chacun. PC-S1 → <code>ping 198.51.100.1</code> échoue encore (pas de NAT : normal).`,
  chk:{dev:[{h:'R-SIEGE',routes:[['198.51.100.0',24,'203.0.113.14',{def:true}]],save:true},{h:'R-BOUTIQUE',routes:[['198.51.100.0',24,'10.50.0.1',{def:true}]],save:true}]}},
 {id:'pat',titre:'La PAT pour les deux sites',min:25,notion:'PAT : access-list, inside / outside, overload (cours NAT/PAT)',
  obj:'Faire sortir les deux LAN derrière l’adresse publique du siège.',
  guide:{role:`<p>Rappel du lab 8 : la <strong>PAT</strong> remplace l’adresse privée de chaque poste par l’adresse publique de G0/1, en distinguant les postes par un numéro de port. Nouveauté : la boutique arrive par la <strong>liaison série</strong>, qui doit donc être <em>inside</em> elle aussi, et son réseau doit être dans la liste.</p>`,
   demarche:[{h:'Sur R-SIEGE',c:[['access-list 1 permit 192.168.60.0 0.0.0.255','Le siège.'],['access-list 1 permit 192.168.70.0 0.0.0.255','La boutique.'],['interface g0/0 · ip nat inside',''],['interface s0/0/0 · ip nat inside','Le trafic de la boutique entre ici.'],['interface g0/1 · ip nat outside',''],['ip nat inside source list 1 interface g0/1 overload',''],['end · copy running-config startup-config','']]}],
   verif:[['PC-B1 : ping 198.51.100.1','Répond.'],['R-SIEGE : show ip nat translations','Inside local 192.168.70.1 → Inside global 203.0.113.9.']],doc:NAT_DOC},
  consigne:`<p>Configure la PAT sur R-SIEGE pour les deux LAN. Teste depuis PC-S1 et PC-B1 (configure-les : .1 de leur réseau, passerelle .254).</p>`,
  ind:[`Trois réglages : la liste (deux réseaux), inside/outside (trois interfaces), la règle overload.`,`Deux lignes dans la même access-list 1 ; inside sur G0/0 et S0/0/0.`,`<code>access-list 1 permit 192.168.70.0 0.0.0.255</code> · <code>interface s0/0/0</code> → <code>ip nat ______</code> · <code>ip nat inside source list 1 interface g0/1 ________</code>`],
  sol:[{h:'Sur R-SIEGE',c:[['access-list 1 permit 192.168.60.0 0.0.0.255',''],['access-list 1 permit 192.168.70.0 0.0.0.255',''],['interface g0/0',''],['ip nat inside',''],['interface s0/0/0',''],['ip nat inside',''],['interface g0/1',''],['ip nat outside',''],['exit',''],['ip nat inside source list 1 interface g0/1 overload',''],['end · copy running-config startup-config','']]},{h:'Sur les PC',c:[['PC-S1','192.168.60.1 / 255.255.255.0 / passerelle 192.168.60.254'],['PC-B1','192.168.70.1 / 255.255.255.0 / passerelle 192.168.70.254']]}],
  test:`PC-S1 et PC-B1 joignent 198.51.100.1.`,
  chk:{dev:[{h:'R-SIEGE',nat:NAT18,save:true}],pcs:[{n:'PC-S1',ip:'192.168.60.1',p:24,gw:'192.168.60.254'},{n:'PC-B1',ip:'192.168.70.1',p:24,gw:'192.168.70.254'}],pcsLab:'PC : ipconfig, puis ping 198.51.100.1',ping:'un ping vers 198.51.100.1',pingWhy:'Vérifie la route par défaut, inside/outside (série comprise), la liste et overload.'}},
 {id:'stat',titre:'Publier le serveur web',min:10,notion:'NAT statique (cours NAT/PAT)',
  obj:'Rendre SRV-WEB joignable sur 203.0.113.10.',
  consigne:`<p>SRV-WEB : <code>192.168.60.10/24</code>, passerelle .254. Sur R-SIEGE, publie-le sur <code>203.0.113.10</code>. Teste depuis R-FAI : <code>ping 203.0.113.10</code>.</p>`,
  ind:[`Une traduction fixe privée ↔ publique.`,`D’abord l’adresse privée, puis la publique.`,`<code>ip nat inside source static 192.168.60.10 203.0.113.__</code>`],
  sol:[{h:'Sur R-SIEGE',c:[['ip nat inside source static 192.168.60.10 203.0.113.10',''],['end · copy running-config startup-config','']]},{h:'Sur SRV-WEB',c:[['SRV-WEB','192.168.60.10 / 255.255.255.0 / passerelle 192.168.60.254']]}],
  test:`R-FAI → <code>ping 203.0.113.10</code> répond.`,
  chk:{dev:[{h:'R-SIEGE',nat:{in:['g0/0'],out:'g0/1',stat:[['192.168.60.10','203.0.113.10']]},save:true}],ping:'le ping de R-FAI vers 203.0.113.10',pcsOpt:true,pcsLab:'R-FAI : ping 203.0.113.10 (facultatif)'}},
 {id:'panne',titre:'Dépannage : la boutique n’a plus Internet',min:20,notion:'Diagnostic NAT : show ip nat translations, show running-config',
  obj:'Retrouver deux pannes à partir des symptômes.',
  consigne:`<p>Introduis ces pannes, puis oublie-les : sur R-SIEGE <code>interface s0/0/0</code> → <code>no ip nat inside</code> ; sur R-BOUTIQUE <code>no ip route 0.0.0.0 0.0.0.0 10.50.0.1</code>.</p><p>Symptôme : « au siège Internet marche, à la boutique non ; la boutique joint pourtant le siège ». Diagnostique (dans l’ordre : la boutique, puis le siège) et corrige.</p>`,
  ind:[`La boutique joint le siège (RIP marche). Pour Internet, il lui faut une route… et le siège doit traduire ses paquets.`,`Sur R-BOUTIQUE : show ip route (y a-t-il une S* ?). Sur R-SIEGE : show running-config, interface Serial0/0/0 (ip nat inside ?).`,`R-BOUTIQUE : <code>ip route 0.0.0.0 0.0.0.0 10.50.0.1</code> · R-SIEGE : <code>interface s0/0/0</code> → <code>ip nat inside</code>`],
  sol:[{h:'Sur R-BOUTIQUE',c:[['show ip route','Plus de « Gateway of last resort ».'],['ip route 0.0.0.0 0.0.0.0 10.50.0.1','']]},{h:'Sur R-SIEGE',c:[['show running-config','Serial0/0/0 sans ip nat inside : les paquets de la boutique ne sont pas traduits.'],['interface s0/0/0',''],['ip nat inside','']]}],
  test:`PC-B1 → <code>ping 198.51.100.1</code> répond ; <code>show ip nat translations</code> montre 192.168.70.1.`,
  chk:{dev:[{h:'R-BOUTIQUE',what:'la sortie de show running-config',help:'Après ta correction, sur R-BOUTIQUE : <code>show running-config</code>.',routes:[['198.51.100.0',24,'10.50.0.1',{def:true}]]},{h:'R-SIEGE',what:'la sortie de show running-config',help:'Après ta correction, sur R-SIEGE : <code>show running-config</code>.',nat:NAT18}],ping:'un ping de PC-B1 vers 198.51.100.1',pcsLab:'PC-B1 : ping 198.51.100.1'}}
 ],
 pauses:['def'],
 memo:[{h:'RIP + NAT',c:[['router rip · version 2 · network … · passive-interface g0/0 · no auto-summary','Entre les sites, jamais vers le fournisseur.'],['ip route 0.0.0.0 0.0.0.0 FOURNISSEUR','Sortie Internet du siège.'],['ip nat inside sur chaque interface par où arrive du trafic privé','LAN et liaison série.'],['access-list 1 permit … (une ligne par réseau) · ip nat inside source list 1 interface g0/1 overload','PAT.'],['ip nat inside source static PRIVÉE PUBLIQUE','Publier un serveur.']]}]
});

window.ECF_DATA.push(...L);
})();
