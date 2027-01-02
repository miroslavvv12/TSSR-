// Les parties Course et Vélo : la prochaine séance, toutes les autres, et ce qui a été fait.
import { GENRES, NIVEAUX, PALIERS, FOIS_PAR_PALIER } from '../../donnees/endurance.js';
import { sortiesDe, semaines, marques, predit, etatPalier, defauts, etapes, duree, nomDe } from '../../calculs/endurance.js';
import { enClair, jourDe, nombreSaisi } from '../../calculs/dates.js';
import { vive } from '../../seance-vive.js';
import { h, icone, montre, page, section, liste, ligne, bascule, choisis, feuille, champ, annonce } from '../dom.js';
import { pageOnglet } from '../onglets.js';
import { contexte } from '../contexte.js';
import { terme } from '../glossaire.js';
import { chiffre } from '../muscu/bilan.js';
import { colonnes } from '../progres/courbes.js';
import { minutes, nb, pluriel, quand, maj, chrono, ilYA } from '../formats.js';
import { choixPartie, ecran as ouvrePartie } from '../sport.js';
import { lis, change, conseilPour, titreDe, resume, bande, km, rythme, sousTitre, dit } from './commun.js';

export async function ecran(sport) {
  const ctx = contexte(), R = lis(), n = R[sport].niveau, sorties = sortiesDe(ctx.seances, sport), ici = () => ouvrePartie({ partie: sport }), c = conseilPour(sport, ctx), velo = sport === 'velo';
  const avant = (r, o) => async () => (await import('./avant.js')).ecran({ sport, r, retour: ici, ...o }), va = (m, f = 'ecran') => async () => (await import(m))[f]({ sport, retour: ici });
  const genres = Object.keys(GENRES[sport]).filter(g => g !== 'debut' || n === 0);
  montre(pageOnglet('muscu', velo ? 'Vélo' : 'Course', choixPartie(sport),
    vive.s && h('button', { type: 'button', class: 'bouton principal reprise', onclick: async () => (await import('../muscu/seance.js')).ecran() }, icone('lecture'), 'Reprendre la séance en cours'),
    n === null ? carteNiveau(sport, ici) : carteConseil(sport, c, ctx, ici, avant),
    sorties.length ? blocSemaine(sport, sorties, ctx) : null,
    section('Toutes les séances', liste(...genres.map(g => { const r = g === 'debut' ? { genre: g, palier: R.course.palier } : defauts(sport, g, n ?? 0); return h('button', { type: 'button', class: 'ligne', onclick: g === 'debut' ? () => ecranProgramme({ retour: ici }) : avant(r) }, h('span', { class: 'corps' }, GENRES[sport][g].n, h('small', {}, g === 'debut' ? `Palier ${R.course.palier} sur ${PALIERS.length - 1}` : [GENRES[sport][g].d, GENRES[sport][g].libre ? '' : resume(sport, r)].filter(Boolean).join('. '))), GENRES[sport][g].dur ? h('span', { class: 'marque' }, 'Dure') : null, icone('suite')); })),
      h('p', { class: 'aide' }, 'La plupart de tes sorties devraient être ', terme('facilite', 'faciles'), '. Une seule dure par semaine suffit.')),
    blocSorties(sport, sorties, ctx, ici), blocMarques(sport, sorties, ctx),
    velo ? blocVelo(sorties, ctx, ici) : null,
    section('À savoir', liste(ligne({ nom: velo ? 'Guide du vélo de route' : 'Guide pour courir', detail: velo ? 'Départ, loi, position, boire et manger, crevaison' : 'Allure, blessures, matériel, avec la muscu', ouvre: va('./guide.js') }))),
    section('Réglages', liste(ligne({ nom: 'Où j\'en suis', valeur: n === null ? 'À choisir' : ['Débutant', 'À l\'aise', 'Régulier'][n], ouvre: () => choisisNiveau(sport, ici) }), ...lignesOptions(ici)))));
}

