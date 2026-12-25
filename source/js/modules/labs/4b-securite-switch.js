/* =====================================================================
   Simulateur Cisco : sécurité des switchs, sans document ni page.
   DHCP snooping, inspection ARP (DAI), BPDU guard, sécurité des ports, ports désactivés après une erreur (err-disabled).
   Règles et affichages comparés à la documentation Cisco le 25/12/2026 (sources : docs/decisions.md et page « Ce qui est simulé »).
   Réglages : d.plus.sn (snooping), d.plus.da (inspection ARP), d.plus.aa (listes ARP), d.plus.ed (errdisable recovery),
     d.plus.pfd et d.plus.bgd (PortFast et BPDU guard par défaut) ; par port : snt, snr, dat, dal, bpno, pfno, ps.fix.
   Mémoire de l'appareil, perdue au redémarrage : d.sec = { err, lie, dyn, bad, nb, last, sn, da }.
   Le moteur (4-cisco-moteur.js) appelle SEC : trame() à chaque passage d'un appareil au suivant, dhcp() pour un bail, surveille() après chaque commande.
   Un poste qui se fait passer pour une autre adresse (pc.ment) est posé par un exercice : aucune commande ne le fait.
   ===================================================================== */
(() => {
'use strict';
const S = CiscoSim, X = S._, { add, HELP, SEC, forIfs, isSwPort, physUp, setMode, fmtVlist } = X, { ip2n, n2ip, shortIf, macOf, l2path, l2graph, linkPeer } = S;
const MAL = '% Invalid input detected at \'^\' marker.', SW = 'switch', HM = /^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i;
const plus = d => (d.plus = d.plus || {}), vu = (d, k) => { d.seen[k] = true; }, tri = L => [...new Set(L)].sort((a, b) => a - b);
const range = (d, k, v) => { const x = plus(d); if (v == null || v === false || (typeof v === 'object' && !Object.values(v).some(y => y != null && y !== false && !(Array.isArray(y) && !y.length)))) delete x[k]; else x[k] = v; if (!Object.keys(x).length) delete d.plus; return ''; };
const lit = (d, k) => (d.plus && d.plus[k]) || {}, regle = (d, k, o) => { const n = Object.assign({}, lit(d, k), o); for (const c of Object.keys(n)) if (n[c] == null || n[c] === false || (Array.isArray(n[c]) && !n[c].length)) delete n[c]; return range(d, k, n); };
const liste = l => l.split(',').flatMap(p => { const [a, b] = p.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, k) => a + k); });
const vlanDe = k => { const m = /:v(\d+)$/.exec(k); return m ? +m[1] : null; };
const sec = (d, k) => { const s = d.sec = d.sec || {}; return s[k] = s[k] || (k === 'lie' ? [] : {}); }, voir = (d, k) => (d.sec && d.sec[k]) || (k === 'lie' ? [] : {});
const log = (d, ...l) => { d.logq = (d.logq || []).concat(l).slice(-12); };
const ports = d => Object.keys(d.ifs).filter(n => isSwPort(d, n)).sort(X.ifSort);
const heure = d => { const t = X.clockNow(d), z = x => String(x).padStart(2, '0'); return `${z(t.getHours())}:${z(t.getMinutes())}:${z(t.getSeconds())} UTC ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][t.getDay()]} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][t.getMonth()]} ${t.getDate()} ${t.getFullYear()}`; };

/* ---------- DHCP snooping ---------- */
const snoop = (d, v) => { const s = lit(d, 'sn'); return !!s.on && (s.vl || []).includes(v); };
/* Le poste pc demande une adresse, l'appareil o (serveur ou relais) répond. Rend { ko : pourquoi, lie(bail) : écrit la table }. */
SEC.dhcp = (N, C, pc, o) => {
  const P = l2path(N, pc.id + ':nic', o.key), tables = [], r = { ko: null, lie: () => {} }; let o82 = false;
  for (const l of P) {
    const d = N.devs[l[2]], v = vlanDe(l[4]), n = l[6]; if (d.kind !== 'switch' || v == null) continue;
    if ((voir(d, 'bad')[n] || []).includes(pc.mac)) { compte(d, n, pc.mac); r.ko = { type: 'ps', sw: d.id, port: n }; return r; }
    if (!snoop(d, v)) continue; const s = lit(d, 'sn'), sn = sec(d, 'sn');
    if (!d.ifs[n].snt) {
      if (o82 && !s.allow) { sn.d = (sn.d || 0) + 1; r.ko = { type: 'opt82', sw: d.id, port: n, v }; return r; }
      tables.push([d, v, n]); if (!s.noopt) o82 = true;
    }
    sn.f = (sn.f || 0) + 1;
  }
  const srv = N.devs[o.dev]; if (o82 && srv.kind !== 'pc' && !(srv.plus && srv.plus.o82)) { r.ko = { type: 'opt82srv', sw: srv.id }; return r; }
  for (const l of P.slice().reverse()) {
    const d = N.devs[l[1]], v = vlanDe(l[3]), n = l[5]; if (d.kind !== 'switch' || v == null || !snoop(d, v)) continue; const sn = sec(d, 'sn');
    if (!d.ifs[n].snt) { sn.d = (sn.d || 0) + 1; sn.u = (sn.u || 0) + 1; log(d, `%DHCP_SNOOPING-5-DHCP_SNOOPING_UNTRUSTED_PORT: DHCP_SNOOPING drop message on untrusted port, message type: DHCPOFFER, MAC sa: ${srv.kind === 'pc' ? srv.mac : macOf(o.dev + ':' + o.ifn)}`); r.ko = { type: 'offre', sw: d.id, port: n, v, srv: o.dev }; return r; }
    sn.f = (sn.f || 0) + 1;
  }
  r.lie = b => { for (const [d, v, n] of tables) { d.sec.lie = voir(d, 'lie').filter(x => !(x.mac === pc.mac && x.v === v)).concat({ mac: pc.mac, ip: b.ip, v, n, t: Date.now(), j: b.j || 1 }); } };
  return r;
};
/* Entre un relais et son serveur : chaque port d'entrée d'un VLAN surveillé doit être sûr */
SEC.relais = (N, p) => [...p.trace, ...p.btrace].every(h => l2path(N, h.fk, h.tk).every(l => { const d = N.devs[l[2]], v = vlanDe(l[4]); if (d.kind !== 'switch' || v == null || !snoop(d, v) || d.ifs[l[6]].snt) return true; const sn = sec(d, 'sn'); sn.d = (sn.d || 0) + 1; sn.u = (sn.u || 0) + 1; return false; }));

