// « Qu'est-ce que tu as mangé ? » : ce que l'appli a compris, à corriger d'un toucher avant de valider.
import { comprends, autreEtat } from '../../calculs/comprendre.js';
import { REPAS } from '../../donnees/donnees.js';
import { somme } from '../../calculs/nutrition.js';
import { nombreSaisi } from '../../calculs/dates.js';
import { h, icone, montre, page, bouton, feuille, champ, annonce } from '../dom.js';
import { nb } from '../formats.js';
import { terme } from '../glossaire.js';
import { options, ligneDe, ligneLibre, ajoute, retiens, quantite, aliment } from './commun.js';
import { choisisQuantite } from './quantite.js';

export async function demandeCalories(nom = '', kcal = null) {
  const n = champ({ nom: 'Nom', valeur: nom, max: 80 }), k = champ({ nom: 'Calories', mode: 'numeric', unite: 'kcal', max: 5, valeur: kcal === null ? '' : String(Math.round(kcal)) });
  for (;;) { if (!await feuille({ titre: 'Saisir les calories', texte: [n.noeud, k.noeud], boutons: [[kcal === null ? 'Ajouter' : 'Enregistrer', true], ['Annuler', null]] })) return null; const v = nombreSaisi(k.valeur); if (v !== null && v <= 20000) return ligneLibre(n.valeur.trim(), v); k.dit('Entre un nombre.'); }
}
export function ecran({ phrase, jour, repas, retour, fini }) {
  const l = comprends(phrase, options()).map(x => x.reconnu ? { ...(x.aliment && x.q ? ligneDe(x.aliment, x.q) : { ...ligneLibre(x.nom, x.kcal), q: x.q, p: x.p, g: x.g, l: x.l }), suppose: x.suppose, memo: x.memo } : { inconnu: x.texte, proches: x.proches, nb: x.nb, unite: x.unite, memo: x.memo }); let ou = repas;
  // Ce qui est choisi ou corrigé à la main est retenu, sauf une quantité pesée, qui change à chaque fois.
  const garde = (i, ligne, retenir = true) => { const { memo } = l[i]; l[i] = { ...ligne, memo, retenir: retenir || l[i].retenir }; affiche(); };
  async function corrige(i) { const x = l[i], a = aliment(x.a); if (!a) { const y = await demandeCalories(x.nom, x.kcal); if (y) garde(i, y); return; } const r = await choisisQuantite(a, x.q, { valider: 'Valider', plus: [['Ce n\'est pas ça', 'autre'], ['Retirer', 'retire']] }); if (r === 'retire') l.splice(i, 1); else if (r === 'autre') l[i] = { inconnu: x.nom, proches: [], nb: null, memo: x.memo }; else if (r) return garde(i, r.ligne, !!x.suppose || r.ligne.a !== x.a); affiche(); }
  async function choisit(i, a) { const x = l[i], r = await choisisQuantite(a, x.unite ? (x.nb ?? 1) * x.unite : (x.nb ?? 1) * a.portion, { valider: 'Valider' }); if (r) garde(i, r.ligne); }
  const carte = (x, i) => x.inconnu ? h('div', { class: 'carte inconnu' }, h('p', {}, icone('attention'), h('span', {}, 'Pas reconnu : « ', h('b', {}, x.inconnu), ' »')), x.proches.length ? h('div', { class: 'pile' }, h('p', { class: 'aide' }, 'Est-ce que c\'est :'), h('div', { class: 'groupe' }, ...x.proches.slice(0, 4).map(a => h('button', { type: 'button', class: 'puce', onclick: () => choisit(i, a) }, a.nom)))) : null,
    h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('./recherche.js')).ecran({ retour: affiche, choisit: y => garde(i, y), texte: x.inconnu }) }, 'Chercher'), h('button', { type: 'button', class: 'bouton discret', onclick: async () => { const y = await demandeCalories(x.memo?.dit || x.inconnu); if (y) garde(i, y); } }, 'Saisir'), h('button', { type: 'button', class: 'bouton discret', onclick: () => { l.splice(i, 1); affiche(); } }, 'Ignorer')))
    : h('button', { type: 'button', class: 'ligne', onclick: () => corrige(i) }, h('span', { class: 'corps' }, x.nom, h('small', {}, x.q === null ? x.suppose || 'calories écrites par toi' : x.suppose === 'comme la dernière fois' ? `${quantite(x)}, comme la dernière fois` : x.suppose ? `${x.suppose}, ${nb(x.q, 0)} g supposés` : quantite(x), x.a && autreEtat(x.a) ? h('span', { class: 'marque' }, 'pesé ' + autreEtat(x.a).etat) : null)), h('span', { class: 'valeur nb fort' }, nb(x.kcal, 0) + ' kcal'), icone('crayon'));
  function affiche() {
    const ok = l.filter(x => !x.inconnu), t = somme(ok), reste = l.length - ok.length;
    const b = bouton(ok.length ? `Ajouter · ${nb(t.kcal, 0)} kcal` : 'Rien à ajouter', async () => { const n = await retiens(ok.filter(x => x.retenir).map(({ memo, ...x }) => [memo, x])); await ajoute(jour, ou, ok.map(({ suppose, memo, retenir, ...x }) => x)); fini(ou); annonce(n ? 'Ajouté. Tes corrections sont retenues pour la prochaine fois.' : reste ? 'Ajouté. Ce qui n\'était pas reconnu n\'a pas été compté.' : 'Ajouté.'); }); b.disabled = !ok.length;
    montre(page({ titre: 'Vérifie', retour, actions: [h('div', { class: 'bande', role: 'radiogroup', 'aria-label': 'Repas' }, ...REPAS.map(([c, n]) => h('button', { type: 'button', role: 'radio', class: 'puce', 'aria-checked': String(c === ou), onclick: () => { ou = c; affiche(); } }, n))), b] },
      h('p', { class: 'chapeau' }, 'Touche une ligne pour corriger. Un plat est compté ', terme('cuit', 'cuit'), ' par défaut.'), ok.length ? h('div', { class: 'liste' }, ...l.map((x, i) => x.inconnu ? null : carte(x, i)).filter(Boolean)) : null, ...l.map((x, i) => x.inconnu ? carte(x, i) : null).filter(Boolean), !l.length ? h('p', { class: 'encadre' }, 'Il n\'y a plus rien dans la liste.') : null,
      h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('./recherche.js')).ecran({ retour: affiche, choisit: y => { l.push(y); affiche(); } }) }, icone('plus'), 'Ajouter un aliment'), ok.length ? h('p', { class: 'aide' }, `${nb(t.p, 0)} g de protéines, ${nb(t.g, 0)} g de glucides, ${nb(t.l, 0)} g de lipides.`) : null));
  }
  affiche();
}
