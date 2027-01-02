// Fiche d'un exercice : le geste en 3D, la consigne, tes réglages, ton historique.
import { session } from '../../session.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { exo, refus, remplacants, niveauEpaule } from '../../calculs/tirage.js';
import { historiqueExo, meilleure } from '../../calculs/seances.js';
import { h, icone, montre, page, bouton, section, annonce, bascule } from '../dom.js';
import { contexte, infosExo, nomExo, exoRegle, corpsPour } from '../contexte.js';
import { exercice3D, vignette } from '../../trois/vue.js';
import { propose } from '../reglages/exercices.js';
import { terme } from '../glossaire.js';
import { maxEstime, chargePour } from '../../calculs/force.js';
import { ajouteJours } from '../../calculs/semaine.js';
import { disquesDe } from './reglette.js';
import { regleMachine } from './machine.js';
import { ilYA, series, serie, kilos, nb } from '../formats.js';

const RISQUE = 'Le bras y est levé, écarté ou tiré vers l\'arrière avec du poids : c\'est la position où une épaule fragile risque le plus de sortir. Tu peux le faire quand tu veux, avec la charge que tu veux. Commence léger.';
export async function ecran(id, { retour, choisit = null }) {
  const ctx = contexte(), e = exoRegle(id, ctx), ici = () => { const y = scrollY; ecran(id, { retour, choisit }); scrollTo(0, y); };
  if (!e) { retour(); return annonce('Cet exercice a été supprimé.'); }
  const hist = historiqueExo(ctx.seances, id), record = meilleure(hist.flatMap(x => x.series)), { conseil } = infosExo(id, ctx), change = f => session.docs.change('choixExos', f), autorisee = ctx.autorises.has(id), absent = ctx.absents.has(id), charge = e.m === 'kg';
  const fav = ctx.favoris.has(id), m = ctx.machines[id];
  // Sur les deux derniers mois : une vieille performance ne dit plus rien de la force d'aujourd'hui.
  const corps = corpsPour(e), max = charge && e.p && (corps || !e.lest) ? maxEstime(hist.filter(x => x.jour >= ajouteJours(ctx.aujourdhui, -60)).flatMap(x => x.series), corps) : null;
  // L'exercice conseillé à la place doit être faisable : sinon on prend le plus proche.
  const alt = e.alt && !refus(e.alt, exo(e.alt, ctx), ctx, exo(e.alt, ctx).g[0]) ? e.alt : e.risque && ctx.fragile ? remplacants(id, [id], ctx)[0] : null, scene = exercice3D(id, e, { grand: true });
  const actions = choisit ? [bouton('Ajouter à ma séance', () => choisit(id))] : [];
  const reglage = async () => { if (await regleMachine(id, ctx)) { ici(); annonce('Réglages gardés. Ils s\'afficheront pendant la séance.'); } };
  const p = page({ titre: e.n, retour, actions, classe: 'fiche' }, scene || h('p', { class: 'encadre' }, 'Pas de dessin pour un exercice que tu as créé.'),
    h('div', { class: 'groupe' }, ...e.g.map((x, i) => h('span', { class: 'etiquette-muscle' + (i ? ' second' : '') }, MUSCLES[x]))),
    h('p', { class: 'consigne' }, e.t),
    e.m === 'iso' ? h('p', { class: 'aide' }, 'Exercice ', terme('isometrique'), ' : l\'appli te guide, 5 fois 10 secondes par bloc.') : null,
    e.risque && ctx.fragile ? h('div', { class: 'carte risque' }, h('p', { class: 'fort' }, icone('attention'), terme('risque', 'Charge beaucoup l\'épaule')), h('p', {}, RISQUE), alt ? h('button', { type: 'button', class: 'ligne alt', onclick: () => ecran(alt, { retour: () => ecran(id, { retour, choisit }), choisit }) }, vignette(alt), h('span', { class: 'corps' }, h('small', {}, 'Plus doux pour l\'épaule'), nomExo(alt, ctx)), icone('suite')) : null, ctx.epaules === 'libre' ? null : bascule({ nom: 'Me le proposer', detail: 'L\'appli pourra le mettre dans tes séances', valeur: autorisee, change: v => propose(id, v) })) : ctx.fragile && niveauEpaule(e) === 'bras' ? h('p', { class: 'aide' }, 'Doux pour l\'épaule : sans charge, ou très léger.') : null,
    !['temps', 'iso'].includes(e.m) ? h('div', { class: 'chiffres' }, h('div', { class: 'chiffre' }, h('b', { class: 'nb' }, charge ? kilos(conseil.kg) : conseil.r !== null ? conseil.r + ' fois' : conseil.s + ' s'), h('span', {}, 'conseillé')), h('div', { class: 'chiffre' }, h('b', { class: 'nb' }, record ? serie(record, e) : '–'), h('span', {}, 'record'))) : null,
    !['temps', 'iso'].includes(e.m) ? h('p', { class: 'aide' }, conseil.raison, charge && e.barre ? ` ${disquesDe(conseil.kg, e)}.` : '') : null,
    max ? h('div', { class: 'carte force' }, h('p', {}, 'Ta ', terme('max'), ' : ', h('b', { class: 'nb' }, kilos(max.kg)), e.lest ? ' en plus de ton corps' : ''), h('p', { class: 'doux' }, `D'après ta série de ${serie(max.de, e)}. Ce que ça donne, avec un peu de marge :`), h('div', { class: 'chiffres serres' }, ...[12, 10, 8, 5].map(r => h('div', { class: 'chiffre' }, h('b', { class: 'nb' }, serie({ kg: chargePour(max.kg, 1, r, e.p, corps), r: null, s: null }, e)), h('span', {}, r + ' fois'))))) : null,
    h('div', { class: 'liste' }, h('button', { type: 'button', class: 'ligne', 'aria-pressed': String(fav), onclick: async () => { await change(c => { c.favoris = fav ? c.favoris.filter(x => x !== id) : [...c.favoris, id]; }); ici(); } }, h('span', { class: fav ? 'favori' : '' }, icone('etoile')), h('span', { class: 'corps' }, fav ? 'Dans tes favoris' : 'Ajouter aux favoris')),
      h('button', { type: 'button', class: 'ligne', onclick: reglage }, icone('reglages'), h('span', { class: 'corps' }, e.barre ? 'Ta barre' : e.lest ? 'Ton lest' : 'Ta machine', h('small', {}, m?.note || (charge ? e.barre ? `Barre de ${kilos(e.barre)}, départ ${kilos(e.k)}` : `Départ ${kilos(e.k)}, plaque de ${kilos(e.p)}` : 'Aucun réglage noté'))), icone('suite')),
      h('button', { type: 'button', class: 'ligne', role: 'switch', 'aria-checked': String(absent), onclick: async () => { await change(c => { c.absents = absent ? c.absents.filter(x => x !== id) : [...c.absents, id]; }); ici(); annonce(absent ? 'L\'appli peut de nouveau le proposer.' : 'L\'appli ne le proposera plus.'); } }, h('span', { class: 'corps' }, 'Ne plus me le proposer', h('small', {}, 'Machine absente de ta salle, ou exercice que tu n\'aimes pas')), h('span', { class: 'bascule', 'aria-hidden': 'true' })),
      e.perso ? h('button', { type: 'button', class: 'ligne', onclick: async () => (await import('./exo-perso.js')).ecran({ id, retour: () => session.docs.lis('exosPerso')[id] ? ici() : retour() }) }, icone('crayon'), h('span', { class: 'corps' }, 'Modifier ou supprimer'), icone('suite')) : null),
    hist.length ? section('Ton historique', hist.length > 1 && !['iso'].includes(e.m) ? (await import('../progres/courbes.js')).courbesExo(hist, e, corps) : null, h('ul', { class: 'liste' }, ...hist.slice(-8).reverse().map(x => h('li', { class: 'ligne' }, h('span', { class: 'corps' }, h('span', { class: 'nb' }, series(x.series, e)), h('small', {}, [ilYA(x.jour), { facile: 'facile', bien: 'bien', dur: 'dur' }[x.avis], x.sorti ? 'épaule sortie' : ''].filter(Boolean).join(' · '))))))) : h('p', { class: 'aide' }, 'Jamais fait. Ton historique et ton record apparaîtront ici.'));
  montre(p);
}
