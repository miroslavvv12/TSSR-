// « Semaine par semaine » : cette semaine à côté de la précédente. Une ligne sans donnée n'apparaît pas.
import { session } from '../../session.js';
import { bilanSemaine } from '../../calculs/bilan-semaine.js';
import { ajouteJours, lundiDe } from '../../calculs/semaine.js';
import { h, section } from '../dom.js';
import { joursDeRepas } from '../contexte.js';
import { minutes, nb } from '../formats.js';

const LIGNES = [['Séances', b => b.seances, x => nb(x, 0)], ['Séries', b => b.series, x => nb(x, 0)], ['Temps', b => b.minutes, x => minutes(x)], ['Sorties d\'épaule par jour', b => b.sorties, x => nb(x, 1)],
  ['Calories par jour', b => b.kcal, x => nb(x, 0)], ['Protéines par jour', b => b.proteines, x => nb(x, 0) + ' g'], ['Poids moyen', b => b.poids, x => nb(x, 1) + ' kg']];
export function blocSemaine(ctx) {
  const auj = ctx.aujourdhui, l = lundiDe(auj), avant = ajouteJours(l, -7), lis = n => session.docs.lis(n);
  const d = { seances: ctx.seances, sorties: lis('sorties'), pesees: lis('pesees'), repas: joursDeRepas(avant, auj), depuis: lis('etat').creeLe }, a = bilanSemaine(d, avant, auj, ctx), b = bilanSemaine(d, l, auj, ctx);
  const dit = (v, f) => v === null || v === undefined ? h('span', { class: 'doux' }, '–') : f(v), lignes = LIGNES.filter(([, f]) => [a, b].some(x => x && f(x)));
  if (!lignes.length) return null;
  return section('Semaine par semaine', h('div', { class: 'carte' }, h('table', { class: 'semaines' },
    h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, 'Cette semaine'), h('th', { scope: 'col' }, 'La précédente'))),
    h('tbody', {}, ...lignes.map(([nom, f, t]) => h('tr', {}, h('th', { scope: 'row' }, nom), h('td', { class: 'nb fort' }, dit(b && f(b), t)), h('td', { class: 'nb' }, dit(a && f(a), t)))))),
  (a?.joursNotes || b?.joursNotes) ? h('p', { class: 'aide' }, 'Calories et protéines : moyenne des jours notés, sans aujourd\'hui.') : null));
}
