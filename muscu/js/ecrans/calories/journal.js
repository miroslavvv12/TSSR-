// Onglet Calories : le champ « Qu'est-ce que tu as mangé ? », le résultat du jour, les quatre repas.
import { session } from '../../session.js';
import { REPAS } from '../../donnees/donnees.js';
import { somme } from '../../calculs/nutrition.js';
import { ajouteJours } from '../../calculs/semaine.js';
import { jourDe, joursEntre } from '../../calculs/dates.js';
import { repasDeLHeure } from '../../calculs/comprendre.js';
import { jourSeance, depenseEstimee } from '../../calculs/seances.js';
import { identifiant } from '../../stockage/schema.js';
import { h, icone, montre, section, feuille, champ, annonce } from '../dom.js';
import { pageOnglet, ouvreOnglet } from '../onglets.js';
import { contexte, journal, changeJournal, dernierPoids, dernierePesee, toutesSeances } from '../contexte.js';
import { terme } from '../glossaire.js';
import { nb, quand, maj, pluriel } from '../formats.js';
import { cible, quantite, aliment, ajoute, copie, chargeCiqual } from './commun.js';
import { blocChaqueJour, mesPrises, attente } from './quotidien.js';
import { habitude } from '../../calculs/habitudes.js';

let jour = null, ouvertLe = null, repas = null, brouillon = '';
const anneau = (part, ...c) => { const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), arc = (cl, p) => { const x = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); for (const [k, v] of Object.entries({ cx: 70, cy: 70, r: 61, pathLength: 100, class: cl, 'stroke-dasharray': `${p} 100` })) x.setAttribute(k, v); return x; }; svg.setAttribute('viewBox', '0 0 140 140'); svg.setAttribute('aria-hidden', 'true'); svg.append(arc('a-fond', 100), arc('a-plein', Math.max(.01, Math.min(100, part * 100)))); return h('div', { class: 'anneau' }, svg, h('div', {}, ...c)); };
const macro = (nom, v, [bas, haut], t) => h('li', {}, h('span', {}, t || nom), barre(v / haut), h('b', { class: 'nb' }, nb(v, 0), h('small', {}, ` / ${bas && Math.round(bas) !== Math.round(haut) ? nb(bas, 0) + ' à ' : ''}${nb(haut, 0)} g`)));
function barre(p) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 100 8'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true'); for (const [c, l] of [['m-fond', 100], ['m-plein', Math.max(0, Math.min(100, p * 100))]]) { const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); for (const [k, v] of Object.entries({ class: c, x: 0, y: 0, width: l, height: 8 })) r.setAttribute(k, v); s.append(r); } return s; }

