// Avant de partir : ce qui va se passer, ce qui peut se régler, puis « Démarrer ».
import { identifiant } from '../../stockage/schema.js';
import { session } from '../../session.js';
import { GENRES, PALIERS, SPORTS, GUIDES, ETAPES } from '../../donnees/endurance.js';
import { etapes, duree, cree, plusLongue, auPlus, sortiesDe, zones, ravitaillement } from '../../calculs/endurance.js';
import { vive, garde } from '../../seance-vive.js';
import { debloque } from '../../sons.js';
import { exercice3D } from '../../trois/vue.js';
import { h, icone, montre, page, feuille, liste, bascule, section } from '../dom.js';
import { contexte } from '../contexte.js';
import { terme } from '../glossaire.js';
import { reglette } from '../muscu/reglette.js';
import { minutes, nb } from '../formats.js';
import { lis, titreDe, resume, phrases, bande, exoDe, note } from './commun.js';
import { poseGps, poseVoix } from './accueil.js';

// Le lieu choisi reste d'une séance à l'autre tant que l'appli est ouverte.
const dehors = { course: true, velo: true };

const EPAULE = 'Une épaule qui sort peut te faire lâcher le guidon : coudes souples, et évite les trous. Sur home trainer, tu ne risques pas de tomber sur la route.';

