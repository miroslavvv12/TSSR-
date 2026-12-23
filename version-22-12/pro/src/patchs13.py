# ---------- simulateur réseau : nouveaux appareils, plan moderne, exercices proches du réel ----------
import re as _re
def L(a,b,n=1): m('labs',a,b,n)

# --- moteur : qui route, qui commute
L("const snap = d => JSON.stringify(CFG.map(k => d[k]));","""// Routage : un routeur (ou un pare-feu, ou Internet), et un switch de couche 3 dont « ip routing » est activé
const isRt = d => d.kind === 'router' || (d.kind === 'switch' && !!d.iprt), isL3 = d => d.kind === 'switch' && d.model === '3560';
const kOk = (c, d) => !c.kind || c.kind === d.kind || (isL3(d) && (c.kind === 'l3' || (c.kind === 'router' && !c.p.includes('nat'))));
const snap = d => JSON.stringify(CFG.map(k => d[k]).concat(d.iprt ? [1] : []));""")
L("dd && dd[i] !== undefined ? dd[i] : def[k]; }); fixDev(d);","dd && dd[i] !== undefined ? dd[i] : def[k]; }); if (isL3(d)) d.iprt = !!(dd && dd[CFG.length]); fixDev(d);")
L("(CMD[mode] || []).filter(c => !c.kind || c.kind === d.kind)","(CMD[mode] || []).filter(c => kOk(c, d))")
L("(CMD[d.mode] || []).filter(c => !c.kind || c.kind === d.kind)","(CMD[d.mode] || []).filter(c => kOk(c, d))",2)
L("const isSwPort = (d, n) => d.kind === 'switch' && !n.startsWith('Vlan');","const isSwPort = (d, n) => d.kind === 'switch' && !/^Vlan|^Loop/.test(n) && !(d.ifs[n] && d.ifs[n].routed);")
L("  Object.assign(d, defaults(kind, model));\n  return d;","  Object.assign(d, defaults(kind, model));\n  if (model === 'FW') { d.fw = { rules: [{ on: 'LAN', act: 'pass', proto: 'any', src: 'LAN', dst: 'any', port: '' }], fwd: [], nat: true }; d.hostname = id; fwSync(d); }\n  if (model === 'NET') { d.role = 'net'; d.hostname = 'Internet'; d.recs = [['www.exemple.com', '198.51.100.10'], ['dns.google', '8.8.8.8']]; }\n  return d;")
L("  if (kind === 'router') { for (const n of [","""  if (kind === 'ap') { d.hostname = 'Borne'; d.ifs.GigabitEthernet0 = blankIf(false); d.ssids = []; return d; }
  if (model === 'FW') { for (const n of Object.keys(ZONE)) d.ifs[n] = blankIf(false); return d; }
  if (model === 'NET') { [['0/0', '203.0.113.1', 30], ['0/1', '203.0.113.5', 30], ['0/2', '203.0.113.9', 30]].forEach(([n, a, p]) => { d.ifs['GigabitEthernet' + n] = Object.assign(blankIf(false), { ip: ip2n(a), mask: pmask(p) }); }); d.ifs.Loopback0 = Object.assign(blankIf(false), { ip: ip2n('8.8.8.8'), mask: pmask(32) }); d.ifs.Loopback1 = Object.assign(blankIf(false), { ip: ip2n('198.51.100.10'), mask: pmask(32) }); return d; }
  if (kind === 'router') { for (const n of [""")
