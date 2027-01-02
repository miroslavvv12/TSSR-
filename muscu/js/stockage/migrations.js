// Passage des données d'une version à la suivante. Une copie est faite avant, et rien n'est écrit si une étape échoue.
// MIGRATIONS[n] transforme des documents au format n-1 en documents au format n.
import { SCHEMA, verifieTout } from './schema.js';

export const MIGRATIONS = {};
export class TropRecent extends Error {}

export function transforme(docs, { schema = SCHEMA, migrations = MIGRATIONS, controle = verifieTout } = {}) {
  const de = docs.schema?.v;
  if (!Number.isInteger(de)) throw new Error('format des données inconnu');
  if (de > schema) throw new TropRecent();
  let d = structuredClone(docs);
  for (let n = de + 1; n <= schema; n++) { d = migrations[n](d); d.schema = { v: n }; }
  return controle(d);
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
