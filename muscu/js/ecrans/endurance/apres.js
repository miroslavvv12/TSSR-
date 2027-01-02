// Après la sortie : distance, ressenti, puis ce qu'il faut en retenir. Le même formulaire sert pour une sortie faite sans l'appli, et pour corriger.
import { session, sansVerrouImmediat } from '../../session.js';
import { identifiant } from '../../stockage/schema.js';
import { GENRES, SPORTS, PALIERS } from '../../donnees/endurance.js';
import { seanceDe, sortiesDe, marques, etatPalier, energieDe, conseil, nomDe } from '../../calculs/endurance.js';
import { lisGpx, PasLisible } from '../../calculs/trace.js';
import { jourDe, nombreSaisi } from '../../calculs/dates.js';
import { jourSeance } from '../../calculs/seances.js';
import { jourCourt, ajouteJours } from '../../calculs/semaine.js';
import { oublie, verseSorties } from '../../seance-vive.js';
import { h, icone, montre, page, bouton, feuille, champ, annonce, choisis, liste, ligne, section } from '../dom.js';
import { contexte, rangeSeance, retireSeance, toutesSeances, dernierPoids, nomExo } from '../contexte.js';
import { terme } from '../glossaire.js';
import { corps3D } from '../../trois/vue.js';
import { musclesDeSeance, chiffre } from '../muscu/bilan.js';
import { reglette } from '../muscu/reglette.js';
import { blocNote } from '../progres/seance-passee.js';
import { ecran as ouvrePartie } from '../sport.js';
import { minutes, nb, chrono, heure, maj, pluriel } from '../formats.js';
import { km, rythme, lis, exoDe, pleinAir, titreDe, resume } from './commun.js';
import { palierSuivant } from './accueil.js';

const AVIS = [['facile', 'Facile', 'Je pouvais parler'], ['bien', 'Bien', 'Essoufflé, ça allait'], ['dur', 'Dur', 'J\'ai dû ralentir']];
const VITE = { course: 25, velo: 70 };

