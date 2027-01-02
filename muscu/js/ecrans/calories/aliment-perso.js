// Créer ou modifier un aliment, avec les chiffres de l'étiquette.
import { session } from '../../session.js';
import { identifiant } from '../../stockage/schema.js';
import { nombreSaisi } from '../../calculs/dates.js';
import { h, montre, page, bouton, champ, feuille, annonce } from '../dom.js';
import { nb } from '../formats.js';

// modele : valeurs déjà connues (code-barres). fait(aliment) : appelé après l'enregistrement.
export function ecran({ id = null, nom = '', modele = null, retour, fait = null }) {
  const a = id ? session.docs.lis('alimentsPerso').find(x => x.id === id) : modele, t = x => x === undefined || x === null ? '' : nb(x, 1).replace(/\s/g, ''), n = champ({ nom: 'Nom', valeur: a?.nom || nom, max: 120 }), nombre = (titre, cle, unite) => champ({ nom: titre, mode: 'decimal', unite, valeur: t(a?.[cle]), max: 6 });
  const k = nombre('Énergie', 'kcal', 'kcal'), p = nombre('Protéines', 'p', 'g'), g = nombre('Glucides', 'g', 'g'), l = nombre('Lipides', 'l', 'g'), portion = champ({ nom: 'Poids d\'une portion', mode: 'decimal', unite: 'g', valeur: t(a?.portion ?? 100), max: 5 }), unite = champ({ nom: 'Nom de la portion', aide: 'Exemple : pot, tranche, barre', valeur: a?.unite || 'portion', max: 30 });
  const lis = (c, min, max, vide) => { if (!c.valeur.trim() && vide !== undefined) return vide; const v = nombreSaisi(c.valeur); if (v === null || v < min || v > max) { c.dit(`Entre ${min} et ${max}.`); return null; } return v; };
  async function enregistre() {
    if (!n.valeur.trim()) return n.dit('Donne-lui un nom.'); const kcal = lis(k, 0, 900); if (kcal === null) return; const vp = lis(p, 0, 100, 0); if (vp === null) return; const vg = lis(g, 0, 100, 0); if (vg === null) return; const vl = lis(l, 0, 100, 0); if (vl === null) return; const q = lis(portion, 1, 5000); if (q === null) return;
    // Protéines et glucides : 4 kcal par gramme ; lipides : 9. Un grand écart annonce une faute de frappe.
    const calcul = vp * 4 + vg * 4 + vl * 9; if (vp + vg + vl > 0 && Math.abs(calcul - kcal) > Math.max(40, kcal * .3) && !await feuille({ titre: 'Vérifie l\'étiquette', texte: `Avec ces protéines, glucides et lipides, on attend environ ${nb(calcul, 0)} kcal pour 100 g, et tu as noté ${nb(kcal, 0)}.`, boutons: [['C\'est bien ça', true], ['Corriger', null]] })) return;
    const neuf = { id: id || identifiant('a'), nom: n.valeur.trim(), kcal, p: vp, g: vg, l: vl, portion: q, unite: unite.valeur.trim() || 'portion', code: a?.code || null }; await session.docs.change('alimentsPerso', x => [...x.filter(y => y.id !== neuf.id), neuf]); if (fait) fait(neuf); else retour(); annonce('Aliment enregistré.');
  }
  const supprime = async () => { if (!await feuille({ titre: 'Supprimer cet aliment ?', texte: 'Ton journal garde les repas où il apparaît.', danger: true, boutons: [['Supprimer', true], ['Annuler', null]] })) return; await session.docs.change('alimentsPerso', x => x.filter(y => y.id !== id)); await session.docs.change('choixAliments', c => { c.favoris = c.favoris.filter(y => y !== id); c.recents = c.recents.filter(y => y !== id); }); if (session.docs.lis('quotidien').some(y => y.a === id)) await session.docs.change('quotidien', x => x.filter(y => y.a !== id)); retour(); annonce('Aliment supprimé.'); };
  montre(page({ titre: id ? 'Modifier l\'aliment' : 'Nouvel aliment', retour, actions: [bouton('Enregistrer', enregistre)] }, n.noeud, h('h2', {}, 'Pour 100 g'), h('p', { class: 'aide' }, 'Les chiffres sont au dos de l\'emballage, colonne « pour 100 g ».'), h('div', { class: 'cote' }, k.noeud, p.noeud), h('div', { class: 'cote' }, g.noeud, l.noeud), h('h2', {}, 'Ta portion'), portion.noeud, unite.noeud, id ? bouton('Supprimer', supprime, { genre: 'danger-discret' }) : null));
}
