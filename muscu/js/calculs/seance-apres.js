// Une séance faite sans l'appli, ou déjà faite et qu'on veut refaire : d'un plan à une séance enregistrée, et l'inverse.
import { exo, ligne, temps, total } from './tirage.js';
import { ligneSeance } from './seance-en-cours.js';

// Les séries sont toutes supposées faites comme prévu : on les corrige ensuite, une par une. infos(id) : les conseils du jour.
export function seanceFaite({ id, plan, debut, minutes, muscles, lieu, nom = null, infos }, ctx) {
  const k = minutes * 60000 / Math.max(1, total(plan, ctx)); let t = debut;
  const exos = plan.map(p => {
    const e = exo(p.id, ctx), c = ligneSeance(p, ctx, infos(p.id)).cible, n = e.m === 'temps' ? 1 : p.series, d = temps(p, ctx) * k, t0 = t, enTemps = e.m === 'temps' || e.m === 'iso' || e.u === 's' || e.secondes; t += d;
    return { id: p.id, bloc: p.bloc, temps: Math.round(d), avis: null, sorti: false, cible: c.r ?? c.s ?? null, series: Array.from({ length: n }, (_, i) => ({ kg: e.m === 'kg' ? c.kg : null, r: enTemps ? null : c.r, s: enTemps ? c.s ?? 50 : null, fin: Math.round(t0 + d * (i + 1) / n) })) };
  });
  return { id, debut, fin: debut + minutes * 60000, pause: 0, lieu, niveau: ctx.niveau, but: ctx.but ?? null, note: null, duree: minutes, muscles, nom, exos };
}

// Les mêmes exercices, dans le même ordre, avec autant de séries. Les charges ne sont pas recopiées : l'appli donne celles d'aujourd'hui.
export function planRefait(s, ctx) {
  return s.exos.filter(x => x.series.length && exo(x.id, ctx)).map(x => {
    const e = exo(x.id, ctx), p = { ...ligne(x.id, ctx), bloc: x.bloc };
    if (e.m === 'temps') return { ...p, minutes: Math.max(1, Math.round(x.series.reduce((a, y) => a + (y.s || 0), 0) / 60)) };
    return e.m === 'iso' ? p : { ...p, series: Math.min(10, x.series.length) };
  });
}
