# Muscu : consignes pour Claude

Appli web pour **iPhone seulement** : musculation, course à pied, vélo de route et calories, du débutant au confirmé. Chaque personne a ses données, sur son téléphone. Installée sur l'écran d'accueil, elle marche **sans réseau**.
Elle vit dans `muscu/` et n'a aucun lien avec le reste du dépôt : **ne rien toucher en dehors de `muscu/`**, et ne rien reprendre du reste.

## Règles
- Répondre en français simple, en tutoyant. Définir chaque terme technique.
- **Le dépôt est public.** Aucune information personnelle ou de santé dans le code, les tests, les exemples, les documents ou les messages de commit. Les essais utilisent une personne inventée (`tests/outils.cjs`).
- Jamais le fichier de demande de départ ni une sauvegarde dans le dépôt. Pas d'identifiant de modèle dans les commits.
- Jamais de force-push. Fusionner dans `main`, c'est publier.
- Ne jamais écrire que l'appli soigne, diagnostique ou remplace un avis médical. **L'utilisateur décide** des exercices et des charges : l'appli signale et conseille, elle ne bloque jamais un exercice.
- Une correction de donnée va dans `js/donnees/corrections.js`, avec sa source dans `js/donnees/SOURCES.md`. `donnees.js` ne se modifie pas.
- Ne jamais dire qu'une chose marche sans l'avoir testée.

## Design
- Couleurs, tailles, espacements : seulement `css/0-jetons.css`, en clair et en sombre. Pétrole pour la structure, ambre pour l'action principale, **rouge pour les muscles travaillés** et pour les alertes (toujours avec un mot ou une icône). Le corps reste gris.
- Une action principale par écran, en bas, sous le pouce. Cibles de 44 px au moins, 48 px en général.
- Pas de mascotte, pas d'émoji, pas de message de motivation. Un message dit ce qui s'est passé, puis quoi faire.

## Commandes (Node 22 et Playwright)
```
node muscu/tests/unites.mjs                              calculs, données, chiffrement, poses 3D
node muscu/tests/seance.cjs      webkit [partie du nom]  séance en cours, de bout en bout
node muscu/tests/calories.cjs    webkit [partie du nom]  repas, recettes, menus, courses, code-barres
node muscu/tests/endurance.cjs   webkit [partie du nom]  course et vélo : sortie guidée, GPS, fichier GPX, reprise
node muscu/tests/protection.cjs  webkit [partie du nom]  code, clé de secours, sauvegarde, hors ligne, mise à jour, Face ID
node muscu/tests/tailles.cjs     webkit                  la séance tient sur un écran, du SE au Pro Max [partie du nom]
node muscu/tests/ecrans.cjs      clair|sombre 390x844 webkit [nom]   chaque écran : débordement, cibles, contraste, erreurs
node muscu/outils/empreintes.mjs                         liste des fichiers et empreintes dans sw.js
node muscu/outils/controle-publication.mjs [liste privée]   avant chaque publication
```
WebKit est le moteur de l'iPhone : c'est lui qui compte. Face ID et la mise à jour se jouent dans Chromium.

**Publier** : augmenter `js/version.js`, lancer `empreintes.mjs`, tous les tests, `controle-publication.mjs`, puis fusionner dans `main` et comparer les fichiers en ligne aux fichiers locaux. Sans `empreintes.mjs`, le service worker refuse les fichiers changés.

## Architecture
Aucune étape de construction : ce qui est écrit est ce qui est servi.

