// La séance en cours : un exercice à la fois. L'état vit dans vive.s ; cet écran ne fait que le montrer et le modifier.

import { identifiant } from '../../stockage/schema.js';
import { MUSCLES } from '../../donnees/donnees.js';
import * as S from '../../calculs/seance-en-cours.js';
import { jourDe } from '../../calculs/dates.js';

import { niveauEpaule } from '../../calculs/tirage.js';
import { vive, garde, oublie, exoVif, limitee } from '../../seance-vive.js';
import { debloque, joue, ecranAllume } from '../../sons.js';
import { exercice3D, vignette } from '../../trois/vue.js';
import { h, icone, montre, feuille, annonce } from '../dom.js';

import { chrono, rebours, serie, series, kilos, minutes, heure, ilYA, nb } from '../formats.js';
import { infosExo } from '../contexte.js';
import { commentFaire, machinePrise } from './seance-aides.js';
import { reglette, disquesDe } from './reglette.js';

const t = () => Date.now(), son = nom => joue(nom, vive.reglages.son !== false);
let horloge = null, scene = { id: null, noeud: null }, vu = {}, dernier = '', differe = null;

export async function demarre({ plan, muscles, lieu, duree, nom = null, creneau = null, ctx, chauffe = ctx.reglages.echauffement }) {
  debloque();
  if (vive.s) { const r = await feuille({ titre: 'Une séance est déjà en cours', boutons: [['La reprendre', 'reprend'], ['La terminer maintenant', 'fin'], ['Annuler', null]] }); if (r === 'reprend') return ecran(); if (r === 'fin') return vive.s.endurance ? (await import('../endurance/direct.js')).finit() : finit(vive.s.action, true); return; }
  const perso = Object.fromEntries(Object.entries(ctx.perso).filter(([id]) => plan.some(p => p.id === id)));
  Object.assign(vive, { perso, machines: Object.fromEntries(Object.entries(ctx.machines || {}).filter(([id]) => plan.some(p => p.id === id))), reglages: { son: ctx.reglages.son, theme: ctx.reglages.theme, epaule: ctx.fragile }, sorties: [] });
  const { chauffePour } = await import('./conseil.js'), doux = chauffe ? chauffePour(plan, { ...ctx, lieu }) : null;
  vive.s = { ...S.cree({ id: identifiant('s'), chauffe: doux?.id ? { id: doux.id } : null, leger: !!doux, plan, muscles, lieu, niveau: ctx.niveau, duree, nom, infos: id => infosExo(id, ctx) }, ctx, t()), creneau };
  await garde(); ecran();
}

// Après un geste : on enregistre, puis on redessine.
const agit = (f, { dessine = true } = {}) => { f(vive.s); garde().catch(e => { console.error(e); annonce('Cette série n\'est pas encore enregistrée. Vérifie la place libre dans l\'iPhone, et garde l\'appli ouverte.'); }); if (dessine) affiche(); };
const plusTard = () => { clearTimeout(differe); differe = setTimeout(() => garde().catch(console.error), 500); };
const estHaut = id => { const e = exoVif(id); return niveauEpaule(e) !== 'aucun'; };
const quitte = () => { clearInterval(horloge); horloge = null; scene = { id: null, noeud: null }; ecranAllume(false); };
// Sans le code, seule la séance est ouverte : le reste le demande.
async function avecCode(f) { if (!limitee()) return f(); quitte(); (await import('../../appli.js')).demandeCode(); }

export async function ecran() {
  if (!vive.s) return (await import('../onglets.js')).ouvreOnglet('muscu');
  if (vive.s.endurance) return (await import('../endurance/direct.js')).ecran();
  if (vive.s.terminee) return avecCode(() => bilan());
  ecranAllume(true); document.addEventListener('pointerdown', debloque, { once: true });
  clearInterval(horloge); horloge = setInterval(bat, 200); dernier = ''; affiche();
  if (S.oubliee(vive.s, t())) {
    const a = vive.s.action, r = await feuille({ titre: 'Séance restée ouverte', texte: `Ta dernière action date de ${heure(a)}${jourDe(new Date(a)) === jourDe() ? '' : ', ' + ilYA(jourDe(new Date(a)))}.`, boutons: [[`Terminer à ${heure(a)}`, 'fin'], ['Continuer la séance', 'suite']] });
    if (r === 'fin') return finit(a, true); if (vive.s) agit(s => S.pause(s, Math.min(s.action, t())) && S.reprend(s, t()));
  }
}

