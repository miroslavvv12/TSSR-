// Course à pied et vélo : étapes d'une séance, prochaine sortie, programme pour débuter, allures. Rien ici ne touche à l'écran.
import { SPORTS, GENRES, PALIERS, FOIS_PAR_PALIER, ETAPES, EN_ROUTE } from '../donnees/endurance.js';
import { joursEntre, ageActuel } from './dates.js';
import { ajouteJours, lundiDe } from './semaine.js';
import { jourSeance, depenseEstimee } from './seances.js';

const somme = (l, f) => l.reduce((t, x) => t + f(x), 0), MIN = 60000;

/* ---- Ce qui a été fait ---- */
// Les sorties d'un sport, de la plus ancienne à la plus récente. Un cardio noté avant, « Course sur tapis » ou « Vélo de route », compte aussi, sans distance.
export function sortiesDe(seances, sport) {
  const r = [], ids = sport === 'course' ? ['courir', 'course'] : ['veloroute'];
  for (const s of seances) {
    const e = s.endurance, x = s.exos.find(y => e ? SPORTS[e.sport].exos.includes(y.id) : ids.includes(y.id)); if (e ? e.sport !== sport : !x) continue;
    const sec = somme(x?.series || [], y => y.s || 0); if (!sec) continue;
    r.push({ id: s.id, jour: jourSeance(s), debut: s.debut, nom: s.nom, s: sec, avis: x.avis, exo: x.id, genre: e?.genre ?? null, km: e?.km ?? null, deniv: e?.deniv ?? null, fc: e?.fc ?? null, palier: e?.palier ?? null, complet: !!e?.complet, dur: x.avis === 'dur' || !!GENRES[sport][e?.genre]?.dur });
  }
  return r;
}
export const plusLongue = (sorties, aujourdhui, jours = 30) => sorties.filter(x => x.jour >= ajouteJours(aujourdhui, -jours)).reduce((a, x) => !a || x.s > a.s ? x : a, null);
export const allure = x => x.km ? x.s / x.km : null;              // secondes par kilomètre
export const vitesse = x => x.km ? x.km / x.s * 3600 : null;      // kilomètres par heure
export function semaines(sorties, aujourdhui, n = 8) {
  const l = lundiDe(aujourdhui);
  return Array.from({ length: n }, (_, i) => { const de = ajouteJours(l, -7 * (n - 1 - i)), a = ajouteJours(de, 7), x = sorties.filter(y => y.jour >= de && y.jour < a); return { lundi: de, n: x.length, s: somme(x, y => y.s), km: Math.round(somme(x, y => y.km || 0) * 10) / 10, deniv: somme(x, y => y.deniv || 0) }; });
}
// Les meilleures marques. L'allure ne compte que sur une vraie distance : 3 km à pied, 20 km à vélo.
export const MINI = { course: 3, velo: 20 };
export function marques(sorties, sport) {
  const max = f => sorties.reduce((a, x) => f(x) && (!a || f(x) > f(a)) ? x : a, null), v = sorties.filter(x => x.km >= MINI[sport]);
  return { temps: max(x => x.s), km: max(x => x.km), deniv: max(x => x.deniv), vite: v.reduce((a, x) => !a || vitesse(x) > vitesse(a) ? x : a, null) };
}
// Temps possible sur une autre distance, avec la formule de Riegel. Juste jusqu'au semi-marathon, trop optimiste au-delà (Vickers, 2016) : on s'arrête là.
export const COURSES = [5, 10, 21.1];
export function predit(sorties, aujourdhui) {
  const l = sorties.filter(x => x.km >= 3 && x.jour >= ajouteJours(aujourdhui, -90)); if (!l.length) return [];
  return COURSES.flatMap(km => { const t = l.filter(x => km <= x.km * 3).map(x => x.s * (km / x.km) ** 1.06); return t.length ? [{ km, s: Math.round(Math.min(...t) / 5) * 5 }] : []; });
}

