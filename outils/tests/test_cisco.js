/* Tests du simulateur Cisco : node outils/tests/test_cisco.js [chemin du simulateur]
   1) chaque lab : aucune tâche validée au départ, toutes validées après la solution ;
   2) labs EIGRP aléatoires (construire / dépanner) : 300 tirages chacun ;
   3) coach : messages d'erreur attendus. */
const path = process.argv[2] || require('path').join(__dirname, '..', 'cisco_sim.js');
const S = require(path), LABS = S.LABS;
let fails = 0; const say = (...a) => { fails++; console.log('ÉCHEC', ...a); };
function runLab(L) {
  const N = L.make(); const T = L.tasks; if (!T.length) return;
  T.forEach((t, i) => { let ok = false; try { ok = !!t[2](N); } catch (e) { } if (ok) say(L.id, 'tâche', i + 1, 'validée au départ'); });
  const sol = S.Labs.modele(L);
  if (!sol) { say(L.id, 'pas de solution de test'); return; }
  // Comme l'appli : toutes les tâches sont revérifiées après chaque commande (certaines retiennent un événement passé)
  for (const [d, cmds] of sol) for (const c of cmds) { S.exec(N, d, c); T.forEach(t => { try { t[2](N); } catch (e) { } }); }
  T.forEach((t, i) => { let ok = false; try { ok = !!t[2](N); } catch (e) { } if (!ok) say(L.id, 'tâche', i + 1, 'non validée :', t[0]); });
}
for (const L of LABS) runLab(L);
console.log(`${LABS.length} labs testés`);
{ const h = LABS.find(l => l.id === 'dhcp'); if (!/^Hors cours/.test(h.titre) || !/^Hors cours, facultatif/.test(h.intro)) say('dhcp', 'le DHCP sur un routeur doit être annoncé hors cours'); }
{ // les 5 défis du jour : on avance la date d'un jour à chaque tirage
  const now = Date.now, D = LABS.find(l => l.id === 'defi'), vus = new Set();
  if (D) { for (let k = 0; k < 10; k++) { Date.now = () => now() + k * 864e5; runLab(D); vus.add(D.p); } Date.now = now; if (vus.size !== 5 || vus.has('dhcp')) say('défi du jour : seulement', vus.size, 'défis tirés'); console.log(`${vus.size} défis du jour testés`); } }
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
