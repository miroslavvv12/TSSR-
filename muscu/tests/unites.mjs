// Tests des calculs et de la protection, sans navigateur : node muscu/tests/unites.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as D from '../js/donnees/donnees.js';
import { CATALOGUE, LISTE_ALIMENTS, LISTE_MOTS, LISTE_COURSES, NUTRITION_COURSES, alerteNom } from '../js/donnees/corrections.js';
import { planifie, avecSolidite } from '../js/calculs/suite.js';
import * as T from '../js/calculs/tirage.js';
import { conseille, niveauSuivant } from '../js/calculs/charge.js';
import { comprends, prepareCiqual, cherche } from '../js/calculs/comprendre.js';
import { calcule } from '../js/calculs/nutrition.js';
import * as S from '../js/calculs/seance-en-cours.js';
import * as H from '../js/calculs/seances.js';
import * as W from '../js/calculs/semaine.js';
import * as E from '../js/calculs/epaule.js';
import { fichierCalendrier } from '../js/calculs/ics.js';
import * as dates from '../js/calculs/dates.js';
import { refusCode, attente, resteAAttendre } from '../js/securite/codes.js';
import { doitVerrouiller } from '../js/securite/politique-verrou.js';
import * as O from '../js/securite/octets.js';
import * as C from '../js/securite/chiffrement.js';
import { exporte, importe, MauvaisMotDePasse, FichierIllisible } from '../js/stockage/sauvegarde.js';
import { transforme, TropRecent } from '../js/stockage/migrations.js';
import { verifieTout } from '../js/stockage/schema.js';

let ok = 0, rates = 0;
const essai = async (nom, f) => { try { await f(); ok++; } catch (e) { rates++; console.log('ÉCHEC', nom, '\n   ', String(e.message).split('\n').slice(0, 12).join('\n    ')); } };
const ctx = (x = {}) => ({ lieu: 'salle', accord: true, niveau: 0, ...x });
const min = (r, c) => T.total(r.plan, c) / 60;

/* ---- Données ---- */
await essai('nombres annoncés', () => { assert.equal(Object.keys(D.EXOS).length, 146); assert.equal(D.ALIMENTS.length, 104); assert.equal(Object.keys(D.MUSCLES).length, 12); });
await essai('aucun niveau de risque modifié par les corrections', () => { for (const [id, e] of Object.entries(D.EXOS)) for (const k of ['haut', 'bras', 'risque', 'alt']) assert.equal(CATALOGUE[id][k], e[k], id); assert.equal(Object.keys(CATALOGUE).length, 146); });
await essai('avertissement : tous les exercices à risque, aucun exercice sûr', () => { for (const [id, e] of Object.entries(CATALOGUE)) assert.equal(alerteNom(e.n), !!e.risque, id + ' ' + e.n); assert.ok(alerteNom('Développé militaire assis à la machine')); });
await essai('mots et courses mènent à un aliment connu', () => { const ids = new Set(LISTE_ALIMENTS.map(a => a[0])); assert.equal(ids.size, LISTE_ALIMENTS.length); for (const v of Object.values(LISTE_MOTS)) assert.ok(ids.has(v), v); for (const c of LISTE_COURSES) assert.ok(ids.has(NUTRITION_COURSES[c[1]][0]), c[1]); });
await essai('listes de courses entre 45 et 62 euros', () => { for (const i of [0, 1, 2, 3]) { const t = LISTE_COURSES.reduce((s, c) => s + c[3] * c[4][i], 0); assert.ok(t > 45 && t < 62, `liste ${i + 1} : ${t}`); } });
await essai('à la maison, rien qui demande du matériel', () => { for (const id of ['rotelast', 'curltable', 'velofixe', 'goblet', 'develast', 'elevavant']) assert.ok(CATALOGUE[id].salle, id); for (const id of ['pompemur', 'squat', 'pont', 'marche', 'isoext']) assert.ok(!CATALOGUE[id].salle, id); });