/* ---- Une séance, étape par étape ---- */
// r : { genre, palier } ; ou { genre, minutes } ; ou { genre, fois, fort, doux }. Rend [{ g, s, fois, sur }] ; s vaut null pour une sortie libre.
export function etapes(sport, r) {
  const G = GENRES[sport][r.genre];
  if (r.genre === 'debut') {
    if (r.palier === 0) return [{ g: 'marche', s: 1800 }];
    const [n, c, m] = PALIERS[r.palier], l = [{ g: 'marche', s: 300 }];
    for (let i = 1; i <= n; i++) { l.push({ g: 'cours', s: c * 60, fois: n > 1 ? i : null, sur: n }); if (m && i < n) l.push({ g: 'marche', s: m * 60, fois: i, sur: n }); }
    return [...l, { g: 'marche', s: 300 }];
  }
  if (G.libre) return [{ g: 'libre', s: null }];
  if (G.minutes) return [{ g: 'facile', s: r.minutes * 60 }];
  const l = [{ g: 'chauffe', s: G.chauffe * 60 }], blocs = G.blocs || 1;
  for (let b = 1; b <= blocs; b++) for (let i = 1; i <= r.fois; i++) {
    const k = (b - 1) * r.fois + i, fin = i === r.fois; l.push({ g: G.fort[0], s: r.fort, fois: k, sur: blocs * r.fois });
    // Après le dernier effort d'un bloc, la pause longue ; après le tout dernier, le retour au calme suffit, sauf en côte où il faut redescendre.
    if (fin && b < blocs) l.push({ g: 'facile', s: G.entre }); else if (!fin || G.doux[0] === 'descend') l.push({ g: G.doux[0], s: r.doux, fois: k, sur: blocs * r.fois });
  }
  return [...l, { g: 'calme', s: G.calme * 60 }];
}
export const duree = l => l.some(x => x.s === null) ? null : somme(l, x => x.s);
export const forte = l => somme(l.filter(x => ['cours', 'vite', 'soutenu', 'monte'].includes(x.g)), x => x.s || 0);
export const defauts = (sport, genre, niveau, plus = {}) => { const G = GENRES[sport][genre]; return { genre, ...(G.minutes ? { minutes: G.minutes[niveau] } : G.reglages ? { fois: G.reglages[niveau][0], fort: G.reglages[niveau][1], doux: G.reglages[niveau][2] } : {}), ...plus }; };

// La sortie en cours : tout part de l'heure, donc tout reste juste après un écran verrouillé. saut : étapes passées, qui ne comptent pas dans le temps fait.
export const cree = (o, maintenant) => ({ ...o, debut: maintenant, pauseDepuis: null, pause: 0, saut: 0, m: 0, trou: 0, terminee: null, action: maintenant });
export const ecoule = (s, t) => Math.max(0, (s.terminee ?? s.pauseDepuis ?? t) - s.debut - s.pause);
export function position(s, t) {
  let r = ecoule(s, t) + s.saut; const l = s.etapes;
  for (let i = 0; i < l.length; i++) { if (l[i].s === null) return { i, etape: l[i], passe: r, reste: null, fini: false }; if (r < l[i].s * 1000) return { i, etape: l[i], passe: r, reste: l[i].s * 1000 - r, fini: false }; r -= l[i].s * 1000; }
  return { i: l.length - 1, etape: l.at(-1), passe: l.at(-1).s * 1000, reste: 0, fini: true, enPlus: r };
}
export const pause = (s, t) => { if (!s.pauseDepuis) { s.pauseDepuis = t; s.action = t; } return true; };
export const reprend = (s, t) => { if (s.pauseDepuis) { s.pause += t - s.pauseDepuis; s.pauseDepuis = null; s.action = t; } };
export const passe = (s, t) => { const p = position(s, t); if (p.reste) s.saut += p.reste; s.action = t; };
export const revient = (s, t) => { const p = position(s, t), avant = p.passe > 5000 || !p.i ? p.passe : p.passe + s.etapes[p.i - 1].s * 1000; s.saut -= avant; s.action = t; };
// Le programme compte comme fait quand presque tout a été couru : arrêter le retour au calme ne change rien.
export const complete = (s, t) => { const fait = ecoule(s, t) / 1000 + .5, calme = s.etapes.length > 1 ? s.etapes.at(-1).s || 0 : 0, d = duree(s.etapes); return d === null ? fait > 60 : s.saut <= calme * 1000 && fait >= (d - calme) * .9; };

// La séance enregistrée. x : { s: secondes, km, deniv, fc, avis, note }
export function seanceDe({ id, sport, genre, exo, palier = null, complet = true, debut, pause: p = 0, niveau = 0, but = null }, x) {
  const G = GENRES[sport][genre], fin = debut + p + Math.round(x.s * 1000);
  return { id, debut, fin, pause: p, lieu: 'maison', niveau, but, note: x.note || null, duree: null, muscles: ['cardio'], nom: nomDe(sport, genre, palier),
    endurance: { sport, genre, km: x.km ?? null, deniv: x.deniv ?? null, fc: x.fc ?? null, palier, complet }, exos: [{ id: exo, bloc: 'exo', temps: Math.round(x.s * 1000), avis: x.avis ?? null, sorti: false, cible: null, series: [{ kg: null, r: null, s: Math.round(x.s), fin }] }] };
}
export const nomDe = (sport, genre, palier = null) => { const G = GENRES[sport][genre]; return genre === 'debut' ? palier ? `Course et marche, palier ${palier}` : 'Marche rapide' : (sport === 'velo' ? 'Vélo : ' + (G.court || G.n.toLowerCase().replace(/^sortie /, 'sortie ')) : G.n); };

