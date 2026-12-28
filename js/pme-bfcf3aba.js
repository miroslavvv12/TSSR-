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
/* =====================================================================
   La Menuiserie Lorvanel : une PME inventée (24 personnes, un siège, une agence).
   PME.neuve() construit tout : le réseau, SRV-DC1 et CLI-W11, SRV-WEB. PME.sauve() et PME.ouvre() l'enregistrent et la reprennent.
   La documentation (DOC) dit ce qui DOIT être. Elle ne change pas quand quelque chose tombe en panne.
   ===================================================================== */
const PME = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, D = WsAD, E = NetExos, JOUR = 864e5;
const M24 = '255.255.255.0', S = '192.168.10.', V = '192.168.66.', G = '192.168.20.';

/* ---------- Qui travaille où ---------- */
const GENS = {
  pgirard: { n: 'Paul Girard', r: 'comptable', poste: 'CLI-W11', lieu: 'siège, rez-de-chaussée' }, nroux: { n: 'Nadia Roux', r: 'responsable RH', poste: 'PC-RH', lieu: 'siège, étage' }, spetit: { n: 'Sonia Petit', r: 'comptable', poste: 'PC-COMPTA', lieu: 'siège, étage' },
  jbernard: { n: 'Julie Bernard', r: 'commerciale', poste: 'PC-AG1', lieu: 'agence' }, tleroy: { n: 'Thomas Leroy', r: 'commercial', poste: 'PC-AG2', lieu: 'agence' }, amorel: { n: 'Alice Morel', r: 'administratrice systèmes', poste: '', lieu: 'siège, trois jours par semaine' }
};

/* ---------- SRV-WEB : Debian 12 et l'intranet, servi par nginx ---------- */
const PAGE = `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><title>Intranet Lorvanel</title></head>
<body>
<h1>Intranet Lorvanel</h1>
<ul>
<li>Planning des chantiers</li>
<li>Annuaire interne</li>
<li>Demandes de congés</li>
</ul>
</body>
</html>
`, SITE = `# Intranet de la menuiserie
server {
    listen 80;
    server_name intranet.tssr.lan srv-web.tssr.lan;

    root /var/www/intranet;
    index index.html;
}
`;
X.MACHINES['srv-web'] = st => {
  const h = 'srv-web', nd = p => X.noeud(st, p), hier = X.JOUR, root = c => { st.user = 'root'; st.sh = X.shell(st, 'root'); X.exec(st, c); };
  root('apt install -y nginx > /dev/null 2>&1'); X.dossier(st, '/var/www/intranet', 0o755, 0, 0); X.installe(st, '/var/www/intranet/index.html', PAGE); X.installe(st, '/etc/nginx/sites-available/intranet', SITE); root('ln -s /etc/nginx/sites-available/intranet /etc/nginx/sites-enabled/intranet'); root('rm /etc/nginx/sites-enabled/default'); root('systemctl restart nginx');
  nd('/etc/hosts').d = nd('/etc/hosts').d.replace(/tssr-pc/g, h); nd('/etc/network/interfaces').d = nd('/etc/network/interfaces').d.replace('192.168.1.10/', S + '30/').replace('192.168.1.1\n', S + '254\n'); nd('/etc/resolv.conf').d = `search tssr.lan\nnameserver ${S}10\n`; nd('/etc/hostname').d = h + '\n'; st.hn = h;
  Object.assign(st.net.ifs.enp0s3, { ad: [[S + '30', 24]], mac: '08:00:27:5c:1e:30' }); st.net.rt.forEach(r => { if (!r.m) r.via = S + '254'; }); for (const k of ['ed25519', 'rsa']) for (const e of ['', '.pub']) { const n = nd(`/etc/ssh/ssh_host_${k}_key${e}`); n.d = n.d.replace('tssr-pc', h); }
  X.otCompte(st, 'alice'); for (const f of ['/var/log/auth.log', '/var/log/syslog']) nd(f).d = ''; for (const f of ['/var/log/nginx/access.log', '/var/log/nginx/error.log']) if (nd(f)) nd(f).d = ''; nd('/etc/motd').d = 'SRV-WEB : intranet de la Menuiserie Lorvanel\n';
  /* installé il y a longtemps, démarré avec la machine */
  for (const n of Object.values(st.fs)) if (n.mt > hier) n.mt = hier; const bt = X.boot(st) + 6000; for (const s of Object.values(st.svc)) if (s.t > hier) s.t = bt; st.jr = st.jr.filter(e => !/CRON|sauvegarde|sudo|apt/.test(e.i) && !(e.i === 'sshd' && e.p !== 312) && !(e.t > hier && !/nginx/.test(e.u || ''))); const vu = new Set(); st.jr = st.jr.reverse().filter(e => { if (!/nginx/.test(e.u || '')) return true; const k = e.m; if (vu.has(k) || /Stop|Deactivated/.test(k)) return false; vu.add(k); e.t = bt; return true; }).reverse().sort((a, b) => a.t - b.t);
  Object.assign(st, { user: 'dimitri', cwd: '/home/dimitri', dec: 0, seen: {}, hist: [], sudoT: {} }); st.sh = X.shell(st, 'dimitri');
};
function linux() { const L = X.newSys('srv-web'); Object.assign(L, { ici: 'srv-web', pont: 1, lan: { r: S + '0/24', gw: S + '254', adm: S + '20' } }); return L; }

/* ---------- SRV-DC1 (annuaire, DNS, DHCP) et le poste CLI-W11 ---------- */
function windows() {
  const A = D.vide(); WsMis.x.soc(A); WsFs.M(A); D.cale(A); A.pont = 1; const N = W.net(A), z = W.zone(A, 'tssr.lan'); N.dns.fwd = ['8.8.8.8'];
  for (const [h, t, d] of [['srv-web', 'A', S + '30'], ['intranet', 'CNAME', 'srv-web.tssr.lan'], ['imp1', 'A', S + '40']]) W.dns.ajoute(A, z, { h, t, d });
  Object.assign(N.dhcp, { on: 1, outils: 1, aut: 1, grp: 1, b: [], sc: [{ id: S + '0', n: 'Postes du siège', px: 24, a: S + '100', z: S + '199', on: 1, dur: 8 * JOUR, ex: [], opt: { 3: [S + '254'], 6: [S + '10'], 15: ['tssr.lan'] }, res: [] }] }); return A;
}

