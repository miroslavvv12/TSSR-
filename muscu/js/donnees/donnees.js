// Données de départ de l'appli : niveaux, exercices, séances prêtes, aliments, idées de repas, courses.
// Aucune information personnelle dans ce fichier : il peut aller dans un dépôt public.

// Niveaux d'entraînement, choisis par l'utilisateur. Aucune date, aucune semaine.
// reserve : répétitions qu'on garde sous le pied. repos : secondes entre deux séries.
export const NIVEAUX = [
  { n: 'Reprise', series: 2, min: 12, max: 15, reserve: 4, repos: 90 },
  { n: 'Régulier', series: 3, min: 12, max: 15, reserve: 3, repos: 90 },
  { n: 'Confirmé', series: 3, min: 10, max: 12, reserve: 2, repos: 120 },
  { n: 'Avancé', series: 3, min: 8, max: 12, reserve: 2, repos: 120 },
];

// g : muscles, du principal au secondaire
// m : kg (charge + répétitions), reps (sans poids), temps (chrono), iso (guidé : 5 x 10 secondes par bloc)
// k : charge de départ, p : pas d'une plaque, r : répétitions fixes, u:'s' : la série se tient en secondes
// bras:1 : sans charge ou très léger, l'épaule travaille un peu (mode doux)
// haut:1 : avec charge, coudes près du corps et sous la ligne des épaules. Demande un accord médical si l'épaule est instable
const DG = [['Bras droit', ''], ['Bras gauche', '']], T2 = [['Premier tour', ''], ['Deuxième tour', '']];
export const EXOS = {
  // ---- Pectoraux
  devassis: { n: 'Développé assis à la machine', g: ['pecs', 'triceps'], m: 'kg', k: 5, p: 2.5, r: 15, haut: 1, f: 'devassis', t: 'Poignées au niveau du bas de la poitrine. Arrête-toi quand les coudes arrivent au niveau du buste, jamais derrière.' },
  devserre: { n: 'Développé assis, prise serrée', g: ['pecs', 'triceps'], m: 'kg', k: 5, p: 2.5, r: 12, haut: 1, f: 'devassis', t: 'Paumes face à face, coudes qui frottent les côtes. Pousse droit devant, sous la ligne des épaules.' },
  develast: { n: 'Développé à l\'élastique', g: ['pecs'], m: 'reps', r: 15, haut: 1, f: 'develast', t: 'Élastique fixé derrière toi à hauteur des côtes. Pousse devant toi, coudes près du corps, reviens lentement sans passer derrière le buste.' },
  pompemur: { n: 'Pompes contre le mur', g: ['pecs', 'triceps'], m: 'reps', r: 10, haut: 1, f: 'pompemur', t: 'Debout à un pas du mur, mains à hauteur de la poitrine, coudes près du corps. Petite descente, sans chercher à toucher le mur.' },
  pallof: { n: 'Pallof, debout', g: ['pecs', 'abdos'], m: 'reps', r: 10, cote: 'par côté', haut: 1, f: 'develast', t: 'Élastique sur le côté, mains jointes contre le ventre. Tends les bras devant toi, tiens 2 secondes, reviens. Le buste ne tourne pas.' },
  paumes: { n: 'Paumes l\'une contre l\'autre', g: ['pecs'], m: 'iso', blocs: T2, bras: 1, f: 'paumes', t: 'Assis, coudes contre les côtes, mains devant le ventre. Pousse les paumes l\'une contre l\'autre, force 3 sur 10.' },
  coussin: { n: 'Écraser un coussin', g: ['pecs'], m: 'iso', blocs: T2, bras: 1, f: 'paumes', t: 'Un coussin entre les avant-bras, coudes contre les côtes. Serre doucement, sans hausser les épaules.' },
  isoavant: { n: 'Poing contre le mur', g: ['pecs', 'epaules'], m: 'iso', blocs: DG, bras: 1, f: 'isoavant', t: 'Face au mur, coude plié à 90° contre les côtes. Pousse le poing tout droit dans le mur, force 2 à 3 sur 10.' },
  isoint: { n: 'Pousser vers l\'intérieur', g: ['epaules', 'pecs'], m: 'iso', blocs: DG, bras: 1, f: 'rotint', t: 'Dans l\'encadrement d\'une porte, coude au corps avec une petite serviette. Pousse la paume contre le montant, vers le ventre.' },
  // ---- Dos
  tirage: { n: 'Tirage horizontal assis', g: ['dos', 'biceps'], m: 'kg', k: 10, p: 2.5, r: 15, haut: 1, f: 'tirage', t: 'Poitrine en appui, paumes face à face, coudes près du corps. Garde les coudes un peu pliés au retour : la machine ne doit jamais tirer sur ton bras.' },
  tirelast: { n: 'Tirage à l\'élastique, assis', g: ['dos', 'epaules'], m: 'reps', r: 15, haut: 1, f: 'tirage', t: 'Élastique devant toi à hauteur du nombril. Ramène les coudes le long des côtes, reviens lentement sans tendre les bras.' },
  tirbas: { n: 'Tirage poulie basse, prise serrée', g: ['dos', 'biceps'], m: 'kg', k: 10, p: 2.5, r: 12, haut: 1, f: 'tirage', t: 'Dos droit, tire la poignée vers le nombril. Arrête le retour avant que les bras soient tendus.' },
  omoelast: { n: 'Serrer les omoplates, élastique', g: ['dos', 'epaules'], m: 'reps', r: 15, haut: 1, f: 'paumes', t: 'Coudes au corps, élastique léger entre les mains. Écarte un peu les mains en serrant les omoplates, reviens lentement.' },
  omoplates: { n: 'Omoplates dans les poches', g: ['dos', 'epaules'], m: 'iso', blocs: T2, bras: 1, f: 'omoplates', t: 'Assis, mains sur les cuisses. Recule et descends doucement les omoplates, comme pour les glisser dans tes poches arrière.' },
  isoarr: { n: 'Coude contre le mur', g: ['dos', 'epaules'], m: 'iso', blocs: DG, bras: 1, f: 'isoarr', t: 'Dos au mur, coude plié contre le corps. Pousse le coude vers l\'arrière dans le mur, force 2 à 3 sur 10.' },
  superman: { n: 'Dos à plat ventre, bras le long du corps', g: ['dos', 'fessiers'], m: 'reps', r: 10, f: 'superman', t: 'Sur le ventre, bras le long du corps, paumes vers le plafond. Décolle la poitrine de quelques centimètres, tiens 2 secondes.' },
  charniere: { n: 'Charnière de hanches', g: ['ischios', 'dos', 'fessiers'], m: 'reps', r: 12, f: 'charniere', t: 'Debout, bras croisés, genoux souples. Recule les fesses en gardant le dos plat, puis remonte en serrant les fesses. Sans poids.' },
  // ---- Épaules
  rotelast: { n: 'Rotation externe à l\'élastique', g: ['epaules'], m: 'reps', r: 15, cote: 'par bras', haut: 1, f: 'rotext', t: 'Coude collé au corps avec une serviette. Petit mouvement lent vers l\'extérieur.' },
  rotintelast: { n: 'Rotation interne à l\'élastique', g: ['epaules', 'pecs'], m: 'reps', r: 15, cote: 'par bras', haut: 1, f: 'rotint', t: 'Coude collé au corps avec une serviette. Ramène la main vers le ventre, lentement.' },
  elevavant: { n: 'Élévation avant, demi-hauteur', g: ['epaules'], m: 'kg', k: 1, p: 1, r: 12, haut: 1, f: 'elevavant', t: 'Pouce vers le haut, monte le bras devant toi jusqu\'à mi-hauteur. Arrête-toi bien avant la ligne des épaules.' },
  scaption: { n: 'Élévation en V, demi-hauteur', g: ['epaules'], m: 'kg', k: 1, p: 1, r: 12, haut: 1, f: 'elevavant', t: 'Pouces vers le haut, bras légèrement ouverts en V devant toi, jamais sur les côtés. Mi-hauteur seulement.' },
  isoext: { n: 'Pousser vers l\'extérieur', g: ['epaules'], m: 'iso', blocs: DG, bras: 1, f: 'rotext', t: 'Mur à côté de toi, coude à 90° collé au corps, petite serviette entre le coude et les côtes. Pousse le dos de la main contre le mur.' },
  iso: { n: 'Bloc épaules', g: ['epaules'], m: 'iso', bras: 1, prog: 1, f: 'rotext', t: 'Force 2 à 3 sur 10, pas plus. Aucune douleur, aucun glissement. Une petite serviette entre le coude et les côtes.', blocs: [['Vers l\'extérieur, bras droit', 'Dos de la main contre le mur.'], ['Vers l\'extérieur, bras gauche', 'Dos de la main contre le mur.'], ['Vers l\'intérieur, bras droit', 'Paume contre le montant de la porte.'], ['Vers l\'intérieur, bras gauche', 'Paume contre le montant de la porte.'], ['Omoplates', 'Assis, recule et descends doucement les omoplates.']] },
  // ---- Biceps
  biceps: { n: 'Biceps au pupitre', g: ['biceps'], m: 'kg', k: 5, p: 2.5, r: 12, haut: 1, f: 'biceps', t: 'Bras posés sur le support : rien ne pend, rien ne tire sur l\'épaule.' },
  marteau: { n: 'Curl marteau au pupitre', g: ['biceps', 'avantbras'], m: 'kg', k: 4, p: 1, r: 12, haut: 1, f: 'biceps', t: 'Comme au pupitre, mais pouce vers le haut. Ne tends pas le coude à fond en bas.' },
  curlpoulie: { n: 'Curl à la poulie basse', g: ['biceps'], m: 'kg', k: 5, p: 2.5, r: 12, haut: 1, f: 'curl', t: 'Debout, coudes collés aux côtes. Seuls les avant-bras bougent.' },
  curlelast: { n: 'Curl à l\'élastique', g: ['biceps'], m: 'reps', r: 15, haut: 1, f: 'curl', t: 'Élastique sous les pieds, coudes collés aux côtes. Monte en 2 secondes, redescends en 3.' },
  curltable: { n: 'Curl, bras posé sur la table', g: ['biceps'], m: 'kg', k: 1, p: 1, r: 12, cote: 'par bras', bras: 1, f: 'table', t: 'Assis, l\'arrière du bras posé sur la table devant toi. Plie le coude lentement. 2 kg au maximum.' },
  isotable: { n: 'Paumes sous la table', g: ['biceps'], m: 'iso', blocs: T2, bras: 1, f: 'table', t: 'Assis, coudes contre les côtes, paumes sous le plateau. Pousse vers le haut comme pour soulever la table, force 3 sur 10.' },
  isomarteau: { n: 'Pouces sous la table', g: ['biceps', 'avantbras'], m: 'iso', blocs: T2, bras: 1, f: 'table', t: 'Même position, mais poings fermés et pouces en haut. Pousse doucement vers le haut.' },
  isomain: { n: 'Curl bloqué par l\'autre main', g: ['biceps'], m: 'iso', blocs: DG, bras: 1, f: 'paumes', t: 'Coude à 90° contre les côtes. Essaie de monter la main pendant que l\'autre main l\'en empêche.' },
  // ---- Triceps
  triceps: { n: 'Triceps à la poulie', g: ['triceps'], m: 'kg', k: 5, p: 2.5, r: 12, haut: 1, f: 'triceps', t: 'Coudes collés aux côtes. Seuls les avant-bras bougent.' },
  tricorde: { n: 'Triceps à la corde', g: ['triceps'], m: 'kg', k: 5, p: 2.5, r: 12, haut: 1, f: 'triceps', t: 'Coudes collés aux côtes. Écarte un peu la corde en bas, remonte lentement.' },
  trielast: { n: 'Triceps à l\'élastique', g: ['triceps'], m: 'reps', r: 15, haut: 1, f: 'triceps', t: 'Élastique accroché en haut d\'une porte. Coudes collés au corps, tends les bras vers le bas.' },
  tri1bras: { n: 'Triceps à la poulie, un bras', g: ['triceps'], m: 'kg', k: 2.5, p: 2.5, r: 12, cote: 'par bras', haut: 1, f: 'triceps', t: 'Coude collé aux côtes. Retiens bien la remontée : le coude ne quitte pas le corps.' },
  isotribas: { n: 'Pousser la table vers le bas', g: ['triceps'], m: 'iso', blocs: T2, bras: 1, f: 'table', t: 'Assis, coudes contre les côtes, poings sur la table. Appuie vers le bas, force 3 sur 10.' },
  isocuisse: { n: 'Poings sur les cuisses', g: ['triceps'], m: 'iso', blocs: T2, bras: 1, f: 'assis', t: 'Assis bien droit, poings sur les cuisses, coudes près du corps. Appuie vers le bas sans hausser les épaules.' },
  isotrimain: { n: 'Tendre contre l\'autre main', g: ['triceps'], m: 'iso', blocs: DG, bras: 1, f: 'paumes', t: 'Coude à 90° contre les côtes. Essaie de descendre la main pendant que l\'autre, dessous, l\'en empêche.' },
  isotri45: { n: 'Pousser la table, bras plus ouverts', g: ['triceps'], m: 'iso', blocs: T2, bras: 1, f: 'table', t: 'Comme « pousser la table vers le bas », mais assis un peu plus loin : les coudes sont plus ouverts, toujours près du corps.' },
  // ---- Avant-bras
  balle: { n: 'Presser une balle', g: ['avantbras'], m: 'reps', r: 15, cote: 'par main', f: 'table', t: 'Avant-bras posé sur la table. Serre une balle molle ou une serviette roulée 2 secondes, relâche.' },
  poignetflex: { n: 'Flexion du poignet', g: ['avantbras'], m: 'kg', k: 1, p: 1, r: 15, cote: 'par bras', f: 'table', t: 'Avant-bras posé sur la table, paume vers le haut, main dans le vide. Monte et descends juste la main.' },
  poignetext: { n: 'Extension du poignet', g: ['avantbras'], m: 'kg', k: 1, p: 1, r: 15, cote: 'par bras', f: 'table', t: 'Avant-bras posé sur la table, paume vers le bas. Monte le dos de la main, redescends lentement.' },
  pronosup: { n: 'Tourner la main', g: ['avantbras'], m: 'kg', k: 1, p: 1, r: 12, cote: 'par bras', f: 'table', t: 'Avant-bras posé sur la table, une bouteille dans la main. Tourne la paume vers le haut, puis vers le bas, lentement.' },
  // ---- Abdos
  deadbug: { n: 'Dead bug, jambes seules', g: ['abdos'], m: 'reps', r: 6, cote: 'par jambe', f: 'deadbug', t: 'Sur le dos, bras croisés sur la poitrine, cuisses à la verticale. Tends une jambe sans décoller le bas du dos, puis change.' },
  crunch: { n: 'Crunch court', g: ['abdos'], m: 'reps', r: 12, f: 'crunch', t: 'Sur le dos, mains sur le ventre, jamais derrière la tête. Décolle juste les omoplates.' },
  bassin: { n: 'Relevé de bassin', g: ['abdos'], m: 'reps', r: 10, f: 'bassin', t: 'Sur le dos, genoux au-dessus du ventre. Enroule le bassin pour décoller les fesses de quelques centimètres. Bras croisés sur la poitrine.' },
  talons: { n: 'Talons au sol, un par un', g: ['abdos'], m: 'reps', r: 8, cote: 'par jambe', f: 'deadbug', t: 'Sur le dos, cuisses à la verticale. Descends un talon jusqu\'au sol, remonte, change. Le bas du dos reste collé.' },
  ventre: { n: 'Ventre rentré', g: ['abdos'], m: 'reps', u: 's', r: 20, f: 'pontbas', t: 'Sur le dos, pieds à plat. Souffle tout l\'air, rentre le nombril et garde-le rentré en respirant doucement.' },
  battements: { n: 'Petits battements', g: ['abdos'], m: 'reps', u: 's', r: 20, f: 'bassin', t: 'Sur le dos, jambes vers le plafond, bras croisés. Petits battements, sans descendre les jambes trop bas.' },
  // ---- Fessiers
  pont: { n: 'Pont fessier au sol', g: ['fessiers', 'ischios'], m: 'reps', r: 12, f: 'pont', t: 'Sur le dos, pieds à plat. Monte le bassin, serre les fesses 2 secondes, redescends. Bras le long du corps, sans appuyer dessus.', plus: 'Trop facile ? Tiens 5 secondes en haut, puis passe au pont sur une jambe.' },
  abduc: { n: 'Machine abducteurs', g: ['fessiers'], m: 'kg', k: 20, p: 5, r: 15, f: 'abduc', t: 'Assis, écarte les genoux, reviens lentement. Mains sur les cuisses.' },
  hipmachine: { n: 'Hip thrust à la machine', g: ['fessiers', 'ischios'], m: 'kg', k: 20, p: 5, f: 'pont', t: 'Coussin sur les hanches, pieds à plat. Pousse le bassin vers le haut, serre les fesses 1 seconde. Ne tire pas sur les poignées.' },
  pressehaut: { n: 'Presse, pieds hauts', g: ['fessiers', 'cuisses'], m: 'kg', k: 40, p: 5, f: 'presse', t: 'Pieds en haut du plateau, largeur des hanches. Pousse avec les talons.' },
  pont1: { n: 'Pont sur une jambe', g: ['fessiers', 'ischios'], m: 'reps', r: 8, cote: 'par jambe', f: 'pont1', t: 'Comme le pont, une jambe tendue. Le bassin reste bien droit.' },
  ecart: { n: 'Écart de jambe debout', g: ['fessiers'], m: 'reps', r: 12, cote: 'par jambe', f: 'ecart', t: 'Debout près d\'un mur. Écarte une jambe sur le côté sans pencher le buste, reviens lentement.' },
  // ---- Cuisses
  presse: { n: 'Presse à cuisses', g: ['cuisses', 'fessiers'], m: 'kg', k: 40, p: 5, f: 'presse', t: 'Pieds au milieu, largeur des hanches. Descends jusqu\'à environ 90° aux genoux, pousse avec les talons. Ne tends pas les genoux à fond et ne tire pas sur les poignées.' },
  legext: { n: 'Leg extension', g: ['cuisses'], m: 'kg', k: 15, p: 5, f: 'legext', t: 'Tends les jambes en 2 secondes, tiens 1 seconde, redescends en 3 secondes.' },
  squat: { n: 'Squat sur banc', g: ['cuisses', 'fessiers'], m: 'reps', r: 10, f: 'squat', t: 'Bras croisés sur la poitrine. Descends en 3 secondes jusqu\'à toucher le banc, remonte sans t\'asseoir vraiment.', plus: 'Trop facile ? Mets 5 secondes à descendre. Pas d\'haltères dans les mains.' },
  marchepied: { n: 'Montée sur marche', g: ['cuisses', 'fessiers'], m: 'reps', r: 8, cote: 'par jambe', f: 'marchepied', t: 'Marche de 20 cm, à côté d\'un mur. Monte avec la jambe de devant sans te lancer avec l\'autre.' },
  chaise: { n: 'Chaise contre le mur', g: ['cuisses'], m: 'reps', u: 's', r: 30, f: 'chaise', t: 'Dos collé au mur, cuisses presque à l\'horizontale, mains sur les cuisses. Respire.' },
  sumo: { n: 'Squat sumo, sans poids', g: ['cuisses', 'fessiers'], m: 'reps', r: 12, f: 'abduc', t: 'Pieds écartés, pointes vers l\'extérieur, bras croisés. Descends droit, les genoux suivent les pointes de pieds.' },
  adduc: { n: 'Machine adducteurs', g: ['cuisses'], m: 'kg', k: 20, p: 5, r: 15, f: 'abduc', t: 'Assis, serre les genoux, reviens lentement. Mains sur les cuisses.' },
  // ---- Ischios
  legcurl: { n: 'Leg curl assis', g: ['ischios'], m: 'kg', k: 15, p: 5, f: 'legcurl', t: 'Ramène les talons sous le siège en 2 secondes, reviens en 3 secondes. Dos collé au dossier.' },
  pontloin: { n: 'Pont, talons éloignés', g: ['ischios', 'fessiers'], m: 'reps', r: 10, f: 'pont', t: 'Comme le pont, mais les talons plus loin des fesses. Tu dois sentir l\'arrière des cuisses.' },
  legcurl1: { n: 'Leg curl, une jambe', g: ['ischios'], m: 'kg', k: 10, p: 5, r: 10, cote: 'par jambe', f: 'legcurl', t: 'Comme le leg curl assis, une jambe à la fois. Commence par la plus faible.' },
  glisse: { n: 'Leg curl glissé au sol', g: ['ischios'], m: 'reps', r: 8, f: 'pont', t: 'Sur le dos, talons sur une serviette, bassin levé. Fais glisser les talons loin, puis ramène-les. Bras relâchés.' },
  // ---- Mollets
  mollets: { n: 'Mollets à la presse', g: ['mollets'], m: 'kg', k: 30, p: 5, r: 15, f: 'mollets', t: 'Avant des pieds en bas du plateau. Pousse sur les orteils, tiens 1 seconde, redescends doucement.' },
  molletdebout: { n: 'Mollets debout', g: ['mollets'], m: 'reps', r: 15, f: 'molletdebout', t: 'Avant des pieds sur une marche, près d\'un mur. Monte sur la pointe, redescends le talon sous la marche.', plus: 'Trop facile ? Passe sur une jambe.' },
  molletassis: { n: 'Mollets assis à la machine', g: ['mollets'], m: 'kg', k: 15, p: 5, r: 15, f: 'assis', t: 'Genoux sous le coussin. Monte les talons, tiens 1 seconde, redescends lentement.' },
  mollet1: { n: 'Mollets debout, une jambe', g: ['mollets'], m: 'reps', r: 10, cote: 'par jambe', f: 'molletdebout', t: 'Comme les mollets debout, une jambe à la fois, près d\'un mur pour l\'équilibre.' },
  tibia: { n: 'Pointes de pieds relevées', g: ['mollets'], m: 'reps', r: 15, f: 'molletdebout', t: 'Dos au mur, talons à un pied du mur. Relève les pointes de pieds, redescends lentement.' },
  // ---- Cardio
  velo: { n: 'Vélo assis avec dossier', g: ['cardio'], m: 'temps', f: 'velo', t: 'Mains posées sur les cuisses. Tu dois pouvoir parler, mais pas chanter.' },
  tapis: { n: 'Tapis en pente', g: ['cardio'], m: 'temps', f: 'marche', t: 'Marche, pente à 4 ou 5 %, sans t\'accrocher aux barres.' },
  marche: { n: 'Marche', g: ['cardio'], m: 'temps', f: 'marche', t: 'D\'un bon pas. Tu dois pouvoir parler, mais pas chanter.' },
  velofixe: { n: 'Vélo fixe à la maison', g: ['cardio'], m: 'temps', f: 'velo', t: 'Buste droit, sans t\'appuyer sur les bras.' },
};