/* ---- L'écran ---- */
function affiche() {
  const s = vive.s; if (!s) return; const c = s.chauffe, x = S.courant(s), e = exoVif(x.id), fait = S.complet(x, e), y = scrollY, montree = c ? c.id : x.id;
  if (scene.id !== montree) { scene = { id: montree, noeud: exercice3D(montree, c ? exoVif(c.id) : e, { arret: 30000 }) || h('div', { class: 'scene vide' }, icone('muscu')) }; }
  vu = {}; const derniere = x.derniere && series(x.derniere.series, e), sousNom = s.exos.length > 1 ? `Exercice ${s.index + 1} sur ${s.exos.length}` : MUSCLES[x.muscle];
  const p = h('main', { class: 'page seance' + (x.series.length && !c ? ' s-apres' + (s.repos ? ' s-souffle' : '') : '') },
    h('header', { class: 's-tete' }, h('button', { type: 'button', class: 'rond', 'aria-label': 'Revenir à l\'accueil, la séance continue', onclick: () => avecCode(async () => { quitte(); (await import('../onglets.js')).ouvreOnglet('muscu'); }) }, icone('retour')),
      h('div', { class: 's-temps' }, vu.total = h('b', { class: 'nb' }), vu.reste = h('small', {})),
      h('button', { type: 'button', class: 'rond', 'aria-label': s.pauseDepuis ? 'Reprendre' : 'Mettre en pause', onclick: () => agit(z => z.pauseDepuis ? S.reprend(z, t()) : S.pause(z, t())) }, icone(s.pauseDepuis ? 'lecture' : 'pause')),
      h('button', { type: 'button', class: 'rond', 'aria-label': 'Tous les exercices, terminer', onclick: menu }, icone('liste'))),
    h('div', { class: 's-avance', 'aria-hidden': 'true' }, ...s.exos.map((z, i) => h('i', { class: i === s.index && !c ? 'la' : z.passe ? 'passe' : S.complet(z, exoVif(z.id)) ? 'fait' : '' }))),
    scene.noeud,
    c ? h('div', { class: 's-exo' }, h('p', { class: 's-sous' }, 'Avant de commencer'), h('h1', { tabindex: '-1' }, 'Échauffement'), h('p', { class: 's-but' }, '5 minutes tranquilles'), h('p', { class: 'doux petit' }, 'Vélo, marche : ce que tu veux. Tu dois pouvoir parler.'))
    : h('div', { class: 's-exo' }, h('p', { class: 's-sous' }, h('span', {}, sousNom), vu.exo = h('span', { class: 'nb' })), h('h1', { tabindex: '-1' }, e.n),
      h('p', { class: 's-but' }, but(x, e)), duo(s, x), e.note && h('p', { class: 's-note' }, icone('reglages'), e.note),
      derniere ? h('p', { class: 'doux petit' }, `${maj1(ilYA(x.derniere.jour))} : ${derniere}`) : null,
      x.conseil.court ? h('p', { class: 's-court' }, 'Mouvement plus court que d\'habitude.') : null),
    c || s.effort || s.pauseDepuis ? null : h('div', { class: 's-outils' }, h('button', { type: 'button', onclick: comment }, icone('info'), 'Comment faire'), !x.series.length && !x.passe ? h('button', { type: 'button', onclick: () => prise() }, icone('melange'), e.salle ? 'Machine prise' : 'Changer') : null),
    !c && x.series.length && e.m !== 'iso' ? h('div', { class: 's-series' }, ...x.series.map((z, i) => h('button', { type: 'button', class: 'nb', 'aria-label': `Série ${i + 1} : ${serie(z, e)}. Corriger`, onclick: () => corrige(i) }, serie(z, e)))) : null,
    h('footer', { class: 's-bas' }, ...(c && !s.pauseDepuis ? chauffe(s) : panneau(s, x, e, fait)), vive.reglages.epaule !== false ? h('button', { type: 'button', class: 's-epaule', onclick: epaule }, icone('epaule'), 'Mon épaule est sortie') : null));
  document.getElementById('appli').replaceChildren(p); scrollTo(0, y); bat();
}
// Deux exercices enchaînés : on dit lequel vient avec.
const duo = (s, x) => { const y = x.duo && s.exos.find(z => z.id === x.duo && !z.passe); return y ? h('p', { class: 's-note' }, icone('lien'), h('span', {}, 'Alterne avec : ' + exoVif(y.id).n)) : null; };
const maj1 = m => m.charAt(0).toUpperCase() + m.slice(1);
function but(x, e) {
  if (e.m === 'temps') return 'Objectif : ' + minutes(x.cible.s / 60);
  if (e.m === 'iso') return `${e.blocs.length} blocs, 5 fois 10 secondes`;
  return `${x.cible.series} ${x.cible.series > 1 ? 'séries' : 'série'} de ${x.cible.r ?? x.cible.s + ' s'}${e.cote ? ' ' + e.cote : ''}${x.cible.kg !== null ? ' avec ' + kilos(x.cible.kg) : ''}`;
}
const gros = (nom, f, genre = 'principal', ic) => h('button', { type: 'button', class: 'bouton gros ' + genre, onclick: f }, ic && icone(ic), nom);

