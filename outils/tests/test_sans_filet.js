/* Le mode sans filet (pme/4a-sans-filet.js) : chaque étape du professionnel est jouée dans la vraie panne, et apprend ce que l'appli prétend. */
let mal = 0, n = 0;
const ok = (v, t) => { n++; if (!v) { mal++; console.log('ÉCHEC ' + t); } };
const C = CiscoSim, X = LinuxSim, W = WsNet, K = Tickets, G = PME.GENS;
/* Une commande, jouée là où l'appli dit de la taper. Rend [réponse, est-ce que le journal la prend pour un test ?] */
function joue(p, t, o, c) {
  if (o === 'SRV-DC1' || o === 'CLI-W11') { const E = [], s = new WsSh.Shell(() => o === 'SRV-DC1' ? p.A : W.poste(p.A), { vite: 1, out: x => E.push(x), clear() {}, gui() {}, maj() {}, ask() {} }); s.joue(c, []); Journal.fait(p, t, o, c); return E.join('\n'); }
  if (o === 'SRV-WEB') { const r = X.exec(p.L, c).out + (p.L.pend ? X.exec(p.L, 'tssr').out : ''); Journal.fait(p, t, o, c); return r; }
  const d = p.N.devs[o]; if (d.kind !== 'pc' && d.mode === 'user') C.exec(p.N, o, 'enable'); const r = C.exec(p.N, o, c).out || ''; Journal.fait(p, t, o, c); return r;
}
const rep = t => Object.assign(t.rep, { u: 'x', c: 'x', a: 'x', v: 'x' });
const toutes = K.T.flatMap(T => T.C.map((c, i) => [T, c, i])); ok(toutes.length === Object.keys(Filet.PRO).length, `${toutes.length} pannes, ${Object.keys(Filet.PRO).length} démarches`);
for (const [T, c, i] of toutes) for (const vi of c.V ? [0, 1, 2] : [0]) {
  const cle = `${T.id}:${c.id}`, P = Filet.PRO[cle]; if (!P) { ok(false, cle + ' : pas de démarche'); continue; }
  for (const w of K.appelants(T.id, i)) {
    const ou = `${cle} ${w} ${vi}`, p = PME.neuve(); Pont.lie(p); const t = K.commence(p, T.id, i, w, 1, { vi }); t.filet = 1;
    /* la preuve décisive ne doit pas être vraie dans une entreprise en marche */
    { const D = P.T[P.T.length - 1], q = PME.neuve(); Pont.lie(q); const u = Object.assign({}, t, { q: {}, j: [], x: t.x && JSON.parse(JSON.stringify(t.x)) }), s = D[0] === '?' ? T.questions[D[1]][1](q, w, u) : joue(q, u, Filet.ou(t, D[0]), D[1]); if (cle !== 'session:oubli') ok(!Filet.vraie(D[3], s), `${ou} : la preuve est vraie sans la panne\n${s}`); Pont.lie(p); Journal.cale(p, t); }
    const etape = ([o, cmd, dit, re], quoi) => { const av = t.j.length, s = o === '?' ? K.demande(p, t, cmd) : joue(p, t, Filet.ou(t, o), cmd); ok(Filet.vraie(re, s), `${ou} ${quoi} : ${o} ${cmd} ne montre pas « ${dit} »\n${s}`); ok(t.j.length === av + 1 && t.j[av].k === (o === '?' ? 'q' : 't'), `${ou} : « ${cmd} » n'est pas compté comme un test (${JSON.stringify(t.j.slice(av))})`); };
    P.T.forEach(e => etape(e, 'recherche'));
    const D = P.T[P.T.length - 1]; if (D[0] !== '?') ok(D[4] && D[4].test(`${Filet.ou(t, D[0])} ${D[1]}`.toLowerCase()), ou + ' : la commande du professionnel n\'est pas reconnue');
    /* fini sans rien réparer : la personne rappelle */
    if (vi === 0) { const u = Object.assign({}, t, { j: t.j.slice() }); ok(/rappelle/.test(Filet.rappel(p, u)) && u.j[u.j.length - 1].k === 'b', ou + ' : personne ne rappelle'); }
    Journal.cale(p, t); if (P.esc) { const k = K.escalade(p, t, 'fai', 'Bonjour, Internet ne marche plus depuis 8 h. ping 8.8.8.8 échoue depuis R-SIEGE, 203.0.113.1 testé. Contrat LRV-2291.'); ok(k === 'ok', `${ou} : le fournisseur répond ${k}`); } else { c.sol(p, w); if (['coupure', 'poste'].includes(T.id)) for (const g of T.gestes || []) if (/edémarrer/.test(g[0])) g[1](p, t); if (T.id === 'dossier' || T.id === 'session') { T.gestes[0][1](p, t); } Journal.suit(p, t); for (const d of Object.values(p.N.devs)) if ((d.kind === 'router' || d.kind === 'switch') && !d.hote && !C.saved(d)) { C.ctrlC(p.N, d.id); C.exec(p.N, d.id, 'enable'); C.exec(p.N, d.id, 'end'); C.exec(p.N, d.id, 'copy running-config startup-config'); if (d.pend) C.exec(p.N, d.id, ''); } W.net(p.A).cli.cache = []; }
    ok(T.va(p, t), ou + ' : la solution ne répare pas'); if (T.id === 'session' && c.id !== 'oubli') T.essai(p, t);
    P.V.forEach(e => etape(e, 'vérification')); K.reessaie(p, t); rep(t); ok(Filet.rappel(p, t) === '', `${ou} : on rappelle alors que tout marche : ${JSON.stringify(K.sante(p).grave)}`);
    const r = Filet.compare(p, t), no = Demarche.note(p, t); ok(!r.perdu.length, `${ou} : la démarche modèle perd du temps : ${JSON.stringify(r.perdu)}`); ok(r.moi.min <= r.pro.min + 5, `${ou} : ${r.moi.min} min au lieu de ${r.pro.min}`); ok(r.risque.every(x => /sans en garder une copie|provisoire|mot de passe/.test(x)), `${ou} : risque inattendu : ${JSON.stringify(r.risque)}`); ok(/un professionnel à la minute/.test(r.cle), `${ou} : ${r.cle}`);
    ok(no && no.dem.length === (T.niv === 2 ? 6 : 5) && !no.dem.some(x => /Supposer/.test(x.n)), ou + ' : critères ' + JSON.stringify(no && no.dem.map(x => x.n))); ok(no.d === 10, `${ou} : démarche ${no.d} sur 10 ${JSON.stringify(no.dem.filter(x => x.p < x.m))}`);
    ok(!/undefined|NaN|null/.test(JSON.stringify([r.perdu, r.risque, r.cle, r.pro])), ou + ' : texte abîmé');
  }
}
/* Une démarche brouillonne : chaque perte et chaque risque est vu */
{ const p = PME.neuve(); Pont.lie(p); const T = K.get('intranet'), t = K.commence(p, 'intranet', T.C.findIndex(c => c.id === 'port'), 'nroux', 1); t.filet = 1;
  C.exec(p.N, 'R-SIEGE', 'enable'); C.exec(p.N, 'R-SIEGE', 'conf t'); C.exec(p.N, 'R-SIEGE', 'interface g0/0'); C.exec(p.N, 'R-SIEGE', 'description test'); Journal.fait(p, t, 'R-SIEGE', 'description test');
  for (const q of [1, 3, 4, 5]) K.demande(p, t, q); const o = K.hote('nroux'), w = K.posteDe('nroux'); for (let i = 0; i < 4; i++) joue(p, t, w, i % 2 ? 'ipconfig /all' : 'ping 192.168.10.30'); joue(p, t, 'R-AGENCE', 'show ip route'); joue(p, t, 'R-AGENCE', 'show ip interface brief'); joue(p, t, 'R-AGENCE', 'show arp');
  K.reessaie(p, t); K.escalade(p, t, 'fai', 'Bonjour, rien ne marche.'); ok(/rappelle/.test(Filet.rappel(p, t)), 'brouillon : pas de rappel'); T.C[t.c].sol(p, 'nroux'); Journal.suit(p, t); rep(t);
  const r = Filet.compare(p, t), s = r.perdu.map(x => x.n).join(' | '); for (const [x, n] of [[/questions? dont/, 'questions'], [/à l'identique/, 'tests refaits'], [/R-AGENCE \(3\)/, 'machine sans lien'], [/sans rapport avec la panne/, 'changement hors sujet'], [/réessayé 1 fois/, 'essai pour rien'], [/1 rappel/, 'rappel'], [/appel au fournisseur/, 'fournisseur']]) ok(x.test(s), `brouillon, ${n} : ${s}`);
  for (const [x, n] of [[/avant le moindre test/, 'sans test'], [/qui marchait/, 'hors sujet'], [/enregistrée/, 'pas enregistré'], [/rien n'a été vérifié/, 'pas vérifié']]) ok(r.risque.some(y => x.test(y)), `brouillon, risque ${n} : ${r.risque.join(' | ')}`);
  ok(/jamais regardé/.test(r.cle), r.cle); ok(r.moi.min > 2 * r.pro.min && r.perdu.reduce((a, x) => a + x.m, 0) + r.reste + r.pro.min >= r.moi.min, `brouillon : les minutes ne tombent pas juste ${JSON.stringify([r.moi.min, r.pro.min, r.perdu, r.reste])}`); ok(Demarche.note(p, t).dem.find(x => /droit/.test(x.n)).p === 0, 'brouillon : droit au but'); }
console.log(`${toutes.length} pannes, ${n} vérifications`); console.log(mal ? mal + ' ÉCHEC(S)' : 'TOUT EST BON');