L("function linkPeer(N, dev, ifn) { for (const [a, ia, b, ib] of N.links) {","""/* Wi-Fi : un poste s'associe à la borne allumée la plus proche qui diffuse son réseau (SSID), si la clé est bonne. La liaison compte ensuite comme un câble. */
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
function fwPass(d, inIf, k) {
  for (const r of d.fw.rules) { if (r.on !== ZONE[inIf]) continue; if (r.proto !== 'any' && r.proto !== k.proto) continue; if (r.port && +r.port !== k.dport) continue; if (!fwAdr(d, r.src, k.src) || !fwAdr(d, r.dst, k.dst)) continue; return r.act === 'pass'; }
  return false;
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
function linkPeer(N, dev, ifn, tous) { for (const [a, ia, b, ib] of tous ? N.links : LK(N)) {""")
L("  if (d.kind === 'pc') return { up: true, untag: dev + ':nic', tag: {} };\n","""  if (d.off) return { up: false };
  // Téléphone IP : sa prise « pc » prolonge le port du switch ; sa voix part dans le VLAN voix annoncé par le switch
  if (d.role === 'voip') { if (ifn === 'pc') return { up: true, untag: dev + ':pt', tag: {} }; const v = voixDe(N, dev); return v ? { up: true, untag: dev + ':pt', tag: { [v]: dev + ':nic' } } : { up: true, untag: dev + ':nic', tag: {} }; }
  if (d.kind === 'pc') return { up: true, untag: dev + ':nic', tag: {} };
  if (d.kind === 'ap') { const cle = s => dev + (s.vlan ? ':v' + s.vlan : ':br'); if (/^wl/.test(ifn)) { const s = d.ssids[+ifn.slice(2)]; return s ? { up: true, untag: cle(s), tag: {} } : { up: false }; } const tag = {}; for (const s of d.ssids) if (s.vlan) tag[s.vlan] = cle(s); return { up: true, untag: dev + ':br', tag }; }
""")
L("function side(N, dev, ifn) {","function voixDe(N, dev) { const l = N.links.find(x => !x[4] && ((x[0] === dev && x[1] === 'nic') || (x[2] === dev && x[3] === 'nic'))); if (!l) return 0; const [o, f] = l[0] === dev ? [l[2], l[3]] : [l[0], l[1]], i = N.devs[o].kind === 'switch' && N.devs[o].ifs[f]; return i && i.mode === 'access' && i.voice && N.devs[o].vlans[i.voice] ? i.voice : 0; }\nfunction side(N, dev, ifn) {")
L("  if (d.kind === 'router') { const tag = {}; for (const [n, s] of","  if (i.routed) return { up: true, untag: dev + ':' + ifn, tag: {} };\n  if (d.kind === 'router') { const tag = {}; for (const [n, s] of")
L("return { up: true, untag: d.vlans[i.vlan] ? dev + ':v' + i.vlan : null, tag: {} };","return { up: true, untag: d.vlans[i.vlan] ? dev + ':v' + i.vlan : null, tag: i.voice && d.vlans[i.voice] ? { [i.voice]: dev + ':v' + i.voice } : {} };")
L("  if (i.shut) return ['administratively down', 'down'];\n","  if (d.off) return ['down', 'down'];\n  if (i.shut) return ['administratively down', 'down'];\n")
L("return p.mode === 'trunk' ? (allowedHas(p.allowed, v)) : p.vlan === v; });","return p.mode === 'trunk' ? (allowedHas(p.allowed, v)) : p.vlan === v || p.voice === v; });")
L("  for (const [a, ia, b, ib] of N.links) { const sa = side(N, a, ia), sb = side(N, b, ib); if (!sa.up || !sb.up) continue;","  for (const d of Object.values(N.devs)) if (d.role === 'voip' && !d.off && !voixDe(N, d.id)) u(d.id + ':nic', d.id + ':pt');\n  for (const [a, ia, b, ib] of LK(N)) { const sa = side(N, a, ia), sb = side(N, b, ib); if (!sa.up || !sb.up) continue;")
L("  for (const d of Object.values(N.devs)) {\n    if (d.kind === 'pc') { if (d.ip != null)","  for (const d of Object.values(N.devs)) {\n    if (d.off) continue;\n    if (d.kind === 'pc') { if (d.ip != null)")
L("if (d.kind === 'router') C.rt[d.id] = rtable(C, d);","if (isRt(d)) C.rt[d.id] = rtable(C, d);")
for k in ['rip','ospf','eigrp']:
    L(f"filter(d => d.kind === 'router' && d.{k});",f"filter(d => isRt(d) && d.{k});")
