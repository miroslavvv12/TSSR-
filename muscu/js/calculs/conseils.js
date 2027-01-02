// « Le point de la semaine » : une seule chose à changer, la plus utile, puis ce qui va bien. Sans assez de données, l'appli se tait.
import { MUSCLES } from '../donnees/donnees.js';
import { joursEntre } from './dates.js';
import { ajouteJours, noms } from './semaine.js';
import { jourSeance, seriesParMuscle, recordsBattus } from './seances.js';
import { somme } from './nutrition.js';
import { exo, candidats } from './tirage.js';
import { tendance } from './epaule.js';
import { ALIMENT } from './comprendre.js';
import { prises } from './quotidien.js';
import { droite } from './depense.js';

const f = (x, d = 0) => x.toLocaleString('fr-FR', { maximumFractionDigits: d }), moyenne = l => l.reduce((t, x) => t + x, 0) / l.length, s = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
// Ce que le poids fait par semaine, sur quatre semaines au plus : { kg, part, doute }, ou null s'il manque des pesées.
// doute : l'erreur possible. Une alerte ne part que si elle tient malgré ce doute.
export function rythmePoids(pesees, aujourdhui, horsEau = null) {
  const de = ajouteJours(aujourdhui, -28), p = pesees.filter(x => x.jour >= de && x.jour <= aujourdhui && !(horsEau && x.jour >= horsEau.de && x.jour < horsEau.a)).sort((a, b) => a.jour.localeCompare(b.jour)), duree = p.length ? joursEntre(p[0].jour, p.at(-1).jour) : 0;
  if (p.length < 5 || duree < 14) return null;
  const d = droite(p.map(x => [joursEntre(p[0].jour, x.jour), x.kg])), poids = moyenne(p.map(x => x.kg));
  return { kg: d.pente * 7, part: d.pente * 7 / poids * 100, doute: d.erreur * 7, duree, n: p.length };
}
// De quoi combler ce qui manque en protéines, avec un seul aliment courant que l'on mange.
const SOURCES = [['poulet', 10, 'de poulet'], ['colin', 10, 'de poisson blanc'], ['fb3', 50, 'de fromage blanc'], ['oeuf', 55, 'd\'œufs'], ['lentilles', 10, 'de lentilles']];
export function deQuoi(g, refus = []) {
  const x = SOURCES.find(([id]) => !refus.includes(id) && ALIMENT.get(id)); if (!x) return null;
  const [id, pas, nom] = x, a = ALIMENT.get(id), n = Math.max(1, Math.round(g / a.p * 100 / pas));
  return id === 'oeuf' ? s(n, 'œuf') : `${f(n * pas)} g ${nom}${['poulet', 'colin', 'lentilles'].includes(id) ? (id === 'lentilles' ? ', poids sec' : ', poids cru') : ''}`;
}

