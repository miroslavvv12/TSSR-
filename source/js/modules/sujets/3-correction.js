/* =====================================================================
   Corriger une copie d'après l'état de l'entreprise rendue. Aucun DOM ici.

   Correction.depart(v) → ce qui marchait au début, pour ne compter que ce que l'élève a cassé.
   Correction.note(P, v, t) → { L: [{ id, t, got, max, Q: [{ n, p, got, d, s }] }], casse: [phrases], moins, got, max, sur20 }. t : les textes écrits, { id de la demande : texte }, ou le seul compte rendu de la panne.
   Correction.joue(P, v, D) : joue le corrigé d'une demande. Le corrigé montré à l'écran est celui-là.
   ===================================================================== */
const Correction = (() => {
const S = Societe, G = Demandes, dit = (x, v) => typeof x === 'function' ? x(v) : x, demi = x => Math.round(x * 2) / 2, PERTE = 3, PERTE_MAX = 9;
const vue = (P, v, t) => ({ P, v, t: t || '' });
const etat = (P, v) => { const o = vue(P, v); Pont.lie(P); return { marche: G.remarche(o), sain: G.CASSE.map(([, f]) => !!f(o)) }; };
const depart = v => etat(S.monte(v), v);
/* Une vérification ne fait jamais tomber la correction : au pire, le critère vaut 0 et l'appli le dit */
const sur = (f, r) => { try { return f(); } catch (e) { console.error(e); return r; } };
function note(P, v, t, dep) {
  dep = dep || depart(v); const T = t && typeof t === 'object' ? t : { panne: t }, L = G.liste(v).map(D => {
    const Q = S.ouvre(S.sauve(P)); if (D.id === 'partage') sur(() => { const d = 'C:\\Partages\\' + v.dos; if (WsFs.trouve(Q.A, d)) WsFs.pose(Q.A, { [d + '\\essai.txt']: 'essai\n' }); });
    const o = Object.assign(vue(P, v, T[D.id]), { Q }); Pont.lie(P);
    const q = D.q.map(c => { const ok = !c.si || sur(() => !!c.si(o, dep), false), r = ok ? Math.max(0, Math.min(1, +sur(() => c.f(o), 0) || 0)) : 0, got = demi(r * c.p); return { n: dit(c.n, v), p: c.p, got, d: got < c.p ? sur(() => c.d(o), '') || 'Ce point dépend du reste de la demande, qui ne marche pas encore.' : '', s: dit(c.s, v) }; });
    return { id: D.id, t: D.t, got: q.reduce((a, x) => a + x.got, 0), max: q.reduce((a, x) => a + x.p, 0), Q: q };
  });
  const o = vue(P, v); Pont.lie(P); const casse = G.CASSE.filter(([, f], i) => dep.sain[i] && !sur(() => f(o), false)).map(x => x[0]), moins = Math.min(PERTE_MAX, casse.length * PERTE), max = L.reduce((a, x) => a + x.max, 0), got = Math.max(0, L.reduce((a, x) => a + x.got, 0) - moins);
  return { L, casse, moins, got, max, sur20: demi(20 * got / max) };
}
function joue(P, v, D) {
  Pont.lie(P); const E = [];
  for (const [m, L] of D.rep(v, P)) {
    const d = P.N.devs[m]; if (!d) continue;   /* un message à écrire : rien à jouer */
    if (m === 'SRV-WEB') E.push(Tickets.root(P, L)); else if (m === 'SRV-DC1' || m === 'CLI-W11') { const sh = new WsSh.Shell(() => m === 'CLI-W11' ? WsNet.poste(P.A) : P.A, { vite: 1, out: (t, c) => { if (c === 'er') E.push(t); }, clear() {}, gui() {}, maj() {}, ask() {} }); L.forEach(c => sh.joue(c, [])); }
    else if (/^(R|SW)-/.test(m)) { d.mode = 'priv'; for (const c of ['configure terminal', ...L, 'end', 'write memory']) { const x = (CiscoSim.execRaw(P.N, m, c) || {}).out || ''; if (/Invalid|Incomplete|Ambiguous|Unknown command/.test(x)) E.push(`erreur : ${c} : ${x}`); } d.mode = 'user'; } else if (/^IP : auto/.test(L[0])) { d.dhcp = true; L.slice(1).forEach(c => CiscoSim.exec(P.N, m, c)); } else if (/^IP : /.test(L[0])) { const x = L.map(y => CiscoSim.ip2n(y.split(' : ')[1])); Object.assign(d, { dhcp: false, ip: x[0], mask: x[1], gw: x[2], dns: x[3] }); } else L.forEach(c => CiscoSim.exec(P.N, m, c));
  }
  return E.filter(Boolean);
}
return { depart, note, joue };
})();
