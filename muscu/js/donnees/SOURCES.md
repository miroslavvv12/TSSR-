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

## Protéine en poudre et créatine

- Protéines : 20 à 40 g par prise, 1,4 à 2 g par kilo et par jour pour quelqu'un qui s'entraîne ; le total de la journée compte plus que l'heure. Position de l'International Society of Sports Nutrition (ISSN), 2017, <https://pubmed.ncbi.nlm.nih.gov/28642676/>.
- Créatine : 3 à 5 g par jour suffisent, les fortes doses du début ne sont pas nécessaires, et le poids pris les premiers temps est surtout de l'eau. ISSN, 2021, <https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7871530/>.
- 3 g par jour dans un complément vendu en France : Anses, avis 2026-SA-0093, <https://www.anses.fr/system/files/NUT-2026-SA-0093.pdf>.
- « Un ou deux kilos » d'eau : ordre de grandeur de sources secondaires, <https://getfitcraft.com/science/does-creatine-make-you-gain-weight-research>.
- Créatinine et prise de sang : <https://www.imagerieclaudebernard.fr/news/creatine-prise-de-sang-creatinine-faussee-cystatine-c-delai/>.
- Valeurs pour 100 g : « Whey native Nutrimuscle », <https://innutswetrust.fr/marques/nutrimuscle/770-whey-native-isolate-nature/> ; « Impact Whey MyProtein », <https://www.fatsecret.fr/calories-nutrition/myprotein/impact-whey-protein/100g>. Elles changent selon le goût et le lot : l'appli demande de comparer avec l'étiquette. Ces noms servent seulement à reconnaître le produit ; l'appli n'a aucun lien avec ces marques.
- L'avis de l'Anses et les deux positions de l'ISSN ont été lus par leurs résumés, pas en entier.
- **Choix de l'appli** : ne pas mesurer la vraie dépense avec les pesées des 28 premiers jours de créatine.

## Point de la semaine et repas

- Perdre 0,5 à 1 % de son poids par semaine, pas plus, pour garder le muscle : Helms, Aragon et Fitschen, 2014, <https://link.springer.com/article/10.1186/1550-2783-11-20>.
- Prendre 0,25 à 0,5 % par semaine, pas plus, pour limiter le gras : Iraki et collègues, 2019, <https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710>. Ces deux articles parlent de pratiquants de musculation, et ont été lus par leurs résumés.
- Plat cuisiné maison : au frigo dans les 2 heures, mangé dans les 3 jours. Anses, <https://www.anses.fr/fr/content/conseils-dhygiene-dans-la-cuisine-dix-gestes-simples-pour-prevenir-les-risques>.
- **Choix de l'appli**, sans source qui fixe un nombre exact : l'ordre des conseils, 4 journées notées pour juger une semaine, 5 pesées sur 14 jours pour juger un rythme, 8 sur 21 jours pour parler d'un poids qui ne bouge plus, 7 jours sans séance, 14 jours sans travailler un muscle. Les temps de cuisson sont des repères de cuisine courante.

## Exercices lestés

- Tractions, tractions en supination et dips avec un poids accroché : mêmes gestes et mêmes muscles que sans lest. Pour la charge maximale estimée, le poids du corps et le lest sont additionnés avant la formule d'Epley, puis le poids du corps est retiré.
- **Choix de l'appli** : passer au lest une fois toutes les séries réussies à 10 répétitions (but « force ») ou 15 (but « muscle »), et l'ajouter par 2,5 kg.

## Course et vélo

- Allonger doucement : une course plus longue de plus de 10 % que la plus longue des 30 derniers jours va avec plus de blessures. Frandsen et collègues, 2025, 5 205 coureurs, <https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110>.
- Débuter : alterner marche et course, quand marcher 30 minutes est facile. American Family Physician, 2004, <https://www.aafp.org/afp/2004/0401/p1781.html>. Aucune étude ne dit quel programme est le meilleur : <https://pmc.ncbi.nlm.nih.gov/articles/PMC9528699>.
- Pouvoir parler, repère de l'allure facile : <https://pubmed.ncbi.nlm.nih.gov/25536539/>, <https://link.springer.com/article/10.1007/s40279-022-01690-3>.
- Surtout du facile, peu de dur : Oliveira et collègues, 2024, <https://pmc.ncbi.nlm.nih.gov/articles/PMC11329428>.
- Avec la muscu : ni le muscle ni la force maximale n'y perdent ; la force explosive un peu, moins avec 3 heures entre les deux. Schumann et collègues, 2022, <https://pubmed.ncbi.nlm.nih.gov/34757594/> ; Lundberg et collègues, 2022, <https://link.springer.com/article/10.1007/s40279-022-01688-x>. Le même jour, la muscu d'abord : <https://pubmed.ncbi.nlm.nih.gov/28917030/>.
- Fréquence cardiaque maximale : 208 − 0,7 × âge. Tanaka et collègues, 2001, <https://pubmed.ncbi.nlm.nih.gov/11153730/>. Zones : American College of Sports Medicine, 2011, <https://pubmed.ncbi.nlm.nih.gov/21694556/>.
- Temps possible sur une autre distance : T2 = T1 × (D2 ÷ D1)^1,06, juste jusqu'au semi-marathon. Vickers et Vertosick, 2016, <https://pmc.ncbi.nlm.nih.gov/articles/PMC5000509>. L'appli s'arrête à trois fois la distance courue, c'est son choix.
- Énergie : environ 1 kcal par kilo et par kilomètre en courant (Margaria et collègues, 1963, <https://pubmed.ncbi.nlm.nih.gov/13932993/>) ; à vélo, Compendium of Physical Activities selon la vitesse, <https://fitmum.ku.dk/2011_Compendium_of_Physical_Activities.pdf>.
- Glucides pendant l'effort : 30 à 60 g par heure, jusqu'à 90 g au-delà de 2 h 30. Jeukendrup, 2014, <https://pubmed.ncbi.nlm.nih.gov/24791914/> ; <https://pubmed.ncbi.nlm.nih.gov/21660838/>. Boire à la soif : <https://www.aafp.org/pubs/afp/issues/2021/0215/p252.html>. Glucides des aliments à emporter : Ciqual, comparés par un test ; les portions sont estimées.
- Chaussures : le confort d'abord, aucun type n'a prouvé qu'il évite les blessures, <https://pmc.ncbi.nlm.nih.gov/articles/PMC7740063>.
- Règles du vélo : <https://www.service-public.gouv.fr/particuliers/vosdroits/F34169>, <https://www.securite-routiere.gouv.fr/reglementation-liee-aux-modes-de-deplacements/velo/equipements-obligatoires-velo>.
- **Choix de l'appli**, sans source qui fixe un nombre exact : les dix paliers et leurs trois sorties, les durées de chaque séance, une seule séance dure par semaine, les distances minimales des marques, les seuils du GPS, la pression et l'entretien du vélo (repères courants).
