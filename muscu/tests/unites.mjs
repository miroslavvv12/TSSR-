// Tests des calculs et de la protection, sans navigateur : node muscu/tests/unites.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as D from '../js/donnees/donnees.js';
import { CATALOGUE, LISTE_ALIMENTS, LISTE_MOTS, LISTE_COURSES, NUTRITION_COURSES, SUITE, alerteNom } from '../js/donnees/corrections.js';
import { planifie, avecSolidite } from '../js/calculs/suite.js';
import * as T from '../js/calculs/tirage.js';
import { conseille, echecsDeSuite, niveauSuivant } from '../js/calculs/charge.js';
import * as F from '../js/calculs/force.js';
import { dosage, BUTS } from '../js/calculs/objectif.js';
import * as R from '../js/calculs/repartition.js';
import { tableur } from '../js/calculs/tableur.js';
import * as P from '../js/donnees/preferences.js';
import { PLATS, SYNONYMES } from '../js/donnees/plats.js';
import { ALIMENT, aRetenir, comprends, prepareCiqual, cherche } from '../js/calculs/comprendre.js';
import { calcule } from '../js/calculs/nutrition.js';
import * as S from '../js/calculs/seance-en-cours.js';
import * as H from '../js/calculs/seances.js';
import * as W from '../js/calculs/semaine.js';
import * as E from '../js/calculs/epaule.js';
import { fichierCalendrier, fichierChaqueJour } from '../js/calculs/ics.js';
import { prises, eau, eauEnCours } from '../js/calculs/quotidien.js';
import { seanceFaite, planRefait } from '../js/calculs/seance-apres.js';
import * as dates from '../js/calculs/dates.js';
import { refusCode, attente, resteAAttendre } from '../js/securite/codes.js';
import { doitVerrouiller } from '../js/securite/politique-verrou.js';
import * as O from '../js/securite/octets.js';
import * as C from '../js/securite/chiffrement.js';
import { exporte, importe, MauvaisMotDePasse, FichierIllisible } from '../js/stockage/sauvegarde.js';
import { transforme, ramene, formatDe, RETOURS, MIGRATIONS, TropRecent } from '../js/stockage/migrations.js';
import { verifieTout, SCHEMA, DEFAUTS } from '../js/stockage/schema.js';
import { VERSION } from '../js/version.js';
import { bilanSemaine } from '../js/calculs/bilan-semaine.js';

import { menu, remplace } from '../js/calculs/menus.js';
import * as CO from '../js/calculs/courses.js';
import { mesure } from '../js/calculs/depense.js';
import { point, rythmePoids, deQuoi } from '../js/calculs/conseils.js';
import { habitude } from '../js/calculs/habitudes.js';
import { preparation } from '../js/calculs/preparer.js';
import * as EAN from '../js/calculs/ean.js';
import { lis as lisProduit, Introuvable } from '../js/produits.js';
import { resume } from '../js/calculs/resume.js';
import { pdf } from '../js/calculs/pdf.js';

let ok = 0, rates = 0;
const essai = async (nom, f) => { try { await f(); ok++; } catch (e) { rates++; console.log('ÉCHEC', nom, '\n   ', String(e.message).split('\n').slice(0, 12).join('\n    ')); } };
const ctx = (x = {}) => ({ lieu: 'salle', epaules: 'choix', niveau: 0, ...x });
const min = (r, c) => T.total(r.plan, c) / 60;

