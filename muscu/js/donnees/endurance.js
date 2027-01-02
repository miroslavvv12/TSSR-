// Course à pied et vélo : ce que l'appli sait proposer. Les repères et leurs sources sont dans SOURCES.md, « Course et vélo ».

// exos : ce qui est noté dans la séance, dehors puis à l'intérieur. muscles : ceux qui travaillent, montrés en rouge.
export const SPORTS = {
  course: { n: 'Course', titre: 'Course', exos: ['courir', 'course'], lieux: ['Dehors', 'Tapis'], muscles: ['cuisses', 'mollets', 'ischios', 'fessiers'] },
  velo: { n: 'Vélo', titre: 'Vélo', exos: ['veloroute', 'velofixe'], lieux: ['Route', 'Home trainer'], muscles: ['cuisses', 'fessiers', 'mollets'] },
};
export const NIVEAUX = {
  course: [['Je débute, ou je reprends', 'Un programme qui alterne course et marche, jusqu\'à 30 minutes sans t\'arrêter.'], ['Je cours 30 minutes sans m\'arrêter', 'Des courses faciles, une plus longue, et un peu de vitesse.'], ['Je cours chaque semaine depuis 3 mois ou plus', 'Toutes les séances, dont le fractionné et l\'allure soutenue.']],
  velo: [['Je débute, ou je reprends', 'Des sorties faciles d\'une heure ou moins.'], ['Je roule de temps en temps', 'Des sorties faciles, une plus longue, et un peu de rythme.'], ['Je roule chaque semaine', 'Toutes les séances, avec des sorties longues.']],
};

// Le programme pour débuter : [fois, minutes de course, minutes de marche]. Le temps total reste presque le même, c'est la part de course qui monte.
// Découpage choisi par l'appli : aucune étude ne dit quel programme est le meilleur.
export const PALIERS = [null, [8, 1, 2], [8, 1.5, 1.5], [7, 2, 1.5], [6, 3, 1.5], [5, 4, 1.5], [4, 5.5, 1.5], [3, 8, 1.5], [2, 12, 2], [2, 14, 1], [1, 30, 0]];
export const FOIS_PAR_PALIER = 3;

