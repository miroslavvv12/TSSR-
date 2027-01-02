// Toutes les séries dans un fichier CSV : une ligne par série, lisible par Numbers et Excel en français.
import { exo } from './tirage.js';
import { jourSeance } from './seances.js';

const AVIS = { facile: 'Facile', bien: 'Bien', dur: 'Dur' };
// Un texte qui commence par = + - @ serait pris pour une formule par le tableur : une apostrophe l'en empêche.
const texte = t => { const x = String(t).replace(/[\r\n\t]+/g, ' '), y = /^[=+\-@]/.test(x) ? '\'' + x : x; return /[";]/.test(y) ? '"' + y.replace(/"/g, '""') + '"' : y; };
const chiffre = x => x === null || x === undefined ? '' : String(x).replace('.', ',');
export function tableur(seances, ctx) {
  const l = [['Date', 'Séance', 'Exercice', 'Série', 'Charge (kg)', 'Répétitions', 'Secondes', 'Ressenti', 'Note', 'Distance (km)', 'Dénivelé (m)']];
  for (const s of seances) for (const x of s.exos) x.series.forEach((z, i) => l.push([jourSeance(s), texte(s.nom || ''), texte(exo(x.id, ctx)?.n || 'Exercice supprimé'), i + 1, chiffre(z.kg), chiffre(z.r), chiffre(z.s), AVIS[x.avis] || '', texte(s.note || ''), i ? '' : chiffre(s.endurance?.km), i ? '' : chiffre(s.endurance?.deniv)]));
  return '\ufeff' + l.map(c => c.join(';')).join('\r\n') + '\r\n';
}
