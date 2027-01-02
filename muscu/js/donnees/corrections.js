// Corrections apportées à donnees.js, qui reste intact. Chaque correction dit pourquoi.
// Aucun niveau de risque (haut, bras, risque) n'est modifié ici.
import { EXOS, SALLE, ALIMENTS, MOTS, INTERDITS, COURSES } from './donnees.js';
import { BARRES, BESOINS, GRANDS } from './preferences.js';

// 1. Tout se fait à la salle, sans élastique ni petit matériel à la maison.
//    Les exercices à l'élastique passent à la poulie : même geste, et une charge qui peut enfin progresser.
//    rmax : pour les petits muscles de l'épaule, on gagne d'abord des répétitions, puis une plaque. Une plaque de plus
//    représente parfois le double de la charge, loin des 2 à 10 % conseillés (ACSM, Progression models, 2009).
const POULIE = {
  rotelast: { n: 'Rotation externe à la poulie', m: 'kg', k: 2.5, p: 2.5, r: 12, rmax: 20, t: 'Poulie à hauteur du coude, côté opposé au bras qui travaille. Coude collé au corps avec une serviette. Petit mouvement lent vers l\'extérieur. Commence avec la plaque la plus légère.' },
  rotintelast: { n: 'Rotation interne à la poulie', m: 'kg', k: 2.5, p: 2.5, r: 12, rmax: 20, t: 'Poulie à hauteur du coude, du même côté que le bras qui travaille. Coude collé au corps avec une serviette. Ramène la main vers le ventre, lentement.' },
  develast: { n: 'Développé debout à la poulie', m: 'kg', k: 5, p: 2.5, t: 'Dos à la poulie, réglée à hauteur des côtes. Pousse devant toi, coudes près du corps, reviens lentement sans passer derrière le buste.' },
  // Le Pallof empêche le buste de tourner : ce sont les abdos qui travaillent, pas les pectoraux.
  pallof: { n: 'Pallof à la poulie, debout', g: ['abdos', 'pecs'], m: 'kg', k: 5, p: 2.5, t: 'Poulie sur le côté, mains jointes contre le ventre. Tends les bras devant toi, tiens 2 secondes, reviens. Le buste ne tourne pas.' },
  tirelast: { n: 'Tirage à la corde, assis', m: 'kg', k: 7.5, p: 2.5, t: 'Poulie à hauteur du nombril, corde dans les mains. Ramène les coudes le long des côtes, reviens lentement sans tendre les bras.' },
  curlelast: { n: 'Curl à la corde, poulie basse', m: 'kg', k: 5, p: 2.5, r: 12, t: 'Pouces vers le haut, coudes collés aux côtes. Monte en 2 secondes, redescends en 3, sans tendre le coude à fond.' },
  trielast: { n: 'Triceps à la poulie, paumes vers le haut', m: 'kg', k: 5, p: 2.5, r: 12, t: 'Barre courte, paumes vers le plafond, coudes collés au corps. Tends les bras vers le bas, remonte lentement.' },
};
// Sans équivalent à la poulie : proposés seulement si des élastiques sont disponibles (réglage, désactivé au départ).
const ELASTIQUE = ['omoelast', 'paschasse'];

const AUTRES = {
  elevavant: { rmax: 20 }, scaption: { rmax: 20 },
  // Relever la pointe du pied travaille l'avant du tibia, pas le mollet : gardé, mais jamais comme exercice de base.
  tibia: { apoint: 1, t: 'Dos au mur, talons à un pied du mur. Relève les pointes de pieds, redescends lentement. Travaille l\'avant du tibia, qui équilibre le mollet.' },
  // Mêmes gestes à la maison avec une bouteille d'eau : 1 litre pèse 1 kg.
  pronosup: { bouteille: 1 },
};

