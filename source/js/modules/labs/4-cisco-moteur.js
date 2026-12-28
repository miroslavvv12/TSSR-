/*CISCO_DEBUT*/
/* =====================================================================
   Simulateur Cisco IOS pédagogique (routeur ISR + switch 2960, simplifié)
   - Moteur pur (sans DOM) : CiscoSim.* — testable avec Node.
   - Interface : se branche sur la section #cisco si elle existe.
   ===================================================================== */
const CiscoSim = (() => {
'use strict';

/* ---------- IP ---------- */
const ip2n = s => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s)); if (!m) return null; const o = m.slice(1).map(Number); if (o.some(x => x > 255)) return null; return (o[0] * 16777216 + (o[1] << 16) + (o[2] << 8) + o[3]) >>> 0; };
const n2ip = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const pmask = p => p ? (0xFFFFFFFF << (32 - p)) >>> 0 : 0;
const plen = m => { for (let p = 0; p <= 32; p++) if (pmask(p) === m) return p; return -1; };
const netOf = (ip, m) => (ip & m) >>> 0;
const cfulLen = n => { const a = n >>> 24; return a < 128 ? 8 : a < 192 ? 16 : 24; };
const hex8 = n => '0x' + n.toString(16).toUpperCase().padStart(8, '0');

/* ---------- Interfaces ---------- */
const IFT = [['gigabitethernet', 'GigabitEthernet', 'Gi'], ['fastethernet', 'FastEthernet', 'Fa'], ['serial', 'Serial', 'Se'], ['vlan', 'Vlan', 'Vl'], ['loopback', 'Loopback', 'Lo'], ['tunnel', 'Tunnel', 'Tu']];
function parseIf(s) {
  const m = /^([a-z]+)\s*(\d+(?:\/\d+)*)(?:\.(\d+))?$/i.exec(String(s).trim()); if (!m) return null;
  const t = m[1].toLowerCase(); const f = IFT.filter(x => x[0].startsWith(t)); if (f.length !== 1) return null;
  return { base: f[0][1] + m[2], sub: m[3] != null ? +m[3] : null, type: f[0][1] };
}
const shortIf = n => { for (const [, l, s] of IFT) if (n.startsWith(l)) return s + n.slice(l.length); return n; };
function blankIf(router) { return { ip: null, mask: null, shut: router, desc: '', mode: 'access', vlan: 1, native: 1, allowed: null, encap: null, voice: null, helper: null, clock: null, nonego: false, tenc: false, portfast: false, acin: null, acout: null, nat: null, cost: null, mset: false, ps: null, bpdug: false, hsrp: null, glbp: null }; }
const ifSort = (a, b) => { const k = s => s.replace(/\d+/g, d => d.padStart(4, '0')); return k(a) < k(b) ? -1 : 1; };

/* ---------- Appareils ---------- */
const CFG = ['hostname', 'secret', 'enpw', 'dl', 'pwenc', 'banner', 'con', 'vty', 'ifs', 'routes', 'rip', 'vlans', 'gw', 'ospf', 'acls', 'nat', 'users', 'dom', 'rsa', 'ssh', 'dhcp', 'stp', 'eigrp', 'minlen', 'blockfor'];
function newDev(kind, id, model) {
  const d = { id, kind, model, mode: 'user', cur: null, pend: null, seen: {}, startup: null };
  Object.assign(d, defaults(kind, model));
  if (model === 'FW') { d.fw = { rules: [{ on: 'LAN', act: 'pass', proto: 'any', src: 'LAN', dst: 'any', port: '' }], fwd: [], nat: true }; d.hostname = id; fwSync(d); }
  if (model === 'NET') { d.role = 'net'; d.hostname = 'Internet'; d.recs = [['www.exemple.com', '198.51.100.10'], ['dns.google', '8.8.8.8']]; }
  return d;
}
function defaults(kind, model) {
  const d = { hostname: kind === 'router' ? 'Router' : 'Switch', secret: null, enpw: null, dl: true, pwenc: false, banner: null, con: { pw: null, login: false }, vty: { pw: null, login: false, transport: 'all', acl: null }, ifs: {}, routes: [], rip: null, vlans: null, gw: null, ospf: null, acls: {}, nat: { statics: [], dyn: [], pools: {} }, users: {}, dom: null, rsa: null, ssh: { v: null }, dhcp: { excl: [], pools: {} }, stp: { mode: 'pvst', prio: {} }, eigrp: null };
  if (kind === 'ap') { d.hostname = 'Borne'; d.ifs.GigabitEthernet0 = blankIf(false); d.ssids = []; return d; }
  if (model === 'FW') { for (const n of Object.keys(ZONE)) d.ifs[n] = blankIf(false); return d; }
  if (model === 'NET') { [['0/0', '203.0.113.1', 30], ['0/1', '203.0.113.5', 30], ['0/2', '203.0.113.9', 30]].forEach(([n, a, p]) => { d.ifs['GigabitEthernet' + n] = Object.assign(blankIf(false), { ip: ip2n(a), mask: pmask(p) }); }); d.ifs.Loopback0 = Object.assign(blankIf(false), { ip: ip2n('8.8.8.8'), mask: pmask(32) }); d.ifs.Loopback1 = Object.assign(blankIf(false), { ip: ip2n('198.51.100.10'), mask: pmask(32) }); return d; }
  if (kind === 'router') { for (const n of ['GigabitEthernet0/0', 'GigabitEthernet0/1', ...(model === '2911' ? ['GigabitEthernet0/2'] : []), 'Serial0/0/0', 'Serial0/0/1']) d.ifs[n] = blankIf(true); }
  else {
    for (let i = 1; i <= 24; i++) d.ifs['FastEthernet0/' + i] = blankIf(false);
    for (const n of ['GigabitEthernet0/1', 'GigabitEthernet0/2']) d.ifs[n] = blankIf(false);
    d.ifs.Vlan1 = blankIf(true);
    d.vlans = { 1: 'default', 1002: 'fddi-default', 1003: 'token-ring-default', 1004: 'fddinet-default', 1005: 'trnet-default' };
  }
  return d;
}
// Routage : un routeur (ou un pare-feu, ou Internet), et un switch de couche 3 dont « ip routing » est activé
const isRt = d => d.kind === 'router' || (d.kind === 'switch' && !!d.iprt), isL3 = d => d.kind === 'switch' && d.model === '3560';
const kOk = (c, d) => !c.kind || c.kind === d.kind || (c.kind === 'r6' && d.kind === 'router' && !d.fw && d.role !== 'net') || (isL3(d) && (c.kind === 'l3' || (c.kind === 'router' && !c.p.includes('nat'))));
// d.plus : réglages ajoutés après coup (CDP, LLDP, lignes gardées sans effet…). Enregistrés à la fin et seulement s'il y en a : les anciennes sauvegardes restent valables.
const aPlus = d => d.plus && Object.keys(d.plus).length > 0;
const snap = d => JSON.stringify(CFG.map(k => d[k]).concat(aPlus(d) ? [d.iprt ? 1 : 0, d.plus] : d.iprt ? [1] : []));
function loadSnap(d, s) { const dd = s ? JSON.parse(s) : null; const def = defaults(d.kind, d.model); CFG.forEach((k, i) => { d[k] = dd && dd[i] !== undefined ? dd[i] : def[k]; }); if (isL3(d)) d.iprt = !!(dd && dd[CFG.length]); if (dd && dd[CFG.length + 1]) d.plus = dd[CFG.length + 1]; else delete d.plus; delete d.sec; delete d.adm; delete d.nd6; delete d.vpnm; fixDev(d); d.natx = []; }
// Complète un appareil enregistré avec une version plus ancienne du simulateur.
function fixDev(d) { if (d.kind === 'pc') { if (!d.mac) d.mac = macOf(d.id + ':nic'); return; } const def = defaults(d.kind, d.model); for (const k of CFG) if (d[k] === undefined) d[k] = def[k]; if (d.vty.transport === undefined) d.vty.transport = 'all'; if (!d.leases) d.leases = []; const b = blankIf(false); for (const i of Object.values(d.ifs)) for (const k in b) if (i[k] === undefined) i[k] = b[k]; if (!d.natx) d.natx = []; }
function fixup(N) { for (const d of Object.values(N.devs)) fixDev(d); return N; }
const saved = d => d.startup != null && d.startup === snap(d);
/* Une sous-interface (Gi0/0.10) a la même adresse MAC que son interface. */
function macOf(k) { k = k.replace(/(Ethernet[\d/]+)\.\d+$/, '$1'); let h = 0x811c9dc5; for (const c of k) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } const x = h.toString(16).padStart(8, '0'); return '0050.79' + x.slice(0, 2) + '.' + x.slice(2, 6); }
function newPC(id, ip, mask, gw, web) { return { id, kind: 'pc', ip: ip ? ip2n(ip) : null, mask: mask ? ip2n(mask) : null, gw: gw ? ip2n(gw) : null, web: !!web, seen: {}, mac: macOf(id + ':nic'), dhcp: !ip, dns: null, dhcpSrv: null }; }
const isSwPort = (d, n) => d.kind === 'switch' && !/^Vlan|^Loop/.test(n) && !(d.ifs[n] && d.ifs[n].routed);
const allowedHas = (al, v) => al == null || al.includes(v);
function parseVlist(s) { const out = []; for (const p of String(s).split(',')) { const m = /^(\d+)(?:-(\d+))?$/.exec(p.trim()); if (!m) return null; const a = +m[1], b = m[2] ? +m[2] : a; if (a < 1 || b > 4094 || b < a) return null; for (let v = a; v <= b; v++) out.push(v); } return out; }
function fmtVlist(l) { if (l == null) return 'all'; const s = [...new Set(l)].sort((a, b) => a - b); const r = []; for (let i = 0; i < s.length; i++) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; r.push(j > i ? s[i] + '-' + s[j] : '' + s[i]); i = j; } return r.join(','); }

/* L'entreprise simulée (js/modules/pme/1-pont.js) : N.pont dit que ce réseau est le sien. Un appareil qui porte « hote » (srv, cli ou lin) est une vraie machine simulée,
   Windows ou Linux : son adresse, son pare-feu et ses services se lisent chez elle. Dans tous les autres labs, PONT ne sert pas. */
let PONT = null; const pont = N => N.pont ? PONT : null;

/* ---------- Réseau : couche 2, état des interfaces, adresses ---------- */
/* Wi-Fi : un poste s'associe à la borne allumée la plus proche qui diffuse son réseau (SSID), si la clé est bonne. La liaison compte ensuite comme un câble. */
const RAYON = 420;
const cable = (N, id, tous) => N.links.some(l => (tous || !l[4]) && (l[0] === id || l[2] === id));
function assoc(N, d) {
  if (d.kind !== 'pc' || (d.role !== 'lap' && d.role !== 'tel')) return null; if (d.off || cable(N, d.id)) return null; const w = d.wifi; if (!w || !w.ssid) return { why: 'aucun' };
  const p = (N.pos || {})[d.id]; let best = null, vu = null;
  for (const a of Object.values(N.devs)) { if (a.kind !== 'ap' || a.off) continue; const i = a.ssids.findIndex(s => s.nom === w.ssid); if (i < 0) continue; const s = a.ssids[i], q = (N.pos || {})[a.id], r = p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 0;
    if (r > RAYON) { vu = vu || 'loin'; continue; } if (s.cle && s.cle !== w.cle) { vu = 'cle'; continue; } if (!best || r < best.r) best = { ap: a.id, i, r }; }
  return best || { why: vu || 'ssid' };
}
function LK(N) {
  let l = N.links; if (l.some(x => x[4])) l = l.filter(x => !x[4]);
  if (Object.values(N.devs).some(d => d.kind === 'ap')) for (const d of Object.values(N.devs)) { const a = assoc(N, d); if (a && a.ap) { if (l === N.links) l = l.slice(); l.push([d.id, 'nic', a.ap, 'wl' + a.i]); } }
  return l;
}
/* Pare-feu : trois zones, règles lues dans l'ordre à l'entrée de chaque zone, tout le reste est bloqué. Les réponses à une connexion autorisée passent (filtrage à états). */
const ZONE = { 'GigabitEthernet0/0': 'WAN', 'GigabitEthernet0/1': 'LAN', 'GigabitEthernet0/2': 'DMZ' }, ZIF = { WAN: 'GigabitEthernet0/0', LAN: 'GigabitEthernet0/1', DMZ: 'GigabitEthernet0/2' };
function fwAdr(d, s, a) {
  if (!s || s === 'any') return true; if (ZIF[s]) { const i = d.ifs[ZIF[s]]; return i.ip != null && netOf(a, i.mask) === netOf(i.ip, i.mask); }
  const [x, p] = String(s).split('/'), n = ip2n(x), k = pmask(p == null ? 32 : +p); return n != null && netOf(a, k) === netOf(n, k);
}
const fwPass = (d, inIf, k) => fwRegle(d, inIf, k).ok;
/* i : numéro de la règle qui décide, -1 si aucune (tout est alors bloqué) */
function fwRegle(d, inIf, k) {
  for (const [n, r] of d.fw.rules.entries()) { if (r.on !== ZONE[inIf]) continue; if (r.proto !== 'any' && r.proto !== k.proto) continue; if (r.port && +r.port !== k.dport) continue; if (!fwAdr(d, r.src, k.src) || !fwAdr(d, r.dst, k.dst)) continue; return { ok: r.act === 'pass', i: n }; }
  return { ok: false, i: -1 };
}
function fwSync(d) {
  const W = d.ifs[ZIF.WAN]; W.nat = 'outside'; d.ifs[ZIF.LAN].nat = d.ifs[ZIF.DMZ].nat = 'inside';
  d.nat.dyn = d.fw.nat ? [{ acl: 'sortie', ifn: ZIF.WAN, overload: true }] : [];
  d.nat.statics = W.ip == null ? [] : d.fw.fwd.map(f => ({ proto: f.proto || 'tcp', local: ip2n(f.ip), lport: +(f.lport || f.port), global: W.ip, gport: +f.port }));
}
/* Services qui répondent sur chaque appareil */
function svc(t, port) {
  if (t.kind === 'pc') return (!!t.web && (port === 80 || port === 443)) || (!!t.smb && port === 445) || (t.role === 'imp' && port === 9100);
  if (t.role === 'net') return port === 80 || port === 443; if (t.fw) return port === 443; return port === 22 || port === 23;
}
function linkPeer(N, dev, ifn, tous) { for (const [a, ia, b, ib] of tous ? N.links : LK(N)) { if (a === dev && ia === ifn) return [b, ib]; if (b === dev && ib === ifn) return [a, ia]; } return null; }
function voixDe(N, dev) { const l = N.links.find(x => !x[4] && ((x[0] === dev && x[1] === 'nic') || (x[2] === dev && x[3] === 'nic'))); if (!l) return 0; const [o, f] = l[0] === dev ? [l[2], l[3]] : [l[0], l[1]], i = N.devs[o].kind === 'switch' && N.devs[o].ifs[f]; return i && i.mode === 'access' && i.voice && N.devs[o].vlans[i.voice] ? i.voice : 0; }
/* Port coupé par le switch lui-même (err-disabled) : voir 4b-securite-switch.js */
const enErr = (d, n) => !!(d.sec && d.sec.err && d.sec.err[n]);
function side(N, dev, ifn) {
  const d = N.devs[dev];
  if (d.off) return { up: false };
  // Téléphone IP : sa prise « pc » prolonge le port du switch ; sa voix part dans le VLAN voix annoncé par le switch
  if (d.role === 'voip') { if (ifn === 'pc') return { up: true, untag: dev + ':pt', tag: {} }; const v = voixDe(N, dev); return v ? { up: true, untag: dev + ':pt', tag: { [v]: dev + ':nic' } } : { up: true, untag: dev + ':nic', tag: {} }; }
  if (d.kind === 'pc') return { up: true, untag: dev + ':nic', tag: {} };
  if (d.kind === 'ap') { const cle = s => dev + (s.vlan ? ':v' + s.vlan : ':br'); if (/^wl/.test(ifn)) { const s = d.ssids[+ifn.slice(2)]; return s ? { up: true, untag: cle(s), tag: {} } : { up: false }; } const tag = {}; for (const s of d.ssids) if (s.vlan) tag[s.vlan] = cle(s); return { up: true, untag: dev + ':br', tag }; }
  const i = d.ifs[ifn]; if (!i || i.shut || enErr(d, ifn)) return { up: false };
  if (i.routed) return { up: true, untag: dev + ':' + ifn, tag: {} };
  if (d.kind === 'router') { const tag = {}; for (const [n, s] of Object.entries(d.ifs)) if (s.encap != null && n.startsWith(ifn + '.') && !s.shut) tag[s.encap] = dev + ':' + n; return { up: true, untag: dev + ':' + ifn, tag }; }
  if (i.mode === 'trunk') { const tag = {}; for (const v of Object.keys(d.vlans).map(Number)) { if (v >= 1002 || v === i.native) continue; if (allowedHas(i.allowed, v)) tag[v] = dev + ':v' + v; } return { up: true, untag: d.vlans[i.native] && allowedHas(i.allowed, i.native) ? dev + ':v' + i.native : null, tag }; }
  return { up: true, untag: d.vlans[i.vlan] ? dev + ':v' + i.vlan : null, tag: i.voice && d.vlans[i.voice] ? { [i.voice]: dev + ':v' + i.voice } : {} };
}
function physUp(N, dev, ifn) { const d = N.devs[dev]; const i = d.ifs[ifn]; if (!i || i.shut || enErr(d, ifn)) return false; const p = linkPeer(N, dev, ifn); return !!p && side(N, p[0], p[1]).up; }
function ifStatus(N, dev, ifn) {
  const d = N.devs[dev], i = d.ifs[ifn];
  if (d.off) return ['down', 'down'];
  if (i.shut) return ['administratively down', 'down'];
  if (ifn.startsWith('Loopback')) return ['up', 'up'];
  if (ifn.startsWith('Tunnel')) return ['up', VPN.up(N, dev, ifn) ? 'up' : 'down'];
  if (ifn.includes('.')) { const base = ifn.split('.')[0]; const bs = ifStatus(N, dev, base); return bs[0] === 'up' && bs[1] === 'up' ? ['up', 'up'] : (d.ifs[base].shut ? ['administratively down', 'down'] : ['down', 'down']); }
  if (ifn.startsWith('Vlan')) {
    const v = +ifn.slice(4); if (!d.vlans[v]) return ['up', 'down'];
    const any = Object.keys(d.ifs).filter(n => isSwPort(d, n)).some(n => { const p = d.ifs[n]; if (!physUp(N, dev, n)) return false; return p.mode === 'trunk' ? (allowedHas(p.allowed, v)) : p.vlan === v || p.voice === v; });
    return any ? ['up', 'up'] : ['up', 'down'];
  }
  if (!physUp(N, dev, ifn)) return ['down', 'down'];
  if (ifn.startsWith('Serial')) { const l = serLink(N, dev, ifn); if (l && N.devs[l[0]].kind === 'router') { const ci = N.devs[l[0]].ifs[l[1]]; if (!ci || !ci.clock) return ['up', 'down']; } }
  return ['up', 'up'];
}
// Lien série : le 1er appareil du lien est le côté DCE (celui qui donne l'horloge).
function serLink(N, dev, ifn) { return N.links.find(([a, ia, b, ib]) => (a === dev && ia === ifn) || (b === dev && ib === ifn)) || null; }
function isDce(N, dev, ifn) { const l = serLink(N, dev, ifn); return l ? l[0] === dev && l[1] === ifn : null; }
/* Les deux bouts d'un câble, sans les VLAN bloqués par un VLAN natif différent */
function bouts(N, a, ia, b, ib) { const sa = side(N, a, ia), sb = side(N, b, ib), k = natifs(N, a, ia, b, ib); if (k) for (const s of [sa, sb]) if (s.up) { s.untag = null; for (const v of k) delete s.tag[v]; } return [sa, sb]; }
/* Les tunnels dépendent du réseau qui les porte : 4e-vpn.js calcule d'abord le réseau sans eux, puis leur état */
function build(N, coupes) { const T = VPN.debut(N, coupes); if (!T) return build0(N); let C; try { C = build0(N, T); } finally { VPN.fin(T); } const R = coupes ? null : VPN.recurse(C, T); return R ? build(N, R) : C; }
function build0(N, T) {
  if (pont(N)) PONT.cale(N);
  const P = {}; const f = x => { while (P[x] && P[x] !== x) x = P[x]; return x; }; const u = (a, b) => { a = f(a); b = f(b); if (a !== b) P[a] = b; };
  for (const d of Object.values(N.devs)) if (d.role === 'voip' && !d.off && !voixDe(N, d.id)) u(d.id + ':nic', d.id + ':pt');
  for (const [a, ia, b, ib] of LK(N)) { const [sa, sb] = bouts(N, a, ia, b, ib); if (!sa.up || !sb.up) continue; if (sa.untag && sb.untag) u(sa.untag, sb.untag); for (const v in sa.tag) if (sb.tag[v]) u(sa.tag[v], sb.tag[v]); }
  const owners = [];
  for (const d of Object.values(N.devs)) {
    if (d.off) continue;
    if (d.kind === 'pc') { if (d.ip != null) owners.push({ dev: d.id, ifn: 'nic', ip: d.ip, mask: d.mask, key: d.id + ':nic' }); if (d.wg && d.wg.on && d.wg.a != null) owners.push({ dev: d.id, ifn: 'wg0', ip: d.wg.a, mask: 0xFFFFFFFF, key: d.id + ':wg0' }); continue; }
    for (const [n, i] of Object.entries(d.ifs)) {
      if (i.ip == null) continue; const st = ifStatus(N, d.id, n); if (st[0] !== 'up' || st[1] !== 'up') continue;
      owners.push({ dev: d.id, ifn: n, ip: i.ip, mask: i.mask, key: n.startsWith('Vlan') ? d.id + ':v' + n.slice(4) : d.id + ':' + n });
      for (const x of i.sec || []) owners.push({ dev: d.id, ifn: n, ip: x.ip, mask: x.mask, key: n.startsWith('Vlan') ? d.id + ':v' + n.slice(4) : d.id + ':' + n, sec: true });
    }
  }
  if (T) for (const [a, b] of T.paires) u(a, b);
  // Adresses globales de NAT statique et de pool : le routeur répond pour elles sur son interface outside (comme un proxy ARP)
  for (const d of Object.values(N.devs)) {
    if (d.kind !== 'router' || !d.nat) continue; const outs = owners.filter(o => o.dev === d.id && d.ifs[o.ifn].nat === 'outside');
    const glob = [...d.nat.statics.map(x => glob1(d, x)).filter(x => x != null), ...Object.values(d.nat.pools).flatMap(p => { const r = []; for (let a = p.start; a <= p.end && r.length < 64; a++) r.push(a); return r; })];
    for (const g of glob) { const o = outs.find(x => netOf(g, x.mask) === netOf(x.ip, x.mask)); if (o && !owners.some(x => x.ip === g && x.dev === d.id)) owners.push({ dev: d.id, ifn: o.ifn, ip: g, mask: o.mask, key: o.key, virt: true }); }
  }
  // HSRP / GLBP : le routeur actif répond pour l'adresse IP virtuelle (passerelle des PC)
  const FH = fhrpAll(N, f, owners);
  for (const g of FH) { if (!g.active || g.vip == null) continue; const o = owners.find(x => x.dev === g.active && x.ifn === g.ifnOf[g.active] && !x.virt); if (o) owners.push({ dev: o.dev, ifn: o.ifn, ip: g.vip, mask: o.mask, key: o.key, virt: true, fhrp: true }); }
  const C = { find: f, owners, N, fhrp: FH, tun: T ? T.etat : {}, tp: {} }; for (const [v, L] of Object.entries(tempetes(N))) for (const e of L) C.tp[f(e.a + ':v' + v)] = +v; C.rip = ripAll(C); C.ospf = ospfAll(C); C.eigrp = eigrpAll(C); C.rt = {};
  for (const d of Object.values(N.devs)) if (isRt(d)) C.rt[d.id] = rtable(C, d);
  return C;
}
/* « static … interface g0/1 port » : l'adresse publique est celle de l'interface */
const glob1 = (d, x) => x.gif ? d.ifs[x.gif] ? d.ifs[x.gif].ip : null : x.global;
function rtable(C, d) {
  const R = []; const mine = C.owners.filter(o => o.dev === d.id && !o.fhrp);
  for (const o of mine) { const l = plen(o.mask); R.push({ code: 'C', net: netOf(o.ip, o.mask), len: l, ifn: o.ifn }); if (l < 32) R.push({ code: 'L', net: o.ip, len: 32, ifn: o.ifn }); }
  const conn = R.filter(r => r.code === 'C');
  for (const s of d.routes) {
    const len = plen(s.mask); if (len < 0) continue;
    if (s.nh != null) { const c = conn.find(r => netOf(s.nh, pmask(r.len)) === r.net); if (!c) continue; if (s.ifn && s.ifn !== c.ifn) continue; R.push({ code: 'S', net: s.net, len, nh: s.nh, ifn: c.ifn, ad: s.ad || 1, via: !!s.ifn }); }
    else if (s.ifn) { const st = d.ifs[s.ifn] && ifStatus(C.N, d.id, s.ifn); if (!st || st[1] !== 'up') continue; R.push({ code: 'S', net: s.net, len, ifn: s.ifn, ad: s.ad || 1 }); }
  }
  // Route « flottante » : entre deux routes statiques vers le même réseau, seule la plus petite distance entre dans la table
  for (const s of R.filter(x => x.code === 'S')) if (R.some(x => x.net === s.net && x.len === s.len && x !== s && x.code !== 'L' && (x.ad || 0) < s.ad)) R.splice(R.indexOf(s), 1);
  // Routes dynamiques : on garde, pour chaque réseau, la distance administrative la plus faible (S 1 < D 90 < O 110 < R 120 < D EX 170)
  const dyn = [...(C.eigrp.routes[d.id] || []), ...(C.ospf.routes[d.id] || []), ...(C.rip[d.id] || [])];
  for (const r of dyn) { const ex = R.find(x => x.net === r.net && x.len === r.len); if (ex && (ex.code === 'C' || ex.code === 'L' || (ex.ad || 0) <= r.ad)) continue; if (ex) for (const x of R.filter(y => y.net === r.net && y.len === r.len)) R.splice(R.indexOf(x), 1); R.push(r); }
  return R;
}
function lookup(R, dst) { let best = null; for (const r of R) if (netOf(dst, pmask(r.len)) === r.net && (!best || r.len > best.len || (r.len === best.len && (r.ad || 0) < (best.ad || 0)))) best = r; return best; }
function ripAll(C) {
  const N = C.N, res = {}; const routers = Object.values(N.devs).filter(d => isRt(d) && d.rip);
  const en = {}, tbl = {};
  for (const r of routers) {
    en[r.id] = C.owners.filter(o => o.dev === r.id && r.rip.nets.some(n => { const L = cfulLen(n); return netOf(o.ip, pmask(L)) === netOf(n, pmask(L)); }));
    C.ripEn = en; tbl[r.id] = {}; for (const o of en[r.id]) { const l = plen(o.mask); tbl[r.id][netOf(o.ip, o.mask) + '/' + l] = { net: netOf(o.ip, o.mask), len: l, metric: 0 }; }
  }
  const nb = []; for (const r of routers) for (const n of routers) { if (r === n) continue; for (const a of en[r.id]) for (const b of en[n.id]) if (C.find(a.key) === C.find(b.key) && netOf(a.ip, a.mask) === netOf(b.ip, b.mask)) nb.push({ r, n, via: b.ip, ifn: a.ifn }); }
  const compat = (rcv, snd) => !((rcv.rip.v === 2 && snd.rip.v !== 2) || (rcv.rip.v === 1 && snd.rip.v === 2));
  const connAll = id => C.owners.filter(o => o.dev === id).map(o => netOf(o.ip, o.mask) + '/' + plen(o.mask));
  for (let it = 0; it < 16; it++) for (const { r, n, via, ifn } of nb) {
    if (!compat(r, n)) continue; const cn = connAll(r.id);
    for (const [k, e] of Object.entries(tbl[n.id])) { const m = e.metric + 1; if (m > 15 || cn.includes(k)) continue; const cur = tbl[r.id][k]; if (!cur || cur.metric > m) tbl[r.id][k] = { net: e.net, len: e.len, metric: m, nh: via, ifn, learned: true }; }
  }
  for (const r of routers) res[r.id] = Object.values(tbl[r.id]).filter(e => e.learned).map(e => ({ code: 'R', net: e.net, len: e.len, nh: e.nh, ifn: e.ifn, metric: e.metric, ad: 120 }));
  return res;
}
function ospfCost(d, n) { const i = d.ifs[n]; if (i && i.cost) return i.cost; if (n.startsWith('Loopback')) return 1; return Math.min(65535, Math.max(1, Math.floor((d.ospf && d.ospf.ref || 100) * 1000 / ifBwDly(n, i)[0]))); }
const ospfHello = i => [i.oh || 10, i.od || 4 * (i.oh || 10)];
function ospfRid(C, d) { if (d.ospf.rid != null) return d.ospf.rid; const lo = C.owners.filter(o => o.dev === d.id && !o.virt && o.ifn.startsWith('Loopback')).map(o => o.ip); const all = C.owners.filter(o => o.dev === d.id && !o.virt).map(o => o.ip); const l = lo.length ? lo : all; return l.length ? Math.max(...l) : 0; }
const ospfPassif = (r, n) => r.ospf.pdef ? !(r.ospf.act || []).includes(n) : r.ospf.passive.includes(n);
const P2P = /^(Serial|Tunnel)/;   // deux routeurs seulement au bout du lien : pas de DR
function ospfAll(C) {
  const N = C.N, res = { routes: {}, nb: {} }; const rs = Object.values(N.devs).filter(d => isRt(d) && d.ospf);
  const en = {};
  for (const r of rs) { en[r.id] = []; for (const o of C.owners.filter(x => x.dev === r.id && !x.virt)) { const i = r.ifs[o.ifn] || {}, st = i.oa != null ? { area: i.oa } : r.ospf.nets.find(n => ((o.ip & ~n.w) >>> 0) === ((n.a & ~n.w) >>> 0)); if (st) en[r.id].push({ r, o, area: st.area, passive: ospfPassif(r, o.ifn), h: ospfHello(i).join(), pri: i.opri != null ? i.opri : 1, rid: ospfRid(C, r) }); } }
  // DR et BDR d'un segment : la plus grande priorité, puis le plus grand router-id. Une priorité de 0 écarte le routeur ; pas de DR sur une liaison série.
  const parle = (a, b) => !a.passive && !b.passive && a.area === b.area && a.h === b.h && a.rid !== b.rid && C.find(a.o.key) === C.find(b.o.key) && a.o.mask === b.o.mask && netOf(a.o.ip, a.o.mask) === netOf(b.o.ip, b.o.mask), tous = Object.values(en).flat();
  const dr = e => { if (P2P.test(e.o.ifn)) return {}; const L = tous.filter(x => x === e || parle(e, x)).filter(x => x.pri > 0).sort((a, b) => b.pri - a.pri || b.rid - a.rid); return { dr: L[0], bdr: L[1] }; };
  res.en = en; res.dr = dr;
  const adj = {}; for (const r of rs) { adj[r.id] = []; res.nb[r.id] = []; }
  for (const r of rs) for (const n of rs) { if (r === n) continue; for (const a of en[r.id]) for (const b of en[n.id]) { if (!parle(a, b)) continue; const D = dr(a), role = P2P.test(a.o.ifn) ? '  -' : D.dr === b ? 'DR' : D.bdr === b ? 'BDR' : 'DROTHER', moi = D.dr === a || D.bdr === a; adj[r.id].push({ n: n.id, cost: ospfCost(r, a.o.ifn), via: b.o.ip, ifn: a.o.ifn, area: a.area }); res.nb[r.id].push({ rid: b.rid, ip: b.o.ip, ifn: a.o.ifn, area: a.area, pri: P2P.test(a.o.ifn) ? 0 : b.pri, etat: role === 'DROTHER' && !moi ? '2WAY' : 'FULL', role, h: b.h }); } }
  for (const r of rs) {
    const dist = { [r.id]: 0 }, first = {}, todo = new Set(rs.map(x => x.id));
    while (todo.size) { let u = null; for (const x of todo) if (dist[x] != null && (u == null || dist[x] < dist[u])) u = x; if (u == null) break; todo.delete(u); for (const e of adj[u]) { const nd = dist[u] + e.cost; if (dist[e.n] == null || nd < dist[e.n]) { dist[e.n] = nd; first[e.n] = u === r.id ? { nh: e.via, ifn: e.ifn } : first[u]; } } }
    const mine = C.owners.filter(o => o.dev === r.id).map(o => netOf(o.ip, o.mask) + '/' + plen(o.mask)); const best = {};
    for (const x of rs) { if (x === r || dist[x.id] == null) continue; for (const e of en[x.id]) { const l = plen(e.o.mask), k = netOf(e.o.ip, e.o.mask) + '/' + l; if (mine.includes(k)) continue; const m = dist[x.id] + ospfCost(x, e.o.ifn); const ia = !en[r.id].some(y => y.area === e.area), b = best[k]; if (!b || (b.code === 'O IA' && !ia) || (b.code === 'O IA') === ia && b.metric > m) best[k] = { code: ia ? 'O IA' : 'O', net: netOf(e.o.ip, e.o.mask), len: l, nh: first[x.id].nh, ifn: first[x.id].ifn, metric: m, ad: 110 }; }
      if (x.ospf.dio && x.routes.some(rt => rt.net === 0 && rt.mask === 0) && (!best.def || best.def.dist > dist[x.id])) best.def = { code: 'O*E2', net: 0, len: 0, nh: first[x.id].nh, ifn: first[x.id].ifn, metric: 1, ad: 110, dist: dist[x.id] }; }
    res.routes[r.id] = Object.values(best);
  }
  return res;
}
/* ---------- EIGRP ----------
   Métrique composite (K1 = K3 = 1) : 256 × (10^7 / bande passante minimale en kbit/s + somme des délais en dizaines de µs).
   Voisins : même numéro d'AS, interfaces annoncées (network), non passives, sur le même sous-réseau. */