function panneau(s, x, e, fait) {
  if (s.pauseDepuis) return [h('p', { class: 's-geant' }, 'En pause'), gros('Reprendre', () => agit(z => S.reprend(z, t())), 'principal', 'lecture')];
  if (s.effort) return effort(s, x, e);
  if (x.passe) { const j = S.suivant(s); return [h('p', { class: 'centre fort' }, x.sorti ? 'Exercice mis de côté.' : 'Exercice passé.'), j >= 0 ? gros('Exercice suivant', () => agit(z => S.va(z, j, t()))) : gros('Terminer la séance', () => finit(t())), h('button', { type: 'button', class: 'lien', onclick: () => agit(z => S.refait(z, t())) }, x.sorti ? 'Reprendre cet exercice' : 'Le faire quand même')]; }
  if (fait && x.avis === null && e.m !== 'temps') return avis(s, x, e);
  if (fait) { const j = S.suivant(s); return [s.repos && petitRepos(), j >= 0 ? gros('Exercice suivant', () => agit(z => S.va(z, j, t()))) : h('p', { class: 'centre fort' }, 'Tous les exercices sont faits.'), j < 0 ? gros('Terminer la séance', () => finit(t())) : null, h('button', { type: 'button', class: 'lien', onclick: encore }, e.m === 'temps' ? 'Continuer cet exercice' : 'Encore une série')]; }
  if (s.repos) return repos(s, x, e);
  const l = S.legere(s, x, e); if (l) return legere(x, l);
  return saisie(s, x, e);
}
const encore = () => agit(z => { const x = S.courant(z), e = exoVif(x.id); if (e.m === 'temps') { const d = x.series.pop(); z.effort = { genre: 'temps', debut: t() - (d?.s || 0) * 1000 }; } else if (e.m === 'iso') x.series = []; else x.cible.series = x.series.length + 1; x.avis = null; });

/* ---- Échauffement ---- */
function chauffe(s) {
  if (s.effort?.genre !== 'chauffe') return [h('p', { class: 'aide centre s-petit' }, 'Ensuite, l\'appli te propose une série légère à la première machine de chaque muscle.'), gros('Démarrer les 5 minutes', () => { debloque(); agit(z => { z.effort = { genre: 'chauffe', debut: t() }; z.action = t(); }); }, 'principal', 'lecture'), h('button', { type: 'button', class: 'lien', onclick: () => agit(z => S.finChauffe(z, t())) }, 'Passer l\'échauffement')];
  return [vu.effort = h('p', { class: 's-geant nb', role: 'timer' }), vu.trait = jauge(), gros('Je suis prêt, commencer', () => agit(z => S.finChauffe(z, t())), 'principal', 'ok')];
}
function legere(x, l) {
  const e = exoVif(x.id), suite = fini => () => agit(z => { const y = S.courant(z); y.leger = fini || (+y.leger || 0) + 1; z.action = t(); });
  return [h('p', { class: 's-bloc' }, l.sur > 1 ? `Série légère ${l.n} sur ${l.sur}` : 'D\'abord, une série légère', h('b', { class: 'nb s-legere' }, `${l.kg ? kilos(l.kg) : 'Sans lest'} × ${l.r}`), e.barre ? disquesDe(l.kg, e) : 'Lente et facile. Elle ne compte pas.'), gros('C\'est fait', () => { debloque(); suite(false)(); }, 'principal', 'ok'), h('button', { type: 'button', class: 'lien', onclick: suite(true) }, l.sur > 1 ? 'Passer les séries légères' : 'Passer cette série légère')];
}