/* ---- Données ---- */
await essai('nombres annoncés', () => { assert.equal(Object.keys(D.EXOS).length, 146); assert.equal(D.ALIMENTS.length, 104); assert.equal(Object.keys(D.MUSCLES).length, 12); });
await essai('aucun niveau de risque modifié par les corrections', () => { for (const [id, e] of Object.entries(D.EXOS)) for (const k of ['haut', 'bras', 'risque', 'alt']) assert.equal(CATALOGUE[id][k], e[k], id); assert.equal(Object.keys(CATALOGUE).length, 150); for (const [a, b] of [['traction', 'tractionlest'], ['chinup', 'chinuplest'], ['dips', 'dipslest']]) for (const k of ['haut', 'bras', 'risque', 'g', 'tech', 'grand']) assert.deepEqual(CATALOGUE[b][k], CATALOGUE[a][k], b + ' ' + k); });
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
await essai('pectoraux sans accord : 4 exercices doux, 12 min', () => { const c = ctx({ epaules: 'doux' }), r = T.construit({ muscles: ['pecs'] }, c); assert.deepEqual(nivs(r, c), Array(4).fill('bras')); assert.equal(Math.round(min(r, c)), 12); });
await essai('cuisses et fessiers : 8 exercices, 44 min', () => { const r = T.construit({ muscles: ['cuisses', 'fessiers'] }, ctx()); assert.equal(r.plan.length, 8); assert.equal(min(r, ctx()), 44); });
await essai('cuisses et fessiers en 30 min : 5 exercices, 28 min', () => { const r = T.construit({ muscles: ['cuisses', 'fessiers'], minutes: 30 }, ctx()); assert.equal(r.plan.length, 5); assert.equal(Math.round(min(r, ctx())), 28); });
await essai('pectoraux en 45 min : 4 exercices de 3 séries, puis 14 min de cardio', () => { const r = T.construit({ muscles: ['pecs'], minutes: 45 }, ctx()); assert.deepEqual(r.plan.map(p => p.series), [3, 3, 3, 3, 1]); assert.equal(r.plan[4].minutes, 14); assert.equal(T.total(r.plan.slice(0, 4), ctx()) / 60, 31); });
await essai('durée impossible : annoncée, avec moins de muscles', () => { const r = T.construit({ muscles: ['cuisses', 'ischios', 'fessiers', 'mollets'], minutes: 15 }, ctx()); assert.deepEqual(r.avis, [{ genre: 'court', muscles: 4, possible: 2 }]); });
await essai('épaule : l\'utilisateur décide, rien n\'est bloqué', () => {
  const tous = c => new Set(Object.keys(D.MUSCLES).flatMap(m => T.candidats(m, c).map(x => x.id))), risque = Object.keys(CATALOGUE).filter(id => CATALOGUE[id].risque);
  assert.ok(!risque.some(id => tous(ctx({ niveau: 3 })).has(id)), 'jamais proposés sans le demander');
  for (const id of risque) assert.ok(tous(ctx({ autorises: new Set([id]) })).has(id), 'proposé dès que c\'est demandé : ' + id);
  assert.ok(risque.every(id => CATALOGUE[id].lest || tous(ctx({ epaules: 'libre', niveau: 3 })).has(id)), 'tous proposés en mode libre');
  const debutant = tous(ctx({ epaules: 'libre' })); for (const id of ['sdt', 'squatbarre', 'dcouche', 'traction']) assert.ok(!debutant.has(id), id + ' : geste à apprendre avant'); for (const id of ['pompes', 'tirvert', 'lateral', 'dcouchehalt']) assert.ok(debutant.has(id), id);
  const c = ctx(), id = T.sansEpaule('devassis', ['devassis'], c); assert.ok(id && !T.chargeEpaule(CATALOGUE[id]) && CATALOGUE[id].g.includes('pecs'));
});
await essai('charge choisie avant de démarrer : gardée telle quelle', () => {
  const cx = ctx(), infos = { conseil: { kg: 40, r: 15, s: null, raison: 'x' }, derniere: null, record: null }, l = S.ligneSeance({ ...T.ligne('presse', cx), kg: 90, r: 6 }, cx, infos);
  assert.deepEqual([l.cible.kg, l.cible.r, l.conseil.raison], [90, 6, 'Charge choisie par toi.']); assert.equal(S.ligneSeance(T.ligne('presse', cx), cx, infos).cible.kg, 40);
});
await essai('pas assez d\'exercices : dit, et non comblé', () => { const r = T.construit({ muscles: ['dos'] }, ctx({ epaules: 'doux' })); assert.equal(r.plan.length, 2); assert.equal(r.avis[0].genre, 'manque'); });
await essai('les 2 exercices de base reviennent, les autres tournent', () => { const a = T.tire(['cuisses'], ctx()).groupes[0].exos, d = new Map(a.map(x => [x, '2026-01-01'])), b = T.tire(['cuisses'], ctx({ derniers: d })).groupes[0].exos; assert.deepEqual(a.slice(0, 2), b.slice(0, 2)); assert.ok(!b.slice(2).some(x => a.includes(x))); });
await essai('tous les tirages : jamais un exercice interdit, ni doublon, ni dépassement', () => {
  const M = Object.keys(D.MUSCLES); let n = 0;
  for (let bits = 1; bits < 4096; bits += 3) for (const lieu of ['salle', 'maison']) for (const epaules of ['choix', 'doux']) {
    const muscles = M.filter((_, i) => bits >> i & 1), c = ctx({ lieu, epaules, niveau: n % 4, autorises: new Set(n % 5 ? [] : ['planche']) }), minutes = [null, 15, 30, 45, 60, 90][n % 6], r = T.construit({ muscles, minutes, solidite: n % 2 === 0, passages: n }, c); n++;
    assert.equal(new Set(r.plan.map(p => p.id)).size, r.plan.length);
    for (const p of r.plan) { const e = T.exo(p.id, c); assert.ok(!e.risque || c.autorises.has(p.id), p.id); assert.ok(epaules !== 'doux' || !e.haut, p.id); assert.ok(!e.prog && !(lieu === 'maison' && e.salle) && !e.elastique, p.id); }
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
await essai('exercice qui attend son tour : pas de recul si le muscle a travaillé entre-temps', () => {
  const o = (x = {}) => ({ niveau: 0, aujourdhui: A, ...x }), vieux = fois([[20, 15], [20, 15]], { jour: '2026-03-04' }), e = CATALOGUE.legext, kg = (x, y = e) => conseille(y, vieux, o(x)).kg;
  assert.equal(kg(), 15, 'rien depuis 16 jours'); assert.equal(kg({ muscleVu: '2026-03-18' }), 25, 'muscle entretenu'); assert.equal(kg({ muscleVu: '2026-03-08' }), 15, 'muscle arrêté aussi'); assert.equal(kg({ muscleVu: '2026-03-01' }), 15, 'jamais avant la dernière fois');
  const d = CATALOGUE.devassis; assert.equal(kg({ muscleVu: '2026-03-18', prudent: true }, d), 20, 'épaule fragile : même charge'); assert.equal(kg({ muscleVu: '2026-03-18' }, d), 22.5); assert.equal(conseille(d, { ...vieux, sorti: true }, o({ muscleVu: '2026-03-18', prudent: true })).kg, 17.5);
});
await essai('petits muscles de l\'épaule : des répétitions avant une plaque', () => { const e = CATALOGUE.rotelast, c = conseille(e, fois([[2.5, 12], [2.5, 12]]), { niveau: 0, aujourdhui: A }); assert.deepEqual([c.kg, c.r], [2.5, 14]); const d = conseille(e, fois([[2.5, 20], [2.5, 20]], { cible: 20 }), { niveau: 0, aujourdhui: A }); assert.deepEqual([d.kg, d.r], [5, 12]); });
await essai('niveau suivant proposé après 8 séances', () => { const s = n => Array.from({ length: n }, () => ({ niveau: 0, jour: A, avis: ['bien', 'facile'] })); assert.equal(niveauSuivant(s(7), { niveau: 0 }), null); assert.equal(niveauSuivant(s(8), { niveau: 0 }), 1); assert.equal(niveauSuivant(s(9).map(x => ({ ...x, avis: ['dur'] })), { niveau: 0 }), null); assert.equal(niveauSuivant(s(8).map(x => ({ ...x, niveau: 3 })), { niveau: 3 }), null); });

/* ---- Les repas ---- */
const ciqual = prepareCiqual(JSON.parse(readFileSync(new URL('../js/donnees/ciqual.json', import.meta.url))));
const kcal = (p, o = { ciqual }) => Math.round(comprends(p, o).reduce((t, x) => t + (x.kcal || 0), 0));
for (const [p, k] of [['2 œufs, 80 g de pain complet et une pomme', 431], ['un kebab et un coca', 909], ['une demi-pizza', 500], ['200 g de poulet, 150 g de riz, 250 g de haricots verts et 2 cuillères à café d\'huile', 660], ['trois tranches de jambon et un yaourt', 230], ['un bol de trucmuche', 0],
  ['DEUX OEUFS , 80g de pain complet plus une pome', 431], ['cent vingt grammes de riz', 156], ['une banane et demie', 162], ['un avocat', 276], ['1,5 kg de carottes', 570], ['un demi-litre de lait', 230]]) await essai('repas : ' + p, () => { assert.equal(kcal(p), k); assert.equal(kcal(p, {}), k); });
await essai('plats courants : chaque valeur est celle de la table Ciqual, chaque mot mène au bon aliment', () => {
  const t = new Map(ciqual.map(x => [x.t[0], x.t])), vus = new Set();
  for (const [code, nom, kcal, p, g, l, portion, unite, famille, m] of PLATS) {
    const c = t.get(code); assert.ok(c, code); assert.deepEqual([kcal, p, g, l], c.slice(2).map(x => Math.max(0, x)), nom); assert.ok(portion > 0 && unite && famille && !vus.has(code), nom); vus.add(code);
    for (const mot of m.split(',')) { const r = comprends(mot.trim(), { ciqual }); assert.equal(r.length, 1, mot); assert.equal(r[0].aliment?.id, 'cq' + code, mot); }
  }
  for (const [id, l] of Object.entries(SYNONYMES)) for (const mot of l.split(',')) assert.equal(comprends(mot.trim(), { ciqual })[0].aliment?.id, id, mot);
});
for (const [p, ids] of [['un café au lait et deux tartines de beurre', 'cq18151 baguette beurre'], ['3 œufs brouillés', 'cq22502'], ['100g poulet 100g riz', 'pouletcuit rizcuit'], ['deux œufs deux tranches de jambon une pomme', 'oeuf jambon pomme'], ['poulet riz brocolis', 'pouletcuit rizcuit brocoli'], ['pâtes au thon', 'patescuites thon'], ['un menu kebab', 'kebab frites soda'],
  ['deux saucisses', 'cq30780'], ['un couscous', 'cq25152'], ['du pâté et des pâtes', 'cq8211 patescuites'], ['lotte', '?'], ['un tacos', '?'], ['soupe de poisson', '?'], ['steak haché 5% 100g', 'steak5cuit'], ['du beurre', 'beurre'], ['un petit-beurre', 'cq24015'], ['un verre de jus d\'orange', 'jus'], ['une noix de beurre', 'beurre'], ['œufs durs x2', 'cq22010']])
  await essai('phrase : ' + p, () => { for (const c of ids === '?' ? [ciqual] : [ciqual, null]) assert.equal(comprends(p, { ciqual: c }).map(x => x.reconnu ? x.aliment.id : '?').join(' '), ids); });
for (const [p, q] of [['pain 50g', 50], ['trois quarts de pizza', 300], ['0.5 l de lait', 500], ['2 pommes de terre', 240], ['une omelette de 3 œufs', 165], ['une baguette', 250], ['une dose de whey', 30], ['des nuggets', 120], ['2 tranches pain complet', 80], ['un demi avocat', 68], ['1 cs huile', 10]]) await essai('quantité : ' + p, () => assert.equal(comprends(p, { ciqual })[0].q, q));
await essai('calories écrites dans la phrase : reprises telles quelles', () => { for (const [p, k, n] of [['tacos 900 kcal', 900, 'Tacos'], ['un truc à 300 calories', 300, 'Truc'], ['350 kcal', 350, 'Calories saisies']]) { const [x] = comprends(p, { ciqual }); assert.deepEqual([x.kcal, x.aliment, x.nom], [k, null, n]); } });
await essai('mots retenus : compris la fois d\'après, et multipliés', () => {
  const appris = {}, o = { ciqual, appris }, apprend = (p, l) => { const [k, v] = aRetenir(comprends(p, o)[0].memo, { p: 0, g: 0, l: 0, ...l }); appris[k] = v; }, dit = p => { const [x] = comprends(p, o); return [x.nom || x.aliment?.nom, x.q ?? null, x.kcal]; };
  apprend('deux tacos', { a: null, nom: 'Tacos', q: null, kcal: 1800 }); assert.deepEqual(dit('un tacos'), ['Tacos', null, 900]); assert.deepEqual(dit('3 tacos'), ['Tacos', null, 2700]); assert.equal(comprends('200 g de tacos', o)[0].reconnu, false, 'rien d\'inventé pour un poids');
  apprend('un café', { a: 'cafe', nom: 'Café', q: 80, kcal: 2 }); assert.deepEqual(dit('deux cafés').slice(0, 2), ['Café', 160]); assert.equal(comprends('100 ml de café', o)[0].q, 100);
  apprend('2 Bò Bún', { a: null, nom: '2 Bò Bún', q: null, kcal: 1000 }); assert.deepEqual(dit('un bo bun'), ['Bò Bún', null, 500]);
  assert.equal(aRetenir({ cle: '', nb: 1 }, { a: null, nom: 'x', q: null, kcal: 1, p: 0, g: 0, l: 0 }), null); verifieTout({ schema: { v: SCHEMA }, choixAliments: { ...DEFAUTS.choixAliments, mots: appris } });
});
await essai('mot inconnu : question posée', () => { const [x] = comprends('un bol de trucmuche', { ciqual }); assert.equal(x.reconnu, false); assert.equal(x.kcal, undefined); });
await essai('cuit par défaut, cru si choisi', () => { assert.equal(comprends('100 g de riz')[0].aliment.id, 'rizcuit'); assert.equal(comprends('100 g de riz', { cru: { rizcuit: true } })[0].aliment.id, 'riz'); });
await essai('haricots rouges : pas pris pour des haricots verts', () => { for (const c of [ciqual, null]) assert.match(comprends('haricots rouges', { ciqual: c })[0].aliment.nom, /rouge/); });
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
await essai('sorties d\'épaule : rien ne se ferme sans l\'utilisateur, et un exercice mis de côté se reprend', () => {
  const s = neuve(), haut = id => !!CATALOGUE[id].haut; S.epauleSortie(s, t0 + 1000); assert.ok(S.courant(s).passe && S.courant(s).sorti); S.va(s, 1, t0 + 2000); S.epauleSortie(s, t0 + 3000); assert.equal(s.sorties, 2); assert.equal(s.hautFini, false); assert.ok(!s.exos[2].passe);
  S.refait(s, t0 + 4000); assert.equal(S.courant(s).passe, false); assert.equal(S.courant(s).sorti, true); S.arreteHaut(s, haut, t0 + 5000); assert.ok(s.hautFini && s.exos[2].passe);
});
await essai('guidage iso : 6 s, puis 5 fois 10 s et 4 s, en 76 s', () => { assert.equal(S.phaseIso(5999).phase, 'prep'); assert.equal(S.phaseIso(6000).phase, 'tenir'); assert.equal(S.phaseIso(17000).phase, 'pause'); assert.equal(S.phaseIso(75900).fois, 5); assert.equal(S.phaseIso(76000).phase, 'fini'); });
await essai('séance oubliée après 2 heures', () => { const s = neuve(); assert.ok(!S.oubliee(s, t0 + 7199000)); assert.ok(S.oubliee(s, t0 + 7201000)); });
await essai('muscle travaillé : 2 séries du muscle principal', () => { const s = { exos: [{ id: 'presse', bloc: 'exo', series: [{ r: 10 }, { r: 10 }] }, { id: 'legcurl', bloc: 'exo', series: [{ r: 10 }] }, { id: 'paumes', bloc: 'exo', series: [{ s: 50 }, { s: 50 }] }] }; assert.deepEqual(H.musclesTravailles(s, ctx()), ['pecs', 'cuisses']); });
await essai('épaule : hausse deux semaines de suite', () => { const s = n => d => Array.from({ length: n }, () => ({ jour: W.ajouteJours(A, -d) })); assert.ok(E.tendance([...s(3)(0), ...s(2)(8), ...s(1)(15)], '2026-01-01', A).hausse); assert.ok(!E.tendance([...s(1)(0), ...s(2)(8), ...s(1)(15)], '2026-01-01', A).hausse); assert.equal(E.tendance([], A, A).cette, null); });
await essai('épaule : même exercice sur deux séances, à montrer au kiné', () => { const s = [{ jour: '2026-03-01' }, { jour: '2026-03-04' }].map(x => ({ ...x, exos: [{ id: 'devassis', sorti: true }] })); assert.deepEqual(E.aMontrer(s, { kine: [], remis: [] }, x => x.jour), ['devassis']); assert.deepEqual(E.aMontrer(s, { kine: [], remis: [{ id: 'devassis', jour: '2026-03-02' }] }, x => x.jour), []); });
await essai('calendrier', () => { const t = fichierCalendrier({ id: 'x', jour: '2026-03-20', heure: '18:30', minutes: 45, titre: 'Dos, biceps' }); assert.match(t, /DTSTART:20260320T183000\r\nDTEND:20260320T191500/); assert.match(t, /SUMMARY:Dos\\, biceps/); assert.match(t, /TRIGGER:-PT1H/); assert.ok(!t.includes('RRULE'));
  const q = fichierChaqueJour({ jour: '2026-03-20', heure: '08:00', titre: 'À prendre' }); assert.match(q, /DTSTART:20260320T080000\r\nDTEND:20260320T080500\r\nRRULE:FREQ=DAILY/); assert.match(q, /TRIGGER:PT0S/); });
await essai('série légère : la moitié, à la plaque du dessous, jamais plus d\'une par muscle', () => {
  for (const [kg, p, v] of [[10, 2.5, 5], [7.5, 2.5, 2.5], [45, 5, 20], [5, 1, 2], [2.5, 2.5, null], [0, 2.5, null], [null, 5, null], [12.6, 2.1, 6.3]]) assert.equal(F.montee(kg, 15, { p }, 0)[0]?.kg ?? null, v, `${kg} par ${p}`);
  const cx = ctx(), infos = id => ({ conseil: conseille(T.exo(id, cx), undefined, { niveau: 0, aujourdhui: A }), derniere: null, record: null }), e = x => T.exo(x.id, cx);
  const plan = ['presse', 'legext', 'devassis', 'isoext', 'velo'].filter(i => CATALOGUE[i]).map(i => T.ligne(i, cx)), s = S.cree({ id: 's1', plan, muscles: ['cuisses'], lieu: 'salle', niveau: 0, duree: 30, infos, chauffe: { id: 'velo' }, leger: true }, cx, 0);
  const l = S.legere(s, s.exos[0], e(s.exos[0])); assert.ok(l.kg < s.exos[0].cible.kg && l.r <= 10); s.exos[0].leger = true; assert.equal(S.legere(s, s.exos[0], e(s.exos[0])), null);
  for (const x of s.exos.slice(1)) { const y = S.legere(s, x, e(x)); if (x.muscle === s.exos[0].muscle || ['iso', 'temps'].includes(e(x).m)) assert.equal(y, null, x.id); else assert.ok(y, x.id); }
  s.leger = false; assert.equal(S.legere(s, s.exos[2], e(s.exos[2])), null);
});
await essai('échauffement : hors du temps de la séance, et la durée choisie reste entière', () => {
  const cx = ctx(), infos = id => ({ conseil: conseille(T.exo(id, cx), undefined, { niveau: 0, aujourdhui: A }), derniere: null, record: null }), M = 60000;
  const s = S.cree({ id: 's1', plan: ['presse', 'devassis'].map(i => T.ligne(i, cx)), muscles: ['cuisses'], lieu: 'salle', niveau: 0, duree: 30, infos, chauffe: { id: 'velo' }, leger: true }, cx, 0);
  s.effort = { genre: 'chauffe', debut: M }; S.pause(s, 2 * M); S.reprend(s, 4 * M); assert.equal(s.effort.debut, 3 * M); S.finChauffe(s, 8 * M); assert.equal(s.effort, null); assert.equal(S.tempsTotal(s, 9 * M), M); assert.equal(S.resteSeance(s, 9 * M), 29 * M); assert.equal(S.tempsExo(s, s.exos[0], 9 * M), M);
  S.valide(s, { kg: 40, r: 15 }, T.exo('presse', cx), 10 * M); const f = S.termine(s, 11 * M); assert.equal(f.fin - f.debut, 3 * M); verifieTout({ schema: { v: SCHEMA }, ['seances:' + dates.jourDe(new Date(f.debut)).slice(0, 7)]: [f] });
  const z = S.cree({ id: 's2', plan: ['presse', 'devassis'].map(i => T.ligne(i, cx)), muscles: [], lieu: 'salle', niveau: 0, duree: null, infos, chauffe: { id: 'velo' } }, cx, 0); S.epauleSortie(z, 1); assert.equal(z.sorties, 1); assert.ok(!z.exos[0].sorti, 'aucun exercice accusé pendant l\'échauffement');
});
await essai('machine prise : la suivante passe devant, celle-ci revient juste après', () => {
  const cx = ctx(), infos = id => ({ conseil: conseille(T.exo(id, cx), undefined, { niveau: 0, aujourdhui: A }), derniere: null, record: null }), cree = l => S.cree({ id: 's1', plan: l.map(i => T.ligne(i, cx)), muscles: [], lieu: 'salle', niveau: 0, duree: null, infos }, cx, 0), ids = s => s.exos.map(x => x.id).join();
  const s = cree(['presse', 'devassis', 'tirage']); assert.ok(S.reporte(s, 5000)); assert.equal(ids(s), 'devassis,presse,tirage'); assert.equal(s.index, 0); assert.equal(s.exos[1].temps, 5000); s.exos[0].avis = 'bien'; assert.equal(S.suivant(s), 1);
  S.va(s, 1, 6000); s.exos[2].passe = true; assert.equal(S.reporte(s, 7000), false, 'plus rien d\'autre à faire'); assert.equal(ids(s), 'devassis,presse,tirage');
  const z = cree(['presse', 'devassis', 'tirage']); S.va(z, 2, 1); assert.ok(S.reporte(z, 2)); assert.equal(z.index, 0); assert.equal(ids(z), 'presse,devassis,tirage'); z.exos[0].avis = z.exos[1].avis = 'bien'; assert.equal(S.suivant(z), 2, 'elle revient à la fin');
});
await essai('bilan de semaine : moyennes justes, rien d\'inventé', () => {
  const cx = ctx(), t = (j, h) => new Date(`${j}T${h}:00`).getTime(), seance = (j, n) => ({ id: 's' + j.slice(-2), debut: t(j, '10:00'), fin: t(j, '11:00'), pause: 600000, exos: [{ id: 'presse', series: Array(n).fill({ kg: 40, r: 15, s: null }) }, { id: 'velo', series: [{ kg: null, r: null, s: 600 }] }] }), r = (jour, kcal) => ({ jour, repas: { matin: [{ kcal, p: 50, g: 1, l: 1 }], midi: [], gouter: [], soir: [] } });
  const d = { seances: [seance('2026-03-16', 3), seance('2026-03-18', 2), seance('2026-03-10', 4)], sorties: [{ jour: '2026-03-16' }, { jour: '2026-03-17' }, { jour: '2026-03-12' }], pesees: [{ jour: '2026-03-16', kg: 80 }, { jour: '2026-03-18', kg: 79 }], repas: [r('2026-03-16', 2000), r('2026-03-17', 1000), r('2026-03-18', 0), r('2026-03-19', 300)], depuis: '2026-03-11' };
  const b = bilanSemaine(d, '2026-03-16', '2026-03-19', cx), a = bilanSemaine(d, '2026-03-09', '2026-03-19', cx);
  assert.deepEqual([b.seances, b.minutes, b.series, b.sorties, b.kcal, b.proteines, b.joursNotes, b.poids], [2, 100, 5, .5, 1500, 50, 2, 79.5]); assert.equal(a.sorties, 1 / 5); assert.equal(a.kcal, null); assert.equal(a.poids, null); assert.equal(bilanSemaine(d, '2026-03-02', '2026-03-19', cx), null, 'avant la première utilisation');
});
// Les réglages tels qu'ils étaient au format 3, et ce que le format 4 leur ajoute.
const NEUF4 = { but: 'forme', repartition: 'auto', preference: 'machines', maison: [] }, V3 = Object.fromEntries(Object.entries(DEFAUTS.reglages).filter(([k]) => !(k in NEUF4)));
await essai('format 2 : le réglage échauffement arrive, tout le reste est intact', () => {
  const { echauffement, epaules, ...vieux } = V3, avant = { schema: { v: 1 }, reglages: { ...vieux, niveau: 2, prenom: 'Camille' }, pesees: [{ jour: A, kg: 72.5 }] }, apres = transforme(avant);
  assert.equal(echauffement, true); assert.deepEqual(apres, { schema: { v: SCHEMA }, reglages: { ...avant.reglages, ...NEUF4, echauffement: true, epaules: 'choix' }, pesees: avant.pesees }); assert.deepEqual(transforme({ schema: { v: 1 } }), { schema: { v: SCHEMA } }, 'une sauvegarde sans réglages');
});
await essai('format 3 : mots retenus et épaule au choix de l\'utilisateur, avec le chemin du retour', () => {
  const { epaules, ...vieux } = V3, { mots, ...al } = DEFAUTS.choixAliments, profil = { sexe: 'homme', age: 30, ageLe: A, taille: 180, epaule: 'gauche', activite: 1.4, rythme: 0 };
  for (const [epaule, v] of [['gauche', 'choix'], ['aucune', 'libre']]) for (const accordMedical of [true, false]) {
    const avant = { schema: { v: 2 }, profil: { ...profil, epaule }, reglages: { ...vieux, accordMedical }, choixAliments: { ...al, recents: ['oeuf'] } }, apres = transforme(avant);
    assert.equal(apres.reglages.epaules, v); assert.deepEqual(apres.choixAliments, { ...al, recents: ['oeuf'], mots: {} }); assert.deepEqual(ramene(apres, 2), avant);
  }
});
await essai('retour à l\'ancien format : exactement les données d\'avant, et un chemin pour chaque format', () => {
  const { echauffement, epaules, ...vieux } = V3, avant = { schema: { v: 1 }, reglages: { ...vieux, niveau: 2 }, pesees: [{ jour: A, kg: 72.5 }] };
  assert.deepEqual(ramene(transforme(avant), 1), avant); assert.deepEqual(ramene({ schema: { v: 2 } }, 1), { schema: { v: 1 } });
  for (let n = 2; n <= SCHEMA; n++) assert.ok(MIGRATIONS[n] && RETOURS[n], 'format ' + n);
  for (const [v, f] of [['1.0.0', 1], ['1.0.1', 1], ['1.1.0', 2], ['1.1.9', 2], ['1.2.0', 3], ['1.2.9', 3], ['1.3.0', 4], ['1.3.9', 4], ['1.4.0', 5], ['1.4.9', 5], ['1.5.0', 6], ['1.5.9', 6], ['1.6.0', 7], ['1.10.3', 7], ['2.0.0', 7], [VERSION, SCHEMA]]) assert.equal(formatDe(v), f, v);
});
await essai('format 4 : but, répartition, matériel, et des données de la version d\'après ramenées sans erreur', () => {
  const avant = { schema: { v: 3 }, reglages: { ...V3, niveau: 1 }, modeles: [{ id: 'm1', nom: 'Jambes', lieu: 'salle', liste: ['velo:6', 'presse'] }], etat: { creeLe: A, sauvegardeLe: null, depart: 'fini', hausseVue: null, rappelLe: null, plusTard: null, espacerLe: null } }, apres = transforme(avant);
  assert.deepEqual(apres.modeles[0].details, []); assert.equal(apres.etat.nouveautes, null); assert.deepEqual(ramene(apres, 3), avant);
  const neuf = structuredClone(apres), { sexe, ...p } = { sexe: 'homme', age: 30, ageLe: A, taille: 180, epaule: 'aucune', activite: 1.4, rythme: -200 };
  Object.assign(neuf.reglages, { but: 'force', repartition: 'miennes', preference: 'libres', maison: ['barre', 'banc'] }); neuf.etat.depart = 'entrainement'; neuf.etat.nouveautes = '1.3'; neuf.profil = { sexe, ...p }; neuf.choixExos = { ...DEFAUTS.choixExos, machines: { dcouche: { note: '', k: 40, p: null, barre: 15 } } };
  neuf.modeles[0].details = [{ series: null, kg: null, r: null, s: null, repos: null, avec: false }, { series: 5, kg: 80, r: 5, s: null, repos: 180, avec: true }]; neuf['seances:2026-03'] = [{ id: 's1', debut: 1, fin: 2, pause: 0, lieu: 'salle', niveau: 1, but: 'force', note: 'Bien dormi', duree: null, muscles: [], nom: null, exos: [] }]; verifieTout(neuf);
  const r = ramene(neuf, 3); assert.equal(r.profil.rythme, 0); assert.equal(r.etat.depart, 'objectif'); assert.ok(!('note' in r['seances:2026-03'][0]) && !('barre' in r.choixExos.machines.dcouche) && !('but' in r.reglages)); transforme(r);
});
await essai('but : séries, répétitions et repos, sans toucher à ce qui existait', () => {
  const d = (id, x) => { const r = dosage(CATALOGUE[id], x); return [r.series, r.r, r.repos]; };
  D.NIVEAUX.forEach((n, niveau) => { for (const id of ['presse', 'devassis', 'rotelast']) assert.deepEqual(d(id, { niveau }), [n.series, CATALOGUE[id].r ?? n.max, n.repos], id); });
  assert.deepEqual(d('dcouche', { niveau: 2, but: 'force' }), [4, 5, 180]); assert.deepEqual(d('dcouche', { niveau: 0, but: 'force' }), [3, 8, 120]); assert.deepEqual(d('legext', { niveau: 2, but: 'force' }), [3, 10, 90]); assert.deepEqual(d('dcouche', { niveau: 2, but: 'muscle' }), [3, 10, 120]);
  for (const but of Object.keys(BUTS)) for (let niveau = 0; niveau < 4; niveau++) { assert.equal(d('rotelast', { niveau, but })[1], 12, 'petits muscles de l\'épaule : toujours 12 au départ'); assert.equal(d('devassis', { niveau, but, fragile: true })[1], 15, 'épaule à ménager : jamais plus lourd d\'office'); assert.ok(d('sdt', { niveau, but })[1] <= 6); }
});
await essai('charge : facile, objectif changé, trois échecs', () => {
  const e = CATALOGUE.presse, s = (kg, r, n = 3) => Array.from({ length: n }, () => ({ kg, r, s: null })), c = (x, o = {}) => conseille(o.e || e, { jour: A, ...x }, { niveau: 2, aujourdhui: W.ajouteJours(A, 3), reps: 10, ...o });
  assert.equal(c({ series: s(40, 10), avis: 'facile', cible: 10 }).kg, 45); assert.equal(c({ series: s(150, 10), avis: 'facile', cible: 10 }).kg, 165, '10 % au plus'); assert.equal(c({ series: s(150, 10), avis: 'bien', cible: 10 }).kg, 155);
  assert.equal(c({ series: s(100, 10), avis: 'facile', cible: 10 }, { e: CATALOGUE.dcouche }).kg, 105, '5 % au plus en haut'); assert.equal(c({ series: s(20, 10), avis: 'facile', cible: 10 }, { e: CATALOGUE.devassis, prudent: true }).kg, 22.5, 'épaule à ménager : une plaque');
  const f = c({ series: s(100, 10), avis: 'bien', cible: 10 }, { reps: 5, change: true }); assert.deepEqual([f.kg, f.r], [105, 5]); const l = c({ series: s(100, 5), avis: 'bien', cible: 5 }, { reps: 12, change: true }); assert.ok(l.kg <= 80 && l.r === 12, String(l.kg));
  for (const [a, b] of [[12, 10], [15, 12], [10, 8]]) assert.ok(c({ series: s(40, a), avis: 'bien', cible: a }, { reps: b, change: true }).kg >= 40, 'moins de répétitions, jamais moins lourd');
  assert.equal(c({ series: s(100, 8), avis: 'bien', cible: 8 }, { reps: 10 }).r, 8, 'répétitions choisies par l\'utilisateur gardées'); assert.equal(c({ series: s(100, 9), avis: 'dur', cible: 10 }, { echecs: 3 }).kg, 90);
  const h = [[95, 10], [100, 8], [100, 9], [100, 9]].map(([kg, r]) => ({ cible: 10, series: [{ kg, r: 10 }, { kg, r }] })); assert.equal(echecsDeSuite(h), 3); assert.equal(echecsDeSuite([]), 0); assert.equal(echecsDeSuite([...h, { cible: 10, series: [{ kg: 100, r: 10 }] }]), 0);
});
await essai('disques, charge maximale, montée en charge', () => {
  assert.deepEqual(F.disques(82.5, 20), { barre: 20, cote: [25, 5, 1.25], reste: 0 }); assert.deepEqual(F.disques(20, 20).cote, []); assert.equal(F.disques(15, 20), null); assert.equal(F.disques(21, 20).reste, 1);
  for (let kg = 20; kg <= 300; kg += 2.5) { const d = F.disques(kg, 20); assert.equal(20 + 2 * d.cote.reduce((a, b) => a + b, 0) + d.reste, kg); }
  assert.equal(F.maxEstime([{ kg: 100, r: 5 }, { kg: 60, r: 15 }]).kg, 116.5); assert.equal(F.maxEstime([{ kg: 60, r: 15 }]), null, 'plus de 10 répétitions'); assert.equal(F.maxEstime([{ kg: 100, r: 1 }]).kg, 100); assert.equal(F.maxEstime([{ kg: null, r: 5 }]), null);
  const p = { p: 2.5 }; assert.equal(F.montee(40, 10, p, 3).length, 1); assert.deepEqual(F.montee(80, 5, p, 2).map(x => x.kg), [40, 60]); assert.deepEqual(F.montee(120, 5, p, 2).map(x => x.kg), [47.5, 70, 95]); assert.equal(F.montee(120, 5, p, 0).length, 1, 'débutant : une seule'); assert.deepEqual(F.montee(30, 5, { p: 2.5, barre: 20 }, 2).map(x => x.kg), [20], 'jamais moins que la barre'); assert.deepEqual(F.montee(20, 5, { p: 2.5, barre: 20 }, 2), []);
});
await essai('répartition : chaque tour dans l\'ordre, jamais un grand muscle deux jours de suite', () => {
  const tours = n => R.REPARTITIONS[n].tours.map(t => t[0]), noms = (n, faites, jours) => R.repartis(n, faites, jours).map(p => p.tour);
  assert.deepEqual(noms('ppl', [], [1, 2, 3, 5, 6, 7]), [...tours('ppl'), ...tours('ppl')]); assert.deepEqual(noms('hautbas', [], [1, 2, 4, 5]), ['Haut', 'Bas', 'Haut', 'Bas']); assert.deepEqual(noms('corps', [], [1, 2, 3]), ['Corps entier', null, 'Corps entier']); assert.deepEqual(noms('quatre', [], [1, 2, 3, 4]), tours('quatre'));
  assert.deepEqual(noms('ppl', [{ jour: -1, muscles: ['pecs', 'triceps'] }], [1, 2]), ['Tirer', 'Jambes'], 'reprend après la dernière'); assert.equal(R.tourDe(['pecs', 'epaules', 'triceps'], R.REPARTITIONS.ppl.tours), 0); assert.equal(R.tourDe(['cardio'], R.REPARTITIONS.ppl.tours), -1);
  for (const n of ['corps', 'hautbas', 'ppl', 'quatre']) for (const j of [[1, 2, 3, 4, 5, 6, 7], [1, 3, 5], [2, 3, 6]]) { const l = R.repartis(n, [], j); l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (b.jour - a.jour < 2) for (const m of a.muscles) assert.ok(m === 'cardio' || m === 'abdos' || m === 'avantbras' || !b.muscles.includes(m), `${n} ${m}`); })); }
  const m = ['A', 'B', 'C'].map(nom => ({ nom })); assert.equal(R.suivante(m, [{ nom: 'A' }, { nom: null }]).nom, 'B'); assert.equal(R.suivante(m, [{ nom: 'C' }]).nom, 'A'); assert.equal(R.suivante(m, []).nom, 'A'); assert.equal(R.suivante([], []), null);
});
await essai('matériel : préférences à la salle, équipement à la maison, et chaque nom existe', () => {
  for (const [p, l] of Object.entries(P.ORDRE)) for (const [m, ids] of Object.entries(l)) { assert.equal(new Set(ids).size, ids.length, p + m); for (const i of ids) assert.ok(CATALOGUE[i]?.g.includes(m), `${p} ${m} ${i}`); } for (const i of [...Object.keys(P.BARRES), ...P.GRANDS, ...Object.keys(P.BESOINS)]) assert.ok(CATALOGUE[i], i); for (const b of Object.values(P.BESOINS).flat()) assert.ok(P.MATERIEL[b], b);
  const sain = x => ctx({ epaules: 'libre', fragile: false, niveau: 2, ...x }), tete = (m, x) => T.candidats(m, sain(x)).slice(0, 2).map(c => c.id);
  assert.deepEqual(tete('pecs', { preference: 'libres' }), ['dcouche', 'dincline']); assert.deepEqual(tete('cuisses', { preference: 'machines' }), ['presse', 'legext']); assert.ok(!tete('pecs', { preference: 'libres', niveau: 0 }).includes('dcouche'), 'geste technique : pas d\'office à un débutant');
  const maison = maison => T.candidats('pecs', sain({ lieu: 'maison', maison })).map(c => c.id); assert.ok(!maison([]).includes('dcouchehalt')); assert.ok(maison(['halteres', 'banc']).includes('dcouchehalt')); assert.ok(!maison(['halteres']).includes('dcouchehalt')); assert.ok(!maison(['halteres', 'banc', 'barre', 'cage']).includes('pecdeck'));
  assert.deepEqual(T.candidats('pecs', ctx({ fragile: true })).map(c => c.id), T.candidats('pecs', ctx()).map(c => c.id), 'épaule à ménager : ordre doux inchangé');
  for (const but of Object.keys(BUTS)) for (const preference of Object.keys(P.PREFERENCES)) for (let niveau = 0; niveau < 4; niveau++) for (const minutes of [20, 30, 45, 60, 90]) for (const m of [['pecs', 'dos'], ['cuisses', 'ischios', 'fessiers', 'mollets', 'abdos'], ['dos']]) { const cx = sain({ but, preference, niveau }), r = T.construit({ muscles: m, minutes }, cx), court = r.avis.some(a => a.genre === 'court'); assert.ok(r.plan.length && (court || min(r, cx) <= minutes + .01), [but, preference, niveau, minutes, m, min(r, cx)].join(' ')); assert.ok(r.plan.every(p => p.minutes || p.series >= 2)); }
});
await essai('deux par deux : muscles différents, un repos pour deux, moins de temps', () => {
  const cx = ctx({ epaules: 'libre', niveau: 2, but: 'muscle' }), plan = T.construit({ muscles: ['pecs', 'dos'], minutes: null }, cx).plan, l = T.deuxParDeux(plan, cx); assert.equal(l.length, plan.length); assert.ok(T.total(l, cx) < T.total(plan, cx) * .8); assert.equal(T.deuxParDeux(T.construit({ muscles: ['pecs'], minutes: null }, cx).plan, cx), null);
  for (const [i, p] of l.entries()) if (p.avec) { assert.equal(l[i + 1].id, p.avec); assert.notEqual(l[i + 1].muscle, p.muscle); assert.ok(!l[i + 1].avec); } assert.ok(T.melangeSeance(l).every(p => !p.avec));
  const e = id => T.exo(id, cx), s = S.cree({ id: 's1', plan: l.slice(0, 3).map(p => ({ ...p, series: 2 })), muscles: ['pecs', 'dos'], lieu: 'salle', niveau: 2, duree: null, infos: () => ({ conseil: { kg: 20, r: 10, s: null }, derniere: null, record: null }) }, cx, 0), [a, b, c] = s.exos.map(x => x.id), v = t => S.valide(s, { kg: 20, r: 10 }, e(S.courant(s).id), t, e);
  assert.equal(s.exos[0].duo, b); assert.equal(s.exos[1].duo, a); assert.ok(!s.exos[2].duo); v(1); assert.equal(S.courant(s).id, b); assert.equal(s.repos, null); v(2); assert.equal(S.courant(s).id, a); assert.ok(s.repos); v(3); assert.equal(S.courant(s).id, b); v(4); assert.equal(S.courant(s).id, b); assert.ok(s.repos);
  s.exos[1].avis = 'bien'; assert.equal(S.suivant(s), 0, 'l\'avis du premier est demandé ensuite'); s.exos[0].avis = 'bien'; assert.equal(s.exos[S.suivant(s)].id, c); const f = S.termine(s, 5); assert.deepEqual(f.exos.map(x => x.series.length), [2, 2]); assert.equal(f.but, 'muscle'); verifieTout({ schema: { v: SCHEMA }, 'seances:1970-01': [f] });
  const q = S.cree({ id: 's2', plan: l.slice(0, 2).map(p => ({ ...p, series: 2 })), muscles: [], lieu: 'salle', niveau: 2, duree: null, infos: () => ({ conseil: { kg: 20, r: 10, s: null }, derniere: null, record: null }) }, cx, 0); q.exos[1].passe = true; S.valide(q, { kg: 20, r: 10 }, e(a), 1, e); assert.equal(S.courant(q).id, a, 'le second est passé : le premier continue seul'); assert.ok(q.repos);
});
await essai('prendre du poids : petit surplus, et rien de retiré avant 18 ans', () => {
  const x = { sexe: 'homme', poids: 70, taille: 180, age: 25, activite: 1.4 }, c = calcule({ ...x, rythme: -200, but: 'muscle' }); assert.equal(Math.round(c.cible - c.depense), 200); assert.deepEqual(c.proteines.map(Math.round), [112, 140]); assert.equal(c.deficit < 0, true); const j = calcule({ ...x, age: 16, poids: 90, rythme: 500 }); assert.ok(j.jeune && j.cible === j.depense);
});
await essai('tableur : une ligne par série, et aucun texte pris pour une formule', () => {
  const t = tableur([{ debut: new Date(`${A}T10:00:00`).getTime(), nom: '=1+1;"x', note: '-ok\nfin', exos: [{ id: 'presse', avis: 'bien', series: [{ kg: 42.5, r: 12, s: null }, { kg: 42.5, r: 11, s: null }] }] }], ctx()), l = t.trim().split('\r\n'); assert.equal(l.length, 3); assert.equal(l[1], `${A};"'=1+1;""x";Presse à cuisses;1;42,5;12;;Bien;'-ok fin;;`);
});
await essai('dates', () => { assert.equal(dates.ageActuel({ age: 30, ageLe: '2026-03-20' }, '2027-03-19'), 30); assert.equal(dates.ageActuel({ age: 30, ageLe: '2026-03-20' }, '2028-03-20'), 32); assert.equal(dates.sauvegardeEnRetard({ sauvegardeLe: null, creeLe: '2026-03-01' }, '2026-03-16'), 15); assert.equal(dates.sauvegardeEnRetard({ sauvegardeLe: '2026-03-10', creeLe: '2026-01-01' }, '2026-03-16'), 0); assert.equal(dates.nombreSaisi('82,4'), 82.4); assert.equal(dates.nombreSaisi('1e3'), null); assert.equal(W.lundiDe('2026-03-22'), '2026-03-16'); });