/* ---- Quoi faire ensuite ---- */
// Un palier est acquis après trois sorties complètes dont la dernière n'était pas dure. C'est l'utilisateur qui passe au suivant.
export function etatPalier({ palier, palierLe }, sorties) {
  const l = sorties.filter(x => x.palier === palier && x.complet && (!palierLe || x.jour >= palierLe)), faites = l.length;
  return { palier, faites, sur: FOIS_PAR_PALIER, pret: faites >= FOIS_PAR_PALIER && l.at(-1).avis !== 'dur', dur: faites > 0 && l.at(-1).avis === 'dur', facile: faites > 0 && l.at(-1).avis === 'facile' };
}
const arrondi = m => m >= 50 ? Math.floor(m / 5) * 5 : Math.floor(m);
// Ce qui est sous la limite : 10 % de plus que la plus longue sortie des 30 derniers jours (Frandsen et collègues, 2025, pour la course).
export const auPlus = longue => longue ? arrondi(longue.s / 60 * 1.1 + .01) : null;
const MAXI = { course: 180, velo: 360 };

// d : { sport, sorties, reglages: { niveau, palier, palierLe }, aujourdhui, jambes: muscles des jambes chargés il y a moins de 48 h }
// Rend { r: réglages de la séance, raison, repos: déjà une sortie aujourd'hui } ; null tant que le niveau n'est pas choisi.
export function conseil({ sport, sorties, reglages, aujourdhui, jambes = false }) {
  const n = reglages.niveau; if (n === null || n === undefined) return null;
  const derniere = sorties.at(-1), repos = derniere?.jour === aujourdhui, ecart = derniere ? joursEntre(derniere.jour, aujourdhui) : null, m = sport === 'course' ? 'course' : 'sortie';
  if (sport === 'course' && !n) {
    const e = etatPalier(reglages, sorties), r = { genre: 'debut', palier: e.palier };
    return { r, palier: e, repos, lendemain: ecart === 1, raison: repos ? 'Déjà une sortie aujourd\'hui. Laisse un jour sans course avant la prochaine.' : ecart === 1 && e.palier ? 'Tu as couru hier : demain serait mieux, le temps que les jambes récupèrent.' : e.pret ? 'Ce palier est acquis. Passe au suivant quand tu veux.' : e.dur ? 'La dernière était dure : refais ce palier, plus lentement.' : ecart > 14 ? 'Après une coupure, reprends ce palier, ou celui d\'avant.' : e.faites ? `Encore ${Math.max(1, e.sur - e.faites)} ${e.sur - e.faites > 1 ? 'sorties' : 'sortie'} à ce palier avant le suivant.` : e.palier ? 'Cours lentement : tu dois pouvoir parler.' : 'Quand une demi-heure de marche rapide est facile, tu peux commencer à courir.' };
  }
  const dans = j => sorties.filter(x => x.jour > ajouteJours(aujourdhui, -j)), l7 = dans(7), l28 = dans(28), max = plusLongue(sorties, aujourdhui), G = GENRES[sport];
  const faciles = l28.filter(x => !x.dur && x.genre !== 'longue' && x.genre !== 'recup'), med = faciles.map(x => x.s / 60).sort((a, b) => a - b)[Math.floor(faciles.length * .8)], base = G.facile.minutes[n], plus = sport === 'velo' && !n && faciles.length >= 2 && !faciles.slice(-2).some(x => x.avis === 'dur') ? 5 : 0;
  // Durée habituelle des sorties faciles du dernier mois, sans se laisser tirer vers le bas par les jours raccourcis. Un débutant à vélo gagne 5 minutes quand les deux dernières n'étaient pas dures.
  const haut = max ? Math.max(15, auPlus(max)) : Infinity, douce = Math.round((med ? Math.min(Math.max(med + plus, base * .6), base * 1.5) : base) / 5) * 5;
  const facile = (raison, k = 1) => ({ r: { genre: 'facile', minutes: Math.min(haut, Math.max(15, Math.round(douce * k / 5) * 5)) }, raison, repos });
  if (!sorties.length) return facile(`Pour commencer, une ${m} facile : elle dira où tu en es.`);
  if (repos) return facile('Déjà une sortie aujourd\'hui. Pour la prochaine, reste tranquille.');
  const hier = l7.filter(x => joursEntre(x.jour, aujourdhui) === 1 && (x.dur || x.genre === 'longue'));
  if (ecart > 21) return facile('Première sortie depuis plus de trois semaines : reprends tranquillement.', .7);
  if (hier.length) { const raison = 'Hier était une grosse sortie : tranquille aujourd\'hui, ou repos.'; return { ...(sport === 'velo' && n ? { r: { genre: 'recup', minutes: G.recup.minutes[n] }, raison, repos } : facile(raison, .7)), lendemain: true }; }
  if (jambes) return facile('Tes jambes ont travaillé à la salle il y a moins de 48 heures : reste facile.');
  const longues = l7.some(x => x.genre === 'longue' || max && x.s >= max.s * .95 && x.s > douce * 75), dures = l7.some(x => x.dur);
  if (n && l28.length >= 2 && !longues) {
    const mn = Math.min(MAXI[sport], max ? auPlus(max) : G.longue.minutes[n]);
    return { r: { genre: 'longue', minutes: mn }, raison: `Pas de longue ${m} depuis une semaine. Même allure que d'habitude, un peu plus longtemps.`, repos };
  }
  // Une dure par semaine au plus, et jamais plus d'une sortie sur trois.
  if (n && l28.length >= 4 && !dures && !sorties.slice(-2).some(x => x.dur)) {
    const choix = Object.keys(G).filter(g => G[g].dur && G[g].mini <= n), vus = g => sorties.filter(x => x.genre === g).at(-1)?.jour || '', g = choix.sort((a, b) => vus(a).localeCompare(vus(b)))[0];
    return { r: defauts(sport, g, n), raison: 'Une seule sortie dure par semaine suffit : c\'est le moment.', repos };
  }
  return facile(dures ? 'Ta sortie dure de la semaine est faite : le reste se fait facilement.' : 'La plupart des sorties se font à cette allure.');
}

