// Premier lancement : code, clé de secours, puis les quelques réponses dont les calculs ont besoin.
// L'avancement est enregistré à chaque étape : fermer l'appli au milieu ne fait rien perdre.
import * as coffre from '../securite/coffre.js';
import { Documents } from '../stockage/documents.js';
import { SCHEMA, DEFAUTS } from '../stockage/schema.js';
import { session } from '../session.js';
import { jourDe, nombreSaisi } from '../calculs/dates.js';
import { h, montre, page, bouton, champ, choix, icone } from './dom.js';
import { choisisCode, montreCleSecours } from './nouveau-code.js';
import { ecranRestaure } from './sauvegardes.js';
import { terme } from './glossaire.js';
import { EXPERIENCES, NOUVEAUTES, butsEnListe, preferences } from './reglages/entrainement.js';

export function ecranBienvenue() {
  const promesse = (i, t) => h('li', {}, icone(i), h('span', {}, t));
  montre(page({ titre: 'Muscu', classe: 'bienvenue', actions: [bouton('Commencer', nouveauCode)] },
    h('p', { class: 'chapeau' }, 'Tes séances, tes calories et tes progrès, dans ton téléphone et nulle part ailleurs.'),
    h('ul', { class: 'promesses' },
      promesse('muscu', 'Tu choisis un muscle et une durée, l\'appli prépare la séance.'),
      promesse('calories', 'Tu écris ce que tu as mangé, elle compte.'),
      promesse('hors', 'Elle marche sans réseau, à la salle aussi.'),
      promesse('cadenas', 'Tes données sont protégées par un code que toi seul connais.')),
    h('p', { class: 'encadre' }, 'Cette appli compte et conseille. Elle ne remplace pas l\'avis de ton médecin ou de ton kiné.')));
}

function nouveauCode() {
  choisisCode({ retour: ecranBienvenue, fait: async (code, type) => {
    const neuf = await coffre.prepare(code, type);
    montreCleSecours({ cle: neuf.cleSecours, retour: nouveauCode, fait: async () => {
      const docs = await new Documents(await neuf.valide()).charge(), aujourdhui = jourDe();
      await docs.ecrisPlusieurs({ schema: { v: SCHEMA }, reglages: DEFAUTS.reglages, etat: { creeLe: aujourdhui, sauvegardeLe: null, depart: 'profil', plusTard: null, espacerLe: null, nouveautes: NOUVEAUTES } });
      session.docs = docs;
      // Demande à l'iPhone de ne pas effacer ces données quand la place manque.
      navigator.storage?.persist?.().catch(() => {});
      neufOuAncien(docs);
    } });
  } });
}

const etapes = n => h('div', { class: 'avancement', role: 'img', 'aria-label': `Étape ${n} sur 4` }, ...[1, 2, 3, 4].map(i => h('i', { class: i <= n ? 'fait' : '' })));
const avance = (docs, depart) => docs.change('etat', e => { e.depart = depart; });

function neufOuAncien(docs) {
  montre(page({ titre: 'Tu as déjà une sauvegarde ?', actions: [bouton('Non, je commence', () => ecranProfil(docs)), bouton('Oui, la restaurer', () => ecranRestaure({ retour: () => neufOuAncien(docs), premier: true }), { genre: 'discret' })] },
    h('p', { class: 'chapeau' }, 'Une ', terme('sauvegarde'), ' est un fichier que tu as exporté depuis cette appli, sur ce téléphone ou un ancien.')));
}

export function reprend(depart, docs) { ({ profil: ecranProfil, epaule: ecranEpaule, entrainement: ecranEntrainement, objectif: ecranObjectif }[depart] || ecranProfil)(docs); }

export const CHAMPS = {
  age: () => champ({ nom: 'Âge', mode: 'numeric', unite: 'ans', max: 3 }),
  taille: () => champ({ nom: 'Taille', mode: 'numeric', unite: 'cm', max: 5 }),
  poids: () => champ({ nom: 'Poids', mode: 'decimal', unite: 'kg', max: 6 }),
};
// Renvoie le nombre, ou null après avoir dit ce qui ne va pas.
export function controle(c, min, max, { entier = false, unite = '' } = {}) {
  const v = nombreSaisi(c.valeur);
  if (v === null) { c.dit('Écris un nombre.'); return null; }
  if (v < min || v > max) { c.dit(`Entre ${min} et ${max} ${unite}.`); return null; }
  return entier ? Math.round(v) : Math.round(v * 10) / 10;
}

function ecranProfil(docs) {
  const sexe = choix({ nom: 'Sexe', options: [['homme', 'Homme'], ['femme', 'Femme']] });
  const age = CHAMPS.age(), taille = CHAMPS.taille(), poids = CHAMPS.poids();
  montre(page({ titre: 'Toi', actions: [bouton('Continuer', async () => {
    if (!sexe.valeur) return sexe.dit('Choisis une des deux réponses.');
    const a = controle(age, 14, 100, { entier: true, unite: 'ans' }); if (a === null) return;
    const t = controle(taille, 100, 250, { entier: true, unite: 'cm' }); if (t === null) return;
    const p = controle(poids, 30, 300, { unite: 'kg' }); if (p === null) return;
    const jour = jourDe();
    await docs.ecrisPlusieurs({ profil: { sexe: sexe.valeur, age: a, ageLe: jour, taille: t, epaule: 'aucune', activite: 1.4, rythme: 500 }, pesees: [...docs.lis('pesees').filter(x => x.jour !== jour), { jour, kg: p }], etat: { ...docs.lis('etat'), depart: 'epaule' } });
    ecranEpaule(docs);
  })] }, etapes(1), h('p', { class: 'chapeau' }, 'Ces chiffres servent à calculer tes calories. Ils restent chiffrés dans ton téléphone.'), sexe.noeud, age.noeud, taille.noeud, poids.noeud));
}