// Une sortie se règle par sa durée (minutes), ou par ses répétitions : fois × (fort, doux), en secondes, en un ou plusieurs blocs séparés par « entre ».
// dur : compte comme une sortie dure, une seule par semaine. defauts : réglages selon le niveau 0, 1, 2. mini : premier niveau à qui l'appli la propose d'elle-même.
export const GENRES = {
  course: {
    debut: { n: 'Course et marche', d: 'Le programme pour débuter' },
    facile: { n: 'Course facile', d: 'Tu peux parler en phrases entières', pourquoi: 'C\'est la base : la plupart des courses devraient être à cette allure. Trop lent n\'existe pas.', minutes: [20, 30, 45] },
    longue: { n: 'Course longue', d: 'Facile, mais plus longtemps', pourquoi: 'Elle apprend au corps à durer. Même allure que les courses faciles : tu dois pouvoir parler jusqu\'au bout.', minutes: [25, 40, 75], mini: 1 },
    court: { n: 'Fractionné court', d: 'Des accélérations courtes, puis tu ralentis', pourquoi: 'Il fait monter le souffle en peu de temps. Vite, mais sans sprinter : la dernière fois doit ressembler à la première.', dur: 1, mini: 1, fort: ['vite', 'Accélère'], doux: ['lent', 'Ralentis'], chauffe: 10, calme: 5, reglages: [[6, 30, 60], [8, 30, 60], [12, 30, 30]] },
    long: { n: 'Fractionné long', d: 'Des efforts de quelques minutes', pourquoi: 'Plus vite que ton allure facile, à une vitesse que tu tiens jusqu\'au bout de chaque effort.', dur: 1, mini: 2, fort: ['vite', 'Accélère'], doux: ['lent', 'Ralentis'], chauffe: 10, calme: 5, reglages: [[3, 120, 120], [4, 120, 120], [5, 180, 120]] },
    soutenu: { n: 'Allure soutenue', d: 'Tu ne peux dire que quelques mots', pourquoi: 'Une allure ferme mais régulière, que tu pourrais tenir près d\'une heure.', dur: 1, mini: 1, fort: ['soutenu', 'Allure soutenue'], doux: ['lent', 'Ralentis'], chauffe: 10, calme: 5, reglages: [[2, 300, 180], [2, 420, 180], [3, 480, 180]] },
    cotes: { n: 'Côtes', d: 'Monte en courant, redescends en marchant', pourquoi: 'De la force pour les jambes, et du souffle. Choisis une pente où tu peux encore courir.', dur: 1, mini: 2, fort: ['monte', 'Monte'], doux: ['descend', 'Redescends en marchant'], chauffe: 10, calme: 5, reglages: [[4, 20, 90], [6, 30, 90], [8, 40, 90]] },
    libre: { n: 'Course libre', d: 'Juste le chrono', libre: 1 },
  },
  velo: {
    facile: { n: 'Sortie facile', d: 'Tu peux parler en phrases entières', pourquoi: 'C\'est la base : la plupart des sorties devraient être à cette allure. Petit braquet, les jambes tournent sans forcer.', minutes: [45, 60, 90] },
    longue: { n: 'Sortie longue', d: 'Facile, mais plus longtemps', pourquoi: 'Elle apprend au corps à durer. Mange et bois pendant la sortie, sans attendre d\'avoir faim.', minutes: [60, 90, 150], mini: 1 },
    recup: { n: 'Récupération', d: 'Très tranquille, tout à plat', pourquoi: 'Le lendemain d\'une grosse journée. Si tu forces, ce n\'est plus de la récupération.', minutes: [30, 40, 45], mini: 1 },
    soutenu: { n: 'Allure soutenue', d: 'Tu ne peux dire que quelques mots', pourquoi: 'Un effort ferme et régulier, sur une route plate ou en faux plat, sans carrefour.', dur: 1, mini: 1, fort: ['soutenu', 'Allure soutenue'], doux: ['lent', 'Ralentis'], chauffe: 15, calme: 10, reglages: [[2, 300, 180], [2, 480, 300], [3, 600, 300]] },
    trente: { n: 'Fractionné court', d: '30 secondes vite, 30 secondes doucement, en deux blocs', pourquoi: 'Il fait monter le souffle en peu de temps. Plus sûr sur home trainer, ou sur une route vide et droite.', dur: 1, mini: 1, blocs: 2, entre: 300, fort: ['vite', 'Accélère'], doux: ['lent', 'Ralentis'], chauffe: 15, calme: 10, reglages: [[4, 30, 30], [6, 30, 30], [10, 30, 30]] },
    cotes: { n: 'Côtes', d: 'Monte régulier, redescends pour récupérer', pourquoi: 'Reste assis le plus possible, avec un braquet qui tourne. Redescends prudemment : la récupération n\'est pas une course.', dur: 1, mini: 1, fort: ['monte', 'Monte'], doux: ['descend', 'Redescends'], chauffe: 15, calme: 10, reglages: [[3, 120, 180], [4, 180, 240], [5, 300, 300]] },
    libre: { n: 'Sortie libre', d: 'Juste le chrono', libre: 1 },
  },
};
// Ce que dit l'écran à chaque étape : le mot, puis l'aide.
export const ETAPES = {
  course: { marche: ['Marche', 'D\'un bon pas'], cours: ['Cours', 'Lentement : tu dois pouvoir parler'], chauffe: ['Échauffement', 'Doucement, puis un peu plus vite à la fin'], facile: ['Course facile', 'Tu dois pouvoir parler'], lent: ['Ralentis', 'Trottine ou marche'], calme: ['Retour au calme', 'De plus en plus lentement'], vite: ['Accélère', 'Vite, sans sprinter'], soutenu: ['Allure soutenue', 'Régulier, quelques mots seulement'], monte: ['Monte', 'Petits pas, buste droit'], descend: ['Redescends', 'En marchant'], libre: ['C\'est parti', 'À ton allure'] },
  velo: { chauffe: ['Échauffement', 'Petit braquet, doucement'], facile: ['Roule facile', 'Tu dois pouvoir parler'], lent: ['Ralentis', 'Petit braquet, souffle'], calme: ['Retour au calme', 'De plus en plus tranquille'], vite: ['Accélère', 'Vite, sans sprinter'], soutenu: ['Allure soutenue', 'Régulier, quelques mots seulement'], monte: ['Monte', 'Assis, un braquet qui tourne'], descend: ['Redescends', 'Prudemment'], libre: ['C\'est parti', 'À ton allure'] },
};
// Les étapes où l'on force : autre couleur, autre son, autre pictogramme.
export const FORTES = ['cours', 'vite', 'soutenu', 'monte'];

// Manger en route : [nom, grammes, code Ciqual]. Les glucides se calculent avec la table Ciqual, et un test les compare.
export const EN_ROUTE = {
  course: [['une gourde de compote', 90, '13212', 22.4], ['50 cl de boisson pour le sport', 500, '18348', 5.4]],
  velo: [['une banane', 120, '13005', 19.7], ['une gourde de compote', 90, '13212', 22.4], ['une barre de céréales aux fruits', 25, '31113', 74.1], ['deux tranches de pain d\'épices', 40, '23200', 71.8], ['50 cl de boisson pour le sport', 500, '18348', 5.4]],
};

