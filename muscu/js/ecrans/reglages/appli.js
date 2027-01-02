import * as horsLigne from '../../hors-ligne.js';
import * as coffre from '../../securite/coffre.js';
import { detruit } from '../../stockage/base.js';
import { migre, prepareRetour } from '../../stockage/migrations.js';
import { vive } from '../../seance-vive.js';
import { session } from '../../session.js';
import { VERSION } from '../../version.js';
import { h, montre, page, bouton, feuille, section } from '../dom.js';
import { ecranCode } from '../code.js';
import { essaie } from '../ouverture.js';

// Les données reprennent d'abord la forme que l'ancienne version sait lire. Si le retour échoue, elles reviennent à la forme actuelle.
async function revient(version) {
  if (vive.s) return feuille({ titre: 'Une séance est en cours', texte: 'Termine-la d\'abord, puis reviens ici.' });
  if (!await feuille({ titre: 'Revenir en arrière ?', texte: 'Utile si la dernière version pose problème. Tes données restent là. Les réglages ajoutés depuis reprendront leur valeur de départ.', boutons: [['Revenir en arrière', true], ['Annuler', null]] })) return;
  const change = await prepareRetour(session.docs, version), ok = await horsLigne.revient().catch(() => false);
  if (ok) return;
  if (change) await migre(session.docs);
  await feuille({ titre: 'Retour impossible', texte: 'L\'ancienne version n\'est plus dans le téléphone. Rien n\'a changé.' });
}

export async function ecranMaj({ retour }) {
  const info = h('div', { class: 'pile' }, h('p', {}, 'Recherche…'));
  montre(page({ titre: 'Mise à jour', retour }, info));
  const e = await horsLigne.cherche(() => info.replaceChildren(h('p', {}, 'Une nouvelle version se télécharge…'))).catch(() => null), lignes = [h('p', {}, `Version installée : ${e?.version || VERSION}.`)];
  if (!e) lignes.push(h('p', { class: 'encadre alerte' }, 'Le fonctionnement sans réseau n\'est pas encore prêt. Ferme l\'appli, puis rouvre-la avec du réseau.'));
  else {
    lignes.push(h('p', {}, e.pret ? 'Tout est dans le téléphone : l\'appli marche sans réseau.' : 'Le téléchargement n\'est pas complet. Laisse l\'appli ouverte avec du réseau.'));
    if (e.nouvelle) lignes.push(h('p', {}, `La version ${e.nouvelle} est prête. Tes données ne changent pas, et une copie est faite si leur format évolue.`), bouton('Installer la version ' + e.nouvelle, horsLigne.applique));
    else lignes.push(h('p', { class: 'doux' }, navigator.onLine ? 'Aucune nouvelle version.' : 'Pas de réseau : impossible de vérifier.'));
    if (e.precedente) lignes.push(bouton(`Revenir à la version ${e.precedente}`, () => revient(e.precedente), { genre: 'discret' }));
  }
  info.replaceChildren(...lignes);
}

const points = (...l) => h('ul', { class: 'puces' }, ...l.map(t => h('li', {}, t)));
export function ecranProtection({ retour }) {
  montre(page({ titre: 'Ta protection', retour },
    section('Ce qui est protégé', points(
      'Toutes tes données sont chiffrées dans le téléphone : poids, repas, séances, épaule. Sans ton code, on ne lit ni mot ni chiffre.',
      'Ton code n\'est écrit nulle part. Chaque essai est volontairement lent, et 5 codes faux font attendre.',
      'L\'appli se verrouille quand tu la quittes, et son contenu est caché dans la liste des applis ouvertes.',
      'L\'appli ne parle à aucun site, sauf Open Food Facts si tu actives les codes-barres. Elle n\'envoie que le numéro du produit, et le navigateur lui-même bloque les autres sites.',
      'Chaque fichier de l\'appli est vérifié avant d\'être installé. Une mise à jour attend ton accord.')),
    section('Ce qui ne l\'est pas', points(
      'La séance en cours, et elle seule : pendant 30 minutes, elle se rouvre sans code, pour que tu ne tapes pas ton code entre deux séries. On y voit tes exercices et tes charges du jour, rien d\'autre.',
      'Un téléphone déverrouillé avec l\'appli ouverte : on voit ce que tu vois.',
      'Un code que quelqu\'un t\'a vu taper, ou facile à deviner. Un code long, dans Sécurité, résiste bien mieux qu\'un code à 6 chiffres.',
      'Un téléphone piraté en profondeur : aucune appli ne peut s\'en défendre.',
      'Le résumé pour le médecin et les fichiers de calendrier, une fois partagés : ils sont lisibles par celui qui les reçoit.',
      'Le compte GitHub qui publie l\'appli. Active la validation en deux étapes dessus : c\'est la protection la plus utile contre une fausse mise à jour.')),
    section('L\'adresse de l\'appli', h('p', {}, 'Elle est publique, sans être référencée. Celui qui l\'ouvre voit une appli vide : tes données n\'y sont pas.'))));
}

