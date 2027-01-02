// Passage des données d'une version à la suivante. Une copie est faite avant, et rien n'est écrit si une étape échoue.
// MIGRATIONS[n] transforme des documents au format n-1 en documents au format n.
import { SCHEMA, verifieTout } from './schema.js';
import { CATALOGUE, LISTE_ALIMENTS, NEUFS_5, NEUFS_7 } from '../donnees/corrections.js';

// Exercices et aliments arrivés avec le format 5. Une version plus ancienne ne les connaît pas : au retour, ceux qui ont servi
// deviennent des créations de l'utilisateur, avec le même nom ; à la mise à jour suivante, ils redeviennent ceux de l'appli.
const sansNeufs = ({ exos = [], aliments = [] }) => d => ({ ...d, ...(d.exosPerso ? { exosPerso: Object.fromEntries(Object.entries(d.exosPerso).filter(([id]) => !exos.includes(id))) } : {}), ...(d.alimentsPerso ? { alimentsPerso: d.alimentsPerso.filter(a => !aliments.includes(a.id)) } : {}) });
// Exercices de la liste qui ont servi, transformés en exercices créés par l'utilisateur.
const servis = d => new Set(JSON.stringify(d).match(/"[a-z0-9_]{3,40}(?=[":])/g)?.map(x => x.slice(1)));
const enPerso = (r, l) => { const s = servis(r), exos = l.filter(id => s.has(id)); return exos.length ? { ...r, exosPerso: { ...r.exosPerso, ...Object.fromEntries(exos.map(id => { const e = CATALOGUE[id]; return [id, { n: e.n, g: e.g, m: e.m, k: e.k || 0, p: e.p || 1, r: e.r || 12, t: e.t, salle: !!e.salle, risque: !!e.risque, secondes: false }]; })) } } : r; };

export const MIGRATIONS = {
  // 2 : réglage « Échauffement », activé au départ.
  2: d => d.reglages ? { ...d, reglages: { ...d.reglages, echauffement: true } } : d,
  // 3 : mots expliqués par l'utilisateur dans les repas ; c'est lui qui décide des exercices qui chargent l'épaule.
  3: d => ({ ...d, ...(d.choixAliments ? { choixAliments: { ...d.choixAliments, mots: {} } } : {}), ...(d.reglages ? { reglages: { ...d.reglages, epaules: d.profil && d.profil.epaule === 'aucune' ? 'libre' : 'choix' } } : {}) }),
  // 4 : objectif, répartition et matériel ; séances enregistrées avec leurs séries et leurs charges.
  4: d => ({ ...d, ...(d.reglages ? { reglages: { ...d.reglages, but: 'forme', repartition: 'auto', preference: 'machines', maison: [] } } : {}), ...(d.modeles ? { modeles: d.modeles.map(m => ({ ...m, details: [] })) } : {}) }),
  // 5 : ce qui est pris chaque jour ; exercices lestés, protéines et créatine dans l'appli.
  5: sansNeufs(NEUFS_5),
  // 6 : la semaine où « Le point de la semaine » a été vu.
  6: d => d,
  // 7 : course et vélo.
  7: sansNeufs(NEUFS_7),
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
  5: d => {
    const { quotidien, ...sans } = d, r = enPerso(sans, NEUFS_5.exos), servi = servis(sans), aliments = NEUFS_5.aliments.filter(id => servi.has(id));
    if (aliments.length) r.alimentsPerso = [...(r.alimentsPerso || []), ...aliments.map(id => { const [, nom, kcal, p, g, l, portion, unite] = LISTE_ALIMENTS.find(a => a[0] === id); return { id, nom, kcal, p, g, l, portion, unite, code: null }; })];
    return r;
  },
  6: d => { if (!d.etat) return d; const { pointVu, ...etat } = d.etat; return { ...d, etat }; },
  // Une sortie garde son nom et sa durée ; distance et dénivelé n'existaient pas : ils passent dans la note. Un jour prévu pour courir ou rouler devient un jour de cardio.
  7: d => {
    const { endurance, ...r } = d;
    for (const n of Object.keys(r)) if (n.startsWith('seances:')) r[n] = r[n].map(({ endurance: e, ...s }) => { const t = e && [e.km && `${e.km.toLocaleString('fr-FR')} km`, e.deniv && `${e.deniv} m de dénivelé`].filter(Boolean).join(', '); return t && !(s.note || '').startsWith(t) ? { ...s, note: [t, s.note].filter(Boolean).join('\n').slice(0, 500) } : s; });
    if (r.creneaux) r.creneaux = r.creneaux.map(({ sport, ...c }) => sport ? { ...c, muscles: ['cardio'] } : c);
    return enPerso(r, NEUFS_7.exos);
  },
};
// Format lu par une version de l'appli. À compléter quand SCHEMA augmente.
export const formatDe = version => { const [a, b] = version.split('.').map(Number); return a > 1 || b >= 6 ? 7 : b >= 5 ? 6 : b >= 4 ? 5 : b >= 3 ? 4 : b >= 2 ? 3 : b >= 1 ? 2 : 1; };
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
