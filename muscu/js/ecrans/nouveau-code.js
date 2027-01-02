// Choix d'un nouveau code (deux fois), et affichage de la clé de secours.
import { h, montre, page, bouton, champ, annonce } from './dom.js';
import { ecranCode } from './code.js';
import { refusCode, LONGUEUR_MIN_LONG } from '../securite/codes.js';
import { terme } from './glossaire.js';

export function choisisCode({ type = 'chiffres', retour, fait }) {
  const autre = type === 'long' ? 'chiffres' : 'long';
  const lien = h('button', { type: 'button', class: 'lien', onclick: () => choisisCode({ type: autre, retour, fait }) },
    type === 'long' ? 'Revenir à un code à 6 chiffres' : 'Choisir un code long, plus solide');
  ecranCode({
    titre: 'Choisis ton code', type, retour, liens: [lien],
    texte: type === 'long' ? `Au moins ${LONGUEUR_MIN_LONG} caractères. Trois ou quatre mots sans rapport marchent très bien.` : 'Six chiffres, différents du code de ton iPhone.',
    async valide(code) {
      const refus = refusCode(code, type);
      if (refus) return refus;
      ecranCode({
        titre: 'Retape ton code', type, retour: () => choisisCode({ type, retour, fait }),
        async valide(second) { if (second !== code) return 'Les deux codes sont différents. Retape le premier.'; return fait(code, type); },
      });
    },
  });
}

// La clé n'est affichée qu'une fois. On vérifie qu'elle est bien rangée en demandant son dernier groupe.
export function montreCleSecours({ cle, fait, retour }) {
  let copiee = false;
  const copie = bouton('Copier la clé', async () => { await navigator.clipboard.writeText(cle); copiee = true; annonce('Clé copiée. Colle-la dans l\'appli Mots de passe.'); },
    { genre: 'discret', erreur: () => annonce('La copie est refusée par l\'iPhone : recopie la clé à la main.') });
  montre(page({ titre: 'Ta clé de secours', retour, actions: [copie, bouton('Elle est rangée', verifie)] },
    h('p', { class: 'chapeau' }, 'Elle ouvre l\'appli si tu oublies ton code. Elle ne sera plus jamais affichée.'),
    h('p', { class: 'cle', 'aria-label': 'Clé de secours ' + cle.replace(/-/g, ', ') }, ...cle.split('-').map(g => h('span', {}, g))),
    h('ol', { class: 'etapes serrees' },
      h('li', {}, h('span', {}, 'Touche « Copier la clé ».')),
      h('li', {}, h('span', {}, 'Ouvre l\'appli « Mots de passe » de l\'iPhone, puis touche « + ».')),
      h('li', {}, h('span', {}, 'Écris « Muscu » comme nom, colle la clé dans « Mot de passe », et enregistre.'))),
    h('p', { class: 'encadre alerte' }, 'Sans ton code ni cette clé, tes données sont perdues. Personne ne peut les retrouver, moi non plus.')));
  function verifie() {
    const c = champ({ nom: 'Les 4 derniers caractères de la clé', max: 8 });
    const va = bouton('Continuer', async () => {
      if (c.valeur.trim().toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1') !== cle.slice(-4)) return c.dit('Ce n\'est pas ça. Regarde la clé que tu as rangée.');
      // On vide le presse-papiers : la clé ne doit pas y traîner.
      if (copiee) await navigator.clipboard.writeText(' ').catch(() => {});
      await fait();
    });
    c.saisie.addEventListener('keydown', e => { if (e.key === 'Enter') va.click(); });
    montre(page({ titre: 'Vérifions', retour: () => montreCleSecours({ cle, fait, retour }), actions: [va] },
      h('p', { class: 'chapeau' }, 'Ouvre l\'appli « Mots de passe » et lis la fin de ta ', terme('secours'), '.'), c.noeud));
    c.saisie.focus();
  }
}
