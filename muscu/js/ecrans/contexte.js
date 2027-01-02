// Rassemble les réglages et l'historique dont les calculs ont besoin.
import { session } from '../session.js';
import { derniersJours, jourSeance } from '../calculs/seances.js';
import { exo } from '../calculs/tirage.js';
import { jourDe } from '../calculs/dates.js';
import { ajouteJours } from '../calculs/semaine.js';

const lis = n => session.docs.lis(n);
export const moisDe = j => j.slice(0, 7);

export const toutesSeances = () => session.docs.noms('seances:').flatMap(lis).sort((a, b) => a.debut - b.debut);
// Ordre des séances par muscle : les deux dernières suffisent aux calculs de récupération, mais l'historique entier donne les records.
export function contexte(extra = {}) {
  const r = lis('reglages'), c = lis('choixExos'), seances = extra.seances || toutesSeances();
  return { lieu: r.lieu, accord: r.accordMedical, niveau: r.niveau, repos: r.repos, elastiques: r.elastiques, autorises: new Set(c.autorises), kine: new Set(c.kine.map(k => k.id)), favoris: new Set(c.favoris), perso: persoEnExos(lis('exosPerso')), derniers: derniersJours(seances), seances, reglages: r, aujourdhui: jourDe(), ...extra };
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

// Le haut du corps est en pause jusqu'au lendemain de deux sorties dans la même séance.
export function pauseHaut(ctx) { return ctx.seances.some(s => jourSeance(s) === ctx.aujourdhui && s.exos.filter(x => x.sorti).length >= 2); }

export function journal(jour) { const d = 'repas:' + moisDe(jour); return { matin: [], midi: [], gouter: [], soir: [], ...(session.docs.noms('repas:').includes(d) ? lis(d)[jour] : null) }; }
export const changeJournal = (jour, f) => session.docs.noms('repas:').includes('repas:' + moisDe(jour)) ? session.docs.change('repas:' + moisDe(jour), d => poser(d, jour, f)) : session.docs.ecris('repas:' + moisDe(jour), poser({}, jour, f));
function poser(d, jour, f) { const j = { matin: [], midi: [], gouter: [], soir: [], ...d[jour] }; f(j); if (Object.values(j).some(l => l.length)) d[jour] = j; else delete d[jour]; return d; }
export const joursDeRepas = (de, a) => { const r = []; for (let j = de; j <= a; j = ajouteJours(j, 1)) r.push({ jour: j, repas: journal(j) }); return r; };
export const dernierPoids = () => lis('pesees').sort((a, b) => a.jour.localeCompare(b.jour)).at(-1)?.kg ?? null;