/* ---- La protection ---- */
await essai('codes trop faciles refusés', () => { for (const c of ['000000', '123456', '654321', '121212', '123123', '12345', '246802']) assert.ok(refusCode(c, 'chiffres'), c); assert.equal(refusCode('493817', 'chiffres'), ''); assert.ok(refusCode('aaaaaaaa', 'long')); });
await essai('délai après 5 codes faux, qui s\'allonge', () => { assert.deepEqual([4, 5, 6, 7, 8, 9, 50].map(attente), [0, 30, 60, 300, 900, 3600, 3600]); assert.equal(resteAAttendre({ n: 5, depuis: 1000 }, 11000), 20); assert.equal(resteAAttendre({ n: 5, depuis: 50000 }, 0), 30); });
await essai('reverrouillage', () => { const m = 60000, v = x => doitVerrouiller({ quitteA: 0, ...x }); assert.ok(v({ maintenant: 10 * m })); assert.ok(!v({ maintenant: 4 * m })); assert.ok(!v({ maintenant: 10 * m, seance: true })); assert.ok(v({ maintenant: 31 * m, seance: true })); assert.ok(v({ maintenant: 0, delai: 0 })); assert.ok(doitVerrouiller({ quitteA: 5000, maintenant: 1000 })); });
await essai('clé de secours : lisible et relue malgré les confusions', () => { const o = O.hasard(20), t = O.parGroupes(O.enBase32(o)); assert.match(t, /^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/); assert.deepEqual(O.deBase32(t.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'l').replace(/-/g, ' ')), o); assert.equal(O.deBase32('U'), null); });
const docs = { schema: { v: SCHEMA }, pesees: [{ jour: A, kg: 72.5 }] }, mdp = 'un long mot de passe';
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
await essai('migration : essayée sur une version suivante', () => { const r = transforme(docs, { schema: SCHEMA + 1, migrations: { [SCHEMA + 1]: d => ({ ...d, pesees: [] }) }, controle: x => x }); assert.deepEqual(r, { schema: { v: SCHEMA + 1 }, pesees: [] }); assert.equal(docs.pesees.length, 1); });
await essai('chiffrement : même texte, deux résultats ; déplacé ou modifié, refusé', async () => { const k = await C.clesDuMaitre(O.hasard(32)), a = await C.chiffre(k.contenu, O.utf8('abc'), 'x'), b = await C.chiffre(k.contenu, O.utf8('abc'), 'x'); assert.notDeepEqual(a.d, b.d); await assert.rejects(C.dechiffre(k.contenu, a, 'y')); a.d[0] ^= 1; await assert.rejects(C.dechiffre(k.contenu, a, 'x')); await assert.rejects(C.depuisMotDePasse('x', O.hasard(16), 1000)); });

