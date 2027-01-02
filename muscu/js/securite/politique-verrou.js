// Quand redemander le code après avoir quitté l'appli.
export const DELAIS = [0, 1, 5, 15];
export const DELAI_DEFAUT = 5;
export const DELAI_SEANCE = 30;

// Une horloge reculée verrouille : dans le doute, on redemande le code.
export function doitVerrouiller({ quitteA, maintenant, delai = DELAI_DEFAUT, seance = false }) {
  if (quitteA === null) return false;
  const minutes = seance ? Math.max(DELAI_SEANCE, delai) : delai;
  return maintenant < quitteA || maintenant - quitteA >= minutes * 60000;
}
