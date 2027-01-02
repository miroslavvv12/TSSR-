// Outils pour charger juste : charge maximale estimée, disques à mettre, montée en charge.
const centi = x => Math.round(x * 100) / 100;

// Charge qu'on soulèverait une seule fois, estimée avec la formule d'Epley : charge × (1 + répétitions / 30).
// Au-delà de 10 répétitions, l'erreur grandit trop : rien n'est affiché.
export const MAX_REPS = 10;
export const estime = (kg, r) => r === 1 ? kg : kg * (1 + r / 30);
// corps : poids du corps, pour un exercice lesté. C'est le total qui est soulevé ; le résultat reste la charge du lest.
export function maxEstime(series, corps = 0) {
  let m = null; for (const x of series) if ((x.kg || 0) + corps > 0 && x.r >= 1 && x.r <= MAX_REPS) { const v = estime((x.kg || 0) + corps, x.r) - corps; if (!m || v > m.kg) m = { kg: v, de: x }; }
  return m && { kg: Math.round(m.kg * 2) / 2, de: m.de };
}
// Charge pour un autre nombre de répétitions, avec 5 % de marge, arrondie à la plaque du dessous.
export const chargePour = (kg, de, vers, p, corps = 0) => centi(Math.max(corps ? 0 : p, Math.floor((estime(kg + corps, de) / (1 + vers / 30) * .95 - corps) / p + 1e-9) * p));

// Disques de chaque côté de la barre. reste : ce qui manque quand la charge ne tombe pas juste.
export const DISQUES = [25, 20, 15, 10, 5, 2.5, 1.25];
export function disques(kg, barre) {
  if (!(kg >= barre)) return null;
  let r = (kg - barre) / 2; const l = []; for (const d of DISQUES) while (r >= d - 1e-9) { l.push(d); r = centi(r - d); }
  return { barre, cote: l, reste: centi(r * 2) };
}

// Séries légères avant la vraie charge : une seule pour un débutant ou une charge modérée, deux dès 50 kg, trois dès 100 kg.
const PALIERS = { 1: [[.5, 10]], 2: [[.5, 8], [.75, 4]], 3: [[.4, 8], [.6, 5], [.8, 3]] };
export function montee(kg, r, e, niveau) {
  if (e.lest) return kg > 0 ? [{ kg: 0, r: Math.min(5, r ?? 5) }] : [];   // quelques répétitions sans le disque
  if (e.barre && kg <= e.barre) return [];   // rien de plus léger que la barre vide
  const n = niveau < 1 || kg < 50 ? 1 : kg < 100 ? 2 : 3, l = [];
  for (const [part, reps] of PALIERS[n]) { let c = Math.floor((kg ?? 0) * part / e.p + 1e-9) * e.p; if (e.barre) c = Math.max(c, e.barre); c = centi(c); if (c > 0 && c < kg && c !== l.at(-1)?.kg) l.push({ kg: c, r: n === 1 ? Math.min(reps, r ?? reps) : reps }); }
  return l;
}
