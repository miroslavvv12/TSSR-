// Charge et répétitions conseillées, d'après la dernière fois. Chaque conseil donne sa raison.
import { NIVEAUX } from '../donnees/donnees.js';
import { joursEntre } from './dates.js';

const arrondi = x => Math.round(x * 100) / 100;
export const maxReps = (e, niveau) => e.r ?? NIVEAUX[niveau].max;

// passe : dernière fois { jour, niveau, series:[{kg, r, s}], avis, sorti }, ou undefined.
// muscleVu : dernier jour où le muscle principal a travaillé, avec n'importe quel exercice. Un muscle entraîné ne reprend pas de zéro
// parce qu'un exercice a attendu son tour plus de 10 jours. prudent : épaule fragile, on ne monte pas après une longue attente.
export function conseille(e, passe, { niveau, aujourdhui, muscleVu = null, prudent = false }) {
  const r0 = maxReps(e, niveau);
  if (e.m === 'iso' || e.m === 'temps') return { kg: null, r: null, s: null, raison: passe ? 'Comme la dernière fois.' : 'Première fois.' };
  const enSecondes = e.u === 's' || e.secondes, unite = enSecondes ? 's' : 'r';
  const vide = { kg: null, r: null, s: null };
  if (!passe || !passe.series.length) return { ...vide, kg: e.m === 'kg' ? e.k : null, [unite]: r0, raison: 'Première fois : commence léger.' };
  const reps = passe.series.map(x => x[unite] ?? 0), cible = Math.max(r0, passe.cible ?? r0), toutes = reps.length >= 2 && reps.every(x => x >= cible);
  const attente = joursEntre(passe.jour, aujourdhui) > 10, arret = attente && joursEntre(muscleVu && muscleVu > passe.jour ? muscleVu : passe.jour, aujourdhui) > 10;
  if (e.m === 'kg') {
    const kg = Math.min(...passe.series.map(x => x.kg ?? e.k)), moins = arrondi(Math.max(e.p, kg - e.p));
    if (arret) return { ...vide, kg: moins, r: r0, raison: 'Plus de 10 jours sans travailler ce muscle : une plaque de moins pour reprendre.' };
    if (passe.sorti) return { ...vide, kg: moins, r: r0, court: true, raison: 'Ton épaule est sortie la dernière fois : une plaque de moins, et un mouvement plus court.' };
    if (attente && prudent && e.haut) return { ...vide, kg, r: cible, raison: 'Pas fait depuis plus de 10 jours : même charge. Monte si tu te sens prêt.' };
    if (toutes && passe.avis !== 'dur') {
      if (e.rmax && cible < e.rmax) return { ...vide, kg, r: Math.min(e.rmax, cible + 2), raison: `Toutes tes séries sont passées : vise ${Math.min(e.rmax, cible + 2)} répétitions avant d'ajouter une plaque.` };
      return { ...vide, kg: arrondi(kg + e.p), r: r0, raison: 'Toutes tes séries sont passées : une plaque de plus.' };
    }
    return { ...vide, kg, r: cible, raison: passe.avis === 'dur' ? 'C\'était dur : même charge.' : 'Même charge, jusqu\'à réussir toutes les répétitions.' };
  }
  // Sans poids : on ajoute des répétitions ou des secondes, jusqu'à un plafond raisonnable.
  const plafond = Math.max(r0, enSecondes ? 60 : 20), pas = enSecondes ? 5 : 2;
  if (arret || passe.sorti) return { ...vide, [unite]: r0, court: !!passe.sorti, raison: passe.sorti ? 'Ton épaule est sortie la dernière fois : reprends au départ, avec un mouvement plus court.' : 'Plus de 10 jours sans travailler ce muscle : on reprend au départ.' };
  if (toutes && passe.avis !== 'dur' && cible < plafond) return { ...vide, [unite]: Math.min(plafond, cible + pas), raison: 'Toutes tes séries sont passées : un peu plus long cette fois.' };
  return { ...vide, [unite]: cible, raison: toutes && cible >= plafond ? 'Tu es au maximum utile : passe à une version plus difficile.' : 'Même objectif que la dernière fois.' };
}

// Série légère avant la vraie charge : environ la moitié, arrondie à la plaque du dessous. Rien si une plaque pèse déjà trop.
export function serieLegere(kg, e) { const n = Math.floor((kg ?? 0) / 2 / e.p + 1e-9); return n >= 1 ? arrondi(n * e.p) : null; }

// Après 8 séances au même niveau, si la plupart sont faciles ou bien, on propose le niveau suivant. Jamais d'office.
export function niveauSuivant(seances, { niveau, niveauLe }) {
  if (niveau >= NIVEAUX.length - 1) return null;
  const s = seances.filter(x => x.niveau === niveau && (!niveauLe || x.jour >= niveauLe) && x.avis.length);
  if (s.length < 8) return null;
  const douces = s.slice(-8).filter(x => x.avis.filter(a => a !== 'dur').length > x.avis.length / 2).length;
  return douces > 4 ? niveau + 1 : null;
}
