// Mes recettes : des ingrédients, un nombre de parts, et les calories d'une part.
import { session } from '../../session.js';
import { identifiant } from '../../stockage/schema.js';
import { h, icone, montre, page, bouton, champ, liste, feuille, annonce } from '../dom.js';
import { nb } from '../formats.js';
import { mesRecettes, recetteEnAliment, aliment, chargeCiqual } from './commun.js';
import { choisisQuantite } from './quantite.js';

export async function ecran({ retour }) {
  await chargeCiqual().catch(() => {}); const ici = () => ecran({ retour }), l = mesRecettes();
  montre(page({ titre: 'Mes recettes', retour, actions: [bouton('Nouvelle recette', () => edite({ retour: ici }))] }, h('p', { class: 'chapeau' }, 'Une recette se note ensuite en un geste, à la part : écris son nom dans le champ de Calories.'), l.length ? liste(...l.map(r => h('button', { type: 'button', class: 'ligne', onclick: () => edite({ id: r.id, retour: ici }) }, h('span', { class: 'corps' }, r.nom, h('small', {}, `Une part : ${nb(r.portion, 0)} g, ${nb(r.p * r.portion / 100, 0)} g de protéines`)), h('span', { class: 'valeur nb fort' }, nb(r.kcal * r.portion / 100, 0) + ' kcal'), icone('suite')))) : null));
}
export function edite({ id = null, retour, depart = null }) {
  const r = structuredClone(id ? session.docs.lis('recettes').find(x => x.id === id) : depart || { nom: '', parts: 2, ingredients: [] }); let nom = r.nom;
  function affiche() {
    const c = champ({ nom: 'Nom', valeur: nom, max: 80 }); c.saisie.addEventListener('input', () => { nom = c.valeur; }); const t = recetteEnAliment({ ...r, id: 'x', nom: nom || 'x' }), parts = v => { r.parts = Math.max(1, Math.min(50, v)); affiche(); };
    const ligne = (x, i) => { const a = aliment(x.a); return h('button', { type: 'button', class: 'ligne', onclick: async () => { const q = a ? await choisisQuantite(a, x.g, { valider: 'Valider', plus: [['Retirer', 'retire']] }) : 'retire'; if (q === 'retire') r.ingredients.splice(i, 1); else if (q) r.ingredients[i] = { a: q.a.id, g: q.q }; else return; affiche(); } }, h('span', { class: 'corps' }, a?.nom || 'Aliment supprimé', h('small', {}, nb(x.g, 0) + ' g')), h('span', { class: 'valeur nb' }, a ? nb(a.kcal * x.g / 100, 0) + ' kcal' : '–')); };
    montre(page({ titre: id ? 'Modifier la recette' : 'Nouvelle recette', retour, actions: [bouton('Enregistrer', async () => { if (!nom.trim()) return c.dit('Donne-lui un nom.'); if (!r.ingredients.length) return annonce('Ajoute au moins un ingrédient.'); const n = { id: id || identifiant('r'), nom: nom.trim(), parts: r.parts, ingredients: r.ingredients }; await session.docs.change('recettes', x => [...x.filter(y => y.id !== n.id), n]); retour(); annonce('Recette enregistrée.'); })] }, c.noeud,
      h('div', { class: 'carte entre' }, h('span', { class: 'fort' }, 'Nombre de parts'), h('div', { class: 'compteur' }, h('button', { type: 'button', class: 'rond-plein', 'aria-label': 'Une part de moins', onclick: () => parts(r.parts - 1) }, icone('moins')), h('b', { class: 'nb' }, String(r.parts)), h('button', { type: 'button', class: 'rond-plein', 'aria-label': 'Une part de plus', onclick: () => parts(r.parts + 1) }, icone('plus')))),
      h('h2', {}, 'Ingrédients'), r.ingredients.length ? liste(...r.ingredients.map(ligne)) : h('p', { class: 'aide' }, 'Pèse-les avant cuisson, ou choisis « pesé cuit ».'), h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('./recherche.js')).ecran({ retour: affiche, titre: 'Ingrédient', choisit: y => { if (!y.a) return annonce('Il faut un aliment avec ses valeurs, pas seulement des calories.'); r.ingredients.push({ a: y.a, g: y.q }); affiche(); } }) }, icone('plus'), 'Ajouter un ingrédient'),
      r.ingredients.length ? h('div', { class: 'carte heros' }, h('p', {}, `Une part (${nb(t.portion, 0)} g)`), h('p', { class: 'tres-grand nb' }, nb(t.kcal * t.portion / 100, 0), h('small', {}, ' kcal')), h('p', {}, `${nb(t.p * t.portion / 100, 0)} g de protéines, ${nb(t.g * t.portion / 100, 0)} g de glucides, ${nb(t.l * t.portion / 100, 0)} g de lipides`)) : null,
      id ? bouton('Supprimer', async () => { if (!await feuille({ titre: 'Supprimer cette recette ?', danger: true, texte: 'Ton journal garde les repas où elle apparaît.', boutons: [['Supprimer', true], ['Annuler', null]] })) return; await session.docs.change('recettes', x => x.filter(y => y.id !== id)); await session.docs.change('choixAliments', y => { y.favoris = y.favoris.filter(z => z !== id); y.recents = y.recents.filter(z => z !== id); }); retour(); annonce('Recette supprimée.'); }, { genre: 'danger-discret' }) : null));
  }
  chargeCiqual().catch(() => {}).then(affiche);
}
