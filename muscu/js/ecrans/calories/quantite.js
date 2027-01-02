// Choisir une quantité : portions en un toucher, ou grammes.
import { session } from '../../session.js';
import { autreEtat, valeurs } from '../../calculs/comprendre.js';
import { nombreSaisi } from '../../calculs/dates.js';
import { h, icone, feuille, annonce } from '../dom.js';
import { nb } from '../formats.js';
import { aliment, ligneDe } from './commun.js';

// Rend { a, q }, « retire », ou null. plus : boutons en plus, par exemple pour supprimer.
export async function choisisQuantite(a, q = a.portion, { valider = 'Ajouter', plus = [] } = {}) {
  let g = q; const bilan = h('p', { class: 'bilan-quantite' }), saisie = h('input', { type: 'text', inputmode: 'decimal', 'aria-label': 'Quantité en grammes', maxlength: 6, autocomplete: 'off', oninput: () => { const v = nombreSaisi(saisie.value); if (v !== null && v > 0 && v <= 20000) { g = v; dit(); } } }), nom = h('p', { class: 'doux' }), choix = h('div', { class: 'groupe' }), etats = h('div', { class: 'segments' });
  const pose = v => { g = Math.round(v * 10) / 10; saisie.value = nb(g, 1).replace(/\s/g, ''); dit(); }, liquide = () => /verre|canette|bouteille|tasse|bol/.test(a.unite);
  const parts = () => a.unite === 'portion de 100 g' ? [50, 100, 150, 200, 250].map(v => [v, v + ' g']) : [.5, 1, 1.5, 2, 3].map(n => [n * a.portion, n === .5 ? '½' : n === 1.5 ? '1 ½' : String(n)]);
  function dit() { const v = valeurs(a, g); bilan.replaceChildren(h('b', { class: 'nb' }, nb(v.kcal, 0)), ' kcal', h('span', {}, `${nb(v.p, 0)} g de protéines · ${nb(v.g, 0)} g de glucides · ${nb(v.l, 0)} g de lipides`)); [...choix.children].forEach((b, i) => b.setAttribute('aria-pressed', String(Math.abs(parts()[i][0] - g) < .5))); }
  function refait() {
    nom.textContent = a.unite === 'portion de 100 g' ? 'Valeurs pour 100 g : ' + nb(a.kcal, 0) + ' kcal' : `1 ${a.unite} = ${nb(a.portion, 0)} g`; choix.replaceChildren(...parts().map(([v, t]) => h('button', { type: 'button', class: 'puce', 'aria-pressed': 'false', onclick: () => pose(v) }, t)));
    const x = autreEtat(a.id); etats.hidden = !x; if (x) etats.replaceChildren(...['cuit', 'cru'].map(e => h('button', { type: 'button', 'aria-pressed': String(x.etat === e), onclick: async () => { if (x.etat === e) return; a = aliment(x.id); await session.docs.change('choixAliments', c => { const cuit = e === 'cru' ? autreEtat(a.id).id : a.id; c.cru[cuit] = e === 'cru'; }); refait(); } }, e === 'cuit' ? 'Pesé cuit' : 'Pesé cru'))); dit();
  }
  refait(); pose(g);
  const r = await feuille({ titre: a.nom, texte: [nom, etats, choix, h('div', { class: 'reglette-g' }, h('button', { type: 'button', class: 'rond-plein', 'aria-label': 'Moins', onclick: () => pose(Math.max(5, g - (g > 50 ? 10 : 5))) }, icone('moins')), h('label', { class: 'saisie' }, saisie, h('span', { class: 'unite' }, liquide() ? 'g ou ml' : 'g')), h('button', { type: 'button', class: 'rond-plein', 'aria-label': 'Plus', onclick: () => pose(g + (g >= 50 ? 10 : 5)) }, icone('plus'))), bilan], boutons: [[valider, 'ok'], ...plus, ['Annuler', null]] });
  if (r !== 'ok') return r; if (!(g > 0)) { annonce('Entre une quantité.'); return null; } return { a, q: g, ligne: ligneDe(a, g) };
}
