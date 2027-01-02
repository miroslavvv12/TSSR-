// Liste de courses de la semaine, tenue dans un budget.
import { LISTE_COURSES, NUTRITION_COURSES } from '../donnees/corrections.js';
import { ALIMENT, valeurs } from './comprendre.js';
import { lundiDe } from './semaine.js';
export const BUDGET = [50, 60], RAYONS = [...new Set(LISTE_COURSES.map(l => l[0]))];
const cents = x => Math.round(x * 100) / 100;
export const total = lignes => cents(lignes.reduce((t, l) => t + l.prix * l.n, 0));
export const caddie = lignes => cents(lignes.reduce((t, l) => t + (l.coche ? l.prix * l.n : 0), 0));
export function ligneListe([rayon, nom, format, prix, n], k, prixVus = {}) { return { rayon, nom, format, prix: prixVus[nom] ?? prix, n: n[k], coche: false }; }
// Une liste par semaine, à tour de rôle : ce qui se garde (riz, huile, amandes) n'est racheté que quand il manque.
export function semaine(k, prixVus = {}, refus = new Set()) { return LISTE_COURSES.map(l => ligneListe(l, k, prixVus)).map(l => refus.has(NUTRITION_COURSES[l.nom]?.[0]) ? { ...l, n: 0 } : l); }
export function neuve(avant, jour, { refus = new Set() } = {}) { const k = avant && avant.semaine ? (avant.liste + 1) % 4 : 0, prix = avant?.prix || {}; return { min: avant?.min ?? BUDGET[0], max: avant?.max ?? BUDGET[1], liste: k, semaine: lundiDe(jour), prix, lignes: [...semaine(k, prix, refus), ...(avant?.lignes || []).filter(l => !NUTRITION_COURSES[l.nom] && l.n).map(l => ({ ...l, coche: false }))] }; }

const apport = l => { const x = NUTRITION_COURSES[l.nom]; return x ? valeurs(ALIMENT.get(x[0]), x[1]) : { kcal: 0, p: 0 }; };
// Ce que la liste apporte par jour, si elle est mangée en 7 jours.
export function parJour(lignes) { const t = lignes.reduce((s, l) => { const a = apport(l); return { kcal: s.kcal + a.kcal * l.n, p: s.p + a.p * l.n }; }, { kcal: 0, p: 0 }); return { kcal: Math.round(t.kcal / 7 / 10) * 10, p: Math.round(t.p / 7) }; }
// Ramène la liste dans le budget : enlève d'abord ce qui apporte le moins de protéines par euro, ajoute d'abord ce qui en apporte le plus.
const PROTEGES = /^Légumes$|^Fruits$/;
export function ajuste(lignes, min, max) {
  const l = lignes.map(x => ({ ...x })), rend = x => (apport(x).p + apport(x).kcal / 60) / Math.max(.1, x.prix), change = []; let garde = 60;
  while (total(l) > max && garde--) { const x = l.filter(y => y.n > 0 && !y.coche).sort((a, b) => (PROTEGES.test(a.rayon) && a.n < 2) - (PROTEGES.test(b.rayon) && b.n < 2) || rend(a) - rend(b))[0]; if (!x) break; x.n--; change.push([x.nom, -1]); }
  while (total(l) < min && garde--) { const reste = max - total(l), x = l.filter(y => y.prix <= reste && y.n < 3 && apport(y).p > 0).sort((a, b) => a.n - b.n || rend(b) - rend(a))[0]; if (!x) break; x.n++; change.push([x.nom, 1]); }
  return { lignes: l, change, tient: total(l) >= min && total(l) <= max };
}
