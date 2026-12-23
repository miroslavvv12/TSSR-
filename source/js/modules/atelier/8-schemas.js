/* Schémas des séances et des labs : mêmes données que la topologie en texte, aucune adresse à calculer n’est donnée */
(()=>{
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
window.ECF_LABSCH=id=>LSCH[id]?NS.svg(LSCH[id]):'';
})();
