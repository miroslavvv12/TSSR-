// « Ma salle » : les machines qu'elle a, leurs réglages, et ce qu'on ne veut pas faire.
import { session } from '../../session.js';
import { CATALOGUE } from '../../donnees/corrections.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { h, icone, montre, page, liste, section } from '../dom.js';
import { contexte, nomExo } from '../contexte.js';
import { vignette } from '../../trois/vue.js';
import { nb } from '../formats.js';

const materiel = (id, e) => e.salle || e.m === 'kg';
export function ecran({ retour }) {
  const ctx = contexte(), absents = new Set(ctx.absents), compte = h('p', { class: 'chapeau' }), tous = [...Object.entries(CATALOGUE), ...Object.entries(ctx.perso)].filter(([id, e]) => materiel(id, e) && !(e.elastique && !ctx.elastiques)), dit = () => { const n = tous.filter(([id]) => absents.has(id)).length; compte.textContent = `Éteins ce que ta salle n'a pas, ou ce que tu ne veux pas faire : l'appli ne le proposera plus. ${tous.length - n} exercices sur ${tous.length} gardés.`; };
  const ligne = ([id, e]) => { const b = h('button', { type: 'button', class: 'ligne', role: 'switch', 'aria-checked': String(!absents.has(id)), onclick: async () => { const oui = absents.has(id); oui ? absents.delete(id) : absents.add(id); b.setAttribute('aria-checked', String(oui)); dit(); await session.docs.change('choixExos', c => { c.absents = [...absents]; }); } }, vignette(id, e), h('span', { class: 'corps' }, e.n), h('span', { class: 'bascule', 'aria-hidden': 'true' })); return b; };
  dit(); montre(page({ titre: 'Ma salle', retour }, compte, ...Object.keys(MUSCLES).map(m => { const l = tous.filter(([, e]) => e.g[0] === m); if (!l.length) return null; const d = h('details', { class: 'repli' }, h('summary', {}, h('h2', {}, MUSCLES[m]), h('span', { class: 'doux nb' }, String(l.length)), icone('bas'))); d.addEventListener('toggle', () => { if (d.open && d.children.length === 1) d.append(liste(...l.map(ligne))); }); return d; })));
}
export function ecranMachines({ retour }) {
  const ctx = contexte(), ici = () => ecranMachines({ retour }), l = Object.entries(ctx.machines).filter(([, m]) => m.note || m.k !== null || m.p !== null);
  montre(page({ titre: 'Réglages des machines', retour }, h('p', { class: 'chapeau' }, 'La hauteur du siège, le cran du dossier, le poids d\'une plaque : note-les une fois depuis la fiche d\'un exercice, et ils s\'affichent pendant ta séance.'),
    l.length ? liste(...l.map(([id, m]) => h('button', { type: 'button', class: 'ligne', onclick: async () => (await import('../muscu/fiche.js')).ecran(id, { retour: ici }) }, h('span', { class: 'corps' }, nomExo(id, ctx), h('small', {}, [m.note, m.k !== null && `départ ${nb(m.k, 2)} kg`, m.p !== null && `plaque de ${nb(m.p, 2)} kg`].filter(Boolean).join(' · '))), icone('suite')))) : h('p', { class: 'encadre' }, 'Aucun réglage noté pour l\'instant.'), section(null, h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('../muscu/catalogue.js')).ecran({ retour: ici }) }, 'Ouvrir le catalogue'))));
}