| Où | Quoi |
|---|---|
| `js/amorce.js`, `appli.js` | démarrage, verrou, chemins entre les écrans |
| `js/donnees/` | exercices, aliments, menus, courses (`donnees.js`), corrections, table Ciqual, corps en 3D |
| `js/calculs/` | règles pures, sans page ni stockage : tirage, charge conseillée, prochaine séance, récupération, but (`objectif.js`), répartition de la semaine, disques et charge maximale (`force.js`), calories, vraie dépense, courses, code-barres, PDF |
| `js/donnees/preferences.js` | barres et leur poids, grands mouvements, ordre des exercices selon le matériel préféré, matériel à la maison |
| `js/ecrans/reglages/entrainement.js` | but, niveau, répartition, matériel, « Quoi de neuf » |
| `js/ecrans/calories/quotidien.js`, `js/calculs/quotidien.js` | « Chaque jour » : protéine, créatine, aliment habituel (document `quotidien`). Rien n'est noté sans un toucher |
| `js/calculs/seance-apres.js`, `js/ecrans/muscu/seance-oubliee.js` | séance faite sans l'appli, et « Refaire cette séance » |
| `js/calculs/conseils.js`, `js/ecrans/progres/point.js` | « Le point de la semaine » : une seule chose à changer, par ordre d'importance, puis ce qui va bien. Une règle ne parle que si les données suffisent. `VERS` dit où mène chaque conseil |
| `js/calculs/habitudes.js`, `preparer.js`, `menus.js` | « Comme d'habitude », « Comment préparer », et `menu(…, { faits })` pour finir une journée entamée |
| `js/donnees/endurance.js`, `js/calculs/endurance.js` | course et vélo : séances, paliers, étapes, prochaine sortie, allures, glucides. Une sortie est une séance avec un champ `endurance` et un seul exercice ; `sortiesDe(seances, sport)` les lit. Tout calcul propre à la muscu les écarte (`s.endurance`) |
| `js/calculs/trace.js` | distance au GPS et lecture d'un fichier GPX. Les positions ne vont **jamais** dans la base |
| `js/ecrans/sport.js`, `js/ecrans/endurance/` | les trois parties de l'onglet Sport ; accueil, avant, sortie en cours (`direct.js`, l'état dans `vive.s`), après, guide |
| `js/ecrans/clavier.js` | hauteur du clavier de l'iPhone, dans `--clavier` |
| `js/stockage/` | base IndexedDB, documents, schéma vérifié, migrations avec copie automatique, sauvegarde chiffrée |
| `js/securite/` | AES-GCM, code (PBKDF2), clé de secours, Face ID (extension PRF), attente après des codes faux |
| `js/session.js` | la session ouverte : `session.docs.lis(nom)`, `.ecris(nom, valeur)` |
| `js/seance-vive.js` | la séance en cours, enregistrée à chaque geste ; elle se rouvre sans code pendant 30 minutes (mode limité, `session.docs === null`) |
| `js/ecrans/muscu/seance.js`, `seance-aides.js` | l'écran de la séance : échauffement (`s.chauffe`), série légère (`S.legere`, jamais comptée), consigne, machine prise. Il doit tenir sans défiler sur chaque iPhone : `tests/tailles.cjs` |
| `js/ecrans/` | un fichier par écran. `dom.js` : `h()`, le seul moyen de fabriquer la page ; il refuse `style`, `src`, `href`, `action` et n'insère que du texte |
| `js/trois/` | moteur 3D maison (WebGL 2) : `rendu.js` dessine, `squelette.js` pose le corps, `poses-*.js` décrivent les gestes, `materiel.js` les machines, `plat.js` le dessin de secours |
| `sw.js` | hors ligne : ne sert que les fichiers de sa liste, après contrôle de leur empreinte. Un fichier absent de la liste répond 404 |
| `js/donnees/plats.js` | plats et aliments courants, avec les mots qui y mènent : valeurs recopiées de Ciqual par leur code (un test compare), portions estimées |
| `outils/corps3d-*` | fabrication de `corps.bin` à partir de l'atlas d'anatomie (voir `SOURCES.md`) |

**Données** : changer le format d'un document = augmenter `SCHEMA`, ajouter une entrée dans `MIGRATIONS` **et** dans `RETOURS`, compléter `formatDe`, et un test. « Revenir à la version » remet les données à l'ancien format : `RETOURS` transforme un exercice ou un aliment inconnu de l'ancienne version en création de l'utilisateur. Les essais « depuis la version … » de `protection.cjs` jouent l'aller et le retour avec les vraies versions publiées (en ajouter une à chaque publication qui change le format). Une mise à jour ne doit jamais effacer de données.

**Sécurité** : aucun script, style, police ou image d'un autre site. La règle de sécurité (CSP) est écrite deux fois, dans `index.html` et `sw.js` : les garder identiques. Une seule adresse extérieure est permise, Open Food Facts, pour un code-barres scanné quand le réglage est activé ; elle est aussi limitée dans `sw.js`. Pas de `innerHTML`, pas de `localStorage`.

**Geste 3D** : `deux(base, départ, arrivée, { v: angle de vue, e: hauteur, o: matériel })`. Une main se place par `m`, le coude par `c`, le pouce par `pouce`. Options utiles : `via` (une pose de passage entre les deux), `te` (bras tendu : angle du coude gardé, la main glisse), `j.air` (pied en l'air, cheville libre), `j.av` (sens du genou, **déjà mis en miroir** à droite). Le test « corps 3D » refuse un avant-bras tordu au-delà du possible ; `tests/corps.mjs` regarde chaque geste en entier, image par image : articulation qui saute, cheville ou coude hors de ses limites, os qui tourne sur lui-même, main ou avant-bras dans le corps, bras qui plie en route. Regarder toujours le départ, l'arrivée **et le chemin**.

## À lire au besoin
- `docs/feuille-de-route.md` : où on en est, ce qui reste à vérifier, choix faits. **À tenir à jour.**
