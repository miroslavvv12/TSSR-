// Fin de séance : enregistrement, records, prochaine charge, prochaine séance.
import { session } from '../../session.js';
import { vive, oublie, verseSorties } from '../../seance-vive.js';
import { termine } from '../../calculs/seance-en-cours.js';
import { dureeSeance, chargeTotale, recordsBattus, jourSeance, depenseEstimee, cardioMinutes } from '../../calculs/seances.js';
import { aMontrer } from '../../calculs/epaule.js';
import { niveauSuivant } from '../../calculs/charge.js';
import { noms } from '../../calculs/semaine.js';
import { NIVEAUX } from '../../donnees/donnees.js';
import { SPORTS } from '../../donnees/endurance.js';
import { jourDe } from '../../calculs/dates.js';
import { h, icone, montre, page, bouton, section } from '../dom.js';
import { terme } from '../glossaire.js';
import { contexte, rangeSeance, toutesSeances, dernierPoids, infosExo, nomExo } from '../contexte.js';
import { ouvreOnglet } from '../onglets.js';
import { vignette, corps3D, GROUPE } from '../../trois/vue.js';
import { exo } from '../../calculs/tirage.js';
import { minutes, series, serie, nb, kilos, quand, pluriel, chrono } from '../formats.js';
import { conseilDuMoment } from './conseil.js';
import { resumeNiveau } from '../reglages/entrainement.js';
import { remets } from '../reglages/exercices.js';
import { blocNote } from '../progres/seance-passee.js';

export async function ecran() {
  const { creneau } = vive.s, s = termine(structuredClone(vive.s), vive.s.terminee), avant = toutesSeances().filter(x => x.id !== s.id);
  await verseSorties(); await rangeSeance(s);
  // La séance prévue ce jour-là est faite, même si c'en était une autre : la semaine se recalcule autour.
  await session.docs.change('creneaux', l => { const i = l.findIndex(c => c.id === creneau), j = i >= 0 ? i : l.findIndex(c => c.jour === jourSeance(s)); return l.filter((c, k) => k !== j && c.jour >= jourDe()); });
  const ctx = contexte(), nouveaux = aMontrer(ctx.seances, session.docs.lis('choixExos'), jourSeance);
  if (nouveaux.length) await session.docs.change('choixExos', c => { c.kine.push(...nouveaux.map(id => ({ id, jour: jourDe() }))); });
  await oublie(); affiche(s, avant, contexte(), nouveaux);
}
export const chiffre = (v, n) => h('div', { class: 'chiffre' }, h('b', { class: 'nb' }, v), h('span', {}, n));
export function musclesDeSeance(s, ctx) { if (s.endurance) return Object.fromEntries(SPORTS[s.endurance.sport].muscles.map(m => [GROUPE[m], ['muscle']])); const n = {}; for (const x of s.exos) { const e = exo(x.id, ctx); if (e && x.series.length) e.g.forEach((m, i) => { if (GROUPE[m]) n[m] = Math.max(n[m] || 0, i ? 1 : 2); }); } return Object.fromEntries(Object.entries(n).map(([m, k]) => [GROUPE[m], [k === 2 ? 'muscle' : 'muscle-faible']])); }