/* ---------- Le réseau ---------- */
const acc = (p, v, d) => [`interface ${p}`, `description ${d}`, 'switchport mode access', `switchport access vlan ${v}`, 'exit'], trunk = (p, d) => [`interface ${p}`, `description ${d}`, 'switchport mode trunk', 'switchport trunk allowed vlan 10,66', 'exit'];
const VL = ['vlan 10', 'name SIEGE', 'vlan 66', 'name VISITEURS', 'exit'], P = (x, y) => ({ x, y });
const RESEAU = {
  devs: { NET1: P(560, 40), 'R-SIEGE': P(560, 170), 'SW-SIEGE': P(470, 290), 'SW-ETAGE': P(850, 290), 'SRV-DC1': P(160, 220), 'SRV-WEB': P(160, 370), 'CLI-W11': P(300, 470), 'PC-ADMIN': P(440, 560), IMP1: P(580, 470), 'PC-RH': P(740, 560), 'PC-COMPTA': P(880, 470), AP1: P(1060, 370), 'SRV-VISIT': P(1080, 210), LAP1: P(1060, 540), 'R-AGENCE': P(1330, 170), 'SW-AGENCE': P(1330, 310), 'PC-AG1': P(1260, 470), 'PC-AG2': P(1400, 560) },
  links: [['R-SIEGE', 'g0/1', 'NET1', 'g0/0'], ['R-SIEGE', 'g0/0', 'SW-SIEGE', 'g0/1'], ['SW-SIEGE', 'g0/2', 'SW-ETAGE', 'g0/1'], ['SRV-DC1', '', 'SW-SIEGE', 'f0/1'], ['SRV-WEB', '', 'SW-SIEGE', 'f0/2'], ['CLI-W11', '', 'SW-SIEGE', 'f0/3'], ['PC-ADMIN', '', 'SW-SIEGE', 'f0/4'], ['IMP1', '', 'SW-SIEGE', 'f0/5'], ['PC-RH', '', 'SW-ETAGE', 'f0/1'], ['PC-COMPTA', '', 'SW-ETAGE', 'f0/2'], ['AP1', 'g0', 'SW-ETAGE', 'f0/10'], ['SRV-VISIT', '', 'SW-ETAGE', 'f0/11'], ['R-SIEGE', 's0/0/0', 'R-AGENCE', 's0/0/0'], ['R-AGENCE', 'g0/0', 'SW-AGENCE', 'g0/1'], ['PC-AG1', '', 'SW-AGENCE', 'f0/1'], ['PC-AG2', '', 'SW-AGENCE', 'f0/2']],
  nom: { 'SRV-DC1': 'Annuaire, DNS, DHCP', 'SRV-WEB': 'Intranet', 'CLI-W11': 'Paul Girard', 'PC-ADMIN': 'Ton poste', IMP1: 'Imprimante', 'PC-RH': 'Nadia Roux', 'PC-COMPTA': 'Sonia Petit', AP1: 'Wi-Fi visiteurs', 'SRV-VISIT': 'DHCP visiteurs', LAP1: 'Un visiteur', 'PC-AG1': 'Julie Bernard', 'PC-AG2': 'Thomas Leroy', NET1: 'Internet' },
  zones: [[60, 110, 1110, 530, 'Siège, Valbrune'], [1190, 110, 300, 530, 'Agence, Saint-Orme']],
  cli: {
    'R-SIEGE': ['hostname R-SIEGE', 'interface g0/0', 'description Vers SW-SIEGE', 'no shutdown', 'exit', 'interface g0/0.10', 'encapsulation dot1Q 10', `ip address ${S}254 ${M24}`, 'ip nat inside', 'exit', 'interface g0/0.66', 'encapsulation dot1Q 66', `ip address ${V}254 ${M24}`, 'ip access-group 101 in', 'ip nat inside', 'exit', 'interface g0/1', 'description Vers Internet', 'ip address 203.0.113.2 255.255.255.252', 'ip nat outside', 'no shutdown', 'exit', 'interface s0/0/0', 'description Vers agence', 'ip address 10.0.0.1 255.255.255.252', 'clock rate 128000', 'ip nat inside', 'no shutdown', 'exit',
      'ip route 0.0.0.0 0.0.0.0 203.0.113.1', `ip route ${G}0 ${M24} 10.0.0.2`, `access-list 1 permit ${S}0 0.0.0.255`, `access-list 1 permit ${G}0 0.0.0.255`, `access-list 1 permit ${V}0 0.0.0.255`, 'ip nat inside source list 1 interface g0/1 overload', 'access-list 101 deny ip any 192.168.0.0 0.0.255.255', 'access-list 101 deny ip any 10.0.0.0 0.255.255.255', 'access-list 101 permit ip any any'],
    'SW-SIEGE': ['hostname SW-SIEGE', ...VL, ...trunk('g0/1', 'Vers R-SIEGE'), ...trunk('g0/2', 'Vers SW-ETAGE'), ...acc('f0/1', 10, 'SRV-DC1'), ...acc('f0/2', 10, 'SRV-WEB'), ...acc('f0/3', 10, 'CLI-W11'), ...acc('f0/4', 10, 'PC-ADMIN'), ...acc('f0/5', 10, 'IMP1'), 'interface vlan 10', `ip address ${S}2 ${M24}`, 'no shutdown', 'exit', `ip default-gateway ${S}254`],
    'SW-ETAGE': ['hostname SW-ETAGE', ...VL, ...trunk('g0/1', 'Vers SW-SIEGE'), ...acc('f0/1', 10, 'PC-RH'), ...acc('f0/2', 10, 'PC-COMPTA'), ...acc('f0/10', 66, 'Borne visiteurs'), ...acc('f0/11', 66, 'SRV-VISIT'), 'interface vlan 10', `ip address ${S}3 ${M24}`, 'no shutdown', 'exit', `ip default-gateway ${S}254`],
    'R-AGENCE': ['hostname R-AGENCE', 'interface g0/0', 'description Vers SW-AGENCE', `ip address ${G}254 ${M24}`, 'no shutdown', 'exit', 'interface s0/0/0', 'description Vers siege', 'ip address 10.0.0.2 255.255.255.252', 'no shutdown', 'exit', 'ip route 0.0.0.0 0.0.0.0 10.0.0.1'],
    'SW-AGENCE': ['hostname SW-AGENCE', 'interface vlan 1', `ip address ${G}2 ${M24}`, 'no shutdown', 'exit', `ip default-gateway ${G}254`]
  },
  srv: { 'SRV-VISIT': { dhcp: { net: V + '0', mask: M24, gw: V + '254', dns: '8.8.8.8', first: V + '100', last: V + '199' } } },
  ap: { AP1: [['Lorvanel-Visiteurs', 'Bienvenue-66', null]] }, wifi: { LAP1: ['Lorvanel-Visiteurs', 'Bienvenue-66'] },
  pc: { 'SRV-VISIT': { ip: V + '10', mask: M24, gw: V + '254', dns: '8.8.8.8' }, 'PC-ADMIN': { ip: S + '20', mask: M24, gw: S + '254', dns: S + '10' }, IMP1: { ip: S + '40', mask: M24, gw: S + '254', dns: S + '10' }, 'PC-AG1': { ip: G + '21', mask: M24, gw: G + '254', dns: S + '10' }, 'PC-AG2': { ip: G + '22', mask: M24, gw: G + '254', dns: S + '10' } },
  puis: [{ pc: { 'PC-RH': 'dhcp', 'PC-COMPTA': 'dhcp', LAP1: 'dhcp' } }]
};
const HOTES = { 'SRV-DC1': 'srv', 'CLI-W11': 'cli', 'SRV-WEB': 'lin' };
/* Rend l'entreprise en marche, comme la décrit la documentation, déjà branchée au pont */
function neuve() {
  const p = { v: 1, N: { devs: {}, links: [], pos: {}, pont: 1 }, A: windows(), L: linux(), lab: {} }, N = p.N; Pont.lie(p);
  for (const id in RESEAU.devs) { N.devs[id] = /^R-/.test(id) ? C.newDev('router', id, '2911') : E.mk(id, E.kindOf(id)); N.pos[id] = Object.assign({}, RESEAU.devs[id]); if (HOTES[id]) N.devs[id].hote = HOTES[id]; }
  const err = E.apply(N, RESEAU); if (err.length) throw new Error(err.join('\n')); for (const d of Object.values(N.devs)) { delete d.adm; delete d.jour; delete d.alertes; d.logq = []; } N.lock = ['NET1']; C.surveille(N);
  delete W.net(p.A).cli.dnsFixe; W.cli.auto(p.A); D.cale(p.A); return p;
}

/* ---------- Enregistrer, reprendre ---------- */
const sauve = p => ({ v: 1, N: C.pack(p.N), A: JSON.stringify({ A: p.A }), L: X.sauve(p.L) });
function ouvre(o) { const A = JSON.parse(o.A).A; D.cale(A); const p = { v: 1, N: C.unpack(o.N), A, L: X.charge(o.L) }; Pont.lie(p); return p; }

/* ---------- La documentation ---------- */
const DOC = {
  adr: [['Réseau', 'Adresses', 'Passerelle', 'Qui donne les adresses'], ['Siège, VLAN 10', S + '0/24', S + '254', `SRV-DC1, de ${S}100 à ${S}199`], ['Visiteurs, VLAN 66', V + '0/24', V + '254', `SRV-VISIT, de ${V}100 à ${V}199`], ['Agence', G + '0/24', G + '254', 'Adresses fixes'], ['Liaison siège-agence', '10.0.0.0/30', '', 'Adresses fixes'], ['Vers Internet', '203.0.113.0/30', '203.0.113.1', 'Fournisseur d\'accès']],
  mach: [['Machine', 'Adresse', 'Rôle', 'Branchée sur'], ['SRV-DC1', S + '10', 'Annuaire tssr.lan, DNS, DHCP du siège (Windows Server)', 'SW-SIEGE, Fa0/1'], ['SRV-WEB', S + '30', 'Intranet : nginx, site dans /var/www/intranet (Debian 12)', 'SW-SIEGE, Fa0/2'], ['CLI-W11', 'DHCP', 'Poste de Paul Girard', 'SW-SIEGE, Fa0/3'], ['PC-ADMIN', S + '20', 'Ton poste', 'SW-SIEGE, Fa0/4'], ['IMP1', S + '40', 'Imprimante du siège', 'SW-SIEGE, Fa0/5'], ['PC-RH', 'DHCP', 'Poste de Nadia Roux', 'SW-ETAGE, Fa0/1'], ['PC-COMPTA', 'DHCP', 'Poste de Sonia Petit', 'SW-ETAGE, Fa0/2'], ['AP1', '', 'Borne Wi-Fi des visiteurs', 'SW-ETAGE, Fa0/10'], ['SRV-VISIT', V + '10', 'DHCP des visiteurs', 'SW-ETAGE, Fa0/11'], ['PC-AG1', G + '21', 'Poste de Julie Bernard', 'SW-AGENCE, Fa0/1'], ['PC-AG2', G + '22', 'Poste de Thomas Leroy', 'SW-AGENCE, Fa0/2']],
  noms: [['Nom', 'Type', 'Mène à'], ['srv-web.tssr.lan', 'A', S + '30'], ['intranet.tssr.lan', 'CNAME (alias)', 'srv-web.tssr.lan'], ['imp1.tssr.lan', 'A', S + '40']],
  regles: ['Les visiteurs vont sur Internet, jamais sur le réseau du siège.', 'Les switchs du siège portent les VLAN 10 et 66 sur leurs liens entre eux et vers R-SIEGE.', 'Tout changement se note dans l\'historique : quoi, pourquoi, comment revenir en arrière.'],
  acces: ['SRV-DC1 : la session Administrateur est déjà ouverte.', 'CLI-W11 : compte pgirard, mot de passe Bienvenue2026! (tous les comptes ont le même dans cette simulation). PowerShell y est ouvert sans session.', 'SRV-WEB : compte dimitri, mot de passe tssr (sudo le demande).', 'Routeurs et switchs : console, sans mot de passe dans cette simulation.']
};
return { neuve, sauve, ouvre, DOC, GENS, HOTES, RESEAU, NOM: 'Menuiserie Lorvanel' };
})();
/* =====================================================================
   Les tickets de l'entreprise simulée. Aucun DOM ici : la page est dans 5-page.js, les tests dans outils/tests/test_entreprise.js.

   Un ticket : { id, t (ce que dit l'utilisateur), min, but, pre, ctx, notion, etapes: [4], questions, C: [les causes], bilan… }
   Une cause : { id, k (savoir-faire prouvés), pose(p) la panne, sol(p) la solution modèle, cause, repare(w) (textes), pts (points attendus) }
   Un ticket en cours : { id, c: cause, w: qui appelle, q: {n° de question: réponse reçue}, am: aide 0 à 2, seul: 1 sans aide,
     ess: [essais demandés à l'utilisateur], vu: 1 si le dernier a marché, rep: { u, c, a, v }, av: l'entreprise juste après la panne }
   Tout se vérifie par l'état de l'entreprise : une autre réparation correcte est acceptée. La cause n'est nommée qu'après la réparation.
   ===================================================================== */
