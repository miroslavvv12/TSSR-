/* Tests du simulateur Cisco : node outils/tests/test_cisco.js [chemin du simulateur]
   1) chaque lab : aucune tâche validée au départ, toutes validées après la solution ;
   2) labs EIGRP aléatoires (construire / dépanner) : 300 tirages chacun ;
   3) coach : messages d'erreur attendus. */
const path = process.argv[2] || require('path').join(__dirname, '..', 'cisco_sim.js');
const S = require(path), LABS = S.LABS;
const W = c => ['enable', 'conf t', ...c.split(';').map(x => x.trim()), 'end'];
const P = c => c.split(';').map(x => x.trim());
// Solutions des labs « classiques » : [appareil, commandes]
const SOL = {
  base: [['R1', ['', 'enable', 'conf t', 'hostname R1', 'enable secret cisco', 'no ip domain-lookup', 'banner motd #Acces reserve au personnel autorise#', 'line console 0', 'password class', 'login', 'exit', 'service password-encryption', 'end', 'show running-config', 'copy running-config startup-config', '']]],
  if: [['R1', W('int g0/0;ip address 192.168.1.254 255.255.255.0;description LAN;no shutdown;int g0/1;ip address 10.0.0.1 255.0.0.0;no shutdown;do show ip interface brief')], ['R1', P('ping 192.168.1.1;ping 10.0.0.2;copy run start;')]],
  vlan: [['SW1', W('hostname SW1;vlan 10;name COMPTA;vlan 20;name RH;interface range f0/1-2;switchport mode access;switchport access vlan 10;int f0/3;switchport mode access;switchport access vlan 20;do show vlan brief')], ['PC1', ['ping 192.168.10.2']], ['SW1', W('vlan 99;name ADMIN;interface vlan 99;ip address 192.168.99.2 255.255.255.0;no shutdown;exit;ip default-gateway 192.168.99.254')], ['SW1', ['copy run start', '']]],
  trunk: [['PC1', ['ping 192.168.10.3']], ...['SW1', 'SW2'].map(s => [s, W('vlan 99;name NATIF;int g0/1;switchport mode trunk;switchport trunk native vlan 99;switchport trunk allowed vlan 10,20,99;do show interfaces trunk')]), ['PC1', ['ping 192.168.10.3']], ['SW1', ['copy run start', '']], ['SW2', ['copy run start', '']]],
  static: [['R1', W('hostname R1;int g0/0;ip address 192.168.1.254 255.255.255.0;no shut;int g0/1;ip address 10.0.0.1 255.0.0.0;no shut')], ['R2', W('hostname R2;int g0/0;ip address 192.168.2.254 255.255.255.0;no shut;int g0/1;ip address 10.0.0.2 255.0.0.0;no shut')], ['R1', W('do show ip route;ip route 192.168.2.0 255.255.255.0 10.0.0.2')], ['R2', W('ip route 192.168.1.0 255.255.255.0 10.0.0.1')], ['PC1', ['ping 192.168.2.1']], ['R1', ['copy run start', '']], ['R2', ['copy run start', '']]],
  rip: [['R1', W('router rip;version 2;network 192.168.1.0;network 10.0.0.0;no auto-summary')], ['R2', W('router rip;version 2;network 10.0.0.0;network 192.168.2.0;no auto-summary')], ['R3', W('router rip;version 2;network 10.0.0.0;network 192.168.3.0;no auto-summary;ip route 0.0.0.0 0.0.0.0 10.0.0.5')], ['R1', P('show ip route')], ['PC1', ['ping 192.168.3.1']], ...['R1', 'R2', 'R3'].map(r => [r, ['copy run start', '']])],
  ros: [['SW1', W('vlan 10;vlan 20;int f0/1;switchport mode access;switchport access vlan 10;int f0/2;switchport mode access;switchport access vlan 20;int g0/1;switchport mode trunk')], ['R1', W('int g0/0;no shutdown;int g0/0.10;encapsulation dot1q 10;ip address 192.168.10.254 255.255.255.0;int g0/0.20;encapsulation dot1q 20;ip address 192.168.20.254 255.255.255.0;do show ip route')], ['PC1', ['ping 192.168.20.1']], ['R1', ['copy run start', '']], ['SW1', ['copy run start', '']]],
  ospf: [['R1', W('router ospf 1;router-id 1.1.1.1;network 192.168.1.0 0.0.0.255 area 0;network 10.0.0.0 0.0.0.3 area 0;passive-interface g0/0')], ['R2', W('router ospf 1;router-id 2.2.2.2;network 10.0.0.0 0.0.0.3 area 0;network 10.0.0.4 0.0.0.3 area 0;network 192.168.2.0 0.0.0.255 area 0;do show ip ospf neighbor')], ['R3', W('router ospf 1;router-id 3.3.3.3;network 10.0.0.4 0.0.0.3 area 0;network 192.168.3.0 0.0.0.255 area 0;passive-interface g0/0;default-information originate')], ['R1', P('show ip route')], ['PC1', ['ping 192.168.3.1', 'ping 8.8.8.8']], ...['R1', 'R2', 'R3'].map(r => [r, ['copy run start', '']])],
  acl: [['PC2', ['ping 192.168.2.100']], ['R1', W('access-list 10 deny host 192.168.1.20;access-list 10 permit any;interface g0/1;ip access-group 10 out')], ['PC2', ['ping 192.168.2.100']], ['PC1', ['ping 192.168.2.100']], ['R1', W('access-list 110 deny tcp host 192.168.1.10 host 192.168.2.100 eq 80;access-list 110 permit ip any any;interface g0/0;ip access-group 110 in;do show access-lists')], ['PC1', ['curl http://192.168.2.100', 'ping 192.168.2.100']], ['R1', ['copy run start', '']]],
  natdyn: [['R1', W('interface g0/0;ip nat inside;interface g0/1;ip nat outside;exit;access-list 1 permit 192.168.1.0 0.0.0.255;ip nat pool PUBLIC 203.0.113.10 203.0.113.11 netmask 255.255.255.0;ip nat inside source list 1 pool PUBLIC')], ['PC1', ['ping 198.51.100.10']], ['PC2', ['ping 198.51.100.10']], ['R1', P('show ip nat translations')], ['PC3', ['ping 198.51.100.10']], ['R1', W('ip nat inside source list 1 pool PUBLIC overload;do clear ip nat translation *')], ['PC3', ['ping 198.51.100.10']], ['R1', ['copy run start', '']]],
  nat: [['PC1', ['ping 8.8.8.8']], ['R1', W('interface g0/0;ip nat inside;interface g0/1;ip nat outside;exit;access-list 1 permit 192.168.1.0 0.0.0.255;ip nat inside source list 1 interface g0/1 overload')], ['PC1', ['ping 8.8.8.8']], ['R1', W('do show ip nat translations;ip nat inside source static 192.168.1.100 203.0.113.10')], ['NET', ['curl http://203.0.113.10']], ['R1', ['copy run start', '']]],
  dhcp: [['PC1', ['ipconfig /renew']], ['R1', W('ip dhcp excluded-address 192.168.10.1 192.168.10.10;ip dhcp pool LAN10;network 192.168.10.0 255.255.255.0;default-router 192.168.10.254;dns-server 8.8.8.8')], ['PC1', ['ipconfig /renew']], ['R1', W('do show ip dhcp binding;ip dhcp pool LAN20;network 192.168.20.0 255.255.255.0;default-router 192.168.20.254;dns-server 8.8.8.8')], ['R2', W('interface g0/0;ip helper-address 10.0.0.1')], ['PC3', ['ipconfig /renew', 'ping 192.168.10.11']], ['R1', ['copy run start', '']], ['R2', ['copy run start', '']]],
  secu: [['R1', W('ip domain-name tssr.lan;username admin secret Cisco123;crypto key generate rsa modulus 1024;ip ssh version 2;line vty 0 4;login local;transport input ssh')], ['PC1', ['ssh -l admin 192.168.1.254', 'Cisco123', 'enable', 'show users', 'exit']], ['PC2', ['telnet 192.168.1.254']], ['R1', W('access-list 5 permit host 192.168.1.10;line vty 0 4;access-class 5 in')], ['SW1', W('interface range fa0/3 - 24;shutdown;interface range fa0/1 - 2;switchport mode access;switchport port-security;switchport port-security maximum 1;switchport port-security mac-address sticky;switchport port-security violation shutdown;spanning-tree portfast;spanning-tree bpduguard enable;do show port-security;do show mac address-table')], ['R1', ['copy run start', '']], ['SW1', ['copy run start', '']]],
  dep1: [['PC1', ['ping 192.168.2.1']], ['R1', W('do show ip interface brief;interface g0/1;no shutdown;do ping 10.0.0.2')], ['R2', W('do show ip route;no ip route 192.168.1.0 255.255.255.0 10.0.0.3;ip route 192.168.1.0 255.255.255.0 10.0.0.1')], ['PC1', ['ping 192.168.2.1']], ['R1', ['copy run start', '']], ['R2', ['copy run start', '']]],
  dep2: [['PC1', ['ping 192.168.10.3']], ['PC2', ['ping 192.168.20.3']], ['SW2', W('do show vlan brief;interface f0/1;switchport access vlan 10')], ['SW1', W('do show interfaces trunk;interface g0/1;switchport trunk allowed vlan add 10')], ['PC1', ['ping 192.168.10.3']], ['SW1', ['copy run start', '']], ['SW2', ['copy run start', '']]],
  dep3: [['PC3', ['ipconfig /renew']], ['R2', W('do show running-config;interface g0/0;no ip helper-address;ip helper-address 10.0.0.1')], ['PC3', ['ipconfig /renew', 'ping 192.168.10.10']], ['R1', W('ip dhcp pool LAN20;default-router 192.168.20.254')], ['PC3', ['ipconfig /renew', 'ping 192.168.10.10']], ['R1', ['copy run start', '']], ['R2', ['copy run start', '']]],
  dep4: [['PC1', ['ping 192.168.2.100']], ['R1', W('do show access-lists;access-list 10 permit any')], ['PC1', ['ping 192.168.2.100', 'curl http://192.168.2.100']], ['PC2', ['ping 192.168.2.100']], ['R1', ['copy run start', '']]],
  dephsrp: [['R1', ['enable', 'show standby brief', ...W('interface g0/1;standby 1 preempt').slice(1)]], ['PC-C', ['ipconfig', 'netsh interface ip set address "Ethernet" static 192.168.1.33 255.255.255.0 192.168.1.254']], ['S1', W('interface f0/5;shutdown')], ['PC-A', ['ping 209.165.200.225']], ['PC-C', ['ping 209.165.200.225']], ['S1', W('interface f0/5;no shutdown')], ['R1', ['show standby brief', 'copy run start', '']]],
  depros: [['PC1', ['ping 192.168.10.254']], ['R1', ['enable', 'show ip interface brief', ...W('interface g0/0;no shutdown').slice(1)]], ['PC2', ['ping 192.168.20.254']], ['R1', ['show running-config', ...W('interface g0/0.20;encapsulation dot1q 20').slice(1)]], ['PC1', ['ping 192.168.20.1']], ['R1', ['copy run start', '']]],
  depospf: [['PC1', ['ping 192.168.3.1']], ['R2', ['enable', 'show ip ospf neighbor']], ['R1', ['enable', 'show ip protocols', ...W('router ospf 1;no passive-interface g0/1').slice(1)]], ['R2', ['show ip protocols']], ['R3', ['enable', 'show ip protocols']], ['R2', [...W('router ospf 1;no network 10.0.0.4 0.0.0.3 area 1;network 10.0.0.4 0.0.0.3 area 0').slice(1), 'show ip ospf neighbor']], ['PC1', ['ping 192.168.3.1', 'ping 8.8.8.8']], ['R1', ['copy run start', '']], ['R2', ['copy run start', '']]],
};
// Défi du jour : une solution par défi (le défi change avec le jour)
const DEFI_SOL = {
  vt: [...['SW1', 'SW2'].map(s => [s, W('vlan 10;name COMPTA;vlan 20;name RH;interface f0/1;switchport mode access;switchport access vlan 10;interface f0/2;switchport mode access;switchport access vlan 20;interface g0/1;switchport mode trunk')]), ['PC1', ['ping 192.168.10.3']], ['PC2', ['ping 192.168.20.3']]],
  roas: [['SW1', W('vlan 10;vlan 20;interface f0/1;switchport mode access;switchport access vlan 10;interface f0/2;switchport mode access;switchport access vlan 20;interface g0/1;switchport mode trunk')], ['R1', W('interface g0/0;no shutdown;interface g0/0.10;encapsulation dot1q 10;ip address 192.168.10.254 255.255.255.0;interface g0/0.20;encapsulation dot1q 20;ip address 192.168.20.254 255.255.255.0')], ['PC1', ['ping 192.168.20.1']]],
  stat: [['R1', W('interface g0/0;ip address 192.168.1.254 255.255.255.0;no shutdown;interface g0/1;ip address 10.0.0.1 255.0.0.0;no shutdown;exit;ip route 192.168.2.0 255.255.255.0 10.0.0.2')], ['R2', W('interface g0/0;ip address 192.168.2.254 255.255.255.0;no shutdown;interface g0/1;ip address 10.0.0.2 255.0.0.0;no shutdown;exit;ip route 192.168.1.0 255.255.255.0 10.0.0.1')], ['PC1', ['ping 192.168.2.1']]],
  ospf: [['R1', W('router ospf 1;network 192.168.1.0 0.0.0.255 area 0;network 10.0.0.0 0.0.0.3 area 0;passive-interface g0/0')], ['R2', W('router ospf 1;network 10.0.0.0 0.0.0.3 area 0;network 10.0.0.4 0.0.0.3 area 0;network 192.168.2.0 0.0.0.255 area 0')], ['R3', W('router ospf 1;network 10.0.0.4 0.0.0.3 area 0;network 192.168.3.0 0.0.0.255 area 0;passive-interface g0/0;default-information originate')], ['PC1', ['ping 192.168.3.1', 'ping 8.8.8.8']]],
  hsrp: [['R1', W('interface g0/1;standby 1 ip 192.168.1.254;standby 1 priority 150;standby 1 preempt')], ['R3', W('interface g0/1;standby 1 ip 192.168.1.254')], ['S1', W('interface f0/5;shutdown')], ['PC-A', ['ping 209.165.200.225']], ['S1', W('interface f0/5;no shutdown')]],
  dhcp: [['R1', W('interface g0/0;ip address 192.168.1.254 255.255.255.0;no shutdown;exit;ip dhcp excluded-address 192.168.1.1 192.168.1.10;ip dhcp pool LAN;network 192.168.1.0 255.255.255.0;default-router 192.168.1.254;dns-server 8.8.8.8')], ['PC1', ['ipconfig /renew', 'ping 192.168.1.254']]],
};
// Labs de la fiche (valeurs dans lab.p)
const fiche = (L) => { const p = L.p, sw = L.id.startsWith('sw'), id = sw ? 'S1' : 'R1', last = sw ? 15 : 4;
  const mid = sw ? `interface vlan 1;ip address ${p.ip} ${p.mask};no shutdown;exit;ip default-gateway ${p.gw}` : `interface g0/1;ip address ${p.lan} ${p.lmask};no shutdown;exit;interface s0/0/0;ip address ${p.ser} ${p.smask};clock rate ${p.clock};no shutdown;exit`;
  return [[id, ['', ...W(`hostname ${p.name};no ip domain-lookup;${mid};enable secret ${p.en};line console 0;password ${p.con};login;logging synchronous;exit;line vty 0 ${last};password ${p.vty};login;logging synchronous;exit;service password-encryption`), 'copy running-config startup-config', '', 'show ip interface brief', 'show running-config', ...(sw ? [`ping ${p.gw}`] : ['show controllers s0/0/0', `ping ${p.peer}`])]], ['PC1', [`telnet ${sw ? p.ip : p.lan}`, p.vty, 'exit']]]; };
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
function runLab(L) {
  const N = L.make(); const T = L.tasks; if (!T.length) return;
  T.forEach((t, i) => { let ok = false; try { ok = !!t[2](N); } catch (e) { } if (ok) say(L.id, 'tâche', i + 1, 'validée au départ'); });
  const sol = T.every(t => t[4]) ? T.flatMap(t => t[4]) : L.id === 'defi' ? DEFI_SOL[L.p] : /^(sw|rt)(defi|base)$/.test(L.id) ? fiche(L) : SOL[L.id];
  if (!sol) { say(L.id, 'pas de solution de test'); return; }
  // Comme l'appli : toutes les tâches sont revérifiées après chaque commande (certaines retiennent un événement passé)
  for (const [d, cmds] of sol) for (const c of cmds) { S.exec(N, d, c); T.forEach(t => { try { t[2](N); } catch (e) { } }); }
  T.forEach((t, i) => { let ok = false; try { ok = !!t[2](N); } catch (e) { } if (!ok) say(L.id, 'tâche', i + 1, 'non validée :', t[0]); });
}
for (const L of LABS) runLab(L);
console.log(`${LABS.length} labs testés`);
{ // les 6 défis du jour : on avance la date d'un jour à chaque tirage
  const now = Date.now, D = LABS.find(l => l.id === 'defi'), vus = new Set();
  if (D) { for (let k = 0; k < 6; k++) { Date.now = () => now() + k * 864e5; runLab(D); vus.add(D.p); } Date.now = now; if (vus.size !== 6) say('défi du jour : seulement', vus.size, 'défis tirés'); console.log(`${vus.size} défis du jour testés`); } }