export function ecran({ sport, r: depart, retour, creneau = null }) {
  const ctx = contexte(), r = { ...depart }, G = GENRES[sport][r.genre], velo = sport === 'velo', refait = () => { const y = scrollY; ecran({ sport, r, retour, creneau }); scrollTo(0, y); }, R = lis(), dedans = !dehors[sport], exo = exoDe(sport, !dedans), epaule = velo && ctx.fragile && !dedans;
  const avis = h('div', { class: 'avis-duree' }), corps = h('div', { class: 'deroule' });
  const dessine = () => {
    const l = etapes(sport, r), d = duree(l), b = bande(l), max = plusLongue(sortiesDe(ctx.seances, sport), ctx.aujourdhui), haut = auPlus(max), trop = sport === 'course' && r.genre !== 'debut' && d && haut && d / 60 > haut + 1;
    corps.replaceChildren(h('p', { class: 'fort' }, resume(sport, r)), ...(b ? [b] : []), h('ul', { class: 'puces' }, ...phrases(sport, r).map(t => h('li', {}, t))));
    const ravito = velo || d >= 4500 ? ravitaillement(sport, d / 60) : null;
    avis.replaceChildren(...[trop ? h('p', { class: 'encadre' }, `Ta plus longue course du dernier mois a duré ${minutes(max.s / 60)}. Au-delà de ${minutes(haut)}, soit 10 % de plus, les blessures deviennent plus fréquentes. C'est toi qui décides.`) : null,
      ravito ? h('div', { class: 'carte' }, h('h3', {}, 'À emporter'), h('p', {}, `${nb(ravito.bas)} à ${nb(ravito.haut)} g de `, terme('glucides'), ravito.long ? ', dont le haut seulement si ton ventre y est habitué, et de quoi boire.' : ', et de quoi boire.'), h('ul', { class: 'temps-possibles' }, ...ravito.aliments.map(a => h('li', {}, h('span', {}, a.n.charAt(0).toUpperCase() + a.n.slice(1)), h('b', { class: 'nb' }, a.g + ' g'))))) : null].filter(Boolean));
  };
  const pose = (cle, v) => { r[cle] = v; dessine(); }, champs = r.genre === 'debut' ? [r.palier ? reglette('Palier', r.palier, { pas: 1, min: 1, max: PALIERS.length - 1, change: v => pose('palier', v) }) : null]
    : G.minutes ? [reglette('Durée', r.minutes, { pas: 5, min: 10, max: velo ? 480 : 240, unite: 'min', change: v => pose('minutes', v) })]
    : G.libre ? [] : [reglette('Fois', r.fois, { pas: 1, min: 1, max: 30, change: v => pose('fois', v) }), duree2(ETAPES[sport][G.fort[0]][0], r.fort, v => pose('fort', v)), duree2(ETAPES[sport][G.doux[0]][0].split(' ')[0], r.doux, v => pose('doux', v))];
  dessine(); const z = zones({ profil: session.docs.lis('profil'), fcmax: R.fcmax, aujourdhui: ctx.aujourdhui });
  montre(page({ titre: titreDe(sport, r), retour, actions: [h('button', { type: 'button', class: 'bouton principal', onclick: () => demarre({ sport, r, dehors: !dedans, creneau, retour }) }, icone('lecture'), 'Démarrer')] },
    exercice3D(exo),
    h('div', { class: 'segments', role: 'radiogroup', 'aria-label': 'Où' }, ...SPORTS[sport].lieux.map((t, i) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(!!i === dedans), onclick: () => { dehors[sport] = !i; refait(); } }, t))),
    h('div', { class: 'carte' }, corps, G.pourquoi ? h('p', { class: 'doux' }, G.pourquoi) : null, champs.some(Boolean) ? h('div', { class: 's-champs' }, ...champs) : null), avis,
    epaule && !sortiesDe(ctx.seances, 'velo').length ? h('p', { class: 'encadre' }, EPAULE + ' C\'est toi qui décides.') : null,
    section('Pendant la sortie', liste(...(dedans ? [] : [bascule({ nom: 'Distance au GPS', detail: 'Le trajet n\'est jamais enregistré', valeur: R.gps, change: poseGps })]), bascule({ nom: 'Voix', detail: 'Dit chaque étape, en plus du son', valeur: R.voix, change: poseVoix })),
      note('Garde l\'appli ouverte : verrouillé, l\'iPhone coupe les sons' + (dedans ? '' : ' et le GPS') + '. Le chrono, lui, reste juste. Le mode poche éteint l\'écran sans verrouiller. En silencieux, tu n\'entends rien.')),
    velo && !dedans ? repli('Avant de partir', [...GUIDES.velo[0][1], epaule && EPAULE].filter(Boolean)) : null,
    z && !G.libre ? repli('Repères avec une montre cardio', [`Facile : sous ${z.facile} battements par minute.`, `Soutenu : de ${z.soutenu[0]} à ${z.soutenu[1]}.`, `Vite, à la fin des efforts : ${z.vite} et plus.`, z.estime ? 'Calculé avec ton âge, à une dizaine de battements près. Pouvoir parler, ou non, reste le meilleur repère.' : 'Calculé avec ta fréquence maximale.']) : null));
}
const repli = (t, l) => h('details', { class: 'repli guide' }, h('summary', {}, h('h2', {}, t), icone('bas')), h('ul', { class: 'puces' }, ...l.map(x => h('li', {}, x))));
// Une durée courte se règle en secondes, une longue en minutes.
const duree2 = (nom, s, change) => s < 120 ? reglette(nom, s, { pas: 5, min: 10, max: 600, unite: 's', change: v => change(Math.round(v)) }) : reglette(nom, s / 60, { pas: .5, min: .5, max: 60, unite: 'min', change: v => change(Math.round(v * 60)) });

export async function demarre({ sport, r, dehors: plein, creneau = null, retour }) {
  debloque();
  if (vive.s) { const c = await feuille({ titre: 'Une séance est déjà en cours', boutons: [['La reprendre', true], ['Annuler', null]] }); if (c) (await import('../muscu/seance.js')).ecran(); return; }
  const ctx = contexte(), R = lis(), exo = exoDe(sport, plein);
  Object.assign(vive, { perso: {}, machines: {}, sorties: [], reglages: { son: ctx.reglages.son, theme: ctx.reglages.theme, epaule: ctx.fragile, gps: plein && R.gps, voix: R.voix } });
  vive.s = cree({ id: identifiant('s'), endurance: { sport, genre: r.genre, palier: r.palier ?? null, exo, dehors: plein }, etapes: etapes(sport, r), niveau: ctx.niveau, but: ctx.but, creneau, moitie: false }, Date.now());
  await garde(); (await import('./direct.js')).ecran({ premier: true });
}
