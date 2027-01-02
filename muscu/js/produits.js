// Produit d'un code-barres, demandé à Open Food Facts (base libre, licence ODbL). Seule sortie réseau de l'appli, et seulement si elle est activée.
// Seul le numéro du code part : ni identifiant, ni cookie, ni page d'origine.
const SITE = 'https://world.openfoodfacts.org/api/v2/product/';
export class Introuvable extends Error {}
const n = (v, max) => { const x = typeof v === 'string' ? Number(v) : v; return typeof x === 'number' && x >= 0 && x <= max ? Math.round(x * 10) / 10 : null; };
export async function demande(code) {
  if (!/^\d{8,14}$/.test(code)) throw new TypeError('code'); const c = new AbortController(), fin = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(`${SITE}${code}.json?fields=product_name_fr,product_name,brands,quantity,serving_quantity,nutriments`, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'follow', signal: c.signal });
    if (r.status === 404) throw new Introuvable(); if (!r.ok) throw new Error('réponse ' + r.status); const t = await r.text(); if (t.length > 400000) throw new Error('réponse trop longue'); return lis(JSON.parse(t), code);
  } finally { clearTimeout(fin); }
}
// Tout ce qui vient du réseau est relu champ par champ. Ce qui manque reste vide : rien n'est inventé.
export function lis(d, code) {
  const p = d?.product; if (!p || typeof p !== 'object') throw new Introuvable(); const u = p.nutriments && typeof p.nutriments === 'object' ? p.nutriments : {}, texte = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
  const nom = texte(p.product_name_fr, 90) || texte(p.product_name, 90), marque = texte(p.brands, 60).split(',')[0].trim(), kj = n(u['energy_100g'], 3800), kcal = n(u['energy-kcal_100g'], 900) ?? (kj !== null ? Math.round(kj / 4.184) : null), part = n(p.serving_quantity, 2000);
  return { code, nom: [nom, marque && !nom.toLowerCase().includes(marque.toLowerCase()) ? marque : ''].filter(Boolean).join(', '), kcal, p: n(u.proteins_100g, 100), g: n(u.carbohydrates_100g, 100), l: n(u.fat_100g, 100), portion: part && part >= 1 ? part : 100, unite: part && part >= 1 ? 'portion' : 'portion de 100 g' };
}