if (S.Labs) {
  for (let k = 0; k < 300; k++) for (const id of ['eialea', 'eidepa']) runLab(LABS.find(l => l.id === id));
  console.log('600 labs EIGRP aléatoires testés');
  // Coach
  const C = S.Labs, L = LABS.find(l => l.id === 'eigrptp'), N = L.make();
  const tip = (dev, cmds) => { let r = ''; for (const c of cmds) { const b = C.before(N, dev); const o = S.exec(N, dev, c); r = C.coach(N, b, c, o.out, L); } return r; };
  const expect = (dev, cmds, re) => { const t = tip(dev, cmds); if (!re.test(t)) say('coach', cmds.join(' / '), '→', t || '(rien)'); };
  expect('R2', ['enable', 'conf t', 'int s0/0/0', 'clock rate 128000'], /seulement du côté DCE/);
  expect('R2', ['ip address 10.1.1.2/30'], /notation \/30/);
  expect('R2', ['ip address 10.1.1.3 255.255.255.252'], /diffusion/);
  expect('R1', ['enable', 'conf t', 'line console 0', 'password cisco', 'exit'], /login oublié/);
  expect('R1', ['router eigrp 1', 'network 10.1.1.0 255.255.255.252'], /masque générique d'un \/30 est 0\.0\.0\.3/);
  expect('R3', ['enable', 'conf t', 'router eigrp 11'], /prévoit l'AS 1\./);
  expect('R3', ['show ip route'], /do show ip route/);
  expect('R1', ['exit', 'router eigrp 12'], /un seul numéro d'AS/);
  console.log('coach testé');
}
console.log(fails ? `${fails} échec(s)` : 'Tout est bon.'); process.exit(fails ? 1 : 0);