/* ---- La suite des muscles ---- */
const J = ['', 'lun', 'mar', 'mer', 'jeu'], L = m => [{ jour: 1, muscles: m.split(' ') }];
const suite = (f, c, o) => Object.fromEntries(planifie(f, c, o).map(s => [J[s.jour], s.muscles.join(' ')]));
for (const [nom, f, c, o, attendu] of [
  ['lundi pecs', L('pecs'), [2, 3, 4], {}, { mar: 'dos biceps avantbras', mer: 'cuisses ischios fessiers mollets', jeu: 'epaules triceps abdos' }],
  ['mardi changé', [...L('pecs'), { jour: 2, muscles: ['cuisses', 'ischios', 'mollets'] }], [3, 4], {}, { mer: 'dos epaules biceps triceps avantbras', jeu: 'fessiers abdos' }],
  ['lundi cuisses', L('cuisses'), [2, 3, 4], {}, { mar: 'dos biceps avantbras', mer: 'pecs epaules triceps', jeu: 'ischios fessiers mollets abdos' }],
  ['deux jours seulement', L('pecs'), [2, 3], {}, { mar: 'cuisses ischios fessiers mollets abdos', mer: 'dos epaules biceps triceps avantbras' }],
  ['option espacer', L('pecs'), [2, 3, 4], { espacer: true }, { mar: 'ischios fessiers', mer: 'dos epaules biceps triceps avantbras', jeu: 'cuisses mollets abdos' }],
  ['haut du corps en pause', L('pecs'), [2, 3, 4], { pause: true }, { mar: 'ischios fessiers', mer: 'cuisses mollets abdos', jeu: 'cardio' }],
]) await essai('suite : ' + nom, () => assert.deepEqual(suite(f, c, o), attendu));
await essai('bloc solidité en fin de séance lundi, et seulement lundi', () => {
  const p = planifie(L('pecs'), [2, 3, 4]); assert.deepEqual(avecSolidite([], [...L('pecs'), ...p]).map(s => s.solidite), [true, false, false, false]);
  assert.ok(avecSolidite([{ jour: 1, muscles: ['pecs'], solidite: true }], p).every(s => !s.solidite));
  assert.ok(avecSolidite([], p, { pause: true }).every(s => !s.solidite));
});
await essai('jour verrouillé : pas de triceps la veille des pecs', () => { const p = planifie([], [1, 2, 3], { verrouilles: [{ jour: 4, muscles: ['pecs'] }] }); assert.ok(!p.find(s => s.jour === 3).muscles.some(m => ['triceps', 'epaules', 'pecs'].includes(m))); });
await essai('grand nombre de semaines : jamais le même muscle ni le bloc solidité à moins de 48 h', () => {
  const listes = ['pecs', 'dos', 'epaules', 'cuisses', 'dos biceps avantbras', 'pecs epaules triceps', 'cuisses ischios fessiers mollets', 'ischios fessiers abdos', 'abdos', 'biceps triceps', 'pecs dos epaules'].map(x => x.split(' '));
  const sous = a => a.reduce((r, x) => r.concat(r.map(s => [...s, x])), [[]]).filter(s => s.length); let n = 0;
  for (const avant of [null, ...listes.flatMap(m => [[-1, m], [0, m]])]) for (const d of [0, 1, 2, 3, 4]) for (const m of d ? listes : [null]) for (const c of sous([1, 2, 3, 4, 5, 6, 7].filter(j => j > d))) {
    if ((n + c.length) % 3 === 0 && c.length > 2) { n++; continue; }
    for (const o of [{}, { espacer: true }, { pause: true }]) {
      const f = [...(avant ? [{ jour: avant[0], muscles: avant[1] }] : []), ...(d ? [{ jour: d, muscles: m }] : [])], p = avecSolidite(f, planifie(f, c, o), o), tout = [...f, ...p]; n++;
      assert.equal(p.length, c.length);
      for (const s of p) { assert.ok(s.muscles.length); for (const a of tout) if (a !== s && Math.abs(a.jour - s.jour) < 2) {
        assert.ok(!s.muscles.some(x => x !== 'cardio' && a.muscles.includes(x)), JSON.stringify([f, c, o, p]));
        assert.ok(!(s.solidite && (a.solidite || a.muscles.includes('epaules'))), 'solidité ' + JSON.stringify([f, c, o, p]));
        if (o.espacer) assert.ok(!(W.duHaut(s.muscles) && W.duHaut(a.muscles)), 'espacer ' + JSON.stringify([f, c, p]));
      } if (o.pause) assert.ok(!W.duHaut(s.muscles)); }
    }
  }
  assert.ok(n > 50000, String(n));
});

