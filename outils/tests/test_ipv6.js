/* IPv6 (4d-ipv6.js) : adresses, annonces du routeur, SLAAC, DHCPv6, routes statiques, OSPFv3.
   Ce qui est attendu vient des RFC 4291, 4861, 4862, 5952, 9915 et de la documentation Cisco relevée le 25/12/2026 (ipv6-cr-book, 112100, 113328, 213272). Ce qui n'y est pas est marqué « non confirmé ». */
const S = require('cisco_sim.js'), V = S.V6;
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
let N; const x = (d, c) => String((S.exec(N, d, c) || {}).out || '');
const joue = (d, L) => { for (const c of L.split(';')) { const r = x(d, c.trim()); if (/^\s*% (Inv|Inc|Amb)|\^$|Simulateur/m.test(r)) say(d, c, '→', r); } };
const veut = (d, c, oui, non) => { const r = x(d, c); if (oui && !oui.test(r)) say(d, c, '→', r || '(rien)'); if (non && non.test(r)) say(d, c, 'ne devait pas contenir', String(non), '→', r); return r; };
const vrai = (t, v) => { if (!v) say(t); }, egal = (t, a, b) => { if (a !== b) say(t, ':', a, 'au lieu de', b); }, D = i => N.devs[i];

/* --- Lire et écrire une adresse --- */
for (const [a, b] of [['2001:DB8:0:0:0:0:0:1', '2001:db8::1'], ['2001:0db8:0000:0001:0000:0000:0000:0001', '2001:db8:0:1::1'], ['::', '::'], ['::1', '::1'], ['fe80::', 'fe80::'], ['2001:db8:0:1:1:1:1:1', '2001:db8:0:1:1:1:1:1'], ['2001:0:0:1:0:0:0:1', '2001:0:0:1::1'], ['2001:db8:0:0:1:0:0:1', '2001:db8::1:0:0:1'], ['1::2:0:0:0:0:3', '1:0:2::3']]) egal('écrire ' + a, V.ecris(V.lis(a) || V.Z32), b);
for (const a of ['', '1', '2001:db8', '2001:db8:::1', '2001::1::2', '12345::1', 'g::1', ':1::2', '1:2:3:4:5:6:7:8:9', '1:2:3:4:5:6:7::8', '1:2:3:4:5:6:7:', '192.168.1.1']) vrai('refuse « ' + a + ' »', V.lis(a) == null);
vrai('longueur', V.lisP('2001:db8::1/64').l === 64 && !V.lisP('2001:db8::1/129') && !V.lisP('2001:db8::1'));
for (const [a, n] of [['fe80::1', 'lien-local'], ['febf::1', 'lien-local'], ['ff02::1', 'multicast'], ['fd00::1', 'locale unique'], ['fc00::1', 'locale unique'], ['2001:db8::1', 'documentation'], ['2a01::1', 'globale'], ['3fff::1', 'globale'], ['::1', 'boucle locale'], ['::', 'non précisée']]) egal('nature ' + a, V.nature(V.lis(a)), n);
egal('EUI-64 (exemple du RFC 4291 : 34-56-78-9A-BC-DE)', V.eui('3456.789a.bcde'), '3656789abcde'.replace(/^(.{6})/, '$1fffe'));
egal('réseau', V.ecris(V.reseau(V.lis('2001:db8:1:2:3:4:5:6'), 60)), '2001:db8:1::');

/* --- Un routeur, un PC, un serveur sur le même switch ; R2 derrière une liaison série, avec un PC --- */
const reseau = () => { N = S.mkNet([S.R('R1'), S.R('R2'), S.SW('SW1'), S.newPC('PC1'), S.newPC('PC2'), Object.assign(S.newPC('SRV'), { role: 'srv', web: true })],
  [['PC1', '', 'SW1', 'f0/1'], ['SRV', '', 'SW1', 'f0/2'], ['SW1', 'g0/1', 'R1', 'g0/0'], ['R1', 's0/0/0', 'R2', 's0/0/0'], ['R2', 'g0/0', 'PC2', '']]);
  joue('R1', 'enable;conf t;hostname R1;int g0/0;no shut;int s0/0/0;clock rate 64000;no shut;end'); joue('R2', 'enable;conf t;hostname R2;int g0/0;no shut;int s0/0/0;no shut;end'); };
