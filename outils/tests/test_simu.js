/* Tests du moteur du simulateur réseau (outils/simu/engine.js + aide.js).
   Node : node outils/tests/test_simu.js · Navigateur : SIMU_TESTS() dans la console de entrainement.html. */
(function(G){
function run(S){const R=[];const ok=(n,c,info)=>R.push({n,ok:!!c,info:c?'':info||''});
 const {Net,Cmd,ip}=S;
 const lan=(n=2,o={})=>{const N=new Net();const sw=N.add('switch',{id:'sw',name:'SW'});
  for(let i=1;i<=n;i++){N.add('pc',{id:'pc'+i,name:'PC'+i,cfg:{ip:'192.168.1.'+i,mask:o.mask&&o.mask[i]||'255.255.255.0'}});N.link('pc'+i,'Fa0','sw','Fa0/'+i)}return N};
 const cmd=(N,id,line,ms=20000)=>{let out='',done=false;Cmd.run(N,N.devs[id],line,t=>{out+=t+'\n'},()=>{done=true});N.run(ms);return{out,done}};

 /* adresses */
 ok('ip : conversion',ip.s(ip.n('192.168.1.10'))==='192.168.1.10'&&ip.n('300.1.1.1')===null);
 ok('ip : masque → préfixe',ip.maskP('255.255.255.192')===26&&ip.maskP('255.0.255.0')===null);

 /* 1. ping entre 2 PC */
 let N=lan();let r=cmd(N,'pc1','ping 192.168.1.2');
 ok('ping entre 2 PC : 4 réponses',(r.out.match(/Reply from 192\.168\.1\.2/g)||[]).length===4&&r.done,r.out);
 ok('ping : TTL 128 et statistiques',/TTL=128/.test(r.out)&&/Received = 4, Lost = 0 \(0% loss\)/.test(r.out),r.out);
 /* 2. ARP */
 ok('ARP : PC1 connaît la MAC de PC2',!!N.devs.pc1.arp[ip.n('192.168.1.2')]&&N.devs.pc1.arp[ip.n('192.168.1.2')].mac===N.devs.pc2.ports.Fa0.mac);
 ok('ARP : PC2 a appris PC1 grâce à la requête',!!N.devs.pc2.arp[ip.n('192.168.1.1')]);
 r=cmd(N,'pc1','arp -a');ok('arp -a affiche la MAC',r.out.includes(S.macWin(N.devs.pc2.ports.Fa0.mac).toLowerCase()),r.out);
 /* 3. table MAC */
 const T=S.ROLES.switch.table(N.devs.sw,N.t);
 ok('table MAC : 2 adresses apprises sur les bons ports',T.length===2&&T.find(e=>e.mac===N.devs.pc1.ports.Fa0.mac).port==='Fa0/1'&&T.find(e=>e.mac===N.devs.pc2.ports.Fa0.mac).port==='Fa0/2',JSON.stringify(T));
 /* 4. inondation puis transfert ciblé : PC3 ne reçoit pas l'écho unicast une fois la table remplie */
 N=lan(3);cmd(N,'pc1','ping 192.168.1.2');const seen=N.trace.filter(t=>t.to.d==='pc3'&&t.f.type==='ip').length;
 ok('switch : les échos unicast ne vont pas à PC3',seen===0,'PC3 a reçu '+seen+' paquets IP');
 ok('switch : la requête ARP (diffusion) atteint PC3',N.trace.some(t=>t.to.d==='pc3'&&t.f.type==='arp'));
 /* 5. masques incohérents */
 N=lan(2,{mask:{2:'255.255.255.252'}});N.devs.pc2.cfg.ip='192.168.1.2';N.devs.pc1.cfg.ip='192.168.1.10';
 r=cmd(N,'pc1','ping 192.168.1.2');ok('masque incohérent : pas de réponse',/Request timed out/.test(r.out)&&!/Reply/.test(r.out),r.out);
 /* 6. autre réseau sans passerelle */
 N=lan();r=cmd(N,'pc1','ping 10.0.0.1');ok('autre réseau sans passerelle : échec',/transmit failed/.test(r.out),r.out);
 /* 7. câble retiré */
 N=lan();cmd(N,'pc1','ping 192.168.1.2');N.unlink(N.links[1].id);N.devs.pc1.arp={};r=cmd(N,'pc1','ping 192.168.1.2');
 ok('câble retiré : plus de réponse',/Request timed out/.test(r.out)&&!/Reply/.test(r.out),r.out);
 ok('câble retiré : la table MAC oublie le port',!S.ROLES.switch.table(N.devs.sw,N.t).some(e=>e.port==='Fa0/2'));
 r=cmd(N,'pc2','ipconfig');ok('ipconfig sans câble : Media disconnected',/Media disconnected/.test(r.out),r.out);
 /* 8. deux switchs en chaîne */
 N=new Net();N.add('switch',{id:'s1'});N.add('switch',{id:'s2'});N.add('pc',{id:'a',cfg:{ip:'10.0.0.1',mask:'255.0.0.0'}});N.add('pc',{id:'b',cfg:{ip:'10.0.0.2',mask:'255.0.0.0'}});
 N.link('a','Fa0','s1','Fa0/1');N.link('s1','Gi0/1','s2','Gi0/1');N.link('b','Fa0','s2','Fa0/1');
 r=cmd(N,'a','ping 10.0.0.2');ok('2 switchs en chaîne : ping OK',(r.out.match(/Reply/g)||[]).length===4,r.out);
 r=cmd(N,'a','tracert 10.0.0.2');ok('tracert même réseau : 1 saut',/ 1 .*10\.0\.0\.2/.test(r.out)&&/Trace complete/.test(r.out),r.out);
 /* 9. ipconfig /all et commande inconnue */
 r=cmd(N,'a','ipconfig /all');ok('ipconfig /all : MAC et nom',/Physical Address/.test(r.out)&&/IPv4 Address[ .]*: 10\.0\.0\.1/.test(r.out),r.out);
 r=cmd(N,'a','toto');ok('commande inconnue : message Windows',/is not recognized/.test(r.out));
 /* 10. boucle sans STP : la tempête est arrêtée par le garde-fou */
 N=new Net();N.add('switch',{id:'s1'});N.add('switch',{id:'s2'});N.add('pc',{id:'a',cfg:{ip:'10.0.0.1',mask:'255.0.0.0'}});
 N.link('s1','Gi0/1','s2','Gi0/1');N.link('s1','Gi0/2','s2','Gi0/2');N.link('a','Fa0','s1','Fa0/1');
 cmd(N,'a','ping 10.0.0.9',4000);ok('boucle entre switchs + STP : pas de tempête',!N.loop);
 for(const k of ['s1','s2'])S.STP.cfg(N.devs[k]).off[1]=true;N.refresh();
 const t0=Date.now();cmd(N,'a','ping 10.0.0.9',4000);ok('boucle sans STP (no spanning-tree vlan 1) : le moteur ne se bloque pas',Date.now()-t0<3000&&N.loop===true);
 /* 11. enregistrement / chargement */
 N=lan();const J=JSON.parse(JSON.stringify(N.toJSON()));const N2=Net.from(J);r=cmd(N2,'pc1','ping 192.168.1.2');
 ok('projet rechargé depuis JSON : ping OK',(r.out.match(/Reply/g)||[]).length===4&&N2.links.length===2);
 /* 12. 30 appareils : rapide */
 N=new Net();for(let s=0;s<5;s++){N.add('switch',{id:'s'+s});if(s)N.link('s'+(s-1),'Gi0/1','s'+s,'Gi0/2')}
 for(let i=0;i<25;i++){N.add('pc',{id:'p'+i,cfg:{ip:'172.16.0.'+(i+1),mask:'255.255.0.0'}});N.link('p'+i,'Fa0','s'+(i%5),'Fa0/'+(1+Math.floor(i/5)))}
 const t1=Date.now();let all=true;for(let i=1;i<25;i+=6){const x=cmd(N,'p0','ping 172.16.0.'+(i+1));if((x.out.match(/Reply/g)||[]).length!==4)all=false}
 ok('30 appareils : pings OK et rapides',all&&Date.now()-t1<2000,(Date.now()-t1)+' ms');
 /* aide : recherche tolérante */
 if(S.aide){const f=(q,id)=>S.aide.search(q).slice(0,3).some(e=>e.id===id);
  [['mettre une IP sur un port','ifip'],['créer un VLAN','vlan'],['vlane','vlan'],['activer OSPF','ospf'],['voir la table de routage','sroute'],['relais DHCP','relay'],['routage stattique','static'],['pinguer','ping'],['adrese ip pc','pcip'],['table mac','mactable']]
   .forEach(([q,id])=>ok(`aide : « ${q} » → ${id}`,f(q,id),S.aide.search(q).slice(0,3).map(e=>e.id).join(',')))}
 /* ===== étape 2 : terminal IOS, VLAN, trunks ===== */
 if(S.IOS){const IOS=S.IOS;
  /* lance des lignes IOS ; les questions (Password:, [confirm]…) reçoivent la réponse suivante de « ans » */
  const ios=(N,id,lines,ans=[])=>{const d=N.devs[id];let out='';const c={net:N,d,out:(s,same)=>{out+=(same?'':'\n')+s},ask:(p,cb)=>{out+='\n'+p;c.q=cb},busy:()=>{},changed:()=>{}};
   if(!d.cli||d.cli.mode==='off'){IOS.exec(c,'');}
   const res=[];for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}out+='\n'+IOS.prompt(d)+l;res.push(IOS.exec(c,l));while(c.q&&ans.length){const q=c.q;c.q=null;q(ans.shift())}N.run(12000)}
   return{out,res,d}};
  let N2;const lan2=()=>{const N=new Net();N.add('switch',{id:'sw',name:'Switch'});
   [['a','10'],['b','10'],['c','20']].forEach(([k],i)=>{N.add('pc',{id:k,cfg:{ip:'192.168.1.'+(i+1),mask:'255.255.255.0'}});N.link(k,'Fa0','sw','Fa0/'+(i+1))});return N};
  let N=lan2();let x=ios(N,'sw',['en','conf t','vlan 10','name COMPTA','int fa0/1','sw mo acc','sw acc vl 10','int fa0/2','switchport mode access','switchport access vlan 10','int fa0/3','sw mo acc','sw acc vl 20','end']);
  ok('IOS : abréviations acceptées, retour en #',x.res.every(r=>r.ok)&&x.d.cli.mode==='priv',x.out);
  ok('IOS : VLAN 20 créé automatiquement',/Access VLAN does not exist. Creating vlan 20/.test(x.out)&&N.devs.sw.cfg.vlans[20],x.out);
  N.refresh();r=cmd(N,'a','ping 192.168.1.2');ok('VLAN : même VLAN 10 → ping OK',(r.out.match(/Reply/g)||[]).length===4,r.out);
  r=cmd(N,'a','ping 192.168.1.3');ok('VLAN : 10 vers 20 → isolé',!/Reply/.test(r.out),r.out);
  ok('table MAC par VLAN',S.ROLES.switch.table(N.devs.sw,N.t).every(e=>e.vlan===10||e.vlan===20)&&S.ROLES.switch.table(N.devs.sw,N.t).some(e=>e.vlan===10));
  x=ios(N,'sw',['show vlan brief']);ok('show vlan brief : COMPTA + ports',/10   COMPTA\s+active    Fa0\/1, Fa0\/2/.test(x.out)&&/1002 fddi-default/.test(x.out),x.out);
  x=ios(N,'sw',['sh ip int br']);ok('show ip interface brief',/FastEthernet0\/1\s+unassigned\s+YES manual up\s+up/.test(x.out)&&/Vlan1\s+unassigned\s+YES manual administratively down down/.test(x.out),x.out);
  x=ios(N,'sw',['sh run']);ok('show running-config : interfaces',/interface FastEthernet0\/1\n switchport access vlan 10\n switchport mode access/.test(x.out)&&/\nend$/.test(x.out.trim()),x.out);
  x=ios(N,'sw',['conf t','swithcport mode trunk']);ok('IOS : erreur ^ + explication',/% Invalid input detected at '\^' marker\./.test(x.out)&&/\n\s+\^\n/.test(x.out)&&/n’est pas accepté/.test(x.res[1].fr),x.out);
  x=ios(N,'sw',['sh vlan']);ok('IOS : show en config → conseil « do »',/do sh vlan/.test(x.res[0].fr)||/do show/.test(x.res[0].fr),x.res[0].fr);
  x=ios(N,'sw',['do sh vlan br','end']);ok('IOS : do show en configuration',/COMPTA/.test(x.out),x.out);
  x=ios(N,'sw',['co']);ok('IOS : commande ambiguë',/% Ambiguous command/.test(x.out),x.out);
  x=ios(N,'sw',['copy run']);ok('IOS : commande incomplète',/% Incomplete command/.test(x.out),x.out);
  x=ios(N,'sw',['toto']);ok('IOS : mot inconnu → Translating',/Translating "toto"/.test(x.out),x.out);
  ok('IOS : aide ? en mode #',IOS.help({net:N,d:N.devs.sw},'').lines.some(l=>/configure/.test(l))&&IOS.help({net:N,d:N.devs.sw},'sh').lines[0].includes('show'));
  ok('IOS : Tab complète',IOS.complete({net:N,d:N.devs.sw},'conf')==='configure '&&IOS.complete({net:N,d:N.devs.sw},'sh run')==='sh running-config ');
  /* sauvegarde + reload */
  x=ios(N,'sw',['conf t','hostname SW1','end','copy run start'],['']);ok('copy run start',/Building configuration...\n\[OK\]/.test(x.out)&&N.devs.sw.cfg.start&&N.devs.sw.cfg.start.host==='SW1',x.out);
  x=ios(N,'sw',['conf t','hostname PERDU','end','reload'],['no','']);N.run(3000);
  ok('reload : config sauvegardée rechargée, non sauvegardée perdue',N.devs.sw.cfg.run.host==='SW1'&&N.devs.sw.name==='SW1'&&N.devs.sw.cfg.vlans[10],x.out);
  N.refresh();r=cmd(N,'a','ping 192.168.1.2');ok('après reload : ports toujours en VLAN 10',(r.out.match(/Reply/g)||[]).length===4,r.out);
  /* enable secret */
  x=ios(N,'sw',['en','conf t','enable secret cisco','end','disable','en','cisco']);ok('enable secret demandé',/Password:/.test(x.out)&&x.d.cli.mode==='priv'&&/enable secret 5 \$1\$/.test(S.IOS.showRun(x.d)),x.out);
  /* trunks */
  const two=()=>{const N=new Net();N.add('switch',{id:'s1',name:'S1'});N.add('switch',{id:'s2',name:'S2'});
   N.add('pc',{id:'a',cfg:{ip:'10.0.10.1',mask:'255.255.255.0'}});N.add('pc',{id:'b',cfg:{ip:'10.0.10.2',mask:'255.255.255.0'}});
   N.link('a','Fa0','s1','Fa0/1');N.link('b','Fa0','s2','Fa0/1');N.link('s1','Gi0/1','s2','Gi0/1');
   ['s1','s2'].forEach(s=>ios(N,s,['en','conf t','vlan 10','int fa0/1','sw mo acc','sw acc vl 10','end']));N.refresh();return N};
  N=two();r=cmd(N,'a','ping 10.0.10.2');ok('DTP auto + auto = access VLAN 1 : VLAN 10 bloqué',!/Reply/.test(r.out),r.out);
  ios(N,'s1',['conf t','int gi0/1','sw mo tr','end']);N.refresh();
  ok('DTP trunk + auto = trunk des deux côtés',S.ROLES.switch.eff(N,N.devs.s2,'Gi0/1')==='trunk');
  r=cmd(N,'a','ping 10.0.10.2');ok('trunk : VLAN 10 passe',(r.out.match(/Reply/g)||[]).length===4,r.out);
  ok('trunk : trames étiquetées 802.1Q',N.trace.some(t=>t.f.tag===10));
  x=ios(N,'s1',['sh int trunk']);ok('show interfaces trunk',/Gi0\/1\s+on\s+802\.1q\s+trunking\s+1/.test(x.out)&&/Gi0\/1\s+1-1005/.test(x.out),x.out);
  ios(N,'s1',['conf t','int gi0/1','sw tr all vl remove 10','end']);N.refresh();N.devs.a.arp={};N.devs.b.arp={};
  r=cmd(N,'a','ping 10.0.10.2');ok('VLAN retiré du trunk : bloqué',!/Reply/.test(r.out),r.out);
  ok('allowed remove → liste 1-9,11-4094',S.ROLES.switch.ifc(N.devs.s1,'Gi0/1').al==='1-9,11-4094',S.ROLES.switch.ifc(N.devs.s1,'Gi0/1').al);
  /* SVI + ping IOS */
  N=lan2();x=ios(N,'sw',['en','conf t','int vlan 1','ip add 192.168.1.250 255.255.255.0','no sh','end']);N.refresh();
  N.devs.a.ports.Fa0&&0;x=ios(N,'sw',['ping 192.168.1.3']);
  ok('SVI + ping IOS : .!!!! (1er perdu pour ARP)',/\.!!!!/.test(x.out)&&/Success rate is 80 percent \(4\/5\)/.test(x.out),x.out);
  x=ios(N,'sw',['ping 192.168.1.3']);ok('ping IOS suivant : !!!!!',/!!!!!/.test(x.out),x.out);
  x=ios(N,'sw',['conf t','int fa0/3','shut','end']);N.refresh();ok('shutdown → message LINK',N.devs.sw.con.join('\n').includes('administratively down')||/administratively down/.test(x.out),x.out+N.devs.sw.con.join('\n'));
  x=ios(N,'sw',['sh ip int br']);ok('port éteint : administratively down',/FastEthernet0\/3\s+unassigned\s+YES manual administratively down down/.test(x.out),x.out);
  x=ios(N,'sw',['conf t','int range fa0/4 - 6','desc libre','end']);ok('interface range',['Fa0/4','Fa0/5','Fa0/6'].every(p=>S.ROLES.switch.ifc(N.devs.sw,p).desc==='libre'),x.out);
  x=ios(N,'sw',['conf t','no vlan 1']);ok('VLAN 1 non supprimable',/Default VLAN 1 may not be deleted/.test(x.out),x.out);
  ok('JSON : config IOS gardée',(()=>{const N2=Net.from(JSON.parse(JSON.stringify(N.toJSON())));return S.ROLES.switch.ifc(N2.devs.sw,'Fa0/4').desc==='libre'&&N2.devs.sw.cfg.run.svi['1'].ip==='192.168.1.250'})());
  /* ===== étape 3 : routeurs, inter-VLAN, routes statiques, RIP ===== */
  const R0=S.ROLES.router,RT=S.RT;
  const reply=o=>(o.match(/Reply from [\d.]+: bytes/g)||[]).length;
  /* router-on-a-stick */
  const roas=()=>{const N=new Net();N.add('router',{id:'r1',name:'Router'});N.add('switch',{id:'sw',name:'Switch'});
   N.add('pc',{id:'a',cfg:{ip:'192.168.10.1',mask:'255.255.255.0',gw:'192.168.10.254'}});N.add('pc',{id:'b',cfg:{ip:'192.168.20.1',mask:'255.255.255.0',gw:'192.168.20.254'}});
   N.link('r1','Gi0/0','sw','Gi0/1');N.link('a','Fa0','sw','Fa0/1');N.link('b','Fa0','sw','Fa0/2');
   ios(N,'sw',['en','conf t','vlan 10','vlan 20','int fa0/1','sw mo acc','sw acc vl 10','int fa0/2','sw mo acc','sw acc vl 20','int gi0/1','sw mo tr','end']);return N};
  N=roas();x=ios(N,'r1',['en','conf t','int g0/0','no sh','int g0/0.10','ip add 192.168.10.254 255.255.255.0']);
  ok('sous-interface sans encapsulation : refus',/only allowed if that/.test(x.out)&&/encapsulation dot1Q/.test(x.res[5].fr),x.out);
  x=ios(N,'r1',['encapsulation dot1Q 10','ip add 192.168.10.254 255.255.255.0','int g0/0.20','enc dot1q 20','ip add 192.168.20.254 255.255.255.0','end']);
  ok('router-on-a-stick : commandes acceptées, mode config-subif',x.res.every(r=>r.ok)&&/\(config-subif\)#enc dot1q 20/.test(x.out),x.out);
  N.refresh();N.run(100);r=cmd(N,'a','ping 192.168.20.1');
  ok('router-on-a-stick : VLAN 10 → VLAN 20 (TTL 127)',reply(r.out)>=3&&/TTL=127/.test(r.out),r.out);
  r=cmd(N,'a','ping 192.168.20.1');ok('router-on-a-stick : 2e ping 4/4',reply(r.out)===4,r.out);
  ok('router-on-a-stick : trames étiquetées vers le routeur',N.trace.some(t=>t.to.d==='r1'&&t.f.tag===20));
  x=ios(N,'r1',['sh ip int br']);ok('show ip int br : sous-interfaces',/GigabitEthernet0\/0\.10\s+192\.168\.10\.254\s+YES manual up\s+up/.test(x.out)&&/GigabitEthernet0\/1\s+unassigned\s+YES unset\s+administratively down down/.test(x.out),x.out);
  x=ios(N,'r1',['sh run']);ok('running-config : encapsulation dot1Q',/interface GigabitEthernet0\/0\.10\n encapsulation dot1Q 10\n ip address 192\.168\.10\.254 255\.255\.255\.0/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','int g0/0.30','enc dot1q 10','end']);ok('même VLAN sur 2 sous-interfaces : refus',/same VID \(10\)/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','int g0/1','ip add 192.168.10.1 255.255.255.0','end']);ok('ip address qui chevauche : refus',/overlaps with GigabitEthernet0\/0\.10/.test(x.out),x.out);
  /* switch multicouche */
  N=new Net();N.add('mls',{id:'m',name:'Switch'});N.add('pc',{id:'a',cfg:{ip:'10.10.0.1',mask:'255.255.255.0',gw:'10.10.0.254'}});N.add('pc',{id:'b',cfg:{ip:'10.20.0.1',mask:'255.255.255.0',gw:'10.20.0.254'}});
  N.link('a','Fa0','m','Fa0/1');N.link('b','Fa0','m','Fa0/2');
  ios(N,'m',['en','conf t','vlan 10','vlan 20','int fa0/1','sw mo acc','sw acc vl 10','int fa0/2','sw mo acc','sw acc vl 20','int vlan 10','ip add 10.10.0.254 255.255.255.0','no sh','int vlan 20','ip add 10.20.0.254 255.255.255.0','no sh','end']);N.refresh();
  r=cmd(N,'a','ping 10.20.0.1');ok('switch N3 sans ip routing : pas de passage',reply(r.out)===0,r.out);
  ios(N,'m',['conf t','ip routing','end']);N.refresh();r=cmd(N,'a','ping 10.20.0.1');r=cmd(N,'a','ping 10.20.0.1');
  ok('switch N3 avec ip routing : SVI inter-VLAN',reply(r.out)===4,r.out);
  x=ios(N,'m',['sh ip route']);ok('switch N3 : show ip route',/C        10\.10\.0\.0\/24 is directly connected, Vlan10/.test(x.out),x.out);
  N2=lan2();x=ios(N2,'sw',['en','conf t','ip routing']);ok('switch 2960 : ip routing refusé + explication',/Invalid input/.test(x.out)&&/multicouche/.test(x.res[2].fr),x.out+x.res[2].fr);
  /* routes statiques sur liaison série */
  const wan=(clock=true)=>{const N=new Net();N.add('router',{id:'r1',name:'R1'});N.add('router',{id:'r2',name:'R2'});
   N.add('pc',{id:'a',cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'}});N.add('pc',{id:'b',cfg:{ip:'192.168.2.10',mask:'255.255.255.0',gw:'192.168.2.254'}});
   N.link('r1','Se0/0/0','r2','Se0/0/0');N.link('a','Fa0','r1','Gi0/0');N.link('b','Fa0','r2','Gi0/0');
   ios(N,'r1',['en','conf t','int g0/0','ip add 192.168.1.254 255.255.255.0','no sh','int s0/0/0','ip add 10.0.0.1 255.255.255.252',...(clock?['clock rate 64000']:[]),'no sh','end']);
   ios(N,'r2',['en','conf t','int g0/0','ip add 192.168.2.254 255.255.255.0','no sh','int s0/0/0','ip add 10.0.0.2 255.255.255.252','no sh','end']);N.refresh();return N};
  N=wan(false);x=ios(N,'r1',['sh ip int br']);ok('série sans clock rate : up / down',/Serial0\/0\/0\s+10\.0\.0\.1\s+YES manual up\s+down/.test(x.out),x.out);
  x=ios(N,'r1',['sh controllers serial 0/0/0']);ok('show controllers : DCE sans horloge',/DCE V\.35, no clock/.test(x.out),x.out);
  x=ios(N,'r2',['conf t','int s0/0/0','clock rate 64000','end']);ok('clock rate côté DTE : refus',/applies only to DCE/.test(x.out),x.out);
  N=wan();r=cmd(N,'a','ping 192.168.2.10');ok('sans route : Destination net unreachable',/Destination net unreachable/.test(r.out),r.out);
  x=ios(N,'r1',['ping 192.168.2.10']);ok('ping IOS sans route : 0 percent',/Success rate is 0 percent/.test(x.out),x.out);
  ios(N,'r1',['conf t','ip route 192.168.2.0 255.255.255.0 10.0.0.2','end']);ios(N,'r2',['conf t','ip route 0.0.0.0 0.0.0.0 s0/0/0','end']);
  r=cmd(N,'a','ping 192.168.2.10');r=cmd(N,'a','ping 192.168.2.10');ok('routes statiques : ping de LAN à LAN',reply(r.out)===4&&/TTL=126/.test(r.out),r.out);
  r=cmd(N,'a','tracert 192.168.2.10');ok('tracert : 3 sauts',/ 1 .*192\.168\.1\.254/.test(r.out)&&/ 2 .*10\.0\.0\.2/.test(r.out)&&/ 3 .*192\.168\.2\.10/.test(r.out),r.out);
  x=ios(N,'r1',['sh ip route']);ok('show ip route : S et C',/S     192\.168\.2\.0\/24 \[1\/0\] via 10\.0\.0\.2/.test(x.out)&&/Gateway of last resort is not set/.test(x.out)&&/      10\.0\.0\.0\/8 is variably subnetted, 2 subnets, 2 masks\nC        10\.0\.0\.0\/30 is directly connected, Serial0\/0\/0\nL        10\.0\.0\.1\/32 is directly connected, Serial0\/0\/0/.test(x.out),x.out);
  x=ios(N,'r2',['sh ip route']);ok('route par défaut : Gateway of last resort',/Gateway of last resort is 0\.0\.0\.0 to network 0\.0\.0\.0/.test(x.out)&&/S\*    0\.0\.0\.0\/0 is directly connected, Serial0\/0\/0/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','ip route 192.168.2.1 255.255.255.0 10.0.0.2','ip route 1.1.1.0 255.255.255.0 10.0.0.1','end']);ok('ip route : erreurs (masque, prochain saut)',/Inconsistent address and mask/.test(x.out)&&/it's this router/.test(x.out),x.out);
  x=ios(N,'r1',['sh run']);ok('running-config : ip route',/ip route 192\.168\.2\.0 255\.255\.255\.0 10\.0\.0\.2/.test(x.out)&&/clock rate 64000/.test(x.out),x.out);
  ios(N,'r1',['conf t','int s0/0/0','shut','end']);N.refresh();x=ios(N,'r1',['sh ip route']);ok('interface éteinte : route statique retirée',!/192\.168\.2\.0/.test(x.out),x.out);
  /* RIP v2 sur 3 routeurs */
  const line3=()=>{const N=new Net();['r1','r2','r3'].forEach(k=>N.add('router',{id:k,name:k.toUpperCase()}));
   N.add('pc',{id:'a',cfg:{ip:'172.16.1.10',mask:'255.255.255.0',gw:'172.16.1.254'}});N.add('pc',{id:'c',cfg:{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.254'}});
   N.link('r1','Gi0/1','r2','Gi0/1');N.link('r2','Gi0/2','r3','Gi0/2');N.link('a','Fa0','r1','Gi0/0');N.link('c','Fa0','r3','Gi0/0');
   ios(N,'r1',['en','conf t','int g0/0','ip add 172.16.1.254 255.255.255.0','no sh','int g0/1','ip add 10.0.12.1 255.255.255.0','no sh','end']);
   ios(N,'r2',['en','conf t','int g0/1','ip add 10.0.12.2 255.255.255.0','no sh','int g0/2','ip add 10.0.23.2 255.255.255.0','no sh','end']);
   ios(N,'r3',['en','conf t','int g0/0','ip add 192.168.3.254 255.255.255.0','no sh','int g0/2','ip add 10.0.23.3 255.255.255.0','no sh','end']);N.refresh();return N};
  const rip=(N,id,nets,extra=[])=>ios(N,id,['conf t','router rip','version 2',...nets.map(n=>'network '+n),...extra,'end']);
  N=line3();rip(N,'r1',['172.16.0.0','10.0.0.0'],['no auto-summary']);rip(N,'r2',['10.0.0.0'],['no auto-summary']);rip(N,'r3',['192.168.3.0','10.0.0.0'],['no auto-summary']);N.run(2000);
  x=ios(N,'r1',['sh ip route']);ok('RIP : R1 apprend 192.168.3.0 à 2 sauts',/R     192\.168\.3\.0\/24 \[120\/2\] via 10\.0\.12\.2, \d\d:\d\d:\d\d, GigabitEthernet0\/1/.test(x.out)&&/R        10\.0\.23\.0\/24 \[120\/1\]/.test(x.out),x.out);
  r=cmd(N,'a','ping 192.168.3.10');r=cmd(N,'a','ping 192.168.3.10');ok('RIP : ping de bout en bout',reply(r.out)===4&&/TTL=125/.test(r.out),r.out);
  x=ios(N,'r1',['sh ip protocols']);ok('show ip protocols',/Routing Protocol is "rip"/.test(x.out)&&/send version 2, receive 2/.test(x.out)&&/Automatic network summarization is not in effect/.test(x.out)&&/\t10\.0\.12\.2\s+120/.test(x.out),x.out);
  x=ios(N,'r1',['sh run']);ok('running-config : router rip',/router rip\n version 2\n network 10\.0\.0\.0\n network 172\.16\.0\.0\n no auto-summary/.test(x.out),x.out);
  ok('RIP : mises à jour envoyées en multicast',N.trace.some(t=>t.f.type==='rip'&&t.f.dst==='0100.5e00.0009'));
  N.run(65000);x=ios(N,'r1',['sh ip route rip']);ok('RIP : routes rafraîchies (30 s)',/192\.168\.3\.0\/24 \[120\/2\] via 10\.0\.12\.2, 00:00:[0-3]\d/.test(x.out),x.out);
  ios(N,'r3',['conf t','int g0/0','shut','end']);N.refresh();N.run(1000);x=ios(N,'r1',['sh ip route']);ok('RIP : réseau éteint → retiré tout de suite (mise à jour déclenchée)',!/R     192\.168\.3\.0/.test(x.out),x.out);
  ios(N,'r3',['conf t','int g0/0','no shut','end']);N.refresh();N.run(1000);x=ios(N,'r1',['sh ip route']);ok('RIP : réseau rallumé → réappris',/R     192\.168\.3\.0/.test(x.out),x.out);
  /* auto-summary, passive-interface, versions, route par défaut */
  N=line3();rip(N,'r1',['172.16.0.0','10.0.0.0']);rip(N,'r2',['10.0.0.0']);N.run(2000);x=ios(N,'r2',['sh ip route']);
  ok('RIP auto-summary : 172.16.1.0/24 annoncé comme 172.16.0.0/16',/R     172\.16\.0\.0\/16 \[120\/1\]/.test(x.out),x.out);
  N=line3();rip(N,'r1',['172.16.0.0','10.0.0.0'],['passive-interface g0/1']);rip(N,'r2',['10.0.0.0']);N.run(2000);x=ios(N,'r2',['sh ip route']);
  ok('passive-interface vers le voisin : rien n’est appris',!/172\.16/.test(x.out),x.out);
  N=line3();ios(N,'r1',['conf t','router rip','network 172.16.0.0','network 10.0.0.0','end']);rip(N,'r2',['10.0.0.0']);N.run(2000);x=ios(N,'r2',['sh ip route']);
  ok('RIP v1 reçu par un routeur v2 : ignoré',!/172\.16/.test(x.out),x.out);
  N=line3();rip(N,'r1',['172.16.0.0','10.0.0.0'],['no auto-summary']);rip(N,'r2',['10.0.0.0']);rip(N,'r3',['10.0.0.0'],['default-information originate']);ios(N,'r3',['conf t','ip route 0.0.0.0 0.0.0.0 g0/0','end']);N.run(2000);
  x=ios(N,'r1',['sh ip route']);ok('default-information originate : R* chez R1',/R\*    0\.0\.0\.0\/0 \[120\/2\] via 10\.0\.12\.2/.test(x.out)&&/Gateway of last resort is 10\.0\.12\.2/.test(x.out),x.out);
  /* sauvegarde et reload d'un routeur */
  N=wan();x=ios(N,'r1',['copy run start','reload'],['','']);N.run(3000);ok('routeur : reload garde la config sauvegardée',S.ROLES.router.ifc(N.devs.r1,'Se0/0/0').ip==='10.0.0.1'&&N.devs.r1.cfg.start,x.out);
  ok('routeur : config gardée dans le JSON',(()=>{const N2=Net.from(JSON.parse(JSON.stringify(N.toJSON())));return S.ROLES.router.ifc(N2.devs.r1,'Gi0/0').ip==='192.168.1.254'&&!S.ROLES.router.ifc(N2.devs.r1,'Gi0/0').shut})());
  x=ios(N,'r1',['conf t','vlan 10']);ok('routeur : vlan refusé + explication',/Invalid input/.test(x.out)&&/switch/.test(x.res[1].fr),x.out+x.res[1].fr);
  x=ios(N,'r1',['end','show vlan brief']);ok('routeur : show vlan refusé',/Invalid input/.test(x.out),x.out);

  /* ===== étape 4 : OSPF, DHCP, relais, DNS ===== */
  const ospf=(N,id,nets,extra=[])=>ios(N,id,['conf t','router ospf 1',...extra,...nets.map(n=>'network '+n),'end']);
  N=line3();ospf(N,'r1',['172.16.1.0 0.0.0.255 area 0','10.0.12.0 0.0.0.255 area 0']);ospf(N,'r2',['10.0.0.0 0.255.255.255 area 0']);ospf(N,'r3',['192.168.3.0 0.0.0.255 area 0','10.0.23.0 0.0.0.255 area 0']);
  N.run(60000);{const nb=Object.values(N.devs.r1.ospf.nb)[0],t0=N.devs.r1.ospf.ifs['Gi0/1'].up;ok('OSPF Ethernet : FULL seulement après l’attente de 40 s (élection DR/BDR)',nb&&nb.full-t0>=35000&&nb.full-t0<=55000,nb&&(nb.full-t0))}
  ok('OSPF : Hello envoyés en multicast 224.0.0.5',N.trace.some(t=>t.f.type==='ospf'&&t.f.dst==='0100.5e00.0005'));
  x=ios(N,'r1',['sh ip ospf neighbor']);ok('OSPF : voisin FULL avec DR/BDR',/10\.0\.23\.2\s+1   FULL\/(DR|BDR)\s+00:00:[0-4]\d    10\.0\.12\.2\s+GigabitEthernet0\/1/.test(x.out),x.out);
  
  x=ios(N,'r1',['sh ip route']);ok('OSPF : route O avec coût 3',/O     192\.168\.3\.0\/24 \[110\/3\] via 10\.0\.12\.2, \d\d:\d\d:\d\d, GigabitEthernet0\/1/.test(x.out),x.out);
  r=cmd(N,'a','ping 192.168.3.10',6000);r=cmd(N,'a','ping 192.168.3.10',6000);ok('OSPF : ping de bout en bout',reply(r.out)===4&&/TTL=125/.test(r.out),r.out);
  x=ios(N,'r1',['sh ip protocols']);ok('show ip protocols : OSPF et router-id = plus grande adresse',/Routing Protocol is "ospf 1"/.test(x.out)&&/Router ID 172\.16\.1\.254/.test(x.out)&&/172\.16\.1\.0 0\.0\.0\.255 area 0/.test(x.out),x.out);
  x=ios(N,'r1',['sh ip ospf interface brief']);ok('show ip ospf interface brief',/Gi0\/1\s+1\s+0\s+10\.0\.12\.1\/24\s+1\s+(DR|BDR)\s+1\/1/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','router ospf 1','router-id 1.1.1.1','end']);ok('router-id changé : message « clear ip ospf process »',/Reload or use "clear ip ospf process"/.test(x.out),x.out);
  x=ios(N,'r1',['clear ip ospf process','sh ip protocols'],['yes']);ok('clear ip ospf process : nouveau router-id',/Router ID 1\.1\.1\.1/.test(x.out),x.out);
  x=ios(N,'r1',['sh run']);ok('running-config : router ospf',/router ospf 1\n router-id 1\.1\.1\.1\n log-adjacency-changes\n network 172\.16\.1\.0 0\.0\.0\.255 area 0\n network 10\.0\.12\.0 0\.0\.0\.255 area 0/.test(x.out),x.out);
  ios(N,'r3',['conf t','int g0/0','shut','end']);N.refresh();N.run(500);x=ios(N,'r1',['sh ip route ospf']);ok('OSPF : réseau éteint → route retirée',!/192\.168\.3\.0/.test(x.out),x.out);
  /* zone différente, loopback, passive, coût série, route par défaut */
  N=line3();ospf(N,'r1',['10.0.12.0 0.0.0.255 area 0']);ospf(N,'r2',['10.0.12.0 0.0.0.255 area 1']);N.run(60000);x=ios(N,'r1',['sh ip ospf neighbor']);
  ok('OSPF : zones différentes → pas de voisin',!/10\.0\.12\.2/.test(x.out),x.out);
  N=line3();ios(N,'r1',['conf t','int lo0','ip add 1.1.1.1 255.255.255.255','end']);x=ios(N,'r1',['sh ip int br']);ok('loopback : up/up sans câble',/Loopback0\s+1\.1\.1\.1\s+YES manual up\s+up/.test(x.out),x.out);
  ospf(N,'r1',['10.0.12.0 0.0.0.255 area 0','1.1.1.1 0.0.0.0 area 0','172.16.1.0 0.0.0.255 area 0'],['passive-interface g0/0']);ospf(N,'r2',['10.0.12.0 0.0.0.255 area 0']);N.run(60000);
  x=ios(N,'r1',['sh ip protocols']);ok('router-id = adresse de la loopback',/Router ID 1\.1\.1\.1/.test(x.out)&&/Passive Interface\(s\):\n    GigabitEthernet0\/0/.test(x.out),x.out);
  x=ios(N,'r2',['sh ip route']);ok('loopback annoncée en /32 + réseau passif annoncé',/O        1\.1\.1\.1\/32 \[110\/2\]/.test(x.out)||/O     1\.1\.1\.1\/32 \[110\/2\]/.test(x.out),x.out);ok('réseau d’une interface passive annoncé',/172\.16\.1\.0\/24 \[110\/2\]/.test(x.out),x.out);
  ok('passive-interface : aucun Hello vers les PC',!N.trace.some(t=>t.f.type==='ospf'&&t.to.d==='a'));
  N=wan();ospf(N,'r1',['192.168.1.0 0.0.0.255 area 0','10.0.0.0 0.0.0.3 area 0']);ospf(N,'r2',['192.168.2.0 0.0.0.255 area 0','10.0.0.0 0.0.0.3 area 0'],['default-information originate']);ios(N,'r2',['conf t','ip route 0.0.0.0 0.0.0.0 g0/0','end']);N.run(1500);
  x=ios(N,'r1',['sh ip ospf neighbor']);ok('OSPF série : FULL tout de suite, sans DR',/FULL\/  -/.test(x.out)&&/Serial0\/0\/0/.test(x.out),x.out);
  x=ios(N,'r1',['sh ip route']);ok('OSPF série : coût 64 + 1 = 65',/O     192\.168\.2\.0\/24 \[110\/65\] via 10\.0\.0\.2/.test(x.out),x.out);
  ok('default-information originate : O*E2',/O\*E2  0\.0\.0\.0\/0 \[110\/1\] via 10\.0\.0\.2/.test(x.out)&&/Gateway of last resort is 10\.0\.0\.2/.test(x.out),x.out);
  ios(N,'r1',['conf t','int s0/0/0','ip ospf cost 10','end']);N.refresh();x=ios(N,'r1',['sh ip route ospf']);ok('ip ospf cost : coût imposé',/\[110\/11\]/.test(x.out),x.out);
  /* DHCP sur le routeur */
  const dlan=()=>{const N=new Net();N.add('router',{id:'r1',name:'R1'});N.add('switch',{id:'sw'});N.add('pc',{id:'a',cfg:{dhcp:true}});N.add('pc',{id:'b',cfg:{dhcp:true}});
   N.link('r1','Gi0/0','sw','Gi0/1');N.link('a','Fa0','sw','Fa0/1');N.link('b','Fa0','sw','Fa0/2');ios(N,'r1',['en','conf t','int g0/0','ip add 192.168.1.1 255.255.255.0','no sh','end']);return N};
  N=dlan();N.refresh();N.run(8000);r=cmd(N,'a','ipconfig');ok('sans serveur DHCP : adresse APIPA 169.254',/Autoconfiguration IPv4 Address\. \. : 169\.254\.\d+\.\d+/.test(r.out)&&/255\.255\.0\.0/.test(r.out),r.out);
  N=dlan();x=ios(N,'r1',['conf t','ip dhcp excluded-address 192.168.1.1 192.168.1.10','ip dhcp pool LAN','network 192.168.1.0 255.255.255.0','default-router 192.168.1.1','dns-server 192.168.1.50','domain-name tssr.lan','end']);
  ok('ip dhcp pool : mode dhcp-config',/\(dhcp-config\)#default-router/.test(x.out),x.out);
  N.refresh();cmd(N,'b','ipconfig /renew');r=cmd(N,'a','ipconfig /renew');r=cmd(N,'a','ipconfig /all');ok('DHCP : le PC reçoit 192.168.1.11 (après les exclues)',/DHCP Enabled\. \. \. \. \. \. \. \. \. \. \. : Yes/.test(r.out)&&/IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.1[12]/.test(r.out)&&/Default Gateway \. \. \. \. \. \. \. \. \. : 192\.168\.1\.1$/m.test(r.out)&&/DHCP Server \. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.1/.test(r.out)&&/DNS Servers \. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.50/.test(r.out),r.out);
  ok('DHCP : échange DISCOVER / OFFER / REQUEST / ACK',['DISCOVER','OFFER','REQUEST','ACK'].every(o=>N.trace.some(t=>t.f.ip&&t.f.ip.udp&&t.f.ip.udp.dhcp&&t.f.ip.udp.dhcp.op===o)));
  x=ios(N,'r1',['sh ip dhcp binding']);ok('show ip dhcp binding : 2 baux',(x.out.match(/192\.168\.1\.1[12]\s/g)||[]).length===2&&/Automatic/.test(x.out),x.out);
  r=cmd(N,'a','ping 192.168.1.1');ok('PC en DHCP : ping de la passerelle',reply(r.out)>=3,r.out);
  r=cmd(N,'a','ipconfig /release');ok('ipconfig /release : plus d’adresse',!/IPv4 Address/.test(r.out),r.out);
  r=cmd(N,'a','ipconfig /renew');ok('ipconfig /renew : adresse retrouvée',/IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 192\.168\.1\.1\d/.test(r.out),r.out);
  r=cmd(N,'b','ipconfig /renew');x=ios(N,'r1',['sh run']);ok('running-config : excluded-address et pool',/ip dhcp excluded-address 192\.168\.1\.1 192\.168\.1\.10\n!\nip dhcp pool LAN\n network 192\.168\.1\.0 255\.255\.255\.0\n default-router 192\.168\.1\.1\n dns-server 192\.168\.1\.50\n domain-name tssr\.lan/.test(x.out),x.out);
  r=cmd(N,'a','ping 10.9.9.9');N2=wan();r=cmd(N2,'a','ipconfig /renew');ok('ipconfig /renew avec une adresse fixe : refus',/no adapter is in the state permissible/.test(r.out),r.out);
  /* agent de relais */
  const relay=helper=>{const N=new Net();N.add('router',{id:'r1',name:'R1'});N.add('router',{id:'r2',name:'R2'});N.add('pc',{id:'a',cfg:{dhcp:true}});
   N.link('r1','Gi0/1','r2','Gi0/1');N.link('a','Fa0','r1','Gi0/0');
   ios(N,'r1',['en','conf t','int g0/0','ip add 192.168.10.1 255.255.255.0',...(helper?['ip helper-address 10.0.0.2']:[]),'no sh','int g0/1','ip add 10.0.0.1 255.255.255.252','no sh','end']);
   ios(N,'r2',['en','conf t','int g0/1','ip add 10.0.0.2 255.255.255.252','no sh','ip route 192.168.10.0 255.255.255.0 10.0.0.1','ip dhcp excluded-address 192.168.10.1','ip dhcp pool L10','network 192.168.10.0 255.255.255.0','default-router 192.168.10.1','end']);N.refresh();cmd(N,'a','ipconfig /renew');return N};
  N=relay(false);r=cmd(N,'a','ipconfig');ok('serveur DHCP dans un autre réseau, sans relais : APIPA',/169\.254\./.test(r.out),r.out);
  N=relay(true);r=cmd(N,'a','ipconfig');ok('ip helper-address : le PC reçoit 192.168.10.2 par le relais',/IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 192\.168\.10\.2/.test(r.out)&&/Default Gateway \. \. \. \. \. \. \. \. \. : 192\.168\.10\.1/.test(r.out),r.out);
  ok('relais : la demande part en unicast vers le serveur',N.trace.some(t=>t.f.ip&&t.f.ip.udp&&t.f.ip.udp.dhcp&&t.f.ip.dst===S.ip.n('10.0.0.2')&&t.f.ip.udp.dhcp.gi===S.ip.n('192.168.10.1')));
  x=ios(N,'r1',['sh run']);ok('running-config : ip helper-address',/interface GigabitEthernet0\/0\n ip address 192\.168\.10\.1 255\.255\.255\.0\n ip helper-address 10\.0\.0\.2/.test(x.out),x.out);
  /* serveur DHCP et DNS (machine serveur) */
  N=new Net();N.add('switch',{id:'sw'});N.add('server',{id:'s',name:'SRV',cfg:{ip:'192.168.1.50',mask:'255.255.255.0',gw:'192.168.1.1',svc:{dhcp:{on:true,pools:[{name:'serverPool',start:'192.168.1.100',mask:'255.255.255.0',gw:'192.168.1.1',dns:'192.168.1.50',max:20}]},dns:{on:true,recs:[{n:'www.tssr.lan',a:'192.168.1.50'}]}}}});
  N.add('pc',{id:'a',cfg:{dhcp:true}});N.link('s','Fa0','sw','Fa0/1');N.link('a','Fa0','sw','Fa0/2');N.refresh();N.run(3000);
  r=cmd(N,'a','ipconfig');ok('serveur DHCP (machine) : le PC reçoit 192.168.1.100',/192\.168\.1\.100/.test(r.out),r.out);
  r=cmd(N,'a','nslookup www.tssr.lan');ok('nslookup : nom → adresse',/Name:    www\.tssr\.lan\nAddress:  192\.168\.1\.50/.test(r.out),r.out);
  r=cmd(N,'a','nslookup inconnu.tssr.lan');ok('nslookup : nom inconnu',/Non-existent domain/.test(r.out),r.out);
  r=cmd(N,'a','ping www.tssr.lan');ok('ping par le nom',/Pinging www\.tssr\.lan \[192\.168\.1\.50\] with 32 bytes/.test(r.out)&&reply(r.out)>=3,r.out);
  N.devs.s.cfg.svc.dns.on=false;r=cmd(N,'a','ping www.tssr.lan');ok('DNS coupé : nom introuvable',/could not find host www\.tssr\.lan/.test(r.out),r.out);
  /* switch N3 : serveur DHCP pour un VLAN */
  N=new Net();N.add('mls',{id:'m',name:'SW3'});N.add('pc',{id:'a',cfg:{dhcp:true}});N.link('a','Fa0','m','Fa0/1');
  ios(N,'m',['en','conf t','ip routing','vlan 10','int fa0/1','sw mo acc','sw acc vl 10','int vlan 10','ip add 10.10.0.254 255.255.255.0','no sh','ip dhcp pool V10','network 10.10.0.0 255.255.255.0','default-router 10.10.0.254','end']);N.refresh();cmd(N,'a','ipconfig /renew');
  r=cmd(N,'a','ipconfig');ok('switch N3 : DHCP pour le VLAN 10',/IPv4 Address\. \. \. \. \. \. \. \. \. \. \. : 10\.10\.0\.1$/m.test(r.out),r.out);
  x=ios(N,'m',['conf t','int vlan 10','ip helper-address 10.20.0.5','end','sh run']);ok('switch N3 : ip helper-address sur une interface VLAN',/interface Vlan10\n ip address 10\.10\.0\.254 255\.255\.255\.0\n ip helper-address 10\.20\.0\.5/.test(x.out),x.out);
  x=ios(N2,'r1',['conf t','router ospf 1','network 10.0.0.0 0.0.0.3 area 0','router-id 9.9.9.9','end','show ip ospf']);ok('show ip ospf : processus',/Routing Process "ospf 1" with ID/.test(x.out),x.out);

 /* câbles : droit / croisé / série / console (cours Le câblage réseau, p. 11) */
 {const C=S.cableFor,M=new Net();const p=M.add('pc',{id:'p'}),q=M.add('pc',{id:'q'}),w=M.add('switch',{id:'w'}),w2=M.add('switch',{id:'w2'}),r1=M.add('router',{id:'r1'}),r2=M.add('router',{id:'r2'}),m=M.add('mls',{id:'m'}),sv=M.add('server',{id:'sv'});
  ok('câble : PC–switch droit, switch–switch croisé',C(p,w)==='straight'&&C(w,w2)==='cross'&&C(w,m)==='cross'&&C(sv,w)==='straight');
  ok('câble : routeur–switch droit, routeur–routeur croisé, routeur–PC croisé, PC–PC croisé',C(r1,w)==='straight'&&C(r1,r2)==='cross'&&C(r1,p)==='cross'&&C(p,q)==='cross');
  ok('câble : série entre ports Se',C(r1,r2,'Se0/0/0')==='serial');
  let l=M.link('p','Fa0','w','Fa0/1');ok('câble auto = le bon (droit)',l.kind==='straight'&&M.portUp('p','Fa0'));
  l=M.link('w','Gi0/1','w2','Gi0/1',{kind:'straight'});ok('mauvais câble (droit entre 2 switchs) : lien éteint',l&&l.kind==='straight'&&!M.cableOk(l)&&!M.portUp('w','Gi0/1'));
  M.setKind(l.id,'cross');ok('croisé mis : lien allumé',M.portUp('w','Gi0/1'));
  ok('câble série refusé entre ports Ethernet',!M.link('q','Fa0','w','Fa0/2',{kind:'serial'}));
  const sj=JSON.stringify(M.toJSON());ok('type de câble gardé dans le projet',Net.from(JSON.parse(sj)).links.every((x,i)=>x.kind===M.links[i].kind));
  ok('console : PC → routeur',!!M.conLink('q','r1')&&M.conOf('r1').pc==='q');
  ok('console : refusée entre deux PC ou en double',!M.conLink('p','sv')&&!M.conLink('q','w'));
  ok('console : inversée (routeur puis PC) acceptée',!!M.conLink('w2','p')&&M.conOf('p').dev==='w2');
  ok('console : gardée dans le projet',Net.from(JSON.parse(JSON.stringify(M.toJSON()))).cons.length===2);
  /* ping à travers un mauvais câble : rien ne passe */
  const K=new Net();K.add('pc',{id:'a',cfg:{ip:'10.0.0.1',mask:'255.255.255.0'}});K.add('pc',{id:'b',cfg:{ip:'10.0.0.2',mask:'255.255.255.0'}});K.link('a','Fa0','b','Fa0',{kind:'straight'});
  r=cmd(K,'a','ping 10.0.0.2');ok('PC–PC en câble droit : ping échoue',!/Reply from/.test(r.out),r.out);
  K.setKind(K.links[0].id,'cross');r=cmd(K,'a','ping 10.0.0.2');ok('PC–PC en câble croisé : ping OK',/Reply from 10\.0\.0\.2/.test(r.out),r.out)}

 /* étape 5 : STP */
 {const M=new Net();['a','b','c'].forEach(k=>M.add('switch',{id:k,name:'S'+k.toUpperCase()}));
  M.link('a','Gi0/1','b','Gi0/1');M.link('b','Gi0/2','c','Gi0/2');M.link('c','Gi0/1','a','Gi0/2');
  M.add('pc',{id:'p1',cfg:{ip:'10.0.0.1',mask:'255.255.255.0'}});M.add('pc',{id:'p2',cfg:{ip:'10.0.0.2',mask:'255.255.255.0'}});M.link('p1','Fa0','a','Fa0/1');M.link('p2','Fa0','c','Fa0/1');
  const devs=['a','b','c'].map(k=>M.devs[k]),root=devs.slice().sort((x,y)=>x.cpu<y.cpu?-1:1)[0];
  ok('STP : pont racine = plus petite adresse MAC',devs.every(d=>d.stp[1].rootDev===root.id));
  const roles=devs.flatMap(d=>Object.entries(d.stp[1].ports).filter(([p])=>p.startsWith('Gi')).map(([,P])=>P.role));
  ok('STP : triangle → 1 port Altn bloqué, 2 Root, 3 Desg',roles.filter(r=>r==='Altn').length===1&&roles.filter(r=>r==='Root').length===2&&roles.filter(r=>r==='Desg').length===3,roles.join(','));
  let r=cmd(M,'p1','ping 10.0.0.2');ok('STP : ping à travers le triangle, sans tempête',/Reply from 10\.0\.0\.2/.test(r.out)&&!M.loop,r.out);
  let x=ios(M,'b',['en','sh spanning-tree']);ok('show spanning-tree : format',/VLAN0001\n  Spanning tree enabled protocol ieee\n  Root ID    Priority    32769/.test(x.out)&&/Interface        Role Sts Cost      Prio\.Nbr Type/.test(x.out)&&/Gi0\/1 +(Root|Desg|Altn) (FWD|BLK) 4 +128\.25 +P2p/.test(x.out),x.out);
  x=ios(M,'b',['conf t','spanning-tree vlan 1 priority 4097']);ok('priorité STP non multiple de 4096 refusée',/increments of 4096/.test(x.out),x.out);
  x=ios(M,'b',['spanning-tree vlan 1 root primary','end','sh spanning-tree vlan 1']);ok('root primary : SB devient la racine',/This bridge is the root/.test(x.out)&&/Priority    24577/.test(x.out)&&devs.every(d=>d.stp[1].rootDev==='b'),x.out);
  x=ios(M,'b',['sh run']);ok('running-config : spanning-tree vlan 1 priority',/spanning-tree mode pvst\nspanning-tree extend system-id\nspanning-tree vlan 1 priority 24576/.test(x.out),x.out);
  ok('STP : le port bloqué est maintenant entre SA et SC',['a','c'].some(k=>Object.values(M.devs[k].stp[1].ports).some(P=>P.role==='Altn'))&&!Object.values(M.devs.b.stp[1].ports).some(P=>P.role==='Altn'));
  x=ios(M,'a',['en','conf t','int gi0/1','spanning-tree cost 100','end']);ok('spanning-tree cost : le chemin change',M.devs.a.stp[1].rp==='Gi0/2',M.devs.a.stp[1].rp);
  /* minuteries : 30 s avant forwarding */
  M.stpDelay=true;M.add('pc',{id:'p3',cfg:{ip:'10.0.0.3',mask:'255.255.255.0'}});M.link('p3','Fa0','b','Fa0/5');
  ok('STP : port neuf en listening',S.STP.st(M.devs.b,'Fa0/5',1)==='LIS');M.run(16000);ok('STP : learning après 15 s',S.STP.st(M.devs.b,'Fa0/5',1)==='LRN');M.run(15000);ok('STP : forwarding après 30 s',S.STP.st(M.devs.b,'Fa0/5',1)==='FWD');
  M.add('pc',{id:'p4'});ios(M,'b',['conf t','int fa0/6','spanning-tree portfast','end']);M.link('p4','Fa0','b','Fa0/6');ok('portfast : forwarding tout de suite',S.STP.st(M.devs.b,'Fa0/6',1)==='FWD');
  ios(M,'c',['en','conf t','spanning-tree mode rapid-pvst','end']);M.add('pc',{id:'p5'});M.link('p5','Fa0','c','Fa0/7');ok('rapid-pvst : forwarding tout de suite',S.STP.st(M.devs.c,'Fa0/7',1)==='FWD');
  x=ios(M,'c',['sh spanning-tree']);ok('rapid-pvst : protocole rstp',/enabled protocol rstp/.test(x.out),x.out);
  /* BPDU Guard */
  M.unlink(M.links.find(l=>l.a.d==='p4'||l.b.d==='p4').id);ios(M,'b',['conf t','int fa0/6','spanning-tree bpduguard enable','end']);M.add('switch',{id:'d'});M.link('d','Fa0/1','b','Fa0/6');M.run(100);
  x=ios(M,'b',['sh int status']);ok('BPDU Guard : port err-disabled',/Fa0\/6 +\S* *err-disabled/.test(x.out)&&!M.portUp('b','Fa0/6'),x.out.split('\n').find(l=>l.startsWith('Fa0/6')));
  ok('BPDU Guard : message console',M.devs.b.con.some(m=>/BLOCK_BPDUGUARD/.test(m)));
  x=ios(M,'b',['sh run']);ok('running-config : bpduguard',/ spanning-tree portfast\n spanning-tree bpduguard enable/.test(x.out),x.out)}
 /* étape 5 : HSRP */
 {const M=new Net();M.add('router',{id:'r1',name:'R1'});M.add('router',{id:'r2',name:'R2'});M.add('switch',{id:'s'});M.add('pc',{id:'p',cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.254'}});
  M.link('r1','Gi0/0','s','Gi0/1');M.link('r2','Gi0/0','s','Gi0/2');M.link('p','Fa0','s','Fa0/1');
  ios(M,'r1',['en','conf t','int g0/0','ip add 192.168.1.1 255.255.255.0','no sh','standby 1 ip 192.168.1.254','standby 1 priority 110','standby 1 preempt','end']);
  let x=ios(M,'r2',['en','conf t','int g0/0','ip add 192.168.1.2 255.255.255.0','no sh','standby 1 ip 192.168.1.254','end']);M.run(60000);
  const st=k=>{const s=Object.values(M.devs[k].hsrp||{})[0];return s&&s.st};
  ok('HSRP : R1 (110) Active, R2 Standby',st('r1')==='Active'&&st('r2')==='Standby',st('r1')+'/'+st('r2'));
  ok('HSRP : messages STATECHANGE',M.devs.r1.con.some(m=>/%HSRP-6-STATECHANGE: GigabitEthernet0\/0 Grp 1 state Standby -> Active/.test(m)),M.devs.r1.con.filter(m=>/HSRP/.test(m)).join(' | '));
  let r=cmd(M,'p','ping 192.168.1.254');ok('HSRP : ping de l\'adresse virtuelle',/Reply from 192\.168\.1\.254/.test(r.out),r.out);
  r=cmd(M,'p','arp -a');ok('HSRP : MAC virtuelle 0000.0c07.ac01 chez le PC',/00-00-0c-07-ac-01/.test(r.out),r.out);
  x=ios(M,'r1',['sh standby brief']);ok('show standby brief',/Gi0\/0 +1 +110 P Active  local +192\.168\.1\.2 +192\.168\.1\.254/.test(x.out),x.out);
  x=ios(M,'r2',['sh standby']);ok('show standby : R2',/State is Standby/.test(x.out)&&/Active router is 192\.168\.1\.1, priority 110/.test(x.out)&&/Virtual IP address is 192\.168\.1\.254/.test(x.out)&&/Hello time 3 sec, hold time 10 sec/.test(x.out),x.out);
  ios(M,'r1',['conf t','int g0/0','shutdown','end']);M.run(15000);ok('HSRP : R1 éteint → R2 Active',st('r2')==='Active',st('r2'));
  M.devs.p.arp={};r=cmd(M,'p','ping 192.168.1.254');ok('HSRP : la passerelle répond toujours (R2)',/Reply from 192\.168\.1\.254/.test(r.out),r.out);
  ios(M,'r1',['conf t','int g0/0','no shutdown','end']);M.run(40000);ok('HSRP : preempt → R1 reprend Active',st('r1')==='Active'&&st('r2')==='Standby',st('r1')+'/'+st('r2'));
  x=ios(M,'r1',['sh run']);ok('running-config : standby',/ standby 1 ip 192\.168\.1\.254\n standby 1 priority 110\n standby 1 preempt/.test(x.out),x.out);
  x=ios(M,'r2',['conf t','int g0/0','standby 2 ip 10.9.9.9']);ok('standby ip hors du réseau refusée',/not within a subnet/.test(x.out),x.out);
  /* sans preempt : R1 ne reprend pas la main */
  ios(M,'r1',['conf t','int g0/0','no standby 1 preempt','shutdown','end']);M.run(15000);ios(M,'r1',['conf t','int g0/0','no shutdown','end']);M.run(40000);
  ok('HSRP sans preempt : R2 reste Active',st('r2')==='Active'&&st('r1')==='Standby',st('r1')+'/'+st('r2'))}

 /* ---------- étape 6 : diagnostic, pings entre tous les PC, labs ---------- */
 if(S.diag&&S.LABS){const LB=id=>S.LABS.find(l=>l.id===id),mkL=id=>Net.from(LB(id).topo()),bad=(id,M)=>LB(id).tasks.map((t,i)=>{try{return t.ok(M)?null:i+1}catch(e){return i+1+'!'+e.message}}).filter(x=>x!=null);
  const HS=(M,id,c)=>Object.assign(M.devs[id].cfg,c);
  ok('labs : 12 labs, topologies valides',S.LABS.filter(l=>!l.mission).length===16&&S.LABS.every(l=>{const M=Net.from(l.topo());return Object.keys(M.devs).length>0}));
  ok('labs : au départ, aucun lab n’est déjà réussi',S.LABS.every(l=>bad(l.id,Net.from(l.topo())).length>0));
  /* diagnostic sur le lab de dépannage 11 */
  let M=mkL('s11');M.run(3000);let F=S.diag(M),has=re=>F.some(f=>re.test(f.t));
  ok('diag : mauvais câble',has(/Mauvais câble entre PC1/),F.map(f=>f.t).join(' | '));
  ok('diag : interface éteinte',has(/R1 Gi0\/1 est éteint/),F.map(f=>f.t).join(' | '));
  ok('diag : passerelle injoignable',has(/PC2 : la passerelle 192\.168\.1\.1 est injoignable/),F.map(f=>f.t).join(' | '));
  ok('diag : masque différent du routeur',has(/PC3 : masque \/16/),F.map(f=>f.t).join(' | '));
  ok('diag : bloquants en premier',F[0].lvl==='ko');
  let P=S.pingAll(M);ok('pings entre tous : PC1 échoue (câble)',P.R.some(r=>r.a==='p1'&&!r.ok)&&P.hosts.length===4);
  /* corrections */
  const l1=M.links.find(l=>l.a.d==='p1'||l.b.d==='p1');M.setKind(l1.id,'straight');ios(M,'r1',['en','conf t','int g0/1','no shut','end']);HS(M,'p2',{gw:'192.168.1.254'});HS(M,'p3',{mask:'255.255.255.0'});M.refresh();M.run(3000);
  for(const p of['p1','p2','p3'])cmd(M,p,'ping 10.10.10.10');
  ok('lab 11 : corrigé → toutes les tâches',bad('s11',M).length===0,bad('s11',M).join(','));
  F=S.diag(M);ok('diag : plus de bloquant après correction',!F.some(f=>f.lvl==='ko'),F.map(f=>f.t).join(' | '));
  P=S.pingAll(M);ok('pings entre tous : tout réussit',P.R.every(r=>r.ok),JSON.stringify(P.R.filter(r=>!r.ok)));
  /* lab 1 */
  M=mkL('s1');M.link('p1','Fa0','sw','Fa0/1');M.link('p2','Fa0','sw','Fa0/2');HS(M,'p1',{ip:'192.168.1.1',mask:'255.255.255.0'});HS(M,'p2',{ip:'192.168.1.2',mask:'255.255.255.0'});M.refresh();cmd(M,'p1','ping 192.168.1.2');
  ok('lab 1 réussi',bad('s1',M).length===0,bad('s1',M).join(','));
  /* lab 2 */
  M=mkL('s2');ios(M,'sw',['en','conf t','hostname SW-COMPTA','enable secret cisco','line console 0','password cisco','login','exit','interface vlan 1','ip address 192.168.1.250 255.255.255.0','no shutdown','exit','ip default-gateway 192.168.1.254','line vty 0 15','password cisco','login','end']);cmd(M,'p1','ping 192.168.1.250');
  ok('lab 2 : non sauvegardé détecté',bad('s2',M).join(',')==='8',bad('s2',M).join(','));
  ok('diag : config non sauvegardée',S.diag(M).some(f=>/non sauvegardée/.test(f.t)));
  ios(M,'sw',['copy run start'],['']);ok('lab 2 réussi',bad('s2',M).length===0,bad('s2',M).join(','));
  /* lab 3 */
  M=mkL('s3');for(const s of['s1','s2'])ios(M,s,['en','conf t','vlan 10','name COMPTA','vlan 20','name RH','int fa0/1','switchport mode access','switchport access vlan 10','int fa0/2','switchport mode access','switchport access vlan 20','int gi0/1','switchport mode trunk','end']);
  M.run(5000);cmd(M,'pa','ping 192.168.10.2');cmd(M,'pb','ping 192.168.20.2');ok('lab 3 réussi',bad('s3',M).length===0,bad('s3',M).join(','));
  /* lab 4 */
  M=mkL('s4');ios(M,'sw1',['en','conf t','int fa0/1','switchport mode access','switchport access vlan 10','int fa0/2','switchport mode access','switchport access vlan 20','int gi0/1','switchport mode trunk','end']);
  ios(M,'r1',['en','conf t','int g0/0','no shut','int g0/0.10','encapsulation dot1Q 10','ip address 192.168.10.254 255.255.255.0','int g0/0.20','encapsulation dot1Q 20','ip address 192.168.20.254 255.255.255.0','end']);M.run(5000);
  cmd(M,'pa','ping 192.168.20.1');ok('lab 4 réussi',bad('s4',M).length===0,bad('s4',M).join(','));
  /* labs 5, 6, 7 : même topologie */
  const base3=M=>{ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.254 255.255.255.0','no shut','int s0/0/0','ip address 10.0.0.1 255.255.255.252','clock rate 64000','no shut','end']);
   ios(M,'r2',['en','conf t','int s0/0/0','ip address 10.0.0.2 255.255.255.252','no shut','int s0/0/1','ip address 10.0.0.5 255.255.255.252','clock rate 64000','no shut','end']);
   ios(M,'r3',['en','conf t','int g0/0','ip address 192.168.3.254 255.255.255.0','no shut','int s0/0/1','ip address 10.0.0.6 255.255.255.252','no shut','end'])};
  M=mkL('s5');base3(M);ok('lab 5 : tâches 1-2 faites, routes manquantes',bad('s5',M).join(',')==='3,4,5,6',bad('s5',M).join(','));
  ok('diag : routes manquantes',S.diag(M).some(f=>/R1 ne sait pas joindre/.test(f.t)),S.diag(M).map(f=>f.t).join(' | '));
  ios(M,'r1',['conf t','ip route 0.0.0.0 0.0.0.0 10.0.0.2','end']);ios(M,'r3',['conf t','ip route 192.168.1.0 255.255.255.0 10.0.0.5','end']);ios(M,'r2',['conf t','ip route 192.168.1.0 255.255.255.0 10.0.0.1','ip route 192.168.3.0 255.255.255.0 10.0.0.6','end']);
  cmd(M,'pa','ping 192.168.3.10');ok('lab 5 réussi',bad('s5',M).length===0,bad('s5',M).join(','));
  M=mkL('s6');base3(M);ios(M,'r1',['conf t','router rip','version 2','no auto-summary','network 192.168.1.0','network 10.0.0.0','passive-interface g0/0','end']);ios(M,'r2',['conf t','router rip','version 2','no auto-summary','network 10.0.0.0','end']);
  ios(M,'r3',['conf t','router rip','version 2','no auto-summary','network 10.0.0.0','network 192.168.3.0','passive-interface g0/0','end']);M.run(60000);cmd(M,'pa','ping 192.168.3.10');ok('lab 6 réussi',bad('s6',M).length===0,bad('s6',M).join(','));
  M=mkL('s7');base3(M);ios(M,'r1',['conf t','router ospf 1','router-id 1.1.1.1','network 192.168.1.0 0.0.0.255 area 0','network 10.0.0.0 0.0.0.3 area 0','end']);ios(M,'r2',['conf t','router ospf 1','router-id 2.2.2.2','network 10.0.0.0 0.0.0.3 area 0','network 10.0.0.4 0.0.0.3 area 0','end']);
  ios(M,'r3',['conf t','router ospf 1','router-id 3.3.3.3','network 10.0.0.4 0.0.0.3 area 0','network 192.168.3.0 0.0.0.255 area 0','end']);for(const r of['r1','r2','r3'])ios(M,r,['clear ip ospf process'],['yes']);M.run(90000);cmd(M,'pa','ping 192.168.3.10');ok('lab 7 réussi',bad('s7',M).length===0,bad('s7',M).join(','));
  /* lab 8 */
  M=mkL('s8');ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','no shut','int g0/1','ip address 10.0.0.1 255.255.255.252','no shut','exit','ip route 172.16.0.0 255.255.255.0 10.0.0.2','end']);
  ios(M,'r2',['en','conf t','int g0/0','ip address 172.16.0.1 255.255.255.0','no shut','int g0/1','ip address 10.0.0.2 255.255.255.252','no shut','exit','ip route 192.168.1.0 255.255.255.0 10.0.0.1','end']);
  M.devs.srv.cfg.svc.dhcp={on:true,pools:[{name:'LAN',start:'192.168.1.100',mask:'255.255.255.0',gw:'192.168.1.1',dns:'172.16.0.10',max:50}]};M.devs.srv.cfg.svc.dns={on:true,recs:[{n:'www.tssr.lan',a:'172.16.0.10'}]};
  M.devs.pa.dh=null;S.DHCPC.start(M,M.devs.pa);M.run(70000);
  ok('diag : relais DHCP manquant expliqué',S.diag(M).some(f=>/PC1 n’a pas reçu/.test(f.t)&&/helper-address/.test(f.w)),S.diag(M).map(f=>f.t+' : '+f.w).join(' | '));
  ios(M,'r1',['conf t','int g0/0','ip helper-address 172.16.0.10','end']);M.devs.pa.dh=null;S.DHCPC.start(M,M.devs.pa);M.run(20000);cmd(M,'pa','ping www.tssr.lan');
  ok('lab 8 réussi',bad('s8',M).length===0,bad('s8',M).join(','));
  /* lab 9 */
  M=mkL('s9');ios(M,'s3',['en','conf t','spanning-tree vlan 1 root primary','spanning-tree mode rapid-pvst','int range fa0/1 - 2','spanning-tree portfast','spanning-tree bpduguard enable','end']);
  for(const s of['s1','s2'])ios(M,s,['en','conf t','spanning-tree mode rapid-pvst','end']);M.run(10000);cmd(M,'pa','ping 192.168.1.11');ok('lab 9 réussi',bad('s9',M).length===0,bad('s9',M).join(','));
  ok('diag : STP signalé en info',S.diag(M).some(f=>f.lvl==='info'&&/STP bloque/.test(f.t)));
  /* lab 10 */
  M=mkL('s10');ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','no shut','standby 1 ip 192.168.1.254','standby 1 priority 110','standby 1 preempt','end']);
  ios(M,'r2',['en','conf t','int g0/0','ip address 192.168.1.2 255.255.255.0','no shut','standby 1 ip 192.168.1.254','end']);M.run(40000);cmd(M,'pa','ping 192.168.1.254');
  ok('lab 10 : tâches 1-5',bad('s10',M).join(',')==='6',bad('s10',M).join(','));
  ios(M,'r1',['conf t','int g0/0','shutdown','end']);M.run(15000);const L10=LB('s10');ok('lab 10 : bascule vers R2',L10.tasks[5].ok(M));
  ios(M,'r1',['conf t','int g0/0','no shutdown','end']);M.run(40000);ok('lab 10 : R1 reprend la main',L10.tasks[6].ok(M));
  /* lab 12 */
  M=mkL('s12');M.run(3000);F=S.diag(M);
  ok('diag : VLAN natif différent',F.some(f=>/VLAN natif différent/.test(f.t)),F.map(f=>f.t).join(' | '));
  ok('diag : VLAN 20 refusé sur le trunk',F.some(f=>/VLAN 20 refusé/.test(f.t)),F.map(f=>f.t).join(' | '));
  ios(M,'s2',['en','conf t','int fa0/1','switchport access vlan 10','int gi0/1','switchport trunk native vlan 1','end']);ios(M,'s1',['en','conf t','int gi0/1','switchport trunk allowed vlan add 20','end']);M.run(5000);
  cmd(M,'pa','ping 192.168.10.2');cmd(M,'pb','ping 192.168.20.2');ok('lab 12 réussi',bad('s12',M).length===0,bad('s12',M).join(','))}

 /* ---------- cartes des routeurs, modèles de switch ---------- */
 if(S.portsOf){let M=new Net();const r1=M.add('router',{id:'r1',name:'R1'}),r2=M.add('router',{id:'r2',name:'R2'});
  ok('routeur : ports par défaut inchangés',Object.keys(r1.ports).join()==='Gi0/0,Gi0/1,Gi0/2,Se0/0/0,Se0/0/1'&&r1.ports['Se0/0/0'].mac===S.macOf('r1',3));
  ios(M,'r1',['en','conf t','hostname R1','int g0/0','ip address 192.168.1.1 255.255.255.0','end','copy run start'],['']);
  ios(M,'r1',['conf t','int g0/1','ip address 192.168.9.1 255.255.255.0','end']);
  let r=M.setHw('r1',{mods:{0:'HWIC-2T',1:'HWIC-2T',2:'HWIC-1GE-SFP'}});M.run(3000);
  ok('carte HWIC-2T en emplacement 1 → Se0/1/0 et Se0/1/1',!!r.ok&&!!r1.ports['Se0/1/0']&&!!r1.ports['Se0/1/1']&&!!r1.ports['Gi0/2/0'],JSON.stringify(r));
  ok('changer de carte = redémarrage : config sauvegardée gardée, non sauvegardée perdue',S.ROLES.router.ifc(r1,'Gi0/0').ip==='192.168.1.1'&&!S.ROLES.router.ifc(r1,'Gi0/1').ip);
  let x=ios(M,'r1',['en','show inventory']);ok('show inventory : cartes',/PID: HWIC-2T/.test(x.out)&&/Slot 0 SubSlot 1/.test(x.out)&&/HWIC-1GE-SFP/.test(x.out)&&/CISCO2911\/K9/.test(x.out),x.out);
  x=ios(M,'r1',['show version']);ok('show version : 4 Gigabit, 4 séries',/4 Gigabit Ethernet interfaces/.test(x.out)&&/4 Low-speed serial/.test(x.out),x.out);
  x=ios(M,'r1',['show ip interface brief']);ok('show ip int brief : Serial0/1/0',/Serial0\/1\/0/.test(x.out)&&/GigabitEthernet0\/2\/0/.test(x.out),x.out);
  M.setHw('r2',{mods:{1:'HWIC-2T'}});M.run(3000);ok('R2 sans carte en emplacement 0',!r2.ports['Se0/0/0']&&!!r2.ports['Se0/1/0']);
  M.link('r1','Se0/1/0','r2','Se0/1/1');
  ios(M,'r1',['conf t','int s0/1/0','ip address 10.1.1.1 255.255.255.252','clock rate 64000','no shut','end']);ios(M,'r2',['en','conf t','int s0/1/1','ip address 10.1.1.2 255.255.255.252','no shut','end']);M.run(5000);
  x=ios(M,'r1',['ping 10.1.1.2']);ok('liaison série sur les nouvelles cartes : ping',/Success rate is (80|100) percent/.test(x.out),x.out);
  r=M.setHw('r1',{mods:{0:'HWIC-2T'}});ok('retirer une carte câblée : refusé',r.err==='cable'&&r.ports.includes('Se0/1/0')&&!!r1.ports['Se0/1/0']);
  const M2=Net.from(M.toJSON());ok('cartes gardées à l’enregistrement',!!M2.devs.r1.ports['Se0/1/0']&&!!M2.devs.r1.ports['Gi0/2/0']&&M2.links.length===1&&M2.devs.r1.ports['Se0/1/0'].mac===r1.ports['Se0/1/0'].mac);
  /* switch 48 ports */
  M=new Net();const sw=M.add('switch',{id:'sw',name:'SW'});M.add('pc',{id:'a',name:'A',cfg:{ip:'192.168.1.1',mask:'255.255.255.0'}});M.add('pc',{id:'b',name:'B',cfg:{ip:'192.168.1.2',mask:'255.255.255.0'}});
  M.link('a','Fa0','sw','Fa0/1');ios(M,'sw',['en','conf t','int fa0/1','switchport access vlan 10','end']);
  r=M.setHw('sw',{model:'2960-48TT'});ok('switch 48 ports : Fa0/48, config gardée',!!r.ok&&Object.keys(sw.ports).length===50&&!!sw.ports['Fa0/48']&&S.ROLES.switch.ifc(sw,'Fa0/1').av===10);
  M.link('b','Fa0','sw','Fa0/48');ios(M,'sw',['conf t','int fa0/48','switchport access vlan 10','end']);M.run(3000);
  x=cmd(M,'a','ping 192.168.1.2');ok('ping via Fa0/48',/Reply from 192\.168\.1\.2/.test(x.out),x.out);
  x=ios(M,'sw',['show version']);ok('show version : 2960-48TT',/Catalyst 2960-48TT/.test(x.out)&&/50 Ethernet interfaces \(48 FastEthernet, 2 GigabitEthernet\)/.test(x.out),x.out);
  r=M.setHw('sw',{model:'2960-24TT'});ok('revenir à 24 ports avec Fa0/48 câblé : refusé',r.err==='cable');
  const m3=M.add('mls',{id:'m',name:'M',cfg:{model:'3560-48PS'}});ok('3560-48PS : Gi0/1 à Gi0/4',!!m3.ports['Gi0/4']&&!!m3.ports['Fa0/48'])}

 /* ---------- étape 7 : correction à partir du texte de Packet Tracer ---------- */
 if(S.PT){const P=S.PT,LB=id=>S.LABS.find(l=>l.id===id);
  /* texte « comme Packet Tracer » produit par le simulateur : prompt + commande + sortie */
  const dump=(M,ids,cmds)=>ids.map(id=>{const d=M.devs[id];if(!d.ios){let o='';Cmd.run(M,d,'ipconfig /all',t=>{o+=t+'\n'},()=>{});M.run(100);return d.name+'\nC:\\>ipconfig /all\n'+o}
   return cmds(d).map(c=>{const x=ios(M,id,[c]);return x.out.replace(/^\n/,'')}).join('\n')}).join('\n');
  ok('PT : noms d’interfaces',P.ifShort('Fas 0/1')==='Fa0/1'&&P.ifShort('GigabitEthernet0/0.10')==='Gi0/0.10'&&P.ifShort('Ser 0/0/0')==='Se0/0/0'&&P.macN('00-01-43-96-A2-B1')==='0001.4396.a2b1');
  ok('PT : lecture CDP',(r=>r.length===1&&r[0].peer==='R2'&&r[0].lp==='Se0/0/0'&&r[0].pp==='Se0/0/1')(P.pCdp(['Device ID    Local Intrfce   Holdtme    Capability   Platform    Port ID','R2           Ser 0/0/0       155            R        C2900       Ser 0/0/1'])));
  ok('PT : lecture ipconfig /all (format Packet Tracer)',(o=>o.ip==='192.168.1.10'&&o.mask==='255.255.255.0'&&o.gw==='192.168.1.1'&&o.mac==='0001.4396.a2b1')(P.pIpc(['FastEthernet0 Connection:(default port)','','   Physical Address................: 0001.4396.A2B1','   IPv4 Address....................: 192.168.1.10','   Subnet Mask.....................: 255.255.255.0','   Default Gateway.................: ::','                                     192.168.1.1'])));
  ok('PT : --More-- retiré, blocs par prompt',(B=>B.length===2&&B[0].dev==='R1'&&B[0].kind==='run'&&B[1].kind==='cdp'&&!B[0].lines.some(l=>/More/.test(l)))(P.split('R1#sh run\nhostname R1\n --More-- \n!\nR1#show cdp neighbors\nx')));
  /* lab 5 fait « dans Packet Tracer » */
  let M=Net.from(LB('s5').topo());const r3=['r1','r2','r3'];
  ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.254 255.255.255.0','no shut','int s0/0/0','ip address 10.0.0.1 255.255.255.252','clock rate 64000','no shut','exit','ip route 0.0.0.0 0.0.0.0 10.0.0.2','end']);
  ios(M,'r2',['en','conf t','int s0/0/0','ip address 10.0.0.2 255.255.255.252','no shut','int s0/0/1','ip address 10.0.0.5 255.255.255.252','clock rate 64000','no shut','exit','ip route 192.168.1.0 255.255.255.0 10.0.0.1','ip route 192.168.3.0 255.255.255.0 10.0.0.6','end']);
  ios(M,'r3',['en','conf t','int g0/0','ip address 192.168.3.254 255.255.255.0','no shut','int s0/0/1','ip address 10.0.0.6 255.255.255.252','no shut','exit','ip route 192.168.1.0 255.255.255.0 10.0.0.5','end']);
  M.run(5000);cmd(M,'pa','ping 192.168.3.10');cmd(M,'pc','ping 192.168.1.10');
  let txt=dump(M,['r1','r2','r3','pa','pc'],d=>['show running-config','show cdp neighbors','show arp']);
  let C=P.correct(txt,LB('s5'));
  ok('PT lab 5 : 5 appareils, 4 câbles reconstruits',C.count===5&&C.links===4,C.count+' / '+C.links+' '+C.notes.join(' | ')+' miss:'+C.miss.join(','));
  ok('PT lab 5 : toutes les tâches justes',C.tasks.every(t=>t.st==='ok'),C.tasks.map(t=>t.st).join(',')+' bad:'+C.bad.join(' | '));
  ok('PT : aucune ligne de config incomprise',C.bad.length===0,C.bad.join(' | '));
  /* même travail avec une route oubliée sur R3 */
  ios(M,'r3',['conf t','no ip route 192.168.1.0 255.255.255.0 10.0.0.5','end']);txt=dump(M,['r1','r2','r3','pa','pc'],d=>['show running-config','show cdp neighbors','show arp']);
  C=P.correct(txt,LB('s5'));ok('PT lab 5 : route oubliée → tâche R3 et ping fausses',C.tasks[3].st==='ko'&&C.tasks[5].st==='ko'&&C.tasks[0].st==='ok',C.tasks.map(t=>t.st).join(','));
  ok('PT : le diagnostic voit la route manquante',S.diag(C.net).some(f=>/R3 ne sait pas joindre/.test(f.t)));
  /* lab 3 : VLAN (noms dans show vlan brief), trunk, PC trouvés par la table MAC */
  M=Net.from(LB('s3').topo());for(const s of['s1','s2'])ios(M,s,['en','conf t','vlan 10','name COMPTA','vlan 20','name RH','int fa0/1','switchport mode access','switchport access vlan 10','int fa0/2','switchport mode access','switchport access vlan 20','int gi0/1','switchport mode trunk','end']);
  M.run(5000);cmd(M,'pa','ping 192.168.10.2');cmd(M,'pb','ping 192.168.20.2');
  txt=dump(M,['s1','s2','pa','pb','pc','pd'],d=>['show running-config','show vlan brief','show cdp neighbors','show mac address-table']);
  C=P.correct(txt,LB('s3'));ok('PT lab 3 : 6 appareils, 5 câbles',C.count===6&&C.links===5,C.count+'/'+C.links+' miss:'+C.miss.join(','));
  ok('PT lab 3 : toutes les tâches justes',C.tasks.every(t=>t.st==='ok'),C.tasks.map(t=>t.st).join(',')+' bad:'+C.bad.join(' | '));
  /* lab 2 : sauvegarde vérifiable seulement avec show startup-config */
  M=Net.from(LB('s2').topo());ios(M,'sw',['en','conf t','hostname SW-COMPTA','enable secret cisco','service password-encryption','line console 0','password cisco','login','exit','interface vlan 1','ip address 192.168.1.250 255.255.255.0','no shutdown','exit','ip default-gateway 192.168.1.254','line vty 0 15','password cisco','login','end','copy run start'],['']);
  M.run(3000);cmd(M,'p1','ping 192.168.1.250');txt=dump(M,['sw','p1'],d=>['show running-config','show mac address-table']);
  C=P.correct(txt,LB('s2'));ok('PT lab 2 : hostname changé → switch reconnu',C.count===2&&C.links===1,C.notes.join(' | '));
  ok('PT lab 2 : sans show startup-config, sauvegarde « ? »',C.tasks[7].st==='?'&&C.tasks.slice(0,7).every(t=>t.st==='ok'),C.tasks.map(t=>t.st).join(',')+' bad:'+C.bad.join(' | '));
  C=P.correct(dump(M,['sw','p1'],d=>['show running-config','show startup-config','show mac address-table']),LB('s2'));ok('PT lab 2 : avec show startup-config, sauvegarde juste',C.tasks[7].st==='ok',C.tasks.map(t=>t.st).join(','));
  /* texte écrit comme Packet Tracer (version, duplex, no ip address, mot de passe chiffré, ancien routeur en FastEthernet) */
  {const t='Router#show running-config\nBuilding configuration...\n\nCurrent configuration : 700 bytes\n!\nversion 12.4\nno service timestamps log datetime msec\nservice password-encryption\n!\nhostname R9\n!\nenable secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0\n!\nip cef\nno ipv6 cef\n!\ninterface FastEthernet0/0\n ip address 10.20.0.254 255.255.255.0\n duplex auto\n speed auto\n!\ninterface FastEthernet0/1\n no ip address\n duplex auto\n speed auto\n shutdown\n!\nip classless\n!\nline con 0\n password 7 0822455D0A16\n login\n!\nline vty 0 4\n login\n!\nend\n\nR9#show arp\nProtocol  Address          Age (min)  Hardware Addr   Type   Interface\nInternet  10.20.0.10              1   0001.6471.9C3D  ARPA   FastEthernet0/0\n\nPC-X\nC:\\>ipconfig /all\n\nFastEthernet0 Connection:(default port)\n   Physical Address................: 0001.6471.9C3D\n   IPv4 Address....................: 10.20.0.10\n   Subnet Mask.....................: 255.255.255.0\n   Default Gateway.................: ::\n                                     10.20.0.254\n';
   const C2=P.correct(t,null),R9=Object.values(C2.net.devs).find(d=>d.type==='router');
   ok('PT : texte Packet Tracer réel (routeur FastEthernet, secret chiffré) lu',C2.count===2&&C2.links===1&&C2.bad.length===0&&R9.name==='R9'&&S.ROLES.router.ifc(R9,'Gi0/0').ip==='10.20.0.254'&&!S.ROLES.router.ifc(R9,'Gi0/0').shut&&S.ROLES.router.ifc(R9,'Gi0/1').shut,C2.bad.join(' | ')+' '+C2.notes.join(' | '));
   ok('PT : le PC répond au ping de sa passerelle',S.diag(C2.net).filter(f=>f.lvl==='ko').length===0)}
  /* sans lab : réseau libre reconstruit */
  C=P.correct(txt,null);ok('PT sans lab : réseau reconstruit, pas de tâches',C.tasks===null&&C.count===2)}

 /* étape 8 : missions en entreprise, chacune résolue comme le ferait l'élève */
 if(S.MISSIONS){const MB=id=>S.MISSIONS.find(m=>m.id===id),mkM=id=>{const n=Net.from(MB(id).topo());n.run(3000);return n},badM=(id,M)=>MB(id).tasks.map((t,i)=>{try{return t.ok(M)?null:i+1}catch(e){return i+1+'!'+e.message}}).filter(x=>x!=null);
  const hc=(M,id,c)=>Object.assign(M.devs[id].cfg,c),renew=(M,L)=>{for(const p of L){M.devs[p].dh=null;S.DHCPC.start(M,M.devs[p])}M.run(30000)},sec=['enable secret Tssr2026','line console 0','password cisco','login','exit'];
  ok('missions : 10, aucune tâche juste au départ',S.MISSIONS.length===10&&S.MISSIONS.every(m=>badM(m.id,mkM(m.id)).length===m.tasks.length),S.MISSIONS.map(m=>m.id+':'+badM(m.id,mkM(m.id)).length+'/'+m.tasks.length).join(' '));
  let M=mkM('m1');M.link('pn','Fa0','sw','Fa0/3');hc(M,'pn',{ip:'192.168.10.13',mask:'255.255.255.0',gw:'192.168.10.254'});ok('mission 1 réussie',badM('m1',M).length===0,badM('m1',M).join(','));
  M=mkM('m2');ios(M,'sw',['en','conf t','vlan 20','name COMPTA','int range fa0/3 - 4','switchport mode access','switchport access vlan 20','end','write']);ok('mission 2 réussie',badM('m2',M).length===0,badM('m2',M).join(','));
  M=mkM('m3');ok('mission 3 : panne de départ (étage coupé)',!S.reach(M,'pe','172.16.0.10'));ios(M,'s2',['en','conf t','int gi0/1','no shutdown','int fa0/1','switchport access vlan 1','end']);M.run(3000);ok('mission 3 : PC-ETAGE2 encore en panne (passerelle)',!S.reach(M,'pf','172.16.0.10'));hc(M,'pf',{gw:'192.168.10.254'});ok('mission 3 réussie',badM('m3',M).length===0,badM('m3',M).join(','));
  M=mkM('m4');M.link('r1','Gi0/0','sw','Gi0/1');[['v1',1],['v2',2],['a1',3],['a2',4]].forEach(([p,f])=>M.link(p,'Fa0','sw','Fa0/'+f));
  ios(M,'sw',['en','conf t','vlan 10','name VENTE','vlan 20','name ADMIN','int range fa0/1 - 2','switchport mode access','switchport access vlan 10','int range fa0/3 - 4','switchport mode access','switchport access vlan 20','int gi0/1','switchport mode trunk','end']);
  ios(M,'r1',['en','conf t','int g0/0','no shut','int g0/0.10','encapsulation dot1Q 10','ip address 172.16.10.1 255.255.255.192','int g0/0.20','encapsulation dot1Q 20','ip address 172.16.10.65 255.255.255.224','end']);
  hc(M,'v1',{ip:'172.16.10.10',mask:'255.255.255.192',gw:'172.16.10.1'});hc(M,'v2',{ip:'172.16.10.11',mask:'255.255.255.192',gw:'172.16.10.1'});hc(M,'a1',{ip:'172.16.10.70',mask:'255.255.255.224',gw:'172.16.10.65'});hc(M,'a2',{ip:'172.16.10.71',mask:'255.255.255.224',gw:'172.16.10.65'});M.run(3000);
  ok('mission 4 réussie',badM('m4',M).length===0,badM('m4',M).join(','));
  hc(M,'a2',{mask:'255.255.255.0'});ok('mission 4 : masque /24 refusé pour ADMIN',badM('m4',M).includes(5));
  M=mkM('m5');M.link('r1','Se0/0/0','r2','Se0/0/0');
  ios(M,'r1',['en','conf t','int s0/0/0','ip address 10.0.0.1 255.255.255.252','clock rate 64000','no shut','router ospf 1','router-id 1.1.1.1','passive-interface g0/0','network 192.168.1.0 0.0.0.255 area 0','network 10.0.0.0 0.0.0.3 area 0','end','write']);
  ios(M,'r2',['en','conf t','int s0/0/0','ip address 10.0.0.2 255.255.255.252','no shut','router ospf 1','router-id 2.2.2.2','passive-interface g0/0','network 192.168.2.0 0.0.0.255 area 0','network 10.0.0.0 0.0.0.3 area 0','end','write']);M.run(60000);
  ok('mission 5 réussie',badM('m5',M).length===0,badM('m5',M).join(','));
  if(S.PT){cmd(M,'ps','ping 192.168.1.1');cmd(M,'pg','ping 192.168.2.1');const tx=['r1','r2'].map(id=>['show running-config','show startup-config','show cdp neighbors','show arp'].map(c=>ios(M,id,[c]).out.replace(/^\n/,'')).join('\n')).join('\n')+'\n'+['ps','pg'].map(id=>{const d=M.devs[id];let o='';Cmd.run(M,d,'ipconfig /all',t=>{o+=t+'\n'},()=>{});M.run(100);return d.name+'\nC:\\>ipconfig /all\n'+o}).join('\n');
   const C5=S.PT.correct(tx,MB('m5'));ok('mission 5 corrigée depuis le texte Packet Tracer',C5.count===4&&C5.links===3&&C5.bad.length===0&&C5.tasks.every(t=>t.st==='ok'),C5.bad.join(' | ')+' '+C5.tasks.map(t=>t.st).join(','))}
  M=mkM('m6');ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.50.1 255.255.255.0','no shut','end']);M.devs.dh.cfg.svc.dhcp={on:true,pools:[{name:'MAGASIN',start:'192.168.50.21',mask:'255.255.255.0',gw:'192.168.50.1',dns:'',max:234}]};M.run(3000);renew(M,['p1','p2','p3']);
  ok('mission 6 réussie',badM('m6',M).length===0,badM('m6',M).join(',')+' '+['p1','p2','p3'].map(p=>JSON.stringify(M.devs[p].dh&&S.ip.s(M.devs[p].dh.a))).join(' '));
  M=mkM('m7');M.run(60000);ok('mission 7 : site B coupé au départ',!S.reach(M,'pa','192.168.3.10'));
  ios(M,'r2',['en','conf t','router ospf 1','no passive-interface s0/0/1','end']);ios(M,'r3',['en','conf t','router ospf 1','no network 10.0.0.4 0.0.0.3 area 1','network 10.0.0.4 0.0.0.3 area 0','end']);M.run(60000);
  ok('mission 7 : routage réparé, passerelle de PC-B encore fausse',badM('m7',M).join(',')==='2',badM('m7',M).join(','));hc(M,'pb',{gw:'192.168.3.254'});ok('mission 7 réussie',badM('m7',M).length===0,badM('m7',M).join(','));
  M=mkM('m8');ios(M,'r1',['en','conf t','int g0/0','ip address 192.168.1.2 255.255.255.0','standby 1 ip 192.168.1.1','standby 1 priority 110','standby 1 preempt','end']);ios(M,'r2',['en','conf t','int g0/0','ip address 192.168.1.3 255.255.255.0','no shut','standby 1 ip 192.168.1.1','end']);M.run(30000);
  ok('mission 8 réussie (dont test de panne sur copie)',badM('m8',M).length===0,badM('m8',M).join(','));ok('mission 8 : le réseau de l’élève n’est pas touché par le test de panne',!S.ROLES.router.ifc(M.devs.r1,'Gi0/0').shut);
  M=mkM('m8');ios(M,'r1',['en','conf t','int g0/0','standby 1 ip 192.168.1.1','end']);ok('mission 8 : garder .1 sur R1 = refusé',badM('m8',M).includes(2));
  M=mkM('m9');M.link('s1','Gi0/1','s2','Gi0/1');M.link('r1','Gi0/0','s1','Gi0/2');M.link('u1','Fa0','s1','Fa0/1');M.link('u2','Fa0','s2','Fa0/1');M.link('srv','Fa0','s2','Fa0/2');
  for(const s of['s1','s2'])ios(M,s,['en','conf t','vlan 10','name USERS','vlan 20','name SERVEURS','int fa0/1','switchport mode access','switchport access vlan 10','int gi0/1','switchport mode trunk','exit',...sec,'end','write']);
  ios(M,'s1',['conf t','int gi0/2','switchport mode trunk','end','write']);ios(M,'s2',['conf t','int fa0/2','switchport mode access','switchport access vlan 20','end','write']);
  ios(M,'r1',['en','conf t','int g0/0','no shut','int g0/0.10','encapsulation dot1Q 10','ip address 192.168.10.254 255.255.255.0','int g0/0.20','encapsulation dot1Q 20','ip address 192.168.20.254 255.255.255.0','int g0/0.10','ip helper-address 192.168.20.10','exit',...sec,'end','write']);M.devs.srv.cfg.svc.dhcp={on:true,pools:[{name:'USERS',start:'192.168.10.1',mask:'255.255.255.0',gw:'192.168.10.254',dns:'',max:249}]};
  hc(M,'srv',{ip:'192.168.20.10',mask:'255.255.255.0',gw:'192.168.20.254'});M.run(3000);renew(M,['u1','u2']);
  ok('mission 9 réussie',badM('m9',M).length===0,badM('m9',M).join(','));
  ok('missions : chacune a ticket, notion, fiche modèle, récap',S.MISSIONS.every(m=>m.ticket&&m.ticket.demande.length&&m.notion&&m.modele.length>=3&&m.recap.length&&m.tasks.every(t=>t.h1&&t.h2)));
 }

 /* ===== étape 9 : NAT / PAT, ACL, TCP (curl) ===== */
 if(S.IOS&&S.NAT){const IOS=S.IOS;
  const ios=(N,id,lines,ans=[])=>{const d=N.devs[id];let out='';const c={net:N,d,out:(s,same)=>{out+=(same?'':'\n')+s},ask:(p,cb)=>{out+='\n'+p;c.q=cb},busy:()=>{},changed:()=>{}};
   if(!d.cli||d.cli.mode==='off'){IOS.exec(c,'');}const res=[];for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}out+='\n'+IOS.prompt(d)+l;res.push(IOS.exec(c,l));N.run(3000)}return{out,res,d}};
  const nat=()=>{const N=new Net();N.add('router',{id:'r1',name:'R1'});N.add('switch',{id:'sw',name:'SW'});N.add('switch',{id:'sx',name:'SWX'});
   N.add('pc',{id:'p1',name:'PC1',cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'}});N.add('pc',{id:'p2',name:'PC2',cfg:{ip:'192.168.1.11',mask:'255.255.255.0',gw:'192.168.1.1'}});
   N.add('server',{id:'in',name:'SRV-IN',cfg:{ip:'192.168.1.100',mask:'255.255.255.0',gw:'192.168.1.1'}});
   N.add('server',{id:'web',name:'WEB',cfg:{ip:'203.0.113.10',mask:'255.255.255.0',gw:'203.0.113.254'}});N.add('pc',{id:'ext',name:'EXT',cfg:{ip:'203.0.113.50',mask:'255.255.255.0',gw:'203.0.113.254'}});
   N.link('p1','Fa0','sw','Fa0/1');N.link('p2','Fa0','sw','Fa0/2');N.link('in','Fa0','sw','Fa0/3');N.link('r1','Gi0/0','sw','Gi0/1');
   N.link('web','Fa0','sx','Fa0/1');N.link('ext','Fa0','sx','Fa0/2');N.link('r1','Gi0/1','sx','Gi0/1');
   ios(N,'r1',['en','conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','no shut','int g0/1','ip address 203.0.113.1 255.255.255.0','no shut','end']);N.run(5000);return N};
  let N=nat(),r=cmd(N,'p1','ping 203.0.113.10');
  ok('NAT : sans NAT, le serveur public ne sait pas répondre',!/Reply from 203/.test(r.out),r.out);
  let x=ios(N,'r1',['conf t','access-list 1 permit 192.168.1.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload','int g0/0','ip nat inside','int g0/1','ip nat outside','end']);
  ok('PAT : commandes acceptées',x.res.every(y=>y.ok),x.out);
  r=cmd(N,'p1','ping 203.0.113.10');let r2=cmd(N,'p2','ping 203.0.113.10');
  ok('PAT : PC1 et PC2 sortent par la même adresse publique',/Received = 4/.test(r.out)&&/Received = 4/.test(r2.out),r.out+r2.out);
  x=ios(N,'r1',['show ip nat translations']);
  ok('show ip nat translations : icmp 203.0.113.1:… ↔ 192.168.1.10:…',/icmp 203\.0\.113\.1:\d+\s+192\.168\.1\.10:\d+\s+203\.0\.113\.10:\d+/.test(x.out)&&/192\.168\.1\.11:/.test(x.out),x.out);
  x=ios(N,'r1',['show ip nat statistics']);ok('show ip nat statistics : interfaces et règle',/Outside interfaces:\n  GigabitEthernet0\/1/.test(x.out)&&/access-list 1 interface GigabitEthernet0\/1 overload/.test(x.out),x.out);
  r=cmd(N,'p1','curl http://203.0.113.10');ok('curl : page web du serveur à travers la PAT',/<h1>WEB<\/h1>/.test(r.out),r.out);
  r=cmd(N,'p1','curl http://203.0.113.50');ok('curl vers un PC : connexion refusée',/Couldn't connect to server/.test(r.out),r.out);
  x=ios(N,'r1',['conf t','ip nat inside source static 192.168.1.100 203.0.113.5','end']);r=cmd(N,'ext','ping 203.0.113.5');
  ok('NAT statique : un poste d’Internet joint le serveur interne par son adresse publique',/Reply from 203\.0\.113\.5/.test(r.out),r.out);
  r=cmd(N,'ext','curl http://203.0.113.5');ok('NAT statique : le site interne est publié',/<h1>SRV-IN<\/h1>/.test(r.out),r.out);
  x=ios(N,'r1',['show running-config']);
  ok('running-config : lignes NAT et ACL',/interface GigabitEthernet0\/0\n ip address 192\.168\.1\.1 255\.255\.255\.0\n ip nat inside/.test(x.out)&&/ip nat inside source list 1 interface GigabitEthernet0\/1 overload/.test(x.out)&&/ip nat inside source static 192\.168\.1\.100 203\.0\.113\.5/.test(x.out)&&/access-list 1 permit 192\.168\.1\.0 0\.0\.0\.255/.test(x.out),x.out);
  /* ACL étendue : PC2 n'a plus le web, mais garde le ping */
  x=ios(N,'r1',['conf t','access-list 101 deny tcp host 192.168.1.11 any eq 80','access-list 101 permit ip any any','int g0/0','ip access-group 101 in','end']);
  ok('ACL étendue : commandes acceptées',x.res.every(y=>y.ok),x.out);
  r=cmd(N,'p2','curl http://203.0.113.10');r2=cmd(N,'p2','ping 203.0.113.10');let r3=cmd(N,'p1','curl http://203.0.113.10');
  ok('ACL étendue : PC2 bloqué pour le web, ping autorisé, PC1 pas touché',/Couldn't connect/.test(r.out)&&/Received = 4/.test(r2.out)&&/<h1>WEB/.test(r3.out),r.out+r2.out+r3.out);
  x=ios(N,'r1',['show access-lists']);
  ok('show access-lists : port affiché « www » et compteur de correspondances',/Extended IP access list 101\n    10 deny tcp host 192\.168\.1\.11 any eq www \(\d+ match/.test(x.out)&&/20 permit ip any any \(\d+ matches\)/.test(x.out)&&/Standard IP access list 1\n    10 permit 192\.168\.1\.0, wildcard bits 0\.0\.0\.255/.test(x.out),x.out);
  /* ACL standard : PC1 refusé → « Destination host unreachable » renvoyé par le routeur */
  x=ios(N,'r1',['conf t','access-list 10 deny host 192.168.1.10','access-list 10 permit any','int g0/0','no ip access-group 101 in','ip access-group 10 in','end']);
  r=cmd(N,'p1','ping 203.0.113.10');r2=cmd(N,'p2','ping 203.0.113.10');
  ok('ACL standard : PC1 refusé (réponse du routeur), PC2 passe',/Reply from 192\.168\.1\.1: Destination host unreachable/.test(r.out)&&/Received = 4/.test(r2.out),r.out+r2.out);
  x=ios(N,'r1',['show access-lists 10']);ok('ACL standard : « host » affiché sans le mot host, deny aligné',/10 deny   192\.168\.1\.10 \(\d+ match/.test(x.out)&&/20 permit any/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','access-list 10 permit tcp any any']);ok('ACL standard : un protocole est refusé (% Invalid input)',/% Invalid input/.test(x.out),x.out);
  x=ios(N,'r1',['ip access-list extended WEB','permit tcp any any eq 80','deny ip any any','15 permit icmp any any echo','do show access-lists WEB','end']);
  ok('ACL nommée : invite (config-ext-nacl)#, numéros 10/15/20',/R1\(config-ext-nacl\)#permit/.test(x.out)&&/Extended IP access list WEB\n    10 permit tcp any any eq www\n    15 permit icmp any any echo\n    20 deny ip any any/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','no access-list 10 permit any','end','show access-lists 10']);ok('no access-list 10 … supprime toute l’ACL 10',!/Standard IP access list 10/.test(x.out),x.out);
  /* pool sans overload : 1 adresse = 1 poste à la fois */
  N=nat();ios(N,'r1',['conf t','access-list 1 permit 192.168.1.0 0.0.0.255','ip nat pool PUB 203.0.113.20 203.0.113.20 netmask 255.255.255.0','ip nat inside source list 1 pool PUB','int g0/0','ip nat inside','int g0/1','ip nat outside','end']);
  r=cmd(N,'p1','ping 203.0.113.10');r2=cmd(N,'p2','ping 203.0.113.10');
  ok('NAT dynamique : pool d’1 adresse épuisé pour le 2e poste',/Received = [34]/.test(r.out)&&!/Reply from 203/.test(r2.out),r.out+r2.out);
  x=ios(N,'r1',['show ip nat translations']);ok('NAT dynamique : ligne --- 203.0.113.20 192.168.1.10',/---  203\.0\.113\.20\s+192\.168\.1\.10/.test(x.out),x.out);
  x=ios(N,'r1',['conf t','no ip nat pool PUB']);ok('pool utilisé : « %Pool PUB in use, cannot destroy »',/%Pool PUB in use, cannot destroy/.test(x.out),x.out);
  x=ios(N,'r1',['ip nat pool X 203.0.113.30 203.0.113.20 netmask 255.255.255.0']);ok('pool à l’envers refusé',/End address less than starting address/.test(x.out),x.out);
  /* ACL entrante qui oublie OSPF : le voisin tombe */
  const o=new Net();o.add('router',{id:'a',name:'RA'});o.add('router',{id:'b',name:'RB'});o.link('a','Gi0/0','b','Gi0/0');
  ios(o,'a',['en','conf t','int g0/0','ip address 10.0.0.1 255.255.255.252','no shut','router ospf 1','network 10.0.0.0 0.0.0.3 area 0','end']);
  ios(o,'b',['en','conf t','int g0/0','ip address 10.0.0.2 255.255.255.252','no shut','router ospf 1','network 10.0.0.0 0.0.0.3 area 0','end']);o.run(90000);
  const up=()=>(o.devs.a.ospf&&Object.values(o.devs.a.ospf.nb||{}).some(n=>n.st==='FULL'));const u0=up();
  ios(o,'a',['conf t','access-list 120 permit tcp any any','int g0/0','ip access-group 120 in','end']);o.run(60000);
  ok('ACL entrante sans « permit ospf » : le voisin OSPF tombe (refus implicite)',u0&&!up(),JSON.stringify(o.devs.a.ospf&&o.devs.a.ospf.nb));
 }

 /* labs 13, 14 et mission 10 : solutions */
 if(S.web&&S.IOS){const IOS=S.IOS;const LB=id=>S.LABS.find(l=>l.id===id);
  const io=(N,id,lines)=>{const d=N.devs[id];const c={net:N,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}IOS.exec(c,l);N.run(1000)}};
  const gate=(L,N,P0)=>{const P=Object.assign({},P0||{});let ch=true;while(ch){ch=false;L.tasks.forEach((t,i)=>{if(P[i])return;if(t.after!=null&&!P[t.after])return;let v=false;try{v=!!t.ok(N)}catch(e){}if(v){P[i]=1;ch=true}})}return P};
  let L=LB('s13'),N=Net.from(L.topo());N.run(3000);let P=gate(L,N);ok('lab 13 : aucune tâche au départ',!Object.keys(P).length,JSON.stringify(P));
  io(N,'r1',['en','conf t','access-list 10 deny host 192.168.10.11','access-list 10 permit any','int g0/1','ip access-group 10 out','end']);P=gate(L,N);ok('lab 13 : ACL standard → tâches 1 à 3',P[0]&&P[1]&&P[2]&&!P[4],JSON.stringify(P));
  io(N,'r1',['conf t','int g0/1','no ip access-group 10 out','exit','access-list 110 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.10 eq www','access-list 110 deny icmp 192.168.10.0 0.0.0.255 host 192.168.20.10','access-list 110 permit ip any any','int g0/0','ip access-group 110 in','end','copy running-config startup-config','']);
  const P13=gate(L,N,P);ok('lab 13 : solution complète acceptée',L.tasks.every((t,i)=>P13[i]),JSON.stringify(P13));
  L=LB('s14');N=Net.from(L.topo());N.run(3000);P=gate(L,N);ok('lab 14 : seule l’observation est cochée au départ',Object.keys(P).join()==='0',JSON.stringify(P));
  io(N,'r1',['en','conf t','int g0/0','ip nat inside','int g0/1','ip nat outside','exit','access-list 1 permit 192.168.10.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload','ip nat inside source static 192.168.10.100 203.0.113.5','end','copy running-config startup-config','']);
  P=gate(L,N);ok('lab 14 : solution complète acceptée',L.tasks.every((t,i)=>P[i]),JSON.stringify(P));
  if(S.EIGRP){const L=LB('s16'),N=Net.from(L.topo());N.run(3000);let P=gate(L,N);ok('lab 16 : aucune tâche au départ',!Object.keys(P).length,JSON.stringify(P));
   io(N,'r1',['en','conf t','router eigrp 100','network 192.168.1.0 0.0.0.255','network 10.0.12.0 0.0.0.3','passive-interface g0/0','end']);
   io(N,'r2',['en','conf t','router eigrp 100','network 10.0.12.0 0.0.0.3','network 10.0.23.0 0.0.0.3','end']);
   io(N,'r3',['en','conf t','router eigrp 100','network 10.0.23.0 0.0.0.3','network 192.168.3.0 0.0.0.255','passive-interface g0/0','end']);N.run(20000);
   P=gate(L,N,P);ok('lab 16 : solution complète acceptée',L.tasks.every((t,i)=>P[i]),JSON.stringify(P));
   const U=typeof window!=='undefined'&&window.SIMU_UI&&window.SIMU_UI.l3Model,M=U?U(N):null;ok('vue couche 3 : 4 réseaux, 3 routeurs, voisins EIGRP',!M||(M.nets.length===4&&M.rts.length===3&&M.nb.filter(x=>x.p==='EIGRP').length===4),M&&JSON.stringify({n:M.nets.length,r:M.rts.length,nb:M.nb.length}))}
  L=LB('s15');N=Net.from(L.topo());N.run(3000);P=gate(L,N);ok('lab 15 : aucune tâche au départ',!Object.keys(P).length,JSON.stringify(P));
  io(N,'r1',['en','conf t','hostname R1','ip domain-name tssr.lan','crypto key generate rsa','1024','username admin secret Adm1n!','enable secret cisco','ip ssh version 2','line vty 0 4','login local','transport input ssh','end']);
  {const d=N.devs.pa;for(const l of ['ssh -l admin 192.168.1.1','yes','Adm1n!','exit'])Cmd.run(N,d,l,()=>{},()=>{}),N.run(8000)}
  io(N,'s1',['en','conf t','interface fa0/1','switchport mode access','switchport port-security','switchport port-security maximum 1','switchport port-security mac-address sticky','switchport port-security violation shutdown','end']);
  Cmd.run(N,N.devs.pa,'ping 192.168.1.1',()=>{},()=>{});N.run(8000);P=gate(L,N,P);ok('lab 15 : tâches 1 à 6',[0,1,2,3,4,5].every(i=>P[i])&&!P[6],JSON.stringify(P));
  io(N,'r1',['copy running-config startup-config','']);io(N,'s1',['copy running-config startup-config','']);P=gate(L,N,P);ok('lab 15 : solution complète acceptée',L.tasks.every((t,i)=>P[i]),JSON.stringify(P));
  const m=S.MISSIONS.find(x=>x.id==='m10');N=Net.from(m.topo());N.run(3000);
  io(N,'r1',['en','conf t','int g0/0','ip nat inside','ip access-group 110 in','int g0/2','ip nat inside','int g0/1','ip nat outside','exit','access-list 1 permit 192.168.10.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload','ip nat inside source static 192.168.20.10 203.0.113.5','access-list 110 deny ip host 192.168.10.50 192.168.20.0 0.0.0.255','access-list 110 permit ip any any','end','copy running-config startup-config','']);
  const bad=m.tasks.map((t,i)=>{try{return t.ok(N)?null:i+1}catch(e){return i+1+'!'+e.message}}).filter(x=>x!=null);ok('mission 10 réussie',!bad.length,bad.join(','));
  N=Net.from(m.topo());N.run(3000);io(N,'r1',['en','conf t','int g0/0','ip nat inside','ip access-group 111 in','int g0/1','ip nat outside','exit','access-list 1 permit 192.168.10.0 0.0.0.255','ip nat inside source list 1 interface g0/1 overload','access-list 111 deny ip host 192.168.10.50 192.168.20.0 0.0.0.255','end']);
  ok('mission 10 : ACL sans « permit ip any any » → l’invité perd aussi Internet',!m.tasks[5].ok(N)&&!m.tasks[0].ok(N));
 }

 /* ECF blanc (étape 10) : sujets court et complet, rien de juste au départ, solution = 20/20 */
 if(S.ECF){const io=(N,id,lines)=>{const d=N.devs[id];const c={net:N,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);continue}S.IOS.exec(c,l);N.run(500)}};
  const solve=S.ECF.solve;
  const hows=new Set();
  for(const[seed,size]of[[11,'court'],[12,'complet'],[77,'complet'],[123,'complet'],[5,'court']]){const L=S.ECF.gen(seed,size);hows.add(L.P.how);const N=Net.from(L.topo());N.run(2000);
   const r0=L.tasks.map(t=>{try{return!!t.ok(N)}catch(e){return false}});ok(`ECF ${size} (${seed}) : rien de juste au départ`,!r0.some(Boolean),r0.join());
   solve(L,N);const r1=L.tasks.map(t=>{try{return!!t.ok(N)}catch(e){return'!'+e.message}});ok(`ECF ${size} (${seed}, ${L.P.how}) : la solution vaut 20/20`,S.ECF.note(L,r1.map(x=>x===true))===20,r1.map((x,i)=>x===true?'':i+1+':'+x).filter(Boolean).join(' '))}
  ok('ECF : barème court = 20 points',S.ECF.gen(3,'court').tot===20);
 }

 /* Étape 13 : Telnet, SSH, port-security */
 if(S.REMOTE&&S.PSEC){const SW=S.ROLES.switch;const N=new Net();N.add('router',{id:'r1',name:'Router',x:0,y:0});N.add('switch',{id:'s1',name:'Switch',x:0,y:0});N.add('pc',{id:'p1',name:'PC1',x:0,y:0,cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'}});
  N.link('p1','Fa0','s1','Fa0/1');N.link('r1','Gi0/0','s1','Gi0/1');
  const ios=(id,lines)=>{const d=N.devs[id],o=[];const c={net:N,d,out:x=>o.push(String(x)),ask:(p,cb)=>{o.push(p);c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);N.run(200);continue}S.IOS.exec(c,l);N.run(200)}return o.join('\n')};
  const pc=lines=>{const d=N.devs.p1,o=[];for(const l of lines){if(S.REMOTE.on(d))o.push(S.REMOTE.prompt(N,d)+l);Cmd.run(N,d,l,x=>o.push(String(x)),()=>{});N.run(9000)}return o.join('\n')};
  ios('r1',['en','conf t','hostname R1','interface g0/0','ip address 192.168.1.1 255.255.255.0','no shutdown','end']);N.run(3000);
  let o=pc(['telnet 192.168.1.1']);ok('Telnet sans mot de passe vty : refus IOS',/Password required, but none set/.test(o)&&!S.REMOTE.on(N.devs.p1),o);
  ios('r1',['en','conf t','line vty 0 4','password cisco','login','end']);
  o=pc(['telnet 192.168.1.1','faux','cisco']);ok('Telnet : mot de passe vty, session R1>',/User Access Verification/.test(o)&&S.REMOTE.prompt(N,N.devs.p1)==='R1>',o);
  o=pc(['enable']);ok('Telnet : enable sans enable secret → % No password set',/% No password set/.test(o),o);
  o=pc(['show ip interface brief','exit']);ok('Telnet : commande distante puis exit ferme la session',/GigabitEthernet0\/0\s+192\.168\.1\.1/.test(o)&&/Connection to host lost/.test(o)&&!S.REMOTE.on(N.devs.p1),o);
  o=ios('r1',['en','conf t','crypto key generate rsa','end']);ok('crypto key sans domaine : message IOS',/% Please define a domain-name first\./.test(o),o);
  o=ios('r1',['en','conf t','ip domain-name tssr.lan','crypto key generate rsa','1024','ip ssh version 2','username admin secret cisco','line vty 0 4','login local','transport input ssh','end']);
  ok('crypto key generate rsa : nom, question, SSH activé',/The name for the keys will be: R1\.tssr\.lan/.test(o)&&/How many bits in the modulus \[512\]:/.test(o)&&/%SSH-5-ENABLED: SSH 1\.99 has been enabled/.test(o),o);
  const rc=ios('r1',['en','show running-config']);ok('running-config : username, ip ssh version 2, domaine, login local, transport input ssh',/username admin secret 5 /.test(rc)&&/ip ssh version 2/.test(rc)&&/ip domain-name tssr\.lan/.test(rc)&&/ login local/.test(rc)&&/ transport input ssh/.test(rc),rc);
  ok('show ip ssh',/SSH Enabled - version 2\.0/.test(ios('r1',['en','show ip ssh'])));
  o=pc(['telnet 192.168.1.1']);ok('transport input ssh : Telnet refusé',/Could not open connection to the host, on port 23: Connect failed/.test(o),o);
  o=pc(['ssh -l admin 192.168.1.1','yes','mauvais','cisco']);ok('SSH : empreinte, mot de passe du compte local, session R1>',/authenticity of host/.test(o)&&/Permanently added/.test(o)&&S.REMOTE.prompt(N,N.devs.p1)==='R1>',o);pc(['exit']);
  ios('r1',['en','conf t','access-list 10 permit host 192.168.1.20','line vty 0 4','access-class 10 in','end']);
  o=pc(['ssh -l admin 192.168.1.1']);ok('access-class : le PC non autorisé est refusé',/port 22: Connection refused/.test(o),o);
  /* port-security */
  o=ios('s1',['en','conf t','interface fa0/1','switchport port-security','end']);ok('port-security sur un port dynamique : refusé',/Command rejected: FastEthernet0\/1 is a dynamic port\./.test(o),o);
  ios('s1',['en','conf t','interface fa0/1','switchport mode access','switchport port-security','switchport port-security mac-address sticky','end']);
  pc(['ping 192.168.1.1']);const mac=N.devs.p1.ports.Fa0.mac;
  const sc=ios('s1',['en','show running-config']);ok('sticky : l’adresse du PC est retenue dans la configuration',sc.includes(' switchport port-security mac-address sticky '+mac)&&/ switchport port-security\n/.test(sc),sc.split('\n').filter(x=>/port-security/.test(x)).join(' | '));
  const sw=N.devs.s1;SW.rx(N,sw,'Fa0/1',{src:'0000.1111.2222',dst:S.BC,type:'arp',arp:{op:1,sip:ip.n('192.168.1.99'),smac:'0000.1111.2222',tip:ip.n('192.168.1.1'),tmac:'0000.0000.0000'}});N.run(100);
  o=ios('s1',['en','show port-security interface fa0/1']);ok('violation : port err-disabled, Secure-shutdown, 1 violation',sw.errd&&sw.errd['Fa0/1']&&/Port Status\s+: Secure-shutdown/.test(o)&&/Security Violation Count\s+: 1/.test(o),o);
  o=ios('s1',['en','show port-security']);ok('show port-security : ligne du port',/Fa0\/1\s+1\s+1\s+1\s+Shutdown/.test(o),o);
  ios('s1',['en','conf t','interface fa0/1','shutdown','no shutdown','end']);N.run(2000);ok('shutdown puis no shutdown : le port revient',!sw.errd['Fa0/1']&&N.portUp('s1','Fa0/1'));
 }
 /* Étape 15 : comparer ma config à la solution */
 if(S.CMP&&S.ECF){const L=S.ECF.gen(4242,'complet'),sol=S.CMP.ecfSol(L);
  const N0=Net.from(L.topo());const D0=S.CMP.compare(N0,sol);ok('comparaison : sujet de départ = des lignes manquent sur R1, R2 et SW',['R1','R2'].every(n=>{const x=D0.find(d=>d.name===n);return x&&x.miss>3}),JSON.stringify(D0.map(d=>[d.name,d.miss,d.extra])));
  const N1=Net.from(L.topo());N1.run(2000);S.ECF.solve(L,N1);const D1=S.CMP.compare(N1,sol);ok('comparaison : solution complète = tout identique',D1.every(d=>!d.miss&&!d.extra),JSON.stringify(D1.filter(d=>d.miss||d.extra).map(d=>[d.name,d.rows.filter(r=>r.t!=='='&&r.t!=='~')])));
  const r1=Object.values(N1.devs).find(d=>d.name==='R1');const c={net:N1,d:r1,out:()=>{},ask:()=>{},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of ['en','cisco','conf t','interface g0/1','no ip nat outside','exit','ip route 9.9.9.0 255.255.255.0 g0/1','end'])S.IOS.exec(c,l);
  const D2=S.CMP.compare(N1,sol),x=D2.find(d=>d.name==='R1');ok('comparaison : ligne retirée = « manque » dans son bloc, ligne ajoutée = « en trop »',x&&x.miss===1&&x.extra===1&&x.rows.some(r=>r.t==='-'&&r.l==='ip nat outside'&&r.in)&&x.rows.some(r=>r.t==='+'&&/^ip route 9\.9\.9\.0/.test(r.l))&&x.rows.some(r=>r.t==='~'&&r.l==='interface GigabitEthernet0/1'),x&&JSON.stringify(x.rows.filter(r=>r.t!=='=')))}
 /* Étape 16 : documentation automatique */
 if(S.DOC&&S.ECF){const L=S.ECF.gen(777,'complet'),N=Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);N.run(30000);const r=S.DOC.build(N,{titre:'Test doc',pings:true});
  ok('documentation : toutes les parties présentes',['1. Schéma','2. Matériel','3. Câblage','4. Plan d’adressage','5. VLAN','6. Routage','7. Tests','8. Configurations','9. Fiche'].every(x=>r.html.includes(x))&&/<svg /.test(r.html)&&(r.html.match(/<line /g)||[]).length===N.links.length&&N.links.length>0&&r.html.includes('show running-config'),'');
  ok('documentation : plan d’adressage avec les adresses du sujet',r.html.includes(L.P.ga)&&r.html.includes(L.P.srvA),'');
  ok('documentation : fonctions détectées (VLAN, trunk, sous-interfaces, DHCP, NAT, ACL)',['VLAN','trunk','router-on-a-stick','DHCP','NAT','ACL'].every(k=>r.info.feats.some(f=>f.includes(k))),JSON.stringify(r.info.feats));
  {const B=S.pingAll(N);ok('documentation : tests de ping = ceux du diagnostic',r.info.pings&&r.info.pings[1]===B.R.length&&r.info.pings[0]===B.R.filter(x=>x.ok).length&&r.info.pings[0]>0,JSON.stringify([r.info.pings,B.R.filter(x=>x.ok).length]))}
  ok('documentation : fiche du dossier pro en 5 rubriques',[1,2,3,4,5].every(i=>r.fiche.includes(i+'. ')),'')}
 /* Étape 14 : EIGRP */
 if(S.EIGRP){const N=new Net();for(const[id,nm]of[['r1','R1'],['r2','R2'],['r3','R3']])N.add('router',{id,name:nm,x:0,y:0});
  N.add('pc',{id:'pa',name:'PC-A',x:0,y:0,cfg:{ip:'192.168.1.10',mask:'255.255.255.0',gw:'192.168.1.1'}});N.add('pc',{id:'pc',name:'PC-C',x:0,y:0,cfg:{ip:'192.168.3.10',mask:'255.255.255.0',gw:'192.168.3.1'}});
  N.link('r1','Se0/0/0','r2','Se0/0/0');N.link('r2','Gi0/1','r3','Gi0/1');N.link('pa','Fa0','r1','Gi0/0');N.link('pc','Fa0','r3','Gi0/0');
  const ios=(id,lines)=>{const d=N.devs[id],o=[];const c={net:N,d,out:x=>o.push(String(x)),ask:(p,cb)=>{o.push(p);c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of lines){if(c.q){const q=c.q;c.q=null;q(l);N.run(200);continue}S.IOS.exec(c,l);N.run(200)}return o.join('\n')};
  ios('r1',['en','conf t','int g0/0','ip address 192.168.1.1 255.255.255.0','no shut','int s0/0/0','ip address 10.0.12.1 255.255.255.252','clock rate 64000','no shut','router eigrp 100','network 192.168.1.0','network 10.0.12.0 0.0.0.3','passive-interface g0/0','end']);
  ios('r2',['en','conf t','int s0/0/0','ip address 10.0.12.2 255.255.255.252','no shut','int g0/1','ip address 10.0.23.1 255.255.255.252','no shut','router eigrp 100','network 10.0.12.0 0.0.0.3','network 10.0.23.0 0.0.0.3','end']);
  const o3=ios('r3',['en','conf t','int g0/1','ip address 10.0.23.2 255.255.255.252','no shut','int g0/0','ip address 192.168.3.1 255.255.255.0','no shut','router eigrp 100','network 10.0.23.0 0.0.0.3','network 192.168.3.0 255.255.255.0','passive-interface g0/0','end']);
  ok('EIGRP : masque de sous-réseau converti en masque générique',N.devs.r3.cfg.run.eigrp.nets.some(x=>x.w===255&&ip.s(x.n)==='192.168.3.0'));
  N.run(30000);
  const nb=ios('r2',['en','show ip eigrp neighbors']);ok('EIGRP : R2 a 2 voisins',/EIGRP-IPv4 Neighbors for AS\(100\)/.test(nb)&&/10\.0\.12\.1\s+Se0\/0\/0/.test(nb)&&/10\.0\.23\.2\s+Gi0\/1/.test(nb),nb);
  const rt=ios('r1',['en','show ip route eigrp']);ok('EIGRP : R1 apprend le LAN de R3 en D [90/2170368] par la série',/D\s+192\.168\.3\.0\/24 \[90\/2170368\] via 10\.0\.12\.2, .*Serial0\/0\/0/.test(rt),rt);
  ok('EIGRP : PC-A ping PC-C (aller et retour)',S.reach(N,'pa','192.168.3.10')&&S.reach(N,'pc','192.168.1.10'));
  const tp=ios('r1',['en','show ip eigrp topology']);ok('EIGRP : table de topologie (FD, via Connected, via voisin)',/P 192\.168\.1\.0\/24, 1 successors, FD is 2816/.test(tp)&&/via Connected, GigabitEthernet0\/0/.test(tp)&&/P 192\.168\.3\.0\/24, 1 successors, FD is 2170368\n\s+via 10\.0\.12\.2 \(2170368\/3072\), Serial0\/0\/0/.test(tp),tp);
  const rc=ios('r1',['en','show running-config']);ok('EIGRP : running-config',/router eigrp 100\n passive-interface GigabitEthernet0\/0\n network 192\.168\.1\.0\n network 10\.0\.12\.0 0\.0\.0\.3/.test(rc),rc.slice(rc.indexOf('router eigrp'),rc.indexOf('router eigrp')+160));
  ok('EIGRP : show ip protocols',/Routing Protocol is "eigrp 100"/.test(ios('r1',['en','show ip protocols'])));
  ios('r3',['en','conf t','ip route 0.0.0.0 0.0.0.0 Gi0/0','router eigrp 100','redistribute static','end']);N.run(12000);
  const rd=ios('r1',['en','show ip route']);ok('EIGRP : redistribute static → D*EX 0.0.0.0/0 [170/…]',/D\*EX\s+0\.0\.0\.0\/0 \[170\/\d+\] via 10\.0\.12\.2/.test(rd)&&/Gateway of last resort is 10\.0\.12\.2/.test(rd),rd);
  const lg=[];const c0=N.con;N.con=(id,m)=>{lg.push(id+':'+m);return c0.call(N,id,m)};
  ios('r3',['en','conf t','no router eigrp 100','router eigrp 200','network 10.0.0.0','end']);N.run(20000);N.con=c0;
  ok('EIGRP : AS différent → voisin perdu (holding time expired)',lg.some(x=>/^r2:%DUAL-5-NBRCHANGE: EIGRP-IPv4 100: Neighbor 10\.0\.23\.2 \(GigabitEthernet0\/1\) is down: holding time expired/.test(x)),lg.join(' | '));
  ok('EIGRP : diagnostic « pas le même numéro d’AS »',S.diag(N).some(f=>/pas le même numéro d’AS/.test(f.t)));
 }
 /* Casse mon réseau (étape 11) */
 if(S.CASSE&&S.ECF){const seen=new Set();
  for(const[seed,size]of[[12,'complet'],[77,'complet'],[5,'court']]){const L=S.ECF.gen(seed,size);const N=Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);const j0=N.toJSON(),N0=Net.from(j0),base=S.CASSE.baseOf(j0);
   ok(`Casse (${size} ${seed}) : le réseau de départ marche`,base.length>=6,base.length);
   for(const ty in S.CASSE.K){const c=S.CASSE.K[ty].find(j0);if(!c.length)continue;seen.add(ty);const f=Object.assign({ty},c[0]),j=JSON.parse(JSON.stringify(j0));S.CASSE.K[ty].app(j,f);const B=Net.from(j);
    ok(`Casse ${ty} (${size}) : panne vue, réparée sur l'original`,!S.CASSE.fixed(B,f)&&S.CASSE.fixed(N0,f)&&S.CASSE.txt(f,'h2').length>5,ty)}
   const r=S.CASSE.make(j0,3,seed,base);ok(`Casse (${size} ${seed}) : 3 pannes cachées, chacune casse un ping`,r&&r.F.length===3,r&&r.F.map(f=>f.ty).join());
   if(r){const B=Net.from(r.j);ok(`Casse (${size} ${seed}) : aucune réparée au départ, pings cassés`,r.F.every(f=>!S.CASSE.fixed(B,f))&&S.CASSE.check(B,base).length>0);
    ok(`Casse (${size} ${seed}) : réseau d'origine = tout réparé`,r.F.every(f=>S.CASSE.fixed(N0,f))&&S.CASSE.check(N0,base).length===0)}}
  /* Pourquoi mon ping échoue (étape 12) : réseau sain = aller et retour OK ; chaque panne = bloqué, avec la bonne cause */
  if(S.WHY){const KW={gw:/Personne n’a l’adresse/,hip:/passerelle de .* n’est pas dans son réseau|Personne/,shut:/shutdown/,vlan:/VLAN|n’arrive pas/,trunk:/access|trunk|n’arrive pas/,clock:/horloge/,route:/aucune route|route précise|Personne/,rip:/aucune route|route précise/,ospf:/aucune route|route précise/,dhcp:/Personne n’a l’adresse/,dsrv:/Personne n’a l’adresse/,relay:/DHCP|aucune adresse|APIPA|169\.254/,enc:/dot1Q|sous-interface|étiquet/,natin:/aucune règle NAT|Personne|aucune route/,cable:/câble|type/};
   for(const[seed,size]of[[12,'complet'],[77,'complet'],[123,'complet']]){const L=S.ECF.gen(seed,size);const N=Net.from(L.topo());N.run(2000);S.ECF.solve(L,N);const j0=N.toJSON(),base=S.CASSE.baseOf(j0),N0=Net.from(j0);
    const w=S.WHY(N0,'a1',L.P.web);ok(`Pourquoi (${L.P.how}) : réseau sain, PC-A1 → WEB aller et retour OK`,w.ok&&w.real===true,w.steps.filter(x=>x.lvl==='ko').map(x=>x.t).join(' | '));
    const w2=S.WHY(N0,'p2',L.P.srvA);ok(`Pourquoi (${L.P.how}) : l'ACL qui bloque PC-S2 → SRV est trouvée`,!w2.ok&&w2.steps.some(x=>x.lvl==='ko'&&/ACL 110/.test(x.t)),w2.steps.map(x=>x.t).join(' | '));
    for(const ty in S.CASSE.K){const c=S.CASSE.K[ty].find(j0);if(!c.length)continue;const f=Object.assign({ty},c[0]),j=JSON.parse(JSON.stringify(j0));S.CASSE.K[ty].app(j,f);const B=Net.from(j);
     const bad=S.CASSE.check(B,base);if(!bad.length)continue;const fd=f.dev&&B.devs[f.dev]&&B.devs[f.dev].name;bad.sort((x,y)=>(y.a===fd)-(x.a===fd));const bb=bad.find(x=>/\(([\d.]+)\)/.test(x.b)&&Object.values(B.devs).some(d=>d.name===x.a));if(!bb)continue;const id=Object.values(B.devs).find(d=>d.name===bb.a).id,dst=bb.b.match(/\(([\d.]+)\)/)[1];
     const r=S.WHY(B,id,dst);const ko=r.steps.filter(x=>x.lvl==='ko').map(x=>x.t).join(' | ');ok(`Pourquoi : panne ${ty} (${size} ${seed}) trouvée (${bb.a} → ${dst})`,!r.ok&&KW[ty].test(ko),ko||r.steps.map(x=>x.t).join(' | '))}}}
  ok('Casse : 13 types de panne essayés',seen.size>=12,[...seen].join())}

 }
 if(S.ROUTES){const io=(N,id,lines)=>{const d=N.devs[id];const c={net:N,d,out:()=>{},ask:(p,cb)=>{c.q=cb},busy:()=>{},changed:()=>{}};S.IOS.exec(c,'');for(const l of ['en','conf t',...lines,'end']){S.IOS.exec(c,l);if(c.q){c.q('');c.q=null}}N.run(300)};
  for(let nv=1;nv<=5;nv++)for(const sd of [11,2026,90817]){const L=S.ROUTES.gen(sd*nv,nv),N0=Net.from(L.topo());N0.run(1000);
   ok(`routes niv ${nv}/${sd} : rien de juste au départ, interfaces up`,L.tasks.every(t=>!t.ok(N0))&&L.rs.every(r=>Object.keys(r.ifs).every(p=>S.ROUTES&&S.L3.ifs(N0,N0.devs[r.id]).some(i=>i.n===p&&i.up))),L.t);
   const N1=Net.from(L.topo());N1.run(1000);for(const r of L.rs)io(N1,r.id,r.sol);N1.run(3000);
   ok(`routes niv ${nv}/${sd} : la solution tapée dans l’IOS valide tout (pings compris) et la correction est sans erreur`,L.tasks.every(t=>t.ok(N1))&&S.ROUTES.check(L,N1).every(r=>r.ok&&r.rows.every(x=>x.lvl==='ok')),JSON.stringify(S.ROUTES.check(L,N1).map(r=>r.rows.filter(x=>x.lvl!=='ok').map(x=>x.t))))}
  const L=S.ROUTES.gen(4242,5),N=Net.from(L.topo());N.run(1000);for(const r of L.rs)io(N,r.id,r.sol);
  const r2=L.rs[1],e=r2.exp.find(x=>x.lan&&x.lan.r>1),w=r2.exp.find(x=>x.lan&&x.lan.r<1),m=s=>s.split(' ');
  io(N,'r2',['no '+r2.sol[r2.exp.indexOf(e)],`ip route ${S.ip.s(e.n)} ${S.ip.s(S.ip.pMask(e.p))} ${S.ip.s(w.nh)}`]);
  let C=S.ROUTES.check(L,N).find(r=>r.nm==='R2');ok('routes : route vers le mauvais voisin = « mauvais côté » + correction',!C.ok&&C.rows.some(x=>x.lvl==='ko'&&/mauvais côté/.test(x.t)&&/ip route/.test(x.fix)),JSON.stringify(C.rows));
  io(N,'r2',['no ip route '+S.ip.s(e.n)+' '+S.ip.s(S.ip.pMask(e.p))+' '+S.ip.s(w.nh)]);C=S.ROUTES.check(L,N).find(r=>r.nm==='R2');ok('routes : route absente = « il manque une route »',C.rows.some(x=>x.lvl==='ko'&&/Il manque une route/.test(x.t)),JSON.stringify(C.rows));
  const big=e.p<30?e.p-1:e.p;io(N,'r2',[`ip route ${S.ip.s(S.ip.net(e.n,big))} ${S.ip.s(S.ip.pMask(big))} ${S.ip.s(e.nh)}`]);C=S.ROUTES.check(L,N).find(r=>r.nm==='R2');ok('routes : mauvais masque expliqué',C.rows.some(x=>x.lvl==='ko'&&/mauvais masque/.test(x.t)),JSON.stringify(C.rows));
  const r1=L.rs[0],far=L.rs[2].ifs['Gi0/0'].ip;const e3=r1.exp.find(x=>x.lan&&x.lan.r===2);io(N,'r1',[`ip route ${S.ip.s(e3.n)} ${S.ip.s(S.ip.pMask(e3.p))} ${far}`]);C=S.ROUTES.check(L,N).find(r=>r.nm==='R1');ok('routes : prochain saut pas voisin = expliqué',C.rows.some(x=>x.lvl==='ko'&&/aucun réseau branché/.test(x.t)),JSON.stringify(C.rows));
  const L4=S.ROUTES.gen(55,4),N4=Net.from(L4.topo());N4.run(1000);for(const r of L4.rs)io(N4,r.id,r.sol);N4.run(2000);ok('routes niv 4 : la solution contient des routes par défaut aux bouts',L4.rs[0].sol[0].startsWith('ip route 0.0.0.0 0.0.0.0')&&L4.rs[2].sol[0].startsWith('ip route 0.0.0.0 0.0.0.0')&&L4.tasks.every(t=>t.ok(N4)));
  const allOk=(L,N)=>L.tasks.every(t=>t.ok(N))&&S.ROUTES.check(L,N).every(r=>r.ok&&r.rows.every(x=>x.lvl==='ok'));
  for(let nv=1;nv<=5;nv++){const L=S.ROUTES.gen(777*nv,nv);
   const Na=Net.from(L.topo());Na.run(1000);for(const r of L.rs)io(Na,r.id,r.solSpec);Na.run(3000);ok(`routes niv ${nv} : une route par réseau partout = juste`,allOk(L,Na),JSON.stringify(S.ROUTES.check(L,Na).map(r=>r.rows.filter(x=>x.lvl!=='ok').map(x=>x.t))));
   const Nb=Net.from(L.topo());Nb.run(1000);for(const r of L.rs)io(Nb,r.id,r.solDef||r.solSpec);Nb.run(3000);ok(`routes niv ${nv} : routes par défaut aux bouts = juste`,allOk(L,Nb),JSON.stringify(S.ROUTES.check(L,Nb).map(r=>r.rows.filter(x=>x.lvl!=='ok').map(x=>x.t))));
   const C=S.ROUTES.check(L,Nb);ok(`routes niv ${nv} : la route par défaut juste propose l’autre solution`,C.filter((r,i)=>L.rs[i].solDef).every(r=>r.rows.some(x=>x.alt&&/route par réseau/.test(x.alt))))}
  {const L=S.ROUTES.gen(31,5),N=Net.from(L.topo());N.run(1000);const m=L.rs[1];const right=L.links[1];
   for(const r of L.rs)if(r!==m)io(N,r.id,r.solSpec);io(N,m.id,['ip route 0.0.0.0 0.0.0.0 '+S.ip.s(right.b),...m.solSpec.filter(c=>!c.endsWith(' '+S.ip.s(right.b)))]);N.run(3000);
   ok('routes : routeur du milieu = défaut d’un côté + routes précises de l’autre = juste',allOk(L,N),JSON.stringify(S.ROUTES.check(L,N).map(r=>r.rows.filter(x=>x.lvl!=='ok').map(x=>x.t))));
   const N2=Net.from(L.topo());N2.run(1000);for(const r of L.rs)if(r!==m)io(N2,r.id,r.solSpec);io(N2,m.id,['ip route 0.0.0.0 0.0.0.0 '+S.ip.s(right.b)]);N2.run(3000);
   ok('routes : routeur du milieu avec seulement une route par défaut = faux (réseaux de l’autre côté)',!S.ROUTES.check(L,N2)[1].ok)}}
 return R}
G.SIMU_TESTS=()=>{const R=run(G.SIMU);return{pass:R.filter(x=>x.ok).length,fail:R.filter(x=>!x.ok)}};
if(typeof module!=='undefined'&&require.main===module){const p=require('path');require(p.join(__dirname,'..','simu','engine.js'));require(p.join(__dirname,'..','simu','natacl.js'));require(p.join(__dirname,'..','simu','ios.js'));require(p.join(__dirname,'..','simu','acces.js'));require(p.join(__dirname,'..','simu','aide.js'));require(p.join(__dirname,'..','simu','labs.js'));require(p.join(__dirname,'..','simu','pt.js'));require(p.join(__dirname,'..','simu','missions.js'));require(p.join(__dirname,'..','simu','ecf.js'));require(p.join(__dirname,'..','simu','casse.js'));require(p.join(__dirname,'..','simu','why.js'));require(p.join(__dirname,'..','simu','eigrp.js'));require(p.join(__dirname,'..','simu','compare.js'));require(p.join(__dirname,'..','simu','doc.js'));require(p.join(__dirname,'..','simu','routes.js'));
 const R=run(G.SIMU);R.forEach(x=>console.log((x.ok?'✓ ':'✗ ')+x.n+(x.ok?'':' → '+x.info)));const f=R.filter(x=>!x.ok).length;console.log(`${R.length-f}/${R.length} OK`);process.exit(f?1:0)}
})(typeof window!=='undefined'?window:globalThis);