/* ---- Le tirage et la durée ---- */
const nivs = (r, c) => r.plan.map(p => T.niveauEpaule(T.exo(p.id, c)));
await essai('pectoraux, salle, libre : 4 exercices haut, 22 min', () => { const r = T.construit({ muscles: ['pecs'] }, ctx()); assert.deepEqual(nivs(r, ctx()), Array(4).fill('haut')); assert.equal(min(r, ctx()), 22); });
await essai('épaules, salle : les 4 attendus', () => assert.deepEqual(T.construit({ muscles: ['epaules'] }, ctx()).plan.map(p => p.id).sort(), ['elevavant', 'rotelast', 'rotintelast', 'scaption']));
await essai('épaules, biceps, triceps : 12 différents, aucun risque', () => { const r = T.construit({ muscles: ['epaules', 'biceps', 'triceps'] }, ctx()); assert.equal(new Set(r.plan.map(p => p.id)).size, 12); assert.ok(!nivs(r, ctx()).includes('risque')); });
await essai('pectoraux sans accord : 4 exercices doux, 12 min', () => { const c = ctx({ accord: false }), r = T.construit({ muscles: ['pecs'] }, c); assert.deepEqual(nivs(r, c), Array(4).fill('bras')); assert.equal(Math.round(min(r, c)), 12); });
await essai('cuisses et fessiers : 8 exercices, 44 min', () => { const r = T.construit({ muscles: ['cuisses', 'fessiers'] }, ctx()); assert.equal(r.plan.length, 8); assert.equal(min(r, ctx()), 44); });
await essai('cuisses et fessiers en 30 min : 5 exercices, 28 min', () => { const r = T.construit({ muscles: ['cuisses', 'fessiers'], minutes: 30 }, ctx()); assert.equal(r.plan.length, 5); assert.equal(Math.round(min(r, ctx())), 28); });
await essai('pectoraux en 45 min : 4 exercices de 3 séries, puis 14 min de cardio', () => { const r = T.construit({ muscles: ['pecs'], minutes: 45 }, ctx()); assert.deepEqual(r.plan.map(p => p.series), [3, 3, 3, 3, 1]); assert.equal(r.plan[4].minutes, 14); assert.equal(T.total(r.plan.slice(0, 4), ctx()) / 60, 31); });
await essai('durée impossible : annoncée, avec moins de muscles', () => { const r = T.construit({ muscles: ['cuisses', 'ischios', 'fessiers', 'mollets'], minutes: 15 }, ctx()); assert.deepEqual(r.avis, [{ genre: 'court', muscles: 4, possible: 2 }]); });
await essai('pas assez d\'exercices : dit, et non comblé', () => { const r = T.construit({ muscles: ['dos'] }, ctx({ accord: false })); assert.equal(r.plan.length, 2); assert.equal(r.avis[0].genre, 'manque'); });
await essai('les 2 exercices de base reviennent, les autres tournent', () => { const a = T.tire(['cuisses'], ctx()).groupes[0].exos, d = new Map(a.map(x => [x, '2026-01-01'])), b = T.tire(['cuisses'], ctx({ derniers: d })).groupes[0].exos; assert.deepEqual(a.slice(0, 2), b.slice(0, 2)); assert.ok(!b.slice(2).some(x => a.includes(x))); });
await essai('tous les tirages : jamais un exercice interdit, ni doublon, ni dépassement', () => {
  const M = Object.keys(D.MUSCLES); let n = 0;
  for (let bits = 1; bits < 4096; bits += 3) for (const lieu of ['salle', 'maison']) for (const accord of [true, false]) {
    const muscles = M.filter((_, i) => bits >> i & 1), c = ctx({ lieu, accord, niveau: n % 4, autorises: new Set(n % 5 ? [] : ['planche']) }), minutes = [null, 15, 30, 45, 60, 90][n % 6], r = T.construit({ muscles, minutes, solidite: n % 2 === 0, passages: n }, c); n++;
    assert.equal(new Set(r.plan.map(p => p.id)).size, r.plan.length);
    for (const p of r.plan) { const e = T.exo(p.id, c); assert.ok(!e.risque || c.autorises.has(p.id), p.id); assert.ok(accord || !e.haut, p.id); assert.ok(!e.prog && !(lieu === 'maison' && e.salle) && !e.elastique, p.id); }
    if (minutes && !r.avis.some(a => a.genre === 'court')) assert.ok(T.total(r.plan, c) <= minutes * 60 + 1, JSON.stringify([muscles, minutes, T.total(r.plan, c) / 60]));
  }
});