const e6 = i => V.monte(N).v6.pc[i], adr = i => e6(i).adr.map(o => V.ecris(o.a));
reseau(); vrai('un PC a toujours une adresse lien-local', V.estLL(e6('PC1').ll) && !e6('PC1').adr.length && !e6('PC1').gw.length);
veut('PC1', 'ipconfig', /^ {3}Adresse IPv6 de liaison locale\. \. \. \. \.: fe80::[0-9a-f:]+%11$/m, /Adresse IPv6\. /);
veut('R1', 'show ipv6 interface brief', /^GigabitEthernet0\/0 +\[up\/up\]\n {4}unassigned\nGigabitEthernet0\/1 +\[administratively down\/down\]/); veut('R1', 'show ipv6 interface', /^$/);
joue('R1', 'conf t;int g0/0;ipv6 address 2001:db8:1::1/64;end');
/* pas de routage IPv6 : pas d'annonce, donc pas d'adresse */
vrai('sans unicast-routing, pas d\'annonce', !V.monte(N).v6.ra.length && !adr('PC1').length); veut('R1', 'show ipv6 interface g0/0', /FF02::1\n {4}FF02::1:FF/, /FF02::2\n|router advert/);
veut('PC1', 'ping -n 1 2001:db8:1::1', /Défaillance générale/); vrai('la raison est dite', /lien-local/.test(V.pourquoi(N, V.ping(N, 'PC1', '2001:db8:1::1'), 'PC1')));
joue('R1', 'conf t;ipv6 unicast-routing;end'); const L1 = adr('PC1');
vrai('SLAAC : une adresse dans le réseau annoncé', L1.length === 1 && /^2001:db8:1:0:/.test(L1[0])); vrai('SLAAC : la fin n\'est pas tirée de la MAC (Windows)', !/ff:fe/.test(L1[0]));
egal('la passerelle est l\'adresse lien-local du routeur', V.ecris(e6('PC1').gw[0]), V.ecris(V.llDe(D('R1'), 'GigabitEthernet0/0'))); vrai('lien-local EUI-64 sur Cisco', /ff:fe/.test(V.ecris(e6('PC1').gw[0])));
veut('PC1', 'ipconfig', /^ {3}Adresse IPv6\. \. \. \. \. \. \. \. \. \. \. \. \. \.: 2001:db8:1:0:[0-9a-f:]+\n {3}Adresse IPv6 de liaison locale[^\n]+\n {3}Passerelle par défaut\. \. \. \. \. \. \. \. \. : fe80::[0-9a-f:]+%11$/m);
veut('PC1', 'ping 2001:DB8:1::1', /Réponse de 2001:db8:1::1 : temps<1ms\n[\s\S]*reçus = 4, perdus = 0/); vrai('ping vu', D('PC1').seen['ping 2001:db8:1::1'] === true);
veut('PC1', 'ping fe80::1', /Impossible de joindre l'hôte de destination/); veut('PC1', 'ping ::1', /Réponse de ::1 : temps<1ms/); veut('PC1', 'ping 2001:db8::1::2', /n'a pas pu trouver/);
veut('R1', 'show ipv6 neighbors', /^IPv6 Address +Age Link-layer Addr State Interface\n2001:DB8:1:0:[0-9A-F:]+ +0 [0-9a-f.]{14}  REACH Gi0\/0$/); veut('PC1', 'netsh interface ipv6 show neighbors', /2001:db8:1::1 +00-50-79/);
veut('R1', 'show ipv6 interface g0/0', /^GigabitEthernet0\/0 is up, line protocol is up\n {2}IPv6 is enabled, link-local address is FE80::250:79FF:FE[0-9A-F:]+\n {2}No Virtual link-local address\(es\):\n {2}Global unicast address\(es\):\n {4}2001:DB8:1::1, subnet is 2001:DB8:1::\/64\n {2}Joined group address\(es\):\n {4}FF02::1\n {4}FF02::2\n {4}FF02::1:FF[\s\S]*ND router advertisements are sent every 200 seconds\n {2}ND router advertisements live for 1800 seconds\n[\s\S]*Hosts use stateless autoconfig for addresses\.$/);
/* un préfixe qui n'est pas /64 : pas de SLAAC (RFC 2464, Cisco 213272) */
joue('R1', 'conf t;int g0/0;no ipv6 address 2001:db8:1::1/64;ipv6 address 2001:db8:1::1/72;end'); vrai('/72 : pas de SLAAC, mais une passerelle', !adr('PC1').length && e6('PC1').gw.length === 1);
joue('R1', 'conf t;int g0/0;no ipv6 address;ipv6 address 2001:db8:1::/64 eui-64;ipv6 address fe80::1 link-local;end'); veut('R1', 'show ipv6 interface brief', /\[up\/up\]\n {4}FE80::1\n {4}2001:DB8:1:0:250:79FF:FE/); veut('R1', 'show running-config', /^ duplex auto\n speed auto\n ipv6 address FE80::1 link-local\n ipv6 address 2001:DB8:1::\/64 eui-64$/m); veut('R1', 'show running-config', /^ipv6 unicast-routing$/m);
veut('PC1', 'ipconfig', /Passerelle par défaut[ .]+: fe80::1%11/); joue('R1', 'conf t;int g0/0;no ipv6 address 2001:db8:1::/64 eui-64;ipv6 address 2001:db8:1::1/64;end'); vrai('une seule adresse reste', D('R1').ifs['GigabitEthernet0/0'].v6.a.length === 1);
/* suppress : le PC qui demande a encore sa réponse ; suppress all : plus rien */
joue('R1', 'conf t;int g0/0;ipv6 nd ra suppress;end'); vrai('suppress', adr('PC1').length === 1); joue('R1', 'conf t;int g0/0;ipv6 nd ra suppress all;end'); vrai('suppress all', !adr('PC1').length && !e6('PC1').gw.length); joue('R1', 'conf t;int g0/0;no ipv6 nd ra suppress all;end');
/* refus */
x('R1', 'conf t'); x('R1', 'int g0/0'); for (const [c, r] of [['ipv6 address 2001:db8::zz/64', /% Invalid/], ['ipv6 address 2001:db8:5::1', /% (Invalid|Incomplete)/], ['ipv6 address ff02::5/64', /multicast/], ['ipv6 address fe80::9/64', /link-local/], ['ipv6 address 2001:db8::9 link-local', /FE80/]]) veut('R1', c, r); x('R1', 'end'); egal('rien d\'ajouté', D('R1').ifs['GigabitEthernet0/0'].v6.a.length, 1);

