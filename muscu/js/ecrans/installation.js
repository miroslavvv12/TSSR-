// Ouvert dans Safari : on demande d'installer l'appli avant toute saisie, car Safari et l'appli installée
// ne partagent pas leurs données.
import { h, montre, page } from './dom.js';

export function ecranInstallation() {
  const etape = (titre, texte) => h('li', {}, h('strong', {}, titre), h('span', {}, texte));
  montre(page({ titre: 'Installe d\'abord l\'appli', classe: 'installation' },
    h('p', { class: 'chapeau' }, 'Ce que tu saisirais ici, dans Safari, ne suivrait pas dans l\'appli installée.'),
    h('ol', { class: 'etapes' },
      etape('Ouvre cette page dans Safari', 'C\'est le navigateur avec la boussole bleue.'),
      etape('Touche Partager', 'Le carré avec une flèche vers le haut. Si tu ne le vois pas, touche d\'abord les trois points, en bas à droite.'),
      etape('Touche « Sur l\'écran d\'accueil »', 'Fais défiler la liste vers le bas. Si tu ne le trouves pas, touche « En voir plus ».'),
      etape('Touche « Ajouter », en haut à droite', 'Si « Ouvrir en tant qu\'app web » apparaît, laisse-le activé.'),
      etape('Ouvre « Muscu » depuis l\'écran d\'accueil', 'Tu peux ensuite fermer Safari.'))));
}
