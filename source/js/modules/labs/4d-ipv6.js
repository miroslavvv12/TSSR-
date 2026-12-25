/* =====================================================================
   Simulateur Cisco : IPv6, sans document ni page.
   Adresses, annonces du routeur (RA), adresse automatique (SLAAC), DHCPv6 par un serveur, routes statiques, OSPFv3.
   Règles et affichages comparés à la documentation Cisco, à Microsoft et aux RFC 4291, 4861, 4862, 5952 et 9915 le 25/12/2026
   (sources : docs/decisions.md et page « Ce qui est simulé »).
   Une adresse IPv6 est gardée en 32 chiffres hexadécimaux minuscules, sans deux-points : lis() et ecris() font la conversion.
   Réglages d'un routeur : d.plus.v6 = { on, rt: [{ p, l, nh, ifn, ad }], ospf: { pid, rid, passive, pdef, act, dio, ref } }.
   Réglages d'une interface : i.v6 = { en, a: [{ a, l, eui }], ll, m, o, sup, pfx: [{ p, l, na, t }], pfd: { na, t }, op, oa, oc, oh, od, pri }.
   PC : d.v6 = { a, l, gw, dns } si l'adresse est écrite à la main, rien si elle est automatique. Serveur : d.d6 = { on, p, dns }.
   Voisins connus, perdus au redémarrage : d.nd6 = { adresse: { m, i } }.
   Rien n'est gardé pour SLAAC et DHCPv6 : l'état est recalculé à partir du plan, comme pour le reste du moteur.
   ===================================================================== */
