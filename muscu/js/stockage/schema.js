// Forme attendue de chaque document. Ce qui vient d'un fichier importé est reconstruit champ par champ :
// un champ inconnu, un mauvais type ou un nombre impossible fait refuser le fichier.
export const SCHEMA = 7;
export class Invalide extends Error {}
const non = (ou, quoi) => { throw new Invalide(`${ou} : ${quoi}`); };

export const nombre = (min, max) => (v, ou) => typeof v === 'number' && v >= min && v <= max ? v : non(ou, 'nombre impossible');
export const entier = (min, max) => (v, ou) => Number.isInteger(v) && v >= min && v <= max ? v : non(ou, 'nombre impossible');
export const bool = (v, ou) => typeof v === 'boolean' ? v : non(ou, 'oui ou non attendu');
export const parmi = (...choix) => (v, ou) => choix.includes(v) ? v : non(ou, 'valeur inconnue');
export const peutEtre = f => (v, ou) => v === null || v === undefined ? null : f(v, ou);
export const jour = (v, ou) => {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) non(ou, 'date impossible');
  const d = new Date(v + 'T12:00:00Z');
  return !isNaN(d) && d.toISOString().startsWith(v) ? v : non(ou, 'date impossible');
};
export const liste = (f, max) => (v, ou) => Array.isArray(v) && v.length <= max ? v.map((x, i) => f(x, `${ou}[${i}]`)) : non(ou, 'liste attendue');
export const objet = champs => (v, ou) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) non(ou, 'contenu inattendu');
  for (const k of Object.keys(v)) if (!Object.hasOwn(champs, k)) non(ou, `champ inconnu « ${k.slice(0, 30)} »`);
  return Object.fromEntries(Object.entries(champs).map(([k, f]) => [k, f(Object.hasOwn(v, k) ? v[k] : undefined, `${ou}.${k}`)]));
};

const MUSCLES = ['pecs', 'dos', 'epaules', 'biceps', 'triceps', 'avantbras', 'abdos', 'fessiers', 'cuisses', 'ischios', 'mollets', 'cardio'];
export const texte = (max, min = 0) => (v, ou) => typeof v === 'string' && v.length <= max && v.trim().length >= min ? v : non(ou, 'texte refusé');
const ident = (v, ou) => typeof v === 'string' && /^[a-z0-9_]{1,40}$/.test(v) ? v : non(ou, 'identifiant refusé');
const ms = entier(0, 9e12), muscle = parmi(...MUSCLES), lieu = parmi('salle', 'maison'), heure = (v, ou) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : non(ou, 'heure refusée');
const dico = (cle, f, max) => (v, ou) => {
  if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).length > max) non(ou, 'contenu inattendu');
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [cle(k, ou), f(x, `${ou}.${k}`)]));
};
const nutri = { kcal: nombre(0, 20000), p: nombre(0, 3000), g: nombre(0, 5000), l: nombre(0, 2500) };

const but = parmi('forme', 'muscle', 'force');
const serie = objet({ kg: peutEtre(nombre(0, 600)), r: peutEtre(entier(0, 500)), s: peutEtre(nombre(0, 36000)), fin: ms });
const exoFait = objet({ id: ident, bloc: parmi('exo', 'solidite', 'cardio'), temps: ms, avis: peutEtre(parmi('facile', 'bien', 'dur')), sorti: bool, cible: peutEtre(entier(0, 36000)), series: liste(serie, 60) });
// Course ou vélo : ce qui s'ajoute à une séance. Aucune position, seulement des totaux.
const endurance = objet({ sport: parmi('course', 'velo'), genre: parmi('debut', 'facile', 'longue', 'recup', 'court', 'long', 'soutenu', 'trente', 'cotes', 'libre'), km: peutEtre(nombre(0, 2000)), deniv: peutEtre(entier(0, 30000)), fc: peutEtre(entier(30, 250)), palier: peutEtre(entier(0, 10)), complet: bool });
const seance = objet({ id: ident, debut: ms, fin: ms, pause: ms, lieu, niveau: entier(0, 3), but: peutEtre(but), note: peutEtre(texte(500)), duree: peutEtre(entier(1, 300)), muscles: liste(muscle, 12), nom: peutEtre(texte(60)), exos: liste(exoFait, 60), endurance: peutEtre(endurance) });
const ligneRepas = objet({ id: ident, a: peutEtre(ident), nom: texte(160, 1), q: peutEtre(nombre(0, 20000)), ...nutri });
const aliment = objet({ id: ident, nom: texte(160, 1), kcal: nombre(0, 900), p: nombre(0, 100), g: nombre(0, 100), l: nombre(0, 100), portion: nombre(1, 5000), unite: texte(40, 1), code: peutEtre((v, ou) => /^\d{8,14}$/.test(v) ? v : non(ou, 'code refusé')) });

