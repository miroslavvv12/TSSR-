// Onglet Progrès, en trois vues : le bilan (épaule d'abord, puis le point de la semaine), les séances, le poids et l'alimentation.
import { eauEnCours } from '../../calculs/quotidien.js';
import { session } from '../../session.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { tendance, parJour } from '../../calculs/epaule.js';
import { ajouteJours, lundiDe } from '../../calculs/semaine.js';
import { joursEntre, jourDe, nombreSaisi, enClair } from '../../calculs/dates.js';
import { jourSeance, seriesParMuscle, cardioMinutes, dureeSeance, derniersJours, historiqueExo, meilleure } from '../../calculs/seances.js';
import { somme, moyenne7 } from '../../calculs/nutrition.js';
import { exo } from '../../calculs/tirage.js';
import { h, icone, montre, liste, section, feuille, champ, annonce, page } from '../dom.js';
import { pageOnglet, ouvreOnglet } from '../onglets.js';
import { terme } from '../glossaire.js';
import { contexte, nomExo, joursDeRepas } from '../contexte.js';
import { corps3D, vignette, GROUPE } from '../../trois/vue.js';
import { courbe, colonnes, barres } from './courbes.js';
import { minutes, nb, serie, pluriel, maj, ilYA, quand } from '../formats.js';
import { chiffre } from '../muscu/bilan.js';
import { blocSemaine } from './semaine.js';
import { blocPoint } from './point.js';

let fenetre = 7, mois = null, vue = 'bilan';
const VUES = [['bilan', 'Bilan'], ['seances', 'Séances'], ['poids', 'Poids']];
export async function ecran(o = {}) {
  if (o.vue) vue = o.vue;
  const ctx = contexte(), auj = ctx.aujourdhui, e = session.docs.lis('etat'), sorties = session.docs.lis('sorties'), ici = () => { const y = scrollY; ecran(); scrollTo(0, y); }, retour = () => ouvreOnglet('progres');
  const blocs = vue === 'bilan' ? [ctx.fragile || sorties.length ? blocEpaule(ctx, e, sorties, ici, retour) : null, blocPoint(ctx, ici), blocObjectif(ctx), blocSemaine(ctx)] : vue === 'seances' ? [await blocCorps(ctx, ici), blocCalendrier(ctx, sorties, ici), blocTemps(ctx), blocRecords(ctx, ici)] : [blocPoids(auj, ici), blocTaille(auj, ici), blocCalories(auj, e)];
  montre(pageOnglet('progres', 'Progrès', h('div', { class: 'segments', role: 'group', 'aria-label': 'Ce que tu veux voir' }, ...VUES.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === vue), onclick: () => { vue = v; ecran(); } }, t))), ...(blocs.some(Boolean) ? blocs : [h('p', { class: 'aide' }, 'Ton bilan arrive après ta première séance, ou ton premier repas noté.')])));
}