// d : { aujourdhui, depuis, ctx, seances, sorties, fragile, objectif, pesees, repas: [{ jour, repas }], cible, rythme, horsEau, quotidien, refuses }
// Renvoie { change: { id, titre, texte, vers, bouton } ou null, bien: [phrases] }, ou null tant qu'il n'y a rien à dire.
export function point(d) {
  const { aujourdhui: auj, ctx, cible: c } = d; if (joursEntre(d.depuis, auj) < 7) return null;
  const de = ajouteJours(auj, -7), bien = [], a = (id, titre, texte, vers, bouton, plus = {}) => ({ id, titre, texte, vers, bouton, ...plus });
  const faites = d.seances.filter(x => jourSeance(x) >= de), derniere = d.seances.length ? jourSeance(d.seances.at(-1)) : null, absent = derniere && joursEntre(derniere, auj);
  // Repas : seules les journées finies comptent, et une journée à moins de la moitié du repos est une journée à moitié notée.
  const notes = d.repas.filter(x => x.jour >= de && x.jour < auj).map(x => ({ ...somme(Object.values(x.repas).flat()), journal: x.repas })).filter(x => x.kcal > 0), pleins = c ? notes.filter(x => x.kcal >= c.repos * .6) : [], assez = pleins.length >= 4, kcal = assez ? moyenne(pleins.map(x => x.kcal)) : null, p = assez ? moyenne(pleins.map(x => x.p)) : null;
  const suitRepas = d.repas.some(x => x.jour < auj && Object.values(x.repas).some(l => l.length)), poids = rythmePoids(d.pesees, auj, d.horsEau), pese = d.pesees.map(x => x.jour).sort().at(-1), t = tendance(d.sorties, d.depuis, auj);
  const quinze = d.seances.filter(x => !x.endurance && jourSeance(x) >= ajouteJours(auj, -14)), series = seriesParMuscle(quinze, ctx, .5), oublies = quinze.length >= 3 ? Object.keys(MUSCLES).filter(m => ['pecs', 'dos', 'epaules', 'cuisses', 'ischios', 'fessiers', 'abdos'].includes(m) && series[m] < 2 && candidats(m, ctx).length) : [];

  const change = () => {
    if (t.hausse) return a('epaule', 'Parle de ton épaule', 'Tes sorties d\'épaule montent depuis deux semaines. Montre le résumé à ton kiné ou à ton chirurgien.', 'resume', 'Préparer le résumé');
    if (assez && kcal < c.repos * .95) return a('peu', 'Vérifie ce que tu notes', `En moyenne ${f(Math.round(kcal / 10) * 10)} kcal par jour, moins que les ${f(Math.round(c.repos / 10) * 10)} que ton corps brûle au repos. Il manque des aliments dans le journal, ou tu manges trop peu pour garder ton muscle.`, 'journal', 'Voir mon journal');
    if (poids && poids.part < 0 && (poids.kg + poids.doute) / poids.kg * poids.part < -1) return a('vite', 'Ralentis un peu', `Tu perds environ ${f(-poids.kg, 1)} kg par semaine, plus de 1 % de ton poids. À ce rythme, tu risques de perdre aussi du muscle. Mange un peu plus, surtout autour des séances.`, 'profil', 'Revoir mon objectif');
    if (!d.seances.length) return a('debut', 'Fais ta première séance', 'Aucune séance notée pour l\'instant. L\'appli en a une toute prête, à ton niveau.', 'muscu', 'Voir la séance');
    if (absent >= 7) return a('seance', 'Reprends par une séance', `Ta dernière séance date d'il y a ${absent} jours. ${absent > 10 ? 'Les charges conseillées ont baissé d\'une plaque pour la reprise.' : 'Tes charges n\'ont pas bougé.'}`, 'muscu', 'Voir la séance');
    if (d.rythme > 0 && c?.deficit > 0 && poids && poids.duree >= 21 && poids.n >= 8 && poids.doute < .2 && poids.kg > -.05) return a('plateau', 'Note tout pendant une semaine', `Ton poids ne descend plus depuis ${Math.round(poids.duree / 7)} semaines. Le plus souvent, des choses manquent dans le journal : huile, sauces, boissons, grignotage.`, 'depense', 'Ma vraie dépense');
    if (d.rythme < 0 && poids && poids.part > 0 && (poids.kg - poids.doute) / poids.kg * poids.part > .5) return a('prise', 'Ralentis un peu', `Tu prends environ ${f(poids.kg, 1)} kg par semaine, plus de 0,5 % de ton poids. Au-delà, c'est surtout du gras.`, 'profil', 'Revoir mon objectif');
    if (assez && p < c.proteines[0] * .9) {
      const g = Math.round(c.proteines[0] - p), poudre = d.quotidien.filter(x => x.genre === 'proteine'), vues = pleins.filter(x => poudre.length && prises(poudre, x.journal).every(y => y.note)).length, q = deQuoi(g, d.refuses);
      return a('proteines', 'Ajoute des protéines', `Il te manque environ ${g} g par jour pour garder et construire du muscle.${poudre.length && vues < pleins.length / 2 ? ` Ta protéine en poudre n'est notée que ${vues} jour${vues > 1 ? 's' : ''} sur ${pleins.length}.` : q ? ` C'est à peu près ${q}.` : ''}`, 'menus', 'Idées de repas');
    }
    if (oublies.length) return a('muscles', oublies.length > 2 ? 'Des muscles attendent leur tour' : `Travaille ${oublies.length > 1 ? 'aussi ' : ''}${noms(oublies).toLowerCase()}`, `Presque rien depuis deux semaines : ${noms(oublies).toLowerCase()}.`, 'muscles', 'Choisir ces muscles', { muscles: oublies });
    if (c && pese && joursEntre(pese, auj) >= 10) return a('pesee', 'Pèse-toi', `Ta dernière pesée date d'il y a ${joursEntre(pese, auj)} jours, et ta cible en dépend. Une ou deux fois par semaine suffisent.`, 'pesee', 'Ajouter une pesée');
    if (suitRepas && c && !assez) return a('journal', 'Note des journées entières', pleins.length ? `${pleins.length} journée${pleins.length > 1 ? 's' : ''} sur les 7 dernières. Avec 4, l'appli peut te dire où tu en es.` : 'Aucune journée complète sur les 7 dernières. Avec 4, l\'appli peut te dire où tu en es.', 'journal', 'Voir mon journal');
    return null;
  };

  const battus = new Set(); d.seances.forEach((x, i) => { if (jourSeance(x) >= de) for (const r of recordsBattus(x, d.seances.slice(0, i), ctx)) battus.add(r.id); });
  if (faites.length) bien.push(d.objectif ? `${s(faites.length, 'séance')} en 7 jours, pour un objectif de ${d.objectif}.` : `${s(faites.length, 'séance')} en 7 jours.`);
  if (battus.size) { const l = [...battus].slice(0, 2).map(id => exo(id, ctx).n); bien.push(`Plus lourd, ou plus de répétitions : ${l.join(', ')}${battus.size > 2 ? ` et ${battus.size - 2} autre${battus.size > 3 ? 's' : ''}` : ''}.`); }
  if (d.rythme > 0 && poids && poids.part <= -.2 && poids.part >= -1) bien.push(`Ton poids descend de ${f(-poids.kg, 1)} kg par semaine : un bon rythme pour garder ton muscle.`);
  if (d.rythme < 0 && poids && poids.part >= .1 && poids.part <= .5) bien.push(`Ton poids monte de ${f(poids.kg, 1)} kg par semaine : assez lentement pour prendre surtout du muscle.`);
  if (assez && p >= c.proteines[0] * .97) bien.push(`${f(p)} g de protéines par jour : dans ta cible.`);
  if (d.fragile && t.cette !== null && t.avant !== null && t.cette < t.avant - .05) bien.push('Moins de sorties d\'épaule que la semaine d\'avant.');
  const x = change(); return x || bien.length ? { change: x, bien: bien.slice(0, 4) } : null;
}