// 1 bis. Tractions et dips lestés : la suite logique quand on dépasse une dizaine de répétitions. Même geste, avec un disque à la ceinture.
//    La charge notée est celle du disque ; le poids du corps s'ajoute dans les calculs (lest).
const lest = (id, nom, t) => ({ ...EXOS[id], n: nom, m: 'kg', k: 2.5, p: 2.5, lest: 1, t });
const LESTES = {
  tractionlest: lest('traction', 'Tractions lestées', 'Ceinture de lest ou gilet. Suspendu, tire la poitrine vers la barre, redescends lentement, sans te balancer.'),
  chinuplest: lest('chinup', 'Tractions lestées, paumes vers toi', 'Ceinture de lest ou gilet. Tire le menton au-dessus de la barre, redescends lentement, sans te balancer.'),
  dipslest: lest('dips', 'Dips lestés', 'Ceinture de lest ou gilet. Bras tendus sur les barres, descends jusqu\'à 90° aux coudes, remonte.'),
};
export const LEST = { traction: 'tractionlest', chinup: 'chinuplest', dips: 'dipslest' };
// La version plus difficile, proposée quand il n'y a plus rien à gagner à ajouter des répétitions.
export const SUITE = { ...LEST, pompemur: 'pompes', pont: 'pont1', squat: 'goblet', fente: 'fentehalt', bulgare: 'fentehalt', molletdebout: 'mollet1', molletchaise: 'molletdebout', crunch: 'crunchmach', deadbug: 'planche' };

// Ce que chaque exercice demande. Sans rien à la maison, seuls le sol, un mur, une chaise ou une table servent.
const PAS_A_LA_MAISON = [...SALLE, ...Object.keys(POULIE), 'elevavant', 'scaption', 'curltable', 'poignetflex', 'poignetext', 'goblet', 'velofixe',
  'dcouchehalt', 'dincline', 'ecarthalt', 'pullover', 'rowhalt', 'shrugs', 'dhalt', 'arnold', 'lateral', 'oiseau', 'chalt', 'cincline', 'cconc', 'extnuque', 'kickback', 'farmer', 'abwheel', 'fentehalt', 'corde', 'tractionlest', 'chinuplest', 'dipslest'];

// Gestes à apprendre avant de charger : proposés d'office à partir du niveau Régulier (2) ou Confirmé (3).
const GESTES = { 2: ['dcouche', 'dincline', 'ddecline', 'ecarthalt', 'visavis', 'pullover', 'dips', 'traction', 'chinup', 'dipslest', 'tractionlest', 'chinuplest', 'rowbarre', 'tbar', 'dmil', 'arnold', 'oiseau', 'cincline', 'dipsbanc', 'extnuque', 'barrefront', 'relevesusp', 'abwheel', 'squatbarre', 'roumain'], 3: ['sdt', 'frontsquat', 'goodm', 'rowmenton'] };
const tech = id => GESTES[3].includes(id) ? { tech: 3 } : GESTES[2].includes(id) ? { tech: 2 } : {};

// 1 ter. Courir dehors n'était pas dans la liste : seulement « Course sur tapis ». dehors : ne se mélange jamais à une séance proposée à la salle ou à la maison.
const DEHORS = { courir: { n: 'Course à pied', g: ['cardio', 'cuisses', 'mollets'], m: 'temps', dehors: 1, t: 'Cours lentement : tu dois pouvoir parler. Petits pas, buste droit, épaules basses, bras souples.' } };

export const CATALOGUE = Object.fromEntries(Object.entries({ ...EXOS, ...LESTES, ...DEHORS }).map(([id, e]) => [id, {
  ...e, ...tech(id), ...(BARRES[id] ? { barre: BARRES[id] } : {}), ...(GRANDS.includes(id) ? { grand: 1 } : {}), ...(BESOINS[id] ? { besoin: BESOINS[id] } : {}), ...POULIE[id], ...AUTRES[id], salle: PAS_A_LA_MAISON.includes(id), ...(ELASTIQUE.includes(id) ? { elastique: 1 } : {}),
}]));

// 2. Bloc solidité sans élastique : « Serrer les omoplates » est remplacé par « Omoplates dans les poches »,
//    déjà prévu sans matériel. Il ne peut plus faire doublon avec une séance de dos.
export const PAIRES_SOLIDITE = [['rotelast', 'omoplates'], ['rotintelast', 'scaption']];

// 3. Avertissement à l'ajout d'un exercice : INTERDITS laissait passer 28 exercices à risque du fichier,
//    et avertissait pour deux exercices autorisés (pompes contre un mur, elliptique mains posées).
const EN_PLUS = /d[ée]velopp[ée] (inclin|d[ée]clin|[ée]paules?|arnold|debout [àa] la barre)|arnold|rowing|t.?bar|pull.?over|[ée]cart[ée]s?|haussement|shrug|oiseau|reverse fly|face.?pull|upright|curl (?:[àa] la barre|aux? halt|inclin|concentr)|au.dessus de la t[êe]te|barre au front|skull|kick.?back|fermier|farmer|gainage lat|suspend|roue abdo|ab.?wheel|squat avant|front.?squat|good.?morning|corde [àa] sauter|v[ée]lo de route|muscle.?up|snatch|clean|thruster/i;
const PERMIS = /contre (?:un|le) mur|mains pos[ée]es/i;
export const alerteNom = nom => !PERMIS.test(nom) && (INTERDITS.test(nom) || EN_PLUS.test(nom));

