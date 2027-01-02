// Le corps à toucher, avec ses boutons nommés. Rouge vif : choisi. Rouge pâle : encore en récupération.
import { MUSCLES, RACCOURCIS } from '../../donnees/donnees.js';
import { corps3D, GROUPE } from '../../trois/vue.js';
import { h, icone, annonce } from '../dom.js';

const ETATS = { pret: 'prêt', recup: 'en récupération', ancien: 'pas travaillé depuis plus de 7 jours' }, DOS = ['dos', 'triceps', 'fessiers', 'ischios', 'mollets'];
export const pastille = e => h('i', { class: 'pastille ' + e, 'aria-hidden': 'true' });
export function choixMuscles({ etats, choisis, change, cardio = true }) {
  const couleurs = () => { const r = {}; for (const m in GROUPE) if (choisis.has(m)) r[GROUPE[m]] = ['muscle']; else if (etats[m]?.etat === 'recup') r[GROUPE[m]] = ['muscle-faible']; return r; };
  const bascule = m => { choisis.has(m) ? choisis.delete(m) : choisis.add(m); maj(); change(); };
  const corps = corps3D({ couleurs, deux: true, nom: 'Corps de face et de dos. Les boutons en dessous portent le nom de chaque muscle.', touche: m => { bascule(m); annonce(MUSCLES[m] + (choisis.has(m) ? ' : choisi' : ' : retiré')); } });
  const boutons = Object.keys(MUSCLES).filter(m => cardio || m !== 'cardio').map(m => h('button', { type: 'button', class: 'muscle', 'aria-pressed': 'false', 'aria-label': `${MUSCLES[m]}${m === 'cardio' ? '' : ', ' + ETATS[etats[m].etat]}`, onclick: () => bascule(m) }, m === 'cardio' ? icone('calories') : pastille(etats[m].etat), MUSCLES[m])), noms = Object.keys(MUSCLES).filter(m => cardio || m !== 'cardio');
  const rapides = RACCOURCIS.map(([n, l]) => h('button', { type: 'button', class: 'puce', 'aria-pressed': 'false', onclick: () => { const tous = l.every(m => choisis.has(m)); choisis.clear(); if (!tous) l.forEach(m => choisis.add(m)); maj(); change(); } }, n));
  function maj() { boutons.forEach((b, i) => b.setAttribute('aria-pressed', String(choisis.has(noms[i])))); rapides.forEach((b, i) => b.setAttribute('aria-pressed', String(RACCOURCIS[i][1].length === choisis.size && RACCOURCIS[i][1].every(m => choisis.has(m))))); corps.refait(); }
  const noeud = h('div', { class: 'choix-muscles' }, h('div', { class: 'scene-corps' }, corps, h('div', { class: 'faces', 'aria-hidden': 'true' }, h('span', {}, 'Face'), h('span', {}, 'Dos'))), h('div', { class: 'groupe raccourcis' }, ...rapides), h('div', { class: 'muscles' }, ...boutons),
    h('p', { class: 'legende' }, h('span', {}, pastille('pret'), 'Prêt'), h('span', {}, pastille('recup'), 'En récupération'), h('span', {}, pastille('ancien'), 'Plus de 7 jours')));
  maj(); return { noeud, maj };
}
export { DOS };
