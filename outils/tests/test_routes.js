/* Routes au hasard (7-routes-au-hasard.js) : les cinq niveaux, beaucoup de tirages. Rien de validé au départ, la solution et les autres bonnes réponses passent,
   chaque erreur classique est dite fausse avec sa raison, et la commande proposée la répare. */
let fails = 0; const vu = new Set(), say = (...a) => { fails++; const k = a.join(' '); if (vu.size < 25 && !vu.has(k)) { vu.add(k); console.log('ÉCHEC', k); } };
const S = CiscoSim, { NIV, tire, juge, modele, precises } = NetExos.ROUTES, ip = S.ip2n, a4 = S.n2ip;
let N, G, X, D, V, E, nb = 0; const T = [];
const ouvre = (k, c) => { E = NetExos.E.find(e => e.id === NIV[k].id); V = { c }; X = tire(k, c); D = E.f(V); G = D.goals; N = NetExos.start(E, V); };
const tape = (d, ...L) => { N.devs[d].mode = 'priv'; const o = []; for (const c of ['configure terminal', ...L, 'end']) o.push(S.exec(N, d, c).out || ''); return o.slice(1, -1).join('\n'); };
const pose = (d, L) => { const o = tape(d, ...L); if (/%/.test(o)) say('commande refusée', d, L.join(' ; '), o); }, vide = d => { N.devs[d].routes = []; };
const etat = () => G.map(g => g[1](N) ? '1' : '0').join(''), ou = () => `niveau ${E.niv}, tirage ${V.c}`;
const est = (nom, veut) => { nb++; if (etat() !== veut) say(ou(), nom, ':', etat(), 'au lieu de', veut); };
/* Pose des lignes sur un routeur seul : la première doit être fausse avec cette raison. Puis joue ce que la correction propose : le routeur doit être juste. */
const faux = (nom, r, L, re, i = 0) => { nb++; vide(r.nm); pose(r.nm, L); const J = juge(N, X, r), x = J[i]; if (!x || x.ok || !re.test(x.t)) return say(ou(), r.nm, nom, '→', JSON.stringify(x)); if (G[r.i][1](N)) say(ou(), r.nm, nom, ': objectif validé'); if (!G[r.i][4].d(N)) say(ou(), r.nm, nom, ': pas de retour');
  for (let k = 0; k < 12; k++) { const y = juge(N, X, r).find(x => !x.ok); if (!y) break; if (!y.fix.length) return say(ou(), nom, ': pas de correction', y.t); pose(r.nm, y.fix); } if (!G[r.i][1](N)) say(ou(), r.nm, nom, ': la correction ne répare pas', JSON.stringify(juge(N, X, r))); };
const juste = (nom, r, L) => { nb++; vide(r.nm); pose(r.nm, L); if (!G[r.i][1](N)) say(ou(), r.nm, nom, ': refusé', JSON.stringify(juge(N, X, r).filter(x => !x.ok))); else if (G[r.i][4].d(N)) say(ou(), r.nm, nom, ': retour alors que c\'est juste'); };
const rt = (n, p, x) => `ip route ${a4(n)} ${a4(S.pmask(p))} ${typeof x === 'string' ? x : a4(x)}`;

