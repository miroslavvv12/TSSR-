# Feuille de route

Ordre : 0, 1, 2, 4 (Linux), 5 (Windows Server), 3, 6, 7, 8, 9, 10. Le 11 est en pause.
Un chantier à la fois ; accord de Dimitri avant de passer au suivant et avant toute publication.

## Chantier 0 : une seule appli (branche `chantier-0/source-unique`)

- [x] Sauvegarde des écrits personnels (hors dépôt)
- [x] Source unique : `source/` + `outils/construire.py`. Preuve : avant toute fusion, la construction redonnait la version du 22/12 octet pour octet (SHA-256 `50d4f817…`)
- [x] Fusion : 130 QCM, 9 questions ouvertes, 7 fiches, 5 examens blancs ECF, NAT / PAT, droits et serveurs Windows, lab Cisco « NAT dynamique avec un pool »
- [x] Une commande de test sans Node : `python outils/tests/jouer.py`
- [ ] Rapprocher les doublons : guides de l'ancien simulateur (`outils/simu/`) ; missions S5 et S7 (Active Directory) avec la page Windows Server
- [x] Mobile retiré (tiroir, touches virtuelles, QR codes, styles petits écrans) ; téléphone = « Conçue pour PC »
- [x] Appli installable et hors ligne, version visible, mise à jour sur accord (page « Hors ligne »)
- [x] Départ à zéro : nouvelles clés `tssr2-…`, format numéroté, copie avant chaque mise à jour ; les anciennes clés `tssr-…` restent intactes
- [x] Tests hors ligne automatiques, appli et site de cours
- [ ] Polices intégrées (IBM Plex Sans, JetBrains Mono) : accord demandé pour le téléchargement ; en attendant, Segoe UI et Consolas
- [ ] Supprimer `source/js/modules/qr/qr.js`, qui ne sert plus (accord de Dimitri)
- [ ] Essai à la main par Dimitri, Wi-Fi coupé, puis publication sur accord
- [ ] Retirer l'ancienne chaîne : `outils/build_entrainement.py`, `outils/entrainement.frag.html`, `outils/cisco_sim.js`, `outils/linux_sim.js`

En attendant, `entrainement.html`, `js/` et `sw.js` à la racine sont encore ceux de `main`.

## À trancher avec Dimitri

- DHCP sur un routeur Cisco (`ip dhcp pool`, `ip helper-address`) : le garder, étiqueté « hors cours » ?
- Retrait de Fiche J-1, plan ECF, rythme du soir et de la voix de Bip ?
