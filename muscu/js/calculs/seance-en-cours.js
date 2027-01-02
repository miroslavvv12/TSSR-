// La séance en cours : un objet simple, modifié par ces fonctions. Aucune ne compte les secondes :
// tout se calcule à partir de l'heure de départ, donc tout reste juste après un écran verrouillé.
import { exo, reposDe } from './tirage.js';
import { montee } from './force.js';

export const ISO = { prep: 6, tenir: 10, pause: 4, fois: 5, bloc: 76 };
const DEUX_HEURES = 2 * 3600000;
export const CHAUFFE = 300;

// chauffe : { id } d'un cardio doux à faire avant, ou null. leger : propose une série légère à la première machine de chaque muscle.
export function cree({ id, plan, muscles, lieu, niveau, duree, nom = null, infos, chauffe = null, leger = false }, ctx, t) {
  return { v: 1, id, debut: t, lieu, niveau, but: ctx.but || 'forme', duree, muscles, nom, pause: 0, pauseDepuis: null, index: 0, exoDepuis: t, repos: null, effort: null, action: t, sorties: 0, hautFini: false, terminee: null, chauffe, leger,
    exos: enchaine(plan.map(p => ligneSeance(p, ctx, infos(p.id))), plan, ctx) };
}
// duo : l'exercice avec lequel celui-ci s'enchaîne. Deux au plus, et seulement ceux qui ont des séries.
function enchaine(exos, plan, ctx) {
  const series = x => ['kg', 'reps'].includes(exo(x.id, ctx).m);
  plan.forEach((p, i) => { const x = exos[i], y = exos[i + 1]; if (p.avec && p.avec === y?.id && !x.duo && series(x) && series(y)) { x.duo = y.id; y.duo = x.id; } });
  return exos;
}
export function ligneSeance(p, ctx, { conseil, derniere, record }) {
  const e = exo(p.id, ctx);
  return { id: p.id, bloc: p.bloc, muscle: p.muscle, cible: { series: p.series, kg: p.kg ?? conseil.kg, r: p.r ?? conseil.r, s: e.m === 'temps' ? p.minutes * 60 : p.s ?? conseil.s, repos: p.repos ?? reposDe(ctx) }, conseil: (p.kg ?? conseil.kg) === conseil.kg ? conseil : { ...conseil, raison: 'Charge choisie par toi.' }, derniere, record, series: [], avis: null, sorti: false, passe: false, temps: 0 };
}

const touche = (s, t) => { s.action = t; return s; };
export const courant = s => s.exos[s.index];
export const nbSeries = (x, e) => e.m === 'iso' ? e.blocs.length : e.m === 'temps' ? 1 : x.cible.series;
export const complet = (x, e) => x.series.length >= nbSeries(x, e);

// Temps passé sur l'exercice affiché : rangé quand on en change ou qu'on met en pause.
function range(s, t) { if (s.exoDepuis !== null) { courant(s).temps += Math.max(0, t - s.exoDepuis); s.exoDepuis = null; } }
export const tempsExo = (s, x, t) => x.temps + (s.exoDepuis !== null && courant(s) === x ? Math.max(0, t - s.exoDepuis) : 0);
export const tempsTotal = (s, t) => Math.max(0, (s.pauseDepuis ?? t) - s.debut - s.pause);
export const resteSeance = (s, t) => s.duree === null ? null : s.duree * 60000 - tempsTotal(s, t);
export const resteRepos = (s, t) => s.repos ? s.repos.duree * 1000 - ((s.pauseDepuis ?? t) - s.repos.debut) : null;

export function va(s, i, t) { range(s, t); s.index = Math.max(0, Math.min(s.exos.length - 1, i)); s.exoDepuis = s.pauseDepuis ? null : t; s.effort = null; return touche(s, t); }

// ex : donne l'exercice d'un identifiant, utile quand deux exercices s'enchaînent.
export function valide(s, serie, e, t, ex = null) {
  const x = courant(s);
  x.series.push({ kg: null, r: null, s: null, ...serie, fin: t });
  s.effort = null;
  s.repos = complet(x, e) && s.index === s.exos.length - 1 || e.m === 'iso' || e.m === 'temps' ? null : { debut: t, duree: x.cible.repos };
  // Deux exercices enchaînés : le premier mène tout droit au second, et le repos, le plus long des deux, vient après.
  const y = x.duo && ex ? s.exos.find(z => z.id === x.duo && !z.passe && !complet(z, ex(z.id))) : null;
  if (y && y.series.length <= x.series.length) { s.repos = y.series.length < x.series.length ? null : { debut: t, duree: Math.max(x.cible.repos, y.cible.repos) }; va(s, s.exos.indexOf(y), t); }
  return touche(s, t);
}
export function prolonge(s, secondes, t) { if (s.repos) s.repos.duree = Math.max(0, s.repos.duree + secondes); return touche(s, t); }
export function finRepos(s, t) { s.repos = null; return touche(s, t); }
export function corrige(s, i, serie, t) { Object.assign(courant(s).series[i], serie); return touche(s, t); }
export function supprime(s, i, t) { courant(s).series.splice(i, 1); return touche(s, t); }

