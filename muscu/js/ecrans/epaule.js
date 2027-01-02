// « Mon épaule est sortie » : le compteur monte tout de suite, puis l'appli demande si elle est rentrée.
import { session } from '../session.js';
import { identifiant } from '../stockage/schema.js';
import { jourDe } from '../calculs/dates.js';
import { vive, garde } from '../seance-vive.js';
import { h, montre, feuille, icone, annonce } from './dom.js';

const maintenant = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
async function note(s) {
  if (vive.s) { vive.sorties = [...vive.sorties.filter(x => x.id !== s.id), s]; await garde(); }
  if (session.docs) await session.docs.change('sorties', l => [...l.filter(x => x.id !== s.id), s]);
}
async function retire(id) { vive.sorties = vive.sorties.filter(x => x.id !== id); if (vive.s) await garde(); if (session.docs) await session.docs.change('sorties', l => l.filter(x => x.id !== id)); }

// Rend « oui », « non » (urgence) ou « erreur » (touché par erreur : rien n'est compté).
export async function sortieEpaule({ exo = null, seance = null } = {}) {
  const s = { id: identifiant('e'), jour: jourDe(), heure: maintenant(), exo, seance, rentree: null }; await note(s);
  const n = (session.docs ? session.docs.lis('sorties') : vive.sorties).filter(x => x.jour === s.jour).length;
  let r = await feuille({ titre: 'Elle est rentrée ?', texte: [h('p', { class: 'fort' }, n === 1 ? 'C\'est noté : 1 sortie aujourd\'hui.' : `C'est noté : ${n} sorties aujourd'hui.`), h('p', {}, 'Réponds non si elle est encore sortie, ou si ton bras est engourdi, froid, pâle ou bleu, ou si ta main ne bouge plus.')],
    boutons: [['Oui, tout va bien', 'oui'], ['Non', 'non'], ['Touché par erreur', 'erreur']] });
  if (r === 'erreur') { await retire(s.id); annonce('Rien n\'a été compté.'); return r; }
  r ||= 'oui'; await note({ ...s, rentree: r === 'oui' }); return r;
}
export function ecranUrgence({ retour }) {
  montre(h('main', { class: 'page urgence' }, h('div', { class: 'contenu' }, icone('attention'), h('h1', { tabindex: '-1', 'data-depart': true }, 'Urgences ou 15'),
    h('p', { class: 'urgence-ordre' }, 'Ne force pas, ne laisse personne tirer dessus.'), h('ul', { class: 'puces' }, h('li', {}, 'Garde le bras immobile, contre toi, dans la position qui fait le moins mal.'), h('li', {}, 'Ne mange et ne bois rien avant d\'avoir vu un médecin.'), h('li', {}, 'Dis au 15 si ta main est engourdie, froide, pâle ou bleue, ou si tu ne peux plus la bouger.'))),
  h('footer', { class: 'actions' }, h('button', { type: 'button', class: 'bouton clair', onclick: () => { location.href = 'tel:15'; } }, 'Appeler le 15'), h('button', { type: 'button', class: 'bouton contour', onclick: retour }, 'Revenir à l\'appli'))));
}
