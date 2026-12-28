/* Commandes Cisco et Windows de 4a-cisco-complements.js. Les affichages attendus viennent de la documentation Cisco (Command Reference IOS 15
   et Catalyst 2960 15.0(2)SE) et des messages de Windows, relevés le 25/12/2026 : pas de ce que le simulateur affiche. */
const S = require('cisco_sim.js');
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
let N; const x = (d, c) => String((S.exec(N, d, c) || {}).out || '');
const joue = (d, L) => { for (const c of L.split(';')) { const o = x(d, c.trim()); if (/^\s*% |\^$|Simulateur/m.test(o)) say(d, c, '→', o); } };
const veut = (d, c, oui, non) => { const o = x(d, c); if (oui && !oui.test(o)) say(d, c, '→', o || '(rien)'); if (non && non.test(o)) say(d, c, 'ne devait pas contenir', String(non), '→', o); return o; };
const vrai = (t, v) => { if (!v) say(t); };
/* PC1 — SW1 — R1 — R2 (zone 0) — R3 (zone 1) — SW2 — PC2 */
const trois = () => { N = S.mkNet([S.R('R1'), S.R('R2'), S.R('R3'), S.SW('SW1'), S.SW('SW2'), S.newPC('PC1', '192.168.1.10', '255.255.255.0', '192.168.1.1'), S.newPC('PC2', '192.168.2.10', '255.255.255.0', '192.168.2.1')],
  [['R1', 'g0/0', 'SW1', 'g0/1'], ['SW1', 'f0/1', 'PC1', 'nic'], ['R1', 'g0/1', 'R2', 'g0/1'], ['R2', 'g0/0', 'R3', 'g0/0'], ['R3', 'g0/1', 'SW2', 'g0/1'], ['SW2', 'f0/1', 'PC2', 'nic']]);
  joue('R1', 'enable;conf t;hostname R1;int g0/0;ip address 192.168.1.1 255.255.255.0;no shut;int g0/1;ip address 10.0.0.1 255.255.255.252;no shut;end');
  joue('R2', 'enable;conf t;hostname R2;int g0/1;ip address 10.0.0.2 255.255.255.252;no shut;int g0/0;ip address 10.0.0.5 255.255.255.252;no shut;end');
  joue('R3', 'enable;conf t;hostname R3;int g0/0;ip address 10.0.0.6 255.255.255.252;no shut;int g0/1;ip address 192.168.2.1 255.255.255.0;no shut;end'); joue('SW1', 'enable'); joue('SW2', 'enable'); };

