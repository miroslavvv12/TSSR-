// Aides pendant la séance : comment faire le geste, et que faire quand la machine est prise ou absente.
import { niveauEpaule } from '../../calculs/tirage.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { vignette } from '../../trois/vue.js';
import { h, icone, feuille } from '../dom.js';
import { kilos } from '../formats.js';

const ferme = v => ev => ev.target.closest('dialog').ferme(v);
const rang = (v, ic, nom, detail) => h('button', { type: 'button', class: 'ligne', onclick: ferme(v) }, typeof ic === 'string' ? icone(ic) : ic, h('span', { class: 'corps' }, nom, detail && h('small', {}, detail)), icone('suite'));

// Rend « machine » si l'utilisateur veut noter ses réglages. libre : les données sont ouvertes.
export const commentFaire = (x, e, { libre }) => feuille({ titre: e.n, texte: [
  h('p', { class: 'consigne' }, e.t || 'Aucune consigne pour cet exercice.'),
  h('div', { class: 'groupe' }, ...e.g.map((m, i) => h('span', { class: 'etiquette-muscle' + (i ? ' second' : '') }, MUSCLES[m]))),
  x.cible.kg !== null && h('p', { class: 'encadre' }, `${kilos(x.cible.kg)} conseillés. ${x.conseil.raison}`, !x.derniere && niveauEpaule(e) === 'aucun' ? ' Trop facile ? Ajoute une plaque à la série suivante.' : ''),
  e.note && h('p', { class: 's-note' }, icone('reglages'), e.note)].filter(Boolean),
boutons: [['J\'ai compris', true], ...(libre && e.m !== 'iso' ? [['Noter mes réglages', 'machine']] : [])] });

// suivante : nom de l'exercice qui peut passer devant. autres : [{ id, e }] à faire à la place, null si le code est demandé d'abord.
// Rend « suivante », « catalogue », « absente », « passe », « code », { id } ou null.
export async function machinePrise({ suivante, autres, machine = true, absente = false }) {
  const r = await feuille({ titre: absente ? 'Quoi faire à la place ?' : machine ? 'Machine prise ?' : 'Changer d\'exercice', texte: [
    !absente && suivante && h('div', { class: 'liste' }, rang('suivante', 'bas', 'Faire la suivante d\'abord', `${suivante}, puis celle-ci`)),
    autres === null ? h('div', { class: 'liste' }, rang('code', 'cadenas', 'La remplacer', 'Ton code est demandé d\'abord')) : h('div', { class: 'liste' },
      ...autres.map(({ id, e }) => rang('x:' + id, vignette(id, e), e.n, MUSCLES[e.g[0]])), rang('catalogue', 'liste', 'Chercher dans le catalogue')),
    autres !== null && (machine || absente) && (absente ? h('div', { class: 'liste' }, rang('passe', 'croix', 'Rien, passer à la suite')) : h('div', { class: 'liste' }, rang('absente', 'croix', 'Ma salle ne l\'a pas', 'L\'appli ne la proposera plus')))].filter(Boolean),
  boutons: [['Annuler', null]] });
  return typeof r === 'string' && r.startsWith('x:') ? { id: r.slice(2) } : r;
}
