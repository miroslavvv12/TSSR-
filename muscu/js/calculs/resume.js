// Contenu du résumé pour le chirurgien et le kiné, sur une période. Le même contenu sert à l'écran et au PDF.
import { HAUT } from '../donnees/donnees.js';
import { exo } from './tirage.js';
import { jourSeance, historiqueExo, meilleure } from './seances.js';
import { parJour, tendance } from './epaule.js';
import { ajouteJours } from './semaine.js';
import { joursEntre } from './dates.js';

export function resume({ seances, sorties, profil, choix, depuis, de, a, complements = [] }, ctx) {
  const dans = j => j >= de && j <= a, s = seances.filter(x => dans(jourSeance(x))), o = sorties.filter(x => dans(x.jour)), t = tendance(sorties, depuis, a), jours = parJour(sorties, de, a);
  // Par semaine de 7 jours, en remontant depuis aujourd'hui.
  const semaines = []; for (let f = a; f >= de; f = ajouteJours(f, -7)) { const d = ajouteJours(f, -6) < de ? de : ajouteJours(f, -6), n = o.filter(x => x.jour >= d && x.jour <= f).length, nj = joursEntre(d, f) + 1; semaines.unshift({ de: d, a: f, n, parJour: n / nj }); }
  const ids = [...new Set(s.flatMap(x => x.exos.filter(y => y.series.length || y.sorti).map(y => y.id)))], exos = ids.map(id => {
    const e = exo(id, ctx), h = historiqueExo(s, id), charge = e?.m === 'kg', dit = z => z && (charge ? `${String(z.kg).replace('.', ',')} kg x ${z.r ?? z.s + ' s'}` : z.r !== null ? z.r + ' fois' : Math.round(z.s) + ' s');
    return { id, nom: e?.n || 'Exercice supprimé', haut: !!e && (!!e.haut || !!e.bras || !!e.risque || e.g.some(m => HAUT.includes(m))), fois: h.length, debut: dit(meilleure(h[0]?.series || [])), fin: dit(meilleure(h.at(-1)?.series || [])), dernier: h.at(-1)?.jour || null, sorties: o.filter(x => x.exo === id).length };
  }).filter(x => x.haut).sort((x, y) => y.sorties - x.sorties || y.fois - x.fois);
  return { complements, de, a, total: o.length, tendance: t, jours, semaines, exos, seances: s.length, epaule: profil?.epaule || 'aucune', kine: choix.kine.map(k => exo(k.id, ctx)?.n).filter(Boolean), autorises: choix.autorises.map(k => exo(k, ctx)?.n).filter(Boolean), horsSeance: o.filter(x => !x.seance).length, jamais: o.filter(x => x.rentree === false).length };
}