// ---- Les grands classiques et les variantes
// risque:1 : peut faire sortir une épaule instable. Visible dans le catalogue, jamais proposé d'office,
//            débloqué un par un quand le kiné l'a autorisé. alt : l'exercice conseillé à la place.
Object.assign(EXOS, {
  dcouche: { n: 'Développé couché à la barre', g: ['pecs', 'triceps'], m: 'kg', k: 20, p: 2.5, risque: 1, alt: 'devassis', t: 'Omoplates serrées, pieds au sol. Descends la barre au milieu de la poitrine, coudes à 45° du buste, remonte sans rebond. Toujours avec un pareur ou des sécurités.' },
  dcouchehalt: { n: 'Développé couché aux haltères', g: ['pecs', 'triceps'], m: 'kg', k: 6, p: 2, risque: 1, alt: 'devassis', t: 'Un haltère dans chaque main, descends lentement à hauteur de la poitrine, remonte en rapprochant les haltères.' },
  dincline: { n: 'Développé incliné', g: ['pecs', 'epaules'], m: 'kg', k: 6, p: 2, risque: 1, alt: 'devassis', t: 'Banc à 30°. Descends vers le haut de la poitrine, coudes à 45°, remonte sans verrouiller.' },
  ddecline: { n: 'Développé décliné', g: ['pecs', 'triceps'], m: 'kg', k: 20, p: 2.5, risque: 1, alt: 'devserre', t: 'Banc incliné vers le bas. Descends vers le bas de la poitrine, remonte sans rebond.' },
  ecarthalt: { n: 'Écartés couché aux haltères', g: ['pecs'], m: 'kg', k: 4, p: 1, risque: 1, alt: 'paumes', t: 'Coudes légèrement pliés et fixes. Ouvre les bras lentement, referme en serrant la poitrine.' },
  pecdeck: { n: 'Pec deck (butterfly)', g: ['pecs'], m: 'kg', k: 10, p: 5, risque: 1, alt: 'devserre', t: 'Dos collé au dossier, ferme les bras devant toi, reviens lentement sans passer derrière le buste.' },
  visavis: { n: 'Écartés à la poulie', g: ['pecs'], m: 'kg', k: 5, p: 2.5, risque: 1, alt: 'develast', t: 'Un pas en avant, coudes légèrement pliés. Ramène les mains devant toi, reviens lentement.' },
  pompes: { n: 'Pompes', g: ['pecs', 'triceps', 'abdos'], m: 'reps', r: 8, risque: 1, alt: 'pompemur', t: 'Corps gainé, mains un peu plus larges que les épaules. Descends la poitrine près du sol, remonte.' },
  dips: { n: 'Dips', g: ['pecs', 'triceps'], m: 'reps', r: 6, risque: 1, alt: 'triceps', t: 'Bras tendus sur les barres, descends jusqu\'à 90° aux coudes, remonte.' },
  pullover: { n: 'Pull-over', g: ['pecs', 'dos'], m: 'kg', k: 6, p: 2, risque: 1, alt: 'tirage', t: 'Allongé, un haltère au-dessus de la poitrine. Descends-le derrière la tête, coudes fixes, reviens.' },
  traction: { n: 'Tractions, paumes devant', g: ['dos', 'biceps'], m: 'reps', r: 5, risque: 1, alt: 'tirage', t: 'Suspendu à la barre, tire la poitrine vers la barre, redescends lentement.' },
  chinup: { n: 'Tractions, paumes vers toi', g: ['dos', 'biceps'], m: 'reps', r: 5, risque: 1, alt: 'tirbas', t: 'Mains à largeur d\'épaules, tire le menton au-dessus de la barre, redescends lentement.' },
  tirvert: { n: 'Tirage vertical devant', g: ['dos', 'biceps'], m: 'kg', k: 20, p: 5, risque: 1, alt: 'tirage', t: 'Cuisses calées. Tire la barre vers le haut de la poitrine, jamais derrière la nuque, remonte lentement.' },
  rowbarre: { n: 'Rowing penché à la barre', g: ['dos', 'biceps'], m: 'kg', k: 20, p: 2.5, risque: 1, alt: 'tirage', t: 'Dos plat penché à 45°. Tire la barre vers le nombril, redescends lentement.' },
  rowhalt: { n: 'Rowing haltère, un bras', g: ['dos', 'biceps'], m: 'kg', k: 8, p: 2, cote: 'par bras', risque: 1, alt: 'tirage', t: 'Une main en appui sur le banc, dos plat. Tire l\'haltère vers la hanche, redescends lentement.' },
  tbar: { n: 'Rowing T-bar', g: ['dos'], m: 'kg', k: 15, p: 5, risque: 1, alt: 'tirage', t: 'Poitrine en appui si la machine le permet. Tire vers le ventre, contrôle la descente.' },
  sdt: { n: 'Soulevé de terre', g: ['dos', 'ischios', 'fessiers'], m: 'kg', k: 30, p: 5, r: 6, risque: 1, alt: 'charniere', t: 'Barre contre les tibias, dos plat. Pousse le sol avec les pieds, tends les hanches, repose en contrôlant.' },
  shrugs: { n: 'Haussements d\'épaules', g: ['dos'], m: 'kg', k: 8, p: 2, risque: 1, alt: 'omoplates', t: 'Haltères le long du corps. Monte les épaules vers les oreilles, tiens 1 seconde, redescends.' },
  lomb45: { n: 'Extension lombaire au banc', g: ['dos', 'fessiers'], m: 'reps', r: 12, t: 'Hanches sur le coussin, bras croisés sur la poitrine. Descends dos plat, remonte jusqu\'à l\'alignement, sans cambrer.' },
  dmil: { n: 'Développé militaire', g: ['epaules', 'triceps'], m: 'kg', k: 15, p: 2.5, risque: 1, alt: 'elevavant', t: 'Barre au niveau des clavicules, pousse au-dessus de la tête, redescends lentement. Abdos serrés.' },
  dhalt: { n: 'Développé épaules aux haltères', g: ['epaules', 'triceps'], m: 'kg', k: 5, p: 1, risque: 1, alt: 'elevavant', t: 'Assis avec dossier, haltères à hauteur des oreilles, pousse vers le haut, redescends lentement.' },
  arnold: { n: 'Développé Arnold', g: ['epaules'], m: 'kg', k: 5, p: 1, risque: 1, alt: 'elevavant', t: 'Départ paumes vers toi devant les épaules, tourne les paumes vers l\'avant en poussant vers le haut.' },
  lateral: { n: 'Élévations latérales', g: ['epaules'], m: 'kg', k: 3, p: 1, risque: 1, alt: 'scaption', t: 'Coudes légèrement pliés, monte les bras sur les côtés jusqu\'à l\'horizontale, redescends lentement.' },
  oiseau: { n: 'Oiseau, buste penché', g: ['epaules', 'dos'], m: 'kg', k: 2, p: 1, risque: 1, alt: 'omoelast', t: 'Buste penché, dos plat. Écarte les bras sur les côtés en serrant les omoplates.' },
  facepull: { n: 'Face pull', g: ['epaules', 'dos'], m: 'kg', k: 5, p: 2.5, risque: 1, alt: 'rotelast', t: 'Poulie à hauteur du visage. Tire la corde vers le front, coudes hauts, mains qui s\'écartent.' },
  rowmenton: { n: 'Rowing menton', g: ['epaules'], m: 'kg', k: 10, p: 2.5, risque: 1, alt: 'scaption', t: 'Barre devant toi, monte les coudes jusqu\'à hauteur des épaules, redescends lentement.' },
  cbarre: { n: 'Curl à la barre', g: ['biceps'], m: 'kg', k: 10, p: 2.5, risque: 1, alt: 'biceps', t: 'Debout, coudes près du corps. Monte la barre sans balancer le buste, redescends en 3 secondes.' },
  chalt: { n: 'Curl aux haltères', g: ['biceps'], m: 'kg', k: 5, p: 1, cote: 'par bras', risque: 1, alt: 'curltable', t: 'Debout ou assis, tourne la paume vers le haut en montant, redescends lentement.' },
  cincline: { n: 'Curl incliné', g: ['biceps'], m: 'kg', k: 4, p: 1, risque: 1, alt: 'biceps', t: 'Assis sur un banc incliné, bras qui pendent. Monte sans avancer les coudes.' },
  cconc: { n: 'Curl concentré', g: ['biceps'], m: 'kg', k: 4, p: 1, cote: 'par bras', risque: 1, alt: 'curltable', t: 'Assis, coude calé contre l\'intérieur de la cuisse. Monte lentement, redescends sans tendre à fond.' },
  dipsbanc: { n: 'Dips sur banc', g: ['triceps'], m: 'reps', r: 10, risque: 1, alt: 'triceps', t: 'Mains sur le banc derrière toi, descends les fesses près du banc, remonte en tendant les bras.' },
  extnuque: { n: 'Extension au-dessus de la tête', g: ['triceps'], m: 'kg', k: 5, p: 1, risque: 1, alt: 'tricorde', t: 'Haltère tenu à deux mains derrière la tête, coudes serrés. Tends les bras, redescends lentement.' },
  barrefront: { n: 'Barre au front', g: ['triceps'], m: 'kg', k: 10, p: 2.5, risque: 1, alt: 'triceps', t: 'Allongé, bras verticaux. Plie seulement les coudes pour descendre la barre vers le front, remonte.' },
  kickback: { n: 'Kickback', g: ['triceps'], m: 'kg', k: 3, p: 1, cote: 'par bras', risque: 1, alt: 'tri1bras', t: 'Buste penché, coude le long du corps. Tends l\'avant-bras vers l\'arrière, reviens lentement.' },
  farmer: { n: 'Marche du fermier', g: ['avantbras', 'dos'], m: 'kg', k: 10, p: 2, r: 30, risque: 1, alt: 'balle', t: 'Un haltère lourd dans chaque main, marche droit 30 pas, épaules basses.' },
  planche: { n: 'Planche', g: ['abdos'], m: 'reps', u: 's', r: 20, risque: 1, alt: 'deadbug', t: 'Appui sur les avant-bras, corps droit, fesses et abdos serrés.' },
  gainlat: { n: 'Gainage latéral', g: ['abdos'], m: 'reps', u: 's', r: 15, cote: 'par côté', risque: 1, alt: 'talons', t: 'Sur un avant-bras, corps droit de profil, hanches hautes.' },
  relevesusp: { n: 'Relevé de jambes suspendu', g: ['abdos'], m: 'reps', r: 8, risque: 1, alt: 'bassin', t: 'Suspendu à la barre, monte les genoux vers la poitrine, redescends sans balancer.' },
  abwheel: { n: 'Roue abdominale', g: ['abdos'], m: 'reps', r: 6, risque: 1, alt: 'talons', t: 'À genoux, avance la roue en gardant le dos plat, reviens avec les abdos.' },
  mountain: { n: 'Mountain climbers', g: ['abdos', 'cardio'], m: 'reps', u: 's', r: 20, risque: 1, alt: 'battements', t: 'Position de pompe, ramène un genou puis l\'autre vers la poitrine, rapidement.' },
  crunchmach: { n: 'Crunch à la machine', g: ['abdos'], m: 'kg', k: 10, p: 5, r: 15, haut: 1, t: 'Mains sur la poitrine si la machine le permet. Enroule le buste vers l\'avant, reviens lentement.' },
  rotbuste: { n: 'Rotation du buste assis', g: ['abdos'], m: 'reps', r: 10, cote: 'par côté', t: 'Assis, pieds au sol, bras croisés sur la poitrine. Tourne le buste lentement d\'un côté, puis de l\'autre.' },
  essuieglace: { n: 'Genoux à droite, à gauche', g: ['abdos'], m: 'reps', r: 8, cote: 'par côté', t: 'Sur le dos, genoux pliés, bras le long du corps. Descends les genoux d\'un côté sans décoller les épaules, reviens.' },
  squatbarre: { n: 'Squat à la barre', g: ['cuisses', 'fessiers'], m: 'kg', k: 20, p: 5, risque: 1, alt: 'presse', t: 'Barre sur le haut du dos. Descends cuisses à l\'horizontale, dos droit, remonte en poussant le sol.' },
  frontsquat: { n: 'Squat avant', g: ['cuisses'], m: 'kg', k: 20, p: 5, risque: 1, alt: 'presse', t: 'Barre sur l\'avant des épaules, coudes hauts. Descends buste droit, remonte.' },
  goblet: { n: 'Goblet squat', g: ['cuisses', 'fessiers'], m: 'kg', k: 6, p: 2, haut: 1, t: 'Haltère tenu à deux mains contre la poitrine, coudes au corps. Descends entre les genoux, remonte.' },
  hack: { n: 'Hack squat à la machine', g: ['cuisses', 'fessiers'], m: 'kg', k: 20, p: 5, haut: 1, t: 'Dos collé au chariot, coussins sur les épaules. Descends lentement, remonte sans tendre à fond.' },
  beltsquat: { n: 'Belt squat', g: ['cuisses', 'fessiers'], m: 'kg', k: 20, p: 5, t: 'La charge est accrochée à une ceinture, rien sur les épaules. Descends buste droit, remonte.' },
  presse1: { n: 'Presse, une jambe', g: ['cuisses', 'fessiers'], m: 'kg', k: 20, p: 5, r: 10, cote: 'par jambe', t: 'Comme la presse, une jambe à la fois. Descends moins bas au début.' },
  fente: { n: 'Fente arrière, sans poids', g: ['cuisses', 'fessiers'], m: 'reps', r: 8, cote: 'par jambe', t: 'Près d\'un mur pour l\'équilibre, mains sur les hanches. Recule un pied, descends droit, remonte avec la jambe de devant.' },
  bulgare: { n: 'Fente bulgare, sans poids', g: ['cuisses', 'fessiers'], m: 'reps', r: 6, cote: 'par jambe', t: 'Pied arrière sur un banc, mains sur les hanches, près d\'un mur. Descends droit, remonte.' },
  fentehalt: { n: 'Fentes avec haltères', g: ['cuisses', 'fessiers'], m: 'kg', k: 5, p: 1, r: 8, cote: 'par jambe', risque: 1, alt: 'fente', t: 'Un haltère dans chaque main, un grand pas, descends le genou arrière près du sol, remonte.' },
  roumain: { n: 'Soulevé de terre roumain', g: ['ischios', 'fessiers'], m: 'kg', k: 20, p: 5, risque: 1, alt: 'charniere', t: 'Barre le long des cuisses, genoux souples. Recule les fesses, dos plat, remonte en serrant les fesses.' },
  goodm: { n: 'Good morning à la barre', g: ['ischios', 'dos'], m: 'kg', k: 15, p: 2.5, risque: 1, alt: 'charniere', t: 'Barre sur le haut du dos, genoux souples. Penche le buste dos plat, remonte.' },
  legcurlall: { n: 'Leg curl allongé', g: ['ischios'], m: 'kg', k: 15, p: 5, haut: 1, t: 'Sur le ventre, ramène les talons vers les fesses, reviens en 3 secondes. Ne tire pas sur les poignées.' },
  hipbarre: { n: 'Hip thrust à la barre', g: ['fessiers', 'ischios'], m: 'kg', k: 20, p: 5, haut: 1, t: 'Haut du dos sur un banc, barre avec mousse sur les hanches. Monte le bassin, serre les fesses 1 seconde.' },
  kickpoulie: { n: 'Extension de hanche à la poulie', g: ['fessiers'], m: 'kg', k: 5, p: 2.5, r: 12, cote: 'par jambe', haut: 1, t: 'Sangle à la cheville, mains posées sans tirer. Tends la jambe vers l\'arrière sans cambrer.' },
  coquille: { n: 'Coquille, allongé sur le côté', g: ['fessiers'], m: 'reps', r: 15, cote: 'par jambe', haut: 1, t: 'Sur le côté, genoux pliés, talons joints. Ouvre le genou du dessus, referme lentement.' },
  frog: { n: 'Frog pump', g: ['fessiers'], m: 'reps', r: 15, t: 'Sur le dos, plantes de pieds jointes, genoux ouverts. Monte le bassin, serre les fesses, redescends.' },
  paschasse: { n: 'Pas chassés à l\'élastique', g: ['fessiers'], m: 'reps', r: 10, cote: 'par côté', t: 'Élastique au-dessus des genoux, genoux souples. Fais des pas sur le côté sans relâcher l\'élastique.' },
  molletmach: { n: 'Mollets debout à la machine', g: ['mollets'], m: 'kg', k: 20, p: 5, r: 15, haut: 1, t: 'Coussins sur les épaules, avant des pieds sur la marche. Monte sur la pointe, redescends lentement.' },
  molletchaise: { n: 'Mollets assis, sans machine', g: ['mollets'], m: 'reps', r: 20, f: 'assis', t: 'Assis sur une chaise, mains sur les cuisses. Monte les talons le plus haut possible, tiens 2 secondes.' },
  course: { n: 'Course sur tapis', g: ['cardio'], m: 'temps', t: 'Alterne 1 minute de course lente et 2 minutes de marche. À commencer quand 30 minutes de marche sont faciles.' },
  ellip: { n: 'Elliptique, mains posées', g: ['cardio'], m: 'temps', t: 'Mains sur les poignées fixes, sans tirer. Ce sont les jambes qui travaillent.' },
  stepper: { n: 'Escalier (stepper)', g: ['cardio'], m: 'temps', t: 'Petites marches, buste droit, une main posée pour l\'équilibre, sans t\'appuyer.' },
  escaliers: { n: 'Monter les escaliers', g: ['cardio', 'mollets'], m: 'temps', t: 'Chez toi ou dans l\'immeuble. Monte d\'un pas régulier, redescends tranquillement, une main près de la rampe.' },
  surplace: { n: 'Marche sur place', g: ['cardio'], m: 'temps', t: 'Monte les genoux, bras relâchés le long du corps. Pratique les jours de pluie.' },
  rameur: { n: 'Rameur', g: ['cardio', 'dos'], m: 'temps', risque: 1, alt: 'velo', t: 'Pousse avec les jambes, puis tire la poignée vers le ventre. Reviens bras, puis jambes.' },
  corde: { n: 'Corde à sauter', g: ['cardio', 'mollets'], m: 'temps', risque: 1, alt: 'marche', t: 'Petits sauts, ce sont les poignets qui tournent la corde.' },
  nage: { n: 'Natation', g: ['cardio', 'dos'], m: 'temps', risque: 1, alt: 'velofixe', t: 'Rythme régulier, respiration calée sur les mouvements.' },
  veloroute: { n: 'Vélo de route', g: ['cardio', 'cuisses'], m: 'temps', risque: 1, alt: 'velofixe', t: 'Allure où tu peux parler. Lâcher le guidon à cause de l\'épaule provoque une chute.' },
});