await essai('idées de repas : à moins de 3 % de la cible, sans aliment refusé', () => {
  for (const cible of [1500, 1800, 2100, 2500, 3000]) for (let j = 0; j < 7; j++) { const m = menu(j, cible); assert.ok(Math.abs(m.total.kcal - cible) <= cible * .03, `${j} ${cible} : ${m.total.kcal}`); assert.ok(m.total.p >= 90); for (const r of ['matin', 'midi', 'gouter', 'soir']) for (const x of m[r]) assert.ok(x.g > 0 && x.g <= 700, x.id + ' ' + x.g); }
  const refus = ['poulet', 'colin', 'brocoli', 'oeuf']; for (let j = 0; j < 7; j++) { const m = menu(j, 2000, refus), l = Object.values(m).filter(Array.isArray).flat(); assert.ok(!l.some(x => refus.includes(x.id))); assert.ok(Math.abs(m.total.kcal - 2000) < 80); }
  assert.equal(remplace('riz', new Set()), 'riz'); assert.equal(remplace('riz', new Set(['riz', 'pates'])), 'semoule');
});
await essai('courses : chaque liste tient dans le budget, une fois ajustée', () => {
  let c = null; for (let k = 0; k < 9; k++) { c = CO.neuve(c, '2030-01-07'); const a = CO.ajuste(c.lignes, c.min, c.max); assert.ok(a.tient, `${k} : ${CO.total(a.lignes)}`); assert.equal(c.liste, k % 4); assert.ok(CO.parJour(a.lignes).p >= 95); }
  const cher = CO.semaine(0).map(l => ({ ...l, prix: l.prix * 1.3 })), a = CO.ajuste(cher, 50, 60); assert.ok(a.tient, String(CO.total(a.lignes))); assert.ok(a.lignes.filter(l => l.rayon === 'Légumes' && l.n).length >= 4);
  const n = CO.neuve({ ...c, prix: { 'Œufs': 9.99 }, lignes: [...c.lignes, { rayon: 'Autre', nom: 'Café', format: '', prix: 4, n: 1, coche: true }] }, '2030-01-14'); assert.equal(n.lignes.find(l => l.nom === 'Œufs').prix, 9.99); assert.equal(n.lignes.find(l => l.nom === 'Café').coche, false);
});
await essai('dépense mesurée : juste sur un cas connu, muette sans assez de données', () => {
  const jour = k => W.ajouteJours('2030-03-01', k), jours = Array.from({ length: 27 }, (_, i) => ({ jour: jour(-27 + i), kcal: 2000 + (i % 3 - 1) * 90 })), pesees = Array.from({ length: 14 }, (_, i) => ({ jour: jour(-27 + i * 2), kg: 80 - i * 2 * .05 + (i % 2 ? .2 : -.2) })), m = mesure({ jours, pesees, repos: 1700, aujourdhui: '2030-03-01' });
  assert.ok(m.pret); assert.ok(Math.abs(m.depense - 2385) < 90, String(m.depense)); assert.ok(m.bas < 2385 && m.haut > 2385 && m.haut - m.bas >= 190);
  assert.equal(mesure({ jours: jours.slice(0, 9), pesees, repos: 1700, aujourdhui: '2030-03-01' }).pret, false); assert.equal(mesure({ jours: jours.map(x => ({ ...x, kcal: 600 })), pesees, repos: 1700, aujourdhui: '2030-03-01' }).pret, false); assert.equal(mesure({ jours, pesees: [], repos: 1700, aujourdhui: '2030-03-01' }).pret, false);
});
await essai('code-barres : lu de face, à l\'envers, de biais et bruité ; jamais un faux', () => {
  let g = 11; const al = () => (g = g * 16807 % 2147483647) / 2147483647, W2 = 960; let bon = 0, essais = 0;
  for (const c of ['3017620422003', '5449000000996', '4006381333931', '96385074']) for (const large of [300, 420, 640]) for (let k = 0; k < 12; k++) {
    const b = EAN.barres(c), l = new Uint8Array(W2), x0 = (W2 - large) / 2 + al() * 9; for (let x = 0; x < W2; x++) { let v = 0; for (let s = 0; s < 8; s++) { const i = Math.floor((x + s / 8 - x0) / large * b.length); v += b[i] === '1' ? 45 : 205; } l[x] = Math.max(0, Math.min(255, v / 8 + (x / W2 - .5) * 80 + (al() - .5) * 18)); } if (k % 2) l.reverse();
    const r = EAN.lisLigne(l); essais++; if (r) assert.equal(r, c); if (r === c) bon++;
  }
  assert.ok(bon / essais > .95, `${bon} sur ${essais}`); for (let k = 0; k < 1500; k++) { let v = 200; const l = Uint8Array.from({ length: 640 }, () => al() < .25 ? v = al() * 255 : v); assert.equal(EAN.lisLigne(l), null); }
  assert.ok(EAN.codeValable('3017620422003')); assert.ok(!EAN.codeValable('3017620422004')); assert.ok(!EAN.codeValable('12a'));
});
await essai('produit reçu d\'internet : relu champ par champ, rien d\'inventé', () => {
  const p = lisProduit({ product: { product_name_fr: '<img src=x>\u0000 Muesli ', brands: 'Marque, Autre', serving_quantity: '45', nutriments: { 'energy-kcal_100g': 372.04, proteins_100g: '9.5', carbohydrates_100g: 1e9, fat_100g: -4, autre: 5 } } }, '3017620422003');
  assert.deepEqual(p, { code: '3017620422003', nom: '<img src=x> Muesli, Marque', kcal: 372, p: 9.5, g: null, l: null, portion: 45, unite: 'portion' });
  assert.equal(lisProduit({ product: { nutriments: { energy_100g: 1000 } } }, '1').kcal, 239); assert.equal(lisProduit({ product: {} }, '1').kcal, null); for (const x of [null, {}, { product: 'x' }, []]) assert.throws(() => lisProduit(x, '1'), Introuvable);
});
await essai('résumé médical : compte juste, et un PDF lisible', () => {
  const t = Date.UTC(2030, 2, 1, 17), s = { id: 's1', debut: t, fin: t + 3e6, pause: 0, lieu: 'salle', niveau: 0, duree: 45, muscles: ['dos'], nom: null, exos: [{ id: 'rowassis', bloc: 'exo', temps: 1, avis: 'bien', sorti: true, cible: 15, series: [{ kg: 20, r: 12, s: null, fin: t + 5e5 }] }, { id: 'presse', bloc: 'exo', temps: 1, avis: 'bien', sorti: false, cible: 15, series: [{ kg: 40, r: 12, s: null, fin: t + 9e5 }] }] };
  const existe = Object.hasOwn(CATALOGUE, 'rowassis') ? 'rowassis' : Object.keys(CATALOGUE).find(k => CATALOGUE[k].g[0] === 'dos' && CATALOGUE[k].m === 'kg'); s.exos[0].id = existe;
  const sorties = [{ id: 'a', jour: '2030-03-01', heure: '18:00', exo: existe, seance: 's1', rentree: true }, { id: 'b', jour: '2030-02-20', heure: '09:00', exo: null, seance: null, rentree: false }, { id: 'c', jour: '2029-01-01', heure: '09:00', exo: null, seance: null, rentree: true }], r = resume({ seances: [s], sorties, profil: { epaule: 'aucune' }, choix: { kine: [], autorises: [] }, depuis: '2029-01-01', de: '2030-02-02', a: '2030-03-01' }, { perso: {} });
  assert.equal(r.total, 2); assert.equal(r.horsSeance, 1); assert.equal(r.jamais, 1); assert.equal(r.jours.length, 28); assert.equal(r.semaines.length, 4); assert.equal(r.semaines.reduce((x, y) => x + y.n, 0), 2); assert.deepEqual(r.exos.map(x => x.id), [existe]); assert.equal(r.exos[0].sorties, 1);
  const o = pdf('Essai é'), f = o.page().texte('Été (à 20 €) \\').fin(); assert.ok(f instanceof Uint8Array); const txt = Buffer.from(f).toString('latin1'); assert.ok(txt.startsWith('%PDF-1.4')); assert.ok(txt.trimEnd().endsWith('%%EOF')); const x = +/startxref\n(\d+)/.exec(txt)[1]; assert.ok(txt.slice(x).startsWith('xref'));
});
await essai('corps 3D : pendant tout le geste, rien ne se retourne, ne se déboîte ni ne traverse le corps', async () => {
  const { controle } = await import('./corps.mjs'); assert.deepEqual(controle(), []);
});
await essai('corps 3D : aucun avant-bras tordu au-delà du possible, aucun demi-tour pendant un geste', async () => {
  const M = await import('../js/trois/maths.js'), { N } = await import('../js/trois/squelette.js'), { GESTES, image } = await import('../js/trois/gestes.js'), mal = [];
  const angle = (a, b) => { const z = M.sens(a, [0, 0, 1]); return Math.atan2(M.scal(z, M.sens(b, [1, 0, 0])), M.scal(z, M.sens(b, [0, 0, 1]))) * 180 / Math.PI; };
  for (const id in GESTES) for (const c of ['G', 'D']) { let avant; for (let i = 0; i <= 20; i++) { const { W } = image(id, i / 20), t = angle(W[N['manche' + c]], W[N['avant' + c]]); if (Math.abs(t) > 100) mal.push(`${id} ${c} : ${Math.round(t)}°`); if (avant !== undefined && Math.abs((t - avant + 540) % 360 - 180) > 25) mal.push(`${id} ${c} : saut`); avant = t; for (const o of W) if (!o.every(Number.isFinite)) mal.push(id + ' : nombre impossible'); } }
  assert.deepEqual([...new Set(mal)], []);
});

