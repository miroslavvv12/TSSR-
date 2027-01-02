// Ce que le catalogue ne dit pas : matériel de chaque exercice, grands mouvements, et ordre de tirage selon le matériel préféré.

// Poids de la barre vide. Réglable exercice par exercice (« Ta machine »).
export const BARRES = { dcouche: 20, ddecline: 20, rowbarre: 20, sdt: 20, dmil: 20, squatbarre: 20, frontsquat: 20, roumain: 20, goodm: 20, hipbarre: 20, cbarre: 10, barrefront: 10, rowmenton: 10 };

// Mouvements qui font travailler plusieurs articulations : ce sont eux qui portent la force.
export const GRANDS = ['dcouche', 'dcouchehalt', 'dincline', 'ddecline', 'devassis', 'devserre', 'dips', 'traction', 'chinup', 'dipslest', 'tractionlest', 'chinuplest', 'tirvert', 'tirage', 'tirbas', 'rowbarre', 'rowhalt', 'tbar', 'sdt', 'dmil', 'dhalt', 'squatbarre', 'frontsquat', 'hack', 'beltsquat', 'presse', 'pressehaut', 'roumain', 'hipbarre', 'hipmachine'];

// Matériel qu'on peut avoir chez soi, et exercices qui le demandent.
export const MATERIEL = { halteres: 'Haltères', banc: 'Banc', barre: 'Barre et disques', cage: 'Cage à squat', traction: 'Barre de traction', velo: 'Vélo d\'appartement', corde: 'Corde à sauter' };
const H = ['elevavant', 'scaption', 'curltable', 'poignetflex', 'poignetext', 'goblet', 'rowhalt', 'shrugs', 'dhalt', 'arnold', 'lateral', 'oiseau', 'chalt', 'cconc', 'extnuque', 'kickback', 'farmer', 'fentehalt'];
const HB = ['dcouchehalt', 'dincline', 'ecarthalt', 'pullover', 'cincline'], B = ['cbarre', 'rowbarre', 'roumain', 'sdt', 'rowmenton', 'goodm'];
export const BESOINS = Object.fromEntries([...H.map(i => [i, ['halteres']]), ...HB.map(i => [i, ['halteres', 'banc']]), ...B.map(i => [i, ['barre']]), ['dcouche', ['barre', 'banc', 'cage']], ['barrefront', ['barre', 'banc']], ['hipbarre', ['barre', 'banc']],
  ['squatbarre', ['barre', 'cage']], ['frontsquat', ['barre', 'cage']], ['dmil', ['barre', 'cage']], ['traction', ['traction']], ['chinup', ['traction']], ['relevesusp', ['traction']], ['velofixe', ['velo']], ['corde', ['corde']]]);

// Ordre de tirage. Les deux premiers possibles reviennent à chaque séance, les suivants tournent.
// « machines » sert quand rien n'est à éviter pour l'épaule ; sinon, l'ordre du catalogue, plus doux, est gardé.
export const PREFERENCES = { machines: 'Machines et poulies', mixte: 'Un peu de tout', libres: 'Barres et haltères' };
export const ORDRE = {
  machines: { pecs: ['devassis', 'pecdeck', 'devserre', 'visavis', 'develast'], dos: ['tirvert', 'tirage', 'tirbas', 'facepull', 'tirelast'], epaules: ['dhalt', 'lateral', 'facepull', 'scaption', 'rotelast'], biceps: ['biceps', 'curlpoulie', 'marteau', 'curlelast'], triceps: ['tricorde', 'triceps', 'trielast', 'tri1bras'],
    cuisses: ['presse', 'legext', 'hack', 'goblet'], ischios: ['legcurl', 'legcurlall', 'legcurl1'], fessiers: ['hipmachine', 'abduc', 'kickpoulie', 'pressehaut'], mollets: ['molletmach', 'molletassis', 'mollets'], abdos: ['crunchmach', 'planche', 'pallof', 'gainlat'] },
  mixte: { pecs: ['dcouche', 'visavis', 'dincline', 'pecdeck', 'devassis', 'dips', 'dcouchehalt'], dos: ['tirvert', 'rowbarre', 'tirage', 'traction', 'rowhalt', 'tirbas'], epaules: ['dhalt', 'lateral', 'facepull', 'dmil', 'oiseau'], biceps: ['cbarre', 'curlpoulie', 'marteau', 'cincline'], triceps: ['tricorde', 'extnuque', 'triceps', 'barrefront'],
    cuisses: ['squatbarre', 'presse', 'legext', 'fentehalt', 'hack', 'goblet'], ischios: ['roumain', 'legcurl', 'legcurlall', 'legcurl1'], fessiers: ['hipbarre', 'abduc', 'hipmachine', 'kickpoulie'], mollets: ['molletmach', 'molletassis', 'mollets'], abdos: ['crunchmach', 'relevesusp', 'planche', 'abwheel', 'pallof'] },
  libres: { pecs: ['dcouche', 'dincline', 'dcouchehalt', 'dips', 'ecarthalt', 'pompes'], dos: ['traction', 'rowbarre', 'rowhalt', 'chinup', 'tbar', 'sdt'], epaules: ['dmil', 'lateral', 'oiseau', 'dhalt', 'arnold'], biceps: ['cbarre', 'cincline', 'chalt', 'cconc'], triceps: ['barrefront', 'extnuque', 'dipsbanc', 'kickback'],
    cuisses: ['squatbarre', 'fentehalt', 'frontsquat', 'goblet', 'bulgare'], ischios: ['roumain', 'goodm', 'glisse', 'pontloin'], fessiers: ['hipbarre', 'pont1', 'pont'], mollets: ['molletdebout', 'mollet1'], abdos: ['relevesusp', 'abwheel', 'planche', 'gainlat'] },
};
