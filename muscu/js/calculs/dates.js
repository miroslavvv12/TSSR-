// Dates au format AAAA-MM-JJ, à l'heure du téléphone.
const deux = n => String(n).padStart(2, '0');
export const jourDe = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const utc = j => Date.UTC(+j.slice(0, 4), +j.slice(5, 7) - 1, +j.slice(8, 10));
export const joursEntre = (de, a) => Math.round((utc(a) - utc(de)) / 86400000);
export const enClair = j => new Date(utc(j)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// L'âge saisi avance tout seul d'un an à chaque anniversaire de la saisie.
export function ageActuel({ age, ageLe }, aujourdhui = jourDe()) {
  const ans = +aujourdhui.slice(0, 4) - +ageLe.slice(0, 4) - (aujourdhui.slice(5) < ageLe.slice(5) ? 1 : 0);
  return age + Math.max(0, ans);
}

// Rappel de sauvegarde tous les 15 jours, compté depuis la dernière ou depuis le premier lancement.
export function sauvegardeEnRetard({ sauvegardeLe, creeLe }, aujourdhui = jourDe()) {
  const jours = joursEntre(sauvegardeLe || creeLe, aujourdhui);
  return jours >= 15 ? jours : 0;
}

// « 82,4 » ou « 82.4 » : accepte la virgule. Renvoie null si ce n'est pas un nombre.
export function nombreSaisi(t) {
  const p = String(t).trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(p) ? Number(p) : null;
}
