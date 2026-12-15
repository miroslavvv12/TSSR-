/* Simulateur réseau — étape 10 : ECF blanc. Un sujet tiré au hasard (entreprise, VLAN, adresses, protocole de routage),
   chronométré, sans indice ni coche pendant l'épreuve ; correction à la fin avec une note sur 20 et la solution de chaque critère raté.
   Scénarios écrits pour l'appli (entreprises fictives). Les commandes sont celles des cours (VLAN, Routeurs, DHCP, NAT/PAT) ;
   l'ACL du sujet complet est hors cours (vérifiée sur la documentation Cisco). */
(function(G){
const S=G.SIMU;if(!S||!S.LABH||!S.MSH)return;
const {ip,Net,ROLES}=S;const SW=ROLES.switch,RTR=ROLES.router;
const {D,swv,acc,trk,saved,knowsBy,T,mk,pc}=S.LABH;const {acl,natSide,subOf,secure,srv,srvPool}=S.MSH;

/* tirage reproductible à partir d'une graine */
const rnd=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const COMP=['Garage Marchand','Cabinet Lefèvre et associés','Boulangerie du Port','Agence immobilière Riviera','Clinique vétérinaire des Tilleuls','Imprimerie Morel','Transports Girard','Librairie des Halles'];
const VA=['ADMIN','BUREAUX','VENTE','ACCUEIL'],VB=['SERVEURS','TECH','PRODUCTION'];
const WAN=['203.0.113','198.51.100'];

/* le réseau tourne 60 s sur une COPIE (DHCP, routage) ; on lit ensuite les adresses obtenues */
function warm(n){const s=S.MSH.sig(n);if(n._ew&&n._ew.s===s)return n._ew.c;const c=Net.from(n.toJSON());
 for(const d of Object.values(c.devs))if(d.cfg.dhcp&&!d.cfg.ptdhcp&&c.portUp(d.id,'Fa0')&&!d.dh)S.DHCPC.start(c,d);c.run(60000);n._ew={s,c};return c}
const dhcpIn=(n,id,net)=>{const d=n.devs[id];if(!d)return false;if(d.cfg.ptdhcp){const a=ip.n(d.cfg.ip);return a!=null&&ip.net(a,24)===ip.n(net)}
 const c=warm(n),x=c.devs[id];return!!(x&&x.cfg.dhcp&&x.dh&&!x.dh.apipa&&ip.net(x.dh.a,24)===ip.n(net))};
const subOk=(n,id,v,a)=>{const c=subOf(n,id,v);return!!c&&c.ip===a&&ip.maskP(c.mask)===24};
const routeTo=(n,id,net,how)=>how==='statique'?knowsBy(n,id,net,'S')||knowsBy(n,id,'0.0.0.0/0','S'):knowsBy(n,id,net,how==='OSPF'?'O':'R');

function gen(seed,size){const R=rnd(seed),pick=L=>L[Math.floor(R()*L.length)],big=size==='complet';
 const comp=pick(COMP),va=pick([10,20,30]),vb=va+pick([10,20,30]),na=pick(VA),nb=pick(VB);
 const A=`192.168.${va}.0`,B=`192.168.${vb}.0`,ga=`192.168.${va}.${pick([1,254])}`,gb=`192.168.${vb}.${pick([1,254])}`;
 const exHi=ga.endsWith('.254'),srvA=`192.168.${vb}.${pick([10,20,50])}`;
 /* serveur DHCP placé dans le VLAN des PC, sur une adresse réservée (pas de relais à configurer) */
 const dhA=A.replace(/0$/,exHi?'250':'10');
 const w=pick(WAN),wr=`${w}.${2+Math.floor(R()*6)}`,web=`${w}.${pick([80,100,200])}`;
 const s2=`172.16.${pick([1,2,3,5])}.0`,g2=s2.replace(/0$/,'1'),pc2=s2.replace(/0$/,'10');
 const wanN=`10.${Math.floor(R()*200)+10}.0.0`,w1=wanN.replace(/0$/,'1'),w2=wanN.replace(/0$/,'2');
 const how=pick(['OSPF','RIPv2','statique']);
 const plan=[['R1','G0/0.'+va,ga,'255.255.255.0','—'],['R1','G0/0.'+vb,gb,'255.255.255.0','—'],['R1','G0/1 (Internet)',wr,'255.255.255.0','—'],
  ...(big?[['R1','S0/0/0 (DCE)',w1,'255.255.255.252','—'],['R2','S0/0/0',w2,'255.255.255.252','—'],['R2','G0/0',g2,'255.255.255.0','—'],['PC-S2','Fa0',pc2,'255.255.255.0',g2]]:[]),
  ['PC-A1, PC-A2','Fa0','DHCP (donné par SRV-DHCP)',`(${A}/24)`,ga],['SRV-DHCP','Fa0',dhA,'255.255.255.0',ga],['SRV','Fa0',srvA,'255.255.255.0',gb],['WEB (Internet)','Fa0',web,'255.255.255.0','déjà configuré']];
 const ex=exHi?`${A.replace(/0$/,'250')} à ${ga}`:`${A.replace(/0$/,'1')} à ${A.replace(/0$/,'10')}`;
 /* pool du serveur : de lo à hi (dernier octet), sans les adresses réservées */
 const lo=exHi?1:11,hi=exHi?249:254,first=A.replace(/0$/,String(lo)),cnt=hi-lo+1;
 const topo=()=>mk(n=>{n.add('router',{id:'r1',name:'R1',x:330,y:170});n.add('switch',{id:'s1',name:'SW1',x:150,y:330});n.add('switch',{id:'sx',name:'SW-INTERNET',x:560,y:330});
  pc(n,'a1','PC-A1',40,500,{dhcp:false});pc(n,'a2','PC-A2',160,500,{dhcp:false});srv(n,'sv','SRV',290,500,{});srv(n,'dh','SRV-DHCP',-80,420,{});
  srv(n,'wb','WEB',560,500,{ip:web,mask:'255.255.255.0',gw:`${w}.254`});
  n.link('a1','Fa0','s1','Fa0/1');n.link('a2','Fa0','s1','Fa0/2');n.link('sv','Fa0','s1','Fa0/3');n.link('dh','Fa0','s1','Fa0/4');n.link('r1','Gi0/0','s1','Gi0/1');n.link('wb','Fa0','sx','Fa0/1');n.link('r1','Gi0/1','sx','Gi0/1');
  if(big){n.add('router',{id:'r2',name:'R2',x:330,y:20});n.add('switch',{id:'s2',name:'SW2',x:600,y:60});pc(n,'p2','PC-S2',720,170,{});
   n.link('r1','Se0/0/0','r2','Se0/0/0');n.link('r2','Gi0/0','s2','Gi0/1');n.link('p2','Fa0','s2','Fa0/1')}});
 const ios=big?['r1','r2','s1']:['r1','s1'];
 const rcmd=how==='OSPF'?`<code>router ospf 1</code> · <code>network ${wanN} 0.0.0.3 area 0</code> · <code>network ${A} 0.0.0.255 area 0</code> · <code>network ${B} 0.0.0.255 area 0</code> (R1) · <code>network ${s2} 0.0.0.255 area 0</code> (R2) · sur R1 : <code>default-information originate</code> + <code>ip route 0.0.0.0 0.0.0.0 ${w}.254</code> (ou une route par défaut statique sur R2)`
  :how==='RIPv2'?`<code>router rip</code> · <code>version 2</code> · <code>no auto-summary</code> · <code>network</code> de chaque réseau branché · sur R2 : <code>ip route 0.0.0.0 0.0.0.0 ${w1}</code> (ou default-information originate sur R1)`
  :`R1 : <code>ip route ${s2} 255.255.255.0 ${w2}</code> · R2 : <code>ip route 0.0.0.0 0.0.0.0 ${w1}</code>`;
 const tasks=[
  T(`SW1 : VLAN ${va} nommé ${na} et VLAN ${vb} nommé ${nb}.`,'','<code>vlan '+va+'</code> · <code>name '+na+'</code> · <code>vlan '+vb+'</code> · <code>name '+nb+'</code>',n=>swv(n,'s1',va,na)&&swv(n,'s1',vb,nb),{pts:2}),
  T(`SW1 : Fa0/1, Fa0/2 et Fa0/4 (PC-A1, PC-A2, SRV-DHCP) en access VLAN ${va}, Fa0/3 (SRV) en access VLAN ${vb}.`,'',`<code>interface range fa0/1 - 2</code> · <code>switchport mode access</code> · <code>switchport access vlan ${va}</code> · <code>interface fa0/4</code> · <code>switchport mode access</code> · <code>switchport access vlan ${va}</code> · <code>interface fa0/3</code> · <code>switchport mode access</code> · <code>switchport access vlan ${vb}</code>`,n=>acc(n,'s1','Fa0/1',va)&&acc(n,'s1','Fa0/2',va)&&acc(n,'s1','Fa0/4',va)&&acc(n,'s1','Fa0/3',vb),{pts:2}),
  T('SW1 : Gi0/1 (vers R1) en trunk.','','<code>interface gi0/1</code> · <code>switchport mode trunk</code>',n=>trk(n,'s1','Gi0/1'),{pts:1}),
  T(`R1 : router-on-a-stick, G0/0.${va} = ${ga}/24 et G0/0.${vb} = ${gb}/24, G0/0 allumée.`,'',`<code>interface g0/0</code> · <code>no shutdown</code> · <code>interface g0/0.${va}</code> · <code>encapsulation dot1Q ${va}</code> · <code>ip address ${ga} 255.255.255.0</code> (idem .${vb})`,n=>subOk(n,'r1',va,ga)&&subOk(n,'r1',vb,gb)&&!RTR.ifc(D(n,'r1'),'Gi0/0').shut,{pts:3}),
  T(`SRV : adresse fixe ${srvA} / 255.255.255.0, passerelle ${gb}.`,'',`SRV → Configuration IP : ${srvA} · 255.255.255.0 · ${gb}`,n=>{const d=D(n,'sv');return d.cfg.ip===srvA&&ip.maskP(d.cfg.mask)===24&&d.cfg.gw===gb},{pts:1}),
  T(`DHCP pour le VLAN ${va} : SRV-DHCP en adresse fixe ${dhA}/24 (passerelle ${ga}) ; dans sa fenêtre Services, service DHCP activé avec un pool ${na} (passerelle ${ga}, adresses ${ex} jamais données) ; PC-A1 et PC-A2 en DHCP obtiennent une adresse.`,'',`SRV-DHCP → Configuration IP : ${dhA} · 255.255.255.0 · ${ga} ; SRV-DHCP → Services → DHCP : Activé · Nom <code>${na}</code> · Première adresse <code>${first}</code> · Masque <code>255.255.255.0</code> · Passerelle <code>${ga}</code> · Nombre <code>${cnt}</code> ; PC-A1, PC-A2 : Configuration IP → DHCP`,n=>{const d=D(n,'dh');return!!d&&d.cfg.ip===dhA&&srvPool(n,'dh',A,ga,lo,hi)&&dhcpIn(n,'a1',A)&&dhcpIn(n,'a2',A)},{pts:3,pt:'manual',ptw:'Le service DHCP du serveur ne se voit pas dans le texte Packet Tracer : vérifie que PC-A1 et PC-A2 reçoivent une adresse.'}),
  T(`Recette : PC-A1 joint SRV (${srvA}).`,'','<code>ping '+srvA+'</code> depuis PC-A1 (VLAN, trunk, sous-interfaces, passerelles)',n=>S.reach(n,'a1',srvA),{pts:big?1:2}),
  ...(big?[
   T(`Liaison série R1 S0/0/0 (DCE, 64000) – R2 S0/0/0 : ${w1}/30 et ${w2}/30.`,'',`R1 : <code>interface s0/0/0</code> · <code>ip address ${w1} 255.255.255.252</code> · <code>clock rate 64000</code> · <code>no shutdown</code> ; R2 : <code>ip address ${w2} 255.255.255.252</code> · <code>no shutdown</code>`,n=>(RTR.up(n,D(n,'r1'),'Se0/0/0')&&RTR.ifc(D(n,'r1'),'Se0/0/0').ip===w1&&RTR.ifc(D(n,'r2'),'Se0/0/0').ip===w2),{pts:2}),
   T(`R2 G0/0 = ${g2}/24 ; PC-S2 = ${pc2}/24, passerelle ${g2}.`,'',`R2 : <code>interface g0/0</code> · <code>ip address ${g2} 255.255.255.0</code> · <code>no shutdown</code> ; PC-S2 : ${pc2} · 255.255.255.0 · ${g2}`,n=>{const d=D(n,'p2'),c=RTR.ifc(D(n,'r2'),'Gi0/0');return d.cfg.ip===pc2&&d.cfg.gw===g2&&c.ip===g2&&!c.shut},{pts:1}),
   T(`Routage ${how==='statique'?'statique':how} entre R1 et R2 : PC-S2 joint la passerelle du VLAN ${va} (${ga}).`,'',rcmd,n=>routeTo(n,'r1',s2+'/24',how)&&S.reach(n,'p2',ga),{pts:2})]:[]),
  T(`PAT sur R1 : ${big?'tous les réseaux internes sortent':'le VLAN '+va+' sort'} sur Internet avec l’adresse de G0/1 (${wr}) ; PC-A1${big?' et PC-S2':''} ouvrent le site ${web}.`,'',`R1 : <code>interface g0/1</code> · <code>ip address ${wr} 255.255.255.0</code> · <code>no shutdown</code> · <code>ip nat outside</code> ; G0/0.${va}, G0/0.${vb}${big?', S0/0/0':''} : <code>ip nat inside</code> ; <code>access-list 1 permit ${A} 0.0.0.255</code>${big?` · <code>access-list 1 permit ${s2} 0.0.0.255</code>`:''} · <code>ip nat inside source list 1 interface g0/1 overload</code>`,
   n=>S.web(n,'a1',web)&&(!big||S.web(n,'p2',web)),{pts:3}),
  ...(big?[T(`Sécurité (ACL) : PC-S2 n’a pas accès à SRV (ni ping, ni web) mais garde Internet. Hors cours.`,'',`R1 : <code>access-list 110 deny ip ${s2} 0.0.0.255 host ${srvA}</code> · <code>access-list 110 permit ip any any</code> · <code>interface s0/0/0</code> · <code>ip access-group 110 in</code>`,n=>!S.reach(n,'p2',srvA)&&!S.web(n,'p2',srvA)&&S.web(n,'p2',web)&&S.web(n,'a1',srvA),{pts:2})]:[]),
  T(`Sécurité : enable secret et mot de passe console avec login sur ${ios.map(x=>x.toUpperCase()).join(', ')}.`,'','<code>enable secret …</code> · <code>line console 0</code> · <code>password …</code> · <code>login</code>',n=>ios.every(x=>secure(n,x)),{pts:2}),
  T(`Configurations sauvegardées (${ios.map(x=>x.toUpperCase()).join(', ')}).`,'','<code>copy running-config startup-config</code> sur chaque équipement',n=>ios.every(x=>saved(n,x))&&ios.every(x=>secure(n,x)),{pts:1,ptw:'Colle aussi « show startup-config » de chaque équipement.'})];
 const tot=tasks.reduce((a,t)=>a+t.pts,0);
 return{id:'ecf',exam:1,seed,size,comp,P:{va,vb,na,nb,A,B,ga,gb,exHi,srvA,w,wr,web,s2,g2,pc2,wanN,w1,w2,how},lbl:'ECF blanc',t:`${comp} (${big?'sujet complet':'sujet court'})`,niv:'ECF',dur:big?210:90,tot,plan,how,
  ticket:{de:'Jury (sujet d’entraînement)',objet:`ECF blanc · ${comp}`,prio:big?'3 h 30':'1 h 30',
   ctx:`L’entreprise ${comp} ${big?'a deux sites : le siège (R1, SW1) et une agence (R2, SW2), reliés par une liaison série. ':''}Au siège, le VLAN ${va} ${na} (postes en DHCP, servis par SRV-DHCP) et le VLAN ${vb} ${nb} (le serveur SRV) passent par un seul câble vers R1 (router-on-a-stick). R1 a l’accès Internet sur G0/1.`,
   demande:[`Créer et nommer les VLAN, configurer les ports et le trunk.`,`Router entre les VLAN sur R1 (sous-interfaces).`,`Distribuer les adresses du VLAN ${va} par DHCP depuis le serveur SRV-DHCP, branché dans ce VLAN.`,...(big?[`Relier R1 et R2 en série et router entre les sites (${how==='statique'?'routes statiques':how}).`,'Interdire au poste de l’agence l’accès au serveur (ACL).']:[]),'Donner l’accès Internet (PAT).','Sécuriser l’accès aux équipements et sauvegarder.'],
   contraintes:['Respecter le plan d’adressage ci-dessous.','Pas d’indice pendant l’épreuve : la correction arrive à la fin.'],
   pt:`Reproduis la topologie : R1 (2911${big?' + HWIC-2T':''}), SW1 (2960)${big?', R2 (2911 + HWIC-2T), SW2':''}, PC-A1 Fa0/1, PC-A2 Fa0/2, SRV Fa0/3, SRV-DHCP Fa0/4 de SW1, R1 G0/0 – SW1 Gi0/1, R1 G0/1 – SW-INTERNET – WEB (${web}, passerelle ${w}.254)${big?', R1 S0/0/0 (DCE) – R2 S0/0/0, R2 G0/0 – SW2 – PC-S2':''}.`},
  notion:{quoi:'Épreuve chronométrée comme à l’ECF : lis tout le sujet, fais un plan, avance dans l’ordre (VLAN → routage → services → sécurité → sauvegarde), et teste au fur et à mesure.',mots:[['Barème','Chaque critère rapporte des points ; la note est ramenée sur 20.'],['Recette','Les tests qui prouvent que c’est fait : ping, page web, adresse DHCP reçue.']]},
  topo,tasks,recap:['Ordre de travail : VLAN et ports → trunk → sous-interfaces → serveurs (adresse fixe, puis DHCP) → routage → NAT → sécurité → sauvegarde.','Tester après chaque étape (ping), pas seulement à la fin.','Lire le plan d’adressage deux fois : une faute de frappe coûte plusieurs critères.']}}
const io=(N,id,lines)=>{const d=N.devs[id];const c={net:N,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}S.IOS.exec(c,l);N.run(500)}};
/* solution complète d'un sujet (tests, « Casse mon réseau », comparaison avec la solution) */
function solve(L,N){const P=L.P,big=L.size==='complet',sec=['enable secret cisco','line console 0','password tssr','login','exit'];
   io(N,'s1',['en','conf t','vlan '+P.va,'name '+P.na,'vlan '+P.vb,'name '+P.nb,'interface range fa0/1 - 2','switchport mode access','switchport access vlan '+P.va,'interface fa0/4','switchport mode access','switchport access vlan '+P.va,'interface fa0/3','switchport mode access','switchport access vlan '+P.vb,'interface gi0/1','switchport mode trunk','exit',...sec,'end','copy running-config startup-config','']);
      io(N,'r1',['en','conf t','interface g0/0','no shutdown','interface g0/0.'+P.va,'encapsulation dot1Q '+P.va,'ip address '+P.ga+' 255.255.255.0','ip nat inside','interface g0/0.'+P.vb,'encapsulation dot1Q '+P.vb,'ip address '+P.gb+' 255.255.255.0','ip nat inside',
    'interface g0/1','ip address '+P.wr+' 255.255.255.0','no shutdown','ip nat outside','exit',
    'access-list 1 permit '+P.A+' 0.0.0.255',...(big?['access-list 1 permit '+P.s2+' 0.0.0.255','interface s0/0/0','ip address '+P.w1+' 255.255.255.252','clock rate 64000','no shutdown','ip nat inside','ip access-group 110 in','exit',
     'access-list 110 deny ip '+P.s2+' 0.0.0.255 host '+P.srvA,'access-list 110 permit ip any any',
     ...(P.how==='OSPF'?['ip route 0.0.0.0 0.0.0.0 '+P.w+'.254','router ospf 1','network '+P.wanN+' 0.0.0.3 area 0','network '+P.A+' 0.0.0.255 area 0','network '+P.B+' 0.0.0.255 area 0','default-information originate','exit']:P.how==='RIPv2'?['router rip','version 2','no auto-summary','network '+P.wanN,'network '+P.A,'network '+P.B,'exit']:['ip route '+P.s2+' 255.255.255.0 '+P.w2])]:[]),
    'ip nat inside source list 1 interface g0/1 overload',...sec,'end','copy running-config startup-config','']);
   if(big)io(N,'r2',['en','conf t','interface s0/0/0','ip address '+P.w2+' 255.255.255.252','no shutdown','interface g0/0','ip address '+P.g2+' 255.255.255.0','no shutdown','exit',
    ...(P.how==='OSPF'?['router ospf 1','network '+P.wanN+' 0.0.0.3 area 0','network '+P.s2+' 0.0.0.255 area 0','exit']:P.how==='RIPv2'?['router rip','version 2','no auto-summary','network '+P.wanN,'network '+P.s2,'exit','ip route 0.0.0.0 0.0.0.0 '+P.w1]:['ip route 0.0.0.0 0.0.0.0 '+P.w1]),...sec,'end','copy running-config startup-config','']);
   Object.assign(N.devs.sv.cfg,{ip:P.srvA,mask:'255.255.255.0',gw:P.gb});Object.assign(N.devs.dh.cfg,{ip:P.A.replace(/0$/,P.exHi?'250':'10'),mask:'255.255.255.0',gw:P.ga});N.devs.dh.cfg.svc.dhcp={on:true,pools:[{name:P.na,start:P.A.replace(/0$/,P.exHi?'1':'11'),mask:'255.255.255.0',gw:P.ga,dns:'',max:P.exHi?249:244}]};Object.assign(N.devs.a1.cfg,{dhcp:true});Object.assign(N.devs.a2.cfg,{dhcp:true});if(big)Object.assign(N.devs.p2.cfg,{ip:P.pc2,mask:'255.255.255.0',gw:P.g2});N.refresh();N.run(2000)}
const memo={};
S.ECF={gen:(seed,size)=>memo[seed+size]||(memo[seed+size]=gen(seed,size)),
 /* note sur 20 à partir des résultats (tableau de booléens) */
 solve,
 note(L,res){const g=L.tasks.reduce((a,t,i)=>a+(res[i]?t.pts:0),0);return Math.round(g*20/L.tot*2)/2}};
})(typeof window!=='undefined'?window:globalThis);
