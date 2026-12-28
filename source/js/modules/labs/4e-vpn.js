/* =====================================================================
   Simulateur Cisco : VPN, sans document ni page.
   Entre deux routeurs : IPsec avec une crypto map (IKEv1 ou IKEv2) ou une interface Tunnel (GRE, ou IPsec seul). Pour un poste distant : WireGuard, entre un PC et un serveur.
   Règles et affichages comparés aux documentations Cisco et WireGuard le 25/12/2026 (sources : docs/decisions.md et page « Ce qui est simulé »).
   Aucun vrai chiffrement : le simulateur compare les réglages des deux côtés, puis envoie les vrais paquets (UDP 500, ESP, GRE, UDP WireGuard) à travers le réseau du plan. Une ACL, un NAT ou une route absente les arrêtent donc vraiment.
   Réglages : d.plus.vpn = { pol, key, ts, map, prof, v2: { prop, pol, ring, pr } }, i.cmap (crypto map posée), i.tun = { si | sa, d, m, p } (interface Tunnel).
   PC et serveur : d.wg = { on, k (clé privée), a, l, port, dns, fwd, peers: [{ nom, pub, ips: [[réseau, longueur]], ep: [ip, port] }] }.
   Mémoire, jamais une configuration : d.vpnm (échanges faits). L'état des tunnels se recalcule à chaque fois.
   Le moteur (4-cisco-moteur.js) appelle VPN : debut, fin et recurse autour de build ; clair, sortie, wg et relais pendant le transport d'un paquet.
   ===================================================================== */