L("some(d => d.kind === 'router' && d.eigrp)","some(d => isRt(d) && d.eigrp)")
L("{ if (d.kind !== 'router') continue;\n    for (const [n, i] of Object.entries(d.ifs)) for (const proto","{ if (!isRt(d)) continue;\n    for (const [n, i] of Object.entries(d.ifs)) for (const proto")
L("some(d => d.kind === 'router' && Object.values(d.ifs).some(i => i.hsrp || i.glbp))","some(d => isRt(d) && Object.values(d.ifs).some(i => i.hsrp || i.glbp))")
L("  if (d.kind === 'switch') { const sv = C.owners","  if (d.kind === 'switch' && !d.iprt) { const sv = C.owners")
# transport d'un paquet
L("    if (d.kind === 'router' && inIf) {\n","    if (isRt(d) && inIf) {\n")
L("if (t) Object.assign(pkt, t); }\n    }\n    if (owns(C, dev, pkt.dst))","if (t) Object.assign(pkt, t); }\n      if (d.fw && !pkt.ret && !fwPass(d, inIf, pkt)) return { ok: false, why: 'fw', dev, path };\n    }\n    if (owns(C, dev, pkt.dst))")
L("    const h = hop(C, dev, pkt.dst); if (!h)","    if (inIf && !isRt(d)) return { ok: false, why: 'l2', dev, path };\n    const h = hop(C, dev, pkt.dst); if (!h)")
L("    if (d.kind === 'router' && !origin) {","    if (isRt(d) && !origin) {")
L("if (C.N.devs[nx.dev].kind === 'router') { const ri","if (isRt(C.N.devs[nx.dev])) { const ri")
L("if (C.N.devs[nx.dev].kind === 'router' && !owns(","if (isRt(C.N.devs[nx.dev]) && !owns(")
L("if (!((t.kind === 'pc' && t.web && opt.dport === 80) || (t.kind !== 'pc' && (opt.dport === 22 || opt.dport === 23)))) ok = false; }","if (!svc(t, opt.dport)) { ok = false; a.why = 'svc'; } }")
L("bp = { src: a.pkt.dst,","bp = { ret: true, src: a.pkt.dst,")
L("return { ok, hops: a.hops || 0, why: a.why, at: a.dev, path: a.path || [], aller: a.ok,","return { ok, hops: a.hops || 0, why: a.why, at: a.dev, path: a.path || [], aller: a.ok && a.why !== 'svc',")
L("  N.links.forEach(([a, ia, b, ib], i) => { const sa = side","  for (const d of Object.values(N.devs)) if (d.role === 'voip' && !voixDe(N, d.id)) add(d.id + ':nic', d.id + ':pt', -1, d.id, d.id);\n  LK(N).forEach(([a, ia, b, ib], i) => { const sa = side")
L("const e = prev[k][1]; out.unshift([e[1], e[2], e[3]]); } return out;","const e = prev[k][1]; if (e[1] >= 0) out.unshift([e[1], e[2], e[3]]); } return out;")
# DNS : serveur interne (qui interroge Internet pour les noms qu'il ne connaît pas) ou DNS public
i0=MODS['labs'].index("function dnsAsk(N, d, name)");i1=MODS['labs'].index("\n",i0)
MODS['labs']=MODS['labs'][:i0]+"""function dnsAsk(N, d, name) {
  if (d.dns == null) return null; const q53 = (a, x) => ping(N, a, x, { proto: 'udp', dport: 53 }).ok, pub = ip2n('8.8.8.8'), nom = name.toLowerCase().replace(/\\.$/, '');
  const s = Object.values(N.devs).find(x => !x.off && ((x.kind === 'pc' && x.ip === d.dns && x.dnsOn) || (x.role === 'net' && d.dns === pub))); if (!s || !q53(d.id, d.dns)) return null;
  const cherche = x => (x.recs || []).find(y => y[0].toLowerCase() === nom); let r = cherche(s);
  if (!r && s.kind === 'pc') { const w = Object.values(N.devs).find(x => x.role === 'net' && !x.off); if (w && q53(s.id, pub)) r = cherche(w); }
  return { ip: r ? ip2n(r[1]) : null, srv: s };
}"""+MODS['labs'][i1:]
# DHCP
L("const r = N.devs[o.dev]; if (r.kind !== 'router' && !r.dhcpOn) continue;","const r = N.devs[o.dev]; if (!srvDh(r)) { if (!r.ifs || r.ifs[o.ifn].helper == null) continue; }")
L("(N.devs[so.dev].kind !== 'router' && !N.devs[so.dev].dhcpOn)","!srvDh(N.devs[so.dev])")
L("function dhcpRequest(N, pc) {","const srvDh = r => r.kind === 'router' || isL3(r) || !!r.dhcpOn;\nfunction dhcpRequest(N, pc) {\n  if (pc.off) return null;")
# commandes du switch de couche 3
L("  d.cur = n; setMode(d, d.kind === 'switch' ? 'swport' : 'if'); return '';","  d.cur = n; setMode(d, isSwPort(d, n) ? 'swport' : 'if'); return '';")
L("if (p.type === 'Loopback') { if (d.kind !== 'router')","if (p.type === 'Loopback') { if (d.kind !== 'router' && !isL3(d))")
L("add('swport ifr', 'switchport mode trunk', (N, d) => { forIfs(N, d, i => { if (i.ps) return;","add('swport ifr', 'switchport mode trunk', (N, d) => { if (isL3(d) && curIfs(d).some(n => !d.ifs[n].tenc)) return 'Command rejected: An interface whose trunk encapsulation is \"Auto\" can not be configured to \"trunk\" mode.'; forIfs(N, d, i => { if (i.ps) return;")
L("/* ---------- Affichages ---------- */\nfunction runCfg","""/* --- Switch de couche 3 (3560) --- */
add('conf', 'ip routing', (N, d) => { d.iprt = true; return ''; }, 'l3');
add('conf', 'no ip routing', (N, d) => { d.iprt = false; return ''; }, 'l3');
add('conf', 'ip routing', () => '', 'router');
add('swport ifr', 'no switchport', (N, d) => { forIfs(N, d, i => { i.routed = true; i.mode = 'access'; i.vlan = 1; i.ps = null; }); if (!Array.isArray(d.cur)) setMode(d, 'if'); return ''; }, 'l3');
add('if', 'switchport', (N, d) => { if (d.cur.startsWith('Loopback')) return '% Invalid input detected at \\'^\\' marker.'; const i = d.ifs[d.cur]; delete i.routed; i.ip = i.mask = null; setMode(d, 'swport'); return ''; }, 'l3');
for (const c of CMD.if.slice()) if (/^(no )?(standby|ip access-group|ip ospf)\\b/.test(c.p.join(' '))) CMD.svi.push(Object.assign({}, c, { kind: 'l3' }));
for (const pr of ['ospf', 'rip', 'eigrp']) for (const c of CMD.conf) if (c.p[0] === 'router' && c.p[1] === pr) { const f = c.fn; c.fn = (N, d, a, r) => isL3(d) && !d.iprt ? 'IP routing not enabled' : f(N, d, a, r); }

/* ---------- Affichages ---------- */
function runCfg""")
L("  if (d.kind === 'switch') { p('!'); p('spanning-tree mode '","  if (d.iprt) { p('!'); p('ip routing'); }\n  if (d.kind === 'switch') { p('!'); p('spanning-tree mode '")
L("      p(i.ip != null ? ' ip address '","      if (i.routed) p(' no switchport');\n      p(i.ip != null ? ' ip address '")
L("  if (d.kind === 'router') { p('ip classless');","  if (d.kind === 'router' || isL3(d)) { p('ip classless');")
L("['show ip route', (N, d) => d.kind === 'router' ? sir(N, d)","['show ip route', (N, d) => isRt(d) ? sir(N, d)")
# postes : HTTPS, partage, impression
L("  if (tl === 'help' || tl === '?') return { out: 'Commandes disponibles sur ce PC :","""  const tn = /^(?:test-netconnection|tnc)\\s+(\\S+)\\s+-port\\s+(\\d+)$/.exec(tl);
  if (tn) { let a = tn[1]; if (ip2n(a) == null) { const R = dnsAsk(N, d, a); if (!R || R.ip == null) return { out: `AVERTISSEMENT : la résolution du nom ${a} a échoué` }; a = n2ip(R.ip); } const r = ping(N, d.id, a, { proto: 'tcp', dport: +tn[2], record: true }); d.seen['tnc ' + a + ' ' + tn[2]] = r.ok; return { out: `\\nComputerName     : ${tn[1]}\\nRemoteAddress    : ${a}\\nRemotePort       : ${tn[2]}\\nSourceAddress    : ${d.ip != null ? n2ip(d.ip) : ''}\\nTcpTestSucceeded : ${r.ok ? 'True' : 'False'}\\n` }; }
  if (tl === 'help' || tl === '?') return { out: 'Commandes disponibles sur ce PC : Test-NetConnection <IP ou nom> -Port <port>,""")
