// Partie Muscu de l'onglet Sport : le conseil du moment, le corps à toucher, la durée, le lieu.
import { session } from '../../session.js';
import { MUSCLES, MODELES } from '../../donnees/donnees.js';
import { contexte } from '../contexte.js';
import { etatMuscles, chargeRecente } from '../../calculs/seances.js';
import { noms } from '../../calculs/semaine.js';
import { nombreSaisi } from '../../calculs/dates.js';
import { h, icone, bouton, feuille, champ, annonce, section, liste, ligne, montre } from '../dom.js';
import { pageOnglet } from '../onglets.js';
import { vignette } from '../../trois/vue.js';
import { vive } from '../../seance-vive.js';
import { minutes, quand, heureTexte, pluriel } from '../formats.js';
import { conseilDuMoment, titreDe, prepare, secondesDuPlan, soliditePossible, prochaines } from './conseil.js';
import { choixMuscles } from './corps.js';
import { planDe, lance as lanceModele } from './modeles.js';
import { lePoint, dejaVu, vu } from '../progres/point.js';
import { NOUVEAUTES, ecranNouveautes, nouveautesVues } from '../reglages/entrainement.js';
import { choixPartie } from '../sport.js';
import { conseilPour, titreDe as titreSport, resume } from '../endurance/commun.js';
import { grosseSortie, nomDe, sortiesDe } from '../../calculs/endurance.js';

// Ce qui est choisi reste là quand on va voir un autre onglet.
const choix = { muscles: new Set(), minutes: undefined, lieu: null };
const DUREES = [[null, 'Libre'], [15, '15 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1 h 30']];

