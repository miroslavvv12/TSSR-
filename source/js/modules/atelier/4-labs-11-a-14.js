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
   {inj:'Sur R-SIEGE : <code>no ip route 10.50.0.128 255.255.255.192 10.50.0.194</code> puis <code>ip route 10.50.0.128 255.255.255.192 10.50.0.100</code>.',fix:[['no ip route 10.50.0.128 255.255.255.192 10.50.0.100','Retire la mauvaise route (aucun routeur n’a l’adresse 10.50.0.100).'],['ip route 10.50.0.128 255.255.255.192 10.50.0.194','Le prochain saut est le VOISIN.']],
    v:{b:[cB('rs','R-SIEGE (après correction)',[rte('10.50.0.128','255.255.255.192','10.50.0.194'),ln('g','ip route 10.50.0.128 255.255.255.192 10.50.0.100',{no:true,lab:'Mauvaise route encore présente',w:'Retire-la : aucun routeur n’a l’adresse 10.50.0.100. Le prochain saut est le voisin, de l’autre côté de la liaison.'})])]}},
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
const KEEP=[[0,'VLSM et routage statique','VLSM + statique'],[1,'EIGRP et route par défaut','EIGRP'],[2,'Hors cours : DHCP tapé dans un routeur + relais','Hors cours · DHCP routeur'],[3,'Mini-ECF','Mini-ECF']];
KEEP.forEach(([i,niveau,c],k)=>{const x=X[i],num=11+k;Object.assign(x,{id:'l'+num,lab:true,num,niveau,court:`Lab ${num} · ${c}`,titre:x.titre.replace(/^Exo \d+ : /,`Lab ${num} : `),jour:'Lab d’1 heure',debut:'18:30',pauses:[]});D.push(x)});
})();
