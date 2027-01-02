// Sauvegarde en fichier, restauration, copies automatiques. Tout est chiffré.
import { session, sansVerrouImmediat } from '../session.js';
import { jourDe, enClair, sauvegardeEnRetard } from '../calculs/dates.js';
import { h, montre, page, bouton, champ, feuille, annonce } from './dom.js';
import { exporte, importe, motDePassePropose, MauvaisMotDePasse, FichierIllisible, TropRecent, TAILLE_MAX } from '../stockage/sauvegarde.js';
import { transforme } from '../stockage/migrations.js';
import { LONGUEUR_MIN_SAUVEGARDE } from '../securite/codes.js';
import { terme } from './glossaire.js';

// Ouvre la feuille de partage de l'iPhone. Renvoie false si l'utilisateur a renoncé.
export async function partageFichier(contenu, nom, type) {
  const f = new File([contenu], nom, { type });
  return sansVerrouImmediat(async () => {
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; if (e.name !== 'NotAllowedError') throw e; }
    }
    const url = URL.createObjectURL(f), a = document.createElement('a');
    a.href = url; a.download = nom; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  });
}

export function ecranExport({ retour }) {
  const mdp = champ({ nom: 'Mot de passe de la sauvegarde', aide: `Au moins ${LONGUEUR_MIN_SAUVEGARDE} caractères. Il est différent de ton code.`, max: 128 });
  let fichier = null;
  const propose = h('button', { type: 'button', class: 'lien gauche', onclick: () => { mdp.saisie.value = motDePassePropose(); mdp.dit(''); mdp.saisie.blur(); } }, 'M\'en proposer un solide');
  const prepare = bouton('Préparer le fichier', async () => {
    if (mdp.valeur.length < LONGUEUR_MIN_SAUVEGARDE) return mdp.dit(`Il faut au moins ${LONGUEUR_MIN_SAUVEGARDE} caractères.`);
    fichier = await exporte(session.docs.tout(), mdp.valeur);
    // Le partage demande un toucher juste avant : la préparation est trop longue pour être faite dans le même geste.
    const envoie = bouton('Enregistrer le fichier', async () => {
      if (!await partageFichier(fichier, `muscu-${jourDe()}.json`, 'application/json')) return;
      await session.docs.change('etat', e => { e.sauvegardeLe = jourDe(); e.plusTard = null; });
      annonce('Sauvegarde enregistrée.'); retour();
    });
    montre(page({ titre: 'Sauvegarde prête', retour: () => ecranExport({ retour }), actions: [envoie] },
      h('ol', { class: 'etapes serrees' }, h('li', {}, h('span', {}, 'Range d\'abord ce mot de passe dans l\'appli « Mots de passe ».')), h('li', {}, h('span', {}, 'Touche « Enregistrer le fichier », puis « Enregistrer dans Fichiers ».'))),
      h('p', { class: 'cle une' }, mdp.valeur), copier(mdp.valeur), h('p', { class: 'encadre' }, 'Sans ce mot de passe, le fichier ne peut pas être relu.')));
  });
  montre(page({ titre: 'Sauvegarder', retour, actions: [prepare] },
    h('p', { class: 'chapeau' }, 'Un fichier avec toutes tes données, ', terme('chiffre', 'chiffré'), '. Il sert si tu perds ou changes ton téléphone.'), mdp.noeud, propose));
}
const copier = t => bouton('Copier le mot de passe', async () => { await navigator.clipboard.writeText(t); annonce('Mot de passe copié.'); }, { genre: 'discret', erreur: () => annonce('La copie est refusée par l\'iPhone : recopie-le à la main.') });

const compte = docs => {
  const n = d => Object.entries(docs).filter(([k]) => k.startsWith(d)), s = n('seances:').reduce((t, [, v]) => t + v.length, 0), j = n('repas:').reduce((t, [, v]) => t + Object.keys(v).length, 0), p = docs.pesees?.length || 0;
  return `${s} séance${s > 1 ? 's' : ''}, ${j} jour${j > 1 ? 's' : ''} de repas, ${p} pesée${p > 1 ? 's' : ''}`;
};

// Remplace tout, après une copie de l'état actuel. « premier » : appelé pendant le premier lancement.
async function remplace(contenu, premier) {
  if (!premier) await session.docs.copie('Avant une restauration');
  await session.docs.ecrisPlusieurs(transforme(contenu), { remplace: true });
  location.reload();
}

