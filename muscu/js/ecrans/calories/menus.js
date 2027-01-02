// Idées de repas pour la semaine, à la cible du jour, sans les aliments refusés.
import { session } from '../../session.js';
import { REPAS } from '../../donnees/donnees.js';
import { menu, ORDRE, alimentDe } from '../../calculs/menus.js';
import { ALIMENT, valeurs, autreEtat } from '../../calculs/comprendre.js';
import { somme } from '../../calculs/nutrition.js';
import { jourDe } from '../../calculs/dates.js';
import { h, icone, montre, page, section, annonce, feuille } from '../dom.js';
import { nb, maj } from '../formats.js';
import { terme } from '../glossaire.js';
import { journal } from '../contexte.js';
import { prises } from '../../calculs/quotidien.js';
import { cible, ligneDe, ajoute, quantite } from './commun.js';
import { mesPrises, attente } from './quotidien.js';

const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']; let choisi = null;
// Ce qu'on peut refuser : tout ce qui apparaît dans les idées de repas.
const PROPOSES = ['poulet', 'colin', 'oeuf', 'thon', 'sardines', 'fb3', 'riz', 'pdt', 'lentilles', 'avoine', 'paincomplet', 'brocoli', 'hv', 'rata', 'potage', 'carotte', 'oignon', 'pomme', 'banane', 'amande'];
export const court = a => a.nom.replace(/ \(.*$|,.*$/, '');
export function mesure1({ id, g }) { const a = ALIMENT.get(id), n = a.portion ? g / a.portion : 0, x = autreEtat(id); return (['oeuf', 'pomme', 'banane'].includes(id) ? (Number.isInteger(n) ? `${n} (${g} g)` : `${nb(g, 0)} g`) : id === 'huile' ? `${nb(g / 5, 0)} c. à café` : `${nb(g, 0)} g`) + (x?.etat === 'cru' ? ', pesé cru' : ''); }
export async function ecran({ retour, jour = jourDe() }) {
  await attente()?.catch(() => {});
  const ici = async () => { const y = scrollY; await ecran({ retour, jour }); scrollTo(0, y); }, auj = new Date().getDay(), j = choisi ?? auj, c = cible(), refus = session.docs.lis('choixAliments').refuses, pris = prises(mesPrises(), journal(jour)), m = menu(j, c?.affichee, refus, { chaque: pris.map(p => ({ id: p.a, g: p.q, repas: p.repas, fixe: p.al, note: !!p.note })), proteines: c?.proteines[1] });
  const bloc = r => { const l = m[r], t = somme(l.map(x => valeurs(alimentDe(x), x.g))), n = REPAS.find(x => x[0] === r)[1]; return section(null, h('div', { class: 'entre' }, h('h2', {}, n), h('b', { class: 'nb' }, nb(t.kcal, 0) + ' kcal')), h('div', { class: 'liste' }, ...l.map(x => h('div', { class: 'ligne basse' }, h('span', { class: 'corps' }, court(alimentDe(x)), x.fixe ? h('small', {}, x.note ? 'Chaque jour, déjà noté' : 'Chaque jour') : null), h('span', { class: 'valeur nb' }, x.fixe ? quantite({ a: x.id, q: x.g }) : mesure1(x))))), h('button', { type: 'button', class: 'bouton discret', onclick: async () => { await ajoute(jour, r, l.filter(x => !x.note).map(x => ligneDe(alimentDe(x), x.g))); if (l.some(x => x.fixe)) ici(); annonce(n + ' ajouté à ta journée.'); } }, icone('plus'), 'J\'ai mangé ça')); };
  montre(page({ titre: 'Idées de repas', retour }, h('div', { class: 'bande', role: 'radiogroup', 'aria-label': 'Jour' }, ...[1, 2, 3, 4, 5, 6, 0].map(k => h('button', { type: 'button', role: 'radio', class: 'puce', 'aria-checked': String(k === j), onclick: () => { choisi = k; ici(); } }, k === auj ? 'Aujourd\'hui' : maj(JOURS[k])))),
    h('div', { class: 'carte heros' }, h('p', { class: 'tres-grand nb' }, nb(m.total.kcal, 0), h('small', {}, ' kcal')), h('p', {}, `${nb(m.total.p, 0)} g de protéines${c ? `, pour une cible de ${nb(c.affichee, 0)} kcal` : ''}`)), h('p', { class: 'chapeau' }, 'Des idées simples, avec les aliments de ta liste de courses. Le riz, les lentilles et la viande sont ', terme('cuit', 'pesés crus'), '.'), ...ORDRE.map(bloc),
    h('button', { type: 'button', class: 'bouton discret', onclick: () => refuse(ici) }, 'Ce que je ne mange pas' + (refus.length ? ` (${refus.length})` : '')), h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('./courses.js')).ecran({ retour: ici }) }, icone('courses'), 'Voir la liste de courses')));
}
export async function refuse(fini) {
  const s = new Set(session.docs.lis('choixAliments').refuses); const r = await feuille({ titre: 'Ce que je ne mange pas', texte: ['L\'appli le remplace dans les idées de repas et le retire des prochaines courses.', h('div', { class: 'groupe' }, ...PROPOSES.map(id => h('button', { type: 'button', class: 'puce', 'aria-pressed': String(s.has(id)), onclick: e => { s.has(id) ? s.delete(id) : s.add(id); e.target.setAttribute('aria-pressed', String(s.has(id))); } }, court(ALIMENT.get(id)))))], boutons: [['Enregistrer', true], ['Annuler', null]] });
  if (r) { await session.docs.change('choixAliments', c => { c.refuses = [...s]; }); fini(); }
}