/* ---- Repères d'effort ---- */
// Fréquence cardiaque : bornes de l'ACSM (modéré 64 à 76 % du maximum, intense 77 à 95 %). Sans maximum mesuré : 208 − 0,7 × âge (Tanaka, 2001), à une dizaine de battements près.
export function zones({ profil, fcmax, aujourdhui }) {
  const max = fcmax || (profil ? Math.round(208 - .7 * ageActuel(profil, aujourdhui)) : null); if (!max) return null;
  const p = k => Math.round(max * k); return { max, estime: !fcmax, facile: p(.76), soutenu: [p(.77), p(.89)], vite: p(.9) };
}
// Glucides à prendre en route : rien sous une heure et quart, puis 30 à 60 g par heure, et jusqu'à 90 g au-delà de 2 h 30.
export function ravitaillement(sport, minutes) {
  if (minutes < 75) return null; const h = minutes / 60, long = minutes > 150, bas = Math.round(30 * h / 10) * 10, haut = Math.round((long ? 90 : 60) * h / 10) * 10;
  return { bas, haut, long, aliments: EN_ROUTE[sport].map(([n, g, , pour100]) => ({ n, g: Math.round(g * pour100 / 100) })) };
}
// Énergie : à pied, environ 1 kcal par kilo et par kilomètre ; à vélo, selon la vitesse (Compendium of Physical Activities). null sans distance.
const VELO = [[16, 4], [19.3, 6.8], [22.5, 8], [25.7, 10], [30.6, 12], [Infinity, 16]];
export function energie(x, kg) { if (!x.km || !kg) return null; return Math.round((x.sport === 'course' ? x.km * kg : VELO.find(([v]) => vitesse(x) < v)[1] * kg * x.s / 3600) / 10) * 10; }
export function energieDe(s, kg, ctx) { const e = s.endurance; return !kg ? null : (e?.km && energie({ sport: e.sport, km: e.km, s: s.exos[0].series[0].s }, kg)) || depenseEstimee(s, kg, ctx); }
// Jambes déjà fatiguées par une grosse sortie, à dire avant une séance de jambes : la sortie, ou null.
export function grosseSortie(seances, maintenant) { for (const sport of ['course', 'velo']) { const x = sortiesDe(seances, sport).at(-1); if (x && maintenant - x.debut - x.s * 1000 < 36 * 60 * MIN && (x.dur || x.s >= (sport === 'course' ? 3600 : 7200))) return { ...x, sport }; } return null; }
export const motEtape = (sport, g) => ETAPES[sport][g];