/* ---- La charge ---- */
const A = '2026-03-20', fois = (series, x = {}) => ({ jour: '2026-03-17', series: series.map(([kg, r]) => ({ kg, r, s: null })), avis: 'bien', sorti: false, ...x });
const charge = (id, p) => conseille(CATALOGUE[id], p, { niveau: 0, aujourdhui: A }).kg;
for (const [nom, id, p, kg] of [
  ['développé assis, épaule sortie', 'devassis', fois([[10, 15], [10, 15]], { sorti: true }), 7.5], ['presse réussie', 'presse', fois([[40, 15], [40, 15]]), 45], ['presse 15 et 13', 'presse', fois([[40, 15], [40, 13]]), 40],
  ['presse dure', 'presse', fois([[40, 15], [40, 15]], { avis: 'dur' }), 40], ['presse après 12 jours', 'presse', fois([[40, 15], [40, 15]], { jour: '2026-03-08' }), 35], ['presse après 10 jours', 'presse', fois([[40, 15], [40, 15]], { jour: '2026-03-10' }), 45],
  ['première fois', 'presse', undefined, 40], ['jamais sous une plaque', 'devassis', fois([[2.5, 15], [2.5, 15]], { sorti: true }), 2.5]]) await essai('charge : ' + nom, () => assert.equal(charge(id, p), kg));
await essai('petits muscles de l\'épaule : des répétitions avant une plaque', () => { const e = CATALOGUE.rotelast, c = conseille(e, fois([[2.5, 12], [2.5, 12]]), { niveau: 0, aujourdhui: A }); assert.deepEqual([c.kg, c.r], [2.5, 14]); const d = conseille(e, fois([[2.5, 20], [2.5, 20]], { cible: 20 }), { niveau: 0, aujourdhui: A }); assert.deepEqual([d.kg, d.r], [5, 12]); });
await essai('niveau suivant proposé après 8 séances', () => { const s = n => Array.from({ length: n }, () => ({ niveau: 0, jour: A, avis: ['bien', 'facile'] })); assert.equal(niveauSuivant(s(7), { niveau: 0 }), null); assert.equal(niveauSuivant(s(8), { niveau: 0 }), 1); assert.equal(niveauSuivant(s(9).map(x => ({ ...x, avis: ['dur'] })), { niveau: 0 }), null); assert.equal(niveauSuivant(s(8).map(x => ({ ...x, niveau: 3 })), { niveau: 3 }), null); });

/* ---- Les repas ---- */
const ciqual = prepareCiqual(JSON.parse(readFileSync(new URL('../js/donnees/ciqual.json', import.meta.url))));
const kcal = (p, o = { ciqual }) => Math.round(comprends(p, o).reduce((t, x) => t + (x.kcal || 0), 0));
for (const [p, k] of [['2 œufs, 80 g de pain complet et une pomme', 431], ['un kebab et un coca', 909], ['une demi-pizza', 500], ['200 g de poulet, 150 g de riz, 250 g de haricots verts et 2 cuillères à café d\'huile', 660], ['trois tranches de jambon et un yaourt', 230], ['un bol de trucmuche', 0],
  ['DEUX OEUFS , 80g de pain complet plus une pome', 431], ['cent vingt grammes de riz', 156], ['une banane et demie', 162], ['un avocat', 276], ['1,5 kg de carottes', 570], ['un demi-litre de lait', 230]]) await essai('repas : ' + p, () => { assert.equal(kcal(p), k); assert.equal(kcal(p, {}), k); });
