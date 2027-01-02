// La séance en cours, enregistrée à chaque geste, en deux endroits :
//  - avec les autres données, chiffrée par le code ;
//  - dans une enveloppe à part, avec sa propre clé, pour la rouvrir sans code pendant 30 minutes même si l'iPhone a fermé l'appli.
// L'enveloppe ne contient que la séance : ni poids, ni repas, ni historique. Elle disparaît à la fin de la séance.
import { ecrit, lit } from './stockage/base.js';
import { chiffre, dechiffre } from './securite/chiffrement.js';
import { utf8, texte } from './securite/octets.js';
import { session } from './session.js';
import { DELAI_SEANCE } from './securite/politique-verrou.js';
import { CATALOGUE } from './donnees/corrections.js';

const NOM = 'encours', CONTEXTE = 'seance-en-cours';
// s : la séance ; perso : exercices créés par l'utilisateur ; reglages : son, niveau, thème ; machines : réglages des machines.
export const vive = { s: null, perso: {}, machines: {}, reglages: {}, sorties: [] };
let cle = null, file = Promise.resolve(), battement = null;

export const exoVif = id => { const e = CATALOGUE[id] || vive.perso[id], m = vive.machines[id]; return m && e ? { ...e, k: m.k ?? e.k, p: m.p ?? e.p, ...(e.barre ? { barre: m.barre ?? e.barre } : {}), note: m.note } : e; };
// Sans le code, seule la séance est ouverte.
export const limitee = () => !session.docs;

const range = async contenu => {
  cle ||= await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const e = await chiffre(cle, utf8(JSON.stringify(contenu)), CONTEXTE);
  await ecrit(['entete'], m => { m.put({ cle, ...e, vu: Date.now() }, NOM); });
};
export function garde() {
  if (!vive.s) return Promise.resolve();
  session.seance = true; bat();
  const contenu = structuredClone({ ...vive, le: Date.now() });
  file = file.catch(() => {}).then(async () => { await range(contenu); if (session.docs) await session.docs.ecris(NOM, contenu); });
  return file;
}
// L'heure du dernier passage à l'écran avance chaque minute : les 30 minutes partent du moment où l'appli est quittée.
const note = async () => { if (!vive.s) return; const e = await lit('entete', NOM); if (e) await ecrit(['entete'], m => { m.put({ ...e, vu: Date.now() }, NOM); }); };
function bat() { battement ||= setInterval(() => { if (document.visibilityState === 'visible') file = file.catch(() => {}).then(note); }, 60000); }
document.addEventListener('visibilitychange', () => { if (vive.s) file = file.catch(() => {}).then(note); });

const reprend = c => { Object.assign(vive, { s: c.s, perso: c.perso, machines: c.machines, reglages: c.reglages, sorties: c.sorties || [] }); session.seance = true; bat(); };
async function enveloppe() {
  const e = await lit('entete', NOM).catch(() => null); if (!e) return null;
  try { return { vu: e.vu, cle: e.cle, contenu: JSON.parse(texte(await dechiffre(e.cle, e, CONTEXTE))) }; } catch { return null; }
}
// Au lancement, sans code : rend vrai si la séance peut se rouvrir directement.
export async function rouvre() {
  const e = await enveloppe(), t = Date.now(); if (!e || t < e.vu || t - e.vu >= DELAI_SEANCE * 60000) return false;
  cle = e.cle; reprend(e.contenu); return true;
}
// Une fois le code donné : on garde la version la plus récente des deux.
export async function rassemble() {
  const e = await enveloppe(), d = session.docs.lis(NOM), c = [e?.contenu, d].filter(Boolean).sort((a, b) => b.le - a.le)[0];
  if (e) cle = e.cle; if (!c) return false;
  reprend(c); await verseSorties(); await garde(); return true;
}
// Les sorties d'épaule notées pendant la séance rejoignent le compteur dès que les données sont ouvertes.
export async function verseSorties() {
  if (!session.docs || !vive.sorties.length) return;
  const l = vive.sorties; await session.docs.change('sorties', s => [...s.filter(x => !l.some(y => y.id === x.id)), ...l]);
}
export async function oublie() {
  await file.catch(() => {}); clearInterval(battement); battement = null; cle = null; session.seance = false;
  Object.assign(vive, { s: null, perso: {}, machines: {}, reglages: {}, sorties: [] });
  await ecrit(['entete'], m => { m.delete(NOM); }); if (session.docs) await session.docs.ecris(NOM, null);
}
