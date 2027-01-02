// Les quatre onglets. « Sport » réunit muscu, course et vélo. Chaque écran d'onglet garde la barre ; les écrans ouverts depuis un onglet ont un retour.
import { h, montre, page, icone } from './dom.js';

const ONGLETS = [['muscu', 'Sport', () => import('./sport.js')], ['calories', 'Calories', () => import('./calories/journal.js')], ['progres', 'Progrès', () => import('./progres/accueil.js')], ['reglages', 'Réglages', () => import('./reglages/accueil.js')]];

export function pageOnglet(cle, titre, ...contenu) {
  const p = page({ titre, classe: 'avec-onglets' }, ...contenu);
  p.append(h('nav', { class: 'onglets', 'aria-label': 'Onglets' }, ...ONGLETS.map(([c, n]) => h('button', { type: 'button', 'aria-current': c === cle ? 'page' : null, onclick: () => ouvreOnglet(c) }, icone(c), n))));
  return p;
}
export async function ouvreOnglet(cle, ...suite) { const m = await ONGLETS.find(o => o[0] === cle)[2](); m.ecran(...suite); }
export const ecranOnglets = () => ouvreOnglet('muscu');
export { montre };
