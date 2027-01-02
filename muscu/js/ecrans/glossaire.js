// Chaque terme technique s'explique en une phrase quand on le touche.
import { h, feuille } from './dom.js';

const MOTS = {
  chiffre: ['chiffré', 'Chiffré', 'Transformé en une suite illisible. Seul ton code, ta clé de secours ou Face ID permet de le relire.'],
  secours: ['clé de secours', 'Clé de secours', 'Une longue suite de lettres et de chiffres qui ouvre l\'appli si tu oublies ton code.'],
  sauvegarde: ['sauvegarde', 'Sauvegarde', 'Un fichier qui contient toutes tes données, chiffrées. Il sert si tu perds ou changes ton téléphone.'],
  serie: ['série', 'Série', 'Un groupe de répétitions faites d\'affilée, avant de se reposer.'],
  repetition: ['répétitions', 'Répétition', 'Un mouvement complet, aller et retour. « 2 × 15 » veut dire 2 séries de 15 répétitions.'],
  repos: ['repos', 'Repos', 'Le temps de pause entre deux séries. Il laisse au muscle de quoi refaire une série correcte.'],
  isometrique: ['isométrique', 'Isométrique', 'Tu pousses contre quelque chose qui ne bouge pas : le muscle travaille, l\'articulation reste immobile.'],
  charge: ['charge', 'Charge', 'Le poids que tu déplaces, en kilos. Sur une machine, c\'est le chiffre écrit sur la plaque où tu mets la goupille.'],
  chargeTotale: ['charge totale', 'Charge totale', 'Le poids multiplié par les répétitions, additionné sur toute la séance. Sert à comparer deux séances semblables.'],
  reserve: ['en réserve', 'Répétitions en réserve', 'Les répétitions que tu pourrais encore faire en t\'arrêtant. En garder 3 ou 4 évite de forcer.'],
  solidite: ['bloc solidité', 'Bloc solidité', 'Deux exercices légers pour les petits muscles qui tiennent l\'épaule en place, en fin de séance pour ne pas les fatiguer avant.'],
  risque: ['charge beaucoup l\'épaule', 'Charge beaucoup l\'épaule', 'Un exercice où le bras est levé, écarté ou tiré en arrière avec du poids. C\'est là qu\'une épaule fragile risque le plus de sortir. L\'appli te le signale, et c\'est toi qui décides de le faire ou non.'],
  recuperation: ['récupération', 'Récupération', 'Un muscle travaillé a besoin d\'environ 48 heures avant d\'être repris avec des charges.'],
  kcal: ['kcal', 'Kilocalorie', 'L\'unité qui mesure l\'énergie d\'un aliment. Dans la vie courante, on dit « calorie ».'],
  proteines: ['protéines', 'Protéines', 'Elles servent à construire et garder le muscle. On en trouve dans la viande, le poisson, les œufs, les laitages et les légumes secs.'],
  glucides: ['glucides', 'Glucides', 'Le carburant des efforts : pain, riz, pâtes, fruits, sucre.'],
  lipides: ['lipides', 'Lipides', 'Les graisses : huile, beurre, noix, fromage. Indispensables, et deux fois plus riches en calories que le reste.'],
  deficit: ['déficit', 'Déficit', 'Manger un peu moins que ce que tu dépenses. Le corps prend la différence dans ses réserves, et le poids baisse.'],
  imc: ['IMC', 'Indice de masse corporelle', 'Ton poids divisé par ta taille au carré. C\'est un repère général, qui ne distingue pas le muscle du gras.'],
  moyenne: ['moyenne sur 7 jours', 'Moyenne sur 7 jours', 'Le poids varie d\'un à deux kilos d\'un jour à l\'autre à cause de l\'eau et du sel. La moyenne montre la vraie direction.'],
  met: ['estimation', 'Estimation', 'Un calcul moyen d\'après la durée, le type d\'effort et ton poids. L\'écart avec la réalité peut dépasser 30 %.'],
  cible: ['cible', 'La cible', 'Le nombre de calories à manger dans la journée pour suivre ton objectif. Touche « Mon calcul » pour voir d\'où il vient. Un jour au-dessus ne change rien : c\'est la moyenne de la semaine qui compte.'],
  cuit: ['cuit', 'Pesé cuit ou pesé cru', 'Le riz cru triple de poids en cuisant, à cause de l\'eau ; la viande en perd un quart. 100 g de riz cuit contiennent donc bien moins de calories que 100 g de riz cru.'],
  max: ['charge maximale estimée', 'Charge maximale estimée', 'Le poids que tu pourrais sans doute soulever une seule fois. L\'appli le calcule à partir d\'une série de 10 répétitions ou moins, avec la formule d\'Epley. C\'est une estimation : ne l\'essaie pas pour vérifier.'],
  duo: ['deux par deux', 'Deux par deux', 'Tu fais une série d\'un exercice, puis tout de suite une série d\'un autre, et tu te reposes après. On dit aussi « superset ». C\'est plus court et plus fatigant ; avec deux muscles différents, le résultat est le même.'],
  disques: ['disques', 'Disques', 'Les poids ronds qu\'on enfile sur une barre, autant d\'un côté que de l\'autre. La barre compte aussi : une grande barre pèse le plus souvent 20 kilos.'],
  composes: ['grand mouvement', 'Grand mouvement', 'Un exercice qui plie plusieurs articulations et fait travailler plusieurs muscles à la fois : presse, squat, développé, tirage. On les fait en premier, quand on est frais.'],
  courbature: ['courbature', 'Courbature', 'Un muscle raide et sensible le lendemain ou le surlendemain d\'un effort nouveau. Ce n\'est ni une blessure, ni la preuve d\'une bonne séance.'],
  surplus: ['surplus', 'Surplus', 'Manger un peu plus que ce que tu dépenses, pour aider le muscle à se construire. Un grand surplus ajoute surtout du gras.'],
  lest: ['lest', 'Lest', 'Un poids qu\'on ajoute à celui du corps : un disque accroché à une ceinture, ou un gilet. Il sert quand le poids du corps seul ne suffit plus.'],
  creatine: ['créatine', 'Créatine', 'Une substance que le corps fabrique, et qu\'on trouve dans la viande et le poisson. À 3 g par jour, elle aide à tenir des efforts courts, intenses et répétés. Elle fait retenir un peu d\'eau au muscle au début.'],
  plaque: ['plaque', 'Plaque', 'Un bloc de poids de la machine. Passer à la plaque suivante ajoute souvent 2,5 ou 5 kilos.'],
};
export const MOTS_MUSCU = ['serie', 'repetition', 'repos', 'charge', 'plaque', 'disques', 'reserve', 'composes', 'isometrique', 'duo', 'recuperation', 'courbature', 'lest', 'chargeTotale', 'max'];
export const terme = (cle, autre) => h('button', { type: 'button', class: 'terme', onclick: () => feuille({ titre: MOTS[cle][1], texte: MOTS[cle][2] }) }, autre || MOTS[cle][0]);