function affiche(s, avant, ctx, nouveaux) {
  const records = recordsBattus(s, avant, ctx), charge = chargeTotale(s), n = s.exos.reduce((t, x) => t + (exo(x.id, ctx)?.m === 'temps' ? 0 : x.series.length), 0), cardio = cardioMinutes([s], ctx), kg = dernierPoids(), depense = kg && depenseEstimee(s, kg, ctx), suite = conseilDuMoment(ctx), couleurs = musclesDeSeance(s, ctx);
  const suivant = niveauSuivant(ctx.seances.filter(x => !x.endurance).map(x => ({ jour: jourSeance(x), niveau: x.niveau, avis: x.exos.map(y => y.avis).filter(Boolean) })), ctx.reglages);
  montre(page({ titre: 'Séance enregistrée', actions: [bouton('Terminé', () => ouvreOnglet('muscu'))] },
    Object.keys(couleurs).length ? corps3D({ couleurs: () => couleurs, deux: true, nom: 'Muscles travaillés' }) : null,
    h('div', { class: 'chiffres' }, chiffre(minutes(dureeSeance(s) / 60000), 'durée'), n ? chiffre(nb(n), n > 1 ? 'séries' : 'série') : null, charge ? chiffre(kilos(charge), terme('chargeTotale')) : null, cardio ? chiffre(minutes(cardio), 'cardio') : null),
    records.length ? section('Records', h('ul', { class: 'liste records' }, ...records.map(r => h('li', { class: 'ligne' }, vignette(r.id, exo(r.id, ctx)), h('span', { class: 'corps' }, nomExo(r.id, ctx), h('small', {}, `${serie(r.ancien)} avant, ${serie(r.neuf)} maintenant`)))))) : null,
    nouveaux.length ? h('div', { class: 'carte' }, h('p', {}, icone('attention'), ` ${noms2(nouveaux, ctx)} : ton épaule est sortie sur deux séances différentes.`), h('p', { class: 'doux' }, 'L\'appli ne le mettra plus d\'elle-même dans tes séances. Montre-le à ton kiné. Tu peux toujours l\'ajouter toi-même, et c\'est toi qui décides de la suite.'), h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: async ev => { const c = ev.target.closest('.carte'); for (const id of nouveaux) await remets(id); c.replaceChildren(h('p', {}, 'L\'appli continuera à le proposer.')); } }, 'Continuer à me le proposer'))) : null,
    section('Exercices', h('ul', { class: 'liste' }, ...s.exos.map(x => { const e = exo(x.id, ctx), c = e && ['kg', 'reps'].includes(e.m) ? infosExo(x.id, ctx).conseil : null; return h('li', { class: 'ligne exo-fait' }, vignette(x.id, e), h('span', { class: 'corps' }, nomExo(x.id, ctx), h('small', { class: 'nb' }, [x.series.length ? series(x.series, e) : 'Arrêté', chrono(x.temps)].join(' · ')), c ? h('small', { class: 'nb suite' }, 'Prochaine fois : ', h('b', {}, [c.kg !== null ? kilos(c.kg) : '', c.r !== null ? c.r + ' fois' : c.s + ' s'].filter(Boolean).join(' × '))) : null)); }))),
    blocNote(s),
    suivant !== null ? h('div', { class: 'carte' }, h('h3', {}, 'Passer au niveau ' + NIVEAUX[suivant].n + ' ?'), h('p', { class: 'doux' }, `Tes 8 dernières séances étaient faciles ou bien. Ce niveau demande ${resumeNiveau(suivant, ctx.but)}.`), h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton principal', onclick: async ev => { await session.docs.change('reglages', r => { r.niveau = suivant; r.niveauLe = jourDe(); }); ev.target.closest('.carte').replaceChildren(h('p', {}, 'Niveau ' + NIVEAUX[suivant].n + ' activé.')); } }, 'Passer'), h('button', { type: 'button', class: 'bouton discret', onclick: ev => ev.target.closest('.carte').remove() }, 'Rester'))) : null,
    suite ? section('Prochaine séance conseillée', h('div', { class: 'carte' }, h('h3', {}, quand(suite.jour, ctx.aujourdhui) + ' : ' + noms(suite.muscles)), h('p', { class: 'doux' }, suite.raison))) : null,
    depense ? h('p', { class: 'aide' }, 'Énergie dépensée : environ ' + nb(depense) + ' kcal. C\'est une ', terme('met'), ', jamais ajoutée à ce que tu peux manger.') : null,
    h('p', { class: 'aide' }, pluriel(ctx.seances.length, 'séance enregistrée', 'séances enregistrées') + ' depuis le début.')));
}
const noms2 = (l, ctx) => l.map(id => nomExo(id, ctx)).join(', ');
