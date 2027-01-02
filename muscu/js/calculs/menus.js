// Idées de repas mises à l'échelle de la cible : on garde les protéines et les légumes, on règle surtout les féculents.
import { MENU } from '../donnees/donnees.js';
import { ALIMENT, valeurs } from './comprendre.js';
import { somme } from './nutrition.js';
export const ORDRE = ['matin', 'midi', 'gouter', 'soir'];
const PAS = { oeuf: 55, pomme: 75, banane: 60, sardines: 95, thon: 56, amande: 7, huile: 5, paincomplet: 40 }, MINI = { oeuf: 55, huile: 5 };
const FECULENTS = new Set(['riz', 'pdt', 'lentilles', 'avoine', 'paincomplet', 'pates', 'semoule', 'quinoa']), LEGERS = new Set(['amande', 'banane', 'fb3', 'huile']);
// Remplaçants d'un aliment refusé, du plus proche au plus lointain, tous dans les listes de courses ou faciles à trouver.
const A_LA_PLACE = [['poulet', 'dinde', 'colin', 'steak5', 'oeuf', 'thon', 'lentilles'], ['colin', 'cabillaud', 'poulet', 'dinde', 'thon', 'oeuf'], ['sardines', 'thon', 'oeuf', 'jambon'], ['riz', 'pates', 'semoule', 'pdt', 'quinoa'], ['pdt', 'riz', 'pates', 'semoule'], ['lentilles', 'pdt', 'riz', 'pates'], ['avoine', 'paincomplet'], ['fb3', 'skyr', 'yaourt'], ['brocoli', 'hv', 'carotte', 'rata'], ['hv', 'brocoli', 'carotte', 'rata'], ['rata', 'hv', 'brocoli', 'carotte'], ['carotte', 'hv', 'brocoli'], ['potage', 'carotte', 'hv'], ['pomme', 'banane', 'orange', 'poire'], ['banane', 'pomme', 'orange', 'poire'], ['oeuf', 'thon', 'fb3', 'poulet'], ['thon', 'sardines', 'oeuf', 'poulet'], ['amande', 'noix', 'fb3'], ['paincomplet', 'avoine', 'pdt']];
export function remplace(id, refuses) { if (!refuses.has(id)) return id; const l = A_LA_PLACE.find(x => x[0] === id) || []; return l.find(x => !refuses.has(x) && ALIMENT.has(x)) || null; }
const cale = (id, g) => { const p = PAS[id] || 10; return Math.max(MINI[id] || p, Math.round(g / p) * p); };
// fixe : l'aliment d'une prise de chaque jour (protéine en poudre…). Sa quantité ne change jamais.
export const alimentDe = x => x.fixe || ALIMENT.get(x.id);
const compte = m => somme(ORDRE.flatMap(r => m[r].map(x => valeurs(alimentDe(x), x.g))));
const PROTEINES = new Set(['poulet', 'dinde', 'colin', 'cabillaud', 'steak5', 'thon', 'sardines', 'jambon', 'oeuf', 'fb3', 'skyr', 'yaourt']);

// chaque : [{ id, g, repas, fixe }], ce qui est pris tous les jours. proteines : au-delà, on sert moins de viande, de poisson et de laitages ;
// mini : en dessous, on en sert plus. faits : { matin: { kcal, p, g, l } }, les repas déjà mangés : ils comptent, et seuls les autres sont proposés.
export function menu(jour, cible, refus = [], { chaque = [], proteines = null, mini = null, faits = {} } = {}) {
  const total = m => somme([compte(m), ...Object.values(faits)]);
  const refuses = new Set(refus), m = Object.fromEntries(ORDRE.map(r => { const l = new Map(); if (faits[r]) return [r, []]; for (const [id, g] of Object.entries(MENU[jour][r])) { const x = remplace(id, refuses); if (!x) continue; const q = x === id ? g : g * ALIMENT.get(id).kcal / ALIMENT.get(x).kcal; l.set(x, (l.get(x) || 0) + Math.min(q, 400)); } return [r, [...l].map(([id, g]) => ({ id, g: cale(id, g), base: g }))]; }));
  for (const { repas, ...x } of chaque) m[repas].push({ ...x, base: x.g });
  if (!cible || ORDRE.every(r => faits[r])) return { ...m, total: total(m) };
  const regle = (qui, k) => { for (const r of ORDRE) for (const x of m[r]) if (!x.fixe && qui(x.id)) x.g = cale(x.id, x.base * k); };
  // On cherche le facteur des féculents, puis des à-côtés, puis de tout, jusqu'à tomber à moins de 2 % de la cible.
  const cherche = (qui, moins, plus) => { let a = moins, b = plus; for (let i = 0; i < 18; i++) { const k = (a + b) / 2; regle(qui, k); if (total(m).kcal < cible) a = k; else b = k; } regle(qui, a); const ka = Math.abs(total(m).kcal - cible); regle(qui, b); if (Math.abs(total(m).kcal - cible) > ka) regle(qui, a); return Math.abs(total(m).kcal - cible) <= cible * .02; };
  const ajuste = () => cherche(id => FECULENTS.has(id), .35, 2) || cherche(id => LEGERS.has(id), .5, 1.6) || cherche(id => !FECULENTS.has(id) && !LEGERS.has(id), .7, 1.5), tous = ORDRE.flatMap(r => m[r]), depart = tous.map(x => x.base);
  ajuste();
  // Trop de protéines avec ce qui est pris chaque jour : on réduit la viande et les laitages par pas, jusqu'à la moitié, et les féculents compensent.
  const reduit = k => { tous.forEach((x, i) => { if (!x.fixe) { x.base = depart[i] * (PROTEINES.has(x.id) ? k : 1); x.g = cale(x.id, x.base); } }); ajuste(); };
  if (proteines && chaque.length) for (let k = .9; k > .45 && total(m).p > proteines; k -= .1) { reduit(k); if (Math.abs(total(m).kcal - cible) > cible * .03) { reduit(k + .1); break; } }
  // Pas assez : plus de viande, de poisson ou de laitages, et moins de féculents, sans dépasser la cible.
  if (mini) for (let k = 1.1; k < 1.65 && total(m).p < mini; k += .1) { reduit(k); if (total(m).kcal > cible * 1.03) { reduit(k - .1); break; } }
  return { ...m, total: total(m) };
}
