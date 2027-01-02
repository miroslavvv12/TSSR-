// Guide du débutant : court, à lire une fois, et les mots de la muscu. Sources : js/donnees/SOURCES.md, « Guide du débutant ».
import { h, montre, page, section, icone } from '../dom.js';
import { MOTS_MUSCU, terme } from '../glossaire.js';

const P = [
  ['Ta première séance', ['Choisis un ou deux muscles, 30 à 45 minutes, et touche « Voir ma séance ».', 'Commence par 5 minutes de vélo ou de marche : tu dois pouvoir parler.', 'Devant chaque machine, touche « Comment faire » : le geste tourne en 3D, et la consigne tient en deux phrases.', 'Règle le siège avant de charger. Note la hauteur dans « Noter mes réglages » : l\'appli te la redonnera.']],
  ['Trouver ta charge', ['Prends léger, fais la série demandée, et regarde combien de répétitions tu pourrais encore faire.', 'Plus de cinq ? Ajoute une plaque. Trois ou quatre ? C\'est la bonne charge. Aucune ? Enlève une plaque.', 'À la fin de l\'exercice, réponds « Facile », « Bien » ou « Dur » : la prochaine charge en dépend.']],
  ['Bien bouger', ['Souffle quand tu pousses ou tires, inspire quand tu reviens. Ne bloque pas ta respiration.', 'Va lentement au retour, sans laisser les poids retomber.', 'Si tu dois balancer le corps pour finir, c\'est trop lourd.']],
  ['Courbatures ou douleur ?', ['Un muscle raide et sensible le lendemain ou le surlendemain, c\'est une courbature. Elle passe en quelques jours, et elle devient rare avec l\'habitude.', 'Une douleur vive, dans une articulation, ou qui arrive pendant le geste n\'est pas une courbature : arrête l\'exercice.', 'Douleur dans la poitrine, malaise, essoufflement inhabituel : arrête tout et appelle le 15 ou le 112.', 'Si tu as un problème de cœur, une maladie suivie ou une blessure, demande à ton médecin avant de commencer.']],
  ['À la salle', ['Pose ta serviette sur le banc, essuie la machine après toi, range les poids.', 'Machine occupée ? Demande s\'il reste beaucoup de séries, ou touche « Machine prise ».', 'Une question ? Le coach de la salle est là pour ça. Personne ne regarde ce que tu soulèves.']],
  ['Progresser', ['Travaille chaque grand muscle deux fois par semaine si tu peux. Une seule fois vaut mieux que rien.', 'Laisse environ 48 heures au même muscle avant de le reprendre avec des charges.', 'Note tout : voir la charge monter est le meilleur signe. Les premières semaines, tu progresses surtout parce que tu apprends le geste.', 'Dors assez et mange assez de protéines : l\'onglet Calories te dit combien.']],
];
export function ecran({ retour }) {
  montre(page({ titre: 'Bien débuter', retour }, h('p', { class: 'chapeau' }, 'L\'essentiel en trois minutes. Le reste, l\'appli te le rappelle pendant la séance.'),
    ...P.map(([t, l], i) => h('details', { class: 'repli guide', open: i === 0 }, h('summary', {}, h('h2', {}, t), icone('bas')), h('ul', { class: 'puces' }, ...l.map(x => h('li', {}, x))))),
    section('Les mots de la muscu', h('p', { class: 'doux' }, 'Touche un mot pour voir ce qu\'il veut dire.'), h('div', { class: 'groupe mots' }, ...MOTS_MUSCU.map(m => terme(m)))),
    h('p', { class: 'aide' }, 'L\'appli ne remplace ni un coach ni un médecin.')));
}
