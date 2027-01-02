// Rassemble les réglages et l'historique dont les calculs ont besoin.
import { session } from '../session.js';
import { derniersJours, jourSeance, historiqueExo, meilleure, musclesVus } from '../calculs/seances.js';
import { conseille, echecsDeSuite } from '../calculs/charge.js';
import { dosage } from '../calculs/objectif.js';
import { exo, refus } from '../calculs/tirage.js';
import { SUITE } from '../donnees/corrections.js';
import { jourDe } from '../calculs/dates.js';
import { ajouteJours } from '../calculs/semaine.js';

const lis = n => session.docs.lis(n);
export const moisDe = j => j.slice(0, 7);

export const toutesSeances = () => session.docs.noms('seances:').flatMap(lis).sort((a, b) => a.debut - b.debut);
// Ordre des séances par muscle : les deux dernières suffisent aux calculs de récupération, mais l'historique entier donne les records.
export function contexte(extra = {}) {
  const r = lis('reglages'), c = lis('choixExos'), seances = extra.seances || toutesSeances();
  return { lieu: r.lieu, epaules: r.epaules, fragile: (lis('profil')?.epaule || 'aucune') !== 'aucune', niveau: r.niveau, but: r.but, preference: r.preference, maison: r.maison, repos: r.repos, elastiques: r.elastiques, autorises: new Set(c.autorises), kine: new Set(c.kine.map(k => k.id)), absents: new Set(c.absents), machines: c.machines, favoris: new Set(c.favoris), perso: persoEnExos(lis('exosPerso')), derniers: derniersJours(seances), seances, reglages: r, aujourdhui: jourDe(), ...extra };
}
// Un exercice créé par l'utilisateur a la même forme que ceux du catalogue.
const persoEnExos = p => Object.fromEntries(Object.entries(p).map(([id, e]) => [id, { ...e, perso: 1, risque: e.risque ? 1 : 0, ...(e.secondes ? { u: 's' } : {}) }]));
export const nomExo = (id, ctx) => exo(id, ctx)?.n || 'Exercice supprimé';

export async function rangeSeance(s) {
  const doc = 'seances:' + moisDe(jourSeance(s));
  // Une séance corrigée peut changer de mois : elle quitte l'ancien document.
  const modifs = {};
  for (const n of session.docs.noms('seances:')) { const v = lis(n); if (v.some(x => x.id === s.id)) modifs[n] = v.filter(x => x.id !== s.id); }
  modifs[doc] = [...(modifs[doc] || (session.docs.noms('seances:').includes(doc) ? lis(doc) : [])), s].sort((a, b) => a.debut - b.debut);
  await session.docs.ecrisPlusieurs(modifs);
}
export async function retireSeance(id) { for (const n of session.docs.noms('seances:')) { const v = lis(n); if (v.some(x => x.id === id)) await session.docs.ecris(n, v.filter(x => x.id !== id)); } }

// Après deux sorties dans la même séance, l'appli conseille autre chose que le haut du corps jusqu'au lendemain.
export function pauseHaut(ctx) { return ctx.seances.some(s => jourSeance(s) === ctx.aujourdhui && s.exos.filter(x => x.sorti).length >= 2); }

export function journal(jour) { const d = 'repas:' + moisDe(jour); return { matin: [], midi: [], gouter: [], soir: [], ...(session.docs.noms('repas:').includes(d) ? lis(d)[jour] : null) }; }
export const changeJournal = (jour, f) => session.docs.noms('repas:').includes('repas:' + moisDe(jour)) ? session.docs.change('repas:' + moisDe(jour), d => poser(d, jour, f)) : session.docs.ecris('repas:' + moisDe(jour), poser({}, jour, f));
function poser(d, jour, f) { const j = { matin: [], midi: [], gouter: [], soir: [], ...d[jour] }; f(j); if (Object.values(j).some(l => l.length)) d[jour] = j; else delete d[jour]; return d; }
export const joursDeRepas = (de, a) => { const r = []; for (let j = de; j <= a; j = ajouteJours(j, 1)) r.push({ jour: j, repas: journal(j) }); return r; };
export const dernierePesee = () => lis('pesees').map(p => p.jour).sort().at(-1) ?? null;
export const dernierPoids = () => lis('pesees').sort((a, b) => a.jour.localeCompare(b.jour)).at(-1)?.kg ?? null;

// Un exercice avec les réglages de sa machine : charge de départ et poids d'une plaque peuvent différer d'une salle à l'autre.
export const exoRegle = (id, ctx) => { const e = exo(id, ctx), m = ctx.machines?.[id]; return m && e ? { ...e, k: m.k ?? e.k, p: m.p ?? e.p, ...(e.barre ? { barre: m.barre ?? e.barre } : {}), note: m.note } : e; };
// Ce qu'il faut savoir d'un exercice avant de le faire : conseil, dernière fois, record.
const PLAFOND = { force: 10, muscle: 15 };   // sans charge, au-delà, mieux vaut un exercice plus difficile que des répétitions en plus
export const corpsPour = e => e.lest ? dernierPoids() ?? 0 : 0;
export function infosExo(id, ctx) {
  const e = exoRegle(id, ctx), h = historiqueExo(ctx.seances, id), derniere = h.at(-1) || null, r = meilleure(h.flatMap(x => x.series));
  const conseil = conseille(e, derniere || undefined, { corps: corpsPour(e), plafond: PLAFOND[ctx.but], niveau: ctx.niveau, aujourdhui: ctx.aujourdhui, muscleVu: (ctx.vus ||= musclesVus(ctx.seances, ctx))[e.g[0]], prudent: ctx.fragile, reps: dosage(e, ctx).r, change: !!derniere && (derniere.but !== ctx.but || derniere.niveau !== ctx.niveau), echecs: echecsDeSuite(h) });
  // Au plafond, on nomme l'exercice d'après, s'il est faisable ici et avec ces réglages. Celui qui demande un lest n'attend que ce moment.
  const s = conseil.auMax && SUITE[id], r0 = s && refus(s, exo(s, ctx), ctx, exo(s, ctx).g[0]); if (s && (!r0 || r0 === 'lest')) { conseil.suite = s; conseil.raison = `Tu es au maximum utile. L'étape d'après : « ${exo(s, ctx).n} ».`; }
  return { conseil, derniere: derniere && { jour: derniere.jour, series: derniere.series.map(({ kg, r, s }) => ({ kg, r, s })), avis: derniere.avis }, record: r && { kg: r.kg, r: r.r, s: r.s } };
}