L("return { l2path, dhcpRequest, linkPeer,","return { aclPermit, isRt, isL3, assoc, LK, RAYON, ZONE, ZIF, fwSync, fwPass, svc, voixDe, l2path, dhcpRequest, linkPeer,")

# --- interface du simulateur : fichier à part ; exercices proches du réel ajoutés aux 14 premiers
_a=MODS['labs'].index("/* =====================================================================\n   Constructeur de réseau : plan (poser");_b=MODS['labs'].index("\n})();\n",_a)+7
MODS['labs']=MODS['labs'][:_a]+R('js/netlab.js')+MODS['labs'][_b:]
L("E.sort((x, y) => x.niv - y.niv);",R('js/netexos2.js')+"\nE.sort((x, y) => FAM.indexOf(x.fam || 'app') - FAM.indexOf(y.fam || 'app') || x.niv - y.niv);")
L("const kindOf = id => /^R\\d|^FAI/.test(id) ? 'router' : /^SW/.test(id) ? 'switch' : /^SRV|^WEB/.test(id) ? 'srv' : 'pc';","const kindOf = id => /^R\\d|^FAI/.test(id) ? 'router' : /^SW/.test(id) ? 'switch' : /^SRV|^WEB/.test(id) ? 'srv' : ({ MLS: 'mls', FW: 'fw', NET: 'net', AP: 'ap', LAP: 'lap', TEL: 'tel', IMP: 'imp', VOIP: 'voip' })[id.replace(/\\d+$/, '')] || 'pc';")
L("if (k === 'switch') return S.newDev('switch', id); const d = S.newPC(id); d.dhcp = false;","if (k === 'switch') return S.newDev('switch', id); if (k === 'mls') return S.newDev('switch', id, '3560'); if (k === 'fw') return S.newDev('router', id, 'FW'); if (k === 'net') return S.newDev('router', id, 'NET'); if (k === 'ap') return S.newDev('ap', id); const d = S.newPC(id); d.dhcp = false; if (['lap', 'tel', 'imp', 'voip'].includes(k)) d.role = k; if (k === 'lap' || k === 'tel') { d.wifi = { ssid: '', cle: '' }; d.dhcp = true; } if (k === 'voip') d.dhcp = true;")
L("function setSrv(d, o) { if ('web' in o)","""// Pare-feu : { wan:[ip, préfixe, passerelle], lan:[ip, préfixe], dmz:[ip, préfixe], rules:[[zone, action, protocole, source, destination, port]], fwd:[[port, ip, port interne]], nat, dhcp:{LAN:[première, dernière, dns]} }
function setFw(d, o) {
  for (const [z, k] of [['WAN', 'wan'], ['LAN', 'lan'], ['DMZ', 'dmz']]) if (o[k]) { const i = d.ifs[S.ZIF[z]]; i.ip = ip(o[k][0]); i.mask = S.pmask(o[k][1]); if (z === 'WAN') d.routes = o[k][2] ? [{ net: 0, mask: 0, nh: ip(o[k][2]) }] : []; }
  if (o.rules) d.fw.rules = o.rules.map(([on, act, proto, src, dst, port]) => ({ on, act, proto, src, dst, port: port ? String(port) : '' })); if (o.fwd) d.fw.fwd = o.fwd.map(([port, a, lport]) => ({ proto: 'tcp', port: String(port), ip: a, lport: String(lport || port) })); if ('nat' in o) d.fw.nat = !!o.nat;
  if (o.dhcp) for (const z of ['LAN', 'DMZ']) { const c = o.dhcp[z]; if (c === undefined) continue; const i = d.ifs[S.ZIF[z]]; delete d.dhcp.pools[z]; if (c && i.ip != null) { const nt = S.netOf(i.ip, i.mask), bc = (nt | ~i.mask) >>> 0, a = ip(c[0]), b = ip(c[1]); d.dhcp.pools[z] = { net: nt, mask: i.mask, gw: i.ip, dns: ip(c[2]), first: c[0], last: c[1] }; d.dhcp.excl = d.dhcp.excl.filter(x => S.netOf(x[0], i.mask) !== nt); if (a > nt + 1) d.dhcp.excl.push([nt + 1, a - 1]); if (b < bc - 1) d.dhcp.excl.push([b + 1, bc - 1]); } }
  S.fwSync(d);
}
function setSrv(d, o) { if ('smb' in o) d.smb = !!o.smb; if ('web' in o)""")
L("for (const [id, c] of Object.entries(o.srv || {})) setSrv(N.devs[id], c);","""for (const [id, c] of Object.entries(o.srv || {})) setSrv(N.devs[id], c); for (const [id, c] of Object.entries(o.fw || {})) setFw(N.devs[id], c);
  for (const [id, c] of Object.entries(o.ap || {})) N.devs[id].ssids = c.map(([nom, cle, vlan]) => ({ nom, cle: cle || '', vlan: vlan || null })); for (const [id, c] of Object.entries(o.wifi || {})) N.devs[id].wifi = { ssid: c[0], cle: c[1] || '' };
  for (const [id, c] of Object.entries(o.nom || {})) N.devs[id].nom = c; if (o.zones) N.zones = o.zones.map(([x, y, w, h, t]) => ({ x, y, w, h, t })); if (o.unlink) N.links = N.links.filter(l => !o.unlink.some(([a, b]) => (l[0] === a && l[2] === b) || (l[0] === b && l[2] === a)));""")
