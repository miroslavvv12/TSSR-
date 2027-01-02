// Ajout classique : recherche, récents, favoris, repas habituels, mes aliments et mes recettes.
import { session } from '../../session.js';
import { cherche } from '../../calculs/comprendre.js';
import { somme } from '../../calculs/nutrition.js';
import { h, icone, montre, page, section, liste } from '../dom.js';
import { nb, pluriel } from '../formats.js';
import { aliment, mesAliments, mesRecettes, options, chargeCiqual, copie } from './commun.js';
import { choisisQuantite } from './quantite.js';
import { demandeCalories } from './analyse.js';

// choisit(ligne) : une seule ligne ; sinon ajoute(lignes) sert aux repas habituels.
export async function ecran({ retour, choisit, plusieurs = null, texte = '', titre = 'Ajouter un aliment' }) {
  await chargeCiqual(); const c = session.docs.lis('choixAliments'), ici = () => ecran({ retour, choisit, plusieurs, texte: champ.value, titre }), fav = new Set(c.favoris);
  const champ = h('input', { type: 'search', placeholder: 'Chercher parmi 3 400 aliments', 'aria-label': 'Chercher un aliment', autocomplete: 'off', autocorrect: 'off', enterkeyhint: 'search', valeur: texte, oninput: () => dessine() }), zone = h('div', { class: 'section' });
  const prend = async a => { const x = fav.has(a.id), r = await choisisQuantite(a, a.portion, { plus: [[x ? 'Retirer des favoris' : 'Mettre en favori', 'fav'], ...(a.perso ? [['Modifier', 'modifie']] : [])] }); if (r === 'fav') { await session.docs.change('choixAliments', d => { d.favoris = x ? d.favoris.filter(y => y !== a.id) : [a.id, ...d.favoris]; }); return ici(); } if (r === 'modifie') return (await import('./aliment-perso.js')).ecran({ id: a.id, retour: ici }); if (r) choisit(r.ligne); };
  const ligne = a => h('button', { type: 'button', class: 'ligne', onclick: () => prend(a) }, h('span', { class: 'corps' }, a.nom, h('small', {}, a.unite === 'portion de 100 g' ? `${nb(a.kcal, 0)} kcal pour 100 g` : `${nb(a.kcal * a.portion / 100, 0)} kcal par ${a.unite} (${nb(a.portion, 0)} g)`)), fav.has(a.id) ? h('span', { class: 'favori' }, icone('etoile')) : null, icone('plus')), bloc = (t, l) => l.length ? section(t, liste(...l.map(ligne))) : null;
  function dessine() {
    const q = champ.value.trim(); if (q) { const l = cherche(q, { ...options(), max: 40 }); return zone.replaceChildren(l.length ? liste(...l.map(ligne)) : h('p', { class: 'encadre' }, 'Aucun aliment ne correspond. Tu peux le créer, ou saisir directement les calories.')); }
    const types = plusieurs ? session.docs.lis('repasTypes') : []; zone.replaceChildren(...[types.length ? section('Repas habituels', liste(...types.map(t => h('button', { type: 'button', class: 'ligne', onclick: () => plusieurs(copie(t.lignes), t) }, h('span', { class: 'corps' }, t.nom, h('small', {}, `${pluriel(t.lignes.length, 'aliment')} · ${nb(somme(t.lignes).kcal, 0)} kcal`)), icone('plus'))))) : null, bloc('Favoris', c.favoris.map(aliment).filter(Boolean)), bloc('Récents', c.recents.map(aliment).filter(Boolean).slice(0, 15)), bloc('Mes recettes', mesRecettes()), bloc('Mes aliments', mesAliments())].filter(Boolean)); if (!zone.children.length) zone.append(h('p', { class: 'aide' }, 'Tes aliments récents et tes favoris apparaîtront ici.'));
  }
  dessine();
  montre(page({ titre, retour }, h('div', { class: 'recherche' }, icone('loupe'), champ), h('div', { class: 'ajouts' }, h('button', { type: 'button', onclick: async () => { const l = await demandeCalories(); if (l) choisit(l); } }, icone('crayon'), 'Saisir des calories'), h('button', { type: 'button', onclick: async () => (await import('./code-barres.js')).ecran({ retour: ici, trouve: a => { ici(); prend(a); } }) }, icone('code'), 'Code-barres'), h('button', { type: 'button', onclick: async () => (await import('./aliment-perso.js')).ecran({ nom: champ.value.trim(), retour: ici }) }, icone('plus'), 'Créer un aliment')), zone));
}
