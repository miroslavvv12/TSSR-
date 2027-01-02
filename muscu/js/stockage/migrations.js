// Passage des données d'une version à la suivante. Une copie est faite avant, et rien n'est écrit si une étape échoue.
// MIGRATIONS[n] transforme des documents au format n-1 en documents au format n.
import { SCHEMA, verifieTout } from './schema.js';

export const MIGRATIONS = {
  // 2 : réglage « Échauffement », activé au départ.
  2: d => d.reglages ? { ...d, reglages: { ...d.reglages, echauffement: true } } : d,
  // 3 : mots expliqués par l'utilisateur dans les repas ; c'est lui qui décide des exercices qui chargent l'épaule.
  3: d => ({ ...d, ...(d.choixAliments ? { choixAliments: { ...d.choixAliments, mots: {} } } : {}), ...(d.reglages ? { reglages: { ...d.reglages, epaules: d.profil && d.profil.epaule === 'aucune' ? 'libre' : 'choix' } } : {}) }),
  // 4 : objectif, répartition et matériel ; séances enregistrées avec leurs séries et leurs charges.
  4: d => ({ ...d, ...(d.reglages ? { reglages: { ...d.reglages, but: 'forme', repartition: 'auto', preference: 'machines', maison: [] } } : {}), ...(d.modeles ? { modeles: d.modeles.map(m => ({ ...m, details: [] })) } : {}) }),
};
// RETOURS[n] ramène des documents du format n au format n-1, pour revenir à la version précédente de l'appli.
export const RETOURS = {
  2: d => { if (!d.reglages) return d; const { echauffement, ...reglages } = d.reglages; return { ...d, reglages }; },
  3: d => {
    const r = { ...d };
    if (d.choixAliments) { const { mots, ...choixAliments } = d.choixAliments; r.choixAliments = choixAliments; }
    if (d.reglages) { const { epaules, ...reglages } = d.reglages; r.reglages = reglages; }
    return r;
  },
  4: d => {
    const r = { ...d }, sans = (o, ...cles) => Object.fromEntries(Object.entries(o).filter(([k]) => !cles.includes(k)));
    if (d.reglages) r.reglages = sans(d.reglages, 'but', 'repartition', 'preference', 'maison');
    if (d.modeles) r.modeles = d.modeles.map(m => sans(m, 'details'));
    if (d.etat) r.etat = { ...sans(d.etat, 'nouveautes'), ...(d.etat.depart === 'entrainement' ? { depart: 'objectif' } : {}) };
    if (d.choixExos) r.choixExos = { ...d.choixExos, machines: Object.fromEntries(Object.entries(d.choixExos.machines).map(([k, m]) => [k, sans(m, 'barre')])) };
    // Prendre du poids n'existait pas : l'ancienne version reste à l'équilibre.
    if (d.profil?.rythme < 0) r.profil = { ...d.profil, rythme: 0 };
    for (const n of Object.keys(d)) if (n.startsWith('seances:')) r[n] = d[n].map(s => sans(s, 'but', 'note'));
    return r;
  },
};
// Format lu par une version de l'appli. À compléter quand SCHEMA augmente.
export const formatDe = version => { const [a, b] = version.split('.').map(Number); return a > 1 || b >= 3 ? 4 : b >= 2 ? 3 : b >= 1 ? 2 : 1; };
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
