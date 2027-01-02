// « Ta machine » : hauteur du siège, charge de départ, poids d'une plaque. Ouvert depuis la fiche et pendant la séance.
import { session } from '../../session.js';
import { exo } from '../../calculs/tirage.js';
import { nombreSaisi } from '../../calculs/dates.js';
import { exoRegle } from '../contexte.js';
import { feuille, champ } from '../dom.js';
import { nb } from '../formats.js';

// Rend les réglages enregistrés, ou null si rien n'a changé.
export async function regleMachine(id, ctx) {
  const e = exoRegle(id, ctx), m = ctx.machines[id], charge = e.m === 'kg';
  const a = champ({ nom: 'Mes réglages', aide: 'Hauteur du siège, cran du dossier, accroche…', valeur: m?.note || '', max: 200 }), k = charge && champ({ nom: 'Charge de départ', mode: 'decimal', valeur: nb(e.k), max: 6, unite: 'kg' }), p = charge && champ({ nom: 'Poids d\'une plaque', aide: 'Ce qu\'ajoute la machine quand tu descends la goupille d\'un cran.', mode: 'decimal', valeur: nb(e.p), max: 5, unite: 'kg' });
  for (;;) {
    if (!await feuille({ titre: 'Ta machine', texte: [a.noeud, k && k.noeud, p && p.noeud].filter(Boolean), boutons: [['Enregistrer', true], ['Annuler', null]] })) return null;
    const vk = k ? nombreSaisi(k.valeur) : null, vp = p ? nombreSaisi(p.valeur) : null;
    if (k && (vk === null || vk > 600)) { k.dit('Entre une charge en kilos.'); continue; }
    if (p && (vp === null || vp < .25 || vp > 50)) { p.dit('Entre 0,25 et 50 kilos.'); continue; }
    const base = exo(id, ctx), r = { note: a.valeur.trim(), k: vk === base.k ? null : vk, p: vp === base.p ? null : vp };
    await session.docs.change('choixExos', c => { c.machines[id] = r; }); return r;
  }
}
