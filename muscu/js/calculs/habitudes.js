// « Comme d'habitude » : le repas que l'on remet le plus souvent, sinon celui de la veille. Rien n'est noté sans un toucher.
import { ajouteJours } from './semaine.js';

export const RECUL = 21;
const signature = l => [...new Set(l.map(x => x.a || x.nom.toLowerCase()))].sort().join('|');
// lis(jour) : le journal d'un jour. exclus : les aliments déjà notés à part, dans « Chaque jour ».
// Renvoie { lignes, fois, jour }, ou null. Les quantités sont celles de la dernière fois.
export function habitude(lis, jour, repas, exclus = []) {
  const vus = new Map();
  for (let k = 1; k <= RECUL; k++) { const j = ajouteJours(jour, -k), l = (lis(j)[repas] || []).filter(x => !exclus.includes(x.a)); if (!l.length) continue; const s = signature(l), v = vus.get(s); if (v) v.fois++; else vus.set(s, { lignes: l, fois: 1, jour: j, recul: k }); }
  const b = [...vus.values()].sort((x, y) => y.fois - x.fois || x.recul - y.recul)[0];
  return b && (b.fois > 1 || b.recul === 1) ? { lignes: b.lignes, fois: b.fois, jour: b.jour } : null;
}
