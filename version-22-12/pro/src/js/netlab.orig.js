/* =====================================================================
   Constructeur de réseau : plan (poser, câbler, supprimer), réglages, trajet des paquets
   ===================================================================== */
const NetLab = (() => {
const S = CiscoSim, X = NetExos, root = document.getElementById('netlab'); if (!root) return {};
const q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'tssr-netlab', W = 1000, H = 480;
let ST = {}; try { ST = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
ST.ex = ST.ex || {}; ST.free = ST.free || [];
/* Deux fenêtres ouvertes : reprendre les réseaux enregistrés par l'autre ; celui ouvert ici reste tel quel */
let TXT = null; try { TXT = localStorage.getItem(KEY); } catch (e) { }
const relit = () => { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { } if (t === TXT) return; let n = {}; try { n = JSON.parse(t || '{}') || {}; } catch (e) { }
  n.ex = n.ex || {}; if (cur && cur.e && ST.ex[cur.e.id]) n.ex[cur.e.id] = ST.ex[cur.e.id]; ST.ex = n.ex; if (!(cur && cur.free)) ST.free = n.free || []; TXT = t; };
const ecrit = () => { const t = JSON.stringify(ST); localStorage.setItem(KEY, t); TXT = t; };
let N = null, cur = null, DEF = null, sel = null, tool = 'sel', from = null, labels = true, tabOf = {}, outs = {}, hpos = {}, trace = null, tip = '', anim = 0, undo = null, drag = null, stat = [];
const KIND = { router: 'Routeur', switch: 'Switch', pc: 'PC', srv: 'Serveur' }, kd = d => d.kind === 'pc' && d.role === 'srv' ? 'srv' : d.kind;
const TOOLS = [['sel', 'Sélection'], ['droit', 'Droit'], ['croise', 'Croisé'], ['serie', 'Série'], ['ping', 'Envoyer un ping'], ['del', 'Supprimer']];
const CAB = { droit: 'droit', croise: 'croisé', serie: 'série' };
const sh = S.shortIf, n2 = S.n2ip, i2 = s => S.ip2n(String(s || '').trim().replace(/,/g, '.')), locked = id => (N.lock || []).includes(id);

/* ---------- Enregistrement : seules les interfaces modifiées sont gardées, pour rester léger ---------- */
function pack(n) {
  const o = JSON.parse(JSON.stringify(n, (k, v) => ['pend', 'hist', 'logq', 'remote', 'rsave'].includes(k) ? undefined : v));
  for (const [id, d] of Object.entries(o.devs)) { if (d.kind === 'pc') continue; if (S.saved(n.devs[id])) d.startup = 1; const ref = S.newDev(d.kind, id, d.model).ifs; for (const k in d.ifs) if (ref[k] && JSON.stringify(ref[k]) === JSON.stringify(d.ifs[k])) delete d.ifs[k]; }
  return o;
}
function unpack(o) {
  const n = JSON.parse(JSON.stringify(o));
  for (const [id, d] of Object.entries(n.devs)) { if (d.kind === 'pc') continue; const ref = S.newDev(d.kind, id, d.model).ifs, all = {}; for (const k in ref) all[k] = d.ifs[k] ? Object.assign(ref[k], d.ifs[k]) : ref[k]; for (const k in d.ifs) if (!all[k]) all[k] = d.ifs[k]; d.ifs = all; d.mode = 'user'; d.cur = null; }
  S.fixup(n); for (const d of Object.values(n.devs)) if (d.startup === 1) d.startup = S.snap(d);
  return n;
}
function save() {
  if (!N) return; relit(); const p = pack(N);
  if (cur.free) cur.free.net = p; else ST.ex[cur.e.id] = Object.assign(ST.ex[cur.e.id] || {}, { net: p });
  try { ecrit(); } catch (e) { msg('L\'espace de stockage du navigateur est plein : ce réseau n\'est pas enregistré. Supprime un réseau libre.', 1); }
}
const store = () => { try { ecrit(); } catch (e) { } };

/* ---------- Liste ---------- */
function renderList() {
  relit();
  const done = X.E.filter(e => (ST.ex[e.id] || {}).done).length;
  LabUI.prog('nlCount', done, X.E.length);
  LabUI.liste(q('#nlList'), 'netlab', X.E.map((e, i) => { const s = ST.ex[e.id] || {}; return { at: `data-id="${e.id}"`, n: i + 1, t: e.t, l: e.niv, g: ['', 'Les bases', 'Les bases', 'VLAN, DHCP et routes statiques', 'Relier les VLAN, sortir sur Internet', 'Comme en entreprise'][e.niv],
    st: s.done ? 'ok' : s.n ? 'run' : '', m: (s.done ? 'Réussi' : s.n ? `${s.n} objectif${s.n > 1 ? 's' : ''} atteint${s.n > 1 ? 's' : ''}` : '') + (s.done || s.n ? ' · ' : '') + e.min + ' min' }; }));
  q('#nlFree').innerHTML = LabUI.carte({ at: 'data-new="1"', ic: 'plus', t: 'Nouveau réseau', m: 'Construis ce que tu veux' }) + ST.free.map((f, i) => { const n = Object.keys(f.net.devs).length; return LabUI.carte({ at: `data-free="${i}"`, ic: 'net', t: f.name, m: `${n} appareil${n > 1 ? 's' : ''}` }); }).join('');
  qa('#nlList .sc').forEach(b => b.onclick = () => openEx(b.dataset.id));
  qa('#nlFree .sc').forEach(b => b.onclick = () => { if (b.dataset.new) { let k = 1; while (ST.free.some(f => f.name === 'Réseau ' + k)) k++; ST.free.push({ name: 'Réseau ' + k, net: { devs: {}, links: [], pos: {} } }); store(); openFree(ST.free.length - 1); } else openFree(+b.dataset.free); });
}
function openView() { q('#nlPick').hidden = true; q('#nlView').hidden = false; sel = null; tool = 'sel'; from = null; trace = null; tip = ''; tabOf = {}; outs = {}; hpos = {}; undo = null; stopAnim(); renderBrief(); draw(); win(); tools(); msg(Object.keys(N.devs).length ? 'Clique sur un appareil pour le configurer.' : 'Commence par poser les appareils : clique dessus dans la barre, ou fais-les glisser sur le plan.'); vHaut(); }
function openEx(id) { q('#nlView').dataset.lab = id; const e = X.E.find(x => x.id === id), s = ST.ex[id] || {}; N = s.net ? unpack(s.net) : X.start(e, X.vals(e)); cur = { e }; DEF = e.f(N.v || X.vals(e)); openView(); }
function openFree(i) { q('#nlView').dataset.lab = ''; cur = { free: ST.free[i] }; DEF = null; N = unpack(ST.free[i].net); openView(); }
function reset(v) { keep('Réseau remis à zéro.'); N = X.start(cur.e, v); DEF = cur.e.f(v); sel = null; trace = null; outs = {}; hpos = {}; renderBrief(); change(); }

/* ---------- Consignes ---------- */
function renderBrief() {
  const B = q('#nlBrief');
  if (cur.free) {
    B.innerHTML = `<span class="eyebrow">Réseau libre</span><label class="empty" for="nlName">Nom du réseau</label><input type="text" id="nlName" maxlength="40" autocomplete="off" value="${esc(cur.free.name)}"><p>Construis le réseau que tu veux. Il est enregistré au fur et à mesure.</p><p class="empty">Pour simuler Internet, ajoute un routeur et un serveur avec le service web activé.</p><div class="actions"><button class="btn" id="nlDelNet">Supprimer ce réseau</button></div>`;
    q('#nlName').oninput = ev => { cur.free.name = ev.target.value.trim() || 'Sans nom'; store(); };
    let sure = false; q('#nlDelNet').onclick = ev => { if (!sure) { sure = true; ev.target.textContent = 'Confirmer la suppression'; return; } ST.free = ST.free.filter(f => f !== cur.free); store(); back(); }; return;
  }
  const e = cur.e, [h, ...rows] = DEF.plan;
  B.innerHTML = `<div class="bar"><span class="eyebrow">Niveau ${e.niv} · ${e.min} min</span><span class="empty" id="nlProg"></span></div><h3 style="margin:0">${typo(esc(e.t))}</h3><p>${typo(esc(DEF.ctx))}</p>
<h4>Plan d'adressage</h4><div class="nl-tw"><table><tr>${h.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${typo(esc(x))}</td>`).join('')}</tr>`).join('')}</table></div>
<h4>Objectifs</h4><ol class="nl-goals">${DEF.goals.map((g, i) => `<li data-i="${i}"><details><summary><span class="mk">○</span> <span>${esc(g[0])}</span></summary><p>${typo(esc(g[2]))}</p><details class="nl-sol"><summary>Voir la réponse</summary><pre>${esc(g[3])}</pre></details></details></li>`).join('')}</ol>
<p class="empty">Clique sur un objectif pour avoir un indice.</p>
<div class="nl-done" id="nlDone" hidden><b>Réseau en service ✓</b><ul>${DEF.learn.map(x => `<li>${typo(esc(x))}</li>`).join('')}</ul><div class="actions"><button class="btn" id="nlNext">Exercice suivant</button></div></div>
<div class="actions"><button class="btn" id="nlNew">Refaire avec d'autres adresses</button><button class="btn" id="nlReset">Recommencer</button></div>`;
  q('#nlReset').onclick = () => reset(N.v || X.vals(e)); q('#nlNew').onclick = () => reset(X.vals(e, true));
  const nx = X.E[X.E.indexOf(e) + 1]; if (nx) q('#nlNext').onclick = () => openEx(nx.id); else q('#nlNext').hidden = true;
}
function check() {
  if (!DEF) return; let n = 0; const old = stat.join(); stat = DEF.goals.map(g => { try { return !!g[1](N); } catch (e) { return false; } });
  stat.forEach((r, i) => { if (r) n++; const li = q(`.nl-goals li[data-i="${i}"]`); li.classList.toggle('ok', r); li.classList.toggle('now', !r && stat.indexOf(false) === i); li.querySelector('.mk').textContent = r ? '✓' : '○'; });
  const all = n === stat.length, s = ST.ex[cur.e.id] = Object.assign(ST.ex[cur.e.id] || {}, { n }); q('#nlProg').textContent = `${n}/${stat.length} objectifs`; q('#nlDone').hidden = !all;
  if (all && old !== stat.join() && old) msg('Tous les objectifs sont atteints. Bravo, ton réseau est en service.');
  if (all) s.done = true;
  if (old !== stat.join()) { const B = q('#nlBrief'), t = all ? q('#nlDone') : q('.nl-goals li.now'); if (t && B.scrollHeight > B.clientHeight + 4) B.scrollTop += t.getBoundingClientRect().top - B.getBoundingClientRect().top - B.clientHeight / 3; }
}
function change() { trace = null; draw(); win(); check(); save(); }

/* ---------- Messages et annulation ---------- */
function msg(t, bad, un) { const m = q('#nlMsg'); m.className = 'nl-msg' + (bad ? ' ko' : ''); m.textContent = t; if (un) { const b = document.createElement('button'); b.className = 'link'; b.textContent = 'Annuler'; b.onclick = () => { if (!undo) return; N = undo.n; DEF = cur.e ? cur.e.f(N.v || X.vals(cur.e)) : null; undo = null; sel = null; if (cur.e) renderBrief(); change(); msg('C\'est annulé.'); }; m.append(' ', b); } }
function keep(t) { undo = { n: unpack(pack(N)) }; msg(t, 0, 1); }

/* ---------- Plan ---------- */
const ICON = {
  router: '<ellipse class="ic" cx="0" cy="0" rx="30" ry="20"/><path class="ln" d="M-18 0h11m-4-4l4 4l-4 4M18 0h-11m4-4l-4 4l4 4M0-15v9m-3-3l3 3l3-3M0 15v-9m-3 3l3-3l3 3"/>',
  switch: '<rect class="ic" x="-32" y="-16" width="64" height="32" rx="4"/><path class="ln" d="M-20-5h34m-5-4l5 4l-5 4M20 6h-34m5-4l-5 4l5 4"/>',
  pc: '<rect class="ic" x="-24" y="-20" width="48" height="31" rx="3"/><path class="ln" d="M0 11v8M-12 20h24"/>',
  srv: '<rect class="ic" x="-16" y="-24" width="32" height="46" rx="3"/><path class="ln" d="M-9-14h18M-9-5h18M-9 13h5"/>'
};
function endUp(l, e) { const [a, ia, b, ib] = l, id = e ? b : a, f = e ? ib : ia, d = N.devs[id]; if (d.kind !== 'pc') return S.ifStatus(N, id, f)[1] === 'up'; const o = e ? [a, ia] : [b, ib], od = N.devs[o[0]]; return od.kind === 'pc' || !od.ifs[o[1]].shut; }
function ends(l) { const p = N.pos[l[0]], r = N.pos[l[2]], dx = r.x - p.x, dy = r.y - p.y, L = Math.hypot(dx, dy) || 1, twin = N.links.filter(k => (k[0] === l[0] && k[2] === l[2]) || (k[0] === l[2] && k[2] === l[0])), t = twin.indexOf(l), o = (t - (twin.length - 1) / 2) * 16 * (l[0] === twin[0][0] ? 1 : -1), nx = -dy / L * o, ny = dx / L * o; return { x1: p.x + nx, y1: p.y + ny, x2: r.x + nx, y2: r.y + ny, ux: dx / L, uy: dy / L, L }; }
function draw() {
  const svg = q('#nlSvg'), foc = document.activeElement && document.activeElement.closest && document.activeElement.closest('#nlSvg .dv'), fid = foc && foc.dataset.id; let h = '', t = '';
  N.links.forEach((l, i) => {
    const e = ends(l), cls = l[1].startsWith('Serial') ? 's' : need(l[0], l[2]) === 'croise' ? 'x' : '';
    h += `<g data-link="${i}"><line class="lk ${cls}" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/><line class="lkh" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/></g>`;
    [0, 1].forEach(k => { const d = N.devs[l[k * 2]], f = l[k * 2 + 1], s = k ? -1 : 1, x0 = k ? e.x2 : e.x1, y0 = k ? e.y2 : e.y1, dn = e.uy * s > .45, r = Math.min(dn ? 60 : 40 + 8 * Math.abs(e.ux), e.L * (dn ? .4 : .32)), x = x0 + e.ux * s * r, y = y0 + e.uy * s * r;
      h += `<circle class="${endUp(l, k) ? 'up' : 'dn'}" cx="${x}" cy="${y}" r="6" stroke-width="2"/>`;
      if (labels && f !== 'nic') { const q2 = Math.min(r + 24, e.L * .47), side = Math.abs(e.ux) < .35 ? 34 : 0; let a = ''; if (d.kind === 'router' && d.ifs[f].ip != null) a = ' .' + (d.ifs[f].ip & 255); t += `<text class="pt" x="${x0 + e.ux * s * q2 + side}" y="${y0 + e.uy * s * q2 + (side ? 4 : -13)}">${esc(sh(f) + a)}</text>`; } });
  });
  for (const [id, d] of Object.entries(N.devs)) { const p = N.pos[id], k = kd(d), sub = !labels ? '' : k === 'pc' || k === 'srv' ? (d.ip != null ? n2(d.ip) + '/' + S.plen(d.mask) : 'pas d\'adresse') : k === 'switch' && d.ifs.Vlan1.ip != null ? n2(d.ifs.Vlan1.ip) : '';
    h += `<g class="dv${id === (from ? from.id : sel) ? ' sel' : ''}" data-id="${id}" tabindex="0" role="button" aria-label="${esc(`${KIND[k]} ${id}${sub ? ', ' + sub : ''}`)}" transform="translate(${p.x} ${p.y})"><rect class="hal" x="-46" y="-34" width="92" height="102" rx="10"/>${ICON[k]}<text y="${k === 'router' ? 40 : 42}">${esc(id)}</text>${locked(id) ? '<use href="#i-lock" class="lkx" x="26" y="-36" width="22" height="22"/>' : ''}${sub ? `<text class="ad" y="60">${esc(sub)}</text>` : ''}</g>`; }
  if (!Object.keys(N.devs).length) h += `<text class="emp" x="${W / 2}" y="${H / 2}">Le plan est vide. Pose ton premier appareil.</text>`;
  svg.innerHTML = h + t; svg.classList.toggle('del', tool === 'del'); if (fid) { const g = svg.querySelector(`.dv[data-id="${fid}"]`); if (g) g.focus({ preventScroll: true }); }
}
function tools() {
  q('#nlAdd').innerHTML = ['router', 'switch', 'pc', 'srv'].map(k => `<button class="chip add" data-k="${k}">${svgI({ router: 'router', switch: 'switch', pc: 'pc', srv: 'server' }[k])}${KIND[k]}</button>`).join('');
  q('#nlTool').innerHTML = TOOLS.map(([k, t]) => `${k === 'droit' ? '<span class="empty">Câble</span>' : ''}<button class="chip" data-t="${k}" aria-pressed="${k === tool}">${CAB[k] ? `<svg class="cbl ${k}" viewBox="0 0 26 8" aria-hidden="true"><path d="M1 4h24"/></svg>` : svgI({ sel: 'cursor', ping: 'send', del: 'trash' }[k])}${t}</button>`).join('');
  qa('#nlTool .chip').forEach(b => b.onclick = () => setTool(b.dataset.t));
  qa('#nlAdd .add').forEach(b => {
    let st = null, g = null;
    b.onpointerdown = ev => { st = [ev.clientX, ev.clientY]; b.setPointerCapture(ev.pointerId); };
    b.onpointermove = ev => { if (!st || Math.hypot(ev.clientX - st[0], ev.clientY - st[1]) < 8) return; if (!g) { g = document.createElement('div'); g.className = 'nl-ghost'; g.textContent = KIND[b.dataset.k]; document.body.appendChild(g); } g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px'; };
    b.onpointerup = ev => { if (!g) { st = null; return; } g.remove(); g = null; st = null; b.dataset.skip = 1; setTimeout(() => delete b.dataset.skip, 50); const r = q('#nlSvg').getBoundingClientRect(); if (ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom) addDev(b.dataset.k, pt(ev)); };
    b.onpointercancel = () => { if (g) g.remove(); g = null; st = null; };
    b.onclick = () => { if (!b.dataset.skip) addDev(b.dataset.k); };
  });
}
const HELP = { sel: 'Clique sur un appareil pour le configurer. Fais-le glisser pour le déplacer.', droit: 'Câble droit : clique sur le premier appareil.', croise: 'Câble croisé : clique sur le premier appareil.', serie: 'Câble série (entre routeurs) : clique d\'abord sur le côté DCE, celui qui donne l\'horloge.', ping: 'Clique sur l\'appareil qui envoie le ping.', del: 'Clique sur un appareil ou un câble pour le supprimer.' };
function setTool(t) { tool = t; from = null; pop(); qa('#nlTool .chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); msg(HELP[t]); draw(); }
function pt(ev) { const s = q('#nlSvg'), p = s.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const r = p.matrixTransform(s.getScreenCTM().inverse()); return { x: Math.max(50, Math.min(W - 50, Math.round(r.x))), y: Math.max(38, Math.min(H - 62, Math.round(r.y))) }; }
function freeSpot(k) { const Y = { router: [70, 225, 320], switch: [225, 70, 320], pc: [395, 300, 150], srv: [395, 300, 150] }[k], P = Object.values(N.pos); let best = null, bd = -1; for (const y of Y) for (const x of [200, 500, 800, 350, 650, 90, 910]) { const d = Math.min(999, ...P.map(p => Math.hypot(p.x - x, (p.y - y) * 1.2))); if (d > 115) return { x, y }; if (d > bd) { bd = d; best = { x, y }; } } return best; }
function addDev(k, p) { if (Object.keys(N.devs).length >= 24) return msg('24 appareils au maximum sur un plan.', 1); const pre = { router: 'R', switch: 'SW', pc: 'PC', srv: 'SRV' }[k]; let i = 1; while (N.devs[pre + i]) i++; const id = pre + i; N.devs[id] = X.mk(id, k); N.pos[id] = p || freeSpot(k); delete outs[id]; sel = id; change(); msg(`${id} est posé.` + (k === 'router' ? ' Ses interfaces sont éteintes au départ, comme sur un vrai routeur.' : '')); }
function delDev(id) { if (locked(id)) return msg(`${id} appartient au fournisseur d'accès : tu ne peux pas le supprimer.`, 1); keep(`${id} et ses câbles sont supprimés.`); N.links = N.links.filter(l => l[0] !== id && l[2] !== id); for (const d of Object.values(N.devs)) { if (d.leases) d.leases = d.leases.filter(l => l.mac !== N.devs[id].mac); if (d.remote === id) d.remote = null; } delete N.devs[id]; delete N.pos[id]; delete outs[id]; if (sel === id) sel = null; change(); }
function delLink(i) { const l = N.links[i]; if (!l) return; if (locked(l[0]) && locked(l[2])) return msg('Ce câble appartient au fournisseur d\'accès.', 1); keep(`Câble ${l[0]}–${l[2]} supprimé.`); N.links.splice(i, 1); change(); }

/* ---------- Câblage ---------- */
const need = (a, b) => (N.devs[a].kind === 'switch') !== (N.devs[b].kind === 'switch') ? 'droit' : 'croise';
const used = (id, f) => !!S.linkPeer(N, id, f);
function ports(id) { const d = N.devs[id]; if (d.kind === 'pc') return tool === 'serie' ? [] : ['nic']; return Object.keys(d.ifs).filter(n => !/^Vlan|^Loop|\./.test(n) && (n.startsWith('Serial') === (tool === 'serie')) && !(locked(id) && d.ifs[n].ip == null)); }
function cable(id) {
  if (from && from.id === id) { from = null; draw(); return msg('Choisis deux appareils différents. ' + HELP[tool]); }
  if (from && tool !== 'serie' && need(from.id, id) !== tool) { const a = KIND[kd(N.devs[from.id])], b = KIND[kd(N.devs[id])], w = CAB[need(from.id, id)]; from = null; draw(); return msg(`Entre ${a} et ${b}, il faut un câble ${w}. Règle : droit entre un switch et un autre type d'appareil, croisé dans les autres cas. (Les appareils récents s'adaptent souvent tout seuls, c'est l'auto-MDIX.)`, 1); }
  const P = ports(id), free = P.filter(f => !used(id, f));
  if (!P.length) return msg(tool === 'serie' ? `${id} n'a pas de port série : ce câble relie deux routeurs.` : `${id} n'a pas de port pour ce câble.`, 1);
  if (!free.length) return msg(`${id} n'a plus de port libre.`, 1);
  if (N.devs[id].kind === 'pc') return plug(id, 'nic');
  pop(id, `<b>Port de ${esc(id)}</b><div class="pp">${P.map(f => `<button class="btn" data-f="${f}"${used(id, f) ? ' disabled title="Déjà utilisé"' : ''}>${esc(sh(f))}</button>`).join('')}</div>`);
  qa('#nlPop [data-f]').forEach(b => b.onclick = () => plug(id, b.dataset.f)); const b = q('#nlPop [data-f]:not([disabled])'); if (b) b.focus({ preventScroll: true });
}
function plug(id, f) { pop(); if (!from) { from = { id, f }; draw(); return msg(`${id}${f === 'nic' ? '' : ' (' + sh(f) + ')'} : clique maintenant sur le deuxième appareil.`); } const a = from; from = null; N.links.push([a.id, a.f, id, f]); change(); const l = N.links[N.links.length - 1], ok = endUp(l, 0) && endUp(l, 1); msg(`Câble branché : ${a.id} ↔ ${id}. ` + (ok ? 'Les voyants sont verts.' : tool === 'serie' ? 'Pour allumer la liaison : no shutdown des deux côtés, et clock rate 64000 côté DCE (' + a.id + ').' : 'Voyant rouge : une interface de routeur est encore éteinte (no shutdown).')); }
function pop(id, html) { const p = q('#nlPop'); if (!id) { p.hidden = true; return; } p.innerHTML = html; p.hidden = false; const s = q('#nlSvg'), m = s.getScreenCTM(), r = q('#nlCv').getBoundingClientRect(), x = N.pos[id].x * m.a + m.e - r.left + q('#nlCv').scrollLeft, y = N.pos[id].y * m.d + m.f - r.top; p.style.left = Math.max(4, Math.min(Math.max(r.width, q('#nlCv').scrollWidth) - 276, x + (x > r.width / 2 ? -320 : 44))) + 'px'; p.style.top = Math.max(4, Math.min(r.height - p.offsetHeight - 4, y - 60)) + 'px'; }

/* ---------- Ping et trajet ---------- */
const addrs = id => { const d = N.devs[id]; return d.kind === 'pc' ? (d.ip != null ? [['', d.ip]] : []) : Object.entries(d.ifs).filter(([, i]) => i.ip != null).map(([n, i]) => [sh(n), i.ip]); };
function pingClick(id) {
  if (!from) { if (!addrs(id).length) return msg(`${id} n'a pas encore d'adresse IP : il ne peut rien envoyer.`, 1); from = { id }; draw(); return msg(`${id} envoie. Clique sur le destinataire.`); }
  if (from.id === id) return msg('Clique sur un autre appareil que l\'expéditeur.', 1);
  const A = addrs(id); if (!A.length) { from = null; draw(); return msg(`${id} n'a pas encore d'adresse IP : on ne peut pas l'atteindre.`, 1); }
  if (A.length === 1) return go(from.id, A[0][1], id);
  const a = from.id; pop(id, `<b>Quelle adresse de ${esc(id)} ?</b>${A.map(([n, x]) => `<button class="btn" data-a="${x}">${esc(n)} · ${n2(x)}</button>`).join('')}`); qa('#nlPop [data-a]').forEach(b => b.onclick = () => go(a, +b.dataset.a, id));
}
const WHO = (key) => { const [d, f] = key.split(':'); return f === 'nic' ? '' : /^v\d/.test(f) ? 'Vlan' + f.slice(1) : sh(f); };
function macAt(id, key) { const d = N.devs[id]; return d.kind === 'pc' ? d.mac : S.macOf(id + ':' + (/:v\d/.test(key) ? 'Vlan' + key.split(':v')[1] : key.split(':')[1])); }
function why(r, a, dst) {
  const back = r.aller, w = back ? r.bwhy : r.why, at = back ? r.bat : r.at, st = back ? r.bstop : r.stop, d = N.devs[at], pre = back ? 'L\'aller fonctionne, mais la réponse ne revient pas. ' : '', tgt = back ? 'l\'expéditeur' : n2(dst);
  if (w === 'noroute' || w === 'drop') { if (d.kind === 'pc') return pre + `${at} doit joindre un autre réseau, mais n'a pas de passerelle.`; if (d.kind === 'switch') return pre + `${at} n'a pas de passerelle (ip default-gateway) pour répondre à un autre réseau.`; return pre + `${at} n'a pas de route vers le réseau de ${tgt} : il jette le paquet. Regarde « show ip route » sur ${at}.`; }
  if (w === 'acl') return pre + `Une liste de contrôle d'accès (ACL) de ${at} bloque ce paquet.`;
  if (w === 'nat') return pre + `Le NAT de ${at} ne peut pas traduire cette adresse : vérifie l'ACL et la règle « ip nat inside source ».`;
  if (w === 'loop') return pre + 'Le paquet tourne en rond entre les routeurs : deux routes se renvoient la balle.';
  if (w === 'arp' && st) {
    const T = Object.values(N.devs).find(x => x.id !== at && (x.kind === 'pc' ? x.ip === st.target : Object.values(x.ifs).some(i => i.ip === st.target))), t = n2(st.target);
    const gw = d.kind === 'pc' && st.target === d.gw ? `sa passerelle ${t}` : t;
    if (!T) return pre + `${at} cherche ${gw}, mais aucun appareil n'a cette adresse.`;
    if (!N.links.some(l => l[0] === at || l[2] === at)) return pre + `${at} n'est branché à rien.`; if (!N.links.some(l => l[0] === T.id || l[2] === T.id)) return pre + `${T.id} (${t}) n'est branché à rien.`;
    if (T.kind !== 'pc') { const e = Object.entries(T.ifs).find(([, i]) => i.ip === st.target), s = S.ifStatus(N, T.id, e[0]); if (s[1] !== 'up') return pre + `${T.id} a bien l'adresse ${t}, mais son interface ${sh(e[0])} est ${T.ifs[e[0]].shut ? 'éteinte (no shutdown)' : '« down » : vérifie le câble et l\'autre extrémité'}.`; }
    return pre + `${at} cherche ${gw}, qui est sur ${T.id}, mais ils ne sont pas dans le même réseau de niveau 2. Vérifie les câbles, les VLAN des ports et les trunks.`;
  }
  return pre + 'Le paquet s\'est perdu en route.';
}
function story(L, dst, ret) {
  return L.map(s => { const f = N.devs[s.from], t = N.devs[s.to], direct = s.nh === s.dst, i = WHO(s.fk); return { seg: s, html: `<b>${ret ? 'Retour' : 'Aller'} : ${esc(s.from)} → ${esc(s.to)}</b>. ${direct ? `${esc(n2(s.dst))} est dans un réseau branché sur ${esc(s.from)} : envoi direct.` : f.kind === 'pc' ? `${esc(n2(s.dst))} est dans un autre réseau : ${esc(s.from)} envoie à sa passerelle ${n2(s.nh)}.` : `La table de routage de ${esc(s.from)} indique le prochain saut ${n2(s.nh)}.`}${i ? ` Sortie par ${esc(i)}.` : ''}<br><code>IP ${s.src != null ? n2(s.src) : '?'} → ${n2(s.dst)} · MAC ${macAt(s.from, s.fk)} → ${macAt(s.to, s.tk)}</code>` }; });
}
function go(a, dst, bId) {
  pop(); from = null; if (N.devs[a].kind === 'pc') S.exec(N, a, 'ping ' + n2(dst)); const r = S.ping(N, a, dst, { record: true });
  const F = story(r.trace, dst), B = r.aller && r.at !== a ? story(r.btrace, dst, true) : [];
  trace = { a, b: bId, dst, ok: r.ok, steps: [...F, ...B], why: r.ok ? '' : why(r, a, dst) }; sel = null; draw(); win(); check(); save();
  const res = () => msg(r.ok ? `Réussi : ${a} et ${bId} communiquent (${n2(dst)}).${DEF && stat.every(Boolean) ? ' Tous les objectifs sont atteints. Bravo !' : ''}` : 'Échec : ' + trace.why, !r.ok); play(trace, res);
}
function stopAnim() { cancelAnimationFrame(anim); anim = 0; const e = q('#nlSvg .env'); if (e) e.remove(); }
function play(tr, fin) {
  stopAnim(); q('.nl-plan').scrollIntoView({ block: 'nearest' }); let over = false; const end = () => { if (over || trace !== tr) return; over = true; clearTimeout(late); fin(); }; let late = 0; const legs = []; let last = tr.a; for (const s of tr.steps) for (const [i, x, y] of S.l2path(N, s.seg.fk, s.seg.tk)) { legs.push([x, y, i]); last = y; }
  if (!legs.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
  msg('Le paquet circule…'); const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'env'); g.innerHTML = '<rect x="-15" y="-10" width="30" height="20" rx="2"/><path d="M-13-8L0 3L13-8"/>'; q('#nlSvg').appendChild(g);
  const D = Math.max(260, Math.min(600, 5000 / legs.length)); const t0 = performance.now(); late = setTimeout(() => { if (tr.ok) g.remove(); end(); }, D * legs.length + 1500);
  const f = now => { const T = trace === tr ? Math.max(0, now - t0) / D : 1e9, k = Math.floor(T); if (T > 1e8 || !g.isConnected) { g.remove(); return; }
    if (k >= legs.length) { const p = N.pos[last]; if (!tr.ok) { g.classList.add('ko'); g.setAttribute('transform', `translate(${p.x} ${p.y - 34})`); } else g.remove(); return end(); }
    const [x, y] = legs[k], p = N.pos[x], r = N.pos[y], u = T - k; if (p && r) g.setAttribute('transform', `translate(${p.x + (r.x - p.x) * u} ${p.y + (r.y - p.y) * u})`); anim = requestAnimationFrame(f); };
  anim = requestAnimationFrame(f);
}

/* ---------- Fenêtre de l'appareil ---------- */
const welcome = d => d.kind === 'pc' ? 'Microsoft Windows\n\nTape « help » pour voir les commandes de ce poste.\n\n' : `${d.kind === 'router' ? 'Routeur Cisco 2911' : 'Switch Cisco 2960'}. Tape « enable » pour commencer, « ? » pour l'aide.\n\n`;
function win() {
  const Z = q('#nlWin'); Z.hidden = !sel && !trace;
  if (trace) {
    Z.innerHTML = `<div class="bar"><b>Trajet du ping : ${esc(trace.a)} → ${esc(trace.b)} (${n2(trace.dst)})</b><span><button class="btn" id="nlAgain">Revoir</button> <button class="btn" id="nlClose">Fermer</button></span></div>${trace.ok ? '' : `<div class="nl-tip"><b>Pourquoi ça échoue.</b> ${esc(trace.why)}</div>`}${trace.steps.length ? `<ol class="nl-path">${trace.steps.map(s => `<li>${s.html}</li>`).join('')}</ol><p class="empty" style="margin:0">L'adresse IP reste la même d'un bout à l'autre (sauf avec le NAT). Les adresses MAC changent à chaque saut.</p>` : ''}`;
    const t = trace; q('#nlAgain').onclick = () => play(t, () => msg(t.ok ? 'Réussi.' : 'Échec : ' + t.why, !t.ok)); q('#nlClose').onclick = () => { trace = null; stopAnim(); win(); }; return;
  }
  if (!sel) return; const d = N.devs[sel], k = kd(d);
  if (locked(sel)) { Z.innerHTML = `<b>${typo(esc(sel))}</b><p style="margin:0">Cet appareil est sur Internet, géré par le fournisseur d'accès. Il est déjà réglé : ${addrs(sel).map(([n, x]) => (n ? esc(n) + ' ' : '') + n2(x)).join(', ')}.</p>`; return; }
  const T = k === 'pc' ? [['ip', 'Configuration IP'], ['cli', 'Invite de commandes']] : k === 'srv' ? [['ip', 'Configuration IP'], ['srv', 'Services'], ['cli', 'Invite de commandes']] : [['cli', 'Terminal'], ['if', 'Interfaces']], t = tabOf[sel] || T[0][0];
  Z.innerHTML = `<div class="bar"><b>${typo(esc(sel))}</b><span class="nl-grp">${T.map(([a, b]) => `<button class="chip" data-tb="${a}" aria-pressed="${a === t}">${b}</button>`).join('')}</span></div><div id="nlBody"></div>`;
  qa('#nlWin [data-tb]').forEach(b => b.onclick = () => { tabOf[sel] = b.dataset.tb; win(); }); ({ ip: wIp, cli: wCli, srv: wSrv, if: wIf })[t](q('#nlBody'), d);
}
const fld = (id, l, v, ph) => `<label>${l}<input type="text" id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="decimal" value="${esc(v)}" placeholder="${ph || ''}"></label>`;
const s2 = x => x == null ? '' : n2(x);
function wIp(B, d) {
  const srv = d.role === 'srv', dh = !srv && d.dhcp;
  B.innerHTML = `<form class="nl-frm">${srv ? '' : `<div class="nl-rad"><label><input type="radio" name="nlDh" value="1"${dh ? ' checked' : ''}> Automatique (DHCP)</label><label><input type="radio" name="nlDh" value="0"${dh ? '' : ' checked'}> Adresse fixe</label></div>`}<div class="nl-form">${fld('nlIp', 'Adresse IP', s2(d.ip))}${fld('nlMk', 'Masque de sous-réseau', s2(d.mask))}${fld('nlGw', 'Passerelle par défaut', s2(d.gw))}${fld('nlDns', 'Serveur DNS', s2(d.dns))}</div><div class="actions"><button class="btn" type="submit" id="nlOk"></button></div><div class="nl-msg" id="nlErr" role="alert"></div></form>`;
  const F = ['#nlIp', '#nlMk', '#nlGw', '#nlDns'].map(q), auto = () => { const r = q('input[name=nlDh]:checked'); return !!r && r.value === '1'; };
  const upd = () => { F.forEach(i => i.disabled = auto()); q('#nlOk').textContent = auto() ? 'Demander une adresse' : 'Appliquer'; }; upd(); qa('input[name=nlDh]').forEach(r => r.onchange = upd);
  F[0].onblur = () => { const a = i2(F[0].value); if (a != null && !F[1].value.trim() && !auto()) F[1].value = a >>> 24 < 128 ? '255.0.0.0' : a >>> 24 < 192 ? '255.255.0.0' : '255.255.255.0'; };
  B.querySelector('form').onsubmit = ev => {
    ev.preventDefault(); const er = t => { q('#nlErr').textContent = t; q('#nlErr').className = 'nl-msg ko'; };
    if (auto()) { d.dhcp = true; S.exec(N, d.id, 'ipconfig /renew'); const ok = !!d.dhcpSrv; change(); return msg(ok ? `${d.id} a reçu ${n2(d.ip)} du serveur DHCP ${d.dhcpSrv}.` : `Aucun serveur DHCP n'a répondu : ${d.id} s'est donné une adresse ${n2(d.ip)} (APIPA), inutilisable sur le réseau.`, !ok); }
    const [a, m, g, n] = F.map(i => i.value.trim() ? i2(i.value) : null), bad = F.findIndex((i, k) => i.value.trim() && [a, m, g, n][k] == null);
    if (bad >= 0) { F[bad].focus(); return er('Cette adresse n\'est pas valide : il faut quatre nombres de 0 à 255, séparés par des points.'); }
    if (a == null || m == null) return er('Il faut au moins une adresse IP et un masque.');
    const pl = S.plen(m); if (pl < 1) return er('Ce masque n\'est pas valide : en binaire, tous les 1 doivent être à gauche.');
    if (pl < 31 && a === S.netOf(a, m)) return er('C\'est l\'adresse du réseau : elle ne se donne pas à un poste.'); if (pl < 31 && a === (S.netOf(a, m) | ~m) >>> 0) return er('C\'est l\'adresse de broadcast : elle ne se donne pas à un poste.');
    if (d.dhcpSrv) S.exec(N, d.id, 'ipconfig /release');
    if (!srv) d.dhcp = false; d.dhcpSrv = null; d.ip = a; d.mask = m; d.gw = g; d.dns = n; d.arp = {}; change();
    const dup = Object.values(N.devs).find(x => x.id !== d.id && (x.kind === 'pc' ? x.ip === a : Object.values(x.ifs).some(i => i.ip === a)));
    dup ? msg(`Attention : ${dup.id} a déjà l'adresse ${n2(a)}.`, 1) : g != null && S.netOf(g, m) !== S.netOf(a, m) ? msg(`Attention : la passerelle ${n2(g)} n'est pas dans le réseau de ${d.id}. Il ne pourra pas la joindre.`, 1) : msg(`${d.id} est réglé sur ${n2(a)}/${pl}.`);
  };
}
function wSrv(B, d) {
  const c = d.dhcpC || {}, recs = d.recs || (d.recs = []);
  B.innerHTML = `<div class="nl-srv"><label class="nl-ck"><input type="checkbox" id="nlWeb"${d.web ? ' checked' : ''}> <b>Web</b> (HTTP, port 80)</label>
<div><label class="nl-ck"><input type="checkbox" id="nlDnsOn"${d.dnsOn ? ' checked' : ''}> <b>DNS</b> (port 53)</label>${recs.length ? `<ul class="nl-recs">${recs.map((r, i) => `<li><code>${esc(r[0])} → ${esc(r[1])}</code> <button class="link" data-rm="${i}">Retirer</button></li>`).join('')}</ul>` : ''}
<form id="nlRec" class="nl-form"><label>Nom (enregistrement A)<input type="text" id="nlRn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="intranet.exemple.local"></label>${fld('nlRa', 'Adresse IPv4', '')}<div class="actions"><button class="btn" type="submit">Ajouter</button></div></form></div>
<form id="nlDhF"><label class="nl-ck"><input type="checkbox" id="nlDhOn"${d.dhcpOn ? ' checked' : ''}> <b>DHCP</b> (ports 67 et 68)</label><div class="nl-form">${fld('nlDn', 'Réseau distribué', c.net || '')}${fld('nlDm', 'Masque', c.mask || '')}${fld('nlDg', 'Passerelle donnée', c.gw || '')}${fld('nlDd', 'DNS donné', c.dns || '')}${fld('nlDf', 'Première adresse', c.first || '')}</div><div class="actions"><button class="btn" type="submit">Enregistrer le DHCP</button></div></form></div>`;
  q('#nlWeb').onchange = e => { d.web = e.target.checked; change(); msg(`Service web ${d.web ? 'activé' : 'arrêté'} sur ${d.id}.`); };
  q('#nlDnsOn').onchange = e => { d.dnsOn = e.target.checked; change(); msg(`Service DNS ${d.dnsOn ? 'activé' : 'arrêté'} sur ${d.id}.`); };
  q('#nlDhOn').onchange = e => { if (!e.target.checked) { d.dhcpOn = false; change(); msg(`Service DHCP arrêté sur ${d.id}.`); } else if (d.dhcpC) { d.dhcpOn = true; change(); msg(`Service DHCP activé sur ${d.id}.`); } else msg('Remplis la plage à distribuer, puis « Enregistrer le DHCP ».'); };
  qa('[data-rm]').forEach(b => b.onclick = () => { recs.splice(+b.dataset.rm, 1); change(); });
  q('#nlRec').onsubmit = e => { e.preventDefault(); const n = q('#nlRn').value.trim().toLowerCase(), a = i2(q('#nlRa').value); if (!/^(?=.*[a-z])[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(n)) return msg('Ce nom n\'est pas valide : lettres, chiffres, points et tirets.', 1); if (a == null) return msg('L\'adresse IPv4 n\'est pas valide.', 1); d.recs = recs.filter(r => r[0] !== n).concat([[n, n2(a)]]); change(); msg(`Enregistrement ajouté : ${n} → ${n2(a)}.` + (d.dnsOn ? '' : ' Pense à activer le service DNS.')); };
  q('#nlDhF').onsubmit = e => { e.preventDefault(); const v = { net: '#nlDn', mask: '#nlDm', gw: '#nlDg', dns: '#nlDd', first: '#nlDf' }, o = {}; for (const k in v) { const s = q(v[k]).value.trim(), x = i2(s); if (s ? x == null : k !== 'dns' && k !== 'gw') return msg('DHCP : vérifie le réseau, le masque et la première adresse.', 1); o[k] = s ? n2(x) : ''; }
    const m = i2(o.mask); if (S.plen(m) < 1 || i2(o.net) !== S.netOf(i2(o.net), m)) return msg('DHCP : l\'adresse du réseau ne correspond pas au masque.', 1); if (S.netOf(i2(o.first), m) !== i2(o.net)) return msg('DHCP : la première adresse n\'est pas dans ce réseau.', 1);
    X.setSrv(d, { dhcp: o }); change(); msg(`${d.id} distribue des adresses à partir de ${o.first}.`); };
}
function wIf(B, d) {
  const R = Object.keys(d.ifs).filter(n => used(d.id, n) || d.ifs[n].ip != null || d.ifs[n].encap != null || (d.kind === 'router' && !n.includes('.'))).map(n => { const i = d.ifs[n], p = S.linkPeer(N, d.id, n), s = S.ifStatus(N, d.id, n), sw = d.kind === 'switch' && !n.startsWith('Vlan'); return `<tr><td>${typo(esc(sh(n)))}</td><td>${s[1] === 'up' ? 'active' : i.shut ? 'éteinte (shutdown)' : 'sans liaison'}</td><td>${sw ? (i.mode === 'trunk' ? 'trunk' : 'access, VLAN ' + i.vlan) : i.ip != null ? n2(i.ip) + '/' + S.plen(i.mask) + (i.encap != null ? ', VLAN ' + i.encap : '') : '—'}</td><td>${p ? esc(p[0] + (p[1] === 'nic' ? '' : ' ' + sh(p[1]))) : '—'}</td></tr>`; });
  B.innerHTML = R.length ? `<div class="nl-tw"><table class="nl-tb"><tr><th>Interface</th><th>État</th><th>${d.kind === 'switch' ? 'Mode' : 'Adresse'}</th><th>Branchée à</th></tr>${R.join('')}</table></div>` : '<p class="empty">Aucun câble branché sur ce switch.</p>';
}
function eff(d) { return (d.kind === 'pc' && d.remote && !d.pend && N.devs[d.remote]) || d; }
function wCli(B, d) {
  const id = d.id; if (!outs[id]) outs[id] = welcome(d);
  B.innerHTML = `<div class="termw"><pre class="term" tabindex="0" aria-label="Terminal de ${esc(id)}"></pre><div class="term-in"><label class="ps" for="nlIn"></label><input type="text" id="nlIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div></div><div class="nl-tip" id="nlTip" hidden></div><div class="term-keys" style="margin-top:8px"><button class="btn" id="nlTab">Tab</button><button class="btn" id="nlHelp">?</button></div>`;
  const out = B.querySelector('.term'), ps = B.querySelector('.ps'), inp = q('#nlIn'), isPc = () => eff(d).kind === 'pc';
  const paint = () => { LabUI.term(out, outs[id]); ps.textContent = S.prompt(d, N); inp.type = eff(d).pend && eff(d).pend.secret ? 'password' : 'text'; out.scrollTop = out.scrollHeight; const t = q('#nlTip'); t.hidden = !tip; t.textContent = tip; };
  const write = s => { outs[id] = (outs[id] + s).split('\n').slice(-500).join('\n'); };
  const run = raw => {
    const e = eff(d), sec = (d.pend && d.pend.secret) || (e.pend && e.pend.secret); write(S.prompt(d, N) + (sec ? '' : raw) + '\n'); if (raw.trim() && !sec) d.hist = (d.hist || []).concat(raw).slice(-50); hpos[id] = (d.hist || []).length;
    let b = null; try { b = CiscoLabs.before(N, id); } catch (x) { } const r = S.exec(N, id, raw); if (r.out) write(r.out.replace(/\n?$/, '\n'));
    for (const x of Object.values(N.devs)) if (x.logq && x.logq.length) { if (x.id !== id) outs[x.id] = (outs[x.id] || welcome(x)) + x.logq.join('\n') + '\n'; x.logq = []; }
    tip = ''; try { tip = CiscoLabs.coach(N, b, raw, r.out, { tasks: DEF ? DEF.goals : [], devs: Object.keys(N.devs) }) || ''; } catch (x) { }
    inp.value = r.keep != null ? r.keep : ''; paint(); draw(); check(); save();
  };
  const help = () => { if (isPc()) return run('help'); const v = inp.value.replace(/\?$/, ''); write(S.prompt(d, N) + v + '?\n'); const r = S.exec(N, id, v + '?'); if (r.out) write(r.out + '\n'); inp.value = v; paint(); };
  const comp = () => { if (!isPc() && !eff(d).pend) inp.value = S.complete(eff(d), inp.value); inp.focus(); };
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); run(inp.value); } else if (e.key === 'Tab' && !e.shiftKey && inp.value) { e.preventDefault(); comp(); } else if (e.key === '?' && !isPc() && !eff(d).pend) { e.preventDefault(); help(); } else if (/^z$/i.test(e.key) && e.ctrlKey) { e.preventDefault(); inp.value = ''; run('^Z'); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const h = d.hist || []; let p = hpos[id] == null ? h.length : hpos[id]; p = Math.max(0, Math.min(h.length, p + (e.key === 'ArrowUp' ? -1 : 1))); hpos[id] = p; inp.value = h[p] || ''; } };
  // Coller plusieurs lignes : elles sont exécutées l'une après l'autre
  inp.onpaste = e => { const t = (e.clipboardData || { getData: () => '' }).getData('text'); if (!/\n/.test(t.trim())) return; e.preventDefault(); t.split(/\r?\n/).filter(x => x.trim()).forEach(run); };
  q('#nlTab').onclick = comp; q('#nlHelp').onclick = () => { help(); inp.focus(); }; out.onclick = () => { if (!String(getSelection())) inp.focus({ preventScroll: true }); };
  paint(); if (matchMedia('(pointer:fine)').matches) inp.focus({ preventScroll: true });
}

/* ---------- Souris, doigt et clavier sur le plan ---------- */
function act(id) { if (tool === 'del') return delDev(id); if (tool === 'ping') return pingClick(id); if (CAB[tool]) return cable(id); if (sel !== id) tip = ''; sel = id; trace = null; stopAnim(); draw(); win(); if (!locked(id)) msg(`${id} est ouvert sous le plan.`); const w = q('#nlWin'); if (w.getBoundingClientRect().bottom > innerHeight) w.scrollIntoView({ block: 'nearest' }); }
const svg = q('#nlSvg');
svg.addEventListener('pointerdown', e => { const g = e.target.closest('.dv'), l = e.target.closest('[data-link]'); if (g) { const p = pt(e), o = N.pos[g.dataset.id]; drag = { id: g.dataset.id, dx: o.x - p.x, dy: o.y - p.y, x: e.clientX, y: e.clientY, mv: false }; svg.setPointerCapture(e.pointerId); e.preventDefault(); } else { pop(); if (l && tool === 'del') delLink(+l.dataset.link); } });
svg.addEventListener('pointermove', e => { if (!drag) return; if (!drag.mv && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; if (!drag.mv) { drag.mv = true; stopAnim(); pop(); } const p = pt(e); N.pos[drag.id] = { x: Math.max(50, Math.min(W - 50, p.x + drag.dx)), y: Math.max(38, Math.min(H - 62, p.y + drag.dy)) }; draw(); });
const drop = e => { if (!drag) return; const d = drag; drag = null; if (d.mv) save(); else if (e.type === 'pointerup') act(d.id); };
svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
svg.addEventListener('keydown', e => { const g = e.target.closest('.dv'); if (!g) return; const id = g.dataset.id, k = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(id); } else if (e.key === 'Delete') { e.preventDefault(); delDev(id); } else if (k) { e.preventDefault(); const p = N.pos[id]; N.pos[id] = { x: Math.max(50, Math.min(W - 50, p.x + k[0])), y: Math.max(38, Math.min(H - 62, p.y + k[1])) }; draw(); save(); } });
q('#nlPop').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); setTool(tool); } });
q('#nlLab').onclick = e => { labels = !labels; e.target.textContent = (labels ? 'Cacher' : 'Afficher') + ' les ports et adresses'; draw(); };
function back() { stopAnim(); N = null; cur = null; q('#nlView').hidden = true; q('#nlPick').hidden = false; renderList(); vHaut(); }
q('#nlBack').onclick = back; q('#nlPick').addEventListener('labs', () => { stopAnim(); renderList(); });
renderList();
const go2 = document.getElementById('ciToNet'); if (go2) go2.onclick = () => document.querySelector('#sideNav button[data-tab="netlab"]').click();
return { get N() { return N; }, openEx, openFree, act, setTool, pack, unpack, back, get trace() { return trace; }, get stat() { return stat; } };
})();