const P = (t, ...l) => [t, l];
export const GUIDES = {
  course: [
    P('La bonne allure', 'Presque tout se court lentement : tu dois pouvoir parler en phrases entières. Si tu n\'y arrives pas, ralentis, ou marche une minute.', 'Au début, cela peut vouloir dire courir à peine plus vite que tu ne marches. C\'est normal, et ça marche.', 'Une seule séance dure par semaine suffit, quand tu cours déjà depuis un moment.'),
    P('Augmenter sans se blesser', 'Ne cours pas d\'un coup beaucoup plus loin que ta plus longue course du dernier mois. Au-delà de 10 % de plus, les blessures deviennent plus fréquentes.', 'Laisse un jour sans course entre deux courses, surtout au début : les os et les tendons s\'habituent moins vite que le souffle.', 'Un palier trop dur se refait. Un palier trop facile se passe.'),
    P('Courbature ou douleur ?', 'Des muscles raides le lendemain, des deux côtés : c\'est une courbature, elle passe en quelques jours.', 'Une douleur précise, d\'un seul côté, qui grandit quand tu cours ou qui te fait boiter : arrête-toi et marche. Si elle revient à la sortie suivante, montre-la à un médecin ou à un kiné.', 'Douleur dans la poitrine, malaise, souffle coupé au repos : arrête tout et appelle le 15 ou le 112.'),
    P('Le matériel', 'Des chaussures de course dans lesquelles tu te sens bien dès l\'essai, avec un peu de place devant les orteils. C\'est le seul achat utile pour commencer.', 'Des vêtements légers : habille-toi comme s\'il faisait dix degrés de plus.', 'Le soir, quelque chose de clair ou de réfléchissant, et une petite lampe.'),
    P('Avec la muscu', 'Courir ou rouler ne fait pas fondre le muscle et n\'empêche pas de progresser à la salle.', 'Le même jour, laisse si possible au moins 3 heures entre les deux. Sinon, fais la muscu en premier.', 'Après une séance de jambes, choisis une course facile plutôt que du fractionné.'),
    P('Boire et manger', 'Pour moins d\'une heure, bois avant et après, rien à emporter s\'il ne fait pas chaud.', 'Ne pars pas juste après un gros repas : attends 2 à 3 heures, ou prends seulement un fruit avant.', 'Au-delà d\'une heure et quart, emporte à boire et un peu de sucre : compote à boire, fruits secs.'),
  ],
  velo: [
    P('Avant de partir', 'Pneus : la pression est écrite sur le côté du pneu. Regarde s\'il y a une coupure.', 'Freins : serre les deux leviers, la roue doit se bloquer sans que le levier touche le guidon.', 'Chaîne : elle tourne sans bruit. Roues : bien serrées.', 'Sur toi : casque, gilet ou vêtements clairs, téléphone, pièce d\'identité, un peu d\'argent.', 'Dans la sacoche : chambre à air, démonte-pneus, pompe, multi-outil.'),
    P('Ce que dit la loi', 'La nuit, ou quand on voit mal : feu blanc ou jaune devant, feu rouge derrière. Le vélo doit aussi avoir des réflecteurs, une sonnette et deux freins.', 'Hors agglomération, la nuit ou quand on voit mal : gilet réfléchissant obligatoire.', 'Le casque n\'est obligatoire que pour les moins de 12 ans. Porte-le quand même.', 'Rien dans les oreilles : écouteurs et oreillettes sont interdits à vélo.'),
    P('La position', 'Selle : talon posé sur la pédale tout en bas, la jambe doit être tendue. Avec l\'avant du pied, le genou reste alors un peu plié.', 'Coudes souples, épaules basses, mains posées sans serrer. Change souvent de position.', 'Mal au genou, au dos ou des mains qui s\'engourdissent : c\'est souvent un réglage. Un magasin de vélo peut le vérifier.'),
    P('Rouler', 'Petit braquet : des jambes qui tournent vite fatiguent moins les genoux que des jambes qui poussent fort.', 'Passe les vitesses avant la côte, pas dedans.', 'Regarde loin, freine avant le virage, et laisse un mètre avec les voitures garées : une portière peut s\'ouvrir.', 'Tes étapes sonnent : pas besoin de regarder l\'iPhone en roulant.'),
    P('Boire et manger', 'Moins d\'une heure : une gourde d\'eau suffit.', 'De 1 h à 2 h 30 : 30 à 60 g de glucides par heure, dès la première heure. Plus longtemps : jusqu\'à 90 g par heure, si ton ventre l\'accepte.', 'Bois par petites gorgées, selon ta soif, et plus quand il fait chaud.', 'Essaie d\'abord sur tes sorties faciles ce que tu comptes manger pendant une longue.'),
    P('Crevaison', 'Mets-toi loin de la route. Passe la chaîne sur le plus petit pignon si c\'est la roue arrière, et retire la roue.', 'Décolle un côté du pneu avec les démonte-pneus, sors la chambre à air.', 'Passe les doigts doucement à l\'intérieur du pneu pour trouver et enlever ce qui a percé.', 'Gonfle à peine la chambre neuve, mets-la en place, remets le pneu à la main, puis gonfle en vérifiant qu\'elle n\'est pas pincée.'),
    P('Avec la muscu', 'Rouler ne fait pas fondre le muscle et n\'empêche pas de progresser à la salle.', 'Le même jour, laisse si possible au moins 3 heures entre les deux. Sinon, fais la muscu en premier.', 'Après une séance de jambes, choisis une sortie facile plutôt que des côtes.'),
  ],
};