L("return { E, start, vals, apply, mk, setSrv, kindOf };","return { E, FAM, start, vals, apply, mk, setSrv, setFw, kindOf };")
L("  for (const [a, ia, b, ib] of o.links || []) N.links.push([a, ia ? S.parseIf(ia).base : 'nic', b, ib ? S.parseIf(ib).base : 'nic']);","  const pf = x => !x ? 'nic' : x === 'pc' ? 'pc' : S.parseIf(x).base; for (const [a, ia, b, ib] of o.links || []) N.links.push([a, pf(ia), b, pf(ib)]);")

# --- page : palette d'appareils, outils, zoom
r("""          <div class="nl-tools" role="toolbar" aria-label="Outils">
            <span class="nl-grp" id="nlAdd"></span>
            <span class="nl-grp"><button class="link" id="nlLab" title="Affiche ou cache les ports et les adresses sur le plan">Cacher les ports et adresses</button></span>
            <span class="nl-grp" id="nlTool"></span>
          </div>""","""          <div class="nl-pal" id="nlAdd" role="toolbar" aria-label="Appareils à poser"></div>
          <div class="nl-tools" role="toolbar" aria-label="Outils"><span class="nl-grp" id="nlTool"></span><span class="nl-grp" id="nlHist"></span></div>""")
