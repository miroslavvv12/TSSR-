// La semaine : relie les jours du calendrier aux numéros de jours de proposeSuite(), et explique chaque conseil.
import { MUSCLES, DU_HAUT, AIDE } from '../donnees/donnees.js';
import { jourDe, joursEntre } from './dates.js';
import { musclesTravailles, solideFaite, jourSeance, dureeSeance } from './seances.js';
import { planifie, avecSolidite } from './suite.js';
import { repartis, REPARTITIONS } from './repartition.js';

const date = j => new Date(+j.slice(0, 4), +j.slice(5, 7) - 1, +j.slice(8, 10), 12);
export const ajouteJours = (j, n) => { const d = date(j); d.setDate(d.getDate() + n); return jourDe(d); };
export const lundiDe = j => ajouteJours(j, -((date(j).getDay() + 6) % 7));
export const nomJour = (j, court = false) => date(j).toLocaleDateString('fr-FR', { weekday: court ? 'short' : 'long' });
export const jourCourt = j => date(j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const heureDe = h => h ? (+h.slice(0, 2) + h.slice(3) / 60) / 24 : 0.5;
// 1 = lundi 0 h, 1.5 = lundi midi. Les heures comptent : 48 h, c'est 48 h.
const numero = (lundi, jour, heure) => 1 + joursEntre(lundi, jour) + heure;
const numeroSeance = (lundi, s) => { const d = new Date(s.debut); return numero(lundi, jourDe(d), (d.getHours() + d.getMinutes() / 60) / 24); };

export const faitesPour = (seances, lundi, ctx) => seances.map(s => ({ jour: numeroSeance(lundi, s), muscles: musclesTravailles(s, ctx), solidite: solideFaite(s) })).filter(s => s.muscles.length || s.solidite);

// Le haut du corps est en pause pour aujourd'hui quand l'épaule est sortie deux fois dans la même séance.
// repartition : « auto », ou un découpage de repartition.js, suivi dans l'ordre.
export function propose({ seances, creneaux, ctx, aujourdhui, espacer, solidite, pause = false, repartition = 'auto' }) {
  const lundi = lundiDe(aujourdhui), recentes = seances.filter(s => joursEntre(jourSeance(s), aujourdhui) <= 21);
  const faites = faitesPour(recentes, lundi, ctx);
  const parJour = new Map();
  const aVenir = creneaux.filter(c => c.jour >= aujourdhui).sort((a, b) => (a.jour + (a.heure || '12')).localeCompare(b.jour + (b.heure || '12'))).map(c => {
    // Deux séances le même jour sans heure : la seconde est placée plus tard dans la journée.
    const n = parJour.get(c.jour) || 0; parJour.set(c.jour, n + 1);
    const j = numero(lundi, c.jour, heureDe(c.heure) + (c.heure ? 0 : n * 0.25));
    return { ...c, num: arrondiJour(j, faites) };
  });
  for (const c of aVenir) if (c.sport) c.muscles = ['cardio'];
  const verrouilles = aVenir.filter(c => c.muscles).map(c => ({ jour: c.num, muscles: c.muscles })), libres = aVenir.filter(c => !c.muscles).map(c => c.num);
  // Au-delà de dimanche, c'est la semaine suivante : on la calcule à part, avec ses propres règles de tour du corps.
  const groupes = [libres.filter(n => n < 8), libres.filter(n => n >= 8)], plan = [];
  if (REPARTITIONS[repartition]?.tours) plan.push(...repartis(repartition, [...faites, ...verrouilles], libres).map(p => { const m = p.muscles.filter(x => !pause || !DU_HAUT.includes(x)); return m.length ? { ...p, muscles: m } : { ...p, tour: null, muscles: ['cardio'] }; }));
  else groupes.forEach((g, i) => { if (g.length) plan.push(...planifie([...faites, ...plan.map(p => ({ jour: p.jour, muscles: p.muscles }))], g, { verrouilles, debut: i ? 8 : 1, espacer, pause })); });
  const tout = aVenir.map(c => ({ ...c, tour: c.muscles ? null : plan.find(p => p.jour === c.num)?.tour || null, jourCal: c.jour, jour: c.num, muscles: c.muscles || plan.find(p => p.jour === c.num)?.muscles || ['cardio'], verrou: !!c.muscles }));
  const avec = avecSolidite(faites, tout.map(({ jour, muscles, id }) => ({ jour, muscles, id })), { debut: 1, pause, actif: solidite });
  return tout.map(c => ({ id: c.id, jour: c.jourCal, heure: c.heure, duree: c.duree, muscles: c.muscles, sport: c.sport || null, verrou: c.verrou, tour: c.tour, solidite: !!avec.find(a => a.id === c.id)?.solidite, raison: raison(c, [...faites, ...tout.filter(x => x.jour < c.jour)]) }));
}
// Une séance prévue « même heure, deux jours plus tard » peut démarrer 20 minutes plus tôt : on compte alors 48 h quand même.
function arrondiJour(j, faites) {
  for (const f of faites) { const e = j - f.jour - 2; if (e < 0 && e > -0.125) return f.jour + 2; }
  return j;
}

export const noms = l => { const t = l.map((m, i) => i ? MUSCLES[m].toLowerCase() : MUSCLES[m]); return t.length < 2 ? t.join('') : t.slice(0, -1).join(', ') + ' et ' + t.at(-1); };
function raison(c, avant) {
  if (c.verrou || c.sport) return 'Choisi par toi.';
  const dernier = m => { const d = avant.filter(a => a.muscles.includes(m)).map(a => a.jour); return d.length ? c.jour - Math.max(...d) : null; };
  const veille = avant.filter(a => c.jour - a.jour < 2).flatMap(a => a.muscles).filter((m, i, t) => m !== 'cardio' && t.indexOf(m) === i);
  const recup = veille.length ? ` ${noms(veille.slice(0, 2))} ${veille.slice(0, 2).length > 1 || ['pecs', 'epaules', 'biceps', 'triceps', 'abdos', 'fessiers', 'cuisses', 'ischios', 'mollets', 'avantbras'].includes(veille[0]) ? 'récupèrent' : 'récupère'}.` : '';
  if (c.muscles.length === 1 && c.muscles[0] === 'cardio') return `Tes muscles ont besoin de repos : du cardio tranquille.${recup}`;
  if (c.tour) return c.tour === 'Corps entier' ? 'Un exercice ou plus pour chaque grand muscle, comme tu l\'as choisi.' : `${noms(c.muscles)}, comme tu l'as choisi.`;
  const tete = c.muscles.slice(0, 2), ages = tete.map(dernier);
  const debut = c.jour < 8 ? 1 : 8;
  if (ages.every(a => a === null)) return `${noms(tete)} : pas encore travaillés.${recup}`.replace('Dos : pas encore travaillés', 'Dos : pas encore travaillé');
  if (ages.every(a => a === null || c.jour - a < debut)) return `${noms(tete)} : pas travaillés cette semaine.${recup}`;
  return `${noms(tete)} : au repos depuis au moins 2 jours.${recup}`;
}

// Durée habituelle : médiane des 5 dernières séances, arrondie à 5 minutes, sinon 60.
export function dureeHabituelle(seances) {
  const d = seances.filter(s => !s.endurance).slice(-5).map(s => dureeSeance(s) / 60000).filter(m => m >= 10).sort((a, b) => a - b);
  return d.length < 2 ? 60 : Math.min(120, Math.max(15, Math.round(d[Math.floor(d.length / 2)] / 5) * 5));
}
// Combien de séances prévoir sans jours choisis : comme la semaine dernière, sinon 3.
export function frequenceParDefaut(seances, aujourdhui) {
  const l = ajouteJours(lundiDe(aujourdhui), -7), n = seances.filter(s => { const j = jourSeance(s); return !s.endurance && j >= l && j < ajouteJours(l, 7); }).length;
  return n || 3;
}
// Jours répartis sur ce qui reste de la semaine, aujourd'hui compris si rien n'a encore été fait.
export function creneauxParDefaut(frequence, seances, aujourdhui) {
  const lundi = lundiDe(aujourdhui), faites = seances.filter(s => jourSeance(s) >= lundi), jours = new Set(faites.map(jourSeance));
  // Courir ou rouler occupe la journée, mais ne remplace pas une séance de muscu dans le compte.
  const restantes = Math.max(1, frequence - faites.filter(s => !s.endurance).length), libres = Array.from({ length: 7 }, (_, i) => ajouteJours(lundi, i)).filter(j => j >= aujourdhui && !jours.has(j));
  if (!libres.length) return [{ id: 'auto0', jour: ajouteJours(aujourdhui, 1), heure: null, duree: null, muscles: null }];
  const n = Math.min(restantes, libres.length);
  return Array.from({ length: n }, (_, i) => ({ id: 'auto' + i, jour: libres[Math.floor(i * libres.length / n)], heure: null, duree: null, muscles: null }));
}
export const duHaut = muscles => muscles.some(m => DU_HAUT.includes(m));
export { AIDE };