function ecranEpaule(docs) {
  const epaule = choix({ nom: 'As-tu une épaule qui se déboîte ou qui glisse ?', options: [['aucune', 'Non'], ['droite', 'La droite'], ['gauche', 'La gauche'], ['deux', 'Les deux']], change: v => { quoi.noeud.hidden = aide.hidden = v === 'aucune'; } });
  const aide = h('p', { class: 'aide', hidden: true }, 'Rien ne sera bloqué : tu pourras toujours ajouter un exercice et choisir ton poids. L\'appli ne remplace pas l\'avis de ton médecin ou de ton kiné.');
  const quoi = choix({ nom: 'Les exercices qui chargent l\'épaule', options: [['choix', 'Je décide, exercice par exercice'], ['libre', 'Propose-les comme les autres'], ['doux', 'Propose seulement des exercices doux']] }); quoi.noeud.querySelector('.options').classList.add('pleines'); quoi.noeud.hidden = true;
  montre(page({ titre: 'Tes épaules', retour: () => ecranProfil(docs), actions: [bouton('Continuer', async () => {
    if (epaule.valeur === undefined) return epaule.dit('Choisis une réponse.');
    const sain = epaule.valeur === 'aucune'; if (!sain && quoi.valeur === undefined) return quoi.dit('Choisis une réponse.');
    await docs.ecrisPlusieurs({ profil: { ...docs.lis('profil'), epaule: epaule.valeur }, reglages: { ...docs.lis('reglages'), epaules: sain ? 'libre' : quoi.valeur, solidite: !sain } });
    await avance(docs, 'entrainement'); ecranEntrainement(docs);
  })] }, etapes(2), epaule.noeud, quoi.noeud, aide));
}

function ecranEntrainement(docs) {
  const r = docs.lis('reglages'), sain = docs.lis('profil').epaule === 'aucune', pleines = c => { c.noeud.querySelector('.options').classList.add('pleines'); return c; };
  const materiel = pleines(choix({ nom: 'À la salle, tu préfères', valeur: 'machines', options: preferences })); materiel.noeud.hidden = true;
  const niveau = pleines(choix({ nom: 'La musculation, pour toi', options: EXPERIENCES, change: v => { materiel.noeud.hidden = !v; } })), but = pleines(choix({ nom: 'Ton but', options: butsEnListe })), jours = choix({ nom: 'Séances par semaine', valeur: r.frequence || 3, options: [2, 3, 4, 5, 6].map(n => [n, String(n)]) });
  montre(page({ titre: 'Ton entraînement', retour: () => ecranEpaule(docs), actions: [bouton('Continuer', async () => {
    if (niveau.valeur === undefined) return niveau.dit('Choisis une réponse.');
    if (but.valeur === undefined) return but.dit('Choisis une réponse.');
    await docs.ecrisPlusieurs({ reglages: { ...docs.lis('reglages'), niveau: niveau.valeur, niveauLe: jourDe(), but: but.valeur, frequence: jours.valeur, preference: niveau.valeur ? materiel.valeur : 'machines' }, etat: { ...docs.lis('etat'), depart: 'objectif' } });
    ecranObjectif(docs);
  })] }, etapes(3), h('p', { class: 'chapeau' }, 'L\'appli s\'en sert pour choisir tes exercices, tes séries et tes charges. Tout se change plus tard.'), niveau.noeud, but.noeud, materiel.noeud, jours.noeud));
}

export const ACTIVITES = [[1.4, 'Assis la plupart du temps'], [1.55, 'Souvent debout ou en marche'], [1.7, 'Travail physique']];
export const RYTHMES = [[0, 'Garder mon poids'], [300, 'Perdre doucement'], [500, 'Perdre plus vite'], [-200, 'Prendre du poids doucement']];

function ecranObjectif(docs) {
  const activite = choix({ nom: 'Tes journées, hors sport', options: ACTIVITES }), rythme = choix({ nom: 'Ton objectif de poids', options: RYTHMES });
  activite.noeud.querySelector('.options').classList.add('pleines'); rythme.noeud.querySelector('.options').classList.add('pleines');
  montre(page({ titre: 'Tes calories', retour: () => ecranEntrainement(docs), actions: [bouton('Terminer', async () => {
    if (activite.valeur === undefined) return activite.dit('Choisis une réponse.');
    if (rythme.valeur === undefined) return rythme.dit('Choisis une réponse.');
    await docs.ecrisPlusieurs({ profil: { ...docs.lis('profil'), activite: activite.valeur, rythme: rythme.valeur }, etat: { ...docs.lis('etat'), depart: 'fini' } });
    (await import('./onglets.js')).ecranOnglets();
  })] }, etapes(4), activite.noeud, rythme.noeud, h('p', { class: 'aide' }, docs.lis('profil').age < 18 ? 'Avant 18 ans, ton corps grandit encore : l\'appli ne retire aucune calorie. Pour perdre du poids, parles-en à ton médecin.' : '« Perdre plus vite » retire 500 calories par jour, et jamais plus. « Prendre du poids doucement » en ajoute 200.')));
}
