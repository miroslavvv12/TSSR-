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

## Objectifs d'entraînement

- Séries, charges et fréquence : position de l'American College of Sports Medicine (ACSM), 2026, <https://acsm.org/resistance-training-guidelines-update-2026/>. Force : charges lourdes, autour de 80 % du maximum et plus. Muscle : environ 10 séries par muscle et par semaine. Chaque grand muscle au moins deux fois par semaine.
- Une série compte pour moitié sur un muscle qui aide : Pelland et collègues, 2024, article pas encore relu par d'autres chercheurs, <https://sportrxiv.org/index.php/server/preprint/view/460>.
- Repos : Singer et collègues, 2024, <https://www.frontiersin.org/articles/10.3389/fspor.2024.1429789/full>. Plus d'une minute aide un peu à prendre du muscle ; rien de net au-delà d'une minute et demie.
- Deux exercices enchaînés : Zhang et collègues, 2025, <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12011898/>. Résultats comparables en moins de temps.
- Charge maximale : formule d'Epley. Ces formules ne sont fiables que sur des séries d'environ 10 répétitions ou moins, <https://pubmed.ncbi.nlm.nih.gov/18714230/>.
- Prendre du poids : petit surplus seulement, Slater et collègues, 2019, <https://www.frontiersin.org/articles/10.3389/fnut.2019.00131/full> ; Helms et collègues, 2023, <https://link.springer.com/article/10.1186/s40798-023-00651-y>.
- **Choix de l'appli**, sans source qui fixe un nombre exact : les nombres de séries par niveau, 5 % de marge quand le but change, 10 % de moins après trois échecs de suite, 10 % (bas du corps) ou 5 % (haut) de plus au maximum après « Facile », les paliers des séries légères, 200 calories de surplus, l'ordre des exercices selon le matériel préféré.

## Guide du débutant

- Deux jours ou plus par semaine pour les grands muscles : Organisation mondiale de la santé, 2020, <https://bjsm.bmj.com/content/54/24/1451>.
- Courbature : elle vient quelques heures après un effort inhabituel, <https://sante.fr/douleurs-musculaires-crampes-et-courbatures>.
- Douleur dans la poitrine, essoufflement anormal, palpitations ou malaise pendant l'effort : les dix règles du Club des cardiologues du sport, <https://cif-ffc.fr/menuCif/telechargement/CEMcardio_10Regles_coeuretsport.pdf>.
- Les premières semaines, la force vient surtout du geste appris : Folland et Williams, 2007, <https://pubmed.ncbi.nlm.nih.gov/17241104/>. Le muscle commence aussi à grossir dès le début.
- Estimer combien de répétitions il reste est un bon repère, avec une erreur d'environ une répétition : Halperin et collègues, 2021, <https://sportrxiv.org/index.php/server/preprint/view/67>.