await essai('mot inconnu : question posée', () => { const [x] = comprends('un bol de trucmuche', { ciqual }); assert.equal(x.reconnu, false); assert.equal(x.kcal, undefined); });
await essai('cuit par défaut, cru si choisi', () => { assert.equal(comprends('100 g de riz')[0].aliment.id, 'rizcuit'); assert.equal(comprends('100 g de riz', { cru: { rizcuit: true } })[0].aliment.id, 'riz'); });
await essai('haricots rouges : pas pris pour des haricots verts', () => { const [x] = comprends('haricots rouges', { ciqual }); assert.equal(x.reconnu, false); assert.match(x.proches[0].nom, /rouge/); });
await essai('recherche dans Ciqual', () => assert.ok(cherche('ratatouille', { ciqual }).length > 2));
await essai('mon calcul', () => {
  const r = calcule({ sexe: 'homme', poids: 80, taille: 180, age: 30, activite: 1.4, rythme: 500 }); assert.deepEqual([r.repos, Math.round(r.depense), Math.round(r.cible), r.affichee, Math.round(r.proteines[0]), Math.round(r.proteines[1])], [1780, 2492, 1992, 1990, 112, 128]);
  const f = calcule({ sexe: 'femme', poids: 50, taille: 170, age: 30, activite: 1.4, rythme: 500 }); assert.ok(f.sansDeficit && f.cible === f.depense);
  for (let p = 45; p < 180; p += 5) for (const a of [1.4, 1.55, 1.7]) for (const y of [0, 300, 500, 900]) { const x = calcule({ sexe: 'femme', poids: p, taille: 165, age: 50, activite: a, rythme: y }); assert.ok(x.cible >= x.repos && x.depense - x.cible <= 500.001); }
});