// o : { sport, genre, palier, exo, complet, id, debut, pause, s, km, deniv, fc, avis, note, direct, retour }. direct : la sortie vient d'être faite avec l'appli. ancienne : une sortie déjà enregistrée.
export function ecran(o) {
  const velo = o.sport === 'velo', saisie = !o.direct, v = { s: Math.round(o.s), genre: o.genre, palier: o.palier ?? null, exo: o.exo, touche: false };
  const d = champ({ nom: 'Distance', mode: 'decimal', unite: 'km', valeur: o.km ? nb(o.km) : '', max: 7, aide: o.direct && o.km ? 'Mesurée au GPS' + (o.trou > 20000 ? `. Le signal a manqué ${minutes(Math.ceil(o.trou / 60000))} : compté en ligne droite.` : ', à quelques pour cent près.') : 'Facultatif. Elle donne ' + (velo ? 'ta vitesse.' : 'ton allure.') });
  const m = champ({ nom: 'Dénivelé', mode: 'numeric', unite: 'm', valeur: o.deniv ? String(o.deniv) : '', max: 5 }), f = champ({ nom: 'Cœur en moyenne', mode: 'numeric', valeur: o.fc ? String(o.fc) : '', max: 3, aide: 'Battements par minute, si tu as une montre.' }), n = champ({ nom: 'Note', valeur: o.note || '', max: 500, lignes: 3 });
  const avis = ressenti(o.avis ?? null), lu = new Date(o.debut), j = champ({ nom: 'Jour', type: 'date', valeur: jourDe(lu), max: 10 }), hr = champ({ nom: 'Départ', type: 'time', valeur: `${String(lu.getHours()).padStart(2, '0')}:${String(lu.getMinutes()).padStart(2, '0')}`, max: 5 }); j.saisie.max = jourDe();
  const genre = h('div', { class: 'liste' }), dessine = () => genre.replaceChildren(ligne({ nom: 'Séance', valeur: nomCourt(o.sport, v), ouvre: async () => { const r = await choisis('Quelle séance ?', Object.entries(GENRES[o.sport]).map(([g, x]) => [g, x.n]), v.genre); if (!r) return; v.genre = r; v.palier = r === 'debut' ? v.palier ?? lis().course.palier : null; dessine(); } }),
    v.genre === 'debut' ? ligne({ nom: 'Palier', valeur: String(v.palier), ouvre: async () => { const p = await choisis('Quel palier ?', PALIERS.map((_, i) => [i, i ? 'Palier ' + i : 'Marche rapide']), v.palier); if (p !== null) { v.palier = p; dessine(); } } }) : '', ligne({ nom: 'Où', valeur: SPORTS[o.sport].lieux[pleinAir(v.exo) ? 0 : 1], ouvre: () => { v.exo = exoDe(o.sport, !pleinAir(v.exo)); dessine(); } })); dessine();
  async function enregistre() {
    const x = nombreSaisi(d.valeur), a = m.valeur.trim() ? nombreSaisi(m.valeur) : null, b = f.valeur.trim() ? nombreSaisi(f.valeur) : null; let debut = o.debut;
    if (d.valeur.trim() && (x === null || x < 0 || x > 1000)) return d.dit('Entre une distance en kilomètres, par exemple 5,2.');
    if (x && x / v.s * 3600 > VITE[o.sport]) return d.dit(`Cela ferait ${nb(x / v.s * 3600, 0)} km/h. Vérifie la distance et le temps.`);
    if (m.valeur.trim() && (!Number.isInteger(a) || a > 15000)) { plus.open = true; return m.dit('Entre un nombre de mètres.'); } if (f.valeur.trim() && (!Number.isInteger(b) || b < 30 || b > 240)) { plus.open = true; return f.dit('Entre 30 et 240.'); }
    if (saisie) { if (!/^20\d\d-\d\d-\d\d$/.test(j.valeur) || j.valeur > jourDe()) return j.dit('Choisis un jour passé, ou aujourd\'hui.'); if (!/^\d\d:\d\d/.test(hr.valeur)) return hr.dit('Choisis une heure.'); if (j.valeur !== jourDe(lu) || hr.valeur.slice(0, 5) !== `${String(lu.getHours()).padStart(2, '0')}:${String(lu.getMinutes()).padStart(2, '0')}`) debut = new Date(`${j.valeur}T${hr.valeur.slice(0, 5)}`).getTime(); if (debut + v.s * 1000 > Date.now() + 60000) return j.dit('Cette sortie ne serait pas encore finie. Vérifie le jour, l\'heure et la durée.'); }
    const s = seanceDe({ id: o.id || identifiant('s'), sport: o.sport, genre: v.genre, palier: v.genre === 'debut' ? v.palier : null, exo: v.exo, complet: o.complet ?? true, debut, pause: o.pause || 0, niveau: o.niveau ?? contexte().niveau, but: o.but ?? contexte().but }, { s: v.s, km: x || null, deniv: a || null, fc: b || null, avis: avis.valeur, note: n.valeur.trim() || null });
    const avant = toutesSeances().filter(y => y.id !== s.id); if (o.direct) await verseSorties(); await rangeSeance(s);
    // Le jour prévu pour ce sport est fait.
    if (!o.ancienne) await session.docs.change('creneaux', l => { const i = l.findIndex(c => c.id === o.creneau), k = i >= 0 ? i : l.findIndex(c => c.sport === o.sport && c.jour === jourSeance(s)); return l.filter((c, q) => q !== k && c.jour >= jourDe()); });
    if (o.direct) await oublie(); if (o.ancienne) { o.retour(); return annonce('Sortie corrigée.'); } bilan(s, avant);
  }
  const plus = h('details', { class: 'repli' }, h('summary', {}, h('h2', {}, velo ? 'Cœur, note' : 'Dénivelé, cœur, note'), icone('bas')), h('div', { class: 'repli-corps' }, velo ? null : m.noeud, f.noeud, n.noeud)); if (o.fc || o.note || !velo && o.deniv) plus.open = true;
  const jette = async () => { if (!await feuille({ titre: 'Supprimer cette sortie ?', texte: 'Elle ne sera pas enregistrée.', danger: true, boutons: [['Supprimer', true], ['Annuler', null]] })) return; await oublie(); ouvrePartie({ partie: o.sport }); };
  montre(page({ titre: o.ancienne ? 'Corriger la sortie' : o.direct ? 'Sortie terminée' : velo ? 'Ajouter une sortie' : 'Ajouter une course', retour: o.direct ? null : o.retour, actions: [bouton('Enregistrer', enregistre)] },
    o.direct ? h('div', { class: 'chiffres' }, chiffre(chrono(v.s * 1000), 'temps'), chiffre(heure(o.debut), 'départ')) : null,
    saisie ? h('div', { class: 'cote' }, j.noeud, hr.noeud) : null, saisie || o.s > 6 * 3600 ? h('div', { class: 's-champs' }, reglette('Temps', Math.round(v.s / 60), { pas: 1, min: 1, max: 900, unite: 'min', change: y => { v.s = y * 60; } })) : null,
    d.noeud, velo ? m.noeud : null, avis.noeud, saisie ? genre : null, plus, o.direct ? h('button', { type: 'button', class: 'lien rouge', onclick: jette }, 'Ne pas l\'enregistrer') : null));
}
function ressenti(valeur) {
  const b = AVIS.map(([v, t, d]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === valeur), onclick: () => { valeur = v === valeur ? null : v; b.forEach((x, i) => x.setAttribute('aria-checked', String(AVIS[i][0] === valeur))); } }, h('b', {}, t), h('small', {}, d)));
  return { noeud: h('div', { class: 'champ' }, h('p', { class: 'etiquette', id: 'ressenti' }, 'C\'était comment ?'), h('div', { class: 's-avis', role: 'radiogroup', 'aria-labelledby': 'ressenti' }, ...b)), get valeur() { return valeur; } };
}
const nomCourt = (sport, v) => v.genre === 'debut' ? v.palier ? 'Course et marche' : 'Marche rapide' : GENRES[sport][v.genre].n;

