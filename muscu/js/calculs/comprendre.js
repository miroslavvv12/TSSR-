// Comprend une phrase comme « 2 œufs, 80 g de pain complet et une pomme ».
// Un mot non reconnu n'ajoute jamais de calories : il est montré, avec des aliments proches.
import { LISTE_ALIMENTS, LISTE_MOTS, CRU_CUIT } from '../donnees/corrections.js';

export const ALIMENT = new Map(LISTE_ALIMENTS.map(([id, nom, kcal, p, g, l, portion, unite, famille]) => [id, { id, nom, kcal, p, g, l, portion, unite, famille }]));
const CUIT_DE = new Map(CRU_CUIT), CRU_DE = new Map(CRU_CUIT.map(([a, b]) => [b, a]));
export const autreEtat = id => CUIT_DE.has(id) ? { id: CUIT_DE.get(id), etat: 'cru' } : CRU_DE.has(id) ? { id: CRU_DE.get(id), etat: 'cuit' } : null;

export const simplifie = t => t.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, '\'').replace(/\s+/g, ' ').trim();
// Singulier approximatif : suffit pour comparer deux mots.
const racine = m => m.length > 3 ? m.replace(/eaux$/, 'eau').replace(/[sx]$/, '') : m;
const VIDES = new Set(['de', 'du', 'des', 'd', 'l', 'le', 'la', 'les', 'un', 'une', 'a', 'au', 'aux', 'en', 'mon', 'ma', 'mes', 'petit', 'petite', 'gros', 'grosse', 'grand', 'grande', 'bon', 'peu', 'environ', 'encore', 'puis', 'aussi', 'ai', 'mange', 'bu', 'pris', 'j', 'y', 'nature', 'maison']);
const mots = t => simplifie(t).replace(/[^a-z0-9%]+/g, ' ').trim().split(' ').map(racine).filter(m => m && !VIDES.has(m));

const NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, demi: 0.5, demie: 0.5, quart: 0.25, tiers: 1 / 3 };
const N = '(?:\\d+(?:[.,]\\d+)?(?:\\s*/\\s*\\d+)?|' + Object.keys(NOMBRES).join('|') + ')';
// « une demi », « un quart », « une et demie », « cent vingt », « deux cents »
const QTE = new RegExp(`^(?:environ |a peu pres )?(${N})(?:[\\s-]+(?:et[\\s-]+)?(${N})s?)?(?:[\\s-]+(${N})s?)?(?=[\\s'-]|g\\b|k|c|m|l|$)`);
function valeur(t) {
  if (/^\d/.test(t)) { const [a, b] = t.replace(/\s/g, '').split('/'); return b ? Number(a.replace(',', '.')) / Number(b) : Number(a.replace(',', '.')); }
  return NOMBRES[t];
}
function nombre(t) {
  const m = QTE.exec(t); if (!m) return null;
  let v = valeur(m[1]), fin = m[1].length + m.index + (m[0].length - m[0].replace(/^(environ |a peu pres )/, '').length);
  const suites = [m[2], m[3]].filter(Boolean);
  if (!/^\d/.test(m[1])) for (const s of suites) {
    if (/^\d/.test(s)) break;
    const w = valeur(s);
    if (w < 1) v = v === 1 && !new RegExp(`^(?:environ |a peu pres )?une? et `).test(t) ? w : v + w;   // « une demi » = 0,5 ; « une et demie » = 1,5
    else if (w === 100) v *= 100; else if (v >= 20 || v === 100) v += w; else break;
    fin = t.indexOf(s, fin) + s.length; if (t[fin] === 's') fin++;
  } else if (m[2] && valeur(m[2]) < 1 && /^\d+(?:[.,]\d+)?\s+et\s/.test(t)) { v += valeur(m[2]); fin = t.indexOf(m[2], fin) + m[2].length; }
  return { v, reste: t.slice(fin).replace(/^[\s-]+/, '') };
}

