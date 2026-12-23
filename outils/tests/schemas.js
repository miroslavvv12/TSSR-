/* Labs Cisco : chaque schéma se dessine, sans texte sur un autre, avec tous les appareils. Fiches Cisco : prérequis existants et sans boucle. */
(async () => {
  const mal = [], q = s => document.querySelector(s); document.querySelector('#navPages [data-tab=cisco]').click();
  const croise = (id, s) => { const k = s.getScreenCTM().a, T = [...s.querySelectorAll('text')].map(t => [t.textContent, t.getBoundingClientRect()]);
    T.forEach(([a, A], i) => T.slice(i + 1).forEach(([b, B]) => { if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 1 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 5 * k) mal.push(`${id} : « ${a} » sur « ${b} »`); })); };
  const ids = [...document.querySelectorAll('#ciLabs .sc')].map(b => b.dataset.v);
  for (const id of ids) {
    q(`#ciLabs .sc[data-v="${id}"]`).click(); await new Promise(r => setTimeout(r, 30));
    const s = q('#ciSch svg'), lab = CiscoLabs.LABS.find(l => l.id === id); if (!s) { mal.push(id + ' : pas de schéma'); continue; }
    const vus = [...s.querySelectorAll('.dv')].map(g => g.dataset.v); lab.devs.forEach(d => vus.includes(d) || mal.push(`${id} : ${d} absent`));
    croise(id, s);
    q('#ciBack').click();
  }
  /* tirages au hasard, et chaque lab avec une longue adresse sur tous les ports de routeur */
  /* dans les deux sens : place large, puis colonne plus haute que large */
  const z = document.createElement('div'); z.className = 'ci-sch'; z.style.cssText = 'position:fixed;inset:0;z-index:999'; document.body.append(z);
  for (const l of CiscoLabs.LABS) for (let i = 0; i < (/^(eidepa|eialea|swdefi|rtdefi)$/.test(l.id) ? 40 : 1); i++) {
    const N = l.make(); if (N.params && 'p' in l) l.p = N.params;
    for (const [a, ia, b, ib] of N.links) for (const [d, n] of [[a, ia], [b, ib]]) { const x = N.devs[d]; if (x && x.kind === 'router' && x.ifs[n]) Object.assign(x.ifs[n], { ip: 0xC0A8C8FE, mask: 0xFFFFFFE0, shut: false }); }
    for (const [sens, T] of [['large', null], ['colonne', { w: 300, h: 3000 }]]) { CiscoSchema.draw(z, N, l, l.devs[0], [], () => {}, T); croise(`${l.id} rempli, ${sens}`, z.querySelector('svg')); }
  }
  z.remove();
  const F = CLIB.F, by = Object.fromEntries(F.map(f => [f.id, f])), va = (i, s) => { if (!by[i] || s.includes(i)) return mal.push('prérequis : ' + [...s, i].join(' > ')); (by[i].pr || []).forEach(x => va(x, [...s, i])); };
  F.forEach(f => { va(f.id, []); Object.keys(f.prw || {}).forEach(x => (f.pr || []).includes(x) || mal.push('raison sans prérequis : ' + f.id)); });
  return JSON.stringify([ids.length, F.length, mal]);
})()
