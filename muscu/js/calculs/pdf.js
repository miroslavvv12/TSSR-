// Fabrique un PDF simple : textes, traits et rectangles. Assez pour un résumé d'une ou deux pages, sans aucune bibliothèque.
const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, ...Array(10).fill(556), 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const PLUS = { '€': 128, '‚': 130, '…': 133, 'Œ': 140, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, 'œ': 156 };
// Un caractère inconnu de la police devient « ? » : le fichier reste toujours lisible.
const code = c => { const n = c.codePointAt(0); return PLUS[c] ?? (n === 0x202f || n === 0xa0 ? 32 : n >= 32 && n < 256 && !(n > 126 && n < 160) ? n : 63); };
export const largeur = (t, taille, gras = false) => [...t].reduce((s, c) => { const b = c.normalize('NFD')[0].charCodeAt(0); return s + (W[b - 32] ?? 556); }, 0) / 1000 * taille * (gras ? 1.07 : 1);
const chaine = t => '(' + [...t].map(c => { const n = code(c); return n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : n > 126 ? '\\' + n.toString(8).padStart(3, '0') : String.fromCharCode(n); }).join('') + ')';
export function pdf(titre) {
  const pages = []; let p = null, y = 0; const B = 52, H = 842, L = 595, n = x => Math.round(x * 100) / 100, rvb = c => c.map(x => n(x / 255)).join(' ');
  const o = {
    get y() { return y; }, set y(v) { y = v; }, L, B,
    page() { p = []; pages.push(p); y = H - 56; return o; },
    place(h) { if (y - h < 56) o.page(); return o; },
    texte(t, { x = B, taille = 10.5, gras = false, couleur = [20, 30, 32], droite = false } = {}) { const px = droite ? x - largeur(t, taille, gras) : x; p.push(`BT /${gras ? 'G' : 'N'} ${taille} Tf ${rvb(couleur)} rg ${n(px)} ${n(y)} Td ${chaine(t)} Tj ET`); return o; },
    paragraphe(t, { large = L - 2 * B, taille = 10.5, inter = 1.4, ...r } = {}) { let l = ''; const sort = () => { o.place(taille * inter).texte(l, { taille, ...r }); y -= taille * inter; }; for (const m of t.split(' ')) { if (l && largeur(l + ' ' + m, taille, r.gras) > large) { sort(); l = m; } else l = l ? l + ' ' + m : m; } if (l) sort(); return o; },
    rect(x, yy, l, h, c) { p.push(`${rvb(c)} rg ${n(x)} ${n(yy)} ${n(l)} ${n(h)} re f`); return o; },
    fin() {
      const objets = ['<< /Type /Catalog /Pages 2 0 R /Lang (fr-FR) >>', `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>', `<< /Title ${chaine(titre)} >>`];
      pages.forEach((c, i) => { const s = [...c, `BT /N 8.5 Tf 0.4 0.46 0.47 rg ${B} 30 Td ${chaine(`Page ${i + 1} sur ${pages.length}`)} Tj ET`].join('\n'); objets.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${L} ${H}] /Resources << /Font << /N 3 0 R /G 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`); });
      let t = '%PDF-1.4\n'; const places = objets.map((b, i) => { const d = t.length; t += `${i + 1} 0 obj\n${b}\nendobj\n`; return d; }), x = t.length;
      t += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${places.map(d => String(d).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objets.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF`; return Uint8Array.from(t, c => c.charCodeAt(0));
    },
  };
  return o.page();
}
