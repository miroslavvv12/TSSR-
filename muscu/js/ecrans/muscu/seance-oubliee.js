// Ajouter une séance faite sans l'appli : le jour, l'heure, la durée et les muscles, puis l'aperçu habituel pour corriger.
import { MUSCLES } from '../../donnees/donnees.js';
import { ajouteJours, dureeHabituelle } from '../../calculs/semaine.js';
import { jourDe } from '../../calculs/dates.js';
import { h, feuille, champ } from '../dom.js';
import { contexte } from '../contexte.js';
import { reglette } from './reglette.js';

export async function ajouteOubliee({ jour = null, retour }) {
  const ctx = contexte(), auj = jourDe(), muscles = new Set(), j = champ({ nom: 'Jour', type: 'date', valeur: jour || ajouteJours(auj, -1), max: 10 }), hr = champ({ nom: 'Début', type: 'time', valeur: '18:00', max: 5 }); let duree = dureeHabituelle(ctx.seances) || 45, dit = '';
  j.saisie.max = auj;
  for (;;) {
    const r = await feuille({ titre: 'Une séance faite sans l\'appli', texte: [h('div', { class: 'cote' }, j.noeud, hr.noeud), h('div', { class: 's-champs' }, reglette('Durée', duree, { pas: 5, min: 5, max: 300, unite: 'min', change: v => { duree = v; } })), h('p', { class: 'etiquette' }, 'Muscles travaillés'), h('div', { class: 'groupe' }, ...Object.entries(MUSCLES).map(([m, n]) => h('button', { type: 'button', class: 'puce', 'aria-pressed': String(muscles.has(m)), onclick: e => { muscles.has(m) ? muscles.delete(m) : muscles.add(m); e.currentTarget.setAttribute('aria-pressed', String(muscles.has(m))); } }, n))), dit && h('p', { class: 'erreur', role: 'alert' }, dit)].filter(Boolean),
      boutons: [['Choisir les exercices', true], ['C\'était une course à pied', 'course'], ['C\'était du vélo', 'velo'], ['Annuler', null]] });
    if (!r) return; if (r !== true) return (await import('../endurance/apres.js')).ajoute({ sport: r, retour, jour: j.valeur }); dit = '';
    if (!/^20\d\d-\d\d-\d\d$/.test(j.valeur) || j.valeur > auj) { j.dit('Choisis un jour passé, ou aujourd\'hui.'); continue; } if (!/^\d\d:\d\d/.test(hr.valeur)) { hr.dit('Choisis une heure.'); continue; }
    const debut = new Date(`${j.valeur}T${hr.valeur.slice(0, 5)}`).getTime();
    if (debut + duree * 60000 > Date.now()) { dit = 'Cette séance ne serait pas encore finie. Vérifie le jour, l\'heure et la durée.'; continue; }
    if (!muscles.size) { dit = 'Choisis au moins un muscle.'; continue; }
    return (await import('./apercu.js')).ecran({ retour, muscles: Object.keys(MUSCLES).filter(m => muscles.has(m)), minutes: duree, lieu: ctx.lieu, passee: { debut } });
  }
}
