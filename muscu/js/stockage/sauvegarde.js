// Sauvegarde complète en un fichier, chiffrée avec un mot de passe choisi pour elle.
import { chiffre, dechiffre, depuisMotDePasse, calibre, TOURS_MIN, TOURS_MAX } from '../securite/chiffrement.js';
import { utf8, texte, hasard, enBase64, deBase64, enBase32, parGroupes } from '../securite/octets.js';
import { transforme, TropRecent } from './migrations.js';

const FORMAT = 'muscu-sauvegarde', V = 1;
export const TAILLE_MAX = 60 * 1024 * 1024;
export class FichierIllisible extends Error {}
export class MauvaisMotDePasse extends Error {}
export { TropRecent };

// L'en-tête entre dans le calcul : le modifier rend le fichier illisible.
const contexte = (sel, tours) => [FORMAT, V, sel, tours].join('|');
export const motDePassePropose = () => parGroupes(enBase32(hasard(13)).slice(0, 20));

export async function exporte({ encours, ...docs }, motDePasse) {
  const sel = hasard(16), tours = await calibre(1200), s64 = enBase64(sel);
  const { iv, d } = await chiffre(await depuisMotDePasse(motDePasse, sel, tours),
    utf8(JSON.stringify({ date: new Date().toISOString(), docs })), contexte(s64, tours));
  return JSON.stringify({ format: FORMAT, v: V, sel: s64, tours, iv: enBase64(iv), donnees: enBase64(d) });
}

// Ne touche à rien : rend un contenu vérifié, que l'écran montre avant de remplacer quoi que ce soit.
export async function importe(fichier, motDePasse) {
  let f, sel, iv, d;
  try {
    if (fichier.length > TAILLE_MAX) throw new Error('trop gros');
    f = JSON.parse(fichier);
    if (f.format !== FORMAT || f.v !== V || !Number.isInteger(f.tours) || f.tours < TOURS_MIN || f.tours > TOURS_MAX) throw new Error('en-tête');
    sel = deBase64(f.sel); iv = deBase64(f.iv); d = deBase64(f.donnees);
    if (sel.length !== 16 || iv.length !== 12) throw new Error('en-tête');
  } catch { throw new FichierIllisible(); }
  let clair;
  try { clair = texte(await dechiffre(await depuisMotDePasse(motDePasse, sel, f.tours), { iv, d }, contexte(f.sel, f.tours))); }
  catch { throw new MauvaisMotDePasse(); }
  let contenu;
  try { contenu = JSON.parse(clair); } catch { throw new FichierIllisible(); }
  const date = new Date(contenu.date);
  if (isNaN(date)) throw new FichierIllisible();
  try { return { date: date.toISOString(), docs: transforme(contenu.docs) }; }
  catch (e) { throw e instanceof TropRecent ? e : new FichierIllisible(); }
}