/* ---------- Inspection ARP ---------- */
/* Ce que dit le switch d de la paire adresse IP / adresse MAC vue dans le VLAN v : null = bonne, sinon le motif du refus */
function juge(d, v, ip, mac) {
  const f = (lit(d, 'da').f || {})[v], L = f && lit(d, 'aa')[f.n];
  if (L) for (const r of L) if ((r.ip == null || r.ip === ip) && (r.mac == null || r.mac === mac)) return r.act === 'permit' ? null : 'acl';
  if (f && f.s) return 'acl'; return voir(d, 'lie').some(l => l.v === v && l.ip === ip && l.mac === mac) ? null : 'bail';
}
/* Un message ARP (ip est à mac) va de k1 à k2 : le premier switch qui le refuse, ou null */
function inspecte(N, k1, k2, ip, mac, rep) {
  for (const l of l2path(N, k1, k2)) {
    const d = N.devs[l[2]], v = vlanDe(l[4]), n = l[6]; if (d.kind !== 'switch' || v == null) continue;
    if ((voir(d, 'bad')[n] || []).includes(mac)) return { type: 'ps', sw: d.id, port: n, v, ip, mac };
    if (!(lit(d, 'da').vl || []).includes(v) || d.ifs[n].dat) continue;
    const m = juge(d, v, ip, mac); if (m) return { type: 'dai', motif: m, sw: d.id, port: n, v, ip, mac, rep };
  }
  return null;
}
/* Écrit le refus sur le switch : compteur et message */
function compte(d, n, mac) { const nb = sec(d, 'nb'); nb[n] = (nb[n] || 0) + 1; d.seen['violation ' + n] = true; sec(d, 'last')[n] = mac; const p = d.ifs[n].ps; if (p && p.viol === 'restrict') log(d, viol(n, mac)); }
function refus(N, z, vers) {
  const d = N.devs[z.sw]; if (z.type === 'ps') return compte(d, z.port, z.mac);
  const a = sec(d, 'da')[z.v] = voir(d, 'da')[z.v] || { f: 0, b: 0, a: 0, p: 0, q: 0 }; a[z.motif === 'acl' ? 'a' : 'b']++;
  log(d, `%SW_DAI-4-${z.motif === 'acl' ? 'ACL_DENY' : 'DHCP_SNOOPING_DENY'}: 1 Invalid ARPs (${z.rep ? 'Res' : 'Req'}) on ${shortIf(z.port)}, vlan ${z.v}.([${z.mac}/${n2ip(z.ip)}/${z.rep ? vers.mac : '0000.0000.0000'}/${n2ip(vers.ip)}/${heure(d)}])`);
}
function admis(N, k1, k2, ip, mac) { for (const l of l2path(N, k1, k2)) { const d = N.devs[l[2]], v = vlanDe(l[4]); if (d.kind !== 'switch' || v == null || !(lit(d, 'da').vl || []).includes(v)) continue; const a = sec(d, 'da')[v] = voir(d, 'da')[v] || { f: 0, b: 0, a: 0, p: 0, q: 0 }; a.f++; if (!d.ifs[l[6]].dat) { const f = (lit(d, 'da').f || {})[v], L = f && lit(d, 'aa')[f.n]; a[L && L.some(r => r.ip === ip && r.mac === mac) ? 'q' : 'p']++; } } }
/* L'appareil dev cherche h.target et trouve nx. Rend null (rien à dire), { ko } (demande ou réponse ARP jetée) ou { par } (un autre poste a répondu à sa place). */
SEC.trame = (C, dev, h, nx, macNx) => {
  const N = C.N; if (C.sec == null) C.sec = Object.values(N.devs).some(d => (d.ment && !d.off) || (d.kind === 'switch' && !d.off && (lit(d, 'da').vl || (d.sec && d.sec.bad && Object.keys(d.sec.bad).length)))); if (!C.sec) return null;
  const d = N.devs[dev], ifn = h.key.slice(dev.length + 1).replace(/^v(?=\d)/, 'Vlan'), mac = d.kind === 'pc' ? d.mac : macOf(dev + ':' + ifn), src = h.src != null ? h.src : d.ip, seg = C.find(h.key);
  const L = Object.values(N.devs).filter(x => x.ment && !x.off && x.id !== dev && x.id !== nx.dev && x.ment.some(a => ip2n(a) === h.target) && C.find(x.id + ':nic') === seg);
  for (const x of L) { const z = inspecte(N, x.id + ':nic', h.key, h.target, x.mac, true); if (z) { if (C.note) refus(N, z, { ip: src, mac }); continue; } const o = C.owners.find(q => q.dev === x.id); if (o) return { par: o }; }
  const q = inspecte(N, h.key, nx.key, src, mac, false); if (q) { if (C.note) refus(N, q, { ip: h.target }); return { ko: q }; }
  const p = inspecte(N, nx.key, h.key, h.target, macNx, true); if (p) { if (C.note) refus(N, p, { ip: src, mac }); return { ko: p }; }
  if (C.note) { admis(N, h.key, nx.key, src, mac); admis(N, nx.key, h.key, h.target, macNx); } return null;
};