/* ---- Version 1.4 ---- */
await essai('exercices lestés : jamais d\'office, puis à la place de l\'autre', () => {
  const c = x => ctx({ epaules: 'libre', niveau: 3, preference: 'libres', ...x }), dos = x => T.candidats('dos', c(x)).map(y => y.id);
  assert.ok(!dos().includes('tractionlest') && dos()[0] === 'traction'); const d = dos({ derniers: new Map([['traction', '2026-03-01'], ['tractionlest', '2026-03-08']]) }); assert.equal(d[0], 'tractionlest'); assert.ok(!d.includes('traction'));
  const e = dos({ derniers: new Map([['traction', '2026-03-09'], ['tractionlest', '2026-03-08']]) }); assert.equal(e[0], 'traction'); assert.ok(e.includes('tractionlest')); assert.ok(!T.candidats('dos', c({ epaules: 'choix', derniers: new Map([['tractionlest', '2026-03-08']]) })).some(x => x.id === 'tractionlest'), 'même règle d\'épaule que sans lest');
});
await essai('exercices lestés : le poids du corps compte dans le maximum estimé', () => {
  const s = [{ kg: 10, r: 5 }], m = F.maxEstime(s, 70); assert.ok(Math.abs(m.kg - (F.estime(80, 5) - 70)) <= .25); assert.ok(F.maxEstime([{ kg: 0, r: 8 }], 70).kg > 0); assert.equal(F.maxEstime([{ kg: 0, r: 8 }]), null);
  assert.ok(F.chargePour(m.kg, 1, 5, 2.5, 70) <= 10 && F.chargePour(m.kg, 1, 5, 2.5, 70) >= 5); assert.equal(F.chargePour(2.5, 3, 12, 2.5, 70), 0, 'jamais moins que rien'); assert.deepEqual(F.montee(20, 6, CATALOGUE.dipslest, 2), [{ kg: 0, r: 5 }]); assert.deepEqual(F.montee(0, 6, CATALOGUE.dipslest, 2), []);
});
await essai('sans charge : au maximum utile, l\'appli le dit', () => {
  const c = (r, o = {}) => conseille(CATALOGUE.traction, { jour: A, avis: 'bien', series: [{ kg: null, r, s: null }, { kg: null, r, s: null }], cible: r }, { niveau: 2, aujourdhui: W.ajouteJours(A, 3), reps: 8, ...o });
  assert.ok(!c(8, { plafond: 10 }).auMax); assert.equal(c(8, { plafond: 10 }).r, 10); assert.ok(c(10, { plafond: 10 }).auMax); assert.equal(c(10, { plafond: 10 }).r, 10); assert.ok(!c(10).auMax); assert.ok(c(20).auMax); for (const [a, b] of Object.entries(SUITE)) assert.ok(CATALOGUE[a] && CATALOGUE[b] && CATALOGUE[a].g[0] === CATALOGUE[b].g[0], a);
});
await essai('chaque jour : une ligne du journal ne sert qu\'à une prise', () => {
  const l = [{ id: 'q1', a: 'whey', repas: 'matin' }, { id: 'q2', a: 'whey', repas: 'gouter' }, { id: 'q3', a: 'creatine', repas: 'matin' }], vide = { matin: [], midi: [], gouter: [], soir: [] }, ou = j => prises(l, { ...vide, ...j }).map(p => p.note?.repas ?? null);
  assert.deepEqual(ou({}), [null, null, null]); assert.deepEqual(ou({ gouter: [{ id: 'a', a: 'whey' }] }), [null, 'gouter', null]); assert.deepEqual(ou({ soir: [{ id: 'a', a: 'whey' }], matin: [{ id: 'b', a: 'creatine' }, { id: 'c', a: null }] }), ['soir', null, 'matin']);
  const p = prises(l, { ...vide, midi: [{ id: 'a', a: 'whey' }, { id: 'b', a: 'whey' }, { id: 'c', a: 'whey' }] }); assert.notEqual(p[0].note.ligne.id, p[1].note.ligne.id);
});
await essai('créatine : quatre semaines où la balance ne compte pas', () => {
  const l = [{ genre: 'creatine', depuis: '2026-03-01' }]; assert.deepEqual(eau(l), { de: '2026-03-01', a: '2026-03-29' }); assert.equal(eau([{ genre: 'creatine', depuis: null }]), null); assert.equal(eauEnCours(l, '2026-03-28').jour, 28); assert.equal(eauEnCours(l, '2026-03-29'), null); assert.equal(eauEnCours(l, '2026-02-28'), null);
  // Poids stable, puis un kilo et demi d'eau : sans la mise à l'écart, la dépense mesurée serait bien trop basse.
  const jour = k => W.ajouteJours('2030-03-01', k), jours = Array.from({ length: 27 }, (_, i) => ({ jour: jour(-27 + i), kcal: 2200 })), pesees = Array.from({ length: 14 }, (_, i) => ({ jour: jour(-27 + i * 2), kg: 80 + Math.min(1.5, i * .15) })), de = jour(-27), q = o => mesure({ jours, pesees, repos: 1700, aujourdhui: '2030-03-01', ...o });
  assert.ok(q({}).depense < 1900); assert.equal(q({ horsEau: eau([{ genre: 'creatine', depuis: de }]) }).pret, false); assert.equal(q({ horsEau: eau([{ genre: 'creatine', depuis: jour(-60) }]) }).depense, q({}).depense);
});
await essai('idées de repas : la protéine en poudre remplace de la viande, sans dépasser la cible', () => {
  const al = ALIMENT.get('wheynut'), chaque = [{ id: 'wheynut', g: 30, repas: 'gouter', fixe: al }, { id: 'creatine', g: 3, repas: 'matin', fixe: ALIMENT.get('creatine') }];
  for (const cible of [1500, 1800, 2100, 2500, 3000]) for (let j = 0; j < 7; j++) { const sans = menu(j, cible), m = menu(j, cible, [], { chaque, proteines: 130 }), f = m.gouter.find(x => x.fixe); assert.equal(f.g, 30); assert.equal(m.matin.find(x => x.id === 'creatine').g, 3); assert.ok(Math.abs(m.total.kcal - cible) <= cible * .04, `${j} ${cible} : ${m.total.kcal}`); assert.ok(m.total.p >= 90); assert.ok(m.total.p <= Math.max(145, sans.total.p + 8), `${j} ${cible} : ${Math.round(m.total.p)} g contre ${Math.round(sans.total.p)}`); }
});
await essai('compléments : compris quand on les écrit, calories cohérentes', () => {
  const C = id => ALIMENT.get(id); for (const id of ['wheynut', 'wheymp']) { const a = C(id); assert.ok(Math.abs(a.p * 4 + a.g * 4 + a.l * 9 - a.kcal) < 8, id); }
  for (const [t, id, q] of [['30 g de whey nutrimuscle', 'wheynut', 30], ['une dose de myprotein', 'wheymp', 25], ['3 g de créatine', 'creatine', 3], ['un shaker de protéines', 'whey', 30]]) { const l = comprends(t); assert.equal(l.length, 1, t); assert.deepEqual([l[0].aliment?.id, l[0].q], [id, q], t); }
});
await essai('format 5 : prises de chaque jour, et retour sans perdre un exercice ni un aliment', () => {
  const v4 = { ...DEFAUTS }; delete v4.endurance; delete v4.quotidien; delete v4.encours; delete v4.courses; const ligneR = { id: 'l1', a: 'creatine', nom: 'Créatine', q: 3, kcal: 0, p: 0, g: 0, l: 0 }, avant = { schema: { v: 4 }, ...v4 }, apres = transforme(avant); assert.deepEqual(ramene(apres, 4), avant);
  const neuf = { ...structuredClone(apres), quotidien: [{ id: 'q1', a: 'wheynut', genre: 'proteine', q: 30, repas: 'gouter', depuis: null }], 'repas:2026-03': { '2026-03-02': { matin: [ligneR], midi: [], gouter: [], soir: [] } }, 'seances:2026-03': [{ id: 's1', debut: Date.UTC(2026, 2, 2), fin: Date.UTC(2026, 2, 2) + 1, pause: 0, lieu: 'salle', niveau: 1, but: null, note: null, duree: null, muscles: [], nom: null, endurance: null, exos: [{ id: 'dipslest', bloc: 'exo', temps: 1, avis: null, sorti: false, cible: 8, series: [{ kg: 5, r: 8, s: null, fin: 1 }] }] }] }; verifieTout(neuf);
  const r = ramene(neuf, 4); assert.ok(!('quotidien' in r)); assert.deepEqual(Object.keys(r.exosPerso), ['dipslest']); assert.deepEqual(r.alimentsPerso.map(a => a.id), ['creatine']);
  const encore = transforme(r); assert.deepEqual(encore.exosPerso, {}); assert.deepEqual(encore.alimentsPerso, []); assert.deepEqual(encore['seances:2026-03'], neuf['seances:2026-03']); assert.deepEqual(ramene(r, 1).schema, { v: 1 });
});
await essai('séance ajoutée après coup : valable, à la bonne durée, et refaite à l\'identique', () => {
  for (const but of ['forme', 'force']) for (const muscles of [['pecs', 'dos'], ['cuisses', 'abdos'], ['epaules'], ['cardio']]) {
    const cx = ctx({ but }), infos = id => ({ conseil: conseille(T.exo(id, cx), undefined, { niveau: 0, aujourdhui: A }), derniere: null, record: null }), plan = T.construit({ muscles, minutes: 45, solidite: true }, cx).plan, debut = Date.UTC(2026, 2, 2, 17), s = seanceFaite({ id: 's1', plan, debut, minutes: 50, muscles, lieu: 'salle', infos }, cx);
    verifieTout({ schema: { v: SCHEMA }, 'seances:2026-03': [s] }); assert.equal(s.fin - s.debut, 50 * 60000); assert.ok(Math.abs(s.exos.reduce((t, x) => t + x.temps, 0) - 50 * 60000) < 50); assert.ok(s.exos.every(x => x.series.length && x.series.at(-1).fin <= s.fin + 5 && x.series.every(z => (z.r ?? 0) > 0 || (z.s ?? 0) > 0)), muscles.join());
    const q = planRefait(s, cx); assert.deepEqual(q.map(p => [p.id, p.bloc, p.series, p.minutes]), plan.map(p => [p.id, p.bloc, p.series, p.minutes]));
  }
  assert.deepEqual(planRefait({ exos: [{ id: 'inconnu', bloc: 'exo', series: [{ r: 3 }] }, { id: 'presse', bloc: 'exo', series: [] }] }, ctx()), []);
});
await essai('point de la semaine : chaque conseil sort quand il le faut, et seulement alors', () => {
  const auj = '2030-03-29', j = k => W.ajouteJours(auj, -k), c = { repos: 1700, affichee: 2000, proteines: [110, 125], deficit: 300 }, cx = ctx();
  const jourDe = (k, kcal, p) => ({ jour: j(k), repas: { matin: [], midi: [{ a: 'poulet', kcal, p, g: 0, l: 0 }], gouter: [], soir: [] } }), repas = (n, kcal, p) => Array.from({ length: n }, (_, i) => jourDe(i + 1, kcal, p));
  const seance = (k, ids = ['presse', 'legcurl', 'tirage', 'devassis', 'legext', 'crunch', 'pont', 'scaption', 'rameur1'], kg = 30) => { const t = +new Date(j(k) + 'T18:00'); return { id: 's' + k, debut: t, fin: t + 3e6, pause: 0, niveau: 1, exos: ids.filter(i => CATALOGUE[i]).map(id => ({ id, bloc: 'exo', temps: 6e5, avis: 'bien', sorti: false, cible: 10, series: [1, 2, 3].map(() => ({ kg, r: 10, s: null, fin: t })) })) }; };
  const pesees = (pente, n = 12, bruit = .2) => Array.from({ length: n }, (_, i) => ({ jour: j(27 - i * 2), kg: 80 + pente * i * 2 / 7 + (i % 2 ? bruit : -bruit) })), seances = [seance(9), seance(5), seance(2)];
  const base = { aujourdhui: auj, depuis: j(60), ctx: cx, seances, sorties: [], fragile: false, objectif: null, pesees: pesees(-.4), repas: repas(7, 1950, 118), cible: c, rythme: 300, horsEau: null, quotidien: [], refuses: [] }, id = o => point({ ...base, ...o })?.change?.id ?? null;
  assert.equal(id({}), null); assert.ok(point(base).bien.length >= 3, point(base).bien.join()); assert.equal(point({ ...base, depuis: j(5) }), null);
  assert.equal(point({ ...base, seances: [], repas: [], pesees: [], depuis: j(10) }).change.id, 'debut');
  assert.equal(id({ repas: repas(6, 1400, 118) }), 'peu'); assert.equal(id({ repas: repas(6, 800, 60) }), 'journal'); assert.equal(id({ repas: repas(2, 1950, 118) }), 'journal'); assert.equal(id({ repas: [] }), null, 'qui ne note pas ses repas n\'est pas relancé');
  assert.equal(id({ pesees: pesees(-1.3) }), 'vite'); assert.equal(id({ pesees: pesees(-1.3), horsEau: { de: j(28), a: j(0) } }), null); assert.equal(id({ pesees: pesees(-.75) }), null, 'sous 1 % du poids'); assert.notEqual(id({ pesees: pesees(-1.1, 6, 1.5) }), 'vite', 'trop peu sûr');
  assert.equal(id({ pesees: pesees(0) }), 'plateau'); assert.equal(id({ pesees: pesees(0), rythme: 0 }), null); assert.equal(id({ pesees: pesees(.9), rythme: -200 }), 'prise'); assert.equal(id({ pesees: pesees(.25), rythme: -200 }), null);
  assert.equal(id({ seances: [seance(20), seance(12)] }), 'seance'); assert.match(point({ ...base, seances: [seance(12)] }).change.texte, /12 jours.*baissé/); assert.match(point({ ...base, seances: [seance(8)] }).change.texte, /pas bougé/);
  assert.equal(id({ repas: repas(6, 1950, 80) }), 'proteines'); assert.match(point({ ...base, repas: repas(6, 1950, 80) }).change.texte, /30 g.*130 g de poulet, poids cru/); assert.match(point({ ...base, repas: repas(6, 1950, 80), quotidien: [{ id: 'q1', a: 'wheynut', genre: 'proteine', q: 30, repas: 'gouter' }] }).change.texte, /0 jour sur 6/);
  const m = point({ ...base, seances: [seance(9, ['presse']), seance(5, ['presse']), seance(2, ['legcurl', 'presse'])] }).change; assert.equal(m.id, 'muscles'); assert.ok(m.muscles.includes('dos') && !m.muscles.includes('cuisses'));
  assert.equal(id({ pesees: [{ jour: j(15), kg: 80 }] }), 'pesee'); assert.equal(id({ sorties: [15, 8, 9, 1, 2, 3].map(k => ({ jour: j(k) })) }), 'epaule');
  assert.ok(point({ ...base, seances: [seance(9), seance(2, undefined, 35)] }).bien.some(x => /Plus lourd/.test(x))); assert.equal(deQuoi(30, ['poulet', 'colin']), '400 g de fromage blanc'); assert.equal(deQuoi(14, ['poulet', 'colin', 'fb3']), '2 œufs'); assert.equal(rythmePoids(pesees(-.4).slice(0, 4), auj), null);
});
await essai('point de la semaine : jamais de trou ni de calcul impossible, quelles que soient les données', () => {
  let g = 7; const al = n => { g = g * 16807 % 2147483647; return g % n; }, auj = '2030-03-29', j = k => W.ajouteJours(auj, -k), ids = Object.keys(CATALOGUE);
  for (let i = 0; i < 1500; i++) {
    const seances = Array.from({ length: al(8) }, () => al(30)).sort((a, b) => b - a).map((k, n) => { const t = +new Date(j(k) + 'T18:00'); return { id: 's' + n, debut: t, fin: t + 1e6, pause: 0, niveau: 0, exos: Array.from({ length: al(6) }, () => ({ id: ids[al(ids.length)], bloc: 'exo', temps: 0, avis: null, sorti: false, cible: null, series: Array.from({ length: al(4) }, () => ({ kg: al(2) ? al(80) : null, r: al(15) || null, s: null, fin: t })) })) }; });
    const r = point({ aujourdhui: auj, depuis: j(al(40)), ctx: ctx({ epaules: ['libre', 'choix', 'doux'][al(3)], lieu: al(2) ? 'salle' : 'maison' }), seances, sorties: Array.from({ length: al(9) }, () => ({ jour: j(al(25)) })), fragile: !!al(2), objectif: al(2) ? 3 : null, pesees: Array.from({ length: al(14) }, (_, n) => ({ jour: j(n * 2), kg: 70 + al(60) / 10 })), repas: Array.from({ length: al(28) }, (_, n) => ({ jour: j(n), repas: { matin: [], midi: al(4) ? [{ a: 'riz', kcal: al(3000), p: al(150), g: 0, l: 0 }] : [], gouter: [], soir: [] } })), cible: al(4) ? { repos: 1600, affichee: 1900, proteines: [100, 120], deficit: al(2) * 300 } : null, rythme: [-200, 0, 300, 500][al(4)], horsEau: null, quotidien: [], refuses: al(2) ? ['poulet'] : [] });
    if (!r) continue; const t = JSON.stringify(r); assert.doesNotMatch(t, /undefined|NaN|null g|Infinity|,,/); assert.ok(r.bien.length <= 4); if (r.change) assert.ok(r.change.titre && r.change.texte && r.change.vers && r.change.bouton, t);
  }
});