/* --- DHCPv6 --- */
D('SRV').v6 = { a: V.lis('2001:db8:1::10'), l: 64 }; D('SRV').d6 = { on: 1, p: V.lis('2001:db8:1::'), dns: V.lis('2001:db8:1::10') };
vrai('sans drapeau M, personne ne demande', !e6('PC1').adr.some(o => o.q === 'dhcp') && !e6('PC1').dns.length);
joue('R1', 'conf t;int g0/0;ipv6 nd other-config-flag;end'); vrai('drapeau O : DNS seulement', e6('PC1').dns.length === 1 && e6('PC1').adr.length === 1 && e6('PC1').adr[0].q === 'slaac'); veut('PC1', 'ipconfig /all', /Serveurs DNS[ .]+: 2001:db8:1::10/); veut('R1', 'show ipv6 interface g0/0', /Hosts use stateless autoconfig for addresses\.\n {2}Hosts use DHCP to obtain other configuration\.$/);
joue('R1', 'conf t;int g0/0;ipv6 nd managed-config-flag;end'); egal('drapeau M seul : deux adresses (Cisco 213272)', e6('PC1').adr.map(o => o.q).sort().join(), 'dhcp,slaac'); veut('R1', 'show ipv6 interface g0/0', /Hosts use DHCP to obtain routable addresses\./);
joue('R1', 'conf t;int g0/0;ipv6 nd prefix default 2592000 604800 no-autoconfig;end'); egal('no-autoconfig : DHCPv6 seulement', e6('PC1').adr.map(o => o.q).join(), 'dhcp'); vrai('la passerelle vient toujours du routeur', V.ecris(e6('PC1').gw[0]) === 'fe80::1');
veut('PC1', 'ping -n 1 2001:db8:1::10', /Réponse de/); veut('PC1', 'curl http://[2001:db8:1::10]/', /Serveur web/); veut('PC1', 'tnc 2001:db8:1::10 -port 445', /False/);
joue('R1', 'conf t;int g0/0;no ipv6 nd prefix default;ipv6 nd prefix 2001:db8:1::/64 2592000 604800 no-autoconfig;end'); egal('même effet avec le préfixe écrit', e6('PC1').adr.map(o => o.q).join(), 'dhcp');
D('SRV').d6.on = 0; vrai('service arrêté : plus d\'adresse', !adr('PC1').length && /DHCPv6/.test(V.pourquoi(N, V.ping(N, 'PC1', '2001:db8:2::1'), 'PC1'))); vrai('sur le même lien, l\'adresse fe80 suffit', V.ping(N, 'PC1', '2001:db8:1::1').ok); D('SRV').d6.on = 1; D('SRV').v6.a = V.lis('2001:db8:9::10'); vrai('serveur hors du réseau distribué', !adr('PC1').length); D('SRV').v6.a = V.lis('2001:db8:1::10'); vrai('revient', adr('PC1').length === 1);
veut('R1', 'show running-config', /ipv6 nd prefix 2001:DB8:1::\/64 2592000 604800 no-autoconfig\n ipv6 nd managed-config-flag\n ipv6 nd other-config-flag/);