/* ---- Enregistré ---- */
function chiffresDe(s, ctx) {
  const e = s.endurance, x = { s: s.exos[0].series[0].s, km: e.km }, kg = dernierPoids(), k = energieDe(s, kg, ctx);
  return [h('div', { class: 'chiffres' }, chiffre(chrono(x.s * 1000), 'temps'), x.km ? chiffre(km(x.km), 'distance') : null, x.km ? chiffre(rythme(x, e.sport), e.sport === 'velo' ? 'vitesse moyenne' : terme('allure', 'allure moyenne')) : null, e.deniv ? chiffre(nb(e.deniv, 0) + ' m', terme('denivele')) : null, e.fc ? chiffre(String(e.fc), 'battements par minute') : null),
    k ? h('p', { class: 'aide' }, `Énergie dépensée : environ ${nb(k)} kcal. C'est une `, terme('met'), ', jamais ajoutée à ce que tu peux manger.') : null];
}
function bilan(s, avant) {
  const ctx = contexte(), e = s.endurance, sport = e.sport, velo = sport === 'velo', l = sortiesDe(ctx.seances, sport), moi = l.find(x => x.id === s.id), a = marques(sortiesDe(avant, sport), sport), m = marques(l, sport), R = lis(), vers = () => ouvrePartie({ partie: sport });
  const neuves = [['temps', 'Ta plus longue sortie'], ['km', 'Ta plus grande distance'], ['vite', sport === 'velo' ? 'Ta meilleure vitesse moyenne' : 'Ta meilleure allure'], ['deniv', 'Ton plus gros dénivelé']].filter(([k]) => a[k] && m[k]?.id === s.id), p = e.genre === 'debut' && e.palier === R.course.palier && R.course.niveau === 0 ? etatPalier(R.course, l) : null, dernier = PALIERS.length - 1;
  const c = R[sport].niveau === null ? null : conseil({ sport, sorties: l, reglages: R[sport], aujourdhui: ajouteJours(ctx.aujourdhui, 1) }), couleurs = musclesDeSeance(s, ctx);
  montre(page({ titre: 'Sortie enregistrée', actions: [bouton('Terminé', vers)] },
    Object.keys(couleurs).length ? corps3D({ couleurs: () => couleurs, deux: true, nom: 'Muscles travaillés' }) : null, ...chiffresDe(s, ctx),
    neuves.length && moi ? section('Records', liste(...neuves.map(([, t]) => ligne({ nom: t, valeur: '' })))) : null,
    p ? h('div', { class: 'carte' }, h('h3', {}, p.pret ? p.palier === dernier ? 'Le programme est fini' : p.palier ? `Palier ${p.palier} acquis` : 'Prêt à commencer à courir' : `${Math.min(p.faites, p.sur)} sur ${p.sur} ${p.palier ? 'au palier ' + p.palier : 'avant de courir'}`),
      h('p', { class: 'doux' }, p.pret ? p.palier === dernier ? 'Tu cours 30 minutes sans t\'arrêter.' : 'Tu peux passer au suivant, ou rester encore un peu.' : p.dur ? 'C\'était dur : refais ce palier plus lentement, ou reviens à celui d\'avant.' : !e.complet ? 'Cette sortie n\'était pas complète : elle est notée, mais ne compte pas pour le palier.' : 'Laisse un jour sans course avant la prochaine.'),
      p.pret ? h('button', { type: 'button', class: 'bouton discret', onclick: async ev => { ev.target.closest('.carte').remove(); await palierSuivant(p.palier); } }, p.palier === dernier ? 'Passer à la suite' : `Passer au palier ${p.palier + 1}`) : null) : null,
    c && !p ? section('La prochaine fois', h('div', { class: 'carte' }, h('h3', {}, `${titreDe(sport, c.r)}, ${resume(sport, c.r)}`), h('p', { class: 'doux' }, !c.lendemain ? c.raison : velo ? 'Après une grosse sortie, un jour tranquille ou de repos.' : 'Laisse un jour sans course avant.'))) : null, blocNote(s)));
}

