/* Commandes du terminal Cisco hors labs : interfaces, table ARP, horloge, filtres, VLAN en liste, mots de passe. */
const S = require('cisco_sim.js');
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
const mk = () => S.mkNet([S.R('R1'), S.R('R2'), S.SW('SW1'), S.newPC('PC1', '192.168.1.1', '255.255.255.0', '192.168.1.254')],
  [['R1', 's0/0/0', 'R2', 's0/0/0'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['PC1', '', 'SW1', 'f0/1']]);
const N = mk(), x = (d, c) => String((S.exec(N, d, c) || {}).out || '');
const joue = (d, L) => { for (const c of L.split(';')) { const o = x(d, c.trim()); if (/^\s*% |\^/m.test(o)) say(d, c, '→', o); } };
const veut = (d, c, oui, non) => { const o = x(d, c); if (oui && !oui.test(o)) say(d, c, '→', o || '(rien)'); if (non && non.test(o)) say(d, c, 'ne devait pas contenir', String(non), '→', o); return o; };
joue('R1', 'enable;conf t;hostname R1;int g0/0;description LAN;ip address 192.168.1.254 255.255.255.0;no shut;int s0/0/0;ip address 10.0.0.1 255.255.255.252;clock rate 128000;bandwidth 512;no shut;end');
joue('R2', 'enable;conf t;hostname R2;int s0/0/0;ip address 10.0.0.2 255.255.255.252;bandwidth 512;no shut;int lo0;ip address 192.168.2.1 255.255.255.0;router ospf 1;network 10.0.0.0 0.0.0.3 area 0;network 192.168.2.0 0.0.0.255 area 0;end');
joue('R1', 'conf t;router ospf 1;network 10.0.0.0 0.0.0.3 area 0;end');
veut('R1', 'show interfaces', /GigabitEthernet0\/1 is administratively down/);
veut('R1', 'show interfaces g0/0', /is up, line protocol is up[\s\S]*Description: LAN[\s\S]*192\.168\.1\.254\/24/, /Serial/);
veut('R1', 'show interfaces s0/0/0', /BW 512 Kbit/);
veut('R1', 'show interfaces description', /Gi0\/0 +up +up +LAN/);
veut('R1', 'show running-config interface s0/0/0', /bandwidth 512[\s\S]*clock rate 128000/, /hostname/);
veut('R1', 'show ip route ospf', /\[110\/196\]/); // 100 000 / 512 = 195, + 1 pour la boucle locale
veut('R1', 'show ip interface brief | include up', /GigabitEthernet0\/0/, /administratively/);
veut('R1', 'show running-config | section router ospf', /^router ospf 1/, /interface/);
veut('R1', 'show running-config | begin line con', /^line con 0/);
veut('R1', 'show arp', /192\.168\.1\.254 +-/, /192\.168\.1\.1 /); // rien avant un échange
x('PC1', 'ping 192.168.1.254');
veut('R1', 'show ip arp', /192\.168\.1\.1 +0 /, /10\.0\.0\./); // pas d'ARP sur une liaison série
veut('R1', 'traceroute 192.168.2.1', /1 (10\.0\.0\.2|192\.168\.2\.1)/);
veut('R1', 'show clock', /\d\d:\d\d:\d\d\.\d{3} UTC/);
joue('R1', 'clock set 08:30:00 23 dec 2026'); veut('R1', 'show clock', /^08:30:0\d\.\d{3} UTC Wed Dec 23 2026/);
veut('R1', 'show flash', /c1900/); joue('R1', 'terminal length 0;terminal monitor;terminal no monitor');
joue('R1', 'conf t;security passwords min-length 8;login block-for 120 attempts 3 within 60;line con 0;history size 50;exit');
veut('R1', 'enable secret court', /too short - must be at least 8/); joue('R1', 'enable secret assezlong');
veut('R1', 'username bob secret abc', /too short/);
joue('R1', 'int g0/0;duplex full;speed 100;end'); veut('R1', 'show running-config', /security passwords min-length 8[\s\S]*login block-for 120 attempts 3 within 60[\s\S]*duplex full\n speed 100/);
joue('SW1', 'enable;conf t;vlan 20,30'); veut('SW1', 'name X', /un seul à la fois/);
joue('SW1', 'vlan 40;name TEL;int f0/1;switchport mode access;switchport access vlan 20;speed 100;end');
veut('SW1', 'show vlan id 20', /20 +VLAN0020[\s\S]*Fa0\/1/, /VLAN0030/); veut('SW1', 'show vlan id 99', /not found/); veut('SW1', 'show vlan brief', /30 +VLAN0030[\s\S]*40 +TEL/);
veut('SW1', 'show interfaces f0/1 switchport', /Administrative Mode: static access[\s\S]*Access Mode VLAN: 20 \(VLAN0020\)/);
veut('SW1', 'show interfaces f0/1', /up \(connected\)/); veut('SW1', 'show interfaces f0/5', /down \(notconnect\)/);
veut('SW1', 'show mac address-table dynamic', /DYNAMIC/, /STATIC/);
veut('SW1', 'ipv6 unicast-routing', /pas simulée ici/); veut('SW1', 'shw vlan', /Invalid|Translating|Unknown/, /pas simulée/);
console.log(fails ? fails + ' échec(s)' : 'commandes courantes testées');