await essai('finir ma journée : ce qui est mangé compte, le reste tient dans la cible', () => {
  const k = (kcal, p) => ({ kcal, p, g: 0, l: 0 }); let n = 0;
  for (let j = 0; j < 7; j++) for (const cible of [1700, 2100, 2600]) for (const [f, large] of [[{ matin: k(cible * .2, 20) }, 0], [{ matin: k(cible * .2, 20), midi: k(cible * .35, 45) }, 0], [{ matin: k(cible * .2, 20), midi: k(cible * .35, 45), gouter: k(cible * .1, 10) }, 0], [{ midi: k(cible * .9, 60) }, 1]]) {
    const m = menu(j, cible, [], { faits: f, mini: 100, proteines: 130 }), eu = Object.values(f).reduce((t, x) => t + x.kcal, 0), reste = ['matin', 'midi', 'gouter', 'soir'].filter(r => !f[r]);
    for (const r of Object.keys(f)) assert.deepEqual(m[r], []); for (const r of reste) assert.ok(m[r].length, r); assert.ok(m.total.kcal > eu);
    if (!large) { assert.ok(m.total.kcal <= cible * 1.05, `${j} ${cible} ${reste} ${m.total.kcal}`); n++; }
  } assert.equal(n, 63);
  const tout = { matin: k(400, 20), midi: k(600, 40), gouter: k(200, 10), soir: k(700, 40) }, m = menu(1, 2000, [], { faits: tout, chaque: [{ id: 'wheynut', g: 30, repas: 'gouter', fixe: ALIMENT.get('wheynut') }] }); assert.ok(m.total.kcal > 1990 && m.total.kcal < 2040); assert.equal(m.gouter.length, 1);
  // Pour quelqu'un de lourd, les protéines montent sans que les calories suivent.
  for (let j = 0; j < 7; j++) { const a = menu(j, 2400), b = menu(j, 2400, [], { mini: 185, proteines: 230 }); assert.ok(b.total.p > a.total.p + 10, `${j} : ${a.total.p} ${b.total.p}`); assert.ok(b.total.kcal <= 2400 * 1.035, String(b.total.kcal)); }
});
await essai('comment préparer : chaque aliment proposé a son étape, une durée crédible, jamais de trou', () => {
  const ids = [...new Set(Object.values(D.MENU).flatMap(x => Object.values(x).flatMap(r => Object.keys(r))))], tous = new Set(); for (const id of ids) { tous.add(id); for (const r of [[], ['poulet'], ['poulet', 'dinde'], ['riz'], ['riz', 'pates'], ['riz', 'pates', 'semoule'], ['pdt'], ['lentilles'], ['fb3'], ['fb3', 'skyr'], ['oeuf'], ['colin'], ['sardines', 'thon'], ['hv'], ['amande'], ['pomme'], ['banane', 'pomme'], ['colin', 'cabillaud', 'poulet']]) { const x = remplace(id, new Set(r)); if (x) tous.add(x); } }
  assert.ok(tous.size > 25); for (const id of tous) { const p = preparation([{ id, g: 100 }, { id: 'fb3', g: 100 }]); assert.ok(p.etapes.length >= 1 && p.minutes >= 5 && p.minutes <= 30, id); const dit = p.etapes.join(' ').toLowerCase(), mots = (['colin', 'cabillaud'].includes(id) ? 'poisson' : ALIMENT.get(id).nom.toLowerCase()).split(/[^a-zà-ÿœ]+/).filter(x => x.length > 2).map(x => x.replace(/s$/, '')); assert.ok(mots.some(x => dit.includes(x)), id + ' : ' + dit); }
  for (let j = 0; j < 7; j++) for (const r of ['matin', 'midi', 'gouter', 'soir']) { const p = preparation(menu(j, 2000)[r]); assert.ok(p); assert.doesNotMatch(p.etapes.join(' '), /undefined|null/); } assert.equal(preparation([]), null);
});
await essai('comme d\'habitude : le repas le plus remis, sinon la veille, jamais ce qui est noté à part', () => {
  const l = (a, q = 50) => ({ id: 'l' + a, a, nom: a, q, kcal: 100, p: 1, g: 1, l: 1 }), vide = { matin: [], midi: [], gouter: [], soir: [] }, jn = {}, lis = j => jn[j] || vide, j = k => W.ajouteJours('2030-03-29', -k);
  assert.equal(habitude(lis, j(0), 'matin'), null); jn[j(1)] = { ...vide, matin: [l('oeuf')] }; assert.equal(habitude(lis, j(0), 'matin').fois, 1); jn[j(2)] = { ...vide, matin: [l('avoine', 60), l('fb3')] }; jn[j(5)] = { ...vide, matin: [l('fb3', 200), l('avoine', 40), l('creatine')] };
  const r = habitude(lis, j(0), 'matin', ['creatine']); assert.equal(r.fois, 2); assert.equal(r.lignes[0].q, 60, 'les dernières quantités'); assert.equal(habitude(lis, j(0), 'midi'), null); assert.equal(habitude(lis, j(-3), 'midi'), null);
  delete jn[j(1)]; delete jn[j(2)]; assert.equal(habitude(lis, j(0), 'matin'), null, 'une seule fois, il y a longtemps'); jn[j(1)] = { ...vide, matin: [l('creatine')] }; assert.equal(habitude(lis, j(0), 'matin', ['creatine']), null);
});

