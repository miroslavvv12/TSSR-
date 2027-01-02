// Changer de code, Face ID, nouvelle clé de secours.
import * as coffre from '../../securite/coffre.js';
import * as faceid from '../../securite/faceid.js';
import { h, montre, page, liste, ligne, bascule, annonce, feuille } from '../dom.js';
import { ecranCode } from '../code.js';
import { choisisCode, montreCleSecours } from '../nouveau-code.js';
import { essaie } from '../ouverture.js';
import { sansVerrouImmediat } from '../../session.js';

// Demande le code actuel, puis passe la main avec lui.
async function avecCode(titre, retour, suite) {
  const [type, attente] = await Promise.all([coffre.typeDeCode(), coffre.attenteRestante()]);
  ecranCode({ titre, texte: 'Ton code actuel, pour confirmer que c\'est bien toi.', type, attente, retour, valide: code => essaie(async () => { await coffre.verifieCode(code); await suite(code); }) });
}

export async function ecran({ retour }) {
  const ici = () => ecran({ retour }), [actif, possible] = await Promise.all([coffre.faceIdActif(), faceid.possible()]);
  montre(page({ titre: 'Sécurité', retour },
    liste(
      ligne({ nom: 'Changer de code', ouvre: () => avecCode('Changer de code', ici, ancien => choisisCode({ retour: ici, fait: async (neuf, type) => { await coffre.changeCode(ancien, neuf, type); ici(); annonce('Nouveau code enregistré.'); } })) }),
      ligne({ nom: 'Nouvelle clé de secours', detail: 'L\'ancienne ne marchera plus', ouvre: () => avecCode('Nouvelle clé', ici, async code => { const s = await coffre.prepareSecours(code); montreCleSecours({ cle: s.cleSecours, retour: ici, fait: async () => { await s.valide(); ici(); annonce('Nouvelle clé enregistrée.'); } }); }) }),
      possible ? bascule({ nom: 'Face ID', detail: actif ? 'Ouvre l\'appli. Le code marche toujours.' : 'En plus du code', valeur: actif, change: async v => {
        if (!v) { await coffre.retireFaceId(); annonce('Face ID est retiré.'); return ici(); }
        avecCode('Activer Face ID', ici, async code => {
          let ok = false;
          try { await coffre.ajouteFaceId(code, await sansVerrouImmediat(faceid.cree)); ok = true; }
          catch (e) {
            console.error(e); await ici();
            feuille(e instanceof faceid.SansPrf ? { titre: 'Face ID ne convient pas ici', texte: 'Ton iPhone reconnaît ton visage, mais ne donne pas à l\'appli de quoi ouvrir tes données. Face ID ne serait qu\'un décor : l\'appli garde le code seul.' }
              : { titre: 'Face ID n\'est pas activé', texte: 'La demande a été annulée ou refusée par l\'iPhone. Ton code marche toujours.' });
          }
          if (ok) { await ici(); annonce('Face ID est activé.'); }
        });
        return false;
      } }) : ligne({ nom: 'Face ID', detail: 'Cet appareil ne le propose pas à l\'appli.' })),
    h('p', { class: 'aide' }, 'Après 5 codes faux, l\'appli fait attendre, de plus en plus longtemps. Elle n\'efface jamais rien.')));
}
