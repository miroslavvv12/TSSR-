// « Ta vraie dépense » : ce que ton corps dépense par jour, déduit de tes repas et de ta balance.
// Dépense = ce que tu as mangé en moyenne, moins ce que ton poids a pris (1 kg vaut environ 7 700 kcal).
// C'est une estimation : l'appli donne une fourchette, jamais un chiffre seul.
import { joursEntre } from './dates.js';
import { ajouteJours } from './semaine.js';
export const KCAL_KG = 7700, FENETRE = 28, JOURS_MINI = 21, REPAS_MINI = 14, PESEES_MINI = 8;

// jours : [{jour, kcal}] ; pesees : [{jour, kg}] ; repos : ce que le corps brûle au repos (une journée notée à moins de la moitié est incomplète).
// horsEau : { de, a }, les jours où la balance monte à cause de la créatine. Ces pesées ne comptent pas.
export function mesure({ jours, pesees, repos, aujourdhui, horsEau = null }) {
  const de = ajouteJours(aujourdhui, -FENETRE), r = jours.filter(x => x.jour >= de && x.jour < aujourdhui && x.kcal >= repos * .6), p = pesees.filter(x => x.jour >= de && x.jour <= aujourdhui && !(horsEau && x.jour >= horsEau.de && x.jour < horsEau.a)).sort((a, b) => a.jour.localeCompare(b.jour));
  const duree = p.length ? joursEntre(p[0].jour, p.at(-1).jour) : 0, manque = { repas: Math.max(0, REPAS_MINI - r.length), pesees: Math.max(0, PESEES_MINI - p.length), jours: Math.max(0, JOURS_MINI - duree) };
  if (manque.repas || manque.pesees || manque.jours) return { pret: false, manque, repas: r.length, pesees: p.length, duree };
  const x = p.map(q => joursEntre(p[0].jour, q.jour)), y = p.map(q => q.kg), n = x.length, mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n, sxx = x.reduce((t, v) => t + (v - mx) ** 2, 0);
  const pente = x.reduce((t, v, i) => t + (v - mx) * (y[i] - my), 0) / sxx, residus = y.reduce((t, v, i) => t + (v - my - pente * (x[i] - mx)) ** 2, 0), ePente = Math.sqrt(residus / (n - 2) / sxx);
  const mange = r.reduce((t, v) => t + v.kcal, 0) / r.length, eMange = Math.sqrt(r.reduce((t, v) => t + (v.kcal - mange) ** 2, 0) / (r.length - 1) / r.length), depense = mange - pente * KCAL_KG;
  // Les repas notés à la main ont au moins 5 % d'erreur : la fourchette ne descend jamais dessous.
  const marge = Math.max(mange * .05, 1.64 * Math.hypot(ePente * KCAL_KG, eMange)), a10 = v => Math.round(v / 10) * 10;
  return { pret: true, mange: a10(mange), parSemaine: pente * 7, depense: a10(depense), bas: a10(depense - marge), haut: a10(depense + marge), repas: r.length, pesees: n, duree, large: marge > depense * .18 };
}