export function ecran(options = {}) {
  const auj = jourDe(); if (ouvertLe !== auj) { ouvertLe = auj; jour = null; repas = null; } if (options.jour) jour = options.jour; jour ||= auj;
  const d = new Date(), ou = repas || (jour === auj ? repasDeLHeure(d.getHours() + d.getMinutes() / 60) : 'matin'), ici = () => { const y = scrollY; ecran(); scrollTo(0, y); }, retour = () => ouvreOnglet('calories'), j = journal(jour), t = somme(Object.values(j).flat()), c = cible();
  const plein = attente(), page1 = {}; (plein || chargeCiqual()).then(() => { if (plein && page1.la?.isConnected) ici(); }).catch(() => {});
  const va = f => async () => (await import(f)).ecran({ retour, jour }), passe = k => { jour = ajouteJours(jour, k); repas = null; ecran(); };
  const zone = h('textarea', { class: 'zone', rows: 2, maxlength: 1000, placeholder: 'Exemple : 2 œufs, 80 g de pain, une pomme', 'aria-label': 'Qu\'est-ce que tu as mangé ?', valeur: brouillon, autocapitalize: 'sentences', enterkeyhint: 'done', oninput: () => { brouillon = zone.value; va1.disabled = !zone.value.trim(); hauteur(); }, onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); analyse(); } } }), hauteur = () => { zone.rows = Math.min(6, Math.max(2, Math.ceil(zone.value.length / 32))); };
  const va1 = h('button', { type: 'button', class: 'bouton principal', disabled: !brouillon.trim(), onclick: () => analyse() }, 'Compter');
  async function analyse() { const phrase = zone.value.trim(); if (!phrase) return; zone.blur(); await chargeCiqual().catch(() => {}); (await import('./analyse.js')).ecran({ phrase, jour, repas: ou, retour, fini: r => { brouillon = ''; repas = r === repasDeLHeure(new Date().getHours()) ? null : r; ouvreOnglet('calories'); } }); }
  const reste = c ? c.affichee - Math.round(t.kcal) : null;
  const resultat = c ? h('div', { class: 'carte jour' }, h('div', { class: 'jour-haut' }, anneau(t.kcal / c.affichee, h('b', { class: 'nb' }, nb(Math.abs(reste), 0)), h('span', {}, reste >= 0 ? 'kcal restantes' : 'kcal en plus')), h('dl', { class: 'jour-chiffres' }, h('div', {}, h('dt', {}, 'Mangées'), h('dd', { class: 'nb' }, nb(t.kcal, 0))), h('div', {}, h('dt', {}, terme('cible', 'Cible')), h('dd', { class: 'nb' }, nb(c.affichee, 0))), h('button', { type: 'button', class: 'lien gauche', onclick: va('./mon-calcul.js') }, 'Mon calcul'))), h('ul', { class: 'macros' }, macro('Protéines', t.p, c.proteines, terme('proteines', 'Protéines')), macro('Glucides', t.g, [0, c.glucides]), macro('Lipides', t.l, [0, c.lipides])))
    : h('div', { class: 'carte' }, h('p', { class: 'tres-grand nb' }, nb(t.kcal, 0), h('small', {}, ' kcal')), h('p', { class: 'doux' }, 'Ajoute une pesée pour connaître ta cible.'), h('button', { type: 'button', class: 'bouton discret', onclick: async () => (await import('../progres/accueil.js')).demandeMesure('poids', ici) }, 'Ajouter une pesée'));
  const s = toutesSeances().filter(x => jourSeance(x) === jour), kg = dernierPoids(), depense = s.length && kg ? s.reduce((a, x) => a + depenseEstimee(x, kg, contexte()), 0) : 0, vide = !Object.values(j).some(l => l.length), hier = ajouteJours(jour, -1), jh = journal(hier), hierPlein = Object.values(jh).some(l => l.length);
  const titre = jour === auj ? 'Aujourd\'hui' : maj(quand(jour, auj));
  montre(pageOnglet('calories', 'Calories',
    h('div', { class: 'carte saisie-repas' }, h('h2', {}, 'Qu\'est-ce que tu as mangé ?'), zone, h('div', { class: 'bande repas-choix', role: 'radiogroup', 'aria-label': 'Repas' }, ...REPAS.map(([x, n]) => h('button', { type: 'button', role: 'radio', class: 'puce', 'aria-checked': String(x === ou), onclick: () => { repas = x; ici(); } }, n))), va1, h('p', { class: 'aide' }, 'Écris, ou dicte avec le micro du clavier.')),
    h('div', { class: 'entre jour-nav' }, h('button', { type: 'button', class: 'rond', 'aria-label': 'Jour précédent', onclick: () => passe(-1) }, icone('retour')), h('h2', {}, titre), h('button', { type: 'button', class: 'rond', 'aria-label': 'Jour suivant', disabled: joursEntre(auj, jour) >= 1, onclick: () => passe(1) }, icone('suite'))),
    resultat, depense ? h('p', { class: 'encadre' }, `Ton entraînement a dépensé environ ${nb(depense, 0)} kcal. C'est une estimation : elle n'est pas ajoutée à ce qu'il te reste.`) : null,
    jour === auj && c && joursEntre(dernierePesee(), auj) >= 7 ? h('div', { class: 'encadre pesee' }, h('p', {}, `Dernière pesée il y a ${pluriel(joursEntre(dernierePesee(), auj), 'jour')}. Ta cible en dépend.`), h('button', { type: 'button', class: 'bouton discret court', onclick: async () => (await import('../progres/accueil.js')).demandeMesure('poids', ici) }, 'Me peser')) : null,
    vide && hierPlein ? h('button', { type: 'button', class: 'bouton discret', onclick: async () => { await changeJournal(jour, x => { for (const r of Object.keys(x)) x[r] = copie(jh[r]); }); ici(); annonce('Journée recopiée.'); } }, icone('copie'), 'Recopier ' + (jour === auj ? 'hier' : 'la veille')) : null,
    blocChaqueJour(jour, j, { ici, regle: va('./quotidien.js') }), ...REPAS.map(([x, n]) => blocRepas(x, n, j[x], ici, retour)), !vide ? h('button', { type: 'button', class: 'lien', onclick: () => copieJour(j) }, 'Copier cette journée vers un autre jour') : null,
    section('Pour t\'aider', h('div', { class: 'raccourcis-ecrans' }, ...[['repas', 'Idées de repas', 'À ta cible', './menus.js'], ['courses', 'Courses', budget(), './courses.js'], ['liste', 'Recettes', pluriel(session.docs.lis('recettes').length, 'recette'), './recettes.js'], ['balance', 'Ma vraie dépense', 'Mesurée sur toi', './mon-calcul.js']].map(([i, a, b, f]) => h('button', { type: 'button', class: 'tuile', onclick: va(f) }, icone(i), h('b', {}, a), h('span', {}, b)))), mesPrises().length ? null : h('div', { class: 'liste' }, h('button', { type: 'button', class: 'ligne', onclick: va('./quotidien.js') }, h('span', { class: 'corps' }, 'Protéine en poudre, créatine…', h('small', {}, 'Ce que tu prends chaque jour, noté d\'un toucher')), icone('suite'))))));
  hauteur(); page1.la = zone;
}
const budget = () => { const c = session.docs.lis('courses'); return `${nb(c?.min ?? 50, 0)} à ${nb(c?.max ?? 60, 0)} € par semaine`; };

