// Résumé pour le chirurgien et le kiné : tu vois tout ce qu'il contient avant de le partager.
import { session } from '../../session.js';
import { resume } from '../../calculs/resume.js';
import { pdf } from '../../calculs/pdf.js';
import { ajouteJours } from '../../calculs/semaine.js';
import { enClair } from '../../calculs/dates.js';
import { h, montre, page, bouton, section, choix, annonce } from '../dom.js';
import { contexte } from '../contexte.js';
import { partageFichier } from '../sauvegardes.js';
import { colonnes } from './courbes.js';
import { mesPrises, attente } from '../calories/quotidien.js';
import { nb, pluriel } from '../formats.js';

const COTE = { aucune: null, droite: 'Épaule droite', gauche: 'Épaule gauche', deux: 'Les deux épaules' }, moy = x => x === null ? 'pas encore' : nb(x, 1) + ' par jour';
let jours = 28;
export async function ecran({ retour }) {
  await attente()?.catch(() => {});
  const ctx = contexte(), a = ctx.aujourdhui, e = session.docs.lis('etat'), de0 = ajouteJours(a, 1 - jours), de = de0 < e.creeLe ? e.creeLe : de0;
  const r = resume({ seances: ctx.seances, sorties: session.docs.lis('sorties'), profil: session.docs.lis('profil'), choix: session.docs.lis('choixExos'), complements: mesPrises().map(p => `${p.al.nom.toLowerCase()} ${nb(p.q)} g`.replace(/^./, x => x.toUpperCase())), depuis: e.creeLe, de, a }, ctx), periode = choix({ nom: 'Période', options: [[28, '4 semaines'], [91, '3 mois'], [182, '6 mois']], valeur: jours, change: v => { jours = v; ecran({ retour }); } }), tableau = (tetes, l) => h('table', { class: 'table' }, h('thead', {}, h('tr', {}, ...tetes.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, ...l.map(x => h('tr', {}, ...x.map(y => h('td', {}, y))))));
  montre(page({ titre: 'Résumé médical', retour, actions: [bouton('Partager le PDF', async () => { if (await partageFichier(document1(r), 'resume-epaules.pdf', 'application/pdf')) annonce('Résumé prêt.'); })] },
    h('p', { class: 'chapeau' }, 'Voici exactement ce que contient le fichier. Il n\'est créé que si tu le partages, et il est lisible par la personne qui le reçoit.'), periode.noeud,
    section('Sorties d\'épaule', COTE[r.epaule] ? h('p', { class: 'fort' }, COTE[r.epaule]) : null, h('p', {}, `${pluriel(r.total, 'sortie')} du ${enClair(r.de)} au ${enClair(r.a)}.`), h('p', {}, `7 derniers jours : ${moy(r.tendance.cette)}. 7 jours d'avant : ${moy(r.tendance.avant)}.`), colonnes({ nom: 'Sorties par semaine', genre: 'epaule', donnees: r.semaines.map(x => ({ nom: `du ${enClair(x.de)} au ${enClair(x.a)}`, court: x.de.slice(8) + '/' + x.de.slice(5, 7), y: x.n })), format: y => pluriel(y, 'sortie') })),
    section('Exercices du haut du corps', r.exos.length ? tableau(['Exercice', 'Fois', 'Début', 'Maintenant', 'Sorties'], r.exos.map(x => [x.nom, x.fois, x.debut || '–', x.fin || '–', x.sorties])) : h('p', {}, 'Aucun sur cette période.')),
    r.kine.length ? section('À revoir avec le kiné', h('p', {}, r.kine.join(', ') + '.')) : null, r.autorises.length ? section('Chargent beaucoup l\'épaule, choisis par moi', h('p', {}, r.autorises.join(', ') + '.')) : null,
    r.complements.length ? section('Pris chaque jour', h('p', {}, r.complements.join(', ') + '.')) : null,
    h('p', { class: 'aide' }, 'Ton poids, tes repas et ton prénom n\'y sont pas.')));
}
function document1(r) {
  const d = pdf('Résumé d\'entraînement, épaules'), gris = [90, 105, 108], rouge = [179, 38, 30], petrole = [15, 76, 90], large = d.L - 2 * d.B, titre = t => { d.place(60); d.y -= 14; d.texte(t, { taille: 13, gras: true, couleur: petrole }); d.y -= 20; };
  d.texte('Résumé d\'entraînement, épaules', { taille: 19, gras: true }); d.y -= 20; d.texte(`Du ${enClair(r.de)} au ${enClair(r.a)}${COTE[r.epaule] ? '. ' + COTE[r.epaule] : ''}`, { couleur: gris }); d.y -= 12;
  titre('Sorties d\'épaule'); d.texte(pluriel(r.total, 'sortie') + ' sur la période', { gras: true, taille: 12 }); d.y -= 17; d.texte(`7 derniers jours : ${moy(r.tendance.cette)}.  7 jours d'avant : ${moy(r.tendance.avant)}.`); d.y -= 15; d.texte(`Pendant une séance : ${r.total - r.horsSeance}.  En dehors : ${r.horsSeance}.  Non rentrée tout de suite : ${r.jamais}.`); d.y -= 16;
  // Colonnes par jour.
  const H = 80, max = Math.max(1, ...r.jours.map(j => j.n)), pas = large / r.jours.length; d.place(H + 40); const bas = d.y - H - 6; d.rect(d.B, bas, large, .6, [180, 190, 192]); r.jours.forEach((j, i) => { if (j.n) d.rect(d.B + i * pas + pas * .15, bas, Math.min(14, pas * .7), j.n / max * H, rouge); }); d.y = bas - 12; d.texte(enClair(r.de), { taille: 8.5, couleur: gris }).texte(enClair(r.a), { taille: 8.5, couleur: gris, x: d.B + large, droite: true }); d.y -= 11; d.texte(`Sorties par jour. Colonne la plus haute : ${max}.`, { taille: 8.5, couleur: gris }); d.y -= 10;
  titre('Par semaine'); for (const s of r.semaines) { d.place(15).texte(`Du ${enClair(s.de)} au ${enClair(s.a)}`).texte(pluriel(s.n, 'sortie'), { x: d.B + large, droite: true, gras: s.n > 0 }); d.y -= 15; }
  titre('Exercices du haut du corps'); const X = [d.B, d.B + 235, d.B + 290, d.B + 385, d.B + large];
  if (!r.exos.length) { d.texte('Aucun sur cette période.'); d.y -= 15; } else { ['Exercice', 'Fois', 'Début', 'Maintenant'].forEach((t, i) => d.texte(t, { x: X[i], taille: 9, gras: true, couleur: gris })); d.texte('Sorties', { x: X[4], droite: true, taille: 9, gras: true, couleur: gris }); d.y -= 15; for (const x of r.exos) { d.place(15); [x.nom.length > 44 ? x.nom.slice(0, 43) + '…' : x.nom, String(x.fois), x.debut || '–', x.fin || '–'].forEach((t, i) => d.texte(t, { x: X[i], taille: 9.5 })); d.texte(String(x.sorties), { x: X[4], droite: true, taille: 9.5, gras: x.sorties > 0, couleur: x.sorties ? rouge : undefined }); d.y -= 15; } }
  if (r.kine.length) { titre('Exercices à revoir avec le kiné'); d.paragraphe('Ils ont fait sortir l\'épaule sur deux séances différentes : ' + r.kine.join(', ') + '.'); } if (r.autorises.length) { titre('Exercices qui chargent beaucoup l\'épaule, choisis par moi'); d.paragraphe(r.autorises.join(', ') + '.'); }
  if (r.complements.length) { titre('Pris chaque jour'); d.paragraphe(r.complements.join(', ') + '.'); }
  d.y -= 14; d.paragraphe('Notes prises par la personne elle-même dans son appli d\'entraînement. Ce document n\'est ni un examen ni un avis médical.', { taille: 9, couleur: gris }); return d.fin();
}
