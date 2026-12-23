# Extensions du moteur CiscoSim (r = remplacement unique)
def patch(r):
    r("function newDev(kind, id) {\n  const d = { id, kind,","function newDev(kind, id, model) {\n  const d = { id, kind, model,")
    r("  Object.assign(d, defaults(kind));","  Object.assign(d, defaults(kind, model));")
    r("function defaults(kind) {","function defaults(kind, model) {")
    r("if (kind === 'router') { for (const n of ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'Serial0/0/0'","if (kind === 'router') { for (const n of ['GigabitEthernet0/0', 'GigabitEthernet0/1', ...(model === '2911' ? ['GigabitEthernet0/2'] : []), 'Serial0/0/0'")
    r("const def = defaults(d.kind); CFG.forEach","const def = defaults(d.kind, d.model); CFG.forEach")
    r("const def = defaults(d.kind); for (const k of CFG)","const def = defaults(d.kind, d.model); for (const k of CFG)")
    # serveur DHCP sur un serveur
    r("const r = N.devs[o.dev]; if (r.kind !== 'router') continue;","const r = N.devs[o.dev]; if (r.kind !== 'router' && !r.dhcpOn) continue;")
    r("const h = r.ifs[o.ifn].helper;","const h = r.ifs ? r.ifs[o.ifn].helper : null;")
    r("if (!so || N.devs[so.dev].kind !== 'router') continue; if (!ping(N, r.id, h).ok)","if (!so || (N.devs[so.dev].kind !== 'router' && !N.devs[so.dev].dhcpOn)) continue; if (!ping(N, r.id, h).ok)")
    # trace du trajet
    r("    if (!nx) return { ok: false, why: 'arp', dev, path };","    if (!nx) { pkt.stop = { dev, key: h.key, target: h.target }; return { ok: false, why: 'arp', dev, path }; }")
    r("    dev = nx.dev; inIf = nx.ifn; origin = false;","    (pkt.trace = pkt.trace || []).push({ from: dev, fk: h.key, to: nx.dev, tk: nx.key, src: pkt.src, dst: pkt.dst, nh: h.target });\n    dev = nx.dev; inIf = nx.ifn; origin = false;")
    r("const a = deliver(C, from, pkt); let ok = a.ok;","const a = deliver(C, from, pkt); let ok = a.ok, bp = null, back = null;")
    r("{ const back = deliver(C, a.dev, { src: a.pkt.dst, dst: a.pkt.src, proto, sport: a.pkt.dport, dport: a.pkt.sport }); ok = back.ok; }","{ bp = { src: a.pkt.dst, dst: a.pkt.src, proto, sport: a.pkt.dport, dport: a.pkt.sport }; back = deliver(C, a.dev, bp); ok = back.ok; }")
    r("why: a.why, at: a.dev, path: a.path || [] };","why: a.why, at: a.dev, path: a.path || [], aller: a.ok, trace: pkt.trace || [], stop: pkt.stop, btrace: bp && bp.trace || [], bwhy: back && back.why, bat: back && back.dev, bstop: bp && bp.stop };")
    r("/* ---------- Analyse des commandes ---------- */","""// Chemin de couche 2 entre deux points (clés de build) : liste de [n° du lien, appareil de départ, appareil d'arrivée]
function l2path(N, k1, k2) {
  const E = {}, add = (a, b, i, x, y) => { (E[a] = E[a] || []).push([b, i, x, y]); (E[b] = E[b] || []).push([a, i, y, x]); };
  N.links.forEach(([a, ia, b, ib], i) => { const sa = side(N, a, ia), sb = side(N, b, ib); if (!sa.up || !sb.up) return; if (sa.untag && sb.untag) add(sa.untag, sb.untag, i, a, b); for (const v in sa.tag) if (sb.tag[v]) add(sa.tag[v], sb.tag[v], i, a, b); });
  const prev = { [k1]: null }, Q = [k1]; while (Q.length) { const k = Q.shift(); if (k === k2) break; for (const e of E[k] || []) if (!(e[0] in prev)) { prev[e[0]] = [k, e]; Q.push(e[0]); } }
  if (!(k2 in prev)) return []; const out = []; for (let k = k2; prev[k]; k = prev[k][0]) { const e = prev[k][1]; out.unshift([e[1], e[2], e[3]]); } return out;
}
// Résolution DNS : le serveur configuré sur le poste doit être joignable, avoir le service DNS activé et connaître le nom
function dnsAsk(N, d, name) { if (d.dns == null) return null; const s = Object.values(N.devs).find(x => x.kind === 'pc' && x.ip === d.dns && x.dnsOn); if (!s || !ping(N, d.id, d.dns).ok) return null; const r = (s.recs || []).find(x => x[0].toLowerCase() === name.toLowerCase().replace(/\\.$/, '')); return { ip: r ? ip2n(r[1]) : null, srv: s }; }

/* ---------- Analyse des commandes ---------- */""")
    r("  d.seen[tl] = true;\n  if (/^ipconfig","""  d.seen[tl] = true;
  const nsl = /^nslookup\\s+(\\S+)$/.exec(tl);
  if (nsl) { const R = dnsAsk(N, d, nsl[1]); if (!R) return { out: 'DNS request timed out.\\n    timeout was 2 seconds.\\n*** Le délai de la requête a expiré.' }; const h = `Serveur :   ${R.srv.id}\\nAddress:  ${n2ip(d.dns)}\\n\\n`; return { out: R.ip == null ? h + `*** ${R.srv.id} ne parvient pas à trouver ${nsl[1]} : Non-existent domain` : h + `Nom :    ${nsl[1]}\\nAddress:  ${n2ip(R.ip)}` }; }
  const nm = /^(ping\\s+-t|ping|tracert|curl)\\s+(?:https?:\\/\\/)?((?=[a-z0-9.-]*[a-z])[a-z0-9.-]+)\\/?$/.exec(tl);
  if (nm) { const R = dnsAsk(N, d, nm[2]);
    if (R && R.ip != null) { const a = n2ip(R.ip), x = pcExec(N, d, nm[1] + ' ' + a), k = nm[1].replace(/\\s+-t/, ''); d.seen[k + ' ' + nm[2]] = d.seen[k + ' ' + a]; x.out = x.out.replace(`Envoi d'une requête 'Ping'  ${a} avec`, `Envoi d'une requête 'ping' sur ${nm[2]} [${a}] avec`).replace(`l'itinéraire vers ${a} avec`, `l'itinéraire vers ${nm[2]} [${a}] avec`); return x; }
    if (nm[1] === 'curl') return { out: 'curl: (6) Could not resolve host: ' + nm[2] }; }
  if (/^ipconfig""")
    r("return { ip2n, n2ip, parseIf,","return { l2path, dhcpRequest, linkPeer, shortIf, dnsAsk, ip2n, n2ip, parseIf,")