function ifBwDly(n, i) { const b = bwDly0(n); return i && i.bw ? [i.bw, b[1]] : b; }
function bwDly0(n) { if (n.startsWith('Serial')) return [1544, 20000]; if (n.startsWith('Tunnel')) return [100, 50000]; if (n.startsWith('Loopback')) return [8000000, 5000]; if (n.startsWith('FastEthernet')) return [100000, 100]; return [1000000, 10]; }
const eMetric = (bw, dly) => 256 * (Math.floor(1e7 / bw) + Math.floor(dly / 10));
const isWild = w => plen((~w) >>> 0) >= 0;
const eMatch = (net, ipn) => ((ipn & ~net.w) >>> 0) === ((net.a & ~net.w) >>> 0);
function eigrpRid(C, d) { if (d.eigrp.rid != null) return d.eigrp.rid; const own = C.owners.filter(o => o.dev === d.id && !o.virt); const lo = own.filter(o => o.ifn.startsWith('Loopback')).map(o => o.ip); const l = lo.length ? lo : own.map(o => o.ip); return l.length ? Math.max(...l) : 0; }
function eigrpAll(C) {
  const N = C.N, res = { routes: {}, nb: {} }; const rs = Object.values(N.devs).filter(d => isRt(d) && d.eigrp);
  const en = {}, tbl = {}, adj = [];
  for (const r of rs) {
    en[r.id] = C.owners.filter(o => o.dev === r.id && !o.virt && r.eigrp.nets.some(n => eMatch(n, o.ip))).map(o => ({ o, passive: r.eigrp.passive.includes(o.ifn) }));
    tbl[r.id] = {}; res.nb[r.id] = [];
    for (const { o } of en[r.id]) { const l = plen(o.mask), [bw, dly] = ifBwDly(o.ifn, r.ifs[o.ifn]); tbl[r.id][netOf(o.ip, o.mask) + '/' + l] = { net: netOf(o.ip, o.mask), len: l, bw, dly, local: true }; }
    if (r.eigrp.redist) for (const s of r.routes) {
      const len = plen(s.mask); if (len < 0) continue; let exitIf = null;
      if (s.nh != null) { const o = C.owners.find(x => x.dev === r.id && !x.virt && netOf(s.nh, x.mask) === netOf(x.ip, x.mask)); if (o) exitIf = o.ifn; }
      else if (s.ifn && r.ifs[s.ifn] && ifStatus(N, r.id, s.ifn)[1] === 'up') exitIf = s.ifn;
      if (!exitIf) continue; const [bw, dly] = ifBwDly(exitIf, r.ifs[exitIf]); const k = s.net + '/' + len; if (!tbl[r.id][k]) tbl[r.id][k] = { net: s.net, len, bw, dly, local: true, ext: true };
    }
  }
  for (const r of rs) for (const n of rs) { if (r === n || r.eigrp.as !== n.eigrp.as) continue; for (const a of en[r.id]) for (const b of en[n.id]) { if (a.passive || b.passive) continue; if (C.find(a.o.key) === C.find(b.o.key) && netOf(a.o.ip, a.o.mask) === netOf(b.o.ip, b.o.mask)) { adj.push({ r: r.id, n: n.id, via: b.o.ip, ifn: a.o.ifn }); res.nb[r.id].push({ ip: b.o.ip, ifn: a.o.ifn, as: r.eigrp.as, rid: eigrpRid(C, n) }); } } }
  res.tbl = tbl; res.adj = adj;
  const conn = {}; for (const r of rs) conn[r.id] = new Set(C.owners.filter(o => o.dev === r.id).map(o => netOf(o.ip, o.mask) + '/' + plen(o.mask)));
  for (let it = 0, ch = true; ch && it < 32; it++) { ch = false;
    for (const { r, n, via, ifn } of adj) for (const [k, e] of Object.entries(tbl[n])) {
      if (e.from === r || conn[r].has(k)) continue; const [b0, d0] = ifBwDly(ifn, N.devs[r].ifs[ifn]); const bw = Math.min(e.bw, b0), dly = e.dly + d0, m = eMetric(bw, dly);
      const cur = tbl[r][k]; if (cur && (cur.local || eMetric(cur.bw, cur.dly) <= m)) continue;
      tbl[r][k] = { net: e.net, len: e.len, bw, dly, nh: via, ifn, from: n, ext: !!e.ext }; ch = true;
    } }
  for (const r of rs) res.routes[r.id] = Object.values(tbl[r.id]).filter(e => !e.local).map(e => ({ code: e.ext ? (e.len === 0 ? 'D*EX' : 'D EX') : 'D', net: e.net, len: e.len, nh: e.nh, ifn: e.ifn, metric: eMetric(e.bw, e.dly), ad: e.ext ? 170 : 90 }));
  return res;
}
function eigrpNbKeys(N) { if (!Object.values(N.devs).some(d => isRt(d) && d.eigrp)) return []; const C = build(N); const out = []; for (const [id, l] of Object.entries(C.eigrp.nb)) for (const x of l) out.push([id, x.as, n2ip(x.ip), x.ifn].join('|')); return out; }

/* ---------- ACL ---------- */
const PORTS = { www: 80, http: 80, telnet: 23, ftp: 21, ssh: 22, domain: 53, smtp: 25, pop3: 110, tftp: 69, ntp: 123, snmp: 161, snmptrap: 162, syslog: 514, isakmp: 500, 'non500-isakmp': 4500 };
function parseAddr(t, i) { // any | host A | A W | A (standard)
  const w = (t[i] || '').toLowerCase();
  if (w === 'any') return { a: { any: true }, n: 1 };
  if (w === 'host') { const ip = ip2n(t[i + 1]); return ip == null ? null : { a: { ip, w: 0 }, n: 2 }; }
  const ip = ip2n(t[i]); if (ip == null) return null; const wl = ip2n(t[i + 1]);
  if (wl != null) return { a: { ip: (ip & ~wl) >>> 0, w: wl }, n: 2 }; return { a: { ip, w: 0 }, n: 1 };
}
function parseRule(ext, line) {
  const t = line.trim().split(/\s+/); const act = (t[0] || '').toLowerCase();
  if (act === 'remark') return { remark: line.trim().slice(6).trim() };
  if (act !== 'permit' && act !== 'deny') return { err: '% Invalid input detected at \'^\' marker.' };
  if (!ext) { const s = parseAddr(t, 1); if (!s || t.length !== 1 + s.n) return { err: '% Invalid input detected at \'^\' marker.' }; return { r: { act, src: s.a } }; }
  const proto = (t[1] || '').toLowerCase(); if (!['ip', 'icmp', 'tcp', 'udp', 'esp', 'ahp', 'gre'].includes(proto)) return { err: '% Invalid input detected at \'^\' marker.' };
  const s = parseAddr(t, 2); if (!s) return { err: '% Incomplete command.' }; const d = parseAddr(t, 2 + s.n); if (!d) return { err: '% Incomplete command.' };
  let k = 2 + s.n + d.n, port = null;
  if (t[k] && t[k].toLowerCase() === 'eq') { if (proto !== 'tcp' && proto !== 'udp') return { err: '% Invalid input detected at \'^\' marker.' }; const v = t[k + 1] && t[k + 1].toLowerCase(); port = /^\d+$/.test(v || '') ? +v : PORTS[v]; if (!port) return { err: '% Incomplete command.' }; k += 2; }
  if (k !== t.length) return { err: '% Invalid input detected at \'^\' marker.' };
  return { r: { act, proto, src: s.a, dst: d.a, port } };
}
const addrOk = (a, ip) => a.any || ((ip & ~a.w) >>> 0) === ((a.ip & ~a.w) >>> 0);
const aclPermit = (d, name, pkt) => aclRegle(d, name, pkt).ok;
/* i : numéro de la ligne qui décide, -1 pour le « deny any » implicite ; sans : l'ACL n'existe pas */
function aclRegle(d, name, pkt) {
  const acl = d.acls[name]; if (!acl) return { ok: true, i: -1, sans: true }; // une ACL appliquée mais inexistante laisse tout passer
  for (const [n, r] of acl.rules.entries()) {
    if (r.remark != null) continue;
    if (!acl.ext) { if (addrOk(r.src, pkt.src)) return { ok: r.act === 'permit', i: n }; continue; }
    if (r.proto !== 'ip' && r.proto !== pkt.proto) continue;
    if (!addrOk(r.src, pkt.src) || !addrOk(r.dst, pkt.dst)) continue;
    if (r.port != null && pkt.dport !== r.port) continue;
    return { ok: r.act === 'permit', i: n };
  }
  return { ok: false, i: -1 }; // deny any implicite
}
const isStdNum = n => /^\d+$/.test(n) && ((+n >= 1 && +n <= 99) || (+n >= 1300 && +n <= 1999));
const isExtNum = n => /^\d+$/.test(n) && ((+n >= 100 && +n <= 199) || (+n >= 2000 && +n <= 2699));
/* ---------- NAT ---------- */
function natTrans(C, d, pkt) {
  for (const st of d.nat.statics) { const g0 = glob1(d, st); if (st.local !== pkt.src || g0 == null) continue; if (st.proto) { if (pkt.proto === st.proto && pkt.sport === st.lport) { C.natLog.push({ dev: d.id, pro: st.proto, ig: n2ip(g0) + ':' + st.gport, il: n2ip(st.local) + ':' + st.lport, og: n2ip(pkt.dst) }); return { src: g0, sport: st.gport }; } continue; } C.natLog.push({ dev: d.id, pro: pkt.proto, ig: n2ip(g0), il: n2ip(st.local), og: n2ip(pkt.dst), stat: true }); return { src: g0 }; }
  for (const r of d.nat.dyn) {
    if (!aclPermit(d, r.acl, { src: pkt.src, dst: pkt.dst, proto: pkt.proto, dport: pkt.dport })) continue;
    let g = null; if (r.ifn) { const o = C.owners.find(x => x.dev === d.id && x.ifn === r.ifn && !x.virt); if (!o) return { fail: true }; g = o.ip; } else { const p = d.nat.pools[r.pool]; if (!p) return { fail: true }; if (r.overload) g = p.start; else { const T = (d.natx || []).map(x => [x.il.split(':')[0], ip2n(x.ig.split(':')[0])]).filter(x => x[1] >= p.start && x[1] <= p.end), t = T.find(x => x[0] === n2ip(pkt.src)); if (t) g = t[1]; else { for (let a = p.start; a <= p.end && g == null; a++) if (!T.some(x => x[1] === a)) g = a; if (g == null) return { fail: true }; } } }
    C.natFlow.push({ dev: d.id, global: g, local: pkt.src }); C.natLog.push({ dev: d.id, pro: pkt.proto, ig: n2ip(g) + ':1', il: n2ip(pkt.src) + ':1', og: n2ip(pkt.dst) + ':1' });
    return { src: g };
  }
  return null;
}
function natUntrans(C, d, pkt) {
  for (const st of d.nat.statics) { if (glob1(d, st) !== pkt.dst) continue; if (st.proto) { if (pkt.proto === st.proto && pkt.dport === st.gport) return { dst: st.local, dport: st.lport }; continue; } return { dst: st.local }; }
  const fl = C.natFlow.slice().reverse().find(x => x.dev === d.id && x.global === pkt.dst); if (fl) return { dst: fl.local };
  return null;
}
function owns(C, dev, ip) { return C.owners.some(o => o.dev === dev && o.ip === ip && (!o.virt || o.fhrp)); }
/* ---------- HSRP et GLBP (redondance de la passerelle) ----------
   Groupe = protocole + numéro + réseau de l'interface. Élection : plus grande priorité (défaut 100), à égalité plus grande adresse IP.
   Le routeur actif garde sa place, sauf si un routeur meilleur a « preempt ». N.fhrp garde le routeur actif et l'ordre des forwarders GLBP. */
const hx2 = n => n.toString(16).padStart(2, '0');
const hsrpMac = (g, v2) => v2 ? '0000.0c9f.f' + (g & 4095).toString(16).padStart(3, '0') : '0000.0c07.ac' + hx2(g & 255);
// Priorité vue par les voisins : elle baisse quand une interface suivie (standby track) tombe
const suiviKo = (N, d, c) => Object.entries(c.tr || {}).filter(([n]) => !d.ifs[n] || ifStatus(N, d.id, n)[1] !== 'up').reduce((s, [, x]) => s + x, 0);
const glbpMac = (g, k) => '0007.b400.' + hx2(g & 255) + hx2(k);
function fhrpAll(N, f, owners) {
  if (!N.fhrp) N.fhrp = {}; const G = {};
  for (const d of Object.values(N.devs)) { if (!isRt(d)) continue;
    for (const [n, i] of Object.entries(d.ifs)) for (const proto of ['hsrp', 'glbp']) { const cfg = i[proto]; if (!cfg || i.ip == null) continue;
      const o = owners.find(x => x.dev === d.id && x.ifn === n && !x.virt);
      for (const [gs, c] of Object.entries(cfg)) { const grp = +gs, v2 = proto === 'hsrp' && i.hv === 2, key = proto + (v2 ? '2' : '') + '|' + grp + '|' + netOf(i.ip, i.mask);
        const g = G[key] = G[key] || { key, proto, grp, v2, vip: null, mask: i.mask, members: [], ifnOf: {}, lb: 'round-robin' };
        if (c.ip != null) g.vip = c.ip; if (c.lb) g.lb = c.lb;
        g.members.push({ dev: d.id, ifn: n, ip: i.ip, conf: c.prio, prio: Math.max(0, (c.prio != null ? c.prio : 100) - suiviKo(N, d, c)), pre: !!c.pre, up: !!o, seg: o ? f(o.key) : null }); g.ifnOf[d.id] = n; } } }
  const better = (a, b) => a.prio > b.prio || (a.prio === b.prio && a.ip > b.ip);
  for (const g of Object.values(G)) {
    const st = N.fhrp[g.key] = N.fhrp[g.key] || { active: null, fwd: [], rr: 0 };
    const up = g.members.filter(m => m.up && g.vip != null); const best = up.slice().sort((a, b) => better(a, b) ? -1 : 1)[0] || null;
    const cur = up.find(m => m.dev === st.active);
    let act = cur && !(best && best !== cur && best.pre && better(best, cur)) ? cur : best;
    st.active = act ? act.dev : null; g.active = st.active;
    const sb = up.filter(m => m !== act).sort((a, b) => better(a, b) ? -1 : 1)[0]; g.standby = sb ? sb.dev : null;
    if (g.proto === 'glbp') { for (const m of up) if (!st.fwd.includes(m.dev)) st.fwd.push(m.dev); st.fwd = st.fwd.slice(0, 4);
      g.fwd = st.fwd.map((dev, k) => ({ n: k + 1, owner: dev, actual: up.some(m => m.dev === dev) ? dev : g.active, mac: glbpMac(g.grp, k + 1) })); }
    g.vmac = g.proto === 'hsrp' ? hsrpMac(g.grp, g.v2) : null;
    g.state = m => !m.up || g.vip == null ? 'Init' : m.dev === g.active ? 'Active' : m.dev === g.standby ? 'Standby' : (g.proto === 'glbp' ? 'Listen' : 'Listen');
  }
  return Object.values(G);
}
const fhrpOf = (C, vip, seg) => C.fhrp.find(g => g.vip === vip && g.members.some(m => m.up && m.seg === seg));
function hop(C, dev, dst) {
  const d = C.N.devs[dev];
  if (d.kind === 'pc') { if (d.ip == null) return null; if (netOf(dst, d.mask) === netOf(d.ip, d.mask)) return { key: dev + ':nic', target: dst, src: d.ip }; if (d.gw == null) return null; return { key: dev + ':nic', target: d.gw, src: d.ip }; }
  if (d.kind === 'switch' && !d.iprt) { const sv = C.owners.filter(o => o.dev === dev); for (const o of sv) if (netOf(dst, o.mask) === netOf(o.ip, o.mask)) return { key: o.key, target: dst, src: o.ip }; if (d.gw != null) for (const o of sv) if (netOf(d.gw, o.mask) === netOf(o.ip, o.mask)) return { key: o.key, target: d.gw, src: o.ip }; return null; }
  const e = lookup(C.rt[dev], dst); if (!e) return null;
  const O = C.owners.filter(x => x.dev === dev && x.ifn === e.ifn), vu = e.nh != null ? e.nh : dst, o = O.find(x => !x.virt && netOf(vu, x.mask) === netOf(x.ip, x.mask)) || O[0]; if (!o) return null;
  if (e.code === 'C') return { key: o.key, target: dst, src: o.ip, ifn: o.ifn };
  if (e.nh != null) return { key: o.key, target: e.nh, src: o.ip, ifn: o.ifn };
  /* « ip route … s0/0/0 » : sur une liaison série il n'y a que l'autre bout, le routeur lui envoie tout, sans ARP */
  if (/^Serial/.test(e.ifn)) { const b = C.owners.find(x => x.dev !== dev && x.ip != null && C.find(x.key) === C.find(o.key)); if (b) return { key: o.key, target: b.ip, src: o.ip, ifn: o.ifn }; }
  return { key: o.key, target: dst, src: o.ip, ifn: o.ifn };
}
/* Qui répond à la demande ARP ? Une adresse en double : deux appareils répondent. Le simulateur garde le plus proche du demandeur. */
const memes = (C, a, seg, dev) => C.owners.filter(o => o.ip === a && o.dev !== dev && C.find(o.key) === seg);
function repond(C, dev, h, seg) { const L = memes(C, h.target, seg, dev); if (L.length < 2 || new Set(L.filter(o => !o.virt).map(o => o.dev)).size < 2) return L[0]; return L.filter(o => !o.virt).map(o => [l2path(C.N, h.key, o.key).length, o]).sort((x, y) => x[0] - y[0])[0][1]; }
function deliver(C, from, pkt) {
  let dev = from, inIf = null, hops = 0, origin = true; const path = pkt.path = [];
  /* pkt.notes : ce que chaque appareil décide, pour l'inspecteur de paquets (5c-inspecteur.js) */
  const vu = () => ({ src: pkt.src, dst: pkt.dst, sport: pkt.sport, dport: pkt.dport }), note = pkt.notes ? (t, o) => { pkt.notes.push({ t, dev, inIf, p: vu(), ...o }); } : () => {};
  /* Un tunnel : le paquet entier voyage dans un autre paquet, puis réapparaît chez l'appareil d'en face */
  const saute = t => {
    note(t.ok ? 'tunnel' : 'vpnko', { k: t }); if (!t.ok) { pkt.vko = t; return false; }
    (pkt.vpn = pkt.vpn || []).push({ de: dev, vers: t.vers, proto: t.proto, genre: t.genre }); (pkt.trace = pkt.trace || []).push(...t.trace); const D = C.N.devs[t.vers], arr = owns(C, t.vers, pkt.dst);
    path.push(arr ? pkt.dst : t.ici); if (!arr) hops++; dev = t.vers; inIf = t.inIf; origin = false; pkt.dec = t.genre; return !!D;
  };
  for (let i = 0; i < 24; i++) {
    const d = C.N.devs[dev]; note('arrive');
    const sorti = pkt.dec; pkt.dec = null;   // le paquet vient de sortir d'un tunnel
    if (isRt(d) && inIf) {
      const ii = d.ifs[inIf];
      if (ii && ii.cmap && !sorti && !pkt.hors) { const k = VPN.clair(C, d, ii.cmap, pkt); if (k) { note('vpnko', { k }); pkt.vko = k; return { ok: false, why: 'vpn', dev, path }; } }
      if (ii && ii.acin && sorti !== 'cmap') { const r = aclRegle(d, ii.acin, pkt); note('acl', { sens: 'in', ifn: inIf, nom: ii.acin, r }); if (!r.ok) return { ok: false, why: 'acl', dev }; }
      if (ii && ii.nat === 'outside') { const t = natUntrans(C, d, pkt), av = vu(); if (t) { if (!pkt.ret && d.nat.statics.some(x => x.local === t.dst)) pkt.publie = d.id; Object.assign(pkt, t); note('nat', { sens: 'out', av }); } }
      if (d.fw) { const r = pkt.ret ? { ok: true, i: -1, etat: true } : fwRegle(d, inIf, pkt); note('fw', { r }); if (!r.ok) return { ok: false, why: 'fw', dev, path }; }
    }
    if (owns(C, dev, pkt.dst)) { const k = d.hote && !origin && !pkt.ret && pont(C.N) && PONT.refuse(C.N, d, pkt); if (k) { note('filtre'); return { ok: false, why: k, dev, path }; } note('moi'); return { ok: true, dev, pkt, hops, path }; }
    { const t = VPN.wg(C, dev, inIf, pkt); if (t) { if (!saute(t)) return { ok: false, why: 'vpn', dev: t.dev || dev, path }; continue; } }
    if (inIf && !isRt(d) && d.ment && pkt.par === dev) note('relais');
    else if (inIf && VPN.relais(d)) note('vpnrelais');
    else if (inIf && !isRt(d)) { note('l2'); return { ok: false, why: 'l2', dev, path }; }
    const h = hop(C, dev, pkt.dst); note('route', { h, e: isRt(d) ? lookup(C.rt[dev], pkt.dst) : null, rt: C.rt[dev] }); if (!h) return { ok: false, why: i === 0 ? 'noroute' : 'drop', dev };
    if (pkt.src == null) pkt.src = h.src;
    if (isRt(d) && !origin) {
      if (inIf && d.ifs[inIf] && d.ifs[inIf].nat === 'inside' && d.ifs[h.ifn].nat === 'outside') { const av = vu(), t = natTrans(C, d, pkt); if (t && !t.fail) Object.assign(pkt, t); note('nat', { sens: 'in', av, ko: t && t.fail, rien: !t }); if (t && t.fail) return { ok: false, why: 'nat', dev }; }
      else if (pkt.ret && pkt.publie === d.id && inIf && d.ifs[inIf] && d.ifs[h.ifn].nat === 'outside') { note('natret', { ifn: inIf }); pkt.stop = { dev, ifn: inIf }; return { ok: false, why: 'natret', dev }; }   // la réponse garderait son adresse privée
      const oi = d.ifs[h.ifn]; if (oi && oi.acout) { const r = aclRegle(d, oi.acout, pkt); note('acl', { sens: 'out', ifn: h.ifn, nom: oi.acout, r }); if (!r.ok) return { ok: false, why: 'acl', dev }; }
    }
    if (isRt(d)) { const t = VPN.sortie(C, dev, h, pkt); if (t) { if (!saute(t)) return { ok: false, why: 'vpn', dev, path }; continue; } }
    const seg = C.find(h.key);
    if (C.tp[seg]) { pkt.stop = { dev, key: h.key, target: h.target, vlan: C.tp[seg] }; note('boucle', { h, v: C.tp[seg] }); return { ok: false, why: 'boucle', dev, path }; }
    let nx = repond(C, dev, h, seg), mac = null;
    if (nx && nx.fhrp) { const g = fhrpOf(C, h.target, seg); mac = g && (g.vmac || (g.fwd && g.fwd.length ? g.fwd[(d.glbpFwd && d.glbpFwd[h.target] || 1) - 1] || g.fwd[0] : {}).mac) || null; }
    // GLBP : le PC envoie à l'adresse MAC du forwarder que la passerelle virtuelle lui a donnée (round-robin)
    if (nx && nx.fhrp && d.kind === 'pc' && d.glbpFwd && d.glbpFwd[h.target] != null) { const g = fhrpOf(C, h.target, seg); const fw = g && g.fwd && g.fwd[d.glbpFwd[h.target] - 1]; const who = fw ? fw.actual : g && g.active; const o2 = who && C.owners.find(o => o.dev === who && !o.virt && C.find(o.key) === seg); if (o2) nx = o2; }
    if (nx) {
      const z = SEC.trame(C, dev, h, nx, mac || (C.N.devs[nx.dev].kind === 'pc' ? C.N.devs[nx.dev].mac : macOf(nx.dev + ':' + nx.ifn)));
      if (z && z.ko) { pkt.stop = { dev, key: h.key, target: h.target, sec: z.ko }; note('arpko', { h, sec: z.ko }); return { ok: false, why: 'arp', dev, path }; }
      if (z && z.par) { pkt.par = z.par.dev; pkt.pour = nx.dev; nx = z.par; mac = null; }
    }
    if (!nx) { pkt.stop = { dev, key: h.key, target: h.target }; note('arpko', { h }); return { ok: false, why: 'arp', dev, path }; }
    if (isRt(C.N.devs[nx.dev])) { const ri = C.N.devs[nx.dev].ifs[nx.ifn]; path.push(owns(C, nx.dev, pkt.dst) ? pkt.dst : ri && ri.ip != null ? ri.ip : nx.ip); }
    if (isRt(C.N.devs[nx.dev]) && !owns(C, nx.dev, pkt.dst)) hops++;
    (pkt.trace = pkt.trace || []).push({ from: dev, fk: h.key, to: nx.dev, tk: nx.key, src: pkt.src, dst: pkt.dst, nh: h.target });
    note('envoi', { h, vers: nx.dev, vk: nx.key, vifn: nx.ifn, mac: mac || (C.N.devs[nx.dev].kind === 'pc' ? C.N.devs[nx.dev].mac : macOf(nx.dev + ':' + nx.ifn)), virt: !!mac, ment: pkt.par === nx.dev ? pkt.pour : null });
    dev = nx.dev; inIf = nx.ifn; origin = false;
  }
  return { ok: false, why: 'loop' };
}
// opt : { proto: 'icmp' | 'tcp', dport, record (garde les traductions NAT pour show ip nat translations) }
function ping(N, from, dstIp, opt = {}) {
  const dst = typeof dstIp === 'number' ? dstIp : ip2n(dstIp); if (dst == null) return { ok: false };
  const C = build(N); C.natLog = []; C.natFlow = []; C.note = !!opt.record;
  const proto = opt.proto || 'icmp';
  const fd = N.devs[from]; const pkt = { src: opt.src != null ? opt.src : fd.kind === 'pc' ? VPN.src(fd, dst) : null, dst, proto, dport: opt.dport || null, sport: proto === 'tcp' ? 49152 : null }; if (opt.notes) pkt.notes = [];
  const a = deliver(C, from, pkt); let ok = a.ok, bp = null, back = null;
  if (ok && proto === 'tcp') { const t = N.devs[a.dev]; if (!(t.hote && pont(N) ? PONT.ecoute(N, t, opt.dport) : svc(t, opt.dport))) { ok = false; a.why = 'svc'; } }
  if (ok && a.pkt.src != null && !(a.dev === from)) { bp = { ret: true, publie: a.pkt.publie, src: a.pkt.dst, dst: a.pkt.src, proto, sport: a.pkt.dport, dport: a.pkt.sport }; if (opt.notes) bp.notes = []; back = deliver(C, a.dev, bp); ok = back.ok; }
  if (opt.record) for (const l of C.natLog) { const r = N.devs[l.dev]; if (!r.natx) r.natx = []; if (!l.stat) { r.natx.push(l); r.natx = r.natx.slice(-12); } }
  if (opt.record) { arpNote(N, pkt.trace); arpNote(N, bp && bp.trace); VPN.retient(N, pkt); VPN.retient(N, bp); }
  return { ok, hops: a.hops || 0, why: a.why, at: a.dev, path: a.path || [], entree: (pkt.path || []).slice(-1)[0], aller: a.ok && a.why !== 'svc', trace: pkt.trace || [], stop: pkt.stop, btrace: bp && bp.trace || [], bwhy: back && back.why, bat: back && back.dev, bstop: bp && bp.stop, vpn: pkt.vpn || [], bvpn: bp && bp.vpn || [], vko: pkt.vko || (bp && bp.vko), notes: pkt.notes, bnotes: bp && bp.notes };
}

/* Le réseau de couche 2, point par point (clés de build) : { clé: [[clé voisine, n° du lien, départ, arrivée, port de départ, port d'arrivée]] }.
   Un port bloqué par le spanning-tree ne transporte rien : tous = true pour l'ignorer. */
