// L'onglet Sport : muscu, course ou vélo. La dernière partie ouverte revient la fois suivante.
import { session } from '../session.js';
import { h, icone } from './dom.js';

const PARTIES = [['muscu', 'Muscu', 'muscu'], ['course', 'Course', 'course'], ['velo', 'Vélo', 'velo']];
export const partie = () => session.docs.lis('endurance').partie;
export async function ecran({ partie: p = partie() } = {}) {
  if (p !== partie()) await session.docs.change('endurance', e => { e.partie = p; });
  return p === 'muscu' ? (await import('./muscu/accueil.js')).ecran() : (await import('./endurance/accueil.js')).ecran(p);
}
export const choixPartie = ici => h('div', { class: 'segments parties', role: 'group', 'aria-label': 'Quel sport' }, ...PARTIES.map(([v, t, ic]) => h('button', { type: 'button', 'aria-pressed': String(v === ici), onclick: () => ecran({ partie: v }) }, icone(ic), t)));