// L'échauffement ne compte pas dans la séance : elle commence quand il finit, et la durée choisie reste entière.
export function finChauffe(s, t) {
  if (!s.chauffe) return s;
  for (const x of s.exos) x.temps = 0;
  Object.assign(s, { chauffe: null, effort: null, debut: t, pause: 0, pauseDepuis: null, exoDepuis: t });
  return touche(s, t);
}
// Série légère à proposer maintenant, ou null : avant la première vraie série de chaque muscle, seulement avec une charge.
// x.leger : nombre de séries légères faites, ou vrai si on n'en veut plus.
export function legere(s, x, e) {
  if (!s.leger || x.leger === true || x.series.length || x.passe || x.bloc !== 'exo' || e.m !== 'kg' || e.u === 's' || e.secondes) return null;
  if (s.exos.some(y => y !== x && y.muscle === x.muscle && (y.series.length || y.leger))) return null;
  const l = montee(x.val?.kg ?? x.cible.kg, x.cible.r, e, s.niveau), i = x.leger || 0;
  return l[i] ? { ...l[i], n: i + 1, sur: l.length } : null;
}
// Machine prise : l'exercice suivant passe devant, celui-ci revient juste après. Rend faux s'il n'y en a pas d'autre.
export function reporte(s, t) {
  const j = suivant(s); if (j < 0 || j === s.index) return false;
  range(s, t);
  if (j > s.index) { const [x] = s.exos.splice(s.index, 1); s.exos.splice(j, 0, x); s.index = j - 1; } else s.index = j;
  s.exoDepuis = s.pauseDepuis ? null : t; s.effort = null; touche(s, t); return true;
}

export function pause(s, t) { if (s.pauseDepuis === null) { range(s, t); s.pauseDepuis = t; } return touche(s, t); }
export function reprend(s, t) {
  if (s.pauseDepuis === null) return s;
  const d = Math.max(0, t - s.pauseDepuis);
  s.pause += d; s.pauseDepuis = null; s.exoDepuis = t;
  if (s.repos) s.repos.debut += d;
  if (s.effort) s.effort.debut += d;
  return touche(s, t);
}

export function suivant(s) {
  const d = s.exos.findIndex(y => y.id === courant(s).duo && !y.passe && y.avis === null); if (d >= 0) return d;
  for (let i = 1; i <= s.exos.length; i++) { const j = (s.index + i) % s.exos.length, x = s.exos[j]; if (!x.passe && x.avis === null && !(x.bloc !== 'exo' && x.series.length)) return j; }
  return -1;
}

// La sortie est notée et l'exercice mis de côté. La suite, c'est l'utilisateur qui la choisit.
export function epauleSortie(s, t) {
  // Pendant l'échauffement, aucun exercice de la séance n'est en cause.
  if (!s.chauffe) { const x = courant(s); x.sorti = true; x.passe = true; }
  s.repos = null; s.effort = null; s.sorties++;
  return touche(s, t);
}
export function arreteHaut(s, estHaut, t) { s.hautFini = true; for (const y of s.exos) if (!y.series.length && estHaut(y.id)) y.passe = true; return touche(s, t); }
// Un exercice mis de côté peut toujours être repris.
export function refait(s, t) { const x = courant(s); x.passe = false; x.avis = null; s.exoDepuis ??= s.pauseDepuis ? null : t; return touche(s, t); }

// Où en est un exercice « iso » : 6 s de préparation, puis 5 fois 10 s d'effort et 4 s de pause.
export function phaseIso(ms) {
  const t = ms / 1000;
  if (t < ISO.prep) return { phase: 'prep', reste: ISO.prep - t, fois: 1 };
  const u = t - ISO.prep, cycle = ISO.tenir + ISO.pause, n = Math.floor(u / cycle);
  if (n >= ISO.fois) return { phase: 'fini', reste: 0, fois: ISO.fois };
  const v = u - n * cycle;
  return v < ISO.tenir ? { phase: 'tenir', reste: ISO.tenir - v, fois: n + 1 } : { phase: 'pause', reste: cycle - v, fois: n + 1 };
}

export const oubliee = (s, t) => t - s.action > DEUX_HEURES;
export const commencee = s => s.exos.some(x => x.series.length);

// Transforme la séance en cours en séance enregistrée. À « fin », on ne garde que ce qui a été fait.
export function termine(s, fin) {
  if (s.pauseDepuis !== null) { s.pause += Math.max(0, fin - s.pauseDepuis); s.pauseDepuis = null; } else range(s, fin);
  const faits = s.exos.filter(x => x.series.length || x.sorti);
  return { id: s.id, debut: s.debut, fin: Math.max(s.debut, fin), pause: Math.min(s.pause, Math.max(0, fin - s.debut)), lieu: s.lieu, niveau: s.niveau, but: s.but ?? null, note: s.note || null, duree: s.duree, muscles: s.muscles, nom: s.nom,
    exos: faits.map(x => ({ id: x.id, bloc: x.bloc, temps: Math.round(x.temps), avis: x.avis, sorti: x.sorti, cible: x.cible.r ?? x.cible.s ?? null, series: x.series.map(y => ({ kg: y.kg, r: y.r, s: y.s === null ? null : Math.round(y.s), fin: y.fin })) })) };
}
