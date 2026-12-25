/* =====================================================================
   Simulateur Cisco : commandes courantes ajoutées au moteur (4-cisco-moteur.js), sans document ni page.
   Affichages comparés à la documentation Cisco le 25/12/2026 (source et date : docs/decisions.md).
   - VRAI : les vraies commandes que le simulateur ne fait pas, et pourquoi. Cette table sert au message de refus
     et à la page « Ce qui est simulé ».
   - CiscoSim.charge() : rejoue une configuration collée, ligne par ligne, et dit ce qui a été refusé.
   ===================================================================== */
(() => {
'use strict';
const S = CiscoSim, X = S._, { add, HELP, isSwPort, setMode, forIfs } = X, { ip2n, n2ip, plen, pmask, netOf, parseIf, shortIf, build, ping, ifStatus, macOf } = S;
const MAL = '% Invalid input detected at \'^\' marker.', IFS = 'if subif';
const nomIf = x => { const p = parseIf(x); return p && (p.sub != null ? p.base + '.' + p.sub : p.base); };
const plus = d => (d.plus = d.plus || {}), net = d => { for (const k of Object.keys(d.plus || {})) if (d.plus[k] == null || (Array.isArray(d.plus[k]) && !d.plus[k].length)) delete d.plus[k]; if (d.plus && !Object.keys(d.plus).length) delete d.plus; return ''; };
const vu = (d, k) => { d.seen[k] = true; };
const ifs = d => Object.keys(d.ifs).sort(X.ifSort);
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- Routeur : afficher ---------- */
add('priv', 'show ip route A.B.C.D', (N, d, [a]) => {
  vu(d, 'show ip route'); if (!S.isRt(d)) return MAL; const C = build(N), T = C.rt[d.id], x = ip2n(a), L = T.filter(r => r.len && netOf(x, pmask(r.len)) === r.net).sort((p, q) => q.len - p.len), r = L[0];
  if (!r) return '% Network not in table';   // comme en vrai : la route par défaut n'est pas proposée ici
  const G = L.filter(y => y.len === r.len), via = { C: 'connected', L: 'connected', S: 'static', R: 'rip', O: 'ospf ' + (d.ospf || {}).pid, D: 'eigrp ' + (d.eigrp || {}).as }[r.code[0]], direct = r.nh == null, ad = r.code === 'C' || r.code === 'L' ? 0 : r.ad, m = r.metric || 0;
  const o = [`Routing entry for ${n2ip(r.net)}/${r.len}`, `  Known via "${via}", distance ${ad}, metric ${m}${r.code === 'C' || r.code === 'L' ? ' (connected, via interface)' : r.code === 'S' && direct ? ' (connected)' : r.code === 'O' ? ', type intra area' : r.code === 'O IA' ? ', type inter area' : r.code === 'D' ? ', type internal' : r.code === 'D EX' ? ', type external' : ''}`];
  const dyn = /^[RDO]/.test(r.code); if (dyn) o.push(`  Last update from ${n2ip(r.nh)} on ${r.ifn}, ${X.ageRt(r)} ago`);
  o.push('  Routing Descriptor Blocks:');
  G.forEach((g, k) => { const nb = r.code[0] === 'O' && (C.ospf.nb[d.id] || []).find(y => y.ip === g.nh); o.push(`  ${k ? ' ' : '*'} ` + (g.nh == null ? `directly connected, via ${g.ifn}` : dyn ? `${n2ip(g.nh)}, from ${n2ip(nb ? nb.rid : g.nh)}, ${X.ageRt(g)} ago, via ${g.ifn}` : n2ip(g.nh) + (g.via ? ', via ' + g.ifn : '')), `      Route metric is ${m}, traffic share count is 1`); });
  return o.join('\n');
});
function sIpIf(N, d, n) {
  const i = d.ifs[n], [a, l] = ifStatus(N, d.id, n), T = `${n} is ${a}, line protocol is ${l}`; if (i.ip == null) return T + '\n  Internet protocol processing disabled';
  return [T, `  Internet address is ${n2ip(i.ip)}/${plen(i.mask)}`, '  Broadcast address is 255.255.255.255', '  Address determined by setup command', '  MTU is 1500 bytes', i.helper != null ? '  Helper address is ' + n2ip(i.helper) : '  Helper address is not set', '  Directed broadcast forwarding is disabled',
    ...(i.sec || []).map(x => `  Secondary address ${n2ip(x.ip)}/${plen(x.mask)}`), `  Outgoing access list is ${i.acout || 'not set'}`, `  Inbound  access list is ${i.acin || 'not set'}`, '  Proxy ARP is enabled', '  Local Proxy ARP is disabled', '  Security level is default', '  Split horizon is enabled', '  ICMP redirects are always sent', '  ICMP unreachables are always sent', '  ICMP mask replies are never sent',
    `  Network address translation is ${i.nat ? 'enabled, interface in domain ' + i.nat : 'disabled'}`].join('\n');
}
add('priv', 'show ip interface', (N, d) => { vu(d, 'show ip interface'); return ifs(d).filter(n => !isSwPort(d, n)).map(n => sIpIf(N, d, n)).join('\n'); });
add('priv', 'show ip interface IF', (N, d, [x]) => { const n = nomIf(x); if (!n || !d.ifs[n]) return MAL; vu(d, 'show ip interface'); return sIpIf(N, d, n); });
/* Voisins CDP et LLDP : seulement les appareils réseau branchés directement */
const ver = d => d.kind === 'router' ? 'Cisco IOS Software, C1900 Software (C1900-UNIVERSALK9-M), Version 15.1(4)M4, RELEASE SOFTWARE (fc2)' : `Cisco IOS Software, C${d.model === '3560' ? '3560' : '2960'} Software (C${d.model === '3560' ? '3560-IPSERVICESK9' : '2960-LANBASEK9'}-M), Version 15.0(2)SE4, RELEASE SOFTWARE (fc1)`;
const vois = (N, d, ok) => ifs(d).flatMap(n => { const p = S.linkPeer(N, d.id, n); if (!p || !X.physUp(N, d.id, n)) return []; const o = N.devs[p[0]]; return (o.kind === 'router' || o.kind === 'switch') && !o.fw && o.role !== 'net' && ok(d, n) && ok(o, p[1]) ? [{ n, o, m: p[1] }] : []; });
const plat = o => o.kind === 'router' ? 'C' + (o.model === '2911' ? '2911' : '1941') : o.model === '3560' ? '3560' : '2960';
function cdpDet(N, d) {
  if (d.plus && d.plus.cdp === 0) return '% CDP is not enabled';
  return vois(N, d, X.cdpOk).map(({ n, o, m }) => { const a = Object.entries(o.ifs).filter(([k, i]) => i.ip != null && (o.kind === 'switch' ? /^Vlan/.test(k) || k === m : k === m || k.startsWith(m + '.'))).map(([, i]) => i.ip)[0];
    return ['-------------------------', 'Device ID: ' + o.hostname, 'Entry address(es):', ...(a != null ? ['  IP address: ' + n2ip(a)] : []), `Platform: cisco ${plat(o)},  Capabilities: ${o.kind === 'router' ? 'Router' : 'Switch IGMP'}`, `Interface: ${n},  Port ID (outgoing port): ${m}`, 'Holdtime : 160 sec', '', 'Version :', ver(o), '', 'advertisement version: 2', ...(isSwPort(o, m) ? ['Native VLAN: ' + (o.ifs[m].mode === 'trunk' ? o.ifs[m].native : o.ifs[m].vlan)] : []), 'Duplex: full'].join('\n'); }).join('\n');
}
add('user priv', 'show cdp neighbors detail', (N, d) => { vu(d, 'show cdp neighbors detail'); return cdpDet(N, d); });
add('priv', 'show cdp', (N, d) => d.plus && d.plus.cdp === 0 ? '% CDP is not enabled' : 'Global CDP information:\n        Sending CDP packets every 60 seconds\n        Sending a holdtime value of 180 seconds\n        Sending CDPv2 advertisements is  enabled');
const lldpOk = o => !!(o.plus && o.plus.lldp);
add('user priv', 'show lldp neighbors', (N, d) => { if (!lldpOk(d)) return '% LLDP is not enabled'; vu(d, 'show lldp neighbors'); const V = vois(N, d, lldpOk);
  return ['Capability codes:', '    (R) Router, (B) Bridge, (T) Telephone, (C) DOCSIS Cable Device', '    (W) WLAN Access Point, (P) Repeater, (S) Station, (O) Other', '', 'Device ID           Local Intf     Hold-time  Capability      Port ID', ...V.map(({ n, o, m }) => o.hostname.slice(0, 19).padEnd(20) + shortIf(n).padEnd(15) + '120'.padEnd(11) + (o.kind === 'router' ? 'R' : 'B').padEnd(16) + shortIf(m)), '', 'Total entries displayed: ' + V.length].join('\n'); });
const uneAcl = (N, d, n) => { if (!d.acls[n]) return ''; return X.sAcl(N, Object.assign({}, d, { acls: { [n]: d.acls[n] } })); };
add('priv', 'show ip access-lists', (N, d) => { vu(d, 'show access-lists'); return X.sAcl(N, d); });
for (const c of ['show ip access-lists WORD', 'show access-lists WORD']) add('priv', c, (N, d, [n]) => { vu(d, 'show access-lists'); return uneAcl(N, d, n); });
add('priv', 'show ip dhcp conflict', (N, d) => { vu(d, 'show ip dhcp conflict'); return ['IP address        Detection method   Detection time          VRF', ...(d.conflits || []).map(([a, t]) => n2ip(a).padEnd(18) + 'Ping'.padEnd(19) + X.dateIos(t + (d.clkOff || 0)))].join('\n'); }, 'router');
add('priv', 'clear ip dhcp conflict *', (N, d) => { delete d.conflits; return ''; }, 'router');
add('priv', 'clear ip dhcp binding *', (N, d) => { d.leases = []; return ''; }, 'router');
add('priv', 'show ssh', (N, d) => { const V = Object.values(N.devs).filter(x => x.remote === d.id && x.rproto === 'ssh'); return V.length ? ['Connection Version Mode Encryption  Hmac         State                 Username', ...V.flatMap((x, k) => ['IN ', 'OUT'].map(m => `${k}          2.0     ${m}  aes128-cbc  hmac-sha1    Session started       ${x.ruser}`)), '%No SSHv1 server connections running.'].join('\n') : '%No SSHv2 server connections running.\n%No SSHv1 server connections running.'; });
add('priv', 'show inventory', (N, d) => { const p = d.kind === 'router' ? 'CISCO1941/K9' : d.model === '3560' ? 'WS-C3560-24PS' : 'WS-C2960-24TT-L'; return `NAME: "${d.kind === 'router' ? p + ' chassis' : '1'}", DESCR: "${d.kind === 'router' ? p + ' chassis' : p}"\nPID: ${p.padEnd(18)}, VID: V02 , SN: SIMULATEUR`; });
add('priv', 'dir', (N, d, a, raw) => X.exec(N, d.id, 'show flash'));
add('priv', 'dir nvram:', (N, d) => 'Directory of nvram:/\n\n' + (d.startup ? `  238  -rw-        ${String(d.startup.length).padStart(4)}                    <no date>  startup-config\n` : '') + '\n262136 bytes total');
/* --- OSPF --- */
const sansO = d => !d.ospf;
const zNom = z => z === 0 ? 'BACKBONE(0)' : String(z);
add('priv', 'show ip ospf', (N, d) => { if (sansO(d)) return ''; vu(d, 'show ip ospf'); const C = build(N), Z = X.ospfZones(N, d);
  return [` Routing Process "ospf ${d.ospf.pid}" with ID ${n2ip(X.ospfRid(C, d))}`, ' Supports only single TOS(TOS0) routes', ' Supports opaque LSA', ` Number of areas in this router is ${Z.length}. ${Z.length} normal 0 stub 0 nssa`, ` Reference bandwidth unit is ${d.ospf.ref || 100} mbps`, ...Z.flatMap(z => [`    Area ${zNom(z)}`, `        Number of interfaces in this area is ${C.ospf.en[d.id].filter(e => e.area === z).length}`, '        Area has no authentication'])].join('\n'); }, 'router');
const etatO = (C, e) => { if (e.o.ifn.startsWith('Loopback')) return 'LOOPBACK'; if (e.o.ifn.startsWith('Serial')) return 'POINT_TO_POINT'; const D = C.ospf.dr(e); return D.dr === e ? 'DR' : D.bdr === e ? 'BDR' : 'DROTHER'; };
function ospfIf(N, C, d, e) {
  const n = e.o.ifn, i = d.ifs[n], V = (C.ospf.nb[d.id] || []).filter(x => x.ifn === n), st = etatO(C, e), D = C.ospf.dr(e), lo = st === 'LOOPBACK', ser = st === 'POINT_TO_POINT', [h, dead] = X.ospfHello(i);
  const o = [`${n} is up, line protocol is up`, `  Internet Address ${n2ip(e.o.ip)}/${plen(e.o.mask)}, Area ${e.area}`, `  Process ID ${d.ospf.pid}, Router ID ${n2ip(e.rid)}, Network Type ${lo ? 'LOOPBACK' : ser ? 'POINT_TO_POINT' : 'BROADCAST'}, Cost: ${X.ospfCost(d, n)}`]; if (lo) return o.concat('  Loopback interface is treated as a stub Host').join('\n');
  o.push(`  Transmit Delay is 1 sec, State ${st},` + (ser ? '' : ` Priority ${e.pri}`)); if (!ser) o.push(...(D.dr ? [`  Designated Router (ID) ${n2ip(D.dr.rid)}, Interface address ${n2ip(D.dr.o.ip)}`] : ['  No designated router on this network']), ...(D.bdr ? [`  Backup Designated router (ID) ${n2ip(D.bdr.rid)}, Interface address ${n2ip(D.bdr.o.ip)}`] : ['  No backup designated router on this network']));
  o.push(`  Timer intervals configured, Hello ${h}, Dead ${dead}, Wait ${dead}, Retransmit 5`, e.passive ? '    No Hellos (Passive interface)' : '    Hello due in 00:00:05', `  Neighbor Count is ${V.length}, Adjacent neighbor count is ${V.filter(x => x.etat === 'FULL').length}`);
  for (const v of V.filter(x => x.etat === 'FULL')) o.push(`    Adjacent with neighbor ${n2ip(v.rid)}` + (v.role === 'DR' ? '  (Designated Router)' : v.role === 'BDR' ? '  (Backup Designated Router)' : '')); o.push('  Suppress hello for 0 neighbor(s)'); return o.join('\n');
}
add('priv', 'show ip ospf interface', (N, d) => { if (sansO(d)) return ''; vu(d, 'show ip ospf interface'); const C = build(N); return C.ospf.en[d.id].map(e => ospfIf(N, C, d, e)).join('\n'); }, 'router');
add('priv', 'show ip ospf interface IF', (N, d, [x]) => { const n = nomIf(x); if (!n || !d.ifs[n]) return MAL; vu(d, 'show ip ospf interface'); const C = build(N), e = d.ospf && C.ospf.en[d.id].find(y => y.o.ifn === n); return e ? ospfIf(N, C, d, e) : `%OSPF: OSPF not enabled on ${n}`; }, 'router');
add('priv', 'show ip ospf interface brief', (N, d) => { if (sansO(d)) return ''; vu(d, 'show ip ospf interface'); const C = build(N), K = { LOOPBACK: 'LOOP', POINT_TO_POINT: 'P2P', DROTHER: 'DROTH' };
  return ['Interface    PID   Area            IP Address/Mask    Cost  State Nbrs F/C', ...C.ospf.en[d.id].map(e => { const n = e.o.ifn, V = (C.ospf.nb[d.id] || []).filter(x => x.ifn === n), st = etatO(C, e); return shortIf(n).padEnd(13) + String(d.ospf.pid).padEnd(6) + String(e.area).padEnd(16) + `${n2ip(e.o.ip)}/${plen(e.o.mask)}`.padEnd(19) + String(X.ospfCost(d, n)).padEnd(6) + (K[st] || st).padEnd(6) + `${V.filter(x => x.etat === 'FULL').length}/${V.length}`; })].join('\n'); }, 'router');
add('priv', 'show ip ospf database', (N, d) => { if (sansO(d)) return ''; vu(d, 'show ip ospf database'); const C = build(N), Z = X.ospfZones(N, d), rid = X.ospfRid(C, d), T = Object.values(C.ospf.en).flat(), L = ['', `            OSPF Router with ID (${n2ip(rid)}) (Process ID ${d.ospf.pid})`];
  // Les routeurs d'une zone que l'on atteint sans en sortir
  for (const z of Z) { const ok = new Set([d.id]); let ch = true; while (ch) { ch = false; for (const [id, V] of Object.entries(C.ospf.nb)) if (ok.has(id)) for (const v of V) if (v.area === z) { const o = T.find(e => e.rid === v.rid); if (o && !ok.has(o.r.id)) { ok.add(o.r.id); ch = true; } } }
    const R = [...ok].map(id => ({ r: X.ospfRid(C, N.devs[id]), E: T.filter(e => e.r.id === id && e.area === z) })).filter(x => x.E.length).sort((a, b) => a.r - b.r), nets = new Map(); for (const e of T) if (e.area === z && ok.has(e.r.id)) { const q = C.ospf.dr(e).dr; if (q && !q.passive && (C.ospf.nb[q.r.id] || []).some(v => v.ifn === q.o.ifn)) nets.set(q.o.ip, q.rid); }
    const lig = (a, b, c) => n2ip(a).padEnd(16) + n2ip(b).padEnd(16) + '133'.padEnd(12) + '0x80000002 ' + '-'.padEnd(9) + c;
    L.push('', `                Router Link States (Area ${z})`, '', 'Link ID         ADV Router      Age         Seq#       Checksum Link count', ...R.map(x => lig(x.r, x.r, x.E.length))); if (nets.size) L.push('', `                Net Link States (Area ${z})`, '', 'Link ID         ADV Router      Age         Seq#       Checksum', ...[...nets].map(([a, b]) => lig(a, b, '').trimEnd())); }
  return L.join('\n') + '\n(Simulateur : l\'âge, le numéro de séquence et la somme de contrôle ne sont pas calculés.)'; }, 'router');
add('priv', 'clear ip ospf process', (N, d) => { d.pend = { prompt: 'Reset ALL OSPF processes? [no]: ', fn: a => { if (/^\s*y/i.test(a)) vu(d, 'clear ip ospf process'); return { out: '' }; } }; return { out: '' }; }, 'router');
add('priv', 'show ip ospf neighbor detail', (N, d) => { if (sansO(d)) return ''; return (build(N).ospf.nb[d.id] || []).map(v => ` Neighbor ${n2ip(v.rid)}, interface address ${n2ip(v.ip)}\n    In the area ${v.area} via interface ${v.ifn}\n    Neighbor priority is ${v.pri}, State is ${v.etat}`).join('\n'); }, 'router');
add(IFS, 'ip ospf N area N', (N, d, [p, z]) => { if (d.ospf && d.ospf.pid !== +p) return `(Simulateur : un seul processus OSPF par routeur, et ${d.ospf.pid} existe déjà.)`; if (!d.ospf) d.ospf = { pid: +p, rid: null, nets: [], passive: [], dio: false }; const i = d.ifs[d.cur]; i.op = +p; i.oa = +z; return ''; });
add(IFS, 'no ip ospf N area N', (N, d) => { const i = d.ifs[d.cur]; delete i.oa; delete i.op; return ''; });
for (const [c, k, min, max] of [['hello-interval', 'oh', 1, 65535], ['dead-interval', 'od', 1, 65535], ['priority', 'opri', 0, 255]]) { add(IFS, `ip ospf ${c} N`, (N, d, [v]) => { if (+v < min || +v > max) return MAL; d.ifs[d.cur][k] = +v; return ''; }); add(IFS, `no ip ospf ${c}`, (N, d) => { delete d.ifs[d.cur][k]; return ''; }); }
add('ospf', 'log-adjacency-changes', () => ''); add('ospf', 'no log-adjacency-changes', () => '');
/* --- EIGRP et RIP --- */
add('priv', 'show ip eigrp topology', (N, d) => { if (!d.eigrp) return ''; vu(d, 'show ip eigrp topology'); const C = build(N), E = C.eigrp, T = E.tbl[d.id] || {}, L = [`EIGRP-IPv4 Topology Table for AS(${d.eigrp.as})/ID(${n2ip(X.eigrpRid(C, d))})`, 'Codes: P - Passive, A - Active, U - Update, Q - Query, R - Reply,', '       r - reply Status, s - sia Status', ''];
  for (const [k, e] of Object.entries(T).sort((a, b) => a[1].net - b[1].net || a[1].len - b[1].len)) { const fd = X.eMetric(e.bw, e.dly), V = [];
    if (e.local) V.push([0, e.ext ? `        via Rstatic (${fd}/0)` : `        via Connected, ${(C.owners.find(o => o.dev === d.id && netOf(o.ip, o.mask) === e.net && plen(o.mask) === e.len) || {}).ifn}`]);
    for (const a of E.adj.filter(x => x.r === d.id)) { const v = (E.tbl[a.n] || {})[k]; if (!v || v.from === d.id) continue; const [b0, d0] = X.ifBwDly(a.ifn, d.ifs[a.ifn]), m = X.eMetric(Math.min(v.bw, b0), v.dly + d0), rd = X.eMetric(v.bw, v.dly); if (m === fd && !e.local || rd < fd && !e.local) V.push([m, `        via ${n2ip(a.via)} (${m}/${rd}), ${a.ifn}`]); }
    V.sort((a, b) => a[0] - b[0]); L.push(`P ${n2ip(e.net)}/${e.len}, ${e.local ? 1 : V.filter(v => v[0] === fd).length} successors, FD is ${fd}`, ...V.map(v => v[1])); }
  return L.join('\n'); }, 'router');
add('priv', 'show ip rip database', (N, d) => { if (!d.rip) return ''; vu(d, 'show ip rip database'); const C = build(N), T = [...((C.ripEn || {})[d.id] || []).map(o => ({ net: netOf(o.ip, o.mask), len: plen(o.mask), ifn: o.ifn })), ...(C.rip[d.id] || [])].sort((a, b) => a.net - b.net || a.len - b.len), L = []; let c0 = '';
  for (const e of T) { const l = Math.min(X.cfulLen(e.net), e.len), c = n2ip(netOf(e.net, pmask(l))) + '/' + l, p = n2ip(e.net) + '/' + e.len; if (c !== c0) L.push(c.padEnd(18) + ' auto-summary'); c0 = c; if (e.nh == null) L.push(p.padEnd(18) + ' directly connected, ' + e.ifn); else L.push(p, `    [${e.metric}] via ${n2ip(e.nh)}, ${X.ageRt(e)}, ${e.ifn}`); }
  return L.join('\n'); }, 'router');

/* ---------- Routeur et switch : agir ---------- */
const pingSrc = (N, d, a, s) => { const n = nomIf(s), v = ip2n(s) != null ? ip2n(s) : n && d.ifs[n] ? d.ifs[n].ip : null; if (v == null) return n && d.ifs[n] ? '% Invalid source interface - IP not enabled or interface is down' : MAL; if (!Object.values(d.ifs).some(i => i.ip === v)) return '% Invalid source address- IP address not on any of our up interfaces'; vu(d, 'ping source'); return X.pingIos(N, d, a, v); };
add('priv', 'ping A.B.C.D source NH', (N, d, [a, s]) => pingSrc(N, d, a, s));
add('priv', 'ping ip A.B.C.D', (N, d, [a]) => X.pingIos(N, d, a));
add('user priv', 'telnet A.B.C.D', (N, d, [a]) => X.remoteLogin(N, d, a, 'telnet'));
add('user priv', 'ssh -l WORD A.B.C.D', (N, d, [u, a]) => X.remoteLogin(N, d, a, 'ssh', u)); add('user priv', 'ssh -v 2 -l WORD A.B.C.D', (N, d, [u, a]) => X.remoteLogin(N, d, a, 'ssh', u));
add('user', 'traceroute A.B.C.D', (N, d, [a]) => { const m = d.mode; d.mode = 'priv'; const r = X.exec(N, d.id, 'traceroute ' + a); d.mode = m; return r; });
add('priv', 'clear arp-cache', (N, d) => { d.arpc = {}; return ''; });
const oui = { prompt: 'Clear "show interface" counters on all interfaces [confirm]', fn: () => ({ out: '' }) };
add('priv', 'clear counters', (N, d) => { d.pend = Object.assign({}, oui); return { out: '' }; });
for (const c of ['undebug all', 'no debug all']) add('priv', c, () => 'All possible debugging has been turned off');
add('user priv', 'terminal history size N', () => ''); add('user priv', 'terminal width N', () => '');
add('priv', 'clear mac address-table dynamic', () => '', 'switch');

/* ---------- Configuration globale ---------- */
const chiffre = (s, k) => k === 5 ? (/^\$1\$/.test(s) ? X.CH5 + s : null) : /^[0-9A-F]{4,}$/i.test(s) ? X.CH7 + s : null, MAL5 = 'ERROR: The secret you entered is not a valid encrypted secret.\nTo enter an UNENCRYPTED secret, do not specify type 5 encryption.\nWhen you properly enter an UNENCRYPTED secret, it will be encrypted.';
add('conf', 'enable secret 5 WORD', (N, d, [s]) => { const v = chiffre(s, 5); if (!v) return MAL5; d.secret = v; return ''; }); add('conf', 'enable secret 0 WORD', (N, d, [s]) => X.court(d, s) || (d.secret = s, ''));
add('conf', 'enable password 7 WORD', (N, d, [s]) => { const v = chiffre(s, 7); if (!v) return 'Invalid encrypted password: ' + s; d.enpw = v; return ''; }); add('conf', 'enable password 0 WORD', (N, d, [s]) => X.court(d, s) || (d.enpw = s, ''));
add('line', 'password 7 WORD', (N, d, [s]) => { const v = chiffre(s, 7); if (!v) return 'Invalid encrypted password: ' + s; d[d.cur].pw = v; return ''; }); add('line', 'password 0 WORD', (N, d, [s]) => X.court(d, s) || (d[d.cur].pw = s, ''));
for (const p of [0, 1]) for (const [w, k] of [['secret', 5], ['password', 7]]) {
  const T = 'username WORD ' + (p ? 'privilege N ' : '') + w, met = (d, u, n, pw) => { const o = d.users[u] || {}, pr = p ? +n : o.priv; if (p && +n > 15) return MAL; d.users[u] = Object.assign({ pw, secret: w === 'secret' }, pr != null ? { priv: pr } : {}); return ''; };
  add('conf', `${T} ${k} WORD`, (N, d, a) => { const v = chiffre(a[p + 1], k); return v ? met(d, a[0], a[1], v) : k === 5 ? MAL5 : 'Invalid encrypted password: ' + a[1 + p]; }); add('conf', `${T} 0 WORD`, (N, d, a) => X.court(d, a[p + 1]) || met(d, a[0], a[1], a[p + 1]));
  if (p) add('conf', T + ' WORD', (N, d, a) => X.court(d, a[2]) || met(d, a[0], a[1], a[2]));
}
add('conf', 'username WORD privilege N', (N, d, [u, n]) => { if (+n > 15) return MAL; d.users[u] = Object.assign({ pw: null, secret: true }, d.users[u], { priv: +n }); return ''; });
add('conf', 'banner login LINE', (N, d, [l]) => { const t = l.trim(), c = t.startsWith('^C') ? '^C' : t[0], e = t.indexOf(c, c.length); plus(d).bl = (e > 0 ? t.slice(c.length, e) : t.slice(c.length)).trim(); return ''; }); add('conf', 'no banner login', (N, d) => { plus(d).bl = null; return net(d); });
add('conf', 'ip name-server A.B.C.D', (N, d, [a]) => { const L = plus(d).ns = plus(d).ns || []; if (!L.includes(ip2n(a))) L.push(ip2n(a)); return ''; }); add('conf', 'no ip name-server A.B.C.D', (N, d, [a]) => { plus(d).ns = (plus(d).ns || []).filter(x => x !== ip2n(a)); return net(d); });
add('conf', 'cdp run', (N, d) => { plus(d).cdp = null; return net(d); }); add('conf', 'no cdp run', (N, d) => { plus(d).cdp = 0; return ''; });
add('conf', 'lldp run', (N, d) => { plus(d).lldp = 1; return ''; }); add('conf', 'no lldp run', (N, d) => { plus(d).lldp = null; return net(d); });
add('if subif swport ifr', 'cdp enable', (N, d) => { forIfs(N, d, i => { delete i.nocdp; }); return ''; }); add('if subif swport ifr', 'no cdp enable', (N, d) => { forIfs(N, d, i => { i.nocdp = 1; }); return ''; });
add('conf', 'no hostname', (N, d) => { d.hostname = d.kind === 'router' ? 'Router' : 'Switch'; return ''; });
/* Lignes gardées dans la configuration, sans effet dans le simulateur : [motif, ce que la ligne fait en vrai] */
const SANS = [
  ['ip classless', 'est déjà actif : le routeur suit la route par défaut'], ['ip cef', 'accélère le transfert des paquets'], ['ipv6 cef', 'accélère le transfert des paquets IPv6'],
  ['ip http server', 'ouvre la page web d\'administration, non chiffrée'], ['ip http secure-server', 'ouvre la page web d\'administration en HTTPS'], ['ip forward-protocol nd', 'est une ligne écrite par défaut'], ['ip flow-export version N', 'choisit le format des statistiques de trafic'],
  ['license udi pid LINE', 'est l\'identité matérielle de l\'appareil'], ['boot-start-marker', 'est un repère'], ['boot-end-marker', 'est un repère'], ['ip subnet-zero', 'est déjà actif'], ['ip source-route', 'accepte les paquets qui imposent leur chemin'], ['ip bootp server', 'répond aux anciens postes BOOTP'], ['ip finger', 'est un vieux service'], ['service pad', 'est un vieux service'], ['service tcp-small-servers', 'ouvre de vieux services de test'], ['service udp-small-servers', 'ouvre de vieux services de test'], ['service dhcp', 'laisse le service DHCP allumé']
];
const garde = (d, l) => { const x = plus(d), T = l.replace(/^no /, ''); x.L = (x.L || []).filter(y => !y.replace(/^no /, '').startsWith(T)).concat(l); return ''; };
for (const [p] of SANS) for (const non of ['', 'no ']) add('conf', non + p, (N, d, a, raw) => { const l = raw.trim().replace(/\s+/g, ' ').toLowerCase(); return garde(d, l); });
add('conf', 'version WORD', () => ''); add('conf', 'spanning-tree mode pvst', () => '', 'router'); add('conf', 'line aux N', (N, d, [n]) => { if (n !== '0') return MAL; d.aux = d.aux || { pw: null, login: false }; d.cur = 'aux'; setMode(d, 'line'); return ''; }, 'router');
add('conf', 'no ip routing', () => '(Simulateur : un routeur garde toujours son routage allumé ici.)', 'router');
add('line', 'no transport input', (N, d) => { d[d.cur].transport = 'none'; return ''; });

/* ---------- Interfaces ---------- */
for (const m of ['if', 'subif']) {
  add(m, 'standby version N', (N, d, [v]) => { if (v !== '1' && v !== '2') return MAL; const i = d.ifs[d.cur]; if (v === '2') i.hv = 2; else delete i.hv; return ''; }, 'router');
  add(m, 'standby N track IF', (N, d, a) => suit(d, a[0], a[1], 10), 'router'); add(m, 'standby N track IF N', (N, d, a) => suit(d, a[0], a[1], +a[2]), 'router'); add(m, 'standby N track IF decrement N', (N, d, a) => suit(d, a[0], a[1], +a[2]), 'router');
  add(m, 'no standby N track IF', (N, d, [g, x]) => { const c = X.fhCfg(d, 'hsrp', +g); if (c && c.tr) { delete c.tr[nomIf(x)]; if (!Object.keys(c.tr).length) delete c.tr; } return ''; }, 'router');
  add(m, 'no standby N ip', (N, d, [g]) => { const c = X.fhCfg(d, 'hsrp', +g); if (c) c.ip = null; return ''; }, 'router');
}
function suit(d, g, x, v) { const n = nomIf(x); if (!n || !d.ifs[n] || v < 1 || v > 255) return MAL; const c = X.fhCfg(d, 'hsrp', +g, true); (c.tr = c.tr || {})[n] = v; return ''; }
for (const c of S.CMD.if.filter(c => /^(no )?(standby (version|N track|N ip$)|ip ospf (hello|dead|priority|N area))/.test(c.p.join(' ')))) if (!S.CMD.svi.some(x => x.p.join(' ') === c.p.join(' '))) S.CMD.svi.push(Object.assign({}, c, { kind: 'l3' }));

/* ---------- Switch ---------- */
add('priv', 'show vlan name WORD', (N, d, [n]) => { const v = Object.keys(d.vlans).find(k => d.vlans[k] === n); return v ? X.exec(N, d.id, 'show vlan id ' + v) : `VLAN name ${n} not found in current VLAN database`; }, 'switch');
add('priv', 'show vlan summary', (N, d) => { const n = Object.keys(d.vlans).length, e = Object.keys(d.vlans).filter(v => +v > 1005).length; return `Number of existing VLANs              : ${n}\n Number of existing VTP VLANs         : ${n - e}\n Number of existing extended VLANs    : ${e}`; }, 'switch');
add('priv', 'show interfaces switchport', (N, d) => ifs(d).filter(n => isSwPort(d, n)).map(n => X.exec(N, d.id, `show interfaces ${n} switchport`).out).join('\n\n'), 'switch');
add('priv', 'show interfaces IF trunk', (N, d, [x]) => { const n = nomIf(x); if (!n || !d.ifs[n] || !isSwPort(d, n)) return MAL; vu(d, 'show interfaces trunk'); const L = X.exec(N, d.id, 'show interfaces trunk').out.split('\n').filter(l => !/^(Gi|Fa)\d/.test(l) || l.startsWith(shortIf(n) + ' ')); return L.some(l => l.startsWith(shortIf(n) + ' ')) ? L.join('\n') : ''; }, 'switch');
add('priv', 'show interfaces IF status', (N, d, [x]) => { const n = nomIf(x); if (!n || !d.ifs[n] || !isSwPort(d, n)) return MAL; return X.exec(N, d.id, 'show interfaces status').out.split('\n').filter((l, k) => !k || l.startsWith(shortIf(n) + ' ')).join('\n'); }, 'switch');
const macPar = f => (N, d, a) => { const g = f(d, a); if (!g) return MAL; vu(d, 'show mac address-table'); return X.sMac(N, d).split('\n').filter((l, k) => k < 5 || g(l.trim().split(/\s+/))).join('\n'); };
add('priv', 'show mac address-table interface IF', macPar((d, [x]) => { const n = nomIf(x); return n && d.ifs[n] && (c => c[3] === shortIf(n)); }), 'switch');
add('priv', 'show mac address-table vlan N', macPar((d, [v]) => c => c[0] === v), 'switch');
add('priv', 'show mac address-table address WORD', macPar((d, [m]) => /^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/i.test(m) && (c => c[1] === m.toLowerCase())), 'switch');
add('priv', 'show spanning-tree summary', (N, d) => { vu(d, 'show spanning-tree'); const V = Object.keys(d.vlans).map(Number).filter(v => v < 1002).map(v => ({ v, s: S.stpV(N, v) })).filter(x => x.s.R[d.id]), rac = V.filter(x => x.s.R[d.id].root === d.id).map(x => 'VLAN' + String(x.v).padStart(4, '0'));
  const T = V.map(({ v, s }) => { const P = Object.keys(d.ifs).filter(n => isSwPort(d, n) && X.physUp(N, d.id, n) && (d.ifs[n].mode === 'trunk' ? d.ifs[n].allowed == null || d.ifs[n].allowed.includes(v) : d.ifs[n].vlan === v)), b = P.filter(n => s.blk[d.id + ':' + n]).length; return { n: 'VLAN' + String(v).padStart(4, '0'), b, f: P.length - b }; }).filter(x => x.b + x.f), so = k => T.reduce((a, x) => a + x[k], 0), li = (t, b, f) => t.padEnd(22) + [b, 0, 0, f, b + f].map((x, k) => String(x).padStart([8, 9, 8, 10, 10][k])).join(' ');
  return [`Switch is in ${d.stp.mode} mode`, `Root bridge for: ${rac.join(', ') || 'none'}`, '', 'Name                   Blocking Listening Learning Forwarding STP Active', '---------------------- -------- --------- -------- ---------- ----------', ...T.map(x => li(x.n, x.b, x.f)), '---------------------- -------- --------- -------- ---------- ----------', li(`${T.length} vlan${T.length > 1 ? 's' : ''}`, so('b'), so('f'))].join('\n'); }, 'switch');
add('priv', 'show spanning-tree interface IF', (N, d, [x]) => { const n = nomIf(x); if (!n || !d.ifs[n] || !isSwPort(d, n)) return MAL; vu(d, 'show spanning-tree'); const L = [], t = X.sStp(N, d).split('\n'); let v = ''; for (const l of t) { if (/^VLAN\d{4}$/.test(l)) v = l; if (l.startsWith(shortIf(n) + ' ')) L.push(v.padEnd(20) + l.slice(20)); }
  return L.length ? ['Vlan                Role Sts Cost      Prio.Nbr Type', '------------------- ---- --- --------- -------- --------------------------------', ...L].join('\n') : `no spanning tree info available for ${n}`; }, 'switch');
add('priv', 'show spanning-tree root', (N, d) => ['Vlan             Root ID              Cost  Root Port', '---------------- -------------------- ----- ------------', ...Object.keys(d.vlans).map(Number).filter(v => v < 1002).flatMap(v => { const R = S.stpV(N, v).R, m = R[d.id]; return m ? ['VLAN' + String(v).padStart(4, '0').padEnd(13) + (String(+m.bid[m.root].slice(0, 6)).padStart(5) + ' ' + macOf(m.root + ':bridge')).padEnd(21) + String(m.d).padStart(5) + ' ' + (m.root === d.id ? '' : shortIf(m.rp[0]))] : []; })].join('\n'), 'switch');
add('priv', 'show port-security address', (N, d) => { vu(d, 'show port-security address'); const L = ifs(d).flatMap(n => { const p = d.ifs[n].ps; return p && p.on ? X.SEC.secu(d, n).map(m => String(d.ifs[n].vlan).padStart(4) + '    ' + m.padEnd(18) + ((p.fix || []).includes(m) ? 'SecureConfigured' : p.sticky ? 'SecureSticky' : 'SecureDynamic').padEnd(29) + shortIf(n).padEnd(12) + '-') : []; }), T = '-----------------------------------------------------------------------------'; return ['               Secure Mac Address Table', T, 'Vlan    Mac Address       Type                         Ports       Remaining Age', '                                                                      (mins)', '----    -----------       ----                         -----       -------------', ...L, T].join('\n'); }, 'switch');
add('swport ifr', 'switchport trunk allowed vlan remove VLIST', (N, d, [l]) => { const v = new Set(liste(l)); forIfs(N, d, i => { const L = i.allowed || Array.from({ length: 4094 }, (_, k) => k + 1); i.allowed = L.filter(x => !v.has(x)); }); return ''; });
add('swport ifr', 'switchport trunk allowed vlan except VLIST', (N, d, [l]) => { const v = new Set(liste(l)); forIfs(N, d, i => { i.allowed = Array.from({ length: 4094 }, (_, k) => k + 1).filter(x => !v.has(x)); }); return ''; });
add('swport ifr', 'no switchport trunk allowed vlan', (N, d) => { forIfs(N, d, i => { i.allowed = null; }); return ''; });
add('swport ifr', 'no switchport trunk native vlan', (N, d) => { forIfs(N, d, i => { i.native = 1; }); return ''; });
add('swport ifr', 'no switchport mode', (N, d) => { forIfs(N, d, i => { i.mode = 'access'; i.mset = false; }); return ''; });
add('swport ifr', 'no switchport voice vlan', (N, d) => { forIfs(N, d, i => { i.voice = null; }); return ''; });
add('swport ifr', 'no spanning-tree portfast', (N, d) => { forIfs(N, d, i => { i.portfast = false; delete i.pfno; }); return ''; });
add('swport ifr', 'no spanning-tree bpduguard', (N, d) => { forIfs(N, d, i => { i.bpdug = false; delete i.bpno; }); return ''; });
add('conf', 'no spanning-tree vlan N priority', (N, d, [v]) => { delete d.stp.prio[v]; return ''; }, 'switch');
const liste = l => l.split(',').flatMap(p => { const [a, b] = p.split('-').map(Number); return Array.from({ length: (b || a) - a + 1 }, (_, k) => a + k); });
/* Sur un vrai switch, les VLAN sont dans le fichier vlan.dat : effacer startup-config ne les efface pas. */
for (const c of ['delete flash:vlan.dat', 'delete vlan.dat', 'delete flash:/vlan.dat']) add('priv', c, (N, d) => { d.pend = { prompt: 'Delete filename [vlan.dat]? ', fn: () => { d.pend = { prompt: 'Delete flash:/vlan.dat? [confirm]', fn: a => { if (/^\s*(y|yes)?\s*$/i.test(a)) { d.vdat = JSON.stringify(d.vlans); return { out: '' }; } return { out: 'Delete of flash:/vlan.dat aborted!' }; } }; return { out: '' }; } }; return { out: '' }; }, 'switch');

Object.assign(HELP, { 'detail': 'Detailed information', 'database': 'Database summary', 'topology': 'IP-EIGRP Topology Table', 'neighbors': 'Neighbor list', 'cdp': 'CDP information', 'lldp': 'LLDP information', 'conflict': 'DHCP address conflicts', 'inventory': 'Show the physical inventory', 'telnet': 'Open a telnet connection', 'ssh': 'Open a secure shell client connection', '-l': 'Log in using this user name', 'clear': 'Reset functions', 'counters': 'Clear counters on one or all interfaces', 'arp-cache': 'Clear the entire ARP cache', 'process': 'Reset OSPF process', 'privilege': 'Set user privilege level', 'login': 'Set login banner / enable password checking', 'name-server': 'Specify address of name server to use', 'secondary': 'Make this IP address a secondary address', 'track': 'Priority tracking', 'priority': 'Priority level', 'hello-interval': 'Time between HELLO packets', 'dead-interval': 'Interval after which a neighbor is declared dead', 'remove': 'remove VLANs from the current list', 'except': 'all VLANs except the following', 'dir': 'List files on a filesystem', 'delete': 'Delete a file', 'run': 'Enable the protocol', 'traceroute': 'Trace route to destination', 'terminal': 'Set terminal line parameters' });

/* ---------- Vraies commandes que le simulateur ne fait pas ----------
   [groupe, débuts de commande (mots abrégés acceptés), à quoi elles servent]. Groupes : bientôt (prévu dans cette rubrique), non (pas prévu). */
const VRAI = [
  ['non', 'IPv6 : options rares', ['ipv6 dhcp', 'show ipv6 dhcp', 'ipv6 address dhcp', 'ipv6 address autoconfig', 'ipv6 address prefix-name', 'ipv6 access-list', 'ipv6 traffic-filter', 'show ipv6 access-list', 'ipv6 nd ra interval', 'ipv6 nd ra lifetime', 'ipv6 nd ra dns', 'ipv6 nd router-preference', 'ipv6 nd dad', 'ipv6 nd raguard', 'ipv6 neighbor', 'ipv6 mtu', 'ipv6 rip', 'ipv6 router rip', 'ipv6 eigrp', 'ipv6 router eigrp', 'ipv6 router isis', 'ipv6 ospf network', 'ipv6 ospf authentication', 'ipv6 ospf encryption', 'ipv6 unnumbered', 'ipv6 host', 'ipv6 nat', 'ipv6 local', 'ipv6 general-prefix', 'ipv6 multicast-routing', 'show ipv6 protocols', 'show ipv6 routers', 'show ipv6 traffic', 'show ipv6 cef', 'show ipv6 general-prefix', 'show ipv6 ospf database', 'show ipv6 route summary', 'show ipv6 rip', 'show ipv6 eigrp', 'router ospfv3', 'show ospfv3', 'ospfv3', 'address-family ipv6', 'debug ipv6'], 'DHCPv6 et listes d\'accès sur un routeur, RIPng, EIGRP en IPv6'],
  ['non', 'Protections rares d\'un switch', ['spanning-tree guard', 'spanning-tree bpdufilter', 'spanning-tree portfast bpdufilter', 'spanning-tree loopguard', 'spanning-tree uplinkfast', 'spanning-tree backbonefast', 'storm-control', 'show storm-control', 'switchport protected', 'switchport port-security aging', 'switchport port-security violation shutdown vlan', 'switchport mode dynamic', 'mac address-table static', 'ip verify source', 'show ip verify', 'ip source binding', 'show ip source', 'ip dhcp snooping database', 'ip dhcp snooping binding', 'show ip dhcp snooping database', 'clear ip dhcp snooping', 'ip arp inspection log-buffer', 'ip arp inspection vlan N logging', 'show ip arp inspection log', 'clear ip arp', 'errdisable detect', 'show errdisable detect', 'show errdisable flap-values', 'clear errdisable'], 'racine du spanning-tree protégée, tempêtes de diffusion, adresses IP vérifiées port par port, négociation des trunks (DTP)'],
  ['non', 'Administrer : options rares', ['ntp authenticate', 'ntp authentication-key', 'ntp trusted-key', 'ntp peer', 'ntp access-group', 'ntp broadcast', 'show ntp associations detail', 'show calendar', 'calendar set', 'clock read-calendar', 'clock update-calendar', 'logging monitor', 'logging history', 'logging origin-id', 'logging userinfo', 'logging event', 'logging rate-limit', 'snmp-server view', 'snmp-server engineID', 'snmp-server trap-source', 'snmp trap', 'show snmp view', 'show snmp engineID', 'tftp-server', 'copy tftp', 'copy ftp', 'copy scp', 'copy flash', 'ip tftp', 'ip ftp', 'ip scp'], 'authentification NTP, vues SNMP, copie du système, FTP et SCP'],
  ['bientôt', 'VPN', ['crypto isakmp', 'crypto ipsec', 'crypto map', 'crypto ikev2', 'show crypto', 'interface tunnel', 'tunnel'], 'VPN site à site et accès distant'],
  ['non', 'Comptes centralisés et droits par commande', ['aaa', 'show aaa', 'radius', 'radius-server', 'tacacs', 'tacacs-server', 'privilege', 'dot1x', 'show dot1x', 'authentication'], 'authentification par un serveur RADIUS ou TACACS+, 802.1X'],
  ['non', 'Suivre ce qui se passe en direct', ['debug', 'show processes', 'show memory', 'show tech-support', 'monitor session', 'show monitor', 'show platform', 'show buffers', 'ip sla', 'show ip sla', 'track', 'show track', 'archive', 'show archive'], 'messages de débogage, charge du processeur, copie de trafic'],
  ['non', 'Qualité de service et pare-feu du routeur', ['class-map', 'policy-map', 'service-policy', 'zone', 'zone-member', 'mls', 'ip inspect', 'priority-queue', 'show policy-map'], 'priorité à la voix, pare-feu par zones'],
  ['non', 'Routage avancé', ['router bgp', 'show ip bgp', 'router isis', 'vrf', 'ip vrf', 'show vrf', 'route-map', 'ip prefix-list', 'distribute-list', 'area', 'redistribute', 'redistribute rip', 'summary-address', 'ip summary-address', 'ip default-network', 'key chain', 'ip ospf authentication', 'ip ospf message-digest-key', 'ip ospf network', 'maximum-paths', 'distance', 'neighbor', 'variance', 'metric', 'eigrp stub', 'timers'], 'BGP, VRF, zones OSPF spéciales, filtres et authentification des routes'],
  ['non', 'Réglages rares d\'un switch', ['vtp', 'show vtp', 'udld', 'power', 'show power', 'mdix', 'sdm', 'show sdm', 'switchport trunk pruning', 'spanning-tree cost', 'spanning-tree port-priority', 'spanning-tree vlan N cost', 'mac address-table aging-time', 'private-vlan', 'show etherchannel', 'port-channel load-balance', 'lacp', 'show lacp', 'show pagp', 'switchport block', 'switchport voice'], 'VTP, alimentation par le câble (PoE), coûts du spanning-tree'],
  ['non', 'Réglages rares d\'une interface', ['ip address dhcp', 'mtu', 'delay', 'keepalive', 'load-interval', 'ip mtu', 'ip tcp', 'ip proxy-arp', 'no ip proxy-arp', 'ip redirects', 'no ip redirects', 'no ip unreachables', 'no ip route-cache', 'ip directed-broadcast', 'no ip directed-broadcast', 'encapsulation ppp', 'encapsulation hdlc', 'encapsulation frame-relay', 'ppp', 'media-type', 'negotiation', 'ip unnumbered', 'ip nat enable', 'no mop', 'mop', 'fair-queue', 'no fair-queue', 'arp timeout', 'ip verify', 'glbp N weighting', 'standby N authentication', 'standby N timers', 'standby N name'], 'taille des paquets, PPP, adresse d\'interface reçue par DHCP'],
  ['non', 'Système et licences', ['boot', 'config-register', 'license', 'show license', 'alias', 'ip host', 'ip tcp synwait-time', 'call-home', 'scheduler', 'control-plane', 'memory-size', 'show memory', 'show file', 'show boot', 'verify', 'format', 'more', 'configure replace', 'setup', 'kron', 'event manager', 'multilink', 'voice-card', 'crypto pki', 'show diag', 'show environment', 'cns', 'transport output', 'transport preferred', 'stopbits', 'speed', 'rotary', 'autocommand', 'session-timeout', 'access-class'], 'fichiers du système, licences, tâches planifiées'],
  ['non', 'Affichages rares', ['show ip cef', 'show ip traffic', 'show ip sockets', 'show tcp', 'show ip nbar', 'show ip flow', 'show ip multicast', 'show ip mroute', 'show ip igmp', 'ip multicast-routing', 'ip pim', 'ip igmp', 'show hosts', 'show sessions', 'show terminal', 'show line', 'show privilege', 'show aliases', 'show reload', 'show ip policy', 'show interfaces counters', 'show interfaces transceiver', 'show interfaces capabilities', 'show cdp interface', 'show cdp entry', 'show cdp traffic', 'show lldp', 'show ip dhcp server', 'show ip ospf border-routers', 'show ip ospf virtual-links', 'show ip eigrp interfaces', 'show ip eigrp traffic', 'show standby neighbors', 'show running-config all', 'show controllers', 'show spanning-tree detail', 'show spanning-tree inconsistentports', 'show ip dhcp relay'], 'multicast, statistiques de trafic']
];
const mots = VRAI.flatMap(([q, t, L]) => L.map(l => ({ q, t, m: l.split(' ') })));
/* Une ligne tapée correspond-elle au début d'une vraie commande ? Chaque mot peut être abrégé (2 lettres au moins). */
const debut = (m, t) => m.length <= t.length && m.every((x, k) => x === 'N' ? /^\d+$/.test(t[k]) : x === 'A.B.C.D' ? ip2n(t[k]) != null : t[k] === x || t[k] !== 'ip' && t[k].length >= Math.min(2, x.length) && x.startsWith(t[k]));   // « ip » n'abrège pas « ipv6 »
const SW6 = { q: 'non', t: 'IPv6 sur un switch : ici, un switch transmet l\'IPv6 sans avoir lui-même d\'adresse IPv6' };
function vraie(raw, d) { if (d && d.kind === 'switch' && /^\s*((do|no)\s+)?(sh\w*\s+|ping\s+)?ipv6\b/i.test(raw)) return SW6; let t = raw.trim().toLowerCase().split(/\s+/); let b = null; for (const T of [t, t[0] === 'do' || t[0] === 'no' ? t.slice(1) : null]) if (T && T.length) for (const x of mots) if (debut(x.m, T) && (!b || x.m.join('').length > b.m.join('').length)) b = x; return b; }
X.HORS.dit = (raw, d) => { const x = vraie(raw, d); return x ? `\n(Simulateur : cette commande existe sur un vrai Cisco, mais elle n’est pas simulée ici${x.q === 'bientôt' ? ' (prévu plus tard)' : ''}. Ce n’est pas une faute de frappe. Thème : ${x.t}.)` : ''; };

/* ---------- PC : commandes de Windows en plus ---------- */
const tir = m => m.replace(/\./g, '').replace(/(..)(?!$)/g, '$1-').toUpperCase(), col = (a, t) => String(a).padStart(t);
const PCS = {
  'ipconfig /flushdns': () => '\nConfiguration IP de Windows\n\nCache de résolution DNS vidé.',
  hostname: (N, d) => d.id,
  getmac: (N, d) => `\nAdresse physique    Nom du transport\n=================== ==========================================================\n${tir(d.mac)}   \\Device\\Tcpip_{SIMULATEUR}`,
  'route print': (N, d) => { const L = [], li = (a, m, g, i, k) => L.push(`${col(a, 17)}${col(m, 17)}${col(g, 17)}${col(i, 17)}${col(k, 7)}`), I = d.ip != null ? n2ip(d.ip) : null;
    if (I && d.gw != null) li('0.0.0.0', '0.0.0.0', n2ip(d.gw), I, 25); li('127.0.0.0', '255.0.0.0', 'On-link', '127.0.0.1', 331); li('127.0.0.1', '255.255.255.255', 'On-link', '127.0.0.1', 331);
    if (I) { const n = netOf(d.ip, d.mask); li(n2ip(n), n2ip(d.mask), 'On-link', I, 281); li(I, '255.255.255.255', 'On-link', I, 281); li(n2ip((n | ~d.mask) >>> 0), '255.255.255.255', 'On-link', I, 281); } const T = '='.repeat(75);
    return [T, 'Liste d\'Interfaces', ` 11...${tir(d.mac).replace(/-/g, ' ').toLowerCase()} ......Carte Ethernet`, '  1...........................Software Loopback Interface 1', T, '', 'IPv4 Table de routage', T, 'Itinéraires actifs :', 'Destination réseau    Masque réseau  Adr. passerelle   Adr. interface Métrique', ...L, T, 'Itinéraires persistants :', d.gw != null && !d.dhcp ? `  Adresse réseau    Masque réseau  Adresse passerelle Métrique\n${col('0.0.0.0', 17)}${col('0.0.0.0', 17)}${col(n2ip(d.gw), 17)}  Par défaut` : '  Aucun', T].join('\n'); },
  'netstat -an': (N, d) => ['', 'Connexions actives', '', '  Proto  Adresse locale         Adresse distante       État', ...[80, 443, 445, 9100].filter(p => S.svc(d, p)).map(p => '  TCP    ' + ('0.0.0.0:' + p).padEnd(23) + '0.0.0.0:0'.padEnd(23) + 'LISTENING'),
    ...(d.remote ? ['  TCP    ' + (n2ip(d.ip) + ':49152').padEnd(23) + (d.rvers + ':' + (d.rproto === 'ssh' ? 22 : 23)).padEnd(23) + 'ESTABLISHED'] : []), ...[[53, d.dnsOn], [69, d.tftpOn], [123, d.ntpOn], [162, d.snmpOn], [514, d.sysOn]].filter(x => x[1]).map(x => '  UDP    ' + ('0.0.0.0:' + x[0]).padEnd(23) + '*:*'), ...(d.role === 'srv' && d.dhcp && d.dhcp.pools && Object.keys(d.dhcp.pools).length ? ['  UDP    ' + '0.0.0.0:67'.padEnd(23) + '*:*'] : [])].join('\n')
};
Object.assign(PCS, { 'route print -4': PCS['route print'], 'netstat -a': PCS['netstat -an'], 'netstat -ano': PCS['netstat -an'], 'arp -a -v': null });
/* Vraies commandes de Windows que ce PC simulé ne fait pas */
const VRAI_PC = ['pathping', 'nbtstat', 'net', 'netstat', 'route', 'getmac', 'ipconfig', 'ping', 'tracert', 'arp', 'nslookup', 'systeminfo', 'gpupdate', 'gpresult', 'powershell', 'cmd', 'dir', 'cd', 'cls', 'ftp', 'tftp', 'shutdown', 'tasklist', 'whoami', 'sc', 'get-netipaddress', 'get-netipconfiguration', 'new-netipaddress', 'resolve-dnsname', 'test-connection', 'winget'];
X.HORS.pc = (N, d, t) => { const k = t.toLowerCase().replace(/\s+/g, ' ').trim(), f = PCS[k]; if (f) return f(N, d); const w = k.split(' ')[0]; return VRAI_PC.includes(w) ? `(Simulateur : « ${t.trim()} » existe sur un vrai Windows, mais ce PC ne la simule pas. Tape help pour voir ce qui marche ici.)` : null; };

/* ---------- Rejouer une configuration ----------
   Lit un « show running-config » ligne par ligne sur l'appareil id. Quand l'en-tête d'un bloc est refusé, tout son bloc est sauté :
   sinon ses lignes s'appliqueraient à l'interface d'avant. Renvoie { ok : lignes acceptées, non : [{ l, n, bloc, pourquoi, genre }] }. */
const TETE = /^(interface|router (?:rip|ospf|eigrp|bgp|isis|odr)|vlan \d|line|ip access-list|ip dhcp pool|crypto (isakmp|map|ipsec)|class-map|policy-map|ipv6 (router|dhcp)|key chain|control-plane|archive)\b/i;
const BRUIT = /^(!|building configuration|current configuration|using \d|version 1\d\.|end$|exit$|exit-address-family|\S+[>#])/i;
function charge(N, id, texte, opt = {}) {
  const d = N.devs[id], ok = [], non = []; d.pend = null; d.cur = null; setMode(d, 'conf');
  const L = String(texte).replace(/\r/g, '').split('\n'), run = !opt.fusion && L.some(l => /^(building|current) configuration|^version \d/i.test(l.trim())); let saute = '', bloc = '', ban = null;
  /* show running-config écrit les Port-channel avant leurs ports : ici, un Port-channel n'existe qu'une fois ses ports groupés. On le relit à la fin. */
  const suite = [], tard = []; let po = false; L.forEach((l, k) => { if (/^\S/.test(l)) po = /^interface port-channel/i.test(l); (po ? tard : suite).push(k); });
  suite.concat(tard).forEach(k => {
    const brut = L[k], l = brut.trim(), n = k + 1;
    if (ban) { ban.t += '\n' + brut; const e = ban.t.indexOf(ban.c); if (e >= 0) { const t = ban.t.slice(0, e).trim(); if (ban.q === 'motd') d.banner = t; else plus(d).bl = t; ok.push(`banner ${ban.q}`); ban = null; } return; }
    if (!l || BRUIT.test(l)) { if (l[0] === '!') { saute = ''; bloc = ''; if (d.mode !== 'conf') { d.cur = null; setMode(d, 'conf'); } } return; }
    const b = /^banner (motd|login) (\^C|\S)(.*)$/i.exec(l); if (b) { const e = b[3].indexOf(b[2]); if (e < 0) { ban = { q: b[1].toLowerCase(), c: b[2], t: b[3] }; return; } const t = b[3].slice(0, e).trim(); if (/motd/i.test(b[1])) d.banner = t; else plus(d).bl = t; ok.push(l); return; }
    const tete = TETE.test(l) || !/^\s/.test(brut) && bloc === ''; if (TETE.test(l)) { saute = ''; bloc = l; if (d.mode !== 'conf') { d.cur = null; setMode(d, 'conf'); } } else if (!/^\s/.test(brut) && L.some(x => /^\s+\S/.test(x))) { saute = ''; bloc = ''; if (d.mode !== 'conf') { d.cur = null; setMode(d, 'conf'); } }
    if (saute) { non.push({ l, n, bloc: saute, genre: 'bloc', pourquoi: `Ligne sautée : son bloc « ${saute} » a été refusé.` }); return; }
    if (/^interface vlan ?1$/i.test(l) && d.kind === 'router') { saute = l; const r = L.slice(k + 1, k + 4).map(x => x.trim()); if (/no ip address/.test(r[0]) && /shutdown/.test(r[1])) { saute = ''; ban = null; bloc = l; d.saut = 2; return; } }
    if (d.saut) { d.saut--; return; }
    const o = String((X.exec(N, id, l) || {}).out || ''); if (d.pend) { d.pend = null; }
    const err = /% (Invalid|Incomplete|Ambiguous|Bad|Unrecognized)|overlaps|Command rejected|^ERROR|Invalid (interface|encrypted|next hop)|%Inconsistent|only allowed if|Primary address must/m.test(o);
    if (!err) { ok.push(l); if (run && /^interface /i.test(l)) X.exec(N, id, 'no shutdown'); return; }   // show running-config n'écrit jamais « no shutdown » : sans « shutdown », le port est allumé
    const v = vraie(l, d), g = v ? 'simu' : 'refus'; non.push({ l, n, bloc, genre: g, pourquoi: v ? `Vraie commande, pas simulée ici (${v.t.toLowerCase()}).` : o.split('\n').filter(x => x.trim() && x.trim() !== '^')[0].trim() }); if (TETE.test(l)) saute = l;
  });
  delete d.saut; d.cur = null; setMode(d, 'user'); d.pend = null; return { ok, non };
}
Object.assign(S, { VRAI, VRAI_PC, SANS, vraie, charge });
})();
