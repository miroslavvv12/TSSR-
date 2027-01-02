// Choix des exercices d'une séance, et durée estimée.
import { CATALOGUE, PAIRES_SOLIDITE } from '../donnees/corrections.js';
import { HAUT, NIVEAUX, SOLIDITE } from '../donnees/donnees.js';
import { melange } from './hasard.js';

export const PAR_MUSCLE = 4;

// contexte : { lieu, niveau, epaules, elastiques, autorises:Set, kine:Set, derniers:Map(id -> jour), perso:{}, hautFini }
export const exo = (id, ctx) => CATALOGUE[id] || ctx?.perso?.[id];
export const tousLesExos = ctx => ({ ...CATALOGUE, ...ctx?.perso });
export const niveauEpaule = e => e.risque ? 'risque' : e.haut ? 'haut' : e.bras ? 'bras' : 'aucun';

// Raison pour laquelle l'appli ne propose pas un exercice d'elle-même, ou '' si elle le peut.
// Rien n'est interdit : tout exercice peut être ajouté à une séance depuis le catalogue.
// epaules : « libre », « choix » (ceux qui la chargent beaucoup, un par un) ou « doux » ; c'est l'utilisateur qui règle.
// autorises : exercices que l'utilisateur a demandé à se voir proposer.
export function refus(id, e, ctx, muscle = null) {
  if (e.prog) return 'programme';
  if (ctx.kine?.has(id)) return 'kine';
  if (ctx.absents?.has(id)) return 'absent';
  if (e.risque && ctx.epaules !== 'libre' && !ctx.autorises?.has(id)) return 'risque';
  if ((e.tech || 1) > (ctx.niveau ?? 0) + 1 && !ctx.autorises?.has(id)) return 'technique';
  if (e.elastique && !ctx.elastiques) return 'elastique';
  if (ctx.lieu === 'maison' && e.salle) return 'lieu';
  if (ctx.epaules === 'doux' && (e.haut || e.risque || (muscle && HAUT.includes(muscle) && !e.bras))) return 'doux';
  if (ctx.hautFini && (e.haut || e.bras || e.risque || e.g.some(m => HAUT.includes(m)))) return 'hautFini';
  return '';
}

// À rang égal, les exercices avec charge passent avant : ce sont eux qui permettent de progresser.
// Plus petit = proposé plus tôt : muscle principal d'abord ; pour le haut du corps, avec charge avant les doux.
function rang(e, muscle) {
  const n = niveauEpaule(e);
  const doux = HAUT.includes(muscle) ? { haut: 0, risque: 0, aucun: 1, bras: 2 }[n] : 0;
  return (e.g[0] === muscle ? 0 : 10) + doux + (e.apoint ? 5 : 0);
}

export function candidats(muscle, ctx) {
  return Object.entries(tousLesExos(ctx)).filter(([id, e]) => e.g.includes(muscle) && !refus(id, e, ctx, muscle))
    .map(([id, e], i) => ({ id, r: rang(e, muscle), sans: e.m === 'kg' ? 0 : 1, i })).sort((a, b) => a.r - b.r || a.sans - b.sans || a.i - b.i);
}

// 2 exercices de base, toujours les mêmes, puis ceux qui ont été faits il y a le plus longtemps.
export function tire(muscles, ctx, { parMuscle = PAR_MUSCLE } = {}) {
  const pris = new Set(), groupes = [], manques = [];
  for (const muscle of muscles) {
    const libres = candidats(muscle, ctx).filter(c => !pris.has(c.id));
    const voulu = muscle === 'cardio' ? 1 : parMuscle;
    const base = libres.slice(0, Math.min(2, voulu));
    const autres = libres.slice(base.length).sort((a, b) => a.r - b.r || (ctx.derniers?.get(a.id) || '').localeCompare(ctx.derniers?.get(b.id) || '') || a.i - b.i);
    const choisis = [...base, ...autres].slice(0, voulu).map(c => c.id);
    choisis.forEach(id => pris.add(id));
    groupes.push({ muscle, exos: choisis });
    if (choisis.length < voulu) manques.push({ muscle, n: choisis.length, voulu });
  }
  return { groupes, manques };
}

// Exercices qui peuvent remplacer celui-ci dans la séance, les plus proches d'abord.
export function remplacants(id, dejaPris, ctx) {
  const e = exo(id, ctx), m = e.g[0];
  return candidats(m, ctx).map(c => c.id).filter(x => !dejaPris.includes(x));
}

// Le plus proche qui ne charge pas l'épaule, ou null.
export const sansEpaule = (id, dejaPris, ctx) => remplacants(id, dejaPris, ctx).find(x => ['bras', 'aucun'].includes(niveauEpaule(exo(x, ctx)))) || null;
export const chargeEpaule = e => !!(e.haut || e.risque);

