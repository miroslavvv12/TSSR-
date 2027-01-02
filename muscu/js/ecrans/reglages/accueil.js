import { session } from '../../session.js';
import { enClair, jourDe } from '../../calculs/dates.js';
import { h, montre, liste, ligne, bascule, section, choisis, feuille, champ } from '../dom.js';
import { pageOnglet, ouvreOnglet } from '../onglets.js';
import { appliqueTheme } from '../theme.js';
import { ecranExport, ecranRestaure, ecranCopies } from '../sauvegardes.js';
import { VERSION } from '../../version.js';
import { lignes as lignesEntrainement } from './entrainement.js';
import { MATERIEL } from '../../donnees/preferences.js';

export const pose = (cle, v) => session.docs.change('reglages', r => { r[cle] = v; });
const DELAIS = [[0, 'Tout de suite'], [1, 'Après 1 minute'], [5, 'Après 5 minutes'], [15, 'Après 15 minutes']], THEMES = [['auto', 'Comme l\'iPhone'], ['clair', 'Clair'], ['sombre', 'Sombre']];
const EPAULES = [['choix', 'Je décide', 'L\'appli te signale ces exercices. Les plus durs pour l\'épaule sont proposés seulement si tu le demandes, un par un.'], ['libre', 'Tout proposer', 'Aucun tri : ces exercices entrent dans tes séances comme les autres.'], ['doux', 'Seulement les doux', 'Rien qui charge l\'épaule dans les séances proposées.']];