function l2graph(N, tous) {
  const E = {}, B = {}, add = (a, b, i, x, y, px, py) => { (E[a] = E[a] || []).push([b, i, x, y, px, py]); (E[b] = E[b] || []).push([a, i, y, x, py, px]); };
  /* Sans boucle entre les switchs, aucun port n'est bloqué : pas de calcul */
  const G = {}, g = x => { while (G[x]) x = G[x]; return x; }; let boucle = false; for (const [a, , b] of N.links) if (N.devs[a].kind === 'switch' && N.devs[b].kind === 'switch') { const x = g(a), y = g(b); if (x === y) boucle = true; else G[x] = y; } if (!boucle) tous = true;
  const sw = id => N.devs[id].kind === 'switch', blk = (k, ifn) => { const m = /:v(\d+)$/.exec(k); if (!m) return false; return !!(B[m[1]] = B[m[1]] || stpV(N, +m[1]).blk)[k.slice(0, m.index) + ':' + ifn]; };
  for (const d of Object.values(N.devs)) if (d.role === 'voip' && !voixDe(N, d.id)) add(d.id + ':nic', d.id + ':pt', -1, d.id, d.id);
  LK(N).forEach(([a, ia, b, ib], i) => { const [sa, sb] = bouts(N, a, ia, b, ib); if (!sa.up || !sb.up) return; const un = (x, y) => { if (tous || !sw(a) || !sw(b) || !(blk(x, ia) || blk(y, ib))) add(x, y, i, a, b, ia, ib); };
    if (sa.untag && sb.untag) un(sa.untag, sb.untag); for (const v in sa.tag) if (sb.tag[v]) un(sa.tag[v], sb.tag[v]); });
  return E;
}
// Chemin de couche 2 entre deux points : liste de [n° du lien, départ, arrivée, clé de départ, clé d'arrivée, port de départ, port d'arrivée]
function l2path(N, k1, k2) {
  for (const E of [l2graph(N), l2graph(N, true)]) {
    const prev = { [k1]: null }, Q = [k1]; while (Q.length) { const k = Q.shift(); if (k === k2) break; for (const e of E[k] || []) if (!(e[0] in prev)) { prev[e[0]] = [k, e]; Q.push(e[0]); } }
    if (!(k2 in prev)) continue; const out = []; for (let k = k2; prev[k]; k = prev[k][0]) { const [p, e] = prev[k]; if (e[1] >= 0) out.unshift([e[1], e[2], e[3], p, k, e[4], e[5]]); } return out;
  }
  return [];
}
// Tous les points qu'une diffusion (une demande ARP par exemple) atteint en partant de k
function l2flood(N, k) { const E = l2graph(N), vu = new Set([k]), Q = [k]; while (Q.length) for (const e of E[Q.shift()] || []) if (!vu.has(e[0])) { vu.add(e[0]); Q.push(e[0]); } return [...vu]; }
// Résolution DNS : le serveur configuré sur le poste doit être joignable, avoir le service DNS activé et connaître le nom
function dnsAsk(N, d, name) {
  const DN = VPN.dns(d); if (DN == null) return null; const q53 = (a, x) => ping(N, a, x, { proto: 'udp', dport: 53 }).ok, pub = ip2n('8.8.8.8'), nom = name.toLowerCase().replace(/\.$/, '');
  const s = Object.values(N.devs).find(x => !x.off && ((x.kind === 'pc' && x.ip === DN && (x.dnsOn || x.hote && pont(N))) || (x.role === 'net' && DN === pub))); if (!s || !q53(d.id, DN)) return null;
  if (s.hote) { const r = PONT.nom(N, s, nom); return r && { ip: r.ip ? ip2n(r.ip) : null, srv: s }; }
  const cherche = x => (x.recs || []).find(y => y[0].toLowerCase() === nom); let r = cherche(s);
  if (!r && s.kind === 'pc') { const w = Object.values(N.devs).find(x => x.role === 'net' && !x.off); if (w && q53(s.id, pub)) r = cherche(w); }
  return { ip: r ? ip2n(r[1]) : null, srv: s };
}

/* ---------- Analyse des commandes ---------- */
// Chaque commande : motif (mots-clés + paramètres), fonction, type d'appareil éventuel.
// Paramètres : A.B.C.D, MASK, IF, IFR, WORD, LINE (reste de la ligne), N, VLIST, NH (IP ou interface).
const HELP = {
  'enable': "Turn on privileged commands", 'disable': 'Turn off privileged commands', 'configure': 'Enter configuration mode', 'terminal': 'Configure from the terminal',
  'show': 'Show running system information', 'running-config': 'Current operating configuration', 'startup-config': 'Contents of startup configuration', 'ip': 'IP information',
  'interface': 'Select an interface to configure', 'interfaces': 'Interface status and configuration', 'brief': 'Brief summary of IP status and configuration', 'route': 'IP routing table',
  'vlan': 'VTP VLAN status', 'trunk': 'Trunking characteristics and information', 'version': 'System hardware and software status', 'protocols': 'IP routing protocol process parameters and statistics',
  'copy': 'Copy from one file to another', 'write': 'Write running configuration to memory', 'memory': 'Write to NV memory', 'erase': 'Erase a filesystem', 'reload': 'Halt and perform a cold restart',
  'ping': 'Send echo messages', 'exit': 'Exit from the EXEC', 'logout': 'Exit from the EXEC', 'end': 'Exit from configure mode', 'do': 'To run exec commands in config mode',
  'hostname': 'Set system\'s network name', 'secret': 'Assign the privileged level secret', 'password': 'Assign the terminal connection password', 'no': 'Negate a command or set its defaults',
  'domain-lookup': 'Enable IP Domain Name System hostname translation', 'service': 'Modify use of network based services', 'password-encryption': 'Encrypt system passwords',
  'channel-group': 'Etherchannel/port bundling configuration', 'etherchannel': 'EtherChannel information', 'port-channel': 'Ethernet Channel of interfaces', 'summary': 'One-line summary per channel-group', 'active': 'Enable LACP unconditionally', 'passive': 'Enable LACP only if a LACP device is detected', 'desirable': 'Enable PAgP unconditionally', 'auto': 'Enable PAgP only if a PAgP device is detected',
  'banner': 'Define a login banner', 'motd': 'Set Message of the Day banner', 'range': 'interface range command', 'default-gateway': 'Specify default gateway (if not routing IP)',
  'router': 'Enable a routing process', 'rip': 'Routing Information Protocol (RIP)', 'line': 'Configure a terminal line', 'console': 'Primary terminal line', 'vty': 'Virtual terminal',
  'address': 'Set the IP address of an interface', 'shutdown': 'Shutdown the selected interface', 'description': 'Interface specific description', 'helper-address': 'Specify a destination address for UDP broadcasts',
  'clock': 'Configure serial interface clock', 'rate': 'Configure serial interface clock speed', 'encapsulation': 'Set encapsulation type for an interface', 'dot1q': 'IEEE 802.1Q Virtual LAN',
  'switchport': 'Set switching mode characteristics', 'mode': 'Set trunking mode of the interface', 'access': 'Set access mode characteristics of the interface', 'native': 'Set trunking native characteristics when interface is in trunking mode',
  'allowed': 'Set allowed VLAN characteristics when interface is in trunking mode', 'add': 'add VLANs to the current list', 'all': 'all VLANs', 'nonegotiate': 'Device will not engage in negotiation protocol on this interface',
  'voice': 'Voice appliance attributes', 'spanning-tree': 'Spanning Tree Subsystem', 'portfast': 'Enable an interface to move directly to forwarding on link up',
  'network': 'Enable routing on an IP network', 'auto-summary': 'Enable automatic network number summarization', 'passive-interface': 'Suppress routing updates on an interface',
  'name': 'Ascii name of the VLAN', 'login': 'Enable password checking', 'logging': 'Modify message logging facilities', 'synchronous': 'Synchronized message output',
  'exec-timeout': 'Set the EXEC timeout', 'ospf': 'Open Shortest Path First (OSPF)', 'area': 'Set the OSPF area ID', 'router-id': 'router-id for this OSPF process', 'default-information': 'Control distribution of default information', 'originate': 'Distribute a default route', 'cost': 'Interface cost', 'neighbor': 'Neighbor list', 'access-list': 'Add an access list entry', 'access-lists': 'List access lists', 'access-group': 'Specify access control for packets', 'standard': 'Standard Access List', 'extended': 'Extended Access List', 'in': 'inbound packets', 'out': 'outbound packets', 'nat': 'NAT configuration commands', 'inside': 'Inside interface for address translation', 'outside': 'Outside interface for address translation', 'source': 'Source address translation', 'translations': 'Translation entries', 'pool': 'Define pool of addresses', 'permit': 'Specify packets to forward', 'deny': 'Specify packets to reject', 'remark': 'Access list entry comment', 'reference-bandwidth': 'Use reference bandwidth method to assign OSPF cost', 'dhcp': 'Configure DHCP server and relay parameters', 'excluded-address': 'Prevent DHCP from assigning certain addresses', 'default-router': 'Default routers', 'dns-server': 'DNS servers', 'domain-name': 'Define the default domain name', 'lease': 'Address lease time', 'binding': 'DHCP address bindings', 'username': 'Establish User Name Authentication', 'crypto': 'Encryption module', 'key': 'Long term key operations', 'generate': 'Generate new keys', 'rsa': 'Generate RSA keys', 'ssh': 'Configure ssh options', 'transport': 'Define transport protocols for line', 'input': 'Define which protocols to use when connecting to the terminal server', 'local': 'Local password checking', 'access-class': 'Filter connections based on an IP access list', 'port-security': 'Security related command', 'maximum': 'Max secure addresses', 'mac-address': 'Secure mac address', 'sticky': 'Configure dynamic secure addresses as sticky', 'violation': 'Security violation mode', 'mac': 'MAC configuration', 'address-table': 'MAC forwarding table', 'cdp': 'CDP information', 'neighbors': 'CDP neighbor entries', 'status': 'Show interface line status', 'priority': 'Set the bridge priority for the spanning tree', 'bpduguard': 'Don\'t accept BPDUs on this interface', 'domain': 'IP DNS Resolver', 'auto-cost': 'Calculate OSPF interface cost according to bandwidth', 'history': 'Display the session command history', 'clock rate': '', 'A.B.C.D': 'IP address', 'MASK': 'IP subnet mask', 'WORD': 'Text',
  'eigrp': 'Enhanced Interior Gateway Routing Protocol (EIGRP)', 'standby': 'HSRP interface configuration commands', 'glbp': 'Gateway Load Balancing Protocol interface commands', 'preempt': 'Overthrow lower priority designated routers', 'load-balancing': 'Load balancing method', 'round-robin': 'Load balance in a round-robin manner', 'weighted': 'Load balance in proportion to forwarder weighting', 'host-dependent': 'Load balance equally, source MAC determines forwarder choice', 'redistribute': 'Redistribute information from another routing protocol', 'static': 'Static routes', 'connected': 'Connected networks', 'controllers': 'Interface controller status', 'loopback': 'Loopback interface',
  'LINE': 'Text', 'N': 'Number', 'VLIST': 'VLAN IDs of the allowed VLANs', 'IF': 'Interface name (ex. g0/0)', 'IFR': 'Interface range (ex. f0/1-5)', 'NH': 'Forwarding router\'s address or interface',
};
const CMD = {}; const add = (modes, pat, fn, kind) => { for (const m of modes.split(' ')) (CMD[m] = CMD[m] || []).push({ p: pat.split(' '), fn, kind }); };
const CFGM = 'conf if subif swport svi ifr router ospf ospf6 eigrp vlan line acl dhcp arpacl isakmp trans cmap ipsprof v2prop v2pol v2ring v2peer v2prof';
const IFM = { if: 1, subif: 1, swport: 1, svi: 1, ifr: 1 };

function tokenize(raw) {
  const t = []; const re = /\S+/g; let m; while ((m = re.exec(raw))) t.push({ s: m[0], i: m.index });
  // « int g 0/0 » → « int g0/0 » ; « interface range f0/1 - 5 » → un seul jeton
  for (let k = 1; k < t.length; k++) {
    const prev = t[k - 1].s.toLowerCase();
    if ('range'.startsWith(prev) && prev.length >= 1 && k >= 2 && 'interface'.startsWith(t[k - 2].s.toLowerCase())) { const rest = t.slice(k); t.splice(k, rest.length, { s: rest.map(x => x.s).join(''), i: t[k].i }); break; }
    if (/^[a-z]+$/i.test(t[k].s) && t[k + 1] && /^\d/.test(t[k + 1].s) && ('interfaces'.startsWith(prev) && prev.length >= 2 || prev === 'passive-interface') && IFT.some(x => x[0].startsWith(t[k].s.toLowerCase()))) { t[k] = { s: t[k].s + t[k + 1].s, i: t[k].i }; t.splice(k + 1, 1); }
  }
  return t;
}
function okParam(p, s) {
  switch (p) {
    case 'A.B.C.D': case 'MASK': return ip2n(s) != null;
    case 'IF': return parseIf(s) != null;
    case 'IFR': return /^[a-z]+\d+\/\d+(-\d+)?(,[a-z]*\d+\/\d+(-\d+)?)*$/i.test(s);
    case 'WORD': return true;
    case 'N': return /^\d+$/.test(s);
    case 'VLIST': return parseVlist(s) != null;
    case 'NH': return ip2n(s) != null || parseIf(s) != null;
    case 'X:X:X:X::X': return !!V6.lis(s);
    case 'X:X:X:X::X/N': return !!V6.lisP(s);
  }
  return false;
}
const isParam = p => /^[A-Z.:/]+$/.test(p) && p !== 'LINE' || p === 'A.B.C.D';
function match(d, raw) {
  const mode = d.mode; const list = (CMD[mode] || []).filter(c => kOk(c, d));
  const toks = tokenize(raw); if (!toks.length) return { empty: true };
  let alive = list.map(c => ({ c, args: [], done: false }));
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i].s, tl = t.toLowerCase();
    const live = alive.filter(a => !a.done && a.c.p.length > i);
    const kws = [...new Set(live.map(a => a.c.p[i]).filter(p => !isParam(p) && p !== 'LINE' && p.startsWith(tl)))];
    let chosen = kws.includes(tl) ? [tl] : kws;
    if (chosen.length > 1) return { err: 'ambig', tok: t };
    const next = [];
    for (const a of alive) {
      if (a.done) { next.push(a); continue; }
      const p = a.c.p[i]; if (p === undefined) continue;
      if (p === 'LINE') { next.push({ c: a.c, args: [...a.args, raw.slice(toks[i].i)], done: true }); continue; }
      if (isParam(p)) { if (okParam(p, t)) next.push({ c: a.c, args: [...a.args, t], done: false }); continue; }
      if (chosen.length === 1 && p === chosen[0]) next.push({ c: a.c, args: a.args, done: false });
    }
    // si un mot-clé correspond, il passe avant un paramètre au même endroit
    const kwHit = chosen.length === 1 && next.some(a => a.c.p[i] === chosen[0]);
    alive = kwHit ? next.filter(a => a.c.p[i] === chosen[0] || (a.done && a.c.p.indexOf('LINE') < i)) : next;
    if (!alive.length) return { err: 'invalid', pos: toks[i].i };
  }
  const full = alive.filter(a => a.done || a.c.p.length === toks.length);
  if (!full.length) return { err: 'incomplete' };
  return { c: full[0].c, args: full[0].args };
}
function helpFor(d, raw) {
  const endsSpace = /\s$/.test(raw) || raw === '';
  const toks = tokenize(raw); const list = (CMD[d.mode] || []).filter(c => kOk(c, d));
  const known = endsSpace ? toks : toks.slice(0, -1); const partial = endsSpace ? '' : toks[toks.length - 1].s.toLowerCase();
  let alive = list;
  for (let i = 0; i < known.length; i++) { const t = known[i].s.toLowerCase(); const kws = [...new Set(alive.map(c => c.p[i]).filter(p => p && !isParam(p) && p !== 'LINE' && p.startsWith(t)))]; const ch = kws.includes(t) ? [t] : kws; alive = alive.filter(c => { const p = c.p[i]; if (p === undefined) return false; if (p === 'LINE') return true; if (isParam(p)) return okParam(p, known[i].s); return ch.length === 1 && p === ch[0]; }); }
  const i = known.length; const opts = new Map(); let cr = false;
  for (const c of alive) { const p = c.p[i]; if (p === undefined) { cr = true; continue; } if (c.p[i - 1] === 'LINE') { cr = true; continue; } if (p.startsWith(partial) || isParam(p) || p === 'LINE') opts.set(p, HELP[p] || ''); }
  if (!endsSpace) { const ks = [...opts.keys()].filter(k => !isParam(k) && k !== 'LINE'); return ks.length ? ks.sort().join('  ') : '% Unrecognized command'; }
  const rows = [...opts.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, h]) => '  ' + k.padEnd(18) + ' ' + h); if (cr) rows.push('  <cr>');
  return rows.length ? rows.join('\n') : '% Unrecognized command';
}
function complete(d, raw) {
  const toks = tokenize(raw); if (!toks.length || /\s$/.test(raw)) return raw;
  const list = (CMD[d.mode] || []).filter(c => kOk(c, d)); let alive = list;
  for (let i = 0; i < toks.length - 1; i++) { const t = toks[i].s.toLowerCase(); const kws = [...new Set(alive.map(c => c.p[i]).filter(p => p && !isParam(p) && p !== 'LINE' && p.startsWith(t)))]; const ch = kws.includes(t) ? [t] : kws; alive = alive.filter(c => { const p = c.p[i]; if (p === undefined) return false; if (isParam(p) || p === 'LINE') return true; return ch.length === 1 && p === ch[0]; }); }
  const last = toks[toks.length - 1]; const kws = [...new Set(alive.map(c => c.p[toks.length - 1]).filter(p => p && !isParam(p) && p !== 'LINE' && p.startsWith(last.s.toLowerCase())))];
  if (kws.length === 1) return raw.slice(0, last.i) + kws[0] + ' ';
  return raw;
}

/* ---------- Exécution ---------- */
const HORS = { dit: () => '', pc: () => null };   // rempli par 4a-cisco-complements.js
/* Rempli par 4b-securite-switch.js */
const SEC = { trame: () => null, dhcp: () => ({ ko: null, lie: () => {} }), relais: () => true, surveille: () => {}, cfg: () => [], cfgIf: () => [], port: () => '', nbViol: () => 0, secu: () => [], edge: () => false, err: () => null };
/* Rempli par 4c-administrer.js : heure, journal, SNMP, TFTP */
const ADM = { zone: () => 0, horloge: null, regleHeure: null, passe: () => {}, cfg: () => [] };
/* Rempli par 4d-ipv6.js */
const V6 = { lis: () => null, lisP: () => null, cfg: () => [], cfgIf: () => [], avant: () => null, apres: () => {}, pc: () => null, ipc: () => ({ adr: [], ll: null, gw: [], dns: [] }) };
/* Tunnels et VPN : remplacé par 4e-vpn.js */
const VPN = { debut: () => null, fin: () => {}, recurse: () => null, up: () => false, clair: () => null, wg: () => null, relais: () => false, sortie: () => null, src: d => d.ip, dns: d => d.dns, retient: () => {}, etats: () => ({}), dites: () => {}, cfg: () => [], cfgIf: () => [], pc: () => null, ipc: () => [], routes: () => [] };
const PROMPT = { user: '>', priv: '#', conf: '(config)#', if: '(config-if)#', swport: '(config-if)#', svi: '(config-if)#', subif: '(config-subif)#', ifr: '(config-if-range)#', router: '(config-router)#', ospf: '(config-router)#', ospf6: '(config-rtr)#', eigrp: '(config-router)#', vlan: '(config-vlan)#', line: '(config-line)#', acl: '(config-std-nacl)#', dhcp: '(dhcp-config)#', arpacl: '(config-arp-nacl)#', isakmp: '(config-isakmp)#', trans: '(cfg-crypto-trans)#', cmap: '(config-crypto-map)#', ipsprof: '(ipsec-profile)#', v2prop: '(config-ikev2-proposal)#', v2pol: '(config-ikev2-policy)#', v2ring: '(config-ikev2-keyring)#', v2peer: '(config-ikev2-keyring-peer)#', v2prof: '(config-ikev2-profile)#' };
/* Appareil où arrive vraiment ce qui est tapé : on suit les sessions SSH et Telnet ouvertes, d'appareil en appareil. */
const effectif = (N, d) => { let e = d, k = 0; while (e.remote && !e.pend && N.devs[e.remote] && k++ < 8) e = N.devs[e.remote]; return e; };
function prompt(d, N) { if (d.pend && d.pend.prompt != null) return d.pend.prompt; if (d.remote && N && N.devs[d.remote]) return prompt(N.devs[d.remote], N); if (d.kind === 'pc') return 'C:\\>'; if (d.mode === 'acl' && d.acls[d.cur] && d.acls[d.cur].ext) return d.hostname + '(config-ext-nacl)#'; return d.hostname + PROMPT[d.mode]; }
function setMode(d, m) { d.mode = m; d.seen[m] = true; }
// Exécution « de haut niveau » : en plus de la commande, détecte les voisins EIGRP qui apparaissent ou disparaissent
// (message %DUAL-5-NBRCHANGE sur la console de chaque routeur concerné, file d.logq lue par l'interface).
function fhKeys(N) { const out = {}; if (!Object.values(N.devs).some(d => isRt(d) && Object.values(d.ifs).some(i => i.hsrp || i.glbp))) return out; const C = build(N);
  for (const g of C.fhrp) for (const m of g.members) { out[[g.proto, m.dev, m.ifn, g.grp].join('|')] = g.state(m); if (g.proto === 'glbp' && m.up) for (const fw of g.fwd || []) out[['fwd', m.dev, m.ifn, g.grp, fw.n].join('|')] = fw.actual === m.dev ? 'Active' : 'Listen'; }
  return out; }
function execTop(N, devId, raw) {
  let before = null, fb = {}; const a6 = V6.avant(N), at = VPN.etats(N); try { before = eigrpNbKeys(N); fb = fhKeys(N); } catch (e) { }
  const ici = effectif(N, N.devs[devId]), avant = ici.mode, r = exec(N, devId, raw); SEC.surveille(N);
  try { const fa = fhKeys(N);
    for (const k of new Set([...Object.keys(fb), ...Object.keys(fa)])) { const o = fb[k], n = fa[k] || 'Init'; if (o === n || (!o && n === 'Init')) continue; const [pr, dev, ifn, grp, fw] = k.split('|'); const d = N.devs[dev]; if (!d) continue;
      const old = o || (n === 'Listen' ? 'Init' : 'Speak'); (d.logq = d.logq || []).push(pr === 'fwd' ? `%GLBP-6-FWDSTATECHANGE: ${ifn} Grp ${grp} Fwd ${fw} state ${old === 'Speak' ? 'Init' : old} -> ${n}` : `%${pr.toUpperCase()}-6-STATECHANGE: ${ifn} Grp ${grp} state ${old} -> ${n}`); }
  } catch (e) { }
  if (before) { let after = []; try { after = eigrpNbKeys(N); } catch (e) { }
    const msg = (k, upx) => { const [id, as, ip, ifn] = k.split('|'); const d = N.devs[id]; (d.logq = d.logq || []).push(`%DUAL-5-NBRCHANGE: EIGRP-IPv4 ${as}: Neighbor ${ip} (${ifn}) is ${upx ? 'up: new adjacency' : 'down: ' + (upx === false ? 'interface down' : 'holding time expired')}`); };
    for (const k of after) if (!before.includes(k)) msg(k, true);
    for (const k of before) if (!after.includes(k)) { const [id, , , ifn] = k.split('|'); const d = N.devs[id]; msg(k, d && d.ifs[ifn] && d.ifs[ifn].shut ? false : null); }
  }
  V6.apres(N, a6); VPN.dites(N, at); ADM.passe(N, ici, r, raw, avant);
  const d = N.devs[devId]; if (d.kind !== 'pc' && d.logq && d.logq.length) { r.out = (r.out ? r.out.replace(/\n?$/, '\n') : '') + d.logq.join('\n'); d.logq = []; }
  return r;
}
/* Ctrl+C : une question posée est abandonnée, une configuration ramène en mode privilégié. Un mot de passe demandé pour entrer reste demandé. */
function ctrlC(N, devId) {
  const d = N.devs[devId], e = effectif(N, d);
  if (e.pend) { const p = e.pend; if (e.kind !== 'pc' && (p.secret || !p.prompt || /^username/i.test(p.prompt))) return execTop(N, devId, ''); e.pend = null; return { out: '' }; }
  return e.kind !== 'pc' && e.mode !== 'user' && e.mode !== 'priv' ? execTop(N, devId, 'end') : { out: '' };
}
function exec(N, devId, raw) {
  const d = N.devs[devId];
  if (d.pend) { const p = d.pend; d.pend = null; return p.fn(raw); }
  if (d.remote) { const x = parSession(N, d, raw); if (x) return x; }
  if (d.kind === 'pc') return pcExec(N, d, raw);
  if (/^\s*\^z\s*$/i.test(raw)) raw = 'end'; raw = String(raw).replace(/^(\s*(?:do |no )?int\w* port-channel)(\d+)/i, '$1 $2');   // « Port-channel1 », comme l'écrit show running-config
  if (/^\s*!/.test(raw)) return { out: '' };   // une ligne qui commence par ! est un commentaire
  { const pm = /^(.*?\S)\s*\|\s*(\S+)\s+(.+)$/.exec(raw); if (pm && !/\?\s*$/.test(raw) && /^\s*(do\s+)?(sh|sho|show|more)\b/i.test(pm[1])) {
    const fk = ['include', 'exclude', 'begin', 'section'].find(k => k.startsWith(pm[2].toLowerCase()));
    if (!fk) return { out: `${' '.repeat(raw.indexOf('|') + 2 + prompt(d).length)}^\n% Invalid input detected at '^' marker.` };
    let re; try { re = new RegExp(pm[3].trim()); } catch (e) { re = { test: x => x.includes(pm[3].trim()) }; }
    const r = exec(N, devId, pm[1]); const L = String(r.out || '').split('\n'); let O;
    if (fk === 'include') O = L.filter(x => re.test(x)); else if (fk === 'exclude') O = L.filter(x => !re.test(x));
    else if (fk === 'begin') { const k = L.findIndex(x => re.test(x)); O = k < 0 ? [] : L.slice(k); }
    else { O = []; for (let k = 0; k < L.length; k++) if (!/^\s/.test(L[k]) && re.test(L[k])) { O.push(L[k]); while (k + 1 < L.length && /^\s/.test(L[k + 1])) O.push(L[++k]); } }
    d.seen['pipe ' + fk] = true; return Object.assign({}, r, { out: O.join('\n') }); } }
  if (/\?\s*$/.test(raw)) return { out: helpFor(d, raw.replace(/\?\s*$/, '')), keep: raw.replace(/\?\s*$/, '') };
  let m = match(d, raw);
  // Comme sur un vrai IOS : une commande de configuration globale tapée dans un sous-mode est acceptée et ramène en (config)
  if (m.err && d.mode !== 'conf' && CFGM.split(' ').includes(d.mode)) { const keep = d.mode; d.mode = 'conf'; const g = match(d, raw); if (!g.err && !g.empty) { d.cur = null; m = g; } else d.mode = keep; }
  if (m.empty) return { out: '' };
  if (m.err === 'ambig') return { out: `% Ambiguous command:  "${raw.trim()}"` };
  if (m.err === 'incomplete') return { out: '% Incomplete command.' };
  if (m.err === 'invalid') { const first = (raw.trim().split(/\s+/)[0] || '').toLowerCase(); const tip = d.mode !== 'priv' && d.mode !== 'user' && first.length >= 2 && ('show'.startsWith(first) || 'ping'.startsWith(first) || 'copy'.startsWith(first) || 'write'.startsWith(first)) ? '\n(Astuce : en mode configuration, ajoute « do » devant : do ' + raw.trim() + ')' : ''; const real = tip ? '' : HORS.dit(raw, d); return { out: ' '.repeat(prompt(d).length + m.pos) + '^\n% Invalid input detected at \'^\' marker.' + tip + real, caret: true }; }
  const r = m.c.fn(N, d, m.args, raw); d.seen['cmd:' + m.c.p.filter(p => !isParam(p) && p !== 'LINE').join(' ')] = true;
  return typeof r === 'string' ? { out: r } : (r || { out: '' });
}
function ifMsgs(N, d, n, wasUp) { const up = ifStatus(N, d.id, n)[1] === 'up'; if (up === wasUp) return ''; const st = up ? 'up' : 'down'; return `${up ? '%LINK-3-UPDOWN' : '%LINK-5-CHANGED'}: Interface ${n}, changed state to ${up ? 'up' : 'administratively down'}\n` + (up || wasUp ? `%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to ${st}` : ''); }
function curIfs(d) { return Array.isArray(d.cur) ? d.cur : [d.cur]; }
function forIfs(N, d, f) { const out = []; for (const n of curIfs(d)) { const r = f(d.ifs[n], n); if (r) out.push(r); } return out.join('\n'); }
function logout(N, d) {
  setMode(d, 'user'); d.cur = null;
  const go = () => {
    const ban = (d.banner ? d.banner + '\n' : '') + (d.plus && d.plus.bl ? d.plus.bl + '\n' : '');
    if (d.con.login === 'local' && Object.keys(d.users).length) { const askU = () => ({ prompt: 'Username: ', fn: u => { d.pend = { prompt: 'Password: ', secret: true, fn: pw => { if (d.users[u] && pwOk(d.users[u].pw, pw)) { d.pend = null; if (d.users[u].priv === 15) setMode(d, 'priv'); return { out: '' }; } d.pend = askU(); return { out: '% Login invalid\n' }; } }; return { out: '' }; } }); d.pend = askU(); return { out: ban + '\nUser Access Verification\n' }; }
    if (d.con.login && d.con.pw) { let tries = 0; const ask = () => ({ prompt: 'Password: ', secret: true, fn: pw => { if (pwOk(d.con.pw, pw)) { d.pend = null; return { out: '' }; } if (++tries >= 3) { d.pend = { prompt: '', fn: () => ({ out: '' }) }; return { out: '% Bad passwords' }; } d.pend = ask(); return { out: '' }; } }); d.pend = ask(); return { out: ban + '\nUser Access Verification\n' }; }
    return { out: ban };
  };
  d.pend = { prompt: '', fn: go };
  return { out: `\n${d.hostname} con0 is now available\n\n\n\n\n\nPress RETURN to get started.` };
}
function confirm(d, msg, then) { d.pend = { prompt: msg, fn: a => (/^\s*(y|yes|o|oui)?\s*$/i.test(a) ? then() : { out: '%Aborted' }) }; return { out: '' }; }
function doSave(d) { d.startup = snap(d); d.seen.saved = true; return 'Building configuration...\n[OK]'; }
function encPw(s) { let h = 0x1f; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ('0822' + h.toString(16).toUpperCase().padStart(8, '0') + (s.length * 7).toString(16).toUpperCase()).slice(0, 4 + s.length * 2); }
/* Un mot de passe déjà chiffré (« secret 5 … », « password 7 … ») est gardé tel quel : le simulateur ne le déchiffre pas. */
const CH5 = '\u0001' + '5 ', CH7 = '\u0001' + '7 ', dejaCh = p => typeof p === 'string' && p[0] === '\u0001';
const pwOk = (p, x) => p === x || (p === CH5 + secretHash(x)) || (p === CH7 + encPw(x));
const pSec = p => dejaCh(p) ? p.slice(1) : '5 ' + secretHash(p), pPwd = (d, p) => dejaCh(p) ? p.slice(1) : d.pwenc ? '7 ' + encPw(p) : p;
function secretHash(s) { let h = 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return '$1$mERr$' + h.toString(36).padStart(7, 'x') + 'Qb5LzN9Xm0'; }

