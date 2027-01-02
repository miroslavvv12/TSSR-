// Données inventées pour les tests : six semaines de séances, de sorties, de pesées et de repas. La fonction est exécutée dans la page.
module.exports = async function remplis({ semaines = 6, endurance = false } = {}) {
  const u = f => import('/TSSR-/muscu/js/' + f), { session } = await u('session.js'), { construit } = await u('calculs/tirage.js'), { ajouteJours } = await u('calculs/semaine.js'), { contexte, infosExo, rangeSeance } = await u('ecrans/contexte.js'), { jourDe } = await u('calculs/dates.js'), D = session.docs, auj = jourDe();
  await D.change('etat', e => { e.creeLe = ajouteJours(auj, -7 * semaines); e.sauvegardeLe = auj; });
  const suite = [['pecs', 'triceps'], ['cuisses', 'ischios', 'mollets'], ['dos', 'biceps'], ['epaules', 'abdos', 'fessiers']]; let k = 0, sorties = [];
  for (let d = -7 * semaines; d < 0; d += [2, 2, 1, 2][k % 4]) {
    const jour = ajouteJours(auj, d), [a, m, j] = jour.split('-').map(Number), ctx = { ...contexte(), aujourdhui: jour }, muscles = suite[k++ % 4], { plan } = construit({ muscles, minutes: 45, solidite: k % 2 === 0, passages: k }, ctx); let t = new Date(a, m - 1, j, 18, 10).getTime(); const debut = t;
    const exos = plan.map((p, i) => { const c = infosExo(p.id, ctx).conseil, series = Array.from({ length: p.series }, (_, n) => { t += 130000; return p.minutes ? { kg: null, r: null, s: p.minutes * 60, fin: t } : { kg: c.kg, r: c.r !== null ? Math.max(1, c.r - ((k + i + n) % 5 === 0 ? 2 : 0)) : null, s: c.s ?? (c.r === null ? 50 : null), fin: t }; }), sorti = k === 5 && i === 1; if (sorti) sorties.push({ id: 'e' + k, jour, heure: '18:30', exo: p.id, seance: 's' + k, rentree: true }); return { id: p.id, bloc: p.bloc, temps: p.series * 130000, avis: p.minutes ? null : ['facile', 'bien', 'bien', 'dur'][(k + i) % 4], sorti, cible: c.r ?? c.s, series }; });
    await rangeSeance({ id: 's' + k, debut, fin: t + 60000, pause: 0, lieu: 'salle', niveau: 0, duree: 45, muscles, nom: null, exos });
  }
  for (let d = -7 * semaines; d <= 0; d++) for (let i = 0, n = Math.max(0, Math.round(3.4 + d * -.02 + Math.sin(d * 1.7) * 1.6 - (7 * semaines + d) * .06)); i < n; i++) sorties.push({ id: `e${-d}x${i}`, jour: ajouteJours(auj, d), heure: `${String(9 + i * 2).padStart(2, '0')}:15`, exo: null, seance: null, rentree: true });
  const pesees = [], repas = {}; for (let d = -7 * semaines; d <= 0; d += d % 3 ? 1 : 2) pesees.push({ jour: ajouteJours(auj, d), kg: Math.round((77.5 - (7 * semaines + d) * .045 + Math.sin(d * 2.1) * .6) * 10) / 10 });
  const l = (id, a, nom, q, kcal, p, g, li) => ({ id, a, nom, q, kcal, p, g, l: li });
  for (let d = -12; d < 0; d++) { const j = ajouteJours(auj, d); (repas['repas:' + j.slice(0, 7)] ||= {})[j] = { matin: [l('l1', 'avoine', 'Flocons d\'avoine', 60, 222, 8, 36, 4)], midi: [l('l2', 'pouletcuit', 'Poulet, cuit', 200, 300, 60, 0, 6), l('l3', null, 'Riz, cuit', 200 + (d * 37) % 60, 260, 5, 56, 1)], gouter: [], soir: [l('l4', 'pizza', 'Pizza', 350, 900 + (d * 53) % 260, 38, 110, 34)] }; }
  // Six semaines de course et de vélo en plus.
  if (endurance) {
    const { seanceDe } = await u('calculs/endurance.js'); await D.change('endurance', e => { e.course = { niveau: 0, palier: 4, palierLe: ajouteJours(auj, -9) }; e.velo = { niveau: 2, chaineLe: ajouteJours(auj, -20) }; });
    for (let d = -41, i = 0; d < 0; d += 3, i++) { const velo = i % 3 === 2, debut = new Date(ajouteJours(auj, d) + 'T07:30').getTime(), n = Math.floor(i / 4) + 1;
      await rangeSeance(velo ? seanceDe({ id: 'en' + i, sport: 'velo', genre: i % 2 ? 'longue' : 'cotes', exo: 'veloroute', debut }, { s: 5400 + i * 300, km: 38.4 + i * 2.15, deniv: 320 + i * 35, fc: 138, avis: i % 2 ? 'bien' : 'dur' }) : seanceDe({ id: 'en' + i, sport: 'course', genre: 'debut', palier: n, exo: i % 4 ? 'courir' : 'course', debut }, { s: 1900 + i * 40, km: 3.9 + i * .12, avis: 'bien', note: i === 4 ? 'Vent de face' : null })); }
  }
  await D.ecrisPlusieurs({ sorties, pesees, tailles: [-40, -26, -12, -1].map((d, i) => ({ jour: ajouteJours(auj, d), cm: 92 - i })), ...repas });
};
