// Conversions entre textes et suites d'octets.
const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true });

export const utf8 = t => enc.encode(t);
export const texte = o => dec.decode(o);
export const hasard = n => crypto.getRandomValues(new Uint8Array(n));
export const efface = (...tableaux) => { for (const t of tableaux) if (t) t.fill(0); };

export function colle(...morceaux) {
  const r = new Uint8Array(morceaux.reduce((n, m) => n + m.length, 0));
  let i = 0;
  for (const m of morceaux) { r.set(m, i); i += m.length; }
  return r;
}

export function enBase64(octets) {
  let s = '';
  for (let i = 0; i < octets.length; i += 8192) s += String.fromCharCode(...octets.subarray(i, i + 8192));
  return btoa(s);
}

export function deBase64(t) {
  if (typeof t !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(t)) throw new Error('base64 invalide');
  return Uint8Array.from(atob(t), c => c.charCodeAt(0));
}

// Alphabet sans I, L, O ni U : rien ne se confond quand on recopie la clé à la main.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function enBase32(octets) {
  let bits = 0, valeur = 0, s = '';
  for (const o of octets) {
    valeur = (valeur << 8) | o; bits += 8;
    while (bits >= 5) { bits -= 5; s += ALPHABET[(valeur >>> bits) & 31]; }
    valeur &= (1 << bits) - 1;
  }
  return bits ? s + ALPHABET[(valeur << (5 - bits)) & 31] : s;
}

// Renvoie null si le texte contient un caractère impossible.
export function deBase32(t) {
  const propre = t.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  const r = [];
  let bits = 0, valeur = 0;
  for (const c of propre) {
    const v = ALPHABET.indexOf(c);
    if (v < 0) return null;
    valeur = (valeur << 5) | v; bits += 5;
    if (bits >= 8) { bits -= 8; r.push((valeur >>> bits) & 255); }
    valeur &= (1 << bits) - 1;
  }
  return Uint8Array.from(r);
}

export const parGroupes = (t, n = 4) => t.match(new RegExp(`.{1,${n}}`, 'g')).join('-');