/* ---- Une sortie déjà enregistrée ---- */
export function passee(s, { retour }) {
  const ctx = contexte(), e = s.endurance, x = s.exos[0], ici = () => { const y = toutesSeances().find(z => z.id === s.id); if (y) passee(y, { retour }); else retour(); }, couleurs = musclesDeSeance(s, ctx);
  const supprime = async () => { if (!await feuille({ titre: 'Supprimer cette sortie ?', texte: 'Elle disparaît de ton historique.', danger: true, boutons: [['Supprimer', true], ['Annuler', null]] })) return; await retireSeance(s.id); retour(); annonce('Sortie supprimée.'); };
  montre(page({ titre: maj(jourCourt(jourSeance(s))), retour }, h('p', { class: 'chapeau' }, [nomDe(e.sport, e.genre, e.palier), heure(s.debut), nomExo(x.id, ctx)].join(' · ')),
    Object.keys(couleurs).length ? corps3D({ couleurs: () => couleurs, deux: true, nom: 'Muscles travaillés' }) : null, ...chiffresDe(s, ctx),
    x.avis ? h('p', {}, 'Ressenti : ', h('b', {}, AVIS.find(a => a[0] === x.avis)[1].toLowerCase())) : null, blocNote(s),
    h('button', { type: 'button', class: 'bouton discret', onclick: () => ecran({ sport: e.sport, genre: e.genre, palier: e.palier, exo: x.id, complet: e.complet, id: s.id, debut: s.debut, pause: s.pause, s: x.series[0].s, km: e.km, deniv: e.deniv, fc: e.fc, avis: x.avis, note: s.note, niveau: s.niveau, but: s.but, ancienne: true, retour: ici }) }, 'Corriger'),
    bouton('Supprimer la sortie', supprime, { genre: 'danger-discret' })));
}

/* ---- Une sortie faite sans l'appli ---- */
export async function ajoute({ sport, r = null, retour, jour = null }) {
  const c = await feuille({ titre: 'Une sortie faite sans l\'appli', boutons: [['Taper le temps et la distance', 'main'], ['Lire un fichier GPX', 'gpx'], ['Annuler', null]], texte: 'Un fichier GPX vient d\'une montre, d\'un compteur de vélo ou d\'une autre appli. Il est lu dans l\'iPhone, et le trajet n\'est pas gardé.' }); if (!c) return;
  const min = r?.minutes || 30, debut = jour && jour < jourDe() ? new Date(jour + 'T18:00').getTime() : Date.now() - min * 60000, base = { sport, genre: r?.genre || (sport === 'course' && lis().course.niveau === 0 ? 'debut' : 'facile'), exo: exoDe(sport, true), debut, s: min * 60, retour }; base.palier = base.genre === 'debut' ? r?.palier ?? lis().course.palier : null;
  if (c === 'main') return ecran(base);
  const g = await fichierGpx(); if (!g) return; if (g.sport && g.sport !== sport) annonce(`Ce fichier dit « ${g.sport === 'velo' ? 'vélo' : 'course'} ». Il est ajouté ici quand même.`);
  ecran({ ...base, genre: 'libre', palier: null, debut: g.debut || debut, s: g.s || min * 60, km: g.km, deniv: g.deniv, fc: g.fc });
}
const TROP_GROS = 40e6;
function fichierGpx() {
  return sansVerrouImmediat(() => new Promise(ok => {
    const f = h('input', { type: 'file', accept: '.gpx,application/gpx+xml,application/xml,text/xml', class: 'cache-vue', 'aria-label': 'Fichier GPX' }), fin = v => { f.remove(); ok(v); };
    f.addEventListener('cancel', () => fin(null)); f.addEventListener('change', async () => {
      const x = f.files[0]; if (!x) return fin(null); if (x.size > TROP_GROS) { annonce('Ce fichier est trop gros.'); return fin(null); }
      try { fin(lisGpx(await x.text())); } catch (e) { if (!(e instanceof PasLisible)) console.error(e); await feuille({ titre: 'Fichier non lu', texte: e instanceof PasLisible ? e.message : 'L\'appli n\'arrive pas à lire ce fichier.' }); fin(null); }
    }); document.body.append(f); f.click();
  }));
}