/* --- Mode utilisateur / privilégié --- */
add('user', 'enable', (N, d) => {
  if (d.secret || d.enpw) { let tries = 0; const ask = () => ({ prompt: 'Password: ', secret: true, fn: pw => { if (pwOk(d.secret || d.enpw, pw)) { setMode(d, 'priv'); return { out: '' }; } if (++tries >= 3) return { out: '% Bad secrets\n' }; d.pend = ask(); return { out: '' }; } }); d.pend = ask(); return { out: '' }; }
  setMode(d, 'priv'); return '';
});
add('user priv', 'exit', (N, d) => logout(N, d)); add('user priv', 'logout', (N, d) => logout(N, d));
add('priv', 'disable', (N, d) => { setMode(d, 'user'); return ''; });
add('priv', 'configure terminal', (N, d) => { setMode(d, 'conf'); return 'Enter configuration commands, one per line.  End with CNTL/Z.'; });
const MOIS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dateIos = t => { const x = new Date(t), h = x.getHours(), z = v => String(v).padStart(2, '0'); return `${MOIS[x.getMonth()]} ${z(x.getDate())} ${x.getFullYear()} ${z(h % 12 || 12)}:${z(x.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`; };
const SHOWS = [
  ['show running-config', (N, d) => runCfg(N, d)],
  ['show startup-config', (N, d) => { if (!d.startup) return 'startup-config is not present'; const S = JSON.parse(d.startup); return runCfg(N, Object.assign({}, d, Object.fromEntries(CFG.map((k, i) => [k, S[i]])), { iprt: !!S[CFG.length], plus: S[CFG.length + 1] }), true); }],
  ['show ip interface brief', (N, d) => sipib(N, d)],
  ['show ip route', (N, d) => isRt(d) ? sir(N, d) : (d.gw != null ? 'Default gateway is ' + n2ip(d.gw) + '\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty' : 'Default gateway is not set\n\nHost               Gateway           Last Use    Total Uses  Interface\nICMP redirect cache is empty')],
  ['show vlan brief', (N, d) => svb(N, d), 'switch'], ['show vlan', (N, d) => svb(N, d), 'switch'],
  ['show interfaces trunk', (N, d) => sit(N, d), 'switch'],
  ['show ip protocols', (N, d) => sip(N, d), 'router'],
  ['show version', (N, d) => d.kind === 'router' ? `Cisco IOS Software, C1900 Software (C1900-UNIVERSALK9-M), Version 15.1(4)M4, RELEASE SOFTWARE (fc2)\nTechnical Support: http://www.cisco.com/techsupport\n\nROM: System Bootstrap, Version 15.1(4)M4, RELEASE SOFTWARE (fc1)\n\n${d.hostname} uptime is 1 hour, 12 minutes\nSystem image file is "flash0:c1900-universalk9-mz.SPA.151-4.M4.bin"\n\nCisco CISCO1941/K9 (revision 1.0) with 491520K/32768K bytes of memory.\n2 Gigabit Ethernet interfaces\n2 Low-speed serial(sync/async) network interface(s)\n255K bytes of non-volatile configuration memory.\n249856K bytes of ATA System CompactFlash 0 (Read/Write)\n\nConfiguration register is 0x2102` : `Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.0(2)SE4, RELEASE SOFTWARE (fc1)\n\nROM: Bootstrap program is C2960 boot loader\n\n${d.hostname} uptime is 1 hour, 12 minutes\nSystem image file is "flash:c2960-lanbasek9-mz.150-2.SE4.bin"\n\ncisco WS-C2960-24TT-L (PowerPC405) processor with 65536K bytes of memory.\n24 FastEthernet interfaces\n2 Gigabit Ethernet interfaces\n64K bytes of flash-simulated non-volatile configuration memory.\n\nConfiguration register is 0xF`],
  ['show history', (N, d) => (d.hist || []).slice(-10).map(h => '  ' + h).join('\n')],
  ['show ip ospf neighbor', (N, d) => soN(N, d), 'router'],
  ['show ip eigrp neighbors', (N, d) => seN(N, d), 'router'],
  ['show standby', (N, d) => sStandby(N, d), 'router'], ['show standby brief', (N, d) => sStandbyB(N, d), 'router'],
  ['show glbp', (N, d) => sGlbp(N, d), 'router'], ['show glbp brief', (N, d) => sGlbpB(N, d), 'router'],
  ['show ip route eigrp', (N, d) => sir(N, d, r => r.code[0] === 'D'), 'router'],
  ['show ip route ospf', (N, d) => sir(N, d, r => r.code[0] === 'O'), 'router'], ['show ip route rip', (N, d) => sir(N, d, r => r.code[0] === 'R'), 'router'],
  ['show ip route static', (N, d) => sir(N, d, r => r.code === 'S'), 'router'],
  ['show ip route connected', (N, d) => sir(N, d, r => r.code === 'C' || r.code === 'L'), 'router'],
  ['show ip dhcp binding', (N, d) => 'Bindings from all pools not associated with VRF:\nIP address          Client-ID/              Lease expiration        Type\n                    Hardware address/\n                    User name\n' + (d.leases || []).map(l => n2ip(l.ip).padEnd(20) + ('01' + l.mac.replace(/\./g, '')).replace(/(.{4})(?!$)/g, '$1.').padEnd(24) + dateIos((l.t || Date.now()) + (l.j || 1) * 864e5 + (d.clkOff || 0)).padEnd(24) + 'Automatic').join('\n'), 'router'],
  ['show ip dhcp pool', (N, d) => Object.entries(d.dhcp.pools).map(([n, p]) => { const k = (d.leases || []).filter(l => p.net != null && netOf(l.ip, p.mask) === p.net), T = p.net != null ? 2 ** (32 - plen(p.mask)) - 2 : 0; return `Pool ${n} :\n Utilization mark (high/low)    : 100 / 0\n Subnet size (first/next)       : 0 / 0\n Total addresses                : ${T}\n Leased addresses               : ${k.length}\n Pending event                  : none\n` + (p.net == null ? ' 0 subnet is currently in the pool :' : ` 1 subnet is currently in the pool :\n Current index        IP address range                    Leased addresses\n ${n2ip(k.length ? Math.max(...k.map(l => l.ip)) + 1 : p.net + 1).padEnd(21)}${n2ip(p.net + 1).padEnd(17)}- ${n2ip(p.net + T).padEnd(18)}${k.length}`); }).join('\n\n'), 'router'],
  ['show ip ssh', (N, d) => d.rsa ? `SSH Enabled - version ${d.ssh.v === 2 ? '2.0' : '1.99'}\nAuthentication timeout: 120 secs; Authentication retries: 3` : 'SSH Disabled - version 1.99\n%Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).'],
  ['show users', (N, d) => '    Line       User       Host(s)              Idle       Location\n*  0 con 0                idle                 00:00:00\n' + Object.values(N.devs).filter(x => x.remote === d.id).map((x, k) => `   ${2 + k} vty ${k}     ${x.ruser || ''}`.padEnd(32) + 'idle                 00:00:05 ' + (x.kind === 'pc' ? n2ip(x.ip) : x.hostname)).join('\n')],
  ['show cdp neighbors', (N, d) => sCdp(N, d)],
  ['show mac address-table', (N, d) => sMac(N, d), 'switch'],
  ['show interfaces status', (N, d) => sIfSt(N, d), 'switch'],
  ['show port-security', (N, d) => 'Secure Port  MaxSecureAddr  CurrentAddr  SecurityViolation  Security Action\n                (Count)       (Count)          (Count)\n---------------------------------------------------------------------------\n' + Object.keys(d.ifs).filter(n => d.ifs[n].ps && d.ifs[n].ps.on).sort(ifSort).map(n => { const p = d.ifs[n].ps; return shortIf(n).padEnd(13) + String(p.max).padStart(9) + String(SEC.secu(d, n).length).padStart(14) + String(SEC.nbViol(d, n)).padStart(17) + '         ' + p.viol[0].toUpperCase() + p.viol.slice(1); }).join('\n'), 'switch'],
  ['show spanning-tree', (N, d) => sStp(N, d), 'switch'],
  ['show etherchannel summary', (N, d) => sEth(N, d), 'switch'],
  ['show access-lists', (N, d) => sAcl(N, d)],
  ['show ip nat translations', (N, d) => sNat(N, d), 'router'],
];
for (const [p, f, k] of SHOWS) { add(p === 'show users' ? 'user priv' : 'priv', p, (N, d) => { d.seen[p] = true; return f(N, d); }, k); }
add('priv', 'show controllers IF', (N, d, [n]) => { const pf = parseIf(n); const nm = pf && pf.base; const i = nm && d.ifs[nm]; if (!i || !nm.startsWith('Serial')) return '% Invalid input detected at \'^\' marker.'; d.seen['show controllers'] = true;
  const l = N.links.find(([a, ia, b, ib]) => (a === d.id && ia === nm) || (b === d.id && ib === nm)); if (!l) return `Interface ${nm}\nHardware is GT96K\nNo serial cable attached`;
  const dce = l[0] === d.id; return `Interface ${nm}\nHardware is GT96K\n${dce ? 'DCE' : 'DTE'} V.35, ${dce ? (i.clock ? 'clock rate ' + i.clock : 'no clock') : 'clocks stopped (l\'horloge vient du côté DCE)'}`; }, 'router');
add('priv', 'show port-security interface IF', (N, d, [n]) => { const pf = parseIf(n); const nm = pf && pf.base; const i = nm && d.ifs[nm]; if (!i) return '% Invalid input detected at \'^\' marker.'; d.seen['show port-security interface'] = true; return SEC.port(N, d, nm); }, 'switch');
add('priv', 'show spanning-tree vlan N', (N, d, [v]) => { d.seen['show spanning-tree'] = true; return sStp(N, d, +v); }, 'switch');
for (const [p, f, k] of SHOWS.filter(s => /ip interface brief|version|history/.test(s[0]))) add('user', p, (N, d) => { d.seen[p] = true; return f(N, d); }, k);
/* --- Commandes courantes : interfaces, table ARP, horloge, traceroute (compteurs de trafic à 0 : pas de trafic simulé) --- */
function sIf1(N, d, n) { const i = d.ifs[n]; if (!i) return null; const [a, l] = ifStatus(N, d.id, n); const mac = macOf(d.id + ':' + n), ser = n.startsWith('Serial'), lo = n.startsWith('Loopback'), tu = n.startsWith('Tunnel'), vl = n.startsWith('Vlan');
  const [bw, dly0] = ifBwDly(n, i);
  const L = [`${n} is ${a}, line protocol is ${l}${isSwPort(d, n) ? (l === 'up' ? ' (connected)' : i.shut ? ' (disabled)' : enErr(d, n) ? ' (err-disabled)' : ' (notconnect)') : ''}`, `  Hardware is ${ser ? 'GT96K Serial' : lo ? 'Loopback' : tu ? 'Tunnel' : vl ? 'EtherSVI' : n.startsWith('Fast') ? 'Fast Ethernet' : 'CN Gigabit Ethernet'}${ser || lo || tu ? '' : `, address is ${mac} (bia ${mac})`}`];
  if (i.desc) L.push(`  Description: ${i.desc}`); if (i.ip != null) L.push(`  Internet address is ${n2ip(i.ip)}/${plen(i.mask)}`);
  L.push(`  MTU ${tu ? i.tun.m === 'ipsec' ? 17878 : 17916 : 1500} bytes, BW ${bw} Kbit/sec, DLY ${dly0} usec,`, '     reliability 255/255, txload 1/255, rxload 1/255', `  Encapsulation ${ser ? 'HDLC' : tu ? 'TUNNEL' : i.encap != null ? '802.1Q Virtual LAN, Vlan ID  ' + i.encap : 'ARPA'}, loopback not set`);
  if (tu) L.push(...VPN.dit(N, d, n));
  if (!ser && !lo && !vl && !tu) L.push(`  ${i.duplex === 'half' ? 'Half' : i.duplex === 'full' || l === 'up' ? 'Full' : 'Auto'}-duplex, ${i.speed ? i.speed + 'Mb/s' : l === 'up' ? (n.startsWith('Fast') ? '100Mb/s' : '1Gbps') : 'Auto-speed'}, media type is RJ45`);
  L.push('  Last input never, output never, output hang never', '  5 minute input rate 0 bits/sec, 0 packets/sec', '  5 minute output rate 0 bits/sec, 0 packets/sec'); return L.join('\n'); }
const physIfs = d => Object.keys(d.ifs).sort(ifSort);
add('priv', 'show interfaces', (N, d) => { d.seen['show interfaces'] = true; return physIfs(d).map(n => sIf1(N, d, n)).join('\n'); });
add('priv', 'show interfaces IF', (N, d, [x]) => { const p = parseIf(x); const n = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!n || !d.ifs[n]) return '                    ^\n% Invalid input detected at \'^\' marker.'; d.seen['show interfaces ' + n] = true; return sIf1(N, d, n); });
add('priv', 'show interfaces description', (N, d) => { d.seen['show interfaces description'] = true; return ['Interface                      Status         Protocol Description', ...physIfs(d).map(n => { const [a, l] = ifStatus(N, d.id, n); return shortIf(n).padEnd(31) + (a === 'administratively down' ? 'admin down' : a).padEnd(15) + l.padEnd(9) + (d.ifs[n].desc || ''); })].join('\n'); });
add('priv', 'show interfaces IF switchport', (N, d, [x]) => { const p = parseIf(x); const n = p && p.base, i = n && d.ifs[n]; if (!i || !isSwPort(d, n)) return '% Invalid input detected at \'^\' marker.'; d.seen['show interfaces switchport'] = true;
  const tr = i.mode === 'trunk', up = ifStatus(N, d.id, n)[1] === 'up', vn = v => `${v} (${d.vlans[v] || (v === 1 ? 'default' : 'Inactive')})`;
  return [`Name: ${shortIf(n)}`, 'Switchport: Enabled', `Administrative Mode: ${tr ? 'trunk' : i.mset ? 'static access' : 'dynamic auto'}`, `Operational Mode: ${!up ? 'down' : tr ? 'trunk' : 'static access'}`, 'Administrative Trunking Encapsulation: dot1q', `Operational Trunking Encapsulation: ${tr && up ? 'dot1q' : 'native'}`, `Negotiation of Trunking: ${i.nonego ? 'Off' : tr ? 'On' : 'Off'}`, `Access Mode VLAN: ${vn(i.vlan)}`, `Trunking Native Mode VLAN: ${vn(i.native)}`, `Voice VLAN: ${i.voice || 'none'}`, `Trunking VLANs Enabled: ${i.allowed ? fmtVlist(i.allowed) : 'ALL'}`, 'Pruning VLANs Enabled: 2-1001', 'Protected: false', 'Unknown unicast blocked: disabled', 'Unknown multicast blocked: disabled'].join('\n'); }, 'switch');
add('priv', 'show vlan id N', (N, d, [v]) => { v = +v; if (!d.vlans[v]) return `VLAN id ${v} not found in current VLAN database`; d.seen['show vlan brief'] = true; const L = svb(N, d).split('\n'); const k = L.findIndex(x => new RegExp('^' + v + '\\s').test(x)); const O = L.slice(0, 2); if (k >= 0) { O.push(L[k]); for (let j = k + 1; j < L.length && /^\s/.test(L[j]); j++) O.push(L[j]); } return O.join('\n'); }, 'switch');
add('priv', 'show mac address-table dynamic', (N, d) => { d.seen['show mac address-table'] = true; return sMac(N, d).split('\n').filter(x => !/STATIC/.test(x)).join('\n'); }, 'switch');
add('priv', 'show running-config interface IF', (N, d, [x]) => { const p = parseIf(x); const n = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!n || !d.ifs[n]) return '% Invalid input detected at \'^\' marker.'; d.seen['show running-config'] = true;
  const L = runCfg(N, d).split('\n'), k = L.indexOf('interface ' + n); const B = []; if (k >= 0) { B.push(L[k]); for (let j = k + 1; j < L.length && L[j] !== '!'; j++) B.push(L[j]); }
  return ['Building configuration...', '', `Current configuration : ${B.join('\n').length + 6} bytes`, '!', ...B, 'end'].join('\n'); });
/* L'heure affichée par l'appareil, avec son fuseau (UTC d'origine). Les getters locaux de cette date (getHours…) la donnent. */
const clockNow = d => { const u = new Date(Date.now() + (d.clkOff || 0) + ADM.zone(d) * 6e4); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds(), u.getUTCMilliseconds()); };
add('user priv', 'show clock', (N, d) => { d.seen['show clock'] = true; return ADM.horloge(d); });
add('priv', 'clock set LINE', (N, d, [l]) => { const m = /^(\d{1,2}):(\d{2}):(\d{2})\s+(\d{1,2})\s+([a-z]{3})\w*\s+(\d{4})$/i.exec(l.trim()) || /^(\d{1,2}):(\d{2}):(\d{2})\s+([a-z]{3})\w*\s+(\d{1,2})\s+(\d{4})$/i.exec(l.trim());
  if (!m) return '% Incomplete command.'; const mi = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], a = /^\d/.test(m[4]) ? [m[4], m[5]] : [m[5], m[4]], mo = mi.indexOf(a[1].toLowerCase()); if (mo < 0) return '% Invalid input detected at \'^\' marker.';
  ADM.regleHeure(d, Date.UTC(+m[6], mo, +a[0], +m[1], +m[2], +m[3])); return ''; });
add('priv', 'show flash', (N, d) => d.kind === 'router' ? 'System flash directory:\nFile  Length   Name/status\n  3   33591768 c1900-universalk9-mz.SPA.151-4.M4.bin\n  2   28282    sigdef-category.xml\n  1   227537   sigdef-default.xml\n[33847587 bytes used, 221896413 available, 255744000 total]\n249856K bytes of processor board System flash (Read/Write)' : 'Directory of flash:/\n\n    1  -rw-     4670455          <no date>  2960-lanbasek9-mz.150-2.SE4.bin\n\n64016384 bytes total (59345929 bytes free)');
/* Table ARP : comme en vrai, un voisin n'y est qu'après un échange avec lui (ping, traceroute). L'âge n'est pas simulé : 0. */
function arpNote(N, tr) { for (const h of tr || []) { const f = N.devs[h.from], t = N.devs[h.to]; if (!f || !t) continue;
  const nic = (dev, k) => { const n = k.slice(dev.id.length + 1).replace(/^v(?=\d)/, 'Vlan'); return dev.kind === 'pc' ? [dev.ip, dev.mac] : [dev.ifs[n] && dev.ifs[n].ip, macOf(dev.id + ':' + n)]; };
  const [fi, fm] = nic(f, h.fk), [, tm] = nic(t, h.tk);
  if (f.kind !== 'pc') (f.arpc = f.arpc || {})[h.nh] = tm;
  if (t.kind !== 'pc' && fi != null) (t.arpc = t.arpc || {})[fi] = fm; } }
function sArp(N, d) { const L = ['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'];
  for (const n of physIfs(d)) { const i = d.ifs[n]; if (i.ip == null || n.startsWith('Serial') || n.startsWith('Loopback') || n.startsWith('Tunnel') || ifStatus(N, d.id, n)[1] !== 'up') continue;
    L.push(`Internet  ${n2ip(i.ip).padEnd(17)}-         ${macOf(d.id + ':' + n)}  ARPA   ${n}`);
    for (const [ip, mac] of Object.entries(d.arpc || {})) if (+ip !== i.ip && netOf(+ip, i.mask) === netOf(i.ip, i.mask)) L.push(`Internet  ${n2ip(+ip).padEnd(17)}0         ${mac}  ARPA   ${n}`); }
  return L.join('\n'); }
add('user priv', 'show ip arp', (N, d) => { d.seen['show ip arp'] = true; return sArp(N, d); }, 'router'); add('user priv', 'show arp', (N, d) => { d.seen['show ip arp'] = true; return sArp(N, d); });
add('priv', 'traceroute A.B.C.D', (N, d, [ip]) => { const r = ping(N, d.id, ip, { record: true }); d.seen['traceroute ' + ip] = r.ok; const hops = (r.path || []).map(x => typeof x === 'number' ? n2ip(x) : x); if (r.ok && hops[hops.length - 1] !== ip) hops.push(ip);
  const L = hops.map((h, k) => `  ${k + 1} ${h} ${k ? '1 msec 0 msec 1 msec' : '0 msec 0 msec 0 msec'}`); if (!r.ok) for (let k = hops.length; k < hops.length + 3; k++) L.push(`  ${k + 1}  *  *  *`);
  return `Type escape sequence to abort.\nTracing the route to ${ip}\nVRF info: (vrf in name/id, vrf out name/id)\n${L.join('\n')}`; });
add('user priv', 'terminal length N', () => ''); add('user priv', 'terminal no monitor', () => ''); add('priv', 'terminal monitor', () => '');
/* interface : vitesse, duplex, bande passante (gardés et affichés dans show running-config) */
add('if swport ifr', 'speed WORD', (N, d, [v]) => { if (!/^(10|100|1000|auto)$/.test(v)) return '% Invalid input detected at \'^\' marker.'; return forIfs(N, d, i => { i.speed = v === 'auto' ? null : v; }); });
add('if swport ifr', 'duplex WORD', (N, d, [v]) => { if (!/^(full|half|auto)$/.test(v)) return '% Invalid input detected at \'^\' marker.'; return forIfs(N, d, i => { i.duplex = v === 'auto' ? null : v; }); });
add('if subif', 'bandwidth N', (N, d, [v]) => { if (+v < 1 || +v > 10000000) return '% Invalid input detected at \'^\' marker.'; d.ifs[d.cur].bw = +v; return ''; }, 'router');
add('if subif', 'no bandwidth', (N, d) => { d.ifs[d.cur].bw = null; return ''; }, 'router');

add('priv', 'copy running-config startup-config', (N, d) => { d.pend = { prompt: 'Destination filename [startup-config]? ', fn: () => ({ out: doSave(d) }) }; return { out: '' }; });
add('priv', 'write memory', (N, d) => doSave(d)); add('priv', 'write', (N, d) => doSave(d));
add('priv', 'erase startup-config', (N, d) => { d.pend = { prompt: 'Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]', fn: a => (/^\s*(y|yes)?\s*$/i.test(a) ? (d.startup = null, { out: '[OK]\nErase of nvram: complete' }) : { out: '%Aborted' }) }; return { out: '' }; });
add('priv', 'reload', (N, d) => {
  // Comme en vrai, les VLAN d'un switch sont dans vlan.dat : ils restent après un redémarrage, même sans enregistrer
  const boot = () => { const V = d.vlans, eff = d.vdat && d.vdat === JSON.stringify(V); delete d.vdat; loadSnap(d, d.startup); if (d.kind === 'switch' && V) d.vlans = eff ? defaults(d.kind, d.model).vlans : V; d.cur = null; setMode(d, 'user'); d.seen.reload = true; return { out: `\nSystem Bootstrap, Version 15.1(4)M4, RELEASE SOFTWARE (fc1)\nInitializing memory for ECC\n\nReadonly ROMMON initialized\nboot of "flash:..." using boot helper "bootflash:"\n${d.startup ? '' : '\n         --- System Configuration Dialog ---\n\nWould you like to enter the initial configuration dialog? [yes/no]: no\n'}\nPress RETURN to get started!\n` }; };
  const proceed = () => { d.pend = { prompt: 'Proceed with reload? [confirm]', fn: a => (/^\s*(y|yes)?\s*$/i.test(a) ? boot() : { out: '' }) }; return { out: '' }; };
  if (!saved(d)) { d.pend = { prompt: 'System configuration has been modified. Save? [yes/no]: ', fn: a => { if (/^\s*y/i.test(a)) { const o = doSave(d); const r = proceed(); r.out = o; return r; } if (/^\s*n/i.test(a)) return proceed(); return { out: '% Please answer \'yes\' or \'no\'.' }; } }; return { out: '' }; }
  return proceed();
});
/* Comme en vrai : le premier paquet est perdu quand l'adresse MAC du voisin n'est pas encore connue (table ARP), et « U » veut dire qu'un routeur a répondu « injoignable ». */
function pingIos(N, d, ip, src) {
  const C0 = build(N), h = hop(C0, d.id, ip2n(ip)), moi = Object.values(d.ifs).some(i => i.ip === ip2n(ip)), neuf = h && !moi && !/:(Serial|Tunnel)/.test(h.key) && !(d.arpc || {})[h.target];
  const r = ping(N, d.id, ip, { record: true, src }); d.seen['ping ' + ip] = r.ok; d.seen.ping = true;
  const t = r.ok ? (neuf ? '.!!!!' : '!!!!!') : !r.aller && r.at !== d.id && (r.why === 'acl' || r.why === 'drop') ? 'U.U.U' : '.....', n = t.split('!').length - 1;
  return `Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ${ip}, timeout is 2 seconds:\n${src != null ? 'Packet sent with a source address of ' + n2ip(src) + '\n' : ''}${t}\nSuccess rate is ${n * 20} percent (${n}/5)${n ? ', round-trip min/avg/max = 1/1/2 ms' : ''}`;
}
add('user priv', 'ping A.B.C.D', (N, d, [ip]) => pingIos(N, d, ip));

/* --- Configuration globale --- */
add(CFGM, 'exit', (N, d) => { if (d.mode === 'conf') setMode(d, 'priv'); else if (d.mode === 'v2peer') { setMode(d, 'v2ring'); d.cur = d.cur[0]; } else { setMode(d, 'conf'); d.cur = null; } return ''; });
add(CFGM, 'end', (N, d) => { setMode(d, 'priv'); d.cur = null; return ''; });
add(CFGM, 'do LINE', (N, d, [line]) => { const m = d.mode, c = d.cur; d.mode = 'priv'; const r = exec(N, d.id, line); const back = () => { d.mode = m; d.cur = c; }; if (d.pend) { const pf = d.pend.fn; d.pend.fn = a => { const rr = pf(a); if (!d.pend) back(); return rr; }; } else back(); return r; });
add('conf', 'hostname WORD', (N, d, [h]) => { if (!/^[a-z][a-z0-9-]{0,62}$/i.test(h)) return '% Hostname contains one or more illegal characters.'; d.hostname = h; return ''; });
const court = (d, s) => d.minlen && s.length < d.minlen ? `% Password too short - must be at least ${d.minlen} characters. Password not configured.` : '';
add('conf', 'security passwords min-length N', (N, d, [v]) => { if (+v > 16) return '% Invalid input detected at \'^\' marker.'; d.minlen = +v; return ''; });
add('conf', 'login block-for N attempts N within N', (N, d, [a, b, c]) => { d.blockfor = [a, b, c].join(' '); return ''; });
add('line', 'history size N', (N, d, [n]) => { if (+n > 256) return '% Invalid input detected at \'^\' marker.'; d[d.cur].hs = +n; return ''; });
add('conf', 'enable secret WORD', (N, d, [s]) => { const k = court(d, s); if (k) return k; d.secret = s; return ''; });
add('conf', 'enable password WORD', (N, d, [s]) => { const k = court(d, s); if (k) return k; d.enpw = s; return ''; });
add('conf', 'no enable secret', (N, d) => { d.secret = null; return ''; });
add('conf', 'no enable password', (N, d) => { d.enpw = null; return ''; });
add('conf', 'no ip domain-lookup', (N, d) => { d.dl = false; return ''; });
add('conf', 'ip domain-lookup', (N, d) => { d.dl = true; return ''; });
add('conf', 'service password-encryption', (N, d) => { d.pwenc = true; return ''; });
add('conf', 'no service password-encryption', (N, d) => { d.pwenc = false; return ''; });
add('conf', 'banner motd LINE', (N, d, [l]) => { const t = l.trim(); const c = t[0]; const e = t.indexOf(c, 1); d.banner = (e > 0 ? t.slice(1, e) : t.slice(1)).trim(); return ''; });
add('conf', 'no banner motd', (N, d) => { d.banner = null; return ''; });
const cgPorts = (d, g) => Object.keys(d.ifs).filter(n => d.ifs[n].cg && d.ifs[n].cg.n === g).sort(ifSort);
const CGP = { active: 'LACP', passive: 'LACP', desirable: 'PAgP', auto: 'PAgP', on: '-' };
/* Un port est dans l'agrégat si les deux côtés s'entendent : même protocole, un côté qui parle, même mode de port */
function cgOk(N, d, n) {
  const i = d.ifs[n], p = i && i.cg && physUp(N, d.id, n) && linkPeer(N, d.id, n), o = p && N.devs[p[0]], j = o && o.kind === 'switch' && o.ifs[p[1]]; if (!j || !j.cg || i.mode !== j.mode) return false;
  const a = i.cg.mode, b = j.cg.mode; return a === 'on' || b === 'on' ? a === b : CGP[a] === CGP[b] && !(['passive', 'auto'].includes(a) && ['passive', 'auto'].includes(b));
}
function sEth(N, d) {
  const G = [...new Set(Object.values(d.ifs).filter(i => i.cg).map(i => i.cg.n))].sort((a, b) => a - b), L = ['Flags:  D - down        P - bundled in port-channel', '        I - stand-alone s - suspended', '        S - Layer2      U - in use', '', 'Number of channel-groups in use: ' + G.length, 'Number of aggregators:           ' + G.length, '', 'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+-----------------------------------------------'];
  for (const g of G) { const P = cgPorts(d, g), f = n => !physUp(N, d.id, n) ? 'D' : cgOk(N, d, n) ? 'P' : CGP[d.ifs[n].cg.mode] === '-' ? 's' : 'I', u = P.some(n => f(n) === 'P'); L.push(String(g).padEnd(7) + ('Po' + g + '(S' + (u ? 'U' : 'D') + ')').padEnd(16) + CGP[d.ifs[P[0]].cg.mode].padEnd(12) + P.map(n => shortIf(n) + '(' + f(n) + ')').join('  ')); }
  return L.join('\n');
}
/* Spanning-tree d'un VLAN : racine, coût, port racine et ports bloqués ; un agrégat compte pour un seul lien */
/* Un switch où le spanning-tree est arrêté pour ce VLAN laisse passer les messages des autres (guide du Catalyst 2960) :
   avec ses liens, il se comporte comme un simple bout de câble, un « segment ». Une boucle faite seulement de tels switchs n'est coupée par personne. */