/* ---- La séance en cours ---- */
const t0 = 1e12, infos = () => ({ conseil: { kg: 40, r: 15, s: null }, derniere: null, record: null });
const neuve = () => S.cree({ id: 's1', plan: [T.ligne('presse', ctx()), T.ligne('legext', ctx()), T.ligne('devassis', ctx())], muscles: ['cuisses'], lieu: 'salle', niveau: 0, duree: 30, infos }, ctx(), t0);
await essai('repos de 90 s, téléphone verrouillé 60 s : il reste 30 s', () => { const s = neuve(); S.valide(s, { kg: 40, r: 15 }, CATALOGUE.presse, t0 + 40000); assert.equal(S.resteRepos(s, t0 + 100000), 30000); });
await essai('pause : le repos et les chronos s\'arrêtent', () => { const s = neuve(); S.valide(s, { kg: 40, r: 15 }, CATALOGUE.presse, t0 + 10000); S.pause(s, t0 + 20000); S.reprend(s, t0 + 620000); assert.equal(S.resteRepos(s, t0 + 620000), 80000); assert.equal(S.tempsTotal(s, t0 + 620000), 20000); assert.equal(S.tempsExo(s, s.exos[0], t0 + 620000), 20000); });
await essai('temps par exercice, même après un aller-retour', () => { const s = neuve(); S.va(s, 1, t0 + 60000); S.va(s, 0, t0 + 90000); S.valide(s, { kg: 40, r: 15 }, CATALOGUE.presse, t0 + 100000); const f = S.termine(s, t0 + 120000); assert.equal(f.exos.length, 1); assert.equal(f.exos[0].temps, 90000); verifieTout({ 'seances:2001-09': [f] }); });
await essai('deux sorties : le haut du corps s\'arrête', () => { const s = neuve(), haut = id => !!CATALOGUE[id].haut; S.epauleSortie(s, haut, t0 + 1000); assert.equal(s.hautFini, false); S.va(s, 1, t0 + 2000); S.epauleSortie(s, haut, t0 + 3000); assert.ok(s.hautFini && s.exos[2].passe); });
await essai('guidage iso : 6 s, puis 5 fois 10 s et 4 s, en 76 s', () => { assert.equal(S.phaseIso(5999).phase, 'prep'); assert.equal(S.phaseIso(6000).phase, 'tenir'); assert.equal(S.phaseIso(17000).phase, 'pause'); assert.equal(S.phaseIso(75900).fois, 5); assert.equal(S.phaseIso(76000).phase, 'fini'); });
await essai('séance oubliée après 2 heures', () => { const s = neuve(); assert.ok(!S.oubliee(s, t0 + 7199000)); assert.ok(S.oubliee(s, t0 + 7201000)); });
await essai('muscle travaillé : 2 séries du muscle principal', () => { const s = { exos: [{ id: 'presse', bloc: 'exo', series: [{ r: 10 }, { r: 10 }] }, { id: 'legcurl', bloc: 'exo', series: [{ r: 10 }] }, { id: 'paumes', bloc: 'exo', series: [{ s: 50 }, { s: 50 }] }] }; assert.deepEqual(H.musclesTravailles(s, ctx()), ['pecs', 'cuisses']); });
await essai('épaule : hausse deux semaines de suite', () => { const s = n => d => Array.from({ length: n }, () => ({ jour: W.ajouteJours(A, -d) })); assert.ok(E.tendance([...s(3)(0), ...s(2)(8), ...s(1)(15)], '2026-01-01', A).hausse); assert.ok(!E.tendance([...s(1)(0), ...s(2)(8), ...s(1)(15)], '2026-01-01', A).hausse); assert.equal(E.tendance([], A, A).cette, null); });
await essai('épaule : même exercice sur deux séances, à montrer au kiné', () => { const s = [{ jour: '2026-03-01' }, { jour: '2026-03-04' }].map(x => ({ ...x, exos: [{ id: 'devassis', sorti: true }] })); assert.deepEqual(E.aMontrer(s, { kine: [], remis: [] }, x => x.jour), ['devassis']); assert.deepEqual(E.aMontrer(s, { kine: [], remis: [{ id: 'devassis', jour: '2026-03-02' }] }, x => x.jour), []); });
await essai('calendrier', () => { const t = fichierCalendrier({ id: 'x', jour: '2026-03-20', heure: '18:30', minutes: 45, titre: 'Dos, biceps' }); assert.match(t, /DTSTART:20260320T183000\r\nDTEND:20260320T191500/); assert.match(t, /SUMMARY:Dos\\, biceps/); });
await essai('dates', () => { assert.equal(dates.ageActuel({ age: 30, ageLe: '2026-03-20' }, '2027-03-19'), 30); assert.equal(dates.ageActuel({ age: 30, ageLe: '2026-03-20' }, '2028-03-20'), 32); assert.equal(dates.sauvegardeEnRetard({ sauvegardeLe: null, creeLe: '2026-03-01' }, '2026-03-16'), 15); assert.equal(dates.sauvegardeEnRetard({ sauvegardeLe: '2026-03-10', creeLe: '2026-01-01' }, '2026-03-16'), 0); assert.equal(dates.nombreSaisi('82,4'), 82.4); assert.equal(dates.nombreSaisi('1e3'), null); assert.equal(W.lundiDe('2026-03-22'), '2026-03-16'); });