const Tickets = (() => {
const C = CiscoSim, X = LinuxSim, W = WsNet, E = NetExos, G = PME.GENS, U = 'http://intranet.tssr.lan';
const posteDe = w => G[w].poste, prenom = w => G[w].n.split(' ')[0];
const POSTES = Object.keys(G).filter(w => G[w].poste);

/* ---------- Ce que voit un poste ---------- */
/* Le texte d'un navigateur quand la page ne s'ouvre pas. Le code entre parenthèses est celui des navigateurs courants. */
function vu(r) {
  const n = r.nom; return { nom: [`Adresse introuvable : ${n}`, 'ERR_NAME_NOT_RESOLVED'], dns: [`Adresse introuvable : ${n}`, 'ERR_NAME_NOT_RESOLVED'], delai: [`${n} a mis trop de temps à répondre`, 'ERR_CONNECTION_TIMED_OUT'], injoignable: [`${n} a mis trop de temps à répondre`, 'ERR_CONNECTION_TIMED_OUT'], refus: [`${n} n'autorise pas la connexion`, 'ERR_CONNECTION_REFUSED'],
    https: ['Le simulateur n\'ouvre pas les adresses en https', ''], adresse: ['Cette adresse n\'est pas valide', 'ERR_INVALID_URL'] }[r.k];
}
const bonne = r => r.k === 'page' && r.c === 200 && /Intranet Lorvanel/.test(r.b);
const ouvrePage = (p, w) => Pont.web(PME.HOTES[posteDe(w)] || posteDe(w), U);
const dit = r => r.k === 'page' ? r.c === 200 ? 'une autre page s\'affiche, ce n\'est pas l\'intranet' : `une page d'erreur s'affiche, avec le nombre ${r.c}` : `la page ne s'ouvre pas : « ${vu(r)[0]} (${vu(r)[1]}) »`;

/* ---------- L'entreprise va-t-elle bien ? ----------
   grave : quelqu'un ne peut pas travailler, ou une protection est tombée. reste : ça marche, mais ce n'est pas propre. */
function sante(p) {
  const N = p.N, grave = [], reste = [], S = '192.168.10.', va = (a, ip) => Pont.va(PME.HOTES[a] || a, ip).ok;
  const non = POSTES.filter(w => !bonne(ouvrePage(p, w))); if (non.length) grave.push(`L'intranet ne s'ouvre pas chez ${non.map(w => G[w].n).join(', ')}.`);
  const eteint = Object.values(N.devs).filter(d => d.off).map(d => d.id); if (eteint.length) grave.push(`Éteint : ${eteint.join(', ')}.`);
  const net = POSTES.filter(w => !va(posteDe(w), '8.8.8.8')); if (net.length) grave.push(`Plus d'Internet chez ${net.map(w => G[w].n).join(', ')}.`);
  if (!W.service(p.A, 'DNS') || !W.service(p.A, 'DHCPServer') || !va('PC-RH', S + '10')) grave.push('SRV-DC1 ne rend plus tous ses services aux postes : annuaire, DNS ou DHCP.');
  if (!va('PC-RH', S + '40')) grave.push('L\'imprimante du siège ne répond plus.'); if (!va('PC-ADMIN', S + '254')) grave.push('Ton poste, PC-ADMIN, n\'est plus sur le réseau du siège.');
  if (!va('LAP1', '8.8.8.8')) grave.push('Les visiteurs n\'ont plus Internet.'); if (['10', '30', '20'].some(h => va('LAP1', S + h))) grave.push('Un visiteur peut maintenant atteindre le réseau du siège : c\'est interdit par les règles de l\'entreprise.');
  if (X.auDemarrage(p.L, 'nginx.service') !== 'enabled') reste.push('nginx tourne, mais il ne repartira pas tout seul si SRV-WEB redémarre (systemctl enable nginx).');
  const L = W.zone(p.A, 'tssr.lan').r, a = L.filter(r => r.h.toLowerCase() === 'srv-web' && r.t === 'A').map(r => r.d); if (a.length !== 1 || a[0] !== S + '30') reste.push(`Dans le DNS, srv-web ${a.length ? 'mène à ' + a.join(' et ') : 'n\'a plus d\'adresse'}. La documentation dit ${S}30.`);
  if (W.net(p.A).cli.dnsFixe && W.net(p.A).cli.dnsFixe.length) reste.push('CLI-W11 a un DNS réglé à la main. Il devrait le recevoir du DHCP.');
  return { grave, reste };
}

/* ---------- Provoquer une panne ---------- */
const sw = (p, id, L) => { const e = E.apply(p.N, { cli: { [id]: L } }); if (e.length) throw new Error(e.join('\n')); const d = p.N.devs[id]; delete d.adm; d.mode = 'user'; };
/* En root, sans laisser de trace dans l'historique. nuit : les journaux sont datés de ce matin, 7 h 12 */
function root(p, L, nuit) {
  const st = p.L, g = { user: st.user, sh: st.sh, cwd: st.cwd, hist: st.hist.slice(), pend: st.pend }, n = st.jr.length, R = []; st.pend = null; st.user = 'root'; st.sh = X.shell(st, 'root'); for (const c of L) R.push(X.exec(st, c).out); Object.assign(st, g); if (!nuit) return R.join('');
  const now = Date.now(), m = new Date(now); m.setHours(7, 12, 0, 0); const t = Math.min(+m, now - 6e5); st.jr.slice(n).forEach((e, i) => { e.t = t + i * 40; }); for (const s of Object.values(st.svc)) if (s.t > t) s.t = t; for (const v of Object.values(st.vus || {})) if (v.t > t) v.t = t; return R.join('');
}
const zone = p => W.zone(p.A, 'tssr.lan'), rec = (p, h) => zone(p).r.find(r => r.h.toLowerCase() === h);
function dns(p, f) { W.net(p.A).cli.cache = []; f(); }
const SITE = '/etc/nginx/sites-available/intranet';

/* ---------- Ticket 1 : l'intranet ---------- */
const VERIF = ['Comment tu as vérifié', t => /intranet|page|site/.test(t) && /ouvr|affich|march|fonctionn|repond|charg|test|verifi/.test(t)];
const T = [{
  id: 'intranet', t: 'Ça ne marche plus depuis ce matin', min: 30, sav: 'diag',
  msg: w => `Bonjour,\nÇa ne marche plus depuis ce matin. Vous pouvez regarder ? J'en ai besoin pour travailler.\nMerci,\n${G[w].n}, ${G[w].r}`,
  but: 'Tu sauras partir d\'une plainte vague, trouver où ça casse entre un poste et un serveur, réparer, puis rendre compte.',
  pre: 'les commandes de base de Cisco, de Linux et de PowerShell. Rien n\'est à savoir par cœur : l\'aide donne les commandes.',
  notion: {
    p: ['Ouvrir une page web, c\'est trois étapes à la suite. Si l\'une casse, la page ne s\'ouvre pas, et l\'utilisateur dit toujours la même chose : « ça ne marche plus ».',
      'La méthode : tester les étapes dans l\'ordre et s\'arrêter à la première qui échoue. Tu ne changes rien tant que tu ne sais pas laquelle c\'est.'],
    schema: '1. LE NOM\n   intranet.tssr.lan\n   -> 192.168.10.30\n   (DNS de SRV-DC1)\n\n2. LE CHEMIN\n   poste -> switch\n   -> SRV-WEB\n   (câbles, VLAN)\n\n3. LE SERVICE\n   port 80 -> la page\n   (nginx sur SRV-WEB)',
    mots: [['Ticket', 'une demande d\'utilisateur, suivie du premier message jusqu\'à sa fermeture.'], ['DNS', 'le service qui donne l\'adresse IP d\'un nom.'], ['Alias (CNAME)', 'un nom qui renvoie vers un autre nom.'], ['Port 80', 'la porte où un serveur web attend les demandes.'], ['nginx', 'un logiciel serveur web. Il se prononce « engine x ».'], ['Cache DNS', 'les réponses que le poste garde en mémoire. Une ancienne réponse peut y rester après ta réparation.']]
  },
  sources: [['Dépanner un client DNS (Microsoft)', 'https://learn.microsoft.com/windows-server/networking/dns/troubleshoot/troubleshoot-dns-client'], ['Test-NetConnection (Microsoft)', 'https://learn.microsoft.com/powershell/module/nettcpip/test-netconnection'], ['Guide du débutant nginx', 'https://nginx.org/en/docs/beginners_guide.html'], ['systemctl', 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html']], lu: '28/12/2026',

  /* f(p, w) : la réponse, tirée de l'état de l'entreprise au moment où tu poses la question */
  questions: [
    ['Que faites-vous, et quel message voyez-vous ?', (p, w) => { const r = ouvrePage(p, w); return bonne(r) ? 'J\'ouvre l\'intranet, http://intranet.tssr.lan. Ah, là, il s\'ouvre !' : `J'ouvre l'intranet, http://intranet.tssr.lan, et ${dit(r)}.`; }],
    ['Depuis quand exactement ?', () => 'Hier soir vers 17 h, l\'intranet s\'ouvrait. Ce matin en arrivant, à 8 h, plus rien.'],
    ['Vos collègues ont-ils le même problème ?', (p, w) => { const L = POSTES.filter(x => x !== w), k = L.filter(x => !bonne(ouvrePage(p, x))); return !k.length ? 'J\'ai demandé : chez les autres, l\'intranet s\'ouvre.' : k.length === L.length ? 'Oui, tout le monde. Au siège comme à l\'agence, personne n\'ouvre l\'intranet.' : `Seulement ${k.map(prenom).join(' et ')}. Pour les autres, ça marche.`; }],
    ['Et le reste, Internet par exemple ?', (p, w) => Pont.va(PME.HOTES[posteDe(w)] || posteDe(w), '8.8.8.8').ok && ['page', 'delai'].includes(Pont.web(PME.HOTES[posteDe(w)] || posteDe(w), 'http://www.exemple.fr').k) ? 'Internet marche, mes fichiers aussi. C\'est seulement l\'intranet.' : 'Non, Internet ne marche pas non plus.'],
    ['Avez-vous changé quelque chose sur votre poste ?', () => 'Non, rien. Je l\'ai allumé comme tous les matins.'],
    ['Pouvez-vous redémarrer votre poste ?', (p, w) => `Je l'ai déjà fait deux fois. ${bonne(ouvrePage(p, w)) ? 'Mais là, ça remarche.' : 'C\'est pareil.'}`]
  ],
  /* Ce qu'Alice Morel a noté la veille : trois pistes, toujours les mêmes, quelle que soit la panne */
  veille: [['17 h 40', 'Baie du siège : câbles rangés et étiquetés, ports inutiles du switch vérifiés.'], ['18 h 05', 'SRV-WEB : site de l\'intranet retouché, mises à jour de sécurité passées, redémarrage prévu dans la nuit.'], ['18 h 20', 'SRV-DC1 : ménage dans les vieux enregistrements DNS.']],

  etapes: [
    { t: 'Cerne le problème : pose des questions', ok: 'Tu sais ce qui ne marche pas, et pour qui.',
      a: w => [`Avant de toucher à quoi que ce soit, que dois-tu savoir ?`, 'Quatre choses : ce que la personne essaie de faire et le message exact, depuis quand, qui d\'autre est touché, ce qui marche encore.', 'Pose les quatre premières questions. Si tout le monde est touché, la panne n\'est pas sur un poste : cherche du côté du serveur ou du réseau.'] },
    { t: 'Trouve où ça casse, répare, puis fais réessayer', ok: 'L\'intranet s\'ouvre de nouveau.',
      a: (w, c) => ['Entre le navigateur et la page, il y a trois étapes : le nom, le chemin, le service. Laquelle échoue en premier ?', 'Teste dans l\'ordre, depuis un poste du siège. 1 : le nom donne-t-il l\'adresse écrite dans la documentation ? 2 : la machine répond-elle à cette adresse ? 3 : son port 80 répond-il ? Arrête-toi au premier échec.',
        `Depuis CLI-W11, en PowerShell :\nnslookup intranet.tssr.lan : demande l'adresse au DNS.\nping 192.168.10.30 : la machine répond-elle ?\nTest-NetConnection 192.168.10.30 -Port 80 : le service répond-il ?\n\nIci, ${c.aide}`] },
    { t: w => `Réponds à ${prenom(w)}`, ok: 'Réponse envoyée.',
      a: w => [`${prenom(w)} n'est pas du métier. Que faut-il lui dire ?`, 'Trois choses : c\'est réparé, ce qui s\'est passé en une phrase sans mot technique, quoi faire si ça recommence.', (x => `Exemple : ${x}`)(`Bonjour, l'intranet fonctionne de nouveau. Un réglage de notre côté l'empêchait de s'ouvrir, votre poste n'y est pour rien. Si cela recommence, prévenez-moi tout de suite. Bonne journée.`)] },
    { t: 'Écris le compte rendu', ok: 'Compte rendu rangé dans l\'historique.',
      a: (w, c) => ['Un collègue lira ces lignes dans six mois, devant la même panne. Que doit-il y trouver ?', 'La cause exacte (quelle machine, quel réglage), ce que tu as changé, comment tu as vérifié.', `Exemple : ${c.cause} ${c.fait} Vérifié : la page s'ouvre au siège et à l'agence.`] }
  ],
  reponse: [['Tu dis que c\'est réparé', t => /march|fonctionn|repar|retabli|resolu|de nouveau|s'ouvre|accessible/.test(t)], ['Sans mot technique', t => !/\b(vlan|nginx|cname|dns|interface|shutdown|switch|ssh|systemctl|port|enregistrement|serveur web)\b/.test(t)], ['Tu dis quoi faire si ça recommence', t => /\bsi (ca|cela|le|la|l'|vous|tu|jamais|un)\b|recommenc|revien|reprodui|rappel|contact|preven|previen|hesite|signal/.test(t)]],

  C: [
    { id: 'port', k: ['diag', 'ios'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'shutdown']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'no shutdown']),
      aide: 'le nom est bon mais la machine ne répond pas : la panne est sur le chemin. Sur SW-SIEGE, « show interfaces status » montre le port de SRV-WEB éteint à la main (disabled). Pour le rallumer : enable, configure terminal, interface f0/2, no shutdown.',
      cause: 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, avait été éteint (shutdown).', fait: 'Port rallumé avec « no shutdown ».',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|srv-?web|f(a|astethernet)? ?0\/2/.test(t)], ['Ce qui n\'allait pas', t => /shut|eteint|ferm|desactiv|coup|disable|inactif/.test(t)]], act: t => /no shut|rallum|activ|remis|rouvert|ouvert|allum|rebranch|autre port|chang/.test(t) },
    { id: 'vlan', k: ['diag', 'vlan'], pose: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'switchport access vlan 66']), sol: p => sw(p, 'SW-SIEGE', ['interface f0/2', 'switchport access vlan 10']),
      aide: 'le nom est bon mais la machine ne répond pas : la panne est sur le chemin. Le câble est bien branché et le port est allumé. Sur SW-SIEGE, « show vlan brief » montre le port de SRV-WEB dans le VLAN des visiteurs. Pour le remettre : enable, configure terminal, interface f0/2, switchport access vlan 10.',
      cause: 'Le port Fa0/2 de SW-SIEGE, celui de SRV-WEB, était dans le VLAN 66 (visiteurs) au lieu du VLAN 10.', fait: 'Port remis dans le VLAN 10.',
      pts: [['L\'appareil en cause', t => /sw-?siege|switch|commutateur|srv-?web|f(a|astethernet)? ?0\/2/.test(t)], ['Ce qui n\'allait pas', t => /vlan/.test(t)]], act: t => /vlan|remis|chang|corrig|autre port|deplac/.test(t) },
    { id: 'conf', k: ['diag', 'lxweb'], pose: p => root(p, [`sed -i 's/index index.html;/index index.html/' ${SITE}`, 'systemctl restart nginx'], 1), sol: p => root(p, [`sed -i 's/index index.html$/index index.html;/' ${SITE}`, 'systemctl restart nginx']),
      aide: 'le nom est bon, la machine répond au ping, mais son port 80 refuse : la panne est dans le service. Sur SRV-WEB, « systemctl status nginx » montre qu\'il n\'a pas démarré, et « sudo nginx -t » donne le fichier et la ligne en faute. Il manque un point-virgule à la fin de la ligne « index » : sudo nano /etc/nginx/sites-available/intranet, puis sudo nginx -t, puis sudo systemctl restart nginx.',
      cause: 'Sur SRV-WEB, nginx ne démarrait plus : un point-virgule manquait dans /etc/nginx/sites-available/intranet.', fait: 'Point-virgule remis, configuration testée avec « nginx -t », nginx redémarré.',
      pts: [['La machine et le service en cause', t => /nginx|srv-?web|serveur web/.test(t)], ['Ce qui n\'allait pas', t => /point|virgule|;|syntaxe|configuration|\bconf\b|fichier/.test(t)]], act: t => /corrig|ajout|remis|repar|redemarr|relanc|restart|start|demarr/.test(t) },
    { id: 'stop', k: ['diag', 'lxservices'], pose: p => root(p, ['systemctl disable nginx', 'systemctl stop nginx'], 1), sol: p => root(p, ['systemctl enable --now nginx']),
      aide: 'le nom est bon, la machine répond au ping, mais son port 80 refuse : la panne est dans le service. Sur SRV-WEB, « systemctl status nginx » le montre arrêté (inactive) et non prévu au démarrage (disabled). Pour le lancer et le garder après un redémarrage : sudo systemctl enable --now nginx.',
      cause: 'Sur SRV-WEB, nginx était arrêté et n\'était plus prévu au démarrage : il n\'est pas reparti après le redémarrage de la nuit.', fait: 'nginx lancé et remis au démarrage (systemctl enable --now nginx).',
      pts: [['La machine et le service en cause', t => /nginx|srv-?web|serveur web/.test(t)], ['Ce qui n\'allait pas', t => /arret|stop|eteint|inacti|demarr|desactiv|disable/.test(t)]], act: t => /start|demarr|lanc|enable|activ|allum/.test(t) },
    { id: 'adresse', k: ['diag', 'dns'], pose: p => dns(p, () => { rec(p, 'srv-web').d = '192.168.10.31'; Pont.web('cli', U); }), sol: p => dns(p, () => { rec(p, 'srv-web').d = '192.168.10.30'; }),
      aide: 'la première étape échoue déjà : le nom mène à 192.168.10.31, alors que la documentation dit .30. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : corrige l\'adresse de srv-web. Puis, sur CLI-W11, vide les anciennes réponses gardées en mémoire : ipconfig /flushdns.',
      cause: 'Dans le DNS de SRV-DC1, srv-web menait à 192.168.10.31 au lieu de 192.168.10.30.', fait: 'Enregistrement A corrigé, cache DNS du poste vidé.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement/.test(t)], ['Ce qui n\'allait pas', t => /\.31|mauvais|fauss|ancien|incorrect|erron|pas la bonne|adresse/.test(t)]], act: t => /corrig|modif|remis|chang|\.30|supprim|recre|cree/.test(t) },
    { id: 'alias', k: ['diag', 'dns'], pose: p => dns(p, () => { zone(p).r = zone(p).r.filter(r => r.h.toLowerCase() !== 'intranet'); }), sol: p => dns(p, () => { W.dns.ajoute(p.A, zone(p), { h: 'intranet', t: 'CNAME', d: 'srv-web.tssr.lan' }); }),
      aide: 'la première étape échoue déjà : le DNS ne connaît pas le nom intranet. Sur SRV-DC1, fenêtre DNS, zone tssr.lan : l\'alias a disparu. Recrée-le : alias (CNAME) « intranet », cible srv-web.tssr.lan. Si un poste dit encore « introuvable », ipconfig /flushdns.',
      cause: 'Dans le DNS de SRV-DC1, l\'alias intranet avait été supprimé : le nom ne menait plus nulle part.', fait: 'Alias (CNAME) intranet recréé vers srv-web.tssr.lan.',
      pts: [['Le service en cause', t => /dns|srv-?dc1|enregistrement|alias|cname/.test(t)], ['Ce qui n\'allait pas', t => /supprim|manqu|absent|efface|disparu|plus|introuvable|inconnu/.test(t)]], act: t => /cree|ajout|remis|recre|refait|retabli/.test(t) }
  ],
  bilan: {
    retenir: ['Le même message d\'utilisateur peut cacher trois pannes très différentes. Les tests dans l\'ordre les séparent en deux minutes.', '« Trop de temps à répondre » : la machine est injoignable. « N\'autorise pas la connexion » : elle est là, mais le service non. « Adresse introuvable » : c\'est le nom.', 'Réparé ne veut pas dire fini : l\'utilisateur vérifie, tu réponds, tu écris.'],
    piege: 'Commencer par le poste de la personne qui appelle. Si toute l\'entreprise est touchée, le redémarrer fait perdre du temps.',
    vrai: 'Tu ne serais pas seul : tu regarderais l\'outil de supervision et tu demanderais à la personne qui est intervenue la veille. Un navigateur qui passe par un serveur mandataire (proxy) afficherait un autre message.'
  }
}];
const get = id => T.find(x => x.id === id), cause = t => get(t.id).C[t.c];

