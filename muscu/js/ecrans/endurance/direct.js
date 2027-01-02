// La sortie en cours : une étape à la fois, lisible d'un coup d'œil en courant. L'état vit dans vive.s, comme une séance de muscu.
import * as E from '../../calculs/endurance.js';
import * as T from '../../calculs/trace.js';
import { FORTES, ETAPES } from '../../donnees/endurance.js';
import { vive, garde, oublie, limitee } from '../../seance-vive.js';
import { debloque, joue, ecranAllume } from '../../sons.js';
import { h, icone, feuille, annonce } from '../dom.js';
import { chrono, rebours, nb, heure, minutes } from '../formats.js';
import { bande, temps, dit } from './commun.js';

const t = () => Date.now(), son = nom => joue(nom, vive.reglages.son !== false), parle = x => vive.reglages.voix && dit(x);
let horloge = null, vu = {}, dernier = '', etape = -1, trace = null, suivi = null, signal = '', gardeLe = 0, poche = null;

// Le GPS ne tourne que pendant la sortie, appli ouverte. Les positions restent en mémoire le temps du calcul.
function ecoute() {
  if (!vive.reglages.gps || suivi !== null || !('geolocation' in navigator)) return;
  trace = T.neuve(); signal = 'Recherche du GPS'; const depart = vive.s.m;
  trace.m = depart;
  suivi = navigator.geolocation.watchPosition(p => {
    const s = vive.s; if (!s || s.pauseDepuis || s.terminee) return; const c = p.coords, avant = trace.m; signal = c.accuracy > 35 ? 'Signal faible' : '';
    T.ajoute(trace, { lat: c.latitude, lon: c.longitude, precision: c.accuracy, quand: p.timestamp }, s.endurance.sport); if (trace.m === avant) return;
    s.m = Math.round(trace.m * 10) / 10; s.trou += trace.trou; trace.trou = 0; if (t() - gardeLe > 10000) { gardeLe = t(); garde().catch(console.error); }
  }, e => { signal = e.code === 1 ? 'GPS refusé' : 'Signal perdu'; if (e.code === 1) coupe(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}
const coupe = () => { if (suivi !== null) navigator.geolocation.clearWatch(suivi); suivi = null; };
const quitte = () => { clearInterval(horloge); horloge = null; coupe(); trace = null; ecranAllume(false); poche?.remove(); poche = null; };
async function avecCode(f) { if (!limitee()) return f(); quitte(); (await import('../../appli.js')).demandeCode(); }
const agit = f => { f(vive.s); garde().catch(e => { console.error(e); annonce('Ce geste n\'est pas encore enregistré. Vérifie la place libre dans l\'iPhone.'); }); affiche(); };

export async function ecran({ premier = false } = {}) {
  const s = vive.s; if (!s) return (await import('../onglets.js')).ouvreOnglet('muscu');
  if (s.terminee) return avecCode(apres);
  ecranAllume(true); document.addEventListener('pointerdown', debloque, { once: true });
  clearInterval(horloge); horloge = setInterval(bat, 200); etape = premier ? -1 : E.position(s, t()).i; dernier = ''; ecoute(); affiche();
  const p = E.position(s, t()), h2 = E.ecoule(s, t()), loin = p.fini ? p.enPlus > 600000 : h2 > 6 * 3600000; if (!loin || s.pauseDepuis) return;
  const fin = p.fini ? t() - p.enPlus : null, r = await feuille({ titre: 'Sortie restée ouverte', texte: fin ? `Elle devait finir à ${heure(fin)}.` : `Elle a commencé il y a ${minutes(h2 / 60000)}.`, boutons: [fin ? [`Terminer à ${heure(fin)}`, 'fin'] : ['Terminer, je corrigerai le temps', 'la'], ['Encore en route', null]] });
  if (r) finit(r === 'fin' ? fin : t());
}

/* ---- L'écran ---- */
const gros = (nom, f, ic, genre = 'plein') => h('button', { type: 'button', class: 'bouton gros ' + genre, onclick: f }, icone(ic), nom);
function affiche() {
  const s = vive.s; if (!s) return; const n = t(), e = s.endurance, p = E.position(s, n), arret = !!s.pauseDepuis, [mot, aide] = p.fini ? ['C\'est fini', 'Continue si tu veux, ou termine'] : E.motEtape(e.sport, p.etape.g), suite = s.etapes[p.i + 1], libre = p.etape.s === null, fort = !p.fini && FORTES.includes(p.etape.g); vu = {};
  const b = bande(s.etapes, { curseur: true }), x = h('main', { class: 'page direct', 'data-fort': fort, 'data-arret': arret },
    h('header', { class: 's-tete' }, h('button', { type: 'button', class: 'rond', 'aria-label': 'Revenir à l\'accueil, la sortie continue', onclick: () => avecCode(async () => { quitte(); (await import('../onglets.js')).ouvreOnglet('muscu'); }) }, icone('retour')),
      h('div', { class: 's-temps' }, vu.total = h('b', { class: 'nb' }), vu.reste = h('small', {})), arret ? null : h('button', { type: 'button', class: 'rond', 'aria-label': 'Mode poche : éteindre l\'écran', onclick: modePoche }, icone('nuit'))),
    b && (vu.bande = b),
    h('div', { class: 'd-milieu' }, h('p', { class: 'd-compte' }, p.etape.fois && !p.fini ? `${p.etape.fois} sur ${p.etape.sur}` : '\u00a0'), h('h1', { class: 'd-mot', tabindex: '-1' }, arret ? 'En pause' : mot), vu.temps = h('p', { class: 'd-temps nb', role: 'timer' }), h('p', { class: 'd-aide' }, arret ? 'Le chrono est arrêté' : aide),
      !arret && !libre && !p.fini ? h('p', { class: 'd-suite' }, suite ? `Ensuite : ${E.motEtape(e.sport, suite.g)[0].toLowerCase()}, ${temps(suite.s)}` : 'Dernière étape') : null),
    vive.reglages.gps ? h('div', { class: 'd-chiffres' }, h('div', {}, vu.km = h('b', { class: 'nb' }), vu.signal = h('span', {})), h('div', {}, vu.vite = h('b', { class: 'nb' }), h('span', {}, e.sport === 'velo' ? 'km/h' : 'par km'))) : null,
    h('footer', { class: 's-bas' }, ...(arret ? [gros('Reprendre', () => { debloque(); trace && (trace.la = null); agit(z => E.reprend(z, t())); }, 'lecture'), gros('Terminer la sortie', () => veutFinir(), 'ok', 'contour')]
      : p.fini ? [gros('Terminer', () => veutFinir(), 'ok')] : [gros('Pause', () => { debloque(); agit(z => E.pause(z, t())); }, 'pause'), libre ? null : h('div', { class: 'cote' }, h('button', { type: 'button', class: 'bouton contour', onclick: () => agit(z => E.revient(z, t())) }, icone('retour'), 'Reculer'), h('button', { type: 'button', class: 'bouton contour', onclick: () => agit(z => E.passe(z, t())) }, 'Passer', icone('suite')))]),
      arret && vive.reglages.epaule ? h('button', { type: 'button', class: 's-epaule', onclick: epaule }, icone('epaule'), 'Mon épaule est sortie') : null));
  document.getElementById('appli').replaceChildren(x); if (poche) document.body.append(poche.noeud); bat();
}
// Cinq fois par seconde. Une étape qui change redessine l'écran, avec son bruit et sa voix.
function bat() {
  const s = vive.s; if (!s || !vu.total?.isConnected) return; const n = t(), p = E.position(s, n), d = E.duree(s.etapes), arret = !!s.pauseDepuis, e = s.endurance, cle = p.fini ? 'fini' : p.i;
  vu.total.textContent = chrono(E.ecoule(s, n)); const avance = (E.ecoule(s, n) + s.saut) / 1000; vu.reste.textContent = arret ? 'en pause' : d === null ? 'durée totale' : p.fini ? 'séance finie' : 'reste ' + minutes(Math.ceil((d - avance) / 60));
  vu.temps.textContent = p.etape.s === null ? chrono(p.passe) : p.fini ? '+ ' + chrono(p.enPlus) : rebours(p.reste); vu.temps.classList.toggle('long', vu.temps.textContent.length > 6); vu.bande?.avance(d ? Math.min(1, avance / d) : 0); if (poche) poche.temps.textContent = vu.temps.textContent;
  if (vu.km) { const v = trace && T.vitesseRecente(trace, n); vu.km.textContent = (s.m / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); vu.signal.textContent = signal || 'km'; vu.vite.textContent = !v || v < .5 ? '–' : e.sport === 'velo' ? nb(v * 3.6, 0) : chrono(1000 / v * 1000); }
  if (arret) return;
  // Retour après un écran verrouillé : on reprend l'étape en cours sans rejouer les sons manqués.
  if (cle !== etape) { const debut = p.fini ? p.enPlus : p.passe, tot = debut < 3000; etape = cle; if (tot) { const f = !p.fini && FORTES.includes(p.etape.g); son(p.fini ? 'fin' : f ? 'fort' : 'doux'); parle(p.fini ? 'Séance finie.' : `${ETAPES[e.sport][p.etape.g][0]}${p.etape.s ? ', ' + temps(p.etape.s).replace('min', 'minutes').replace('1 minutes', '1 minute').replace(/ s$/, ' secondes') : ''}.`); } return affiche(); }
  if (p.fini || p.etape.s === null) return;
  const c = Math.ceil(p.reste / 1000), k = cle + '-' + c; if (c >= 1 && c <= 3 && dernier !== k) { dernier = k; son('tic'); }
  if (e.dehors && !s.moitie && avance >= d / 2 && d >= 600) { s.moitie = true; garde().catch(console.error); if (avance < d / 2 + 5 && p.passe > 4000) { son('moitie'); parle('Moitié faite.'); } annonce('Moitié faite. Pour un aller-retour, c\'est ici que tu fais demi-tour.'); }
}

/* ---- Mode poche : écran noir, un appui d'une seconde le rallume ---- */
function modePoche() {
  let tient = null; const rallume = () => { clearTimeout(tient); poche?.noeud.remove(); poche = null; }, lache = () => { clearTimeout(tient); noeud.classList.remove('appui'); };
  const chiffre = h('b', { class: 'nb' }), noeud = h('button', { type: 'button', class: 'poche', 'aria-label': 'Écran éteint. Appuie une seconde pour le rallumer', onclick: e => { if (!e.detail) rallume(); } }, chiffre, h('span', {}, 'Appuie une seconde pour rallumer'));
  noeud.addEventListener('pointerdown', () => { noeud.classList.add('appui'); tient = setTimeout(rallume, 900); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) noeud.addEventListener(k, lache); noeud.addEventListener('contextmenu', e => e.preventDefault());
  poche = { noeud, temps: chiffre, remove: rallume }; document.body.append(noeud); noeud.focus(); bat();
}

/* ---- Fin ---- */
async function veutFinir() {
  const s = vive.s, n = t(), sec = E.ecoule(s, n) / 1000; if (sec >= 60) return finit(n);
  const r = await feuille({ titre: 'Moins d\'une minute', texte: 'Cette sortie ne sera pas enregistrée.', boutons: [['Continuer', null], ['La supprimer', true]] }); if (!r) return;
  quitte(); await oublie(); avecCode(async () => (await import('../onglets.js')).ouvreOnglet('muscu'));
}
export async function finit(quand = t()) { const s = vive.s; if (s.pauseDepuis) { s.pause += Math.max(0, quand - s.pauseDepuis); s.pauseDepuis = null; } s.terminee = quand; quitte(); await garde(); avecCode(apres); }
async function apres() {
  const s = vive.s, e = s.endurance, n = s.terminee; quitte();
  (await import('./apres.js')).ecran({ sport: e.sport, genre: e.genre, palier: e.palier, exo: e.exo, complet: E.complete(s, n), id: s.id, debut: s.debut, pause: s.pause, s: E.ecoule(s, n) / 1000, km: s.m >= 50 ? Math.round(s.m / 10) / 100 : null, trou: s.trou, niveau: s.niveau, but: s.but, creneau: s.creneau, direct: true });
}
async function epaule() {
  const M = await import('../epaule.js'), r = await M.sortieEpaule({ exo: vive.s.endurance.exo, seance: vive.s.id });
  if (r === 'non') { clearInterval(horloge); horloge = null; coupe(); M.ecranUrgence({ retour: () => ecran() }); }
}
