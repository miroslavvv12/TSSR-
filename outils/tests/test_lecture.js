/* Le lecteur de configuration (js/base/lecture-config.js) : une vraie configuration, des commandes abrégées, et ce que chaque page en tire. */
const L = LectureIOS; const mal = (...a) => console.log('ÉCHEC', ...a), vrai = (t, v) => { if (!v) mal(t); }, eg = (t, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) mal(t, '→', JSON.stringify(a)); };
const RUN = `Building configuration...

Current configuration : 1500 bytes
!
version 15.1
hostname R1
!
enable secret 5 $1$mERr$hx5rVt7rPNoS4wqbXKX7m0
!
interface GigabitEthernet0/0
 ip address 192.168.1.1 255.255.255.0
 ip nat inside
 duplex auto
!
interface GigabitEthernet0/1
 ip address 203.0.113.2 255.255.255.0
 ip nat outside
 shutdown
!
ip nat pool PUB 203.0.113.20 203.0.113.21 netmask 255.255.255.0
ip nat inside source list 1 interface GigabitEthernet0/1 overload
ip nat inside source static 192.168.1.10 203.0.113.10
ip route 0.0.0.0 0.0.0.0 203.0.113.1
!
access-list 1 permit 192.168.1.0 0.0.0.255
ip access-list standard LAN
 permit host 192.168.1.9
!
banner motd ^CAcces
interface piege
^C
line con 0
 password cisco
!
end`;
const C = L.parse(RUN); eg('nom', C.host, 'R1'); eg('interfaces', Object.keys(C.ifs), ['g0/0', 'g0/1']); vrai('bannière sautée', C.banner && !C.ifs.piege); eg('ACL nommée', C.acl.LAN.l.length, 1); eg('console', C.ln.con.length, 1);
const T = L.parse('R1(config)#int g0/0\nR1(config-if)#ip add 10.0.0.1 255.0.0.0\nR1(config-if)#no shut\nR1(config-if)#int range f0/1-3\nR1(config-if-range)#sw acc vl 10'); eg('commandes abrégées', Object.keys(T.ifs), ['g0/0', 'fa0/1', 'fa0/2', 'fa0/3']); eg('hôte pris dans l’invite', T.host, 'R1');
/* Bloc d'une interface, quelle que soit l'écriture de son nom */
for (const h of ['interface GigabitEthernet0/1', 'interface g0/1', 'interface Gi0/1']) eg('bloc ' + h, (L.bloc(RUN, h) || []).map(x => x.trim()), ['ip address 203.0.113.2 255.255.255.0', 'ip nat outside', 'shutdown']);
eg('bloc absent', L.bloc(RUN, 'interface GigabitEthernet0/2'), null); eg('bloc console', L.bloc(RUN, 'line con 0').map(x => x.trim()), ['password cisco']); eg('bloc sans retrait', L.bloc('int g0/1\nip address 1.1.1.1 255.0.0.0\nno shutdown\nint g0/2\nshutdown', 'interface g0/1'), ['ip address 1.1.1.1 255.0.0.0', 'no shutdown']);
/* NAT : une configuration et les mêmes commandes tapées en abrégé donnent la même lecture */
const n = L.nat(RUN); eg('NAT, interfaces', Object.values(n.ifs).map(i => [i.ip, i.nat]), [['192.168.1.1', 'inside'], ['203.0.113.2', 'outside']]); eg('NAT, règle', n.dyn, [{ acl: '1', ifn: 'GigabitEthernet0/1', pool: null, ov: true }]); eg('NAT, statique', n.st, [{ p: null, l: '192.168.1.10', g: '203.0.113.10' }]);
eg('NAT, pool', n.pools, { PUB: { a: '203.0.113.20', b: '203.0.113.21', mask: '255.255.255.0', pl: null } }); eg('NAT, route', n.routes, ['203.0.113.1']); eg('NAT, listes', n.acl, { 1: [{ act: 'permit', net: '192.168.1.0', w: '0.0.0.255' }], LAN: [{ act: 'permit', net: '192.168.1.9', w: null }] });
const t = L.nat('int g0/0\nip address 192.168.1.1 255.255.255.0\nip nat ins\nint g0/1\nip nat outside\nexit\nip nat inside source list 1 int g0/1 over\nip nat inside source static tcp 192.168.1.10 80 203.0.113.2 80'); eg('NAT tapée', [Object.values(t.ifs).map(i => i.nat), t.dyn, t.st], [['inside', 'outside'], [{ acl: '1', ifn: 'g0/1', pool: null, ov: true }], [{ p: 'tcp', l: '192.168.1.10', g: '203.0.113.2' }]]); vrai('texte sans rapport', !L.nat('bonjour').any);
/* Un ping de Windows qui dit « impossible » n'est pas une réponse */
eg('ping refusé', L.parse("Envoi d'une requête 'Ping'  1.1.1.1 avec 32 octets de données :\nRéponse de 192.168.1.10 : Impossible de joindre l'hôte de destination.").ping[0].ok, 0);
console.log('ok');