/* ---------- Ports désactivés ---------- */
const viol = (n, mac) => `%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address ${mac} on port ${n}.`;
const bas = n => [`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to down`, `%LINK-3-UPDOWN: Interface ${n}, changed state to down`];
function coupe(d, n, r, avant) { sec(d, 'err')[n] = { r, t: Date.now() }; const e = `%PM-4-ERR_DISABLE: ${r} error detected on ${shortIf(n)}, putting ${shortIf(n)} in err-disable state`; if (r === 'psecure-violation') log(d, e, avant, ...bas(n)); else log(d, avant, e, ...bas(n)); }
/* PortFast en service : réglé sur le port, ou par défaut sur un port qui n'est pas un trunk */
const edge = (d, n) => { const i = d.ifs[n]; if (i.pfno) return false; return i.mode === 'trunk' ? i.portfast === 'trunk' : !!i.portfast || !!(d.plus && d.plus.pfd); };
const garde = (d, n) => { const i = d.ifs[n]; return i.bpdug || (!!(d.plus && d.plus.bgd) && !i.bpno && edge(d, n)); };
/* Les adresses MAC qui parlent derrière le port n */
function derriere(N, d, n) {
  const E = l2graph(N), Q = [], pas = new Set(), moi = d.id + ':'; for (const k in E) if (k.startsWith(moi)) for (const e of E[k]) if (e[4] === n && e[2] === d.id && !e[0].startsWith(moi)) Q.push(e[0]);
  const M = []; while (Q.length) { const k = Q.shift(); if (pas.has(k)) continue; pas.add(k); const id = k.split(':')[0], x = N.devs[id], f = k.slice(id.length + 1).replace(/^v(?=\d)/, 'Vlan');
    if (x.kind === 'pc') { if (f === 'nic') M.push(x.mac); } else if (x.ifs[f] && (x.kind === 'router' || x.ifs[f].ip != null)) M.push(macOf(id + ':' + f)); for (const e of E[k] || []) if (!e[0].startsWith(moi)) Q.push(e[0]); }
  return [...new Set(M)];
}
const secu = (d, n) => { const p = d.ifs[n].ps; return p ? [...(p.fix || []), ...(p.sticky ? p.macs : []), ...(voir(d, 'dyn')[n] || [])] : []; };
function psec(N, d) {
  const L = ports(d).filter(n => d.ifs[n].ps && d.ifs[n].ps.on), B = voir(d, 'bad'), D = voir(d, 'dyn'); for (const n of Object.keys(B)) if (!L.includes(n) || !physUp(N, d.id, n)) delete B[n]; for (const n of Object.keys(D)) if (!L.includes(n) || !physUp(N, d.id, n)) delete D[n];
  for (const n of L) {
    if (!physUp(N, d.id, n)) continue; const p = d.ifs[n].ps, mal = []; if (p.sticky && D[n]) { p.macs = [...new Set([...p.macs, ...D[n]])]; delete D[n]; }   // « sticky » garde aussi les adresses déjà apprises
    for (const m of derriere(N, d, n)) { const T = secu(d, n); if (T.includes(m)) continue;
      if (L.some(o => o !== n && d.ifs[o].vlan === d.ifs[n].vlan && secu(d, o).includes(m))) { mal.push(m); continue; }
      if (T.length < p.max) { if (p.sticky) p.macs.push(m); else { const y = sec(d, 'dyn'); y[n] = (y[n] || []).concat(m); } } else mal.push(m); }
    const T = secu(d, n); if (T.length && !mal.length) sec(d, 'last')[n] = voir(d, 'last')[n] || T[T.length - 1];
    if (!mal.length) { if (voir(d, 'bad')[n]) delete d.sec.bad[n]; continue; }
    if (p.viol === 'shutdown') { compte(d, n, mal[0]); if (voir(d, 'dyn')[n]) delete d.sec.dyn[n]; if (voir(d, 'bad')[n]) delete d.sec.bad[n]; coupe(d, n, 'psecure-violation', viol(n, mal[0])); }
    else { const neuf = mal.filter(m => !(voir(d, 'bad')[n] || []).includes(m)); sec(d, 'bad')[n] = mal; for (const m of neuf) compte(d, n, m); }
  }
}
function bpdu(N, d) {
  for (const n of ports(d)) { if (!garde(d, n) || !physUp(N, d.id, n)) continue; const p = linkPeer(N, d.id, n), o = N.devs[p[0]]; if (o.kind !== 'switch' || !isSwPort(o, p[1])) continue;
    coupe(d, n, 'bpduguard', `%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port ${n} with BPDU Guard enabled. Disabling port.`); }
}
/* Après chaque commande et chaque changement de câble : un port doit-il se couper, ou se rallumer tout seul ? */
SEC.surveille = N => {
  for (const d of Object.values(N.devs)) { if (d.kind !== 'switch' || d.off) continue;
    const E = voir(d, 'err'), R = lit(d, 'ed'); for (const n of Object.keys(E)) { if (!d.ifs[n] || d.ifs[n].shut) { delete E[n]; continue; } if ((R.c || []).includes(E[n].r) && Date.now() - E[n].t >= (R.i || 300) * 1000) { log(d, `%PM-4-ERR_RECOVER: Attempting to recover from ${E[n].r} err-disable state on ${shortIf(n)}`); delete E[n]; } }
    bpdu(N, d); psec(N, d); }
};
S.surveille = SEC.surveille;

