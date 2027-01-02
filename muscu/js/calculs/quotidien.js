// Ce qu'on prend tous les jours : protéine en poudre, créatine, ou tout autre aliment. Rien n'est noté tout seul.
import { joursEntre } from './dates.js';
import { ajouteJours } from './semaine.js';

export const GENRES = { proteine: 'Protéine en poudre', creatine: 'Créatine', autre: 'Aliment' };
// Sans forte dose au départ, le muscle met environ quatre semaines à se remplir de créatine, et d'eau avec elle.
export const REMPLISSAGE = 28;

// Chaque prise avec sa ligne du journal, ou null si elle reste à noter. Une ligne ne compte que pour une prise ;
// on cherche d'abord dans le repas prévu, puis dans les autres.
export function prises(liste, journal) {
  const libres = Object.entries(journal).flatMap(([repas, l]) => l.filter(x => x.a).map(ligne => ({ repas, ligne }))), trouve = new Map();
  const cherche = ok => { for (const p of liste) if (!trouve.has(p.id)) { const i = libres.findIndex(x => x.ligne.a === p.a && ok(x, p)); if (i >= 0) trouve.set(p.id, libres.splice(i, 1)[0]); } };
  cherche((x, p) => x.repas === p.repas); cherche(() => true);
  return liste.map(p => ({ ...p, note: trouve.get(p.id) || null }));
}

// Période où la balance monte à cause de l'eau : { de, a }, ou null. a est le premier jour où elle redevient fiable.
export function eau(liste) {
  const d = liste.filter(p => p.genre === 'creatine' && p.depuis).map(p => p.depuis).sort()[0];
  return d ? { de: d, a: ajouteJours(d, REMPLISSAGE) } : null;
}
export const eauEnCours = (liste, auj) => { const e = eau(liste); return e && auj >= e.de && auj < e.a ? { ...e, jour: joursEntre(e.de, auj) + 1 } : null; };
