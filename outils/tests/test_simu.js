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
 const t0=Date.now();cmd(N,'a','ping 10.0.0.9',4000);ok('boucle entre switchs : le moteur ne se bloque pas',Date.now()-t0<3000&&N.loop===true);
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
  const lan2=()=>{const N=new Net();N.add('switch',{id:'sw',name:'Switch'});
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
 }
 return R}
G.SIMU_TESTS=()=>{const R=run(G.SIMU);return{pass:R.filter(x=>x.ok).length,fail:R.filter(x=>!x.ok)}};
if(typeof module!=='undefined'&&require.main===module){const p=require('path');require(p.join(__dirname,'..','simu','engine.js'));require(p.join(__dirname,'..','simu','ios.js'));require(p.join(__dirname,'..','simu','aide.js'));
 const R=run(G.SIMU);R.forEach(x=>console.log((x.ok?'✓ ':'✗ ')+x.n+(x.ok?'':' → '+x.info)));const f=R.filter(x=>!x.ok).length;console.log(`${R.length-f}/${R.length} OK`);process.exit(f?1:0)}
})(typeof window!=='undefined'?window:globalThis);