const sansStp = (d, v) => !!(d.stp.no && d.stp.no.includes(+v));
function stpV(N, v) {
  const W = Object.values(N.devs).filter(d => d.kind === 'switch' && !d.off && d.vlans && d.vlans[v]), por = (d, n) => isSwPort(d, n) && physUp(N, d.id, n) && (d.ifs[n].mode === 'trunk' ? allowedHas(d.ifs[n].allowed, v) : d.ifs[n].vlan === v);
  const bid = {}, muet = {}, ix = (d, n) => Object.keys(N.devs[d].ifs).indexOf(n), E = new Map(), blk = {}, inc = {}; for (const d of W) if (sansStp(d, v)) muet[d.id] = 1; else bid[d.id] = String((d.stp.prio[v] != null ? d.stp.prio[v] : 32768) + v).padStart(6, '0') + macOf(d.id + ':bridge');
  const la = x => bid[x] || muet[x];
  for (const [a, ia, b, ib] of LK(N)) { if (a === b || !la(a) || !la(b) || !por(N.devs[a], ia) || !por(N.devs[b], ib)) continue; if ((natifs(N, a, ia, b, ib) || []).includes(+v)) { for (const k of [a + ':' + ia, b + ':' + ib]) blk[k] = inc[k] = 1; continue; }
    const k = cgOk(N, N.devs[a], ia) ? a + N.devs[a].ifs[ia].cg.n + b : a + ia, e = E.get(k); if (e) { e.P[a].push(ia); e.P[b].push(ib); } else E.set(k, { a, b, P: { [a]: [ia], [b]: [ib] } }); }
  const L = [...E.values()]; for (const e of L) { const q = e.P[e.a].length, g = [e.a, e.b].every(x => e.P[x].every(n => n.startsWith('Gig'))); e.c = g ? [4, 3][q > 1 ? 1 : 0] : q > 3 ? 8 : [19, 12, 9][q - 1]; for (const x of [e.a, e.b]) e.P[x].sort(ifSort); }
  /* Segments : un lien entre deux switchs qui parlent, ou un groupe de switchs muets avec tous ses liens */
  const P = {}, f = x => { while (P[x]) x = P[x]; return x; }, bou = []; for (const e of L) if (muet[e.a] && muet[e.b]) { const x = f(e.a), y = f(e.b); if (x === y) bou.push(e); else P[x] = y; }
  const Q = []; L.forEach((e, i) => { for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) if (!muet[x]) Q.push({ x, s: muet[y] ? f(y) : '#' + i, n: ix(x, e.P[x][0]), P: e.P[x], c: e.c }); });
  const S0 = {}; for (const q of Q) (S0[q.s] = S0[q.s] || []).push(q);
  const n6 = x => String(x).padStart(6, '0'), R = {}; for (const id of Object.keys(bid).sort((x, y) => bid[x] < bid[y] ? -1 : 1)) {
    if (R[id]) continue; R[id] = { root: id, d: 0, bid };
    for (let ch = true; ch;) { ch = false; for (const q of Q) for (const p of S0[q.s]) { const s = R[p.x], t = R[q.x]; if (p.x === q.x || !s || s.root !== id || q.x === id || (t && t.root !== id)) continue; const k = [n6(s.d + q.c), bid[p.x], n6(p.n), n6(q.n)].join(); if (!t || k < t.k) { R[q.x] = { root: id, d: s.d + q.c, k, rp: q.P, bid }; ch = true; } } }
  }
  for (const k in S0) { const D = S0[k].slice().sort((p, q) => [n6(R[p.x].d) + bid[p.x] + n6(p.n), n6(R[q.x].d) + bid[q.x] + n6(q.n)].reduce((a, b) => a < b ? -1 : 1)); for (const q of D.slice(1)) if (!(R[q.x].rp && R[q.x].rp[0] === q.P[0])) for (const n of q.P) blk[q.x + ':' + n] = 1; }
  return { R, blk, inc, bou };
}
/* VLAN où une boucle tourne : { VLAN : liens qui la ferment } */
function tempetes(N) { const V = new Set(); for (const d of Object.values(N.devs)) if (d.kind === 'switch' && !d.off) for (const v of d.stp.no || []) if (d.vlans[v]) V.add(+v); const o = {}; for (const v of V) { const b = stpV(N, v).bou; if (b.length) o[v] = b; } return o; }
/* VLAN natif différent aux deux bouts d'un trunk : chaque switch reçoit le spanning-tree d'un autre VLAN et bloque les deux VLAN sur ce port (document Cisco 24063). Rend ces deux VLAN. */
function natifs(N, a, ia, b, ib) {
  const x = N.devs[a], y = N.devs[b]; if (x.kind !== 'switch' || y.kind !== 'switch') return null; const i = x.ifs[ia], j = y.ifs[ib];
  if (!i || !j || i.mode !== 'trunk' || j.mode !== 'trunk' || i.routed || j.routed || i.native === j.native) return null; const parle = (d, p) => d.vlans[p.native] && allowedHas(p.allowed, p.native) && !sansStp(d, p.native);
  return parle(x, i) || parle(y, j) ? [i.native, j.native] : null;
}
/* Ports bloqués pour l'affichage du plan : ceux qui ne servent à aucun VLAN où il y a des postes */
function bloques(N) { const S0 = Object.values(N.devs).filter(d => d.kind === 'switch'); if (S0.length < 2) return {}; const V = new Set(), A = new Set(); for (const d of S0) { for (const n in d.ifs) if (isSwPort(d, n) && d.ifs[n].mode === 'access' && physUp(N, d.id, n)) A.add(d.ifs[n].vlan); for (const v in d.vlans) if (+v < 1002) V.add(+v); }
  const B = [...(A.size ? A : V)].slice(0, 16).filter(v => V.has(v)).map(v => stpV(N, v).blk), o = {}; if (B.length) for (const k in B[0]) if (B.every(b => b[k])) o[k] = 1; return o; }
function enterIf(N, d, name) {
  const po = /^po[a-z-]*\s*(\d+)$/i.exec(name); if (po && d.kind === 'switch') { const P = cgPorts(d, +po[1]); if (!P.length) return '% Port-channel' + po[1] + ' : aucun port dans ce groupe. Commence par channel-group sur les ports.'; d.cur = P; setMode(d, 'swport'); return ''; }
  const p = parseIf(name); if (!p) return '% Invalid interface';
  let n = p.base;
  if (p.type === 'Vlan') { if (d.kind !== 'switch') return '% Invalid input detected at \'^\' marker.'; const v = +p.base.slice(4); if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; if (!d.ifs[n]) d.ifs[n] = blankIf(true); d.cur = n; setMode(d, 'svi'); return ''; }
  if (p.type === 'Loopback') { if (d.kind !== 'router' && !isL3(d)) return '% Invalid input detected at \'^\' marker.'; if (!d.ifs[n]) d.ifs[n] = Object.assign(blankIf(false)); d.cur = n; setMode(d, 'if'); return ''; }
  if (p.type === 'Tunnel') { if (d.kind !== 'router' || d.fw || d.role === 'net') return '% Invalid input detected at \'^\' marker.'; if (!d.ifs[n]) d.ifs[n] = Object.assign(blankIf(false), { tun: { m: 'gre' } }); d.cur = n; setMode(d, 'if'); return ''; }
  if (!d.ifs[n]) return '% Invalid input detected at \'^\' marker.';
  if (p.sub != null) { if (d.kind !== 'router') return '% Invalid input detected at \'^\' marker.'; n = n + '.' + p.sub; if (!d.ifs[n]) d.ifs[n] = Object.assign(blankIf(false)); d.cur = n; setMode(d, 'subif'); return ''; }
  d.cur = n; setMode(d, isSwPort(d, n) ? 'swport' : 'if'); return '';
}
add('conf if subif swport svi ifr', 'interface IF', (N, d, [n]) => enterIf(N, d, n));
add('conf if subif swport svi ifr', 'interface port-channel N', (N, d, [n]) => enterIf(N, d, 'po' + n), 'switch');
for (const M of Object.keys(CGP)) add('swport ifr', 'channel-group N mode ' + M, (N, d, [n]) => { n = +n; if (n < 1 || n > 48) return '% Invalid input detected at \'^\' marker.'; const neuf = !cgPorts(d, n).length, K = Object.values(d.ifs).find(i => i.cg && i.cg.n === n && CGP[i.cg.mode] !== CGP[M] && !curIfs(d).some(x => d.ifs[x] === i)); if (K) return 'Command rejected: the channel protocol of the group is already ' + CGP[K.cg.mode]; forIfs(N, d, i => { i.cg = { n, mode: M }; }); return neuf ? 'Creating a port-channel interface Port-channel ' + n : ''; }, 'switch');
add('swport ifr', 'no channel-group', (N, d) => { forIfs(N, d, i => { delete i.cg; }); return ''; }, 'switch');
add('conf if subif swport svi ifr', 'interface range IFR', (N, d, [r]) => {
  const out = [];
  for (const part of r.split(',')) { const m = /^([a-z]*)(\d+)\/(\d+)(?:-(\d+))?$/i.exec(part); if (!m) return '% Invalid interface range'; const p = parseIf((m[1] || 'f') + m[2] + '/' + m[3]); if (!p) return '% Invalid interface range'; const a = +m[3], b = m[4] ? +m[4] : a; for (let k = a; k <= b; k++) { const n = p.type + m[2] + '/' + k; if (!d.ifs[n]) return '% Invalid interface range'; out.push(n); } }
  d.cur = out; setMode(d, 'ifr'); return '';
}, 'switch');
add('conf', 'no interface IF', (N, d, [n]) => { const p = parseIf(n); const name = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!name || !d.ifs[name] || !(p.sub != null || p.type === 'Tunnel' || p.type === 'Vlan' || p.type === 'Loopback')) return '% Invalid input detected at \'^\' marker.'; delete d.ifs[name]; return ''; });
const memeRt = (x, r) => x.net === r.net && x.mask === r.mask && x.nh === r.nh && x.ifn === r.ifn;
function parseRoute(args) { const [a, m, nh] = args; const net = ip2n(a), mask = ip2n(m); if (plen(mask) < 0) return { err: '%Inconsistent address and mask' }; if (netOf(net, mask) !== net) return { err: '%Inconsistent address and mask' }; const r = { net, mask }; if (nh != null) { if (ip2n(nh) != null) r.nh = ip2n(nh); else { const p = parseIf(nh); r.ifn = p && (p.sub != null ? p.base + '.' + p.sub : p.base); } } return r; }
function poseRt(N, d, args, nh, ad) { const r = parseRoute(args); if (r.err) return r.err; if (r.ifn && !d.ifs[r.ifn]) return '% Invalid input detected at \'^\' marker.'; if (nh != null) r.nh = ip2n(nh);
  if (r.nh != null && Object.values(d.ifs).some(i => i.ip === r.nh)) return '%Invalid next hop address (it\'s this router)';
  if (ad != null) { if (+ad < 1 || +ad > 255) return '% Invalid input detected at \'^\' marker.'; if (+ad > 1) r.ad = +ad; } d.routes = d.routes.filter(x => !memeRt(x, r)); d.routes.push(r); return ''; }
function oteRt(d, args, nh) { const r = parseRoute(args); if (nh != null) r.nh = ip2n(nh); const b = d.routes.length; d.routes = d.routes.filter(x => !memeRt(x, r)); return b === d.routes.length ? '%No matching route to delete' : ''; }
add('conf', 'ip route A.B.C.D MASK NH', (N, d, a) => poseRt(N, d, a), 'router');
add('conf', 'ip route A.B.C.D MASK NH N', (N, d, a) => poseRt(N, d, a, null, a[3]), 'router');
add('conf', 'ip route A.B.C.D MASK IF A.B.C.D', (N, d, a) => poseRt(N, d, a, a[3]), 'router');
add('conf', 'ip route A.B.C.D MASK IF A.B.C.D N', (N, d, a) => poseRt(N, d, a, a[3], a[4]), 'router');
add('conf', 'no ip route A.B.C.D MASK NH', (N, d, a) => oteRt(d, a), 'router'); add('conf', 'no ip route A.B.C.D MASK NH N', (N, d, a) => oteRt(d, a), 'router');
add('conf', 'no ip route A.B.C.D MASK IF A.B.C.D', (N, d, a) => oteRt(d, a, a[3]), 'router'); add('conf', 'no ip route A.B.C.D MASK IF A.B.C.D N', (N, d, a) => oteRt(d, a, a[3]), 'router');
add('conf', 'no ip route A.B.C.D MASK', (N, d, args) => { const r = parseRoute(args); const before = d.routes.length; d.routes = d.routes.filter(x => !(x.net === r.net && x.mask === r.mask)); return before === d.routes.length ? '%No matching route to delete' : ''; }, 'router');
add('conf', 'ip default-gateway A.B.C.D', (N, d, [g]) => { d.gw = ip2n(g); return ''; }, 'switch');
add('conf', 'no ip default-gateway', (N, d) => { d.gw = null; return ''; }, 'switch');
add('conf vlan', 'vlan N', (N, d, [v]) => { v = +v; if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; if (v >= 1002 && v <= 1005) return `Default VLAN ${v} may not have its name changed.`; if (!d.vlans[v]) d.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); d.cur = v; d.vrange = null; setMode(d, 'vlan'); return ''; }, 'switch');
add('conf vlan', 'vlan VLIST', (N, d, [x]) => { const L = parseVlist(x); if (!L || L.some(v => v >= 1002 && v <= 1005)) return '% Invalid input detected at \'^\' marker.'; for (const v of L) if (!d.vlans[v]) d.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); d.cur = L[0]; d.vrange = L; setMode(d, 'vlan'); return ''; }, 'switch');
add('conf', 'no vlan N', (N, d, [v]) => { v = +v; if (v === 1 || (v >= 1002 && v <= 1005)) return `%Default VLAN ${v} may not be deleted.`; delete d.vlans[v]; return ''; }, 'switch');
add('vlan', 'name WORD', (N, d, [n]) => { if (d.vrange && d.vrange.length > 1) return `(Simulateur : tu viens de créer plusieurs VLAN d’un coup. Donne un nom à un seul à la fois : vlan ${d.vrange[0]}, puis name …)`; d.vlans[d.cur] = n.slice(0, 32); return ''; }, 'switch');
add('conf', 'router rip', (N, d) => { if (!d.rip) d.rip = { v: null, nets: [], noauto: false, passive: [] }; setMode(d, 'router'); return ''; }, 'router');
add('conf', 'no router rip', (N, d) => { d.rip = null; return ''; }, 'router');
add('router', 'version N', (N, d, [v]) => { if (v !== '1' && v !== '2') return '% Invalid input detected at \'^\' marker.'; d.rip.v = +v; return ''; });
add('router', 'no version', (N, d) => { d.rip.v = null; return ''; });
add('router', 'network A.B.C.D', (N, d, [a]) => { const n = ip2n(a); const c = netOf(n, pmask(cfulLen(n))); if (!d.rip.nets.includes(c)) d.rip.nets.push(c); return ''; });
add('router', 'no network A.B.C.D', (N, d, [a]) => { const n = ip2n(a); const c = netOf(n, pmask(cfulLen(n))); d.rip.nets = d.rip.nets.filter(x => x !== c); return ''; });
add('router', 'no auto-summary', (N, d) => { d.rip.noauto = true; return ''; });
add('router', 'auto-summary', (N, d) => { d.rip.noauto = false; return ''; });
add('router', 'no passive-interface IF', (N, d, [n]) => { const p = parseIf(n); if (p) d.rip.passive = d.rip.passive.filter(x => x !== p.base); return ''; });
add('router', 'passive-interface IF', (N, d, [n]) => { const p = parseIf(n); if (p && !d.rip.passive.includes(p.base)) d.rip.passive.push(p.base); return ''; });
add('conf', 'line console N', (N, d, [n]) => { if (n !== '0') return '% Invalid input detected at \'^\' marker.'; d.cur = 'con'; setMode(d, 'line'); return ''; });
add('conf', 'line vty N N', (N, d, [a, b]) => { if (+a > +b || +b > 15) return '% Invalid input detected at \'^\' marker.'; d.cur = 'vty'; d.vty.last = +b; setMode(d, 'line'); return ''; });
add('line', 'password WORD', (N, d, [p]) => { const k = court(d, p); if (k) return k; d[d.cur].pw = p; return ''; });
add('line', 'no password', (N, d) => { d[d.cur].pw = null; return ''; });
add('line', 'login', (N, d) => { const l = d[d.cur]; l.login = true; return l.pw ? '' : '% Login disabled on line, until \'password\' is set'; });
add('line', 'no login', (N, d) => { d[d.cur].login = false; return ''; });
add('line', 'logging synchronous', (N, d) => { d[d.cur].sync = true; return ''; });
add('line', 'no logging synchronous', (N, d) => { d[d.cur].sync = false; return ''; });
add('line', 'exec-timeout N N', (N, d, [a, b]) => { d[d.cur].et = +a + ' ' + +b; return ''; }); add('line', 'exec-timeout N', (N, d, [a]) => { d[d.cur].et = +a + ' 0'; return ''; }); add('line', 'no exec-timeout', (N, d) => { d[d.cur].et = '0 0'; return ''; });

/* --- OSPF --- */
add('conf', 'router ospf N', (N, d, [p]) => { if (!d.ospf || d.ospf.pid !== +p) d.ospf = { pid: +p, rid: null, nets: [], passive: [], dio: false }; setMode(d, 'ospf'); return ''; }, 'router');
add('conf', 'no router ospf N', (N, d) => { d.ospf = null; return ''; }, 'router');
add('ospf', 'network A.B.C.D A.B.C.D area N', (N, d, [a, w, ar]) => { const n = { a: (ip2n(a) & ~ip2n(w)) >>> 0, w: ip2n(w), area: +ar }; if (!d.ospf.nets.some(x => x.a === n.a && x.w === n.w)) d.ospf.nets.push(n); return ''; });
add('ospf', 'no network A.B.C.D A.B.C.D area N', (N, d, [a, w]) => { const na = (ip2n(a) & ~ip2n(w)) >>> 0; d.ospf.nets = d.ospf.nets.filter(x => !(x.a === na && x.w === ip2n(w))); return ''; });
add('ospf', 'router-id A.B.C.D', (N, d, [r]) => { const v = ip2n(r), autre = Object.values(N.devs).find(x => x !== d && x.ospf && x.ospf.rid === v); const vu = (build(N).ospf.nb[d.id] || []).length; d.ospf.rid = v; return (vu ? 'Reload or use "clear ip ospf process" command, for this to take effect' : '') + (autre ? `${vu ? '\n' : ''}(Simulateur : ${autre.hostname} utilise déjà ce router-id. Deux routeurs avec le même router-id ne deviennent pas voisins.)` : ''); });
add('ospf', 'passive-interface IF', (N, d, [n]) => { const p = parseIf(n); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!nm || !d.ifs[nm]) return '% Invalid input detected at \'^\' marker.'; if (d.ospf.pdef) d.ospf.act = (d.ospf.act || []).filter(x => x !== nm); else if (!d.ospf.passive.includes(nm)) d.ospf.passive.push(nm); return ''; });
add('ospf', 'passive-interface default', (N, d) => { d.ospf.pdef = 1; d.ospf.act = []; d.ospf.passive = []; return ''; });
add('ospf', 'no passive-interface default', (N, d) => { delete d.ospf.pdef; delete d.ospf.act; return ''; });
add('ospf', 'no passive-interface IF', (N, d, [n]) => { const p = parseIf(n); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (d.ospf.pdef && nm && d.ifs[nm] && !(d.ospf.act || []).includes(nm)) (d.ospf.act = d.ospf.act || []).push(nm); d.ospf.passive = d.ospf.passive.filter(x => x !== nm); return ''; });
add('ospf', 'default-information originate', (N, d) => { d.ospf.dio = true; return ''; });
add('ospf', 'no default-information originate', (N, d) => { d.ospf.dio = false; return ''; });
add('ospf', 'auto-cost reference-bandwidth N', (N, d, [v]) => { if (+v < 1 || +v > 4294967) return '% Invalid input detected at \'^\' marker.'; if (+v === 100) delete d.ospf.ref; else d.ospf.ref = +v; return '% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.'; });
add('ospf', 'no auto-cost reference-bandwidth', (N, d) => { delete d.ospf.ref; return ''; });
add('if subif', 'ip ospf cost N', (N, d, [c]) => { d.ifs[d.cur].cost = +c; return ''; });
add('if subif', 'no ip ospf cost', (N, d) => { d.ifs[d.cur].cost = null; return ''; });
/* --- HSRP et GLBP (sur l'interface côté LAN) --- */
function fhCfg(d, proto, g, create) { const i = d.ifs[d.cur]; if (!i[proto]) { if (!create) return null; i[proto] = {}; } if (!i[proto][g]) { if (!create) return null; i[proto][g] = { ip: null, prio: null, pre: false, lb: null }; } return i[proto][g]; }
function fhIp(d, proto, g, a) { const i = d.ifs[d.cur], v = ip2n(a); if (+g < 0 || +g > (proto === 'hsrp' ? (i.hv === 2 ? 4095 : 255) : 1023)) return '% Invalid input detected at \'^\' marker.';
  if (i.ip == null) return `% ${proto === 'hsrp' ? 'HSRP' : 'GLBP'}: ${d.cur} : configure d'abord l'adresse IP de l'interface (ip address).`;
  if (netOf(v, i.mask) !== netOf(i.ip, i.mask)) return proto === 'hsrp' ? `% Warning: address is not within a subnet on this interface` : `% GLBP: ${a} is not in the subnet of interface ${d.cur}`;
  if (v === i.ip) return `% address ${a} in group ${g} is the interface address`;
  fhCfg(d, proto, +g, true).ip = v; return ''; }
add('if subif', 'standby N ip A.B.C.D', (N, d, [g, a]) => fhIp(d, 'hsrp', g, a), 'router');
add('if subif', 'standby ip A.B.C.D', (N, d, [a]) => fhIp(d, 'hsrp', '0', a), 'router');
add('if subif', 'standby N priority N', (N, d, [g, p]) => { if (+p > 255) return '% Invalid input detected at \'^\' marker.'; fhCfg(d, 'hsrp', +g, true).prio = +p; return ''; }, 'router');
add('if subif', 'standby N preempt', (N, d, [g]) => { fhCfg(d, 'hsrp', +g, true).pre = true; return ''; }, 'router');
add('if subif', 'no standby N preempt', (N, d, [g]) => { const c = fhCfg(d, 'hsrp', +g); if (c) c.pre = false; return ''; }, 'router');
add('if subif', 'no standby N priority', (N, d, [g]) => { const c = fhCfg(d, 'hsrp', +g); if (c) c.prio = null; return ''; }, 'router');
add('if subif', 'no standby N', (N, d, [g]) => { const i = d.ifs[d.cur]; if (i.hsrp) { delete i.hsrp[+g]; if (!Object.keys(i.hsrp).length) i.hsrp = null; } return ''; }, 'router');
add('if subif', 'no standby', (N, d) => { d.ifs[d.cur].hsrp = null; return ''; }, 'router');
add('if subif', 'glbp N ip A.B.C.D', (N, d, [g, a]) => fhIp(d, 'glbp', g, a), 'router');
add('if subif', 'glbp N priority N', (N, d, [g, p]) => { if (+p < 1 || +p > 255) return '% Invalid input detected at \'^\' marker.'; fhCfg(d, 'glbp', +g, true).prio = +p; return ''; }, 'router');
add('if subif', 'glbp N preempt', (N, d, [g]) => { fhCfg(d, 'glbp', +g, true).pre = true; return ''; }, 'router');
add('if subif', 'no glbp N preempt', (N, d, [g]) => { const c = fhCfg(d, 'glbp', +g); if (c) c.pre = false; return ''; }, 'router');
for (const lb of ['round-robin', 'weighted', 'host-dependent']) add('if subif', 'glbp N load-balancing ' + lb, (N, d, [g]) => { fhCfg(d, 'glbp', +g, true).lb = lb; return ''; }, 'router');
add('if subif', 'no glbp N', (N, d, [g]) => { const i = d.ifs[d.cur]; if (i.glbp) { delete i.glbp[+g]; if (!Object.keys(i.glbp).length) i.glbp = null; } return ''; }, 'router');
/* --- EIGRP --- */
add('conf', 'router eigrp N', (N, d, [a]) => { a = +a; if (a < 1 || a > 65535) return '% Invalid input detected at \'^\' marker.'; if (d.eigrp && d.eigrp.as !== a) return `% Le simulateur ne gère qu'un seul processus EIGRP par routeur : celui de l'AS ${d.eigrp.as} existe déjà.\n  Pour changer de numéro d'AS : no router eigrp ${d.eigrp.as}, puis router eigrp ${a}.`; if (!d.eigrp) d.eigrp = { as: a, nets: [], passive: [], auto: null, redist: false, rid: null }; setMode(d, 'eigrp'); return ''; }, 'router');
add('conf', 'no router eigrp N', (N, d, [a]) => { if (!d.eigrp || d.eigrp.as !== +a) return '% EIGRP: AS ' + a + ' is not configured'; d.eigrp = null; return ''; }, 'router');
function eNet(a, w) {
  const ipn = ip2n(a); if (w == null) { const L = cfulLen(ipn); return { a: netOf(ipn, pmask(L)), w: (~pmask(L)) >>> 0, cls: true }; }
  let wn = ip2n(w), note = '';
  if (!isWild(wn)) { if (plen(wn) < 0) return { err: '% Invalid input detected at \'^\' marker.\n(' + w + ' n\'est ni un masque générique ni un masque de sous-réseau valide.)' }; const ww = (~wn) >>> 0; note = `(Note du simulateur : ${w} est un masque de sous-réseau. IOS le convertit tout seul en masque générique ${n2ip(ww)} = 255.255.255.255 − ${w}.\n Prends l'habitude de taper le masque générique : OSPF et les ACL ne font pas cette conversion.)`; wn = ww; }
  return { a: (ipn & ~wn) >>> 0, w: wn, note };
}
add('eigrp', 'network A.B.C.D', (N, d, [a]) => { const n = eNet(a); if (!d.eigrp.nets.some(x => x.a === n.a && x.w === n.w)) d.eigrp.nets.push(n); return ''; });
add('eigrp', 'network A.B.C.D A.B.C.D', (N, d, [a, w]) => { const n = eNet(a, w); if (n.err) return n.err; if (!d.eigrp.nets.some(x => x.a === n.a && x.w === n.w)) d.eigrp.nets.push({ a: n.a, w: n.w }); return n.note; });
add('eigrp', 'no network A.B.C.D', (N, d, [a]) => { const n = eNet(a); const b = d.eigrp.nets.length; d.eigrp.nets = d.eigrp.nets.filter(x => !(x.a === n.a && x.w === n.w)); return b === d.eigrp.nets.length ? '%EIGRP: Network ' + a + ' not found' : ''; });
add('eigrp', 'no network A.B.C.D A.B.C.D', (N, d, [a, w]) => { const n = eNet(a, w); if (n.err) return n.err; const b = d.eigrp.nets.length; d.eigrp.nets = d.eigrp.nets.filter(x => !(x.a === n.a && x.w === n.w)); return b === d.eigrp.nets.length ? '%EIGRP: Network ' + a + ' not found' : ''; });
add('eigrp', 'no auto-summary', (N, d) => { d.eigrp.auto = false; return ''; });
add('eigrp', 'auto-summary', (N, d) => { d.eigrp.auto = true; return ''; });
add('eigrp', 'redistribute static', (N, d) => { d.eigrp.redist = true; return ''; });
add('eigrp', 'no redistribute static', (N, d) => { d.eigrp.redist = false; return ''; });
add('eigrp', 'eigrp router-id A.B.C.D', (N, d, [r]) => { d.eigrp.rid = ip2n(r); return ''; });
add('eigrp', 'passive-interface IF', (N, d, [n]) => { const p = parseIf(n); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!nm || !d.ifs[nm]) return '% Invalid input detected at \'^\' marker.'; if (!d.eigrp.passive.includes(nm)) d.eigrp.passive.push(nm); return ''; });
add('eigrp', 'no passive-interface IF', (N, d, [n]) => { const p = parseIf(n); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); d.eigrp.passive = d.eigrp.passive.filter(x => x !== nm); return ''; });
/* --- ACL --- */
add('conf', 'access-list N LINE', (N, d, [n, line]) => { if (!isStdNum(n) && !isExtNum(n)) return '% Invalid input detected at \'^\' marker.'; const ext = isExtNum(n); const p = parseRule(ext, line); if (p.err) return p.err; if (!d.acls[n]) d.acls[n] = { ext, rules: [] }; d.acls[n].rules.push(p.remark != null ? { remark: p.remark } : p.r); return ''; });
add('conf', 'no access-list N', (N, d, [n]) => { delete d.acls[n]; return ''; });
add('conf', 'ip access-list standard WORD', (N, d, [n]) => { if (isExtNum(n)) return '% Invalid input detected at \'^\' marker.'; if (!d.acls[n]) d.acls[n] = { ext: false, rules: [], named: !/^\d+$/.test(n) }; d.cur = n; setMode(d, 'acl'); return ''; });
add('conf', 'ip access-list extended WORD', (N, d, [n]) => { if (isStdNum(n)) return '% Invalid input detected at \'^\' marker.'; if (!d.acls[n]) d.acls[n] = { ext: true, rules: [], named: !/^\d+$/.test(n) }; d.cur = n; setMode(d, 'acl'); return ''; });
add('conf', 'no ip access-list standard WORD', (N, d, [n]) => { delete d.acls[n]; return ''; });
add('conf', 'no ip access-list extended WORD', (N, d, [n]) => { delete d.acls[n]; return ''; });
for (const w of ['permit', 'deny', 'remark']) add('acl', w + ' LINE', (N, d, [line]) => { const acl = d.acls[d.cur]; const p = parseRule(acl.ext, w + ' ' + line); if (p.err) return p.err; acl.rules.push(p.remark != null ? { remark: p.remark } : p.r); return ''; });
/* Numéro des lignes d'une ACL : 10, 20, 30… sauf si l'élève en a choisi un. r.n n'existe que dans ce cas. */
const numAcl = a => { let k = 0; return a.rules.map(r => r.remark != null ? null : k = r.n || k + 10); }, memeR = (a, b) => JSON.stringify({ ...a, n: 0 }) === JSON.stringify({ ...b, n: 0 });
for (const w of ['permit', 'deny']) {
  add('acl', `N ${w} LINE`, (N, d, [n, line]) => { const a = d.acls[d.cur], p = parseRule(a.ext, w + ' ' + line), L = numAcl(a); if (p.err) return p.err; if (+n < 1) return '% Invalid input detected at \'^\' marker.'; if (L.includes(+n)) return '% Duplicate sequence number'; a.rules.forEach((r, i) => { if (L[i] != null) r.n = L[i]; }); const i = a.rules.findIndex(r => r.n > +n); a.rules.splice(i < 0 ? a.rules.length : i, 0, { ...p.r, n: +n }); return ''; });
  add('acl', `no ${w} LINE`, (N, d, [line]) => { const a = d.acls[d.cur], p = parseRule(a.ext, w + ' ' + line); if (p.err) return p.err; const L = numAcl(a), i = a.rules.findIndex(r => r.remark == null && memeR(r, p.r)); if (i >= 0) { a.rules.forEach((r, k) => { if (L[k] != null) r.n = L[k]; }); a.rules.splice(i, 1); } return ''; });
}
add('acl', 'no N', (N, d, [n]) => { const a = d.acls[d.cur], L = numAcl(a), i = L.indexOf(+n); if (i < 0) return '%Error: access list ' + d.cur + ' does not have a sequence number ' + n; a.rules.forEach((r, k) => { if (L[k] != null) r.n = L[k]; }); a.rules.splice(i, 1); return ''; });
add('if subif', 'ip access-group WORD in', (N, d, [n]) => { d.ifs[d.cur].acin = n; return ''; });
add('if subif', 'ip access-group WORD out', (N, d, [n]) => { d.ifs[d.cur].acout = n; return ''; });
add('if subif', 'no ip access-group WORD in', (N, d) => { d.ifs[d.cur].acin = null; return ''; });
add('if subif', 'no ip access-group WORD out', (N, d) => { d.ifs[d.cur].acout = null; return ''; });
/* --- NAT --- */
add('if subif', 'ip nat inside', (N, d) => { d.ifs[d.cur].nat = 'inside'; return ''; });
add('if subif', 'ip nat outside', (N, d) => { d.ifs[d.cur].nat = 'outside'; return ''; });
add('if subif', 'no ip nat inside', (N, d) => { d.ifs[d.cur].nat = null; return ''; });
add('if subif', 'no ip nat outside', (N, d) => { d.ifs[d.cur].nat = null; return ''; });
function natSource(d, line, del) {
  const t = line.trim().split(/\s+/); const lw = t.map(x => x.toLowerCase()); const bad = '% Invalid input detected at \'^\' marker.';
  if (lw[0] === 'static') {
    let st;
    if ((lw[1] === 'tcp' || lw[1] === 'udp') && lw[4] === 'interface') { const l = ip2n(t[2]), p = parseIf(t[5] || ''), nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (l == null || !nm || !d.ifs[nm] || !/^\d+$/.test(t[3] || '') || !/^\d+$/.test(t[6] || '') || t.length !== 7) return bad; st = { proto: lw[1], local: l, lport: +t[3], global: null, gif: nm, gport: +t[6] }; }
    else if (lw[1] === 'tcp' || lw[1] === 'udp') { const l = ip2n(t[2]), g = ip2n(t[4]); if (l == null || g == null || !/^\d+$/.test(t[3] || '') || !/^\d+$/.test(t[5] || '') || t.length !== 6) return bad; st = { proto: lw[1], local: l, lport: +t[3], global: g, gport: +t[5] }; }
    else { const l = ip2n(t[1]), g = ip2n(t[2]); if (l == null || g == null || t.length !== 3) return bad; st = { local: l, global: g }; }
    const same = x => x.local === st.local && x.global === st.global && x.gif === st.gif && x.proto === st.proto && x.lport === st.lport;
    d.nat.statics = d.nat.statics.filter(x => !same(x)); if (!del) d.nat.statics.push(st); return '';
  }
  if (lw[0] === 'list') {
    const acl = t[1]; if (!acl) return '% Incomplete command.'; let r;
    if (lw[2] === 'interface') { const p = parseIf(t[3] || ''); const nm = p && (p.sub != null ? p.base + '.' + p.sub : p.base); if (!nm || !d.ifs[nm]) return bad; r = { acl, ifn: nm, overload: lw[4] === 'overload' }; if (t.length > (r.overload ? 5 : 4)) return bad; }
    else if (lw[2] === 'pool') { if (!t[3]) return '% Incomplete command.'; r = { acl, pool: t[3], overload: lw[4] === 'overload' }; if (t.length > (r.overload ? 5 : 4)) return bad; }
    else return t.length < 3 ? '% Incomplete command.' : bad;
    d.nat.dyn = d.nat.dyn.filter(x => x.acl !== acl); if (!del) d.nat.dyn.push(r); return '';
  }
  return bad;
}
add('conf', 'ip nat inside source LINE', (N, d, [l]) => natSource(d, l, false), 'router');
add('conf', 'no ip nat inside source LINE', (N, d, [l]) => natSource(d, l, true), 'router');
add('conf', 'ip nat pool WORD A.B.C.D A.B.C.D netmask MASK', (N, d, [n, a, b, m]) => { d.nat.pools[n] = { start: ip2n(a), end: ip2n(b), mask: ip2n(m) }; return ''; }, 'router');
add('priv', 'clear ip nat translation *', (N, d) => { d.natx = []; d.seen['clear ip nat translation'] = true; return ''; }, 'router');
/* Les compteurs (extended, Hits, Misses) d'un vrai routeur ne sont pas simulés : ils ne sont pas affichés plutôt qu'inventée. */
add('priv', 'show ip nat statistics', (N, d) => {
  d.seen['show ip nat statistics'] = true;
  const cote = c => { const l = Object.keys(d.ifs).filter(n => d.ifs[n].nat === c); return '  ' + l.join(', '); };
  const dyn = [...new Set((d.natx || []).map(x => x.ig + ' ' + x.il))], nst = d.nat.statics.length;
  const L = ['Total active translations: ' + (nst + dyn.length) + ' (' + nst + ' static, ' + dyn.length + ' dynamic)', 'Outside interfaces:', cote('outside'), 'Inside interfaces:', cote('inside'), 'Dynamic mappings:'];
  d.nat.dyn.forEach((r, k) => {
    L.push('-- Inside Source', '[Id: ' + (k + 1) + '] access-list ' + r.acl + (r.ifn ? ' interface ' + r.ifn : ' pool ' + r.pool) + ' refcount ' + dyn.length);
    const p = r.pool && d.nat.pools[r.pool]; if (!p) return;
    const n = p.end - p.start + 1, u = new Set((d.natx || []).map(x => ip2n(x.ig.split(':')[0])).filter(g => g >= p.start && g <= p.end)).size;
    L.push(' pool ' + r.pool + ': netmask ' + n2ip(p.mask), '\tstart ' + n2ip(p.start) + ' end ' + n2ip(p.end), '\ttype generic, total addresses ' + n + ', allocated ' + u + ' (' + Math.floor(100 * u / n) + '%)');
  });
  return L.join('\n'); }, 'router');