export const DOCUMENTS = {
  schema: objet({ v: entier(1, 999) }),
  profil: objet({ sexe: parmi('homme', 'femme'), taille: entier(100, 250), age: entier(14, 100), ageLe: jour, epaule: parmi('aucune', 'droite', 'gauche', 'deux'), activite: parmi(1.4, 1.55, 1.7), rythme: parmi(-200, 0, 300, 500) }),
  pesees: liste(objet({ jour, kg: nombre(30, 300) }), 20000),
  tailles: liste(objet({ jour, cm: nombre(40, 250) }), 20000),
  // epaules : « choix » = l'utilisateur décide exercice par exercice, « libre » = tout est proposé, « doux » = rien qui charge l'épaule.
  // accordMedical : une information pour le résumé, qui ne bloque rien.
  reglages: objet({ verrou: parmi(0, 1, 5, 15), theme: parmi('auto', 'clair', 'sombre'), accordMedical: bool, accordLe: peutEtre(jour), epaules: parmi('libre', 'choix', 'doux'), niveau: entier(0, 3), niveauLe: peutEtre(jour), lieu, son: bool,
    repos: peutEtre(entier(15, 600)), solidite: bool, espacer: bool, prenom: texte(30), objectif: peutEtre(entier(1, 14)), frequence: peutEtre(entier(1, 14)), elastiques: bool, codeBarres: bool, echauffement: bool,
    // But, répartition de la semaine, matériel préféré à la salle, matériel à la maison.
    but, repartition: parmi('auto', 'corps', 'hautbas', 'ppl', 'quatre', 'miennes'), preference: parmi('machines', 'mixte', 'libres'), maison: liste(parmi('halteres', 'banc', 'barre', 'cage', 'traction', 'velo', 'corde'), 7) }),
  etat: objet({ creeLe: jour, sauvegardeLe: peutEtre(jour), depart: parmi('profil', 'epaule', 'entrainement', 'objectif', 'fini'), hausseVue: peutEtre(jour), rappelLe: peutEtre(jour), plusTard: peutEtre(jour), espacerLe: peutEtre(jour), nouveautes: peutEtre(texte(20)), pointVu: peutEtre(jour) }),
  // Sorties d'épaule, une ligne par sortie.
  sorties: liste(objet({ id: ident, jour, heure, exo: peutEtre(ident), seance: peutEtre(ident), rentree: peutEtre(bool) }), 60000),
  // Jours prévus. muscles : null si l'appli choisit, une liste si l'utilisateur a rempli le jour lui-même.
  creneaux: liste(objet({ id: ident, jour, heure: peutEtre(heure), duree: peutEtre(entier(5, 300)), muscles: peutEtre(liste(muscle, 12)), sport: peutEtre(parmi('course', 'velo')) }), 200),
  exosPerso: dico(ident, objet({ n: texte(60, 1), g: liste(muscle, 4), m: parmi('kg', 'reps', 'temps'), k: nombre(0, 400), p: nombre(0.25, 50), r: entier(1, 200), t: texte(400), salle: bool, risque: bool, secondes: bool }), 300),
  // absents : machines que la salle n'a pas. machines : réglage du siège, charge de départ et poids d'une plaque, exercice par exercice.
  choixExos: objet({ favoris: liste(ident, 400), absents: liste(ident, 400), machines: dico(ident, objet({ note: texte(200), k: peutEtre(nombre(0, 600)), p: peutEtre(nombre(0.25, 50)), barre: peutEtre(nombre(0, 60)) }), 400), autorises: liste(ident, 200), kine: liste(objet({ id: ident, jour }), 200), remis: liste(objet({ id: ident, jour }), 200) }),
  modeles: liste(objet({ id: ident, nom: texte(60, 1), lieu, liste: liste((v, ou) => typeof v === 'string' && /^[a-z0-9_]{1,40}(:\d{1,3})?$/.test(v) ? v : non(ou, 'exercice refusé'), 40),
    // Un par exercice de la liste, ou aucun : ce qui a été choisi à la main. avec : enchaîné avec le suivant.
    details: liste(objet({ series: peutEtre(entier(1, 20)), kg: peutEtre(nombre(0, 600)), r: peutEtre(entier(1, 500)), s: peutEtre(entier(1, 3600)), repos: peutEtre(entier(0, 900)), avec: bool }), 40) }), 100),
  // Course et vélo. partie : la dernière ouverte dans l'onglet Sport. palier : où en est le programme pour débuter. chaineLe : dernier entretien de la chaîne.
  endurance: objet({ partie: parmi('muscu', 'course', 'velo'), gps: bool, voix: bool, fcmax: peutEtre(entier(120, 230)), course: objet({ niveau: peutEtre(entier(0, 2)), palier: entier(0, 10), palierLe: peutEtre(jour) }), velo: objet({ niveau: peutEtre(entier(0, 2)), chaineLe: peutEtre(jour) }) }),
  alimentsPerso: liste(aliment, 3000),
  recettes: liste(objet({ id: ident, nom: texte(80, 1), parts: entier(1, 50), ingredients: liste(objet({ a: ident, g: nombre(0, 20000) }), 60) }), 500),
  choixAliments: objet({ favoris: liste(ident, 500), recents: liste(ident, 60), cru: dico(ident, bool, 500), refuses: liste(ident, 300),
    // Mots expliqués ou corrigés par l'utilisateur : ce qu'ils veulent dire, pour un.
    mots: dico((k, ou) => /^[a-z0-9%]{1,40}(?: [a-z0-9%]{1,40})*$/.test(k) && k.length <= 80 ? k : non(ou, 'mot refusé'), objet({ a: peutEtre(ident), nom: texte(160, 1), q: peutEtre(nombre(0, 20000)), ...nutri }), 1500) }),
  // Ce qui est pris tous les jours. depuis : début de la créatine, null si elle est prise depuis longtemps.
  quotidien: liste(objet({ id: ident, a: ident, genre: parmi('proteine', 'creatine', 'autre'), q: nombre(.5, 500), repas: parmi('matin', 'midi', 'gouter', 'soir'), depuis: peutEtre(jour) }), 12),
  // Repas habituels, à remettre en un geste.
  repasTypes: liste(objet({ id: ident, nom: texte(60, 1), lignes: liste(ligneRepas, 80) }), 200),
  courses: objet({ min: entier(5, 2000), max: entier(5, 2000), liste: entier(0, 3), semaine: peutEtre(jour), lignes: liste(objet({ nom: texte(80, 1), rayon: texte(40, 1), format: texte(60), prix: nombre(0, 500), n: entier(0, 50), coche: bool }), 200), prix: dico((k, ou) => k.length <= 80 ? k : non(ou, 'nom trop long'), nombre(0, 500), 400) }),
};
const PAR_MOIS = { seances: liste(seance, 400), repas: dico(jour, objet({ matin: liste(ligneRepas, 80), midi: liste(ligneRepas, 80), gouter: liste(ligneRepas, 80), soir: liste(ligneRepas, 80) }), 31) };

