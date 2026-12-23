//@@ genres
const KIND = { router: 'Routeur', switch: 'Switch', mls: 'Switch couche 3', fw: 'Pare-feu', ap: 'Borne Wi-Fi', net: 'Internet', pc: 'PC', lap: 'Portable', tel: 'Smartphone', srv: 'Serveur', imp: 'Imprimante', voip: 'Téléphone IP' };
const COURT = { mls: 'Switch L3', ap: 'Wi-Fi', voip: 'Tél. IP', tel: 'Mobile' };
const PRE = { router: 'R', switch: 'SW', mls: 'MLS', fw: 'FW', ap: 'AP', net: 'NET', pc: 'PC', lap: 'LAP', tel: 'TEL', srv: 'SRV', imp: 'IMP', voip: 'VOIP' };
const kd = d => d.kind === 'pc' ? d.role || 'pc' : d.kind === 'router' ? (d.fw ? 'fw' : d.role === 'net' ? 'net' : 'router') : d.kind === 'switch' && d.model === '3560' ? 'mls' : d.kind;
const INFRA = ['router', 'switch', 'mls', 'fw', 'ap', 'net'];
const CAB = { auto: 'automatique', droit: 'droit', croise: 'croisé', serie: 'série' };
const TESTS = [['icmp', 0, 'Ping'], ['tcp', 80, 'Web (HTTP 80)'], ['tcp', 443, 'Web (HTTPS 443)'], ['tcp', 445, 'Partage de fichiers (445)'], ['tcp', 9100, 'Impression (9100)'], ['tcp', 22, 'SSH (22)']];
let famV = 'tous'; try { famV = localStorage.getItem('tssr-lab-fam') || 'tous'; } catch (e) { }
//@@ liste
  LabUI.liste(q('#nlList'), 'netlab', X.E.map((e, i) => { const s = ST.ex[e.id] || {}; return { at: `data-id="${e.id}"`, n: X.E.filter(x => x.fam === e.fam).indexOf(e) + 1, t: e.t, l: e.niv, g: e.fam === 'lab' ? 'Labs par thème : le réseau est câblé, tu configures une technique' : e.fam === 'mont' ? 'Comme chez un client : tu montes tout' : e.fam === 'exist' ? 'Réseau existant : pannes et évolutions' : 'Apprendre : ' + ['', 'les bases', 'les bases', 'VLAN, DHCP et routes statiques', 'relier les VLAN, sortir sur Internet', 'comme en entreprise'][e.niv],
    st: s.done ? 'ok' : s.n ? 'run' : '', m: (s.done ? 'Réussi' : s.n ? `${s.n} objectif${s.n > 1 ? 's' : ''} atteint${s.n > 1 ? 's' : ''}` : '') + (s.done || s.n ? ' · ' : '') + e.min + ' min' }; }), { outils: `<div class="seg nl-fam" role="group" aria-label="Type d'exercice">${[['tous', 'Tout'], ['app', 'Apprendre'], ['lab', 'Par thème'], ['mont', 'À monter'], ['exist', 'Réseau existant']].map(([k, t]) => `<button data-fam="${k}" aria-pressed="${k === famV}">${t}</button>`).join('')}</div>` });
  qa('#nlList .lgrp').forEach(g => { const b = g.querySelector('.sc'), e = b && X.E.find(x => x.id === b.dataset.id); g.dataset.fam = e && e.fam || 'app'; });
  q('#nlList').dataset.fam = famV;
  qa('#nlList .nl-fam button').forEach(b => b.onclick = () => { famV = b.dataset.fam; try { localStorage.setItem('tssr-lab-fam', famV); } catch (e) { } q('#nlList').dataset.fam = famV; qa('#nlList .nl-fam button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
//@@ histoire
function msg(t, bad, un) { const m = q('#nlMsg'); m.className = 'nl-msg' + (bad ? ' ko' : ''); m.textContent = t; if (un) { const b = document.createElement('button'); b.className = 'link'; b.textContent = 'Annuler'; b.onclick = annule; m.append(' ', b); } }
function keep(t) { msg(t, 0, 1); }
/* Historique : un pas par vraie modification (les pings et l'affichage n'en créent pas) */
const VOL = ['seen', 'arp', 'arpLog', 'natx', 'glbpFwd', 'fhrp', 'mode', 'cur', 'v'];
const sig = t => JSON.stringify(JSON.parse(t), (k, v) => VOL.includes(k) ? undefined : v);
let fige = false;
function histo(p) { const t = JSON.stringify(p), g = sig(t); if (fige) { fige = false; sigD = g; } else if (g !== sigD) { if (etatD) passe.push(etatD); if (passe.length > 60) passe.shift(); futur = []; sigD = g; } etatD = t; boutH(); }
function boutH() { const a = q('#nlUndo'), b = q('#nlRedo'); if (a) { a.disabled = !passe.length; b.disabled = !futur.length; } }
function remet(de, vers, t) { if (!de.length) return; vers.push(etatD); etatD = de.pop(); sigD = sig(etatD); N = unpack(JSON.parse(etatD)); DEF = cur.e ? cur.e.f(N.v || X.vals(cur.e)) : null; if (sel && !N.devs[sel]) sel = null; from = null; pop(); fige = true; change(); boutH(); msg(t); }
function annule() { remet(passe, futur, 'C\'est annulé.'); }
function refait() { remet(futur, passe, 'C\'est rétabli.'); }

//@@ icones
  mls: '<rect class="ic" x="-32" y="-19" width="64" height="38" rx="4"/><circle class="ln" cx="0" cy="0" r="12"/><path class="ln" d="M-27 0h12m-4-4l4 4l-4 4M27 0h-12m4-4l-4 4l4 4M0-8v16M-8 0h16"/>',
  fw: '<rect class="ic" x="-28" y="-20" width="56" height="40" rx="3"/><path class="ln" d="M-28-7h56M-28 7h56M-9-20v13M13-20v13M-18-7v14M2-7v14M20-7v14M-9 7v13M13 7v13"/>',
  ap: '<rect class="ic" x="-26" y="2" width="52" height="17" rx="5"/><path class="ln" d="M-16 11h.01M-8 11h.01M-9-4a13 13 0 0 1 18 0M-17-12a24 24 0 0 1 34 0"/>',
  net: '<path class="ic" d="M-20 18a13 13 0 0 1-3-25.500a18 18 0 0 1 34-6a14 14 0 0 1 13 31.500z"/>',
  lap: '<rect class="ic" x="-20" y="-19" width="40" height="27" rx="3"/><path class="ic" d="M-27 12h54l-4 7h-46z"/>',
  tel: '<rect class="ic" x="-12" y="-23" width="24" height="44" rx="5"/><path class="ln" d="M-3 15h6"/>',
  imp: '<path class="ic" d="M-14-6v-16h28v16"/><rect class="ic" x="-25" y="-7" width="50" height="20" rx="3"/><path class="ic" d="M-14 6h28v15h-28z"/><path class="ln" d="M-8 13h16M17-1h.01"/>',
  voip: '<rect class="ic" x="-24" y="-13" width="48" height="33" rx="4"/><path class="ic" d="M-25-13v-6a5 5 0 0 1 5-5h40a5 5 0 0 1 5 5v6h-12v-4h-26v4z"/><path class="ln" d="M4 0h.01M11 0h.01M18 0h.01M4 7h.01M11 7h.01M18 7h.01M4 14h.01M11 14h.01M18 14h.01M-16 0h11v12h-11z"/>',
//@@ endup
function endUp(l, e) { if (l[4]) return false; const [a, ia, b, ib] = l, id = e ? b : a, f = e ? ib : ia, d = N.devs[id]; if (d.off) return false; if (d.kind !== 'pc') return S.ifStatus(N, id, f)[1] === 'up'; const o = e ? [a, ia] : [b, ib], od = N.devs[o[0]]; return !od.off && (od.kind === 'pc' || !od.ifs[o[1]].shut); }
//@@ plan
/* ---------- Vue : cadrage automatique, zoom à la molette, déplacement du fond ---------- */
let vue = null, autoV = true;
const large = () => matchMedia('(min-width:1000px)').matches && root.querySelector('.nl-main').closest('.pbody').clientWidth >= 1000;
function boite(m = 85) {
  const P = Object.values(N.pos), Z = N.zones || []; if (!P.length && !Z.length) return [0, 0, 1000, 480];
  const x0 = Math.min(...P.map(p => p.x - m), ...Z.map(z => z.x - 14)), y0 = Math.min(...P.map(p => p.y - 52), ...Z.map(z => z.y - 14)), x1 = Math.max(...P.map(p => p.x + m), ...Z.map(z => z.x + z.w + 14)), y1 = Math.max(...P.map(p => p.y + (p.n ? 106 : 88)), ...Z.map(z => z.y + z.h + 14)); return [x0, y0, x1, y1];
}
function cadrer(tout) {
  const svg = q('#nlSvg'), cv = q('#nlCv'); if (!N || drag) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const [x0, y0, x1, y1] = boite(); let vb, k;
  if (!large()) { const X1 = Math.max(1000, x1), Y1 = Math.max(480, y1), X0 = Math.min(0, x0), Y0 = Math.min(0, y0); vb = [X0, Y0, X1 - X0, Y1 - Y0]; svg.style.setProperty('--sw', vb[2]); k = w / vb[2]; if (w <= 700) k = .68; vue = null; }
  else {
    if (tout) autoV = true; if (!vue || autoV) { k = Math.min(w / (x1 - x0), h / (y1 - y0), .95); const [a0, , a1] = boite(Math.max(85, 82 * Math.min(1.7, .84 / k))); k = Math.min(k, w / (a1 - a0)); vue = { k, x: (x0 + x1 - w / k) / 2, y: (y0 + y1 - h / k) / 2 }; }
    k = vue.k; vb = [vue.x, vue.y, w / k, h / k];
  }
  const t = vb.map(v => Math.round(v * 10) / 10).join(' '); if (svg.getAttribute('viewBox') !== t) svg.setAttribute('viewBox', t);
  svg.classList.toggle('loin', !!vue && k < .62); svg.style.setProperty('--tz', Math.max(1, Math.min(1.7, .84 / k)).toFixed(2)); const e = q('#nlZv'); if (e) e.textContent = Math.round(k * 100) + ' %'; poser();
}
const hors = () => { if (!vue || !large()) return !!vue !== large(); const cv = q('#nlCv'), [x0, y0, x1, y1] = boite(); return x0 < vue.x - 2 || y0 < vue.y - 2 || x1 > vue.x + cv.clientWidth / vue.k + 2 || y1 > vue.y + cv.clientHeight / vue.k + 2; };
function zoom(f, ev) {
  if (!vue) return; const r = q('#nlCv').getBoundingClientRect(), cx = ev ? ev.clientX - r.left : r.width / 2, cy = ev ? ev.clientY - r.top : r.height / 2, k = Math.max(.3, Math.min(2.2, vue.k * f));
  vue = { k, x: vue.x + cx / vue.k - cx / k, y: vue.y + cy / vue.k - cy / k }; autoV = false; pop(); cadrer();
}
/* Noms de ports : chacun cherche la place libre la plus proche de sa prise, le long de son câble. Aucun ne couvre un appareil, un nom, un voyant ou un autre port ;
   celui qui n'a pas de place reste caché (il revient en zoomant). */
let LB = [], SG = [];
function poser() {
  const svg = q('#nlSvg'), tz = parseFloat(svg.style.getPropertyValue('--tz')) || 1, O = [], vus = [];
  qa('#nlSvg .dv').forEach(g => { const p = N.pos[g.dataset.id]; if (!p) return; const T = [...g.children].filter(e => e.tagName === 'text'), b = kd(N.devs[g.dataset.id]) === 'router' ? 40 : 42;
    T.forEach((e, i) => e.setAttribute('y', Math.round((b + 15 * (tz - 1) + 18 * tz * i) * 10) / 10)); O.push([p.x - 37, p.y - 28, p.x + 37, p.y + 25]);
    T.forEach(e => { const c = e.getBBox(); if (c.width) O.push([p.x + c.x, p.y + c.y + c.height * .16, p.x + c.x + c.width, p.y + c.y + c.height * .9]); }); });
  qa('#nlSvg .zn text').forEach(e => { const c = e.getBBox(); if (c.width) O.push([c.x, c.y, c.x + c.width, c.y + c.height]); });
  qa('#nlSvg circle:is(.up,.dn,.bk)').forEach(c => { const x = +c.getAttribute('cx'), y = +c.getAttribute('cy'); O.push([x - 6, y - 6, x + 6, y + 6]); });
  const E = qa('#nlSvg text.pt'), h = 13 * tz, inter = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const dist = (x, y, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], u = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - s[0] - u * dx, y - s[1] - u * dy); };
  const coupe = (b, s) => { let a = 0, z = 1; for (const [p, d, lo, hi] of [[s[0], s[2] - s[0], b[0], b[2]], [s[1], s[3] - s[1], b[1], b[3]]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } const u = (lo - p) / d, v = (hi - p) / d; a = Math.max(a, Math.min(u, v)); z = Math.min(z, Math.max(u, v)); } return a <= z; };
  LB.map((l, n) => ({ ...l, e: E[n] })).filter(l => l.e && getComputedStyle(l.e).display !== 'none').sort((a, b) => b.act - a.act || a.L - b.L).forEach(l => {
    const w = l.e.textContent.length * 9.6 * tz, nx = -l.uy, ny = l.ux, ec = Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2 + 5; let best = null, bs = 1e9;
    for (let d = Math.min(l.r, l.L * .3) * .6; d <= l.L * .7; d += 6) for (const g of [0, 10, 20, 32]) for (const c of g ? [-1, 1] : [-1, 1, 0]) {
      const x = l.x + l.ux * d + nx * (ec + g) * c, y = l.y + l.uy * d + ny * (ec + g) * c, b = [x - w / 2 - 2, y - h / 2 - 2, x + w / 2 + 2, y + h / 2 + 2];
      let s = Math.abs(d - l.r) * .5 + g * 1.5 + (c ? (ny * c > 0 ? 3 : 0) : 14); if (d > l.L * .47) s += 40; if (s >= bs) continue;
      if (O.some(o => inter(b, o) > 0) || vus.some(o => inter(b, o) > 0)) continue;
      const mien = dist(x, y, SG[l.i]); SG.forEach((g, n) => { if (n === l.i) return; if (coupe(b, g)) s += 25; if (dist(x, y, g) < mien) s += 60; });
      if (s < bs) { bs = s; best = [x, y, b]; }
    }
    l.e.classList.toggle('sans', !best); if (best) { vus.push(best[2]); l.e.setAttribute('x', best[0].toFixed(1)); l.e.setAttribute('y', (best[1] + 5.5 * tz).toFixed(1)); }
  });
}
function draw() {
  const svg = q('#nlSvg'), foc = document.activeElement && document.activeElement.closest && document.activeElement.closest('#nlSvg .dv'), fid = foc && foc.dataset.id; let h = '', t = '';
  (N.zones || []).forEach((z, i) => { h += `<g class="zn" data-zone="${i}"><rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="14"/><text x="${z.x + 14}" y="${z.y + 27}">${esc(z.t)}</text></g>`; });
  if (sel && N.devs[sel] && N.devs[sel].kind === 'ap') h += `<circle class="ray" cx="${N.pos[sel].x}" cy="${N.pos[sel].y}" r="${S.RAYON}"/>`;
  for (const d of Object.values(N.devs)) { const a = S.assoc(N, d); if (!a || !a.ap) continue; const p = N.pos[d.id], r = N.pos[a.ap]; h += `<line class="wl" x1="${p.x}" y1="${p.y}" x2="${r.x}" y2="${r.y}"/>`; }
  const BK = S.bloques(N); LB = []; SG = [];
  N.links.forEach((l, i) => {
    const e = ends(l), cls = (l[1].startsWith('Serial') ? 's' : need(l[0], l[2]) === 'croise' ? 'x' : '') + (l[4] ? ' cut' : ''), act = l[0] === sel || l[2] === sel; SG.push([e.x1, e.y1, e.x2, e.y2]);
    h += `<g data-link="${i}"><line class="lk ${cls}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/><line class="lkh" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>${l[4] ? `<path class="ctx" d="M${(e.x1 + e.x2) / 2 - 9} ${(e.y1 + e.y2) / 2 - 9}l18 18m0-18l-18 18"/>` : ''}</g>`;
    [0, 1].forEach(k => { const d = N.devs[l[k * 2]], f = l[k * 2 + 1], s = k ? -1 : 1, x0 = k ? e.x2 : e.x1, y0 = k ? e.y2 : e.y1, dn = e.uy * s > .45, r = Math.min(dn ? 60 + (d.nom ? 18 : 0) : 40 + 8 * Math.abs(e.ux), e.L * (dn ? .4 : .32)), x = x0 + e.ux * s * r, y = y0 + e.uy * s * r;
      h += `<circle class="${endUp(l, k) ? (BK[l[k * 2] + ':' + f] ? 'bk' : 'up') : 'dn'}" cx="${x}" cy="${y}" r="6" stroke-width="2"/>`;
      if (labels && f !== 'nic') { let a = ''; if (d.fw) a = ' ' + S.ZONE[f]; else if (d.kind !== 'pc' && d.ifs[f].ip != null) a = ' .' + (d.ifs[f].ip & 255); t += `<text class="pt${act ? ' s' : ''}" data-e="${i},${k}">${esc(sh(f) + a)}</text>`; LB.push({ i, act, x: x0, y: y0, ux: e.ux * s, uy: e.uy * s, r, L: e.L }); } });
  });
  for (const [id, d] of Object.entries(N.devs)) {
    const p = N.pos[id], k = kd(d), w = S.assoc(N, d); let sub = '';
    if (labels) sub = d.off ? 'éteint' : w && w.why ? 'pas de Wi-Fi' : d.kind === 'pc' ? (d.ip != null ? n2(d.ip) + '/' + S.plen(d.mask) : 'pas d\'adresse') : k === 'switch' && d.ifs.Vlan1.ip != null ? n2(d.ifs.Vlan1.ip) : k === 'ap' ? (d.ssids.length ? d.ssids.map(s => s.nom).join(', ').slice(0, 26) : 'aucun réseau') : ''; else if (d.off) sub = 'éteint';
    const y0 = k === 'router' ? 40 : 42;
    h += `<g class="dv${id === (from ? from.id : sel) ? ' sel' : ''}${d.off ? ' off' : ''}" data-id="${id}" tabindex="0" role="button" aria-label="${esc(`${KIND[k]} ${id}${d.nom ? ' (' + d.nom + ')' : ''}${sub ? ', ' + sub : ''}`)}" transform="translate(${p.x} ${p.y})"><rect class="hal" x="-46" y="-34" width="92" height="${d.nom ? 120 : 102}" rx="10"/>${ICON[k]}<text y="${y0}">${esc(id)}</text>${locked(id) ? '<use href="#i-lock" class="lkx" x="26" y="-36" width="22" height="22"/>' : ''}${d.nom ? `<text class="nm" y="${y0 + 18}">${esc(d.nom)}</text>` : ''}${sub ? `<text class="ad" y="${y0 + (d.nom ? 36 : 18)}">${esc(sub)}</text>` : ''}${k === 'tel' ? '' : '<g class="hd" transform="translate(40 -26)"><circle r="17" class="hdz"/><circle r="9"/><path d="M-4 0h8M0-4v8"/></g>'}</g>`;
  }
  if (!Object.keys(N.devs).length) h += '<text class="emp" x="500" y="240">Le plan est vide. Pose ton premier appareil.</text>';
  svg.innerHTML = h + t; poser(); svg.classList.toggle('del', tool === 'del'); svg.classList.toggle('tz', tool === 'zone'); if (fid) { const g = svg.querySelector(`.dv[data-id="${fid}"]`); if (g) g.focus({ preventScroll: true }); }
}
const I2 = { undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>', zone: '<rect x="3.500" y="5" width="17" height="14" rx="2.500" stroke-dasharray="3.500 2.800"/>', eti: '<path d="M4 7h16M4 12h10M4 17h13"/>' };
const ic2 = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I2[k]}</svg>`;
function tools() {
  const G = [['Réseau', ['router', 'switch', 'mls', 'fw', 'ap', 'net']], ['Postes', ['pc', 'lap', 'tel', 'srv', 'imp', 'voip']]];
  q('#nlAdd').innerHTML = G.map(([g, l]) => `<span class="nl-pg" role="group" aria-label="${g}">${l.map(k => `<button class="add" data-k="${k}" title="Poser : ${KIND[k]}"><svg viewBox="-36 -28 72 54" aria-hidden="true">${ICON[k]}</svg><span>${COURT[k] || KIND[k]}</span></button>`).join('')}</span>`).join('');
  const T = (k, i, t) => `<button class="chip" data-t="${k}" aria-pressed="${k === tool}" title="${t.replace(/<[^>]+>/g, '')}">${i}<span>${t.replace(/<[^>]+>/g, '')}</span></button>`;
  q('#nlTool').innerHTML = T('sel', svgI('cursor'), 'Sélection') + T('auto', '<svg class="cbl droit" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h24"/></svg>', 'Câble')
    + `<select id="nlCt" class="nl-sel" aria-label="Type de câble">${Object.entries(CAB).map(([k, t]) => `<option value="${k}">${k === 'auto' ? 'Auto' : t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select>`
    + T('ping', svgI('send'), 'Tester') + `<select id="nlPro" class="nl-sel" aria-label="Que veux-tu envoyer ?">${TESTS.map((x, i) => `<option value="${i}">${x[2]}</option>`).join('')}</select>` + T('zone', ic2('zone'), '<span>Zone</span>') + T('del', svgI('trash'), '<span>Supprimer</span>');
  q('#nlHist').innerHTML = `<button class="tb" id="nlUndo" title="Annuler (Ctrl+Z)" aria-label="Annuler">${ic2('undo')}</button><button class="tb" id="nlRedo" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">${ic2('redo')}</button><button class="chip" id="nlLab" aria-pressed="${labels}" title="Ports et adresses sur le plan">${ic2('eti')}<span>Étiquettes</span></button>`;
  q('#nlZoom').innerHTML = `<button class="tb" data-z="0.8" aria-label="Réduire">−</button><span id="nlZv"></span><button class="tb" data-z="1.25" aria-label="Agrandir">+</button><button class="btn mini" id="nlFit" title="Montrer tout le réseau">Ajuster</button>`;
  q('#nlUndo').onclick = annule; q('#nlRedo').onclick = refait; q('#nlLab').onclick = () => { labels = !labels; q('#nlLab').setAttribute('aria-pressed', labels); draw(); };
  qa('#nlZoom [data-z]').forEach(b => b.onclick = () => zoom(+b.dataset.z)); q('#nlFit').onclick = () => cadrer(true); boutH();
  qa('#nlTool .chip').forEach(b => b.onclick = () => setTool(b.dataset.t === 'auto' ? q('#nlCt').value : b.dataset.t));
  q('#nlCt').onchange = e => setTool(e.target.value); q('#nlPro').onchange = e => { proto = +e.target.value; setTool('ping'); }; q('#nlPro').value = proto = 0;
  qa('#nlAdd .add').forEach(b => {
    let st = null, g = null;
    b.onpointerdown = ev => { st = [ev.clientX, ev.clientY]; b.setPointerCapture(ev.pointerId); };
    b.onpointermove = ev => { if (!st || Math.hypot(ev.clientX - st[0], ev.clientY - st[1]) < 8) return; if (!g) { g = document.createElement('div'); g.className = 'nl-ghost'; g.textContent = KIND[b.dataset.k]; document.body.appendChild(g); } g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px'; };
    b.onpointerup = ev => { if (!g) { st = null; return; } g.remove(); g = null; st = null; b.dataset.skip = 1; setTimeout(() => delete b.dataset.skip, 50); const r = q('#nlCv').getBoundingClientRect(); if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) addDev(b.dataset.k, pt(ev)); };
    b.onpointercancel = () => { if (g) g.remove(); g = null; st = null; };
    b.onclick = () => { if (!b.dataset.skip) addDev(b.dataset.k); };
  });
}
//@@ outil
function setTool(t) { tool = t; from = null; pop(); const c = CAB[t] ? 'auto' : t; qa('#nlTool .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === c)); if (CAB[t]) q('#nlCt').value = t; msg(HELP[t]); draw(); }
//@@ poser
function freeSpot(k) {
  const Y = INFRA.includes(k) ? (['switch', 'mls', 'ap'].includes(k) ? [225, 70, 320] : [70, 225, 320]) : [395, 300, 150], P = Object.values(N.pos); let best = null, bd = -1;
  for (const [ys, xs] of [[Y, [200, 500, 800, 350, 650, 90, 910]], [[540, 680, ...Y], [200, 500, 800, 350, 650, 1100, 1300]]]) for (const y of ys) for (const x of xs) { const d = Math.min(999, ...P.map(p => Math.hypot(p.x - x, (p.y - y) * 1.2))); if (d > 125) return { x, y }; if (d > bd) { bd = d; best = { x, y }; } } return best;
}
const neuf = k => { let i = 1; while (N.devs[PRE[k] + i]) i++; return PRE[k] + i; };
const DIT = { router: ' Ses interfaces sont éteintes au départ, comme sur un vrai routeur.', mls: ' Pour qu\'il route entre les VLAN : ip routing, puis une interface vlan par réseau.', fw: ' Trois zones : WAN (Internet), LAN et DMZ. Tout ce qui n\'est pas autorisé est bloqué.', ap: ' Branche-la sur un switch, puis crée un réseau Wi-Fi.', net: ' Relie-y ton routeur ou ton pare-feu.', lap: ' Relie-le au Wi-Fi (onglet « Wi-Fi ») ou avec un câble.', tel: ' Il se connecte seulement en Wi-Fi.', voip: ' Branche-le sur un switch ; un PC peut se brancher derrière lui.' };
function addDev(k, p) { if (Object.keys(N.devs).length >= 40) return msg('40 appareils au maximum sur un plan.', 1); const id = neuf(k); N.devs[id] = X.mk(id, k); N.pos[id] = p || freeSpot(k); delete outs[id]; if (tool !== 'sel') setTool('sel'); sel = id; change(); msg(`${id} est posé.` + (DIT[k] || '')); }
function copie(id) { if (Object.keys(N.devs).length >= 40) return msg('40 appareils au maximum sur un plan.', 1); const k = kd(N.devs[id]), n = neuf(k), p = N.pos[id], x = pack({ devs: { [id]: N.devs[id] } }).devs[id]; x.id = n; x.leases = []; x.startup = null; if (x.kind === 'pc') { x.mac = S.macOf(n + ':nic'); x.ip = null; x.dhcpSrv = null; } N.devs[n] = unpack({ devs: { [n]: x }, links: [] }).devs[n]; N.pos[n] = { x: Math.min(W - 50, p.x + 130), y: Math.min(H - 62, p.y + 30) }; sel = n; change(); msg(`${n} est une copie de ${id}.` + (x.kind === 'pc' ? ' Donne-lui sa propre adresse.' : ' Pense à changer son nom et ses adresses.')); }
function courant(id) { const d = N.devs[id]; d.off = !d.off; if (!d.off) delete d.off; change(); msg(d.off ? `${id} est éteint : plus rien ne passe par lui.` : `${id} est rallumé.`); }
function coupe(i) { const l = N.links[i]; if (l[4]) l.length = 4; else l[4] = 1; change(); msg(l[4] ? `Câble ${l[0]}–${l[2]} coupé : tu simules une panne.` : `Câble ${l[0]}–${l[2]} rétabli.`); }
//@@ cable0
const need = (a, b) => { const A = N.devs[a], B = N.devs[b]; if ((A.role === 'voip') !== (B.role === 'voip') && A.kind === 'pc' && B.kind === 'pc') return 'droit'; return (A.kind === 'switch') !== (B.kind === 'switch') ? 'droit' : 'croise'; };
const used = (id, f) => !!S.linkPeer(N, id, f, true);
function ports(id) { const d = N.devs[id], k = kd(d); if (d.kind === 'pc') return tool === 'serie' || k === 'tel' ? [] : k === 'voip' ? ['nic', 'pc'] : ['nic']; return Object.keys(d.ifs).filter(n => !/^Vlan|^Loop|\./.test(n) && (n.startsWith('Serial') === (tool === 'serie')) && !(locked(id) && d.ifs[n].ip == null)); }
/* Port choisi tout seul : postes sur les ports Fa, liaisons entre équipements sur les ports Gi, zones du pare-feu selon ce qu'on y branche */
function autoPort(id, autre) {
  const d = N.devs[id], k = kd(d), o = kd(N.devs[autre]), L = (d.kind === 'pc' ? (k === 'tel' ? [] : k === 'voip' ? (INFRA.includes(o) ? ['nic', 'pc'] : ['pc', 'nic']) : ['nic']) : Object.keys(d.ifs).filter(n => !/^Vlan|^Loop|^Serial|\./.test(n) && !(locked(id) && d.ifs[n].ip == null))).filter(f => !used(id, f));
  if (d.kind === 'switch') { const g = L.filter(f => /^Gig/.test(f)), a = L.filter(f => !/^Gig/.test(f)); return (INFRA.includes(o) && o !== 'ap' ? [...g, ...a.reverse()] : [...a, ...g])[0]; }
  if (d.fw && o !== 'net' && o !== 'router') return L.filter(f => S.ZONE[f] !== 'WAN')[0]; return L[0];
}
function relie(a, b) {
  from = null; if (a === b) { draw(); return msg('Choisis deux appareils différents.'); } const fa = autoPort(a, b), fb = autoPort(b, a), ko = !fa ? a : !fb ? b : null;
  if (ko) { draw(); return msg(kd(N.devs[ko]) === 'tel' ? `${ko} n'a pas de prise réseau : il se connecte en Wi-Fi.` : `${ko} n'a plus de port libre.`, 1); }
  N.links.push([a, fa, b, fb]); change(); const l = N.links[N.links.length - 1], ok = endUp(l, 0) && endUp(l, 1), nm = (i, f) => i + (f === 'nic' ? '' : ' (' + sh(f) + ')');
  msg(`Câble ${CAB[need(a, b)]} branché : ${nm(a, fa)} ↔ ${nm(b, fb)}. ` + (ok ? 'Les voyants sont verts.' : 'Voyant rouge : une interface est encore éteinte (no shutdown).'));
}
//@@ pop
function popXY(x, y, html) { const p = q('#nlPop'), r = q('#nlCv').getBoundingClientRect(); p.innerHTML = html; p.hidden = false; const mx = Math.max(r.width, q('#nlCv').scrollWidth); p.style.left = Math.max(4, Math.min(mx - p.offsetWidth - 4, x)) + 'px'; p.style.top = Math.max(4, Math.min(r.height - p.offsetHeight - 4, y)) + 'px'; }
function pop(id, html) { const p = q('#nlPop'); if (!id) { p.hidden = true; p.classList.remove('menu'); return; } p.classList.remove('menu'); const s = q('#nlSvg'), m = s.getScreenCTM(), r = q('#nlCv').getBoundingClientRect(), x = N.pos[id].x * m.a + m.e - r.left + q('#nlCv').scrollLeft, y = N.pos[id].y * m.d + m.f - r.top; popXY(x + (x > r.width / 2 ? -320 : 44), y - 60, html); }
const saisie = (t, v, f) => { const p = q('#nlPop'); p.classList.remove('menu'); p.innerHTML = `<form class="nl-nm"><label>${t}<input type="text" maxlength="24" autocomplete="off" value="${esc(v)}"></label><button class="btn" type="submit">Valider</button></form>`; p.hidden = false; const cv = q('#nlCv'); p.style.top = Math.max(4, Math.min(cv.clientHeight - p.offsetHeight - 6, parseFloat(p.style.top) || 4)) + 'px'; p.style.left = Math.max(4, Math.min(Math.max(cv.clientWidth, cv.scrollWidth) - p.offsetWidth - 6, parseFloat(p.style.left) || 4)) + 'px'; const i = p.querySelector('input'); i.focus({ preventScroll: true }); i.select(); p.querySelector('form').onsubmit = e => { e.preventDefault(); pop(); f(i.value.trim()); }; };
/* Menu d'un appareil, d'un câble ou d'une zone. L : [texte, fonction] */
function menu(ev, t, L) { const r = q('#nlCv').getBoundingClientRect(), p = q('#nlPop'); p.classList.add('menu'); popXY(ev.clientX - r.left + q('#nlCv').scrollLeft + 4, ev.clientY - r.top + 4, `<b>${esc(t)}</b>${L.map((x, i) => `<button class="nl-mi" data-i="${i}">${esc(x[0])}</button>`).join('')}`); qa('#nlPop [data-i]').forEach(b => b.onclick = () => { const g = L[+b.dataset.i]; if (!g[2]) pop(); else p.classList.remove('menu'); g[1](); }); const f = p.querySelector('.nl-mi'); if (f) f.focus({ preventScroll: true }); }
function menuDev(ev, id) {
  const d = N.devs[id], k = kd(d), v = locked(id), L = [['Ouvrir', () => { if (tool !== 'sel') setTool('sel'); act(id); }]];
  if (k !== 'tel') L.push(['Tirer un câble', () => { setTool('auto'); cable(id); }]); if (addrs(id).length && k !== 'net') L.push(['Tester depuis ici', () => { setTool('ping'); pingClick(id); }]);
  L.push(['Donner un nom', () => saisie(`Nom affiché pour ${esc(id)}`, d.nom || '', t => { if (t) d.nom = t; else delete d.nom; change(); }), 1]);
  if (!v) L.push([d.off ? 'Allumer' : 'Éteindre', () => courant(id)], ['Dupliquer', () => copie(id)], ['Supprimer', () => delDev(id)]); menu(ev, id + ' · ' + KIND[k], L);
}
function menuLien(ev, i) { const l = N.links[i], nm = k => l[k * 2] + (l[k * 2 + 1] === 'nic' ? '' : ' ' + sh(l[k * 2 + 1])); menu(ev, nm(0) + ' ↔ ' + nm(1), [[l[4] ? 'Rétablir le câble' : 'Couper le câble (panne)', () => coupe(i)], ['Supprimer le câble', () => delLink(i)]]); }
function menuZone(ev, i) { const z = N.zones[i]; menu(ev, 'Zone ' + z.t, [['Renommer', () => saisie('Nom de la zone', z.t, t => { z.t = t || 'Zone'; change(); }), 1], ['Supprimer la zone', () => { N.zones.splice(i, 1); change(); keep('Zone supprimée.'); }]]); }

//@@ pourquoi
  if (w === 'svc') return `${at} reçoit bien la demande, mais aucun service n'écoute sur ce port. Vérifie les services de ${at}.`;
  if (w === 'fw') return pre + `Le pare-feu ${at} bloque ce paquet : aucune règle ne l'autorise à l'entrée de sa zone. Ouvre ses règles et lis-les dans l'ordre.`;
  if (w === 'l2') return pre + `Le paquet arrive sur ${at}, qui ne route pas : ${d.kind === 'switch' ? 'sur un switch de couche 3, il faut « ip routing »' : 'cette adresse ne peut pas servir de passerelle'}.`;
  if (d.off) return pre + `${at} est éteint.`;
  if (w === 'arp') { const x = S.assoc(N, d); if (x && x.why) return pre + wifiWhy(d, x); }
//@@ envoi
const wifiWhy = (d, w) => ({ aucun: `${d.id} n'est relié à aucun réseau : choisis un Wi-Fi ou branche un câble.`, ssid: `${d.id} cherche le Wi-Fi « ${d.wifi.ssid} », mais aucune borne allumée ne le diffuse.`, loin: `${d.id} est trop loin de la borne qui diffuse « ${d.wifi.ssid} » : rapproche-le.`, cle: `La clé Wi-Fi enregistrée sur ${d.id} n'est pas la bonne.` }[w.why]);
function go(a, dst, bId) {
  pop(); from = null; const te = TESTS[proto], o = te[1] ? { proto: te[0], dport: te[1] } : {}; if (N.devs[a].kind === 'pc') S.exec(N, a, te[1] ? `tnc ${n2(dst)} -port ${te[1]}` : 'ping ' + n2(dst)); const r = S.ping(N, a, dst, Object.assign({ record: true }, o));
  const F = story(r.trace, dst), B = r.aller && r.at !== a ? story(r.btrace, dst, true) : [];
  trace = { a, b: bId, dst, ok: r.ok, steps: [...F, ...B], why: r.ok ? '' : why(r, a, dst), nom: te[1] ? 'Test ' + te[2] : '' }; sel = null; draw(); win(); check(); save();
  const res = () => msg(r.ok ? (te[1] ? `Réussi : ${bId} répond à ${a} (${te[2]}).` : `Réussi : ${a} et ${bId} communiquent (${n2(dst)}).`) + (DEF && stat.every(Boolean) ? ' Tous les objectifs sont atteints. Bravo !' : '') : 'Échec : ' + trace.why, !r.ok); play(trace, res);
}
//@@ fenetre
  const T = { pc: [['ip', 'Configuration IP'], ['cli', 'Invite de commandes']], srv: [['ip', 'Configuration IP'], ['srv', 'Services'], ['cli', 'Invite de commandes']], lap: [['wifi', 'Wi-Fi'], ['ip', 'Configuration IP'], ['cli', 'Invite de commandes']], tel: [['wifi', 'Wi-Fi'], ['ip', 'Configuration IP']], imp: [['ip', 'Configuration IP']], voip: [['ip', 'Configuration IP']], ap: [['ap', 'Réseaux Wi-Fi'], ['if', 'Interfaces']], fw: [['fwi', 'Interfaces et NAT'], ['fwr', 'Règles'], ['fwn', 'Redirections']] }[k] || [['cli', 'Terminal'], ['if', 'Interfaces']], t = tabOf[sel] || T[0][0];
  Z.innerHTML = `<div class="bar"><b>${typo(esc(sel + (d.nom ? ' · ' + d.nom : '')))}</b><span class="nl-grp">${T.length > 1 ? T.map(([a, b]) => `<button class="chip" data-tb="${a}" aria-pressed="${a === t}">${b}</button>`).join('') : ''}</span></div>${d.off ? '<div class="nl-tip">Cet appareil est éteint. <button class="link" id="nlOn">Allumer</button></div>' : ''}<div id="nlBody"></div>`;
  if (d.off) q('#nlOn').onclick = () => courant(sel);
  qa('#nlWin [data-tb]').forEach(b => b.onclick = () => { tabOf[sel] = b.dataset.tb; win(); q('#nlWin').scrollTop = 0; }); ({ ip: wIp, cli: wCli, srv: wSrv, if: wIf, wifi: wWifi, ap: wAp, fwi: wFwi, fwr: wFwr, fwn: wFwn })[t](q('#nlBody'), d); tete2(Z);
}
/* Boutons communs à droite du titre : actions et fermer */
function tete2(Z) { const b = Z.querySelector('.bar'); if (!b) return; const s = document.createElement('span'); s.className = 'nl-act'; const M = Z.parentNode, gd = () => M.classList.contains('gd'); s.innerHTML = `<button class="btn mini" id="nlGd">${gd() ? 'Revoir le plan' : 'Agrandir'}</button><button class="btn mini" id="nlMore">Actions</button><button class="tb" id="nlShut" aria-label="Fermer" title="Fermer">${svgI('x')}</button>`; b.appendChild(s); q('#nlGd').onclick = () => { M.classList.toggle('gd'); q('#nlGd').textContent = gd() ? 'Revoir le plan' : 'Agrandir'; const i = q('#nlIn'); if (i) i.focus({ preventScroll: true }); }; q('#nlShut').onclick = () => { M.classList.remove('gd'); sel = null; pop(); draw(); win(); }; q('#nlMore').onclick = e => { e.stopPropagation(); if (gd()) q('#nlGd').click(); const p = N.pos[sel], m = q('#nlSvg').getScreenCTM(); menuDev({ clientX: p.x * m.a + m.e + 46, clientY: p.y * m.d + m.f - 40 }, sel); }; }
const Q_NET = () => `<div class="bar"><b>${esc(sel)} · Internet simulé</b></div><p style="margin:0">Trois accès, un par client du fournisseur. Donne à ton routeur ou ton pare-feu l'adresse indiquée, et la passerelle en route par défaut.</p><div class="nl-tw"><table class="nl-tb"><tr><th>Port</th><th>Ton adresse publique</th><th>Passerelle</th><th>Branché à</th></tr>${[['0/0', 1], ['0/1', 5], ['0/2', 9]].map(([f, x]) => { const p = S.linkPeer(N, sel, 'GigabitEthernet' + f, true); return `<tr><td>Gi${f}</td><td>203.0.113.${x + 1}/30</td><td>203.0.113.${x}</td><td>${p ? esc(p[0]) : '—'}</td></tr>`; }).join('')}</table></div><p style="margin:0">Pour tester : le site www.exemple.com (198.51.100.10) et le DNS public 8.8.8.8. Internet ne connaît pas les adresses privées : sans NAT, aucune réponse ne revient.</p>`;
//@@ fenetres2
/* ---------- Wi-Fi ---------- */
function wWifi(B, d) {
  const w = S.assoc(N, d), p = N.pos[d.id], V = []; for (const a of Object.values(N.devs)) if (a.kind === 'ap' && !a.off && Math.hypot(p.x - N.pos[a.id].x, p.y - N.pos[a.id].y) <= S.RAYON) for (const s of a.ssids) if (!V.some(v => v.nom === s.nom)) V.push({ nom: s.nom, cle: !!s.cle, ap: a.id });
  B.innerHTML = `<p style="margin:0">${w == null ? (d.off ? 'Le poste est éteint.' : 'Le câble est branché : il passe avant le Wi-Fi.') : w.ap ? `Connecté à <b>${esc(d.wifi.ssid)}</b> par la borne ${esc(w.ap)}${d.ip != null ? ', adresse ' + n2(d.ip) : ''}.` : esc(wifiWhy(d, w))}</p>${V.length ? `<ul class="nl-wf">${V.map((v, i) => `<li><span>${esc(v.nom)}<small>${v.cle ? 'Protégé (WPA2)' : 'Ouvert'}</small></span><button class="btn" data-w="${i}">${w && w.ap && d.wifi.ssid === v.nom ? 'Reconnecter' : 'Se connecter'}</button></li>`).join('')}</ul>` : '<p class="empty" style="margin:0">Aucun réseau à portée. Il faut une borne allumée, avec un réseau Wi-Fi créé, et le poste dans sa portée : clique sur la borne pour voir le cercle, puis rapproche le poste.</p>'}<form id="nlWk" class="nl-form" hidden><label><span></span><input type="text" id="nlWc" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="actions"><button class="btn" type="submit">Connexion</button></div></form>`;
  const lie = (v, c) => { if (d.ip != null && d.dhcp) S.execRaw(N, d.id, 'ipconfig /release'); d.wifi = { ssid: v.nom, cle: c }; const x = S.assoc(N, d); if (x && x.ap && d.dhcp) S.execRaw(N, d.id, 'ipconfig /renew'); change(); if (x && x.why) return msg(wifiWhy(d, x), 1); msg(`${d.id} est connecté à « ${v.nom} ».` + (d.dhcp ? (d.dhcpSrv ? ` Il a reçu ${n2(d.ip)} de ${d.dhcpSrv}.` : ' Mais aucun serveur DHCP n\'a répondu.') : ''), d.dhcp && !d.dhcpSrv); };
  qa('#nlBody [data-w]').forEach(b => b.onclick = () => { const v = V[+b.dataset.w]; if (!v.cle) return lie(v, ''); const f = q('#nlWk'); f.hidden = false; f.querySelector('span').textContent = `Clé de « ${v.nom} »`; q('#nlWc').value = d.wifi && d.wifi.ssid === v.nom ? d.wifi.cle : ''; q('#nlWc').focus({ preventScroll: true }); f.onsubmit = e => { e.preventDefault(); lie(v, q('#nlWc').value); }; });
}
function wAp(B, d) {
  const cl = Object.values(N.devs).filter(x => { const a = S.assoc(N, x); return a && a.ap === d.id; });
  B.innerHTML = `${d.ssids.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Réseau (SSID)</th><th>Sécurité</th><th>VLAN</th><th>Connectés</th><th></th></tr>${d.ssids.map((s, i) => `<tr><td>${esc(s.nom)}</td><td>${s.cle ? 'WPA2, clé ' + esc(s.cle) : 'Ouvert'}</td><td>${s.vlan || 'aucun'}</td><td>${cl.filter(x => S.assoc(N, x).i === i).map(x => esc(x.id)).join(', ') || '—'}</td><td><button class="link" data-mo="${i}">Modifier</button> <button class="link" data-rm="${i}">Retirer</button></td></tr>`).join('')}</table></div>` : '<p style="margin:0">Cette borne ne diffuse encore aucun réseau.</p>'}
<form id="nlSs" class="nl-form"><label>Nom du réseau (SSID)<input type="text" id="nlSn" maxlength="32" autocomplete="off" spellcheck="false"></label><label>Clé WPA2 (vide : réseau ouvert)<input type="text" id="nlSk" maxlength="63" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label>VLAN (vide : sans étiquette)<input type="text" id="nlSv" inputmode="numeric" maxlength="4" autocomplete="off"></label><div class="actions"><button class="btn" type="submit">Enregistrer le réseau</button></div></form><p class="empty" style="margin:0">Avec un VLAN, le port du switch vers la borne doit être un trunk.</p>`;
  let ed = -1; qa('#nlBody [data-rm]').forEach(b => b.onclick = () => { d.ssids.splice(+b.dataset.rm, 1); change(); }); qa('#nlBody [data-mo]').forEach(b => b.onclick = () => { ed = +b.dataset.mo; const s = d.ssids[ed]; q('#nlSn').value = s.nom; q('#nlSk').value = s.cle; q('#nlSv').value = s.vlan || ''; q('#nlSn').focus({ preventScroll: true }); });
  q('#nlSs').onsubmit = e => { e.preventDefault(); const nom = q('#nlSn').value.trim(), cle = q('#nlSk').value, v = q('#nlSv').value.trim(); if (!nom) return msg('Donne un nom au réseau Wi-Fi.', 1); if (cle && cle.length < 8) return msg('Une clé WPA2 a au moins 8 caractères.', 1); if (v && !(/^\d+$/.test(v) && +v >= 1 && +v <= 4094)) return msg('Le VLAN va de 1 à 4094.', 1); const o = { nom, cle, vlan: v ? +v : null }, j = ed >= 0 ? ed : d.ssids.findIndex(s => s.nom === nom); if (j < 0 && d.ssids.length >= 4) return msg('Quatre réseaux au maximum par borne.', 1); if (j >= 0) d.ssids[j] = o; else d.ssids.push(o); change(); msg(`La borne ${d.id} diffuse « ${nom} »${v ? ' dans le VLAN ' + v : ''}.`); };
}
/* ---------- Pare-feu ---------- */
function wFwi(B, d) {
  const I = z => d.ifs[S.ZIF[z]], g = (d.routes[0] || {}).nh, L = d.dhcp.pools.LAN || {}, ch = (id, l, v) => fld(id, l, v || '');
  B.innerHTML = `<form class="nl-fw"><div class="nl-tw"><table class="nl-tb"><tr><th>Zone</th><th>Port</th><th>Adresse IP</th><th>Masque</th></tr>${['WAN', 'LAN', 'DMZ'].map(z => `<tr><td><b>${z}</b></td><td>${sh(S.ZIF[z])}</td><td><input type="text" aria-label="Adresse IP ${z}" id="fa${z}" inputmode="decimal" autocomplete="off" value="${s2(I(z).ip)}"></td><td><input type="text" aria-label="Masque ${z}" id="fm${z}" inputmode="decimal" autocomplete="off" value="${s2(I(z).mask)}"></td></tr>`).join('')}</table></div>
<div class="nl-form">${ch('faG', 'Passerelle Internet (WAN)', s2(g))}${ch('fd1', 'DHCP du LAN : première adresse', L.first)}${ch('fd2', 'DHCP du LAN : dernière adresse', L.last)}${ch('fd3', 'DHCP du LAN : serveur DNS', s2(L.dns))}</div><label class="nl-ck"><input type="checkbox" id="faN"${d.fw.nat ? ' checked' : ''}> NAT sortant : le LAN et la DMZ sortent avec l'adresse WAN</label><div class="actions"><button class="btn" type="submit">Appliquer</button></div></form>`;
  B.querySelector('form').onsubmit = e => {
    e.preventDefault(); const o = {}, val = id => q('#' + id).value.trim(); for (const z of ['WAN', 'LAN', 'DMZ']) { const a = val('fa' + z), m = val('fm' + z); if (!a) { I(z).ip = I(z).mask = null; continue; } const x = i2(a), k = m ? i2(m) : i2('255.255.255.0'), p = k == null ? -1 : S.plen(k); if (x == null || p < 1) return msg(`Zone ${z} : l'adresse ou le masque n'est pas valide.`, 1); if (p < 31 && (x === S.netOf(x, k) || x === (S.netOf(x, k) | ~k) >>> 0)) return msg(`Zone ${z} : c'est l'adresse du réseau ou de broadcast.`, 1); o[z.toLowerCase()] = [n2(x), p]; }
    const gw = val('faG'); if (gw && i2(gw) == null) return msg('La passerelle Internet n\'est pas valide.', 1); if (o.wan) o.wan[2] = gw ? n2(i2(gw)) : null; o.nat = q('#faN').checked; const [a, b, c] = ['fd1', 'fd2', 'fd3'].map(val);
    if (a || b) { if (i2(a) == null || i2(b) == null || (c && i2(c) == null) || i2(b) < i2(a)) return msg('DHCP : donne une première et une dernière adresse valides.', 1); if (!o.lan) return msg('DHCP : règle d\'abord l\'adresse du LAN.', 1); const k = S.pmask(o.lan[1]), nt = S.netOf(i2(o.lan[0]), k); if (S.netOf(i2(a), k) !== nt || S.netOf(i2(b), k) !== nt) return msg('DHCP : ces adresses ne sont pas dans le réseau du LAN.', 1); o.dhcp = { LAN: [n2(i2(a)), n2(i2(b)), c ? n2(i2(c)) : ''] }; } else o.dhcp = { LAN: null };
    X.setFw(d, o); change(); msg(`Les interfaces de ${d.id} sont réglées.`);
  };
}
const adrT = s => s === 'any' ? 'tout' : ZN[s] || s, ZN = { WAN: 'réseau WAN', LAN: 'réseau LAN', DMZ: 'réseau DMZ' }, lisA = t => { t = t.trim(); if (!t || /^(any|tout|\*)$/i.test(t)) return 'any'; const z = /^(?:r[ée]seau\s+)?(wan|lan|dmz)$/i.exec(t); if (z) return z[1].toUpperCase(); const m = /^([\d.]+)(?:\/(\d+))?$/.exec(t); if (!m || i2(m[1]) == null || (m[2] && +m[2] > 32)) return null; return m[1] + (m[2] ? '/' + m[2] : ''); };
let zoneF = 'LAN';
function wFwr(B, d) {
  const R = d.fw.rules, L = R.map((r, i) => [r, i]).filter(x => x[0].on === zoneF);
  B.innerHTML = `<div class="bar"><span class="nl-grp" role="group" aria-label="Zone d'entrée">${['LAN', 'DMZ', 'WAN'].map(z => `<button class="chip" data-zf="${z}" aria-pressed="${z === zoneF}">Entrée ${z}</button>`).join('')}</span></div>
<div class="nl-tw"><table class="nl-tb nl-rg"><tr><th>Ordre</th><th>Action</th><th>Protocole</th><th>Source</th><th>Destination</th><th>Port</th><th></th></tr>${L.map(([r, i], k) => `<tr><td>${k + 1}</td><td><b class="${r.act === 'pass' ? 'ok' : 'ko'}">${r.act === 'pass' ? 'Autoriser' : 'Bloquer'}</b></td><td>${r.proto === 'any' ? 'tous' : r.proto.toUpperCase()}</td><td>${esc(adrT(r.src))}</td><td>${esc(adrT(r.dst))}</td><td>${r.port || 'tous'}</td><td><button class="link" data-up="${k}"${k ? '' : ' disabled'}>Monter</button> <button class="link" data-rr="${i}">Retirer</button></td></tr>`).join('')}<tr class="dern"><td>—</td><td><b class="ko">Bloquer</b></td><td colspan="4">tout le reste</td><td></td></tr></table></div>
<form class="nl-form" id="nlRf"><label>Action<select id="rA"><option value="pass">Autoriser</option><option value="block">Bloquer</option></select></label><label>Protocole<select id="rP"><option value="tcp">TCP</option><option value="udp">UDP</option><option value="icmp">ICMP (ping)</option><option value="any">Tous</option></select></label><label>Source<input type="text" id="rS" list="nlAdr" autocomplete="off" value="tout"></label><label>Destination<input type="text" id="rD" list="nlAdr" autocomplete="off" value="tout"></label><label>Port (vide : tous)<input type="text" id="rO" inputmode="numeric" maxlength="5" autocomplete="off"></label><datalist id="nlAdr"><option value="tout"><option value="réseau LAN"><option value="réseau DMZ"><option value="réseau WAN"></datalist><label>Placer<select id="rX"><option value="fin">à la fin</option><option value="deb">en premier</option></select></label><div class="actions"><button class="btn" type="submit">Ajouter la règle</button></div></form><p class="empty" style="margin:0">La première règle qui correspond décide. Les réponses à une connexion autorisée passent toutes seules.</p>`;
  qa('#nlBody [data-zf]').forEach(b => b.onclick = () => { zoneF = b.dataset.zf; win(); }); qa('#nlBody [data-rr]').forEach(b => b.onclick = () => { R.splice(+b.dataset.rr, 1); change(); });
  qa('#nlBody [data-up]').forEach(b => b.onclick = () => { const k = +b.dataset.up, i = L[k][1], j = L[k - 1][1]; [R[i], R[j]] = [R[j], R[i]]; change(); });
  q('#nlRf').onsubmit = e => { e.preventDefault(); const s = lisA(q('#rS').value), t = lisA(q('#rD').value), o = q('#rO').value.trim(), p = q('#rP').value; if (s == null || t == null) return msg('Source ou destination : écris « tout », « réseau LAN », une adresse (192.168.1.10) ou un réseau (192.168.1.0/24).', 1); if (o && (!/^\d+$/.test(o) || +o < 1 || +o > 65535)) return msg('Le port va de 1 à 65535.', 1); if (o && p !== 'tcp' && p !== 'udp') return msg('Un port ne va qu\'avec TCP ou UDP.', 1); const x = { on: zoneF, act: q('#rA').value, proto: p, src: s, dst: t, port: o }; if (q('#rX').value === 'deb') R.unshift(x); else R.push(x); change(); msg(`Règle ajoutée à l'entrée ${zoneF}.`); };
}
function wFwn(B, d) {
  const F = d.fw.fwd, w = d.ifs[S.ZIF.WAN].ip;
  B.innerHTML = `<p style="margin:0">Une redirection envoie vers un serveur interne ce qui arrive sur l'adresse publique${w != null ? ' ' + n2(w) : ''}. La règle WAN qui va avec est ajoutée en même temps.</p>${F.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Port public</th><th>Serveur interne</th><th>Port interne</th><th></th></tr>${F.map((f, i) => `<tr><td>TCP ${f.port}</td><td>${esc(f.ip)}</td><td>${f.lport}</td><td><button class="link" data-rf="${i}">Retirer</button></td></tr>`).join('')}</table></div>` : ''}<form class="nl-form" id="nlFf"><label>Port public<input type="text" id="fP" inputmode="numeric" maxlength="5" autocomplete="off"></label>${fld('fI', 'Adresse du serveur', '')}<label>Port interne<input type="text" id="fL" inputmode="numeric" maxlength="5" autocomplete="off"></label><div class="actions"><button class="btn" type="submit">Ajouter la redirection</button></div></form>`;
  qa('#nlBody [data-rf]').forEach(b => b.onclick = () => { const f = F.splice(+b.dataset.rf, 1)[0], j = d.fw.rules.findIndex(r => r.on === 'WAN' && r.act === 'pass' && r.dst === f.ip && r.port === f.lport); if (j >= 0) d.fw.rules.splice(j, 1); S.fwSync(d); change(); });
  q('#nlFf').onsubmit = e => { e.preventDefault(); const p = q('#fP').value.trim(), a = i2(q('#fI').value), l = q('#fL').value.trim() || p, ok = x => /^\d+$/.test(x) && +x >= 1 && +x <= 65535; if (!ok(p) || !ok(l) || a == null) return msg('Il faut un port public et l\'adresse du serveur.', 1); d.fw.fwd = F.filter(f => f.port !== p).concat({ proto: 'tcp', port: p, ip: n2(a), lport: l }); if (!d.fw.rules.some(r => r.on === 'WAN' && r.act === 'pass' && r.proto === 'tcp' && r.dst === n2(a) && r.port === l)) d.fw.rules.push({ on: 'WAN', act: 'pass', proto: 'tcp', src: 'any', dst: n2(a), port: l }); S.fwSync(d); change(); msg(`Le port ${p} de l'adresse publique mène à ${n2(a)}.`); };
}
//@@ souris
const svg = q('#nlSvg'), brut = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }, sous = ev => { const e = document.elementFromPoint(ev.clientX, ev.clientY), g = e && e.closest && e.closest('#nlSvg .dv'); return g && g.dataset.id; };
const borneX = x => Math.max(50, Math.min(W - 50, x)), borneY = y => Math.max(38, Math.min(H - 82, y));
svg.addEventListener('pointerdown', e => {
  if (e.button === 2) return; const g = e.target.closest('.dv'), l = e.target.closest('[data-link]'), z = e.target.closest('.zn text'); pop();
  if (g && e.target.closest('.hd') && !CAB[tool] && tool !== 'del') { drag = { fil: g.dataset.id, mv: true }; const p = N.pos[drag.fil], f = document.createElementNS('http://www.w3.org/2000/svg', 'line'); f.setAttribute('class', 'fil'); for (const k of ['x1', 'x2']) f.setAttribute(k, p.x); for (const k of ['y1', 'y2']) f.setAttribute(k, p.y); svg.appendChild(f); drag.l = f; }
  else if (g) { const p = brut(e), o = N.pos[g.dataset.id]; drag = { id: g.dataset.id, dx: o.x - p.x, dy: o.y - p.y, x: e.clientX, y: e.clientY, mv: false }; }
  else if (tool === 'zone') { const p = brut(e); drag = { nz: { x: p.x, y: p.y, w: 0, h: 0 }, ox: p.x, oy: p.y, mv: true }; const f = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); f.setAttribute('class', 'fil'); f.setAttribute('rx', 14); svg.appendChild(f); drag.l = f; }
  else if (l && tool === 'del') return delLink(+l.dataset.link);
  else if (l && tool === 'sel') return menuLien(e, +l.dataset.link);
  else if (z && tool === 'sel') { const p = brut(e), i = +z.closest('.zn').dataset.zone; drag = { z: i, dx: N.zones[i].x - p.x, dy: N.zones[i].y - p.y, x: e.clientX, y: e.clientY, mv: false }; }
  else if (vue) drag = { fond: true, vx: vue.x, vy: vue.y, x: e.clientX, y: e.clientY, mv: false };
  if (drag) { svg.setPointerCapture(e.pointerId); e.preventDefault(); }
});
svg.addEventListener('pointermove', e => {
  if (!drag) return; if (!drag.mv && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; if (!drag.mv) { drag.mv = true; stopAnim(); }
  if (drag.fond) { vue = { k: vue.k, x: drag.vx - (e.clientX - drag.x) / vue.k, y: drag.vy - (e.clientY - drag.y) / vue.k }; autoV = false; const d = drag; drag = null; cadrer(); drag = d; svg.classList.add('pan'); return; }
  const p = brut(e);
  if (drag.fil) { drag.l.setAttribute('x2', p.x); drag.l.setAttribute('y2', p.y); const c = sous(e); svg.querySelectorAll('.dv.cib').forEach(g => g.classList.remove('cib')); if (c && c !== drag.fil) svg.querySelector(`.dv[data-id="${c}"]`).classList.add('cib'); return; }
  if (drag.nz) { const z = drag.nz; z.x = Math.min(p.x, drag.ox); z.y = Math.min(p.y, drag.oy); z.w = Math.abs(p.x - drag.ox); z.h = Math.abs(p.y - drag.oy); for (const [k, v] of [['x', z.x], ['y', z.y], ['width', z.w], ['height', z.h]]) drag.l.setAttribute(k, v); return; }
  if (drag.z != null) { const z = N.zones[drag.z]; z.x = Math.round(p.x + drag.dx); z.y = Math.round(p.y + drag.dy); return draw(); }
  N.pos[drag.id] = { x: Math.round(borneX(p.x + drag.dx)), y: Math.round(borneY(p.y + drag.dy)) }; draw();
});
const drop = e => {
  if (!drag) return; const d = drag; drag = null; svg.classList.remove('pan'); if (d.l) d.l.remove(); const up = e.type === 'pointerup';
  if (d.fil) { const c = up && sous(e); if (c && c !== d.fil) return relie(d.fil, c); draw(); if (up && !c) return msg('Lâche le câble sur un appareil pour le brancher.'); return; }
  if (d.nz) { if (up && d.nz.w > 60 && d.nz.h > 50) { const z = {}; for (const k in d.nz) z[k] = Math.round(d.nz[k]); z.t = 'Zone ' + ((N.zones || []).length + 1); (N.zones = N.zones || []).push(z); setTool('sel'); change(); const r = q('#nlCv').getBoundingClientRect(); popXY(e.clientX - r.left - 130, e.clientY - r.top - 60, ''); saisie('Nom de la zone', z.t, t => { z.t = t || z.t; const y = N.zones[N.zones.length - 1]; if (y) y.t = z.t; change(); }); } return; }
  if (d.z != null) { if (d.mv) save(); else if (up) menuZone(e, d.z); return; }
  if (d.fond) { if (!d.mv && up && sel) { sel = null; draw(); win(); } return; }
  if (d.mv) save(); else if (up) act(d.id);
};
svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
svg.addEventListener('contextmenu', e => { const g = e.target.closest('.dv'), l = e.target.closest('[data-link]'), z = e.target.closest('.zn text'); if (!g && !l && !z) return; e.preventDefault(); if (g) menuDev(e, g.dataset.id); else if (l) menuLien(e, +l.dataset.link); else menuZone(e, +z.closest('.zn').dataset.zone); });
q('#nlCv').addEventListener('wheel', e => { if (!vue || e.target.closest('.nl-pop')) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e); }, { passive: false });
if (window.ResizeObserver) { let t = 0; new ResizeObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(() => { if (N && !q('#nlView').hidden) cadrer(); }); }).observe(q('#nlCv')); }
svg.addEventListener('keydown', e => { const g = e.target.closest('.dv'); if (!g) return; const id = g.dataset.id, k = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(id); } else if (e.key === 'Delete') { e.preventDefault(); delDev(id); } else if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) { e.preventDefault(); const r = g.getBoundingClientRect(); menuDev({ clientX: r.right, clientY: r.top }, id); } else if (k) { e.preventDefault(); const p = N.pos[id]; N.pos[id] = { x: borneX(p.x + k[0]), y: borneY(p.y + k[1]) }; draw(); save(); } });
document.addEventListener('keydown', e => { if (!N || !(e.ctrlKey || e.metaKey) || e.altKey || !root.offsetParent || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) return; const k = e.key.toLowerCase(); if (k === 'z' && !e.shiftKey) { e.preventDefault(); annule(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); refait(); } });
