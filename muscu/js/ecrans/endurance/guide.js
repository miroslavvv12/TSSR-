// Le guide du coureur, et celui du cycliste : court, à lire une fois. Sources : js/donnees/SOURCES.md, « Course et vélo ».
import { GUIDES } from '../../donnees/endurance.js';
import { h, icone, montre, page, section } from '../dom.js';
import { MOTS_COURSE, MOTS_VELO, terme } from '../glossaire.js';

export function ecran({ sport, retour }) {
  const velo = sport === 'velo';
  montre(page({ titre: velo ? 'Vélo de route' : 'Courir', retour }, h('p', { class: 'chapeau' }, 'L\'essentiel en quelques minutes.'),
    ...GUIDES[sport].map(([t, l], i) => h('details', { class: 'repli guide', open: i === 0 }, h('summary', {}, h('h2', {}, t), icone('bas')), h('ul', { class: 'puces' }, ...l.map(x => h('li', {}, x))))),
    section('Les mots à connaître', h('p', { class: 'doux' }, 'Touche un mot pour voir ce qu\'il veut dire.'), h('div', { class: 'groupe mots' }, ...(velo ? MOTS_VELO : MOTS_COURSE).map(m => terme(m)))),
    h('p', { class: 'aide' }, 'L\'appli ne remplace ni un entraîneur ni un médecin.')));
}
