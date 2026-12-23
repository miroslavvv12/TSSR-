# Décisions

**23/12/2026, source unique.** On part de la version du 22/12 déjà construite, découpée en fichiers à des limites naturelles. Les anciens scripts de remplacement (`patchs*.py`, `new5.html`) ne servent plus.
- `source/ordre.txt` : ordre des fichiers de la page. `source/modules.json` : fichiers chargés à la demande.
- `source/donnees/` : QCM, questions ouvertes, fiches. La construction s'arrête si un champ, une source ou une réponse manque, ou si une question est en double.
- Les leçons désignent les QCM par leur numéro dans le thème : ajouter les nouvelles questions **à la fin** d'un thème, jamais au milieu.

**23/12/2026, questions en double.** 55 QCM, 6 questions ouvertes et 5 fiches différaient : on garde le texte de la version du 22/12 (corrigé et sourcé).

**23/12/2026, modules de `main`.** Styles `ws-` renommés `wd-` (ils entraient en conflit avec la page Windows Server). Les émojis de leurs textes deviennent les icônes de l'appli à l'affichage (`Traits`, dans `js/base/listes-fichiers.js`). Leurs erreurs vont dans « Mes erreurs », leurs pages dans la recherche.

**23/12/2026, simulateur Cisco.** `show ip nat statistics` et `clear ip nat translation *` ajoutés. Non simulés, donc non affichés : compteurs Hits, Misses et extended.
