// Sorties d'épaule : compteur, tendance, et ce qu'elles changent dans les séances.
import { joursEntre } from './dates.js';
import { ajouteJours } from './semaine.js';

const dans = (sorties, de, a) => sorties.filter(s => s.jour >= de && s.jour <= a).length;
export const parJour = (sorties, debut, fin) => { const r = []; for (let j = debut; j <= fin; j = ajouteJours(j, 1)) r.push({ jour: j, n: dans(sorties, j, j) }); return r; };

// Moyenne par jour sur les 7 derniers jours, comparée aux 7 d'avant. null tant qu'il n'y a pas 7 jours de recul.
export function tendance(sorties, depuis, aujourdhui) {
  const sem = i => { const fin = ajouteJours(aujourdhui, -7 * i), de = ajouteJours(fin, -6); return joursEntre(depuis, de) < 0 ? null : dans(sorties, de, fin) / 7; };
  const [cette, avant, encoreAvant] = [sem(0), sem(1), sem(2)];
  return { cette, avant, hausse: cette !== null && avant !== null && encoreAvant !== null && cette > avant && avant > encoreAvant };
}

// Un exercice qui fait sortir l'épaule sur deux séances différentes n'est plus tiré au sort : il va dans « À montrer au kiné ».
// Un exercice remis par l'utilisateur ne compte que ce qui s'est passé depuis.
export function aMontrer(seances, { kine, remis }, jourSeance) {
  const deja = new Set(kine.map(k => k.id)), n = {};
  for (const s of seances) for (const id of new Set(s.exos.filter(x => x.sorti).map(x => x.id))) {
    const r = remis.find(x => x.id === id);
    if (!r || jourSeance(s) > r.jour) n[id] = (n[id] || 0) + 1;
  }
  return Object.keys(n).filter(id => n[id] >= 2 && !deja.has(id));
}
