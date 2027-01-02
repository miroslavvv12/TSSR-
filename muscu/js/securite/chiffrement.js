// Chiffrement des données, avec les outils du navigateur (Web Crypto) : AES-GCM 256 bits, PBKDF2, HKDF, HMAC.
import { utf8, hasard, colle } from './octets.js';

export const TOURS_MIN = 600000;      // minimum demandé, et minimum conseillé par l'OWASP pour PBKDF2-SHA-256
export const TOURS_MAX = 10000000;    // au-delà, un fichier piégé bloquerait le téléphone
const s = () => crypto.subtle;
const AES = { name: 'AES-GCM', length: 256 };

// « contexte » lie le texte chiffré à sa place : un morceau déplacé ou échangé est refusé.
export async function chiffre(cle, octets, contexte) {
  const iv = hasard(12);
  const d = await s().encrypt({ name: 'AES-GCM', iv, additionalData: utf8(contexte) }, cle, octets);
  return { iv, d: new Uint8Array(d) };
}

export async function dechiffre(cle, { iv, d }, contexte) {
  return new Uint8Array(await s().decrypt({ name: 'AES-GCM', iv, additionalData: utf8(contexte) }, cle, d));
}

async function depuisSecret(secret, sel, tours) {
  if (!(tours >= TOURS_MIN && tours <= TOURS_MAX)) throw new Error('nombre de tours refusé');
  const base = await s().importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
  return s().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: tours }, base, AES, false, ['encrypt', 'decrypt']);
}

export const depuisMotDePasse = (mdp, sel, tours) => depuisSecret(utf8(mdp.normalize('NFKC')), sel, tours);

// Clé d'appareil : elle reste dans le navigateur, qui refuse de la donner. Une copie de la base
// emportée ailleurs ne suffit donc pas pour essayer tous les codes.
export const nouvelleCleAppareil = () => s().generateKey({ name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']);
export const empreinteAppareil = async (appareil, texteLibre) => new Uint8Array(await s().sign('HMAC', appareil, utf8(texteLibre)));

export async function depuisCode(code, appareil, sel, tours) {
  const c = code.normalize('NFKC');
  return depuisSecret(colle(await empreinteAppareil(appareil, 'code|' + c), utf8(c)), sel, tours);
}

// Pour un secret déjà long et tiré au hasard (clé de secours, Face ID) : pas besoin de le ralentir.
export async function depuisSecretFort(octets, sel, usage) {
  const base = await s().importKey('raw', octets, 'HKDF', false, ['deriveKey']);
  return s().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: sel, info: utf8('muscu|' + usage) }, base, AES, false, ['encrypt', 'decrypt']);
}

// La clé maîtresse ne chiffre rien elle-même : elle donne une clé pour le contenu, une autre pour les noms.
export async function clesDuMaitre(maitre) {
  const base = await s().importKey('raw', maitre, 'HKDF', false, ['deriveKey']);
  const p = info => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: utf8(info) });
  return {
    contenu: await s().deriveKey(p('muscu|contenu'), base, AES, false, ['encrypt', 'decrypt']),
    noms: await s().deriveKey(p('muscu|noms'), base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']),
  };
}

// Autant de tours que le téléphone peut en faire en 0,7 seconde environ, jamais moins de 600 000.
export async function calibre(cible = 700) {
  const t0 = performance.now();
  await depuisSecret(hasard(16), hasard(16), TOURS_MIN);
  const duree = Math.max(performance.now() - t0, 1);
  const tours = Math.round(TOURS_MIN * cible / duree / 50000) * 50000;
  return Math.min(4000000, Math.max(TOURS_MIN, tours));
}
