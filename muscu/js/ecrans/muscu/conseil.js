// Ce que l'appli propose, et la préparation d'une séance. Rien ici ne touche à l'écran.
import { session } from '../../session.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { contexte, infosExo, exoRegle, pauseHaut } from '../contexte.js';
import { propose, creneauxParDefaut, dureeHabituelle, frequenceParDefaut, duHaut, lundiDe, faitesPour } from '../../calculs/semaine.js';
import { avecSolidite } from '../../calculs/suite.js';
import { construit, ligne, total, candidats, exo } from '../../calculs/tirage.js';
import { CATALOGUE } from '../../donnees/corrections.js';
import { jourSeance, musclesTravailles, solideFaite } from '../../calculs/seances.js';
import { joursEntre } from '../../calculs/dates.js';

const heureLa = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const faiteAujourdhui = ctx => ctx.seances.some(s => jourSeance(s) === ctx.aujourdhui && (musclesTravailles(s, ctx).length || solideFaite(s)));

// Toutes les séances à venir, avec leurs muscles. maintenant : ajoute une séance aujourd'hui si rien n'est prévu ni fait.
export function prochaines(ctx, { maintenant = false } = {}) {
  const r = ctx.reglages, prevus = session.docs.lis('creneaux').filter(c => c.jour >= ctx.aujourdhui);
  let l = prevus.length ? prevus : creneauxParDefaut(r.frequence || frequenceParDefaut(ctx.seances, ctx.aujourdhui), ctx.seances, ctx.aujourdhui);
  if (maintenant && !faiteAujourdhui(ctx) && !l.some(c => c.jour === ctx.aujourdhui)) l = [{ id: 'maintenant', jour: ctx.aujourdhui, heure: null, duree: null, muscles: null }, ...l];
  if (maintenant) l = l.map(c => c.jour === ctx.aujourdhui && !c.heure ? { ...c, heure: heureLa() } : c);
  return propose({ seances: ctx.seances, creneaux: l, ctx, aujourdhui: ctx.aujourdhui, espacer: r.espacer, solidite: r.solidite, pause: pauseHaut(ctx) }).map(c => ({ ...c, prevue: prevus.some(p => p.id === c.id), heure: l.find(p => p.id === c.id)?.id === 'maintenant' ? null : prevus.find(p => p.id === c.id)?.heure ?? null }));
}
export function conseilDuMoment(ctx = contexte()) { const l = prochaines(ctx, { maintenant: true }), c = l[0]; return c ? { ...c, duree: c.duree ?? dureeHabituelle(ctx.seances), pourAujourdhui: c.jour === ctx.aujourdhui } : null; }
// Le bloc solidité convient-il à une séance faite maintenant avec ces muscles ?
export function soliditePossible(muscles, ctx) {
  if (!ctx.reglages.solidite || pauseHaut(ctx) || muscles.every(m => m === 'cardio')) return false;
  const lundi = lundiDe(ctx.aujourdhui), jour = 1 + joursEntre(lundi, ctx.aujourdhui) + (new Date().getHours() + new Date().getMinutes() / 60) / 24;
  return !!avecSolidite(faitesPour(ctx.seances.filter(s => joursEntre(jourSeance(s), ctx.aujourdhui) <= 21), lundi, ctx), [{ jour, muscles }], { debut: 1, pause: false, actif: true })[0]?.solidite;
}
export const passagesSolidite = ctx => ctx.seances.filter(solideFaite).length;

// Une séance prête à lire : { plan, avis, infos(id), secondes }.
export function prepare({ muscles, minutes, lieu, solidite, cardio = true }, base = contexte()) {
  const ctx = { ...base, lieu, hautFini: pauseHaut(base) && !duHaut(muscles) }, avec = solidite && (minutes === null || minutes >= 30);
  return { ...construit({ muscles, minutes, solidite: avec, passages: passagesSolidite(ctx), cardio }, ctx), ctx, solidite: avec };
}
// Échauffement d'une séance avec des charges : un cardio doux d'abord, sauf si elle commence déjà par du cardio.
export function chauffePour(plan, ctx) {
  if (ctx.lieu !== 'salle' || !plan.some(p => p.bloc === 'exo' && exo(p.id, ctx)?.m === 'kg')) return null;
  const id = exo(plan[0].id, ctx).m === 'temps' ? null : candidats('cardio', ctx).find(c => CATALOGUE[c.id])?.id;
  return { id: id || null };
}
export const secondesDuPlan = (plan, ctx) => total(plan, ctx);
export const ligneDe = (id, ctx, muscle) => ligne(id, ctx, muscle);
export { infosExo, exoRegle, duHaut, MUSCLES };
