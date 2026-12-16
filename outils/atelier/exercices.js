
/* Entraînement ECF : exercices « Blocs de config » et « Lire un show ». */
(()=>{
const KEY='tssr-ecf-drill';
let D={};try{D=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
D.b=D.b||{};D.s=D.s||{};D.n=D.n||0;D.th=D.th||'all';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1)), pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- Adressage aléatoire ---------- */
const MASK={24:'255.255.255.0',25:'255.255.255.128',26:'255.255.255.192',27:'255.255.255.224',30:'255.255.255.252'};
const WC={24:'0.0.0.255',25:'0.0.0.127',26:'0.0.0.63',27:'0.0.0.31',30:'0.0.0.3'};
function lan(cidr){const size=2**(32-cidr),t=R(1,99),b=size*R(0,256/size-1),a=i=>`192.168.${t}.${b+i}`;
  return{net:a(0),mask:MASK[cidr],wc:WC[cidr],cidr,gw:a(size-2),host:a}}
function link(){const x=R(1,99),b=4*R(0,62);return{net:`10.0.${x}.${b}`,a:`10.0.${x}.${b+1}`,b:`10.0.${x}.${b+2}`}}
const HOST=()=>pick(['R-NORD','R-SUD','R-OUEST','R-ATELIER','R-DEPOT']);
const SAVE=['copy running-config startup-config','write memory','write'];

/* ---------- Les blocs (valeurs tirées au hasard à chaque fois) ----------
   exp : commandes attendues, chacune avec le mode où elle se tape (ctx).
   « =valeur » : valeur à recopier exactement (pas d'abréviation). opt : facultative. */
const TH={base:'Base',vlan:'VLAN',rout:'Routage',serv:'DHCP et NAT',hsrp:'HSRP'};
const T=[
 {id:'rbase',th:'base',titre:'Configuration de base d’un routeur',make(){const h=HOST();return{host:'Router',start:'user',
  need:`Routeur neuf. Nom <code>${h}</code> ; mot de passe du mode privilégié <strong>chiffré</strong> « class » ; console protégée par « cisco », demandé à la connexion ; plus de recherche DNS sur les fautes de frappe ; mots de passe chiffrés dans la configuration ; configuration sauvegardée.`,
  exp:[{ctx:'global',cmd:`hostname =${h}`,host:h,note:'Nom d’hôte.'},{ctx:'global',cmd:'enable secret =class',note:'Mot de passe privilégié haché.'},{ctx:'global',cmd:'no ip domain-lookup',note:'Pas de recherche DNS.'},
   {ctx:'line:con 0',cmd:'password =cisco'},{ctx:'line:con 0',cmd:'login',note:'Sans login, le mot de passe n’est jamais demandé.'},{ctx:'line:con 0',cmd:'logging synchronous',opt:1,note:'Facultatif : confort de saisie.'},
   {ctx:'global',cmd:'service password-encryption',note:'Chiffre les mots de passe en clair.'},{ctx:'priv',cmd:SAVE,note:'Sauvegarde.'}]}}},
 {id:'vty',th:'base',titre:'Accès à distance (lignes vty)',make(){const h=HOST(),pw=pick(['telnet','admin','distant']);return{host:h,start:'priv',
  need:`Sur <code>${h}</code>, autorise l’accès à distance sur les lignes <strong>vty 0 à 4</strong> avec le mot de passe « ${pw} », demandé à la connexion, et des messages système qui ne coupent pas ta saisie.`,
  exp:[{ctx:'line:vty 0 4',cmd:`password =${pw}`},{ctx:'line:vty 0 4',cmd:'login'},{ctx:'line:vty 0 4',cmd:'logging synchronous'}]}}},
 {id:'rif',th:'base',titre:'Interfaces Ethernet et série',make(){const h=HOST(),g=R(0,1),s=R(0,1),L=lan(pick([24,25,26,27])),k=link();return{host:h,start:'priv',
  need:`Sur <code>${h}</code> : l’interface <strong>G0/${g}</strong> est la passerelle du LAN <code>${L.net}/${L.cidr}</code> (prends la <strong>dernière</strong> adresse utilisable), active. L’interface <strong>S0/0/${s}</strong> est côté <strong>DCE</strong> : adresse <code>${k.a}/30</code>, horloge 128000, active.`,
  exp:[{ctx:`if:g0/${g}`,cmd:`ip address ${L.gw} ${L.mask}`,note:`Dernière adresse utilisable du /${L.cidr}.`},{ctx:`if:g0/${g}`,cmd:'no shutdown',note:'Les interfaces d’un routeur sont éteintes par défaut.'},
   {ctx:`if:s0/0/${s}`,cmd:`ip address ${k.a} 255.255.255.252`},{ctx:`if:s0/0/${s}`,cmd:'clock rate 128000',note:'Côté DCE seulement.'},{ctx:`if:s0/0/${s}`,cmd:'no shutdown'}]}}},
 {id:'swmgmt',th:'base',titre:'Adresse d’administration d’un switch',make(){const h='SW-'+pick(['ACCUEIL','ETAGE1','ATELIER']),L=lan(24),ip=L.host(R(200,250));return{host:h,start:'priv',
  need:`Le switch <code>${h}</code> doit être administrable : adresse <code>${ip}/24</code> sur l’interface <strong>VLAN 1</strong> (active), et passerelle <code>${L.gw}</code> pour être joignable depuis les autres réseaux.`,
  exp:[{ctx:'if:vlan1',cmd:`ip address ${ip} 255.255.255.0`,note:'Sur un switch, l’IP se met sur l’interface VLAN.'},{ctx:'if:vlan1',cmd:'no shutdown'},{ctx:'global',cmd:`ip default-gateway ${L.gw}`,note:'Passerelle du switch.'}]}}},
 {id:'vlan',th:'vlan',titre:'Créer un VLAN et y placer des ports',make(){const n=pick([10,20,30,40,50,60]),nm=pick(['COMPTA','ATELIER','ACCUEIL','DIRECTION','LOGISTIQUE']),a=R(1,9);return{host:'SW-'+pick(['NORD','SUD','EST']),start:'priv',
  need:`Crée le VLAN <strong>${n}</strong> nommé <code>${nm}</code>, puis place les ports <strong>Fa0/${a}</strong> et <strong>Fa0/${a+1}</strong> dedans, en mode access (port par port).`,
  exp:[{ctx:`vlan:${n}`,cmd:`name =${nm}`,note:`Crée le VLAN ${n} (vlan ${n}) puis le nomme.`},{ctx:`if:fa0/${a}`,cmd:'switchport mode access'},{ctx:`if:fa0/${a}`,cmd:`switchport access vlan ${n}`},
   {ctx:`if:fa0/${a+1}`,cmd:'switchport mode access'},{ctx:`if:fa0/${a+1}`,cmd:`switchport access vlan ${n}`}]}}},
 {id:'trunk',th:'vlan',titre:'Port trunk vers le routeur',make(){const p=pick(['g0/1','g0/2','fa0/24']);return{host:'SW-'+pick(['NORD','SUD','EST']),start:'priv',
  need:`Le port <strong>${fmtIf(p)}</strong> relie le switch au routeur : il doit transporter <strong>tous les VLAN</strong>. Sauvegarde ensuite.`,
  exp:[{ctx:`if:${p}`,cmd:'switchport mode trunk',note:'Plusieurs VLAN, trames étiquetées 802.1Q.'},{ctx:'priv',cmd:SAVE}]}}},
 {id:'roas',th:'vlan',titre:'Router-on-a-stick',make(){const [n,m]=shuffle([10,20,30,40,50]).slice(0,2).sort((a,b)=>a-b),h=HOST();return{host:h,start:'priv',
  need:`Sur <code>${h}</code>, le port <strong>G0/0</strong> est relié au trunk du switch. Allume-le, puis crée les passerelles : VLAN ${n} → <code>192.168.${n}.254/24</code>, VLAN ${m} → <code>192.168.${m}.254/24</code>.`,
  exp:[{ctx:'if:g0/0',cmd:'no shutdown',note:'L’interface physique doit être allumée.'},{ctx:`if:g0/0.${n}`,cmd:`encapsulation dot1q ${n}`,note:'La sous-interface traite les trames du VLAN.'},{ctx:`if:g0/0.${n}`,cmd:`ip address 192.168.${n}.254 255.255.255.0`},
   {ctx:`if:g0/0.${m}`,cmd:`encapsulation dot1q ${m}`},{ctx:`if:g0/0.${m}`,cmd:`ip address 192.168.${m}.254 255.255.255.0`}]}}},
 {id:'static',th:'rout',titre:'Route statique et route par défaut',make(){const L=lan(pick([24,26,27])),k=link(),k2=link();return{host:HOST(),start:'priv',
  need:`Ajoute une route vers le réseau <code>${L.net}/${L.cidr}</code> en passant par le voisin <code>${k.b}</code>, puis une route par défaut vers <code>${k2.b}</code>.`,
  exp:[{ctx:'global',cmd:`ip route ${L.net} ${L.mask} ${k.b}`,note:'Réseau, masque (décimal), prochain saut.'},{ctx:'global',cmd:`ip route 0.0.0.0 0.0.0.0 ${k2.b}`,note:'Route par défaut (S*).'}]}}},
 {id:'rip',th:'rout',titre:'RIP version 2',make(){const t=R(1,99),k=link();return{host:HOST(),start:'priv',
  need:`Active <strong>RIP version 2</strong>. Le routeur a le LAN <code>192.168.${t}.0/24</code> sur G0/0 et la liaison <code>${k.net}/30</code>. Attention : RIP attend les réseaux <strong>par classe</strong>. Pas de mises à jour RIP vers le LAN.`,
  exp:[{ctx:'router:rip',cmd:'version 2'},{ctx:'router:rip',cmd:`network 192.168.${t}.0`,note:'Classe C : réseau /24.'},{ctx:'router:rip',cmd:'network 10.0.0.0',note:'10.x.x.x est de classe A : on déclare 10.0.0.0.'},
   {ctx:'router:rip',cmd:'passive-interface g0/0',note:'Pas de mises à jour vers le LAN.'},{ctx:'router:rip',cmd:'no auto-summary',opt:1,note:'Facultatif ici.'}]}}},
 {id:'ospf',th:'rout',titre:'OSPF zone 0',make(){const L=lan(pick([24,25,26,27])),k=link();return{host:HOST(),start:'priv',
  need:`Active <strong>OSPF processus 1, zone 0</strong>, en déclarant le LAN <code>${L.net}/${L.cidr}</code> et la liaison <code>${k.net}/30</code>.`,
  exp:[{ctx:'router:ospf 1',cmd:`network ${L.net} ${L.wc} area 0`,note:`Masque générique d’un /${L.cidr} : ${L.wc}.`},{ctx:'router:ospf 1',cmd:`network ${k.net} 0.0.0.3 area 0`}]}}},
 {id:'eigrp',th:'rout',titre:'EIGRP',make(){const as=pick([1,10,100]),L=lan(pick([24,25,26,27])),k=link();return{host:HOST(),start:'priv',
  need:`Active <strong>EIGRP numéro ${as}</strong> : déclare le LAN <code>${L.net}/${L.cidr}</code> et la liaison <code>${k.net}/30</code>, sans résumé automatique.`,
  exp:[{ctx:`router:eigrp ${as}`,cmd:`network ${L.net} ${L.wc}`,note:`Masque générique d’un /${L.cidr} : ${L.wc}.`},{ctx:`router:eigrp ${as}`,cmd:`network ${k.net} 0.0.0.3`},{ctx:`router:eigrp ${as}`,cmd:'no auto-summary'}]}}},
 {id:'eigrpdef',th:'rout',titre:'Route par défaut annoncée par EIGRP',make(){const as=pick([1,10,100]),k=link();return{host:HOST(),start:'priv',
  need:`Ce routeur est le seul relié à Internet, par le voisin <code>${k.b}</code>. Crée la route par défaut et fais-la annoncer aux autres routeurs par <strong>EIGRP ${as}</strong> (déjà configuré).`,
  exp:[{ctx:'global',cmd:`ip route 0.0.0.0 0.0.0.0 ${k.b}`},{ctx:`router:eigrp ${as}`,cmd:'redistribute static',note:'Les autres la reçoivent en D*EX.'}]}}},
 {id:'dhcp',th:'serv',titre:'Pool DHCP sur le routeur',make(){const L=lan(pick([24,25,26])),k=pick([10,20]),nm=pick(['ATELIER','BUREAUX','AGENCE','ACCUEIL']);return{host:HOST(),start:'priv',
  need:`Le routeur distribue les adresses du réseau <code>${L.net}/${L.cidr}</code>. Exclus les <strong>${k} premières</strong> adresses. Pool nommé <code>${nm}</code>, passerelle <code>${L.gw}</code>, DNS <code>${L.host(10)}</code>.`,
  exp:[{ctx:'global',cmd:`ip dhcp excluded-address ${L.host(1)} ${L.host(k)}`,note:'Avant le pool : adresses non distribuées.'},{ctx:'global',cmd:`ip dhcp excluded-address ${L.gw}`,opt:1,note:'Facultatif : exclure aussi la passerelle.'},
   {ctx:`dhcp:${nm.toLowerCase()}`,cmd:`network ${L.net} ${L.mask}`},{ctx:`dhcp:${nm.toLowerCase()}`,cmd:`default-router ${L.gw}`,note:'Passerelle donnée aux clients.'},{ctx:`dhcp:${nm.toLowerCase()}`,cmd:`dns-server ${L.host(10)}`}]}}},
 {id:'helper',th:'serv',titre:'Agent de relais DHCP',make(){const g=R(0,1),srv=`192.168.${R(100,199)}.10`;return{host:HOST(),start:'priv',
  need:`Le serveur DHCP <code>${srv}</code> est sur un autre réseau. Fais relayer les demandes des clients branchés derrière <strong>G0/${g}</strong>.`,
  exp:[{ctx:`if:g0/${g}`,cmd:`ip helper-address ${srv}`,note:'Sur l’interface côté clients.'}]}}},
 {id:'nat',th:'serv',titre:'NAT / PAT vers Internet',make(){const L=lan(24),out=pick(['g0/1','s0/0/1']);return{host:HOST(),start:'priv',
  need:`Le LAN <code>${L.net}/24</code> est sur <strong>G0/0</strong>. Internet est derrière <strong>${fmtIf(out)}</strong>. Fais sortir tout le LAN avec l’adresse de ${fmtIf(out)} (PAT), en utilisant la liste d’accès 1.`,
  exp:[{ctx:'global',cmd:`access-list 1 permit ${L.net} 0.0.0.255`,note:'Les adresses à traduire.'},{ctx:'if:g0/0',cmd:'ip nat inside',note:'Côté privé.'},{ctx:`if:${out}`,cmd:'ip nat outside',note:'Côté Internet.'},
   {ctx:'global',cmd:`ip nat inside source list 1 interface ${out} overload`,note:'overload = PAT : tous partagent la même adresse.'}]}}},
 {id:'hsrpa',th:'hsrp',titre:'HSRP : le routeur principal',make(){const g=R(0,1),t=R(1,99),gr=R(1,9),ip=`192.168.${t}.${pick([1,2,252])}`;return{host:HOST(),start:'priv',
  need:`Sur <strong>G0/${g}</strong> : adresse réelle <code>${ip}/24</code>. Groupe HSRP <strong>${gr}</strong>, adresse virtuelle <code>192.168.${t}.254</code>. Ce routeur doit être <strong>actif</strong> (priorité 150) et reprendre la main à son retour après une panne.`,
  exp:[{ctx:`if:g0/${g}`,cmd:`ip address ${ip} 255.255.255.0`},{ctx:`if:g0/${g}`,cmd:`standby ${gr} ip 192.168.${t}.254`,note:'Adresse virtuelle = passerelle des PC.'},{ctx:`if:g0/${g}`,cmd:`standby ${gr} priority 150`,note:'Plus que 100 (défaut) : actif.'},{ctx:`if:g0/${g}`,cmd:`standby ${gr} preempt`,note:'Reprend le rôle actif à son retour.'}]}}},
 {id:'hsrps',th:'hsrp',titre:'HSRP : le routeur de secours',make(){const g=R(0,1),t=R(1,99),gr=R(1,9),ip=`192.168.${t}.${pick([3,253])}`;return{host:HOST(),start:'priv',
  need:`Ce routeur sera le <strong>secours</strong> (priorité par défaut). Interface <strong>G0/${g}</strong> : adresse <code>${ip}/24</code>, groupe HSRP <strong>${gr}</strong>, adresse virtuelle <code>192.168.${t}.254</code>, interface active.`,
  exp:[{ctx:`if:g0/${g}`,cmd:`ip address ${ip} 255.255.255.0`},{ctx:`if:g0/${g}`,cmd:`standby ${gr} ip 192.168.${t}.254`,note:'Même groupe et même adresse virtuelle que le principal.'},{ctx:`if:g0/${g}`,cmd:'no shutdown'}]}}}
];

/* ---------- Lecture des commandes ---------- */
function fmtIf(c){const m=/^(fa|g|s|lo|vlan)(.*)$/.exec(c);if(!m)return c;return({fa:'Fa',g:'G',s:'S',lo:'Lo',vlan:'Vlan'})[m[1]]+m[2]}
const IFRE=/^([a-z]+)(\d[\d\/\.]*)$/;
function canonIf(str){const m=IFRE.exec(str);if(!m)return null;
  for(const[f,c] of [['fastethernet','fa'],['gigabitethernet','g'],['serial','s'],['loopback','lo'],['vlan','vlan']])if(f.startsWith(m[1]))return c+m[2];return null}
const prep=s=>s.toLowerCase().replace(/\b(fastethernet|gigabitethernet|serial|fa|gi|se|f|g|s)\s+(\d+\/[\d\/\.]*)/g,'$1$2').replace(/\b(loopback|lo)\s+(\d+)\b/g,'$1$2');
const tk=s=>prep(s).trim().split(/\s+/).filter(Boolean);
const kw=(u,e,min=1)=>u.length>=min&&e.startsWith(u);
function tokOk(u,e){if(e[0]==='=')return u===e.slice(1).toLowerCase();
  if(/\d/.test(e)){const a=canonIf(e),b=canonIf(u);return a&&b?a===b:u===e}return kw(u,e)}
const alts=c=>Array.isArray(c)?c:[c];
function match(t,c){const e=c.toLowerCase().split(' ');return t.length===e.length&&t.every((u,i)=>tokOk(u,e[i]))}
const isSub=c=>!['user','priv','global'].includes(c);
function nav(t,ctx){const conf=ctx!=='user'&&ctx!=='priv';
  if(t.length===1&&kw(t[0],'enable',2))return ctx==='user'?{ctx:'priv'}:{ctx};
  if(t.length===2&&kw(t[0],'configure',4)&&kw(t[1],'terminal'))return ctx==='priv'?{ctx:'global'}:ctx==='user'?{err:'Il faut d’abord passer en mode privilégié (enable).'}:{ctx};
  if(t.length===1&&kw(t[0],'exit',3))return{ctx:isSub(ctx)?'global':ctx==='global'?'priv':'user'};
  if(t.length===1&&t[0]==='end')return conf?{ctx:'priv'}:{ctx};
  const need=c=>conf?{ctx:c}:{err:ctx==='user'?'Il faut d’abord enable puis configure terminal.':'Il faut d’abord passer en configuration (configure terminal).'};
  if(kw(t[0],'interface',3)&&t.length>=2){if(t[1]==='range')return{err:'interface range n’est pas pris en charge ici : configure les ports un par un.'};
    const c=canonIf(t.slice(1).join(''));return c?need('if:'+c):{err:'Nom d’interface non reconnu.'}}
  if(kw(t[0],'line',2)&&t.length>=3){if(kw(t[1],'console',3)&&t[2]==='0'&&t.length===3)return need('line:con 0');if(kw(t[1],'vty',1))return need('line:vty '+t.slice(2).join(' '))}
  if(kw(t[0],'router',3)&&t.length>=2){if(kw(t[1],'rip')&&t.length===2)return need('router:rip');if(kw(t[1],'ospf',2)&&t.length===3)return need('router:ospf '+t[2]);if(kw(t[1],'eigrp',2)&&t.length===3)return need('router:eigrp '+t[2])}
  if(t[0]==='vlan'&&t.length===2&&/^\d+$/.test(t[1]))return need('vlan:'+t[1]);
  if(t[0]==='ip'&&t.length===4&&kw(t[1],'dhcp')&&kw(t[2],'pool'))return need('dhcp:'+t[3]);
  return null}
const SUB={if:'config-if',line:'config-line',router:'config-router',vlan:'config-vlan',dhcp:'dhcp-config'};
function prompt(h,c){if(c==='user')return h+'>';if(c==='priv')return h+'#';if(c==='global')return h+'(config)#';
  const k=c.split(':')[0];return `${h}(${k==='if'&&c.includes('.')?'config-subif':SUB[k]})#`}
function label(c){if(c==='priv')return 'mode privilégié (#)';if(c==='global')return 'configuration globale (config)#';
  const i=c.indexOf(':'),k=c.slice(0,i),v=c.slice(i+1);
  return k==='if'?`configuration de l’interface ${fmtIf(v)}`:k==='line'?`configuration de la ligne ${v}`:k==='router'?`configuration du routage (router ${v})`:k==='vlan'?`configuration du VLAN ${v}`:`configuration du pool DHCP ${v.toUpperCase()}`}
function enter(c){const i=c.indexOf(':'),k=c.slice(0,i),v=c.slice(i+1);
  return k==='if'?'interface '+fmtIf(v):k==='line'?(v==='con 0'?'line console 0':'line '+v):k==='router'?'router '+v:k==='vlan'?'vlan '+v:'ip dhcp pool '+v.toUpperCase()}
const show=c=>alts(c)[0].replace(/=/g,'').replace(/dot1q/,'dot1Q');

function check(ex,text){let ctx=ex.start,host=ex.host;const exp=ex.exp.map(e=>({...e,ok:false})),out=[];
  for(const raw of text.split('\n').map(s=>s.trim()).filter(Boolean)){const t=tk(raw),pr=prompt(host,ctx);let hit=null,wrong=null,auto=false;
    for(const e of exp){if(e.ok||!alts(e.cmd).some(c=>match(t,c)))continue;
      if(e.ctx===ctx){hit=e;break}if(e.ctx==='global'&&isSub(ctx)){hit=e;auto=true;break}wrong=wrong||e}
    if(hit){hit.ok=true;if(auto)ctx='global';if(hit.host)host=hit.host;out.push({pr,raw,st:'ok',msg:auto?'Accepté (IOS sort tout seul du sous-mode), mais prends l’habitude de taper exit avant.':''});continue}
    if(wrong){out.push({pr,raw,st:'ko',msg:`Bonne commande, mauvais mode : elle se tape en ${label(wrong.ctx)}.`});continue}
    const n=nav(t,ctx);if(n){if(n.err)out.push({pr,raw,st:'ko',msg:n.err});else{out.push({pr,raw,st:'nav'});ctx=n.ctx}continue}
    if(exp.some(e=>e.ok&&alts(e.cmd).some(c=>match(t,c)))){out.push({pr,raw,st:'nav',msg:'Déjà tapée.'});continue}
    if(ctx==='priv'&&(SAVE.some(c=>match(t,c))||kw(t[0],'show',2)||t[0]==='ping')){out.push({pr,raw,st:'nav',msg:'Pas demandé ici, mais sans conséquence.'});continue}
    if(t[0]==='do'&&ctx!=='user'&&ctx!=='priv'){out.push({pr,raw,st:'nav',msg:'Commande du mode privilégié lancée avec do : sans conséquence.'});continue}
    out.push({pr,raw,st:'ko',msg:'Commande non attendue ici, ou mal écrite (vérifie l’orthographe et les valeurs).'})}
  const miss=exp.filter(e=>!e.ok&&!e.opt);
  return{out,miss,ok:!miss.length&&!out.some(o=>o.st==='ko')}}
function solution(ex){let cur=ex.start;const L=[];
  for(const e of ex.exp){if(cur==='user'){L.push(['enable','Mode privilégié.']);cur='priv'}
    if(e.ctx==='priv'){if(cur!=='priv'){L.push(['end','Retour en mode privilégié.']);cur='priv'}}
    else{if(cur==='priv'){L.push(['configure terminal','Configuration globale.']);cur='global'}
      if(e.ctx==='global'&&isSub(cur)){L.push(['exit','Retour en configuration globale.']);cur='global'}
      if(isSub(e.ctx)&&cur!==e.ctx){L.push([enter(e.ctx),'']);cur=e.ctx}}
    L.push([show(e.cmd),(e.opt?'(facultatif) ':'')+(e.note||'')])}
  return L}

/* ---------- Lire un show ---------- */
const SH=[
 {id:'iib1',dev:'R1',cmd:'show ip interface brief',q:'Les PC du LAN branché sur G0/1 ne joignent plus leur passerelle. Que fais-tu ?',
  out:`Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.10.254  YES manual up                    up
GigabitEthernet0/1     192.168.20.254  YES manual administratively down down
Serial0/0/0            10.0.0.1        YES manual up                    up
Serial0/0/1            unassigned      YES unset  administratively down down`,
  o:['interface g0/1 puis no shutdown : l’interface a été éteinte','Changer l’adresse IP de G0/1','Remplacer le câble de G0/1','Ajouter une route vers 192.168.20.0'],
  e:'« administratively down » = l’interface a été désactivée par la commande shutdown (ou jamais activée). Un problème de câble donnerait « down » sans « administratively ». S0/0/1 est aussi éteinte, mais elle n’est pas utilisée (unassigned).'},
 {id:'iib2',dev:'R2',cmd:'show ip interface brief',q:'La liaison série vers R3 ne fonctionne pas. Que vérifies-tu en premier ?',
  out:`Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     172.16.1.254    YES manual up                    up
Serial0/0/0            10.0.0.5        YES manual up                    down`,
  o:['Le clock rate côté DCE et l’état de l’interface en face (R3)','Le masque de G0/0','La table de routage de R2','La configuration DHCP'],
  e:'up / down : la couche physique est là (câble branché), mais le protocole ne monte pas. Causes classiques : pas de clock rate côté DCE, ou l’interface de R3 est éteinte.'},
 {id:'vlan1',dev:'SW1',cmd:'show vlan brief',q:'Le PC branché sur Fa0/5 doit être dans PRODUCTION. Il ne joint pas ses collègues. Pourquoi ?',
  out:`VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/3, Fa0/4, Fa0/5, Fa0/7
                                                Fa0/8, Fa0/9, Fa0/10, Fa0/11
10   ADMIN                            active    Fa0/1, Fa0/2
20   PRODUCTION                       active    Fa0/6
1002 fddi-default                     active
1003 token-ring-default               active
1004 fddinet-default                  active
1005 trnet-default                    active`,
  o:['Fa0/5 est resté dans le VLAN 1 : switchport access vlan 20 sur Fa0/5','Le VLAN 20 n’existe pas','Fa0/5 est un port trunk','Le VLAN 20 est éteint'],
  e:'Fa0/5 apparaît dans la ligne du VLAN 1 (default). Le VLAN 20 existe bien (Fa0/6 y est). Il faut placer Fa0/5 en access dans le VLAN 20.'},
 {id:'vlan2',dev:'SW1',cmd:'show vlan brief',q:'Le port G0/1, relié au routeur, n’apparaît dans aucune ligne. Est-ce normal ?',
  out:`VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/7, Fa0/8, Fa0/9, Fa0/10
10   ADMIN                            active    Fa0/1, Fa0/2
20   PRODUCTION                       active    Fa0/11, Fa0/12
30   COMMERCIAL                       active    Fa0/21, Fa0/22`,
  o:['Oui : c’est un port trunk, show vlan brief ne liste que les ports access','Non : le port est éteint','Non : il faut le mettre dans le VLAN 1','Non : le VLAN natif est mal configuré'],
  e:'Un port trunk appartient à tous les VLAN : il n’est pas listé par show vlan brief. Pour le voir : show interfaces trunk (hors cours).'},
 {id:'rt1',dev:'R2',cmd:'show ip route',q:'Comment R2 a-t-il appris le réseau 192.168.30.0/24, et à quelle distance ?',
  out:`Gateway of last resort is not set

      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.0.0.0/30 is directly connected, Serial0/0/0
L        10.0.0.2/32 is directly connected, Serial0/0/0
      192.168.20.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.20.0/24 is directly connected, GigabitEthernet0/0
L        192.168.20.254/32 is directly connected, GigabitEthernet0/0
R     192.168.30.0/24 [120/1] via 10.0.0.1, 00:00:12, Serial0/0/0`,
  o:['Par RIP, à 1 saut, via 10.0.0.1','Par une route statique','Il est directement connecté','Par OSPF, coût 120'],
  e:'R = RIP. Entre crochets : [distance administrative / métrique] = [120/1] : RIP (120), 1 saut. C = directement connecté, L = adresse de l’interface elle-même.'},
 {id:'rt2',dev:'R2',cmd:'show ip route',q:'Par où part un paquet destiné à 8.8.8.8 ?',
  out:`Gateway of last resort is 10.0.0.1 to network 0.0.0.0

S*    0.0.0.0/0 [1/0] via 10.0.0.1
      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.0.0.0/30 is directly connected, Serial0/0/0
L        10.0.0.2/32 is directly connected, Serial0/0/0
      192.168.20.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.20.0/24 is directly connected, GigabitEthernet0/0
L        192.168.20.254/32 is directly connected, GigabitEthernet0/0`,
  o:['Vers 10.0.0.1, par la route par défaut (S*)','Il est rejeté : aucune route vers 8.8.8.8','Vers G0/0','Vers 192.168.20.254'],
  e:'S* = route statique par défaut (0.0.0.0/0). Tout ce qui n’a pas de route plus précise part vers 10.0.0.1 (« Gateway of last resort »).'},
 {id:'rt3',dev:'R1',cmd:'show ip route',q:'Un PC du LAN de R1 ne joint pas 192.168.30.5 (LAN de R3). D’après cette table, quel est le problème ?',
  out:`Gateway of last resort is not set

      10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C        10.0.0.0/30 is directly connected, Serial0/0/0
L        10.0.0.1/32 is directly connected, Serial0/0/0
      192.168.10.0/24 is variably subnetted, 2 subnets, 2 masks
C        192.168.10.0/24 is directly connected, GigabitEthernet0/0
L        192.168.10.254/32 is directly connected, GigabitEthernet0/0
O     192.168.20.0/24 [110/65] via 10.0.0.2, 00:03:10, Serial0/0/0`,
  o:['R1 ne connaît pas 192.168.30.0 : ce réseau n’est pas annoncé (ligne network manquante sur R3) ou la liaison vers R3 est coupée','Le PC a une mauvaise passerelle','OSPF n’est pas actif sur R1','Le masque de G0/0 est faux'],
  e:'Aucune ligne pour 192.168.30.0/24 : R1 ne sait pas où l’envoyer. OSPF fonctionne sur R1 (il a appris 192.168.20.0 en O). On cherche donc du côté de R3 : network manquant, numéro de zone, liaison éteinte.'},
 {id:'rt4',dev:'R1',cmd:'show ip route',q:'Que signifie la première ligne ?',
  out:`Gateway of last resort is 10.1.1.2 to network 0.0.0.0

D*EX  0.0.0.0/0 [170/2681856] via 10.1.1.2, 00:01:05, Serial0/0/0
      10.0.0.0/8 is variably subnetted, 3 subnets, 2 masks
C        10.1.1.0/30 is directly connected, Serial0/0/0
L        10.1.1.1/32 is directly connected, Serial0/0/0
D        10.2.2.0/30 [90/2681856] via 10.1.1.2, 00:01:05, Serial0/0/0`,
  o:['Une route par défaut reçue par EIGRP, venant d’une route statique redistribuée sur un autre routeur','Une route statique tapée sur R1','Une route OSPF externe','Une route directement connectée'],
  e:'D = EIGRP, * = route par défaut, EX = externe (redistribuée avec redistribute static). Distance administrative 170 pour l’EIGRP externe, 90 pour l’EIGRP interne (ligne D en dessous).'},
 {id:'eig1',dev:'R1',cmd:'show ip eigrp neighbors',q:'R1 est relié à R2 et à R3, mais n’a qu’un voisin. Sur R3, tu lis « router eigrp 10 ». Quelle est la cause ?',
  out:`IP-EIGRP neighbors for process 1
H   Address         Interface      Hold Uptime    SRTT   RTO   Q   Seq
                                   (sec)          (ms)        Cnt  Num
0   10.1.1.2        Se0/0/0        13   00:05:21  40     240   0   12`,
  o:['R3 n’utilise pas le même numéro EIGRP (10 au lieu de 1)','R3 n’a pas de no auto-summary','R3 a une priorité trop basse','EIGRP ne gère que deux voisins'],
  e:'Le numéro de router eigrp doit être le même sur tous les routeurs : process 1 sur R1, 10 sur R3, donc pas de voisinage. Corrige R3 : no router eigrp 10, puis router eigrp 1 et ses network.'},
 {id:'hs1',dev:'R1',cmd:'show standby brief',q:'R1 (priorité 150) vient de revenir après une panne. Pourquoi reste-t-il en Standby ?',
  out:`                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/1       1    150   Standby 192.168.1.3     local           192.168.1.254`,
  o:['Il n’a pas standby 1 preempt (pas de P dans la colonne)','Sa priorité est trop basse','L’adresse virtuelle est fausse','R3 est en panne'],
  e:'La colonne P est vide : preempt n’est pas configuré. Sans preempt, un routeur qui revient ne reprend pas le rôle actif, même avec une priorité plus haute.'},
 {id:'hs2',dev:'R3',cmd:'show standby brief',q:'Quelle passerelle dois-tu donner aux PC de ce LAN ?',
  out:`                     P indicates configured to preempt.
                     |
Interface   Grp  Pri P State   Active          Standby         Virtual IP
Gi0/1       1    100   Active  local           192.168.1.1     192.168.1.254`,
  o:['192.168.1.254, l’adresse virtuelle','192.168.1.1, l’adresse de R1','L’adresse réelle de R3','Les deux : 192.168.1.1 et l’adresse de R3'],
  e:'Les PC utilisent toujours l’adresse virtuelle : elle reste la même quel que soit le routeur actif. Ici R3 est actif (« local ») et R1 (192.168.1.1) est en secours.'},
 {id:'nat1',dev:'R1',cmd:'show ip nat translations',q:'Que montre cette table ?',
  out:`Pro  Inside global       Inside local        Outside local       Outside global
icmp 203.0.113.1:5       192.168.1.10:5      198.51.100.1:5      198.51.100.1:5
icmp 203.0.113.1:6       192.168.1.11:6      198.51.100.1:6      198.51.100.1:6`,
  o:['Deux PC privés sortent avec la même adresse publique 203.0.113.1, distingués par un numéro (PAT)','Deux routes statiques','Deux baux DHCP','Une NAT statique 1 vers 1'],
  e:'Inside local = adresse privée du PC ; Inside global = adresse publique après traduction. La même Inside global pour deux PC, avec des numéros différents : c’est la PAT (overload).'},
 {id:'nat2',dev:'R1',cmd:'show running-config (extrait)',q:'La table NAT reste vide et les PC n’ont pas Internet. Où est l’erreur ?',
  out:`interface GigabitEthernet0/0
 ip address 192.168.1.254 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/1
 ip address 203.0.113.1 255.255.255.252
 ip nat inside
!
ip nat inside source list 1 interface GigabitEthernet0/1 overload
!
access-list 1 permit 192.168.1.0 0.0.0.255`,
  o:['G0/1 doit être en ip nat outside, pas inside','L’access-list doit utiliser le masque normal','Il manque une route vers 192.168.1.0','overload est en trop'],
  e:'Il faut un côté inside (LAN) et un côté outside (Internet). Ici les deux interfaces sont inside : le routeur ne traduit rien. Correction : interface g0/1, puis ip nat outside.'},
 {id:'dh1',dev:'R1',cmd:'show ip dhcp binding',q:'Le pool distribue 192.168.10.0/24. Pourquoi le premier client a-t-il reçu .21 ?',
  out:`IP address       Client-ID/              Lease expiration        Type
                 Hardware address
192.168.10.21    0001.6345.A2B1           --                     Automatic
192.168.10.22    0060.2F84.1C07           --                     Automatic`,
  o:['Les adresses .1 à .20 sont exclues (ip dhcp excluded-address)','Le pool commence toujours à .21','Les .1 à .20 sont déjà distribuées','Le masque du pool est faux'],
  e:'Les exclusions retirent une plage du pool (serveurs, imprimantes…). Le routeur distribue ensuite la première adresse libre après la plage exclue.'},
 {id:'pc1',dev:'PC-A1',cmd:'ipconfig',q:'Le PC est configuré en DHCP. Que t’apprend cet affichage ?',
  out:`FastEthernet0 Connection:(default port)

   Connection-specific DNS Suffix..:
   Link-local IPv6 Address.........: FE80::2E0:F7FF:FE4B:1A2C
   IPv4 Address....................: 169.254.26.44
   Subnet Mask.....................: 255.255.0.0
   Default Gateway.................: 0.0.0.0`,
  o:['Aucun serveur DHCP n’a répondu (adresse APIPA 169.254) : vérifier le serveur DHCP de son réseau ou le lien','Le DHCP fonctionne, l’adresse est normale','Le masque est trop petit','La passerelle est en panne'],
  e:'169.254.x.x (APIPA) : le PC s’est donné une adresse lui-même faute de réponse DHCP. Causes : serveur DHCP éteint ou sans pool pour ce réseau, serveur dans un autre réseau, port dans le mauvais VLAN, lien coupé.'},
 {id:'pc2',dev:'PC-B2',cmd:'ipconfig',q:'Le PC joint ses voisins mais aucun autre réseau. La passerelle du LAN est 192.168.5.254/24. Pourquoi ?',
  out:`FastEthernet0 Connection:(default port)

   Connection-specific DNS Suffix..:
   IPv4 Address....................: 192.168.5.23
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 192.168.5.245`,
  o:['La passerelle est fausse (.245 au lieu de .254)','Le masque est faux','L’adresse IP est en dehors du réseau','Il manque le DNS'],
  e:'Adresse et masque sont corrects (il joint ses voisins). Pour sortir du réseau, il envoie au routeur : avec une passerelle fausse, les paquets ne partent jamais vers les autres réseaux.'}
];

/* ---------- Choix de l'exercice : les ratés reviennent 3 exercices plus tard ---------- */
function choose(pool,st){D.n=D.n||0;const due=pool.filter(x=>st[x.id]&&st[x.id].due!=null&&st[x.id].due<=D.n);if(due.length)return pick(due);
  const seen=x=>st[x.id]?st[x.id].ok+st[x.id].ko:0,m=Math.min(...pool.map(seen));return pick(pool.filter(x=>seen(x)===m))}
function record(st,id,ok){D.n++;try{window.TSSRRes&&TSSRRes(ok,'ex:'+id)}catch(e){}const o=st[id]||(st[id]={ok:0,ko:0});if(ok){o.ok++;delete o.due}else{o.ko++;o.due=D.n+3}save()}
const stat=st=>{const v=Object.values(st);return{ok:v.reduce((a,o)=>a+o.ok,0),n:v.reduce((a,o)=>a+o.ok+o.ko,0)}};

const css=document.createElement('style');css.textContent=`
#atelier .dr-ta{width:100%;min-height:200px;font:15px/1.6 var(--f-mono);background:var(--sunk);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;resize:vertical}
#atelier .dr-ta:focus{outline:2px solid var(--fg);outline-offset:1px}
#atelier .dr-start{font:600 14px var(--f-mono)}
#atelier .dr-res{display:flex;flex-direction:column;gap:4px;font:14px/1.5 var(--f-mono)}
#atelier .dr-l{padding:4px 8px;border-radius:6px;border:1px solid transparent;overflow-wrap:anywhere}
#atelier .dr-l .p{color:var(--muted)}
#atelier .dr-l.ok{border-color:var(--fg)}#atelier .dr-l.ok::before{content:"✓ ";font-weight:700}
#atelier .dr-l.ko{border:1px dashed var(--fg)}#atelier .dr-l.ko::before{content:"✗ ";font-weight:700}
#atelier .dr-l .m{display:block;font:13px/1.45 var(--f-ui);color:var(--muted);margin-top:2px}
#atelier .dr-verdict{font-weight:700;font-size:16px;margin:0}
#atelier .dr-miss{margin:0;padding-left:20px}
#atelier .dr-out{margin:0;font:12.5px/1.45 var(--f-mono);background:var(--sunk);border:1px solid var(--line);border-radius:8px;padding:10px 12px;overflow-x:auto;white-space:pre}
#atelier .dr-opts{display:flex;flex-direction:column;gap:8px}
#atelier .dr-opt{text-align:left;font:15px/1.45 var(--f-ui);padding:11px 14px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--fg);cursor:pointer}
#atelier .dr-opt:disabled{cursor:default}
#atelier .dr-opt.good{border:2px solid var(--fg);font-weight:600}#atelier .dr-opt.good::after{content:"  ✓"}
#atelier .dr-opt.bad{border:2px dashed var(--fg)}#atelier .dr-opt.bad::after{content:"  ✗"}
@media (min-width:1024px){#atelier .dr-out{font-size:13.5px}}`;
document.head.appendChild(css);

let cur={b:null,s:null};
function renderBlocs(el){
  const pool=T.filter(x=>D.th==='all'||x.th===D.th);
  if(!cur.b||!pool.includes(cur.b.tpl)){const tpl=choose(pool,D.b);cur.b={tpl,ex:tpl.make(),tried:false,res:null,sol:false,text:''}}
  const c=cur.b,ex=c.ex,st=stat(D.b);
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Blocs de config · tape tout le bloc de mémoire</span>
   <div class="chips" id="drTh">${[['all','Tout'],...Object.entries(TH)].map(([k,n])=>`<button class="chip" data-v="${k}" aria-pressed="${D.th===k}">${n}</button>`).join('')}</div>
   <h2 style="margin:0;font-size:20px">${esc(c.tpl.titre)}</h2>
   <div class="ecf-cons"><p>${ex.need}</p></div>${blocSch(ex,c.tpl)}
   <p class="ecf-msg">Tu pars de <span class="dr-start">${esc(prompt(ex.host,ex.start))}</span>. Une commande par ligne, comme dans le terminal, y compris les changements de mode (enable, configure terminal, interface…, exit). Les abréviations sont acceptées.</p>
   <textarea class="dr-ta" id="drIn" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="enable&#10;configure terminal&#10;…">${esc(c.text)}</textarea>
   <div class="actions"><button class="btn primary" data-d="check">Vérifier</button><button class="btn" data-d="sol">Voir la correction</button><button class="btn" data-d="next">Autre bloc</button></div>
   <div id="drRes">${c.res?resHTML(c.res):''}${c.sol?solHTML(ex):''}</div>
   <p class="ecf-msg">Réussis du premier coup : ${st.ok} sur ${st.n}. Les blocs ratés reviennent un peu plus tard, avec d’autres valeurs.</p></div>`;
  el.querySelectorAll('#drTh .chip').forEach(b=>b.onclick=()=>{D.th=b.dataset.v;save();cur.b=null;renderBlocs(el)});
  const ta=el.querySelector('#drIn');ta.oninput=()=>{c.text=ta.value};
  el.querySelector('[data-d="check"]').onclick=()=>{c.text=ta.value;if(!c.text.trim())return;c.res=check(ex,c.text);
    if(!c.tried&&!c.sol){c.tried=true;record(D.b,c.tpl.id,c.res.ok)}else if(c.res.ok&&!c.sol){try{window.TSSRRes&&TSSRRes(true,'ex:'+c.tpl.id)}catch(e){}}renderBlocs(el);el.querySelector('#drRes').scrollIntoView({block:'nearest',behavior:'smooth'})};
  el.querySelector('[data-d="sol"]').onclick=()=>{if(!c.tried){c.tried=true;record(D.b,c.tpl.id,false)}c.sol=true;renderBlocs(el);el.querySelector('#drRes').scrollIntoView({block:'nearest',behavior:'smooth'})};
  el.querySelector('[data-d="next"]').onclick=()=>{cur.b=null;renderBlocs(el);el.scrollIntoView({block:'start'})};
}
function resHTML(r){
  const lines=r.out.map(o=>`<div class="dr-l ${o.st==='nav'?'':o.st}"><span class="p">${esc(o.pr)}</span> ${esc(o.raw)}${o.msg?`<span class="m">${esc(o.msg)}</span>`:''}</div>`).join('');
  const miss=r.miss.length?`<p style="margin:8px 0 4px">Il manque ${r.miss.length} commande${r.miss.length>1?'s':''} :</p><ul class="dr-miss">${Object.entries(r.miss.reduce((a,e)=>(a[e.ctx]=(a[e.ctx]||0)+1,a),{})).map(([c,n])=>`<li>${n} en ${esc(label(c))}</li>`).join('')}</ul>`:'';
  return `<p class="ecf-lab" style="margin-top:6px">Ta saisie, avec l’invite de chaque ligne</p><div class="dr-res">${lines}</div>${miss}
  <p class="dr-verdict" style="margin-top:8px">${r.ok?'✓ Bloc correct.':'✗ Pas encore : corrige et vérifie à nouveau, ou regarde la correction.'}</p>`}
function solHTML(ex){return `<div class="ecf-sol" style="margin-top:10px"><p class="ecf-lab" style="margin:0">Correction (une solution possible)</p>
  <ul class="ecf-cmds">${solution(ex).map(([c,e])=>`<li><span class="c">${esc(c)}</span>${e?`<span class="e">${esc(e)}</span>`:''}</li>`).join('')}</ul></div>`}

function renderShow(el){
  if(!cur.s){const it=choose(SH,D.s);cur.s={it,o:shuffle(it.o.map((t,i)=>({t,i}))),ans:null}}
  const c=cur.s,it=c.it,st=stat(D.s);
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Lire un show · ${esc(it.dev)}</span>
   ${NSVG(SCH[it.id])}<p style="margin:0"><code>${esc(it.dev)}# ${esc(it.cmd)}</code></p>
   <pre class="dr-out">${esc(it.out)}</pre>
   <p style="margin:0;font-weight:600">${esc(it.q)}</p>
   <div class="dr-opts">${c.o.map((x,k)=>`<button class="dr-opt ${c.ans!=null?(x.i===0?'good':k===c.ans?'bad':''):''}" data-k="${k}" ${c.ans!=null?'disabled':''}>${esc(x.t)}</button>`).join('')}</div>
   ${c.ans!=null?`<div class="ecf-test"><strong>${c.o[c.ans].i===0?'✓ Exact.':'✗ Non.'}</strong> ${esc(it.e)}</div><div class="actions"><button class="btn primary" data-d="next">Sortie suivante</button></div>`:''}
   <p class="ecf-msg">Bonnes réponses : ${st.ok} sur ${st.n}. Les sorties ratées reviennent un peu plus tard.</p></div>`;
  el.querySelectorAll('.dr-opt').forEach(b=>b.onclick=()=>{if(c.ans!=null)return;c.ans=+b.dataset.k;record(D.s,it.id,c.o[c.ans].i===0);renderShow(el)});
  const n=el.querySelector('[data-d="next"]');if(n)n.onclick=()=>{cur.s=null;renderShow(el);el.scrollIntoView({block:'start'})};
}

/* ---------- Dans quel mode ? ---------- */
const MODES=[['priv','R1#','Privilégié'],['global','R1(config)#','Config. globale'],['if','R1(config-if)#','Interface'],['sub','R1(config-subif)#','Sous-interface'],['line','R1(config-line)#','Ligne (console/vty)'],['router','R1(config-router)#','Protocole de routage'],['vlan','SW(config-vlan)#','VLAN'],['dhcp','R1(dhcp-config)#','Pool DHCP']];
const MQ=[
 ['configure terminal','','priv','On entre en configuration depuis le mode privilégié.'],
 ['copy running-config startup-config','','priv','Sauvegarde : mode privilégié. En configuration, il faut la préfixer de do.'],
 ['show ip interface brief','','priv','Les show se tapent en mode privilégié (ou avec do devant en configuration).'],
 ['show vlan brief','','priv','Un show : mode privilégié.'],
 ['ping 192.168.1.1','','priv','ping marche aussi en mode utilisateur, mais on le lance d’habitude depuis le mode privilégié.'],
 ['clear ip nat translation *','','priv','Vider la table NAT est une action d’exploitation : mode privilégié.'],
 ['hostname R-NORD','','global','Le nom de l’équipement concerne tout le routeur : configuration globale.'],
 ['enable secret class','','global','Le mot de passe enable protège l’accès au mode privilégié : configuration globale.'],
 ['service password-encryption','','global','Option générale de l’équipement : configuration globale.'],
 ['banner motd #Accès réservé#','','global','La bannière concerne tout l’équipement : configuration globale.'],
 ['ip route 0.0.0.0 0.0.0.0 10.0.0.2','','global','Les routes statiques se tapent en configuration globale.'],
 ['ip default-gateway 192.168.1.254','sur un switch','global','La passerelle du switch (pour l’administrer à distance) : configuration globale.'],
 ['access-list 1 permit 192.168.40.0 0.0.0.255','','global','Les ACL standard numérotées se créent en configuration globale.'],
 ['ip nat inside source list 1 interface g0/1 overload','','global','La règle de NAT est globale ; seuls ip nat inside/outside vont sur les interfaces.'],
 ['ip dhcp excluded-address 192.168.40.1 192.168.40.10','','global','Les exclusions se tapent en configuration globale, avant ou après le pool, jamais dedans.'],
 ['ip dhcp pool LAN','','global','Crée le pool et fait entrer en (dhcp-config)#.'],
 ['router ospf 1','','global','Active le protocole et fait entrer en (config-router)#.'],
 ['line vty 0 4','','global','Fait entrer en (config-line)# pour les accès Telnet/SSH.'],
 ['vlan 30','sur un switch','global','Crée le VLAN et fait entrer en (config-vlan)#.'],
 ['interface range fa0/1 - 10','','global','Sélectionne plusieurs ports d’un coup depuis la configuration globale.'],
 ['ip domain-name entreprise.local','','global','Prérequis du SSH : configuration globale.'],
 ['crypto key generate rsa','','global','Génération des clés SSH : configuration globale.'],
 ['username admin secret Pa55','','global','Les comptes locaux se créent en configuration globale.'],
 ['no shutdown','','if','Allume une interface : configuration de l’interface.'],
 ['ip address 10.0.0.1 255.255.255.252','sur S0/0/0','if','Une adresse IP se met sur l’interface elle-même.'],
 ['clock rate 128000','sur le côté DCE du câble série','if','Horloge du lien série : configuration de l’interface série.'],
 ['switchport mode access','','if','Mode du port : configuration de l’interface du switch.'],
 ['switchport access vlan 20','','if','Affectation du port à un VLAN : configuration de l’interface.'],
 ['switchport mode trunk','','if','Port trunk : configuration de l’interface.'],
 ['switchport trunk allowed vlan 10,20,30','','if','Liste des VLAN du trunk : configuration de l’interface trunk.'],
 ['ip helper-address 192.168.99.10','sur l’interface côté PC','if','Le relais DHCP se met sur l’interface qui reçoit les demandes des PC.'],
 ['ip nat inside','sur G0/0 (LAN)','if','Le côté NAT se déclare sur chaque interface.'],
 ['spanning-tree portfast','','if','Option du port : configuration de l’interface.'],
 ['description Lien vers R-SUD','','if','Une description se met sur l’interface.'],
 ['encapsulation dot1Q 10','','sub','L’étiquette VLAN se met sur la sous-interface (G0/0.10) : invite (config-subif)#.'],
 ['ip address 192.168.10.254 255.255.255.0','sur G0/0.10','sub','Sur une sous-interface, l’invite est (config-subif)#.'],
 ['standby 1 ip 172.18.10.254','sur G0/0.10','sub','HSRP se configure sur l’interface (ou la sous-interface) du LAN.'],
 ['password cisco','sous line console 0','line','Mot de passe de la ligne : configuration de ligne.'],
 ['login','','line','Demande le mot de passe de la ligne : configuration de ligne.'],
 ['logging synchronous','','line','Option d’affichage de la ligne : configuration de ligne.'],
 ['transport input ssh','','line','Choix du protocole d’accès à distance : sous line vty.'],
 ['exec-timeout 5 0','','line','Déconnexion après inactivité : configuration de ligne.'],
 ['network 192.168.1.0 0.0.0.255 area 0','','router','Annonce OSPF : sous router ospf.'],
 ['version 2','sous RIP','router','Version du RIP : sous router rip.'],
 ['no auto-summary','','router','Option du protocole (RIP ou EIGRP) : sous router.'],
 ['passive-interface g0/0','','router','N’envoie plus les messages du protocole sur le LAN : sous router.'],
 ['redistribute static','','router','Annonce les routes statiques via le protocole : sous router.'],
 ['default-information originate','','router','Annonce la route par défaut (RIP, OSPF) : sous router.'],
 ['router-id 1.1.1.1','','router','Identifiant OSPF : sous router ospf.'],
 ['name COMMERCIAL','','vlan','Le nom d’un VLAN se donne après vlan 30, en (config-vlan)#.'],
 ['network 192.168.40.0 255.255.255.0','dans le pool DHCP','dhcp','Dans un pool DHCP, network prend le masque normal (pas de wildcard).'],
 ['default-router 192.168.40.254','','dhcp','La passerelle donnée aux PC : dans le pool.'],
 ['dns-server 8.8.8.8','','dhcp','Le DNS donné aux PC : dans le pool.']
].map(([c,w,m,e],i)=>({id:'m'+i,c,w,m,e}));

function renderMode(el){
  if(!cur.m){cur.m={it:choose(MQ,D.m),ans:null}}
  const c=cur.m,it=c.it,st=stat(D.m);D.ms=D.ms||0;
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Dans quel mode ? · réponds vite, au réflexe</span>
   <p class="dr-cmd">${esc(it.c)}</p>${it.w?`<p class="ecf-msg" style="margin:0">(${esc(it.w)})</p>`:''}
   <div class="dr-opts dr-grid">${MODES.map(([k,p,n])=>`<button class="dr-opt ${c.ans?(k===it.m?'good':k===c.ans?'bad':''):''}" data-k="${k}" ${c.ans?'disabled':''}><code>${esc(p)}</code><br><span class="ecf-msg">${n}</span></button>`).join('')}</div>
   ${c.ans?`<div class="ecf-test"><strong>${c.ans===it.m?'✓ Exact.':'✗ Non.'}</strong> ${esc(it.e)}</div><div class="actions"><button class="btn primary" data-d="next">Suivante</button></div>`:''}
   <p class="ecf-msg">Bonnes réponses : ${st.ok} sur ${st.n} · série en cours : ${D.ms}. Les commandes ratées reviennent un peu plus tard.</p></div>`;
  el.querySelectorAll('.dr-opt').forEach(b=>b.onclick=()=>{if(c.ans)return;c.ans=b.dataset.k;const ok=c.ans===it.m;D.ms=ok?D.ms+1:0;record(D.m,it.id,ok);renderMode(el);const n=el.querySelector('[data-d="next"]');n&&n.focus({preventScroll:true})});
  const n=el.querySelector('[data-d="next"]');if(n)n.onclick=()=>{cur.m=null;renderMode(el)};
}

/* ---------- Trouve l'erreur ---------- */
const ER=[
 {id:'e1',ctx:'Le port Fa0/5 doit être dans le VLAN 30 (Commercial).',l:['SW(config)# vlan 30','SW(config-vlan)# name COMMERCIAL','SW(config-vlan)# exit','SW(config)# interface fa0/5','SW(config-if)# switchport mode access','SW(config-if)# switchport access vlan 3'],b:5,fix:'switchport access vlan 30',e:'Faute de frappe sur le numéro : le port part dans un VLAN 3 créé automatiquement, isolé de tout le monde.'},
 {id:'e2',ctx:'Sous-interface du VLAN 10, passerelle 192.168.10.254/24.',l:['R1(config)# interface g0/0.10','R1(config-subif)# encapsulation dot1Q 20','R1(config-subif)# ip address 192.168.10.254 255.255.255.0','R1(config-subif)# exit','R1(config)# interface g0/0','R1(config-if)# no shutdown'],b:1,fix:'encapsulation dot1Q 10',e:'L’étiquette doit être le numéro du VLAN servi. Avec 20, la passerelle du VLAN 10 écoute les trames du VLAN 20.'},
 {id:'e3',ctx:'Fa0/24 relie le switch au routeur (router-on-a-stick, VLAN 10, 20, 30).',l:['SW(config)# interface fa0/24','SW(config-if)# switchport mode access','SW(config-if)# no shutdown'],b:1,fix:'switchport mode trunk',e:'Vers un router-on-a-stick, le port doit être en trunk pour transporter plusieurs VLAN étiquetés.'},
 {id:'e4',ctx:'Annoncer le LAN 192.168.1.0/24 en OSPF.',l:['R1(config)# router ospf 1','R1(config-router)# network 192.168.1.0 255.255.255.0 area 0','R1(config-router)# network 10.0.0.0 0.0.0.3 area 0'],b:1,fix:'network 192.168.1.0 0.0.0.255 area 0',e:'OSPF (comme EIGRP et les ACL) attend un masque générique (wildcard), pas le masque normal.'},
 {id:'e5',ctx:'R1 S0/0/0 = 10.0.0.1/30, R2 S0/0/0 = 10.0.0.2/30. Le LAN de R2 est 192.168.20.0/24.',l:['R1(config)# interface s0/0/0','R1(config-if)# ip address 10.0.0.1 255.255.255.252','R1(config-if)# no shutdown','R1(config-if)# exit','R1(config)# ip route 192.168.20.0 255.255.255.0 10.0.0.1'],b:4,fix:'ip route 192.168.20.0 255.255.255.0 10.0.0.2',e:'Le saut suivant est l’adresse du VOISIN (R2), pas la sienne.'},
 {id:'e6',ctx:'Le LAN des PC est derrière G0/0, passerelle 192.168.40.254/24.',l:['R1(config)# ip dhcp excluded-address 192.168.40.250 192.168.40.254','R1(config)# ip dhcp pool LAN','R1(dhcp-config)# network 192.168.40.0 255.255.255.0','R1(dhcp-config)# default-router 192.168.40.1','R1(dhcp-config)# dns-server 8.8.8.8'],b:3,fix:'default-router 192.168.40.254',e:'default-router doit être l’adresse réelle du routeur sur ce LAN. Ici les PC reçoivent une passerelle qui n’existe pas.'},
 {id:'e7',ctx:'Les PC sont derrière G0/0, le serveur DHCP 192.168.99.10 est derrière G0/1.',l:['R1(config)# interface g0/1','R1(config-if)# ip helper-address 192.168.99.10','R1(config-if)# exit'],b:0,fix:'interface g0/0',e:'Le relais se met sur l’interface qui REÇOIT les demandes des PC (côté clients), pas côté serveur.'},
 {id:'e8',ctx:'NAT/PAT : le LAN est sur G0/0, Internet sur G0/1.',l:['R1(config)# access-list 1 permit 192.168.40.0 0.0.0.255','R1(config)# interface g0/0','R1(config-if)# ip nat outside','R1(config-if)# interface g0/1','R1(config-if)# ip nat outside','R1(config-if)# exit','R1(config)# ip nat inside source list 1 interface g0/1 overload'],b:2,fix:'ip nat inside',e:'Le LAN est le côté inside. Sans interface inside, rien n’est traduit.'},
 {id:'e9',ctx:'NAT/PAT du LAN 192.168.40.0/24 vers G0/1.',l:['R1(config)# access-list 1 permit 192.168.40.0 255.255.255.0','R1(config)# interface g0/0','R1(config-if)# ip nat inside','R1(config-if)# interface g0/1','R1(config-if)# ip nat outside','R1(config-if)# exit','R1(config)# ip nat inside source list 1 interface g0/1 overload'],b:0,fix:'access-list 1 permit 192.168.40.0 0.0.0.255',e:'Une ACL prend un masque générique. Avec 255.255.255.0, elle ne désigne pas le bon réseau.'},
 {id:'e10',ctx:'NAT/PAT : LAN sur G0/0, Internet sur G0/1.',l:['R1(config)# access-list 1 permit 192.168.40.0 0.0.0.255','R1(config)# interface g0/0','R1(config-if)# ip nat inside','R1(config-if)# interface g0/1','R1(config-if)# ip nat outside','R1(config-if)# exit','R1(config)# ip nat inside source list 1 interface g0/0 overload'],b:6,fix:'ip nat inside source list 1 interface g0/1 overload',e:'On emprunte l’adresse publique : celle de l’interface outside (G0/1), pas celle du LAN.'},
 {id:'e11',ctx:'Lien série en /30 entre R1 (10.0.0.1) et R2 (10.0.0.2).',l:['R1(config)# interface s0/0/0','R1(config-if)# ip address 10.0.0.1 255.255.255.252','R1(config-if)# clock rate 128000','R1(config-if)# no shutdown','R2(config)# interface s0/0/0','R2(config-if)# ip address 10.0.0.2 255.255.255.0','R2(config-if)# no shutdown'],b:5,fix:'ip address 10.0.0.2 255.255.255.252',e:'Les deux bouts d’un lien doivent avoir le même masque (/30 = 255.255.255.252).'},
 {id:'e12',ctx:'HSRP : R1 a l’adresse réelle .252, R2 la .253, la passerelle virtuelle des PC est .254.',l:['R1(config)# interface g0/0.10','R1(config-subif)# ip address 172.18.10.252 255.255.255.0','R1(config-subif)# standby 1 ip 172.18.10.252','R1(config-subif)# standby 1 priority 150','R1(config-subif)# standby 1 preempt'],b:2,fix:'standby 1 ip 172.18.10.254',e:'L’adresse virtuelle est une adresse à part (.254), jamais l’adresse réelle d’un des routeurs.'},
 {id:'e13',ctx:'HSRP entre R1 et R2 sur le même LAN.',l:['R1(config-if)# standby 1 ip 192.168.1.254','R1(config-if)# standby 1 priority 150','R1(config-if)# standby 1 preempt','R2(config-if)# standby 2 ip 192.168.1.254'],b:3,fix:'standby 1 ip 192.168.1.254',e:'Les deux routeurs doivent être dans le même groupe HSRP. Avec 1 et 2, chacun se croit seul et actif.'},
 {id:'e14',ctx:'Administrer le switch depuis le VLAN 10 (192.168.10.0/24, passerelle 192.168.10.254).',l:['SW(config)# interface vlan 10','SW(config-if)# ip address 192.168.10.2 255.255.255.0','SW(config-if)# no shutdown','SW(config-if)# exit','SW(config)# ip default-gateway 192.168.1.254'],b:4,fix:'ip default-gateway 192.168.10.254',e:'La passerelle doit être dans le même réseau que l’adresse du switch.'},
 {id:'e15',ctx:'Autoriser l’accès Telnet avec le mot de passe cisco.',l:['R1(config)# line console 0','R1(config-line)# password cisco','R1(config-line)# login'],b:0,fix:'line vty 0 4',e:'Telnet et SSH passent par les lignes vty, pas par la console.'},
 {id:'e16',ctx:'EIGRP entre R1 et R2 (système autonome 1).',l:['R1(config)# router eigrp 1','R1(config-router)# network 10.0.0.0 0.0.0.3','R1(config-router)# no auto-summary','R2(config)# router eigrp 10','R2(config-router)# network 10.0.0.0 0.0.0.3','R2(config-router)# no auto-summary'],b:3,fix:'router eigrp 1',e:'En EIGRP, le numéro (AS) doit être le même des deux côtés, sinon pas de voisinage.'},
 {id:'e17',ctx:'Le trunk doit transporter les VLAN 10, 20 et 30.',l:['SW(config)# interface g0/1','SW(config-if)# switchport mode trunk','SW(config-if)# switchport trunk allowed vlan 10,20'],b:2,fix:'switchport trunk allowed vlan 10,20,30',e:'Le VLAN 30 n’est pas autorisé : ses PC ne joignent plus le routeur.'},
 {id:'e18',ctx:'PC du VLAN 20 (réseau 192.168.20.0/24, passerelle .254).',l:['Adresse IP : 192.168.20.5','Masque : 255.255.255.0','Passerelle : 192.168.10.254','DNS : 8.8.8.8'],b:2,fix:'Passerelle : 192.168.20.254',e:'La passerelle doit être dans le réseau du PC. Le PC joint son VLAN mais pas les autres.'},
 {id:'e19',ctx:'OSPF en une seule zone (area 0) entre R1 et R2.',l:['R1(config)# router ospf 1','R1(config-router)# network 10.0.0.0 0.0.0.3 area 0','R2(config)# router ospf 1','R2(config-router)# network 10.0.0.0 0.0.0.3 area 1'],b:3,fix:'network 10.0.0.0 0.0.0.3 area 0',e:'Les deux bouts du lien doivent être dans la même zone, sinon pas de voisinage. (Le numéro de processus, lui, peut différer.)'},
 {id:'e20',ctx:'Le LAN de R2 est 192.168.20.64/26. Route statique sur R1 (voisin 10.0.0.2).',l:['R1(config)# ip route 192.168.20.64 255.255.255.0 10.0.0.2'],b:0,fix:'ip route 192.168.20.64 255.255.255.192 10.0.0.2',e:'Le masque doit être celui du réseau visé : /26 = 255.255.255.192.'},
 {id:'e21',ctx:'Pool DHCP pour 192.168.40.0/24.',l:['R1(config)# ip dhcp pool LAN','R1(dhcp-config)# network 192.168.40.0 0.0.0.255','R1(dhcp-config)# default-router 192.168.40.254'],b:1,fix:'network 192.168.40.0 255.255.255.0',e:'Piège inverse : dans un pool DHCP, network prend le masque NORMAL, pas un wildcard.'},
 {id:'e22',ctx:'Sous-interface du VLAN 20 (192.168.20.0/24, passerelle .254).',l:['R1(config)# interface g0/0.20','R1(config-subif)# encapsulation dot1Q 20','R1(config-subif)# ip address 192.168.20.254 255.255.255.0','R1(config-subif)# no shutdown','R1(config-subif)# exit','R1(config)# interface g0/0','R1(config-if)# shutdown'],b:6,fix:'no shutdown',e:'Si l’interface physique est éteinte, toutes ses sous-interfaces le sont aussi.'}
];

function renderErr(el){
  if(!cur.e){cur.e={it:choose(ER,D.e),ans:null}}
  const c=cur.e,it=c.it,st=stat(D.e),done=c.ans!=null;
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Trouve l’erreur · une seule ligne est fausse</span>
   <div class="ecf-cons"><p>${esc(it.ctx)}</p></div>${NSVG(SCH[it.id])}
   <p class="ecf-msg" style="margin:0">Touche la ligne fausse.</p>
   <div class="dr-res">${it.l.map((x,k)=>`<button class="dr-l dr-pick ${done?(k===it.b?'ok':k===c.ans?'ko':''):''}" data-k="${k}" ${done?'disabled':''}>${esc(x)}</button>`).join('')}</div>
   ${done?`<div class="ecf-test"><strong>${c.ans===it.b?'✓ Trouvé.':'✗ Non, c’est la ligne marquée ✓.'}</strong> ${esc(it.e)}<br>Correction : <code>${esc(it.fix)}</code></div><div class="actions"><button class="btn primary" data-d="next">Suivante</button></div>`:''}
   <p class="ecf-msg">Trouvées : ${st.ok} sur ${st.n}. Les ratées reviennent un peu plus tard.</p></div>`;
  el.querySelectorAll('.dr-pick').forEach(b=>b.onclick=()=>{if(c.ans!=null)return;c.ans=+b.dataset.k;record(D.e,it.id,c.ans===it.b);renderErr(el)});
  const n=el.querySelector('[data-d="next"]');if(n)n.onclick=()=>{cur.e=null;renderErr(el);el.scrollIntoView({block:'start'})};
}

/* ---------- Calcul rapide (séries chronométrées de 10) ---------- */
const n2ip=n=>[24,16,8,0].map(s=>Math.floor(n/2**s)%256).join('.');
const ip2n=s=>s.split('.').reduce((a,o)=>a*256+(+o),0);
const cMask=c=>n2ip(2**32-2**(32-c));
const CT={net:'Adresse réseau',bc:'Broadcast',first:'Première adresse utilisable',last:'Dernière adresse utilisable',mask:'Masque à partir du /',cidr:'/ à partir du masque',wc:'Masque générique',hosts:'Nombre d’hôtes',need:'Masque pour N hôtes',same:'Même réseau ?'};
function randIp(){return pick([()=>`192.168.${R(0,255)}.${R(1,254)}`,()=>`172.${R(16,31)}.${R(0,255)}.${R(1,254)}`,()=>`10.${R(0,255)}.${R(0,255)}.${R(1,254)}`])()}
function blkTxt(ip,c){const o=Math.min(3,Math.floor(c/8)),m=+cMask(c).split('.')[o],b=256-m,v=+ip.split('.')[o],lo=v-v%b;
  return `/${c} = ${cMask(c)} : octet n°${o+1}, bloc de 256 − ${m} = ${b}. ${v} est dans le bloc ${lo}–${lo+b-1}.`}
function mkCalc(){const ty=pick(Object.keys(CT));
  if(['net','bc','first','last'].includes(ty)){const c=ty==='net'||ty==='bc'?R(19,30):R(20,30),ip=randIp(),sz=2**(32-c),net=ip2n(ip)-ip2n(ip)%sz;
    const v={net:net,bc:net+sz-1,first:net+1,last:net+sz-2}[ty];
    return{ty,q:`${CT[ty]} de ${ip}/${c} ?`,a:[n2ip(v)],show:n2ip(v),e:blkTxt(ip,c)+' '+({net:'Réseau = début du bloc.',bc:'Broadcast = fin du bloc.',first:'Première = réseau + 1.',last:'Dernière = broadcast − 1.'})[ty]}}
  if(ty==='mask'){const c=R(17,30);return{ty,q:`Masque décimal du /${c} ?`,a:[cMask(c)],show:cMask(c),e:`${c} bits à 1. Valeurs d’un octet : 128, 192, 224, 240, 248, 252, 254, 255.`}}
  if(ty==='cidr'){const c=R(17,30);return{ty,q:`${cMask(c)} = / combien ?`,a:[''+c],show:'/'+c,e:`On compte les bits à 1 : 255 = 8 bits, 128=1, 192=2, 224=3, 240=4, 248=5, 252=6, 254=7.`}}
  if(ty==='wc'){const c=R(20,30),m=cMask(c),w=m.split('.').map(x=>255-x).join('.');return{ty,q:`Masque générique (wildcard) de ${m} ?`,a:[w],show:w,e:'255 − chaque octet du masque.'}}
  if(ty==='hosts'){const c=R(20,30),h=2**(32-c)-2;return{ty,q:`Combien d’adresses utilisables dans un /${c} ?`,a:[''+h],show:''+h,e:`2^(32 − ${c}) − 2 = ${2**(32-c)} − 2 (on retire réseau et broadcast).`}}
  if(ty==='need'){const n=pick([2,5,10,14,20,25,30,40,50,60,62,70,100,120,126,150,200,250,300,500,1000]);let c=30;while(2**(32-c)-2<n)c--;
    return{ty,q:`Plus petit masque pour ${n} hôtes ? (en / ou en décimal)`,a:[''+c,cMask(c)],show:`/${c} (${cMask(c)})`,e:`/${c} donne ${2**(32-c)-2} hôtes${c<30?`, /${c+1} n’en donne que ${2**(31-c)-2}`:''}.`}}
  const c=R(25,29),sz=2**(32-c),base=ip2n(`192.168.${R(1,254)}.0`),i1=R(0,256/sz-1),same=Math.random()<.5,i2=same?i1:(i1+(Math.random()<.5?1:-1)+256/sz)%(256/sz);
  const a=n2ip(base+i1*sz+R(1,sz-2)),b=n2ip(base+i2*sz+R(1,sz-2));
  return{ty,q:`${a} et ${b} en /${c} : même réseau ?`,yn:true,a:[same?'oui':'non'],show:same?'Oui':'Non',e:blkTxt(a,c)+` Pour ${b} : `+blkTxt(b,c).split('. ').slice(1).join('. ')}}
const normA=s=>s.trim().toLowerCase().replace(/,/g,'.').replace(/^\//,'').replace(/\s+/g,'');
function renderCalc(el){
  D.c=D.c||{best:null,ty:{}};
  if(!cur.c)cur.c={i:0,ok:0,ms:0,q:mkCalc(),ans:null,t0:0,log:[]};
  const c=cur.c;
  if(c.i>=10){const bt=D.c.best;const weak=Object.entries(D.c.ty).filter(([,v])=>v.ko).sort((x,y)=>y[1].ko/(y[1].ok+y[1].ko)-x[1].ko/(x[1].ok+x[1].ko)).slice(0,3);
    el.innerHTML=`<div class="card"><span class="eyebrow">Calcul rapide · série terminée</span>
     <h2 style="margin:0;font-size:22px">${c.ok}/10 en ${fmtT(c.ms)}</h2>
     <p class="ecf-msg" style="margin:0">Soit ${Math.round(c.ms/10000)} s par question. Meilleur temps (à 8/10 ou plus) : ${bt?fmtT(bt):'pas encore'}${c.newBest?' · nouveau record':''}.</p>
     ${c.log.filter(x=>!x.ok).length?`<p class="ecf-lab">Tes erreurs de cette série</p><ul>${c.log.filter(x=>!x.ok).map(x=>`<li>${esc(x.q)}<br><span class="ecf-msg">Réponse : ${esc(x.show)} (tu as mis « ${esc(x.u)} »)</span></li>`).join('')}</ul>`:''}
     ${weak.length?`<p class="ecf-lab">Les types de calcul où tu te trompes le plus (toutes séries)</p><ul>${weak.map(([k,v])=>`<li>${CT[k]} : ${v.ko} erreur${v.ko>1?'s':''} sur ${v.ok+v.ko}</li>`).join('')}</ul>`:''}
     <div class="actions"><button class="btn primary" data-d="again">Nouvelle série</button></div></div>`;
    el.querySelector('[data-d="again"]').onclick=()=>{cur.c=null;renderCalc(el)};return}
  const q=c.q,done=c.ans!=null;
  el.innerHTML=`<div class="card">
   <span class="eyebrow">Calcul rapide · question ${c.i+1}/10 · ${CT[q.ty]}</span>
   <p class="dr-cmd" style="font-family:var(--f-ui)">${esc(q.q)}</p>
   ${q.yn?`<div class="actions">${['oui','non'].map(v=>`<button class="btn ${done&&q.a[0]===v?'primary':''}" data-yn="${v}" ${done?'disabled':''}>${v==='oui'?'Oui':'Non'}</button>`).join('')}</div>`
     :`<form id="drCf" class="actions" style="margin:0"><input id="drCi" class="dr-ta" style="min-height:0;width:auto;flex:1;min-width:180px" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="decimal" value="${done?esc(c.ans):''}" ${done?'disabled':''}><button class="btn primary" ${done?'disabled':''}>Valider</button></form>`}
   ${done?`<div class="ecf-test"><strong>${c.good?'✓ Exact.':'✗ Non : '+esc(q.show)+'.'}</strong> ${esc(q.e)}</div><div class="actions"><button class="btn primary" data-d="next">${c.i===9?'Voir le résultat':'Suivante'}</button></div>`:''}
   <p class="ecf-msg">${c.ok} bonne${c.ok>1?'s':''} réponse${c.ok>1?'s':''} · le chrono ne compte que le temps de réflexion, pas la lecture des explications.</p></div>`;
  const answer=u=>{if(c.ans!=null||!u.trim())return;c.ms+=Date.now()-c.t0;c.ans=u;c.good=q.a.some(a=>normA(a)===normA(u));if(c.good)c.ok++;try{window.TSSRRes&&TSSRRes(c.good,'calc:'+q.q)}catch(e){}
    const t=D.c.ty[q.ty]||(D.c.ty[q.ty]={ok:0,ko:0});c.good?t.ok++:t.ko++;c.log.push({q:q.q,show:q.show,u,ok:c.good});save();renderCalc(el);el.querySelector('[data-d="next"]').focus({preventScroll:true})};
  if(!done){c.t0=Date.now();const f=el.querySelector('#drCf');if(f){f.onsubmit=ev=>{ev.preventDefault();answer(el.querySelector('#drCi').value)};el.querySelector('#drCi').focus({preventScroll:true})}
    el.querySelectorAll('[data-yn]').forEach(b=>b.onclick=()=>answer(b.dataset.yn))}
  const n=el.querySelector('[data-d="next"]');if(n)n.onclick=()=>{c.i++;c.ans=null;c.q=mkCalc();
    if(c.i>=10&&c.ok>=8&&(!D.c.best||c.ms<D.c.best)){D.c.best=c.ms;c.newBest=true;save()}renderCalc(el)};
}
const fmtT=ms=>{const s=Math.round(ms/1000);return s>=60?`${Math.floor(s/60)} min ${String(s%60).padStart(2,'0')} s`:`${s} s`};

const css2=document.createElement('style');css2.textContent=`
#atelier .dr-cmd{margin:4px 0 0;font:600 19px/1.4 var(--f-mono);overflow-wrap:anywhere}
#atelier .dr-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#atelier .dr-grid .dr-opt{padding:9px 10px}#atelier .dr-grid code{font-size:13px;overflow-wrap:anywhere}
#atelier .dr-pick{text-align:left;font:14px/1.5 var(--f-mono);background:var(--surface);color:var(--fg);border:1px solid var(--line);cursor:pointer}
#atelier .dr-pick:disabled{cursor:default}
#atelier .dr-pick.ok{border:2px solid var(--fg);font-weight:600}#atelier .dr-pick.ko{border:2px dashed var(--fg)}`;
document.head.appendChild(css2);
D.m=D.m||{};D.e=D.e||{};


/* ---------- Schémas des exercices (16/12/2026, demande de Dimitri : « des schémas pour mieux voir ce qui est demandé ») ----------
   Dessin original en SVG (aucune image de logiciel de simulation). Le schéma montre le réseau décrit par la question, jamais la réponse.
   Spec : {n:[[id, colonne, ligne, type r|s|p|v|i, [lignes de texte]]], l:[[a, b, {a: texte côté a, b: texte côté b, m: texte au milieu, k: 'ser'|'trunk'}]]} */
const NSW=176,NSH=124;
function nsIcon(t,x,y){const s='stroke="currentColor" stroke-width="1.6" fill="var(--surface)"';
  if(t==='r')return`<circle cx="${x}" cy="${y}" r="17" ${s}/><path d="M${x-9} ${y-4}h18m-4-4 4 4-4 4M${x+9} ${y+5}h-18m4-4-4 4 4 4" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
  if(t==='s')return`<rect x="${x-22}" y="${y-12}" width="44" height="24" rx="4" ${s}/><path d="M${x-13} ${y-4}h22m-4-3 4 3-4 3M${x+13} ${y+5}h-22m4-3-4 3 4 3" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  if(t==='p')return`<rect x="${x-24}" y="${y-14}" width="22" height="16" rx="2" ${s}/><path d="M${x-17} ${y+6}h8" stroke="currentColor" stroke-width="1.6"/><rect x="${x+2}" y="${y-14}" width="22" height="16" rx="2" ${s}/><path d="M${x+9} ${y+6}h8" stroke="currentColor" stroke-width="1.6"/>`;
  if(t==='v')return`<rect x="${x-11}" y="${y-18}" width="22" height="36" rx="3" ${s}/><path d="M${x-6} ${y-10}h12M${x-6} ${y-4}h12M${x-6} ${y+2}h12" stroke="currentColor" stroke-width="1.3"/>`;
  return`<path d="M${x-22} ${y+10}a10 10 0 0 1 2-19a13 13 0 0 1 24-4a10 10 0 0 1 18 8a8 8 0 0 1-2 15z" ${s}/>`}
function nsText(x,y,s,b,anc){return`<text x="${Math.round(x)}" y="${Math.round(y)}" text-anchor="${anc||'middle'}"${b?' font-weight="700"':''}>${esc(s)}</text>`}
function NSVG(sp){if(!sp||!sp.n||!sp.n.length)return'';const CW=sp.w||NSW,RH=sp.h||NSH,P={},NL={};let C=0,Rw=0;sp.n.forEach(([id,c,r,t,ls])=>{P[id]=[c*CW+CW/2,r*RH+46];NL[id]=(ls||[]).length;C=Math.max(C,c+1);Rw=Math.max(Rw,r+1)});
  const W=C*CW,H=Rw*RH+6;let L='',T='';
  (sp.l||[]).forEach(([a,b,o])=>{o=o||{};const A=P[a],B=P[b];if(!A||!B)return;const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,nx=-uy,ny=ux;
    if(o.k==='ser'){const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,z=7;L+=`<path d="M${A[0]} ${A[1]}L${mx-ux*10} ${my-uy*10}L${mx-ux*3+nx*z} ${my-uy*3+ny*z}L${mx+ux*3-nx*z} ${my+uy*3-ny*z}L${mx+ux*10} ${my+uy*10}L${B[0]} ${B[1]}" fill="none" stroke="currentColor" stroke-width="2"/>`}
    else L+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="currentColor" stroke-width="${o.k==='trunk'?4.5:2}"/>`;
    /* étiquette d'extrémité : à côté du port, sans chevaucher l'icône ni le nom de l'appareil */
    const lab=(s,Q,id,vx,vy)=>{if(!s)return;
      if(Math.abs(vx)>.7)T+=nsText(Q[0]+vx*24,Q[1]-7+vy*24,s,0,vx>0?'start':'end');
      else if(Math.abs(vy)>.7)T+=nsText(Q[0]+7,vy>0?Q[1]+33+14*NL[id]+6:Q[1]-24,s,0,'start');
      else{const t=.32;T+=nsText(Q[0]+vx*d*t+6,Q[1]+vy*d*t,s,0,'start')}};
    lab(o.a,A,a,ux,uy);lab(o.b,B,b,-ux,-uy);
    if(o.m){const w=o.m.length*6.6+10,vt=Math.abs(uy)>.7,x=A[0]+dx/2-(vt?w/2+10:0),y=A[1]+dy/2+(vt?0:16);T+=`<rect x="${x-w/2}" y="${y-11}" width="${w}" height="15" rx="4" fill="var(--surface)" stroke="var(--line)"/>`+nsText(x,y,o.m)}});
  sp.n.forEach(([id,c,r,t,lines])=>{const[x,y]=P[id];L+=nsIcon(t,x,y);(lines||[]).forEach((s,i)=>{T+=nsText(x,y+33+i*14,s,i===0)})});
  const pw=Math.round(W*(sp.z||.86)),mob=W>380;
  return`<figure class="ns-fig${mob?' ns-m':''}"><figcaption>${sp.cap||'Schéma du réseau'}</figcaption><div class="ns-full"><svg class="ns" viewBox="0 0 ${W} ${H}" role="img" aria-label="Schéma du réseau" data-w="${W}" style="width:${pw}px;max-width:none;height:auto">${L}${T}</svg></div>${mob?nsMob(sp,P,W,H):''}
   <div class="ns-bar"><button type="button" class="btn ns-zoom" data-nszoom>🔍 Voir en grand</button></div><p class="ns-leg">${pw>330?'<span class="ns-sw">Fais glisser le schéma sur le côté pour tout voir. </span>':''}Trait simple = câble Ethernet · trait épais = trunk · zigzag = liaison série</p></figure>`}
/* Sur téléphone (16/12/2026, « je vois pas les étiquettes correctement ») : le grand schéma dépasse l'écran. On montre à la place
   1) une vue d'ensemble qui tient dans la largeur (icônes et noms seulement, en gros), 2) chaque liaison dessinée à part, avec ses ports et adresses lisibles. */
function nsLinkSvg(A,B,k){const dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,nx=-uy,ny=ux;
  if(k==='ser'){const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,z=7;return`<path d="M${A[0]} ${A[1]}L${mx-ux*10} ${my-uy*10}L${mx-ux*3+nx*z} ${my-uy*3+ny*z}L${mx+ux*3-nx*z} ${my+uy*3-ny*z}L${mx+ux*10} ${my+uy*10}L${B[0]} ${B[1]}" fill="none" stroke="currentColor" stroke-width="2"/>`}
  return`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="currentColor" stroke-width="${k==='trunk'?4.5:2}"/>`}
/* nom court pour la vue d'ensemble : « VLAN 20 PRODUCTION » → « VLAN 20 », « SRV-DNS 192.168.10.10 » → « SRV-DNS » */
function nsShort(s){s=String(s).replace(/[«»]/g,'').replace(/\(.*?\)/g,'').trim();if(s.length<=11)return s;let r='';for(const w of s.split(/\s+/)){if((r+' '+w).trim().length>11)break;r=(r+' '+w).trim()}return(r||s.slice(0,11)).replace(/[,;]$/,'')}
function nsMob(sp,P,W,H){const N={};sp.n.forEach(n=>N[n[0]]=n);
  const sc=Math.min(1,300/W),fs=Math.min(26,Math.round(12/sc));let ov='';
  (sp.l||[]).forEach(([a,b,o])=>{if(P[a]&&P[b])ov+=nsLinkSvg(P[a],P[b],(o||{}).k)});
  sp.n.forEach(([id,c,r,t,ls])=>{const[x,y]=P[id];const nm=nsShort((ls||[''])[0]),tw=nm.length*fs*.62,an=x-tw/2<4?'start':x+tw/2>W-4?'end':'middle',tx=an==='start'?4:an==='end'?W-4:x;
    ov+=`<g transform="translate(${x} ${y}) scale(${Math.min(1.8,1/sc/1.15)}) translate(${-x} ${-y})">${nsIcon(t,x,y)}</g>`+`<text x="${tx}" y="${y+Math.round(22/sc)+fs*.35}" text-anchor="${an}" font-weight="700" font-size="${fs}">${esc(nm)}</text>`});
  const one=([a,b,o],i)=>{o=o||{};const A=N[a],B=N[b];if(!A||!B)return'';const xa=90,xb=270,y=48;const nl=Math.max((A[4]||[]).length,(B[4]||[]).length);
    let s=nsLinkSvg([xa,y],[xb,y],o.k)+nsIcon(A[3],xa,y)+nsIcon(B[3],xb,y);
    if(o.a)s+=nsText(xa,y-26,o.a,0);if(o.b)s+=nsText(xb,y-26,o.b,0);if(o.m)s+=nsText(180,y+20,o.m,0);
    (A[4]||[]).forEach((t,j)=>{s+=nsText(xa,y+33+j*14+(o.m?8:0),t,j===0)});(B[4]||[]).forEach((t,j)=>{s+=nsText(xb,y+33+j*14+(o.m?8:0),t,j===0)});
    const h=y+33+nl*14+(o.m?8:0);return`<li><svg class="ns ns-one" viewBox="0 0 360 ${h}" role="img" aria-label="Liaison ${i+1}">${s}</svg></li>`};
  return`<div class="ns-mob"><svg class="ns ns-ov" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vue d’ensemble du réseau">${ov}</svg>
   <p class="ns-lt">Les liaisons, une par une (ports et adresses) :</p><ol class="ns-ls">${(sp.l||[]).map(one).join('')}</ol></div>`}
/* Schémas des labs et séances (16/12/2026, « ajoute aussi des schémas dans les labs ») : mêmes données que la topologie texte et le contexte, aucune adresse à calculer n'est donnée */
const LW={w:224,h:130};
const LSCH={
 s1:{n:[['r',1,0,'r',['R-VASSEUR']],['rs',2,0,'r',['R-SECOURS','(étape 8, HSRP)']],['sw',1,1,'s',['SW-VASSEUR']],['a',0,2,'p',['VLAN 10 Admin','PC-ADM1, PC-ADM2']],['b',1,2,'p',['VLAN 20 Prod','PC-PROD1, PC-PROD2']],['c',2,2,'p',['VLAN 30 Commercial','PC-COM1, PC-COM2']]],
  l:[['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['rs','sw',{a:'G0/0 et G0/1'}],['sw','a',{b:'Fa0/1, Fa0/2'}],['sw','b',{b:'Fa0/11, Fa0/12'}],['sw','c',{b:'Fa0/21, Fa0/22'}]]},
 s2:{n:[['ps',0,0,'p',['PC-S1, PC-S2','SRV-DNS']],['pe',2,0,'p',['PC-E1, PC-E2','SRV-E']],['ss',0,1,'s',['SW-SIEGE']],['fai',1,1,'r',['R-FAI (étape 13)','Lo0 = « Internet »']],['se',2,1,'s',['SW-ENTREPOT']],
   ['rs',0,2,'r',['R-SIEGE']],['re',2,2,'r',['R-ENTREPOT']],['ra',0,3,'r',['R-AGENCE']],['sa',1,3,'s',['SW-AGENCE']],['pa',2,3,'p',['PC-A1, PC-A2','SRV-A']]],
  l:[['ps','ss'],['pe','se'],['ss','rs',{b:'G0/0'}],['se','re',{b:'G0/0'}],['rs','re',{a:'S0/0/0',b:'S0/0/0',k:'ser'}],['rs','fai',{m:'G0/1 – G0/0'}],['rs','ra',{a:'S0/0/1',b:'S0/0/0',k:'ser'}],['ra','sa',{a:'G0/0'}],['sa','pa']]},
 l1:{n:[['r',1,0,'r',['R-LEMAIRE']],['a',0,1,'s',['SW-A']],['b',2,1,'s',['SW-B']],['pa',0,2,'p',['PC-A1, PC-A2','192.168.1.0/24 (accueil)']],['pb',2,2,'p',['PC-B1, PC-B2','192.168.2.0/24 (bureaux)']]],
  l:[['r','a',{a:'G0/0',b:'G0/1'}],['r','b',{a:'G0/1',b:'G0/1'}],['a','pa',{a:'Fa0/1, Fa0/2'}],['b','pb',{a:'Fa0/1, Fa0/2'}]]},
 l2:{n:[['r',1,0,'r',['R-PETIT']],['sw',1,1,'s',['SW-PETIT','VLAN 1 : 192.168.10.2']],['a',0,2,'p',['PC-CAISSE','192.168.10.1']],['b',2,2,'p',['PC-BUREAU','192.168.10.11']]],
  l:[['r','sw',{a:'G0/0',b:'G0/1'}],['sw','a',{a:'Fa0/1'}],['sw','b',{a:'Fa0/2'}]]},
 l3:{n:[['r',1,0,'r',['R-ROUSSEAU','G0/0.10 et G0/0.20']],['sw',1,1,'s',['SW-ROUSSEAU']],['a',0,2,'p',['VLAN 10 ATELIER','PC-AT1, PC-AT2','192.168.10.0/24']],['b',2,2,'p',['VLAN 20 BUREAU','PC-BU1, PC-BU2','192.168.20.0/24']]],
  l:[['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['sw','a',{a:'Fa0/1, Fa0/2'}],['sw','b',{a:'Fa0/11, Fa0/12'}]]},
 l4:{n:[['r',0,0,'r',['R-COLLEGE']],['s1',0,1,'s',['SW-RDC']],['s2',2,1,'s',['SW-ETAGE']],['p1',0,2,'p',['PC-PROF1 (VLAN 10) .10.1','PC-ELEVE1 (VLAN 20) .20.1']],['p2',2,2,'p',['PC-PROF2 (VLAN 10) .10.2','PC-ELEVE2 (VLAN 20) .20.2']]],
  l:[['r','s1',{a:'G0/0',b:'G0/2 (trunk)',k:'trunk'}],['s1','s2',{a:'G0/1',b:'G0/1',m:'trunk',k:'trunk'}],['s1','p1',{a:'Fa0/1, Fa0/2'}],['s2','p2',{a:'Fa0/1, Fa0/2'}]],cap:'Schéma du réseau · VLAN 10 PROFS 10.10.10.0/24 · VLAN 20 ELEVES 10.10.20.0/24'},
 l5:{n:[['rc',0,0,'r',['R-CENTRE']],['ra',1,0,'r',['R-ANNEXE']],['pc',0,1,'p',['PC-CENTRE','192.168.1.1']],['pa',1,1,'p',['PC-ANNEXE','192.168.2.1']]],
  l:[['rc','ra',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.0.0.0/30',k:'ser'}],['rc','pc',{a:'G0/0 .254'}],['ra','pa',{a:'G0/0 .254'}]]},
 l6:{n:[['re',0,0,'r',['R-ECOLE']],['rm',1,0,'r',['R-MAIRIE']],['rd',2,0,'r',['R-MEDIA']],['pe',0,1,'p',['PC-ECOLE','172.16.2.1']],['pm',1,1,'p',['PC-MAIRIE','172.16.1.1']],['pd',2,1,'p',['PC-MEDIA','172.16.3.1']]],
  l:[['re','rm',{a:'S0/0/0 .2',b:'S0/0/0 (DCE) .1',m:'10.1.1.0/30',k:'ser'}],['rm','rd',{a:'S0/0/1 (DCE) .5',b:'S0/0/0 .6',m:'10.1.1.4/30',k:'ser'}],['re','pe',{a:'G0/0 .254'}],['rm','pm',{a:'G0/0 .254'}],['rd','pd',{a:'G0/0 .254'}]]},
 l7:{n:[['r',1,0,'r',['R-CLINIQUE','G0/0.10 et G0/0.20']],['sw',1,1,'s',['SW-CLINIQUE']],['a',0,2,'p',['VLAN 10 SOIGNANTS','PC-S1, PC-S2 (DHCP)']],['sa',0,1,'v',['SRV-DNS 192.168.10.10','serveur DHCP · Fa0/3']],['b',2,2,'p',['VLAN 20 ACCUEIL','PC-A1, PC-A2 (DHCP)']],['sb',2,1,'v',['SRV-ACC 192.168.20.10','serveur DHCP · Fa0/13']]],
  l:[['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['sw','a',{a:'Fa0/1, Fa0/2'}],['sw','b',{a:'Fa0/11, Fa0/12'}],['sw','sa'],['sw','sb']]},
 l8:{n:[['p',0,0,'p',['PC1 .1, PC2 .2','SRV-WEB .10 (public .3)']],['sw',0,1,'s',['SW-HORIZON','192.168.50.0/24']],['r',1,1,'r',['R-HORIZON']],['f',2,1,'r',['R-FAI']],['i',2,0,'i',['« Internet »','Lo0 198.51.100.1']]],
  l:[['p','sw'],['sw','r',{b:'G0/0 .254'}],['r','f',{a:'G0/1 .1',b:'G0/0 .6',m:'203.0.113.0/29'}],['f','i']]},
 l9:{n:[['a',0,0,'r',['R-PRINCIPAL','.252']],['b',2,0,'r',['R-SECOURS','.253']],['sw',1,1,'s',['SW-ARNAUD']],['p',1,2,'p',['PC1 .1, PC2 .2','passerelle virtuelle .254']]],
  l:[['a','sw',{a:'G0/0',b:'Fa0/23'}],['b','sw',{a:'G0/0',b:'Fa0/24'}],['sw','p',{a:'Fa0/1, Fa0/2'}]],cap:'Schéma du réseau · 192.168.30.0/24 · HSRP groupe 1'},
 l10:{n:[['r',0,0,'r',['R-LEROY','G0/0.10 / G0/0.20']],['d',2,0,'r',['R-DEPOT']],['pd',2,1,'p',['PC-DEPOT','192.168.30.1']],['sw',0,1,'s',['SW-LEROY']],['a',0,2,'p',['VLAN 10 BUREAU','PC-BU1 .10.1, PC-BU2 .10.2']],['b',1,2,'p',['VLAN 20 QUAI','PC-QU1 .20.1, PC-QU2 .20.2']]],
  l:[['r','d',{a:'G0/1 .1',b:'G0/1 .2',m:'10.0.0.0/30'}],['d','pd',{a:'G0/0 .254'}],['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['sw','a',{a:'Fa0/1, Fa0/2'}],['sw','b',{b:'Fa0/11, Fa0/12'}]]},
 l11:{n:[['ps',0,0,'p',['PC-SIEGE','(100 postes)']],['ss',0,1,'s',['SW']],['rs',1,1,'r',['R-SIEGE']],['rd',2,1,'r',['R-DEPOT']],['sd',3,1,'s',['SW']],['pd',3,0,'p',['PC-DEPOT','(50 postes)']]],
  l:[['ps','ss'],['ss','rs',{b:'G0/0'}],['rs','rd',{a:'S0/0/0 (DCE)',b:'S0/0/0',m:'liaison /30',k:'ser'}],['rd','sd',{a:'G0/0'}],['sd','pd']],cap:'Schéma du réseau · bloc 10.50.0.0/24 à découper (à toi de calculer)'},
 l12:{n:[['i',0,0,'i',['« Internet »','Lo0 209.165.200.225/27']],['rd',1,0,'r',['R-DIRECTION']],['pd',1,1,'p',['PC-DIR','192.168.1.1']],['rs',0,1,'r',['R-SILO']],['rm',2,1,'r',['R-MAGASIN']],['ps',0,2,'p',['PC-SILO','192.168.2.1']],['pm',2,2,'p',['PC-MAG','192.168.3.1']]],
  l:[['rd','i'],['rd','pd',{a:'G0/0 .254'}],['rd','rs',{a:'S0/0/0 (DCE)',b:'S0/0/0',m:'10.1.1.0/30',k:'ser'}],['rd','rm',{a:'S0/0/1 (DCE)',b:'S0/0/0',m:'10.1.1.4/30',k:'ser'}],['rs','ps',{a:'G0/0 .254'}],['rm','pm',{a:'G0/0 .254'}]],cap:'Schéma du réseau · EIGRP AS 10'},
 l13:{n:[['ps',0,0,'p',['PC-SIEGE1, PC-SIEGE2','SRV-DNS .5']],['ss',0,1,'s',['SW']],['rs',1,1,'r',['R-SIEGE','(serveur DHCP)']],['rc',2,1,'r',['R-CAVE','(agent de relais)']],['sc',3,1,'s',['SW']],['pc',3,0,'p',['PC-CAVE1, PC-CAVE2','(DHCP)']]],
  l:[['ps','ss'],['ss','rs',{b:'G0/0 .254'}],['rs','rc',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.0.0.0/30',k:'ser'}],['rc','sc',{a:'G0/0 .254'}],['sc','pc']],cap:'Schéma du réseau · hors cours · siège 192.168.10.0/24 · cave 192.168.20.0/24'},
 l14:{n:[['sv',0,0,'v',['SRV-INTERNET','198.51.100.20']],['f',1,0,'r',['R-FAI']],['r',1,1,'r',['R-KERLANN','G0/0.10 et G0/0.20']],['sw',1,2,'s',['SW-KERLANN']],['a',0,3,'p',['VLAN 10 BUREAUX','PC-BUR1, PC-BUR2','+ SRV-BUR .5 (Fa0/3)']],['b',2,3,'p',['VLAN 20 PRODUCTION','PC-PROD1, PC-PROD2','+ SRV-PROD .5 (Fa0/13)']]],
  l:[['f','sv',{a:'G0/0'}],['f','r',{a:'G0/1 203.0.113.9',b:'G0/1 203.0.113.10'}],['r','sw',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['sw','a',{a:'Fa0/1, Fa0/2'}],['sw','b',{a:'Fa0/11, Fa0/12'}]]},
 l15:{n:[['rn',0,0,'r',['R-NORD']],['rc',1,0,'r',['R-CENTRE']],['rs',2,0,'r',['R-SUD']],['pn',0,1,'p',['PC-NORD','192.168.11.1']],['pc',1,1,'p',['PC-CENTRE','192.168.12.1']],['ps',2,1,'p',['PC-SUD','192.168.13.1']]],
  l:[['rn','rc',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.11.0.0/30',k:'ser'}],['rc','rs',{a:'S0/0/1 (DCE) .5',b:'S0/0/0 .6',m:'10.11.0.4/30',k:'ser'}],['rn','pn',{a:'G0/0 .254'}],['rc','pc',{a:'G0/0 .254'}],['rs','ps',{a:'G0/0 .254'}]],cap:'Schéma du réseau · RIP v2'},
 l16:{n:[['ro',0,0,'r',['R-OUEST']],['rm',1,0,'r',['R-MILIEU']],['re',2,0,'r',['R-EST']],['po',0,1,'p',['PC-OUEST','192.168.31.1']],['pm',1,1,'p',['PC-MILIEU','192.168.32.1']],['pe',2,1,'p',['PC-EST','192.168.33.1']]],
  l:[['ro','rm',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.30.0.0/30',k:'ser'}],['rm','re',{a:'S0/0/1 (DCE) .5',b:'S0/0/0 .6',m:'10.30.0.4/30',k:'ser'}],['ro','po',{a:'G0/0 .254'}],['rm','pm',{a:'G0/0 .254'}],['re','pe',{a:'G0/0 .254'}]],cap:'Schéma du réseau · routes statiques'},
 l17:{n:[['rh',0,0,'r',['R-HOTEL','G0/0.10 / G0/0.20']],['rs',2,0,'r',['R-SPA']],['sh',0,1,'s',['SW-HOTEL']],['ss',2,1,'s',['SW-SPA']],['a',0,2,'p',['VLAN 10 ACCUEIL','PC-AC1, PC-AC2','+ SRV-AC (Fa0/3)']],['b',1,2,'p',['VLAN 20 PERSONNEL','PC-PE1, PC-PE2','+ SRV-PERS (Fa0/13)']],['c',2,2,'p',['PC-SPA1, PC-SPA2','+ SRV-SPA','192.168.30.0/24']]],
  l:[['rh','rs',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.40.0.0/30',k:'ser'}],['rh','sh',{a:'G0/0',b:'G0/1 (trunk)',k:'trunk'}],['rs','ss',{a:'G0/0 .254'}],['sh','a',{a:'Fa0/1, Fa0/2'}],['sh','b',{b:'Fa0/11, Fa0/12'}],['ss','c']],cap:'Schéma du réseau · OSPF · tous les PC en DHCP'},
 l18:{n:[['p',0,0,'p',['PC-S1 .1','SRV-WEB .10 (public .10)']],['sw',0,1,'s',['SW-SIEGE','192.168.60.0/24']],['rs',1,1,'r',['R-SIEGE']],['f',2,1,'r',['R-FAI']],['i',2,0,'i',['« Internet »','Lo0 198.51.100.1']],['rb',1,2,'r',['R-BOUTIQUE']],['pb',0,2,'p',['PC-B1 .1','192.168.70.0/24']]],
  l:[['p','sw'],['sw','rs',{b:'G0/0 .254'}],['rs','f',{a:'G0/1 .9',b:'G0/0 .14',m:'203.0.113.8/29'}],['f','i'],['rs','rb',{a:'S0/0/0 (DCE) .1',b:'S0/0/0 .2',m:'10.50.0.0/30',k:'ser'}],['rb','pb',{a:'G0/0 .254'}]],cap:'Schéma du réseau · RIP v2 · NAT/PAT'}
};
Object.values(LSCH).forEach(s=>{s.w=s.w||LW.w;s.h=s.h||LW.h;s.z=1});
/* Schémas des QCM qui décrivent un réseau (16/12/2026, « ajoute aussi des schémas dans les QCM sur les routeurs ») : clé = début exact de la question. Le schéma ne donne jamais la bonne réponse. */
const QS_STAT={n:[['p1',0,0,'p',['PC1','192.168.1.0/24']],['r1',1,0,'r',['R1']],['r2',2,0,'r',['R2']],['p2',3,0,'p',['PC2','192.168.2.0/24']]],l:[['p1','r1'],['r1','r2'],['r2','p2']]};
/* TP Cisco 2.4.3.4 (HSRP et GLBP) : seuls les éléments cités dans les questions (PC-A, S1, R1 192.168.1.1, R3, G0/1, adresse virtuelle) */
const QS_HSRP={n:[['pc',0,0,'p',['PC-A']],['s1',1,0,'s',['S1']],['r1',2,0,'r',['R1','192.168.1.1']],['s3',1,1,'s',['S3']],['r3',2,1,'r',['R3']],['i',3,0,'i',['Internet']]],
  l:[['pc','s1'],['s1','r1',{b:'G0/1'}],['s1','s3'],['s3','r3',{b:'G0/1'}],['r1','i'],['r3','i']],cap:'Schéma simplifié du TP · LAN 192.168.1.0/24 · passerelle virtuelle 192.168.1.254'};
const QS_EIG={n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['Voisin','10.1.1.2']]],l:[['r1','r2',{a:'Serial0/0/0',m:'liaison série',k:'ser'}]],w:220};
const QSCH=[
 ['Exemple du cours : PC1 (192.168.1.0/24) derrière R1',QS_STAT],['Pourquoi R1 connaît-il déjà 192.168.1.0/24',QS_STAT],
 ['Dans le TP, avant HSRP, PC-A',QS_HSRP],['Que fait la commande standby 1 ip 192.168.1.254',QS_HSRP],['Dans le TP, pourquoi R1 devient-il',QS_HSRP],['À quoi sert standby 1 preempt',QS_HSRP],['Avec GLBP en round-robin',QS_HSRP],
 ['Deux routeurs EIGRP reliés directement',{n:[['r1',0,0,'r',['R1','EIGRP']],['r2',1,0,'r',['R2','EIGRP']]],l:[['r1','r2',{m:'reliés directement'}]]}],
 ['Que signifie la ligne « D*EX',{n:[['r1',0,0,'r',['Ce routeur']],['r2',1,0,'r',['Voisin EIGRP','10.1.1.2']],['i',2,0,'i',['Internet']]],l:[['r1','r2'],['r2','i']]}],
 ['Que signifie le message « %DUAL-5-NBRCHANGE',QS_EIG],
 ['Exemple Cisco : le PC 10.1.1.1',{n:[['pc',0,0,'p',['PC','10.1.1.1']],['r',1,0,'r',['Routeur NAT']],['i',2,0,'i',['Internet']],['sv',3,0,'v',['Serveur','170.1.1.1']]],l:[['pc','r',{m:'inside'}],['r','i',{m:'outside'}],['i','sv']]}],
  ['Deux PC sont branchés sur le même switch, l\'un dans le VLAN 10',{n:[['a',0,0,'p',['PC','VLAN 10']],['sw',1,0,'s',['Switch']],['b',2,0,'p',['PC','VLAN 20']]],l:[['a','sw'],['sw','b']]}],
 ['Quelle différence entre un port d\'accès et un port de liaison',{n:[['a',0,1,'p',['PC VLAN 10']],['s1',0,0,'s',['Switch 1']],['s2',1,0,'s',['Switch 2']],['b',1,1,'p',['PC VLAN 10']]],l:[['a','s1',{b:'port d’accès'}],['s1','s2',{m:'trunk',k:'trunk'}],['s2','b',{a:'port d’accès'}]],w:200}]
];
window.ECF_QSCH=q=>{if(!q)return'';const f=QSCH.find(([k])=>q.startsWith(k));return f?NSVG(f[1]):''};
/* Plein écran d'un schéma (16/12/2026, « je dois mieux voir les schémas ») : copie du SVG dans un calque, boutons − / +, défilement dans les deux sens. */
window.NS_ZOOM=svg=>{if(!svg)return;let o=document.getElementById('nsZoom');
  if(!o){o=document.createElement('div');o.id='nsZoom';o.className='ns-zl';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Schéma en grand');
    o.innerHTML='<div class="ns-zh"><b>Schéma du réseau</b><span><button type="button" class="btn" data-z="-" aria-label="Réduire">−</button><button type="button" class="btn" data-z="+" aria-label="Agrandir">+</button><button type="button" class="btn primary" data-z="x">Fermer ✕</button></span></div><div class="ns-zb"></div><p class="ns-zt">Fais glisser pour te déplacer. Tourne ton téléphone pour voir plus large.</p>';
    document.body.appendChild(o);
    o.addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;const z=b.dataset.z;if(z==='x'){o.hidden=true;document.body.classList.remove('ns-open');return}
      o._k=Math.max(.5,Math.min(3,(o._k||1)+(z==='+'?.25:-.25)));o.querySelector('svg').style.width=Math.round(o._w*o._k)+'px'});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!o.hidden){o.hidden=true;document.body.classList.remove('ns-open')}})}
  const c=svg.cloneNode(true),W=+svg.dataset.w||svg.viewBox.baseVal.width;o._w=W;o._k=Math.max(1,Math.min(1.6,(innerWidth-24)/W));
  c.style.width=Math.round(W*o._k)+'px';c.style.maxWidth='none';const b=o.querySelector('.ns-zb');b.innerHTML='';b.appendChild(c);
  const fg=svg.closest('figure'),cap=fg&&fg.querySelector('figcaption');o.querySelector('.ns-zh b').textContent=cap?cap.textContent:'Schéma du réseau';
  o.hidden=false;document.body.classList.add('ns-open');b.scrollLeft=0;b.scrollTop=0;o.querySelector('[data-z="x"]').focus({preventScroll:true})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-nszoom]');if(!b)return;const f=b.closest('figure');NS_ZOOM(f&&f.querySelector('svg.ns'))});
window.ECF_LABSCH=id=>LSCH[id]?NSVG(LSCH[id]):'';
const SCH={
 iib1:{n:[['la',0,0,'p',['PC du LAN','G0/0']],['r1',1,0,'r',['R1']],['vo',2,0,'r',['Routeur voisin']],['lb',1,1,'p',['PC du LAN','branché sur G0/1']]],
  l:[['la','r1',{b:'G0/0 .10.254'}],['r1','vo',{a:'S0/0/0 10.0.0.1',k:'ser'}],['r1','lb',{a:'G0/1 .20.254'}]]},
 iib2:{n:[['l',0,0,'p',['PC du LAN']],['r2',1,0,'r',['R2']],['r3',2,0,'r',['R3']]],l:[['l','r2',{b:'G0/0 172.16.1.254'}],['r2','r3',{a:'S0/0/0 10.0.0.5',k:'ser',m:'liaison série'}]]},
 vlan1:{n:[['a',0,0,'p',['VLAN 10 ADMIN','Fa0/1, Fa0/2']],['sw',1,0,'s',['SW1']],['p',2,0,'p',['VLAN 20 PRODUCTION','Fa0/6']],['x',1,1,'p',['Le PC de Fa0/5','doit être dans PRODUCTION']]],
  l:[['a','sw'],['sw','p'],['sw','x',{b:'Fa0/5'}]]},
 vlan2:{n:[['r',1,0,'r',['Routeur']],['sw',1,1,'s',['SW1']],['a',0,1,'p',['VLAN 10 ADMIN','Fa0/1, Fa0/2']],['p',2,1,'p',['VLAN 20 PRODUCTION','Fa0/11, Fa0/12']],['c',1,2,'p',['VLAN 30 COMMERCIAL','Fa0/21, Fa0/22']]],
  l:[['sw','r',{a:'G0/1'}],['a','sw'],['sw','p'],['sw','c']]},
 rt1:{n:[['l2',0,0,'p',['LAN de R2','192.168.20.0/24']],['r2',1,0,'r',['R2']],['vo',2,0,'r',['Voisin']],['l3',3,0,'p',['LAN','192.168.30.0/24']]],
  l:[['l2','r2',{b:'G0/0 .254'}],['r2','vo',{a:'S0/0/0 .2',b:'.1',m:'10.0.0.0/30',k:'ser'}],['vo','l3']]},
 rt2:{n:[['l2',0,0,'p',['LAN de R2','192.168.20.0/24']],['r2',1,0,'r',['R2']],['vo',2,0,'r',['Voisin']],['in',3,0,'i',['Internet','(8.8.8.8)']]],
  l:[['l2','r2',{b:'G0/0 .254'}],['r2','vo',{a:'S0/0/0 .2',b:'.1',m:'10.0.0.0/30',k:'ser'}],['vo','in']]},
 rt3:{n:[['l1',0,0,'p',['LAN de R1','192.168.10.0/24']],['r1',1,0,'r',['R1']],['r2',2,0,'r',['R2']],['r3',3,0,'r',['R3']],['l2',2,1,'p',['LAN de R2','192.168.20.0/24']],['l3',3,1,'p',['LAN de R3','192.168.30.0/24']]],
  l:[['l1','r1',{b:'G0/0 .254'}],['r1','r2',{a:'S0/0/0 .1',b:'.2',m:'10.0.0.0/30',k:'ser'}],['r2','r3'],['r2','l2'],['r3','l3']]},
 rt4:{n:[['r1',0,0,'r',['R1']],['vo',1,0,'r',['Voisin']],['au',2,0,'r',['Autre routeur']],['in',3,0,'i',['Internet']]],
  l:[['r1','vo',{a:'S0/0/0 .1',b:'.2',m:'10.1.1.0/30',k:'ser'}],['vo','au',{m:'10.2.2.0/30'}],['au','in']]},
 eig1:{n:[['r1',1,0,'r',['R1','router eigrp 1']],['r2',2,0,'r',['R2']],['r3',0,0,'r',['R3','router eigrp 10']]],
  l:[['r1','r2',{a:'Se0/0/0',b:'10.1.1.2',k:'ser'}],['r3','r1']]},
 hs1:{n:[['r1',0,0,'r',['R1','priorité 150']],['r3',2,0,'r',['R3','192.168.1.3']],['sw',1,1,'s',['Switch']],['pc',1,2,'p',['PC du LAN','192.168.1.0/24']]],
  l:[['r1','sw',{a:'Gi0/1'}],['r3','sw'],['sw','pc',{m:'virtuelle 192.168.1.254'}]]},
 hs2:{n:[['r1',0,0,'r',['R1','192.168.1.1']],['r3',2,0,'r',['R3']],['sw',1,1,'s',['Switch']],['pc',1,2,'p',['PC du LAN','192.168.1.0/24']]],
  l:[['r1','sw'],['r3','sw',{a:'Gi0/1'}],['sw','pc',{m:'virtuelle 192.168.1.254'}]]},
 nat1:{n:[['pc',0,0,'p',['PC 192.168.1.10','PC 192.168.1.11']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']],['sv',3,0,'v',['198.51.100.1']]],
  l:[['pc','r1'],['r1','in',{a:'203.0.113.1'}],['in','sv']]},
 nat2:{n:[['pc',0,0,'p',['LAN','192.168.1.0/24']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']]],
  l:[['pc','r1',{b:'G0/0 .254'}],['r1','in',{a:'G0/1 203.0.113.1/30'}]]},
 pc1:{n:[['pc',0,0,'p',['PC-A1','en DHCP']],['sw',1,0,'s',['Switch']],['sv',2,0,'v',['Serveur DHCP','du réseau']]],l:[['pc','sw'],['sw','sv']]},
 pc2:{n:[['pc',0,0,'p',['PC-B2','192.168.5.23/24']],['sw',1,0,'s',['Switch']],['r',2,0,'r',['Routeur','192.168.5.254']],['o',3,0,'i',['Autres réseaux']]],l:[['pc','sw'],['sw','r'],['r','o']]},
 e1:{n:[['sw',0,0,'s',['SW']],['pc',1,0,'p',['PC du Commercial','VLAN 30']]],l:[['sw','pc',{a:'Fa0/5'}]]},
 e2:{n:[['r1',0,0,'r',['R1','G0/0.10 = 192.168.10.254/24']],['sw',1,0,'s',['Switch']],['pc',2,0,'p',['PC du VLAN 10','192.168.10.0/24']]],l:[['r1','sw',{a:'G0/0',k:'trunk'}],['sw','pc']]},
 e3:{n:[['r1',1,0,'r',['R1 (router-on-a-stick)']],['sw',1,1,'s',['SW']],['a',0,2,'p',['VLAN 10']],['b',1,2,'p',['VLAN 20']],['c',2,2,'p',['VLAN 30']]],l:[['sw','r1',{a:'Fa0/24'}],['sw','a'],['sw','b'],['sw','c']]},
 e4:{n:[['pc',0,0,'p',['LAN','192.168.1.0/24']],['r1',1,0,'r',['R1','OSPF zone 0']],['r2',2,0,'r',['Voisin OSPF']]],l:[['pc','r1'],['r1','r2',{m:'10.0.0.0/30'}]]},
 e5:{n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['R2']],['l2',2,0,'p',['LAN de R2','192.168.20.0/24']]],l:[['r1','r2',{a:'S0/0/0 .1',b:'S0/0/0 .2',m:'10.0.0.0/30',k:'ser'}],['r2','l2']]},
 e8:{n:[['pc',0,0,'p',['LAN','192.168.40.0/24']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']]],l:[['pc','r1',{b:'G0/0'}],['r1','in',{a:'G0/1'}]]},
 e9:{n:[['pc',0,0,'p',['LAN','192.168.40.0/24']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']]],l:[['pc','r1',{b:'G0/0'}],['r1','in',{a:'G0/1'}]]},
 e10:{n:[['pc',0,0,'p',['LAN','192.168.40.0/24']],['r1',1,0,'r',['R1']],['in',2,0,'i',['Internet']]],l:[['pc','r1',{b:'G0/0'}],['r1','in',{a:'G0/1'}]]},
 e11:{n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['R2']]],l:[['r1','r2',{a:'S0/0/0 10.0.0.1',b:'S0/0/0 10.0.0.2',m:'liaison /30',k:'ser'}]],w:230},
 e12:{n:[['r1',0,0,'r',['R1','172.18.10.252']],['r2',2,0,'r',['R2','172.18.10.253']],['sw',1,1,'s',['Switch']],['pc',1,2,'p',['PC du VLAN 10','passerelle 172.18.10.254']]],l:[['r1','sw',{a:'G0/0.10'}],['r2','sw'],['sw','pc']]},
 e13:{n:[['r1',0,0,'r',['R1']],['r2',2,0,'r',['R2']],['sw',1,1,'s',['Switch']],['pc',1,2,'p',['PC du LAN','passerelle 192.168.1.254']]],l:[['r1','sw'],['r2','sw'],['sw','pc']]},
 e14:{n:[['pc',0,0,'p',['PC d’administration','VLAN 10']],['sw',1,0,'s',['SW','interface vlan 10']],['r',2,0,'r',['Routeur','192.168.10.254']]],l:[['pc','sw'],['sw','r',{m:'192.168.10.0/24'}]]},
 e15:{n:[['pc',0,0,'p',['PC d’administration']],['r1',1,0,'r',['R1']]],l:[['pc','r1',{m:'Telnet par le réseau'}]]},
 e16:{n:[['r1',0,0,'r',['R1','EIGRP AS 1']],['r2',1,0,'r',['R2','EIGRP AS 1']]],l:[['r1','r2',{m:'10.0.0.0/30'}]]},
 e17:{n:[['r',1,0,'r',['Routeur']],['sw',1,1,'s',['SW']],['a',0,2,'p',['VLAN 10']],['b',1,2,'p',['VLAN 20']],['c',2,2,'p',['VLAN 30']]],l:[['sw','r',{a:'G0/1',k:'trunk'}],['sw','a'],['sw','b'],['sw','c']]},
 e18:{n:[['pc',0,0,'p',['PC du VLAN 20','192.168.20.5/24']],['sw',1,0,'s',['Switch']],['r',2,0,'r',['Routeur','VLAN 10 : .10.254','VLAN 20 : .20.254']]],l:[['pc','sw'],['sw','r',{k:'trunk'}]]},
 e19:{n:[['r1',0,0,'r',['R1','OSPF zone 0']],['r2',1,0,'r',['R2','OSPF zone 0']]],l:[['r1','r2',{m:'10.0.0.0/30'}]]},
 e20:{n:[['r1',0,0,'r',['R1']],['r2',1,0,'r',['R2']],['l2',2,0,'p',['LAN de R2','192.168.20.64/26']]],l:[['r1','r2',{b:'10.0.0.2'}],['r2','l2']]},
 e22:{n:[['r1',0,0,'r',['R1','G0/0.20 = 192.168.20.254/24']],['sw',1,0,'s',['Switch']],['pc',2,0,'p',['PC du VLAN 20','192.168.20.0/24']]],l:[['r1','sw',{a:'G0/0',k:'trunk'}],['sw','pc']]}
};
/* Blocs de config : schéma construit à partir de la consigne (réseaux en <code>) et des commandes attendues */
const nsIfN=s=>s.replace(/^g(?=\d)/,'G').replace(/^fa/,'Fa').replace(/^s(?=\d)/,'S').replace(/^vlan/,'VLAN ');
function nsMask(m){return m.split('.').reduce((a,o)=>a+((+o).toString(2).match(/1/g)||[]).length,0)}
function nsNet(ip,m){const a=ip.split('.').map(Number),b=m.split('.').map(Number);return a.map((x,i)=>x&b[i]).join('.')}
function blocSch(ex,tpl){const id=tpl.id;if(['rbase','vty'].includes(id))return'';
  const I={},R=[];let gw=null;const NET=[...(ex.need||'').matchAll(/<code>(\d+\.\d+\.\d+\.\d+)\/(\d+)<\/code>/g)].map(m=>[m[1],+m[2]]);
  ex.exp.forEach(e=>{const[k,v]=e.ctx.split(':'),c=String(e.cmd).replace(/=/g,'');let m;
    if(k==='if'){const o=I[v]||(I[v]={});if(m=c.match(/^ip address (\S+) (\S+)/)){o.ip=m[1];o.m=m[2]}if(/^clock rate/.test(c))o.dce=1;if(m=c.match(/^encapsulation dot1q (\d+)/i))o.v=m[1];
      if(m=c.match(/^ip nat (inside|outside)/))o.nat=m[1];if(m=c.match(/^standby \d+ ip (\S+)/))o.vip=m[1];if(m=c.match(/^switchport access vlan (\d+)/))o.acc=m[1];if(/^switchport mode trunk/.test(c))o.tr=1}
    if(k==='global'){if(m=c.match(/^ip route (\S+) (\S+) (\S+)/))R.push(m.slice(1));if(m=c.match(/^ip default-gateway (\S+)/))gw=m[1]}});
  const isSw=/^SW/i.test(ex.host),me=ex.host,n=[],l=[],slots=[[0,0],[2,0],[1,1],[2,1],[0,1]];let si=0;const slot=()=>slots[si++]||[3,si];
  n.push(['me',1,0,isSw?'s':'r',[me]]);
  if(isSw){Object.entries(I).forEach(([p,o],i)=>{const[c,r]=slot();if(p.startsWith('vlan')){n[0][4].push('VLAN 1 : '+o.ip+'/'+nsMask(o.m));return}
      if(o.tr){n.push(['x'+i,c,r,'r',['Routeur']]);l.push(['me','x'+i,{a:nsIfN(p),k:'trunk'}])}else{n.push(['x'+i,c,r,'p',['PC',o.acc?'VLAN '+o.acc:'']]);l.push(['me','x'+i,{a:nsIfN(p)}])}});
    if(gw){const[c,r]=slot();n.push(['gw',c,r,'r',['Routeur',gw]]);l.push(['me','gw'])}}
  else{const subs=Object.entries(I).filter(([p])=>p.includes('.'));
    if(subs.length){const ph=subs[0][0].split('.')[0];n.push(['sw',2,0,'s',['Switch']]);l.push(['me','sw',{a:nsIfN(ph),k:'trunk'}]);
      subs.forEach(([p,o],i)=>{n.push(['v'+i,1+i*2,1,'p',['VLAN '+o.v,o.ip?nsNet(o.ip,o.m)+'/'+nsMask(o.m):'']]);l.push(['sw','v'+i])})}
    Object.entries(I).filter(([p,o])=>!p.includes('.')&&!(subs.length&&p===subs[0][0].split('.')[0])).forEach(([p,o],i)=>{const[c,r]=slot(),idn='i'+i,cidr=o.m?nsMask(o.m):null;
      if(o.nat==='outside'){n.push([idn,c,r,'i',['Internet']]);l.push(['me',idn,{a:nsIfN(p),k:p.startsWith('s')?'ser':''}]);return}
      if(p.startsWith('s')||cidr===30){n.push([idn,c,r,'r',['Voisin']]);l.push(['me',idn,{a:nsIfN(p)+(o.ip?' '+o.ip:''),m:o.ip?nsNet(o.ip,o.m)+'/'+cidr:'',k:p.startsWith('s')?'ser':''}]);return}
      if(o.vip){n.push([idn,c,r,'p',['PC du LAN','passerelle '+o.vip]]);l.push(['me',idn,{a:nsIfN(p)+' '+o.ip}]);const[c2,r2]=slot();n.push(['ha',c2,r2,'r',['Autre routeur HSRP']]);l.push(['ha',idn]);return}
      const lan=o.ip?nsNet(o.ip,o.m)+'/'+cidr:(NET.find(x=>x[1]<30)||[]).join('/');n.push([idn,c,r,'p',['LAN',lan]]);l.push(['me',idn,{a:nsIfN(p)+(o.ip?' '+o.ip.split('.').slice(-1)[0].replace(/^/,'.'):'')}])});
    R.forEach(([net,m,nh],i)=>{const[c,r]=slot(),def=net==='0.0.0.0';n.push(['n'+i,c,r,'r',['Voisin',nh]]);l.push(['me','n'+i]);
      const nc=c+(c===0?0:1),nr=c===0?r+1:r;n.push(['d'+i,nc===c&&nr===r?c+1:nc,nr,def?'i':'p',[def?'Internet (route par défaut)':'LAN',def?'':net+'/'+nsMask(m)]]);l.push(['n'+i,'d'+i])});
    if(!Object.keys(I).length&&!R.length&&NET.length){NET.forEach(([a,c],i)=>{const[cc,r]=slot();if(c===30){n.push(['k'+i,cc,r,'r',['Voisin']]);l.push(['me','k'+i,{m:a+'/30'}])}else{n.push(['k'+i,cc,r,'p',['LAN',a+'/'+c]]);l.push(['me','k'+i])}})}}
  if(n.length<2)return'';
  /* décale tout si une colonne négative a été utilisée */
  const minC=Math.min(...n.map(x=>x[1]));if(minC<0)n.forEach(x=>x[1]-=minC);
  blocSch.last={n,l};return NSVG({n,l})}
const css3=document.createElement('style');css3.textContent=`
.ns-fig{margin:8px 0;border:1px solid var(--line);border-radius:10px;padding:8px 10px;overflow-x:auto;background:var(--surface)}.ns-fig figcaption{font-size:12.5px;color:var(--muted);margin-bottom:2px}svg.ns{display:block;margin:0 auto;color:var(--fg);font:12.5px var(--f-ui)}svg.ns text{fill:currentColor;paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round}.ns-leg{margin:2px 0 0;font-size:12px;color:var(--muted)}.ns-mob{display:none}.ns-ov{width:100%;max-width:100%!important;height:auto}.ns-lt{margin:10px 0 4px;font-size:13px;font-weight:600}.ns-ls{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.ns-ls li{border-top:1px solid var(--line);padding-top:6px}.ns-one{width:100%;max-width:400px!important;height:auto}@media(max-width:699px){.ns-m .ns-full{display:none}.ns-m .ns-mob{display:block}.ns-m .ns-sw{display:none}}.ns-bar{display:flex;justify-content:flex-end;margin-top:4px}.ns-zoom{font-size:14px;padding:6px 12px}.ns-zl{position:fixed;inset:0;z-index:2000;background:var(--bg);display:flex;flex-direction:column}.ns-zl[hidden]{display:none}.ns-zh{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line);flex-wrap:wrap}.ns-zh b{font-size:14px}.ns-zh span{display:flex;gap:6px}.ns-zh .btn{min-width:44px}.ns-zb{flex:1;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch;background:var(--surface)}.ns-zb svg{display:block;margin:0 auto;color:var(--fg);font:12.5px var(--f-ui)}.ns-zt{margin:0;padding:8px 12px;font-size:13px;color:var(--muted);border-top:1px solid var(--line)}body.ns-open{overflow:hidden}body.ns-open #runBar{display:none}@media(min-width:700px){.ns-sw{display:none}}
#atelier .ns-fig{margin:4px 0;border:1px solid var(--line);border-radius:10px;padding:8px 10px;overflow-x:auto}
#atelier .ns-fig figcaption{font-size:12.5px;color:var(--muted);margin-bottom:2px}
#atelier svg.ns{display:block;margin:0 auto;color:var(--fg);font:12.5px var(--f-ui)}@media(min-width:700px){#atelier .ns-sw{display:none}}#atelier svg.ns text{fill:currentColor;paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round}#atelier .ns-fig{background:var(--surface)}
#atelier .ns-leg{margin:2px 0 0;font-size:12px;color:var(--muted)}`;
document.head.appendChild(css3);

/* DHCP tapé dans un routeur (ip dhcp pool, ip helper-address) : pas vu en cours, Dimitri le fait dans la fenêtre d'un serveur (15/12/2026) → retiré des tirages */
{const rtrDhcp=x=>/ip dhcp|helper|dhcp-config|show ip dhcp|"dhcp"/.test(JSON.stringify(x));
 const drop=a=>{for(let i=a.length-1;i>=0;i--)if(rtrDhcp(a[i]))a.splice(i,1)};
 drop(T);drop(SH);drop(MQ);drop(ER);const mi=MODES.findIndex(m=>m[0]==='dhcp');if(mi>=0)MODES.splice(mi,1);}
window.ECF_DRILLS={_sch:SCH,_NSVG:NSVG,_blocSch:blocSch,modes:{blocs:'Blocs de config',show:'Lire un show',mode:'Dans quel mode ?',err:'Trouve l’erreur',calc:'Calcul rapide'},render(el,m){({blocs:renderBlocs,show:renderShow,mode:renderMode,err:renderErr,calc:renderCalc})[m](el)},_mk:mkCalc,_ER:ER,_check:check,_T:T,_sol:solution};
})();
