// But, niveau, répartition de la semaine et matériel : les mêmes questions au premier lancement et dans les réglages.
import { session } from '../../session.js';
import { NIVEAUX } from '../../donnees/donnees.js';
import { BUTS, dosage } from '../../calculs/objectif.js';
import { REPARTITIONS, conseillee } from '../../calculs/repartition.js';
import { MATERIEL, PREFERENCES } from '../../donnees/preferences.js';
import { jourDe } from '../../calculs/dates.js';
import { h, montre, page, liste, ligne, bascule, section, choisis, annonce, icone } from '../dom.js';
import { terme } from '../glossaire.js';
import { secondes } from '../formats.js';

const regle = f => session.docs.change('reglages', f);
export const EXPERIENCES = [[0, 'Je débute, ou je reprends'], [1, 'Depuis quelques mois'], [2, 'Depuis plus d\'un an'], [3, 'Depuis plusieurs années']];
export const butsEnListe = Object.entries(BUTS).map(([v, [n, d]]) => [v, n, d]);
// Ce que demande un niveau, avec le but choisi.
export function resumeNiveau(niveau, but = 'forme') {
  const x = NIVEAUX[niveau]; if (but === 'forme') return `${x.series} séries de ${x.min} à ${x.max}, ${x.repos} s de repos, garde ${x.reserve} répétitions en réserve`;
  const d = dosage({ m: 'kg', grand: 1 }, { niveau, but }); return `${d.series} séries de ${d.r}${but === 'force' ? ' sur les grands mouvements' : ''}, ${secondes(d.repos)} de repos, garde ${x.reserve} répétitions en réserve`;
}
export async function choisisBut(fait) {
  const v = await choisis('Ton but', butsEnListe, session.docs.lis('reglages').but, 'Il change les répétitions, les séries et les repos. Tes charges sont recalculées, et tu peux toujours les changer.');
  if (v) { await regle(r => { r.but = v; }); fait(); annonce('But enregistré.'); }
}
export async function choisisNiveau(fait) {
  const r = session.docs.lis('reglages'), v = await choisis('Niveau', NIVEAUX.map((n, i) => [i, n.n, resumeNiveau(i, r.but)]), r.niveau);
  if (v !== null) { await regle(x => { x.niveau = v; x.niveauLe = jourDe(); }); fait(); }
}
export async function choisisRepartition(fait) {
  const r = session.docs.lis('reglages'), n = r.frequence || 3, idee = conseillee(n, r.niveau), m = session.docs.lis('modeles').length;
  const l = Object.entries(REPARTITIONS).filter(([v]) => v !== 'miennes' || m || r.repartition === v).map(([v, x]) => [v, x.n, x.d + '.' .repeat(x.d.endsWith('.') ? 0 : 1) + (v === idee ? ` Bien adapté à ${n} séances par semaine.` : '')]);
  const v = await choisis('Répartir les muscles', l, r.repartition, m ? [] : 'Pour suivre tes propres séances, enregistre-les d\'abord depuis l\'aperçu d\'une séance.');
  if (v) { await regle(x => { x.repartition = v; }); fait(); }
}
const SALLE = [['machines', PREFERENCES.machines, 'Le plus simple pour apprendre et pour charger seul'], ['mixte', PREFERENCES.mixte, 'Les grands mouvements à la barre, le reste à la machine'], ['libres', PREFERENCES.libres, 'Barres, haltères et poids du corps d\'abord']];
export const preferences = SALLE;
async function choisisPreference(fait) {
  const r = session.docs.lis('reglages'), v = await choisis('À la salle, tu préfères', SALLE, r.preference, r.niveau ? [] : 'Les gestes à la barre les plus techniques sont proposés à partir du niveau Régulier. Tu peux les ajouter toi-même quand tu veux.');
  if (v) { await regle(x => { x.preference = v; }); fait(); }
}