/* ---- La protection ---- */
await essai('codes trop faciles refusés', () => { for (const c of ['000000', '123456', '654321', '121212', '123123', '12345', '246802']) assert.ok(refusCode(c, 'chiffres'), c); assert.equal(refusCode('493817', 'chiffres'), ''); assert.ok(refusCode('aaaaaaaa', 'long')); });
await essai('délai après 5 codes faux, qui s\'allonge', () => { assert.deepEqual([4, 5, 6, 7, 8, 9, 50].map(attente), [0, 30, 60, 300, 900, 3600, 3600]); assert.equal(resteAAttendre({ n: 5, depuis: 1000 }, 11000), 20); assert.equal(resteAAttendre({ n: 5, depuis: 50000 }, 0), 30); });
await essai('reverrouillage', () => { const m = 60000, v = x => doitVerrouiller({ quitteA: 0, ...x }); assert.ok(v({ maintenant: 10 * m })); assert.ok(!v({ maintenant: 4 * m })); assert.ok(!v({ maintenant: 10 * m, seance: true })); assert.ok(v({ maintenant: 31 * m, seance: true })); assert.ok(v({ maintenant: 0, delai: 0 })); assert.ok(doitVerrouiller({ quitteA: 5000, maintenant: 1000 })); });
await essai('clé de secours : lisible et relue malgré les confusions', () => { const o = O.hasard(20), t = O.parGroupes(O.enBase32(o)); assert.match(t, /^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/); assert.deepEqual(O.deBase32(t.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l').replace(/-/g, ' ')), o); assert.equal(O.deBase32('U'), null); });
const docs = { schema: { v: 1 }, pesees: [{ jour: A, kg: 72.5 }] }, mdp = 'un long mot de passe';
const fichier = await exporte({ ...docs, encours: { a: 1 } }, mdp), change = (k, v) => JSON.stringify({ ...JSON.parse(fichier), [k]: v });
await essai('sauvegarde : aller-retour, rien de lisible dedans', async () => { assert.deepEqual((await importe(fichier, mdp)).docs, docs); assert.ok(!/72|pesees|2026-03-20/.test(fichier.replace(/"(sel|iv|donnees)":"[^"]*"/g, ''))); });
await essai('sauvegarde : mauvais mot de passe ou fichier modifié, refusé', async () => {
  await assert.rejects(importe(fichier, 'autre'), MauvaisMotDePasse); await assert.rejects(importe(change('tours', 700000), mdp), MauvaisMotDePasse);
  for (const x of ['', '{}', change('tours', 1000), change('tours', 1e9), change('format', 'x'), change('donnees', '<script>')]) await assert.rejects(importe(x, mdp), FichierIllisible);
});
await essai('sauvegarde piégée : champ inconnu, mauvais type ou nombre impossible, refusés', () => {
  for (const d of [{ ...docs, autre: {} }, { ...docs, pesees: [{ jour: A, kg: '<img src=x onerror=alert(1)>' }] }, { ...docs, pesees: [{ jour: A, kg: 9999 }] }, { ...docs, pesees: [{ jour: A, kg: 70, plus: 1 }] }, { ...docs, encours: {} }, JSON.parse('{"schema":{"v":1},"__proto__":{"x":1}}'), { ...docs, 'repas:2026-13': {} }]) assert.throws(() => transforme(d), undefined, JSON.stringify(d));
  assert.throws(() => transforme({ schema: { v: 99 } }), TropRecent);
});
await essai('migration : essayée sur une version suivante', () => { const r = transforme(docs, { schema: 2, migrations: { 2: d => ({ ...d, pesees: [] }) }, controle: x => x }); assert.deepEqual(r, { schema: { v: 2 }, pesees: [] }); assert.equal(docs.pesees.length, 1); });
await essai('chiffrement : même texte, deux résultats ; déplacé ou modifié, refusé', async () => { const k = await C.clesDuMaitre(O.hasard(32)), a = await C.chiffre(k.contenu, O.utf8('abc'), 'x'), b = await C.chiffre(k.contenu, O.utf8('abc'), 'x'); assert.notDeepEqual(a.d, b.d); await assert.rejects(C.dechiffre(k.contenu, a, 'y')); a.d[0] ^= 1; await assert.rejects(C.dechiffre(k.contenu, a, 'x')); await assert.rejects(C.depuisMotDePasse('x', O.hasard(16), 1000)); });

console.log(`${ok} réussis, ${rates} échoués`);
process.exit(rates ? 1 : 0);