/* ---- Saisie d'une série ---- */
// Ce qui est affiché avant de valider : la charge de la série d'avant, les répétitions de l'objectif.
const valeurs = x => x.val ||= { kg: x.series.at(-1)?.kg ?? x.cible.kg, r: x.cible.r, s: x.cible.s };
function saisie(s, x, e) {
  const v = valeurs(x), n = x.series.length + 1, numero = `série ${n} sur ${x.cible.series}`;
  if (e.m === 'temps') return [h('div', { class: 's-champs' }, reglette('Objectif', x.cible.s / 60, { pas: 1, min: 1, max: 300, unite: 'min', change: y => { x.cible.s = y * 60; } })), gros('Démarrer le chrono', () => { debloque(); agit(z => { z.effort = { genre: 'temps', debut: t() }; z.action = t(); z.repos = null; }); }, 'principal', 'lecture'), h('button', { type: 'button', class: 'lien', onclick: async () => { const { demandeMinutes } = await import('./accueil.js'), m = await demandeMinutes('Combien de minutes as-tu fait ?'); if (m) agit(z => S.valide(z, { s: m * 60 }, e, t())); } }, 'Saisir les minutes')];
  if (e.m === 'iso') return [h('p', { class: 's-bloc' }, `Bloc ${n} sur ${e.blocs.length}`, h('b', {}, e.blocs[x.series.length][0]), e.blocs[x.series.length][1]), gros('Démarrer le guide', () => { debloque(); agit(z => { z.effort = { genre: 'iso', debut: t() }; z.action = t(); }); }, 'principal', 'lecture'), h('p', { class: 'aide centre' }, 'Pousse à un tiers de ta force, sans douleur.')];
  const sec = e.u === 's' || e.secondes, cote = e.barre ? h('p', { class: 's-disques nb', role: 'status' }, disquesDe(v.kg, e)) : null, champs = h('div', { class: 's-champs' }, e.m === 'kg' ? reglette(e.lest ? 'Lest' : 'Charge', v.kg, { pas: e.p, min: 0, max: 600, unite: 'kg', change: y => { v.kg = y; cote?.replaceChildren(disquesDe(y, e)); plusTard(); } }) : null, cote,
    sec ? reglette('Durée', v.s, { pas: 5, min: 5, max: 600, unite: 's', change: y => { v.s = y; plusTard(); } }) : reglette(e.cote ? 'Répétitions ' + e.cote : 'Répétitions', v.r, { pas: 1, min: 0, max: 200, change: y => { v.r = y; plusTard(); } }));
  if (sec) return [champs, gros(`Démarrer la ${numero}`, () => { debloque(); agit(z => { z.effort = { genre: 'compte', debut: t() + 3000, duree: v.s }; z.action = t(); }); }, 'principal', 'lecture'), h('button', { type: 'button', class: 'lien', onclick: () => valide({ kg: e.m === 'kg' ? v.kg : null, s: v.s }) }, 'Valider sans chrono')];
  return [champs, gros(`Valider la ${numero}`, () => valide({ kg: e.m === 'kg' ? v.kg : null, r: v.r }), 'principal', 'ok')];
}
function valide(z) {
  debloque(); if (z.r === 0) return annonce('Mets au moins 1 répétition, ou passe l\'exercice.');
  agit(s => { const x = S.courant(s); S.valide(s, z, exoVif(x.id), t(), exoVif); if (x.val) { x.val.r = x.cible.r; x.val.s = x.cible.s; } });
}
async function corrige(i) {
  const x = S.courant(vive.s), e = exoVif(x.id), z = { ...x.series[i] }, sec = z.r === null;
  if (e.m === 'temps') { const { demandeMinutes } = await import('./accueil.js'), m = await demandeMinutes('Corriger les minutes', String(Math.max(5, Math.round(z.s / 60)))); if (m) agit(s => S.corrige(s, i, { s: m * 60 }, t())); return; }
  const r = await feuille({ titre: `Série ${i + 1}`, texte: [h('div', { class: 's-champs' }, e.m === 'kg' ? reglette(e.lest ? 'Lest' : 'Charge', z.kg, { pas: e.p, min: 0, max: 600, unite: 'kg', change: y => { z.kg = y; } }) : null, reglette(sec ? 'Durée' : 'Répétitions', sec ? z.s : z.r, { pas: sec ? 5 : 1, min: 1, max: 600, unite: sec ? 's' : '', change: y => { z[sec ? 's' : 'r'] = y; } }))], boutons: [['Corriger', 'ok'], ['Supprimer la série', 'supprime'], ['Annuler', null]] });
  if (r === 'ok') agit(s => S.corrige(s, i, z, t())); if (r === 'supprime') agit(s => { S.supprime(s, i, t()); S.courant(s).avis = null; });
}

