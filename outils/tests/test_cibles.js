/* Exercices ciblés (7h-exercices-cibles.js) : pour chaque erreur, l'exercice et la vérification, plusieurs tirages.
   Rien n'est validé au départ ; la solution et une autre solution valident tout ; l'erreur retapée est reconnue, et ne valide rien ; la réponse affichée marche. */
let fails = 0; const vu = new Set(), say = (...a) => { fails++; const k = a.join(' '); if (vu.size < 40 && !vu.has(k)) { vu.add(k); console.log('ÉCHEC', k); } };
const C = Cibles, CS = CiscoSim, LS = LinuxSim, NB = 6; let cas = 0;
const essaie = (t, x) => { try { return !!t[2](x); } catch (e) { say('vérification', e.message); return false; } };
const cis = l => { const N = l.make(); return { N, tape: (d, c) => { const b = CiscoLabs.before(N, d), r = CS.exec(N, d, c); let tip = ''; tip = CiscoLabs.coach(N, b, c, r.out, l); l.tasks.forEach(t => { try { t[2](N); } catch (e) { } }); return { tip, out: r.out }; } }; };
const lin = l => { const N = LS.newSys(); l.setup(N); N.seen = {}; N.hist = []; return { N, tape: (d, c) => { const b = { pend: !!N.pend }, r = LS.exec(N, c); return { tip: LinuxLabs.coach(N, b, c, r.out), out: r.out }; } }; };
if (C.F.length < 20) say('seulement', C.F.length, 'erreurs');
for (const f of C.F) for (const v of [0, 1]) for (let no = 0; no < NB; no++) {
  const ou = `${f.k} ${v ? 'vérification' : 'exercice'} ${no}`, l = C.lab(f.k, v, no), ci = f.o === 'cisco', neuf = () => (ci ? cis : lin)(l), pas = (x, J) => ci ? J.flatMap(([d, c]) => c.map(y => x.tape(d, y))) : J.map(y => x.tape(null, y)); cas++;
  if (JSON.stringify(C.lab(f.k, v, no).intro) !== JSON.stringify(l.intro)) say(ou, 'le tirage change');
  /* La réponse affichée, jouée telle quelle : « (sur X) » change d'appareil, le mode se devine d'après la commande */
  { const x = neuf(); let d = ci && l.devs[0]; l.tasks.forEach((t, i) => { for (const b of String(t[1]).split('\n').map(y => y.trim())) { const m = /^\(sur (\w+)\b/.exec(b); if (m && (!ci || x.N.devs[m[1]])) d = m[1];
      if (!ci) { const c = /^\((?:ajoute la ligne|dans la même crontab) : (.*)\)$/.exec(b); if (c) x.tape(0, `(crontab -l; echo "${c[1]}") 2>/dev/null | crontab -`); else if (b[0] !== '(' && b !== 'crontab -e') { x.tape(0, b); if (x.N.pend) x.tape(0, 'tssr'); } continue; }
      if (b[0] === '(' || !b) continue; const D = x.N.devs[d]; if (D.kind === 'pc') { x.tape(d, b); continue; }
      if (/^(show|ping|copy|end|enable)/.test(b)) { if (D.mode !== 'user' && D.mode !== 'priv') x.tape(d, 'end'); if (D.mode === 'user') x.tape(d, 'enable'); if (!/^(end|enable)/.test(b)) x.tape(d, b); if (/^copy/.test(b)) x.tape(d, ''); }
      else { if (D.mode === 'user') x.tape(d, 'enable'); if (D.mode === 'priv' && !/^conf/.test(b)) x.tape(d, 'conf t'); const r = x.tape(d, b); if (/^% (Inv|Inc)/m.test(r.out || '')) say(ou, 'réponse refusée :', b, r.out); } }
    }); l.tasks.forEach((t, i) => { if (!essaie(t, x.N)) say(ou, 'la réponse affichée ne valide pas', i + 1, t[1]); }); }
  const a = neuf(); l.tasks.forEach((t, i) => { if (essaie(t, a.N)) say(ou, 'objectif', i + 1, 'validé au départ'); if (!t[3] || !t[1] || !ci && !t.q) say(ou, 'aide manquante', i + 1); });
  for (const nom of ['jeu', 'autre']) { const x = neuf(), R = pas(x, l[nom]); l.tasks.forEach((t, i) => { if (!essaie(t, x.N)) say(ou, nom, 'objectif', i + 1, 'non validé :', t[0]); });
    if (nom === 'jeu') R.forEach(r => { const g = C.famille(f.o, r.tip, r.out); if (g) say(ou, 'la solution est prise pour l\'erreur', g.k, ':', r.tip || r.out); }); }
  if (l.faux) { const x = neuf(), R = ci ? l.faux[1].map(y => x.tape(l.faux[0], y)) : l.faux.map(y => x.tape(null, y)), G = R.map(r => C.famille(f.o, r.tip, r.out)).filter(Boolean);
    if (!G.length) say(ou, 'erreur non reconnue :', JSON.stringify(R[R.length - 1])); else if (G.some(g => g.k !== f.k)) say(ou, 'prise pour', G.map(g => g.k).join());
    if (l.tasks.every(t => essaie(t, x.N))) say(ou, 'l\'erreur suffit à réussir'); }
  else if (!v) say(ou, 'pas d\'erreur à rejouer');
  /* La règle n'est rappelée que dans l'exercice */
  if (l.intro.includes(f.re) === !!v) say(ou, v ? 'la règle est dite dans la vérification' : 'la règle manque');
  if (JSON.stringify(l).includes('undefined') || /NaN|\/undefined/.test(l.intro + (l.topo || '') + l.tasks.map(t => t[0] + t[1] + t[3]).join())) say(ou, 'valeur manquante');
}
for (const f of C.F) { for (const x of [f.n, f.re, f.pi, f.vr]) if (!x) say(f.k, 'texte manquant'); if (C.F.filter(g => g.k === f.k).length > 1) say(f.k, 'en double');
  if (C.lab(f.k, 0, 0).intro.split('\n')[0] === C.lab(f.k, 1, 0).intro) say(f.k, 'les deux cas sont les mêmes'); }
console.log(`${C.F.length} erreurs, ${cas} cas joués`); console.log(fails ? `${fails} ÉCHEC(S)` : 'TOUT EST BON');