/* ---- Épaule ---- */
function blocEpaule(ctx, e, sorties, ici, retour) {
  const auj = ctx.aujourdhui, t = tendance(sorties, e.creeLe, auj), debut = ajouteJours(auj, -27), jours = parJour(sorties, debut < e.creeLe ? e.creeLe : debut, auj), n = sorties.filter(s => s.jour === auj).length;
  const sens = t.cette === null ? null : t.avant === null ? null : Math.abs(t.cette - t.avant) < .05 ? ['stable', 'moins', 'Comme la semaine d\'avant'] : t.cette < t.avant ? ['baisse', 'bas', `En baisse : ${nb(t.avant, 1)} la semaine d'avant`] : ['hausse', 'haut', `En hausse : ${nb(t.avant, 1)} la semaine d'avant`];
  return section('Sorties d\'épaule', h('div', { class: 'carte' },
    t.cette === null ? h('div', {}, h('p', { class: 'tres-grand nb' }, String(sorties.length)), h('p', { class: 'doux' }, `depuis le ${enClair(e.creeLe)}. La moyenne arrive après 7 jours.`)) : h('div', {}, h('p', { class: 'tres-grand nb' }, nb(t.cette, 1)), h('p', { class: 'doux' }, 'par jour, en moyenne sur 7 jours')),
    sens ? h('p', { class: 'sens ' + sens[0] }, icone(sens[1]), sens[2]) : null,
    jours.length > 1 ? colonnes({ nom: 'Sorties par jour', genre: 'epaule', donnees: jours.map(j => ({ nom: maj(quand(j.jour, auj)), court: j.jour.slice(8) + '/' + j.jour.slice(5, 7), y: j.n })), format: y => pluriel(y, 'sortie') }) : null,
    t.hausse ? h('p', { class: 'encadre alerte' }, 'Ça monte depuis deux semaines. Parles-en à ton kiné ou à ton chirurgien, et baisse tes charges d\'une plaque sur le haut du corps.') : null,
    h('button', { type: 'button', class: 'bouton danger-discret', onclick: async () => { const E = await import('../epaule.js'), x = await E.sortieEpaule(); if (x === 'non') E.ecranUrgence({ retour }); else ici(); } }, icone('epaule'), 'Mon épaule est sortie'), n ? h('p', { class: 'doux petit centre' }, pluriel(n, 'sortie notée', 'sorties notées') + ' aujourd\'hui') : null,
    h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('./resume.js')).ecran({ retour }) }, 'Résumé médical'), h('button', { type: 'button', class: 'bouton discret', disabled: !sorties.length, onclick: () => ecranSorties(retour) }, 'Détail'))));
}
function ecranSorties(retour) {
  const ctx = contexte(), l = session.docs.lis('sorties').sort((a, b) => (b.jour + b.heure).localeCompare(a.jour + a.heure));
  montre(page({ titre: 'Toutes les sorties', retour }, h('p', { class: 'chapeau' }, pluriel(l.length, 'sortie notée', 'sorties notées') + '. Touche une ligne pour l\'effacer si c\'est une erreur.'), l.length ? liste(...l.slice(0, 300).map(s => h('button', { type: 'button', class: 'ligne', onclick: async () => { if (!await feuille({ titre: 'Effacer cette sortie ?', texte: 'À faire seulement si elle a été notée par erreur.', danger: true, boutons: [['Effacer', true], ['Annuler', null]] })) return; await session.docs.change('sorties', x => x.filter(y => y.id !== s.id)); ecranSorties(retour); } }, h('span', { class: 'corps' }, `${quand(s.jour, ctx.aujourdhui)}, ${s.heure.replace(':', ' h ')}`, h('small', {}, [s.exo ? nomExo(s.exo, ctx) : s.seance ? 'Pendant une séance' : 'En dehors d\'une séance', s.rentree === false ? 'pas rentrée tout de suite' : ''].filter(Boolean).join(' · ')))))) : null));
}

/* ---- Objectif et muscles ---- */
function blocObjectif(ctx) {
  const o = ctx.reglages.objectif; if (!o) return null; const l = lundiDe(ctx.aujourdhui), n = ctx.seances.filter(s => jourSeance(s) >= l).length;
  return section('Objectif de la semaine', h('div', { class: 'carte' }, h('p', { class: 'grand nb' }, `${n} sur ${o} ${o > 1 ? 'séances' : 'séance'}`), h('div', { class: 's-avance' }, ...Array.from({ length: Math.max(o, n) }, (_, i) => h('i', { class: i < n ? 'fait' : '' })))));
}
async function blocCorps(ctx, ici) {
  const de = ajouteJours(ctx.aujourdhui, 1 - fenetre), s = ctx.seances.filter(x => jourSeance(x) >= de), compte = ctx.but !== 'forme', brut = seriesParMuscle(s, ctx, compte ? .5 : 0), n = compte ? Object.fromEntries(Object.entries(brut).map(([m, x]) => [m, Math.round(x / (fenetre / 7) * 2) / 2])) : brut, max = Math.max(1, ...Object.values(n)), couleurs = () => Object.fromEntries(Object.keys(GROUPE).filter(m => n[m]).map(m => [GROUPE[m], [n[m] >= max * .6 ? 'muscle' : n[m] >= max * .3 ? 'muscle2' : 'muscle-faible']])), l = Object.keys(MUSCLES).filter(m => m !== 'cardio' && n[m]).sort((a, b) => n[b] - n[a]), sans = Object.keys(MUSCLES).filter(m => m !== 'cardio' && !n[m]);
  return section('Tes muscles', h('div', { class: 'segments' }, ...[[7, '7 jours'], [28, '28 jours']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === fenetre), onclick: () => { fenetre = v; ici(); } }, t))), corps3D({ couleurs, deux: true, nom: 'Plus un muscle est rouge, plus il a fait de séries' }),
    l.length ? h('div', { class: 'carte' }, h('p', { class: 'doux petit' }, terme('serie', 'Séries'), compte ? ' par muscle et par semaine' : ' par muscle'), barres(l.map(m => ({ nom: MUSCLES[m], v: n[m], t: nb(n[m], 1) })), compte ? Math.max(max, 10) : max), compte ? h('p', { class: 'aide' }, 'Un muscle qui aide compte pour une demi-série. Repère pour prendre du muscle : environ 10 par semaine. Moins fait déjà progresser.') : null, sans.length ? h('p', { class: 'aide' }, 'Pas travaillés : ' + sans.map(m => MUSCLES[m].toLowerCase()).join(', ') + '.') : null) : h('p', { class: 'aide' }, 'Aucune séance sur cette période.'));
}