/* ---------- Commandes ---------- */
const G = (c, f) => add('conf', c, f, SW), P = (c, f) => add('swport ifr', c, (N, d, a) => forIfs(N, d, (i, n) => f(i, a, d, n, N)) || '', SW), V = (c, f) => add('priv', c, f, SW);
G('ip dhcp snooping', (N, d) => regle(d, 'sn', { on: 1 })); G('no ip dhcp snooping', (N, d) => regle(d, 'sn', { on: null }));
const vlans = (d, k, l, non) => { const a = lit(d, k).vl || [], v = liste(l); return regle(d, k, { vl: non ? a.filter(x => !v.includes(x)) : tri(a.concat(v)) }); };
G('ip dhcp snooping vlan VLIST', (N, d, [l]) => vlans(d, 'sn', l)); G('no ip dhcp snooping vlan VLIST', (N, d, [l]) => vlans(d, 'sn', l, 1));
G('ip dhcp snooping information option', (N, d) => regle(d, 'sn', { noopt: null })); G('no ip dhcp snooping information option', (N, d) => regle(d, 'sn', { noopt: 1 }));
G('ip dhcp snooping information option allow-untrusted', (N, d) => regle(d, 'sn', { allow: 1 })); G('no ip dhcp snooping information option allow-untrusted', (N, d) => regle(d, 'sn', { allow: null }));
G('ip dhcp snooping verify mac-address', (N, d) => regle(d, 'sn', { nover: null })); G('no ip dhcp snooping verify mac-address', (N, d) => regle(d, 'sn', { nover: 1 }));
const met = (i, k, v) => { if (v == null) delete i[k]; else i[k] = v; return ''; };
P('ip dhcp snooping trust', i => met(i, 'snt', 1)); P('no ip dhcp snooping trust', i => met(i, 'snt'));
P('ip dhcp snooping limit rate N', (i, [r]) => +r < 1 || +r > 2048 ? MAL : met(i, 'snr', +r)); P('no ip dhcp snooping limit rate', i => met(i, 'snr')); P('no ip dhcp snooping limit rate N', i => met(i, 'snr'));
/* Routeur, serveur DHCP ou relais : il refuse une demande qui porte l'option 82 sans adresse de relais, sauf avec cette commande */
add('conf', 'ip dhcp relay information trust-all', (N, d) => range(d, 'o82', 1), 'router'); add('conf', 'no ip dhcp relay information trust-all', (N, d) => range(d, 'o82', null), 'router');
G('ip arp inspection vlan VLIST', (N, d, [l]) => vlans(d, 'da', l)); G('no ip arp inspection vlan VLIST', (N, d, [l]) => vlans(d, 'da', l, 1));
P('ip arp inspection trust', i => met(i, 'dat', 1)); P('no ip arp inspection trust', i => met(i, 'dat'));
P('ip arp inspection limit rate N', (i, [r]) => +r > 2048 ? MAL : met(i, 'dal', +r)); P('ip arp inspection limit none', i => met(i, 'dal', 'none')); P('no ip arp inspection limit', i => met(i, 'dal'));
G('ip arp inspection validate LINE', (N, d, [l]) => { const O = ['src-mac', 'dst-mac', 'ip'], w = l.trim().toLowerCase().split(/\s+/); return w.every(x => O.includes(x)) ? regle(d, 'da', { val: O.filter(x => w.includes(x)) }) : MAL; });
G('no ip arp inspection validate', (N, d) => regle(d, 'da', { val: null })); G('no ip arp inspection validate LINE', (N, d, [l]) => regle(d, 'da', { val: (lit(d, 'da').val || []).filter(x => !l.toLowerCase().split(/\s+/).includes(x)) }));
const filtre = (d, n, l, s) => { const f = Object.assign({}, lit(d, 'da').f); for (const v of liste(l)) { if (n) f[v] = s ? { n, s: 1 } : { n }; else delete f[v]; } return regle(d, 'da', { f: Object.keys(f).length ? f : null }); };
G('ip arp inspection filter WORD vlan VLIST', (N, d, [n, l]) => filtre(d, n, l)); G('ip arp inspection filter WORD vlan VLIST static', (N, d, [n, l]) => filtre(d, n, l, 1));
G('no ip arp inspection filter WORD vlan VLIST', (N, d, [, l]) => filtre(d, null, l)); G('no ip arp inspection filter WORD vlan VLIST static', (N, d, [n, l]) => filtre(d, n, l));
G('arp access-list WORD', (N, d, [n]) => { const a = plus(d).aa = lit(d, 'aa'); a[n] = a[n] || []; d.cur = n; setMode(d, 'arpacl'); return ''; });
G('no arp access-list WORD', (N, d, [n]) => { const a = Object.assign({}, lit(d, 'aa')); delete a[n]; return range(d, 'aa', Object.keys(a).length ? a : null); });
const regleArp = (act, ip, mac) => { if (mac && !HM.test(mac)) return null; return { act, ip: ip == null ? null : ip2n(ip), mac: mac ? mac.toLowerCase() : null }; }, meme = (a, b) => a.act === b.act && a.ip === b.ip && a.mac === b.mac;
for (const act of ['permit', 'deny']) for (const [c, f] of [['ip host A.B.C.D mac host WORD', a => a], ['ip host A.B.C.D mac any', ([i]) => [i, null]], ['ip any mac host WORD', ([m]) => [null, m]], ['ip any mac any', () => [null, null]]]) {
  add('arpacl', `${act} ${c}`, (N, d, a) => { const r = regleArp(act, ...f(a)), L = d.plus.aa[d.cur]; if (!r) return MAL; if (!L.some(x => meme(x, r))) L.push(r); return ''; }, SW);
  add('arpacl', `no ${act} ${c}`, (N, d, a) => { const r = regleArp(act, ...f(a)); if (!r) return MAL; d.plus.aa[d.cur] = d.plus.aa[d.cur].filter(x => !meme(x, r)); return ''; }, SW);
}
add('arpacl', 'exit', (N, d) => { d.cur = null; setMode(d, 'conf'); return ''; }, SW); add('arpacl', 'end', (N, d) => { d.cur = null; setMode(d, 'priv'); return ''; }, SW);
const CAUSES = ['arp-inspection', 'bpduguard', 'channel-misconfig', 'dhcp-rate-limit', 'dtp-flap', 'gbic-invalid', 'inline-power', 'link-flap', 'loopback', 'pagp-flap', 'psecure-violation', 'security-violation', 'sfp-config-mismatch', 'storm-control', 'udld', 'vmps'];
for (const c of ['all', ...CAUSES]) { const L = c === 'all' ? CAUSES : [c]; G('errdisable recovery cause ' + c, (N, d) => regle(d, 'ed', { c: CAUSES.filter(x => L.includes(x) || (lit(d, 'ed').c || []).includes(x)) })); G('no errdisable recovery cause ' + c, (N, d) => regle(d, 'ed', { c: (lit(d, 'ed').c || []).filter(x => !L.includes(x)) })); }
G('errdisable recovery interval N', (N, d, [s]) => +s < 30 || +s > 86400 ? MAL : regle(d, 'ed', { i: +s === 300 ? null : +s })); G('no errdisable recovery interval', (N, d) => regle(d, 'ed', { i: null }));
G('spanning-tree portfast default', (N, d) => { range(d, 'pfd', 1); return '%Warning: this command enables portfast by default on all interfaces. You\n should now disable portfast explicitly on switched ports leading to hubs,\n switches and bridges as they may create temporary bridging loops.'; }); G('no spanning-tree portfast default', (N, d) => range(d, 'pfd', null));
G('spanning-tree portfast bpduguard default', (N, d) => range(d, 'bgd', 1)); G('no spanning-tree portfast bpduguard default', (N, d) => range(d, 'bgd', null));
P('spanning-tree portfast disable', i => { i.portfast = false; return met(i, 'pfno', 1); }); P('spanning-tree portfast trunk', i => { i.portfast = 'trunk'; return met(i, 'pfno'); });
P('spanning-tree bpduguard disable', i => { i.bpdug = false; return met(i, 'bpno', 1); });
P('switchport port-security mac-address WORD', (i, [m], d, n, N) => { if (!HM.test(m)) return MAL; m = m.toLowerCase(); const e = X.psOn(N, d, i, n); if (e) return e; const p = i.ps; if ((p.fix || []).includes(m)) return ''; const ap = (voir(d, 'dyn')[n] || []).filter(x => x !== m); if ((p.fix || []).length + (p.sticky ? p.macs.length : 0) + ap.length >= p.max) return `Total secure mac-addresses on interface ${n} has reached maximum limit.`; p.fix = (p.fix || []).concat(m); if (voir(d, 'dyn')[n]) d.sec.dyn[n] = ap; return ''; });
P('no switchport port-security mac-address WORD', (i, [m]) => { const p = i.ps; if (p && p.fix) { p.fix = p.fix.filter(x => x !== m.toLowerCase()); if (!p.fix.length) delete p.fix; } return ''; });
P('switchport port-security mac-address sticky WORD', (i, [m], d, n) => { if (!HM.test(m)) return MAL; const p = i.ps; if (!p || !p.sticky) return MAL; m = m.toLowerCase(); if (!p.macs.includes(m)) { if (p.macs.length + (p.fix || []).length >= p.max) return `Total secure mac-addresses on interface ${n} has reached maximum limit.`; p.macs.push(m); } return ''; });
P('no switchport port-security mac-address sticky WORD', (i, [m]) => { if (i.ps) i.ps.macs = i.ps.macs.filter(x => x !== m.toLowerCase()); return ''; });
P('no switchport port-security mac-address sticky', i => { if (i.ps) { i.ps.sticky = false; i.ps.macs = []; } return ''; });
P('no switchport port-security maximum', i => { if (i.ps) i.ps.max = 1; return ''; }); P('no switchport port-security violation', i => { if (i.ps) i.ps.viol = 'shutdown'; return ''; });
const oublie = (d, L, q) => { for (const n of L) { const p = d.ifs[n] && d.ifs[n].ps; if (!p) continue; if (q !== 'dynamic' && q !== 'configured') p.macs = []; if (q === 'all' || q === 'configured') delete p.fix; if (q === 'all' || q === 'dynamic') { if (voir(d, 'dyn')[n]) delete d.sec.dyn[n]; } } return ''; };
for (const q of ['all', 'configured', 'dynamic', 'sticky']) { V('clear port-security ' + q, (N, d) => oublie(d, ports(d), q)); V(`clear port-security ${q} interface IF`, (N, d, [x]) => { const p = S.parseIf(x); return p && d.ifs[p.base] ? oublie(d, [p.base], q) : MAL; }); }