/* ---- Repos ---- */
const actionsRepos = () => h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: () => agit(z => S.prolonge(z, 15, t())) }, '+ 15 s'), h('button', { type: 'button', class: 'bouton principal', onclick: () => agit(z => S.finRepos(z, t())) }, 'Passer le repos'));
function repos(s, x, e) {
  const v = valeurs(x), l = S.legere(s, x, e), dit = l ? `Ensuite : série légère, ${l.kg ? kilos(l.kg) : 'sans lest'}` : x.series.length ? `Ensuite : série ${x.series.length + 1} sur ${x.cible.series}${v.kg !== null && e.m === 'kg' ? ', ' + kilos(v.kg) : ''}` : 'Installe-toi pour cet exercice';
  return [h('p', { class: 's-etat' }, 'Repos'), vu.repos = h('p', { class: 's-geant nb', role: 'timer' }), vu.trait = jauge(), h('p', { class: 'centre doux' }, dit), actionsRepos()];
}
const jauge = () => h('progress', { class: 's-jauge', max: '1', value: '0', 'aria-hidden': 'true' });
const petitRepos = () => vu.repos = h('p', { class: 's-petit-repos nb' });
// Ce qu'il restait dans les bras. Plus le niveau monte, plus on travaille près de la limite : « dur » veut alors dire « plus une seule ».
const RESTE = [['au moins 5 de plus', '3 ou 4 de plus', '1 ou 2 de plus'], ['au moins 5 de plus', '2 à 4 de plus', '1 ou aucune de plus'], ['au moins 4 de plus', '1 à 3 de plus', 'aucune de plus'], ['au moins 4 de plus', '1 à 3 de plus', 'aucune de plus']];
function avis(s, x) {
  const dit = a => () => { agit(z => { const y = S.courant(z); y.avis = a; z.action = t(); const j = S.suivant(z); if (j >= 0) S.va(z, j, t()); }); };
  return [s.repos && petitRepos(), h('p', { class: 'centre fort' }, 'C\'était comment ?'), h('div', { class: 's-avis' }, ...[['facile', 'Facile'], ['bien', 'Bien'], ['dur', 'Dur']].map((a, i) => [...a, RESTE[s.niveau][i]]).map(([v, n, d]) => h('button', { type: 'button', onclick: dit(v) }, h('b', {}, n), h('small', {}, d)))), h('button', { type: 'button', class: 'lien', onclick: encore }, 'Encore une série')];
}

