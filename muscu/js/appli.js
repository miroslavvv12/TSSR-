// Suite des écrans : premier lancement, ouverture par code, puis l'appli.
import * as coffre from './securite/coffre.js';
import { Documents } from './stockage/documents.js';
import { migre, TropRecent } from './stockage/migrations.js';
import { session, surveille } from './session.js';
import { appliqueTheme } from './ecrans/theme.js';
import { h, montre, page, bouton, feuille, annonce } from './ecrans/dom.js';
import { revient } from './hors-ligne.js';
import { suitClavier } from './ecrans/clavier.js';
import { rouvre, rassemble, vive } from './seance-vive.js';

// Un geste qui échoue sans que son écran l'ait prévu : on le dit, au lieu de laisser croire que c'est enregistré.
function previent(e) {
  const q = e.reason; if (e.defaultPrevented || !q || q.name === 'AbortError') return;
  annonce(q.name === 'QuotaExceededError' ? 'Ton iPhone n\'a plus de place : rien n\'a été enregistré. Libère de la place, puis recommence.' : 'Ça n\'a pas marché. Recommence. Si ça continue, ferme l\'appli et rouvre-la : tes données sont gardées.');
}

export async function lance() {
  surveille(); suitClavier(); addEventListener('unhandledrejection', previent);
  if (await coffre.existe()) {
    // Séance en cours quittée depuis moins de 30 minutes : elle se rouvre sans code. Tout le reste reste fermé.
    if (await rouvre().catch(() => false) && !vive.s.terminee) { appliqueTheme(vive.reglages.theme); return (await import('./ecrans/muscu/seance.js')).ecran(); }
    demandeCode();
  }
  else (await import('./ecrans/premier-lancement.js')).ecranBienvenue(ouvre);
}

export const demandeCode = async () => (await import('./ecrans/ouverture.js')).ecranOuverture(ouvre);

// Reçoit les clés d'un coffre ouvert, charge les données, et va au bon écran.
export async function ouvre(cles) {
  const docs = await new Documents(cles).charge();
  const abimes = docs.manquants;
  if (docs.lis('schema')) {
    try { await migre(docs); }
    catch (e) {
      const recent = e instanceof TropRecent;
      if (!recent) console.error(e);
      return montre(page({ titre: recent ? 'Version trop ancienne' : 'Mise à jour interrompue', actions: [bouton(recent ? 'Reprendre la version récente' : 'Revenir à la version précédente', revient)] },
        h('p', {}, recent ? 'Tes données viennent d\'une version plus récente de l\'appli.' : 'La mise à jour de tes données n\'a pas abouti. Elles n\'ont pas été modifiées.')));
    }
  }
  session.docs = docs;
  appliqueTheme(docs.lis('reglages')?.theme);
  const depart = docs.lis('etat')?.depart;
  if (depart !== 'fini') return (await import('./ecrans/premier-lancement.js')).reprend(depart, docs);
  if (await rassemble()) return (await import('./ecrans/muscu/seance.js')).ecran();
  (await import('./ecrans/onglets.js')).ecranOnglets();
  if (abimes.length) feuille({ titre: 'Des données manquent', texte: 'Une partie de tes données a été abîmée ou effacée du téléphone. Ouvre Réglages, puis « Copies automatiques » ou « Restaurer une sauvegarde » pour les retrouver.' });
}