for (let k = 0; k < NIV.length; k++) for (let c = 1; c <= 24; c++) {
  ouvre(k, c); const n = X.R.length, zero = '0'.repeat(n + 1); est('départ', zero); if (JSON.stringify(tire(k, c).lans.map(l => l.n)) !== JSON.stringify(X.lans.map(l => l.n))) say(ou(), 'tirage différent');
  if (!c || G.some(g => g[4].d(N))) say(ou(), 'retour au départ');
  /* adresses : dans leur réseau, uniques, jamais la première ni la dernière ; réseaux séparés */
  const A = X.lans.flatMap(l => [l.gw, l.pc]).concat(X.liens.flatMap(l => [l.ipa, l.ipz])); if (new Set(A).size !== A.length) say(ou(), 'adresse en double');
  for (const l of X.lans) for (const a of [l.gw, l.pc]) if (a <= l.n || a >= l.n + 2 ** (32 - l.p) - 1) say(ou(), 'adresse hors du réseau', a4(a)); const Z = [...X.lans, ...X.liens]; if (Z.some(a => Z.some(b => a !== b && a.n <= b.n && b.n < a.n + 2 ** (32 - a.p)))) say(ou(), 'réseaux mêlés');
  /* la solution, routeur par routeur, telle que l'appli l'affiche */
  X.R.forEach((r, i) => { pose(r.nm, G[i][3].split('\n').slice(2)); est('après ' + r.nm, '1'.repeat(i + 1) + '0'.repeat(n - i)); if (D.corrige(N)[i].L.some(x => !x.ok)) say(ou(), 'correction de la solution'); });
  const der = G[n][3].split('\n')[1]; S.exec(N, 'PC1', der); est('tracert', '1'.repeat(n + 1)); N.devs.PC1.seen = {}; S.exec(N, 'PC1', der.replace('tracert', 'ping')); est('ping', '1'.repeat(n + 1));
  if (c > 10) continue;
  { const r = X.R[n - 1], R0 = N.devs[r.nm].routes; N.devs.PC1.seen = {}; vide(r.nm); S.exec(N, 'PC1', der); est('pas de retour', '1'.repeat(n - 1) + '00'); if (!/à l'aller ou au retour/.test(G[n][4].d(N))) say(ou(), 'retour du ping'); N.devs[r.nm].routes = R0; if (!/recommence/.test(G[n][4].d(N))) say(ou(), 'à refaire'); est('à refaire', '1'.repeat(n) + '0'); }
  for (const r of X.R) {
    const b = r.but[0], v = b.v, P = precises(r), M = modele(r), autre = r.nb.find(x => x !== v), l = b.l, reste = r.une ? [] : P.slice(1), base = P[0];
    juste('solution', r, M); if (r.bout) juste('route par défaut', r, ['ip route 0.0.0.0 0.0.0.0 ' + a4(v.nh)]);
    if (v.s) { const i = S.shortIf(v.ifn).replace('Se', 's'); if (!r.une) juste('par l\'interface série', r, [rt(l.n, l.p, i), ...reste]); else juste('défaut par l\'interface série', r, ['ip route 0.0.0.0 0.0.0.0 ' + i]); juste('interface et voisin', r, r.une ? ['ip route 0.0.0.0 0.0.0.0 ' + i + ' ' + a4(v.nh)] : [rt(l.n, l.p, i + ' ' + a4(v.nh)), ...reste]); }
    else faux('interface Ethernet seule', r, [rt(l.n, l.p, S.shortIf(v.ifn).replace('Gi', 'g')), ...reste], /proxy ARP/);
    if (r.bout && r.but.length > 1) juste('résumé', r, [rt(l.n & 0xFFFF0000, 16, v.nh).replace(/ip route -?\S+/, 'ip route ' + a4((l.n & 0xFFFF0000) >>> 0))]);
    if (!r.une) { const lk = X.liens.find(x => x.a !== r && x.z !== r); if (lk) { const w = r.nb.find(x => (x.r.i > r.i) === (lk.a.i >= r.i)); juste('lien facultatif', r, [...P, rt(lk.n, 30, w.nh)]); if (r.nb.length > 1) faux('lien, mauvais côté', r, [rt(lk.n, 30, r.nb.find(x => x !== w).nh), ...P], /mauvais côté. Le lien/); }
      const m = l.p + 1; juste('deux moitiés', r, [rt(l.n, m, v.nh), rt(l.n + 2 ** (32 - m), m, v.nh), ...reste]);
      if (r.nb.length > 1) { const cote = r.but.filter(x => x.v !== v).map(x => rt(x.l.n, x.l.p, x.v.nh)); juste('défaut d\'un côté, précis de l\'autre', r, ['ip route 0.0.0.0 0.0.0.0 ' + a4(v.nh), ...cote]); if (cote.length) faux('défaut seul au milieu', r, ['ip route 0.0.0.0 0.0.0.0 ' + a4(v.nh)], /Il manque une route précise .*mauvais voisin/, 1); } }
    else faux('deux routes au lieu d\'une', r, P, /en demande une seule/, P.length);
    faux('masque trop petit', r, [rt(l.n, l.p + 1, v.nh), ...reste], /masque trop petit/);
    { const p = l.p === 24 ? 23 : 24, x = (l.n & S.pmask(p)) >>> 0; if (!r.but.some(y => y !== b && S.netOf(y.l.n, S.pmask(p)) === x) && !X.lans.some(y => y.r === r && S.netOf(y.n, S.pmask(p)) === x)) faux('masque trop large', r, [rt(x, p, v.nh), ...reste], /masque trop large/); }
    faux('branché', r, [rt(X.liens.find(x => x.a === r || x.z === r).n, 30, v.nh), ...M], /inutile.*déjà/s);
    if (autre) faux('mauvais côté', r, [rt(l.n, l.p, autre.nh), ...reste], /mauvais côté.*TTL/);
    faux('prochain saut : un PC', r, [rt(l.n, l.p, l.pc), ...reste], new RegExp(`une adresse de ${l.nm}, n'est dans aucun réseau`)); const mon = X.lans.find(x => x.r === r); if (mon) faux('prochain saut : son PC', r, [rt(l.n, l.p, mon.pc), ...reste], /ne transmet pas/);
    faux('prochain saut : personne', r, [rt(l.n, l.p, v.nh - v.nh % 4 + 3), ...reste], /personne ne porte/);
    const loin = X.liens.find(x => x.a !== r && x.z !== r); if (loin) faux('prochain saut trop loin', r, [rt(l.n, l.p, loin.ipa), ...reste], /une adresse de R\d, n'est dans aucun réseau.*show ip route/);
    faux('réseau inconnu', r, [rt(ip('192.0.2.0'), 24, v.nh), ...M], /aucun PC du plan/); if (l.p > 24 && !X.lans.some(y => y.n === ((l.n ^ 128) >>> 0))) faux('mauvaise adresse de réseau', r, [rt((l.n ^ 128) >>> 0, l.p, v.nh), ...reste], /n'est pas dedans/);
    faux('distance plus grande', r, [...M, `${M[0].replace(/\S+$/, autre ? a4(autre.nh) : a4(v.nh - v.nh % 4 + 3))} 200`], autre ? /distance plus petite/ : /personne ne porte/, M.length);
    if (r.but.length > 1 && !r.une) faux('route oubliée', r, P.slice(1), /Il manque une route vers/, P.length - 1);
    vide(r.nm); if (juge(N, X, r).some(x => x.ok || !x.manque) || juge(N, X, r).length !== r.but.length) say(ou(), 'routeur vide', JSON.stringify(juge(N, X, r)));
    if (!/Inconsistent address/.test(tape(r.nm, rt(l.pc, l.p, v.nh)))) say(ou(), 'adresse d\'un PC acceptée'); if (!/this router/.test(tape(r.nm, rt(l.n, l.p, r.ifs.find(i => i[0] !== 'g0/0')[1])))) say(ou(), 'prochain saut : soi-même');
    vide(r.nm); pose(r.nm, M);
  }
  est('à la fin', '1'.repeat(n) + '0');
}
/* Un lien coupé, une route apprise, un appareil supprimé */
ouvre(0, 1); X.R.forEach(r => pose(r.nm, modele(r))); tape('R1', 'interface g0/1', 'shutdown'); { const t = juge(N, X, X.R[0])[0]; if (t.ok || !/lien vers R2 ne marche plus|n'est dans aucun réseau/.test(t.t)) say('lien coupé', JSON.stringify(t)); }
ouvre(0, 1); for (const r of ['R1', 'R2']) pose(r, ['router ospf 1', 'network 0.0.0.0 255.255.255.255 area 0']); { const t = juge(N, X, X.R[0])[0]; est('OSPF', '000'); if (t.ok || !/protocole de routage/.test(t.t)) say('OSPF', JSON.stringify(t)); }
ouvre(0, 1); delete N.devs.R2; N.links = N.links.filter(l => l[0] !== 'R2' && l[2] !== 'R2'); if (!/n'est plus sur le plan/.test(juge(N, X, X.R[1])[0].t)) say('routeur supprimé'); D.corrige(N); est('routeur supprimé', '000');
/* Les tirages sont variés, et la version sans aide n'est jamais celle du départ */
for (let k = 0; k < NIV.length; k++) { const s = new Set(); for (let c = 1; c < 200; c++) s.add(tire(k, c).lans.map(l => a4(l.n) + '/' + l.p).join()); if (s.size < 195) say('tirages répétés', k, s.size); }
if (NetExos.E.filter(e => e.fam === 'has').some(e => { const v = NetExos.vals(e, true); return !v.sans || v.c === 1; })) say('variante');
console.log(fails ? fails + ' échec(s)' : `Routes au hasard : tout est bon (${nb} essais)`); if (fails) process.exit(1);