/* ---- Durée, en secondes ---- */
export const reposDe = ctx => ctx.repos ?? NIVEAUX[ctx.niveau].repos;
export function temps(p, ctx) {
  const e = exo(p.id, ctx);
  if (e.m === 'temps') return p.minutes * 60;
  if (e.m === 'iso') return e.blocs.length * 76 + 30;
  return p.series * (45 + (p.repos ?? reposDe(ctx))) + 60;
}
export const total = (plan, ctx) => plan.reduce((t, p) => t + temps(p, ctx), 0);

const seriesDe = (e, ctx) => e.m === 'iso' ? e.blocs.length : e.m === 'temps' ? 1 : NIVEAUX[ctx.niveau].series;
export const ligne = (id, ctx, muscle = null) => {
  const e = exo(id, ctx);
  return { id, muscle: muscle || e.g[0], bloc: 'exo', series: seriesDe(e, ctx), ...(e.m === 'temps' ? { minutes: 20 } : {}) };
};

// Bloc solidité : deux exercices légers en fin de séance. La paire change d'un passage à l'autre, sans répéter un exercice déjà prévu.
export function blocSolidite(plan, passages, ctx) {
  const pris = plan.map(p => p.id), ok = id => !pris.includes(id) && !refus(id, exo(id, ctx), ctx);
  const sans = SOLIDITE.sansMateriel, paires = ctx.lieu === 'maison' || ctx.epaules === 'doux' ? [sans] : [PAIRES_SOLIDITE[passages % 2], PAIRES_SOLIDITE[(passages + 1) % 2], sans];
  const paire = paires.find(p => p.every(ok)) || [...new Set(paires.flat())].filter(ok).slice(0, 2);
  return paire.map(id => { const e = exo(id, ctx); return { id, muscle: 'epaules', bloc: 'solidite', series: e.m === 'iso' ? e.blocs.length : SOLIDITE.series, repos: SOLIDITE.repos }; });
}

// Construit la séance pour une durée en minutes (null : libre).
export function construit({ muscles, minutes = null, solidite = false, passages = 0, cardio = true }, ctx) {
  const { groupes, manques } = tire(muscles, ctx);
  const plan = groupes.flatMap(g => g.exos.map(id => ligne(id, ctx, g.muscle)));
  const fin = solidite ? blocSolidite(plan, passages, ctx) : [];
  const cible = minutes === null ? null : minutes * 60 - total(fin, ctx), avis = [];
  const seulCardio = plan.length > 0 && plan.every(p => p.muscle === 'cardio');
  for (const m of manques) avis.push({ genre: 'manque', ...m });
  if (cible !== null && seulCardio) plan[0].minutes = Math.max(5, Math.round(cible / 60));
  else if (cible !== null && plan.length) {
    const c = plan.find(p => p.muscle === 'cardio'); if (c) c.minutes = Math.min(20, Math.max(5, Math.round(minutes / 4)));
    const raccourcie = total(plan, ctx) > cible;
    while (total(plan, ctx) > cible) {
      const n = {}; for (const p of plan) n[p.muscle] = (n[p.muscle] || 0) + 1;
      const max = Math.max(...Object.values(n));
      if (max <= 1) { avis.push({ genre: 'court', muscles: muscles.length, possible: Math.max(1, compte(plan, cible, ctx)) }); break; }
      const m = [...muscles].reverse().find(x => n[x] === max);
      plan.splice(plan.findLastIndex(p => p.muscle === m), 1);
    }
    if (!raccourcie) for (const p of plan) {
      if (['iso', 'temps'].includes(exo(p.id, ctx).m)) continue;
      p.series++;
      if (total(plan, ctx) > cible) { p.series--; break; }
    }
    const reste = Math.floor((cible - total(plan, ctx)) / 60);
    const velo = reste >= 5 && cardio && !plan.some(p => p.muscle === 'cardio') && candidats('cardio', ctx)[0];
    if (velo) plan.push({ ...ligne(velo.id, ctx, 'cardio'), bloc: 'cardio', minutes: reste });
  }
  return { plan: [...plan.filter(p => p.bloc !== 'cardio'), ...fin, ...plan.filter(p => p.bloc === 'cardio')], avis };
}
// Combien de muscles tiennent dans le temps choisi, avec un exercice chacun.
function compte(plan, cible, ctx) { let t = 0, n = 0; for (const p of plan) { t += temps(p, ctx); if (t > cible) break; n++; } return n; }

export const melangeSeance = plan => { const a = plan.filter(p => p.bloc === 'exo'), b = plan.filter(p => p.bloc !== 'exo'); return [...melange(a), ...b]; };