export function ecran() {
  const fragile = session.docs.lis('profil').epaule !== 'aucune', r = session.docs.lis('reglages'), e = session.docs.lis('etat'), c = session.docs.lis('choixExos'), rafraichit = () => { const y = scrollY; ecran(); scrollTo(0, y); };
  const va = (module, f = 'ecran') => async () => (await import(module))[f]({ retour: () => ouvreOnglet('reglages') });
  const parmi = (cle, titre, options, texte) => async () => { const v = await choisis(titre, options, r[cle] ?? 'aucun', texte); if (v === null) return; await pose(cle, v === 'aucun' ? null : v); if (cle === 'theme') appliqueTheme(v); rafraichit(); };
  const nomDe = (options, v) => options.find(o => o[0] === v)?.[1];
  montre(pageOnglet('reglages', 'Réglages',
    liste(ligne({ nom: 'Profil et calories', detail: 'Taille, âge, activité, objectif de poids', ouvre: va('./profil.js') }),
      ligne({ nom: 'Prénom', valeur: r.prenom || 'Aucun', ouvre: async () => { const x = champ({ nom: 'Prénom', valeur: r.prenom, max: 30, aide: 'Facultatif. Il reste chiffré dans ce téléphone.' }); if (await feuille({ titre: 'Ton prénom', texte: [x.noeud], boutons: [['Enregistrer', true], ['Annuler', null]] })) { await pose('prenom', x.valeur.trim()); rafraichit(); } } })),
    section('Sécurité', liste(
      ligne({ nom: 'Code, Face ID et clé de secours', ouvre: va('./securite.js') }),
      ligne({ nom: 'Verrouiller', detail: 'Pendant une séance : après 30 minutes', valeur: nomDe(DELAIS, r.verrou), ouvre: parmi('verrou', 'Verrouiller quand je quitte l\'appli', DELAIS) })),
    h('p', { class: 'aide' }, 'Quelqu\'un qui connaît l\'adresse de l\'appli ne verrait qu\'une appli vide : tes données sont dans ce téléphone, pas sur le site.')),
    section('Sauvegarde', liste(
      ligne({ nom: 'Sauvegarder', detail: e.sauvegardeLe ? 'Dernière : ' + enClair(e.sauvegardeLe) : 'Aucune pour l\'instant', ouvre: () => ecranExport({ retour: () => ouvreOnglet('reglages') }) }),
      ligne({ nom: 'Restaurer une sauvegarde', ouvre: () => ecranRestaure({ retour: () => ouvreOnglet('reglages') }) }),
      ligne({ nom: 'Mes séances dans un tableur', detail: 'Un fichier lisible par Numbers ou Excel', ouvre: async () => (await import('./appli.js')).tableur() }),
      ligne({ nom: 'Copies automatiques', ouvre: () => ecranCopies({ retour: () => ouvreOnglet('reglages') }) }))),
    fragile && section('Épaules', liste(
      ligne({ nom: 'Exercices qui chargent l\'épaule', detail: 'Rien n\'est bloqué : tu ajoutes ce que tu veux, avec le poids que tu veux', valeur: nomDe(EPAULES, r.epaules), ouvre: parmi('epaules', 'Dans les séances proposées', EPAULES) }),
      r.epaules === 'libre' ? null : ligne({ nom: 'Ceux que je veux me voir proposer', detail: 'Développé couché, tractions, épaules…', valeur: String(c.autorises.length), ouvre: va('./exercices.js', 'ecranAutorises') }),
      ligne({ nom: 'À montrer au kiné', detail: 'Exercices qui ont fait sortir ton épaule', valeur: String(c.kine.length), ouvre: va('./exercices.js', 'ecranKine') }),
      bascule({ nom: 'Accord d\'un médecin', detail: r.accordMedical ? (r.accordLe ? 'Noté le ' + enClair(r.accordLe) : 'Oui') : 'Une information pour ton résumé. Elle ne bloque rien.', valeur: r.accordMedical, change: async v => { await session.docs.change('reglages', x => { x.accordMedical = v; x.accordLe = v ? jourDe() : null; }); rafraichit(); } }))),
    section(fragile ? 'Solidité des épaules' : 'Épaules', liste(
      bascule({ nom: 'Bloc solidité', detail: 'Deux exercices légers en fin de séance, jusqu\'à 3 fois par semaine', valeur: r.solidite, change: v => pose('solidite', v) }),
      bascule({ nom: 'Espacer les séances du haut', detail: 'Au moins 48 heures entre deux', valeur: r.espacer, change: v => pose('espacer', v) }))),
    section('Entraînement', liste(...lignesEntrainement(rafraichit),
      ligne({ nom: 'Ma salle', detail: 'Les machines qu\'elle a', valeur: c.absents.length ? c.absents.length + ' retirées' : 'Tout', ouvre: va('./salle.js') }),
      ligne({ nom: 'Mon matériel à la maison', detail: r.maison.length ? r.maison.map(m => MATERIEL[m]).join(', ') : 'Rien pour l\'instant', valeur: String(r.maison.length), ouvre: va('./entrainement.js', 'ecranMaison') }),
      ligne({ nom: 'Réglages des machines', detail: 'Siège, dossier, poids d\'une plaque', valeur: String(Object.keys(c.machines).length), ouvre: va('./salle.js', 'ecranMachines') }),
      ligne({ nom: 'Repos entre deux séries', valeur: r.repos ? r.repos + ' s' : 'Selon le but', ouvre: parmi('repos', 'Repos entre deux séries', [['aucun', 'Selon le but et le niveau'], [45, '45 s'], [60, '1 min'], [90, '1 min 30'], [120, '2 min'], [150, '2 min 30'], [180, '3 min'], [240, '4 min']]) }),
      bascule({ nom: 'Échauffement', detail: '5 minutes tranquilles, puis une ou plusieurs séries légères au premier exercice de chaque muscle', valeur: r.echauffement, change: v => pose('echauffement', v) }),
      bascule({ nom: 'Sons', detail: 'Fin du repos et exercices guidés', valeur: r.son, change: v => pose('son', v) }),
      ligne({ nom: 'Objectif par semaine', valeur: r.objectif ? r.objectif + ' séances' : 'Aucun', ouvre: parmi('objectif', 'Objectif par semaine', [['aucun', 'Aucun'], ...[2, 3, 4, 5, 6].map(n => [n, n + ' séances'])]) }),
      bascule({ nom: 'J\'ai des élastiques', detail: 'Ajoute les 2 exercices qui en demandent', valeur: r.elastiques, change: v => pose('elastiques', v) }))),
    section('Calories', liste(ligne({ nom: 'Mes repas et aliments', ouvre: va('./repas.js') }), ligne({ nom: 'Ce que je ne mange pas', valeur: String(session.docs.lis('choixAliments').refuses.length), ouvre: async () => (await import('../calories/menus.js')).refuse(rafraichit) }), bascule({ nom: 'Lecture des codes-barres', detail: 'Demande le produit à Open Food Facts. Seul le numéro du code-barres est envoyé.', valeur: r.codeBarres, change: v => pose('codeBarres', v) }))),
    section('Affichage', liste(ligne({ nom: 'Thème', valeur: nomDe(THEMES, r.theme), ouvre: parmi('theme', 'Thème', THEMES) }))),
    section('L\'appli', liste(
      ligne({ nom: 'Guide pour bien débuter', ouvre: va('../muscu/guide.js') }),
      ligne({ nom: 'Quoi de neuf', ouvre: va('./entrainement.js', 'ecranNouveautes') }),
      ligne({ nom: 'Partager l\'appli', detail: 'Chacun a la sienne, vide au départ', ouvre: async () => (await import('./appli.js')).partage() }),
      ligne({ nom: 'Mise à jour', valeur: 'Version ' + VERSION, ouvre: va('./appli.js', 'ecranMaj') }),
      ligne({ nom: 'Ce qui est protégé, et ce qui ne l\'est pas', ouvre: va('./appli.js', 'ecranProtection') }),
      ligne({ nom: 'Sources et limites', ouvre: va('./appli.js', 'ecranSources') }),
      ligne({ nom: 'Tout effacer', rouge: true, ouvre: va('./appli.js', 'ecranEffacer') })))));
}
