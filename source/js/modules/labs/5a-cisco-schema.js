/* =====================================================================
   Schéma des labs Cisco : dessin original (aucune image de Packet Tracer), calculé sur le réseau du lab et redessiné après chaque commande.
   Plein = câble droit, tirets = croisé, zigzag = série. Voyant de chaque port : triangle = allumé, carré = éteint.
   Mise en page en arbre à partir de la plus longue chaîne de routeurs et de switchs.
   ===================================================================== */
const CiscoSchema = (() => {
  const S = CiscoSim, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let N = null, lab = null;
  const SHN = n => n.replace(/^GigabitEthernet/, 'Gi').replace(/^FastEthernet/, 'Fa').replace(/^Serial/, 'Se').replace(/^Loopback/, 'Lo').replace(/^Vlan/, 'Vlan');
  const ipTxt = i => i && i.ip != null ? `${S.n2ip(i.ip)}/${S.plen(i.mask)}` : '';
  function schLayout(ids, links, TB) {
    const inf = id => N.devs[id] && N.devs[id].kind !== 'pc', adj = {}; for (const id of ids) adj[id] = [];
    for (const [a, , b] of links) { if (adj[a] && adj[b]) { adj[a].push(b); adj[b].push(a); } }
    const bfs = (s, ok) => { const d = { [s]: 0 }, p = {}, Q = [s]; while (Q.length) { const u = Q.shift(); for (const v of adj[u]) if (ok(v) && !(v in d)) { d[v] = d[u] + 1; p[v] = u; Q.push(v); } } return { d, p }; };
    const pos = {}; let x0 = 0; const uw = id => inf(id) ? 200 : 160;
    const comps = []; const seen = new Set();
    for (const id of ids) if (!seen.has(id)) { const c = Object.keys(bfs(id, () => true).d); c.forEach(x => seen.add(x)); comps.push(c); }
    /* quatre appareils en anneau : dessinés en carré, ce qui pend à chaque coin part vers l'extérieur */
    const carre = infs => {
      for (const a of infs) for (const b of adj[a].filter(inf)) for (const c of adj[b].filter(v => inf(v) && v !== a && !adj[a].includes(v))) {
        const d = adj[c].find(v => inf(v) && v !== b && adj[v].includes(a) && !adj[b].includes(v)); if (!d) continue;
        const A = [a, b, c, d], out = [];
        const ok = A.every((u, i) => { const dir = i === 0 || i === 3 ? -1 : 1, y = i < 2 ? 0 : 1; let x = dir * 125, av = null, cur = u; out.push([u, x, y]);
          for (;;) { const n = adj[cur].filter(v => v !== av && !A.includes(v)); if (!n.length) return true; if (n.length > 1) return false; av = cur; cur = n[0]; x += dir * 205; out.push([cur, x, y]); } });
        if (ok) return out;
      }
      return null;
    };
    for (const comp of comps) {
      const infs = comp.filter(inf); let path = [comp[0]];
      const car = carre(infs); if (car) { car.forEach(([id, x, y]) => { pos[id] = { x, y }; }); const ids2 = car.map(c => c[0]), g = Math.min(...ids2.map(id => pos[id].x - uw(id) / 2)); ids2.forEach(id => { pos[id].x += x0 - g; }); x0 = Math.max(...ids2.map(id => pos[id].x + uw(id) / 2)) + 30; continue; }
      if (infs.length) { const far = (s) => { const r = bfs(s, inf); let m = s; for (const k in r.d) if (r.d[k] > r.d[m]) m = k; return [m, r]; };
        const [a] = far(infs[0]), [b, r] = far(a); path = [b]; while (path[0] !== a) path.unshift(r.p[path[0]]); }
      /* un PC seul au bout de la chaîne reste sur la même ligne (PC1 — R1 — R2 — PC2) */
      const pont = v => inf(v) && path.some((p, i) => path[i + 1] && adj[v].includes(p) && adj[v].includes(path[i + 1]));
      const lone = e => { if (path.length > 1 && !inf(e)) return null; const h = adj[e].filter(v => !path.includes(v) && !pont(v)); return h.length === 1 && !inf(h[0]) ? h[0] : null; };
      { const s = lone(path[0]); if (s) path.unshift(s); const e = path.length > 1 && lone(path[path.length - 1]); if (e) path.push(e); }
      const ord = id => { const k = lab.devs.indexOf(id); return k < 0 ? 99 : k; };
      const fi = path.find(inf), la = [...path].reverse().find(inf); if (fi && la && ord(la) < ord(fi)) path.reverse();
      /* arbre : chaque appareil hors chaîne est rattaché au premier voisin qui le trouve (routeurs / switchs d'abord) */
      const kids = {}, par = {}; path.forEach(p => { kids[p] = []; par[p] = null; });
      let Q = [...path]; const inT = new Set(path);
      for (const pass of [inf, () => true]) { let i = 0; Q = [...inT]; while (i < Q.length) { const u = Q[i++]; for (const v of adj[u].slice().sort()) if (!inT.has(v) && pass(v)) { inT.add(v); kids[u].push(v); kids[v] = []; par[v] = u; Q.push(v); } } }
      const W = id => Math.max(uw(id), kids[id].reduce((s, k) => s + W(k), 0));
      const put = (id, x, depth) => { const w = W(id); pos[id] = { x: x + w / 2, y: depth }; let cx = x; for (const k of kids[id]) { put(k, cx, depth + 1); cx += W(k); } };
      /* triangle : un routeur relié à deux appareils voisins de la chaîne se dessine entre eux, une ligne plus bas */
      const bridge = {}; path.forEach((p, i) => { const nx = path[i + 1]; if (!nx) return; for (const v of kids[p].slice()) if (inf(v) && adj[v].includes(nx)) { kids[p] = kids[p].filter(x => x !== v); (bridge[p] = bridge[p] || []).push(v); } });
      /* un PC seul sous un appareil du 2e étage se dessine à côté, pas dessous : le schéma reste bas */
      const cote = [], range = (u, dir) => { if (inf(u) && kids[u].length === 1 && !inf(kids[u][0])) { cote.push([kids[u][0], u, dir]); kids[u] = []; } };
      const bout = [path.find(inf), [...path].reverse().find(inf)];
      Object.values(bridge).flat().forEach(v => range(v, 1)); bout.forEach((p, i) => { if (p && kids[p].length === 1 && (i === 0 || p !== bout[0])) range(kids[p][0], i ? 1 : -1); });
      const x1 = x0;
      for (const p of path) { put(p, x0, 0); x0 += W(p); for (const v of bridge[p] || []) { const D = Math.max(400, W(v)); put(v, x0 - 100 + D / 2 - W(v) / 2, 1); x0 += D - 200; } }
      for (const [pc, u, dir] of cote) pos[pc] = { x: pos[u].x + dir * 180, y: pos[u].y };
      const mes = comp.filter(id => pos[id]), g = Math.min(...mes.map(id => pos[id].x - uw(id) / 2)); mes.forEach(id => { pos[id].x += x1 - g; });
      x0 = Math.max(...mes.map(id => pos[id].x + uw(id) / 2)) + 30;
    }
    const maxD = Math.max(0, ...Object.values(pos).map(p => p.y));
    /* hauteur d'une ligne : textes sous les appareils, puis place des noms de ports */
    const bas = d => Math.max(0, ...Object.keys(pos).filter(id => pos[id].y === d).map(id => TB[id])), Y = [40];
    for (let d = 1; d <= maxD; d++) Y[d] = Y[d - 1] + bas(d - 1) + (Object.keys(pos).some(id => pos[id].y === d && inf(id)) ? 116 : 78);
    const h = Y[maxD] + bas(maxD) + 8; for (const id in pos) pos[id].y = Y[pos[id].y];
    return { pos, w: Math.max(x0 - 30, 300), h };
  }
  /* Le même schéma tourné : la chaîne descend, ce qui pend part vers la droite. Pour une colonne plus haute que large. */
  function tourne({ pos: pos0 }, links, TB) {
    const pos = {}; for (const id in pos0) pos[id] = { ...pos0[id] };
    const inf = id => N.devs[id].kind !== 'pc', rt = id => N.devs[id].kind === 'router', ids = Object.keys(pos), ys = [...new Set(ids.map(id => pos[id].y))].sort((a, b) => a - b), col = id => ys.indexOf(pos[id].y);
    const lies = (a, b) => links.some(l => (l[0] === a && l[2] === b) || (l[0] === b && l[2] === a)), CW = links.some(([a, , b]) => col(a) !== col(b) && (rt(a) || rt(b))) ? 250 : 210;
    /* seul à droite de son appareil : à la même hauteur que lui, la liaison est droite et ses textes ont la place */
    const vois = (id, d) => [...new Set(links.flatMap(l => l[0] === id ? [l[2]] : l[2] === id ? [l[0]] : []))].filter(v => pos[v] && col(v) === col(id) + d); let pont = false;
    for (const id of ids.slice().sort((a, b) => col(a) - col(b))) { const G = vois(id, -1).sort((a, b) => pos[a].x - pos[b].x); if (!G.length) continue; if (rt(id) && G.length > 1) pont = true; if (vois(G[0], 1).length === 1) { const dx = pos[G[0]].x - pos[id].x; for (const k of [id, ...vois(id, 0).filter(v => !inf(v))]) pos[k].x += dx; } }
    const bas = {}, Q = {}; let y = 40, x0 = null;
    for (const x of [...new Set(ids.map(id => Math.round(pos[id].x)))].sort((a, b) => a - b)) {
      const L = ids.filter(id => Math.round(pos[id].x) === x); if (x0 != null) y += (x - x0) * .35; x0 = x;
      for (const id of L) { const u = bas[col(id)]; if (u) y = Math.max(y, Q[u].y + TB[u] + (!lies(u, id) ? 45 : inf(id) ? inf(u) ? 116 : 88 : 82)); }
      for (const id of L) { Q[id] = { x: (pont ? 140 : 75) + col(id) * (pont ? 330 : CW), y }; bas[col(id)] = id; }
    }
    const der = ys.length - 1, large = links.some(([a, , b]) => col(a) === der && col(b) === der && (rt(a) || rt(b)));
    return { pos: Q, gauche: pont, w: (pont ? 215 : 150) + der * (pont ? 330 : CW) + (large ? 70 : 0), h: Math.max(...ids.map(id => Q[id].y + TB[id])) + 8 };
  }
  const ICON = {
    router: `<ellipse cx="0" cy="8" rx="26" ry="9" class="sh"/><rect x="-26" y="-8" width="52" height="16" class="bd"/><ellipse cx="0" cy="-8" rx="26" ry="9" class="tp"/><path d="M-14-8h-7m0 0l3-2.5m-3 2.5l3 2.5M14-8h7m0 0l-3-2.5m3 2.5l-3 2.5M0-12v-3.5m0 0l-2.5 2.5m2.5-2.5l2.5 2.5M0-4v3.5m0 0l-2.5-2.5m2.5 2.5l2.5-2.5" class="ar"/>`,
    switch: `<rect x="-30" y="-12" width="60" height="24" rx="3" class="bd"/><path d="M-30-12l6-6h60l-6 6z" class="tp"/><path d="M24-12l6-6v24l-6 6z" class="sh"/><path d="M-18-4h14m0 0l-3-3m3 3l-3 3M4 4h-14m0 0l3-3m-3 3l3 3M6-4h14m0 0l-3-3m3 3l-3 3M22 4h-14m0 0l3-3m-3 3l3 3" class="ar"/>`,
    pc: `<rect x="-20" y="-18" width="40" height="27" rx="2" class="mon"/><rect x="-16" y="-14.5" width="32" height="20" class="scr"/><path d="M-5 9h10l3 7h-16z" class="mon"/><rect x="-13" y="16" width="26" height="3" rx="1" class="mon"/>`,
    srv: `<rect x="-14" y="-22" width="28" height="42" rx="2" class="mon"/><path d="M-9-15h18M-9-9h18M-9-3h18" class="ln"/><circle cx="6" cy="11" r="2.2" class="led"/>`,
  };
  /* box : où dessiner ; n : le réseau ; l : le lab ; dev : l'appareil ouvert ; task : appareils de la tâche en cours ; open(id) : ouvrir la console ; T : place disponible {w, h}, pour choisir le sens */
  function draw(box, n, l, dev, task, open, T) {
    N = n; lab = l;
    const ids = [...new Set([...lab.devs, ...N.links.flatMap(l => [l[0], l[2]])])].filter(id => N.devs[id]);
    const links = N.links.filter(([a, , b]) => N.devs[a] && N.devs[b]);
    if (!ids.length) { box.innerHTML = ''; return; }
    const st = (id, n) => { const d = N.devs[id]; if (!d || d.kind === 'pc' || !d.ifs[n]) return null; try { return S.ifStatus(N, id, n)[1] === 'up'; } catch (e) { return null; } };
    const TB = {}; for (const id of ids) { const d = N.devs[id]; let n = 0; if (d.kind === 'pc') n = 1 + (d.gw != null ? 1 : 0); else for (const [k2, i] of Object.entries(d.ifs)) if (i.ip != null && (/^(Vlan|Loopback)/.test(k2) || k2.includes('.'))) n++; TB[id] = (d.kind !== 'pc' ? 51 : d.web || /^(SRV|NET|WEB)/i.test(id) ? 43 : 42) + 15 * Math.min(n, 4); }
    let P0 = schLayout(ids, links, TB); if (T) { const V = tourne(P0, links, TB), k = p => Math.min(T.w / (p.w + 20), T.h / p.h, 1.2); if (k(V) > k(P0) * 1.05) P0 = V; }
    const { pos, w, h, gauche } = P0; /* gauche : dans un triangle, les textes de la chaîne se mettent du côté libre */ let L = '', P = '', D = '';
    for (const [a, ia, b, ib] of links) {
      const A = pos[a], B = pos[b]; if (!A || !B) continue;
      const ser = /^Serial/.test(ia) || /^Serial/.test(ib), ka = N.devs[a].kind, kb = N.devs[b].kind;
      const cross = !ser && (ka === 'switch') === (kb === 'switch');
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      let path = `M${A.x} ${A.y}L${B.x} ${B.y}`;
      if (ser) { const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, z = 9; path = `M${A.x} ${A.y}L${mx - ux * 14} ${my - uy * 14}L${mx + nx * z - ux * 4} ${my + ny * z - uy * 4}L${mx - nx * z + ux * 4} ${my - ny * z + uy * 4}L${mx + ux * 14} ${my + uy * 14}L${B.x} ${B.y}`; }
      L += `<path d="${path}" class="cb ${ser ? 'ser' : cross ? 'cross' : 'str'}"><title>${esc(a)} ${SHN(ia)} ↔ ${esc(b)} ${SHN(ib)} : ${ser ? 'câble série' : cross ? 'câble croisé' : 'câble droit'}<\/title><\/path>`;
      const sa = st(a, ia), sb = st(b, ib), pcUp = sa == null ? sb : sb == null ? sa : null;
      for (const [id, n, S0, s, o] of [[a, ia, A, sa == null ? pcUp : sa, 1], [b, ib, B, sb == null ? pcUp : sb, -1]]) {
        const d = N.devs[id], r = d.kind === 'pc' ? 30 : d.kind === 'switch' ? 36 : 34, k = o;
        const dy0 = uy * k, dx0 = ux * k, md = Math.min(Math.abs(dx0) > .5 ? (d.kind === 'pc' ? 44 : 66) / Math.abs(dx0) : 1e9, dy0 > .3 ? ((TB[id] || 50) + 6) / dy0 : dy0 < -.3 ? (r + 10) / -dy0 : r + 16), lx = S0.x + dx0 * md, ly = S0.y + dy0 * md;
        if (s != null) D += s ? `<path d="M${lx} ${ly - 5}l5 8.5h-10z" class="up"><title>${esc(id)} ${SHN(n)} : allumé (up)<\/title><\/path>` : `<rect x="${lx - 4}" y="${ly - 4}" width="8" height="8" class="dn"><title>${esc(id)} ${SHN(n)} : éteint (down)<\/title><\/rect>`;
        if (d.kind === 'pc') continue;
        let tx, ty, iy, anc;
        if (Math.abs(dy0) > .3) { const st0 = gauche && Math.abs(dx0) < .15 ? S0.x > 200 : dx0 > -.15; tx = lx + (st0 ? 9 : -9); ty = ly + (dy0 > 0 ? 12 : -21); iy = ty + 15; anc = ` style="text-anchor:${st0 ? 'start' : 'end'}"`; }
        else { const right = dx0 > 0; tx = S0.x + dx0 * (r + 8); const by = S0.y + dy0 * (r + 8); ty = k > 0 ? by - 25 : by + 20; iy = ty + 15; anc = ` style="text-anchor:${right ? 'start' : 'end'}"`; }
        const i = d.ifs[n], ip = ipTxt(i), dce = ser && S.isDce && (() => { try { return S.isDce(N, id, n); } catch (e) { return false; } })();
        P += `<text x="${tx}" y="${ty}" class="pt"${anc}>${SHN(n)}${dce ? ' · DCE' : ''}<\/text>` + (ip ? `<text x="${tx}" y="${iy}" class="ip"${anc}>${ip}<\/text>` : '');
      }
    }
    let G = '';
    for (const id of ids) {
      const d = N.devs[id], p = pos[id]; if (!p) continue;
      const k = d.kind === 'pc' ? (d.web || /^(SRV|NET|WEB)/i.test(id) ? 'srv' : 'pc') : d.kind;
      const model = d.kind === 'router' ? 'Routeur 1941' : d.kind === 'switch' ? 'Switch 2960' : k === 'srv' ? 'Serveur' : 'PC';
      const extra = [];
      if (d.kind === 'pc') extra.push(d.ip != null ? `${S.n2ip(d.ip)}/${S.plen(d.mask)}` : 'pas d’adresse IP', ...(d.gw != null ? ['passerelle ' + S.n2ip(d.gw)] : []));
      else for (const [n, i] of Object.entries(d.ifs)) if (i.ip != null && (/^(Vlan|Loopback)/.test(n) || n.includes('.'))) extra.push(`${SHN(n)} ${ipTxt(i)}`);
      G += `<g class="dv ${k}${id === dev ? ' on' : ''}${task.includes(id) ? ' task' : ''}" data-v="${esc(id)}" transform="translate(${p.x} ${p.y})" tabindex="0" role="button" aria-label="Ouvrir ${esc(id)}"><title>${esc(id)} (${model}) : clique pour ouvrir sa console<\/title><rect x="-36" y="-31" width="72" height="58" rx="10" class="hit"/><rect x="-36" y="27" width="72" height="${TB[id] - 25}" class="fd"/>${extra.length ? `<rect x="-58" y="46" width="116" height="${TB[id] - 44}" class="fd"/>` : ''}${ICON[k]}
       <text y="${k === 'srv' ? 41 : 40}" class="nm">${esc(id)}<\/text>${d.kind === 'pc' ? '' : `<text y="54" class="md">${model}<\/text>`}${extra.slice(0, 4).map((t, j) => `<text y="${(d.kind !== 'pc' ? 69 : k === 'srv' ? 58 : 57) + j * 15}" class="ip">${esc(t)}<\/text>`).join('')}<\/g>`;
    }
    box.innerHTML = `<svg viewBox="-10 0 ${w + 20} ${h}" style="max-width:${Math.round((w + 20) * 1.2)}px;max-height:${Math.round(h * 1.2)}px" role="img" aria-label="Schéma du réseau du lab">${L}${D}${G}${P}<\/svg>`;
    box.querySelectorAll('.dv').forEach(g => { g.onclick = () => open(g.dataset.v); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(g.dataset.v); } }; });
  }
  return { draw };
})();