/* ---------- Affichages ---------- */
const oui = b => b ? 'enabled' : 'disabled', mac6 = m => m.replace(/\./g, '').replace(/(..)(?!$)/g, '$1:').toUpperCase(), D = (x, n) => String(x).padStart(n);
V('show ip dhcp snooping', (N, d) => { vu(d, 'show ip dhcp snooping'); const s = lit(d, 'sn'), L = ports(d).filter(n => d.ifs[n].snt || d.ifs[n].snr);
  return [`Switch DHCP snooping is ${oui(s.on)}`, 'DHCP snooping is configured on following VLANs:', s.vl ? fmtVlist(s.vl) : 'none', `Insertion of option 82 is ${oui(!s.noopt)}`, `Option 82 on untrusted port is ${s.allow ? '' : 'not '}allowed`, `Verification of hwaddr field is ${oui(!s.nover)}`, 'Interface                    Trusted     Rate limit (pps)', '------------------------     -------     ----------------', ...L.map(n => n.padEnd(29) + (d.ifs[n].snt ? 'yes' : 'no').padEnd(12) + (d.ifs[n].snr || 'unlimited'))].join('\n'); });
V('show ip dhcp snooping binding', (N, d) => { vu(d, 'show ip dhcp snooping binding'); const L = voir(d, 'lie').slice().sort((a, b) => a.ip - b.ip);
  return ['MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface', '------------------  ---------------  ----------  -------------  ----  --------------------', ...L.map(l => mac6(l.mac).padEnd(20) + n2ip(l.ip).padEnd(17) + String(Math.max(0, Math.round(l.j * 86400 - (Date.now() - l.t) / 1000))).padEnd(12) + 'dhcp-snooping'.padEnd(15) + String(l.v).padEnd(6) + l.n), `Total number of bindings: ${L.length}`].join('\n'); });
