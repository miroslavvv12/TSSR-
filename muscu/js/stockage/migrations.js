// Passage des données d'une version à la suivante. Une copie est faite avant, et rien n'est écrit si une étape échoue.
// MIGRATIONS[n] transforme des documents au format n-1 en documents au format n.
import { SCHEMA, verifieTout } from './schema.js';

export const MIGRATIONS = {
  // 2 : réglage « Échauffement », activé au départ.
  2: d => d.reglages ? { ...d, reglages: { ...d.reglages, echauffement: true } } : d,
};
// RETOURS[n] ramène des documents du format n au format n-1, pour revenir à la version précédente de l'appli.
export const RETOURS = {
  2: d => { if (!d.reglages) return d; const { echauffement, ...reglages } = d.reglages; return { ...d, reglages }; },
};
// Format lu par une version de l'appli. À compléter quand SCHEMA augmente.
export const formatDe = version => { const [a, b] = version.split('.').map(Number); return a > 1 || b >= 1 ? 2 : 1; };
export class TropRecent extends Error {}

export function transforme(docs, { schema = SCHEMA, migrations = MIGRATIONS, controle = verifieTout } = {}) {
  const de = docs.schema?.v;
  if (!Number.isInteger(de)) throw new Error('format des données inconnu');
  if (de > schema) throw new TropRecent();
  let d = structuredClone(docs);
  for (let n = de + 1; n <= schema; n++) { d = migrations[n](d); d.schema = { v: n }; }
  return controle(d);
}

export function ramene(docs, format) {
  let d = structuredClone(docs);
  for (let n = d.schema.v; n > format; n--) { d = RETOURS[n](d); d.schema = { v: n - 1 }; }
  // Le chemin inverse doit marcher : sinon, rien n'est écrit.
  transforme(d);
  return d;
}

// Avant de rendre la main à une version plus ancienne. Renvoie vrai si les données ont été changées.
export async function prepareRetour(documents, version) {
  const avant = documents.tout(), format = formatDe(version);
  if (avant.schema.v <= format) return false;
  const apres = ramene(avant, format);
  await documents.copie('Avant le retour à la version ' + version);
  await documents.ecrisPlusieurs(apres, { remplace: true, controle: false });
  return true;
}

export async function migre(documents, options = {}) {
  const { encours, ...avant } = documents.tout(), schema = options.schema ?? SCHEMA;
  if (avant.schema?.v === schema) return false;
  const apres = transforme(avant, options);
  await documents.copie('Avant la mise à jour des données');
  await documents.ecrisPlusieurs(apres, { remplace: true, controle: false });
  if (encours) await documents.ecris('encours', encours);
  return true;
}
