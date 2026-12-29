/* Données écrites dans le code (parcours, labs, bibliothèque, examens…) : identifiants uniques, liens vers des choses qui existent, une bonne réponse, une source.
   Évalué dans l'appli par jouer.py. Renvoie [nombre de contrôles, problèmes]. */
JSON.stringify((() => {
  const mal = []; let n = 0; const ok = (c, m) => { n++; if (!c) mal.push(m); };
  const uniq = (L, nom) => { const v = new Set(); for (const i of L) { ok(i !== undefined && i !== '' && !v.has(i), `${nom} : identifiant « ${i} » vide ou en double`); v.add(i); } return v; };
  const diff = L => new Set(L.map(String)).size === L.length && L.every(x => String(x).trim());
  const TH = {}; QUIZ.forEach(x => (TH[x.t] = TH[x.t] || []).push(x));
  const net = uniq(NetExos.E.map(e => e.id), 'exercices réseau'), ci = uniq(CiscoLabs.LABS.map(l => l.id), 'labs Cisco'), lx = uniq(LinuxLabs.LABS.map(l => l.id), 'labs Linux'),
    ws = uniq(WsMis.L.map(m => m.id), 'missions Windows'), vm = uniq(VMLABS.map(l => l.id), 'labs sur VM'), dep = uniq(DEP.map(d => d.id), 'dépannages'), cas = uniq(TssrCas.map(c => c.id), 'mises en situation');
  /* La liste courte de l'accueil (LABT) doit suivre les vrais labs */
  for (const [k, V, t] of [['cisco', CiscoLabs.LABS, l => l.tasks.length], ['linux', LinuxLabs.LABS, l => l.tasks.length], ['ws', WsMis.L, m => m.T.length], ['net', NetExos.E], ['pme', [...Tickets.T, Matin, ...Object.values(Admin.FICHE)]]]) {
    ok(LABT[k].length === V.length, `liste courte ${k} : ${LABT[k].length} au lieu de ${V.length}`);
    for (const x of LABT[k]) { const v = V.find(y => y.id === x.id); ok(v, `liste courte ${k} : ${x.id} n'existe pas`); if (v && t && x.T !== undefined) ok(x.id === 'defi' ? t(v) > 0 : x.T === t(v), /* le défi change chaque jour, et son nombre de tâches avec lui */ `liste courte ${k} ${x.id} : ${x.T} tâches au lieu de ${t(v)}`); if (v && k === 'net') ok(!!x.v === (!v.fam || !!v.rnd), `liste courte net ${x.id} : autres adresses`); if (v && k !== 'net') { ok(x.n === v.n, `liste courte ${k} ${x.id} : numéro`); ok(!!x.v === (k === 'pme' ? v.C.length > 1 : !!v.vals), `liste courte ${k} ${x.id} : variantes`); } }
  }
  /* Parcours */
  const VA = { net, cisco: ci, linux: lx, ws, vm, dep, cas }, NB = ['sr', 'cartes', 'cmd', 'ports', 'ordre', 'ouv', 'oral', 'exam'];
  const L = PARC.flatMap(e => e.L), P = PARC.map(e => e.P); uniq([...L, ...P].map(l => l.id), 'leçons');
  for (const l of [...L, ...P]) for (const k of l.p || []) { const [m, a] = k.split(':'); ok(VA[m] ? VA[m].has(a) : NB.includes(m), `leçon ${l.id} : pratique « ${k} » introuvable`); }
  for (const l of L) {
    ok(TH[l.th], `leçon ${l.id} : thème « ${l.th} » inconnu`); ok(l.sais.length && l.b.length && l.ex && l.pro, `leçon ${l.id} : partie manquante`);
    for (const [t, N] of Object.entries(l.v || {})) for (const i of N) ok(TH[t] && TH[t][i], `leçon ${l.id} : question ${t} n° ${i} introuvable`);
    for (const [q, o, e] of [...l.q, ...(l.qt || [])]) ok(q && o.length > 1 && diff(o) && e, `leçon ${l.id} : question « ${q} »`);
  }
  for (const b of TITRE.blocs) for (const c of b.c) { for (const t of c.t) ok(TH[t], `titre « ${c.n} » : thème « ${t} » inconnu`); for (const g of c.go) ok(document.querySelector(`#navPages [data-tab="${g[0]}"]`), `titre « ${c.n} » : page « ${g[0]} » inconnue`); }
  OUV.forEach(x => ok(x.r && x.r.trim(), 'question ouverte sans réponse : ' + x.q));
  /* Référentiel de compétences : chaque activité de l'appli y déclare ce qu'elle prouve, ou y dit pourquoi elle ne prouve rien */
  { const VRAI = { sujet: Object.keys(Demandes.TOUT), pme: [...Tickets.T, Matin, ...Object.values(Admin.FICHE)].map(t => t.id), cisco: ci, linux: lx, net, ws, vm, dep, cas, parc: [...L, ...P].map(l => l.id), soirs: SOIRS.map(s => s.n), atelier: ECF_DATA.map(s => s.id), fenetres: WINSIM_EXT.MISS.map(m => m.id), nat: NATG_DATA.chap.map(c => c.id),
      exb: EXB_DATA.flatMap(s => [...s.tickets.map(t => s.id + ':' + t.id), s.id + ':pt']), droits: [...document.querySelectorAll('#drt [data-ty]')].map(b => b.dataset.ty).filter(x => x !== 'win' && x !== 'mix'), cmd: CN_SC.map(x => x.id), jeux: ['sr', 'ports', 'ordre', 'reseau'] };
    for (const g of Object.keys(REF.genres)) { if (g === 'question') continue; ok(VRAI[g], `référentiel : genre ${g} sans activité`); if (!VRAI[g]) continue; const A = new Set([...VRAI[g]].map(String)), D = REF.activites[g] || {};
      ok(A.size > (g === 'pme' ? 0 : 3), `référentiel : ${g}, liste vide`); for (const i of A) ok(D[i] || REF.sans[g + ':' + i], `référentiel : ${g}:${i} ne déclare aucun savoir-faire`); for (const i of [...Object.keys(D), ...Object.keys(REF.sans).filter(k => k.startsWith(g + ':')).map(k => k.slice(g.length + 1))]) ok(A.has(i), `référentiel : ${g}:${i} n'existe pas`);
      for (const i in D) ok(actNom(g, i) && !/undefined/.test(actNom(g, i)), `référentiel : nom de ${g}:${i}`); }
    /* L'examen complet : chaque point perdu renvoie à un savoir-faire qui existe */
    for (const D of Object.values(Demandes.TOUT)) for (const c of D.q) for (const pan of Societe.PANNES) for (const dp of ['spouleur', 'service', 'regle']) ok(SAVI[typeof c.s === 'function' ? c.s({ pan, dp }) : c.s], `examen complet : ${D.id}, savoir-faire inconnu`);
    for (const L of Object.values(Questions.F)) for (const E of L) ok(SAVI[E.s], `examen complet : question ${E.id}, savoir-faire inconnu`); ok(Object.keys(Entretien.T).sort().join() === Object.keys(Demandes.TOUT).filter(k => k !== 'annonce').sort().join(), 'examen complet : une question du jury par demande (le message au personnel n\'en a pas)');
    /* Chaque objectif d'un lab est relié à un savoir-faire, dans toutes les versions de l'exercice */
    const NB = { cisco: i => [CiscoLabs.LABS.find(x => x.id === i).tasks.length], linux: i => [LinuxLabs.LABS.find(x => x.id === i).tasks.length], ws: i => [WsMis.get(i).T.length], atelier: i => [ECF_DATA.find(x => x.id === i).steps.length], fenetres: i => [WINSIM_EXT.MISS.find(x => x.id === i).tasks.length],
      net: i => { const e = NetExos.E.find(x => x.id === i); return [0, 1, 2, 3, 4].map(k => e.f(NetExos.vals(e, k > 0)).goals.length); } };
    for (const g in NB) for (const i in REF.activites[g]) { const t = REF.objectifs[g + ':' + i], D = REF.activites[g][i].filter(k => k !== 'diag');
      if (t) ok(NB[g](i).every(n => n === t.split(' ').length), `référentiel : objectifs de ${g}:${i}, ${t.split(' ').length} au lieu de ${NB[g](i)}`); else ok(D.length === 1, `référentiel : ${g}:${i} prouve plusieurs savoir-faire, il faut dire lequel pour chaque objectif`); }
    for (const x of [...QUIZ, ...OUV]) ok(SAV.filter(s => s.Q.includes(x)).length === 1, `question sans savoir-faire : ${x.q}`);
    for (const s of SAV) ok(!s.pre.length || savHaut(s) > 0, `savoir-faire ${s.id} : rien ne le prouve`); }
  /* Bibliothèque Cisco */
  const F = uniq(CLIB.F.map(f => f.id), 'fiches Cisco');
  for (const f of CLIB.F) { ok(f.t && f.b && f.s.length, `fiche Cisco ${f.id} : partie manquante`); for (const i of [...(f.see || []), ...(f.pr || [])]) ok(F.has(i), `fiche Cisco ${f.id} : lien vers « ${i} »`); for (const x of f.s) ok(x.length > 2 && CLIB.MODES[x[0]], `fiche Cisco ${f.id} : mode « ${x[0]} »`); }
  for (const [id, Q] of Object.entries(CLIB.WHY)) { ok(F.has(id), 'pourquoi : fiche ' + id); for (const q of Q) { const o = Array.isArray(q) ? q.slice(1, -1) : q.o; ok(o && diff(o), `pourquoi ${id} : réponses en double ou vides`); } }
  /* Atelier, examens, labs sur VM */
  uniq(ECF_DATA.map(s => s.id), 'atelier'); uniq(EXB_DATA.map(s => s.id), 'examens');
  for (const s of ECF_DATA) uniq((s.steps || s.etapes || []).map(e => e.id), 'atelier ' + s.id);
  for (const s of EXB_DATA) { uniq(s.tickets.map(t => t.id), 'examen ' + s.id); const pt = s.tickets.reduce((a, t) => a + 4 + t.bareme.reduce((x, b) => x + b[0], 0), 0) + s.ptBareme.reduce((a, b) => a + b[0], 0); ok(pt === 100, `examen ${s.id} : barème de ${pt} points`); }
  for (const l of VMLABS) ok(l.src && String(l.src).length > 5, `lab sur VM ${l.id} : pas de source`);
  /* Boutons du menu, icônes et étiquettes de la page */
  uniq([...document.querySelectorAll('[id]')].map(e => e.id), 'page');
  for (const u of document.querySelectorAll('use')) { const h = u.getAttribute('href') || ''; ok(/^#/.test(h) && document.getElementById(h.slice(1)), `icône « ${h} » absente`); }
  for (const l of document.querySelectorAll('label[for]')) ok(document.getElementById(l.htmlFor), `étiquette sans champ : ${l.htmlFor}`);
  return [n, [...new Set(mal)]];
})())
