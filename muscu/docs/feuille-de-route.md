# Feuille de route

## État : version 1.0.1, les sept étapes sont faites
1. **Socle** : installation, code, Face ID, clé de secours, données chiffrées, hors ligne, mise à jour, sauvegarde.
2. **Muscu** : séance conseillée, choix par muscle, durée et lieu, séance en cours, repos, guide isométrique, suivi de l'épaule.
3. **Calories** : journal, phrase libre, aliments et recettes personnels, calcul détaillé, courses dans le budget.
4. **Progrès** : épaule, muscles, calendrier, poids, tour de taille, calories, temps, records, résumé à partager en PDF.
5. **Catalogue** : 146 exercices, chacun avec son geste en 3D et ses muscles en rouge.
6. **Plus** : idées de repas, listes de courses, code-barres avec Open Food Facts.
7. **Finition** : accessibilité, contrastes, petit écran, tests automatiques.

## À vérifier sur un vrai iPhone
Ces points ne peuvent pas être prouvés par les tests automatiques :
- Face ID dans l'appli installée (il faut iOS 18 ou plus récent ; sinon, le code suffit) ;
- image cachée dans le sélecteur d'applis ;
- partage d'une sauvegarde, du PDF et du rappel de calendrier ;
- écran qui reste allumé et sons de repos, téléphone en silencieux ou avec de la musique ;
- lecture d'un code-barres avec l'appareil photo, et réponse réelle d'Open Food Facts ;
- fluidité de la 3D.

## Choix faits
- **Pas de framework** : peu de code, rien à mettre à jour, rien qui vienne d'un autre site.
- **Fichiers hors ligne dans IndexedDB**, pas dans le cache du navigateur : un autre site à la même adresse nettoie ce cache.
- **Verrouiller recharge la page** : rien ne reste en mémoire.
- **Corps en 3D** fait à partir d'un atlas d'anatomie libre (Z-Anatomy, BodyParts3D, CC BY-SA 4.0). Aucune image d'un autre créateur n'est copiée.
- **Dépense mesurée** : calculée sur 28 jours à partir des repas et des pesées, montrée avec sa marge d'erreur, muette s'il manque des données.
- **Open Food Facts** : éteint au départ. Seul le numéro du code-barres part ; le site voit l'adresse internet du téléphone, comme tout site.
- **Prix des courses** : ordres de grandeur, corrigés d'un toucher, puis retenus.

## Idées pour plus tard (rien de commencé)
- Lier les pesées à l'appli Santé : impossible depuis une appli web.
- Comparer deux périodes dans Progrès.
