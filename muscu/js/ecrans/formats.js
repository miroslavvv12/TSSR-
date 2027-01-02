// Petites mises en forme, les mêmes partout.
import { joursEntre, jourDe } from '../calculs/dates.js';
import { jourCourt, nomJour } from '../calculs/semaine.js';
const deux = n => String(n).padStart(2, '0');
export const nb = (x, d = 2) => x.toLocaleString('fr-FR', { maximumFractionDigits: d });
// 754000 ms : « 12:34 », et « 1:02:05 » au-delà d'une heure.
export function chrono(ms) { const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60), hh = Math.floor(m / 60); return hh ? `${hh}:${deux(m % 60)}:${deux(s % 60)}` : `${m}:${deux(s % 60)}`; }
export const rebours = ms => chrono(Math.ceil(ms / 1000) * 1000);
export function minutes(m) { m = Math.round(m); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + deux(m % 60) : ''); }
export const secondes = s => s < 90 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + deux(s % 60) : '');
export const kilos = x => nb(x) + ' kg';
// La charge, ou « sans lest » pour un exercice lesté fait sans disque.
const charge = (kg, e) => e?.lest && !kg ? 'Sans lest' : kilos(kg);
// Une série : « 10 kg × 15 », « 15 fois », « 30 s », « 12 min ».
export const serie = (x, e) => e?.m === 'temps' ? minutes((x.s || 0) / 60) : e?.m === 'iso' ? 'fait' : [x.kg !== null && x.kg !== undefined ? charge(x.kg, e) : '', x.r !== null && x.r !== undefined ? (x.kg !== null && x.kg !== undefined ? x.r : x.r + ' fois') : x.s !== null && x.s !== undefined ? x.s + ' s' : ''].filter(Boolean).join(' × ');
// Toutes les séries en une ligne : « 10 kg × 15, 15 » quand la charge ne change pas.
export function series(l, e) {
  if (!l.length) return ''; if (e?.m === 'iso') return l.length + (l.length > 1 ? ' blocs' : ' bloc'); if (e?.m === 'temps') return minutes(l.reduce((t, x) => t + (x.s || 0), 0) / 60);
  return l.every(x => x.kg === l[0].kg) ? [l[0].kg !== null && l[0].kg !== undefined ? charge(l[0].kg, e) + ' × ' : '', l.map(x => x.r ?? x.s + ' s').join(', '), l[0].kg === null && l[0].r !== null ? ' fois' : ''].join('') : l.map(x => serie(x, e)).join(', ');
}
// Ce qui est prévu : « 2 × 15 · 10 kg ».
export function prevu(p, e, conseil) {
  if (e.m === 'temps') return p.minutes + ' min'; if (e.m === 'iso') return `${e.blocs.length} blocs de 5 × 10 s`;
  return `${p.series} × ${p.r ?? conseil.r ?? (p.s ?? conseil.s) + ' s'}${e.cote ? ' ' + e.cote : ''}${conseil.kg !== null ? ' · ' + charge(p.kg ?? conseil.kg, e).replace('S', 's') : ''}`;
}
export function ilYA(jour, auj = jourDe()) { const n = joursEntre(jour, auj); return n <= 0 ? 'aujourd\'hui' : n === 1 ? 'hier' : n < 14 ? `il y a ${n} jours` : n < 60 ? `il y a ${Math.round(n / 7)} semaines` : `il y a ${Math.round(n / 30.4)} mois`; }
export function quand(jour, auj = jourDe()) { const n = joursEntre(auj, jour); return n === 0 ? 'Aujourd\'hui' : n === 1 ? 'Demain' : n === -1 ? 'Hier' : n > 1 && n < 7 ? maj(nomJour(jour)) : maj(jourCourt(jour)); }
export const maj = t => t.charAt(0).toUpperCase() + t.slice(1);
export const heure = ms => { const d = new Date(ms); return `${d.getHours()} h ${deux(d.getMinutes())}`; };
export const heureTexte = t => t ? `${+t.slice(0, 2)} h${t.slice(3) === '00' ? '' : ' ' + t.slice(3)}` : '';
export const pluriel = (n, mot, plusieurs = mot + 's') => `${nb(n)} ${n > 1 ? plusieurs : mot}`;