/* --- Pannes de ping : Windows dit d'où vient le refus --- */
trois();
veut('PC1', 'ping 192.168.1.77', /Réponse de 192\.168\.1\.10 : Impossible de joindre l'hôte de destination\.[\s\S]*reçus = 4, perdus = 0 \(perte 0%\)[\s\S]*Le ping a échoué/, /octets=32 temps/);
veut('PC1', 'ping 8.8.8.8', /Réponse de 192\.168\.1\.1 : Impossible de joindre l'hôte de destination\./);
veut('PC1', 'tracert 8.8.8.8', /1 +192\.168\.1\.1 +rapports : Impossible de joindre l'hôte de destination\./);
for (const c of ['ping 192.168.1.77', 'ping 8.8.8.8']) vrai('un ping refusé est un échec : ' + c, S.echec(c, x('PC1', c)));
joue('R1', 'conf t;ip route 192.168.2.0 255.255.255.0 10.0.0.2;end'); joue('R2', 'conf t;ip route 192.168.2.0 255.255.255.0 10.0.0.6;end');
veut('PC1', 'ping 192.168.2.10', /Délai d'attente de la demande dépassé\.[\s\S]*reçus = 0, perdus = 4 \(perte 100%\)/); // pas de route de retour : personne ne répond
joue('R3', 'conf t;ip route 192.168.1.0 255.255.255.0 10.0.0.5;end'); joue('R2', 'conf t;ip route 192.168.1.0 255.255.255.0 10.0.0.1;end');
veut('PC1', 'ping -n 2 192.168.2.10', /TTL=125[\s\S]*envoyés = 2, reçus = 2[\s\S]*Durée approximative des boucles en millisecondes/); // 128 moins 3 routeurs
veut('PC1', 'ping 192.168.1.1', /TTL=255/); veut('PC1', 'ping 10.0.0.2', /TTL=254/);
joue('R1', 'conf t;access-list 101 deny icmp any host 192.168.2.10;access-list 101 permit ip any any;int g0/0;ip access-group 101 in;end');
veut('PC1', 'ping 192.168.2.10', /Réponse de 192\.168\.1\.1 : Impossible de joindre le réseau de destination\./); joue('R1', 'conf t;int g0/0;no ip access-group 101 in;end');
/* R3 ne connaît pas 10.0.0.0/30 : le ping de R1 part avec 10.0.0.1 et ne revient pas ; avec l'adresse du LAN, il revient */
veut('R1', 'ping 192.168.2.10', /Success rate is 0 percent/); veut('R1', 'ping 192.168.2.10 source g0/0', /Packet sent with a source address of 192\.168\.1\.1 *\n!!!!!/); joue('R3', 'conf t;ip route 10.0.0.0 255.255.255.252 10.0.0.5;end'); N.devs.R1.arpc = {};
veut('R1', 'ping 192.168.2.10', /\n\.!!!!\nSuccess rate is 80 percent \(4\/5\)/); veut('R1', 'ping 192.168.2.10', /\n!!!!!\nSuccess rate is 100 percent \(5\/5\)/);
veut('R1', 'ping 192.168.2.10 source g0/2', /% Invalid/);
veut('R1', 'ping 192.168.77.1', /\n\.\.\.\.\.\nSuccess rate is 0 percent \(0\/5\)$/);
{ const m = N.devs.PC1.gw; N.devs.PC1.gw = null; veut('PC1', 'ping 192.168.2.10', /PING : échec de la transmission\. Défaillance générale\.[\s\S]*reçus = 0/); N.devs.PC1.gw = m; }
/* --- Autres commandes du PC --- */
veut('PC1', 'route print', /0\.0\.0\.0 +0\.0\.0\.0 +192\.168\.1\.1 +192\.168\.1\.10[\s\S]*192\.168\.1\.0 +255\.255\.255\.0 +On-link[\s\S]*Itinéraires persistants :/); veut('PC1', 'ipconfig /flushdns', /Cache de résolution DNS vidé/);
veut('PC1', 'ipconfig', /Adresse IPv4[ .]+: 192\.168\.1\.10\n/, /Adresse physique|Serveurs DNS/); veut('PC1', 'ipconfig /all', /Adresse physique[\s\S]*DHCP activé[ .]+: Non[\s\S]*Serveurs DNS/); veut('PC1', 'hostname', /^PC1$/);
veut('PC1', 'pathping 8.8.8.8', /existe sur un vrai Windows/); veut('PC1', 'pingg 8.8.8.8', /n'est pas reconnu/);

/* --- Table de routage --- */
veut('R1', 'show ip route', /\n {6}10\.0\.0\.0\/8 is variably subnetted, 2 subnets, 2 masks\nC {8}10\.0\.0\.0\/30 is directly connected, GigabitEthernet0\/1\nL {8}10\.0\.0\.1\/32 is directly connected/);
veut('R1', 'show ip route', /\nS {5}192\.168\.2\.0\/24 \[1\/0\] via 10\.0\.0\.2(\n|$)/);
veut('R1', 'show ip route 192.168.2.10', /^Routing entry for 192\.168\.2\.0\/24\n {2}Known via "static", distance 1, metric 0\n {2}Routing Descriptor Blocks:\n {2}\* 10\.0\.0\.2\n {6}Route metric is 0, traffic share count is 1$/);
veut('R1', 'show ip route 8.8.8.8', /% Network not in table/);
joue('R1', 'conf t;ip route 192.168.2.0 255.255.255.0 192.168.1.99 200;end'); // route flottante : elle attend que la première tombe
veut('R1', 'show ip route', /via 10\.0\.0\.2/, /192\.168\.1\.99/); joue('R1', 'conf t;int g0/1;shutdown;end'); veut('R1', 'show ip route', /\[200\/0\] via 192\.168\.1\.99/); joue('R1', 'conf t;int g0/1;no shutdown;end');
veut('R1', 'show running-config', /ip route 192\.168\.2\.0 255\.255\.255\.0 192\.168\.1\.99 200/);
joue('R1', 'conf t'); veut('R1', 'ip route 1.1.1.0 255.255.255.0 10.0.0.1', /%Invalid next hop address \(it's this router\)/); veut('R1', 'no ip route 9.9.9.0 255.255.255.0 10.0.0.2', /%No matching route to delete/); joue('R1', 'no ip route 192.168.2.0 255.255.255.0 10.0.0.2;no ip route 192.168.2.0 255.255.255.0 192.168.1.99 200;end');
joue('R2', 'conf t;no ip route 192.168.2.0 255.255.255.0 10.0.0.6;no ip route 192.168.1.0 255.255.255.0 10.0.0.1;end'); joue('R3', 'conf t;no ip route 192.168.1.0 255.255.255.0 10.0.0.5;no ip route 10.0.0.0 255.255.255.252 10.0.0.5;end');

/* --- OSPF : zones, DR, minuteries, priorité --- */
joue('R1', 'conf t;router ospf 1;router-id 1.1.1.1;network 192.168.1.0 0.0.0.255 area 0;network 10.0.0.0 0.0.0.3 area 0;end');
joue('R2', 'conf t;router ospf 1;router-id 2.2.2.2;int g0/1;ip ospf 1 area 0;int g0/0;ip ospf 1 area 1;ip ospf hello-interval 5;end'); joue('R3', 'conf t;router ospf 1;router-id 3.3.3.3;int g0/0;ip ospf 1 area 1;int g0/1;ip ospf 1 area 1;end');
veut('R3', 'show ip ospf neighbor', null, /FULL/); // hello 5 contre 10 : pas de voisinage
joue('R3', 'conf t;int g0/0;ip ospf hello-interval 5;end'); veut('R3', 'show ip ospf neighbor', /^2\.2\.2\.2 +1 +FULL\/BDR +\S+ +10\.0\.0\.5 +GigabitEthernet0\/0/m);
veut('R1', 'show ip route', /\nO IA {2}192\.168\.2\.0\/24 \[110\/3\] via 10\.0\.0\.2/); veut('R1', 'show ip route 192.168.2.1', /Known via "ospf 1", distance 110, metric 3, type inter area\n {2}Last update from 10\.0\.0\.2 on GigabitEthernet0\/1/);
veut('R1', 'show ip ospf interface g0/1', /Process ID 1, Router ID 1\.1\.1\.1, Network Type BROADCAST, Cost: 1\n[\s\S]*State BDR, Priority 1\n {2}Designated Router \(ID\) 2\.2\.2\.2, Interface address 10\.0\.0\.2[\s\S]*Hello 10, Dead 40, Wait 40, Retransmit 5/);
veut('R3', 'show ip ospf interface g0/0', /Hello 5, Dead 20/); veut('R1', 'show ip ospf interface brief', /^Interface {4}PID {3}Area {12}IP Address\/Mask {4}Cost {2}State Nbrs F\/C\n[\s\S]*Gi0\/1 +1 +0 +10\.0\.0\.1\/30 +1 +BDR +1\/1/);
veut('R2', 'show ip ospf', /Routing Process "ospf 1" with ID 2\.2\.2\.2[\s\S]*Number of areas in this router is 2\. 2 normal 0 stub 0 nssa[\s\S]*Area BACKBONE\(0\)[\s\S]*Area 1\n/);
veut('R1', 'show ip ospf database', /Router Link States \(Area 0\)[\s\S]*1\.1\.1\.1 +1\.1\.1\.1[\s\S]*2\.2\.2\.2 +2\.2\.2\.2[\s\S]*Net Link States \(Area 0\)[\s\S]*10\.0\.0\.2 +2\.2\.2\.2/, /3\.3\.3\.3/);
joue('R1', 'conf t;int g0/1;ip ospf priority 200;end'); veut('R2', 'show ip ospf neighbor', /1\.1\.1\.1 +200 +FULL\/DR /);
x('R1', 'conf t'); x('R1', 'router ospf 1'); x('R1', 'auto-cost reference-bandwidth 10000'); x('R1', 'end'); veut('R1', 'show ip ospf interface g0/1', /Cost: 10\n/);
joue('R1', 'conf t;router ospf 1;passive-interface default;end'); veut('R1', 'show ip ospf neighbor', null, /FULL/); joue('R1', 'conf t;router ospf 1;no passive-interface g0/1;end'); veut('R1', 'show ip ospf neighbor', /FULL/); veut('R1', 'show running-config', /passive-interface default\n no passive-interface GigabitEthernet0\/1/);
/* --- EIGRP, RIP --- */
for (const r of ['R1', 'R2']) { x(r, 'conf t'); for (const c of ['no router ospf 1', 'router eigrp 10', 'network 10.0.0.0', 'network 192.168.1.0', 'router rip', 'version 2', 'network 10.0.0.0', 'end']) x(r, c); }
veut('R1', 'show ip eigrp topology', /EIGRP-IPv4 Topology Table for AS\(10\)\/ID\([\d.]+\)[\s\S]*P 10\.0\.0\.4\/30, 1 successors, FD is 3072\n {8}via 10\.0\.0\.2 \(3072\/2816\), GigabitEthernet0\/1[\s\S]*P 192\.168\.1\.0\/24, 1 successors, FD is 2816\n {8}via Connected, GigabitEthernet0\/0/);
veut('R1', 'show ip rip database', /^10\.0\.0\.0\/8 +auto-summary\n10\.0\.0\.0\/30 +directly connected, GigabitEthernet0\/1\n10\.0\.0\.4\/30\n {4}\[1\] via 10\.0\.0\.2, 00:00:\d\d, GigabitEthernet0\/1/);

/* --- Voisins --- */
veut('R1', 'show cdp neighbors detail', /Device ID: R2\nEntry address\(es\):\n {2}IP address: 10\.0\.0\.2\n[\s\S]*Interface: GigabitEthernet0\/1, {2}Port ID \(outgoing port\): GigabitEthernet0\/1/); joue('R2', 'conf t;no cdp run;end'); veut('R1', 'show cdp neighbors detail', /Device ID: Switch/, /R2/); veut('R2', 'show cdp neighbors', /% CDP is not enabled/); joue('R2', 'conf t;cdp run;end'); veut('R1', 'show cdp neighbors', /R2/);
veut('R1', 'show lldp neighbors', /% LLDP is not enabled/); joue('R1', 'conf t;lldp run;end'); veut('R1', 'show lldp neighbors', /Total entries displayed: 0/); joue('R2', 'conf t;lldp run;end'); veut('R1', 'show lldp neighbors', /R2 +Gi0\/1 +120 +R +Gi0\/1/);
veut('R1', 'show ip interface g0/0', /GigabitEthernet0\/0 is up, line protocol is up\n {2}Internet address is 192\.168\.1\.1\/24\n[\s\S]*Inbound {2}access list is not set/);

/* --- Sessions d'appareil en appareil, comptes privilégiés, mots de passe déjà chiffrés --- */
joue('R2', 'conf t;username admin privilege 15 secret Cisco123;username lea secret Lea12345;line vty 0 4;login local;transport input telnet;end');
veut('R1', 'telnet 10.0.0.2', /Trying 10\.0\.0\.2 \.\.\. Open[\s\S]*User Access Verification/); x('R1', 'admin'); x('R1', 'Cisco123'); vrai('un compte de niveau 15 arrive directement en mode privilégié', S.prompt(N.devs.R1, N) === 'R2#');
veut('R1', 'show running-config | include hostname', /hostname R2/); veut('R1', 'exit', /closed by foreign host/); vrai('retour sur R1', S.prompt(N.devs.R1, N) === 'R1#');
x('R1', 'telnet 10.0.0.2'); x('R1', 'lea'); x('R1', 'Lea12345'); vrai('un compte ordinaire arrive en mode utilisateur', S.prompt(N.devs.R1, N) === 'R2>'); x('R1', 'exit');
veut('R1', 'ssh -l admin 10.0.0.2', /% Connection refused by remote host/); veut('R1', 'telnet 10.0.0.77', /% (Connection timed out|Destination)/);
{ const h = /enable secret 5 (\S+)/, c = () => h.exec(x('R3', 'show running-config'))[1]; joue('R3', 'conf t;enable secret class;end'); const e = c(); joue('R3', 'conf t;no enable secret;enable secret 5 ' + e + ';end'); vrai('empreinte gardée telle quelle', c() === e); x('R3', 'disable'); x('R3', 'enable'); x('R3', 'mauvais'); x('R3', ''); x('R3', ''); N.devs.R3.pend = null; x('R3', 'enable'); x('R3', 'class'); vrai('le bon mot de passe ouvre, même donné en empreinte', S.prompt(N.devs.R3, N) === 'R3#'); }
joue('R3', 'conf t'); veut('R3', 'enable secret 5 class', /not a valid encrypted secret/); joue('R3', 'end');

/* --- HSRP : suivi d'une interface --- */
N = S.mkNet([S.R('R1'), S.R('R2'), S.SW('SW1'), S.SW('SW9')], [['R1', 'g0/0', 'SW1', 'g0/1'], ['R2', 'g0/0', 'SW1', 'g0/2'], ['R1', 'g0/1', 'SW9', 'g0/1']]);
joue('R1', 'enable;conf t;int g0/1;ip address 10.9.9.1 255.255.255.0;no shut;int g0/0;ip address 192.168.1.2 255.255.255.0;no shut;standby version 2;standby 1 ip 192.168.1.1;standby 1 priority 105;standby 1 preempt;standby 1 track g0/1;end');
joue('R2', 'enable;conf t;int g0/0;ip address 192.168.1.3 255.255.255.0;no shut;standby version 2;standby 1 ip 192.168.1.1;standby 1 preempt;end');
veut('R1', 'show standby', /Group 1 \(version 2\)[\s\S]*State is Active[\s\S]*0000\.0c9f\.f001[\s\S]*Priority 105 \(configured 105\)\n {4}Track interface GigabitEthernet0\/1 state Up decrement 10/);
joue('R1', 'conf t;int g0/1;shutdown;end'); veut('R1', 'show standby', /State is Standby[\s\S]*Priority 95 \(configured 105\)\n {4}Track interface GigabitEthernet0\/1 state Down/); veut('R2', 'show standby', /State is Active/);
joue('R2', 'conf t;int g0/0;standby version 1;end'); veut('R1', 'show standby', /State is Active/); // versions différentes : chacun se croit seul

/* --- Adresse secondaire --- */
joue('R2', 'conf t;int g0/0;ip address 172.16.0.1 255.255.255.0 secondary;end'); veut('R2', 'show running-config', /ip address 172\.16\.0\.1 255\.255\.255\.0 secondary\n ip address 192\.168\.1\.3/); veut('R2', 'show ip route', /172\.16\.0\.0\/24 is directly connected/);

/* --- Switch --- */
joue('SW1', 'enable;conf t;vlan 10;name COMPTA;int f0/1;switchport access vlan 10;int f0/9;switchport mode trunk;switchport trunk allowed vlan 1,10,20;switchport trunk allowed vlan remove 20;end');
veut('SW1', 'show running-config', /switchport trunk allowed vlan 1,10\n/); veut('SW1', 'show vlan name COMPTA', /10 +COMPTA +active/); veut('SW1', 'show vlan name RIEN', /not found in current VLAN database/);
veut('SW1', 'show interfaces switchport', /Name: Fa0\/1\n[\s\S]*Name: Gi0\/2\n/); veut('SW1', 'show spanning-tree summary', /Name {19}Blocking Listening Learning Forwarding STP Active[\s\S]*VLAN0001 +0 +0 +0 +2 +2/); veut('SW1', 'show spanning-tree', /Hello Time {3}2 sec {2}Max Age 20 sec {2}Forward Delay 15 sec[\s\S]*Aging Time {2}300 sec/); veut('SW1', 'show port-security address', /Secure Mac Address Table/);
/* vlan.dat : les VLAN restent après un redémarrage sans enregistrer, le reste s'en va */
x('SW1', 'reload'); { let k = 0; while (N.devs.SW1.pend && k++ < 5) x('SW1', /yes\/no/.test(S.prompt(N.devs.SW1, N)) ? 'no' : ''); } x('SW1', 'enable'); veut('SW1', 'show vlan brief', /10 +COMPTA/); veut('SW1', 'show running-config', null, /switchport access vlan 10/);
x('SW1', 'delete flash:vlan.dat'); x('SW1', ''); x('SW1', ''); x('SW1', 'reload'); { let k = 0; while (N.devs.SW1.pend && k++ < 5) x('SW1', /yes\/no/.test(S.prompt(N.devs.SW1, N)) ? 'no' : ''); } x('SW1', 'enable'); veut('SW1', 'show vlan brief', /default/, /COMPTA/);

/* --- Vraies commandes non simulées : jamais « faute de frappe » ; et l'inverse --- */
x('R1', 'conf t'); for (const c of ['snmp-server view V iso included', 'ntp peer 10.0.0.1', 'ipv6 dhcp pool X', 'crypto pki trustpoint X', 'aaa new-model', 'router bgp 1']) veut('R1', c, /existe sur un vrai Cisco/); for (const c of ['hostnam', 'ip rout 1', 'interfce g0/0', 'zzz']) veut('R1', c, null, /existe sur un vrai Cisco/); x('R1', 'end');
for (const [q, t, L, w] of S.VRAI) { vrai('groupe connu : ' + t, q === 'bientôt' || q === 'non'); vrai('explication : ' + t, w.length > 10); }

/* --- Rejouer une configuration : l'affichage du simulateur se relit lui-même, sans rien perdre --- */
trois(); joue('R1', 'conf t;username admin privilege 15 secret Cisco123;enable secret class;service password-encryption;line con 0;password cisco;login;exit;banner motd #Acces reserve#;router ospf 1;network 10.0.0.0 0.0.0.3 area 0;exit;access-list 1 permit 192.168.1.0 0.0.0.255;ip nat inside source list 1 interface g0/1 overload;int g0/0;ip nat inside;int g0/1;ip nat outside;ip ospf hello-interval 5;exit;ip route 0.0.0.0 0.0.0.0 10.0.0.2 5;ip name-server 8.8.8.8;end');
const run = d => x(d, 'show running-config').replace(/^[\s\S]*?\nversion/, 'version'), A = run('R1'); N.devs.R3 = Object.assign(S.R('R3'), { mac: N.devs.R3.mac }); { const r = S.charge(N, 'R3', x('R1', 'show running-config')); vrai('aucune ligne refusée : ' + JSON.stringify(r.non), r.non.length === 0); x('R3', 'enable'); x('R3', 'class'); vrai('mot de passe repris', S.prompt(N.devs.R3, N) === 'R1#'); const B = run('R3'); if (A !== B) { const a = A.split('\n'), b = B.split('\n'), k = a.findIndex((l, i) => l !== b[i]); say('configuration relue différente, ligne', k, ':', a.slice(k, k + 3).join(' | '), '///', b.slice(k, k + 3).join(' | ')); } }
/* Un en-tête refusé emporte tout son bloc : ses lignes ne vont pas sur l'interface d'avant */
{ const d = S.R('R4'); N.devs.R4 = d; const r = S.charge(N, 'R4', 'interface GigabitEthernet0/0\n ip address 10.1.1.1 255.255.255.0\n no shutdown\n!\ninterface GigabitEthernet7/7\n ip address 10.2.2.2 255.255.255.0\n!\nntp peer 10.0.0.9\nhostnme Z\nhostname R4\nend');
  vrai('interface absente : bloc sauté', d.ifs['GigabitEthernet0/0'].ip === S.ip2n('10.1.1.1') && r.non.filter(q => q.genre === 'bloc').length === 1); vrai('raisons distinctes : ' + r.non.map(q => q.genre), r.non.map(q => q.genre).join() === 'refus,bloc,simu,refus'); vrai('la suite est lue', d.hostname === 'R4'); }
/* Un serveur publié : sans « ip nat inside » de son côté, la réponse garde son adresse privée */
N = S.mkNet([S.R('R1'), S.R('FAI'), Object.assign(S.newPC('SRV1', '192.168.10.10', '255.255.255.0', '192.168.10.1'), { role: 'srv', web: true }), S.newPC('PC2', '203.0.113.6', '255.255.255.252', '203.0.113.5')], [['SRV1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'FAI', 'g0/0'], ['FAI', 'g0/1', 'PC2', '']]);
joue('R1', 'enable;conf t;int g0/0;ip address 192.168.10.1 255.255.255.0;no shut;int g0/1;ip address 203.0.113.2 255.255.255.252;ip nat outside;no shut;exit;ip route 0.0.0.0 0.0.0.0 203.0.113.1;ip nat inside source static tcp 192.168.10.10 80 203.0.113.2 80;end'); joue('FAI', 'enable;conf t;int g0/0;ip address 203.0.113.1 255.255.255.252;no shut;int g0/1;ip address 203.0.113.5 255.255.255.252;no shut;end');
{ const o = { proto: 'tcp', dport: 80 }, r = S.ping(N, 'PC2', S.ip2n('203.0.113.2'), o), t = InspecteurIOS.suit(N, 'PC2', S.ip2n('203.0.113.2'), o); vrai('publié sans « ip nat inside » : pas de réponse', !r.ok && r.aller && r.bwhy === 'natret'); vrai('et l\'inspecteur dit pourquoi : ' + t.pourquoi, /Gi0\/0 de R1 n'est pas marquée « ip nat inside »/.test(t.pourquoi) && t.etapes[t.etapes.length - 1].dev === 'R1' && t.etapes[t.etapes.length - 1].fin === 'ko'); joue('R1', 'conf t;int g0/0;ip nat inside;end'); vrai('avec : il répond', S.ping(N, 'PC2', S.ip2n('203.0.113.2'), o).ok); }
console.log(fails ? fails + ' échec(s)' : 'ok');