V('show ip dhcp snooping statistics', (N, d) => { vu(d, 'show ip dhcp snooping statistics'); const s = voir(d, 'sn'), l = (t, v) => ' ' + t.padEnd(54) + '= ' + (v || 0); return [l('Packets Forwarded', s.f), l('Packets Dropped', s.d), l('Packets Dropped From untrusted ports', s.u)].join('\n'); });
const daV = (d, L) => { const a = lit(d, 'da'), f = a.f || {}, val = a.val || [], E = k => val.includes(k) ? 'Enabled' : 'Disabled';
  return ['', `Source Mac Validation      : ${E('src-mac')}`, `Destination Mac Validation : ${E('dst-mac')}`, `IP Address Validation      : ${E('ip')}`, '', ' Vlan     Configuration    Operation   ACL Match          Static ACL', ' ----     -------------    ---------   ---------          ----------',
    ...L.map(v => { const on = (a.vl || []).includes(v); return D(v, 5) + '     ' + (on ? 'Enabled' : 'Disabled').padEnd(17) + (on && d.vlans[v] ? 'Active' : 'Inactive').padEnd(12) + (f[v] ? f[v].n : '').padEnd(19) + (f[v] ? f[v].s ? 'Yes' : 'No' : ''); }), '', ' Vlan     ACL Logging      DHCP Logging', ' ----     -----------      ------------', ...L.map(v => D(v, 5) + '     ' + 'Deny'.padEnd(17) + 'Deny')]; };
