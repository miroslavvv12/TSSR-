// « Ta vraie dépense » : ce que ton corps dépense par jour, déduit de tes repas et de ta balance.
// Dépense = ce que tu as mangé en moyenne, moins ce que ton poids a pris (1 kg vaut environ 7 700 kcal).
// C'est une estimation : l'appli donne une fourchette, jamais un chiffre seul.
import { joursEntre } from './dates.js';
import { ajouteJours } from './semaine.js';
export const KCAL_KG = 7700, FENETRE = 28, JOURS_MINI = 21, REPAS_MINI = 14, PESEES_MINI = 8;

// La droite qui passe au plus près des points [x, y] : sa pente, et l'erreur possible sur cette pente.
export function droite(l) {
  const n = l.length, mx = l.reduce((t, a) => t + a[0], 0) / n, my = l.reduce((t, a) => t + a[1], 0) / n, sxx = l.reduce((t, a) => t + (a[0] - mx) ** 2, 0), pente = l.reduce((t, a) => t + (a[0] - mx) * (a[1] - my), 0) / sxx;
  return { pente, erreur: Math.sqrt(l.reduce((t, a) => t + (a[1] - my - pente * (a[0] - mx)) ** 2, 0) / (n - 2) / sxx) };
}
// jours : [{jour, kcal}] ; pesees : [{jour, kg}] ; repos : ce que le corps brûle au repos (une journée notée à moins de la moitié est incomplète).
// horsEau : { de, a }, les jours où la balance monte à cause de la créatine. Ces pesées ne comptent pas.
export function mesure({ jours, pesees, repos, aujourdhui, horsEau = null }) {
  const de = ajouteJours(aujourdhui, -FENETRE), r = jours.filter(x => x.jour >= de && x.jour < aujourdhui && x.kcal >= repos * .6), p = pesees.filter(x => x.jour >= de && x.jour <= aujourdhui && !(horsEau && x.jour >= horsEau.de && x.jour < horsEau.a)).sort((a, b) => a.jour.localeCompare(b.jour));
  const duree = p.length ? joursEntre(p[0].jour, p.at(-1).jour) : 0, manque = { repas: Math.max(0, REPAS_MINI - r.length), pesees: Math.max(0, PESEES_MINI - p.length), jours: Math.max(0, JOURS_MINI - duree) };
  if (manque.repas || manque.pesees || manque.jours) return { pret: false, manque, repas: r.length, pesees: p.length, duree };
  const n = p.length, { pente, erreur: ePente } = droite(p.map(q => [joursEntre(p[0].jour, q.jour), q.kg]));
  const mange = r.reduce((t, v) => t + v.kcal, 0) / r.length, eMange = Math.sqrt(r.reduce((t, v) => t + (v.kcal - mange) ** 2, 0) / (r.length - 1) / r.length), depense = mange - pente * KCAL_KG;
  // Les repas notés à la main ont au moins 5 % d'erreur : la fourchette ne descend jamais dessous.
  const marge = Math.max(mange * .05, 1.64 * Math.hypot(ePente * KCAL_KG, eMange)), a10 = v => Math.round(v / 10) * 10;
  return { pret: true, mange: a10(mange), parSemaine: pente * 7, depense: a10(depense), bas: a10(depense - marge), haut: a10(depense + marge), repas: r.length, pesees: n, duree, large: marge > depense * .18 };
}