// La séance en cours a ses propres règles et ne part jamais dans une sauvegarde.
export const INTERNES = ['encours'];

export function verifie(nom, valeur) {
  if (INTERNES.includes(nom)) return structuredClone(valeur);
  const [, famille, mois] = /^(seances|repas):(\d{4}-(?:0[1-9]|1[0-2]))$/.exec(nom) || [];
  if (famille) {
    const v = PAR_MOIS[famille](valeur, nom);
    if (famille === 'repas' && Object.keys(v).some(j => !j.startsWith(mois))) non(nom, 'jour d\'un autre mois');
    return v;
  }
  if (!Object.hasOwn(DOCUMENTS, nom)) non(String(nom).slice(0, 30), 'document inconnu');
  return DOCUMENTS[nom](valeur, nom);
}
export const verifieTout = docs => {
  if (!docs || typeof docs !== 'object' || Array.isArray(docs)) non('fichier', 'contenu inattendu');
  return Object.fromEntries(Object.keys(docs).map(n => INTERNES.includes(n) ? non(n, 'document interne') : [n, verifie(n, docs[n])]));
};

// Valeurs de départ, utilisées tant que rien n'a été choisi.
export const DEFAUTS = {
  pesees: [], tailles: [], sorties: [], creneaux: [], exosPerso: {}, modeles: [], alimentsPerso: [], recettes: [], repasTypes: [], quotidien: [], courses: null, encours: null,
  choixExos: { favoris: [], absents: [], machines: {}, autorises: [], kine: [], remis: [] }, choixAliments: { favoris: [], recents: [], cru: {}, refuses: [], mots: {} },
  endurance: { partie: 'muscu', gps: false, voix: false, fcmax: null, course: { niveau: null, palier: 1, palierLe: null }, velo: { niveau: null, chaineLe: null } },
  reglages: { verrou: 5, theme: 'auto', accordMedical: false, accordLe: null, epaules: 'choix', niveau: 0, niveauLe: null, lieu: 'salle', son: true, repos: null, solidite: true, espacer: false, objectif: null, frequence: null, prenom: '', elastiques: false, codeBarres: false, echauffement: true, but: 'forme', repartition: 'auto', preference: 'machines', maison: [] },
};
export const identifiant = prefixe => prefixe + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');
