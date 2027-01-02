import * as horsLigne from '../../hors-ligne.js';
import * as coffre from '../../securite/coffre.js';
import { detruit } from '../../stockage/base.js';
import { migre, prepareRetour } from '../../stockage/migrations.js';
import { vive } from '../../seance-vive.js';
import { session, sansVerrouImmediat } from '../../session.js';
import { tableur as fichierTableur } from '../../calculs/tableur.js';
import { jourDe } from '../../calculs/dates.js';
import { contexte } from '../contexte.js';
import { partageFichier } from '../sauvegardes.js';
import { VERSION } from '../../version.js';
import { h, montre, page, bouton, feuille, section, annonce } from '../dom.js';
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

// Seule l'adresse part. Celui qui la reçoit a sa propre appli, vide, avec son propre code.
export async function partage() {
  const url = new URL('./', document.baseURI).href;
  if (!await feuille({ titre: 'Partager l\'appli', texte: ['Tu envoies seulement l\'adresse. La personne aura sa propre appli, vide, avec son propre code. Elle ne verra rien de toi, et tu ne verras rien d\'elle.', 'Il lui faut un iPhone : elle ouvre l\'adresse dans Safari, et l\'appli lui montre comment l\'installer.'], boutons: [['Envoyer l\'adresse', true], ['Annuler', null]] })) return;
  await sansVerrouImmediat(async () => {
    if (navigator.share) try { await navigator.share({ title: 'Muscu', url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); annonce('Adresse copiée.'); } catch { await feuille({ titre: 'L\'adresse', texte: h('p', { class: 'cle une' }, url), boutons: [['Fermer', null]] }); }
  });
}
export async function tableur() {
  const ctx = contexte(); if (!ctx.seances.length) return annonce('Aucune séance enregistrée pour l\'instant.');
  if (!await feuille({ titre: 'Tes séances dans un tableur', texte: 'Date, exercice, charge et répétitions de chaque série. Ce fichier n\'est pas chiffré : celui qui l\'a peut le lire. Il ne remplace pas une sauvegarde.', boutons: [['Créer le fichier', true], ['Annuler', null]] })) return;
  if (await partageFichier(fichierTableur(ctx.seances, ctx), `seances-${jourDe()}.csv`, 'text/csv')) annonce('Fichier créé.');
}

const points = (...l) => h('ul', { class: 'puces' }, ...l.map(t => h('li', {}, t)));
export function ecranProtection({ retour }) {
  montre(page({ titre: 'Ta protection', retour },
    section('Ce qui est protégé', points(
      'Toutes tes données sont chiffrées dans le téléphone : poids, repas, séances, épaule. Sans ton code, on ne lit ni mot ni chiffre.',
      'Ton code n\'est écrit nulle part. Chaque essai est volontairement lent, et 5 codes faux font attendre.',
      'L\'appli se verrouille quand tu la quittes, et son contenu est caché dans la liste des applis ouvertes.',
      'L\'appli ne parle à aucun site, sauf Open Food Facts si tu actives les codes-barres. Elle n\'envoie que le numéro du produit, et le navigateur lui-même bloque les autres sites.',
      'Le GPS ne sert que pendant une sortie, si tu l\'actives. L\'appli additionne les mètres, garde la distance et oublie les positions. Un fichier GPX est lu dans le téléphone, et son trajet n\'est pas gardé.',
      'Chaque fichier de l\'appli est vérifié avant d\'être installé. Une mise à jour attend ton accord.')),
    section('Ce qui ne l\'est pas', points(
      'La séance en cours, et elle seule : pendant 30 minutes, elle se rouvre sans code, pour que tu ne tapes pas ton code entre deux séries. On y voit tes exercices et tes charges du jour, ou ta sortie et sa distance, rien d\'autre.',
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
    section('Calculs', points('Point de la semaine : au-delà de 1 % de ton poids perdu par semaine, le muscle part aussi (Helms et collègues, 2014) ; au-delà de 0,5 % pris, c\'est surtout du gras (Iraki et collègues, 2019). L\'ordre des conseils est un choix de l\'appli.', 'Plats cuits à l\'avance : au frigo dans les 2 heures, mangés dans les 3 jours (Anses).', 'Calories au repos : formule de Mifflin et St Jeor (1990). L\'écart avec la réalité dépasse parfois 10 %.', 'Protéines : 1,4 à 1,6 g par kilo, ou 1,6 à 2 g si ton but est le muscle ou la force. C\'est la fourchette conseillée par l\'International Society of Sports Nutrition (2017).', 'Pour prendre du poids : 200 calories de plus par jour, un petit surplus. Un plus grand ajoute surtout du gras (Helms et collègues, 2023).', 'Calories dépensées : moyennes du Compendium of Physical Activities. Jamais ajoutées à ce qu\'il te reste.', 'Progression des charges : par petites étapes, comme le conseille l\'American College of Sports Medicine (2009).', 'Échauffement : des séries légères sur la machine elle-même, comme le retient une revue d\'études de 2021 (Iversen et collègues, Sports Medicine). Les 5 minutes tranquilles et la moitié de la charge sont des choix de l\'appli.')),
    section('Entraînement', points('Séries, répétitions et repos selon ton but : position de l\'American College of Sports Medicine (2026), appuyée sur 137 revues d\'études. Force : charges lourdes, autour de 80 % du maximum. Muscle : environ 10 séries par semaine et par muscle. Chaque grand muscle deux fois par semaine.', 'Repos : plus d\'une minute aide un peu à prendre du muscle, et au-delà d\'une minute et demie rien de net (Singer et collègues, 2024). Pour la force, l\'appli prévoit plus long.', 'Séries par muscle : un muscle qui aide compte pour une demi-série (Pelland et collègues, 2024).', 'Deux par deux : force et muscle comparables pour moins de temps, surtout avec deux muscles différents (Zhang et collègues, 2025).', 'Charge maximale : formule d\'Epley, seulement à partir de séries de 10 répétitions ou moins. Au-delà, l\'erreur devient trop grande.', 'Les nombres exacts de chaque niveau, les séries légères avant une charge lourde et la baisse de 10 % après trois échecs sont des choix de l\'appli.')),
    section('Course et vélo', points('Durée : courir plus de 10 % au-dessus de sa plus longue course des 30 derniers jours va avec plus de blessures (Frandsen et collègues, 2025, 5 205 coureurs).', 'Débuter : commencer quand marcher 30 minutes est facile (American Family Physician, 2004). Aucune étude ne dit quel programme alterné est le meilleur : les dix paliers sont un choix de l\'appli.', 'Facile, c\'est pouvoir parler : le test de la parole suit bien les seuils mesurés en laboratoire. La plupart des sorties faciles et peu de dures : ce que font les sportifs d\'endurance (Oliveira et collègues, 2024).', 'Avec la muscu : faire les deux ne freine ni le muscle ni la force. Seule la force explosive y perd un peu dans la même séance, moins avec 3 heures entre les deux (Schumann et collègues, 2022).', 'Cœur : maximum estimé à 208 moins 0,7 fois l\'âge (Tanaka et collègues, 2001), à une dizaine de battements près.', 'Temps possibles sur une autre distance : formule de Riegel, correcte jusqu\'au semi-marathon et trop optimiste sur marathon (Vickers et Vertosick, 2016).', 'Manger en roulant : 30 à 60 g de glucides par heure au-delà d\'une heure et quart environ, jusqu\'à 90 g sur les très longues sorties si le ventre y est habitué (Jeukendrup, 2014). Boire à la soif. Valeurs des aliments : Ciqual.', 'Règles du vélo : Service-Public et Sécurité routière.')),
    section('Corps en 3D', points('Modèle adapté de Z-Anatomy (Gauthier Kervyn, Marcin Zielinski), lui-même tiré de BodyParts3D (Database Center for Life Science, Japon). Licence Creative Commons BY-SA 4.0 : le modèle de l\'appli est partagé aux mêmes conditions.', 'Muscles choisis, simplifiés et animés pour l\'appli. C\'est un dessin pour comprendre un mouvement, pas un document médical.')),
    section('iPhone', points('Une appli web ne peut ni vibrer, ni envoyer un rappel quand elle est fermée, ni lire Apple Santé, ni suivre une sortie écran verrouillé.', 'Pour un rappel, ajoute la séance au calendrier depuis « Ma semaine ».'))));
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
