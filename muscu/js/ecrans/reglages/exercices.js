// Exercices autorisés un par un, et liste « À montrer au kiné ».
import { session } from '../../session.js';
import { CATALOGUE } from '../../donnees/corrections.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { enClair, jourDe } from '../../calculs/dates.js';
import { h, montre, page, bouton, liste, ligne, bascule, section, feuille, annonce } from '../dom.js';
import { contexte, nomExo } from '../contexte.js';

const QUI = 'Ton chirurgien ou ton kiné a-t-il dit oui pour ce mouvement précis ?';
// Le seul chemin pour autoriser un exercice déconseillé : une question, à chaque fois.
export async function autorise(id, oui) {
  if (oui && !await feuille({ titre: nomExo(id, contexte()), texte: QUI, boutons: [['Oui, pour ce mouvement', true], ['Non', null]] })) return false;
  await session.docs.change('choixExos', c => { c.autorises = c.autorises.filter(x => x !== id); if (oui) c.autorises.push(id); });
  return true;
}

export function ecranAutorises({ retour }) {
  const perso = session.docs.lis('exosPerso'), tous = [...Object.entries(CATALOGUE), ...Object.entries(perso)].filter(([, e]) => e.risque), oui = new Set(session.docs.lis('choixExos').autorises);
  const parMuscle = Object.keys(MUSCLES).map(m => [m, tous.filter(([, e]) => e.g[0] === m)]).filter(([, l]) => l.length);
  montre(page({ titre: 'Exercices autorisés', retour },
    h('p', { class: 'chapeau' }, 'Ces exercices mettent l\'épaule en position fragile. L\'appli ne les propose jamais seule. Tu peux en autoriser un quand ton chirurgien ou ton kiné a dit oui pour ce mouvement.'),
    ...parMuscle.map(([m, l]) => section(MUSCLES[m], liste(...l.map(([id, e]) => bascule({ nom: e.n, valeur: oui.has(id), change: v => autorise(id, v) })))))));
}

export function ecranKine({ retour }) {
  const ctx = contexte(), { kine } = session.docs.lis('choixExos');
  montre(page({ titre: 'À montrer au kiné', retour },
    h('p', { class: 'chapeau' }, 'Ces exercices ont fait sortir ton épaule sur deux séances différentes. Ils ne sont plus proposés.'),
    kine.length ? liste(...kine.map(k => ligne({ nom: nomExo(k.id, ctx), detail: 'Ajouté le ' + enClair(k.jour), ouvre: async () => {
      if (!await feuille({ titre: nomExo(k.id, ctx), texte: 'Le proposer de nouveau ? L\'appli repart de zéro pour compter les sorties sur cet exercice.', boutons: [['Le remettre', true], ['Le laisser ici', null]] })) return;
      await session.docs.change('choixExos', c => { c.kine = c.kine.filter(x => x.id !== k.id); c.remis = [...c.remis.filter(x => x.id !== k.id), { id: k.id, jour: jourDe() }]; });
      ecranKine({ retour }); annonce('Exercice remis.');
    } }))) : h('p', {}, 'Aucun exercice pour l\'instant.'),
    bouton('Préparer le résumé pour le médecin', async () => (await import('../progres/resume.js')).ecran({ retour: () => ecranKine({ retour }) }), { genre: 'discret' })));
}