/* ---- Calendrier ---- */
function blocCalendrier(ctx, sorties, ici) {
  const auj = ctx.aujourdhui; mois ||= auj.slice(0, 7); const [a, m] = mois.split('-').map(Number), decale = (new Date(a, m - 1, 1).getDay() + 6) % 7, nj = new Date(a, m, 0).getDate(), va = k => { const d = new Date(a, m - 1 + k, 1, 12); mois = jourDe(d).slice(0, 7); ici(); };
  const faites = new Map(); for (const s of ctx.seances) { const j = jourSeance(s); if (j.startsWith(mois)) faites.set(j, [...(faites.get(j) || []), s]); } const sorts = new Set(sorties.filter(s => s.jour.startsWith(mois)).map(s => s.jour)), retour = () => ouvreOnglet('progres');
  const ouvre = async j => { const l = faites.get(j) || []; const S = await import('./seance-passee.js'); if (l.length === 1) return S.ecran(l[0].id, { retour }); const id = await feuille({ titre: quand(j, auj), texte: [h('div', { class: 'liste' }, ...l.map(s => h('button', { type: 'button', class: 'ligne', onclick: ev => ev.target.closest('dialog').ferme(s.id) }, h('span', { class: 'corps' }, s.nom || s.muscles.map(x => MUSCLES[x]).join(', '), h('small', {}, minutes(dureeSeance(s) / 60000)))))) ], boutons: [['Fermer', null]] }); if (id) S.ecran(id, { retour }); };
  const cases = Array.from({ length: nj }, (_, i) => { const j = `${mois}-${String(i + 1).padStart(2, '0')}`, f = faites.get(j), x = sorts.has(j); return h(f ? 'button' : 'span', { ...(f ? { type: 'button', onclick: () => ouvre(j), 'aria-label': `${i + 1}, ${pluriel(f.length, 'séance')}${x ? ', épaule sortie' : ''}` } : {}), class: 'case' + (f ? ' faite' : '') + (j === auj ? ' la' : '') + (j > auj ? ' futur' : '') }, h('span', { class: 'nb' }, String(i + 1)), x ? h('i', { class: 'croix', 'aria-hidden': 'true' }, '×') : null); });
  return section('Calendrier', h('div', { class: 'carte' }, h('div', { class: 'entre' }, h('button', { type: 'button', class: 'rond', 'aria-label': 'Mois précédent', onclick: () => va(-1) }, icone('retour')), h('h3', {}, maj(new Date(a, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))), h('button', { type: 'button', class: 'rond', 'aria-label': 'Mois suivant', disabled: mois >= auj.slice(0, 7), onclick: () => va(1) }, icone('suite'))),
    h('div', { class: 'cal' }, ...['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => h('b', { 'aria-hidden': 'true' }, x)), ...Array.from({ length: decale }, () => h('span', {})), ...cases), h('p', { class: 'legende' }, h('span', {}, h('i', { class: 'carre' }), 'Séance'), h('span', {}, h('i', { class: 'croix' }, '×'), 'Épaule sortie')), h('p', { class: 'aide' }, faites.size ? 'Touche un jour pour voir ou corriger la séance.' : 'Aucune séance ce mois-ci.')), h('button', { type: 'button', class: 'lien', onclick: async () => (await import('../muscu/seance-oubliee.js')).ajouteOubliee({ retour }) }, 'Ajouter une séance faite sans l\'appli'));

}

/* ---- Mesures ---- */
export async function demandeMesure(quoi, refait) {
  const poids = quoi === 'poids', c = champ({ nom: poids ? 'Poids' : 'Tour de taille', mode: 'decimal', unite: poids ? 'kg' : 'cm', max: 6, aide: poids ? 'Le matin, avant de manger, toujours dans les mêmes conditions.' : 'Au niveau du nombril, sans serrer.' }), j = champ({ nom: 'Jour', type: 'date', valeur: jourDe(), max: 10 }); j.saisie.max = jourDe();
  for (;;) {
    setTimeout(() => c.saisie.focus(), 50); if (!await feuille({ titre: poids ? 'Ajouter une pesée' : 'Ajouter un tour de taille', texte: [c.noeud, j.noeud], boutons: [['Enregistrer', true], ['Annuler', null]] })) return; const v = nombreSaisi(c.valeur), [a, b] = poids ? [30, 300] : [40, 250];
    if (v === null || v < a || v > b) { c.dit(`Entre ${a} et ${b}.`); continue; } if (!/^\d{4}-\d\d-\d\d$/.test(j.valeur) || j.valeur > jourDe()) { j.dit('Choisis un jour passé ou aujourd\'hui.'); continue; }
    await session.docs.change(poids ? 'pesees' : 'tailles', l => [...l.filter(x => x.jour !== j.valeur), poids ? { jour: j.valeur, kg: v } : { jour: j.valeur, cm: v }].sort((x, y) => x.jour.localeCompare(y.jour))); refait(); return annonce('Enregistré.');
  }
}
function mesure(titre, doc, cle, unite, quoi, ici) {
  const l = session.docs.lis(doc).sort((a, b) => a.jour.localeCompare(b.jour)).map(x => ({ jour: x.jour, y: x[cle] })), m = moyenne7(l.map(x => ({ jour: x.jour, valeur: x.y })), joursEntre).map(x => ({ jour: x.jour, y: x.valeur })), vers = async () => { const id = await feuille({ titre: 'Corriger', texte: [h('div', { class: 'liste' }, ...l.slice(-30).reverse().map(x => h('button', { type: 'button', class: 'ligne', onclick: e => e.target.closest('dialog').ferme(x.jour) }, h('span', { class: 'corps' }, enClair(x.jour)), h('span', { class: 'valeur nb' }, nb(x.y, 1) + ' ' + unite), icone('poubelle'))))], boutons: [['Fermer', null]] }); if (id && await feuille({ titre: 'Supprimer cette mesure ?', danger: true, texte: enClair(id), boutons: [['Supprimer', true], ['Annuler', null]] })) { await session.docs.change(doc, z => z.filter(y => y.jour !== id)); ici(); } };
  const il = l.length > 1 && m.length > 1 ? m.find(x => joursEntre(x.jour, m.at(-1).jour) <= 30) : null, ecart = il && joursEntre(il.jour, m.at(-1).jour) >= 6 ? m.at(-1).y - il.y : null;
  return section(titre, h('div', { class: 'carte' }, l.length ? h('div', {}, h('p', { class: 'tres-grand nb' }, nb(quoi === 'poids' ? m.at(-1).y : l.at(-1).y, 1), h('small', {}, ' ' + unite)), h('p', { class: 'doux' }, quoi === 'poids' ? terme('moyenne') : ilYA(l.at(-1).jour), ecart !== null ? ` · ${Math.abs(ecart) < .1 ? 'stable' : (ecart > 0 ? '+ ' : '− ') + nb(Math.abs(ecart), 1) + ' ' + unite} en ${pluriel(joursEntre(il.jour, m.at(-1).jour), 'jour')}` : '')) : h('p', { class: 'doux' }, 'Aucune mesure pour l\'instant.'),
    l.length > 1 ? (quoi === 'poids' ? courbe({ nom: titre, points: m, fond: l, unite, noms: ['Moyenne sur 7 jours', 'Pesées'] }) : courbe({ nom: titre, points: l, unite })) : null, h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: () => demandeMesure(quoi, ici) }, icone('plus'), 'Ajouter'), l.length ? h('button', { type: 'button', class: 'bouton discret', onclick: vers }, 'Corriger') : null)));
}
const gonfle = auj => { const e = eauEnCours(session.docs.lis('quotidien'), auj); return e && h('p', { class: 'aide' }, `Créatine commencée le ${enClair(e.de)} : un ou deux kilos d'eau en plus sont possibles jusque vers le ${enClair(e.a)}. Ce n'est pas du gras.`); };
const blocPoids = (auj, ici) => { const b = mesure('Poids', 'pesees', 'kg', 'kg', 'poids', ici), g = gonfle(auj); if (g) b.append(g); return b; }, blocTaille = (auj, ici) => mesure('Tour de taille', 'tailles', 'cm', 'cm', 'taille', ici);
function blocCalories(auj, e) {
  const de = ajouteJours(auj, -13), l = joursDeRepas(de < e.creeLe ? e.creeLe : de, auj).map(({ jour, repas }) => ({ jour, kcal: somme(Object.values(repas).flat()).kcal })), notes = l.filter(x => x.kcal > 0 && x.jour > ajouteJours(auj, -7) && x.jour < auj);
  return section('Calories', h('div', { class: 'carte' }, notes.length ? h('div', {}, h('p', { class: 'tres-grand nb' }, nb(notes.reduce((t, x) => t + x.kcal, 0) / notes.length, 0), h('small', {}, ' kcal')), h('p', { class: 'doux' }, `par jour en moyenne, sur ${pluriel(notes.length, 'jour noté', 'jours notés')} des 7 derniers jours`)) : h('p', { class: 'doux' }, 'La moyenne apparaît après une première journée notée.'), l.filter(x => x.kcal).length > 1 ? colonnes({ nom: 'Calories par jour', donnees: l.map(x => ({ nom: x.kcal ? maj(quand(x.jour, auj)) : maj(quand(x.jour, auj)) + ', rien de noté', court: x.jour.slice(8) + '/' + x.jour.slice(5, 7), y: Math.round(x.kcal) })), format: y => nb(y, 0) + ' kcal' }) : null));
}
function blocTemps(ctx) {
  const l = lundiDe(ctx.aujourdhui), s = Array.from({ length: 8 }, (_, i) => { const de = ajouteJours(l, -7 * (7 - i)), a = ajouteJours(de, 7), x = ctx.seances.filter(y => { const j = jourSeance(y); return j >= de && j < a; }); return { nom: i === 7 ? 'Cette semaine' : 'Semaine du ' + enClair(de), court: +de.slice(8) + '/' + +de.slice(5, 7), y: Math.round(x.reduce((t, y) => t + dureeSeance(y), 0) / 60000), cardio: cardioMinutes(x, ctx), n: x.length }; }), c = s[7];
  if (!ctx.seances.length) return null; return section('Temps d\'entraînement', h('div', { class: 'chiffres' }, chiffre(minutes(c.y), 'cette semaine'), chiffre(minutes(c.cardio), 'dont cardio')), h('div', { class: 'carte' }, colonnes({ nom: 'Minutes par semaine', donnees: s, format: y => minutes(y) })));
}
function blocRecords(ctx, ici) {
  const d = [...derniersJours(ctx.seances)].sort((a, b) => b[1].localeCompare(a[1])).filter(([id]) => ['kg', 'reps'].includes(exo(id, ctx)?.m)); if (!d.length) return null;
  const lignes = l => l.map(([id, j]) => { const e = exo(id, ctx), r = meilleure(historiqueExo(ctx.seances, id).flatMap(x => x.series)); return h('button', { type: 'button', class: 'ligne', onclick: async () => (await import('../muscu/fiche.js')).ecran(id, { retour: () => ouvreOnglet('progres') }) }, vignette(id, e), h('span', { class: 'corps' }, e.n, h('small', {}, 'Fait ' + ilYA(j))), h('span', { class: 'valeur nb fort' }, serie(r, e)), icone('suite')); });
  const z = liste(...lignes(d.slice(0, 6))); return section('Charges et records', z, d.length > 6 ? h('button', { type: 'button', class: 'lien', onclick: e => { z.append(...lignes(d.slice(6))); e.target.remove(); } }, 'Voir les ' + d.length + ' exercices') : null);
}