export function ecranSources({ retour }) {
  montre(page({ titre: 'Sources et limites', retour },
    h('p', { class: 'encadre' }, 'Cette appli compte et conseille. Elle ne soigne pas, ne pose aucun diagnostic et ne remplace pas ton médecin, ton chirurgien ou ton kiné.'),
    section('Aliments', points('Table Ciqual 2025 de l\'Anses, 3 341 aliments (licence ouverte). 143 aliments sans valeur de calories n\'ont pas été repris.', 'Les aliments courants ont une valeur moyenne et une portion supposée, que tu peux corriger.', 'Codes-barres : Open Food Facts, base libre (licence ODbL), remplie par ses utilisateurs. Vérifie avec l\'étiquette.')),
    section('Calculs', points('Calories au repos : formule de Mifflin et St Jeor (1990). L\'écart avec la réalité dépasse parfois 10 %.', 'Protéines : 1,4 à 1,6 g par kilo, dans la fourchette conseillée par l\'International Society of Sports Nutrition (2017).', 'Calories dépensées : moyennes du Compendium of Physical Activities. Jamais ajoutées à ce qu\'il te reste.', 'Progression des charges : par petites étapes, comme le conseille l\'American College of Sports Medicine (2009).', 'Échauffement : des séries légères sur la machine elle-même, comme le retient une revue d\'études de 2021 (Iversen et collègues, Sports Medicine). Les 5 minutes tranquilles et la moitié de la charge sont des choix de l\'appli.')),
    section('Corps en 3D', points('Modèle adapté de Z-Anatomy (Gauthier Kervyn, Marcin Zielinski), lui-même tiré de BodyParts3D (Database Center for Life Science, Japon). Licence Creative Commons BY-SA 4.0 : le modèle de l\'appli est partagé aux mêmes conditions.', 'Muscles choisis, simplifiés et animés pour l\'appli. C\'est un dessin pour comprendre un mouvement, pas un document médical.')),
    section('iPhone', points('Une appli web ne peut ni vibrer, ni envoyer un rappel quand elle est fermée, ni lire Apple Santé.', 'Pour un rappel, ajoute la séance au calendrier depuis « Ma semaine ».'))));
}

export async function ecranEffacer({ retour }) {
  if (!await feuille({ titre: 'Tout effacer ?', texte: 'Séances, repas, poids, réglages et copies automatiques seront supprimés de ce téléphone. Seul un fichier de sauvegarde permettrait de les retrouver.', danger: true, boutons: [['Continuer', true], ['Annuler', null]] })) return;
  ecranCode({ titre: 'Confirme avec ton code', texte: 'Dernière étape : tout sera effacé juste après.', type: await coffre.typeDeCode(), attente: await coffre.attenteRestante(), retour,
    valide: code => essaie(async () => {
      await coffre.verifieCode(code);
      if (!await feuille({ titre: 'Effacer définitivement ?', texte: 'C\'est la deuxième et dernière confirmation.', danger: true, boutons: [['Tout effacer', true], ['Annuler', null]] })) return retour();
      await detruit(); location.reload();
    }) });
}
