// Mes repas habituels et mes aliments : les renommer, les corriger, les supprimer.
import { session } from '../../session.js';
import { somme } from '../../calculs/nutrition.js';
import { h, montre, page, liste, ligne, section, champ, feuille, annonce } from '../dom.js';
import { nb, pluriel } from '../formats.js';
import { quantite, mesAliments } from '../calories/commun.js';

export function ecran({ retour }) {
  const ici = () => ecran({ retour }), types = session.docs.lis('repasTypes'), al = mesAliments(), pose = async f => { await session.docs.change('repasTypes', f); ici(); };
  const ouvre = async t => { const r = await feuille({ titre: t.nom, texte: [h('div', { class: 'liste' }, ...t.lignes.map(x => h('div', { class: 'ligne basse' }, h('span', { class: 'corps' }, x.nom, h('small', {}, quantite(x))), h('span', { class: 'valeur nb' }, nb(x.kcal, 0) + ' kcal'))))], boutons: [['Renommer', 'nom'], ['Supprimer', 'retire'], ['Fermer', null]] }); if (r === 'retire') { await pose(l => l.filter(x => x.id !== t.id)); annonce('Supprimé.'); } if (r === 'nom') { const c = champ({ nom: 'Nom', valeur: t.nom, max: 60 }); if (await feuille({ titre: 'Renommer', texte: [c.noeud], boutons: [['Enregistrer', true], ['Annuler', null]] }) && c.valeur.trim()) await pose(l => l.map(x => x.id === t.id ? { ...x, nom: c.valeur.trim() } : x)); } };
  const mots = Object.entries(session.docs.lis('choixAliments').mots).reverse();
  const oublie = async ([k, v]) => { if (!await feuille({ titre: `« ${k} »`, texte: `Compris comme : ${v.nom}${v.q ? `, ${nb(v.q, 0)} g` : ''}, ${nb(v.kcal, 0)} kcal.`, boutons: [['Oublier ce mot', true], ['Annuler', null]] })) return; await session.docs.change('choixAliments', c => { delete c.mots[k]; }); ici(); annonce('Mot oublié.'); };
  montre(page({ titre: 'Mes repas et aliments', retour }, section('Repas habituels', types.length ? liste(...types.map(t => ligne({ nom: t.nom, detail: pluriel(t.lignes.length, 'aliment'), valeur: nb(somme(t.lignes).kcal, 0) + ' kcal', ouvre: () => ouvre(t) }))) : h('p', { class: 'aide' }, 'Dans Calories, touche le menu d\'un repas, puis « Garder comme repas habituel ».')),
    section('Mes aliments', al.length ? liste(...al.map(a => ligne({ nom: a.nom, detail: `${nb(a.kcal, 0)} kcal pour 100 g${a.code ? ', scanné' : ''}`, ouvre: async () => (await import('../calories/aliment-perso.js')).ecran({ id: a.id, retour: ici }) }))) : h('p', { class: 'aide' }, 'Ceux que tu crées ou que tu scannes apparaîtront ici.')), h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('../calories/aliment-perso.js')).ecran({ retour: ici }) }, 'Créer un aliment'),
    section('Mots retenus', h('p', { class: 'aide' }, 'Quand tu corriges une ligne ou que tu expliques un mot, l\'appli s\'en sert la fois suivante. Touche un mot pour l\'oublier.'), mots.length ? liste(...mots.map(m => ligne({ nom: m[1].nom, detail: `Quand tu écris « ${m[0]} »${m[1].q ? `, ${nb(m[1].q, 0)} g` : ''}`, valeur: nb(m[1].kcal, 0) + ' kcal', ouvre: () => oublie(m) }))) : null)));
}
