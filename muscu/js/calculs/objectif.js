// Séries, répétitions et repos selon l'objectif et le niveau. Sources : js/donnees/SOURCES.md, « Objectifs d'entraînement ».
import { NIVEAUX } from '../donnees/donnees.js';

export const BUTS = {
  forme: ['Être en forme', 'Des charges modérées, 12 à 15 répétitions au début'],
  muscle: ['Prendre du muscle', '10 à 12 répétitions, et plus de séries en progressant'],
  force: ['Gagner en force', 'Des charges lourdes, 5 à 8 répétitions sur les grands mouvements, de longs repos'],
};
// Par niveau : séries, répétitions, repos en secondes.
const DOSAGES = {
  muscle: [[2, 12, 90], [3, 12, 90], [3, 10, 120], [4, 10, 120]],
  force: [[3, 8, 120], [3, 6, 180], [4, 5, 180], [5, 5, 180]],
};
const A_COTE = [[2, 12, 90], [3, 10, 90], [3, 10, 90], [3, 8, 120]];

// Répétitions du catalogue gardées : petits muscles de l'épaule, exercices sans charge, épaule fragile, gestes comptés en pas.
const garde = (e, ctx) => e.rmax || e.m !== 'kg' || e.r >= 20 || (ctx.fragile && e.haut);
export function dosage(e, ctx) {
  const n = NIVEAUX[ctx.niveau], r = e.r ?? n.max;
  if (!ctx.but || ctx.but === 'forme') return { series: n.series, r, repos: n.repos };
  const [series, reps, repos] = (ctx.but === 'force' && !e.grand ? A_COTE : DOSAGES[ctx.but])[ctx.niveau];
  return { series, r: garde(e, ctx) ? r : e.tech === 3 ? Math.min(reps, e.r ?? reps) : reps, repos };
}
