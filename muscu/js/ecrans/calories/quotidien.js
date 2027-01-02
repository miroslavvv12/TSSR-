// « Chaque jour » : régler ce qu'on prend tous les jours, et le noter d'un toucher.
import { session } from '../../session.js';
import { REPAS } from '../../donnees/donnees.js';
import { identifiant } from '../../stockage/schema.js';
import { prises } from '../../calculs/quotidien.js';
import { valeurs } from '../../calculs/comprendre.js';
import { ageActuel, jourDe } from '../../calculs/dates.js';
import { fichierChaqueJour } from '../../calculs/ics.js';
import { h, icone, montre, page, feuille, champ, section, liste, annonce } from '../dom.js';
import { changeJournal } from '../contexte.js';
import { partageFichier } from '../sauvegardes.js';
import { reglette } from '../muscu/reglette.js';
import { nb } from '../formats.js';
import { aliment, ajoute, chargeCiqual, ligneDe } from './commun.js';

const nomRepas = r => REPAS.find(x => x[0] === r)[1], NIVEAU = { proteine: 'gouter', creatine: 'matin', autre: 'matin' };
// Les prises dont l'aliment existe encore, avec ce qu'elles apportent.
export const mesPrises = () => session.docs.lis('quotidien').map(p => ({ ...p, al: aliment(p.a) })).filter(p => p.al);
// Un aliment de la grande table n'est connu qu'une fois celle-ci lue : rend une promesse s'il faut l'attendre.
export const attente = () => session.docs.lis('quotidien').some(p => p.a.startsWith('cq') && !aliment(p.a)) ? chargeCiqual() : null;
// « 30 g, dont 26 g de protéines · collation »
const detail = (p, quand = nomRepas(p.repas).toLowerCase()) => { const v = valeurs(p.al, p.q); return `${nb(p.q)} g${v.p >= 1 ? `, dont ${nb(v.p, 0)} g de protéines` : v.kcal >= 1 ? `, ${nb(v.kcal, 0)} kcal` : ''} · ${quand}`; };

// Le bloc de l'onglet Calories : une ligne par prise, un toucher pour noter, un autre pour retirer.
export function blocChaqueJour(jour, j, { ici, regle }) {
  const l = prises(mesPrises(), j); if (!l.length) return null;
  const note = async q => { for (const r of new Set(q.map(p => p.repas))) await ajoute(jour, r, q.filter(p => p.repas === r).map(p => ligneDe(p.al, p.q))); ici(); annonce(q.length > 1 ? 'Tout est noté.' : `Noté : ${nomRepas(q[0].repas).toLowerCase()}.`); };
  const retire = async p => { await changeJournal(jour, x => { x[p.note.repas] = x[p.note.repas].filter(y => y.id !== p.note.ligne.id); }); ici(); annonce('Retiré de la journée.'); }, reste = l.filter(p => !p.note);
  return section(null, h('div', { class: 'entre' }, h('h2', {}, 'Chaque jour'), h('button', { type: 'button', class: 'rond', 'aria-label': 'Régler ce que je prends chaque jour', onclick: regle }, icone('reglages'))),
    h('div', { class: 'liste' }, ...l.map(p => h('button', { type: 'button', role: 'checkbox', 'aria-checked': String(!!p.note), class: 'ligne prise-jour', onclick: () => p.note ? retire(p) : note([p]) }, h('span', { class: 'case-prise', 'aria-hidden': 'true' }, icone('ok')), h('span', { class: 'corps' }, p.al.nom, h('small', {}, p.note ? `Noté · ${nomRepas(p.note.repas).toLowerCase()}` : detail(p)))))),
    reste.length > 1 ? h('button', { type: 'button', class: 'bouton discret', onclick: () => note(reste) }, icone('ok'), 'Tout noter') : null);
}

