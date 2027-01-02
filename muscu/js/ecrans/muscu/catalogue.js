// Le catalogue : recherche, filtres, favoris, exercices perso. Sert aussi à choisir un exercice pour une séance.
import { MUSCLES } from '../../donnees/donnees.js';
import { tousLesExos, niveauEpaule, refus } from '../../calculs/tirage.js';
import { simplifie, ecart } from '../../calculs/comprendre.js';
import { h, icone, montre, page, bouton } from '../dom.js';
import { vignette } from '../../trois/vue.js';
import { contexte } from '../contexte.js';
import { pluriel } from '../formats.js';

const garde = { cherche: '', muscle: null, lieu: null, filtre: null, y: 0 };
const MATERIEL = [['favoris', 'Favoris'], ['machine', 'Avec charge'], ['sans', 'Sans matériel'], ['doux', 'Doux pour l\'épaule'], ['risque', 'Chargent beaucoup l\'épaule'], ['perso', 'Mes exercices']];
// retour : où revenir ; choisit(id) : mode « ajouter à la séance » ; deja : déjà dans la séance ; muscle : filtre de départ.
export function ecran({ retour, choisit = null, deja = [], muscle, hautFini = false }) {
  const ctx = { ...contexte(), hautFini }, tous = Object.entries(tousLesExos(ctx)), f = choisit ? { cherche: '', muscle: muscle || null, lieu: null, filtre: null, y: 0 } : garde, ici = () => ecran({ retour, choisit, deja, muscle, hautFini });
  const cherche = h('input', { type: 'search', placeholder: 'Chercher un exercice', 'aria-label': 'Chercher un exercice', autocomplete: 'off', autocorrect: 'off', enterkeyhint: 'search', valeur: f.cherche, oninput: () => { f.cherche = cherche.value; dessine(); } }), liste = h('div', {}), combien = h('p', { class: 'aide', role: 'status' }), bandes = h('div', { class: 'filtres' });
  const filtre = (cle, options) => h('div', { class: 'bande' }, ...options.map(([v, t]) => h('button', { type: 'button', class: 'puce', 'aria-pressed': String(f[cle] === v), onclick: () => { f[cle] = f[cle] === v ? null : v; majBandes(); dessine(); } }, t)));
  const majBandes = () => { const x = [...bandes.querySelectorAll('.bande')].map(b => b.scrollLeft); bandes.replaceChildren(filtre('muscle', Object.entries(MUSCLES)), filtre('filtre', MATERIEL.filter(([v]) => ctx.fragile || !['doux', 'risque'].includes(v))), filtre('lieu', [['maison', 'Faisable à la maison'], ['salle', 'À la salle']])); [...bandes.querySelectorAll('.bande')].forEach((b, i) => { b.scrollLeft = x[i] || 0; }); };
  function trouve() {
    const mots = simplifie(f.cherche).split(' ').filter(Boolean);
    return tous.filter(([id, e]) => (!f.muscle || e.g.includes(f.muscle)) && (!f.lieu || (f.lieu === 'maison' ? !e.salle : e.salle)) && (!f.filtre || { favoris: ctx.favoris.has(id), machine: e.m === 'kg', sans: !e.salle && e.m !== 'kg', doux: e.bras, risque: e.risque, perso: e.perso }[f.filtre]))
      .map(([id, e]) => { const nom = simplifie(e.n).split(' '), m = simplifie(e.g.map(x => MUSCLES[x]).join(' ')).split(' '); const s = mots.reduce((t, x) => t === null ? null : nom.some(y => y.startsWith(x)) ? t : m.some(y => y.startsWith(x)) ? t + 2 : x.length > 3 && nom.some(y => ecart(x, y.slice(0, x.length + 1), 1) <= 1) ? t + 3 : null, 0); return s === null ? null : { id, e, s: s + (f.muscle && e.g[0] !== f.muscle ? 1 : 0) }; }).filter(Boolean).sort((a, b) => a.s - b.s);
  }
  const ouvre = async id => { f.y = scrollY; (await import('./fiche.js')).ecran(id, { retour: () => { ici(); requestAnimationFrame(() => scrollTo(0, f.y)); }, choisit: choisit && !deja.includes(id) ? choisit : null }); };
  function dessine() {
    const l = trouve(); combien.textContent = l.length ? pluriel(l.length, 'exercice') : 'Aucun exercice ne correspond.';
    liste.className = l.length ? 'liste' : ''; liste.replaceChildren(...l.map(({ id, e }) => h('button', { type: 'button', class: 'ligne exo-ligne', onclick: () => ouvre(id) }, vignette(id, e), h('span', { class: 'corps' }, h('span', {}, e.n), h('small', {}, e.g.map(m => MUSCLES[m]).join(', ')), marque(id, e, ctx)), ctx.favoris.has(id) ? h('span', { class: 'favori', 'aria-label': 'Favori' }, icone('etoile')) : null, icone('suite'))));
  }
  majBandes(); dessine();
  montre(page({ titre: choisit ? 'Choisir un exercice' : 'Catalogue', retour, actions: choisit ? [] : [bouton('Créer un exercice', async () => (await import('./exo-perso.js')).ecran({ retour: ici }), { genre: 'discret' })] }, h('div', { class: 'recherche' }, icone('loupe'), cherche), bandes, combien, liste));
}
// Une étiquette courte, avec un mot : jamais la couleur seule.
export function marque(id, e, ctx) {
  const r = refus(id, e, ctx, e.g[0]), m = { absent: 'Pas dans ta salle', kine: 'À montrer au kiné', hautFini: 'Haut du corps arrêté aujourd\'hui' }[r];
  if (m) return h('span', { class: 'marque' }, m); if (!ctx.fragile) return null;
  if (e.risque) return h('span', { class: 'marque alerte' }, icone('attention'), ctx.autorises.has(id) ? 'Choisi par toi' : 'Charge beaucoup l\'épaule');
  if (niveauEpaule(e) === 'bras') return h('span', { class: 'marque' }, 'Doux pour l\'épaule'); return null;
}
