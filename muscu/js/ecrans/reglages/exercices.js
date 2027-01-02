// Les exercices qui chargent beaucoup l'épaule : lesquels proposer, et la liste « À montrer au kiné ».
import { session } from '../../session.js';
import { CATALOGUE } from '../../donnees/corrections.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { enClair, jourDe } from '../../calculs/dates.js';
import { h, montre, page, bouton, liste, ligne, bascule, section, feuille, annonce } from '../dom.js';
import { contexte, nomExo } from '../contexte.js';

// C'est l'utilisateur qui décide : aucune question, et rien n'empêche d'ajouter un exercice à la main.
export const propose = (id, oui) => session.docs.change('choixExos', c => { c.autorises = c.autorises.filter(x => x !== id); if (oui) c.autorises.push(id); });
export const remets = id => session.docs.change('choixExos', c => { c.kine = c.kine.filter(x => x.id !== id); c.remis = [...c.remis.filter(x => x.id !== id), { id, jour: jourDe() }]; });

export function ecranAutorises({ retour }) {
  const perso = session.docs.lis('exosPerso'), tous = [...Object.entries(CATALOGUE), ...Object.entries(perso)].filter(([, e]) => e.risque), oui = new Set(session.docs.lis('choixExos').autorises), ici = () => { const y = scrollY; ecranAutorises({ retour }); scrollTo(0, y); };
  const parMuscle = Object.keys(MUSCLES).map(m => [m, tous.filter(([, e]) => e.g[0] === m)]).filter(([, l]) => l.length);
  montre(page({ titre: 'Exercices à proposer', retour },
    h('p', { class: 'chapeau' }, 'Ces exercices chargent beaucoup l\'épaule. Active ceux que l\'appli peut mettre dans tes séances. Les autres restent dans le catalogue : tu peux les ajouter quand tu veux.'),
    ...parMuscle.map(([m, l]) => { const tout = l.every(([id]) => oui.has(id)); return section(MUSCLES[m], liste(...l.map(([id, e]) => bascule({ nom: e.n, valeur: oui.has(id), change: v => propose(id, v) }))), l.length > 1 && h('button', { type: 'button', class: 'lien', onclick: async () => { const ids = l.map(([id]) => id); await session.docs.change('choixExos', c => { c.autorises = c.autorises.filter(x => !ids.includes(x)); if (!tout) c.autorises.push(...ids); }); ici(); } }, tout ? 'Tout retirer' : 'Tout proposer')); })));
}

export function ecranKine({ retour }) {
  const ctx = contexte(), { kine } = session.docs.lis('choixExos');
  montre(page({ titre: 'À montrer au kiné', retour },
    h('p', { class: 'chapeau' }, 'Ces exercices ont fait sortir ton épaule sur deux séances différentes. L\'appli ne les met plus d\'elle-même dans tes séances. Tu peux toujours les ajouter.'),
    kine.length ? liste(...kine.map(k => ligne({ nom: nomExo(k.id, ctx), detail: 'Ajouté le ' + enClair(k.jour), ouvre: async () => {
      if (!await feuille({ titre: nomExo(k.id, ctx), texte: 'Le proposer de nouveau ? L\'appli repart de zéro pour compter les sorties sur cet exercice.', boutons: [['Le remettre', true], ['Le laisser ici', null]] })) return;
      await remets(k.id); ecranKine({ retour }); annonce('Exercice remis.');
    } }))) : h('p', {}, 'Aucun exercice pour l\'instant.'),
    bouton('Préparer le résumé pour le médecin', async () => (await import('../progres/resume.js')).ecran({ retour: () => ecranKine({ retour }) }), { genre: 'discret' })));
}