export async function ecran({ retour }) {
  await chargeCiqual().catch(() => {});
  const ici = () => ecran({ retour }), l = mesPrises(), a = g => l.some(p => p.genre === g);
  montre(page({ titre: 'Chaque jour', retour }, h('p', { class: 'chapeau' }, 'Ce que tu prends tous les jours. Tu le notes d\'un toucher dans l\'onglet Calories, et tes idées de repas en tiennent compte.'),
    l.length ? liste(...l.map(p => h('button', { type: 'button', class: 'ligne', onclick: () => regle(p, ici) }, h('span', { class: 'corps' }, p.al.nom, h('small', {}, detail(p))), icone('suite')))) : null,
    h('div', { class: 'pile' }, h('button', { type: 'button', class: 'bouton discret', onclick: () => choisisProteine(ici) }, icone('plus'), 'Une protéine en poudre'), a('creatine') ? null : h('button', { type: 'button', class: 'bouton discret', onclick: () => regle({ a: 'creatine', genre: 'creatine' }, ici) }, icone('plus'), 'De la créatine'), h('button', { type: 'button', class: 'bouton discret', onclick: () => cherche('autre', ici) }, icone('plus'), 'Un autre aliment')),
    l.length ? section('Me le rappeler', h('p', { class: 'aide' }, 'L\'appli ne peut pas te prévenir quand elle est fermée. Le calendrier de l\'iPhone, oui : il sonnera chaque jour à l\'heure choisie.'), h('button', { type: 'button', class: 'bouton discret', onclick: rappelle }, icone('calendrier'), 'Ajouter au calendrier')) : null,
    section('Protéine en poudre', h('ul', { class: 'puces' }, h('li', {}, 'C\'est un aliment pratique, pas un produit magique : elle sert quand tes repas n\'atteignent pas ta cible de protéines.'), h('li', {}, '20 à 40 g de protéines par prise suffisent. Le total de la journée compte plus que l\'heure.'), h('li', {}, 'Les chiffres changent selon le goût et le pot : compare avec l\'étiquette.'))),
    section('Créatine', h('ul', { class: 'puces' }, h('li', {}, '3 g par jour suffisent. Commencer par de fortes doses n\'est pas nécessaire.'), h('li', {}, 'Les premières semaines, le muscle retient un peu d\'eau : la balance peut monter d\'un ou deux kilos. Ce n\'est pas du gras.'), h('li', {}, 'Avant une prise de sang ou une opération, dis que tu en prends : elle peut faire monter la créatinine, un chiffre qui sert à surveiller les reins.'), h('li', {}, 'Maladie des reins, traitement, grossesse, ou moins de 18 ans : demande d\'abord à ton médecin.')))));
}
const PROTEINES = ['wheynut', 'wheymp', 'whey'];
async function choisisProteine(fini) {
  const rang = (v, t, d) => h('button', { type: 'button', class: 'ligne', onclick: e => e.target.closest('dialog').ferme(v) }, h('span', { class: 'corps' }, t, h('small', {}, d)), icone('suite'));
  const r = await feuille({ titre: 'Quelle protéine ?', texte: [h('div', { class: 'liste' }, ...PROTEINES.map(id => { const x = aliment(id); return rang(id, id === 'whey' ? 'Une autre, valeurs moyennes' : x.nom, `${nb(x.p, 0)} g de protéines et ${nb(x.kcal, 0)} kcal pour 100 g`); }), rang('etiquette', 'Une autre, je recopie l\'étiquette', 'Le plus juste'), rang('cherche', 'Chercher, ou scanner le code-barres', 'Dans tous les aliments'))], boutons: [['Annuler', null]] });
  if (!r) return; if (r === 'cherche') return cherche('proteine', fini);
  if (r === 'etiquette') return (await import('./aliment-perso.js')).ecran({ nom: 'Ma protéine en poudre', modele: { portion: 30, unite: 'dose' }, retour: fini, fait: x => { fini(); regle({ a: x.id, genre: 'proteine' }, fini); } });
  return regle({ a: r, genre: 'proteine' }, fini);
}
const cherche = async (genre, fini) => (await import('./recherche.js')).ecran({ retour: fini, titre: 'Chaque jour', choisit: x => { if (!x.a) { fini(); return annonce('Choisis un aliment de la liste, ou crée-le.'); } fini(); regle({ a: x.a, q: x.q, genre }, fini); } });