// Exercices qui demandent une salle. Les autres se font aussi à la maison (sol, mur, table, élastique, haltères).
export const SALLE = ['devassis', 'devserre', 'tirage', 'tirbas', 'biceps', 'marteau', 'curlpoulie', 'triceps', 'tricorde', 'tri1bras', 'abduc', 'hipmachine', 'pressehaut', 'presse', 'legext', 'adduc', 'legcurl', 'legcurl1', 'mollets', 'molletassis', 'velo', 'tapis', 'dcouche', 'ddecline', 'pecdeck', 'visavis', 'dips', 'traction', 'chinup', 'tirvert', 'rowbarre', 'tbar', 'sdt', 'lomb45', 'dmil', 'facepull', 'rowmenton', 'cbarre', 'barrefront', 'relevesusp', 'crunchmach', 'squatbarre', 'frontsquat', 'hack', 'beltsquat', 'presse1', 'roumain', 'goodm', 'legcurlall', 'hipbarre', 'kickpoulie', 'molletmach', 'course', 'ellip', 'stepper', 'rameur'];

export const MUSCLES = { pecs: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', avantbras: 'Avant-bras', abdos: 'Abdos', fessiers: 'Fessiers', cuisses: 'Cuisses', ischios: 'Ischios', mollets: 'Mollets', cardio: 'Cardio' };
export const HAUT = ['pecs', 'dos', 'epaules', 'biceps', 'triceps'];
export const RACCOURCIS = [['Bras', ['biceps', 'triceps']], ['Haut du corps', ['pecs', 'dos', 'epaules']], ['Jambes', ['cuisses', 'ischios', 'mollets']], ['Abdos et fessiers', ['abdos', 'fessiers']]];

// Deux séances toutes prêtes, à lancer quand on veut. Le nombre après « : » est une durée en minutes.
export const MODELES = [
  { n: 'Jambes, abdos et épaules, séance 1', liste: ['velo:6', 'presse', 'legcurl', 'mollets', 'pont', 'deadbug', 'iso', 'velo:10'] },
  { n: 'Jambes, abdos et épaules, séance 2', liste: ['velo:6', 'squat', 'legext', 'abduc', 'marchepied', 'crunch', 'iso', 'velo:10'] },
];

// Mots qui déclenchent l'avertissement quand on ajoute un exercice à la main
export const INTERDITS = /couch[ée]|militaire|\bpompe|push.?up|\bdips?\b|[ée]cart[ée]s? (couch|poulie|halt)|butterfly|pec.?deck|traction|pull.?up|\bchin|nuque|tirage (large|vertical|haut)|rameur|soulev[ée]|deadlift|kettle|swing|planche|\bplank|burpee|mountain|squat (barre|[àa] la barre)|[ée]l[ée]vations? lat|arrach[ée]|[ée]paul[ée].jet|natation|crawl|boxe|elliptique|lat.?pull|overhead|fentes? (avec )?halt/i;

// [id, nom, kcal, protéines, glucides, lipides pour 100 g, grammes d'une portion, nom de la portion, famille]
export const ALIMENTS = [
  ['poulet', 'Filet de poulet, cru', 110, 23, 0, 1.5, 200, 'filet', 'Viande et poisson'],
  ['pouletcuit', 'Poulet, cuit', 150, 30, 0, 3, 150, 'portion', 'Viande et poisson'],
  ['dinde', 'Escalope de dinde, crue', 107, 24, 0, 1, 150, 'escalope', 'Viande et poisson'],
  ['steak5', 'Steak haché 5 %, cru', 127, 21, 0, 5, 125, 'steak', 'Viande et poisson'],
  ['steak15', 'Steak haché 15 %, cru', 200, 18.5, 0, 14, 125, 'steak', 'Viande et poisson'],
  ['jambon', 'Jambon blanc', 115, 20, 1, 3.5, 45, 'tranche', 'Viande et poisson'],
  ['lardons', 'Lardons', 270, 17, 1, 22, 50, 'poignée', 'Viande et poisson'],
  ['merguez', 'Merguez', 300, 15, 1, 26, 55, 'merguez', 'Viande et poisson'],
  ['saucisson', 'Saucisson sec', 420, 26, 2, 34, 10, 'tranche', 'Viande et poisson'],
  ['colin', 'Colin d\'Alaska, cru', 73, 17, 0, 0.7, 100, 'tranche', 'Viande et poisson'],
  ['cabillaud', 'Cabillaud, cru', 78, 18, 0, 0.7, 130, 'filet', 'Viande et poisson'],
  ['saumon', 'Saumon, cru', 200, 20, 0, 13, 120, 'pavé', 'Viande et poisson'],
  ['thon', 'Thon au naturel, égoutté', 112, 26, 0, 0.8, 112, 'boîte', 'Viande et poisson'],
  ['sardines', 'Sardines à l\'huile, égouttées', 200, 24, 0, 11.5, 95, 'boîte', 'Viande et poisson'],
  ['crevettes', 'Crevettes, cuites', 95, 21, 0, 1, 100, 'portion', 'Viande et poisson'],
  ['oeuf', 'Œuf', 140, 12.7, 0.3, 9.8, 55, 'œuf', 'Viande et poisson'],
  ['tofu', 'Tofu nature', 130, 13, 2, 8, 100, 'portion', 'Viande et poisson'],
  ['cordon', 'Cordon bleu', 230, 14, 14, 12, 100, 'pièce', 'Plats tout prêts'],
  ['nuggets', 'Nuggets de poulet', 250, 14, 18, 13, 20, 'nugget', 'Plats tout prêts'],
  ['pane', 'Poisson pané', 200, 12, 18, 9, 50, 'tranche', 'Plats tout prêts'],
  ['kebab', 'Kebab, sandwich', 220, 11, 20, 11, 350, 'kebab', 'Plats tout prêts'],
  ['pizza', 'Pizza', 250, 11, 30, 9, 400, 'pizza entière', 'Plats tout prêts'],
  ['burger', 'Burger de fast-food', 250, 13, 24, 11, 200, 'burger', 'Plats tout prêts'],
  ['frites', 'Frites du commerce', 300, 3.5, 38, 14, 120, 'portion', 'Plats tout prêts'],
  ['fb3', 'Fromage blanc 3 %', 75, 7.3, 4, 3.2, 120, 'petit bol', 'Crèmerie'],
  ['fb0', 'Fromage blanc 0 %', 48, 7.5, 4, 0.1, 120, 'petit bol', 'Crèmerie'],
  ['skyr', 'Skyr nature', 60, 10, 4, 0.2, 150, 'pot', 'Crèmerie'],
  ['yaourt', 'Yaourt nature', 60, 4, 5, 2.5, 125, 'pot', 'Crèmerie'],
  ['lait', 'Lait demi-écrémé', 46, 3.3, 4.8, 1.5, 200, 'verre', 'Crèmerie'],
  ['soja', 'Boisson au soja', 40, 3.4, 2, 1.9, 200, 'verre', 'Crèmerie'],
  ['emmental', 'Emmental râpé', 370, 28, 0, 29, 20, 'poignée', 'Crèmerie'],
  ['mozza', 'Mozzarella', 250, 18, 1, 19, 125, 'boule', 'Crèmerie'],
  ['camembert', 'Camembert', 280, 20, 0, 22, 30, 'part', 'Crèmerie'],
  ['comte', 'Comté', 415, 27, 0, 34, 30, 'part', 'Crèmerie'],
  ['feta', 'Feta', 270, 15, 1, 23, 30, 'part', 'Crèmerie'],
  ['creme', 'Crème 15 %', 165, 2.7, 4, 15, 15, 'c. à soupe', 'Crèmerie'],
  ['beurre', 'Beurre', 745, 0.7, 0.7, 82, 10, 'noisette', 'Crèmerie'],
  ['riz', 'Riz, cru', 350, 7, 78, 0.6, 70, 'portion', 'Féculents'],
  ['rizcuit', 'Riz, cuit', 130, 2.6, 28, 0.3, 180, 'portion', 'Féculents'],
  ['pates', 'Pâtes, crues', 355, 12.5, 71, 1.5, 70, 'portion', 'Féculents'],
  ['patescuites', 'Pâtes, cuites', 150, 5, 30, 0.8, 180, 'portion', 'Féculents'],
  ['pdt', 'Pommes de terre', 80, 2, 17, 0.1, 250, 'portion', 'Féculents'],
  ['patatedouce', 'Patate douce', 86, 1.6, 19, 0.1, 200, 'portion', 'Féculents'],
  ['avoine', 'Flocons d\'avoine', 370, 13, 59, 7, 50, 'portion', 'Féculents'],
  ['muesli', 'Muesli', 380, 10, 62, 9, 50, 'portion', 'Féculents'],
  ['paincomplet', 'Pain complet', 245, 9, 43, 2, 40, 'tranche', 'Féculents'],
  ['baguette', 'Baguette', 280, 9, 57, 1.3, 60, 'morceau', 'Féculents'],
  ['painmie', 'Pain de mie', 270, 8, 49, 4, 28, 'tranche', 'Féculents'],
  ['tortilla', 'Tortilla de blé', 310, 8, 50, 8, 40, 'tortilla', 'Féculents'],
  ['lentilles', 'Lentilles, sèches', 335, 25, 50, 1.5, 80, 'portion', 'Féculents'],
  ['lentillescuites', 'Lentilles, cuites', 115, 9, 16, 0.5, 200, 'portion', 'Féculents'],
  ['poischiches', 'Pois chiches en boîte', 130, 7.5, 18, 2.6, 130, 'portion', 'Féculents'],
  ['semoule', 'Semoule, crue', 355, 12, 73, 1.3, 70, 'portion', 'Féculents'],
  ['quinoa', 'Quinoa, cru', 365, 14, 62, 6, 70, 'portion', 'Féculents'],
  ['brocoli', 'Brocolis', 30, 3, 2.5, 0.4, 250, 'portion', 'Légumes'],
  ['hv', 'Haricots verts', 30, 2, 4, 0.2, 250, 'portion', 'Légumes'],
  ['rata', 'Légumes pour ratatouille', 30, 1.2, 4.5, 0.2, 300, 'portion', 'Légumes'],
  ['potage', 'Soupe de légumes maison', 35, 1.3, 6, 0.2, 350, 'bol', 'Légumes'],
  ['carotte', 'Carottes', 38, 0.7, 7.6, 0.3, 150, 'portion', 'Légumes'],
  ['epinards', 'Épinards', 25, 3, 1, 0.5, 200, 'portion', 'Légumes'],
  ['courgette', 'Courgettes', 17, 1.2, 2, 0.3, 200, 'courgette', 'Légumes'],
  ['choufleur', 'Chou-fleur', 25, 2, 3, 0.3, 250, 'portion', 'Légumes'],
  ['tomate', 'Tomates', 19, 0.9, 2.8, 0.3, 120, 'tomate', 'Légumes'],
  ['salade', 'Salade verte', 15, 1.3, 1.5, 0.2, 50, 'bol', 'Légumes'],
  ['concombre', 'Concombre', 13, 0.6, 2, 0.1, 150, 'demi', 'Légumes'],
  ['champignon', 'Champignons', 25, 2.7, 1, 0.4, 150, 'portion', 'Légumes'],
  ['poivron', 'Poivron', 27, 1, 4.5, 0.3, 150, 'poivron', 'Légumes'],
  ['oignon', 'Oignon', 38, 1.2, 7, 0.2, 30, 'petit bout', 'Légumes'],
  ['petitspois', 'Petits pois', 80, 5.5, 11, 0.6, 150, 'portion', 'Légumes'],
  ['mais', 'Maïs en boîte', 100, 3, 17, 2, 70, 'portion', 'Légumes'],
  ['avocat', 'Avocat', 170, 1.8, 2, 16, 75, 'demi', 'Légumes'],
  ['pomme', 'Pomme', 54, 0.3, 11.7, 0.2, 150, 'pomme', 'Fruits'],
  ['banane', 'Banane, sans la peau', 90, 1.1, 20, 0.3, 120, 'banane', 'Fruits'],
  ['orange', 'Orange', 46, 0.9, 8.5, 0.2, 150, 'orange', 'Fruits'],
  ['clementine', 'Clémentine', 47, 0.8, 9.2, 0.2, 60, 'clémentine', 'Fruits'],
  ['poire', 'Poire', 55, 0.4, 11, 0.2, 150, 'poire', 'Fruits'],
  ['kiwi', 'Kiwi', 60, 1, 11, 0.6, 75, 'kiwi', 'Fruits'],
  ['raisin', 'Raisin', 70, 0.7, 16, 0.3, 120, 'grappe', 'Fruits'],
  ['rouges', 'Fruits rouges', 45, 1, 7, 0.4, 125, 'portion', 'Fruits'],
  ['huile', 'Huile (olive, colza)', 900, 0, 0, 100, 5, 'c. à café', 'Gras et sucré'],
  ['amande', 'Amandes', 620, 22, 7, 53, 14, 'poignée', 'Gras et sucré'],
  ['noix', 'Noix', 690, 15, 7, 66, 15, 'poignée', 'Gras et sucré'],
  ['cacahuete', 'Beurre de cacahuète', 610, 25, 15, 50, 15, 'c. à soupe', 'Gras et sucré'],
  ['mayo', 'Mayonnaise', 700, 1, 2, 76, 15, 'c. à soupe', 'Gras et sucré'],
  ['ketchup', 'Ketchup', 105, 1.3, 24, 0.2, 15, 'c. à soupe', 'Gras et sucré'],
  ['moutarde', 'Moutarde', 145, 7, 5, 10, 5, 'c. à café', 'Gras et sucré'],
  ['chocnoir', 'Chocolat noir 70 %', 570, 8, 35, 42, 10, 'carré', 'Gras et sucré'],
  ['choclait', 'Chocolat au lait', 545, 7.5, 56, 32, 10, 'carré', 'Gras et sucré'],
  ['tartiner', 'Pâte à tartiner', 540, 6, 57, 31, 15, 'c. à soupe', 'Gras et sucré'],
  ['confiture', 'Confiture', 250, 0.5, 60, 0.2, 15, 'c. à soupe', 'Gras et sucré'],
  ['miel', 'Miel', 325, 0.5, 81, 0, 10, 'c. à café', 'Gras et sucré'],
  ['sucre', 'Sucre', 400, 0, 100, 0, 6, 'morceau', 'Gras et sucré'],
  ['chips', 'Chips', 540, 6, 50, 34, 30, 'poignée', 'Gras et sucré'],
  ['biscuit', 'Biscuits', 480, 6.5, 66, 20, 12, 'biscuit', 'Gras et sucré'],
  ['croissant', 'Croissant', 415, 8, 45, 22, 60, 'croissant', 'Gras et sucré'],
  ['painchoc', 'Pain au chocolat', 420, 8, 46, 22, 70, 'pièce', 'Gras et sucré'],
  ['eau', 'Eau', 0, 0, 0, 0, 250, 'verre', 'Boissons'],
  ['cafe', 'Café ou thé, sans sucre', 2, 0.2, 0.2, 0, 150, 'tasse', 'Boissons'],
  ['sodazero', 'Soda sans sucre', 1, 0, 0, 0, 330, 'canette', 'Boissons'],
  ['soda', 'Soda', 42, 0, 10.6, 0, 330, 'canette', 'Boissons'],
  ['jus', 'Jus d\'orange', 45, 0.7, 10, 0.1, 200, 'verre', 'Boissons'],
  ['biere', 'Bière blonde', 43, 0.4, 3, 0, 250, 'demi', 'Boissons'],
  ['vin', 'Vin', 83, 0, 2.5, 0, 125, 'verre', 'Boissons'],
  ['whey', 'Protéine en poudre', 390, 78, 7, 6, 30, 'dose', 'Boissons'],
];

// Mots courants -> aliment, pour comprendre ce qu'on écrit ou dicte.
// Sans précision, un aliment « mangé » est compté cuit.
export const MOTS = {
  'œuf': 'oeuf', 'oeuf': 'oeuf', 'omelette': 'oeuf', 'poulet': 'pouletcuit', 'blanc de poulet': 'pouletcuit', 'dinde': 'dinde', 'steak': 'steak15', 'steak haché': 'steak15', 'steak haché 5 %': 'steak5',
  'jambon': 'jambon', 'thon': 'thon', 'sardines': 'sardines', 'colin': 'colin', 'cabillaud': 'cabillaud', 'poisson': 'cabillaud', 'saumon': 'saumon', 'crevettes': 'crevettes',
  'cordon bleu': 'cordon', 'nuggets': 'nuggets', 'kebab': 'kebab', 'pizza': 'pizza', 'burger': 'burger', 'hamburger': 'burger', 'frites': 'frites',
  'fromage blanc': 'fb3', 'skyr': 'skyr', 'yaourt': 'yaourt', 'lait': 'lait', 'emmental': 'emmental', 'gruyère': 'emmental', 'comté': 'comte', 'camembert': 'camembert', 'beurre': 'beurre', 'crème': 'creme',
  'riz': 'rizcuit', 'pâtes': 'patescuites', 'spaghettis': 'patescuites', 'pommes de terre': 'pdt', 'patates': 'pdt', 'patate douce': 'patatedouce', 'lentilles': 'lentillescuites', 'avoine': 'avoine', 'muesli': 'muesli',
  'pain': 'baguette', 'baguette': 'baguette', 'pain complet': 'paincomplet', 'pain de mie': 'painmie', 'wrap': 'tortilla',
  'haricots verts': 'hv', 'haricots': 'hv', 'brocoli': 'brocoli', 'ratatouille': 'rata', 'soupe': 'potage', 'carottes': 'carotte', 'salade': 'salade', 'tomate': 'tomate', 'avocat': 'avocat', 'petits pois': 'petitspois',
  'pomme': 'pomme', 'banane': 'banane', 'orange': 'orange', 'clémentine': 'clementine', 'mandarine': 'clementine', 'poire': 'poire', 'kiwi': 'kiwi',
  'huile': 'huile', 'mayo': 'mayo', 'mayonnaise': 'mayo', 'ketchup': 'ketchup', 'chocolat': 'choclait', 'chocolat noir': 'chocnoir', 'chips': 'chips', 'biscuit': 'biscuit', 'gâteau': 'biscuit', 'croissant': 'croissant', 'pain au chocolat': 'painchoc',
  'eau': 'eau', 'café': 'cafe', 'thé': 'cafe', 'coca': 'soda', 'coca zéro': 'sodazero', 'soda': 'soda', 'jus': 'jus', 'jus d\'orange': 'jus', 'bière': 'biere', 'vin': 'vin',
};

export const REPAS = [['matin', 'Petit déjeuner'], ['midi', 'Midi'], ['gouter', 'Collation'], ['soir', 'Soir']];

// Idées de repas, facultatives, une par jour (0 = dimanche), en grammes. Poids crus.
const M1 = { fb3: 230, avoine: 50, pomme: 150 }, M2 = { oeuf: 110, paincomplet: 80, pomme: 150 }, GT = { fb3: 120, banane: 120, amande: 14 };
export const MENU = {
  1: { matin: M1, midi: { poulet: 200, riz: 70, hv: 250, huile: 10 }, gouter: GT, soir: { colin: 200, pdt: 250, brocoli: 250, huile: 15 } },
  2: { matin: M1, midi: { lentilles: 80, oeuf: 110, carotte: 150, oignon: 30, huile: 10 }, gouter: GT, soir: { poulet: 200, pdt: 250, carotte: 250, huile: 10 } },
  3: { matin: M1, midi: { poulet: 200, riz: 70, rata: 300, huile: 10 }, gouter: GT, soir: { colin: 200, riz: 70, hv: 250, huile: 15 } },
  4: { matin: M1, midi: { lentilles: 80, thon: 112, carotte: 150, oignon: 30, huile: 10 }, gouter: GT, soir: { potage: 350, oeuf: 165, paincomplet: 80, huile: 10 } },
  5: { matin: M1, midi: { poulet: 200, riz: 70, brocoli: 250, huile: 10 }, gouter: GT, soir: { colin: 200, pdt: 250, hv: 250, huile: 15 } },
  6: { matin: M2, midi: { lentilles: 80, oeuf: 110, rata: 300, huile: 10 }, gouter: GT, soir: { colin: 200, paincomplet: 80, pdt: 250, carotte: 150, huile: 10 } },
  0: { matin: M2, midi: { poulet: 200, pdt: 250, brocoli: 250, huile: 10 }, gouter: GT, soir: { potage: 350, sardines: 95, paincomplet: 80, huile: 10 } },
};

// Bonshommes : [couleur, épaisseur, points...] (origine en bas à gauche), t = tête, a = flèche
export const FIG = {
  presse: { l: [['g', 7, 14, 14, 40, 14], ['g', 7, 12, 18, 4, 52], ['g', 8, 88, 12, 88, 56], ['k', 5, 34, 22, 15, 50], ['k', 5, 34, 22, 58, 46, 80, 30], ['k', 3.5, 18, 44, 30, 32, 36, 20], ['k', 5, 81, 24, 82, 37]], t: [11, 64], a: [[94, 36, 114, 36]] },
  mollets: { l: [['g', 7, 14, 14, 40, 14], ['g', 7, 12, 18, 4, 52], ['g', 8, 94, 12, 94, 56], ['k', 5, 34, 22, 15, 50], ['k', 5, 34, 22, 60, 30, 82, 26], ['k', 3.5, 18, 44, 30, 32, 36, 20], ['k', 5, 82, 26, 87, 36]], t: [11, 64], a: [[76, 42, 84, 56]] },
  legcurl: { l: [['g', 7, 20, 30, 50, 30], ['g', 7, 18, 34, 14, 66], ['k', 5, 26, 38, 22, 62], ['k', 5, 26, 38, 62, 38], ['l', 5, 64, 38, 92, 36], ['k', 5, 62, 38, 58, 12], ['k', 3.5, 23, 56, 34, 46, 42, 42]], t: [21, 75], a: [[92, 28, 68, 12]] },
  legext: { l: [['g', 7, 20, 30, 50, 30], ['g', 7, 18, 34, 14, 66], ['l', 5, 62, 34, 60, 11], ['k', 5, 26, 38, 22, 62], ['k', 5, 26, 38, 62, 38, 92, 37], ['k', 3.5, 23, 56, 34, 46, 42, 42]], t: [21, 75], a: [[68, 12, 92, 28]] },
  squat: { l: [['g', 7, 10, 24, 38, 24], ['g', 4, 14, 8, 14, 22], ['g', 4, 34, 8, 34, 22], ['k', 5, 36, 34, 52, 58], ['k', 5, 36, 34, 62, 32, 58, 9, 66, 9], ['k', 3.5, 50, 54, 60, 50, 50, 47]], t: [57, 71], a: [[88, 14, 88, 62], [88, 62, 88, 14]] },
  pont: { l: [['k', 5, 20, 13, 58, 36, 82, 44, 84, 10, 92, 9], ['k', 3.5, 24, 9, 54, 9]], t: [12, 14], a: [[58, 12, 58, 30]] },
  deadbug: { l: [['g', 5, 54, 13, 82, 18, 106, 16], ['k', 5, 20, 13, 54, 13, 54, 42, 78, 42], ['k', 3.5, 26, 16, 34, 24, 40, 16]], t: [12, 14], a: [[84, 42, 102, 24]] },
  crunch: { l: [['k', 5, 24, 24, 42, 11, 54, 11, 70, 38, 84, 10, 92, 9], ['k', 3.5, 28, 21, 38, 20, 46, 15]], t: [17, 31], a: [[10, 14, 8, 30]] },
  abduc: { l: [['g', 7, 40, 30, 78, 30], ['k', 5, 59, 38, 59, 60], ['k', 5, 59, 38, 36, 34, 32, 9], ['k', 5, 59, 38, 82, 34, 86, 9], ['k', 3.5, 55, 58, 47, 46, 44, 38], ['k', 3.5, 63, 58, 71, 46, 74, 38]], t: [59, 73], a: [[28, 30, 12, 30], [90, 30, 106, 30]] },
  marchepied: { l: [['g', 7, 60, 12, 100, 12], ['g', 4, 96, 8, 96, 76], ['k', 5, 48, 40, 52, 62], ['k', 5, 48, 40, 70, 42, 68, 18, 76, 18], ['k', 5, 48, 40, 42, 24, 30, 9], ['k', 3.5, 51, 58, 44, 48, 48, 40]], t: [54, 75], a: [[30, 30, 30, 56]] },
  marche: { l: [['k', 5, 54, 38, 57, 60], ['k', 5, 54, 38, 68, 26, 76, 10, 83, 11], ['k', 5, 54, 38, 50, 24, 34, 12], ['k', 3.5, 57, 57, 48, 47, 54, 40], ['k', 3.5, 57, 57, 66, 48, 74, 51]], t: [60, 73], a: [[90, 40, 112, 40]] },
  velo: { l: [['g', 7, 14, 22, 36, 22], ['g', 7, 12, 26, 5, 56], ['g', 3, 34, 16, 80, 20], ['k', 5, 30, 30, 15, 54], ['k', 5, 30, 30, 60, 42, 78, 26], ['k', 3.5, 18, 48, 30, 40, 42, 37]], t: [12, 68], r: [[82, 22, 13]], a: [[100, 34, 104, 14]] },
  rotext: { l: [['g', 8, 98, 6, 98, 78], ['k', 6, 72, 38, 74, 46], ['k', 5, 74, 46, 88, 70], ['g', 4, 76, 36, 80, 42]], e: [46, 38, 28, 12], t: [46, 38], a: [[66, 74, 84, 74]] },
  rotint: { l: [['g', 8, 54, 60, 54, 80], ['k', 6, 72, 38, 74, 46], ['k', 5, 74, 46, 66, 70], ['g', 4, 76, 36, 80, 42]], e: [46, 38, 28, 12], t: [46, 38], a: [[92, 72, 74, 72]] },
  omoplates: { l: [['g', 7, 40, 20, 78, 20], ['k', 5, 59, 28, 59, 54], ['k', 5, 59, 28, 44, 26, 42, 8], ['k', 5, 59, 28, 74, 26, 76, 8], ['k', 6, 48, 54, 70, 54], ['k', 3.5, 47, 53, 42, 40, 48, 30], ['k', 3.5, 71, 53, 76, 40, 70, 30]], t: [59, 69], a: [[36, 62, 36, 46], [82, 62, 82, 46]] },
  tirage: { l: [['g', 7, 20, 26, 48, 26], ['g', 7, 52, 34, 52, 62], ['g', 4, 104, 44, 112, 44], ['k', 5, 40, 34, 42, 60], ['k', 5, 40, 34, 66, 32, 74, 9, 82, 9], ['k', 3.5, 42, 56, 30, 44, 48, 44], ['l', 2, 52, 44, 102, 44]], t: [43, 73], a: [[98, 54, 70, 54]] },
  devassis: { l: [['g', 7, 16, 26, 44, 26], ['g', 7, 15, 32, 13, 64], ['k', 5, 26, 34, 24, 60], ['k', 5, 26, 34, 52, 32, 54, 9, 62, 9], ['k', 3.5, 24, 54, 34, 44, 54, 46], ['g', 5, 56, 40, 56, 52]], t: [24, 73], a: [[64, 46, 92, 46]] },
  biceps: { l: [['g', 7, 16, 22, 40, 22], ['g', 7, 50, 50, 66, 34], ['k', 5, 28, 30, 34, 58], ['k', 5, 28, 30, 52, 28, 54, 9, 62, 9], ['k', 3.5, 35, 55, 62, 44, 74, 62]], t: [37, 71], a: [[92, 42, 86, 62]] },
  triceps: { l: [['g', 3, 74, 46, 74, 80], ['g', 4, 66, 46, 80, 46], ['k', 5, 46, 36, 48, 60], ['k', 5, 46, 36, 42, 9, 50, 9], ['k', 5, 46, 36, 54, 9], ['k', 3.5, 49, 57, 44, 44, 70, 44]], t: [51, 73], a: [[92, 50, 92, 28]] },
  isoavant: { l: [['g', 8, 92, 6, 92, 78], ['k', 5, 48, 36, 50, 60], ['k', 5, 48, 36, 42, 9, 50, 9], ['k', 5, 48, 36, 56, 9, 64, 9], ['k', 3.5, 50, 57, 50, 42, 84, 42]], t: [52, 73], a: [[62, 52, 82, 52]] },
  isoarr: { l: [['g', 8, 26, 6, 26, 78], ['k', 5, 54, 36, 54, 60], ['k', 5, 54, 36, 50, 9, 58, 9], ['k', 5, 54, 36, 62, 9, 70, 9], ['k', 3.5, 54, 57, 36, 42, 62, 42]], t: [56, 73], a: [[52, 30, 34, 30]] },
  paumes: { l: [['k', 9, 59, 12, 59, 54], ['k', 6, 44, 54, 74, 54], ['k', 4, 43, 53, 36, 30, 57, 32], ['k', 4, 75, 53, 82, 30, 61, 32], ['w', 5, 59, 27, 59, 38]], t: [59, 69], a: [[20, 30, 32, 30], [98, 30, 86, 30]] },
  develast: { l: [['l', 2, 8, 44, 52, 44], ['k', 5, 48, 36, 50, 60], ['k', 5, 48, 36, 40, 9, 48, 9], ['k', 5, 48, 36, 58, 9, 66, 9], ['k', 3.5, 50, 57, 54, 46, 82, 47]], t: [52, 73], a: [[88, 47, 112, 47]] },
  pompemur: { l: [['g', 8, 96, 6, 96, 78], ['k', 5, 30, 9, 46, 36, 62, 60], ['k', 5, 30, 9, 38, 8], ['k', 3.5, 60, 57, 68, 46, 90, 52]], t: [67, 72], a: [[58, 30, 76, 40]] },
  superman: { l: [['k', 5, 30, 22, 56, 10, 82, 10, 104, 9], ['k', 3.5, 34, 19, 50, 19, 62, 15]], t: [22, 28], a: [[12, 12, 12, 32]] },
  charniere: { l: [['k', 5, 42, 42, 70, 58], ['k', 5, 42, 42, 52, 26, 48, 9, 56, 9], ['k', 3.5, 66, 54, 66, 44, 58, 48]], t: [81, 64], a: [[30, 42, 12, 42]] },
  elevavant: { l: [['k', 5, 48, 36, 50, 60], ['k', 5, 48, 36, 42, 9, 50, 9], ['k', 5, 48, 36, 56, 9, 64, 9], ['k', 3.5, 50, 57, 62, 46, 76, 38]], t: [52, 73], a: [[66, 22, 84, 34]] },
  curl: { l: [['k', 5, 48, 36, 50, 60], ['k', 5, 48, 36, 42, 9, 50, 9], ['k', 5, 48, 36, 56, 9, 64, 9], ['k', 3.5, 50, 57, 50, 42, 68, 50], ['l', 2, 68, 50, 66, 10]], t: [52, 73], a: [[82, 30, 80, 52]] },
  table: { l: [['g', 6, 62, 36, 108, 36], ['g', 4, 100, 8, 100, 33], ['g', 7, 16, 22, 42, 22], ['k', 5, 30, 30, 32, 56], ['k', 5, 30, 30, 54, 28, 56, 9, 64, 9], ['k', 3.5, 32, 53, 36, 42, 72, 43]], t: [34, 69], a: [] },
  assis: { l: [['g', 7, 26, 22, 54, 22], ['k', 5, 42, 30, 43, 56], ['k', 5, 42, 30, 70, 29, 72, 9, 80, 9], ['k', 3.5, 43, 53, 42, 40, 60, 34]], t: [44, 69], a: [[88, 10, 88, 28]] },
  bassin: { l: [['k', 5, 24, 13, 54, 14, 58, 42, 80, 46], ['k', 3.5, 28, 16, 36, 24, 42, 16]], t: [15, 14], a: [[66, 16, 66, 32]] },
  pontbas: { l: [['k', 5, 20, 12, 58, 12, 76, 38, 86, 10, 94, 9], ['k', 3.5, 26, 15, 40, 18, 48, 15]], t: [12, 14], a: [[46, 42, 46, 24]] },
  pont1: { l: [['k', 5, 20, 13, 56, 34, 78, 44, 82, 10, 90, 9], ['g', 5, 58, 34, 104, 54], ['k', 3.5, 24, 9, 52, 9]], t: [12, 14], a: [[56, 12, 56, 28]] },
  ecart: { l: [['k', 5, 56, 40, 56, 62], ['k', 5, 56, 40, 54, 9, 62, 9], ['k', 5, 57, 40, 84, 20, 90, 24], ['k', 3.5, 54, 60, 47, 50, 54, 42], ['k', 3.5, 58, 60, 65, 50, 58, 42]], t: [56, 75], a: [[70, 12, 92, 14]] },
  chaise: { l: [['g', 8, 32, 6, 32, 78], ['k', 5, 42, 34, 42, 60], ['k', 5, 42, 34, 70, 33, 70, 9, 78, 9], ['k', 3.5, 42, 57, 48, 44, 60, 38]], t: [44, 73], a: [] },
  molletdebout: { l: [['g', 7, 54, 12, 84, 12], ['g', 4, 96, 6, 96, 78], ['k', 5, 58, 46, 59, 64], ['k', 5, 58, 46, 58, 24, 64, 18], ['k', 3.5, 59, 62, 54, 52, 58, 44]], t: [60, 77], a: [[38, 16, 38, 38]] },
};

// Quatre listes de courses, facultatives : [rayon, article, format, prix estimé en euros, [paquets dans la liste 1, 2, 3, 4]]
export const COURSES = [
  ["Viande, poisson, œufs", "Filets de poulet", "1 kg", 10.3, [1, 1, 1, 1]],
  ["Viande, poisson, œufs", "Filets de colin d'Alaska surgelés", "1 kg (10 tranches)", 8.0, [1, 1, 1, 0]],
  ["Viande, poisson, œufs", "Steaks hachés 5 % surgelés", "4 x 125 g", 9.0, [0, 0, 0, 1]],
  ["Viande, poisson, œufs", "Œufs", "boîte de 12", 3.25, [1, 1, 1, 1]],
  ["Viande, poisson, œufs", "Thon au naturel", "1 boîte (112 g égoutté)", 2.0, [1, 1, 1, 1]],
  ["Viande, poisson, œufs", "Sardines à l'huile d'olive", "1 boîte (95 g égoutté)", 1.6, [1, 1, 1, 1]],
  ["Crèmerie", "Fromage blanc nature 3 %", "pot de 1 kg", 2.4, [2, 2, 2, 2]],
  ["Féculents", "Flocons d'avoine", "500 g", 1.7, [1, 0, 1, 0]],
  ["Féculents", "Pain complet tranché", "environ 800 g", 2.3, [1, 0, 1, 0]],
  ["Féculents", "Riz long grain", "1 kg", 2.4, [1, 0, 0, 1]],
  ["Féculents", "Lentilles vertes sèches", "500 g", 1.9, [1, 0, 1, 0]],
  ["Féculents", "Pommes de terre", "filet de 2 kg", 3.0, [1, 1, 1, 0]],
  ["Légumes", "Brocolis surgelés", "1 kg", 2.8, [1, 1, 1, 0]],
  ["Légumes", "Haricots verts surgelés", "1 kg", 2.0, [1, 1, 1, 0]],
  ["Légumes", "Légumes pour ratatouille surgelés", "1 kg", 2.6, [1, 1, 0, 1]],
  ["Légumes", "Légumes pour potage surgelés", "1 kg", 2.0, [1, 1, 1, 0]],
  ["Légumes", "Carottes", "1 kg", 2.1, [1, 1, 1, 1]],
  ["Légumes", "Oignons", "500 g", 1.2, [1, 0, 0, 0]],
  ["Fruits", "Pommes", "7 pommes (1,15 kg)", 3.0, [1, 1, 1, 1]],
  ["Fruits", "Bananes", "7 bananes (1,25 kg)", 2.5, [1, 1, 1, 1]],
  ["Fruits", "Amandes non salées", "200 g", 2.9, [0, 1, 0, 1]],
];

// ---------------------------------------------------------------------------------------------
// LOGIQUE DE RÉFÉRENCE : quels muscles proposer aux prochaines séances.
// But : faire le tour du corps dans la semaine, laisser 48 h à un muscle avant de le reprendre,
// et ne pas enchaîner deux muscles qui se fatiguent l'un l'autre (les pecs fatiguent les triceps).
// C'est une proposition : l'utilisateur change ce qu'il veut, et on recalcule.
// ---------------------------------------------------------------------------------------------
export const AIDE = { pecs: ['triceps', 'epaules'], dos: ['biceps', 'avantbras'], epaules: ['triceps'], biceps: ['avantbras'], triceps: [], avantbras: [], cuisses: ['fessiers'], ischios: ['fessiers'], fessiers: ['ischios'], mollets: [], abdos: [], cardio: [] };
const DECOUPES_HAUT = { 1: [['dos', 'pecs', 'epaules', 'biceps', 'triceps', 'avantbras']], 2: [['dos', 'biceps', 'avantbras'], ['pecs', 'epaules', 'triceps']], 3: [['dos'], ['pecs', 'epaules'], ['biceps', 'triceps', 'avantbras']] };
const DECOUPES_BAS = { 1: [['cuisses', 'ischios', 'fessiers', 'mollets']], 2: [['cuisses', 'mollets'], ['ischios', 'fessiers']] };
const PRIORITE = ['dos', 'cuisses', 'pecs', 'ischios', 'epaules', 'fessiers', 'abdos', 'biceps', 'triceps', 'mollets', 'avantbras'];
export const DU_HAUT = ['dos', 'pecs', 'epaules', 'biceps', 'triceps', 'avantbras'];

// faites   : séances déjà faites, [{ jour, muscles }], jour = nombre de jours (1 = lundi ; 1.5 = lundi après-midi ; -2 = samedi d'avant)
// creneaux : jours des séances à venir cette semaine, [2, 3, 4]
// options  : debut (premier jour de la semaine, 1 par défaut), espacer (jamais deux séances du haut à moins de 48 h), pause (haut du corps en pause)
export function proposeSuite(faites, creneaux, { debut = 1, espacer = false, pause = false } = {}) {
  const jours = [...creneaux].sort((a, b) => a - b), k = jours.length;
  if (!k) return [];
  const cetteSemaine = new Set(faites.filter(f => f.jour >= debut).flatMap(f => f.muscles));
  const reste = PRIORITE.filter(m => !cetteSemaine.has(m) && !(pause && DU_HAUT.includes(m)));
  const anciennete = m => { const d = faites.filter(f => f.muscles.includes(m)).map(f => f.jour); return d.length ? jours[0] - Math.max(...d) : 30; };
  const haut = s => s.muscles.some(m => DU_HAUT.includes(m));

  // Coût d'un enchaînement : plus c'est bas, mieux c'est
  const cout = plan => {
    let c = 0; const tout = [...faites, ...plan].sort((a, b) => a.jour - b.jour);
    for (const s of plan) {
      c += Math.max(0, s.muscles.filter(m => m !== 'avantbras').length - 4) * 2;            // séance trop chargée
      for (const a of tout) {
        const h = (s.jour - a.jour) * 24; if (a === s || h < 0 || h >= 96) continue;
        for (const m of s.muscles) {
          if (a.muscles.includes(m) && h < 48) c += 100;                                       // même muscle trop tôt
          if (a.muscles.some(x => AIDE[x].includes(m))) c += h < 48 ? 10 : (96 - h) / 48;       // muscle déjà fatigué
          if (a.muscles.some(x => AIDE[m].includes(x)) && h < 48) c += 6;                       // muscle qui aide encore fatigué
        }
        if (espacer && haut(s) && haut(a) && h < 48) c += 20;
      }
    }
    // à égalité : d'abord les muscles pas travaillés depuis le plus longtemps, puis l'ordre de PRIORITE
    plan.forEach((s, i) => { const m = s.muscles[0]; c += i * (Math.min(14, anciennete(m)) / 100 + (PRIORITE.length - PRIORITE.indexOf(m)) / 1000); });
    return c;
  };
  const garde = g => g.map(l => l.filter(m => reste.includes(m))).filter(l => l.length);
  const ordres = l => l.length < 2 ? [l] : l.flatMap((x, i) => ordres([...l.slice(0, i), ...l.slice(i + 1)]).map(r => [x, ...r]));
  let mieux = null;
  const essaie = (groupes) => {
    if (!groupes.length || groupes.length > k) return;
    for (const o of ordres(groupes)) {
      const plan = o.map((m, i) => ({ jour: jours[i], muscles: [...m] }));
      if (reste.includes('abdos')) {                                                          // les abdos vont avec la séance la plus légère
        const t = plan.reduce((a, b) => b.muscles.length < a.muscles.length || (b.muscles.length === a.muscles.length && !haut(b)) ? b : a); t.muscles.push('abdos');
      }
      const c = cout(plan) + (k - groupes.length) * 5; if (!mieux || c < mieux.c - 1e-9) mieux = { c, plan };
    }
  };
  if (k === 1) {
    const g = garde([...DECOUPES_HAUT[1], ...DECOUPES_BAS[1]]);
    if (g.length > 1) {                                                                       // une seule séance pour tout : un peu de chaque
      const recent = m => faites.some(f => (jours[0] - f.jour) * 24 < 48 && (f.muscles.includes(m) || f.muscles.some(x => AIDE[x].includes(m))));
      mieux = { plan: [{ jour: jours[0], muscles: reste.filter(m => !recent(m)).slice(0, 5) }] };
    } else essaie(g);
  } else for (const h of [0, 1, 2, 3]) for (const b of [0, 1, 2]) {
    const gh = h ? garde(DECOUPES_HAUT[h]) : [], gb = b ? garde(DECOUPES_BAS[b]) : [];
    if (gh.length !== h || gb.length !== b) continue;
    if (!h && garde(DECOUPES_HAUT[1]).length || !b && garde(DECOUPES_BAS[1]).length) continue;  // ne rien oublier
    essaie([...gh, ...gb]);
  }
  const plan = mieux ? mieux.plan : [];
  // Il reste des jours : deuxième passage, sinon cardio
  const blocs = [...DECOUPES_BAS[1], ['dos', 'biceps'], ['pecs', 'triceps'], ['epaules', 'abdos'], ['fessiers', 'abdos'], ['abdos']].filter(b => !(pause && b.some(m => DU_HAUT.includes(m))));
  for (const j of jours.filter(j => !plan.some(s => s.jour === j))) {
    const tout = [...faites, ...plan];
    const libre = blocs.filter(b => b.every(m => tout.every(a => Math.abs(j - a.jour) * 24 >= 48 || !(a.muscles.includes(m) || a.muscles.some(x => AIDE[x].includes(m)))))
      && !(espacer && b.some(m => DU_HAUT.includes(m)) && tout.some(a => haut(a) && Math.abs(j - a.jour) * 24 < 48)));
    const vieux = b => Math.min(...b.map(m => { const d = tout.filter(a => a.muscles.includes(m) && a.jour < j).map(a => a.jour); return d.length ? j - Math.max(...d) : 30; }));
    libre.sort((a, b) => vieux(b) - vieux(a));
    plan.push({ jour: j, muscles: libre.length ? [...libre[0]] : ['cardio'], repasse: true });
  }
  return plan.sort((a, b) => a.jour - b.jour);
}

// ---------------------------------------------------------------------------------------------
// BLOC SOLIDITÉ : deux exercices légers pour les muscles qui tiennent l'épaule en place.
// Placé en fin de séance, jusqu'à 3 fois par semaine, avec 48 h entre deux passages.
// Une séance « épaules » compte comme un passage.
// ---------------------------------------------------------------------------------------------
export const SOLIDITE = { max: 3, series: 2, rep: 15, repos: 45, paires: [['rotelast', 'omoelast'], ['rotintelast', 'scaption']], sansMateriel: ['isoext', 'omoplates'] };
export function placeSolidite(seances) {
  const ordre = [...seances].sort((a, b) => a.jour - b.jour), pris = ordre.filter(s => s.muscles.includes('epaules')).map(s => s.jour);
  return ordre.map(s => {
    const ok = !s.muscles.includes('epaules') && pris.length < SOLIDITE.max && pris.every(j => Math.abs(s.jour - j) * 24 >= 48);
    if (ok) pris.push(s.jour);
    return { ...s, solidite: ok };
  });
}