const daS = (d, L) => { const s = v => voir(d, 'da')[v] || {}; return ['', ' Vlan      Forwarded        Dropped     DHCP Drops      ACL Drops', ' ----      ---------        -------     ----------      ---------', ...L.map(v => { const x = s(v); return D(v, 5) + D(x.f || 0, 15) + D((x.a || 0) + (x.b || 0), 15) + D(x.b || 0, 15) + D(x.a || 0, 15); }), '', ' Vlan   DHCP Permits    ACL Permits   Source MAC Failures', ' ----   ------------    -----------   -------------------', ...L.map(v => D(v, 5) + D(s(v).p || 0, 15) + D(s(v).q || 0, 15) + D(0, 22)), '', ' Vlan   Dest MAC Failures   IP Validation Failures   Invalid Protocol Data', ' ----   -----------------   ----------------------   ---------------------', ...L.map(v => D(v, 5) + D(0, 20) + D(0, 25) + D(0, 24))]; };
const daL = d => tri([...(lit(d, 'da').vl || []), ...Object.keys(lit(d, 'da').f || {}).map(Number)]);
V('show ip arp inspection', (N, d) => { vu(d, 'show ip arp inspection'); return [...daV(d, daL(d)), ...daS(d, daL(d))].join('\n'); });
V('show ip arp inspection vlan VLIST', (N, d, [l]) => { vu(d, 'show ip arp inspection'); return daV(d, liste(l)).join('\n'); });
V('show ip arp inspection statistics', (N, d) => { vu(d, 'show ip arp inspection statistics'); return daS(d, daL(d)).join('\n'); }); V('show ip arp inspection statistics vlan VLIST', (N, d, [l]) => { vu(d, 'show ip arp inspection statistics'); return daS(d, liste(l)).join('\n'); });
const daI = (d, L) => ['', ' Interface        Trust State     Rate (pps)    Burst Interval', ' ---------------  -----------     ----------    --------------', ...L.map(n => { const i = d.ifs[n], sans = i.dal === 'none' || (i.dat && i.dal == null); return ' ' + shortIf(n).padEnd(17) + (i.dat ? 'Trusted' : 'Untrusted').padEnd(12) + D(sans ? 'None' : i.dal != null ? i.dal : 15, 14) + D(sans ? 'N/A' : 1, 18); })].join('\n');
V('show ip arp inspection interfaces', (N, d) => { vu(d, 'show ip arp inspection interfaces'); return daI(d, ports(d)); }); V('show ip arp inspection interfaces IF', (N, d, [x]) => { const p = S.parseIf(x); if (!p || !isSwPort(d, p.base) || !d.ifs[p.base]) return MAL; vu(d, 'show ip arp inspection interfaces'); return daI(d, [p.base]); });
const ligneArp = r => `${r.act} ip ${r.ip == null ? 'any' : 'host ' + n2ip(r.ip)} mac ${r.mac == null ? 'any' : 'host ' + r.mac}`;
V('show arp access-list', (N, d) => { vu(d, 'show arp access-list'); return Object.entries(lit(d, 'aa')).map(([n, L]) => [`ARP access list ${n}`, ...L.map(r => '    ' + ligneArp(r))].join('\n')).join('\n'); });
V('show errdisable recovery', (N, d) => { vu(d, 'show errdisable recovery'); const e = lit(d, 'ed'), C = e.c || [], i = e.i || 300, E = Object.entries(voir(d, 'err')).filter(([, x]) => C.includes(x.r));
  return ['ErrDisable Reason            Timer Status', '-----------------            --------------', ...CAUSES.map(c => c.padEnd(29) + (C.includes(c) ? 'Enabled' : 'Disabled')), '', `Timer interval: ${i} seconds`, '', 'Interfaces that will be enabled at the next timeout:', ...(E.length ? ['', 'Interface       Errdisable reason       Time left(sec)', '---------       -----------------       --------------', ...E.map(([n, x]) => shortIf(n).padEnd(16) + x.r.padEnd(24) + D(Math.max(0, Math.round(i - (Date.now() - x.t) / 1000)), 5))] : [])].join('\n'); });
