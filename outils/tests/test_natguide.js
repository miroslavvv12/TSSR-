/* Tests du module NAT / PAT pas à pas : node outils/tests/test_natguide.js
   1) chaque commande attendue est acceptée par le simulateur Cisco, dans son mode ;
   2) le correcteur accepte les réponses (et des abréviations) et refuse les erreurs fréquentes ;
   3) chaque question « b » : la solution passe toutes les vérifications, une réponse vide non ;
   4) vérification de ce qu'on colle (show running-config, show ip nat translations). */
const path = require('path');
global.window = {};
global.CiscoSim = require(path.join(__dirname, '..', 'cisco_sim.js'));
require(path.join(__dirname, '..', 'natguide', 'data.js'));
require(path.join(__dirname, '..', 'natguide', 'app.js'));
const D = window.NATG_DATA, G = window.NATG, S = global.CiscoSim;
let bad = 0; const say = (...a) => { bad++; console.log('ÉCHEC', ...a); };
const Q = D.chap.flatMap(c => c.qs);
const ids = new Set(); Q.forEach(q => { if (ids.has(q.id)) say('id en double', q.id); ids.add(q.id); if (!q.s) say(q.id, 'sans source'); if (!q.h1) say(q.id, 'sans indice'); if (!q.e) say(q.id, 'sans explication'); if (q.k === 'q' && (q.o.length !== 4 || q.x.length !== 3)) say(q.id, 'QCM mal formé'); });
const abbr = a => a.split(' ').map(t => /^[a-z-]+$/.test(t) && t.length > 4 ? t.slice(0, 4) : t).join(' ').replace(/\bg0\//, 'gigabitethernet 0/');
function fresh() { const N = S.mkNet([S.R('R1')], []); S.preset(N, 'R1', ['conf t', 'hostname R1', 'int g0/0', 'ip address 192.168.1.254 255.255.255.0', 'no shut', 'int g0/1', 'ip address 203.0.113.2 255.255.255.0', 'no shut', 'exit', 'access-list 1 permit 192.168.1.0 0.0.0.255', 'ip nat pool PUBLIC 203.0.113.10 203.0.113.14 netmask 255.255.255.0', 'end']); return N; }
for (const q of Q) {
  if (q.k === 'c') {
    for (const a of q.a) { if (!G.cmdCheck(a, q.a).ok) say(q.id, 'réponse refusée :', a); }
    const ab = abbr(q.a[0]); if (!G.cmdCheck(ab, q.a).ok) say(q.id, 'abréviation refusée :', ab);
    if (G.cmdCheck('', q.a).ok) say(q.id, 'réponse vide acceptée');
    if (G.cmdCheck(q.a[0] + ' x', q.a).ok) say(q.id, 'mot en trop accepté');
    // dans le simulateur, au bon mode
    const N = fresh(); S.exec(N, 'R1', 'enable'); if (/config/.test(q.mode)) S.exec(N, 'R1', 'conf t');
    const o = String((S.exec(N, 'R1', q.a[0]) || {}).out || ''); if (/^\s*%/m.test(o)) say(q.id, 'refusée par le simulateur :', q.a[0], o);
    if (S.prompt(N.devs.R1, N) !== q.mode && !/^show|^clear/.test(q.a[0])) say(q.id, 'mode différent après la commande :', S.prompt(N.devs.R1, N));
  }
  if (q.k === 'v') { for (const a of q.a) if (!G.valCheck(a, q.a)) say(q.id, 'valeur refusée', a); (q.pg || []).forEach(([re]) => { }); }
  if (q.k === 'b') { const r = G.runBloc(q.sol.join('\n'), q); if (!r.ok) say(q.id, 'solution refusée', JSON.stringify(r.C.filter(x => !x.ok).map(x => x.t)), r.L.filter(x => x.bad).map(x => x.l + ' → ' + x.o)); const v = G.runBloc('', q); if (v.ok) say(q.id, 'vide accepté'); const f = G.runBloc(q.sol.join('\n') + '\nip nat foo', q); if (!f.L.some(x => x.bad)) say(q.id, 'ligne fausse non signalée'); }
}
// erreurs fréquentes refusées
const E = [['ip nat inside source static 203.0.113.10 192.168.1.100', 's2'], ['access-list 1 permit 192.168.1.0 255.255.255.0', 'd3'], ['ip nat inside source list 1 interface g0/1', 'p2'], ['ip nat pool public 203.0.113.10 203.0.113.14 netmask 255.255.255.0', 'd4']];
for (const [u, id] of E) { const q = Q.find(x => x.id === id); if (G.cmdCheck(u, q.a).ok) say(id, 'erreur acceptée :', u); if (!(q.pg || []).some(([re]) => re.test(u))) say(id, 'pas d’explication pour :', u); }
if (!G.cmdCheck('do sh ip nat tr', ['show ip nat translations']).ok) say('do sh ip nat tr refusé');
if (!G.cmdCheck('ip nat inside source list 1 interface GigabitEthernet0/1 overload', ['ip nat inside source list 1 interface g0/1 overload']).ok) say('nom long refusé');
// show running-config collé
const RUN = `interface GigabitEthernet0/0
 ip address 192.168.10.254 255.255.255.0
 ip nat inside
 duplex auto
!
interface GigabitEthernet0/1
 ip address 203.0.113.2 255.255.255.0
 ip nat outside
!
ip nat inside source list 1 interface GigabitEthernet0/1 overload
ip nat inside source static 192.168.10.100 203.0.113.10
ip classless
ip route 0.0.0.0 0.0.0.0 203.0.113.1
!
access-list 1 permit 192.168.10.0 0.0.0.255`;
const r0 = G.checkRun(RUN); if (!r0.ok) say('run juste refusé', JSON.stringify(r0.I.filter(x => x.s !== 1)));
const casse = [[RUN.replace('list 1 interface', 'list 2 interface'), 'ACL 2'], [RUN.replace('0.0.0.255', '255.255.255.0'), 'masque'], [RUN.replace(' overload', ''), 'overload'], [RUN.replace(' ip nat inside\n', ' ip nat outside\n'), 'inside'], [RUN.replace(/ip route.*\n/, ''), 'route'], [RUN.replace('static 192.168.10.100 203.0.113.10', 'static 203.0.113.10 192.168.10.100'), 'statique inversée'], [RUN.replace('interface GigabitEthernet0/1 overload', 'pool PUBLIC'), 'pool absent']];
for (const [t, n] of casse) { const r = G.checkRun(t); if (r.ok || !r.I.some(x => x.s === 0)) say('run faux accepté :', n); }
if (!G.checkRun('bonjour').unk) say('texte quelconque non signalé');
const TR = `Pro  Inside global      Inside local       Outside local      Outside global
icmp 203.0.113.2:5      192.168.10.10:5    198.51.100.10:5    198.51.100.10:5
---  203.0.113.10       192.168.10.100     ---                ---`;
if (!G.checkTr(TR).ok) say('translations justes refusées', JSON.stringify(G.checkTr(TR).I));
if (G.checkTr(TR.split('\n').slice(0, 2).join('\n')).ok) say('translations sans statique acceptées');
// la sortie du simulateur est aussi lisible
const L = S.LABS.find(l => l.id === 'natdyn'); console.log(Q.length + ' questions testées');
console.log(bad ? bad + ' échec(s)' : 'Tout est bon.'); process.exitCode = bad ? 1 : 0;
