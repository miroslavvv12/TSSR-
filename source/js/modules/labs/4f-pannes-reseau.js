/* =====================================================================
   Pannes de réseau : ce qu'un appareil dit quand quelque chose ne va pas.
   Le calcul est dans 4-cisco-moteur.js : tempetes (boucle sans spanning-tree), natifs (VLAN natif différent), memes et repond (adresse en double).
   Ici : les messages de console, « show spanning-tree inconsistentports » et l'état d'une plage DHCP.
   Textes : %SPANTREE-2-RECV_PVID_ERR et BLOCK_PVID_LOCAL (document Cisco 116514), UNBLOCK_CONSIST_PORT (24063), %SW_MATM-4-MACFLAP_NOTIF (221722).
   Pas confirmés chez Cisco : BLOCK_PVID_PEER, %CDP-4-NATIVE_VLAN_MISMATCH, %IP-4-DUPADDR, *PVID_Inc et le tableau des ports incohérents.
   ===================================================================== */
(() => {
const S = CiscoSim, X = S._, { SEC, add, isSwPort, physUp, macOf } = X;
/* Mémoire des messages déjà dits : jamais enregistrée, jamais copiée avec le réseau */
const MEM = new WeakMap(), mem = d => { let m = MEM.get(d); if (!m) MEM.set(d, m = { dit: {}, pv: {} }); return m; }, MIN = 60e3;
S.messagesNeufs = N => { for (const d of Object.values(N.devs)) MEM.delete(d); };   // un réseau que l'on vient d'ouvrir : tout est à redire
const log = (d, t) => (d.logq = d.logq || []).push(t);
/* Un vrai appareil répète ces messages : ici, une fois par minute au plus */
const redit = (d, k, t) => { const m = mem(d).dit, x = Date.now(); if (m[k] && x - m[k] < MIN) return; m[k] = x; log(d, t); };
const memoOk = (d, vus) => { const m = mem(d).dit; for (const k of Object.keys(m)) if (!vus.has(k)) delete m[k]; };

function alarmes(N) {
  const vus = {}, note = (d, k, t) => { (vus[d.id] = vus[d.id] || new Set()).add(k); redit(d, k, t); }, sw = Object.values(N.devs).filter(d => d.kind === 'switch' && !d.off), pv = {};
  /* Boucle : la même adresse MAC arrive par deux ports */
  for (const [v, L] of Object.entries(S.tempetes(N))) {
    const hote = sw.flatMap(d => Object.keys(d.ifs).filter(n => isSwPort(d, n) && d.ifs[n].mode === 'access' && d.ifs[n].vlan === +v).map(n => S.linkPeer(N, d.id, n))).filter(p => p && N.devs[p[0]].kind === 'pc').map(p => N.devs[p[0]].mac)[0];
    for (const id of new Set(L.flatMap(e => [e.a, e.b]))) { const d = N.devs[id], P = Object.keys(d.ifs).filter(n => { if (!isSwPort(d, n) || !physUp(N, id, n)) return false; const p = S.linkPeer(N, id, n); return p && N.devs[p[0]].kind === 'switch' && (d.ifs[n].mode === 'trunk' ? !d.ifs[n].allowed || d.ifs[n].allowed.includes(+v) : d.ifs[n].vlan === +v); }).sort(X.ifSort);
      if (P.length > 1) note(d, 'boucle' + v, `%SW_MATM-4-MACFLAP_NOTIF: Host ${hote || macOf(id + ':bridge')} in vlan ${v} is flapping between port ${S.shortIf(P[0])} and port ${S.shortIf(P[1])}`); }
  }
  /* VLAN natif différent */
  for (const [a, ia, b, ib] of S.LK(N)) { const A = N.devs[a], B = N.devs[b]; if (A.kind !== 'switch' || B.kind !== 'switch' || !physUp(N, a, ia) || !physUp(N, b, ib)) continue; const K = S.natifs(N, a, ia, b, ib); if (!K) continue;
    for (const [d, n, o, m] of [[A, ia, B, ib], [B, ib, A, ia]]) { const moi = d.ifs[n].native, lui = o.ifs[m].native, P = pv[d.id] = pv[d.id] || {}; P[n] = [moi, lui];
      if (!mem(d).pv[n]) for (const t of [`RECV_PVID_ERR: Received BPDU with inconsistent peer vlan id ${lui} on ${n} VLAN${moi}.`, `BLOCK_PVID_PEER: Blocking ${n} on VLAN${lui}. Inconsistent peer vlan.`, `BLOCK_PVID_LOCAL: Blocking ${n} on VLAN${moi}. Inconsistent local vlan.`]) log(d, '%SPANTREE-2-' + t);
      if (X.cdpOk(d, n) && X.cdpOk(o, m)) note(d, 'natif' + n, `%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on ${n} (${moi}), with ${o.hostname} ${m} (${lui}).`); } }
  for (const d of sw) { const av = mem(d).pv, ap = pv[d.id] || {}; for (const n in av) if (!ap[n]) for (const v of av[n]) log(d, `%SPANTREE-2-UNBLOCK_CONSIST_PORT: Unblocking ${n} on VLAN${v}. Port consistency restored.`); mem(d).pv = ap; }
  /* Adresse d'un routeur portée aussi par un autre appareil du même réseau. Le calcul complet n'est fait que si une adresse existe deux fois. */
  const T = {}, deux = []; for (const d of Object.values(N.devs)) for (const a of d.off ? [] : d.kind === 'pc' ? [d.ip] : Object.values(d.ifs).map(i => i.ip)) if (a != null) { (T[a] = T[a] || []).push(d.id); if (T[a].length === 2) deux.push(a); }
  if (deux.length) { const C = S.build(N); for (const a of deux) for (const o of C.owners.filter(o => o.ip === a && !o.virt && N.devs[o.dev].kind !== 'pc' && N.devs[o.dev].role !== 'net')) { const x = C.tp[C.find(o.key)] ? null : X.memes(C, a, C.find(o.key), o.dev).find(z => !z.virt); if (x) note(N.devs[o.dev], 'double' + a, `%IP-4-DUPADDR: Duplicate address ${S.n2ip(a)} on ${o.ifn}, sourced by ${N.devs[x.dev].kind === 'pc' ? N.devs[x.dev].mac : macOf(x.dev + ':' + x.ifn)}`); } }
  for (const d of Object.values(N.devs)) if (d.kind !== 'pc') memoOk(d, vus[d.id] || new Set());
}
/* Après une commande, le moteur appelle SEC.surveille. Après un geste sur le plan, la page appelle S.surveille, qui range aussi les messages (heure, « show logging », Syslog). */
const avant = SEC.surveille; SEC.surveille = N => { avant(N); alarmes(N); }; S.surveille = N => { SEC.surveille(N); X.ADM.passe(N); };

add('priv', 'show spanning-tree inconsistentports', (N, d) => {
  d.seen['show spanning-tree inconsistentports'] = true; const L = []; for (const v of Object.keys(d.vlans).map(Number).filter(v => v < 1002)) for (const k in S.stpV(N, v).inc) { const [id, n] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)]; if (id === d.id) L.push('VLAN' + String(v).padStart(4, '0').padEnd(17) + n.padEnd(23) + 'Port VLAN ID Mismatch'); }
  return ['', 'Name                 Interface              Inconsistency', '-------------------- ---------------------- ------------------', ...L, '', 'Number of inconsistent ports (segments) in the system : ' + L.length].join('\n'); }, 'switch');

/* Plage DHCP d'un serveur : { de, a, total, libres, baux }. Une adresse prise par un appareil réglé à la main n'est pas libre. */
S.plageDhcp = (N, d) => { const c = d.dhcpC; if (!c) return null; const net = S.ip2n(c.net), de = Math.max(S.ip2n(c.first), net + 1), fin = ((net | (~S.ip2n(c.mask) >>> 0)) >>> 0) - 1, a = c.last ? Math.min(S.ip2n(c.last), fin) : fin, B = (d.leases || []).slice().sort((x, y) => x.ip - y.ip), pris = new Set(B.map(l => l.ip)); for (const x of Object.values(N.devs)) for (const z of x.kind === 'pc' ? [x.ip] : Object.values(x.ifs).map(i => i.ip)) if (z != null) pris.add(z); return { de, a, total: a - de + 1, libres: a - de + 1 - [...pris].filter(x => x >= de && x <= a).length, baux: B }; };
})();