/* ---- Où en es-tu ? ---- */
const carteNiveau = (sport, ici) => h('section', { class: 'carte' }, h('h2', {}, 'Où en es-tu ?'), h('p', { class: 'doux' }, 'L\'appli s\'en sert pour te proposer la bonne séance. Tu peux changer quand tu veux.'),
  h('div', { class: 'pile' }, ...NIVEAUX[sport].map(([t, d], i) => h('button', { type: 'button', class: 'option grande', onclick: async () => { await poseNiveau(sport, i); ici(); } }, t, h('small', {}, d)))));
async function poseNiveau(sport, i) {
  let palier = null;
  if (sport === 'course' && i === 0) { const r = await feuille({ titre: 'Marcher 30 minutes d\'un bon pas, c\'est facile pour toi ?', texte: 'Courir secoue plus les jambes que marcher. On commence quand la marche est facile.', boutons: [['Oui, facile', 1], ['Pas encore', 0], ['Annuler', null]] }); if (r === null) return; palier = r; }
  await change(e => { e[sport].niveau = i; if (palier !== null) { e.course.palier = palier; e.course.palierLe = jourDe(); } });
}
async function choisisNiveau(sport, ici) { const v = await choisis('Où en es-tu ?', NIVEAUX[sport].map(([t, d], i) => [i, t, d]), lis()[sport].niveau); if (v === null) return; await poseNiveau(sport, v); ici(); }

/* ---- La prochaine séance ---- */
function carteConseil(sport, c, ctx, ici, avant) {
  const r = c.r, p = c.palier, suite = p?.pret && p.palier < PALIERS.length - 1, fini = p?.pret && !suite, titre = c.repos ? 'Pour la prochaine fois' : 'Conseillé maintenant';
  return h('section', { class: 'conseil', 'aria-label': titre }, h('p', { class: 'conseil-haut' }, titre), h('h2', {}, titreDe(sport, r)), h('p', { class: 'conseil-infos' }, resume(sport, r)), bande(etapes(sport, r)),
    p ? h('p', { class: 'palier-ligne' }, h('span', {}, p.palier ? `Palier ${p.palier} sur ${PALIERS.length - 1}` : 'Avant de courir'), h('span', { class: 'palier-points', role: 'img', 'aria-label': `${Math.min(p.faites, p.sur)} sorties faites sur ${p.sur}` }, ...Array.from({ length: p.sur }, (_, i) => h('i', { class: i < p.faites ? 'fait' : '' })))) : null,
    h('p', { class: 'conseil-raison' }, c.raison), h('button', { type: 'button', class: 'bouton principal', onclick: avant(r) }, 'Voir la séance', icone('suite')),
    h('div', { class: 'cote' }, suite || fini ? h('button', { type: 'button', class: 'bouton sur-fonce', onclick: async () => { await palierSuivant(p.palier); ici(); } }, suite ? `Passer au palier ${p.palier + 1}` : 'Finir le programme') : null,
      h('button', { type: 'button', class: 'bouton sur-fonce', onclick: async () => (await import('./apres.js')).ajoute({ sport, r, retour: ici }) }, 'C\'est déjà fait')));
}
// Après le dernier palier, l'appli propose les séances de ceux qui courent 30 minutes.
export async function palierSuivant(n) {
  const fin = n >= PALIERS.length - 1; await change(e => { if (fin) e.course.niveau = 1; else { e.course.palier = n + 1; e.course.palierLe = jourDe(); } });
  annonce(fin ? 'Programme terminé. L\'appli propose maintenant des courses faciles, une plus longue, et un peu de vitesse.' : `Palier ${n + 1}.`);
}
export function ecranProgramme({ retour }) {
  const R = lis().course, ctx = contexte(), faites = sortiesDe(ctx.seances, 'course'), ici = () => ecranProgramme({ retour });
  montre(page({ titre: 'Course et marche', retour }, h('p', { class: 'chapeau' }, `De la marche à 30 minutes de course. Trois sorties par semaine si tu peux, avec un jour sans course entre deux. Après ${FOIS_PAR_PALIER} sorties à un palier, l'appli te propose le suivant.`),
    h('ol', { class: 'paliers' }, ...Array.from({ length: PALIERS.length }, (_, i) => { const P = PALIERS[i], e = etatPalier({ palier: i }, faites), la = i === R.palier, d = duree(etapes('course', { genre: 'debut', palier: i })) / 60;
      return h('li', {}, h('button', { type: 'button', class: 'palier' + (la ? ' la' : ''), 'aria-current': la ? 'step' : null, onclick: async () => {
        const v = await feuille({ titre: i ? 'Palier ' + i : 'Marche rapide', texte: [h('p', {}, i ? detail(P) : '30 minutes de marche, d\'un bon pas.'), e.faites ? h('p', { class: 'doux' }, pluriel(e.faites, 'sortie faite', 'sorties faites') + '.') : null].filter(Boolean), boutons: [['Voir la séance', 'voir'], ...(la ? [] : [['En faire mon palier', 'pose']]), ['Fermer', null]] });
        if (v === 'voir') return (await import('./avant.js')).ecran({ sport: 'course', r: { genre: 'debut', palier: i }, retour: ici }); if (v === 'pose') { await change(x => { x.course.niveau = 0; x.course.palier = i; x.course.palierLe = jourDe(); }); ici(); } } },
      h('b', { class: 'nb' }, String(i)), h('span', { class: 'corps' }, i ? detail(P) : 'Marche rapide', h('small', {}, minutes(d) + (e.faites ? ` · ${pluriel(e.faites, 'sortie')}` : ''))), e.faites >= FOIS_PAR_PALIER ? icone('ok') : icone('suite'))); })),
    h('p', { class: 'aide' }, 'Aucune étude ne dit quel programme est le meilleur : ce découpage est un choix de l\'appli. Ralentis ou refais un palier aussi souvent que tu veux.')));
}
const detail = ([n, c, m]) => { const t = x => x < 1 ? x * 60 + ' s' : x % 1 ? `${Math.floor(x)} min 30` : x + ' min'; return n > 1 ? `${n} fois : cours ${t(c)}, marche ${t(m)}` : `Cours ${t(c)} sans t'arrêter`; };

