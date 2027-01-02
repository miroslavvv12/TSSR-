// Créer ou modifier un exercice. Avec une épaule fragile, un nom qui ressemble à un mouvement qui la charge beaucoup est signalé.
import { session } from '../../session.js';
import { identifiant } from '../../stockage/schema.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { alerteNom } from '../../donnees/corrections.js';
import { nombreSaisi } from '../../calculs/dates.js';
import { toutesSeances, contexte } from '../contexte.js';
import { h, montre, page, bouton, champ, choix, feuille, annonce } from '../dom.js';

export function ecran({ id = null, retour }) {
  const a = id ? session.docs.lis('exosPerso')[id] : null, g = new Set(a?.g || []), nom = champ({ nom: 'Nom', valeur: a?.n || '', max: 60 }), consigne = h('textarea', { class: 'zone', rows: 3, maxlength: 400, 'aria-label': 'Consigne', valeur: a?.t || '' }), erreur = h('p', { class: 'erreur', role: 'alert' });
  const type = choix({ nom: 'Tu comptes', options: [['kg', 'Une charge'], ['reps', 'Des répétitions'], ['s', 'Des secondes'], ['temps', 'Des minutes']], valeur: a ? (a.secondes ? 's' : a.m) : 'kg', change: maj }), lieu = choix({ nom: 'Où', options: [[true, 'À la salle'], [false, 'Partout']], valeur: a ? a.salle : true });
  const k = champ({ nom: 'Charge de départ', mode: 'decimal', unite: 'kg', valeur: String(a?.k ?? 5).replace('.', ','), max: 6 }), p = champ({ nom: 'Poids d\'une plaque', mode: 'decimal', unite: 'kg', valeur: String(a?.p ?? 2.5).replace('.', ','), max: 5 }), r = champ({ nom: 'Objectif par série', mode: 'numeric', valeur: String(a?.r ?? 15), max: 3 });
  const muscles = h('div', { class: 'muscles' }, ...Object.entries(MUSCLES).map(([m, n]) => h('button', { type: 'button', class: 'muscle', 'aria-pressed': String(g.has(m)), onclick: e => { if (g.has(m)) g.delete(m); else if (g.size < 4) g.add(m); else return annonce('4 muscles au plus.'); e.currentTarget.setAttribute('aria-pressed', String(g.has(m))); erreur.textContent = ''; } }, n)));
  const charges = h('div', { class: 'cote' }, k.noeud, p.noeud); function maj() { charges.hidden = type.valeur !== 'kg'; r.noeud.hidden = type.valeur === 'temps'; }
  async function enregistre() {
    const n = nom.valeur.trim(), t = type.valeur, vk = nombreSaisi(k.valeur), vp = nombreSaisi(p.valeur), vr = nombreSaisi(r.valeur); erreur.textContent = '';
    if (!n) return nom.dit('Donne-lui un nom.'); if (!g.size) { erreur.textContent = 'Choisis au moins un muscle, le principal d\'abord.'; return; }
    if (t === 'kg' && (vk === null || vk > 400)) return k.dit('Entre une charge en kilos.'); if (t === 'kg' && (vp === null || vp < .25 || vp > 50)) return p.dit('Entre 0,25 et 50.'); if (t !== 'temps' && (!Number.isInteger(vr) || vr < 1 || vr > 200)) return r.dit('Entre 1 et 200.');
    let risque = a?.risque || false;
    if (alerteNom(n) && !contexte().fragile) risque = true;
    else if (alerteNom(n)) { const x = await feuille({ titre: 'Charge-t-il beaucoup l\'épaule ?', texte: 'Ce nom ressemble à un exercice où le bras est levé, écarté ou tiré en arrière avec du poids. Si oui, l\'appli le signale, et ne le met dans tes séances que si tu le demandes.', boutons: [['Oui, le signaler', 'risque'], ['Non, ce n\'est pas ce mouvement', 'non'], ['Annuler', null]] }); if (!x) return; risque = x === 'risque'; }
    const neuf = id || identifiant('x'); await session.docs.change('exosPerso', d => { d[neuf] = { n, g: [...g], m: t === 's' ? 'reps' : t, k: t === 'kg' ? vk : 0, p: t === 'kg' ? vp : 1, r: t === 'temps' ? 1 : vr, t: consigne.value.trim(), salle: lieu.valeur, risque, secondes: t === 's' }; });
    retour(); annonce(id ? 'Exercice modifié.' : 'Exercice créé.');
  }
  async function supprime() {
    const utilise = toutesSeances().some(s => s.exos.some(x => x.id === id)); if (!await feuille({ titre: 'Supprimer cet exercice ?', texte: utilise ? 'Tes séances passées gardent leurs séries, mais son nom n\'apparaîtra plus.' : 'Il n\'a jamais été fait.', danger: true, boutons: [['Supprimer', true], ['Annuler', null]] })) return;
    await session.docs.change('exosPerso', d => { delete d[id]; }); retour(); annonce('Exercice supprimé.');
  }
  maj(); montre(page({ titre: id ? 'Modifier l\'exercice' : 'Nouvel exercice', retour, actions: [bouton('Enregistrer', enregistre)] }, nom.noeud, h('div', { class: 'champ' }, h('p', { class: 'etiquette' }, 'Muscles, le principal d\'abord'), muscles, erreur), type.noeud, charges, r.noeud, lieu.noeud, h('div', { class: 'champ' }, h('p', { class: 'etiquette' }, 'Consigne (facultatif)'), consigne), id ? bouton('Supprimer l\'exercice', supprime, { genre: 'danger-discret' }) : null));
}