function blocRepas(x, n, l, ici, retour) {
  const ajout = async () => { const m = await import('./recherche.js'), fini = async lignes => { await ajoute(jour, x, lignes); repas = x; retour(); annonce('Ajouté.'); }; m.ecran({ retour, titre: n, choisit: y => fini([y]), plusieurs: fini }); };
  return h('section', { class: 'section repas' }, h('div', { class: 'entre' }, h('h2', {}, n), h('div', { class: 'repas-outils' }, l.length ? h('b', { class: 'nb' }, nb(somme(l).kcal, 0) + ' kcal') : null, l.length ? h('button', { type: 'button', class: 'rond', 'aria-label': `${n} : copier, garder ou vider`, onclick: () => outils(x, n, l, ici) }, icone('menu')) : null, h('button', { type: 'button', class: 'rond', 'aria-label': `${n} : ajouter un aliment`, onclick: ajout }, icone('plus')))),
    l.length ? h('div', { class: 'liste' }, ...l.map(y => h('button', { type: 'button', class: 'ligne', onclick: () => corrige(x, y, ici) }, h('span', { class: 'corps' }, y.nom, h('small', {}, quantite(y))), h('span', { class: 'valeur nb' }, nb(y.kcal, 0) + ' kcal')))) : habituel(x, n, ici) || h('button', { type: 'button', class: 'repas-vide', onclick: ajout }, 'Rien de noté'));
}
// Le repas que l'on remet souvent, sinon celui de la veille : un toucher, et il est noté. Le « + » reste là pour autre chose.
function habituel(x, n, ici) {
  const r = habitude(journal, jour, x, mesPrises().map(p => p.a)); if (!r) return null;
  const noms = r.lignes.map(l => l.nom.replace(/ \(.*$|,.*$/, '').toLowerCase()), t = maj(noms.slice(0, 3).join(', ')) + (noms.length > 3 ? ` et ${noms.length - 3} de plus` : '');
  return h('button', { type: 'button', class: 'repas-vide habituel', 'aria-label': `${n} : ${r.fois > 1 ? 'comme d\'habitude' : 'comme la veille'}, ${noms.join(', ')}`, onclick: async () => { await ajoute(jour, x, copie(r.lignes)); ici(); annonce(n + ' noté.'); } }, icone('copie'), h('span', {}, h('b', {}, r.fois > 1 ? 'Comme d\'habitude' : jour === jourDe() ? 'Comme hier' : 'Comme la veille'), h('small', {}, `${t} · ${nb(somme(r.lignes).kcal, 0)} kcal`)));
}
async function corrige(x, y, ici) {
  const { choisisQuantite } = await import('./quantite.js'); if (y.a?.startsWith('cq')) await chargeCiqual().catch(() => {}); const a = y.a && aliment(y.a), pose = async f => { await changeJournal(jour, j => { j[x] = f(j[x]); }); ici(); }, autres = [['Changer de repas', 'repas'], ['Supprimer', 'retire']];
  const r = a && y.q ? await choisisQuantite(a, y.q, { valider: 'Enregistrer', plus: autres }) : await feuille({ titre: y.nom, texte: `${nb(y.kcal, 0)} kcal`, boutons: [['Changer les calories', 'kcal'], ...autres, ['Fermer', null]] }); if (!r) return;
  if (r === 'retire') { await pose(l => l.filter(z => z.id !== y.id)); return annonce('Supprimé.'); }
  if (r === 'kcal') { const { demandeCalories } = await import('./analyse.js'), n = await demandeCalories(y.nom, y.kcal); if (n) await pose(l => l.map(z => z.id === y.id ? { ...n, id: y.id } : z)); return; }
  if (r === 'repas') { const v = await feuille({ titre: 'Le mettre dans', boutons: [...REPAS.filter(([k]) => k !== x).map(([k, n]) => [n, k]), ['Annuler', null]] }); if (v) { await changeJournal(jour, j => { j[x] = j[x].filter(z => z.id !== y.id); j[v].push(y); }); ici(); } return; }
  await pose(l => l.map(z => z.id === y.id ? { ...r.ligne, id: y.id } : z));
}
async function choisisJour(titre, { avecRepas = null } = {}) {
  const auj = jourDe(), l = Array.from({ length: 9 }, (_, i) => ajouteJours(auj, 1 - i)).filter(x => x !== jour), c = champ({ nom: 'Ou un autre jour', type: 'date', valeur: '', max: 10 }); let r = avecRepas; const repasB = avecRepas && h('div', { class: 'groupe', role: 'radiogroup', 'aria-label': 'Repas' }, ...REPAS.map(([x, n]) => h('button', { type: 'button', role: 'radio', class: 'puce', 'aria-checked': String(x === r), onclick: e => { r = x; for (const b of e.target.parentNode.children) b.setAttribute('aria-checked', String(b === e.target)); } }, n)));
  const v = await feuille({ titre, texte: [repasB, h('div', { class: 'groupe' }, ...(avecRepas ? [jour, ...l.slice(0, 6)] : l.slice(0, 7)).map(x => h('button', { type: 'button', class: 'puce', onclick: e => e.target.closest('dialog').ferme(x) }, x === ajouteJours(auj, 1) ? 'Demain' : maj(quand(x, auj))))), c.noeud].filter(Boolean), boutons: [['Copier vers cette date', 'date'], ['Annuler', null]] });
  const j = v === 'date' ? c.valeur : v; return j && /^20\d\d-\d\d-\d\d$/.test(j) ? { jour: j, repas: r } : null;
}
async function copieJour(j) { const v = await choisisJour('Copier la journée vers'); if (!v) return; await changeJournal(v.jour, x => { for (const r of Object.keys(x)) x[r].push(...copie(j[r])); }); annonce('Copiée : ' + quand(v.jour, jourDe()) + '.'); }
async function outils(x, n, l, ici) {
  const r = await feuille({ titre: n, texte: pluriel(l.length, 'aliment') + ', ' + nb(somme(l).kcal, 0) + ' kcal', boutons: [['Copier vers un autre repas', 'copie'], ['Garder comme repas habituel', 'type'], ['Vider ce repas', 'vide'], ['Annuler', null]] });
  if (r === 'copie') { const v = await choisisJour('Copier ce repas vers', { avecRepas: x }); if (v) { await changeJournal(v.jour, j => { j[v.repas].push(...copie(l)); }); ici(); annonce('Copié.'); } }
  if (r === 'type') { const c = champ({ nom: 'Nom', valeur: n + ' habituel', max: 60 }); if (await feuille({ titre: 'Garder ce repas', texte: [c.noeud, h('p', { class: 'aide' }, 'Tu le retrouveras avec le bouton +, pour le remettre en un geste.')], boutons: [['Garder', true], ['Annuler', null]] }) && c.valeur.trim()) { await session.docs.change('repasTypes', t => [...t.filter(y => y.nom !== c.valeur.trim()), { id: identifiant('t'), nom: c.valeur.trim(), lignes: copie(l) }]); annonce('Repas gardé.'); } }
  if (r === 'vide' && await feuille({ titre: 'Vider ce repas ?', danger: true, boutons: [['Vider', true], ['Annuler', null]], texte: 'Ses aliments sont retirés de la journée.' })) { await changeJournal(jour, j => { j[x] = []; }); ici(); }
}

