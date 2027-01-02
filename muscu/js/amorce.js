// Premier fichier lancé. S'il y a un problème au démarrage, il propose la version précédente au lieu d'un écran vide.
import { h, montre, page, bouton } from './ecrans/dom.js';
import { prepare, revient } from './hors-ligne.js';

const message = (titre, ...textes) => montre(page({ titre }, ...textes.map(t => h('p', {}, t))));
const installee = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

async function demarre() {
  // Jamais dans le cadre d'un autre site : il pourrait faire toucher un bouton sans qu'on le voie.
  if (window.top !== window.self) return message('Ouverture refusée', 'Cette appli ne s\'ouvre pas à l\'intérieur d\'un autre site.');
  if (!window.isSecureContext || !crypto.subtle || !window.indexedDB || !window.HTMLDialogElement) return message('Téléphone trop ancien', 'Il manque des outils de protection à ce navigateur. Mets à jour ton iPhone : Réglages, Général, Mise à jour logicielle.');
  if (!installee()) return (await import('./ecrans/installation.js')).ecranInstallation();
  prepare();
  await (await import('./appli.js')).lance();
}

demarre().catch(e => {
  console.error(e);
  const avant = bouton('Revenir à la version précédente', async () => { if (!await revient()) { avant.replaceWith(h('p', {}, 'Aucune version précédente sur ce téléphone.')); } });
  montre(page({ titre: 'L\'appli n\'a pas démarré', actions: [bouton('Réessayer', () => location.reload()), avant] },
    h('p', {}, 'Tes données sont toujours dans le téléphone. Ferme l\'appli et rouvre-la. Si le problème revient, reprends la version précédente.')));
});