/* ---------- Le déroulement ---------- */
/* hasard : entre 0 et 1, donné par la page (les tests choisissent). fait : les causes déjà réussies. Une cause d'une autre famille d'abord. */
function tire(id, fait, r1, r2) {
  const L = get(id).C, fam = c => c.k[1] === 'dns' ? 2 : c.k[1].startsWith('lx') ? 1 : 0, nb = c => fait.filter(i => i === L.indexOf(c)).length, nf = c => fait.filter(i => fam(L[i]) === fam(c)).length;
  const m = Math.min(...L.map(c => nf(c) * 10 + nb(c))), P = L.filter(c => nf(c) * 10 + nb(c) === m); return { c: L.indexOf(P[Math.floor(r1 * P.length)]), w: POSTES[Math.floor(r2 * POSTES.length)] };
}
/* Provoque la panne et ouvre le ticket. L'entreprise doit aller bien. */
function commence(p, id, c, w, seul) {
  get(id).C[c].pose(p); C.surveille(p.N); for (const d of Object.values(p.N.devs)) d.logq = []; return Object.assign({ id, c, w, q: {}, am: 0, ess: [], rep: { u: '', c: '', a: '', v: '' }, deb: Date.now(), av: PME.sauve(p) }, seul ? { seul: 1 } : {});
}
function demande(p, t, i) { return t.q[i] = get(t.id).questions[i][1](p, t.w); }
/* La personne réessaie. Son poste garde sa mémoire DNS, comme un vrai. */
function reessaie(p, t) {
  const r = ouvrePage(p, t.w), ok = bonne(r), der = t.ess[t.ess.length - 1], x = ok ? 'Ça y est, l\'intranet s\'ouvre. Merci !' : `J'ai réessayé, et ${dit(r)}.${der && der.x.includes(dit(r)) ? ' C\'est exactement comme tout à l\'heure.' : der ? ' Ce n\'est plus la même chose que tout à l\'heure.' : ''}`; t.ess.push({ ok: ok ? 1 : 0, x }); t.vu = ok ? 1 : 0; return { ok, x };
}
const nu = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
const assez = s => nu(s).replace(/[^a-z0-9]/g, '').length >= 12;
/* Les points attendus, trouvés ou non, dans la réponse et dans le compte rendu. Une aide pour se relire, pas une note. */
function points(t) {
  const K = get(t.id), c = cause(t), tout = nu([t.rep.c, t.rep.a, t.rep.v].join(' \n ')), L = (P, x) => P.map(([n, f]) => ({ n, ok: !!f(x) }));
  return { rep: L(K.reponse, nu(t.rep.u)), cr: [...L(c.pts, tout), { n: 'Ce que tu as changé', ok: !!c.act(nu(t.rep.a)) }, { n: VERIF[0], ok: !!VERIF[1](nu(t.rep.v)) }] };
}
/* Où en est le ticket : quatre étapes, vraies ou non. La troisième et la quatrième attendent la réparation. */
const etapes = t => [Object.keys(t.q).length >= 2, !!t.vu, !!t.rep.fu, !!t.rep.fc];
/* Peut-on fermer ? Rend { ok, grave, reste } */
function ferme(p, t) { const s = sante(p), e = etapes(t); return { ok: e.every(Boolean) && !s.grave.length, etapes: e, grave: s.grave, reste: s.reste }; }
/* Ce que la fermeture ajoute à l'historique */
const trace = t => `Ticket de ${G[t.w].n}, « ${get(t.id).t} ». Cause : ${t.rep.c.trim()} Fait : ${t.rep.a.trim()} Vérifié : ${t.rep.v.trim()}`;
return { T, get, cause, tire, commence, demande, reessaie, points, etapes, ferme, trace, sante, assez, vu, bonne, posteDe, prenom, POSTES, URL: U };
})();
/* =====================================================================
   La page « L'entreprise » : accueil, ticket en cours, documentation, historique.

   Les machines s'ouvrent dans les écrans des labs, prêtés le temps de la visite : va() déplace la vue du simulateur dans cette page et lui
   donne l'entreprise (openPme), retour() la rend. Un simulateur ne reçoit que H : { P, note, brief, machine, navigateur, retour }.
   Tout est enregistré dans tssr2-pme : { v, p: l'entreprise, t: ticket en cours, fin: dernier ticket fermé, h: historique, f: réussites }.
   ===================================================================== */
