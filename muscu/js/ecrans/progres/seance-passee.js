// Une séance enregistrée : la lire, corriger une série, supprimer un exercice ou toute la séance.
import { h, icone, montre, page, bouton, feuille, champ, annonce } from '../dom.js';
import { contexte, rangeSeance, retireSeance, nomExo, toutesSeances } from '../contexte.js';
import { exo } from '../../calculs/tirage.js';
import { planRefait } from '../../calculs/seance-apres.js';
import { dureeSeance, chargeTotale, jourSeance, musclesTravailles } from '../../calculs/seances.js';
import { noms, jourCourt } from '../../calculs/semaine.js';
import { nombreSaisi } from '../../calculs/dates.js';
import { vignette, corps3D } from '../../trois/vue.js';
import { musclesDeSeance, chiffre } from '../muscu/bilan.js';
import { minutes, serie, kilos, heure, maj, chrono, nb } from '../formats.js';

// Une note libre sur la séance : sensations, réglage à changer, séance à refaire.
export function blocNote(s) {
  const z = h('div', { class: 'note-seance' }), dessine = () => z.replaceChildren(...(s.note ? [h('p', { class: 'encadre note' }, s.note)] : []), h('button', { type: 'button', class: 'lien gauche', onclick: async () => {
    const c = champ({ nom: 'Note sur cette séance', aide: 'Sensations, réglage à changer, ce que tu veux retenir.', valeur: s.note || '', max: 500, lignes: 4 });
    if (!await feuille({ titre: 'Ta note', texte: [c.noeud], boutons: [['Enregistrer', true], ['Annuler', null]] })) return;
    s.note = c.valeur.trim() || null; await rangeSeance(s); dessine(); annonce('Note enregistrée.');
  } }, s.note ? 'Changer la note' : 'Ajouter une note'));
  dessine(); return z;
}
export function ecran(id, { retour }) {
  const ctx = contexte(), s = toutesSeances().find(x => x.id === id), ici = () => { const y = scrollY; ecran(id, { retour }); scrollTo(0, y); }; if (!s) return retour(); if (s.endurance) return import('../endurance/apres.js').then(m => m.passee(s, { retour }));
  const enregistre = async () => { if (!s.exos.length) { await retireSeance(id); retour(); return annonce('Séance supprimée : elle était vide.'); } await rangeSeance(s); ici(); };
  async function corrige(x, i) {
    const retire = () => { x.series.splice(i, 1); if (!x.series.length && !x.sorti) s.exos = s.exos.filter(y => y !== x); return enregistre(); };
    // Un bloc isométrique dure toujours pareil : il n'y a rien à corriger, seulement à enlever.
    if (exo(x.id, ctx)?.m === 'iso') return await feuille({ titre: `${nomExo(x.id, ctx)}, bloc ${i + 1}`, texte: 'Un bloc dure toujours le même temps.', boutons: [['Supprimer le bloc', true], ['Annuler', null]] }) ? retire() : null;
    const z = x.series[i], e = exo(x.id, ctx), kg = z.kg !== null ? champ({ nom: 'Charge', mode: 'decimal', unite: 'kg', valeur: nb(z.kg), max: 6 }) : null, v = champ({ nom: z.r !== null ? 'Répétitions' : e?.m === 'temps' ? 'Minutes' : 'Secondes', mode: 'decimal', valeur: nb(z.r ?? (e?.m === 'temps' ? z.s / 60 : z.s)), max: 6 });
    for (;;) {
      const r = await feuille({ titre: `${nomExo(x.id, ctx)}, série ${i + 1}`, texte: [kg?.noeud, v.noeud].filter(Boolean), boutons: [['Corriger', 'ok'], ['Supprimer la série', 'non'], ['Annuler', null]] }); if (!r) return;
      if (r === 'non') return retire();
      const a = kg && nombreSaisi(kg.valeur), b = nombreSaisi(v.valeur); if (kg && (a === null || a > 600)) { kg.dit('Entre une charge en kilos.'); continue; } if (b === null || b <= 0 || b > 600) { v.dit('Entre un nombre entre 1 et 600.'); continue; }
      if (kg) z.kg = a; if (z.r !== null) z.r = Math.round(b); else z.s = Math.round(e?.m === 'temps' ? b * 60 : b); return enregistre();
    }
  }
  const supprime = async () => { if (!await feuille({ titre: 'Supprimer cette séance ?', texte: 'Ses séries et ses records disparaissent de ton historique.', danger: true, boutons: [['Supprimer', true], ['Annuler', null]] })) return; await retireSeance(id); retour(); annonce('Séance supprimée.'); };
  const refait = planRefait(s, ctx), refais = async () => (await import('../muscu/apercu.js')).ecran({ retour: ici, plan: refait, lieu: s.lieu, nom: s.nom });
  const couleurs = musclesDeSeance(s, ctx), charge = chargeTotale(s), m = musclesTravailles(s, ctx);
  montre(page({ titre: maj(jourCourt(jourSeance(s))), retour }, h('p', { class: 'chapeau' }, [s.nom || noms(m.length ? m : s.muscles), heure(s.debut), s.lieu === 'salle' ? 'Salle' : 'Maison'].filter(Boolean).join(' · ')),
    Object.keys(couleurs).length ? corps3D({ couleurs: () => couleurs, deux: true, nom: 'Muscles travaillés' }) : null,
    h('div', { class: 'chiffres' }, chiffre(minutes(dureeSeance(s) / 60000), 'durée'), charge ? chiffre(kilos(charge), 'charge totale') : null),
    refait.length ? h('button', { type: 'button', class: 'bouton discret', onclick: refais }, icone('lecture'), 'Refaire cette séance') : null,
    blocNote(s),
    ...s.exos.map(x => h('div', { class: 'carte exo-passe' }, h('div', { class: 'ligne-exo' }, vignette(x.id, exo(x.id, ctx)), h('div', { class: 'corps' }, h('b', {}, nomExo(x.id, ctx)), h('small', {}, [chrono(x.temps), { facile: 'facile', bien: 'bien', dur: 'dur' }[x.avis]].filter(Boolean).join(' · ')), x.sorti ? h('span', { class: 'marque alerte' }, icone('attention'), 'Épaule sortie') : null)),
      x.series.length ? h('div', { class: 's-series' }, ...x.series.map((z, i) => h('button', { type: 'button', class: 'nb', 'aria-label': `Série ${i + 1} : ${serie(z, exo(x.id, ctx))}. Corriger`, onclick: () => corrige(x, i) }, serie(z, exo(x.id, ctx))))) : null)),
    h('p', { class: 'aide' }, 'Touche une série pour la corriger.'), bouton('Supprimer la séance', supprime, { genre: 'danger-discret' })));
}
