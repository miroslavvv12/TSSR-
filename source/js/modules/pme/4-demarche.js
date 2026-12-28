/* =====================================================================
   La note d'une intervention, sur 20 : 10 pour la démarche, 10 pour le résultat. Aucun DOM ici.

   Demarche.note(p, t) → { dem: [critères], res: [critères], d: démarche sur 10, r: résultat sur 10, n: total } ; un critère : { n: nom, p: points, m: maximum, x: la raison }
   Tout vient du journal (2b-journal.js) et de l'état de l'entreprise. Revenir au début du ticket efface les changements d'avant, sans punition.
   Rend null pour un ticket pris avant la 2.34.0 : il n'a pas de journal.
   ===================================================================== */
const Demarche = (() => {
const K = Tickets, demi = x => Math.round(x * 2) / 2, som = L => L.reduce((a, c) => a + c.p, 0), un = (n, s, p) => `${n} ${n > 1 ? p || s + 's' : s}`, liste = L => L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : L[0] || '';
/* o : pendant une matinée (3d-matinee.js), { av: l'entreprise en marche, autres: [les zones normales des autres tickets] } */
function note(p, t, o) {
  if (!t.j || !t.hy) return null; const T = K.get(t.id), c = K.cause(t), J = t.j, deb = J.map(e => e.k).lastIndexOf('r'), prem = J.findIndex((e, i) => i > deb && e.k === 'm'), avant = prem < 0 ? J : J.slice(0, prem), dem = [], res = [];
  const hyp = id => T.hyp.find(h => h.id === id).t, cite = i => `« ${T.questions[i][0]} »`;

  /* 1. cerner avant de toucher */
  const vues = T.cles.filter(i => avant.some(e => e.k === 'q' && e.n === i)), manque = T.cles.filter(i => !vues.includes(i));
  dem.push({ n: 'Cerner avant de toucher', m: 2, p: !manque.length ? 2 : vues.length ? 1 : 0, x: !manque.length ? 'Tu as posé les questions qui comptent avant de changer quoi que ce soit.' : `Avant ton premier changement, il manquait ${liste(manque.map(cite))}.` });

  /* 2. des hypothèses, puis un verdict */
  const pos = Object.keys(t.hy), tot = avant.some(e => e.k === 'h' && e.h === c.h && e.v !== 'retire'), faux = pos.filter(h => t.hy[h] && (t.hy[h] === 'oui') !== (h === c.h)), sans = pos.filter(h => !t.hy[h]), juste = t.hy[c.h] === 'oui' && !faux.length && !sans.length;
  dem.push({ n: 'Supposer, puis trancher', m: 2, p: (tot ? 1 : 0) + (juste ? 1 : 0), x: !pos.length ? 'Tu n\'as noté aucune hypothèse. Dire ce que tu supposes évite d\'essayer au hasard.' : (tot ? `La bonne piste, « ${hyp(c.h)} », était notée avant ton premier changement.` : c.h in t.hy ? `La bonne piste, « ${hyp(c.h)} », n'est arrivée qu'après ton premier changement.` : `La bonne piste, « ${hyp(c.h)} », n'était pas dans ta liste.`) + (juste ? ' Tes verdicts sont justes.' : faux.length ? ` Mauvais verdict pour ${liste(faux.map(h => `« ${hyp(h)} »`))}.` : sans.length ? ` Sans verdict : ${liste(sans.map(h => `« ${hyp(h)} »`))}.` : '') });

  /* 3. tester avant de changer */
  const te = T.hyp.find(h => h.id === c.h).te, essais = avant.filter(e => e.k === 't'), utiles = essais.filter(e => te.test(`${e.o} ${e.c}`.toLowerCase()));
  dem.push({ n: 'Tester avant de changer', m: 2, p: essais.length >= 2 && utiles.length ? 2 : essais.length ? 1 : 0, x: !essais.length ? 'Aucun test avant ton premier changement : tu as réparé sans preuve.' : utiles.length ? `${un(essais.length, 'test')} avant de changer, dont « ${utiles[0].c} » sur ${utiles[0].o}, qui touche la vraie panne.${essais.length < 2 ? ' Un deuxième, ailleurs, aurait écarté une autre piste.' : ''}` : `${un(essais.length, 'test')} avant de changer, mais aucun ne visait la vraie panne.` });

  /* 4. le risque pris */
  const Z = [...new Set(J.slice(deb + 1).filter(e => e.k === 'm').flatMap(e => e.z))], normal = z => c.z.test(z) || !!o && o.autres.some(a => a.test(z)), hors = Z.filter(z => !normal(z)), laisse = Journal.restes(p, t, o && o.av).filter(z => !normal(z) && (!o || Z.includes(z))), imp = T.prudence ? T.prudence(p, t) : '';
  dem.push({ n: 'Risque pris', m: 2, p: Math.max(0, (laisse.length ? 0 : hors.length ? 1 : 2) - (imp ? 1 : 0)), x: (laisse.length ? `Changé sans rapport avec la panne, et resté comme ça : ${liste(laisse.slice(0, 3))}.` : hors.length ? `Tu as aussi changé ${liste(hors.slice(0, 3))}, puis tu l'as remis comme avant. Sans rapport avec la panne, c'était un risque pour rien.` : 'Tu n\'as touché qu\'à ce qui était en cause.') + (imp ? ' ' + imp : '') });

  /* 5. vérifier */
  const der = J.map(e => e.k).lastIndexOf('m'), ap = J.slice(der + 1), lui = ap.some(e => e.k === 'e' && e.ok), moi = ap.some(e => e.k === 't');
  dem.push({ n: 'Vérifier après', m: 2, p: lui && moi ? 2 : lui || moi ? 1 : 0, x: lui && moi ? 'Après ton dernier changement, tu as testé toi-même et fait réessayer.' : lui ? `Tu as fait réessayer ${K.prenom(t.w)}, sans tester toi-même après ton dernier changement.` : moi ? `Après ton dernier changement, tu as testé, mais ${K.prenom(t.w)} n'a pas réessayé.` : 'Rien n\'a été vérifié après ton dernier changement.' });

  /* Le résultat */
  const s = K.sante(p), P = K.points(t), part = L => demi(2 * L.filter(x => x.ok).length / L.length), man = L => L.filter(x => !x.ok).map(x => x.n.replace(/^./, a => a.toLowerCase())), dec = L => L.some(x => x.d) ? ' Une partie est déclarée par toi.' : '';
  res.push({ n: 'Réparé', m: 4, p: s.grave.length || !T.va(p, t) ? 0 : 4, x: s.grave[0] || (T.va(p, t) ? 'Tout le monde peut travailler.' : `Ça ne marche pas pour ${K.prenom(t.w)}.`) }, { n: 'Propre', m: 2, p: Math.max(0, 2 - s.reste.length), x: s.reste.length ? s.reste.join(' ') : 'L\'entreprise correspond à sa documentation.' });
  for (const [n, L] of [['Réponse à l\'utilisateur', P.rep], ['Compte rendu', P.cr]]) res.push({ n, m: 2, p: part(L), x: (man(L).length ? `Pas trouvé : ${man(L).join(', ')}.` : 'Tous les points attendus y sont.') + dec(L) });
  const d = som(dem), r = som(res); return { dem, res, d, r, n: d + r };
}
return { note };
})();