// 4. Aliments. Ce qui est mangé est compté cuit : il manquait les valeurs cuites de la viande, du poisson, de la semoule
//    et du quinoa. Source des valeurs ajoutées : table Ciqual 2025 de l'Anses.
const CUITS = [
  ['dindecuite', 'Escalope de dinde, cuite', 124, 28.5, 0, 1.1, 120, 'escalope', 'Viande et poisson'],
  ['steak5cuit', 'Steak haché 5 %, cuit', 155, 25.5, 0, 5.9, 95, 'steak', 'Viande et poisson'],
  ['steak15cuit', 'Steak haché 15 %, cuit', 239, 23.6, 0, 16.1, 90, 'steak', 'Viande et poisson'],
  ['colincuit', 'Colin, cuit', 98, 24.4, 0, 0.2, 80, 'tranche', 'Viande et poisson'],
  ['cabillaudcuit', 'Cabillaud, cuit', 100, 23.3, 0, 0.8, 105, 'filet', 'Viande et poisson'],
  ['saumoncuit', 'Saumon, cuit', 205, 23.2, 0.6, 12.2, 105, 'pavé', 'Viande et poisson'],
  ['semoulecuite', 'Semoule, cuite', 164, 5.8, 31, 0.9, 180, 'portion', 'Féculents'],
  ['quinoacuit', 'Quinoa, cuit', 149, 4.7, 27.9, 1.1, 180, 'portion', 'Féculents'],
  ['gateau', 'Gâteau au chocolat', 445, 5.9, 51, 24, 80, 'part', 'Gras et sucré'],
];
// Compléments. Les valeurs changent selon le goût et le lot : l'appli le dit et laisse recopier l'étiquette.
// Créatine : l'étiquette donne 0 à 12 kcal pour 3 g, selon la marque. Rien qui change une journée.
const COMPLEMENTS = [
  ['wheynut', 'Whey native Nutrimuscle', 373, 85.5, 5.5, 1, 30, 'dose', 'Boissons'],
  ['wheymp', 'Impact Whey MyProtein', 381, 75, 5.9, 6.3, 25, 'dose', 'Boissons'],
  ['creatine', 'Créatine', 0, 0, 0, 0, 3, 'dose', 'Boissons'],
];
export const NEUFS_5 = { exos: Object.keys(LESTES), aliments: COMPLEMENTS.map(a => a[0]) };
// Et avec le format 7.
export const NEUFS_7 = { exos: Object.keys(DEHORS) };
const CHANGES = {
  // Une moitié servait de portion : « un avocat » et « un concombre » comptaient pour la moitié.
  // Avocat : 136 g de chair pour un fruit moyen (USDA), et 203 kcal pour 100 g (Ciqual 2025).
  avocat: a => ['avocat', 'Avocat', 203, 1.6, 0, 20.6, 136, 'avocat', a[8]],
  concombre: a => [...a.slice(0, 6), 300, 'concombre', a[8]],
  biere: a => [...a.slice(0, 7), 'verre', a[8]],   // « un demi » reste compris comme une bière de 25 cl
};
export const LISTE_ALIMENTS = [...ALIMENTS.map(a => CHANGES[a[0]] ? CHANGES[a[0]](a) : a), ...CUITS, ...COMPLEMENTS];

// Le même aliment, cru et cuit : un toucher passe de l'un à l'autre.
export const CRU_CUIT = [['poulet', 'pouletcuit'], ['dinde', 'dindecuite'], ['steak5', 'steak5cuit'], ['steak15', 'steak15cuit'], ['colin', 'colincuit'], ['cabillaud', 'cabillaudcuit'], ['saumon', 'saumoncuit'], ['riz', 'rizcuit'], ['pates', 'patescuites'], ['lentilles', 'lentillescuites'], ['semoule', 'semoulecuite'], ['quinoa', 'quinoacuit']];