const PmeUI = (() => {
const KEY = PROG.nom('pme'), sec = document.getElementById('pme'), pick = document.getElementById('pmPick'); if (!sec) return {};
const esc = LabUI.esc, tx = s => typo(esc(s)), par = s => String(s).split('\n').map(tx).join('<br>'), K = Tickets, G = PME.GENS;
let S = null, P = null, vue = null, muet = false, page = 'jour', att = 0, arme = '';
const VUES = {
  net: { v: 'nlView', p: 'nlPick', b: '#nlBack', ic: 'net', n: 'Plan du réseau', s: 'Routeurs, switchs, câbles et les autres postes', ouvre: x => NetLab.openPme(H, x) },
  srv: { v: 'wsView', p: 'wsPick', b: '#wsBack', ic: 'server', n: 'SRV-DC1', s: 'Annuaire, DNS, DHCP · Windows Server', ouvre: x => WinSrv.openPme(H, x || 'gui') },
  cli: { v: 'wsView', p: 'wsPick', b: '#wsBack', ic: 'pc', n: 'CLI-W11', s: 'Poste de Paul Girard · Windows 11', ouvre: () => WinSrv.openPme(H, 'cli') },
  lin: { v: 'lxView', p: 'lxPick', b: '#lxBack', ic: 'linux', n: 'SRV-WEB', s: 'Intranet · Debian 12', ouvre: () => LinuxUI.openPme(H) }
};
const el = id => document.getElementById(id);

/* ---------- Enregistrer, reprendre ---------- */
const lit = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
function charge() {
  if (S) return; S = lit(); if (!S.h) S = { v: 1, p: null, t: null, fin: null, h: [], f: {} };
  try { P = S.p ? PME.ouvre(S.p) : PME.neuve(); } catch (e) { console.error(e); P = PME.neuve(); S.t = null; }
}
const ecrit = () => { clearTimeout(att); att = 0; if (!S || !P) return; S.p = PME.sauve(P); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
/* Une commande change l'état : on écrit au plus tard 0,4 s après, et toujours avant de quitter la page */
const note = () => { if (!att) att = setTimeout(ecrit, 400); };
addEventListener('pagehide', () => { if (att) ecrit(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && att) ecrit(); });
/* Une autre fenêtre a travaillé dans l'entreprise : elle a raison, on repart de son état */
PROG.partage(KEY, {}, [], n => { clearTimeout(att); att = 0; const v = vue; quitte(); S = null; charge(); if (v) toast('L\'entreprise a changé dans l\'autre fenêtre : la voici à jour.'); if (!sec.hidden) accueil(); return false; });
const quand = () => new Date().toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const inscrit = (q, x, d) => { S.h.unshift({ d: d || quand(), q, x }); S.h.length = Math.min(S.h.length, 80); };

/* ---------- Prêter un écran ---------- */
function porte(n, w) { if (w.moveBefore && n.isConnected) try { w.moveBefore(n, null); return; } catch (e) {} w.appendChild(n); }
const etiq = (V, t) => { const b = V.querySelector('.labnav .btn'); if (t) { b.dataset.t = b.innerHTML; b.innerHTML = svgI('left') + t; } else if (b.dataset.t) { b.innerHTML = b.dataset.t; delete b.dataset.t; } };
function rends() { if (!vue) return; const x = VUES[vue], V = el(x.v), L = el(x.p); vue = null; V.hidden = true; etiq(V); porte(V, L.parentNode); L.hidden = false; Volet.labo(); }
const H = { get P() { return P; }, note, brief: B => fiche(B), navigateur, machine, retour() { rends(); if (!muet) accueil(); } };
function quitte() { if (!vue) return; muet = true; try { document.querySelector(VUES[vue].b).click(); } finally { muet = false; } if (vue) rends(); }
function va(k, x) {
  const y = VUES[k], id = { srv: 'SRV-DC1', cli: 'CLI-W11', lin: 'SRV-WEB' }[k];
  if (id && P.N.devs[id].off) { toast(`${id} est éteint. Ouvre le plan du réseau pour le rallumer.`); return; }
  /* SRV-DC1 et CLI-W11 partagent le même écran : seul l'onglet change */
  if (vue && el(VUES[vue].v) === el(y.v) && k !== 'net') { vue = k; y.ouvre(x); vise(); return; } if (vue === 'net' && k === 'net') { if (x) NetLab.act(x); return; }
  quitte(); const V = el(y.v); if (!V.hidden) document.querySelector(y.b).click();
  porte(V, sec); etiq(V, 'L\'entreprise'); vue = k; pick.hidden = true; y.ouvre(x); el(y.p).hidden = false; Volet.labo(); vise();
}
/* Au clavier, on reste où on était : le bouton de la machine ouverte, si rien d'autre n'a pris la main */
function vise() { const f = document.activeElement; if (f && f !== document.body && f.getClientRects().length) return; const b = [...sec.querySelectorAll(`.labview [data-va="${vue}"]`)].find(x => x.getClientRects().length); if (b) b.focus({ preventScroll: true }); }

/* ---------- Un appareil du plan qui est une vraie machine ---------- */
function machine(Z, d, courant) {
  const k = { srv: 'srv', cli: 'cli', lin: 'lin' }[d.hote], y = VUES[k], a = CiscoSim.n2ip;
  Z.innerHTML = `<div class="pm-mac"><h3>${svgI(y.ic)}${esc(d.id)}</h3><p>${tx(y.s)}</p><dl><dt>Adresse</dt><dd>${d.ip == null ? 'aucune' : esc(a(d.ip))}</dd><dt>Câble</dt><dd>${d.off ? 'machine éteinte' : Pont.lien(d.hote) ? 'branché, voyant allumé' : 'pas de liaison, voyant éteint'}</dd></dl><div class="actions"><button class="btn primary" data-o${d.off ? ' disabled' : ''}>Ouvrir la machine</button><button class="btn" data-c>${d.off ? 'Allumer' : 'Éteindre'}</button></div><p class="empty">Ses réglages se font chez elle, pas sur le plan.</p></div>`;
  Z.querySelector('[data-o]').onclick = () => va(k); Z.querySelector('[data-c]').onclick = courant;
}

/* ---------- Un navigateur, sur un poste ---------- */
const adr = {}, PERMIS = /^(H[1-6]|P|UL|OL|LI|B|I|EM|STRONG|BR|HR|PRE|CODE|DIV|SPAN|CENTER|TABLE|TR|TD|TH|TBODY|THEAD)$/;
/* La page vient de fichiers que l'élève peut modifier : on ne garde que du texte et des balises simples, sans attribut */
function sain(h) { const f = n => n.nodeType === 3 ? esc(n.data) : n.nodeType !== 1 || /^(SCRIPT|STYLE|TITLE|HEAD)$/.test(n.tagName) ? '' : (x => PERMIS.test(n.tagName) ? `<${n.tagName}>${x}${/^(BR|HR)$/.test(n.tagName) ? '' : `</${n.tagName}>`}` : x)([...n.childNodes].map(f).join('')); return f(new DOMParser().parseFromString(h, 'text/html').body); }
function navigateur(B, h) {
  const u = adr[h] || 'http://intranet.tssr.lan'; B.innerHTML = `<form class="pm-nav"><input type="text" value="${esc(u)}" aria-label="Adresse de la page" spellcheck="false" autocomplete="off"><button class="btn mini">Ouvrir</button></form><div class="pm-web" role="status"><p class="empty">Ouvre une page pour voir ce que voit l'utilisateur.</p></div>`;
  B.querySelector('form').onsubmit = e => { e.preventDefault(); const v = B.querySelector('input').value.trim(); adr[h] = v; const r = Pont.web(h, v), Z = B.querySelector('.pm-web'); note();
    if (r.k === 'page') Z.innerHTML = `<div class="pm-page">${sain(r.b)}</div>`; else { const [a, c] = K.vu(r); Z.innerHTML = `<div class="pm-ko">${svgI('alert')}<b>Cette page ne s'ouvre pas</b><p>${tx(a)}</p>${c ? `<code>${c}</code>` : ''}</div>`; } };
}

/* ---------- La fiche du ticket : à l'accueil et dans la colonne de chaque machine ---------- */
const tab = T => `<div class="nl-tw"><table class="pm-t"><tr>${T[0].map(x => `<th>${esc(x)}</th>`).join('')}</tr>${T.slice(1).map(l => `<tr>${l.map((x, i) => `<td data-l="${esc(T[0][i])}"${x ? '' : ' class="vide"'}>${tx(x)}</td>`).join('')}</tr>`).join('')}</table></div>`;
const doc = () => { const D = PME.DOC; return `<h3 class="pm-h4">Machines</h3>${tab(D.mach)}<h3 class="pm-h4">Réseaux</h3>${tab(D.adr)}<h3 class="pm-h4">Noms du DNS</h3>${tab(D.noms)}<h3 class="pm-h4">Accès</h3><ul>${D.acces.map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3 class="pm-h4">Règles de l'entreprise</h3><ul>${D.regles.map(x => `<li>${tx(x)}</li>`).join('')}</ul>`; };
const allers = () => `<nav class="pm-va" aria-label="Machines">${Object.entries(VUES).map(([k, y]) => `<button class="chip" data-va="${k}" aria-pressed="${k === vue}">${svgI(y.ic)}${k === 'net' ? 'Plan' : y.n}</button>`).join('')}</nav>`;
const NOMA = ['Question pour t\'orienter', 'Méthode', 'Commande expliquée'], BA = ['Indice', 'Voir la méthode', 'Voir la commande', 'Cacher'], ouvA = {};
const pts = L => `<ul class="pm-pts">${L.map(x => `<li class="${x.ok ? 'ok' : ''}">${svgI(x.ok ? 'check' : 'info')}<span>${tx(x.n)}${x.ok ? '' : '<em> : pas trouvé dans ton texte</em>'}</span></li>`).join('')}</ul>`;
const titre = (x, w) => typeof x === 'function' ? x(w) : x;
function etape(t, T, i, e, on) {
  const x = T.etapes[i], w = t.w, k = ouvA[i] || 0; let h = '';
  if (i === 0) h = `<div class="pm-qs">${T.questions.map(([q], n) => t.q[n] ? `<div class="pm-qr"><b>${tx(q)}</b><p>${tx(t.q[n])}</p></div>` : `<button class="chip" data-q="${n}">${tx(q)}</button>`).join('')}</div>`;
  if (i === 1) h = `${t.ess.length ? `<div class="pm-qr"><b>${esc(G[w].n)}</b><p>${tx(t.ess[t.ess.length - 1].x)}</p></div>` : ''}<button class="btn mini" data-ess>${svgI('redo')}Demander à ${esc(K.prenom(w))} de réessayer</button>`;
  if (i === 2 && on) h = t.rep.fu ? `<p class="pm-cite">${par(t.rep.u)}</p>${pts(K.points(t).rep)}<button class="link" data-re="fu">Modifier</button>` : `<textarea class="castx" rows="4" data-r="u" aria-label="Ta réponse à ${esc(K.prenom(w))}" placeholder="Bonjour, …">${esc(t.rep.u)}</textarea><button class="btn mini" data-env="fu">Envoyer la réponse</button>`;
  if (i === 3 && on) h = t.rep.fc ? `<dl class="pm-cr"><dt>Cause</dt><dd>${par(t.rep.c)}</dd><dt>Ce que tu as fait</dt><dd>${par(t.rep.a)}</dd><dt>Vérification</dt><dd>${par(t.rep.v)}</dd></dl>${pts(K.points(t).cr)}<button class="link" data-re="fc">Modifier</button>` : [['c', 'La cause : quelle machine, quel réglage ?'], ['a', 'Ce que tu as changé'], ['v', 'Comment tu as vérifié']].map(([c, l]) => `<label class="pm-l">${l}<textarea class="castx" rows="2" data-r="${c}">${esc(t.rep[c])}</textarea></label>`).join('') + '<button class="btn mini" data-env="fc">Enregistrer le compte rendu</button>';
  if (i > 1 && !on) h = '<p class="empty">Après la réparation.</p>';
  return `<li class="${e ? 'ok' : ''}" data-i="${i}"><span class="mk" aria-hidden="true">${e ? '✓' : '○'}</span><div class="tx">${tx(titre(x.t, w))}</div>${t.seul || !on || e ? '' : `<button class="link hb" data-a="${i}">${BA[k]}</button>`}<div class="pm-c">${h}</div>${k ? `<div class="hint texte"><b>${NOMA[k - 1]}</b><br>${par(x.a(w, K.cause(t))[k - 1])}</div>` : ''}</li>`;
}
/* Ce qui manque encore, ou ce que la réparation a cassé ailleurs */
let alerte = null;
function fiche(B) {
  const t = S.t; B.dataset.pm = 1;
  if (!t) { B.innerHTML = `<header class="lb-h"><h2 class="q">${tx(PME.NOM)}</h2><p class="lb-m"><span>Visite libre, aucun ticket en cours</span></p></header>${vue ? allers() : ''}<p>Tu peux tout ouvrir et tout essayer. Débranche un câble sur le plan, puis regarde ce qui se passe sur les machines.</p><p class="empty">Ce que tu changes reste. Pour prendre un ticket, l'entreprise doit marcher : l'accueil peut la remettre en état.</p><details class="ci-notion"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>`; return cable(B); }
  const T = K.get(t.id), e = K.etapes(t), n = T.notion, y = B.scrollTop, D = [...B.querySelectorAll('details[open]')].map(d => d.dataset.d), neuf = B.dataset.t !== String(t.deb); B.dataset.t = t.deb;
  B.innerHTML = `<header class="lb-h"><h2 class="q">« ${tx(T.t)} »</h2><p class="lb-m"><span>Ticket simulé, environ ${T.min} min</span><span>${(k => `${k} étape${k > 1 ? 's' : ''} sur 4`)(e.filter(Boolean).length)}</span></p></header>${vue ? allers() : ''}${t.seul ? `<p class="lx-var">${svgI('timer')}Sans aide : même plainte, une autre panne.</p>` : ''}
   <blockquote class="pm-msg">${par(T.msg(t.w))}<footer>Poste ${esc(G[t.w].poste)}, ${tx(G[t.w].lieu)}</footer></blockquote>
   <details class="ci-notion" data-d="n"><summary>${svgI('book')}<span>${t.seul ? 'La notion de ce ticket' : 'À lire d\'abord : la notion'}</span></summary>${n.p.map(x => `<p>${tx(x)}</p>`).join('')}<pre class="topo">${esc(n.schema)}</pre><h3 class="pm-h4">Les mots à connaître</h3><dl>${n.mots.map(([a, b]) => `<dt>${tx(a)}</dt><dd>${tx(b)}</dd>`).join('')}</dl><p class="empty">${tx(T.but)} À savoir avant : ${tx(T.pre)}</p><p class="empty">${tx(window.SAVOIRS_TXT('pme', T.id))} Hors cours. Sources lues le ${T.lu} : ${T.sources.map(([a, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${tx(a)}</a>`).join(', ')}.</p></details>
   <ol class="ci-tasks">${T.etapes.map((x, i) => etape(t, T, i, e[i], i < 2 || e[1] || e[i])).join('')}</ol>
   ${alerte ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${alerte.map(x => `<p>${tx(x)}</p>`).join('')}</div></div>` : ''}
   <div class="actions"><button class="btn${e.every(Boolean) ? ' primary' : ''}" data-fin${e.every(Boolean) ? '' : ' disabled'}>Fermer le ticket</button><button class="btn" data-deb>${arme === 'deb' ? 'Confirmer : tout remettre comme au début' : 'Revenir au début du ticket'}</button></div>
   <details class="ci-notion" data-d="d"><summary>${svgI('doc')}<span>Documentation de l'entreprise</span></summary>${doc()}</details>
   <details class="ci-notion" data-d="h"><summary>${svgI('clock')}<span>Derniers changements notés</span></summary><ul class="pm-h">${S.h.slice(0, 5).map(hist).join('')}</ul></details>`;
  if (!neuf) { B.querySelectorAll('details').forEach(d => { d.open = D.includes(d.dataset.d); }); B.scrollTop = y; } cable(B);
}
const hist = x => `<li><small>${esc(x.d)} · ${esc(x.q)}</small>${tx(x.x)}</li>`;
/* Redessine toutes les fiches visibles : à l'accueil, dans une colonne, ou dans la fenêtre du second écran */
const redis = B => { fiche(B); const h = el('pmFiche'); if (h && h !== B && h.isConnected) fiche(h); };
function cable(B) {
  const t = S.t, un = (s, f) => { const b = B.querySelector(s); if (b) b.onclick = () => f(b); }, tous = (s, f) => B.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); }), refait = foc => { redis(B); if (foc) { const x = B.querySelector(foc); if (x) x.focus({ preventScroll: true }); } };
  tous('[data-va]', b => va(b.dataset.va)); if (!t) return;
  tous('[data-q]', b => { K.demande(P, t, +b.dataset.q); note(); refait('[data-q]'); });
  tous('[data-a]', b => { const i = +b.dataset.a, k = ouvA[i] = ((ouvA[i] || 0) + 1) % 4; if (k) { t.am = Math.max(t.am, k >= 3 ? 2 : 1); AIDE('pme', t.id, t.c); if (k === 3) BLOQUE.note('pme', t.id, 'diag'); note(); } refait(`[data-a="${i}"]`); });
  un('[data-ess]', () => { K.reessaie(P, t); alerte = null; note(); refait('[data-ess]'); });
  B.querySelectorAll('[data-r]').forEach(b => { b.oninput = () => { t.rep[b.dataset.r] = b.value; note(); }; });
  un('[data-re="fu"]', () => { t.rep.fu = 0; note(); refait('[data-r="u"]'); }); un('[data-re="fc"]', () => { t.rep.fc = 0; note(); refait('[data-r="c"]'); });
  tous('[data-env]', b => { const f = b.dataset.env, m = (f === 'fu' ? ['u'] : ['c', 'a', 'v']).find(c => !K.assez(t.rep[c])); if (m) { toast(f === 'fu' ? 'Ta réponse est trop courte : écris au moins une phrase.' : 'Remplis les trois parties, avec une phrase chacune.'); B.querySelector(`[data-r="${m}"]`).focus(); return; } t.rep[f] = 1; note(); refait(`[data-re="${f}"]`); });
  un('[data-deb]', b => { if (arme !== 'deb') { arme = 'deb'; b.textContent = 'Confirmer : tout remettre comme au début'; setTimeout(() => { arme = ''; if (b.isConnected) b.textContent = 'Revenir au début du ticket'; }, 5000); return; } arme = ''; const v = vue; quitte(); P = PME.ouvre(t.av); t.ess = []; t.vu = 0; alerte = null; ecrit(); v ? va(v) : accueil(); toast('L\'entreprise est revenue au début du ticket. Tes textes et tes questions sont gardés.'); });
  un('[data-fin]', () => { const r = K.ferme(P, t); if (r.grave.length) { alerte = ['Le ticket ne peut pas être fermé : quelque chose ne va pas dans l\'entreprise.', ...r.grave]; t.vu = r.grave[0].includes('intranet') ? 0 : t.vu; note(); return refait('[data-ess]'); } ferme(r); });
}