/* ---- Chronos d'effort ---- */
function effort(s, x, e) {
  const g = s.effort.genre;
  if (g === 'temps') return [vu.effort = h('p', { class: 's-geant nb', role: 'timer' }), vu.trait = jauge(), gros('Terminer', () => agit(z => S.valide(z, { s: Math.max(1, Math.round((t() - z.effort.debut) / 1000)) }, e, t(), exoVif)), 'principal', 'ok')];
  if (g === 'compte') return [vu.etat = h('p', { class: 's-etat' }), vu.effort = h('p', { class: 's-geant nb', role: 'timer' }), vu.trait = jauge(), gros('Arrêter ici', () => { const sec = Math.round((t() - s.effort.debut) / 1000); if (sec < 1) return agit(z => { z.effort = null; }); valide({ kg: e.m === 'kg' ? valeurs(x).kg : null, s: sec }); }, 'discret')];
  return [h('p', { class: 's-bloc' }, `Bloc ${x.series.length + 1} sur ${e.blocs.length}`, h('b', {}, e.blocs[x.series.length][0]), e.blocs[x.series.length][1]), vu.etat = h('p', { class: 's-etat' }), vu.effort = h('p', { class: 's-geant nb', role: 'timer' }), vu.fois = h('div', { class: 's-fois', 'aria-hidden': 'true' }, ...Array.from({ length: S.ISO.fois }, () => h('i'))), gros('Arrêter', () => agit(z => { z.effort = null; }), 'discret')];
}
// Le cadre de l'écran s'allume : utile quand l'iPhone est en silencieux.
const signale = () => document.querySelector('.seance')?.classList.add('a-toi');
// Cinq fois par seconde : seuls les chiffres changent. Tout part de l'heure, donc tout reste juste après un écran verrouillé.
function bat() {
  const s = vive.s; if (!s || !vu.total?.isConnected) return; const n = s.pauseDepuis ?? t(), x = S.courant(s), e = exoVif(x.id), reste = S.resteSeance(s, t());
  vu.total.textContent = chrono(S.tempsTotal(s, t())); vu.reste.textContent = s.pauseDepuis ? 'en pause' : reste === null ? 'durée totale' : reste > 0 ? 'reste ' + minutes(Math.ceil(reste / 60000)) : 'temps prévu dépassé';
  if (s.chauffe) vu.reste.textContent = s.pauseDepuis ? 'en pause' : 'échauffement'; else vu.exo.textContent = chrono(S.tempsExo(s, x, t())) + ' ici'; if (s.pauseDepuis) return;
  const sonne = (cle, nom) => { if (dernier !== cle) { dernier = cle; son(nom); } }, decompte = (r, cle) => { const c = Math.ceil(r / 1000); if (c >= 1 && c <= 3) sonne(cle + c, 'tic'); };
  if (s.repos && vu.repos) {
    const r = S.resteRepos(s, t()); vu.repos.textContent = (vu.repos.classList.contains('s-petit-repos') ? 'Repos : ' : '') + rebours(Math.max(0, r)); if (vu.trait) vu.trait.value = 1 - Math.max(0, r) / (s.repos.duree * 1000); decompte(r, 'r' + s.repos.debut);
    if (r <= 0) { s.repos = null; garde().catch(console.error); affiche(); if (r > -3000) { son('fin'); signale(); } }
  } else if (s.effort?.genre === 'chauffe') {
    const r = S.CHAUFFE * 1000 - (n - s.effort.debut); vu.effort.textContent = rebours(Math.max(0, r)); vu.trait.value = 1 - Math.max(0, r) / (S.CHAUFFE * 1000); decompte(r, 'h' + s.effort.debut);
    if (r <= 0) { if (r > -3000) son('fin'); agit(z => S.finChauffe(z, Math.min(t(), z.effort.debut + S.CHAUFFE * 1000))); if (r > -3000) signale(); }
  } else if (s.effort?.genre === 'temps') {
    const d = n - s.effort.debut; vu.effort.textContent = chrono(d); vu.trait.value = Math.min(1, d / 1000 / x.cible.s); if (d / 1000 >= x.cible.s && d / 1000 < x.cible.s + 3) sonne('t' + s.effort.debut, 'fin');
  } else if (s.effort?.genre === 'compte') {
    const d = n - s.effort.debut, r = s.effort.duree * 1000 - d; vu.etat.textContent = d < 0 ? 'Prépare-toi' : 'Tiens'; vu.effort.textContent = rebours(d < 0 ? -d : Math.max(0, r)); vu.trait.value = Math.max(0, Math.min(1, d / 1000 / s.effort.duree)); d < 0 ? decompte(-d, 'p' + s.effort.debut) : d < 400 ? sonne('v' + s.effort.debut, 'va') : decompte(r, 'c' + s.effort.debut);
    if (r <= 0) { if (r > -3000) son('fin'); valide({ kg: e.m === 'kg' ? valeurs(x).kg : null, s: s.effort.duree }); }
  } else if (s.effort?.genre === 'iso') {
    const d = n - s.effort.debut, p = S.phaseIso(d); if (p.phase === 'fini') { son('fin'); const retard = d - 76000; agit(z => { S.valide(z, { s: 50 }, e, t()); if (!S.complet(S.courant(z), e) && retard < 5000) z.effort = { genre: 'iso', debut: t() }; }); return; }
    vu.etat.textContent = { prep: 'Prépare-toi', tenir: 'Pousse', pause: 'Relâche' }[p.phase]; vu.etat.dataset.phase = p.phase; vu.effort.textContent = Math.ceil(p.reste); [...vu.fois.children].forEach((i, k) => { i.className = k < p.fois - 1 || (k === p.fois - 1 && p.phase === 'pause') ? 'plein' : k === p.fois - 1 && p.phase === 'tenir' ? 'la' : ''; });
    sonne(`i${s.effort.debut}${p.phase}${p.fois}`, p.phase === 'tenir' ? 'va' : p.phase === 'pause' ? 'stop' : 'tic');
  }
}

