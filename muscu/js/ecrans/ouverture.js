// Écran d'ouverture : code, Face ID s'il est actif, ou clé de secours.
import * as coffre from '../securite/coffre.js';
import * as faceid from '../securite/faceid.js';
import { h, montre, page, bouton, champ, feuille } from './dom.js';
import { ecranCode } from './code.js';
import { choisisCode } from './nouveau-code.js';

// Traduit les refus du coffre en phrase, ou en délai d'attente.
export async function essaie(f) {
  try { return await f(); }
  catch (e) {
    if (e instanceof coffre.Attendre) return { attente: e.secondes };
    if (e instanceof coffre.AppareilPerdu) return 'Ce téléphone a changé depuis ton dernier code. Utilise ta clé de secours.';
    if (!(e instanceof coffre.CodeFaux)) throw e;
    const attente = await coffre.attenteRestante();
    return attente ? { attente } : 'Ce n\'est pas le bon code.';
  }
}

export async function ecranOuverture(ouvre) {
  const [type, actif, attente] = await Promise.all([coffre.typeDeCode(), coffre.faceIdActif(), coffre.attenteRestante()]);
  const faceId = actif && (async () => {
    try { await ouvre(await coffre.ouvreParFaceId(await faceid.demande(await coffre.entreeFaceId()))); }
    catch (e) { console.error(e); return 'Face ID n\'a pas ouvert l\'appli. Tape ton code.'; }
  });
  ecranCode({
    titre: 'Ton code', type, faceId, attente,
    valide: code => essaie(async () => { await ouvre(await coffre.ouvreParCode(code)); }),
    liens: [h('button', { type: 'button', class: 'lien', onclick: () => ecranSecours(ouvre) }, 'Code oublié')],
  });
}

function ecranSecours(ouvre) {
  const c = champ({ nom: 'Clé de secours', aide: 'Les tirets et les majuscules ne comptent pas.', max: 60 });
  const perdue = h('button', { type: 'button', class: 'lien', onclick: () => feuille({ titre: 'Sans code ni clé', texte: ['Tes données ne peuvent plus être lues : c\'est ce qui les protège.', 'Pour repartir de zéro, supprime l\'appli de l\'écran d\'accueil, puis installe-la de nouveau. Si tu as un fichier de sauvegarde, tu pourras le restaurer.'] }) }, 'Je n\'ai plus la clé');
  montre(page({
    titre: 'Code oublié', retour: () => ecranOuverture(ouvre),
    actions: [bouton('Ouvrir', async () => {
      let acces;
      try { acces = await coffre.ouvreParSecours(c.valeur); }
      catch (e) { if (!(e instanceof coffre.CodeFaux)) throw e; return c.dit('Cette clé n\'ouvre pas l\'appli. Vérifie chaque groupe.'); }
      choisisCode({ retour: () => ecranOuverture(ouvre), fait: async (code, type) => { await ouvre(await acces.poseCode(code, type)); } });
    })],
  }, h('p', { class: 'chapeau' }, 'Ta clé est dans l\'appli « Mots de passe » de l\'iPhone. Tu choisiras ensuite un nouveau code.'), c.noeud, perdue));
  c.saisie.focus();
}