/* --- Routes --- */
joue('R1', 'conf t;int s0/0/0;ipv6 address 2001:db8:12::1/64;end'); joue('R2', 'conf t;ipv6 unicast-routing;int s0/0/0;ipv6 address 2001:db8:12::2/64;int g0/0;ipv6 address 2001:db8:2::1/64;ipv6 address fe80::2 link-local;end');
const p2 = adr('PC2')[0]; vrai('PC2 a son adresse', /^2001:db8:2:/.test(p2)); let r = V.ping(N, 'PC1', p2); vrai('R1 n\'a pas de route', !r.ok && r.why === 'drop' && r.at === 'R1'); veut('PC1', 'ping -n 1 ' + p2, /Impossible de joindre le réseau de destination[\s\S]*a échoué/);
joue('R1', 'conf t;ipv6 route 2001:db8:2::/64 2001:db8:12::2;end'); r = V.ping(N, 'PC1', p2); vrai('il manque le retour', !r.ok && r.aller && r.bat === 'R2' && /réponse ne revient pas/.test(V.pourquoi(N, r, 'PC1')));
joue('R2', 'conf t;ipv6 route ::/0 s0/0/0;end'); vrai('aller et retour', V.ping(N, 'PC1', p2).ok); veut('PC1', 'tracert ' + p2, new RegExp(`1 .*2001:db8:1::1\\n.*2 .*2001:db8:12::2\\n.*3 .*${p2}`));
veut('R1', 'show ipv6 route', /^IPv6 Routing Table - default - 6 entries\nCodes: C - Connected, L - Local, S - Static, U - Per-user Static route\n[\s\S]*\nC {3}2001:DB8:1::\/64 \[0\/0\]\n {5}via GigabitEthernet0\/0, directly connected\nL {3}2001:DB8:1::1\/128 \[0\/0\]\n {5}via GigabitEthernet0\/0, receive\nS {3}2001:DB8:2::\/64 \[1\/0\]\n {5}via 2001:DB8:12::2\nC {3}2001:DB8:12::\/64[\s\S]*\nL {3}FF00::\/8 \[0\/0\]\n {5}via Null0, receive$/);
veut('R2', 'show ipv6 route static', /S {3}::\/0 \[1\/0\]\n {5}via Serial0\/0\/0, directly connected$/, /DB8:2/); veut('R1', 'show ipv6 static', /^\* 2001:DB8:2::\/64, via nexthop 2001:DB8:12::2, distance 1$/m);
veut('R1', 'show running-config', /^ip classless\nipv6 route 2001:DB8:2::\/64 2001:DB8:12::2$/m);
/* prochain saut lien-local : il faut dire par où sortir (non confirmé chez Cisco : le texte exact du refus) */
x('R1', 'conf t'); veut('R1', 'ipv6 route 2001:db8:9::/64 fe80::2', /Interface has to be specified for a link-local nexthop/); joue('R1', 'no ipv6 route 2001:db8:2::/64 2001:db8:12::2'); vrai('sans route', !V.ping(N, 'PC1', p2).ok); joue('R1', 'ipv6 route 2001:db8:2::/64 s0/0/0 ' + V.ecris(V.llDe(D('R2'), 'Serial0/0/0'))); vrai('prochain saut lien-local', V.ping(N, 'PC1', p2).ok); x('R1', 'end'); veut('R1', 'show ipv6 route', /S {3}2001:DB8:2::\/64 \[1\/0\]\n {5}via FE80::[0-9A-F:]+, Serial0\/0\/0\n/);
/* sans routage IPv6, R2 ne transmet plus */
joue('R2', 'conf t;no ipv6 unicast-routing;end'); r = V.ping(N, 'PC1', '2001:db8:2::1'); vrai('R2 répond encore pour lui', r.ok); D('PC2').v6 = { a: V.lis('2001:db8:2::20'), l: 64, gw: V.lis('fe80::2') }; r = V.ping(N, 'PC1', '2001:db8:2::20'); vrai('mais il ne transmet plus', !r.ok && r.why === 'l2' && /unicast-routing/.test(V.pourquoi(N, r, 'PC1'))); joue('R2', 'conf t;ipv6 unicast-routing;end'); vrai('PC2 en adresse fixe', V.ping(N, 'PC1', '2001:db8:2::20').ok);
/* ping d'un routeur */
veut('R1', 'ping 2001:db8:12::2', /^Type escape sequence to abort\.\nSending 5, 100-byte ICMP Echos to 2001:DB8:12::2, timeout is 2 seconds:\n!!!!!\nSuccess rate is 100 percent \(5\/5\)/); veut('R1', 'ping ipv6 2001:db8:2::20', /!!!!!/); veut('R1', 'ping 2001:db8:77::1', /No valid route/);
x('R1', 'ping fe80::2'); veut('R1', 's0/0/0', /\.\.\.\.\./); x('R2', 'ping fe80::1'); veut('R2', 'g0/0', /\.\.\.\.\./); x('R1', 'ping fe80::1'); veut('R1', 'g0/0', /%GigabitEthernet0\/0\n!!!!!/);
veut('R1', 'traceroute 2001:db8:2::20', /1 2001:DB8:12::2 .*\n {2}2 2001:DB8:2::20/);
/* route statique de secours */
joue('R1', 'conf t;ipv6 route 2001:db8:2::/64 2001:db8:12::99 200;end'); vrai('une route de distance 200 attend', !/12::99/.test(x('R1', 'show ipv6 route'))); 
/* PC : à la main */
D('PC1').v6 = null; joue('PC1', 'netsh interface ipv6 add address "Ethernet" 2001:db8:1::50/64'); vrai('adresse posée', adr('PC1').includes('2001:db8:1::50')); veut('PC1', 'netsh interface ipv6 show addresses', /Manuel.*2001:db8:1::50/); vrai('la passerelle reste celle du routeur', e6('PC1').gw.length === 1); joue('PC1', 'netsh interface ipv6 add route ::/0 "Ethernet" fe80::1'); vrai('ping depuis l\'adresse fixe', V.ping(N, 'PC1', '2001:db8:2::20').ok && V.ecris(V.ping(N, 'PC1', '2001:db8:2::20').src) === '2001:db8:1::50');
veut('PC1', 'netsh interface ipv6 delete address "Ethernet" 2001:db8:1::50', /^$/); vrai('retirée', !adr('PC1').includes('2001:db8:1::50'));
/* doublon */
D('PC1').v6 = { a: V.lis('2001:db8:1::10'), l: 64 }; vrai('doublon : une seule machine garde l\'adresse', V.monte(N).v6.dup.length === 1); x('R1', 'conf t'); x('R1', 'int g0/0'); D('PC1').v6 = null;
D('R1').startup = null; x('R1', 'end');