/* ---- Liste, ajouts, fin ---- */
async function menu() {
  const s = vive.s, x = S.courant(s), ligne = (z, i) => { const e = exoVif(z.id); return h('button', { type: 'button', class: 'ligne' + (i === s.index ? ' courante' : ''), 'aria-current': i === s.index ? 'true' : null, onclick: ev => ev.target.closest('dialog').ferme(i) }, vignette(z.id, e), h('span', { class: 'corps' }, e.n, h('small', {}, z.sorti && z.passe ? 'Mis de côté : épaule sortie' : z.series.length ? series(z.series, e) : z.passe ? 'Passé' : 'À faire')), S.complet(z, e) ? icone('ok') : null); };
  const r = await feuille({ titre: 'Ta séance', texte: [h('div', { class: 'liste' }, ...s.exos.map(ligne)), h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: ev => ev.target.closest('dialog').ferme('ajoute') }, icone('plus'), 'Ajouter'), s.chauffe ? null : !x.series.length && !x.passe ? h('button', { type: 'button', class: 'bouton discret', onclick: ev => ev.target.closest('dialog').ferme('change') }, icone('melange'), 'Changer') : null, !s.chauffe && !x.passe && !S.complet(x, exoVif(x.id)) ? h('button', { type: 'button', class: 'bouton discret', onclick: ev => ev.target.closest('dialog').ferme('passe') }, 'Passer') : null)], boutons: [[s.chauffe ? 'Revenir à l\'échauffement' : 'Revenir à l\'exercice', 'reste'], ['Terminer la séance', 'fin']] });
  if (typeof r === 'number') agit(z => { S.finChauffe(z, t()); S.va(z, r, t()); });
  if (r === 'passe') agit(z => { S.courant(z).passe = true; z.repos = null; const j = S.suivant(z); if (j >= 0) S.va(z, j, t()); });
  if (r === 'fin') finit(t());
  if (r === 'ajoute' || r === 'change') avecCode(() => catalogue(r === 'change'));
}
const contexteSeance = async () => { const { contexte } = await import('../contexte.js'), s = vive.s; return { ...contexte(), lieu: s.lieu, hautFini: s.hautFini }; };
async function comment() {
  const x = S.courant(vive.s); if (await commentFaire(x, exoVif(x.id), { libre: !limitee() }) !== 'machine') return;
  const { regleMachine } = await import('./machine.js'), m = await regleMachine(x.id, await contexteSeance()); if (!m) return;
  vive.machines[x.id] = m; agit(z => { z.action = t(); }); annonce('Réglages gardés.');
}
async function prise(absente = false) {
  const s = vive.s, x = S.courant(s), j = S.suivant(s), ctx = limitee() ? null : await contexteSeance(), { remplacants } = ctx ? await import('../../calculs/tirage.js') : {}, { exoRegle } = await import('../contexte.js');
  const r = await machinePrise({ absente, machine: !!exoVif(x.id).salle, suivante: j >= 0 && j !== s.index ? exoVif(s.exos[j].id).n : null, autres: ctx && remplacants(x.id, s.exos.map(y => y.id), ctx).slice(0, 3).map(id => ({ id, e: exoRegle(id, ctx) })) });
  if (r === 'suivante') agit(z => S.reporte(z, t()));
  if (r === 'passe') agit(z => { S.courant(z).passe = true; z.repos = null; const k = S.suivant(z); if (k >= 0) S.va(z, k, t()); });
  if (r === 'code') return avecCode(() => {});
  if (r === 'catalogue') return catalogue(true);
  if (r === 'absente') { const { session } = await import('../../session.js'); await session.docs.change('choixExos', c => { c.absents = [...c.absents.filter(y => y !== x.id), x.id]; }); annonce('Retirée de ta salle. Tu peux la remettre dans Réglages, « Ma salle ».'); return prise(true); }
  if (r?.id) return pose(r.id, ctx, true);
}
// Met un exercice à la place de celui qui est affiché, ou juste après lui.
async function pose(id, ctx, aLaPlace) {
  const { ligneDe } = await import('./conseil.js'), s = vive.s, x = S.courant(s);
  if (ctx.perso[id]) vive.perso[id] = ctx.perso[id]; if (ctx.machines[id]) vive.machines[id] = ctx.machines[id];
  const p = aLaPlace && exoVif(id).g.includes(x.muscle) ? { ...ligneDe(id, ctx, x.muscle), ...(x.bloc === 'solidite' ? { bloc: x.bloc, series: x.cible.series, repos: x.cible.repos } : {}) } : ligneDe(id, ctx), l = S.ligneSeance(p, ctx, infosExo(id, ctx));
  const lie = aLaPlace && x.duo && ['kg', 'reps'].includes(exoVif(id).m) && s.exos.find(y => y.id === x.duo); if (x.duo && aLaPlace) { const y = s.exos.find(z => z.id === x.duo); if (y) y.duo = lie ? id : undefined; }
  if (aLaPlace) s.exos[s.index] = { ...l, ...(lie ? { duo: x.duo } : {}), temps: x.temps }; else { s.exos.splice(s.index + 1, 0, l); if (S.complet(x, exoVif(x.id))) S.va(s, s.index + 1, t()); }
  s.action = t(); await garde(); ecran(); annonce(aLaPlace ? 'Exercice changé.' : 'Exercice ajouté.');
}
async function catalogue(remplace) {
  const s = vive.s, ctx = await contexteSeance(); clearInterval(horloge);
  (await import('./catalogue.js')).ecran({ retour: ecran, deja: s.exos.map(x => x.id), muscle: remplace ? S.courant(s).muscle : null, hautFini: s.hautFini, choisit: id => pose(id, ctx, remplace) });
}
async function epaule() {
  const s = vive.s, avant = !!s.chauffe, E = await import('../epaule.js'); s.effort = null; const r = await E.sortieEpaule({ exo: avant ? null : S.courant(s).id, seance: s.id }); if (r === 'erreur') return affiche();
  S.epauleSortie(s, t()); await garde();
  if (r === 'non') { clearInterval(horloge); return E.ecranUrgence({ retour: ecran }); }
  affiche();
  if (avant && !s.hautFini) { await feuille({ titre: 'Sortie notée', texte: 'Elle est arrivée avant le premier exercice. Tu peux continuer, ou remettre la séance à un autre jour.', boutons: [['Continuer', true], ['Arrêter là', null]] }) ? affiche() : finit(t()); return; }
  // L'appli conseille, et l'utilisateur choisit : rien n'est fermé sans lui.
  const plusieurs = s.sorties >= 2 && !s.hautFini, d = await feuille({ titre: 'Et maintenant ?', texte: plusieurs ? [`Ton épaule est sortie ${s.sorties} fois pendant cette séance.`, 'Mon conseil : arrête le haut du corps pour aujourd\'hui. C\'est toi qui décides.'] : ['Mon conseil : laisse cet exercice pour aujourd\'hui et passe au suivant. C\'est toi qui décides.'],
    boutons: [...(plusieurs ? [['Arrêter le haut du corps', 'haut']] : []), ['Passer à l\'exercice suivant', 'suite'], ['Reprendre cet exercice', 'reprend'], ['Terminer la séance', 'fin']] });
  if (d === 'fin') return finit(t()); if (d === 'reprend') return agit(z => S.refait(z, t())); if (d !== 'haut') return suite();
  S.arreteHaut(s, estHaut, t()); await garde(); affiche();
  const c = await feuille({ titre: 'Haut du corps arrêté', texte: 'Tu veux ajouter autre chose à la place ?', boutons: limitee() ? [['Continuer la séance', 'suite'], ['Terminer la séance', 'fin']] : [['Ajouter les jambes', 'jambes'], ['Ajouter les abdos', 'abdos'], ['Ajouter du cardio', 'cardio'], ['Terminer la séance', 'fin']] });
  if (c === 'fin') return finit(t()); if (c === 'suite' || c === null) return suite();
  const { contexte } = await import('../contexte.js'), { construit } = await import('../../calculs/tirage.js'), ctx = { ...contexte(), lieu: s.lieu, hautFini: true }, m = { jambes: ['cuisses', 'ischios', 'mollets'], abdos: ['abdos'], cardio: ['cardio'] }[c], deja = s.exos.map(y => y.id);
  const plan = construit({ muscles: m }, ctx).plan.filter((p, i, l) => !deja.includes(p.id) && l.filter((q, j) => j < i && q.muscle === p.muscle).length < (c === 'jambes' ? 2 : 4));
  s.exos.push(...plan.map(p => S.ligneSeance(p, ctx, infosExo(p.id, ctx)))); await garde(); suite();
}
const suite = () => { if (vive.s.chauffe) return affiche(); const j = S.suivant(vive.s); if (j >= 0) agit(z => S.va(z, j, t())); else affiche(); };

