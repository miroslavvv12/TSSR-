// Charge et répétitions conseillées, d'après la dernière fois. Chaque conseil donne sa raison.
import { NIVEAUX } from '../donnees/donnees.js';
import { joursEntre } from './dates.js';
import { chargePour } from './force.js';

const arrondi = x => Math.round(x * 100) / 100;
export const maxReps = (e, niveau) => e.r ?? NIVEAUX[niveau].max;

// passe : dernière fois { jour, niveau, series:[{kg, r, s}], avis, sorti }, ou undefined.
// muscleVu : dernier jour où le muscle principal a travaillé, avec n'importe quel exercice. Un muscle entraîné ne reprend pas de zéro
// parce qu'un exercice a attendu son tour plus de 10 jours. prudent : épaule fragile, on ne monte pas après une longue attente.
// reps : répétitions voulues par l'objectif (objectif.js) ; change : l'objectif ou le niveau n'est plus celui de la dernière fois ;
// echecs : séances de suite, à la même charge, sans finir les répétitions. corps : poids du corps, pour un exercice lesté.
// plafond : répétitions au-delà desquelles un exercice sans charge n'apporte plus rien. Le conseil le dit alors (auMax).
const BAS = ['cuisses', 'ischios', 'fessiers', 'mollets'];
export function conseille(e, passe, { niveau, aujourdhui, muscleVu = null, prudent = false, reps: voulu = null, change = false, echecs = 0, corps = 0, plafond: haut = 20 }) {
  const r0 = voulu ?? maxReps(e, niveau);
  if (e.m === 'iso' || e.m === 'temps') return { kg: null, r: null, s: null, raison: passe ? 'Comme la dernière fois.' : 'Première fois.' };
  const enSecondes = e.u === 's' || e.secondes, unite = enSecondes ? 's' : 'r';
  const vide = { kg: null, r: null, s: null };
  if (!passe || !passe.series.length) return { ...vide, kg: e.m === 'kg' ? e.k : null, [unite]: r0, raison: niveau >= 2 && e.m === 'kg' ? 'Première fois ici : mets ta charge habituelle, en gardant 2 répétitions en réserve.' : 'Première fois : commence léger.' };
  // Un nombre de répétitions choisi par l'utilisateur est gardé tant que son objectif ne change pas.
  const fixe = e.m === 'kg' && !e.rmax && !enSecondes, base = fixe && !change ? passe.cible ?? r0 : r0;
  const reps = passe.series.map(x => x[unite] ?? 0), cible = fixe ? base : Math.max(r0, passe.cible ?? r0), toutes = reps.length >= 2 && reps.every(x => x >= cible);
  const attente = joursEntre(passe.jour, aujourdhui) > 10, arret = attente && joursEntre(muscleVu && muscleVu > passe.jour ? muscleVu : passe.jour, aujourdhui) > 10;
  if (e.m === 'kg') {
    const kg = Math.min(...passe.series.map(x => x.kg ?? e.k)), moins = arrondi(Math.max(e.p, kg - e.p));
    if (arret) return { ...vide, kg: moins, r: r0, raison: 'Plus de 10 jours sans travailler ce muscle : une plaque de moins pour reprendre.' };
    if (passe.sorti) return { ...vide, kg: moins, r: r0, court: true, raison: 'Ton épaule est sortie la dernière fois : une plaque de moins, et un mouvement plus court.' };
    if (attente && prudent && e.haut) return { ...vide, kg, r: cible, raison: 'Pas fait depuis plus de 10 jours : même charge. Monte si tu te sens prêt.' };
    if (change && fixe && passe.cible && passe.cible !== r0) {
      if (prudent && e.haut) return { ...vide, kg, r: r0, raison: `Tu passes à ${r0} répétitions : même charge pour commencer. Change-la si tu veux.` };
      const faites = Math.min(...reps.filter(x => x > 0), passe.cible);
      // Moins de répétitions que la dernière fois : jamais moins lourd.
      return { ...vide, kg: Math.max(r0 <= faites ? kg : 0, chargePour(kg, faites, r0, e.p, corps)), r: r0, raison: `Tu passes à ${r0} répétitions : charge recalculée, un peu en dessous par prudence.` };
    }
    if (echecs >= 3) return { ...vide, kg: arrondi(Math.max(e.p, Math.min(kg - e.p, Math.floor(kg * .9 / e.p + 1e-9) * e.p))), r: cible, raison: 'Trois fois de suite sans finir tes séries : 10 % de moins, puis tu remontes.' };
    if (toutes && passe.avis !== 'dur') {
      if (e.rmax && cible < e.rmax) return { ...vide, kg, r: Math.min(e.rmax, cible + 2), raison: `Toutes tes séries sont passées : vise ${Math.min(e.rmax, cible + 2)} répétitions avant d'ajouter une plaque.` };
      // « Facile » : jusqu'à 10 % de plus pour le bas du corps, 5 % pour le haut, et toujours au moins une plaque.
      const saut = passe.avis === 'facile' && !(prudent && e.haut) ? Math.max(1, Math.floor(kg * (BAS.includes(e.g[0]) ? .1 : .05) / e.p + 1e-9)) : 1;
      return { ...vide, kg: arrondi(kg + saut * e.p), r: base, raison: saut > 1 ? `C'était facile : ${saut} plaques de plus.` : 'Toutes tes séries sont passées : une plaque de plus.' };
    }
    return { ...vide, kg, r: cible, raison: passe.avis === 'dur' ? 'C\'était dur : même charge.' : 'Même charge, jusqu\'à réussir toutes les répétitions.' };
  }
  // Sans poids : on ajoute des répétitions ou des secondes, jusqu'à un plafond raisonnable.
  const plafond = Math.max(r0, enSecondes ? 60 : haut), pas = enSecondes ? 5 : 2;
  if (arret || passe.sorti) return { ...vide, [unite]: r0, court: !!passe.sorti, raison: passe.sorti ? 'Ton épaule est sortie la dernière fois : reprends au départ, avec un mouvement plus court.' : 'Plus de 10 jours sans travailler ce muscle : on reprend au départ.' };
  if (toutes && passe.avis !== 'dur' && cible < plafond) return { ...vide, [unite]: Math.min(plafond, cible + pas), raison: 'Toutes tes séries sont passées : un peu plus long cette fois.' };
  return { ...vide, [unite]: cible, ...(toutes && cible >= plafond ? { auMax: true } : {}), raison: toutes && cible >= plafond ? 'Tu es au maximum utile : passe à une version plus difficile.' : 'Même objectif que la dernière fois.' };
}

// Séances de suite, à la même charge, où au moins une série n'est pas allée au bout.
export function echecsDeSuite(h) {
  const kg = x => Math.min(...x.series.map(y => y.kg ?? 0)), c = h.length ? kg(h.at(-1)) : 0; let n = 0;
  for (let i = h.length - 1; i >= 0 && c > 0; i--) { const x = h[i]; if (kg(x) !== c || !x.cible || !x.series.some(y => (y.r ?? x.cible) < x.cible)) break; n++; }
  return n;
}

// Après 8 séances au même niveau, si la plupart sont faciles ou bien, on propose le niveau suivant. Jamais d'office.
export function niveauSuivant(seances, { niveau, niveauLe }) {
  if (niveau >= NIVEAUX.length - 1) return null;
  const s = seances.filter(x => x.niveau === niveau && (!niveauLe || x.jour >= niveauLe) && x.avis.length);
  if (s.length < 8) return null;
  const douces = s.slice(-8).filter(x => x.avis.filter(a => a !== 'dur').length > x.avis.length / 2).length;
  return douces > 4 ? niveau + 1 : null;
}
