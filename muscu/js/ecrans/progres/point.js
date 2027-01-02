// « Le point de la semaine » : une chose à changer, avec le bouton qui y mène, puis ce qui va bien.
import { session } from '../../session.js';
import { point } from '../../calculs/conseils.js';
import { ajouteJours, lundiDe } from '../../calculs/semaine.js';
import { eau } from '../../calculs/quotidien.js';
import { h, icone, section } from '../dom.js';
import { ouvreOnglet } from '../onglets.js';
import { joursDeRepas } from '../contexte.js';
import { cible } from '../calories/commun.js';

export function lePoint(ctx) {
  const lis = n => session.docs.lis(n), auj = ctx.aujourdhui, depuis = lis('etat').creeLe, de = ajouteJours(auj, -28), quotidien = lis('quotidien');
  return point({ aujourdhui: auj, depuis, ctx, seances: ctx.seances, sorties: lis('sorties'), fragile: ctx.fragile, objectif: ctx.reglages.objectif, pesees: lis('pesees'), repas: joursDeRepas(de < depuis ? depuis : de, auj), cible: cible(), rythme: lis('profil')?.rythme ?? 0, horsEau: eau(quotidien), quotidien, refuses: lis('choixAliments').refuses });
}
// La carte de l'accueil ne se montre qu'une fois par semaine : vue ici ou refermée, elle attend le lundi suivant.
export const dejaVu = ctx => session.docs.lis('etat').pointVu === lundiDe(ctx.aujourdhui);
export const vu = ctx => dejaVu(ctx) ? null : session.docs.change('etat', e => { e.pointVu = lundiDe(ctx.aujourdhui); });

export const VERS = {
  journal: () => ouvreOnglet('calories'), muscu: () => ouvreOnglet('muscu', { partie: 'muscu' }),
  muscles: async (retour, c) => (await import('../muscu/accueil.js')).avecMuscles(c.muscles),
  resume: async retour => (await import('./resume.js')).ecran({ retour }), profil: async retour => (await import('../reglages/profil.js')).ecran({ retour }),
  depense: async retour => (await import('../calories/mon-calcul.js')).ecran({ retour }), menus: async retour => (await import('../calories/menus.js')).ecran({ retour }),
  pesee: async retour => (await import('./accueil.js')).demandeMesure('poids', retour),
};
export function blocPoint(ctx, ici) {
  const p = lePoint(ctx); if (!p) return null; const c = p.change; vu(ctx);
  return section('Le point de la semaine', h('div', { class: 'carte point' },
    c ? h('div', { class: 'point-change' }, h('p', { class: 'doux petit' }, 'La chose la plus utile à changer'), h('h3', {}, c.titre), h('p', {}, c.texte), h('button', { type: 'button', class: 'bouton discret', onclick: () => VERS[c.vers](ici, c) }, c.bouton, icone('suite'))) : h('p', { class: 'fort' }, 'Rien à changer cette semaine.'),
    p.bien.length ? h('ul', { class: 'point-bien' }, ...p.bien.map(t => h('li', {}, icone('ok'), h('span', {}, t)))) : null), h('p', { class: 'aide' }, 'Sur les 7 derniers jours, sans aujourd\'hui. Le poids se lit sur quatre semaines.'));
}