/* ---------- Commencer et fermer un ticket ---------- */
const HIER = () => new Date(Date.now() - 864e5).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
function commence(id, seul, force) {
  charge(); const s = K.sante(P); if (s.grave.length) { alerte = ['L\'entreprise ne marche pas normalement : ta visite l\'a changée. Répare, ou remets-la en état avant de prendre un ticket.', ...s.grave]; return accueil(); }
  const T = K.get(id), f = (S.f[id] || []).map(x => x.c), r = force || K.tire(id, f, Math.random(), Math.random()), j = HIER(); for (const k in ouvA) delete ouvA[k]; alerte = null; quitte();
  T.veille.forEach(([h, x]) => { const d = `${j} ${h}`; if (!S.h.some(y => y.d === d && y.x === x)) inscrit('Alice Morel', x, d); });
  S.t = K.commence(P, id, r.c, r.w, seul); S.fin = null; ecrit(); accueil();
}
function ferme(r) {
  const t = S.t, T = K.get(t.id), c = K.cause(t), p = K.points(t), h = t.seul ? 0 : t.am, j = PROG.jour();
  const txt = PREUVE('pme', t.id, h, { v: t.c, k: c.k }); BLOQUE.fin('pme', t.id); (S.f[t.id] = S.f[t.id] || []).push({ c: t.c, h, d: j }); inscrit('Toi', K.trace(t));
  S.fin = { id: t.id, c: t.c, w: t.w, txt, rep: t.rep, reste: r.reste, manque: [...p.rep, ...p.cr].filter(x => !x.ok).map(x => x.n), nq: Object.keys(t.q).length, ne: t.ess.length, min: Math.max(1, Math.round((Date.now() - t.deb) / 6e4)) };
  S.t = null; alerte = null; quitte(); ecrit(); page = 'jour'; accueil(); toast('✓ Ticket fermé'); dispatchEvent(new Event('pme'));
}
function bilan(f) {
  const T = K.get(f.id), c = T.C[f.c], b = T.bilan;
  return `<div class="card pm-fin"><div class="ci-done">${svgI('check')}Ticket fermé. ${tx(f.txt)}</div><h3>Ce qui s'était passé</h3><p>${tx(c.cause)}</p><p class="empty">${f.nq} question${f.nq > 1 ? 's' : ''} posée${f.nq > 1 ? 's' : ''}, ${f.ne} essai${f.ne > 1 ? 's' : ''} demandé${f.ne > 1 ? 's' : ''} à ${esc(K.prenom(f.w))}, ${f.min} min.</p>
   ${f.reste.length ? `<h3>Ça marche, mais il reste</h3><ul>${f.reste.map(x => `<li>${tx(x)}</li>`).join('')}</ul>` : ''}
   <h3>Ton compte rendu et un modèle</h3><div class="pm-cmp"><dl class="pm-cr"><dt>Cause</dt><dd>${par(f.rep.c)}</dd><dt>Fait</dt><dd>${par(f.rep.a)}</dd><dt>Vérifié</dt><dd>${par(f.rep.v)}</dd></dl><dl class="pm-cr mod"><dt>Cause</dt><dd>${tx(c.cause)}</dd><dt>Fait</dt><dd>${tx(c.fait)}</dd><dt>Vérifié</dt><dd>La page s'ouvre au siège et à l'agence.</dd></dl></div>
   <p class="empty">${f.manque.length ? `Pas trouvé dans tes textes : ${tx(f.manque.map(x => x.replace(/^./, a => a.toLowerCase())).join(' ; '))}. ` : ''}L'appli cherche des mots, elle ne juge pas ton style : compare toi-même.</p>
   <h3>À retenir</h3><ul>${b.retenir.map(x => `<li>${tx(x)}</li>`).join('')}</ul><h3>Le piège classique</h3><p>${tx(b.piege)}</p><h3>Dans une vraie entreprise</h3><p>${tx(b.vrai)}</p>
   <div class="actions"><button class="btn primary" data-seul="${f.id}">Même plainte, autre panne, sans aide</button><button class="btn" data-ok>Terminé</button></div></div>`;
}

