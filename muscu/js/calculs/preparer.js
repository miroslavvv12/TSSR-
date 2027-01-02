// « Comment préparer » : les étapes d'un repas proposé, de la plus longue à la plus courte. Les temps sont des repères de cuisine courante.
// Une préparation : [minutes, ce qu'il faut faire]. 0 minute : rien à cuire.
const P = {
  lentilles: [25, 'Lentilles : mets-les dans trois fois leur volume d\'eau froide, puis 20 à 25 min à petits bouillons. Sel à la fin.'],
  pdt: [20, 'Pommes de terre : coupées en gros morceaux, 20 min dans l\'eau salée. Au micro-ondes : piquées, couvertes, 7 à 10 min.'],
  riz: [12, 'Riz : 10 à 12 min dans une grande casserole d\'eau bouillante salée, puis égoutte.'],
  pates: [10, 'Pâtes : 8 à 10 min dans une grande casserole d\'eau bouillante salée, puis égoutte.'],
  quinoa: [14, 'Quinoa : rince-le, puis 12 à 14 min dans l\'eau bouillante salée.'],
  semoule: [6, 'Semoule : verse le même volume d\'eau bouillante, couvre, attends 5 min, puis égrène à la fourchette.'],
  poulet: [14, 'Poulet : à la poêle, feu moyen, 6 à 7 min de chaque côté. Il est cuit quand le milieu n\'est plus rose du tout.'],
  dinde: [10, 'Dinde : à la poêle, feu moyen, 4 à 5 min de chaque côté. Elle est cuite quand le milieu n\'est plus rose du tout.'],
  steak5: [8, 'Steak haché : à la poêle, 3 à 4 min de chaque côté, cuit jusqu\'au milieu.'],
  colin: [12, 'Poisson : à la poêle ou à la vapeur, 10 à 12 min, même encore surgelé. Il est cuit quand il se défait tout seul.'],
  cabillaud: [10, 'Poisson : à la poêle ou à la vapeur, 8 à 10 min. Il est cuit quand il se défait tout seul.'],
  oeuf: [10, 'Œufs : durs, 9 à 10 min dans l\'eau bouillante. Ou à la poêle, 3 min.'],
  brocoli: [10, 'Brocolis : 8 à 10 min à la vapeur ou dans l\'eau salée, sans les décongeler.'],
  hv: [10, 'Haricots verts : 8 à 10 min dans l\'eau bouillante salée, sans les décongeler.'],
  rata: [20, 'Légumes pour ratatouille : 15 à 20 min à la poêle, à couvert, sans les décongeler.'],
  potage: [5, 'Soupe : réchauffe-la 5 min à la casserole.'],
  carotte: [12, 'Carottes : en rondelles, 10 à 12 min à la vapeur ou à l\'eau. Râpées, elles se mangent crues.'],
  oignon: [0, 'Oignon : émincé fin. Cru dans une salade, ou 5 min à la poêle avec le reste.'],
  thon: [0, 'Thon : égoutte la boîte, puis émiette.'], sardines: [0, 'Sardines : égoutte l\'huile de la boîte.'],
  paincomplet: [0, 'Pain : grillé si tu veux.'],
};
const LAITAGES = { fb3: 'le fromage blanc', skyr: 'le skyr', yaourt: 'le yaourt' }, FRUITS = { pomme: 'la pomme en morceaux', poire: 'la poire en morceaux', banane: 'la banane en rondelles', orange: 'l\'orange en quartiers' }, NOIX = { amande: 'les amandes', noix: 'les noix' };
const FROIDS = new Set(['lentilles', 'riz', 'pates', 'quinoa', 'semoule', 'poulet', 'dinde', 'pdt', 'oeuf', 'carotte', 'potage', 'rata', 'hv', 'brocoli']);
// lignes : [{ id, g }], un repas de menu(). Renvoie { minutes, etapes, garde }, ou null s'il n'y a rien à préparer.
export function preparation(lignes) {
  const ids = lignes.filter(x => !x.fixe).map(x => x.id), cuits = ids.filter(i => P[i]).sort((a, b) => P[b][0] - P[a][0]), etapes = cuits.map(i => P[i][1]), lait = ids.find(i => LAITAGES[i]), avoine = ids.includes('avoine');
  if (lait || avoine) { const avec = ids.filter(i => FRUITS[i] || NOIX[i]).map(i => FRUITS[i] || NOIX[i]); etapes.push(`${avoine ? `Mélange les flocons d'avoine et ${lait ? LAITAGES[lait] : 'un peu d\'eau ou de lait'}, attends 5 min` : `Dans un bol, verse ${LAITAGES[lait]}`}${avec.length ? `, puis ajoute ${avec.join(' et ')}` : ''}.`); }
  if (ids.includes('huile')) etapes.push('Huile : mesure-la à la cuillère, 5 g par cuillère à café. À l\'œil, on en met souvent le double.');
  if (!etapes.length) return null;
  // Tout cuit en même temps : le repas prend le temps du plus long, plus quelques minutes pour s'organiser.
  return { minutes: cuits.length && P[cuits[0]][0] ? Math.ceil((P[cuits[0]][0] + 5) / 5) * 5 : 5, etapes, cuit: cuits.some(i => P[i][0]), garde: cuits.some(i => P[i][0] && FROIDS.has(i)) };
}
