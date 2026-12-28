/* Les moteurs seuls, sans page : labs Linux, exercices de réseau, missions Windows Server. Lancé dans un Worker par moteurs.py, ou sous Node par moteurs.cjs.
   Pour chacun : rien n'est validé au départ, tout l'est après la solution affichée dans l'appli. Renvoie {n: {nom: nombre}, mal: [problèmes]}. */
/* Objectif qui demande de taper une commande : on tape la réponse affichée. « (R1) » ou « (SW1, SW2 et SW3) » = l'appareil ; sinon, ceux de la consigne. */
async function testeMoteurs() {
  const mal = [], n = { 'tâches Linux': 0, 'objectifs réseau': 0, 'tâches Windows Server': 0 };
  /* Linux : les lignes entre parenthèses sont des remarques, « (ou …) » une autre façon de faire */
  for (const l of LinuxLabs.LABS.filter(l => !l.vals)) { /* les labs complets : test_labs_linux.js */
    let st = l.setup(LinuxSim.newSys()) || st;
    l.tasks.forEach((t, i) => { if (t[2](st)) mal.push(`Linux ${l.id} ${i + 1} : validée avant d'avoir commencé`); });
    l.tasks.forEach((t, i) => {
      for (const c of t[1].split('\n')) if (!/^\s*\(/.test(c) && c.trim()) { LinuxSim.exec(st, c.replace(/^puis /, '').replace(/\s{2,}\(.*$/, '')); const p = /mot de passe : (\S+?)\)/.exec(c); if (st.pend && st.pend.secret) LinuxSim.exec(st, p ? p[1] : 'tssr'); }
      n['tâches Linux']++; if (!t[2](st)) mal.push(`Linux ${l.id} ${i + 1} : la solution ne valide pas « ${t[0]} »`); });
  }
  /* Réseau : valeurs du sujet, puis trois tirages au hasard. Pannes combinées : aussi chaque version avec a = 26, qui donnait à l'agence le réseau des invités (corrigé en 2.32.1) */
  for (const e of NetExos.E) for (let k = 0; k < 4 + (NetExos.PANNES[e.id] || 0); k++) {
    const v = k < 4 ? NetExos.vals(e, k > 0) : { c: k - 4, a: 26, sans: 1 }, d = e.f(v), N = NetExos.start(e, v), nom = `Réseau ${e.id}`;
    const deja = d.goals.filter(g => { try { return g[1](N); } catch (x) { return false; } }).length; if (deja === d.goals.length) mal.push(nom + ' : tout est validé au départ');
    const er = NetExos.apply(N, d.sol).filter(x => !/% Generating|%Warning: portfast/.test(x)); if (er.length) mal.push(nom + ' : ' + er[0]);
    d.goals.forEach((g, i) => { try { if (!g[1](N)) CompareIOS.geste(N, g); } catch (y) { } if (!k) n['objectifs réseau']++; let ok = false, x = ''; try { ok = g[1](N); } catch (y) { x = ' (' + y.message + ')'; } if (!ok) mal.push(`${nom} ${i + 1} : la solution ne valide pas « ${g[0]} »${x} ${JSON.stringify(v)}`); });
  }
  /* Windows Server : la commande PowerShell donnée pour chaque tâche */
  for (const m of WsMis.L.filter(m => !m.vals)) { /* les labs complets : test_labs_ps.js */
    const A = WsAD.vide(); m.init(A); WsFs.pose(A, m.files); const R = { A, q: {}, h: {} };
    const err = [], sh = new WsSh.Shell(() => A, { out: (t, c) => { if (c === 'er') err.push(t); }, clear() { }, gui() { }, bug: e => err.push('erreur du simulateur : ' + e.message), ask: async () => (m.T.find(t => t.log) || { log: ['', 'Bienvenue2026!'] }).log[1] });
    sh.cwd = 'C:\\Scripts';
    const ck = t => { try { return !!t.ck(A, R); } catch (e) { return false; } };
    m.T.forEach((t, i) => { if (!t.q && ck(t)) mal.push(`Windows ${m.id} ${i + 1} : validée avant d'avoir commencé`); });
    for (const [i, t] of m.T.entries()) {
      const nom = `Windows ${m.id} ${i + 1}`; n['tâches Windows Server']++; err.length = 0;
      if (t.p) { const fini = await sh.run(t.p); if (!fini) mal.push(nom + ' : commande incomplète'); }
      if (err.length) mal.push(`${nom} : ${err[0]}`);
      if (t.log) WsAD.logon(A, ...t.log);
      if (t.q) { if (t.c ? !t.c[t.a] : !(t.a && t.a.length)) mal.push(nom + ' : pas de bonne réponse'); }
      else if (!ck(t)) mal.push(`${nom} : la commande ne valide pas « ${t.t} »`);
    }
  }
  return { n, mal };
}