r('<div class="nl-pop" id="nlPop" hidden></div></div>','<div class="nl-pop" id="nlPop" hidden></div></div>')
r('<div class="nl-msg" id="nlMsg" role="status" aria-live="polite"></div>','<div class="nl-bas"><div class="nl-msg" id="nlMsg" role="status" aria-live="polite"></div><div class="nl-zoom" id="nlZoom"></div></div>')
_i=s.index("<p>Comme dans Packet Tracer");_j=s.index("</p>",_i)+4
s=s[:_i]+"<p>Comme dans Packet Tracer\u00a0: tu poses, tu branches, tu configures, puis tu regardes les paquets circuler. Monte un réseau d'après la demande d'un client, ou reprends un réseau qui existe déjà.</p>"+s[_j:]

# --- EtherChannel et vrai calcul du spanning-tree
m('labs',"function enterIf(N, d, name) {\n","""const cgPorts = (d, g) => Object.keys(d.ifs).filter(n => d.ifs[n].cg && d.ifs[n].cg.n === g).sort(ifSort);
const CGP = { active: 'LACP', passive: 'LACP', desirable: 'PAgP', auto: 'PAgP', on: '-' };
/* Un port est dans l'agrégat si les deux côtés s'entendent : même protocole, un côté qui parle, même mode de port */
function cgOk(N, d, n) {
  const i = d.ifs[n], p = i && i.cg && physUp(N, d.id, n) && linkPeer(N, d.id, n), o = p && N.devs[p[0]], j = o && o.kind === 'switch' && o.ifs[p[1]]; if (!j || !j.cg || i.mode !== j.mode) return false;
  const a = i.cg.mode, b = j.cg.mode; return a === 'on' || b === 'on' ? a === b : CGP[a] === CGP[b] && !(['passive', 'auto'].includes(a) && ['passive', 'auto'].includes(b));
}
function sEth(N, d) {
  const G = [...new Set(Object.values(d.ifs).filter(i => i.cg).map(i => i.cg.n))].sort((a, b) => a - b), L = ['Flags:  D - down        P - bundled in port-channel', '        I - stand-alone s - suspended', '        S - Layer2      U - in use', '', 'Number of channel-groups in use: ' + G.length, 'Number of aggregators:           ' + G.length, '', 'Group  Port-channel  Protocol    Ports', '------+-------------+-----------+-----------------------------------------------'];
  for (const g of G) { const P = cgPorts(d, g), f = n => !physUp(N, d.id, n) ? 'D' : cgOk(N, d, n) ? 'P' : CGP[d.ifs[n].cg.mode] === '-' ? 's' : 'I', u = P.some(n => f(n) === 'P'); L.push(String(g).padEnd(7) + ('Po' + g + '(S' + (u ? 'U' : 'D') + ')').padEnd(16) + CGP[d.ifs[P[0]].cg.mode].padEnd(12) + P.map(n => shortIf(n) + '(' + f(n) + ')').join('  ')); }
  return L.join('\\n');
}
/* Spanning-tree d'un VLAN : racine, coût, port racine et ports bloqués ; un agrégat compte pour un seul lien */
function stpV(N, v) {
  const W = Object.values(N.devs).filter(d => d.kind === 'switch' && !d.off && d.vlans && d.vlans[v]), por = (d, n) => isSwPort(d, n) && physUp(N, d.id, n) && (d.ifs[n].mode === 'trunk' ? allowedHas(d.ifs[n].allowed, v) : d.ifs[n].vlan === v);
  const bid = {}, ix = (d, n) => Object.keys(N.devs[d].ifs).indexOf(n), E = new Map(); for (const d of W) bid[d.id] = String((d.stp.prio[v] != null ? d.stp.prio[v] : 32768) + v).padStart(6, '0') + macOf(d.id + ':bridge');
  for (const [a, ia, b, ib] of LK(N)) { if (a === b || !bid[a] || !bid[b] || !por(N.devs[a], ia) || !por(N.devs[b], ib)) continue; const k = cgOk(N, N.devs[a], ia) ? a + N.devs[a].ifs[ia].cg.n + b : a + ia, e = E.get(k); if (e) { e.P[a].push(ia); e.P[b].push(ib); } else E.set(k, { a, b, P: { [a]: [ia], [b]: [ib] } }); }
  const L = [...E.values()]; for (const e of L) { const q = e.P[e.a].length, g = [e.a, e.b].every(x => e.P[x].every(n => n.startsWith('Gig'))); e.c = g ? [4, 3][q > 1 ? 1 : 0] : q > 3 ? 8 : [19, 12, 9][q - 1]; for (const x of [e.a, e.b]) e.P[x].sort(ifSort); }
  const R = {}; for (const id of Object.keys(bid).sort((x, y) => bid[x] < bid[y] ? -1 : 1)) {
    if (R[id]) continue; R[id] = { root: id, d: 0, bid }; let ch = true;
    while (ch) { ch = false; for (const e of L) for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) { const s = R[x]; if (!s || s.root !== id || y === id) continue; const k = [String(s.d + e.c).padStart(6, '0'), bid[x], String(ix(x, e.P[x][0])).padStart(4, '0')].join(), t = R[y]; if (!t || k < t.k) { R[y] = { root: id, d: s.d + e.c, k, rp: e.P[y], bid }; ch = true; } else if (t.e === e && k !== t.k) t.k = k; } }
  }
  const blk = {}; for (const e of L) { const f = x => String(R[x].d).padStart(6, '0') + bid[x], y = f(e.a) < f(e.b) ? e.b : e.a; if (!(R[y].rp && R[y].rp[0] === e.P[y][0])) for (const n of e.P[y]) blk[y + ':' + n] = 1; }
  return { R, blk };
}
/* Ports bloqués pour l'affichage du plan : ceux qui ne servent à aucun VLAN où il y a des postes */
function bloques(N) { const S0 = Object.values(N.devs).filter(d => d.kind === 'switch'); if (S0.length < 2) return {}; const V = new Set(), A = new Set(); for (const d of S0) { for (const n in d.ifs) if (isSwPort(d, n) && d.ifs[n].mode === 'access' && physUp(N, d.id, n)) A.add(d.ifs[n].vlan); for (const v in d.vlans) if (+v < 1002) V.add(+v); }
  const B = [...(A.size ? A : V)].slice(0, 16).filter(v => V.has(v)).map(v => stpV(N, v).blk), o = {}; if (B.length) for (const k in B[0]) if (B.every(b => b[k])) o[k] = 1; return o; }
function enterIf(N, d, name) {
  const po = /^po[a-z-]*\\s*(\\d+)$/i.exec(name); if (po && d.kind === 'switch') { const P = cgPorts(d, +po[1]); if (!P.length) return '% Port-channel' + po[1] + ' : aucun port dans ce groupe. Commence par channel-group sur les ports.'; d.cur = P; setMode(d, 'swport'); return ''; }
""")
m('labs',"add('conf if subif swport svi ifr', 'interface range IFR'","""add('conf if subif swport svi ifr', 'interface port-channel N', (N, d, [n]) => enterIf(N, d, 'po' + n), 'switch');
for (const M of Object.keys(CGP)) add('swport ifr', 'channel-group N mode ' + M, (N, d, [n]) => { n = +n; if (n < 1 || n > 48) return '% Invalid input detected at \\'^\\' marker.'; const neuf = !cgPorts(d, n).length, K = Object.values(d.ifs).find(i => i.cg && i.cg.n === n && CGP[i.cg.mode] !== CGP[M] && !curIfs(d).some(x => d.ifs[x] === i)); if (K) return 'Command rejected: the channel protocol of the group is already ' + CGP[K.cg.mode]; forIfs(N, d, i => { i.cg = { n, mode: M }; }); return neuf ? 'Creating a port-channel interface Port-channel ' + n : ''; }, 'switch');
add('swport ifr', 'no channel-group', (N, d) => { forIfs(N, d, i => { delete i.cg; }); return ''; }, 'switch');
add('conf if subif swport svi ifr', 'interface range IFR'""")
m('labs',"  ['show spanning-tree', (N, d) => sStp(N, d), 'switch'],","  ['show spanning-tree', (N, d) => sStp(N, d), 'switch'],\n  ['show etherchannel summary', (N, d) => sEth(N, d), 'switch'],")
m('labs',"      if (i.portfast) p(' spanning-tree portfast'); if (i.bpdug)","      if (i.cg) p(' channel-group ' + i.cg.n + ' mode ' + i.cg.mode);\n      if (i.portfast) p(' spanning-tree portfast'); if (i.bpdug)")
m('labs',"  for (const n of Object.keys(d.ifs).sort(ifSort)) {\n    const i = d.ifs[n]; p('interface ' + n);","""  if (d.kind === 'switch') for (const g of [...new Set(Object.values(d.ifs).filter(i => i.cg).map(i => i.cg.n))].sort((a, b) => a - b)) { const i = d.ifs[cgPorts(d, g)[0]]; p('interface Port-channel' + g); if (i.mode === 'trunk') { if (i.native !== 1) p(' switchport trunk native vlan ' + i.native); if (i.allowed) p(' switchport trunk allowed vlan ' + fmtVlist(i.allowed)); p(' switchport mode trunk'); } else if (i.vlan !== 1) p(' switchport access vlan ' + i.vlan); p('!'); }
  for (const n of Object.keys(d.ifs).sort(ifSort)) {
    const i = d.ifs[n]; p('interface ' + n);""")
