// Ma semaine : les jours choisis, remplis par l'appli. Un jour rempli à la main est verrouillé.
import { session } from '../../session.js';
import { identifiant } from '../../stockage/schema.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { ajouteJours, lundiDe, nomJour, noms, frequenceParDefaut } from '../../calculs/semaine.js';
import { jourSeance, dureeSeance, musclesTravailles } from '../../calculs/seances.js';
import { fichierCalendrier } from '../../calculs/ics.js';
import { h, icone, montre, page, feuille, champ, section, annonce, choisis, liste, ligne } from '../dom.js';
import { contexte } from '../contexte.js';
import { partageFichier } from '../sauvegardes.js';
import { prochaines, titreDe } from './conseil.js';
import { choisisRepartition } from '../reglages/entrainement.js';
import { REPARTITIONS } from '../../calculs/repartition.js';
import { lance } from './modeles.js';
import { dureeHabituelle } from '../../calculs/semaine.js';
import { conseilPour } from '../endurance/commun.js';
import { etapes, duree as dureeDe } from '../../calculs/endurance.js';
import { maj, minutes, heureTexte, heure, quand } from '../formats.js';

export function ecran({ retour, decalage = 0 }) {
  const ctx = contexte(), auj = ctx.aujourdhui, lundi = ajouteJours(lundiDe(auj), 7 * decalage), refait = (d = decalage) => { const y = scrollY; ecran({ retour, decalage: d }); scrollTo(0, y); };
  const prevus = session.docs.lis('creneaux').filter(c => c.jour >= auj), suite = prochaines(ctx), aucun = !prevus.some(c => !c.sport), jours = Array.from({ length: 7 }, (_, i) => ajouteJours(lundi, i));
  const change = async f => { await session.docs.change('creneaux', l => { const g = l.filter(c => c.jour >= auj); return f(g) || g; }); refait(); };
  const ajoute = jour => change(l => { l.push({ id: identifiant('c'), jour, heure: null, duree: null, muscles: null }); });

  const oubliee = async jour => (await import('./seance-oubliee.js')).ajouteOubliee({ jour, retour: () => refait() });

  async function ouvre(c) {
    const r = await feuille({ titre: `${quand(c.jour, auj)} : ${titreDe(c)}`, texte: [h('p', { class: 'doux' }, c.raison), h('div', { class: 'liste' }, ...[['lance', 'Voir la séance', 'lecture'], ['sport', c.sport ? 'Changer de sport' : 'Courir ou rouler ce jour-là', c.sport || 'course'], !c.sport && ['muscles', 'Choisir les muscles', 'muscu'], !c.sport && c.verrou && ['libre', 'Laisser l\'appli choisir', 'melange'], ['heure', c.heure ? 'Heure : ' + heureTexte(c.heure) : 'Ajouter une heure', 'chrono'], !c.sport && ['duree', 'Durée : ' + (c.duree ? minutes(c.duree) : 'habituelle'), 'chrono'], ['jour', 'Déplacer', 'calendrier'], ['ics', 'Ajouter au calendrier de l\'iPhone', 'partage'], ['retire', 'Supprimer ce jour', 'poubelle']].filter(Boolean).map(([v, t, ic]) => h('button', { type: 'button', class: 'ligne', onclick: e => e.target.closest('dialog').ferme(v) }, icone(ic), h('span', { class: 'corps' }, t))))], boutons: [['Fermer', null]] });
    const modifie = f => change(l => { f(l.find(x => x.id === c.id)); });
    if (r === 'lance' && c.sport) { const x = conseilPour(c.sport, ctx); return x ? (await import('../endurance/avant.js')).ecran({ sport: c.sport, r: x.r, retour: () => refait(), creneau: c.jour === auj ? c.id : null }) : (await import('../sport.js')).ecran({ partie: c.sport }); }
    if (r === 'sport') { const v = await choisis('Ce jour-là', [['muscu', 'Muscu', 'À la salle ou à la maison'], ['course', 'Course', 'À pied'], ['velo', 'Vélo', 'De route']], c.sport || 'muscu'); if (v) modifie(x => { if (v === 'muscu') delete x.sport; else { x.sport = v; x.muscles = null; x.duree = null; } }); return; }
    if (r === 'lance' && c.modele) return lance(c.modele, () => refait(), { direct: true, creneau: c.jour === auj ? c.id : null });
    if (r === 'lance') return (await import('./apercu.js')).ecran({ retour: () => refait(), muscles: c.muscles, minutes: c.duree ?? dureeHabituelle(ctx.seances), lieu: ctx.lieu, solidite: c.solidite, creneau: c.jour === auj ? c.id : null });
    if (r === 'retire') return change(l => l.filter(x => x.id !== c.id));
    if (r === 'libre') return modifie(x => { x.muscles = null; });
    if (r === 'muscles') { const m = await demandeMuscles(c.muscles); if (m) modifie(x => { x.muscles = m; }); return; }
    if (r === 'heure') { const t = await demandeHeure(c.heure); if (t !== undefined) modifie(x => { x.heure = t; }); return; }
    if (r === 'duree') { const { demandeMinutes } = await import('./accueil.js'), m = await demandeMinutes('Durée de la séance', c.duree ? String(c.duree) : ''); if (m) modifie(x => { x.duree = m; }); return; }
    if (r === 'jour') { const l = Array.from({ length: 14 }, (_, i) => ajouteJours(auj, i)), j = await choisis('Quel jour ?', l.map(x => [x, quand(x, auj)]), c.jour); if (j) modifie(x => { x.jour = j; }); return; }
    if (r === 'ics') { let t = c.heure; if (!t) { t = await demandeHeure(null); if (!t) return; await session.docs.change('creneaux', l => { l.find(x => x.id === c.id).heure = t; }); } await calendrier({ ...c, heure: t }, ctx); refait(); }
  }
  const ligneJour = j => {
    const faites = ctx.seances.filter(s => jourSeance(s) === j), dus = suite.filter(c => c.jour === j && (c.prevue || aucun)), passe = j < auj;
    return h('li', { class: 'jour' + (j === auj ? ' la' : '') + (passe ? ' passe' : '') }, h('div', { class: 'jour-nom' }, h('b', {}, maj(nomJour(j, true)).replace('.', '')), h('span', { class: 'nb' }, +j.slice(8))),
      h('div', { class: 'jour-corps' }, ...faites.map(s => h('button', { type: 'button', class: 'jour-seance faite', onclick: async () => (await import('../progres/seance-passee.js')).ecran(s.id, { retour: () => refait() }) }, icone('ok'), h('span', { class: 'corps' }, h('b', {}, s.nom || noms(musclesTravailles(s, ctx).length ? musclesTravailles(s, ctx) : s.muscles) || 'Séance'), h('small', {}, minutes(dureeSeance(s) / 60000) + ' · ' + heure(s.debut))))),
        ...dus.map(c => h('button', { type: 'button', class: 'jour-seance' + (c.verrou ? ' verrou' : '') + (c.prevue ? '' : ' idee'), onclick: () => c.prevue ? ouvre(c) : garde(c) }, h('span', { class: 'corps' }, h('b', {}, titreDe(c)), h('small', {}, [c.sport ? '' : c.prevue ? '' : 'Proposition', heureTexte(c.heure), c.duree ? minutes(c.duree) : '', c.solidite ? 'bloc solidité' : '', c.verrou && !c.sport ? 'choisi par toi' : ''].filter(Boolean).join(' · ') || c.raison)), icone(c.sport || (c.verrou ? 'cadenas' : 'suite'))))),
      h('button', { type: 'button', class: 'rond jour-plus', 'aria-label': passe ? `Ajouter une séance faite ${nomJour(j)}` : `Ajouter une séance ${nomJour(j)}`, onclick: () => passe ? oubliee(j) : ajoute(j) }, icone('plus')));
  };
  // Une proposition touchée devient un jour choisi.
  const garde = c => change(l => { l.push({ id: identifiant('c'), jour: c.jour, heure: null, duree: null, muscles: null }); });
  const rep = ctx.reglages.repartition, freq = ctx.reglages.frequence || frequenceParDefaut(ctx.seances, auj);
  montre(page({ titre: 'Ma semaine', retour },
    h('div', { class: 'entre' }, h('button', { type: 'button', class: 'rond', 'aria-label': 'Semaine précédente', disabled: decalage <= -8, onclick: () => refait(decalage - 1) }, icone('retour')), h('h2', { class: 'centre' }, decalage === 0 ? 'Cette semaine' : decalage === 1 ? 'La semaine prochaine' : 'Semaine du ' + +lundi.slice(8) + ' ' + new Date(lundi + 'T12:00').toLocaleDateString('fr-FR', { month: 'long' })), h('button', { type: 'button', class: 'rond', 'aria-label': 'Semaine suivante', disabled: decalage >= 1, onclick: () => refait(decalage + 1) }, icone('suite'))),
    h('p', { class: 'chapeau' }, aucun ? 'Touche + sur les jours où tu comptes t\'entraîner. Touche ensuite le jour pour le passer en course ou en vélo. ' + (rep === 'miennes' ? 'Tes séances y viennent à tour de rôle.' : rep === 'auto' ? 'L\'appli choisit les muscles.' : 'Les muscles suivent ta répartition.') : 'L\'appli remplit les jours libres autour de ceux que tu as choisis, et recalcule après chaque séance.'),
    aucun && decalage === 0 ? h('div', { class: 'champ' }, h('p', { class: 'etiquette', id: 'freq' }, 'Combien de séances cette semaine ?'), h('div', { class: 'bande', role: 'radiogroup', 'aria-labelledby': 'freq' }, ...[1, 2, 3, 4, 5, 6].map(n => h('button', { type: 'button', role: 'radio', class: 'puce', 'aria-checked': String(n === freq), onclick: async () => { await session.docs.change('reglages', r => { r.frequence = n; }); refait(); } }, String(n))))) : null,
    liste(ligne({ nom: 'Répartition des muscles', valeur: REPARTITIONS[rep].n, ouvre: () => choisisRepartition(() => refait()) })),
    h('ul', { class: 'semaine' }, ...jours.map(ligneJour)),
    prevus.length && decalage >= 0 ? h('button', { type: 'button', class: 'lien', onclick: async () => { if (await feuille({ titre: 'Vider les jours prévus ?', texte: 'Tes séances déjà faites restent.', boutons: [['Vider', true], ['Annuler', null]] })) change(() => []); } }, 'Vider mes jours prévus') : null,
    section('Rappel', h('p', { class: 'aide' }, 'L\'appli ne peut pas t\'envoyer de notification quand elle est fermée. Touche une séance prévue, puis « Ajouter au calendrier de l\'iPhone » : c\'est lui qui te préviendra, une heure avant.'))));
}
async function demandeMuscles(actuels) {
  const c = new Set(actuels), noeud = h('div', { class: 'muscles' }, ...Object.entries(MUSCLES).map(([m, n]) => h('button', { type: 'button', class: 'muscle', 'aria-pressed': String(c.has(m)), onclick: e => { c.has(m) ? c.delete(m) : c.add(m); e.currentTarget.setAttribute('aria-pressed', String(c.has(m))); } }, n)));
  return await feuille({ titre: 'Quels muscles ?', texte: [noeud], boutons: [['Valider', true], ['Annuler', null]] }) && c.size ? Object.keys(MUSCLES).filter(m => c.has(m)) : null;
}
async function demandeHeure(v) {
  const c = champ({ nom: 'Heure', type: 'time', valeur: v || '18:00', max: 5 }), r = await feuille({ titre: 'À quelle heure ?', texte: [c.noeud], boutons: [['Valider', true], ...(v ? [['Retirer l\'heure', 'retire']] : []), ['Annuler', null]] });
  return r === 'retire' ? null : r && /^\d\d:\d\d/.test(c.valeur) ? c.valeur.slice(0, 5) : undefined;
}
async function calendrier(c, ctx) {
  const t = fichierCalendrier({ id: c.id, jour: c.jour, heure: c.heure, minutes: c.sport ? Math.round((dureeDe(etapes(c.sport, conseilPour(c.sport, ctx)?.r || { genre: 'facile', minutes: 45 })) || 2700) / 60) : c.duree ?? dureeHabituelle(ctx.seances), titre: c.sport ? titreDe(c) : 'Muscu : ' + noms(c.muscles) });
  if (await partageFichier(t, 'seance.ics', 'text/calendar')) annonce('Ouvre le fichier « seance.ics », puis touche « Ajouter ».');
}
