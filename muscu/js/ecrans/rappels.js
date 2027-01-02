// Rappels au démarrage, un seul à la fois : sorties en hausse, puis sauvegarde en retard.
import { session } from '../session.js';
import { tendance } from '../calculs/epaule.js';
import { sauvegardeEnRetard, joursEntre, jourDe } from '../calculs/dates.js';
import { feuille, annonce } from './dom.js';

export async function verifie(ctx, refait) {
  const e = session.docs.lis('etat'), auj = jourDe(), h = tendance(session.docs.lis('sorties'), e.creeLe, auj).hausse;
  if (h && (!e.hausseVue || joursEntre(e.hausseVue, auj) >= 7)) {
    await session.docs.change('etat', x => { x.hausseVue = auj; });
    const r = await feuille({ titre: 'Ton épaule sort plus souvent', texte: ['Le nombre de sorties monte depuis deux semaines. Parles-en à ton kiné ou à ton chirurgien.', 'En attendant, l\'appli peut espacer les séances du haut du corps de 48 heures au moins. Baisse aussi tes charges d\'une plaque sur ces exercices.'], boutons: [['Espacer les séances du haut', 'espace'], ['Préparer le résumé pour eux', 'resume'], ['Plus tard', null]] });
    if (r === 'espace') { await session.docs.change('reglages', x => { x.espacer = true; }); refait(); annonce('Séances du haut espacées. Tu peux revenir en arrière dans Réglages.'); }
    if (r === 'resume') (await import('./progres/resume.js')).ecran({ retour: refait }); return;
  }
  const retard = sauvegardeEnRetard(e, auj);
  if (retard && (!e.rappelLe || joursEntre(e.rappelLe, auj) >= 3)) {
    await session.docs.change('etat', x => { x.rappelLe = auj; });
    if (await feuille({ titre: 'Sauvegarde tes données', texte: e.sauvegardeLe ? `Ta dernière sauvegarde date de ${retard} jours.` : `Tu n'as pas encore de sauvegarde après ${retard} jours. Si tu perds ton téléphone, tout est perdu.`, boutons: [['Sauvegarder', true], ['Plus tard', null]] })) (await import('./sauvegardes.js')).ecranExport({ retour: refait });
  }
}
