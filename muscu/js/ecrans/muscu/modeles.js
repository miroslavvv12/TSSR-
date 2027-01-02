// Séances toutes prêtes : celles de l'appli, et celles que tu as enregistrées.
import { session } from '../../session.js';
import { feuille, annonce, champ } from '../dom.js';
import { contexte, exoRegle } from '../contexte.js';
import { ligneDe } from './conseil.js';

// « velo:6 » veut dire 6 minutes de vélo. Un exercice supprimé depuis est simplement sauté.
// details : ce qui a été choisi à la main, exercice par exercice. Une valeur absente suit les conseils du jour.
export function planDe(m, ctx) {
  const ids = m.liste.map(t => t.split(':')[0]);
  return m.liste.map((t, i) => {
    const [id, min] = t.split(':'), d = m.details?.[i]; if (!exoRegle(id, ctx)) return null;
    const choisi = d ? Object.fromEntries(['series', 'kg', 'r', 's', 'repos'].filter(k => d[k] !== null).map(k => [k, d[k]])) : {};
    return { ...ligneDe(id, ctx), ...(min ? { minutes: +min } : {}), ...choisi, ...(d?.avec && exoRegle(ids[i + 1], ctx) ? { avec: ids[i + 1] } : {}) };
  }).filter(Boolean);
}
// L'inverse : ce qu'il faut garder d'un plan pour le refaire à l'identique.
export const detailsDe = plan => { const l = plan.slice(0, 40); return { liste: l.map(p => p.id + (p.minutes ? ':' + p.minutes : '')), details: l.map((p, i) => ({ series: p.minutes ? null : p.series ?? null, kg: p.kg ?? null, r: p.r ?? null, s: p.s ?? null, repos: p.repos ?? null, avec: !!p.avec && p.avec === l[i + 1]?.id })) }; };
// creneau : la séance prévue que celle-ci remplit. direct : sans passer par le menu de la séance.
export async function lance(m, retour, { direct = false, creneau = null } = {}) {
  const nom = m.nom || m.n, ctx = { ...contexte(), lieu: m.lieu || 'salle' };
  const ouvre = async () => (await import('./apercu.js')).ecran({ retour, creneau, plan: planDe(m, ctx), lieu: ctx.lieu, nom, modele: m.fixe ? null : m.id });
  if (m.fixe || direct) return ouvre();
  const r = await feuille({ titre: nom, boutons: [['Ouvrir', 'ouvre'], ['Renommer', 'nom'], ['Supprimer', 'supprime'], ['Annuler', null]] });
  if (r === 'ouvre') return ouvre();
  if (r === 'nom') { const c = champ({ nom: 'Nom', valeur: nom, max: 60 }); if (await feuille({ titre: 'Renommer', texte: [c.noeud], boutons: [['Valider', true], ['Annuler', null]] }) && c.valeur.trim()) await session.docs.change('modeles', l => { l.find(x => x.id === m.id).nom = c.valeur.trim(); }); return retour(); }
  if (r === 'supprime' && await feuille({ titre: 'Supprimer cette séance ?', texte: 'Tes séances déjà faites ne changent pas.', danger: true, boutons: [['Supprimer', true], ['Annuler', null]] })) { await session.docs.change('modeles', l => l.filter(x => x.id !== m.id)); retour(); annonce('Séance supprimée.'); }
}