export const LISTE_MOTS = {
  ...MOTS,
  'dinde': 'dindecuite', 'escalope': 'dindecuite', 'escalope de dinde': 'dindecuite', 'steak': 'steak15cuit', 'steak haché': 'steak15cuit', 'steak haché 5 %': 'steak5cuit', 'steak 5 %': 'steak5cuit', 'steak haché 15 %': 'steak15cuit',
  'colin': 'colincuit', 'cabillaud': 'cabillaudcuit', 'poisson': 'cabillaudcuit', 'saumon': 'saumoncuit', 'semoule': 'semoulecuite', 'couscous': 'semoulecuite', 'quinoa': 'quinoacuit',
  'gâteau': 'gateau', 'gâteau au chocolat': 'gateau', 'filet de poulet': 'pouletcuit', 'escalope de poulet': 'pouletcuit', 'flocons d\'avoine': 'avoine', 'fromage blanc 0 %': 'fb0', 'fromage blanc 3 %': 'fb3', 'whey': 'whey', 'protéine en poudre': 'whey', 'nutrimuscle': 'wheynut', 'whey nutrimuscle': 'wheynut', 'whey native': 'wheynut', 'protéine nutrimuscle': 'wheynut', 'myprotein': 'wheymp', 'whey myprotein': 'wheymp', 'impact whey': 'wheymp', 'protéine myprotein': 'wheymp', 'créatine': 'creatine', 'créatine monohydrate': 'creatine',
  'courgette': 'courgette', 'épinards': 'epinards', 'chou-fleur': 'choufleur', 'concombre': 'concombre', 'champignons': 'champignon', 'poivron': 'poivron', 'oignon': 'oignon', 'maïs': 'mais', 'raisin': 'raisin', 'fruits rouges': 'rouges', 'pois chiches': 'poischiches',
  'amandes': 'amande', 'noix': 'noix', 'beurre de cacahuète': 'cacahuete', 'moutarde': 'moutarde', 'pâte à tartiner': 'tartiner', 'nutella': 'tartiner', 'confiture': 'confiture', 'miel': 'miel', 'sucre': 'sucre', 'huile d\'olive': 'huile', 'huile de colza': 'huile',
  'lardons': 'lardons', 'merguez': 'merguez', 'saucisson': 'saucisson', 'tofu': 'tofu', 'poisson pané': 'pane', 'lait de soja': 'soja', 'mozzarella': 'mozza', 'feta': 'feta', 'patate': 'pdt', 'pomme de terre': 'pdt', 'omelette': 'oeuf', 'demi de bière': 'biere', 'coca light': 'sodazero', 'haricots verts': 'hv',
};
// « haricots » seul menait aux haricots verts : des haricots rouges ou blancs en ont trois à quatre fois plus de calories.
delete LISTE_MOTS.haricots;

// 5. Courses : l'huile n'était dans aucune liste alors que les repas en demandent 155 g par semaine, et il manquait 750 g de pommes
//    sur quatre semaines. Un litre d'huile couvre environ six semaines. Prix relevé en promotion en 2026 : 2,65 € le litre de colza.
export const LISTE_COURSES = [
  ...COURSES.map(c => c[1] === 'Pommes' ? [c[0], c[1], c[2], c[3], [1, 1, 1, 2]] : c),
  ['Épicerie', 'Huile de colza', '1 litre', 3.0, [0, 1, 0, 0]],
];
// Aliment correspondant et grammes dans un paquet, pour calculer ce que la liste donne à manger.
export const NUTRITION_COURSES = {
  'Filets de poulet': ['poulet', 1000], 'Filets de colin d\'Alaska surgelés': ['colin', 1000], 'Steaks hachés 5 % surgelés': ['steak5', 500], 'Œufs': ['oeuf', 660], 'Thon au naturel': ['thon', 112], 'Sardines à l\'huile d\'olive': ['sardines', 95],
  'Fromage blanc nature 3 %': ['fb3', 1000], 'Flocons d\'avoine': ['avoine', 500], 'Pain complet tranché': ['paincomplet', 800], 'Riz long grain': ['riz', 1000], 'Lentilles vertes sèches': ['lentilles', 500], 'Pommes de terre': ['pdt', 2000],
  'Brocolis surgelés': ['brocoli', 1000], 'Haricots verts surgelés': ['hv', 1000], 'Légumes pour ratatouille surgelés': ['rata', 1000], 'Légumes pour potage surgelés': ['potage', 1000], 'Carottes': ['carotte', 1000], 'Oignons': ['oignon', 500], 'Pommes': ['pomme', 1150], 'Bananes': ['banane', 800], 'Amandes non salées': ['amande', 200], 'Huile de colza': ['huile', 920],
};