s1=MODS['labs'];i=s1.index("    const key = d.id + ':v' + v; const sws =");j=s1.index("    L.push('');\n  }\n  return L.join('\\n');\n}\nfunction sipE",i)
MODS['labs']=s1[:i]+"""    const { R, blk } = stpV(N, v), me = R[d.id]; if (!me) { L.push('Spanning tree instance(s) for vlan ' + v + ' does not exist.'); continue; }
    const prio = id => +me.bid[id].slice(0, 6), isRoot = me.root === d.id, rp = me.rp, cgn = n => cgOk(N, d, n) ? d.ifs[n].cg.n : 0, nom = n => cgn(n) ? 'Port-channel' + cgn(n) : n;
    L.push('VLAN' + String(v).padStart(4, '0'), '  Spanning tree enabled protocol ' + (d.stp.mode === 'rapid-pvst' ? 'rstp' : 'ieee'), '  Root ID    Priority    ' + prio(me.root), '             Address     ' + macOf(me.root + ':bridge').toUpperCase());
    const ports = Object.keys(d.ifs).filter(n => isSwPort(d, n) && physUp(N, d.id, n) && (d.ifs[n].mode === 'trunk' ? allowedHas(d.ifs[n].allowed, v) : d.ifs[n].vlan === v)).sort(ifSort);
    L.push(isRoot ? '             This bridge is the root' : '             Cost        ' + me.d + '\\n             Port        ' + (cgn(rp[0]) ? 55 + cgn(rp[0]) : Object.keys(d.ifs).indexOf(rp[0]) + 1) + ' (' + nom(rp[0]) + ')');
    L.push('  Bridge ID  Priority    ' + prio(d.id) + '  (priority ' + (prio(d.id) - v) + ' sys-id-ext ' + v + ')', '             Address     ' + base.toUpperCase(), '', 'Interface        Role Sts Cost      Prio.Nbr Type', '---------------- ---- --- --------- -------- --------------------------------');
    const vu = {}; for (const n of ports) { const g = cgn(n); if (g) { if (vu[g]) continue; vu[g] = 1; } const gig = n.startsWith('Gig'), q = g ? cgPorts(d, g).filter(x => cgOk(N, d, x)).length : 1, c = gig ? (q > 1 ? 3 : 4) : q > 3 ? 8 : [19, 12, 9][q - 1]; L.push((g ? 'Po' + g : shortIf(n)).padEnd(17) + (rp && rp.includes(n) ? 'Root FWD ' : blk[d.id + ':' + n] ? 'Altn BLK ' : 'Desg FWD ') + String(c).padEnd(10) + ('128.' + (g ? 55 + g : Object.keys(d.ifs).indexOf(n) + 1)).padEnd(9) + (d.ifs[n].portfast ? 'P2p Edge' : 'P2p')); }
"""+s1[j:]
m('labs',"return { aclPermit, isRt,","return { cgOk, stpV, bloques, aclPermit, isRt,")
m('labs',"  [/^spanning-tree portfast$/, 'swport',","""  [/^channel-group \\d+ mode /, 'swport', 'Met le port dans un agrégat (EtherChannel) : plusieurs câbles comptent comme un seul. active et passive = LACP, desirable et auto = PAgP, on = sans négociation.'],
  [/^interface port-channel/, 'conf', 'Ouvre l\\'interface logique de l\\'agrégat : ce que tu y règles s\\'applique à tous ses câbles.'],
  [/^(do )?show etherchannel summary$/, 'priv', 'Résume les agrégats. SU = en service ; (P) = câble bien dans le groupe ; (I) ou (s) = les deux côtés ne s\\'entendent pas ; (D) = câble débranché.'],
  [/^spanning-tree portfast$/, 'swport',""")