(() => {
'use strict';
const S = CiscoSim, X = S._, { add, HELP, V6 } = X, { ip2n, n2ip, shortIf, parseIf, build, ifStatus, macOf } = S;
const MAL = '% Invalid input detected at \'^\' marker.', IFS = 'if subif', K = 'r6', PFX = 'X:X:X:X::X/N', ADR = 'X:X:X:X::X';
const vu = (d, k) => { d.seen[k] = true; }, nomIf = x => { const p = parseIf(x); return p && (p.sub != null ? p.base + '.' + p.sub : p.base); };

/* ---------- Lire et écrire une adresse ---------- */
const Z32 = '0'.repeat(32), gros = h => BigInt('0x' + h), hexa = b => b.toString(16).padStart(32, '0');
function lis(s) {
  s = String(s).trim().toLowerCase(); if (!/^[0-9a-f:]+$/.test(s) || !s.includes(':') || /:::/.test(s) || (s.match(/::/g) || []).length > 1) return null;
  if (/^:[^:]/.test(s) || /[^:]:$/.test(s)) return null;
  const bon = L => L.every(g => /^[0-9a-f]{1,4}$/.test(g)), z = g => g.padStart(4, '0');
  if (s.includes('::')) { const [a, b] = s.split('::').map(x => x ? x.split(':') : []); if (!bon(a) || !bon(b) || a.length + b.length > 7) return null; return [...a.map(z), ...Array(8 - a.length - b.length).fill('0000'), ...b.map(z)].join(''); }
  const g = s.split(':'); return g.length === 8 && bon(g) ? g.map(z).join('') : null;
}
/* RFC 5952 : minuscules, pas de zéro devant, la plus longue suite de zéros (deux groupes au moins) devient « :: » */
function ecris(h) {
  const g = h.match(/.{4}/g).map(x => x.replace(/^0{1,3}/, '')); let b = -1, n = 1;
  for (let i = 0; i < 8; i++) { let j = i; while (j < 8 && g[j] === '0') j++; if (j - i > n) { b = i; n = j - i; } if (j > i) i = j; }
  return b < 0 ? g.join(':') : g.slice(0, b).join(':') + '::' + g.slice(b + n).join(':');
}
const ios = h => ecris(h).toUpperCase();
const masque = l => ((BigInt(1) << BigInt(l)) - BigInt(1)) << BigInt(128 - l), reseau = (h, l) => hexa(gros(h) & masque(l)), dans = (h, p, l) => reseau(h, l) === p;
function lisP(s) { const m = /^([^/]+)\/(\d{1,3})$/.exec(String(s).trim()); if (!m || +m[2] > 128) return null; const a = lis(m[1]); return a && { a, l: +m[2] }; }
const estLL = h => dans(h, 'fe80' + '0'.repeat(28), 10), estMC = h => h.startsWith('ff'), LO = '0'.repeat(31) + '1';
/* Nature d'une adresse, en clair */
const nature = h => h === Z32 ? 'non précisée' : h === LO ? 'boucle locale' : estMC(h) ? 'multicast' : estLL(h) ? 'lien-local' : /^f[cd]/.test(h) ? 'locale unique' : h.startsWith('20010db8') ? 'documentation' : /^[23]/.test(h) ? 'globale' : 'autre';
/* EUI-64 : l'adresse MAC coupée en deux, FFFE au milieu, 7e bit inversé */
const eui = mac => { const m = mac.replace(/\./g, '').toLowerCase(); return ((parseInt(m.slice(0, 2), 16) ^ 2).toString(16).padStart(2, '0') + m.slice(2, 6) + 'fffe' + m.slice(6)); };
const FE = 'fe80' + '0'.repeat(12);
/* Windows ne tire pas la fin de son adresse de sa MAC : c'est un nombre au hasard, qui ne change pas ensuite */
const hasard = s => { let r = ''; for (let k = 0; k < 4; k++) { let h = 0x811c9dc5 + k * 7919; for (const c of s + k) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 15; r += (h & 0xffff).toString(16).padStart(4, '0'); } return r; };
const iid = d => hasard(d.mac);

/* ---------- Réglages ---------- */
/* Un réglage vide disparaît ; l'ordre est toujours le même, pour que deux configurations égales soient enregistrées pareil */
const propre = o => { const n = {}; for (const k of Object.keys(o).sort()) if (o[k] != null && !(Array.isArray(o[k]) && !o[k].length)) n[k] = o[k]; return n; };
const glob = d => (d.plus && d.plus.v6) || {}, regle = (d, o) => { const n = propre({ ...glob(d), ...o }); if (Object.keys(n).length) (d.plus = d.plus || {}).v6 = n; else if (d.plus) { delete d.plus.v6; if (!Object.keys(d.plus).length) delete d.plus; } return ''; };
const pose = (i, o) => { const n = propre({ ...i.v6, ...o }); if (Object.keys(n).length) i.v6 = n; else delete i.v6; return ''; };
const estR = d => d.kind === 'router' && !d.fw && d.role !== 'net', actif = i => !!(i.v6 && (i.v6.en || i.v6.ll || (i.v6.a || []).length || i.v6.oa != null));
/* Une interface série ou loopback n'a pas d'adresse MAC : le routeur prend celle de sa première carte Ethernet */
const macIf = (d, n) => macOf(d.id + ':' + (/^(Serial|Loopback)/.test(n) ? Object.keys(d.ifs).find(x => /Ethernet/.test(x)) : n));
const llDe = (d, n) => d.ifs[n].v6 && d.ifs[n].v6.ll || FE + eui(macIf(d, n));

/* ---------- Le réseau IPv6, recalculé à partir du plan ---------- */
/* Rend C (voir build) avec C.v6 = { own: [{ dev, ifn, key, a, l, ll, q }], dup, ra, pc, rt, ospf } */
function monte(N, C = build(N)) {
  const V = C.v6 = { own: [], dup: [], ra: [], pc: {}, rt: {}, ospf: null }, seg = k => C.find(k);
  /* Doublon : le premier arrivé garde l'adresse, l'autre ne s'en sert pas (détection de doublon, RFC 4862) */
  const met = o => { const s = seg(o.key); if (V.own.some(x => x.a === o.a && x.dev !== o.dev && seg(x.key) === s)) { V.dup.push(o); return false; } if (!V.own.some(x => x.a === o.a && x.dev === o.dev && x.ifn === o.ifn)) V.own.push(o); return true; };
  const D = Object.values(N.devs).filter(d => !d.off);
  for (const d of D) if (estR(d)) for (const [n, i] of Object.entries(d.ifs)) {
    if (!actif(i)) continue; const st = ifStatus(N, d.id, n); if (st[0] !== 'up' || st[1] !== 'up') continue; const key = d.id + ':' + n, b = { dev: d.id, ifn: n, key };
    if (!met({ ...b, a: llDe(d, n), l: 64, ll: 1 })) continue;   // lien-local en double : IPv6 s'arrête sur l'interface
    for (const x of i.v6.a || []) met({ ...b, a: x.a, l: x.l });
    /* Annonces : Ethernet seulement, si le routage IPv6 est actif */
    if (glob(d).on && !/^(Serial|Loopback)/.test(n) && i.v6.sup !== 2) { const P = i.v6.pfx || [], L = P.length ? P.map(p => ({ p: p.p, l: p.l, na: !!p.na })) : (i.v6.a || []).map(x => ({ p: reseau(x.a, x.l), l: x.l, na: !!(i.v6.pfd && i.v6.pfd.na) })); V.ra.push({ ...b, ll: llDe(d, n), m: !!i.v6.m, o: !!i.v6.o, pfx: L.filter((p, k) => L.findIndex(q => q.p === p.p && q.l === p.l) === k) }); }
  }
  const PC = D.filter(d => d.kind === 'pc');
  for (const d of PC) { const key = d.id + ':nic', b = { dev: d.id, ifn: 'nic', key }; met({ ...b, a: FE + iid(d), l: 64, ll: 1 }); if (d.v6 && d.v6.a) met({ ...b, a: d.v6.a, l: d.v6.l, q: 'manuel' }); }
  for (const d of PC) { const key = d.id + ':nic', b = { dev: d.id, ifn: 'nic', key }, s = seg(key), R = V.ra.filter(r => seg(r.key) === s), e = V.pc[d.id] = { ll: FE + iid(d), ra: R, m: R.some(r => r.m), o: R.some(r => r.m || r.o), dns: [], lien: [] };
    for (const r of R) for (const p of r.pfx) { if (!e.lien.some(x => x.p === p.p && x.l === p.l)) e.lien.push({ p: p.p, l: p.l }); if (!p.na && p.l === 64) met({ ...b, a: p.p.slice(0, 16) + iid(d), l: 64, q: 'slaac' }); }
    if (d.v6 && d.v6.a) e.lien.push({ p: reseau(d.v6.a, d.v6.l), l: d.v6.l });
    if (e.o && !(d.v6 && d.v6.a)) { const sv = serveur(N, C, s); e.srv = sv && sv.id || null; if (sv) { if (e.m) met({ ...b, a: sv.d6.p.slice(0, 16) + hasard(d.mac + 'dhcp6'), l: 128, q: 'dhcp' }); if (sv.d6.dns) e.dns.push(sv.d6.dns); } }
    if (d.v6 && d.v6.dns) e.dns.unshift(d.v6.dns);
    e.gw = [...(d.v6 && d.v6.gw ? [d.v6.gw] : []), ...R.map(r => r.ll)].filter((g, k, L) => L.indexOf(g) === k); e.adr = V.own.filter(o => o.dev === d.id && !o.ll); }
  V.ospf = ospf(N, C); for (const d of D) if (estR(d)) V.rt[d.id] = table(N, C, d);
  return C;
}
/* Serveur DHCPv6 du même réseau local : allumé, service actif, et une adresse fixe dans le réseau qu'il distribue */
function serveur(N, C, s) { return Object.values(N.devs).find(d => d.kind === 'pc' && d.role === 'srv' && !d.off && d.d6 && d.d6.on && d.d6.p && C.find(d.id + ':nic') === s && d.v6 && d.v6.a && dans(d.v6.a, d.d6.p, 64) && C.v6.own.some(o => o.dev === d.id && o.a === d.v6.a)); }

/* ---------- Table de routage ---------- */
const plusPrecise = (R, a) => { let b = null; for (const r of R) if (dans(a, r.p, r.l) && (!b || r.l > b.l || (r.l === b.l && (r.ad || 0) < (b.ad || 0)))) b = r; return b; };
function table(N, C, d) {
  const R = [], g = glob(d); for (const o of C.v6.own) if (o.dev === d.id && !o.ll) { R.push({ code: 'C', p: reseau(o.a, o.l), l: o.l, ifn: o.ifn, ad: 0 }); if (o.l < 128) R.push({ code: 'L', p: o.a, l: 128, ifn: o.ifn, ad: 0 }); }
  const S0 = (g.rt || []).map(r => ({ ...r, ad: r.ad || 1 })), ok = r => { if (r.ifn) { if (!d.ifs[r.ifn] || ifStatus(N, d.id, r.ifn)[1] !== 'up' || !actif(d.ifs[r.ifn])) return null; return r.ifn; } const v = plusPrecise(R.filter(x => x.l), r.nh); return v && !(v.code === 'L' && v.l === 128) ? v.nh ? v.ifn : v.ifn : null; };
  /* Un prochain saut peut lui-même passer par une route : on recommence tant qu'il en entre de nouvelles */
  for (let k = 0; k < 6; k++) { let n = 0; for (const r of S0) { if (r.vu) continue; const i = ok(r); if (!i) continue; r.vu = 1; const deja = R.filter(x => x.p === r.p && x.l === r.l && x.code === 'S'), con = R.some(x => x.p === r.p && x.l === r.l && x.code === 'C'); if (con || deja.some(x => x.ad < r.ad)) continue; for (const x of deja) if (x.ad > r.ad) R.splice(R.indexOf(x), 1); R.push({ code: 'S', p: r.p, l: r.l, nh: r.nh || null, ifn: i, dit: r.ifn || null, ad: r.ad, m: 0 }); n = 1; } if (!n) break; }
  for (const r of g.on && C.v6.ospf.rt[d.id] || []) { const M = R.filter(x => x.p === r.p && x.l === r.l); if (M.some(x => x.ad <= r.ad)) continue; for (const x of M) R.splice(R.indexOf(x), 1); R.push(r); }
  return R;
}

/* ---------- OSPFv3 ---------- */
/* Sans router-id écrit, OSPFv3 prend une adresse IPv4 (loopback d'abord). Sans adresse IPv4, le processus ne démarre pas. */
function rid(C, d) { const o = glob(d).ospf; if (!o) return null; if (o.rid != null) return o.rid; const L = C.owners.filter(x => x.dev === d.id && !x.virt), lo = L.filter(x => x.ifn.startsWith('Loopback')), T = (lo.length ? lo : L).map(x => x.ip); return T.length ? Math.max(...T) : null; }
const cout = (d, n) => { const v = d.ifs[n].v6 || {}, o = glob(d).ospf || {}; return v.oc || (n.startsWith('Loopback') ? 1 : Math.min(65535, Math.max(1, Math.floor((o.ref || 100) * 1000 / X.ifBwDly(n, d.ifs[n])[0])))); };
const muet = (d, n) => { const o = glob(d).ospf || {}; return o.pdef ? !(o.act || []).includes(n) : (o.passive || []).includes(n); };
const tempo = v => [v.oh || 10, v.od || 4 * (v.oh || 10)];
function ospf(N, C) {
  const V = C.v6, res = { en: {}, nb: {}, rt: {}, dr: () => ({}) }, rs = Object.values(N.devs).filter(d => estR(d) && !d.off && glob(d).on && glob(d).ospf && rid(C, d) != null);
  for (const r of rs) { res.en[r.id] = []; res.nb[r.id] = []; for (const o of V.own.filter(x => x.dev === r.id && x.ll)) { const v = r.ifs[o.ifn].v6; if (v.oa == null) continue; res.en[r.id].push({ r, ifn: o.ifn, key: o.key, ll: o.a, area: v.oa, passive: muet(r, o.ifn), h: tempo(v).join(), pri: v.pri != null ? v.pri : 1, rid: rid(C, r), c: cout(r, o.ifn), P: V.own.filter(x => x.dev === r.id && x.ifn === o.ifn && !x.ll).map(x => o.ifn.startsWith('Loopback') ? { p: x.a, l: 128, c: 0 } : { p: reseau(x.a, x.l), l: x.l, c: cout(r, o.ifn) }) }); } }
  const T = Object.values(res.en).flat(), parle = (a, b) => !a.passive && !b.passive && a.r !== b.r && a.area === b.area && a.h === b.h && a.rid !== b.rid && C.find(a.key) === C.find(b.key);
  const dr = res.dr = e => { if (e.ifn.startsWith('Serial')) return {}; const L = T.filter(x => x === e || parle(e, x)).filter(x => x.pri > 0).sort((a, b) => b.pri - a.pri || b.rid - a.rid); return { dr: L[0], bdr: L[1] }; };
  const adj = {}; for (const a of T) for (const b of T) { if (!parle(a, b)) continue; const D = dr(a), role = a.ifn.startsWith('Serial') ? '  -' : D.dr === b ? 'DR' : D.bdr === b ? 'BDR' : 'DROTHER'; (adj[a.r.id] = adj[a.r.id] || []).push({ n: b.r.id, area: a.area, c: a.c, nh: b.ll, ifn: a.ifn }); res.nb[a.r.id].push({ rid: b.rid, ll: b.ll, ifn: a.ifn, area: a.area, pri: b.pri, role, etat: role === 'DROTHER' && D.dr !== a && D.bdr !== a ? '2WAY' : 'FULL', vifn: b.ifn, dev: b.r.id }); }
  /* Plus courts chemins dans une zone */
  const spf = (de, z) => { const d = { [de]: 0 }, f = {}, Q = new Set(rs.map(r => r.id)); while (Q.size) { let u = null; for (const x of Q) if (d[x] != null && (u == null || d[x] < d[u])) u = x; if (u == null) break; Q.delete(u); for (const e of adj[u] || []) if (e.area === z) { const n = d[u] + e.c; if (d[e.n] == null || n < d[e.n]) { d[e.n] = n; f[e.n] = u === de ? { nh: e.nh, ifn: e.ifn } : f[u]; } } } return { d, f }; };
  const zones = id => [...new Set(res.en[id].map(e => e.area))], F = {}, sp = (id, z) => F[id + '|' + z] = F[id + '|' + z] || spf(id, z);
  /* Dans la zone d'abord ; puis par la zone 0 et ses routeurs de bordure (ABR) */
  const intra = {}; for (const r of rs) { const B = intra[r.id] = {}; for (const z of zones(r.id)) { const { d, f } = sp(r.id, z); for (const x of rs) if (d[x.id] != null) for (const e of res.en[x.id]) if (e.area === z) for (const p of e.P) { const k = p.p + '/' + p.l, m = d[x.id] + p.c; if (!B[k] || m < B[k].m) B[k] = { p: p.p, l: p.l, m, area: z, ...(f[x.id] || {}), moi: x === r }; } } }
  const abr = id => { const z = zones(id); return z.length > 1 && z.includes(0); }, inter = {}; for (const r of rs) inter[r.id] = {};
  const apprend = (r, z, source) => { const { d, f } = sp(r.id, z); for (const x of rs) if (x !== r && d[x.id] != null && abr(x.id)) for (const [k, e] of Object.entries(source(x.id))) { if (intra[r.id][k]) continue; const m = d[x.id] + e.m, b = inter[r.id][k]; if (!b || m < b.m) inter[r.id][k] = { p: e.p, l: e.l, m, ...f[x.id] }; } };
  for (const r of rs) if (zones(r.id).includes(0)) apprend(r, 0, x => Object.fromEntries(Object.entries(intra[x]).filter(([, e]) => e.area !== 0)));
  for (const r of rs) if (!zones(r.id).includes(0)) for (const z of zones(r.id)) apprend(r, z, x => ({ ...inter[x], ...Object.fromEntries(Object.entries(intra[x]).filter(([, e]) => e.area !== z)) }));
  /* Route par défaut annoncée (default-information originate) : reçue par tout routeur relié par OSPF, coût 1 (E2) */
  const lie = id => { const v = { [id]: { m: 0 } }, Q = [id]; while (Q.length) { const u = Q.shift(); for (const e of adj[u] || []) if (!v[e.n]) { v[e.n] = u === id ? { m: e.c, nh: e.nh, ifn: e.ifn } : { ...v[u], m: v[u].m + e.c }; Q.push(e.n); } } return v; };
  for (const r of rs) { const L = [...Object.values(intra[r.id]).filter(e => !e.moi && e.nh).map(e => ({ code: 'O', ...e })), ...Object.values(inter[r.id]).map(e => ({ code: 'OI', ...e }))], v = lie(r.id); let b = null;
    for (const x of rs) { const o = glob(x).ospf; if (x === r || !v[x.id] || !o.dio || (o.dio !== 2 && !(glob(x).rt || []).some(t => t.p === Z32 && t.l === 0))) continue; if (!b || v[x.id].m < b.d) b = { d: v[x.id].m, nh: v[x.id].nh, ifn: v[x.id].ifn }; }
    if (b) L.push({ code: 'OE2', p: Z32, l: 0, m: 1, nh: b.nh, ifn: b.ifn }); res.rt[r.id] = L.map(e => ({ code: e.code, p: e.p, l: e.l, nh: e.nh, ifn: e.ifn, m: e.m, ad: 110 })); }
  return res;
}

/* ---------- Transporter un paquet ---------- */
/* Adresse source : la plus proche de la destination, parmi celles de l'interface de sortie, puis des autres (RFC 6724, simplifié) */
const commun = (a, b) => { const x = (gros(a) ^ gros(b)).toString(2); return x === '0' ? 128 : 128 - x.length; };
function source(C, dev, ifn, dst) { const T = C.v6.own.filter(o => o.dev === dev), L = T.filter(o => o.ifn === ifn); if (estLL(dst)) return (L.find(o => o.ll) || {}).a; const tri = Y => Y.filter(o => !o.ll).sort((a, b) => commun(b.a, dst) - commun(a.a, dst))[0]; const s = tri(L) || tri(T); return s ? s.a : (L.find(o => o.ll) || {}).a; }
function saut(C, dev, dst, oif) {
  const d = C.N.devs[dev], V = C.v6;
  if (d.kind === 'pc') { const e = V.pc[dev], key = dev + ':nic'; if (!e) return null; if (estLL(dst)) return { key, ifn: 'nic', target: dst }; if (e.lien.some(x => dans(dst, x.p, x.l))) return { key, ifn: 'nic', target: dst }; if (!e.gw.length || !e.adr.length) return null; const s = C.find(key); return { key, ifn: 'nic', target: e.gw.find(g => V.own.some(o => o.a === g && o.dev !== dev && C.find(o.key) === s)) || e.gw[0], gw: 1 }; }
  if (!V.rt[dev]) return null; if (estLL(dst)) return oif && V.own.some(o => o.dev === dev && o.ifn === oif) ? { key: dev + ':' + oif, ifn: oif, target: dst } : null;
  let e = plusPrecise(V.rt[dev], dst), k = 0; const premier = e; let t = null; while (e && k++ < 8) { if (e.nh == null) { t = t || dst; break; } t = e.nh; if (e.dit || estLL(e.nh) || e.code !== 'S') break; const s = plusPrecise(V.rt[dev].filter(r => r.l), e.nh); if (!s || s.nh == null) break; e = s; }
  return premier ? { key: dev + ':' + e.ifn, ifn: e.ifn, target: t, e: premier } : null;
}
function livre(C, de, p, oif) {
  const V = C.v6; let dev = de, inIf = oif || null, prem = true; p.path = []; p.trace = [];
  for (let k = 0; k < 24; k++) {
    if (V.own.some(o => o.dev === dev && o.a === p.dst && (!o.ll || !inIf || o.ifn === inIf))) return { ok: true, dev };
    const d = C.N.devs[dev]; if (!prem && !(estR(d) && glob(d).on)) return { ok: false, why: 'l2', dev }; if (!prem && estLL(p.dst)) return { ok: false, why: 'l2', dev };
    const h = saut(C, dev, p.dst, prem ? oif : null); if (!h) return { ok: false, why: prem ? 'noroute' : 'drop', dev };
    if (p.src == null) p.src = source(C, dev, h.ifn, p.dst); if (p.src == null) return { ok: false, why: 'noroute', dev };
    const s = C.find(h.key), ser = /^Serial/.test(h.ifn), nx = V.own.find(o => o.dev !== dev && C.find(o.key) === s && (ser || o.a === h.target)); if (!nx) { p.stop = { dev, key: h.key, target: h.target, ifn: h.ifn }; return { ok: false, why: 'arp', dev }; }
    const der = V.own.some(o => o.dev === nx.dev && o.a === p.dst); p.path.push(der ? p.dst : source(C, nx.dev, nx.ifn, p.src)); p.trace.push({ from: dev, fk: h.key, to: nx.dev, tk: nx.key, src: p.src, dst: p.dst, nh: h.target, ser, fa: prem ? p.src : source(C, dev, h.ifn, FE + '0'.repeat(16)) });
    dev = nx.dev; inIf = nx.ifn; prem = false;
  }
  return { ok: false, why: 'loop', dev };
}
/* Voisins appris pendant l'échange (l'équivalent de la table ARP) */
function note(N, L) { for (const t of L || []) { if (t.ser) continue; const a = N.devs[t.from], b = N.devs[t.to], q = (d, k) => k.slice(d.id.length + 1), mac = (d, k) => d.kind === 'pc' ? d.mac : macIf(d, q(d, k)); (a.nd6 = a.nd6 || {})[t.nh] = { m: mac(b, t.tk), i: q(a, t.fk) }; (b.nd6 = b.nd6 || {})[t.fa] = { m: mac(a, t.fk), i: q(b, t.tk) }; } }
/* o : { src, oif, dport, C } → { ok, why, at, aller, bwhy, bat, path, trace, stop } comme ping(), avec des adresses de 32 chiffres */
function ping(N, de, dst, o = {}) {
  if (!/^[0-9a-f]{32}$/.test(dst)) dst = lis(dst); if (!dst) return { ok: false, why: 'adresse' }; const C = o.C || monte(N), p = { src: o.src || null, dst }; if (N.devs[de].off) return { ok: false, why: 'noroute', at: de, path: [], trace: [] };
  const a = livre(C, de, p, o.oif), r = { ok: a.ok, why: a.why, at: a.dev, aller: a.ok, path: p.path, trace: p.trace, btrace: [], stop: p.stop, src: p.src, dst };
  if (a.ok && o.dport && !S.svc(N.devs[a.dev], o.dport)) return Object.assign(r, { ok: false, why: 'svc' });
  if (a.ok && a.dev !== de) { const t = p.trace[p.trace.length - 1], q = { src: dst, dst: p.src }, b = livre(C, a.dev, q, estLL(p.src) ? t.tk.slice(a.dev.length + 1) : null); Object.assign(r, { ok: b.ok, bwhy: b.why, bat: b.dev, bstop: q.stop, btrace: q.trace }); note(N, p.trace); if (b.ok) note(N, q.trace); }
  return r;
}
/* Pourquoi le test échoue, en une phrase */
function pourquoi(N, r, de) {
  if (r.ok) return ''; const back = r.aller && r.why !== 'svc', w = back ? r.bwhy : r.why, at = back ? r.bat : r.at, st = back ? r.bstop : r.stop, d = N.devs[at], pre = back ? 'L\'aller fonctionne, mais la réponse ne revient pas. ' : '', C = monte(N), but = ecris(back ? r.src : r.dst); if (!d) return 'Le paquet s\'est perdu en route.';
  if (d.off) return pre + `${at} est éteint.`; if (w === 'svc') return `${at} reçoit la demande, mais aucun service n'écoute sur ce port.`; if (w === 'loop') return pre + 'Le paquet tourne en rond entre les routeurs : deux routes se renvoient la balle.';
  if (w === 'l2') return pre + (estR(d) ? estLL(r.dst) ? 'Une adresse lien-local (fe80::) ne passe jamais un routeur.' : `${at} a des adresses IPv6, mais il ne route pas : il manque « ipv6 unicast-routing ».` : `Le paquet arrive sur ${at}, qui n'est pas un routeur.`);
  if (w === 'noroute' && d.kind === 'pc') { const e = C.v6.pc[at]; if (e && !e.adr.length) return pre + `${at} n'a que son adresse lien-local (fe80::), valable seulement sur son réseau local. ${e.m && !e.srv ? 'Le routeur lui dit de demander une adresse à un serveur DHCPv6, mais aucun ne répond.' : e.ra.length ? 'Le routeur s\'annonce, mais sans réseau utilisable pour fabriquer une adresse.' : 'Aucun routeur ne lui a annoncé de réseau.'}`; return pre + `${at} n'a pas de passerelle IPv6 : aucun routeur ne s'annonce sur son réseau, et aucune n'est écrite.`; }
  if (w === 'noroute' || w === 'drop') return pre + `${at} n'a pas de route IPv6 vers ${but}. Regarde « show ipv6 route » sur ${at}.`;
  if (w === 'arp' && st) { const t = ecris(st.target), T = Object.values(N.devs).find(x => x.id !== at && (x.kind === 'pc' ? x.v6 && x.v6.a === st.target : x.ifs && Object.keys(x.ifs).some(n => x.ifs[n].v6 && (llDe(x, n) === st.target || (x.ifs[n].v6.a || []).some(y => y.a === st.target))))); if (C.v6.dup.some(o => o.a === st.target)) return pre + `L'adresse ${t} est en double.`;
    return pre + (T ? `${at} cherche ${t}, qui est sur ${T.id}, mais ${T.id} ne reçoit pas sa question. Vérifie les câbles, les interfaces et les VLAN.` : `${at} cherche ${t} sur son réseau, mais aucun appareil n'a cette adresse.`); }
  return pre + 'Le paquet s\'est perdu en route.';
}

/* ---------- Configurer : adresses et annonces ---------- */
const ici = d => d.ifs[d.cur], SIM = t => `(Simulateur : refusé. ${t})`;
const refus = a => a === Z32 || a === LO || estMC(a) ? SIM(`${ios(a)} est une adresse ${nature(a)} : elle ne se pose pas sur une interface.`) : '';
const doublon = (N, d, n) => { const D = monte(N).v6.dup.filter(o => o.dev === d.id && o.ifn === n); return D.map(o => `%IPV6-4-DUPLICATE: Duplicate address ${ios(o.a)} on ${n}`).join('\n'); };
add('conf', 'ipv6 unicast-routing', (N, d) => regle(d, { on: 1 }), K); add('conf', 'no ipv6 unicast-routing', (N, d) => regle(d, { on: null }), K);
add(IFS, 'ipv6 enable', (N, d) => pose(ici(d), { en: 1 }), K); add(IFS, 'no ipv6 enable', (N, d) => pose(ici(d), { en: null }), K);
function ajoute(N, d, x, e) { const p = lisP(x), i = ici(d); if (!p) return MAL; const r = refus(p.a); if (r) return r; if (estLL(p.a)) return SIM('Une adresse fe80:: s\'écrit sans longueur, avec le mot link-local à la fin : ipv6 address FE80::1 link-local.');
  if (e) { if (p.l > 64) return SIM('eui-64 fabrique les 64 derniers bits : le préfixe doit être de /64 ou moins.'); p.a = reseau(p.a, p.l).slice(0, 16) + eui(macIf(d, d.cur)); }
  const L = (i.v6 && i.v6.a || []).filter(y => y.a !== p.a), n = { a: p.a, l: p.l }; if (e) n.eui = 1; pose(i, { a: [...L, n] });
  const aut = Object.keys(d.ifs).find(k => k !== d.cur && (d.ifs[k].v6 && d.ifs[k].v6.a || []).some(y => { const l = Math.min(y.l, p.l); return reseau(y.a, l) === reseau(p.a, l); })), dup = doublon(N, d, d.cur);
  return dup || (aut ? `(Simulateur : attention, ${shortIf(aut)} est déjà dans ce réseau. Chaque interface d'un routeur doit être dans un réseau différent.)` : ''); }
add(IFS, 'ipv6 address ' + PFX, (N, d, [x]) => ajoute(N, d, x), K); add(IFS, 'ipv6 address ' + PFX + ' eui-64', (N, d, [x]) => ajoute(N, d, x, 1), K);
add(IFS, 'ipv6 address ' + ADR + ' link-local', (N, d, [x]) => { const a = lis(x); if (!estLL(a)) return SIM(`${ios(a)} n'est pas une adresse lien-local : elle doit commencer par FE80.`); pose(ici(d), { ll: a }); return doublon(N, d, d.cur); }, K);
const ote = (d, x, e) => { const p = lisP(x), i = ici(d); if (!p) return MAL; pose(i, { a: (i.v6 && i.v6.a || []).filter(y => !(y.l === p.l && (e ? y.eui && reseau(y.a, 64) === reseau(p.a, 64) : y.a === p.a))) }); return ''; };
add(IFS, 'no ipv6 address ' + PFX, (N, d, [x]) => ote(d, x), K); add(IFS, 'no ipv6 address ' + PFX + ' eui-64', (N, d, [x]) => ote(d, x, 1), K);
add(IFS, 'no ipv6 address ' + ADR + ' link-local', (N, d) => pose(ici(d), { ll: null }), K); add(IFS, 'no ipv6 address', (N, d) => pose(ici(d), { ll: null, a: null }), K);
for (const [c, k] of [['managed-config-flag', 'm'], ['other-config-flag', 'o']]) { add(IFS, 'ipv6 nd ' + c, (N, d) => pose(ici(d), { [k]: 1 }), K); add(IFS, 'no ipv6 nd ' + c, (N, d) => pose(ici(d), { [k]: null }), K); }
/* « suppress » arrête les annonces régulières, mais le routeur répond encore à un PC qui demande ; « suppress all » arrête tout */
add(IFS, 'ipv6 nd ra suppress', (N, d) => pose(ici(d), { sup: 1 }), K); add(IFS, 'ipv6 nd ra suppress all', (N, d) => pose(ici(d), { sup: 2 }), K); for (const s of ['', ' all']) add(IFS, 'no ipv6 nd ra suppress' + s, (N, d) => pose(ici(d), { sup: null }), K);
const pfx = (d, x, na, vp) => { const p = lisP(x), i = ici(d); if (!p || estLL(p.a) || estMC(p.a)) return MAL; if (vp && +vp[1] > +vp[0]) return SIM('La durée préférée ne peut pas dépasser la durée de validité.'); const q = { p: reseau(p.a, p.l), l: p.l }; if (na) q.na = 1; if (vp) q.t = vp.map(Number); pose(i, { pfx: [...(i.v6 && i.v6.pfx || []).filter(y => y.p !== q.p || y.l !== q.l), q] }); return ''; };
add(IFS, 'ipv6 nd prefix ' + PFX, (N, d, [x]) => pfx(d, x), K); add(IFS, `ipv6 nd prefix ${PFX} N N`, (N, d, [x, a, b]) => pfx(d, x, 0, [a, b]), K); add(IFS, `ipv6 nd prefix ${PFX} N N no-autoconfig`, (N, d, [x, a, b]) => pfx(d, x, 1, [a, b]), K);
const pfd = na => (N, d, [a, b]) => +b > +a ? SIM('La durée préférée ne peut pas dépasser la durée de validité.') : pose(ici(d), { pfd: { t: [+a, +b], ...(na ? { na: 1 } : {}) } });
add(IFS, 'ipv6 nd prefix default N N', pfd(0), K); add(IFS, 'ipv6 nd prefix default N N no-autoconfig', pfd(1), K); add(IFS, 'no ipv6 nd prefix default', (N, d) => pose(ici(d), { pfd: null }), K);
add(IFS, 'no ipv6 nd prefix ' + PFX, (N, d, [x]) => { const p = lisP(x), i = ici(d); return pose(i, { pfx: (i.v6 && i.v6.pfx || []).filter(y => y.p !== reseau(p.a, p.l) || y.l !== p.l) }); }, K);

/* ---------- Configurer : routes ---------- */
function route(d, x, ifn, nh, ad) {
  const p = lisP(x); if (!p) return { e: MAL }; const r = { p: reseau(p.a, p.l), l: p.l }; if (ifn != null) { const n = nomIf(ifn); if (!n || !d.ifs[n]) return { e: MAL }; r.ifn = n; }
  if (nh != null) { r.nh = lis(nh); if (estMC(r.nh)) return { e: MAL }; if (estLL(r.nh) && !r.ifn) return { e: '% Interface has to be specified for a link-local nexthop' }; }
  if (ad != null) { if (+ad < 1 || +ad > 254) return { e: MAL }; if (+ad > 1) r.ad = +ad; } return { r };
}
const meme = (a, b) => a.p === b.p && a.l === b.l && a.nh === b.nh && a.ifn === b.ifn;
const poseR = (N, d, x, i, n, a) => { const { e, r } = route(d, x, i, n, a); if (e) return e; regle(d, { rt: [...(glob(d).rt || []).filter(y => !meme(y, r)), r] }); return r.nh && Object.keys(d.ifs).some(k => actif(d.ifs[k]) && (d.ifs[k].v6.a || []).some(y => y.a === r.nh)) ? '(Simulateur : attention, ce prochain saut est une adresse de ce routeur. Il faut celle du routeur d\'en face.)' : r.p !== lisP(x).a ? `(Simulateur : enregistré comme ${ios(r.p)}/${r.l}, l'adresse du réseau.)` : ''; };
const oteR = (d, x, i, n) => { const { e, r } = route(d, x, i, n); if (e) return e; const L = glob(d).rt || [], M = L.filter(y => !(n == null && i == null ? y.p === r.p && y.l === r.l : meme(y, r))); if (M.length === L.length) return '(Simulateur : aucune route comme celle-là.)'; return regle(d, { rt: M }); };
for (const [q, f] of [[`${PFX} ${ADR}`, a => [a[0], null, a[1], a[2]]], [`${PFX} IF`, a => [a[0], a[1], null, a[2]]], [`${PFX} IF ${ADR}`, a => [a[0], a[1], a[2], a[3]]]]) for (const n of ['', ' N']) { add('conf', 'ipv6 route ' + q + n, (N, d, a) => poseR(N, d, ...f(a)), K); add('conf', 'no ipv6 route ' + q + n, (N, d, a) => oteR(d, ...f(a)), K); }
add('conf', 'no ipv6 route ' + PFX, (N, d, [x]) => oteR(d, x), K);

/* ---------- Configurer : OSPFv3 ---------- */
const NORTR = p => `%OSPFv3-4-NORTRID: OSPFv3 process ${p} could not pick a router-id, please configure manually`;
const majO = (d, o) => regle(d, { ospf: propre({ ...glob(d).ospf, ...o }) });
const cree = (N, d, p) => { const o = glob(d).ospf; if (o && o.pid !== +p) return `(Simulateur : un seul processus OSPFv3 par routeur, et ${o.pid} existe déjà.)`; if (!glob(d).on) return SIM('Active d\'abord le routage IPv6, en mode configuration : ipv6 unicast-routing.'); if (!o) { regle(d, { ospf: { pid: +p } }); if (rid(build(N), d) == null) return { m: NORTR(p) }; } return ''; };
add('conf', 'ipv6 router ospf N', (N, d, [p]) => { const r = cree(N, d, p); if (typeof r === 'string' && r) return r; X.setMode(d, 'ospf6'); return r.m || ''; }, K);
add('conf', 'no ipv6 router ospf N', (N, d, [p]) => { const o = glob(d).ospf; if (!o || o.pid !== +p) return ''; regle(d, { ospf: null }); for (const i of Object.values(d.ifs)) if (i.v6) pose(i, { op: null, oa: null }); return ''; }, K);
add('ospf6', 'router-id A.B.C.D', (N, d, [r]) => { const v = ip2n(r); if (!v) return MAL; const nb = (monte(N).v6.ospf.nb[d.id] || []).length, a = Object.values(N.devs).find(x => x !== d && glob(x).ospf && glob(x).ospf.rid === v), L = []; majO(d, { rid: v }); if (nb) L.push('(Simulateur : appliqué tout de suite. En vrai, OSPFv3 garde l\'ancien numéro jusqu\'à « clear ipv6 ospf process ».)'); if (a) L.push(`(Simulateur : ${a.hostname} utilise déjà ce router-id. Deux routeurs avec le même numéro ne deviennent pas voisins.)`); return L.join('\n'); });
add('ospf6', 'no router-id', (N, d) => majO(d, { rid: null })); add('ospf6', 'no router-id A.B.C.D', (N, d) => majO(d, { rid: null }));
const muets = on => (N, d, [x]) => { const n = nomIf(x), o = glob(d).ospf; if (!n || !d.ifs[n]) return MAL; const A = (o.act || []).filter(y => y !== n), P = (o.passive || []).filter(y => y !== n); return majO(d, o.pdef ? { act: on ? A : [...A, n] } : { passive: on ? [...P, n] : P }); };
add('ospf6', 'passive-interface IF', muets(1)); add('ospf6', 'no passive-interface IF', muets(0)); add('ospf6', 'passive-interface default', (N, d) => majO(d, { pdef: 1, act: null, passive: null })); add('ospf6', 'no passive-interface default', (N, d) => majO(d, { pdef: null, act: null }));
add('ospf6', 'default-information originate', (N, d) => majO(d, { dio: 1 })); add('ospf6', 'default-information originate always', (N, d) => majO(d, { dio: 2 })); for (const s of ['', ' always']) add('ospf6', 'no default-information originate' + s, (N, d) => majO(d, { dio: null }));
add('ospf6', 'auto-cost reference-bandwidth N', (N, d, [v]) => +v < 1 || +v > 4294967 ? MAL : majO(d, { ref: +v === 100 ? null : +v })); add('ospf6', 'no auto-cost reference-bandwidth', (N, d) => majO(d, { ref: null })); add('ospf6', 'log-adjacency-changes', () => '');
add(IFS, 'ipv6 ospf N area N', (N, d, [p, z]) => { const r = cree(N, d, p); if (typeof r === 'string' && r) return r; pose(ici(d), { op: +p, oa: +z }); return r.m || (rid(build(N), d) == null ? NORTR(p) : ''); }, K); add(IFS, 'no ipv6 ospf N area N', (N, d) => pose(ici(d), { op: null, oa: null }), K);
for (const [c, k, a, b] of [['cost', 'oc', 1, 65535], ['hello-interval', 'oh', 1, 65535], ['dead-interval', 'od', 1, 65535], ['priority', 'pri', 0, 255]]) { add(IFS, `ipv6 ospf ${c} N`, (N, d, [v]) => +v < a || +v > b ? MAL : pose(ici(d), { [k]: +v }), K); add(IFS, `no ipv6 ospf ${c}`, (N, d) => pose(ici(d), { [k]: null }), K); }
add('priv', 'clear ipv6 ospf process', (N, d) => { d.pend = { prompt: 'Reset selected OSPFv3 processes? [no]: ', fn: a => { if (/^\s*y/i.test(a)) vu(d, 'clear ipv6 ospf process'); return { out: '' }; } }; return { out: '' }; }, K);

/* ---------- Afficher ---------- */
const ifs = d => Object.keys(d.ifs).sort(X.ifSort), etat = (N, d, n) => ifStatus(N, d.id, n);
const siIf = f => (N, d, [x]) => { const n = nomIf(x); return n && d.ifs[n] ? f(N, d, n) : MAL; };
add('user priv', 'show ipv6 interface brief', (N, d) => { vu(d, 'show ipv6 interface brief'); return ifs(d).map(n => { const i = d.ifs[n], [a, l] = etat(N, d, n), L = actif(i) ? [llDe(d, n), ...(i.v6.a || []).map(x => x.a)] : []; return `${n.padEnd(27)}[${a}/${l}]\n` + (L.length ? L.map(x => '    ' + ios(x)).join('\n') : '    unassigned'); }).join('\n'); }, K);
function unIf(N, d, n, C) {
  const i = d.ifs[n], [a, l] = etat(N, d, n); if (!actif(i)) return null; const up = l === 'up', D = C.v6.dup.filter(o => o.dev === d.id && o.ifn === n), stop = D.some(o => o.ll), ll = llDe(d, n), on = glob(d).on, A = (i.v6.a || []).slice().sort((p, q) => p.a < q.a ? -1 : 1), ra = C.v6.ra.find(r => r.dev === d.id && r.ifn === n), eth = !/^(Serial|Loopback)/.test(n);
  const m = [...new Set([ll, ...A.map(x => x.a)].map(x => 'FF02::1:FF' + (x.slice(26, 28) + ':' + x.slice(28).replace(/^0{1,3}/, '')).toUpperCase()))], ten = up ? '' : ' [TEN]';
  const L = [`${n} is ${a}, line protocol is ${l}`, `  IPv6 is ${stop ? 'stalled' : 'enabled'}, link-local address is ${ios(ll)}${stop ? ' [DUP]' : ten}`, '  No Virtual link-local address(es):', ...(A.length ? ['  Global unicast address(es):', ...A.map(x => `    ${ios(x.a)}, subnet is ${ios(reseau(x.a, x.l))}/${x.l}${(x.eui ? ' [EUI' : '') + (D.some(o => o.a === x.a) ? (x.eui ? '/' : ' [') + 'DUP]' : !up ? (x.eui ? '/' : ' [') + 'TEN]' : x.eui ? ']' : '')}`)] : ['  No global unicast address is configured'])];
  L.push('  Joined group address(es):', '    FF02::1'); if (on) L.push('    FF02::2'); if (i.v6.oa != null && glob(d).ospf) L.push('    FF02::5', ...(eth ? ['    FF02::6'] : [])); L.push(...m.map(x => '    ' + x));
  L.push(`  MTU is ${n.startsWith('Loopback') ? 1514 : 1500} bytes`, '  ICMP error messages limited to one every 100 milliseconds', '  ICMP redirects are enabled', '  ICMP unreachables are sent', '  ND DAD is enabled, number of DAD attempts: 1', '  ND reachable time is 30000 milliseconds (using 30000)');
  if (on && eth) { if (i.v6.sup) L.push(`  ND RAs are suppressed (${i.v6.sup === 2 ? 'all' : 'periodic'})`); else L.push('  ND advertised reachable time is 0 (unspecified)', '  ND advertised retransmit interval is 0 (unspecified)', '  ND router advertisements are sent every 200 seconds', '  ND router advertisements live for 1800 seconds', '  ND advertised default router preference is Medium');
    L.push(i.v6.m ? '  Hosts use DHCP to obtain routable addresses.' : '  Hosts use stateless autoconfig for addresses.'); if (i.v6.o) L.push('  Hosts use DHCP to obtain other configuration.'); }
  return L.join('\n');
}
add('user priv', 'show ipv6 interface', (N, d) => { vu(d, 'show ipv6 interface'); const C = monte(N); return ifs(d).map(n => unIf(N, d, n, C)).filter(Boolean).join('\n'); }, K);
add('user priv', 'show ipv6 interface IF', (N, d, a) => siIf((N2, e, n) => { vu(e, 'show ipv6 interface'); return unIf(N2, e, n, monte(N2)) || ''; })(N, d, a), K);
const CODES = ['Codes: C - Connected, L - Local, S - Static, U - Per-user Static route', '       B - BGP, HA - Home Agent, MR - Mobile Router, R - RIP', '       H - NHRP, I1 - ISIS L1, I2 - ISIS L2, IA - ISIS interarea', '       IS - ISIS summary, D - EIGRP, EX - EIGRP external, NM - NEMO', '       ND - ND Default, NDp - ND Prefix, DCE - Destination, NDr - Redirect', '       RL - RPL, O - OSPF Intra, OI - OSPF Inter, OE1 - OSPF ext 1', '       OE2 - OSPF ext 2, ON1 - OSPF NSSA ext 1, ON2 - OSPF NSSA ext 2', '       la - LISP alt, lr - LISP site-registrations, ld - LISP dyn-eid', '       lA - LISP away, a - Application'];
function sroute(N, d, garde) {
  const R = monte(N).v6.rt[d.id].slice().sort((a, b) => a.p < b.p ? -1 : a.p > b.p ? 1 : a.l - b.l), T = new Map(); for (const r of R) { const k = r.code + r.p + r.l; if (T.has(k)) T.get(k).push(r); else T.set(k, [r]); } if (ifs(d).some(n => actif(d.ifs[n]))) T.set('mc', [{ code: 'L', p: 'ff' + '0'.repeat(30), l: 8, mc: 1, ad: 0 }]);
  const via = r => '     via ' + (r.mc ? 'Null0, receive' : r.code === 'C' ? `${r.ifn}, directly connected` : r.code === 'L' ? `${r.ifn}, receive` : r.nh ? ios(r.nh) + (r.code !== 'S' || r.dit ? ', ' + r.ifn : '') : `${r.ifn}, directly connected`);
  return [`IPv6 Routing Table - default - ${T.size} entries`, ...CODES, ...[...T.values()].filter(L => !garde || garde(L[0])).flatMap(L => [`${L[0].code.padEnd(4)}${ios(L[0].p)}/${L[0].l} [${L[0].ad}/${L[0].m || 0}]`, ...L.map(via)])].join('\n');
}
for (const [s, f] of [['', null], [' connected', r => r.code === 'C'], [' local', r => r.code === 'L'], [' static', r => r.code === 'S'], [' ospf', r => r.code[0] === 'O']]) add('user priv', 'show ipv6 route' + s, (N, d) => { vu(d, 'show ipv6 route'); vu(d, 'show ipv6 route' + s); return sroute(N, d, f); }, K);
add('priv', 'show ipv6 static', (N, d) => { vu(d, 'show ipv6 static'); const R = monte(N).v6.rt[d.id]; return ['IPv6 Static routes', 'Code: * - installed in RIB', ...(glob(d).rt || []).map(r => `${R.some(x => x.code === 'S' && x.p === r.p && x.l === r.l && (x.nh || null) === (r.nh || null) && x.dit === (r.ifn || null)) ? '*' : ' '} ${ios(r.p)}/${r.l}, via ${[r.nh && !r.ifn ? 'nexthop ' + ios(r.nh) : r.nh ? `nexthop ${ios(r.nh)}, interface ${r.ifn}` : 'interface ' + r.ifn]}, distance ${r.ad || 1}`)].join('\n'); }, K);
add('user priv', 'show ipv6 neighbors', (N, d) => { vu(d, 'show ipv6 neighbors'); return ['IPv6 Address                              Age Link-layer Addr State Interface', ...Object.entries(d.nd6 || {}).sort().filter(([, v]) => d.ifs[v.i] && etat(N, d, v.i)[1] === 'up').map(([a, v]) => ios(a).padEnd(44) + `0 ${v.m}  REACH ${shortIf(v.i)}`)].join('\n'); }, K);
add('priv', 'clear ipv6 neighbors', (N, d) => { delete d.nd6; return ''; }, K);
/* OSPFv3 */
const avecO = f => (N, d, a) => { const o = glob(d).ospf; if (!o) return ''; const C = monte(N); return f(N, d, C, o, a); }, numIf = (d, n) => Object.keys(d.ifs).indexOf(n) + 3;
add('priv', 'show ipv6 ospf neighbor', avecO((N, d, C) => { vu(d, 'show ipv6 ospf neighbor'); return ['Neighbor ID     Pri   State           Dead Time   Interface ID    Interface', ...(C.v6.ospf.nb[d.id] || []).map(n => n2ip(n.rid).padEnd(16) + String(n.pri).padStart(3) + '   ' + (n.etat + '/' + n.role).padEnd(16) + '00:00:3' + (n.rid % 9) + '    ' + String(numIf(N.devs[n.dev], n.vifn)).padEnd(16) + n.ifn)].join('\n'); }), K);
add('priv', 'show ipv6 ospf', avecO((N, d, C, o) => { vu(d, 'show ipv6 ospf'); const r = rid(C, d); if (r == null) return NORTR(o.pid); const E = C.v6.ospf.en[d.id] || [], Z = [...new Set(E.map(e => e.area))].sort((a, b) => a - b);
  return [` Routing Process "ospfv3 ${o.pid}" with ID ${n2ip(r)}`, ' SPF schedule delay 5 secs, Hold time between two SPFs 10 secs', ' Minimum LSA interval 5 secs. Minimum LSA arrival 1 secs', ` Number of areas in this device is ${Z.length}. ${Z.length} normal 0 stub 0 nssa`, ...Z.flatMap(z => [`    Area ${z ? z : 'BACKBONE(0)'}`, `        Number of interfaces in this area is ${E.filter(e => e.area === z).length}`])].join('\n'); }), K);
const role = (C, e) => { if (e.ifn.startsWith('Loopback')) return 'LOOPBACK'; if (e.ifn.startsWith('Serial')) return 'POINT_TO_POINT'; const D = C.v6.ospf.dr(e); return D.dr === e ? 'DR' : D.bdr === e ? 'BDR' : 'DROTHER'; };
function ospfIf(N, d, C, o, e) { const t = role(C, e), V = (C.v6.ospf.nb[d.id] || []).filter(x => x.ifn === e.ifn), D = C.v6.ospf.dr(e), [h, m] = e.h.split(',');
  const L = [`${e.ifn} is up, line protocol is up`, `  Link Local Address ${ios(e.ll)}, Interface ID ${numIf(d, e.ifn)}`, `  Area ${e.area}, Process ID ${o.pid}, Instance ID 0, Router ID ${n2ip(e.rid)}`, `  Network Type ${/^(L|P)/.test(t) ? t : 'BROADCAST'}, Cost: ${e.c}`]; if (t === 'LOOPBACK') return L.concat('  Loopback interface is treated as a stub Host').join('\n');
  L.push(`  Transmit Delay is 1 sec, State ${t}${t[0] === 'P' ? ',' : `, Priority ${e.pri}`}`); if (D.dr) L.push(`  Designated Router (ID) ${n2ip(D.dr.rid)}, local address ${ios(D.dr.ll)}`); if (D.bdr) L.push(`  Backup Designated router (ID) ${n2ip(D.bdr.rid)}, local address ${ios(D.bdr.ll)}`); else if (t[0] !== 'P') L.push('  No backup designated router on this network');
  L.push(`  Timer intervals configured, Hello ${h}, Dead ${m}, Wait ${m}, Retransmit 5`, e.passive ? '    No Hellos (Passive interface)' : '    Hello due in 00:00:05', `  Neighbor Count is ${V.length}, Adjacent neighbor count is ${V.filter(x => x.etat === 'FULL').length}`, ...V.filter(x => x.etat === 'FULL').map(x => `    Adjacent with neighbor ${n2ip(x.rid)}${x.role === 'DR' ? '  (Designated Router)' : x.role === 'BDR' ? '  (Backup Designated Router)' : ''}`)); return L.join('\n'); }
add('priv', 'show ipv6 ospf interface', avecO((N, d, C, o) => { vu(d, 'show ipv6 ospf interface'); return (C.v6.ospf.en[d.id] || []).map(e => ospfIf(N, d, C, o, e)).join('\n'); }), K);
add('priv', 'show ipv6 ospf interface IF', avecO((N, d, C, o, [x]) => { const n = nomIf(x); if (!n || !d.ifs[n]) return MAL; vu(d, 'show ipv6 ospf interface'); const e = (C.v6.ospf.en[d.id] || []).find(y => y.ifn === n); return e ? ospfIf(N, d, C, o, e) : ''; }), K);
add('priv', 'show ipv6 ospf interface brief', avecO((N, d, C, o) => { vu(d, 'show ipv6 ospf interface'); const Q = { LOOPBACK: 'LOOP', POINT_TO_POINT: 'P2P', DROTHER: 'DROTH' }; return ['Interface    PID   Area            Intf ID    Cost  State Nbrs F/C', ...(C.v6.ospf.en[d.id] || []).map(e => { const t = role(C, e), V = (C.v6.ospf.nb[d.id] || []).filter(x => x.ifn === e.ifn); return shortIf(e.ifn).padEnd(13) + String(o.pid).padEnd(6) + String(e.area).padEnd(16) + String(numIf(d, e.ifn)).padEnd(11) + String(e.c).padEnd(6) + (Q[t] || t).padEnd(6) + `${V.filter(x => x.etat === 'FULL').length}/${V.length}`; })].join('\n'); }), K);

/* ---------- ping et traceroute d'un routeur ---------- */
function pingR(N, d, x, o = {}) {
  const a = lis(x); if (estLL(a) && !o.oif) { d.pend = { prompt: 'Output Interface: ', fn: r => { const n = nomIf(r.trim()); return n && d.ifs[n] ? { out: pingR(N, d, x, { oif: n }) } : { out: '% Invalid interface. Use full interface name without spaces (e.g. Serial0/1)' }; } }; return { out: '' }; }
  const r = ping(N, d.id, a, o); vu(d, 'ping'); d.seen['ping ' + ecris(a)] = r.ok; if (r.why === 'noroute' && r.at === d.id) return `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${ios(a)}, timeout is 2 seconds:\n\n% No valid route for destination\nSuccess rate is 0 percent (0/1)`;
  const t = r.ok ? '!!!!!' : r.why === 'drop' && r.at !== d.id ? 'UUUUU' : '.....'; return `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${ios(a)}, timeout is 2 seconds:\n${o.oif || o.dit ? `Packet sent with a source address of ${ios(r.src || a)}${o.oif ? '%' + o.oif : ''}\n` : ''}${t}\nSuccess rate is ${r.ok ? 100 : 0} percent (${r.ok ? 5 : 0}/5)${r.ok ? ', round-trip min/avg/max = 0/0/1 ms' : ''}`;
}
for (const p of ['ping ', 'ping ipv6 ']) { add('user priv', p + ADR, (N, d, [x]) => pingR(N, d, x), K); add('priv', p + ADR + ' source IF', (N, d, [x, i]) => { const n = nomIf(i), C = monte(N), o = C.v6.own.filter(y => y.dev === d.id && y.ifn === n), s = o.find(y => !y.ll) || o[0]; return s ? pingR(N, d, x, { src: s.a, dit: 1 }) : '% Invalid source interface - IPv6 not enabled or interface is down'; }, K); }
for (const p of ['traceroute ', 'traceroute ipv6 ']) add('user priv', p + ADR, (N, d, [x]) => { const a = lis(x), r = ping(N, d.id, a); d.seen['traceroute ' + ecris(a)] = r.ok; const H = r.path.map((h, k) => `  ${k + 1} ${ios(h)} 0 msec 0 msec 0 msec`); if (!r.ok) for (let k = 0; k < 3; k++) H.push(`  ${H.length + 1}  *  *  *`); return `Type escape sequence to abort.\nTracing the route to ${ios(a)}\n\n${H.join('\n')}`; }, K);

/* ---------- show running-config ---------- */
V6.cfg = (d, ou) => { const g = glob(d), L = []; if (ou === 'haut' && g.on) L.push('ipv6 unicast-routing'); if (ou === 'rt') for (const r of g.rt || []) L.push('ipv6 route ' + [ios(r.p) + '/' + r.l, r.ifn, r.nh && ios(r.nh), r.ad].filter(x => x != null).join(' '));
  if (ou === 'ospf' && g.ospf) { const o = g.ospf; L.push('ipv6 router ospf ' + o.pid); if (o.rid != null) L.push(' router-id ' + n2ip(o.rid)); if (o.ref) L.push(' auto-cost reference-bandwidth ' + o.ref); if (o.dio) L.push(' default-information originate' + (o.dio === 2 ? ' always' : '')); if (o.pdef) L.push(' passive-interface default', ...(o.act || []).map(n => ' no passive-interface ' + n)); else for (const n of o.passive || []) L.push(' passive-interface ' + n); L.push('!'); } return L; };
V6.cfgIf = i => { const v = i.v6, L = []; if (!v) return L; if (v.ll) L.push(` ipv6 address ${ios(v.ll)} link-local`); for (const x of v.a || []) L.push(` ipv6 address ${x.eui ? ios(reseau(x.a, 64)) + '/' + x.l + ' eui-64' : ios(x.a) + '/' + x.l}`); if (v.en) L.push(' ipv6 enable'); if (v.pfd) L.push(` ipv6 nd prefix default ${v.pfd.t.join(' ')}${v.pfd.na ? ' no-autoconfig' : ''}`); for (const p of v.pfx || []) L.push(` ipv6 nd prefix ${ios(p.p)}/${p.l}${p.t ? ' ' + p.t.join(' ') : ''}${p.na ? ' no-autoconfig' : ''}`); if (v.m) L.push(' ipv6 nd managed-config-flag'); if (v.o) L.push(' ipv6 nd other-config-flag'); if (v.sup) L.push(' ipv6 nd ra suppress' + (v.sup === 2 ? ' all' : ''));
  if (v.oa != null) L.push(` ipv6 ospf ${v.op} area ${v.oa}`); for (const [k, c] of [['oc', 'cost'], ['oh', 'hello-interval'], ['od', 'dead-interval'], ['pri', 'priority']]) if (v[k] != null) L.push(` ipv6 ospf ${c} ${v[k]}`); return L; };
/* Voisins OSPFv3 qui apparaissent ou disparaissent : message sur la console */
const voisins = N => { const R = {}; if (!Object.values(N.devs).some(d => glob(d).ospf)) return null; const O = monte(N).v6.ospf; for (const [id, L] of Object.entries(O.nb)) for (const v of L) if (v.etat === 'FULL') R[[id, v.rid, v.ifn].join('|')] = 1; return R; };
V6.avant = voisins; V6.apres = (N, a) => { const b = voisins(N) || {}; a = a || {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { if (!a[k] === !b[k]) continue; const [id, r, ifn] = k.split('|'), d = N.devs[id]; if (!d) continue; const p = (glob(d).ospf || {}).pid || 1; (d.logq = d.logq || []).push(`%OSPFv3-5-ADJCHG: Process ${p}, Nbr ${n2ip(+r)} on ${ifn} from ${b[k] ? 'LOADING to FULL, Loading Done' : `FULL to DOWN, Neighbor Down: ${d.ifs[ifn] && ifStatus(N, id, ifn)[1] === 'up' ? 'Dead timer expired' : 'Interface down or detached'}`}`); } };

/* ---------- PC ---------- */
const ZID = '%11', tir = m => m.replace(/\./g, '').replace(/(..)(?!$)/g, '$1-'), zone = h => ecris(h) + (estLL(h) ? ZID : '');
/* Ce que « ipconfig » ajoute pour IPv6 */
V6.ipc = (N, d) => { const e = monte(N).v6.pc[d.id]; return e ? { adr: e.adr.map(o => ecris(o.a)), ll: ecris(e.ll) + ZID, gw: e.gw.map(zone), dns: e.dns.map(ecris) } : { adr: [], ll: null, gw: [], dns: [] }; };
const sansZ = s => s.replace(/%\d+$/, '').replace(/^\[|\]$/g, '');
const STAT = (a, n, k, bas) => `\n\nStatistiques Ping pour ${a}:\n    Paquets : envoyés = ${n}, reçus = ${k}, perdus = ${n - k} (perte ${k ? 0 : 100}%),${bas}`;
function pingPc(N, d, s, n) {
  const a = lis(sansZ(s)), t = ecris(a), r = a === LO ? { ok: true, path: [] } : ping(N, d.id, a), b = a === LO || r.ok ? null : r; d.seen['ping ' + t] = r.ok; if (r.ok) delete d.seen['pingKO ' + t]; else d.seen['pingKO ' + t] = true;
  const de = r.path && r.path.length ? ecris(r.path[r.path.length - 1]) : null; let l = `Réponse de ${t} : temps<1ms`, k = n, note = '';
  if (b) { k = 0; l = 'Délai d\'attente de la demande dépassé.'; if (b.why === 'noroute' && b.at === d.id) l = 'PING : échec de la transmission. Défaillance générale.'; else if (b.why === 'arp' && b.at === d.id) l = 'Impossible de joindre l\'hôte de destination.'; else if (!b.aller && b.why === 'drop' && de) { l = `Réponse de ${de} : Impossible de joindre le réseau de destination.`; k = n; note = `\n(Attention : ces ${n} « reçus » sont des messages d'erreur, pas des réponses de ${t}. Le ping a échoué.)`; } }
  return { out: `\nEnvoi d'une requête 'Ping'  ${t} avec 32 octets de données :\n${Array(n).fill(l).join('\n')}` + STAT(t, n, k, r.ok ? '\nDurée approximative des boucles en millisecondes :\n    Minimum = 0ms, Maximum = 0ms, Moyenne = 0ms' : note) };
}
const PB = { out: 'Le paramètre est incorrect.' };
V6.pc = (N, d, t, tl) => {
  let m = /^ping\s+(.*)$/.exec(tl); if (m) { const nb = /-n\s+(\d+)/.exec(m[1]), c = m[1].replace(/-n\s+\d+|-6|-t/g, '').trim(); if (c.includes(':') && lis(sansZ(c))) return pingPc(N, d, c, Math.max(1, Math.min(10, nb ? +nb[1] : 4))); if (c.includes(':')) return { out: `La requête Ping n'a pas pu trouver l'hôte ${c}. Vérifiez le nom et essayez à nouveau.` }; }
  m = /^tracert\s+(?:-6\s+)?(\S*:\S*)$/.exec(tl); if (m) { const a = lis(sansZ(m[1])); if (!a) return { out: `Impossible de résoudre le nom système cible ${m[1]}.` }; const r = ping(N, d.id, a); d.seen['tracert ' + ecris(a)] = r.ok; const L = r.path.map((h, k) => `  ${k + 1}    <1 ms    <1 ms    <1 ms  ${ecris(h)}`); if (!r.ok) L.push(`  ${L.length + 1}     *        *        *     Délai d'attente de la demande dépassé.`); return { out: `\nDétermination de l'itinéraire vers ${ecris(a)} avec un maximum de 30 sauts.\n\n${L.join('\n')}\n\n${r.ok ? 'Itinéraire déterminé.' : '(Le simulateur s\'arrête au premier saut sans réponse.)'}` }; }
  m = /^curl\s+(?:-6\s+)?(?:-g\s+)?(?:http:\/\/)?\[([^\]]*)\]\/?$/.exec(tl); if (m) { const a = lis(m[1]); if (!a) return { out: 'curl: (3) bad range in URL position 9' }; const r = ping(N, d.id, a, { dport: 80 }); d.seen['curl ' + ecris(a)] = r.ok; return { out: r.ok ? '<html><body><h1>Serveur web TSSR<\/h1><p>La page s\'affiche : HTTP (TCP 80) passe.<\/p><\/body><\/html>' : `curl: (28) Failed to connect to ${ecris(a)} port 80: Timed out` }; }
  m = /^(?:test-netconnection|tnc)\s+(\S*:\S*)\s+-port\s+(\d+)$/.exec(tl); if (m) { const a = lis(m[1]); if (!a) return { out: `AVERTISSEMENT : la résolution du nom ${m[1]} a échoué` }; const r = ping(N, d.id, a, { dport: +m[2] }); d.seen[`tnc ${ecris(a)} ${m[2]}`] = r.ok; return { out: `\nComputerName     : ${m[1]}\nRemoteAddress    : ${ecris(a)}\nRemotePort       : ${m[2]}\nSourceAddress    : ${r.src ? ecris(r.src) : ''}\nTcpTestSucceeded : ${r.ok ? 'True' : 'False'}\n` }; }
  /* L'état est recalculé à chaque instant : rien à redemander, on montre le résultat */
  if (/^ipconfig\s+\/(renew6|release6)$/.test(tl)) return /release/.test(tl) ? { out: '(Simulateur : l\'adresse IPv6 automatique est recalculée à chaque instant, « /release6 » ne la rend pas.)' } : X.exec(N, d.id, 'ipconfig');
  if (!/^netsh\s+int(erface)?\s+ipv6\b/.test(tl)) return null;
  const r = t.replace(/^netsh\s+\S+\s+ipv6\s*/i, '').trim(), e = monte(N).v6.pc[d.id], V = r.match(/"[^"]*"|\S+/g) || [], v = V.map(x => x.replace(/^(interface|address|nexthop|prefix|store|name)=/i, '').replace(/"/g, '')), cmd = v.slice(0, 2).join(' ').toLowerCase(), carte = x => /^(ethernet|11)$/i.test(x || '');
  if (/^show addr/.test(cmd)) { vu(d, 'netsh ipv6 show'); const Q = { manuel: 'Manuel', slaac: 'Public', dhcp: 'Dhcp' }, li = (q, a) => `${q.padEnd(11)}${'Préféré'.padEnd(16)}${(q === 'Autre' || q === 'Manuel' ? 'infinite' : '29d23h59m').padStart(10)} ${(q === 'Autre' || q === 'Manuel' ? 'infinite' : '6d23h59m').padStart(10)} ${a}`; return { out: ['', 'Interface 11 : Ethernet', '', 'Type adr   État DAD        Vie valide Vie préf.  Adresse', '---------  --------------- ---------- ---------- ------------------------', ...e.adr.map(o => li(Q[o.q], ecris(o.a))), li('Autre', ecris(e.ll) + ZID)].join('\n') }; }
  if (/^show neigh/.test(cmd)) { vu(d, 'netsh ipv6 show neighbors'); return { out: ['', 'Interface 11 : Ethernet', '', '', 'Adresse Internet                              Adresse physique   Type', '--------------------------------------------  -----------------  -----------', ...Object.entries(d.nd6 || {}).sort().map(([a, x]) => ecris(a).padEnd(46) + tir(x.m).padEnd(19) + 'Joignable')].join('\n') }; }
  if (/^(add|set) address$/.test(cmd)) { if (!carte(v[2]) || !v[3]) return PB; const p = lisP(v[3].includes('/') ? v[3] : v[3] + '/64'); if (!p || refus(p.a) || estLL(p.a)) return PB; d.v6 = Object.assign({}, d.v6, { a: p.a, l: p.l }); delete d.nd6; vu(d, 'netsh ipv6'); const D = monte(N).v6.dup.some(o => o.dev === d.id && o.a === p.a); return { out: D ? '(Simulateur : un autre appareil du réseau a déjà cette adresse. Windows la marque « Dupliqué » et ne s\'en sert pas.)' : '' }; }
  if (/^del\w* address$/.test(cmd)) { if (!carte(v[2]) || !d.v6 || lis((v[3] || '').split('/')[0]) !== d.v6.a) return { out: 'Élément introuvable.' }; delete d.v6; delete d.nd6; return { out: '' }; }
  if (/^add route$/.test(cmd)) { const p = lisP(v[2] || ''), g = lis(v[4] || ''); if (!p || p.l || p.a !== Z32) return { out: '(Simulateur : ce PC accepte seulement la route par défaut, ::/0.)' }; if (!carte(v[3]) || !g) return PB; if (!d.v6 || !d.v6.a) return { out: '(Simulateur : écris d\'abord l\'adresse du PC. Une adresse automatique reçoit sa passerelle du routeur.)' }; d.v6.gw = g; return { out: '' }; }
  if (/^del\w* route$/.test(cmd)) { if (!d.v6 || !d.v6.gw) return { out: 'Élément introuvable.' }; delete d.v6.gw; return { out: '' }; }
  return { out: 'Syntaxe : netsh interface ipv6 add address "Ethernet" <adresse>/<longueur>   puis   netsh interface ipv6 add route ::/0 "Ethernet" <passerelle>\nVoir : netsh interface ipv6 show addresses, netsh interface ipv6 show neighbors' };
};

Object.assign(HELP, { 'ipv6': 'IPv6 information', 'unicast-routing': 'Enable unicast routing', 'link-local': 'Use link-local address', 'eui-64': 'Use eui-64 interface identifier', 'enable': 'Enable IPv6 on interface', 'nd': 'IPv6 interface Neighbor Discovery subcommands', 'ra': 'Router Advertisement control', 'suppress': 'Suppress IPv6 Router Advertisements', 'managed-config-flag': 'Hosts should use DHCP for address config', 'other-config-flag': 'Hosts should use DHCP for non-address config', 'prefix': 'Configure IPv6 Routing Prefix Advertisement', 'no-autoconfig': 'Do not use prefix for autoconfiguration', 'local': 'Local routes', [ADR]: 'IPv6 address', [PFX]: 'IPv6 prefix' });
Object.assign(V6, { lis, lisP, ecris, ios, reseau, dans, nature, estLL, estMC, eui, iid, monte, ping, pourquoi, glob, regle, pose, actif, llDe, rid, serveur, estR, Z32 }); S.V6 = V6;
})();