add('conf', 'no ip nat pool WORD', (N, d, [n]) => { delete d.nat.pools[n]; return ''; }, 'router');

/* --- Serveur DHCP du routeur --- */
add('conf', 'ip dhcp excluded-address A.B.C.D', (N, d, [a]) => { d.dhcp.excl.push([ip2n(a), ip2n(a)]); return ''; }, 'router');
add('conf', 'ip dhcp excluded-address A.B.C.D A.B.C.D', (N, d, [a, b]) => { if (ip2n(b) < ip2n(a)) return '% Invalid input detected at \'^\' marker.'; d.dhcp.excl.push([ip2n(a), ip2n(b)]); return ''; }, 'router');
add('conf', 'no ip dhcp excluded-address A.B.C.D A.B.C.D', (N, d, [a, b]) => { d.dhcp.excl = d.dhcp.excl.filter(x => !(x[0] === ip2n(a) && x[1] === ip2n(b))); return ''; }, 'router');
add('conf', 'ip dhcp pool WORD', (N, d, [n]) => { if (!d.dhcp.pools[n]) d.dhcp.pools[n] = { net: null, mask: null, gw: null, dns: null, domain: null, lease: 1 }; d.cur = n; setMode(d, 'dhcp'); return ''; }, 'router');
add('conf', 'no ip dhcp pool WORD', (N, d, [n]) => { delete d.dhcp.pools[n]; return ''; }, 'router');
add('dhcp', 'network A.B.C.D MASK', (N, d, [a, m]) => { const mask = ip2n(m); if (plen(mask) < 0) return '% Invalid input detected at \'^\' marker.'; const p = d.dhcp.pools[d.cur]; p.net = netOf(ip2n(a), mask); p.mask = mask; return ''; });
add('dhcp', 'default-router A.B.C.D', (N, d, [a]) => { d.dhcp.pools[d.cur].gw = ip2n(a); return ''; });
add('dhcp', 'dns-server A.B.C.D', (N, d, [a]) => { d.dhcp.pools[d.cur].dns = ip2n(a); return ''; });
add('dhcp', 'domain-name WORD', (N, d, [n]) => { d.dhcp.pools[d.cur].domain = n; return ''; });
add('dhcp', 'lease N', (N, d, [n]) => { d.dhcp.pools[d.cur].lease = +n; return ''; });
function allocate(N, C, srv, giaddr, pc) {
  const p = Object.values(srv.dhcp.pools).find(x => x.net != null && netOf(giaddr, x.mask) === x.net); if (!p) return null;
  if (!srv.leases) srv.leases = [];
  const mine = srv.leases.find(l => l.mac === pc.mac && netOf(l.ip, p.mask) === p.net); if (mine) return { ip: mine.ip, mask: p.mask, gw: p.gw, dns: p.dns, srv: srv.id };
  const used = new Set([...C.owners.map(o => o.ip), ...srv.leases.map(l => l.ip), ...Object.values(N.devs).filter(x => x.kind === 'pc' && x.ip != null && x !== pc).map(x => x.ip)]);
  const last = (p.net | (~p.mask >>> 0)) >>> 0;
  for (let a = p.net + 1; a < last; a++) { if (srv.kind === 'router' && used.has(a) && !srv.dhcp.excl.some(([x, y]) => a >= x && a <= y) && !srv.leases.some(l => l.ip === a) && !Object.values(srv.ifs).some(i => i.ip === a) && !(srv.conflits || []).some(c => c[0] === a)) (srv.conflits = srv.conflits || []).push([a, Date.now()]); if (used.has(a) || srv.dhcp.excl.some(([x, y]) => a >= x && a <= y)) continue; srv.leases.push({ ip: a, mac: pc.mac, pc: pc.id, t: Date.now(), j: p.lease || 1 }); return { ip: a, mask: p.mask, gw: p.gw, dns: p.dns, srv: srv.id }; }
  return null;
}
const srvDh = r => r.kind === 'router' || isL3(r) || !!r.dhcpOn;
function dhcpRequest(N, pc) {
  delete pc.refus; if (pc.off) return null;
  const C = build(N); const seg = C.find(pc.id + ':nic');
  if (C.tp[seg]) return null;   // une boucle : la demande se perd dans la tempête
  for (const o of C.owners.filter(x => !x.virt && C.find(x.key) === seg)) {
    const r = N.devs[o.dev]; if (r.hote && pont(N)) { const z = SEC.dhcp(N, C, pc, o); if (z.ko) { pc.refus = z.ko; continue; } const l = PONT.bail(N, r, pc); if (l) { z.lie(l); return l; } continue; }
    if (!srvDh(r)) { if (!r.ifs || r.ifs[o.ifn].helper == null) continue; }
    const h = r.ifs ? r.ifs[o.ifn].helper : null, offre = srvDh(r) && Object.values(r.dhcp.pools).some(x => x.net != null && netOf(o.ip, x.mask) === x.net); if (!offre && h == null) continue;
    const z = SEC.dhcp(N, C, pc, o); if (z.ko) { pc.refus = z.ko; continue; }
    let l = offre ? allocate(N, C, r, o.ip, pc) : null; if (l) { z.lie(l); return l; }
    if (h != null) { const so = C.owners.find(x => x.ip === h && !x.virt); if (!so || !srvDh(N.devs[so.dev])) continue; const rp = ping(N, r.id, h); if (!rp.ok || !SEC.relais(N, rp)) continue; l = allocate(N, C, N.devs[so.dev], o.ip, pc); if (l) { z.lie(l); return l; } }
  }
  return null;
}
/* --- Utilisateurs, SSH, Telnet --- */
add('conf', 'ip domain-name WORD', (N, d, [n]) => { d.dom = n; return ''; });
add('conf', 'ip domain name WORD', (N, d, [n]) => { d.dom = n; return ''; });
add('conf', 'username WORD secret WORD', (N, d, [u, p]) => { const k = court(d, p); if (k) return k; d.users[u] = { pw: p, secret: true }; return ''; });
add('conf', 'username WORD password WORD', (N, d, [u, p]) => { const k = court(d, p); if (k) return k; d.users[u] = { pw: p, secret: false }; return ''; });
add('conf', 'no username WORD', (N, d, [u]) => { delete d.users[u]; return ''; });
function genKey(d, bits) {
  if (/^(router|switch)$/i.test(d.hostname)) return '% Please define a hostname other than ' + d.hostname + '.';
  if (!d.dom) return '% Please define a domain-name first.';
  if (bits < 360 || bits > 4096) return '% Invalid input detected at \'^\' marker.';
  d.rsa = bits; return `The name for the keys will be: ${d.hostname}.${d.dom}\n% The key modulus size is ${bits} bits\n% Generating ${bits} bit RSA keys, keys will be non-exportable...[OK]\n*Mar 1 00:12:41.123: %SSH-5-ENABLED: SSH 1.99 has been enabled`;
}
add('conf', 'crypto key generate rsa', (N, d) => { if (/^(router|switch)$/i.test(d.hostname) || !d.dom) return genKey(d, 1024); d.pend = { prompt: 'How many bits in the modulus [512]: ', fn: a => ({ out: genKey(d, /^\s*\d+\s*$/.test(a) ? +a : 512).split('\n').slice(1).join('\n') }) }; return { out: `The name for the keys will be: ${d.hostname}.${d.dom}\nChoose the size of the key modulus in the range of 360 to 4096 for your\n  General Purpose Keys. Choosing a key modulus greater than 512 may take\n  a few minutes.\n` }; });
add('conf', 'crypto key generate rsa modulus N', (N, d, [b]) => genKey(d, +b));
add('conf', 'crypto key generate rsa general-keys modulus N', (N, d, [b]) => genKey(d, +b));
add('conf', 'crypto key zeroize rsa', (N, d) => { d.rsa = null; return '% All keys will be removed.\n% All router certs issued using these keys will also be removed.'; });
add('conf', 'ip ssh version N', (N, d, [v]) => { if (v !== '1' && v !== '2') return '% Invalid input detected at \'^\' marker.'; if (!d.rsa || (v === '2' && d.rsa < 768)) return 'Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).'; d.ssh.v = +v; return ''; });
add('conf', 'ip ssh time-out N', () => '');
add('conf', 'ip ssh authentication-retries N', () => '');
for (const t of ['ssh', 'telnet', 'all', 'none']) add('line', 'transport input ' + t, (N, d) => { d[d.cur].transport = t; return ''; });
add('line', 'transport input telnet ssh', (N, d) => { d[d.cur].transport = 'all'; return ''; });
add('line', 'transport input ssh telnet', (N, d) => { d[d.cur].transport = 'all'; return ''; });
add('line', 'login local', (N, d) => { d[d.cur].login = 'local'; return ''; });
add('line', 'access-class WORD in', (N, d, [n]) => { if (d.cur !== 'vty') return '% Invalid input detected at \'^\' marker.'; d.vty.acl = n; return ''; });
add('line', 'no access-class WORD in', (N, d) => { d.vty.acl = null; return ''; });
/* --- Spanning-tree --- */
add('conf', 'spanning-tree mode pvst', (N, d) => { d.stp.mode = 'pvst'; return ''; }, 'switch');
add('conf', 'spanning-tree mode rapid-pvst', (N, d) => { d.stp.mode = 'rapid-pvst'; return ''; }, 'switch');
add('conf', 'spanning-tree vlan N priority N', (N, d, [v, p]) => { if (+p % 4096 || +p > 61440) return '% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440'; d.stp.prio[v] = +p; return ''; }, 'switch');
add('conf', 'no spanning-tree vlan VLIST', (N, d, [l]) => { const V = parseVlist(l); if (!V) return '% Invalid input detected at \'^\' marker.'; d.stp.no = [...new Set([...(d.stp.no || []), ...V])].sort((a, b) => a - b); return ''; }, 'switch');
add('conf', 'spanning-tree vlan VLIST', (N, d, [l]) => { const V = parseVlist(l); if (!V) return '% Invalid input detected at \'^\' marker.'; const r = (d.stp.no || []).filter(v => !V.includes(v)); if (r.length) d.stp.no = r; else delete d.stp.no; return ''; }, 'switch');
add('conf', 'spanning-tree vlan N root primary', (N, d, [v]) => { d.stp.prio[v] = 24576; return ''; }, 'switch');
add('conf', 'spanning-tree vlan N root secondary', (N, d, [v]) => { d.stp.prio[v] = 28672; return ''; }, 'switch');
/* --- Sécurité des ports --- */
function psOn(N, d, i, n) { if (!i.mset || i.mode !== 'access') return 'Command rejected: ' + n + ' is a dynamic port.'; if (!i.ps) i.ps = { max: 1, sticky: false, viol: 'shutdown', macs: [], count: 0 }; return null; }
function learnSticky(N, d, i, n) { if (!i.ps || !i.ps.sticky) return; const p = linkPeer(N, d.id, n); if (!p) return; const pd = N.devs[p[0]]; const mac = pd.kind === 'pc' ? pd.mac : macOf(p[0] + ':' + p[1]); if (!i.ps.macs.includes(mac) && i.ps.macs.length < i.ps.max) i.ps.macs.push(mac); }
add('swport ifr', 'switchport port-security', (N, d) => forIfs(N, d, (i, n) => { const e = psOn(N, d, i, n); if (e) return e; i.ps.on = true; learnSticky(N, d, i, n); return ''; }));
add('swport ifr', 'no switchport port-security', (N, d) => forIfs(N, d, i => { i.ps = null; return ''; }));
add('swport ifr', 'switchport port-security maximum N', (N, d, [m]) => forIfs(N, d, (i, n) => { const e = psOn(N, d, i, n); if (e) return e; i.ps.max = Math.max(1, +m); return ''; }));
add('swport ifr', 'switchport port-security mac-address sticky', (N, d) => forIfs(N, d, (i, n) => { const e = psOn(N, d, i, n); if (e) return e; i.ps.sticky = true; if (i.ps.on) learnSticky(N, d, i, n); return ''; }));
for (const v of ['shutdown', 'restrict', 'protect']) add('swport ifr', 'switchport port-security violation ' + v, (N, d) => forIfs(N, d, (i, n) => { const e = psOn(N, d, i, n); if (e) return e; i.ps.viol = v; return ''; }));
add('swport ifr', 'spanning-tree bpduguard enable', (N, d) => { forIfs(N, d, i => { i.bpdug = true; delete i.bpno; }); return ''; });

/* --- Interfaces --- */
function setIp(N, d, n, a, m, sec) {
  const i = d.ifs[n]; const ip = ip2n(a), mask = ip2n(m); const l = plen(mask);
  if (l < 0) return `% Bad mask ${hex8(mask)} for address ${a}`;
  if (l < 31 && (netOf(ip, mask) === ip || (ip | (~mask >>> 0)) >>> 0 === ip)) return `% Bad mask /${l} for address ${a}`;
  if (n.includes('.') && i.encap == null) return '% Configuring IP routing on a LAN subinterface is only allowed if that\nsubinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q,\nor ISL vLAN.';
  for (const [o, oi] of Object.entries(d.ifs)) for (const x of [...(oi.ip == null || (o === n && !sec) ? [] : [oi]), ...(oi.sec || [])]) { if (o === n && sec && x.ip === ip) continue; const ml = Math.min(l, plen(x.mask)); if (netOf(ip, pmask(ml)) === netOf(x.ip, pmask(ml))) return `% ${n2ip(netOf(ip, mask))} overlaps with ${o}`; }
  if (sec) { if (i.ip == null) return '% Primary address must be configured first'; i.sec = (i.sec || []).filter(x => x.ip !== ip).concat({ ip, mask }); return ''; }
  i.ip = ip; i.mask = mask; return '';
}
add('if subif svi', 'ip address A.B.C.D MASK', (N, d, [a, m]) => setIp(N, d, d.cur, a, m));
add('if subif svi', 'ip address A.B.C.D MASK secondary', (N, d, [a, m]) => setIp(N, d, d.cur, a, m, true));
add('if subif svi', 'no ip address', (N, d) => { const i = d.ifs[d.cur]; i.ip = i.mask = null; delete i.sec; return ''; });
add('if subif svi', 'no ip address A.B.C.D MASK', (N, d, [a]) => { const i = d.ifs[d.cur]; if (i.ip === ip2n(a)) { if (i.sec) return 'Must delete secondary before deleting primary'; i.ip = i.mask = null; } return ''; });
add('if subif svi', 'no ip address A.B.C.D MASK secondary', (N, d, [a]) => { const i = d.ifs[d.cur], L = (i.sec || []).filter(x => x.ip !== ip2n(a)); if (L.length) i.sec = L; else delete i.sec; return ''; });
add('if subif svi swport ifr', 'shutdown', (N, d) => forIfs(N, d, (i, n) => { const was = ifStatus(N, d.id, n)[1] === 'up'; i.shut = true; if (enErr(d, n)) delete d.sec.err[n]; return `%LINK-5-CHANGED: Interface ${n}, changed state to administratively down` + (was ? `\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to down` : ''); }));
add('if subif svi swport ifr', 'no shutdown', (N, d) => forIfs(N, d, (i, n) => { if (!i.shut) return ''; i.shut = false; const st = ifStatus(N, d.id, n); return `%LINK-3-UPDOWN: Interface ${n}, changed state to ${st[0] === 'up' ? 'up' : 'down'}` + (st[1] === 'up' ? `\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ${n}, changed state to up` : ''); }));
add('if subif svi swport ifr', 'description LINE', (N, d, [t]) => { forIfs(N, d, i => { i.desc = t.trim(); }); return ''; });
add('if subif svi swport ifr', 'no description', (N, d) => { forIfs(N, d, i => { i.desc = ''; }); return ''; });
add('if subif svi', 'ip helper-address A.B.C.D', (N, d, [a]) => { d.ifs[d.cur].helper = ip2n(a); return ''; });
add('if subif svi', 'no ip helper-address', (N, d) => { d.ifs[d.cur].helper = null; return ''; });
const CLOCKS = [1200, 2400, 4800, 9600, 19200, 38400, 56000, 64000, 72000, 125000, 128000, 148000, 250000, 500000, 800000, 1000000, 1300000, 2000000, 4000000];
add('if', 'clock rate N', (N, d, [r]) => { if (!d.cur.startsWith('Serial')) return '% Invalid input detected at \'^\' marker.'; if (isDce(N, d.id, d.cur) === false) return 'This command applies only to DCE interfaces'; if (!CLOCKS.includes(+r)) return '        ^\n% Invalid input detected at \'^\' marker.\n(Valeurs possibles : ' + CLOCKS.join(', ') + ')'; d.ifs[d.cur].clock = +r; return ''; });
add('if', 'no clock rate', (N, d) => { d.ifs[d.cur].clock = null; return ''; });
add('subif', 'encapsulation dot1q N', (N, d, [v]) => { v = +v; if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; d.ifs[d.cur].encap = v; return ''; });
add('swport ifr', 'switchport mode access', (N, d) => { forIfs(N, d, i => { i.mode = 'access'; i.mset = true; }); return ''; });
add('swport ifr', 'switchport mode trunk', (N, d) => { if (isL3(d) && curIfs(d).some(n => !d.ifs[n].tenc)) return 'Command rejected: An interface whose trunk encapsulation is "Auto" can not be configured to "trunk" mode.'; forIfs(N, d, i => { if (i.ps) return; i.mode = 'trunk'; i.mset = true; }); return ''; });
add('swport ifr', 'switchport access vlan N', (N, d, [v]) => { v = +v; if (v < 1 || v > 4094) return '% Invalid input detected at \'^\' marker.'; let msg = ''; if (!d.vlans[v]) { d.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); msg = '% Access VLAN does not exist. Creating vlan ' + v; } forIfs(N, d, i => { i.vlan = v; }); return msg; });
add('swport ifr', 'no switchport access vlan', (N, d) => { forIfs(N, d, i => { i.vlan = 1; }); return ''; });
add('swport ifr', 'switchport trunk native vlan N', (N, d, [v]) => { forIfs(N, d, i => { i.native = +v; }); return ''; });
add('swport ifr', 'switchport trunk allowed vlan VLIST', (N, d, [l]) => { const v = parseVlist(l); forIfs(N, d, i => { i.allowed = v; }); return ''; });
add('swport ifr', 'switchport trunk allowed vlan add VLIST', (N, d, [l]) => { const v = parseVlist(l); forIfs(N, d, i => { if (i.allowed) i.allowed = [...new Set([...i.allowed, ...v])]; }); return ''; });
add('swport ifr', 'switchport trunk allowed vlan all', (N, d) => { forIfs(N, d, i => { i.allowed = null; }); return ''; });
add('swport ifr', 'switchport trunk encapsulation dot1q', (N, d) => { forIfs(N, d, i => { i.tenc = true; }); return ''; });
add('swport ifr', 'switchport nonegotiate', (N, d) => { forIfs(N, d, i => { i.nonego = true; }); return ''; });
add('swport ifr', 'switchport voice vlan N', (N, d, [v]) => { forIfs(N, d, i => { i.voice = +v; }); return ''; });
add('swport ifr', 'spanning-tree portfast', (N, d) => { forIfs(N, d, i => { i.portfast = true; delete i.pfno; }); return '%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION'; });

/* --- Switch de couche 3 (3560) --- */
add('conf', 'ip routing', (N, d) => { d.iprt = true; return ''; }, 'l3');
add('conf', 'no ip routing', (N, d) => { d.iprt = false; return ''; }, 'l3');
add('conf', 'ip routing', () => '', 'router');
add('swport ifr', 'no switchport', (N, d) => { forIfs(N, d, i => { i.routed = true; i.mode = 'access'; i.vlan = 1; i.ps = null; }); if (!Array.isArray(d.cur)) setMode(d, 'if'); return ''; }, 'l3');
add('if', 'switchport', (N, d) => { if (d.cur.startsWith('Loopback')) return '% Invalid input detected at \'^\' marker.'; const i = d.ifs[d.cur]; delete i.routed; i.ip = i.mask = null; setMode(d, 'swport'); return ''; }, 'l3');
for (const c of CMD.if.slice()) if (/^(no )?(standby|ip access-group|ip ospf)\b/.test(c.p.join(' '))) CMD.svi.push(Object.assign({}, c, { kind: 'l3' }));
for (const pr of ['ospf', 'rip', 'eigrp']) for (const c of CMD.conf) if (c.p[0] === 'router' && c.p[1] === pr) { const f = c.fn; c.fn = (N, d, a, r) => isL3(d) && !d.iprt ? 'IP routing not enabled' : f(N, d, a, r); }