export async function ecran() {
  const ctx = contexte(), r = ctx.reglages, conseil = conseilDuMoment(ctx), etats = etatMuscles(ctx.seances, ctx), plusTard = session.docs.lis('etat').plusTard === ctx.aujourdhui;
  choix.lieu ||= r.lieu; if (choix.minutes === undefined) choix.minutes = null;
  const va = (m, f, ...a) => async () => (await import(m))[f](...a), ici = () => ecran();
  const ouvreApercu = async o => (await import('./apercu.js')).ecran({ retour: ici, ...o });

  /* ---- Conseillé maintenant ---- */
  const carteConseil = () => {
    if (!conseil) return null; if (conseil.sport) return carteSport(conseil, ctx, ici);
    const m = conseil.modele, lieu = m?.lieu || choix.lieu, creneau = conseil.prevue ? conseil.id : null, cm = m && { ...ctx, lieu };
    const p = m ? { plan: planDe(m, cm), ctx: cm } : prepare({ muscles: conseil.muscles, minutes: conseil.duree, lieu, solidite: conseil.solidite }, ctx), lance = () => m ? lanceModele(m, ici, { direct: true, creneau }) : ouvreApercu({ muscles: conseil.muscles, minutes: conseil.duree, lieu: choix.lieu, solidite: conseil.solidite, creneau });
    const titre = conseil.pourAujourdhui ? 'Conseillé maintenant' : 'Prochaine séance : ' + quand(conseil.jour, ctx.aujourdhui).toLowerCase();
    if (plusTard && conseil.pourAujourdhui) return h('button', { type: 'button', class: 'conseil-replie', onclick: lance }, h('span', {}, h('small', {}, 'Conseillé aujourd\'hui'), titreDe(conseil)), icone('suite'));
    return h('section', { class: 'conseil', 'aria-label': titre },
      h('p', { class: 'conseil-haut' }, titre), h('h2', {}, titreDe(conseil)), h('p', { class: 'conseil-infos' }, `${minutes(secondesDuPlan(p.plan, p.ctx) / 60)} · ${pluriel(p.plan.length, 'exercice')} · ${lieu === 'salle' ? 'Salle' : 'Maison'}${conseil.heure ? ' · ' + heureTexte(conseil.heure) : ''}`),
      h('div', { class: 'conseil-vues', 'aria-hidden': 'true' }, ...p.plan.slice(0, 4).map(x => vignette(x.id)), p.plan.length > 4 && h('span', { class: 'reste' }, '+' + (p.plan.length - 4))),
      h('p', { class: 'conseil-raison' }, conseil.raison),
      h('button', { type: 'button', class: 'bouton principal', onclick: lance }, icone('lecture'), 'Lancer'),
      h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton sur-fonce', onclick: () => { choix.muscles = new Set(conseil.muscles); choix.minutes = DUREES.some(d => d[0] === conseil.duree) ? conseil.duree : null; ecran().then(() => document.querySelector('.choix-muscles').scrollIntoView({ behavior: 'smooth', block: 'start' })); } }, 'Changer'), conseil.pourAujourdhui && h('button', { type: 'button', class: 'bouton sur-fonce', onclick: async () => { await session.docs.change('etat', e => { e.plusTard = ctx.aujourdhui; }); ecran(); } }, 'Plus tard')));
  };

  /* ---- Mon choix ---- */
  const pied = h('div', { class: 'barre-seance', hidden: true }), corps = choixMuscles({ etats, choisis: choix.muscles, change: majPied });
  function majPied() {
    const l = Object.keys(MUSCLES).filter(m => choix.muscles.has(m)); pied.hidden = !l.length; document.querySelector('.page')?.classList.toggle('avec-pret', !!l.length); if (!l.length) return;
    const solidite = soliditePossible(l, ctx), p = prepare({ muscles: l, minutes: choix.minutes, lieu: choix.lieu, solidite }, ctx), recent = chargeRecente(ctx.seances, l, ctx), vide = !p.plan.length;
    const sortie = !recent.length && l.some(m => ['cuisses', 'ischios', 'fessiers', 'mollets'].includes(m)) && grosseSortie(ctx.seances, Date.now());
    pied.replaceChildren(recent.length ? h('p', { class: 'pret-note' }, `${noms(recent)} : ${recent.length > 1 || MUSCLES[recent[0]].endsWith('s') && recent[0] !== 'dos' ? 'travaillés' : 'travaillé'} avec des charges il y a moins de 48 h.`) : sortie ? h('p', { class: 'pret-note' }, `${sortie.nom || nomDe(sortie.sport, 'facile')}, ${quand(sortie.jour, ctx.aujourdhui).toLowerCase()} : tes jambes sont peut-être encore fatiguées.`) : '',
      h('button', { type: 'button', class: 'bouton principal', disabled: vide, onclick: () => ouvreApercu({ muscles: l, minutes: choix.minutes, lieu: choix.lieu, solidite }) }, h('span', { class: 'deux-lignes' }, h('b', {}, 'Voir ma séance'), h('small', {}, vide ? 'Aucun exercice possible ici' : `${noms(l)} · ${minutes(secondesDuPlan(p.plan, p.ctx) / 60)}`))));
  }
  const durees = h('div', { class: 'bande', role: 'radiogroup', 'aria-label': 'Combien de temps tu as' }), lieux = h('div', { class: 'segments', role: 'radiogroup', 'aria-label': 'Où' });
  const majDurees = () => { const autre = choix.minutes !== null && !DUREES.some(d => d[0] === choix.minutes); durees.replaceChildren(...[...DUREES, ['autre', autre ? minutes(choix.minutes) : 'Autre']].map(([v, t]) => h('button', { type: 'button', role: 'radio', class: 'puce', 'aria-checked': String(v === 'autre' ? autre : v === choix.minutes), onclick: async () => { if (v === 'autre') { const m = await demandeMinutes(); if (m === null) return; choix.minutes = m; } else choix.minutes = v; majDurees(); majPied(); } }, t))); };
  const majLieux = () => lieux.replaceChildren(...[['salle', 'Salle'], ['maison', 'Maison']].map(([v, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === choix.lieu), onclick: async () => { choix.lieu = v; await session.docs.change('reglages', x => { x.lieu = v; }); ecran(); } }, t)));
  majDurees(); majLieux();

  const modeles = [...MODELES.map(m => ({ ...m, fixe: true })), ...session.docs.lis('modeles')], aujourdhui = session.docs.lis('sorties').filter(s => s.jour === ctx.aujourdhui).length, suite = prochaines(ctx).filter(c => c.prevue);
  const p = pageOnglet('muscu', r.prenom ? 'Bonjour ' + r.prenom : 'Muscu', choixPartie('muscu'),
    vive.s && h('button', { type: 'button', class: 'bouton principal reprise', onclick: va('./seance.js', 'ecran') }, icone('lecture'), 'Reprendre la séance en cours'),
    carteNouveau(ctx, ici) || cartePoint(ctx, ici), carteConseil(), conseil?.pourAujourdhui && !conseil.sport ? sansSalle(ctx, ici) : null,
    h('div', { class: 'raccourcis-ecrans' }, tuile('calendrier', 'Ma semaine', suite.length ? pluriel(suite.length, 'séance prévue', 'séances prévues') : 'Choisir mes jours', va('./semaine.js', 'ecran', { retour: ici })), tuile('liste', 'Catalogue', '150 gestes en 3D', va('./catalogue.js', 'ecran', { retour: ici }))),
    section('Choisis tes muscles', corps.noeud),
    section('Combien de temps', durees), section('Où', lieux),
    section('Cardio rapide', h('div', { class: 'tuiles' }, ...[['marche', 'Marche'], ['velofixe', 'Vélo'], [null, 'Autre']].map(([id, t]) => h('button', { type: 'button', class: 'tuile-cardio', onclick: () => cardioRapide(id, ctx, ici) }, id ? vignette(id) : h('span', { class: 'vignette vide' }, icone('plus')), t)))),
    section('Séances toutes prêtes', liste(...modeles.map(m => ligne({ nom: m.nom || m.n, detail: detailModele(m, ctx), ouvre: async () => (await import('./modeles.js')).lance(m, ici) })))),
    ctx.fragile && section('Épaules', h('div', { class: 'carte' }, h('p', {}, aujourdhui ? h('b', {}, pluriel(aujourdhui, 'sortie') + ' aujourd\'hui') : 'Aucune sortie aujourd\'hui'), h('button', { type: 'button', class: 'bouton danger-discret', onclick: async () => { const E = await import('../epaule.js'), x = await E.sortieEpaule(); if (x === 'non') E.ecranUrgence({ retour: ici }); else ecran(); } }, icone('epaule'), 'Mon épaule est sortie'))));
  p.insertBefore(pied, p.querySelector('.onglets')); montre(p); majPied();
  if (session.docs.lis('etat')) rappels(ctx);
}
// Depuis un conseil : les muscles sont déjà choisis, il reste à toucher « Voir ma séance ».
export async function avecMuscles(l) { choix.muscles = new Set(l); await ecran(); document.querySelector('.choix-muscles')?.scrollIntoView({ block: 'start' }); }
// Une seule carte à la fois : ce qui est nouveau après une mise à jour, le guide pendant les premières séances d'un débutant, ou le point de la semaine.
const carte = (ici, ic, t, d, nom, ouvre, ferme, non = 'Non merci', genre = 'principal') => h('section', { class: 'carte nouveau' }, h('h2', {}, icone(ic), t), h('p', { class: 'doux' }, d), h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton ' + genre, onclick: ouvre }, nom), h('button', { type: 'button', class: 'bouton discret', onclick: async () => { await ferme(); ici(); } }, non)));
function cartePoint(ctx, ici) {
  if (vive.s || dejaVu(ctx)) return null; const p = lePoint(ctx); if (!p) return null;
  return carte(ici, 'progres', 'Le point de la semaine', p.change ? p.change.titre + '.' : 'Rien à changer cette semaine.', 'Voir', async () => (await import('../progres/accueil.js')).ecran({ vue: 'bilan' }), () => vu(ctx), 'Pas maintenant', 'discret');
}
function carteNouveau(ctx, ici) {
  const e = session.docs.lis('etat'); if (vive.s) return null;
  if (e.nouveautes !== NOUVEAUTES && !e.nouveautes?.startsWith(NOUVEAUTES)) return carte(ici, 'etoile', 'Nouveau dans l\'appli', 'Deux nouvelles parties : course à pied et vélo de route, avec des séances guidées.', 'Voir', () => ecranNouveautes({ retour: ici }), nouveautesVues);
  if (ctx.niveau === 0 && ctx.seances.length < 3 && !e.nouveautes.endsWith(' guide')) return carte(ici, 'livre', 'Première fois ?', 'Trouver sa charge, bien bouger, les règles de la salle : trois minutes de lecture.', 'Lire le guide', async () => (await import('./guide.js')).ecran({ retour: ici }), () => session.docs.change('etat', x => { x.nouveautes = NOUVEAUTES + ' guide'; }));
  return null;
}
const tuile = (ic, t, d, f) => h('button', { type: 'button', class: 'tuile', onclick: f }, icone(ic), h('b', {}, t), h('small', {}, d));
// Le jour est prévu pour courir ou rouler.
function carteSport(c, ctx, ici) {
  const s = c.sport, x = conseilPour(s, ctx), titre = c.pourAujourdhui ? 'Prévu aujourd\'hui' : 'Prochaine séance : ' + quand(c.jour, ctx.aujourdhui).toLowerCase(), voir = async () => x ? (await import('../endurance/avant.js')).ecran({ sport: s, r: x.r, retour: ici, creneau: c.id }) : (await import('../sport.js')).ecran({ partie: s });
  return h('section', { class: 'conseil', 'aria-label': titre }, h('p', { class: 'conseil-haut' }, titre), h('h2', {}, icone(s), ' ', s === 'velo' ? 'Vélo' : 'Course'), x ? h('p', { class: 'conseil-infos' }, [`${titreSport(s, x.r)}, ${resume(s, x.r)}`, heureTexte(c.heure)].filter(Boolean).join(' · ')) : null, x ? h('p', { class: 'conseil-raison' }, x.raison) : null, h('button', { type: 'button', class: 'bouton principal', onclick: voir }, 'Voir la séance', icone('suite')));
}
// Pas le temps d'aller à la salle : courir ou rouler part de la porte.
function sansSalle(ctx, ici) {
  if (['course', 'velo'].some(s => sortiesDe(ctx.seances, s).at(-1)?.jour === ctx.aujourdhui)) return null;
  const b = (s, t) => { const c = conseilPour(s, ctx); return h('button', { type: 'button', class: 'tuile', onclick: async () => c ? (await import('../endurance/avant.js')).ecran({ sport: s, r: c.r, retour: ici }) : (await import('../sport.js')).ecran({ partie: s }) }, icone(s), h('b', {}, t), h('small', {}, c ? resume(s, c.r).split(',')[0] : 'Choisir mon niveau')); };
  return section('Pas le temps d\'aller à la salle ?', h('div', { class: 'raccourcis-ecrans' }, b('course', 'Courir'), b('velo', 'Rouler')));
}
const detailModele = (m, ctx) => { const l = m.liste.map(x => x.split(':')[0]); return `${pluriel(l.length, 'exercice')} · ${m.lieu === 'maison' ? 'Maison' : 'Salle'}`; };

export async function demandeMinutes(titre = 'Combien de minutes ?', defaut = '') {
  const c = champ({ nom: 'Minutes', mode: 'numeric', valeur: defaut, max: 3, unite: 'min' });
  for (;;) { const r = await feuille({ titre, texte: [c.noeud], boutons: [['Valider', true], ['Annuler', null]] }); if (!r) return null; const v = nombreSaisi(c.valeur); if (v !== null && Number.isInteger(v) && v >= 5 && v <= 300) return v; c.dit('Entre 5 et 300 minutes.'); }
}

/* ---- Cardio sans préparation : chrono, ou minutes déjà faites ---- */
async function cardioRapide(id, ctx, retour) {
  if (!id) { const { CATALOGUE } = await import('../../donnees/corrections.js'), l = Object.entries(CATALOGUE).filter(([, e]) => e.m === 'temps' && e.g[0] === 'cardio'); id = await feuille({ titre: 'Quel cardio ?', texte: [h('div', { class: 'liste' }, ...l.map(([i, e]) => h('button', { type: 'button', class: 'ligne', onclick: e2 => e2.target.closest('dialog').ferme(i) }, vignette(i), h('span', { class: 'corps' }, e.n))))], boutons: [['Annuler', null]] }); if (!id) return; }
  const e = ctx.perso[id] || (await import('../../donnees/corrections.js')).CATALOGUE[id], r = await feuille({ titre: e.n, boutons: [['Lancer le chrono', 'chrono'], ['C\'est déjà fait', 'fait'], ['Annuler', null]] }); if (!r) return;
  if (r === 'chrono') return (await import('./seance.js')).demarre({ plan: [{ id, muscle: 'cardio', bloc: 'exo', series: 1, minutes: 30 }], muscles: ['cardio'], lieu: ctx.lieu, duree: null, nom: null, ctx });
  const m = await demandeMinutes('Combien de minutes as-tu fait ?', '30'); if (m === null) return;
  const { rangeSeance } = await import('../contexte.js'), { identifiant } = await import('../../stockage/schema.js'), fin = Date.now();
  await rangeSeance({ id: identifiant('s'), debut: fin - m * 60000, fin, pause: 0, lieu: ctx.lieu, niveau: ctx.niveau, duree: null, muscles: ['cardio'], nom: null, exos: [{ id, bloc: 'exo', temps: m * 60000, avis: null, sorti: false, cible: null, series: [{ kg: null, r: null, s: m * 60, fin }] }] });
  retour(); annonce(`${e.n} : ${minutes(m)} enregistrées.`);
}

/* ---- Rappels, un seul à la fois, et jamais pendant qu'on choisit ---- */
let rappelFait = null;
async function rappels(ctx) {
  if (rappelFait === ctx.aujourdhui || vive.s) return; rappelFait = ctx.aujourdhui; const R = await import('../rappels.js'); await R.verifie(ctx, () => ecran());
}

