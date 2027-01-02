# D'où viennent les données

## Corps en 3D (`corps.bin`)

Modèle dérivé de **Z-Anatomy**, « The libre 3D atlas of anatomy » (Gauthier Kervyn, Marcin Zielinski), lui-même dérivé de
**BodyParts3D**, © The Database Center for Life Science (Kousaku Okubo).

- Licence : [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr). Le fichier `corps.bin` est donc lui aussi sous CC BY-SA 4.0.
- Source : <https://github.com/Z-Anatomy/Models-of-human-anatomy>, lu dans le paquet npm `@authorod/svitylo-3d-anatomy-data` 1.2.0.
- Modifications : choix des muscles visibles, muscles gonflés, flanc refait en surface continue, coudes et genoux recouverts d'une enveloppe lisse, yeux fermés, maillage allégé,
  points attachés à un squelette simplifié, sens des fibres calculé.
- Le modèle sert à montrer un mouvement. Ce n'est pas un document médical.

Pour le refaire, dans l'ordre : `outils/corps3d-1-formes.py`, `outils/corps3d-2-vues.js` (dans une page, avec WebGL),
`outils/corps3d-2b-fibres.py`, `outils/corps3d-3-allege.mjs`. L'étape 1 lit les fichiers du paquet décompressés avec `meshoptimizer`.

## Aliments (`ciqual.json`)

Extrait de la **table de composition nutritionnelle des aliments Ciqual**, Anses : <https://ciqual.anses.fr>.

`plats.js` donne un nom courant et une portion à 277 de ces aliments. Les valeurs pour 100 g sont celles de la table, retrouvées par leur code. Les portions sont des ordres de grandeur, affichés et modifiables à chaque repas.

## Échauffement

- Une ou quelques séries légères sur l'exercice lui-même suffisent avant la musculation : Iversen et collègues, « No Time to Lift? », *Sports Medicine*, 2021,
  <https://pubmed.ncbi.nlm.nih.gov/34125411/>.
- Choix de l'appli, sans source qui fixe un nombre exact : 5 minutes de cardio tranquille, puis une série de 10 au plus à environ la moitié de la charge, une seule par muscle.