/* ---- Ce qui a été fait ---- */
function blocSemaine(sport, sorties, ctx) {
  const l = semaines(sorties, ctx.aujourdhui), c = l.at(-1), enKm = l.some(x => x.km);
  return section('Cette semaine', h('div', { class: 'chiffres' }, chiffre(String(c.n), c.n > 1 ? 'sorties' : 'sortie'), chiffre(c.s ? minutes(c.s / 60) : '0 min', 'de ' + (sport === 'velo' ? 'vélo' : 'course')), enKm ? chiffre(km(c.km), 'parcourus') : null, sport === 'velo' && c.deniv ? chiffre(nb(c.deniv, 0) + ' m', terme('denivele')) : null),
    sorties.length > 1 ? h('div', { class: 'carte' }, h('p', { class: 'doux petit' }, enKm ? 'Kilomètres par semaine' : 'Temps par semaine'), colonnes({ nom: enKm ? 'Kilomètres par semaine' : 'Minutes par semaine', donnees: l.map((x, i) => ({ nom: i === 7 ? 'Cette semaine' : 'Semaine du ' + enClair(x.lundi), court: +x.lundi.slice(8) + '/' + +x.lundi.slice(5, 7), y: enKm ? x.km : Math.round(x.s / 60) })), format: y => enKm ? km(y) : minutes(y) })) : null);
}
const jourBref = (j, auj) => { const t = quand(j, auj); return /^(Aujourd|Hier)/.test(t) ? t : maj(new Date(j + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })); };
const nomSortie = (x, sport) => x.genre === 'debut' && x.palier ? 'Palier ' + x.palier : (x.nom || nomDe(sport, 'facile')).replace(/^Vélo : (.)/, (_, c) => c.toUpperCase());
const ligneSortie = (x, sport, ctx, retour) => h('button', { type: 'button', class: 'ligne', onclick: async () => (await import('../progres/seance-passee.js')).ecran(x.id, { retour }) }, h('span', { class: 'corps' }, x.genre ? nomSortie(x, sport) : maj(sport === 'velo' ? 'vélo de route' : 'course'), h('small', {}, jourBref(x.jour, ctx.aujourdhui) + ' · ' + sousTitre(x))), x.km ? h('span', { class: 'valeur nb' }, rythme(x, sport)) : null, icone('suite'));
function blocSorties(sport, sorties, ctx, ici) {
  const l = [...sorties].reverse(), ajoute = async () => (await import('./apres.js')).ajoute({ sport, retour: ici });
  return section('Mes sorties', l.length ? liste(...l.slice(0, 4).map(x => ligneSortie(x, sport, ctx, ici))) : h('p', { class: 'aide' }, 'Aucune sortie pour l\'instant.'), h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton discret', onclick: ajoute }, icone('plus'), 'Ajouter'), l.length > 4 ? h('button', { type: 'button', class: 'bouton discret', onclick: () => ecranSorties(sport, ici) }, `Voir les ${l.length}`) : null));
}
function ecranSorties(sport, retour) {
  const ctx = contexte(), l = sortiesDe(ctx.seances, sport).reverse(), moi = () => ecranSorties(sport, retour), mois = new Map(); for (const x of l) { const m = x.jour.slice(0, 7); mois.set(m, [...(mois.get(m) || []), x]); }
  montre(page({ titre: 'Toutes mes sorties', retour }, ...[...mois].map(([m, t]) => section(maj(new Date(m + '-15T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })), h('p', { class: 'doux petit' }, [pluriel(t.length, 'sortie'), minutes(t.reduce((a, x) => a + x.s, 0) / 60), t.some(x => x.km) ? km(Math.round(t.reduce((a, x) => a + (x.km || 0), 0) * 10) / 10) : ''].filter(Boolean).join(' · ')), liste(...t.map(x => ligneSortie(x, sport, ctx, moi)))))));
}
function blocMarques(sport, sorties, ctx) {
  const m = marques(sorties, sport), l = [['Plus longue', m.temps, m.temps && minutes(m.temps.s / 60)], ['Plus loin', m.km, m.km && km(m.km.km)], sport === 'velo' ? ['Plus de dénivelé', m.deniv, m.deniv && nb(m.deniv.deniv, 0) + ' m'] : null, [sport === 'velo' ? 'Plus vite, sur 20 km ou plus' : 'Meilleure allure, sur 3 km ou plus', m.vite, m.vite && rythme(m.vite, sport)]].filter(x => x?.[1]), p = sport === 'course' ? predit(sorties, ctx.aujourdhui) : [];
  if (sorties.length < 2) return null;
  return section('Tes marques', liste(...l.map(([n, x, v]) => ligne({ nom: n, detail: maj(ilYA(x.jour, ctx.aujourdhui)), valeur: v }))), p.length ? h('div', { class: 'carte' }, h('h3', {}, 'Ce que tu pourrais courir'), h('ul', { class: 'temps-possibles' }, ...p.map(x => h('li', {}, h('span', {}, x.km === 21.1 ? 'Semi-marathon' : x.km + ' km'), h('b', { class: 'nb' }, chrono(x.s * 1000))))), h('p', { class: 'aide' }, 'Estimation d\'après ta meilleure course des trois derniers mois, si tu t\'entraînes pour cette distance.')) : null);
}

/* ---- Le vélo lui-même ---- */
function blocVelo(sorties, ctx, ici) {
  const le = lis().velo.chaineLe, depuis = le && sorties.filter(x => x.jour >= le), d = le && Math.round(depuis.reduce((t, x) => t + (x.km || 0), 0));
  return section('Mon vélo', liste(ligne({ nom: 'Chaîne nettoyée et graissée', detail: le ? [maj(ilYA(le, ctx.aujourdhui)), d ? `${nb(d)} km depuis` : pluriel(depuis.length, 'sortie') + ' depuis'].join(', ') : 'Jamais noté', ouvre: async () => {
    const r = await feuille({ titre: 'La chaîne', texte: ['Quand elle est noire, sèche ou qu\'elle grince : dégraisse-la, sèche-la, mets une goutte d\'huile pour chaîne sur chaque maillon, puis essuie le surplus.'], boutons: [['Je viens de le faire', 'fait'], ...(le ? [['Effacer la date', 'rien']] : []), ['Fermer', null]] }); if (!r) return; await change(e => { e.velo.chaineLe = r === 'fait' ? ctx.aujourdhui : null; }); ici();
  } })));
}

/* ---- Réglages communs aux deux ---- */
export const poseGps = async v => { if (v && !await demandeGps()) return false; await change(e => { e.gps = v; }); };
async function demandeGps() {
  if (!('geolocation' in navigator)) { await feuille({ titre: 'Pas de GPS ici', texte: 'Cet appareil ne donne pas sa position. Tu pourras taper la distance à la fin.' }); return false; }
  if (!await feuille({ titre: 'Mesurer la distance au GPS ?', texte: ['L\'iPhone va te demander l\'accès à ta position. L\'appli s\'en sert seulement pendant une sortie, pour additionner les mètres.', 'Le trajet n\'est ni enregistré ni envoyé : seule la distance est gardée, chiffrée comme le reste.', 'L\'écran doit rester allumé : verrouillé, l\'iPhone coupe le GPS des applis comme celle-ci. La batterie descend plus vite.'], boutons: [['Activer', true], ['Annuler', null]] })) return false;
  return new Promise(ok => navigator.geolocation.getCurrentPosition(() => ok(true), e => { if (e.code !== 1) return ok(true); ok(false); feuille({ titre: 'L\'iPhone a refusé', texte: 'Dans les réglages de l\'iPhone, ouvre Confidentialité, puis Service de localisation, et autorise Safari. Tu peux aussi taper la distance à la fin, sans GPS.' }); }, { enableHighAccuracy: false, maximumAge: 600000, timeout: 8000 }));
}
export const poseVoix = async v => { if (v && !dit('La voix marche.')) { annonce('Cet appareil n\'a pas de voix.'); return false; } await change(e => { e.voix = v; }); if (v) annonce('Tu dois entendre « La voix marche ». Sinon, monte le son ou enlève le mode silencieux.'); };
const lignesOptions = ici => { const R = lis(); return [bascule({ nom: 'Distance au GPS', detail: 'Le trajet n\'est jamais enregistré', valeur: R.gps, change: poseGps }), bascule({ nom: 'Voix', detail: 'Dit chaque étape, en plus du son', valeur: R.voix, change: poseVoix }), ligne({ nom: 'Fréquence cardiaque maximale', detail: 'Si tu l\'as mesurée', valeur: R.fcmax ? String(R.fcmax) : 'D\'après l\'âge', ouvre: async () => {
  const c = champ({ nom: 'Battements par minute', mode: 'numeric', valeur: R.fcmax ? String(R.fcmax) : '', max: 3, aide: 'Laisse vide pour que l\'appli la calcule avec ton âge, à une dizaine de battements près.' });
  for (;;) { if (!await feuille({ titre: 'Fréquence cardiaque maximale', texte: [c.noeud], boutons: [['Enregistrer', true], ['Annuler', null]] })) return; const v = c.valeur.trim() ? nombreSaisi(c.valeur) : null; if (v !== null && (!Number.isInteger(v) || v < 120 || v > 230)) { c.dit('Entre 120 et 230.'); continue; } await change(e => { e.fcmax = v; }); return ici(); }
} })]; };
