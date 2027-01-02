// Régler une charge, des répétitions ou une durée, pendant la séance et avant de la démarrer.
import { nombreSaisi } from '../../calculs/dates.js';
import { h, icone, feuille, champ, annonce } from '../dom.js';
import { nb } from '../formats.js';
import { disques } from '../../calculs/force.js';

// « Par côté : 2 × 25 + 1,25 · barre 20 kg ». Court : la séance tient sur un écran.
export function disquesDe(kg, e) {
  const d = disques(kg, e.barre); if (!d) return `Moins lourd que la barre vide (${nb(e.barre)} kg)`;
  return (d.cote.length ? `Par côté : ${[...new Set(d.cote)].map(x => { const n = d.cote.filter(y => y === x).length; return (n > 1 ? n + ' × ' : '') + nb(x); }).join(' + ')} · barre ${nb(e.barre)} kg` : `Barre vide, ${nb(e.barre)} kg`) + (d.reste ? `. Il manque ${nb(d.reste)} kg` : '');
}

// Gros boutons − et +. Un appui long fait défiler ; toucher le chiffre permet de le taper.
export function reglette(nom, valeur, { pas, min, max, unite = '', change }) {
  let v = valeur ?? 0; const aff = h('button', { type: 'button', class: 'nb', 'aria-label': `${nom} : ${nb(v)} ${unite}. Taper un chiffre`, onclick: async () => { const c = champ({ nom, mode: 'decimal', valeur: nb(v).replace(/\s/g, ''), max: 6, unite }); setTimeout(() => c.saisie.select(), 60); if (!await feuille({ titre: nom, texte: [c.noeud], boutons: [['Valider', true], ['Annuler', null]] })) return; const y = nombreSaisi(c.valeur); if (y === null || y < min || y > max) return annonce(`Entre ${nb(min)} et ${nb(max)}.`); pose(unite === 'kg' ? Math.round(y * 100) / 100 : Math.round(y)); } }), ecrit = () => { aff.replaceChildren(h('b', {}, nb(v)), unite && h('small', {}, unite)); };
  const pose = y => { v = Math.min(max, Math.max(min, Math.round(y * 100) / 100)); change(v); ecrit(); };
  const b = (sens, ic, t2) => { const q = h('button', { type: 'button', 'aria-label': `${nom} : ${t2}` }, icone(ic)); let tiens = null, long = false; const fin = () => { clearTimeout(tiens); clearInterval(tiens); tiens = null; };
    q.addEventListener('pointerdown', () => { long = false; tiens = setTimeout(() => { long = true; tiens = setInterval(() => pose(v + sens * pas), 110); }, 450); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) q.addEventListener(k, fin); q.addEventListener('contextmenu', ev => ev.preventDefault()); q.addEventListener('click', () => { if (!long) pose(v + sens * pas); long = false; }); return q; };
  ecrit(); return h('div', { class: 's-champ' }, h('span', { class: 's-nom-champ' }, nom), h('div', {}, b(-1, 'moins', 'moins'), aff, b(1, 'plus', 'plus')));
}
