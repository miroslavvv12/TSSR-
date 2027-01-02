import { session } from '../../session.js';
import { ageActuel, jourDe } from '../../calculs/dates.js';
import { h, montre, page, bouton, choix, annonce } from '../dom.js';
import { CHAMPS, controle, ACTIVITES, RYTHMES } from '../premier-lancement.js';
import { terme } from '../glossaire.js';

export function ecran({ retour }) {
  const p = session.docs.lis('profil'), age = CHAMPS.age(), taille = CHAMPS.taille();
  age.saisie.value = ageActuel(p); taille.saisie.value = p.taille;
  const sexe = choix({ nom: 'Sexe', valeur: p.sexe, options: [['homme', 'Homme'], ['femme', 'Femme']] }), epaule = choix({ nom: 'Épaule qui se déboîte ou qui glisse', valeur: p.epaule, options: [['aucune', 'Aucune'], ['droite', 'Droite'], ['gauche', 'Gauche'], ['deux', 'Les deux']] });
  const activite = choix({ nom: 'Tes journées, hors sport', valeur: p.activite, options: ACTIVITES }), rythme = choix({ nom: 'Ton objectif de poids', valeur: p.rythme, options: RYTHMES });
  for (const c of [activite, rythme]) c.noeud.querySelector('.options').classList.add('pleines');
  montre(page({ titre: 'Profil', retour, actions: [bouton('Enregistrer', async () => {
    const a = controle(age, 14, 100, { entier: true, unite: 'ans' }); if (a === null) return;
    const t = controle(taille, 100, 250, { entier: true, unite: 'cm' }); if (t === null) return;
    const change = a !== ageActuel(p);
    await session.docs.ecris('profil', { ...p, sexe: sexe.valeur, age: change ? a : p.age, ageLe: change ? jourDe() : p.ageLe, taille: t, epaule: epaule.valeur, activite: activite.valeur, rythme: rythme.valeur });
    // Changer de réponse sur l'épaule remet le tri des exercices qui va avec.
    if ((epaule.valeur === 'aucune') !== (p.epaule === 'aucune')) await session.docs.change('reglages', r => { r.epaules = epaule.valeur === 'aucune' ? 'libre' : 'choix'; });
    retour(); annonce('Profil enregistré.');
  })] }, sexe.noeud, age.noeud, taille.noeud, epaule.noeud, activite.noeud, rythme.noeud,
  h('p', { class: 'aide' }, 'Le ', terme('deficit'), ' ne dépasse jamais 500 calories par jour, et il est nul avant 18 ans. Pour prendre du poids, l\'appli ajoute 200 calories. Ton poids se note dans l\'onglet Progrès.')));
}
