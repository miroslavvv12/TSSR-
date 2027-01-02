// Une semaine en chiffres, du lundi au dimanche : ce qui a été fait, mangé, pesé. Une valeur absente vaut null, jamais 0.
import { jourSeance, dureeSeance } from './seances.js';
import { exo } from './tirage.js';
import { somme } from './nutrition.js';
import { ajouteJours } from './semaine.js';
import { joursEntre } from './dates.js';

const moyenne = l => l.length ? l.reduce((t, x) => t + x, 0) / l.length : null;
// repas : [{ jour, repas }] ; depuis : premier jour d'utilisation de l'appli.
export function bilanSemaine({ seances, sorties, pesees, repas, depuis }, lundi, aujourdhui, ctx) {
  const fin = ajouteJours(lundi, 6), dans = j => j >= lundi && j <= fin, de = depuis > lundi ? depuis : lundi, a = aujourdhui < fin ? aujourdhui : fin;
  if (a < de) return null;
  const s = seances.filter(x => dans(jourSeance(x))), jours = joursEntre(de, a) + 1;
  // La journée en cours n'est pas finie : elle fausserait la moyenne.
  const notes = repas.filter(r => dans(r.jour) && r.jour < aujourdhui).map(r => somme(Object.values(r.repas).flat())).filter(x => x.kcal > 0);
  return {
    seances: s.length, minutes: Math.round(s.reduce((t, x) => t + dureeSeance(x), 0) / 60000),
    series: s.reduce((t, x) => t + x.exos.reduce((u, y) => u + (exo(y.id, ctx)?.m === 'temps' ? 0 : y.series.length), 0), 0),
    sorties: sorties.filter(x => dans(x.jour)).length / jours,
    kcal: moyenne(notes.map(x => x.kcal)), proteines: moyenne(notes.map(x => x.p)), joursNotes: notes.length,
    poids: moyenne(pesees.filter(x => dans(x.jour)).map(x => x.kg)),
  };
}