export function lignes(fait) {
  const r = session.docs.lis('reglages');
  return [ligne({ nom: 'But', valeur: BUTS[r.but][0], ouvre: () => choisisBut(fait) }),
    ligne({ nom: 'Niveau', detail: resumeNiveau(r.niveau, r.but).replace(/, garde.*/, ''), valeur: NIVEAUX[r.niveau].n, ouvre: () => choisisNiveau(fait) }),
    ligne({ nom: 'Répartition des muscles', valeur: REPARTITIONS[r.repartition].n, ouvre: () => choisisRepartition(fait) }),
    ligne({ nom: 'Matériel préféré à la salle', valeur: PREFERENCES[r.preference], ouvre: () => choisisPreference(fait) })];
}
// Ce que l'utilisateur a chez lui : les exercices qui vont avec sont proposés quand il choisit « Maison ».
export function ecranMaison({ retour }) {
  const a = new Set(session.docs.lis('reglages').maison);
  montre(page({ titre: 'Mon matériel à la maison', retour }, h('p', { class: 'chapeau' }, 'Allume ce que tu as chez toi. Sans rien, l\'appli propose des exercices au sol, contre un mur ou avec une chaise.'),
    liste(...Object.entries(MATERIEL).map(([v, n]) => bascule({ nom: n, detail: { cage: 'Ou des supports réglables pour la barre', halteres: 'Même une seule paire' }[v], valeur: a.has(v), change: oui => { a[oui ? 'add' : 'delete'](v); return regle(r => { r.maison = [...a]; }); } })))));
}

/* ---- Quoi de neuf ---- */
export const NOUVEAUTES = '1.5';
// « guide » : le guide du débutant a déjà été proposé, il ne revient pas.
export const nouveautesVues = () => session.docs.change('etat', e => { e.nouveautes = NOUVEAUTES + (e.nouveautes?.endsWith(' guide') ? ' guide' : ''); });
export async function ecranNouveautes({ retour }) {
  await nouveautesVues(); const ici = () => ecranNouveautes({ retour }), point = (t, ...d) => h('li', {}, h('b', {}, t), ' ', ...d), repli = (t, ...x) => h('details', { class: 'repli guide' }, h('summary', {}, h('h2', {}, t), icone('bas')), ...x);
  montre(page({ titre: 'Quoi de neuf', retour }, h('p', { class: 'chapeau' }, 'L\'appli te dit chaque semaine la chose la plus utile à changer, et les gestes en 3D sont refaits là où ils étaient faux.'),
    section('Le point de la semaine', h('p', {}, 'Séances, charges, repas, poids : l\'appli regarde tout et te propose une seule chose à changer, puis te dit ce qui va bien.'),
      h('button', { type: 'button', class: 'bouton principal', onclick: async () => (await import('../progres/accueil.js')).ecran({ vue: 'bilan' }) }, 'Voir mon bilan')),
    section('Aussi dans cette version', h('ul', { class: 'puces' },
      point('Gestes en 3D.', 'Les genoux, les chevilles et les coudes ne se tordent plus : vélo, course, presse, soulevé de terre et quinze autres gestes corrigés.'),
      point('Finir ta journée.', 'Une fois un repas noté, « Idées de repas » ne propose plus que la suite, avec ce qu\'il te reste.'),
      point('Comment préparer.', 'Chaque idée de repas a ses étapes et sa durée.'),
      point('Comme d\'habitude.', 'Dans Calories, un toucher remet le repas que tu prends le plus souvent.'),
      point('Progrès plus court.', 'Trois vues : Bilan, Séances, Poids.'))),
    repli('Version 1.4 : chaque jour', h('ul', { class: 'puces' },
      point('Chaque jour.', 'Protéine en poudre, ', terme('creatine'), ' ou aliment habituel : réglé une fois, noté d\'un toucher dans Calories.'),
      point('Séance oubliée.', 'Tu t\'es entraîné sans l\'appli ? Touche « + » sur un jour passé dans Ma semaine, ou sous le calendrier de Progrès.'),
      point('Refaire une séance.', 'Ouvre-la dans Progrès, puis « Refaire cette séance ».'),
      point('Tractions et dips lestés.', 'Quand tu réussis toutes tes séries, l\'appli te dit quoi faire ensuite. Ton poids et le ', terme('lest'), ' comptent tous les deux.'),
      point('Ta force dans le temps.', 'Dans la fiche d\'un exercice, la courbe montre aussi ta ', terme('max'), '.'),
      point('Plus solide.', 'Si l\'iPhone coupe l\'accès aux données en arrière-plan, l\'appli le rétablit seule. Et le clavier ne cache plus les fenêtres.'))),
    repli('Version 1.3 : ton but, ta semaine', h('ul', { class: 'puces' },
      point('Ton but.', 'Être en forme, prendre du muscle ou gagner en force : séries, répétitions et repos suivent.'),
      point('La semaine à ta façon.', 'Corps entier, haut et bas, pousser-tirer-jambes, ou tes propres séances à tour de rôle.'),
      point('Les disques.', 'Avec une barre, l\'appli dit quoi mettre de chaque côté.'),
      point('Deux par deux.', 'Enchaîne deux exercices sans repos entre les deux, pour gagner du temps.'),
      point('Un guide', 'pour bien débuter, dans Réglages.')), liste(...lignes(ici)))));
}