/* ---------- Affichages ---------- */
function runCfg(N, d, startup) {
  const L = []; const p = s => L.push(s);
  p(startup ? 'Using 1 bytes' : 'Building configuration...'); p(''); p(startup ? '' : 'Current configuration : 1 bytes'); p('!'); p('version ' + (d.kind === 'router' ? '15.1' : '15.0')); const X = d.plus || {}, GL = X.L || []; for (const l of GL) if (/^(no )?service /.test(l)) p(l);
  ADM.cfg(d, 'service').forEach(p); p(d.pwenc ? 'service password-encryption' : 'no service password-encryption'); if (d.minlen != null) p('security passwords min-length ' + d.minlen); p('!'); p('hostname ' + d.hostname); p('!'); { const h = ADM.cfg(d, 'haut'); h.forEach(p); if (h.length) p('!'); }
  if (d.secret) p('enable secret ' + pSec(d.secret));
  if (d.enpw) p('enable password ' + pPwd(d, d.enpw));
  p('!'); if (!d.dl) { p('no ip domain-lookup'); p('!'); }
  if (d.dom) { p('ip domain-name ' + d.dom); p('!'); } for (const a of X.ns || []) p('ip name-server ' + n2ip(a)); if (X.cdp === 0) p('no cdp run'); if (X.lldp) p('lldp run'); SEC.cfg(d, 'ip').forEach(p); V6.cfg(d, 'haut').forEach(p);
  if (d.dhcp && (d.dhcp.excl.length || Object.keys(d.dhcp.pools).length)) { for (const [a, b] of d.dhcp.excl) p('ip dhcp excluded-address ' + n2ip(a) + (b !== a ? ' ' + n2ip(b) : '')); p('!'); for (const [n, pl] of Object.entries(d.dhcp.pools)) { p('ip dhcp pool ' + n); if (pl.net != null) p(' network ' + n2ip(pl.net) + ' ' + n2ip(pl.mask)); if (pl.gw != null) p(' default-router ' + n2ip(pl.gw)); if (pl.dns != null) p(' dns-server ' + n2ip(pl.dns)); if (pl.domain) p(' domain-name ' + pl.domain); p('!'); } }
  for (const [u, x] of Object.entries(d.users || {})) p('username ' + u + (x.priv != null ? ' privilege ' + x.priv : '') + (x.pw == null ? '' : x.secret ? ' secret ' + pSec(x.pw) : ' password ' + pPwd(d, x.pw)));
  if (d.ssh && d.ssh.v) { p('!'); p('ip ssh version ' + d.ssh.v); }
  if (d.blockfor) { p('!'); p('login block-for ' + d.blockfor.replace(/^(\S+) (\S+) (\S+)$/, '$1 attempts $2 within $3')); }
  if (d.iprt) { p('!'); p('ip routing'); }
  VPN.cfg(d).forEach(p);
  if (d.kind === 'switch') { p('!'); p('spanning-tree mode ' + d.stp.mode); if ((d.stp.no || []).length) p('no spanning-tree vlan ' + fmtVlist(d.stp.no)); for (const [v, pr] of Object.entries(d.stp.prio)) p('spanning-tree vlan ' + v + ' priority ' + pr); SEC.cfg(d, 'stp').forEach(p); }
  p('!');
  if (d.kind === 'switch') { const vs = Object.keys(d.vlans).map(Number).filter(v => v > 1 && v < 1002); for (const v of vs) { p('vlan ' + v); p(' name ' + d.vlans[v]); p('!'); } }
  if (d.kind === 'switch') for (const g of [...new Set(Object.values(d.ifs).filter(i => i.cg).map(i => i.cg.n))].sort((a, b) => a - b)) { const i = d.ifs[cgPorts(d, g)[0]]; p('interface Port-channel' + g); if (i.mode === 'trunk') { if (i.native !== 1) p(' switchport trunk native vlan ' + i.native); if (i.allowed) p(' switchport trunk allowed vlan ' + fmtVlist(i.allowed)); p(' switchport mode trunk'); } else if (i.vlan !== 1) p(' switchport access vlan ' + i.vlan); p('!'); }
  for (const n of Object.keys(d.ifs).sort(ifSort)) {
    const i = d.ifs[n]; p('interface ' + n); if (i.desc) p(' description ' + i.desc);
    if (isSwPort(d, n)) {
      if (i.duplex) p(' duplex ' + i.duplex); if (i.speed) p(' speed ' + i.speed);
      if (i.mode === 'access' && i.vlan !== 1) p(' switchport access vlan ' + i.vlan);
      if (i.mode === 'trunk') { if (i.tenc) p(' switchport trunk encapsulation dot1q'); if (i.native !== 1) p(' switchport trunk native vlan ' + i.native); if (i.allowed) p(' switchport trunk allowed vlan ' + fmtVlist(i.allowed)); }
      if (i.mode === 'trunk') p(' switchport mode trunk'); else if (i.mset) p(' switchport mode access');
      if (i.voice) p(' switchport voice vlan ' + i.voice); if (i.nonego) p(' switchport nonegotiate');
      if (i.ps && i.ps.on) { p(' switchport port-security'); if (i.ps.max !== 1) p(' switchport port-security maximum ' + i.ps.max); if (i.ps.viol !== 'shutdown') p(' switchport port-security violation ' + i.ps.viol); if (i.ps.sticky) { p(' switchport port-security mac-address sticky'); for (const m of i.ps.macs) p(' switchport port-security mac-address sticky ' + m); } for (const m of i.ps.fix || []) p(' switchport port-security mac-address ' + m); }
      if (i.cg) p(' channel-group ' + i.cg.n + ' mode ' + i.cg.mode);
      SEC.cfgIf(i).forEach(p);
    } else {
      if (i.bw) p(' bandwidth ' + i.bw);
      if (i.encap != null) p(' encapsulation dot1Q ' + i.encap);
      if (i.routed) p(' no switchport');
      for (const x of i.sec || []) p(' ip address ' + n2ip(x.ip) + ' ' + n2ip(x.mask) + ' secondary');
      p(i.ip != null ? ' ip address ' + n2ip(i.ip) + ' ' + n2ip(i.mask) : ' no ip address');
      if (i.helper != null) p(' ip helper-address ' + n2ip(i.helper));
      if (i.acin) p(' ip access-group ' + i.acin + ' in'); if (i.acout) p(' ip access-group ' + i.acout + ' out');
      if (i.nat) p(' ip nat ' + i.nat); if (i.oa != null) p(` ip ospf ${i.op} area ${i.oa}`); if (i.cost) p(' ip ospf cost ' + i.cost); if (i.oh) p(' ip ospf hello-interval ' + i.oh); if (i.od) p(' ip ospf dead-interval ' + i.od); if (i.opri != null) p(' ip ospf priority ' + i.opri);
      if (i.hv) p(' standby version ' + i.hv); if (i.nocdp) p(' no cdp enable');
      for (const [g, c] of Object.entries(i.hsrp || {})) { if (c.ip != null) p(' standby ' + g + ' ip ' + n2ip(c.ip)); if (c.prio != null) p(' standby ' + g + ' priority ' + c.prio); if (c.pre) p(' standby ' + g + ' preempt'); for (const [n, x] of Object.entries(c.tr || {})) p(' standby ' + g + ' track ' + n + (x !== 10 ? ' ' + x : '')); }
      for (const [g, c] of Object.entries(i.glbp || {})) { if (c.ip != null) p(' glbp ' + g + ' ip ' + n2ip(c.ip)); if (c.prio != null) p(' glbp ' + g + ' priority ' + c.prio); if (c.pre) p(' glbp ' + g + ' preempt'); if (c.lb) p(' glbp ' + g + ' load-balancing ' + c.lb); }
      if (!n.includes('.') && !n.startsWith('Vlan') && !n.startsWith('Loopback') && !n.startsWith('Serial') && !n.startsWith('Tunnel') && d.kind === 'router') p(' duplex ' + (i.duplex || 'auto') + '\n speed ' + (i.speed || 'auto')); V6.cfgIf(i).forEach(p); VPN.cfgIf(i).forEach(p);
      if (i.clock) p(' clock rate ' + i.clock);
    }
    if (i.shut) p(' shutdown'); p('!');
  }
  if (d.rip) { p('router rip'); if (d.rip.v) p(' version ' + d.rip.v); for (const pi of d.rip.passive) p(' passive-interface ' + pi); for (const n of d.rip.nets) p(' network ' + n2ip(n)); if (d.rip.noauto) p(' no auto-summary'); p('!'); }
  if (d.ospf) { p('router ospf ' + d.ospf.pid); if (d.ospf.rid != null) p(' router-id ' + n2ip(d.ospf.rid)); p(' log-adjacency-changes'); if (d.ospf.ref) p(' auto-cost reference-bandwidth ' + d.ospf.ref); if (d.ospf.pdef) { p(' passive-interface default'); for (const x of d.ospf.act || []) p(' no passive-interface ' + x); } else for (const pi of d.ospf.passive) p(' passive-interface ' + pi); for (const n of d.ospf.nets) p(' network ' + n2ip(n.a) + ' ' + n2ip(n.w) + ' area ' + n.area); if (d.ospf.dio) p(' default-information originate'); p('!'); }
  V6.cfg(d, 'ospf').forEach(p);
  if (d.eigrp) { p('router eigrp ' + d.eigrp.as); if (d.eigrp.rid != null) p(' eigrp router-id ' + n2ip(d.eigrp.rid)); for (const pi of d.eigrp.passive) p(' passive-interface ' + pi); if (d.eigrp.redist) p(' redistribute static'); for (const n of d.eigrp.nets) p(' network ' + n2ip(n.a) + (n.cls ? '' : ' ' + n2ip(n.w))); if (d.eigrp.auto === true) p(' auto-summary'); if (d.eigrp.auto === false) p(' no auto-summary'); p('!'); }
  if (d.gw != null) { p('ip default-gateway ' + n2ip(d.gw)); p('!'); }
  if (d.kind === 'router' && d.nat) { for (const [n, pl] of Object.entries(d.nat.pools)) p('ip nat pool ' + n + ' ' + n2ip(pl.start) + ' ' + n2ip(pl.end) + ' netmask ' + n2ip(pl.mask)); for (const r of d.nat.dyn) p('ip nat inside source list ' + r.acl + ' ' + (r.ifn ? 'interface ' + r.ifn : 'pool ' + r.pool) + (r.overload ? ' overload' : '')); for (const st of d.nat.statics) p('ip nat inside source static ' + (st.proto ? st.proto + ' ' + n2ip(st.local) + ' ' + st.lport + ' ' + (st.gif ? 'interface ' + st.gif : n2ip(st.global)) + ' ' + st.gport : n2ip(st.local) + ' ' + n2ip(st.global))); }
  for (const l of GL) if (!/^(no )?service |^ip classless/.test(l)) p(l); SEC.cfg(d, 'arp').forEach(p);
  if (d.kind === 'router' || isL3(d)) { p('ip classless'); for (const r of d.routes) p('ip route ' + n2ip(r.net) + ' ' + n2ip(r.mask) + ' ' + [r.ifn, r.nh != null ? n2ip(r.nh) : null, r.ad].filter(x => x != null).join(' ')); V6.cfg(d, 'rt').forEach(p); p('!'); }
  if (d.acls) { for (const [n, a] of Object.entries(d.acls)) { const rl = r => r.remark != null ? 'remark ' + r.remark : r.act + ' ' + (a.ext ? r.proto + ' ' + fmtAddr(r.src) + ' ' + fmtAddr(r.dst) + (r.port != null ? ' eq ' + (PNAME[r.port] || r.port) : '') : (r.src.any ? 'any' : r.src.w === 0 ? 'host ' + n2ip(r.src.ip) : n2ip(r.src.ip) + ' ' + n2ip(r.src.w))); if (/^\d+$/.test(n) && !a.named) { for (const r of a.rules) p('access-list ' + n + ' ' + rl(r)); } else { p('ip access-list ' + (a.ext ? 'extended ' : 'standard ') + n); for (const r of a.rules) p(' ' + rl(r)); } } p('!'); }
  ADM.cfg(d, 'bas').forEach(p);
  if (X.bl) p('banner login ^C' + X.bl + '^C');
  if (d.banner) p('banner motd ^C' + d.banner + '^C'); if (X.bl || d.banner) p('!');
  const line = (name, l) => { p(name); if (l.acl) p(' access-class ' + l.acl + ' in'); if (l.pw) p(' password ' + pPwd(d, l.pw)); if (l.et) p(' exec-timeout ' + l.et); if (l.sync) p(' logging synchronous'); if (l.hs) p(' history size ' + l.hs); if (l.login) p(l.login === 'local' ? ' login local' : ' login'); if (l.transport && l.transport !== 'all' && name.startsWith('line vty')) p(' transport input ' + l.transport); };
  line('line con 0', d.con); p('!'); if (d.kind === 'router') { p('line aux 0'); p('!'); } line('line vty 0 ' + (d.vty.last != null ? d.vty.last : (d.kind === 'switch' ? 15 : 4)), d.vty); p('!'); ADM.cfg(d, 'fin').forEach(p); p('end');
  /* La taille est celle du fichier copié par TFTP : à partir du « ! » avant « version » */ const n = L.slice(3).join('\n').length + 1; return L.join('\n').replace(/^(Using|Current configuration :) 1 bytes$/m, `$1 ${n} bytes`);
}
function sipib(N, d) {
  const L = ['Interface              IP-Address      OK? Method Status                Protocol'];
  for (const n of Object.keys(d.ifs).sort(ifSort)) { const i = d.ifs[n]; const st = ifStatus(N, d.id, n); L.push(n.padEnd(23) + (i.ip != null ? n2ip(i.ip) : 'unassigned').padEnd(16) + 'YES ' + (i.ip != null ? 'manual' : 'unset ').padEnd(7) + st[0].padEnd(22) + st[1]); }
  return L.join('\n');
}
const ageRt = r => r.code === 'R' ? '00:00:' + String(10 + (r.metric * 7) % 40).padStart(2, '0') : (r.code[0] === 'D' ? '00:01:' : '00:02:') + String(10 + r.metric % 40).padStart(2, '0');
function sir(N, d, only) {
  const C = build(N); const R = C.rt[d.id].slice().sort((a, b) => a.net - b.net || a.len - b.len);
  const def = R.find(r => r.len === 0);
  const L = ['Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP', '       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area', '       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2', '       E1 - OSPF external type 1, E2 - OSPF external type 2', '       i - IS-IS, su - IS-IS summary, L1 - IS-IS level-1, L2 - IS-IS level-2', '       ia - IS-IS inter area, * - candidate default, U - per-user static route', '       o - ODR, P - periodic downloaded static route, + - replicated route', '', 'Gateway of last resort is ' + (def ? (def.nh != null ? n2ip(def.nh) : '0.0.0.0') + ' to network 0.0.0.0' : 'not set'), ''];
  // Les sous-réseaux d'un même réseau de classe A, B ou C sont regroupés sous une ligne « is subnetted » ou « is variably subnetted »
  const cg = r => { const c = r.len ? cfulLen(r.net) : 0; return c && r.len >= c ? netOf(r.net, pmask(c)) + '/' + c : ''; }, cl = r => { const g = cg(r); return g && R.some(x => cg(x) === g && x.len > cfulLen(x.net)) ? g : ''; }; let vu = '';
  for (const r of R) { if (only && !only(r)) continue; const g = cl(r);
    if (g && g !== vu) { const F = R.filter(x => cl(x) === g), U = [...new Set(F.map(x => x.net + '/' + x.len))], M = [...new Set(F.map(x => x.len))], [n, c] = g.split('/');
      L.push('      ' + n2ip(+n) + '/' + (M.length > 1 ? c + ' is variably subnetted, ' + U.length + ' subnets, ' + M.length + ' masks' : M[0] + ' is subnetted, ' + U.length + ' subnets')); }
    vu = g || vu;
    const code = (r.code.length > 1 ? r.code : r.code + (r.len === 0 ? '*' : '')).padEnd(g ? 9 : 6); const dst = n2ip(r.net) + '/' + r.len;
    if (r.code === 'C' || r.code === 'L') L.push(code + dst + ' is directly connected, ' + r.ifn);
    else if (r.code === 'S') L.push(code + dst + (r.nh != null ? ' [' + r.ad + '/0] via ' + n2ip(r.nh) + (r.via ? ', ' + r.ifn : '') : ' is directly connected, ' + r.ifn));
    else L.push(code + dst + ' [' + r.ad + '/' + r.metric + '] via ' + n2ip(r.nh) + ', ' + ageRt(r) + ', ' + r.ifn);
  }
  return L.join('\n');
}
function svb(N, d) {
  const L = ['VLAN Name                             Status    Ports', '---- -------------------------------- --------- -------------------------------'];
  for (const v of Object.keys(d.vlans).map(Number).sort((a, b) => a - b)) {
    const ports = Object.keys(d.ifs).filter(n => isSwPort(d, n) && d.ifs[n].mode === 'access' && d.ifs[n].vlan === v).sort(ifSort).map(shortIf);
    const lines = []; for (let k = 0; k < ports.length; k += 4) lines.push(ports.slice(k, k + 4).join(', '));
    L.push(String(v).padEnd(5) + d.vlans[v].padEnd(33) + (v >= 1002 ? 'act/unsup' : 'active   ') + ' ' + (lines[0] || ''));
    for (const l of lines.slice(1)) L.push(' '.repeat(48) + l);
  }
  return L.join('\n');
}
function sit(N, d) {
  const T = Object.keys(d.ifs).filter(n => isSwPort(d, n) && d.ifs[n].mode === 'trunk' && physUp(N, d.id, n)).sort(ifSort);
  if (!T.length) return '';
  const actifs = n => Object.keys(d.vlans).map(Number).filter(v => v < 1002 && allowedHas(d.ifs[n].allowed, v));
  const L = ['Port        Mode         Encapsulation  Status        Native vlan'];
  for (const n of T) L.push(shortIf(n).padEnd(12) + 'on'.padEnd(13) + '802.1q'.padEnd(15) + 'trunking'.padEnd(14) + d.ifs[n].native);
  L.push('', 'Port        Vlans allowed on trunk'); for (const n of T) L.push(shortIf(n).padEnd(12) + (d.ifs[n].allowed ? fmtVlist(d.ifs[n].allowed) : '1-4094'));
  L.push('', 'Port        Vlans allowed and active in management domain'); for (const n of T) L.push(shortIf(n).padEnd(12) + fmtVlist(actifs(n)));
  L.push('', 'Port        Vlans in spanning tree forwarding state and not pruned'); const blk = {}; for (const v of new Set(T.flatMap(actifs))) blk[v] = stpV(N, v).blk; for (const n of T) L.push(shortIf(n).padEnd(12) + (fmtVlist(actifs(n).filter(v => !blk[v][d.id + ':' + n])) || 'none'));
  return L.join('\n');
}
function soN(N, d) {
  if (!d.ospf) return '';
  const C = build(N); const L = ['Neighbor ID     Pri   State           Dead Time   Address         Interface'];
  for (const n of C.ospf.nb[d.id] || []) L.push(n2ip(n.rid).padEnd(16) + String(n.pri).padEnd(6) + (n.etat + '/' + n.role).padEnd(16) + '00:00:3' + (n.rid % 9) + '    ' + n2ip(n.ip).padEnd(16) + n.ifn);
  return L.join('\n');
}
function myFh(N, d, proto) { const C = build(N); return C.fhrp.filter(g => g.proto === proto && g.members.some(m => m.dev === d.id)).map(g => ({ g, m: g.members.find(m => m.dev === d.id), C })); }
const ipOf = (g, dev) => { const m = g.members.find(x => x.dev === dev); return m ? n2ip(m.ip) : 'unknown'; };
function sStandby(N, d) {
  return myFh(N, d, 'hsrp').map(({ g, m }) => { const st = g.state(m), sb = g.members.find(x => x.dev === g.standby);
    return `${m.ifn} - Group ${g.grp}${g.v2 ? ' (version 2)' : ''}\n  State is ${st}\n    ${st === 'Init' ? 0 : 1 + (g.active !== d.id ? 1 : 0)} state change, last state change 00:02:11\n  Virtual IP address is ${g.vip != null ? n2ip(g.vip) : 'unknown'}\n  Active virtual MAC address is ${g.active ? g.vmac : 'unknown'}\n    Local virtual MAC address is ${g.vmac} (v${g.v2 ? 2 : 1} default)\n  Hello time 3 sec, hold time 10 sec\n    Next hello sent in 0.784 secs\n  Preemption ${m.pre ? 'enabled' : 'disabled'}\n  Active router is ${g.active === d.id ? 'local' : g.active ? ipOf(g, g.active) + ', priority ' + g.members.find(x => x.dev === g.active).prio + ' (expires in 9.568 sec)' : 'unknown'}\n  Standby router is ${g.standby === d.id ? 'local' : sb ? ipOf(g, sb.dev) + ', priority ' + sb.prio + ' (expires in 9.568 sec)' : 'unknown'}\n  Priority ${m.prio} (${m.conf == null ? 'default 100' : 'configured ' + m.conf})${Object.entries((d.ifs[m.ifn].hsrp[g.grp] || {}).tr || {}).map(([n, x]) => `\n    Track interface ${n} state ${ifStatus(N, d.id, n)[1] === 'up' ? 'Up' : 'Down'} decrement ${x}`).join('')}\n  Group name is "hsrp-${shortIf(m.ifn)}-${g.grp}" (default)`; }).join('\n');
}
function sStandbyB(N, d) {
  const L = ['                     P indicates configured to preempt.', '                     |', 'Interface   Grp  Pri P State   Active          Standby         Virtual IP'];
  for (const { g, m } of myFh(N, d, 'hsrp')) { const st = g.state(m); L.push(shortIf(m.ifn).padEnd(12) + String(g.grp).padEnd(5) + String(m.prio).padEnd(4) + (m.pre ? 'P ' : '  ') + st.padEnd(8) + (g.active === d.id ? 'local' : g.active ? ipOf(g, g.active) : 'unknown').padEnd(16) + (g.standby === d.id ? 'local' : g.standby ? ipOf(g, g.standby) : 'unknown').padEnd(16) + (g.vip != null ? n2ip(g.vip) : 'unknown')); }
  return L.join('\n');
}
function sGlbpB(N, d) {
  const L = ['Interface   Grp  Fwd Pri State    Address         Active router   Standby router'];
  for (const { g, m } of myFh(N, d, 'glbp')) { const st = g.state(m), who = x => x === d.id ? 'local' : x ? ipOf(g, x) : 'unknown';
    L.push(shortIf(m.ifn).padEnd(12) + String(g.grp).padEnd(5) + '-'.padEnd(4) + String(m.prio).padEnd(4) + st.padEnd(9) + (g.vip != null ? n2ip(g.vip) : 'unknown').padEnd(16) + who(g.active).padEnd(16) + who(g.standby));
    if (m.up) for (const fw of g.fwd || []) L.push(shortIf(m.ifn).padEnd(12) + String(g.grp).padEnd(5) + String(fw.n).padEnd(4) + '-'.padEnd(4) + (fw.actual === d.id ? 'Active' : 'Listen').padEnd(9) + fw.mac.padEnd(16) + who(fw.actual).padEnd(16) + '-'); }
  return L.join('\n');
}
function sGlbp(N, d) {
  return myFh(N, d, 'glbp').map(({ g, m }) => { const st = g.state(m), sb = g.members.find(x => x.dev === g.standby);
    return `${m.ifn} - Group ${g.grp}\n  State is ${st}\n  Virtual IP address is ${g.vip != null ? n2ip(g.vip) : 'unknown'}\n  Hello time 3 sec, hold time 10 sec\n  Preemption ${m.pre ? 'enabled' : 'disabled'}, min delay 0 sec\n  Active is ${g.active === d.id ? 'local' : g.active ? ipOf(g, g.active) : 'unknown'}\n  Standby is ${g.standby === d.id ? 'local' : sb ? ipOf(g, sb.dev) + ', priority ' + sb.prio : 'unknown'}\n  Priority ${m.prio} (${m.prio === 100 ? 'default' : 'configured'})\n  Load balancing: ${g.lb}\n  Group members:\n${g.members.map(x => '    ' + macOf(x.dev + ':' + x.ifn) + ' (' + n2ip(x.ip) + ')' + (x.dev === d.id ? ' local' : '')).join('\n')}\n  There are ${(g.fwd || []).length} forwarders (${(g.fwd || []).filter(f => f.actual === d.id).length} active)` +
      (m.up ? (g.fwd || []).map(fw => `\n  Forwarder ${fw.n}\n    State is ${fw.actual === d.id ? 'Active' : 'Listen'}\n    MAC address is ${fw.mac} (${fw.owner === d.id ? 'default' : 'learnt'})\n    Owner ID is ${macOf(fw.owner + ':' + g.ifnOf[fw.owner])}\n    Active is ${fw.actual === d.id ? 'local' : ipOf(g, fw.actual)}`).join('') : ''); }).join('\n');
}
function seN(N, d) {
  if (!d.eigrp) return '';
  const C = build(N); const L = [`EIGRP-IPv4 Neighbors for AS(${d.eigrp.as})`, 'H   Address                 Interface              Hold Uptime   SRTT   RTO  Q  Seq', '                                                   (sec)         (ms)       Cnt Num'];
  (C.eigrp.nb[d.id] || []).forEach((n, k) => L.push(String(k).padEnd(4) + n2ip(n.ip).padEnd(24) + shortIf(n.ifn).padEnd(23) + String(11 + (n.ip % 4)).padStart(4) + ' 00:0' + (1 + k) + ':1' + (n.ip % 10) + '  ' + String(n.ifn.startsWith('Serial') ? 40 : 1).padStart(4) + '  ' + String(n.ifn.startsWith('Serial') ? 240 : 100).padStart(4) + '  0  ' + (3 + k)));
  return L.join('\n');
}
function fmtAddr(a, std) { if (a.any) return 'any'; if (a.w === 0) return std ? n2ip(a.ip) : 'host ' + n2ip(a.ip); return std ? n2ip(a.ip) + ', wildcard bits ' + n2ip(a.w) : n2ip(a.ip) + ' ' + n2ip(a.w); }
const PNAME = { 80: 'www', 23: 'telnet', 21: 'ftp', 22: '22', 53: 'domain', 25: 'smtp', 110: 'pop3', 69: 'tftp', 123: 'ntp', 161: 'snmp', 162: 'snmptrap', 514: 'syslog', 500: 'isakmp', 4500: 'non500-isakmp' };
function sAcl(N, d) {
  const L = [];
  for (const [n, a] of Object.entries(d.acls)) { L.push((a.ext ? 'Extended' : 'Standard') + ' IP access list ' + n); let k = 0; for (const r of a.rules) { if (r.remark != null) continue; k = r.n || k + 10; L.push('    ' + k + ' ' + r.act + ' ' + (a.ext ? r.proto + ' ' + fmtAddr(r.src) + ' ' + fmtAddr(r.dst) + (r.port != null ? ' eq ' + (PNAME[r.port] || r.port) : '') : fmtAddr(r.src, true))); } }
  return L.join('\n');
}
function sNat(N, d) {
  const L = ['Pro  Inside global         Inside local          Outside local         Outside global'];
  for (const x of (d.natx || [])) L.push((x.pro || 'icmp').padEnd(5) + x.ig.padEnd(22) + x.il.padEnd(22) + x.og.padEnd(22) + x.og);
  for (const st of d.nat.statics) L.push((st.proto || '---').padEnd(5) + (n2ip(glob1(d, st) || 0) + (st.proto ? ':' + st.gport : '')).padEnd(22) + (n2ip(st.local) + (st.proto ? ':' + st.lport : '')).padEnd(22) + '---'.padEnd(22) + '---');
  return L.join('\n');
}
const cdpOk = (d, n) => !(d.plus && d.plus.cdp === 0) && !(d.ifs[n] && d.ifs[n].nocdp);
function sCdp(N, d) {
  if (d.plus && d.plus.cdp === 0) return '% CDP is not enabled';
  const L = ['Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge', '                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone', '', 'Device ID        Local Intrfce     Holdtme    Capability   Platform    Port ID'];
  for (const n of Object.keys(d.ifs).sort(ifSort)) { const p = linkPeer(N, d.id, n); if (!p || !physUp(N, d.id, n)) continue; const pd = N.devs[p[0]]; if (pd.kind === 'pc' || !cdpOk(d, n) || !cdpOk(pd, p[1])) continue; const sh = x => shortIf(x).replace(/^([A-Z][a-z])/, m => ({ Gi: 'Gig ', Fa: 'Fas ', Se: 'Ser ' }[m] || m)); L.push(pd.hostname.padEnd(17) + sh(n).padEnd(18) + '160'.padEnd(11) + (pd.kind === 'router' ? 'R' : 'S I').padEnd(13) + (pd.kind === 'router' ? 'C1941' : '2960').padEnd(12) + sh(p[1])); }
  return L.join('\n');
}
/* Une adresse n'est apprise que sur un seul port : celui par où ses trames arrivent, une fois les ports bloqués par le spanning-tree écartés. Un agrégat compte pour un port (Po1). */
const portVu = (N, d, n) => d.ifs[n].cg && cgOk(N, d, n) ? 'Po' + d.ifs[n].cg.n : shortIf(n);
function macVues(N, d) {
  const E = l2graph(N), R = []; for (const v of Object.keys(d.vlans)) { const k0 = d.id + ':v' + v, vu = new Set([k0]), Q = [[k0, null]];
    while (Q.length) { const [k, port] = Q.shift(); for (const e of E[k] || []) { if (vu.has(e[0])) continue; vu.add(e[0]); const p = port || e[4], x = N.devs[e[0].split(':')[0]], f = e[0].slice(x.id.length + 1); Q.push([e[0], p]);
      if (x.kind === 'pc') { if (f === 'nic') R.push([+v, x.mac, p]); } else if (x.kind === 'router') R.push([+v, macOf(e[0]), p]); else if (isRt(x) && /^v\d/.test(f) && x.ifs['Vlan' + f.slice(1)] && x.ifs['Vlan' + f.slice(1)].ip != null) R.push([+v, macOf(x.id + ':Vlan' + f.slice(1)), p]); } } }
  return R;
}
function sMac(N, d) {
  const L = ['          Mac Address Table', '-------------------------------------------', '', 'Vlan    Mac Address       Type        Ports', '----    -----------       --------    -----'];
  const rows = macVues(N, d).map(([v, mac, n]) => [v, mac, (d.ifs[n].ps && d.ifs[n].ps.sticky && d.ifs[n].ps.macs.includes(mac)) ? 'STATIC' : 'DYNAMIC', portVu(N, d, n)]);
  rows.sort((a, b) => a[0] - b[0] || (a[3] < b[3] ? -1 : 1)); for (const r of rows) L.push(String(r[0]).padStart(4) + '    ' + r[1].padEnd(18) + r[2].padEnd(12) + r[3]);
  return L.join('\n');
}
function sIfSt(N, d) {
  const L = ['Port      Name               Status       Vlan       Duplex  Speed  Type'];
  for (const n of Object.keys(d.ifs).filter(x => isSwPort(d, x)).sort(ifSort)) { const i = d.ifs[n]; const st = i.shut ? 'disabled' : enErr(d, n) ? 'err-disabled' : physUp(N, d.id, n) ? 'connected' : 'notconnect'; L.push(shortIf(n).padEnd(10) + (i.desc || '').slice(0, 18).padEnd(19) + st.padEnd(13) + (i.mode === 'trunk' ? 'trunk' : String(i.vlan)).padEnd(11) + (st === 'connected' ? 'a-full' : 'auto').padEnd(8) + (st === 'connected' ? (n.startsWith('Gig') ? 'a-1000' : 'a-100') : 'auto').padEnd(7) + (n.startsWith('Gig') ? '10/100/1000BaseTX' : '10/100BaseTX')); }
  return L.join('\n');
}
const TPS = '             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec';
function sStp(N, d, only) {
  const C = build(N); const base = macOf(d.id + ':bridge');
  const vl = only ? [only] : Object.keys(d.vlans).map(Number).filter(v => v < 1002 && (v === 1 || Object.values(d.ifs).some(i => i.vlan === v || i.mode === 'trunk')));
  const L = [];
  for (const v of vl) {
    if (!d.vlans[v]) { L.push('Spanning tree instance(s) for vlan ' + v + ' does not exist.'); continue; }
    const { R, blk, inc } = stpV(N, v), me = R[d.id]; if (!me) { if (only) L.push('Spanning tree instance(s) for vlan ' + v + ' does not exist.'); continue; }
    const prio = id => +me.bid[id].slice(0, 6), isRoot = me.root === d.id, rp = me.rp, cgn = n => cgOk(N, d, n) ? d.ifs[n].cg.n : 0, nom = n => cgn(n) ? 'Port-channel' + cgn(n) : n;
    L.push('VLAN' + String(v).padStart(4, '0'), '  Spanning tree enabled protocol ' + (d.stp.mode === 'rapid-pvst' ? 'rstp' : 'ieee'), '  Root ID    Priority    ' + prio(me.root), '             Address     ' + macOf(me.root + ':bridge'));
    const ports = Object.keys(d.ifs).filter(n => isSwPort(d, n) && physUp(N, d.id, n) && (d.ifs[n].mode === 'trunk' ? allowedHas(d.ifs[n].allowed, v) : d.ifs[n].vlan === v)).sort(ifSort);
    L.push(isRoot ? '             This bridge is the root' : '             Cost        ' + me.d + '\n             Port        ' + (cgn(rp[0]) ? 55 + cgn(rp[0]) : Object.keys(d.ifs).indexOf(rp[0]) + 1) + ' (' + nom(rp[0]) + ')', TPS);
    L.push('  Bridge ID  Priority    ' + prio(d.id) + '  (priority ' + (prio(d.id) - v) + ' sys-id-ext ' + v + ')', '             Address     ' + base, TPS, '             Aging Time  300 sec', '', 'Interface           Role Sts Cost      Prio.Nbr Type', '------------------- ---- --- --------- -------- --------------------------------');
    const vu = {}; for (const n of ports) { const g = cgn(n); if (g) { if (vu[g]) continue; vu[g] = 1; } const gig = n.startsWith('Gig'), q = g ? cgPorts(d, g).filter(x => cgOk(N, d, x)).length : 1, c = gig ? (q > 1 ? 3 : 4) : q > 3 ? 8 : [19, 12, 9][q - 1]; L.push((g ? 'Po' + g : shortIf(n)).padEnd(20) + (rp && rp.includes(n) ? 'Root FWD ' : inc[d.id + ':' + n] ? 'Desg BKN*' : blk[d.id + ':' + n] ? 'Altn BLK ' : 'Desg FWD ') + String(c).padEnd(10) + ('128.' + (g ? 55 + g : Object.keys(d.ifs).indexOf(n) + 1)).padEnd(9) + (d.ifs[n].portfast || SEC.edge(d, n) ? 'P2p Edge' : 'P2p') + (inc[d.id + ':' + n] ? ' *PVID_Inc' : '')); }
    L.push('');
  }
  return L.join('\n');
}
function sipE(N, d) {
  const e = d.eigrp; if (!e) return ''; const C = build(N);
  return `Routing Protocol is "eigrp ${e.as}"\n  Outgoing update filter list for all interfaces is not set\n  Incoming update filter list for all interfaces is not set\n  Default networks flagged in outgoing updates\n  Default networks accepted from incoming updates\n${e.redist ? '  Redistributing: static\n' : ''}  EIGRP-IPv4 Protocol for AS(${e.as})\n    Metric weight K1=1, K2=0, K3=1, K4=0, K5=0\n    Router-ID: ${n2ip(eigrpRid(C, d))}\n\n  Automatic Summarization: ${e.auto ? 'enabled' : 'disabled'}\n  Maximum path: 4\n  Routing for Networks:\n${e.nets.map(n => '    ' + n2ip(n.a) + (n.cls ? '' : ' ' + n2ip(n.w))).join('\n')}\n  Passive Interface(s):\n${e.passive.map(p => '    ' + p).join('\n')}\n  Routing Information Sources:\n    Gateway         Distance      Last Update\n${(C.eigrp.nb[d.id] || []).map(n => '    ' + n2ip(n.ip).padEnd(16) + '90'.padEnd(14) + '00:01:12').join('\n')}\n  Distance: internal 90 external 170\n\n`;
}
const ospfZones = (N, d) => [...new Set([...d.ospf.nets.map(n => n.area), ...Object.values(d.ifs).filter(i => i.oa != null).map(i => i.oa)])].sort((a, b) => a - b);
function sip(N, d) {
  const o = sipE(N, d) + (d.ospf ? `Routing Protocol is "ospf ${d.ospf.pid}"\nOutgoing update filter list for all interfaces is not set\nIncoming update filter list for all interfaces is not set\nRouter ID ${n2ip(ospfRid(build(N), d))}\nNumber of areas in this router is ${ospfZones(N, d).length}. ${ospfZones(N, d).length} normal 0 stub 0 nssa\nMaximum path: 4\nRouting for Networks:\n${d.ospf.nets.map(n => '    ' + n2ip(n.a) + ' ' + n2ip(n.w) + ' area ' + n.area).join('\n')}\nPassive Interface(s):\n${Object.keys(d.ifs).filter(x => ospfPassif(d, x)).map(p => '    ' + p).join('\n')}\nRouting Information Sources:\n    Gateway         Distance      Last Update\n${(build(N).ospf.nb[d.id] || []).map(n => '    ' + n2ip(n.rid).padEnd(16) + '110'.padEnd(14) + '00:02:13').join('\n')}\nDistance: (default is 110)\n\n` : '');
  if (!d.rip) return o.trim();
  return o + sipRip(N, d);
}
function sipRip(N, d) {
  const nets = d.rip.nets.map(n => '    ' + n2ip(n)).join('\n');
  return `Routing Protocol is "rip"\nSending updates every 30 seconds, next due in 12 seconds\nInvalid after 180 seconds, hold down 180, flushed after 240\nDefault version control: send version ${d.rip.v || 1}, receive ${d.rip.v ? 'version ' + d.rip.v : 'any version'}\nAutomatic network summarization is ${d.rip.noauto ? 'not ' : ''}in effect\nMaximum path: 4\nRouting for Networks:\n${nets}\nPassive Interface(s):\n${d.rip.passive.map(p => '    ' + p).join('\n')}\nRouting Information Sources:\n  Gateway         Distance      Last Update\nDistance: (default is 120)`;
}

