// Mon calcul : dépense, cible et répartition. Formule de Mifflin-St Jeor.
export function calcule({ sexe, poids, taille, age, activite, rythme }) {
  const repos = 10 * poids + 6.25 * taille - 5 * age + (sexe === 'femme' ? -161 : 5);
  const imc = poids / (taille / 100) ** 2, depense = repos * activite;
  const voulu = imc < 20 ? 0 : Math.min(500, rythme);                     // jamais plus de 500, aucun déficit sous un IMC de 20
  const cible = Math.max(repos, depense - voulu);                          // jamais sous ce que le corps brûle au repos
  const affichee = Math.round(cible / 10) * 10, proteines = [1.4 * poids, 1.6 * poids], lipides = cible * 0.3 / 9;
  return { repos, depense, imc, deficit: depense - cible, voulu, cible, affichee, proteines, lipides, glucides: Math.max(0, (cible - (proteines[0] + proteines[1]) / 2 * 4 - lipides * 9) / 4), sansDeficit: imc < 20 && rythme > 0, plancher: repos > depense - voulu };
}
export const somme = lignes => lignes.reduce((t, x) => ({ kcal: t.kcal + x.kcal, p: t.p + x.p, g: t.g + x.g, l: t.l + x.l }), { kcal: 0, p: 0, g: 0, l: 0 });

// Moyenne glissante sur 7 jours d'une liste [{jour, valeur}] : une valeur par jour saisi.
export function moyenne7(points, joursEntre) {
  return points.map(p => { const v = points.filter(q => { const d = joursEntre(q.jour, p.jour); return d >= 0 && d < 7; }); return { jour: p.jour, valeur: v.reduce((t, q) => t + q.valeur, 0) / v.length }; });
}
