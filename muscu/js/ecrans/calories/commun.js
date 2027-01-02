// Ce que partagent les écrans de Calories : les aliments (appli, perso, recettes, Ciqual), la cible, l'ajout au journal.
import { session } from '../../session.js';
import { identifiant } from '../../stockage/schema.js';
import { ALIMENT, aRetenir, prepareCiqual, parCode, valeurs, autreEtat } from '../../calculs/comprendre.js';
import { calcule, somme } from '../../calculs/nutrition.js';
import { ageActuel } from '../../calculs/dates.js';
import { changeJournal, dernierPoids } from '../contexte.js';
import { nb } from '../formats.js';

let table = null;
export const ciqual = () => table;
export async function chargeCiqual() { table ||= prepareCiqual(await (await fetch(new URL('../../donnees/ciqual.json', import.meta.url))).json()); return table; }

// Une recette devient un aliment : ses valeurs pour 100 g, et sa part.
export function recetteEnAliment(r) {
  const l = r.ingredients.map(i => ({ a: aliment(i.a), g: i.g })).filter(x => x.a), poids = l.reduce((t, x) => t + x.g, 0), t = somme(l.map(x => valeurs(x.a, x.g))), k = poids ? 100 / poids : 0;
  return { id: r.id, nom: r.nom, kcal: t.kcal * k, p: t.p * k, g: t.g * k, l: t.l * k, portion: Math.max(1, Math.round(poids / r.parts)), unite: 'part', famille: 'Mes recettes', total: t, poids };
}
export const mesAliments = () => session.docs.lis('alimentsPerso').map(a => ({ ...a, famille: a.code ? 'Scanné' : 'Mes aliments', perso: true }));
export const mesRecettes = () => session.docs.lis('recettes').map(recetteEnAliment);
export const perso = () => [...mesAliments(), ...mesRecettes()];
export const aliment = id => ALIMENT.get(id) || mesAliments().find(a => a.id === id) || (session.docs.lis('recettes').some(r => r.id === id) ? recetteEnAliment(session.docs.lis('recettes').find(r => r.id === id)) : null) || parCode(id, table);
export const options = () => ({ perso: perso(), ciqual: table, cru: session.docs.lis('choixAliments').cru, appris: session.docs.lis('choixAliments').mots });

export const ligneDe = (a, q) => ({ id: identifiant('l'), a: a.id, nom: a.nom, q, ...valeurs(a, q) });
export const ligneLibre = (nom, kcal) => ({ id: identifiant('l'), a: null, nom: nom || 'Calories saisies', q: null, kcal, p: 0, g: 0, l: 0 });
export const copie = l => l.map(x => ({ ...x, id: identifiant('l') }));
export async function ajoute(jour, repas, lignes) {
  await changeJournal(jour, j => { j[repas].push(...lignes); }); const ids = lignes.map(l => l.a).filter(Boolean);
  if (ids.length) await session.docs.change('choixAliments', c => { c.recents = [...new Set([...ids, ...c.recents])].slice(0, 40); });
}
// Mots choisis ou corrigés dans « Vérifie » : la prochaine fois, ils seront compris du premier coup. [[memo, ligne]]
export async function retiens(paires) {
  const l = paires.map(([m, x]) => aRetenir(m, x)).filter(Boolean); if (!l.length) return 0;
  await session.docs.change('choixAliments', c => { for (const [k, v] of l) { delete c.mots[k]; c.mots[k] = v; } for (const k of Object.keys(c.mots).slice(0, -1500)) delete c.mots[k]; }); return l.length;
}
// « 200 g », « 1 tranche (45 g) », « 2 parts (500 g) ».
export function quantite(l) {
  if (l.q === null) return 'quantité non notée'; const a = l.a && aliment(l.a), n = a && a.portion !== 100 ? l.q / a.portion : null, u = a?.unite || '';
  return n && Number.isInteger(Math.round(n * 2) / 2 * 2) && Math.abs(n - Math.round(n * 2) / 2) < .02 && n <= 12 ? `${nb(l.q, 0)} g · ${n === .5 ? '½' : nb(n, 1)} ${n >= 2 ? pluriel(u) : u}` : nb(l.q, 0) + ' g';
}
const pluriel = u => { const [t, ...s] = u.split(/(?= (?:de|à|entière) ?)/); return (/^c\.|[sx]$/.test(t) ? t : /eau$/.test(t) ? t + 'x' : t + 's') + s.join(''); };
export const etat = a => { const x = a && autreEtat(a.id); return x ? x.etat : null; };
export function cible() { const p = session.docs.lis('profil'), kg = dernierPoids(); return p && kg ? calcule({ ...p, poids: kg, age: ageActuel(p), but: session.docs.lis('reglages').but }) : null; }
