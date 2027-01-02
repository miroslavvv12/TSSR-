// Dessine l'icône de l'appli (original, fait pour elle) et l'exporte en PNG : node muscu/outils/icones.cjs
const { chromium } = require('playwright'), { join } = require('node:path');
// Une haltère dans l'anneau d'une journée : la séance et le compte des calories.
const svg = t => `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="0 0 512 512">
<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17697B"/><stop offset="1" stop-color="#0B3A45"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#f)"/>
<g fill="none" stroke-width="30" stroke-linecap="round" transform="rotate(-90 256 256)"><circle cx="256" cy="256" r="164" stroke="#FFFFFF" stroke-opacity=".2"/><circle cx="256" cy="256" r="164" stroke="#F2A93B" pathLength="100" stroke-dasharray="68 100"/></g>
<g fill="#FFFFFF" transform="rotate(-38 256 256)"><rect x="190" y="243" width="132" height="26"/><rect x="172" y="200" width="38" height="112" rx="13"/><rect x="302" y="200" width="38" height="112" rx="13"/><rect x="142" y="222" width="24" height="68" rx="10"/><rect x="346" y="222" width="24" height="68" rx="10"/></g></svg>`;
(async () => {
  const n = await chromium.launch();
  for (const t of [180, 192, 512]) {
    const p = await n.newPage({ viewport: { width: t, height: t } });
    await p.setContent(`<style>body{margin:0}svg{display:block}</style>${svg(t)}`);
    await p.screenshot({ path: join(__dirname, '../icones', `icone-${t}.png`) });
    await p.close();
  }
  await n.close();
})();