/* ---- Course et vélo ---- */
const EN = await import('../js/calculs/endurance.js'), TR = await import('../js/calculs/trace.js'), DE = await import('../js/donnees/endurance.js');
const sortie = (jour, min, plus = {}) => { const s = EN.seanceDe({ id: 's' + jour.replaceAll('-', '') + (plus.n || ''), sport: 'course', genre: 'facile', exo: 'courir', debut: +new Date(jour + 'T18:00'), ...plus }, { s: min * 60, ...plus }); return s; };
await essai('programme pour débuter : la part de course monte à chaque palier, et chaque étape s\'enchaîne', () => {
  let avant = 0; for (let p = 0; p < DE.PALIERS.length; p++) { const l = EN.etapes('course', { genre: 'debut', palier: p }), c = EN.forte(l); assert.ok(!p || c > avant || p === 8 && c === avant, 'palier ' + p); avant = c; assert.ok(EN.duree(l) >= 1800 && EN.duree(l) <= 2400); l.forEach((x, i) => assert.ok(!i || x.g !== l[i - 1].g, `palier ${p} : deux étapes pareilles de suite`)); }
  assert.equal(EN.forte(EN.etapes('course', { genre: 'debut', palier: 10 })), 1800);
});
await essai('chaque séance, à chaque niveau : durée, comptes et mots pour chaque étape', () => {
  for (const sport of ['course', 'velo']) for (const g of Object.keys(DE.GENRES[sport])) for (const n of [0, 1, 2]) {
    const r = EN.defauts(sport, g, n, g === 'debut' ? { palier: 3 } : {}), l = EN.etapes(sport, r), G = DE.GENRES[sport][g]; assert.ok(l.every(x => DE.ETAPES[sport][x.g] && (x.s === null || x.s > 0)), `${sport} ${g}`);
    if (G.reglages) { assert.equal(l.filter(x => x.g === G.fort[0]).length, r.fois * (G.blocs || 1)); assert.equal(l.filter(x => x.g === G.fort[0]).at(-1).fois, r.fois * (G.blocs || 1)); assert.ok(EN.duree(l) <= 5400); } if (G.libre) assert.equal(EN.duree(l), null);
    verifieTout({ schema: { v: SCHEMA }, 'seances:2026-03': [EN.seanceDe({ id: 's1', sport, genre: g, exo: DE.SPORTS[sport].exos[0], palier: g === 'debut' ? 3 : null, debut: Date.UTC(2026, 2, 2, 17) }, { s: 1800, km: 5.25, deniv: 40, fc: 145, avis: 'bien' })] });
  }
  for (const [s, { exos }] of Object.entries(DE.SPORTS)) for (const id of exos) assert.equal(CATALOGUE[id]?.m, 'temps', s + ' ' + id);
});
await essai('sortie en cours : juste après un écran verrouillé, une pause, une étape passée ou refaite', () => {
  const l = EN.etapes('course', { genre: 'debut', palier: 1 }), s = EN.cree({ etapes: l }, 1000), g = t => { const p = EN.position(s, 1000 + t * 1000); return [p.etape.g, p.fini ? 'fini' : Math.round(p.reste / 1000)]; };
  assert.deepEqual(g(0), ['marche', 300]); assert.deepEqual(g(299), ['marche', 1]); assert.deepEqual(g(300), ['cours', 60]); assert.deepEqual(g(361), ['marche', 119]); assert.deepEqual(g(5000), ['marche', 'fini']);
  EN.pause(s, 1000 + 310e3); assert.deepEqual(g(900), ['cours', 50]); EN.reprend(s, 1000 + 910e3); assert.deepEqual(g(915), ['cours', 45]); EN.passe(s, 1000 + 915e3); assert.deepEqual(g(915), ['marche', 120]); assert.equal(Math.round(EN.ecoule(s, 1000 + 915e3) / 1000), 315);
  EN.revient(s, 1000 + 916e3); assert.deepEqual(g(916), ['cours', 60], 'au début d\'une étape : celle d\'avant'); EN.revient(s, 1000 + 936e3); assert.deepEqual(g(936), ['cours', 60], 'au milieu : la même');
  const e = EN.cree({ etapes: l }, 0); EN.revient(e, 0); assert.equal(EN.position(e, 0).i, 0);
});
await essai('palier compté seulement si presque tout est fait, le retour au calme ne change rien', () => {
  const l = EN.etapes('course', { genre: 'debut', palier: 1 }), s = EN.cree({ etapes: l }, 0), d = EN.duree(l); assert.ok(EN.complete(s, d * 1000)); assert.ok(EN.complete(s, (d - 300) * 1000)); assert.ok(!EN.complete(s, 900e3));
  const p = EN.cree({ etapes: l }, 0); for (let i = 0; i < 6; i++) EN.passe(p, i * 1000); assert.ok(!EN.complete(p, d * 1000), 'des étapes passées ne comptent pas');
});
await essai('prochaine course d\'un débutant : trois sorties par palier, et c\'est lui qui change', () => {
  const R = { niveau: 0, palier: 2, palierLe: '2026-03-01' }, c = (l, auj) => EN.conseil({ sport: 'course', sorties: EN.sortiesDe(l, 'course'), reglages: R, aujourdhui: auj }), p = (j, avis = 'bien', complet = true) => sortie(j, 32, { genre: 'debut', palier: 2, avis, complet });
  assert.equal(EN.conseil({ sport: 'course', sorties: [], reglages: { niveau: null }, aujourdhui: A }), null); assert.equal(c([], '2026-03-03').r.palier, 2); assert.match(c([p('2026-03-03')], '2026-03-03').raison, /un jour sans course/); assert.match(c([p('2026-03-03')], '2026-03-04').raison, /hier/);
  const trois = [p('2026-03-03'), p('2026-03-05'), p('2026-03-07')]; assert.ok(c(trois, '2026-03-09').palier.pret); assert.equal(c(trois, '2026-03-09').r.palier, 2); assert.ok(!c([...trois.slice(0, 2), p('2026-03-07', 'dur')], '2026-03-09').palier.pret); assert.ok(!c([...trois.slice(0, 2), p('2026-03-07', 'bien', false)], '2026-03-09').palier.pret);
  assert.ok(!EN.conseil({ sport: 'course', sorties: EN.sortiesDe(trois, 'course'), reglages: { ...R, palierLe: '2026-03-06' }, aujourdhui: '2026-03-09' }).palier.pret, 'revenu à ce palier : le compte repart');
});
await essai('six mois de conseils suivis : surtout du facile, jamais deux dures de suite, jamais plus de 10 % au-dessus du mois', () => {
  for (const [sport, n, pas] of [['course', 1, [2, 2, 3]], ['course', 2, [1, 2, 1, 3]], ['velo', 0, [3, 4]], ['velo', 1, [3, 4]], ['velo', 2, [2, 2, 1, 2]]]) {
    let j = '2026-01-05', dur = 0, avant = null; const l = []; for (let i = 0; i < 70; i++) {
      const so = EN.sortiesDe(l, sport), c = EN.conseil({ sport, sorties: so, reglages: { niveau: n }, aujourdhui: j, jambes: i % 9 === 4 }), G = DE.GENRES[sport][c.r.genre], sec = EN.duree(EN.etapes(sport, c.r)), max = EN.plusLongue(so, j);
      if (c.r.minutes && max) assert.ok(sec <= max.s * 1.1 + 1, `${sport} ${n} : ${sec / 60} min après ${max.s / 60}`); if (i % 9 === 4) assert.ok(!G.dur, 'jambes fatiguées'); if (G.dur) { dur++; assert.ok(!avant?.dur); } avant = G; assert.ok(c.raison && !c.repos);
      l.push(EN.seanceDe({ id: 's' + i, sport, genre: c.r.genre, exo: DE.SPORTS[sport].exos[0], debut: +new Date(j + 'T10:00') }, { s: sec, avis: 'bien' })); j = W.ajouteJours(j, pas[i % pas.length]);
    } assert.ok(n ? dur >= 8 && dur <= 24 : !dur, `${sport} ${n} : ${dur} dures sur 70`);
  }
  const coupure = EN.conseil({ sport: 'velo', sorties: EN.sortiesDe([sortie('2026-01-05', 90, { sport: 'velo', exo: 'veloroute' })], 'velo'), reglages: { niveau: 2 }, aujourdhui: '2026-03-05' }); assert.equal(coupure.r.genre, 'facile'); assert.ok(coupure.r.minutes <= 65);
});
await essai('allure, vitesse, temps possibles, énergie, cœur et glucides', () => {
  const l = EN.sortiesDe([sortie('2026-03-10', 30, { km: 5 }), sortie('2026-03-12', 60, { km: 9.5, n: 'b' })], 'course'); assert.equal(EN.allure(l[0]), 360); assert.equal(EN.vitesse(l[0]), 10);
  const p = EN.predit(l, '2026-03-20'); assert.deepEqual(p.map(x => x.km), [5, 10, 21.1]); assert.ok(Math.abs(p[1].s - 1800 * 2 ** 1.06) < 5, String(p[1].s)); assert.deepEqual(EN.predit(l, '2026-09-20'), []); assert.deepEqual(EN.predit(EN.sortiesDe([sortie('2026-03-10', 20, { km: 3 })], 'course'), '2026-03-20').map(x => x.km), [5], 'rien au-delà de trois fois la distance courue');
  assert.equal(EN.energie({ sport: 'course', km: 10, s: 3600 }, 70), 700); assert.equal(EN.energie({ sport: 'velo', km: 24, s: 3600 }, 70), 700); assert.equal(EN.energie({ sport: 'velo', km: null, s: 3600 }, 70), null);
  const z = EN.zones({ profil: null, fcmax: 190, aujourdhui: A }); assert.deepEqual([z.facile, z.soutenu, z.vite, z.estime], [144, [146, 169], 171, false]); assert.equal(EN.zones({ profil: null, fcmax: null }), null);
  assert.equal(EN.ravitaillement('velo', 60), null); assert.deepEqual([EN.ravitaillement('velo', 120).bas, EN.ravitaillement('velo', 120).haut, EN.ravitaillement('velo', 240).haut], [60, 120, 360]);
  for (const x of Object.values(DE.EN_ROUTE).flat()) { const c = ciqual.find(y => y.t[0] === x[2])?.t; assert.ok(c && c[4] === x[3], x[0] + ' : ' + c?.[4]); }
});
await essai('semaines, marques, et cardio noté avant la course', () => {
  const vieux = { id: 'v', debut: +new Date('2026-03-02T18:00'), fin: +new Date('2026-03-02T18:30'), pause: 0, muscles: ['cardio'], nom: null, exos: [{ id: 'course', bloc: 'exo', series: [{ kg: null, r: null, s: 1800, fin: 0 }] }] }, l = EN.sortiesDe([vieux, sortie('2026-03-10', 30, { km: 5, deniv: 30 }), sortie('2026-03-12', 50, { km: 8, n: 'b' })], 'course');
  assert.equal(l.length, 3); const w = EN.semaines(l, '2026-03-13'); assert.equal(w.length, 8); assert.deepEqual([w.at(-1).n, w.at(-1).km, w.at(-1).deniv, w.at(-2).n], [2, 13, 30, 1]); const m = EN.marques(l, 'course'); assert.deepEqual([m.temps.s, m.km.km, m.vite.km, m.deniv.deniv], [3000, 8, 5, 30]);
  assert.equal(EN.sortiesDe([vieux], 'velo').length, 0); assert.ok(EN.grosseSortie([sortie('2026-03-12', 70)], +new Date('2026-03-13T09:00'))); assert.equal(EN.grosseSortie([sortie('2026-03-12', 30)], +new Date('2026-03-13T09:00')), null);
});
// Un trajet tout droit, avec le tremblement habituel d'un GPS.
const trajet = (v, sec, { bruit = 3, pas = 1, trou = null, depart = 0 } = {}) => { const l = []; let g = 1; const h = () => { g = g * 16807 % 2147483647; return (g / 2147483647 - .5) * 2; }; for (let t = 0; t <= sec; t += pas) { if (trou && t > trou[0] && t < trou[1]) continue; l.push({ lat: 47 + (v * t + h() * bruit) / 111195, lon: 2 + h() * bruit / 75800, precision: 5 + bruit, quand: depart + t * 1000 }); } return l; };
await essai('distance au GPS : juste à quelques pour cent, rien à l\'arrêt, rien sur un saut', () => {
  const mesure = (l, sport = 'course') => l.reduce((t, p) => TR.ajoute(t, p, sport), TR.neuve());
  for (const [v, sec, sport] of [[1.5, 1200, 'course'], [2.8, 1800, 'course'], [4.5, 1200, 'course'], [7, 1800, 'velo'], [12, 1200, 'velo']]) { const m = mesure(trajet(v, sec), sport).m, vrai = v * sec; assert.ok(Math.abs(m - vrai) < vrai * .03, `${v} m/s : ${Math.round(m)} pour ${vrai}`); }
  assert.ok(mesure(trajet(0, 1800)).m < 60, 'à l\'arrêt : ' + mesure(trajet(0, 1800)).m); const trou = mesure(trajet(3, 1200, { trou: [300, 420] })); assert.ok(Math.abs(trou.m - 3600) < 110); assert.ok(trou.trou > 100000);
  const saut = trajet(3, 600); saut[300] = { ...saut[300], lat: 48 }; assert.ok(Math.abs(mesure(saut).m - 1800) < 60); const flou = trajet(3, 600).map(p => ({ ...p, precision: 80 })); assert.equal(mesure(flou).m, 0);
  const t = mesure(trajet(3, 600)); assert.ok(Math.abs(TR.vitesseRecente(t, 600000) - 3) < .3); assert.equal(TR.vitesseRecente(t, 700000), null);
});
await essai('fichier GPX : distance, temps en mouvement, dénivelé, cœur, et refus clair du reste', () => {
  const l = trajet(7, 1800, { bruit: 0, pas: 5, depart: Date.UTC(2026, 2, 8, 8) }), x = '<?xml version="1.0"?><gpx version="1.1" creator="essai"><trk><name>Test</name><type>cycling</type><trkseg>' + l.map((p, i) => `<trkpt lat="${p.lat}" lon="${p.lon}"><ele>${(100 + 50 * Math.sin(i / 57.3)).toFixed(1)}</ele><time>${new Date(p.quand + (i > 180 ? 600000 : 0)).toISOString()}</time><extensions><gpxtpx:TrackPointExtension><gpxtpx:hr>${140 + i % 3}</gpxtpx:hr></gpxtpx:TrackPointExtension></extensions></trkpt>`).join('') + '</trkseg></trk></gpx>', r = TR.lisGpx(x);
  assert.ok(Math.abs(r.km - 12.6) < .05, String(r.km)); assert.ok(Math.abs(r.s - 1795) < 10, 'la pause de 10 minutes ne compte pas : ' + r.s); assert.ok(Math.abs(r.deniv - 100) < 6, String(r.deniv)); assert.equal(r.fc, 141); assert.equal(r.sport, 'velo'); assert.equal(r.debut, Date.UTC(2026, 2, 8, 8));
  for (const faux of ['', 'bonjour', '<gpx></gpx>', '<gpx><trkpt lat="1" lon="2"></trkpt></gpx>', '<gpx><trkpt lat="999" lon="2"></trkpt><trkpt lat="x" lon="2"></trkpt></gpx>', null, '{}']) assert.throws(() => TR.lisGpx(faux), TR.PasLisible); assert.equal(TR.montee([100, 101, 100, 101, 100, 101, 100, 101]), 0, 'le bruit du capteur n\'est pas une montée');
});
await essai('courir ne se mélange pas à la muscu : jamais tiré au sort, ni compté comme séance de salle', () => {
  for (const lieu of ['salle', 'maison']) for (const m of ['cardio', 'cuisses', 'mollets']) assert.ok(!T.candidats(m, ctx({ lieu })).some(c => c.id === 'courir'), lieu + ' ' + m);
  const l = [sortie('2026-03-10', 25), sortie('2026-03-12', 25, { n: 'b' }), sortie('2026-03-13', 25, { n: 'c' })]; assert.equal(W.dureeHabituelle(l), 60); assert.equal(W.frequenceParDefaut(l, '2026-03-17'), 3);
  assert.equal(W.creneauxParDefaut(3, l, '2026-03-14').length, 2, 'les courses ne remplacent pas les séances'); const p = W.propose({ seances: [], creneaux: [{ id: 'a', jour: A, sport: 'velo', muscles: null }, { id: 'b', jour: W.ajouteJours(A, 2), muscles: null }], ctx: ctx(), aujourdhui: A }); assert.equal(p[0].sport, 'velo'); assert.deepEqual(p[0].muscles, ['cardio']); assert.equal(p[1].sport, null); assert.ok(!p[1].muscles.includes('cardio') || p[1].muscles.length > 1);
});
await essai('format 7 : aller, et retour à la 1.5 sans perdre une sortie', () => {
  const v6 = structuredClone(DEFAUTS); delete v6.endurance; delete v6.encours; delete v6.courses; const ancienne = { ...sortie('2026-03-04', 20), endurance: undefined, exos: [{ id: 'course', bloc: 'exo', temps: 1, avis: null, sorti: false, cible: null, series: [{ kg: null, r: null, s: 1200, fin: 1 }] }] }; delete ancienne.endurance;
  const avant = { schema: { v: 6 }, ...v6, creneaux: [{ id: 'c1', jour: A, heure: null, duree: null, muscles: null }], 'seances:2026-03': [ancienne] }, apres = transforme(avant); assert.deepEqual(ramene(apres, 6), avant);
  const s = sortie('2026-03-05', 31, { km: 5.2, deniv: 40, note: 'Vent de face', palier: null }), neuf = { ...structuredClone(apres), endurance: { ...DEFAUTS.endurance, partie: 'course', gps: true, course: { niveau: 0, palier: 4, palierLe: A } }, creneaux: [{ id: 'c2', jour: A, heure: null, duree: null, muscles: null, sport: 'velo' }], 'seances:2026-03': [ancienne, s] }; verifieTout(neuf);
  const r = ramene(neuf, 6), x = r['seances:2026-03'][1]; assert.ok(!('endurance' in r) && !('endurance' in x)); assert.equal(x.note, '5,2 km, 40 m de dénivelé\nVent de face'); assert.equal(x.exos[0].series[0].s, 1860); assert.deepEqual(Object.keys(r.exosPerso), ['courir']); assert.deepEqual(r.creneaux[0].muscles, ['cardio']); assert.ok(!('sport' in r.creneaux[0]));
  const encore = transforme(r); assert.deepEqual(encore.exosPerso, {}); assert.equal(encore['seances:2026-03'][1].exos[0].id, 'courir'); for (let f = 1; f < 6; f++) ramene(neuf, f);
});

console.log(`${ok} réussis, ${rates} échoués`);
process.exit(rates ? 1 : 0);
