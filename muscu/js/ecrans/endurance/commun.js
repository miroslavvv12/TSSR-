// Ce que partagent les écrans de course et de vélo.
import { session } from '../../session.js';
import { GENRES, ETAPES, SPORTS, FORTES } from '../../donnees/endurance.js';
import { sortiesDe, conseil, duree, forte, etapes, vitesse, allure } from '../../calculs/endurance.js';
import { chargeRecente } from '../../calculs/seances.js';
import { h } from '../dom.js';
import { nb, minutes, chrono } from '../formats.js';

export const lis = () => session.docs.lis('endurance');
export const change = f => session.docs.change('endurance', f);
export const conseilPour = (sport, ctx) => conseil({ sport, sorties: sortiesDe(ctx.seances, sport), reglages: lis()[sport], aujourdhui: ctx.aujourdhui, jambes: chargeRecente(ctx.seances, ['cuisses', 'ischios', 'fessiers', 'mollets'], ctx).length > 0 });
export const titreDe = (sport, r) => r.genre === 'debut' ? r.palier ? 'Course et marche' : 'Marche rapide' : GENRES[sport][r.genre].n;

// 90 : « 1 min 30 ». 45 : « 45 s ».
export const temps = s => s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : minutes(s / 60);
export const km = x => nb(x, x < 100 ? 2 : 0) + ' km';
// La vitesse se dit en temps par kilomètre à pied, en kilomètres par heure à vélo.
export const rythme = (x, sport) => !x.km ? null : sport === 'course' ? chrono(allure(x) * 1000) + ' /km' : nb(vitesse(x), 1) + ' km/h';
export function resume(sport, r) {
  const l = etapes(sport, r), d = duree(l), f = forte(l);
  return [d === null ? 'Sans durée fixée' : minutes(d / 60), f && r.genre !== 'debut' ? `dont ${temps(f)} ${({ vite: 'vite', soutenu: 'soutenues', monte: 'de montée' })[GENRES[sport][r.genre].fort[0]]}` : f ? `dont ${temps(f)} de course` : null].filter(Boolean).join(', ');
}
// Les étapes en une phrase par groupe : « 8 fois : cours 1 min, marche 2 min ».
export function phrases(sport, r) {
  const E = ETAPES[sport], G = GENRES[sport][r.genre], l = etapes(sport, r), un = x => `${E[x.g][0]}, ${temps(x.s)}`;
  if (r.genre === 'debut') { if (!r.palier) return ['Marche d\'un bon pas, 30 min']; const c = l.find(x => x.g === 'cours'), m = l.find((x, i) => i && x.g === 'marche'), n = c.sur; return ['Marche pour t\'échauffer, 5 min', n > 1 ? `${n} fois : cours ${temps(c.s)}, marche ${temps(m.s)}` : `Cours ${temps(c.s)}`, 'Marche pour finir, 5 min']; }
  if (G.libre) return ['Le temps qui passe, sans étape.']; if (G.minutes) return [un(l[0])];
  const serie = `${r.fois} fois : ${E[G.fort[0]][0].toLowerCase()} ${temps(r.fort)}, ${E[G.doux[0]][0].toLowerCase()} ${temps(r.doux)}`;
  return [un(l[0]), ...(G.blocs > 1 ? [serie, `Roule facile, ${temps(G.entre)}`, 'Encore ' + serie] : [serie]), un(l.at(-1))];
}

// La séance en une bande : une étape par bloc, les efforts plus hauts. fait : part déjà passée.
const NS = 'http://www.w3.org/2000/svg';
export function bande(l, { curseur = false } = {}) {
  const total = duree(l), svg = document.createElementNS(NS, 'svg'); if (!total || l.length < 2 && !curseur) return null;
  const pose = a => { const e = document.createElementNS(NS, 'rect'); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
  for (const [k, v] of Object.entries({ viewBox: '0 0 300 30', preserveAspectRatio: 'none', class: 'bande-etapes', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  let x = 0; for (const e of l) { const w = e.s / total * 300, f = FORTES.includes(e.g); pose({ x: x + .4, y: f ? 0 : 14, width: Math.max(.6, w - .8), height: f ? 30 : 16, rx: 1, class: f ? 'b-fort' : 'b-doux' }); x += w; }
  if (curseur) { const c = pose({ x: 0, y: 0, width: 300, height: 30, class: 'b-reste' }); svg.avance = p => { c.setAttribute('x', p * 300); c.setAttribute('width', (1 - p) * 300); }; }
  return svg;
}
export const sousTitre = x => [x.km ? km(x.km) : null, chrono(x.s * 1000)].filter(Boolean).join(' · ');
export const exoDe = (sport, dehors) => SPORTS[sport].exos[dehors ? 0 : 1];
export const pleinAir = id => id === 'courir' || id === 'veloroute';
// La voix de l'iPhone, si elle est demandée et disponible. Une voix présente dans l'appareil d'abord : rien ne part vers un serveur.
export function dit(t) { try { if (!('speechSynthesis' in window)) return false; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.voice = speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith('fr')) || null; speechSynthesis.speak(u); return true; } catch { return false; } }
export const note = (...t) => h('p', { class: 'aide' }, ...t);