(() => {
'use strict';
const S = CiscoSim, X = S._, { add, HELP, VPN, lookup, setMode, owns, deliver } = X, { ip2n, n2ip, shortIf, parseIf, build, ping, ifStatus, netOf, pmask, plen } = S;
const MAL = '% Invalid input detected at \'^\' marker.', INC = '% Incomplete command.', K = 'r6';
const plus = d => (d.plus = d.plus || {}), vu = (d, k) => { d.seen[k] = true; }, estR = d => !!d && d.kind === 'router' && !d.fw && d.role !== 'net';
const V0 = () => ({ pol: {}, key: [], ts: {}, map: {}, prof: {}, v2: { prop: {}, pol: {}, ring: {}, pr: {} } });
const lit = d => (d.plus && d.plus.vpn) || V0(), regl = d => { const p = plus(d); return (p.vpn = p.vpn || V0()); };
const vide = v => !Object.keys(v.pol).length && !v.key.length && !Object.keys(v.ts).length && !Object.keys(v.map).length && !Object.keys(v.prof).length && !Object.values(v.v2).some(x => Object.keys(x).length);
const range = d => { if (d.plus && d.plus.vpn && vide(d.plus.vpn)) { delete d.plus.vpn; if (!Object.keys(d.plus).length) delete d.plus; } return ''; };
const nomIf = x => { const p = parseIf(x); return p && (p.sub != null ? p.base + '.' + p.sub : p.base); };
const copie = o => JSON.parse(JSON.stringify(o));

/* ---------- Chercher un accord entre les deux côtés ---------- */
const POL0 = () => ({ e: 'des', h: 'sha', a: 'rsa-sig', g: '1', l: 86400 });
const nums = o => Object.keys(o).map(Number).sort((a, b) => a - b);
const couvre = (g, p) => !!g.any || (!p.any && (g.w | p.w) >>> 0 === g.w >>> 0 && ((g.ip & ~g.w) >>> 0) === ((p.ip & ~g.w) >>> 0));   // l'adresse g contient-elle p ?
const dansA = (a, ip) => !!a.any || ((ip & ~a.w) >>> 0) === ((a.ip & ~a.w) >>> 0);
const regle = (d, nom, k) => { const A = d.acls[nom]; if (!A || !A.ext) return null; for (const r of A.rules) { if (r.remark != null) continue; if (r.proto !== 'ip' && r.proto !== k.proto) continue; if (!dansA(r.src, k.src) || !dansA(r.dst, k.dst) || (r.port != null && r.port !== k.dport)) continue; return r; } return null; };
const complet = (d, m) => !!(m.peer.length && m.ts.length && m.acl && d.acls[m.acl]);
/* L'entrée de la crypto map qui concerne ce paquet : la première, dans l'ordre des numéros, dont l'ACL dit permit */
function entree(d, nom, k) { const M = lit(d).map[nom]; if (!M) return null; for (const n of nums(M)) { if (!complet(d, M[n])) continue; const r = regle(d, M[n].acl, k); if (r && r.act === 'permit') return { n, m: M[n], r }; } return null; }
const clePour = (d, ip) => { const L = lit(d).key.filter(x => netOf(ip, x.m) === netOf(x.ip, x.m)).sort((a, b) => plen(b.m) - plen(a.m)); return L.length ? L[0].k : null; };
/* Un paquet porteur, à part : ses traductions NAT ne se mélangent pas avec celles du paquet transporté */
const porteur = C => Object.assign({}, C, { natLog: [], natFlow: [] });
const envoie = (C, dev, src, dst, proto, port, o = {}) => { const p = Object.assign({ src, dst, proto, dport: port || null, sport: port || null, hors: true }, o), a = deliver(C, dev, p); a.p = p; return a; };
const quoi = (C, a) => ({ ou: a.dev, par: a.why, stop: a.p && a.p.stop });

/* Profil IKEv2 utilisable pour ce voisin : complet, et qui accepte son adresse */
function v2De(d, nom, ip) {
  const V = lit(d).v2, p = V.pr[nom]; if (!p) return { m: 'v2profil' }; if (!p.id.length || !p.al || !p.ar) return { m: 'v2incomplet' }; if (!p.id.some(x => netOf(ip, x.m) === netOf(x.ip, x.m))) return { m: 'v2identite' };
  const R = V.ring[p.ring]; if (!R) return { m: 'v2ring' }; const e = Object.values(R).find(x => x.ip != null && netOf(ip, x.m) === netOf(x.ip, x.m)); if (!e || !e.l || !e.r) return { m: 'v2cle' };
  const P = Object.values(V.pol).flat().map(n => V.prop[n]).filter(x => x && x.e.length && x.i.length && x.g.length); return { l: e.l, r: e.r, props: P.length ? P : [{ e: ['aes-cbc-256', 'aes-cbc-192', 'aes-cbc-128'], i: ['sha512', 'sha384', 'sha256', 'sha1', 'md5'], g: ['5', '2'] }], defaut: !P.length };
}
/* cote : { d, ip, ts : [noms], pfs, v2 : profil IKEv2 ou null, r : ligne de l'ACL ou null, genre }. a commence, b répond. */
function accord(a, b) {
  const ko = (m, x = {}) => ({ ok: false, m, st: { politique: 'MM_NO_STATE', sanscle: 'MM_NO_STATE', cle: 'MM_KEY_EXCH' }[m] || (x.ph === 2 ? 'QM_IDLE' : 'MM_NO_STATE'), a: a.d.id, b: b.d.id, ...x });
  if (!!a.v2 !== !!b.v2) return ko('version'); let base;
  if (!a.v2) {
    const A = lit(a.d).pol, B = lit(b.d).pol; if (!nums(A).length || !nums(B).length) return ko('sanspol', { qui: nums(A).length ? b.d.id : a.d.id });
    for (const x of nums(A)) { const y = nums(B).find(y => ['e', 'h', 'a', 'g'].every(k => A[x][k] === B[y][k])); if (y != null) { base = A[x]; break; } }
    if (!base) { const p = A[nums(A)[0]], q = B[nums(B)[0]]; return ko('politique', { diff: ['e', 'h', 'a', 'g'].filter(k => p[k] !== q[k]).map(k => [k, p[k], q[k]]) }); }
    if (base.a !== 'pre-share') return ko('certificat'); const ka = clePour(a.d, b.ip), kb = clePour(b.d, a.ip); if (ka == null || kb == null) return ko('sanscle', { qui: ka == null ? a.d.id : b.d.id, pour: ka == null ? b.ip : a.ip }); if (ka !== kb) return ko('cle');
  } else {
    const A = v2De(a.d, a.v2, b.ip), B = v2De(b.d, b.v2, a.ip); if (A.m || B.m) return ko(A.m || B.m, { qui: A.m ? a.d.id : b.d.id, pour: A.m ? b.ip : a.ip });
    for (const p of A.props) for (const q of B.props) { const c = k => p[k].find(x => q[k].includes(x)); if (!base && c('e') && c('i') && c('g')) base = { e: c('e'), h: c('i'), g: c('g'), a: 'PSK' }; }
    if (!base) { const p = A.props[0], q = B.props[0]; return ko('politique', { diff: ['e', 'i', 'g'].filter(k => !p[k].some(x => q[k].includes(x))).map(k => [k, p[k].join(' '), q[k].join(' ')]) }); } if (A.l !== B.r || A.r !== B.l) return ko('cle');
  }
  const T = x => x.ts.map(n => lit(x.d).ts[n]).filter(Boolean), ta = T(a).find(t => T(b).some(u => u.t === t.t)); if (!ta) { const p = T(a)[0], q = T(b)[0]; return ko(p && q ? 'transform' : 'sanstransform', { ph: 2, qui: p ? b.d.id : a.d.id, diff: p && q ? [['t', p.t, q.t]] : [] }); }
  if (b.pfs && a.pfs !== b.pfs) return ko('pfs', { ph: 2 });
  if (a.r && b.acl != null && !(b.d.acls[b.acl] || { rules: [] }).rules.some(r => r.act === 'permit' && r.src && r.dst && couvre(r.src, a.r.dst) && couvre(r.dst, a.r.src))) return ko('miroir', { ph: 2, acl: b.acl, r: a.r });
  return { ok: true, st: 'QM_IDLE', base, ts: ta.t, v: a.v2 ? 2 : 1 };
}
/* Les deux routeurs s'entendent-ils ? de : { d, ip } qui commence, vers : adresse du voisin, ca : ses réglages, trouve(d, ip) : ceux d'en face */
function negocie(C, d, ip, vers, ca, trouve) {
  const Q = porteur(C), a = envoie(Q, d.id, ip, vers, 'udp', 500), base = { a: d.id, peer: vers, st: 'MM_NO_STATE' }; if (!a.ok) return { ok: false, m: 'joindre', ...base, ...quoi(C, a) };
  const B = C.N.devs[a.dev]; if (a.p.src !== ip) return { ok: false, m: 'nat', ...base, b: B.id }; if (!estR(B)) return { ok: false, m: 'personne', ...base, b: B.id };
  const r = envoie(Q, B.id, vers, ip, 'udp', 500, { ret: true }); if (!r.ok) return { ok: false, m: 'joindre', retour: 1, ...base, b: B.id, ...quoi(C, r) };
  const cb = trouve(B, vers); if (cb.m) return { ok: false, ...base, b: B.id, ...cb }; const x = accord({ d, ip, ...ca }, { d: B, ip: vers, ...cb }); x.peer = vers; x.b = B.id; x.a = d.id; return x;
}
/* Ce que le routeur d'en face prévoit pour l'adresse ip, sur l'interface qui porte « ici » */
const cotesMap = (ip, r) => (B, ici) => {
  const L = lit(B), pos = Object.entries(B.ifs).find(([, i]) => i.ip === ici) || [], nom = pos[1] && pos[1].cmap, ailleurs = Object.entries(B.ifs).find(([, i]) => i.cmap);
  if (!nom) return { m: ailleurs ? 'interface' : Object.keys(L.map).length ? 'pasposee' : 'rien', ou: pos[0], la: ailleurs && ailleurs[0] };
  const M = L.map[nom] || {}, E = nums(M).map(n => M[n]).filter(m => m.peer.includes(ip)); if (!E.length) return { m: 'peer', autre: nums(M).flatMap(n => M[n].peer) }; const bon = E.filter(m => complet(B, m)); if (!bon.length) return { m: 'incomplet', manque: E[0].ts.length ? 'match address' : 'set transform-set' };
  const m = bon.find(m => (B.acls[m.acl].rules || []).some(x => x.act === 'permit' && x.dst && couvre(x.src, r.dst) && couvre(x.dst, r.src))) || bon[0]; return { ts: m.ts, pfs: m.pfs, v2: m.v2, acl: m.acl };
};

/* ---------- Interfaces Tunnel ---------- */
let enCalcul = false, courant = null;
const srcTun = (N, d, t) => { if (t.si) { const i = d.ifs[t.si]; return i && i.ip != null && ifStatus(N, d.id, t.si)[1] === 'up' ? i.ip : null; } if (t.sa == null) return null; const e = Object.entries(d.ifs).find(([n, i]) => i.ip === t.sa && !n.startsWith('Tunnel')); return e && ifStatus(N, d.id, e[0])[1] === 'up' ? t.sa : null; };
function calcule(N, coupes) {
  const L = []; for (const d of Object.values(N.devs)) if (estR(d) && !d.off) for (const [n, i] of Object.entries(d.ifs)) if (i.tun) L.push({ d, n, t: i.tun, k: d.id + ':' + n, i });
  if (!L.length) return null; const etat = {}, paires = []; let C; enCalcul = true; try { C = build(N); } finally { enCalcul = false; }
  for (const x of L) { const s = x.src = srcTun(N, x.d, x.t); x.m = coupes && coupes.includes(x.k) ? 'recurse' : x.i.shut ? 'shut' : s == null ? 'source' : x.t.d == null ? 'dest' : !lookup(C.rt[x.d.id], x.t.d) ? 'route' : null; etat[x.k] = { up: !x.m, m: x.m, src: s, d: x.t.d }; }
  const prof = x => { const p = lit(x.d).prof[x.t.p]; return p && { ts: p.ts, pfs: p.pfs, v2: p.v2 }; };
  for (const x of L) { if (x.m) continue; const e = etat[x.k], face = L.find(y => y !== x && !y.m && y.src === x.t.d && y.t.d === x.src); e.proto = x.t.p || x.t.m === 'ipsec' ? 'esp' : 'gre';
    const juge = () => {
      if (e.proto === 'gre') { const Q = porteur(C), a = envoie(Q, x.d.id, x.src, x.t.d, 'gre'); if (!a.ok) return { ok: false, m: 'joindre', a: x.d.id, peer: x.t.d, ...quoi(C, a) }; const r = envoie(Q, a.dev, x.t.d, x.src, 'gre', null, { ret: true }); if (!r.ok) return { ok: false, m: 'joindre', retour: 1, a: x.d.id, peer: x.t.d, ...quoi(C, r) }; e.b = a.dev; return { ok: true }; }
      const ca = prof(x); if (!x.t.p || !ca) return { ok: false, m: 'sansprofil', a: x.d.id, qui: x.d.id, peer: x.t.d };
      const s = negocie(C, x.d, x.src, x.t.d, ca, B => { const y = L.find(y => y.d === B && y.src === x.t.d && y.t.d === x.src) || L.find(y => y.d === B && y.src === x.t.d); if (!y) return { m: 'bout' }; if (y.t.d !== x.src) return { m: 'peer', autre: [y.t.d] }; const cb = prof(y); return !y.t.p || !cb ? { m: 'sansprofil', qui: B.id } : cb; }); if (!s.ok) return s;
      const Q = porteur(C), a = envoie(Q, x.d.id, x.src, x.t.d, 'esp'), r = a.ok ? envoie(Q, a.dev, x.t.d, x.src, 'esp', null, { ret: true }) : a; return r.ok ? s : { ok: false, m: 'esp', st: 'QM_IDLE', a: x.d.id, b: s.b, peer: x.t.d, ...quoi(C, r) };
    };
    const s = e.sa = juge(); if (x.t.m === 'ipsec' && !s.ok) { e.up = false; e.m = 'sa'; }
    if (!s.ok) continue; if (!face) { e.sa = { ok: false, m: 'bout', a: x.d.id, b: e.b || s.b, peer: x.t.d }; if (x.t.m === 'ipsec') { e.up = false; e.m = 'sa'; } continue; }
    if (face.t.m !== x.t.m || !!face.t.p !== !!x.t.p) { e.sa = { ok: false, m: 'mode', a: x.d.id, b: face.d.id, peer: x.t.d }; if (x.t.m === 'ipsec') { e.up = false; e.m = 'sa'; } continue; }
    e.face = face.k; }
  for (const x of L) { const e = etat[x.k]; if (e.face && etat[e.face].face === x.k && x.k < e.face) paires.push([x.k, e.face]); }
  return { etat, paires, N };
}
const forme = {
  debut: (N, coupes) => { if (enCalcul) return null; const T = calcule(N, coupes); if (T) { T.avant = courant; courant = T; } return T; },
  fin: T => { courant = T.avant; },
  /* La route vers le bout du tunnel passe par le tunnel lui-même : un vrai routeur le coupe (recursive routing) */
  recurse: (C, T) => { const L = Object.entries(T.etat).filter(([k, e]) => { if (!e.up) return false; const r = lookup(C.rt[k.split(':')[0]], e.d); return r && r.ifn.startsWith('Tunnel'); }).map(x => x[0]); return L.length ? L : null; },
  up: (N, dev, ifn) => { if (enCalcul) return false; if (courant && courant.N === N) return !!(courant.etat[dev + ':' + ifn] || {}).up; return !!(build(N).tun[dev + ':' + ifn] || {}).up; },

  /* ---------- Pendant le transport d'un paquet ---------- */
  /* Un paquet arrive en clair alors que la crypto map l'attendait chiffré : jeté */
  clair: (C, d, nom, k) => { const e = entree(d, nom, { src: k.dst, dst: k.src, proto: k.proto, dport: k.sport }); return e && e.r.port == null ? { ok: false, m: 'clair', a: d.id, peer: e.m.peer[0] } : null; },
  sortie: (C, dev, h, k) => {
    const d = C.N.devs[dev]; if (k.hors || !h.ifn || !estR(d)) return null;
    if (h.ifn.startsWith('Tunnel')) { const e = C.tun[dev + ':' + h.ifn]; if (!e) return null; if (!e.sa || !e.sa.ok || !e.face) return { m: 'bout', a: dev, peer: e.d, ...(e.sa || {}), ok: false, genre: 'tun', tun: h.ifn }; const [b, n] = e.face.split(':'); return porte(C, dev, b, e.src, e.d, e.proto, k, { genre: 'tun', inIf: n, ici: C.N.devs[b].ifs[n].ip, tun: h.ifn }); }
    const i = d.ifs[h.ifn]; if (!i || !i.cmap) return null; const e = entree(d, i.cmap, k); if (!e) return null; const p = e.m.peer[0], src = i.ip;
    let s; if (!k.ret) s = negocie(C, d, src, p, { ts: e.m.ts, pfs: e.m.pfs, v2: e.m.v2, r: e.r }, cotesMap(src, e.r));
    else { /* une réponse suit l'accord ouvert par la demande */ const B = Object.values(C.N.devs).find(x => estR(x) && Object.values(x.ifs).some(y => y.ip === p)), n = B && Object.keys(B.ifs).find(y => B.ifs[y].ip === p), eb = B && B.ifs[n].cmap && entree(B, B.ifs[n].cmap, { src: k.dst, dst: k.src, proto: k.proto, dport: k.sport }); s = eb ? negocie(C, B, p, eb.m.peer[0], { ts: eb.m.ts, pfs: eb.m.pfs, v2: eb.m.v2, r: eb.r }, cotesMap(p, eb.r)) : negocie(C, d, src, p, { ts: e.m.ts, pfs: e.m.pfs, v2: e.m.v2, r: e.r }, cotesMap(src, e.r)); }
    if (!s.ok) return { ...s, genre: 'cmap', peer: p }; const b = C.owners.find(o => o.ip === p && !o.virt); return porte(C, dev, b.dev, src, p, 'esp', k, { genre: 'cmap', inIf: b.ifn, ici: p, sel: e.r, v: s.v, nom: i.cmap, acl: e.m.acl, de0: h.ifn });
  },
  etats: N => { if (!Object.values(N.devs).some(d => d.ifs && Object.values(d.ifs).some(i => i.tun))) return {}; return Object.fromEntries(Object.entries(build(N).tun).map(([k, e]) => [k, e.up])); },
  dites: (N, av) => { for (const [k, u] of Object.entries(forme.etats(N))) if (u !== !!av[k]) { const [id, n] = k.split(':'), d = N.devs[id]; (d.logq = d.logq || []).push(`%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to ${u ? 'up' : 'down'}`); } },
  src: (d, dst) => { const p = d.wg && d.wg.on && pairDe(d, dst); return p && d.wg.a != null ? d.wg.a : d.ip; },
  dns: d => d.wg && d.wg.on && d.wg.dns != null ? d.wg.dns : d.dns,
  relais: d => !!(d.wg && d.wg.on && d.wg.fwd && d.kind === 'pc'),
  wg: (C, dev, inIf, k) => {
    const d = C.N.devs[dev]; if (d.kind !== 'pc' || !d.wg || !d.wg.on || k.hors) return null; const p = pairDe(d, k.dst), ko = (m, x) => ({ ok: false, genre: 'wg', m, a: dev, ...x });
    if (!d.wg.fwd && inIf && (p || inIf === 'wg0')) return ko('fwd'); if (!p) return null; const l = lien(C, d, p); if (!l.ok) return { ...ko(l.m, l), ok: false };
    const B = l.B, q = B.wg.peers.find(x => x.pub === publique(d.wg.k)); if (!q.ips.some(([n, m]) => netOf(k.src, pmask(m)) === n)) return ko('source', { b: B.id, src: k.src });
    return { ok: true, genre: 'wg', proto: 'udp', vers: B.id, inIf: 'wg0', ici: B.wg.a, trace: l.trace, a: dev, de: l.de, a2: l.a, port: l.port, ip: [l.de, l.a] };
  },
  /* Les échanges réussis ou ratés, pour les commandes show */
  retient: (N, k) => { if (!k) return; for (const x of k.vpn || []) { if (x.genre === 'wg') { const a = N.devs[x.de], b = N.devs[x.vers]; for (const [u, v] of [[a, b], [b, a]]) { const m = u.vpnm = u.vpnm || {}, t = m[publique(v.wg.k)] = m[publique(v.wg.k)] || { tx: 0, rx: 0 }; t.t = Date.now(); if (u === a) t.tx++; else t.rx++; } continue; } const o = k.sel; const A = N.devs[x.de], B = N.devs[x.vers]; for (const [u, v, q] of [[A, B, 'enc'], [B, A, 'dec']]) { const m = u.vpnm = u.vpnm || {}, t = m[v.id] = Object.assign({ enc: 0, dec: 0 }, m[v.id]); t[q]++; delete t.ko; if (q === 'enc' && !k.ret) t.ini = 1; } }
    const z = k.vko; { const J = { politique: '%CRYPTO-6-IKMP_MODE_FAILURE: Processing of Main Mode failed with peer at ', cle: '%CRYPTO-4-IKMP_BAD_MESSAGE: IKE message from ' }[z && z.genre === 'cmap' && z.st && z.m], b = J && N.devs[z.b], a = J && N.devs[z.a]; if (b && a) { const i = Object.values(b.ifs).find(i => i.cmap), ip = Object.values(a.ifs).find(i => i.cmap), t = J + n2ip(ip && ip.ip || 0) + (z.m === 'cle' ? ' failed its sanity check or is malformed' : ''); if (i && !(b.logq || []).includes(t)) (b.logq = b.logq || []).push(t); } }
    if (z && z.genre === 'cmap' && z.peer != null) { const u = N.devs[z.a === undefined ? '' : z.a]; if (u && u.kind === 'router') { const m = u.vpnm = u.vpnm || {}; m['!' + n2ip(z.peer)] = { st: z.st || 'MM_NO_STATE', peer: z.peer, m: z.m }; } } }
};
/* Le paquet porteur traverse le réseau : c'est lui que les routeurs du milieu voient */
function porte(C, dev, vers, src, dst, proto, k, x) {
  const Q = porteur(C), a = envoie(Q, dev, src, dst, proto, null, { ret: k.ret, notes: k.notes ? [] : undefined }); C.natLog.push(...Q.natLog.filter(l => !l.stat));
  if (!a.ok) return { ...x, ok: false, m: 'esp', proto, a: dev, b: vers, peer: dst, ...quoi(C, a) };
  return { ...x, ok: true, proto, vers: a.dev, trace: a.p.trace || [], dehors: a.p.notes, ip: [src, dst], a: dev };
}

/* ---------- WireGuard ---------- */
/* Clés inventées, de la même forme que les vraies (32 octets en base64) : aucun calcul de cryptographie ici */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const brouille = t => { let h = 2166136261, o = ''; for (let k = 0; k < 43; k++) { for (const c of t + k) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 13; o += B64[k === 42 ? (h & 15) * 4 : h & 63]; } return o + '='; };
const memoP = {}, publique = k => (memoP[k] = memoP[k] || brouille('publique ' + k)), cle = graine => brouille('privée ' + graine);
const cleOk = k => /^[A-Za-z0-9+/]{42}[AEIMQUYcgkosw048]=$/.test(k || '');
/* Le voisin dont une plage contient dst : la plus précise gagne. Le réseau local du poste passe avant une plage plus large que lui. */
function pairDe(d, dst) { let b = null, L = -1; for (const p of d.wg.peers || []) for (const [n, m] of p.ips) if (netOf(dst, pmask(m)) === n && m > L) { b = p; L = m; } if (b && d.ip != null && netOf(dst, d.mask) === netOf(d.ip, d.mask) && plen(d.mask) >= L) return null; return b; }
/* La poignée de main, commencée par A vers l'adresse qu'il connaît de p */
function poignee(C, A, p) {
  if (!p.ep) return { m: 'sanspoint' }; if (A.ip == null) return { m: 'joindre', par: 'noroute', ou: A.id }; const Q = porteur(C), pa = A.wg.port || 51820, a = envoie(Q, A.id, A.ip, p.ep[0], 'udp', p.ep[1], { sport: pa }); if (!a.ok) return { m: 'joindre', peer: p.ep[0], ...quoi(C, a) };
  const B = C.N.devs[a.dev]; if (B.kind !== 'pc' || !B.wg || !B.wg.on || B.wg.port !== a.p.dport) return { m: 'ecoute', b: B.id, port: a.p.dport, peer: p.ep[0] };
  const q = (B.wg.peers || []).find(x => x.pub === publique(A.wg.k)); if (publique(B.wg.k) !== p.pub) return { m: 'clepub', b: B.id }; if (!q) return { m: 'inconnu', b: B.id };
  const r = envoie(Q, B.id, a.p.dst, a.p.src, 'udp', a.p.sport, { sport: a.p.dport, ret: true, publie: a.p.publie }); if (!r.ok) return { m: 'joindre', retour: 1, b: B.id, ...quoi(C, r) };
  return { ok: true, B, vu: [a.p.src, a.p.sport], aller: a.p.trace || [], retour: r.p.trace || [], de: A.ip, a: p.ep[0], port: p.ep[1] };
}
/* Le lien de d vers son voisin p : c'est celui qui connaît l'adresse de l'autre qui l'ouvre */
function lien(C, d, p) {
  if (p.ep) { const l = poignee(C, d, p); return l.ok ? { ...l, trace: l.aller } : l; } let dernier = { m: 'sanspoint' };
  for (const x of Object.values(C.N.devs)) { if (x === d || x.kind !== 'pc' || !x.wg || !x.wg.on || x.off || publique(x.wg.k) !== p.pub) continue; for (const q of x.wg.peers || []) if (q.ep) { const l = poignee(C, x, q); if (l.ok && l.B === d) return { ...l, B: x, trace: l.retour, de: d.ip, a: l.vu[0], port: l.vu[1] }; if (!l.ok) dernier = { ...l, m: 'sanspoint' }; } } return dernier;
}
const reseau4 = t => { const m = /^(\d+\.\d+\.\d+\.\d+)(?:\/(\d{1,2}))?$/.exec(t.trim()), a = m && ip2n(m[1]), l = m && (m[2] == null ? 32 : +m[2]); return a == null || l > 32 ? null : [netOf(a, pmask(l)), l]; };
const plages = t => { const L = t.split(/[,;\s]+/).filter(Boolean).map(reseau4); return L.length && L.every(Boolean) ? L : null; }, dePlages = L => L.map(([n, l]) => n2ip(n) + '/' + l).join(', ');
const pointF = t => { const m = /^(\d+\.\d+\.\d+\.\d+):(\d{1,5})$/.exec(t.trim()), a = m && ip2n(m[1]); return a == null || !(+m[2] > 0 && +m[2] < 65536) ? null : [a, +m[2]]; };
/* Le même réglage, écrit comme dans le vrai fichier de configuration */
const fichierWg = d => { const w = d.wg, L = ['[Interface]', 'PrivateKey = (cachée)', ...(w.a != null ? [`Address = ${n2ip(w.a)}/${w.l}`] : []), ...(w.port ? ['ListenPort = ' + w.port] : []), ...(w.dns != null ? ['DNS = ' + n2ip(w.dns)] : [])]; for (const p of w.peers || []) L.push('', `[Peer]${p.nom ? '   # ' + p.nom : ''}`, 'PublicKey = ' + p.pub, 'AllowedIPs = ' + dePlages(p.ips), ...(p.ep ? [`Endpoint = ${n2ip(p.ep[0])}:${p.ep[1]}`] : [])); return L.join('\n'); };
/* L'état réel de chaque voisin, maintenant */
const etatWg = (N, d) => { if (!d.wg) return []; const C = build(N); C.natLog = []; C.natFlow = []; return (d.wg.peers || []).map(p => { const l = d.wg.on ? lien(C, d, p) : { m: 'arret' }; return { p, ...l }; }); };
function sWg(N, d) {
  if (!d.wg || !d.wg.on) return ''; const m = d.vpnm || {}, L = ['interface: wg0', '  public key: ' + publique(d.wg.k), '  private key: (hidden)', '  listening port: ' + (d.wg.port || 51820)], o = n => n * 148 < 1024 ? `${n * 148} B` : `${(n * 148 / 1024).toFixed(2)} KiB`;
  for (const e of etatWg(N, d)) { const t = m[e.p.pub], s = t && Math.max(1, Math.round((Date.now() - t.t) / 1000)), ep = e.p.ep || (e.ok ? [e.a, e.port] : null); L.push('', 'peer: ' + e.p.pub); if (ep) L.push(`  endpoint: ${n2ip(ep[0])}:${ep[1]}`); L.push('  allowed ips: ' + dePlages(e.p.ips)); if (t) L.push(`  latest handshake: ${s > 59 ? `${Math.floor(s / 60)} minute${s > 119 ? 's' : ''}, ` : ''}${s % 60} second${s % 60 === 1 ? '' : 's'} ago`, `  transfer: ${o(t.rx)} received, ${o(t.tx)} sent`); }
  return L.join('\n');
}
forme.pc = (N, d, tl) => { if (!/^wg(\s+show(\s+wg0)?)?$/.test(tl)) return null; if (!d.wg) return { out: '\'wg\' n\'est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.\n(Simulateur : WireGuard n\'est pas installé sur ce poste.)' }; d.seen['wg show'] = true; return { out: sWg(N, d) || '(Simulateur : le tunnel est arrêté, « wg » n\'affiche rien.)' }; };
forme.ipc = (d, tout) => !d.wg || !d.wg.on || d.wg.a == null ? [] : ['', 'Carte inconnue wg0 :', '', '   Suffixe DNS propre à la connexion. . . :', ...(tout ? ['   Description. . . . . . . . . . . . . . : WireGuard Tunnel', '   DHCP activé. . . . . . . . . . . . . . : Non'] : []), `   Adresse IPv4. . . . . . . . . . . . . .: ${n2ip(d.wg.a)}${tout ? '(préféré)' : ''}`, '   Masque de sous-réseau. . . . . . . . . : ' + n2ip(pmask(d.wg.l)), '   Passerelle par défaut. . . . . . . . . : ', ...(tout && d.wg.dns != null ? ['   Serveurs DNS. . . . . . . . . . . . . .: ' + n2ip(d.wg.dns)] : [])];
forme.routes = d => !d.wg || !d.wg.on || d.wg.a == null ? [] : (d.wg.peers || []).flatMap(p => p.ips.map(([n, l]) => [n2ip(n), n2ip(pmask(l)), 'On-link', n2ip(d.wg.a), 5]));

/* ---------- Commandes : IKE version 1 ---------- */
const GRP = ['1', '2', '5', '14', '15', '16', '19', '20', '24'], modP = f => (N, d, a) => { const p = regl(d).pol[d.cur]; return p ? f(p, a) || '' : MAL; };
add('conf', 'crypto isakmp policy N', (N, d, [n]) => { if (+n < 1 || +n > 10000) return MAL; const v = regl(d); v.pol[+n] = v.pol[+n] || POL0(); d.cur = +n; setMode(d, 'isakmp'); return ''; }, K);
add('conf', 'no crypto isakmp policy N', (N, d, [n]) => { delete regl(d).pol[+n]; return range(d); }, K);
for (const [m, v] of [['des', 'des'], ['3des', '3des'], ['aes', 'aes'], ['aes 128', 'aes'], ['aes 192', 'aes 192'], ['aes 256', 'aes 256']]) add('isakmp', 'encryption ' + m, modP(p => { p.e = v; }));
for (const h of ['md5', 'sha', 'sha256', 'sha384', 'sha512']) add('isakmp', 'hash ' + h, modP(p => { p.h = h; }));
for (const a of ['pre-share', 'rsa-sig', 'rsa-encr']) add('isakmp', 'authentication ' + a, modP(p => { p.a = a; }));
add('isakmp', 'group N', modP((p, [g]) => { if (!GRP.includes(g)) return MAL; p.g = g; })); add('isakmp', 'lifetime N', modP((p, [l]) => { if (+l < 60 || +l > 86400) return MAL; p.l = +l; }));
for (const [m, k] of [['encryption', 'e'], ['hash', 'h'], ['authentication', 'a'], ['group', 'g'], ['lifetime', 'l']]) add('isakmp', 'no ' + m, modP(p => { p[k] = POL0()[k]; }));
const poseCle = (d, k, a, m) => { const ip = ip2n(a), mk = m ? ip2n(m) : 0xFFFFFFFF; if (plen(mk) < 0) return MAL; const v = regl(d), n = netOf(ip, mk); if (v.key.some(x => x.ip === n && x.m === mk && x.k !== k)) return 'A pre-shared key for address mask ' + n2ip(ip) + ' ' + n2ip(mk) + ' already exists!'; v.key = v.key.filter(x => !(x.ip === n && x.m === mk)).concat({ k, ip: n, m: mk }); return ''; };
const oteCle = (d, k, a) => { const v = regl(d), ip = ip2n(a), b = v.key.length; v.key = v.key.filter(x => !(x.ip === netOf(ip, x.m) && x.k === k)); const r = b === v.key.length ? '% Key not found' : ''; range(d); return r; };
for (const z of ['', '0 ']) { add('conf', `crypto isakmp key ${z}WORD address A.B.C.D`, (N, d, [k, a]) => poseCle(d, k, a), K); add('conf', `crypto isakmp key ${z}WORD address A.B.C.D MASK`, (N, d, [k, a, m]) => poseCle(d, k, a, m), K); add('conf', `no crypto isakmp key ${z}WORD address A.B.C.D`, (N, d, [k, a]) => oteCle(d, k, a), K); add('conf', `no crypto isakmp key ${z}WORD address A.B.C.D MASK`, (N, d, [k, a]) => oteCle(d, k, a), K); }

/* ---------- Commandes : IPsec ---------- */
const CHIF = { 'esp-des': 1, 'esp-3des': 1, 'esp-aes': 1, 'esp-null': 1 }, INTG = { 'esp-md5-hmac': 1, 'esp-sha-hmac': 1, 'esp-sha256-hmac': 1, 'esp-sha384-hmac': 1, 'esp-sha512-hmac': 1 };
function lisTs(l) { const t = l.trim().toLowerCase().split(/\s+/); let c = null, i = null; for (let k = 0; k < t.length; k++) { if (CHIF[t[k]] && !c) { c = t[k]; if (c === 'esp-aes' && /^(128|192|256)$/.test(t[k + 1] || '')) { k++; if (t[k] !== '128') c += ' ' + t[k]; } } else if (INTG[t[k]] && !i) i = t[k]; else return /^(ah-|comp-|esp-gcm|esp-gmac|esp-seal)/.test(t[k]) ? { non: t[k] } : null; } return c || i ? { t: [c, i].filter(Boolean).join(' ') } : null; }
add('conf', 'crypto ipsec transform-set WORD LINE', (N, d, [n, l]) => { const t = lisTs(l); if (!t) return MAL; if (t.non) return `(Simulateur : « ${t.non} » existe sur un vrai Cisco, mais n'est pas simulé ici.)`; const v = regl(d), a = v.ts[n]; v.ts[n] = { t: t.t, m: a ? a.m : 'tunnel' }; d.cur = n; setMode(d, 'trans'); return ''; }, K);
add('conf', 'crypto ipsec transform-set WORD', (N, d, [n]) => { if (!lit(d).ts[n]) return INC; d.cur = n; setMode(d, 'trans'); return ''; }, K); add('conf', 'no crypto ipsec transform-set WORD', (N, d, [n]) => { delete regl(d).ts[n]; return range(d); }, K);
for (const m of ['tunnel', 'transport']) add('trans', 'mode ' + m, (N, d) => { regl(d).ts[d.cur].m = m; return ''; });
const M0 = () => ({ peer: [], ts: [], acl: null, pfs: null, v2: null });
const NOTE = '% NOTE: This new crypto map will remain disabled until a peer\n        and a valid access list have been configured.';
for (const z of [' ipsec-isakmp', '']) add('conf', 'crypto map WORD N' + z, (N, d, [n, s]) => { if (+s < 1 || +s > 65535) return MAL; if (!z && !(lit(d).map[n] || {})[+s]) return INC; const v = regl(d), M = v.map[n] = v.map[n] || {}, neuf = !M[+s]; M[+s] = M[+s] || M0(); d.cur = [n, +s]; setMode(d, 'cmap'); return neuf ? NOTE : ''; }, K);
add('conf', 'no crypto map WORD', (N, d, [n]) => { if (Object.values(d.ifs).some(i => i.cmap === n)) return `% Crypto-map ${n} is in use by interface(s): ${Object.keys(d.ifs).filter(k => d.ifs[k].cmap === n).map(shortIf).join(', ')}. Please remove the crypto map from the above interface(s) first`; delete regl(d).map[n]; return range(d); }, K);
for (const z of [' ipsec-isakmp', '']) add('conf', 'no crypto map WORD N' + z, (N, d, [n, s]) => { const v = regl(d); if (v.map[n]) { delete v.map[n][+s]; if (!Object.keys(v.map[n]).length && !Object.values(d.ifs).some(i => i.cmap === n)) delete v.map[n]; } return range(d); }, K);
const ent = f => (N, d, a) => { const m = (regl(d).map[d.cur[0]] || {})[d.cur[1]]; return m ? f(m, a, d) || '' : MAL; };
add('cmap', 'set peer A.B.C.D', ent((m, [a]) => { const v = ip2n(a); if (!m.peer.includes(v)) m.peer.push(v); })); add('cmap', 'no set peer A.B.C.D', ent((m, [a]) => { m.peer = m.peer.filter(x => x !== ip2n(a)); }));
const noms = (d, l) => { const L = l.trim().split(/\s+/), z = L.find(n => !lit(d).ts[n]); return z ? { e: `ERROR: transform set with tag "${z}" does not exist.` } : { L: L.slice(0, 6) }; };
add('cmap', 'set transform-set LINE', ent((m, [l], d) => { const r = noms(d, l); if (r.e) return r.e; m.ts = r.L; })); add('cmap', 'no set transform-set', ent(m => { m.ts = []; }));
add('cmap', 'match address WORD', ent((m, [n]) => { m.acl = n; })); add('cmap', 'no match address', ent(m => { m.acl = null; })); add('cmap', 'no match address WORD', ent(m => { m.acl = null; }));
for (const [mo, f] of [['cmap', ent], ['ipsprof', g => (N, d, a) => { const p = regl(d).prof[d.cur]; return p ? g(p, a, d) || '' : MAL; }]]) { for (const g of GRP) add(mo, 'set pfs group' + g, f(m => { m.pfs = g; })); add(mo, 'set pfs', f(m => { m.pfs = '1'; })); add(mo, 'no set pfs', f(m => { m.pfs = null; }));
  add(mo, 'set ikev2-profile WORD', f((m, [n], d) => { if (!lit(d).v2.pr[n]) return `% IKEv2 profile ${n} does not exist`; m.v2 = n; })); add(mo, 'no set ikev2-profile', f(m => { m.v2 = null; })); add(mo, 'no set ikev2-profile WORD', f(m => { m.v2 = null; })); }
add('if subif', 'crypto map WORD', (N, d, [n]) => { const i = d.ifs[d.cur]; if (!lit(d).map[n]) return `ERROR: Crypto Map with tag "${n}" does not exist.`; if (d.cur.startsWith('Loopback') || i.tun) return MAL; const neuf = !Object.values(d.ifs).some(x => x.cmap); i.cmap = n; return neuf ? '%CRYPTO-6-ISAKMP_ON_OFF: ISAKMP is ON' : ''; }, K);
for (const z of ['', ' WORD']) add('if subif', 'no crypto map' + z, (N, d) => { delete d.ifs[d.cur].cmap; return Object.values(d.ifs).some(x => x.cmap) ? '' : '%CRYPTO-6-ISAKMP_ON_OFF: ISAKMP is OFF'; }, K);
add('conf', 'crypto ipsec profile WORD', (N, d, [n]) => { const v = regl(d); v.prof[n] = v.prof[n] || { ts: [], pfs: null, v2: null }; d.cur = n; setMode(d, 'ipsprof'); return ''; }, K); add('conf', 'no crypto ipsec profile WORD', (N, d, [n]) => { delete regl(d).prof[n]; return range(d); }, K);
add('ipsprof', 'set transform-set LINE', (N, d, [l]) => { const r = noms(d, l); if (r.e) return r.e; regl(d).prof[d.cur].ts = r.L; return ''; }); add('ipsprof', 'no set transform-set', (N, d) => { regl(d).prof[d.cur].ts = []; return ''; });

/* ---------- Commandes : IKE version 2 ---------- */
const v2 = d => regl(d).v2, CH2 = ['des', '3des', 'aes-cbc-128', 'aes-cbc-192', 'aes-cbc-256'], IN2 = ['md5', 'sha1', 'sha256', 'sha384', 'sha512'];
add('conf', 'crypto ikev2 proposal WORD', (N, d, [n]) => { const v = v2(d), neuf = !v.prop[n]; v.prop[n] = v.prop[n] || { e: [], i: [], g: [] }; d.cur = n; setMode(d, 'v2prop'); return neuf ? 'IKEv2 proposal MUST either have a set of an encryption algorithm other than aes-gcm, an integrity algorithm and a DH group configured or \n encryption algorithm aes-gcm, a prf algorithm and a DH group configured' : ''; }, K);
for (const [m, k, L] of [['encryption', 'e', CH2], ['integrity', 'i', IN2], ['group', 'g', GRP]]) { add('v2prop', m + ' LINE', (N, d, [l]) => { const t = l.trim().toLowerCase().split(/\s+/); if (k === 'e' && t.some(x => /^aes-gcm/.test(x))) return '(Simulateur : aes-gcm existe sur un vrai Cisco, mais n\'est pas simulé ici.)'; if (!t.every(x => L.includes(x))) return MAL; v2(d).prop[d.cur][k] = t; return ''; }); add('v2prop', 'no ' + m, (N, d) => { v2(d).prop[d.cur][k] = []; return ''; }); }
add('conf', 'crypto ikev2 policy WORD', (N, d, [n]) => { const v = v2(d), neuf = !v.pol[n]; v.pol[n] = v.pol[n] || []; d.cur = n; setMode(d, 'v2pol'); return neuf ? 'IKEv2 policy MUST have atleast one complete proposal attached' : ''; }, K);
add('v2pol', 'proposal WORD', (N, d, [n]) => { if (!v2(d).prop[n]) return `% IKEv2 proposal ${n} does not exist`; const L = v2(d).pol[d.cur]; if (!L.includes(n)) L.push(n); return ''; }); add('v2pol', 'no proposal WORD', (N, d, [n]) => { const v = v2(d); v.pol[d.cur] = v.pol[d.cur].filter(x => x !== n); return ''; });
add('conf', 'crypto ikev2 keyring WORD', (N, d, [n]) => { const v = v2(d); v.ring[n] = v.ring[n] || {}; d.cur = n; setMode(d, 'v2ring'); return ''; }, K);
add('v2ring', 'peer WORD', (N, d, [n]) => { const R = v2(d).ring[d.cur]; R[n] = R[n] || { ip: null, m: null, l: null, r: null }; d.cur = [d.cur, n]; setMode(d, 'v2peer'); return ''; }); add('v2ring', 'no peer WORD', (N, d, [n]) => { delete v2(d).ring[d.cur][n]; return ''; });
const pr2 = f => (N, d, a) => f(v2(d).ring[d.cur[0]][d.cur[1]], a) || '';
add('v2peer', 'peer WORD', (N, d, [n]) => { const g = d.cur[0], R = v2(d).ring[g]; R[n] = R[n] || { ip: null, m: null, l: null, r: null }; d.cur = [g, n]; return ''; });
add('v2peer', 'address A.B.C.D', pr2((p, [a]) => { p.ip = ip2n(a); p.m = 0xFFFFFFFF; })); add('v2peer', 'address A.B.C.D MASK', pr2((p, [a, m]) => { if (plen(ip2n(m)) < 0) return MAL; p.m = ip2n(m); p.ip = netOf(ip2n(a), p.m); })); add('v2peer', 'no address', pr2(p => { p.ip = p.m = null; }));
for (const z of ['', '0 ']) { add('v2peer', `pre-shared-key ${z}WORD`, pr2((p, [k]) => { p.l = p.r = k; })); add('v2peer', `pre-shared-key local ${z}WORD`, pr2((p, [k]) => { p.l = k; })); add('v2peer', `pre-shared-key remote ${z}WORD`, pr2((p, [k]) => { p.r = k; })); } add('v2peer', 'no pre-shared-key', pr2(p => { p.l = p.r = null; }));
const MUST = 'IKEv2 profile MUST have:\n   1. A local and a remote authentication method.\n   2. A match identity or a match certificate or match any statement.';
add('conf', 'crypto ikev2 profile WORD', (N, d, [n]) => { const v = v2(d), neuf = !v.pr[n]; v.pr[n] = v.pr[n] || { id: [], al: null, ar: null, ring: null }; d.cur = n; setMode(d, 'v2prof'); return neuf ? MUST : ''; }, K);
const pf2 = f => (N, d, a) => f(v2(d).pr[d.cur], a, d) || '', idt = (p, a, m) => { const mk = m ? ip2n(m) : 0xFFFFFFFF; if (plen(mk) < 0) return MAL; const ip = netOf(ip2n(a), mk); p.id = p.id.filter(x => !(x.ip === ip && x.m === mk)).concat({ ip, m: mk }); };
add('v2prof', 'match identity remote address A.B.C.D', pf2((p, [a]) => idt(p, a))); add('v2prof', 'match identity remote address A.B.C.D MASK', pf2((p, [a, m]) => idt(p, a, m))); for (const z of ['', ' MASK']) add('v2prof', 'no match identity remote address A.B.C.D' + z, pf2((p, [a]) => { p.id = p.id.filter(x => x.ip !== netOf(ip2n(a), x.m)); }));
for (const [m, k] of [['local', 'al'], ['remote', 'ar']]) { add('v2prof', `authentication ${m} pre-share`, pf2(p => { p[k] = 'pre-share'; })); add('v2prof', `no authentication ${m} pre-share`, pf2(p => { p[k] = null; })); }
add('v2prof', 'keyring local WORD', pf2((p, [n], d) => { if (!v2(d).ring[n]) return `% IKEv2 keyring ${n} does not exist`; p.ring = n; })); add('v2prof', 'no keyring', pf2(p => { p.ring = null; }));
for (const [m, k] of [['proposal', 'prop'], ['policy', 'pol'], ['keyring', 'ring'], ['profile', 'pr']]) add('conf', `no crypto ikev2 ${m} WORD`, (N, d, [n]) => { delete v2(d)[k][n]; return range(d); }, K);

/* ---------- Commandes : interface Tunnel ---------- */
const tun = f => (N, d, a) => { const i = d.ifs[d.cur]; return i && i.tun ? f(i.tun, a, d) || '' : MAL; };
add('if', 'tunnel source IF', tun((t, [x], d) => { const n = nomIf(x); if (!n || !d.ifs[n] || n.startsWith('Tunnel')) return MAL; t.si = n; delete t.sa; }), K); add('if', 'tunnel source A.B.C.D', tun((t, [a]) => { t.sa = ip2n(a); delete t.si; }), K); add('if', 'no tunnel source', tun(t => { delete t.sa; delete t.si; }), K);
add('if', 'tunnel destination A.B.C.D', tun((t, [a]) => { t.d = ip2n(a); }), K); add('if', 'no tunnel destination', tun(t => { delete t.d; }), K);
add('if', 'tunnel mode gre ip', tun(t => { t.m = 'gre'; }), K); add('if', 'tunnel mode ipsec ipv4', tun(t => { t.m = 'ipsec'; }), K); add('if', 'no tunnel mode', tun(t => { t.m = 'gre'; }), K);
add('if', 'tunnel protection ipsec profile WORD', tun((t, [n], d) => { if (!lit(d).prof[n]) return `ERROR: IPsec profile ${n} does not exist`; t.p = n; }), K); for (const z of ['', ' ipsec profile WORD']) add('if', 'no tunnel protection' + z, tun(t => { delete t.p; }), K);

/* ---------- show ---------- */
const NCH = { des: 'DES - Data Encryption Standard (56 bit keys)', '3des': 'Three key triple DES', aes: 'AES - Advanced Encryption Standard (128 bit keys)', 'aes 192': 'AES - Advanced Encryption Standard (192 bit keys)', 'aes 256': 'AES - Advanced Encryption Standard (256 bit keys)' }, NH = { md5: 'Message Digest 5', sha: 'Secure Hash Standard', sha256: 'Secure Hash Standard 2 (256 bit)', sha384: 'Secure Hash Standard 2 (384 bit)', sha512: 'Secure Hash Standard 2 (512 bit)' }, NG = { 1: 768, 2: 1024, 5: 1536, 14: 2048, 15: 3072, 16: 4096, 19: '256 bit, ecp', 20: '384 bit, ecp', 24: '2048 bit, 256 bit subgroup' }, NA = { 'pre-share': 'Pre-Shared Key', 'rsa-sig': 'Rivest-Shamir-Adleman Signature', 'rsa-encr': 'Rivest-Shamir-Adleman Encryption' };
const sh = (m, f, seen) => add('priv', m, (N, d, a) => { vu(d, seen || m.replace(/ (WORD|IF|A\.B\.C\.D)$/, '')); return f(N, d, a); }, K);
sh('show crypto isakmp policy', (N, d) => { const P = lit(d).pol; return ['', 'Global IKE policy', ...nums(P).flatMap(n => { const p = P[n]; return [`Protection suite of priority ${n}`, `\tencryption algorithm:\t${NCH[p.e]}.`, `\thash algorithm:\t\t${NH[p.h]}`, `\tauthentication method:\t${NA[p.a]}`, `\tDiffie-Hellman group:\t#${p.g} (${NG[p.g]}${typeof NG[p.g] === 'number' ? ' bit' : ''})`, `\tlifetime:\t\t${p.l} seconds, no volume limit`]; })].join('\n'); });
sh('show crypto isakmp key', (N, d) => ['Keyring      Hostname/Address                            Preshared Key', '', ...lit(d).key.map((x, k) => (k ? '' : 'default').padEnd(13) + (n2ip(x.ip) + (plen(x.m) < 32 ? ` [${n2ip(x.m)}]` : '')).padEnd(44) + x.k)].join('\n'));
/* Les tunnels ouverts maintenant : [{ b, src, peer, base, ts, enc, dec, sel, ifn }]. Un échange passé dont l'accord ne tient plus n'est pas montré. */
function ouverts(N, d) {
  const C = build(N), m = d.vpnm || {}, L = []; C.natLog = []; C.natFlow = [];
  for (const [n, i] of Object.entries(d.ifs)) { if (i.tun) { const e = C.tun[d.id + ':' + n]; if (e && e.proto === 'esp' && e.sa && e.sa.ok) { const b = (e.face || '').split(':')[0], c = m[b] || {}; L.push({ b, src: e.src, peer: e.d, ...e.sa, enc: c.enc || 0, dec: c.dec || 0, ifn: n, tag: n + '-head-0', gre: i.tun.m === 'gre' }); } }
    if (!i.cmap || i.ip == null || ifStatus(N, d.id, n)[1] !== 'up') continue; const M = lit(d).map[i.cmap] || {};
    for (const q of nums(M)) { const x = M[q]; if (!complet(d, x)) continue; const p = x.peer[0], o = C.owners.find(y => y.ip === p && !y.virt), c = o && m[o.dev]; for (const r of d.acls[x.acl].rules) { if (r.act !== 'permit' || !r.dst) continue; let s = { ok: false }; if (c && (c.enc || c.dec)) { s = negocie(C, d, i.ip, p, { ts: x.ts, pfs: x.pfs, v2: x.v2, r }, cotesMap(i.ip, r)); } L.push({ b: o && o.dev, src: i.ip, peer: p, ...s, enc: s.ok ? c.enc : 0, dec: s.ok ? c.dec : 0, ini: c && c.ini, ifn: n, tag: i.cmap, sel: r, q }); } } }
  return L;
}
const uniq = L => L.filter((x, k) => L.findIndex(y => y.peer === x.peer && y.v === x.v) === k);
sh('show crypto isakmp sa', (N, d) => { const L = uniq(ouverts(N, d).filter(x => x.ok && x.v === 1)), rat = Object.values(d.vpnm || {}).filter(x => x.st && !L.some(y => y.peer === x.peer) && Object.values(d.ifs).some(i => i.cmap)); return ['IPv4 Crypto ISAKMP SA', 'dst             src             state          conn-id status', ...L.map((x, k) => { const [a, b] = x.ini === undefined ? [x.src, x.peer] : [x.peer, x.src]; return n2ip(a).padEnd(16) + n2ip(b).padEnd(16) + 'QM_IDLE'.padEnd(15) + String(1001 + k).padEnd(8) + 'ACTIVE'; }), ...rat.map(x => { const i = Object.values(d.ifs).find(i => i.cmap); return n2ip(x.peer).padEnd(16) + n2ip(i.ip || 0).padEnd(16) + x.st.padEnd(15) + '0'.padEnd(8) + 'ACTIVE'; }), '', 'IPv6 Crypto ISAKMP SA', ''].join('\n'); });
const ident = (a, p) => a.any ? '0.0.0.0/0.0.0.0/0/0' : `${n2ip(a.ip)}/${n2ip(~a.w >>> 0)}/${p}/0`, spi = (d, x, s) => { let h = 5381; for (const c of d.id + x.peer + s + x.ts) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h; };
sh('show crypto ipsec sa', (N, d) => { const L = ouverts(N, d); if (!L.length) return ''; let vuI = ''; return L.flatMap((x, k) => { const any = { any: true }, s = x.sel || { src: any, dst: any, proto: 'ip' }, gre = x.gre, pr = gre ? 47 : { ip: 0, icmp: 1, tcp: 6, udp: 17 }[s.proto] || 0, h = { ip: x.src, w: 0 }, g = { ip: x.peer, w: 0 }, mode = 'Tunnel'; const O = [];
  if (vuI !== x.ifn) O.push('', 'interface: ' + x.ifn, `    Crypto map tag: ${x.tag}, local addr ${n2ip(x.src)}`); vuI = x.ifn;
  O.push('', '   protected vrf: (none)', `   local  ident (addr/mask/prot/port): (${ident(gre ? h : s.src, pr)})`, `   remote ident (addr/mask/prot/port): (${ident(gre ? g : s.dst, pr)})`, `   current_peer ${n2ip(x.peer)} port 500`, '     PERMIT, flags={origin_is_acl,}', `    #pkts encaps: ${x.enc}, #pkts encrypt: ${x.enc}, #pkts digest: ${x.enc}`, `    #pkts decaps: ${x.dec}, #pkts decrypt: ${x.dec}, #pkts verify: ${x.dec}`, '    #pkts compressed: 0, #pkts decompressed: 0', '    #send errors 0, #recv errors 0', '', `     local crypto endpt.: ${n2ip(x.src)}, remote crypto endpt.: ${n2ip(x.peer)}`);
  if (!x.ok) O.push('     current outbound spi: 0x0(0)', '', '     inbound esp sas:', '', '     outbound esp sas:'); else { const i = spi(d, x, 'i'), o = spi(d, x, 'o'), sa = v => [`      spi: 0x${v.toString(16).toUpperCase()}(${v})`, `        transform: ${x.ts.replace('esp-aes ', 'esp-').replace(/^(esp-\d+)( |$)/, '$1-aes$2')} ,`, `        in use settings ={${mode}, }`, '        Status: ACTIVE']; O.push(`     current outbound spi: 0x${o.toString(16).toUpperCase()}(${o})`, '', '     inbound esp sas:', ...sa(i), '', '     outbound esp sas:', ...sa(o)); } return O; }).join('\n'); });
sh('show crypto ipsec transform-set', (N, d) => Object.entries(lit(d).ts).map(([n, t]) => `Transform set ${n}: { ${t.t.replace(/^(esp-aes) (\d+)/, 'esp-$2-aes')}  } \n   will negotiate = { ${t.m === 'tunnel' ? 'Tunnel' : 'Transport'},  }, \n`).join('\n'));
sh('show crypto map', (N, d) => { const M = lit(d).map, L = []; for (const n in M) { for (const q of nums(M[n])) { const x = M[n][q]; L.push(`Crypto Map "${n}" ${q} ipsec-isakmp`, ...x.peer.map(p => `\tPeer = ${n2ip(p)}`), ...(x.acl && d.acls[x.acl] ? [`\tExtended IP access list ${x.acl}`, ...X.sAcl(null, { acls: { [x.acl]: d.acls[x.acl] } }).split('\n').slice(1).map(l => `\t    ${/^\d+$/.test(x.acl) ? 'access-list ' + x.acl + ' ' : ''}` + l.replace(/^\s*\d+ /, ''))] : ['\tNo matching address list set.']), ...(x.peer.length ? [`\tCurrent peer: ${n2ip(x.peer[0])}`] : []), '\tSecurity association lifetime: 4608000 kilobytes/3600 seconds', `\tPFS (Y/N): ${x.pfs ? 'Y\n\tDH group:  group' + x.pfs : 'N'}`, ...(x.v2 ? [`\tIKEv2 Profile: ${x.v2}`] : []), '\tTransform sets={', ...x.ts.map(t => `\t\t${t}:  { ${lit(d).ts[t] ? lit(d).ts[t].t.replace(/^(esp-aes) (\d+)/, 'esp-$2-aes') : ''}  } ,`), '\t}'); } const I = Object.keys(d.ifs).filter(k => d.ifs[k].cmap === n); L.push(`\tInterfaces using crypto map ${n}:`, ...I.map(i => `\t\t${i}`), ''); } return L.join('\n') || 'No crypto maps found.'; });
sh('show crypto session', (N, d) => { const L = ouverts(N, d), O = ['Crypto session current status', '']; for (const i of [...new Set(L.map(x => x.ifn + '|' + x.peer))]) { const [ifn, p] = i.split('|'), G = L.filter(x => x.ifn === ifn && String(x.peer) === p), ok = G.filter(x => x.ok); O.push(`Interface: ${ifn}`, `Session status: ${ok.length ? 'UP-ACTIVE' : (d.vpnm || {})['!' + n2ip(+p)] ? 'DOWN-NEGOTIATING' : 'DOWN'}`, `Peer: ${n2ip(+p)} port 500`); if (ok.length) O.push(`  ${ok[0].v === 2 ? 'IKEv2' : 'IKEv1'} SA: local ${n2ip(ok[0].src)}/500 remote ${n2ip(+p)}/500 Active`); for (const x of G) { const s = x.sel || { proto: 'ip', src: { any: 1 }, dst: { any: 1 } }, f = a => a.any ? '0.0.0.0/0.0.0.0' : `${n2ip(a.ip)}/${n2ip(~a.w >>> 0)}`; O.push(`  IPSEC FLOW: permit ${x.gre ? `47 host ${n2ip(x.src)} host ${n2ip(x.peer)}` : `${s.proto} ${f(s.src)} ${f(s.dst)}`}`, `        Active SAs: ${x.ok ? 2 : 0}, origin: crypto map`); } O.push(''); } return O.join('\n'); });
const enc2 = e => e.replace('aes-cbc-', 'AES-CBC, keysize: ');
sh('show crypto ikev2 sa', (N, d) => { const L = uniq(ouverts(N, d).filter(x => x.ok && x.v === 2)); return !L.length ? '' : [' IPv4 Crypto IKEv2  SA', '', ...L.flatMap((x, k) => ['Tunnel-id Local                 Remote                fvrf/ivrf            Status', String(k + 1).padEnd(10) + (n2ip(x.src) + '/500').padEnd(22) + (n2ip(x.peer) + '/500').padEnd(22) + 'none/none'.padEnd(21) + 'READY', `      Encr: ${enc2(x.base.e)}, Hash: ${x.base.h.toUpperCase()}, DH Grp:${x.base.g}, Auth sign: PSK, Auth verify: PSK`, '']), ' IPv6 Crypto IKEv2  SA', ''].join('\n'); });
sh('show crypto ikev2 proposal', (N, d) => Object.entries(lit(d).v2.prop).map(([n, p]) => [` IKEv2 proposal: ${n}`, `     Encryption : ${p.e.join(' ').toUpperCase()}`, `     Integrity  : ${p.i.join(' ').toUpperCase()}`, `     DH Group   : ${p.g.map(g => 'Group ' + g).join(' ')}`].join('\n')).join('\n'));
sh('show crypto ikev2 policy', (N, d) => Object.entries(lit(d).v2.pol).map(([n, L]) => [` IKEv2 policy : ${n}`, '      Match fvrf : global', '      Match address local : any', ...L.map(p => `      Proposal    : ${p}`)].join('\n')).join('\n'));
sh('show crypto ikev2 profile', (N, d) => Object.entries(lit(d).v2.pr).map(([n, p]) => [`IKEv2 profile: ${n}`, ' Match criteria:', '  Fvrf: global', '  Identities:', ...p.id.map(x => `   address ${n2ip(x.ip)} ${n2ip(x.m)}`), ` Local authentication method: ${p.al || 'none'}`, ` Remote authentication method(s): ${p.ar || 'none'}`, ` Keyring: ${p.ring || 'none'}`, ' Lifetime: 86400 seconds'].join('\n')).join('\n\n'));
sh('show crypto ipsec profile', (N, d) => Object.entries(lit(d).prof).map(([n, p]) => [`IPSEC profile ${n}`, ...(p.v2 ? [`\tIKEv2 Profile: ${p.v2}`] : []), '\tSecurity association lifetime: 4608000 kilobytes/3600 seconds', `\tPFS (Y/N): ${p.pfs ? 'Y' : 'N'}`, '\tTransform sets={', ...p.ts.map(t => `\t\t${t}:  { ${(lit(d).ts[t] || {}).t || ''}  } ,`), '\t}'].join('\n')).join('\n\n'));
for (const c of ['clear crypto sa', 'clear crypto isakmp', 'clear crypto session', 'clear crypto ikev2 sa']) add('priv', c, (N, d) => { for (const k in d.vpnm || {}) { const b = N.devs[k]; if (b && b.vpnm) delete b.vpnm[d.id]; } delete d.vpnm; vu(d, c); return ''; }, K);
forme.dit = (N, d, n) => { const t = d.ifs[n].tun, s = t.si ? d.ifs[t.si] && d.ifs[t.si].ip : t.sa; return ['  Keepalive not set', `  Tunnel source ${s != null ? n2ip(s) : 'UNKNOWN'}${t.si ? ` (${t.si})` : ''}${t.d != null ? `, destination ${n2ip(t.d)}` : ''}`, `  Tunnel protocol/transport ${t.m === 'ipsec' ? 'IPSEC/IP' : 'GRE/IP'}`, ...(t.p ? [`  Tunnel protection via IPSec (profile "${t.p}")`] : [])]; };

/* ---------- show running-config ---------- */
forme.cfg = d => {
  if (!d.plus || !d.plus.vpn) return []; const v = lit(d), L = ['!'], V = v.v2;
  for (const [n, p] of Object.entries(V.prop)) { L.push('crypto ikev2 proposal ' + n); if (p.e.length) L.push(' encryption ' + p.e.join(' ')); if (p.i.length) L.push(' integrity ' + p.i.join(' ')); if (p.g.length) L.push(' group ' + p.g.join(' ')); L.push('!'); }
  for (const [n, P] of Object.entries(V.pol)) L.push('crypto ikev2 policy ' + n, ...P.map(p => ' proposal ' + p), '!');
  for (const [n, R] of Object.entries(V.ring)) { L.push('crypto ikev2 keyring ' + n); for (const [q, p] of Object.entries(R)) { L.push(' peer ' + q); if (p.ip != null) L.push(`  address ${n2ip(p.ip)}${p.m === 0xFFFFFFFF ? '' : ' ' + n2ip(p.m)}`); if (p.l && p.l === p.r) L.push('  pre-shared-key ' + p.l); else { if (p.l) L.push('  pre-shared-key local ' + p.l); if (p.r) L.push('  pre-shared-key remote ' + p.r); } L.push(' !'); } L.push('!'); }
  for (const [n, p] of Object.entries(V.pr)) L.push('crypto ikev2 profile ' + n, ...p.id.map(x => ` match identity remote address ${n2ip(x.ip)} ${n2ip(x.m)}`), ...(p.ar ? [' authentication remote ' + p.ar] : []), ...(p.al ? [' authentication local ' + p.al] : []), ...(p.ring ? [' keyring local ' + p.ring] : []), '!');
  for (const n of nums(v.pol)) { const p = v.pol[n], z = POL0(); L.push('crypto isakmp policy ' + n); if (p.e !== z.e) L.push(' encr ' + p.e); if (p.h !== z.h) L.push(' hash ' + p.h); if (p.a !== z.a) L.push(' authentication ' + p.a); if (p.g !== z.g) L.push(' group ' + p.g); if (p.l !== z.l) L.push(' lifetime ' + p.l); L.push('!'); }
  for (const x of v.key) L.push(`crypto isakmp key ${x.k} address ${n2ip(x.ip)}${x.m === 0xFFFFFFFF ? '' : ' ' + n2ip(x.m)}`); if (v.key.length) L.push('!');
  for (const [n, t] of Object.entries(v.ts)) L.push(`crypto ipsec transform-set ${n} ${t.t}`, ' mode ' + t.m, '!');
  for (const [n, p] of Object.entries(v.prof)) L.push('crypto ipsec profile ' + n, ...(p.ts.length ? [' set transform-set ' + p.ts.join(' ')] : []), ...(p.pfs ? [' set pfs group' + p.pfs] : []), ...(p.v2 ? [' set ikev2-profile ' + p.v2] : []), '!');
  for (const [n, M] of Object.entries(v.map)) for (const q of nums(M)) { const m = M[q]; L.push(`crypto map ${n} ${q} ipsec-isakmp`, ...m.peer.map(p => ' set peer ' + n2ip(p)), ...(m.ts.length ? [' set transform-set ' + m.ts.join(' ')] : []), ...(m.pfs ? [' set pfs group' + m.pfs] : []), ...(m.v2 ? [' set ikev2-profile ' + m.v2] : []), ...(m.acl ? [' match address ' + m.acl] : []), '!'); }
  return L;
};
forme.cfgIf = i => [...(i.tun ? [...(i.tun.si ? [' tunnel source ' + i.tun.si] : i.tun.sa != null ? [' tunnel source ' + n2ip(i.tun.sa)] : []), ...(i.tun.m === 'ipsec' ? [' tunnel mode ipsec ipv4'] : []), ...(i.tun.d != null ? [' tunnel destination ' + n2ip(i.tun.d)] : []), ...(i.tun.p ? [' tunnel protection ipsec profile ' + i.tun.p] : [])] : []), ...(i.cmap ? [' crypto map ' + i.cmap] : [])];

/* ---------- Pourquoi le tunnel ne marche pas, en une phrase ---------- */
const REG = { e: 'chiffrement', h: 'hachage', i: 'intégrité', a: 'authentification', g: 'groupe Diffie-Hellman', t: 'transform-set' };
function dit(N, k) {
  if (!k || k.ok) return ''; const p = k.peer != null ? n2ip(k.peer) : 'l\'autre bout', { a, b } = k, D = (k.diff || []).map(([q, x, y]) => `${REG[q]} : ${x} sur ${a}, ${y} sur ${b}`).join(' ; '), arret = () => { const r = InspecteurIOS.pourquoi(N, { why: k.par, at: k.ou, stop: k.stop }, k.retour ? b : a, k.peer); return r ? ' ' + r : ''; };
  switch (k.m) {
    case 'joindre': return k.genre === 'wg' || (k.b === undefined && N.devs[a] && N.devs[a].kind === 'pc') ? `${a} n'arrive pas à joindre ${p} pour ouvrir le tunnel.${arret()}` : k.retour ? `La réponse de ${p} ne revient pas jusqu'à ${a} : le tunnel ne s'ouvre pas.${arret()}` : `${a} n'arrive pas à joindre ${p} pour négocier le tunnel.${arret()}`;
    case 'esp': return `Le tunnel est négocié, mais les paquets chiffrés (${(k.proto || 'esp').toUpperCase()}) n'arrivent pas jusqu'à ${p}.${arret()}`;
    case 'nat': return 'Un NAT se trouve entre les deux routeurs. Un vrai Cisco sait passer (UDP 4500), le simulateur non.';
    case 'personne': return `${p} appartient à ${b}, qui ne fait pas d'IPsec. Vérifie l'adresse du voisin.`;
    case 'rien': return `${a} veut un tunnel, mais ${b} n'a aucun réglage de VPN.`;
    case 'bout': return `${a} envoie dans le tunnel, mais aucune interface Tunnel de ${b || 'l\'autre côté'} ne lui correspond.`;
    case 'pasposee': return `${b} a une crypto map, mais elle n'est posée sur aucune interface.`;
    case 'interface': return `Sur ${b}, la crypto map est posée sur ${shortIf(k.la)}, pas sur ${k.ou ? shortIf(k.ou) : 'l\'interface'} qui porte ${p}.`;
    case 'peer': return `${b} attend un autre voisin que ${a}${k.autre && k.autre.filter(x => x != null).length ? ` : il a ${k.autre.map(n2ip).join(', ')}` : ''}.`;
    case 'incomplet': return `La crypto map de ${b} est incomplète : il manque « ${k.manque} ».`;
    case 'sanspol': return `${k.qui} n'a aucune politique ISAKMP : la phase 1 ne peut pas commencer.`;
    case 'politique': return `Phase 1 refusée : ${a} et ${b} n'ont aucune politique identique. ${D}.`;
    case 'certificat': return 'Les deux routeurs veulent s\'authentifier par certificat : ce n\'est pas simulé. Utilise une clé partagée (pre-share).';
    case 'sanscle': return `${k.qui} n'a pas de clé partagée pour ${n2ip(k.pour)}.`;
    case 'cle': return `La clé partagée n'est pas la même sur ${a} et sur ${b} : aucun des deux ne prouve son identité.`;
    case 'version': return `${a} et ${b} n'utilisent pas la même version d'IKE.`;
    case 'v2profil': case 'sansprofil': return `Sur ${k.qui || a}, le tunnel n'est lié à aucun profil IPsec complet.`;
    case 'v2incomplet': return `Le profil IKEv2 de ${k.qui} est incomplet : il faut une identité à accepter et une authentification dans les deux sens.`;
    case 'v2identite': return `Le profil IKEv2 de ${k.qui} n'accepte pas ${n2ip(k.pour)} (match identity).`;
    case 'v2ring': return `Le profil IKEv2 de ${k.qui} n'a pas de trousseau de clés (keyring).`;
    case 'v2cle': return `Le trousseau de ${k.qui} n'a pas de clé pour ${n2ip(k.pour)}.`;
    case 'transform': return `Phase 2 refusée : ${a} et ${b} ne protègent pas les données de la même façon. ${D}.`;
    case 'sanstransform': return `Phase 2 impossible : ${k.qui} n'a pas de transform-set.`;
    case 'pfs': return `Phase 2 refusée : ${b} exige une nouvelle clé (PFS) que ${a} ne propose pas.`;
    case 'miroir': return `Phase 2 refusée : l'ACL ${k.acl} de ${b} n'est pas le miroir de celle de ${a}. Les deux doivent décrire le même trafic, source et destination échangées.`;
    case 'clair': return `${a} attendait ce paquet dans le tunnel, il arrive en clair : il le jette. L'autre côté ne le chiffre pas.`;
    case 'mode': return `Les deux interfaces Tunnel ne sont pas du même type (GRE ou IPsec, avec ou sans protection).`;
    case 'ecoute': return `La demande arrive sur ${b}, mais aucun WireGuard n'y écoute sur le port ${k.port}. Il ne répond rien.`;
    case 'clepub': return `La clé publique notée sur ${a} n'est pas celle de ${b} : ${b} ignore la demande, sans message.`;
    case 'inconnu': return `${b} ne connaît pas la clé publique de ${a} : il ignore la demande, sans message.`;
    case 'sanspoint': return `${a} ne sait pas où trouver ce poste : il attend que le poste se connecte.`;
    case 'source': return `${b} jette le paquet : l'adresse ${n2ip(k.src)} n'est pas dans les adresses autorisées pour ce poste.`;
    case 'fwd': return `${a} reçoit le paquet par le tunnel, mais il n'a pas le droit de le transmettre plus loin (routage désactivé).`;
    case 'arret': return 'Le tunnel est arrêté.';
    case 'recurse': return 'Le chemin vers l\'autre bout du tunnel passe par le tunnel lui-même : il se coupe.';
  }
  return 'Le tunnel ne s\'ouvre pas.';
}
Object.assign(VPN, forme);
Object.assign(HELP, { crypto: 'Encryption module', isakmp: 'Configure ISAKMP policy', ikev2: 'Configure IKEv2 Options', ipsec: 'Configure IPSEC policy', map: 'Enter a crypto map', policy: 'Set policy', 'transform-set': 'Define transform and settings', profile: 'Configure an ipsec policy profile', proposal: 'Define IKEv2 proposals', keyring: 'Key ring commands', peer: 'Allowed Encryption/Decryption peer.', hash: 'Set hash algorithm for protection suite', authentication: 'Set authentication method for protection suite', group: 'Set the Diffie-Hellman group', lifetime: 'Set lifetime for ISAKMP security association', integrity: 'Set integrity algorithm(s) for proposal', 'pre-shared-key': 'specify the pre-shared key', tunnel: 'protocol-over-protocol tunneling', source: 'source of tunnel packets', destination: 'destination of tunnel', protection: 'Enable tunnel protection', set: 'Set values for encryption/decryption', match: 'Match values.', pfs: 'Specify pfs settings', sa: 'Show Security Associations', session: 'Show crypto sessions' });
/* Réglages d'un exercice : { on, a: '10.8.0.1/24', port, dns, fwd, peers: [{ de: 'PC9' (ou pub), nom, ips, ep }] }. Les clés viennent du nom de l'appareil. */
const regle1 = (N, id, o) => { const d = N.devs[id], w = d.wg = d.wg || { on: 0, k: cle(id), a: null, l: 24, peers: [] }; if (o.a) { const [a, l] = o.a.split('/'); w.a = ip2n(a); w.l = +l; } for (const k of ['on', 'port', 'fwd']) if (k in o) w[k] = o[k]; if (o.dns) w.dns = ip2n(o.dns); if (o.oubli) w.peers = w.peers.filter(p => !o.oubli.includes(p.nom)); for (const p of o.peers || []) { const x = { nom: p.nom || p.de, pub: p.pub || publique((N.devs[p.de].wg || { k: cle(p.de) }).k), ips: plages(p.ips) }; if (p.ep) x.ep = pointF(p.ep); w.peers = w.peers.filter(y => y.pub !== x.pub && y.nom !== x.nom).concat(x); } };
S.VPN = { regle: regle1, accord, complet, clePour, lit, etatWg, publique, cle, cleOk, plages, dePlages, pointF, fichierWg, dit, pairDe, ouverts, entree, couvre, tunnel: (N, dev, ifn) => build(N).tun[dev + ':' + ifn], copie };
})();