async function finit(fin, oubliee = false) {
  const s = vive.s;
  if (!S.commencee(s) && !s.exos.some(x => x.sorti)) { if (await feuille({ titre: 'Rien n\'a été enregistré', texte: 'Quitter cette séance ? Elle ne sera pas dans ton historique.', boutons: [['Quitter', true], ['Revenir à la séance', null]] })) { quitte(); const l = limitee(); await oublie(); if (l) location.reload(); else (await import('../onglets.js')).ouvreOnglet('muscu'); } return; }
  const restants = s.exos.filter(x => !x.passe && !S.complet(x, exoVif(x.id))).length;
  if (restants && !oubliee && !await feuille({ titre: 'Terminer maintenant ?', texte: `Il reste ${restants} ${restants > 1 ? 'exercices' : 'exercice'}. Ce que tu as fait est gardé.`, boutons: [['Terminer', true], ['Continuer', null]] })) return;
  // Un chrono de cardio encore en marche compte jusqu'à maintenant.
  if (s.effort?.genre === 'temps') S.valide(s, { s: Math.max(1, Math.round(((s.pauseDepuis ?? fin) - s.effort.debut) / 1000)) }, exoVif(S.courant(s).id), fin);
  s.terminee = fin; await garde(); avecCode(bilan);
}
async function bilan() { quitte(); (await import('./bilan.js')).ecran(); }