m('labs',"  'banner': 'Define a login banner',","  'channel-group': 'Etherchannel/port bundling configuration', 'etherchannel': 'EtherChannel information', 'port-channel': 'Ethernet Channel of interfaces', 'summary': 'One-line summary per channel-group', 'active': 'Enable LACP unconditionally', 'passive': 'Enable LACP only if a LACP device is detected', 'desirable': 'Enable PAgP unconditionally', 'auto': 'Enable PAgP only if a PAgP device is detected',\n  'banner': 'Define a login banner',")
# NAT dynamique sans overload : une adresse publique par client, tant que le pool en a
m('labs',"if (!p) return { fail: true }; g = p.start; }","""if (!p) return { fail: true }; if (r.overload) g = p.start; else { const T = (d.natx || []).map(x => [x.il.split(':')[0], ip2n(x.ig.split(':')[0])]).filter(x => x[1] >= p.start && x[1] <= p.end), t = T.find(x => x[0] === n2ip(pkt.src)); if (t) g = t[1]; else { for (let a = p.start; a <= p.end && g == null; a++) if (!T.some(x => x[1] === a)) g = a; if (g == null) return { fail: true }; } } }""")

# l'outil s'appelle « Tester » partout
MODS['labs']=re.sub('« Envoyer un ping »','« Tester »',MODS['labs']) if 're' in globals() else MODS['labs'].replace('« Envoyer un ping »','« Tester »')
