// Séances toutes prêtes : celles de l'appli, et celles que tu as enregistrées.
import { session } from '../../session.js';
import { feuille, annonce, champ } from '../dom.js';
import { contexte, exoRegle } from '../contexte.js';
import { ligneDe } from './conseil.js';

// « velo:6 » veut dire 6 minutes de vélo. Un exercice supprimé depuis est simplement sauté.
export const planDe = (m, ctx) => m.liste.map(t => { const [id, min] = t.split(':'); if (!exoRegle(id, ctx)) return null; return { ...ligneDe(id, ctx), ...(min ? { minutes: +min } : {}) }; }).filter(Boolean);
export async function lance(m, retour) {
  const nom = m.nom || m.n, ctx = { ...contexte(), lieu: m.lieu || 'salle' };
  const ouvre = async () => (await import('./apercu.js')).ecran({ retour, plan: planDe(m, ctx), lieu: ctx.lieu, nom });
  if (m.fixe) return ouvre();
  const r = await feuille({ titre: nom, boutons: [['Ouvrir', 'ouvre'], ['Renommer', 'nom'], ['Supprimer', 'supprime'], ['Annuler', null]] });
  if (r === 'ouvre') return ouvre();
  if (r === 'nom') { const c = champ({ nom: 'Nom', valeur: nom, max: 60 }); if (await feuille({ titre: 'Renommer', texte: [c.noeud], boutons: [['Valider', true], ['Annuler', null]] }) && c.valeur.trim()) await session.docs.change('modeles', l => { l.find(x => x.id === m.id).nom = c.valeur.trim(); }); return retour(); }
  if (r === 'supprime' && await feuille({ titre: 'Supprimer cette séance ?', texte: 'Tes séances déjà faites ne changent pas.', danger: true, boutons: [['Supprimer', true], ['Annuler', null]] })) { await session.docs.change('modeles', l => l.filter(x => x.id !== m.id)); retour(); annonce('Séance supprimée.'); }
}
