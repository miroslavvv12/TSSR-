// Règles sur les codes, et délai d'attente après des codes faux. Aucun effacement automatique, jamais.
export const LONGUEUR_CODE = 6;
export const LONGUEUR_MIN_LONG = 8;
export const LONGUEUR_MIN_SAUVEGARDE = 12;

// Renvoie la raison du refus, ou '' si le code convient.
export function refusCode(code, type) {
  if (type === 'long') {
    if (code.length < LONGUEUR_MIN_LONG) return `Il faut au moins ${LONGUEUR_MIN_LONG} caractères.`;
    return new Set(code).size < 5 ? 'Ce code répète trop les mêmes caractères.' : '';
  }
  if (!/^\d{6}$/.test(code)) return 'Il faut 6 chiffres.';
  const ecarts = [...code].slice(1).map((c, i) => (+c - +code[i] + 10) % 10);
  if (new Set(ecarts).size === 1) return 'Ce code est trop facile à deviner : choisis des chiffres qui ne se suivent pas.';
  if (new Set(code).size < 3 || /^(\d{2})\1\1$|^(\d{3})\2$/.test(code)) return 'Ce code est trop facile à deviner : il se répète.';
  return '';
}

const SECONDES = [30, 60, 300, 900, 3600];   // après 5, 6, 7, 8, puis 9 essais faux et plus
export const attente = n => n < 5 ? 0 : SECONDES[Math.min(n - 5, SECONDES.length - 1)];

// essais : { n, depuis } (depuis : heure du dernier code faux). Renvoie les secondes à attendre.
export function resteAAttendre({ n, depuis }, maintenant) {
  const duree = attente(n);
  // Une horloge reculée ne raccourcit pas l'attente.
  const passe = maintenant < depuis ? 0 : (maintenant - depuis) / 1000;
  return Math.max(0, Math.ceil(duree - passe));
}
