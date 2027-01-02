// Distance au GPS, et lecture d'un fichier GPX. Les positions servent au calcul puis disparaissent : seule la distance est gardée.
const RAYON = 6371008.8, rad = x => x * Math.PI / 180;
export function metres(a, b) {
  const p = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * RAYON * Math.asin(Math.min(1, Math.sqrt(p)));
}
// Plus vite que ça, c'est une erreur du GPS (mètres par seconde).
const MAXI = { course: 8, velo: 25 }, PRECIS = 35, TROU = 25000;

export const neuve = () => ({ m: 0, trou: 0, la: null, faux: 0, recents: [] });
// p : { lat, lon, precision, quand }. Un point trop imprécis est ignoré, et un petit écart attend le point suivant : sans cela, le tremblement du GPS ajoute de la distance à l'arrêt.
export function ajoute(t, p, sport) {
  if (!(p.precision <= PRECIS)) return t; if (!t.la) { t.la = p; return t; }
  const dt = p.quand - t.la.quand, d = metres(t.la, p); if (dt <= 0) return t;
  if (d / dt * 1000 > MAXI[sport]) { if (++t.faux >= 4) { t.la = p; t.faux = 0; } return t; }
  t.faux = 0; if (d < Math.max(12, p.precision)) { if (dt > 60000) t.la = { ...t.la, quand: p.quand - 1000 }; return t; }
  t.m += d; if (dt > TROU && d / dt * 1000 > .7) t.trou += dt;
  t.la = p; t.recents.push([p.quand, t.m]); while (t.recents.length > 2 && p.quand - t.recents[0][0] > 60000) t.recents.shift();
  return t;
}
// Vitesse de la dernière minute, en mètres par seconde, ou null.
export function vitesseRecente(t, maintenant) { const a = t.recents[0], b = t.recents.at(-1); return !a || b[0] - a[0] < 15000 || maintenant - b[0] > 20000 ? null : (b[1] - a[1]) / (b[0] - a[0]) * 1000; }

export class PasLisible extends Error {}
// Fichier GPX d'un compteur ou d'une autre appli : distance, temps en mouvement, dénivelé, fréquence cardiaque moyenne.
export function lisGpx(texte) {
  if (typeof texte !== 'string' || !/<gpx[\s>]/i.test(texte.slice(0, 5000))) throw new PasLisible('Ce n\'est pas un fichier GPX.');
  const morceaux = texte.split(/<trkpt\b/i).slice(1); if (morceaux.length < 2) throw new PasLisible('Ce fichier ne contient pas de parcours enregistré.'); if (morceaux.length > 400000) throw new PasLisible('Ce fichier est trop gros.');
  const lu = (m, f) => { const x = f.exec(m); return x ? Number(x[1]) : null; }, pts = [];
  for (const m of morceaux) {
    const fin = m.indexOf('>'), tete = m.slice(0, fin), corps = m.slice(fin + 1, fin + 1500), lat = lu(tete, /\blat\s*=\s*["'](-?[\d.]+)["']/), lon = lu(tete, /\blon\s*=\s*["'](-?[\d.]+)["']/), q = /<time>([^<]{10,40})<\/time>/i.exec(corps);
    if (lat === null || lon === null || !(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) continue;
    pts.push({ lat, lon, ele: lu(corps, /<ele>\s*(-?[\d.]+)/i), quand: q ? Date.parse(q[1]) : NaN, fc: lu(corps, /<(?:[\w-]+:)?hr>\s*(\d+)/i) });
  }
  if (pts.length < 2) throw new PasLisible('Ce fichier ne contient pas de parcours enregistré.');
  const heure = pts.every(p => p.quand > 0); let m = 0, ms = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = metres(pts[i - 1], pts[i]), dt = heure ? pts[i].quand - pts[i - 1].quand : 0; if (heure && (dt < 0 || dt > 0 && d / dt * 1000 > 40)) continue;
    m += d; if (dt > 0 && d / dt * 1000 >= .5) ms += dt;   // à l'arrêt, le temps ne compte pas
  }
  const fc = pts.filter(p => p.fc > 30 && p.fc < 250), type = /<type>\s*([^<]{1,40})/i.exec(texte.slice(0, 20000))?.[1]?.toLowerCase() || '';
  return { km: Math.round(m / 10) / 100, s: heure && ms > 0 ? Math.round(ms / 1000) : null, deniv: montee(pts.map(p => p.ele)), debut: heure ? pts[0].quand : null, fc: fc.length > pts.length / 2 ? Math.round(fc.reduce((t, p) => t + p.fc, 0) / fc.length) : null,
    sport: /bik|cycl|ride|velo|vélo/.test(type) ? 'velo' : /run|course|walk/.test(type) ? 'course' : null };
}
// Dénivelé positif : altitudes lissées, et une montée ne compte qu'à partir de 3 mètres, sinon le bruit du capteur s'additionne.
export function montee(l) {
  if (l.filter(x => x !== null).length < l.length * .9 || l.length < 5) return null;
  const a = l.map((x, i) => x ?? l[i - 1] ?? 0), lisse = a.map((_, i) => { const v = a.slice(Math.max(0, i - 2), i + 3); return v.reduce((t, x) => t + x, 0) / v.length; }); let t = 0, bas = lisse[0], haut = lisse[0];
  for (const x of lisse) { if (x > haut) haut = x; else if (haut - x > 3) { if (haut - bas > 3) t += haut - bas; bas = haut = x; } if (x < bas) bas = haut = x; }
  return Math.round(t + (haut - bas > 3 ? haut - bas : 0));
}