/* ---------- PC (invite Windows) ---------- */
/* Session ouverte vers un autre appareil : la ligne tapée part là-bas ; « exit » la ferme. */
function parSession(N, d, raw) {
  const rd = N.devs[d.remote], tl = raw.trim().toLowerCase(); if (!rd) { d.remote = null; return null; }
  if (/^(exit|logout|quit)$/.test(tl) && !rd.remote && !rd.pend && (rd.mode === 'user' || rd.mode === 'priv')) { d.remote = null; const sv = d.rsave || { mode: 'user', cur: null }; rd.mode = sv.mode; rd.cur = sv.cur; d.rsave = null; return { out: d.kind === 'pc' ? `\n[Connexion à ${rd.hostname} fermée.]` : `\n[Connection to ${d.rvers} closed by foreign host]` }; }
  return exec(N, rd.id, raw);
}
function remoteLogin(N, pc, ip, proto, user) {
  const C = build(N); const o = C.owners.find(x => x.ip === ip2n(ip) && !x.virt); const port = proto === 'ssh' ? 22 : 23;
  const r = ping(N, pc.id, ip, { proto: 'tcp', dport: port });
  const ios = pc.kind !== 'pc', telKo = `Connexion à ${ip}...Impossible d'ouvrir une connexion à l'hôte, sur le port 23: Échec lors de la connexion`;
  const ko = quoi => ({ out: ios ? (proto === 'telnet' ? `Trying ${ip} ...\n` : '') + { muet: '% Connection timed out; remote host not responding', refus: '% Connection refused by remote host', route: '% Destination unreachable; gateway or host down' }[quoi] : proto === 'ssh' ? `ssh: connect to host ${ip} port 22: Connection ${quoi === 'refus' ? 'refused' : 'timed out'}` : telKo });
  if (!o || !r.ok) return ko(r.why === 'svc' ? 'refus' : ios && (r.why === 'noroute' || r.why === 'acl' || r.why === 'drop') ? 'route' : 'muet');
  const d = N.devs[o.dev]; if (d.hote && pont(N)) return { out: `(Simulateur : le port ${port} de ${d.id} répond. Pour travailler dessus, ouvre cette machine : bouton « Ouvrir la machine » de sa fenêtre.)` }; if (d.kind === 'pc') return ko('refus');
  if (d === pc) return { out: '(Simulateur : tu es déjà sur ' + d.hostname + '.)' };
  { let e = pc, k = 0; const pre = x => Object.values(N.devs).find(y => y.remote === x.id); while (e && k++ < 8) { if (e === d) return { out: `(Simulateur : cette session passe déjà par ${d.hostname}. Tape « exit » pour y revenir.)` }; e = pre(e); } }
  const tr = d.vty.transport; const okT = tr === 'all' || tr === proto;
  if (!okT || (proto === 'ssh' && !d.rsa)) return ko('refus');
  const srcIp = pc.kind === 'pc' ? pc.ip : r.trace[0] && r.trace[0].src;
  if (d.vty.acl && !aclPermit(d, d.vty.acl, { src: srcIp, dst: ip2n(ip), proto: 'tcp', dport: port })) return ko('refus');
  const ouvert = ios && proto === 'telnet' ? `Trying ${ip} ... Open\n` : '', bl = d.plus && d.plus.bl ? d.plus.bl + '\n' : '';
  const open = u => { pc.remote = d.id; pc.ruser = u || ''; pc.rvers = ip; pc.rproto = proto; pc.rsave = { mode: d.mode, cur: d.cur }; d.mode = d.users[u] && d.users[u].priv === 15 && d.vty.login === 'local' ? 'priv' : 'user'; d.cur = null; d.seen[proto + 'Login'] = true; pc.seen[proto + ' ' + ip] = true; return { out: (d.banner ? d.banner + '\n' : '') + `\n(Connecté en ${proto.toUpperCase()} à ${d.hostname}. Tape « exit » pour revenir ${ios ? 'sur ' + pc.hostname : 'au PC'}.)\n` }; };
  if (d.vty.login === 'local') {
    if (!Object.keys(d.users).length) return { out: '% Login disabled : aucun utilisateur local n\'est défini.' };
    const askPw = u => ({ prompt: (proto === 'ssh' ? u + '@' + ip + "'s " : '') + 'Password: ', secret: true, fn: pw => { if (d.users[u] && pwOk(d.users[u].pw, pw)) return open(u); pc.seen[proto + ' ' + ip] = false; return { out: proto === 'ssh' ? 'Permission denied, please try again.' : '% Login invalid' }; } });
    if (proto === 'ssh') { if (!user) return { out: 'usage: ssh -l <utilisateur> <adresse>' }; pc.pend = askPw(user); return { out: '' }; }
    pc.pend = { prompt: 'Username: ', fn: u => { pc.pend = askPw(u); return { out: '' }; } }; return { out: ouvert + bl + '\nUser Access Verification\n' };
  }
  if (proto === 'ssh') return { out: (ios ? '% Connection refused by remote host' : `ssh: connect to host ${ip} port 22: Connection refused`) + ` (SSH demande « login local » et un utilisateur)` };
  if (!d.vty.login || !d.vty.pw) return { out: ouvert + '\nPassword required, but none set\n\n' + (ios ? `[Connection to ${ip} closed by foreign host]` : '[Connexion à l\'hôte perdue.]') };
  pc.pend = { prompt: 'Password: ', secret: true, fn: pw => pwOk(d.vty.pw, pw) ? open('') : { out: '% Bad passwords' } }; return { out: ouvert + bl + '\nUser Access Verification\n' };
}
function pcArp(N, d, dst) {
  if (d.ip == null) return; const tgt = netOf(dst, d.mask) === netOf(d.ip, d.mask) ? dst : d.gw; if (tgt == null) return;
  const C = build(N), seg = C.find(d.id + ':nic'); d.arp = d.arp || {}; d.glbpFwd = d.glbpFwd || {};
  { const nx = C.owners.find(x => x.ip === tgt && C.find(x.key) === seg && x.dev !== d.id), z = nx && SEC.trame(C, d.id, { key: d.id + ':nic', target: tgt, src: d.ip }, nx, (fhrpOf(C, tgt, seg) || {}).vmac || (N.devs[nx.dev].kind === 'pc' ? N.devs[nx.dev].mac : macOf(nx.dev + ':' + nx.ifn)));
    if (z && z.ko) { delete d.arp[n2ip(tgt)]; return; } if (z && z.par) { d.arp[n2ip(tgt)] = N.devs[z.par.dev].mac; return; } }
  const g = fhrpOf(C, tgt, seg);
  if (g && g.active) { if (g.proto === 'hsrp') { d.arp[n2ip(tgt)] = g.vmac; return; }
    const st = N.fhrp[g.key], n = (g.fwd || []).length; if (!n) return; st.rr = (st.rr || 0) + 1; const k = g.lb === 'round-robin' || !g.lb ? ((st.rr - 1) % n) + 1 : 1; d.glbpFwd[n2ip(tgt)] = k; d.glbpFwd[tgt] = k; d.arp[n2ip(tgt)] = g.fwd[k - 1].mac; return; }
  const o = C.tp[seg] ? null : repond(C, d.id, { target: tgt, key: d.id + ':nic' }, seg); if (o && !o.virt) d.arp[n2ip(tgt)] = o.dev && N.devs[o.dev].kind === 'pc' ? N.devs[o.dev].mac : macOf(o.dev + ':' + o.ifn);
}
/* Un ping raté ne dit pas toujours « délai dépassé » : sans route, Windows ne peut rien envoyer ; si personne ne répond à la demande ARP, c'est le PC lui-même qui le dit ; si un routeur n'a pas de route, c'est lui qui répond. */
function pourquoiPc(N, d, r) {
  if (r.aller) return null;
  const H = q => ({ rep: true, ip: q, t: `Réponse de ${q} : Impossible de joindre l'hôte de destination.`, c: 'Impossible de joindre l\'hôte de destination.' }), e = typeof r.entree === 'number' ? n2ip(r.entree) : null;
  if (d.ip == null || (r.why === 'noroute' && r.at === d.id)) return { t: 'PING : échec de la transmission. Défaillance générale.', c: 'échec de la transmission. Défaillance générale.' };
  if (r.why === 'arp' && r.at === d.id) return H(n2ip(d.ip));
  if (r.why === 'drop' && e) return H(e);
  if (r.why === 'acl' && e) return { rep: true, ip: e, t: `Réponse de ${e} : Impossible de joindre le réseau de destination.`, c: 'Impossible de joindre le réseau de destination.' };
  if (r.why === 'loop' && e) return { rep: true, ip: e, t: `Réponse de ${e} : Durée de vie TTL expirée lors du transit.` };
  return null;
}
// Adresse du serveur DHCP : celle que le PC voit (le routeur ou le serveur qui a répondu)
function srvIp(N, d) { const s = N.devs[d.dhcpSrv]; if (!s) return String(d.dhcpSrv); if (s.kind === 'pc') return n2ip(s.ip) + ' (' + s.id + ')'; const i = Object.values(s.ifs).find(x => x.ip != null && d.mask != null && netOf(x.ip, d.mask) === netOf(d.ip, d.mask)) || Object.values(s.ifs).find(x => x.ip != null); return (i ? n2ip(i.ip) + ' ' : '') + '(' + s.hostname + ')'; }
function pcExec(N, d, raw) {
  const t = raw.trim(); const tl = t.toLowerCase();
  d.seen[tl] = true;
  const nsl = /^nslookup\s+(\S+)$/.exec(tl);
  if (nsl) { const R = dnsAsk(N, d, nsl[1]); if (!R) return { out: 'DNS request timed out.\n    timeout was 2 seconds.\n*** Le délai de la requête a expiré.' }; const h = `Serveur :   ${R.srv.id}\nAddress:  ${n2ip(VPN.dns(d))}\n\n`; return { out: R.ip == null ? h + `*** ${R.srv.id} ne parvient pas à trouver ${nsl[1]} : Non-existent domain` : h + `Nom :    ${nsl[1]}\nAddress:  ${n2ip(R.ip)}` }; }
  if (pont(N) && /^curl\s+\S+$/.test(tl)) return PONT.curl(N, d, t.split(/\s+/)[1]);
  const nm = /^(ping\s+-t|ping|tracert|curl)\s+(?:https?:\/\/)?((?=[a-z0-9.-]*[a-z])[a-z0-9.-]+)\/?$/.exec(tl);
  if (nm) { const R = dnsAsk(N, d, nm[2]);
    if (R && R.ip != null) { const a = n2ip(R.ip), x = pcExec(N, d, nm[1] + ' ' + a), k = nm[1].replace(/\s+-t/, ''); d.seen[k + ' ' + nm[2]] = d.seen[k + ' ' + a]; x.out = x.out.replace(`Envoi d'une requête 'Ping'  ${a} avec`, `Envoi d'une requête 'ping' sur ${nm[2]} [${a}] avec`).replace(`l'itinéraire vers ${a} avec`, `l'itinéraire vers ${nm[2]} [${a}] avec`); return x; }
    if (nm[1] === 'curl') return { out: 'curl: (6) Could not resolve host: ' + nm[2] }; }
  if (/^ipconfig\s+\/renew$/.test(tl)) { if (!d.dhcp || d.role === 'srv') return { out: "L'opération a échoué : cette carte a une adresse IP fixe (DHCP désactivé)." }; const l = dhcpRequest(N, d); if (l) { d.ip = l.ip; d.mask = l.mask; d.gw = l.gw; d.dns = l.dns; d.dhcpSrv = l.srv; d.seen.renewOk = true; } else { d.ip = ip2n('169.254.' + (17 + d.id.length * 13 % 200) + '.' + (20 + d.id.charCodeAt(d.id.length - 1) % 200)); d.mask = ip2n('255.255.0.0'); d.gw = null; d.dns = null; d.dhcpSrv = null; d.seen.renewOk = false; } const x = pcExec(N, d, 'ipconfig'); if (!l) x.out = '\nConfiguration IP de Windows\n\nUne erreur s\'est produite lors du renouvellement de l\'interface Ethernet :\nImpossible de contacter votre serveur DHCP.\nLe délai d\'attente de la demande a expiré.\n' + x.out.replace(/^\nConfiguration IP de Windows\n/, ''); return x; }
  if (/^ipconfig\s+\/release$/.test(tl)) { if (d.dhcp && d.role !== 'srv') { for (const r of Object.values(N.devs)) { if (r.leases) r.leases = r.leases.filter(l => l.mac !== d.mac); if (r.sec && r.sec.lie) r.sec.lie = r.sec.lie.filter(l => l.mac !== d.mac); } if (pont(N)) PONT.rend(d); d.ip = d.mask = d.gw = d.dns = null; d.dhcpSrv = null; } return pcExec(N, d, 'ipconfig'); }
  const sm = /^ssh\s+(?:-l\s+(\S+)\s+(\S+)|(\S+)@(\S+))$/.exec(t); if (sm) return remoteLogin(N, d, sm[2] || sm[4], 'ssh', sm[1] || sm[3]);
  if (/^ssh\b/.test(tl)) return { out: 'usage: ssh -l <utilisateur> <adresse IP>   (ou ssh utilisateur@adresse)' };
  const tm = /^telnet\s+(\S+)$/.exec(tl); if (tm) return remoteLogin(N, d, tm[1], 'telnet');
  if (!t) return { out: '' };
  { const h = V6.pc(N, d, t, tl) || VPN.pc(N, d, tl); if (h) return h; }
  if (/^ipconfig(\s+\/all)?$/.test(tl)) { const tout = /all$/.test(tl), v6 = V6.ipc(N, d), ap = d.ip != null && d.ip >>> 16 === 0xA9FE, v = x => x != null ? n2ip(x) : '', L = ['', 'Configuration IP de Windows', '', ...(tout ? ['   Nom de l\'hôte . . . . . . . . . . : ' + d.id, ''] : []), 'Carte Ethernet Ethernet :', '', '   Suffixe DNS propre à la connexion. . . :'];
    if (tout) L.push(`   Adresse physique . . . . . . . . . . . : ${d.mac.replace(/\./g, '').replace(/(..)(?!$)/g, '$1-').toUpperCase()}`, `   DHCP activé. . . . . . . . . . . . . . : ${d.dhcp && d.role !== 'srv' ? 'Oui' : 'Non'}`);
    const pr = tout ? '(préféré)' : ''; for (const a of v6.adr) L.push('   Adresse IPv6. . . . . . . . . . . . . .: ' + a + pr); if (v6.ll) L.push('   Adresse IPv6 de liaison locale. . . . .: ' + v6.ll + pr);
    if (d.ip != null) L.push(`   ${ap ? 'Adresse d\'autoconfiguration IPv4 . . . ' : 'Adresse IPv4. . . . . . . . . . . . . .'}: ${n2ip(d.ip)}${tout ? '(préféré)' : ''}`, '   Masque de sous-réseau. . . . . . . . . : ' + v(d.mask));
    const suite = (T, x) => { const G = T.concat(x != null ? n2ip(x) : []); return (G.length ? G : ['']).join('\n' + ' '.repeat(44)); }; L.push('   Passerelle par défaut. . . . . . . . . : ' + suite(v6.gw, d.gw)); if (tout) { if (d.dhcpSrv) L.push('   Serveur DHCP . . . . . . . . . . . . . : ' + srvIp(N, d)); L.push('   Serveurs DNS. . . . . . . . . . . . . .: ' + suite(v6.dns, d.dns)); }
    if (d.ip == null) L.push('', v6.adr.length ? '(Ce PC n\'a pas d\'adresse IPv4.)' : '(Ce PC n\'a pas encore d\'adresse IP.)'); L.push(...VPN.ipc(d, tout)); return { out: L.join('\n') + '\n' }; }
  // Changer l'adresse (et la passerelle) du PC : netsh interface ip set address "Ethernet" static <IP> <masque> <passerelle>
  const ns = /^netsh\s+interface\s+ip(?:v4)?\s+set\s+address\s+(?:name=)?"?[^"]+?"?\s+(?:source=)?static\s+(?:address=)?(\S+)\s+(?:mask=)?(\S+)(?:\s+(?:gateway=)?(\S+))?$/i.exec(t);
  if (ns) { const a = ip2n(ns[1]), mk = ip2n(ns[2]), g = ns[3] ? ip2n(ns[3]) : null; if (a == null || mk == null || plen(mk) < 0 || (ns[3] && g == null)) return { out: 'Le paramètre est incorrect.' }; d.ip = a; d.mask = mk; d.gw = g; if (d.role !== 'srv') d.dhcp = false; d.arp = {}; d.seen['netsh'] = true; return { out: '' }; }
  if (/^netsh\b/.test(tl)) return { out: 'Syntaxe : netsh interface ip set address "Ethernet" static <adresse IP> <masque> <passerelle>' };
  if (/^arp\s+-d(\s+\*)?$/.test(tl)) { d.arp = {}; d.glbpFwd = {}; return { out: '' }; }
  if (/^arp\s+-a$/.test(tl)) { const e = Object.entries(d.arp || {}); d.seen['arp -a'] = true; for (const [a, mac] of e) { d.arpLog = (d.arpLog || []).concat(a + '=' + mac).slice(-20); }
    return { out: e.length ? `\nInterface : ${n2ip(d.ip)} --- 0xb\n  Adresse Internet      Adresse physique      Type\n` + e.map(([a, mac]) => '  ' + a.padEnd(22) + mac.replace(/\./g, '').replace(/(..)(?!$)/g, '$1-').padEnd(22) + 'dynamique').join('\n') : 'Aucune entrée ARP trouvée.' }; }
  const tr = /^tracert\s+(\S+)$/.exec(tl);
  if (tr) { if (ip2n(tr[1]) == null) return { out: `Impossible de résoudre le nom système cible ${tr[1]}.` }; { const t0 = ip2n(tr[1]), nh = d.ip != null && netOf(t0, d.mask) === netOf(d.ip, d.mask) ? t0 : d.gw; if (nh == null || !(d.arp || {})[n2ip(nh)]) pcArp(N, d, t0); } const r = ping(N, d.id, tr[1]); d.seen['tracert ' + tr[1]] = r.ok; if (r.ok && r.path && r.path.length) d.seen['via ' + tr[1]] = r.path[0];
    const hopsL = (r.path || []).map(n => typeof n === 'number' ? n2ip(n) : n); if (r.ok && hopsL[hopsL.length - 1] !== tr[1]) hopsL.push(tr[1]);
    const L = hopsL.map((a, k) => `  ${k + 1}    ${k ? '13 ms    13 ms    13 ms' : '<1 ms    <1 ms    <1 ms'}  ${a}`); if (!r.ok) { const y = pourquoiPc(N, d, r); if (y && y.ip && r.why !== 'loop') { if (hopsL.length && hopsL[hopsL.length - 1] === y.ip) L.pop(); L.push(`  ${L.length + 1}  ${y.ip}  rapports : ${y.c}`); } else if (y && !y.ip) L.push(`  1     ${y.c}`); else L.push(`  ${hopsL.length + 1}     *        *        *     Délai d'attente de la demande dépassé.`); }
    return { out: `\nDétermination de l'itinéraire vers ${tr[1]} avec un maximum de 30 sauts.\n\n${L.join('\n')}\n\n${r.ok ? 'Itinéraire déterminé.' : '(Le simulateur s\'arrête au premier saut sans réponse.)'}` }; }
  const m = /^ping\s+(?:-t\s+)?(\S+)(\s+-t)?$/.exec(tl.replace(/\s+-n\s+\d+/, '')), pt = /(^ping\s+-t\s)|(\s-t$)/.test(tl), nb = Math.max(1, Math.min(10, +(/\s-n\s+(\d+)/.exec(tl) || [0, 4])[1]));
  if (m) {
    if (ip2n(m[1]) == null) return { out: `La requête Ping n'a pas pu trouver l'hôte ${m[1]}. Vérifiez le nom et essayez à nouveau.` };
    pcArp(N, d, ip2n(m[1]));
    const r = ping(N, d.id, m[1], { record: true }); d.seen['ping ' + m[1]] = r.ok; if (!r.ok) d.seen['pingKO ' + m[1]] = true; else delete d.seen['pingKO ' + m[1]]; d.seen['via ' + m[1]] = r.ok && r.path && r.path.length ? r.path[0] : null; if (d.gw != null) d.seen['ping ' + m[1] + ' gw ' + n2ip(d.gw)] = r.ok;
    const y = r.ok ? null : pourquoiPc(N, d, r), rep = r.ok || (y && y.rep), k = rep ? nb : 0;
    const ligne = r.ok ? `Réponse de ${m[1]} : octets=32 temps<1ms TTL=${(N.devs[r.at].kind === 'pc' && r.at !== d.id ? N.devs[r.at].hote === 'lin' ? 64 : 128 : r.at === d.id ? 128 : 255) - (r.hops || 0)}` : y ? y.t : 'Délai d\'attente de la demande dépassé.';
    return { out: `\nEnvoi d'une requête 'Ping'  ${m[1]} avec 32 octets de données :\n${Array(nb).fill(ligne).join('\n')}\n\nStatistiques Ping pour ${m[1]}:\n    Paquets : envoyés = ${nb}, reçus = ${k}, perdus = ${nb - k} (perte ${rep ? 0 : 100}%),` + (r.ok ? '\nDurée approximative des boucles en millisecondes :\n    Minimum = 0ms, Maximum = 0ms, Moyenne = 0ms' : rep ? `\n(Attention : ces ${nb} « reçus » sont des messages d'erreur, pas des réponses de ${m[1]}. Le ping a échoué.)` : '') + (pt ? `\n(ping -t : sur un vrai PC, le ping continue jusqu'à Ctrl+C. Ici, ${nb} envois : pour simuler une panne « pendant » le ping, coupe le lien puis relance le ping.)` : '') };
  }
  const c = /^curl\s+(?:https?:\/\/)?([0-9.]+)\/?$/.exec(tl);
  if (c) { if (ip2n(c[1]) == null) return { out: 'curl: (6) Could not resolve host: ' + c[1] }; const r = ping(N, d.id, c[1], { proto: 'tcp', dport: 80, record: true }); d.seen['curl ' + c[1]] = r.ok; return { out: r.ok ? '<html><body><h1>Serveur web TSSR<\/h1><p>La page s\'affiche : HTTP (TCP 80) passe.<\/p><\/body><\/html>' : 'curl: (28) Failed to connect to ' + c[1] + ' port 80: Timed out' }; }
  const tn = /^(?:test-netconnection|tnc)\s+(\S+)\s+-port\s+(\d+)$/.exec(tl);
  if (tn) { let a = tn[1]; if (ip2n(a) == null) { const R = dnsAsk(N, d, a); if (!R || R.ip == null) return { out: `AVERTISSEMENT : la résolution du nom ${a} a échoué` }; a = n2ip(R.ip); } const r = ping(N, d.id, a, { proto: 'tcp', dport: +tn[2], record: true }); d.seen['tnc ' + a + ' ' + tn[2]] = r.ok; return { out: `\nComputerName     : ${tn[1]}\nRemoteAddress    : ${a}\nRemotePort       : ${tn[2]}\nSourceAddress    : ${d.ip != null ? n2ip(d.ip) : ''}\nTcpTestSucceeded : ${r.ok ? 'True' : 'False'}\n` }; }
  if (tl === 'help' || tl === '?') return { out: 'Commandes disponibles sur ce PC : Test-NetConnection <IP ou nom> -Port <port>, ipconfig, ipconfig /renew, ipconfig /release, ipconfig /all, ping <IP> (ou ping -t <IP>, ping -n <nombre> <IP>), tracert <IP>, route print, netstat -an, getmac, hostname, arp -a, arp -d, nslookup <nom>, curl http://<IP ou nom>, ssh -l <utilisateur> <IP>, telnet <IP>, netsh interface ip set address "Ethernet" static <IP> <masque> <passerelle>\nEn IPv6 : ping <adresse IPv6>, tracert <adresse IPv6>, curl http://[<adresse IPv6>]/, ipconfig /renew6, netsh interface ipv6 show addresses, netsh interface ipv6 show neighbors, netsh interface ipv6 add address "Ethernet" <adresse>/<longueur>, netsh interface ipv6 add route ::/0 "Ethernet" <passerelle>' };
  { const h = HORS.pc(N, d, t); if (h != null) return { out: h }; }
  return { out: `'${t.split(/\s+/)[0]}' n'est pas reconnu en tant que commande interne\nou externe, un programme exécutable ou un fichier de commandes.` };
}

/* ---------- Réseaux de départ ---------- */
function mkNet(devs, links) { const N = { devs: {}, links: [] }; for (const d of devs) N.devs[d.id] = d; N.links = links.map(([a, ia, b, ib]) => [a, canon(N, a, ia), b, canon(N, b, ib)]); return N; }
function canon(N, dev, i) { if (N.devs[dev].kind === 'pc') return 'nic'; const p = parseIf(i); return p.base; }
function preset(N, dev, lines, save = true) { const d = N.devs[dev]; d.mode = 'priv'; for (const l of lines) { exec(N, dev, l); d.pend = null; } d.mode = 'user'; d.cur = null; d.seen = {}; if (save) d.startup = snap(d); }
const R = id => newDev('router', id), SW = id => newDev('switch', id);

/* Un test (ping, page web, SSH…) vient-il d'échouer ? */
const echec = (raw, out) => /^\s*(do\s+)?(ping|tracert|traceroute|tnc|test-netconnection|curl|telnet|ssh|nslookup)\b/i.test(raw || '') && /Délai d'attente de la demande|\.\.\.\.\.\s|Success rate is 0 percent|Défaillance générale|Could not resolve|a échoué|pas pu trouver|Impossible|TcpTestSucceeded *: *False|curl: \(|% (Connection|Destination)|délai de la requête/i.test(out || '');
/* Enregistrer un réseau : seules les interfaces modifiées sont gardées, pour rester léger */
function pack(n) {
  const o = JSON.parse(JSON.stringify(n, (k, v) => ['pend', 'hist', 'logq', 'remote', 'rsave'].includes(k) ? undefined : v));
  for (const [id, d] of Object.entries(o.devs)) { if (d.kind === 'pc') continue; if (saved(n.devs[id])) d.startup = 1; const ref = newDev(d.kind, id, d.model).ifs; for (const k in d.ifs) if (ref[k] && JSON.stringify(ref[k]) === JSON.stringify(d.ifs[k])) delete d.ifs[k]; }
  return o;
}
function unpack(o) {
  const n = JSON.parse(JSON.stringify(o));
  for (const [id, d] of Object.entries(n.devs)) { if (d.kind === 'pc') continue; const ref = newDev(d.kind, id, d.model).ifs, all = {}; for (const k in ref) all[k] = d.ifs[k] ? Object.assign(ref[k], d.ifs[k]) : ref[k]; for (const k in d.ifs) if (!all[k]) all[k] = d.ifs[k]; d.ifs = all; d.mode = 'user'; d.cur = null; }
  fixup(n); for (const d of Object.values(n.devs)) if (d.startup === 1) d.startup = snap(d);
  return n;
}
return { pack, unpack, set pont(x) { PONT = x; }, get pont() { return PONT; }, surveille: () => {}, l2graph, echec, cgOk, stpV, tempetes, natifs, bloques, aclPermit, isRt, isL3, assoc, LK, RAYON, ZONE, ZIF, fwSync, fwPass, svc, voixDe, l2path, l2flood, dhcpRequest, linkPeer, shortIf, dnsAsk, ip2n, n2ip, parseIf, newDev, newPC, macOf, mkNet, preset, exec: execTop, execRaw: exec, ctrlC, prompt, isDce, plen, pmask, netOf, isWild, eMetric, helpFor, complete, ping, build, snap, saved, ifStatus, R, SW, CMD, match, fixup, effectif,
  _: { SEC, ADM, V6, VPN, glob1, owns, loadSnap, psOn, fmtVlist, side, pwOk, dejaCh, secretHash, eMatch, add, HELP, HORS, CH5, CH7, IFT, ifSort, parseIf, isSwPort, physUp, forIfs, curIfs, setMode, clockNow, hop, deliver, lookup, memes, cdpOk, pingIos, remoteLogin, ospfCost, ospfRid, ospfPassif, ospfZones, ospfHello, eigrpRid, ifBwDly, eMetric, cfulLen, ageRt, sMac, portVu, svb, sStp, sAcl, stpV, runCfg, court, fhCfg, dateIos, macOf, aclPermit, exec, doSave, confirm, isL3, isRt, arpNote, enterIf, CGP, cgPorts, KW: PORTS, PROMPT } };
})();
if (typeof module !== 'undefined') module.exports = CiscoSim;