// Unités : grammes pour une unité, ou « portion » quand elle dépend de l'aliment.
const UNITES = [
  [/^(?:kilogrammes?|kilos?|kg)\b/, 1000], [/^(?:grammes?|gr?s?)\b/, 1], [/^(?:centilitres?|cl)\b/, 10], [/^(?:millilitres?|ml)\b/, 1], [/^(?:litres?|l)\b(?!')/, 1000],
  [/^(?:cuilleres?|cuil+eres?|cuil\.?|c\.?)[\s.]*a[\s.]*(?:cafes?|c\.?)(?=\s|$)|^cac\b/, 'cafe'], [/^(?:cuilleres?|cuil+eres?|cuil\.?|c\.?)[\s.]*a[\s.]*(?:soupes?|s\.?)(?=\s|$)|^cas\b/, 'soupe'], [/^cuilleres?\b/, 'soupe'],
  [/^tablettes?\b/, 100], [/^verres?\b/, 'verre'], [/^(?:bols?)\b/, 'bol'], [/^(?:assiettes?)\b/, 'assiette'], [/^(?:tasses?|mugs?)\b/, 'tasse'], [/^(?:poignees?)\b/, 'poignee'],
  [/^(?:tranches?|parts?|portions?|pots?|morceaux?|boites?|canettes?|carres?|filets?|paves?|dos(?:es)?|boules?|pieces?|noisettes?|noix(?= de beurre)|sachets?|escalopes?|unites?|grappes?)\b/, 'portion'],
];
const MESURES = {
  cafe: a => a.id === 'huile' ? 5 : a.unite === 'c. à café' ? a.portion : 5,
  soupe: a => a.id === 'huile' ? 10 : a.unite === 'c. à soupe' ? a.portion : 15,
  verre: a => a.unite === 'verre' ? a.portion : 200, bol: a => a.unite.includes('bol') ? a.portion : /Féculents|Légumes/.test(a.famille || '') ? a.portion : 250,
  assiette: a => Math.max(a.portion, 200), tasse: a => a.unite === 'tasse' ? a.portion : 150, poignee: a => a.unite === 'poignée' ? a.portion : 30, portion: a => a.portion,
};
const LIBELLES = { cafe: 'c. à café', soupe: 'c. à soupe', verre: 'verre', bol: 'bol', assiette: 'assiette', tasse: 'tasse', poignee: 'poignée' };
// Tranches connues quand la portion par défaut n'est pas une tranche.
const TRANCHE = { baguette: 20, saucisson: 10, saumon: 40, saumoncuit: 40, pizza: 130, gateau: 80, comte: 20, emmental: 20, camembert: 30, tomate: 20, mozza: 20 };

/* ---- Reconnaître l'aliment ---- */
const INDEX = [];
for (const [mot, id] of Object.entries(LISTE_MOTS)) INDEX.push({ cle: mots(mot).join(' '), id });
for (const a of ALIMENT.values()) INDEX.push({ cle: mots(a.nom.replace(/,.*$/, '')).join(' '), id: a.id, nom: true });
INDEX.sort((a, b) => (a.nom ? 1 : 0) - (b.nom ? 1 : 0));

// Distance entre deux mots, bornée : rattrape une petite faute de frappe ou de dictée.
export function ecart(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let av = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const li = [i]; let mini = i;
    for (let j = 1; j <= b.length; j++) { li[j] = Math.min(av[j] + 1, li[j - 1] + 1, av[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); mini = Math.min(mini, li[j]); }
    if (mini > max) return max + 1;
    av = li;
  }
  return av[b.length];
}
const proche = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && Math.max(a.length, b.length) >= 5 && a[0] === b[0] && ecart(a, b, 1) <= 1) || (a.length >= 8 && b.length >= 8 && ecart(a, b) <= 2);

// perso : aliments créés par l'utilisateur ; ciqual : table complète, si elle est chargée.
function trouve(texte, { perso = [], ciqual = null } = {}) {
  const m = mots(texte), cle = m.join(' ');
  if (!cle) return { proches: [] };
  const p = perso.find(a => mots(a.nom).join(' ') === cle);
  if (p) return { aliment: p };
  const exact = INDEX.find(x => x.cle === cle);
  if (exact) return { aliment: ALIMENT.get(exact.id) };
  const flou = INDEX.find(x => { const c = x.cle.split(' '); return c.length === m.length && c.every((w, i) => proche(w, m[i])); });
  if (flou) return { aliment: ALIMENT.get(flou.id) };
  // Un aliment connu, suivi de précisions sans effet (« pain complet grillé », « poulet rôti ») : reconnu, les mots en trop sont montrés.
  const sans = m.filter(w => !/^(?:grille|roti|cuit|cru|frai|fraiche|chaud|froid|bio|entier|vapeur|poele|rape|noir|blanc|vert|rouge)e?$/.test(w));
  if (sans.length && sans.length < m.length) {
    const dit = m.filter(w => !sans.includes(w)), colore = dit.some(w => /^(?:noir|blanc|vert|rouge)/.test(w));
    const x = INDEX.find(y => y.cle === sans.join(' ')); if (x && !colore) return { aliment: ALIMENT.get(x.id), cru: dit.some(w => /^cru/.test(w)) };
  }
  if (ciqual) { const c = chercheCiqual(texte, ciqual, 6); if (c.length && c[0].score >= 0.99) return { aliment: c[0].aliment }; }
  const tout = cherche(texte, { perso, ciqual, max: 5 });
  return { proches: tout.length ? tout : m.filter(w => w.length > 3).flatMap(w => cherche(w, { perso, ciqual, max: 3 })).slice(0, 5) };
}

/* ---- Table Ciqual ---- */
export const deCiqual = ([code, nom, kcal, p, g, l]) => ({ id: 'cq' + code, nom, kcal, p: Math.max(0, p), g: Math.max(0, g), l: Math.max(0, l), portion: 100, unite: 'portion de 100 g', famille: 'Ciqual', incomplet: p < 0 || g < 0 || l < 0 });
export function prepareCiqual(table) { return table.map(t => ({ t, m: mots(t[1]) })); }
function chercheCiqual(texte, ciqual, max) {
  const q = mots(texte); if (!q.length) return [];
  const r = [];
  for (const { t, m } of ciqual) {
    let n = 0, debut = 0;
    for (const w of q) { const i = m.findIndex(x => x === w || (w.length >= 3 && x.startsWith(w))); if (i < 0) { n = -1; break; } n++; if (i === 0) debut = 1; }
    if (n < 0) continue;
    // Le nom commence par ce qu'on cherche, et peu de mots en trop ; « cuit » et « aliment moyen » passent devant.
    const moyen = /aliment moyen|sans précision/.test(t[1]) ? 0.25 : 0, cuit = /\bcuit|grillé|rôti|poêlé|bouilli/.test(t[1]) ? 0.08 : 0;
    r.push({ score: m.length === q.length && debut ? 1 : 0.4 * debut + 0.3 * q.length / m.length + moyen + cuit, t });
  }
  return r.sort((a, b) => b.score - a.score || a.t[1].length - b.t[1].length).slice(0, max).map(x => ({ score: x.score, aliment: deCiqual(x.t) }));
}
export const parCode = (id, ciqual) => { const x = ciqual?.find(c => 'cq' + c.t[0] === id); return x ? deCiqual(x.t) : null; };

// Recherche libre, pour l'ajout à la main et pour proposer des aliments proches.
export function cherche(texte, { perso = [], ciqual = null, max = 30 } = {}) {
  const q = mots(texte); if (!q.length) return [];
  const note = nom => { const m = mots(nom); let s = 0; for (const w of q) { if (m.includes(w)) s += 3; else if (m.some(x => x.startsWith(w))) s += 2; else if (m.some(x => w.length >= 5 && proche(x, w))) s += 1; else return 0; } return s / q.length - m.length * 0.05 + (m[0]?.startsWith(q[0]) ? 0.5 : 0); };
  const vus = new Set(), r = [];
  for (const a of [...perso, ...ALIMENT.values()]) { const s = note(a.nom); if (s > 0) { r.push({ s: s + 1, a }); vus.add(a.id); } }
  for (const x of INDEX) if (!x.nom && !vus.has(x.id)) { const s = note(x.cle); if (s > 0) { r.push({ s: s + 0.8, a: ALIMENT.get(x.id) }); vus.add(x.id); } }
  const c = ciqual ? chercheCiqual(texte, ciqual, max).map(x => x.aliment) : [];
  return [...r.sort((a, b) => b.s - a.s).map(x => x.a), ...c].slice(0, max);
}

/* ---- La phrase entière ---- */
function decoupe(phrase) {
  // « pain au chocolat et lait » se coupe ; « une et demie » non. « 2,5 » n'est pas une virgule de liste.
  return simplifie(phrase).replace(/(\d),(\d)/g, '$1.$2').replace(/\bet (?:un )?(demie?|quart)\b/g, 'et-$1')
    .replace(/\bc(?:uil)?\.\s*a\b/g, 'c a').split(/[,;\n+]|\.\s|\bet\b(?!-)|\bavec\b|\bplus\b|\bpuis\b/).map(s => s.replace(/et-/g, 'et ').trim()).filter(s => mots(s).length || /\d/.test(s));
}

export function valeurs(a, g) { const f = g / 100, r = x => Math.round(x * f * 10) / 10; return { kcal: r(a.kcal), p: r(a.p), g: r(a.g), l: r(a.l) }; }

// options : { perso, ciqual, cru: {idCuit: true} } — cru : aliments que l'utilisateur compte crus.
export function comprends(phrase, options = {}) {
  return decoupe(phrase).map(morceau => {
    // « une banane et demie » se lit « une et demie banane ».
    morceau = morceau.replace(new RegExp(`^(${N}) (.+?) et (demie?|quart)$`), '$1 et $3 $2');
    const n = nombre(morceau);
    let reste = n ? n.reste : morceau, nb = n ? n.v : null, unite = null;
    const debutUnite = reste.replace(/^(?:bonnes?|grosses?|petites?|petits?|gros|grands?|grandes?) /, '');
    for (const [re, u] of UNITES) {
      const m = re.exec(debutUnite); if (!m) continue;
      const apres = debutUnite.slice(m[0].length).trim();
      // « un filet de poulet », « une noix » : l'unité n'en est une que s'il reste un aliment derrière.
      if (!mots(apres).length || (u === 'portion' && !/^(?:de |d'|du )/.test(apres))) continue;
      unite = { u, mot: m[0] }; reste = apres; break;
    }
    // « 1 demi » tout seul : la bière.
    if (/^(?:un |1 |deux |2 )?demis?$/.test(morceau)) { nb = /deux|2/.test(morceau) ? 2 : 1; reste = 'biere'; }
    const t = trouve(reste, options);
    if (!t.aliment) return { texte: morceau, reconnu: false, proches: t.proches || [], nb, unite: typeof unite?.u === 'number' ? unite.u : null };
    let a = t.aliment, suppose = '';
    const alt = autreEtat(a.id);
    if (alt && alt.etat === 'cuit' && (t.cru || options.cru?.[a.id])) a = ALIMENT.get(alt.id);
    let g;
    if (unite && typeof unite.u === 'number') g = (nb ?? 1) * unite.u;
    else if (unite) {
      const tranche = /^tranche|^part/.test(unite.mot) && a.unite !== 'tranche' && a.unite !== 'part' && TRANCHE[a.id];
      const une = tranche || MESURES[unite.u](a);
      g = (nb ?? 1) * une; suppose = compteDe(nb ?? 1, unite.u === 'portion' ? (tranche ? unite.mot.replace(/s$/, '') : a.unite) : LIBELLES[unite.u]);
    } else {
      // Une baguette entière pèse 250 g ; sans nombre, on compte un morceau.
      const baguette = a.id === 'baguette' && nb !== null && /baguette/.test(reste);
      g = (nb ?? 1) * (baguette ? 250 : a.portion); suppose = compteDe(nb ?? 1, baguette ? 'baguette' : a.unite);
    }
    if (!(g > 0) || g > 20000) return { texte: morceau, reconnu: false, proches: [a], nb, unite: null };
    g = Math.round(g * 10) / 10;
    return { texte: morceau, reconnu: true, aliment: a, q: g, suppose, ...valeurs(a, g) };
  });
}
// « 3 tranches », « 2 c. à café », « ½ pizza entière »
export function compteDe(n, unite) {
  if (n < 2) return `${lisible(n)} ${unite}`;
  const [tete, ...suite] = unite.split(/(?= (?:de|à) )/);
  return `${lisible(n)} ${/^c\./.test(tete) ? tete : tete.split(' ').map(m => /[sx]$/.test(m) ? m : /eau$/.test(m) ? m + 'x' : m + 's').join(' ')}${suite.join('')}`;
}
export const lisible = n => Number.isInteger(n) ? String(n) : Math.abs(n - 1 / 3) < 0.01 ? '1/3' : n === 0.5 ? '½' : n === 0.25 ? '¼' : n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
export const repasDeLHeure = h => h < 10.5 ? 'matin' : h < 15 ? 'midi' : h < 18.5 ? 'gouter' : 'soir';