/* ---------- L'accueil ---------- */
const cote = () => `<div class="card pm-cote"><h3>Les machines</h3><div class="pm-mc">${Object.entries(VUES).map(([k, y]) => { const id = k !== 'net' && P.N.devs[y.n], off = id && id.off; return `<button data-va="${k}">${svgI(y.ic)}<span><b>${esc(y.n)}</b><small>${tx(y.s)}${off ? ' · éteint' : ''}</small></span>${svgI('right')}</button>`; }).join('')}</div>
  <h3>Les personnes</h3><ul class="pm-g">${Object.values(G).map(g => `<li><b>${esc(g.n)}</b><small>${tx(g.r)}, ${tx(g.lieu)}${g.poste ? ` · ${esc(g.poste)}` : ''}</small></li>`).join('')}</ul></div>`;
function choix() {
  return K.T.map(T => { const n = (S.f[T.id] || []).length; return `<div class="card pm-tk"><span class="eyebrow">Ticket · ${T.min} min${n ? ` · réussi ${n} fois` : ''}</span><h3>« ${tx(T.t)} »</h3><p>Le message ne dit rien de plus, comme souvent. À toi de trouver ce qui ne va pas, de réparer, de répondre et d'écrire le compte rendu.</p><p class="empty">Trois familles de pannes se cachent derrière cette phrase. L'appli en tire une au hasard, d'abord dans une famille que tu n'as pas encore réussie.</p><div class="actions">${n ? `<button class="btn primary" data-seul="${T.id}">Autre panne, sans aide</button><button class="btn" data-prend="${T.id}">Autre panne, avec aide</button>` : `<button class="btn primary" data-prend="${T.id}">Prendre le ticket</button>`}</div></div>`; }).join('');
}
const PAGES = [['jour', 'Aujourd\'hui'], ['doc', 'Documentation'], ['hist', 'Historique']];
function accueil() {
  charge(); if (vue) return; pick.hidden = false; const ok = K.T.filter(T => (S.f[T.id] || []).length).length;
  let h = LabUI.tete('L\'entreprise', `La ${PME.NOM}, 24 personnes, un siège et une agence. Tu en es le technicien. Elle est inventée, mais tout y est relié : un câble débranché rend vraiment le serveur injoignable.`, 'pmNb', 'Tickets réussis') + `<div class="seg" role="group" aria-label="Partie">${PAGES.map(([k, t]) => `<button data-pg="${k}" aria-pressed="${k === page}">${t}</button>`).join('')}</div>`;
  if (page === 'jour') h += `<div class="pm-jour"><div class="pm-main">${S.t ? '<div class="card ci-brief" id="pmFiche"></div>' : (S.fin ? bilan(S.fin) : '') + (alerte ? `<div class="pm-al" role="alert">${svgI('alert')}<div>${alerte.map(x => `<p>${tx(x)}</p>`).join('')}<button class="btn mini" data-neuf>Remettre l'entreprise en état</button></div></div>` : '') + (S.fin ? '' : choix())}</div>${cote()}</div>`;
  if (page === 'doc') h += `<div class="card pm-doc">${doc()}<p class="empty">La documentation dit ce qui doit être. Une panne, c'est souvent une différence entre elle et la réalité.</p></div>`;
  if (page === 'hist') h += `<div class="card pm-doc"><h3>Noter un changement</h3><label class="pm-l">Ce que tu as changé, pourquoi, et comment revenir en arrière<textarea class="castx" rows="2" id="pmNote"></textarea></label><div class="actions"><button class="btn" data-note>Ajouter à l'historique</button></div>${S.h.length ? `<ul class="pm-h">${S.h.map(hist).join('')}</ul>` : '<p class="empty">Rien pour l\'instant. Chaque ticket fermé s\'écrit ici.</p>'}</div><p class="foot"><button class="link" data-neuf>${arme === 'neuf' ? 'Confirmer : toutes les machines reviennent à leur état de départ' : 'Remettre toute l\'entreprise à son état de départ'}</button></p>`;
  pick.innerHTML = h; LabUI.prog('pmNb', ok, K.T.length); const F = el('pmFiche'); if (F) fiche(F);
  const tous = (s, f) => pick.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); });
  tous('.pm-cote [data-va]', b => va(b.dataset.va)); tous('[data-pg]', b => { page = b.dataset.pg; accueil(); pick.querySelector(`[data-pg="${page}"]`).focus(); });
  tous('[data-prend]', b => commence(b.dataset.prend)); tous('[data-seul]', b => commence(b.dataset.seul, 1)); tous('[data-ok]', () => { S.fin = null; ecrit(); accueil(); vHaut(); });
  tous('[data-note]', () => { const v = el('pmNote').value.trim(); if (!K.assez(v)) return toast('Écris au moins une phrase.'); inscrit('Toi', v); ecrit(); accueil(); });
  tous('[data-neuf]', b => { if (page === 'hist' && arme !== 'neuf') { arme = 'neuf'; b.textContent = 'Confirmer : toutes les machines reviennent à leur état de départ'; setTimeout(() => { arme = ''; if (b.isConnected) b.textContent = 'Remettre toute l\'entreprise à son état de départ'; }, 5000); return; }
    arme = ''; P = PME.neuve(); const t = S.t; if (t) { S.t = null; } alerte = null; inscrit('Toi', `Entreprise remise à son état de départ.${t ? ' Le ticket en cours est abandonné.' : ''}`); ecrit(); accueil(); toast('L\'entreprise est comme au premier jour.'); });
}
pick.addEventListener('labs', () => { quitte(); accueil(); });
return { va, accueil, commence, quitte, get S() { return S; }, get P() { return P; }, get vue() { return vue; }, ecrit };
})();
window.PME_RENDER = () => PmeUI.accueil();
