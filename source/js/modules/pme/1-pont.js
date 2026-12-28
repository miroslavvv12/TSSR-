/* =====================================================================
   Le pont : le réseau (CiscoSim), Windows (WsNet) et Linux (LinuxSim) ne font plus qu'une entreprise.

   Un seul état : P = { N : le réseau, A : SRV-DC1 et le poste CLI-W11, L : SRV-WEB }. Chacun porte « pont: 1 ».
   Dans N, trois appareils sont de vraies machines simulées : hote = 'srv' (SRV-DC1), 'cli' (CLI-W11) ou 'lin' (SRV-WEB).
     - leur adresse se lit chez eux (Windows ou Linux), leur câble dans le réseau ;
     - tout paquet qui part d'eux ou vers eux traverse le réseau : CiscoSim.ping() est le seul transporteur ;
     - à l'arrivée, c'est le pare-feu et les services de la machine visée qui décident.
   Sans « pont », aucun simulateur ne passe par ici : les labs ordinaires ne changent pas.
   ===================================================================== */
const Pont = (() => {
const C = CiscoSim, W = WsNet, X = LinuxSim, n2 = C.n2ip, i2 = C.ip2n;
let P = null;
const hote = (N, h) => Object.values(N.devs).find(d => d.hote === h) || null, vue = h => h === 'srv' ? P.A : W.poste(P.A);
/* Le temps d'une question, une copie d'une machine prend la place de l'original */
const avec = (q, f) => { const av = P; P = Object.assign({}, P, q); try { return f(); } finally { P = av; } };
const macC = m => String(m || '').replace(/[-:.]/g, '').toLowerCase().replace(/^(.{4})(.{4})(.{4})$/, '$1.$2.$3'), macL = m => m.replace(/\./g, '').replace(/(..)(?!$)/g, '$1:');

/* ---------- Les adresses des machines, recopiées dans le réseau avant chaque calcul ---------- */
const dnsLin = L => { const m = /^\s*nameserver\s+(\S+)/m.exec(X.lis(L, '/etc/resolv.conf') || ''); return m ? m[1] : null; };
function cale(N) {
  for (const d of Object.values(N.devs)) { if (!d.hote) continue; let r;
    if (d.hote === 'lin') { const i = P.L.net.ifs.enp0s3, a = i.up && i.ad[0], g = P.L.net.rt.find(x => !x.m && x.via); r = { ip: a && a[0], px: a && a[1], gw: a && g && g.via, dns: dnsLin(P.L), mac: i.mac }; }
    else { const m = W.net(P.A)[d.hote]; r = { ip: m.ip, px: m.px, gw: m.gw, dns: /^127\./.test(m.dns[0] || '') ? m.ip : m.dns[0], mac: m.mac }; }
    Object.assign(d, { ip: r.ip ? i2(r.ip) : null, mask: r.ip ? C.pmask(r.px) : null, gw: r.gw ? i2(r.gw) : null, dns: r.dns ? i2(r.dns) : null, mac: macC(r.mac) }); }
}

/* ---------- À l'arrivée : pare-feu, services, noms, adresses ---------- */
const IFL = 'enp0s3';
/* '' : le paquet entre. 'filtre' : jeté sans un mot. 'rejet' : refusé avec un message. */
function refuse(N, d, p) {
  const pr = p.proto || 'icmp', src = n2(p.src), dst = n2(p.dst);
  if (d.hote === 'lin') { const q = { pr, saddr: src, daddr: dst, iif: IFL, ct: 'new' }, r = { pr, saddr: dst, daddr: src, oif: IFL, ct: 'established' }; if (pr === 'icmp') { q.icmp = 'echo-request'; r.icmp = 'echo-reply'; } else { Object.assign(q, { dport: p.dport, sport: p.sport || 49152 }); Object.assign(r, { dport: p.sport || 49152, sport: p.dport }); }
    const e = X.filtre(P.L, 'input', q); return e !== 'accept' ? e === 'reject' ? 'rejet' : 'filtre' : X.filtre(P.L, 'output', r) !== 'accept' ? 'filtre' : ''; }
  return WsPf.decide(vue(d.hote), { pr: pr === 'icmp' ? 'ICMPv4' : pr.toUpperCase(), port: p.dport, src }).ok ? '' : 'filtre';
}
const ecoute = (N, d, port) => d.hote === 'lin' ? X.ecoutes(P.L).some(e => e.pr === 'tcp' && e.p === port && (/^(0\.0\.0\.0|\*|::)$/.test(e.a) || e.a === n2(d.ip))) : WsPf.ouvert(vue(d.hote), port);
/* null : pas de service DNS ici. Sinon { ip } ou {} si le nom est inconnu. */
function nom(N, d, q) { if (d.hote !== 'srv' || !W.service(P.A, 'DNS')) return null; const r = W.repond(P.A, q, 'A'), a = r.R.filter(x => x.t === 'A').pop(); return r.rc === 'echec' ? null : a ? { ip: a.d } : {}; }
const seg = (B, d) => B.find(d.id + ':nic');
/* Un poste du réseau demande une adresse à SRV-DC1 */
function bail(N, d, pc) { if (d.hote !== 'srv') return null; const l = W.dhcp.dora(P.A, { mac: W.mac(pc.mac), nom: pc.id.toLowerCase() + '.tssr.lan' }); return l.non ? null : { ip: i2(l.ip), mask: C.pmask(l.px), gw: l.gw ? i2(l.gw) : null, dns: l.dns[0] ? i2(l.dns[0]) : null, srv: d.id }; }
const rend = pc => { const D = W.net(P.A).dhcp; D.b = D.b.filter(b => b.mac !== W.mac(pc.mac)); };

/* Le câble de la machine mène-t-il à une prise qui marche ? (le voyant de la carte réseau) */
const lien = h => { const d = hote(P.N, h), q = d && !d.off && C.linkPeer(P.N, d.id, 'nic'); return !!q && C._.side(P.N, q[0], q[1]).up; };

/* ---------- Transporter ---------- */
/* Internet : un routeur « NET1 » porte deux adresses, 198.51.100.10 (un site) et 8.8.8.8 (un DNS). Les autres adresses publiques connues suivent le même chemin. */
const porte = ip => { const a = i2(ip); return Object.values(P.N.devs).find(d => d.kind === 'pc' ? d.ip === a : Object.values(d.ifs || {}).some(i => i.ip === a)) || null; };
const SITES = () => Object.values(W.PUB), publique = ip => ip in X.NET || SITES().includes(ip), dehors = ip => { const d = porte(ip); return d ? d.role === 'net' : publique(ip); };
const ports = ip => ip === '8.8.8.8' ? [53] : X.NET[ip] || [80, 443];
/* h : 'srv', 'cli', 'lin' ou le nom d'un appareil */
function va(h, ip, o) { cale(P.N); const d = hote(P.N, h) || P.N.devs[h], c = porte(ip) || !publique(ip) ? ip : o && o.proto === 'tcp' ? '198.51.100.10' : '8.8.8.8'; return Object.assign(C.ping(P.N, d.id, c, o), { moi: d.id }); }
const arrive = r => r.ok || ['filtre', 'rejet', 'svc'].includes(r.why);
const entree = r => typeof r.entree === 'number' ? n2(r.entree) : null;
/* TTL reçu : 64 pour Linux, 128 pour Windows et les postes, 255 pour un routeur ; un de moins par routeur traversé */
const ttl = r => { const d = P.N.devs[r.at]; return (d.kind === 'pc' ? d.hote === 'lin' ? 64 : 128 : 255) - (r.hops || 0); };

/* ---------- Vu de Windows ---------- */
const DE = A => W.surPoste(A) ? 'cli' : 'srv', dans = (A, f) => avec({ A: W.vrai(A) }, f);
const win = {
  lien: A => lien(DE(A)),
  ext(q, t) { const R = ext(q, t); return R.connu ? { rc: 'ok', aut: 0, ext: 1, R: R.L.map(x => ({ n: x[0], t: x[1], d: x[2].replace(/\.$/, ''), ttl: 300 })) } : null; },
  qui(ip) { const d = porte(ip); if (!d || d.off) return null; return d.role === 'net' ? { k: 'pub', n: d.id } : d.hote === 'srv' ? { k: 'srv', n: 'SRV-DC1' } : d.hote === 'cli' ? { k: 'cli', n: 'CLI-W11' } : { k: 'lan', n: d.id }; },
  joint: (A, ip) => dans(A, () => arrive(va(DE(A), ip, { proto: 'udp', dport: 53 }))),
  ping: (A, ip) => dans(A, () => { const r = va(DE(A), ip); if (r.ok) return { r: 'ok', ttl: ttl(r) }; if (r.why === 'arp' && r.at === r.moi && !r.aller) return { r: 'hote' }; const e = !r.aller && entree(r); if (r.why === 'rejet') return { r: 'hote', de: ip }; return e && r.why === 'drop' ? { r: 'hote', de: e } : e && r.why === 'acl' ? { r: 'hote', de: e, net: 1 } : { r: 'delai' }; }),
  tcp: (A, ip, p) => dans(A, () => { const r = va(DE(A), ip, { proto: 'tcp', dport: p }); if (r.ok) return { ok: !dehors(ip) || ports(ip).includes(p), w: 'service' }; return { ok: false, w: r.why === 'svc' ? 'service' : r.why === 'filtre' || r.why === 'rejet' ? 'filtre' : 'chemin' }; }),
  /* Le poste et SRV-DC1 sont-ils dans le même réseau de niveau 2 ? (la demande DHCP est une diffusion) */
  memeLan: A => dans(A, () => { const B = C.build(P.N), s = hote(P.N, 'srv'), c = hote(P.N, 'cli'); if (s.off || c.off || B.tp[seg(B, c)] || seg(B, s) !== seg(B, c)) return false; const o = B.owners.find(x => x.dev === s.id); return !!o && !C._.SEC.dhcp(P.N, B, c, o).ko; }),
  pris(ip, mac) { cale(P.N); const a = i2(ip); return Object.values(P.N.devs).some(d => !d.off && (d.kind === 'pc' ? d.ip === a && macC(mac) !== d.mac : Object.values(d.ifs || {}).some(i => i.ip === a))); }
};

/* ---------- Vu de Linux ---------- */
const chez = (st, f) => avec({ L: st }, f);
const lin = {
  lien: () => lien('lin'),
  /* p : { pr, port }. Rend { ok, ttl, loin } ou { non, de } */
  trajet: (st, ip, p) => chez(st, () => { const icmp = p.pr === 'icmp', r = va('lin', ip, icmp ? {} : { proto: p.pr, dport: p.port }), e = !r.aller && entree(r); if (r.ok || r.why === 'svc') return { ok: 1, ttl: ttl(r), loin: dehors(ip) ? 1 : 0 }; if (r.aller) return { non: 'silence' };
    if (r.why === 'rejet') return { non: icmp ? 'rejet' : 'refus' }; if (r.why === 'arp' && r.at === r.moi) return { non: 'injoignable' }; if (r.why === 'drop' && e) return { non: 'injoignable', de: e }; if (r.why === 'acl' && e) return icmp ? { non: 'acl', de: e } : { non: 'injoignable', de: e }; return { non: 'silence' }; }),
  port: (st, ip, port, pr) => chez(st, () => { if (dehors(ip)) return ports(ip).includes(pr === 'udp' ? 'udp' + port : port) || ip === '8.8.8.8' && port === 53 ? 'ok' : 'silence'; if (pr === 'udp') { const d = porte(ip); return port === 53 && d && (d.hote === 'srv' ? W.service(P.A, 'DNS') : d.dnsOn) ? 'ok' : 'refus'; } return va('lin', ip, { proto: 'tcp', dport: port }).ok ? 'ok' : 'refus'; }),
  dns: (st, srv, q, t) => chez(st, () => { const d = porte(srv); q = q.toLowerCase().replace(/\.$/, ''); if (!d || d.role === 'net') { const R = ext(q, t); return { s: R.connu ? 'NOERROR' : 'NXDOMAIN', R: R.L }; } if (d.hote !== 'srv') return null; const r = W.repond(P.A, q, t), pt = x => /^(CNAME|NS|PTR|MX|SRV)$/.test(x.t) ? x.d.replace(/\.?$/, '.') : x.d;
    return { s: { ok: 'NOERROR', nx: 'NXDOMAIN' }[r.rc] || 'SERVFAIL', R: r.R.map(x => [x.n, x.t, pt(x)]), soa: r.z && r.z.n }; }),
  voisins: st => chez(st, () => { const B = C.build(P.N), m = hote(P.N, 'lin'), i = st.net.ifs[IFL]; if (!i.up || m.ip == null) return []; const vu = [m.gw, m.dns].filter((a, k, L) => a != null && L.indexOf(a) === k); return vu.flatMap(a => { const o = B.owners.find(x => x.ip === a && x.dev !== m.id && B.find(x.key) === seg(B, m)); return o ? [[n2(a), IFL, macL(P.N.devs[o.dev].kind === 'pc' ? P.N.devs[o.dev].mac : C.macOf(o.dev + ':' + o.ifn))]] : []; }); }),
  bail: (st, mac, h) => chez(st, () => { const B = C.build(P.N), s = hote(P.N, 'srv'), m = hote(P.N, 'lin'); if (s.off || seg(B, s) !== seg(B, m)) return null; const l = W.dhcp.dora(P.A, { mac: W.mac(mac), nom: h }); return l.non ? null : { ip: l.ip, m: l.px, gw: l.gw, dns: l.dns, srv: l.srv }; }),
  /* La page d'une machine du réseau qui n'est pas un serveur web simulé en détail */
  page: (st, ip) => { const d = avec({ L: st }, () => porte(ip)); return !d || d.role === 'net' ? null : { c: 200, b: `<html><body><h1>${d.nom || d.id}</h1></body></html>\n`, h: { Server: 'simulateur', 'Content-Type': 'text/html' } }; }
};
/* Les noms d'Internet, les mêmes pour tout le monde. Rend { connu, L: [[nom, type, valeur]] } */
function ext(q, t) { q = q.toLowerCase().replace(/\.$/, ''); const net = Object.values(P.N.devs).find(d => d.role === 'net'), R = [...(net && net.recs || []).map(x => [x[0].toLowerCase(), 'A', x[1]]), ...Object.entries(W.PUB).map(([n, d]) => [n, 'A', d])], Z = [...R, ...X.ZONE.filter(z => !R.some(r => r[0] === z[0] && r[1] === z[1] || z[1] === 'CNAME' && r[0] === z[0]))], L = []; let n = q; if (t === 'PTR') return { connu: false, L };
  for (let k = 0; k < 8; k++) { const c = t !== 'CNAME' && Z.find(z => z[0] === n && z[1] === 'CNAME'); if (!c) break; L.push(c); n = c[2].replace(/\.$/, ''); } L.push(...Z.filter(z => z[0] === n && (z[1] === t || t === 'ANY')).slice(0, t === 'A' ? 1 : 99)); return { connu: Z.some(z => z[0] === q || z[0].endsWith('.' + q)), L }; }

/* ---------- Ouvrir une page web, comme un navigateur ----------
   h : 'cli', 'srv' ou le nom d'un appareil. Rend { k: 'page', c, b, h, url, ip } ou { k: 'nom' | 'dns' | 'delai' | 'injoignable' | 'refus' | 'https', … } */
function web(h, url, n = 0) {
  const m = /^(?:(https?):\/\/)?([^/:?#\s]+)(?::(\d+))?(\/\S*)?$/i.exec(String(url).trim()); if (!m) return { k: 'adresse' }; const pro = (m[1] || 'http').toLowerCase(), nomH = m[2].toLowerCase(), port = +(m[3] || (pro === 'https' ? 443 : 80)), p = m[4] || '/', d = hote(P.N, h) || P.N.devs[h], u = `${pro}://${nomH}${m[3] ? ':' + port : ''}${p}`; cale(P.N); let ip = i2(nomH) != null ? nomH : null;
  if (!ip) { if (d.hote === 'cli' || d.hote === 'srv') { const r = W.resout(vue(d.hote), nomH, 'A'), a = r.R && r.R.filter(x => x.t === 'A').pop(); if (r.rc !== 'ok' || !a) return { k: r.rc === 'nx' || r.rc === 'ok' ? 'nom' : 'dns', nom: nomH, url: u }; ip = a.d; } else { const r = C.dnsAsk(P.N, d, nomH); if (!r || r.ip == null) return { k: r ? 'nom' : 'dns', nom: nomH, url: u }; ip = n2(r.ip); } }
  const r = va(h, ip, { proto: 'tcp', dport: port }), x = { nom: nomH, ip, port, url: u }; if (!r.ok) return Object.assign(x, { k: r.why === 'svc' || r.why === 'rejet' ? 'refus' : r.why === 'arp' && r.at === r.moi || r.why === 'drop' || r.why === 'noroute' ? 'injoignable' : 'delai' });
  if (dehors(ip)) return Object.assign(x, ports(ip).includes(port) ? { k: 'page', c: 200, b: `<h1>${nomH}</h1><p>Le simulateur n'a pas accès à Internet : cette page remplace le vrai site.</p>`, h: {}, dehors: 1 } : { k: 'delai' });
  const t = porte(ip); if (t.hote !== 'lin') return Object.assign(x, { k: 'page', c: 200, b: `<h1>${t.nom || t.id}</h1>`, h: {} }); if (pro === 'https') return Object.assign(x, { k: 'https' });
  const R = X.sert(P.L, { h: nomH, port, p, ip: n2(d.ip), dst: ip, m: 'GET', ag: 'Mozilla/5.0' }); if (!R || R.texte != null) return Object.assign(x, { k: 'refus' }); if (R.c >= 300 && R.c < 400 && R.h.Location && n < 5) return web(h, /^\w+:/.test(R.h.Location) ? R.h.Location : `http://${nomH}${m[3] ? ':' + port : ''}${R.h.Location}`, n + 1); return Object.assign(x, { k: 'page', c: R.c, b: R.b, h: R.h });
}
function curl(N, d, url) { const r = web(d.id, url), q = r.nom; d.seen['curl ' + q] = r.k === 'page'; if (r.k === 'page') return { out: r.b.trimEnd() }; const t = { nom: `(6) Could not resolve host: ${q}`, dns: `(6) Could not resolve host: ${q}`, refus: `(7) Failed to connect to ${q} port ${r.port}: Connection refused`, injoignable: `(28) Failed to connect to ${q} port ${r.port}: Timed out`, delai: `(28) Failed to connect to ${q} port ${r.port}: Timed out`, https: '(Simulateur : le HTTPS n\'est pas simulé depuis ce poste. Teste-le avec curl sur SRV-WEB.)', adresse: '(3) URL using bad/illegal format or missing URL' }[r.k]; return { out: r.k === 'https' ? t : 'curl: ' + t }; }

C.pont = { cale, refuse, ecoute, nom, bail, rend, curl }; W.pont = win; X.pont = lin;
/* Brancher une entreprise (null : aucune) */
return { lien, lie(p) { P = p; }, get P() { return P; }, hote, va, web, cale, porte, dehors, memeLan: () => win.memeLan(P.A) };
})();
