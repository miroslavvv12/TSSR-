/* Accessibilité de la page affichée : nom de chaque commande, étiquette de chaque champ, contraste du texte, ordre des titres, identifiants. Renvoie [contrôles, problèmes]. */
(() => {
  const mal = [], sec = [...document.querySelectorAll('.pane .wrap>section')].find(x => !x.hidden) || document.body; let n = 0;
  const vu = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > .05; };
  const ou = e => { const c = []; for (let x = e; x && c.length < 3; x = x.parentElement) { c.unshift(x.id ? '#' + x.id : x.tagName.toLowerCase() + (typeof x.className === 'string' && x.className ? '.' + x.className.split(' ')[0] : '')); if (x.id) break; } return c.join('>'); };
  const texte = e => (e.textContent || '').trim();
  const nom = e => { const l = e.getAttribute('aria-labelledby'); return (l && l.split(' ').map(i => texte(document.getElementById(i) || e)).join(' ').trim()) || e.getAttribute('aria-label') || texte(e) || e.title || [...e.querySelectorAll('img[alt],svg title')].map(x => x.alt || texte(x)).join(''); };
  const R = [document.querySelector('#side,.side'), document.querySelector('.top'), sec].filter(Boolean), tous = s => R.flatMap(r => [...r.querySelectorAll(s)]).filter(vu);
  for (const b of tous('button,a[href],[role=button],summary')) { if (b.closest('[aria-hidden=true]')) continue; n++; if (!nom(b)) mal.push('commande sans nom : ' + ou(b)); }
  for (const i of tous('input:not([type=hidden]),textarea,select')) { n++; if (!(i.labels && i.labels.length && texte(i.labels[0])) && !i.getAttribute('aria-label') && !i.getAttribute('aria-labelledby') && !i.title) mal.push('champ sans étiquette : ' + ou(i)); }
  for (const i of tous('img')) { n++; if (!i.hasAttribute('alt')) mal.push('image sans texte : ' + ou(i)); }
  let av = 1; for (const h of [...sec.querySelectorAll('h1,h2,h3,h4,h5')].filter(vu)) { const k = +(h.getAttribute('aria-level') || h.tagName[1]); n++; if (k > av + 1) mal.push(`titre h${k} après un h${av} : ${texte(h).slice(0, 40)}`); av = k; }
  /* Contraste (WCAG AA) : 4,5 pour le texte, 3 pour le grand texte. On saute ce qui est sur une image ou un dégradé, et les commandes désactivées. */
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), memo = {};
  const rgba = c => memo[c] || (memo[c] = (() => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; })());
  const sur = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1), lum = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), faits = new Set();
  for (let t; (t = w.nextNode());) {
    const e = t.parentElement; if (!t.data.trim() || faits.has(e) || !R.some(r => r.contains(e)) || e.closest('svg,[disabled],[aria-disabled=true],.sr-only') || !vu(e)) continue; faits.add(e);
    const L = []; let flou = false, op = 1; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none') { flou = true; break; } op *= +s.opacity; const c = rgba(s.backgroundColor); if (c[3] > 0) { L.push(c); if (c[3] === 1) break; } }
    if (flou) continue; let f = L.length && L[L.length - 1][3] === 1 ? L.pop() : [255, 255, 255, 1]; while (L.length) f = sur(L.pop(), f);
    const s = getComputedStyle(e), c = rgba(s.color), av2 = sur([c[0], c[1], c[2], c[3] * op], f), a = lum(av2), b = lum(f), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), px = parseFloat(s.fontSize), grand = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    n++; if (k < (grand ? 3 : 4.5) - .02) mal.push(`contraste ${k.toFixed(1)} : ${ou(e)} « ${t.data.trim().slice(0, 25)} »`);
  }
  return JSON.stringify([n, [...new Set(mal)]]);
})()