export function ecranRestaure({ retour, premier = false }) {
  let texte = null;
  const choisi = h('p', { class: 'aide' }, 'Aucun fichier choisi.'), alerte = h('p', { class: 'erreur', role: 'alert' });
  const fichier = h('input', { type: 'file', accept: '.json,application/json', class: 'cache-vue', 'aria-label': 'Fichier de sauvegarde', onchange: async () => {
    session.occupe = false; alerte.textContent = '';
    const f = fichier.files[0]; if (!f) return;
    if (f.size > TAILLE_MAX) { alerte.textContent = 'Ce fichier est trop gros pour être une sauvegarde de cette appli.'; return; }
    texte = await f.text(); choisi.textContent = f.name;
  } });
  const mdp = champ({ nom: 'Mot de passe de la sauvegarde', type: 'password', max: 128 });
  montre(page({ titre: 'Restaurer', retour, actions: [bouton('Vérifier le fichier', async () => {
    alerte.textContent = '';
    if (!texte) { alerte.textContent = 'Choisis d\'abord le fichier.'; return; }
    let r;
    try { r = await importe(texte, mdp.valeur); }
    catch (e) {
      if (e instanceof MauvaisMotDePasse) return mdp.dit('Mot de passe refusé, ou fichier modifié. Rien n\'a changé dans l\'appli.');
      if (e instanceof TropRecent) alerte.textContent = 'Cette sauvegarde vient d\'une version plus récente : mets d\'abord l\'appli à jour.';
      else if (e instanceof FichierIllisible) alerte.textContent = 'Ce fichier n\'est pas une sauvegarde de cette appli. Rien n\'a changé.';
      else throw e;
      return;
    }
    const ok = await feuille({ titre: 'Remplacer les données ?', texte: [`Sauvegarde du ${enClair(jourDe(new Date(r.date)))} : ${compte(r.docs)}.`, premier ? 'Elle sera mise en place dans cette appli.' : 'Elle remplacera tout ce qui est dans l\'appli. Une copie de l\'état actuel est gardée.'], boutons: [['Restaurer', true], ['Annuler', false]] });
    if (ok) await remplace(r.docs, premier);
  })] }, h('p', { class: 'chapeau' }, 'Le fichier est vérifié avant tout changement.'),
  fichier, bouton('Choisir le fichier', () => { session.occupe = true; fichier.click(); }, { genre: 'discret' }), choisi, alerte, mdp.noeud));
}

export async function ecranCopies({ retour }) {
  const copies = await session.docs.copies();
  montre(page({ titre: 'Copies automatiques', retour }, h('p', { class: 'chapeau' }, 'L\'appli en garde trois dans le téléphone, faites avant chaque gros changement.'),
    copies.length ? h('div', { class: 'liste' }, ...copies.map(c => h('button', { type: 'button', class: 'ligne', onclick: async () => {
      if (await feuille({ titre: 'Revenir à cette copie ?', texte: 'Elle remplacera les données actuelles. Une copie de l\'état actuel est gardée.', boutons: [['Revenir à cette copie', true], ['Annuler', false]] })) await remplace(c.docs, false);
    } }, h('span', { class: 'corps' }, new Date(c.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }), h('small', {}, `${c.raison}. ${compte(c.docs)}`))))) : h('p', {}, 'Aucune copie pour l\'instant.')));
}

// Rappel tous les 15 jours, avec « Plus tard » qui le repousse de 3 jours.
export function rappelSauvegarde(ouvre) {
  const e = session.docs.lis('etat'), jours = sauvegardeEnRetard(e);
  if (!jours || (e.plusTard && e.plusTard > jourDe())) return null;
  const d = new Date(); d.setDate(d.getDate() + 3);
  const carte = h('div', { class: 'carte' }, h('p', {}, e.sauvegardeLe ? `Dernière sauvegarde il y a ${jours} jours.` : 'Tes données n\'ont pas encore de sauvegarde hors de ce téléphone.'),
    h('div', { class: 'cote' }, bouton('Sauvegarder', ouvre, { genre: 'discret' }), bouton('Plus tard', async () => { await session.docs.change('etat', x => { x.plusTard = jourDe(d); }); carte.remove(); }, { genre: 'discret' })));
  return carte;
}