V('show interfaces status err-disabled', (N, d) => { vu(d, 'show interfaces status err-disabled'); return ['', 'Port      Name               Status       Reason', ...Object.entries(voir(d, 'err')).sort((a, b) => X.ifSort(a[0], b[0])).map(([n, x]) => shortIf(n).padEnd(10) + (d.ifs[n].desc || '').slice(0, 18).padEnd(19) + 'err-disabled'.padEnd(13) + x.r)].join('\n'); });
SEC.port = (N, d, n) => { const p = d.ifs[n].ps, on = !!p && !!p.on, q = p || { max: 1, viol: 'shutdown', macs: [] }, f = (p && p.fix || []).length, s = p && p.sticky ? p.macs.length : 0, T = secu(d, n), l = voir(d, 'last')[n] || (T.length ? T[T.length - 1] : null);
  return [`Port Security              : ${on ? 'Enabled' : 'Disabled'}`, `Port Status                : ${on && (voir(d, 'err')[n] || {}).r === 'psecure-violation' ? 'Secure-shutdown' : on && physUp(N, d.id, n) ? 'Secure-up' : 'Secure-down'}`, `Violation Mode             : ${q.viol[0].toUpperCase() + q.viol.slice(1)}`, 'Aging Time                 : 0 mins', 'Aging Type                 : Absolute', 'SecureStatic Address Aging : Disabled', `Maximum MAC Addresses      : ${q.max}`, `Total MAC Addresses        : ${T.length}`, `Configured MAC Addresses   : ${f}`, `Sticky MAC Addresses       : ${s}`, `Last Source Address:Vlan   : ${on && l ? l + ':' + d.ifs[n].vlan : '0000.0000.0000:0'}`, `Security Violation Count   : ${voir(d, 'nb')[n] || 0}`].join('\n'); };
SEC.nbViol = (d, n) => voir(d, 'nb')[n] || 0; SEC.secu = secu; SEC.edge = edge; SEC.garde = garde; SEC.err = (d, n) => (voir(d, 'err')[n] || {}).r || null; SEC.lit = lit;

/* ---------- show running-config ---------- */
SEC.cfg = (d, ou) => { const L = [], s = lit(d, 'sn'), a = lit(d, 'da'), e = lit(d, 'ed'), x = d.plus || {};
  if (ou === 'ip') { if (x.o82) L.push('ip dhcp relay information trust-all'); if (s.vl) L.push('ip dhcp snooping vlan ' + fmtVlist(s.vl)); if (s.noopt) L.push('no ip dhcp snooping information option'); if (s.allow) L.push('ip dhcp snooping information option allow-untrusted'); if (s.nover) L.push('no ip dhcp snooping verify mac-address'); if (s.on) L.push('ip dhcp snooping');
    if (a.vl) L.push('ip arp inspection vlan ' + fmtVlist(a.vl)); if (a.val) L.push('ip arp inspection validate ' + a.val.join(' ')); for (const [v, f] of Object.entries(a.f || {})) L.push(`ip arp inspection filter ${f.n} vlan ${v}${f.s ? ' static' : ''}`); }
  if (ou === 'stp') { if (x.pfd) L.push('spanning-tree portfast default'); if (x.bgd) L.push('spanning-tree portfast bpduguard default'); for (const c of e.c || []) L.push('errdisable recovery cause ' + c); if (e.i) L.push('errdisable recovery interval ' + e.i); }
  if (ou === 'arp') for (const [n, R] of Object.entries(lit(d, 'aa'))) { L.push('arp access-list ' + n, ...R.map(r => ' ' + ligneArp(r)), '!'); } return L; };
SEC.cfgIf = i => [i.pfno && ' spanning-tree portfast disable', i.portfast && ' spanning-tree portfast' + (i.portfast === 'trunk' ? ' trunk' : ''), i.bpdug && ' spanning-tree bpduguard enable', i.bpno && ' spanning-tree bpduguard disable', i.dat && ' ip arp inspection trust', i.dal != null && ' ip arp inspection limit ' + (i.dal === 'none' ? 'none' : 'rate ' + i.dal), i.snr && ' ip dhcp snooping limit rate ' + i.snr, i.snt && ' ip dhcp snooping trust'].filter(Boolean);

Object.assign(HELP, { 'snooping': 'DHCP Snooping', 'trust': 'Configure Trust state', 'limit': 'Configure rate limit', 'information': 'DHCP Snooping information', 'option': 'DHCP Snooping information option', 'allow-untrusted': 'DHCP Snooping information option allow-untrusted', 'verify': 'DHCP snooping verify', 'inspection': 'Arp Inspection configuration', 'arp': 'IP ARP configuration', 'validate': 'Validate addresses', 'filter': 'Specify ARP acl to be applied', 'errdisable': 'Error disable', 'recovery': 'Error disable recovery', 'cause': 'Enable error disable recovery for application', 'interval': 'Error disable recovery timer value', 'bpduguard': 'Don\'t accept BPDUs on this interface', 'psecure-violation': 'Enable timer to recover from psecure violation error', 'arp-inspection': 'Enable timer to recover from arp inspection error disable state', 'dhcp-rate-limit': 'Enable timer to recover from dhcp-rate-limit error', 'default': 'Enable by default on all access ports', 'disable': 'Disable for this interface', 'err-disabled': 'Show interface error disabled state', 'statistics': 'Show statistics', 'mac': 'Sender MAC address', 'host': 'Single sender host', 'port-security': 'Security related command', 'violation': 'Security violation mode', 'maximum': 'Max secure addresses', 'sticky': 'Configure dynamic secure addresses as sticky', 'restrict': 'Security violation restrict mode', 'protect': 'Security violation protect mode' });
})();
