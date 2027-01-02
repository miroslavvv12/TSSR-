// Lecture de l'historique : muscles travaillés, dernière fois, records, totaux.
import { exo } from './tirage.js';
import { MUSCLES } from '../donnees/donnees.js';
import { jourDe, joursEntre } from './dates.js';

export const jourSeance = s => jourDe(new Date(s.debut));
const valable = x => (x.r ?? 0) > 0 || (x.s ?? 0) > 0;

// Un muscle compte comme travaillé avec 2 séries, ou un exercice « iso » complet, dont il est le muscle principal.
export function musclesTravailles(seance, ctx) {
  const n = {};
  for (const x of seance.exos) {
    const e = exo(x.id, ctx); if (!e || x.bloc === 'solidite') continue;
    const faites = x.series.filter(valable).length;
    const poids = e.m === 'iso' ? (faites >= e.blocs.length ? 2 : 0) : e.m === 'temps' ? (faites ? 2 : 0) : faites;
    n[e.g[0]] = (n[e.g[0]] || 0) + poids;
  }
  return Object.keys(MUSCLES).filter(m => n[m] >= 2);
}
export const solideFaite = s => s.exos.some(x => x.bloc === 'solidite' && x.series.some(valable));

// aide : part comptée pour les muscles qui aident. Une demi-série décrit le mieux les résultats des études (Pelland et collègues, 2024).
export function seriesParMuscle(seances, ctx, aide = 0) {
  const n = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, 0]));
  for (const s of seances) for (const x of s.exos) { const e = exo(x.id, ctx); if (!e || e.m === 'temps') continue; const k = x.series.filter(valable).length; e.g.forEach((m, i) => { n[m] += i ? k * aide : k; }); }
  return n;
}
export const cardioMinutes = (seances, ctx) => Math.round(seances.reduce((t, s) => t + s.exos.reduce((u, x) => u + (exo(x.id, ctx)?.m === 'temps' ? x.series.reduce((v, y) => v + (y.s || 0), 0) : 0), 0), 0) / 60);
export const dureeSeance = s => Math.max(0, s.fin - s.debut - s.pause);
export const chargeTotale = s => Math.round(s.exos.reduce((t, x) => t + x.series.reduce((u, y) => u + (y.kg || 0) * (y.r || 0), 0), 0));

// Toutes les fois où un exercice a été fait, de la plus ancienne à la plus récente.
export const historiqueExo = (seances, id) => seances.flatMap(s => s.exos.filter(x => x.id === id && x.series.some(valable)).map(x => ({ jour: jourSeance(s), seance: s.id, niveau: s.niveau, but: s.but ?? 'forme', series: x.series.filter(valable), avis: x.avis, sorti: x.sorti, cible: x.cible, temps: x.temps })));
export const derniersJours = seances => { const m = new Map(); for (const s of seances) for (const x of s.exos) if (x.series.some(valable)) m.set(x.id, jourSeance(s)); return m; };

// Record : la charge la plus lourde, puis le plus de répétitions (ou de secondes) à cette charge.
export const meilleure = series => series.filter(valable).reduce((a, b) => !a || (b.kg || 0) > (a.kg || 0) || ((b.kg || 0) === (a.kg || 0) && (b.r ?? b.s) > (a.r ?? a.s)) ? b : a, null);
export function recordsBattus(seance, avant, ctx) {
  return seance.exos.flatMap(x => {
    const e = exo(x.id, ctx); if (!e || e.m === 'iso' || e.m === 'temps') return [];
    const ancien = meilleure(historiqueExo(avant, x.id).flatMap(h => h.series)), neuf = meilleure(x.series);
    if (!ancien || !neuf) return [];
    return (neuf.kg || 0) > (ancien.kg || 0) || ((neuf.kg || 0) === (ancien.kg || 0) && (neuf.r ?? neuf.s) > (ancien.r ?? ancien.s)) ? [{ id: x.id, ancien, neuf }] : [];
  });
}

// Dernier jour où chaque muscle a travaillé, comme muscle principal. seances : de la plus ancienne à la plus récente.
export function musclesVus(seances, ctx) {
  const r = {}; for (let i = seances.length - 1; i >= 0 && Object.keys(r).length < Object.keys(MUSCLES).length; i--) for (const m of musclesTravailles(seances[i], ctx)) r[m] ??= jourSeance(seances[i]);
  return r;
}
// État d'un muscle : en récupération (moins de 48 h), prêt, ou pas travaillé depuis plus de 7 jours.
export function etatMuscles(seances, ctx, maintenant = Date.now()) {
  const r = Object.fromEntries(Object.keys(MUSCLES).map(m => [m, { etat: 'ancien', jours: null }]));
  for (const s of seances) for (const m of musclesTravailles(s, ctx)) {
    const heures = (maintenant - s.fin) / 3600000, jours = joursEntre(jourSeance(s), jourDe(new Date(maintenant)));
    r[m] = { etat: heures < 48 ? 'recup' : jours > 7 ? 'ancien' : 'pret', jours };
  }
  return r;
}
// Charges sur ce muscle il y a moins de 48 h : on le dit, sans bloquer.
export function chargeRecente(seances, muscles, ctx, maintenant = Date.now()) {
  return muscles.filter(m => seances.some(s => maintenant - s.fin < 48 * 3600000 && s.exos.some(x => { const e = exo(x.id, ctx); return e?.g[0] === m && e.m === 'kg' && x.series.filter(valable).length >= 2; })));
}

// Énergie dépensée : estimation par METs (valeurs moyennes du Compendium of Physical Activities), jamais ajoutée au reste à manger.
const METS = { velo: 5.5, tapis: 5, marche: 3.5, velofixe: 5.5, course: 7, courir: 7, ellip: 5, stepper: 7, escaliers: 6, surplace: 3.5, rameur: 6, corde: 9, nage: 6, veloroute: 7 };
// Course et marche mélangées : moins que courir tout du long. Palier 0 : marche rapide.
const met = (s, x) => s.endurance?.genre === 'debut' ? (s.endurance.palier === 0 ? 4.3 : s.endurance.palier === 10 ? 7 : 6) : METS[x.id] || 4;
export function depenseEstimee(s, kg, ctx) {
  const cardio = s.exos.reduce((t, x) => { const e = exo(x.id, ctx); return t + (e?.m === 'temps' ? x.series.reduce((u, y) => u + (y.s || 0), 0) * met(s, x) : 0); }, 0);
  const sec = s.exos.reduce((t, x) => t + (exo(x.id, ctx)?.m === 'temps' ? x.series.reduce((u, y) => u + (y.s || 0), 0) : 0), 0);
  return Math.round((cardio + Math.max(0, dureeSeance(s) / 1000 - sec) * 3.5) * kg / 3600 / 10) * 10;
}
