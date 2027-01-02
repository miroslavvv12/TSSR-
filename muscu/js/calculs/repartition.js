// Répartition des muscles sur la semaine. « auto » laisse l'appli choisir d'après la récupération (semaine.js).
const HAUT = ['pecs', 'dos', 'epaules', 'biceps', 'triceps'], BAS = ['cuisses', 'ischios', 'fessiers', 'mollets', 'abdos'];
export const REPARTITIONS = {
  auto: { n: 'L\'appli choisit', d: 'D\'après ce que tu as fait et ce qui a récupéré' },
  corps: { n: 'Corps entier', d: 'Tous les grands muscles à chaque séance. 2 ou 3 jours par semaine.', jours: [2, 3], tours: [['Corps entier', ['cuisses', 'pecs', 'dos', 'ischios', 'epaules', 'abdos']]] },
  hautbas: { n: 'Haut et bas', d: 'Une séance pour le haut, une pour le bas. 4 jours par semaine.', jours: [4, 4], tours: [['Haut', HAUT], ['Bas', BAS]] },
  ppl: { n: 'Pousser, tirer, jambes', d: 'Trois séances qui tournent. 3, 5 ou 6 jours par semaine.', jours: [5, 6], tours: [['Pousser', ['pecs', 'epaules', 'triceps']], ['Tirer', ['dos', 'biceps', 'avantbras']], ['Jambes', BAS]] },
  quatre: { n: 'Muscle par muscle', d: 'Pectoraux et triceps, dos et biceps, jambes, épaules et abdos. 4 jours par semaine.', jours: [4, 5], tours: [['Pectoraux et triceps', ['pecs', 'triceps']], ['Dos et biceps', ['dos', 'biceps']], ['Jambes', ['cuisses', 'ischios', 'fessiers', 'mollets']], ['Épaules et abdos', ['epaules', 'abdos']]] },
  miennes: { n: 'Mes séances, à tour de rôle', d: 'Celles que tu as enregistrées, dans l\'ordre' },
};
const PROCHE = 2;   // 48 h
const principaux = m => m.filter(x => x !== 'abdos' && x !== 'avantbras');

// Le tour d'une séance faite : celui dont elle a travaillé la plus grande part, ou -1.
export function tourDe(muscles, tours) {
  let mieux = -1, part = .34; tours.forEach(([, m], i) => { const p = m.filter(x => muscles.includes(x)).length / m.length; if (p > part) { part = p; mieux = i; } }); return mieux;
}
// faites : [{ jour, muscles }], avec des jours numérotés comme dans semaine.js ; libres : jours à remplir. Rend un { jour, tour, muscles } par jour.
export function repartis(nom, faites, libres) {
  const { tours } = REPARTITIONS[nom], tout = [...faites].sort((a, b) => a.jour - b.jour), plan = [];
  for (const j of [...libres].sort((a, b) => a - b)) {
    const avant = tout.filter(f => f.jour < j + .01), dernier = avant.map(f => tourDe(f.muscles, tours)).filter(i => i >= 0).at(-1) ?? -1, frais = m => !principaux(m).some(x => tout.some(f => Math.abs(j - f.jour) < PROCHE && f.muscles.includes(x)));
    let i = -1; for (let k = 1; k <= tours.length && i < 0; k++) { const c = (dernier + k) % tours.length; if (frais(tours[c][1])) i = c; }
    const p = i < 0 ? { jour: j, tour: null, muscles: ['cardio'] } : { jour: j, tour: tours[i][0], muscles: [...tours[i][1]] };
    plan.push(p); tout.push(p); tout.sort((a, b) => a.jour - b.jour);
  }
  return plan;
}
// Répartition conseillée au départ.
export const conseillee = (joursParSemaine, niveau) => joursParSemaine <= 3 ? 'corps' : joursParSemaine === 4 ? 'hautbas' : niveau ? 'ppl' : 'hautbas';
// Séance enregistrée qui vient après la dernière faite, d'après son nom.
export function suivante(modeles, seances) {
  if (!modeles.length) return null;
  for (let i = seances.length - 1; i >= 0; i--) { const k = modeles.findIndex(m => m.nom === seances[i].nom); if (k >= 0) return modeles[(k + 1) % modeles.length]; }
  return modeles[0];
}
