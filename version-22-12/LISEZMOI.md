# Entraînement TSSR — version du 22/12/2026

Code source de la version mise en ligne le 22/12/2026 à 16 h 52. Cette branche part de `main` (inchangée) ; tout le nouveau est dans ce dossier.

## Dossiers
- `appli/` : l'application construite, identique octet pour octet à la version en ligne (`index.html` + `js/`).
- `pro/` : dernière étape de construction (`build6.py`, sources dans `pro/src/`) et les tests.
- `refonte/` : étapes précédentes. `new5.html` est la page de départ de `build6.py`.
- `net/`, `ws/`, `res/`, `ui/`, `sync/` : sources plus anciennes (simulateur réseau, Windows Server simulé, pannes et trajets, affichage PC, synchro), déjà intégrées dans `new5.html`. Leurs scripts sont gardés pour référence : leurs pages d'entrée intermédiaires ne sont pas dans le dépôt.
- `essai/` : pages de test créées par `mk.sh` (non versionnées, sauf `sim.js`).
- `en-cours/` : « Consignes sur l'autre écran », commencé après la mise en ligne et inachevé. Pour l'appliquer, depuis la racine du dépôt : `git apply --directory=version-22-12 version-22-12/en-cours/consignes-autre-ecran.patch`, puis copier `t_cons.py` dans `pro/`.

## Construire
Python 3 suffit :

    bash pro/mk.sh

Résultat : `pro/new6.html` et `pro/js/`, puis les pages de test dans `essai/`.

## Tester
Il faut Google Chrome (chemin dans `pro/cdp.py`). Depuis `pro/`, après la construction :

    python tsim.py 1440 900        # simulateur réseau, à la souris
    python t_cadre.py 1366 768     # cadre des labs
    python t_ecran.py              # second écran
    python tnl2.py                 # exercices réseau
    python tetiq.py 1440 900 0 4   # noms de ports
    python tboot.py                # démarrage
    python tsync2.py 1             # synchro, groupes 1 à 7

`par.py` en lance plusieurs à la fois : `python par.py 90 "tboot.py" "t_ecran.py"`.

Limites connues :
- `tfonc.py questions` et `tfonc.py examen` ont chacun un échec dû au script de test, pas à l'application.
- `tsync2.py 8` et `tcles.py` ont besoin de données ou d'une page qui ne sont pas publiées.

## Non publié
Cours, TP, documents personnels et progression réelle. `pro/vrai.py` fournit une progression fictive pour les tests.
