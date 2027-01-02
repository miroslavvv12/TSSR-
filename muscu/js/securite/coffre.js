// Le coffre : une clé maîtresse tirée au hasard protège les données. Elle n'est jamais enregistrée en clair.
// Trois façons de l'ouvrir, chacune avec sa propre enveloppe : le code, la clé de secours, Face ID (si l'iPhone le permet).
import * as C from './chiffrement.js';
import { hasard, efface, enBase32, deBase32, parGroupes, enBase64 } from './octets.js';
import { resteAAttendre } from './codes.js';
import { lit, ecrit } from '../stockage/base.js';

const pose = (...paires) => ecrit(['entete'], m => { for (const [cle, v] of paires) v === null ? m.delete(cle) : m.put(v, cle); });
const ENV = nom => 'muscu|enveloppe|' + nom;

export class CodeFaux extends Error {}
export class Attendre extends Error { constructor(secondes) { super('attente'); this.secondes = secondes; } }
export class AppareilPerdu extends Error {}

export const existe = async () => !!(await lit('entete', 'code'));
export const typeDeCode = async () => (await lit('entete', 'code'))?.type;
export const faceIdActif = async () => !!(await lit('entete', 'faceid'));

async function enveloppeCode(maitre, code, type) {
  const appareil = await C.nouvelleCleAppareil(), sel = hasard(16), tours = await C.calibre();
  const env = await C.chiffre(await C.depuisCode(code, appareil, sel, tours), maitre, ENV('code'));
  return { v: 1, type, sel, tours, env, appareil, temoin: await C.empreinteAppareil(appareil, 'temoin') };
}

async function enveloppeSecours(maitre) {
  const brut = hasard(20), sel = hasard(16);
  const env = await C.chiffre(await C.depuisSecretFort(brut, sel, 'secours'), maitre, ENV('secours'));
  const lisible = parGroupes(enBase32(brut));
  efface(brut);
  return { lisible, entree: { v: 1, sel, env } };
}

// Prépare un coffre neuf. Rien n'est enregistré avant valide() : la clé de secours doit d'abord être rangée.
export async function prepare(code, type) {
  const maitre = hasard(32);
  const entree = await enveloppeCode(maitre, code, type), secours = await enveloppeSecours(maitre);
  const cles = await C.clesDuMaitre(maitre);
  efface(maitre);
  return {
    cleSecours: secours.lisible,
    async valide() { await pose(['code', entree], ['secours', secours.entree], ['essais', { n: 0, depuis: 0 }]); return cles; },
  };
}

export async function attenteRestante() {
  return resteAAttendre((await lit('entete', 'essais')) || { n: 0, depuis: 0 }, Date.now());
}

async function maitreParCode(code) {
  const entree = await lit('entete', 'code'), essais = (await lit('entete', 'essais')) || { n: 0, depuis: 0 };
  const reste = resteAAttendre(essais, Date.now());
  if (reste) throw new Attendre(reste);
  let temoin = null;
  try { temoin = await C.empreinteAppareil(entree.appareil, 'temoin'); } catch { /* clé d'appareil illisible */ }
  if (!temoin || enBase64(temoin) !== enBase64(entree.temoin)) throw new AppareilPerdu();
  // L'essai est compté avant d'être vérifié : fermer l'appli au bon moment n'en offre pas un gratuit.
  await pose(['essais', { n: essais.n + 1, depuis: Date.now() }]);
  let maitre;
  try { maitre = await C.dechiffre(await C.depuisCode(code, entree.appareil, entree.sel, entree.tours), entree.env, ENV('code')); }
  catch { throw new CodeFaux(); }
  await pose(['essais', { n: 0, depuis: 0 }]);
  return maitre;
}

async function avecMaitre(maitre, f) { try { return await f(maitre); } finally { efface(maitre); } }

export const ouvreParCode = async code => avecMaitre(await maitreParCode(code), C.clesDuMaitre);
export const verifieCode = async code => avecMaitre(await maitreParCode(code), () => true);

// La clé de secours rend l'accès, puis impose un nouveau code.
export async function ouvreParSecours(saisie) {
  const brut = deBase32(saisie), entree = await lit('entete', 'secours');
  if (!brut || brut.length !== 20) throw new CodeFaux();
  let maitre;
  try { maitre = await C.dechiffre(await C.depuisSecretFort(brut, entree.sel, 'secours'), entree.env, ENV('secours')); }
  catch { throw new CodeFaux(); } finally { efface(brut); }
  let servi = false;
  return {
    async poseCode(code, type) {
      if (servi) throw new Error('clé déjà utilisée');   // la clé a été effacée de la mémoire : on repart de la clé de secours
      servi = true;
      return avecMaitre(maitre, async m => {
        // Face ID est retiré : quelqu'un d'autre a pu l'ajouter, et il se remet en deux gestes.
        await pose(['code', await enveloppeCode(m, code, type)], ['essais', { n: 0, depuis: 0 }], ['faceid', null]);
        return C.clesDuMaitre(m);
      });
    },
  };
}

export async function changeCode(ancien, nouveau, type) {
  await avecMaitre(await maitreParCode(ancien), async m => pose(['code', await enveloppeCode(m, nouveau, type)]));
}

// Une nouvelle clé de secours annule l'ancienne, mais seulement quand elle est rangée.
export async function prepareSecours(code) {
  const s = await avecMaitre(await maitreParCode(code), enveloppeSecours);
  return { cleSecours: s.lisible, valide: () => pose(['secours', s.entree]) };
}

export async function ajouteFaceId(code, { idCle, selPrf, secret }) {
  await avecMaitre(await maitreParCode(code), async m => {
    const sel = hasard(16), env = await C.chiffre(await C.depuisSecretFort(secret, sel, 'faceid'), m, ENV('faceid'));
    await pose(['faceid', { v: 1, idCle, selPrf, sel, env }]);
  });
}
export const entreeFaceId = () => lit('entete', 'faceid');
export const retireFaceId = () => pose(['faceid', null]);

export async function ouvreParFaceId(secret) {
  const e = await entreeFaceId();
  const maitre = await C.dechiffre(await C.depuisSecretFort(secret, e.sel, 'faceid'), e.env, ENV('faceid'));
  await pose(['essais', { n: 0, depuis: 0 }]);
  return avecMaitre(maitre, C.clesDuMaitre);
}