/* --- OSPFv3 : R1 -- R2 -- R3, zone 0 puis zone 1 --- */
const tri = () => { N = S.mkNet([S.R('R1'), S.R('R2'), S.R('R3'), S.newPC('PC1'), S.newPC('PC3')], [['PC1', '', 'R1', 'g0/0'], ['R1', 'g0/1', 'R2', 'g0/0'], ['R2', 'g0/1', 'R3', 'g0/1'], ['R3', 'g0/0', 'PC3', '']]);
  joue('R1', 'enable;conf t;hostname R1;ipv6 unicast-routing;int g0/0;ipv6 address 2001:db8:1::1/64;no shut;int g0/1;ipv6 address 2001:db8:12::1/64;no shut'); joue('R2', 'enable;conf t;hostname R2;ipv6 unicast-routing;int g0/0;ipv6 address 2001:db8:12::2/64;no shut;int g0/1;ipv6 address 2001:db8:23::2/64;no shut'); joue('R3', 'enable;conf t;hostname R3;ipv6 unicast-routing;int g0/0;ipv6 address 2001:db8:3::1/64;no shut;int g0/1;ipv6 enable;no shut'); };
tri(); veut('R1', 'ipv6 router ospf 1', /%OSPFv3-4-NORTRID: OSPFv3 process 1 could not pick a router-id, please configure manually/); vrai('mode', S.prompt(D('R1'), N) === 'R1(config-rtr)#'); x('R1', 'end'); veut('R1', 'show ipv6 ospf', /NORTRID/); joue('R1', 'conf t;ipv6 router ospf 1;router-id 1.1.1.1;passive-interface g0/0;exit;int g0/0;ipv6 ospf 1 area 0;int g0/1;ipv6 ospf 1 area 0;end');
joue('R2', 'ipv6 router ospf 1;router-id 2.2.2.2;exit;int g0/0'); veut('R2', 'ipv6 ospf 1 area 0', /%OSPFv3-5-ADJCHG: Process 1, Nbr 1\.1\.1\.1 on GigabitEthernet0\/0 from LOADING to FULL, Loading Done/); joue('R2', 'int g0/1;ipv6 ospf 1 area 1;end');
joue('R3', 'ipv6 router ospf 1;router-id 3.3.3.3;exit;int g0/0;ipv6 ospf 1 area 1;int g0/1;ipv6 ospf 1 area 1;end');
x('R2', ''); veut('R2', 'show ipv6 ospf neighbor', /^Neighbor ID +Pri +State +Dead Time +Interface ID +Interface\n1\.1\.1\.1 +1 +FULL\/BDR +00:00:3\d +\d +GigabitEthernet0\/0\n3\.3\.3\.3 +1 +FULL\/DR +00:00:3\d +\d +GigabitEthernet0\/1$/);
veut('R1', 'show ipv6 route ospf', /OI {2}2001:DB8:3::\/64 \[110\/3\]\n {5}via FE80::[0-9A-F:]+, GigabitEthernet0\/1\nOI {2}2001:DB8:23::\/64 \[110\/2\]/); veut('R3', 'show ipv6 route', /OI {2}2001:DB8:1::\/64 \[110\/3\]/);
vrai('de bout en bout, même si R3 n\'a pas d\'adresse globale sur la liaison', V.ping(N, 'PC1', adr('PC3')[0]).ok);
veut('R2', 'show ipv6 ospf', /^ Routing Process "ospfv3 1" with ID 2\.2\.2\.2\n[\s\S]*Number of areas in this device is 2\. 2 normal 0 stub 0 nssa\n {4}Area BACKBONE\(0\)\n {8}Number of interfaces in this area is 1\n {4}Area 1\n/); veut('R1', 'show ipv6 ospf interface g0/1', /Link Local Address FE80::[\s\S]*Area 0, Process ID 1, Instance ID 0, Router ID 1\.1\.1\.1\n {2}Network Type BROADCAST, Cost: 1/); veut('R1', 'show ipv6 ospf interface brief', /^Gi0\/1 +1 +0 +\d+ +1 +BDR +1\/1$/m);
/* une zone qui ne touche pas la zone 0 ne reçoit rien ; zones et minuteries différentes : pas de voisin */
joue('R3', 'conf t;int g0/1;ipv6 ospf hello-interval 5'); vrai('minuterie différente', !V.monte(N).v6.ospf.nb.R3.length); joue('R3', 'no ipv6 ospf hello-interval;ipv6 ospf 1 area 0'); vrai('zone différente', !V.monte(N).v6.ospf.nb.R3.length); joue('R3', 'ipv6 ospf 1 area 1;end');
/* passive, coût, loopback annoncée en /128 au coût 0 (exemple Cisco 113328) */
joue('R3', 'conf t;int lo0;ipv6 address 2001:db8:33::3/64;ipv6 ospf 1 area 1;end'); veut('R2', 'show ipv6 route ospf', /O {3}2001:DB8:33::3\/128 \[110\/1\]/); joue('R2', 'conf t;int g0/1;ipv6 ospf cost 50;end'); veut('R2', 'show ipv6 route ospf', /O {3}2001:DB8:3::\/64 \[110\/51\]/); 
joue('R1', 'conf t;ipv6 router ospf 1;passive-interface g0/1;end'); vrai('passive : plus de voisin', !V.monte(N).v6.ospf.nb.R1.length); joue('R1', 'conf t;ipv6 router ospf 1;no passive-interface g0/1;end');
/* route par défaut annoncée */
joue('R1', 'conf t;ipv6 router ospf 1;default-information originate;end'); vrai('rien à annoncer', !/OE2/.test(x('R3', 'show ipv6 route').split('L   FF00')[0].split('a - Application')[1])); joue('R1', 'conf t;ipv6 route ::/0 2001:db8:1::99;end'); veut('R3', 'show ipv6 route', /OE2 ::\/0 \[110\/1\]\n {5}via FE80::/);
/* enregistrer, relire, rejouer */
x('R1', 'copy running-config startup-config'); x('R1', ''); const cfg = x('R1', 'show running-config'); veut('R1', 'show running-config', /^ipv6 router ospf 1\n router-id 1\.1\.1\.1\n default-information originate\n passive-interface GigabitEthernet0\/0\n!$/m); veut('R1', 'show running-config', /^ ipv6 address 2001:DB8:12::1\/64\n ipv6 ospf 1 area 0$/m); vrai('enregistré', S.saved(D('R1')));
{ const M = S.mkNet([S.R('R1')], []), z = S.charge(M, 'R1', cfg); vrai('toutes les lignes sont relues : ' + JSON.stringify(z.non), !z.non.length); egal('même configuration', JSON.stringify(M.devs.R1.plus.v6), JSON.stringify(D('R1').plus.v6)); }
joue('R1', 'conf t;no ipv6 router ospf 1;end'); vrai('processus retiré', !D('R1').plus.v6.ospf && !/ipv6 ospf|ipv6 router/.test(x('R1', 'show running-config')));
{ const s = S.snap(S.R('R9')); vrai('un routeur sans IPv6 s\'enregistre comme avant', !/v6/.test(s)); }
/* aide et switch */
x('R1', 'conf t'); veut('R1', 'ipv6 ?', /route[\s\S]*unicast-routing/); x('R1', 'end');
{ N = S.mkNet([S.SW('SW1')], []); x('SW1', 'enable'); x('SW1', 'conf t'); veut('SW1', 'ipv6 unicast-routing', /existe sur un vrai/); x('SW1', 'int vlan 1'); veut('SW1', 'ipv6 address 2001:db8::1/64', /existe sur un vrai/); }
/* une commande coupée n'importe où, avec ou sans un mot faux derrière, ne doit jamais planter */
{ const GL = ['ipv6 unicast-routing', 'ipv6 route 2001:db8:9::/64 g0/0 fe80::1 5', 'ipv6 route ::/0 2001:db8:1::1', 'no ipv6 route ::/0 2001:db8:1::1', 'ipv6 router ospf 1', 'no ipv6 router ospf 1'],
    IF = ['ipv6 enable', 'ipv6 address 2001:db8:1::1/64', 'ipv6 address 2001:db8:1::/64 eui-64', 'ipv6 address fe80::1 link-local', 'no ipv6 address 2001:db8:1::1/64', 'ipv6 nd managed-config-flag', 'ipv6 nd other-config-flag', 'ipv6 nd prefix 2001:db8:1::/64 2592000 604800 no-autoconfig', 'ipv6 nd ra suppress', 'ipv6 ospf 1 area 0', 'ipv6 ospf hello-interval 5', 'ipv6 ospf cost 5', 'ipv6 ospf priority 0'],
    OS = ['router-id 1.1.1.1', 'passive-interface g0/0', 'default-information originate always'],
    PV = ['show ipv6 interface brief', 'show ipv6 interface g0/0', 'show ipv6 route ospf', 'show ipv6 neighbors', 'show ipv6 ospf neighbor', 'show ipv6 ospf interface g0/0', 'clear ipv6 ospf process', 'ping 2001:db8:1::1', 'ping ipv6 2001:db8:1::1', 'traceroute 2001:db8:1::1'],
    PC = ['ping -6 2001:db8:1::1', 'ping -n 2 2001:db8:1::1', 'tracert 2001:db8:1::1', 'curl http://[2001:db8:1::1]/', 'ipconfig /renew6', 'netsh interface ipv6 show addresses', 'netsh interface ipv6 show neighbors', 'netsh interface ipv6 add address "Ethernet" 2001:db8:1::5/64', 'netsh interface ipv6 add route ::/0 "Ethernet" fe80::1', 'netsh interface ipv6 delete route ::/0 "Ethernet"', 'netsh interface ipv6 delete address "Ethernet" 2001:db8:1::5'];
  let n = 0; const coupe = (d, L, avant) => { for (const c of L) { const m = c.split(' '); for (let k = 1; k <= m.length; k++) for (const suite of ['', ' zz', ' ::', ' ?']) { N = S.mkNet([S.R('R1'), S.newPC('PC1')], [['R1', 'g0/0', 'PC1', '']]); try { for (const a of avant) S.exec(N, d, a); S.exec(N, d, m.slice(0, k).join(' ') + suite); V.monte(N); n++; } catch (e) { say('plante', d, m.slice(0, k).join(' ') + suite, e.message); } } } };
  coupe('R1', GL, ['enable', 'conf t']); coupe('R1', IF, ['enable', 'conf t', 'ipv6 unicast-routing', 'int g0/0']); coupe('R1', OS, ['enable', 'conf t', 'ipv6 router ospf 1']); coupe('R1', PV, ['enable']); coupe('PC1', PC, []); vrai('commandes coupées jouées : ' + n, n > 500); }
console.log(fails ? fails + ' ÉCHEC(S)' : 'OK');