// p : une prise déjà réglée, ou une nouvelle ({ a, genre, q }).
async function regle(p, fini) {
  const al = aliment(p.a), creatine = p.genre === 'creatine', auj = jourDe(), profil = session.docs.lis('profil'); let q = p.q ?? al.portion, repas = p.repas ?? NIVEAU[p.genre], debute = p.id ? !!p.depuis : null;
  const radios = (nom, options, lis, pose) => h('div', { class: 'champ' }, h('p', { class: 'etiquette' }, nom), h('div', { class: 'groupe', role: 'radiogroup', 'aria-label': nom }, ...options.map(([v, t]) => h('button', { type: 'button', role: 'radio', class: 'puce', 'aria-checked': String(lis() === v), onclick: e => { pose(v); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); } }, t))));
  const bilan = h('p', { class: 'aide', role: 'status' }), dit = () => { const v = valeurs(al, q); bilan.textContent = creatine ? q > 5 ? 'Au-delà de 5 g par jour, tu n\'y gagnes rien de plus.' : '3 g par jour : c\'est la dose autorisée en France dans un complément.' : `${nb(v.kcal, 0)} kcal, ${nb(v.p, 0)} g de protéines, ${nb(v.g, 0)} g de glucides, ${nb(v.l, 0)} g de lipides`; }; dit();
  for (;;) {
    const r = await feuille({ titre: al.nom, texte: [h('div', { class: 's-champs' }, reglette('Dose', q, { pas: creatine ? 1 : 5, min: 1, max: 500, unite: 'g', change: v => { q = v; dit(); } })), bilan, radios('Avec quel repas ?', REPAS, () => repas, v => { repas = v; }),
      creatine && radios('Tu en prends déjà ?', [[true, 'Je commence'], [false, 'Oui, depuis un moment']], () => debute, v => { debute = v; }), creatine && profil && ageActuel(profil) < 18 && h('p', { class: 'encadre' }, 'Avant 18 ans, demande d\'abord à ton médecin.')].filter(Boolean),
    boutons: [[p.id ? 'Enregistrer' : 'Ajouter', 'ok'], ...(p.id ? [['Ne plus en prendre', 'retire']] : []), ['Annuler', null]] });
    if (!r) return;
    if (r === 'retire') { await session.docs.change('quotidien', l => l.filter(x => x.id !== p.id)); fini(); return annonce('Retiré. Ton journal ne change pas.'); }
    if (creatine && debute === null) { annonce('Dis si tu commences : la balance en dépend.'); continue; }
    if (!p.id && session.docs.lis('quotidien').length >= 12) return annonce('Douze lignes au plus. Retires-en une d\'abord.');
    const neuf = { id: p.id || identifiant('q'), a: p.a, genre: p.genre, q, repas, depuis: creatine && debute ? p.depuis || auj : null };
    await session.docs.change('quotidien', l => p.id ? l.map(x => x.id === p.id ? neuf : x) : [...l, neuf]); fini(); return annonce(p.id ? 'Enregistré.' : 'Ajouté. Note-le d\'un toucher dans Calories.');
  }
}
async function rappelle() {
  const c = champ({ nom: 'Heure', type: 'time', valeur: '08:00', max: 5 }); if (!await feuille({ titre: 'À quelle heure ?', texte: [c.noeud, h('p', { class: 'aide' }, 'Le rappel s\'appellera « À prendre aujourd\'hui ». Il ne dit pas quoi.')], boutons: [['Valider', true], ['Annuler', null]] }) || !/^\d\d:\d\d/.test(c.valeur)) return;
  if (await partageFichier(fichierChaqueJour({ jour: jourDe(), heure: c.valeur.slice(0, 5), titre: 'À prendre aujourd\'hui' }), 'chaque-jour.ics', 'text/calendar')) annonce('Ouvre le fichier « chaque-jour.ics », puis touche « Ajouter ».');
}
