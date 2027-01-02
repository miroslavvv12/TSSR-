// Fiche d'un exercice : le geste en 3D, la consigne, tes réglages, ton historique.
import { session } from '../../session.js';
import { MUSCLES } from '../../donnees/donnees.js';
import { exo, refus, remplacants, niveauEpaule } from '../../calculs/tirage.js';
import { historiqueExo, meilleure } from '../../calculs/seances.js';
import { nombreSaisi } from '../../calculs/dates.js';
import { h, icone, montre, page, bouton, section, feuille, champ, annonce } from '../dom.js';
import { contexte, infosExo, nomExo, exoRegle } from '../contexte.js';
import { exercice3D, vignette } from '../../trois/vue.js';
import { autorise } from '../reglages/exercices.js';
import { terme } from '../glossaire.js';
import { ilYA, series, serie, kilos, nb } from '../formats.js';

const RISQUE = 'Cet exercice met l\'épaule en position fragile : bras levé, écarté ou tiré vers l\'arrière avec du poids.';
export async function ecran(id, { retour, choisit = null }) {
  const ctx = contexte(), e = exoRegle(id, ctx), ici = () => { const y = scrollY; ecran(id, { retour, choisit }); scrollTo(0, y); };
  if (!e) { retour(); return annonce('Cet exercice a été supprimé.'); }
  const hist = historiqueExo(ctx.seances, id), record = meilleure(hist.flatMap(x => x.series)), { conseil } = infosExo(id, ctx), change = f => session.docs.change('choixExos', f), autorisee = ctx.autorises.has(id), bloque = e.risque && !autorisee, absent = ctx.absents.has(id), charge = e.m === 'kg';
  const fav = ctx.favoris.has(id), m = ctx.machines[id];
  // L'exercice conseillé à la place doit être faisable : sinon on prend le plus proche.
  const alt = e.alt && !refus(e.alt, exo(e.alt, ctx), ctx, exo(e.alt, ctx).g[0]) ? e.alt : e.risque ? remplacants(id, [id], ctx)[0] : null, scene = exercice3D(id, e, { grand: true });
  const actions = choisit ? [bouton('Ajouter à ma séance', async () => { if (bloque && !await autorise(id, true)) return; choisit(id); })] : [];
  const reglage = async () => {
    const a = champ({ nom: 'Mes réglages', aide: 'Hauteur du siège, cran du dossier, accroche…', valeur: m?.note || '', max: 200 }), k = charge && champ({ nom: 'Charge de départ', mode: 'decimal', valeur: nb(e.k), max: 6, unite: 'kg' }), p = charge && champ({ nom: 'Poids d\'une plaque', aide: 'Ce qu\'ajoute la machine quand tu descends la goupille d\'un cran.', mode: 'decimal', valeur: nb(e.p), max: 5, unite: 'kg' });
    for (;;) {
      if (!await feuille({ titre: 'Ta machine', texte: [a.noeud, k && k.noeud, p && p.noeud].filter(Boolean), boutons: [['Enregistrer', true], ['Annuler', null]] })) return;
      const vk = k ? nombreSaisi(k.valeur) : null, vp = p ? nombreSaisi(p.valeur) : null; if (k && (vk === null || vk > 600)) { k.dit('Entre une charge en kilos.'); continue; } if (p && (vp === null || vp < .25 || vp > 50)) { p.dit('Entre 0,25 et 50 kilos.'); continue; }
      const base = exo(id, ctx); await change(c => { c.machines[id] = { note: a.valeur.trim(), k: vk === base.k ? null : vk, p: vp === base.p ? null : vp }; }); ici(); return annonce('Réglages gardés. Ils s\'afficheront pendant la séance.');
    }
  };
  const p = page({ titre: e.n, retour, actions, classe: 'fiche' }, scene || h('p', { class: 'encadre' }, 'Pas de dessin pour un exercice que tu as créé.'),
    h('div', { class: 'groupe' }, ...e.g.map((x, i) => h('span', { class: 'etiquette-muscle' + (i ? ' second' : '') }, MUSCLES[x]))),
    h('p', { class: 'consigne' }, e.t),
    e.m === 'iso' ? h('p', { class: 'aide' }, 'Exercice ', terme('isometrique'), ' : l\'appli te guide, 5 fois 10 secondes par bloc.') : null,
    e.risque ? h('div', { class: 'carte risque' }, h('p', { class: 'fort' }, icone('attention'), terme('risque', 'Déconseillé au départ')), h('p', {}, RISQUE), alt ? h('button', { type: 'button', class: 'ligne alt', onclick: () => ecran(alt, { retour: () => ecran(id, { retour, choisit }), choisit }) }, vignette(alt), h('span', { class: 'corps' }, h('small', {}, 'À faire à la place'), nomExo(alt, ctx)), icone('suite')) : null, h('button', { type: 'button', class: 'bouton discret', onclick: async () => { if (await autorise(id, !autorisee)) ici(); } }, autorisee ? 'Retirer mon autorisation' : 'Mon médecin ou mon kiné est d\'accord')) : niveauEpaule(e) === 'bras' ? h('p', { class: 'aide' }, 'Doux pour l\'épaule : sans charge, ou très léger.') : null,
    !['temps', 'iso'].includes(e.m) ? h('div', { class: 'chiffres' }, h('div', { class: 'chiffre' }, h('b', { class: 'nb' }, charge ? kilos(conseil.kg) : conseil.r !== null ? conseil.r + ' fois' : conseil.s + ' s'), h('span', {}, 'conseillé')), h('div', { class: 'chiffre' }, h('b', { class: 'nb' }, record ? serie(record, e) : '–'), h('span', {}, 'record'))) : null,
    !['temps', 'iso'].includes(e.m) ? h('p', { class: 'aide' }, conseil.raison) : null,
    h('div', { class: 'liste' }, h('button', { type: 'button', class: 'ligne', 'aria-pressed': String(fav), onclick: async () => { await change(c => { c.favoris = fav ? c.favoris.filter(x => x !== id) : [...c.favoris, id]; }); ici(); } }, h('span', { class: fav ? 'favori' : '' }, icone('etoile')), h('span', { class: 'corps' }, fav ? 'Dans tes favoris' : 'Ajouter aux favoris')),
      h('button', { type: 'button', class: 'ligne', onclick: reglage }, icone('reglages'), h('span', { class: 'corps' }, 'Ta machine', h('small', {}, m?.note || (charge ? `Départ ${kilos(e.k)}, plaque de ${kilos(e.p)}` : 'Aucun réglage noté'))), icone('suite')),
      h('button', { type: 'button', class: 'ligne', role: 'switch', 'aria-checked': String(absent), onclick: async () => { await change(c => { c.absents = absent ? c.absents.filter(x => x !== id) : [...c.absents, id]; }); ici(); annonce(absent ? 'L\'appli peut de nouveau le proposer.' : 'L\'appli ne le proposera plus.'); } }, h('span', { class: 'corps' }, 'Ne plus me le proposer', h('small', {}, 'Machine absente de ta salle, ou exercice que tu n\'aimes pas')), h('span', { class: 'bascule', 'aria-hidden': 'true' })),
      e.perso ? h('button', { type: 'button', class: 'ligne', onclick: async () => (await import('./exo-perso.js')).ecran({ id, retour: () => session.docs.lis('exosPerso')[id] ? ici() : retour() }) }, icone('crayon'), h('span', { class: 'corps' }, 'Modifier ou supprimer'), icone('suite')) : null),
    hist.length ? section('Ton historique', hist.length > 1 && !['iso'].includes(e.m) ? (await import('../progres/courbes.js')).courbeExo(hist, e) : null, h('ul', { class: 'liste' }, ...hist.slice(-8).reverse().map(x => h('li', { class: 'ligne' }, h('span', { class: 'corps' }, h('span', { class: 'nb' }, series(x.series, e)), h('small', {}, [ilYA(x.jour), { facile: 'facile', bien: 'bien', dur: 'dur' }[x.avis], x.sorti ? 'épaule sortie' : ''].filter(Boolean).join(' · '))))))) : h('p', { class: 'aide' }, 'Jamais fait. Ton historique et ton record apparaîtront ici.'));
  montre(p);
}
