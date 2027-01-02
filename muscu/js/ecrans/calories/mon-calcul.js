// Mon calcul, ligne par ligne, puis la dépense mesurée sur les repas et la balance.
import { session } from '../../session.js';
import { somme } from '../../calculs/nutrition.js';
import { ageActuel, jourDe, enClair } from '../../calculs/dates.js';
import { ajouteJours } from '../../calculs/semaine.js';
import { mesure, FENETRE } from '../../calculs/depense.js';
import { eau, eauEnCours } from '../../calculs/quotidien.js';
import { h, montre, page, bouton, section, annonce, feuille } from '../dom.js';
import { dernierPoids, joursDeRepas } from '../contexte.js';
import { ACTIVITES } from '../premier-lancement.js';

import { nb, pluriel } from '../formats.js';
import { cible } from './commun.js';

const etape = (nom, calcul, resultat, mots) => h('li', { class: 'etape-calcul' }, h('div', { class: 'entre' }, h('b', {}, nom), h('b', { class: 'nb' }, resultat)), calcul ? h('p', { class: 'calcul nb' }, calcul) : null, h('p', { class: 'aide' }, mots));
export function ecran({ retour }) {
  const ici = () => ecran({ retour }), c = cible(), p = session.docs.lis('profil'), kg = dernierPoids();
  const pese = async () => (await import('../progres/accueil.js')).demandeMesure('poids', ici);
  if (!c) return montre(page({ titre: 'Mon calcul', retour, actions: [bouton('Ajouter une pesée', pese)] }, h('p', {}, 'Il manque ton poids pour faire le calcul.')));
  const age = ageActuel(p), act = ACTIVITES.find(a => a[0] === p.activite)?.[1], f = p.sexe === 'femme';
  montre(page({ titre: 'Mon calcul', retour },
    h('div', { class: 'carte heros' }, h('p', {}, 'Ta cible par jour'), h('p', { class: 'tres-grand nb' }, nb(c.affichee, 0), h('small', {}, ' kcal')), h('p', {}, `${nb(c.proteines[0], 0)} à ${nb(c.proteines[1], 0)} g de protéines, ${nb(c.lipides, 0)} g de lipides, ${nb(c.glucides, 0)} g de glucides`)),
    h('ol', { class: 'carte calculs' },
      etape('Ton corps au repos', `10 × ${nb(kg, 1)} + 6,25 × ${p.taille} − 5 × ${age} ${f ? '− 161' : '+ 5'}`, nb(c.repos, 0) + ' kcal', `Ce que ton corps brûle en restant allongé toute la journée : ${nb(kg, 1)} kg, ${p.taille} cm, ${age} ans.`),
      etape('Tes journées', `${nb(c.repos, 0)} × ${nb(p.activite, 2)}`, nb(c.depense, 0) + ' kcal', `Ce que tu dépenses en vivant normalement. Ton choix : « ${act} ».`),
      etape('Ton objectif', `${nb(c.depense, 0)} ${c.deficit < 0 ? '+' : '−'} ${nb(Math.abs(c.deficit), 0)}`, nb(c.cible, 0) + ' kcal', c.jeune ? 'Avant 18 ans, ton corps grandit encore : l\'appli ne retire rien. Pour perdre du poids, parles-en à ton médecin.' : c.deficit < 0 ? `Tu manges ${nb(-c.deficit, 0)} kcal de plus que ta dépense, pour prendre du poids doucement. Plus que ça ajoute surtout du gras.` : c.sansDeficit ? 'Ton poids est déjà bas pour ta taille : l\'appli ne retire rien.' : c.plancher ? 'L\'appli s\'arrête à ce que ton corps brûle au repos. Elle ne descend jamais dessous.' : c.deficit ? `Tu manges ${nb(c.deficit, 0)} kcal de moins que ta dépense. Jamais plus de 500.` : 'Tu manges autant que tu dépenses : ton poids reste stable.'),
      etape('Protéines', `${nb(c.parKilo[0], 1)} à ${nb(c.parKilo[1], 1)} g × ${nb(kg, 1)} kg`, `${nb(c.proteines[0], 0)} à ${nb(c.proteines[1], 0)} g`, c.deficit > 0 ? 'De quoi garder et construire du muscle pendant que tu perds du gras.' : 'De quoi garder et construire du muscle.'),
      etape('Lipides', `30 % de ${nb(c.cible, 0)} ÷ 9`, nb(c.lipides, 0) + ' g', '1 g de lipides apporte 9 kcal. Trop peu, ce n\'est pas bon pour la santé.'),
      etape('Glucides', null, nb(c.glucides, 0) + ' g', 'Ce qui reste. C\'est l\'énergie de tes séances.')),
    h('p', { class: 'aide' }, 'Une formule donne une moyenne : pour une même personne, l\'écart peut dépasser 200 kcal par jour. Ta balance a le dernier mot.'), h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('../reglages/profil.js')).ecran({ retour: ici }) }, 'Changer mon profil'), h('button', { type: 'button', class: 'bouton discret', onclick: pese }, 'Nouvelle pesée')), blocMesure(c, p, ici)));
}
function blocMesure(c, p, ici) {
  const auj = jourDe(), jours = joursDeRepas(ajouteJours(auj, -FENETRE), auj).map(({ jour, repas }) => ({ jour, kcal: somme(Object.values(repas).flat()).kcal })), m = mesure({ jours, pesees: session.docs.lis('pesees'), repos: c.repos, aujourdhui: auj, horsEau: eau(session.docs.lis('quotidien')) }), gonfle = eauEnCours(session.docs.lis('quotidien'), auj), mot = gonfle ? h('p', { class: 'encadre' }, `Tu as commencé la créatine le ${enClair(gonfle.de)}. Le muscle retient de l'eau au début : tes pesées ne comptent pas dans cette mesure avant le ${enClair(gonfle.a)}.`) : null;
  if (!m.pret) { const l = [[Math.min(1, m.repas / 14), 'Journées notées en entier', `${m.repas} sur 14`], [Math.min(1, m.pesees / 8), 'Pesées', `${m.pesees} sur 8`], [Math.min(1, m.duree / 21), 'Jours entre la première et la dernière pesée', `${m.duree} sur 21`]]; return section('Ta vraie dépense', h('div', { class: 'carte' }, h('p', {}, 'Avec tes repas et ta balance, l\'appli peut mesurer ce que toi tu dépenses, au lieu d\'une moyenne.'), h('ul', { class: 'verifs' }, ...l.map(([v, n, t]) => h('li', { class: v >= 1 ? 'fait' : '' }, h('span', {}, n), h('b', { class: 'nb' }, t)))), mot, h('p', { class: 'aide' }, 'Sur les 28 derniers jours. Une journée compte si tu as noté tous tes repas.'))); }
  const k = m.parSemaine, sens = Math.abs(k) < .05 ? 'ton poids est stable' : `tu ${k < 0 ? 'perds' : 'prends'} ${nb(Math.abs(k), 2)} kg par semaine`, ecart = m.depense - c.depense;
  return section('Ta vraie dépense', h('div', { class: 'carte' }, mot, h('p', { class: 'grand nb' }, `${nb(m.bas, 0)} à ${nb(m.haut, 0)} kcal`), h('p', { class: 'doux' }, 'par jour, mesurée sur toi'), h('p', {}, `Tu notes ${nb(m.mange, 0)} kcal par jour et ${sens}.`), h('p', {}, m.large ? 'La fourchette est large : continue à noter et à te peser, elle va se resserrer.' : m.bas <= c.depense && m.haut >= c.depense ? 'La formule est juste pour toi : rien à changer.' : ecart < 0 ? `C'est moins que la formule (${nb(c.depense, 0)}). Le plus souvent, il manque des choses dans le journal : huile, boissons, grignotage.` : `C'est plus que la formule (${nb(c.depense, 0)}). Tu bouges sans doute plus que ce que dit ton profil.`),
    !m.large && ecart > 0 && m.bas > c.depense && p.activite < 1.7 ? h('button', { type: 'button', class: 'bouton discret', onclick: async () => { const i = ACTIVITES.findIndex(a => a[0] === p.activite), n = ACTIVITES[i + 1]; if (await feuille({ titre: 'Changer tes journées ?', texte: `Ton profil passerait à « ${n[1]} », et ta cible monterait.`, boutons: [['Changer', true], ['Garder', null]] })) { await session.docs.change('profil', x => { x.activite = n[0]; }); ici(); annonce('Cible mise à jour.'); } } }, 'Mettre mon profil à jour') : null, h('p', { class: 'aide' }, `Calculée sur ${pluriel(m.repas, 'journée notée', 'journées notées')} et ${pluriel(m.pesees, 'pesée')}. C'est une estimation, et ta cible ne change jamais toute seule.`)));
}
